"""Immutable records shared by historical replay and explicit scenarios."""

from dataclasses import dataclass, field
from enum import StrEnum


class SessionKind(StrEnum):
    RACE = "race"
    SPRINT = "sprint"


class FinishStatus(StrEnum):
    CLASSIFIED = "CLASSIFIED"
    NC = "NC"
    DNS = "DNS"
    DSQ = "DSQ"
    WITHDRAWN = "WITHDRAWN"


class ReviewDecision(StrEnum):
    MECHANICAL_CONFIRMED = "MECHANICAL_CONFIRMED"
    NON_MECHANICAL = "NON_MECHANICAL"
    AMBIGUOUS = "AMBIGUOUS"
    UNSUPPORTED = "UNSUPPORTED"


@dataclass(frozen=True)
class Season:
    year: int
    snapshot: str


@dataclass(frozen=True)
class ScoringProfile:
    version: str
    race_points: tuple[int, ...]
    sprint_points: tuple[int, ...]

    def __post_init__(self):
        object.__setattr__(self, "race_points", tuple(self.race_points))
        object.__setattr__(self, "sprint_points", tuple(self.sprint_points))


@dataclass(frozen=True)
class Session:
    season: Season
    event_id: str
    kind: SessionKind
    profile: ScoringProfile


@dataclass(frozen=True)
class Driver:
    id: str


@dataclass(frozen=True)
class Constructor:
    id: str


@dataclass(frozen=True)
class EventEntry:
    session: Session
    driver: Driver
    constructor: Constructor
    car: int


@dataclass(frozen=True)
class EvidenceRef:
    source: str
    key: str
    decision: ReviewDecision


@dataclass(frozen=True)
class Classification:
    status: FinishStatus
    position: int | None
    laps: int | None
    retired: bool = False
    evidence: EvidenceRef | None = None

    def __post_init__(self):
        object.__setattr__(self, "status", FinishStatus(self.status))
        if self.status == FinishStatus.CLASSIFIED:
            if type(self.position) is not int or self.position < 1:
                raise ValueError("Classified results require a positive integer position")
        elif self.position is not None:
            raise ValueError("Only classified results have a position")
        if self.laps is not None and (type(self.laps) is not int or self.laps < 0):
            raise ValueError("Lap count must be a nonnegative integer or unknown")
        if self.status in (FinishStatus.DNS, FinishStatus.WITHDRAWN):
            if self.retired or self.laps:
                raise ValueError("A non-starter cannot retire or complete laps")


@dataclass(frozen=True)
class Scenario:
    """One proposed change. Eligibility is checked against the session field."""

    session: Session
    driver: Driver
    position: int
    assumption_acknowledged: bool
    engine_version: str
    schema_version: int = field(default=1, init=False)
