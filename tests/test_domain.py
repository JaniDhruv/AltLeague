import unittest
from dataclasses import FrozenInstanceError, replace

from altleague.domain import (
    Classification, Constructor, Driver, EventEntry, EvidenceRef, FinishStatus,
    ReviewDecision, Scenario, ScoringProfile, Season, Session, SessionKind,
)


class DomainTests(unittest.TestCase):
    def setUp(self):
        self.season = Season(2025, "f1db-2026.23.0")
        self.profile = ScoringProfile("2025-issue-4", (25, 18, 15), (8, 7, 6))
        self.china = Session(self.season, "1127", SessionKind.SPRINT, self.profile)

    def test_team_membership_is_local_to_entry(self):
        driver = Driver("yuki-tsunoda")
        early = EventEntry(self.china, driver, Constructor("racing-bulls"), 22)
        japan = replace(self.china, event_id="1128", kind=SessionKind.RACE)
        later = EventEntry(japan, driver, Constructor("red-bull"), 22)
        self.assertEqual(early.driver, later.driver)
        self.assertNotEqual(early.constructor, later.constructor)
        self.assertFalse(hasattr(driver, "constructor"))
        self.assertNotEqual(self.china, replace(self.china, kind=SessionKind.RACE))
        with self.assertRaises(FrozenInstanceError):
            early.constructor = later.constructor

    def test_retirement_evidence_does_not_replace_classified_position(self):
        review = EvidenceRef("2025-retirement-decisions.json", "1140/race/4",
                             ReviewDecision.MECHANICAL_CONFIRMED)
        result = Classification(FinishStatus.CLASSIFIED, 18, 64, retired=True, evidence=review)
        self.assertEqual(result.position, 18)
        self.assertTrue(result.retired)
        self.assertEqual(result.evidence, review)
        self.assertIsNone(Classification(FinishStatus.DNS, None, None).laps)
        self.assertEqual(Classification(FinishStatus.DNS, None, 0).laps, 0)

    def test_invalid_classification_states_fail(self):
        for position in (None, 0, -1, True, 1.5):
            with self.subTest(position=position), self.assertRaises(ValueError):
                Classification(FinishStatus.CLASSIFIED, position, 1)
        for status in (FinishStatus.NC, FinishStatus.DSQ, FinishStatus.DNS, FinishStatus.WITHDRAWN):
            with self.subTest(status=status), self.assertRaises(ValueError):
                Classification(status, 1, 0)
        with self.assertRaises(ValueError):
            Classification(FinishStatus.NC, None, -1)
        with self.assertRaises(ValueError):
            Classification(FinishStatus.DNS, None, 0, retired=True)

    def test_reject_unknown_status_and_laps_for_non_starters(self):
        with self.assertRaises(ValueError):
            Classification("unknown", None, 0)
        for status in (FinishStatus.DNS, FinishStatus.WITHDRAWN):
            with self.subTest(status=status), self.assertRaises(ValueError):
                Classification(status, None, 2)

    def test_scenario_keeps_versions_and_assumption_apart_from_history(self):
        race = replace(self.china, kind=SessionKind.RACE)
        scenario = Scenario(race, Driver("fernando-alonso"), 10,
                            assumption_acknowledged=True, engine_version="test-engine")
        self.assertEqual(scenario.schema_version, 1)
        self.assertEqual(scenario.session.season.snapshot, "f1db-2026.23.0")
        self.assertEqual(scenario.session.profile.version, "2025-issue-4")
        self.assertNotEqual(scenario, replace(scenario, position=11))
        self.assertEqual(scenario.position, 10)

    def test_mutable_points_input_cannot_change_profile(self):
        points = [25, 18]
        profile = ScoringProfile("test", points, (8,))
        points[0] = 0
        self.assertEqual(profile.race_points, (25, 18))
