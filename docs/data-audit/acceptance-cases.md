# Stage B acceptance examples

These expectations are hand-worked from the supplied scenario, with the Dutch order checked against the pinned F1DB extract. Official-source corroboration is pending. Keep expected values independent of the eventual engine.

## Dutch GP 2025: Norris to P4

Remove Norris's old P18 entry, insert at P4, move prior P4–P17 down one, retain P1–P3 and the two unclassified retirements. Twenty unique entrants must remain.

Expected driver deltas: Norris +12; Russell -2; Albon -2; Bearman -2; Stroll -2; Alonso -2; Tsunoda -1; Ocon -1. All other deltas zero.

Expected constructor deltas: McLaren +12; Mercedes -2; Williams -2; Haas -3; Aston Martin -4; Red Bull -1. All others zero. Full race points sum remains 101. This conservation property is specific to this full-points example, not universal.

## China 2025: DSQ stays excluded

Given final corrected results containing Hamilton, Leclerc and Gasly as DSQ, attempting to select any of them for a mechanical-retirement intervention must fail without changing results. Reclassifying another eligible entrant must not award them points or give them an eligible finishing position. Obtain a separately verified eligible intervention before adding a full numerical China oracle.

## Historical transfer: event-specific constructor

For Lawson/Tsunoda, rounds 1–2 use Red Bull/Racing Bulls respectively; round 3 uses Racing Bulls/Red Bull. Driver totals accumulate across transfers. Every race and sprint contribution goes to that event's constructor. Formula 1's official China sprint result confirms Tsunoda P6, Racing Bulls, three points. Official final standings show Tsunoda 33, Red Bull 451 and Racing Bulls 92. Expectations and source URLs are frozen in `2025-official-oracles.json`; independent event-by-event replay is still required.

## First TDD sequence

1. Full-points race scoring with independent expected values.
2. Distinct sprint scoring and no fastest-lap bonus for the supported 2025 rules.
3. DSQ/DNS exclusion and classified-retirement representation.
4. Event-specific driver/constructor aggregation and official season replay.
5. Dutch insertion, unique-entrant invariants and unchanged baseline data.
6. Invalid positions and ineligible selections rejected; export/import round trip.

Each behavior starts with a failing test, followed by minimal implementation and refactoring. Do not write production logic ahead of its tests.
