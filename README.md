# Alloy · Kiln and Quicksilver

[**Play Alloy in your browser**](https://atgonza18.github.io/alloy-platformer/) · [Try all forms as a guest](https://atgonza18.github.io/alloy-platformer/?level=1&unlock=1)

This version builds on [Alloy at `edcc66c`](https://github.com/atgonza18/alloy-platformer/tree/edcc66c).
The platforming, liquid-metal forms, saves, three sectors and Quicksilver Hall remain in the browser.
Kiln is a small, shape-changing metal creature. Turn him with a drag, click or arrow key on the Quicksilver title screen. His amber eye, copper socket and molten shoulder line follow the [C++ animation curves](art/kiln-motion/source/motion.h). See the [title screen and gameplay captures](art/kiln-motion/in-game/README.md).

Look for the observatory’s copper-inlaid bridge, the engraved brass bells and the heat-stained tread plates below the twin furnace stacks.

**Open [dist/Alloy.html](dist/Alloy.html)** in a WebGL 2 browser to play offline. The single file contains the entire game. No engine, art package, account or network connection is required.

The [interactive comparison](comparison/index.html) works from disk with the accompanying `comparison/shots` folder. See the [test report](comparison/REPORT.md) for measurements and limitations. The [original Claude artifact](https://claude.ai/artifact/M5rhafzGb9S6rz45Pm6kQm) predates this local version.

## What is in the game

- **Sector 1 · Galactic Nebula** – the introductory level. Teaches the four shapes.
- **The Quicksilver Hall** – a hub between sectors. Each sector hangs there as a ring of liquid
  metal showing a picture of the level; finishing a sector melts the seal on the next ring.
- **Sector 2 · The Resonant Chime-Spires** – bells, gongs and tuning forks; a magnetic harness;
  enemies and a spin-strike attack.
- **Sector 3 · The Crucible** – a foundry over molten metal; the White Heat power-up, which changes
  what each shape can do.
- **Profiles** – up to four, each with its own progress, cores, best times, secrets and the last
  checkpoint reached in every sector.

## Xbox controller

Connect a compatible controller with a USB-C cable that carries data. Approve any device prompt, open [the game](https://atgonza18.github.io/alloy-platformer/) in a focused browser tab and press **A**. If the first press only wakes the controller, press A again. The game reads the browser’s [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API). USB support depends on the controller, operating system and browser. If a wired connection is unavailable, [pair a supported Xbox controller over Bluetooth](https://support.apple.com/en-us/111101). A click or tap may be needed for browser audio.

**PDP Rematch Purple Fade on Mac** · If macOS sees the USB cable but no gamepad appears, open [the Rematch setup](https://atgonza18.github.io/alloy-platformer/?usb=1) directly in desktop Chrome. Click **Connect wired controller**, choose the Rematch, then **Connect**. Move a stick or tap A. This page waits to load the 3D game until you continue. It uses [WebUSB](https://developer.chrome.com/docs/capabilities/usb) only for the Rematch with USB IDs `0e6f:0304`, with your explicit selection each session. The game claims only the controller input interface. Input stays on your device. The wired connection lasts until you disconnect, reload or leave the page. The **Wired controller** button on the title or pause screen lets you connect again.

Use the left stick or D-pad in menus, **A** to choose and **B** to go back. A new profile can be stamped with the suggested name or a name typed on the keyboard. Turn Kiln on the title screen with the right stick. See **Controls & options** while paused for the current sector’s bindings.

| Xbox input | Action |
|---|---|
| Left stick or D-pad | Move. Tilt the stick partway to walk. |
| Right stick | Look around. Click to center behind Kiln. |
| A | Jump. Hold for height. Once unlocked, release and hold A again in midair to float or glide. |
| B | Toggle liquid form. While inflated, slam down. |
| LB | Hold for a quick slide. Release to stand when clear. |
| Y · RB | Spring · Ball. Press again to stand. |
| X or RT | Strike or throw iron. Aim with the right stick while using RT. |
| RT while floating | Boost in the first sector and the Hall. |
| LT | Hold for the magnet in Sector 2. Press for White Heat in Sector 3. |
| Left stick click or View | Nearby tip |
| Menu | Pause or resume |

The game pauses if the active controller disconnects. Reconnect and press A to resume, or use the keyboard or touch controls. If you switch away from the game, release held buttons and center both sticks before resuming.

## Controls

| | Keyboard | Touch |
|---|---|---|
| Move / look | `W A S D` to move, arrow keys or mouse drag to look | left stick, drag the scene |
| Center camera behind Kiln | `C` | drag the scene |
| Jump | `Space`, hold to jump higher | Jump |
| Float or glide after unlocking the Forge | Jump, release, press and hold `Space` again in the air | Tap Jump again in the air, then Let go to land |
| Melt | hold `Shift` or toggle with `1` | Tap Melt, then Stand in portrait. Hold Melt in landscape. |
| Spring | `Z` or `2` | Spring |
| Ball | `X` or `3` | Ball |
| Slam / boost while inflated | `Shift` / `E` | Slam / Boost |
| Spin strike | `F` or `J` | Attack |
| Magnet in Sector 2 / White Heat in Sector 3 | `Q` or `K` | Magnet / Heat |
| Tip for the nearest `?` marker | `H` | ? button |
| Pause | `Esc` or `P` | pause button |
| Return to checkpoint | double-tap `R` | Pause → Back to checkpoint |

On an upright phone, keep your left thumb on the stick and use your right thumb for Melt and Jump. If you tap Stand in a low gap or while pouring through a grate, Kiln waits for clearance. Tap Stay to cancel. Jump also brings him upright when there's room.

Choose **Options** on the title screen or **Controls & options** while paused. **Arrows move** swaps the hands. **Classic** keeps movement on both sets of keys and leaves camera control to the mouse. The browser saves the layout. Press the same shape key again to stand. New players unlock forms along the route.

## Build and run

With Node.js and npm installed, run these commands in the project root.

```sh
npm ci
npm run build
npm start
```

The existing build also works with just `npm start`. The server listens only on this computer and serves the [upgraded game](http://127.0.0.1:4187/), [comparison](http://127.0.0.1:4187/comparison/) and [original as a guest](http://127.0.0.1:4187/original/?level=1). The original route reads its two distribution files from the pinned Git commit. Set `PORT` to change the port. Stop the server with Ctrl+C.

The game uses [Three.js](https://threejs.org/) with [esbuild](https://esbuild.github.io/). Kiln’s mesh and motion curves are baked into the source. The level meshes and sounds are generated in code. The [Quicksilver logo and button](src/interface/) are compressed WebP assets. `npm run build` writes both the normal web build (`dist/index.html` and `dist/game.js`) and the standalone file. Run it again after editing the source.

### Graphics and controls

New players start with Auto graphics and **Smooth · 60 FPS**. In Options, the frame rate button switches between that target and **Battery saver · 30 FPS**. The game keeps an explicit previous choice. Standing still for several seconds lowers the target to 30 until movement starts. The title settles after a short greeting. Pausing or hiding the game lets rendering and audio sleep.

Physics runs at 120 fixed steps per second. The character and camera follow an interpolated pose between steps. Sideways input strafes. Steering assistance eases in on forward turns after a manual look. The default graphics preset holds detail steady throughout a run. Grass tapers with distance, reflected highlights and shadows track the camera, and the final pass smooths edges. Fast uses fewer pixels and grass tufts. Sharp adds four-sample anti-aliasing at a higher GPU cost.

On touch screens, Kiln stays at a steady camera distance when you start, stop or reverse on level ground. The camera still eases sideways, follows jumps and moves closer near obstacles. You can slide your thumb beyond the edge of the stick while using another finger for actions.

The game draws seven surface patterns once at load time. One mipmapped texture array stores surface slopes, shading and inlay masks. The shaders use these details on the existing scenery meshes, including foliage, carved steps and metalwork. Crystals reuse the mineral map.

Once the Forge is unlocked, a second jump press in the last 90 ms above a predicted solid landing queues the next jump in normal form. A deliberate press higher in the air or over a gap can still inflate. A ring shows where Kiln will land.

Kiln uses one articulated mesh with a separate draw range for each settled form. His regular mesh scale is 0.72 and his Spring scale is 0.86. The ball and balloon keep their gameplay sizes. The browser reads the baked asset directly. Only changes to the C++ sculpture or reference poses require `bash art/kiln-motion/source/bake.sh` before rebuilding.

## Project layout

| File | What it holds |
|---|---|
| `index.html`, `src/theme.css`, `src/interface/` | Page, title, HUD, touch controls, pause and profile screens |
| `src/landmarks.js` | Sector architecture, approach paths and flowers |
| `src/main.js` | Game loop, input, player physics, camera, HUD, cutscenes, hall and profile screens |
| `src/rematch.mjs`, `src/wired-entry.mjs` | Optional PDP USB connection, preflight and live input feedback |
| `src/gamepad.mjs`, `src/gamepad-ui.mjs` | Analog stick response, button edges, controller hints and menu navigation |
| `src/motion.mjs`, `src/keyboard.mjs`, `src/stick.mjs` | Frame timing, interpolated pose, camera, keyboard and touch stick |
| `src/surfaces.js` | Surface patterns, packed texture coordinates and mineral shading |
| `src/world.js` | The world builder shared by every level, plus Sector 1's layout, sky, water and grass |
| `src/level2.js`, `src/combat.js`, `src/critters.js` | Sector 2: layout, enemies and the magnet, enemy models |
| `src/level3.js`, `src/crucible.js` | Sector 3: layout, and the White Heat, burners, presses, moulds and slag-gobs |
| `src/hub.js` | The Quicksilver Hall |
| `src/previews.js` | Generated: the pictures of each sector shown in the hall's mirrors |
| `src/profiles.js` | Profiles and saves |
| `src/character.js`, `src/kiln.js`, `src/sculpt.js`, `src/metal.js` | Kiln’s rig, equipment, expression, transforms and reflective finishes |
| `src/kiln-data.js` | Generated by `art/kiln-motion/source/bake.sh` |
| `src/cells.mjs`, `src/finish.js` | Indexed scenery, glow and edge smoothing |
| `src/frame-meter.js` | Optional local frame timing |
| `src/audio.js` | Music and sound effects, synthesised with Web Audio |
| `src/fx.js` | Particles |
| `build.mjs`, `serve.mjs` | Build and loopback preview |
| `tools/`, `comparison/` | Optional browser tests, matched gameplay captures and measurements |

## Saves

Profiles use the original local storage format. Continue with the same browser and address. Separate ports, browser profiles, local files and the original hosted artifact can have separate storage. File-based storage depends on the browser. For reliable saves use the local server. Choose **Play without saving** for a guest run.

## Address parameters for testing

- `?level=0` to `?level=3` – start in the hall (0) or a sector, as a guest with no profile
- `&unlock=1` – every shape and power-up from the start
- `&pr=1` – render at a fixed pixel ratio


### Local checks

`npm test` runs the CPU-only timing, interpolation, keyboard, gamepad, geometry, animation, package and slider checks. With Playwright and its browsers already installed, `node tools/gamepad.cjs chromium desktop 1` exercises controller-only startup and the first sector with simulated standard input. Use `node tools/gamepad.cjs webkit touch 2` or `node tools/gamepad.cjs webkit touch 3` for the magnet, heat and touch fallback. These checks use an isolated profile, stop drawing after the title and do not test USB hardware.

The [short movement check](http://127.0.0.1:4187/?level=1&check=1) runs the opening route for about a second with a throwaway guest and pauses. It reports frame intervals and CPU submission time. Where supported, it samples the GPU timer without a synchronous readback. These figures measure the browser's draw loop. Display presentation and battery consumption need separate measurements. Add `?stats=1` to the normal game address for the same small meter during play.
