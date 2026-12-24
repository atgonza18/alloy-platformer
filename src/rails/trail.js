// The Twinrail Express: how Kiln moves here, and how his partner, himself four seconds ago, moves with him. No graphics.
// s runs forward (world z = -s). y is the height of his feet. The trains stand still, the world flies past. Everything placed comes from layout.js.
//
// ================= FOR LAYOUT: what the engine understands (all optional, on the data of the plan) =================
//  ids     needs / until / does speak of: a pull's, pedal pair's, bell pair's or toy's id, 'tune', 'sail1'..'sail3' (or 1..3), 'drain', 'power', 'popN'; does also opens a plug or gate by its id. does: 'sail2' makes that whistle sing.
//  sails   needs: id  -> it sings by itself as soon as that is done (auto: false: then he must still strike it). Without needs: one strike.
//  pedals  pair: all of one pair down at once (Kiln, echo) = pair done for good. hold: true = counts only while they are down. on: deck or passer id = it rides on that (x, s, y are where it is when the deck stands at its x0, s0, y0; for a passer: x = offset from its middle, s likewise, y offset from its top). bells the same (0.6 s apart at most).
//  decks   drive: {by: id, to: [x, s, y], v: 5, back: true}: glides to `to` while `by` holds (and back again). mv as always. tip: true | 15 = see-saw along its longer side: whoever stands on the far end is flung up (15 m/s) when somebody lands on the near one.
//          kind ice slippery; seat, bed (power 14), flower (power 17) bounce (on a bed: standing still he comes to rest, Jump throws him up with its full power); spin: rad/s round decks that turn (plates). crank it: rail as ever: grind as a ball.
//  passers stand: top at y, w x d, h 0.8. sweep {y0, y1}: a box that sweeps along; hurts: one heart and a bounce, otherwise it pushes him along.
//  rooms   kind 'globe' or light: true = light gravity. water: height of the water's surface (number), or kind 'tank' (surface 0.4 under y1) = he swims there. tubes [{id, path: [[x, s, y], ...]}] = pneumatic post, both ends open for a puddle.
//  START id of the first deck. tank / globe {x, s, w, d, y0, y1} = he swims / weighs little there. posts [{id, path, to}] pneumatic post for a puddle. mini {x, s, y, k} the model railway. dance {tune, does}: first half alone, then with the echo. net. belt [vx, vs] on a deck carries him.
//  passers carries: true = a hook he can hang on (jump lets go).
//  toys    a strike or a rolling ball sends the model to its other end; the real deck glides between its own place and `to`. real 'gate': does is done.
//  tiles   tune: 8 notes (export const tune = [note, ...]); the first four alone within 3.7 s, then Echo, then the other four while the echo dances the first. Done: 'tune'.
//  marks   near: r on a feat = done when he stands within r of it.
//  Numbers: jump 1.75 m, spring 3.25, ball 1.5; from the echo's head (1.25 high, radius 0.62) 2.85 more; from the snow 2.6 / spring 4.7 / ball 5.5 (to the running boards). Light gravity: x 3.3.
//
// ================= FOR VIEW, RELICS, FOES, AUDIO (names do not change) =================
//  p.echo  null | { t, len, hold, x, s, y, yaw, form, vx, vy, vs, phase, roll, ground, spin (his strike, 0.34..0), spinId, state 'run'|'hold'|'pop', popT 0..1, age, swapped, trail [{x, s, y}...12], held (FOES: {x, s, y} keeps it there, e.g. swallowed; deaf to pedals then) }.
//  p.past  null | { x, s, y, yaw, form } where the echo would appear if he pressed now.  p.rec { n, max } frames he remembers.
//  p.echoRef deck-like thing on the echo's head (p.ground === p.echoRef: he stands on himself). p.stack times he did.
//  p.press[id] 0..1 pedal, p.bellT[id] p.t of its last ring, p.tileT[id] p.t of the last step, p.tileOn {id: 1 Kiln | 2 echo | 3 both}, p.toyAt[id] 0..1, p.tipA[id] slope along the long side, p.passerOn null | passer, p.held Set.
//  p.dance { i, n, streak, t, want: tile id for him, wantEcho: tile id, me, ec, done }.  p.globe 0..1 (light gravity), p.light = same, p.shake 0..1.  p.swim null | { tank, k 0..1, t }.  p.tube null | { ref, k 0..1 }.
//  p.onSnow, p.surf (ball on the snow), p.stream m/s, p.line, p.speed; FOES may set p.speedTo (null = 22 / 30).  p.arc null | { kind 'scoop'|'puff'|..., k 0..1, T, x1, s1, y1 }: he flies by himself.
//  snags(line) -> [{ k, kind 'post'|'pine'|'drift', x, s, r, h }]: what stands in the snow and rushes by at p.speed (day only): post and pine cost a heart, a drift is a ramp that throws him up to the running boards. DRAW THEM exactly there, line = p.line.  p.hang null | { q passer, t } he hangs on the mail hook.
//  at(p, q) -> [x, s, y] of a pedal, bell or tile now (they may ride on something). passerAt(q, t) -> null | { s, k }.  topAt(d, x, s) height of a deck there (see-saws slope).
//  p.aim null | { kind 'sail'|'lever'|'cage'|'crank'|'lamp'|'bell'|'toy'|..., ref, x, s, y }: what a strike would reach.
// Seams for FOES: creatures, fight, plan, beat, home as in level 8. p.weigh(x, s, y, r) -> 0 nobody, 1 Kiln, 2 echo, 3 both stand there. p.toss({x, s, y}, high, T, kind) throws him in an arc. p.popEcho(). p.leash: radius round the court in the fight, -1 = none. echoHit(e) every step of the echo's strike.
import * as L from './layout.js';
import { END, WIDE, HIGH, LOW, decks, walls, rooms, pulls, lifts, gates, plugs, sails, areas, marks, anvils, strays, cores, drops, foes, popups, passers, pedals, bells, tiles, toys, altar, court, lock } from './layout.js';
export * from './layout.js';
export const STEP = 1 / 120, GIFT = 6.8, LEN = 4, HOLD = 3, STREAM = 8, JOLT = 0.6;
const { floor, sin, cos, max, min, abs, hypot, sqrt, PI, atan2, exp, expm1, sign } = Math, TAU = PI * 2;
export const clamp = (n, l = 0, h = 1) => max(l, min(h, n)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t)), mix = (a, b, t) => a + (b - a) * t;
const near = (x, t, m) => x + clamp(t - x, -m, m), ang = (a, b) => atan2(sin(a - b), cos(a - b));
// LIP: a near miss at an edge puts him on it. GRAB: a little lower and he pulls himself up. BODY: how wide he is. TALL: where the echo's head is.
const LIP = 0.42, GRAB = 0.88, BODY = 0.4, POUR = 0.9, CELL = 12, HEAD = [1.25, 0.3, 1.45, 0.95, 1.5], VOID = LOW - 40, WHEEL = 0.46, SCOOP = -7, DEEP = -14;

// ================= Getting the placed things ready =================
const byId = (list, id) => list.find(q => q.id === id), ids = v => v === undefined || v === null ? [] : [].concat(v);
decks.forEach((d, i) => { d.i = i; d.x0 ??= d.x; d.s0 ??= d.s; d.y0 ??= d.y; d.vx = d.vs = d.vy = 0; d.h ??= 0.6; d.deep = d.h; });
export const ALTAR = altar || decks.find(d => d.kind === 'gift') || decks[0], COURT = court || byId(decks, 'court') || decks[decks.length - 1];
const HOME = byId(decks, L['START']) || decks[0], ROAD = areas.find(a => a.spine) || areas.find(a => a.id === 'road') || areas[0] || { id: 'road', name: 'The rear of the trains' }, AREA = Object.fromEntries(areas.map(a => [a.id, a]));
// Solid boxes: walls, plugs and shape gates, all with a top he can stand on.
const boxOf = (g, kind, y0, y1, d = g.d) => ({ g, kind, x: g.x, s: g.s, w: g.w, d, y0, y1, yaw: g.yaw || 0, top: { kind: 'top', wall: g, area: g.area, i: -1, x: g.x, s: g.s, y: y1, w: g.w, d, yaw: g.yaw, r: undefined } });
const boxes = [...walls.map(w => boxOf(w, 'wall', w.y0, w.y1)), ...plugs.map(g => boxOf(g, 'plug', g.y0 ?? g.y, g.y1 ?? g.y + (g.high || 2.9))), ...gates.filter(g => g.kind !== 'ledge').map(g => boxOf(g, 'gate', g.y, g.y + (g.high || 4.6), g.thick || g.d || 1.8))];
export const tops = boxes.map(b => b.top);
export const inside = (d, x, s, m = 0) => { const X = x - d.x, S = s - d.s; if (d.w === undefined) return X * X + S * S <= (d.r + m) * (d.r + m); if (!d.yaw) return abs(X) <= d.w / 2 + m && abs(S) <= d.d / 2 + m; const c = cos(d.yaw), q = sin(d.yaw); return abs(X * c + S * q) <= d.w / 2 + m && abs(-X * q + S * c) <= d.d / 2 + m; };
// Shortest way out of a footprint grown by m: [nx, ns, how far], or null outside it.
function way(d, x, s, m) { const X = x - d.x, S = s - d.s; if (d.w === undefined) { const l = hypot(X, S), k = d.r + m - l; return k <= 0 ? null : l < 1e-4 ? [0, -1, k] : [X / l, S / l, k]; }
  const c = d.yaw ? cos(d.yaw) : 1, q = d.yaw ? sin(d.yaw) : 0, u = X * c + S * q, v = -X * q + S * c, a = d.w / 2 + m - abs(u), b = d.d / 2 + m - abs(v); if (a <= 0 || b <= 0) return null; const e = a < b ? u < 0 ? -1 : 1 : 0, f = a < b ? 0 : v < 0 ? -1 : 1; return [e * c - f * q, e * q + f * c, min(a, b)]; }
for (const r of rooms) { r.id ??= 'room' + rooms.indexOf(r); r.hosts = decks.filter(d => !d.mv && r.y1 <= d.y + 0.6 && r.y1 > d.y - d.deep && r.y0 > d.y - d.deep - 3 && r.y0 < d.y - 1.5 && inside(d, r.x, r.s, 0.5)); }
// Passing things to stand on are decks of their own; toys and pairs move decks too. All of them are looked at one by one, the rest through a grid.
export const passerAt = (q, t) => { const u = (((t - (q.t0 || 0)) % q.T) + q.T) % q.T, s = q.s0 + q.v * u; return (s - q.s0) * (s - q.s1) > 0 ? null : { s, u, k: (s - q.s0) / (q.s1 - q.s0 || 1) }; };
export const ferries = passers.filter(q => q.stand).map(q => ({ id: 'pass-' + q.id, ferry: true, passer: q, i: -1, kind: q.deck || (q.soft ? 'seat' : 'flat'), x: q.x, s: q.s0, y: q.y, x0: q.x, s0: q.s0, y0: q.y, w: q.w, d: q.d, r: q.r, h: q.h ?? 0.8, deep: q.h ?? 0.8, state: q.state, needs: q.needs, power: q.power || (q.soft ? 7 : undefined), gone: true, vx: 0, vs: 0, vy: 0 }));
for (const q of toys) { const d = byId(decks, q.real); if (d) d.toy = q; } for (const d of decks) if (d.track && !d.toy) { const q = byId(toys, d.track.by); if (q) { d.toy = q; q.to ||= d.track.to; } else d.drive = d.track; }
const SWEEP = passers.filter(q => q.sweep || q.hurts), TIPS = decks.filter(d => d.tip), movers = [...decks.filter(d => d.mv || d.toy || d.drive), ...ferries], TUBES = [...(L['tubes'] || []), ...(L['posts'] || []).filter(q => q.path)], HOOKS = passers.filter(q => q.carries), HOLDP = plugs.filter(g => g.hold), MINI = L['mini'], BEDS = decks.filter(d => d.kind === 'bed' && d.look === 'bed' && d.car === 'sleeper'), TANKS = L['tank'] ? [{ water: L['tank'].y1, ...L['tank'] }] : rooms.filter(r => typeof r.water === 'number' || r.kind === 'tank'), GLOBES = L['globe'] ? [L['globe']] : rooms.filter(r => r.light || r.kind === 'globe'), CLOSE = marks.filter(m => m.near && m.x !== undefined);
for (const d of movers) d.mover = true; movers.forEach((d, i) => d.mi = i); for (const d of TIPS) d.slope = 0;
export const topAt = (d, x, s) => d.tip ? d.y + d.slope * clamp(d.w >= d.d ? x - d.x : s - d.s, -max(d.w, d.d) / 2, max(d.w, d.d) / 2) : d.y;
const hostOf = q => q.host !== undefined ? q.host : q.host = q.on ? byId(ferries, 'pass-' + q.on) || byId(decks, q.on) || null : null;
export function at(p, q) { const d = hostOf(q); return d ? d.ferry ? [d.x + (q.x - 0), d.s + (q.s - 0), d.y + (q.y || 0)] : [q.x + d.x - d.x0, q.s + d.s - d.s0, q.y + d.y - d.y0] : [q.x, q.s, q.y]; }
const grid = new Map(), EMPTY = { D: [], B: [], R: [] }, key = (x, s) => floor((x + 240) / CELL) * 1000 + floor((s + 240) / CELL);
{ const put = (o, list, X, S) => { for (let i = floor((o.x - X + 240) / CELL); i <= floor((o.x + X + 240) / CELL); i++) for (let j = floor((o.s - S + 240) / CELL); j <= floor((o.s + S + 240) / CELL); j++) { const k = i * 1000 + j; if (!grid.has(k)) grid.set(k, { D: [], B: [], R: [] }); grid.get(k)[list].push(o); } }, size = (o, k) => o.w === undefined ? [o.r + k, o.r + k] : o.yaw ? [hypot(o.w, o.d) / 2 + k, hypot(o.w, o.d) / 2 + k] : [o.w / 2 + k, o.d / 2 + k];
  for (const d of decks) if (!d.mover) put(d, 'D', ...size(d, 1)); for (const b of boxes) put(b, 'B', ...size(b, 1)); for (const r of rooms) put(r, 'R', ...size(r, 1.5)); }
const cell = (x, s) => grid.get(key(x, s)) || EMPTY;
for (const a of anvils) if (!decks[a.deck]) { const d = decks.filter(d => !d.mover && inside(d, a.x, a.s, 0.6)).sort((p, q) => abs(p.y - a.y) - abs(q.y - a.y))[0] || decks.filter(d => !d.mover).sort((p, q) => hypot(p.x - a.x, p.s - a.s, p.y - a.y) - hypot(q.x - a.x, q.s - a.s, q.y - a.y))[0]; a.deck = d.i; }
strays.forEach((q, i) => q.i ??= i);
export function place(q) { if (q.d) return [q.d.x + (q.dx || 0), q.d.s + (q.ds || 0), q.d.y + (q.u ?? 0.75)]; if (q.on) return at(null, q); if (q.at) { const [a, b, k] = q.at; return [mix(a.x, b.x, k), mix(a.s, b.s, k), mix(a.y, b.y, k) + (q.u ?? 0.75)]; } return [q.x, q.s, q.y]; }
const PLACED = new Map(drops.map(q => [q, place(q)])), rides = q => !!(q.on || q.d && q.d.mover);
// The dance: eight tiles; what LAYOUT wrote, or a small round of our own from the notes there are.
const NOTES = [...new Set(tiles.map(q => q.note))], TUNE = (() => { const T = L['dance']?.tune || L['tune']; if (Array.isArray(T) && T.length >= 4 && T.every(n => NOTES.includes(n))) return T.slice(0, floor(min(8, T.length) / 2) * 2); return NOTES.length ? [0, 2, 1, 3, 2, 4, 3, 5].map(i => NOTES[i % NOTES.length]) : []; })(), HALF = TUNE.length / 2, tileOf = n => tiles.find(q => q.note === n);
// Is this thing here now? Before the tunnel, after it, or waiting for a whistle or a lever.
export const has = (p, o) => !o.gone && (o.state === undefined || (o.state ? p.drain > 0.5 : p.drain < 0.5)) && (!o.needs || o.n !== undefined || p.met(o.needs)) && !(o.until && p.met(o.until)) && (o.pop === undefined || p.pops[o.pop] > 0.5);
const REST = new Set(['roof', 'floor', 'board', 'step', 'table', 'plate', 'gift', 'flat', 'case', 'ice', 'glass']), SOFT = { seat: 10.6, bed: 14, flower: 17, bounce: 15.2 };
// Posts, small pines and drifts in the snow, for ever and always the same: they stand on the ground, so they come at the speed of the trains.
const LANES = [-2.6, 17.4, -20.6, 2.6, 21, -17.4, 24, -24], SNAG = 34, hash = k => { const v = sin(k * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
export function snags(line, s0 = -14, s1 = 340) { const out = [], a = Math.ceil((s0 + line) / SNAG), b = floor((s1 + line) / SNAG); for (let k = a; k <= b; k++) { if (k < 6) continue; const h = hash(k), g = hash(k + 0.37), kind = h < 0.34 ? 'post' : h < 0.62 ? 'pine' : 'drift'; out.push({ k, kind, x: LANES[floor(g * LANES.length)], s: k * SNAG - line, r: kind === 'drift' ? 1.7 : kind === 'pine' ? 0.7 : 0.3, h: kind === 'drift' ? 0.9 : kind === 'pine' ? 1.7 : 1.5 }); } return out; }
// What he remembers: one row a step
const N = 17, MEM = Math.round(LEN / STEP), F = { x: 0, s: 1, y: 2, yaw: 3, form: 4, vx: 5, vs: 6, vy: 7, phase: 8, roll: 9, ground: 10, spin: 11, id: 12, on: 13, rx: 14, rs: 15, ry: 16 };
export class Twin {
  constructor(event = () => {}) { this.event = event; this.reset(); }
  reset() {
    this.t = this.runTime = this.deaths = this.hits = this.kills = this.lit = 0; this.caught = new Set(); this.found = new Set(); this.saved = new Set(); this.owned = this.boss = this.won = this.unlocked = this.draining = this.reunited = false; this.drain = this.drainT = 0; for (const g of gates) g.broken = false; for (const g of plugs) g.broken = false; for (const d of decks) { d.hit = undefined; d.k = 0; } for (const d of TIPS) d.slope = 0;
    this.pops = popups.map(() => 0); this.popWant = popups.map(() => 0); this.presses = []; this.coil = null; this.seen = new Set(); this.rested = new Set([HOME]); this.done = new Set(); this.lights = new Set(); this.rung = new Set(); this.seenAreas = new Set([ROAD.id]); this.area = ROAD; this.beaten = new Set(); this.live = new Set(); this.pulled = new Set(); this.sails = [0, 0, 0, 0]; this.spots = new Map(); this.clean = true; this.nearAnvil = null; this.pour = null; this.room = null; this.leash = 0; this.count = 0; this.aim = null;
    this.paper = this.rope = this.shade = null; this.crank = 0; this.foldT = this.castT = 0; this.echo = null; this.mem = new Float64Array(MEM * N); this.memI = this.memN = 0; this.past = null; this.stack = 0; this.echoRef = { kind: 'echo', i: -1, id: 'echo', x: 0, s: 0, y: -999, r: 0.62, h: 0.2, deep: 0.2, vx: 0, vs: 0, vy: 0 }; this.held = new Set(); this.press = {}; this.bellT = {}; this.tileT = {}; this.tileOn = {}; this.toyAt = {}; this.toyTo = {}; this.toyC = {}; this.tipA = {}; this.ridden = new Set(); this.passerOn = null; this.ghostS = 0; this.hang = null; this.bedded = new Set(); this.miniT = 0; for (const q of pedals) { q.down = false; q.by = 0; } for (const q of SWEEP) q.last = undefined; for (const q of passers) q.told = undefined; for (const q of pulls) q.by2 = undefined;
    for (const q of pedals) this.press[q.id] = 0; for (const q of toys) this.toyAt[q.id] = this.toyTo[q.id] = 0; this.dance = { i: 0, n: TUNE.length, streak: 0, t: 0, t0: 0, m: 0, e: 0, me: false, ec: false, done: false, want: null, wantEcho: null }; this.light = this.globe = this.shake = 0; this.swim = null; this.tube = null; this.tubeC = 0; this.arc = null; this.onSnow = this.surf = false; this.stuckT = 0; this.surf0 = null; this.line = 0; this.speed = 22; this.speedTo = null; this.stream = STREAM; this.spinId = 0;
    this.checkpoint = this.safe = HOME; if (HOME.d > 12) this.spots.set(HOME, { x: HOME.x, s: HOME.s - HOME.d / 2 + 3 }); this.notice = ''; this.noticeT = 0; this.floorRef = { kind: 'floor', i: -1, x: 0, s: 0, y: 0, w: 0, d: 0 }; this.snowRef = { kind: 'snow', i: -1, id: 'snow', x: 0, s: 0, y: HIGH, w: 1e3, d: 1e4, vx: 0, vs: -STREAM * STEP, vy: 0 };
    this.foes = foes.map((f, i) => { const d = typeof f.d === 'object' ? f.d : typeof f.d === 'string' ? byId(decks, f.d) : typeof f.d === 'number' ? decks[f.d] : null, D = d || decks.filter(q => inside(q, f.x, f.s)).sort((a, b) => abs(a.y - (f.y ?? 0)) - abs(b.y - (f.y ?? 0)))[0] || decks[0]; return { ...f, d: D, i, seed: i * 1.7, x0: f.x ?? D.x + (f.dx0 || 0), s0: f.s ?? D.s + (f.ds || 0), x: 0, s: 0, u: 0, yaw: 0, spin: 0, dx: 0, state: 'idle', t: 0 }; });
    this.revive(); this.move(0); this.spawn(true);
  }
  met(id) { if (Array.isArray(id)) return id.every(q => this.met(q)); if (typeof id === 'number') return this.lights.has(id); const m = /^sail(\d)$/.exec(id); return m ? this.lights.has(+m[1]) : id === 'drain' || id === 'tunnel' ? this.drain >= 1 : id === 'power' ? this.owned : this.pulled.has(id) || this.held.has(id); }
  has(o) { return has(this, o); }
  revive(from = null) { for (const f of this.foes) if (!from || hypot(f.x0 - from.x, f.s0 - from.s) < 60 || !f.dead) this.home(f); }
  home(f) { f.dead = false; f.x = f.x0; f.s = f.s0; f.u = 0; f.state = 'idle'; f.t = f.seed % 0.6; f.rest = 0.55; f.spin = f.dx = 0; f.yaw = 0; }
  // --- Everything that moves by itself: swinging decks, driven decks, what the toys lead, what passes by
  move(dt = STEP) {
    const t = this.t; this.count++; for (const d of movers) {
      if (d.ferry) { const q = d.passer, a = passerAt(q, t), s = a ? a.s : q.s0, off = !a; d.vs = off || d.gone ? 0 : s - d.s; if (abs(d.vs) > 1) d.vs = 0; d.gone = off; d.s = s; continue; }
      let x = d.x0, s = d.s0, y = d.y0; if (d.mv) { const [ax, as, T, q, ay = 0] = d.mv, k = sin(t * TAU / T + (q || 0)); x += ax * k; s += as * k; y += ay * k; }
      const D = d.toy || d.drive; if (D) { const to = D.to; if (d.toy) d.k = this.toyAt[D.id]; else { const on = this.met(D.by), l = hypot(to[0] - d.x0, to[1] - d.s0, to[2] - d.y0) || 1, was = d.k; d.k = clamp(d.k + (on ? 1 : D.back ? -1 : 0) * dt * (D.v || 5) / l); if (d.k !== was && floor(t * 2.6) !== floor((t - dt) * 2.6) && hypot(d.x - this.x, d.s - this.s) < 40) this.event(PUMPED.has(d.id) ? 'pump' : 'clank', d); if (d.k === 1 && was < 1) { this.event('there', d); if (D.does) this.does(D); } } const k = d.toy ? smooth(d.k) : d.k; x += (to[0] - d.x0) * k; s += (to[1] - d.s0) * k; y += (to[2] - d.y0) * k; }
      d.vx = x - d.x; d.vs = s - d.s; d.vy = y - d.y; if (dt === 0) d.vx = d.vs = d.vy = 0; d.x = x; d.s = s; d.y = y; }
  }

  // ================= The echo: he himself, four seconds ago =================
  record() { const m = this.mem, o = this.memI * N, g = this.ground, c = g && (g.mover || g.ferry) ? g : null; m[o] = this.x; m[o + 1] = this.s; m[o + 2] = this.y; m[o + 3] = this.yaw; m[o + 4] = this.form; m[o + 5] = this.vx; m[o + 6] = this.vs; m[o + 7] = this.vy; m[o + 8] = this.phase; m[o + 9] = this.roll; m[o + 10] = g ? 1 : 0; m[o + 11] = this.spinT; m[o + 12] = this.spinId; m[o + 13] = c ? c.mi : -1; if (c) { m[o + 14] = this.x - c.x; m[o + 15] = this.s - c.s; m[o + 16] = this.y - c.y; } this.memI = (this.memI + 1) % MEM; this.memN = min(MEM, this.memN + 1);
    const a = (this.memI - this.memN + MEM) % MEM * N, q = this.past ||= {}; q.x = m[a]; q.s = m[a + 1]; q.y = m[a + 2]; q.yaw = m[a + 3]; q.form = m[a + 4]; }
  get rec() { return { n: this.memN, max: MEM, t: this.memN * STEP }; }
  get recorded() { return this.memN * STEP; }
  forget() {
    this.memI = this.memN = 0; this.past = this.relay = null;
    this.vaulted = false; this.vaultFlash = 0;
  }
  popEcho() {
    const e = this.echo;
    if (!e || e.state === 'pop') return;
    this.relay = null;
    e.state = 'pop'; e.popT = 0; e.spin = 0;
    this.lift_(false); this.event('echopop', e);
  }
  // Two ways to cast the same partner. A replay copies the circular recording
  // in at most two chunks. A fixed partner needs just one pose and a clock.
  call(anchor = null, target = null) {
    if (this.boss && !this.memN && !anchor) anchor = 'brake';
    const n = anchor ? 1 : this.memN;
    if (!anchor && n < (this.boss ? 1 : 30)) { this.event('noecho'); return false; }
    const tape = new Float64Array(n * N), vault = anchor === 'vault';
    if (anchor) {
      tape[0] = this.x; tape[1] = this.s; tape[2] = this.y - (vault ? HEAD[0] : 0);
      tape[3] = this.yaw; tape[4] = vault ? 0 : this.form;
      tape[8] = this.phase; tape[9] = this.roll; tape[10] = this.ground ? 1 : 0;
      tape[12] = this.spinId || 0; tape[13] = -1;
    } else {
      const a = (this.memI - n + MEM) % MEM, first = min(n, MEM - a);
      tape.set(this.mem.subarray(a * N, (a + first) * N));
      if (n > first) tape.set(this.mem.subarray(0, (n - first) * N), first * N);
    }
    const hold = vault ? 1.95 : anchor === 'pedal' || anchor === 'bell' ? 7.4 : HOLD;
    const e = this.echo = {
      t: anchor ? STEP : 0, i: anchor ? 1 : 0, len: n * STEP, n, tape,
      hold, holdMax: hold, age: 0, anchor, target, perfect: vault && abs(this.vy) <= 2.5 && this.jumping && this.form !== 4,
      x: tape[0], s: tape[1], y: tape[2], yaw: tape[3], form: tape[4], vx: 0, vy: 0, vs: 0,
      phase: tape[8], roll: tape[9], ground: !!tape[10], spin: 0, spinId: tape[12], struck: true,
      state: anchor ? 'hold' : 'run', popT: 0, swapped: false, trail: [], ox: 0, os: 0, oy: 0,
      on: null, held: null, px: tape[0], ps: tape[1], py: tape[2]
    };
    if (anchor && (this.ground?.mover || this.ground?.ferry)) this.pin_(e, this.ground, e.x, e.s, e.y);
    this.lift_(true); this.castT = 1; this.event('echo', e);
    return true;
  }
  // Switchline. One button, same swap when a twin is out. Grounded casts on
  // marked hardware leave the partner there, other grounded casts replay.
  castSwitchline() {
    if (this.boss || this.swim || this.stun || this.won) return this.call();
    if (!this.ground) {
      if (this.canVault() && !this.soon()) {
        this.call('vault');
        const e = this.echo;
        this.vaulted = true; this.vaultFlash = 0.42;
        this.coyote = this.jumpQ = this.air = this.liftT = this.floatT = 0;
        if (this.form === 4) { this.form = 0; this.event('morph', 0); }
        this.vy = e.perfect ? 14.9 : 13.5;
        this.jumping = true;
        // Reward the top of a jump with a little more carry, never take away
        // rail momentum or force a running player to fly past a landing.
        if (e.perfect && hypot(this.vx, this.vs) < 8) { this.vx *= 1.1; this.vs *= 1.1; }
        this.event('vault', { x: this.x, s: this.s, y: this.y, perfect: e.perfect });
        return true;
      }
      return this.call();
    }
    for (const q of pedals) {
      if (!has(this, q) || hostOf(q)?.gone || this.pulled.has(q.pair ?? q.id)) continue;
      const [x, s, y] = at(this, q);
      if (abs(this.y - y) < 0.7 && hypot(this.x - x, this.s - s) < (q.r || 1.2) + 0.25) return this.call('pedal', q);
    }
    // A player who has already struck a bell may be recording the old timed
    // duet. Do not steal that cast. A quiet bell accepts a stationary partner.
    const a = this.seek();
    if (a?.kind === 'bell' && a.ref.pair != null && !this.pulled.has(a.ref.pair) &&
        !this.spinT && this.t - (this.bellT[a.ref.id] ?? -9) > 1.25) return this.call('bell', a.ref);
    return this.call();
  }
  canVault() {
    return !this.vaulted && !this.ground && this.air > 0.085 && !this.updraft && !this.swim &&
      !this.stun && !this.busy && !this.boss && !this.pinned && this.vy < 12 && this.vy > -24;
  }
  // The HUD reads this only while the cuff is worn. All clocks derive from
  // fixed-step simulation time, so pausing the game freezes every indicator.
  get linkStatus() {
    const e = this.liveEcho(), q = this.relay;
    let kind = 'record', fill = this.memN / MEM, seconds = this.recorded;
    const ready = !!(this.owned && !this.busy && this.cool <= 0 && !this.echo?.held &&
      (e || this.boss || this.memN >= 30 || this.canVault()));
    const perfect = !!(e ? e.perfect : this.canVault() && this.jumping && this.form !== 4 && abs(this.vy) <= 2.5);
    if (q) { kind = 'pulse'; seconds = max(0, q.T - q.t); fill = q.k; }
    else if (e?.state === 'run') { kind = 'replay'; seconds = max(0, e.len - e.t); fill = seconds / e.len; }
    else if (e) {
      kind = e.swapped ? 'swap' : e.anchor === 'vault' ? 'vault' : 'anchor';
      seconds = max(0, e.hold); fill = seconds / (e.holdMax || HOLD);
    }
    return { kind, fill: clamp(fill), seconds, ready, perfect };
  }
  // Strike sends one charge from the live cuff to its partner. It can scoop
  // loose drops and catch a foe in a crossfire. Core and story pickups always
  // need Kiln himself. A matching bell can resonate through a partition, but
  // a blocked line can't collect, hit enemies or bypass any intervening gate.
  sendRelay() {
    const e = this.liveEcho();
    if (!e || e.eaten || !this.owned) return;
    const x = this.x, s = this.s, y = this.y + 0.68;
    const d = hypot(e.x - x, e.s - s, e.y + 0.68 - y);
    if (d < 1.15 || d > 26) return;
    const clear = this.clear(x, s, y, e.x, e.s, e.y + 0.68);
    if (!clear && !this.boss && e.anchor !== 'bell') return;
    this.relay = { x, s, y, t: 0, k: 0, T: 0.12 + d * 0.011, hit: new Set(),
      physical: clear && !this.boss, echo: e, perfect: e.perfect && this.vaultFlash > 0 };
    this.event('relay', this.relay);
  }
  stepRelay(dt) {
    const q = this.relay, e = this.liveEcho();
    if (!q) return;
    if (!e || q.echo !== e || e.eaten || q.k >= 1) { this.relay = null; return; }
    q.t += dt; q.k = min(1, q.t / q.T);
    q.x = mix(this.x, e.x, q.k); q.s = mix(this.s, e.s, q.k);
    q.y = mix(this.y + 0.68, e.y + 0.68, q.k);
    if (q.physical && !this.boss && this.strikeFoe) {
      const r = q.perfect ? 2.4 : 1.32;
      for (const f of this.foes) {
        if (f.dead || f.off || f.friend || f.done || f.kind === 'pudding' || q.hit.has(f) ||
            abs(f.s - q.s) > r || abs(f.d.y + f.u + 0.72 - q.y) > r ||
            (f.x - q.x) ** 2 + (f.s - q.s) ** 2 > r * r || hypot(f.x - this.x, f.s - this.s) < 1.85) continue;
        if (this.strikeFoe(f, { kind: f.kind, way: 'echo' }, e.x - this.x, e.s - this.s)) {
          q.hit.add(f); this.event('relayHit', { x: f.x, s: f.s, y: f.d.y + f.u + 0.7 });
        }
      }
    }
    if (q.k < 1) return;
    e.relayAt = this.t;
    if (!this.boss) {
      const b = e.anchor === 'bell' ? e.target : this.seek(e)?.ref;
      if (b && bells.includes(b) && has(this, b) && !hostOf(b)?.gone &&
          this.t - (this.bellT[b.id] ?? -9) > 0.2) this.ring_(b, e);
    }
    this.event('relayEnd', e);
  }
  solidEcho() { const e = this.echo; return e && e.state !== 'pop' && !e.held && e.form !== 1 ? e : null; }
  liveEcho() { const e = this.echo; return e && e.state !== 'pop' && !e.held ? e : null; }
  // The place on its head follows it.
  lift_(jump) { const e = this.echo, r = this.echoRef; if (!this.solidEcho()) { r.y = -999; r.vx = r.vs = 0; if (this.ground === r) this.ground = null; return; } const x = e.x, s = e.s, y = e.y + HEAD[e.form], far = jump || r.y < -900 || hypot(x - r.x, s - r.s) > 1.2 || abs(y - r.y) > 1.2; if (far && this.ground === r) this.ground = null; r.vx = far ? 0 : x - r.x; r.vs = far ? 0 : s - r.s; r.vy = far ? 0 : y - r.y; r.x = x; r.s = s; r.y = y; }
  echoing(dt) {
    const e = this.echo; if (!e) return; e.age += dt; if (e.state === 'pop') { e.popT += dt / 0.6; if (e.popT >= 1) this.echo = null; return; } e.px = e.x; e.ps = e.s; e.py = e.y;
    if (e.state === 'run') { const m = e.tape, o = e.i * N, ci = m[o + 13], c = ci >= 0 && !movers[ci].gone ? movers[ci] : null, wasUp = !e.ground, wasV = e.vy; let x = m[o], s = m[o + 1], y = m[o + 2];
      if (c) { e.ox = c.x + m[o + 14] - x; e.os = c.s + m[o + 15] - s; e.oy = c.y + m[o + 16] - y; } else if (e.ox || e.os || e.oy) { const k = hypot(e.ox, e.os, e.oy) > 7 ? 0 : exp(-dt * 7); e.ox *= k; e.os *= k; e.oy *= k; if (hypot(e.ox, e.os, e.oy) < 1e-3) e.ox = e.os = e.oy = 0; } e.on = c;
      e.x = x + e.ox; e.s = s + e.os; e.y = y + e.oy; e.yaw = m[o + 3]; e.form = m[o + 4]; e.vx = m[o + 5]; e.vs = m[o + 6]; e.vy = m[o + 7]; e.phase = m[o + 8]; e.roll = m[o + 9]; e.ground = !!m[o + 10]; e.spin = m[o + 11]; if (m[o + 12] !== e.spinId) { e.spinId = m[o + 12]; e.struck = false; this.event('echospin', e); }
      if (e.ground && wasUp && wasV < -4) this.bump(e, -wasV); e.i++; e.t = e.i * STEP; if (e.i >= e.n) { e.state = 'hold'; e.vx = e.vs = e.vy = 0; if (c) this.pin_(e, c, e.x, e.s, e.y); else e.on = null; this.event('echohold', e); } }
    else {
      // A single-pedal gate releases its partner once Kiln is safely through.
      if (e.target?.lesson === 3 && this.s > 122.6) e.hold = min(e.hold, 0.15);
      e.hold -= dt; e.spin = max(0, e.spin - dt); if (e.on) { if (e.on.gone) { this.popEcho(); return; } e.x = e.on.x + e.rx; e.s = e.on.s + e.rs; e.y = e.on.y + e.ry; } if (e.hold <= 0) { this.popEcho(); return; } }
    if (e.held) { e.x = e.held.x; e.s = e.held.s; e.y = e.held.y; } if (!Number.isFinite(e.x + e.s + e.y)) { this.popEcho(); return; }
    if (this.count % 5 === 0) { e.trail.push({ x: e.x, s: e.s, y: e.y }); if (e.trail.length > 12) e.trail.shift(); } this.lift_(false); if (e.held) return;
    // Its blow and its weight are as real as his
    if (e.spin > 0) { if (e.spin < 0.27 && !e.struck) e.struck = this.strike(e); this.echoHit(e); }
    if (e.form === 3 && hypot(e.vx, e.vs) > 4.2 || e.spin > 0) for (const b of cell(e.x, e.s).B) { const g = b.g; if (g.broken || b.kind === 'wall' || !has(this, g) || e.y > b.y1 || e.y + 1 < b.y0) continue; if ((g.kind === 'crate' || g.kind === 'log' || g.kind === 'rock') && e.form === 3 && inside(b, e.x, e.s, 0.7) || g.kind === 'rock' && e.spin > 0 && inside(b, e.x, e.s, 1.5)) { g.broken = true; this.event('burst', g); } }
  }
  pin_(e, d, x, s, y) { e.on = d; e.rx = x - d.x; e.rs = s - d.s; e.ry = y - d.y; }
  echoHit() {} // foes.js may look at p.echo.spin itself, or put its own here
  // Is there room for him at this place, in this shape?
  fits(x, s, y, form = this.form) { return !this.solidAt(x, s, y + 0.03, 0.34, HEAD[form] - 0.06); }
  swap() {
    const e = this.echo; if (e.held) { this.event('deny'); return false; } const returnY = e.y + (e.anchor === 'vault' ? HEAD[0] : 0); let to = null, form = this.form; for (const f of this.form === 1 ? [1] : [this.form, 1]) { for (const [dx, ds, dy] of NUDGE) if (this.fits(e.x + dx, e.s + ds, returnY + dy, f)) { to = { x: e.x + dx, s: e.s + ds, y: returnY + dy }; form = f; break; } if (to) break; } if (!to) { this.event('deny'); this.say('No room there for the two of you', 1.4); return false; }
    const from = { x: this.x, s: this.s, y: this.y, yaw: this.yaw, form: this.form, phase: this.phase, roll: this.roll, ground: this.ground }, g = this.ground; if (g) this.leave(g); if (g === this.echoRef) from.ground = null;
    if (form !== this.form) { this.form = form; this.event('morph', form); } if (e.ground && this.vy < 0) this.vy = 0; if (e.anchor === 'vault') this.vy = max(4.5, this.vy); this.relay = null; this.x = to.x; this.s = to.s; this.y = this.py = to.y; this.ground = null; this.coyote = e.ground ? 0.11 : 0; this.air = e.ground ? 0 : 0.13; this.jumping = !e.ground; this.floated = false; this.updraft = this.mant = this.grind = null; this.liftT = 0; this.room = this.roomAt(this.x, this.s, this.y); this.swim = null; this.inv = max(this.inv, 0.25); this.cool = 0.22; this.castT = 1;
    Object.assign(e, { x: from.x, s: from.s, y: from.y, yaw: from.yaw, form: from.form === 4 ? 0 : from.form, phase: from.phase, roll: from.roll, ground: !!from.ground, vx: 0, vs: 0, vy: 0, spin: 0, state: 'hold', t: e.len, hold: e.swapped ? max(0.6, e.hold) : HOLD, holdMax: HOLD, anchor: null, target: null, perfect: false, swapped: true, trail: [], ox: 0, os: 0, oy: 0 }); if (from.ground?.mover) this.pin_(e, from.ground, e.x, e.s, e.y); else e.on = null; this.lift_(true); this.event('swap', { from, to, echo: e }); return true; }
  // Who stands here? 1 Kiln, 2 the echo, 3 both
  weigh(x, s, y, r, tall = 0.7) { let k = 0; if (this.mode === 'run' && this.ground && abs(this.y - y) < tall && hypot(this.x - x, this.s - s) < r + 0.25) k = 1; const e = this.liveEcho(); if (e && e.anchor !== 'vault' && (e.ground || e.state === 'hold') && abs(e.y - y) < tall && hypot(e.x - x, e.s - s) < r + 0.25) k |= 2; return k; }

  // ================= Things made for two =================
  gadgets(dt) {
    // Pedals: they go down under him, under the echo, and a pair of them does something
    const by = {}; for (const q of pedals) { if (!has(this, q) || hostOf(q)?.gone) { this.press[q.id] = near(this.press[q.id], 0, dt * 5); (by[q.pair ?? q.id] ||= []).push(0); continue; } const [x, s, y] = at(this, q), w = abs(s - this.s) > 60 && !this.echo ? 0 : this.weigh(x, s, y, q.r || 1.2), was = this.press[q.id], on = w > 0; this.press[q.id] = near(was, on ? 1 : 0, dt * (on ? 9 : 5)); q.by = w; if (on && !q.down) this.event('pedal', q, w); q.down = on; (by[q.pair ?? q.id] ||= []).push(on ? 1 : 0); }
    for (const id in by) { const all = by[id].every(Boolean), L = pedals.filter(q => (q.pair ?? q.id) === id); if (L.some(q => q.hold)) { if (all && !this.held.has(id)) { this.held.add(id); for (const w of L.flatMap(q => ids(q.does))) this.held.add(w); this.event('pair', { id, kind: 'pedal', hold: true, x: L[0].x, s: L[0].s, y: L[0].y }); } else if (!all && this.held.has(id)) { this.held.delete(id); for (const w of L.flatMap(q => ids(q.does))) this.held.delete(w); } } else if (all && !this.pulled.has(id)) this.paired(id, 'pedal', L); }
    for (const g of HOLDP) { const on = this.held.has(g.id) || this.pulled.has(g.id); if (on !== g.broken) { const b = boxes.find(b => b.g === g), hit = o => o && way(b, o.x, o.s, 0.55) && o.y < b.y1 && o.y > b.y0 - 1.4; if (on || !hit(this) && !hit(this.liveEcho())) { g.broken = on; this.event(on ? 'burst' : 'shut', g); } } }
    // Toys
    for (const q of toys) { if (q.mirrors) { this.toyAt[q.id] = byId(decks, q.mirrors)?.k || 0; continue; } const to = this.toyTo[q.id], was = this.toyAt[q.id]; if (was !== to) { this.toyAt[q.id] = near(was, to, dt / 1.5); if (this.toyAt[q.id] === to) { if (to) { this.pulled.add(q.id); if (q.does && !(q.did)) this.does(q); } else this.pulled.delete(q.id); this.event('toy', q, { end: true, k: to }); } } this.toyC[q.id] = max(0, (this.toyC[q.id] || 0) - dt); if (q.model && !q.pair && !this.toyC[q.id]) for (const b of [this, this.liveEcho()]) if (b && b.form === 3 && hypot(b.vx, b.vs) > 3 && this.toyNear(q, b)) this.push(q); }
    // Whistles that wait for something
    if (this.owned) for (const q of sails) if (q.needs && q.auto !== false && !this.lights.has(q.n) && (q.state === undefined || has(this, q)) && this.met(q.needs)) { this.sails[q.n] = min(1, this.sails[q.n] + dt / 0.9); if (this.sails[q.n] >= 1) this.raise(q.n); }
    // See-saws
    for (const d of TIPS) { const long = d.w >= d.d, R = max(d.w, d.d) / 2, U = b => clamp((long ? b.x - d.x : b.s - d.s) / R, -1, 1); let m = 0; const e = this.liveEcho(); if (this.ground === d) m += U(this); if (e && e.ground && inside(d, e.x, e.s, 0.2) && abs(e.y - d.y) < 1.4) m += U(e); if (!d.leaning) d.leaning = -0.6; const want = abs(m) < 0.06 ? sign(d.slope || -1) * 0.5 : clamp(m * 2, -1, 1); d.slope = near(d.slope, -want * min(0.2, 0.9 / R), dt * 0.9); this.tipA[d.id] = d.slope; }
    this.dancing(dt); }
  paired(id, kind, L) {
    if (this.echo?.target?.pair === id && this.echo.state === 'hold') this.echo.hold = min(this.echo.hold, 0.5);
    this.pulled.add(id); this.event('pair', { id, kind, x: L[0].x, s: L[0].s, y: L[0].y, list: L }); for (const w of new Set(L.flatMap(q => ids(q.does)))) this.does({ id, does: w }); }
  ring_(q, who) { this.bellT[q.id] = this.t; this.event('bell', q, who === this ? 1 : 2); const id = q.pair ?? q.id, L = bells.filter(b => (b.pair ?? b.id) === id); if (!this.pulled.has(id) && L.every(b => this.t - (this.bellT[b.id] ?? -9) <= JOLT)) this.paired(id, 'bell', L); }
  toyNear(q, b, r = 0) { const m = q.model; return hypot(m.x - b.x, m.s - b.s) < (q.r || 0.9) + 0.45 + r && abs(m.y - b.y) < 1.8; }
  push(q) { this.toyC[q.id] = 1.7; this.toyTo[q.id] = this.toyTo[q.id] ? 0 : 1; this.event('toy', q, { k: this.toyTo[q.id] }); }
  // Somebody lands on something hard: the far end of a see-saw flies up.
  bump(b, v) { for (const d of TIPS) { if (!has(this, d) || !inside(d, b.x, b.s, 0.2) || abs(b.y - d.y) > 1.6 || v < 5) continue; const long = d.w >= d.d, u = long ? b.x - d.x : b.s - d.s, me = long ? this.x - d.x : this.s - d.s; if (b !== this && this.ground === d && u * me < 0 && abs(me) > 0.6) { this.ground = null; this.vy = (typeof d.tip === 'number' ? d.tip : d.tip.power || 15) * clamp(0.75 + v / 40, 0.8, 1.15); this.jumping = true; this.floated = false; this.air = 0.05; this.coyote = 0; this.inv = max(this.inv, 0.3); this.event('seesaw', d); this.feat('seesaw'); } else this.event('clank', d); } }
  // The dance is a round: four steps alone, then his echo dances those four while he dances the next four.
  dancing(dt) {
    const D = this.dance; if (!TUNE.length) return; const e = this.liveEcho(), on = {}; let mine = null, its = null; for (const q of tiles) { const [x, s, y] = at(this, q); if (abs(s - this.s) > 40 || !has(this, q)) continue; const I = b => abs(b.x - x) <= q.w / 2 + 0.1 && abs(b.s - s) <= q.d / 2 + 0.1 && abs(b.y - y) < 0.5; if (this.ground && I(this)) { on[q.id] = 1; mine = q; } if (e && (e.ground || e.state === 'hold') && I(e)) { on[q.id] = (on[q.id] || 0) | 2; its = q; } }
    for (const q of tiles) { const a = on[q.id] || 0, b = this.tileOn[q.id] || 0; if (a & ~b) { this.tileT[q.id] = this.t; this.event('tile', q.note, { tile: q, echo: !(a & ~b & 1), good: !D.done && ((a & 1) && D.want === q.id || (a & 2) && D.wantEcho === q.id) }); } } this.tileOn = on; D.t += dt; if (D.done) { D.want = D.wantEcho = null; return; }
    const T = TUNE, back = why => { D.i = D.m = D.e = D.streak = 0; D.me = D.ec = false; D.with = null; this.event('danceback', why); if (why === 'slow') this.say('Once more, quicker: the steps in one breath', 2.4); if (why === 'alone') this.say('Once more: the first steps, then Echo, then dance on', 2.6); };
    if (D.i < HALF) { if (mine && mine.note === T[D.i]) { if (!D.i) D.t0 = this.t; D.i++; D.streak++; D.t = 0; if (D.i === HALF) this.event('echonow'); } else if (D.i && this.t - D.t0 > 3.6) back('slow'); D.want = tileOf(T[min(D.i, HALF - 1)])?.id ?? null; D.wantEcho = null; if (D.i === HALF) D.want = null; return; }
    if (!D.with) { if (e && e.state === 'run') D.with = e; else if (this.t - D.t0 > 3.95) { back('slow'); return; } D.want = tileOf(T[HALF]).id; D.wantEcho = null; if (!D.with) return; }
    if (its && e === D.with && D.e < HALF && its.note === T[D.e]) { D.e++; D.t = 0; D.streak++; } if (mine && D.m < HALF && mine.note === T[HALF + D.m]) { D.m++; D.t = 0; D.streak++; } D.me = D.m > D.e; D.ec = D.e > D.m; D.i = HALF + min(D.m, D.e); D.want = D.m < HALF ? tileOf(T[HALF + D.m]).id : null; D.wantEcho = D.e < HALF ? tileOf(T[D.e]).id : null;
    if (D.m === HALF && D.e === HALF) { D.done = true; D.i = TUNE.length; D.want = D.wantEcho = null; this.pulled.add('tune'); this.event('tune'); if (L['dance']?.does) this.does(L['dance']); this.feat('dance'); this.feat('tune'); } else if (!e || e !== D.with || e.swapped && D.e < HALF) back('alone'); }

  // ================= Finding his way about =================
  roomAt(x, s, y, m = 0) { let hit = null; for (const r of cell(x, s).R) if (abs(x - r.x) < r.w / 2 + m && abs(s - r.s) < r.d / 2 + m && y > r.y0 - 1 && y < r.y1 + 0.3 && has(this, r) && (!hit || r.w * r.d < hit.w * hit.d)) hit = r; return hit; }
  get snowy() { return this.drain < 0.5; }
  // The highest thing that would hold somebody whose feet are at y. For foes, blob shadows and lights.
  floorAt(x, s, y) { const r = this.roomAt(x, s, y), low = r && (r.floor || r.hosts.length); let ref = low ? this.floorRef : null, h = low ? r.y0 : VOID; if (this.snowy && HIGH > h) { h = HIGH; ref = this.snowRef; } const C = cell(x, s); for (const L of [C.D, movers]) for (const d of L) if (d.y > h - 1.2 && d.y <= y + 1.5 && inside(d, x, s, 0.1) && has(this, d)) { const Y = topAt(d, x, s); if (Y > h && Y <= y + 0.5) { h = Y; ref = d; } } for (const b of C.B) if (b.y1 > h && b.y1 <= y + 0.5 && !b.g.broken && inside(b, x, s, 0.1) && has(this, b.g)) { h = b.y1; ref = b.top; } return { ref, y: h }; }
  // Is there anything solid between two points?
  clear(x0, s0, y0, x1, s1, y1) { const l = hypot(x1 - x0, s1 - s0, y1 - y0), n = floor((l - 1.6) / 0.7); for (let i = 1; i <= n; i++) { const t = (0.5 + i * 0.7) / l, x = mix(x0, x1, t), s = mix(s0, s1, t), y = mix(y0, y1, t), C = cell(x, s); for (const L of [C.D, movers]) for (const d of L) if (d.kind !== 'rail' && y < d.y - 0.05 && y > d.y - d.deep && inside(d, x, s) && has(this, d) && !C.R.some(r => r.hosts.includes(d) && abs(x - r.x) < r.w / 2 && abs(s - r.s) < r.d / 2 && y > r.y0 && y < r.y1)) return false; for (const b of C.B) if (y < b.y1 && y > b.y0 && !b.g.broken && inside(b, x, s) && has(this, b.g)) return false; } return true; }

  // --- Coming back
  // A free spot on a deck: where he last stood on it, or the middle, or the first clear place round it.
  roost(d) { const q = this.spots.get(d); if (q && !this.solidAt(q.x, q.s, d.y + 0.05)) return q; const ok = (x, s) => !this.solidAt(x, s, d.y + 0.05) && inside(d, x, s, -0.9) && this.floorAt(x, s, d.y).ref === d, R = d.w === undefined ? d.r : min(d.w, d.d) / 2, S = d.w === undefined ? d.r : d.d / 2; if (ok(d.x, d.s - min(2.4, R * 0.4))) return { x: d.x, s: d.s - min(2.4, R * 0.4) }; for (let k = 0; k < 90; k++) { const a = k * 2.4 - PI / 2, r = sqrt((k + 1) / 92) * 1.3, x = d.x + cos(a) * r * (d.w === undefined ? d.r : d.w / 2), s = d.s + sin(a) * r * S; if (ok(x, s)) return { x, s }; } return { x: d.x, s: d.s }; }
  solidAt(x, s, y, m = BODY, head = 1.2) { const C = cell(x, s); for (const L of [C.D, movers]) for (const d of L) if (d.kind !== 'rail' && y < d.y - LIP && y + head > d.y - d.deep && inside(d, x, s, m) && has(this, d) && !C.R.some(r => r.hosts.includes(d) && abs(x - r.x) < r.w / 2 && abs(s - r.s) < r.d / 2)) return true; for (const b of C.B) if (y < b.y1 - LIP && y + head > b.y0 && !b.g.broken && !(head < 0.5 && (b.g.kind === 'knot' || b.g.kind === 'slot') && b.kind !== 'wall') && inside(b, x, s, m) && has(this, b.g)) return true; return false; }
  spawn(full) {
    const d = full ? this.checkpoint : this.safe; if (full) { this.hp = 3; this.revive(d); this.safe = d; } this.drop(); this.echo = null; this.echoRef.y = -999; this.forget(); const q = d === COURT && full ? { x: court.x, s: court.s - court.r * 0.45 } : this.roost(d);
    this.x = q.x; this.s = q.s; this.y = this.py = d.y; this.yaw = PI; this.vx = this.vs = this.vy = this.phase = this.roll = this.air = this.form = this.jumpQ = this.coyote = this.cool = this.stun = this.spinT = this.spinC = this.liftT = this.guardT = this.floatT = this.shield = this.castT = this.foldT = this.pinQ = 0; this.inv = full ? 0.8 : 1.4; this.jumping = this.floated = false; this.ground = d; this.updraft = null; this.mant = null; this.mode = 'run'; this.modeAge = 0; this.atk = null; this.grind = null; this.room = this.roomAt(this.x, this.s, this.y); this.onSnow = this.surf = false; this.boss = d === COURT && this.owned && this.unlocked && !this.won; if (this.boss) this.plan();
  }
  plan() {} // foes.js: start (or start again) the part of the fight p.lit says
  // --- What he has done and where he is
  finish(id) { const m = typeof id === 'object' ? id : marks.find(q => q.id === id); if (!m || this.done.has(m.id)) return false; this.done.add(m.id); this.event('mark', m); return true; }
  // A feat by its short name: the mark whose id or whose `feat` says so, if the level has one.
  feat(k) { const m = marks.find(q => q.feat === k || q.id === k || q.id === 'feat-' + k); return !!m && this.finish(m); }
  story() { const L = marks.filter(m => m.story && !this.done.has(m.id)); if (!L.length) return []; const P = L.filter(m => m.story === 1); if (P.length) return P; const Q = L.filter(m => m.light); return Q.length ? Q : L; }
  visit(d) { if (!d) return; const a = AREA[d.area] || this.area; if (a !== this.area) this.toArea(a); if (d === ALTAR && this.clean && !this.owned) this.feat('clean'); if (d.feat) this.feat(d.feat); }
  toArea(a) { const from = this.area; this.area = a; this.seenAreas.add(a.id); this.event('area', a, from); if (!this.seen.has(a)) { this.seen.add(a); this.event('enter', a); } }
  areaOf(x, s, y) { let hit = null; for (const a of areas) if (a !== ROAD && a.w && has(this, a) && abs(x - a.x) < a.w / 2 && abs(s - a.s) < a.d / 2 && (a.y0 === undefined || y > a.y0 - 1 && y < a.y1 + 1) && (!hit || a.w * a.d < hit.w * hit.d)) hit = a; return hit; }
  touchMarks() {
    for (const f of this.foes) if (!f.dead) this.live.add(f.i); else if (this.live.has(f.i)) { this.live.delete(f.i); this.beaten.add(f.i); }
    for (const m of CLOSE) if (!this.done.has(m.id) && hypot(m.x - this.x, m.s - this.s) < m.near && abs(m.y - this.y) < 3 && has(this, m)) this.finish(m);
    if (MINI && this.ground && abs(this.y - MINI.y) < 0.4) { const X = MINI.x + this.x * MINI.k, S = MINI.s + this.s * MINI.k, l = hypot(X - this.x, S - this.s); this.miniT = l < 1.3 ? this.miniT + STEP : 0; if (l < 1.3 && (this.miniT > 1.2 || this.spinT > 0) && this.feat('mini')) this.event('me', { x: X, s: S, y: MINI.y }); }
    if (!this.ground) return; const a = anvils.find(q => hypot(this.x - q.x, this.s - q.s) < 3.1 && abs(this.y - q.y) < 1.2 && has(this, q)) || null; if (a !== this.nearAnvil) { this.nearAnvil = a; if (a) { const first = !this.rung.has(a.id); this.rung.add(a.id); this.hp = 3; this.checkpoint = this.safe = decks[a.deck]; this.spots.set(decks[a.deck], this.by(a)); if (a.id === 'a-start') this.clean = true; this.event('anvil', a, first); } }
  }
  by(a) { const d = decks[a.deck]; for (let k = 0; k < 8; k++) { const b = atan2(d.s - a.s, d.x - a.x) + [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.1][k], x = a.x + cos(b) * 1.5, s = a.s + sin(b) * 1.5; if (inside(d, x, s, -0.5) && !this.solidAt(x, s, d.y + 0.05)) return { x, s }; } return { x: a.x, s: a.s }; }
  warp(id) { const a = byId(anvils, id); if (!a || !this.rung.has(id) || !has(this, a) || this.mode !== 'run' || this.won || this.arc) return false; this.drop(); this.pour = { from: { x: this.x, s: this.s, y: this.y }, to: a }; this.clean = false; this.vx = this.vs = this.vy = 0; this.enter('pour'); this.event('pour', a); return true; }
  beside(a) { const d = decks[a.deck], q = this.by(a); this.x = q.x; this.s = q.s; this.y = this.py = d.y; this.ground = d; this.nearAnvil = a; this.room = this.roomAt(q.x, q.s, d.y); this.visit(d); }
  poured() { const a = this.pour.to, h = this.hp; this.pour = null; this.checkpoint = this.safe = decks[a.deck]; this.boss = false; this.spawn(false); this.hp = h; this.beside(a); if (a.id === 'a-start') this.clean = true; this.event('poured', a); }
  save() { const L = (set, list) => [...set].map(q => list.indexOf(q)).filter(i => i >= 0), on = list => list.flatMap((g, i) => g.broken ? [i] : []); return { v: 1, done: [...this.done], strays: L(this.saved, strays), cores: L(this.found, cores), drops: L(this.caught, drops), rung: [...this.rung], areas: [...this.seenAreas], lights: [...this.lights], owned: !!this.owned, plugs: on(plugs.map(g => g.hold ? {} : g)), crates: on(gates), pulled: [...this.pulled], toys: Object.keys(this.toyTo).filter(k => this.toyTo[k]), driven: decks.filter(d => d.drive && !d.drive.back && d.k >= 1).map(d => d.id), ridden: [...this.ridden], stack: this.stack, beaten: [...this.beaten], line: Math.round(this.line), anvil: anvils.find(a => a.deck === this.checkpoint.i && this.rung.has(a.id))?.id || null, checkpoint: this.checkpoint.i }; }
  load(o) {
    this.reset(); if (typeof o === 'string') try { o = JSON.parse(o); } catch { return false; } if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    const L = v => Array.isArray(v) ? v : [], pick = (v, list) => [...new Set(L(v))].filter(i => Number.isInteger(i) && i >= 0 && i < list.length), known = (v, list) => L(v).filter(id => list.some(q => q.id === id));
    this.owned = o.owned === true; this.done = new Set(known(o.done, marks).filter(id => id !== 'keeper')); for (const i of pick(o.strays, strays)) this.saved.add(strays[i]); for (const i of pick(o.cores, cores)) this.found.add(cores[i]); for (const i of pick(o.drops, drops)) this.caught.add(drops[i]); this.rung = new Set(known(o.rung, anvils)); this.seenAreas = new Set([ROAD.id, ...known(o.areas, areas)]); this.pulled = new Set(L(o.pulled).filter(id => typeof id === 'string')); for (const id of known(o.toys, toys)) this.toyAt[id] = this.toyTo[id] = 1; for (const id of known(o.driven, decks)) byId(decks, id).k = 1; this.ridden = new Set(known(o.ridden, passers)); this.stack = +o.stack > 0 ? min(99, +o.stack) : 0; this.line = +o.line > 0 ? +o.line : 0; this.beaten = new Set(pick(o.beaten, this.foes));
    if (this.owned) for (const n of L(o.lights)) if (sails.some(q => q.n === n)) this.lights.add(n); for (const q of sails) this.sails[q.n] = this.lights.has(q.n) ? 1 : 0; for (const m of marks) if (m.light) this.lights.has(m.light) ? this.done.add(m.id) : this.done.delete(m.id); this.unlocked = this.lights.size >= 3; if (this.unlocked) { this.drain = 1; this.drainT = 9; this.speed = 30; } if (this.pulled.has('tune')) { this.dance.done = true; this.dance.i = this.dance.n; }
    for (const m of marks) if (m.story === 1) this.owned ? this.done.add(m.id) : this.done.delete(m.id); for (const m of marks) { if (m.stray !== undefined) this.saved.has(strays[m.stray]) ? this.done.add(m.id) : this.done.delete(m.id); if (m.core !== undefined) this.found.has(cores[m.core]) ? this.done.add(m.id) : this.done.delete(m.id); }
    for (const i of pick(o.plugs, plugs)) if (plugs[i].kind !== 'knot') plugs[i].broken = true; for (const i of pick(o.crates, gates)) if (gates[i].kind === 'crate') gates[i].broken = true; for (const id of [...this.pulled]) { this.does(byId(pulls, id) || { id, does: id }, true); }
    const ok = d => d && !d.mover && d !== COURT && has(this, d), a = anvils.find(q => q.id === o.anvil && this.rung.has(q.id) && has(this, q)), d = a ? decks[a.deck] : Number.isInteger(o.checkpoint) ? decks[o.checkpoint] : null; this.clean = false; this.move(0); this.checkpoint = this.safe = ok(d) ? d : HOME; this.spawn(true); if (a && d === this.checkpoint) this.beside(a); else this.visit(this.checkpoint); this.seenAreas.add(this.area.id); return true;
  }
  say(text, time = 2) { this.notice = text; this.noticeT = time; }
  enter(m) { this.mode = m; this.modeAge = 0; if (m !== 'run') { if (m !== 'dawn') { this.popEcho(); this.forget(); } this.arc = this.tube = this.swim = this.hang = null; } }

  // ================= Buttons =================
  get pinned() { return this.form === 1 && this.low(); }
  // Something too low to stand up under.
  low() { const C = cell(this.x, this.s); for (const b of C.B) if (!b.g.broken && this.y + 1.2 > b.y0 && this.y < b.y1 - LIP && inside(b, this.x, this.s, BODY - 0.08) && has(this, b.g)) return true; for (const L of [C.D, movers]) for (const d of L) if (d.kind !== 'rail' && this.y < d.y - LIP && this.y + 1.2 > d.y - d.deep && this.y + 0.3 < d.y - d.deep + 0.1 && inside(d, this.x, this.s) && has(this, d)) return true; return false; }
  get busy() { return this.mode !== 'run' || this.stun > 0 || !!this.arc || !!this.tube; }
  jump() { if (this.watching) { if (this.drainT > 1.4) this.skipped = true; return; } if (this.busy) return; if (this.hang) { this.unhook(8.6); return; } if (this.swim) { this.strokeQ = 0.12; return; }
    if (this.ground || this.coyote > 0) { this.jumpQ = 0.15; return; } if (this.form === 4) { this.form = 0; this.floatT = 0; this.event('morph', 0); } else if (!this.floated && !(this.liftT > 0) && this.air > 0.12 && !this.soon()) { this.floated = true; this.form = 4; this.floatT = 1.8; this.vy = max(this.vy * 0.4, -0.5); this.event('float'); this.event('morph', 4); } else this.jumpQ = 0.15; }
  // About to land? Then the press was meant for the next jump, not for the wings.
  soon() { if (this.vy > -2) return false; const y = this.y, f = this.surface(this.x, this.s, 0.05); this.py = this.y; return !!f && y - f.y < -this.vy * 0.13 && y - f.y > -0.5; }
  shape(n) { if (this.busy || this.pinned) return; if (this.hang) this.unhook(0); this.form = this.form === n ? 0 : n; this.floatT = 0; this.event('morph', this.form); }
  spin() { if (this.busy || this.spinC > 0 || this.pinned || this.hang) return; if (this.form) { this.form = 0; this.event('morph', 0); } this.spinT = 0.34; this.spinC = 0.5; this.spinId = (this.spinId || 0) + 1; this.struck = false; this.event('spin'); this.sendRelay(); }
  retry() { if (this.mode === 'run' && !this.won) { this.full = true; this.drop(); this.enter('lost'); this.event('lost', 'retry'); } }
  drop() { this.dvx = this.dvs = 0; this.arc = this.tube = this.swim = this.hang = null; this.crank = 0; }
  // The power button: he comes out of the past, or the two change places. Also in the air, also while falling, never in the way of a jump.
  flip() {
    if (this.mode !== 'run' || this.watching) return; if (!this.owned) { this.say('You need the cuff for that', 1.6); return; } if (this.arc || this.tube) return; if (this.hang) this.unhook(0); if (this.cool > 0) { this.pinQ = 0.16; return; } this.pinQ = 0; const e = this.echo; if (e && e.state !== 'pop') { this.swap(); this.cool = 0.22; return; } if (this.castSwitchline()) this.cool = 0.22; }
  // Let him sing: the third one opens the tunnel.
  wind(n, k) { if (this.lights.has(n)) return; this.sails[n] = min(1, this.sails[n] + k); this.event('sail', { n, k: this.sails[n] }); if (this.sails[n] >= 0.995) this.raise(n); }

  // ================= What a strike reaches. by: he himself or his echo =================
  seek(by = this) {
    if (this.mode !== 'run' || this.won || this.arc || this.tube) return null; const X = by.x, S = by.s, Y = by.y, fx = sin(by.yaw), fs = -cos(by.yaw); let best = null, bk = 1e9; const see = (kind, ref, x, s, y, reach, bias = 0, tall = 2.4) => { const dx = x - X, ds = s - S, l = hypot(dx, ds); if (l > reach || abs(y - Y) > tall) return; const k = l - (l > 0.2 ? 0.8 * (dx * fx + ds * fs) / l : 0) + bias; if (k < bk) { bk = k; best = { kind, id: ref.id ?? ref.n, ref, x, s, y }; } };
    for (const q of sails) if (this.owned && !this.lights.has(q.n) && has(this, q)) see('sail', q, q.x, q.s, q.y + 1, 3.3, 0.6, 3); for (const q of pulls) if (q.kind !== 'sail' && has(this, q) && (!this.pulled.has(q.id) || q.again || OFTEN(q))) see(q.kind, q, ...at(this, q), 2.5, -0.5);
    for (const q of bells) if (has(this, q)) see('bell', q, ...at(this, q), 2.5, -0.4, 2.8); for (const q of toys) if (q.model && has(this, q)) see('toy', q, q.model.x, q.model.s, q.model.y, (q.r || 0.9) + 1.5, 0); return best; }
  strike(by = this) { const a = this.seek(by); if (!a) { if (this.globe > 0.3 && by === this) { this.shake = 1; this.event('globe', { shake: true }); return true; } return false; } const o = a.ref; switch (a.kind) { case 'bell': this.ring_(o, by); return true; case 'toy': if (o.pair && !this.toyTo[o.id]) { this.event('deny', o); if (by === this) this.say('It wants both points at the same time', 2); return true; } if (o.pair || this.toyC[o.id] > 0) return true; this.push(o); return true;
      case 'sail': if (o.needs && !this.met(o.needs)) { this.event('deny', o); if (by === this) this.say(o.hint || 'It will sing when two do their part', 2.2); return true; } this.wind(o.n, 1); return true;
      default: if (o.two) { const w = o.by2 ||= [-9, -9]; w[by === this ? 0 : 1] = this.t; if (abs(w[0] - w[1]) > 0.8) { this.event('half', o); return true; } } this.pull_(o); return true; } }
  pull_(o) { const again = this.pulled.has(o.id); if (o.again && again) { this.pulled.delete(o.id); for (const w of ids(o.does)) this.pulled.delete(w); this.event('pull', o, { off: true }); return; } this.pulled.add(o.id); this.event('pull', o, { again }); if (!again || OFTEN(o)) this.does(o); }
  // What a pull does: opens a plug, a gate, a shelf, or lets a whistle sing. Decks and walls ask for it themselves with needs / until.
  does(o, quiet = false) { if (!o || o.does === undefined || o.does === null) return; for (const id of ids(o.does)) { if (typeof id === 'number') { if (id >= 1 && id <= 3 && !quiet && this.owned && sails.some(q => q.n === id)) this.raise(id); continue; } const w = /^sail(\d)$/.exec(id); if (w) { if (!quiet && this.owned) this.raise(+w[1]); continue; } if (id === 'shake') { if (!quiet) { this.shake = 1; this.event('globe', { shake: true }); } continue; } if (id === 'sneeze') { if (!quiet) this.sneeze(o); continue; } const y = byId(toys, id); if (y) { if (!quiet && !this.toyTo[id]) { this.toyTo[id] = 1; this.toyC[id] = 1.7; this.event('toy', y, { k: 1 }); } if (!quiet) continue; this.pulled.add(id); continue; }
    const wh = /^whistle(\d)$/.exec(id); if (wh && !quiet) { this.event('whistle', +wh[1], o); } const m = /^pop(\d+)$/.exec(id), k = m ? popups.findIndex(q => q.id === +m[1] || q.id === id) : -1; if (k >= 0 && !this.popWant[k]) { this.popWant[k] = 1; if (quiet) this.pops[k] = 1; else this.event('popup', popups[k]); } this.pulled.add(id); if (wh) this.sung(); const g = plugs.find(q => q.id === id) || gates.find(q => q.id !== undefined && q.id === id); if (g && !g.hold && !g.broken) { g.broken = true; if (!quiet) this.event('burst', g); } } }
  sneeze(o) { this.event('sneeze', o); if (o && hypot(this.x - o.x, this.s - o.s) < 8 && this.ground) { this.ground = null; this.vy = 11; this.jumping = true; this.floated = false; this.coyote = 0; } }
  sung() { if ([4, 5, 6, 7].every(n => this.pulled.has('whistle' + n) || !pulls.some(q => ids(q.does).includes('whistle' + n))) && this.lights.size >= 3) this.feat('whistles'); }
  raise(n) { if (this.lights.has(n)) return; this.lights.add(n); this.sails[n] = 1; this.event('whistle', n); this.event('light', n); this.sung(); const m = marks.find(m => m.light === n); if (m) this.finish(m); this.say((sails.find(q => q.n === n)?.name || 'Signal Whistle') + ' sings. ' + this.lights.size + ' of 3', 2.6); if (this.lights.size >= 3 && !this.unlocked) { this.unlocked = true; this.draining = true; this.drainT = 0; this.skipped = false; this.popEcho(); this.event('unlock'); this.event('drain'); this.say('All three together! Hold on, the great tunnel', 4); } }

  // ================= Being hurt =================
  slip(kind) { if (this.mode !== 'run') return; this.clean = false; this.drop(); this.hp--; this.hits++; this.full = this.hp <= 0; if (this.full) this.deaths++; this.enter('lost'); this.event('lost', kind); }
  hurt(dx, ds) {
    if (this.inv > 0 || this.mode !== 'run' || this.arc || this.tube) return false; this.clean = false; this.hp--; this.hits++; if (this.hp <= 0) { this.drop(); this.deaths++; this.full = true; this.enter('lost'); this.event('lost', 'melt'); return true; }
    const l = hypot(dx, ds) || 1; this.vx = dx / l * 5.4; this.vs = ds / l * 5.4; this.vy = 5; this.ground = null; this.jumping = false; this.coyote = this.liftT = 0; this.stun = 0.24; this.inv = 1.6; if (!this.pinned) this.form = 0; this.event('hurt'); return true;
  }
  win() { if (this.won) return; this.won = true; this.lit = 3; this.drop(); this.enter('dawn'); this.finish('keeper'); this.event('won'); }

  // ================= What holds him and what stops him =================
  // The highest footing not above his last step. Decks, walls, the snow, his own head.
  surface(x, s, m = 0) {
    const y = max(this.y, this.py ?? this.y) + LIP; let hit = null; const C = cell(x, s); for (const L of [C.D, movers]) for (const d of L) { const g = d === this.ground ? 0.25 : 0; if (d.y - 1.1 <= y + g && (!hit || d.y > hit.y - 1.1) && inside(d, x, s, d.kind === 'rail' ? m + 0.32 : m) && has(this, d)) { const Y = topAt(d, x, s); if (Y <= y + g && (!hit || Y > hit.y)) hit = { ref: d, y: Y }; } } for (const b of C.B) if (b.y1 <= y && (!hit || b.y1 > hit.y) && !b.g.broken && inside(b, x, s, m) && has(this, b.g)) hit = { ref: b.top, y: b.y1 };
    const e = this.echoRef; if (e.y > -900 && e.y <= y + (this.ground === e ? 0.3 : 0) && (!hit || e.y > hit.y) && inside(e, x, s, m)) hit = { ref: e, y: e.y };
    const r = this.room; if (r && (r.floor || r.hosts.length) && abs(x - r.x) < r.w / 2 && abs(s - r.s) < r.d / 2 && this.y > r.y0 - 1 && this.y < r.y1 + 0.3 && (!hit || hit.y < r.y0)) { this.floorRef.y = r.y0; this.floorRef.area = r.area; hit = { ref: this.floorRef, y: r.y0 }; } if (this.snowy && (!hit || hit.y < HIGH) && y > HIGH - 1) hit = { ref: this.snowRef, y: HIGH }; return hit;
  }
  // Things have sides: he slides along them. Close under a rim, pushing at it, he pulls himself up.
  solids(px, ps, py = this.y) {
    this.touch = null; const head = HEAD[this.form], y = this.y, mant = this.mant, inn = this.input, im = inn ? hypot(inn.x, inn.s) : 0; let bad = false; if (this.t < this.ghostS) return;
    for (let n = 0; n < 4; n++) { bad = false; const C = cell(this.x, this.s), room = this.roomAt(this.x, this.s, y), test = (o, top, bottom, ref) => {
      if (y >= top - LIP - 0.01 || mant && mant.ref === ref) return; if (y + head <= bottom + 0.02) return; const q = way(o, this.x, this.s, BODY - 0.02); if (!q) return; const b = o.top ? o : null, hang = y + head - bottom; if (hang < 0.55 && hang < q[2] && q[2] > 0.5) { if (!this.ground) { this.y = min(this.y, bottom - head); this.vy = min(this.vy, 0); } return; } // his head touches a ceiling (wings are taller than legs): down, never out sideways
     
      if (b) { const g = b.g; this.touch = g; if (b.kind !== 'wall') { const v = abs(this.vx * q[0] + this.vs * q[1]), k = g.kind; if ((k === 'crate' || k === 'log') && this.form === 3 && v > 4.2 || k === 'rock' && (this.spinT > 0 || this.form === 3 && v > 6)) { g.broken = true; this.event('burst', g); return; } if ((k === 'knot' || k === 'slot') && this.form === 1 && (y - b.y0 < 0.4 || this.swim)) return; } }
      if (!this.ground && !this.swim && this.form !== 3 && this.form !== 1 && this.vy < 4.5 && y > top - GRAB && im > 0.3 && (inn.x * q[0] + inn.s * q[1]) / im < -0.35 && !this.solidAt(this.x - q[0] * (q[2] + 0.2), this.s - q[1] * (q[2] + 0.2), top + 0.05)) { this.mant = { ref, t: 0.4 }; this.vy = max(this.vy, sqrt(52 * (top - y + 0.22))); this.event('mantle'); return; }
      bad = true; this.x += q[0] * (q[2] + 1e-4); this.s += q[1] * (q[2] + 1e-4); const v = this.vx * q[0] + this.vs * q[1]; if (v < 0) { this.vx -= v * q[0]; this.vs -= v * q[1]; } };
      for (const L of [C.D, movers]) for (const d of L) { if (y >= d.y + 1.1 || d.kind === 'rail' || !has(this, d)) continue; const top = topAt(d, this.x, this.s); if (y >= top - LIP - 0.01) continue; if (room && room.hosts.includes(d)) continue; const low = top - d.deep;
        if (this.room && this.room.hosts.includes(d) && inside(d, this.x, this.s) && y < d.y - LIP) { const r = this.room, X = r.w / 2 - 0.05, S = r.d / 2 - 0.05, x = clamp(this.x, r.x - X, r.x + X), s = clamp(this.s, r.s - S, r.s + S); if (abs(x - this.x) + abs(s - this.s) > 1e-6 && abs(x - this.x) < 1.2 && abs(s - this.s) < 1.2) { if (x !== this.x) this.vx = 0; if (s !== this.s) this.vs = 0; this.x = x; this.s = s; } continue; } test(d, top, low, d); }
      for (const b of C.B) if (!b.g.broken && has(this, b.g)) test(b, b.y1, b.y0, b.top); if (!bad) break; }
    if (bad && !this.solidAt(px, ps, y, BODY - 0.1, head)) { this.x = px; this.s = ps; this.vx *= 0.5; this.vs *= 0.5; }
    if (this.spinT > 0) for (const b of cell(this.x, this.s).B) if (b.g.kind === 'rock' && !b.g.broken && hypot(this.x - b.x, this.s - b.s) < 1.9 && abs(y - b.y0) < 2) { b.g.broken = true; this.event('burst', b.g); }
  }
  // Undersides and ceilings.
  ceil(py) { const head = HEAD[this.form], C = cell(this.x, this.s), stop = b => { if (py + head <= b + 0.06 && this.y + head > b) { this.y = b - head; this.vy = min(this.vy, 0); } }; if (this.vy > 0) { for (const L of [C.D, movers]) for (const d of L) if (d.kind !== 'rail' && inside(d, this.x, this.s, -0.1) && has(this, d)) stop(d.y - d.deep); for (const b of C.B) if (!b.g.broken && inside(b, this.x, this.s, -0.1) && has(this, b.g)) stop(b.y0); } const r = this.room; if (r && this.vy > 0 && r.closed !== false && !this.updraft && this.y + head > r.y1 && py + head <= r.y1 + 0.3) { this.y = r.y1 - head; this.vy = min(this.vy, 0); } }
  bounds() { const X = WIDE - 5; if (abs(this.x) > X) { this.x = clamp(this.x, -X, X); this.vx = 0; } if (this.s < -8 || this.s > END + 3) { this.s = clamp(this.s, -8, END + 3); this.vs = 0; } if (this.boss && !this.won && this.leash >= 0) { const R = this.leash || court.r - 0.5, dx = this.x - court.x, ds = this.s - court.s, l = hypot(dx, ds); if (l > R) { this.x = court.x + dx / l * R; this.s = court.s + ds / l * R; const v = (this.vx * dx + this.vs * ds) / l; if (v > 0) { this.vx -= v * dx / l; this.vs -= v * ds / l; } } } }
  // His speed is measured from what he stands on. Stepping off a moving thing he keeps its speed, landing on it he takes it off again.
  leave(g) { if (!g) return; const m = 1 / STEP, x = (g.vx || 0) * m, s = (g.vs || 0) * m; if (hypot(x, s) > 26) return; this.vx += x; this.vs += s; this.dvx = x; this.dvs = s; }
  board(g) { const m = 1 / STEP, x = (g.vx || 0) * m, s = (g.vs || 0) * m; if (hypot(x, s) > 26) return; this.vx -= x; this.vs -= s; }
  arrive(d, y, impact) {
    this.dvx = this.dvs = 0; const first = d !== this.ground, air = this.air; if (first) { if (this.ground) this.leave(this.ground); this.board(d); } this.ground = d; this.y = y; this.vy = this.air = 0; this.jumping = this.floated = false; this.liftT = 0; this.mant = null; if (this.form === 4) { this.form = 0; this.event('morph', 0); } if (impact > 4) { this.event(d === this.snowRef ? 'snowland' : 'land', min(1, impact / 16)); if (d.tip) this.bump(this, impact); if (this.globe > 0.5 && impact > 6) { this.shake = 1; this.event('globe', { shake: true }); } }
    if (d === this.echoRef) { if (first && air > 0.1) { this.stack++; this.event('stack', this.stack); if (this.stack >= 3) this.feat('head'); } return; } this.vaulted = false; if (d === this.snowRef) return;
    if (d.kind in SOFT && this.form !== 1) { const still = !this.input || hypot(this.input.x, this.input.s) < 0.1, calm = d.kind === 'seat' || d.kind === 'bed', top = d.power || SOFT[d.kind]; if (!calm || impact > 4.6) { const v = this.jumpQ > 0 ? top * (calm ? 1.24 : 1.1) : calm && still ? min(top, impact * 0.72) : top; if (v > 3.6) { this.vy = v; this.jumpQ = 0; this.leave(d); this.ground = null; this.coyote = 0; this.jumping = true; this.air = 0.05; d.hit = this.t; this.sprung(d); if (d.fling) { this.vx = d.fling[0]; this.vs = d.fling[1]; if (d.fling[2]) this.vy = d.fling[2]; this.liftT = 0.45; this.liftX = this.vx; this.launchV = this.vs; } if (this.form && !calm) this.form = 0; this.event(d.sound || (d.kind === 'bed' ? 'bed' : 'bounce'), d); this.visit(d); return; } } }
    if (d.ferry) { const q = d.passer; this.passerOn = q; if (first) { this.event('passer', q); if (!this.ridden.has(q.id)) { this.ridden.add(q.id); if (ferries.every(f => this.ridden.has(f.passer.id))) this.feat('passers'); } } return; } if (d.kind === 'plate' && first) this.event('plate', d);
    this.visit(d); if (d.i < 0 || !decks[d.i]) return; if (REST.has(d.kind) && !d.mover && !d.tip && has(this, d) && !(d.state === 0 && this.unlocked) && d.pop === undefined) this.safe = d; if (d.cp && d !== this.checkpoint && d !== COURT) { this.checkpoint = d; if (!this.rested.has(d)) { this.rested.add(d); const h = this.hp; this.hp = 3; this.event('checkpoint', h < 3); } }
    if (d === COURT && this.owned && this.unlocked && this.drain >= 1 && !this.boss && !this.won) { this.boss = true; this.checkpoint = COURT; this.hp = 3; this.plan(); this.event('boss'); }
  }
  sprung(d) { if (BEDS.includes(d)) { this.bedded.add(d.id); if (this.bedded.size >= BEDS.length) this.feat('beds'); } }
  gather() {
    const beam = this.relay?.physical && !this.boss ? this.relay : null;
    for (const [q, c] of PLACED) {
      if (this.caught.has(q)) continue;
      const k = rides(q) ? place(q) : c;
      const near = abs(k[1] - this.s) < 2 && (this.x - k[0]) ** 2 + (this.s - k[1]) ** 2 + (this.y + 0.6 - k[2]) ** 2 < 1.7;
      const swept = beam && abs(k[1] - beam.s) < 2 && (beam.x - k[0]) ** 2 + (beam.s - k[1]) ** 2 + (beam.y - k[2]) ** 2 < 2.25;
      if ((near || swept) && has(this, q) && !(q.on && hostOf(q)?.gone)) { this.caught.add(q); this.event('drop', k); }
    }
    const got = q => { const k = q.on ? at(this, q) : [q.x, q.s, q.y]; return abs(k[1] - this.s) < 2 && has(this, q) && (this.x - k[0]) ** 2 + (this.s - k[1]) ** 2 + (this.y + 0.6 - k[2]) ** 2 < 2.5; };
    for (const q of cores) if (!this.found.has(q) && got(q)) { this.found.add(q); this.event('core', q); const i = cores.indexOf(q), m = marks.find(m => m.core === i); if (m) this.finish(m); }
    for (const q of strays) if (!this.saved.has(q) && !(q.cage && !this.pulled.has(q.cage)) && got(q)) { this.saved.add(q); this.event('stray', q); const m = marks.find(m => m.stray === q.i); if (m) this.finish(m); this.say(q.name + ' found. ' + this.saved.size + ' of ' + strays.length + ' Calves', 2.6); }
    const r = this.roomAt(this.x, this.s, this.y); if (r !== this.room) { this.room = r; if (r && !this.seen.has(r)) { this.seen.add(r); this.event('enter', r); } if (r && AREA[r.area] && r.area !== this.area.id) this.toArea(AREA[r.area]); }
  }
  get mid() { return 0.6; }
  finishGift() { this.x = ALTAR.x; this.s = ALTAR.s; this.y = this.py = ALTAR.y; this.yaw = PI; this.form = 0; this.ground = ALTAR; this.safe = this.checkpoint = ALTAR; this.vx = this.vs = this.vy = this.castT = 0; this.enter('run'); this.forget(); this.inv = 0.6; this.event('worn'); this.finish(marks.find(m => m.story === 1) || 'power'); }
  gifting(dt) { // The snow stands still, then falls up; he rises, and the Kilns of the last minute run into him from every side; the cuff snaps shut, time starts again with a jolt.
    const t = this.modeAge, d = ALTAR, g = smooth(t / 0.9), rise = smooth((t - 1.0) / 1.6), dive = clamp((t - 4.3) / 0.5); this.x = mix(this.g0.x, d.x, g); this.s = mix(this.g0.s, d.s, g); this.y = d.y + (2.2 + 0.5 * smooth((t - 3.9) / 0.4)) * rise * (1 - dive * dive) + 0.05 * sin(t * 3) * rise * (1 - dive); this.yaw = this.g0.yaw + ang(PI, this.g0.yaw) * g + (PI+.39)*smooth((t-1.22)/1.64)+(PI-.39)*smooth((t-4.03)/.81); this.vy = 0; this.ground = t < 1 || t >= 4.8 ? d : null; this.air = max(0, t - 1); this.castT = t > 4.75 ? max(0, 1 - (t - 4.75) / 0.6) : 0;
    for (const [k, at] of [['stir', 0.9], ['lift', 1.0], ['melt', 1.05], ['bloom', 2.6], ['clasp', 3.3], ['born', 3.6], ['snap', 4.3], ['bang', 4.8]]) if (t >= at && t - dt < at) this.event(k); if (t >= GIFT) this.finishGift(); }

  // ================= Flying by himself: the caboose's scoop, the steam, a sneeze =================
  toss(to, high = 6, T = 1.6, kind = 'toss') { this.ground = null; this.form = 0; this.swim = this.tube = null; this.dvx = this.dvs = 0; this.arc = { kind, t: 0, T, k: 0, x0: this.x, s0: this.s, y0: this.y, x1: to.x, s1: to.s, y1: to.y, h: high }; this.mant = this.grind = null; this.stun = 0; this.inv = max(this.inv, T + 0.3); this.onSnow = this.surf = false; this.jumping = false; }
  arcing(dt) { const a = this.arc, x = this.x, s = this.s, y = this.y; a.t += dt; a.k = min(1, a.t / a.T); const k = a.k, e = k * k * (3 - 2 * k) * 0.4 + k * 0.6; this.x = mix(a.x0, a.x1, e); this.s = mix(a.s0, a.s1, e); this.y = mix(a.y0, a.y1 + 0.4, k) + 4 * a.h * k * (1 - k); this.vx = (this.x - x) / dt; this.vs = (this.s - s) / dt; this.vy = (this.y - y) / dt; this.air += dt; this.roll += dt * 6; if (hypot(this.vx, this.vs) > 1) this.yaw += ang(atan2(this.vx, -this.vs), this.yaw) * -expm1(-dt * 8); if (k >= 1) { this.arc = null; this.vx = clamp(this.vx * 0.12, -3, 3); this.vs = clamp(this.vs * 0.12, -3, 3); this.vy = -6; this.py = this.y; this.floated = false; this.room = this.roomAt(this.x, this.s, this.y); this.event('arced', a); } }
  // Under the open sky over the place he last rested: the roof, if that place is indoors.
  skyOver(d) { const a = anvils.find(q => q.deck === d.i && this.rung.has(q.id)), q = a ? this.by(a) : this.roost(d); let best = null; for (const o of cell(q.x, q.s).D) if (!o.mover && has(this, o) && o.y <= 9 && o.y >= d.y - 0.01 && inside(o, q.x, q.s, -0.3) && (!best || o.y > best.y) && !this.solidAt(q.x, q.s, o.y + 0.05)) best = o; return best && best !== d ? { x: q.x, s: q.s, y: best.y } : { x: q.x, s: q.s, y: d.y }; }
  scoop() { const to = this.skyOver(has(this, this.checkpoint) ? this.checkpoint : HOME), l = hypot(to.x - this.x, to.s - this.s); this.toss(to, clamp(9 + l * 0.05, 9, 22), clamp(1.5 + l / 95, 1.5, 3.6), 'scoop'); this.event('scoop', to); }
  puff() { let best = null, bd = 1e9; if (this.boss) best = { x: court.x + clamp(this.x - court.x, -4, 4), s: court.s + clamp(this.s - court.s, -4, 4), y: court.y }; else for (const d of decks) { if (d.mover || d.tip || d.pop !== undefined || d === COURT && !this.owned || d.y < -3 || d.y > 6 || !REST.has(d.kind) || (d.w === undefined ? d.r : min(d.w, d.d) / 2) < 1.5 || !has(this, d)) continue; const X = d.w === undefined ? d.r * 0.6 : d.w / 2 - 1.3, S = d.w === undefined ? d.r * 0.6 : d.d / 2 - 1.3, x = clamp(this.x, d.x - X, d.x + X), s = clamp(this.s, d.s - S, d.s + S), l = hypot(x - this.x, s - this.s) + abs(d.y) * 0.3; if (l < bd && l < 80 && !this.solidAt(x, s, d.y + 0.05) && this.floorAt(x, s, 14).ref === d) { bd = l; best = { x, s, y: d.y }; } } best ||= this.skyOver(this.checkpoint); const l = hypot(best.x - this.x, best.s - this.s); this.toss(best, 6 + l * 0.08, clamp(1.4 + l / 60, 1.4, 3), 'puff'); this.event('puff', best); }
  // Pneumatic post: a puddle goes in at one end and comes out at the other.
  posting(dt) { const o = this.tube, P = o.ref.path; o.d += (o.ref.v || 17) * dt; let l = o.d, i = 0; const at_ = i => P[o.dir > 0 ? i : P.length - 1 - i]; for (; i < P.length - 1; i++) { const a = at_(i), b = at_(i + 1), n = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l <= n) { const k = l / (n || 1), x = mix(a[0], b[0], k), s = mix(a[1], b[1], k), y = mix(a[2], b[2], k); this.vx = (x - this.x) / dt; this.vs = (s - this.s) / dt; this.vy = (y - this.y) / dt; const v = hypot(this.vx, this.vs, this.vy); if (v > 30) { this.vx *= 30 / v; this.vs *= 30 / v; this.vy *= 30 / v; } this.x = x; this.s = s; this.y = y; if (hypot(this.vx, this.vs) > 1) this.yaw = atan2(this.vx, -this.vs); o.k = clamp(o.d / o.len); this.ground = null; return; } l -= n; } const e = at_(P.length - 1), a = at_(P.length - 2), n = hypot(e[0] - a[0], e[1] - a[1]) || 1; this.x = e[0]; this.s = e[1]; this.y = this.py = e[2]; this.vx = (e[0] - a[0]) / n * 5; this.vs = (e[1] - a[1]) / n * 5; this.vy = o.ref.to && o.dir > 0 ? 3 : 6.5; this.tube = null; this.tubeC = 0.9; this.form = 1; this.ground = null; this.air = 0.05; this.jumping = true; this.room = this.roomAt(this.x, this.s, this.y); this.event('tube', { id: o.ref.id, out: true }); }
  intoTube() { if (this.form !== 1 || this.tubeC > 0) return; for (const q of TUBES) { if (!has(this, q)) continue; for (const dir of [1, -1]) { if (dir < 0 && (q.oneway || q.to)) continue; const e = q.path[dir > 0 ? 0 : q.path.length - 1]; if (hypot(e[0] - this.x, e[1] - this.s) < (q.r || 1) && abs(e[2] - this.y) < 1.3) { let len = 0; for (let i = 1; i < q.path.length; i++) len += hypot(q.path[i][0] - q.path[i - 1][0], q.path[i][1] - q.path[i - 1][1], q.path[i][2] - q.path[i - 1][2]); this.tube = { ref: q, dir, d: 0, len: len || 1, k: 0 }; this.event('tube', { id: q.id, out: false }); return; } } } }
  // --- In the great tank: every stroke lifts him, a puddle dives
  liftAt(x, s, y) { let w = null; for (const q of lifts) if (abs(x - q.x) < q.r && abs(s - q.s) < q.r && (x - q.x) ** 2 + (s - q.s) ** 2 < q.r * q.r && y < q.y1 + 1 && y > q.y0 - 0.6 && has(this, q) && !(q.pulse && this.t % q.pulse[0] > q.pulse[1])) w = q; return w; }
  tankAt(x, s, y) { if (this.liftAt(x, s, y)) return null; for (const r of TANKS) { const w = typeof r.water === 'number' ? r.water : r.y1 - 0.4; if (abs(x - r.x) < r.w / 2 && abs(s - r.s) < r.d / 2 && y > r.y0 - 0.5 && y + 0.45 < w && has(this, r)) return { r, w }; } return null; }
  swimming(dt, input, T) {
    if (!this.swim) { this.swim = { tank: T.r, top: T.w, k: 0, t: 0 }; this.event('splash', { in: true, v: -this.vy }); if (this.ground) this.leave(this.ground); this.ground = null; if (this.form === 4) { this.form = 0; this.event('morph', 0); } this.vy *= 0.35; } const o = this.swim; o.t += dt; o.k = min(1, o.k + dt * 3); this.strokeQ = max(0, (this.strokeQ || 0) - dt); const im = max(1, hypot(input.x, input.s)), v = [5.4, 6.4, 5.6, 4.2, 5][this.form], e = -expm1(-dt * 3.4); if (!this.stun) { this.vx += (input.x / im * v - this.vx) * e; this.vs += (input.s / im * v - this.vs) * e; } const top = o.top - 0.75;
    if (this.strokeQ > 0) { this.strokeQ = 0; if (this.y > top - 0.55) { this.vy = 9.8; this.event('splash', { in: false }); this.event('jump'); } else { this.vy = min(7, max(this.vy, 0) + 5.4); this.event('stroke'); } } const w = this.vy; this.vy += ([-0.5, -3.4, 0.5, -3, 0.5][this.form] - this.vy) * -expm1(-dt * 1.7); if (this.y > top && w < 4 && this.form !== 1) this.vy = min(this.vy, (top - this.y) * 4);
    const px = this.x, ps = this.s, was = this.y; this.x += this.vx * dt; this.s += this.vs * dt; this.solids(px, ps); this.bounds(); this.y += this.vy * dt; this.ceil(was); if (hypot(this.vx, this.vs) > 0.4) this.yaw += ang(atan2(this.vx, -this.vs), this.yaw) * -expm1(-dt * 7); this.phase += dt * 5; this.roll += dt * hypot(this.vx, this.vs) / WHEEL; const d = this.vy <= 0 ? this.surface(this.x, this.s, 0.1) : null; if (d && was >= d.y - LIP && this.y <= d.y) { this.y = d.y; this.vy = 0; if (d.ref !== this.ground) this.visit(d.ref); this.ground = d.ref; } else this.ground = null; this.air = 0; this.floated = false;
  }

  // ================= Enemies: foes.js puts them in =================
  beat(f, how = 'beat') { f.dead = true; f.state = 'dead'; f.t = 0; this.kills++; if (how !== 'beat') this.event(how, f); this.event('beat', f); }
  creatures(dt) { for (const f of this.foes) f.t += dt; }
  fight(dt) { const b = Object.getPrototypeOf(this).boss; if (typeof b === 'function') b.call(this, dt); }

  // ================= One step =================
  // The mail hook takes him by the hand
  unhook(v) { const h = this.hang; if (!h) return; this.hang = null; this.vs = h.q.v; this.vy = v; this.jumping = true; this.floated = false; this.air = 0.05; this.tubeC = 0.8; this.event('unhook', h.q); if (v) this.event('jump'); }
  hanging(dt) { const h = this.hang, a = passerAt(h.q, this.t); if (!a || !has(this, h.q) || this.solidAt(h.q.x, a.s, this.y + 0.1, BODY - 0.1)) { this.unhook(0); return; } h.t += dt; const e = -expm1(-dt * 18), s = this.s; this.x += (h.q.x - this.x) * e; this.s = a.s + (this.s + h.q.v * dt - a.s) * (1 - e); this.y += (h.q.y - 1.6 - this.y) * e; this.vx = 0; this.vs = (this.s - s) / dt; this.vy = 0; this.ground = null; this.air = 0.2; this.yaw += ang(h.q.v < 0 ? 0 : PI, this.yaw) * -expm1(-dt * 6); }
  hook_() { if (this.ground || this.form === 1 || this.form === 3 || this.tubeC > 0 || this.vy > 9) return; for (const q of HOOKS) { const a = passerAt(q, this.t); if (!a || !has(this, q) || hypot(q.x - this.x, a.s - this.s) > 1.1 || q.y - this.y < 0.7 || q.y - this.y > 2.3) continue; this.hang = { q, t: 0 }; if (this.form) { this.form = 0; this.event('morph', 0); } this.floated = false; this.vy = 0; this.event('hook', q); this.event('clank', q); return; } }
  // In the great tunnel everybody holds on: nobody moves until the picture is over, or Jump skips it.
  get watching() { return this.draining && this.mode === 'run' && !this.boss && !this.skipped && this.drainT > 0.35 && this.drainT < 7.7; }
  step(dt, input) {
    const show = this.watching; if (show) input = { x: 0, s: 0, look: input.look };
    this.t += dt; this.modeAge += dt; this.noticeT = max(0, this.noticeT - dt); this.input = input; this.look = input.look ?? this.yaw + PI; const to = this.speedTo ?? (this.drain > 0.5 ? 30 : 22) * (this.draining ? 1 + 0.6 * sin(PI * clamp(this.drainT / 8)) : 1); this.speed += (to - this.speed) * -expm1(-dt * (this.speedTo === null ? 0.7 : 1.6)); this.line += this.speed * dt; this.move(dt); if (this.mode === 'run' || this.mode === 'dawn') this.echoing(dt); this.castT = max(0, this.castT - dt / 0.46); this.foldT = this.castT;
    if (this.draining) { const w = this.drainT; this.drainT += dt; if (w < 1.3 && this.drainT >= 1.3) this.event('tunnel', true); if (w < 5.8 && this.drainT >= 5.8) this.event('tunnel', false); this.drain = smooth((this.drainT - 0.6) / 7.4); if (this.drainT >= 8.1) { this.drain = 1; this.draining = false; this.event('drained'); } }
    for (let i = 0; i < popups.length; i++) this.pops[i] = near(this.pops[i], this.popWant[i], dt * 0.9);
    if (this.mode === 'lost') { for (const f of this.foes) f.t += dt; if (this.modeAge > (this.full ? 0.95 : 0.6)) { this.spawn(this.full); this.event('return', this.full); } return; }
    if (this.mode === 'pour') { if (this.modeAge > POUR) this.poured(); return; } if (this.mode === 'gift') { this.gifting(dt); return; }
    if (this.won) { if (!this.reunited && this.modeAge > 1.6 && this.saved.size === strays.length) { this.reunited = true; this.event('reunion'); } this.vx = this.vs = this.vy = 0; const f = this.floorAt(this.x, this.s, this.y + 0.4); if (f.ref) if (this.y > f.y + 0.02) this.y = max(f.y, this.y - 7 * dt); else { this.y = f.y; this.ground = f.ref; } this.creatures(dt); this.fight(dt); return; }
    this.runTime += dt; for (const k of ['vaultFlash', 'cool', 'stun', 'jumpQ', 'coyote', 'inv', 'spinT', 'spinC', 'liftT', 'guardT', 'tubeC']) this[k] = max(0, this[k] - dt); if (this.pinQ > 0) { this.pinQ -= dt; if (this.cool <= 0) this.flip(); } if (this.mant && (this.mant.t -= dt) <= 0) this.mant = null; const wasOn = this.passerOn; this.passerOn = this.ground?.ferry ? this.ground.passer : null; if (wasOn && !this.passerOn) this.event('passeroff', wasOn);
    this.py = this.y; this.airs(dt); if (this.arc) this.arcing(dt); else if (this.tube) this.posting(dt); else if (this.hang) this.hanging(dt); else { const T = TANKS.length ? this.tankAt(this.x, this.s, this.y) : null; if (T) this.swimming(dt, input, T); else { if (this.swim) { this.swim = null; this.air = 0.13; this.jumping = true; } this.legs(dt, input); if (this.mode === 'run' && this.form === 1 && TUBES.length) this.intoTube(); if (this.mode === 'run' && HOOKS.length) this.hook_(); } }
    if (this.mode !== 'run') return; if (!Number.isFinite(this.x + this.s + this.y + this.vx + this.vs + this.vy)) { this.spawn(false); return; } if (!this.arc && !this.tube) this.falling(dt); if (!this.arc) this.sweeps(dt); this.announce();
    if (this.mode !== 'run') return; if (this.spinT > 0 && this.spinT < 0.27 && !this.struck) this.struck = this.strike(this); this.stepRelay(dt); this.gadgets(dt); this.gather(); if (this.count % 4 === 0) this.aim = this.seek();
    if (!this.owned && this.ground === ALTAR && hypot(this.x - ALTAR.x, this.s - ALTAR.s) < 2.4) { this.owned = true; this.checkpoint = this.safe = ALTAR; this.hp = 3; this.g0 = { x: this.x, s: this.s, yaw: this.yaw }; this.vx = this.vs = this.jumpQ = this.form = 0; this.enter('gift'); this.event('gift'); return; }
    if (!show) this.creatures(dt); if (this.mode === 'run') this.touchMarks(); if (this.mode === 'run' && this.boss) this.fight(dt); if (this.mode === 'run') this.record();
  }
  // Inside the snow globe everything weighs little; shaken, almost nothing.
  airs(dt) { let on = 0; for (const r of GLOBES) if (abs(this.x - r.x) < r.w / 2 && abs(this.s - r.s) < r.d / 2 && this.y > r.y0 - 0.5 && this.y < r.y1 + 0.3 && has(this, r)) on = 1; if (on && this.globe < 0.02 && !this.inGlobe) this.event('globe', { in: true }); this.inGlobe = !!on; this.globe = near(this.globe, on, dt * 5); this.light = this.globe; this.shake = max(0, this.shake - dt / 6); }
  // Falling is never the end. The snow carries him back to the caboose's net; over the clouds the steam throws him up again.
  falling(dt) {
    const g = this.ground, on = g === this.snowRef; if (on && !this.onSnow) this.event('powder', this.s); this.onSnow = on; const surf = on && this.form === 3 && hypot(this.vx, this.vs) > 6; if (surf && !this.surf) this.event('surf'); this.surf = surf; if (on) { this.surf0 = max(this.surf0 ?? this.s, this.s); if (this.surf0 > 285 && this.s < 8) this.feat('surf'); } else if (g) this.surf0 = null;
    if (this.snowy) { if (this.s < SCOOP && this.y < -1) { if (this.surf0 > 285) this.feat('surf'); this.scoop(); return; } if (on) { const v = hypot(this.x - (this.sx ?? this.x), this.s - (this.ss ?? this.s)) / dt; this.stuckT = v < 1.5 ? this.stuckT + dt : max(0, this.stuckT - dt * 3); if (this.stuckT > 1.2) { this.vx += (this.touch ? sign(this.x - (this.x < 0 ? -9 : 9)) || 1 : 1) * 60 * dt; if (this.stuckT > 5) { this.stuckT = 0; this.scoop(); return; } } } else this.stuckT = 0; this.sx = this.x; this.ss = this.s; } else if (this.y < DEEP) { this.puff(); return; } if (this.y < LOW - 6) this.puff(); }
  // What sweeps by: posts and small pines cost a heart, an arm of a signal only takes him along.
  sweeps(dt) { if (this.watching) return; if (this.snowy && this.y < HIGH + 2) for (const q of snags(this.line, this.s - 6, this.s + 6)) { if (hypot(q.x - this.x, q.s - this.s) > q.r + 0.42 || this.y > HIGH + q.h) continue; if (q.kind === 'drift') { if (this.t - (this.driftT ?? -9) < 0.6 || this.vy > 6) continue; this.driftT = this.t; if (this.ground) this.leave(this.ground); this.ground = null; this.vy = 17; this.vs = max(this.vs, 3); this.jumping = true; this.floated = false; this.air = 0.05; this.coyote = 0; this.event('drift', q); this.event('snowland', 0.9); } else if (this.hurt(this.x - q.x || 0.2, -1)) { this.vy = 8; this.event('post', q); } }
    for (const q of SWEEP) { if (!has(this, q)) continue; const a = passerAt(q, this.t); if (!a || abs(a.s - this.s) > (q.d || 1) / 2 + 2.5 || q.low && !q.low.some(([l, h]) => a.s >= l && a.s <= h)) continue; const w = (q.w || 1) / 2 + 0.34, d = (q.d || 1) / 2 + 0.34, X = this.x - q.x, S = this.s - a.s, y0 = q.sweep ? q.sweep.y0 : q.y, y1 = q.sweep ? q.sweep.y1 : q.y + (q.h || 2), H = HEAD[this.form]; if (q.stand && this.ground?.passer === q || abs(X) > w || abs(S) > d || this.y > y1 - 0.1 || this.y + H < y0 + 0.08) continue;
      if (q.hurts) { if (this.hurt(X || 0.3, q.v < 0 ? -1.5 : 1.5)) { this.vy = 8; this.event('post', q); } continue; } const e = this.t - (q.last ?? -9) > 1; q.last = this.t; if (e) this.event('swept', q); const s = a.s + sign(q.v) * (d + 0.01); if (!this.solidAt(this.x, s, this.y + 0.05, BODY - 0.1, H)) { this.s = s; this.vs = q.v * 0.9; if (this.ground && !this.ground.mover) { this.vy = max(this.vy, 1.5); } } else { this.x += (X < 0 ? -1 : 1) * 4 * dt; } } }
  // Bell and lamp: something is coming up on him, in his own lane or close to it
  announce() { if (this.count % 12 || this.watching || this.boss) return; for (const q of passers) { const a = has(this, q) && passerAt(q, this.t), n = a ? floor((this.t - (q.t0 || 0)) / q.T) : -1, l = a ? (this.s - a.s) * sign(q.v) : -1; if (!a || q.told === n || l < 6 || l > (q.hurts || q.sweep ? 34 : 48) || abs(q.x - this.x) > (q.w || 2) / 2 + (q.stand ? 14 : 5) || q.low && !q.low.some(([l, h]) => this.s >= l - 4 && this.s <= h + 4) || this.t - (this.toldT ?? -9) < 1.2) continue; q.told = n; this.toldT = this.t; this.event('arriving', q); } }
  face(x, s, k = 0.3) { const dx = x - this.x, ds = s - this.s; if (hypot(dx, ds) > 0.3) this.yaw += ang(atan2(dx, -ds), this.yaw) * k; }
  legs(dt, input) {
    if (this.form === 4 && (this.floatT -= dt) <= 0) { this.form = 0; this.floatT = 0; this.event('morph', 0); } let g = this.ground; const snow = g === this.snowRef, ice = g?.kind === 'ice';
    if (g) { this.coyote = 0.11; if (g.gone) { this.leave(g); this.ground = g = null; } else { const x = this.x, s = this.s; if (g.vx || g.vs) { this.x += g.vx; this.s += g.vs; } if (g.belt) { this.x += g.belt[0] * dt; this.s += g.belt[1] * dt; } if (g.spin) { const a = g.spin * dt, X = this.x - g.x, S = this.s - g.s, c = cos(a), q = sin(a); this.x = g.x + X * c - S * q; this.s = g.s + X * q + S * c; this.yaw += a; } if (g === this.echoRef && this.solidAt(this.x, this.s, g.y + 0.05, BODY - 0.1, HEAD[this.form])) { this.x = x; this.s = s; this.ground = g = null; } } }
    if (this.jumpQ && this.coyote && !this.stun && !this.pinned) { const k = this.form; if (k === 1) { this.form = 0; this.event('morph', 0); } this.vy = [9.65, 9.65, 13, 8.8, 9.65][k]; if (snow) this.vy = [11.6, 11.6, 15.7, 17, 11.6][k]; if (g === this.echoRef) { this.vy = k === 2 ? 14.4 : 12.2; this.event('shoulders'); }
      // As the last demo gate stays open, tension in the line gives a
      // forward-running jump a forgiving launch across the coupling.
      if (this.liveEcho()?.target?.lesson === 3 && this.s > 110 && this.s < 113.8 && this.vs > 3) {
        this.vs = max(9.45, this.vs);
        this.vy = max(this.vy, 10.8);
        this.event('vault', { x: this.x, s: this.s, y: this.y, perfect: false });
      } if (g?.kind === 'seat' || g?.kind === 'bed') { this.vy = max(this.vy * 1.12, (g.power || SOFT[g.kind]) * (g.kind === 'bed' ? 1.04 : 0.9)); g.hit = this.t; this.sprung(g); this.event(g.kind === 'bed' ? 'bed' : 'bounce', g); } this.leave(g); this.ground = null; this.grind = null; this.coyote = this.jumpQ = this.air = 0; this.jumping = true; this.event('jump', snow ? 'snow' : undefined); }
    // --- Along the ground, along a rail, through the air. In the air he steers from the speed that carries him.
    const DX = this.ground ? 0 : this.dvx || 0, DS = this.ground ? 0 : this.dvs || 0; if (DX || DS) { this.vx -= DX; this.vs -= DS; }
    const im = hypot(input.x, input.s), ux = im > 1 ? input.x / im : input.x, us = im > 1 ? input.s / im : input.s, rail = this.ground?.kind === 'rail' ? this.ground : null, sp = (this.ground === this.snowRef ? [7, 5, 6, 20, 6] : [7, 6.2, 5.7, 9, 6])[this.form]; let v = hypot(this.vx, this.vs);
    if (this.liftT > 0) { this.vx = near(this.vx, (this.liftX || 0) + ux * 0.8, 35 * dt); this.vs = near(this.vs, (this.launchV || 0) + us * 0.4, 35 * dt); }
    else if (rail) { const long = rail.w >= rail.d, a = (rail.yaw || 0) + (long ? 0 : PI / 2), ax = cos(a), as = sin(a), along = this.vx * ax + this.vs * as, want = ux * ax + us * as, off = (this.x - rail.x) * -as + (this.s - rail.s) * ax, k = -expm1(-dt * 14), side = -ux * as + us * ax; let w; if (this.form === 3) { this.grind ||= { dir: along < 0 || !along && want < 0 ? -1 : 1, d: rail }; w = near(along, this.grind.dir * 13.5, 26 * dt); if (abs(along) < 1 && abs(want) > 0.3) this.grind.dir = want < 0 ? -1 : 1; } else { this.grind = null; w = near(along, want * 6.2, 60 * dt); } if (abs(side) > 0.72 * max(im, 0.01) && im > 0.6 && this.form !== 3) { this.vx = near(this.vx, ux * sp, 60 * dt); this.vs = near(this.vs, us * sp, 60 * dt); } else { this.x += as * off * k; this.s -= ax * off * k; this.vx = ax * w; this.vs = as * w; } }
    else if (!this.ground && v > sp + 0.3 || this.ground && this.form === 3 && v > sp + 0.3) { // carried by more speed than legs can give: steer it, do not lose it
      if (im > 0.12 && !this.stun) { const c = (this.vx * ux + this.vs * us) / (v * im), t = atan2(ux, us), a = atan2(this.vx, this.vs), b = a + clamp(ang(t, a), -1, 1) * (c > -0.3 ? 2.7 : 0) * dt, w = max(sp, v - (c > -0.3 ? (this.ground ? 5 : 1.6) : 22) * dt); this.vx = sin(b) * w; this.vs = cos(b) * w; } else { const w = v - (this.ground ? 9 : 2.6) * dt; this.vx *= w / v; this.vs *= w / v; } }
    else { const acc = (this.stun ? 0 : this.ground ? ice ? im > 0.1 ? 15 : 3.5 : this.form === 3 ? 30 : 71 : 35) * dt; const k = ice ? 1.25 : 1; this.vx = near(this.vx, ux * sp * k, acc); this.vs = near(this.vs, us * sp * k, acc); } if (!rail && this.ground) this.grind = null; if (rail && this.form === 3 && !this.grinding) { this.grinding = true; this.event('grind', rail); } else if (!(rail && this.form === 3)) this.grinding = false;
    v = hypot(this.vx, this.vs); if (v > 0.15 && !this.stun) { this.yaw += ang(atan2(this.vx, -this.vs), this.yaw) * -expm1(-dt * 20); this.roll += dt * v / WHEEL; if (this.ground) this.phase += v * dt * TAU / (1.12 + 1.55 * min(1, v / 7)); }
    if (DX || DS) { const k = exp(-dt * 0.4); this.dvx = DX * k; this.dvs = DS * k; this.vx += this.dvx; this.vs += this.dvs; } const px = this.x, ps = this.s; this.x += this.vx * dt; this.s += this.vs * dt; this.solids(px, ps); if (this.touch && (this.dvx || this.dvs)) this.dvx = this.dvs = 0; this.bounds(); this.gate();
    // --- Up and down
    const was = this.ground, prev = this.y; const w = this.liftAt(this.x, this.s, this.y); this.updraft = w;
    if (w) { const tall = w.y1 - this.y; if (this.ground && this.vy <= 0) this.event('pipe', w); this.vy = near(this.vy, clamp(tall * 3.2, -3, tall > 8 ? 13 : 8.5), 62 * dt); this.jumping = false; if (this.vy > 0) { if (this.ground) this.leave(this.ground); this.ground = null; } if (im < 0.3) { this.vx += (w.x - this.x) * 5 * dt; this.vs += (w.s - this.s) * 5 * dt; } this.y += this.vy * dt; this.ceil(prev); }
    else { this.vy -= 26 * mix(1, mix(0.3, 0.1, this.shake), this.globe) * dt; if (this.form === 4) this.vy = max(this.vy, -1.5); this.vy = max(this.vy, -46); this.y += this.vy * dt; this.ceil(prev); }
    const d = this.vy <= 0 ? this.surface(this.x, this.s, was ? 0.2 : 0.12) : null;
    if (d && prev >= d.y - LIP - (d.ref === was ? 0.3 : 0) && (this.y <= d.y + 1e-4 || was && (d.ref === was || abs(d.y - prev) < 0.3 && d.ref !== this.echoRef))) this.arrive(d.ref, d.y, -this.vy); else { if (this.ground) { this.leave(this.ground); this.ground = null; } this.air += dt; }
    if (this.mode === 'run' && this.ground && this.ground.i >= 0) this.mind(this.ground);
  }
  // Remember a good place to come back to: a step inside the edge, clear of walls.
  mind(d) { if (d !== this.safe && d !== this.checkpoint || floor(this.t * 5) === floor((this.t - STEP) * 5) || !inside(d, this.x, this.s, -1.1) || this.solidAt(this.x, this.s, d.y + 0.05, 0.6) || this.nearAnvil) return; const q = this.spots.get(d); if (q) { q.x = this.x; q.s = this.s; } else this.spots.set(d, { x: this.x, s: this.s }); }
  gate() { if (this.unlocked || !lock.w || this.s < lock.s - 0.8) return; this.s = lock.s - 0.8; this.vs = min(0, this.vs); if (this.t - (this.knock ?? -9) > 2) { this.knock = this.t; this.event('locked'); } }
  objective() {
    if (this.won || this.mode === 'gift' || this.boss || this.draining || this.arc || this.tube) return ''; const a = this.aim, e = this.liveEcho(), D = this.dance; if (this.swim) return this.swim.t < 6 ? 'Jump: swim up. Melt: dive' : '';
    if (TUNE.length && !D.done && this.owned && tiles.some(q => abs(q.x - this.x) < 7 && abs(q.s - this.s) < 7 && abs(q.y - this.y) < 1.5)) { if (D.i < HALF) return 'Dance the lit tiles, quick, in one breath'; return D.with ? 'Dance on! The gold tiles are yours' : 'Echo: now dance on with yourself'; }
    const pg = plugs.find(q => !q.broken && hypot(q.x - this.x, q.s - this.s) < 4.6 && abs((q.y ?? q.y0) - this.y) < 2 && has(this, q)); if (pg && ['knot', 'crate', 'rock', 'slot'].includes(pg.kind)) return { knot: 'Melt through the slit', slot: 'Melt through the low gap', crate: 'Roll through the crates as a ball', rock: 'Strike the cracked boards' }[pg.kind]; const k = gates.find(q => !q.broken && hypot(q.x - this.x, q.s - this.s) < 6.5 && abs(q.y - this.y) < 2.4 && has(this, q)); if (k) return { slot: 'Melt through the low gap', ledge: 'Turn into a spring and jump', crate: 'Roll through the crates as a ball' }[k.kind] || '';
    if (this.owned) {
      if (e?.target?.lesson === 3 && this.s < 122.6) {
        if (this.y < -0.85) return 'Echo again to swap back to the roof';
        return this.s < 112 ? 'Run to the edge. Your twin boosts your jump' : this.s < 113.6 ? 'Jump across!' : 'Run through the gate';
      }
      if (e?.target?.pair === 'pump' && this.held.has('pump')) return 'Ride the pumpcar. Spring onto the bridge';
      if (e?.target && this.pulled.has(e.target.pair)) return 'Linked!';
      if (e?.anchor === 'vault' && !this.ground && this.vy > 0) return e.perfect ? 'Perfect vault! Strike to pulse the line' : 'Echo again to swap back';
      if (this.s > 83 && this.s < 93.4 && abs(this.x + 9) < 6 && this.y > -0.3 && this.y < 4.65 && !e) {
        if (this.ground) return 'Jump, then Echo at the peak to vault';
        return this.canVault() && abs(this.vy) < 3 ? 'Echo now for a high vault!' : 'Echo in the air to vault';
      }
      const w = pedals.find(q => q.pair !== undefined && !this.pulled.has(q.pair) && !this.held.has(q.pair) &&
        has(this, q) && (([x, s, y]) => hypot(x - this.x, s - this.s) < 7 && abs(y - this.y) < 2)(at(this, q)));
      if (w) {
        const pair = pedals.filter(q => q.pair === w.pair), on = pair.find(q => (q.by || 0) & 1);
        if (e?.anchor === 'pedal' && e.target?.pair === w.pair) return 'Run to the other pedal';
        if (e) return on ? 'Stay on it. Your echo is on its way' : 'Now stand on the other pedal';
        return on ? 'Echo leaves your twin on this pedal' : 'Stand on a pedal, then use Echo';
      }
      if (this.held.has('les3') && this.s < 112 && !e) return 'Echo here to hold the gate open';
      if (a?.kind === 'bell' && a.ref.pair != null && !this.pulled.has(a.ref.pair)) {
        if (e?.target === a.ref) return 'Go to the other bell, then Strike';
        if (e) return 'Strike to ring both bells';
        return this.t - (this.bellT[a.ref.id] ?? -9) <= 1.25 ? 'Echo to replay that strike' : 'Echo here, then Strike at the other bell';
      }
      if (e?.anchor === 'bell' && !this.pulled.has(e.target?.pair)) return 'Strike at the other bell to ring both';
    }
    if (a) { if (a.kind === 'sail') return a.ref.needs && !this.met(a.ref.needs) ? a.ref.hint || '' : 'Strike the whistle'; if (a.kind === 'lever' || a.kind === 'crank') return a.ref.two ? 'Strike it together with your echo' : 'Strike the lever'; if (a.kind === 'cage') return 'Strike the lock'; if (a.kind === 'lamp') return 'Strike the lamp'; if (a.kind === 'toy') return 'Strike the toy: the real one moves too'; if (a.kind === 'bell') return 'Strike the bell'; }
    if (this.onSnow) return this.form === 3 ? 'Surf! Jump back on to the running boards' : 'Turn into a ball and surf, or ride back to the net'; if (e && this.owned && !a && hypot(this.x - e.x, this.s - e.s) > 2.5) {
      if (this.y < e.y - 1.5) return 'Echo again to swap back';
      if (!this.relay) return 'Strike to sweep the line. Echo to swap';
    }
    if (e && this.owned && this.stack < 1 && e.state === 'hold') return 'Echo again: change places. Or jump on its head'; if (this.owned) return !this.unlocked ? 'Wake the Signal Whistles: ' + this.lights.size + ' of 3' : 'Tolliver is out there. Cross to the round wagon'; return ALTAR.s - this.s < 22 ? 'Something is ticking. Touch it' : 'Follow the silver drops';
  }
}
const OFTEN = q => ids(q.does).some(w => w === 'shake' || w === 'sneeze' || /^whistle/.test(w));
const PUMPED = new Set(pedals.map(q => q.on).filter(Boolean));
const NUDGE = [[0, 0, 0], [0, 0, 0.3], [0, 0, 0.6], [0.35, 0, 0], [-0.35, 0, 0], [0, 0.35, 0], [0, -0.35, 0], [0.7, 0, 0.1], [-0.7, 0, 0.1], [0, 0.7, 0.1], [0, -0.7, 0.1], [0, 0, 1.1]];
export const nearDecks = (x, s) => [...cell(x, s).D, ...movers];
const none = () => [];
Twin.decks = decks; Twin.parts = { lines: none(), pins: none(), panels: none(), coils: none(), winds: none(), ropes: none(), screens: none(), lamps: none(), hooks: none(), bounces: none(), stars: none(), holes: none(), tubes: TUBES, ...L, tune: TUNE, tops, ferries, ALTAR, COURT, STEP, GIFT, LEN, HOLD, STREAM, has, inside, place, at, topAt, passerAt, nearDecks, road: ROAD };
