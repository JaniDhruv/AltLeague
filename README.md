# AltLeague
Explore the “what ifs” of Formula 1. Change a finish, follow the points through the season and see how both championships would change.

[2025 Core v1.0.0 · Setup, release notes and limitations](docs/2025-core-release.md) · [Performance results](docs/performance-2025.md)

## Replay a 2025 Grand Prix

Choose **Take the wheel** for Final Straight, an original arcade sprint. Draft, steer and boost to pass. The resulting finish feeds into a single-race what-if. Switch between Zandvoort, Imola and Monaco using the episode arrows. Sound effects are optional.

Start with **Championship Heist** to hunt for the five title-changing finishes, or use **Multiverse → Timeline tree** to combine edits and experiment with GP scoring. **Season globe** opens race stories. **Drivers** includes rivalry cards and constructor breakdowns. **Daily grid** offers three puzzles per day. Inside a race, **Lap ghosts** illustrates two recorded durations at constant speed without GPS tracking.

[Race Room](docs/race-room.md) covers all 24 Grands Prix. Play or scrub through a race, compare two drivers, jump to a lead change and check the underlying timing records. Follow the [local setup](docs/race-room.md#build-and-open), run `python -m altleague.race_room` and open `data/normalized/race-room.html`. The timing data is for non-commercial use.

## Try the 2025 what-if demo

With the pinned archive available, run `python -m altleague.demo` and open `data/normalized/altleague.html` in a browser. Choose **Single race** for the Dutch GP walkthrough or **Full season** to browse all 30 sessions, combine assumed finishes, compare running totals and inspect theoretical points ceilings. The [demo guide](docs/demo.md) covers editable presets, file formats and setup.

## Run the offline tests

Install [CPython](https://www.python.org/downloads/) and [Node.js](https://nodejs.org/en/download) matching the versions in `.python-version` and `.node-version`. From the repository root run both commands. No package installation, credentials or race downloads are needed.

```sh
python -m unittest
node --test scripts/tests/*.test.mjs
```

On Windows with uv and the pinned interpreter already installed, use `uv run --offline --no-project python -m unittest` if the Store alias fails. The first command discovers engine tests in `tests/`. The second checks the committed evidence.

See the [toolchain](docs/toolchain.md), [2025 roadmap](docs/2025-roadmap.md) and [data audit](docs/data-audit/README.md) for the separate full-season comparison.

## Replay the 2025 season

With the [pinned F1DB archive](docs/data-audit/README.md#production-import) in place, run `python -m altleague.replay` from the repository root. The command prints both championship tables and a list of discrepancies. A nonzero exit signals an input failure or a discrepancy.

The [verified replay](docs/data-audit/2025-replay-report.json) covers the actual 2025 season. All 30 sessions awarded full points. The engine uses corrected classifications, attributes each entry to its constructor that weekend and breaks championship ties using Grand Prix finishes.
