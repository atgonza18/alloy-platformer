// Midnight Orchard: the fight at the court in five acts. Rules only, no graphics here; what the pictures may read is written in BRIEF.md (fight contract).
// 1 She Wakes: gust, then the pear. 2 The Volley: tennis with a glowing pear. 3 Thorn Night: jump the vines, then the last pear. 4 The Briar: lure the arms, cut them, strike the heart. 5 The Moonflight: ride her, gather light, dive.
// Besides the contract: p.guard (moonlets that each take one blow in an act), p.fly.hop / swing (0..1), things[i].r, p.briar.round 0..2, p.briar.sweep null | {x, dir, k}.
import { H, HALF, END, floorY, clamp, smooth, fruit } from './trail.js';
import { path, onHer, FLY, RIDE, HEART } from './flight.js';
const { sin, cos, max, min, abs, hypot, atan2, PI, sign } = Math, TAU = PI * 2, near = (x, t, m) => x + clamp(t - x, -m, m), mix = (a, b, k) => a + (b - a) * k;
export const VINE = 0.9, REACH = 2.35, SLAM = 1.4, WIN = 5, HOME = { x: 0, s: END + 8.2, y: 4.35 };
const heartY = side => side > 0 ? 1.7 : H - 1.7, up = p => (p.y - floorY(p.side)) * p.side - HALF, free = p => p.mode === 'run' && !(p.sleep > 0), gap = (p, q) => hypot(p.x - q.x, p.s - q.s), hitting = p => p.spinT > 0 || p.form === 3 && hypot(p.vx, p.vs) > 4.5;
// Where the pear comes down, stroke after stroke: floor and ceiling in turn
const RINGS = [[-1.6, 266.6], [1.5, 267.4], [2.6, 265.6], [-2.4, 266.8], [0.2, 268.2], [1.8, 266], [-1.2, 267.6]], TIME = [1.95, 1.7, 1.52, 1.36, 1.24];
// Thorn Night. Each wave: [wait before it, [side: 1 his own | -1 the other, axis, dir, delay] ...]. Every wave can be jumped, or answered with a turn.
const WAVES = [[0.5, [1, 's', -1, 0]], [0.35, [1, 'x', 1, 0], [-1, 'x', -1, 0.25]], [0.35, [1, 's', -1, 0], [1, 's', -1, 0.95]], [0.35, [1, 'x', -1, 0], [-1, 'x', -1, 0], [1, 'x', 1, 1.0]], [0.35, [1, 's', -1, 0], [-1, 's', -1, 0.3], [1, 'x', -1, 1.0]]], FIELD = 6.6;
// What waits along the flight: [kind, k, u, side]. A wall of three hoops shuts one side of her: turn over.
export function course() {
  const out = [], put = (kind, k, u, side) => out.push({ k, u, side, kind, got: false, r: kind === 'light' ? 1.05 : kind === 'ring' ? 1.5 : 1.15 }), run = (k0, k1, n, u0, u1, side, wave = 0) => { for (let i = 0; i < n; i++) { const q = i / max(1, n - 1); put('light', k0 + (k1 - k0) * q, clamp(u0 + (u1 - u0) * q + wave * sin(q * TAU), -3.6, 3.6), side); } }, wall = (k, side) => { for (const u of [-2.7, 0, 2.7]) put('thorn', k, u, side); };
  run(0.075, 0.13, 6, 0, 0, 1); run(0.145, 0.2, 6, 0.6, 3, 1); put('ring', 0.215, 3, 1);
  run(0.235, 0.27, 4, 1.5, 0, 1); wall(0.3, 1); run(0.285, 0.36, 7, 0, 0, -1); put('ring', 0.375, 0, -1);
  put('thorn', 0.41, 0, -1); run(0.395, 0.44, 5, -2.6, -2.6, -1); wall(0.475, -1); run(0.462, 0.53, 7, -2, 1.8, 1); put('ring', 0.545, 1.8, 1);
  put('thorn', 0.575, 1.6, 1); put('thorn', 0.575, -0.6, 1); run(0.56, 0.6, 4, -2.8, -2.8, 1); put('thorn', 0.62, -2.4, 1); put('thorn', 0.62, 0, 1); run(0.612, 0.65, 4, 2.6, 2.6, 1);
  wall(0.685, 1); run(0.675, 0.725, 5, 2, 0, -1); wall(0.755, -1); run(0.745, 0.795, 5, 0, -1.5, 1); put('ring', 0.81, -1.5, 1);
  run(0.825, 0.925, 11, 0, 0, 1, 2.4); run(0.835, 0.925, 9, 0, 0, -1, -2.4); return out.sort((a, b) => a.k - b.k); }
const MOTH = { kind: 'moth', layer: 'grove', area: 'road', x: 0, s: END, y: 0, r: 4, side: 1, h: 0 };

export function armVesper(Trail) {
  const T = Trail.prototype; if (T.briared) return Trail; T.briared = true; const base = {}; for (const k of ['reset', 'plan', 'vesper', 'step', 'hurt', 'jump', 'flip', 'spin', 'shape', 'objective', 'save', 'load', 'warp']) base[k] = T[k];
  const court = Trail.parts.decks.find(d => d.kind === 'court' && d.side === 1);
  const clear = p => { p.v5 = p.volley = p.briar = p.fly = p.lock = p.gust = null; p.vines = []; p.queue = []; p.a = 0; p.pause = 0; p.guard = 0; };
  const ease = p => min(2, max(0, (p.lost5?.[p.v5?.act] || 0) - 1)), slow = p => 1 + 0.2 * ease(p); // after two losses in one act it gets kinder
  Object.assign(T, {
    reset() { this.lost5 = [0, 0, 0, 0, 0, 0]; this.act5 = 0; clear(this); base.reset.call(this); clear(this); },
    save() { const o = base.save.call(this); if (this.v5 && !this.won) o.fight = this.v5.act; return o; },
    load(o) { this.want5 = Number.isInteger(o?.fight) ? clamp(o.fight, 1, 5) : 0; const r = base.load.call(this, o); if (this.boss && this.want5 && this.v5) this.startAct(this.want5); this.want5 = 0; return r; },
    warp(id) { const r = base.warp.call(this, id); if (r) clear(this); return r; },
    // The court calls this when he arrives and each time he comes back to it.
    plan() { if (this.won) return; const act = this.v5?.act || this.act5 || min(4, this.lit + 1); if (this.full && this.v5) { this.lost5[act]++; if (this.lost5[act] === 2) this.say('She goes easier on you now', 2.2); } this.full = false; this.startAct(act, true); },
    startAct(act, back) {
      const was = this.v5, blows = back && act === 4 && this.lost5[act] > 1 ? this.briar?.hits || 0 : 0, far = back && was && this.lost5[act] > 1 ? max(0, this.step5 - 1) : 0; clear(this); this.age = 0; this.act5 = act; this.lit = min(3, act - 1); this.v5 = { act, t: 0 }; this.step5 = far; this.pears = false; this.wait5 = act === 1 ? 1.1 : 0.7; this.pause = 1; this.guard = (this.saved.size >> 2) + min(2, max(0, this.lost5[act] - 1)); this.boss = true; this.sleep = 0;
      if (was && !back) { const h = this.hp; this.hp = 3; this.event('checkpoint', h < 3 || true); }
      if (act === 1) this.queue = [1, 1, 1]; if (act === 2) this.volley = null, this.rally = { n: 0, i: 0, miss: 0 };
      if (act === 4) this.briar = { state: 'come', t: 0, x: 0, s: END + 17, y: HEART.y, hot: 0, hurt: 1, hits: 0, open: 0, grip: 0, broken: 0, round: 0, slams: 0, sweep: null, miss: 0, side: 1, arms: [0, 1, 2].map(i => ({ x: (i - 1) * 3, s: END + 7, side: i % 2 ? -1 : 1, k: 0, warn: 0, stuck: 0, cut: 0, on: false })) }; if (blows) { const b = this.briar; b.hits = b.round = min(2, blows); b.hurt = [1, 0.7, 0.4][b.hits]; this.say('Your blows still count', 2); }
      if (act === 5) { this.briar = { state: 'break', t: 0, x: 0, s: HEART.s, y: HEART.y, hot: 0, hurt: 0.12, hits: 3, open: 0.3, grip: 0, broken: 0, round: 2, sweep: null, miss: 0, side: 1, arms: [0, 1, 2].map(i => ({ x: (i - 1) * 3, s: END + 7, side: i % 2 ? -1 : 1, k: 0, warn: 0, stuck: 0, cut: 1, on: false })) }; this.mount(); }
      this.event('v5:act', { act, back: !!back && !!was }); if (act === 4) this.event('briar:come', this.briar);
    },
    vesper(dt) { if (!this.boss || this.won) return; if (!this.v5) this.plan(); this.v5.t += dt; this.age += dt; [0, this.gusts, this.rallies, this.thorns, this.bramble][this.v5.act]?.call(this, dt); },
    // A moonlet he brought home takes a blow for him.
    hurt(dx, ds) { if (this.boss && this.guard > 0 && this.inv <= 0 && this.mode === 'run') { this.guard--; this.inv = 1.3; this.event('moonlet:guard', { x: this.x, s: this.s, y: this.y, left: this.guard }); this.say(this.saved.size > 3 ? 'A moonlet took the blow' : 'Her light took the blow', 1.6); return false; } return base.hurt.call(this, dx, ds); },

    // ---------------- One: two gusts, then the first pear
    gusts(dt) {
      if (this.wait5 > 0) { this.wait5 -= dt; return; }
      if (this.gust) { const g = this.gust; g.t += dt; if (g.t >= g.lead && !g.fired) { g.fired = true; this.event('gust', g); }
        if (g.fired && !g.hit && g.t < g.lead + 0.5) { const front = END + 7 - (g.t - g.lead) / 0.5 * 14; if (abs(this.s - front) < 1.5 && (this.y - floorY(g.side)) * g.side < 2.7) { g.hit = true; this.hurt(0, -1); } }
        if (g.t > g.lead + 0.7) { this.gust = null; if (!this.queue.length) { this.pause = 0; } } return; }
      if (this.queue.length) { this.queue.pop(); this.gust = { side: this.side, t: 0, lead: (1.12 + 0.03 * this.saved.size) * slow(this) }; this.event('warn', this.gust); return; }
      this.pear(dt, 1.2); },
    // A pear: stand in its ring until she sees it, then turn over as the pollen falls.
    pear(dt, lead) { const f = this.lock || fruit[min(2, this.lit)], r = gap(this, f), inside = this.side === f.side && r < 1.75 && (this.ground || this.a > 0.05); this.pause = 0; lead *= slow(this);
      if (!this.lock) { this.a = inside ? clamp(this.a + dt / (0.42 - 0.025 * this.saved.size)) : max(0, this.a - 3 * dt); if (this.a >= 1) { this.lock = { ...f, lead, t: 0 }; this.event('lock'); } return; }
      const k = this.lock; k.t += dt; if (k.t >= lead && !k.fired) { k.fired = true; this.event('dust'); }
      if (k.t >= lead + 0.48 && !k.hit) { k.hit = true; if (this.side !== f.side && (this.y - floorY(f.side)) * f.side > 2.3) { this.lit++; this.event('lit', this.lit); k.won = true; } else { this.sleep = 0.55; this.event('sleep'); this.say('Too late. Flip the moment the ring turns gold', 2); } }
      if (k.t > lead + (k.won ? 1.0 : 0.95)) { const w = k.won; this.lock = null; this.a = 0; if (w) this.startAct(this.v5.act + 1); } },

    // ---------------- Two: the rally
    ringAt(i) { const [x, s] = RINGS[i % RINGS.length]; return { x, s, side: i % 2 ? -1 : 1, r: 1.7 + 0.05 * this.saved.size + 0.25 * ease(this) }; },
    toss() { const R = this.rally, n = R.n; this.volley = { x: HOME.x, s: HOME.s - 1.2, y: HOME.y, side: R.ring.side, k: 0, n, to: 'him', hot: n / WIN, ring: R.ring, from: [HOME.x, HOME.s - 1.2, HOME.y], T: TIME[min(n, 4)] * slow(this) * (1 + 0.12 * min(2, R.miss >> 1)) }; this.event('volley:toss', this.volley); },
    rallies(dt) {
      const R = this.rally; this.pause = 1; R.ring ||= this.ringAt(R.i);
      if (!this.volley) { if (R.show !== R.ring) { R.show = R.ring; } this.wait5 -= dt; if (this.wait5 <= 0) this.toss(); return; }
      const v = this.volley, r = v.ring; v.k += dt / v.T; const k = min(1, v.k), q = 1 - k;
      if (v.to === 'him') { const y1 = floorY(r.side) + r.side * (HALF + 0.15); v.x = mix(v.from[0], r.x, k); v.s = mix(v.from[1], r.s, k); v.y = mix(v.from[2], y1, k * k) + r.side * 0.7 * 4 * k * q;
        const left = (1 - v.k) * v.T, near3 = gap(this, r) < r.r + 0.75, close = hypot(this.x - v.x, this.s - v.s, this.y - v.y) < 2.7;
        if (free(this) && this.side === r.side && near3 && left < 0.36 * slow(this) && (close || left < 0.14) && hitting(this)) { const n = ++R.n; v.n = n; v.hot = n / WIN; v.to = 'her'; v.k = 0; v.T = n === WIN ? 0.75 : 0.62 - 0.03 * n; v.from = [v.x, v.s, v.y]; this.inv = max(this.inv, 0.3); this.event('volley:hit', { n, x: v.x, s: v.s, y: v.y }); R.i++; R.ring = v.ring = n < WIN ? this.ringAt(R.i) : v.ring; v.side = v.ring.side; return; }
        if (v.k >= 1 + 0.1 / v.T) { this.event('volley:miss', { x: v.x, s: v.s, y: v.y, side: r.side }); if (free(this) && this.side === r.side && gap(this, r) < 2.3 && up(this) < 1.6) this.hurt(this.x - v.x || 0.1, this.s - v.s || -0.1); R.miss++; R.i++; R.ring = this.ringAt(R.i); this.volley = null; this.wait5 = 0.6; if (R.miss < 3) this.say('Strike as it lands in the ring', 1.8); } }
      else { const w = R.n >= WIN, f = fruit[1], tx = w ? f.x : HOME.x, ts = w ? f.s : HOME.s - 1.2, ty = w ? H - 1.5 : HOME.y; v.x = mix(v.from[0], tx, k); v.s = mix(v.from[1], ts, k); v.y = mix(v.from[2], ty, k) + (w ? 0.6 : 0.4) * 4 * k * q;
        if (v.k >= 1) { if (w) { if (!R.won) { R.won = 1; this.lit = 2; this.event('volley:win', { x: tx, s: ts, y: ty }); this.event('lit', 2); } if (v.k > 1 + 0.9 / v.T) this.startAct(3); } else { this.toss(); } } } },

    // ---------------- Three: thorns over floor and ceiling, then the last pear
    vine(side, axis, dir, delay = 0) { this.vines.push({ side, axis, dir, x: axis === 'x' ? -dir * FIELD : 0, s: axis === 's' ? END - dir * FIELD : END, k: 0, warn: 0, h: VINE, t: -delay, hit: false }); },
    sweep3(dt, tell, cross) { let n = 0; for (const v of this.vines) { const a = v.t; v.t += dt; if (v.t < 0) { n++; continue; } if (a <= 0) this.event('vine:warn', v); v.warn = clamp(v.t / tell); if (a < tell && v.t >= tell) this.event('vine:go', v); v.k = clamp((v.t - tell) / cross); const at = -v.dir * FIELD + v.dir * 2 * FIELD * v.k; if (v.axis === 's') v.s = END + at; else v.x = at;
        if (v.k > 0 && v.k < 1) { const d = v.axis === 's' ? this.s - v.s : this.x - v.x; if (!v.hit && this.side === v.side && abs(d) < 0.44 && up(this) < v.h - 0.12 && this.mode === 'run') { v.hit = true; this.hurt(v.axis === 'x' ? v.dir : 0, v.axis === 's' ? v.dir : 0); } }
        if (v.k < 0.68) n++; } for (let i = this.vines.length; i--;) if (this.vines[i].k >= 1) this.vines.splice(i, 1); return n; },
    thorns(dt) {
      const tell = 0.95 * slow(this), cross = 2.15 * slow(this), busy = this.sweep3(dt, tell, cross); this.pause = 1;
      if (this.step5 < WAVES.length) { if (busy) return; if (this.wait5 > 0) { this.wait5 -= dt; return; } const [, ...w] = WAVES[this.step5++]; for (const [side, axis, dir, d] of w) this.vine(this.side * side, axis, dir, d); this.wait5 = WAVES[this.step5]?.[0] ?? 0.3; if (this.step5 === 1) this.say('Jump the vine', 1.6); return; }
      if (busy && !this.pears) return; this.pears = true; this.pear(dt, 1.1); if (this.v5.act !== 3) { this.pears = false; return; }
      // while he waits for her eye, one more vine now and then
      if (!this.lock && !busy && this.side === fruit[2].side) { this.wait5 -= dt; if (this.wait5 <= 0) { this.vine(1, 'x', this.x > 0 ? -1 : 1); this.wait5 = 1.4; } } },

    // ---------------- Four: the Briar. Three rounds: one arm; two, on floor and ceiling; three, the last one sweeps
    goB(st) { const b = this.briar; b.state = st; b.t = 0; },
    aimB() { const b = this.briar, p = this, last = b.slams > min(1, b.round) || b.miss > 0 || b.arms.some(a => a.cut); b.side = p.side; b.last = last; b.arms.forEach((a, i) => { a.on = i <= (last ? b.round : max(0, b.round - 1)) && !a.cut; a.warn = a.stuck = a.k = 0; a.side = i === 0 ? p.side : i === 1 ? -p.side : p.side; }); this.goB('wind'); this.event('briar:wind', b); },
    bramble(dt) {
      const b = this.briar, p = this, K = slow(this), st = b.state, go = s => this.goB(s); b.t += dt; const t = b.t; this.pause = 1; b.hot = near(b.hot, st === 'wind' || st === 'slam' ? 1 : st === 'open' ? 0.6 : 0.15, dt * 2.5); b.grip = near(b.grip, st === 'come' && t < 1.1 || st === 'break' ? 0 : 1, dt * 1.8); b.open = near(b.open, st === 'open' || st === 'break' ? 1 : 0, dt * 4);
      const home = st !== 'open' && st !== 'break', hy = HEART.y + 0.25 * sin(p.t * 1.3); if (home) { b.x = near(b.x, 0.5 * sin(p.t * 0.7), dt * 6); b.s = near(b.s, HEART.s, dt * (st === 'come' ? 6.5 : 8)); b.y = near(b.y, hy, dt * 8); }
      if (st === 'come') { if (t > 1.9) { this.say('Lure the arm down, then strike it', 2.4); this.aimB(); } }
      else if (st === 'hover') { for (const a of b.arms) { a.k = near(a.k, 0, dt * 3); a.stuck = a.warn = 0; } if (t > 0.35) this.aimB(); }
      else if (st === 'wind') { const F = (!b.last ? 0.8 : b.round ? 0.95 : 0.85) * K, L = 0.46; for (const [i, a] of b.arms.entries()) { if (!a.on) continue; a.warn = clamp(t / (F + L)); a.k = -0.0; if (t < F) { let tx = p.x, ts = p.s; if (i === 1) { tx = p.x; ts = p.s; } if (i === 2) { tx = (b.side3 ||= p.x > 0 ? -1 : 1) * 5.2; ts = clamp(p.s, END - 3, END + 3); } a.x = near(a.x, tx, 12 * dt); a.s = near(a.s, ts, 12 * dt); const q = hypot(a.x, a.s - END); if (q > 5.5) { a.x *= 5.5 / q; a.s = END + (a.s - END) * 5.5 / q; } } } if (t > F + L) { go('slam'); this.event('briar:slam', b); } }
      else if (st === 'slam') { let sweep = false; for (const [i, a] of b.arms.entries()) { if (!a.on) continue; a.k = clamp(t / 0.13); a.warn = 1; if (t - dt < 0.13 && t >= 0.13 && p.side === a.side && gap(p, a) < SLAM && up(p) < 1.9 && p.mode === 'run') this.hurt(p.x - a.x || 0.1, p.s - a.s || -0.1);
          if (i === 2) { sweep = true; const w = b.sweep ||= { x: a.x, dir: -b.side3, k: 0, hit: false }; if (t > 0.55 * K) { if (!w.go) { w.go = true; this.event('vine:go', a); } w.k = clamp((t - 0.55 * K) / (1.5 * K)); a.x = w.x + w.dir * 10.4 * w.k; if (!w.hit && w.k < 1 && p.side === a.side && abs(p.x - a.x) < 0.6 && up(p) < 0.85 && p.mode === 'run') { w.hit = true; this.hurt(w.dir, 0); } } } }
        if (!b.last && t > 0.32) { b.slams++; go('hover'); this.event('briar:rise', b); return; } if (b.last && t > (sweep ? 2.1 * K + 0.08 : 0.2)) { go('stuck'); for (const a of b.arms) if (a.on) { a.stuck = 1; a.warn = 0; } b.sweep = null; b.side3 = 0; this.event('briar:stuck', b); if (!b.round && !b.miss) this.say('It is stuck. Strike it', 1.8); } }
      else if (st === 'stuck') { let left = 0; for (const a of b.arms) { if (!a.on || a.cut) { a.k = a.cut ? near(a.k, 0, dt * 2.5) : a.k; continue; } if (free(p) && t > 0.06 && p.side === a.side && gap(p, a) < REACH && up(p) < 2.4 && hitting(p)) { a.cut = 1; a.stuck = 0; b.hurtT = 1; this.inv = max(this.inv, 0.5); this.event('briar:cut', { n: b.arms.filter(q => q.on && q.cut).length, x: a.x, s: a.s, side: a.side }); } else left++; }
        if (!left) { b.side = p.side; go('open'); this.event('briar:open', b); return; } if (t > (2.6 + 1.5 * (left - 1) + 0.8 * min(2, b.miss)) * K) { b.miss++; go('hover'); } }
      else if (st === 'open') { for (const a of b.arms) a.k = near(a.k, 0, dt * 2.5); b.x = near(b.x, clamp(p.x, -2.4, 2.4), dt * 1.6); b.s = near(b.s, END + 6.3, dt * 12); b.y = near(b.y, heartY(b.side), dt * 9);
        if (free(p) && t > 0.35 && hypot(p.x - b.x, p.s - b.s, p.y - b.y) < REACH + 0.5 && hitting(p)) { b.hits++; b.hurt = [1, 0.7, 0.4, 0.12][b.hits]; b.miss = 0; this.inv = max(this.inv, 1); p.vx = (p.x - b.x) * 1.5; p.vs = -7; this.event('briar:hit', { n: b.hits, x: b.x, s: b.s, y: b.y }); this.heal5(); if (b.hits >= 3) { go('break'); this.event('briar:break', b); return; } b.round = b.hits; b.slams = 0; for (const a of b.arms) a.cut = 0; go('rise'); this.say(b.round === 1 ? 'Two arms now. Floor and ceiling' : 'Three. The last one sweeps: jump it', 2.4); return; }
        if (t > (3.9 + 0.8 * min(2, b.miss)) * K) { b.miss++; for (const a of b.arms) a.cut = 0; go('rise'); } }
      else if (st === 'rise') { for (const a of b.arms) a.k = near(a.k, 0, dt * 3); if (t > 0.8) this.aimB(); }
      else if (st === 'break') { for (const a of b.arms) { a.k = near(a.k, 0, dt * 2); a.cut = 1; } b.s = near(b.s, HEART.s + 0.6 * sin(t * 30) * (1 - clamp(t)), dt * 9); b.y = near(b.y, HEART.y, dt * 5); if (t > 1.3) this.startAct(5); } },
    heal5() { if (this.hp < 3) { this.hp++; this.event('checkpoint', true); } },

    // ---------------- Five: the Moonflight
    mount() { this.enter('ride'); this.form = 0; this.vx = this.vs = this.vy = 0; this.sleep = this.spinT = this.turn = 0; this.jumping = this.floated = false; this.crossing = null; this.fly = { phase: 'mount', t: 0, k: 0, ...HOME, yaw: 0, pitch: 0, bank: 0, u: 0, uv: 0, side: 1, hop: 0, hv: 0, swing: this.side > 0 ? 0 : 1, light: 0, n: 0, thorns: 0, things: course(), from: [this.x, this.s, this.y, this.side], next: 0 }; this.fly.goal = this.fly.things.filter(q => q.kind === 'light').length * 0.85; this.event('fly:mount', this.fly); },
    act5Press() { const f = this.fly; if (f && f.phase === 'dive' && !f.off) f.off = true; },
    jump() { if (this.mode !== 'ride') return base.jump.call(this); const f = this.fly; if (!f) return; if (f.phase === 'dive') return this.act5Press(); if (f.phase === 'fly' && f.hop <= 0 && !f.hv) { f.hv = 8.4; this.event('jump'); } },
    flip() { if (this.mode !== 'ride') return base.flip.call(this); const f = this.fly; if (!f) return; if (f.phase === 'dive') return this.act5Press(); if (f.phase !== 'fly' || this.cool > 0) return; this.cool = 0.3; this.turn = 0.46; f.way = f.u < 0 ? -1 : 1; f.side *= -1; this.side = f.side; this.event('flip'); this.event('fly:turn', f); },
    spin() { if (this.mode !== 'ride') return base.spin.call(this); const f = this.fly; if (!f) return; if (f.phase === 'dive') return this.act5Press(); if (f.phase !== 'fly' || this.spinC > 0) return; this.spinT = 0.34; this.spinC = 0.58; this.event('spin'); },
    shape(n) { if (this.mode !== 'ride') return base.shape.call(this, n); this.act5Press(); },
    step(dt, input) {
      if (this.mode !== 'ride') return base.step.call(this, dt, input); if (!this.fly) { this.enter('run'); return; }
      this.t += dt; this.modeAge += dt; this.runTime += dt; this.noticeT = max(0, this.noticeT - dt); this.move(); for (const k of ['cool', 'turn', 'spinT', 'spinC', 'inv']) this[k] = max(0, (this[k] || 0) - dt); this.v5.t += dt; this.age += dt;
      const p = this, f = this.fly, b = this.briar, L = input.look || 0, side = clamp((input.x || 0) * cos(L) + (input.s || 0) * sin(L), -1, 1), at = p.at5 ||= {}; f.t += dt; b.t += dt;
      // Him on her: sideways, a small hop, and round her to the other side
      const steer = f.phase === 'fly' || f.phase === 'dive' && !f.go; f.uv = near(f.uv, steer ? side * 6.6 : 0, dt * 34); f.u += f.uv * dt; if (abs(f.u) > 3.6) { f.u = 3.6 * sign(f.u); f.uv = 0; } if (f.hv || f.hop > 0) { f.hop += f.hv * dt; f.hv -= 24 * dt; if (f.hop <= 0) { f.hop = f.hv = 0; this.event('land', 0.3); } } f.swing = near(f.swing, f.side > 0 ? 0 : 1, dt / 0.3);
      const seat = () => { const a = PI * smooth(f.swing); onHer(f, f.u + 1.5 * sin(a) * (f.way || 1), 1, at, cos(a) * (RIDE + f.hop)); return at; }, pose = () => { p.x = at.x; p.s = at.s; p.y = at.y; p.yaw = f.yaw - 0.55 * f.uv / 6.6; p.ground = f.hop > 0 ? null : MOTH; p.vx = -cos(f.yaw) * f.uv; p.vs = -sin(f.yaw) * f.uv; p.phase += dt * abs(f.uv) * 3; MOTH.x = p.x; MOTH.s = p.s; MOTH.side = f.side; MOTH.y = p.y - f.side * HALF; };
      const fly = k => { path(k, f); };
      if (f.phase === 'mount') { const q = smooth(f.t / 1.1); path(0, at); const y0 = at.y, w = at.yaw; f.x = mix(HOME.x, at.x, q); f.s = mix(HOME.s, at.s, q); f.y = mix(HOME.y, y0, q) + 1.2 * sin(q * PI); f.yaw = w * smooth(f.t / 1.3); f.pitch = at.pitch * q * 0.6; f.bank = 0.35 * sin(q * PI);
        const [x, s, y, sd] = f.from, j = smooth((f.t - 0.35) / 0.95); if (f.t > 0.8) { f.side = p.side = 1; } f.swing = 0; seat(); at.x = mix(x, at.x, j); at.s = mix(s, at.s, j); at.y = mix(y, at.y, j) + sd * 1.1 * sin(j * PI) * (sd > 0 ? 1 : 0); pose(); p.ground = j > 0 && j < 1 ? null : MOTH; if (f.t > 1.45) { f.phase = 'fly'; f.t = 0; this.event('fly:go', f); this.say('Steer to the moonlight', 2.4); } }
      else if (f.phase === 'fly') { const v = min(1, 0.35 + f.t * 0.7) / FLY; f.k = min(1, f.k + dt * v); fly(f.k); f.pitch *= min(1, 0.6 + f.t); f.bank *= smooth(f.t); seat(); pose(); b.state = 'hover'; b.open = near(b.open, 0, dt); this.meet(); if (f.k >= 0.935) { f.phase = 'dive'; f.t = 0; f.off = f.go = false; f.wait = 0; this.event('fly:dive', f); b.state = 'open'; b.t = 0; } }
      else if (f.phase === 'dive') { b.open = near(b.open, 1, dt * 2); b.hot = near(b.hot, 1, dt); b.s = HEART.s; b.x = 0; b.y = HEART.y;
        if (!f.go) { f.k = min(0.972, f.k + dt * 0.5 / FLY); fly(f.k); seat(); pose(); if (f.off && f.t > 0.15 || f.t > 1.5) { f.go = true; f.t2 = 0; f.side = p.side = 1; f.from = [p.x, p.s, p.y]; p.form = 3; this.event('morph', 3); this.event('fly:leap', f); } }
        else { f.t2 += dt; const q = clamp(f.t2 / 1.05), e = q * q * (1.6 - 0.6 * q), [x, s, y] = f.from; f.k = min(1, f.k + dt * 0.9 / FLY); fly(f.k); p.ground = null; const ox = p.x, os = p.s; p.x = mix(x, HEART.x, e); p.s = mix(s, HEART.s, e); p.y = mix(y, HEART.y, e) + 2.2 * sin(q * PI) * (1 - q); p.vx = p.vs = 0; p.yaw = Math.round(f.yaw / TAU) * TAU; p.roll += dt * 26; if (q >= 1) { f.phase = 'hit'; f.t = 0; b.state = 'gone'; b.t = 0; b.hurt = 0; b.open = 1; f.off5 = [f.x, f.s, f.y, f.yaw, f.pitch]; this.event('fly:hit', { light: f.light, n: f.n }); this.event('briar:gone', b); } } }
      else { b.broken = clamp(b.t / 1.4); b.grip = 0; const q = smooth((f.phase === 'hit' ? f.t : f.t + 0.3) / 1.6), [x, s, y, w, h] = f.off5; f.x = mix(x, 1.5, q); f.s = mix(s, END + 11, q); f.y = mix(y, 6.4, q); f.yaw = mix(w, Math.round(w / TAU) * TAU, q); f.pitch = mix(h, 0, q); f.bank = near(f.bank, 0, dt); p.roll += dt * 14 * (1 - min(1, f.t));
        if (f.phase === 'hit') { p.x = HEART.x; p.s = HEART.s - f.t * 3; p.y = HEART.y; if (f.t > 0.3) { f.phase = 'land'; f.t = 0; f.from = [p.x, p.s, p.y]; } }
        else { const e = clamp(f.t / 0.75), [a, c, d] = f.from; p.x = a; p.s = mix(c, END + 0.5, e); p.y = mix(d, HALF, e * e) + 0.8 * 4 * e * (1 - e) * 0.6; p.vs = e < 1 ? -9 : 0; if (e >= 1 && !f.down) { f.down = true; p.form = 0; this.event('morph', 0); p.ground = court; p.side = 1; p.y = HALF; this.event('fly:land', f); this.event('land', 1); } if (f.t > 1.75) this.wake(); } }
    },
    // What he passes: light to gather, rings that sing, hoops of thorn. A thorn costs light, never a cell.
    meet() { const f = this.fly, l = f.things, D = 0.0042; while (f.next < l.length && l[f.next].k < f.k - D) f.next++;
      for (let i = f.next; i < l.length && l[i].k < f.k + D; i++) { const q = l[i]; if (q.got) continue; const on = f.swing < 0.45 ? 1 : f.swing > 0.55 ? -1 : 0, du = abs(q.u - f.u), R = q.kind === 'light' ? q.r + 0.09 * this.saved.size : q.r;
        if (q.kind === 'thorn') { if (abs(q.k - f.k) > 0.0014 || on !== q.side || du > R || f.hop > 0.75) continue; if (this.spinT > 0) { q.got = true; this.event('fly:cut', q); continue; } if (this.inv > 0) continue; q.got = true; this.inv = 1; f.thorns++; f.light = max(0, f.light - 0.1); f.uv = (f.u < q.u ? -1 : 1) * 5; this.event('fly:thorn', q); }
        else if (on === q.side && du < R) { q.got = true; f.n++; f.light = min(1, f.light + (q.kind === 'ring' ? 4 : 1) / f.goal); this.event(q.kind === 'ring' ? 'fly:ring' : 'fly:light', { n: f.n, light: f.light, k: q.k, u: q.u, side: q.side }); } } },
    wake() { const f = this.fly; this.moon5 = f.light; this.fly = null; this.volley = null; this.v5 = null; this.briar = null; this.vines = []; this.lit = 3; this.lock = null; this.form = 0; this.x = 0; this.s = END + 0.5; this.y = HALF; this.side = 1; this.ground = this.safe = this.checkpoint = court; this.vx = this.vs = this.vy = 0; this.won = true; this.act5 = 0; this.enter('dawn'); this.event('won'); this.mark('keeper'); },

    objective() {
      if (!this.boss || this.won || !this.v5) return base.objective.call(this); const p = this, a = this.v5.act, turn = (side, what, then) => p.side === side ? then : 'Flip to the ' + what;
      const pear = () => { if (p.lock) return p.lock.hit ? 'Wake the next one' : p.side === p.lock.side ? 'Flip now' : 'Stay clear of the pollen'; const f = fruit[p.lit]; return f ? turn(f.side, f.side > 0 ? 'stumps' : 'boughs', 'Stand in the ring by the ' + f.where + ' pear') : ''; };
      if (a === 1) return p.gust ? p.side === p.gust.side ? 'Flip away from the gold side' : 'Stay here until the gust passes' : p.queue.length || p.wait5 > 0 ? 'Watch her wings' : pear();
      if (a === 2) { const r = p.volley?.ring || p.rally?.ring; if (!r || p.rally.n >= WIN) return 'The second lantern wakes'; return p.side !== r.side ? 'Flip to the ring' : gap(p, r) > r.r ? 'Stand in the ring' : p.volley?.to === 'him' && p.volley.k > 0.5 ? 'Strike it back' : 'Wait for the pear'; }
      if (a === 3) { if (p.vines.some(v => v.side === p.side && v.t > 0 && (v.axis === 's' ? (p.s - v.s) : (p.x - v.x)) * v.dir > -0.4)) return 'Jump the vine'; return p.pears ? pear() : 'Mind the thorns'; }
      if (a === 4) { const b = p.briar, on = b.arms.filter(q => q.on && !q.cut); if (b.state === 'stuck') return on.some(q => q.side === p.side) ? 'Strike the stuck arm' : 'Flip to the stuck arm'; if (b.state === 'open') return p.side !== b.side ? 'Flip to the heart' : 'Strike the heart'; if (b.state === 'slam' && b.sweep) return p.side === b.arms[2].side ? 'Jump the thorn arm' : 'Watch the thorn arms'; if (b.state === 'wind' || b.state === 'slam') return on.some(q => q.side === p.side && gap(p, q) < SLAM + 0.3) ? 'Move out from under the thorns' : 'Watch the thorn arms'; return b.state === 'break' ? 'She is free' : 'The Briar'; }
      const f = p.fly; if (!f) return ''; if (f.phase === 'dive' && !f.go) return 'Dive'; if (f.phase !== 'fly') return f.phase === 'mount' ? 'Up you go' : ''; let wall = 0; for (let i = f.next; i < f.things.length && f.things[i].k < f.k + 0.045; i++) { const q = f.things[i]; if (q.kind === 'thorn' && q.side === f.side && abs(q.u - f.u) < 1.5) wall = 1; } return wall ? f.side > 0 ? 'Flip under the thorns' : 'Flip over the thorns' : 'Gather the moonlight';
    },
  });
  Trail.startAct = (p, act) => { const n = clamp(act | 0 || 1, 1, 5); p.owned = true; for (const k of [1, 2, 3]) p.lights.add(k); p.reached = END; p.checkpoint = p.safe = court; p.won = false; p.mode = 'run'; p.v5 = null; p.act5 = n; p.full = false; p.spawn(true); p.hp = 3; return p; };
  Trail.fruit ||= fruit; Trail.duelBot = duelBot; return Trail;
}

// Plays every act with his own buttons. A: where the presses go (a test puts slow and clumsy hands there).
export function duelBot(p, A = p) {
  const out = [0, 0], to = (x, s, k = 2.6) => { const dx = x - p.x, ds = s - p.s, l = hypot(dx, ds); if (l > 0.12) { const m = min(1, l * k); out[0] = dx / l * m; out[1] = ds / l * m; } return l; }; if (!p.v5 || p.won) return out; const a = p.v5.act, L = 0.6 * (A.lag || 0);
  if (a === 5) { const f = p.fly; if (!f || p.mode !== 'ride') return out; if (f.phase === 'dive') { if (f.t > 0.4) A.spin(); return out; } if (f.phase !== 'fly') return out;
    const soon = (d, test) => { for (let i = f.next; i < f.things.length && f.things[i].k < f.k + d; i++) if (!f.things[i].got && f.things[i].k > f.k && test(f.things[i])) return f.things[i]; return null; }, light = q => q.kind !== 'thorn', thorn = q => q.kind === 'thorn' && q.side === f.side;
    const wall = soon(0.03, q => thorn(q) && f.things.filter(o => o.k === q.k && o.side === q.side).length > 2), here = soon(0.022, q => light(q) && q.side === f.side), other = soon(0.05, q => light(q) && q.side !== f.side); if ((wall || !here && !soon(0.06, q => light(q) && q.side === f.side) && other) && !p.cool && !soon(0.028, q => q.kind === 'thorn' && q.side !== f.side)) A.flip();
    const g = soon(0.06, q => light(q) && q.side === f.side); let u = g ? g.u : 0; const t = soon(0.03, q => thorn(q) && abs(q.u - u) < 1.4); if (t && !wall) { let best = 9; for (const c of [-3.4, -1.4, 1.4, 3.4]) if (!f.things.some(q => q.k === t.k && q.side === f.side && q.kind === 'thorn' && abs(q.u - c) < 1.3) && abs(c - f.u) < best) { best = abs(c - f.u); u = c; } } out[0] = clamp((u - f.u) * 2.4, -1, 1); return out; }
  if (p.mode !== 'run') return out; const g = p.ground;
  const pear = () => { const f = fruit[p.lit]; if (!f) return; if (p.lock) { if (!p.lock.hit && p.side === p.lock.side && p.lock.t > p.lock.lead - 0.25 - L) A.flip(); else if (p.side === p.lock.side) to(f.x, f.s); } else if (p.side !== f.side) { if (g && to(f.x, f.s) < 0.8) A.flip(); } else to(f.x, f.s); };
  const vines = () => { for (const v of p.vines) if (v.side === p.side && v.k > 0 && v.k < 1) { const d = (v.axis === 's' ? p.s - v.s : p.x - v.x) * v.dir; if (d > 0 && d < 2 + 6.1 * L && g) A.jump(); } };
  if (a === 1) { if (p.gust) { if (p.side === p.gust.side && !p.gust.fired && p.gust.t > p.gust.lead * 0.5) A.flip(); else if (g) to(0, END); } else if (p.queue.length || p.wait5 > 0) to(0, END); else pear(); }
  else if (a === 2) { const r = p.volley?.ring || p.rally?.ring, v = p.volley; if (r && p.rally.n < WIN) { to(r.x, r.s); if (p.side !== r.side) { if (g) A.flip(); } else if (v?.to === 'him' && (1 - v.k) * v.T < 0.26 + L) A.spin(); } }
  else if (a === 3) { vines(); if (p.pears) pear(); else to(0, END - 0.5); }
  else if (a === 4) { const b = p.briar, on = b.arms.filter(q => q.on && !q.cut), mine = on.filter(q => q.side === p.side).sort((x, y) => gap(p, x) - gap(p, y))[0];
    if (b.state === 'wind' || b.state === 'slam') { const t = on[0] && b.arms[0].on ? b.arms[0] : mine; if (b.sweep?.go && b.arms[2].side === p.side && b.sweep.k < 1) { const d = (p.x - b.arms[2].x) * b.sweep.dir; if (d > 0 && d < 2.1 + 6.5 * L && g) A.jump(); } else if (mine && gap(p, mine) < SLAM + 0.7 && b.t > 0.85) { const q = b.arms.filter(o => o.on), dx = p.x - mine.x, ds = p.s - mine.s, c = hypot(p.x, p.s - END) > 3.5; if (c) to(0, END); else { const l = hypot(dx, ds); out[0] = l > 0.3 ? dx / l : 1; out[1] = l > 0.3 ? ds / l : 0; } } else if (b.state === 'wind' && b.t < 0.85) to(clamp(p.x, -2, 2), END - 1); }
    else if (b.state === 'stuck') { if (mine) { if (to(mine.x, mine.s) < 1.9) A.spin(); } else if (on[0]) { to(on[0].x, on[0].s); if (g) A.flip(); } }
    else if (b.state === 'open') { if (p.side !== b.side) { if (g) A.flip(); } else if (to(b.x, b.s - 1.2, 3) < 1.4 && b.t > 0.4) A.spin(); } else to(0, END); }
  return out;
}

// ===== What the fight says and sounds like. withFight(cfg) puts it round the level's own words (src/orchard/main.js).
const HOT = ['Jump the vine', 'Strike it back', 'Flip to the ring', 'Strike the stuck arm', 'Flip to the stuck arm', 'Jump the thorn arm', 'Move out from under the thorns', 'Strike the heart', 'Flip to the heart', 'Flip under the thorns', 'Flip over the thorns', 'Dive'];
const HIT = { 'gust': 0.03, 'volley:hit': 0.06, 'volley:win': 0.1, 'briar:slam': 0.05, 'briar:cut': 0.07, 'briar:hit': 0.12, 'briar:break': 0.16, 'fly:thorn': 0.05, 'fly:cut': 0.05, 'fly:hit': 0.2, 'fly:land': 0.06, 'lit': 0.05 };
const TITLES = [0, 0, ['The Volley', 'Strike the pear back to her'], ['Thorn Night', 'Something grows in the dark'], ['The Briar', 'Its thorns are in her wings'], ['The Moonflight', 'She lifts you over the orchard']];
// The bar on top: her three lanterns, then the Briar's three wounds, then the light he gathers.
function bar(kind, p, n = 0) { const box = globalThis.document?.querySelector('#boss-bar'); if (!box) return; const b = box.querySelector('b'), q = box.querySelector('span'); if (!b || !q) return; const cell = (on, c) => `<u style="display:block;height:10px;border-radius:3px;transform:skewX(-18deg);transition:.35s;background:${on ? c : '#0b1430b0'};box-shadow:${on ? '0 0 9px #ff5a7a99' : 'inset 0 0 0 1px #8fb2e055'}"></u>`;
  if (kind === 'her') { if (b.textContent !== 'Vesper' || !q.querySelector('i')) { b.textContent = 'Vesper'; q.innerHTML = '<i></i><i></i><i></i>'; } q.querySelectorAll('i').forEach((c, i) => c.classList.toggle('gone', i >= 3 - min(3, p.lit))); }
  else if (kind === 'briar') { b.textContent = 'The Briar'; q.innerHTML = [0, 1, 2].map(i => cell(i < 3 - n, 'linear-gradient(#ff9ab0,#d8264e 60%,#7a0f33)')).join(''); }
  else { let f = q.querySelector('em'); if (!f) { b.textContent = 'Moonlight'; q.innerHTML = '<u style="grid-column:1/-1;display:block;height:10px;border-radius:5px;overflow:hidden;background:#0b1430b0;box-shadow:inset 0 0 0 1px #8fb2e055"><em style="display:block;height:100%;width:100%;transform-origin:0 50%;transition:transform .25s;background:linear-gradient(90deg,#9fc4ff,#fff3cf);box-shadow:0 0 12px #cfe0ff"></em></u>'; f = q.querySelector('em'); } f.style.transform = `scaleX(${clamp(n).toFixed(3)})`; } }
export function fightFeel(e, d, h, p) {
  if (HIT[e]) h.hitStop(HIT[e]); if (e === 'boss' || e === 'v5:act' && d.act < 4) bar('her', p);
  if (e === 'v5:act') { if (d.act === 4) bar('briar', p, p.briar?.hits || 0); if (d.act === 5) bar('light', p, 0); const t = TITLES[d.act]; if (t && !d.back) h.banner(t[0], t[1]); }
  if (e === 'briar:hit') bar('briar', p, d.n); if (['fly:light', 'fly:ring', 'fly:thorn'].includes(e)) bar('light', p, p.fly?.light); if (e === 'fly:hit' || e === 'briar:break') h.flash(); if (e === 'fly:hit') { h.banner(d.light > 0.95 ? 'Full moon' : 'The Briar is gone', d.light > 0.95 ? 'Every bit of the light went with you' : 'She is free'); }
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; let streak = 0;
export function vesperSound(e, d, p, sfx) {
  const note = (n, v = 0.08, at = 0, l = 1.4) => sfx.bell(523 * Math.pow(2, SCALE[n % 11] / 12), l, v, at);
  switch (e) {
    case 'v5:act': if (d.act === 4) sfx.setTrack(5); if (d.act === 5) sfx.setTrack(7); if (d.act > 1 && !d.back) sfx.windChime(2); break;
    case 'moonlet:guard': sfx.helmetClang(); note(5, 0.09); note(8, 0.07, 0.08); break;
    case 'volley:toss': sfx.swish(); sfx.tone(300, 620, 0.3, { vol: 0.09, type: 'triangle' }); break;
    case 'volley:hit': sfx.hammer(0.7 + 0.06 * d.n); sfx.tone(180, 620 + d.n * 90, 0.16, { vol: 0.2, type: 'triangle' }); note(d.n - 1, 0.12); note(d.n + 1, 0.09, 0.07); break;
    case 'volley:miss': sfx.splash(0.7); sfx.bonk(); sfx.tone(260, 90, 0.35, { vol: 0.12 }); break;
    case 'volley:win': sfx.tada(); for (let i = 0; i < 6; i++) note(i + 2, 0.07, i * 0.07, 2); break;
    case 'vine:warn': sfx.noise(0.6, 900, 2600, { vol: 0.13, q: 2 }); sfx.tone(130, 190, 0.7, { vol: 0.12, type: 'triangle' }); break;
    case 'vine:go': sfx.noise(0.9, 3200, 700, { vol: 0.2, q: 1.4 }); sfx.dash(); break;
    case 'briar:come': sfx.duck?.(2.2); sfx.wallSmash(); sfx.screech(); sfx.tone(70, 34, 1.4, { vol: 0.42 }); sfx.gongHit(); break;
    case 'briar:wind': sfx.enemyAlert(); sfx.tone(90, 260, 0.95, { vol: 0.13, type: 'triangle' }); break;
    case 'briar:slam': sfx.slam(); sfx.noise(0.25, 2600, 300, { vol: 0.28 }); break; case 'briar:rise': sfx.swish(); break;
    case 'briar:stuck': sfx.bonk(); for (let i = 0; i < 3; i++) sfx.tone(210, 150, 0.09, { vol: 0.12, delay: 0.1 + i * 0.12, type: 'triangle' }); break;
    case 'briar:cut': sfx.hammer(0.9); sfx.noise(0.2, 5200, 900, { vol: 0.24, q: 1.5 }); note(2 + d.n, 0.1, 0.03); break;
    case 'briar:open': sfx.tone(160, 480, 0.6, { vol: 0.12, type: 'triangle', rev: 0.4 }); sfx.tone(64, 42, 0.2, { vol: 0.3, delay: 0.1 }); sfx.tone(64, 42, 0.2, { vol: 0.3, delay: 0.45 }); break;
    case 'briar:hit': sfx.wallSmash(); sfx.gongHit(); sfx.tone(120, 38, 0.6, { vol: 0.4 }); for (let i = 0; i < 3; i++) note(d.n + i * 2, 0.1, i * 0.06, 1.8); break;
    case 'briar:break': sfx.screech(); sfx.wallSmash(); sfx.tone(140, 30, 1.1, { vol: 0.45 }); sfx.riser(); break;
    case 'briar:gone': sfx.noise(1.6, 5200, 300, { vol: 0.24, rev: 0.6 }); for (let i = 0; i < 8; i++) note(i, 0.06, 0.2 + i * 0.08, 2.2); break;
    case 'fly:mount': streak = 0; sfx.windChime(2); sfx.boing(); break;
    case 'fly:go': sfx.fanfare(); sfx.noise(1.4, 500, 2800, { vol: 0.16, rev: 0.4 }); break;
    case 'fly:light': streak = streak > 9 ? 3 : streak + 1; note(streak, 0.075, 0, 1.1); break;
    case 'fly:ring': sfx.chime(3); for (let i = 0; i < 4; i++) note(i * 2 + 1, 0.08, i * 0.05, 1.8); sfx.noise(0.5, 900, 3600, { vol: 0.1 }); break;
    case 'fly:thorn': streak = 0; sfx.hurt(); sfx.noise(0.2, 3000, 700, { vol: 0.2 }); break; case 'fly:cut': sfx.hammer(0.8); sfx.enemyPop(); break;
    case 'fly:turn': sfx.swish(); break; case 'fly:dive': sfx.riser(); sfx.tone(64, 42, 0.2, { vol: 0.32 }); sfx.tone(64, 42, 0.2, { vol: 0.32, delay: 0.4 }); break; case 'fly:leap': sfx.dash(); sfx.tone(1200, 160, 1.05, { vol: 0.16, type: 'triangle' }); sfx.noise(1.05, 800, 5200, { vol: 0.22 }); break;
    case 'fly:hit': sfx.gongHit(); sfx.wallSmash(); sfx.slam(); sfx.tone(120, 28, 1.4, { vol: 0.5 }); sfx.tada(); break; case 'fly:land': sfx.land(1); sfx.fanfare(); break;
  }
}
export function withFight(cfg) { const { feel, sound, key, hot } = cfg; return Object.assign(cfg, { hot: [...hot, ...HOT], key: (o, pad, touch) => key(o === 'Dive' ? 'Strike' : o, pad, touch), feel(e, d, h, p) { feel?.(e, d, h, p); fightFeel(e, d, h, p); }, sound(e, d, p, sfx) { sound(e, d, p, sfx); vesperSound(e, d, p, sfx); } }); }
