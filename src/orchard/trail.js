// Midnight Orchard: the trail, its rules, its creatures and Vesper. No graphics here, so a script can play it.
// s runs forward (world z = -s). side 1 stands on the stumps, -1 under the boughs. "u" is height above whatever you stand on.
export const H = 7.25, STEP = 1 / 120, HALF = 0.655, END = 268, ALTAR = 102, GIFT = 6.7;
const TAU = Math.PI * 2, { sin, cos, max, min, abs, hypot, PI } = Math;
export const clamp = (n, l = 0, h = 1) => max(l, min(h, n)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
export const floorY = side => side > 0 ? 0 : H;

export const walls = [], plugs = [], rooms = [], lifts = [], strays = [], spots = {}, LOW = -26, HIGH = 48;
export const decks = [], bushes = [], drops = [], cores = [], roots = [], foes = [], piles = [];
function pad(x, s, r, o = {}) { const side = o.side || 1, h = o.h || 0, d = { layer: 'grove', x, s, r, side, h, y: floorY(side) + h * side, x0: x, s0: s, kind: 'step', i: decks.length, ...o, side }; d.y = floorY(side) + h * side; decks.push(d); return d; }
const both = (x, s, r, side, kind = 'flip', o = {}) => { const a = pad(x, s, r, { side, kind, ...o }); pad(x, s, r, { side: -side, kind: 'receive', ...o, cp: 0 }); return a; };
const thorns = (s, side, x = 0, k = 1) => bushes.push({ s, side, x, k, top: k > 2 ? 4.3 : s < 100 ? -0.2 : 4.4 });
// Shapes: a low bough (melt), a high ledge (spring) and a log pile (ball)
const bough = (d, ds = 0.6) => roots.push({ s: d.s + ds, y: d.y, side: d.side }), pile = (d, ds) => piles.push({ s: d.s + ds, y: d.y, x: d.x, side: d.side, r: d.r, id: piles.length }), ledge = d => { d.ledge = true; return d; };
const beads = (d, n = 1) => { for (let i = 0; i < n; i++) drops.push({ d, dx: (i - (n - 1) / 2) * 1.1, ds: 0, u: 1.05 }); };
const arc = (a, b, top = 1.9) => { for (const k of [0.36, 0.5, 0.64]) drops.push({ at: [a, b, k], u: 1.05 + top * 4 * k * (1 - k) }); };
const foe = (kind, d, dx = 0, ds = 0, o = {}) => foes.push({ kind, d, dx, ds, ...o });

// --- Understory: the ground, before the ring
let a = pad(0, 0, 3.9, { kind: 'start', cp: 1 }), b = pad(-0.9, 7.3, 2.45); arc(a, b); a = pad(1.0, 13.9, 2.45, { h: 0.5 }); beads(a); thorns(10.6, 1, -5);
b = pad(0, 21.4, 3.9, { h: 0.2 }); foe('burr', b, 0, 0.9); beads(b, 3); a = ledge(pad(-1.7, 29.2, 2.45, { h: 2.6 })); arc(b, a, 3); b = pad(0.7, 35.4, 2.45, { h: 2.9 }); foe('glim', b, 0.2, -2.2); beads(b); pad(5.9, 34.6, 1.75, { h: 2.6, kind: 'nook' }); cores.push({ x: 5.9, s: 34.6, y: 3.8 });
a = pad(0, 43.8, 3.9, { h: 0.6, cp: 1 }); roots.push({ s: 44.3, y: a.y, side: 1 }); b = pad(-0.4, 51.8, 2.4, { h: 0.3, mv: [2.1, 0, 5.2, 0] }); beads(b); a = pad(0.4, 58.6, 2.4, { h: 0.5, mv: [2.1, 0, 5.2, PI] }); beads(a); thorns(55.2, 1, 0);
b = pad(0, 67.0, 3.95, { cp: 1 }); pile(b, 2.5); foe('puff', b, 1.5, 0.2); beads(b, 3); pad(0.2, 74.2, 1.15, { h: -0.1, kind: 'bounce' }); a = pad(0.5, 80.4, 2.45, { h: 3.4 }); arc({ x: 0.2, s: 74.2, y: 0, side: 1 }, a, 3.4); cores.push({ x: 0.3, s: 77.3, y: 5.6 }); thorns(77.6, 1, 0);
b = pad(-1.4, 87.2, 2.45, { h: 2.4 }); foe('glim', b, 0.6, -1.9); beads(b); a = pad(0.9, 93.7, 2.45, { h: 1.1 }); beads(a);
// The wall. Everything before it is walkable; nothing after it is.
export const altar = both(0, ALTAR, 4.0, 1, 'gift'); altar.cp = 1; export const WALL = ALTAR + 6.6; for (const k of [0, 1.5, 3]) thorns(WALL + k, 1, k - 1.5, 2.6);
// --- Overstory: both sides of the wood
b = pad(-0.7, 110.0, 2.5, { side: -1 }); beads(b); a = pad(0.9, 116.6, 2.5, { side: -1 }); pile(a, 1.4); arc(b, a); pad(3.9, 119.4, 1.9, { kind: 'nook' }); 
b = both(0, 124.6, 3.85, -1, 'flip', { cp: 1 }); thorns(131.0, -1); a = pad(-1.0, 132.2, 2.45); beads(a); b = ledge(pad(1.0, 138.8, 2.45, { h: 2.7 })); foe('glim', b, -0.4, -1.6); arc(a, b);
a = both(0, 146.6, 3.95, 1, 'flip', { cp: 1 }); foe('burr', a, 0, 0.6); thorns(153.0, 1); b = pad(1.2, 154.4, 2.45, { side: -1 }); beads(b); a = pad(-0.6, 161.0, 2.45, { side: -1, mv: [1.9, 0, 4.8, 0] }); beads(a);
b = both(0, 168.8, 3.95, -1, 'flip', { cp: 1 }); foe('loop', b, 0, 2.5); thorns(175.2, 1); beads(b, 3); a = pad(0.9, 176.4, 2.45, { side: -1, h: 0.4 }); bough(a, 0.5); arc(b, a); b = ledge(pad(-1.0, 183.0, 2.45, { side: -1, h: 2.8 })); foe('glim', b, 0.5, -1.8);
a = both(0, 191.0, 3.95, -1, 'flip', { cp: 1 }); foe('puff', a, 0, 0.8); thorns(197.4, -1); b = pad(0.3, 198.8, 2.4, { mv: [2.0, 0, 4.6, 1] }); beads(b); a = ledge(pad(-0.8, 205.4, 2.45, { h: 2.5 })); beads(a); pad(-5.9, 206.4, 1.75, { h: 2.4, kind: 'nook' });
b = both(0, 213.4, 4.0, 1, 'flip', { cp: 1 }); foe('burr', b, -0.8, 0.9); foe('loop', b, 1.9, 2.3); thorns(219.8, 1);
// The turnstile: three quick turns
a = both(0.8, 221.6, 2.75, -1); thorns(226.6, -1); b = both(-0.8, 229.2, 2.75, 1); thorns(234.2, 1); a = both(0.8, 236.8, 2.75, -1); thorns(241.8, -1); for (const d of decks.slice(-6)) beads(d);
b = pad(0, 244.8, 3.85, { cp: 1 }); pile(b, 2.4); foe('puff', b, -1.4, 0.1); a = pad(-1.2, 252.6, 2.45, { h: 0.4 }); bough(a, 0.5); beads(a); b = pad(0.6, 259.0, 2.0); beads(b);
export const court = both(0, END, 6.45, 1, 'court'); court.cp = 1;

// ===== Off the path. Roots (about y -16), Grove (0 to 13) and Canopy (about y 22), joined by hollow trees. =====
// An isle is a deck at any height. Every deck that is not moon-ink also has a far side (see `bellies`).
function isle(name, x, s, y, r, o = {}) { const side = o.side || 1, d = { x, s, r, h: 0, y, x0: x, s0: s, kind: 'isle', layer: y < -5 ? 'root' : y > 18 ? 'canopy' : 'grove', name, ...o, side }; decks.push(d); spots[name] = d; return d; }
const rad = PI / 180;
function box(x, s, w, d, y0, y1, kind, yaw = 0) { const b = { id: walls.length, x, s, w, d, y0, y1, kind, yaw }; walls.push(b); return b; }
function plug(kind, x, s, w, d, y0, y1, yaw = 0, side = 1) { const q = { id: 'p' + plugs.length, kind, x, s, w, d, y0, y1, y: y0, yaw, side, r: w / 2 }; plugs.push(q); return q; }
// A ring of n wall panels. doors: [{ i, y, h, kind }]; kind 'open' leaves a gap, anything else fills it with a plug.
function shell(x, s, R, n, y0, y1, kind, doors) { const w = 2 * R * Math.tan(PI / n) + 0.3; for (let i = 0; i < n; i++) { const a = i / n * TAU, yaw = a - PI / 2, cx = x + cos(a) * R, cs = s + sin(a) * R; let y = y0; for (const g of doors.filter(q => q.i === i).sort((p, q) => p.y - q.y)) { if (g.y > y + 0.05) box(cx, cs, w, 0.8, y, g.y, kind, yaw); if (g.kind !== 'open') plug(g.kind, cx, cs, w, 0.8, g.y, g.y + (g.h || 2.6), yaw); y = g.y + (g.h || 2.6); } if (y < y1) box(cx, cs, w, 0.8, y, y1, kind, yaw); } }
const room = (id, name, x, s, y0, y1, w, d, kind, closed = false) => rooms.push({ id, name, x, s, y0, y1, w, d, kind, closed });
const lift = (x, s, r, y0, y1) => lifts.push({ id: lifts.length, x, s, r, y0, y1, kind: 'spore' });
const stray = (name, x, s, y, hint, side = 1) => strays.push({ id: strays.length, name, x, s, y, hint, side });
const hop = (...names) => { for (let i = 1; i < names.length; i++) { const q = spots[names[i - 1]], w = spots[names[i]]; drops.push({ at: [q, w, 0.5], u: 1.05 + 1.2 }); } };
const ring = (name, n, k = 0.6) => { const d = spots[name]; for (let i = 0; i < n; i++) drops.push({ d, dx: cos(i / n * TAU) * d.r * k, ds: sin(i / n * TAU) * d.r * k, u: 1.05 }); };

// 1. Grandmother Hollow: a knot-hole west of the third stump, and the long drop inside her
isle('granny step', -6.0, 22.6, 0.4, 2.0); beads(spots['granny step']); shell(-12.4, 23.2, 4.2, 8, -18, 13, 'hollow', [{ i: 0, y: 0.4, kind: 'knot' }, { i: 4, y: -16, h: 3.4, kind: 'open' }]); isle('granny sill', -8.9, 23.2, 0.4, 1.0); isle('granny floor', -12.4, 23.2, -16, 4.0, { cp: 2 }); lift(-14.1, 23.2, 1.5, -16, 2.3); room('granny', 'Grandmother Hollow', -12.4, 23.2, -17, 12, 8, 8, 'shaft', true); for (const y of [-4, -8, -12]) drops.push({ d: spots['granny sill'], dx: -1.6, ds: 0, u: y });
// 2. The Lantern Cellar, with a rotten log in the back wall that lets light through
isle('cellar porch', -20.2, 24, -16, 3.0); shell(-33, 27, 9.6, 10, -19, -7, 'cave', [{ i: 0, y: -17, h: 4.2, kind: 'open' }, { i: 2, y: -17, h: 4, kind: 'open' }, { i: 5, y: -17, h: 2.8, kind: 'log' }]); isle('cellar', -33, 27, -17, 9.4, { cp: 2 }); ring('cellar', 8, 0.66); isle('cellar nook', -45.5, 27, -17, 2.7); room('cellar', 'The Lantern Cellar', -33, 27, -18, -7, 19, 19, 'cave', true); foe('burr', spots.cellar, 1.5, 2);
stray('Wick', -45.6, 27, -15.9, 'Light leaks through a rotten log at the back of the cellar');
isle('drum path', -29, 39.6, -16.2, 3.0); isle('drum porch', -26, 46.4, -15.6, 2.8); hop('drum path', 'drum porch');
// 3. The Drum Floor: strike all four mushrooms without touching wood and the fourth throws him to the rafters
[[-26.4, 52.6], [-21.4, 53.4], [-20.8, 58.8], [-26, 59.2]].forEach(([x, s], i) => isle('drum' + i, x, s, -15.4, 1.55, { kind: 'bounce', drum: i, power: 12 })); isle('rafters', -31, 63.4, -8.4, 2.6); room('drums', 'The Drum Floor', -24, 57, -17, -5, 20, 20, 'cave'); stray('Tam', -31, 63.6, -7.3, 'Play all four drums without touching the wood');
isle('drum end', -22, 66, -16.2, 3.4, { cp: 2 }); isle('low road', -14.6, 70, -16.4, 3.2); isle('low bend', -7, 73, -16, 3.2); isle('low fork', 0.6, 76, -16.2, 3.0); hop('drum end', 'low road', 'low bend', 'low fork'); foe('glim', spots['low bend'], 0, -1);
isle('well', 8, 70, -16, 3.6); lift(9.4, 69.2, 1.5, -16, 2.3); isle('well top', 6.3, 66.4, 0.4, 2.0);
// 4. The Moonwell: melt in, spring up its two high ledges
isle('moonwell road', 5.2, 83.4, -16.2, 3.4); isle('moonwell porch', 12.2, 88.8, -16.2, 3.3); hop('low fork', 'moonwell road', 'moonwell porch'); shell(23.5, 90, 8, 8, -19, -5, 'cave', [{ i: 4, y: -16.6, kind: 'knot' }, { i: 6, y: -16.6, h: 3.6, kind: 'open' }]); isle('moonwell', 23.5, 90, -16.6, 7.9, { cp: 2, pool: true }); ring('moonwell', 6); isle('well shelf', 28, 93.6, -13.8, 2.2, { ledge: true }); isle('well crown', 27.4, 87, -11, 2.2, { ledge: true }); room('moonwell', 'The Moonwell', 23.5, 90, -18, -5, 16, 16, 'cave', true); stray('Dew', 27.4, 87, -9.9, 'The moon in the pool is a lamp on a high ledge');
// 5. Twin Hollow: smash in from the grove, or ride the spores up from the Moonwell
isle('twin porch', 23.5, 78.6, -16.2, 3.0); shell(23.5, 71.5, 4.2, 8, -18, 16, 'hollow', [{ i: 2, y: -16.2, h: 3.4, kind: 'open' }, { i: 4, y: 3, kind: 'log' }]); isle('twin floor', 23.5, 71.5, -16.2, 4.0); lift(25.2, 71.5, 1.5, -16.2, 4.9); isle('twin sill', 20.2, 71.5, 3, 1.0); room('twin', 'Twin Hollow', 23.5, 71.5, -17, 15, 8, 8, 'shaft', true);
isle('twin a', 5.6, 79.5, 3.3, 1.9); isle('twin b', 10.4, 76.5, 3.2, 2.2); isle('twin c', 16.2, 71.7, 3.0, 3.05); hop('twin a', 'twin b', 'twin c');
// 6. The Pear Terraces, and the Flute: a fallen hollow log
isle('pear a', 10.8, 36.6, 3.0, 2.0); isle('pear b', 16.4, 39, 3.4, 2.6); isle('terrace', 24, 42, 4.2, 3.9, { cp: 2 }); isle('terrace high', 29.5, 48, 7.0, 3.0, { ledge: true }); isle('pear crown', 25, 56, 7.4, 3.9); isle('pear c', 18, 61, 5.4, 2.6); isle('pear d', 12, 64.6, 2.8, 2.4); hop('pear a', 'pear b', 'terrace'); hop('pear crown', 'pear c', 'pear d', 'well top'); ring('pear crown', 6); foe('puff', spots.terrace, 0, 1.4); foe('glim', spots['pear crown'], 0.4, 0); room('terraces', 'The Pear Terraces', 24, 49, 2, 13, 22, 26, 'terrace');
for (const [i, x] of [30.4, 34.4, 38.4].entries()) isle('flute' + i, x, 42, 4.2, 2.6, { flute: true }); box(34.6, 43.7, 9.4, 0.7, 4.0, 7.4, 'log'); box(34.6, 40.3, 9.4, 0.7, 4.0, 7.4, 'log'); box(39.5, 42, 0.7, 4.0, 4.0, 7.4, 'log'); plug('knot', 30.0, 42, 0.8, 2.8, 4.2, 7.4); room('flute', 'The Flute', 34.8, 42, 4, 7.4, 9, 3, 'log', true); stray('Reed', 38.0, 42, 5.3, 'Someone is humming inside the fallen log');

// --- Needs the Yoke from here on
// 7. The Toll Stump and the Tilted Orchard: islands that only make sense upside down
isle('toll a', 7.2, 139.4, 2.9, 2.4); isle('toll b', 13.4, 139.6, 3.2, 2.4); isle('toll c', 19.8, 139, 3.6, 2.6); isle('toll d', 26.4, 137.6, 4.0, 2.6); isle('toll', 34.5, 137, 4.2, 4.0, { cp: 2 }); hop('toll a', 'toll b', 'toll c', 'toll d'); ring('toll', 5); foe('burr', spots.toll, 0, 1);
isle('tilt a', 37.5, 145.8, 4.8, 3.0); isle('tilt floor', 39, 154, 5.4, 3.8, { cp: 2 }); isle('tilt roof', 39, 154, 13, 3.6, { side: -1 }); isle('tilt b', 36, 162, 13, 3.2, { side: -1 }); isle('tilt c', 31, 169, 13, 3.2, { side: -1 }); isle('tilt d', 26, 176.5, 13, 3.4, { side: -1 }); isle('tilt end', 26, 176.5, 4.4, 3.5, { cp: 2 }); isle('tilt e', 19.5, 182.5, 3.2, 2.8); isle('tilt f', 13, 187.4, 1.8, 2.8); isle('tilt g', 7, 189.6, 0.8, 2.2); hop('tilt roof', 'tilt b', 'tilt c', 'tilt d'); hop('tilt end', 'tilt e', 'tilt f', 'tilt g'); foe('loop', spots['tilt c'], 0, 1.6); room('tilt', 'The Tilted Orchard', 33, 164, 2, 14, 26, 34, 'terrace');
isle('press porch', 46.6, 158.6, 5.6, 3.5); shell(54, 159.5, 4.0, 8, 5, 11, 'hut', [{ i: 4, y: 5.6, h: 2.8, kind: 'log' }]); isle('press', 54, 159.5, 5.6, 3.9); room('press', 'The Press House', 54, 159.5, 5, 11, 7, 7, 'hut', true); stray('Pip', 54.3, 159.5, 6.7, 'The Press House is boarded up from outside');
// 8. Moonfall Hollow: the great shaft through all three layers
isle('moonfall step', -10.9, 206.2, 2.6, 2.3); shell(-17.5, 206, 4.4, 8, -18, 26.5, 'hollow', [{ i: 0, y: -16, h: 3.4, kind: 'open' }, { i: 0, y: 2.6, kind: 'knot' }, { i: 2, y: -16, h: 3.4, kind: 'open' }, { i: 4, y: 22, h: 3.4, kind: 'open' }]); isle('moonfall sill', -13.9, 206, 2.6, 1.0); isle('moonfall floor', -17.5, 206, -16, 4.2, { cp: 2 }); isle('moonfall lip', -21.2, 206, 22, 1.0); isle('moonfall top', -27, 206, 22, 5.3, { cp: 2 }); lift(-19.4, 206, 1.5, -16, 23.7); room('moonfall', 'Moonfall Hollow', -17.5, 206, -17, 26, 8.4, 8.4, 'shaft', true); ring('moonfall top', 5);
// 9. The Rootway and the Choir of Roots
isle('rootway a', -9.6, 204.8, -16, 3.3); isle('rootway', -2, 200, -16, 3.7); isle('arch a', -2, 200, -8, 3.4, { side: -1 }); isle('arch b', 2.5, 192, -8, 3.1, { side: -1 }); isle('arch c', 8, 185, -8, 3.1, { side: -1 }); isle('arch d', 12, 177, -8, 3.4, { side: -1 }); isle('choir porch', 12, 177, -16, 3.8, { cp: 2 }); hop('arch a', 'arch b', 'arch c', 'arch d'); stray('Echo', 8, 185, -5.2, 'Drops lead off the edge by the last tilted stump. Trust them'); for (const u of [-1.5, -3.4]) drops.push({ d: spots['tilt g'], dx: 0.6, ds: -3.2, u });
shell(18, 164.5, 8.6, 10, -19, -6, 'cave', [{ i: 3, y: -16.6, h: 4, kind: 'open' }, { i: 9, y: -16.6, h: 4, kind: 'open' }]); isle('choir', 18, 164.5, -16.6, 8.5, { cp: 2 }); ring('choir', 9, 0.7); room('choir', 'The Choir of Roots', 18, 164.5, -18, -6, 17, 17, 'cave', true); foe('puff', spots.choir, -2.5, 0); foe('burr', spots.choir, 2.5, -2);
isle('gallery a', 28.5, 155.6, -16, 3.1); isle('gallery b', 32.6, 148.8, -15.4, 3.0); isle('gallery c', 34.5, 141, -15, 3.6); hop('gallery a', 'gallery b', 'gallery c'); shell(40.9, 141, 2.9, 8, -16, -10.5, 'rock', [{ i: 4, y: -15, h: 2.8, kind: 'rock' }]); isle('strongbox', 40.9, 141, -15, 2.85); cores.push({ x: 41.2, s: 141, y: -13.7 }); room('strongbox', 'The Strongbox', 40.9, 141, -16, -10.5, 5.8, 5.8, 'cave', true);
isle('chimney', 35.8, 132, -14.6, 3.6); lift(37, 131, 1.5, -14.6, 6.0);
// 10. The Winter Larder under the last stumps
isle('larder a', -17, 214, -16, 3.4); isle('larder b', -11, 220.6, -16, 3.3); isle('larder c', -3.5, 226, -16, 3.4); isle('larder d', 3, 231, -15.8, 3.3); isle('larder porch', 9, 234.2, -16, 3.45); hop('larder a', 'larder b', 'larder c', 'larder d'); foe('glim', spots['larder c'], 0, -1); shell(9, 244.5, 7, 8, -19, -5, 'cave', [{ i: 6, y: -16, kind: 'knot' }]); isle('larder', 9, 244.5, -16, 6.9, { cp: 2 }); ring('larder', 8); isle('larder shelf', 12.4, 248, -13.2, 2.0, { ledge: true }); cores.push({ x: 12.4, s: 248, y: -11.9 }); lift(9.8, 243.4, 1.4, -16, 2.3); isle('larder top', 6.4, 245.2, 0.4, 2.0); room('larder', 'The Winter Larder', 9, 244.5, -17.5, -5, 14, 14, 'cave', true);
// 11. The Canopy: fall up beside the high stump and turn over above the leaves
isle('canopy landing', -6.1, 138, 21, 4.4, { cp: 2 }); isle('meadow', -17.5, 134, 21, 6.6); ring('meadow', 8, 0.7); isle('pond', -29, 146, 20.6, 9.0, { cp: 2, pool: true }); ring('pond', 10, 0.8); isle('meadow far', -19, 159, 21, 6.0, { cp: 2 }); ring('meadow far', 5); room('meadow', 'The Moon Meadow', -14, 135, 19.5, 30, 24, 14, 'sky'); room('pond', 'Stillmoon Pond', -29, 146, 19.5, 30, 18, 16, 'sky');
isle('roost a', 6.6, 133.4, 21.4, 4.0); isle('roost b', 15.4, 128, 22.4, 4.0); isle('dish', 27, 131, 23.6, 5.5, { cp: 2 }); ring('dish', 9, 0.75); hop('roost a', 'roost b', 'dish'); foe('puff', spots.dish, 0, 1.5); room('dish', 'The Listening Dish', 27, 131, 22.5, 33, 11, 11, 'sky');
// 12. The Constellation: moon-ink wood, there only for the right gravity
const ink = (name, x, s, y, side) => isle(name, x, s, y, 2.5, { side, ink: side }); ink('star a', -13.5, 168, 22, 1); ink('star b', -13.5, 168, 29, -1); ink('star c', -17.5, 174.5, 29, -1); ink('star d', -17.5, 174.5, 22.4, 1); ink('star e', -12, 180, 22.8, 1); ink('star f', -12, 180, 29.5, -1); ink('star g', -15, 187, 29.5, -1); cores.push({ x: -12, s: 180, y: 26 }); isle('comet nest', -16, 189.5, 22.6, 5.0, { cp: 2 }); ring('comet nest', 6); room('stars', 'The Constellation', -15, 176, 20.5, 31, 14, 18, 'sky'); room('nest', 'The Comet Nest', -16, 190, 21.5, 29, 10, 9, 'sky'); stray('Comet', -16, 191.5, 23.7, 'Moon-ink holds you up only when you fall its way');
isle('nest path', -22, 197, 22.2, 3.4); hop('comet nest', 'nest path');
isle('high a', -9, 197.5, 22.6, 3.4); isle('high b', -4.2, 204.6, 23, 3.2); isle('high c', 1.5, 211.5, 23.2, 3.0); isle('high d', 4.5, 219.5, 23.4, 3.0); isle('high e', 1, 227.5, 23.6, 3.0); isle('high f', 0, 236.5, 24, 3.6); isle('cradle', 0, 247, 24.4, 5.0, { cp: 2 }); hop('high a', 'high b', 'high c', 'high d', 'high e', 'high f'); ring('cradle', 8, 0.75); foe('glim', spots['high d'], 0, 0); room('cradle', 'The Moth Cradle', 0, 247, 23, 34, 10, 10, 'sky'); stray('Lull', 0, 247.6, 25.6, 'Eight small beds high over the orchard, all empty but one');

// Lids. Solid from above and below, so the closed places can only be entered by their doors.
const roof = (name, x, s, y, r) => isle(name, x, s, y, r, { roof: true }); roof('cellar roof', -33, 27, -6.9, 9.7); roof('choir roof', 18, 164.5, -5.9, 8.7); roof('strongbox roof', 40.9, 141, -10.4, 3.0); roof('press roof', 54, 159.5, 11, 4.4); for (const [i, x] of [31.6, 34.6, 37.8].entries()) roof('flute roof' + i, x, 42, 7.5, 2.1);
// ===== Knowing where you are: areas, scenery you can stand on, marks, anvils, the three Great Lanterns, the shut court =====
export const areas = [], marks = [], anvils = [], links = [], signs = [], isles = [], shelves = [], trunks = [], lanterns = [], lock = { id: 'court', x: 0, s: 261.3, y: 0, w: 15, d: 0.7, y0: -7, y1: H + 7, stop: 260.72, sockets: [{ n: 1, x: -2.6, y: 3.6 }, { n: 2, x: 0, y: 4.5 }, { n: 3, x: 2.6, y: 3.6 }] };
const CAP = [[3.02, 1.7], [2.72, 2.7], [2.3, 3.6], [1.95, 4.1]], at = n => spots[n], area = (id, name, color, hidden, home, test, blurb) => { const own = decks.filter(d => !d.area && test.test(d.name || '-road')); for (const d of own) d.area = id; const lo = k => min(...own.map(d => d[k] - (k === 'y' ? 3 : d.r))), hi = k => max(...own.map(d => d[k] + (k === 'y' ? 6 : d.r))); const x0 = lo('x'), x1 = hi('x'), s0 = lo('s'), s1 = hi('s'); areas.push({ id, name, color, hidden, layer: own[0].layer, x: (x0 + x1) / 2, s: (s0 + s1) / 2, w: x1 - x0, d: s1 - s0, y0: lo('y'), y1: hi('y'), home, blurb, decks: own }); };
area('road', 'The Stump Road', '#e8b45c', false, { x: 0, s: 0, y: 0 }, /^-road/, 'The old way through the wood, from the First Stump to Vesper');
area('granny', 'Grandmother Hollow', '#f29a5b', true, { x: 0, s: 21.4, y: 0.2 }, /^granny/, 'The oldest tree. Her door is a knot-hole, and she is hollow all the way down');
area('cellar', 'The Lantern Cellar', '#ffcf6a', true, { x: 0, s: 21.4, y: 0.2 }, /^cellar/, 'Somebody left the lamps burning under the roots');
area('low', 'The Low Road', '#6fc7b4', false, { x: 0, s: 67, y: 0 }, /^(drum|rafters|low |well$|well top)/, 'Mushroom drums and glowing roots beneath the stumps');
area('moonwell', 'The Moonwell', '#9fc4ff', true, { x: 0, s: 80.4, y: 3.4 }, /^(moonwell|well )/, 'A pool with the moon in it, where no moon can shine');
area('twin', 'Twin Hollow', '#d98a6a', false, { x: 0, s: 80.4, y: 3.4 }, /^twin/, 'Two trees grown into one, and sealed from inside');
area('terraces', 'The Pear Terraces', '#ffd98a', false, { x: 0, s: 35.4, y: 2.9 }, /^(pear|terrace|flute)/, 'Sunny shelves of glass pears, and a log that hums');
area('tilt', 'The Tilted Orchard', '#ff8f6b', false, { x: 1, s: 138.8, y: 2.7 }, /^(toll|tilt|press)/, 'Islands that only make sense upside down');
area('moonfall', 'Moonfall Hollow', '#b9a4ff', true, { x: 0, s: 205.4, y: 2.5 }, /^moonfall (step|sill|floor|lip)/, 'One shaft through all three layers of the wood');
area('choir', 'The Choir of Roots', '#7fd6c9', true, { x: 1, s: 138.8, y: 2.7 }, /^(rootway|arch|choir|gallery|strongbox|chimney)/, 'Root arches you walk from below, and a hall that sings');
area('larder', 'The Winter Larder', '#a8d8f0', true, { x: 0, s: 244.8, y: 0 }, /^larder/, 'What the wood put away for the cold');
area('meadow', 'The Moon Meadow', '#a7e08a', false, { x: 1, s: 138.8, y: 2.7 }, /^(canopy|meadow|pond)/, 'A field and a still pond on top of the leaves');
area('dish', 'The Listening Dish', '#8fe0c0', false, { x: 1, s: 138.8, y: 2.7 }, /^(roost|dish)/, 'A great leaf turned to the moon');
area('stars', 'The Constellation', '#c9b8ff', true, { x: 0, s: 191, y: 0 }, /^(star|comet|nest|moonfall top)/, 'Moon-ink wood. It holds only those who fall its way');
area('cradle', 'The Moth Cradle', '#ffc4dd', true, { x: 0, s: 244.8, y: 0 }, /^(high|cradle)/, 'Eight small beds, high over the orchard');
for (const d of decks) d.area ||= 'road';
const areaOf = Object.fromEntries(areas.map(a => [a.id, a]));

// Trees and umbrella trees near the way. The artist draws them exactly here; whatever looks like a shelf holds him.
{ let seed = 77; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const shelf = (of, x, s, y, r) => shelves.push({ of, x, s, y, r, side: 1, kind: 'shelf', layer: y < -5 ? 'root' : y > 18 ? 'canopy' : 'grove', area: 'road', soft: true });
  let i = 0; for (let s = -7; s < END + 26; s += 12.4, i++) for (const e of i % 2 ? [1] : [-1]) { const x0 = e * (10.8 + R() * 2.2), q = s + R() * 3, y = -0.6 + R() * 1.6, sc = 0.95 + R() * 0.25, big = i % 3 === 0, B = [[-1.3 - (big ? 0.9 : 0), 5.6, 0.8], [3.9, 6.6, -1.6], [8.6 + (big ? 0.9 : 0), 5.2, 0.4]], open = X => B.every(([by, L, bz]) => [0.3, 0.5, 0.7, 0.88, 1.02].every(u => decks.every(d => d.y > y + (by + 1.2) * sc || d.y < y + (by - 6) * sc || hypot(d.x - X + e * L * sc * u, d.s - q + e * bz * 1.1 * sc * u) > d.r + 1.2 * sc))), x = [0, 1.5, 3, 4.5, 6, 8].map(k => x0 + e * k).find(open); if (x === undefined || !(decks.every(d => d.layer === 'root' || hypot(d.x - x, d.s - q) > d.r + 2.9) && lifts.every(d => hypot(d.x - x, d.s - q) > d.r + 3) && walls.every(w => hypot(w.x - x, w.s - q) > max(w.w, w.d) / 2 + 3))) continue;
    const T = { id: 't' + isles.length, kind: 'tree', piece: big ? 'treeB' : 'treeA', x, s: q, y, scale: sc, yaw: e > 0 ? 0 : PI, boughs: B.map(([by, L, bz]) => ({ y: y + (by + 0.25) * sc, L: L * sc, e, bz: bz * 1.1 * sc })) }; isles.push(T); trunks.push({ of: T, x, s: q, r: 1.6 * sc, y0: y - 13 * sc, y1: y + 13 * sc });
    for (const b of T.boughs) for (const u of [0.4, 0.55, 0.7, 0.85, 1, 1.13]) shelf(T, x - e * b.L * u, q - e * b.bz * u, b.y + 0.6 * sc, sc); }
  const free = (x, s, y, r) => decks.every(d => abs(d.y - y) > 9 || hypot(d.x - x, d.s - s) > d.r + r) && walls.every(w => y > w.y1 + 4 || y < w.y0 - 6 || hypot(w.x - x, w.s - s) > max(w.w, w.d) / 2 + r);
  const cap = (x, s, y, k) => { const T = { id: 'u' + isles.length, kind: 'umbrella', piece: 'umbrella', x, s, y, scale: k, yaw: R() * 6 }; isles.push(T); for (const [cy, r] of CAP) shelf(T, x, s, y + cy * k, r * k); trunks.push({ of: T, x, s, r: 0.4 * k, y0: y - 6 * k, y1: y + 0.5 * k }); };
  for (let s = -10; s < END + 90; s += 7.5) for (const e of [-1, 1]) if (R() < 0.8) { const x = e * (24 + R() * 50), k = 1 + R() * 1.1, y = -5.5 + R() * 6 - abs(x) * 0.03; if (decks.some(d => abs(d.y - y) < 16 && hypot(d.x - x, d.s - s) < d.r + 5 * k + 1.5) || !free(x, s, y, 5 * k)) continue; cap(x, s, y, k); }
  for (const d of decks.filter(q => q.layer === 'canopy' && !q.ink)) for (let j = 0; j < 3; j++) { const a = R() * TAU, q = d.r + 6 + R() * 7, x = d.x + cos(a) * q, s = d.s + sin(a) * q, y = d.y - 4.5 - R() * 2.5; if (free(x, s, y, 4.5) && !isles.some(o => hypot(o.x - x, o.s - s) < 7 && abs(o.y - y) < 8)) cap(x, s, y, 0.8 + R() * 0.5); } }

// The three Great Lanterns: roots, grove and canopy. Vesper's court stays shut until all three burn.
const lantern = (n, name, areaId, deck, x, s) => lanterns.push({ n, name, area: areaId, x, s, y: at(deck).y, deck, layer: at(deck).layer, top: 60 });
lantern(1, 'The Root Lantern', 'choir', 'choir', 18, 164.5); lantern(2, 'The Orchard Lantern', 'tilt', 'tilt end', 26, 176.5); lantern(3, 'The Meadow Lantern', 'meadow', 'pond', -29, 146);
const mark = (id, name, hint, areaId, kind, x, s, y, o = {}) => marks.push({ id, name, hint, area: areaId, kind, x, s, y, ...o });
mark('power', 'The Yoke', 'Follow the stumps to the ring that hangs in the wood', 'road', 'story', 0, ALTAR, 0, { story: 1 });
lanterns.forEach(l => mark('light' + l.n, l.name, ['Under the stumps, in the hall where the roots sing', 'At the far end of the upside-down islands', 'In the middle of the pond on top of the leaves'][l.n - 1], l.area, 'story', l.x, l.s, l.y, { story: l.n + 1, light: l.n }));
mark('keeper', 'Vesper Wakes', 'The three lanterns open her court', 'road', 'story', 0, END, 0, { story: 5 });
const strayArea = { Wick: 'cellar', Tam: 'low', Dew: 'moonwell', Reed: 'terraces', Pip: 'tilt', Echo: 'choir', Comet: 'stars', Lull: 'cradle' }; strays.forEach((q, i) => mark('stray' + i, 'Moonlet ' + q.name, q.hint, strayArea[q.name], 'find', q.x, q.s, q.y, { stray: i }));
[['The Nook Core', 'On a small stump to the side of the high ledges', 'road'], ['The Mushroom Core', 'At the top of a big bounce', 'road'], ['The Strongbox Core', 'Behind cracked rock at the end of the root gallery', 'choir'], ['The Larder Core', 'On the top shelf of the Winter Larder', 'larder'], ['The Star Core', 'Between two moon-ink stars. Turn over beneath it', 'stars']].forEach(([n, h, a], i) => mark('core' + i, n, h, a, 'find', cores[i].x, cores[i].s, cores[i].y, { core: i }));
const feat = (id, name, hint, a, deck, up = 0) => mark(id, name, hint, a, 'feat', at(deck).x, at(deck).s, at(deck).y + up);
mark('tumble', 'Tumbler', 'Turn over three times before you touch wood', 'road', 'feat', 0, 124.6, 0, { need: 'power' }); feat('plumb', 'Straight Down Grandmother', 'Catch all three drops on the way down the hollow', 'granny', 'granny sill'); feat('sweep', 'Sweep the Cellar', 'Gather every silver drop on the cellar floor', 'cellar', 'cellar'); feat('seal', 'Break the Twin Seal', 'Burst the rotten log in Twin Hollow as a ball', 'twin', 'twin c'); feat('longfall', 'The Long Fall', 'Drop from the canopy to the roots without touching anything', 'moonfall', 'moonfall lip'); feat('quiet', 'Quiet the Choir', 'Beat both creatures in the singing hall', 'choir', 'choir'); feat('skim', 'Skim the Moon', 'Roll right across Stillmoon Pond without stopping', 'meadow', 'pond'); feat('puffs', 'Three Puffs High', 'Bounce on a Puffcap three times in a row', 'dish', 'dish');

// Anvils: ring one and he can pour himself back to it from the map.
const anvil = (id, name, x, s, y, a, side = 1) => { const deck = decks.filter(d => d.side === side && hypot(d.x - x, d.s - s) < d.r + 0.1 && abs(d.y - y) < 1.5).sort((p, q) => abs(p.y - y) - abs(q.y - y))[0]; anvils.push({ id, name, x, s, y: deck ? deck.y : y, side, area: a, deck }); };
anvil('first', 'First Stump', 2.5, -1.3, 0, 'road'); anvil('long', 'Long Stump', -2.7, 66, 0, 'road'); anvil('ring', 'Ring Stump', 2.7, 100.2, 0, 'road'); anvil('high', 'Turnover Stump', -2.6, 123.4, 0, 'road'); anvil('lamp', 'Lantern Stump', -2.7, 190.4, 0, 'road'); anvil('gate', 'Court Road', 2.7, 243.6, 0, 'road');
for (const [id, name, x, s, y, a] of [['granny', 'Grandmother’s Floor', -12.4, 25.4, -16, 'granny'], ['cellar', 'Cellar Porch', -20.2, 22.2, -16, 'cellar'], ['low', 'Low Fork', 0.6, 77.8, -16.2, 'low'], ['drums', 'Drum Porch', -27.6, 45.4, -15.6, 'low'], ['moonwell', 'Moonwell Porch', 12.2, 90.9, -16.2, 'moonwell'], ['twin', 'Twin Shelf', 15.6, 73.5, 3, 'twin'], ['terrace', 'Pear Terrace', 23, 45, 4.2, 'terraces'], ['toll', 'Toll Stump', 36.4, 138.8, 4.2, 'tilt'], ['moonfall', 'Moonfall Floor', -16.4, 203.9, -16, 'moonfall'], ['choir', 'Choir Porch', 9.6, 177.6, -16, 'choir'], ['larder', 'Larder Porch', 6.9, 233.2, -16, 'larder'], ['meadow', 'Canopy Landing', -6.1, 141, 21, 'meadow'], ['dish', 'Listening Dish', 24, 134, 23.6, 'dish'], ['nest', 'Comet Nest', -19, 191.4, 22.6, 'stars'], ['cradle', 'Moth Cradle', -2.9, 249.4, 24.4, 'cradle']]) anvil(id, name, x, s, y, a);

// Every special way between places, for the thread and the map. Ordinary jumps follow from the decks.
const pt = q => typeof q === 'string' ? { x: at(q).x, s: at(q).s, y: at(q).y, side: at(q).side } : { side: 1, ...q }, link = (a, b, how, need, two = false) => { links.push({ a: pt(a), b: pt(b), how, need, cost: how === 'lift' ? 3 : 2 }); if (two) links.push({ a: pt(b), b: pt(a), how, need, cost: 2 }); };
const sp = (s, side = 1) => { const d = decks.filter(q => q.side === side && q.area === 'road' && q.kind !== 'nook').sort((a, b) => abs(a.s - s) - abs(b.s - s))[0]; return { x: d.x, s: d.s, y: d.y, side }; };
link('granny step', 'granny floor', 'door', 'melt'); link('granny floor', 'granny sill', 'lift'); link('granny sill', 'granny step', 'door', 'melt'); link('cellar', 'cellar nook', 'door', 'ball', true); link('cellar', 'drum path', 'door', undefined, true); link('drum porch', 'rafters', 'coil'); link('drum porch', 'drum end', 'coil'); link('rafters', 'drum end', 'drop'); link('well', 'well top', 'lift'); link('well top', sp(67), 'drop'); link('moonwell porch', 'moonwell', 'door', 'melt', true); link('moonwell', 'twin porch', 'door', undefined, true); link('twin floor', 'twin sill', 'lift'); link('twin sill', 'twin c', 'door', 'ball'); link('twin c', 'twin floor', 'door', 'ball'); link('terrace', 'flute1', 'door', 'melt', true);
link('press porch', 'press', 'door', 'ball', true); link('tilt floor', 'tilt roof', 'flip', 'power'); link('tilt d', 'tilt end', 'flip', 'power'); link('moonfall step', 'moonfall floor', 'door', 'melt'); link('moonfall floor', 'moonfall sill', 'lift'); link('moonfall floor', 'moonfall lip', 'lift'); link('moonfall sill', 'moonfall step', 'door', 'melt'); link('moonfall lip', 'moonfall floor', 'drop'); link('moonfall floor', 'larder a', 'door', undefined, true); link('moonfall floor', 'rootway a', 'door', undefined, true); link('rootway', 'arch a', 'flip', 'power'); link('arch d', 'choir porch', 'flip', 'power'); link('choir porch', 'choir', 'door', undefined, true); link('choir', 'gallery a', 'door', undefined, true); link('gallery c', 'strongbox', 'door', 'strike', true); link('chimney', 'toll', 'lift'); link('larder porch', 'larder', 'door', 'melt', true); link('larder', 'larder top', 'lift'); link('larder top', sp(244.8), 'drop');
link(sp(138.8), 'canopy landing', 'flip', 'power'); link('canopy landing', sp(138.8), 'drop'); link('canopy landing', 'roost a', 'coil', 'float', true); link('star a', 'star b', 'flip', 'power', true); link('star c', 'star d', 'flip', 'power', true); link('star e', 'star f', 'flip', 'power', true); link('star g', 'comet nest', 'flip', 'power'); link('dish', 'toll', 'drop'); link('cradle', sp(252.6), 'drop'); link({ x: 0, s: ALTAR, y: 0 }, { x: 0, s: ALTAR, y: H, side: -1 }, 'flip', 'power', true);
for (const d of decks) if (d.kind === 'flip') { const o = decks.find(q => q.kind === 'receive' && abs(q.s - d.s) < 0.1); link({ x: d.x, s: d.s, y: d.y, side: d.side }, { x: o.x, s: o.s, y: o.y, side: o.side }, 'flip', 'power', true); }

// Arrow stones: each stands at the rim of a deck and points at the next step towards the road.
const sign = (from, to, label = 'The Stump Road') => { const a = at(from), b = typeof to === 'string' ? at(to) : to, l = hypot(b.x - a.x, b.s - a.s) || 1, nx = (b.x - a.x) / l, ns = (b.s - a.s) / l, k = a.r * 0.72; signs.push({ x: a.x + nx * k - ns * 1.1, s: a.s + ns * k + nx * 1.1, y: a.y, side: a.side, yaw: Math.atan2(nx, -ns), dx: nx, ds: ns, up: b.y - a.y, label, area: a.area }); };
for (const [a, b] of [['granny floor', { x: -14.1, s: 23.2, y: 0 }], ['granny step', sp(21.4)], ['cellar', 'cellar porch'], ['cellar porch', 'granny floor'], ['cellar nook', 'cellar'], ['drum path', 'drum porch'], ['rafters', 'drum end'], ['drum end', 'low road'], ['low road', 'low bend'], ['low bend', 'low fork'], ['low fork', 'well'], ['well', { x: 9.4, s: 69.2, y: 0 }], ['well top', sp(67)], ['moonwell porch', 'moonwell road'], ['moonwell road', 'low fork'], ['moonwell', 'twin porch'], ['twin porch', 'twin floor'], ['twin floor', { x: 25.2, s: 71.5, y: 3 }], ['twin c', 'twin b'], ['twin b', 'twin a'], ['twin a', sp(80.4)], ['terrace', 'pear b'], ['pear b', 'pear a'], ['pear a', sp(35.4)], ['pear crown', 'pear c'], ['pear c', 'pear d'], ['pear d', 'well top'], ['toll', 'toll d'], ['toll d', 'toll c'], ['toll c', 'toll b'], ['toll b', 'toll a'], ['toll a', sp(138.8)], ['tilt floor', 'tilt a'], ['press porch', 'tilt floor'], ['tilt end', 'tilt e'], ['tilt e', 'tilt f'], ['tilt f', 'tilt g'], ['tilt g', sp(191)], ['moonfall step', sp(205.4)], ['moonfall floor', { x: -19.4, s: 206, y: 0 }], ['choir', 'gallery a'], ['choir porch', 'choir'], ['gallery a', 'gallery b'], ['gallery b', 'gallery c'], ['gallery c', 'chimney'], ['chimney', { x: 37, s: 131, y: 4 }], ['larder', { x: 9.8, s: 243.4, y: 0 }], ['larder top', sp(244.8)], ['canopy landing', sp(138.8)], ['meadow', 'canopy landing'], ['pond', 'meadow'], ['meadow far', 'pond'], ['roost a', 'canopy landing'], ['dish', 'toll'], ['comet nest', 'nest path'], ['nest path', 'moonfall top'], ['moonfall top', 'moonfall lip'], ['cradle', sp(252.6)]]) sign(a, b);
const thickness = d => d.r > 5 ? 3 : d.r > 3 ? 2.2 : 1.7;
// The far side of each deck: the underside of a stump, the top of a bough. Ink has none.
export const bellies = decks.filter(d => !d.ink && d.kind !== 'bounce').map(d => ({ of: d, x: d.x, s: d.s, r: d.r * 0.93, y: d.y - d.side * thickness(d), side: -d.side, kind: 'belly', layer: d.layer, area: d.area, name: d.name, thick: thickness(d) }));
const surfaces = [...decks, ...bellies, ...shelves];
decks.forEach((d, i) => d.i = i);
export const fruit = [{ x: -2.8, s: END - 0.7, side: 1, where: 'left' }, { x: 2.8, s: END + 0.6, side: -1, where: 'upper right' }, { x: 0, s: END + 3.2, side: 1, where: 'far' }];

const inRoom = (q, p) => p.y > q.y0 && p.y < q.y1 && abs(p.x - q.x) < q.w / 2 && abs(p.s - q.s) < q.d / 2;
const local = (q, x, s) => { const dx = x - q.x, ds = s - q.s, c = cos(q.yaw), n = sin(q.yaw); return [dx * c + ds * n, -dx * n + ds * c]; };
function hits(q, x, s, y, m = 0.42) { if (y + 0.55 < q.y0 || y - 0.55 > q.y1) return false; const [u, v] = local(q, x, s); return abs(u) < q.w / 2 + m && abs(v) < q.d / 2 + m; }
function push(p, q) { if (!hits(q, p.x, p.s, p.y)) return false; const [u, v] = local(q, p.x, p.s), a = q.w / 2 + 0.42 - abs(u), b = q.d / 2 + 0.42 - abs(v), c = cos(q.yaw), n = sin(q.yaw); let nx, ns, k; if (a < b) { k = a; nx = c * Math.sign(u); ns = n * Math.sign(u); } else { k = b; nx = -n * Math.sign(v); ns = c * Math.sign(v); } p.x += nx * k; p.s += ns * k; const w = p.vx * nx + p.vs * ns; if (w < 0) { p.vx -= w * nx; p.vs -= w * ns; } return true; }
// Only the wood close to him is looked at each step.
function around(p) { const c = p.close; if (c && (c.x - p.x) ** 2 + (c.s - p.s) ** 2 < 4) return c.list; p.close = { x: p.x, s: p.s, list: surfaces.filter(d => hypot((d.x0 ?? d.x) - p.x, (d.s0 ?? d.s) - p.s) < d.r + 6) }; return p.close.list; }
const inTwin = q => hypot(q.x - 23.5, q.s - 71.5) < 6;
const near = (x, t, m) => x + clamp(t - x, -m, m);
export class Trail {
  constructor(event = () => {}) { this.event = event; this.reset(); }
  reset() { this.done = new Set(); this.rung = new Set(); this.lights = new Set(); this.seenAreas = new Set(['road']); this.area = areas[0]; this.atAnvil = null; this.pour = null; this.turns = this.puffs = this.skim = 0; this.topY = -99; this.t = this.runTime = this.deaths = this.hits = this.kills = 0; this.caught = new Set(); this.found = new Set(); this.broken = new Map(); this.saved = new Set(); this.visited = new Set(); this.room = null; this.path = []; this.drumHits = new Set(); this.reunion = false; this.owned = this.boss = this.won = false; this.lit = 0; this.checkpoint = decks[0]; this.safe = decks[0]; this.reached = 0; this.notice = ''; this.noticeT = 0; this.foes = foes.map((f, i) => ({ ...f, i, x: f.d.x + f.dx, s: f.d.s + f.ds, u: 0, yaw: 0, state: '', t: 0, side: f.d.side, seed: i * 1.7 })); this.revive(); this.move(); this.spawn(true); }
  revive(from = -1) { for (const f of this.foes) if (f.d.s > from) { f.dead = false; this.home(f); } }
  home(f) { f.x = f.d.x + f.dx; f.s = f.d.s + f.ds; f.u = f.kind === 'glim' ? 4.0 : 0; f.state = f.kind === 'glim' ? 'hang' : 'idle'; f.t = f.seed % 0.6; f.rest = 0.5; f.spin = 0; f.ring = 0; f.squash = 0; f.yaw = 0; }
  move() { for (const d of decks) if (d.mv) { const [ax, as, T, p] = d.mv, a = this.t * TAU / T + p, x = d.x0 + ax * sin(a), s = d.s0 + as * sin(a); d.vx = x - d.x; d.vs = s - d.s; d.x = x; d.s = s; } for (const b of bellies) if (b.of.mv) { b.x = b.of.x; b.s = b.of.s; b.vx = b.of.vx; b.vs = b.of.vs; b.mv = b.of.mv; } }
  spawn(full) {
    const d = full ? this.checkpoint : this.safe; if (full) { this.hp = 3; this.revive(d.s - 1); this.safe = d; }
    this.x = d.x; this.s = d.s - (full ? 0 : 0); this.side = d.side; this.y = d.y + this.side * HALF; this.yaw = PI; this.vx = this.vs = this.vy = this.phase = this.turn = this.cool = this.air = this.jumpQ = this.coyote = this.sleep = this.spinT = this.spinC = 0; this.inv = full ? 0.8 : 1.4; this.jumping = false; this.ground = d; this.form = 0; this.roll = 0; this.floated = false; this.floatT = 0; this.mode = 'run'; this.modeAge = this.age = 0; this.crossing = null; this.delay = 0; this.lock = null; this.a = 0; this.gust = null; this.queue = []; this.boss = d.kind === 'court' && this.owned;
    if (this.boss) this.plan();
  }
  say(text, time = 2) { this.notice = text; this.noticeT = time; }
  enter(m) { this.mode = m; this.modeAge = 0; }
  // --- Marks, anvils and lanterns
  mark(id) { if (this.done.has(id)) return; const m = marks.find(q => q.id === id); if (!m) return; this.done.add(id); this.event('mark', m); }
  story() { const open = marks.filter(m => m.story && !this.done.has(m.id)); if (!open.length) return []; if (open[0].story === 1) return [open[0]]; const l = open.filter(m => m.light); return l.length ? l : [open[0]]; }
  warp(id) { const a = anvils.find(q => q.id === id); if (!a || !this.rung.has(id) || this.mode !== 'run' || this.won) return false; this.pour = a; this.form = 1; this.vx = this.vs = this.vy = 0; this.boss = false; this.lock = this.gust = null; this.enter('pour'); this.event('pour', a); return true; }
  place(d, x = d.x, s = d.s) { this.x = x; this.s = s; this.side = d.side; this.y = d.y + d.side * HALF; this.ground = this.safe = d; this.vx = this.vs = this.vy = this.turn = this.air = this.jumpQ = this.coyote = 0; this.crossing = null; this.jumping = this.floated = false; this.locate(d); }
  locate(d) { const a = areaOf[d.area]; if (!a || a === this.area) return; const from = this.area; this.area = a; this.seenAreas.add(a.id); this.event('area', a, from); }
  // What lasts between visits, as plain data.
  save() { const at = [...this.broken.keys()]; return { v: 2, done: [...this.done], saved: [...this.saved].map(q => q.name), cores: [...this.found].map(q => cores.indexOf(q)), drops: [...this.caught].map(q => drops.indexOf(q)), rung: [...this.rung], areas: [...this.seenAreas], rooms: [...this.visited].map(q => q.id), lights: [...this.lights], owned: !!this.owned, reached: this.reached, plugs: at.filter(q => plugs.includes(q)).map(q => q.id), piles: at.filter(q => piles.includes(q)).map(q => q.id), check: decks.indexOf(this.checkpoint), anvil: this.last?.id || null, time: this.runTime }; }
  load(o) {
    try { if (!o || typeof o !== 'object') return false; const l = k => Array.isArray(o[k]) ? o[k] : [], put = (set, k, find) => l(k).forEach(v => { const q = find(v); if (q !== undefined && q !== null) set.add(q); }), id = (list, v) => list.find(q => q.id === v);
      this.reset(); put(this.done, 'done', v => id(marks, v)?.id); put(this.saved, 'saved', v => strays.find(q => q.name === v)); put(this.found, 'cores', v => cores[v]); put(this.caught, 'drops', v => drops[v]); put(this.rung, 'rung', v => id(anvils, v)?.id); put(this.seenAreas, 'areas', v => id(areas, v)?.id); put(this.visited, 'rooms', v => id(rooms, v)); put(this.lights, 'lights', v => [1, 2, 3].includes(v) ? v : null);
      for (const v of l('plugs')) { const q = id(plugs, v); if (q) this.broken.set(q, -99); } for (const v of l('piles')) { const q = piles[v]; if (q) this.broken.set(q, -99); }
      this.owned = o.owned === true; if (!this.owned) this.lights.clear(); else this.done.add('power'); for (const n of this.lights) this.done.add('light' + n); for (const q of this.saved) this.done.add('stray' + q.id); for (const q of this.found) this.done.add('core' + cores.indexOf(q)); this.last = id(anvils, o.anvil) || null; this.runTime = Number.isFinite(o.time) ? max(0, o.time) : 0;
      let d = Number.isInteger(o.check) ? decks[o.check] : null; if (!d || d.mv || d.ink || d.kind === 'bounce') d = this.last?.deck || decks[0]; if (!this.owned && (d.s > ALTAR || d.side < 0)) d = decks[0]; if (d.s === END && this.lights.size < 3) d = decks[0];
      this.reached = Number.isFinite(o.reached) ? clamp(o.reached, 0, this.owned ? END : ALTAR - 1) : 0; this.area = areaOf[d.area]; this.checkpoint = d; this.spawn(true); return true;
    } catch { this.reset(); return false; }
  }
  jump() { if (this.mode !== 'run' || this.sleep > 0 || this.pinned) return; if (!this.ground && !this.coyote && !this.floated && this.air > 0.12 && !this.turn && this.form !== 1) { this.floated = true; this.floatT = 1.8; this.form = 4; this.event('float'); return; } this.jumpQ = 0.145; }
  // Inside a knot-hole only the liquid shape fits.
  get pinned() { return this.form === 1 && plugs.some(q => q.kind === 'knot' && hits(q, this.x, this.s, this.y, 0.5)); }
  shape(n) { if (this.mode !== 'run' || this.sleep > 0 || this.pinned) return; this.form = this.form === n ? 0 : n; this.event('morph', this.form); }
  spin() { if (this.mode !== 'run' || this.sleep > 0 || this.spinC > 0 || this.pinned) return; if (this.form) { this.form = 0; this.event('morph', 0); } this.spinT = 0.34; this.spinC = 0.58; this.event('spin'); }
  flip() {
    if (this.mode !== 'run' || this.cool > 0 || this.sleep > 0 || this.pinned) return; if (!this.owned) return;
    const g = this.ground; this.crossing = g && g.kind !== 'belly' && decks.some(d => d.side !== g.side && abs(d.s - g.s) < 0.1 && abs(d.x - g.x) < 0.1 && (d.y - g.y) * g.side > 0) ? g : null;
    this.turns++; this.side *= -1; this.jumping = false; this.ground = null; this.air = this.coyote = this.jumpQ = 0; this.cool = 0.36; this.turn = 0.46; this.form = 0; this.floated = false; this.vy = -this.side * max(3.8, -this.side * this.vy * 0.5); this.event('flip');
  }
  // A fall or a thorn costs one cell and puts him back on the last thing he stood on.
  slip(kind) { if (this.mode !== 'run') return; this.hp--; this.hits++; this.enter('lost'); this.full = this.hp <= 0; if (this.full) this.deaths++; this.event('lost', kind); }
  hurt(dx, ds) {
    if (this.inv > 0 || this.mode !== 'run') return false; this.hp--; this.hits++; if (this.hp <= 0) { this.deaths++; this.full = true; this.enter('lost'); this.event('lost', 'melt'); return true; }
    const l = hypot(dx, ds) || 1; this.vx = dx / l * 6.4; this.vs = ds / l * 6.4; this.vy = 6 * this.side; this.ground = null; this.jumping = false; this.coyote = 0; this.stun = 0.22; this.inv = 1.6; if (this.form) this.form = 0; this.event('hurt'); return true;
  }
  arrive(d, impact) {
    if (this.turns > 2 && this.owned) this.mark('tumble'); if (this.side > 0 && this.topY - this.y > 30) this.mark('longfall'); this.turns = this.puffs = 0; this.topY = -99; this.locate(d);
    this.ground = d; this.floated = false; if (this.form === 4) { this.form = 0; this.event('morph', 0); } this.vy = this.air = 0; this.jumping = false; if (this.crossing) { this.crossing = null; this.delay = 0.16; } if (impact > 4) this.event('land', min(1, impact / 16));
    if (d.drum !== undefined) { this.drumHits.add(d.drum); const n = this.drumHits.size; if (n === 4) this.drumHits.clear(); this.vy = n === 4 ? 21.5 : d.power; this.ground = null; this.coyote = 0; d.hit = this.t; this.floated = false; this.event(n === 4 ? 'drums' : 'drum', d); this.event('bounce', d); return; }
    this.drumHits.clear(); if (d.kind === 'bounce') { this.vy = 15.2 * this.side; this.ground = null; this.coyote = 0; d.hit = this.t; this.event('bounce', d); return; }
    if (d.kind !== 'nook' && !d.mv && d.kind !== 'shelf' && d.r > 1.2) this.safe = d;
    if (d.cp === 2) { if (this.checkpoint !== d) { const h = this.hp; this.checkpoint = d; this.hp = 3; this.event('checkpoint', h < 3); } } else if (d.cp && d.s <= this.reached && this.checkpoint.cp === 2) this.checkpoint = d;
    if (d.cp === 1 && d.s > this.reached) { this.reached = d.s; this.checkpoint = d; const h = this.hp; this.hp = 3; this.event('checkpoint', h < 3); }
    if (d.kind === 'receive' && d.s > this.reached + 1) { const m = decks.find(q => q.cp === 1 && abs(q.s - d.s) < 0.1); if (m) { this.reached = m.s; this.checkpoint = m; this.hp = 3; this.event('checkpoint'); } }
    if (d.s === END && !this.boss && this.owned) { this.boss = true; this.checkpoint = court; this.hp = 3; this.age = 0; this.plan(); this.event('boss'); }
  }
  // Vesper: some gusts, then she looks for a pear to feed.
  plan() { this.age = 0; this.lock = null; this.a = 0; this.gust = null; this.pause = 1.5; this.queue = Array.from({ length: max(0, ([0, 2, 4][this.lit] ?? 0) - (this.lit ? this.saved.size >> 2 : 0)) }, () => 1); }
  vesper(dt) {
    if (!this.boss || this.won) return; this.age += dt; if (this.pause > 0) { this.pause -= dt; return; }
    if (this.gust) { const g = this.gust; g.t += dt; if (g.t >= g.lead && !g.fired) { g.fired = true; this.event('gust', g); }
      if (g.fired && !g.hit && g.t < g.lead + 0.5) { const f = (g.t - g.lead) / 0.5, front = END + 7 - f * 14; if (abs(this.s - front) < 1.5 && (this.y - floorY(g.side)) * g.side < 2.7) { g.hit = true; this.hurt(0, -1); } }
      if (g.t > g.lead + 0.85) { this.gust = null; if (!this.queue.length) this.pause = 0.7; } return; }
    if (this.queue.length) { this.queue.pop(); this.gust = { side: this.side, t: 0, lead: (this.lit > 1 ? 0.92 : 1.15) + 0.03 * this.saved.size }; this.event('warn', this.gust); return; }
    const f = fruit[this.lit], r = hypot(this.x - f.x, this.s - f.s), inside = this.ground && this.side === f.side && r < 1.68, lead = [1.35, 1.15, 0.98][this.lit];
    if (!this.lock) { this.a = inside ? clamp(this.a + dt / (0.42 - 0.025 * this.saved.size)) : max(0, this.a - 4 * dt); if (this.a >= 1) { this.lock = { ...f, lead, t: 0 }; this.event('lock'); } return; }
    const k = this.lock; k.t += dt; if (k.t >= lead && !k.fired) { k.fired = true; this.event('dust'); }
    if (k.t >= lead + 0.48 && !k.hit) { k.hit = true;
      if (this.side !== f.side && (this.y - floorY(f.side)) * f.side > 2.3) { this.lit++; this.event('lit', this.lit); if (this.lit === 3) { this.won = true; this.lock = null; this.form = 0; this.enter('dawn'); this.event('won'); this.mark('keeper'); return; } k.won = true; }
      else { this.sleep = 0.55; this.event('sleep'); this.say('Too late. Flip the moment the ring turns gold.', 2); } }
    if (k.t > lead + 1.1) { const w = k.won; this.lock = null; this.a = 0; if (w) this.plan(); }
  }
  creatures(dt) {
    const p = this, u = (this.y - floorY(this.side)) * this.side - HALF;
    for (const f of this.foes) {
      f.t += dt; if (f.dead) continue; const away = hypot(f.d.s - p.s, f.d.x - p.x, (f.d.y - p.y) * 1.4); if (away > 20) { if (away > 26 && f.state !== 'idle' && f.state !== 'hang') this.home(f); continue; }
      const d = f.d, dx = p.x - f.x, ds = p.s - f.s, r = hypot(dx, ds), same = p.side === f.side, pu = (p.y - d.y) * f.side - HALF, on = same && hypot(p.x - d.x, p.s - d.s) < d.r + 0.4 && pu < 3, go = st => { f.state = st; f.t = 0; };
      const face = (rate = 7) => { const w = Math.atan2(dx, -ds), e = Math.atan2(sin(w - f.yaw), cos(w - f.yaw)); f.yaw += e * min(1, dt * rate); };
      if (f.kind === 'burr') {
        f.speed = 0;
        if (f.state === 'idle') { face(on ? 7 : 2); if (on) { f.rest -= dt; if (f.rest <= 0) { go('wind'); this.event('wind', f); } } }
        else if (f.state === 'wind') { face(3); if (f.t > 0.78) { const l = r || 1; f.hx = dx / l; f.hs = ds / l; f.yaw = Math.atan2(f.hx, -f.hs); go('roll'); this.event('roll', f); } }
        else if (f.state === 'roll') { f.x += f.hx * 8.4 * dt; f.s += f.hs * 8.4 * dt; f.spin += 8.4 / 0.5 * dt; if (hypot(f.x - d.x, f.s - d.s) > d.r - 0.5) { const q = hypot(f.x - d.x, f.s - d.s); f.x = d.x + (f.x - d.x) / q * (d.r - 0.52); f.s = d.s + (f.s - d.s) / q * (d.r - 0.52); go('dizzy'); this.event('dizzy', f); } }
        else if (f.state === 'dizzy') { if (f.t > 1.9) { go('idle'); f.rest = 0.55; } }
      } else if (f.kind === 'glim') {
        const hx = d.x + f.dx, hs = d.s + f.ds;
        if (f.state === 'hang') { f.x = hx; f.s = hs; f.u = 4.0; if (same && hypot(p.x - hx, p.s - hs) < 4.4 && f.t > 0.9 && pu < 3) { go('peek'); this.event('peek', f); } }
        else if (f.state === 'peek') { face(9); if (f.t > 0.55) { f.x1 = p.x + p.vx * 0.22; f.s1 = p.s + p.vs * 0.22; const l = hypot(f.x1 - hx, f.s1 - hs) || 1; f.x2 = f.x1 + (f.x1 - hx) / l * 2.6; f.s2 = f.s1 + (f.s1 - hs) / l * 2.6; f.yaw = Math.atan2(f.x1 - hx, -(f.s1 - hs)); go('dive'); this.event('dive', f); } }
        else if (f.state === 'dive') { const k = f.t / 0.86, q = 1 - k; f.x = q * q * hx + 2 * q * k * f.x1 + k * k * f.x2; f.s = q * q * hs + 2 * q * k * f.s1 + k * k * f.s2; f.u = q * q * 4.0 + 2 * q * k * -1.15 + k * k * 2.3; if (k >= 1) go('rise'); }
        else if (f.state === 'rise') { const k = smooth(f.t / 1.5); f.x = f.x2 + (hx - f.x2) * k; f.s = f.s2 + (hs - f.s2) * k; f.u = 2.3 + 1.7 * k; f.yaw = Math.atan2(hx - f.x2, -(hs - f.s2)); if (k >= 1) go('hang'); }
      } else if (f.kind === 'puff') {
        f.squash = max(0, f.squash - dt * 2.6);
        if (f.state === 'idle') { face(on ? 5 : 1.5); if (on) { f.rest -= dt; if (f.rest <= 0) { go('swell'); this.event('swell', f); } } }
        else if (f.state === 'swell') { face(3); if (f.t > 0.95) { go('slam'); f.ring = 0.5; f.struck = false; this.event('slam', f); } }
        else if (f.state === 'slam') { if (f.t > 0.36) { go('idle'); f.rest = 1.35; } }
        if (f.ring) { f.ring += 7.2 * dt; if (!f.struck && same && abs(r - f.ring) < 0.34 && pu < 0.5 && pu > -0.4 && this.ground === d) { f.struck = true; this.hurt(dx, ds); } if (f.ring > d.r + 1.2) f.ring = 0; }
      } else if (f.kind === 'loop') {
        const look = same && ds > -9 && ds < 9 && abs(dx) < 6;
        if (f.state === 'idle') { face(5); if (look) { f.rest -= dt; if (f.rest <= 0) { go('aim'); this.event('aim', f); } } }
        else if (f.state === 'aim') { if (f.t < 0.62) face(9); if (f.t > 0.95) { f.hx = sin(f.yaw); f.hs = -cos(f.yaw); f.struck = false; go('shot'); this.event('silk', f); } }
        else if (f.state === 'shot') { const along = dx * f.hx + ds * f.hs, off = abs(dx * f.hs - ds * f.hx), reach = min(13, f.t * 60); if (!f.struck && same && f.t < 0.5 && along > 0.5 && along < reach && off < 0.46 && pu < 1.05 && pu > -1 && this.form !== 1) { f.struck = true; this.hurt(f.hs, -f.hx); } if (f.t > 0.75) { go('idle'); f.rest = 1.25; } }
      }
      // Meeting him
      if (p.mode !== 'run' || !same) continue; const fu = f.u, top = { burr: 0.95, glim: 0.55, puff: 1.15, loop: 1.25 }[f.kind], wide = { burr: 0.88, glim: 0.8, puff: 0.95, loop: 0.8 }[f.kind], gap = pu - fu;
      if ((p.spinT > 0 || p.form === 3 && hypot(p.vx, p.vs) > 6) && r < wide + 0.95 && gap > -1.7 && gap < top + 0.5) { if (f.kind === 'burr' && (f.state === 'idle' || f.state === 'wind')) { if (f.state !== 'dizzy') { go('dizzy'); this.event('clang', f); } } else this.beat(f); continue; }
      if (r < wide && gap > -0.9 && gap < top) {
        const falling = p.vy * p.side < -1.5 && gap > top * 0.42;
        if (falling && f.kind === 'puff') { p.vy = 13.4 * p.side; p.ground = null; p.jumping = false; p.coyote = 0; f.squash = 1; f.rest = 1.2; if (f.state === 'swell') go('idle'); this.event('bounce', f); }
        else if (falling && (f.kind !== 'burr' || f.state === 'dizzy')) { p.vy = 9.2 * p.side; p.ground = null; p.jumping = true; p.coyote = 0; this.beat(f); }
        else if (f.kind === 'burr' ? f.state !== 'dizzy' : f.kind === 'glim' ? f.state === 'dive' : f.kind === 'loop' ? false : f.state !== 'idle' || f.rest < 1) this.hurt(dx, ds);
        if ((f.kind === 'puff' || f.kind === 'loop' || f.state === 'dizzy') && !falling && r > 0.01) { const m = (wide - r) * min(1, dt * 14); p.x += dx / r * m; p.s += ds / r * m; }
      }
    }
  }
  beat(f) { f.dead = true; f.state = 'dead'; f.t = 0; f.ring = 0; this.kills++; this.event('beat', f); }
  finishGift() { const d = decks.find(q => q.s === ALTAR && q.side < 0); this.x = d.x; this.s = d.s; this.side = -1; this.y = d.y - HALF; this.yaw = PI; this.form = 0; this.ground = d; this.safe = d; this.turn = 0; this.vy = this.vx = this.vs = 0; this.enter('run'); this.inv = 0.6; this.event('worn'); this.mark('power'); }
  step(dt, input) {
    this.t += dt; this.modeAge += dt; this.noticeT = max(0, this.noticeT - dt); this.move();
    if (this.mode === 'lost') { for (const f of this.foes) f.t += dt; if (this.modeAge > (this.full ? 0.95 : 0.6)) { this.spawn(this.full); this.event('return', this.full); } return; }
    if (this.mode === 'pour') { const a = this.pour; if (this.modeAge >= 0.45 && this.modeAge - dt < 0.45) { this.place(a.deck, a.x + (a.deck.x - a.x) * 0.5, a.s + (a.deck.s - a.s) * 0.5); this.form = 1; this.checkpoint = a.deck; this.path = []; } if (this.modeAge > 0.9) { this.form = 0; this.inv = 0.8; this.enter('run'); this.event('poured', a); } return; }
    if (this.mode === 'gift') { // He floats up, melts, is ringed, and falls the wrong way.
      const t = this.modeAge, d = altar, g = smooth(t / 0.9), ease = q => q * q; this.x = this.gx + (d.x - this.gx) * g; this.s = this.gs + (d.s - this.gs) * g; const rise = smooth((t - 1.05) / 1.7), fall = clamp((t - 4.35) / 0.5);
      this.y = HALF + rise * (H / 2 - HALF) + 0.05 * sin(t * 3) * rise * (1 - fall) + ease(fall) * (H / 2 - HALF); const was = this.form; this.form = t > 2.35 && t < 3.55 ? 3 : 0; if (was !== this.form) this.event('morph', this.form); this.yaw = this.gyaw + (Math.round((this.gyaw - 0) / TAU) * TAU - this.gyaw) * smooth(t / 1.0) + TAU * smooth((t - 3.5) / 1.0); this.side = t > 4.35 ? -1 : 1; this.vy = 0;
      for (const [k, at] of [['stir', 0.9], ['lift', 1.1], ['melt', 2.35], ['clasp', 3.3], ['born', 3.55], ['snap', 4.35], ['bang', 4.85]]) if (t >= at && t - dt < at) this.event(k); if (t >= GIFT) this.finishGift(); return; }
    if (this.won && !this.reunion && this.saved.size === strays.length && this.modeAge > 2.2) { this.reunion = true; this.event('reunion'); }
    if (this.won) { this.turn = max(0, this.turn - dt); this.yaw += Math.atan2(sin(-this.yaw), cos(this.yaw)) * min(1, dt * 5); this.y = near(this.y, floorY(this.side) + HALF * this.side, dt * 18); this.vx = this.vs = this.vy = 0; this.ground = this.checkpoint; return; }
    this.runTime += dt; for (const k of ['cool', 'turn', 'sleep', 'jumpQ', 'coyote', 'delay', 'inv', 'spinT', 'spinC', 'stun']) this[k] = max(0, (this[k] || 0) - dt);
    if (this.ground) { this.coyote = 0.106; if (this.ground.mv) this.x += this.ground.vx, this.s += this.ground.vs; }
    if (this.jumpQ && this.coyote && !this.sleep) { if (this.form === 1) this.shape(1); this.vy = (this.form === 2 ? 13 : this.form === 3 ? 8.2 : 9.6) * this.side; this.ground = null; this.coyote = this.jumpQ = 0; this.jumping = true; this.event('jump'); }
    const mag = hypot(input.x, input.s), sp = (this.sleep ? 0 : [7, 6.2, 5.7, 9, 6][this.form]) / max(1, mag), acc = (this.stun ? 5 : this.ground ? this.form === 3 ? 28 : 70 : 33) * dt, bridge = this.crossing, launch = this.ground && this.owned && ['flip', 'gift'].includes(this.ground.kind) && bushes.some(h => h.side === this.side && h.s > this.ground.s && h.s < this.ground.s + this.ground.r + 4);
    const fwd = launch && input.s > 0 ? min(input.s * sp, max(0, (this.ground.s + this.ground.r - 1.2 - this.s) * 7)) : input.s * sp;
    this.vx = near(this.vx, input.x * sp * (bridge ? 0.38 : 1), acc); this.vs = near(this.vs, fwd * (bridge ? 0.165 : this.delay > 0 ? 0.47 : 1), acc);
    const speed = hypot(this.vx, this.vs); if (speed > 0.15 && !this.stun) { const w = Math.atan2(this.vx, -this.vs) - this.yaw; this.yaw += Math.atan2(sin(w), cos(w)) * -Math.expm1(-dt * 21); this.roll += dt * speed / 0.46; if (this.ground) this.phase += speed * dt * TAU / (1.12 + 1.55 * min(1, speed / 7)); }
    this.x += this.vx * dt; this.s += this.vs * dt;
    if (this.boss) { const r = hypot(this.x, this.s - END); if (r > 5.96) { this.x *= 5.96 / r; this.s = END + (this.s - END) * 5.96 / r; } }
    if (!this.owned && this.s > ALTAR + 0.4) { this.s = ALTAR + 0.4; if (this.y < -4) this.shut = this.t; }
    if (this.lights.size < 3 && this.s > lock.stop) { this.s = lock.stop; this.vs = min(0, this.vs); this.barred = this.t; }
    this.solid();
    // A low bough lets only liquid through (or a very high jump).
    for (const q of roots) if (q.side === this.side && abs(this.s - q.s) < 0.86) { const u = (this.y - q.y) * q.side - HALF; if (u < 1.75 && u > -2 && abs(this.x) < 6 && this.form !== 1) { this.s = this.s < q.s ? q.s - 0.86 : q.s + 0.86; this.vs = 0; this.bough = this.t; } }
    this.vy -= 26 * this.side * (this.jumping || this.vy * this.side < 0 ? 1 : 1) * dt; if (this.form === 4) { this.floatT -= dt; if (this.vy * this.side < -1.7) this.vy = -1.7 * this.side; if (this.floatT <= 0) { this.form = 0; this.event('morph', 0); } }
    // Stacked logs: only a rolling ball knocks them flying.
    for (const q of piles) if (!this.broken.has(q) && q.side === this.side && abs(this.s - q.s) < 0.95 && abs(this.x - q.x) < q.r + 1.2 && (this.y - q.y) * q.side > -1.5 && (this.y - q.y) * q.side < 5.6) { if (this.form === 3 && hypot(this.vx, this.vs) > 4.2) { this.broken.set(q, this.t); this.event('smash', q); } else { this.s = this.s < q.s ? q.s - 0.95 : q.s + 0.95; if ((q.s - this.s) * this.vs > 0) this.vs = 0; this.blocked = this.t; } }
    for (const l of lifts) if (this.side > 0 && hypot(this.x - l.x, this.s - l.s) < l.r && this.y > l.y0 - 0.5 && this.y < l.y1 + 1.2) { if (this.riding !== l) { this.riding = l; this.event('rise', l); } this.vy = near(this.vy, clamp((l.y1 + HALF - this.y) * 5, -3, 12), 95 * dt); this.ground = null; this.floated = false; this.lifted = 0.25; } else if (this.riding === l) this.riding = null;
    this.lifted = max(0, (this.lifted || 0) - dt); this.vy = clamp(this.vy, -27, 27); const y0 = this.y;
    this.y += this.vy * dt; let hit = null; if (this.lifted) this.topY = this.y; else this.topY = max(this.topY, this.y); this.body();
    // Heads knock on whatever is built the other way up.
    if (this.vy * this.side > 0) for (const d of around(this)) if (d.side !== this.side && !d.soft && (this.s - d.s) ** 2 + (this.x - d.x) ** 2 < (d.r * 0.96) ** 2) { const a = (d.y - y0) * this.side - HALF, b = (d.y - this.y) * this.side - HALF; if (a >= -0.05 && b < 0) { this.y = d.y - this.side * HALF; this.vy = 0; } }
    for (const d of around(this)) if (d.side === this.side && (this.s - d.s) ** 2 + (this.x - d.x) ** 2 <= (d.r + (d.kind === 'bounce' ? 0.32 : 0.2)) ** 2) { const u = (this.y - d.y) * d.side - HALF; if (u <= 0.0001 && u >= (this.ground === d ? -0.2 : min(-0.09, this.vy * this.side * dt - 0.06)) && this.side * this.vy <= 0 && (!hit || d.y * d.side > hit.y * d.side)) hit = d; }
    if (hit) { const v = -this.vy * this.side; this.y = hit.y + this.side * HALF; this.arrive(hit, v); } else { this.ground = null; this.air += dt; }
    if (!this.owned && hit?.kind === 'gift' && hypot(this.x - hit.x, this.s - hit.s) < 1.9) { this.owned = true; this.checkpoint = hit; this.reached = hit.s; this.hp = 3; this.gx = this.x; this.gs = this.s; this.gyaw = this.yaw; this.vx = this.vs = this.jumpQ = this.form = 0; this.enter('gift'); this.event('gift'); return; }
    for (const q of drops) if (!this.caught.has(q)) { const c = place(q); if (abs(c[1] - this.s) < 2 && (this.x - c[0]) ** 2 + (this.s - c[1]) ** 2 + (this.y - c[2]) ** 2 < 1.5) { this.caught.add(q); this.event('drop', c); if (q.d === spots['granny sill'] && drops.every(o => o.d !== q.d || this.caught.has(o))) this.mark('plumb'); if (q.d === spots.cellar && drops.every(o => o.d !== q.d || this.caught.has(o))) this.mark('sweep'); } }
    for (const q of cores) if (!this.found.has(q) && (this.x - q.x) ** 2 + (this.s - q.s) ** 2 + (this.y - q.y) ** 2 < 2.1) { this.found.add(q); this.event('core', q); this.mark('core' + cores.indexOf(q)); }
    for (const q of strays) if (!this.saved.has(q) && (this.x - q.x) ** 2 + (this.s - q.s) ** 2 + (this.y - q.y) ** 2 < 2.6) { this.saved.add(q); this.event('stray', q); this.mark('stray' + q.id); }
    if (this.owned) for (const l of lanterns) if (!this.lights.has(l.n) && (this.x - l.x) ** 2 + (this.s - l.s) ** 2 < 4.4 && abs(this.y - l.y - HALF) < 2) { this.lights.add(l.n); this.event('light', l.n); this.mark('light' + l.n); if (this.lights.size === 3) this.event('unlock'); }
    { const a = this.ground && anvils.find(q => q.side === this.side && (this.x - q.x) ** 2 + (this.s - q.s) ** 2 < 1.9 && abs(this.y - q.y - HALF * q.side) < 0.6) || null; if (a && a !== this.atAnvil) { const first = !this.rung.has(a.id); this.rung.add(a.id); this.last = a; this.checkpoint = a.deck; this.hp = 3; this.event('anvil', a, first); } if (a || this.ground) this.atAnvil = a; }
    if (this.form === 3 && this.ground === spots.pond && hypot(this.vx, this.vs) > 5) { this.skim += hypot(this.vx, this.vs) * dt; if (this.skim > 15) this.mark('skim'); } else if (this.ground) this.skim = 0;
    { const r = rooms.find(q => q.closed && inRoom(q, this)) || rooms.find(q => inRoom(q, this)) || null; if (r !== this.room) { this.room = r; if (r && !this.visited.has(r)) { this.visited.add(r); this.event('enter', r); } } }
    { const l = this.path[0]; if (!l || (l[0] - this.x) ** 2 + (l[1] - this.s) ** 2 + (l[2] - this.y) ** 2 > 0.12) { this.path.unshift([this.x, this.s, this.y, this.side]); if (this.path.length > 90) this.path.pop(); } }
    if (this.y < LOW || this.y > HIGH) { this.slip('fall'); return; }
    for (const h of bushes) if (h.side === this.side || h.k > 2) if (abs(this.s - h.s) < 1.3 && abs(this.x - h.x) < 9 && (this.y - floorY(h.side)) * h.side < h.top && (this.y - floorY(h.side)) * h.side > -3.4) { this.slip('thorn'); return; }
    const k0 = this.kills, v0 = this.vy * this.side; this.creatures(dt);
    if (this.kills > k0 && this.foes.every(q => q.d !== spots.choir || q.dead) && this.area.id === 'choir') this.mark('quiet');
    if (!this.ground && v0 < 0 && this.vy * this.side > 11 && this.foes.some(f => f.kind === 'puff' && !f.dead && hypot(f.x - this.x, f.s - this.s) < 2) && ++this.puffs > 2) this.mark('puffs'); if (this.mode === 'run') this.vesper(dt);
  }
  // Wood is solid all the way through: near the top of a rim he is pulled up on to it, lower down he is kept outside.
  body() {
    let pushed = 0;
    for (const d of around(this)) { if (d.side !== this.side || d.ink || d.kind === 'bounce' || this.ground === d) continue; const dx = this.x - d.x, ds = this.s - d.s, q = dx * dx + ds * ds, R = d.r + 0.2; if (q >= R * R) continue;
      const u = (this.y - d.y) * d.side - HALF, thick = d.thick || thickness(d); if (u > -0.02 || u < -min(thick, 0.85) - 1.2) continue; const v = this.vy * this.side;
      if (u > -0.62 && v <= (d.soft ? 0.5 : 3)) { this.y = d.y + d.side * (HALF + 0.00005); if (v > -0.01) this.vy = -0.01 * this.side; continue; }
      if (d.soft) continue; const l = Math.sqrt(q); if (l < d.r - 0.75 || l < 0.01) continue; if (pushed++) { this.y = d.y + d.side * (HALF + 0.00005); this.vy = -0.01 * this.side; return; } this.x = d.x + dx / l * R; this.s = d.s + ds / l * R; const w = (this.vx * dx + this.vs * ds) / l; if (w < 0) { this.vx -= w * dx / l; this.vs -= w * ds / l; } }
  }
  // Walls push him out sideways. A knot lets liquid through, a rolling ball bursts logs, a strike cracks rock.
  solid() {
    for (const w of walls) push(this, w); for (const w of trunks) if (this.y > w.y0 && this.y < w.y1) { const dx = this.x - w.x, ds = this.s - w.s, l = hypot(dx, ds), r = w.r + 0.42; if (l < r && l > 0.001) { this.x = w.x + dx / l * r; this.s = w.s + ds / l * r; } }
    for (const q of plugs) { if (this.broken.has(q) || !hits(q, this.x, this.s, this.y, 0.95)) continue; if (q.kind === 'knot' && this.form === 1) continue; if (q.kind === 'log' && this.form === 3 && hypot(this.vx, this.vs) > 4.2 || q.kind === 'rock' && this.spinT > 0) { this.broken.set(q, this.t); this.event('smash', q); if (q.kind === 'log' && inTwin(q)) this.mark('seal'); continue; } if (push(this, q)) this.nudge = { q, t: this.t }; }
  }
  objective() {
    if (this.won || this.mode === 'gift') return '';
    const d = this.ground || this.safe;
    if (this.boss) { if (this.gust) return this.side === this.gust.side ? 'Flip away from the gold side' : 'Stay here until the gust passes'; if (this.lock && !this.lock.hit) return this.side === this.lock.side ? 'Flip now' : 'Stay clear of the pollen'; if (this.queue.length || this.pause > 0) return 'Watch her wings'; const f = fruit[this.lit]; return this.side !== f.side ? 'Flip to the ' + (f.side > 0 ? 'stumps' : 'boughs') : 'Stand in the ring by the ' + f.where + ' pear'; }
    { const at = q => q.side === this.side && abs(q.y - this.y) < 5 && abs((q.x || 0) - this.x) < 8 && q.s > this.s - 0.3 && q.s < this.s + 5.4; if (roots.some(at)) return 'Turn to liquid and slide under'; if (piles.some(q => at(q) && !this.broken.has(q))) return 'Turn into a ball and smash through'; if (!(this.owned && d && launchAhead(d, this.side)) && decks.some(q => q.ledge && q.side === this.side && q.s > this.s && q.s < this.s + 9 && (q.y - (d ? d.y : 0)) * this.side > 1.7)) return 'Turn into a spring and jump up'; }
    if (this.nudge && this.t - this.nudge.t < 0.5) return { knot: 'Turn to liquid and slip through the knot-hole', log: 'Turn into a ball and smash through', rock: 'Strike the cracked rock' }[this.nudge.q.kind];
    if (this.shut && this.t - this.shut < 1) return 'The brambles go all the way down'; if (this.side < 0 && !this.ground && this.y > 12) return this.y > 23 ? 'Flip now to land on the leaves' : 'Falling up'; if (this.room && this.room.closed) return this.room.name; if (d && d.layer !== 'grove') return d.layer === 'root' ? 'Find a hollow tree or rising spores to climb out' : 'Step off an edge to drop back to the stumps';
    if (this.barred && this.t - this.barred < 1.5) return 'Her court is shut. ' + this.lights.size + ' of 3 Great Lanterns are lit';
    if (!this.owned) return this.s < 5 ? 'Jump across the stumps' : this.s > 70 && this.s < 75 ? 'Bounce on the mushroom' : this.s > 95 ? 'The way is shut. Reach for the ring' : 'Follow the silver drops';
    if (d && launchAhead(d, this.side)) return 'Flip before the thorns'; return this.lights.size < 3 ? 'Light the Great Lanterns. Their beams show the way' : 'The court is open. Go to Vesper';
  }
}
export const launchAhead = (d, side) => ['flip', 'gift'].includes(d.kind) && bushes.some(h => h.side === side && h.s > d.s && h.s < d.s + d.r + 4);
export function place(q) { if (q.d) return [q.d.x + q.dx, q.d.s + q.ds, q.d.y + q.d.side * q.u]; const [a, b, k] = q.at, y = a.y + (b.y - a.y) * k; return [a.x + (b.x - a.x) * k, a.s + (b.s - a.s) * k, y + (b.side || 1) * q.u]; }
Trail.decks = decks; Trail.bounce = decks.find(d => d.kind === "bounce");
Trail.parts = { walls, plugs, rooms, lifts, strays, spots, bellies, areas, marks, anvils, links, signs, isles, shelves, trunks, lanterns, lock, piles, decks, fruit, bushes, roots, launchAhead, drops, cores, H, HALF, END, ALTAR };
