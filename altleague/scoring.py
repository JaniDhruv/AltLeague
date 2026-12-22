"""Replay the corrected 2025 classifications. All 30 sessions awarded full points."""

from .domain import Classification, FinishStatus, Session, SessionKind


def event_points(session: Session, result: Classification) -> int:
    """Award points from finishing position alone, including classified retirements."""
    if session.season.year != 2025:
        raise ValueError("Only 2025 scoring is supported")
    kind = SessionKind(session.kind)
    if result.status != FinishStatus.CLASSIFIED:
        return 0
    profile = session.profile
    table = profile.race_points if kind == SessionKind.RACE else profile.sprint_points
    return table[result.position - 1] if result.position <= len(table) else 0
