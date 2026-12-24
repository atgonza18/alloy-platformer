// Midnight Orchard, the Moonflight: the one road Vesper flies with Kiln on her back. No graphics here.
// path(k, out): her body at k 0..1 (even speed). yaw as everywhere (0 looks to -s, PI to +s): forward = (sin yaw, -cos yaw) in (x, s).
// pitch > 0 = nose up, bank > 0 = right wing down (she leans into her turns). spot(k, u, side, out): Kiln's middle, u metres to HER right, side 1 on her back, -1 under her belly.
const { sin, cos, max, min, abs, sqrt, atan2, PI } = Math;
export const FLY = 28, RIDE = 1.75, HEART = { x: 0, s: 279, y: 3.6 };
// x, s, y: out of the court to the right, over the leaves, round the meadow and the pond, behind the court, and down on the heart from the far side.
const P = [[0, 268, 3], [8, 267, 4.6], [19, 262, 11], [31, 249, 20.5], [38, 228, 28.5], [40, 203, 32], [38, 175, 30.5], [31, 148, 33], [15, 126, 37], [-7, 119, 36.5], [-29, 126, 32], [-41, 148, 29], [-41, 177, 32], [-32, 204, 35.5], [-24, 231, 32], [-25, 258, 29], [-25, 285, 32], [-16, 306, 35], [-4, 315, 32], [0, 306, 23], [0, 294.5, 13.5], [0, 288, 8.6]];
const N = 640, T = new Float32Array((N + 1) * 6), cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export let LENGTH = 0;
{ const M = 4200, raw = [], at = (i, j) => { const n = P.length; return i < 0 ? 2 * P[0][j] - P[1][j] : i >= n ? 2 * P[n - 1][j] - P[n - 2][j] : P[i][j]; }; let L = 0, last = null;
  for (let m = 0; m <= M; m++) { const q = m / M * (P.length - 1), i = min(P.length - 2, Math.floor(q)), t = q - i, p = [0, 1, 2].map(j => cr(at(i - 1, j), at(i, j), at(i + 1, j), at(i + 2, j), t)); if (last) L += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); raw.push([L, ...p]); last = p; }
  LENGTH = L; let j = 0; for (let n = 0; n <= N; n++) { const w = L * n / N; while (j < M - 1 && raw[j + 1][0] < w) j++; const a = raw[j], b = raw[j + 1], f = min(1, max(0, (w - a[0]) / max(1e-6, b[0] - a[0]))); for (let c = 0; c < 3; c++) T[n * 6 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f; }
  let yaw = 0; for (let n = 0; n <= N; n++) { const a = max(0, n - 2) * 6, b = min(N, n + 2) * 6, dx = T[b] - T[a], ds = T[b + 1] - T[a + 1], dy = T[b + 2] - T[a + 2]; let w = atan2(dx, -ds); if (n) w = yaw + atan2(sin(w - yaw), cos(w - yaw)); yaw = w; T[n * 6 + 3] = w; T[n * 6 + 4] = atan2(dy, max(0.01, sqrt(dx * dx + ds * ds))); }
  // Lean: how fast the heading turns, smoothed over about 14 m.
  const R = Math.round(7 / (L / N)); for (let n = 0; n <= N; n++) { const a = max(0, n - R), b = min(N, n + R), turn = (T[b * 6 + 3] - T[a * 6 + 3]) / max(1, (b - a) * L / N); T[n * 6 + 5] = -turn * 13; }
  for (const c of [4, 5]) for (let r = 0; r < 3; r++) { const q = Array.from({ length: N + 1 }, (_, n) => { let v = 0, m = 0; for (let e = -8; e <= 8; e++) { const i = min(N, max(0, n + e)); v += T[i * 6 + c]; m++; } return v / m; }); for (let n = 0; n <= N; n++) T[n * 6 + c] = q[n]; }
  for (let n = 0; n <= N; n++) T[n * 6 + 5] = max(-0.62, min(0.62, T[n * 6 + 5])); }
export function path(k, out = {}) { const q = min(1, max(0, k || 0)) * N, n = min(N - 1, Math.floor(q)), f = q - n, a = n * 6, b = a + 6; out.x = T[a] + (T[b] - T[a]) * f; out.s = T[a + 1] + (T[b + 1] - T[a + 1]) * f; out.y = T[a + 2] + (T[b + 2] - T[a + 2]) * f; out.yaw = T[a + 3] + (T[b + 3] - T[a + 3]) * f; out.pitch = T[a + 4] + (T[b + 4] - T[a + 4]) * f; out.bank = T[a + 5] + (T[b + 5] - T[a + 5]) * f; return out; }
// The same offset from any body pose (used while she comes to fetch him and while she leaves).
export function onHer(b, u, side, out = {}, h = RIDE) { const sy = sin(b.yaw), cy = cos(b.yaw), sb = sin(b.bank || 0), cb = cos(b.bank || 0), sp = sin(b.pitch || 0), cp = cos(b.pitch || 0), v = side * h, r = u * cb + v * sb, w = v * cb - u * sb; out.x = b.x - cy * r - sy * sp * w; out.s = b.s - sy * r + cy * sp * w; out.y = b.y + cp * w; return out; }
const B = {}; export function spot(k, u, side, out = {}, h = RIDE) { return onHer(path(k, B), u, side, out, h); }
