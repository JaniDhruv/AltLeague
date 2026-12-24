import unittest
from dataclasses import replace

from altleague.ceilings import ceilings
from altleague.domain import FinishStatus
from tests.test_championship import finish


class CeilingTests(unittest.TestCase):
    def test_perfect_calendar_and_two_distinct_places(self):
        rows = [finish(str(n), driver, "red", car, car, sprint=sprint)
                for n in range(24) for sprint in ([True, False] if n < 6 else [False])
                for driver, car in [("a", 1), ("b", 2)]]
        result = ceilings(rows)
        self.assertEqual(result["full"], {"drivers": 648, "teams": 1122})
        self.assertEqual(result["drivers"]["b"]["maximum"], 648)
        self.assertEqual(result["teams"]["red"]["maximum"], 1122)
        self.assertEqual(result["teams"]["red"]["sprint"], 90)
        self.assertEqual(result["teams"]["red"]["race"], 1032)

    def test_team_uses_only_actual_eligible_entries_and_tracks_swaps(self):
        rows = [finish("1", "a", "red", 1, FinishStatus.NC),
                finish("1", "b", "red", 2, FinishStatus.DSQ),
                finish("2", "a", "blue", 1, 3),
                finish("2", "b", "red", 2, 1)]
        for i, status in enumerate((FinishStatus.DNS, FinishStatus.WITHDRAWN), 3):
            rows.append(replace(finish(str(i), "c", "blue", 3, 1),
                                classification=replace(rows[0].classification,status=status,laps=None)))
        result = ceilings(rows)
        self.assertEqual(result["drivers"]["a"]["maximum"], 50)
        self.assertEqual(result["drivers"]["b"]["maximum"], 25)
        self.assertEqual(result["drivers"]["c"]["maximum"], 0)
        self.assertEqual(result["teams"]["red"]["maximum"], 50)
        self.assertEqual(result["teams"]["blue"]["maximum"], 25)
        self.assertEqual(result["teams"]["blue"]["actual"], 15)

    def test_no_third_car_or_duplicate_entry(self):
        rows = [finish("1", str(i), "red", i, i) for i in (1,2,3)]
        with self.assertRaises(ValueError):
            ceilings(rows)
        with self.assertRaises(ValueError):
            ceilings(rows[:1]*2)
