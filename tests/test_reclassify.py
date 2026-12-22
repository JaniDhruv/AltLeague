import json
import unittest
from dataclasses import replace
from pathlib import Path

from altleague.domain import Driver, FinishStatus, Scenario
from altleague.reclassify import reclassify
from altleague.scenario import ENGINE_VERSION
from tests.test_championship import finish
from tests.test_scenario import mechanical


def examples():
    audit = Path(__file__).parents[1] / "docs/data-audit"
    sessions = json.loads((audit / "2025-session-oracles.json").read_text(encoding="utf-8"))
    cases = json.loads((audit / "2025-acceptance.json").read_text(encoding="utf-8"))
    for case in cases["replacements"]:
        race = case["raceId"]
        session = next(s for s in sessions["sessions"] if s["raceId"] == race and s["session"] == "race")
        field = []
        for car, position, team, laps, _ in session["rows"]:
            status = position if isinstance(position, int) else FinishStatus(position)
            row = finish(race, str(car), team, car, status)
            row = replace(row, classification=replace(row.classification, laps=laps))
            field.append(mechanical(row) if car == case["car"] else row)
        scenario = Scenario(field[0].entry.session, Driver(str(case["car"])), case["position"],
                            True, ENGINE_VERSION)
        yield case, tuple(field), scenario


class ReclassificationTests(unittest.TestCase):
    def test_all_frozen_fields_and_preserved_history(self):
        for case, rows, scenario in examples():
            before = repr(rows)
            result = reclassify(rows, scenario)
            self.assertEqual(repr(rows), before)
            self.assertEqual([r.entry.car for r in result if r.classification.position], case["classified"])
            self.assertEqual([r.classification.position for r in result if r.classification.position],
                             list(range(1, len(case["classified"]) + 1)))
            self.assertEqual(len(set(r.entry.driver for r in result)), 20)
            self.assertEqual(len(result), 20)
            for old in rows:
                if not old.classification.position and old.entry.driver != scenario.driver:
                    self.assertIn(old, result)
            assumed = result[scenario.position - 1].classification
            self.assertFalse(assumed.retired)
            self.assertIsNone(assumed.laps)

    def test_other_sessions_untouched_and_reject_out_of_range(self):
        _, rows, scenario = next(examples())
        other = finish("other", "4", "red", 4, 1)
        self.assertIs(reclassify((other, *rows), scenario)[0], other)
        with self.assertRaisesRegex(ValueError, "position"):
            reclassify(rows, replace(scenario, position=19))
