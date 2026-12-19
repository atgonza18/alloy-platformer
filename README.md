# Alloy

A 3D platformer that runs in the browser. You steer a small liquid-metal figure that melts into
different shapes to get past obstacles: a puddle, a spring, a rolling ball and an inflated balloon.

**Play it:** https://claude.ai/artifact/M5rhafzGb9S6rz45Pm6kQm

Built with [Three.js](https://threejs.org/) and bundled with [esbuild](https://esbuild.github.io/).
No game engine, no art or audio files: the models, textures, music and sound effects are all
generated in code.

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

## Controls

| | Keyboard | Touch |
|---|---|---|
| Move / look | `W A S D`, drag the mouse | left stick, drag the screen |
| Jump | `Space` | JUMP |
| Forge inflation (balloon) | hold `Space` in mid-air | tap JUMP again in mid-air |
| Liquid slide (puddle) | hold `Shift` (or `1`) | MELT |
| Spring | `2` | SPRING |
| Ball | `3` | BALL |
| Spin strike | `F` | ATTACK |
| Magnet (Sector 2) / White Heat (Sector 3) | `Q` | MAGNET / HEAT |
| Show the tip for the nearest `?` marker | `H` | `?` button |
| Pause | `Esc` or `P` | pause button |

## Build and run

```sh
npm install
npm run build        # bundles src/main.js into dist/game.js and copies index.html to dist/
npx serve dist       # or any static file server, e.g. python3 -m http.server -d dist
```

`dist/` in this repository holds the last build, so the game can also be served straight from
there without building.

## Project layout

| File | What it holds |
|---|---|
| `index.html` | Page markup and all styles: title, HUD, touch controls, pause and profile screens |
| `src/main.js` | Game loop, input, player physics, camera, HUD, cutscenes, hall and profile screens |
| `src/world.js` | The world builder shared by every level, plus Sector 1's layout, sky, water and grass |
| `src/level2.js`, `src/combat.js`, `src/critters.js` | Sector 2: layout, enemies and the magnet, enemy models |
| `src/level3.js`, `src/crucible.js` | Sector 3: layout, and the White Heat, burners, presses, moulds and slag-gobs |
| `src/hub.js` | The Quicksilver Hall |
| `src/previews.js` | Generated: the pictures of each sector shown in the hall's mirrors |
| `src/profiles.js` | Profiles and saves |
| `src/character.js` | The hero: model, shapes and animation |
| `src/audio.js` | Music and sound effects, synthesised with Web Audio |
| `src/fx.js` | Particles |
| `build.mjs` | The esbuild script |

## Saves

Progress is kept in the browser's local storage. When the game runs as a Claude artifact and the
player is signed in with edit rights, profiles are also kept in that artifact's own per-user
storage, so they follow the player to another device. Outside an artifact that part is simply
absent and the game falls back to the browser.

## Address parameters for testing

- `?level=0` to `?level=3` – start in the hall (0) or a sector, as a guest with no profile
- `&unlock=1` – every shape and power-up from the start
- `&pr=1` – render at a fixed pixel ratio
