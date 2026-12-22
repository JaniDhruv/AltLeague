import unittest
from dataclasses import replace

from altleague.championship import aggregate
from altleague.domain import (
    Classification, Constructor, Driver, EventEntry, FinishStatus, Season, Session, SessionKind,
)
from altleague.f1db import ImportedResult, PROFILE_2025


def finish(event, driver, team, car, position, *, sprint=False):
    kind = SessionKind.SPRINT if sprint else SessionKind.RACE
    session = Session(Season(2025, "fixture"), event, kind, PROFILE_2025)
    entry = EventEntry(session, Driver(driver), Constructor(team), car)
    status = FinishStatus.CLASSIFIED if isinstance(position, int) else position
    place = position if status == FinishStatus.CLASSIFIED else None
    result = Classification(status, place, 10)
    # Deliberately incorrect source points and an already applied time penalty.
    return ImportedResult(entry, result, 999, 1, (("timePenalty", "5"), ("fastestLap", "true")), False)


class ChampionshipTests(unittest.TestCase):
    def test_transfers_substitutions_and_both_cars(self):
        rows = [
            finish("one", "a", "red", 1, 1, sprint=True),
            finish("one", "a", "red", 1, 2),
            finish("one", "b", "red", 2, 1),
            finish("two", "a", "blue", 1, 3),
            finish("two", "c", "red", 3, 4),
        ]
        totals = aggregate(rows)
        self.assertEqual({k: v.points for k, v in totals.drivers.items()}, {"a": 41, "b": 25, "c": 12})
        self.assertEqual(totals.constructors["red"].points, 63)
        self.assertEqual(totals.constructors["blue"].points, 15)
        self.assertEqual(totals.contributions["a", "red"], 26)
        self.assertEqual(totals.contributions["a", "blue"], 15)
        self.assertEqual(totals.drivers["a"].race_finishes, (2, 3))
        self.assertEqual(totals.constructors["red"].race_finishes, (1, 2, 4))
        self.assertEqual(totals, aggregate(reversed(rows)))

    def test_zero_scores_stay_visible_without_countback_for_exclusions(self):
        totals = aggregate([finish("one", "a", "red", 1, FinishStatus.DSQ),
                            finish("two", "a", "red", 1, FinishStatus.NC),
                            finish("one", "b", "blue", 2, 14)])
        self.assertEqual(totals.drivers["a"].points, 0)
        self.assertEqual(totals.constructors["red"].race_finishes, ())
        self.assertEqual(totals.drivers["b"].race_finishes, (14,))

    def test_reject_double_counting_and_mixed_snapshots(self):
        row = finish("one", "a", "red", 1, 1)
        other = finish("two", "b", "blue", 2, 1)
        session = replace(other.entry.session, season=Season(2025, "other-release"))
        for bad in [row, finish("one", "a", "blue", 2, 2), finish("one", "b", "red", 1, 2),
                    replace(other, entry=replace(other.entry, session=session))]:
            with self.subTest(row=bad), self.assertRaises(ValueError):
                aggregate([row, bad])
