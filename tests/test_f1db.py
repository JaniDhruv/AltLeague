import unittest
from dataclasses import replace

from altleague.domain import FinishStatus, Season, Session, SessionKind
from altleague.f1db import PROFILE_2025, normalize


class ResultTests(unittest.TestCase):
    def setUp(self):
        self.session = Session(Season(2025, "fixture"), "1140", SessionKind.RACE, PROFILE_2025)
        self.row = dict(raceId="1140", year="2025", round="15", driverNumber="4",
                        driverId="lando-norris", constructorId="mclaren", positionNumber="18",
                        positionText="18", reasonRetired="Chassis", laps="64", points="")

    def parse(self, **changes):
        return normalize(self.session, self.row | changes, line=9)

    def test_classified_retirement_preserves_source(self):
        result = self.parse()
        self.assertEqual(result.entry.driver.id, "lando-norris")
        self.assertEqual(result.entry.constructor.id, "mclaren")
        self.assertEqual(result.classification.position, 18)
        self.assertTrue(result.classification.retired)
        self.assertEqual(result.source_points, 0)
        self.assertEqual(result.line, 9)
        self.assertEqual(dict(result.raw), self.row)
        self.assertEqual(dict(self.parse(points="0").raw)["points"], "0")

    def test_blank_points_only_outside_scoring_places(self):
        ninth = dict(self.row, positionNumber="9", positionText="9")
        with self.assertRaisesRegex(ValueError, "points"):
            normalize(self.session, ninth, line=9)
        sprint = replace(self.session, kind=SessionKind.SPRINT)
        self.assertEqual(normalize(sprint, ninth, line=9).source_points, 0)

    def test_non_numeric_status_and_missing_laps(self):
        for status, expected in [("DNF", FinishStatus.NC), ("DNS", FinishStatus.DNS),
                                 ("DSQ", FinishStatus.DSQ)]:
            laps = "0" if status == "DNF" else ""
            result = self.parse(positionNumber="", positionText=status, laps=laps)
            self.assertEqual(result.classification.status, expected)
            self.assertEqual(result.classification.retired, status == "DNF")
            self.assertEqual(result.classification.laps, 0 if laps else None)

    def test_invalid_source_fields(self):
        for change in [dict(driverId=""), dict(constructorId=" bad"), dict(driverNumber="0"),
                       dict(driverNumber="1.5"), dict(positionText="DNF"), dict(laps="-1"),
                       dict(laps=""), dict(points=" "), dict(positionText="OUT", positionNumber=""),
                       dict(raceId="1127"), dict(year="2024"), dict(points="3")]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.parse(**change)

    def test_reviewed_exceptions_are_scoped_and_preserve_originals(self):
        cases = [
            ("1126", "6", "DNF", "0", FinishStatus.DNS, 0),
            ("1134", "18", "DNS", "", FinishStatus.WITHDRAWN, None),
            ("1136", "55", "DNS", "", FinishStatus.DNS, 0),
        ]
        for event, car, status, laps, expected, count in cases:
            session = replace(self.session, event_id=event)
            row = dict(self.row, raceId=event, driverNumber=car, positionText=status,
                       positionNumber="", laps=laps)
            result = normalize(session, row, line=1)
            self.assertEqual(result.classification.status, expected)
            self.assertFalse(result.classification.retired)
            self.assertEqual(result.classification.laps, count)
            self.assertEqual(dict(result.raw), row)
            self.assertTrue(result.correction)
            with self.assertRaisesRegex(ValueError, "stale"):
                normalize(session, dict(row, laps="1"), line=1)
