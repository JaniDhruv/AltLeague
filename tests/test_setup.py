import unittest
from pathlib import Path


class SetupTests(unittest.TestCase):
    def test_import_local_engine(self):
        import altleague

        root = Path(__file__).resolve().parents[1]
        self.assertEqual(Path(altleague.__file__).resolve(), root / "altleague" / "__init__.py")
