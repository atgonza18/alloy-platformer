// DUMPLING'S BODY AS NUMBERS (CAST-A). No three.js in here. Built exactly around FIGHT.plates of foes.js.
// FRAME: origin = FIGHT.sit (under his seat, on the sea bed), y up, he looks along +z towards the city; +x = right on the screen for somebody who comes from the city. World: x = X + px, y = Y + py, s = S - pz.
const { min, max, abs, hypot, sqrt, sin, cos } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const DUMP = {
  high: 34, stand: 10, eyes: [[-6.2, 29.9, 10.3], [6.2, 29.9, 10.3]], eyeR: 2.05, ear: [-7.2, 27, 0.6], nose: [0, 28.4, 13.4], mouth: [0, 21.8, 17],
  isle: { at: [0, 23.4, -17], r: 9, light: [0, 23.4, -20] }, sink: 15.6, water: 7, // asleep: lets himself down by this and lays his head flat: the ground of the island is 0.8 above SEA (water: SEA in his frame)
  shoulder: [14, 14.2, 1], elbow: [21, 13.6, 1], wrist: [27.6, 12.8, 1], palm: [32, 12.3, 1],
  legs: [[[-8, 5, 3], [-11, 4.7, 13], [-12, 5, 18.4]], [[8, 4, 3], [9.5, 2.55, 12.5], [10, 0.95, 21.5]]],
  fronds: [[[7, 18.4, -4], [10.5, 19.25, -4.45], [16, 19.25, -4.45], [21, 21.6, -5.2], [25.2, 27, -6], [26.4, 33, -5.6]], [[7.5, 19.6, -8.4], [12, 20.65, -9.3], [17.5, 20.65, -9.3], [23, 23.6, -10.4], [27.6, 29, -11.2], [29.4, 35, -11]], [[5.6, 20.8, -12.4], [7.6, 22.05, -14], [13.4, 22.05, -14], [18.6, 24.8, -15], [22.4, 30.5, -16], [23.4, 37, -16.4]]],
  kelp: [[3.6, 13.2], [-0.6, 14], [-4.2, 13]] };
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = sqrt(a * a + b * b + d * d), a1 = a / r[0], b1 = b / r[1], d1 = d / r[2], k1 = sqrt(a1 * a1 + b1 * b1 + d1 * d1); return k1 < 1e-9 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h); };
const rbox = (x, y, z, c, h, r) => { const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
const Fi = (a, L, r0, r1) => [[33.6, 12.2, 1 + 2.2 * a], [32 + cos(a * 0.62) * L, 11.8, 1 + sin(a * 0.62) * L], r0, r1], S = DUMP.shoulder, E = DUMP.elbow, W = DUMP.wrist;
// [bone, blend, kind, ...] kind 'e' as it stands, 'm' mirrored ellipsoid (given for x > 0), 'c' mirrored capsule
export const PARTS = [
  ['belly', 0, 'e', [0, 7, -3], [14.6, 10.4, 11.4]], ['tum', 1.6, 'e', [0, 1.4, 10.4], [12.4, 5.6, 9.6]], ['chest', 4, 'e', [0, 10.8, -15], [12.8, 11.6, 12.8]], ['chest', 3.4, 'e', [0, 17.6, -4], [8.6, 8, 7.6]],
  ['head', 2.4, 'e', [0, 26.4, 4.6], [10.7, 7.5, 8.1]], ['head', 1.8, 'e', [0, 24.4, 11], [10, 4.3, 7]], ['jaw', 1.4, 'e', [0, 20.5, 9.6], [9.1, 3.1, 7.4]],
  ['chest', 2.6, 'm', [11.4, 13.6, 1.8], [5.2, 4.4, 5]], ['cheek', 2, 'm', [8.5, 22.2, 7.4], [3.8, 3.9, 4.4]], ['brow', 1.8, 'm', [6.2, 30.3, 8.7], [3.0, 3.0, 2.8]], ['head', 1.0, 'm', [2.7, 27.5, 14.4], [1.8, 1.35, 1.7]],
  ['arm', 2.6, 'c', S, E, 4.2, 3.9], ['fore', 1.6, 'c', E, W, 3.8, 3.3], ['hand', 1.8, 'm', [32, 12.4, 1], [5.0, 2.0, 5.0]], ['hand', 1.1, 'm', [35.2, 12, 1], [3.9, 0.75, 5.2]],
  ...[-1.5, -0.5, 0.5, 1.5].map(a => ['finger', 0.9, 'c', ...Fi(a, 7.6 - 0.18 * a * a, 1.45, 1.42)]), ['thumb', 1.1, 'c', [30.4, 12.1, 4.2], [31.4, 11.5, 9.6], 1.6, 1.5]];
export const LEGS = [[
  ['hip', 3, 'c', ...DUMP.legs[0].slice(0, 2), 4.9, 4.4], ['knee', 2, 'c', ...DUMP.legs[0].slice(1), 4.1, 3.7], ['foot', 1.5, 'e', [-12.3, 5.9, 21], [4.9, 5.8, 2.5]], ...[-1.5, -0.5, 0.5, 1.5].map(a => ['foot', 0.7, 'e', [-12.3 + sin(a * 0.55) * 5.0, 6.8 + cos(a * 0.55) * 5.0, 21.5], [1.6, 1.75, 1.65]])], [
  ['hip', 2.4, 'c', ...DUMP.legs[1].slice(0, 2), 3.9, 3.8], ['knee', 1.6, 'c', ...DUMP.legs[1].slice(1), 3.75, 2.0], ['foot', 1.4, 'e', [10, 0.7, 25], [3.4, 1.9, 5]]]];
const one = (p, x, y, z) => p[2] === 'c' ? cap(x, y, z, p[3], p[4], p[5], p[6]) : ell(x, y, z, p[3], p[4]);
export const carve = (x, y, z) => { const ax = abs(x), yy = y - 0.017 * x * x; return -smin(ell(ax, yy, z, [0, 22.0, 13.4], [8.8, 1.05, 9.8]), ell(ax, yy, z, [0, 21.8, 7.8], [7.0, 2.2, 5.2]), 0.8); }; // > 0 in the mouth
export function field(x, y, z, L9) {
  const ax = abs(x); let d = 1e3, i = 0; for (const p of PARTS) { if (!L9 && ((ax > 22 && i < 11) || (ax < 8 && i > 11))) { i++; continue; } const q = one(p, p[2] === 'e' ? x : ax, y, z); if (L9) L9[i] = q; i++; d = d > 900 ? q : p[1] ? smin(d, q, p[1]) : min(d, q); }
  if (L9 || (y < 17 && z > -4 && ax < 21)) { if (L9) L9.length = i; for (const p of LEGS[x < 0 ? 0 : 1]) { const q = one(p, x, y, z); if (L9) L9.push(q); d = smin(d, q, p[1]); } if (ax < 6) { const p = LEGS[x < 0 ? 1 : 0][0]; d = smin(d, one(p, x, y, z), p[1]); } }
  if (z > 1 && y > 16 && ax < 13) { d = smax(d, carve(x, y, z), 0.7); if (ax > 3.4 && y > 26) d = smax(d, 2.12 - hypot(ax - 6.2, y - 29.9, z - 10.5), 0.35); if (ax < 5.5 && y > 25) d = smax(d, -ell(ax, y, z, [2.7, 27.7, 15.6], [0.85, 0.6, 1.2]), 0.4); }
  // the plates: skin exactly up to them
  if (y > 24.5 && ax > 4 && ax < 14 && z < 7) { d = smin(d, rbox(ax, y, z, [9, 26.1, 0.6], [2.6, 0.9, 3.0], 0.8), 1); d = smax(d, -smax(ell(ax, y, z, [9.4, 28.6, 0.6], [4.0, 3.6, 3.9]), 27 - y, 0.3), 0.5); d = smax(d, -ell(ax, y, z, [6.2, 28.2, 0.6], [2.3, 1.15, 1.25]), 0.4); }
  if (x < 0 && x > -10 && z < 0 && z > -11 && y > 20) { const h = 27 - 3.6 * clamp((-2.6 - z) / 6), e = max(abs(x + 4.5) - 2.7, abs(z + 5.6) - 3.2); d = smin(d, max(e + 0.2, (y - h) * 0.86, 21 - y), 1.4); d = smax(d, -max(e, (h - y) * 0.86), 0.5); }
  if (ax > 6 && ax < 18 && z > -4 && z < 9 && y > 13 && y < 23) { d = smin(d, rbox(ax, y, z, [11.7, 16.4, 2], [3.4, 1.6, 3.6], 1.4), 1.2); d = smax(d, 0.0 - smax(max(abs(ax - 11.7) - 4.2, abs(z - 2) - 4.3), 18 - y, 0.4), 0.8); }
  return d;
}
export const topAt = (x, z, y1 = 40, y0 = -1) => { for (let y = y1; y > y0; y -= 0.25) if (field(x, y, z) < 0) { let a = y, b = y + 0.25; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; field(x, m, z) < 0 ? a = m : b = m; } return a; } return y0; }; // the height of his skin under (x, z)
