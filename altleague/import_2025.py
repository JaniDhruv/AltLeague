"""Offline import of the pinned 2025 season. Run with python -m altleague.import_2025."""

import csv
import hashlib
import json
from collections import Counter
from dataclasses import replace
from io import BytesIO, TextIOWrapper
from pathlib import Path
from zipfile import ZipFile

from .domain import EvidenceRef, FinishStatus, ReviewDecision, Season, Session, SessionKind
from .f1db import PROFILE_2025, ImportedResult, normalize

FILES = {
    SessionKind.RACE: "f1db-races-race-results.csv",
    SessionKind.SPRINT: "f1db-races-sprint-race-results.csv",
}
RESULT_FIELDS = "year round raceId driverId constructorId driverNumber positionNumber positionText reasonRetired laps points"
REVIEWS = "2025-retirement-decisions.json"


def rows(archive, name, fields):
    if archive.namelist().count(name) != 1:
        raise ValueError(f"missing or duplicate member {name}")
    with TextIOWrapper(archive.open(name), encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        headers = reader.fieldnames or []
        if len(set(headers)) != len(headers) or not set(fields.split()) <= set(headers):
            raise ValueError(f"{name}: duplicate or missing columns")
        try:
            for row in reader:
                if None in row or None in row.values():
                    raise ValueError(f"{name}:{reader.line_num}: malformed field count")
                yield reader.line_num, row
        except csv.Error as exc:
            raise ValueError(f"{name}:{reader.line_num}: {exc}") from exc


def index(records, *fields):
    result = {}
    for row in records:
        key = tuple(row[f] for f in fields)
        if not all(key) or key in result:
            raise ValueError(f"empty or duplicate {fields}: {key}")
        result[key] = row
    return result


def sessions_for(archive, season, coverage):
    calendar = [r for _, r in rows(archive, "f1db-races.csv", "id year round sprintRaceDate")
                if r["year"] == str(season.year)]
    index(calendar, "id")
    index(calendar, "round")
    remaining = index(coverage, "raceId", "session")
    sessions = {}
    for event in sorted(calendar, key=lambda r: int(r["round"])):
        for kind in (SessionKind.SPRINT, SessionKind.RACE):
            if kind == SessionKind.SPRINT and not event["sprintRaceDate"]:
                continue
            key = event["id"], kind
            info = remaining.pop(key, None)
            version = "2025-issue-4" if int(event["round"]) <= 5 else "2025-issue-5"
            if not info or info["round"] != event["round"] or info["rulesProfile"] != version:
                raise ValueError(f"calendar or profile mismatch for {key}")
            sessions[key] = Session(season, event["id"], kind, replace(PROFILE_2025, version=version))
    if remaining:
        raise ValueError(f"unknown sessions in coverage: {list(remaining)}")
    return sessions


def attach_review(result, pending):
    entry = result.entry
    key = entry.session.event_id, entry.session.kind, entry.driver.id
    review = pending.pop(key, None)
    classification = result.classification
    if classification.status == FinishStatus.CLASSIFIED and not classification.retired:
        if review:
            raise ValueError(f"unexpected review for {key}")
        return result
    raw = dict(result.raw)
    facts = dict(car=entry.car, sourceStatus=raw["positionText"], sourceReason=raw["reasonRetired"],
                 position=classification.position or classification.status.value)
    if not review or any(review.get(k) != v for k, v in facts.items()):
        raise ValueError(f"missing or stale retirement review for {key}")
    evidence = EvidenceRef(REVIEWS, "/".join(key), ReviewDecision(review["decision"]))
    return replace(result, classification=replace(classification, evidence=evidence))


def read_field(archive, kind, sessions, coverage, pending, drivers, teams):
    name = FILES[kind]
    fields = {key: [] for key in sessions if key[1] == kind}
    for line, row in rows(archive, name, RESULT_FIELDS):
        if row["year"] != "2025":
            continue
        key = row["raceId"], kind
        try:
            if key not in fields or coverage[key]["round"] != row["round"]:
                raise ValueError("unknown session or round")
            if (row["driverId"],) not in drivers or (row["constructorId"],) not in teams:
                raise ValueError("unknown driver or constructor")
            result = normalize(sessions[key], row, line=line)
            fields[key].append(attach_review(result, pending))
        except ValueError as exc:
            raise ValueError(f"{name}:{line}: {exc}") from exc

    for key, field in fields.items():
        if len(field) != int(coverage[key]["resultRows"]):
            raise ValueError(f"incomplete field for {key}")
        if len({r.entry.driver for r in field}) != len(field) or len({r.entry.car for r in field}) != len(field):
            raise ValueError(f"duplicate driver or car in {key}")
        positions = sorted(r.classification.position for r in field if r.classification.position)
        if not positions or positions != list(range(1, len(positions) + 1)):
            raise ValueError(f"missing or duplicate positions in {key}")
    return fields


def import_snapshot(data: bytes, manifest, coverage, reviews) -> tuple[ImportedResult, ...]:
    if hashlib.sha256(data).hexdigest() != manifest["artifact"]["sha256"].lower():
        raise ValueError("archive digest does not match snapshot")
    season = Season(manifest["season"], "f1db-" + manifest["release"])
    pending = index(reviews, "raceId", "session", "driverId")
    inventory = index(coverage, "raceId", "session")
    with ZipFile(BytesIO(data)) as archive:
        sessions = sessions_for(archive, season, coverage)
        drivers = index((r for _, r in rows(archive, "f1db-drivers.csv", "id")), "id")
        teams = index((r for _, r in rows(archive, "f1db-constructors.csv", "id")), "id")
        fields = {}
        for kind in FILES:
            fields.update(read_field(archive, kind, sessions, inventory, pending, drivers, teams))
    if pending:
        raise ValueError(f"unmatched retirement reviews: {list(pending)}")
    results = tuple(r for key in sessions for r in fields[key])
    counts = report(results)
    for key, expected in manifest["expected"].items():
        if counts.get(key) != expected:
            raise ValueError(f"{key}: expected {expected}, found {counts.get(key)}")
    return results


def report(results):
    sessions = {r.entry.session for r in results}
    return {
        "races": sum(s.kind == SessionKind.RACE for s in sessions),
        "sprints": sum(s.kind == SessionKind.SPRINT for s in sessions),
        "raceRows": sum(r.entry.session.kind == SessionKind.RACE for r in results),
        "sprintRows": sum(r.entry.session.kind == SessionKind.SPRINT for r in results),
        "reviewRows": sum(r.classification.evidence is not None for r in results),
        "statuses": dict(Counter(r.classification.status.value for r in results)),
        "corrections": sum(r.correction for r in results),
        "drivers": len({r.entry.driver for r in results}),
        "constructors": len({r.entry.constructor for r in results}),
    }


def load_2025(root=Path(".")):
    audit = root / "docs/data-audit"
    manifest = json.loads((audit / "2025-snapshot.json").read_text(encoding="utf-8"))
    data = (root / "data/raw" / ("f1db-" + manifest["release"]) / "f1db-csv.zip").read_bytes()
    reviews = json.loads((audit / REVIEWS).read_text(encoding="utf-8"))["decisions"]
    with (audit / "2025-session-coverage.csv").open(encoding="utf-8-sig", newline="") as stream:
        return import_snapshot(data, manifest, list(csv.DictReader(stream)), reviews)


if __name__ == "__main__":
    results = load_2025()
    print(json.dumps({"snapshot": results[0].entry.session.season.snapshot, **report(results)}, indent=2))
