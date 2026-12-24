import unittest

from scripts.benchmark import summarize


class PerformanceTests(unittest.TestCase):
    def test_budget_uses_nearest_rank_p95_before_rounding(self):
        samples = list(range(18, 0, -1)) + [19.001, 300]
        result = summarize(samples, 19)
        self.assertEqual(result["samples"], 20)
        self.assertEqual(result["median_ms"], 10.5)
        self.assertFalse(result["passed"])
        self.assertTrue(summarize(samples, 19.001)["passed"])

    def test_missing_or_invalid_measurements_cannot_pass(self):
        for samples in ([], [0, -1], [float("nan")], [float("inf")]):
            with self.subTest(samples=samples), self.assertRaises(ValueError):
                summarize(samples, 100)
