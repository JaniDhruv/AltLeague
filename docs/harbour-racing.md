# Harbour Circuit · From garage to chequered flag

Harbour is an original eight-car night race. The driving game runs offline, separate from the 2025 replay, historical evidence and modelling pipeline. Use the existing fictional field and track. Keep Medium as the initial difficulty and honour saved preferences.

## R44 — Two ways to race

| Entry | Before lights out | Finish |
| --- | --- | --- |
| Race weekend | Garage and setup → optional practice → preparation and one qualifying lap → earned starting grid | Three laps → podium for P1–P3 or garage → timing sheet and optional interview |
| Direct GP | Setup → **Skip qualifying** for a random P1–P8 or **Start qualifying** to earn the slot → confirmed grid | Same race, scoring, presentation and interview |

Preparation plays once before the first drive, including practice when selected. Keep the existing skip controls and reduced-motion path. The separate arcade sprint stays under Take the wheel.

Both routes feed the same physics, pace, points, assists and results. Make the game feel like a live broadcast through what it shows the player. Use a dark timing tower, bold condensed headings, tabular times, driver colour strips and a clearly outlined player row. Keep the road, hands and touch controls clear. Reserve bright timing colours for meaningful changes. Pair every colour with a label, symbol or pattern.

## First playable checkpoint

### R45 — Race weekend and Direct GP

- Keep the garage entry. Replace Quick race with Direct GP. Offer qualifying and the random draw alongside the selected setup. Show the actual difficulty before launch.
- On skip, draw one of eight equally sized intervals, insert the player and preserve the order of the seven simulated rivals. Show the drawn position, field and tyre choices before starting. Never invent a qualifying time or credit a pole lap. The race engineer must not congratulate a random draw as a qualifying achievement.
- Restarting the same race keeps its slot and setup. Returning to setup allows a new draw. A timed attempt still ranks at the existing precision. Verify both extremes, every intermediate slot, held controls, route isolation and a finish through the random branch.

### R46 — Free practice

- Offer one repeatable solo familiarisation lap in Race weekend. Let the player skip it or move on to qualifying with the chosen setup. Allow setup changes between runs.
- Show a practice clock and best completed lap for this visit. Discard incomplete laps. Starting qualifying resets the clock, tyres, energy and wear. No grid assignment, race record, points or interview from practice.
- Verify skip, retry, pause, leave, re-entry and both cameras. Check that the wheel, captions and preparation agree on the session.

### R47 — Live sector timing

- Mark three fixed segments on the track map and in the timing strip. Interpolate each boundary crossing in simulation time, including the final sector at the line. The three splits must sum to the stored lap within rounding tolerance. Cover grid offsets, low frame rates and the last lap.
- Show S1, S2 and S3, the latest split and a signed gap to the previous personal best for that sector. Freeze each colour at crossing. A race comparison includes only completed sectors so far. Qualifying can use actual splits recorded in the rival benchmark runs. Keep practice separate.
- **Purple / BEST** beats the session field. **Green / PB** improves the driver's own best. **Yellow / +** is slower. **White / =** is a tie or first unranked reference. Blank means pending. Use millisecond precision for comparisons. No projected finish or unsupported field benchmark may earn purple.
- Keep a lap-by-lap sector summary on the timing sheet. Verify solo and eight-car sessions, ties, reset and a narrow display with radio active.

### R48 — Signals and track status

- Stage red start lights, green at release, a yellow caution with a sector number for an active incident and a chequered finish. Give flags their own icon and text, away from the sector strip. Clear cautions on recovery with a short hold to avoid flicker. Give the finish priority.
- Use the game's incident state. Keep pause distinct from a stopped race. No random race stoppages, sanctions or changes to lap validity. Verify simultaneous hazards, restart, quiet audio, reduced motion and both cameras.

## Simulation extensions (deferred during modelling)

### R48.7 — Live key display

Offer a compact, optional overlay during practice, qualifying and the race. Show the physical key the player pressed. Holding W and ← together lights both keycaps. Holding W and ↑ together and releasing W leaves ↑ active and the throttle engaged. Cover WASD, all four arrows, Space for ERS and Q/E for manual shifts. Clear held inputs on release, pause, loss of focus, restart or exit. Check both cameras at phone and desktop sizes without obscuring the road or radio.

### R49 — Pit wall

Map a safe entry, speed transition, pit box and exit on the fictional circuit. Preview time loss and available compounds before a stop. Offer an optional engineer suggestion from remaining distance and wear. Commit once at pit entry, fit the selected tyres once, rejoin safely and record actual elapsed service time. Test declining, double input, traffic, last-lap finishes, pause and restart. Preserve a viable no-stop three-lap race.

### R50 — Dynamic conditions

Offer a repeatable dry or changing session. Drive track temperature, water and grip from a seeded simulation clock and surface model shared by every car. Show the forecast and current conditions, then connect tyre advice and wet-weather visibility. Verify deterministic replay, wet braking, gradual recovery, a paused clock and parity with the original dry baseline.

### R51 — Race control

Build a separate opt-in neutralisation sequence for a blocked circuit. Show the safety car, hold the field in order, give a restart cue and return to green. Reserve a red flag for a real session suspension with explicit resume. Cover the leader finishing, pit transitions and recovery without deadlock.

### R51.1 — Random race incidents

Let players enable surprise events and replay the same scenario with a saved seed. A spun rival can bring out a local yellow. A blocked circuit can trigger a suspension. The pit wall explains what happened and when racing can resume. Clear the hazard before showing green. Check that every car sees the same track status and that pauses freeze event timing.

### R51.2 — Optional penalties

Keep the current penalty-free mode as the default. In a future rules mode, show the incident, decision and service instructions. Separate a tyre stop, a drive-through and a timed hold. Show what can be served at the next stop and how an outstanding penalty affects classification. Test double service, last-lap decisions and restarts. Define the game rules before tuning penalties.

### R52 — Full 3D driving

Prototype a single lit Harbour corner with road elevation, barriers, kerbs, moving cars, cockpit depth and mirrors. Check steering, tyre load, suspension, braking and collisions against repeatable input traces before extending around the lap. Compare frame times and memory on desktop and mobile with the R43 baseline. Keep the current lightweight renderer available for unsupported devices. Split the prototype, vehicle model and full circuit into separate reviewed commits.

### R53 — Weekend rehearsal

Run every path to the classification and interview, including a random start, earned pole, practice skip, non-podium finish and rematch. Check keyboard, touch, controller, small landscape screens, unavailable audio, reduced motion, offline loading and repeated starts. Record rates, limitations and reproduction steps in the review.

## R54 — AltLeague F1 team weekend

Follow two fictional teammates through one weekend. Each scene can be skipped without losing session results. Direct GP keeps its short route.

1. **Arrival.** Give both drivers their own arrival shot, then bring them together in the team paddock. Keep their names, numbers, colours and garage bays consistent throughout the weekend.
2. **Media day.** Run an original head-to-head quiz. Let the player answer before revealing the teammate's response and the score.
3. **Practice.** Learn braking points in FP1, compare tyre runs in FP2 and rehearse qualifying in FP3. Keep both drivers' times and the player's selected setup between sessions.
4. **Qualifying and race.** Set each driver's grid position from their qualifying run. Brief the player on the teammate's position, then show both results at the flag.
5. **Cooldown and celebration.** Show the podium finishers reacting to a decisive moment in the cooldown room before the trophy ceremony. Give drivers outside the top three a garage debrief. Handle a teammate podium and a double podium separately.
6. **Media duties.** Ask each driver about an event that actually happened. End with both starting positions, finishes and the combined team result.

## R55 — Context-aware engineer radio (far later)

Build on Rio's existing incident calls. Track what the engineer has already said and which instructions the player accepted. A first wall touch might prompt a check-in. A repeat at the same corner could prompt a specific braking suggestion. Cancel stale advice after a pass or a change in track conditions. Give safety calls priority, leave quiet space between messages and preserve captions and mute controls.

## R57 — Final Straight hero challenges

Keep **Take the wheel** one click away on Discover. Use the existing episode picker and controls. Preview one decision per fictional challenge in a short, pausable loop.

- **Zandvoort** — choose when to leave the slipstream and spend the boost.
- **Imola** — choose between an early pass and saving enough boost to defend against a counterattack.
- **Monaco** — pick a passing side before the gap narrows.

At the flag, highlight the finish the player earned. Let them switch between the two reviewed finishing positions without replaying. Show how each changes driver points and the championship margin alongside the recorded result. Keep the historical evidence visible and open **See the impact** at the selected position.

Check both outcomes for each episode against Core, including the link into the scenario editor. Verify keyboard, touch, reduced motion and a 320 px screen. Keep Harbour Circuit's full sessions separate. This task is deferred during modelling.

## Delivery

Use the [2025 roadmap](2025-roadmap.md#harbour-driving-upgrade) for the active task. The first checkpoint ends at R48. Resume with G1 before revisiting the simulation extensions. Write failing examples before production changes, run focused checks, review the offline build and log results. Tick only the completed task in its own local commit. Keep generated HTML and browser captures local.
