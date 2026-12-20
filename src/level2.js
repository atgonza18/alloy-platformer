// The Resonant Chime-Spires, Sector 2: rock spires over a misty river, hung with bells, gongs, wind chimes and giant tuning forks.
// The level runs along -Z. This file only describes the place; the rules for magnets, enemies and ringing live in combat.js.
import * as THREE from 'three';
import { facetCrystal } from './surfaces.js';
import { createCritters } from './critters.js';

export function buildLevel2(K) {
  const { W, scene, put, prep, blob, halo, cyl, addBox, tube, rockIsland, grassAt, tree, decor, crystals, lantern, sign, drop, line, ring, core, checkpoint, brassMat, canvasTex, C, V3, TAU, R, vnoise, sstep, lerp, mergeGeometries, touch, SUN } = K;
  const { CYAN, PINK, GOLD, VIOLET, ROCK_A, ROCK_B } = K.COL;
  const WATER = -9;
  W.waterY = WATER; W.killY = WATER + 0.3; W.coresNeeded = 4; W.goal.set(0, 27, -281.5); W.hpMax = 3; W.spawn.set(0, 0, 4.4);
  const BR = C(0.95, 0.6, 0.2), BR_D = C(0.52, 0.31, 0.11), GOLDM = C(1.0, 0.72, 0.26), COPPER = C(0.9, 0.4, 0.18), IRON = C(0.2, 0.21, 0.26);
  brassMat.side = THREE.DoubleSide;
  const dyn = new THREE.Group(); scene.add(dyn);
  const mesh = (g, m, parent = dyn, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = shadow; parent.add(o); return o; };
  // a static brass part: built at the origin, turned, then set in place
  const B = (g, col, x, y, z, ry = 0, kind = 'brass') => { if (ry) g.rotateY(ry); g.translate(x, y, z); put(kind, g, col); };
  const rot = (lx, lz, ry) => [lx * Math.cos(ry) + lz * Math.sin(ry), -lx * Math.sin(ry) + lz * Math.cos(ry)];

  // ---------------- rock ----------------
  const spire = (cx, top, cz, r, o = {}) => rockIsland(cx, top, cz, r, top - WATER + 2.5, { col: true, straight: 2.2, h: top - WATER + 2, ...o });
  // a natural bridge between two spires: flat on top, arched and crumbling underneath
  const ridge = (x, y, z0, z1, w, th = 1.7) => {
    const len = Math.abs(z1 - z0), zc = (z0 + z1) / 2, sv = R() * 40;
    const g = new THREE.BoxGeometry(w, th, len, 8, 4, Math.max(6, Math.round(len * 1.5))), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let px = p.getX(i), py = p.getY(i); const pz = p.getZ(i), u = pz / len, below = (th / 2 - py) / th, edge = Math.abs(px) / (w / 2);
      if (below > 0.01) {
        const n = vnoise(px * 0.9 + sv, py * 0.9, (pz + zc) * 0.9) - 0.5;
        py += (1 - 4 * u * u) * th * 0.5 * below + n * 0.3 * below;
        px += (px > 0 ? 1 : -1) * (0.3 * Math.sin(below * Math.PI) + n * 0.5) * edge - px * 0.3 * below * below;
      } else px *= 1 + 0.1 * (vnoise(sv, 2, (pz + zc) * 0.6) - 0.5);
      p.setXYZ(i, px, py, pz);
    }
    g.translate(x, y - th / 2, zc); g.computeVertexNormals();
    const col = new THREE.Color();
    const pg = prep(g, (c, px, py, pz, nx, ny) => {
      if (ny > 0.8 && py > y - 0.04) grassAt(c, px, pz, sv, 0.5);
      else c.copy(ROCK_A).lerp(ROCK_B, sstep(y - 0.2, y - th, py)).multiplyScalar(0.82 + 0.34 * vnoise(px * 1.3, py * 2, pz * 1.3));
    }, 0, 1);
    const nr = pg.attributes.normal, pp = pg.attributes.position, sp = pg.attributes.sparkle, rk = pg.attributes.rock;
    for (let i = 0; i < nr.count; i++) if (nr.getY(i) > 0.8 && pp.getY(i) > y - 0.04) { sp.setX(i, 1); rk.setX(i, 0); }
    K.G.matte.push(pg);
    W.isles.push({ cx: x, top: y, cz: zc, r: Math.max(w, len) / 2, sv, far: false, rect: [w / 2 - 0.12, len / 2] });
    return addBox(x, y, zc, w * 0.92, len, th * 0.6, { noMesh: true });
  };
  // a polished brass disc to stand on, like a cymbal lying flat
  const disc = (x, y, z, r, h = 0.3) => {
    B(new THREE.CylinderGeometry(r, r * 0.95, h, 48), BR, x, y - h / 2, z);
    B(new THREE.TorusGeometry(r * 0.985, 0.05, 8, 64).rotateX(Math.PI / 2), GOLDM, x, y - 0.03, z);
    B(new THREE.TorusGeometry(r * 0.6, 0.028, 6, 48).rotateX(Math.PI / 2), BR_D, x, y + 0.004, z);
    B(new THREE.TorusGeometry(r * 0.3, 0.022, 6, 36).rotateX(Math.PI / 2), BR_D, x, y + 0.004, z);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B(new THREE.SphereGeometry(0.055, 8, 6), GOLDM, x + Math.cos(a) * r * 0.82, y + 0.012, z + Math.sin(a) * r * 0.82); }
    return cyl(x, z, r, y, h, { noCam: true });
  };

  // ---------------- instruments ----------------
  const INST = W.instruments = [];
  const bellGeo = new THREE.LatheGeometry([[0.5, 0], [0.528, 0.03], [0.505, 0.07], [0.44, 0.19], [0.37, 0.38], [0.315, 0.57], [0.275, 0.69], [0.2, 0.785], [0.09, 0.84], [0.0, 0.85]].map(([r, y]) => new THREE.Vector2(r, y)), 44);
  const bandGeo = new THREE.TorusGeometry(0.47, 0.022, 8, 44).rotateX(Math.PI / 2).translate(0, 0.135, 0);
  // a bell hung in a brass arch; it swings when struck
  const bell = (x, y, z, s, note, ry = 0, o = {}) => {
    const ph = 1.05 * s + 0.45, pw = 0.9 * s + 0.1, tr = 0.055 * s + 0.02;
    for (const sx of [-1, 1]) {
      const [ox, oz] = rot(sx * pw, 0, ry);
      B(new THREE.CylinderGeometry(tr, tr * 1.35, ph, 14), BR, x + ox, y + ph / 2, z + oz);
      B(new THREE.CylinderGeometry(tr * 2.1, tr * 2.4, 0.16, 14), BR_D, x + ox, y + 0.08, z + oz);
      B(new THREE.SphereGeometry(tr * 1.5, 12, 8), GOLDM, x + ox, y + ph, z + oz);
      cyl(x + ox, z + oz, tr * 2.2, y + ph, ph, { noCam: true });
    }
    B(new THREE.TorusGeometry(pw, tr, 10, 30, Math.PI), BR, x, y + ph, z, ry);
    B(new THREE.SphereGeometry(tr * 1.9, 12, 10), GOLDM, x, y + ph + pw + tr, z);
    const top = y + ph + pw - tr, bs = 1.22 * s, bh = 0.85 * bs;
    const pivot = new THREE.Group(); pivot.position.set(x, top, z); pivot.rotation.y = ry; dyn.add(pivot);
    mesh(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.24 * s, 8).translate(0, -0.12 * s, 0), brassMat, pivot);
    const b = mesh(bellGeo, brassMat, pivot); b.scale.setScalar(bs); b.position.y = -0.2 * s - bh;
    if (o.cam) cyl(x, z, 0.6 * s, top - 0.2 * s, bh + 0.05);
    const bd = mesh(bandGeo, brassMat, pivot); bd.scale.setScalar(bs); bd.position.y = -0.2 * s - bh;
    mesh(new THREE.SphereGeometry(0.1 * s, 12, 10), brassMat, pivot).position.y = -0.2 * s - bh - 0.02;
    const inst = { type: 'bell', pos: new V3(x, top - 0.2 * s - bh * 0.5, z), r: 0.6 * s + 0.15, note, big: !!o.big, range: o.range || 9, pivot, ringT: 0, cd: 0, id: INST.length, ...o };
    INST.push(inst); return inst;
  };
  // a giant tuning fork: too tall to hit by hand, so it has to be struck from a distance
  const forkGeo = (() => {
    const parts = [new THREE.SphereGeometry(0.3, 16, 12).translate(0, 0.3, 0), new THREE.CylinderGeometry(0.11, 0.15, 1.5, 14).translate(0, 1.3, 0),
      new THREE.TorusGeometry(0.42, 0.115, 12, 24, Math.PI).rotateZ(Math.PI).translate(0, 2.44, 0)];
    for (const sx of [-1, 1]) { parts.push(new THREE.CylinderGeometry(0.115, 0.115, 3.5, 14).translate(sx * 0.42, 4.19, 0)); parts.push(new THREE.SphereGeometry(0.115, 14, 8).translate(sx * 0.42, 5.94, 0)); }
    return mergeGeometries(parts.map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
  })();
  const fork = (x, y, z, s, note, ry = 0, o = {}) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0xf3b540, metalness: 1, roughness: 0.2, envMapIntensity: 1.3, emissive: new THREE.Color(0.05, 0.03, 0.005) });
    const m = mesh(forkGeo, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry;
    const inst = { type: 'fork', pos: new V3(x, y + 4.4 * s, z), r: 0.9 * s, note, dur: 9, range: 7, mesh: m, mat, ringT: 0, cd: 0, id: INST.length, s, ...o };
    INST.push(inst); return inst;
  };
  // a gong in a frame
  const gong = (x, y, z, s, ry = 0, o = {}) => {
    for (const sx of [-1, 1]) { const [ox, oz] = rot(sx * 1.55 * s, 0, ry); B(new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 3.3 * s, 12), BR_D, x + ox, y + 1.65 * s, z + oz); B(new THREE.SphereGeometry(0.14 * s, 12, 8), GOLDM, x + ox, y + 3.3 * s, z + oz); cyl(x + ox, z + oz, 0.2 * s, y + 3.3 * s, 3.3 * s, { noCam: true }); }
    B(new THREE.CylinderGeometry(0.07 * s, 0.07 * s, 3.5 * s, 10).rotateZ(Math.PI / 2), BR_D, x, y + 3.12 * s, z, ry);
    const pivot = new THREE.Group(); pivot.position.set(x, y + 3.05 * s, z); pivot.rotation.y = ry; dyn.add(pivot);
    const dg = mergeGeometries([new THREE.CylinderGeometry(1.2, 1.2, 0.07, 48).rotateX(Math.PI / 2), new THREE.TorusGeometry(1.2, 0.05, 8, 48), new THREE.SphereGeometry(0.34, 20, 10).scale(1, 1, 0.3), new THREE.TorusGeometry(0.72, 0.018, 6, 40).translate(0, 0, 0.036), new THREE.TorusGeometry(0.72, 0.018, 6, 40).translate(0, 0, -0.036)].map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
    const d = mesh(dg, brassMat, pivot); d.scale.setScalar(s); d.position.y = -1.45 * s;
    for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36 * s, 5).translate(sx * 0.6 * s, -0.16 * s, 0), brassMat, pivot, false);
    const inst = { type: 'gong', pos: new V3(x, y + 1.6 * s, z), r: 1.25 * s, note: 0, range: 15, pivot, ringT: 0, cd: 0, id: INST.length, ...o };
    INST.push(inst); return inst;
  };
  // wind chimes on a shepherd's crook
  const chimeGeo = (() => {
    const parts = [new THREE.CylinderGeometry(0.3, 0.3, 0.035, 24).translate(0, -0.3, 0), new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4).translate(0, -0.15, 0), new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14).translate(0, -0.95, 0), new THREE.CylinderGeometry(0.006, 0.006, 1.3, 4).translate(0, -0.95, 0), new THREE.BoxGeometry(0.16, 0.26, 0.012).translate(0, -1.7, 0)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, len = 0.62 + 0.16 * ((i * 5) % 6); parts.push(new THREE.CylinderGeometry(0.034, 0.034, len, 10).translate(Math.cos(a) * 0.23, -0.4 - len / 2, Math.sin(a) * 0.23)); }
    return mergeGeometries(parts.map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
  })();
  const windChime = (x, y, z, dir = 1, hgt = 3.5) => {
    B(new THREE.CylinderGeometry(0.05, 0.075, hgt - 0.5, 10), BR_D, x, y + (hgt - 0.5) / 2, z);
    B(new THREE.TorusGeometry(0.5, 0.05, 8, 16, Math.PI / 2).rotateZ(Math.PI / 2).translate(0.5, 0, 0), BR_D, x, y + hgt - 0.5, z, dir < 0 ? Math.PI : 0);
    tube(x + dir * 0.5, y + hgt, z, x + dir * 1.05, y + hgt, z, 0.05, 'brass', BR_D);
    B(new THREE.SphereGeometry(0.08, 10, 8), GOLDM, x + dir * 1.05, y + hgt, z);
    cyl(x, z, 0.12, y + hgt - 0.5, hgt - 0.5, { noCam: true });
    const px = x + dir * 1.0;
    const pivot = new THREE.Group(); pivot.position.set(px, y + hgt - 0.04, z); dyn.add(pivot);
    mesh(chimeGeo, brassMat, pivot);
    const inst = { type: 'chime', pos: new V3(px, y + hgt - 1.0, z), r: 0.6, note: INST.length, range: 0, pivot, ringT: 0, cd: 0, id: INST.length, sway: R() * 6 };
    INST.push(inst); return inst;
  };

  // ---------------- magnets ----------------
  W.anchors = []; W.scrap = []; W.piles = [];
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd9733a, metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3e48, metalness: 0.9, roughness: 0.42, envMapIntensity: 1.3 });
  const coilGeo = mergeGeometries([0, 1, 2, 3, 4, 5].map(i => new THREE.TorusGeometry(0.17, 0.042, 8, 20).rotateX(Math.PI / 2).translate(0, -0.25 + i * 0.1, 0)).map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
  // a copper coil the magnet can latch on to; mount = where its bracket is fixed
  const anchor = (x, y, z, mx, my, mz) => {
    tube(mx, my, mz, x, y + 0.45, z, 0.06, 'brass', BR_D);
    B(new THREE.SphereGeometry(0.11, 10, 8), GOLDM, x, y + 0.45, z);
    const g = new THREE.Group(); g.position.set(x, y, z); dyn.add(g);
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.78, 12), ironMat, g); mesh(coilGeo, copperMat, g);
    const tipMat = new THREE.MeshBasicMaterial({ color: C(0.4, 1.3, 2.2) });
    mesh(new THREE.SphereGeometry(0.13, 14, 10), tipMat, g, false).position.y = -0.44;
    const a = { pos: new V3(x, y, z), group: g, tipMat, hot: 0, id: W.anchors.length }; W.anchors.push(a); return a;
  };
  // a ring coil on a mast. It does not hold you: it swallows you and hurls you on to the next ring of its line
  const nonIdx = (g) => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; };
  const RING_R = 1.15;
  const ringCoreGeo = new THREE.TorusGeometry(RING_R, 0.07, 8, 44);
  const ringWindGeo = mergeGeometries(Array.from({ length: 26 }, (_, i) => nonIdx(new THREE.TorusGeometry(0.11, 0.036, 5, 10).rotateX(Math.PI / 2).translate(RING_R, 0, 0).rotateZ(i / 26 * TAU + 0.12))));
  const ringShoeGeo = mergeGeometries([0, 1, 2, 3].map(i => nonIdx(new THREE.BoxGeometry(0.2, 0.34, 0.34).translate(RING_R, 0, 0).rotateZ(i * Math.PI / 2 + Math.PI / 4))));
  const ringGlowGeo = new THREE.TorusGeometry(RING_R - 0.17, 0.022, 6, 48);
  W.lines = [];
  const coilLine = (pts, land) => {
    const line = { rings: [], land: new V3(land[0], land[1], land[2]), id: W.lines.length }; W.lines.push(line);
    pts.forEach(([x, y, z], i) => {
      const a0 = pts[Math.max(0, i - 1)], a1 = i === pts.length - 1 ? land : pts[i + 1];
      const g = new THREE.Group(); g.position.set(x, y, z); g.lookAt(x + a1[0] - a0[0], y + (a1[1] - a0[1]) * (i === pts.length - 1 ? 0.3 : 1), z + a1[2] - a0[2]); dyn.add(g);
      mesh(ringCoreGeo, ironMat, g); mesh(ringWindGeo, copperMat, g); mesh(ringShoeGeo, brassMat, g);
      const tipMat = new THREE.MeshBasicMaterial({ color: C(0.4, 1.3, 2.2) });
      mesh(ringGlowGeo, tipMat, g, false);
      const top = y - RING_R - 0.1, H = top - (WATER - 1.5);
      B(new THREE.CylinderGeometry(0.06, 0.2, H, 10), BR_D, x, top - H / 2, z); B(new THREE.SphereGeometry(0.14, 12, 8), GOLDM, x, top, z);
      B(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 12), BR, x, top - 1.3, z); B(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 12), BR, x, top - 6.3, z);
      const a = { pos: new V3(x, y, z), group: g, tipMat, hot: 0, id: W.anchors.length, line, i, range: 6.5, haloY: 0, haloS: 2.0 }; W.anchors.push(a); line.rings.push(a);
    });
    return line;
  };
  const scrapGeos = [0, 1, 2].map(i => { const g = blob(0.21, 2, 0.34, 1.7, 0.8, 11 + i * 7.3); return g; });
  const scrapPile = (x, y, z, n = 3) => {
    B(new THREE.CylinderGeometry(0.95, 1.05, 0.12, 28), IRON, x, y + 0.06, z); B(new THREE.TorusGeometry(0.95, 0.04, 6, 36).rotateX(Math.PI / 2), COPPER, x, y + 0.12, z);
    W.noGrass.push({ x, z, y, r0: -1, r1: 1.15 });
    const pile = { pos: new V3(x, y, z), n }; W.piles.push(pile);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + 0.5, hx = x + Math.cos(a) * 0.45, hz = z + Math.sin(a) * 0.45;
      const m = mesh(scrapGeos[i % 3], ironMat.clone()); m.material.emissive = new THREE.Color(0, 0, 0);
      W.scrap.push({ home: new V3(hx, y + 0.3, hz), pos: new V3(hx, y + 0.3, hz), vel: new V3(), state: 'idle', t: 0, mesh: m, spin: R() * 6, pile, helmet: false });
    }
  };

  // ---------------- things sound can change ----------------
  W.resPlats = []; W.barriers = []; W.clock = 0;
  const resMat = () => new THREE.ShaderMaterial({
    uniforms: { uTime: W.uTime, uK: { value: 0 }, uWarn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime, uK, uWarn;
void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
  float w = 0.5 + 0.5 * sin(r * 24.0 - uTime * 7.0), rim = smoothstep(0.84, 0.97, r), a2 = atan(p.y, p.x);
  float spokes = 0.5 + 0.5 * sin(a2 * 12.0 + uTime * 1.5);
  float a = (0.34 + 0.34 * w * w + 0.5 * rim + 0.1 * spokes * (1.0 - r)) * uK * (1.0 - uWarn * 0.7 * (0.5 + 0.5 * sin(uTime * 24.0)));
  vec3 col = mix(vec3(1.25, 0.8, 0.25), vec3(1.6, 1.3, 0.75), w) * (0.5 + 0.5 * w + 0.8 * rim);
  gl_FragColor = vec4(col, a); }`,
  });
  // a set of platforms made of sound: solid only while their note rings (or for good, once `keep` is set)
  const resBridge = (pts, r = 1.7) => {
    const br = { plats: [], t: 0, k: 0, keep: false, id: W.resPlats.length };
    for (const [x, y, z] of pts) {
      const c = cyl(x, z, r, y, 0.3, { noCam: true }); c.off = true;
      const mat = resMat(), m = mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), mat, dyn, false); m.position.set(x, y, z); m.visible = false; m.renderOrder = 3;
      br.plats.push({ c, m, mat, x, y, z, r });
    }
    W.resPlats.push(br); return br;
  };
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xc86bff, metalness: 0.15, roughness: 0.08, envMapIntensity: 2.4, flatShading: true, emissive: new THREE.Color(0.42, 0.12, 0.6), transparent: true, opacity: 0.93 });
  // a wall of crystal across the path; the right note shatters it
  const toughMat = shardMat.clone(); toughMat.color.set(0xffa83a); toughMat.emissive.setRGB(0.55, 0.26, 0.04);
  facetCrystal(shardMat,W.detailTex);
  facetCrystal(toughMat,W.detailTex);
  const barrier = (x, y, z, w, hgt, tough = false) => {
    const parts = [];
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) {
      const h = hgt * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.4 + 1))) * (i % 3 === 1 ? 1 : 0.8), wd = 0.34 + 0.16 * ((i * 7) % 5) / 4;
      const g = new THREE.CylinderGeometry(0.03, wd * 0.8, h, 6, 2), p = g.attributes.position, k = wd / ((0.03 + wd * 0.8) / 2);
      for (let v = 0; v < p.count; v++) if (Math.abs(p.getY(v)) < 0.001) p.setXYZ(v, p.getX(v) * k, h * 0.2, p.getZ(v) * k);
      g.translate(0, h / 2, 0); g.rotateZ((i / (n - 1) - 0.5) * -0.55 + Math.sin(i * 5.1) * 0.12); g.rotateX(Math.sin(i * 3.3) * 0.2);
      g.translate((i / (n - 1) - 0.5) * w * 0.92, -0.1, Math.sin(i * 1.7) * 0.22);
      const ng = g.toNonIndexed(); ng.deleteAttribute('uv'); ng.computeVertexNormals(); parts.push(ng);
    }
    const m = mesh(mergeGeometries(parts), tough ? toughMat : shardMat, dyn, false); m.position.set(x, y, z);
    const c = addBox(x, y + 8, z, w, 0.9, 8.5, { noMesh: true });
    const b = { pos: new V3(x, y + hgt * 0.45, z), w, hgt, c, mesh: m, broken: false, tough, id: W.barriers.length };
    halo(x, y + hgt * 0.5, z, tough ? GOLD : VIOLET, 0.3); W.barriers.push(b); return b;
  };

  // =====================================================================
  // 0. Arrival mesa: a first fight, a bell, a wall of crystal
  // =====================================================================
  checkpoint(0, 0, 4.4);
  spire(0, 0, 0, 9.5);
  disc(0, 0.07, 4.4, 2.5, 0.28);
  tree(-6.2, 0, 3.2, 1.25); tree(6.6, 0, 1.2, 1.0, true); tree(-7.2, 0, -3.6, 0.9, true);
  crystals(7.2, 0, -5.4, 4, 1.0, CYAN); crystals(-3.2, 0, 7.4, 3, 0.8, VIOLET); crystals(4.6, 0, 6.6, 3, 0.7, PINK);
  lantern(-2.6, 0, 1.6, 2.2); lantern(2.6, 0, 1.6, 2.2);
  decor(0, 0, 0, 9.5, 14, 1);
  ring(0, .87, 4.4, 1.7, 6);
  for(let i=0;i<4;i++) drop(-.79*Math.cos(i*1.36),.76,.5-1.9*i);
  // The arrival bell hangs beside the path. A bell on the camera axis
  // used to pull the entire view through the arch on every jump.
  bell(-4.94, 0, 6.15, 1.12, 3, .52, { cam:true });
  const bell0 = bell(-4.4, 0, -5.6, 1.0, 0, 0.5);
  sign(5.4, 2.7, -4.6, ['SPIN STRIKE', touch ? 'Tap ATTACK to whip round' : 'Press F to whip round', 'It hits chimebacks and rings brass'], '#ffd76a', -0.55);
  sign(-7.4, 3.6, -8.2, ['SOUND BREAKS CRYSTAL', 'Strike the bell'], '#d58cff', 0.5);
  ridge(0, 0, -8.6, -17.4, 3.3);
  const wall0 = barrier(0, 0, -12.6, 3.5, 4.4); bell0.breaks = wall0;
  line(0, 0.85, -14.5, 0, 0.85, -17, 3);
  // stepping spires, with wind chimes overhead
  spire(0, 0, -20.6, 3.7);
  windChime(-2.5, 0, -21.4, 1);
  ring(0, 0.9, -20.6, 1.6, 5);
  spire(4.2, 1.1, -28, 2.7); drop(4.2, 2.0, -28, true);
  spire(-0.6, 2.2, -35, 2.9); windChime(1.7, 2.2, -36.2, -1); line(-0.6, 3.1, -34, -0.6, 3.1, -36, 2);
  crystals(-2.0, 2.2, -36.2, 3, 0.6, PINK);

  // =====================================================================
  // 1. Shrine mesa: the Mag-Gyro harness, loose iron, the first tuning fork
  // =====================================================================
  spire(0, 3.2, -47.5, 8.5);
  checkpoint(0, 3.2, -41.2);
  W.harness = { pos: new V3(0, 3.2 + 1.45, -45), taken: false };
  disc(0, 3.2 + 0.22, -45, 1.5, 0.22);
  for (const sx of [-1, 1]) { B(new THREE.CylinderGeometry(0.1, 0.14, 2.6, 12), BR_D, sx * 2.3, 3.2 + 1.3, -45); B(coilGeo.clone().scale(1.5, 1.5, 1.5), COPPER, sx * 2.3, 3.2 + 2.3, -45); B(new THREE.SphereGeometry(0.2, 14, 10), C(0.5, 1.4, 2.2), sx * 2.3, 3.2 + 2.85, -45, 0, 'glow'); halo(sx * 2.3, 3.2 + 2.85, -45, CYAN, 0.35); cyl(sx * 2.3, -45, 0.2, 3.2 + 2.6, 2.6, { noCam: true }); }
  tree(-6.4, 3.2, -44, 1.15); tree(6.2, 3.2, -49.8, 1.05, true);
  crystals(6.6, 3.2, -43.2, 4, 0.9, VIOLET); crystals(-2.8, 3.2, -54.6, 3, 0.7, CYAN);
  decor(0, 3.2, -47.5, 8.5, 12, 0);
  scrapPile(1.6, 3.2, -51.4);
  sign(4.6, 6.2, -53.4, ['MAG-GYRO HARNESS', touch ? 'Hold MAGNET to pull loose iron into orbit' : 'Hold Q to pull loose iron into orbit', touch ? 'ATTACK throws it at the ringed target' : 'F throws it at the ringed target'], '#5fe0ff', -0.5);
  // a core hidden under a slab: only a puddle fits
  { const tx = -5.0, tz = -50.4, ty = 3.2;
    const g = blob(1, 4, 0.1, 1.3, 1, 5.5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 2.5, Math.max(-0.45, Math.min(0.62, p.getY(i) * 0.75)), p.getZ(i) * 2.5);
    g.computeVertexNormals(); g.translate(tx, ty + 1.12, tz);
    put('matte', g, (c, x, y, z) => c.copy(ROCK_A).lerp(ROCK_B, sstep(ty + 1.3, ty + 0.6, y)).multiplyScalar(0.85 + 0.3 * vnoise(x, y * 2, z)), 0, 1);
    const c = addBox(tx, ty + 1.7, tz, 4.3, 4.3, 1.15, { noMesh: true }); c.noCam = true;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { put('matte', blob(0.42, 2, 0.2, 1.5, 0.9, sx * 3 + sz).translate(tx + sx * 1.75, ty + 0.25, tz + sz * 1.75), ROCK_B, 0, 1); cyl(tx + sx * 1.75, tz + sz * 1.75, 0.4, ty + 0.56, 0.56, { noCam: true }); }
    W.noGrass.push({ x: tx, z: tz, y: ty, r0: -1, r1: 2.3 });
    core(tx, ty + 0.4, tz, 1.0); halo(tx, ty + 0.3, tz, GOLD, 0.25);
  }
  // the fork stands on its own needle of rock, out over the drop
  spire(6.4, 1.6, -61.5, 1.5, { noCollide: true });
  const fork1 = fork(6.4, 1.5, -61.5, 1.0, 1, 0.5);
  fork1.bridge = resBridge([[0, 3.5, -59.4], [0, 3.9, -63.3], [0, 4.3, -67.2]]);
  sign(-4.8, 6.0, -55.6, ['RESONANCE BRIDGE', 'Ring the tuning fork', 'Cross while the note lasts'], '#ffd76a', 0.45);
  line(0, 4.5, -59.4, 0, 5.3, -67.2, 3);

  // =====================================================================
  // 2. Chimeback terrace: a gong, four chimebacks, a gate that opens when they are beaten
  // =====================================================================
  spire(0, 4.6, -81, 10.6);
  checkpoint(0, 4.6, -72.6);
  tree(-8, 4.6, -76.4, 1.2, true); tree(8.2, 4.6, -84.6, 1.1); tree(-7.4, 4.6, -88, 0.9);
  crystals(8.6, 4.6, -76, 4, 1.0, PINK); crystals(-8.8, 4.6, -82.4, 3, 0.8, CYAN);
  decor(0, 4.6, -81, 10.6, 16, 2);
  scrapPile(5.6, 4.6, -75.2);
  gong(5.6, 4.6, -87.2, 1.0, -0.6);
  windChime(-7.4, 4.6, -85.6, 1);
  core(-7.2, 4.6 + 5.3, -79.4, 1.3); line(-7.2, 6.6, -79.4, -7.2, 8.6, -79.4, 3);
  sign(-5.6, 7.4, -73.6, ['IRON HELMETS', 'Nothing dents an iron bell', touch ? 'MAGNET rips it off' : 'Your magnet (Q) rips it off'], '#5fe0ff', 0.5);
  ring(0, 5.5, -81, 3.2, 8);
  // the gate: two pillars and a brass portcullis
  for (const sx of [-1, 1]) { spire(sx * 3.1, 11.6, -92.2, 1.45, { straight: 7.4, h: 8 }); lantern(sx * 2.2, 4.6, -89.6, 2.2); }
  B(new THREE.TorusGeometry(1.75, 0.12, 10, 24, Math.PI), BR, 0, 9.2, -92.2);
  { const parts = [];
    for (let i = 0; i < 7; i++) parts.push(new THREE.CylinderGeometry(0.06, 0.06, 5.6 - Math.abs(i - 3) * 0.28, 8).translate(-1.5 + i * 0.5, (5.6 - Math.abs(i - 3) * 0.28) / 2, 0));
    for (const yy of [0.5, 2.1, 3.7]) parts.push(new THREE.CylinderGeometry(0.045, 0.045, 3.3, 8).rotateZ(Math.PI / 2).translate(0, yy, 0));
    const m = mesh(mergeGeometries(parts.map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; })), brassMat); m.position.set(0, 4.6, -92.2);
    const c = addBox(0, 13, -92.2, 3.4, 0.5, 8.6, { noMesh: true });
    W.gate = { mesh: m, c, open: false, k: 0, y: 4.6, pos: new V3(0, 6.4, -92.2) };
  }
  ridge(0, 4.6, -91.4, -99.6, 3.4);
  core(0, 5.8, -95.6, 1.3);
  // a second fork, a second bridge, a bonus core
  spire(13.4, 3.0, -87.4, 1.5, { noCollide: true });
  const fork2 = fork(13.4, 2.9, -87.4, 1.0, 3, -0.4);
  fork2.bridge = resBridge([[12.5, 5.1, -80.4], [15.2, 5.7, -80.4]], 1.5);
  spire(18.8, 6.3, -80.4, 3.2);
  core(18.8, 7.5, -80.4, 1.3); crystals(20.2, 6.3, -81.6, 3, 0.8, VIOLET); tree(19.4, 6.3, -78.6, 0.8, true, false);

  // =====================================================================
  // 3. The climb: copper coils up the face of the big spire
  // =====================================================================
  spire(0, 4.6, -103.4, 4.7);
  checkpoint(0, 4.6, -101.6);
  sign(4.4, 7.6, -102.4, ['MAG-PULL', touch ? 'Jump, then hold MAGNET near a copper coil' : 'Jump, then hold Q near a copper coil', 'Jump again to let go'], '#5fe0ff', -0.6);
  B(new THREE.CylinderGeometry(0.08, 0.12, 5.9, 10), BR_D, -3.5, 4.6 + 2.95, -104.7); cyl(-3.5, -104.7, 0.14, 10.5, 5.9, { noCam: true });
  anchor(-2.6, 10.4, -103.6, -3.5, 10.5, -104.7);
  anchor(2.8, 13.8, -108.6, 3.6, 14.4, -112.6);
  spire(0, 15, -122, 10.2);
  B(new THREE.CylinderGeometry(0.09, 0.13, 5.6, 10), BR_D, 0, 15 + 2.8, -114.9); cyl(0, -114.9, 0.15, 20.6, 5.6, { noCam: true });
  anchor(0, 20.3, -113.2, 0, 20.6, -114.9);
  core(0, 18.9, -113.2, 1.3); drop(0.1, 11.2, -106, true); drop(1.4, 15.4, -111.6, true);

  // =====================================================================
  // 4. Melody plaza: three bells, largest to smallest
  // =====================================================================
  checkpoint(0, 15, -118.6);
  tree(-8, 15, -124.6, 1.2); tree(8.2, 15, -118.8, 1.0, true);
  crystals(8.4, 15, -127, 4, 1.0, CYAN); crystals(-8.2, 15, -117.6, 3, 0.8, PINK);
  decor(0, 15, -122, 10.2, 14, 1);
  scrapPile(3.4, 15, -119.4);
  const mb = [bell(-5.6, 15, -121.4, 1.45, 0, 0.9, { big: true }), bell(5.4, 15, -124.4, 1.05, 2, -0.8), bell(-1.8, 15, -128.6, 0.72, 4, 0.2)];
  mb.forEach((b, i) => { b.melody = i; });
  sign(0, 19.0, -131.8, ['THREE BELLS', 'Ring them largest to smallest'], '#ffd76a', 0);
  // the gate of sound at the far edge: three lamps and a bridge that stays once the tune is right
  const lampMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: C(0.16, 0.12, 0.08) }));
  for (const sx of [-1, 1]) { B(new THREE.CylinderGeometry(0.13, 0.18, 4.2, 14), BR, sx * 2.1, 15 + 2.1, -131.2); cyl(sx * 2.1, -131.2, 0.22, 19.2, 4.2, { noCam: true }); }
  B(new THREE.TorusGeometry(2.1, 0.13, 10, 30, Math.PI), BR, 0, 19.2, -131.2);
  lampMats.forEach((m, i) => { const a = Math.PI * (0.25 + 0.25 * i); mesh(new THREE.SphereGeometry(0.2, 14, 10), m, dyn, false).position.set(Math.cos(a) * 2.1, 19.2 + Math.sin(a) * 2.1, -131.0); });
  const bridge2 = resBridge([[0, 15, -134.6], [0, 15, -138.6], [0, 15, -142.6], [0, 15, -146.6], [0, 15, -150.6]]);
  W.melody = { bells: mb, progress: 0, solved: false, bridge: bridge2, lampMats, failT: 0 };
  core(0, 16.3, -142.6, 1.3); line(0, 15.9, -134.6, 0, 15.9, -150.6, 5);

  // =====================================================================
  // 5. The Great Bell and the way out
  // =====================================================================
  spire(0, 15, -164.5, 11.2);
  checkpoint(0, 15, -155.8);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const px = sx * 4.0, pz = -165 + sz * 4.0;
    B(new THREE.CylinderGeometry(0.3, 0.38, 9.6, 18), BR, px, 15 + 4.8, pz); B(new THREE.CylinderGeometry(0.5, 0.56, 0.4, 18), BR_D, px, 15.2, pz); B(new THREE.CylinderGeometry(0.46, 0.34, 0.4, 18), GOLDM, px, 15 + 9.5, pz);
    cyl(px, pz, 0.45, 15 + 9.6, 9.6, { noCam: true });
  }
  B(new THREE.TorusGeometry(5.66, 0.24, 10, 48).rotateX(Math.PI / 2), BR_D, 0, 15 + 9.8, -165);
  B(new THREE.SphereGeometry(5.7, 40, 14, 0, TAU, 0, Math.PI / 2).scale(1, 0.62, 1), BR, 0, 15 + 9.9, -165);
  B(new THREE.SphereGeometry(0.42, 16, 12), GOLDM, 0, 15 + 13.7, -165); B(new THREE.ConeGeometry(0.2, 1.0, 12), GOLDM, 0, 15 + 14.5, -165);
  { const pivot = new THREE.Group(); pivot.position.set(0, 15 + 9.9, -165); dyn.add(pivot);
    const b = mesh(bellGeo, brassMat, pivot); b.scale.setScalar(4.3); b.position.y = -0.4 - 0.85 * 4.3;
    const bd = mesh(bandGeo, brassMat, pivot); bd.scale.setScalar(4.3); bd.position.y = -0.4 - 0.85 * 4.3;
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8).translate(0, -0.2, 0), brassMat, pivot);
    mesh(new THREE.SphereGeometry(0.36, 16, 12), brassMat, pivot).position.y = -0.4 - 0.85 * 4.3 + 0.1;
    INST.push({ type: 'bell', pos: new V3(0, 15 + 7.4, -165), r: 2.3, note: 0, big: true, great: true, range: 26, pivot, ringT: 0, cd: 0, id: INST.length });
  }
  tree(-8.6, 15, -160.6, 1.3, true); tree(8.4, 15, -169.4, 1.15); tree(-7.8, 15, -170.6, 0.9);
  crystals(8.8, 15, -160.4, 5, 1.1, PINK); crystals(-9, 15, -165.6, 4, 0.9, CYAN); crystals(6.2, 15, -173, 3, 0.8, VIOLET);
  lantern(-2.4, 15, -157.6, 2.3); lantern(2.4, 15, -157.6, 2.3);
  decor(0, 15, -164.5, 11.2, 16, 2);
  scrapPile(-6.2, 15, -158.4);
  ring(0, 15.9, -160.2, 2.6, 8);
  disc(0, 15.07, -165, 2.6, 0.28);

  // chimebacks. type 0 rammer (charges), 1 bellhead (iron bell helmet, ground slam), 2 crystalback (lobs shards), 3 wingchime (flies, dives)
  W.enemySpawns = [
    { x: -2.6, y: 0, z: -4.4, r: 2.2, type: 0 }, { x: 4.4, y: 0, z: -5.6, r: 2.2, type: 0 },   // out of sight range of the spawn: the first fight starts when the player walks up
    { x: -0.6, y: 2.2, z: -35.6, r: 1.1, type: 2 },
    { x: 2.6, y: 3.2, z: -48.6, r: 3, type: 1 },
    { x: -4, y: 4.6, z: -78, r: 3.2, type: 0, arena: true }, { x: 4.4, y: 4.6, z: -81.6, r: 3.2, type: 0, arena: true }, { x: -2, y: 4.6, z: -86, r: 3, type: 1, arena: true }, { x: -6.6, y: 4.6, z: -83.4, r: 1.6, type: 2, arena: true },
    { x: -3.6, y: 15, z: -124.6, r: 2.6, type: 1 }, { x: 3.2, y: 15, z: -124, r: 3, type: 3 },
    { x: -4.2, y: 15, z: -161.4, r: 3, type: 0 }, { x: 6.2, y: 15, z: -169.2, r: 2, type: 2 },
    { x: 2.5, y: 15.8, z: -188, r: 4, type: 3 },
    { x: 6.8, y: 17.4, z: -250, r: 1.4, type: 2 }, { x: 5.4, y: 17.4, z: -242.6, r: 1.8, type: 1 }, { x: -7, y: 17.4, z: -245.4, r: 1.8, type: 1 },
    // the Crown: three waves, released one after another
    { x: -5, y: 27, z: -270, r: 3, type: 0, wave: 1 }, { x: 5, y: 27, z: -274, r: 3, type: 0, wave: 1 }, { x: 6.5, y: 27, z: -267.5, r: 2, type: 2, wave: 1 },
    { x: -4.5, y: 27, z: -274, r: 3, type: 1, wave: 2 }, { x: 4.5, y: 27, z: -269, r: 3, type: 1, wave: 2 }, { x: -6, y: 27, z: -268, r: 3, type: 3, wave: 2 }, { x: 6, y: 27, z: -275, r: 3, type: 3, wave: 2 },
    { x: 0, y: 27, z: -275.5, r: 3, type: 0, wave: 3 }, { x: -7, y: 27, z: -274.5, r: 2, type: 2, wave: 3 }, { x: 5, y: 27, z: -271, r: 3, type: 1, wave: 3 }, { x: 0, y: 27, z: -268, r: 3, type: 3, wave: 3 },
  ];

  // ---------------- scenery: far spires, hanging bells, forks standing in the river ----------------
  for (const [x, top, z, r] of [[-30, 6, -8, 9], [31, 12, -22, 10], [-27, 16, -52, 8], [29, 3, -58, 7], [-33, 22, -96, 11], [32, 18, -112, 10], [-26, 9, -140, 8], [30, 24, -150, 11], [-34, 14, -178, 10], [26, 10, -192, 9], [-42, 26, -252, 13], [-16, -2, 22, 6], [18, 4, 26, 7], [44, 30, -80, 13], [-46, 32, -130, 14], [-44, 20, -30, 12], [46, 16, -180, 12]]) {
    rockIsland(x, top, z, r, top - WATER + 2.5, { col: true, straight: 2.5, noCollide: true, far: true, flare: 0.22 });
    tree(x - r * 0.3, top, z + r * 0.2, 1.1 + R() * 0.7, R() > 0.5, false, true); tree(x + r * 0.4, top, z - r * 0.3, 0.9 + R() * 0.6, R() > 0.5, false, true);
    crystals(x + r * 0.1, top, z + r * 0.5, 4, 1.3 + R(), [PINK, CYAN, VIOLET][Math.floor(R() * 3)], false);
    if (R() > 0.4) { // a bell hung out over the drop on a bracket
      const sx = x > 0 ? -1 : 1, bx = x + sx * (r + 1.6), by = top - 1.2, s = 1.8 + R() * 1.4;
      tube(x + sx * r * 0.8, top + 0.6, z, bx, top + 0.9, z, 0.12, 'brass', BR_D);
      const g = bellGeo.clone().scale(s, s, s).toNonIndexed(); g.deleteAttribute('uv'); B(g, BR, bx, by - 0.85 * s + 1.9, z);
    }
  }
  for (const [x, z, s, ry] of [[-15, -30, 2.2, 0.4], [16, -70, 2.6, -0.3], [-17, -108, 3.0, 0.8], [15, -136, 2.4, 0.2], [-14, -152, 2.0, -0.6]]) {
    const g = forkGeo.clone().scale(s, s, s); B(g, GOLDM, x, WATER - 1.2, z, ry);
  }
  // little rocks breaking the surface
  for (let i = 0; i < 26; i++) {
    const s = 0.6 + R() * 1.5, x = (R() - 0.5) * 70, z = 20 - R() * 220, g = blob(s, 3, 0.3, 1.3, 0.7, i * 2.1);
    g.translate(x, WATER + s * 0.1, z); put('matte', g, (c, px, py) => c.copy(ROCK_A).lerp(ROCK_B, sstep(WATER + s * 0.5, WATER - 0.2, py)), 0, 1);
  }

  // ---------------- the river ----------------
  const river = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uTime: W.uTime, uSun: { value: SUN }, uFog: { value: new THREE.Color(0.4, 0.5, 0.6) } },
    vertexShader: 'varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `precision highp float; varying vec3 vWP; uniform float uTime; uniform vec3 uSun, uFog;
float rh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p + 19.19); return fract(p.x * p.y * 43.7); }
float rn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
float hgt(vec2 p){ float t = uTime; return rn(p * 0.5 + vec2(0.1 * t, 0.55 * t)) * 0.6 + rn(p * 1.3 + vec2(-0.2 * t, 1.1 * t)) * 0.3 + rn(p * 3.1 + vec2(0.3 * t, 1.9 * t)) * 0.1; }
void main(){
  vec2 p = vWP.xz; float d = distance(cameraPosition, vWP);
  float e = 0.12, h0 = hgt(p), k = 1.0 / (1.0 + d * 0.02);
  vec3 N = normalize(vec3((h0 - hgt(p + vec2(e, 0.0))) * 3.2 * k, 1.0, (h0 - hgt(p + vec2(0.0, e))) * 3.2 * k));
  vec3 V = normalize(cameraPosition - vWP), Rf = reflect(-V, N);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  vec3 sky = mix(vec3(0.62, 0.62, 0.58), vec3(0.2, 0.4, 0.74), smoothstep(0.0, 0.7, Rf.y));
  vec3 body = mix(vec3(0.01, 0.07, 0.1), vec3(0.03, 0.2, 0.22), h0);
  vec3 col = mix(body, sky, 0.06 + 0.7 * fres);
  float foam = smoothstep(0.74, 0.92, rn(p * vec2(1.7, 0.45) + vec2(0.0, uTime * 1.5)) * 0.62 + h0 * 0.55);
  col = mix(col, vec3(0.6, 0.7, 0.72), foam * 0.16);
  col += vec3(1.0, 0.86, 0.62) * pow(max(dot(Rf, uSun), 0.0), 180.0) * 1.6;
  col = mix(col, uFog, 1.0 - exp(-d * d * 0.0000212));
  gl_FragColor = vec4(col, 1.0); }`,
  }));
  river.position.set(0, WATER, -80); river.frustumCulled = false; scene.add(river);

  // =====================================================================
  // 6. The xylophone crossing: each bar drops a beat after you land on it
  // =====================================================================
  checkpoint(0, 15, -173.4);
  sign(4.8, 17.7, -174.6, ['XYLOPHONE', 'Each bar drops a beat after you land', 'Keep moving'], '#ffd76a', -0.4);
  sign(-4.8, 17.7, -174.6, ['COIL LINE', touch ? 'Where the bars end: jump, hold MAGNET' : 'Where the bars end: jump and hold Q', 'The rings pass you along'], '#5fe0ff', 0.4);
  W.bars = [];
  const barShape = (w, d) => { const sh = new THREE.Shape(), r = 0.16, x = -w / 2, y = -d / 2; sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + d - r); sh.quadraticCurveTo(x + w, y + d, x + w - r, y + d); sh.lineTo(x + r, y + d); sh.quadraticCurveTo(x, y + d, x, y + d - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; };
  const xbar = (x, y, z, w, note, hue) => {
    const d = 1.3, h = 0.26, c = addBox(x, y, z, w, d, h, { noMesh: true });
    const g = new THREE.ExtrudeGeometry(barShape(w - 0.1, d - 0.1), { depth: h - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 5 }).rotateX(Math.PI / 2).translate(0, -0.05, 0);
    const col = new THREE.Color().setHSL(hue, 0.78, 0.5), mat = new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: 0.3, envMapIntensity: 1.5, emissive: col.clone().multiplyScalar(0.9), emissiveIntensity: 0 });
    const m = mesh(g, mat); m.position.set(x, y, z);
    for (const sx of [-1, 1]) { const bolt = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), brassMat, m, false); bolt.position.set(sx * (w / 2 - 0.3), 0.02, 0); }
    W.bars.push({ c, m, mat, pos: new V3(x, y, z), w, d, note, i: W.bars.length, state: 'idle', t: 9, dy: 0, vy: 0, glow: 0 });
  };
  for (let i = 0; i < 6; i++) xbar(i % 2 ? 1.1 : -1.1, 15.25 + 0.3 * i, -178.4 - 2.7 * i, 2.5, i, 0.0 + i * 0.095);   // the last two bars are long gone: the coil line carries you from here
  xbar(4.3, 16.35, -186.5, 2.0, 8, 0.8); xbar(7.0, 16.6, -186.5, 2.0, 9, 0.88);
  core(7.0, 17.9, -186.5, 1.2);
  for (const sx of [-1, 1]) tube(sx * 2.7, 14.6, -176.6, sx * 2.7, 16.9, -198.6, 0.07, 'brass', BR_D);
  for (let i = 0; i < 6; i += 2) drop(i % 2 ? 1.1 : -1.1, 16.25 + 0.3 * i, -178.4 - 2.7 * i);
  spire(0, 17.4, -203.6, 4.8);
  checkpoint(0, 17.4, -202.4);
  scrapPile(2.7, 17.4, -204.6); lantern(-2.9, 17.4, -201.8, 2.2); tree(-3.2, 17.4, -205.4, 0.8, true);
  decor(0, 17.4, -203.6, 4.8, 6, 3);

  // =====================================================================
  // 7. The metronome ridge: time the swing, jump it, or slide under it
  // =====================================================================
  sign(-4.6, 20.3, -206.6, ['THE METRONOMES', 'Time your run between the swings', touch ? 'or MELT and slide under' : 'or hold SHIFT and slide under'], '#d58cff', 0.45);
  ridge(0, 17.4, -207.4, -233.8, 3.1);
  W.metros = [];
  const bobGeo = new THREE.SphereGeometry(0.6, 28, 18).scale(1, 1, 0.42), bobRim = new THREE.TorusGeometry(0.6, 0.05, 10, 40);
  const metro = (z, T, ph, amp = 0.95) => {
    const gy = 17.4, py = gy + 7.35, L = py - (gy + 1.05), zb = z + 0.78;
    for (const sx of [-1, 1]) { B(new THREE.CylinderGeometry(0.12, 0.16, 7.2, 12), BR_D, sx * 1.95, gy - 1.3 + 3.6, z); B(new THREE.BoxGeometry(0.5, 0.3, 0.5), BR_D, sx * 1.75, gy - 0.4, z); }
    B(new THREE.TorusGeometry(1.95, 0.12, 10, 30, Math.PI), BR, 0, gy + 5.5, z);
    B(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 10).rotateX(Math.PI / 2), GOLDM, 0, py, z + 0.4); B(new THREE.SphereGeometry(0.16, 12, 10), GOLDM, 0, py, zb + 0.1);
    const grp = new THREE.Group(); grp.position.set(0, py, zb); dyn.add(grp);
    mesh(new THREE.CylinderGeometry(0.045, 0.045, L, 8).translate(0, -L / 2, 0), brassMat, grp);
    const wt = mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.5, 4, 1).rotateY(Math.PI / 4), copperMat, grp); wt.position.y = -L * 0.45; wt.scale.z = 0.5;
    const bob = mesh(bobGeo, ironMat, grp); bob.position.y = -L; mesh(bobRim, brassMat, bob, false);
    const m = { z: zb, T, ph, amp, L, py, grp, th: 0, last: 0, i: W.metros.length }; W.metros.push(m);
    const tipMat = new THREE.MeshBasicMaterial({ color: C(0.4, 1.3, 2.2) });
    for (const sz of [-1, 1]) mesh(new THREE.TorusGeometry(0.4, 0.022, 6, 36), tipMat, bob, false).position.z = sz * 0.2;
    m.anchor = { pos: new V3(0, py - L, zb), group: bob, tipMat, hot: 0, id: W.anchors.length, ride: m, range: 9, haloY: 0, haloS: 1.5 }; W.anchors.push(m.anchor);
  };
  metro(-213.2, 2.8, 0); metro(-220.6, 2.4, 2.1); metro(-228.0, 2.8, 4.2);
  core(0, 18.7, -224.3, 1.2);
  line(0, 18.3, -209.6, 0, 18.3, -211.4, 2); line(0, 18.3, -216, 0, 18.3, -218, 2); line(0, 18.3, -230.6, 0, 18.3, -232.4, 2);

  // =====================================================================
  // 8. The organ terrace: a pipe throws you upward on its note
  // =====================================================================
  spire(0, 17.4, -244.6, 10.6);
  checkpoint(0, 17.4, -236.8);
  sign(7.4, 20.4, -238.4, ['THE ORGAN', 'A pipe throws you skyward when it sounds', 'Stand on it and wait for the note'], '#5fe0ff', -0.5);
  W.pipes = [];
  const colGeo = new THREE.CylinderGeometry(1.0, 0.82, 5.2, 24, 1, true).translate(0, 2.6, 0);
  const pipe = (x, z, hgt, note, off, power = 14.2) => {
    const gy = 17.4, r = 1.2, top = gy + hgt;
    B(new THREE.CylinderGeometry(r, r * 1.03, hgt, 30), BR, x, gy + hgt / 2, z);
    B(new THREE.TorusGeometry(r, 0.07, 8, 36).rotateX(Math.PI / 2), GOLDM, x, top - 0.04, z); B(new THREE.TorusGeometry(r * 1.04, 0.06, 8, 36).rotateX(Math.PI / 2), BR_D, x, gy + 0.1, z);
    B(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.04, 28), IRON, x, top + 0.012, z);
    for (let i = 0; i < 3; i++) B(new THREE.BoxGeometry(r * 1.6, 0.035, 0.08).rotateY(i * Math.PI / 3), GOLDM, x, top + 0.04, z);
    if (hgt > 1.2) { B(new THREE.BoxGeometry(0.8, 0.3, 0.12), IRON, x, gy + 0.85, z + r - 0.02); B(new THREE.BoxGeometry(0.95, 0.07, 0.2), GOLDM, x, gy + 1.04, z + r); }
    cyl(x, z, r, top, hgt);
    W.noGrass.push({ x, z, y: gy, r0: -1, r1: r + 0.25 });
    const g = new THREE.Group(); g.position.set(x, top + 0.05, z); dyn.add(g);
    const gm = new THREE.MeshBasicMaterial({ color: C(0.5, 1.5, 2.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const disc2 = mesh(new THREE.CircleGeometry(r * 0.8, 28).rotateX(-Math.PI / 2), gm, g, false), col = mesh(colGeo, gm.clone(), g, false);
    W.pipes.push({ x, z, y: top, r, note, off, power, period: 3.6, dur: 1.25, on: false, k: 0, g, disc: disc2, col, i: W.pipes.length });
  };
  pipe(-4.6, -241.2, 1.6, 0, 0); pipe(-1.7, -244.6, 3.7, 1, 0.9); pipe(1.7, -247.8, 5.8, 2, 1.8); pipe(3.4, -252.6, 7.9, 3, 2.7, 17.6);
  pipe(-4.4, -250.4, 6.6, 4, 2.25);
  core(3.4, 17.4 + 7.9 + 3.0, -252.6, 1.3); core(-4.4, 17.4 + 6.6 + 1.5, -250.4, 1.2);
  scrapPile(-2.4, 17.4, -239.4); lantern(3.6, 17.4, -236.4, 2.2); lantern(-3.6, 17.4, -236.4, 2.2);
  tree(8.2, 17.4, -246.8, 1.1, true); tree(-8.4, 17.4, -241.2, 0.95); crystals(8.6, 17.4, -240.4, 4, 0.9, CYAN); crystals(-7.6, 17.4, -251, 3, 0.8, PINK);
  decor(0, 17.4, -244.6, 10.6, 12, 4);
  ring(-4.6, 19.95, -241.2, 0.7, 4);

  // =====================================================================
  // 9. The Carillon Crown: three waves, then the gate
  // =====================================================================
  spire(0, 27, -272, 12.6);
  disc(1.6, 27.07, -261.8, 2.5, 0.28);
  checkpoint(1.6, 27, -261.8);
  sign(-5.6, 30.2, -262.2, ['THE CARILLON CROWN', 'Three waves guard the gate', 'Ring the bells to stun them'], '#ffd76a', 0.5);
  bell(-9.2, 27, -268.6, 1.05, 0, 1.25); bell(9.2, 27, -268.6, 1.05, 2, -1.25); bell(-8.8, 27, -274.8, 0.9, 4, 1.0); bell(8.8, 27, -274.8, 0.9, 6, -1.0);
  scrapPile(5.6, 27, -265.2); scrapPile(-6.2, 27, -273.2);
  W.finale = { z: -264.6, y: 26.4, wave: 0, done: false, t: 0, barrier: barrier(0, 27, -277.8, 22.6, 3.6) };
  lantern(-3.4, 27, -279.6, 2.4); lantern(3.4, 27, -279.6, 2.4);
  tree(-8, 27, -280.6, 1.2, true); tree(8.2, 27, -280.2, 1.1); tree(-3, 27, -283, 0.9, true); crystals(10.4, 27, -264.6, 4, 1.0, VIOLET); crystals(-10.2, 27, -263.4, 4, 0.9, CYAN); crystals(4.4, 27, -283, 3, 0.8, PINK);
  decor(0, 27, -272, 12.6, 16, 5);
  ring(0, 27.9, -272, 3.2, 8);
  // more of the range, out past the Crown
  for (const [x, top, z, r] of [[31, 21, -228, 10], [-30, 12, -224, 8], [-31, 30, -276, 11], [34, 34, -262, 12], [-22, 20, -308, 10], [24, 26, -304, 11], [2, 40, -326, 15], [48, 22, -230, 12], [-50, 38, -300, 14]]) {
    rockIsland(x, top, z, r, top - WATER + 2.5, { col: true, straight: 2.5, noCollide: true, far: true, flare: 0.22 });
    tree(x - r * 0.3, top, z + r * 0.2, 1.1 + R() * 0.7, R() > 0.5, false, true); tree(x + r * 0.4, top, z - r * 0.3, 0.9 + R() * 0.6, R() > 0.5, false, true);
    crystals(x + r * 0.1, top, z + r * 0.5, 4, 1.3 + R(), [PINK, CYAN, VIOLET][Math.floor(R() * 3)], false);
  }

  // =====================================================================
  // 10. More work for the magnet (built last so the older rock keeps its shapes)
  // =====================================================================
  // a wrecking ball hung in front of the arena gate, and a wall of amber crystal behind it that no note will break
  { const px = 0, py = 10.2, pz = -90.3, L = 4.4, r = 0.7;
    for (const sx of [-1, 1]) tube(sx * 2.3, 11.5, -91.5, px, py + 0.08, pz, 0.07, 'brass', BR_D);
    tube(0, 10.9, -92.1, px, py + 0.08, pz, 0.09, 'brass', BR); B(new THREE.SphereGeometry(0.2, 14, 10), GOLDM, px, py, pz);
    const grp = new THREE.Group(); grp.position.set(px, py, pz); dyn.add(grp);
    const links = []; for (let i = 0; i < 12; i++) links.push(nonIdx(new THREE.TorusGeometry(0.1, 0.03, 6, 12).rotateY(i % 2 ? Math.PI / 2 : 0).scale(1, 1.5, 1).translate(0, -0.22 - i * 0.29, 0)));
    mesh(mergeGeometries(links), ironMat, grp);
    const ball = mesh(new THREE.SphereGeometry(r, 36, 24), ironMat, grp); ball.position.y = -L;
    mesh(new THREE.TorusGeometry(r * 1.004, 0.05, 8, 44).rotateX(Math.PI / 2), brassMat, ball, false);
    mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.24, 12).translate(0, r + 0.05, 0), brassMat, ball, false);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mesh(new THREE.SphereGeometry(0.06, 8, 6), brassMat, ball, false).position.set(Math.cos(a) * r * 1.0, 0, Math.sin(a) * r * 1.0); }
    const glowM = new THREE.MeshBasicMaterial({ color: C(0.4, 1.3, 2.2) });
    for (const sy of [-1, 1]) mesh(new THREE.TorusGeometry(r * 0.8, 0.02, 6, 40).rotateX(Math.PI / 2).translate(0, sy * r * 0.6, 0), glowM, ball, false);
    W.wrecker = { px, py, pz, L, r, th: 0, om: 0, grp, glowM, hot: 0, max: 1.12, pos: new V3(px, py - L, pz), wall: barrier(0, 4.6, -93.1, 3.6, 4.3, true), cd: 0, loose: false, vel: new V3(), roll: 0,
      // once it has gone through the wall the chain lets go, and the ball is the gorge's problem
      release() { this.loose = true; dyn.attach(ball); }, restore() { this.loose = false; grp.attach(ball); ball.position.set(0, -L, 0); ball.rotation.set(0, 0, 0); ball.visible = true; },
      ball };
    sign(-5.0, 7.5, -88.6, ['WRECKING BALL', touch ? 'Hold MAGNET: the iron ball swings to you' : 'Hold Q: the iron ball swings to you', 'Let go, and it flies at the amber wall'], '#5fe0ff', 0.7);
  }
  // the coil line off the end of the xylophone: five rings out over the gorge and round to the next spire
  W.xyloLine = coilLine([[4.0, 19.4, -194.6], [9.4, 21.0, -196.0], [13.2, 22.4, -199.8], [12.8, 22.6, -204.6], [8.4, 21.4, -206.0]], [3.4, 17.4, -203.6]);
  drop(6.7, 20.2, -195.3); drop(11.3, 21.7, -197.9); drop(13.0, 22.5, -202.2); drop(10.6, 22.0, -205.3);
  // ride a metronome weight out to a perch with a core on it; a coil on a post hands you across, and back
  spire(-11.6, 20.6, -213.9, 2.6);
  core(-11.9, 21.9, -213.9, 1.2); crystals(-13.2, 20.6, -214.9, 3, 0.7, CYAN); drop(-10.9, 21.5, -212.6); drop(-10.3, 21.5, -213.9);
  B(new THREE.CylinderGeometry(0.08, 0.12, 3.5, 10), BR_D, -9.8, 20.6 + 1.75, -215.4); cyl(-9.8, -215.4, 0.14, 24.1, 3.5, { noCam: true });   // off to one side, out of the way of anyone landing
  anchor(-7.3, 23.6, -213.9, -9.8, 24.1, -215.4).range = 5;   // short reach: it only catches a leap off the weight, or off the perch
  sign(4.4, 20.3, -209.4, ['IRON WEIGHTS', touch ? 'Jump, hold MAGNET near a swinging weight' : 'Jump and hold Q near a swinging weight', 'Ride it, then jump off'], '#5fe0ff', -0.45);
  // an iron stopper jammed in the mouth of the organ's first pipe: nothing sounds until the magnet has it out
  { const q = W.pipes[0], g = new THREE.Group(); g.position.set(q.x, q.y, q.z); dyn.add(g);
    mesh(new THREE.CylinderGeometry(q.r * 0.86, q.r * 0.8, 0.16, 30).translate(0, 0.09, 0), ironMat, g);
    mesh(new THREE.TorusGeometry(q.r * 0.84, 0.035, 6, 36).rotateX(Math.PI / 2).translate(0, 0.17, 0), copperMat, g, false);
    mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 20, Math.PI).translate(0, 0.17, 0), ironMat, g);
    const pm = new THREE.MeshBasicMaterial({ color: C(0.4, 1.3, 2.2) }); mesh(new THREE.TorusGeometry(q.r * 0.55, 0.02, 6, 32).rotateX(Math.PI / 2).translate(0, 0.18, 0), pm, g, false);
    q.plug = { g, out: false, pos: new V3(q.x, q.y + 0.2, q.z) };
    const plugGeo = mergeGeometries([new THREE.CylinderGeometry(0.56, 0.5, 0.16, 20), new THREE.TorusGeometry(0.26, 0.05, 6, 14, Math.PI).translate(0, 0.07, 0)]);
    W.mkPlug = () => new THREE.Mesh(plugGeo, ironMat);
    sign(-7.6, 20.4, -238.4, ['THE STOPPER', 'Iron chokes the first pipe', touch ? 'Hold MAGNET to pull it out' : 'Hold Q to pull it out'], '#5fe0ff', 0.5);
  }
  // two coils over the Crown: hang clear of the charges and the shockwaves, then drop like a hammer
  for (const [x, z, sx] of [[6.9, -271.4, -1], [-6.7, -267.6, 1]]) {
    B(new THREE.CylinderGeometry(0.09, 0.14, 5.9, 12), BR_D, x, 27 + 2.95, z); B(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 14), BR_D, x, 27.15, z); cyl(x, z, 0.16, 32.9, 5.9, { noCam: true });
    anchor(x + sx * 1.7, 32.3, z, x, 32.8, z).range = 6.5;   // you have to jump more or less under it
  }
  sign(6.4, 30.2, -262.6, ['COIL PERCH', 'Hang above the fight', touch ? 'ATTACK drops you like a hammer' : 'F drops you like a hammer'], '#5fe0ff', -0.5);

  // ---------------- chimeback models (sculpted in critters.js; combat.js drives their states) ----------------
  const critters = createCritters({ parent: dyn, low: touch });
  W.critters = critters;
  W.mkEnemy = (type) => critters.make(type);
  W.mkHelmet = () => critters.makeHelmet();
  W.animEnemy = (e, t, dt) => critters.pose(e, t, dt);

  // ---------------- per-frame animation of the instruments and props ----------------
  const fogSprites = [];
  let harnessProp = null;
  const finish = (M) => {
    // mist lying on the river
    for (let i = 0; i < 26; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.haloTex, color: C(0.8, 0.86, 0.9), transparent: true, opacity: 0.16 + 0.12 * R(), depthWrite: false, fog: false }));
      const s = 26 + R() * 30; sp.scale.set(s * 1.6, s * 0.5, 1); sp.position.set((R() - 0.5) * 120, WATER + 2.5 + R() * 5, 30 - R() * 250 - (i % 3 === 0 ? 110 : 0)); scene.add(sp);
      fogSprites.push({ sp, x0: sp.position.x, ph: R() * 6, sp0: 0.5 + R() });
    }
    for (const a of W.anchors) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.haloTex, color: C(0.3, 0.9, 1.8), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.y = a.haloY === undefined ? -0.44 : a.haloY; sp.scale.setScalar(1.3 * (a.haloS || 1)); a.group.add(sp); a.halo = sp; }
    // the harness, turning slowly above its pedestal
    const g = new THREE.Group(); g.position.copy(W.harness.pos); dyn.add(g);
    const ringM = mesh(new THREE.TorusGeometry(0.5, 0.05, 12, 48), brassMat, g); ringM.rotation.x = 1.2;
    mesh(new THREE.TorusGeometry(0.5, 0.062, 8, 10, 0.7), copperMat, ringM, false);
    const coreMat = new THREE.MeshBasicMaterial({ color: C(0.5, 1.5, 2.6) });
    mesh(new THREE.SphereGeometry(0.15, 16, 12), coreMat, g, false); mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), brassMat, g, false);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.haloTex, color: C(0.4, 1.0, 2.0), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(2.6); g.add(gl);
    const beam = mesh(new THREE.CylinderGeometry(0.55, 0.55, 6, 18, 1, true), new THREE.MeshBasicMaterial({ color: C(0.4, 1.2, 2.2), transparent: true, opacity: 0.04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), g, false); beam.position.y = 1.6;
    harnessProp = { g, ringM };
  };
  const update = (dt, t, focus) => {
    W.waterPos.set(focus.x, WATER - 16, focus.z);   // the river's sound: a soft bed up on the spires, louder as you fall toward it
    for (const q of INST) {
      q.ringT = Math.max(0, q.ringT - dt * (q.type === 'fork' ? 0.11 : q.great ? 0.28 : 0.55));
      const k = q.ringT;
      if (q.type === 'bell') q.pivot.rotation.x = Math.sin(t * (q.great ? 3.2 : 7.5)) * (q.great ? 0.16 : 0.34) * k;
      else if (q.type === 'gong') q.pivot.rotation.x = Math.sin(t * 6) * 0.2 * k;
      else if (q.type === 'chime') { q.pivot.rotation.x = Math.sin(t * 1.1 + q.sway) * 0.05 + Math.sin(t * 11) * 0.22 * k; q.pivot.rotation.z = Math.cos(t * 0.9 + q.sway) * 0.05 + Math.cos(t * 9) * 0.18 * k; }
      else { q.mesh.scale.x = q.s * (1 + 0.035 * Math.sin(t * 90) * Math.min(1, k * 3)); q.mat.emissive.setRGB(0.1 + 1.1 * k, 0.06 + 0.7 * k, 0.01 + 0.2 * k); }
    }
    for (const br of W.resPlats) {
      const on = br.keep || br.t > 0; br.k += ((on ? 1 : 0) - br.k) * Math.min(1, dt * (on ? 7 : 4));
      for (const pl of br.plats) { pl.m.visible = br.k > 0.02; pl.mat.uniforms.uK.value = br.k; pl.mat.uniforms.uWarn.value = !br.keep && br.t > 0 && br.t < 2.4 ? 1 : 0; }
    }
    for (const b of W.barriers) b.mesh.visible = !b.broken;
    for (const b of W.bars) {
      b.glow = Math.max(0, b.glow - dt * 1.6); b.mat.emissiveIntensity = b.glow * 1.6;
      const sh = b.state === 'shake' ? Math.sin(t * 70 + b.i) * 0.03 : 0, k = b.state === 'idle' ? Math.min(1, b.t * 4) : 1;
      b.m.visible = b.state !== 'wait'; b.m.position.set(b.pos.x + sh, b.pos.y + b.dy - 0.03 * (b.state === 'shake' ? 1 : 0), b.pos.z); b.m.rotation.z = b.dy * 0.09 * (b.i % 2 ? 1 : -1); b.m.scale.setScalar(0.3 + 0.7 * k);
    }
    for (const m of W.metros) m.grp.rotation.z = m.th;
    { const k = W.wrecker; k.grp.rotation.x = -k.th; if (k.loose) { k.ball.position.copy(k.pos); k.ball.rotation.x = -k.roll; k.ball.visible = k.pos.y > WATER - 1.5; } k.hot = Math.max(0, k.hot - dt * 3); const p = 0.5 + 0.2 * Math.sin(t * 3.3) + k.hot; k.glowM.color.setRGB(0.4 * p, 1.3 * p, 2.2 * p); }
    { const pl = W.pipes[0].plug; pl.g.visible = !pl.out; if (!pl.out) pl.g.position.y = W.pipes[0].y + Math.max(0, Math.sin(t * 9)) * 0.012; }
    for (const q of W.pipes) {
      q.k += ((q.on ? 1 : 0) - q.k) * Math.min(1, dt * (q.on ? 14 : 5));
      q.disc.material.opacity = 0.12 + 0.75 * q.k; q.col.visible = q.k > 0.03; q.col.material.opacity = 0.2 * q.k; q.col.scale.set(1, 0.4 + 0.6 * q.k, 1); q.col.rotation.y = t * 4;
    }
    const gt = W.gate; gt.k += ((gt.open ? 1 : 0) - gt.k) * Math.min(1, dt * 1.6); gt.mesh.position.y = gt.y - 5.9 * gt.k;
    const ml = W.melody; ml.failT = Math.max(0, ml.failT - dt);
    ml.lampMats.forEach((m, i) => { const on = ml.solved || i < ml.progress; if (ml.failT > 0) m.color.setRGB(1.6 * ml.failT, 0.1, 0.1); else if (on) m.color.setRGB(2.6, 1.7, 0.4); else m.color.setRGB(0.16, 0.12, 0.08); });
    for (const a of W.anchors) { a.hot = Math.max(0, a.hot - dt * 3); const p = 0.55 + 0.2 * Math.sin(t * 3 + a.id) + a.hot; a.tipMat.color.setRGB(0.4 * p, 1.3 * p, 2.2 * p); if (a.halo) { a.halo.material.opacity = 0.3 + 0.3 * p; a.halo.scale.setScalar((1.1 + 0.8 * a.hot) * (a.haloS || 1)); } }
    if (harnessProp) { harnessProp.g.visible = !W.harness.taken; harnessProp.g.position.y = W.harness.pos.y + Math.sin(t * 1.7) * 0.1; harnessProp.g.rotation.y = t * 1.2; harnessProp.ringM.rotation.z = t * 0.7; }
    for (const f of fogSprites) f.sp.position.x = f.x0 + Math.sin(t * 0.05 * f.sp0 + f.ph) * 9;
  };
  const reset = () => {
    for (const q of INST) { q.ringT = 0; q.cd = 0; }
    for (const br of W.resPlats) { br.t = 0; br.k = 0; br.keep = false; for (const pl of br.plats) pl.c.off = true; }
    for (const b of W.barriers) { b.broken = false; b.c.off = false; }
    W.gate.open = false; W.gate.k = 0; W.gate.c.off = false;
    W.melody.progress = 0; W.melody.solved = false; W.harness.taken = false;
    for (const b of W.bars) { b.state = 'idle'; b.t = 9; b.dy = 0; b.vy = 0; b.glow = 0; b.c.off = false; }
    for (const q of W.pipes) { q.on = false; q.k = 0; }
    W.wrecker.th = 0; W.wrecker.om = 0; W.wrecker.hot = 0; W.wrecker.restore(); W.wrecker.pos.set(W.wrecker.px, W.wrecker.py - W.wrecker.L, W.wrecker.pz); W.pipes[0].plug.out = false; W.pipeT0 = 0;
    W.finale.wave = 0; W.finale.done = false; W.finale.t = 0; W.clock = 0;
  };
  return { finish, update, reset };
}
