# Milestone 0 evidence record

Audit date: 2026-12-21. Working season: 2025. Status: initial source inspection complete; independent official validation pending.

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

Run `scripts/audit-f1db.ps1` from the repository root in an environment that permits local scripts. Parameters allow another season, data directory and output directory. It is an exploratory data spike, not production code or an independent standings calculation.

Generated files:

- `2025-summary.json`: counts, retirement labels and initial transfer records.
- `2025-retirement-review.csv`: race and sprint exceptions, including classified retirements, for evidence review.

Additional evidence artifacts:

- `2025-official-oracles.json`: independently transcribed official final standings and China sprint expectations, with source links.
- `2025-session-coverage.csv`: initial 30-session inventory, derived by grouping the pinned race/sprint CSVs by race ID and session. Every session has 20 rows and 20 distinct driver IDs. Exception counts include retirement reasons and nonnumeric result statuses. Official reconciliation and retirement review are pending; telemetry has not been acquired. The existing F1DB attribution above applies to this derived inventory.

The coverage CSV is a review snapshot, not a production importer output. Initialize it once and preserve future curated review state separately from regenerated source counts.

### Session reconciliation progress

`2025-session-oracles.json` holds hand-transcribed official expectations for China and Netherlands GP classifications. `2025-session-reconciliation.json` records 40 matched entries, comparing car identity, position/status, constructor, points and published lap counts. Three China DSQ lap counts are unpublished and excluded from lap comparison. Elapsed times, gaps, detailed retirement causes and penalty histories are outside this comparison. The other 28 sessions remain pending.

Audit normalization: numeric F1DB positions remain numeric even when `reasonRetired` is populated; unclassified `DNF` maps to official `NC`; official `DQ` maps to `DSQ`. Blank F1DB points were treated as zero only for these reviewed non-scoring rows; blank points in a numeric top-ten position were rejected. This is an evidence comparison, not the production normalization contract.

The offline comparator runs on normalized records and is covered by `node --test scripts/tests/reconcile-results.test.mjs` (Node v22.18.0 used). Audit-only normalization was performed with PowerShell `Import-Csv`; local normalized inputs are in ignored `data/raw/reconciliation-input.json`. Official expected values were entered independently from source pages rather than derived from the F1DB results.

All review rows start unreviewed. Mechanical-looking strings remain ambiguous until corroborated; no row is automatically promoted to MECHANICAL_CONFIRMED. DSQ/DNS are eligibility statuses, independent of causal taxonomy.

## Next gates

1. Validate official results and the season's applicable FIA regulations, including shortened-race bands and countback.
2. Review retirement causes with evidence URLs and explicit decisions.
3. Validate source points against official driver and constructor totals.
4. Freeze the independently worked acceptance cases before production implementation.
5. Select the runtime/toolchain. The `python` command currently resolves to an inaccessible executable in this environment; no Python environment has been installed.

Milestone 0 is not signed off yet. No production scoring implementation or TDD red/green cycle has been claimed.
