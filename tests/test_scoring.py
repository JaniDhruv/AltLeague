import unittest
from dataclasses import replace

from altleague.domain import Classification, FinishStatus, Season, Session, SessionKind
from altleague.f1db import PROFILE_2025
from altleague.scoring import event_points


class PointsTests(unittest.TestCase):
    race = Session(Season(2025, "fixture"), "1127", SessionKind.RACE,
                   replace(PROFILE_2025, version="2025-issue-4"))
    sprint = replace(race, kind=SessionKind.SPRINT)

    def test_grand_prix_and_sprint_have_different_cutoffs(self):
        for session, expected in [
            (self.race, [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0]),
            (self.sprint, [8, 7, 6, 5, 4, 3, 2, 1, 0]),
        ]:
            for position, points in enumerate(expected, 1):
                with self.subTest(kind=session.kind, position=position):
                    result = Classification(FinishStatus.CLASSIFIED, position, 19)
                    self.assertEqual(event_points(session, result), points)

    def test_no_points_for_excluded_entries(self):
        for status in (FinishStatus.NC, FinishStatus.DNS, FinishStatus.DSQ, FinishStatus.WITHDRAWN):
            for session in (self.race, self.sprint):
                self.assertEqual(event_points(session, Classification(status, None, None)), 0)

    def test_classification_survives_retirement_and_no_fastest_lap_bonus(self):
        later = replace(self.race, event_id="1140", profile=PROFILE_2025)
        tenth = Classification(FinishStatus.CLASSIFIED, 10, 64, retired=True)
        self.assertEqual(event_points(later, tenth), 1)
        self.assertEqual(event_points(later, replace(tenth, position=18)), 0)
        self.assertEqual(event_points(later, Classification(FinishStatus.CLASSIFIED, 1, 72)), 25)

    def test_reject_unsupported_session_instead_of_using_race_points(self):
        first = Classification(FinishStatus.CLASSIFIED, 1, 20)
        for bad in (replace(self.race, kind="practice"),
                    replace(self.race, season=Season(2024, "fixture"))):
            with self.assertRaises(ValueError):
                event_points(bad, first)
