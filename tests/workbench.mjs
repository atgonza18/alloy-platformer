// Run with node tests/workbench.mjs. No renderer, browser, or save files needed.
import assert from 'node:assert/strict';
import { Bench, STEP } from '../src/bench/trail.js';
import { SCENES } from '../src/bench/scenes.js';
import { film } from '../src/bench/film.js';

const idle = { x: 0, s: 0, hold: false, look: 0 };
const worlds = Bench.parts.worlds;
assert.equal(worlds.length, 10);
assert.equal(worlds[9].name, 'Thimble Bay');

// The Lens can be the first interaction after loading a new profile. There
// hasn't been a film.start() in this case. Drive its curtain to completion.
{
  let roots = 0, next;
  const node = () => ({ style: {}, classList: new Set(), setAttribute() {} });
  const svg = node(), body = node();
  body.append = () => roots++;
  body.classList.remove = body.classList.delete;
  globalThis.document = {
    body,
    getElementById() { return null; },
    createElement() {
      const root = node();
      root.classList.remove = root.classList.delete;
      root.querySelector = key => key === 'svg' ? svg : node();
      return root;
    }
  };
  globalThis.innerWidth = 390;
  globalThis.innerHeight = 844;
  globalThis.requestAnimationFrame = callback => { next = callback; };
  const start = performance.now();
  film.open(SCENES[10]);
  assert.equal(svg.style.display, 'block');
  for (let frame = 0; next && frame < 240; ++frame) {
    const callback = next;
    next = null;
    callback(start + frame * 1000 / 60);
  }
  assert.equal(next, null);
  assert.equal(svg.style.display, 'none');
  film.start();
  film.stop();
  assert.equal(roots, 1);
  console.log('PASS First-use Lens opens the Bay curtain and reuses it on the next ride');
}

// Walk into a ring, run the miniature's own choreography, and make sure it
// dispatches exactly once through each of the three exit paths.
for (const how of ['full', 'skip', 'reduced motion']) {
  for (const w of worlds) {
    const entered = [];
    const p = new Bench((name, n) => { if (name === 'enter') entered.push(n); });
    p.calm = how === 'reduced motion';
    p.place(w.mx + 2.7 * w.ex, w.ms, w.y);
    for (let k = 0; k < 80 && p.mode === 'run'; k++)
      p.step(STEP, { ...idle, x: -w.ex });
    assert.equal(p.ride?.n, w.n, w.name);
    const duration = how === 'full' ? SCENES[w.n].T + .6 : 2.5;
    for (let k = 0; k < duration / STEP; k++) {
      if (how === 'skip' && k === 55) p.jump();
      p.step(STEP, idle);
      assert.ok([p.x, p.s, p.y, p.size].every(Number.isFinite), w.name);
    }
    assert.deepEqual(entered, [w.n], w.name);
  }
  console.log('PASS All ten rings dispatch once with ' + how);
}

for (const w of worlds) {
  const p = new Bench();
  p.arriveFrom(w.n);
  for (let k = 0; k < 140; ++k) p.step(STEP, idle);
  assert.equal(p.mode, 'run');
  assert.equal(p.ground?.kind, w.n > 6 ? 'shelf' : 'bench');
  assert.equal(p.last, w.n);
  // The return hop must clear the lock without having to walk away.
  assert.equal(p.shut, 0);
  assert.ok(Math.hypot(p.x-w.mx,p.s-w.ms) > 2.2);
  assert.equal(p.ground.y,w.y);
  for (let k = 0; k < 90 && p.mode === 'run'; ++k) p.step(STEP, { ...idle, x: -w.ex });
  assert.equal(p.ride?.n, w.n, 'Replay ' + w.name);
}
console.log('PASS All ten returns land safely and allow immediate replay');
