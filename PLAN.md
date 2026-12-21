# AltLeague product and implementation plan

Status: proposed plan; implementation has not started.

Task-level execution and completion gates for the working season are in [the 2025 roadmap](docs/2025-roadmap.md). Start with its next work queue. Initial data inspection is complete; production implementation has not started.

## Product goal

Let sports fans explore plausible alternative outcomes, understand the assumptions behind them, and share reproducible scenarios. Start with Formula 1 and earn trust through clear explanations and validated calculations.

The product should answer three distinct kinds of question:

1. **Rules-based ceiling:** What is the mathematical maximum under a season's scoring rules?
2. **Performance-constrained scenario:** What might a driver or team have achieved under specified changes, given an estimated performance envelope?
3. **Simulated outcomes:** How often does each outcome occur across repeated trials under those assumptions?

Label these separately. A theoretical ceiling is not a prediction, and a simulated interval is conditional on the model. Avoid claims of discovering true skill or unbiased standings.

## First release

Support one completed F1 season and a narrow set of explicit scenarios. Select the season after checking data completeness and usage terms; do not assume that every historical season has equivalent coverage.

The first release should let a fan:

- Select a driver and inspect actual race-by-race results.
- See how the season's scoring rules determine their points.
- Select one confirmed mechanical retirement and specify an assumed finishing position.
- Compare actual and recalculated standings, including changes to other drivers' and constructors' points.
- Inspect the classification, evidence, assumptions, and uncertainty behind that scenario.
- Save or export a reproducible scenario and share it when hosting is available.

Once the single-race scenario is validated, extend it to selected mechanical retirements across the season. Treat mixed or uncertain retirement causes as requiring explicit user confirmation; do not silently classify every DNF as mechanical.

### First user journey

1. Choose the supported season and a driver.
2. Review actual points and eligible retirement events.
3. Select an event and read the evidence for its classification.
4. Choose an explicit assumed finishing position.
5. Run the scenario and compare race points and championship standings. Estimated finish distributions arrive only after Milestone 2 is green.
6. Open a race explanation to see what changed, who lost or gained points, and why.
7. Export and re-import the scenario with its data, rules, and engine versions. Include model version and random seed when probabilistic modelling is introduced; hosted sharing comes later.

### Scope boundaries

Defer equal-car rankings, hypothetical driver swaps, strategy optimization, weather interventions, and a universal athlete-skill estimator. Each requires additional evidence and modelling assumptions. Historical driver transfers must already be represented correctly in exact replay.

Defer multi-sport implementations, mandatory accounts, payments, AI assistants, and 3D visualizations. Add them when they improve a demonstrated user need. The F1 implementation should reveal which abstractions are genuinely reusable.

## Define “perfect season” before modelling it

Offer separate definitions over time:

- **Theoretical maximum:** Win every eligible points opportunity under that season's rules.
- **Reliability scenario:** Remove selected mechanical retirements while retaining explicit performance assumptions.
- **Performance ceiling:** Estimate an optimistic but plausible season within an evidence-backed performance envelope.

Do not initially claim to remove every driver mistake or optimize every strategy. Those interventions are hard to identify and may change the entire race.

For team ceilings, allocate distinct finishing positions to teammates. Never add together two driver maxima that both assume winning the same race. Sprint scoring, bonus points, shortened events, classification, penalties, and tie-breaks must match the selected season.

## Data and evidence gate

Before building the model:

1. Evaluate results, calendars, scoring rules, retirement causes, and standings for Milestones 0–2. F1DB is the leading candidate for a version-pinned results backbone; verify its actual release, license, attribution requirements, and coverage before adoption. Telemetry sourcing is deferred to Milestone 3.
2. Verify source licensing, attribution, permitted caching/redistribution, and hosting implications. Public accessibility does not establish redistribution rights.
3. Select one season with enough data to reproduce its official championship table.
4. Document missing data, known corrections, and ambiguous retirement classifications.
5. Preserve source references, retrieval dates, units, schema versions, and transformation versions.

Keep raw ingestion separate from normalized domain records. Never silently replace unavailable values with zero. Do not require live external APIs in ordinary test runs; use small synthetic or lawfully redistributable fixtures.

Use historical, versioned data snapshots for repeatable simulations. Keep large datasets and secrets out of Git.

### Candidate research backlog

Treat the supplied source comparison as research leads, not verified legal findings. Evaluate F1DB first; separately verify Jolpica-F1 data terms, OpenF1 usage terms, FastF1 library licensing versus upstream data rights, and Blacktop Data coverage and commercial rights only when those sources are needed. Record exact source URLs, terms versions, access dates, and remaining uncertainties before choosing a source. Do not infer data rights from a client library's license or subscription price.

Prefer evaluating 2025 first for the demo, with 2026 as an alternative if its final dataset is complete and verified. Confirm the suggested 2025 disqualifications and historical driver-transfer cases against official classifications before making them test fixtures. Verify scoring, shortened-race exceptions, sprint rules, and championship countback against the selected season's regulations rather than assuming modern seasons are identical.

## Modelling approach

### Stage A: exact results and rules

Reproduce the selected season's official race, sprint, driver, and constructor points with documented handling of exceptions. This is the correctness foundation for every later feature.

### Stage B: explicit finish scenarios

Start with a user-specified replacement position for one retirement. Reclassify the field consistently and recalculate affected points. Label this as an assumed-result scenario, not a reconstructed race.

This provides a useful product before the statistical model is ready and gives the simulation a deterministic scoring foundation.

#### Classification and constructor attribution contract

- Start from the version-pinned final official classification, including post-race decisions. Preserve the original result alongside the scenario result.
- Treat disqualification (DSQ), mechanical retirement, other retirement, non-start, and classification eligibility as distinct concepts. A retirement can still be officially classified; a mechanical-reliability intervention never reverses a DSQ.
- Keep disqualified entrants excluded from points and eligible finish positions. Use the final corrected classification as the baseline; do not apply the same penalty twice. Reversing steward decisions is out of scope.
- Remove the selected driver's existing classification entry before inserting them at the assumed position. Shift only the affected eligible entries, preserve their relative order, and retain other entrants' statuses. Never duplicate a driver or promote an ineligible entrant into a points-bearing finish.
- Example: inserting an eligible retired driver at P4 shifts the existing P4 and subsequent affected classified entries down one position. If the selected driver was already classified lower down, displacement stops at their former position. Recalculate the entire affected field, including anyone crossing the points cutoff.
- Attribute constructor points to each driver's actual constructor for that event, not their current or final-season team. Driver championship totals follow the driver across historical transfers; constructor totals remain with the event-specific team.
- Keep unrelated race and sprint results unchanged. Recompute season totals and applicable tie-breaks from the resulting event records.
- Reject scenarios whose eligibility or classification cannot be resolved under the supported rules; explain why rather than silently inventing a result.

Write failing acceptance tests for P4 insertion, points-cutoff displacement, a classified retirement, DSQ exclusion, removal of the old entry, multiple affected constructors, and a driver changing teams between events. Expected results must be independently worked out.

### Stage C: estimated finish distributions

Estimate a plausible range using evidence available before the retirement and contextual signals such as teammate performance, stint pace, tyre state, and track position where supported by data quality.

Account for confounders such as fuel load, traffic, weather, safety cars, pit stops, tyre degradation, and session interruptions. Begin with a simple documented baseline; add complexity only when validation demonstrates improvement.

Partial-race pace does not uniquely identify a counterfactual finishing position. Acknowledge limited evidence, widen uncertainty or decline the estimate, and offer the explicit-assumption scenario instead.

### Stage D: season simulation

Sample coherent race classifications, then apply scoring rules and championship tie-breaks. Drivers compete for unique positions; do not sample independent point totals that can imply impossible races.

Document shared race conditions and dependencies between drivers and races. Where an initial model simplifies these dependencies, expose the limitation and check sensitivity.

Use an explicit random seed and configurable trial count. Treat 10,000 trials as a candidate default, not a guarantee of statistical quality. Establish convergence and runtime with measurements.

### Model validation

- Use completed races as held-out examples, hide later outcomes, and test recovery of finish distributions from partial observations.
- Split training/tuning and evaluation data explicitly to avoid outcome leakage.
- Compare against simple baselines such as current position and teammate-based estimates.
- Assess probability calibration, interval coverage, and ranking error, with sample sizes stated.
- Recognize that hidden-outcome tests approximate the task; actual counterfactual outcomes cannot be observed directly.
- Publish a model card covering inputs, assumptions, evaluation, limitations, and version history.

Passing software tests proves implementation properties, not the truth of the model.

## Architecture boundaries

Choose concrete libraries and hosting after the first data spike. Proposed responsibilities:

| Component | Responsibility |
| --- | --- |
| Data adapters | Fetch, cache, validate, and normalize external sports data |
| F1 domain and rules | Events, classifications, season-specific scoring, penalties, tie-breaks |
| Scenario definitions | Validate allowed interventions and record assumptions |
| Simulation engine | Deterministic replay and seeded stochastic trials |
| Application interface | Submit scenarios, expose progress/results, enforce compute limits |
| Web experience | Configure assumptions, compare outcomes, inspect explanations |
| Scenario persistence | Store/export inputs and references required for reproduction |

Keep the core calculations independent of the UI, HTTP framework, cloud provider, and AI tools. Add background jobs only if measured runtime requires them.

Every reproducible result should identify: scenario schema, data snapshot, rules version, model version, simulation configuration, seed, and relevant software version. A seed alone does not guarantee reproducibility across changing dependencies.

For long runs, support cancellation and clear failure states. Establish request limits and caching before opening expensive computation to anonymous users.

## TDD working agreement

Use **red → green → refactor** for production behavior:

1. Describe a small observable behavior and its acceptance criteria.
2. Write the smallest meaningful failing test.
3. Run it and confirm it fails for the expected missing behavior.
4. Implement only enough to pass.
5. Refactor while keeping the relevant suite green.
6. Run affected integration checks and update behavior documentation.

Commit tested vertical slices. Do not implement a complete module and add matching tests afterward. Research notebooks and disposable data spikes may explore unknowns; promote their logic into production only through tested behavior.

### Test strategy

| Layer | High-value tests |
| --- | --- |
| Scoring | Hand-worked examples for the selected rules, sprints, exceptions, penalties, and ties |
| Domain invariants | Unique classified positions, no duplicate entrants, consistent team aggregation |
| Scenario behavior | Only permitted interventions, correct field displacement, invalid-input rejection |
| Simulation | Reproducible runs within a pinned environment, valid distributions, coherent classifications |
| Data contracts | Missing columns, duplicate records, invalid units, unavailable events, source changes |
| Integration | Normalized fixture → scenario → scoring → result payload |
| UI | Keyboard access, clear validation, loading/error states, readable comparisons |
| End to end | One complete scenario from selection through result and reproducible export |

Use independently worked examples as test oracles rather than deriving expectations with the same implementation being tested. No-intervention deterministic replay must reproduce the historical baseline; stochastic predictive models are evaluated statistically instead.

Use fixed seeds and justified tolerances for statistical tests. Keep longer calibration and performance evaluations separate from fast deterministic checks. Do not make ordinary CI depend on network availability or flaky random outcomes.

Run fast tests and static checks on each pull request. Add contract, integration, and end-to-end checks as those boundaries exist. Tests are required for behavior changes and bug regressions; avoid arbitrary coverage targets and tests that merely duplicate implementation details.

## Delivery milestones and exit criteria

### 0. Evidence and definitions

Deliver the selected season, source inventory, usage-term findings, terminology, retirement taxonomy, and a small fixture set.

Exit: we know what data can be used, what the first scenario means, and which claims the available evidence can support.

### 1. Historical replay

Implement season rules and standings through TDD.

Exit: official driver and constructor totals and ordering are reproduced, with every discrepancy resolved or explicitly accounted for. Hand-worked edge-case tests pass.

### 2. First usable vertical slice

Build the explicit single-race replacement-position scenario and a basic accessible UI.

Exit: a user can change one result, inspect all affected driver and constructor points, reset to actual results, and export/re-import a versioned scenario to reproduce it. DSQ and historical driver-transfer cases pass. Integration and end-to-end tests cover the journey.

### 3. Probabilistic reliability scenario

Begin only after Milestones 0–2 and Stage B acceptance tests are green. Add a baseline finish-distribution model and seeded simulation, then expand to multiple selected events. This work is outside the January 18 demo commitment.

Exit: validation against held-out observations and simple baselines is documented; uncertainty and limitations are visible; runtime and convergence are measured.

### 4. Product quality and sharing

Refine responsive comparisons, race explanations, accessible charts with tabular alternatives, reproducible links, and operational controls.

Exit: users can explain a result's assumptions, reproduce it, and use the app across supported devices. Hosted operation has error visibility and compute limits.

### 5. Expansion decisions

Use feedback and model quality to choose the next investment: additional seasons, team ceilings, more detailed interventions, or richer presentation. Consider another sport only after a second domain can guide shared abstractions.

## January 18, 2027 college demo target

Milestones 0, 1, and 2 form the complete demo commitment: a verified dataset, exact official standings replay, and an explicit single-race replacement UI with reproducible export and import. Probabilistic modelling is a subsequent phase, not a requirement for this demo.

Provisional pacing, to reassess after the data gate:

- December 21–27: verify data rights and coverage, select the season, and prepare independent scoring/classification examples.
- December 28–January 3: complete exact replay through TDD and resolve discrepancies.
- January 4–10: complete the single-race UI, full-field recalculation, and versioned export/import.
- January 11–17: fix defects, verify accessibility and reproducibility, and prepare the demo and college reporting materials.
- January 18: demonstrate the tested vertical slice with assumptions and limitations visible.

Keep a local demo path and checked fixtures so presentation does not depend on a live data provider. If data or rules work overruns, reduce presentation polish and optional hosting rather than bypassing correctness gates or rushing calibration.

The AWS hackathon is dropped. There are no contest-driven tooling, hosting, submission, or publication restrictions in this roadmap. Choose hosting later on product needs.

## Licensing

The repository currently contains AGPL v3. Keep application licensing separate from data-source terms. Commercial alternative licensing is a later business decision requiring control of the relevant rights, including contributed code; it is not automatically established by the AGPL file.

## Immediate next step

Continue milestone 0 with 2025 as the working season and the downloaded F1DB snapshot. Verify official rules/classifications and freeze independent acceptance examples using tasks A1–A6 in the [2025 roadmap](docs/2025-roadmap.md), then choose the implementation stack. Add subsequent seasons incrementally through verified snapshots and season-specific rules; do not reopen season selection without a concrete data blocker.
