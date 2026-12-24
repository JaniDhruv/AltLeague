# Milestone 0 evidence record

The 2025 audit started on 2026-12-21. Results, rules and retirement interventions were reviewed on 2026-12-22. Uncertain causes remain excluded from the [Core release](../2025-core-release.md).

## Source and provenance

- F1DB by Marcel Overdijk and contributors: https://github.com/f1db/f1db
- Pinned release: https://github.com/f1db/f1db/releases/tag/v2026.23.0
- GitHub API reports publication at 2026-12-06T21:45:59Z. This is a verified pin, not a claim that it is the latest release.
- Download: https://github.com/f1db/f1db/releases/download/v2026.23.0/f1db-csv.zip
- License: https://github.com/f1db/f1db/blob/v2026.23.0/LICENSE (CC BY 4.0).
- Local archive, extracted files and license: `data/raw/f1db-v2026.23.0/`, excluded from Git.

The JSON summary and CSV review queue are filtered/aggregated adaptations of F1DB data. Attribution: F1DB, Marcel Overdijk and contributors, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). AltLeague added provisional review categories; these are not upstream classifications. Preserve this attribution with distributed extracts. Application AGPL licensing does not replace the dataset license.

## Observations

2025 contains 24 races / 480 race-result rows and six sprints / 120 sprint-result rows. Race statuses include six DSQs, four DNS entries and 46 DNF entries; classified retirements also exist, so filtering only `positionText=DNF` loses cases.

`positionDisplayOrder`, `positionNumber`, `positionText` and `reasonRetired` have different meanings. Non-scoring rows often have blank `points`; normalization needs an explicit supported rule rather than a global blank-to-zero conversion.

Lawson and Tsunoda have the expected event-specific team change between rounds 2 and 3. Their early points must include sprint results, not merely GP results.

The Dutch GP has Norris at numeric P18, 64 completed laps, with retirement reason `Chassis`. The supplied note's claim of more than 90% of 72 laps is incorrect. Verify the regulation's classification threshold/rounding separately; do not infer eligibility from a naive percentage or override the source classification. The specific oil-leak explanation remains unverified here.

## Reproduction

The [2025 manifest](2025-snapshot.json) pins the original evidence adapter by Git revision. Retrieval date comes from the local archive creation date. Hashes identify the local downloads. For a fresh audit use Windows PowerShell and Node 22 from the repository root with a new raw directory. Use the pinned revision's scripts and reference files for historical reproduction. Skip the download lines when checking existing files.

```powershell
$ErrorActionPreference = 'Stop'
$m = Get-Content -Raw docs/data-audit/2025-snapshot.json | ConvertFrom-Json
$root = "data/raw/f1db-$($m.release)"
New-Item -ItemType Directory -Path $root | Out-Null
Invoke-WebRequest -UseBasicParsing -Uri $m.artifact.url -OutFile "$root/f1db-csv.zip"
Invoke-WebRequest -UseBasicParsing -Uri $m.license.source -OutFile "$root/LICENSE"
if ((Get-FileHash "$root/f1db-csv.zip").Hash -ne $m.artifact.sha256) { throw 'Archive changed' }
if ((Get-FileHash "$root/LICENSE").Hash -ne $m.license.sha256) { throw 'License changed' }
Expand-Archive -LiteralPath "$root/f1db-csv.zip" -DestinationPath "$root/csv"
& ./scripts/audit-f1db.ps1 -DataDirectory "$root/csv" -OutputDirectory "$root/generated"
node scripts/reconcile-2025.mjs
if ($LASTEXITCODE) { throw 'Review the comparison before using this snapshot' }
```

For an already extracted copy, skip directory creation and extraction as well. Compare the generated summary and queue with the original evidence at the pinned revision. Keep generated files outside the curated review directory.

### Distribution

The [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/) permit sharing and adapting the F1DB extract, including commercially. Include the manifest credit, source and license links, supplied notices and a description of changes. Avoid implying endorsement or adding restrictions on the licensed material. The repository AGPL covers application code separately. Assess independent Formula 1 reference material and future telemetry under their own terms before redistribution.

Run `scripts/audit-f1db.ps1` from the repository root in an environment that permits local scripts. Parameters allow another season, data directory and output directory. It is an exploratory data spike, not production code or an independent standings calculation.

Generated files:

- `2025-summary.json`: counts, retirement labels and initial transfer records.
- `2025-retirement-review.csv`: race and sprint exceptions, including classified retirements, for evidence review.

Additional evidence artifacts:

- `2025-official-oracles.json`: independently transcribed official final standings and China sprint expectations, with source links.
- `2025-session-coverage.csv` records all 30 sessions. Join by raceId and session. Compare resultRows with publishedRows for the Spain withdrawal. Exception notes list upstream statuses, then any reviewed field changes by car number. Numeric retirements retain their classification. The F1DB attribution above applies.

The rules profile selects the reference edition by event date per the [edition inventory](official-evidence.md). Issue 4 covers rounds 1–5 and Issue 5 starts at Miami. Six sessions have no review candidates. The remaining 24 contain 73 reviewed entries. Timing and telemetry are unavailable throughout. Keep future review decisions separate from generated source counts.

### Session reconciliation

The command checks the printed report against the committed review snapshot and rejects unreviewed source sessions. A changed result or a resolved discrepancy requires fresh review. Compare stdout with the snapshot before updating it. Run `node --test scripts/tests/*.test.mjs` for the offline tests.

Run `node scripts/reconcile-2025.mjs` from the repository root with Node 22 and Windows PowerShell. It reads the pinned CSVs and independent `2025-session-oracles.json` and prints `2025-session-reconciliation.json`. Each URL identifies the published Formula 1 result used as the final classification as of the review date, including corrections displayed there. This snapshot does not reconstruct steward decision histories or check times, gaps or retirement causes.

All 24 GPs and six sprints were compared by car number, position/status, constructor, points and published laps. The 599 published rows agree on points. Six DSQ lap counts were unpublished and excluded. F1DB has 600 rows. The report preserves all six differences, with official values under `expected`. Apply these decisions only to the specified records during future import.

- Australia GP #6 Hadjar — use DNS from the published result. Retain the source formation-lap accident and DNF label for provenance. Exclude from retirement replacements.
- Spain GP #18 Stroll — preserve the F1DB DNS entry for participation history only. Omit from classification and scoring following his [withdrawal](https://www.formula1.com/es-ES/latest/article/breaking-aston-martin-announce-stroll-to-miss-spanish-grand-prix.4FI8kbD2YhaiuMDhXgW8KO).
- Miami sprint #16, Austria GP #55, Great Britain GP #43 and Italy GP #27 — use the published zero laps for these DNS entries. Preserve the blank upstream values.

For comparison, retain numeric classified retirements, map unclassified DNF to NC and DQ to DSQ, and prefer explicit DNS over NC. Blank points are zero outside scoring places. Missing points within the top ten (sprint top eight) fail the audit.

### Retirement decisions

Join [reviewed decisions](2025-retirement-decisions.json) to the generated queue by raceId, session and driverId. The queue's reviewed flag and provisional category belong to the original extraction. The separate decision file is authoritative for A4. Run `node --test scripts/tests/*.test.mjs` after regenerating the queue. A changed status or reason requires a new review.

Position records the published result including numeric retirements, with WITHDRAWN for Spain's omitted entry. Source status and reason retain F1DB values. Each evidence URL supports the intervention decision. For F1DB links use the pinned CSV named in the manifest's extraction script and the row key above. The [session references](2025-session-oracles.json) supply classifications by car. A classification alone cannot confirm mechanical failure.

| Decision | Count | Reliability scenario policy |
| --- | ---: | --- |
| MECHANICAL_CONFIRMED | 10 | Team or Formula 1 reporting supports a technical retirement. Require an explicit assumed finish. |
| NON_MECHANICAL | 42 | Exclude recorded crashes, contact damage and operational errors. Most rely on the pinned cause label and remain open to contrary evidence. |
| AMBIGUOUS | 8 | Exclude from automatic selection. Any later explicit override must acknowledge the uncertain cause and preserve the original evidence. |
| UNSUPPORTED | 13 | Block six DSQs, five DNS results, one withdrawal and the exceptional delayed Belgian sprint participation. |

These are intervention decisions. A mechanical problem before a start can still be unsupported. Scenario choices never modify this file.

## Production import

Run `python -m altleague.import_2025` from the repository root with the pinned ZIP under `data/raw/f1db-v2026.23.0/`. The command verifies the SHA-256 digest and reads the archive without extracting it. Compare stdout with [the import report](2025-import-report.json). The earlier PowerShell workflow reproduces the independent source audit.

`load_2025()` returns an immutable tuple ordered by round, sprint before GP. Each result retains the raw CSV fields, original line number and session. Use the session kind to select the member from `FILES`. The season identifies the source release. Review keys use raceId/session/driverId. Consult the six A2 decisions for rows marked as corrected.

The 600 entries include Spain's withdrawal. The [599 published rows](2025-session-oracles.json) serve as an independent cross-check. Imported points are comparison values only.

## Championship replay

Run `python -m altleague.replay` to reproduce [the replay report](2025-replay-report.json). The pinned ZIP supplies corrected inputs through the importer. Each round includes its sprint where applicable. The engine calculates points independently, then compares them with the following references.

- All 600 source point fields and 599 published results keyed by event, session and car. Spain's withdrawal contributes zero and has no published row.
- All 491 driver and 240 constructor cumulative points entries in the pinned race standings CSVs. Early standings omit some zero-point entrants. A missing positive score or an absent round table fails reconciliation.
- All 21 drivers and 10 constructors in the [official final tables](2025-official-oracles.json), checking both totals and order. Unresolved countback produces a discrepancy even if the display order matches.

This replay uses the published post-penalty field. It does not reconstruct steward rulings, shortened-event awards or tied finishing positions.
