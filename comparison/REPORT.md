# Alloy · Kiln and Quicksilver

[Compare the opening views](index.html) · [Title comparison](index.html?hero=1) · [Offline game](../dist/Alloy.html) · [All screenshots](../art/kiln-motion/in-game/README.md)

The left side starts with [alloy-platformer at edcc66c](https://github.com/atgonza18/alloy-platformer/tree/edcc66c721de86913da56a919fce6f5afebb071a). Choose **Earlier visor** to see the first redesign instead. The new **Game view** tab shows the actual wider chase camera. **Nebula**, **Chime-Spires** and **Crucible** each pin the camera to the original position for comparison.

## Matched game views

All six new samples use a 960 × 540 buffer at pixel ratio 1 in a single headless Chromium page on Apple M4 with ANGLE Metal. Touch uses emulated input on that same Mac. Counts include the full shadow and postprocessing passes. The new counts average three manually spaced draws per viewpoint. Original values are from the saved baseline. The original build was left idle.

| Opening view | Draw calls, original → Kiln | Triangles, original → Kiln |
|---|---:|---:|
| Desktop · Galactic Nebula | 534 → 203 | 1,148,944 → 407,496 |
| Desktop · Chime-Spires | 912 → 290 | 1,183,398 → 464,636 |
| Desktop · Crucible | 771 → 175 | 394,168 → 148,101 |
| Touch · Galactic Nebula | 462 → 202 | 847,781 → 393,850 |
| Touch · Chime-Spires | 793 → 291 | 863,371 → 399,936 |
| Touch · Crucible | 658 → 177 | 336,494 → 148,381 |

Across these views, draw calls fell 56–77% and triangles fell 54–65% from the original. [Paired data](results.json) includes the camera positions and draw counts for every view. The Kiln samples include CPU submission times. The archived timings used different synchronization. The timings should not be directly compared.

## Current movement check

The [short local sample](kiln-timing.json) used the real starting camera in the Auto preset, 960 × 540, pixel ratio 1. Five spaced frames each submitted 201 draws and 404,546 triangles. Wall time including a synchronous one-pixel readback was 6.7–15.0 ms, median 14.1 ms. Median CPU submission was 2.8 ms. In one separate 24-frame stretch, camera and player moved forward continuously. Frame callback intervals were 15.6–17.8 ms. These are brief browser measurements. Sustained frame rate, Codex preview presentation, physical phone performance, battery use and comfort over a long session remain unmeasured.

The title stopped advancing at frame 26. Pause held at frame 187 with Web Audio suspended. Resume advanced to frame 190 with audio running. Playback was muted during the checks. The comparison, timing and screen captures precede the final change that retains a second jump input delivered between two physics updates. That change affects how a pending tap is consumed.

## Character and controls

The approved C++ sculpture and poses drive a 34-joint WebGL character. Kiln’s solid scale is 0.72. His sustained running contact uses distance traveled, and the jump responds on the first available physics step. The idle gesture lifts a bead over an open palm. A shared eye and a lit shoulder line identify each form.

| Settled body | Triangles |
|---|---:|
| Solid | 26,656 |
| Liquid | 6,804 |
| Spring | 9,176 |
| Ball | 4,344 |
| Inflated | 5,896 |

The body counts exclude equipment, environment and separate passes. The solid body has about 22% fewer triangles than the prior 34,336-triangle crest model. The detailed ball has more geometry than before. A single draw range skips inactive forms once a transformation settles.

Use **Options** on the title or **Controls & options** on pause. The selectable layouts are WASD movement, arrow movement, and Classic. C turns the camera behind Kiln. Z and X provide adjacent alternatives to 2 and 3. A single R requests confirmation before returning to a checkpoint.

The desktop profile test used real input to reach the first pad, collect one core and save checkpoint 1. Reload restored that progress. Targeted placements and simulation hooks exercised all four forms, the grate, jump buffering, gap recovery, the plate, the first gate, the Hall’s second mirror, damage and respawn, the magnet and White Heat. The final two sectors were sampled at specific encounters.

The standalone touch test passed on the final build with an emulated 812 × 375 landscape screen rotated to 390 × 844. It exercised the stick, form buttons, two taps before the next physics update, double-tap inflation, release, pause and resume. An additional CPU check tried two jump presses separated by 0, 1, 3, 7, 12 and 24 simulation steps. Each spent six mass once. Single jumps, insufficient mass, the pre-landing buffer and a held second Space press also passed.

## Historical checks before Kiln

Everything below, through the gameplay archive, documents previous builds. The old shader costs, visor, crest, camera settings and screenshots belong to those builds. The new measurements above supersede them.

### Earlier crest model

The old visor character traced a field of blended shapes per pixel for up to 72 iterations. The new character uses one articulated body mesh with a shared pose for its shadow. The solid form draws 34,336 triangles. A settled ball draws 2,576 by selecting just the active shapes. The Forge gauge, exhaust and gyro move independently. The title uses the playable model. Select **Turn Alloy** to look around him.

Auto holds resolution and detail steady during play. Distance-based grass thinning now tapers each tuft before dropping its triangles. Shadow placement follows a fixed texel grid. Six small or combined postprocessing passes handle the glow, edges and final output. Sharp retains its optional four-sample mode.

### Earlier rendering check

[Raw frame samples](character-timing.json) compare the earlier visor build with an intermediate version of the new model in Chromium on Apple M4 with ANGLE Metal. Both rendered 1440 × 810 pixels. A single isolated page spaced draws apart. The table lists median time from starting the render until polling confirmed GPU completion, omitting the first full frame at each location.

| View | Visor | New model | Warm draws per build |
|---|---:|---:|---:|
| Title | 33.75 ms | 16.55 ms | 2 |
| Bridge | 29.1 ms | 15.4 ms | 3 |
| Meadow | 19.65 ms | 15.1 ms | 2 |

The bridge uses the same spawn and a more distant camera in the new game. Hiding just the visor hero at the original framing yielded 15.4 and 16.0 ms on that bridge. This isolated a major cost. Timing includes polling delay and can vary with browser scheduling and GPU clocks. The separate timer query returned 8.24, 9.54 and 9.22 ms of GPU time for the three warm bridge draws with the new model. These samples do not establish sustained FPS, displayed cadence in Codex or performance on a physical phone.

### Earlier movement and game logic

A CPU-only simulation with graphics, audio and DOM painting stubbed out exercised the actual game loop and collisions. The Sector 1 keyboard route reached checkpoint 1 and collected a core. Targeted placements checked the grate, rolling, spring jump, buffered landing, intentional Forge use, sector gate, magnet, damage, respawn and White Heat. A 60 Hz jump at the Sector 2 start exposed a 2.83-unit single-frame camera jump. After moving the rear bell out of the way the peak was 0.093. A scripted 360° orbit there reduced the largest single-frame distance change from 2.015 to 0.328 world units.

The new batcher keeps all authored vertex attributes at their original precision. The approximate sizes below cover static geometry attributes and indices only. The expanded values assume the previous 44 bytes for each of three corners per triangle, applied to the same geometry.

| Static scenery | Expanded | Indexed |
|---|---:|---:|
| Galactic Nebula | 23.73 MiB | 7.08 MiB |
| Chime-Spires | 44.45 MiB | 13.98 MiB |
| Crucible | 14.19 MiB | 8.53 MiB |

The [brief local movement check](http://127.0.0.1:4187/?level=1&check=1) uses a guest, walks for about one second and pauses. A full run can use [the optional meter](http://127.0.0.1:4187/?stats=1). Leave the meter off for ordinary play.

### Archived visor movement update

The default targets 60 FPS while moving. The frame limiter carries fractional time across refreshes. The visible pose follows the 120 Hz physics simulation with one step of interpolation, and the camera smooths form changes. Auto uses an edge filter, lighter grass and smaller shadows. An explicit Battery saver choice still limits play to 30 FPS.

[Archived sample](smooth.json) · [Archived 960 × 540 screenshot](shots/desktop-smooth-1.png) · [Previous 30 FPS build](shots/desktop-default-1.png)

One small muted Chromium page on Apple M4 recorded a short 24-frame run. The 23 intervals between animation timestamps ranged from 16.0 to 17.6 ms with a median of 16.7 ms. The camera and player moved forward at every sample. Jump, pause, audio suspension, resume, menu sleep and the frame rate toggle passed. Animation timestamps measure update cadence. They cannot establish GPU presentation timing, sustained FPS, or physical phone performance.

Five separate, deliberately spaced frames at pixel ratio 1 each used 210 calls and 352,333 triangles. The median including individual synchronous readbacks was 23.0 ms. The earlier paced check used a lower pixel ratio. The six matched pairs below predate these updates and remain available without another intensive run.

### Archived original and first visor pass

The table goes from original to upgrade. Both builds used 4× multisampling at 960 × 540 and pixel ratio 1. The saved views represent the artwork with that setting. **The final Auto default has multisampling off.** Choose Sharp for a closer visual match.

| Scene | Draw calls | Triangles | Median ms per frame |
|---|---:|---:|---:|
| Desktop · Nebula | 534 → 210 | 1,148,944 → 393,397 | 61.55 → 75.50 |
| Desktop · Chime-Spires | 912 → 302 | 1,183,398 → 444,235 | 47.57 → 57.48 |
| Desktop · Crucible | 771 → 221 | 394,168 → 98,224 | 18.01 → 19.05 |
| Emulated touch · Nebula | 462 → 211 | 847,781 → 356,335 | 15.71 → 18.00 |
| Emulated touch · Chime-Spires | 793 → 303 | 863,371 → 362,541 | 20.18 → 14.42 |
| Emulated touch · Crucible | 658 → 221 | 336,494 → 98,224 | 14.56 → 8.14 |

Draw calls fell 54–71% and triangles fell 58–75%. Despite this, the earlier upgrade took longer in four of six views. A separate test in the first scene isolated a substantial cost from 4× multisampling. Auto and Fast now omit it. Sharp retains it for players who want smoother edges.

[Full paired data](results.json) includes camera positions, peaks and raw batch timings. Headless Chromium reported ANGLE Metal on Apple M4. Both input profiles ran on the same Mac. Touch used browser emulation. External requests were blocked, including the original web fonts. Each sector used the same settled opening camera within 0.005 world units. Counts average six whole frames across all passes. Timings are the median across five batches of 12 uncapped updates and renders with a one-pixel GPU readback after each batch. They exclude startup. The title and forward run are extra visual comparisons without timings.

### Previous Auto check at 30 FPS

A single muted desktop page opened at 960 × 540 with no graphics override. To limit machine load, the check spaced animation callbacks at least 165 ms apart. Auto responded by selecting a 0.78 render ratio. At the same Nebula camera, each of five frames used **210 draws and 393,397 triangles**. Time including a synchronous readback on each frame ranged from 14.1 to 24.4 ms, with a median of 18.9 ms. Median CPU submission time was 3.1 ms. [Raw sample](smoke.json)

This small paced sample has different resolution and synchronization from the table. It cannot establish a speedup, sustained frame rate, power use or physical phone performance. The shorter movement check above followed later.

The earlier title stopped at frame 28, pause held frame 190 with audio suspended, and resume reached frame 193 with audio running. The local comparison switched scenes and input profiles, and its keyboard slider and full-upgrade toggle worked. The standalone file served over loopback matched the build byte for byte.

### Archived gameplay checks

In the earlier visual build, scripted keyboard input traversed the bridge, picked up the first core, reached the spring pad and saved at checkpoint 1. A reload restored the same profile and checkpoint. Grass counts changed through the approach and launch. The test sampled frames along that route. Continuous play on a phone remains unverified.

Game hooks positioned Alloy at later encounters. Tests exercised mold unlocks, melting under a press, pouring through a grate, spring jumping, rolling, jump buffering without spending mass, deliberate inflation, gap recovery, boost, slam, attack, the mass plate and all six first-sector cores. Completing the gate opened the Hall and its second mirror. Tests also covered the magnet, damage and respawn in Sector 2 and White Heat in Sector 3. A complete unassisted run remains unverified.

The standalone build ran from disk in emulated touch mode at 812 × 375 and rotated to 390 × 844. Stick input, form taps, jump, latched inflation, deflation and pause/resume passed. These broader tests preceded the final timing and sleep changes. Audio state was checked with playback muted.

## Reproduce locally

Run the build and local server as described in [the README](../README.md). The optional checks use Playwright 1.58.2 with Chromium. Use a separate development copy for new captures so the saved evidence stays intact. Install the test dependency there with `npm install --no-save --package-lock=false playwright@1.58.2` and `npx playwright install chromium` if it is missing.

* `npm test` runs the motion and geometry checks without a browser.
* `node tools/smoke.cjs` runs a short paced smoke test in an isolated page.
* `node tools/playtest.cjs desktop` or `node tools/playtest.cjs touch` exercises the controls and progress with spaced animation callbacks.
* `node tools/compare.cjs desktop` or `node tools/compare.cjs touch` captures the current game using the saved camera positions. Each mode uses one muted guest page, keeps the original frames and defers on macOS under memory pressure.
