// Chimeback creatures: four small dragons sculpted from signed-distance fields at load time.
//   0 Rammer (green, bony brow, horns)   1 Bellhead (purple, iron bell helmet)
//   2 Crystalback (pink, rainbow crystals, puffy cheeks)   3 Wingchime (blue, bat wings, long tail)
// Each creature is a small rig of rigid parts (body+tail, head, jaw, four legs, eyes, lids, wings) with a
// skin shader that adds scales, belly plates, a soft rim and a vertex bend for the tail and wing fold.
import * as THREE from 'three';

const PI = Math.PI;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mulberry = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- signed-distance helpers
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : Math.min(a, b); };
const smax = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.max(a, b) + h * h / (4 * k) : Math.max(a, b); };
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = Math.sqrt(px * px + py * py + pz * pz);
  if (k0 < 1e-5) return -Math.min(rx, ry, rz);
  const qx = px / rx, qy = py / ry, qz = pz / rz;
  return k0 * (k0 - 1) / Math.sqrt(qx * qx + qy * qy + qz * qz);
};
const cone = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {   // capsule whose radius runs from ra to rb
  const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  let t = (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = px - ux * t, dy = py - uy * t, dz = pz - uz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
};
const ball = (x, y, z, cx, cy, cz, r) => { const dx = x - cx, dy = y - cy, dz = z - cz; return Math.sqrt(dx * dx + dy * dy + dz * dz) - r; };
const hash3 = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = lerp(lerp(hash3(i, j, k), hash3(i + 1, j, k), u), lerp(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v);
  const b = lerp(lerp(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), lerp(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v);
  return lerp(a, b, w);
};

// Surface nets over a grid that is symmetric in x; vertices are then pulled onto the surface and get the field's gradient as a normal.
function surfaceNets(f, X, y0, y1, z0, z1, h) {
  const hx = Math.ceil(X / h), nx = hx * 2 + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, x0 = -hx * h;
  const val = new Float32Array(nx * ny * nz), sxy = nx * ny;
  let q = 0;
  for (let k = 0; k < nz; k++) { const z = z0 + k * h; for (let j = 0; j < ny; j++) { const y = y0 + j * h; for (let i = 0; i < nx; i++) val[q++] = f(x0 + i * h, y, z); } }
  const cx = nx - 1, cy = ny - 1, cz = nz - 1, cell = new Int32Array(cx * cy * cz).fill(-1), P = [];
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const o = i + nx * (j + ny * k);
    const a = val[o], b = val[o + 1], c = val[o + nx], d = val[o + nx + 1], e = val[o + sxy], g = val[o + sxy + 1], m = val[o + sxy + nx], n = val[o + sxy + nx + 1];
    const A = a < 0, B = b < 0, C = c < 0, D = d < 0, E = e < 0, G = g < 0, M = m < 0, N = n < 0;
    if (A === B && A === C && A === D && A === E && A === G && A === M && A === N) continue;
    let px = 0, py = 0, pz = 0, w = 0;
    if (A !== B) { px += a / (a - b); w++; }
    if (C !== D) { px += c / (c - d); py += 1; w++; }
    if (E !== G) { px += e / (e - g); pz += 1; w++; }
    if (M !== N) { px += m / (m - n); py += 1; pz += 1; w++; }
    if (A !== C) { py += a / (a - c); w++; }
    if (B !== D) { py += b / (b - d); px += 1; w++; }
    if (E !== M) { py += e / (e - m); pz += 1; w++; }
    if (G !== N) { py += g / (g - n); px += 1; pz += 1; w++; }
    if (A !== E) { pz += a / (a - e); w++; }
    if (B !== G) { pz += b / (b - g); px += 1; w++; }
    if (C !== M) { pz += c / (c - m); py += 1; w++; }
    if (D !== N) { pz += d / (d - n); px += 1; py += 1; w++; }
    cell[i + cx * (j + cy * k)] = P.length / 3;
    P.push(x0 + (i + px / w) * h, y0 + (j + py / w) * h, z0 + (k + pz / w) * h);
  }
  const I = [];
  const quad = (a, b, c, d, fwd) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    const ax = P[a * 3] - P[c * 3], ay = P[a * 3 + 1] - P[c * 3 + 1], az = P[a * 3 + 2] - P[c * 3 + 2], bx = P[b * 3] - P[d * 3], by = P[b * 3 + 1] - P[d * 3 + 1], bz = P[b * 3 + 2] - P[d * 3 + 2];
    const ac = ax * ax + ay * ay + az * az <= bx * bx + by * by + bz * bz;
    if (fwd) { if (ac) I.push(a, b, c, a, c, d); else I.push(a, b, d, b, c, d); }
    else if (ac) I.push(a, c, b, a, d, c); else I.push(a, d, b, b, d, c);
  };
  const CI = (i, j, k) => cell[i + cx * (j + cy * k)];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const o = i + nx * (j + ny * k), s = val[o] < 0;
    if (i < cx && j > 0 && j < cy && k > 0 && k < cz && s !== (val[o + 1] < 0)) quad(CI(i, j - 1, k - 1), CI(i, j, k - 1), CI(i, j, k), CI(i, j - 1, k), s);
    if (j < cy && i > 0 && i < cx && k > 0 && k < cz && s !== (val[o + nx] < 0)) quad(CI(i - 1, j, k - 1), CI(i - 1, j, k), CI(i, j, k), CI(i, j, k - 1), s);
    if (k < cz && i > 0 && i < cx && j > 0 && j < cy && s !== (val[o + sxy] < 0)) quad(CI(i - 1, j - 1, k), CI(i, j - 1, k), CI(i, j, k), CI(i - 1, j, k), s);
  }
  const nv = P.length / 3, pos = new Float32Array(P), nrm = new Float32Array(nv * 3), e = h * 0.3, lim = h * 0.7;
  for (let v = 0; v < nv; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx = 0, gy = 1, gz = 0;
    for (let it = 0; it < 3; it++) {
      gx = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e); gy = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e); gz = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e);
      if (it === 2) break;
      const g2 = gx * gx + gy * gy + gz * gz || 1e-9; let s = -f(x, y, z) / g2; const sl = Math.abs(s) * Math.sqrt(g2); if (sl > lim) s *= lim / sl;
      x += gx * s; y += gy * s; z += gz * s;
    }
    const gl = Math.hypot(gx, gy, gz) || 1;
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nrm[v * 3] = gx / gl; nrm[v * 3 + 1] = gy / gl; nrm[v * 3 + 2] = gz / gl;
  }
  return { pos, nrm, idx: I };
}

// Walk outward along a ray from a point inside the field until the surface; returns the hit and the outward normal.
function surfRay(f, ox, oy, oz, dx, dy, dz, out) {
  const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  let t0 = 0, t1 = 0.02;
  while (t1 < 2 && f(ox + dx * t1, oy + dy * t1, oz + dz * t1) < 0) { t0 = t1; t1 += 0.02; }
  for (let i = 0; i < 12; i++) { const tm = (t0 + t1) / 2; if (f(ox + dx * tm, oy + dy * tm, oz + dz * tm) < 0) t0 = tm; else t1 = tm; }
  const x = ox + dx * t0, y = oy + dy * t0, z = oz + dz * t0, e = 0.006;
  let nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e); const nl = Math.hypot(nx, ny, nz) || 1;
  out[0] = x; out[1] = y; out[2] = z; out[3] = nx / nl; out[4] = ny / nl; out[5] = nz / nl;
  return out;
}

// ---------------------------------------------------------------- geometry assembly
// Vertex layout: position, normal, color, aA (belly mask, plate coordinate, bend weight, puff weight), aB (scale strength, gloss, breath weight, thinness).
const SH = new Float32Array(11), SH3 = [0, 0, 0], _m4 = new THREE.Matrix4(), _m3 = new THREE.Matrix3(), _q = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.i = []; }
  // shade(o, x, y, z, nx, ny, nz, lx, ly, lz): fill o = [r, g, b, a0..a3, b0..b3]; (x, y, z) is the final position, (lx, ly, lz) the position before `mat`.
  add(pos, nrm, idx, shade, mat) {
    const base = this.p.length / 3, o = SH; let me = null, ne = null;
    if (mat) { me = mat.elements; ne = _m3.getNormalMatrix(mat).elements; }
    for (let v = 0; v < pos.length; v += 3) {
      const lx = pos[v], ly = pos[v + 1], lz = pos[v + 2]; let x = lx, y = ly, z = lz, nx = nrm[v], ny = nrm[v + 1], nz = nrm[v + 2];
      if (me) {
        x = me[0] * lx + me[4] * ly + me[8] * lz + me[12]; y = me[1] * lx + me[5] * ly + me[9] * lz + me[13]; z = me[2] * lx + me[6] * ly + me[10] * lz + me[14];
        const ax = ne[0] * nx + ne[3] * ny + ne[6] * nz, ay = ne[1] * nx + ne[4] * ny + ne[7] * nz, az = ne[2] * nx + ne[5] * ny + ne[8] * nz, al = Math.hypot(ax, ay, az) || 1;
        nx = ax / al; ny = ay / al; nz = az / al;
      }
      o.fill(0); o[3] = -1; o[7] = 1;
      shade(o, x, y, z, nx, ny, nz, lx, ly, lz);
      this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(o[0], o[1], o[2]); this.a.push(o[3], o[4], o[5], o[6]); this.b.push(o[7], o[8], o[9], o[10]);
    }
    for (let k = 0; k < idx.length; k++) this.i.push(base + idx[k]);
  }
  addGeometry(g, mat, shade) { this.add(g.attributes.position.array, g.attributes.normal.array, g.index.array, shade, mat); g.dispose(); }
  build(grow = 1.25) {
    const g = new THREE.BufferGeometry(), F = (arr, n) => new THREE.BufferAttribute(new Float32Array(arr), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aA', F(this.a, 4)); g.setAttribute('aB', F(this.b, 4));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    g.computeBoundingSphere(); g.boundingSphere.radius *= grow;   // room for the tail bend, puffed cheeks and folding wings
    return g;
  }
}
// A curved, optionally flattened spike standing on y = 0 (horns, spines, claws, fangs).
function spikeGeo(r, h, flat, curve, seg, rings) {
  const pos = [], idx = [];
  for (let k = 0; k < rings; k++) { const t = k / rings, rr = r * Math.pow(1 - t, 0.8); for (let s = 0; s < seg; s++) { const a = s / seg * 2 * PI; pos.push(Math.cos(a) * rr * flat, t * h, Math.sin(a) * rr - curve * t * t * h); } }
  pos.push(0, h, -curve * h);
  for (let k = 0; k < rings - 1; k++) for (let s = 0; s < seg; s++) { const a = k * seg + s, b = k * seg + (s + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  for (let s = 0; s < seg; s++) idx.push((rings - 1) * seg + s, rings * seg, (rings - 1) * seg + (s + 1) % seg);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Matrix that stands a y-up shape at p, pointing along dir, with its local z kept as close to `back` as possible.
function standAt(px, py, pz, dx, dy, dz, s = 1, twist = 0) {
  _va.set(dx, dy, dz).normalize(); _q.setFromUnitVectors(UP, _va);
  if (twist) { _vb.set(0, 1, 0); _q.multiply(new THREE.Quaternion().setFromAxisAngle(_vb, twist)); }
  return new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), _q.clone(), new THREE.Vector3(s, s, s));
}
// Like standAt, but keeps the shape's local -z (the way a spine curves) pointing toward world -z.
function standBack(px, py, pz, dx, dy, dz) {
  const y = _va.set(dx, dy, dz).normalize().clone(), x = _vb.set(1, 0, 0), z = _vc.crossVectors(x, y).normalize().clone(); x.crossVectors(y, z).normalize();
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(px, py, pz);
}

// ---------------------------------------------------------------- the four species
const COL = [
  { skin: [0.055, 0.33, 0.085], back: [0.012, 0.13, 0.055], low: [0.19, 0.44, 0.085], belly: [0.86, 0.72, 0.33], pat: [0.008, 0.07, 0.035], spine: [0.03, 0.42, 0.46], tip: [0.30, 0.90, 0.85], horn: [0.80, 0.72, 0.55], lid: [0.07, 0.29, 0.10], irisA: [1.0, 0.62, 0.08], irisB: [0.72, 0.20, 0.02], rim: [0.42, 0.62, 0.50] },
  { skin: [0.36, 0.10, 0.44], back: [0.15, 0.04, 0.25], low: [0.54, 0.17, 0.50], belly: [0.88, 0.64, 0.74], pat: [0.62, 0.22, 0.56], spine: [0.72, 0.16, 0.46], tip: [1.0, 0.55, 0.75], horn: [0.80, 0.74, 0.64], lid: [0.25, 0.07, 0.32], irisA: [0.72, 0.88, 0.10], irisB: [0.22, 0.42, 0.02], rim: [0.60, 0.50, 0.75] },
  { skin: [0.78, 0.19, 0.34], back: [0.50, 0.08, 0.24], low: [0.92, 0.38, 0.46], belly: [0.98, 0.84, 0.74], pat: [0.52, 0.09, 0.28], spine: [0.95, 0.55, 0.85], tip: [1.0, 0.85, 0.95], horn: [0.92, 0.84, 0.80], lid: [0.68, 0.17, 0.32], irisA: [0.12, 0.74, 0.95], irisB: [0.02, 0.22, 0.66], rim: [0.75, 0.60, 0.70] },
  { skin: [0.07, 0.32, 0.64], back: [0.03, 0.12, 0.38], low: [0.10, 0.56, 0.72], belly: [0.74, 0.93, 0.90], pat: [0.02, 0.07, 0.28], spine: [0.08, 0.70, 0.74], tip: [0.50, 1.0, 0.95], horn: [0.80, 0.86, 0.88], lid: [0.05, 0.21, 0.46], irisA: [1.0, 0.80, 0.14], irisB: [0.88, 0.32, 0.02], rim: [0.45, 0.62, 0.80], wing: [0.09, 0.56, 0.62], wingDark: [0.03, 0.17, 0.38] },
];
const MOUTH = [0.36, 0.04, 0.07], TONGUE = [0.88, 0.30, 0.36], CLAW = [0.86, 0.80, 0.66], TOOTH = [0.95, 0.93, 0.85], DARK = [0.012, 0.012, 0.016];

function makeSpec(type) {
  const S = {
    type, col: COL[type], cy: 0.33, eyeH: 0.6, starY: 1.05, hBody: 0.037, hHead: 0.0245, hLeg: 0.026, plate: 0.055,
    torso: [0, 0.33, -0.05, 0.245, 0.23, 0.30], chest: [0, 0.36, 0.10, 0.19, 0, 0.47, 0.17, 0.15],
    haunch: [0.165, 0.25, -0.17, 0.105, 0.14, 0.15], shoulder: [0.15, 0.27, 0.12, 0.09, 0.11, 0.10],
    tail: [[0.30, -0.27, 0.165], [0.225, -0.47, 0.112], [0.2, -0.63, 0.066], [0.215, -0.73, 0.042]],
    bounds: [0.36, 0.0, 0.72, -0.86, 0.42],
    hipF: [0.15, 0.19, 0.13], hipH: [0.17, 0.20, -0.17], legF: { L: 0.19, r: 0.068 }, legH: { L: 0.20, r: 0.078 },
    neck: [0, 0.47, 0.13], skull: [0, 0.565, 0.215],
    spines: [[0.0, 0.10], [-0.12, 0.135], [-0.24, 0.13], [-0.36, 0.11], [-0.47, 0.09], [-0.57, 0.07], [-0.655, 0.05]],
    head: {
      sk: [0.232, 0.205, 0.222], sn: [-0.065, 0.2, 0.14, 0.098, 0.15], snK: 0.07, nose: [-0.03, 0.305, 0.06], ck: [0.14, -0.085, 0.06, 0.1],
      eyeDir: [33, 9], eyeR: 0.112, cap: 0.8, toeIn: 0.12, ring: 0.02,
      my: -0.1, mcx: 1.2, mcz: 0.1, jawE: [0.0, 0.185, 0.118, 0.07, 0.142], bounds: [0.3, -0.26, 0.3, -0.28, 0.4],
      spines: [[-0.06, 0.07], [-0.15, 0.085]],
    },
    lidOpen: 0.62, puff: 0.03, pup: 0.34, iris: 0.74, stunLift: 0.1, slamBP: -0.5, slamHP: 1.0, slamBY: -0.06,
  };
  const H = S.head;
  if (type === 0) {
    H.dome = [0, 0.128, 0.07, 0.165, 0.095, 0.16];
    H.spines = [[-0.13, 0.08]];
  } else if (type === 1) {
    Object.assign(S, {
      cy: 0.34, starY: 1.2, torso: [0, 0.34, -0.05, 0.275, 0.25, 0.31], chest: [0, 0.37, 0.10, 0.21, 0, 0.48, 0.17, 0.165], haunch: [0.185, 0.25, -0.17, 0.12, 0.15, 0.16], shoulder: [0.17, 0.27, 0.13, 0.105, 0.12, 0.11],
      tail: [[0.30, -0.28, 0.18], [0.20, -0.46, 0.125], [0.15, -0.60, 0.078], [0.16, -0.69, 0.046]], bounds: [0.4, 0.0, 0.76, -0.84, 0.44],
      hipF: [0.17, 0.19, 0.14], hipH: [0.19, 0.20, -0.17], legF: { L: 0.19, r: 0.08 }, legH: { L: 0.20, r: 0.09 }, neck: [0, 0.48, 0.13], skull: [0, 0.585, 0.21], hBody: 0.039, hHead: 0.0256, hLeg: 0.029,
      spines: [[-0.02, 0.07], [-0.13, 0.09], [-0.25, 0.09], [-0.37, 0.08], [-0.48, 0.065], [-0.58, 0.05]],
    });
    Object.assign(H, { sk: [0.232, 0.212, 0.225], sn: [-0.075, 0.18, 0.165, 0.105, 0.14], nose: [-0.045, 0.28, 0.065], ck: [0.15, -0.095, 0.055, 0.11], eyeDir: [32, 6], eyeR: 0.1, jawE: [-0.005, 0.185, 0.165, 0.082, 0.15], my: -0.105, spines: [], nubs: true });
  } else if (type === 2) {
    Object.assign(S, {
      cy: 0.32, stunLift: 0.2, torso: [0, 0.32, -0.05, 0.24, 0.225, 0.29], tail: [[0.29, -0.26, 0.155], [0.21, -0.45, 0.10], [0.19, -0.60, 0.06], [0.25, -0.70, 0.038]], skull: [0, 0.555, 0.215], puff: 0.05,
      spines: [[-0.44, 0.07], [-0.54, 0.06], [-0.635, 0.045]],
    });
    Object.assign(H, { sk: [0.228, 0.203, 0.218], sn: [-0.06, 0.178, 0.13, 0.09, 0.136], nose: [-0.028, 0.275, 0.055], ck: [0.15, -0.078, 0.075, 0.118], eyeDir: [33, 10], eyeR: 0.118, jawE: [0, 0.165, 0.102, 0.062, 0.125], spines: [] });
  } else if (type === 3) {
    Object.assign(S, {
      cy: 0.2, eyeH: 0.46, starY: 0.85, hBody: 0.031, hHead: 0.021, hLeg: 0.02, plate: 0.045,
      torso: [0, 0.2, -0.04, 0.17, 0.16, 0.26], chest: [0, 0.23, 0.12, 0.14, 0, 0.36, 0.24, 0.105], haunch: [0.11, 0.16, -0.14, 0.07, 0.09, 0.11], shoulder: [0.1, 0.2, 0.1, 0.07, 0.08, 0.08],
      tail: [[0.2, -0.26, 0.11], [0.17, -0.5, 0.072], [0.16, -0.74, 0.048], [0.185, -0.95, 0.034]], bounds: [0.27, 0.0, 0.5, -1.06, 0.4],
      hipF: [0.1, 0.13, 0.11], hipH: [0.115, 0.13, -0.15], legF: { L: 0.13, r: 0.05 }, legH: { L: 0.13, r: 0.056 }, neck: [0, 0.37, 0.22], skull: [0, 0.455, 0.3],
      spines: [[0.08, 0.05], [-0.04, 0.07], [-0.16, 0.07], [-0.28, 0.06], [-0.42, 0.05], [-0.56, 0.045], [-0.7, 0.04], [-0.83, 0.035]],
      wing: { span: 0.64, c0: 0.06, wu: 0.5, cw: 0.17, ct: 0.0, tr0: -0.2, c3u: 0.46, c3: -0.34, c2u: 0.8, c2: -0.24, scal: 0.05, camber: 0.035, at: [0.085, 0.33, 0.03] },
    });
    Object.assign(H, { sk: [0.195, 0.175, 0.195], sn: [-0.045, 0.185, 0.105, 0.078, 0.155], nose: [-0.02, 0.3, 0.045], ck: [0.105, -0.065, 0.06, 0.078], eyeDir: [34, 9], eyeR: 0.098, my: -0.078, jawE: [0, 0.18, 0.083, 0.05, 0.135], bounds: [0.26, -0.22, 0.26, -0.24, 0.4], spines: [[-0.07, 0.05]], fins: true });
  }
  H.hinge = [0, H.my + 0.02, H.jawE[1] - H.jawE[4] + 0.03];
  S.pivY = S.hipH[1]; S.pivZ = S.hipH[2];
  S.tailP = [0, S.tail[0][0], S.tail[0][1] + 0.04]; S.tailEnd = S.tail[S.tail.length - 1][1] - 0.03;
  return S;
}

function bodyField(S) {
  const T = S.torso, C = S.chest, Hn = S.haunch, Sh = S.shoulder, tl = S.tail;
  return (x, y, z) => {
    const ax = x < 0 ? -x : x;
    let d = ell(x, y, z, T[0], T[1], T[2], T[3], T[4], T[5]);
    d = smin(d, cone(x, y, z, C[0], C[1], C[2], C[4], C[5], C[6], C[3], C[7]), 0.09);
    d = smin(d, ell(ax, y, z, Hn[0], Hn[1], Hn[2], Hn[3], Hn[4], Hn[5]), 0.07);
    d = smin(d, ell(ax, y, z, Sh[0], Sh[1], Sh[2], Sh[3], Sh[4], Sh[5]), 0.06);
    let py = T[1] - 0.02, pz = T[2] - T[5] * 0.45, pr = T[4] * 0.8;
    for (let i = 0; i < tl.length; i++) { const q = tl[i]; d = smin(d, cone(x, y, z, 0, py, pz, 0, q[0], q[1], pr, q[2]), 0.07); py = q[0]; pz = q[1]; pr = q[2]; }
    return d;
  };
}
function headFields(S) {
  const H = S.head, sk = H.sk, sn = H.sn, ck = H.ck, ns = H.nose, jw = H.jawE;
  const mouthY = (x, z) => H.my + H.mcx * x * x + H.mcz * Math.max(0, 0.3 - z);
  // The head carries only the upper jaw: the snout is sliced along the mouth surface, and the lower jaw is its own solid whose back end hides inside the skull.
  const base = (x, y, z) => {
    const ax = x < 0 ? -x : x;
    let s = smin(ell(x, y, z, 0, sn[0], sn[1], sn[2], sn[3], sn[4]), ball(x, y, z, 0, ns[0], ns[1], ns[2]), 0.05);
    s = smax(s, mouthY(x, z) - y, 0.014);
    let d = smin(ell(x, y, z, 0, 0, 0, sk[0], sk[1], sk[2]), s, H.snK);
    d = smin(d, ell(ax, y, z, ck[0], ck[1], ck[2], ck[3], ck[3] * 0.92, ck[3]), 0.06);
    return d;
  };
  if (!H.eye) {   // seat each eyeball under the surface so that a cap of half-angle `cap` shows, with a soft lid ring around it
    const a = H.eyeDir[0] * PI / 180, b = H.eyeDir[1] * PI / 180, hit = surfRay(base, 0, 0, 0, Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b), new Float32Array(6)), dep = H.eyeR * Math.cos(H.cap);
    H.eyeP = [hit[0], hit[1], hit[2]]; H.eyeN = [hit[3], hit[4], hit[5]]; H.eye = [hit[0] - hit[3] * dep, hit[1] - hit[4] * dep, hit[2] - hit[5] * dep];
  }
  const eP = H.eyeP, eN = H.eyeN, rMaj = H.eyeR * Math.sin(H.cap) * 1.05;
  const solid = (x, y, z) => {
    const ax = x < 0 ? -x : x, qx = ax - eP[0], qy = y - eP[1], qz = z - eP[2], hh = qx * eN[0] + qy * eN[1] + qz * eN[2];
    const rad = Math.sqrt(Math.max(0, qx * qx + qy * qy + qz * qz - hh * hh)) - rMaj, th = H.ring * (1 + 0.5 * sat(qy / rMaj));
    return smin(base(x, y, z), Math.sqrt(rad * rad + hh * hh) - th, 0.035);
  };
  const jawE = (x, y, z) => ell(x, y, z, 0, H.my + jw[0], jw[1], jw[2], jw[3], jw[4]);
  const jaw = (x, y, z) => smin(smax(jawE(x, y, z), y - mouthY(x, z) + 0.003, 0.012), ell(x, y, z, 0, mouthY(0, jw[1]) - 0.016, jw[1] - 0.01, jw[2] * 0.55, 0.03, jw[4] * 0.7), 0.02);
  return { solid, head: solid, jaw, jawE, mouthY };
}

// ---------------------------------------------------------------- shaders
const SKIN_VERT_PARS = /* glsl */`
attribute vec4 aA; attribute vec4 aB;
uniform vec4 uBend; uniform vec4 uMorph; uniform vec3 uPivot;
varying vec3 vRest; varying vec3 vRestN; varying vec4 vA; varying vec4 vB;
mat3 crRot(float w) {
  float ya = w * mix(uBend.x, uBend.y, w), pa = w * uBend.z;
  float cy = cos(ya), sy = sin(ya), cp = cos(pa), sp = sin(pa);
  return mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp) * mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
}
`;
const SKIN_FRAG_PARS = /* glsl */`
uniform sampler2D uScaleTex; uniform vec4 uMorph; uniform vec3 uBelly; uniform vec3 uRim;
varying vec3 vRest; varying vec3 vRestN; varying vec4 vA; varying vec4 vB;
`;
const SKIN_FRAG_COLOR = /* glsl */`
vec3 crW = pow(abs(normalize(vRestN)), vec3(4.0)); crW /= (crW.x + crW.y + crW.z);
vec3 crP = vRest * 9.0;
vec4 crTX = texture2D(uScaleTex, crP.zy), crTY = texture2D(uScaleTex, crP.xz), crTZ = texture2D(uScaleTex, crP.xy);
vec4 crT = crTX * crW.x + crTY * crW.y + crTZ * crW.z;
float crBelly = smoothstep(-0.07, 0.07, vA.x);
float crSc = vB.x * (1.0 - crBelly);
float crFw = fwidth(vA.y);
float crPf = abs(fract(vA.y) * 2.0 - 1.0);
float crPlH = mix((1.0 - smoothstep(0.8 - crFw * 2.0, 0.97, crPf)) * (1.0 - 0.18 * crPf * crPf), 0.8, smoothstep(0.2, 0.6, crFw));
diffuseColor.rgb = mix(diffuseColor.rgb, uBelly * (0.9 + 0.1 * crT.a), crBelly);
diffuseColor.rgb *= mix(1.0, 0.55 + 0.45 * crPlH, crBelly);
diffuseColor.rgb *= 1.0 + crSc * ((crT.b - 0.62) * 0.34 + (crT.a - 0.5) * 0.3);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), uMorph.z * 0.6);
`;
const SKIN_FRAG_NORMAL = /* glsl */`
#ifndef CR_LOW
{
  vec2 crDX = crTX.rg - 0.5, crDY = crTY.rg - 0.5, crDZ = crTZ.rg - 0.5;
  vec3 crG = (vec3(0.0, crDX.y, crDX.x) * crW.x + vec3(crDY.x, 0.0, crDY.y) * crW.y + vec3(crDZ.x, crDZ.y, 0.0) * crW.z) * (2.0 * crSc);
  vec2 crDH = vec2(dot(crG, dFdx(vRest)), dot(crG, dFdy(vRest)));
  crDH += vec2(dFdx(crPlH), dFdy(crPlH)) * (crBelly * 0.0045);
  vec3 crSX = dFdx(-vViewPosition), crSY = dFdy(-vViewPosition);
  vec3 crR1 = cross(crSY, normal), crR2 = cross(normal, crSX);
  float crDet = dot(crSX, crR1) * faceDirection;
  normal = normalize(abs(crDet) * normal - sign(crDet) * (crDH.x * crR1 + crDH.y * crR2));
}
#endif
`;
const SKIN_FRAG_ROUGH = /* glsl */`
roughnessFactor = mix(roughnessFactor, 0.2, vB.y);
roughnessFactor = clamp(roughnessFactor + crSc * (0.62 - crT.b) * 0.3 - crBelly * 0.1, 0.06, 1.0);
`;
const SKIN_FRAG_EMIT = /* glsl */`
{
  float crF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
  totalEmissiveRadiance += (uRim * 0.22 + diffuseColor.rgb * 0.5) * crF * (0.25 + 0.75 * saturate(normal.y * 0.7 + 0.45)) + vec3(0.6) * uMorph.z;
}
`;
const SKIN_FRAG_LIGHT = /* glsl */`
#if NUM_DIR_LIGHTS > 0
{
  float crNL = dot(normal, directionalLights[0].direction);
  float crWrap = saturate((crNL + 0.5) / 1.5) - saturate(crNL);
  reflectedLight.directDiffuse += directionalLights[0].color * material.diffuseColor * RECIPROCAL_PI * (vec3(1.0, 0.5, 0.35) * crWrap * 0.55 + vec3(saturate(-crNL) * vB.w * 0.9));
}
#endif
`;
function skinCompile(shader) {
  Object.assign(shader.uniforms, this.userData.u);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + SKIN_VERT_PARS)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat3 crM = crRot(aA.z); objectNormal = crM * objectNormal; vRest = position; vRestN = normal; vA = aA; vB = aB;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * (aA.w * uMorph.x + aB.z * uMorph.y); transformed = crM * (transformed - uPivot) + uPivot;');
  shader.fragmentShader = (this.userData.low ? '#define CR_LOW\n' : '') + shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + SKIN_FRAG_PARS)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + SKIN_FRAG_COLOR)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + SKIN_FRAG_ROUGH)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SKIN_FRAG_NORMAL)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SKIN_FRAG_EMIT)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SKIN_FRAG_LIGHT);
}
function depthCompile(shader) {
  Object.assign(shader.uniforms, this.userData.u);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 aA; attribute vec4 aB; uniform vec4 uBend; uniform vec4 uMorph; uniform vec3 uPivot;\nmat3 crRot(float w) { float ya = w * mix(uBend.x, uBend.y, w), pa = w * uBend.z; float cy = cos(ya), sy = sin(ya), cp = cos(pa), sp = sin(pa); return mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp) * mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy); }')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = crRot(aA.z) * (transformed - uPivot) + uPivot;');
}
const EYE_FRAG_PARS = /* glsl */`
uniform vec3 uGaze; uniform vec4 uEye; uniform vec3 uIrisA; uniform vec3 uIrisB;
varying vec3 vEye;
vec3 crGlow;
`;
const EYE_FRAG_COLOR = /* glsl */`
{
  vec3 ep = normalize(vEye), eg = uGaze;
  vec3 eu = normalize(cross(vec3(0.0, 1.0, 0.0), eg)), ev = cross(eg, eu);
  vec2 eq = vec2(dot(ep, eu), dot(ep, ev));
  float ef = step(0.0, dot(ep, eg));
  float er = mix(2.0, length(eq), ef), ea = atan(eq.y, eq.x);
  float IR = uEye.w, pr = uEye.z;
  float prr = mix(2.0, length(vec2(eq.x * (1.0 + 2.4 * uEye.y), eq.y * (1.0 - 0.25 * uEye.y))), ef);
  float rt = clamp((er - pr) / (IR - pr), 0.0, 1.0);
  float s1 = 0.5 + 0.5 * sin(ea * 19.0 + 2.5 * sin(ea * 7.0) + er * 13.0);
  float s2 = 0.5 + 0.5 * sin(ea * 47.0 + 3.0 * sin(ea * 13.0 + 1.7));
  vec3 ic = mix(uIrisA, uIrisB, smoothstep(0.05, 0.9, rt));
  ic *= 0.7 + 0.42 * s1 * (1.0 - rt * 0.5) + 0.16 * s2;
  ic *= 1.0 + 0.45 * smoothstep(0.3, 0.0, rt);
  ic *= 1.0 - 0.85 * smoothstep(0.7, 1.0, rt);
  float cres = smoothstep(0.2, -0.8, eq.y / IR) * smoothstep(0.05, 0.6, rt) * (1.0 - smoothstep(0.82, 1.0, rt));
  ic += uIrisA * 0.6 * cres;
  float pup = smoothstep(pr + 0.03, pr - 0.02, prr);
  ic = mix(ic, vec3(0.006, 0.006, 0.012), pup);
  vec3 sc = mix(vec3(0.9, 0.88, 0.84), vec3(0.72, 0.56, 0.54), smoothstep(0.78, 1.25, er));
  float im = smoothstep(IR + 0.02, IR - 0.015, er);
  vec3 ecol = mix(sc, ic, im);
  ecol *= mix(1.0, 0.42, smoothstep(0.15, 0.85, ep.y)) * mix(1.0, 0.8, smoothstep(0.4, 1.0, -ep.y));
  diffuseColor.rgb = ecol;
  crGlow = ic * ic * im * (1.0 + 0.8 * smoothstep(0.35, 0.8, rt));
}
`;
const EYE_FRAG_EMIT = /* glsl */`
{
  vec3 hn = normalize(normal);
  float h1 = smoothstep(0.9905, 0.9935, dot(hn, vec3(-0.341, 0.421, 0.841)));
  float h2 = smoothstep(0.9972, 0.9986, dot(hn, vec3(0.299, -0.219, 0.929)));
  totalEmissiveRadiance += crGlow * uEye.x * 0.9 + vec3(1.5) * h1 + vec3(0.8) * h2;
}
`;
function eyeCompile(shader) {
  Object.assign(shader.uniforms, this.userData.u);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + EYE_FRAG_PARS)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + EYE_FRAG_COLOR)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + EYE_FRAG_EMIT);
}
function crystalCompile(shader) {
  Object.assign(shader.uniforms, this.userData.u);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec4 uGlow;')
    .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
{
  float cf = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  vec3 ir = 0.5 + 0.5 * cos(6.2832 * (cf * 1.3 + vec3(0.0, 0.33, 0.67)) + uGlow.y);
  totalEmissiveRadiance += vColor.rgb * uGlow.x * (0.55 + 0.9 * cf) + ir * vColor.rgb * cf * (0.25 + 0.6 * uGlow.z);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.4 + ir), 0.45);
}`);
}
const keySkin = () => 'critter-skin', keySkinLow = () => 'critter-skin-low', keyDepth = () => 'critter-depth', keyEye = () => 'critter-eye', keyCrystal = () => 'critter-crystal';

// Tileable reptile scales: RG = height gradient, B = height, A = a random tint per scale.
function makeScaleTexture() {
  const N = 256, cols = 8, rows = 10, rnd = mulberry(11), n = cols * rows, px = new Float32Array(n), py = new Float32Array(n), pr = new Float32Array(n);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; px[k] = (i + 0.5 * (j & 1) + (rnd() - 0.5) * 0.42) / cols; py[k] = (j + (rnd() - 0.5) * 0.42) / rows; pr[k] = rnd(); }
  const Hh = new Float32Array(N * N), data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N, cj = Math.floor(v * rows), ci = Math.floor(u * cols);
    let f1 = 9, f2 = 9, id = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -2; di <= 2; di++) {
      const k = ((cj + dj + rows) % rows) * cols + (ci + di + cols) % cols;
      let dx = u - px[k]; dx -= Math.round(dx); let dy = v - py[k]; dy -= Math.round(dy);
      const d = Math.hypot(dx, dy) * cols;
      if (d < f1) { f2 = f1; f1 = d; id = k; } else if (d < f2) f2 = d;
    }
    Hh[y * N + x] = sstep(0.02, 0.34, f2 - f1) * (0.7 + 0.3 * (1 - Math.min(1, f1 * f1 * 2.4)));
    data[(y * N + x) * 4 + 3] = pr[id] * 255;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, gu = (Hh[y * N + (x + 1) % N] - Hh[y * N + (x + N - 1) % N]) * 0.5 * N, gv = (Hh[((y + 1) % N) * N + x] - Hh[((y + N - 1) % N) * N + x]) * 0.5 * N;
    data[o] = clamp(gu / 64 * 127.5 + 127.5, 0, 255); data[o + 1] = clamp(gv / 64 * 127.5 + 127.5, 0, 255); data[o + 2] = Hh[y * N + x] * 255;
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

// pose parameters (smoothed per creature)
const BY = 0, BZ = 1, BP = 2, BR = 3, HP = 4, HY = 5, HR = 6, HZ = 7, HD = 8, JAW = 9, LU = 10, LL = 11, LT = 12, GX = 13, GY = 14, PUP = 15, TY = 16, TP = 17, TW = 18, TF = 19, WK = 20, GAL = 21, PLF = 22, PLH = 23,
  FSW = 24, HSW = 25, SPL = 26, PUFF = 27, BRA = 28, BRF = 29, WB = 30, WA = 31, WFQ = 32, WSW = 33, WFO = 34, LKW = 35, WTW = 36, BYW = 37, WFP = 38, NP = 40;
const TG = new Float32Array(NP), LSW = new Float32Array(4), LLF = new Float32Array(4), LPL = new Float32Array(4), _e0 = new THREE.Vector3();

// ================================================================= factory
export function createCritters({ parent, low = false }) {
  const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
  const shared = [], instances = [];
  const keep = (o) => { shared.push(o); return o; };
  const scaleTex = keep(makeScaleTexture());
  const Q = low ? 1.42 : 1;   // grid spacing multiplier: about half the triangles on phones

  // ---------------- per-vertex colouring
  const mix3 = (o, a, b, t) => { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; };
  const tailW = (S, z) => Math.pow(sat((S.tailP[2] - z) / (S.tailP[2] - S.tailEnd)), 1.35);
  const pattern = (S, x, y, z, ny) => {   // 0..1 strength of the darker (or lighter) markings
    const n = vnoise(x * 9 + 3.1, y * 9 + 1.7, z * 9 + 5.3);
    if (S.type === 0) return sstep(0.5, 0.8, 0.5 + 0.5 * Math.sin(z * 34 + Math.abs(x) * 9 + n * 2.2)) * sstep(0.0, 0.55, ny) * 0.75;
    if (S.type === 1) return sstep(0.6, 0.72, vnoise(x * 13 + 7, y * 13, z * 13 + 2)) * sstep(-0.3, 0.4, ny) * 0.55;
    if (S.type === 2) return sstep(0.62, 0.72, vnoise(x * 21 + 7, y * 21, z * 21 + 2)) * sstep(0.1, 0.6, ny) * 0.6;
    return sstep(0.45, 0.8, 0.5 + 0.5 * Math.sin(z * 26 - Math.abs(x) * 14 + n * 1.5)) * sstep(0.1, 0.6, ny) * 0.7;
  };
  const skinTone = (S, o, x, y, z, ny) => {
    const C = S.col, n = vnoise(x * 6.3 + 9, y * 6.3 + 4, z * 6.3 + 1);
    mix3(o, C.low, C.skin, sstep(-0.55, 0.25, ny));
    mix3(o, o, C.back, sstep(0.25, 0.95, ny) * 0.8);
    mix3(o, o, C.pat, pattern(S, x, y, z, ny));
    const k = 0.86 + 0.26 * n; o[0] *= k; o[1] *= k; o[2] *= k;
  };

  // Baked occlusion: creases of the part's own field, plus spheres standing in for the neighbouring parts.
  const creaseAO = (f, x, y, z, nx, ny, nz) => { let occ = 0, w = 1; for (let i = 1; i <= 4; i++) { const h = 0.012 + 0.022 * i; occ += (h - f(x + nx * h, y + ny * h, z + nz * h)) * w; w *= 0.75; } return sat(occ * 5.5); };
  const ballAO = (x, y, z, nx, ny, nz, cx, cy, cz, r) => { const dx = cx - x, dy = cy - y, dz = cz - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); if (d < r) return 1; return sat(r * r / d2 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d + 0.25) * 1.1); };
  const shadeAO = (o, occ) => { const k = 1 - 0.6 * sat(occ); o[0] *= k * (1 - 0.08 * occ); o[1] *= k; o[2] *= k; };

  // ---------------- body (torso, neck stump, tail, dorsal spines)
  function buildBody(S) {
    const f = bodyField(S), b = S.bounds, m = surfaceNets(f, b[0], b[1], b[2], b[3], b[4], S.hBody * Q), G = new Geo(), C = S.col, T = S.torso;
    const cz0 = T[2] + T[5] * 0.25, cz1 = T[2] + T[5] * 0.95;
    G.add(m.pos, m.nrm, m.idx, (o, x, y, z, nx, ny, nz) => {
      skinTone(S, o, x, y, z, ny);
      const ax = Math.abs(x), cf = sstep(cz0, cz1, z), vy = -(1 - 0.8 * cf), vz = cf * 0.95, vl = Math.hypot(vy, vz);
      const tw = tailW(S, z), wid = lerp(T[3] * 0.74, 0.05, tw) * (1 - 0.25 * cf);
      o[3] = clamp(Math.min(((ny * vy + nz * vz) / vl - 0.6) * 2.5, (wid * 0.8 - ax) * 14), -1, 1);
      o[4] = (z + 0.9 * Math.max(0, y - (T[1] - T[4] * 0.55)) * cf) / S.plate - ax * 2.2;
      o[5] = tw; o[7] = 1; o[9] = Math.exp(-Math.pow((z - T[2]) / (T[5] * 0.75), 2)) * sstep(-0.9, 0.2, ny);
      let occ = creaseAO(f, x, y, z, nx, ny, nz) + ballAO(x, y, z, nx, ny, nz, 0, S.skull[1] - 0.03, S.skull[2] + 0.03, S.head.sk[1] * 1.05);
      occ += ballAO(ax, y, z, x < 0 ? -nx : nx, ny, nz, S.hipF[0], S.hipF[1] * 0.55, S.hipF[2], S.legF.r * 1.25) + ballAO(ax, y, z, x < 0 ? -nx : nx, ny, nz, S.hipH[0], S.hipH[1] * 0.55, S.hipH[2], S.legH.r * 1.25);
      shadeAO(o, occ + 0.3 * sstep(0.25, 0.0, y) * sstep(0.2, -0.6, ny));
    });
    const hit = new Float32Array(6), seg = low ? 6 : 8;
    for (const [z, h] of S.spines) {
      surfRay(f, 0, z > S.tailP[2] ? T[1] : lerp(S.tail[0][0], S.tail[S.tail.length - 1][0], sat((S.tailP[2] - z) / (S.tailP[2] - S.tailEnd))), z, 0, 1, 0, hit);
      const tw = tailW(S, z), mat = standBack(0, hit[1] - 0.018, z, 0, hit[4] + 0.6, hit[5] - 0.45);
      G.addGeometry(spikeGeo(h * 0.5, h * 1.25, 0.4, 0.3, seg, 3), mat, (o, x, y, zz, nx, ny, nz, lx, ly) => {
        const t = ly / (h * 1.25); mix3(o, C.back, C.spine, sstep(0.0, 0.3, t)); mix3(o, o, C.tip, sstep(0.45, 1.0, t) * 0.8);
        o[5] = tw; o[7] = 0.15; o[8] = 0.5;
      });
    }
    { const q = S.tail[S.tail.length - 1], q0 = S.tail[S.tail.length - 2], dy = q[0] - q0[0], dz = q[1] - q0[1], r = q[2] * 0.98, len = r * 3.2;
      G.addGeometry(spikeGeo(r, len, 1, 0, low ? 8 : 10, 3), standAt(0, q[0], q[1], 0, dy, dz), (o, x, y, z, nx, ny) => { skinTone(S, o, x, y, z, ny); o[3] = clamp((-ny - 0.6) * 2.5, -1, 1); o[4] = z / S.plate; o[5] = 1; o[7] = 1; }); }
    if (S.type === 3) {   // a leaf-shaped fin on the tip of the tail
      const q = S.tail[S.tail.length - 1], g = spikeGeo(0.07, 0.17, 0.16, 0, seg, 3);
      G.addGeometry(g, new THREE.Matrix4().makeRotationX(-PI / 2 - 0.15).setPosition(0, q[0], q[1] + 0.01), (o, x, y, zz, nx, ny, nz, lx, ly) => { mix3(o, C.back, C.spine, sstep(0, 0.4, ly / 0.17)); mix3(o, o, C.tip, sstep(0.5, 1, ly / 0.17) * 0.7); o[5] = 1; o[7] = 0.1; o[8] = 0.4; o[10] = 0.6; });
      G.addGeometry(spikeGeo(0.07, 0.07, 0.16, 0, seg, 2), new THREE.Matrix4().makeRotationX(PI / 2 - 0.15).setPosition(0, q[0], q[1] + 0.01), (o) => { mix3(o, C.back, C.spine, 0.6); o[5] = 1; o[7] = 0.1; o[8] = 0.4; });
    }
    return { geo: keep(G.build()), field: f };
  }

  // ---------------- head and jaw
  function buildHead(S) {
    const H = S.head, F = headFields(S), b = H.bounds, C = S.col, G = new Geo(), J = new Geo();
    const m = surfaceNets(F.head, b[0], b[1], b[2], b[3], b[4], S.hHead * Q), ey = H.eye, er = H.eyeR, ck = H.ck;
    const face = (o, x, y, z, ny) => {   // shared by head and jaw
      skinTone(S, o, x * 0.8, y * 0.8 + 3, z * 0.8, ny * 0.7 + 0.1);
      const ax = Math.abs(x), de = Math.hypot(ax - ey[0], y - ey[1], z - ey[2]);
      const k = 1 - 0.42 * sstep(er + 0.045, er + 0.005, de); o[0] *= k; o[1] *= k; o[2] *= k;
      const blush = Math.exp(-Math.pow(Math.hypot(ax - ck[0] - 0.02, y - ck[1] - 0.02, z - ck[2] - 0.05) / 0.06, 2)) * 0.22;
      o[0] += (0.95 - o[0]) * blush; o[1] += (0.35 - o[1]) * blush * 0.6; o[2] += (0.4 - o[2]) * blush * 0.6;
      o[6] = Math.exp(-Math.pow(Math.hypot(ax - ck[0], y - ck[1], z - ck[2] - 0.02) / (ck[3] * 1.15), 2));
      o[7] = 0.55;
    };
    G.add(m.pos, m.nrm, m.idx, (o, x, y, z, nx, ny, nz) => {
      face(o, x, y, z, ny);
      const ax = Math.abs(x);
      const ins = F.jawE(x, y, z);
      if (ins < 0 && y < F.mouthY(x, z) + 0.004) { const k = sstep(0, -0.02, ins); o[0] = lerp(o[0] * 0.35, MOUTH[0], k); o[1] = lerp(o[1] * 0.35, MOUTH[1], k); o[2] = lerp(o[2] * 0.35, MOUTH[2], k); o[6] = 0; o[7] = 0; o[8] = 0.5 * k; return; }
      const jw = H.jawE, zT = jw[1] - jw[4] + 0.02;
      o[3] = clamp(Math.min((-ny - 0.55) * 2.5, (0.13 - ax) * 14, (zT - z) * 14), -1, 1);
      o[4] = z / S.plate - ax * 2.2;
      if (ny < -0.3 && z > zT - 0.03 && y < F.mouthY(x, z) + 0.008) { const k = sstep(-0.3, -0.7, ny) * 0.55; o[0] *= 1 - k; o[1] *= 1 - k; o[2] *= 1 - k; }   // the lip's underside
      const nk = S.neck, sx = S.skull;
      shadeAO(o, creaseAO(F.solid, x, y, z, nx, ny, nz) * 1.2 + ballAO(x, y, z, nx, ny, nz, 0, S.torso[1] - sx[1] + 0.02, S.torso[2] - sx[2] + 0.05, S.torso[4] * 1.02) + 0.8 * ballAO(x, y, z, nx, ny, nz, 0, H.my + jw[0] - 0.02, jw[1], jw[3] * 1.2));
    });
    // nostrils
    const hit = new Float32Array(6), sn = H.sn, ns = H.nose;
    for (const sx of [-1, 1]) {
      surfRay(F.solid, 0, ns[0], ns[1] - 0.03, sx * 0.36, 0.42, 0.83, hit);
      const mat = standAt(hit[0] - hit[3] * 0.007, hit[1] - hit[4] * 0.007, hit[2] - hit[5] * 0.007, hit[3], hit[4], hit[5]).multiply(_m4.makeRotationY(sx * 0.5)).multiply(new THREE.Matrix4().makeScale(0.013, 0.011, 0.02));
      G.addGeometry(new THREE.SphereGeometry(1, 8, 5), mat, (o) => { o[0] = DARK[0]; o[1] = DARK[1]; o[2] = DARK[2]; o[7] = 0; o[8] = 0.7; });
    }
    // upper fangs (the bellhead's tusks grow from the lower jaw instead)
    const fang = (Gq, fld, x0, zq, up, r, h) => {
      const y0 = F.mouthY(x0, zq) + (up ? -0.03 : 0.022);
      surfRay(fld, x0 * 0.5, y0, H.jawE[1], x0 * 0.5, 0, zq - H.jawE[1], hit);
      const mat = standAt(hit[0] + hit[3] * (up ? 0.004 : -0.004), hit[1] + (up ? 0.004 : 0.012), hit[2] + hit[5] * (up ? 0.004 : -0.004), hit[3] * 0.25, up ? 1 : -1, hit[5] * 0.25);
      Gq.addGeometry(spikeGeo(r, h, 1, 0.1, 6, 2), mat, (o) => { o[0] = TOOTH[0]; o[1] = TOOTH[1]; o[2] = TOOTH[2]; o[7] = 0; o[8] = 0.8; });
    };
    if (S.type !== 1) { for (const sx of [-1, 1]) fang(G, F.solid, sx * (S.type === 3 ? 0.05 : 0.07), 0.3, false, S.type === 2 ? 0.012 : 0.015, S.type === 3 ? 0.045 : S.type === 2 ? 0.026 : 0.036); }
    // horns, nubs, fins, head spines
    const horn = (px, py, pz, dx, dy, dz, r, h, flat, curve, col, tip, rings = 0) => {
      surfRay(F.solid, 0, py * 0.4, pz * 0.4, px, py * 0.6, pz * 0.6, hit);
      const mat = standBack(hit[0] - hit[3] * 0.02, hit[1] - hit[4] * 0.02, hit[2] - hit[5] * 0.02, dx, dy, dz);
      G.addGeometry(spikeGeo(r, h, flat, curve, low ? 6 : 8, 4), mat, (o, x, y, z, nx, ny, nz, lx, ly) => { const t = ly / h; mix3(o, col, tip, sstep(0.2, 1, t) * 0.8); o[7] = 0.1; o[8] = 0.55; if (rings) { o[3] = 1; o[4] = t * rings; } });
    };
    if (H.dome) {   // the rammer's bony brow: a dome of horn with a ring of nodules, and two short horns
      const dm = H.dome, bone = (o, x, y, z, k) => { const g = (0.8 + 0.32 * vnoise(x * 26, y * 26, z * 26)) * k; o[0] = C.horn[0] * g; o[1] = C.horn[1] * g; o[2] = C.horn[2] * g; o[7] = 0.22; o[8] = 0.5; };
      G.addGeometry(new THREE.SphereGeometry(1, low ? 14 : 20, low ? 8 : 12, 0, PI * 2, 0, PI * 0.62), new THREE.Matrix4().makeTranslation(dm[0], dm[1], dm[2]).multiply(_m4.makeRotationX(0.32)).multiply(new THREE.Matrix4().makeScale(dm[3], dm[4], dm[5])), (o, x, y, z, nx, ny, nz, lx, ly) => { bone(o, x, y, z, 1); o[3] = 1; o[4] = Math.acos(clamp(ly, -1, 1)) * 3.1 + 0.5; o[7] = 0; o[8] = 0.55; });
      for (let i = 0; i < 9; i++) { const a = (i - 4) / 4 * 2.05, dx = Math.sin(a), dz = -Math.cos(a) * 0.9 - 0.12; if (Math.abs(i - 4) > 3.5) continue;
        surfRay(F.solid, 0, 0.05, 0, dx * 0.2, 0.135, dz * 0.2 + 0.02, hit);
        G.addGeometry(new THREE.SphereGeometry(1, 6, 4), new THREE.Matrix4().makeTranslation(hit[0], hit[1], hit[2]).multiply(new THREE.Matrix4().makeScale(0.026, 0.024, 0.026)), (o, x, y, z) => bone(o, x, y, z, 0.95)); }
      for (const sx of [-1, 1]) horn(sx * 0.118, 0.15, 0.1, sx * 0.42, 0.5, 0.75, 0.05, 0.19, 1, -0.3, C.horn, [0.97, 0.93, 0.82], 5.5);
    }
    if (H.nubs) for (const sx of [-1, 1]) horn(sx * 0.09, 0.2, -0.01, sx * 0.25, 1, -0.1, 0.034, 0.05, 1, 0, C.horn, [0.95, 0.9, 0.82]);
    if (H.fins) for (const sx of [-1, 1]) horn(sx * 0.13, 0.11, -0.08, sx * 0.5, 0.55, -0.75, 0.042, 0.24, 0.5, 0.35, C.spine, C.tip);
    for (const [z, h] of H.spines) {
      surfRay(F.solid, 0, 0, z, 0, 1, 0, hit);
      G.addGeometry(spikeGeo(h * 0.42, h, 0.42, 0.28, low ? 6 : 8, 3), standBack(0, hit[1] - 0.014, z, 0, hit[4] + 0.5, hit[5] - 0.55), (o, x, y, zz, nx, ny, nz, lx, ly) => { const t = ly / h; mix3(o, C.back, C.spine, sstep(0, 0.3, t)); mix3(o, o, C.tip, sstep(0.45, 1, t) * 0.8); o[7] = 0.15; o[8] = 0.5; });
    }
    // lower jaw
    const jw = H.jawE, jm = surfaceNets(F.jaw, jw[2] + 0.03, H.my + jw[0] - jw[3] - 0.03, H.my + 0.09, jw[1] - jw[4] - 0.03, jw[1] + jw[4] + 0.03, S.hHead * Q * 0.94);
    J.add(jm.pos, jm.nrm, jm.idx, (o, x, y, z, nx, ny, nz) => {
      face(o, x, y, z, ny); o[6] = 0;
      const top = y - F.mouthY(x, z) + 0.006;
      const inE = -F.jawE(x, y, z), k = sstep(0.022, 0.04, inE) * sstep(0.2, 0.6, ny);   // only well inside the rim does the mouth lining start
      o[3] = clamp((-ny - 0.4) * 2.5, -1, 1); o[4] = 0.5;
      shadeAO(o, ballAO(x, y, z, nx, ny, nz, 0, S.torso[1] - S.skull[1] + 0.02, S.torso[2] - S.skull[2] + 0.05, S.torso[4]) + 0.7 * sstep(jw[1] - jw[4] * 0.2, jw[1] - jw[4], z) + 0.5 * sstep(-0.025, 0.0, y - F.mouthY(x, z)) * sstep(0.3, -0.3, ny));
      if (k > 0) { const tk = sstep(jw[2] * 0.6, jw[2] * 0.42, Math.abs(x)) * sstep(0.03, 0.06, inE); mix3(SH3, MOUTH, TONGUE, tk); mix3(o, o, SH3, k); o[3] = lerp(o[3], -1, sstep(0, 0.5, k)); o[7] = 1 - k; o[8] = 0.6 * k; }
    });
    if (S.type === 1) for (const sx of [-1, 1]) fang(J, F.jawE, sx * 0.105, 0.3, true, 0.02, 0.062);
    return { head: keep(G.build(1.1)), jaw: keep(J.build(1.1)), F };
  }

  // ---------------- a stubby leg with three toes (hip at the origin, foot forward on +z)
  function buildLeg(S, leg) {
    const L = leg.L, R = leg.r, C = S.col, G = new Geo(), tr = R * 0.4;
    const toes = [[-R * 0.62, 0.075 + R * 0.5], [0, 0.095 + R * 0.5], [R * 0.62, 0.075 + R * 0.5]];
    const f = (x, y, z) => {
      let d = cone(x, y, z, 0, 0.05, 0, 0, -L + 0.07, 0.005, R * 1.08, R * 0.84);
      d = smin(d, ell(x, y, z, 0, -L + 0.042, 0.035, R * 0.98, 0.044, R * 1.2), 0.04);
      for (const t of toes) d = smin(d, ball(x, y, z, t[0], -L + tr + 0.002, t[1], tr), 0.018);
      return smax(d, -L - y, 0.012);
    };
    const m = surfaceNets(f, R + 0.04, -L - 0.02, 0.12, -R - 0.04, 0.16 + R, S.hLeg * Q);
    G.add(m.pos, m.nrm, m.idx, (o, x, y, z, nx, ny, nz) => {
      skinTone(S, o, x + 2, y, z + 1, 0.1 + nz * 0.3);
      const k = 1 - 0.28 * sstep(-L + 0.1, -L, y); o[0] *= k; o[1] *= k; o[2] *= k; o[7] = 0.8;
      shadeAO(o, creaseAO(f, x, y, z, nx, ny, nz) * 1.3 + 0.75 * sstep(-0.07, 0.0, y) + 0.35 * sstep(-L + 0.02, -L, y) * sstep(0.2, -0.5, ny));
    });
    for (const t of toes) G.addGeometry(spikeGeo(tr * 0.52, tr * 1.5, 1, 0.3, 6, 2), standBack(t[0], -L + tr * 0.9, t[1] + tr * 0.55, t[0] * 0.3, -0.5, 1), (o) => { o[0] = CLAW[0]; o[1] = CLAW[1]; o[2] = CLAW[2]; o[7] = 0; o[8] = 0.75; });
    return keep(G.build(1.05));
  }

  // ---------------- eyes and lids (unit sphere; the eye group carries the radii)
  const eyeGeo = keep(new THREE.SphereGeometry(1, low ? 14 : 20, low ? 9 : 12, -0.45, PI + 0.9));
  function buildLid(S, upper) {
    const G = new Geo(), C = S.col, nu = low ? 8 : 12, nv = low ? 4 : 6, wid = upper ? 2.3 : 1.9, R = 1.06, pos = [], nrm = [], idx = [];
    for (let j = 0; j <= nv + 1; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu * PI, edge = j === 0, al = (edge ? -0.035 : (j - 1) / nv * wid) * (upper ? 1 : -1), r = edge ? 1.005 : R;
      const x = -Math.cos(u), s = Math.sin(u), y = s * Math.sin(al), z = s * Math.cos(al);
      pos.push(x * r, y * r, z * r); nrm.push(x, y, z);
    }
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (upper) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    G.add(pos, nrm, idx, (o, x, y, z) => { const k = 0.8 + 0.25 * sstep(0.0, 0.5, Math.abs(y)); o[0] = C.lid[0] * k; o[1] = C.lid[1] * k; o[2] = C.lid[2] * k; o[7] = 0.5; o[8] = 0.25; });
    return keep(G.build(1.05));
  }

  // ---------------- wing (local frame: x = chord toward the front, y = up, -z = span; the outer half folds in the shader)
  function buildWing(S) {
    const W = S.wing, C = S.col, G = new Geo(), SP = W.span, us = [], nvr = low ? 4 : 6;
    const seg = (a, b, n) => { for (let i = 0; i < n; i++) us.push(a + (b - a) * i / n); };
    seg(0, W.c3u, low ? 3 : 5); seg(W.c3u, W.c2u, low ? 3 : 4); seg(W.c2u, 1, low ? 2 : 4); us.push(1);
    const lead = (u) => (u < W.wu ? lerp(W.c0, W.cw, sstep(0, 1, u / W.wu)) : lerp(W.cw, W.ct, Math.pow((u - W.wu) / (1 - W.wu), 1.6)));
    const trail = (u) => {
      let ua = W.c2u, ub = 1, ca = W.c2, cb = W.ct;
      if (u < W.c3u) { ua = 0; ub = W.c3u; ca = W.tr0; cb = W.c3; } else if (u < W.c2u) { ua = W.c3u; ub = W.c2u; ca = W.c3; cb = W.c2; }
      const q = (u - ua) / (ub - ua);
      return lerp(ca, cb, q) + W.scal * Math.sin(PI * q) * (ub - ua) * 2.4;
    };
    const bw = (u) => sstep(W.wu - 0.14, 1.0, u);
    const pos = [], idx = [], nu = us.length;
    for (let i = 0; i < nu; i++) for (let j = 0; j <= nvr; j++) { const u = us[i], v = j / nvr; pos.push(lerp(lead(u), trail(u), v), W.camber * Math.sin(PI * Math.pow(v, 0.8)) * (1 - 0.7 * u), -u * SP); }
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nvr; j++) { const a = i * (nvr + 1) + j, b = a + 1, c = a + nvr + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); mg.setIndex(idx); mg.computeVertexNormals();
    const wr = [lead(W.wu) - 0.012, 0.012, -W.wu * SP], f2 = [W.c2, 0.006, -W.c2u * SP], f3 = [W.c3, 0.006, -W.c3u * SP];
    const dSeg = (px, pz, a, b) => { const ux = b[0] - a[0], uz = b[2] - a[2], t = sat(((px - a[0]) * ux + (pz - a[2]) * uz) / (ux * ux + uz * uz)); return Math.hypot(px - a[0] - ux * t, pz - a[2] - uz * t); };
    G.addGeometry(mg, null, (o, x, y, z) => {
      const u = -z / SP, v = sat((lead(u) - x) / Math.max(1e-4, lead(u) - trail(u)));
      const vein = Math.min(dSeg(x, z, wr, f2), dSeg(x, z, wr, f3));
      mix3(o, C.wingDark, C.wing, sstep(0.0, 0.5, v) * (0.75 + 0.25 * sstep(0.0, 0.05, vein)));
      const n = 0.9 + 0.2 * vnoise(x * 14, 3, z * 14); o[0] *= n; o[1] *= n; o[2] *= n;
      o[5] = bw(u); o[7] = 0.25; o[8] = 0.3; o[10] = 1;
    });
    const tube = (a, b, ra, rb, col) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
      const mat = standAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, dx, dy, dz);
      G.addGeometry(new THREE.CylinderGeometry(rb, ra, len, low ? 5 : 6, 1, false), mat, (o, x, y, z) => { o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[5] = bw(-z / SP); o[7] = 0.5; o[8] = 0.3; });
    };
    const sh = [W.c0 - 0.01, 0.0, 0.03], el = [lead(0.27) - 0.02, 0.014, -0.27 * SP], mid = [lead(0.78) - 0.004, 0.006, -0.78 * SP], tip = [W.ct, 0.0, -SP];
    tube(sh, el, 0.03, 0.022, C.skin); tube(el, wr, 0.022, 0.016, C.skin);
    tube(wr, mid, 0.014, 0.009, C.skin); tube(mid, tip, 0.009, 0.004, C.skin); tube(wr, f2, 0.012, 0.004, C.skin); tube(wr, f3, 0.012, 0.004, C.skin);
    G.addGeometry(new THREE.SphereGeometry(0.024, 6, 4), new THREE.Matrix4().makeTranslation(el[0], el[1], el[2]), (o, x, y, z) => { o[0] = C.skin[0]; o[1] = C.skin[1]; o[2] = C.skin[2]; o[5] = bw(-z / SP); o[7] = 0.5; });
    G.addGeometry(spikeGeo(0.014, 0.06, 1, 0.3, 6, 2), standAt(wr[0], wr[1], wr[2], 1, 0.5, 0.1), (o, x, y, z) => { o[0] = CLAW[0]; o[1] = CLAW[1]; o[2] = CLAW[2]; o[5] = bw(-z / SP); o[7] = 0; o[8] = 0.7; });
    return { geo: keep(G.build(1.5)), pivot: wr };
  }

  // ---------------- crystals (flat faces, one colour each)
  const GEMS = [[1.0, 0.08, 0.42], [0.05, 0.75, 1.0], [1.0, 0.66, 0.04], [0.42, 0.16, 1.0], [0.08, 0.95, 0.36], [1.0, 0.28, 0.05], [0.1, 0.3, 1.0]];
  function buildCrystals(list) {
    const pos = [], col = [], P = (m, x, y, z) => _va.set(x, y, z).applyMatrix4(m);
    for (const c of list) {
      const m = standAt(c.p[0], c.p[1], c.p[2], c.d[0], c.d[1], c.d[2], 1, c.tw || 0), r = c.r, h = c.h, ring = [], top = [];
      for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; ring.push([Math.cos(a) * r * 0.8, -0.04, Math.sin(a) * r * 0.8]); top.push([Math.cos(a) * r, h * 0.66, Math.sin(a) * r]); }
      const apex = [r * 0.2, h, r * 0.1], tri = (a, b, cc, k) => { for (const q of [a, b, cc]) { const w = P(m, q[0], q[1], q[2]); pos.push(w.x, w.y, w.z); col.push(c.col[0] * k, c.col[1] * k, c.col[2] * k); } };
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, k = 0.8 + 0.4 * ((i * 7) % 5) / 4; tri(ring[i], top[i], ring[j], k); tri(ring[j], top[i], top[j], k); tri(top[i], apex, top[j], k * 1.15); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.computeVertexNormals();
    return keep(g);
  }

  // ---------------- iron bell helmet, 0.55 m across, origin at its centre
  const helmGeo = (() => {
    const o = [[0.262, 0.0], [0.277, 0.004], [0.279, 0.018], [0.262, 0.034], [0.246, 0.056], [0.253, 0.066], [0.252, 0.077], [0.238, 0.088], [0.221, 0.158], [0.227, 0.166], [0.222, 0.177], [0.2, 0.196], [0.15, 0.24], [0.075, 0.263], [0.0, 0.268]];
    const inn = [[0.0, 0.254], [0.07, 0.249], [0.14, 0.226], [0.19, 0.182], [0.212, 0.14], [0.236, 0.05], [0.262, 0.0]];
    const lathe = new THREE.LatheGeometry(o.concat(inn).map(([r, y]) => new THREE.Vector2(r, y - 0.134)), low ? 16 : 24);
    const loop = new THREE.TorusGeometry(0.042, 0.014, low ? 5 : 6, low ? 8 : 12); loop.translate(0, 0.134 + 0.03, 0);
    const parts = [lathe, loop], pos = [], nrm = [], idx = []; let base = 0;
    for (const g of parts) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nrm.push(n[i]); } for (const i of g.index.array) idx.push(base + i); base += p.length / 3; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3)); g.setIndex(idx);
    return keep(g);
  })();
  const helmMat = keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.27, 0.29, 0.34), metalness: 0.9, roughness: 0.4, envMapIntensity: 1.8 }));

  // ---------------- stars that circle a dazed head
  const starGeo = (() => {
    const pos = [0, 0, 0.3, 0, 0, -0.3], idx = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + PI / 2, r = i & 1 ? 0.45 : 1; pos.push(Math.cos(a) * r, Math.sin(a) * r, 0); }
    for (let i = 0; i < 10; i++) { const a = 2 + i, b = 2 + (i + 1) % 10; idx.push(0, a, b, 1, b, a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    return keep(g);
  })();
  const starMat = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.75, 0.4) }));

  // ---------------- build all four kits
  const kits = [];
  for (let type = 0; type < 4; type++) {
    const S = makeSpec(type), body = buildBody(S), hd = buildHead(S), K = { S, body: body.geo, head: hd.head, jaw: hd.jaw, legF: buildLeg(S, S.legF), legH: buildLeg(S, S.legH), lidU: buildLid(S, true), lidL: buildLid(S, false) };
    if (S.wing) K.wing = buildWing(S);
    if (type === 2) {
      const hit = new Float32Array(6), list = [], f = body.field, T = S.torso;
      const add = (x, z, h, r, ci, lean = 1) => { surfRay(f, x * 0.3, T[1], z, x * 0.7, 1, 0, hit); list.push({ p: [hit[0], hit[1], hit[2]], d: [hit[3] + x * 3.2 * lean, hit[4] + 0.55, hit[5] + (z + 0.13) * 2.4 * lean], r, h, col: GEMS[ci], tw: ci * 0.7 }); };
      add(0, -0.13, 0.31, 0.066, 0, 0.4); add(0.075, -0.03, 0.2, 0.046, 1); add(-0.08, -0.06, 0.23, 0.05, 2); add(0.09, -0.21, 0.18, 0.042, 3); add(-0.085, -0.23, 0.2, 0.044, 4); add(0, -0.31, 0.16, 0.042, 5, 1.2); add(0.005, 0.05, 0.13, 0.036, 6, 1.3);
      add(0.14, -0.11, 0.09, 0.028, 2); add(-0.145, -0.14, 0.1, 0.03, 1); add(0.04, -0.2, 0.12, 0.03, 0, 0.5); add(-0.03, 0.0, 0.11, 0.028, 3, 0.6);
      K.crystals = buildCrystals(list);
      const hl = []; for (const sx of [-1, 1]) { surfRay(hd.F.solid, 0, 0.02, -0.02, sx * 0.55, 1, -0.2, hit); hl.push({ p: [hit[0], hit[1], hit[2]], d: [hit[3] + sx * 0.2, hit[4] + 0.3, hit[5] - 0.25], r: 0.032, h: 0.1, col: GEMS[sx < 0 ? 1 : 3], tw: sx }); }
      K.headCrystals = buildCrystals(hl);
    }
    K.tris = (K.body.index.count + K.head.index.count + K.jaw.index.count + 2 * K.legF.index.count + 2 * K.legH.index.count + 2 * eyeGeo.index.count + 2 * K.lidU.index.count + 2 * K.lidL.index.count
      + (K.wing ? 2 * K.wing.geo.index.count : 0) + (K.crystals ? K.crystals.attributes.position.count + K.headCrystals.attributes.position.count : 0) + (type === 1 ? helmGeo.index.count : 0)) / 3;
    K.parts = { body: K.body.index.count / 3, head: K.head.index.count / 3, jaw: K.jaw.index.count / 3, legF: K.legF.index.count / 3, legH: K.legH.index.count / 3, eye: eyeGeo.index.count / 3, lidU: K.lidU.index.count / 3, lidL: K.lidL.index.count / 3, wing: K.wing ? K.wing.geo.index.count / 3 : 0, helm: type === 1 ? helmGeo.index.count / 3 : 0 };
    kits.push(K);
  }
  const buildMs = (typeof performance !== 'undefined' ? performance : Date).now() - t0;

  // ---------------- per-creature materials (uniforms differ, the compiled program is shared)
  function skinMat(S, pivot, wing) {
    const C = S.col, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0, envMapIntensity: 1.0, side: wing ? THREE.DoubleSide : THREE.FrontSide });
    m.userData.low = low;
    m.userData.u = { uBend: { value: new THREE.Vector4() }, uMorph: { value: new THREE.Vector4() }, uPivot: { value: new THREE.Vector3(pivot[0], pivot[1], pivot[2]) }, uBelly: { value: new THREE.Color(C.belly[0], C.belly[1], C.belly[2]) }, uRim: { value: new THREE.Color(C.rim[0], C.rim[1], C.rim[2]) }, uScaleTex: { value: scaleTex } };
    m.onBeforeCompile = skinCompile; m.customProgramCacheKey = low ? keySkinLow : keySkin;
    return m;
  }
  function depthMat(src) {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.userData.u = { uBend: src.userData.u.uBend, uMorph: src.userData.u.uMorph, uPivot: src.userData.u.uPivot };
    m.onBeforeCompile = depthCompile; m.customProgramCacheKey = keyDepth;
    return m;
  }
  function eyeMat(S) {
    const C = S.col, m = low ? new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, envMapIntensity: 1.6 }) : new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.8 });
    m.userData.u = { uGaze: { value: new THREE.Vector3(0, 0, 1) }, uEye: { value: new THREE.Vector4(0, 0, S.pup, S.iris) }, uIrisA: { value: new THREE.Color(C.irisA[0], C.irisA[1], C.irisA[2]) }, uIrisB: { value: new THREE.Color(C.irisB[0], C.irisB[1], C.irisB[2]) } };
    m.onBeforeCompile = eyeCompile; m.customProgramCacheKey = keyEye;
    return m;
  }
  function crystalMat() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.14, metalness: 0.0, envMapIntensity: 1.3 });
    m.userData.u = { uGlow: { value: new THREE.Vector4(0.3, 0, 0, 0) } };
    m.onBeforeCompile = crystalCompile; m.customProgramCacheKey = keyCrystal;
    return m;
  }
  const mk = (geo, mat, par, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; par.add(m); return m; };
  const group = (par, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };

  let count = 0;
  function make(type) {
    const K = kits[type] || kits[0], S = K.S, H = S.head, mats = [];
    const grp = group(parent), root = group(grp);
    const skin = skinMat(S, S.tailP, false); mats.push(skin);
    const dep = depthMat(skin); mats.push(dep);
    const bodyG = group(root, 0, S.pivY, S.pivZ), bodyO = group(bodyG, 0, -S.pivY, -S.pivZ);
    const body = mk(K.body, skin, bodyO); body.customDepthMaterial = dep;
    // head
    const headG = group(bodyO, S.neck[0], S.neck[1], S.neck[2]); headG.rotation.order = 'YXZ';
    const hx = S.skull[0] - S.neck[0], hy = S.skull[1] - S.neck[1], hz = S.skull[2] - S.neck[2];
    const headO = group(headG, hx, hy, hz);
    mk(K.head, skin, headO);
    const jawG = group(headO, H.hinge[0], H.hinge[1], H.hinge[2]), jaw = mk(K.jaw, skin, jawG, false); jaw.position.set(-H.hinge[0], -H.hinge[1], -H.hinge[2]);
    const eyes = [], lidU = [], lidL = [], eYaw = Math.atan2(H.eyeN[0], H.eyeN[2]), ePit = Math.asin(H.eyeN[1]);
    for (const sx of [1, -1]) {
      const eg = group(headO, sx * H.eye[0], H.eye[1], H.eye[2]); eg.scale.setScalar(H.eyeR); eg.rotation.order = 'YXZ'; eg.rotation.set(-ePit, sx * eYaw, 0);
      const eye = eyeMat(S); mats.push(eye); eyes.push(eye.userData.u);
      mk(eyeGeo, eye, eg, false, false);
      const u = mk(K.lidU, skin, eg, false, false), l = mk(K.lidL, skin, eg, false, false); u.rotation.order = 'ZXY'; l.rotation.order = 'ZXY'; lidU.push(u); lidL.push(l);
    }
    let helmet = null, crystal = null, wings = null, wingMat = null;
    if (type === 1) { helmet = mk(helmGeo, helmMat, headO); helmet.scale.setScalar(0.93); helmet.position.set(0, 0.165, -0.012); helmet.rotation.x = -0.2; }
    if (K.crystals) { crystal = crystalMat(); mats.push(crystal); mk(K.crystals, crystal, bodyO); mk(K.headCrystals, crystal, headO); }
    if (K.wing) {
      wingMat = skinMat(S, K.wing.pivot, true); mats.push(wingMat);
      const wd = depthMat(wingMat); wd.side = THREE.DoubleSide; mats.push(wd);
      wings = [];
      for (const sx of [1, -1]) {
        const side = group(bodyO); side.scale.x = sx;
        const piv = group(side, S.wing.at[0], S.wing.at[1], S.wing.at[2]); piv.rotation.order = 'YZX';
        const m = mk(K.wing.geo, wingMat, piv); m.rotation.y = -PI / 2; m.customDepthMaterial = wd;
        wings.push(piv);
      }
    }
    // legs: 0 front left (+x), 1 front right, 2 hind left, 3 hind right
    const legs = [];
    for (let i = 0; i < 4; i++) { const side = group(root); side.scale.x = i & 1 ? -1 : 1; const lg = group(side); mk(i < 2 ? K.legF : K.legH, skin, lg); legs.push(lg); }
    const stars = group(grp); stars.visible = false;
    for (let i = 0; i < 3; i++) { const s = mk(starGeo, starMat, stars, false, false); s.scale.setScalar(0.085); s.position.set(Math.cos(i * 2.094) * 0.3, 0, Math.sin(i * 2.094) * 0.3); }
    const seed = (count++ * 0.6180339887) % 1;
    const vis = { grp, root, bodyG, headG, jawG, lidU, lidL, legs, wings, helmet, stars, type, S, skin, eyes, eYaw: H.toeIn, ePit: ePit * 0.35, crystal, wingMat, mats, cur: new Float32Array(NP), init: false, seed, tailPh: seed * 6, wingPh: seed * 6, brPh: seed * 6, blinkT: 0.5 + seed * 3, rs: (seed * 9973 + 1) | 0, lookY: 0, lookP: 0, lastState: '' };
    instances.push(vis);
    return vis;
  }

  // ---------------- animation
  const rnd = (v) => { v.rs = (Math.imul(v.rs, 1664525) + 1013904223) | 0; return (v.rs >>> 8) / 16777216; };
  function pose(e, t, dt) {
    const v = e.vis; if (!v || !v.grp) return;
    const g = v.grp, st = e.state;
    if (st === 'gone') { g.visible = false; return; }
    g.visible = true;
    const S = v.S, H = S.head, ty = S.type, fly = ty === 3, cur = v.cur, tg = TG;
    dt = dt > 0 ? Math.min(dt, 0.1) : dt === 0 ? 0 : 1 / 60;
    const et = e.t || 0, vel = e.vel, vx = vel ? vel.x : 0, vy = vel ? vel.y : 0, vz = vel ? vel.z : 0, hs = Math.hypot(vx, vz), ph = e.phase || 0, sd = v.seed * 6.283;
    const anger = sat(e.anger || 0), bonk = sat(e.bonk || 0), es = e.scale || 1;
    tg.fill(0); LSW.fill(0); LLF.fill(0);
    tg[TW] = 0.3; tg[TF] = 2.4; tg[BRA] = 1; tg[BRF] = 2.1; tg[PLF] = 1; tg[PLH] = 1; tg[LKW] = 1;
    let lift = 0, sq = 1, rp = 0, rr = 0, sc = 1, rate = 12, stars = false, starY = S.starY, starZ = 0.15, flash = bonk * bonk * bonk, spin = 0, air = fly;
    if (fly) { tg[PLF] = 0; tg[PLH] = 0; tg[FSW] = -1.15; tg[HSW] = -1.3; tg[BP] = 0.32; tg[HP] = 0.3; tg[WA] = 0.62; tg[WFQ] = 25; tg[WB] = 0.12; tg[TP] = 0.35; tg[TW] = 0.22; tg[TF] = 3.2; tg[WFP] = 0.5; }
    else tg[WK] = sat(hs / 1.5);
    switch (st) {
      case 'alert': {
        const u = sat(et / 0.45), hop = Math.sin(u * PI);
        lift = (fly ? 0.1 : 0.2) * hop; sq = 1 + 0.15 * hop - 0.2 * (Math.exp(-u * 16) + Math.exp(-(1 - u) * 16));
        tg[LU] = -0.3; tg[JAW] = 0.3; tg[HP] += -0.18; tg[TP] += -0.55; tg[TW] = 0.05; tg[SPL] = 0.25 * hop; tg[PUP] = -0.25; tg[WK] = 0; rate = 22;
        if (!fly) { tg[FSW] = 0.35 * hop; tg[HSW] = -0.3 * hop; } else tg[WA] = 0.9;
        break;
      }
      case 'chase':
        if (!fly) { tg[WK] = clamp(hs / 2.4, 0.75, 1); tg[BP] = -0.07; tg[HP] = 0.06; tg[TP] = -0.2; tg[TW] = 0.22; tg[TF] = 9; tg[LU] = 0.12; tg[LT] = 0.25; }
        else { tg[BP] = 0.12; tg[HP] = 0.12; tg[WFQ] = 29; tg[LT] = 0.3; }
        break;
      case 'rest':
        tg[BY] = -0.035; tg[HP] += 0.28; tg[HD] = -0.02; tg[JAW] = 0.3 + 0.1 * Math.sin(t * 10); tg[BRA] = 3.4; tg[BRF] = 10; tg[LU] = 0.42; tg[TW] = 0.08; tg[TP] += 0.3; tg[WK] = 0;
        break;
      case 'stun': {
        const k = sat((e.flip === undefined ? et : e.flip) * 4), w = t * 15 + sd;
        rr = PI * (k * k * (3 - 2 * k)); lift = S.stunLift * k + 0.4 * Math.sin(k * PI) * (1 - k * 0.3);
        tg[WK] = 0; tg[PLF] = 0; tg[PLH] = 0; tg[SPL] = 0.45; tg[HP] = 0.45; tg[JAW] = 0.3; tg[LU] = 0.62; tg[TW] = 0.12; tg[TF] = 5; tg[TP] = -0.3; tg[LKW] = 0; tg[BP] = 0; tg[BRA] = 2;
        LSW[0] = 0.45 * Math.sin(w); LSW[1] = 0.45 * Math.sin(w + 2.1); LSW[2] = 0.45 * Math.sin(w + 3.9); LSW[3] = 0.45 * Math.sin(w + 1.1);
        if (fly) { tg[WA] = 0.08; tg[WFQ] = 14; tg[WB] = 0.25; tg[FSW] = 0; tg[HSW] = 0; tg[WFP] = 0; }
        stars = k > 0.9; starY = S.cy * 2 + 0.42; starZ = 0; spin = 1; rate = 18; air = false;
        break;
      }
      case 'hit': case 'dead': {
        const tt = st === 'dead' ? 0.5 + et : et;
        rp = -tt * 13; sq = 0.92; tg[WK] = 0; tg[PLF] = 0; tg[PLH] = 0; tg[SPL] = 0.7; tg[FSW] = 0.5; tg[HSW] = -0.5; tg[LU] = 1; tg[LL] = 0.7; tg[JAW] = 0.5; tg[TW] = 0.5; tg[TF] = 20; tg[LKW] = 0; tg[BP] = 0; tg[HP] = -0.2; rate = 30;
        if (fly) { tg[WA] = 0.1; tg[WB] = 0.5; tg[WFP] = 0; }
        if (st === 'hit') flash = Math.max(flash, 1 - et * 7);
        else { const u = sat(et / 0.3); sc = u < 0.3 ? 1 + 0.3 * (u / 0.3) : 1.3 * Math.max(0.001, 1 - Math.pow((u - 0.3) / 0.7, 2)); flash = Math.max(flash, u * 0.8); }
        air = false;
        break;
      }
      // ---- rammer
      case 'wind': {
        const u = sat(et / 0.55), k = u * u * (3 - 2 * u), w = et * 21;
        tg[BZ] = -0.1 * k; tg[BY] = -0.035 * k; tg[BP] = -0.17 * k; tg[HP] = 0.5 * k; tg[HD] = -0.02 * k; tg[LU] = 0.3; tg[LT] = 0.7; tg[TP] = -0.65; tg[TW] = 0.07; tg[TF] = 34; tg[WK] = 0; tg[PUP] = 0.5; tg[JAW] = 0.08; tg[LKW] = 0.5;
        LSW[3] = -0.15 + 0.42 * Math.sin(w); LLF[3] = 0.035 * Math.max(0, Math.cos(w)); rate = 16;
        break;
      }
      case 'charge':
        tg[WK] = 1; tg[GAL] = 1; tg[BP] = -0.2; tg[BY] = -0.02; tg[HP] = 0.52; tg[HZ] = 0.03; tg[HD] = -0.02; tg[LU] = 0.32; tg[LT] = 0.8; tg[TP] = -0.35; tg[TW] = 0.1; tg[TF] = 16; tg[LKW] = 0.2; tg[PUP] = 0.6; rate = 18;
        break;
      case 'dizzy': {
        const w = t * 4.6 + sd;
        tg[BR] = 0.15 * Math.sin(w); tg[HR] = 0.26 * Math.sin(w - 0.9); tg[HY] = 0.3 * Math.sin(w * 0.5); tg[HP] = 0.16; tg[BYW] = 0.08 * Math.sin(w * 0.5 + 1); tg[LU] = 0.5; tg[LL] = 0.2; tg[JAW] = 0.22; tg[SPL] = 0.22; tg[TW] = 0.15; tg[TF] = 3; tg[TP] = 0.25; tg[LKW] = 0; tg[WK] = 0;
        stars = true; spin = 1;
        break;
      }
      // ---- bellhead
      case 'rear': {
        const u = sat(et / 0.6), k = 1 - Math.pow(1 - u, 3), w = t * 19;
        tg[BP] = 0.8 * k + 0.04 * Math.sin(w * 0.5); tg[BZ] = -0.05 * k; tg[HP] = -0.2 * k; tg[PLF] = 0; tg[FSW] = 0.55 * k; tg[JAW] = 0.5 * k; tg[TP] = 0.45 * k; tg[TW] = 0.06; tg[LU] = 0.15; tg[LT] = 0.7; tg[WK] = 0; tg[LKW] = 0.4; tg[PUP] = 0.5;
        LSW[0] = 0.22 * Math.sin(w) * k; LSW[1] = 0.22 * Math.sin(w + 2.4) * k; rate = 20;
        break;
      }
      case 'slam': case 'stuck': {
        const u = st === 'slam' ? sat(et / 0.25) : 1, k = u * u, w = t * 13 + sd, stuck = st === 'stuck' ? 1 : 0;
        tg[BP] = lerp(0.8, S.slamBP, k) + stuck * 0.05 * Math.sin(w * 2); tg[HP] = lerp(-0.2, S.slamHP, k); tg[BZ] = lerp(-0.05, 0.1, k) - stuck * 0.035 * Math.abs(Math.sin(w * 0.5)); tg[BY] = S.slamBY * k;
        tg[PLF] = 0; tg[FSW] = lerp(0.55, 1.25, k); tg[JAW] = 0.08; tg[TP] = lerp(0.45, -0.55, k); tg[WK] = 0; tg[LKW] = 0; tg[LT] = 0.5;
        if (stuck) { tg[BR] = 0.11 * Math.sin(w); tg[BYW] = 0.07 * Math.sin(w + 1.2); tg[TW] = 0.55; tg[TF] = 17; tg[LU] = 0.8; tg[LL] = 0.6; LSW[2] = 0.3 * Math.sin(w); LSW[3] = -0.3 * Math.sin(w); LLF[2] = 0.03 * Math.max(0, Math.cos(w)); LLF[3] = 0.03 * Math.max(0, -Math.cos(w)); rate = 20; }
        else { rate = 60; if (u > 0.8) sq = 1 - 0.12 * (u - 0.8) / 0.2; }
        if (stuck && et < 0.25) sq = 1 - 0.12 * (1 - et / 0.25) * Math.cos(et * 30);
        break;
      }
      // ---- crystalback
      case 'aim': {
        const u = sat(et / 0.6), k = Math.pow(u, 0.6);
        tg[BY] = -0.03 * k; tg[BZ] = -0.045 * k; tg[BP] = 0.1 * k; tg[HP] = -0.3 * k; tg[PUFF] = k + 0.07 * Math.sin(t * 31); tg[LL] = 0.55 * k; tg[LU] = 0.1; tg[LT] = 0.35; tg[SPL] = 0.2 * k; tg[TP] = -0.45; tg[TW] = 0.05; tg[TF] = 26; tg[WK] = 0; rate = 20;
        break;
      }
      case 'spit': {
        const u = sat(et / 0.25), k = 1 - u;
        tg[HZ] = 0.085 * k; tg[HP] = 0.12 + 0.1 * k; tg[JAW] = 0.3 + 0.5 * k; tg[PUFF] = -0.3 * k; tg[BZ] = 0.05 * k; tg[BP] = -0.06 * k; tg[LU] = -0.2; tg[TP] = -0.2; tg[WK] = 0; rate = 45;
        break;
      }
      case 'retreat': {
        const mv = sat(hs / 1.2), hop = Math.abs(Math.sin(ph));
        lift = 0.11 * hop * mv; sq = 1 + (0.1 * hop - 0.12 * Math.exp(-hop * 9)) * mv;
        tg[WK] = 0; tg[FSW] = -0.3 * hop * mv; tg[HSW] = 0.25 * hop * mv; tg[BP] = 0.07 * mv; tg[LU] = -0.2; tg[LT] = -0.3; tg[TP] = -0.3; tg[TW] = 0.25; tg[TF] = 8; tg[JAW] = 0.06;
        break;
      }
      // ---- wingchime
      case 'rise': {
        const u = sat(et / 0.5), k = 1 - Math.pow(1 - u, 2);
        tg[BP] = 0.3 + 0.45 * k; tg[HP] = 0.05; tg[JAW] = 0.75 * k; tg[WB] = 0.42; tg[WA] = 0.28; tg[WFQ] = 36; tg[TP] = 0.6; tg[LU] = -0.15; tg[LT] = 0.85; tg[FSW] = -0.2; tg[HSW] = -0.3; tg[PUP] = 0.7; tg[WFP] = 0.2; rate = 18;
        break;
      }
      case 'dive':
        rp = clamp(Math.atan2(-vy, Math.max(0.01, hs)), -1.45, 1.45); if (hs < 0.05 && Math.abs(vy) < 0.05) rp = 0.9;
        tg[BP] = 0; tg[HP] = -0.12; tg[WSW] = 1.0; tg[WB] = 0.3; tg[WA] = 0.035; tg[WFQ] = 44; tg[WFO] = 0.55; tg[WFP] = 0; tg[LU] = 0.3; tg[LT] = 0.9; tg[FSW] = -1.1; tg[HSW] = -1.3; tg[TP] = 0.02; tg[TW] = 0.04; tg[TF] = 22; tg[LKW] = 0.15; tg[JAW] = 0.22; tg[PUP] = 0.8; rate = 14;
        break;
      case 'crash': {
        const w = t * 4 + sd;
        tg[BP] = -0.3; tg[BY] = -0.02; tg[HP] = 0.42; tg[HR] = 0.2; tg[WB] = -0.2; tg[WSW] = -0.25; tg[WA] = 0.02; tg[WFQ] = 6; tg[WFO] = -0.15; tg[WFP] = 0; tg[SPL] = 0.9; tg[FSW] = 0.5; tg[HSW] = -0.8; tg[TP] = 0.12; tg[TW] = 0.1; tg[TF] = 2.5; tg[LU] = 0.7; tg[JAW] = 0.25; tg[LKW] = 0; tg[BRA] = 2;
        lift = 0.07 * Math.abs(Math.sin(et * 13)) * Math.exp(-et * 5); if (et < 0.2) sq = 1 - 0.2 * (1 - et / 0.2);
        tg[BR] = 0.05 * Math.sin(w); stars = et > 0.12; spin = 1; starY = S.cy + 0.5; starZ = 0.25; rate = 24; air = false;
        break;
      }
      case 'takeoff': {
        const u = sat(et / 0.6);
        tg[WA] = 0.95; tg[WFQ] = 30; tg[BP] = 0.1 + 0.3 * u; tg[HP] = 0.1 + 0.2 * u; tg[FSW] = -0.3 * u; tg[HSW] = -0.5 * u; tg[LU] = 0.25 * (1 - u); rate = 9;
        break;
      }
      default: break;   // idle, hover and anything unknown
    }
    // anger: lids slant and lower, pupils narrow, eyes glow
    tg[LT] += 0.8 * anger; tg[LU] += 0.45 * anger * (1 - tg[LU]); tg[PUP] += 0.6 * anger;
    // smoothing toward the state's targets
    if (!v.init) { cur.set(tg); v.init = true; } else { const a = 1 - Math.exp(-rate * dt); for (let i = 0; i < NP; i++) cur[i] += (tg[i] - cur[i]) * a; }
    v.tailPh += dt * cur[TF]; v.wingPh += dt * cur[WFQ]; v.brPh += dt * cur[BRF];

    // looking: the head takes most of the turn, the eyes the rest
    let ly = 0, lp = 0;
    if (e.look) {
      const dx = e.look.x - e.pos.x, dz = e.look.z - e.pos.z, dy = e.look.y - (e.pos.y + S.eyeH * es), cyw = Math.cos(e.yaw || 0), syw = Math.sin(e.yaw || 0), lx = dx * cyw - dz * syw, lz = dx * syw + dz * cyw;
      const back = sstep(2.7, 2.0, Math.abs(Math.atan2(lx, lz)));
      ly = clamp(Math.atan2(lx, lz), -1.15, 1.15) * back; lp = clamp(Math.atan2(dy, Math.hypot(lx, lz)), -0.7, 0.7) * back;
    } else { ly = 0.55 * Math.sin(t * 0.63 + sd) * Math.sin(t * 0.21 + sd * 2.3); lp = 0.12 * Math.sin(t * 0.4 + sd * 1.7); }
    const la = 1 - Math.exp(-9 * dt), lw = cur[LKW];
    v.lookY += (ly * lw - v.lookY) * la; v.lookP += (lp * lw - v.lookP) * la;

    // gait
    const wk = cur[WK], gal = cur[GAL], s0 = Math.sin(ph);
    for (let i = 0; i < 4; i++) {
      const front = i < 2, p = ph + lerp(i === 0 || i === 3 ? 0 : PI, front ? (i ? 0.5 : 0) : (i === 2 ? 2.7 : 3.2), gal);
      LSW[i] += wk * (0.5 + 0.35 * gal) * Math.sin(p) + (front ? cur[FSW] : cur[HSW]);
      LLF[i] += wk * (0.045 + 0.035 * gal) * Math.max(0, Math.cos(p));
      LPL[i] = front ? cur[PLF] : cur[PLH];
    }
    lift += wk * (0.022 * Math.abs(s0) + gal * 0.05 * Math.max(0, Math.sin(ph + 0.9)));
    if (air) lift += 0.035 * cur[WA] * Math.sin(v.wingPh - 1.9);
    const bPitch = cur[BP] + gal * wk * 0.1 * Math.sin(ph + 1.3), bRoll = cur[BR] + wk * 0.05 * s0 * (1 - gal);
    if (bonk > 0) sq *= 1 - 0.28 * Math.sin(bonk * 16) * bonk;

    // root: world placement, squash and stretch, tumbling about the body's centre
    g.position.copy(e.pos); g.rotation.y = e.yaw || 0;
    const s = es * sc, kq = 1 / Math.sqrt(sq), root = v.root;
    root.scale.set(s * kq, s * sq, s * kq); root.rotation.set(rp, 0, rr);
    _e0.set(0, S.cy * s, 0).applyEuler(root.rotation);
    root.position.set(-_e0.x, S.cy * s - _e0.y + lift * es, -_e0.z);

    // body about the hind hips
    const a = -bPitch, ca = Math.cos(a), sa = Math.sin(a);
    v.bodyG.position.set(0, S.pivY + cur[BY], S.pivZ + cur[BZ]); v.bodyG.rotation.set(a, cur[BYW] + wk * 0.04 * Math.cos(ph) * (1 - gal), bRoll);
    for (let i = 0; i < 4; i++) {
      const hp = i < 2 ? S.hipF : S.hipH, ry = hp[1] - S.pivY, rz = hp[2] - S.pivZ, pl = LPL[i];
      const by = S.pivY + cur[BY] + ry * ca - rz * sa, bz = S.pivZ + cur[BZ] + ry * sa + rz * ca;          // where the hip sits on the posed body
      const py = hp[1] + clamp(by - hp[1], -0.14, 0.035), pz = hp[2] + (bz - hp[2]) * 0.6;                     // a planted leg stays over its foot
      const lg = v.legs[i];
      lg.position.set(hp[0] + cur[SPL] * 0.03, lerp(by, py, pl) + LLF[i], lerp(bz, pz, pl));
      lg.rotation.set(a * (1 - pl) - LSW[i], 0, -cur[SPL] * (i < 2 ? 0.9 : 1));
    }

    // head, jaw, lids, eyes
    const hd = v.headG, wob = bonk > 0 ? 0.25 * Math.sin(bonk * 22) * bonk : 0;
    hd.position.set(0, S.neck[1] + cur[HD], S.neck[2] + cur[HZ]);
    hd.rotation.set(cur[HP] - 0.62 * v.lookP + wob + wk * 0.03 * Math.sin(ph * 2 + 0.6), cur[HY] + 0.62 * v.lookY, cur[HR] + 0.1 * v.lookY * lw);
    v.jawG.rotation.x = Math.max(0, cur[JAW]);
    v.blinkT -= dt; if (v.blinkT < -0.15) v.blinkT = 1.3 + 3.6 * rnd(v);
    const bl = v.blinkT < 0 ? Math.sin(-v.blinkT / 0.15 * PI) : 0, lu = cur[LU] + (1 - cur[LU]) * bl, ll = cur[LL] + (0.5 - cur[LL] * 0.5) * bl;
    const au = -lerp(S.lidOpen, -0.28, lu), al = -lerp(-0.66, -0.28, ll), lt = clamp(cur[LT], -0.5, 1) * 0.36;
    v.lidU[0].rotation.set(au, 0, lt); v.lidU[1].rotation.set(au, 0, -lt); v.lidL[0].rotation.set(al, 0, 0); v.lidL[1].rotation.set(al, 0, 0);
    const gx = cur[GX] + clamp(0.5 * v.lookY, -0.5, 0.5) + spin * 0.38 * Math.cos(t * 7), gy = cur[GY] + clamp(0.45 * v.lookP, -0.3, 0.3) + spin * 0.3 * Math.sin(t * 7) - v.ePit + clamp(cur[HP] * 0.6, -0.3, 0.3), cg = Math.cos(gy), sg0 = Math.sin(gy);
    for (let i = 0; i < 2; i++) { const EU = v.eyes[i], ex = gx - (i ? -v.eYaw : v.eYaw); EU.uGaze.value.set(Math.sin(ex) * cg, sg0, Math.cos(ex) * cg); EU.uEye.value.x = anger; EU.uEye.value.y = sat(cur[PUP]); EU.uEye.value.z = S.pup * (1 - 0.3 * clamp(cur[PUP], -1, 0.5)); }

    // tail, breath, cheeks, flash
    const SU = v.skin.userData.u, wag = cur[TW], tp = v.tailPh;
    SU.uBend.value.set(cur[TY] - v.lookY * 0.25 + wag * Math.sin(tp) + wk * 0.2 * Math.sin(ph + 0.5), cur[TY] * 1.6 + wag * 1.9 * Math.sin(tp - 1.15) + wk * 0.35 * Math.sin(ph - 0.7), cur[TP], 0);
    SU.uMorph.value.set(cur[PUFF] * S.puff, (0.004 + 0.004 * Math.sin(v.brPh)) * cur[BRA], sat(flash), 0);
    if (v.wings) {
      const wp = v.wingPh, fl = cur[WB] + cur[WA] * Math.sin(wp), tw = cur[WTW] - 0.35 * cur[WA] * Math.cos(wp);
      v.wings[0].rotation.set(tw, cur[WSW], fl); v.wings[1].rotation.set(tw, cur[WSW], fl);
      const WU = v.wingMat.userData.u; WU.uBend.value.set(cur[WFO] * 0.6, cur[WFO], -cur[WFP] * cur[WA] * 1.1 * Math.cos(wp - 0.5) - cur[WFO] * 0.25, 0); WU.uMorph.value.z = sat(flash);
    }
    if (v.crystal) { const ch = sat(e.charge || 0), CU = v.crystal.userData.u.uGlow.value; CU.x = 0.28 + 2.1 * ch * ch + 0.06 * Math.sin(t * 2.3 + sd) + 0.25 * ch * Math.sin(t * 24); CU.y = t * 0.6 + sd; CU.z = ch; }
    if (v.helmet) v.helmet.visible = !!e.helmet;
    const sg = v.stars; sg.visible = stars;
    if (stars) { sg.position.set(0, starY * es, starZ * es); sg.rotation.y = t * 4.5; sg.scale.setScalar(es); for (let i = 0; i < 3; i++) { const c = sg.children[i]; c.rotation.y = -t * 4.5 + i; c.rotation.z = t * 3 + i * 2; c.position.y = 0.04 * Math.sin(t * 6 + i * 2); } }
  }

  function makeHelmet() { const m = new THREE.Mesh(helmGeo, helmMat); m.castShadow = true; m.receiveShadow = true; return m; }
  function dispose() {
    for (const v of instances) { if (v.grp.parent) v.grp.parent.remove(v.grp); for (const m of v.mats) m.dispose(); }
    instances.length = 0;
    for (const o of shared) o.dispose();
    shared.length = 0;
  }
  return { make, pose, makeHelmet, dispose, stats: { buildMs, tris: kits.map(k => Math.round(k.tris)), parts: kits.map(k => k.parts) } };
}
