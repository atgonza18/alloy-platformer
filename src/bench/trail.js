// The Workbench: how Kiln moves about on it, and how he pours himself into a world.
import { BENCH, SHELF, WALL, START, WORLDS, DECKS, RUNGS, RAFTER, OVERHEAD, RIVER } from './layout.js';
import { clamp, mix, smooth } from './kit.js';
import { SCENES, LEAD, SHUT, heroAt } from './scenes.js';
const { sin, cos, PI, abs, max, min, hypot, atan2, sign } = Math, TAU = PI * 2, near = (v, t, d) => v < t ? min(t, v + d) : max(t, v - d), ang = (a, b) => { a -= b; while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
export const STEP = 1 / 120, G = 26, LIP = 0.45, TALL = 1.1, RAD = 0.42;
const world = n => WORLDS[n - 1];
// a spot of the model n (its own x, y, z) on the bench: [x, s, y]
export const spot = (n, x, y, z) => { const w = world(n), c = cos(w.yaw), q = sin(w.yaw); return [w.x + x * c + z * q, w.s - (-x * q + z * c), w.y + y]; };
const line = (a, b, n, y, arc = 0) => Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return { x: mix(a[0], b[0], k), s: mix(a[1], b[1], k), y: y + sin(k * PI) * arc }; });
const drops = [...RIVER.slice(1).map(r => ({ x: r[0], s: r[1], y: 0.7 })), ...DECKS.filter(d => ['book', 'tin', 'reel', 'vice', 'block', 'lampfoot', 'ruler', 'spool'].includes(d.kind)).map(d => ({ x: d.x, s: d.s, y: d.y + 0.7 })), ...line([9, 62.5], [9, 65.5], 4, 5, 6), ...line([-10, -23], [10, -23], 5, -7.3), ...RUNGS.map(r => ({ x: r.x, s: r.s, y: r.y + 0.7 })), ...line([-22, 75], [22, 75], 6, 34.7)];
drops.forEach((d, i) => { d.i = i; });
const parts = { decks: [...DECKS, ...RUNGS, RAFTER, { id: 'under', kind: 'under', x: 0, s: 75.2, w: 92, d: 19.8, y: 11.6, h: 11.6 }], walls: [], drops, cores: [], worlds: WORLDS };

export class Bench {
  static parts = parts;
  constructor(event = () => {}) { this.event = event; this.info = () => ({ open: true, done: false }); this.count = 0; this.caught = new Set(); this.found = new Set(); this.lights = new Set(); this.saved = new Set(); this.size = 1; this.reset(); }
  get drops() { return drops; } get owned() { return true; } set owned(v) {}
  reset() { this.t ??= 0; this.runTime = 0; this.hp = 3; this.hits = this.deaths = this.lit = this.drain = 0; this.boss = this.won = false; this.foes = []; this.notice = ''; this.noticeT = 0; this.mode = 'run'; this.modeAge = 0; this.queue = []; this.place(START.x, START.s, 0, PI); this.safe = { x: START.x, s: START.s, y: 0 }; }
  place(x, s, y, yaw = this.yaw) { Object.assign(this, { x, s, y, yaw, vx: 0, vs: 0, vy: 0, form: 0, floatT: 0, ground: null, air: 0, coyote: 0, jumpQ: 0, spinT: 0, spinC: 0, inv: 0, stun: 0, phase: 0, roll: 0, jumping: false, floated: false, size: 1, ride: null, mouth: null }); }
  // coming home from world n: he pops out of its ring
  arriveFrom(n) { const w = world(n); if (!w) return; const dx = w.ex, ds = w.es, l = hypot(dx, ds); this.place(w.mx, w.ms, w.y + 0.3, 0); this.vx = dx / l * 4.2; this.vs = ds / l * 4.2; this.vy = 8.5; this.stun = 0.8; this.yaw = atan2(this.vx, -this.vs); this.shut = n; this.last = n; this.safe = { x: w.mx + dx / l * 2.6, s: w.ms + ds / l * 2.6, y: w.y }; }
  enter(m) { this.mode = m; this.modeAge = 0; }
  say(t, s = 2) { this.notice = t; this.noticeT = s; }
  save() { return { v: 1, caught: [...this.caught] }; } load(o) { if (o?.caught) this.caught = new Set(o.caught.filter(i => i < drops.length)); }
  retry() { this.enter('lost'); this.event('lost'); }
  jump() { if (this.mode === 'ride') { const r = this.ride; if (this.modeAge > 0.35) r.press = true; return; } if (this.mode === 'cast') { if (this.modeAge > 0.5) this.modeAge = max(this.modeAge, 5.1); return; } if (this.mode !== 'run') return; if (this.ground || this.coyote > 0) this.jumpQ = 0.13; else if (this.form !== 4 && !this.floated) { this.form = 4; this.floatT = 1.7; this.floated = true; this.vy = max(this.vy, 3.4); this.event('float'); this.event('morph', 4); } else if (this.form === 4) { this.form = 0; this.event('morph', 0); } else this.jumpQ = 0.13; }
  shape(f) { if (this.mode === 'ride') { this.jump(); return; } if (this.mode !== 'run') return; this.form = this.form === f ? 0 : f; this.event('morph', this.form); }
  spin() { if (this.mode !== 'run' || this.spinC > 0) return; this.spinT = 0.34; this.spinC = 0.5; this.event('spin'); if (!this.ground) { const l = hypot(this.vx, this.vs) || 1; this.vx = this.vx / l * 11; this.vs = this.vs / l * 11; this.vy = max(this.vy, 1.5); } }
  flip() { if (this.mode === 'ride' || this.mode === 'cast') { this.jump(); return; } this.event('lens'); }
  // --- What holds him
  live(d) { return d.kind !== 'rung' || this.count > d.i; }
  inside(d, x, s, m = 0) { return d.r ? (x - d.x) ** 2 + (s - d.s) ** 2 < (d.r + m) ** 2 : abs(x - d.x) < d.w / 2 + m && abs(s - d.s) < d.d / 2 + m; }
  surface(x, s, up) { let b = null; for (const d of parts.decks) if (d.y <= this.y + up && (!b || d.y > b.y) && this.live(d) && this.inside(d, x, s, 0.12)) b = d; return b; }
  push(d, m = RAD) { // out of the side of a deck
    if (d.r) { const x = this.x - d.x, s = this.s - d.s, l = hypot(x, s) || 1, q = d.r + m; if (l < q) { const nx = x / l, ns = s / l, v = this.vx * nx + this.vs * ns; this.x = d.x + nx * q; this.s = d.s + ns * q; if (v < 0) { this.vx -= nx * v; this.vs -= ns * v; } } return; }
    const x = this.x - d.x, s = this.s - d.s, hx = d.w / 2 + m, hs = d.d / 2 + m; if (abs(x) >= hx || abs(s) >= hs) return; if (hx - abs(x) < hs - abs(s)) { this.x = d.x + sign(x || 1) * hx; if (this.vx * x < 0) this.vx = 0; } else { this.s = d.s + sign(s || 1) * hs; if (this.vs * s < 0) this.vs = 0; }
  }
  sides() {
    for (const d of parts.decks) if (this.live(d) && this.y < d.y - LIP && this.y + TALL * 0.9 > d.y - d.h) { if (this.vy > 0 && this.y + TALL * 0.6 < d.y - d.h && this.inside(d, this.x, this.s)) { this.vy = 0; this.y = min(this.y, d.y - d.h - TALL * 0.9); continue; } this.push(d); }
    for (const w of WORLDS) if (this.y > w.y - 1 && this.y < w.y + 11.5) this.push({ x: w.x, s: w.s, r: 6.95 });
    if (this.y > SHELF.y - 2 || this.s > SHELF.s0) this.s = min(this.s, WALL - 1); this.x = clamp(this.x, -60, 60); this.s = clamp(this.s, -40, WALL - 1);
  }
  step(dt, input) {
    this.t += dt; this.trainT = (this.trainT || 0) + dt; this.modeAge += dt; this.noticeT = max(0, this.noticeT - dt);
    if (this.mode === 'lost') { if (this.modeAge > 0.55) { const q = this.safe; this.place(q.x, q.s, q.y); this.enter('run'); this.event('return'); } return; }
    if (this.mode === 'ride') { this.rideStep(dt, input); return; }
    if (this.mode === 'cast') { const n = this.castN; if (this.modeAge > 5.4) { this.enter('run'); this.event('castEnd', n); } this.vx = this.vs = 0; return; }
    this.runTime += dt; for (const k of ['jumpQ', 'coyote', 'inv', 'spinT', 'spinC', 'stun']) this[k] = max(0, this[k] - dt);
    if (this.queue.length && this.ground && this.modeAge > 0.9) { this.castN = this.queue.shift(); this.form = 0; this.enter('cast'); this.event('cast', this.castN); return; }
    if (this.form === 4 && (this.floatT -= dt) <= 0) { this.form = 0; this.event('morph', 0); }
    if (this.ground) this.coyote = 0.11;
    if (this.jumpQ && this.coyote) { if (this.form === 1) { this.form = 0; this.event('morph', 0); } this.vy = [11, 11, 15, 9.6, 11][this.form]; this.ground = null; this.coyote = this.jumpQ = this.air = 0; this.jumping = true; this.event('jump'); }
    // the river carries him along when he is melted (or a ball)
    let run = null; if (this.ground?.id === 'bench' && (this.form === 1 || this.form === 3)) run = this.flow(); this.flowing = !!run;
    const mag = hypot(input.x, input.s), sp = [8.2, run ? 14.5 : 7.4, 6.4, 11.5, 7][this.form] / max(1, mag), acc = (this.ground ? this.form === 3 ? 32 : 76 : 38) * dt; let mx = input.x * sp, ms = input.s * sp; if (run && mag > 0.2) { const k = (input.x * run.tx + input.s * run.ts) / mag; mx = mix(mx, run.tx * 14.5 * sign(k) - run.off * 3 * run.nx, abs(k) * 0.55); ms = mix(ms, run.ts * 14.5 * sign(k) - run.off * 3 * run.ns, abs(k) * 0.55); }
    this.vx = near(this.vx, mx, acc); this.vs = near(this.vs, ms, acc); const speed = hypot(this.vx, this.vs); if (speed > 0.15) { this.yaw += ang(atan2(this.vx, -this.vs), this.yaw) * -Math.expm1(-dt * 20); this.roll += dt * speed / 0.46; if (this.ground) this.phase += speed * dt * TAU / (1.12 + 1.55 * min(1, speed / 7)); }
    this.x += this.vx * dt; this.s += this.vs * dt; this.sides(); const was = this.ground, prev = this.y; this.vy -= G * dt; if (this.form === 4) this.vy = max(this.vy, -1.6); this.y += this.vy * dt;
    const d = this.surface(this.x, this.s, LIP + max(0, prev - this.y)), rides = was && d && abs(d.y - prev) < LIP;
    if (d && (rides && this.vy <= 0 || this.vy <= 0 && prev >= d.y - LIP && this.y <= d.y + 1e-4)) this.arrive(d, -this.vy); else { this.ground = null; this.air += dt; }
    if (this.y < (abs(this.x) < 15 && this.s < -13 && this.s > -29 ? -12 : -9)) { this.deaths++; this.enter('lost'); this.event('lost'); return; }
    drops.forEach((q, i) => { if (!this.caught.has(i) && abs(q.x - this.x) < 1 && abs(q.s - this.s) < 1 && abs(q.y - 0.5 - this.y) < 1.1) { this.caught.add(i); this.event('drop', q); } });
    this.gates(input);
  }
  arrive(d, v) { this.y = d.y; if (d.bounce && this.vy <= 0 && this.air > 0.05) { this.vy = d.bounce; this.ground = null; this.air = 0; this.jumping = true; this.floated = false; if (this.form === 1) this.form = 0; this.event('bounce', d); return; } if (this.air > 0.12 && v > 2) this.event('land', min(1, v / 14)); this.vy = 0; this.ground = d; this.air = 0; this.jumping = this.floated = false; if (this.form === 4) { this.form = 0; this.event('morph', 0); } if (['bench', 'shelf', 'rafter', 'drawer'].includes(d.kind) && abs(this.x) < 44 && (d.kind !== 'bench' || this.s > -12)) this.safe = { x: this.x, s: this.s, y: d.y }; if (d.kind === 'rafter' && !this.told) { this.told = true; this.event('overhead'); } }
  flow() { let b = null, bl = 1e9; for (let i = 0; i < RIVER.length - 1; i++) { const a = RIVER[i], c = RIVER[i + 1], tx = c[0] - a[0], ts = c[1] - a[1], l = hypot(tx, ts), k = clamp(((this.x - a[0]) * tx + (this.s - a[1]) * ts) / (l * l)), px = a[0] + tx * k, ps = a[1] + ts * k, e = hypot(this.x - px, this.s - ps); if (e < bl) { bl = e; b = { tx: tx / l, ts: ts / l, nx: -ts / l, ns: tx / l, off: (this.x - px) * -ts / l + (this.s - ps) * tx / l, w: mix(a[2], c[2], k) }; } } return bl < b.w + 0.5 ? b : null; }
  // --- The rings in front of the worlds
  gates() {
    this.mouth = null; let bl = 5.2; for (const w of WORLDS) { const l = hypot(this.x - w.mx, this.s - w.ms); if (abs(this.y - w.y) > 1.6) continue; if (l < bl) { bl = l; this.mouth = w; } } const w = this.mouth; if (this.shut) { const q = world(this.shut); if (!q || hypot(this.x - q.mx, this.s - q.ms) > 2.2) this.shut = 0; } if (w) this.last = w.n;
    if (w && bl < 1.15 && this.shut !== w.n && this.y < w.y + 0.5) { const o = this.info(w.n); if (!o.open) { if (!this.stun) { this.stun = 0.7; const l = max(0.1, bl); this.vx = (this.x - w.mx) / l * 7; this.vs = (this.s - w.ms) / l * 7; this.vy = 5; this.ground = null; this.shut = w.n; this.event('sealed', w.n); this.say(o.why || 'Still cold', 2.6); } return; } this.begin(w); }
  }
  begin(w) {
    const n = w.n, sc = SCENES[n], c = cos(w.yaw), q = sin(w.yaw), X = this.x - w.x, Z = w.s - this.s; this.form = 0; this.ride = { n, w, sc, kind: sc.kind || 'film', A: [X * c - Z * q, this.y - w.y, X * q + Z * c], stage: 0, clk: n === 9 ? this.trainT || 0 : this.t, H: {}, cue: 0, work: 0, out: null, press: false }; this.vx = this.vs = this.vy = 0; this.enter('ride'); this.event('ride', this.ride);
  }
  go(tx, ts, ty, dt) { const x = this.x, s = this.s; this.x = tx; this.s = ts; this.y = ty; this.vx = (tx - x) / dt; this.vs = (ts - s) / dt; const v = hypot(this.vx, this.vs); if (v > 0.3) this.yaw += ang(atan2(this.vx, -this.vs), this.yaw) * -Math.expm1(-dt * 14); if (this.ground) this.phase += v / this.size * dt * TAU / 2.6; this.roll += v / this.size * dt / 0.46; }
  // One of the ten little films: he is an actor in it, and a press of the button brings the curtain
  rideStep(dt) {
    const r = this.ride, w = r.w, S = r.sc, H = r.H, t = this.modeAge; r.stage = t < LEAD ? 0 : 1; if (this.calm && t > 0.95 && r.out === null) r.out = t; r.clk = S.clock && t >= LEAD ? S.clock(t) : r.clk + dt * (S.rate ? S.rate(t) : 1);
    if (r.press && r.out === null || r.out === null && t >= S.T - SHUT) r.out = t; heroAt(w.n, t, H, r.A, r, r.clk); if (H.form !== this.form) { this.form = H.form; this.event('shape'); }
    this.size = H.size; this.ground = H.ground ? parts.decks[0] : null; const b = spot(w.n, H.x, H.y, H.z), far = hypot(b[0] - this.x, b[1] - this.s, b[2] - this.y); if (far > 0.6) { this.x = b[0]; this.s = b[1]; this.y = b[2]; r.cut = true; } else this.go(b[0], b[1], b[2], dt); if (H.yaw !== undefined) this.yaw = H.yaw + w.yaw; this.air = H.ground ? 0 : this.air + dt; this.vy = H.ground ? 0 : 1;
    if (r.out === null || t < r.out + 0.3) { while (r.cue < S.cues.length && t >= S.cues[r.cue][0]) this.event('cue', S.cues[r.cue++][1]); while (S.works && r.work < S.works.length && t >= S.works[r.work][0]) this.event('work', S.works[r.work++]); }
    if (r.out !== null && t > r.out + SHUT + 0.06 && !r.sent) { r.sent = true; this.event('enter', r.n); }
  }
  objective() {
    if (this.mode !== 'run') return '';
    const w = this.mouth; if (w) { const o = this.info(w.n); return o.open ? `${w.name}: step into the ring` : o.why || 'Still cold'; }
    if (this.ground?.kind === 'rafter') return 'The Overhead is asleep. Something up here is listening'; if (this.y > 14 && this.count < 10) return 'Every world you finish hangs one more weight'; if (this.y < -4) return 'Climb the spools back up';
    return this.runTime < 9 ? 'Pick a world. Walk into its brass ring' : '';
  }
}
