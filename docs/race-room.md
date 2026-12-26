# Race Room · 2025

Local, non-commercial historical replay. The standalone file contains adapted timing data. Keep it separate from the Core release and out of Git.

## Build and open

Use the repository's pinned Python from the repository root. Have the [Core F1DB archive](2025-core-release.md#build-from-the-tag) in place. Use the current checkout for Race Room. Save these three files under `data/raw/jolpica/` without unpacking or changing line endings.

| Download | Local filename |
| --- | --- |
| [RaceData ZIP](https://github.com/TracingInsights/RaceData/releases/download/data-e3dc87c/data.zip) | `laps.zip` |
| [Circuit geometry](https://raw.githubusercontent.com/bacinger/f1-circuits/fda4a2f74728fa033c81ba8d3b628966a4a095d2/f1-circuits.geojson) | `f1-circuits.geojson` |
| [Circuit licence](https://raw.githubusercontent.com/bacinger/f1-circuits/fda4a2f74728fa033c81ba8d3b628966a4a095d2/LICENSE.md) | `LICENSE.md` |

Run `python -m altleague.race_room`. The builder checks the SHA-256 digests and writes `data/normalized/race-room.html` with the data, CSS and JavaScript embedded. Open that file directly. Only outbound evidence links require a network connection.

Discover opens with three stories and the complete calendar. Watch Australia starts on lap 46. Advance one lap to see the lead change. Surprise me opens a random race at its highest activity score. A lap scores one per driver changing position across consecutive laps, one per pit visit and five for a lead change. Bars scale to each race's peak. Ties use the earliest lap. Biggest gains compares lap one with the official result.

Hover over the chart to preview, click it to jump or focus the slider and use arrow keys, Home and End. Playback runs at one, two or four laps per second. Choose any two drivers or select a timing row for the first driver. The difference compares individual lap times and includes any pit-lane time. Pit visits do not confirm tyre changes.

**Drivers** covers the 21 drivers in the GP archive. Best recovery compares the first timed lap to the official finish. Teammate comparisons require two numbered finishes. Choosing a race follows that driver and selects their teammate for the event. Following continues through adjacent races while the driver is entered. Click the fastest lap so far or a pit visit to jump. Theatre expands the lap chart and timing tower, using browser fullscreen where available. Playback animates position changes unless reduced motion is preferred.

**Result** shows the final classification independently of the replay lap. **Evidence** identifies the two selected observations by raceId, driverId and lap in `lap_times.csv` and `pit_stops.csv`. Sprints are outside this replay.

To exercise the built page in Chrome, follow the [optional test driver setup](performance-2025.md#reproduction) and run `node scripts/check-room.mjs`. It checks all 1,444 laps and 26,657 times, controls, DSQs, rendering at five widths and offline operation.

## GP recap

Open **GP recap** from Race stories or a replay. In a garage, choose a round and open **Full GP recap**. Discover starts with your pinned driver when entered, replay keeps the current driver and the garage starts with a team entry. Pick one of the three podium cards or any driver in the menu. Drag across their position trace to inspect an individual lap, then open the replay alongside their teammate. Play the race story for a short three-chapter introduction.

Highlights come from completed-lap timing. The quickest recorded lap includes disqualified entries. For example, the China recap shows Hamilton's lap 41 time alongside his DSQ. Pit visits use the recorded duration, which can include time beyond stationary service. The first lap with the most pit visits and the first peak activity score are shown together when they coincide. The podium always uses the final classification.

Run `node scripts/check-broadcast.mjs` after building. The offline browser check visits all 24 rounds, verifies driver and teammate selection, and saves desktop and mobile previews under `data/normalized/`.

## The butterfly effect

Open **What if?** or play through a confirmed mechanical retirement. Playback pauses at the last completed lap. The race-specific shortcut opens the matching case. For example, select the Dutch GP, assume Norris finishes P4 and acknowledge the assumption. Compare the season drivers, teams and race order, then return to the historical lap. Every change resets the acknowledgement.

All 182 choices across ten retirements use the [Core single-race rules](demo.md). Other classified drivers retain their relative order. Disqualifications stand. The finish is a user assumption and no replacement timing is generated.

## Predict the past

Select **Play** to try five different races. Compare three adjacent drivers using their previous five positions through the displayed lap and their current lap times. Guess which of the three ranks highest five laps later. All three must have recorded times on both laps. Questions deliberately mix changes of order with holds, so the selection does not represent real-world probabilities.

The answer reveals the recorded positions, score and current streak. **See the lap** opens the replay directly. Reopen Play to resume. Reloading clears the game.

For the additional fan checks, run `node scripts/check-fans.mjs` with the same Chrome setup. It runs in an isolated browser context. Local progress and saved timelines depend on browser storage and may be lost when moving the HTML file or clearing browser data.

## Evidence

- [TracingInsights RaceData e3dc87c](https://github.com/TracingInsights/RaceData/releases/tag/data-e3dc87c), compiled from Ergast and [Jolpica F1](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md). The adapted timing data remains under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Filtered to 2025 Grands Prix, joined drivers to cars by race, converted lap milliseconds for display and attached pit durations by driver and lap. No training, hosting or commercial clearance is assumed.
- [F1DB v2026.23.0](https://github.com/f1db/f1db/releases/tag/v2026.23.0), Marcel Overdijk and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Core's [reconciled results](data-audit/README.md) supply each weekend's constructor, final classification and points. Round and car number connect the two archives. Their race IDs are different.
- [F1 Circuits by Tomislav Bacinger](https://github.com/bacinger/f1-circuits/tree/fda4a2f74728fa033c81ba8d3b628966a4a095d2), MIT. Circuit outlines projected north up for orientation. These are schematic and may reflect layout changes.

A lap is a driver's completed lap number. This does not synchronize lapped cars in wall-clock time. A missing time cannot establish a retirement or its cause. Disqualifications can leave historical lap times intact. The import checks unique positions, a leader on each lap, contiguous observations, stop matches and all available final lap counts. It does not independently verify every time with the FIA.

## Championship Heist

Discover opens the title challenge. Try any single explicit finish, see the top three in both timelines and inspect the affected points. The five solutions are derived from validated Core outcomes. The vault uses browser storage when available and otherwise lasts through the page session.

## Timeline tree

Multiverse → Timeline tree starts at history. Each fork inherits the selected branch. Choose a retirement and an assumed finish, or change the GP points scale. Selecting a parent creates siblings. The 20-to-1 scale awards P1 twenty points and P20 one. Double finale doubles Abu Dhabi GP points. All scales retain the six sprints, constructor assignments and Grand Prix countback. Use the round slider to inspect cumulative standings. Faster laps, incidents and future strategy are unchanged.

## World tour

Choose Season globe, drag to rotate and tap a venue, or select one by name. Each race story has three timed chapters with manual controls and direct replay. Reduced motion defaults to manual advance. Coordinates come from circuits.csv. The [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) backdrop uses a 1° cell-centre raster of [110m land, v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson) for orientation. Only this derived public-domain mask is bundled in Git.

## Rivalries and teams

Drivers → Rivalries compares all 30 sessions. Solid orange is driver A, dashed blue is B. The gap is signed A minus B. Save recap downloads a PNG with adapted F1DB results and attribution. Teams counts points under the constructor on each entry, including mid-season moves. Select a contributor to inspect their profile.

## Daily grid

Discover → Daily grid rotates at midnight UTC. The three puzzles use the circuit outline, official podium and full-season driver points. Finishing all three counts toward the daily streak. Scores are local to the browser and file origin when storage is available.

## Lap ghosts

Choose two drivers in Race Room and open Lap ghosts. Both markers start at the same schematic origin. Each covers the same projected path in its recorded lap time. Use the slider or play at 1×, 10×, 25× or 50×. The comparison includes pit time and does not model actual corner speeds, direction, track positions, overtakes or pit-lane movement. Missing times have no ghost.

## Final Straight

Choose Zandvoort, Imola or Monaco on Discover and press Take the wheel. In this fictional sprint, stay behind the other car until charged, then steer to one side, release steering and hold boost to pass. Use A/D or left/right and Space, or hold the on-screen controls. Escape pauses. Win or lose, the finish screen applies one assumed position to a reviewed retirement. See the impact opens the corresponding Core choice. The track, opponents and handling are original arcade scenery and mechanics. Historical results and timing remain unchanged.

Run `node scripts/check-drive.mjs` after rebuilding for a complete browser playthrough.

### Sound and motion

Final Straight synthesizes engine, wind and crowd effects as you drive. Use **Sound on/off** to toggle. It starts muted. The opening preview can be paused and honours reduced motion. The game runs only after a deliberate start and pauses when the window loses focus. Its handling is fictional, including the advantage given to the leading car once a pass is complete.

## Harbour Circuit

![Driver steering into a right turn at Harbour Circuit with mirrors, rev lights and live timing](images/cockpit.png)

On Discover, find **Harbour Circuit** below Final Straight. **Race weekend** follows the car into the bay for six seconds before Rio Vega's eight-second briefing. Choose **Meet Rio** to go directly to the briefing or **Skip to setup** to bypass both scenes. Escape also takes you to setup.

Choose **Free practice** for a timed solo lap or **Ready · Qualifying** to go straight to qualifying. The mechanic lowers the car before your first drive. From inside the helmet, you tighten the cuff, close the visor and take the wheel. **Skip to lights** cuts to your chosen camera. Escape or losing focus during preparation returns you to setup. The lap clock stays stopped until lights out.

Each practice lap returns you to setup with your last and best times for this visit. Change tyres, camera or assists and repeat, or start qualifying on fresh tyres with a reset clock and battery. Returning to setup from pause discards an incomplete lap. Practice awards no grid position or points. Run `node scripts/check-practice.mjs` to verify the session transitions.

**Direct GP** opens setup immediately. Choose **Start qualifying** to earn your place in one lap or **Skip qualifying** to draw a random P1–P8 start. Each spot has the same chance. The draw shows all eight cars in starting order with red S for soft tyres and yellow M for mediums. Choose **Start race** to go to the lights. Restarting a paused race keeps the draw. **Back to setup** lets you qualify or draw again. **Take the wheel** still starts the separate Final Straight arcade game.

Select **Setup** beside the tyre badge in either scene to pause and change tyres, difficulty, steering assist, gearbox or camera. Changes apply immediately. Look for red sidewalls on soft tyres and yellow on mediums. Rio's tablet shows the current selections. Choose **Done** and press Play to continue, or go straight to setup to review them before qualifying.

Select **Sound off** to hear Rio. The briefing and race share that setting. With reduced motion enabled, press Play to begin. If WebGL 2 is unavailable, read the transcript and continue to setup. **Replay briefing** or **Meet engineer** lets you revisit the garage without losing your selections. Release any controls held in the menu, then hold gas during the lights.

**Team radio** works in both routes and cameras. Rio confirms the grid spot you earned, calls the start and final lap, reacts to passes that stick and responds to your finish. The engine and crowd soften while Rio speaks. Captions stay on when muted or when the browser blocks audio. Tap **Radio** (the headset on small screens) to turn off both calls and radio captions while keeping driving sounds. The game remembers that choice locally. Pausing cancels the current message.

Rio also calls contact with the car ahead or a hit from behind. During qualifying and the race, listen for wall contact and advice on rejoining after running wide. Brief trips over the edge stay quiet. These calls add no time penalties or lap deletions.

Harbour Circuit is an original 2.3 km course with eight fictional cars and a standing start. Its results stay separate from 2025 standings. Exiting and reopening clears the session and restores the cockpit, automatic gearbox and medium tyres. The saved difficulty and steering assist still apply.

Choose the opposition in setup. **Medium** is the initial setting. The pole target updates with each tier. All eight cars use the same grip, steering, gear changes and collision physics.

| Difficulty | Rival behaviour | Initial steering assist |
| --- | --- | --- |
| Easy | Lower corner speeds, earlier lifts and no defensive moves | Full |
| Medium | Faster pace, occasional early lifts and moderate defence | Light |
| Hard | Strong defence, fewer early lifts and ERS deployment on straights | Off |

Choosing a tier sets its steering preset. Change **Steering assist** independently afterwards. Full follows the bends and lets you choose a passing line. Light helps turn the wheel and correct drift. Off leaves steering to you. You control the pedals at every level. The game remembers your tier and assist locally when storage is available.

Pick soft tyres for extra grip early or mediums for a steadier three laps. Hold the throttle through the lights to launch when they go out. If you qualify, drive one timed solo lap from a standing start. The board shows the time to beat for pole.

Seven simulated rivals each set a solo time under the same start procedure. Times are ranked to the displayed hundredth of a second. An existing time wins a tie. Check your highlighted grid slot from P1 to P8, then choose **Start race** or **Retry qualifying**. The three-lap race starts on fresh tyres of your selected compound with the same controls and a reset clock. Restarting a paused race keeps the grid. After the finish, **New qualifying** begins a fresh attempt.

### Harbour broadcast

Watch the four rows roll onto the grid after qualifying or a random draw. The cards show driver colours, tyre compounds and any earned lap times. **Start race** works throughout the reveal. Reduced motion shows the entire field immediately.

The tower tracks all eight cars. Estimated gaps show how long ago the front of the race passed each car's current location, using samples along the circuit. The dash clears once the car reaches the start line. Finished cars use their recorded time relative to the winner.

- **Purple** announces a new fastest race lap, timed to the millisecond. The timing sheet retains the record as of your finish.
- **Green** confirms an overtake when the position holds for 0.45 seconds. A quick repass clears the banner.
- **Chequered** counts down the remaining sectors on your final lap.

**Driver of the Day** appears on the timing sheet. Drivers with at least two completed laps earn one credit for each competitor they beat in each of three categories. The categories are net places gained, quickest lap and smallest spread between quickest and slowest laps. Finishing order breaks ties. Places use the classification including any estimated finishes. Lap comparisons use recorded times only. The award and lap record have no effect on points.

Run `node --test scripts/tests/race-tv.test.mjs` and `node scripts/check-race-tv.mjs` to check the broadcast.

### Reading the sectors

The three gates on the mini-map divide Harbour into equal distances. Each split lights up the corresponding section and shows seconds and the gap to your previous best for that sector. Negative means faster. The completed lap stays on the strip until the next S1. The results show all three splits for each lap.

| Cue | Meaning at the crossing |
| --- | --- |
| Purple BEST | Faster than the available rival and personal benchmarks |
| Green PB | Personal improvement |
| Yellow + | Slower than your personal best |
| White REF or = | First reference or a tie |

Practice compares only completed practice laps from this visit. Qualifying uses the seven simulated rival runs. Race comparisons start fresh and use only actual crossings, even when the timing sheet estimates a rival's finish. Split comparisons use milliseconds and retain the colour earned at the time. Run `node scripts/check-signals.mjs` for the live HUD and `node --test scripts/tests/sectors.test.mjs` for timing checks.

### Track signals

Watch the status strip under the lap counter. Red start lights give way to green at launch. A yellow flag names the affected sector after contact, a wall strike or a trip off track by any active car. Multiple sectors can be yellow together. Each clears 1.5 seconds after the incident ends, measured in driving time. A yellow split still means a slower sector, independently of the flag.

Look for the chequered pattern after a completed lap in practice or qualifying and on the race results. Pausing freezes track status. Starting a new session resets it. Flags work with radio off and carry no penalties or lap deletions.

### Driving controls

| Control | Keyboard | Touch |
| --- | --- | --- |
| Accelerate | W or ↑ | Gas |
| Brake | S or ↓ | Brake |
| Steer | A / D or ← / → | Left / right buttons |
| Deploy energy | Hold Space | Hold ERS |
| Shift down / up with manual gears | Q / E | − / + |
| Pause | Escape | Pause button |

**Cockpit** and **Overhead** have the same controls. Tap the gearbox button on the grid for manual shifts. Brake in a straight line before the turn, ease off the brake as you turn in and unwind the steering on exit. Holding the steering key builds wheel angle. Tyres have a shared grip limit for braking and turning. If you miss the corner, steer back towards the track and accelerate gently. The stability assist damps steering and keeps the car facing generally forward. Wall strikes cost speed.

The wheel shows gear, speed, lap, rev lights and stored energy. Braking recovers energy. Hold ERS with the throttle on a straight for extra acceleration. Check the mirrors and the orange markers for nearby cars. With sound enabled, listen for gear changes, tyre scrub and kerb vibration. A standard browser gamepad can steer with the left stick, brake and accelerate with the triggers, shift with the bumpers and deploy with the bottom face button.

Choose a lane to draft or pass. Green means accelerate, amber means ease off and red means brake. Contact slows the trailing car and the runoff costs speed.

Overhead looks into bends and pulls back at speed. Follow the coloured chevrons and check the next turn below the map. Trackside boards mark 150, 100 and 50 metres before turn entry. The marker behind your car turns blue when ERS is active. Rival labels show their race positions.

The display shows time gaps, lap time, gear and grip. At the flag, the winner gets a total time and the rest get gaps in seconds. Rows marked **Est.** are projected by simulating the remaining cars to the line in a copy of the race. If a rival is still running after four extra simulated minutes, the game uses its qualifying pace for the remaining distance. Finishes already recorded stay fixed.

P1 through P8 earn 25, 18, 15, 12, 10, 8, 6 and 4 points respectively for this fictional race. Personal bests are shared across cameras and grouped by difficulty, steering assist, gearbox and tyre. Previous camera-specific records remain in local storage and are excluded from these comparisons. Handling, tyre wear, mirrors and the racing line are simplified game mechanics.

**At the flag**, your grid spot, time and points appear over a 5.8-second scene. P1–P3 join the podium in their team colours. A win adds a trophy lift, a longer confetti shower and a louder cheer when sound is enabled. P4–P8 return to the garage to look over the timing tablet with a mechanic. Reduced motion holds a still frame.

Choose **Timing board** or press Escape during the scene to see all eight finishers. **Replay finish** plays the picture again with the same result. It leaves the radio and cheer alone. If the 3D scene is unavailable, the board opens directly.

Choose **Interview** from either screen to meet Kai Mercer. The question depends on where you started and finished. Pick one of two answers to hear Kai’s response. Use **Sound on** to hear the current line, or read along with sound off. **Replay interview** lets you try the other answer. **Skip interview**, **Timing board** and Escape return you to the results. Your answer stays in the interview and never affects points.

After [setting up Chrome and Playwright Core](performance-2025.md#reproduction), run `node scripts/check-cockpit.mjs` for the cockpit controls and first corner. Run `node scripts/check-gp.mjs` for a complete race on an accelerated clock. Add `--weekend` to enter through the garage. Run `node scripts/check-routes.mjs` to compare qualifying through both routes and `node scripts/check-direct.mjs` for the random grid, restart and three-lap race. The scripts `node scripts/check-overhead.mjs` and `node scripts/check-finish.mjs` use controlled race states to inspect the camera, timing board and podium at desktop and mobile sizes.

The [weekend review](harbour-weekend.md#r43-weekend-review) covers offline playback, both entry routes, focus recovery and frame pacing. Run `node scripts/check-harbour.mjs` to repeat the six route and screen-size combinations, including the interviews. Run `node scripts/check-visor.mjs` to check the cockpit view down the starting straight.

## Paddock studio

The catalogue joins 2025 season entrant records to chassis, engines, drivers and countries in the same pinned F1DB archive as Core. The driver number and constructor for each round come from the race entry. No additional download is required.

### Virtual garages

Choose **Paddock** from the main navigation. Switch team with the garage tabs, menu or side arrows. Drag the car, focus it and use the arrow keys, or pick a camera angle. Spin toggles the turntable. The last garage is remembered locally. Each team has a concept livery on one shared original 3D model. Garage numbers follow the final constructor standings. The geometry, paint and interiors are illustrative.

Run `node scripts/check-paddock.mjs` after rebuilding for the offline garage checks.

### Driver passes

Use **Team season & drivers** in any garage. Select a round by its points bar or the lineup menu. The garage separates GP and sprint points. Each line traces one driver's recorded positions by completed lap, with P1 at the top and the GP distance across the width. The result alongside can differ after penalties. Pick a driver to see both teammates in replay. Switching teams keeps the round.

Full season shows every driver entered by the team during 2025. Passes show team-specific GP entry counts and points alongside each driver's full-season standings. Both point totals include sprints. Helmet colours and suits are original illustrations.

Open a pass and choose a race to follow the driver and their teammate from lap one. The race menu only lists entries with that constructor. **Full season profile** includes all the driver's teams and shows GP-only performance.

The strip on each pass shows the last five GP results for that team through the selected round, with podiums in team colour. Open the card for the driver's full year with that team. Choose a tile to inspect a result and follow the driver from lap one when timing exists. Pin one driver locally with the star. Run `node scripts/check-broadcast.mjs` after rebuilding.

### Expanded garage

Use the upper-right expand button to fill the window. Press Escape or the same button to return. The camera keeps its angle and the studio fits the car to the available space. A static pit backdrop sits behind the interactive model. The software renderer computes lighting on the bodywork and projects tyre and chassis shadows onto the floor. Top view fades out the wall to keep the car visible.

The built-in imagegen tool created the [pit backdrop](../altleague/room/pit-bay.png). The build embeds the PNG in the standalone HTML.

<details>
<summary>Garage backdrop prompt</summary>

Photorealistic cinematic environment plate for a modern grand prix pit garage car configurator. Ultra-wide 2.35:1 panoramic landscape. An EMPTY premium world-class racing team pit garage at night, viewed straight in looking toward a broad centered dark graphite back wall with no signage. Camera roughly chest height, realistic symmetrical one-point automotive photography perspective. Dark, expensive, precision engineered. Thin bright cool white rectangular light bars and luminous softboxes on exposed industrial black trusses overhead, thin dark dangling coiled pneumatic hoses at far sides. Realistic black slick racing tyre stacks, fitted dark metal tool chests, recessed workbenches, and a few race engineer telemetry monitors with faint abstract data ONLY at the far left and far right edges in shadow. Center 65% width MUST be uncluttered. Center of back wall is dark empty matte charcoal, left available for overlay titles. Floor starts 46 percent down frame, filling entire lower half with a vast clean EMPTY lightly reflective satin grey epoxy concrete floor, bright pool of neutral overhead light in center, subtle realistic reflections, gentle scuff marks. Deep black corners. Largely monochrome, cool steel gray, cinematic photographic exposure. Highly realistic, detailed motorsport photography, slight depth of field. Absolutely NO vehicles or parts in the middle, no car, no people, no platform, no floor markings, no logos, no letters or typography, no watermarks, no interface.

</details>
