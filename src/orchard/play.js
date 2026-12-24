// Toys of the orchard: silk slides, falls that fall up, moon drums and lantern swings. Rules and places only, no graphics.
// armPlay(Trail) wraps the trail the way foes.js does. Every toy ends in a throw that lands on a chosen piece of wood, so none can strand him.
import { decks, drops, place, spots, H, HALF, ALTAR, clamp, smooth } from './trail.js';
const TAU = Math.PI * 2, { sin, cos, max, min, abs, hypot, sqrt, floor } = Math;
const at = n => spots[n], road = (s, side = 1) => decks.filter(d => d.side === side && !['isle', 'nook'].includes(d.kind) && d.drum === undefined).sort((a, b) => abs(a.s - s) - abs(b.s - s))[0];
const nook = s => decks.filter(d => d.kind === 'nook').sort((a, b) => abs(a.s - s) - abs(b.s - s))[0];
export const WIDE = 1.15; // how far he can lean on the silk

// --- Silk slides. pts: [x, s, y]; the first lies on the rim of its deck, the last just over the landing.
export const slides = [
  { id: 'pear', name: 'The Pear Slide', to: road(67), pts: [[21.6, 54.2, 7.5], [13.9, 51.1, 8], [6, 52, 8.3], [1.1, 56.2, 7.1], [-0.5, 61.3, 4], [0.6, 65.6, 0.5]], knots: [[12, 0.6, 1], [21, -0.6, 1], [17, 0, -1]] },
  { id: 'meadow', name: 'The Meadow Slide', to: road(191), pts: [[-13.6, 139.4, 21.1], [-13.7, 145.4, 18.6], [-12.2, 154.9, 14.5], [-9.3, 162.1, 11.2], [-8, 171.5, 8.6], [-7.3, 181.2, 5], [-4.5, 186.5, 2], [-0.8, 190.2, 0.5]], knots: [[15, 0, 1], [23, 0, -1], [31, 0.5, 1], [38, 0.3, -1], [47, -0.4, 1]] },
  { id: 'cradle', name: 'The Cradle Slide', to: road(244.8), pts: [[4.2, 244.2, 24.5], [15.1, 237.1, 25.1], [18.3, 228.7, 23.6], [15.3, 221.6, 18.7], [5.4, 219, 12.2], [-5.7, 223.5, 11], [-10, 231.5, 8.5], [-9.3, 242.2, 6.6], [-6.1, 246.9, 3.3], [-0.8, 244.2, 0.5]], knots: [[17, 0, 1], [25, 0, -1], [34, -0.5, 1], [43, 0.4, -1], [52, 0.5, 1], [61, -0.3, -1], [70, 0, 1]] },
];
// A smooth curve through the points, cut into even steps.
export function bake(q) {
  const P = q.pts, n = P.length, raw = [], c = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 24; j++) { const t = j / 24, a = P[max(0, i - 1)], b = P[i], d = P[i + 1], e = P[min(n - 1, i + 2)]; raw.push([0, 1, 2].map(k => c(a[k], b[k], d[k], e[k], t))); } raw.push(P[n - 1]);
  const L = [0]; for (let i = 1; i < raw.length; i++) L.push(L[i - 1] + hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
  const len = L[L.length - 1], N = max(8, Math.round(len / 0.5)), pos = new Float64Array((N + 1) * 3); let k = 0;
  for (let i = 0; i <= N; i++) { const w = i / N * len; while (k < L.length - 2 && L[k + 1] < w) k++; const f = clamp((w - L[k]) / max(1e-6, L[k + 1] - L[k])); for (let j = 0; j < 3; j++) pos[i * 3 + j] = raw[k][j] + (raw[k + 1][j] - raw[k][j]) * f; }
  q.len = len; q.n = N; q.pos = pos; return q;
}
// Where the silk is d metres along: middle, direction (tx ts ty), sideways (rx rs) and up (nx ns ny).
export function along(q, d, o = {}) {
  const f = clamp(d / q.len) * q.n, i = min(q.n - 1, floor(f)), k = f - i, P = q.pos, a = i * 3, b = a + 3, tan = (j, c) => P[min(q.n, j + 1) * 3 + c] - P[max(0, j - 1) * 3 + c];
  o.x = P[a] + (P[b] - P[a]) * k; o.s = P[a + 1] + (P[b + 1] - P[a + 1]) * k; o.y = P[a + 2] + (P[b + 2] - P[a + 2]) * k;
  let tx = tan(i, 0) * (1 - k) + tan(i + 1, 0) * k, ts = tan(i, 1) * (1 - k) + tan(i + 1, 1) * k, ty = tan(i, 2) * (1 - k) + tan(i + 1, 2) * k; const l = hypot(tx, ts, ty) || 1, h = hypot(tx, ts) || 1;
  o.tx = tx / l; o.ts = ts / l; o.ty = ty / l; o.rx = ts / h; o.rs = -tx / h; o.nx = -o.tx * o.ty * l / h; o.ns = -o.ts * o.ty * l / h; o.ny = h / l; return o;
}
slides.forEach(bake);

// --- Falls that fall up: columns of petals he swims in. outs: where he may be thrown.
export const wells = [
  { id: 'first', name: 'The First Upfall', x: 4.4, s: 27.4, r: 2.1, y0: 0.6, y1: 8.4, up: 2.0, outs: () => [road(21.4), road(29.2), road(35.4), nook(34.6)] },
  { id: 'turn', name: 'The Weightless Fall', x: -6.4, s: 146.6, r: 2.2, y0: 0.4, y1: H - 0.4, up: 1.5, outs: () => [road(146.6), road(146.6, -1), road(138.8), road(154.4, -1)] },
  { id: 'high', name: 'The High Upfall', x: 10.0, s: 216.2, r: 2.4, y0: 0.4, y1: 26, up: 6.2, outs: () => [road(213.4), road(213.4, -1), at('high c'), at('high d')] },
];
wells.forEach(w => { w.outs = w.outs(); });

// --- Moon drums: flower heads that throw him along a fixed arc (h: how high over the straight line)
export const drums = [
  { id: 'long', name: 'The Long Drum', x: -5.1, s: 42.2, y: 0.7, to: road(67), h: 7.5 },
  { id: 'toll', name: 'The Toll Drum', x: 3.4, s: 135.4, y: 2.7, to: at('toll'), h: 8 },
  { id: 'back', name: 'The Homeward Drum', x: 34.2, s: 131.8, y: 4.2, to: road(138.8), h: 8 },
  { id: 'tilt', name: 'The Tilted Drum', x: 24.2, s: 181.4, y: 4.3, to: road(191), h: 6 },
];
// --- Lantern swings: he hangs under a lamp on a long silk line. (dx, ds): the way it swings; a behind, b ahead.
export const swings = [
  { id: 'wood', name: 'The Wood Swing', x: 4.4, s: 87.0, y: 13.2, L: 8.4, A: 0.62, dx: -0.2, ds: 0.98, a: at('twin a'), b: road(93.7) },
  { id: 'sky', name: 'The Sky Swing', x: 0.4, s: 135.6, y: 32.2, L: 8.4, A: 0.4, dx: 0.94, ds: -0.34, a: at('canopy landing'), b: at('roost a') },
  { id: 'road', name: 'The Court Swing', x: 4.0, s: 251.8, y: 11.6, L: 9.0, A: 0.62, dx: -0.12, ds: 0.99, a: road(244.8), b: road(259) },
];
swings.forEach(w => { const l = hypot(w.dx, w.ds); w.dx /= l; w.ds /= l; w.w = sqrt(26 / w.L) * 0.86; });
export function bob(w, t, o = {}) { const a = w.A * sin(w.w * t + w.s), h = w.L * sin(a); o.x = w.x + w.dx * h; o.s = w.s + w.ds * h; o.y = w.y - w.L * cos(a); o.a = a; o.v = w.A * w.w * cos(w.w * t + w.s) * w.L; return o; }
export const HANG = 0.95, RIDER = HALF + 0.05;

// Silver drops for the toys, appended after all others.
const free = (x, s, y) => drops.push({ d: { x, s, y, side: 1, r: 1, toy: true }, dx: 0, ds: 0, u: 0 }), first = drops.length;
{ const o = {}; for (const q of slides) for (let d = 7, i = 0; d < q.len - 5; d += 3.4, i++) { along(q, d, o); const side = i % 5 === 3 || i % 5 === 4 ? -1 : 1, u = 0.75 * sin(i * 1.1), hk = q.knots.some(k => k[2] === side && abs(k[0] - d) < 1.6) ? 1.5 : HALF; free(o.x + o.rx * u + o.nx * hk * side, o.s + o.rs * u + o.ns * hk * side, o.y + o.ny * hk * side); }
  for (const w of wells) { const m = max(2, Math.round((w.y1 - w.y0) / 4.4)); for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + i * 0.7; free(w.x + cos(a) * 1.25, w.s + sin(a) * 1.25, w.y0 + 1.4 + i * (w.y1 - w.y0 - 2) / max(1, m - 1)); } }
  for (const q of drums) for (const k of [0.3, 0.4, 0.5, 0.6, 0.7]) { const c = arcAt(q, k); free(c[0], c[1], c[2]); }
  for (const w of swings) for (const a of [-0.3, 0, 0.3]) free(w.x + w.dx * w.L * sin(a), w.s + w.ds * w.L * sin(a), w.y - w.L * cos(a) - HANG); }
export const toyDrops = [first, drops.length];
export function arcAt(q, k) { const y0 = q.y + RIDER, y1 = q.to.y + q.to.side * RIDER; return [q.x + (q.to.x - q.x) * k, q.s + (q.to.s - q.s) * k, y0 + (y1 - y0) * k + 4 * q.h * k * (1 - k)]; }
export const TOYS = { slides, wells, drums, swings, along, bob, arcAt, HANG };

export function armPlay(Trail) {
  const T = Trail.prototype; if (T.playful) return Trail; T.playful = true; Trail.parts.toys = TOYS;
  const base = {}; for (const k of ['reset', 'spawn', 'step', 'jump', 'flip', 'spin', 'shape', 'save', 'load', 'objective']) base[k] = T[k];
  const names = [...slides, ...wells, ...drums, ...swings], O = {};
  const clear = p => { p.toy = p.slide = p.well = p.swing = p.fling = null; p.coil = undefined; };
  const may = (p, d) => (p.owned || d.s <= ALTAR) && (p.lights.size > 2 || d.s < 260);
  function begin(p, kind, q) { clear(p); p.toy = { kind, q, t: 0 }; if (p.form) { p.form = 0; p.event('morph', 0); } p.enter('ride'); p.ground = null; p.crossing = null; p.jumping = p.floated = false; p.air = p.jumpQ = p.coyote = p.spinT = 0; p.stun = 0; p.room = null; p.coil = kind === 'well' ? undefined : true; const new1 = !p.toys.has(q.id); p.toys.add(q.id); if (new1) p.say(q.name, 1.8); }
  // Through the air to a piece of wood. h: height over the straight line.
  function fling(p, q, d, h, spin = 1) { const y1 = d.y + d.side * RIDER, up = max(0.6, h), t = max(0.45, sqrt(up / 3.1) + max(0, abs(d.y - p.y) - 8) * 0.012), l = hypot(d.x - p.x, d.s - p.s), k = l > 0.01 ? min(1, max(0, d.r - 1.6) / l) * 0.35 : 0; clear(p); p.enter('ride'); p.toy = { kind: 'fling', q, t: 0 }; p.coil = true; p.ground = null;
    p.fling = { q, d, x0: p.x, s0: p.s, y0: p.y, x1: d.x - (d.x - p.x) * k, s1: d.s - (d.s - p.s) * k, y1, h: up * (d.side > 0 ? 1 : -1), T: t, t: 0, ox: 0, os: 0, spin }; if (p.side !== d.side) { p.side = d.side; p.turn = 0.46; p.event('flip'); } }
  function leave(p, q, vx, vs, vy) { clear(p); p.cools.set(q.id, p.t + 1.1); p.enter('run'); p.vx = vx; p.vs = vs; p.vy = vy; p.air = 0.05; p.topY = p.y; p.inv = max(p.inv, 0.35); p.close = null; }
  // Where a well throws him: the piece of wood that lies most nearly the way he swims.
  function pick(p, w, dx, ds) { let best = null, b = 1e9; for (const d of w.outs) { if (!may(p, d) || d.side < 0 && !p.owned) continue; const x = d.x - p.x, s = d.s - p.s, l = hypot(x, s) || 1, c = 1 - (x * dx + s * ds) / l + max(0, d.y - p.y - 1.5) * 0.22 + max(0, p.y - d.y - 6) * 0.10 + (d.side !== p.side ? 0.55 : 0); if (c < b) { b = c; best = d; } } return best || w.outs[0]; }
  function eject(p, w, dx, ds) { const l = hypot(dx, ds) || 1, d = pick(p, w, dx / l, ds / l); p.cools.set(w.id, p.t + 1.4); fling(p, w, d, max(2.2, (d.y - p.y) * d.side * 0.4 + 1.6)); p.event('play:throw', w); }
  const cooling = (p, q) => (p.cools.get(q.id) || 0) > p.t;

  function seek(p) {
    if (p.mode !== 'run' || p.boss || p.won || p.sleep > 0 || p.pinned || p.stun > 0) return;
    if (p.side > 0) for (const q of slides) { const P = q.pos; if (abs(p.s - P[1]) < 1.35 && hypot(p.x - P[0], p.s - P[1]) < 1.35 && abs(p.y - P[2] - HALF) < 1.1 && !cooling(p, q) && may(p, q.to)) { begin(p, 'slide', q); p.slide = { id: q.id, q, k: 0, side: 1, u: 0, d: 0.3, v: 7.5, h: 0, vh: 0, snag: 0, hits: 0, seen: 0, bank: 0 }; p.event('play:slide', q); return; } }
    for (const w of wells) if (abs(p.s - w.s) < w.r && hypot(p.x - w.x, p.s - w.s) < w.r - 0.15 && p.y > w.y0 - 2.4 && p.y < w.y1 + 0.6 && !cooling(p, w)) { const vx = p.vx, vs = p.vs, vy = p.vy; begin(p, 'well', w); p.well = { id: w.id, q: w, t: 0, vx: vx * 0.5, vs: vs * 0.5, vy: clamp(vy * 0.3, -3, 4), spin: 0 }; p.event('play:well', w); return; }
    if (p.side < 0) return;
    for (const q of drums) if (abs(p.s - q.s) < 1.6 && hypot(p.x - q.x, p.s - q.s) < 1.55 && p.vy < 1 && p.y - HALF - q.y < 0.35 && p.y - HALF - q.y > -1.0 && !cooling(p, q) && may(p, q.to)) { p.y = q.y + RIDER; p.x = q.x; p.s = q.s; q.hit = p.t; begin(p, 'fling', q); fling(p, q, q.to, q.h, 3); p.fling.x1 = q.to.x; p.fling.s1 = q.to.s; p.cools.set(q.id, p.t + 1); p.event('play:drum', q); return; }
    if (!p.ground) for (const w of swings) if (abs(p.s - w.s) < w.L + 2 && !cooling(p, w) && may(p, w.a)) { bob(w, p.t, O); if (hypot(p.x - O.x, p.s - O.s) < 1.45 && abs(p.y - (O.y - HANG)) < 1.6) { begin(p, 'swing', w); p.swing = { id: w.id, q: w, t: 0, a: O.a, ox: p.x - O.x, os: p.s - O.s, oy: p.y - (O.y - HANG) }; p.event('play:swing', w); return; } }
  }

  const act = {
    slide(p, dt, i) {
      const r = p.slide, q = r.q; r.snag = max(0, r.snag - dt); along(q, r.d, O); const want = r.snag > 0 ? 6.5 : 15.5 - 9 * O.ty; r.v += clamp(want - r.v, -60 * dt, 13 * dt); r.d += r.v * dt; r.k = clamp(r.d / q.len);
      const lean = clamp(i.x * O.rx + i.s * O.rs, -1, 1); r.lean = (r.lean || 0) + (lean - (r.lean || 0)) * min(1, dt * 11); r.u = clamp(r.u + r.lean * 5.2 * dt, -WIDE, WIDE);
      if (r.h > 0 || r.vh > 0) { r.vh -= 27 * dt; r.h += r.vh * dt; if (r.h <= 0) { r.h = r.vh = 0; p.event('play:touch', q); } }
      if (r.side < 0 && q.len - r.d < 11) turnOver(p); if (q.len - r.d < 9) r.u -= r.u * min(1, dt * 4);
      for (const [n, k] of q.knots.entries()) if (!(r.seen & 1 << n) && k[2] === r.side && abs(k[0] - r.d) < 0.7 && abs(k[1] - r.u) < 0.8 && r.h < 0.7) { r.seen |= 1 << n; r.hits++; r.snag = 0.55; r.v = min(r.v, 7); r.vh = 4; r.h = max(r.h, 0.01); p.event('play:snag', { q, n }); }
      const y0 = O.y, tx = O.tx, ts = O.ts; along(q, r.d, O); r.bank += (clamp((tx * O.ts - ts * O.tx) / max(1e-4, dt) * 0.42, -1, 1) - r.bank) * min(1, dt * 5); const e = (RIDER + r.h) * r.side, z = smooth(p.toy.t / 0.22), x = O.x + O.rx * r.u + O.nx * e, s = O.s + O.rs * r.u + O.ns * e, y = O.y + O.ny * e;
      p.x += (x - p.x) * z; p.s += (s - p.s) * z; p.y += (y - p.y) * z; p.vx = O.tx * r.v + O.rx * r.lean * 3; p.vs = O.ts * r.v + O.rs * r.lean * 3; p.vy = O.ty * r.v; p.air = r.h > 0 ? 0.3 : 0; p.ground = null;
      if (r.d >= q.len - 0.05) { const clean = !r.hits, l = hypot(p.vx, p.vs) || 1; p.x = O.x; p.s = O.s; p.y = max(p.y, q.to.y + RIDER); const vx = p.vx / l * 6.5, vs = p.vs / l * 6.5; leave(p, q, vx, vs, 1.5); if (clean) { p.say('Clean ride', 1.4); p.event('play:clean', q); } else p.event('play:end', q); }
    },
    well(p, dt, i) {
      const c = p.well, w = c.q; c.t += dt; const m = max(1, hypot(i.x, i.s)), a = min(1, dt * 4.2); c.vx += (i.x / m * 5.4 - c.vx) * a; c.vs += (i.s / m * 5.4 - c.vs) * a; const top = w.y1 - 0.2, low = w.y0 + 0.5, drift = p.side > 0 || !p.owned ? w.up : -min(3, w.up); c.vy += (drift - c.vy) * min(1, dt * 2.2);
      if (c.t < 0.3) { c.vx += (w.x - p.x) * dt * 14; c.vs += (w.s - p.s) * dt * 14; } p.x += c.vx * dt; p.s += c.vs * dt; p.y += c.vy * dt;
      if (p.y > top) { p.y += (top - p.y) * min(1, dt * 9); if (c.vy > 0) c.vy *= 1 - min(1, dt * 9); c.top = true; } else c.top = p.y > top - 0.5; if (p.y < low) { p.y += (low - p.y) * min(1, dt * 7); if (c.vy < 0) c.vy *= 1 - min(1, dt * 7); }
      p.vx = c.vx; p.vs = c.vs; p.vy = c.vy; p.air = 0.4; p.phase += dt * 5; if (hypot(c.vx, c.vs) > 0.6) { const g = Math.atan2(c.vx, -c.vs) - p.yaw; p.yaw += Math.atan2(sin(g), cos(g)) * min(1, dt * 8); }
      const r = hypot(p.x - w.x, p.s - w.s); if (c.t > 0.3 && r > w.r) eject(p, w, p.x - w.x, p.s - w.s); else if (c.t > 11 + (w.y1 - w.y0) / w.up) eject(p, w, sin(p.yaw), -cos(p.yaw));
    },
    swing(p, dt, i) {
      const g = p.swing, w = g.q; g.t += dt; bob(w, p.t, O); g.a = O.a; const e = 1 - smooth(g.t / 0.2); p.x = O.x + g.ox * e; p.s = O.s + g.os * e; p.y = O.y - HANG + g.oy * e; p.vx = w.dx * O.v; p.vs = w.ds * O.v; p.vy = 0; p.air = 0.4; g.way = i.x * w.dx + i.s * w.ds; if (g.t > 7.5 && O.a > w.A * 0.8) letGo(p);
      if (abs(O.v) > 1.5) { const f = Math.atan2(p.vx, -p.vs) - p.yaw; p.yaw += Math.atan2(sin(f), cos(f)) * min(1, dt * 6); }
    },
    fling(p, dt, i) {
      const f = p.fling, d = f.d; f.t += dt; const k = clamp(f.t / f.T), x = p.x, s = p.s, y = p.y, R = max(0, d.r * 0.45), m = max(1, hypot(i.x, i.s)); f.ox = clamp(f.ox + i.x / m * 2.6 * dt, -R, R); f.os = clamp(f.os + i.s / m * 2.6 * dt, -R, R);
      const g = 1.0 - (1 - k) ** 1; p.x = f.x0 + (f.x1 - f.x0) * g + f.ox * k; p.s = f.s0 + (f.s1 - f.s0) * g + f.os * k; p.y = f.y0 + (f.y1 - f.y0) * k + 4 * f.h * k * (1 - k); p.vx = (p.x - x) / dt; p.vs = (p.s - s) / dt; p.vy = (p.y - y) / dt; p.air = 0.3 + f.t; if (f.spin > 1 && p.spinT <= 0 && k > 0.12 && k < 0.7) p.spinT = 0.34;
      if (k >= 1) { const l = hypot(p.vx, p.vs) || 1, v = min(3.5, l), q = f.q; p.y = f.y1; leave(p, q, p.vx / l * v, p.vs / l * v, 0); p.y = d.y + d.side * HALF; p.arrive(d, 9); p.event('play:land', d); }
    },
  };
  function turnOver(p) { const r = p.slide; r.side *= -1; p.side = r.side; p.turn = 0.46; p.cool = 0.3; r.h = 0; r.vh = 0; p.event('flip'); }
  function letGo(p) { const g = p.swing, w = g.q; bob(w, p.t, O); const ahead = abs(g.way || 0) > 0.35 ? g.way > 0 : O.v > 0 || O.a > w.A * 0.7, d = ahead && may(p, w.b) ? w.b : w.a; p.cools.set(w.id, p.t + 1.2); fling(p, w, d, 2.4); p.event('play:release', w); }

  Object.assign(T, {
    reset() { clear(this); this.toys = new Set(); this.cools = new Map(); base.reset.call(this); clear(this); },
    spawn(full) { clear(this); base.spawn.call(this, full); },
    step(dt, input) {
      const p = this; if (p.toy && p.mode !== 'ride') clear(p); if (!p.toy) { base.step.call(p, dt, input); if (!p.toy) seek(p); return; }
      p.t += dt; p.modeAge += dt; p.runTime += dt; p.toy.t += dt; p.noticeT = max(0, p.noticeT - dt); p.move(); for (const k of ['cool', 'turn', 'inv', 'spinT', 'spinC', 'delay']) p[k] = max(0, (p[k] || 0) - dt);
      const kind = p.toy.kind; act[kind](p, dt, input); if (kind !== 'well' && kind !== 'swing' && p.mode === 'ride') { const g = Math.atan2(p.vx, -p.vs) - p.yaw; p.yaw += Math.atan2(sin(g), cos(g)) * min(1, dt * 14); p.roll += dt * 14; }
      if (![p.x, p.s, p.y].every(Number.isFinite)) { clear(p); p.place(p.safe); p.enter('run'); return; }
      for (const q of drops) if (!p.caught.has(q) && abs(p.x - (q.d ? q.d.x : q.at[0].x)) < 9) { const c = place(q); if (abs(c[1] - p.s) < 2 && (p.x - c[0]) ** 2 + (p.s - c[1]) ** 2 + (p.y - c[2]) ** 2 < 1.9) { p.caught.add(q); p.event('drop', c); } }
      const l = p.path[0]; if (!l || (l[0] - p.x) ** 2 + (l[1] - p.s) ** 2 + (l[2] - p.y) ** 2 > 0.12) { p.path.unshift([p.x, p.s, p.y, p.side]); if (p.path.length > 90) p.path.pop(); }
      p.creatures(dt);
    },
    jump() { const p = this; if (!p.toy || p.mode !== 'ride') return base.jump.call(p); if (p.slide) { const r = p.slide; if (r.h <= 0.05 && r.vh <= 0) { r.vh = 8.6; r.h = 0.02; p.event('play:hop', r.q); } } else if (p.well) { const c = p.well; if (c.t < 0.25) return; if (c.top || p.side < 0 && p.y < c.q.y0 + 1.2) eject(p, c.q, sin(p.yaw), -cos(p.yaw)); else if (!(c.kick > p.t)) { c.kick = p.t + 0.3; c.vy += 6.5 * p.side; p.event('play:swim', c.q); } } else if (p.swing && p.swing.t > 0.25) letGo(p); },
    flip(...a) { const p = this; if (!p.toy || p.mode !== 'ride') return base.flip.apply(p, a); if (!p.owned || p.cool > 0) return; if (p.slide && p.slide.q.len - p.slide.d > 12) turnOver(p); else if (p.well) { p.side *= -1; p.turn = 0.46; p.cool = 0.36; p.event('flip'); } },
    spin() { const p = this; if (!p.toy || p.mode !== 'ride') return base.spin.call(p); if (p.spinC > 0) return; p.spinT = 0.34; p.spinC = 0.58; p.event('spin'); },
    shape(n) { if (this.toy && this.mode === 'ride') return; base.shape.call(this, n); },
    save() { return { ...base.save.call(this), toys: [...this.toys] }; },
    load(o) { const ok = base.load.call(this, o); for (const n of Array.isArray(o?.toys) ? o.toys : []) if (names.some(q => q.id === n)) this.toys.add(n); return ok; },
    objective() {
      const p = this; if (p.toy && p.mode === 'ride') {
        if (p.slide) { const r = p.slide, k = r.q.knots.find(q => q[2] === r.side && q[0] > r.d && q[0] < r.d + 13 && abs(q[1] - r.u) < 1); return k ? p.owned ? 'Flip under the silk, or jump the thorns' : 'Jump over the thorns' : 'Lean to catch the silver'; }
        if (p.well) return p.well.top ? 'Jump, or swim out the way you want to fly' : 'Jump to swim higher. Swim out to be thrown'; if (p.swing) return 'Jump to let go'; return ''; }
      if (p.mode === 'run' && p.side > 0 && !p.boss) { const near = (q, x, s, y, r) => !p.toys.has(q.id) && hypot(p.x - x, p.s - s) < r && abs(p.y - y) < 4; for (const q of slides) if (near(q, q.pos[0], q.pos[1], q.pos[2], 5)) return 'Step on to the glowing silk'; for (const q of drums) if (near(q, q.x, q.s, q.y, 5)) return 'Hop on to the moon drum'; for (const q of wells) if (near(q, q.x, q.s, p.y, 5.4)) return 'Leap into the rising petals'; for (const q of swings) { if (near(q, q.a.x, q.a.s, q.a.y + HALF, q.a.r + 0.5)) return 'Jump to the swinging lantern'; } }
      return base.objective.call(p);
    },
  });
  return Trail;
}
