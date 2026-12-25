"""Small team and driver catalogue from the pinned F1DB season snapshot."""

import hashlib
import json
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from .import_2025 import rows


def catalogue(tables, teams, drivers):
    def lookup(table, field, keys, season=False):
        found = {}
        for row in tables[table]:
            if season and row["year"] != "2025":
                continue
            key = row[field]
            if key in keys:
                if key in found:
                    raise ValueError(f"Ambiguous {table} for {key}")
                found[key] = row
        if missing := keys - found.keys():
            raise ValueError(f"Missing {table} for {sorted(missing)}")
        return found

    frames = lookup("seasons-entrants-chassis", "constructorId", teams, True)
    motors = lookup("seasons-entrants-engines", "constructorId", teams, True)
    chassis = lookup("chassis", "id", {r["chassisId"] for r in frames.values()})
    engines = lookup("engines", "id", {r["engineId"] for r in motors.values()})
    cars = {}
    for team in sorted(teams):
        frame = chassis[frames[team]["chassisId"]]
        if frame["constructorId"] != team:
            raise ValueError(f"Wrong chassis for {team}")
        cars[team] = dict(chassis=frame["name"], engine=engines[motors[team]["engineId"]]["fullName"])

    roster = lookup("drivers", "id", drivers)
    countries = lookup("countries", "id", {d["nationalityCountryId"] for d in roster.values()})
    people = {}
    for key, driver in roster.items():
        country = countries[driver["nationalityCountryId"]]
        people[key] = dict(nationality=country["demonym"] or country["name"], born=driver["dateOfBirth"])
    return cars, people


def load_catalogue(history):
    manifest = json.loads(Path("docs/data-audit/2025-snapshot.json").read_bytes())
    data = (Path("data/raw") / ("f1db-" + manifest["release"]) / "f1db-csv.zip").read_bytes()
    if hashlib.sha256(data).hexdigest() != manifest["artifact"]["sha256"].lower():
        raise ValueError("Unexpected F1DB catalogue digest")
    columns = {
        "drivers": "id nationalityCountryId dateOfBirth", "countries": "id demonym name",
        "seasons-entrants-chassis": "year constructorId chassisId",
        "seasons-entrants-engines": "year constructorId engineId",
        "chassis": "id name constructorId", "engines": "id fullName",
    }
    with ZipFile(BytesIO(data)) as archive:
        tables = {name: [r for _, r in rows(archive, f"f1db-{name}.csv", fields)]
                  for name, fields in columns.items()}
    return catalogue(tables, {r.entry.constructor.id for r in history}, {r.entry.driver.id for r in history})
