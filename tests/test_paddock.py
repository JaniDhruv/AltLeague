import unittest

from altleague.paddock import catalogue


class PaddockTests(unittest.TestCase):
    def setUp(self):
        self.tables = {
            "drivers": [dict(id="driver", nationalityCountryId="gb", dateOfBirth="2001-01-01")],
            "countries": [dict(id="gb", name="United Kingdom", demonym="British")],
            "seasons-entrants-chassis": [
                dict(year="2024", constructorId="team", chassisId="old"),
                dict(year="2025", constructorId="team", chassisId="new")],
            "chassis": [dict(id="new", name="X25", constructorId="team")],
            "seasons-entrants-engines": [dict(year="2025", constructorId="team", engineId="v6")],
            "engines": [dict(id="v6", fullName="Example V6")],
        }

    def test_metadata_scoped_to_season_and_roster(self):
        cars, people = catalogue(self.tables, {"team"}, {"driver"})
        self.assertEqual(cars["team"], {"chassis": "X25", "engine": "Example V6"})
        self.assertEqual(people["driver"], {"nationality": "British", "born": "2001-01-01"})

    def test_unknown_driver_and_ambiguous_chassis_are_rejected(self):
        with self.assertRaises(ValueError):
            catalogue(self.tables, {"team"}, {"absent"})
        self.tables["seasons-entrants-chassis"].append(dict(year="2025", constructorId="team", chassisId="old"))
        with self.assertRaises(ValueError):
            catalogue(self.tables, {"team"}, {"driver"})
