# Harbour Circuit · A race weekend with a crew

**Harbour Circuit weekend · R43 reviewed.** In [Race Room](race-room.md#harbour-circuit), choose **Race weekend** to follow the car into the garage or **Quick race** to go directly to setup. Both routes offer an interview after the race. The [2025 roadmap](2025-roadmap.md#cinematic-race-weekend) tracks completion.

Build one playable evening with one fictional team at Harbour Circuit. The player meets their engineer, drives the existing qualifying lap and three-lap race, then talks about what actually happened. Keep **Quick race** available for players who want to drive immediately.

## What the player sees

| Moment | Picture and sound | Player action |
| --- | --- | --- |
| Arrival | Floodlights come on over the harbour. A camera move follows the lime car into the bay. A mechanic rolls a front wheel past the lens. | Enter the garage or skip to setup. |
| Briefing | The engineer looks up from a timing screen, turns to the driver and speaks over the low sound of tools. | Choose tyres, difficulty, steering help, gearbox and view. |
| Preparation | A mechanic clears the front jack. The driver tightens a glove, clicks the visor shut and settles behind the wheel. The sound narrows inside the helmet. | Confirm readiness. The selected camera takes over before the lights. |
| Qualifying | The existing solo lap determines the grid. The engineer reacts to the actual slot. | Retry qualifying or start the race. |
| Race | Short radio calls leave room for the motor, braking cues and the player. | Race seven rivals. Pause and restart as today. |
| Flag | The team reacts to the result. P1 gets the biggest ceremony, P2–P3 get the podium, and P4–P8 get a quiet debrief. | Inspect the timing sheet, projected gaps and race points. |
| Interview | A presenter asks about the drive. The player chooses an answer and the presenter responds. | Leave, replay or start another weekend. |

## First scene to judge

**R35–R36 deliver one finished exchange.** Start with the hardest shot, a speaking face at arm's length. Use the same original engineer, garage lighting and voice in the weekend. A proposed eight-second take follows.

| Time | Direction |
| --- | --- |
| 0–2 s | A cool overhead strip reflects in the visor on the bench. The engineer lowers a tablet and makes eye contact. |
| 2–6 s | “Radio check. One clean lap. Give yourself room into turn one.” The engineer taps the earpiece, pauses and gestures down the pit lane. |
| 6–8 s | The engineer listens for a reply. The car comes into focus. **Ready** and **Replay briefing** are available. |

Aim for grounded, stylised 3D. Give the face a readable silhouette, a warm work light and a cool rim from the open garage. Use a rigged head and hands, eye focus, blinks and facial poses timed to the recording. The mouth rests during pauses. Check the shot at normal speed, muted with captions and on a phone. If it looks like a still portrait with a moving mouth, revise the performance before adding characters.

## Build order and acceptance checks

### Milestone 1 · A speaking engineer

**R35 — Garage performance prototype.** Build a local preview of the first shot with one original rigged engineer, a headset, a tablet, a lit bay and the team car. Block the camera, gaze shift and hand movement. Compare the preview against the current Race Room build for size, startup and frame time. Start with a small locally bundled renderer and an exported rigged model. Check whether the existing build can embed the assets before choosing dependencies.

**Done when** the preview opens offline, plays and resets the motion without accumulating canvases or event handlers, and a desktop and phone recording show the face, eyes and gesture clearly. Record asset sources, tool versions, measured costs and the rendering choice. A static mock-up does not pass this check.

#### R35 recording and measurements

Run `python -m altleague.race_room` and open `data/normalized/race-room.html`. Choose **Discover → Race weekend**. Check the glance up at 1.9 s, headset tap at 3.2 s and open hand at 5.1 s. The final focus shift brings the car into view.

Rio Vega is an original AltLeague character. On first open, `altleague/room/engineer.js` builds the rig and exports indexed triangles in each joint's local coordinates directly to the WebGL 2 renderer in `briefing.js`. This keeps the model editable in source and avoids a separate model loader. The renderer lights the moving figure against a fixed background composed once from the existing `pit-bay.png` and a lime concept car drawn by `showcar.js`. The garage cannot be explored. No extra package, remote asset or downloaded character is required.

| Local desktop measurement | R34 baseline | R35 |
| --- | ---: | ---: |
| Standalone HTML size | 4,779,899 bytes | 4,805,929 bytes |
| Median page load, three navigations | 292.2 ms | 245.4 ms |
| Discover frame interval, median / 95th percentile | 16.7 / 16.9 ms | 16.7 / 16.9 ms |
| First preview click to visible canvas in playing state | — | 605 ms |
| Playing frame interval, median / 95th percentile | — | 16.7 / 16.8 ms |

Measured at 1440 × 900 in headless Chrome 159.0.8154.113 on Windows with Intel Iris Xe, Python 3.14.7, Node 22.18.0 and Playwright Core 1.56.1. Frame intervals use two seconds of animation callbacks. GPU work can continue after a callback. The page load samples include cache and startup variation, so the lower median alone cannot establish a speedup.

The R35 check at `bd231ec` saved silent canvas captures at 30 fps in VP8 WebM, `engineer-1280.webm` (1280 × 720) and `engineer-390.webm` (390 × 844). The phone size is a simulated viewport. To reproduce the baseline, run `node scripts/check-weekend.mjs --baseline` against HTML built from `b2bf283` before rebuilding the preview. Keep these outputs local.

**R36 — Voice, expression and subtitles.** Record or generate an original performance for the line above. Store the clip, transcript, speaker, mouth poses and cue times together. Drive lip movement, blinks and captions from the same playback clock. Use the existing sound preference and let players replay or skip.

**Done when** the actor visibly speaks the line in sync, including pauses. Pause, resume, mute, replay and skip leave no stale caption or audio. With audio blocked, the line remains readable and the scene can finish. Save a short capture with sound for human review.

#### R36 recording and review

Rio's performance uses an original script and a synthetic voice from Sound's VoiceCaster catalog. For future Rio lines reuse `voice_vc_e73ffe29789c_b7d3cf6038ae478e9d3b73c3bb04b40f`. FFmpeg 7.1 converted the 4.8 s recording to mono at 48 kHz, raised the level by 16.5 dB and faded the quiet edges. The eight-second track includes a 1.8 s lead-in and silence after the last word. Only the finished `altleague/room/rio-briefing.mp3` ships with the game.

The builder embeds the clip in `engineer.briefing` beside the speaker, transcript and hand-timed mouth poses. The audio position drives the face, gesture and captions even when muted. A blocked or stalled player continues silently from the last frame. Try pausing at 2.16 s on “Radio”, 3.77 s on “lap” and 5.02 s on “room”. At 5.23 s the lips meet and stay closed through the pause before “into turn one”.

After rebuilding, run `node scripts/check-weekend.mjs --record`. Open `data/normalized/briefing-1280.webm` or `briefing-390.webm` to review the WebGL picture with sound. The captures use VP8 and Opus at desktop and simulated phone sizes. The HTML captions and controls appear in the live scene and the accompanying PNG screenshots. The script also saves `weekend-preview.json` with timing samples. The standalone build measured 4,910,165 bytes, up 104,236 bytes from R35.

### Milestone 2 · Garage to lights out

**R37 — Weekend flow and quick entry.** Add an optional **Race weekend** route alongside the existing direct game entry. Connect scenes to the race controller. Keep one source of truth for setup and earned grid position. Use a simple scene transition test before adding further art.

**Done when** a full and a skipped route reach the same starting state for identical choices. A scene cannot start the clock, carry a held key into a launch, change the grid or award points. Exiting and reopening starts cleanly.

#### R37 route checks

The race controller owns one session. The briefing can return to that session's setup or exit the weekend. Finishing the clip waits for **Continue to setup**. Skipping and replaying leave qualifying untouched. Both routes require an explicit start for qualifying and another for the race. A retry stays in the current route.

Run `node scripts/check-routes.mjs` to compare the first qualifying and race physics steps, held inputs and grid order across the full, skipped and quick routes. This check places the car near the qualifying line to get identical times. Run `node scripts/check-gp.mjs --weekend` for a complete qualifying lap, grid restart and three-lap race after the briefing. Omit the flag to drive from quick entry. The browser drives against the target speed on an accelerated clock.

**R38 — Arrival and working garage.** Add the short harbour establishing shot, mechanic, wheel and jack movement. Stage the R36 briefing with the player's actual setup visible on the tablet. Let the player change settings before committing.

**Done when** the chosen tyre matches the car and setup screen, the engineer's cues remain accurate after a change, and captions and controls remain reachable in portrait and landscape. Skip goes directly to setup.

#### R38 garage and setup

The opening six seconds use an original WebGL scene in `altleague/room/arrival.js`. The camera follows the concept car from `showcar.js` along the quay. The wheels rotate with distance and the jack raises the front around the rear axle after the car stops. Two helmeted mechanics tend the spare and jack. The skyline, water reflections and boats are a procedurally drawn panorama. The camera follows a fixed route. The arrival is silent and cuts to the existing voiced close-up, which still uses a fixed garage background.

The setup menu pauses either shot. Both menus use the controller in `race-day.js`. Changing a difficulty sets its assist preset, which can then be overridden. The selected compound drives the sidewalls on the car, the spare, the setup badge and Rio's tablet. The tablet also shows difficulty, assist, transmission and view. Rio's spoken advice applies to every setup. **Meet Rio** jumps to the briefing, **Skip to setup** bypasses both scenes and reduced motion starts paused at the jack. The race clock stays stopped until qualifying.

Run `node --test scripts/tests/arrival.test.mjs` for the motion and tablet checks. Rebuild Race Room and run `node scripts/check-arrival.mjs` for the UI and camera checks. The game uses no new packages or external assets. Both review options capture the WebGL picture and Rio's voice. The menu, captions and transport controls are HTML and appear in the local `arrival-*.png` screenshots.

- For the review video, add `--export` with FFmpeg on PATH or set `FFMPEG_PATH` to its executable. This samples 420 frames from the game at 30 fps, adds the bundled recording at six seconds and writes `data/normalized/harbour-arrival.mp4` at 1280 × 720.
- For real-time diagnostics, add `--record` to measure animation callback intervals and audio onset and save `data/normalized/arrival.webm`. Chrome's recorder can drop frames independently of the animation callbacks.

**R39 — Driver preparation and camera handoff.** Animate the driver's gloves, helmet and visor, the crew clearing the car and the transition into the selected view. Use a short cut for reduced motion.

**Done when** **Ready** leads to exactly one qualifying countdown. Overhead stays overhead, cockpit stays cockpit. Qualifying retries bypass the long introduction. Verify steering, pedals, shifts and ERS after handoff. This is the first playable garage-to-track demo.

#### R39 driver preparation

**Ready · Qualifying** starts a 4.85-second sequence on the first weekend launch. The mechanic lowers the nose and pulls the jack clear in the existing WebGL garage. The shot cuts to the driver's view of the cuff, visor and wheel. The helmet is seen from inside through the moving lining and lens. With sound enabled, the engine and crowd soften as the latch clicks. The selected gameplay camera takes over for the countdown. Escape or focus loss cancels preparation and preserves the setup. **Skip to lights**, reduced motion, retries, Quick race and an unavailable garage renderer bypass the remaining sequence.

The original gloves in `altleague/room/driver-hands.js` use three connected segments per finger. The renderer projects the joint positions onto the cockpit canvas, hides the tips behind the grip and draws seams, padding and cloth procedurally. The wrists follow the yoke while the forearms aim back toward fixed elbows. Brake load, paddle pulls and right-thumb deployment come from existing car state. The close-up in `preparation.js` uses a separate pinch gesture for the right hand. These are stylized, hand-authored poses with no motion-capture data or external assets.

Run `node --test scripts/tests/preparation.test.mjs` for the finger and shot timing checks. Rebuild Race Room before running `node scripts/check-preparation.mjs`. Add `--export` with FFmpeg on PATH or set `FFMPEG_PATH` to save a silent, fixed-rate canvas review at `data/normalized/harbour-preparation.mp4` (1280 × 720, 30 fps). For live timing and overhead entry run `node scripts/check-routes.mjs`.

### Milestone 3 · A team that follows the race

**R40 — Engineer radio.** Use recorded lines for the actual qualifying slot, race start, selected position changes, final lap and finish. Queue by priority, cancel stale calls, leave space between messages and briefly lower other sounds during speech. Caption each call. Keep radio optional.

**Done when** a scripted race with a pass, immediate repass, pause and restart produces no overlapping or outdated calls. No radio after exit. The same driving inputs produce the same lap times and points with radio on or off.

#### R40 team radio

The headset in setup and on track controls calls and captions independently of engine sound. The result sheet keeps Rio’s last line for reading. A race restart keeps the grid without repeating the qualifying announcement. **Sound** mutes all audio and leaves captions available.

`radio.js` reads the controller’s phase, position and lap. It waits 1.05 seconds for a place to settle and drops an unspoken position report after four seconds. A reversal cancels an inaccurate call. The last lap takes the pending slot ahead of position reports. The finish replaces any active message with the classified result. During racing, a 1.15-second gap separates transmissions. Speech runs on wall time and never advances the car.

The 21 original lines use the same synthetic Rio voice as R36. Sound recorded a 45-second take and an 18-second incident take with three seconds per line. FFmpeg 7.1 filtered the voice at 230 Hz and 4.9 kHz, compressed the dynamics and applied 18 dB of gain with a limiter. The offline builder embeds only the mono 32 kHz MP3 in `altleague/room/rio-radio.mp3`. The matching transcript and playback offsets live in `radio.js`. Web Audio decodes once when sound is enabled. Unavailable audio leaves the current caption in place and never starts a delayed call.

#### R40.1 incident calls

Rio distinguishes contact with a car ahead from a hit from behind. In both qualifying and the race, a wall strike gets an immediate call while a trip beyond the edge needs 0.35 seconds to register. The edge and the wall share one call per excursion. Repeated wall hits and off-track trips have alternate lines. An incident can interrupt routine chatter and clears pending position reports. A 3.87-second cooldown prevents a pile-up of incident calls. The finish always takes priority. These observations have no effect on lap validity, elapsed time, points or the car’s existing response to contact.

Run `node --test scripts/tests/radio.test.mjs` for scheduling and race equivalence. After rebuilding, `node scripts/check-radio.mjs` stages race events in Chrome and records the actual output to `data/normalized/radio-mix.webm`. The deliberate repass interrupts a spoken call. `node scripts/check-finish.mjs` checks the result captions for wins, other podiums and lower finishes.

**R41 — Finish and team reactions.** Use the R31 classification and R32 celebration rules. Stage the top three with animated drivers, team reactions and a trophy lift for the winner. For P4–P8, cut to a calm garage reaction and the results. Keep the timing board one action away.

**Done when** P1, P2, P3, P4 and P8 checks confirm the correct driver order, points, estimated labels and reaction. P4–P8 have no confetti, trophy or victory sound. Skipping or replaying the ceremony cannot recalculate the result.

#### R41 finish scenes

Both routes call `grandPrix.classify` once at the flag. The frozen rows, earned grid spot and tyre compound feed the timing board and the scene in `ceremony.js`. Podium labels follow the physical steps from left to right, P2, P1 and P3. An estimated rival keeps the **Est.** label. The player's own finish time and points stay visible during the shot. **Timing board** or Escape switches to the results immediately. **Replay finish** resets the visual clock only. Rio's caption remains on the sheet.

The original WebGL geometry uses the same harbour, lighting and context as the garage. Both arms follow the cup handles using fixed upper-arm and forearm lengths. On the quiet return, the driver and mechanic hold opposite ends of the tablet. There is no new audio. The existing R32 crowd cue and R40 voice play once on the initial result. Reduced motion selects a still without falling confetti. A rendering failure goes straight to the timing board.

Run `node --test scripts/tests/ceremony.test.mjs` for pose and result checks. Rebuild Race Room, then use `node scripts/check-finish.mjs` to stage the finishes, replay, check audio triggers and force the renderer fallback. With FFmpeg on PATH or `FFMPEG_PATH` set, add `--export` to sample a win and a P4 return at 1280 × 720, 30 fps. The silent canvas review is saved as `data/normalized/harbour-finish.mp4`. Screenshots include the HTML controls and captions.

**R42 — Interview.** Add one original speaking presenter, a camera operator and a player response. Choose a question from the frozen grid and finish positions. Offer two or three short answers, each with a matching spoken follow-up. Keep choices local to this interview.

**Done when** a P7-to-P2 recovery, a pole-to-win and a loss of positions receive different, factually correct questions. Avoid guessing the cause of a result. Every answer and skip route reaches replay or exit without changing the classification.

#### R42 interview

Choose **Interview** from the film or the timing board. Kai Mercer asks one of five questions. Winning takes priority, with different questions for pole and a win from further back. All other finishes compare grid and finishing positions. The two answer buttons let the player supply the interpretation. The grid, placing and points come from the frozen race result. No answer is saved.

Kai and the camera operator are original WebGL characters built with the face and lighting tools used for Rio. The microphone moves toward the player at the end of the question. Reduced motion holds the shot still. Captions and answers work without WebGL or audio.

Sound recorded 15 original lines using synthetic VoiceCaster voice `voice_vc_e73ffe29789c_df85f29a33a14d8ab46a09eb0709a79c`. FFmpeg 7.1 applied an 80 Hz high-pass filter, 9 dB of gain and a 0.87 peak limiter. The builder embeds the mono 32 kHz MP3 from `altleague/room/kai-interview.mp3`. Each line has a four-second slot. The mouth keys in `interview.js` follow the level of the dry recording at 25 samples per second. Web Audio decodes the track on demand and plays only the selected segment.

Run `node --test scripts/tests/interview.test.mjs` and rebuild Race Room. Use `node scripts/check-finish.mjs --interview` to check the choices, playback, skips, fallback and classification in Chrome. With FFmpeg on PATH or `FFMPEG_PATH` set, append `--preview` to export the P7-to-P2 exchange to `data/normalized/harbour-interview.mp4` at 1152 × 648 and 25 fps. The preview uses a fixed response time. In the game players have unlimited time to choose.

### Milestone 4 · Full weekend review

**R43 — Rehearse and polish.** Run the entire weekend and quick route offline. Review shot transitions, lip sync, speech clarity, frame pacing, loading, memory after repeated restarts and the fallback for unsupported 3D or missing media. Compare against R35 on the same hardware. Keep driving responsive by stopping scene rendering during laps.

**Done when** both routes pass desktop, portrait and landscape checks with keyboard and touch, captions, mute, reduced motion, focus loss and recovery. Capture one podium and one quiet finish. Record actual measurements, any untested hardware and remaining issues. Update the [Race Room guide](race-room.md#harbour-circuit) and README with the verified experience.

#### R43 weekend review

The offline build passed both routes through qualifying, three laps, the finish, the interview and the timing board. Desktop used keyboard controls and the phone layouts used emulated touch. The full route used cockpit view and sound. Quick race used overhead view and mute. The portrait runs requested reduced motion. Focus loss paused the car and resume continued the same session. No draws from the shared garage and character renderer occurred during driving.

The accessibility check caught the canvas announcing a chase view everywhere. Its label now follows the active camera and post-race scene. A second check counted 3,060 canvas fills per frame on the starting straight. The road now keeps two-metre sections close to the car and combines distant sections while retaining the braking boards, start line and gantry. The isolated test measured 1,039 fills and checked the same rival at 110 distances. The simulation still runs at 60 steps per second.

| Local desktop check | R35 | R43 |
| --- | ---: | ---: |
| Standalone file, bytes | 4,805,929 | 6,487,751 |
| Median of three page loads, ms | 245.4 | 318.5 |
| First preview click to playing canvas, ms | 605 | 1,116 |
| Discover frame interval, median / p95 in ms | 16.7 / 16.9 | 16.7 / 16.9 |
| Briefing frame interval, median / p95 in ms | 16.7 / 16.8 | 16.7 / 16.8 |

The [R35 setup](#r35-recording-and-measurements) and this check used the same Windows laptop with Intel Iris Xe and headless Chrome 159.0.8154.113. The frame figures measure animation callbacks. Startup includes local cache and browser variance. The larger file includes two character voices and the expanded game.

| Qualifying frame interval, median / p95 in ms | Cockpit before | Cockpit after | Overhead after |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 50.0 / 66.8 | 33.4 / 50.3 | 16.7 / 17.3 |
| 390 × 844 | 33.5 / 50.0 | 33.4 / 50.0 | 16.7 / 16.8 |
| 844 × 390 | 50.1 / 83.4 | 33.3 / 50.2 | 16.7 / 16.9 |

Each sample covers 31 consecutive intervals after resuming qualifying at normal speed. The harness then batches physics steps to finish the race sooner. These are short samples on the starting straight. Physical phones, gamepad hardware and sustained frame rates across a full lap remain unverified.

Across five desktop restarts, the JavaScript heap after garbage collection rose from 24,411,952 to 24,573,540 bytes. The DOM count rose from 5,137 to 5,139 nodes on the first restart and then held steady. All six readings showed 290 listeners and seven canvases. The small heap increase warrants a longer run before drawing conclusions about memory growth. The cockpit still took about twice as long between frames as overhead in this check. An isolated cockpit run varied between 16.7 and 33.4 ms median.

Run `node scripts/check-weekend.mjs --record` for the briefing, fallback and load checks. Run `node scripts/check-visor.mjs` for the straight and `node scripts/check-harbour.mjs` for the six route checks. The latter writes `data/normalized/harbour-review.json` and captures each result locally, including `review-1440-victory.png` and `review-1440-garage.png`.

The first briefing syllable arrived at 2.102 seconds in the desktop recording and 2.100 seconds in portrait. The voice remained clear in both. The briefing uses hand-timed mouth poses and the interview uses approximate sound-level animation. Denied playback retained captions. When WebGL was unavailable the briefing transcript still allowed entry, and the timing board and interview choices remained accessible without their 3D scenes.

## Implementation and evidence

- Keep the historical 2025 archive, championship calculations and fictional weekend separate. Preserve the current handling, difficulty, scoring and three-lap format throughout this work.
- Use original characters, performances and team graphics. Track asset authorship, permissions, source files and export settings. Keep voice clips local at runtime. No impersonations, broadcast rips or external services during play.
- Keep scene rendering and media timing separate from `altleague/room/grand-prix.js`. Integrate through `race-day.js`, `trackside.js` and the existing `altleague/race_room.py` build. Preserve the standalone offline entry. On a rendering or media failure, offer the captioned briefing and direct drive route.
- Follow the [task commit rules](2025-roadmap.md#task-commits). For each behaviour, run the failing example first, implement, then rerun and refactor. For visual or audio assets, add shot and listening checks alongside automated tests. Record results in [the task log](task-log.md), tick the roadmap only after acceptance, and make one focused local commit per task. Keep generated HTML and local captures out of Git.
- Suggested new checks are `scripts/tests/weekend.test.mjs` for transitions and cue selection, and `scripts/check-weekend.mjs` for offline playback, controls and recovery. Rebuild with `python -m altleague.race_room`. Reuse the existing cockpit, overhead, GP, finish and drive browser checks. Run `python -m unittest` and `node --test scripts/tests/*.test.mjs` at integration checkpoints.

Practice, extra circuits, strategy, a persistent career, rivalries, a new driving renderer and model training remain separate work. Revisit them after the first complete weekend.
