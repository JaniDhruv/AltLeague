# AltLeague

**Could one different finish have changed the 2025 Formula 1 champion?**

Lando Norris beat Max Verstappen by two points. AltLeague lets you replay the season, give a retired driver a finishing position and see who gains or loses points in both championships. Of the **182** single-race choices, **five** change the drivers’ champion. Can you find them all?

[Run locally](#run-locally) · [Race Room guide](docs/race-room.md) · [Core v1.0.0](docs/2025-core-release.md) · [Verified standings](docs/data-audit/2025-replay-report.json) · [Roadmap](docs/2025-roadmap.md)

![AltLeague Paddock showing the Ferrari SF-25 concept car in the interactive garage](docs/images/paddock.png)

<details>
<summary><strong>Reveal one title-changing finish</strong></summary>

In **Championship Heist**, choose the Emilia Romagna GP, put Kimi Antonelli in P2 and select **Test this finish**. Verstappen still wins at Imola. Norris drops from second to third and loses three points.

| Season total | History | With Antonelli P2 |
| --- | ---: | ---: |
| Lando Norris | **423** | 420 |
| Max Verstappen | 421 | **421** |

Verstappen takes the title by one point without scoring another point himself. McLaren loses six points because Oscar Piastri also moves down a place. Every other race stays as recorded.

</details>

## Explore the season

**Race Room** is the fan experience on the current branch. **2025 Core** is the standalone championship calculator. Both work offline after setup.

| In Race Room | Try this |
| --- | --- |
| [Paddock](docs/race-room.md#paddock-studio) | Tour 10 garages, rotate a 3D car and pin a driver. Pick a points bar to see both teammates, then switch Red Bull from round 2 to round 3 to see the seat swap. |
| [GP recap](docs/race-room.md#gp-recap) | Pick any race and jump from the podium to a driver's feed. In China, compare Hamilton's lap 41 with his final classification. |
| [Race replay](docs/race-room.md#build-and-open) | Pick any of the 24 Grands Prix on the globe. Scrub through the timing tower, jump to a pit stop or compare two recorded lap times with Lap ghosts. |
| [Drivers](docs/race-room.md#rivalries-and-teams) | Compare rivals across all 30 scoring sessions, see who contributed each team’s points and save a season recap. |
| [Multiverse](docs/race-room.md#timeline-tree) | Hunt for the five title changes, fork a timeline or try double points at Abu Dhabi. |
| [Final Straight](docs/race-room.md#final-straight) | Draft, steer and boost past a rival at Zandvoort, Imola or Monaco. Take your arcade finish into a what-if. |
| [Harbour Circuit](docs/race-room.md#harbour-circuit) | Choose **Race weekend** for the garage briefing, optional practice and qualifying, or **Direct GP** to qualify or draw a random P1–P8 start. Race seven rivals with Rio Vega on the radio. After the podium or garage debrief, give Kai Mercer a [post-race interview](docs/harbour-weekend.md#r42-interview) about your drive. |
| [Daily grid](docs/race-room.md#daily-grid) and [Predict the past](docs/race-room.md#predict-the-past) | Solve three daily puzzles or call which driver will be ahead five laps later. |

<details>
<summary>See the cockpit and mobile experience</summary>

![The cockpit view at Harbour Circuit on the approach to turn one](docs/images/cockpit.png)

<p>
  <img src="docs/images/driver-pass.png" width="24%" alt="Lando Norris driver pass and race selector">
  <img src="docs/images/final-straight.png" width="24%" alt="Final Straight on a phone with steering and boost controls">
  <img src="docs/images/harbour-circuit.png" width="24%" alt="Eight cars accelerating away from the Harbour Circuit grid">
  <img src="docs/images/what-if.png" width="24%" alt="The Dutch GP what-if with Norris moved from P18 to P4">
</p>

</details>

In **Core**, [try the Dutch GP walkthrough](docs/demo.md#single-race-walkthrough) or combine changes across seven eligible races. Compare running totals, inspect theoretical points ceilings and export a versioned JSON file to reproduce your scenario.

## Run locally

Use [Python 3.14.7](.python-version) from the repository root. The builds use the standard library. Create the directories below, keep both ZIPs intact and save the files without changing their contents. **Core needs only the first download. Race Room needs all four** and the current checkout.

| Download | Save as |
| --- | --- |
| [F1DB results](https://github.com/f1db/f1db/releases/download/v2026.23.0/f1db-csv.zip) | `data/raw/f1db-v2026.23.0/f1db-csv.zip` |
| [RaceData timing](https://github.com/TracingInsights/RaceData/releases/download/data-e3dc87c/data.zip) | `data/raw/jolpica/laps.zip` |
| [Circuit outlines](https://raw.githubusercontent.com/bacinger/f1-circuits/fda4a2f74728fa033c81ba8d3b628966a4a095d2/f1-circuits.geojson) | `data/raw/jolpica/f1-circuits.geojson` |
| [Circuit licence](https://raw.githubusercontent.com/bacinger/f1-circuits/fda4a2f74728fa033c81ba8d3b628966a4a095d2/LICENSE.md) | `data/raw/jolpica/LICENSE.md` |

Run the command for your chosen app, then open the generated file directly in a browser. Only external evidence links need internet access.

| App | Build command | Open |
| --- | --- | --- |
| Race Room | `python -m altleague.race_room` | `data/normalized/race-room.html` |
| Core | `python -m altleague.demo` | `data/normalized/altleague.html` |

On Windows, if the Python shortcut fails and the pinned interpreter is installed with uv, replace `python` with `uv run --offline --no-project python`.

## How the results work

- **History.** The [season replay](docs/data-audit/2025-replay-report.json) matches both championship tables across 24 Grands Prix and six sprints. Points follow each driver’s constructor that weekend. Ties use Grand Prix finish counts.
- **What-ifs.** You supply the finish for one [confirmed mechanical retirement](docs/data-audit/2025-retirement-decisions.json) per eligible GP. Other classified drivers keep their relative order. Disqualifications and sprint results stand. The engine recalculates points without inventing new laps or strategy.
- **Illustration.** Race Room contains 26,657 recorded lap times. Circuit motion illustrates timing without GPS. The garages share an original 3D car model with concept liveries. The driving games are fictional.
- **Next.** The [modelling roadmap](docs/2025-roadmap.md#g-acquire-modelling-evidence) starts with data coverage and evaluation. Finish probabilities and Monte Carlo seasons remain future work.

## Run the offline tests

Use the pinned [Python](.python-version) and [Node.js](.node-version) versions. These suites run without race downloads, credentials or third-party packages.

```sh
python -m unittest
node --test scripts/tests/*.test.mjs
```

## Replay the 2025 season

With the F1DB ZIP in place, run `python -m altleague.replay` to print both standings and any discrepancies. After building Core, run `node scripts/verify-season.mjs` to compare the browser calculations with Python.

[Toolchain](docs/toolchain.md) · [Data audit](docs/data-audit/README.md) · [Browser checks and performance](docs/performance-2025.md) · [Task log](docs/task-log.md)

## Code and data

AltLeague is an independent fan project. The code uses the [GNU AGPL v3](LICENSE). [F1DB](https://github.com/f1db/f1db) results by Marcel Overdijk and contributors are adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Keep Race Room local and non-commercial. Its adapted Ergast/Jolpica timing via TracingInsights uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See the [source credits](docs/race-room.md#evidence) for timing, circuit outlines and geography. Raw downloads and generated apps stay outside Git.
