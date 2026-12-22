"""Explicit finish assumptions for confirmed mechanical retirements."""

from .domain import FinishStatus, ReviewDecision, Scenario, SessionKind

ENGINE_VERSION = "explicit-2025-v1"


def validate(results, scenario: Scenario):
    if scenario.engine_version != ENGINE_VERSION:
        raise ValueError("Incompatible engine version")
    if scenario.assumption_acknowledged is not True:
        raise ValueError("Confirm the finish is an assumption")
    session = scenario.session
    if session.season.year != 2025 or session.kind != SessionKind.RACE:
        raise ValueError("Select a 2025 Grand Prix")
    field = [r for r in results if r.entry.session == session]
    if len({r.entry.driver for r in field}) != len(field) or len({r.entry.car for r in field}) != len(field):
        raise ValueError("Duplicate entry in session")
    selected = next((r for r in field if r.entry.driver == scenario.driver), None)
    if selected is None:
        raise ValueError("Driver or session not found in snapshot")
    result = selected.classification
    if result.status not in (FinishStatus.CLASSIFIED, FinishStatus.NC):
        raise ValueError(f"{result.status.value} is ineligible for a retirement scenario")
    if (not result.retired or not result.evidence
            or result.evidence.decision != ReviewDecision.MECHANICAL_CONFIRMED):
        raise ValueError("Select a confirmed mechanical retirement")
    places = sorted(r.classification.position for r in field if r.classification.position)
    if places != list(range(1, len(places) + 1)):
        raise ValueError("Unresolved classification")
    limit = len(places) + (result.position is None)
    if type(scenario.position) is not int or not 1 <= scenario.position <= limit:
        raise ValueError(f"Choose a whole finishing position from 1 to {limit}")
    return selected
