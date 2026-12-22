import hashlib
import unittest
from io import BytesIO
from zipfile import ZipFile

from altleague.import_2025 import import_snapshot, report


class ImportTests(unittest.TestCase):
    def setUp(self):
        header = ("year,round,raceId,driverId,constructorId,driverNumber,positionNumber,"
                  "positionText,reasonRetired,laps,points\n")
        self.race = "f1db-races-race-results.csv"
        self.sprint = "f1db-races-sprint-race-results.csv"
        self.files = {
            "f1db-drivers.csv": "id\na\nb\n",
            "f1db-constructors.csv": "id\nred\nblue\n",
            "f1db-races.csv": "id,year,round,sprintRaceDate\n99,2025,1,2025-03-01\n",
            self.race: header + "2025,1,99,a,red,1,1,1,,50,25\n"
                                '2025,1,99,b,blue,2,,DNF,"motor, rear",4,\n',
            self.sprint: header + "2025,1,99,a,red,1,2,2,,10,7\n2025,1,99,b,blue,2,1,1,,10,8\n",
        }
        self.coverage = [dict(raceId="99", session=k, round="1", resultRows="2",
                              rulesProfile="2025-issue-4") for k in ("race", "sprint")]
        self.expected = dict(races=1, sprints=1, raceRows=2, sprintRows=2, reviewRows=1)
        self.review = dict(raceId="99", session="race", driverId="b", car=2,
                           sourceReason="motor, rear", sourceStatus="DNF", position="NC",
                           decision="AMBIGUOUS")

    def load(self, *, reviews=None, digest=None):
        stream = BytesIO()
        with ZipFile(stream, "w") as archive:
            for name, content in self.files.items():
                archive.writestr(name, content)
        data = stream.getvalue()
        manifest = dict(season=2025, release="fixture", expected=self.expected,
                        artifact=dict(sha256=digest or hashlib.sha256(data).hexdigest()))
        return import_snapshot(data, manifest, self.coverage,
                               [self.review] if reviews is None else reviews)

    def test_join_preserves_both_sessions_and_evidence(self):
        results = self.load()
        self.assertEqual(len(results), 4)
        retired = next(r for r in results if r.classification.retired)
        self.assertEqual(retired.classification.evidence.key, "99/race/b")
        self.assertEqual(retired.line, 3)
        self.assertEqual(retired.entry.session.profile.version, "2025-issue-4")
        self.assertEqual(dict(retired.raw)["reasonRetired"], "motor, rear")
        self.assertEqual(report(results)["statuses"], {"CLASSIFIED": 3, "NC": 1})

    def test_archive_identity_and_inventory(self):
        with self.assertRaisesRegex(ValueError, "digest"):
            self.load(digest="bad")
        self.expected["raceRows"] = 3
        with self.assertRaisesRegex(ValueError, "raceRows"):
            self.load()

    def test_duplicate_or_inconsistent_joins(self):
        original = self.files[self.race]
        for old, new in [("b,blue", "a,blue"), ("blue,2", "blue,1"),
                         ("b,blue", "missing,blue"), ("b,blue", "b,unknown"),
                         ("1,99,b", "1,98,b"), ("1,99,b", "2,99,b"),
                         ("2,,DNF", "2,1,1"), ("1,1,1,,50", "1,2,2,,50")]:
            with self.subTest(change=new), self.assertRaises(ValueError):
                self.files[self.race] = original.replace(old, new)
                self.load()

    def test_duplicate_catalog_and_broken_csv(self):
        self.files["f1db-drivers.csv"] += "a\n"
        with self.assertRaisesRegex(ValueError, "duplicate"):
            self.load()
        self.files["f1db-drivers.csv"] = "id\na\nb\n"
        self.files[self.race] += "2025,1\n"
        with self.assertRaisesRegex(ValueError, "csv:4"):
            self.load()

    def test_stale_missing_and_duplicate_reviews(self):
        for reviews in ([], [self.review] * 2, [dict(self.review, car=3)],
                        [dict(self.review, sourceReason="other")]):
            with self.subTest(reviews=reviews), self.assertRaises(ValueError):
                self.load(reviews=reviews)

    def test_missing_sprint_and_incomplete_fields(self):
        self.files[self.sprint] = self.files[self.sprint].splitlines()[0] + "\n"
        with self.assertRaisesRegex(ValueError, "field"):
            self.load()
