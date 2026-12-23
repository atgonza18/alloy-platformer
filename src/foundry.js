// The Crucible's architecture: blast furnaces, buttressed walls, windows,
// gantries, and the two surface tiles (firebrick and riveted plate) they wear.
import { Vector3, Vector2, CatmullRomCurve3, TubeGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, SphereGeometry, CircleGeometry,
  PlaneGeometry, LatheGeometry, Shape, ExtrudeGeometry, Mesh, mergeGeometries } from './lib.js';

const V = Vector3, TAU = Math.PI * 2;
const tone = (h, v, m = 0) => `rgb(${h | 0},${v | 0},${m | 0})`;

// Heights in red, tone in green, a mask in blue. 256 units square, tiling.
export function drawForgeTile(g, brick, rnd) {
  const wrap = (x, y, r, f) => { for (const dx of [0, x < r ? 256 : x > 256 - r ? -256 : null]) if (dx !== null) for (const dy of [0, y < r ? 256 : y > 256 - r ? -256 : null]) if (dy !== null) f(x + dx, y + dy); };
  if (brick) {
    g.fillStyle = tone(66, 44); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = tone(56 + rnd() * 26, 30 + rnd() * 40); g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let row = 0; row < 8; row++) for (let col = 0; col < 4; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 32, h = 126 + rnd() * 26, v = 92 + rnd() * 84, glaze = rnd() > 0.86 ? 210 : 0, j = () => (rnd() - 0.5) * 2.6;
      const c = [[x + 3 + j(), y + 3 + j()], [x + 61 + j(), y + 3 + j()], [x + 61 + j(), y + 29 + j()], [x + 3 + j(), y + 29 + j()]];
      for (const dx of x > 191 ? [0, -256] : [0]) {
        g.save(); g.translate(dx, 0); g.lineJoin = 'round';
        const path = () => { g.beginPath(); c.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); };
        path(); g.strokeStyle = tone(88, v * 0.62); g.lineWidth = 4; g.stroke(); path(); g.strokeStyle = tone(h * 0.86, v * 1.12); g.lineWidth = 1.8; g.stroke();
        path(); g.fillStyle = tone(h, v, glaze); g.fill(); g.clip();
        for (let i = 0; i < 26; i++) { const px = x + rnd() * 64, py = y + rnd() * 32, r = 0.4 + rnd() * rnd() * 3.2; g.fillStyle = tone(h - 10 - rnd() * 26, v * (0.62 + rnd() * 0.3), glaze * 0.5); g.beginPath(); g.ellipse(px, py, r * 1.4, r, rnd() * 3, 0, TAU); g.fill(); }
        for (let i = 0; i < 9; i++) { g.fillStyle = tone(h + 5, v * (1.05 + rnd() * 0.25), glaze); g.fillRect(x + rnd() * 60, y + rnd() * 30, 3 + rnd() * 12, 0.7 + rnd()); }
        if (rnd() > 0.62) { let px = x + 12 + rnd() * 40, py = y + 2; g.strokeStyle = tone(h - 44, v * 0.42); g.lineWidth = 1.1; g.beginPath(); g.moveTo(px, py); while (py < y + 32) g.lineTo(px += (rnd() - 0.5) * 9, py += 3 + rnd() * 5); g.stroke(); }
        if (rnd() > 0.7) { const s = rnd() > 0.5; g.fillStyle = tone(80, v * 0.5); g.beginPath(); g.moveTo(s ? x + 2 : x + 62, y + 2); g.lineTo(s ? x + 13 : x + 50, y + 2); g.lineTo(s ? x + 2 : x + 62, y + 10); g.fill(); }
        g.restore();
      }
    }
    return;
  }
  g.fillStyle = tone(112, 104); g.fillRect(0, 0, 256, 256);
  for (const [x, y, w, h] of [[0, 0, 160, 128], [160, 0, 96, 128], [0, 128, 96, 128], [96, 128, 160, 128]]) {
    const v = 104 + rnd() * 46;
    g.fillStyle = tone(74, 40, 60); g.fillRect(x, y, w, h); g.fillStyle = tone(134, v * 1.24); g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = tone(126, v); g.fillRect(x + 4, y + 4, w - 7, h - 7);
    g.strokeStyle = tone(119, v * 0.86); g.lineWidth = 1.5; g.strokeRect(x + 17, y + 17, w - 34, h - 34);
    const rivet = (px, py) => { g.fillStyle = tone(92, v * 0.5, 40); g.beginPath(); g.arc(px + 0.7, py + 1.1, 4.6, 0, TAU); g.fill(); g.fillStyle = tone(156, v * 1.3); g.beginPath(); g.arc(px, py, 3.4, 0, TAU); g.fill(); g.fillStyle = tone(166, v * 1.5); g.beginPath(); g.arc(px - 0.6, py - 0.9, 1.6, 0, TAU); g.fill(); };
    for (let i = 11; i < w - 5; i += (w - 22) / Math.round((w - 22) / 18)) rivet(x + i, y + 11), rivet(x + i, y + h - 11);
    for (let i = 11 + (h - 22) / 6; i < h - 14; i += (h - 22) / 6) rivet(x + 11, y + i), rivet(x + w - 11, y + i);
    for (let i = 0; i < 16; i++) { const px = x + 14 + rnd() * (w - 28), l = 8 + rnd() * 52; g.globalAlpha = 0.3; g.fillStyle = tone(121, v * (0.5 + rnd() * 0.3), 190); g.fillRect(px, y + 14 + rnd() * 30, 1 + rnd() * 4, l); g.globalAlpha = 1; }
    for (let i = 0; i < 8; i++) { g.strokeStyle = tone(110, v * 1.5); g.lineWidth = 0.6; const px = x + 10 + rnd() * (w - 60), py = y + 10 + rnd() * (h - 20); g.beginPath(); g.moveTo(px, py); g.lineTo(px + 10 + rnd() * 34, py + (rnd() - 0.5) * 9); g.stroke(); }
  }
  for (let i = 0; i < 46; i++) { const x = rnd() * 256, y = rnd() * 256, r = 3 + rnd() * 15; g.globalAlpha = 0.09 + rnd() * 0.13; wrap(x, y, r, (a, b) => { g.fillStyle = tone(112, 70 + rnd() * 30, 230); g.beginPath(); g.ellipse(a, b, r, r * 0.6, 1, 0, TAU); g.fill(); }); }
  g.globalAlpha = 1;
}

export function buildFoundry(K) {
  const { put, C, halo, addGear, tube, MOLTEN, brick, dyn, stream, pool, cyl, R, vnoise } = K;
  const IRON = C(0.1, 0.105, 0.13), STEEL = C(0.2, 0.21, 0.26), DARK = C(0.045, 0.045, 0.056), COPPER = C(0.72, 0.31, 0.13), GOLD = C(0.95, 0.66, 0.24), SOOT = C(0.03, 0.026, 0.03);
  const HOT = C(3.1, 1.25, 0.2), WARM = C(1.5, 0.52, 0.08), ICE = C(0.35, 1.3, 1.6), STONE = C(0.2, 0.17, 0.165);
  const box = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z), ring = (r, t, x, y, z, seg = 40) => new TorusGeometry(r, t, 8, seg).rotateX(Math.PI / 2).translate(x, y, z);
  const pipe = (pts, r, col, kind = 'metal', seg = 26) => put(kind, new TubeGeometry(new CatmullRomCurve3(pts.map(p => new V(...p))), seg, r, 9), col);
  const flange = (x, y, z, r, axis) => { const g = new CylinderGeometry(r, r, 0.16, 16); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); put('metal', g.translate(x, y, z), STEEL); };

  // A blast furnace on its own brick tower.
  function furnace(x, z, y, s = 1, tall = 1) {
    const face = x < 0 ? 1 : -1, at = (a, r, h) => [x + Math.cos(a) * r * s, y + h * s, z + Math.sin(a) * r * s];
    const foot = MOLTEN - 1, top = y - 5.6 * s, h = top - foot;
    put('matte', new CylinderGeometry(3.1 * s, 3.9 * s, h, 28, Math.max(2, Math.round(h / 5))).translate(x, foot + h / 2, z), brick, 0, 1);
    for (let k = 0; k < Math.max(2, Math.round(h / 7)); k++) { const u = (k + 0.6) / Math.max(2, Math.round(h / 7)); put('metal', ring((3.9 - 0.8 * u) * s + 0.05, 0.17, x, foot + h * u, z), IRON); }
    put('matte', new CylinderGeometry(3.7 * s, 3.15 * s, 0.8 * s, 28).translate(x, top, z), STONE, 0, 1);
    const prof = [[2.5, -5.4], [3.05, -4.5], [3.15, -2.6], [2.95, -0.6], [2.62, 2.2], [2.3, 5.4 * tall], [2.02, 8.4 * tall], [2.02, 9 * tall], [2.4, 9.3 * tall], [2.4, 10.1 * tall], [1.5, 11.6 * tall], [1.02, 12.6 * tall], [1.02, 15.2 * tall], [1.3, 15.5 * tall], [1.3, 16 * tall], [0.1, 16.1 * tall]];
    put('metal', new LatheGeometry(prof.map(([r, h]) => new Vector2(r * s, h * s)), 32).translate(x, y, z), DARK);
    for (const [h, r] of [[-4.4, 3.12], [-2.5, 3.22], [-0.5, 3.02], [2.2, 2.7], [5.4 * tall, 2.38], [8.4 * tall, 2.1]]) { put('metal', ring(r * s, 0.12 * s, x, y + h * s, z), STEEL); put('brass', ring((r + 0.02) * s, 0.045 * s, x, y + (h + 0.19) * s, z), COPPER); }
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.2; put('metal', new TubeGeometry(new CatmullRomCurve3([[3.12, -4.6], [3.22, -2.6], [3.02, -0.6], [2.7, 2.2], [2.37, 5.4 * tall], [2.09, 8.3 * tall]].map(([r, h]) => new V(...at(a, r, h)))), 12, 0.1 * s, 5), IRON); }
    // Bustle pipe and its tuyeres, each with a glowing sight glass.
    put('metal', new TorusGeometry(4.05 * s, 0.4 * s, 12, 44).rotateX(Math.PI / 2).translate(x, y - 0.9 * s, z), IRON);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 + 0.39;
      pipe([at(a, 4.05, -1.1), at(a, 3.95, -2.3), at(a, 3.05, -3.1)], 0.19 * s, COPPER, 'brass', 10);
      const e = at(a, 3.36, -3.02); put('glow', new SphereGeometry(0.17 * s, 10, 8).translate(...e), HOT);
      const j = at(a, 4.05, -0.9); put('metal', new TorusGeometry(0.44 * s, 0.07 * s, 6, 16).rotateY(-a).translate(...j), STEEL);
    }
    // The tap: an arched mouth on the side facing the path, pouring steadily.
    const px = x + face * 3.0 * s;
    const mouth = new CircleGeometry(0.72 * s, 20, 0, Math.PI).rotateY(face * Math.PI / 2).translate(px + face * 0.24 * s, y - 4.05 * s, z);
    put('glow', mouth, HOT); put('glow', box(0.05, 0.5 * s, 1.44 * s, px + face * 0.22 * s, y - 4.3 * s, z), HOT);
    put('metal', new TorusGeometry(0.84 * s, 0.16 * s, 8, 20, Math.PI).rotateY(Math.PI / 2).translate(px + face * 0.2 * s, y - 4.05 * s, z), STEEL);
    put('metal', box(1.9 * s, 0.24 * s, 1.5 * s, px + face * 0.8 * s, y - 4.72 * s, z), IRON);
    for (const k of [-1, 1]) put('metal', box(1.9 * s, 0.42 * s, 0.18 * s, px + face * 0.8 * s, y - 4.48 * s, z + k * 0.72 * s), IRON);
    const drop = y - 4.6 * s - MOLTEN, m = new Mesh(new PlaneGeometry(1.2 * s, drop, 1, 1).rotateY(Math.PI / 2), stream), m2 = new Mesh(new PlaneGeometry(0.8 * s, drop).rotateY(0.35), stream);
    for (const q of [m, m2]) { q.position.set(px + face * 1.72 * s, MOLTEN + drop / 2, z); dyn.add(q); }
    halo(px + face * 1.5 * s, y - 4 * s, z, HOT, 1.5 * s); halo(px + face * 1.7 * s, MOLTEN + 0.8, z, WARM, 2.4 * s);
    // Service gallery.
    for (const h of [3.1, 9.7 * tall]) {
      const r = h < 4 ? 3.75 : 3.3;
      put('metal', new CylinderGeometry(r * s, r * s, 0.12, 32).translate(x, y + h * s, z), STEEL); put('metal', ring(r * s, 0.07, x, y + (h - 0.12) * s, z), IRON);
      put('metal', ring(r * s - 0.06, 0.035, x, y + h * s + 1, z), COPPER); put('metal', ring(r * s - 0.06, 0.025, x, y + h * s + 0.55, z), IRON);
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; put('metal', new CylinderGeometry(0.03, 0.03, 1, 5).translate(x + Math.cos(a) * (r * s - 0.06), y + h * s + 0.5, z + Math.sin(a) * (r * s - 0.06)), IRON); }
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3; tube(x + Math.cos(a) * r * s * 0.95, y + h * s - 0.1, z + Math.sin(a) * r * s * 0.95, x + Math.cos(a) * r * s * 0.7, y + (h - 1.3) * s, z + Math.sin(a) * r * s * 0.7, 0.06, 'metal', IRON); }
    }
    // Downcomer and flue, running away from the path to the wall.
    const o = -face, big = 0.62 * s, ty = y + 15.7 * tall * s;
    pipe([[x, ty - 0.6, z], [x + o * 0.4 * s, ty + 1.6 * s, z], [x + o * 2.6 * s, ty + 2 * s, z], [x + o * 5.4 * s, ty - 1.6 * s, z + 0.6], [x + o * 6.6 * s, y + 5 * s, z + 1], [x + o * 6.8 * s, y - 6 * s, z + 1]], big, IRON, 'metal', 40);
    for (const [fx, fy, fz, ax] of [[x + o * 6.62 * s, y + 5 * s, z + 1, 'y'], [x + o * 6.8 * s, y - 1 * s, z + 1, 'y'], [x + o * 2.2 * s, ty + 2.08 * s, z, 'x']]) flange(fx, fy, fz, big * 1.32, ax);
    put('matte', new CylinderGeometry(1.1 * s, 1.5 * s, y - 6 * s - foot, 14).translate(x + o * 6.8 * s, (y - 6 * s + foot) / 2, z + 1), brick, 0, 1);
    // A brass pressure dial with a cool lamp either side: the one cold note.
    const dx = x + face * 2.86 * s, dy = y + 0.9 * s;
    put('brass', new CylinderGeometry(0.72 * s, 0.72 * s, 0.24, 28).rotateZ(Math.PI / 2).translate(dx, dy, z), GOLD); put('glow', new CircleGeometry(0.56 * s, 28).rotateY(face * Math.PI / 2).translate(dx + face * 0.13, dy, z), C(0.34, 0.24, 0.12));
    put('glow', box(0.02, 0.44 * s, 0.05 * s, 0, 0.15 * s, 0).rotateX(0.7 + (z % 5) * 0.3).translate(dx + face * 0.15, dy, z), HOT);
    for (const k of [-1, 1]) put('glow', new SphereGeometry(0.1 * s, 8, 6).translate(dx + face * 0.05, dy + 0.1, z + k * 1.12 * s), ICE);
  }
  for (const [x, z, y, s, t] of K.furnaces) furnace(x, z, y, s, t);

  // Walls: buttresses, recessed furnace arches, balconies and tall windows.
  const arch = (w, h, r) => { const s = new Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, r, Math.PI, 0, true); s.lineTo(w, 0); s.closePath(); return s; };
  const bay = 26, near = 43;
  for (let i = 0, z = 15.5; z > -372; z -= bay, i++) for (const sx of [-1, 1]) {
    const zc = z - bay / 2, x = sx * near, inn = -sx;
    put('matte', new BoxGeometry(5, 78, 4.4, 1, 9, 1).translate(sx * 42.6, 25, z), brick, 0, 1);
    for (const [y, w] of [[-4, 5.9], [15.6, 5.7], [36, 5.5]]) { put('matte', box(w, 0.9, 5.2, sx * 42.4, y, z), STONE, 0, 1); put('metal', box(w - 0.3, 0.18, 5.4, sx * 42.4, y + 0.62, z), IRON); }
    put('metal', box(0.5, 60, 0.9, sx * 40, 26, z), IRON);
    // Furnace arch: thick dressed surround, dark throat, melt inside.
    const hot = (i + (sx > 0 ? 1 : 0)) % 2 === 0, y0 = -9 + (i % 3) * 2;
    const g = new ExtrudeGeometry(arch(7.4, 8, 7.4), { depth: 1.6, bevelEnabled: false, curveSegments: 18 }); g.deleteAttribute('uv');
    const hole = arch(5.9, 8, 5.9); const sur = arch(7.4, 8, 7.4); sur.holes.push(hole);
    put('matte', new ExtrudeGeometry(sur, { depth: 2.2, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.2, bevelSegments: 2, curveSegments: 20 }).rotateY(inn * Math.PI / 2).translate(sx * 43.6, y0, zc), STONE, 0, 1);
    put('metal', new TorusGeometry(5.95, 0.22, 8, 30, Math.PI).rotateY(Math.PI / 2).translate(sx * 41.7, y0 + 8, zc), COPPER);
    put('glow', box(0.1, 14, 11.8, sx * 43.55, y0 + 6.6, zc), hot ? C(0.32, 0.075, 0.012) : C(0.05, 0.014, 0.008));
    if (hot) {
      const m = new Mesh(new PlaneGeometry(9.6, 6.8).rotateY(inn * Math.PI / 2), pool); m.position.set(sx * 43.3, y0 + 3.4, zc); dyn.add(m); halo(sx * 41, y0 + 4, zc, WARM, 5);
      const d = y0 - MOLTEN + 0.4; if (d > 1) { const f = new Mesh(new PlaneGeometry(5.2, d).rotateY(Math.PI / 2), stream); f.position.set(sx * 40.6, MOLTEN + d / 2, zc); dyn.add(f); }
      put('metal', box(3.4, 0.5, 6.6, sx * 42, y0 - 0.1, zc), IRON);
    }
    for (let k = -2; k <= 2; k++) put('metal', new CylinderGeometry(0.13, 0.13, 13.6 - Math.abs(k) * 0.7, 6).translate(sx * 42.2, y0 + 6.5 - Math.abs(k) * 0.3, zc + k * 2.2), SOOT);
    // Balcony and its lamps.
    put('metal', box(3.2, 0.24, bay - 4, sx * 41.6, 17.4, zc), STEEL); put('metal', box(0.1, 0.1, bay - 4, sx * 40.1, 18.6, zc), COPPER); put('metal', box(0.06, 0.06, bay - 4, sx * 40.1, 18.05, zc), IRON);
    for (let k = 0; k < 11; k++) put('metal', box(0.07, 1.2, 0.07, sx * 40.1, 18, zc - 10 + k * 2), IRON);
    for (const k of [-6, 6]) { put('metal', box(0.7, 0.12, 0.12, sx * 41.4, 21.7, zc + k), IRON); put('glow', new SphereGeometry(0.26, 10, 8).translate(sx * 41, 21.4, zc + k), C(2.6, 1.5, 0.55)); halo(sx * 41, 21.4, zc + k, C(1.5, 0.8, 0.28), 1.5); }
    // Lancet windows: moonlight from outside, mullioned.
    for (const k of [-5.4, 0, 5.4]) {
      const win = new ExtrudeGeometry(arch(1.75, 13, 1.75), { depth: 0.1, bevelEnabled: false, curveSegments: 10 }).rotateY(inn * Math.PI / 2).translate(sx * 43.9, 31, zc + k);
      put('glow', win, C(0.42, 0.62, 1.0).multiplyScalar(k ? 0.85 : 1.15));
      const fr = arch(2.2, 13, 2.2); fr.holes.push(arch(1.72, 13, 1.72));
      put('matte', new ExtrudeGeometry(fr, { depth: 0.8, bevelEnabled: false, curveSegments: 10 }).rotateY(inn * Math.PI / 2).translate(sx * 43.9, 31, zc + k), STONE, 0, 1);
      put('metal', box(0.24, 14.6, 0.16, sx * 43.3, 38.3, zc + k), DARK); for (let q = 0; q < 5; q++) put('metal', box(0.2, 0.14, 3.4, sx * 43.3, 33 + q * 2.9, zc + k), DARK);
    }
    // Pipe runs with collars.
    for (const [y, r, col] of [[24.6, 0.55, IRON], [26.1, 0.3, COPPER], [-1 + 0 * i, 0.42, IRON]]) { pipe([[sx * 41.2, y, z], [sx * 41.2, y, zc], [sx * 41.2, y, z - bay]], r, col, 'metal', 4); flange(sx * 41.2, y, zc - 4, r * 1.35, 'z'); flange(sx * 41.2, y, zc + 7, r * 1.35, 'z'); }
    if (i % 3 === 1) { addGear(sx * 40.4, 25.4, zc, 5.4, 0.7, 'x', 0.12 * sx, {}); addGear(sx * 40.3, 25.4 + 5.6, zc - 5.6, 2.6, 0.6, 'x', -0.25 * sx, {}); }
  }
  // Travelling cranes overhead.
  for (const z of [-28, -112, -206, -274]) {
    for (const k of [-1.6, 1.6]) { put('metal', box(80, 1.5, 0.5, 0, 50, z + k), IRON); put('metal', box(80, 0.2, 0.9, 0, 50.8, z + k), STEEL); put('metal', box(80, 0.2, 0.9, 0, 49.2, z + k), STEEL); }
    for (let x = -36; x <= 36; x += 8) put('metal', box(0.3, 0.3, 3.4, x, 50.6, z), STEEL);
    const cx = z % 4 ? 14 : -15; put('metal', box(5, 2.2, 4.6, cx, 52, z), DARK); put('brass', new CylinderGeometry(0.9, 0.9, 4.2, 16).rotateX(Math.PI / 2).translate(cx, 52, z), COPPER);
  }
  // The crown at the far end of the Pour Line.
  const { x, y, z, r } = K.crown;
  put('matte', new CylinderGeometry(r * 0.72, r * 0.95, y - 3.6 - MOLTEN + 1, 28, 8).translate(x, (y - 3.6 + MOLTEN - 1) / 2, z), brick, 0, 1);
  for (const [h, q] of [[-3.6, 0.99], [-9, 0.76], [-20, 0.83], [-32, 0.9]]) { put('metal', ring(r * q, 0.26, x, y + h, z, 48), IRON); put('brass', ring(r * q + 0.05, 0.08, x, y + h + 0.36, z, 48), COPPER); }
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * TAU / 12, px = x + Math.cos(a) * (r - 0.55), pz = z + Math.sin(a) * (r - 0.55);
    if (Math.sin(a) > 0.86) continue;
    put('metal', new CylinderGeometry(0.2, 0.34, 2.1, 8).translate(px, y + 1.05, pz), DARK); put('brass', new CylinderGeometry(0.34, 0.26, 0.26, 8).translate(px, y + 2.1, pz), GOLD);
    put('glow', new SphereGeometry(0.2, 10, 8).translate(px, y + 2.42, pz), HOT); halo(px, y + 2.45, pz, WARM, 0.8); cyl(px, pz, 0.34, y + 2.1, 2.1, { noCam: true });
  }
}
