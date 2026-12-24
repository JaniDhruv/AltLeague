import unittest

from altleague.race_room import assemble, circuit_path, verified, render


class RaceTimingTests(unittest.TestCase):
    def test_branch_is_explicit_and_keeps_outcomes_embedded(self):
        html = render({"cases": [{"outcomes": [{"drivers": []}]}]})
        self.assertIn('id="accept"', html)
        self.assertIn('"cases":[{"outcomes":[{"drivers":[]}]}]', html)
        self.assertIn('id="rewrite" disabled', html)

    def test_self_contained_page_escapes_script_delimiter(self):
        html = render({"test": "</script>"})
        self.assertIn(r"\u003c/script>", html)
        self.assertNotIn("<script src=", html)
        self.assertNotIn('rel="stylesheet"', html)

    def setUp(self):
        self.drivers = {"4": {"completed": 2}, "1": {"completed": None}, "6": {"completed": 0}}
        self.laps = [("4", 2, 1, 81001), ("1", 1, 1, 79001), ("4", 1, 2, 80001)]

    def build(self, extra=(), stops=()):
        return assemble(self.drivers, [*self.laps, *extra], stops)

    def test_pit_on_correct_driver_lap_and_no_invented_laps(self):
        self.assertEqual(self.build(stops=[("4", 1, "18.002")]), 2)
        self.assertEqual(self.drivers["4"]["laps"], [[2, 80001, "18.002"], [1, 81001]])
        self.assertEqual(self.drivers["1"]["laps"], [[1, 79001]])
        self.assertEqual(self.drivers["6"]["laps"], [])

    def test_invalid_observations_rejected(self):
        for observation in [("4", 1, 3, 90000), ("1", 2, 1, 80000), ("1", 4, 1, 80000),
                            ("1", 2, 2, 0), ("1", 2, 21, 70000), ("99", 2, 2, 85000)]:
            with self.subTest(observation=observation), self.assertRaises(ValueError):
                self.build([observation])

    def test_orphan_stop_and_incorrect_lap_count_rejected(self):
        with self.assertRaises(ValueError):
            self.build(stops=[("1", 2, "20")])
        self.drivers["4"]["completed"] = 3
        with self.assertRaises(ValueError):
            self.build()

    def test_every_lap_needs_a_leader(self):
        self.laps[0] = ("4", 2, 2, 90000)
        with self.assertRaises(ValueError):
            self.build()

    def test_map_projects_north_up(self):
        self.assertEqual(circuit_path([[1, 0], [1, 2]]), "M150.0,135.0 150.0,5.0")

    def test_hash_mismatch(self):
        from pathlib import Path
        with self.assertRaisesRegex(ValueError, "digest"):
            verified(Path(__file__), "bad")
