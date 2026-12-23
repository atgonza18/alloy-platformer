// Sunspool Canyon: where everything stands. x sideways, s forward (world z = -s), y up. Plain data, no imports, no graphics.
// How to read it:
//  deck   standable top at y. Its rock goes from y down to y - h and is SOLID there (sides stop him, underside is a ceiling). Rect (w, d) or round (r).
//         mv [ax, as, T, q]: swings about x0, s0. blade {i, n, R}: rides on `wheel` (bladeAt). state 0 before the drain only, 1 after it only. pop, needs: there only once that lever ('pop0'..) or sail ('sail1'..) is done.
//  wall   solid box y0..y1, yaw turns it from +x towards +s (= rotation.y in the picture). state as above.
//  room   air inside x, s, w, d, y0..y1. The sand never counts in there (hollow and undersand lie under it).
//  lift   dust devil from the sand to y1, in both states; y0 is under the low sand on purpose, it starts at the sand.
//  pin    its eye is 0.35 over the rock (low enough to walk on to the wire); the six in the court stand 1 m high.
//  line   a -> b hangs sag below straight in the middle: lineAt(l, u).
const { sin, cos, min, max, abs, hypot, PI, tan } = Math, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t, soft = t => (t = max(0, min(1, t)), t * t * (3 - 2 * t));
export const END = 372, WIDE = 95, HIGH = -6, LOW = -22;
export const decks = [], walls = [], rooms = [], sinks = [], hooks = [], lines = [], pins = [], pulls = [], lifts = [], gates = [], plugs = [], sails = [], areas = [], marks = [], anvils = [], links = [], exits = [], strays = [], cores = [], drops = [], foes = [], popups = [], gusts = [], isles = [];
// Places where the sand lies flat: the beach, the porch of the Hollow, the court street.
const CALM = [[0, 78, 11], [0, 172, 10], [0, 236, 46], [30, 200, 17]];
export const dune = (x, s, k = 0) => { let a = 1; for (const [cx, cs, r] of CALM) a = min(a, 0.22 + 0.78 * soft((hypot(x - cx, s - cs) - r * 0.6) / (r * 0.7))); return mix(HIGH, LOW, k) + a * (1.15 * sin(x * 0.055 + 0.6 * sin(s * 0.021)) * cos(s * 0.043) + 0.6 * sin(s * 0.13 + x * 0.03)) + 9 * soft((abs(x) - 82) / 16) + 8 * soft((s - 356) / 14) + 7 * soft((-8 - s) / 12); };
export const inState = (o, drained) => o.state === undefined || o.state === (drained ? 1 : 0);
export const wheel = { x: 0, s: 351, y: 28, r: 20, turn: 0.16, n: 8, R: 17, blade: { s: 347, w: 6, d: 5 } };
export const bladeAt = (b, t, out = {}) => { const a = b.i / b.n * TAU + t * wheel.turn; out.x = wheel.x + b.R * sin(a); out.y = wheel.y - b.R * cos(a); out.s = wheel.blade.s; out.a = a; return out; };
export const lineAt = (l, u, out = {}) => { out.x = mix(l.a[0], l.b[0], u); out.s = mix(l.a[1], l.b[1], u); out.y = mix(l.a[2], l.b[2], u) - 4 * l.sag * u * (1 - u); return out; };

// ---------------------------------------------------------------- the little helpers
let area = 'road'; const DEEP = 34, byId = {};
const deck = (id, x, s, y, o = {}) => { const d = { i: decks.length, id, x, s, y, kind: 'mesa', area, h: y + DEEP, ...o, x0: x, s0: s, y0: y }; decks.push(d); byId[id] = d; return d; }, D = id => byId[id];
const step = (id, x, s, y, o) => deck(id, x, s, y, { kind: 'step', ...o }), wall = (x, s, w, d, y0, y1, o = {}) => { const q = { i: walls.length, x, s, w, d, y0, y1, area, ...o }; walls.push(q); return q; };
const hook = (id, x, s, y, o = {}) => hooks.push({ id, x, s, y, area, ...o }), line = (id, name, a, b, sag, o = {}) => lines.push({ id, name, a, b, sag, area, ...o }), pin = (group, id, x, s, y, o = {}) => pins.push({ id, group, x, s, y, area, ...o });
const lift = (x, s, y1, r = 2.4, o = {}) => lifts.push({ id: lifts.length, x, s, r, y0: LOW - 3, y1, area, ...o }), pull = (id, kind, x, s, y, does, o = {}) => { const q = { id, kind, x, s, y, does, area, ...o }; pulls.push(q); return q; };
const drop = (x, s, y, o) => drops.push({ x, s, y, ...o }), row = (n, x0, s0, y0, x1, s1, y1 = y0, o) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; drop(mix(x0, x1, t), mix(s0, s1, t), mix(y0, y1, t) + 0.8, o); } };
const arc = (n, x0, s0, y0, x1, s1, y1, top) => { for (let i = 1; i <= n; i++) { const t = i / (n + 1); drop(mix(x0, x1, t), mix(s0, s1, t), mix(y0, y1, t) + 0.8 + 4 * top * t * (1 - t)); } }, ring = (n, x, s, y, r, o) => { for (let i = 0; i < n; i++) drop(x + r * cos(i / n * TAU), s + r * sin(i / n * TAU), y + 0.8, o); };
const sandy = (n, x0, s0, x1, s1, o = {}) => { for (let i = 0; i < n; i++) { const t = i / max(1, n - 1), x = mix(x0, x1, t), s = mix(s0, s1, t); drop(x, s, dune(x, s, o.state || 0) + 0.8, { sand: true, u: 0.8, ...o }); } }, along = (l, n) => { l = lines.find(q => q.id === l); for (let i = 1; i <= n; i++) { const q = lineAt(l, i / (n + 1)); drop(q.x, q.s, q.y - 0.9); } };
// A foe lives on deck d at dx, ds from its middle; x, s, y say the same thing in world numbers. Diggers with sand: true live in the open sand and roam that far from x, s.
const foe = (kind, id, dx = 0, ds = 0, o = {}) => { const d = D(id); foes.push({ kind, d, dx, ds, dx0: dx, x: d.x + dx, s: d.s + ds, y: d.y, area, ...o }); }, digger = (id, x, s, roam = 10, o = {}) => { const d = D(id); foes.push({ kind: 'digger', d, dx: x - d.x, dx0: x - d.x, ds: s - d.s, x, s, y: dune(x, s), sand: true, roam, area, ...o }); };
const stray = (name, x, s, y, hint, o = {}) => strays.push({ i: strays.length, name, hint, x, s, y: y + 1, area, ...o }), core = (x, s, y, name, hint) => cores.push({ x, s, y: y + 1.05, area, name, hint });
const plug = (kind, x, s, w, d, y, high, axis) => { const q = { id: plugs.length, plug: true, kind, x, s, w, d, y, y0: y, y1: y + high, high, axis, thick: axis === 's' ? d : w, clear: 0.62, broken: false, area }; plugs.push(q); return q; };
// Four walls with openings {side w e s n, at, w, high, plug} and, if he may stand on it, a roof.
function house(id, name, x, s, y, w, d, high, kind, open = [], o = {}) {
  const T = 0.8, r = { id, name, x, s, w, d, y0: y, y1: y + high, closed: true, kind, area }; rooms.push(r);
  for (const side of ['w', 'e', 's', 'n']) { const ns = side === 's' || side === 'n', L = ns ? w : d, c = ns ? x : s, at = side === 'w' ? x - w / 2 : side === 'e' ? x + w / 2 : side === 's' ? s - d / 2 : s + d / 2, y0 = o.y0 ?? y, box = (a, b, lo, hi, q) => b - a > 0.05 && hi - lo > 0.05 && wall(ns ? (a + b) / 2 : at, ns ? at : (a + b) / 2, ns ? b - a : T, ns ? T : b - a, lo, hi, { room: id, side, ...o.wall, ...q });
    let from = c - L / 2 - T / 2; const end = c + L / 2 + T / 2; for (const q of open.filter(q => q.side === side)) { const m = c + (q.at || 0), k = (q.w || 4) / 2, H = q.high || 4; box(from, m - k, y0, y + high); from = m + k; if (y0 < y) box(m - k, m + k, y0, y); box(m - k, m + k, y + H, y + high); if (q.plug) plug(q.plug, ns ? m : at, ns ? at : m, ns ? 2 * k : T, ns ? T : 2 * k, y, H, ns ? 's' : 'x'); if (q.fill !== undefined) box(m - k, m + k, y, y + H, { state: q.fill }); } box(from, end, y0, y + high); }
  if (o.roof) deck(o.roof, x, s, y + high + 0.6, { w: w + T, d: d + T, h: 0.6, kind: 'roof', room: id, ...o.top }); return r; }

// ================================================================ 1. The Rim Road. Jump, melt, spring, ball, sand: everything he had before the reel.
deck('start', 0, 4, 0, { w: 22, d: 20, cp: 1 }); row(3, 0, 8, 0, 0, 13); arc(2, 0, 14, 0, -2, 17, 0.6, 1);
deck('rim1', -3, 22.5, 0.6, { w: 14, d: 11 }); row(2, -2, 21, 0.6, 0, 26); arc(2, 0, 28, 0.6, 3, 30.7, 1.2, 1);
deck('rim2', 3, 38, 1.2, { w: 12, d: 14.6, cp: 1 }); gates.push({ kind: 'slot', d: D('rim2'), x: 3, s: 39.8, y: 1.2, w: 12, thick: 1.8, high: 4.6, clear: 0.62, area }); drop(3, 39.8, 1.5); drop(3, 43, 2);
deck('rim3', 1, 51.6, 4, { w: 13, d: 10.6, cp: 1, ledge: true }); gates.push({ kind: 'ledge', d: D('rim3'), x: 1, s: 46.3, y: 1.2, top: 4, h: 2.8, w: 13, area }); drop(2, 46, 5.2); foe('thimble', 'rim3', 0, 1); arc(2, -1, 57, 4, -4, 59.6, 2.6, 1);
deck('rim4', -5, 65.6, 2.6, { w: 13, d: 12, cp: 1 }); gates.push({ kind: 'crate', d: D('rim4'), x: -5, s: 67.4, y: 2.6, w: 13, thick: 1.8, high: 4.6, broken: false, area }); drop(-5, 70.4, 3.4);
sandy(6, -4, 74.5, 8, 79.5); lift(9.6, 80, 6.4); step('up1', -13.6, 77.4, -3.2, { r: 3.8 }); step('up2', -10.7, 85, -0.3, { r: 3.4 }); digger('up1', 18, 72, 7); drop(9.6, 80, 0); drop(9.6, 80, 3);
export const altar = deck('reel', 0, 92, 3, { r: 9, kind: 'gift', cp: 1 });
// a shelf for looking left, a lifted corner for coming back
step('shelf', -9, 37, 2.4, { w: 6, d: 6.6 }); core(-10, 38, 2.4, 'Shelf by the squeeze', 'A little shelf left of the stone he has to pour under'); step('perch', 19, 24, 9.6, { r: 4.6 }); hook('h-perch', 14.4, 16, 14); hook('h-perch2', 12.6, 26.6, 14.4); lift(14.2, 14.4, 4); lift(11.4, 58, 7); lift(-14, 12, 4);
{ const q = { id: 0, area, x: 7, s: -2, y: 0, how: 'lever', hint: 'A lever behind where he started', decks: [] }; popups.push(q); pull('lv-start', 'lever', 8, -3, 0.9, 'pop0'); [[14.6, 6, 2.6], [18.6, 11.6, 5.2], [21.6, 17.6, 7.6]].forEach(([x, s, y], i) => q.decks.push(step('peg' + i, x, s, y, { r: 2.2, kind: 'plate', h: 0.6, pop: 0, needs: 'pop0' }))); }
row(3, 19, 22, 9.6, 19, 26); step('rimrock', -20, 58, 1.4, { r: 5 }); step('rimrock2', 24, 46, 3, { r: 6 }); hook('h-rock', 15.4, 51, 13); row(2, 24, 44, 3, 24, 48);
// Over the gap: the first two swings of his life
hook('h1', 0, 110, 13.5); hook('h2', 0, 126, 14.5); arc(3, 0, 102, 3, 0, 117, 6, -0.6); arc(3, 0, 118, 6, 0, 134, 5, 0.6); sandy(4, 0, 106, 0, 128); lift(-7, 132.6, 7.2);

// ================================================================ 2. The Crossroads, and The Hollow inside it
area = 'cross';
deck('cross', 0, 150, 4, { r: 15, h: 1.6, cp: 1 }); ring(6, 0, 150, 4, 9);
{ const n = 10, R = 12, L = 2 * 14.5 * tan(PI / n); for (let i = 0; i < n; i++) { const a = PI / 2 + i / n * TAU; wall(R * cos(a), 150 + R * sin(a), L, 5, -DEEP, i ? 2.4 : -5, { yaw: a - PI / 2, room: 'hollow', area: 'hollow' }); } }
// the broken arch over it: two stumps with a hook in the gap
deck('archw', -19, 157, 25, { w: 24, d: 7, h: 4, kind: 'arch' }); deck('arche', 18.5, 157, 23.4, { w: 23, d: 7, h: 4, kind: 'arch' }); wall(-27.5, 157, 7, 7, -DEEP, 21); wall(26.5, 157, 7, 7, -DEEP, 19.4);
hook('h-hub1', -5, 151, 16); hook('h-hub2', -4, 157, 27.5); hook('h-hub3', 3.6, 157, 26.5); core(26.6, 157, 23.4, 'The broken half', 'On the east half of the great arch'); row(3, -10, 157, 25, -26, 157); row(2, 12, 157, 23.4, 20, 157); drop(0, 157, 26); foe('needler', 'archw', -4, 0);
pin('a', 'p-a1', 8, 160.4, 4.35); pin('a', 'p-a2', 17, 176.4, 5.75); step('cross2', 18.4, 180, 5.4, { r: 5.4 }); row(4, 9.4, 163, 4.6, 16, 174.4, 5.4); step('cross3', -19, 178, 1.6, { r: 5 }); hook('h-hub4', -8, 171, 13); row(2, -19, 176, 1.6, -19, 180);
line('l-falls', 'The Western Wire', [-11, 146, 9.4], [-51.5, 148, 6.4], 1.6); line('l-yard', 'The Yard Wire', [11, 146, 9.4], [48, 141, 4.4], 1.6); line('l-needles', 'The Garden Wire', [-9, 160, 10], [-53, 231, 7.6], 2.4); along('l-falls', 4); along('l-yard', 4); along('l-needles', 5);
foe('bobbin', 'cross', 5, 5); lift(17.6, 142, 7); lift(-17.8, 146, 7); lift(7.8, 171, 8);
area = 'hollow'; deck('hollow', 0, 150, -5, { r: 9.6, h: 29, cp: 1, room: 'hollow' }); deck('porch', 0, 164.2, -5, { w: 8, d: 10, h: 29, kind: 'step', room: 'hollow' }); rooms.push({ id: 'hollow', name: 'The Hollow', x: 0, s: 150, w: 19, d: 19, y0: -5, y1: 2.4, closed: true, kind: 'cave', area });
stray('Nub', -5, 146, -5, 'Somebody hums inside the hill at the crossroads'); foe('thimble', 'hollow', 3, -2); sandy(4, 0, 184, 0, 171); row(3, 0, 165, -5, 0, 158); ring(5, 0, 150, -5, 4.5);

// ================================================================ 3. The Sandfall Gallery: caves behind falling sand, terraces over them
area = 'falls';
deck('falls', -60, 150, 4, { w: 26, d: 34, cp: 1 }); row(4, -54, 148, 4, -66, 147); foe('bobbin', 'falls', 0, -8); foe('thimble', 'falls', 2, 10);
deck('cave1', -81, 146, 4, { w: 16, d: 17.6, room: 'veil' }); deck('cave2', -81, 163, 4, { w: 16, d: 16.4, room: 'drip' });
house('veil', 'Behind the Veil', -81, 146, 4, 14, 17, 7.4, 'cave', [{ side: 'e', w: 5.4, high: 5 }]); house('drip', 'The Dry Spring', -81, 163, 4, 14, 15.6, 7.4, 'cave', [{ side: 's', at: -3, w: 3, high: 2.9, plug: 'knot' }]);
walls.splice(walls.findIndex(w => w.room === 'veil' && w.side === 'n'), 1); stray('Pip', -78, 167, 4, 'Behind the falling sand, behind the wall with the slit'); row(4, -76, 146, 4, -84, 150); foe('needler', 'cave1', -4, -4);
deck('terrace', -81, 154.6, 12, { w: 15.4, d: 34, h: 0.6, cp: 1 }); row(4, -80, 168, 12, -80, 144); foe('needler', 'terrace', 0, 6);
deck('falls2', -63, 176, 6.8, { w: 19, d: 16 }); step('falls3', -79, 177.8, 9.5, { w: 9, d: 9 }); row(3, -58, 170, 6.8, -68, 178); drop(-79, 177.8, 10.4);
deck('gallery', -80, 124, 17, { w: 18, d: 18, cp: 1 }); hook('h-f1', -80, 135.4, 23.6); hook('h-f2', -68, 134, 16); hook('h-f3', -58, 126, 13); arc(3, -80, 138, 12, -80, 132, 17, 4);
sails.push({ n: 1, x: -83, s: 121, y: 17, yaw: 1.2, area }); line('back1', 'The Way Back West', [-73, 118, 20.4], [-11, 143, 6.6], 3.5, { needs: 'sail1' }); along('back1', 4);
{ const q = { id: 1, area, x: -87, s: 128, y: 17, how: 'lever', hint: 'A lever beside the first sail', decks: [] }; popups.push(q); pull('lv-falls', 'lever', -86, 130, 17.9, 'pop1'); [[-68, 114, 18.4], [-61, 110, 20]].forEach(([x, s, y], i) => q.decks.push(step('spout' + i, x, s, y, { w: 4.4, d: 4.4, kind: 'plate', h: 0.6, pop: 1, needs: 'pop1' }))); }
step('nest', -53, 107, 21.6, { r: 4.4 }); core(-53, 107, 21.6, 'The swallow rock', 'A rock with no way up, south of the falling sand'); step('fallsrock', -44, 122, 1, { r: 5.4 }); drop(-44, 122, 1.8);
lift(-43.6, 143, 7); lift(-49.6, 178, 9.4); lift(-67, 128, 8); lift(-80, 135.2, 13.4, 1.8); digger('fallsrock', -36, 132, 11);

// ================================================================ 4. The Spool Yard: climb the drums to the crane, or fight for the floor
area = 'yard';
deck('yard', 62, 138, 2, { w: 38, d: 40, cp: 1 }); row(4, 46, 140, 2, 56, 141); foe('bobbin', 'yard', -8, 9); foe('ratchet', 'yard', 2, 4);
step('drum1', 50, 124.4, 4.7, { r: 4.2, kind: 'spool', h: 2.7 }); step('drum2', 59.6, 122.6, 7.4, { r: 4.2, kind: 'spool', h: 5.4 }); step('drum3', 69.2, 123.4, 10.1, { r: 4.2, kind: 'spool', h: 8.1 }); step('gantry', 76, 133.6, 12.8, { w: 10, d: 10, kind: 'plate', h: 1.2 }); step('crane', 73.6, 148, 15.5, { w: 14, d: 12.6, kind: 'plate', h: 1.4, cp: 1 });
wall(79.6, 137.4, 1.8, 1.8, 2, 11.6); wall(79.4, 152.8, 1.8, 1.8, 2, 14.1); wall(68, 153, 1.4, 1.4, 2, 14.1); drop(50, 124.4, 5.5); drop(59.6, 122.6, 8.2); drop(69.2, 123.4, 10.9); drop(75, 133, 13.6); foe('thimble', 'gantry', 0, 0);
sails.push({ n: 2, x: 77, s: 151, y: 15.5, yaw: -1.2, area }); line('back2', 'The Way Back East', [67.6, 144, 18.8], [12, 148, 6.8], 3.5, { needs: 'sail2' }); along('back2', 4);
step('jib', 59.4, 157.4, 17.6, { w: 5, d: 5, kind: 'plate', h: 0.8 }); hook('h-y1', 62.6, 155, 24.4); core(59.4, 157.4, 17.6, 'End of the crane', 'Where the crane arm stops and the drop begins'); hook('h-y2', 60, 131, 13); hook('h-y3', 62.6, 137.6, 18); pin('c', 'p-c1', 68, 151, 15.85); pin('c', 'p-c2', 61, 157, 17.95);
pull('crate1', 'crate', 53, 150, 3, 'crate'); pull('crate2', 'crate', 47, 134, 3, 'crate'); pull('crate3', 'crate', 57, 175.6, 6, 'crate');
// two spools roll to and fro over the gap; the spoolhouse is on the far side
step('roll1', 60, 164.5, 2.8, { w: 6, d: 7, kind: 'spool', h: 5, mv: [5, 0, 7, 0] }); step('roll2', 71, 164.5, 2.8, { w: 5, d: 6, kind: 'spool', h: 5, mv: [0, 1.2, 5, 1] }); deck('yard2', 66, 184.6, 5, { w: 24, d: 27, cp: 1 }); house('spoolhouse', 'The Spoolhouse', 67, 188, 5, 15, 15, 7.4, 'wood', [{ side: 's', w: 3.6, high: 2.9, plug: 'crate' }], { roof: 'spoolroof' });
stray('Purl', 70, 191, 5, 'Something small rolls about behind the crates at the spoolhouse'); foe('bobbin', 'yard2', -3, -10); row(3, 60, 173.6, 5, 70, 173.6); hook('h-y4', 57.4, 180, 17); row(2, 64, 188, 13, 70, 188);
deck('yard3', 75, 207.6, 7.5, { w: 15, d: 14 }); drop(74, 200, 7.4); drop(75, 206, 8.3); foe('needler', 'yard3', 2, 1); deck('bridge', 67, 225, 12.6, { w: 28, d: 7, h: 3.4, kind: 'arch', cp: 1 }); wall(77.6, 225, 6.6, 7, -DEEP, 9.2); wall(56.4, 225, 6.6, 7, -DEEP, 9.2); step('bridgestep', 77, 217.6, 10, { w: 7, d: 5 }); row(4, 76, 225, 12.6, 58, 225);
hook('h-l1', 63, 234.6, 22.6); hook('h-l2', 60, 241.6, 31.5); hook('h-l3', 60, 246, 37.6); drop(63, 233, 19); drop(61, 240, 27); lift(39.6, 146, 6); lift(50, 186, 8.6); lift(83.4, 196, 11); lift(48, 222, 15.6); digger('yard', 34, 128, 12); digger('yard2', 44, 200, 9); 

// ================================================================ 5. The Needle Garden: pillars with eyes. Swing here all day
area = 'needles';
deck('garden', -56, 236, 5, { r: 9.4, cp: 1 }); ring(5, -56, 236, 5, 5.4); foe('needler', 'garden', 3, 4);
step('n1', -70, 243, 7.6, { r: 4.2 }); step('n2', -74.6, 252.6, 10.2, { r: 4.2 }); step('n3', -67, 260.8, 12.8, { r: 4.2 }); step('n4', -55.8, 263.6, 15.2, { r: 5.2, cp: 1 }); step('n5', -44.6, 254.6, 21, { r: 4.8 }); step('n6', -37.6, 243.6, 11.4, { r: 4.6 }); step('n7', -73, 274, 9, { r: 6 }); step('n8', -41, 271, 9, { r: 5 });
drop(-70, 243, 8.4); drop(-74.6, 252.6, 11); drop(-67, 260.8, 13.6); drop(-55.8, 263.6, 16); row(2, -37.6, 242.6, 11.4, -37.6, 245); deck('flower1', -44.4, 232, 2.6, { r: 2.7, kind: 'bounce', power: 27, h: 5 }); wall(-44.4, 232, 1.6, 1.6, -DEEP, -2.4); deck('flower2', -60.4, 249.8, 4, { r: 2.9, kind: 'bounce', power: 29, h: 5 }); wall(-60.4, 249.8, 1.6, 1.6, -DEEP, -1); drop(-44.4, 232, 8); drop(-43, 235, 13); drop(-60.4, 249.8, 10); drop(-62, 253, 15);
hook('h-n1', -60, 250.6, 20); hook('h-n2', -52, 246.6, 20.6); hook('h-n3', -50.4, 256.6, 26.5); hook('h-n4', -65, 253, 22); hook('h-n5', -47.6, 263.6, 24); hook('h-n6', -64, 270, 20); hook('h-n7', -31, 251, 19);
stray('Fray', -44.6, 254.6, 21, 'On the tallest needle in the garden'); pin('b', 'p-b1', -54.4, 267.6, 15.55); pin('b', 'p-b2', -42.6, 268.6, 9.35); pin('b', 'p-b3', -70, 270.6, 9.35); core(-73, 275, 9, 'The far needle', 'Alone at the back of the garden, one good swing away'); foe('thimble', 'n4', -1, 1); foe('bobbin', 'n7', 0, 0);
line('l-wheel', 'The Wheel Wire', [-51.8, 264.6, 18.8], [-12, 330, 12.6], 3); along('l-wheel', 4); lift(-46.4, 224, 8); lift(-80, 257, 13); lift(-48.6, 275.4, 12); digger('garden', -34, 224, 10);

// ================================================================ 6. The Sail Loft: wind, canvas and the whole canyon at his feet
area = 'loft';
deck('loft', 60, 262, 30, { w: 34, d: 30, cp: 1 }); row(4, 60, 250, 30, 50, 262); foe('needler', 'loft', -8, 7); foe('bobbin', 'loft', -6, -6);
house('sailroom', "The Sailmaker's Room", 68.6, 263, 30, 14, 14, 7.4, 'wood', [{ side: 'w', w: 3.4, high: 2.9, plug: 'knot' }], { roof: 'sailroof' }); row(3, 66, 263, 30, 72, 263); ring(4, 68.6, 263, 38, 4);
deck('loft2', 62, 285, 32.7, { w: 22, d: 13.6, cp: 1 }); sails.push({ n: 3, x: 68, s: 288, y: 32.7, yaw: 0, area }); row(3, 58, 279.6, 32.7, 60, 286); hook('h-s1', 51, 279, 39.6); step('crow', 41.6, 283, 38, { r: 5 }); hook('h-s2', 46, 283, 46.4); hook('h-s3', 58, 258, 43); stray('Tassel', 41.6, 284, 38, 'Asleep in the highest nest, where the wind turns round'); step('boom', 79.2, 278, 33.6, { w: 6, d: 12, kind: 'plate', h: 0.8 }); row(2, 79.2, 275, 33.6, 79.2, 281); foe('thimble', 'loft2', -6, 0);
line('back3', 'The Long Way Back', [45.4, 249, 34.8], [8.6, 160.6, 7], 4, { needs: 'sail3' }); line('l-loft', 'The Loft Wire', [51.6, 291, 37], [11, 330, 12.6], 2.5); along('back3', 5); along('l-loft', 3); lift(38.6, 262, 34); lift(66, 298, 36); lift(81.6, 256, 34);
gusts.push({ id: 0, x: 51, s: 268, w: 12, d: 8, y0: 30, y1: 36, vx: 0, vs: 4.4, T: 6, on: 3, sail: [51, 263] }, { id: 1, x: 56, s: 286, w: 8, d: 12, y0: 32.7, y1: 40, vx: -5, vs: 0, T: 6, on: 3, sail: [61, 286] });

// ================================================================ 7. The Sun Wheel, the works behind it and the crown on top
area = 'wheel';
deck('wheel', 0, 333.6, 10, { w: 34, d: 17, cp: 1 }); row(4, 0, 328, 10, 0, 339); foe('bobbin', 'wheel', 8, -2); foe('needler', 'wheel', -10, 2);
for (let i = 0; i < wheel.n; i++) { const b = { i, n: wheel.n, R: wheel.R }, q = bladeAt(b, 0); deck('blade' + i, q.x, q.s, q.y, { w: 6, d: 5, kind: 'wheel', h: 0.7, blade: b }); }
wall(0, 363.5, 78, 21, -DEEP, 27.4); deck('works', 0, 362, 28, { w: 58, d: 15, h: 0.6, cp: 1 }); house('works', 'The Works', 0, 362, 28, 56, 14, 8.4, 'cave', [{ side: 's', at: -24, w: 5, high: 5 }, { side: 's', at: 24, w: 5, high: 5 }]); wall(-34, 363.5, 11, 21, 27.4, 37); wall(34, 363.5, 11, 21, 27.4, 37); wall(0, 371.8, 57, 4.4, 27.4, 37);
deck('sille', 24, 349.6, 28, { w: 7, d: 10, h: 1.6, kind: 'step', cp: 1 }); deck('sillw', -24, 349.6, 28, { w: 7, d: 10, h: 1.6, kind: 'step' }); deck('crown', 0, 363.2, 46, { w: 78, d: 22, h: 9, cp: 1 }); row(3, 24, 351, 28, 24, 360); row(5, 18, 362, 28, -18, 362); ring(6, 0, 362, 46, 6); drop(-24, 349, 28.8);
stray('Weft', 0, 366, 28, 'Behind the great wheel something is winding it up'); foe('thimble', 'works', 8, 0); foe('bobbin', 'works', -12, 0); foe('needler', 'crown', 12, 0); hook('h-w1', 0, 338, 21); hook('h-w2', 24, 344, 38); hook('h-w3', 21, 349, 47); hook('h-w4', -24, 344, 36);
line('l-long', 'The Great Wire', [0, 354, 49.4], [0, 161.4, 7.6], 9); along('l-long', 6); deck('archn', 0, 301, 8, { w: 38, d: 7, h: 3.4, kind: 'arch', cp: 1 }); wall(-15.6, 301, 6.8, 7, -DEEP, 4.6); wall(15.6, 301, 6.8, 7, -DEEP, 4.6); row(4, -14, 301, 8, 14, 301); hook('h-a1', 0, 311, 18); hook('h-a2', 0, 319, 20); drop(0, 312, 12); drop(0, 320, 14); foe('thimble', 'archn', -6, 0);
{ const q = { id: 2, area, x: 25, s: 366, y: 28, how: 'lever', hint: 'A lever at the dark end of the works', decks: [] }; popups.push(q); pull('lv-works', 'lever', 26, 366, 28.9, 'pop2'); [[32.6, 349, 30.4], [40, 345, 33], [43.4, 351, 35.8], [43.4, 357.6, 38.6], [43.4, 364, 41.4], [43.4, 370, 43.8]].forEach(([x, s, y], i) => q.decks.push(step('cog' + i, x, s, y, { r: 2.4, kind: 'plate', h: 0.6, pop: 2, needs: 'pop2' }))); }
lift(-21, 334, 13.4); lift(22, 331, 13.4); lift(24, 301, 11.4); lift(-24, 305, 11); digger('archn', 22, 316, 9); digger('archn', -30, 316, 11);

// ================================================================ 8. The Undersand: only a swimmer finds the mouth of it
area = 'undersand';
deck('cistern', 30, 200, -20, { w: 24, d: 24, h: 13, cp: 1 }); house('undersand', 'The Undersand', 30, 200, -20, 22, 22, 9, 'cistern', [{ side: 'w', at: -3, w: 4, high: 4, fill: 0 }]); rooms[rooms.length - 1].mouth = { x: 30, s: 200, r: 3 };
{ let k = 0; for (const [x, s, w, d] of [[30, 192.3, 22.8, 9.4], [30, 207.7, 22.8, 9.4], [22.3, 200, 8, 6], [37.7, 200, 8, 6]]) deck('dome' + k++, x, s, -10.4, { w, d, h: 0.6, kind: 'roof', room: 'undersand', state: 1 }); }
step('bowl', 30, 207, -17.4, { w: 9, d: 5, h: 2.6 }); stray('Burr', 30, 207.4, -17.4, 'The sand sings where it runs down a hole nobody can see'); ring(5, 30, 200, -20, 3.6); lift(30, 200, -3.4, 1.8, { y0: -20, inside: 'undersand' }); foe('thimble', 'cistern', -6, 5); hook('h-u1', 30, 193, -12.6); sandy(5, 14, 188, 26, 197, { state: 0 });

// ================================================================ 9. The Buried City, sixteen metres under the sand until the wind turns
area = 'city';
const flat = { state: 1 }, block = (id, x, s, w, d, y, o) => deck(id, x, s, y, { w, d, h: y + 30, kind: 'roof', state: 1, ...o });
export const court = deck('court', 0, 236, -19, { r: 13, h: 9, state: 1, cp: 1, kind: 'mesa' });
deck('sill', 0, 218, -19, { w: 7, d: 10.6, h: 9, state: 1, cp: 1, kind: 'step' }); deck('stair', 0, 208.3, -20.4, { w: 11, d: 8.6, h: 7, state: 1, kind: 'step' });
{ const n = 14, R = 16.4, L = 2 * R * tan(PI / n) + 0.5; for (let i = 1; i < n; i++) { const a = -PI / 2 + i / n * TAU; wall(R * cos(a), 236 + R * sin(a), L, 1.4, -DEEP, -12, { yaw: a + PI / 2, state: 1, ring: true }); } }
export const lock = { x: 0, s: 219.9, y: -19, w: 7.6, h: 7, thick: 0.9, deck: D('sill').i };
for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3; pin('court', 'p-t' + i, 11 * cos(a), 236 + 11 * sin(a), -18, { state: 1, area: 'city', anchor: i % 2 === 0 }); } for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; hook('h-t' + i, 8 * cos(a), 236 + 8 * sin(a), -9.6, { state: 1 }); }
block('b1', -25, 222, 12, 13, -14.4); block('b2', -27, 241, 12, 14, -11); block('b3', -22, 262, 14, 12, -14); block('b4', 21, 263, 14, 12, -12.6); block('b5', 26, 244, 11, 13, -15.4); block('b6', 24, 223, 13, 14, -10.4); block('b7', -39, 225, 9, 12, -16.6); block('b8', 38.4, 232, 8, 14, -13); block('b9', 0, 262.6, 13, 10, -16.4); block('b10', -9, 281, 12, 11, -12); deck('tower', 14, 283, -9.4, { r: 5, h: 24, kind: 'spool', state: 1 }); deck('fallen', -37, 262, -15, { r: 5.4, h: 16, kind: 'spool', state: 1 });
step('s1', -16.2, 216.2, -19.4, { ...flat, w: 5, d: 5, h: 12 }); step('s2', -17, 210.4, -17, { ...flat, w: 5, d: 5, h: 14 }); step('s3', 13.4, 271.8, -19.6, { ...flat, w: 5, d: 5, h: 12 }); step('s4', 8.8, 277, -14.4, { ...flat, w: 4, d: 4, h: 16 }); step('s5', -13, 270.6, -19.4, { ...flat, w: 4.6, d: 4.6, h: 12 }); step('s6', 14.2, 214.8, -19, { ...flat, w: 5, d: 4.6, h: 12 });
deck('bazaarfloor', -34, 204, -21, { w: 20, d: 18, h: 9, state: 1, kind: 'step' }); house('bazaar', 'The Thread Bazaar', -34, 204, -21, 18, 16, 7.6, 'shop', [{ side: 'e', w: 5, high: 5 }], { roof: 'awning', wall: { state: 1 }, top: { state: 1 } }); rooms[rooms.length - 1].state = 1; pull('cage1', 'cage', -39, 200, -20, 'selva'); stray('Selva', -39, 200, -21, 'In the bazaar, once the city is in the light again', { state: 1, cage: 'cage1', needs: 'selva' });
hook('h-c1', -26, 231.6, -4, flat); hook('h-c2', 24, 233.6, -3.6, flat); hook('h-c3', -12, 271, -4, flat); hook('h-c4', 10, 274, -1, flat); hook('h-c5', -25, 252, -4, flat); pin('d', 'p-d1', -16.6, 263, -13.65, flat); pin('d', 'p-d2', -4.6, 264, -16.05, flat); pin('d', 'p-d3', 5, 264, -16.05, flat); pin('d', 'p-d4', 15.4, 263, -12.25, flat); foe('bobbin', 'bazaarfloor', 3, 0, flat); foe('thimble', 'b4', 0, 0, flat); foe('needler', 'b2', 0, 0, flat); foe('bobbin', 'b10', 0, 0, flat);
sandy(5, 0, 184, 0, 202, flat); row(2, 0, 212, -19, 0, 217, -19, flat); sandy(5, -14, 206, -21, 204, flat); row(2, -25, 219, -14.4, -25, 225, -14.4, flat); row(2, -27, 238, -11, -27, 244, -11, flat); row(2, 24, 220, -10.4, 24, 227, -10.4, flat); row(3, -4, 262, -16.4, 4, 262, -16.4, flat); ring(4, 14, 283, -9.4, 2.6, flat); lift(-9, 292.6, -6, 2.4, { state: 1 }); lift(33, 218, -7, 2.2, { state: 1 }); lift(-36.6, 251.6, -7, 2.2, { state: 1 }); lift(13.4, 220, -6, 2.2, { state: 1 });
// Silver: one every five metres or so, a line for the eye and not a carpet.
{ const keep = []; for (const q of drops) if (!keep.some(k => (k.state ?? 0) === (q.state ?? 0) && hypot(k.x - q.x, k.s - q.s, k.y - q.y) < 5.6)) keep.push(q); drops.splice(0, drops.length, ...keep); }
// ---------------------------------------------------------------- pits, far from where anyone has to walk
area = 'road'; for (const [x, s, r, state] of [[24, 113, 4.4], [-30, 104, 4.6], [-39, 164, 3.8], [36, 170, 4], [-30, 290, 4.6, 0], [34, 292, 4.2], [-62, 208, 4.4], [58, 70, 5], [-54, 72, 5], [70, 312, 5], [-66, 312, 5], [42, 334, 4]]) sinks.push({ id: sinks.length, x, s, r, ...(state === undefined ? {} : { state }) });
// Lone rocks to rest on, each with its own way up
area = 'cross'; for (const [id, x, s, y, r] of [['rock1', 34, 106, 1, 5.4], ['rock2', -36, 88, 0, 5], ['rock4', 34, 312, 2, 5.4], ['rock5', 62, 46, 1.4, 6.4], ['rock6', -60, 50, 1.4, 6.4], ['rock7', -64, 338, 2.6, 6.4], ['rock8', 66, 336, 2.6, 6.4], ['rock9', 74, 92, 1.4, 5.6], ['rock10', -76, 88, 1.4, 5.6]]) { step(id, x, s, y, { r, kind: 'isle' }); isles.push(D(id)); drop(x, s, y + 0.8); } lift(41.4, 108, 4); lift(-43, 90, 3); lift(41, 314, 5); lift(53.4, 48, 5); lift(-51.4, 52, 5); lift(-55.4, 340, 6); lift(57.4, 338, 6); lift(66, 94, 5); lift(-68, 90, 5);
pulls.push(...sails.map(q => ({ id: 'sail' + q.n, kind: 'sail', x: q.x, s: q.s, y: q.y + 1.5, does: q.n, area: q.area })));

// ================================================================ Areas, things to do, anvils
const zone = (id, name, color, hidden, x, s, w, d, y0, y1, home, blurb, o = {}) => { const h = D(home); areas.push({ id, name, color, hidden, x, s, w, d, y0, y1, layer: y0 > 20 ? 1 : y1 < -4 ? -1 : 0, blurb, home: { x: h.x, s: h.s, y: h.y }, box: { x0: x - w / 2, x1: x + w / 2, s0: s - d / 2, s1: s + d / 2 }, cx: x, cs: s, ...o }); };
zone('undersand', 'The Undersand', '#3f8f9b', true, 30, 200, 24, 24, -20, -10.8, 'cistern', 'A round cistern under the dunes. The rising air in the middle lifts you out.');
zone('hollow', 'The Hollow', '#8d5ac2', true, 0, 154, 22, 32, -6, 2, 'cross', 'A cave inside the hill at the crossroads. The dust devil by its door goes up to the wires.');
zone('city', 'The Buried City', '#c79a4b', false, -2, 240, 92, 106, -26, -6.4, 'cross', 'Streets the sand kept to itself. Dust devils at the corners lift you to the roofs.', { state: 1 });
zone('cross', 'The Crossroads', '#ff7a4a', false, 0, 156, 62, 58, -9, 36, 'cross', 'Every wire in the canyon starts here. Look up.');
zone('falls', 'The Sandfall Gallery', '#e8a23c', false, -66, 146, 62, 92, -9, 34, 'falls', 'Terraces and caves behind the falling sand. The first sail is at the top.');
zone('yard', 'The Spool Yard', '#c8643a', false, 65, 170, 58, 122, -9, 27, 'yard', 'Drums as big as houses, and something old asleep among them.');
zone('needles', 'The Needle Garden', '#7fae4e', false, -57, 250, 64, 76, -9, 34, 'garden', 'Every needle has an eye, and every eye has a hook.');
zone('loft', 'The Sail Loft', '#2fb9b0', false, 62, 270, 60, 66, 25, 52, 'loft', 'Wind, canvas and the whole canyon at your feet.');
zone('wheel', 'The Sun Wheel', '#e6b84a', false, 0, 332, 98, 84, -9, 60, 'wheel', 'It has turned since before the sand came. Step on.');
zone('road', 'The Rim Road', '#ffb35a', false, 0, 60, 90, 140, -10, 30, 'reel', 'Along the rim to the humming stone. The hooks begin where the road stops.', { spine: true });
const mark = (id, name, hint, ar, kind, x, s, y, o = {}) => marks.push({ id, name, hint, area: ar, kind, x, s, y, ...o });
mark('power', 'The Wireweaver', 'Follow the rim to the humming stone', 'road', 'story', altar.x, altar.s, altar.y, { story: 1 });
mark('sail1', 'The Sail of the Gallery', 'West. Climb the terraces beside the falling sand, then hook up to the top', 'falls', 'story', sails[0].x, sails[0].s, 17, { story: 2, light: 1, tall: 16 });
mark('sail2', 'The Sail of the Yard', 'East. Spring from drum to drum and up to the crane', 'yard', 'story', sails[1].x, sails[1].s, 15.5, { story: 3, light: 2, tall: 16 });
mark('sail3', 'The Sail of the Loft', 'North-east, on the high mesa. The dust devil at its foot goes all the way up', 'loft', 'story', sails[2].x, sails[2].s, 32.7, { story: 4, light: 3, tall: 16 });
mark('keeper', 'Twill, Keeper of the Thread', 'In the round court in the middle of the Buried City', 'city', 'story', court.x, court.s, court.y, { story: 5 });
for (const q of strays) mark('stray' + q.i, q.name, q.hint, q.area, 'find', q.x, q.s, q.y - 1, { stray: q.i });
cores.forEach((q, i) => mark('core' + i, q.name, q.hint, q.area, 'find', q.x, q.s, q.y - 1.05, { core: i }));
mark('surf', 'Sand in His Teeth', 'Surf the dunes as a ball for 60 metres without stopping', 'cross', 'feat', 0, 186, dune(0, 186)); mark('swing3', 'Never Touched the Ground', 'Three swings in a row without landing', 'needles', 'feat', -56, 243.6, 5, { feat: 'swings' });
mark('wires', 'Every Wire in the Canyon', 'Ride all ' + lines.length + ' standing wires', 'cross', 'feat', -9, 159, 4); mark('round', 'Once Around the Sun', 'Stay on the great wheel for a whole turn', 'wheel', 'feat', 0, 340, 10, { feat: 'wheel' });
mark('spools', 'No Spool Standing', 'Beat every bobbin in the Spool Yard', 'yard', 'feat', 54, 147, 2); mark('ratchet', 'Old Ratchet', 'Open the three locks of the old crane in the yard', 'yard', 'feat', 64, 142, 2);
mark('clean', 'Not a Scratch', 'From the first anvil to the humming stone without being hurt', 'road', 'feat', 0, 86, 3); mark('crown', 'On Top of the Sun', 'Stand on the crown above the great wheel', 'wheel', 'feat', 0, 357, 46);
const on = (id, name, d, dx, ds) => { d = D(d); anvils.push({ id, name, x: d.x + dx, s: d.s + ds, y: d.y, side: 0, area: d.area, deck: d.i, ...(d.state === undefined ? {} : { state: d.state }) }); };
on('a-start', 'Canyon Rim', 'start', 6, 2); on('a-reel', 'The Humming Stone', 'reel', -5.4, 3); on('a-cross', 'The Crossroads', 'cross', -5, -8); on('a-falls', 'Sandfall Gallery', 'falls', 9, 10); on('a-terrace', 'The High Terrace', 'terrace', 4, -13); on('a-yard', 'Spool Yard', 'yard', -15, 9); on('a-yard2', 'The Spoolhouse', 'yard2', -9.4, 4); on('a-needles', 'Needle Garden', 'garden', -5, -4); on('a-loft', 'Sail Loft', 'loft', -13, -9); on('a-wheel', 'Sun Wheel', 'wheel', 11, -5); on('a-works', 'The Works', 'works', 20, 4); on('a-hollow', 'The Hollow', 'hollow', 6, 3); on('a-under', 'The Undersand', 'cistern', 7, -7); on('a-city', 'The Court Stair', 'sill', 3, -3);

// ================================================================ Ways that are not a plain jump
const at = (x, s, y) => ({ x, s, y }), P = id => at(D(id).x, D(id).s, D(id).y), join = (a, b, how, o = {}) => links.push({ a: typeof a === 'string' ? P(a) : a, b: typeof b === 'string' ? P(b) : b, how, ...o }), both = (a, b, how, o) => { join(a, b, how, o); join(b, a, how, o); };
const under = q => { let best = null; for (const d of decks) if (d.pop === undefined && !d.blade && abs(q.x - d.x) <= (d.r ?? d.w / 2) + 0.1 && abs(q.s - d.s) <= (d.r ?? d.d / 2) + 0.1 && d.y < q.y + 0.6 && (!best || d.y > best.y)) best = d; return best; };
for (const l of lines) { const f = ([x, s, y]) => { const d = under(at(x, s, y)); return at(x, s, d ? d.y : y); }; l.from = under(at(...l.a))?.id; l.to = under(at(...l.b))?.id; join(f(l.a), f(l.b), 'line', { need: 'power', line: l.id, cost: 2, ...(l.needs ? { sail: +l.needs.slice(4) } : {}) }); }
const swing = (a, b, hooksUsed, o) => join(a, b, 'hook', { need: 'power', hooks: hooksUsed, cost: 3, ...o });
swing('reel', 'cross', ['h1', 'h2']); swing('cross', 'reel', ['h2', 'h1']); swing('cross', 'archw', ['h-hub1', 'h-hub2']); swing('archw', 'arche', ['h-hub3']); swing('arche', 'archw', ['h-hub2']); swing('start', 'perch', ['h-perch']); swing('rim1', 'perch', ['h-perch2']); swing('rim3', 'rimrock2', ['h-rock']); swing('cross', 'cross3', ['h-hub4']); swing('terrace', 'gallery', ['h-f1']); swing('falls', 'gallery', ['h-f3', 'h-f2', 'h-f1']); swing('yard', 'gantry', ['h-y2']); swing('yard', 'crane', ['h-y3']); swing('crane', 'jib', ['h-y1']); swing('yard2', 'spoolroof', ['h-y4']);
swing('bridge', 'loft', ['h-l1', 'h-l2', 'h-l3']); swing('garden', 'n4', ['h-n1']); swing('garden', 'n5', ['h-n2', 'h-n3']); swing('n4', 'n5', ['h-n5', 'h-n3']); swing('n4', 'n7', ['h-n6']); swing('n3', 'n7', ['h-n6']); swing('n5', 'n6', ['h-n7']); swing('loft', 'sailroof', ['h-s3']); swing('loft2', 'crow', ['h-s1', 'h-s2']); swing('loft', 'crow', ['h-s1', 'h-s2']); swing('archn', 'wheel', ['h-a1', 'h-a2']); swing('wheel', 'archn', ['h-a2', 'h-a1']); swing('sille', 'crown', ['h-w2', 'h-w3']);
swing('b9', 'tower', ['h-c4'], { state: 1 }); swing('b4', 'tower', ['h-c4'], { state: 1 }); swing('b1', 'b2', ['h-c1'], { state: 1 }); swing('b2', 'b3', ['h-c5'], { state: 1 }); swing('b6', 'b5', ['h-c2'], { state: 1 }); swing('b3', 'b10', ['h-c3'], { state: 1 });
for (const [a, b] of [['p-a1', 'p-a2'], ['p-b1', 'p-b2'], ['p-b1', 'p-b3'], ['p-c1', 'p-c2'], ['p-d1', 'p-d2'], ['p-d2', 'p-d3'], ['p-d3', 'p-d4']]) { const f = id => { const q = pins.find(q => q.id === id), d = under(q); return at(q.x, q.s, d ? d.y : q.y); }; both(f(a), f(b), 'span', { need: 'power', pins: [a, b], cost: 4 }); }
join('wheel', 'sille', 'wheel', { cost: 12 }); join('sille', 'wheel', 'drop', { cost: 6 }); join('wheel', 'crown', 'wheel', { cost: 22 }); join('wheel', 'sillw', 'wheel', { cost: 30 }); both('sillw', 'crown', 'wheel', { cost: 12 });
join(at(30, 200, dune(30, 200)), 'cistern', 'dive', { need: 'melt', state: 0, cost: 3 }); join('cistern', at(30, 200, dune(30, 200)), 'lift', { cost: 2 });
for (const g of gates) { const D0 = g.kind === 'ledge'; if (D0) { join(at(g.x, g.s - 2, g.y), P(g.d.id), 'spring', { need: 'spring' }); join(P(g.d.id), at(g.x, g.s - 2, g.y), 'drop'); } else both(at(g.x, g.s - 2, g.y), at(g.x, g.s + 2, g.y), 'door', { need: g.kind === 'slot' ? 'melt' : 'ball' }); }
for (const g of plugs) { const X = g.axis === 'x' ? 1.6 : 0, S = g.axis === 's' ? 1.6 : 0; both(at(g.x - X, g.s - S, g.y), at(g.x + X, g.s + S, g.y), 'door', { need: g.kind === 'knot' ? 'melt' : 'ball', plug: g.id }); }
for (const q of popups) { const top = q.decks[q.decks.length - 1]; q.wall = null; join(at(q.x, q.s, q.y), P(top.id), 'popup', { need: 'power', popup: q.id }); }
const out = (ar, x, s, y, how, text, o = {}) => exits.push({ area: ar, x, s, y, how, text, to: areas.find(a => a.id === ar).home, ...o });
out('hollow', 3.4, 167.4, -5, 'lift', 'Up to the wires'); out('undersand', 26.6, 200, -20, 'lift', 'Up through the sand'); out('falls', -49.6, 146, 4, 'walk', 'Dust devil to the sand and the wires'); out('falls', -73.6, 119, 17, 'line', 'Wire home', { needs: 'sail1' }); out('yard', 45, 144, 2, 'walk', 'Dust devil to the sand and the wires'); out('yard', 69, 144, 15.5, 'line', 'Wire home', { needs: 'sail2' }); out('needles', -52.6, 264.6, 15.2, 'line', 'Wire to the Sun Wheel'); out('loft', 46.6, 251, 30, 'line', 'Wire home', { needs: 'sail3' }); out('loft', 53.6, 289.6, 32.7, 'line', 'Wire to the Sun Wheel'); out('wheel', 0, 355.4, 46, 'line', 'The Great Wire, all the way home'); out('city', 3.4, 206.6, -20.4, 'walk', 'Up to the roofs and home', { state: 1 }); out('cross', 0, 137, 4, 'hook', 'Back over to the rim');
decks.forEach((d, i) => d.i = i);
// Where sand falls, so that everyone means the same curtains: across the mouth of a cave, off a lip, through a hole in the rock. w across, y0 to y1, yaw like a wall.
export const curtains = [[-72.2, 146, 6.4, 4, 24, PI / 2], [-72.2, 158, 9, 4, 24, PI / 2], [-88.6, 124, 12, 17, 40, PI / 2], [-66, 184.6, 14, -8, 6.6, 0], [0, 142, 9, 4.2, 21, 0], [-26, 353, 5, 28, 37, 0], [26, 353, 5, 28, 37, 0], [77.4, 262, 12, 2, 29.6, PI / 2]].map(([x, s, w, y0, y1, yaw]) => ({ x, s, w, y0, y1, yaw }));
export const deckById = byId, spine = ['start', 'rim1', 'rim2', 'rim3', 'rim4', 'reel', 'cross'].map(D);
