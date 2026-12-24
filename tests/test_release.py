import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from altleague.demo import build
from tests.test_reclassify import examples


class ReleaseTests(unittest.TestCase):
    def test_standalone_release_is_versioned_and_byte_stable(self):
        _, field, _ = next(examples())
        with tempfile.TemporaryDirectory() as directory, patch("altleague.demo.load_2025", return_value=field):
            root = Path(directory)
            audit = root / "docs/data-audit"
            audit.mkdir(parents=True)
            (audit / "2025-retirement-decisions.json").write_text(
                '{"decisions":[{"raceId":"1140","session":"race","driverId":"4",'
                '"note":"Fixture","evidenceUrl":"https://example.org/"}]}', encoding="utf-8")
            (audit / "2025-session-coverage.csv").write_text(
                "raceId,round,grandPrixId\n1140,15,netherlands\n", encoding="utf-8")
            artifact = build(root).read_bytes()
            self.assertIn(b"2025 Core v1.0.0", artifact)
            self.assertNotIn(b"\r", artifact)
            self.assertNotIn(str(root).encode(), artifact)
            self.assertEqual(build(root).read_bytes(), artifact)
