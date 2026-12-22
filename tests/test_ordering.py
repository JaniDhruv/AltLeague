import json
import unittest
from pathlib import Path

from altleague.championship import Record, aggregate
from altleague.ordering import order
from tests.test_championship import finish


class OrderTests(unittest.TestCase):
    def test_points_then_gp_counts_through_non_scoring_places(self):
        rows = {"b": Record(10, (1, 3)), "a": Record(10, (1, 2)),
                "c": Record(11, (4,)), "d": Record(10, (1, 1)),
                "e": Record(0, (13,)), "f": Record(0, (13, 19))}
        self.assertEqual([g.members for g in order(rows)], [{k} for k in "cdabfe"])

    def test_every_frozen_tie_witness(self):
        path = Path(__file__).parents[1] / "docs/data-audit/2025-acceptance.json"
        for tie in json.loads(path.read_text(encoding="utf-8"))["ties"]:
            first, second = tie["orderedDrivers"]
            counts = tie["counts"]
            rows = {name: Record(tie["points"], (tie["place"],) * count)
                    for name, count in [(second, counts[1]), (first, counts[0])]}
            self.assertEqual(order(rows)[0].members, {first})

    def test_sprint_wins_cannot_break_ties_in_either_table(self):
        totals = aggregate([
            finish("one", "z", "red", 1, 1, sprint=True),
            finish("one", "a", "blue", 2, 2, sprint=True),
            finish("two", "a", "blue", 2, 8, sprint=True),
            finish("one", "c", "green", 3, 9, sprint=True),
        ])
        for records, tied in [(totals.drivers, {"a", "z"}), (totals.constructors, {"red", "blue"})]:
            groups = order(records)
            self.assertEqual(groups[0].members, tied)
            self.assertTrue(groups[0].requires_fia)
            self.assertEqual(groups[1].rank, 3)
            self.assertFalse(groups[1].requires_fia)
