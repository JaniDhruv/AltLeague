# Official evidence ledger — first pass

Checked 2026-12-21. Tasks A1/A2/A6 are in progress, not complete. Regulations issue applicability across the whole season still needs amendment review.

## Rules reference

[FIA 2025 Sporting Regulations, Issue 5, 30 April](https://api.fia.com/system/files/documents/fia_2025_formula_1_sporting_regulations_-_issue_5_-_2025-04-30.pdf)

| Article | Verified implementation implication |
| --- | --- |
| 6.4 | GP: 25,18,15,12,10,8,6,4,2,1. Sprint: 8,7,6,5,4,3,2,1. |
| 6.5 | Shortened-race bands: below 25% → 6,4,3,2,1; 25–<50% → 13,10,8,6,5,4,3,2,1; 50–<75% → 19,14,12,10,8,6,4,3,2,1; 75%+ → full points. Two-lap and non-SC/VSC conditions apply. |
| 6.6 | Shortened sprint: no points below 50%; otherwise normal sprint points, subject to the two-lap non-SC/VSC condition. |
| 7.2 | Championship countback uses race finishes; if exhausted, FIA determination is required. Do not invent an alphabetical sporting tie-break. |
| 61.2 / 62.2 | Classification threshold is 90% of winner laps, rounded down. For 72 laps, threshold is 64, explaining Norris's classification. |

Correction to the supplied research: its 50–<75% race points array is wrong at P4 and P7. The verified array above must drive acceptance examples. Formation-lap distance adjustments also require implementation review before shortened-event support is signed off.

## Netherlands

[Formula 1 official results](https://www.formula1.com/en/results/2025/races/1267/netherlands/race-result) corroborate Norris P18, 64 laps and zero points, with Leclerc and Hamilton unclassified. The classification differs from whether a driver finished running.

[Formula 1 race report](https://www.formula1.com/nl-NL/latest/article/piastri-wins-as-norris-faces-late-race-retirement-in-dramatic-dutch-grand.5gVVQeQH0zjZk9hl6k6wvv) identifies Norris's retirement as mechanical. This supports the broad mechanical category; the exact component failure is not established here.

The supplied P4 scenario remains an explicit assumption, not a forecast of Norris's likely finish. The points arithmetic is independently worked in acceptance-cases.md.

## China

[FIA final race classification, document 89, 23 March](https://www.fia.com/system/files/decision-document/2025_chinese_grand_prix_-_final_race_classification.pdf) confirms cars 44, 16 and 10 disqualified for technical nonconformity, referencing decisions 84, 87 and 88. Mechanical-reliability scenarios must not reverse those decisions.

## Remaining work

- Verify earlier/later regulatory issues and their applicability per event.
- Reconcile every session against final official results, not just these initial cases.
- Confirm the early Tsunoda sprint-point attribution and final championship totals independently.
- Propagate reviewed evidence into the retirement queue with a reproducible review-overlay mechanism; rerunning the audit must not erase curated decisions.
- Freeze machine-readable acceptance fixtures only after the corresponding evidence is complete.
