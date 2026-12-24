# Alloy

A 3D platformer that runs in the browser, on a phone or a computer. You play Kiln, a small
liquid-metal creature who changes shape to get around: a puddle that slides, a spring, a rolling
ball and a balloon that floats.

It needs a browser with WebGL 2. There is nothing to install.

## Levels

1. Galactic Nebula
2. The Resonant Chime-Spires
3. The Crucible
4. The Quench Gardens
5. Midnight Orchard
6. The Foldworks
7. Sunspool Canyon
8. The Velvet Theatre
9. The Twinrail Express
10. Thimble Bay

The Maker’s Workbench joins all ten sectors. Walk into a brass ring or use **M** to open the Lens.
In Melt or Ball, steer forward along the silver river and lean left or right at a fork. Take the
last right toward the red pincushion to reach the upper shelf. Move sideways along its rail and
steer toward a miniature to enter. A jump releases you from the silver.

Each cleared world raises a hanging weight. All ten lead to the rafters, where the last drops
are hidden. Collect all 55 to cast the Maker’s key. Attack near the engraved drawer to replay
the reveal. The older mirror room is still available with the URL option `?hall=old`.

## How to play

Press **Play** and pick or make a profile, or choose **Play without saving**. Progress is saved in
the browser you play in, so a different phone, computer or browser starts fresh.

The game loads its music and level files as it needs them, so it has to be opened from a web
address (or a local server, see below), not by double-clicking `index.html`.

### Phone or tablet

| Action | Touch |
|---|---|
| Move | left stick |
| Look around | drag the screen |
| Jump | Jump |
| Float | tap Jump again in the air, then Let go to land |
| Melt into a puddle | Melt (upright: tap, then Stand to change back; sideways: hold) |
| Spring, ball | Spring, Ball |
| Strike | Attack |
| The level's power (magnet, heat, ripple and so on) | the button with its name |
| Pause | pause button |

### Keyboard

| Action | Key |
|---|---|
| Move | `W A S D` |
| Look around | arrow keys, or drag the mouse |
| Center the camera | `C` |
| Jump | `Space` |
| Melt | hold `Shift`, or `1` |
| Spring, ball | `Z` or `2`, `X` or `3` |
| Strike, or dash in the air | `F` |
| The level's power | `Q` (in Thimble Bay `E` grows, `Q` shrinks) |
| Tip | `H` |
| Pause | `Esc` or `P` |

Options has two other keyboard layouts.

### Controller

Connect an Xbox-style controller and press **A**.

| Action | Button |
|---|---|
| Move, look | left stick, right stick |
| Center the camera | click the right stick |
| Jump, select | A |
| Melt, stand, back | B |
| Strike, throw or dash in the air | X or RT |
| Spring | Y |
| Slide | hold LB |
| Ball | RB |
| The level's power | LT (in Thimble Bay RT grows, LT shrinks) |
| Nearby tip | click the left stick |
| Pause | Menu |

Forms and powers unlock as you play, and some buttons change with the level. **Controls & options**
on the pause screen shows the ones that apply.

## Run it on a computer

The built game is already in this folder. Serve the folder with any static web server and open the
address it prints:

```sh
python3 -m http.server 8000
```

## Build

With Node.js and npm:

```sh
npm ci
npm run build
```

This bundles `src/game.js` and writes it, between `page.html` and `tail.html`, into `index.html`.
Change those files, not `index.html`: a build overwrites it.

## What is where

| Path | What it holds |
|---|---|
| `index.html` | The built game, the page the browser opens |
| `audio/`, `orchard.json` | Music and sound; models and textures for Midnight Orchard. Loaded while playing |
| `page.html`, `tail.html` | The page, its styles and menus; the level buttons |
| `src/game.js` | Game loop, input, movement, camera, profiles, the legacy hall and levels 1 to 4 |
| `src/orchard/`, `src/foldworks/`, `src/sunspool/`, `src/velvet/`, `src/rails/`, `src/bay/` | Levels 5 to 10 |
| `src/shell.js` | Shared controls, HUD and timing for the Workbench and levels 5 to 10 |
| `src/bench/` | Workshop, route steering, miniatures, Lens, camera sequences and drawer |
| `tests/` | Run `node tests/workbench.mjs`, `node tests/river.mjs` and `node tests/bay.mjs` |
| `src/lib.js` | Three.js |
| `build.mjs` | The build script |

## Address options for testing

- `?level=1` to `?level=4` start in that level as a guest; `?level=0` starts at the Workbench
- `&unlock=1` turns on every form and power
- `&pr=1` draws at a fixed pixel ratio

## Credits

Built with [Three.js](https://threejs.org/), copyright 2010-2026 three.js authors, used under the
[MIT licence](licenses/three.js-LICENSE.txt), and bundled with [esbuild](https://esbuild.github.io/).
