"""Build the local, non-commercial 2025 Race Room from pinned evidence."""

import base64
import csv
import hashlib
import json
import math
from collections import defaultdict
from io import BytesIO, TextIOWrapper
from pathlib import Path
from zipfile import ZipFile

from .demo import build_cases, calendar as core_calendar
from .import_2025 import REVIEWS, load_2025
from .paddock import load_catalogue

RAW = Path("data/raw/jolpica")
MAP_REF = "fda4a2f74728fa033c81ba8d3b628966a4a095d2"
MAP_ROOT = f"https://raw.githubusercontent.com/bacinger/f1-circuits/{MAP_REF}"
ARCHIVE = "https://github.com/TracingInsights/RaceData/releases/download/data-e3dc87c/data.zip"
SOURCES = {
    "laps.zip": (ARCHIVE, "8741d3a6c06fa141618aced64c4e19400103d9e947109a348e2f6d706d0e2fdb"),
    "f1-circuits.geojson": (f"{MAP_ROOT}/f1-circuits.geojson",
                           "71b8ca6b456994c34320f39c1f5682a09cab87f632e4eb3f5b318106ba609c63"),
    "LICENSE.md": (f"{MAP_ROOT}/LICENSE.md",
                   "f093960027c8ebcc3220000b8316ec29cc6f9149b7625ebad02524bf44ebf2f3"),
}
# Round order for this season only.
CIRCUITS = """au-1953 cn-2004 jp-1962 bh-2002 sa-2021 us-2022 it-1953 mc-1929
es-1991 ca-1978 at-1969 gb-1948 be-1925 hu-1986 nl-1948 it-1922
az-2016 sg-2008 us-2012 mx-1962 br-1940 us-2023 qa-2004 ae-2009""".split()


def verified(path, digest):
    content = path.read_bytes()
    if hashlib.sha256(content).hexdigest() != digest:
        raise ValueError(f"{path}: unexpected digest")
    return content


def assemble(drivers, laps, stops):
    """Index observed driver laps. Missing final times stay missing even for DSQs."""
    samples = {}
    positions = defaultdict(set)
    for car, lap, pos, ms in laps:
        if (car not in drivers or lap < 1 or ms <= 0 or not 1 <= pos <= 20
                or (car, lap) in samples or pos in positions[lap]):
            raise ValueError(f"Invalid timing row for #{car} lap {lap}")
        positions[lap].add(pos)
        samples[car, lap] = [pos, ms]
    if not positions or any(1 not in pos for pos in positions.values()):
        raise ValueError("Missing leader")
    for car, lap, duration in stops:
        sample = samples.get((car, lap))
        if not sample or len(sample) != 2:
            raise ValueError(f"Unmatched or repeated stop for #{car} lap {lap}")
        sample.append(duration)
    total = max(positions)
    for car, driver in drivers.items():
        series = [samples[car, n] for n in range(1, total + 1) if (car, n) in samples]
        if any((car, n) not in samples for n in range(1, len(series) + 1)):
            raise ValueError(f"Missing lap for #{car}")
        if driver["completed"] not in (None, len(series)):
            raise ValueError(f"Lap count differs from classification for #{car}")
        driver["laps"] = series
    return total


def circuit_path(coords):
    """Fit a local equirectangular projection into a 300 by 140 SVG."""
    lon, lat = zip(*coords)
    west, north = min(lon), max(lat)
    stretch = math.cos(math.radians(sum(lat) / len(lat)))
    x = [(v - west) * stretch for v in lon]
    y = [north - v for v in lat]
    scale = min(limit / span for limit, span in [(280, max(x)), (130, max(y))] if span)
    dx, dy = (300 - max(x) * scale) / 2, (140 - max(y) * scale) / 2
    return "M" + " ".join(f"{dx+a*scale:.1f},{dy+b*scale:.1f}" for a, b in zip(x, y))


def records(archive, name):
    with TextIOWrapper(archive.open(name + ".csv"), encoding="utf-8-sig", newline="") as src:
        yield from csv.DictReader(src, strict=True)


def season():
    files = {name: verified(RAW / name, sha) for name, (_, sha) in SOURCES.items()}
    tracks = {f["properties"]["id"]: circuit_path(f["geometry"]["coordinates"])
              for f in json.loads(files["f1-circuits.geojson"])["features"]
              if f["properties"]["id"] in CIRCUITS}
    audit = json.loads(Path("docs/data-audit/2025-session-oracles.json").read_bytes())
    links = {r["raceId"]: r["url"] for r in audit["sessions"] if r["session"] == "race"}
    entries = defaultdict(list)
    history = load_2025()
    for row in history:
        if row.entry.session.kind == "race":
            entries[int(dict(row.raw)["round"])].append(row)

    with ZipFile(BytesIO(files["laps.zip"])) as archive:
        events = {r["raceId"]: r for r in records(archive, "races") if r["year"] == "2025"}
        circuits = {r["circuitId"]: r for r in records(archive, "circuits")}
        people = {r["driverId"]: r for r in records(archive, "drivers")}
        grouped = defaultdict(list)
        for table in ("results", "lap_times", "pit_stops"):
            for r in records(archive, table):
                if r["raceId"] in events:
                    grouped[r["raceId"], table].append(r)

    races = []
    for rid, event in sorted(events.items(), key=lambda pair: int(pair[1]["round"])):
        rnd = int(event["round"])
        circuit = circuits[event["circuitId"]]
        cars = {r["driverId"]: r["number"] for r in grouped[rid, "results"]}
        by_number = {number: people[key] for key, number in cars.items()}
        drivers = {}
        for row in entries[rnd]:
            entry, result = row.entry, row.classification
            number = str(entry.car)
            # Stroll withdrew in Spain and has no result in the timing archive.
            person = by_number.get(number)
            if not person and (rnd, number, result.status.value) == (9, "18", "WITHDRAWN"):
                person = next(p for p in people.values() if p["driverRef"] == "stroll")
            if not person or person["driverRef"].replace("_", "-") not in entry.driver.id:
                raise ValueError(f"Identity mismatch round {rnd} #{number}")
            drivers[number] = dict(id=entry.driver.id, code=person["code"], name=person["forename"] + " " + person["surname"],
                                   team=entry.constructor.id, number=number, sourceId=person["driverId"],
                                   finish=result.position or result.status.value,
                                   completed=result.laps, points=row.source_points)
        laps = [(cars[r["driverId"]], int(r["lap"]), int(r["position"]), int(r["milliseconds"]))
                for r in grouped[rid, "lap_times"]]
        stops = [(cars[r["driverId"]], int(r["lap"]), r["duration"])
                 for r in grouped[rid, "pit_stops"]]
        total = assemble(drivers, laps, stops)
        races.append(dict(round=rnd, raceId=rid, title=event["name"], date=event["date"],
                          circuit=circuit["name"], location=circuit["location"],
                          lat=float(circuit["lat"]), lon=float(circuit["lng"]),
                          track=tracks[CIRCUITS[rnd - 1]], total=total, drivers=list(drivers.values()),
                          official=links[entries[rnd][0].entry.session.event_id]))
    if [r["round"] for r in races] != list(range(1, 25)):
        raise ValueError("Expected all 24 Grands Prix")
    decisions = json.loads((Path("docs/data-audit") / REVIEWS).read_bytes())["decisions"]
    calendar = {entries[r["round"]][0].entry.session.event_id: (r["round"], r["title"]) for r in races}
    cases = build_cases(history, decisions, calendar)
    for case in cases:
        event = races[case["round"] - 1]
        driver = next(d for d in event["drivers"] if d["id"] == case["driver"])
        if len(driver["laps"]) != case["laps"]:
            raise ValueError("Retirement case and timing archive disagree")
        case.update(code=driver["code"], name=driver["name"])
    sessions = core_calendar(history, decisions, calendar, cases)
    mask = Path(__file__).with_name("room").joinpath("land.b64").read_text(encoding="ascii")
    cars, people = load_catalogue(history)
    return dict(races=races, cases=cases, sessions=sessions, land=mask.strip(), cars=cars, people=people,
                mapLicense=files["LICENSE.md"].decode(), mapRef=MAP_REF)


def render(data):
    folder = Path(__file__).with_name("room")

    def read(name):
        return (folder / name).read_text(encoding="utf-8")

    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    scripts = ["../web/scenario-files.js", "../web/season.js", "room.js", "fan.js",
               "branch.js", "quiz.js", "studio.js", "tree.js", "atlas.js", "rivals.js", "daily.js", "motion.js",
               "dash.js", "circuit.js", "trackside.js", "drive.js",
               "showcar.js", "passes.js", "garage.js", "grand-prix.js", "harbour.js",
               "driver-hands.js", "preparation.js", "cockpit.js", "visor.js", "radio.js", "interview.js",
               "press.js", "race-tv.js", "race-day.js", "recap.js",
               "engineer.js", "race-suit.js", "ceremony.js", "arrival.js", "briefing.js"]
    styles = ["style.css", "fan.css", "studio.css", "drive.css", "garage.css", "race-day.css", "recap.css",
              "briefing.css", "press.css"]
    return (read("template.html").replace("/* css */", "\n".join(map(read, styles)))
            .replace("/* pit-bay */", base64.b64encode((folder / "pit-bay.png").read_bytes()).decode("ascii"))
            .replace("/* js */", "\n".join(map(read, scripts)))
            .replace("/* rio-briefing.mp3 */", "data:audio/mpeg;base64," +
                     base64.b64encode((folder / "rio-briefing.mp3").read_bytes()).decode("ascii"))
            .replace("/* rio-radio.mp3 */", "data:audio/mpeg;base64," +
                     base64.b64encode((folder / "rio-radio.mp3").read_bytes()).decode("ascii"))
            .replace("/* kai-interview.mp3 */", "data:audio/mpeg;base64," +
                     base64.b64encode((folder / "kai-interview.mp3").read_bytes()).decode("ascii"))
            .replace("/* evidence */", payload))


if __name__ == "__main__":
    output = Path("data/normalized/race-room.html")
    output.parent.mkdir(exist_ok=True, parents=True)
    output.write_text(render(season()), encoding="utf-8", newline="\n")
    print(output.resolve())
