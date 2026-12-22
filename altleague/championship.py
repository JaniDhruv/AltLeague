"""Aggregate corrected results by driver and event-specific constructor."""

from collections import Counter, defaultdict
from dataclasses import dataclass
from typing import Iterable

from .domain import SessionKind
from .f1db import ImportedResult
from .scoring import event_points


@dataclass(frozen=True)
class Record:
    points: int
    race_finishes: tuple[int, ...]


@dataclass(frozen=True)
class Championship:
    drivers: dict[str, Record]
    constructors: dict[str, Record]
    contributions: dict[tuple[str, str], int]


def aggregate(results: Iterable[ImportedResult]) -> Championship:
    season = None
    seen_drivers, seen_cars = set(), set()
    contributions = Counter()
    driver_points, team_points = Counter(), Counter()
    driver_places, team_places = defaultdict(list), defaultdict(list)

    for row in results:
        entry = row.entry
        session = entry.session
        if season is None:
            season = session.season
        elif season != session.season:
            raise ValueError("Cannot combine seasons or snapshots")
        driver, team = entry.driver.id, entry.constructor.id
        key = session.event_id, session.kind
        if (key, driver) in seen_drivers or (key, entry.car) in seen_cars:
            raise ValueError(f"Duplicate driver or car in {key}")
        seen_drivers.add((key, driver))
        seen_cars.add((key, entry.car))

        points = event_points(session, row.classification)
        driver_points[driver] += points
        team_points[team] += points
        contributions[driver, team] += points
        place = row.classification.position
        if session.kind == SessionKind.RACE and place is not None:
            driver_places[driver].append(place)
            team_places[team].append(place)

    def records(totals, places):
        return {key: Record(points, tuple(sorted(places[key]))) for key, points in totals.items()}

    return Championship(records(driver_points, driver_places), records(team_points, team_places),
                        dict(contributions))
