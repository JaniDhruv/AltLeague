import unittest

from altleague.demo import WEB, build_cases, render
from tests.test_reclassify import examples


class DemoTests(unittest.TestCase):
    def test_source_loads_assets_and_standalone_inlines_them(self):
        source = (WEB / "index.html").read_text(encoding="utf-8")
        standalone = render([])
        for asset in ("style.css", "app.js", "scenario-files.js"):
            with self.subTest(asset=asset):
                self.assertIn(f'"{asset}"', source)
                self.assertNotIn(f'"{asset}"', standalone)
                self.assertIn((WEB / asset).read_text(encoding="utf-8"), standalone)
        self.assertIn('<link rel="stylesheet" href="style.css">', source)
        self.assertIn('src="../../data/normalized/cases.js"', source)
        self.assertNotIn('<script src=', standalone)

    def test_only_eligible_choices_and_all_legal_positions(self):
        _, history, scenario = next(examples())
        review = dict(raceId="1140", session="race", driverId="4",
                      evidenceUrl="https://example.org/reference", note="Failure </script>")
        cases = build_cases(history, [review], {"1140": ("15", "netherlands")})
        self.assertEqual(len(cases), 1)
        case = cases[0]
        self.assertEqual(case["driver"], scenario.driver.id)
        self.assertEqual(len(case["outcomes"]), 18)
        self.assertEqual(case["outcomes"][3]["race"][3]["delta"], 12)
        self.assertEqual(case["outcomes"][3]["race"][3]["before"], 18)
        html = render(cases)
        self.assertNotIn("Failure </script>", html)
        for marker in ('id="season"', 'id="driver"', 'id="event"', 'id="position"',
                       'id="ack"', 'id="reset"', 'role="alert"', 'aria-live="polite"', '<table'):
            self.assertIn(marker, html)

    def test_missing_evidence_cannot_produce_a_demo(self):
        _, history, _ = next(examples())
        with self.assertRaises(ValueError):
            build_cases(history, [], {"1140": ("15", "netherlands")})
