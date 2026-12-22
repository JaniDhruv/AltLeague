import unittest
from dataclasses import replace

from altleague.replay import reconcile
from tests.test_championship import finish


class ReplayTests(unittest.TestCase):
    def setUp(self):
        self.rows = [
            replace(finish("1", "a", "red", 1, 1, sprint=True), source_points=8),
            replace(finish("1", "b", "blue", 2, 1), source_points=25),
            replace(finish("2", "a", "red", 1, 1), source_points=25),
        ]
        self.sessions = [
            dict(raceId="1", session="sprint", rows=[[1, 1, "red", 10, 8]]),
            dict(raceId="1", session="race", rows=[[2, 1, "blue", 10, 25]]),
            dict(raceId="2", session="race", rows=[[1, 1, "red", 10, 25]]),
        ]
        self.cumulative = {
            ("1", "drivers"): {"a": 8, "b": 25}, ("2", "drivers"): {"a": 33, "b": 25},
            ("1", "constructors"): {"red": 8, "blue": 25},
            ("2", "constructors"): {"red": 33, "blue": 25},
        }
        self.final = {"driverStandings": [["a", 33], ["b", 25]],
                      "constructorStandings": [["red", 33], ["blue", 25]]}

    def replay(self):
        return reconcile(self.rows, self.sessions, self.cumulative, self.final)

    def test_clean_report_and_cumulative_sprint_inclusion(self):
        report = self.replay()
        self.assertEqual(report["mismatches"], [])
        self.assertEqual(report["publishedRows"], 3)
        self.assertEqual(report["cumulativeRows"], 8)
        self.assertEqual(report["driverStandings"], self.final["driverStandings"])

    def test_independent_mismatches_do_not_change_calculation(self):
        self.rows[0] = replace(self.rows[0], source_points=88)
        self.sessions[1]["rows"][0][-1] = 17
        self.cumulative["1", "drivers"]["a"] = 9
        self.final["constructorStandings"].reverse()
        report = self.replay()
        self.assertEqual(report["constructorStandings"], [["red", 33], ["blue", 25]])
        self.assertEqual({m["scope"] for m in report["mismatches"]},
                         {"source", "published", "cumulative", "constructorStandings"})

    def test_missing_and_unexpected_entries_are_visible(self):
        self.sessions.pop()
        self.sessions[0]["rows"].append([4, 2, "green", 10, 7])
        del self.cumulative["2", "constructors"]
        errors = self.replay()["mismatches"]
        self.assertEqual(sum(e["scope"] == "published" for e in errors), 2)
        self.assertTrue(any(e["scope"] == "cumulative" for e in errors))

    def test_unresolved_tie_cannot_pass_as_official_order(self):
        self.rows = self.rows[1:]
        report = self.replay()
        self.assertTrue(any(m["scope"] == "unresolved" for m in report["mismatches"]))
