import unittest

from altleague.impact import compare
from tests.test_championship import finish
from tests.test_reclassify import examples


class ImpactTests(unittest.TestCase):
    def test_frozen_deltas_and_cutoff(self):
        for case, rows, scenario in examples():
            data = compare(rows, scenario)
            for key, expected in [("drivers", "driverDeltaByCar"), ("teams", "constructorDelta")]:
                self.assertEqual({r["id"]: r["delta"] for r in data[key] if r["delta"]},
                                 case[expected])
            self.assertEqual(len(data["race"]), 20)
            self.assertEqual(sum(r["afterPoints"] for r in data["race"]), 101)
            lost = [r["car"] for r in data["race"] if r["lostCutoff"]]
            self.assertEqual(lost, {4: [31], 11: [], 10: [55]}[scenario.position])

    def test_reorders_full_championship_and_retains_other_weekends(self):
        _, rows, scenario = next(examples())
        other = finish("other", "4", "mclaren", 4, 2)
        data = compare((*rows, other), scenario)
        driver = next(d for d in data["drivers"] if d["id"] == "4")
        self.assertEqual((driver["beforePoints"], driver["afterPoints"]), (18, 30))
        # Both have a P2, then Norris's classified P18 breaks the tie.
        self.assertEqual((driver["beforeRank"], driver["afterRank"]), (2, 1))
        self.assertFalse(driver["afterTied"])
        self.assertEqual(data["race"][3]["before"], 18)
        self.assertEqual(data["race"][3]["after"], 4)
