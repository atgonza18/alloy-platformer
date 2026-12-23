// Extra life for the Quench Gardens: a far city on the horizon, koi that leap
// beside the path, and strings of paper lanterns over the bridges.
import { Vector3, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, InstancedMesh, MeshStandardMaterial,
  Matrix4, Quaternion, Euler, Color, mergeGeometries } from './lib.js';

const V = Vector3;

// Silhouettes handed to the horizon shader. Radii match its other skylines.
export function farCity(R, blob) {
  const out = [];
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI / 2 + (i - 7) * 0.41 + (R() - 0.5) * 0.14, d = 470 + R() * 260, x = Math.cos(a) * d, z = Math.sin(a) * d, big = 20 + R() * 26, sky = i % 3 === 1, y = sky ? 34 + R() * 60 : -34;
    if (sky) out.push(blob(big, 3, 0.24, 1.6, 1.25, i * 2.7).scale(1, 0.3, 1).translate(x, y - big * 0.27, z));
    const n = 2 + (R() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const q = R() * 6.28, r = Math.sqrt(R()) * big * 0.7, px = x + Math.cos(q) * r, pz = z + Math.sin(q) * r, w = 4 + R() * 6, tiers = 2 + (R() * 4 | 0); let h = y;
      for (let t = 0; t < tiers; t++) {
        const s = w * (1 - t * 0.15);
        out.push(new CylinderGeometry(s * 0.62, s * 0.7, s * 1.25, 8).translate(px, h + s * 0.62, pz)); h += s * 1.25;
        out.push(new CylinderGeometry(s * 0.66, s * 1.5, s * 0.42, 8).translate(px, h + s * 0.2, pz)); h += s * 0.36;
      }
      out.push(new ConeGeometry(w * 0.3, w * 1.7, 7).translate(px, h + w * 0.8, pz));
    }
    if (i % 2) { // an aqueduct striding away to the side
      for (let k = 0; k < 5; k++) { const px = x + (k - 2) * 19 * Math.sin(a), pz = z - (k - 2) * 19 * Math.cos(a); out.push(new TorusGeometry(8, 1.5, 5, 18, Math.PI).rotateY(a + Math.PI / 2).translate(px, y + 16, pz)); for (const s of [-1, 1]) out.push(new CylinderGeometry(1.4, 2, 24, 6).translate(px + s * 9 * Math.sin(a), y + 6, pz - s * 9 * Math.cos(a))); }
    }
  }
  return out;
}

export function gardenLife({ W, scene, put, C, halo, touch, R }) {
  // Lantern strings, sagging from post to post.
  const cord = C(0.06, 0.09, 0.14), cols = [C(2.3, 0.62, 0.3), C(2.2, 1.35, 0.42), C(0.5, 1.7, 1.45)];
  for (const [x, z, w, y] of [[-1.28, -104.6, 6.2, 6.6], [1.54, -124.6, 6.2, 6.6], [-1.92, -145.9, 6.4, 6.2], [1.42, -166.2, 6.4, 6.2], [-1.29, -200.7, 5.3, 6.6], [2.56, -303.9, 7, 6.8], [0.3, -322, 6.6, 6.8], [0, -339, 7.4, 7], [0, -399.3, 7, 6.6]]) {
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1; pts.push(new V(x + u * w, y - 1.5 * (1 - u * u), z + 0.4 * Math.sin(i))); }
    const line = new CatmullRomCurve3(pts); put('metal', new TubeGeometry(line, 26, 0.025, 4), cord);
    for (const s of [-1, 1]) { put('metal', new CylinderGeometry(0.09, 0.16, y + 1.6, 8).translate(x + s * w, y / 2 - 0.8, z), cord); put('brass', new SphereGeometry(0.17, 10, 7).translate(x + s * w, y + 0.1, z), C(0.95, 0.66, 0.24)); }
    for (let i = 1; i < 8; i++) {
      const p = line.getPoint(i / 8), c = cols[i % 3];
      put('glow', new SphereGeometry(0.2, 10, 8).scale(1, 1.2, 1).translate(p.x, p.y - 0.36, p.z), c.clone().multiplyScalar(0.6));
      for (const k of [-0.24, 0.24]) put('brass', new CylinderGeometry(0.1, 0.1, 0.05, 8).translate(p.x, p.y - 0.36 + k, p.z), C(0.8, 0.5, 0.16));
      if (i % 2) halo(p.x, p.y - 0.36, p.z, c, 0.26);
    }
  }
  // Leaping koi. Each keeps to its own pool and clears the water on a beat.
  const body = new SphereGeometry(0.3, 14, 10).scale(0.62, 0.8, 1.9), tail = new ConeGeometry(0.34, 0.62, 4, 1).rotateX(Math.PI / 2).scale(0.22, 1, 1).translate(0, 0, -0.78), fin = new ConeGeometry(0.2, 0.36, 3).scale(0.2, 1, 1.4).translate(0, 0.3, 0.02);
  const geo = mergeGeometries([body, tail, fin, ...[-1, 1].map(s => new ConeGeometry(0.14, 0.4, 3).rotateZ(s * 1.9).translate(s * 0.24, -0.08, 0.25))].map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }));
  const n = touch ? 7 : 10, mesh = new InstancedMesh(geo, new MeshStandardMaterial({ roughness: 0.22, metalness: 0.12, envMapIntensity: 1.2 }), n);
  const tint = [0xff5a1f, 0xfff2df, 0xe2331d, 0xffa62e, 0x2b4fb0], spots = [];
  for (let z = -4; z > -402; z -= 9.5) for (const s of [-1, 1]) spots.push({ x: s * (6.6 + R() * 2.6), z: z + R() * 4, t: R() * 6, a: R() * 6.28, wet: true });
  for (let i = 0; i < n; i++) mesh.setColorAt(i, new Color(tint[i % 5]));
  mesh.frustumCulled = false; mesh.castShadow = true; scene.add(mesh);
  const m = new Matrix4(), q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), p = new V(), one = new V(1, 1, 1), nil = new V(0, 0, 0);
  return (t, focus, level, splash) => {
    let i = 0;
    for (const s of spots) {
      if (i >= n) break; const d = s.z - focus.z; if (d > 7 || d < -34) continue;
      const u = ((t + s.t) % 4.6) / 1.15, up = u < 1;
      if (up) { const h = 4 * u * (1 - u), k = (u - 0.5) * 3.4; p.set(s.x + Math.sin(s.a) * k, level - 0.35 + h * 1.9, s.z + Math.cos(s.a) * k); e.set(-Math.atan2((1 - 2 * u) * 7.6, 3.4) , s.a, Math.sin(t * 16) * 0.12); m.compose(p, q.setFromEuler(e), one); }
      else m.compose(p.set(s.x, -9, s.z), q, nil);
      if (up !== !s.wet) { s.wet = !up; splash && splash(s.x + Math.sin(s.a) * (up ? -1.7 : 1.7), s.z + Math.cos(s.a) * (up ? -1.7 : 1.7)); }
      mesh.setMatrixAt(i++, m);
    }
    mesh.count = i; mesh.instanceMatrix.needsUpdate = true;
  };
}
