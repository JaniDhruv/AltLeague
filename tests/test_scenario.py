import unittest
from dataclasses import replace

from altleague.domain import Driver, EvidenceRef, FinishStatus, ReviewDecision, Scenario
from altleague.scenario import ENGINE_VERSION, validate
from tests.test_championship import finish


def mechanical(row):
    entry = row.entry
    key = f"{entry.session.event_id}/{entry.session.kind}/{entry.driver.id}"
    evidence = EvidenceRef("fixture", key, ReviewDecision.MECHANICAL_CONFIRMED)
    return replace(row, classification=replace(row.classification, retired=True, evidence=evidence))


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.rows = (finish("1", "a", "red", 1, 1),
                     mechanical(finish("1", "b", "blue", 2, FinishStatus.NC)),
                     finish("1", "c", "red", 3, FinishStatus.DSQ))
        self.case = Scenario(self.rows[0].entry.session, Driver("b"), 2, True, ENGINE_VERSION)

    def test_require_exact_session_driver_and_acknowledgement(self):
        self.assertEqual(validate(self.rows, self.case), self.rows[1])
        for change in [dict(session=replace(self.case.session, event_id="2")),
                       dict(driver=Driver("unknown")), dict(engine_version="old"),
                       dict(assumption_acknowledged=False), dict(assumption_acknowledged=1)]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate(self.rows, replace(self.case, **change))

    def test_only_classified_plus_selected_driver_can_fill_slots(self):
        for position in (-1, 0, 1.5, True, "2", 3):
            with self.subTest(position=position), self.assertRaisesRegex(ValueError, "position"):
                validate(self.rows, replace(self.case, position=position))

    def test_excluded_and_unconfirmed_results(self):
        for status in (FinishStatus.DSQ, FinishStatus.DNS, FinishStatus.WITHDRAWN):
            bad = replace(self.rows[1].classification, status=status, retired=False, laps=None)
            with self.assertRaisesRegex(ValueError, status.value):
                validate((replace(self.rows[1], classification=bad),), self.case)
        original = self.rows[1].classification
        for decision in ReviewDecision:
            if decision != ReviewDecision.MECHANICAL_CONFIRMED:
                bad = replace(original, evidence=replace(original.evidence, decision=decision))
                with self.assertRaisesRegex(ValueError, "mechanical"):
                    validate((replace(self.rows[1], classification=bad),), self.case)
        for driver in ("a", "c"):
            with self.assertRaises(ValueError):
                validate(self.rows, replace(self.case, driver=Driver(driver)))

    def test_reject_duplicates_and_unresolved_classification(self):
        for extra in [self.rows[1], finish("1", "d", "blue", 4, 3)]:
            with self.assertRaises(ValueError):
                validate((*self.rows, extra), self.case)
