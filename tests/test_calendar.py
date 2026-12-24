import unittest

from altleague.demo import calendar
from altleague.domain import FinishStatus
from tests.test_championship import finish


class CalendarTests(unittest.TestCase):
    def test_session_order_status_and_evidence_are_preserved(self):
        rows = [finish("1", "a", "red", 1, 1, sprint=True),
                finish("1", "a", "red", 1, FinishStatus.DSQ),
                finish("1", "b", "blue", 2, FinishStatus.NC)]
        reviews = [dict(raceId="1", session="race", driverId="a",
                        note="Exclusion stands", decision="UNSUPPORTED")]
        options = [dict(raceId="1", session="race", driver="b")]
        sessions = calendar(rows, reviews, {"1": ("1", "demo")}, options)
        self.assertEqual([s["key"] for s in sessions], ["1/sprint", "1/race"])
        winner = sessions[0]["rows"][0]
        self.assertEqual((winner["points"], winner["eligible"]), (8, False))
        self.assertIn("sprint", winner["reason"].lower())
        banned, eligible = sessions[1]["rows"]
        self.assertEqual((banned["position"], banned["points"]), ("DSQ", 0))
        self.assertIn("Exclusion stands", banned["reason"])
        self.assertTrue(eligible["eligible"])
        self.assertEqual(eligible["team"], "blue")
