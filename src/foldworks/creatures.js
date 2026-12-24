// Pleat, the crease gauntlets and the paper folk, cut and folded from flat sheets and posed from what the trail says.
import { Group, Mesh, SphereGeometry, BufferGeometry, BufferAttribute, Float32BufferAttribute, Vector3, CatmullRomCurve3, DoubleSide, LatheGeometry, Vector2, TorusGeometry, DynamicDrawUsage, MeshStandardMaterial, MeshBasicMaterial, InstancedMesh, Matrix4, Quaternion, Euler, Color, CircleGeometry, RingGeometry, AdditiveBlending } from '../lib.js';
import { foilMaterial, eyeMaterial, TONES } from './paint.js';
import { playing, BIG } from './foes.js';
import { flight } from './flight.js';
import { pinion } from './pinion.js';
const { sin, cos, PI, min, max, abs, hypot } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ease = x => (x = clamp(x), x * x * (3 - 2 * x)), back = x => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; }, mix = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => [x, y, z], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// A pile of flat faces. Diagonals inside a face carry no crease, so only real folds catch the light.
class Folds {
  constructor() { this.p = []; this.n = []; this.e = []; this.plain = this.flip = false; }
  clear() { this.p.length = this.n.length = this.e.length = 0; return this; }
  face(pts, out) { // out: a point the face must look away from
    if (this.flip) pts = pts.slice().reverse();
    let n = [0, 0, 0]; for (let i = 1; i < pts.length - 1; i++) n = add(n, cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0]))); n = unit(n);
    if (out) { let c = [0, 0, 0]; for (const q of pts) c = add(c, q, 1 / pts.length); if (dot(n, sub(c, out)) < 0) { pts = pts.slice().reverse(); n = [-n[0], -n[1], -n[2]]; } }
    for (let i = 1; i < pts.length - 1; i++) { const hb = this.plain || i < pts.length - 2 ? 1 : 0, hc = this.plain || i > 1 ? 1 : 0, ha = this.plain ? 1 : 0; this.p.push(...pts[0], ...pts[i], ...pts[i + 1]); this.n.push(...n, ...n, ...n); this.e.push(1, hb, hc, ha, 1, hc, ha, hb, 1); }
    return this; }
  loft(rings, o = {}) { // rings of equal count, folded in triangles
    for (let r = 0; r < rings.length - 1; r++) { const A = rings[r], B = rings[r + 1], n = A.length; let c = [0, 0, 0]; for (const q of A) c = add(c, q, 0.5 / n); for (const q of B) c = add(c, q, 0.5 / n);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (o.flat) this.face([A[i], A[j], B[j], B[i]], c); else if ((i + r) % 2) { this.face([A[i], A[j], B[i]], c); this.face([A[j], B[j], B[i]], c); } else { this.face([A[i], A[j], B[j]], c); this.face([A[i], B[j], B[i]], c); } } }
    if (o.cap !== 0) for (const [R, S] of [[rings[0], rings[1]], [rings.at(-1), rings.at(-2)]]) { let c = [0, 0, 0]; for (const q of S) c = add(c, q, 1 / S.length); this.face(R, c); }
    return this; }
  spike(base, tip) { let c = [0, 0, 0]; for (const q of base) c = add(c, q, 1 / base.length); c = lerp(c, tip, 0.2); base.forEach((q, i) => this.face([q, base[(i + 1) % base.length], tip], c)); return this; }
  bar(a, b, r0, r1 = r0, n = 6) { const d = unit(sub(b, a)), u = unit(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), ring = (c, r) => Array.from({ length: n }, (_, i) => add(add(c, u, cos(i * TAU / n) * r), v, sin(i * TAU / n) * r)); return this.loft([ring(a, r0), ring(b, r1)], { flat: 1 }); }
  make() { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new Float32BufferAttribute(this.n, 3)); g.setAttribute('edge', new Float32BufferAttribute(this.e, 3)); g.computeBoundingSphere(); return g; }
  live(g) { // same folds, new places
    if (!g) { g = this.make(); g.attributes.position.setUsage(DynamicDrawUsage); g.attributes.normal.setUsage(DynamicDrawUsage); return g; }
    g.attributes.position.array.set(this.p); g.attributes.normal.array.set(this.n); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return g; }
}
// Smooth turned metal still needs an edge attribute that says "no crease here".
const smooth = g => { const n = g.attributes.position.count; g.setAttribute('edge', new BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; };
const joint = (p, x = 0, y = 0, z = 0) => { const o = new Group(); o.position.set(x, y, z); p.add(o); return o; }, put = (p, g, m, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };

function palette(paint) {
  const f = (T, o = {}) => foilMaterial(paint, { ...T, side: DoubleSide, ...o });
  return { red: f(TONES.red, { rough: 0.3 }), ivory: f(TONES.ivory, { tone: [0.70, 0.53, 0.33], gild: 0.42, relief: 0.6 }), jade: f(TONES.jade, { scale: 1.2 }), copper: f(TONES.copper), gold: f(TONES.gold, { gild: 0, scale: 0.8 }), ink: f({ tone: [0.018, 0.016, 0.045], back: [0.02, 0.02, 0.05], metal: 0.2, rough: 0.4, gild: 0.2 }) };
}
const lit = (m, glow, flash) => { for (const k in m) { const o = m[k].own; if (!o) continue; if (o.uGlow && glow !== undefined) o.uGlow.value = glow; if (o.uFlash && flash !== undefined) o.uFlash.value = flash; } };

// ---------------------------------------------------------------- gauntlets
export function gauntlets(paint) {
  const m = palette(paint), N = 14, lathe = pts => smooth(new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), 40));
  const cuff = lathe([[0.172, -0.105], [0.200, -0.112], [0.226, -0.100], [0.230, -0.070], [0.212, -0.060], [0.210, 0.035], [0.226, 0.045], [0.232, 0.072], [0.222, 0.095], [0.196, 0.104], [0.176, 0.098], [0.172, -0.105]]);
  const marks = new Folds(); for (let i = 0; i < 3; i++) { const a = PI / 2 + 0.55 - i * 0.15; marks.bar([cos(a) * 0.205, -0.035, sin(a) * 0.205], [cos(a) * 0.205, 0.012, sin(a) * 0.205], 0.014, 0.014, 4); } { const a = PI / 2 + 0.05; marks.bar([cos(a) * 0.20, -0.012, sin(a) * 0.20], [cos(a) * 0.222, -0.012, sin(a) * 0.222], 0.018, 0.016, 8); } const mg = marks.make();
  const pivot = new Folds().bar([0.20, 0.03, 0], [0.275, 0.03, 0], 0.062, 0.048, 10).bar([0.27, 0.03, 0], [0.295, 0.03, 0], 0.028, 0.018, 8).make();
  function make() {
    const group = new Group(), jade = foilMaterial(paint, { ...TONES.jade, back: TONES.jade.tone, side: DoubleSide, scale: 1.6, glowColor: [0.2, 1.4, 0.8] }); put(group, cuff, m.gold); put(group, mg, m.copper); put(group, pivot, m.gold);
    const leaf = new Folds(), trim = new Folds(); leaf.plain = true; let lg = null, tg = null, was = -1;
    const fill = open => { leaf.clear(); trim.clear(); const A = mix(0.26, 2.05, open), tilt = mix(0.10, 0.98, open), R = [];
      for (let i = 0; i <= N; i++) { const q = i / N * 2 - 1, a = A * q, ridge = i % 2, L = (0.52 + 0.20 * cos(q * 1.35)) * (ridge ? 0.90 : 1), t = tilt + (ridge ? -1 : 1) * mix(0.10, 0.17, open), d = [cos(a) * sin(t), cos(t), sin(a) * sin(t)], b = [cos(a) * 0.215, 0.055, sin(a) * 0.215]; R.push([b, add(b, d, L * 0.55), add(b, d, L), add(b, d, L + 0.034)]); }
      for (let i = 0; i < N; i++) { const a = R[i], b = R[i + 1]; leaf.face([a[0], b[0], b[1], a[1]]); leaf.face([a[1], b[1], b[2], a[2]]); trim.face([a[2], b[2], b[3], a[3]]); }
      for (let i = 0; i <= N; i += 2) { const r = R[i], end = !i || i === N; trim.bar(r[0], r[3], end ? 0.012 : 0.006, end ? 0.009 : 0.004, 3); } lg = leaf.live(lg); tg = trim.live(tg); };
    fill(0); put(group, lg, jade).frustumCulled = false; put(group, tg, m.gold).frustumCulled = false;
    return { group, mat: jade, set({ open = 0, glow = 0, side = 1 } = {}) { if (abs(open - was) > 0.002) fill(was = open); group.scale.x = side; const o = jade.own; if (o?.uGlow) o.uGlow.value = glow; } };
  }
  return { make, mats: m };
}

export function creatures(paint) {
  const ball = new SphereGeometry(1, 20, 14), eye = (p, mat, x, y, z, r, ry = 0) => { const o = new Mesh(ball, mat); o.position.set(x, y, z); o.scale.setScalar(r); o.rotation.y = ry; p.add(o); return o; }, look = (m, x, y) => m.own?.uLook?.value.set?.(x, y), lid = (m, v) => { if (m.own?.uLid) m.own.uLid.value = v; };
  const geo = {}, once = (k, f) => geo[k] ||= f();
  const silver = new MeshStandardMaterial({ color: 0xe9f1f4, metalness: 1, roughness: 0.09, envMap: paint.env, envMapIntensity: 1.25 }), gust = new MeshBasicMaterial({ color: 0xfff1d8, transparent: true, opacity: 0.32, side: DoubleSide, depthWrite: false, blending: AdditiveBlending });
  const shell = () => { const group = new Group(), body = joint(group), m = palette(paint); return { group, body, m, mat: m.red }; };
  // Swallowed: the shape of him shows through the metal of Kiln's chest, and he will not sit still in there.
  const lump = (c, e, t, tilt = 0) => { if (!c.lump) { c.lump = joint(c.group); c.blob = put(c.lump, ball, silver); c.bump = put(c.lump, ball, silver); c.knob = put(c.lump, ball, silver); } c.lump.visible = true; const k = sin(t * 9), q = sin(t * 6.3 + 1), w = max(0, sin(t * 3.1)) ** 6; c.blob.position.set(0.04 * q, 0.03 * k, -0.24); c.blob.scale.set(0.40 + 0.03 * k, 0.33 - 0.03 * k + 0.08 * w, 0.37 + 0.02 * q); c.bump.position.set(0.24 * k, 0.14 * q + 0.08, -0.34); c.bump.scale.setScalar(0.17 + 0.03 * q); c.knob.position.set(-0.26 * q, 0.16 * k, -0.18); c.knob.scale.setScalar(0.15 - 0.03 * k); c.body.scale.setScalar(0.62); c.body.rotation.set(tilt - 0.35 + 0.12 * k, PI + 0.3 * q, 0.2 * k); c.body.position.set(0.03 * k, 0.12 + 0.10 * w + 0.02 * k, -0.30); };
  // Turning too fast to see: a pale disc with a bright rim.
  const blur = (c, on, r, y, tilt = 0) => { if (!c.disc) { if (!on) return; c.disc = joint(c.body); const g = new RingGeometry(0.30, 1, 40, 1); g.rotateX(-PI / 2); c.disc.add(new Mesh(g, gust)); const h = new RingGeometry(0.93, 1.03, 40, 1); h.rotateX(-PI / 2); c.disc.add(new Mesh(h, gust)); } c.disc.visible = on; c.disc.scale.setScalar(r); c.disc.position.y = y; c.disc.rotation.x = tilt; };
  // Air going round: three ribbons that climb.
  const swirl = (c, t, k, dir = 1) => { if (!c.air) { c.air = joint(c.group); const g = once('air', () => { const p = [], ix = []; for (let b = 0; b < 3; b++) for (let i = 0; i <= 26; i++) { const u = i / 26, a = b * TAU / 3 + u * 3.6, r = 0.75 + 0.75 * u, w = 0.055 * sin(PI * u); for (const s of [-1, 1]) p.push(cos(a) * r, u * 2.5 + s * w, sin(a) * r); if (i < 26) { const n = (b * 27 + i) * 2; ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } } const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }); c.wind = new Mesh(g, gust); c.air.add(c.wind); } c.air.visible = k > 0.02; c.air.rotation.y = -t * 9 * dir; c.air.scale.set(0.6 + 0.4 * k, k, 0.6 + 0.4 * k); };
  // Struck: he creases flat and flutters away.
  const gone = (c, e) => { stage(); if (c.lump) c.lump.visible = false; if (c.air) c.air.visible = false; const k = clamp(e.t / 0.6); c.group.visible = k < 1; c.body.scale.set(1 + 0.5 * k, max(0.03, 1 - ease(k)), 1 + 0.5 * k); c.body.rotation.y = k * 5; c.body.position.y = 0.9 * k; lit(c.m, 0, 0.8 * (1 - k) ** 2); };
  const alive = (c, glow = 0) => { c.group.visible = true; if (c.lump) c.lump.visible = false; stage(); c.body.scale.set(1, 1, 1); c.body.rotation.set(0, 0, 0); c.body.position.set(0, 0, 0); lit(c.m, glow); for (const k in c.m) if (c.m[k].own?.uFlash) c.m[k].own.uFlash.value *= 0.86; };
  

  // Swift: a dart with a temper, folded from one red square.
  function swift() {
    const c = shell(), m = c.m, em = eyeMaterial(paint, [0.95, 0.5, 0.05]), core = joint(c.body);
    put(core, once('swB', () => new Folds().loft([[V(0, 0.10, -0.62), V(0.03, 0.06, -0.62), V(0, 0.02, -0.62), V(-0.03, 0.06, -0.62)], [V(0, 0.20, 0), V(0.17, 0.04, 0.02), V(0, -0.17, 0.05), V(-0.17, 0.04, 0.02)], [V(0, 0.22, 0.34), V(0.15, 0.08, 0.36), V(0, -0.06, 0.36), V(-0.15, 0.08, 0.36)], [V(0, 0.12, 0.56), V(0.05, 0.07, 0.57), V(0, 0.03, 0.57), V(-0.05, 0.07, 0.57)]]).make()), m.ivory);
    put(core, once('swK', () => new Folds().spike([V(0, 0.13, 0.55), V(0.055, 0.07, 0.56), V(0, 0.02, 0.56), V(-0.055, 0.07, 0.56)], V(0, 0.03, 0.88)).make()), m.gold);
    put(core, once('swC', () => { const f = new Folds(); for (const [x, y, z] of [[0, 0.50, 0.10], [0.13, 0.42, 0.04], [-0.13, 0.42, 0.04]]) f.spike([V(x * 0.4 - 0.05, 0.19, 0.30), V(x * 0.4 + 0.05, 0.19, 0.30), V(x * 0.4, 0.17, 0.14)], V(x, y, z)); return f.make(); }), m.red);
    const tail = joint(core, 0, 0.06, -0.58); put(tail, once('swT', () => { const f = new Folds(); for (const s of [-1, 1]) f.face([V(0, 0, 0.05), V(s * 0.09, 0.03, -0.24), V(s * 0.30, 0.05, -0.62)]).face([V(0, 0, 0.05), V(s * 0.09, 0.03, -0.24), V(0, -0.04, -0.30)]); return f.make(); }), m.red);
    for (const s of [-1, 1]) eye(core, em, s * 0.115, 0.13, 0.37, 0.062, s * 0.75); put(core, once('swW', () => { const f = new Folds(); for (const s of [-1, 1]) f.face([V(s * 0.04, 0.17, 0.50), V(s * 0.17, 0.215, 0.36), V(s * 0.13, 0.235, 0.27), V(s * 0.05, 0.21, 0.40)]); return f.make(); }), m.ink);
    const wg = s => once('swg' + s, () => new Folds().face([V(0, 0, 0.24), V(s * 0.50, 0.05, 0.20), V(s * 0.46, 0, -0.10), V(0, 0, -0.26)]).make()), tg = s => once('swt' + s, () => new Folds().face([V(0, 0.05, 0.20), V(s * 0.34, 0.05, 0.05), V(-s * 0.02, 0.02, 0.06)]).face([V(s * 0.34, 0.05, 0.05), V(s * 0.72, -0.02, -0.34), V(-s * 0.02, 0.02, 0.06)]).face([V(-s * 0.02, 0.02, 0.06), V(s * 0.72, -0.02, -0.34), V(-s * 0.04, 0, -0.10)]).make());
    const W = [-1, 1].map(s => { const j = joint(core, s * 0.10, 0.10, 0), k = joint(j, s * 0.5, 0, 0); put(j, wg(s), m.red); put(k, tg(s), m.red); return { s, j, k }; });
    c.pose = (t, e) => { if (e.state === 'dead') return gone(c, e); alive(c); const b = t * 11 + (e.seed || 0), f = sin(b), dx = e.dx ?? 1; for (const { s, j, k } of W) { j.rotation.set(0.1 * cos(b), 0, s * (0.22 + 0.62 * f)); k.rotation.z = s * (-0.12 + 0.55 * sin(b - 0.9)); } core.position.y = -0.09 * f; core.rotation.set(-0.08 + 0.05 * cos(b), 0, -0.16 * dx * cos(t * 1.6)); core.scale.setScalar(1); tail.rotation.x = 0.2 * sin(b - 1.4); lid(em, 0.42); look(em, 0, 0);
      const dart = e.state === 'gulped' || e.state === 'shot'; if (e.state === 'mount') { core.scale.setScalar(1.45); core.position.y = -0.10 - 0.05 * f; core.rotation.set(-0.10, 0, clamp(e.bank || 0, -0.6, 0.6)); lid(em, 0.02); look(em, 0.3 * sin(t * 7), 0.6); const tired = e.k > 4 ? 0.35 * sin(t * 40) : 0; for (const { s, j, k } of W) { j.rotation.z = s * (0.25 + 0.5 * f + tired); } }
      if (dart) { for (const { s, j, k } of W) { j.rotation.set(0, s * 0.62, s * 0.30); k.rotation.z = s * 0.10; } tail.rotation.x = 0; core.position.y = 0; lid(em, 0.62); core.scale.setScalar(e.state === 'gulped' ? 0.85 : 1.15); core.rotation.set(e.state === 'gulped' ? -0.45 + 0.06 * sin(t * 5) : 0, 0, e.state === 'shot' ? t * 16 : 0); lit(m, e.state === 'shot' ? 0.8 : 0.25); } };
    return c;
  }

  // Snip: a crab who is mostly scissors. Blades up means duck or jump; blades in the floor means strike.
  function snip() {
    const c = shell(), m = c.m, em = eyeMaterial(paint, [0.10, 0.75, 0.62]), frame = joint(c.body), hull = joint(frame, 0, 0.36, 0);
    put(hull, once('snH', () => { const r = (y, w, d, z = 0) => [V(w * 0.55, y, d + z), V(w, y, d * 0.25 + z), V(w * 0.8, y, -d * 0.8 + z), V(0, y + 0.02, -d + z), V(-w * 0.8, y, -d * 0.8 + z), V(-w, y, d * 0.25 + z), V(-w * 0.55, y, d + z)]; return new Folds().loft([r(-0.13, 0.22, 0.18), r(0.0, 0.46, 0.35), r(0.17, 0.33, 0.24, -0.02)]).spike(r(0.17, 0.33, 0.24, -0.02), V(0, 0.33, -0.06)).make(); }), m.red);
    put(hull, once('snJ', () => { const f = new Folds(); for (let i = 0; i < 4; i++) f.spike([V(-0.18 + i * 0.12 - 0.05, -0.03, 0.352), V(-0.18 + i * 0.12 + 0.05, -0.03, 0.352), V(-0.18 + i * 0.12, 0.0, 0.33)], V(-0.18 + i * 0.12, -0.12, 0.40)); return f.make(); }), m.ivory);
    for (const s of [-1, 1]) { put(hull, once('snS' + s, () => new Folds().bar([s * 0.13, 0.14, 0.18], [s * 0.17, 0.35, 0.26], 0.035, 0.028, 5).make()), m.gold); eye(hull, em, s * 0.17, 0.40, 0.28, 0.105, s * 0.12); }
    const brow = put(hull, once('snW', () => { const f = new Folds(); for (const s of [-1, 1]) f.face([V(s * 0.05, 0.42, 0.385), V(s * 0.29, 0.52, 0.31), V(s * 0.28, 0.56, 0.24), V(s * 0.05, 0.48, 0.34)]); return f.make(); }), m.ink);
    const legs = [-1, 1].flatMap(s => [0.22, 0, -0.22].map((z, i) => { const j = joint(frame, s * 0.34, 0.34, z); put(j, once('snL' + s, () => new Folds().bar([0, 0, 0], [s * 0.26, 0.12, 0], 0.045, 0.04, 5).spike([V(s * 0.22, 0.13, -0.05), V(s * 0.31, 0.13, 0), V(s * 0.22, 0.13, 0.05), V(s * 0.24, 0.05, 0)], V(s * 0.36, -0.34, 0)).make()), m.copper); j.rotation.y = -s * (z * 1.5); return { j, s, i }; }));
    // The blades cross on a gold rivet in front of him, handles curling back like horns.
    const rivet = joint(frame, 0, 0.46, 0.40), blade = s => once('snB' + s, () => new Folds().loft([[V(-0.07, 0, 0.0), V(0.0, 0.03, 0.0), V(0.09, 0, 0.0), V(0.0, -0.02, 0.0)].map(q => [q[0] * s, q[1], q[2]]), [V(-0.05, 0, 0.42), V(0.03, 0.032, 0.40), V(0.13, 0, 0.36), V(0.03, -0.02, 0.40)].map(q => [q[0] * s, q[1], q[2]]), [V(-0.03, 0, 0.98), V(-0.025, 0.006, 0.97), V(-0.015, 0, 0.93), V(-0.025, -0.006, 0.97)].map(q => [q[0] * s, q[1], q[2]])]).make());
    const horn = s => once('snR' + s, () => { const g = new TorusGeometry(0.17, 0.042, 7, 18); g.rotateX(PI / 2); g.translate(-s * 0.20, 0, -0.30); return smooth(g); }), arms = [-1, 1].map(s => { const j = joint(rivet, 0, s * 0.022, 0); put(j, blade(s), m.gold); put(j, horn(s), m.jade); return { s, j }; }); put(rivet, once('snV', () => new Folds().bar([0, -0.05, 0], [0, 0.07, 0], 0.075, 0.055, 8).make()), m.copper);
    // Metal hardened over the blades
    const gum = joint(rivet); for (const [z, r, x, l] of [[0.40, 0.19, 0, 1.5], [0.62, 0.21, 0.03, 1.35], [0.82, 0.15, -0.02, 1.5]]) put(gum, ball, silver, x, -0.01, z).scale.set(r * 1.05, r * 0.78, r * l); const drip = put(gum, ball, silver, 0.03, -0.18, 0.56);
    c.pose = (t, e) => {
      if (e.state === 'dead') { gum.visible = false; blur(c, false); return gone(c, e); } const air = e.state === 'shot' || e.state === 'flung', gummed = e.state === 'gum' || e.state === 'gulped' && e.way !== 0; gum.visible = e.state === 'gum'; brow.rotation.z = 0;
      if (air || e.state === 'gulped') { alive(c, air ? 0.5 : 0); const a = e.spin || t * 26; hull.scale.set(1, 1, 1); frame.position.y = 0; frame.rotation.set(0, 0, 0); rivet.position.set(0, 0.46, 0.40); rivet.rotation.set(0, 0, 0); lid(em, 0); look(em, 0.5 * sin(t * 13), 0.4 * cos(t * 11)); for (const { j, s, i } of legs) j.rotation.z = s * 0.6 * sin(t * 20 + i); for (const { s, j } of arms) j.rotation.y = s * (air ? 1.15 : 0.35 + 0.25 * sin(t * 12));
        if (air) { c.body.position.y = -0.15; c.body.rotation.set(e.state === 'flung' ? 0.5 * sin(a * 0.3) : 0.12, a, 0); const k = e.state === 'shot' ? 1.2 : 1; c.body.scale.setScalar(k); blur(c, true, 1.35, 0.47); } else { blur(c, false); lump(c, e, t, -0.4); } return; } blur(c, false);
      if (e.state === 'gum') { alive(c, 0.25 + 0.25 * sin(t * 20)); const q = t * 7, up = e.u || 0; for (const { s, j } of arms) j.rotation.y = s * 0.05; drip.scale.set(0.05, 0.10 + 0.03 * sin(t * 6), 0.05); rivet.position.set(0, 0.46, 0.40); rivet.rotation.set(-0.35 + 0.25 * sin(t * 23), 0.35 * sin(t * 17), 0); frame.position.y = 0; frame.rotation.set(-0.25 * up, 0, 0.16 * sin(q * 2)); hull.scale.set(1 + 0.12 * (0.3 - up), 1 - 0.16 * (0.3 - up), 1); brow.position.y = -0.05; lid(em, 0.30); look(em, 0.2 * sin(t * 15), -0.35); for (const { j, s, i } of legs) j.rotation.z = s * (0.25 + 0.55 * sin(t * 24 + i * 2)); return; }
      const w = e.state === 'wind' ? ease(e.t / 0.45) : 0, hop = e.state === 'hop', st = e.state === 'stuck', q = t + (e.seed || 0); alive(c, w * (0.6 + 0.4 * sin(t * 30)));
      const gape = st ? 0.05 : hop ? 0.55 * (1 - ease(e.t / 0.35)) : w ? 0.35 + 0.65 * w : 0.20 + 0.18 * max(0, sin(q * 5)) ** 3; for (const { s, j } of arms) j.rotation.y = s * gape;
      const pull = st ? 0.10 * sin(t * 22) * max(0, sin(t * 3.1)) : 0; rivet.rotation.set(st ? 0.95 + pull : hop ? 0.25 : -0.85 * w - 0.06, 0, w * 0.06 * sin(t * 44)); rivet.position.set(0, 0.46 + 0.16 * w - (st ? 0.02 : 0), 0.40 - 0.08 * w);
      frame.rotation.set(st ? 0.42 + pull * 0.6 : hop ? -0.30 : -0.16 * w, 0, 0.03 * sin(q * 3)); frame.position.y = st ? 0.10 : -0.10 * w + 0.015 * sin(q * 5); hull.scale.set(1 + 0.1 * w, 1 - 0.14 * w, 1 + 0.08 * w); brow.position.y = -0.03 * w + (st ? 0.05 : 0); lid(em, st ? 0.02 : 0.34); look(em, st ? 0.45 * sin(t * 9) : 0, st ? -0.4 : 0);
      for (const { j, s, i } of legs) j.rotation.z = s * (hop ? 0.5 : st ? 0.35 * sin(t * 18 + i * 2) : 0.14 * max(0, sin(q * 7 + i * 2.1 + s)) - 0.14 * w); };
    return c;
  }

  // Whirl: a garden pinwheel gone bad. Upright and grinning, then flat, gold-edged and very fast.
  function whirl() {
    const c = shell(), m = c.m, em = eyeMaterial(paint, [0.95, 0.42, 0.04]), stem = joint(c.body), hub = joint(c.body, 0, 0.86, 0), wheel = joint(hub), N = 8;
    const blades = tone => once('wh' + tone, () => { const f = new Folds(); for (let i = tone; i < N; i += 2) { const a = i * TAU / N, R = (r, o, z) => V(cos(a + o) * r, sin(a + o) * r, z); f.face([R(0.10, 0, 0.03), R(0.80, -0.02, 0.0), R(0.50, 0.50, 0.20)]).face([R(0.10, 0, 0.03), R(0.50, 0.50, 0.20), R(0.16, 0.7, 0.14)]).face([R(0.10, 0, 0.0), R(0.80, -0.02, 0.0), R(0.46, 0.42, -0.03)]); } return f.make(); });
    put(wheel, blades(0), m.red); put(wheel, blades(1), m.ivory); put(wheel, once('whT', () => { const f = new Folds(); for (let i = 0; i < N; i++) { const a = i * TAU / N, R = (r, o, z) => V(cos(a + o) * r, sin(a + o) * r, z); f.spike([R(0.70, -0.06, 0.02), R(0.72, 0.09, 0.05), R(0.66, 0.02, -0.03)], R(0.96, -0.10, 0)); } return f.make(); }), m.gold);
    const face = joint(hub, 0, 0, 0.16); put(face, once('whF', () => { const r = (q, z) => Array.from({ length: 8 }, (_, i) => V(cos((i + 0.5) * TAU / 8) * q, sin((i + 0.5) * TAU / 8) * q, z)); return new Folds().loft([r(0.20, -0.14), r(0.29, 0.0), r(0.22, 0.09)]).make(); }), m.gold); eye(face, em, 0, 0.035, 0.055, 0.148); const brow = put(face, once('whW', () => new Folds().face([V(-0.20, 0.17, 0.12), V(0, 0.095, 0.215), V(0, 0.15, 0.20), V(-0.17, 0.225, 0.09)]).face([V(0.20, 0.17, 0.12), V(0, 0.095, 0.215), V(0, 0.15, 0.20), V(0.17, 0.225, 0.09)]).make()), m.red);
    put(stem, once('whS', () => new Folds().bar([0, 0.10, 0], [0, 0.88, -0.03], 0.040, 0.032, 6).make()), m.copper); put(stem, once('whG', () => { const f = new Folds(); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 2, R = (r, o, y) => V(cos(a + o) * r, y, sin(a + o) * r); f.spike([R(0.06, -1, 0.13), R(0.06, 1, 0.13), R(0.10, 0, 0.17), R(0.12, 0, 0.0)], R(0.36, 0, 0.0)); } return f.make(); }), m.gold);
    c.pose = (t, e) => {
      if (e.state === 'dead') return gone(c, e); const P = playing(), blown = e.windT !== undefined && P ? clamp(1 - (P.t - e.windT - 0.15) * 3) : 0, X = e.state; swirl(c, t, X === 'mount' ? 0.8 : X === 'unwind' ? clamp(e.t * 3) * 1.1 : X === 'dead' ? 0 : blown, X === 'unwind' ? -1 : 1);
      if (['mount', 'unwind', 'shot', 'gulped'].includes(X)) { const un = X === 'unwind', k = un ? clamp(e.t / 1.7) : 0; alive(c, un ? 0.4 + k : 0.4); c.a = (c.a || 0) + min(0.05, abs(t - (c.t0 ?? t))) * (un ? -46 * min(1, e.t * 3) : X === 'gulped' ? 6 : 30); c.t0 = t; wheel.rotation.z = -c.a; wheel.scale.setScalar(un ? 1 + 0.35 * k + 0.06 * sin(t * 40) : X === 'mount' ? 1.25 : 1); hub.rotation.set(X === 'gulped' ? 0 : -PI / 2, 0, 0); hub.position.y = X === 'gulped' ? 0.5 : X === 'shot' ? 0 : 0.42; stem.scale.y = 0.42; stem.visible = X !== 'gulped' && X !== 'shot'; c.body.rotation.set(un ? 0.22 * k * sin(t * 21) : 0.08 * sin(t * 5), 0, un ? 0.22 * k * cos(t * 19) : 0.08 * cos(t * 4)); brow.rotation.z = 0.25 * sin(t * 9); brow.position.y = 0.05; lid(em, 0); look(em, 0.5 * cos(t * (un ? -16 : 9)), 0.5 * sin(t * (un ? -16 : 9))); if (X === 'gulped') lump(c, e, t); return; } wheel.scale.setScalar(1); stem.visible = true;
      const w = e.state === 'wind' ? ease(e.t / 0.6) : 0, sp = e.state === 'spin', dz = e.state === 'dizzy', q = t + (e.seed || 0), flat = sp ? 1 : dz ? 1 - ease(e.t / 0.4) : ease((w - 0.55) / 0.45); alive(c, sp ? 0.5 : w * 0.8);
      c.a = (c.a || 0) + min(0.05, abs(t - (c.t0 ?? t))) * (sp ? 30 : 0.8 + 26 * w * w + (dz ? 5 * (1 - clamp(e.t / 1.6)) : 0)); c.t0 = t; wheel.rotation.z = -c.a; hub.rotation.set(-PI / 2 * flat, 0, 0); hub.position.y = mix(0.86, 0.42, flat); stem.scale.y = mix(1, 0.42, flat);
      if (sp) { c.body.rotation.set(0.05 * sin(t * 17), 0, 0.05 * cos(t * 17)); } else if (dz) { c.body.rotation.set(0.16 * sin(t * 6), 0, 0.26 * sin(t * 4.3)); } else c.body.rotation.set(-0.12 * w * (1 - flat), 0, 0.05 * sin(q * 2.2) + 0.03 * w * sin(t * 50));
      brow.rotation.z = dz ? 0.3 * sin(t * 5) : 0; brow.position.y = dz ? 0.05 : -0.02 * w; lid(em, dz ? 0 : 0.36); look(em, dz ? 0.5 * cos(t * 9) : 0, dz ? 0.5 * sin(t * 9) : 0); };
    return c;
  }

  // Crumple: a thrown-away drawing who took it personally.
  function crumple() {
    const c = shell(), m = c.m, em = eyeMaterial(paint, [0.85, 0.12, 0.05]), roll = joint(c.body, 0, 0.46, 0), man = joint(c.body);
    const wad = tone => once('cr' + tone, () => { const f = new Folds(), P = [], h = (i, k) => { const s = sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); }, rows = 7, n = 9; for (let r = 0; r <= rows; r++) for (let i = 0; i < n; i++) { const v = r / rows * PI, a = (i + (r % 2) * 0.5) * TAU / n, q = 0.47 * (0.76 + 0.32 * h(r * n + i, 1)); P.push(r === 0 ? V(0, 0.42, 0) : r === rows ? V(0, -0.42, 0) : V(sin(v) * cos(a) * q, cos(v) * q, sin(v) * sin(a) * q)); }
      let k = 0; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const A = P[r * n + i], B = P[r * n + (i + 1) % n], C = P[(r + 1) * n + i], D = P[(r + 1) * n + (i + 1) % n]; for (const T of r % 2 ? [[A, B, D], [A, D, C]] : [[A, B, C], [B, D, C]]) { if ((h(k++, 5) < 0.24 ? 1 : 0) === tone && hypot(...cross(sub(T[1], T[0]), sub(T[2], T[0]))) > 1e-5) f.face(T, [0, 0, 0]); } } return f.make(); });
    put(roll, wad(0), m.ivory); put(roll, wad(1), m.red); for (const s of [-1, 1]) eye(roll, em, s * 0.13, 0.07, 0.35, 0.075, s * 0.2); put(roll, once('crw', () => { const f = new Folds(); for (const s of [-1, 1]) f.face([V(s * 0.03, 0.09, 0.45), V(s * 0.23, 0.18, 0.37), V(s * 0.22, 0.225, 0.32), V(s * 0.03, 0.15, 0.42)]); return f.make(); }), m.ink);
    const trunk = joint(man, 0, 0.42, 0); put(trunk, once('crB', () => new Folds().loft([[V(-0.17, -0.10, 0.10), V(0.17, -0.10, 0.10), V(0.15, -0.10, -0.10), V(-0.15, -0.10, -0.10)], [V(-0.40, 0.40, 0.15), V(0.40, 0.40, 0.15), V(0.33, 0.44, -0.16), V(-0.33, 0.44, -0.16)], [V(-0.16, 0.56, 0.06), V(0.16, 0.56, 0.06), V(0.13, 0.56, -0.09), V(-0.13, 0.56, -0.09)]]).make()), m.ivory); put(trunk, once('crS', () => new Folds().face([V(-0.29, 0.36, 0.165), V(-0.17, 0.42, 0.165), V(0.17, -0.05, 0.125), V(0.14, -0.10, 0.12)]).make()), m.red, 0, 0, 0.012);
    const head = joint(trunk, 0, 0.62, 0.02); put(head, once('crH', () => new Folds().loft([[V(-0.13, -0.06, 0.16), V(0.13, -0.06, 0.16), V(0.13, -0.05, -0.12), V(-0.13, -0.05, -0.12)], [V(-0.27, 0.14, 0.20), V(0.27, 0.14, 0.20), V(0.22, 0.18, -0.18), V(-0.22, 0.18, -0.18)]]).spike([V(-0.27, 0.14, 0.20), V(0.27, 0.14, 0.20), V(0.22, 0.18, -0.18), V(-0.22, 0.18, -0.18)], V(0, 0.29, -0.02)).make()), m.ivory);
    put(head, once('crN', () => { const f = new Folds(); for (const [x, y] of [[-0.16, 0.42], [0, 0.54], [0.16, 0.42]]) f.spike([V(x * 0.8 - 0.07, 0.17, 0.05), V(x * 0.8 + 0.07, 0.17, 0.05), V(x * 0.8, 0.17, -0.07)], V(x * 1.2, y, -0.03)); return f.make(); }), m.red); for (const s of [-1, 1]) eye(head, em, s * 0.105, 0.065, 0.165, 0.074, s * 0.15); const brow = put(head, once('crW', () => { const f = new Folds(); for (const s of [-1, 1]) f.face([V(s * 0.02, 0.085, 0.265), V(s * 0.22, 0.165, 0.225), V(s * 0.21, 0.21, 0.20), V(s * 0.02, 0.145, 0.25)]); return f.make(); }), m.ink);
    const limb = (s, k) => once('cr' + k + s, () => k === 'A' ? new Folds().bar([0, 0, 0], [s * 0.20, -0.16, 0.03], 0.055, 0.045, 4).bar([s * 0.20, -0.16, 0.03], [s * 0.24, -0.34, 0.12], 0.045, 0.06, 4).make() : new Folds().bar([0, 0, 0], [s * 0.05, -0.18, 0.03], 0.062, 0.05, 4).bar([s * 0.05, -0.18, 0.03], [s * 0.05, -0.30, 0], 0.05, 0.05, 4).make()), fist = once('crF', () => { const r = (y, w) => Array.from({ length: 5 }, (_, i) => V(cos(i * TAU / 5) * w, y, sin(i * TAU / 5) * w)); return new Folds().loft([r(-0.12, 0.08), r(0, 0.145), r(0.10, 0.09)]).make(); });
    const arms = [-1, 1].map(s => { const j = joint(trunk, s * 0.36, 0.38, 0); put(j, limb(s, 'A'), m.ivory); put(j, fist, m.red, s * 0.25, -0.42, 0.15); return { s, j }; }), legs = [-1, 1].map(s => { const j = joint(man, s * 0.12, 0.34, 0); put(j, limb(s, 'L'), m.ivory); put(j, once('crO', () => new Folds().spike([V(-0.09, 0.09, -0.08), V(0.09, 0.09, -0.08), V(0.09, 0, -0.10), V(-0.09, 0, -0.10)], V(0, 0, 0.20)).make()), m.red, s * 0.05, -0.34, 0.02); return { s, j }; });
    // Pressed flat, and folded square
    const sheet = joint(c.body), sq = once('crF1', () => { const f = new Folds(), n = 4, h = (i, k) => 0.05 + 0.045 * sin(i * 2.7 + k * 1.9) + (i % n && k % n ? 0.03 * ((i + k) % 2) : 0), P = (i, k) => V((i / n - 0.5) * 2.3 + (k % 2) * 0.03, h(i, k), (k / n - 0.5) * 2.3 + (i % 2) * 0.03); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { f.face([P(i, k), P(i, k + 1), P(i + 1, k + 1)], [0, -3, 0]); f.face([P(i, k), P(i + 1, k + 1), P(i + 1, k)], [0, -3, 0]); } return f.make(); }), rim = once('crF2', () => { const f = new Folds(), w = 1.17; for (const [a, b] of [[[-w, -w], [w, -w]], [[w, -w], [w, w]], [[w, w], [-w, w]], [[-w, w], [-w, -w]]]) f.bar([a[0], 0.09, a[1]], [b[0], 0.09, b[1]], 0.045, 0.045, 4); return f.make(); }); put(sheet, sq, m.ivory); put(sheet, rim, m.red); put(sheet, once('crF3', () => { const f = new Folds(), y = 0.17; for (const s of [-1, 1]) { f.face([V(s * 0.12, y, 0.02), V(s * 0.62, y, -0.22), V(s * 0.60, y, -0.32), V(s * 0.12, y, -0.12)], [0, -3, 0]); } for (let i = -3; i < 3; i++) f.face([V(i * 0.13, y, 0.52 + 0.08 * (i & 1)), V(i * 0.13 + 0.13, y, 0.52 + 0.08 * ((i + 1) & 1)), V(i * 0.13 + 0.13, y, 0.60 + 0.08 * ((i + 1) & 1)), V(i * 0.13, y, 0.60 + 0.08 * (i & 1))], [0, -3, 0]); return f.make(); }), m.ink); const fe = [-1, 1].map(s => { const o = eye(sheet, em, s * 0.36, 0.14, 0.10, 0.17); o.rotation.x = -PI / 2; o.scale.set(0.19, 0.19, 0.07); return o; });
    const box = joint(c.body), side = 0.52; put(box, once('crX', () => { const a = side, f = new Folds(), Q = [[-a, -a], [a, -a], [a, a], [-a, a]]; for (let i = 0; i < 4; i++) { const [x, z] = Q[i], [u, w] = Q[(i + 1) % 4]; f.face([V(x, 0, z), V(u, 0, w), V(u, 2 * a, w)], [0, a, 0]); f.face([V(x, 0, z), V(u, 2 * a, w), V(x, 2 * a, z)], [0, a, 0]); } const top = [...Q.map(q => V(q[0], 2 * a, q[1]))], mid = V(0, 2 * a - 0.10, 0); for (let i = 0; i < 4; i++) f.face([top[i], top[(i + 1) % 4], mid], [0, a, 0]); return f.make(); }), m.ivory);
    put(box, once('crY', () => { const a = side, f = new Folds(), k = a + 0.012; for (const [x, z] of [[1, 0], [-1, 0], [0, -1]]) f.face([V(x * k + (z ? -0.13 : 0), 0.02, z * k + (x ? -0.13 : 0)), V(x * k + (z ? 0.13 : 0), 0.02, z * k + (x ? 0.13 : 0)), V(x * k + (z ? 0.13 : 0), 2 * a, z * k + (x ? 0.13 : 0)), V(x * k + (z ? -0.13 : 0), 2 * a, z * k + (x ? -0.13 : 0))], [0, a, 0]); for (const s of [-1, 1]) for (const r of [0, 1]) { const P = (x, y, z) => r ? V(z, y, x) : V(x, y, z); f.spike([P(s * 0.05, 1.00, -0.10), P(s * 0.05, 1.00, 0.10), P(s * 0.12, 1.12, 0)], P(s * 0.42, 1.24, 0)); } return f.make(); }), m.red); for (const s of [-1, 1]) for (const z of [-1, 1]) put(box, once('crZ', () => new Folds().bar([0, 0, 0], [0, 1.05, 0], 0.045, 0.045, 4).make()), m.gold, s * side, 0, z * side); for (const s of [-1, 1]) eye(box, em, s * 0.19, 0.62, side - 0.02, 0.115); put(box, once('crQ', () => { const f = new Folds(); for (const s of [-1, 1]) f.face([V(s * 0.06, 0.82, side + 0.06), V(s * 0.34, 0.74, side + 0.05), V(s * 0.34, 0.80, side + 0.04), V(s * 0.06, 0.90, side + 0.05)]); return f.face([V(-0.10, 0.38, side + 0.02), V(0.10, 0.38, side + 0.02), V(0.10, 0.33, side + 0.02), V(-0.10, 0.33, side + 0.02)]).make(); }), m.ink);
    c.pose = (t, e) => {
      const X = e.state, boxed = X === 'box' || X === 'shot' || X === 'gulped'; sheet.visible = X === 'flat'; box.visible = boxed; if (X === 'dead') return gone(c, e); if (boxed || X === 'flat') { roll.visible = man.visible = false; alive(c, 0);
        if (X === 'flat') { const P = playing(), h = e.topRef?.hit !== undefined && P ? P.t - e.topRef.hit : 9, b = h < 0.8 ? sin(h * 24) * (1 - h / 0.8) : 0, k = back(e.t / 0.25), end = e.t > 4.8 ? 0.04 * sin(t * 46) : 0; sheet.scale.set(k * (1 + 0.10 * b), 1 + 1.6 * b + end * 3, k * (1 - 0.06 * b)); sheet.position.y = 0.05 * b + abs(end); lid(em, 0); look(em, 0.5 * sin(t * 8), 0.5 * cos(t * 8)); lit(m, 0.12 + 0.1 * sin(t * 5)); return; }
        lid(em, 0.05); look(em, 0.35 * sin(t * 5), 0.15 * sin(t * 3.3)); if (X === 'box') { const k = back(e.t / 0.35), end = e.t > 7.6 ? 0.05 * sin(t * 44) : 0; c.body.scale.set(mix(1.5, 1, clamp(k)) * (1 + end), max(0.05, k), mix(0.5, 1, clamp(k)) * (1 - end)); c.body.rotation.z = 0.03 * sin(t * 13) * max(0, sin(t * 2.2)); } else if (X === 'shot') { c.body.rotation.set(t * 14, 0, 0); box.position.y = -0.5; c.body.scale.setScalar(0.9); return; } else { lump(c, e, t); c.body.position.y -= 0.12; } box.position.y = 0; return; }
      const banked = X === 'bank'; const q = t + (e.seed || 0), un = e.state === 'unfold' ? back(e.t / 0.45) : e.state === 'stand' ? 1 : e.state === 'fold' ? 1 - ease(e.t / 0.4) : 0; alive(c, e.state === 'unfold' ? 0.7 * (1 - clamp(e.t)) : 0); const u = clamp(un, 0, 1.2);
      roll.visible = u < 0.7; man.visible = u > 0.3; roll.scale.setScalar(1 - 0.75 * clamp(u)); roll.rotation.set(e.state === 'roll' || banked ? e.spin || t * 12 : 0, 0, e.state === 'roll' || banked ? 0 : 0.10 * sin(q * 3) + 0.05 * max(0, sin(q * 1.7)) * sin(t * 40)); if (banked) { const P = playing(), h = P ? clamp(1 - (P.t - (e.tockT ?? -9)) * 6) : 0; lit(m, 0.5); c.body.scale.set(1 + 0.25 * h, 1 - 0.15 * h, 1 - 0.3 * h); lid(em, 0); } roll.position.y = 0.46 + (e.state === 'ball' ? 0.03 * abs(sin(q * 3)) : 0);
      man.scale.set(mix(0.5, 1, u), max(0.1, u), mix(0.5, 1, u)); const st = abs(sin(q * 5)), rage = e.state === 'stand' ? 1 : 0.4; trunk.position.y = 0.42 + 0.03 * st * rage; trunk.rotation.set(0.12, 0.10 * sin(q * 5), 0.05 * sin(q * 5)); head.rotation.set(0.05, -0.1 * sin(q * 5), 0.08 * sin(q * 10)); for (const { s, j } of arms) j.rotation.set(-0.9 * max(0, sin(q * 5 + (s > 0 ? PI : 0))) * rage - 0.25, 0, s * (0.35 + 0.15 * sin(q * 9))); for (const { s, j } of legs) j.rotation.x = 0.3 * sin(q * 5 + (s > 0 ? PI : 0)) * rage; brow.position.y = -0.012 * st; lid(em, 0.40); };
    return c;
  }

  // ---------------------------------------------------------------- The Overleaf
  // A book as tall as a door, standing on brass claws with its pages toward him. What is on the open page is what it does next.
  function overleaf() {
    const c = shell(), m = c.m, em = eyeMaterial(paint, [0.95, 0.30, 0.02]), tip = joint(c.body), H = 2.75, W = 1.62, book = joint(tip, 0, 0.42, -0.25); c.eye = em;
    const spine = put(book, once('ovS', () => { const f = new Folds(), r = y => [V(-0.30, y, 0.06), V(-0.24, y, -0.16), V(0, y, -0.25), V(0.24, y, -0.16), V(0.30, y, 0.06)]; return f.loft([r(-0.06), r(H * 0.33), r(H * 0.66), r(H + 0.06)], { flat: 1 }).make(); }), m.red); put(book, once('ovB', () => { const f = new Folds(); for (const y of [0.22, H * 0.36, H * 0.64, H - 0.22]) f.loft([-0.07, 0.07].map(o => [V(-0.335, y + o, 0.08), V(-0.265, y + o, -0.18), V(0, y + o, -0.285), V(0.265, y + o, -0.18), V(0.335, y + o, 0.08)]), { flat: 1 }); return f.make(); }), m.gold);
    const PAGE = [m.red, m.ivory, m.jade], INK = [m.gold, m.ink, m.gold], halves = [-1, 1].map(s => {
      const j = joint(book, s * 0.20, 0, 0.04), slab = (x0, x1, y0, y1, z0, z1) => new Folds().loft([[V(s * x0, y0, z0), V(s * x1, y0, z0), V(s * x1, y0, z1), V(s * x0, y0, z1)], [V(s * x0, y1, z0), V(s * x1, y1, z0), V(s * x1, y1, z1), V(s * x0, y1, z1)]], { flat: 1 });
      put(j, once('ovC' + s, () => slab(0, W + 0.12, -0.08, H + 0.08, -0.11, 0).make()), m.red); put(j, once('ovG' + s, () => { const f = new Folds(), w = W + 0.15; for (const y of [-0.11, H + 0.11]) { const d = y < 0 ? 1 : -1; f.loft([[V(s * w, y, -0.14), V(s * (w - 0.42), y, -0.14), V(s * w, y + d * 0.42, -0.14)], [V(s * w, y, 0.03), V(s * (w - 0.42), y, 0.03), V(s * w, y + d * 0.42, 0.03)]], { flat: 1 }); } f.bar([s * w, 0.3, -0.05], [s * w, H - 0.3, -0.05], 0.035, 0.035, 4); return f.make(); }), m.gold);
      put(j, once('ovP' + s, () => { const f = new Folds(), n = 6; for (let i = 0; i < n; i++) { const z = i * 0.052, q = 0.03 * ((i * 37) % 5) / 5; f.loft([[V(s * 0.02, 0.03 + q, z), V(s * (W - 0.03 - q), 0.03 + q, z), V(s * (W - 0.03 - q), 0.03 + q, z + 0.04), V(s * 0.02, 0.03 + q, z + 0.06)], [V(s * 0.02, H - 0.03 - q, z), V(s * (W - 0.03 - q), H - 0.03 - q, z), V(s * (W - 0.03 - q), H - 0.03 - q, z + 0.04), V(s * 0.02, H - 0.03 - q, z + 0.06)]], { flat: 1 }); } return f.make(); }), m.ivory);
      const leaves = [0, 1, 2].map(i => { const k = joint(j, s * 0.02, 0, 0.42 - i * 0.03); put(k, once('ovL' + s, () => { const f = new Folds(), Y = [0.04, H * 0.34, H * 0.67, H - 0.04]; for (let y = 0; y < 3; y++) { const z = y === 1 ? 0.05 : 0, b = (x, q) => V(s * x, Y[q], (x > 0.5 && x < 1.3 ? 0.06 : 0) + (q === 1 || q === 2 ? 0.03 : 0)); for (const [a, e] of [[0, 0.8], [0.8, W - 0.02]]) { f.face([b(a, y), b(e, y), b(e, y + 1)], [0, H / 2, -9]); f.face([b(a, y), b(e, y + 1), b(a, y + 1)], [0, H / 2, -9]); } } return f.make(); }), PAGE[i]);
        put(k, once('ovI' + i + s, () => { const f = new Folds(), z = 0.10; if (i === 0) for (let r = 0; r < 4; r++) f.face([V(s * 0.16, 2.42 - r * 0.0 - r * 0.13, z), V(s * (1.4 - r * 0.16), 2.52 - r * 0.13, z), V(s * (1.4 - r * 0.16), 2.47 - r * 0.13, z), V(s * 0.16, 2.36 - r * 0.13, z)]); else if (i === 1) for (let r = 0; r < 22; r++) { const a = r * 0.62, b = a + 0.62, R = q => 0.07 + q * 0.021, P = (q, o) => V(s * 0.95 + cos(q) * (R(q) + o), 2.35 + sin(q) * (R(q) + o), z); f.face([P(a, 0), P(b, 0), P(b, 0.035), P(a, 0.035)]); } else for (let r = 0; r < 3; r++) { const y = 2.55 - r * 0.24; f.face([V(s * 0.8, y - 0.22, z), V(s * 1.18, y, z), V(s * 1.10, y + 0.05, z), V(s * 0.8, y - 0.12, z)]).face([V(s * 0.8, y - 0.22, z), V(s * 0.42, y, z), V(s * 0.50, y + 0.05, z), V(s * 0.8, y - 0.12, z)]); } return f.make(); }), INK[i]); return k; });
      const face = joint(j, 0, 0, 0.46), e = eye(face, em, s * 0.70, 1.72, 0.05, 0.30), brow = put(face, once('ovW' + s, () => new Folds().loft([[V(s * 0.22, 1.86, 0.10), V(s * 1.12, 2.16, 0.06), V(s * 1.16, 2.28, 0.05), V(s * 0.20, 2.06, 0.08)], [V(s * 0.24, 1.90, 0.32), V(s * 1.08, 2.18, 0.26), V(s * 1.12, 2.26, 0.24), V(s * 0.22, 2.04, 0.28)]], { flat: 1 }).make()), m.gold), mouth = joint(face, 0, 1.02, 0.03); e.scale.z = 0.2; put(mouth, once('ovM' + s, () => { const f = new Folds(), n = 4; for (let i = 0; i < n; i++) { const x = i * 0.29, w = 0.29, y = 0.10 * i * 0.6; f.face([V(s * x, 0.20 + y * 0.5, 0.03), V(s * (x + w), 0.20 + y * 0.5 + 0.03, 0.03), V(s * (x + w), -0.24 + y, 0.03), V(s * x, -0.24 + y, 0.03)]); } return f.make(); }), m.ink); put(mouth, once('ovT' + s, () => { const f = new Folds(); for (let i = 0; i < 4; i++) { const x = 0.02 + i * 0.29, y = i * 0.03; f.spike([V(s * x, 0.24 + y, 0.04), V(s * (x + 0.27), 0.25 + y, 0.04), V(s * (x + 0.13), 0.25 + y, 0.12)], V(s * (x + 0.13), 0.0 + y, 0.10)); f.spike([V(s * x, -0.27 + y * 2, 0.04), V(s * (x + 0.27), -0.25 + y * 2, 0.04), V(s * (x + 0.13), -0.26 + y * 2, 0.12)], V(s * (x + 0.15), -0.05 + y, 0.10)); } return f.make(); }), m.ivory);
      return { s, j, leaves, face, brow, mouth }; });
    // brass claws and a red ribbon that lashes about
    const feet = [-1, 1].map(s => { const j = joint(c.body, s * 0.62, 0, -0.05); put(j, once('ovF', () => { const f = new Folds().bar([0, 0.16, 0], [0, 0.62, -0.10], 0.13, 0.16, 6); for (const a of [-0.55, 0, 0.55, PI]) { const L = a === PI ? 0.30 : 0.58, q = (r, o, y) => V(r * sin(a) + o * cos(a), y, r * cos(a) - o * sin(a)); f.spike([q(0.02, -0.11, 0.02), q(0.02, 0.11, 0.02), q(0.05, 0.08, 0.26), q(0.05, -0.08, 0.26)], q(L, 0, 0.0)); } return f.make(); }), m.gold); return { s, j }; }), rib = joint(book, 0.05, H, -0.2), ribs = []; { let o = rib; for (let i = 0; i < 5; i++) { o = joint(o, 0, i ? 0.34 : 0, 0); put(o, once('ovR', () => new Folds().face([V(-0.10, 0, 0), V(0.10, 0, 0), V(0.10, 0.36, 0), V(-0.10, 0.36, 0)]).make()), m.red); ribs.push(o); } }
    // over his head: how many pages are left
    const bar = joint(c.group, 0, H + 1.35, 0), tabs = [0, 1, 2].map(i => { const o = joint(bar, (i - 1) * 0.46, 0, 0); put(o, once('ovK', () => new Folds().face([V(-0.16, -0.20, 0), V(0, -0.20, 0.05), V(0, 0.20, 0.05), V(-0.16, 0.20, 0)]).face([V(0, -0.20, 0.05), V(0.16, -0.20, 0), V(0.16, 0.20, 0), V(0, 0.20, 0.05)]).make()), PAGE[i]); put(o, once('ovJ', () => { const f = new Folds(); for (const [a, b] of [[[-0.18, -0.22], [0.18, -0.22]], [[0.18, -0.22], [0.18, 0.22]], [[0.18, 0.22], [-0.18, 0.22]], [[-0.18, 0.22], [-0.18, -0.22]]]) f.bar([...a, 0], [...b, 0], 0.022, 0.022, 4); return f.make(); }), m.gold); return o; });
    let open = 0, lean = 0, mad = 0; const was = { page: 0, t: -9 };
    c.pose = (t, e, dt = 1 / 60) => {
      if (e.state === 'dead') { bar.visible = false; return gone(c, e); } alive(c, 0); const X = e.state, u = e.t, k = -Math.expm1(-dt * 11), ramp = clamp(u / BIG.lead[min(2, e.page)]), tell = X === 'tell' ? ramp : 0; if (e.page !== was.page) { was.page = e.page; was.t = t; } const torn = t - was.t, fall = X === 'fall' ? clamp(u / 1.7) : 0;
      let O = X === 'sleep' ? 0 : X === 'wake' ? back((u - 0.35) / 0.6) : X === 'reel' ? 0.75 + 0.3 * sin(u * 16) * (1 - u / 1.5) : X === 'fall' ? 1.15 + 0.3 * sin(u * 18) : 0.90 + 0.05 * sin(t * 2.4) + (e.page === 0 ? 0.12 : 0) * tell - (e.page === 1 ? 0.45 * tell : 0), A = 0; if (X === 'spit') O = u < 0.25 ? 1.15 : 0.95;
      if (X === 'tell' && e.page === 0) A = -0.42 * ease(u / 0.6) - 0.03 * sin(t * 50) * ramp; if (X === 'slam') A = u < 0.2 ? mix(-0.42, 1.46, (u / 0.2) ** 2) : u < 1.15 || e.glue ? 1.46 + (e.glue ? 0.05 * sin(t * 40) - 0.22 * ease((u - 0.3) / 0.4) : 0.03 * sin(t * 26) * (u > 0.6)) : mix(1.46, 0, ease((u - 1.15) / 0.55)); if (X === 'reel') A = -0.35 * sin(PI * clamp(u / 0.5)) + 0.08 * sin(u * 13) * (1 - u / 1.5); if (X === 'spit') A = u < 0.3 ? 0.35 * sin(PI * u / 0.3) : 0; if (X === 'tell' && e.page === 1) A = -0.22 * ramp; if (X === 'tell' && e.page === 2) A = -0.18 * sin(PI * ramp);
      open += (O - open) * (X === 'slam' ? 1 : k * 1.6); lean = X === 'slam' ? A : lean + (A - lean) * k * 1.8; mad += (tell - mad) * k; tip.rotation.x = lean; tip.position.z = X === 'slam' ? 0.25 * clamp(lean) : 0; tip.rotation.z = 0.03 * sin(t * 1.7) + 0.05 * sin((e.gait || 0)) * (X === 'stand'); book.position.y = 0.42 + 0.04 * abs(sin(e.gait || 0)) + (X === 'slam' ? -0.30 * clamp(lean) : 0); tip.scale.setScalar(1);
      const flat = X === 'slam' ? 1.42 : 1.34; for (const { s, j, leaves, face, brow, mouth } of halves) { j.rotation.y = s * mix(-1.50, -PI / 2 + flat, clamp(open, 0, 1.2)); face.visible = open > 0.2; brow.position.y = -0.10 * mad + (X === 'reel' ? 0.16 : 0) + 0.02 * sin(t * 3); brow.rotation.z = s * (-0.10 * mad + (X === 'reel' || X === 'fall' ? -0.18 : 0)); mouth.scale.set(1, X === 'spit' && u < 0.4 ? 2.1 : X === 'reel' ? 1.5 : 0.72 + 0.6 * mad + 0.08 * sin(t * 4), 1);
        leaves.forEach((L, i) => { const off = i < e.page, now = i === e.page - 1 && torn < 0.9; L.visible = !off || now; L.position.set(s * 0.02, 0, 0.42 - i * 0.03); L.rotation.set(0, 0, 0); L.scale.setScalar(1); if (now) { const q = torn / 0.9; L.position.set(s * (0.4 + 2.6 * q), 1.2 * q + 1.5 * sin(PI * q), 0.5 + 2.2 * q); L.rotation.set(5 * q, s * 4 * q, 2 * q); L.scale.setScalar(max(0.01, 1 - q * q)); } else if (!off && i === min(2, e.page)) L.rotation.y = s * -0.05 * (1 + sin(t * 2.2 + s)) * (1 + 3 * mad); }); }
      if (fall) { tip.scale.set(1 + 0.1 * fall, max(0.05, 1 - ease((fall - 0.45) / 0.55)), 1 + 0.4 * fall); tip.rotation.z = 0.25 * sin(u * 15) * (1 - fall); }
      lit(m, undefined, undefined); for (const q of [m.red, m.ivory, m.jade]) if (q.own?.uGlow) q.own.uGlow.value = q === PAGE[min(2, e.page)] ? 0.75 * mad * (0.75 + 0.25 * sin(t * 26)) : 0; const P = playing(); look(em, X === 'reel' || X === 'fall' ? 0.5 * cos(t * 12) : 0.12 * sin(t * 1.3), X === 'reel' ? 0.5 * sin(t * 12) : -0.42 - (P?.form === 1 ? 0.15 : 0)); lid(em, X === 'reel' || X === 'fall' ? 0 : 0.30 + 0.12 * mad); em.uniforms && 0;
      feet.forEach(({ s, j }) => { const g = sin((e.gait || 0) + (s > 0 ? PI : 0)); j.position.y = X === 'stand' ? 0.16 * max(0, g) : 0; j.position.z = -0.05 + (X === 'stand' ? 0.14 * cos((e.gait || 0) + (s > 0 ? PI : 0)) : 0); j.rotation.x = X === 'slam' ? 0.3 * clamp(lean) : 0; j.scale.setScalar(max(0.01, 1 - ease((fall - 0.6) / 0.4))); }); ribs.forEach((o, i) => { o.rotation.set((i ? -0.30 : -0.75) + 0.16 * sin(t * 3.4 - i), 0, (0.14 + 0.35 * mad) * sin(t * (4 + 6 * mad) - i * 0.9)); });
      bar.visible = X !== 'sleep' && X !== 'fall'; bar.position.y = H + 1.30 + 0.05 * sin(t * 2); bar.rotation.y = -c.group.rotation.y + (P ? Math.atan2(P.x - e.x, -(P.s - e.s)) : 0); tabs.forEach((o, i) => { const off = i < e.page, now = i === e.page - 1 && torn < 0.6; o.visible = !off || now; o.scale.setScalar(now ? 1 + torn * 2.4 : i === e.page ? 1.12 + 0.05 * sin(t * 5) : 0.92); o.rotation.y = now ? torn * 14 : 0.25 * sin(t * 1.8 + i); o.position.y = now ? torn * 1.2 : 0; });
    };
    return c;
  }

  // ---------------------------------------------------------------- Loose things: beads of silver, scraps, the two halves of him, balls and falling pages, warnings on the floor
  const S = { at: -1 }, M = new Matrix4(), Q = new Quaternion(), E = new Euler(), A = new Vector3(), B = new Vector3();
  function stage(scene) {
    const p = playing(); if (!p) return; if (!S.root) { const host = scene || S.host; if (!host) return; const m = S.m = palette(paint); S.root = new Group(); host.add(S.root);
      S.beads = new InstancedMesh(new SphereGeometry(1, 12, 8), silver, 64); S.bits = new InstancedMesh(new Folds().face([V(-0.10, 0, -0.07), V(0.09, 0, -0.08), V(0.02, 0.05, 0.09)]).face([V(-0.10, 0, -0.07), V(0.02, 0.05, 0.09), V(-0.09, 0, 0.08)]).make(), foilMaterial(paint, { tone: [1, 1, 1], back: [0.95, 0.75, 0.5], metal: 0.05, rough: 0.5, gild: 0.2, side: DoubleSide }), 120); for (const q of [S.beads, S.bits]) { q.frustumCulled = false; q.count = 0; S.root.add(q); } for (let i = 0; i < 120; i++) S.bits.setColorAt(i, new Color(1, 1, 1)); S.list = [];
      S.half = [-1, 1].map(() => { const o = put(S.root, ball, silver); o.visible = false; return o; }); S.wad = joint(S.root); S.wadIn = joint(S.wad); put(S.wadIn, geo.cr0 || wads()[0], m.ivory); put(S.wadIn, geo.cr1 || wads()[1], m.red); S.wadIn.scale.setScalar(1.75);
      S.page = joint(S.root); put(S.page, once('stP', () => { const f = new Folds(), n = 5, P = (i, k) => V((i / n - 0.5) * 2.9, 0.06 + 0.07 * ((i + k) % 2) + 0.05 * sin(i * 2.1 + k), (k / n - 0.5) * 2.9); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { f.face([P(i, k), P(i, k + 1), P(i + 1, k + 1)], [0, -5, 0]); f.face([P(i, k), P(i + 1, k + 1), P(i + 1, k)], [0, -5, 0]); } return f.make(); }), m.jade); put(S.page, once('stR', () => { const f = new Folds(), w = 1.47; for (const [a, b] of [[[-w, -w], [w, -w]], [[w, -w], [w, w]], [[w, w], [-w, w]], [[-w, w], [-w, -w]]]) f.bar([a[0], 0.10, a[1]], [b[0], 0.10, b[1]], 0.05, 0.05, 4); return f.make(); }), m.gold);
      const warn = o => new MeshBasicMaterial({ color: 0xff3a18, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, ...o }); const flat = g => { g.rotateX(-PI / 2); return g; }; S.ring = new Mesh(flat(new RingGeometry(0.90, 1, 48)), warn()); S.disc = new Mesh(flat(new CircleGeometry(1, 40)), warn({ color: 0x2a0606 })); S.slam = new Mesh(once('stS', () => { const g = new BufferGeometry(), x = BIG.slam.x, r = BIG.slam.reach + 0.3, w = 0.12, P = []; const q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d); q([-x, 0, 0], [x, 0, 0], [x, 0, w], [-x, 0, w]); q([-x, 0, r - w], [x, 0, r - w], [x, 0, r], [-x, 0, r]); q([-x, 0, 0], [-x + w, 0, 0], [-x + w, 0, r], [-x, 0, r]); q([x - w, 0, 0], [x, 0, 0], [x, 0, r], [x - w, 0, r]); g.setAttribute('position', new Float32BufferAttribute(P, 3)); return g; }), warn()); S.fill = new Mesh(once('stF', () => { const g = new BufferGeometry(), x = BIG.slam.x, r = BIG.slam.reach + 0.3; g.setAttribute('position', new Float32BufferAttribute([-x, 0, 0, x, 0, 0, x, 0, r, -x, 0, 0, x, 0, r, -x, 0, r], 3)); return g; }), warn({ color: 0xff2a10 })); for (const q of [S.ring, S.disc, S.slam, S.fill]) { q.frustumCulled = false; q.renderOrder = 3; S.root.add(q); } }
    const t = p.t; if (t === S.at) return; const dt = clamp(t - S.at, 0, 0.05); S.at = t; let n = 0; for (const b of p.beads) { if (n >= 64) break; const r = 0.085 + 0.02 * sin(b.t * 20 + n), q = b.t > 0.5 ? 1.5 : 1; M.compose(A.set(b.x, b.y, -b.s), Q.identity(), B.set(r / q, r * q, r / q)); S.beads.setMatrixAt(n++, M); } S.beads.count = n; S.beads.instanceMatrix.needsUpdate = true;
    const C = { red: [0.62, 0.02, 0.03], ivory: [0.78, 0.58, 0.36], jade: [0.02, 0.30, 0.17] }, mix2 = { snip: ['red', 'jade'], swift: ['red', 'ivory'], whirl: ['red', 'ivory'], crumple: ['ivory', 'ivory', 'red'], overleaf: ['ivory', 'red', 'jade'] }; for (const q of p.scraps.splice(0)) for (let i = 0; i < q.n && S.list.length < 120; i++) { const a = Math.random() * TAU, v = 1.5 + 3.5 * Math.random(); S.list.push({ x: q.x, y: q.y, z: -q.s, vx: cos(a) * v, vz: sin(a) * v, vy: 2 + 5 * Math.random(), a, b: Math.random() * 9, t: 0, life: 1 + 0.9 * Math.random(), k: (q.kind === 'overleaf' ? 1.8 : 1) * (0.7 + 0.8 * Math.random()), c: C[mix2[q.kind][i % mix2[q.kind].length]] }); }
    n = 0; for (const b of S.list) { b.t += dt; b.vy = max(b.vy - 9 * dt, -1.6); const k = 1 - 1.8 * dt; b.vx *= k; b.vz *= k; b.x += b.vx * dt + 0.5 * dt * sin(b.t * 6 + b.a); b.y += b.vy * dt; b.z += b.vz * dt; M.compose(A.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.b + b.t * 7, b.a, b.t * 5)), B.setScalar(b.k * clamp((b.life - b.t) * 4))); S.bits.setMatrixAt(n, M); S.bits.instanceColor.setXYZ(n++, ...b.c); } S.list = S.list.filter(b => b.t < b.life); S.bits.count = n; S.bits.instanceMatrix.needsUpdate = S.bits.instanceColor.needsUpdate = true;
    const cut = p.foeCut < 0.85, h = sin(PI * clamp(p.foeCut / 0.85)); S.half.forEach((o, i) => { o.visible = cut; if (cut) { const s = i ? 1 : -1, d = 0.95 * h, a = p.yaw; o.position.set(p.x + cos(a) * d * s, p.y + 0.12 + 0.25 * h, -(p.s + sin(a) * d * s)); o.scale.set(0.34 + 0.1 * h, 0.13 + 0.10 * h + 0.03 * sin(t * 30), 0.36); } });
    const f = p.foes.find(f => f.kind === 'overleaf'), b = f && !f.dead && f.spit, L = f && !f.dead && f.leaf; S.wad.visible = !!b; if (b) { S.wad.position.set(b.x, f.d.y + b.u + 0.05, -b.s); S.wad.rotation.y = Math.atan2(b.vx, -b.vs); S.wadIn.rotation.x = b.spin; }
    S.page.visible = !!L; if (L) { const hit = f.leafTop?.hit !== undefined ? t - f.leafTop.hit : 9, w = hit < 0.8 ? sin(hit * 24) * (1 - hit / 0.8) : 0, air = L.land ? 0 : 1; S.page.position.set(L.x, f.d.y + L.u + 0.02, -L.s); S.page.rotation.set(air * (0.16 * sin(t * 5) + (L.back ? t * 14 : 0)), air * 0.4 * sin(t * 2), air * 0.16 * cos(t * 4)); S.page.scale.set(1 + 0.06 * w, 1 + 1.5 * w, 1 + 0.06 * w); }
    const drop = L && !L.land && !L.back, g = drop ? clamp(L.t / L.lead) : 0; S.ring.visible = S.disc.visible = !!drop; if (drop) { S.ring.position.set(L.x, f.d.y + 0.05, -L.s); S.ring.scale.setScalar(mix(2.7, 1.55, g)); S.ring.material.opacity = 0.35 + 0.5 * g; S.disc.position.set(L.x, f.d.y + 0.035, -L.s); S.disc.scale.setScalar(1.5 * mix(0.5, 1, g)); S.disc.material.opacity = 0.2 + 0.3 * g; }
    const sl = f && !f.dead && f.page === 0 && (f.state === 'tell' || f.state === 'slam' && f.t < 0.2); S.slam.visible = S.fill.visible = !!sl; if (sl) { const k = f.state === 'slam' ? 1 : clamp(f.t / BIG.lead[0]); for (const q of [S.slam, S.fill]) { q.position.set(f.x, f.d.y + 0.05, -f.s); q.rotation.y = f.yaw; } S.fill.scale.z = max(0.01, k); S.slam.material.opacity = 0.35 + 0.5 * k; S.fill.material.opacity = 0.10 + 0.22 * k; }
  }
  // the crumpled ball is Crumple's own, so make him once if nobody has yet
  const wads = () => { if (!geo.cr0) crumple(); return [geo.cr0, geo.cr1]; };

  // ---------------------------------------------------------------- Pleat
  function pleat() {
    const c = shell(), m = c.m, em = eyeMaterial(paint, [0.03, 0.16, 0.85]); c.eye = em; const bird = joint(c.body), hull = joint(bird, 0, 3.15, 0);
    const signals = flight(c.group);
    // An enamel seal and two paper tassels, hinged on her breastbone.
    const jewel=joint(hull,0,.03,.94);
    const mount=new Folds(), stone=new Folds();
    for(const s of [-1,1]) {
      mount.bar([0,.21,.24],[s*.63,.62,-.23],.044,.083,4)
        .bar([s*.34,.03,.17],[0,-.42,.15],.043,.057,4)
        .bar([0,.44,.21],[s*.34,.03,.17],.047,.043,4);
      stone.face([[0,.33,.21],[s*.27,.03,.18],[0,-.3,.19],[0,.04,.36]]);
    }
    put(jewel,mount.make(),m.gold); put(jewel,stone.make(),m.jade);
    const tassels=[-1,1].map(s=>{
      const joint9=joint(hull,s*.31,-.28,.92), f=new Folds();
      f.spike([[0,0,.08],[-.13,-.31,0],[0,-.31,.2],[.13,-.31,0]],[.14*s,-1.0,0]);
      f.spike([[0,0,.08],[-.11,-.23,.12],[0,-.30,.27],[.11,-.23,.12]],[-.10*s,-.77,.16]);
      put(joint9,f.make(),m.red);
      return joint9;
    });
    // body: a boat of ivory sheet, narrow at the tail, keeled at the chest
    const ring = (z, y, w, h, k = 0.15) => [V(0, y + h, z - k), V(w * 0.72, y + h * 0.55, z), V(w, y - h * 0.10, z + k), V(w * 0.52, y - h * 0.80, z), V(0, y - h * 1.12, z + k * 0.6), V(-w * 0.52, y - h * 0.80, z), V(-w, y - h * 0.10, z + k), V(-w * 0.72, y + h * 0.55, z)];
    put(hull, new Folds().loft([ring(-1.75, -0.18, 0.10, 0.12), ring(-1.1, -0.08, 0.50, 0.42), ring(-0.25, 0.02, 0.74, 0.68), ring(0.55, 0.22, 0.68, 0.72), ring(1.12, 0.52, 0.40, 0.48, 0.06)]).make(), m.ivory);
    put(hull, (() => { const f = new Folds(); for (const s of [-1, 1]) { f.face([V(s * 0.10, 0.92, 0.9), V(s * 0.60, 0.62, 0.55), V(s * 0.78, 0.30, -0.35), V(s * 0.12, 0.74, -0.45)]); f.face([V(s * 0.60, 0.62, 0.55), V(s * 0.84, 0.10, 0.45), V(s * 0.78, 0.30, -0.35)]); f.face([V(s * 0.84, 0.10, 0.45), V(s * 0.66, -0.42, 0.10), V(s * 0.78, 0.30, -0.35)]); } return f.make(); })(), m.red);
    // tail: long folded slats, ivory over red over copper
    const tail = joint(hull, 0, -0.05, -1.45), tk = [m.red, m.ivory, m.red, m.copper, m.red, m.ivory, m.red].map((mat, i) => { const s = i - 3, L = 2.1 - abs(s) * 0.18, j = joint(tail, s * 0.05, 0.05 - abs(s) * 0.03, 0); put(j, once('pt', () => new Folds().face([V(-0.05, 0, 0.1), V(0, 0.10, 0), V(0, 0.10, -1), V(-0.20, 0, -0.86)]).face([V(0.05, 0, 0.1), V(0, 0.10, 0), V(0, 0.10, -1), V(0.20, 0, -0.86)]).face([V(-0.20, 0, -0.86), V(0, 0.10, -1), V(0, 0.02, -1.16)]).face([V(0.20, 0, -0.86), V(0, 0.10, -1), V(0, 0.02, -1.16)]).make()), mat).scale.set(1.35, 1.35, L); return { j, s }; });
    // legs
    const knuckle = new Folds(); { const r = (y, w) => Array.from({ length: 7 }, (_, i) => V(cos(i * TAU / 7) * w, y, sin(i * TAU / 7) * w)); knuckle.loft([r(-0.15, 0.09), r(-0.05, 0.155), r(0.06, 0.155), r(0.16, 0.09)]); } const kg = knuckle.make();
    const foot = (() => { const f = new Folds(); for (const [a, L] of [[0, 0.86], [0.62, 0.78], [-0.62, 0.78], [PI, 0.44]]) { const R = (r, o, y) => V(r * sin(a) + o * cos(a), y, r * cos(a) - o * sin(a)); f.loft([[R(0.02, -0.07, 0.12), R(0.02, 0.07, 0.12), R(0.02, 0, 0.26)], [R(L * 0.55, -0.075, 0.03), R(L * 0.55, 0.075, 0.03), R(L * 0.55, 0, 0.18)]]).spike([R(L * 0.52, -0.075, 0.03), R(L * 0.52, 0.075, 0.03), R(L * 0.52, 0, 0.19)], R(L, 0, -0.02)); } return f.make(); })();
    const thigh = new Folds().loft([[V(-0.26, 0.15, 0.22), V(0.26, 0.15, 0.22), V(0.24, 0.15, -0.26), V(-0.24, 0.15, -0.26)], [V(-0.09, -1.02, 0.08), V(0.09, -1.02, 0.08), V(0.08, -1.02, -0.08), V(-0.08, -1.02, -0.08)]]).make(), shin = new Folds().bar(V(0, 0, 0), V(0, -1.62, 0), 0.075, 0.058, 6).make();
    const legs = [-1, 1].map(s => { const h = joint(bird, s * 0.40, 2.72, -0.10); put(h, thigh, m.ivory); const k = joint(h, 0, -1.05, 0); put(k, kg, m.gold); put(k, shin, m.gold); const f = joint(k, 0, -1.62, 0); put(f, kg, m.gold, 0, 0.02, 0).scale.setScalar(0.72); put(f, foot, m.gold, 0, -0.20, 0); return { s, h, k, f }; });
    // wings: a folded arm, a gold pivot, and a great concertina that really opens
    m.fan = foilMaterial(paint,{vertexColors:true,side:DoubleSide,glowColor:[.75,.19,.045]});
    const wings = [-1, 1].map(s => {
      const arm = joint(hull, s * 0.58, 0.55, 0.15), hand = joint(arm, s * 1.12, 0.42, 0); put(arm, new Folds().loft([[V(0, 0.26, 0.10), V(0, -0.02, 0.22), V(0, -0.34, 0), V(0, 0, -0.18)], [V(s * 0.55, 0.42, 0.08), V(s * 0.55, 0.16, 0.24), V(s * 0.55, -0.14, 0), V(s * 0.55, 0.14, -0.14)], [V(s * 1.12, 0.58, 0.04), V(s * 1.12, 0.40, 0.17), V(s * 1.12, 0.22, 0), V(s * 1.12, 0.40, -0.10)]]).make(), m.red);
      const q = (w, z) => Array.from({ length: 14 }, (_, i) => V(cos(i * TAU / 14) * w, sin(i * TAU / 14) * w, z)); put(hand, new Folds().loft([q(0.34, 0.14), q(0.31, 0.24)], { flat: 1 }).loft([q(0.22, 0.24), q(0.10, 0.36)], { flat: 1 }).loft([q(0.30, -0.14), q(0.2, -0.24)], { flat: 1 }).make(), m.gold);
      const fill = pinion(hand,m.fan,s);
      return {s,arm,hand,fill};
    });
    // neck: folded collars along a living curve
    const pts = Array.from({ length: 6 }, () => new Vector3()), curve = new CatmullRomCurve3(pts), neck = new Folds(), dirv = new Vector3(), at = new Vector3(); let ng = null, nm = null; const NR = 16;
    const bendNeck = () => { neck.clear(); const rings = []; let ux = [1, 0, 0]; for (let i = 0; i <= NR; i++) { const u = i / NR; curve.getPoint(u, at); curve.getTangent(u, dirv); const d = [dirv.x, dirv.y, dirv.z]; ux = unit(sub(ux, d.map(q => q * dot(ux, d)))); const uy = cross(d, ux), r = mix(0.42, 0.215, u ** 0.6) * (1 + 0.03 * (i % 2)); rings.push(Array.from({ length: 6 }, (_, k) => { const a = (k + (i % 2) * 0.5) * TAU / 6; return add(add([at.x, at.y, at.z], ux, cos(a) * r), uy, sin(a) * r * 1.08); })); } neck.loft(rings); ng = neck.live(ng); if (!nm) { nm = put(hull, ng, m.ivory); nm.frustumCulled = false; } };
    // head
    const head = joint(hull), H = (z, y, w, h) => [V(0, y + h, z), V(w, y + h * 0.35, z - 0.04), V(w * 0.72, y - h * 0.75, z), V(0, y - h, z), V(-w * 0.72, y - h * 0.75, z), V(-w, y + h * 0.35, z - 0.04)]; head.scale.setScalar(1.38); c.head = head;
    put(head, new Folds().loft([H(-0.42, 0.10, 0.17, 0.20), H(-0.10, 0.08, 0.34, 0.36), H(0.24, 0.0, 0.31, 0.30), H(0.55, -0.08, 0.15, 0.17)]).make(), m.ivory);
    put(head, new Folds().spike([V(0, 0.13, 0.50), V(0.16, 0.0, 0.50), V(0.10, -0.10, 0.52), V(-0.10, -0.10, 0.52), V(-0.16, 0.0, 0.50)], V(0, -0.20, 1.95)).make(), m.gold); const jaw = joint(head, 0, -0.10, 0.50); put(jaw, new Folds().spike([V(0.12, 0.02, 0), V(0.09, -0.11, 0.02), V(-0.09, -0.11, 0.02), V(-0.12, 0.02, 0)], V(0, -0.12, 1.36)).make(), m.copper); const tip = joint(head, 0, -0.17, 1.72); c.beak = tip;
    const crown = joint(head, 0, 0.30, -0.02); put(crown, (() => { const f = new Folds(); [[0, 1.05, -0.30, 0.19], [-0.38, 0.88, -0.22, 0.17], [0.38, 0.88, -0.22, 0.17], [-0.64, 0.54, -0.32, 0.14], [0.64, 0.54, -0.32, 0.14]].forEach(([x, y, z, w]) => { const bx = x * 0.42, b = -abs(x) * 0.25; f.spike([V(bx - w, b, 0.14), V(bx, b + 0.05, 0.26), V(bx + w, b, 0.14), V(bx, b, -0.18)], V(x, y, z)); }); return f.face([V(0, 0.02, 0.44), V(0.15, 0.03, 0.18), V(0, 0.16, 0.16), V(-0.15, 0.03, 0.18)]).make(); })(), m.red);
    for (const s of [-1, 1]) { eye(head, em, s * 0.249, 0.073, 0.185, 0.184, s * 0.67); put(head, new Folds().face([V(s * 0.11, 0.09, 0.47), V(s * 0.38, 0.27, 0.16), V(s * 0.34, 0.33, 0.02), V(s * 0.10, 0.19, 0.36)]).make(), m.red); put(head, new Folds().face([V(s * 0.14, -0.05, 0.42), V(s * 0.375, -0.06, 0.17), V(s * 0.36, -0.13, 0.12), V(s * 0.15, -0.11, 0.40)]).make(), m.ivory); }
    // Five gold vein tips are part of the moving crown, not billboards.
    const filigree=new Folds();
    for (const [x,y,z] of [[0,1.05,-.30],[-.38,.88,-.22],[.38,.88,-.22],[-.64,.54,-.32],[.64,.54,-.32]]) {
      filigree.bar([x*.42,-abs(x)*.25+.05,.27],[x,y,z],.031,.012,4);
      filigree.spike([[x-.066,y-.052,z],[x,y-.052,z+.072],[x+.066,y-.052,z],[x,y-.052,z-.072]],[x,y+.115,z]);
    }
    put(crown,filigree.make(),m.gold);
    // Combine fixed parts at each joint once. The eye spheres and moving
    // foil remain independent. Preserve paper creases and flat normals.
    function combineSheets(parent, material) {
      const parts=parent.children.filter(c=>c.isMesh && c.material===material);
      if(parts.length<2) return;
      const merged=new Folds();
      for(const o of parts) {
        o.updateMatrix();
        const attrs=o.geometry.clone().applyMatrix4(o.matrix).attributes;
        merged.p.push(...attrs.position.array);
        merged.e.push(...attrs.edge.array);
        merged.n.push(...attrs.normal.array);
        parent.remove(o);
      }
      put(parent,merged.make(),material);
    }
    combineSheets(head,m.red);
    combineSheets(head,m.ivory);
    for (const {k,f} of legs) {
      combineSheets(k,m.gold);
      combineSheets(f,m.gold);
    }
    // Only silhouette parts need another submission to the sun map.
    // Eyes, jewels and overlapping accents cast inside the larger sheets.
    bird.traverse(o=>{
      if(o.isMesh && (o.parent===jewel || o.geometry.index || o.geometry.attributes.position.count<32))
        o.castShadow=false;
    });
    // the loose strip in her beak
    const NS = 9, foil = new Folds(); foil.flip = true; let fg = null, fm = null; const a = new Vector3(), end = new Vector3();
    const strip = (t, e, q, p) => {
      foil.clear();
      c.group.updateMatrixWorld(true);
      tip.getWorldPosition(a);
      c.body.worldToLocal(a);
      const pull = ease(e.pull || 0), to = e.to;
      if (q?.target) {
        // Carry the next ribbon ABOVE the matching brass post. It dips to
        // meet the player during the flight. A fresh strip peels off the bill
        // as soon as the previous one has been secured at its own post.
        const h=q.target, land=p.mode==='ride' && !p.latched ? ease(clamp(p.modeAge/.47)):0;
        const appear=ease(clamp((p.t-q.tiedAt)/.8));
        end.set(h.x,h.y + (1-land)*(1.43+.19*sin(t*2)), -h.s);
        c.body.worldToLocal(end);
        end.lerp(a,1-appear);
      } else if (to) end.set(to.x, to.y, to.z);
      else end.set(-3.6 - .5*sin(t*.7),.5,3.3 + .3*sin(t*.9));
      const E = [], L = 1 - pull;
      for (let i = 0; i <= NS; i++) { const u = i / NS, px = mix(a.x, end.x, u) + L * 0.35 * sin(u * 6 - t * 2.0) * u, py = mix(a.y, end.y, u) - L * sin(PI * u) + L * 0.22 * sin(u * 8 - t * 2.6) * u, pz = mix(a.z, end.z, u) + L * 0.3 * cos(u * 5 - t * 1.7) * u, w = 0.058 + 0.266 * min(1, u * 3.2) * (1 - 0.5 * u ** 4), k = (i % 2 ? 1 : -1), f = 0.26 * (1 - 0.6 * pull) * min(1, u * 4); E.push([V(px - w, py + k * f, pz + k * f * 1.2), V(px + w, py + k * f * 0.2 + 0.2 * w, pz - k * f)]); }
      for (let i = 0; i < NS; i++) { const p = E[i], q = E[i + 1]; if (i % 2) foil.face([p[0], p[1], q[1]]).face([p[0], q[1], q[0]]); else foil.face([p[0], p[1], q[0]]).face([p[1], q[1], q[0]]); } fg = foil.live(fg); if (!fm) { fm = put(c.body, fg, m.red); fm.frustumCulled = false; } };
    let warn=0, cast=0, joy=0, bank=0, lift=0, bob=0, gaze=0;
    c.pose = (t, e, dt = 1/60, p=null) => {
      const q=p?.boss ? p.pleat:null, stage=q?.stage, a=p?.atk;
      const ribbon=q ? p.t-q.tiedAt:9;
      const relief=ribbon<1.6 ? sin(PI*clamp(ribbon/1.6)) : 0;
      const stroke=a?clamp((a.t-a.lead+.15)/.64):0;
      const sweep=a?.kind==='wing', throw9=a?.kind==='darts', crease=a?.kind==='wave';
      const side=stage==='sweep' ? -1 : stage==='wing' ? 1:0;
      const tap=sin(stroke*PI);
      const lookAt=q?clamp((p.x+.2*p.vx)*.107,-.73,.73):0;
      gaze+=(lookAt-gaze)*(1-Math.exp(-dt*6.3));
      bank+=((side*(sweep?(.88*tap-.38*warn):.13)+.27*gaze+.25*relief)-bank)*(1-Math.exp(-dt*7.7));
      lift+=((relief*.39+(crease?.27*tap:0)+(p?.won?.63+.24*sin(t*6):0))-lift)*(1-Math.exp(-dt*5));
      bob+=(((throw9?.41:0)*tap + relief*.19)-bob)*(1-Math.exp(-dt*12));
      const k = 1 - Math.exp(-dt * 12); warn += ((e.warn || 0) - warn) * k; cast += ((e.cast || 0) - cast) * min(1, k * 2); joy += ((e.joy || 0) - joy) * k * 0.6; c.group.visible = true; lit(m, 0.35 * warn); for (const q in m) if (m[q].own?.uFlash) m[q].own.uFlash.value *= 0.88; const freed = e.freed || 0, strain = (1 - freed / 3) * (1 - joy), b = t * (1.5 + 1.2 * strain), breath = sin(b), step = joy * sin(t * 6);
      bird.rotation.set(.05*breath*strain-.1*warn+.24*cast + .18*bob,
        .46+.05*sin(t*.6)+.23*gaze+.22*bank, .03*sin(b*.7)+.05*step-.28*bank);
      bird.position.set(.04*strain*sin(t*8)+.26*bank, .05*breath+.18*abs(step)*joy + lift, .22*tap);
      jewel.rotation.z=.08*sin(2.3*t) - bank*.26;
      tassels.forEach((j,i)=>{
        j.rotation.x=.09*sin(t*4+i)+.23*warn-.73*cast-.32*relief;
        j.rotation.z=.16*sin(t*2.4+i*.56)+.51*bank+(i?1:-1)*(.16+.31*tap);
      });
      const flap=joy*.38*sin(t*5.8), wingbeat=(crease?.51:0)*tap;
      for(const {s,arm,hand,fill} of wings) {
        const f=sin(b-(s>0?0:.7)), drive=side===s ? 1:.25;
        const thrust=drive*tap*(sweep?1:.3), fold=throw9 ? .27*tap : 0;
        const open=clamp(mix(.78+.105*f,.98,warn)-.27*cast-.26*thrust+.11*joy+flap*.45-fold);
        fill(open,.48*f+1.1*cast-.81*warn+flap+.37*thrust,
          .12*f+.22*warn-.46*cast+flap*.43+(s<0?.11:-.12)+.28*relief);
        arm.rotation.set(.18*wingbeat,s*(.22-.29*warn+.65*cast+.49*thrust)-.46,
          s*(.15*f+.3*warn-.24*cast+flap+(s<0?.15:0)+.42*relief-.22*thrust));
        hand.rotation.set(-.055*f+.23*thrust,-s*(.09+.32*warn-.51*cast-.23*thrust),s*(.09*f+wingbeat));
      }
      const tug = strain * (0.6 + 0.4 * sin(t * 3.1)), dip = (e.nod || 0) + .35 * cast - .18 * warn - .62 * relief + bob, trn = (e.turn || 0)*.64 + .30*gaze; [[0, 0.42, 0.95], [-0.10, 1.12, 1.42 + 0.15 * cast], [-0.62, 2.20, 1.10 - 0.25 * warn], [-0.62, 3.35 - 0.1 * dip, 0.80 - 0.35 * warn + 0.4 * cast], [0.02 + trn * 0.2, 3.98 - 0.25 * dip, 1.16 - 0.35 * warn + 0.75 * cast], [0.50 + trn * 0.45, 3.52 - 0.62 * dip - 0.14 * tug, 1.66 - 0.35 * warn + 1.05 * cast - 0.08 * tug]].forEach((q, i) => pts[i].set(q[0], q[1] + 0.03 * sin(b - i), q[2])); bendNeck();
      head.position.copy(pts[5]); head.rotation.set(0.42 + 0.7 * dip + 0.06 * tug * sin(t * 7) - 0.3 * joy, trn * .83 - .77, bank * .32 + .10 * sin(t * 0.8) + 0.14 * strain * sin(t * 1.9)); jaw.rotation.x = 0.06 + 0.05 * strain + 0.30 * warn + 0.5 * cast + 0.4 * joy * max(0, sin(t * 9)); crown.rotation.x = -0.10 - 0.30 * warn + 0.05 * sin(b * 1.3) + 0.2 * cast; crown.scale.setScalar(1 + 0.12 * warn); const blinkTime=(t+.31)%3.74, blink=1-clamp(abs(blinkTime-.12)/.105);
      look(em,clamp(.39*gaze+.54*trn+.08*sin(t*1.7),-.63,.63),-.22-.12*strain+.35*relief);
      lid(em,max(blink,.16+.14*warn+.34*relief+.27*joy));
      for (const { j, s } of tk) j.rotation.set(0.24 - 0.10 * breath - 0.35 * warn - abs(s) * 0.02, s * (0.12 + 0.05 * breath + 0.05 * warn), 0);
      for (const { s, h, k: kn, f } of legs) { const up = s > 0 ? clamp(0.9 * warn * (1 - cast) + joy * max(0, step)) : joy * max(0, -step), brace = strain * 0.10 * s; h.rotation.set(0.38 - 1.05 * up + 0.12 * brace, 0, s * 0.04); kn.rotation.x = -0.55 + 1.75 * up; f.rotation.x = 0.17 - 0.35 * up; h.position.z = -0.10 + 0.35 * brace; }
      const loose = !e.loose && !p?.won && (!q || !!q.target);
      if (loose) strip(t,e,q,p);
      if (fm) fm.visible = loose;
      signals(p,t);
    };
    return c;
  }
  // Cranelet: Pleat's chick, a palm of ivory paper with a red cap and wings too quick for it.
  let brood = null;
  function cranelet() {
    brood ||= shell().m; const group = new Group(), body = joint(group), m = brood, c = { group, body, m, mat: m.red }, em = c.eye = (brood.eye ||= eyeMaterial(paint, [0.10, 0.28, 0.95]));
    put(body, once('crB', () => new Folds().loft([[V(0, 0.05, -0.20), V(0.02, 0.02, -0.20), V(0, -0.01, -0.20), V(-0.02, 0.02, -0.20)], [V(0, 0.10, -0.02), V(0.085, 0.01, -0.02), V(0, -0.075, 0), V(-0.085, 0.01, -0.02)], [V(0, 0.07, 0.12), V(0.05, 0.03, 0.12), V(0, -0.02, 0.12), V(-0.05, 0.03, 0.12)]]).make()), m.ivory);
    put(body, once('crT', () => { const f = new Folds(); for (const s of [-1, 0, 1]) f.spike([V(s * 0.03 - 0.02, 0.04, -0.17), V(s * 0.03 + 0.02, 0.04, -0.17), V(s * 0.03, 0, -0.17)], V(s * 0.09, 0.08, -0.36)); return f.make(); }), m.red);
    const neck = joint(body, 0, 0.05, 0.11); put(neck, once('crN', () => new Folds().loft([[V(-0.03, -0.02, 0), V(0.03, -0.02, 0), V(0, 0.03, -0.03)], [V(-0.026, 0.08, 0.06), V(0.026, 0.08, 0.06), V(0, 0.11, 0.02)], [V(-0.024, 0.17, 0.05), V(0.024, 0.17, 0.05), V(0, 0.19, 0)]]).make()), m.ivory);
    const head = joint(neck, 0, 0.21, 0.05); put(head, once('crH', () => new Folds().loft([[V(-0.045, 0, -0.05), V(0, 0.05, -0.05), V(0.045, 0, -0.05), V(0, -0.045, -0.05)], [V(-0.055, 0.01, 0.02), V(0, 0.065, 0.02), V(0.055, 0.01, 0.02), V(0, -0.045, 0.02)], [V(-0.016, 0, 0.08), V(0, 0.018, 0.08), V(0.016, 0, 0.08), V(0, -0.016, 0.08)]]).make()), m.ivory);
    put(head, once('crK', () => new Folds().spike([V(-0.016, 0, 0.075), V(0, 0.016, 0.075), V(0.016, 0, 0.075), V(0, -0.014, 0.075)], V(0, -0.02, 0.20)).make()), m.gold); put(head, once('crC', () => { const f = new Folds(); for (const s of [-1, 0, 1]) f.spike([V(s * 0.02 - 0.016, 0.04, 0.01), V(s * 0.02 + 0.016, 0.04, 0.01), V(s * 0.02, 0.04, -0.03)], V(s * 0.055, 0.125 - abs(s) * 0.025, -0.02)); return f.make(); }), m.red);
    for (const s of [-1, 1]) eye(head, em, s * 0.040, 0.018, 0.028, 0.021, s * 1.0);
    const W = [-1, 1].map(s => { const j = joint(body, s * 0.05, 0.06, 0), k = joint(j, s * 0.16, 0, 0); put(j, once('crW' + s, () => new Folds().face([V(0, 0, 0.08), V(s * 0.16, 0.02, 0.07), V(s * 0.16, 0, -0.06), V(0, 0, -0.09)]).make()), m.red); put(k, once('crV' + s, () => new Folds().face([V(0, 0.02, 0.07), V(s * 0.24, 0, -0.04), V(0, 0, -0.06)]).face([V(0, 0, -0.06), V(s * 0.24, 0, -0.04), V(s * 0.10, -0.01, -0.15)]).make()), m.red); return { s, j, k }; });
    c.pose = (t, e = {}) => { const fly = e.fly ?? 0, q = t * mix(7, 19, fly) + (e.seed || 0) * 2, f = sin(q), g = sin(q - 0.9); for (const w of W) { w.j.rotation.z = w.s * (0.25 + 0.65 * f); w.k.rotation.z = w.s * (0.1 + 0.55 * g); } body.position.y = 0.05 * -f * (0.4 + fly); body.rotation.x = -0.12 - 0.18 * fly; neck.rotation.x = 0.15 + 0.10 * sin(t * 2.3 + (e.seed || 0)); head.rotation.set(0.1 * sin(t * 1.7), 0.35 * sin(t * 1.1 + (e.seed || 0)) * (1 - fly), 0); };
    return c;
  }
  const made = f => () => { const c = f(); queueMicrotask(() => { S.host ||= c.group.parent; }); return c; };
  return { swift: made(swift), snip: made(snip), whirl: made(whirl), crumple: made(crumple), overleaf: made(overleaf), pleat, cranelet, stage };
}
