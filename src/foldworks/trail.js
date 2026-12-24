// The Foldworks: the route over the clouds, its folding sheets, paper creatures and Pleat. No graphics here, so a script can play it.
// s runs forward (world z = -s). y is the height of his feet. "u" is a creature's height over its deck.
export const STEP = 1 / 120, GIFT = 6.8;
const { floor, sin, cos, max, min, abs, hypot, sqrt, PI, atan2 } = Math, TAU = PI * 2;
export const clamp = (n, l = 0, h = 1) => max(l, min(h, n)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t)), mix = (a, b, t) => a + (b - a) * t;

export const decks = [], panels = [], drops = [], cores = [], foes = [], winds = [], gates = [], walls = [], plugs = [], rooms = [], popups = [], coils = [], strays = [], areas = [], isles = [], marks = [], anvils = [], links = [], exits = [];
// How far open a pop-up page must be to carry him: early enough that a page he can see is a page he can stand on.
export const OPEN = 0.5;
const TINT = { start: 'copper', step: 'ivory', gate: 'copper', fan: 'jade', gift: 'ivory', court: 'ivory', nook: 'jade', trampoline: 'red' };
function deck(x, s, y, w, d, kind = 'step', o = {}) { const k = { i: decks.length, x, s, y, w, d, kind, r: min(0.85, w * 0.15), tint: TINT[kind], x0: x, s0: s, y0: y, ...o }; decks.push(k); return k; }
let last = null;
// The next landing: gap from edge to edge, then its own shape.
const go = (gap, x, dy, w, d, kind, o) => last = deck(x, last ? last.s + last.d / 2 + gap + d / 2 : 0, last ? last.y + dy : 0, w, d, kind, o);
const beads = (d, n = 1, ds = 0) => { for (let i = 0; i < n; i++) drops.push({ d, dx: (i - (n - 1) / 2) * 1.2, ds, u: 0.75 }); };
const arc = (a, b, top = 1.9) => { for (const k of [0.38, 0.62]) drops.push({ at: [a, b, k], u: 0.75 + top * 4 * k * (1 - k) }); };
const foe = (kind, d, dx = 0, ds = 0, o = {}) => foes.push({ kind, d, dx0: dx, ds, ...o });
const sheet = (kind, len, h) => panels.push({ id: panels.length, pad: last, x: last.x, y: last.y, s: last.s + last.d / 2, w: 4.4, len: hypot(len, h), h, kind, from: kind === 'rise' ? 0.006 : 1.275, to: kind === 'rise' ? atan2(h, len) : 0 });
const hinge = (kind, gap, x, h, w, d, k, o) => { sheet(kind, gap + 0.06, h); return go(gap, x, h, w, d, k, o); };
const draft = (gap, x, dy, w, d, k, o) => { const a = last, b = go(gap, x, dy, w, d, k, o); winds.push({ x: (a.x + x) / 2, s: a.s + a.d / 2 + gap / 2, r: 2.35, y0: a.y - 6, y1: max(a.y, b.y) + 3.4 }); drops.push({ at: [{ ...a, s: a.s + a.d / 2 }, { ...b, s: b.s - b.d / 2 }, 0.5], u: 2.9 }); return b; };
const core = (x, s, y) => cores.push({ x, s, y });
const nook = (x, s, y, o) => { const d = deck(x, s, y, 3.8, 3.8, 'nook', o); core(x, s, y + 1.05); return d; };
// Shape gates. slot and crate stand across a whole deck (thick 1.8, high 4.6); a ledge is the front edge of a deck 2.75 higher.
const slot = (d, ds = 0.8) => { gates.push({ kind: 'slot', d, x: d.x, s: d.s + ds, y: d.y, w: d.w, thick: 1.8, high: 4.6, clear: 0.62 }); drops.push({ d, dx: 0, ds, u: 0.3 }); };
const crate = (d, ds = 1.4) => gates.push({ kind: 'crate', d, x: d.x, s: d.s + ds, y: d.y, w: d.w, thick: 1.8, high: 4.6, broken: false });
const ledge = (x, w, d, k, o, h = 2.75) => { const a = last, b = go(1.0, x, h, w, d, k, { ledge: true, ...o }); gates.push({ kind: 'ledge', d: b, x, s: b.s - b.d / 2, y: a.y, top: b.y, h, w }); drops.push({ at: [a, b, 0.5], u: 2.5 }); return b; };
let a, b;

// --- The lower mill: no gauntlets yet
a = go(0, 0, 0, 7.6, 7.8, 'start', { cp: 1 }); b = go(2.6, -1, 0, 5, 5); arc(a, b); a = go(2.8, 1.2, 0.4, 5, 5, 'step', { tint: 'jade' }); beads(a);
b = go(2.7, 0, 0.2, 6.4, 7.4, 'step', { cp: 1, tint: 'copper' }); slot(b); a = go(2.8, 0, 0.3, 7.6, 8.4, 'step', { cp: 1 }); foe('snip', a, 0, 1.2); beads(a, 3);
b = go(2.5, 0, -0.2, 3.5, 3.5, 'trampoline'); a = go(2.8, 0.5, 3.3, 5, 5); arc(b, a, 3.4); b = go(2.9, -0.4, -0.6, 6.8, 9, 'gate', { cp: 1 }); foe('swift', b, 0, 1.4, { cycle: 4.6, phase: 0.3 }); beads(b, 1, 3);
a = ledge(0, 6, 5.6, 'step', { cp: 1 }); b = go(2.7, 0, 0, 4.7, 4.7, 'step', { mv: [2.0, 0, 5.4, 0], tint: 'jade' }); beads(b); a = go(2.7, 0, 0.2, 4.7, 4.7, 'step', { mv: [2.0, 0, 5.4, PI], tint: 'jade' }); beads(a); nook(6.6, a.s + 1.4, a.y + 0.7);
b = go(2.7, 0, 0.2, 7.8, 8.6, 'step', { cp: 1 }); foe('whirl', b, 0, 1.2); beads(b, 3); a = draft(9.6, 0, 1.2, 6, 8, 'step', { cp: 1, tint: 'copper' }); crate(a, 1.8);
b = go(2.8, -1.6, 0.4, 5, 5); arc(a, b); a = go(2.7, 0, 0, 8.2, 9, 'gate', { cp: 1 }); foe('crumple', a, 0, 1.6); beads(a, 3);
b = go(2.5, 0, -0.2, 3.5, 3.5, 'trampoline'); core(0, b.s, b.y + 5.1); a = go(2.8, 0.5, 3.4, 6, 6.4, 'step', { cp: 1 }); arc(b, a, 3.4); foe('swift', a, 0, 0.8, { cycle: 4.1, phase: 0.7 });
b = go(3.0, -1.4, -1.6, 5, 5, 'step', { tint: 'jade' }); beads(b); a = go(3.0, 1.0, -1.6, 6.2, 7.4, 'step', { cp: 1, tint: 'copper' }); slot(a); b = ledge(0.4, 6, 5.6, 'step', { cp: 1 });
a = draft(9.6, 0, 0.6, 7.8, 9, 'gate', { cp: 1 }); foe('snip', a, -1.4, 1.6); beads(a, 3, -2); b = go(2.7, 0, 0.2, 4.8, 4.8, 'step', { mv: [2.0, 0, 5.0, 1], tint: 'jade' }); beads(b);
export const altar = go(2.7, 0, 0.2, 9, 9.4, 'gift', { cp: 1 });
// --- The upper mill: every gap wants a fold
b = hinge('lower', 9.2, 0, 0, 7.2, 8, 'gate', { cp: 1 }); crate(b, 2); a = go(2.8, 0, 0.4, 7.8, 8.2, 'step', { cp: 1 }); foe('whirl', a, 0, 1.2); beads(a);
b = go(2.6, 0, 0, 6, 6, 'fan'); a = go(6.2, 0, 4.6, 7.4, 7.6, 'step', { cp: 1 }); arc(b, a, 3.2); foe('crumple', a, 0, 1.6);
b = hinge('rise', 7.2, 0, 3.8, 6.6, 6.6, 'step', { cp: 1 }); beads(b, 3); a = go(2.8, 1.4, 0.3, 4.8, 4.8, 'step', { mv: [1.8, 0, 4.8, 0], tint: 'jade' }); beads(a); nook(-5.6, a.s, a.y + 0.4);
b = go(2.7, 0, -0.4, 7.6, 8.6, 'gate', { cp: 1 }); foe('swift', b, 0, 0.6, { cycle: 3.9, phase: 0.5 }); beads(b, 1, -2.6); a = ledge(0, 6.2, 7.6, 'step', { cp: 1, tint: 'copper' }); slot(a, 1.0); b = draft(9.6, 0, 0.4, 5.8, 5.8, 'step', { tint: 'jade', cp: 1 }); beads(b);
a = hinge('lower', 8, 0, 0, 7.8, 8.6, 'step', { cp: 1 }); foe('whirl', a, 1.2, 1.2); beads(a, 3, 2.6);
// Two fans, one after the other
b = go(2.6, 0, 0, 6, 6, 'fan'); a = go(6.2, 0, 4.2, 6, 6, 'fan', { cp: 1 }); arc(b, a, 3.2); core(2.1, (b.s + a.s - 0.9) / 2, b.y + 5.8); b = go(6.2, 0, 4.2, 7.4, 7.6, 'gate', { cp: 1 }); arc(a, b, 3.2); beads(b, 3);
a = go(3.0, -1.2, -2.2, 6, 8, 'step', { cp: 1, tint: 'copper' }); crate(a, 1.8); b = go(3.0, 1.0, -2.2, 5.2, 5.2, 'step', { tint: 'jade' }); beads(b); a = go(2.8, 0, -1.4, 8.2, 9.4, 'step', { cp: 1 }); foe('crumple', a, -1.6, 1.4); foe('snip', a, 1.8, 2.2); beads(a);
b = hinge('rise', 7.2, 0, 3.8, 6.4, 6.4, 'step', { cp: 1 }); beads(b); a = ledge(0, 6, 7.4, 'step', { cp: 1, tint: 'copper' }); slot(a, 1); nook(6.6, a.s + 1.2, a.y + 0.5);
b = hinge('lower', 8, 0, 0, 7.4, 8, 'gate', { cp: 1 }); foe('swift', b, 0, 0.8, { cycle: 3.7, phase: 0.6 }); beads(b, 3, 2.6); a = draft(9.6, 0, 0, 6, 6, 'step', { cp: 1 }); beads(a); b = go(2.7, 0, 0.2, 5, 5, 'step', { mv: [2.0, 0, 5.0, 2], tint: 'jade' }); beads(b);
export const court = go(2.8, 0, 0.2, 15.4, 13.4, 'court', { cp: 1 });
export const END = court.s;
export const posts = [{ x: -4.35, s: END - 0.8, label: 'left', lead: 2.05 }, { x: 4.35, s: END - 0.8, label: 'right', lead: 1.55 }, { x: 0, s: END + 0.5, label: 'middle', lead: 1.25 }];
foe('swift', court, 0, -2.9, { cycle: 4.6, phase: 0, min: 1 }); foe('swift', court, 0, -2.9, { cycle: 4.2, phase: 0.5, min: 2 });
// ================= The pages beside the path =================
// Six areas hang off the spine, above it, below it and to both sides, joined by coils to roll through, rising air and pop-up pages.
let area = null; const zone = (id, name, x, s, y, r) => areas.push(area = { id, name, x, s, y, r });
const isle = (x, s, y, w, d, o = {}) => { const k = deck(x, s, y, w, d, o.kind || 'step', { area: area.id, ...o }); return k; };
const lift = (x, s, y0, y1, r = 2.35) => winds.push({ x, s, r, y0, y1, area: area.id });
const pop = (kind, x, s, y, dir, o = {}) => { const q = { id: popups.length, kind, area: area.id, x, s, y, dir, decks: [], ...o }; popups.push(q); return q; };
const leaf = (q, x, s, y, w, d, o = {}) => { const k = isle(x, s, y, w, d, { pop: q.id, ...o }); q.decks.push(k); return k; };
const stray = (name, x, s, y, hint) => strays.push({ i: strays.length, name, x, s, y: y + 1.0, hint, area: area.id });
const wall = (x, s, w, d, y0, y1, kind, o = {}) => { const k = { id: walls.length, x, s, w, d, y0, y1, kind, area: area.id, ...o }; walls.push(k); return k; };
const plug = (kind, x, s, w, d, y, high, axis) => { const k = { id: plugs.length, plug: true, kind, x, s, w, d, y, y0: y, y1: y + high, high, axis, thick: axis === 's' ? d : w, clear: 0.62, broken: false, area: area.id }; plugs.push(k); return k; };
// A room: four walls, a roof he can stand on, and openings {side, at, w, plug|pop} on w, e, s (near) or n (far).
function house(id, name, x, s, y, w, d, kind, openings = [], h = 4.4) {
  const T = 0.7, r = { id, name, x, s, y0: y, y1: y + h, w, d, kind, area: area.id }; rooms.push(r);
  for (const side of ['w', 'e', 's', 'n']) { const ns = side === 's' || side === 'n', L = ns ? w : d, c = ns ? x : s, at = side === 'w' ? x - w / 2 : side === 'e' ? x + w / 2 : side === 's' ? s - d / 2 : s + d / 2, box = (a, b, y0, y1, o) => wall(ns ? (a + b) / 2 : at, ns ? at : (a + b) / 2, ns ? b - a : T, ns ? T : b - a, y0, y1, kind, { room: id, side, ...o });
    let from = c - L / 2 - T / 2; const end = c + L / 2 + T / 2; for (const q of openings.filter(q => q.side === side)) { const m = c + (q.at || 0), k = (q.w || 2.4) / 2; box(from, m - k, y, y + h); from = m + k; if (q.pop) { const b = box(m - k, m + k, y, y + h, { pop: q.pop.id }); q.pop.wall = b; } else { box(m - k, m + k, y + 2.9, y + h); if (q.plug) plug(q.plug, ns ? m : at, ns ? at : m, ns ? 2 * k : T, ns ? T : 2 * k, y, 2.9, ns ? 's' : 'x'); } } box(from, end, y, y + h); }
  const k = isle(x, s, y + h + 0.15, w + T, d + T, { kind: 'roof', tint: 'red', room: id }); r.roof = k; return r; }
// Rolled copper: roll into the mouth as a ball and it carries him to the far end.
function coil(id, name, pts, o = {}) {
  const P = [pts[0], ...pts, pts[pts.length - 1]], line = []; for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]]; line.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } line.push(pts[pts.length - 1]);
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2])); const c = { i: coils.length, id, name, pts, line, at, len: at[at.length - 1], r: 1.15, area: area?.id, ...o }; coils.push(c); return c; }
export function coilAt(c, m) { m = clamp(m, 0, c.len); let i = 1; while (i < c.at.length - 1 && c.at[i] < m) i++; const a = c.line[i - 1], b = c.line[i], L = c.at[i] - c.at[i - 1] || 1, t = (m - c.at[i - 1]) / L; return { x: mix(a[0], b[0], t), s: mix(a[1], b[1], t), y: mix(a[2], b[2], t), dx: (b[0] - a[0]) / L, ds: (b[1] - a[1]) / L, dy: (b[2] - a[2]) / L }; }
let k;

// 1. The Undercloud: islands hanging upside down in the mist below the lower mill. Fall in, or be curious.
zone('undercloud', 'The Undercloud', -10, 70, -13, 42);
k = isle(0, 50, -13, 14, 12, { cp: 1, tint: 'jade' }); beads(k, 3); k = isle(0, 64.5, -13.5, 12, 12); foe('snip', k, 0, 1.5); k = isle(0, 79, -13, 12, 12, { tint: 'jade' }); beads(k, 3); k = isle(8.6, 91.4, -12.6, 9, 9, { tint: 'copper' }); lift(7.7, 92.2, -14, 9.2);
k = isle(-13.5, 66, -12.7, 10, 10, { tint: 'jade' }); foe('crumple', k, 0, 1); k = isle(-25, 69, -11.6, 8, 8); beads(k); k = isle(-27, 79, -11, 7, 7, { tint: 'copper' }); lift(-27, 79, -12.5, 27.2);
isle(14.6, 64.5, -13.4, 12.4, 10.6, { tint: 'ivory' }); house('cellar', 'The Ink Cellar', 15.9, 64.5, -13.4, 8.6, 8.8, 'rock', [{ side: 'w', plug: 'knot' }]); stray('Drip', 18, 64.5, -13.4, 'Lantern light leaks from a slit in the rock');
{ const q = pop('bridge', -27.6, 69, -11.6, [-1, 0], { hint: 'A blank page with a mint edge, pointing at nothing' }); leaf(q, -35.4, 69, -11.6, 12.4, 3.6, { tint: 'red' }); } k = isle(-46, 69, -11.6, 9, 9, { cp: 1, tint: 'jade' }); beads(k, 3, -2); stray('Moth-Wing', -48.5, 71.5, -11.2, 'An island nobody drew a path to');
coil('return', 'The Homeward Coil', [[-46, 65.6, -10.6], [-46, 58, -11.4], [-40, 48, -8], [-30, 47, -2], [-24, 55, 3], [-31, 62, 7], [-38, 54, 9], [-30, 42, 8], [-16, 36.6, 4.6], [-5, 36.4, 2.6]]);

// 2. The Kite Village: houses that were tied down with string, high over the mill.
zone('kites', 'The Kite Village', -26, 110, 25, 36);
isle(-9, 95, 6.8, 5, 5, { tint: 'red' }); isle(-15.4, 95, 6.6, 3.6, 3.6, { kind: 'trampoline', power: 34 }); k = isle(-22.4, 98, 24.5, 8, 8, { cp: 1, tint: 'ivory' }); beads(k, 3); isle(-27, 87, 24.4, 9, 9, { tint: 'jade' });
isle(-32.8, 97, 25, 8, 8, { tint: 'red' }); k = isle(-34, 109.3, 25.2, 12, 11.6, { tint: 'ivory' }); foe('swift', k, 0, -3.6, { cycle: 4.4, phase: 0.2 }); house('shed', "The Kitemaker's Shed", -34.8, 111, 25.2, 8, 7, 'paper', [{ side: 's', plug: 'crate' }]); stray('Tail-Knot', -36, 112.6, 25.2, 'Something is scratching behind the crates');
isle(-24, 110.6, 25.6, 4.4, 4.4, { mv: [2.0, 0, 5.2, 0], tint: 'red' }); isle(-18.6, 116.6, 26, 4.4, 4.4, { mv: [0, 1.8, 5.6, 1], tint: 'jade' }); k = isle(-19, 126.6, 26.4, 9, 9, { cp: 1, tint: 'copper' }); foe('whirl', k, 0, 1);
isle(-19, 128, 29.2, 5, 4.6, { tint: 'jade', ledge: false }); isle(-23.6, 132.8, 32, 4.4, 4.4, { tint: 'red' }); stray('Bell', -23.8, 133.2, 32, 'A bell rings from the loft whenever the wind turns');
k = isle(-17, 137.6, 27, 8.4, 8.4, { cp: 1, tint: 'ivory' }); beads(k, 3, -2); coil('string', 'The Kite String', [[-15.6, 141.2, 27.7], [-15.4, 148, 27], [-10, 155, 25], [-14, 163, 22.5], [-22, 162, 20], [-21, 153, 18], [-13, 158, 16.4], [-9, 172, 15.6], [-9, 186, 14.4], [-4.6, 190.2, 13]]);
{ const q = pop('seal', -18.6, 140, 27, [0, 1], { hint: 'This coil is folded shut' }); coil('sealed', 'The Folded Letter', [[-19.4, 141.2, 27.7], [-20, 149, 28], [-28, 166, 30], [-34, 190, 28], [-26, 212, 24], [-34, 232, 24], [-28, 248, 22], [-18, 255, 20], [-17, 260.6, 18.4]], { pop: q.id }); }

// 3. The Page Garden: nothing here but blank paper, until he folds it.
zone('garden', 'The Page Garden', 28, 250, 13, 26);
{ const q = pop('bridge', 2.5, 238.6, 12.3, [1, 0], { hint: 'The path has a crease on its right side' }); leaf(q, 10.3, 238.6, 12.3, 12.6, 3.6, { tint: 'red' }); } k = isle(22, 239, 12.3, 11, 11, { cp: 1, tint: 'ivory' }); foe('crumple', k, 1, 1.5); beads(k, 3, -3);
k = isle(24, 253, 12.6, 13, 13, { tint: 'jade' }); { const q = pop('garden', 24, 248.6, 12.6, [0, 1], { hint: 'Blank paper, a mint corner' }); leaf(q, 27.6, 253, 14, 3.4, 3.4, { kind: 'trampoline', power: 23, tint: 'red' }); leaf(q, 21, 255, 17, 4, 4, { tint: 'jade' }); leaf(q, 24.4, 257, 21.4, 4.4, 4.4, { tint: 'copper' }); for (let i = 0; i < 4; i++) drops.push({ at: [{ x: 24.4, s: 257, y: 21.4 }, { x: 24.4, s: 257, y: 21.4 }, 0], u: 0.8 + i * 0.9, pop: q.id }); }
isle(39.3, 250, 12.6, 12.4, 12.4, { tint: 'ivory' }); { const q = pop('lighthouse', 35, 246.6, 12.6, [1, 1], { cx: 39.3, cs: 250, hint: 'A tall blank page. What was drawn on it?' }); wall(39.3, 250, 3.4, 3.4, 12.6, 26.2, 'tower', { popIn: q.id }); for (let i = 0; i < 8; i++) { const a = -2.36 + i * 0.86; leaf(q, 39.3 + 4.3 * cos(a), 250 + 4.3 * sin(a), 14.1 + i * 1.55, 3.1, 3.1, { tint: i % 2 ? 'red' : 'ivory' }); } const top = leaf(q, 39.3, 250, 26.5, 6.4, 6.4, { kind: 'fan', cp: 1, v: 36, tint: 'jade' }); top.lantern = true; }
stray('Wick', 41.4, 252, 26.5, 'The lamp at the top is warm'); const lamp = decks[decks.length - 1];
isle(14, 262, 14, 5, 5, { tint: 'ivory' }); isle(8.2, 262, 15.5, 4, 4, { tint: 'jade' });

// 4. Bookrock: an island that is a closed book.
zone('book', 'Bookrock', -28, 264, 17, 22);
isle(-9, 262, 17, 5, 5, { tint: 'jade' }); k = isle(-17, 263, 17, 6.4, 6.4, { cp: 1, tint: 'copper' }); isle(-29, 264, 17, 16.6, 14.4, { tint: 'ivory' });
{ const q = pop('book', -23, 264, 17, [-1, 0], { hint: 'The rock face has a spine, like a book' }); house('unread', 'The Unread Room', -28.4, 264, 17, 6.8, 12, 'rock', [{ side: 'e', pop: q, w: 3.4 }, { side: 'w', at: 3.4, plug: 'knot' }], 5.4); house('margin', 'The Margin', -34.0, 264, 17, 4.4, 12, 'rock', [{ side: 'e', at: 3.4 }, { side: 'w', at: -3.6, plug: 'rock' }], 5.4); }
stray('Footnote', -34.2, 268, 17, 'Something small is written in the margin'); isle(-41.6, 260.4, 17, 6, 6, { cp: 1, tint: 'jade' });
coil('margin', 'The Long Margin', [[-43.6, 262, 17.7], [-46, 268, 18], [-52, 280, 20], [-46, 296, 24], [-34, 306, 22], [-40, 322, 16], [-50, 338, 14], [-44, 358, 12], [-32, 372, 10], [-28, 382, 9]]);

// 5. The Great Coil: the mill's biggest roll, wound up into the sky.
zone('coil', 'The Great Coil', 27, 338, 36, 34);
{ const q = pop('stair', 1.6, 318.9, 23.8, [1, 0], { alt: { x: 21, s: 319, y: 30 }, hint: 'A crease where the island ends' }); [[6.3, 25.3], [10.1, 26.8], [13.9, 28.3], [17.4, 29.6]].forEach(([x, y], i) => leaf(q, x, 319, y, 3.4, 3.4, { tint: i % 2 ? 'ivory' : 'red' })); }
k = isle(24.6, 318, 30, 10.4, 10.4, { cp: 1, tint: 'copper' }); foe('whirl', k, 0, -1); beads(k, 3, -3); lamp.to = k;
coil('great', 'The Great Coil', [[28, 320.6, 30.7], [34, 326, 31], [40, 334, 33], [36, 344, 36], [26, 344, 39], [20, 336, 42], [26, 327, 45], [36, 328, 48.5], [38, 338, 50.5], [31, 345.4, 48.6]]);
k = isle(30, 350, 47, 12, 12, { cp: 1, tint: 'jade' }); beads(k, 3); isle(30, 363.6, 47, 10, 13.4, { tint: 'ivory' }); house('alley', 'The Rolling Loft', 30, 366, 47, 8, 7, 'paper', [{ side: 's', plug: 'crate' }]); stray('Marble', 31.6, 367.6, 47, 'It keeps rolling away behind the crates');
coil('down', 'The Long Way Down', [[25, 347.4, 47.7], [18, 348, 47], [12, 356, 44], [18, 366, 41], [26, 376, 38.5], [18, 384, 36.5], [10, 376, 35.4], [3.1, 369.4, 33.8]]);

// 6. The Deep Fold: the backs of all the pages, under the upper mill.
zone('deep', 'The Deep Fold', -14, 405, 7, 38);
k = isle(0, 388, 6, 14, 14, { cp: 1, tint: 'ivory' }); foe('snip', k, 2, 2); beads(k, 3, -3); k = isle(0, 404.6, 6.4, 12, 14, { cp: 1, tint: 'jade' }); beads(k); k = isle(-14.4, 392, 6.4, 10, 10, { tint: 'copper' }); foe('crumple', k, 0, 1); isle(-27, 386, 7.4, 10, 10, { cp: 1, tint: 'jade' });
isle(-29, 399.2, 7.4, 12.4, 13, { tint: 'ivory' }); { const q = pop('door', -29, 403.8, 7.4, [0, -1], { hint: 'From behind, the wall has a hinge' }); house('backs', 'The Backs of Things', -29, 398, 7.4, 8.4, 7.4, 'rock', [{ side: 'n', pop: q, w: 3.2 }]); } stray('Verso', -29, 397, 7.4, 'You only see this door from the other side');
{ const q = pop('bridge', 4.4, 406, 6.4, [1, 0], { hint: 'Music under the floor of the world' }); leaf(q, 13, 406, 6.4, 13.4, 3.6, { tint: 'red' }); } k = isle(24.6, 406, 6.6, 9, 9, { tint: 'copper' }); beads(k, 3); isle(24.6, 413.6, 6.4, 3.6, 3.6, { kind: 'trampoline', power: 27 }); isle(20, 419, 18.4, 5, 5, { tint: 'red' }); isle(14.2, 422, 19.6, 4.6, 4.6, { tint: 'ivory' }); { const e = decks[decks.length - 1]; for (let i = 0; i < 5; i++) drops.push({ at: [{ x: 24.6, s: 413.6, y: 8 }, e, 0.02], u: 1 + i * 2.2 }); }
isle(-4, 419, 6.6, 9, 11, { tint: 'copper' }); k = isle(-9, 432, 7, 8.4, 10, { cp: 1, tint: 'ivory' }); beads(k, 3, -3); lift(-7.4, 435.6, 5.5, 35.5); lift(12.6, 425.4, 17, 35.4);
area = null;

decks.forEach((d, i) => d.i = i);
export const spine = decks.filter(d => !d.area);
// ================= Where he is, what there is to do, and the ways between =================
// The scenery islands beside the path are ordinary decks (kind 'isle', no yaw: what is drawn is what carries him).
// Each sits one easy jump from the deck it belongs to, so stepping on it is never a trap.
{ const hosts = decks.filter(d => ['step', 'gate', 'start'].includes(d.kind) && !d.mv && d.pop === undefined && d.w >= 5.8 && !gates.some(g => g.d === d) && !panels.some(p => p.pad === d) && !rooms.some(r => abs(r.x - d.x) < d.w / 2 && abs(r.s - d.s) < d.d / 2 && abs(r.y0 - d.y) < 1)); let n = 0;
  const free = (x, s, y, w, D, own) => !decks.some(d => { const mx = d.mv ? d.mv[0] : 0, ms = d.mv ? d.mv[1] : 0; return abs(d.x0 - x) < (d.w + w) / 2 + mx + (d === own ? 2.6 : 2.3) && abs(d.s0 - s) < (d.d + D) / 2 + ms + (d === own ? 0 : 0.6) && d.y > y - 9 && d.y < y + 12; }) && !coils.some(c => c.line.some(q => abs(q[0] - x) < w / 2 + 2.2 && abs(q[1] - s) < D / 2 + 2.2 && q[2] > y - 3 && q[2] < y + 6)) && !winds.some(u => abs(u.x - x) < w / 2 + u.r + 0.6 && abs(u.s - s) < D / 2 + u.r + 0.6 && y > u.y0 - 4 && y < u.y1 + 5) && !walls.some(u => abs(u.x - x) < (u.w + w) / 2 + 0.8 && abs(u.s - s) < (u.d + D) / 2 + 0.8 && u.y1 > y - 2 && u.y0 < y + 8) && !panels.some(p => abs(p.x - x) < p.w / 2 + w / 2 + 1 && s + D / 2 > p.s - 1 && s - D / 2 < p.s + p.len + 1) && !foes.some(f => f.kind === 'swift' && abs(f.d.s + f.ds - s) < D / 2 + 1 && abs(f.d.x - x) < f.d.w / 2 + 2.6 + w / 2 && abs(f.d.y - y) < 4);
  for (const h of hosts) for (const e of n % 2 ? [1, -1] : [-1, 1]) { const f = (n * 0.618) % 1, w = 5.4 + 1.8 * f, D = 4.4 + 1.4 * ((n * 0.37) % 1), gap = 3.0 + 0.7 * ((n * 0.73) % 1), x = h.x + e * (h.w / 2 + gap + w / 2), y = h.y - 0.7 + 0.9 * ((n * 0.29) % 1); if (!free(x, h.s, y, w, D, h)) continue; const k = deck(x, h.s, y, w, D, 'isle', { area: h.area, host: h.i, tint: n % 2 ? 'jade' : 'ivory', tree: n % 3 !== 1, wheel: n % 3 === 1 }); isles.push(k); n++; break; }
}
decks.forEach((d, i) => d.i = i);
// Tops of the paper gates and crate stacks hold him too.
export const tops = gates.filter(g => g.kind !== 'ledge').map(g => ({ kind: 'top', gate: g, x: g.x, s: g.s, y: g.y + g.high, w: g.w, d: g.thick, r: 0.1 }));
// Can he get near this spot at all? Scenery that looks like a floor must stay where this is false.
export const reachable = (x, s, y, r = 0) => decks.some(d => { const g = hypot(max(0, abs(d.x0 - x) - d.w / 2), max(0, abs(d.s0 - s) - d.d / 2)) - r; return g < 15 && y - d.y < 5 && d.y - y < 60; });
const road = { id: 'road', name: 'The Page Road', x: 0, s: 238, y: 12, r: 0.1, spine: true }; areas.push(road);
const SP = s => spine.filter(d => d.kind !== 'nook' && !d.mv).sort((p, q) => abs(p.s - s) - abs(q.s - s))[0];
for (const [id, color, layer, hidden, home, blurb] of [['road', '#e8583c', 0, false, 0, 'The main path. Follow it and you can never be lost.'], ['undercloud', '#4f7fb8', -1, true, 92, 'Islands hanging in the mist below the lower mill. Rising air at the copper island takes you up.'], ['kites', '#f2a23a', 1, false, 86, 'Houses tied down with string, high over the mill. The kite string coil takes you home.'], ['garden', '#5fae5a', 0, false, 239, 'Blank paper that grows when you fold it. Two stepping pages lead back to the road.'], ['book', '#a8713c', 0, true, 262, 'An island that is a closed book. The jade page leads back to the road.'], ['coil', '#d9763a', 1, true, 319, 'The biggest roll of copper in the mill. Fold the stair, or roll the long way down.'], ['deep', '#7a5cc0', -1, true, 395, 'The backs of all the pages, under the upper mill. Two shafts of rising air lead up.']]) {
  const a = areas.find(q => q.id === id), L = decks.filter(d => id === 'road' ? !d.area : d.area === id), x0 = min(...L.map(d => d.x0 - d.w / 2)), x1 = max(...L.map(d => d.x0 + d.w / 2)), s0 = min(...L.map(d => d.s0 - d.d / 2)), s1 = max(...L.map(d => d.s0 + d.d / 2)), h = SP(home);
  Object.assign(a, { color, layer, hidden, blurb, w: x1 - x0, d: s1 - s0, y0: min(...L.map(d => d.y)) - 2, y1: max(...L.map(d => d.y)) + 6, cx: (x0 + x1) / 2, cs: (s0 + s1) / 2, box: { x0, x1, s0, s1 }, home: { x: h.x, s: h.s, y: h.y } }); }
// The court door: a tall red door with three sockets on the last still page before the court.
const sill = spine.filter(d => !d.mv && d.kind !== 'nook' && d.s < END - 9).sort((p, q) => q.s - p.s)[0];
export const lock = { x: sill.x, s: sill.s + sill.d / 2 - 0.5, y: sill.y, w: sill.w + 5, h: 8, thick: 0.9, deck: sill.i };
// --- Things to do
const mark = (id, name, hint, area, kind, x, s, y, o = {}) => { const m = { id, name, hint, area, kind, x, s, y, ...o }; marks.push(m); return m; };
mark('power', 'Crease Gauntlets', 'They hang over the page where the lower mill ends. Follow the road', 'road', 'story', altar.x, altar.s, altar.y, { story: 1 });
mark('pin1', 'Brass Pin of the Kites', 'High over the lower mill, past the drifting pages. The red page left of the road throws you up', 'kites', 'story', -19.6, 135.4, 27, { story: 2, light: 1, tall: 16 });
mark('pin2', 'Brass Pin of the Lighthouse', 'On top of the lighthouse. Fold the crease on the right of the road, then fold the tall blank page', 'garden', 'story', 37.3, 251.8, 26.5, { story: 3, light: 2, tall: 16 });
mark('pin3', 'Brass Pin of the Deep Fold', 'Under the upper mill. Step off the road where the pennant stands and drop to the page below', 'deep', 'story', -11.2, 430, 7, { story: 4, light: 3, tall: 34 });
mark('keeper', 'Pleat, Keeper of the Court', 'Behind the door with three sockets, at the end of the road', 'road', 'story', court.x, court.s, court.y, { story: 5 });
for (const q of strays) mark('stray' + q.i, q.name, q.hint, q.area, 'find', q.x, q.s, q.y - 1, { stray: q.i });
[['Shelf over the drifting pages', 'A small green page to the right of the two moving pages'], ['Core at the top of the bounce', 'Straight up from a red sheet on the lower road'], ['Shelf behind the ramp', 'A small green page left of the moving page, past the first ramp'], ['Core between the two fans', 'Hold right while the first of the two fans throws you'], ['Shelf over the last step', 'A small green page to the right, after the second ramp']].forEach(([name, hint], i) => mark('core' + i, name, hint, 'road', 'find', cores[i].x, cores[i].s, cores[i].y - 1.05, { core: i }));
mark('clean', 'Without a Crease', 'Go from the first anvil to the gauntlets without being hit or falling', 'road', 'feat', altar.x, altar.s, altar.y);
mark('pages', 'Every Page Open', 'Fold all ' + popups.length + ' blank pages', 'road', 'feat', 2.5, 238.6, 12.3);
mark('mist', 'Clear Mist', 'Beat both creatures in the Undercloud', 'undercloud', 'feat', -13.5, 66, -12.7);
mark('wind', 'Quiet Village', 'Beat both creatures in the Kite Village', 'kites', 'feat', -34, 109.3, 25.2);
mark('climb', 'Up in One Breath', 'From the first step of the lighthouse to the lamp in 14 seconds', 'garden', 'feat', 39.3, 250, 26.5);
mark('coils', 'Every Coil in the Mill', 'Roll through all ' + coils.length + ' copper coils as a ball', 'coil', 'feat', 28, 320.6, 30);
// --- Anvils: ring once, return any time
const on = (id, name, d, dx, ds) => anvils.push({ id, name, x: d.x + dx, s: d.s + ds, y: d.y, side: 0, area: d.area || 'road', deck: d.i });
const DK = (x, s, y) => decks.filter(d => d.kind !== 'roof' && d.kind !== 'isle' && !d.mv && d.pop === undefined).sort((p, q) => hypot(p.x - x, p.s - s, p.y - y) - hypot(q.x - x, q.s - s, q.y - y))[0];
on('a-start', 'First Page', decks[0], -2.6, 1.2); on('a-kites', 'Red Page Crossing', decks[12], 2.2, -0.6); on('a-altar', 'The Jade Page', altar, -3.4, 2.8); on('a-garden', 'Garden Crossing', decks[25], -2.4, -1.6); on('a-stair', 'Paper Stair Crossing', decks[33], -2.2, -1.4); on('a-deep', 'Drop to the Deep Fold', decks[40], 2.2, -1); on('a-door', 'The Court Door', sill, -2, -1);
on('b-undercloud', 'Undercloud', DK(0, 50, -13), 4.6, 3); on('b-kites', 'Kite Village', DK(-22.4, 98, 24.5), 2.4, 2.4); on('b-garden', 'Page Garden', DK(22, 239, 12.3), -3.4, 3.4); on('b-book', 'Bookrock', DK(-17, 263, 17), 1.8, 1.8); on('b-coil', 'The Great Coil', DK(24.6, 318, 30), -3.2, -3); on('b-deep', 'Deep Fold', DK(0, 404.6, 6.4), -3.8, 4.4);
// Fans know where they throw him.
decks.forEach(d => { if (d.kind === 'fan') d.to = d.to || spine.filter(q => q.s > d.s + 4 && q.kind !== 'nook').sort((p, q) => p.s - q.s)[0]; });
const first = panels.find(q => q.pad === altar);

// --- Special connections (ordinary jumps are found from the decks)
{ const P = d => ({ x: d.x0, s: d.s0, y: d.y }), join = (a, b, how, o = {}) => links.push({ a, b, how, ...o }), at = (x, s, y) => ({ x, s, y }), nearD = (x, s, y) => decks.filter(d => d.kind !== 'roof' && d.pop === undefined).sort((p, q) => hypot(max(0, abs(p.x0 - x) - p.w / 2), max(0, abs(p.s0 - s) - p.d / 2), p.y - y) - hypot(max(0, abs(q.x0 - x) - q.w / 2), max(0, abs(q.s0 - s) - q.d / 2), q.y - y))[0], K = (x, s, y) => P(DK(x, s, y));
  for (const c of coils) { const m = c.pts[0], e = c.pts[c.pts.length - 1]; join(at(m[0], m[1], nearD(...m).y), P(nearD(...e)), 'coil', { need: 'ball', coil: c.id, cost: c.len / 17, ...(c.pop !== undefined ? { popup: c.pop } : {}) }); }
  for (const [x, s, to] of [[7.7, 92.2, P(decks[12])], [-27, 79, K(-27, 87, 24.4)], [-7.4, 435.6, P(decks[44])], [12.6, 425.4, P(decks[43])]]) { const w = winds.find(w => w.area && w.x === x && w.s === s); join(at(x, min(s, 435.6) - (x === 12.6 ? 1.3 : 0), nearD(x, s, w.y0 + 2).y), to, 'lift', { cost: (w.y1 - w.y0) / 8 }); }
  for (const w of winds.filter(w => !w.area)) { const L = spine.filter(d => d.kind !== 'nook'), a = L.filter(d => d.s0 < w.s).pop(), b = L.find(d => d.s0 > w.s); join(P(a), P(b), 'lift'); join(P(b), P(a), 'lift'); }
  for (const h of panels) { const b = spine.filter(d => d.kind !== 'nook').find(d => d.s0 > h.s + 1); join(P(h.pad), P(b), 'flip', { need: 'power', panel: h.id }); join(P(b), P(h.pad), 'flip', { need: 'power', panel: h.id }); }
  for (const d of decks) if (d.kind === 'fan') join(P(d), P(d.to), 'flip', { need: 'power', ...(d.pop !== undefined ? { popup: d.pop } : {}) });
  for (const g of gates) if (g.kind === 'ledge') { const a = spine.filter(d => d.kind !== 'nook' && d.s0 < g.d.s0).pop(); join(P(a), P(g.d), 'spring', { need: 'spring' }); join(P(g.d), P(a), 'drop'); } else { const n = at(g.x, g.s - 1.6, g.y), f = at(g.x, g.s + 1.6, g.y); join(n, f, 'door', { need: g.kind === 'slot' ? 'melt' : 'ball' }); join(f, n, 'door', { need: g.kind === 'slot' ? 'melt' : 'ball' }); }
  for (const g of plugs) { const X = g.axis === 'x' ? 1 : 0, S = g.axis === 's' ? 1 : 0, n = at(g.x - X, g.s - S, g.y), f = at(g.x + X, g.s + S, g.y), need = { knot: 'melt', crate: 'ball', rock: 'strike' }[g.kind]; join(n, f, 'door', { need, plug: g.id }); join(f, n, 'door', { need, plug: g.id }); }
  for (const q of popups) if (q.kind === 'bridge') { const [dx] = q.dir, d = q.decks[0], a = at(q.x, q.s, q.y), b = P(nearD(d.x0 + dx * (d.w / 2 + 1.5), d.s0, d.y)); join(a, b, 'popup', { need: 'power', popup: q.id }); join(b, a, 'popup', { need: 'power', popup: q.id }); } else if (q.wall) { const w = q.wall, X = w.w < w.d ? 1.6 : 0, S = w.w < w.d ? 0 : 1.6, n = at(w.x - X, w.s - S, w.y0), f = at(w.x + X, w.s + S, w.y0); join(n, f, 'door', { need: 'power', popup: q.id }); join(f, n, 'door', { need: 'power', popup: q.id }); } else if (q.decks.length) { const top = q.decks[q.decks.length - 1], a = at(q.x, q.s, q.y); join(a, P(top), 'popup', { need: 'power', popup: q.id }); if (q.alt) join({ ...q.alt }, a, 'popup', { need: 'power', popup: q.id }); }
  join(K(-15.4, 95, 6.6), K(-22.4, 98, 24.5), 'lift', { cost: 3 }); join(K(-22.4, 98, 24.5), K(-9, 95, 6.8), 'drop'); join(K(24.6, 413.6, 6.4), K(20, 419, 18.4), 'lift', { cost: 3 }); join(K(-19, 126.6, 26.4), K(-19, 128, 29.2), 'spring', { need: 'spring' }); join(K(-19, 128, 29.2), K(-23.6, 132.8, 32), 'spring', { need: 'spring' });
  join(P(decks[6]), K(0, 50, -13), 'drop'); join(P(decks[12]), K(8.6, 91.4, -12.6), 'drop'); join(P(decks[40]), K(0, 404.6, 6.4), 'drop'); for (const d of spine) if (d.kind === 'trampoline') { const n = spine.find(q => q.s0 > d.s0 && q.kind !== 'nook'); join(P(d), P(n), 'lift'); }
  // A sign and a lit way out in every area, each one walkable without the jade fans once he is there.
  const out = (area, x, s, y, how, text) => exits.push({ area, x, s, y, how, text, to: areas.find(a => a.id === area).home });
  out('undercloud', 7.7, 92.2, -12.6, 'lift', 'Up to the road'); out('undercloud', -46, 65.6, -11.6, 'coil', 'Roll home'); out('kites', -15.6, 141.2, 27, 'coil', 'Roll down to the road'); out('kites', -19.4, 96.6, 24.5, 'drop', 'Drop to the red page'); out('garden', 14, 262, 14, 'walk', 'Back to the road'); out('book', -9, 262, 17, 'walk', 'Back to the road'); out('book', -43.6, 262, 17, 'coil', 'Roll to the Deep Fold'); out('coil', 21, 319, 30, 'popup', 'Down the stair'); out('coil', 25, 347.4, 47, 'coil', 'Roll down to the road'); out('deep', -7.4, 435.6, 7, 'lift', 'Up to the court door'); out('deep', 12.6, 424.1, 19.6, 'lift', 'Up to the road');
}
// Standing on top of the copper: the back of a coil is as solid as it looks.
for (const c of coils) { c.box = [0, 1].flatMap(j => [min(...c.line.map(q => q[j])) - 1.2, max(...c.line.map(q => q[j])) + 1.2]); c.top = { kind: 'coil', coil: c, area: c.area, w: 0, d: 0, y: 0 }; }
function coilTop(p, x, s, m) { let hit = null; for (const c of coils) { if (x < c.box[0] || x > c.box[1] || s < c.box[2] || s > c.box[3] || c.pop !== undefined && p.pops[c.pop] < OPEN) continue;
  for (let i = 1; i < c.line.length; i++) { const a = c.line[i - 1], b = c.line[i]; if (abs(a[0] - x) > 3 || abs(a[1] - s) > 3) continue; const X = b[0] - a[0], S = b[1] - a[1], L = X * X + S * S; if (L < 1e-6) continue; const t = clamp(((x - a[0]) * X + (s - a[1]) * S) / L), e = hypot(x - a[0] - X * t, s - a[1] - S * t); if (e > 0.85 + m) continue; const y = mix(a[2], b[2], t) + sqrt(max(0, 1.15 * 1.15 - min(e, 0.85) ** 2)); if (!hit || abs(y - p.y) < abs(hit.y - p.y)) hit = { ref: c.top, y }; } }
  if (hit) { hit.ref.x = x; hit.ref.s = s; hit.ref.y = hit.y; } return hit; }
// LIP: a near miss at an edge pulls him up onto it instead of through it.
const LIP = 0.42, POUR = 0.9, AREA = Object.fromEntries(areas.map(a => [a.id, a])), PINS = marks.filter(m => m.light), LEAF1 = popups.find(q => q.kind === 'lighthouse').decks;
const near = (x, t, m) => x + clamp(t - x, -m, m), ang = (a, b) => atan2(sin(a - b), cos(a - b));
export const inside = (d, x, s, m = 0) => { const a = d.w / 2 - abs(x - d.x), b = d.d / 2 - abs(s - d.s); return a >= -m && b >= -m && a + b >= d.r - m * 1.4; };
export function panelPose(p, d) { const lift = d.kind === 'lower' ? smooth((p.s - d.s + 34) / 14) : 1, v = p.presses[d.id].v, angle = mix(d.from * lift, d.to, smooth(v)); return { angle, run: d.len * cos(angle), rise: d.len * sin(angle) }; }
// The mint corner he can fold open, if one is at his feet
const atSeam = (p, q, r) => [q, q.alt].some(c => c && hypot(p.x - c.x, p.s - c.s) < r && abs(p.y - c.y) < 1.5);
export const popSeam = p => popups.find(q => !p.popWant[q.id] && atSeam(p, q, 2.7)) || null;
export const seam = p => panels.find(h => !p.presses[h.id].want && abs(p.x - h.x) < 3.9 && p.s > h.s - 4.4 && p.s < h.s + (h.kind === 'rise' ? h.len : 0.4) && abs(p.y - h.y) < 1.6) || null;
export const atPost = p => { const h = posts[p.lit]; return !!h && hypot(p.x - h.x, p.s - h.s) < 1.78; };

// Folds of wind hang in open air, on the first crossing, the high side nook
// and the page beyond. They are reusable thermals, not new save collectibles.
export const windKnots = [
  { x: 0, s: 233.1, y: 14.15, yaw: 0 },
  { x: -3.45, s: 280.6, y: 23.05, yaw: 0.62 },
  { x: 5.15, s: popups[2].s, y: popups[2].y + 2.05, yaw: -PI * 0.5, pop: 2 }
];
const GLIDE = 1.34, CRANE = 0.82, GUARD = 0.68;
const blockers = [...walls, ...plugs, ...gates];

export class Fold {
  constructor(event = () => {}) { this.event = event; this.reset(); }
  reset() { this.t = this.runTime = this.deaths = this.hits = this.kills = this.lit = 0; this.caught = new Set(); this.found = new Set(); this.owned = this.boss = this.won = false; this.presses = panels.map(() => ({ v: 0, want: 0 })); for (const g of gates) if (g.kind === 'crate') g.broken = false; for (const g of plugs) g.broken = false; this.pops = popups.map(() => 0); this.popWant = popups.map(() => 0); this.saved = new Set(); this.seen = new Set(); this.rested = new Set([decks[0]]); this.room = null; this.coil = null; this.reunited = false; this.done = new Set(); this.lights = new Set(); this.rung = new Set(); this.seenAreas = new Set(['road']); this.area = road; this.unlocked = false; this.beaten = new Set(); this.live = new Set(); this.rolled = new Set(); this.clean = true; this.climb = -1; this.nearAnvil = null; this.pour = null; this.checkpoint = this.safe = decks[0]; this.notice = ''; this.noticeT = 0; this.foes = foes.map((f, i) => ({ ...f, i, seed: i * 1.7, x: f.d.x, s: f.d.s, u: 0, yaw: 0, spin: 0, dx: 0, state: '', t: 0 })); this.revive(); this.move(); this.spawn(true); }
  revive(from = -1) { for (const f of this.foes) if (f.d.s > from) this.home(f); }
  home(f) { f.dead = !!f.min && this.lit < f.min; f.x = f.d.x + f.dx0; f.s = f.d.s + f.ds; f.u = f.kind === 'swift' ? 0.54 : 0; f.state = f.dead ? 'dead' : { swift: 'fly', crumple: 'ball' }[f.kind] || 'idle'; f.t = f.dead ? 9 : f.seed % 0.6; f.rest = 0.55; f.spin = 0; f.yaw = 0; f.dx = 0; f.left = 0; }
  move() { for (const d of decks) if (d.mv) { const [ax, as, T, q] = d.mv, a = this.t * TAU / T + q, x = d.x0 + ax * sin(a), s = d.s0 + as * sin(a); d.vx = x - d.x; d.vs = s - d.s; d.x = x; d.s = s; } }
  get target() { return posts[this.lit]; }
  spawn(full) {
    this.glide = this.dive = this.crane = this.stamp = null;
    this.fanDestination = null; this.sailed = false; this.knots = windKnots.map(() => -9);
    const d = full ? this.checkpoint : this.safe; if (full) { this.hp = 3; this.revive(d.s - 1); this.safe = d; } this.coil = null; this.room = null;
    this.x = d.x; this.s = d.s - (d === court ? 4 : d.kind === 'fan' || d.area ? 0 : min(2.4, d.d / 2 - 1.3)); this.y = d.y; this.yaw = PI; this.vx = this.vs = this.vy = this.phase = this.roll = this.air = this.form = this.jumpQ = this.coyote = this.cool = this.stun = this.spinT = this.spinC = this.foldT = this.liftT = this.guardT = this.shield = this.floatT = 0; this.inv = full ? 0.8 : 1.4; this.jumping = this.floated = false; this.ground = d; this.wind = null; this.latched = false; this.mode = 'run'; this.modeAge = 0; this.boss = d === court && this.owned; this.atk = null; if (this.boss) this.plan();
  }
  // --- What he has done and where he is
  finish(id) { if (this.done.has(id)) return; const m = marks.find(q => q.id === id); if (!m) return; this.done.add(id); this.event('mark', m); }
  story() { const L = marks.filter(m => m.story && !this.done.has(m.id)); if (!L.length) return []; if (L[0].story === 1) return [L[0]]; const P = L.filter(m => m.light); return P.length ? P : L; }
  visit(d) { const a = AREA[d.area] || (d.kind === 'coil' ? this.area : road); if (a !== this.area) { const from = this.area; this.area = a; this.seenAreas.add(a.id); this.event('area', a, from); }
    if (d === altar && this.clean) this.finish('clean'); if (d === LEAF1[0]) this.climb = this.t; if (d === LEAF1[LEAF1.length - 1] && this.climb >= 0) { if (this.t - this.climb <= 14) this.finish('climb'); this.climb = -1; } }
  feats() { for (const [id, area] of [['mist', 'undercloud'], ['wind', 'kites']]) if (!this.done.has(id) && this.foes.some(f => f.d.area === area) && this.foes.every(f => f.d.area !== area || this.beaten.has(f.i))) this.finish(id); if (this.popWant.every(v => v)) this.finish('pages'); if (this.rolled.size === coils.length) this.finish('coils'); }
  touchMarks() { for (const f of this.foes) if (!f.dead) this.live.add(f.i); else if (this.live.has(f.i)) { this.live.delete(f.i); if (!this.beaten.has(f.i)) { this.beaten.add(f.i); this.feats(); } } const g = this.ground; if (!g) return;
    for (const m of PINS) if (!this.lights.has(m.light) && hypot(this.x - m.x, this.s - m.s) < 2 && abs(this.y - m.y) < 1.2) { this.lights.add(m.light); this.event('light', m.light); this.finish(m.id); this.say(m.name + ' lit. ' + this.lights.size + ' of 3', 2.6); if (this.lights.size === 3) { this.unlocked = true; this.event('unlock'); this.say('The court door is open', 3); } }
    const a = anvils.find(q => hypot(this.x - q.x, this.s - q.s) < 3.1 && abs(this.y - q.y) < 1.2) || null; if (a !== this.nearAnvil) { this.nearAnvil = a; if (a) { const first = !this.rung.has(a.id); this.rung.add(a.id); this.hp = 3; this.checkpoint = this.safe = decks[a.deck]; if (a.id === 'a-start') this.clean = true; this.event('anvil', a, first); } } }
  // Melt into one anvil and pour out of another he has rung.
  warp(id) { const a = anvils.find(q => q.id === id); if (!a || !this.rung.has(id) || this.mode !== 'run' || this.won || this.coil) return false; this.pour = { from: { x: this.x, s: this.s, y: this.y }, to: a }; this.clean = false; this.wind = null; this.vx = this.vs = this.vy = 0; this.enter('pour'); this.event('pour', a); return true; }
  beside(a) { const d = decks[a.deck], l = hypot(d.x - a.x, d.s - a.s) || 1; this.x = a.x + (d.x - a.x) / l * 1.5; this.s = a.s + (d.s - a.s) / l * 1.5; this.y = d.y; this.nearAnvil = a; this.visit(d); }
  poured() { const a = this.pour.to, h = this.hp; this.pour = null; this.checkpoint = this.safe = decks[a.deck]; this.spawn(false); this.hp = h; this.beside(a); if (a.id === 'a-start') this.clean = true; this.event('poured', a); }
  // Lasting progress as plain JSON, and back again. Old or broken data restores what it can.
  save() { const L = (set, list) => [...set].map(q => list.indexOf(q)).filter(i => i >= 0), on = list => list.flatMap((g, i) => g.broken ? [i] : []); return { v: 1, done: [...this.done], strays: L(this.saved, strays), cores: L(this.found, cores), drops: L(this.caught, drops), rung: [...this.rung], areas: [...this.seenAreas], lights: [...this.lights], owned: !!this.owned, popups: this.popWant.flatMap((v, i) => v ? [i] : []), plugs: on(plugs), crates: on(gates), panels: this.presses.flatMap((q, i) => q.want ? [i] : []), beaten: [...this.beaten], rolled: [...this.rolled], anvil: anvils.find(a => a.deck === this.checkpoint.i)?.id || null, checkpoint: this.checkpoint.i }; }
  load(o) {
    this.reset(); if (typeof o === 'string') try { o = JSON.parse(o); } catch { return false; } if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    const L = v => Array.isArray(v) ? v : [], pick = (v, list) => [...new Set(L(v))].filter(i => Number.isInteger(i) && i >= 0 && i < list.length), ids = (v, list) => L(v).filter(id => list.some(q => q.id === id));
    this.owned = o.owned === true; this.done = new Set(ids(o.done, marks).filter(id => id !== 'keeper')); for (const i of pick(o.strays, strays)) this.saved.add(strays[i]); for (const i of pick(o.cores, cores)) this.found.add(cores[i]); for (const i of pick(o.drops, drops)) this.caught.add(drops[i]);
    this.rung = new Set(ids(o.rung, anvils)); this.seenAreas = new Set(['road', ...ids(o.areas, areas)]); for (const m of PINS) if (L(o.lights).includes(m.light)) { this.lights.add(m.light); this.done.add(m.id); } else this.done.delete(m.id); this.unlocked = this.lights.size === PINS.length;
    if (this.owned) this.done.add('power'); else this.done.delete('power'); for (const q of this.saved) this.done.add('stray' + q.i); for (const q of this.found) this.done.add('core' + cores.indexOf(q));
    if (this.owned) { for (const i of pick(o.popups, popups)) this.popWant[i] = this.pops[i] = 1; for (const i of pick(o.panels, panels)) this.presses[i].want = this.presses[i].v = 1; if (first) this.presses[first.id].want = this.presses[first.id].v = 1; }
    for (const i of pick(o.plugs, plugs)) if (plugs[i].kind !== 'knot') plugs[i].broken = true; for (const i of pick(o.crates, gates)) if (gates[i].kind === 'crate') gates[i].broken = true; this.beaten = new Set(pick(o.beaten, this.foes)); this.rolled = new Set(ids(o.rolled, coils));
    const ok = d => d && !d.mv && d.kind !== 'top' && d.kind !== 'isle' && d.kind !== 'roof' && !(d.pop !== undefined && !this.popWant[d.pop]) && (this.owned || d.s < altar.s - 1) && (this.unlocked || d.area || d.s < lock.s), a = anvils.find(q => q.id === o.anvil && this.rung.has(q.id)), d = a ? decks[a.deck] : Number.isInteger(o.checkpoint) ? decks[o.checkpoint] : null;
    this.clean = false; this.checkpoint = this.safe = ok(d) ? d : decks[0]; this.spawn(true); if (a && d === this.checkpoint) this.beside(a); else this.visit(this.checkpoint); this.seenAreas.add(this.area.id); return true;
  }
  // The rock under a page has sides: he slides down beside it, never through it.
  flanks(px, ps) { if (this.ground || this.updraft) return; for (const d of decks) { if (d.pop !== undefined || d.kind === 'roof' || d.mv || d.ledge) continue; const u = this.y - d.y; if (u > -LIP - 0.03 || u < -2.6) continue; const X = d.w / 2 + 0.15 - abs(this.x - d.x), S = d.d / 2 + 0.15 - abs(this.s - d.s); if (X <= 0 || S <= 0 || X + S < d.r) continue; if (abs(px - d.x) < d.w / 2 - 0.3 && abs(ps - d.s) < d.d / 2 - 0.3) continue; if (X < S) { this.x = d.x + (this.x < d.x ? -1 : 1) * (d.w / 2 + 0.15); this.vx = 0; } else { this.s = d.s + (this.s < d.s ? -1 : 1) * (d.d / 2 + 0.15); this.vs = 0; } } }
  say(text, time = 2) { this.notice = text; this.noticeT = time; }
  enter(m) {
    this.mode = m; this.modeAge = 0;
    if (m !== 'run' && m !== 'ride') this.crane = this.glide = this.dive = this.stamp = null;
  }
  // Jump; pressed again in the air he swells and floats.
  jump() { if (this.mode !== 'run' || this.coil || this.stun || this.wind?.up) return; if (this.dive) return; if (this.glide) this.glide = null; if (this.ground || this.coyote > 0) { this.jumpQ = 0.15; return; } if (this.form === 4) { this.form = 0; this.floatT = 0; this.event('morph', 0); } else if (!this.floated && !(this.liftT > 0) && this.air > 0.12) { this.floated = true; this.form = 4; this.floatT = 1.8; this.vy = max(this.vy * 0.4, -0.5); this.event('float'); this.event('morph', 4); } else this.jumpQ = 0.15; }
  get pinned() { return this.form === 1 && (plugs.some(g => g.kind === 'knot' && abs(this.x - g.x) < g.w / 2 + 0.36 && abs(this.s - g.s) < g.d / 2 + 0.36 && abs(this.y - g.y) < 1.5) || gates.some(g => g.kind === 'slot' && abs(this.s - g.s) < g.thick / 2 + 0.35 && abs(this.x - g.x) < g.w / 2 + 0.5 && abs(this.y - g.y) < 2)); }
  shape(n) { if (this.mode !== 'run' || this.coil || this.stun || this.wind?.up || this.pinned || this.dive) return; this.glide = null; this.form = this.form === n ? 0 : n; this.floatT = 0; this.event('morph', this.form); }
  spin() {
    if (this.mode !== 'run' || this.coil || this.stun || this.spinC > 0 || this.wind?.up || this.pinned || this.dive) return;
    if (this.glide && !this.boss) {
      // A strike in the middle of the loop should never drive a player into
      // empty sky. Keep steering until there is a stampable sheet below.
      if (this.stampPage()) this.startDive();
      else this.glide.diveQ = 0.42;
      return;
    }
    if (this.form) { this.form = 0; this.event('morph', 0); }
    this.spinT = 0.34; this.spinC = 0.58;
    if (this.guardT > 0 && this.ground && !this.boss && this.owned && !this.crane) {
      this.guardT = 0; this.sendCrane();
    }
    this.event('spin');
  }

  get paperStatus() {
    const g = this.glide, c = this.crane;
    let kind = 'ready', seconds = 0, fill = 1;
    const ready = !!(this.owned && this.mode === 'run' && !this.stun && !this.coil &&
      !this.riding && !this.pinned && !this.dive && (this.cool <= 0 || this.guardT > 0 || g));
    if (this.dive) { kind = 'dive'; fill = 0; }
    else if (g) { kind = 'glide'; seconds = g.T - g.t; fill = seconds / g.T; }
    else if (c) { kind = 'crane'; seconds = c.T - c.t; fill = c.t / c.T; }
    else if (this.guardT > 0) { kind = 'guard'; seconds = this.guardT; fill = seconds / GUARD; }
    else if (this.sailed && !this.ground && !this.boss) { kind = 'spent'; fill = 0; }
    return { kind, seconds: max(0, seconds), fill: clamp(fill), ready: ready && kind !== 'spent',
      charged: !!(g?.charged || this.dive?.charged) };
  }

  // Open the two fans into one steerable kite. The tail of a fan-pad launch is
  // deliberately left alone: the established hands-off landings still work.
  openGlide() {
    if (this.ground || this.mode !== 'run' || this.glide || this.dive) return false;
    this.cast(); this.guardT = this.jumpQ = this.coyote = this.liftT = 0;
    this.sailed = true;
    this.glide = { t: 0, T: this.boss ? 1.8 : GLIDE, bank: 0, charged: false, burst: 0 };
    this.vy = max(this.vy, this.boss ? 2.2 : 1.85);
    this.event('paperGlide', this.glide);
    return true;
  }
  stampPage(margin = 0.02) {
    const ground = this.surface(this.x, this.s, margin);
    if (!ground || ground.y > this.y + 0.06 || this.y - ground.y > 8.2) return null;
    // Check the short residual drift of the dive too, particularly when
    // leaving a sheet. Looking ahead only when near an edge avoids a bad fall.
    const next = this.surface(this.x + this.vx * 0.052, this.s + this.vs * 0.052, 0.01);
    return next && abs(next.y - ground.y) < 1 ? ground : null;
  }
  startDive() {
    if (!this.glide || this.ground || this.mode !== 'run') return false;
    this.dive = { y: this.y, charged: this.glide.charged, at: this.t };
    this.glide = null;
    this.guardT = this.jumpQ = this.coyote = this.floatT = 0;
    this.vy = -19; this.vx *= 0.26; this.vs *= 0.26;
    this.foldT = 1; this.cool = 0.24; this.spinC = 0.32;
    this.event('paperDive', this.dive);
    return true;
  }
  paperLand(y) {
    const dive = this.dive;
    this.sailed = false; this.dive = this.glide = null;
    if (!dive) return;
    const charged = dive.charged || dive.y - y > 3.5;
    const x = this.x, s = this.s, r = charged ? 4.3 : 2.87;
    this.stamp = { x, s, y, at: this.t, r, charged };
    this.event('paperStamp', this.stamp);
    if (this.boss) return;
    const reaches = q => abs(q.y - y) < 1.62 && hypot(q.x - x, q.s - s) < r &&
      this.paperPath(x, s, y + 0.46, q.x, q.s, q.y + 0.45, q);
    for (const h of panels) if (!this.presses[h.id].want && reaches(h)) this.openPage('panel', h);
    for (const q of popups) if (!this.popWant[q.id] && (reaches(q) || q.alt && reaches(q.alt))) this.openPage('popup', q);
    for (const g of [...gates, ...plugs]) if (!g.broken && (g.kind === 'crate' || g.kind === 'rock') && reaches(g)) {
      g.broken = true; this.event('burst', g);
    }
    for (const f of this.foes) {
      if (!f.dead && f.kind !== 'overleaf' && reaches({ x: f.x, s: f.s, y: f.d.y + f.u })) this.paperFoe(f, false);
    }
    // Let the impact stand long enough to see the seal and collect loose drops.
    this.inv = max(this.inv, 0.16);
  }
  openPage(kind, q) {
    if (kind === 'panel') {
      if (this.presses[q.id].want) return;
      this.presses[q.id].want = 1; this.event('panel', q);
    } else {
      if (this.popWant[q.id]) return;
      this.popWant[q.id] = 1; this.event('popup', q); this.feats();
    }
  }
  // The crane has to fly through real openings. Test only the small collection
  // of paper walls, slot frames and plugs, never all visual scene geometry.
  paperPath(x, s, y, bx, bs, by, skip = null) {
    const dx = bx - x, ds = bs - s, dy = by - y;
    for (const g of blockers) {
      if (g === skip || g.broken || g.pop !== undefined && this.pops[g.pop] > 0.6 ||
          g.popIn !== undefined && this.pops[g.popIn] < 0.5) continue;
      const w = g.w / 2, depth = (g.thick || (typeof g.d === 'number' ? g.d : 0.4)) / 2;
      if (abs(g.s - (bs + s) * 0.5) > depth + abs(ds) * 0.5 ||
          abs(g.x - (bx + x) * 0.5) > w + abs(dx) * 0.5) continue;
      const low = g.y0 ?? (g.kind === 'ledge' ? g.top - 4.2 : g.y), high = g.y1 ?? g.top ?? (g.y + g.high);
      const a = (g.x - w - x) / (dx || 1e-8), b = (g.x + w - x) / (dx || 1e-8);
      const c = (g.s - depth - s) / (ds || 1e-8), d = (g.s + depth - s) / (ds || 1e-8);
      const u = (low - y) / (dy || 1e-8), v = (high - y) / (dy || 1e-8);
      if (max(0, min(a,b), min(c,d), min(u,v)) <= min(1, max(a,b), max(c,d), max(u,v))) return false;
    }
    return true;
  }
  paperFoe(f, crane) {
    if (f.dead || f.done || f.state === 'box' || f.kind === 'overleaf' || f === this.riding?.f) return false;
    // A living piece of crumpled paper becomes a real temporary step.
    if (f.kind === 'crumple' && crane) {
      f.state = 'box'; f.u = f.t = f.px = f.ps = 0;
      this.learn?.('crumple', 'world'); this.event('foe:box', f);
    } else if (this.strikeFoe) {
      if (!this.strikeFoe(f, { kind: f.kind, way: 'world' }, f.x - this.x, f.s - this.s)) return false;
    } else this.beat(f);
    this.event('paperHit', { x: f.x, s: f.s, y: f.d.y + f.u + 0.6 });
    return true;
  }
  // Find the seam, pop-up tab or threat closest to the line of aim. The
  // stronger aim bias keeps a side branch selectable next to a road enemy.
  craneAim() {
    const x = this.x, s = this.s, y = this.y + 0.85;
    const fx = sin(this.yaw), fs = -cos(this.yaw);
    let best = null, value = Infinity;
    const consider = (kind, ref, bx, bs, by) => {
      const dx = bx - x, ds = bs - s, l = hypot(dx, ds);
      if (l < 0.65 || l > 13.75 || abs(by - y) > 3) return;
      const dot = (fx * dx + fs * ds) / l, cost = 13 * (1 - dot) + l * 0.42 + (kind === 'foe' ? 1.2 : 0);
      if (dot < 0.50 || cost >= value || !this.paperPath(x, s, y, bx, bs, by)) return;
      best = { kind, ref, x: bx, s: bs, y: by }; value = cost;
    };
    for (const q of panels) if (!this.presses[q.id].want) consider('panel', q, q.x, q.s, q.y + 0.42);
    for (const q of popups) if (!this.popWant[q.id]) {
      consider('popup', q, q.x, q.s, q.y + 0.45);
      if (q.alt) consider('popup', q, q.alt.x, q.alt.s, q.alt.y + 0.45);
    }
    for (const f of this.foes) if (!f.dead && !f.done && f.kind !== 'overleaf' && f.state !== 'box')
      consider('foe', f, f.x, f.s, f.d.y + f.u + 0.64);
    return best;
  }
  sendCrane(target = null) {
    if (this.crane || !this.owned) return false;
    const x = this.x, s = this.s, y = this.y + 0.88;
    const goal = target || this.craneAim() || { x: x + 11 * sin(this.yaw), s: s - 11 * cos(this.yaw), y };
    this.crane = { x, s, y, ox: x, os: s, oy: y, t: 0, T: CRANE, target: goal,
      yaw: atan2(goal.x - x, s - goal.s), hit: new Set(), visual: this.boss || !!target, returning: false };
    this.event('paperCast', this.crane);
    return true;
  }
  flyCrane(dt) {
    const c = this.crane, g = c.target, a = c.T / 2;
    c.t += dt;
    if (c.t >= c.T) {
      this.crane = null; this.event('paperCatch', c);
      return;
    }
    const x = c.x, s = c.s, y = c.y, back = c.returning;
    const u = clamp(back ? (c.t - a) / a : c.t / a), k = sin(u * PI * 0.5);
    const dx = back ? this.x - g.x : g.x - c.ox, ds = back ? this.s - g.s : g.s - c.os;
    const arc = sin(PI * u), bank = arc * (back ? 1.16 : 0.42) / (hypot(dx, ds) || 1);
    c.x = (back ? g.x : c.ox) + dx * k + ds * bank;
    c.s = (back ? g.s : c.os) + ds * k - dx * bank;
    c.y = mix(back ? g.y : c.oy, back ? this.y + 0.9 : g.y, k) + arc * (back ? 0.72 : 0.33);
    c.yaw = atan2(c.x - x, s - c.s);
    if (!c.visual && !back && !this.paperPath(x, s, y, c.x, c.s, c.y)) {
      c.x = g.x = x; c.s = g.s = s; c.y = g.y = y;
      c.t = a; c.returning = true; this.event('paperHit', c);
      return;
    }
    if (u >= 1 && !back) {
      c.returning = true;
      if (!c.visual && (g.kind === 'popup' || g.kind === 'panel')) {
        this.openPage(g.kind, g.ref);
        this.event('paperHit', c);
      }
    }
    if (c.visual || this.boss) return;
    for (const f of this.foes) {
      if (f.dead || c.hit.has(f) || abs(c.s - f.s) > 1.46 || abs(c.y - f.d.y - f.u - 0.62) > 1.5 ||
          hypot(c.x - f.x, c.s - f.s) > 1.46 || !this.paperPath(c.x, c.s, c.y, f.x, f.s, f.d.y + f.u + 0.6)) continue;
      if (this.paperFoe(f, true)) c.hit.add(f);
    }
  }
  paperStep(dt) {
    if (this.crane) this.flyCrane(dt);
    if (this.stamp && this.t - this.stamp.at > 0.52) this.stamp = null;
    const g = this.glide;
    if (!g) return;
    if (this.stun || this.riding || this.coil || this.form || (g.t += dt) >= g.T) { this.glide = null; return; }
    g.burst = max(0, g.burst - dt);
    if (this.boss) return;
    if (g.diveQ > 0) {
      g.diveQ -= dt;
      if (this.stampPage(-0.75)) { this.startDive(); return; }
    }
    for (let i = 0; i < windKnots.length; i++) {
      const q = windKnots[i];
      if (q.pop != null && this.pops[q.pop] < OPEN || this.t - this.knots[i] < 2.5 ||
          abs(q.s - this.s) > 1.5 || hypot(q.x - this.x, q.s - this.s, q.y - this.y - 0.66) > 1.44) continue;
      this.knots[i] = this.t; g.t = 0; g.charged = true; g.burst = 0.58;
      this.vy = max(this.vy, 5.2); this.event('paperBoost', q);
    }
  }
  retry() { if (this.mode === 'run' && !this.won) { this.full = true; this.enter('lost'); this.event('lost', 'retry'); } }
  cast() { this.foldT = 1; this.cool = 0.22; if (this.form) { this.form = 0; this.event('morph', 0); } this.event('crease'); }
  // Fold: a seam, a floor fan, Pleat's gust, or the windbreak anywhere else.
  flip() {
    if (this.mode === 'ride') { const a = this.modeAge; if (!this.latched && a >= 0.24 && a <= 1.04) { this.latched = true; this.cast(); this.lit++; this.plan(); this.event('catch', this.lit); for (const f of this.foes) if (f.min === this.lit) this.home(f); } return; }
    if (this.mode !== 'run' || this.coil || this.cool > 0 || this.stun > 0 || this.pinned) return; if (!this.owned) { this.say('Find the Crease Gauntlets first', 1.6); return; }
    const g = this.ground;
    if (this.boss && g && atPost(this) && this.wind && !(this.wind.spent && !this.wind.charge)) { const w = this.wind; this.cast(); if (w.charge) { this.ride(); return; } w.up = true; this.jumpQ = 0; this.event('guard'); return; }
    const near0 = g && popSeam(this), h = g && !(near0 && atSeam(this, near0, 1.7)) && seam(this); if (h) { this.cast(); this.presses[h.id].want = 1; this.event('panel', h); return; }
    const q = g && popSeam(this); if (q) { this.cast(); this.popWant[q.id] = 1; this.event('popup', q); this.feats(); return; }
    if (g?.kind === 'fan') { this.cast(); const V = g.v || 17, h = g.to.y - g.y, T = (V + sqrt(V * V - 52 * h)) / 26; this.fanDestination = g.to; this.liftT = T; this.vy = V; this.ground = null; this.jumping = true; this.launchV = (g.to.s - (g.area ? 0 : 0.9) - this.s) / T; this.vs = this.launchV; this.vx = (g.to.x - this.x) / T; this.liftX = this.vx; this.jumpQ = this.coyote = this.air = 0; this.event('launch', g); return; }
    if (!this.boss && !g && !this.riding && !this.gulp && this.air > 0.07 && !this.liftT && !this.dive) {
      if (this.glide) { this.glide = null; this.cool = 0.16; return; }
      if (!this.sailed && this.openGlide()) return;
    }
    if (this.dive) return;
    this.cast(); this.guardT = this.boss ? 0.6 : GUARD; this.event('guard');
  }
  ride() { this.from = { x: this.x, s: this.s, h: this.target }; this.wind = null; this.latched = false; this.ground = null; this.vx = this.vs = this.vy = this.jumpQ = this.coyote = 0; this.jumping = true; this.enter('ride'); this.event('launch', court); }
  rideStep() {
    const { x, s, h } = this.from, u = clamp(this.modeAge / 1.26), w = 4 * u * (1 - u); this.x = mix(x, h.x, smooth(u * 3)); this.s = mix(s, h.s, smooth(u * 4)) + 3.04 * w; this.y = court.y + 3.66 * w; this.vy = (1 - 2 * u) * 11.62; this.yaw += ang(PI, this.yaw) * 0.18; this.air = this.modeAge;
    if (u < 1) return; this.y = court.y; this.s = h.s; this.ground = court; this.air = this.vy = this.shield = 0; this.jumping = false; this.event('land', 0.85); this.inv = 0.8;
    if (this.lit >= 3) { this.won = true; this.enter('dawn'); this.finish('keeper'); this.event('won'); return; } this.enter('run');
    if (!this.latched) { this.wind = { time: h.lead + 0.52, lead: h.lead, charge: true, up: true, spent: true }; this.shield = 1; this.event('late'); this.say('Fold again in midair to catch the ribbon', 1.8); } else this.say('Ribbon tied', 1);
  }
  slip(kind) { if (this.mode !== 'run') return; this.clean = false; this.hp--; this.hits++; this.full = this.hp <= 0; if (this.full) this.deaths++; this.enter('lost'); this.event('lost', kind); }
  hurt(dx, ds) {
    if (this.inv > 0 || this.mode !== 'run') return false; this.glide = this.dive = null; this.clean = false; this.hp--; this.hits++; if (this.hp <= 0) { this.deaths++; this.full = true; this.enter('lost'); this.event('lost', 'melt'); return true; }
    const l = hypot(dx, ds) || 1; this.vx = dx / l * 5.4; this.vs = ds / l * 5.4; this.vy = 5; this.ground = null; this.jumping = false; this.coyote = this.liftT = 0; this.fanDestination = null; this.stun = 0.24; this.inv = 1.6; if (!this.pinned) this.form = 0; this.event('hurt'); return true;
  }
  surface(x, s, m = 0) {
    let hit = null; for (const d of decks) if ((d.pop === undefined || this.pops[d.pop] > OPEN) && abs(s - d.s) <= d.d / 2 + m && inside(d, x, s, m) && (!hit || abs(d.y - this.y) < abs(hit.y - this.y))) hit = { ref: d, y: d.y };
    for (const g of tops) if (!g.gate.broken && abs(s - g.s) <= g.d / 2 + m && abs(x - g.x) <= g.w / 2 + m && (!hit || abs(g.y - this.y) < abs(hit.y - this.y))) hit = { ref: g, y: g.y };
    if (hit && abs(hit.y - this.y) < 1.2) return hit; const c = this.coil ? null : coilTop(this, x, s, m); if (c && (!hit || abs(c.y - this.y) < abs(hit.y - this.y))) hit = c; if (c && abs(c.y - this.y) < 1.2) return hit; for (const d of panels) { if (s < d.s - m || s > d.s + d.len + m || abs(x - d.x) > d.w / 2 + m) continue; const { run, rise, angle } = panelPose(this, d); if (angle > 0.83 || s > d.s + run + m) continue; const y = d.y + clamp((s - d.s) / run) * rise; if (!hit || abs(y - this.y) < abs(hit.y - this.y)) hit = { ref: d, y }; } return hit;
  }
  arrive(d, y, impact) {
    if (this.glide || this.dive || this.sailed) this.paperLand(y);
    // A fan carries Kiln as fast as 26 m/s. Hand control back at a run,
    // even if the drive timer expired one physics step before touchdown.
    if (this.fanDestination === d) {
      const scale = 7 / max(7, hypot(this.vx,this.vs));
      this.vx *= scale; this.vs *= scale;
      this.inv = max(this.inv, .62);
    }
    this.fanDestination = null;
    this.ground = d; this.y = y; this.vy = this.air = 0; this.jumping = this.floated = false; this.liftT = 0; if (this.form === 4) { this.form = 0; this.event('morph', 0); } if (impact > 4) this.event('land', min(1, impact / 16)); if (d.len) return;
    if (d.kind === 'trampoline') { this.vy = d.power || 15.4; this.ground = null; this.coyote = 0; this.air = 0; d.hit = this.t; if (this.form) this.form = 0; this.event('bounce', d); return; }
    if (d.kind !== 'nook' && d.kind !== 'roof' && d.kind !== 'top' && d.kind !== 'coil' && !d.mv) this.safe = d; this.visit(d); if (d.cp && d !== this.checkpoint) { this.checkpoint = d; if (!this.rested.has(d)) { this.rested.add(d); const h = this.hp; this.hp = 3; this.event('checkpoint', h < 3); } }
    if (d === court && this.owned && !this.boss) { this.crane = this.stamp = null; this.boss = true; this.checkpoint = court; this.hp = 3; this.plan(); this.event('boss'); }
  }
  // Pleat's wings: stand on a post's ring, hold the windbreak, ride the stored gust up.
  // Between the posts she fights to keep her grip: a wing over the floor (melt), a crease along it (jump), darts from above (move).
  plan() { this.atk = null; this.rest = this.lit ? 1.0 : 2.4; this.moves = [['wing'], ['darts', 'wave'], ['wave', 'wing', 'darts', 'wing']][this.lit] || []; this.moves = this.moves.slice(0, max(1, this.moves.length - floor(this.saved.size / 4))); }
  assault(dt) {
    if (this.rest > 0) { this.rest -= dt; return !!(this.atk || this.moves?.length); }
    let a = this.atk; const cy = court.y; if (!a) { const kind = this.moves?.shift(); if (!kind) return false; const q = this.lit / 2; a = this.atk = { kind, t: 0, lead: kind === 'darts' ? 0.5 : (kind === 'wing' ? 1.35 : 1.0) - 0.2 * q, dur: kind === 'wing' ? 0.95 : kind === 'wave' ? 1.25 : 3.1, marks: [], front: END + 5 }; this.event('threat', a); return true; }
    a.t += dt; const u = a.t - a.lead, low = this.y - cy;
    if (a.kind === 'darts') { const n = 4 + this.lit * 2, gap = 2.0 / n; if (u > 0 && a.marks.length < n && u > a.marks.length * gap) { const k = a.marks.length % 2; a.marks.push({ x: clamp(this.x + this.vx * 0.3 * k, -6.8, 6.8), s: clamp(this.s + this.vs * 0.3 * k, END - 5.9, END + 2.1), t: 0 }); } for (const m of a.marks) { const was = m.t; m.t += dt; if (was < 0.8 && m.t >= 0.8) { this.event('dart', m); if (hypot(this.x - m.x, this.s - m.s) < 1.15 && low < 1.4) this.guardT > 0 ? this.event('block') : this.hurt(this.x - m.x || 0.1, this.s - m.s); } } }
    else if (u > 0) { if (!a.fired) { a.fired = true; this.event(a.kind, a); } a.front = END + 5 - 13 * (u / a.dur); if (!a.done && abs(this.s - a.front) < 0.55) { if (a.kind === 'wing' ? this.form !== 1 && low < 3.4 : low < 0.55) { if (this.guardT > 0) { a.done = true; this.event('block'); } else if (this.hurt(0, -1)) a.done = true; } } }
    if (u > a.dur) { this.atk = null; this.rest = this.moves.length ? 0.55 : 0.9; } return true;
  }
  gust(dt) {
    if (this.assault(dt)) { this.wind = null; return; } const h = this.target, here = atPost(this) && this.ground; if (!h) return; if (!this.wind && here && !this.stun) { this.wind = { time: 0, lead: h.lead, up: false, charge: false, spent: false }; this.event('aim'); }
    const w = this.wind; if (!w) return; if (w.charge) { if (!here) this.wind = null; return; } const was = w.time; w.time += dt; if (was < h.lead - 0.32 && w.time >= h.lead - 0.32) this.event('gust', w);
    if (!w.spent && w.time >= h.lead) { w.spent = true; if (here && (w.up || this.guardT > 0) && this.shield > 0.4) { w.up = w.block = true; this.event('block'); } else if (here) { this.wind = null; this.hurt(0, -1); this.event('hit'); this.say('Fold to raise the windbreak before her gust', 2); return; } }
    if (w.block && w.time >= h.lead + 0.38) { w.charge = true; this.event('charge'); } else if (w.spent && !w.block && w.time > h.lead + 0.9) this.wind = null;
    if (!w.spent && !here) this.wind = null;
  }
  beat(f, how = 'beat') { f.dead = true; f.state = 'dead'; f.t = 0; this.kills++; if (how !== 'beat') this.event(how, f); this.event('beat', f); }
  creatures(dt) {
    const p = this; for (const f of this.foes) {
      f.t += dt; if (f.dead) continue; const d = f.d; const far = hypot(d.s - p.s, d.x - p.x); if (far > 24 && f.kind !== 'swift') { if (far > 30 && f.state !== 'idle' && f.state !== 'ball') this.home(f); continue; }
      const pu = p.y - d.y, on = abs(p.x - d.x) < d.w / 2 + 0.3 && abs(p.s - d.s) < d.d / 2 + 0.3 && pu < 2.6 && pu > -0.4, go = st => { f.state = st; f.t = 0; }, face = (rate = 7) => { f.yaw += ang(atan2(p.x - f.x, -(p.s - f.s)), f.yaw) * min(1, dt * rate); }, hold = (m = 0.6) => { const X = d.w / 2 - m, S = d.d / 2 - m, x = d.x + clamp(f.x - d.x, -X, X), s = d.s + clamp(f.s - d.s, -S, S), e = (x !== f.x || s !== f.s) && [x !== f.x, s !== f.s]; f.x = x; f.s = s; return e; };
      const L = () => { const l = hypot(p.x - f.x, p.s - f.s) || 1; f.hx = (p.x - f.x) / l; f.hs = (p.s - f.s) / l; };
      if (f.kind === 'swift') { const a = TAU * (f.phase + this.t / f.cycle), w = d === court ? 8.4 : d.w / 2 + 1.7; f.x = d.x + w * sin(a); f.s = d.s + f.ds; f.u = 0.54 + abs(sin(a)) ** 5 * 0.84; f.dx = cos(a); f.yaw = f.dx > 0 ? PI / 2 : -PI / 2; f.a = a; }
      else if (f.kind === 'snip') {
        if (f.state === 'idle') { face(on ? 7 : 2); if (on && (f.rest -= dt) <= 0) { go('wind'); this.event('wind', f); } }
        else if (f.state === 'wind') { face(8); if (f.t > 0.68) { const l = hypot(p.x - f.x, p.s - f.s) || 1, m = min(l, 4.4); f.x0 = f.x; f.s0 = f.s; f.x1 = d.x + clamp(f.x + (p.x - f.x) / l * m - d.x, -d.w / 2 + 0.7, d.w / 2 - 0.7); f.s1 = d.s + clamp(f.s + (p.s - f.s) / l * m - d.s, -d.d / 2 + 0.7, d.d / 2 - 0.7); go('hop'); this.event('hop', f); } }
        else if (f.state === 'hop') { const k = clamp(f.t / 0.56); f.x = mix(f.x0, f.x1, k); f.s = mix(f.s0, f.s1, k); f.u = 1.9 * 4 * k * (1 - k); if (k >= 1) { f.u = 0; go('stuck'); this.event('snap', f); } }
        else if (f.state === 'stuck') { if (f.t > 1.7) { go('idle'); f.rest = 0.6; } }
      } else if (f.kind === 'whirl') {
        if (f.state === 'idle') { face(on ? 6 : 1.5); if (on && (f.rest -= dt) <= 0) { go('wind'); this.event('wind', f); } }
        else if (f.state === 'wind') { f.spin += dt * 22 * f.t; face(3); if (f.t > 0.82) { L(); f.left = 1; go('spin'); this.event('roll', f); } }
        else if (f.state === 'spin') { f.spin += dt * 26; f.x += f.hx * 7.4 * dt; f.s += f.hs * 7.4 * dt; const e = hold(0.75); if (e) { if (f.left-- > 0) { if (on) L(); else { if (e[0]) f.hx *= -1; if (e[1]) f.hs *= -1; } this.event('clang', f); } else { go('dizzy'); this.event('dizzy', f); } } }
        else if (f.state === 'dizzy') { f.spin += dt * 5 * max(0, 1 - f.t); if (f.t > 2.0) { go('idle'); f.rest = 0.6; } }
      } else if (f.kind === 'crumple') {
        if (f.state === 'ball') { face(3); if (on && (f.rest -= dt) <= 0) { L(); go('roll'); this.event('roll', f); } }
        else if (f.state === 'roll') { const v = f.t < 0.4 ? -0.9 : 6.2; f.x += f.hx * v * dt; f.s += f.hs * v * dt; f.spin += v / 0.5 * dt; f.yaw = atan2(f.hx, -f.hs); const e = hold(0.65); if (f.t > 0.5 && e || f.t > 1.25) { go('unfold'); this.event('snap', f); } }
        else if (f.state === 'unfold') { face(8); if (f.t > 0.5) go('stand'); }
        else if (f.state === 'stand') { face(5); if (on) { L(); f.x += f.hx * 1.9 * dt; f.s += f.hs * 1.9 * dt; f.gait = (f.gait || 0) + dt * 9; hold(0.6); } if (f.t > 2.3) go('fold'); }
        else if (f.state === 'fold') { if (f.t > 0.5) { go('ball'); f.rest = 0.35; } }
      }
      if (p.mode !== 'run') continue; const dx = p.x - f.x, ds = p.s - f.s, r = hypot(dx, ds), gap = pu - f.u, wide = { swift: 0.74, snip: 0.85, whirl: 0.95, crumple: 0.8 }[f.kind], top = { swift: 0.35, snip: 0.95, whirl: 1.3, crumple: 1.05 }[f.kind];
      const soft = f.kind === 'swift' || ['stuck', 'dizzy', 'stand', 'unfold', 'fold'].includes(f.state), sharp = f.kind === 'swift' || ['hop', 'spin', 'roll', 'stand'].includes(f.state) || f.state === 'stuck' && f.t < 0.1;
      if (p.guardT > 0 && p.owned && r < wide + 1.15 && gap > -1.9 && gap < top + 0.6) { this.beat(f, 'parry'); continue; }
      if (p.spinT > 0 && r < wide + 0.95 && gap > -1.7 && gap < top + 0.6) { if (soft) { this.beat(f); continue; } if (!(this.t - f.clangT < 0.4)) { f.clangT = this.t; this.event('clang', f); const l = r || 1; p.vx = dx / l * 4; p.vs = ds / l * 4; } }
      if (r < wide && gap > (p.form === 1 ? -0.35 : -1.3) && gap < top) {
        const falling = p.vy < -1.5 && gap > top * 0.35; if (falling && soft || p.form === 3 && soft && hypot(p.vx, p.vs) > 5) { if (falling) { p.vy = 9.2; p.ground = null; p.jumping = true; p.coyote = 0; } this.beat(f); }
        else if (sharp && !(p.form === 1 && (f.kind === 'swift' || f.state === 'hop'))) this.hurt(dx || 0.1, ds || -1);
        else if (!falling && f.kind !== 'swift' && r > 0.01) { const m = (wide - r) * min(1, dt * 14); p.x += dx / r * m; p.s += ds / r * m; }
      }
    }
  }
  // Slots, crates and ledges are solid to every shape but the right one.
  barriers(was) {
    for (const g of gates) { if (g.broken || abs(this.s - g.s) > 3 || abs(this.x - g.x) > g.w / 2 + 0.6) continue;
      if (g.kind === 'ledge') { if (this.y < g.top - 0.12 && this.y > g.top - 4.2 && was <= g.s - 0.3 && this.s > g.s - 0.45) { this.s = g.s - 0.45; this.vs = min(0, this.vs); this.nudge = g; } continue; }
      const m = g.thick / 2 + 0.42, u = this.y - g.y; if (u < -0.5 || u > g.high || abs(this.s - g.s) > m) continue; if (g.kind === 'slot' && this.form === 1 && u < 0.3) continue;
      if (g.kind === 'crate' && this.form === 3 && abs(this.vs) > 4.4) { g.broken = true; this.event('burst', g); continue; } this.s = was < g.s ? g.s - m : g.s + m; this.vs = 0; this.nudge = g; }
  }
  // Rock, paper walls and what stops the holes in them. Push him out the shortest way.
  solids(px, ps) {
    this.touch = null; const head = this.form === 1 ? 0.3 : 1.2; for (const g of [...walls, ...plugs]) {
      if (g.broken || g.pop !== undefined && this.pops[g.pop] > 0.6 || g.popIn !== undefined && this.pops[g.popIn] < 0.5) continue; const X = g.w / 2 + 0.42 - abs(this.x - g.x), S = g.d / 2 + 0.42 - abs(this.s - g.s); if (X <= 0 || S <= 0 || this.y > g.y1 - 0.1 || this.y + head < g.y0) continue;
      if (g.plug) { this.touch = g; if (g.kind === 'knot' && this.form === 1) continue; const v = g.axis === 's' ? abs(this.vs) : abs(this.vx); if (g.kind === 'crate' && this.form === 3 && v > 4.4 || g.kind === 'rock' && (this.spinT > 0 || this.form === 3 && v > 6)) { g.broken = true; this.event('burst', g); continue; } } else this.touch = this.touch || g;
      if (X < S) { this.x = g.x + (this.x < g.x ? -1 : 1) * (g.w / 2 + 0.42); this.vx = 0; } else { this.s = g.s + (this.s < g.s ? -1 : 1) * (g.d / 2 + 0.42); this.vs = 0; }
    }
    for (const g of plugs) if (g.kind === 'rock' && !g.broken && this.spinT > 0 && hypot(this.x - g.x, this.s - g.s) < 1.9 && abs(this.y - g.y) < 2) { g.broken = true; this.event('burst', g); }
  }
  mouth() { if (this.form !== 3) return null; for (const c of coils) { if (c.pop !== undefined && this.pops[c.pop] < 0.6) continue; const [x, s, y] = c.pts[0]; if (hypot(this.x - x, this.s - s) < 1.25 && abs(this.y + 0.6 - y) < 1.5) return c; } return null; }
  roll3(dt) {
    const c = this.coil, k = c.c; c.v = near(c.v, 19, dt * 16); c.m += c.v * dt; const q = coilAt(k, c.m), L = hypot(q.dx, q.ds) || 1; this.x = q.x; this.s = q.s; this.y = q.y - 0.6; this.yaw = atan2(q.dx, -q.ds); this.roll += c.v * dt / 0.46; this.vx = q.dx * c.v; this.vs = q.ds * c.v; this.vy = q.dy * c.v; this.ground = null; this.air = 0;
    if (c.m < k.len) return; this.coil = null; this.vx = q.dx / L * 8; this.vs = q.ds / L * 8; this.vy = 1; this.jumping = false; this.floated = false; this.inv = max(this.inv, 0.6); this.event('coilout', k);
  }
  gather() {
    const courier = !this.boss && !this.crane?.visual ? this.crane : null;
    const seal = !this.boss && this.stamp && this.t - this.stamp.at < STEP * 1.1 ? this.stamp : null;
    for (const q of drops) if (!this.caught.has(q) && !(q.pop !== undefined && this.pops[q.pop] < OPEN)) { const c = place(q); if (abs(c[1] - this.s) < 2 && (this.x - c[0]) ** 2 + (this.s - c[1]) ** 2 + (this.y + 0.6 - c[2]) ** 2 < 1.6 ||
      courier && abs(courier.s - c[1]) < 1.45 && (courier.x - c[0]) ** 2 + (courier.s - c[1]) ** 2 + (courier.y - c[2]) ** 2 < 2.1 &&
        this.paperPath(courier.x, courier.s, courier.y, c[0], c[1], c[2]) ||
      seal && abs(seal.y + 0.6 - c[2]) < 1.5 && hypot(seal.x - c[0], seal.s - c[1]) < seal.r && this.paperPath(seal.x, seal.s, seal.y + 0.6, c[0], c[1], c[2])) { this.caught.add(q); this.event('drop', c); } }
    for (const q of cores) if (!this.found.has(q) && (this.x - q.x) ** 2 + (this.s - q.s) ** 2 + (this.y + 0.6 - q.y) ** 2 < 2.2) { this.found.add(q); this.event('core', q); this.finish('core' + cores.indexOf(q)); }
    for (const q of strays) if (!this.saved.has(q) && (this.x - q.x) ** 2 + (this.s - q.s) ** 2 + (this.y + 0.7 - q.y) ** 2 < 2.4) { this.saved.add(q); this.event('stray', q); this.finish('stray' + q.i); this.say(q.name + ' found. ' + this.saved.size + ' of ' + strays.length + ' cranelets', 2.6); }
    const r = rooms.find(r => abs(this.x - r.x) < r.w / 2 && abs(this.s - r.s) < r.d / 2 && this.y > r.y0 - 0.5 && this.y < r.y1) || null; if (r !== this.room) { this.room = r; if (r && !this.seen.has(r)) { this.seen.add(r); this.event('enter', r); } }
    const a = areas.find(a => !this.seen.has(a) && hypot(this.x - a.x, this.s - a.s) < a.r && this.ground?.area === a.id); if (a) { this.seen.add(a); this.event('enter', a); }
  }
  finishGift() { this.presses[first.id].want = this.presses[first.id].v = 1; this.x = altar.x; this.s = altar.s; this.y = altar.y; this.yaw = PI; this.form = 0; this.ground = altar; this.safe = this.checkpoint = altar; this.vx = this.vs = this.vy = this.foldT = 0; this.enter('run'); this.inv = 0.6; this.event('worn'); this.finish('power'); }
  step(dt, input) {
    this.t += dt; this.modeAge += dt; this.noticeT = max(0, this.noticeT - dt); this.move(); for (const u of this.presses) u.v = near(u.v, u.want, dt * 1.9); popups.forEach((q, i) => this.pops[i] = near(this.pops[i], this.popWant[i], dt * (q.kind === 'lighthouse' ? 0.5 : 0.9)));
    const up = !!this.wind?.up || this.guardT > 0; this.shield = near(this.shield, up ? 1 : 0, dt * (up ? 7 : 6)); this.foldT = max(0, this.foldT - dt / 0.46);
    if (this.mode === 'lost') { for (const f of this.foes) f.t += dt; if (this.modeAge > (this.full ? 0.95 : 0.6)) { this.spawn(this.full); this.event('return', this.full); } return; }
    if (this.mode === 'pour') { if (this.modeAge > POUR) this.poured(); return; }
    if (this.mode === 'gift') { // Up into the falling blades, the cuffs lock, then both fists come down.
      const t = this.modeAge, d = altar, g = smooth(t / 0.9), rise = smooth((t - 1.0) / 1.6), dive = clamp((t - 4.3) / 0.5); this.x = mix(this.g0.x, d.x, g); this.s = mix(this.g0.s, d.s, g); this.y = d.y + (2.3 + 0.35 * smooth((t - 3.9) / 0.4)) * rise * (1 - dive * dive) + 0.05 * sin(t * 3) * rise * (1 - dive); this.yaw = this.g0.yaw + ang(PI, this.g0.yaw) * g + TAU * smooth((t - 3.94) / 1.22); this.vy = 0; this.ground = t < 1 || t >= 4.8 ? d : null; this.air = max(0, t - 1); this.foldT = t > 4.75 ? max(0, 1 - (t - 4.75) / 0.6) : 0;
      for (const [k, at] of [['stir', 0.9], ['lift', 1.0], ['bloom', 2.6], ['clasp', 3.3], ['born', 3.6], ['slam', 4.8]]) if (t >= at && t - dt < at) { this.event(k); if (k === 'slam') { this.presses[first.id].want = 1; this.event('panel', first); } } if (t >= GIFT) this.finishGift(); return; }
    if (this.won) { if (!this.reunited && this.modeAge > 1.6 && this.saved.size === strays.length) { this.reunited = true; this.event('reunion'); } this.yaw += ang(0, this.yaw) * min(1, dt * 4); this.vx = this.vs = this.vy = 0; this.ground = court; this.y = court.y; return; }
    this.runTime += dt; for (const k of ['cool', 'stun', 'jumpQ', 'coyote', 'inv', 'spinT', 'spinC', 'liftT', 'guardT']) this[k] = max(0, this[k] - dt);
    this.paperStep(dt);
    if (this.mode === 'ride') { this.rideStep(); return; }
    if (this.coil) { this.roll3(dt); this.gather(); return; } { const c = this.mouth(); if (c) { this.coil = { c, m: 0, v: 9 }; this.event('coil', c); this.rolled.add(c.id); this.feats(); return; } if (this.ground?.kind === 'coil' && this.mode === 'run') { const c = this.ground.coil; let b = 0, bd = 1e9; for (let i = 0; i < c.line.length; i++) { const q = c.line[i], e = hypot(q[0] - this.x, q[1] - this.s, (q[2] - this.y) * 0.6); if (e < bd) { bd = e; b = i; } } if (this.form !== 3) { this.form = 3; this.event('morph', 3); } this.jumping = this.floated = false; this.coil = { c, m: min(c.at[b], c.len - 0.5), v: 9 }; this.event('coil', c); return; } }
    if (this.form === 4 && (this.floatT -= dt) <= 0) { this.form = 0; this.floatT = 0; this.event('morph', 0); }
    if (this.ground) { this.coyote = 0.11; if (this.ground.mv) this.x += this.ground.vx, this.s += this.ground.vs; }
    const held = !!this.wind?.up;
    if (this.jumpQ && this.coyote && !this.stun && !held && !this.pinned) { if (this.form === 1) this.shape(1); this.vy = [9.65, 9.65, 13, 8.4, 9.65][this.form]; this.ground = null; this.coyote = this.jumpQ = this.air = 0; this.jumping = true; this.event('jump'); }
    const mag = hypot(input.x, input.s), sp = [7, 6.2, 5.7, 9, 6][this.form] / max(1, mag) * (this.guardT > 0 && this.ground ? 0.5 : 1), acc = (this.stun ? 0 : this.ground ? this.form === 3 ? 30 : 71 : 35) * dt; let mx = input.x * sp, ms = input.s * sp;
    if (this.liftT > 0) { ms = this.launchV + input.s * 0.4; mx = this.liftX + input.x * 0.8; } else if (held) { const h = this.target; mx = clamp((h.x - this.x) * 8, -5, 5); ms = clamp((h.s - this.s) * 8, -5, 5); } else if (this.ground && ms > 0) { const h = panels.find(q => q.pad === this.ground && this.presses[q.id].v < 0.88); if (h && this.s < h.s && abs(this.x - h.x) < 3.4) ms = min(ms, max(0, (h.s - 0.6 - this.s) * 7)); else if (this.ground.kind === 'fan' && this.owned && !this.ground.area) ms = min(ms, max(0, (this.ground.s + 1.2 - this.s) * 7)); }
    if (this.glide) {
      const g = this.glide, speed = (g.burst ? 11.7 : 9.1) / max(1, mag);
      mx = input.x * speed; ms = input.s * speed;
      const bank = (this.vs * mx - this.vx * ms) * 0.026;
      g.bank += (clamp(bank, -0.82, 0.82) - g.bank) * (-Math.expm1(-dt * 9));
    } else if (this.dive) { mx *= 0.25; ms *= 0.25; }
    this.vx = near(this.vx, mx, acc); this.vs = near(this.vs, ms, acc); const speed = hypot(this.vx, this.vs);
    if ((speed > 0.15 || held) && !this.stun) { this.yaw += ang(held ? PI : atan2(this.vx, -this.vs), this.yaw) * -Math.expm1(-dt * 20); this.roll += dt * speed / 0.46; if (this.ground) this.phase += speed * dt * TAU / (1.12 + 1.55 * min(1, speed / 7)); }
    const from = this.s, fromX = this.x; this.x += this.vx * dt; this.s += this.vs * dt; if (this.boss) { this.x = clamp(this.x, -6.95, 6.95); this.s = clamp(this.s, END - 5.95, END + 2.2); }
    this.nudge = null; this.barriers(from); this.solids(fromX, from); this.flanks(fromX, from); if (!this.owned) this.s = min(this.s, first.s - 0.5);
    if (!this.unlocked && this.s > lock.s - 0.75 && from < lock.s + 1 && abs(this.x - lock.x) < 24 && this.y > lock.y - 7) { this.s = lock.s - 0.75; this.vs = min(0, this.vs); if (this.t - (this.knockT ?? -9) > 2) { this.knockT = this.t; this.event('locked'); } }
    for (const h of panels) if (h.kind === 'lower' && this.presses[h.id].v < 0.8 && abs(this.x - h.x) < 9 && this.y > h.y - 1.5 && this.y < h.y + h.len && from < h.s && this.s > h.s - 0.45) { this.s = h.s - 0.45; this.vs = min(0, this.vs); }
    const was = this.ground, prev = this.y; this.updraft = null; for (const w of winds) if ((this.x - w.x) ** 2 + (this.s - w.s) ** 2 < w.r * w.r && this.y > w.y0 && this.y < w.y1 + 1) this.updraft = w;
    if (this.updraft && !this.dive) { const w = this.updraft; this.vy = near(this.vy, clamp((w.y1 - this.y) * 3.2, -3, 8.5), 62 * dt); this.jumping = false; this.vx += (w.x - this.x) * 1.4 * dt; } else { this.vy -= 26 * dt; if (this.form === 4) this.vy = max(this.vy, -1.5);
      if (this.glide) this.vy = max(this.vy, this.glide.burst ? -1.65 : -2);
    } this.y += this.vy * dt; if (this.room && this.vy > 0 && this.y + 1.25 > this.room.y1) { this.y = this.room.y1 - 1.25; this.vy = 0; }
    const d = this.surface(this.x, this.s, 0.2), rides = was && d && (abs(d.y - prev) < 0.24 || d.ref === was);
    if (d && (rides && this.vy <= 0 || this.vy <= 0 && prev >= d.y - LIP && this.y <= d.y + 0.0001)) this.arrive(d.ref, d.y, -this.vy); else { this.ground = null; this.air += dt; }
    if (!this.owned && this.ground === altar && hypot(this.x - altar.x, this.s - altar.s) < 2) { this.owned = true; this.checkpoint = this.safe = altar; this.hp = 3; this.g0 = { x: this.x, s: this.s, yaw: this.yaw }; this.vx = this.vs = this.jumpQ = this.form = 0; this.enter('gift'); this.event('gift'); return; }
    this.gather();
    // Only the open air under everything costs him: below the lowest page around, or below his last footing when there is none.
    let low = 1e9; for (const q of decks) if ((q.pop === undefined || this.pops[q.pop] > OPEN) && hypot(q.s - this.s, q.x - this.x) < 13 + max(q.w, q.d) / 2) low = min(low, q.y); if (this.y < low - 3) for (const c of coils) if (this.x > c.box[0] - 8 && this.x < c.box[1] + 8 && this.s > c.box[2] - 8 && this.s < c.box[3] + 8) for (let i = 0; i < c.line.length; i += 4) { const q = c.line[i]; if (hypot(q[0] - this.x, q[1] - this.s) < 9) low = min(low, q[2]); } if (low > 1e8) low = min(this.safe.y, this.liftT > 0 ? this.safe.y : 1e8); if (this.y < low - 3.6) { this.slip('fall'); return; }
    this.creatures(dt); if (this.mode === 'run') this.touchMarks(); if (this.mode === 'run' && this.boss) this.gust(dt);
  }
  objective() {
    if (this.won || this.mode === 'gift') return ''; const g = this.ground;
    if (this.boss && this.atk) return { wing: 'Melt under her wing', wave: 'Jump the crease', darts: 'Keep moving' }[this.atk.kind]; if (this.boss && this.rest > 0 && this.moves?.length) return 'Watch her wings';
    if (this.boss) { if (this.mode === 'ride') return this.latched ? '' : 'Fold now to catch the ribbon'; const w = this.wind; if (w?.charge) return 'Fold to spring up'; if (w && !w.spent && !w.up) return 'Fold before her gust'; if (w) return 'Hold on'; return 'Stand in the ring by the ' + this.target.label + ' post'; }
    if (this.coil) return '';
    if (this.dive) return '';
    if (this.glide) {
      if (this.glide.diveQ > 0) return 'Steer over a page to dive';
      if (this.glide.charged) return this.stampPage() ? 'Strike to stamp the page!' : 'Charged! Glide over the next page';
      return 'Steer through gold loops. Strike to dive';
    }
    if (this.crane) return this.crane.target.kind === 'popup' ? 'Your crane can open the tab' : '';
    if (this.owned && this.guardT > 0 && this.ground) return 'Strike now to send a paper crane';
    if (this.owned && !g && !this.sailed && this.air > 0.08 && !this.liftT) return 'Fold in the air to glide';
    const pg = plugs.find(q => !q.broken && hypot(q.x - this.x, q.s - this.s) < 4.6 && abs(q.y - this.y) < 2), pq = this.owned && g && popSeam(this), cm = coils.find(c => hypot(c.pts[0][0] - this.x, c.pts[0][1] - this.s) < 4 && abs(c.pts[0][2] - this.y) < 2.4 && !(c.pop !== undefined && this.pops[c.pop] < 0.6)); if (pg) return { knot: 'Melt through the slit', crate: 'Roll through the crates as a ball', rock: 'Strike the cracked rock' }[pg.kind]; if (pq) return 'Fold the blank page open'; if (cm) return 'Roll into the coil as a ball';
    const k = gates.find(q => abs(q.x - this.x) < q.w && !q.broken && q.s > this.s - 0.4 && q.s < this.s + 7.5 && abs(q.y - this.y) < 2.2); if (k) return { slot: 'Melt through the low gap', ledge: 'Turn into a spring and jump', crate: 'Roll through the crates as a ball' }[k.kind];
    if (this.owned) { if (g && seam(this)) return 'Fold at the mint seam'; if (g?.lantern && !this.lights.has(2)) return 'Light the brass pin on this roof';
      if (g?.kind === 'fan') return 'Fold to launch';
      if (g === decks[24] && this.s > g.s - 1.6) return 'Jump and Fold through the gold loop';
      if (g === decks[28]) return 'Glide left for the hidden core';
      if (g && this.craneAim()) return 'Fold then Strike to send a crane';
      return !this.unlocked ? 'Light the brass pins: ' + this.lights.size + ' of 3' : 'The court is open. Climb to Pleat'; }
    if (g?.area) return areas.find(a => a.id === g.area).name;
    if (this.s < 5) return 'Jump across the sheets'; const n = decks.find(d => d.kind === 'trampoline' && d.s > this.s - 1 && d.s < this.s + 9), w = winds.find(w => !w.area && w.s > this.s && w.s < this.s + 11), b = this.foes.find(f => f.kind === 'swift' && !f.dead && f.s > this.s - 1 && f.s < this.s + 8); return n ? 'Bounce on the red sheet' : w ? 'Jump into the rising air' : b ? 'Melt under the paper bird' : altar.s - this.s < 14 ? 'The bridge is folded shut. Reach for the fans' : 'Follow the silver drops';
  }
}
export function place(q) { if (q.d) return [q.d.x + q.dx, q.d.s + q.ds, q.d.y + q.u]; const [a, b, k] = q.at; return [mix(a.x, b.x, k), mix(a.s, b.s, k), mix(a.y, b.y, k) + q.u]; }
Fold.decks = decks; Fold.panels = panels; Fold.parts = { decks, panels, drops, cores, foes, winds, gates, posts, altar, court, END, seam, atPost, inside, panelPose, spine, walls, plugs, rooms, popups, coils, coilAt, strays, areas, lifts: winds.filter(w => w.area), popSeam, isles, marks, anvils, links, exits, lock, road, tops, OPEN, reachable };
export const lifts = Fold.parts.lifts;
