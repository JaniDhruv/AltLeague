# Complete the 2025 season: execution roadmap

Evidence review is in progress. This is the task-level companion to [PLAN.md](../PLAN.md). Check a task off only when its evidence and acceptance checks exist.

## What complete means

Deliver 2025 in two releases:

- **2025 Core:** every Grand Prix and sprint represented accurately; driver and constructor standings reproduced; supported explicit retirement scenarios; race-by-race explanations; theoretical points ceilings; reproducible export/import; a usable web interface.
- **2025 Modelled:** evidence-backed estimated finish distributions for supported interventions, multi-event season simulation, uncertainty, evaluation results, and a model card. Unsupported events remain visible with reasons and an explicit-assumption fallback.

The January 18, 2027 college demo is a smaller checkpoint within Core: verified historical replay plus one complete single-race scenario journey. It does not require model training, all retirement cases to be resolved, or a public deployment.

Complete season coverage does not mean complete telemetry or certainty about every retirement. Every event needs a coverage status; unknowns must remain unknown. We will add later seasons through data adapters and season-specific rule configurations, not copies of the application.

## Current baseline

- [x] Download F1DB v2026.23.0 and its license locally; exclude raw downloads from Git.
- [x] Inspect 2025: 24 GP events, 480 race results, six sprints, 120 sprint results.
- [x] Generate provisional retirement review queue and transfer observations.
- [x] Draft independently worked scenario expectations, pending official corroboration.
- [ ] Verify official classifications and applicable regulations.
- [ ] Implement production data normalization, scoring, scenarios, UI, or model.

Initial evidence: [data audit](data-audit/README.md). A source audit is not an independent scoring replay.

## Execution rules

### Task commits

Create one focused local commit per completed task. For a larger task, define named subtasks and commit each completed subtask; leave the parent unchecked until all exit criteria pass. Include the task ID in the commit message. Do not push unless requested.

For production behavior, run and record the expected failing test before implementation, then run passing tests and relevant checks after implementation/refactoring. Commit tests and implementation together in a green state. Do not claim a red/green cycle without actually running both stages. Bug fixes start with a failing regression test.

For evidence, data and documentation tasks, record source/consistency checks instead of artificial unit tests. Inspect the staged diff, exclude raw downloads/secrets/unrelated changes, and record any remaining limitations before committing. User authorization to make these task commits persists; no per-task confirmation is needed unless environment permissions require it.

Work in dependency order: A → B → C → D → E → F. The January demo can ship after D. Modelling follows F → G → H → I. Release preparation J applies to both Core and Modelled.

Every production behavior follows red → green → refactor: write its acceptance example, run a failing test and confirm the reason, implement minimally, then refactor and run relevant checks. Research spikes may explore data without production tests, but any promoted logic must pass through TDD. Record commands and outcomes in each task's completion note.

Do not block all work on one unresolvable retirement: mark it unsupported, record the missing evidence, and restrict the selectable scenarios. Do block on unexplained historical scoring mismatches.

## A. Finish the evidence foundation

- [ ] **A1 — Official rules ledger:** find applicable 2025 regulations and amendments. Record article/source links for GP and sprint scoring, shortened events, classification thresholds and rounding, DSQ, penalties, ties and any unresolved ties. Verify rules rather than copying the supplied summary.
- [x] **A2 — Event reconciliation:** compared all 24 GPs and six sprints with published Formula 1 classifications. See the [session report](data-audit/2025-session-reconciliation.json) and [six decisions](data-audit/README.md#session-reconciliation).
- [ ] **A3 — Coverage matrix:** one row per session with results completeness, entry count, rules profile, exception notes, retirement evidence status and later telemetry availability. Timing not yet acquired is explicitly marked missing.
- [ ] **A4 — Retirement review:** separate participation/classification status from cause. Review DSQ, DNS and classified retirements as well as DNF. Give each intervention a decision: confirmed mechanical, non-mechanical, ambiguous or unsupported, with evidence and reviewer note. User confirmation of an assumption must not rewrite the evidence classification.
- [ ] **A5 — Snapshot manifest:** record release, retrieval date, artifact URL, schema/adapter version, attribution and a reproducible import procedure. Document allowed derived-data distribution separately from application licensing.
- [ ] **A6 — Freeze independent examples:** corroborate Dutch Norris-to-P4, China DSQ rejection, Lawson/Tsunoda constructor attribution and championship ties. Add sprint, zero-point, invalid-position and unchanged-baseline cases.

Deliverables: rules ledger, event coverage/reconciliation tables, reviewed retirement queue, snapshot manifest, acceptance fixtures.

Exit: every historical session is accounted for; discrepancies are resolved; supported interventions have evidence; ambiguous interventions have explicit restrictions. Telemetry is not required here.

## B. Establish the development and data foundation

- [ ] **B1 — Toolchain decision:** verify installed runtimes (the current Python command failed), select engine/UI/test tooling, document the choice and pin dependencies. Avoid choosing hosting or an AI framework unnecessarily.
- [ ] **B2 — Reproducible setup:** create source/test structure, one documented setup path, fast test command and continuous integration. Verify a fresh checkout can execute the initial test.
- [ ] **B3 — Domain records:** define season, session, event entry, driver, constructor, classification, scoring profile, evidence reference and scenario schema. Driver-to-team membership belongs to the event entry.
- [ ] **B4 — Import adapter:** test parsing, IDs, joins, duplicate rejection, blank versus zero handling and status mapping. Preserve raw values/provenance. Validate all 2025 records and produce an import report.
- [ ] **B5 — Fixture packaging:** store only small permitted fixtures with attribution; keep full snapshots outside ordinary source control. Tests run offline.

Exit: clean setup works, initial tests pass, the complete 2025 normalized snapshot validates, and malformed input fails visibly. No standings oracle may be computed by the same function under test.

## C. Exact historical replay

- [ ] **C1 — Event points:** test GP and sprint scoring, applicable event exceptions, DSQ/DNS exclusion and no unsupported bonus points. Source points serve as a comparison, not the scoring implementation.
- [ ] **C2 — Season aggregation:** accumulate driver and event-specific constructor totals; handle substitutions, transfers and penalties without double counting.
- [ ] **C3 — Ordering:** implement verified championship tie-breaks; represent unresolved rule cases explicitly.
- [ ] **C4 — Reconcile:** compare calculated session points, cumulative totals where available, and final championship points/order against independent official expectations. Produce a mismatch report, including empty success results.

Exit: exact final driver and constructor tables match; all session point differences are resolved; edge-case tests pass. This gate precedes counterfactual calculations.

## D. First explicit scenario and demo

- [ ] **D1 — Scenario validation:** require season/session/driver, replacement position and assumption acknowledgement; reject DSQ, DNS and unsupported inputs according to the contract.
- [ ] **D2 — Reclassification:** remove the old entry, insert at the assumed place, shift affected eligible entrants and preserve excluded statuses. Keep the historical snapshot immutable.
- [ ] **D3 — Full impact:** recompute all affected drivers, constructors and championship ordering; explain cutoff losses and team deltas. Pass the independently worked Dutch oracle.
- [ ] **D4 — Minimal interface:** choose season, driver and event; view evidence; enter the assumed position; compare historical/scenario results; reset. Provide accessible tables, keyboard controls and input/error/loading states.
- [ ] **D5 — Reproduction:** versioned export/import includes source snapshot, rules and engine identifiers. Reject incompatible or malformed imports; confirm round-trip equality without needing a live provider.
- [ ] **D6 — Demo rehearsal:** run the full journey on a clean setup, capture test results and prepare a short explanation of assumptions and limitations.

Exit: an end-to-end test covers selection → scenario → all affected points → export → re-import. Historical totals remain unchanged. This is the January 18 demo deliverable.

## E. Finish 2025 Core functionality

- [ ] **E1 — Season browsing:** cover all sessions and entrants, not only the showcase race; show unsupported interventions and reasons.
- [ ] **E2 — Multiple interventions:** initially allow at most one replacement per session, across multiple sessions. Reject duplicate/conflicting edits rather than relying on insertion order. Define simultaneous same-session semantics before supporting them later.
- [ ] **E3 — Whole-season comparisons:** race-by-race points changes, running totals, final standings and constructor impact; reset individual edits or the full scenario.
- [ ] **E4 — Theoretical ceilings:** define driver participation and team-entry assumptions, then compute legal maximum points under verified 2025 rules. Distinct teammate positions prevent impossible double wins. Label these as theoretical, not performance predictions.
- [ ] **E5 — Scenario presets:** offer transparent templates populated only from supported events; users inspect and change assumptions before applying. No preset claims to reconstruct a perfect real-world season.

Exit: every 2025 session is browsable; all supported scenario types work beyond the Dutch fixture; conflicts and exclusions are explicit; season-wide results reproduce from export.

## F. Validate and release 2025 Core

- [ ] Regression coverage for DSQ, classified retirements, transfers, substitutions, sprints, ties, import failures and input bounds.
- [ ] Verify responsive layout, keyboard navigation, readable explanations and tabular chart alternatives.
- [ ] Measure dataset load and scenario latency on a documented reference machine; set and meet a performance budget based on the measurement.
- [ ] Write setup, attribution, limitations, supported scenario contract and release notes.
- [ ] Choose local-only or hosted release; apply J if hosting. Tag a reproducible Core release after checks pass.

Exit: the complete deterministic 2025 product works without a trained model. Model research must not block this release.

## G. Acquire modelling evidence

- [ ] **G1 — Target definition:** specify exactly what is predicted, which intervention is assumed and what information is available at the retirement cutoff.
- [ ] **G2 — Data rights and coverage:** evaluate timing providers for lap pace, gaps/position, tyres/stints, pits, weather and race-control periods. Verify permitted analysis, caching, derived outputs and deployment before downloading/redistributing new data.
- [ ] **G3 — Session quality:** join timing to canonical event/driver IDs; audit missing laps, units, interruptions, traffic and wet/dry changes. Publish per-session feature coverage.
- [ ] **G4 — Eligibility tiers:** distinguish model-supported, explicit-only and unsupported scenarios. Never fill missing telemetry with fabricated observations.
- [ ] **G5 — Evaluation design:** choose chronological train/validation/test partitions and baselines before training. Drivers/laps within one race are not independent validation samples. Acquire earlier seasons for training only if useful and permitted; those seasons need not become product-supported seasons.

Exit: legal and technical suitability are documented; labels/features and time cutoffs are fixed; enough independent events exist to make evaluation meaningful. Otherwise keep Core and report that modelling is blocked.

## H. Baselines and probabilistic finish estimates

- [ ] Build simple position-based and teammate/context baselines first.
- [ ] Test feature transformations against leakage, including whole-race normalization and post-retirement information.
- [ ] Evaluate partial-race predictions on held-out completed races; acknowledge survivor/retirement-selection bias and the absence of observable counterfactual truth.
- [ ] Compare calibration, interval coverage, ranking error and sample sizes. Choose measurable acceptance thresholds before inspecting final holdout results.
- [ ] Add model complexity only if it improves the preselected metrics; otherwise retain the simpler baseline.
- [ ] Document sensitivity to assumptions, sparse-data fallback, model/data versions and known failures in a model card.

Exit: an evaluated model or baseline meets the predeclared bar. Passing code tests alone does not qualify it. If it fails, revise evidence/model assumptions without tuning on the held-out test set.

## I. Coherent season simulation

- [ ] Sample joint race outcomes with unique eligible positions and disclosed shared-condition assumptions; never independently assign incompatible driver finishes.
- [ ] Pass sampled classifications through the already-tested rules engine.
- [ ] Add reproducible seeds, trial count, model/snapshot/environment versions and uncertainty summaries.
- [ ] Measure convergence and runtime before choosing a default trial count; add cancellation, caching and request limits as needed.
- [ ] Show points distributions, championship probabilities and race-level explanations with explicit conditional assumptions. Distinguish Monte Carlo sampling error from model uncertainty.
- [ ] Validate deterministic edge cases, distribution invariants, bounded statistical checks and export/reproduction.

Exit: Modelled release has an evaluation report, model card and coverage matrix. Every displayed probability identifies its scenario assumptions and model version; unsupported cases fall back visibly to explicit positions.

## J. Hosted release readiness, when chosen

- [ ] Deploy with documented configuration, secrets outside Git and a rollback procedure.
- [ ] Add public-safe error handling, compute limits, monitoring and cache/version invalidation.
- [ ] Specify shared-scenario retention and visibility; validate imported/shared payloads as untrusted input.
- [ ] Verify data attribution and permitted distribution in the deployed interface and exports.
- [ ] Smoke-test fresh deployment, scenario sharing, failures and reproducibility; publish release notes and known limitations.

Accounts, payments, AI assistants, 3D and other sports remain outside this completion roadmap unless a later product decision adds them.

## Next work queue

Start with A1, A2 and A6: establish official rule/classification evidence, reconcile the Dutch/China/transfer examples, then finish coverage and retirement decisions. Move to B only after the data gate is satisfied. Report progress as completed task IDs, evidence paths, checks run and remaining blockers—not an unsupported percentage complete.
