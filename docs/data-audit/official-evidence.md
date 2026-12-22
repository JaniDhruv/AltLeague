# Official evidence ledger

Reviewed 2026-12-22. A1 covers 2025 scoring and classification. A2 records the published results and corrections. A6 acceptance examples remain in progress.

## Rules reference

[FIA 2025 Sporting Regulations, Issue 5, 30 April](https://www.fia.com/system/files/documents/fia_2025_formula_1_sporting_regulations_-_issue_5_-_2025-04-30.pdf)

| Article | Verified implementation implication |
| --- | --- |
| 6.4 | GP: 25,18,15,12,10,8,6,4,2,1. Sprint: 8,7,6,5,4,3,2,1. |
| 6.5 | Shortened-race bands: below 25% → 6,4,3,2,1; 25–<50% → 13,10,8,6,5,4,3,2,1; 50–<75% → 19,14,12,10,8,6,4,3,2,1; 75%+ → full points. Two-lap and non-SC/VSC conditions apply. |
| 6.6 | Shortened sprint: no points below 50%; otherwise normal sprint points, subject to the two-lap non-SC/VSC condition. |
| 7.2 | Championship countback uses race finishes; if exhausted, FIA determination is required. Do not invent an alphabetical sporting tie-break. |
| 61.2 / 62.2 | Classification threshold is 90% of winner laps, rounded down. For 72 laps, threshold is 64, explaining Norris's classification. |

Correction to the supplied research: its 50–<75% race points array is wrong at P4 and P7. The verified array above must drive acceptance examples. Use the following rules with both editions linked here and in the [version inventory](#regulation-version-inventory-a12).

### Distance and scoring

- Arts 6.1–6.4 aggregate all scoring sessions for drivers and both cars for the constructor represented at each event. No fastest-lap point applies.
- Under 5.3(a)(i), 5.4(b), 6.7–6.8 and 49.1, when formation starts behind the safety car, subtract the number of safety-car formation laps minus one from the scheduled laps. Apply the adjustment once. Three such laps on a 60-lap schedule give a denominator of 58. In-session safety-car laps do not trigger this adjustment.
- For a shortened GP or sprint, award zero unless the leader completed at least two laps without SC or VSC intervention. Compare the leader's completed distance against the adjusted schedule without rounding percentages. The higher band applies exactly at each boundary. For example, 29 of 58 eligible GP laps gives the 19-point winner band. The same fraction in a sprint gives full sprint points.
- Use actual winner laps for the classification threshold under 61–62. Order by completed laps then crossing order, subject to official amendments. A numeric retirement can score. Never infer a start from zero laps alone.

### Decisions and ties

- Arts 54.3–54.4 cover time, drive-through, stop-and-go, grid and other sanctions. For penalties under 54.3(a–d) imposed in the last three laps or after the finish, the respective elapsed-time additions are 5, 10, 20 and 30 seconds. A grid sanction affects the relevant start. A disqualification under 54.3(h) excludes the result from scoring and countback.
- Art 30.5(m) includes Monaco's three-set tyre requirement and special time sanctions for a suspended race that cannot restart. Preserve published decisions, including technical DSQs such as China below. Under 61.3 and 62.3 use the amended classification. Do not apply penalties again, fill a DSQ slot twice or restore a DSQ in a reliability scenario.
- Art 7.1 pools points for tied positions and divides equally. A GP tie for second and third gives 16.5 each. Under 7.2 compare GP win counts, seconds, thirds and subsequent places for either title. Exclude sprint finishes from countback. If still tied, flag the tie pending FIA determination and retain the published resolution when available.

### Season cross-check

The [coverage matrix](2025-session-coverage.csv) assigns rounds 1–5 to Issue 4 and 6–24 to Issue 5 using the publication dates. Both editions agree on the scoring provisions used here. Checked all 599 [published entries](2025-session-oracles.json) against full GP or sprint points by position and compared numeric and NC classifications with the integer lap threshold. No mismatches or reduced awards appeared. Historical points alone cannot test shortened-event branches. Event decisions are taken from the published results, without reconstructing every steward proceeding.

## Netherlands

[Formula 1 official results](https://www.formula1.com/en/results/2025/races/1267/netherlands/race-result) corroborate Norris P18, 64 laps and zero points, with Leclerc and Hamilton unclassified. The classification differs from whether a driver finished running.

[Formula 1 race report](https://www.formula1.com/nl-NL/latest/article/piastri-wins-as-norris-faces-late-race-retirement-in-dramatic-dutch-grand.5gVVQeQH0zjZk9hl6k6wvv) identifies Norris's retirement as mechanical. This supports the broad mechanical category; the exact component failure is not established here.

The supplied P4 scenario remains an explicit assumption, not a forecast of Norris's likely finish. The points arithmetic is independently worked in acceptance-cases.md.

## China

[FIA final race classification, document 89, 23 March](https://www.fia.com/system/files/decision-document/2025_chinese_grand_prix_-_final_race_classification.pdf) confirms cars 44, 16 and 10 disqualified for technical nonconformity, referencing decisions 84, 87 and 88. Mechanical-reliability scenarios must not reverse those decisions.

## Editions and related evidence

### Regulation version inventory (A1.2)

The [FIA archive](https://www.fia.com/regulation/category/110), checked on 2026-12-21, lists 2025 Sporting Issues 1–5, with Issue 4 dated February 26 and Issue 5 dated April 30. No later 2025 sporting edition is listed there; this does not exclude event-specific decisions.

[Issue 4](https://www.fia.com/system/files/documents/fia_2025_formula_1_sporting_regulations_-_issue_4_-_2025-02-26.pdf) was inspected for scoring bands, countback and classification. Those inspected provisions agree with the Issue 5 ledger. Use Issue 4 as the initial pre-April-30 reference and Issue 5 afterward, subject to event-specific review.

Important extraction caveat: Issue 4 extracted text contains the old fastest-lap paragraph amid amendment markup. Plain text alone cannot establish which marked passages remain operative. [Formula 1's official 2025 rule-change explanation](https://www.formula1.com/en/latest/article/from-fastest-lap-to-increased-rookie-running-7-rule-changes-you-need-to-know.pgdSMDnDyv1aJUgtcKPp6) independently confirms removal of that bonus. Do not implement a bonus from the extracted historical paragraph.

### Transfer and standings expectations (A6.1)

`2025-official-oracles.json` now contains official final standings expectations. All 21 driver and 10 constructor rows matched F1DB on points/order. The official China sprint confirms Tsunoda's three Racing Bulls points. Source-table reconciliation does not replace independent engine replay.

- Reproduce the verified Tsunoda sprint-point attribution and final championship totals using the future rules engine.
- Propagate reviewed evidence into the retirement queue with a reproducible review-overlay mechanism; rerunning the audit must not erase curated decisions.
- Freeze machine-readable acceptance fixtures only after the corresponding evidence is complete.
