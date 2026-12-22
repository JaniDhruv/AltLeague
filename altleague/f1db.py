"""F1DB's 2025 result format. Published points are comparison data only."""

import re
from dataclasses import dataclass

from .domain import (
    Classification, Constructor, Driver, EventEntry, FinishStatus, ScoringProfile,
    Session, SessionKind,
)


PROFILE_2025 = ScoringProfile("2025-issue-5", (25, 18, 15, 12, 10, 8, 6, 4, 2, 1),
                              (8, 7, 6, 5, 4, 3, 2, 1))

# A2 decisions keyed by event, session and car. Guard the original status and laps.
CORRECTIONS = {
    ("1126", "race", 6): ("DNF", "0", FinishStatus.DNS, 0),
    ("1134", "race", 18): ("DNS", "", FinishStatus.WITHDRAWN, None),
    ("1131", "sprint", 16): ("DNS", "", FinishStatus.DNS, 0),
    ("1136", "race", 55): ("DNS", "", FinishStatus.DNS, 0),
    ("1137", "race", 43): ("DNS", "", FinishStatus.DNS, 0),
    ("1141", "race", 27): ("DNS", "", FinishStatus.DNS, 0),
}


@dataclass(frozen=True)
class ImportedResult:
    entry: EventEntry
    classification: Classification
    source_points: int
    line: int
    raw: tuple[tuple[str, str], ...]
    correction: bool


def number(value, field):
    if not re.fullmatch(r"0|[1-9][0-9]*", value):
        raise ValueError(f"invalid {field}: {value!r}")
    return int(value)


def identifier(value):
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
        raise ValueError(f"invalid identifier: {value!r}")
    return value


def normalize(session: Session, row: dict[str, str], *, line: int) -> ImportedResult:
    if (session.season.year != 2025 or row["year"] != "2025"
            or row["raceId"] != session.event_id):
        raise ValueError("result does not belong to this 2025 session")
    car = number(row["driverNumber"], "driverNumber")
    if not car:
        raise ValueError("missing car number")
    entry = EventEntry(session, Driver(identifier(row["driverId"])),
                       Constructor(identifier(row["constructorId"])), car)
    text = row["positionText"]
    position = None
    if row["positionNumber"]:
        position = number(row["positionNumber"], "positionNumber")
        if row["positionNumber"] != text:
            raise ValueError("inconsistent position fields")
        status = FinishStatus.CLASSIFIED
    elif text in ("DNF", "DSQ", "DNS"):
        status = FinishStatus.NC if text == "DNF" else FinishStatus(text)
    else:
        raise ValueError(f"unsupported positionText: {text!r}")

    laps = number(row["laps"], "laps") if row["laps"] else None
    correction = CORRECTIONS.get((session.event_id, session.kind, car))
    if correction:
        old_status, old_laps, status, laps = correction
        if (text, row["laps"]) != (old_status, old_laps):
            raise ValueError("stale A2 correction")
    if status in (FinishStatus.CLASSIFIED, FinishStatus.NC) and laps is None:
        raise ValueError("missing completed laps")
    retired = status == FinishStatus.NC or (position is not None and bool(row["reasonRetired"]))
    classification = Classification(status, position, laps, retired)
    profile = session.profile
    cutoff = len(profile.sprint_points if session.kind == SessionKind.SPRINT else profile.race_points)
    scoring = position is not None and position <= cutoff
    if scoring and row["points"] == "":
        raise ValueError("missing points in scoring position")
    points = number(row["points"] or "0", "points")
    if points and not scoring:
        raise ValueError("points outside scoring positions")
    return ImportedResult(entry, classification, points, line, tuple(row.items()), bool(correction))
