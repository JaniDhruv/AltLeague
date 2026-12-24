"""Build a standalone, local 2025 demo using precomputed explicit outcomes."""

import csv
import json
from pathlib import Path

from .ceilings import ceilings
from .domain import ReviewDecision, Scenario, SessionKind
from .impact import compare
from .import_2025 import REVIEWS, load_2025
from .scenario import ENGINE_VERSION
from .scoring import event_points

WEB = Path(__file__).parent / "web"


def build_cases(history, decisions, events):
    reviews = {(r["raceId"], r["session"], r["driverId"]): r for r in decisions}
    cases = []
    for row in history:
        entry, result = row.entry, row.classification
        session = entry.session
        if (session.kind != SessionKind.RACE or not result.evidence
                or result.evidence.decision != ReviewDecision.MECHANICAL_CONFIRMED):
            continue
        review = reviews.get((session.event_id, session.kind, entry.driver.id))
        if not review or not review["evidenceUrl"].startswith("https://"):
            raise ValueError("Missing evidence for selected driver")
        number, event = events[session.event_id]
        limit = sum(r.classification.position is not None for r in history
                    if r.entry.session == session) + (result.position is None)
        scenarios = [Scenario(session, entry.driver, p, True, ENGINE_VERSION)
                     for p in range(1, limit + 1)]
        cases.append(dict(
            season=session.season.year, snapshot=session.season.snapshot,
            rules=session.profile.version, engine=ENGINE_VERSION, schema=scenarios[0].schema_version,
            raceId=session.event_id, session=session.kind.value, driver=entry.driver.id,
            team=entry.constructor.id, round=number, event=event, note=review["note"],
            url=review["evidenceUrl"], position=result.position or result.status.value,
            laps=result.laps, outcomes=[compare(history, s) for s in scenarios],
        ))
    if not cases:
        raise ValueError("No eligible races")
    return sorted(cases, key=lambda c: c["raceId"] != "1140")


def calendar(history, decisions, events, cases):
    sessions = {}
    reviews = {(r["raceId"], r["session"], r["driverId"]): r for r in decisions}
    supported = {(c["raceId"], c["session"], c["driver"]) for c in cases}
    for row in history:
        entry, result = row.entry, row.classification
        session = entry.session
        event, kind = session.event_id, session.kind.value
        key = event, kind, entry.driver.id
        number, name = events[event]
        if (event, kind) not in sessions:
            sessions[event, kind] = dict(key=f"{event}/{kind}", event=name, round=number,
                                         session=kind, rows=[])
        review = reviews.get(key)
        if key in supported:
            reason = "Confirmed mechanical retirement"
        elif review:
            reason = review["decision"].replace("_", " ").capitalize() + " · " + review["note"]
        else:
            reason = "No recorded retirement"
        if kind == "sprint":
            reason = "Sprint edits unavailable · " + reason
        sessions[event, kind]["rows"].append(dict(
            id=entry.driver.id, team=entry.constructor.id, car=entry.car,
            position=result.position or result.status.value, laps=result.laps,
            points=event_points(session, result), eligible=key in supported, reason=reason))
    return list(sessions.values())


def _case_script(cases, sessions, limits):
    def assignment(name, value):
        payload = json.dumps(value, separators=(",", ":")).replace("<", "\\u003c")
        return f"const {name} = {payload};"

    return "\n".join((assignment("demoCases", cases), assignment("raceCalendar", sessions),
                      assignment("seasonCeilings", limits)))


def render(cases, sessions=(), limits=None):
    template = (WEB / "index.html").read_text(encoding="utf-8")
    css = (WEB / "style.css").read_text(encoding="utf-8")
    template = template.replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
    for name in ("scenario-files.js", "app.js", "season.js", "season-ui.js"):
        script = (WEB / name).read_text(encoding="utf-8")
        template = template.replace(f'<script src="{name}"></script>', f"<script>{script}</script>")
    return template.replace('<script src="../../data/normalized/cases.js"></script>',
                            f"<script>{_case_script(cases, sessions, limits)}</script>")


def build(root=Path(".")):
    audit = root / "docs/data-audit"
    with (audit / "2025-session-coverage.csv").open(encoding="utf-8-sig", newline="") as f:
        events = {r["raceId"]: (r["round"], r["grandPrixId"]) for r in csv.DictReader(f)}
    decisions = json.loads((audit / REVIEWS).read_text(encoding="utf-8"))["decisions"]
    history = load_2025(root)
    cases = build_cases(history, decisions, events)
    sessions = calendar(history, decisions, events, cases)
    limits = ceilings(history)
    output = root / "data/normalized/altleague.html"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.with_name("cases.js").write_text(_case_script(cases, sessions, limits),
                                           encoding="utf-8", newline="\n")
    output.write_text(render(cases, sessions, limits), encoding="utf-8", newline="\n")
    return output


if __name__ == "__main__":
    print(build().resolve())
