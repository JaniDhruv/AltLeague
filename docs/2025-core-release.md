# AltLeague 2025 Core v1.0.0

Local release · December 24, 2026

## Release notes

This release covers the 2025 Formula 1 season. The [historical replay](data-audit/2025-replay-report.json) matches the points and order of 21 drivers and 10 constructors across 24 Grands Prix and six sprints. The offline interface supports 10 confirmed mechanical retirements in seven races, 182 individual finish choices and four editable presets.

Open `data/normalized/altleague.html` directly in a browser. Evidence links need internet access. Calculations, resets and JSON round trips work offline. Use the [walkthrough](demo.md) to explore the Dutch Grand Prix or combine a Dutch and Chinese result.

## Build from the tag

Start from a clean checkout of `v1.0.0`. Use Python 3.14.7 and Node 22.18.0 from the version files. Python alone can build the standalone app. If the Windows Python shortcut fails, substitute `uv run --offline --no-project python` when the pinned interpreter is already installed.

1. Download the [F1DB v2026.23.0 CSV archive](https://github.com/f1db/f1db/releases/download/v2026.23.0/f1db-csv.zip) into `data/raw/f1db-v2026.23.0/f1db-csv.zip`. Create the directories if needed. Keep the ZIP intact. The importer checks its SHA-256 against the [snapshot manifest](data-audit/2025-snapshot.json).
2. Run the following from the repository root. Stop if any command fails. The first two test suites also run without the ZIP.

```sh
python -m unittest
node --test scripts/tests/*.test.mjs
python -m altleague.replay
python -m altleague.demo
node scripts/verify-season.mjs
node scripts/rehearse.mjs
```

3. The browser rehearsal uses installed Chrome. Set `CHROME_PATH` to its executable if needed. For the optional viewport, keyboard and timing checks, follow the [test driver setup](performance-2025.md#reproduction), then run `node scripts/check-layout.mjs` and `python -m scripts.benchmark`.

The ZIP, generated HTML and supporting `cases.js` stay outside Git. The standalone HTML embeds all required data and styles. A source preview through `altleague/web/index.html` needs the generated `cases.js` and local web assets.

### Verify the standalone file

The release uses UTF-8 with LF line endings. This check prints the SHA-256 digest and exits with an error if the file differs from the release build.

```sh
python -c "import hashlib,pathlib,sys; p=pathlib.Path('data/normalized/altleague.html'); h=hashlib.sha256(p.read_bytes()).hexdigest().upper(); print(h); sys.exit(h != 'C23BDDFB0E230CC0B2938DCA90639CB206C396B9162DB9A4A07ED3DC945ACF05')"
```

### Release verification

On 2026-12-24 a clean source export passed 50 Python and 29 Node tests without the archive. After adding the pinned archive, the standalone HTML matched the digest above. Historical replay matched the saved report, and all 182 individual outcomes agreed with the Python standings. Headless Chrome passed the scenario rehearsal, both JSON round trips, keyboard checks and five viewport widths. The final p95 timings were 237.5 ms for archive import, 53.2 ms for opening the HTML, 3.3 ms for the single change and 5.7 ms for the two-race preset. All four met the [recorded budgets](performance-2025.md).

## Scenario contract

- **Eligibility.** Only confirmed mechanical GP retirements can change. The [decision records](data-audit/2025-retirement-decisions.json) preserve evidence separately from assumptions. Ambiguous cases, disqualifications, non-starts, withdrawals, non-mechanical cases, unsupported cases and sprints stay fixed.
- **Position.** Confirm a whole-number finish starting at P1. The last valid slot equals the number of classified drivers plus one if the selected retiree was unclassified. A classified retirement already occupies one slot. A replacement removes that slot first. Other classified entries keep their relative order.
- **Scope.** Single race accepts one change. Full season accepts one per eligible GP, up to seven. Remove a conflicting edit before adding another. Applying a preset replaces the edit list after confirmation. The two workspaces have separate state. Export before reloading or closing the file.
- **Scoring.** Both championships use the corrected field, constructor at the event and full 2025 points tables. Ties use GP finish counts, including non-scoring places. An exhausted tie is marked for FIA determination. [Rules and evidence](data-audit/official-evidence.md) describe the historical decisions.
- **Files.** Single-race JSON uses schema 1 and a 4 KiB limit. Season JSON uses seasonSchema 1 and a 32 KiB limit, wrapping individual edits. Each edit identifies season, race, session, driver, assumed position, acknowledgement, snapshot, rules and engine. Engine `explicit-2025-v1` is separate from the application release version. Import into the same workspace. Invalid or incompatible files leave active results unchanged.
- **Limits.** A finish is supplied by the user. No new lap times, race strategy, reliability probabilities or downstream race effects are inferred. Theoretical ceilings consider each driver or team independently. This release does not simulate shortened awards, dead heats, simultaneous changes within one race or any other season.

## Attribution and distribution

AltLeague application code is covered by the [repository license](../LICENSE). Results are adapted from [F1DB](https://github.com/f1db/f1db/releases/tag/v2026.23.0) by Marcel Overdijk and contributors under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). AltLeague filtered 2025 entries, applied six [reviewed corrections](data-audit/README.md#session-reconciliation), attached eligibility evidence and calculated alternate results. Independent published classification references are linked per session in the [evidence set](data-audit/2025-session-oracles.json).

This is an independent local fan project. No public deployment, GitHub release, telemetry feed, account system or hosted storage is included.
