# Task completion log

## R57 — Final Straight planning

Checked the three existing episodes, controls and finish-to-Core handoff in `drive.js`. Added a deferred hero challenge task and acceptance checks. G1 remains next. Documentation only.

## R48.7–R56.3 — Driving backlog review

Expanded the deferred driving plan with live key feedback, race incidents, optional penalty service, a two-driver AltLeague weekend and longer-term radio and replay ideas. Checked 14 new or revised entries for unique open IDs, verified the R54 link and confirmed G1 remains next. Documentation only. No gameplay changes or runtime tests.

## R48.6 — award Driver of the Day on the timing sheet

The two award cases in `node --test scripts/tests/race-tv.test.mjs` failed before the award function existed. The six broadcast tests now pass. The award compares eligible finishers on places gained, fastest recorded lap and spread. Finishing order breaks ties. Estimated finishes are labelled. Reviewed the staged award, the accelerated three-lap race and the narrow layout. `python -m altleague.race_room`, `python -m unittest` (60 passed), `node --test scripts/tests/*.test.mjs` (107 passed), `node scripts/check-race-tv.mjs`, `node scripts/check-direct.mjs` and `node scripts/check-signals.mjs` passed. Chrome checks used emulated screen sizes and controlled inputs. No physical device run.

## R48.5 — count down the final lap by sector

`node --test scripts/tests/race-tv.test.mjs` initially missed the final lap after a simultaneous record. The four tests now pass, including a three-sector countdown, hold during the record announcement and cancellation at the flag. Rebuilt the room and verified the mobile final lap banner in `node scripts/check-race-tv.mjs`.

## R48.4 — show settled overtakes with a green arrow

`node --test scripts/tests/race-tv.test.mjs` returned no event for a P5 to P3 pass. The three tests passed after adding a 0.45-second confirmation and cancelling outdated notices on repasses. `node scripts/check-race-tv.mjs` verified the green P5 to P4 graphic after a staged overtake.

## R48.3 — announce outright race lap records

The record test in `node --test scripts/tests/race-tv.test.mjs` failed on missing update logic. The two unit cases passed after tracking completed laps in crossing order at millisecond precision. Rebuilt the room and passed `node scripts/check-race-tv.mjs` including a staged 52.345 second record. The timing sheet retains the best recorded lap through the player finish.

## R48.2 — show all eight drivers and estimated race gaps

`node --test scripts/tests/race-tv.test.mjs` failed on the missing observer. Implemented interpolation from the leading car's passage along the unwrapped course. `node scripts/check-race-tv.mjs` caught clock and dashboard overlaps at 390 and 844 px. The unit test and four viewport checks passed on the rebuilt room after compacting the tower. Gaps stay blank before a car reaches the line.

## R48.1 — reveal the starting lineup row by row

`node scripts/check-race-tv.mjs` failed with zero lineup rows. Rebuilt the offline room and passed the check for random and earned grids, eight starting positions, driver colours, compound badges, lap times and reduced motion. Reviewed the grid capture. The five replayability items are deferred in the roadmap.

## R48 — Track status and first driving checkpoint

`node --test scripts/tests/flags.test.mjs` failed on the missing caution API and `node scripts/check-signals.mjs` timed out waiting for the flag. Implemented sector warnings from real simulation incidents and a 1.5-second recovery hold on the driving clock. Red lights, green running, yellow cautions and the chequered finish have distinct visual cues. There are no new penalties, race rules or difficulty changes.

Rebuilt with `python -m altleague.race_room`. All three flag tests passed, including simultaneous sectors, recovery, reset and finish priority. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 101. Chrome passed `node scripts/check-signals.mjs`, `node scripts/check-practice.mjs`, `node scripts/check-direct.mjs` and `node scripts/check-radio.mjs`. Reviewed local HUD captures, including the S2 caution and radio caption at 320 × 700 and 844 × 390. These use emulated viewports, staged incidents and accelerated race inputs. Physical devices and gamepads remain untested.

R48 closes the playable checkpoint. G1 is next on December 28. No historical data changes or training runs were part of this update.

## R47 — Live sector timing

`node --test scripts/tests/sectors.test.mjs` failed on missing sector state and comparisons. `node scripts/check-signals.mjs` failed on the missing strip and later caught a 390 px clock collision. Fixed the mobile offsets. `node scripts/check-practice.mjs` reproduced a repeated plus sign and passed after the formatting fix. Rebuilt via `python -m altleague.race_room`. Reran `node scripts/check-direct.mjs` against the completed build for three laps and all nine splits. Reviewed the four HUD sizes, practice return and race timing captures. All three Chrome checks passed. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 98.

The three equal sectors are specific to fictional Harbour. Split stamps use interpolated distances and the existing lap finish time. Rival qualifying laps supply actual comparisons, practice keeps completed personal benchmarks for the visit, and race colours use crossing order. Projecting unfinished rivals never updates live timing.

## R46 — Free practice

`node scripts/check-practice.mjs` first failed on the missing practice entry. Rebuilt with `python -m altleague.race_room` and verified the weekend path in Chrome. Renamed the test clock input to avoid the historical lap slider's window property. Staged crossings tested a discarded lap, two completed laps, camera and tyre changes, the best lap, a fresh qualifying start, leaving and skipping practice. Reviewed the 390 px setup capture. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 94.

## R45 — Race weekend and Direct GP

Direct GP lets the player draw P1–P8 or qualify. A draw preserves rival order and uses a staggered grid with tyre badges. It has no player qualifying time or qualifying radio praise. A paused race restarts from the same grid. Race weekend still requires the timed lap. Difficulty, physics, timing and points are unchanged.

The new test in `node --test scripts/tests/grand-prix.test.mjs` failed with zero draws. `node scripts/check-direct.mjs` found the old Quick race label, then the layout checks caught clipped launch and engineer controls at 320 px. After updating the engine, setup and confirmation board, rebuilt with `python -m altleague.race_room`. All 10 Grand Prix tests passed, including both edges of every draw interval. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 94.

Chrome passed `node scripts/check-direct.mjs` with controlled draws, a paused P1 restart, three accelerated laps using automatic test inputs, the timing board and a fresh P8 draw. Reviewed local `data/normalized/direct-setup-*.png` and `direct-grid-*.png` captures. `node scripts/check-routes.mjs` verified identical earned grids through both weekend paths and Direct GP. Screen checks used emulated viewports. No physical device run.

## R44 — Harbour driving plan

Mapped both entry routes against the existing garage, qualifying, race and finish flow. The [driving plan](harbour-racing.md) covers all five former backlog items, the timing colours and flags, and the decision to keep penalties deferred. Cross-checked the R44–R53 sequence against the roadmap. Documentation only.

## R43 — Weekend rehearsal and polish

`node scripts/check-harbour.mjs` failed on a fixed chase-view label. Updated the race canvas description for cockpit, overhead, preparation, podium, garage, timing and interview. The first rehearsal then passed but measured a 50 ms median desktop cockpit frame interval. `node scripts/check-visor.mjs` failed with 3,060 fills on the straight. Grouped distant road sections and checked for missing boards and cars. The rerun passed at 1,039 fills. Repeated the full rehearsal across six route and viewport combinations, including five desktop restarts, with no character renderer draws during driving. The [weekend review](harbour-weekend.md#r43-weekend-review) records hardware, sample sizes, startup, memory, frame times and limitations.

Ran `python -m altleague.race_room`, `python -m unittest` (60 passed) and `node --test scripts/tests/*.test.mjs` (93 passed). Chrome passed the route, preparation, cockpit, overhead, drive and radio checks. Ran `node scripts/check-gp.mjs` with and without `--weekend`, and `node scripts/check-finish.mjs` with and without `--interview`. Reviewed the two recordings from `node scripts/check-weekend.mjs --record`, the cockpit corner, both finish types and the radio mix. The offline checks include simulated WebGL and audio failures. Physical mobile devices and gamepads remain untested. Captures and the generated HTML stay local.

## R40.1 — Incident radio

`node --test scripts/tests/radio.test.mjs` first failed on four missing incident behaviours. Added a rear-contact observation to the existing collision check, six original spoken cues and a short delay for track excursions. All 11 radio tests passed, including real forward and rear collisions and a complete race comparison with radio enabled and disabled. The existing speed response, timing, points and classifications are unchanged. No race rules were added.

Rebuilt with `python -m altleague.race_room` and ran `node scripts/check-radio.mjs` in Chrome. Reviewed the six recorded lines, the encoded join, the on-track mix, and portrait and landscape captions. All six new offsets played without overlap. Urgent messages can cut short a position update. Closely spaced incidents share a cooldown. The [radio notes](harbour-weekend.md#r401-incident-calls) describe the source and playback.

## R42 — Post-race interview

`node --test scripts/tests/interview.test.mjs` first failed because the interview module was missing, then the presenter test failed on the missing pose. `node scripts/check-finish.mjs --interview` failed on the missing interview control. Added five result branches, two responses per question, captioned speech, a presenter and a camera operator. The first screenshots showed a cropped camera and short jacket. Added failing checks for framing, jacket length and the microphone returning from the listening pose. All five interview tests now pass, covering all 64 grid and finish pairs.

Rebuilt the 6,259,180-byte offline file with `python -m altleague.race_room`. Passed 60 Python tests with `python -m unittest` and 89 JavaScript tests with `node --test scripts/tests/*.test.mjs`. Chrome passed `node scripts/check-finish.mjs`, its `--interview` checks, `node scripts/check-radio.mjs` and `node scripts/check-gp.mjs --weekend`. Staged a pole win, P6 to P1, P7 to P2, P3 to P3 and losses of position. Checked all ten spoken follow-ups, sound toggling, reduced motion, replay, Escape, skip, renderer fallback and unchanged timing with one classification per race.

Listened to the source and encoded speech and reviewed the 8.96-second P7-to-P2 export from `node scripts/check-finish.mjs --interview --preview`. The [interview notes](harbour-weekend.md#r42-interview) cover the synthetic voice and local export. Only the game MP3 ships. Player answers are text choices. Mouth motion follows speech level, with approximate lip shapes. Desktop Chrome emulated mobile viewports. Physical phones remain untested.

## R41.1 — Race suit fit on the podium and in the debrief

`node --test scripts/tests/race-suit.test.mjs` failed because the new racewear module was missing. Implemented shaped fabric panels, fitted boots, collars and wraparound visors. Both sleeve transforms meet at the elbow and the renderer blends between them as the hands move. All three geometry checks passed. Reviewed the first renders and refined the hip fit, cuffs, cloth lighting and visor reflections.

Rebuilt with `python -m altleague.race_room`. Passed 60 tests with `python -m unittest` and 84 with `node --test scripts/tests/*.test.mjs`. Ran `node scripts/check-finish.mjs` for P1–P4 and P8 and the same check with `--export` for P1 and P4. Checked the desktop, portrait and landscape renders, decoded 348 frames and inspected eight stages of the trophy lift. The silent MP4 stays local. `node scripts/check-arrival.mjs` also passed with the shared shader. The models use procedural geometry and joint animation. The separate pre-race pit crew is unchanged. Physical phones remain untested.

## R39.1 — Correct the cockpit grip

After correcting a test syntax error, `node --test scripts/tests/preparation.test.mjs` failed on the outboard knuckle placement. Reoriented each finger to bend away from the driver first and then inward behind the handle. Reworked the dorsal padding and joined the thumb silhouette. The five preparation tests passed. Rebuilt Race Room and ran `node scripts/check-cockpit.mjs` and `node scripts/check-preparation.mjs` successfully. Reviewed the strap pull, straight, corner and manual driving shots and refreshed the guide image. Hardware testing remains outstanding.

## R41 — Finish and team reactions

`node --test scripts/tests/ceremony.test.mjs` first failed on the missing module and `node scripts/check-finish.mjs` failed on the missing victory scene. The first visual pass revealed that the raised cup obscured the helmet, the portrait camera cropped the crew and a glove missed the tablet. Added failing checks for clearance, framing and shared grips. Adjusted the lift, camera distance and arm targets. A further portrait check caught the end of the floor behind the buttons, so the quay now extends beyond the camera.

Rebuilt with `python -m altleague.race_room`. The standalone file is 5,463,263 bytes. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 80. Chrome checks passed for the three-lap weekend (`node scripts/check-gp.mjs --weekend`), team radio (`node scripts/check-radio.mjs`) and staged P1, P2, P3, P4 and P8 finishes (`node scripts/check-finish.mjs`). Checked podium order, projected labels, points, one classification per race, the cheer levels, reduced motion, Escape, replay and a simulated render failure. Reviewed desktop, portrait and landscape shots. Physical devices remain untested.

`node scripts/check-finish.mjs --export` wrote a local silent review using FFmpeg 7.1. Decoded all 348 frames and reviewed samples from both scenes. The [finish scene notes](harbour-weekend.md#r41-finish-scenes) describe the visual-only replay and audio behaviour. Generated HTML, captures and the MP4 stay local.

## R40 — Engineer radio

`node --test scripts/tests/radio.test.mjs` initially failed on the missing radio module. `node scripts/check-radio.mjs` failed on the missing headset control. Two additional failing tests caught a repeated grid announcement on race restart and an outdated pass call when a repass coincided with the last lap. Fixed both in the scheduler. The same simulated race with calls on and off gave identical lap times, order and points.

Rebuilt with `python -m altleague.race_room`. All 60 Python and 75 Node tests passed with `python -m unittest` and `node --test scripts/tests/*.test.mjs`. Chrome passed `node scripts/check-radio.mjs`, `check-finish.mjs`, `check-routes.mjs`, `check-cockpit.mjs` and `check-gp.mjs --weekend`. The radio script stages positions and lap crossings, checks the number of simultaneous voices and forces a decoding failure. The weekend run drives qualifying and three laps. Reviewed captions at 1280 × 800, 390 × 844, 320 × 640 and 844 × 390. Physical mobile devices and controllers remain untested.

Listened to all 15 original Rio calls, their filtered MP3 and the recorded browser mix. The grid numbers match, the engine softens under the calls and the crowd is audible under the win. A deliberate repass cuts off the start of “Nice move.” The final-lap and win excerpt is saved locally as `data/normalized/rio-final-lap.wav` and MP3. The standalone HTML is 5,448,820 bytes. Only the finished voice track ships. See [R40 team radio](harbour-weekend.md#r40-team-radio) for source and export details.

## R39 — Driver preparation and camera handoff

`node --test scripts/tests/preparation.test.mjs` first failed on the missing hand module. `node scripts/check-routes.mjs` timed out waiting for preparation. A later route check caught the garage viewport parameter shadowing the tablet renderer. Renamed it and made the check report an unavailable briefing immediately. Visual review caught a hidden little finger and a cropped cuff in portrait. A final failing pose assertion prompted a second pass on the strap so the driver presses it down before letting go.

Rebuilt with `python -m altleague.race_room`. All 60 Python tests and 68 Node tests passed with `python -m unittest` and `node --test scripts/tests/*.test.mjs`. Chrome passed `node scripts/check-routes.mjs`, `node scripts/check-cockpit.mjs` and `node scripts/check-gp.mjs --weekend`, including the earned grid and three laps. The route comparison stages the qualifying finish and simulates a gamepad.

`node scripts/check-preparation.mjs --export` exercised the selected camera, one countdown, escape, blur, retry, reduced motion, manual shifts, steering, pedals, ERS and the helmet audio filter. Reviewed the shots at 1280 × 720, 390 × 844 and 844 × 390 and decoded all 146 frames of the silent review MP4. The browser check measures filter frequency. Physical audio output, phones and controllers remain untested. The standalone file is 4,951,173 bytes. Local captures stay out of Git except for the refreshed cockpit screenshot in the guide.

## R38 — Arrival and working garage

The first `node --test scripts/tests/arrival.test.mjs` and `node scripts/check-arrival.mjs` runs failed on the missing arrival module and scene. Follow-up checks caught the mechanic obscuring the jack, the tablet behind the transport bar and missing sky pixels. Adjusted staging, camera framing and panorama depth. Chrome then reported a shader precision mismatch, fixed by matching the integer precision across stages.

Rebuilt with `python -m altleague.race_room`. After fixes, `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 64. Chrome checks passed for arrival, routes, briefing playback and recording, paddock and `check-gp.mjs --weekend` through three laps. Checked the controls at 1440 × 900, 390 × 844, 844 × 390 and 320 × 640. Physical phones and controllers remain untested.

The 4,937,916-byte standalone game adds 22,262 bytes over R37. In one desktop Chrome recording the 95th percentile arrival callback interval was 16.8 ms with a 150 ms maximum at the scene change. The WebM capture dropped over a second of video near the start. Used `node scripts/check-arrival.mjs --export` and FFmpeg 7.1 for the [fixed-rate review video](harbour-weekend.md#r38-garage-and-setup). Decoded all 420 MP4 frames, checked the picture sequence and listened through the end. The first six seconds are silent. The spoken briefing and captions follow.

## R37 — Weekend flow and quick entry

`node scripts/check-routes.mjs` first failed on the absent Race weekend entry. The initial browser checks then caught a held controller button, a delayed return to setup and a clipped circuit outline. Fixed input release, made the briefing handoff synchronous and widened the map view. Rebuilt with `python -m altleague.race_room`. The route check passed with identical qualifying and race starts and earned grid order for full, skipped and quick entry. It stages the qualifying finish and emulates a gamepad. Reviewed the entry at desktop and phone widths and the portrait handoff.

Both `node scripts/check-gp.mjs` and `node scripts/check-gp.mjs --weekend` passed a full accelerated qualifying lap, grid restart and three-lap race. Chrome checks for Final Straight, cockpit and finish passed. `node scripts/check-weekend.mjs` timed out once on audio resume during concurrent Chrome runs and passed when rerun separately. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 61. Physical phones and controllers remain untested. Arrival and crew work start in R38.

## R36 — Voice, expression and subtitles

The first `node --test scripts/tests/engineer.test.mjs` run failed on missing speech data. Chrome timed out looking for the briefing sound control. Further tests exposed a clickable blocked-audio indicator and a shared lid material that collapsed the lashes during a blink. After fixes, all five engineer tests passed. `python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 61.

Rebuilt with `python -m altleague.race_room`. `node scripts/check-weekend.mjs --record` passed sound preference, pause, seek, resume, mute, replay, exit, blocked playback, reduced motion and transcript fallback. Chrome checks `check-gp.mjs` and `check-cockpit.mjs` passed. Inspected captions and face poses across three viewport sizes. Direct capture of the audio element put sound ahead of the recorded picture. Switched the recording harness to Web Audio output and checked both [review videos](harbour-weekend.md#r36-recording-and-review). The first syllable crossed the detection threshold at 2.11 s on desktop and 2.10 s at simulated phone size. Listened through the final word in both. Physical mobile devices and other browser engines remain untested.

## R35 — Garage performance prototype

First ran `node scripts/check-weekend.mjs --baseline` against R34. The browser check without that flag failed on the missing Meet engineer button. `node --test scripts/tests/engineer.test.mjs` failed on the absent rig, then caught a residual blink at the start. The first portrait capture clipped the gesture. A regression test reproduced the crop at 4.8 s before the framing fix and now passes at six aspect ratios.

Rebuilt with `python -m altleague.race_room`. `node scripts/check-weekend.mjs --record` passed offline playback, seeking, replay, three reopens with stable canvas and handler counts, setup retention, reduced motion and the WebGL 2 fallback. Checked the face, headset tap and pit lane gesture in desktop and simulated phone views. Both WebM captures decoded at their target sizes. See [measurements and sources](harbour-weekend.md#r35-recording-and-measurements). The scene is silent and uses a fixed garage background. Physical phone performance remains untested.

`python -m unittest` passed 60 tests and `node --test scripts/tests/*.test.mjs` passed 59. Chrome checks `check-cockpit.mjs`, `check-gp.mjs` and `check-paddock.mjs` passed, including a complete race. Reviewed setup at 320 and 390 pixels wide.

## R34 — Cinematic race weekend plan

Mapped the proposed scenes to the existing R28–R33 race flow, offline builder, timing, scoring and podium rules. Checked the R35–R43 queue against the acceptance checks in [the weekend plan](harbour-weekend.md). Kept practice and strategy in the deferred backlog. Documentation only. No new characters, audio, runtime dependencies or game behaviour shipped in this task.

## R33 — Overhead camera

Red on the missing bend cue. Rebuilt with python -m altleague.race_room. Chrome check-overhead verified the approach to the first right bend at four viewport sizes and the cockpit handoff. Reviewed data/normalized/overhead-1440.png, overhead-390.png and overhead-844.png. Chrome check-gp, check-cockpit and check-drive passed, including a full assisted race. Python unittest passed 60 tests and node --test scripts/tests/*.test.mjs passed 56. The camera check uses a staged pack to compare layouts.

## R32 — Podium ceremony

The browser first found zero of three podium steps. Rebuilt Race Room and passed check-finish for P1, P2, P3, P4 and P8, including reduced motion and resets. Inspected data/normalized/flag-p1-390.png. The sound gate uses the same placing cut-off. Audio loudness was not assessed.

## R31 — Race classification

Red on the missing classify function and on metres remaining in the finish panel. After rebuilding, all three finish.test.mjs checks and the Chrome check-finish script passed. Covered an overtake after the player finished, a lapped car, all eight scores and immutable recorded results. Inspected data/normalized/flag-p4-390.png. Points apply to this race only.

## R30 — Difficulty and assists

The browser check timed out on the missing difficulty selector before implementation. Rebuilt with python -m altleague.race_room. Chrome checks check-gp and check-cockpit passed, including all three pole targets, camera and assist selection, an Easy qualifying lap, grid restart, three-lap finish and local best. Reviewed data/normalized/cockpit-setup.png and gp-grid320.png. Python unittest passed 60 tests and node --test scripts/tests/*.test.mjs passed 53. Hardware gamepad and human difficulty ratings remain untested.

## R29 — Race balance

Four new checks failed on missing tier selection, AI gears, camera parity and steering help. After unifying handling, all 19 tests in difficulty, grand-prix and cockpit passed. The P6 test now explicitly changes lanes to pass and compares against staying in traffic. Simulated pole times were 62.65, 55.36 and 52.74 seconds. An automated Hard race on mediums with ERS and a passing line won from P4. These probes measure the game, not human difficulty.

## R28 — Qualifying and race

Red on the fixed P6 grid, missing solo session and old Start race button. Tested all eight slots, ties, fresh race state and lap pace in Node. The first browser run exposed a missing session reference on the steering wheel. After the fix and rebuild with python -m altleague.race_room, check-cockpit and check-gp passed in Chrome, including qualifying, a restart from the same grid and a three-lap finish. Checked the phone layout in data/normalized/gp-qualified390.png. Python unittest passed 60 tests and node --test scripts/tests/*.test.mjs passed 49. The seven fictional rivals set deterministic solo benchmarks. Practice remains deferred.

## R27 — GP recap

Red on the absent recap button and later the missing lap scrubber. Rebuilt with python -m altleague.race_room. Chrome checks check-broadcast, check-room, check-fans and check-paddock passed offline. Verified all 24 round menus and podiums, the Las Vegas result, the Spanish withdrawal, jumps to Hamilton's laps 41 and 17 in China, and the story handoff. Reviewed data/normalized/gp-recap390.png and the desktop layout. Python unittest passed 60 tests and node --test scripts/tests/*.test.mjs passed 46. These are local historical timing highlights without video or synchronized telemetry.

## R26 — Paddock

The broadcast check first found zero of 24 round buttons. After rebuilding, check-broadcast and check-paddock passed in offline Chrome. Verified Ferrari's zero GP and 12 sprint points in China, Red Bull's switch in Japan, and the unavailable Stroll feed in Spain. Inspected data/normalized/paddock-feed390.png. Position traces use completed laps, without synchronized car locations.

## R25 — Driver cards

The new check first found zero of five expected form tiles. Rebuilt Race Room and passed node scripts/check-broadcast.mjs for Norris, the Las Vegas DSQ, local pin persistence and Lawson's Red Bull results. Checked layout from 320 to 1440 px, including data/normalized/driver-card390.png. Pin persistence depends on local storage.

## R24 — Roadmap

Checked all five requested driving areas against the deferred list. R25–R27 are the active fan tasks. No changes to driving behavior.

## R23 — Cockpit race

Red on missing driver view, then on the pause guide missing ERS. Built with python -m altleague.race_room. Ran node scripts/check-cockpit.mjs in Chrome covering launch, energy use, shifts, the first braking zone, steering and both phone orientations. Verified a full simulated three-lap drive in Node. Browser regressions check-gp, check-drive, check-fans, check-room and check-paddock passed. Ran python -m unittest and node --test scripts/tests/*.test.mjs with 60 and 46 passes. Replay and all 182 scenario checks matched. Audio quality and physical gamepad input were not assessed.

## R22 — Driver handling

Five new tests failed before implementation. The first pass exposed an upshift lock at high starting speed. After the fix, node --test scripts/tests/*.test.mjs passed 45 tests. A three-lap steering probe completed all laps without a barrier impact. The overhead game keeps its existing assisted controls.

## R21 — Harbour Circuit

Red in Chrome on missing enterGP and later on missing gpGear. Built with python -m altleague.race_room. Ran node scripts/check-gp.mjs through an accelerated three-lap browser race, checking the grid, manual controls, restart, sound toggle, results and return. Reviewed desktop and mobile screenshots. Sound quality was not assessed in headless Chrome. Ran check-drive, check-fans, check-room and check-paddock browser regressions. Passed python -m unittest and node --test scripts/tests/*.test.mjs (60 Python and 40 Node), plus replay, Core build and verify-season.mjs.

## R20 — Circuit race simulation

Red on missing grand-prix.js. Ran node --test scripts/tests/grand-prix.test.mjs. Six checks passed including the three-lap classification, steering, off-track drag, contact, slipstream, tyre grip and a controlled race against full throttle. This simplified simulation uses no historical timing.

## R19 — Repository guide

Checked the Imola P2 example, five title changes and timing coverage against the Race Room payload. Verified local README links, anchors and screenshots. Ran python -m altleague.replay with no mismatches, python -m altleague.demo and node scripts/verify-season.mjs with all 182 choices matching.

## R18 — Garage redesign

The first Chrome check measured the old car at 58.6% of the desktop scene. Added framing thresholds for desktop and mobile, then reproduced and corrected an overlap with the chassis label in expanded front and rear views. Reviewed offline screenshots and checked all five presets, both exits, ten teams and driver passes. The check-fans, check-room and check-drive regressions also passed. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-paddock.mjs.

## R17 — Driver passes

Red on missing Ferrari driver cards. Verified 21 drivers, the Red Bull, Racing Bulls and Alpine swaps, team versus season points, race and profile navigation, and dialog fit from 320 to 1440 px. The check-room, check-fans and check-drive browser regressions passed. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-paddock.mjs.

## R16 — Virtual garages

Red on missing Paddock navigation. Exercised all ten garages, drag, camera presets, turntable and return navigation in offline Chrome at widths from 320 to 1440 px. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-paddock.mjs.

## R15 — Paddock catalogue

Red on missing altleague.paddock. Verified one 2025 chassis and engine per team and nationality and birth date for all 21 drivers. Synthetic tests cover ambiguous entries and unknown drivers. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and load_catalogue(load_2025()).

## R14 — Race atmosphere

Red on missing sound control. A Chrome win attempt exposed a lost lead after a clean pass, reproduced by a failing Node regression. Rechecked holding the lead, off-track losses, start lights, audio control, win celebration and Core handoff. Original check-room and check-fans rehearsals passed. Audio playback quality was not assessed in headless Chrome. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-drive.mjs.

## R13 — Final Straight

Red on missing dash.js and opening canvas. Chrome caught a lost results screen on closing the scenario dialog. Added a narrow-screen camera regression after reviewing screenshots. Verified steering, draft, boost, contact, pause, finish, restart, exit and reduced motion. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-drive.mjs.

## R12 — Circuit replay · Visualize lap crossings and optional estimates with timing limitations visible.

Red on absent #ghosts. Chrome checked playback, two finishes, one missing time and neither time available. The existing node scripts/check-room.mjs replay suite passed as well. All 182 single-edit standings matched Core fields in an independent Node comparison. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-fans.mjs.

## R11 — Daily arcade · Play circuit, podium and driver puzzles with local streaks.

Red on missing #daily. Chrome exercised three distinct puzzles, answer locking, reload persistence and layout. Storage is browser-local. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-fans.mjs.

## R10 — Rivalries, teams and season cards · Compare drivers across 30 sessions and save recaps.

Red on missing #rivals. Verified all 30 sessions, 423 vs 421, local PNG download, McLaren 833 and Red Bull's three contributors at the proper events. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-fans.mjs.

## R9 — Race films and season globe · Explore every venue and play illustrated race chapters.

Red on missing #atlas. Chrome verified 24 choices, globe rendering at five widths and Silverstone chapter to lap 34. The 1° land mask is derived from the public-domain Natural Earth 110m land polygons (v5.1.2). Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-fans.mjs.

## R8 — Timeline Tree and scoring sandbox · Save branches, combine independent edits and rescore the calendar.

Red on missing #tree. Verified two cumulative edits, same-round rejection, McLaren 845, persisted sibling branches and custom scale validation. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-fans.mjs.

## R7 — Championship Heist and Split Reality · Find every title flip and explain countback.

Red on missing #heist. Chrome found all five endings, with duplicate protection, persisted progress and 8–7 countback on equal points. Ran python -m altleague.race_room, python -m unittest, node --test scripts/tests/*.test.mjs and node scripts/check-fans.mjs.

## R6 — predict the past

`node scripts/check-room.mjs` first failed on the absent Play control. Rebuilt with `python -m altleague.race_room`. Chrome verified five distinct races, concealed answers, scoring against the archived positions, streaks, answer locking and replay navigation. The complete replay and five-width layout checks passed. `python -m unittest` passed 58 tests and `node --test scripts/tests/*.test.mjs` passed 29. Scores last for the current page session.

## R5 — branch from historical replay into Core

Red on absent acknowledgement and lap prompt with `python -m unittest tests.test_race_room` and `node scripts/check-room.mjs`. Built via `python -m altleague.race_room`. A Node deep comparison matched all 182 embedded outcomes with Core cases.js. Chrome verified pause at Norris lap 64, the P4 impact on both championships and Ocon, evidence links, case reset and return to China lap 4. A failing height check caught a mobile dialog style leak before the final pass.

## R4 — follow drivers and replay in theatre mode

`node scripts/check-room.mjs` failed on the missing Drivers control, then caught stale race evidence on a driver profile. Rebuilt with `python -m altleague.race_room`. Chrome passed all 21 choices, the Hülkenberg P11 to P3 example, teammate selection, follow across rounds, evidence, theatre and five viewport checks. GP summaries exclude sprints.

## R3 — discover stories and lap activity

`node scripts/check-room.mjs` failed on zero calendar cards. After `python -m altleague.race_room` the Chrome rehearsal passed all laps, five widths, story navigation, peak jumps and the Canadian lead-change count. The activity score is an editorial measure, described in [Race Room](race-room.md).

## R2 — build and rehearse the standalone Race Room

`node scripts/check-room.mjs` initially failed on the absent HTML and `python -m unittest tests.test_race_room` on the missing renderer. Built with `python -m altleague.race_room`. Added regression checks for the circuit overlay, race selector, hover preview and current moment. Chrome passed all 1,444 laps, 26,657 times, five viewport widths (320–1440 px), lap controls, comparison, DSQ and evidence checks with no network requests. Independently compared all millisecond conversions with the source time strings. `python -m unittest` passed 57 tests and `node --test scripts/tests/*.test.mjs` passed 29. Local non-commercial use only. [Setup and limitations](race-room.md).

## R1 — validate the 2025 historical timing archive

`python -m unittest tests.test_race_room` failed on the missing importer, then passed all six cases. Ran `season()` on the pinned sources and counted 24 races, 480 entries, 1,444 laps, 26,657 driver times and 821 stops. Every known classified lap count matched. Spain's withdrawn Stroll has no timing result. See [Race Room](race-room.md) for the scope and data terms.

## F5 — release AltLeague 2025 Core v1.0.0 locally

Red on the missing HTML release identifier. Standardized UTF-8 LF output and verified the release digest in a clean index export. All 79 tests, historical replay, 182 outcomes, Chrome rehearsal, five viewport checks and four performance budgets passed. Local-only release, no hosting or remote publication. Reproduction and digest in docs/2025-core-release.md.

## F4 — document 2025 Core setup, scenario rules and limitations

Checked local documentation links and verified 10 confirmed options in seven sessions with 182 positions against the generated file. The release guide covers attribution, dependencies, edit scope, import limits and excluded cases.

## F3 — measure and enforce 2025 Core performance budgets

Red on missing scripts.benchmark. All 49 Python and 29 Node tests passed. Recorded a baseline, set four p95 budgets and measured again with 20 samples each. All passed. See docs/performance-2025.md for hardware and measurement boundaries.

## F2 — keep tables scrollable and preserve keyboard focus

Red in Chrome at 320 and 390 px on page overflow and horizontal keyboard scrolling. Ambiguous points headers and lost focus after applying a preset also failed. Fixed grid sizing, focus and labels. node scripts/check-layout.mjs passed at 320, 390, 768, 1024 and 1440 px including Tab, Space, Enter, arrow keys and captioned tables. All 76 unit tests passed. Browser checks use optional playwright-core 1.56.1 and installed Chrome.

## F1 — verify full-season edge cases and enforce export bounds

Red on missing exception for invalid export positions. Both encode and decode now validate the same field limits. All 47 Python and 29 Node tests passed. The expanded season check verified 182 exports and scenarios, excluded entries, sprint points, the Doohan substitution, transfer contributions and exact championship order including ties.

## E5 — preview and apply editable multi-race presets

Red on missing season.presets and later the missing Haas template. Passed 47 Python and 28 Node tests. Chrome checked the full season workflow including an edited preset and identical tables after JSON import. All four preset ranks and totals matched an independent run of Python reclassification and aggregation. All 182 single edits also matched.

## E4 — compute full-calendar and participation-adjusted points ceilings

Red on missing altleague.ceilings. All 47 Python and 25 Node tests passed. Full calendar maxima are 648 and 1,122. Per-entry maxima preserve missed starts and DSQs, allow retirements to finish and award teammates distinct positions. The reviewed 2025 fields give Norris 623 and McLaren 1,079.

## E3 — compare season totals, countback and progression across edits

Red on missing season.compare. All 44 Python and 25 Node tests passed. Chrome checked two races, both championships, the 30-session running total and individual and full reset. node scripts/verify-season.mjs confirmed the browser aggregation agrees with Python for every rank and score in all 182 single-edit outcomes.

## E2 — combine independent race edits and validate season files

Season tests failed on missing season.js, then passed with versioned multi-race JSON and duplicate session checks. 44 Python and 23 Node tests passed. Chrome retained both the Dutch P4 and China P10 edits after rejecting a duplicate.

## E1 — browse all 2025 sessions and explain eligibility

Initial Python test failed on missing calendar. Python and Node suites passed after adding calendar data and the full-season browser. Headless Chrome visited all 30 sessions, counted 600 entries and verified Spain WITHDRAWN and Australia DNS.

## D4.1 — Load source assets directly

Reproduced an unstyled index.html in Chrome. The new regression test failed on the missing source links. The source page now references the CSS, scripts and generated case data. The standalone build still embeds everything. Rebuilt both outputs, checked both pages in Chrome and passed 43 Python tests, 21 Node tests and the browser rehearsal.

## D6 — rehearse the offline Dutch GP scenario end to end

The clean export passed 42 Python and 21 Node tests before adding the pinned ZIP. Both generated HTML files matched by SHA-256. node scripts/rehearse.mjs passed in both locations using Chrome. The browser check reads the export Blob in memory and does not operate a native file picker. See docs/demo.md for assumptions and the walkthrough.

## D5 — export and restore versioned local scenario files

Red on missing scenario-files.js. 42 Python and 21 Node tests passed. Headless Chrome captured the exported Blob, reset, switched drivers, restored the P4 result from a File and rejected malformed JSON without replacing the valid result. Payloads include schema, engine, rules and snapshot IDs. The UI never trusts external point totals.

## D4 — build a standalone interactive scenario demo

Red on missing demo module. All 42 Python and 19 Node tests passed. python -m altleague.demo built a local HTML file with ten reviewed choices and precomputed position outcomes. Headless Chrome verified validation, P4 totals, Ocon cutoff, three tables, reset and driver switching. No hosted service required.

## D3 — compare race points and both championship tables

Red on missing altleague.impact. Corrected the synthetic P2 tie expectation because a classified P18 breaks it. 40 Python and 19 Node tests passed. The complete Dutch P4 replay gave Norris 435 and McLaren 845. All three hand-worked delta sets passed.

## D2 — reclassify one Grand Prix without changing history

Red on missing altleague.reclassify. All 38 Python and 19 Node tests passed, including both Dutch placements and China P10. An assumed finish has no inferred lap count. Original laps are retained in history.

## D1 — validate explicit retirement assumptions

Red on missing altleague.scenario. 36 Python and 19 Node tests passed. Covered eligibility, acknowledgement, duplicate entries, session identity and position limits. Ambiguous evidence remains excluded.

## C4 — reconcile 2025 replay with session and championship evidence

Red on missing altleague.replay. Then 32 Python and 19 Node tests passed, including deliberate source, reference, cumulative and ranking mismatches. python -m altleague.replay exited 0. Repeated the full replay and compared it with the saved report. Matched 600 source scores, 599 published scores, 731 F1DB round totals and both final tables. Each championship totals 2,640 points.

## C3 — rank championships by GP countback and expose unresolved ties

Red on missing altleague.ordering. Then 28 Python and 19 Node tests passed. Verified all four frozen tie witnesses, places beyond P10 and a sprint-only tie for both titles. All 21 imported drivers resolved by points and GP finishes.

## C2 — aggregate points by driver and event constructor

Red on missing altleague.championship. All 25 Python and 19 Node tests passed. The full import yielded Tsunoda 3 Racing Bulls and 30 Red Bull points, Lawson 0 Red Bull and 38 Racing Bulls. Tests use false source points and a recorded penalty to guard against reapplication.

## C1 — score 2025 race and sprint classifications

Red on missing altleague.scoring. Then 22 Python and 19 Node tests passed. A separate check found zero differences from source points. The 2025 replay covers the observed full-point sessions only. No bonus or additional penalty is applied.

## B5 — Small offline fixtures

The focused import test failed on missing f1db-races.csv after switching to file fixtures. Added a fictional four-result weekend and documented attribution. Confirmed git check-ignore covers raw and normalized data and git ls-files data is empty. A clean index export without a data directory passed all 18 Python and 19 Node tests. The full-season import remains a separate local check.

## B4.2 — Join and validate the pinned archive

Red on missing altleague.import_2025, then six synthetic archive tests passed. Covered CSV quoting, broken fields, ZIP digest, catalog and session joins, duplicate identities, position gaps, review consistency and inventory. python -m altleague.import_2025 loaded 480 GP entries and 120 sprint entries, matched 73 reviews and applied six corrections. A separate comparison against session-oracles matched all 599 published positions, teams, available lap counts and source points, plus the one withdrawal. No championship calculation performed.

## B4.1 — Normalize one 2025 result

The initial unittest run failed on missing altleague.f1db. After implementing normalization, all 12 Python and 19 Node tests passed. Covered source preservation, classified retirements, sprint cutoff, invalid fields and guarded A2 exceptions. B4 remains open for joins, complete inventory and the import report.

## B3 — Domain records

Red on missing altleague.domain, then six Python tests passed including the setup check. A follow-up test exposed an accepted unknown status. After validating status and non-starter laps, python -m unittest passed 7/7 and node --test scripts/tests/*.test.mjs passed 19/19. Records preserve numeric retirements, separate evidence from assumptions and bind constructors to event entries. Input parsing belongs to B4 and scenario eligibility to D1.

## B2 — Reproducible setup

Red with ModuleNotFoundError on altleague under unittest discovery. Created the local package and verified one passing import test. Exported the staged tree with git checkout-index to an empty ignored directory without raw data. The documented uv offline command passed there, as did all 19 Node tests. GitHub Actions is configured but has not run remotely.

## B1 — Toolchain decision

Confirmed Node 22.18.0, npm 10.9.3 and uv 0.13.0. The python alias failed. Ran managed CPython 3.14.7 directly and imported csv and unittest. All 19 Node tests passed. Pinned interpreter versions for dependency-free Core development.

## A6 — Independent acceptance fixtures

Two evidence tests failed on the missing 2025-acceptance.json file. All 19 tests passed after adding the hand-worked cases. Checked three field orders, all four tied driver pairs, driver and constructor deltas, China sprint cutoff and both transfer totals against published results. The examples specify future engine behavior. They do not constitute an independent replay.

## A4 — Retirement decisions

Three new evidence tests failed on the missing overlay, then all 17 tests passed after recording the decisions. Matched every session count against the coverage CSV. The 73 entries comprise 10 confirmed mechanical, 42 non-mechanical, eight ambiguous and 13 unsupported decisions. Recorded incidents generally rely on the pinned F1DB reason. Technical confirmation requires separate evidence. No scenario or training data was generated.

## A1 — Rules ledger

Checked FIA archive dates and Sporting Regulations Issues 4 and 5, including distance adjustments, sanctions, ties and classification. A one-off Node check compared full points and numeric/NC threshold eligibility across 599 published rows with zero mismatches. No reduced awards appeared. Production replay and boundary tests remain separate.

## A5 — Pinned evidence snapshot

Verified the manifest against the local ZIP size, both SHA-256 hashes and adapter Git revision. Re-extracted the pinned archive into an ignored directory and compared CSV hashes. After Windows blocked direct script execution, a process-only PowerShell override ran the audit against that copy. Both generated files matched the originals byte for byte. The offline comparison exited 0 and all 14 tests passed. No live redownload was tested. The retrieval date uses local file creation metadata.

## A3 — Session coverage matrix

Checked all 30 unique raceId/session keys against the pinned calendar, result counts, unique drivers, A2 reports and A4 queue using Import-Csv and ConvertFrom-Json. Re-read the saved CSV and summed 600 source rows, 599 published rows, six unavailable lap counts and 73 exceptions. Date-based profiles cover six Issue 4 sessions and 24 Issue 5 sessions. A1 applicability and A4 decisions remain open.

## A2.6 — Protect the reviewed session report

Red with node --test scripts/tests/reviewed-report.test.mjs on missing reviewed-report.mjs, then 13 tests passed. Added a missing-session regression that failed with Missing expected exception. After checking the raw session keys, node --test scripts/tests/*.test.mjs passed 14/14 and node scripts/reconcile-2025.mjs exited 0. The six differences remain visible. This checks published classifications only. Production replay remains pending.

## A2.5 — Full 2025 published results

Compared 599 published entries against 600 pinned rows via node scripts/reconcile-2025.mjs. The raw comparison returned 1 for six reviewed differences documented in the audit README. No points differed. Matched all 30 coverage keys uniquely, with 24 exact sessions and six flagged. Six DSQ lap counts remain unavailable. No timing or cause validation claimed.

## A2.4 — Reproducible offline comparison

Red on missing session-audit.mjs, then 10/10 passed with node --test scripts/tests/*.test.mjs. From the repository root on Windows with Node 22 and PowerShell, node scripts/reconcile-2025.mjs read the pinned CSVs directly and reported zero differences for the four reference sessions. Output goes to stdout and differences set a failing exit status.

## A2.3 — China sprint and Japanese GP

Compared 40 more entries against the linked official results using Import-Csv and reconcileResults. All matched, including cars 22 and 30 on either side of the team swap. Sprint scoring positions end at P8. Four sessions checked so far.

## A2.2: China and Netherlands full-field core comparison (2026-12-22)

- Added independent session expectations and comparison report; coverage now distinguishes the two matched sessions from the 28 pending sessions.
- Validation: all 40 entrants matched on car, position/status, constructor, points and available lap counts using the tested A2.1 helper. Three unpublished China DSQ lap counts were explicitly excluded. Report has zero differences.
- Source mappings and audit-only blank-points policy are documented in the data-audit README. Times/gaps/causes/penalty history were not checked. A2 remains open.
- This task adds evidence, not new production behavior. A2.1's seven tests were rerun before commit.

## A2.1: offline classification comparison utility (2026-12-22)

- Added a dependency-free audit helper using installed Node v22.18.0; this does not select the product stack.
- Red: `node --test scripts/tests/reconcile-results.test.mjs` failed with ERR_MODULE_NOT_FOUND before implementation.
- Green: the same command passed all seven tests after implementation. Cases cover mismatches, missing/unexpected entries, duplicate keys, classified retirement versus NC/DSQ, unknown official laps and invalid rows.
- Comparison is keyed by car number within one session. It compares normalized position, team, points and published laps; null official laps are explicitly outside comparison scope. No scoring or causal inference is performed.

## A3.1: complete session coverage inventory

- Created `data-audit/2025-session-coverage.csv` from the pinned source, one row per GP/sprint session with counts and explicit pending review states.
- Validation: PowerShell assertions passed for 30 sessions and 20 unique driver IDs per session. Raw result availability is not labelled official verification; telemetry is not acquired.
- Parent A3 remains open for reviewed rules profiles, retirement evidence and completed official reconciliation. Evidence-only snapshot; no production TDD cycle claimed.

## A1.2: regulation edition inventory

- Checked FIA archive entries for 2025 Issues 1–5; inspected Issue 4 scoring/countback/classification provisions against the existing Issue 5 ledger.
- Recorded the amendment-text extraction caveat and independent official confirmation of fastest-lap bonus removal.
- Validation: source review with exact URLs in official-evidence.md; no production code. A1 remains open for event applicability, sanctions and distance adjustments.

## A6.1: official standings and transfer expectations

- Added manually transcribed official driver/constructor points and ordering in `data-audit/2025-official-oracles.json` with source URLs.
- Independently checked the China sprint: Tsunoda P6, Racing Bulls, three points.
- Validation: PowerShell JSON parse and row-by-row comparison with the pinned F1DB standings: 21/21 drivers and 10/10 constructors matched; sprint example matched. No scoring engine used or claimed.
- Parent A6 remains open: remaining scenario fixtures and full tie-break explanations still need verification. This is evidence work, not a production TDD cycle.

## Workflow: task-sized commits

- Change: record one local commit per completed task or explicitly scoped subtask, with green tests for production changes.
- Validation: reviewed against the user's instruction; documentation-only, TDD not applicable.

## A1.1: initial official evidence pass

- Scope: record Issue 5 scoring/classification references and initial Dutch/China corroboration in `data-audit/official-evidence.md`.
- Evidence checked: FIA Issue 5 Articles 6.4–6.6, 7.2, 61.2/62.2; FIA China final classification document 89; Formula 1 Dutch result and race report.
- Findings: corrected shortened-race P4/P7 points; confirmed rounded-down classification threshold and Norris's 64-lap P18; confirmed China DSQs.
- Validation: source review completed in the preceding work session. Documentation-only; no production tests or red/green cycle claimed.
- Parent status: A1/A2/A6 remain open. Whole-season amendment applicability and full session reconciliation are not complete.
