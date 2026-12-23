// Everything that stands in the streets, as plain numbers (no three.js): places.js draws from these lists, solids.js makes colliders of them. One truth for picture and body.
// streetProps(L) -> [{kind, x, s, y0, y1, w, d, yaw, r?, k, solid, stand, fine: true, bounce?: {y, w, d}, parts?: [...]}]  w along x, d along s (already turned), r = it is round (radius), y1 = its top; stand: one can stand on y1.
//   bounce = cloth roof over it (springs), parts = its other bodies [{x, s, w, d, y0, y1, r?, stand?}] in world metres. solid: false = walk through (flowers, ropes).
// setPieces(L) -> the same shape for what belongs to the big places (fountain, organ, lamp stands of the square, gate towers, machines of the arcade, legs of the wheel, swing mast ...). has: true = a wall or deck of layout.js already covers it.
// shopBays(L) -> shop windows and doors: [{block, side, x, s, ry, u, w, sh, theme, door, n, end, sign?: {x, s, y, r}}]  (x, s) = middle of the bay on the wall's face; nothing here stands out of the wall but signs (over 3.1 m) and awnings.
const { sin, cos, PI, max, min, abs, round, floor, hypot, ceil } = Math, TAU = PI * 2;
export const hash = (x, y = 0, z = 0) => { let h = Math.imul(round(x * 31), 374761393) + Math.imul(round(y * 31), 668265263) + Math.imul(round(z * 31), 1440670441) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
// own size of each thing: [w, d, height, stand, round]
export const SIZES = { post: [0.36, 0.36, 5.1, false, 0.17], tree: [0.42, 0.42, 3.0, false, 0.20], postbox: [0.64, 0.64, 1.42, true, 0.32], bin: [0.56, 0.56, 0.80, true, 0.28], planter: [1.1, 0.9, 0.44, true, 0], barrel: [0.8, 0.8, 0.9, true, 0.40], cask: [0.84, 0.84, 1.0, true, 0.42], pole: [0.6, 0.6, 0.7, true, 0.30], bench: [1.84, 0.60, 0.47, true, 0], stall: [2.76, 1.36, 1.03, true, 0], crates: [2.8, 0.88, 0.85, true, 0], rope: [0.95, 0.95, 0.36, true, 0.47] };
const turned = yaw => abs(sin(yaw)) > 0.7;
export function streetProps(L) {
  const bad = [], out = []; for (const d of L.decks) if (!d.pocket && d.kind !== 'street' && d.y > 0.2 && d.y - d.h < 5.4) bad.push([d.x, d.s, (d.r || d.w / 2) + 0.35, (d.r || d.d / 2) + 0.35]); for (const w of L.walls) if (!w.pocket && w.y0 < 4 && !w.prop) bad.push([w.x, w.s, w.w / 2 + 0.35, w.d / 2 + 0.35]); for (const k of ['anvils', 'pulls', 'strays', 'cores', 'foes', 'pads', 'bells']) for (const q of L[k] || []) if (q.y < 3) bad.push([q.x, q.s, k === 'foes' ? 1.6 : 1.3, k === 'foes' ? 1.6 : 1.3]); for (const h of L.holes) bad.push([h.back[0], h.back[1], 1.4, 1.4]); for (const q of L.lifts) if (q.y0 < 2) bad.push([q.x, q.s, q.r + 0.5, q.r + 0.5]); for (const q of L.drops) if (q.y < 2) bad.push([q.x, q.s, 0.6, 0.6]); for (const h of L.heavy) if (h.y < 9) bad.push([h.x, h.s, 3, 3]); for (const q of L.posters || []) if (q.y < 4) bad.push([q.x, q.s, 0.9, 0.9]);
  for (const t of L.traffic) if (t.path[0][2] < 3 && t.kind === 'car') for (let i = 0; i < t.path.length; i++) { const a = t.path[i], b = t.path[(i + 1) % t.path.length]; bad.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, abs(a[0] - b[0]) / 2 + 1.5, abs(a[1] - b[1]) / 2 + 2.2]); }
  const free = (x, s, r) => !bad.some(q => abs(x - q[0]) < q[2] + r && abs(s - q[1]) < q[3] + r); let n = 0;
  const put = (kind, x, s, r, yaw = 0, y = 0, o = {}) => { if (!free(x, s, r)) return null; bad.push([x, s, r, r]); const Z = SIZES[kind], t = turned(yaw), q = { kind, x, s, y0: y, y1: y + Z[2], w: t ? Z[1] : Z[0], d: t ? Z[0] : Z[1], yaw, r: Z[4], keep: r, k: n++, solid: true, stand: Z[3], fine: true, ...o };
    if (kind === 'stall') { const c = cos(yaw), e = sin(yaw), P = (lx, lz) => [x + lx * c + lz * e, s - (-lx * e + lz * c)], f = P(0, 0.18); q.bounce = { x: f[0], s: f[1], y: y + 2.44, w: t ? 1.9 : 3.0, d: t ? 3.0 : 1.9 }; q.parts = [-1, 1].flatMap(a => [-1, 1].map(b => { const [px, ps] = P(a * 1.36, b * 0.62 + 0.02); return { x: px, s: ps, w: 0.1, d: 0.1, y0: y, y1: y + 2.4 }; })); }
    out.push(q); return q; };
  const post = (x, s, yaw, y = 0) => put('post', x, s, 0.35, yaw, y), H = PI / 2, sq = v => round(v / H) * H;
  for (const [a, b] of [[28, 62], [117, 177]]) for (let s = a + 2, i = 0; s < b; s += 5.4, i++) for (const m of [-1, 1]) i % 2 ? post(m * 12.2, s, 0, 0.15) : put('tree', m * 12.6, s, 0.8, 0, 0.15, { h: 5, lights: [12, 26], glow: 0.5 });
  for (const [a, b] of [[28, 62], [117, 177]]) for (let s = a + 4, i = 0; s < b; s += 5.4, i++) for (const m of [-1, 1]) { const k = (i + (m > 0)) % 5; put(['postbox', 'bin', 'planter', 'bin', 'barrel'][k], m * 13.6, s + 0.8, 0.6, -m * H, 0.15, { i }); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; post(cos(a) * 26, 90 + sin(a) * 23, a); }
  for (let x = -90; x <= 90; x += 11.25) { post(x || -7.9, 2.4, H); if (abs(x) > 14) put('bench', x + 5.6, 2.0, 0.9); put('tree', x + 3, 23.4, 0.9, 0, 0, { h: 4.6, lights: [10, 22], glow: 0.4 }); }
  for (const m of [-1, 1]) for (let x = 36; x < 92; x += 8) { post(m * x, 78.6, 0); put('tree', m * (x + 4), 78.4, 1, 0, 0, { h: 4.6, lights: [8, 18] }); post(m * (x + 2), 101.6, 0); put('stall', m * (x + 5.6), 101.4, 1.5); }
  for (let s = 29; s < 76; s += 7) { for (const x of [-94, 94, -70.2, 70.4]) post(x, s, 0); put('stall', -92.4, s + 3.4, 1.5, H); const q = put('stall', 92.4, s + 3.4, 1.5, -H); if (q) q.k += 3; }
  for (const [x, s, ry] of [[-45, 74, PI], [-42.4, 28, -H], [-42.4, 38, -H], [-42.4, 52, -H], [-50.4, 74.6, H], [-24, 63.4, 0], [-31, 63.4, 0], [-60, 55.6, 0], [-65, 63.6, 0], [22, 55.6, PI], [30, 63.6, 0], [38, 63.6, 0], [60, 63.6, 0], [66, 55.6, PI]]) put('stall', x, s, 1.35, ry + (s > 60 && s < 65 ? PI : 0), 0, { row: true });
  for (const [x, s] of [[62, 106], [73, 106], [84, 107], [60.4, 122], [62, 147], [75, 146], [90, 148], [60.6, 157], [73, 158], [88, 160], [92, 172], [75, 173], [84, 176], [-92, 106], [-66, 106], [-92, 118], [-58, 112], [-58, 128], [-92, 140], [-66, 142], [-92, 158], [-74, 158], [-92, 172], [-76, 176], [-70, 176]]) post(x, s, x + s); for (const [x, s] of [[70, 128], [83, 118], [74, 154], [84, 153], [92, 155], [70, 176], [90, 166]]) put('stall', x, s, 1.6, sq(hash(x, s) * TAU), 0, { fair: true });
  for (const [x, s] of [[-90, 112], [-64, 108], [-60, 134], [-90, 134], [-88, 164], [-72, 172], [-58, 146], [-92, 176]]) put('tree', x, s, 1.2, 0, 0, { h: 6, lights: [10, 24], big: true });
  for (let x = -90; x <= 90; x += 10) { post(x === 0 ? 5.4 : abs(x) === 30 ? Math.sign(x) * 37 : x, 203, H); const c = put('crates', x + 5, 181.4, 1.2); if (c) c.parts = [{ x: x + 4.6, s: 181.4, w: 0.8, d: 0.8, y0: 0.85, y1: 1.65, stand: true }]; put(n % 2 ? 'cask' : 'rope', x + 2.5, 200.6, 0.6); }
  for (const [x0, x1] of [[-92, -68], [66, 92]]) for (const s of [207, 214, 221, 228, 234]) for (const x of [x0 + 0.7, x1 - 0.7]) post(x, s, 0);
  for (const m of [-1, 1]) for (const s of [109, 116, 124, 132, 139]) put('pole', m * 29.4, s, 0.3); for (let s = 144; s < 157; s += 6) for (const m of [-1, 1]) for (const x of [18, 28, 38, 50]) post(m * x, s < 146 ? 143.2 : 155.9, 0);
  return out;
}

// what the machines of the arcade stand like: [x, s, yaw, k]; each 1.5 wide, 1.4 deep, 2.5 high
export function machines(L) { const b = L.blocks.find(q => q.look === 'arcade'); if (!b) return []; const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, s0 = b.s - b.d / 2; return [...[29.5, 31.5, 33.5].map((s, i) => [x1 - 1.3, s, -PI / 2, i]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [27 + i * 2.1, s0 + 1.3, PI, i + 3]), ...[0, 1].map(i => [x0 + 1.4, 28.6 + i * 2.2, PI / 2, i + 9]), ...[0, 1, 2].map(i => [x1 - 1.3, 36 + i * 2.1, -PI / 2, i + 4])]; }
export function setPieces(L) {
  const out = [], add = (kind, x, s, w, d, y0, y1, o = {}) => { const q = { kind, x, s, w, d, y0, y1, yaw: 0, r: 0, solid: true, stand: true, fine: false, k: out.length, ...o }; q.has = L.walls.some(v => !v.pocket && !v.prop && v.y0 <= y0 + 0.3 && v.y1 >= min(y1, y0 + 1.2) - 0.1 && abs(v.x - x) < v.w / 2 && abs(v.s - s) < v.d / 2) || L.decks.some(v => !v.pocket && v.kind !== 'street' && abs(v.y - y1) < 0.12 && hypot(max(0, abs(v.x - x) - (v.r || v.w / 2)), max(0, abs(v.s - s) - (v.r || v.d / 2))) < 0.05); out.push(q); return q; }, H = PI / 2;
  for (const [x, s, yaw, k] of machines(L)) add('machine', x, s, turned(yaw) ? 1.4 : 1.56, turned(yaw) ? 1.56 : 1.4, 0, 2.5, { yaw, k });
  const a = L.altar; if (a) for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 * TAU, x = cos(t) * 11.6, z = sin(t) * 11.6; if (z > 7 && abs(x) < 6) continue; add('squarelamp', a.x + x, a.s - z, 0.5, 0.5, 0, 5.2, { r: 0.25, stand: false, fine: true, k: i }); }
  const lift = id => (L.lifts || []).find(q => q.id === id), org = lift('organ'), f = lift('fountain'); if (org) add('organ', org.x + 2.2, org.s, 1.5, 5.3, 0, 2.4); if (f) add('fountain', f.x, f.s, 6, 6, 0, 0.5, { r: 3.0, rim: 0.45 });
  for (const m of [-1, 1]) add('gatetower', m * 11.5, 21.5, 1.6, 1.6, 0, 11.3, { stand: false, foot: { w: 2.2, d: 2.2, y1: 0.8 } });
  const w = L.ferris; if (w) for (const e of [-1, 1]) for (const g of [-1, 1]) add('wheelfoot', w.x + e * ((w.w - 0.2) / 2 + 2.6), w.s + g * w.r * 0.55, 1.8, 1.8, 0, 0.7);
  add('swingmast', 79.5, 162.5, 4.4, 4.4, 0, 0.4, { r: 2.2, mast: { r: 0.62, y1: 12 } }); add('helter', 64, 167, 5.7, 5.7, 0, 14.5, { r: 2.85 });
  for (const [x, s] of [[36.6, 43], [43.6, 43]]) add('ropepost', x, s, 0.6, 0.6, 0, 1.1, { r: 0.12, stand: false, fine: true });
  return out;
}

// ================================================================ shops
export const THEMES = ['bakery', 'toys', 'fish', 'hats', 'lamps', 'clocks', 'music', 'sweets', 'flowers', 'books'];
export const shopHeight = b => b.look === 'tower' ? 6 : b.look === 'tenement' ? 4 : 4.4;
export const touching = (L, b, side) => { const [nx, ns] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side]; let h = 0; for (const o of L.blocks) { if (o === b || (o.hall && o.look !== 'arcade')) continue; const gap = nx ? abs(o.x - b.x) - (o.w + b.w) / 2 : abs(o.s - b.s) - (o.d + b.d) / 2, over = nx ? abs(o.s - b.s) < (o.d + b.d) / 2 - 1 && (o.x - b.x) * nx > 0 : abs(o.x - b.x) < (o.w + b.w) / 2 - 1 && (o.s - b.s) * ns > 0; if (over && gap < 0.1 && (nx ? o.d >= b.d - 0.1 : o.w >= b.w - 0.1)) h = max(h, o.h); } return h; };
export const sideOf = (b, side) => [[b.x, b.s - b.d / 2, b.w, 0], [b.x + b.w / 2, b.s, b.d, PI / 2], [b.x, b.s + b.d / 2, b.w, PI], [b.x - b.w / 2, b.s, b.d, -PI / 2]][side];
export function shopBays(L) {
  const out = []; let bi = 0; for (const b of L.blocks) { bi++; if (b.hall) continue; const sh = shopHeight(b); for (let side = 0; side < 4; side++) { if (touching(L, b, side) >= 0.5) continue; const [x, s, len, ry] = sideOf(b, side), c = cos(ry), e = sin(ry), q0 = x * c + s * e, nx = e, ns = -c, tx = c, ts = e;
    // pillars stand on the world's grid of 5.2 m; bays lie between them
    const cuts = [-len / 2 + 0.5]; for (let n = ceil((-len / 2 + q0) / 5.2); n <= floor((len / 2 + q0) / 5.2); n++) { const u = n * 5.2 - q0; if (abs(u) < len / 2 - 0.9) cuts.push(u); } cuts.push(len / 2 - 0.5);
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i] + (i ? 0.31 : 0), z = cuts[i + 1] - (i < cuts.length - 2 ? 0.31 : 0), w = z - a, u = (a + z) / 2; if (w < 0.5) continue; const seed = bi * 7 + side, theme = floor(hash(b.x, b.s + side * 3) * 10 + (i >> 1) * 3) % 10, door = w > 3.8 && i % 2 === 0, dir = hash(seed, i, 2) < 0.5 ? -1 : 1, q = { block: b.id, bi, side, x: x + tx * u, s: s + ts * u, ry, nx, ns, tx, ts, u, w, sh, theme, door, dir, n: i, seed, end: (i === 0 ? 1 : 0) | (i === cuts.length - 2 ? 2 : 0), h: hash(seed, i) };
      const near = (r) => L.decks.some(d => !d.pocket && d.kind !== 'street' && d.y < 5.2 && d.y > 0.3 && !d.block && abs(d.x - (q.x + nx)) < (d.w || d.r * 2) / 2 + r * (abs(tx) + 0.4) && abs(d.s - (q.s + ns)) < (d.d || d.r * 2) / 2 + r * (abs(ts) + 0.4)); q.busy = near(1.6);
      if (!q.busy && w > 2.2 && i % 2 === 0) { const v = dir * -(w / 2 - 0.2); q.sign = { x: q.x + tx * v + nx * 0.78, s: q.s + ts * v + ns * 0.78, y: 3.62, r: 0.44, v }; } out.push(q); } } }
  return out;
}
