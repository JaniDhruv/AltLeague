# Complete the 2025 season: execution roadmap

Stages A through F are complete. [2025 Core v1.0.0](2025-core-release.md) is a local release. Race Room is the fan checkpoint before Stage G. This is the task-level companion to [PLAN.md](../PLAN.md).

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
- [x] Freeze independently worked scenario expectations against published results.
- [x] Verify official classifications and applicable regulations.
- [x] Normalize and validate the pinned 2025 results.
- [x] Reproduce both championships from corrected classifications.
- [x] Build and rehearse the single-race scenario interface.
- [x] Complete season-wide scenarios and browsing.
- [x] Validate and release 2025 Core locally.
- [x] Build the [2025 Race Room](race-room.md) for historical lap replay.
- [ ] Begin modelling evidence work.

Initial evidence: [data audit](data-audit/README.md). A source audit is not an independent scoring replay.

## Execution rules

### Task commits

Create one focused local commit per completed task. For a larger task, define named subtasks and commit each completed subtask; leave the parent unchecked until all exit criteria pass. Include the task ID in the commit message. Do not push unless requested.

For production behavior, run and record the expected failing test before implementation, then run passing tests and relevant checks after implementation/refactoring. Commit tests and implementation together in a green state. Do not claim a red/green cycle without actually running both stages. Bug fixes start with a failing regression test.

For evidence, data and documentation tasks, record source/consistency checks instead of artificial unit tests. Inspect the staged diff, exclude raw downloads/secrets/unrelated changes, and record any remaining limitations before committing. User authorization to make these task commits persists; no per-task confirmation is needed unless environment permissions require it.

Work in dependency order A → B → C → D → E → F → R → G → H → I. Release preparation J applies to both Core and Modelled.

Every production behavior follows red → green → refactor: write its acceptance example, run a failing test and confirm the reason, implement minimally, then refactor and run relevant checks. Research spikes may explore data without production tests, but any promoted logic must pass through TDD. Record commands and outcomes in each task's completion note.

Do not block all work on one unresolvable retirement: mark it unsupported, record the missing evidence, and restrict the selectable scenarios. Do block on unexplained historical scoring mismatches.

## A. Finish the evidence foundation

- [x] **A1 — Official rules ledger:** [Verified the FIA rules and amendments](data-audit/official-evidence.md#rules-reference) for both editions and checked the scoring tables against all 30 sessions.
- [x] **A2 — Event reconciliation:** compared all 24 GPs and six sprints with published Formula 1 classifications. See the [session report](data-audit/2025-session-reconciliation.json) and [six decisions](data-audit/README.md#session-reconciliation).
- [x] **A3 — Coverage matrix:** [30 sessions](data-audit/2025-session-coverage.csv) checked against the raw entries, published results and review queue. Rules profiles identify the edition for A1 review.
- [x] **A4 — Retirement review:** [Reviewed all 73 cases](data-audit/2025-retirement-decisions.json) with [eligibility rules](data-audit/README.md#retirement-decisions), evidence and notes separate from the original queue.
- [x] **A5 — Snapshot manifest:** [Pinned the 2025 archive and audit adapter](data-audit/2025-snapshot.json) and verified [offline reproduction](data-audit/README.md#reproduction).
- [x] **A6 — Freeze independent examples:** [Frozen independent examples](data-audit/2025-acceptance.json) cover replacements, rejection, unchanged results, sprint scoring, transfers and championship countback.

Deliverables: rules ledger, event coverage/reconciliation tables, reviewed retirement queue, snapshot manifest, acceptance fixtures.

Exit: every historical session is accounted for; discrepancies are resolved; supported interventions have evidence; ambiguous interventions have explicit restrictions. Telemetry is not required here.

## B. Establish the development and data foundation

- [x] **B1 — Toolchain decision:** [Selected the engine, UI and test tools](toolchain.md) and pinned Python and Node. No third-party packages required.
- [x] **B2 — Reproducible setup:** [Offline setup](../README.md#run-the-offline-tests) verified from a clean index export. Added engine and test packages plus [CI](../.github/workflows/test.yml).
- [x] **B3 — Domain records:** [Immutable records](../altleague/domain.py) cover seasons, sessions, entries, drivers, constructors, classifications, scoring profiles, evidence and versioned scenarios. Team membership is event-specific.
- [x] **B4 — Import adapter:** [Import adapter](../altleague/import_2025.py) verified against all 600 entries and 599 published results. See the [import report](data-audit/2025-import-report.json).
- [x] **B5 — Fixture packaging:** [Small offline fixtures and attribution](../tests/fixtures/README.md) verified in a clean export without raw or normalized snapshots.

Exit: clean setup works, initial tests pass, the complete 2025 normalized snapshot validates, and malformed input fails visibly. No standings oracle may be computed by the same function under test.

## C. Exact historical replay

- [x] **C1 — Event points:** [Score corrected race and sprint positions](../altleague/scoring.py). All 600 entries matched the pinned points, including excluded entries and classified retirements.
- [x] **C2 — Season aggregation:** [Aggregate driver and constructor points](../altleague/championship.py) with event-specific membership and separate transfer contributions.
- [x] **C3 — Ordering:** [Rank both titles by GP countback](../altleague/ordering.py) and retain unresolved ties for FIA determination.
- [x] **C4 — Reconcile:** [Reproduced the 2025 standings](data-audit/2025-replay-report.json) with zero session, cumulative or final discrepancies. [Reproduction steps](data-audit/README.md#championship-replay).

Exit: exact final driver and constructor tables match; all session point differences are resolved; edge-case tests pass. This gate precedes counterfactual calculations.

## D. First explicit scenario and demo

- [x] **D1 — Scenario validation:** [Validate](../altleague/scenario.py) a single acknowledged finish for a confirmed mechanical retirement in a 2025 Grand Prix.
- [x] **D2 — Reclassification:** [Reclassify one field](../altleague/reclassify.py) while keeping excluded results and other sessions intact.
- [x] **D3 — Full impact:** [Calculate race and championship impact](../altleague/impact.py), including position changes, points lost at the cutoff and constructor deltas.
- [x] **D4 — Minimal interface:** [Build an offline HTML demo](../altleague/demo.py) with evidence, acknowledged position selection, result comparisons and reset.
- [x] **D5 — Reproduction:** [Export and validate versioned scenario JSON](../altleague/web/scenario-files.js) locally. Imports resolve only to verified choices.
- [x] **D6 — Demo rehearsal:** [Rehearsed the full offline demo](demo.md) in a clean index export and verified the JSON round trip and unchanged baseline.

Exit: an end-to-end test covers selection → scenario → all affected points → export → re-import. Historical totals remain unchanged. This is the January 18 demo deliverable.

## E. Finish 2025 Core functionality

- [x] **E1 — Season browsing:** cover all sessions and entrants, not only the showcase race; show unsupported interventions and reasons.
- [x] **E2 — Multiple interventions:** initially allow at most one replacement per session, across multiple sessions. Reject duplicate/conflicting edits rather than relying on insertion order. Define simultaneous same-session semantics before supporting them later.
- [x] **E3 — Whole-season comparisons:** race-by-race points changes, running totals, final standings and constructor impact; reset individual edits or the full scenario.
- [x] **E4 — Theoretical ceilings:** define driver participation and team-entry assumptions, then compute legal maximum points under verified 2025 rules. Distinct teammate positions prevent impossible double wins. Label these as theoretical, not performance predictions.
- [x] **E5 — Scenario presets:** offer transparent templates populated only from supported events; users inspect and change assumptions before applying. No preset claims to reconstruct a perfect real-world season.

Exit: every 2025 session is browsable; all supported scenario types work beyond the Dutch fixture; conflicts and exclusions are explicit; season-wide results reproduce from export.

## F. Validate and release 2025 Core

- [x] **F1 — Regression coverage** for DSQ, classified retirements, transfers, substitutions, sprints, ties, import failures and input bounds.
- [x] **F2 — Verify responsive layout**, keyboard navigation, readable explanations and tabular chart alternatives.
- [x] **F3 — Measure dataset load** and scenario latency on a documented reference machine; set and meet a performance budget based on the measurement.
- [x] **F4 — Write setup**, attribution, limitations, supported scenario contract and release notes.
- [x] **F5 — Local release** with a reproducible standalone HTML build and an annotated v1.0.0 Git tag. Stage J applies only if hosting is chosen later.

Exit: the complete deterministic 2025 product works without a trained model. Model research must not block this release.

## R. Race Room · fan checkpoint 1

- [x] **R1 — Historical evidence.** Pin lap timing, stops and circuit outlines. Validate all 24 Grands Prix against Core and keep third-party files out of Git.
- [x] **R2 — Interactive replay.** Build a standalone race browser with lap playback, driver comparisons, positions, pit stops, final classifications and traceable sources. Verify desktop and mobile.
- [x] **R3 — Discover.** Race stories, all 24 circuits and a transparent lap activity heatmap.
- [x] **R4 — Follow.** Driver perspective, season recap and fullscreen lap theatre with animated timing.
- [x] **R5 — Butterfly Effect.** Branch from confirmed retirements to explicit Core outcomes with source links.
- [x] **R6 — Predict the Past.** Spoiler-free challenges, reveals, score and streaks.
- [x] **R7 — Championship Heist and Split Reality.** Find every title flip and explain countback.
- [x] **R8 — Timeline Tree and scoring sandbox.** Save branches, combine independent edits and rescore the calendar.
- [x] **R9 — Race films and season globe.** Explore every venue and play illustrated race chapters.
- [x] **R10 — Rivalries, teams and season cards.** Compare drivers across 30 sessions and save recaps.
- [x] **R11 — Daily arcade.** Play circuit, podium and driver puzzles with local streaks.
- [x] **R12 — Circuit replay.** Visualize lap crossings and optional estimates with timing limitations visible.
- [x] **R13 — Final Straight.** Lead with a playable chase, then connect its result to the reviewed finish scenarios.
- [x] **R14 — Race atmosphere.** Add responsive engine and crowd sound, start lights and finish celebrations.
- [x] **R15 — Paddock catalogue.** Join verified 2025 entries to chassis, engine and driver metadata.
- [x] **R16 — Virtual garages.** Tour ten team spaces and inspect the cars in 3D.
- [x] **R17 — Driver passes.** Browse illustrated driver cards, switch race lineups and link to profiles and race action.
- [x] **R18 — Garage redesign.** Improve car framing, materials, lighting and pit surroundings with an expanded viewer.

- [x] **R19 — Repository guide.** Show the current fan experience and document the two offline builds.

- [x] **R20 — Circuit race simulation.** Model a grid start, cornering, tyre compounds, opponents and timed laps on an original course.

- [x] **R21 — Harbour Circuit.** Add a separate playable three-lap night race with keyboard and touch controls, lap times and local records.

- [x] **R22 — Driver handling.** Integrate steering, combined grip, energy recovery and optional paddle shifts.

- [x] **R23 — Cockpit race.** Race from the driver's seat with a live steering wheel, mirrors, braking boards and proximity warnings.

### Fan experience

- [x] **R24 — Roadmap.** Separate the next fan features from future driving work.
- [x] **R25 — Driver cards.** Show team form and let fans pin a driver and pick a result to replay.
- [x] **R26 — Paddock.** Browse each team's season by round and follow either side of the garage.
- [x] **R27 — GP recap.** Explore the podium and jump from race highlights or a personal feed to the recorded lap.

### Harbour Circuit

- [x] **R28 — Qualifying and race.** Run a solo timed lap in either view, rank all eight cars and start the three-lap race from the earned position.

- [x] **R29 — Race balance.** Share grip, gear changes, steering and collision physics across the field. Set rival pace, line defence and early lifts for Easy, Medium and Hard.

- [x] **R30 — Difficulty and assists.** Choose Easy, Medium or Hard before qualifying. Let players adjust steering, gearbox and camera separately and compare times by setup.

- [x] **R31 — Race classification.** Project unfinished rivals to the line and show total time, gaps and points for all eight cars.

- [x] **R32 — Podium ceremony.** Show the top three, give P1 a trophy and keep P4–P8 quiet.

- [x] **R33 — Overhead camera.** Look ahead through corners and show turn distances, braking boards, racing-line arrows and upright rival positions.

### Cinematic race weekend

The [Harbour Circuit weekend plan](harbour-weekend.md) defines the scene direction, build order and acceptance checks. Keep quick entry available throughout.

- [x] **R34 — Plan.** Scope one fictional team and one connected weekend around the existing game.
- [x] **R35 — Garage performance prototype.** Prove one lit, animated engineer shot offline.
- [x] **R36 — Voice, expression and subtitles.** Finish and review the first spoken exchange.
- [x] **R37 — Weekend flow and quick entry.** Connect the optional route to the existing race controller.
- [x] **R38 — Arrival and working garage.** Stage the crew and show the selected setup.
- [x] **R39 — Driver preparation and camera handoff.** Take the player from the garage to qualifying.
- [x] **R39.1 — Grip correction.** Wrap both hands behind the rim and keep thumbs on the controls.
- [x] **R40 — Engineer radio.** Trigger original calls from real game events.
- [x] **R40.1 — Incident radio.** Distinguish contact ahead, contact from behind, wall strikes and trips off track. Keep the existing physics, timing and scoring.
- [x] **R41 — Finish and team reactions.** Stage the podium or a quiet debrief according to the result.
- [x] **R41.1 — Race suit fit.** Keep the podium and debrief suits continuous through bends and the trophy lift.
- [x] **R42 — Interview.** Ask about the actual drive and respond to the player's choice.
- [x] **R43 — Rehearse and polish.** Verify both routes, accessibility, media and performance. See the [weekend review](harbour-weekend.md#r43-weekend-review).

### Harbour driving upgrade

The first playable [driving checkpoint](harbour-racing.md) is complete through R48. Keep penalties and official sporting rules deferred.

- [x] **R44 — Plan.** Define the two routes, visual language and simulation stages.
- [x] **R45 — Race weekend and Direct GP.** Offer qualifying or a random starting slot in Direct GP. Confirm the grid before launch.
- [x] **R46 — Free practice.** Add an optional repeatable session before weekend qualifying.
- [x] **R47 — Live sector timing.** Track splits, field and personal bests, colour cues and lap summaries.
- [x] **R48 — Signals and track status.** Show start lights, incident cautions, green and chequered flags.

### Harbour broadcast

- [x] **R48.1 — Grid introduction.** Reveal four rows with starting positions, driver colours and actual tyres.
- [x] **R48.2 — Timing tower.** Keep all eight cars visible with estimated gaps to the leader.
- [x] **R48.3 — Fastest lap.** Announce new outright race bests in purple.
- [x] **R48.4 — Overtakes.** Show settled position gains with a green arrow.
- [x] **R48.5 — Final lap.** Announce the last lap and count down to the flag.
- [x] **R48.6 — Driver of the Day.** Recognise gains, pace and consistency on the results sheet.

### Replayability (deferred)

- [ ] **Personal driver profile** — keep career wins, podiums, poles, fastest laps and points locally.
- [ ] **Achievements** — Last to First, Clean Race, Grand Slam and Hard Mode Winner.
- [ ] **Ghost car** — chase the best personal practice lap.
- [ ] **Shareable race poster** — download a graphic of the race result.
- [ ] **Race rating** — score pace, consistency, overtaking and car control after the race.

### Driving extensions (deferred during modelling)

- [ ] **R48.7 — Live key display.** Light up the exact keys held during driving, including simultaneous inputs, in both camera views.
- [ ] **R49 — Pit wall.** Request a stop, choose tyres, hear strategy calls and rejoin safely.
- [ ] **R50 — Dynamic conditions.** Simulate rain, track temperature and evolving grip.
- [ ] **R51 — Race control.** Add safety car, suspension and restart states.
- [ ] **R51.1 — Random race incidents.** Offer repeatable scenarios with local yellows, red flags for stoppages and green restarts.
- [ ] **R51.2 — Optional penalties.** Explain decisions, show outstanding penalties at the pit wall and support serving them in the pits.
- [ ] **R52 — Full 3D driving.** Prototype the circuit, vehicle dynamics and lighting before expanding.
- [ ] **R53 — Weekend rehearsal.** Verify full sessions, accessibility, offline support and performance.

### AltLeague F1 team weekend (deferred)

Keep Direct GP available. The [weekend plan](harbour-racing.md#r54--altleague-f1-team-weekend) follows the player and their teammate from arrival to the final interview.

- [ ] **R54.1 — Arrival and paddock.** Give the fictional AltLeague F1 team its own paddock and two garages. Show each driver arriving separately at the circuit.
- [ ] **R54.2 — Media day.** Film a playful teammate quiz inspired by Grill the Grid, with original questions and reactions.
- [ ] **R54.3 — Practice.** Run FP1, FP2 and FP3 with different objectives, setup changes and teammate comparisons.
- [ ] **R54.4 — Qualifying and Grand Prix.** Carry both drivers through qualifying, the earned grid, race and team result.
- [ ] **R54.5 — Cooldown room and celebration.** React to race highlights, then celebrate a podium or return to the garage for a debrief.
- [ ] **R54.6 — Post-race media.** Give each driver questions based on their race and close the weekend with the team recap.

### Longer-term ideas (deferred)

- [ ] **R55 — Context-aware engineer radio (far later).** Let Rio remember earlier calls, adapt to race situations and respond to the driver's choices.
- [ ] **R56.1 — Weekend saves.** Resume between sessions with both drivers' progress and setup intact.
- [ ] **R56.2 — Practice coaching.** Compare braking points and corner exits against the player's best lap.
- [ ] **R56.3 — Onboard highlights.** Replay key passes and incidents from either teammate's camera in the cooldown room.
- [ ] **R57 — Final Straight hero challenges.** Keep the one-click arcade sprint. Give each venue a distinct driving decision, then let fans compare both possible finishes against the historical result. See the [challenge plan](harbour-racing.md#r57--final-straight-hero-challenges).

### Additional work requiring separate evidence or infrastructure

- [ ] Verify rights and coverage for car coordinates, weather, tyres, sectors, DRS, race control, audio and portraits before adding accurate telemetry and media.
- [ ] Evaluate public profiles, friend challenges, tournaments, sharing and community scenarios with hosting, privacy and distribution checks.
- [ ] Evaluate broader sandbox rules, strategy simulation, and multi-season comparisons with separate validation.

Keep this local and non-commercial. Revisit rights separately for modelling and publishing. Chat follows evaluated modelling, then an agent that cites the evidence for its answers.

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

Accounts, payments, 3D race reconstruction and other sports remain outside this completion roadmap. Chat and the evidence-backed agent are future checkpoints after modelling.

## Next work queue

Monday, December 28, 2026 starts [Stage G](#g-acquire-modelling-evidence) with **G1**. Define the retirement intervention, prediction target and information cutoff before choosing training inputs. Complete G2–G5 before fitting baselines. Keep the fictional Harbour simulation separate from historical training evidence. All unchecked driving and replayability tasks remain deferred during modelling.
