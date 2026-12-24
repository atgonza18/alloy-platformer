// Everything that shines or blows: silver drops, cores, mint seams, floor fans, winds, posts, and the coming of the gauntlets.
import { ConeGeometry, Sphere, Group, Mesh, InstancedMesh, Object3D, TorusGeometry, SphereGeometry, CylinderGeometry, LatheGeometry, PlaneGeometry, ExtrudeGeometry, Shape, Path, BufferGeometry, Float32BufferAttribute, ShaderMaterial, MeshStandardMaterial, MeshBasicMaterial, Color, Vector2, Vector3, Quaternion, Matrix4, DoubleSide, AdditiveBlending } from '../lib.js';
import { soft, foilMaterial, facet, TONES } from './paint.js';
import { gauntlets, creatures } from './creatures.js';
import { paperFlight } from './paperflight.js';
import * as TRAIL from './trail.js';
const STRAYS = TRAIL.strays || [];
import { drops, cores, decks, panels, winds, posts, gates, altar, court, END, place, panelPose, clamp, smooth } from './trail.js';
const { sin, cos, PI, max, min, abs, sqrt, exp } = Math, TAU = PI * 2;
const PLAIN = 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

// One pleated blade of a fan, folded along its middle, with a gold lip. Points up +y from the pivot.
function bladeGeo(r0, r1, half, deep, lip) {
  const a = [-sin(half) * r0, cos(half) * r0, 0], b = [sin(half) * r0, cos(half) * r0, 0], m0 = [0, r0, deep * 0.3], c = [sin(half) * r1, cos(half) * r1, 0], d = [-sin(half) * r1, cos(half) * r1, 0], m1 = [0, r1 * 1.07, deep], up = (p, k = lip) => [p[0] * (1 + k), p[1] * (1 + k), p[2]];
  return [facet([a, m0, m1, d, b, c], [[0, 1, 2], [0, 2, 3], [1, 4, 5], [1, 5, 2]]), facet([d, m1, up(m1), up(d), c, up(c)], [[0, 1, 2], [0, 2, 3], [1, 4, 5], [1, 5, 2]])];
}
export function makeFan(mats, n, r0, r1, deep, spread) {
  const g = new Group(), half = spread / n / 2 * 1.04;
  const [A, B] = bladeGeo(r0, r1, half, deep, 0.045);
  const groups = mats.length - 1, hinge = new Object3D();
  // Each pleat still pivots separately. Batch their two paper colors and
  // the gold lip instead of submitting two separate meshes per pleat.
  const parts = mats.map((m,i) => {
    const lip = i === groups;
    const mesh = new InstancedMesh(lip ? B : A, m, lip ? n : Math.ceil((n - i) / groups));
    mesh.castShadow = true;
    mesh.instanceMatrix.setUsage(35048);
    // Every hinge rotates about the origin. A single conservative radius is
    // valid for every pose, including the splayed tips and stacked folds.
    mesh.boundingSphere = new Sphere(new Vector3(), Math.hypot(r1 * 1.13, deep + n * 0.006));
    g.add(mesh);
    return mesh;
  });
  let last = -1, wave = -1;
  function open(k, flutter = 0) {
    if (k === last && flutter === wave) return;
    last = k; wave = flutter;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5, w = clamp(k * 1.25 - 0.25 * abs(u) * 2 * (1 - k));
      hinge.rotation.z = -u * spread * w + flutter * sin(i * 0.9) * w;
      hinge.position.z = (i - n / 2) * 0.012 * (1 - w);
      hinge.scale.x = 0.35 + 0.65 * w;
      hinge.updateMatrix();
      parts[i % groups].setMatrixAt((i / groups) | 0, hinge.matrix);
      parts[groups].setMatrixAt(i, hinge.matrix);
    }
    for (const m of parts) m.instanceMatrix.needsUpdate = true;
  }
  open(0);
  return { g, open };
}

export function makeRelics(scene, paint, fx, touch) {
  const o = new Object3D(), T = { value: 0 }, add = (p, g, m, x = 0, y = 0, z = 0) => { const q = new Mesh(g, m); q.position.set(x, y, z); p.add(q); return q; }, basic = (r, g, b, k = {}) => new MeshBasicMaterial({ color: new Color(r, g, b), side: DoubleSide, ...k }), light = (r, g, b) => basic(r, g, b, { transparent: true, depthWrite: false, blending: AdditiveBlending }), glowing = (frag, u = {}, k = {}) => new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uTime: T, ...u }, vertexShader: PLAIN, fragmentShader: frag, ...k });
  const foil = (tone, k = {}) => foilMaterial(paint, { ...TONES[tone], side: DoubleSide, ...k }), jade = foil('jade'), jade2 = foil('jade', { tone: [0.02, 0.24, 0.13] }), gold = foil('gold'), red = foil('red'), ivory = foil('ivory');
  const silver = new MeshStandardMaterial({ color: 0xeaf1ff, metalness: 1, roughness: 0.07, envMapIntensity: 1.7 }), steel = new MeshStandardMaterial({ color: 0xc8d2e6, metalness: 1, roughness: 0.18, envMapIntensity: 1.6 });
  // --- Drops and cores
  const profile = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI; profile.push(new Vector2((0.83 + 0.21 * cos(a)) * sin(a), -cos(a) + 0.57 * (i / 18) ** 5)); }
  const dropM = new InstancedMesh(new LatheGeometry(profile, 20), silver, drops.length); dropM.frustumCulled = false; dropM.castShadow = true; scene.add(dropM);
  const nut = (() => { const s = new Shape(), h = new Path(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](sin(i * PI / 3) * 0.5, cos(i * PI / 3) * 0.5); s.closePath(); for (let i = 0; i <= 24; i++) h[i ? 'lineTo' : 'moveTo'](cos(-i * PI / 12) * 0.25, sin(-i * PI / 12) * 0.25); s.holes.push(h); return new ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.05, bevelSegments: 3 }).translate(0, 0, -0.1); })();
  const nuts = cores.map(c => { const g = new Group(); g.position.set(c.x, c.y, -c.s); add(g, nut, steel); add(g, new SphereGeometry(0.215, 18, 12), basic(2.6, 0.75, 0.06)); g.userData.ring = add(g, new TorusGeometry(0.78, 0.028, 6, 44), gold); scene.add(g); return g; });
  // --- Shape emblems: a gold ring with the form that gets him past
  const discG = new CylinderGeometry(0.62, 0.62, 0.06, 36).rotateX(PI / 2), rimG = new TorusGeometry(0.62, 0.05, 8, 44), discM = new MeshStandardMaterial({ color: 0x1c2452, metalness: 0.6, roughness: 0.35 });
  const coil = (() => { const g = new BufferGeometry(), P = [], N = [], I = [], n = 90, m = 8; for (let i = 0; i <= n; i++) { const a = i / n * TAU * 2.6, c = [cos(a) * 0.24, -0.3 + 0.6 * i / n, sin(a) * 0.24]; for (let j = 0; j < m; j++) { const b = j / m * TAU, r = cos(b) * 0.075, h = sin(b) * 0.075; P.push(c[0] + cos(a) * r, c[1] + h, c[2] + sin(a) * r); N.push(cos(a) * cos(b), sin(b), sin(a) * cos(b)); if (i < n) { const u = i * m + j, v = i * m + (j + 1) % m; I.push(u, u + m, v, v, u + m, v + m); } } } g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setIndex(I); return g; })();
  const puddleG = new SphereGeometry(0.4, 28, 16).scale(1, 0.26, 0.6), ballG = new SphereGeometry(0.31, 28, 20);
  const signs = (gates || []).map(q => { const g = new Group(), kind = q.kind; add(g, discG, discM); add(g, rimG, gold); const f = add(g, kind === 'slot' ? puddleG : kind === 'ledge' ? coil : ballG, silver, 0, 0, 0.14); if (kind === 'crate') { const band = add(g, new TorusGeometry(0.315, 0.02, 6, 36), basic(2.4, 0.9, 0.1), 0, 0, 0.14); band.rotation.y = 0.5; } if (kind === 'ledge') f.position.z = 0.3; scene.add(g); return { q, g, f, gone: 0 }; });
  // --- Mint seams along every hinge
  const seamFrag = 'uniform float uTime, uA; varying vec2 q; void main(){ float y = abs(q.y * 2. - 1.), e = smoothstep(0., .06, min(q.x, 1. - q.x)); float core = smoothstep(.16, .05, y), run = .5 + .5 * sin(q.x * 14. - uTime * 6.); float v = (core * (.9 + .8 * run) + exp(-y * y * 9.) * .55 + pow(1. - y, 3.) * .25) * e; gl_FragColor = vec4(mix(vec3(.08, 1.3, .85), vec3(1.2, 2.4, 2.0), core * run) * v * uA, 1.); }';
  const seams = panels.map(d => { const m = add(scene, new PlaneGeometry(d.w * 1.02, 0.95).rotateX(-PI / 2), glowing(seamFrag, { uA: { value: 0.3 } }), d.x, d.y + 0.05, -d.s + 0.02); m.renderOrder = 3; return m; });
  // --- Floor fans that throw him, and red bellows that bounce him
  const ringFrag = 'uniform float uTime, uA; uniform vec3 uC; varying vec2 q; void main(){ vec2 p = q * 2. - 1.; float r = length(p), a = atan(p.y, p.x), w = fwidth(r) * 1.4; float l = smoothstep(w + .018, .012, abs(r - .93)) + .5 * smoothstep(w + .008, .005, abs(r - .80)); l += smoothstep(.035, .0, abs(r - .865)) * step(.5, fract(a * 16. / 6.2832 + uTime * .12)) * .5; float wave = smoothstep(.10, .0, abs(r - fract(uTime * .7))) * (1. - r); gl_FragColor = vec4(uC * (l + wave) * uA * (1. - smoothstep(.97, 1., r)), 1.); }';
  const ringMat = (c, a = 1) => glowing(ringFrag, { uC: { value: new Color(...c) }, uA: { value: a } }), flat = new PlaneGeometry(2, 2).rotateX(-PI / 2);
  const pads = decks.filter(d => d.kind === 'fan' || d.kind === 'trampoline').map(d => { const g = new Group(); scene.add(g); const fan = d.kind === 'fan', R = min(d.w, d.d) * 0.36, f = fan ? makeFan([jade, jade2, gold], 14, R * 0.2, R, R * 0.10, TAU) : makeFan([red, ivory, gold], 16, R * 0.16, R, R * 0.12, TAU), lay = new Group(); lay.rotation.x = -PI / 2; lay.add(f.g); g.add(lay); f.open(1); add(g, new CylinderGeometry(R * 0.2, R * 0.26, 0.16, 20), gold, 0, 0.09, 0); const ring = add(g, flat, ringMat(fan ? [0.12, 1.5, 1.0] : [1.7, 0.75, 0.15], 0.8), 0, 0.03, 0); ring.scale.setScalar(R * 1.32); ring.renderOrder = 2; return { d, g, f, lay, ring, fan, pop: 9 }; });
  // --- Updrafts: pale ribbons of air winding up
  const airs = winds.map(w => { const h = w.y1 - w.y0, m = add(scene, new CylinderGeometry(w.r, w.r * 0.8, h, 40, 1, true), glowing('uniform float uTime; varying vec2 q; void main(){ float k = 0.; for (int i = 0; i < 3; i++) { float f = float(i), a = q.x * (2. + f) + q.y * (1.3 + .5 * f) - uTime * (.55 + .2 * f); float s = fract(a + f * .37); k += smoothstep(.10, .0, abs(s - .5)) * (.6 - .12 * f); } float e = smoothstep(0., .12, q.y) * smoothstep(1., .65, q.y); gl_FragColor = vec4(vec3(.42, .75, .80) * k * e * .55, 1.); }'), w.x, w.y0 + h / 2, -w.s); m.renderOrder = 5; const r = add(scene, flat, ringMat([0.35, 0.9, 1.1], 0.6), w.x, w.y0 + 0.04, -w.s); r.scale.setScalar(w.r); return { w, m, r }; });
  // --- Pleat's three brass posts, their rings and the ribbon each one holds
  const cy = court.y, profileP = [[0.52, 0], [0.52, 0.12], [0.36, 0.26], [0.24, 0.5], [0.2, 2.2], [0.34, 2.3], [0.36, 2.46], [0.22, 2.6], [0.2, 2.8], [0.36, 2.95], [0.3, 3.2], [0, 3.42]].map(a => new Vector2(...a)), postG = new LatheGeometry(profileP, 14), brass = new MeshStandardMaterial({ color: 0xd9952c, metalness: 1, roughness: 0.24, envMapIntensity: 1.4 });
  const pins = posts.map(q => { const g = new Group(); g.position.set(q.x, cy, -q.s); scene.add(g); const b = add(g, postG, brass, 0, 0, -3.36); b.castShadow = true; const lay = new Group(); lay.rotation.x = -PI / 2; lay.position.y = 0.05; const f = makeFan([jade, jade2, gold], 14, 0.24, 1.18, 0.12, TAU); lay.add(f.g); f.open(1); g.add(lay); const ring = add(g, flat, ringMat([0.12, 1.5, 1.0]), 0, 0.05, 0), inner = add(g, flat, ringMat([2.0, 0.95, 0.12]), 0, 0.06, 0); ring.scale.setScalar(1.75); return { q, g, f, ring, inner, tie: 0 }; });
  const RN = 26, ribbons = posts.map(() => { const g = new BufferGeometry(), ix = []; g.setAttribute('position', new Float32BufferAttribute(new Float32Array(RN * 6), 3)); g.setAttribute('normal', new Float32BufferAttribute(new Float32Array(RN * 6), 3)); for (let i = 1; i < RN; i++) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); g.setIndex(ix); const m = add(scene, g, new MeshStandardMaterial({ color: 0xc01a1c, metalness: 0.5, roughness: 0.36, side: DoubleSide, flatShading: true, envMapIntensity: 1.2 })); m.frustumCulled = false; m.visible = false; m.castShadow = true; return m; });
  // --- Gust, its warning, and his windbreak
  const warn = add(scene, new PlaneGeometry(1, 1).rotateX(-PI / 2), glowing('uniform float uTime, uA; varying vec2 q; void main(){ float x = abs(q.x * 2. - 1.), b = smoothstep(.35, .6, fract(q.y * 7. + uTime * 1.6 + x * .5)); gl_FragColor = vec4(vec3(1.7, .72, .10) * (.18 + .5 * b) * smoothstep(1., .6, x) * smoothstep(0., .1, min(q.y, 1. - q.y)) * uA, 1.); }', { uA: { value: 0 } })); warn.renderOrder = 2; warn.visible = false;
  const GN = touch ? 70 : 110, gust = new InstancedMesh(new PlaneGeometry(0.07, 1).rotateX(-PI / 2), light(0.9, 1.25, 1.4), GN), gseed = Array.from({ length: GN }, (_, i) => [sin(i * 127.1) * 0.5 + 0.5, abs(sin(i * 311.7)), abs(sin(i * 74.7)), abs(sin(i * 19.3))]); gust.frustumCulled = false; gust.visible = false; scene.add(gust);
  const breakG = new Group(), breakF = makeFan([jade, jade2, gold], 15, 0.35, 1.75, 0.16, PI * 1.12); breakF.g.rotation.y = PI; breakG.add(breakF.g); scene.add(breakG); breakG.visible = false; const breakGlow = add(breakG, new PlaneGeometry(5, 5), glowing('uniform float uA; varying vec2 q; void main(){ vec2 p = q * 2. - 1.; float r = length(p); gl_FragColor = vec4(vec3(.12, 1.2, .85) * (smoothstep(.10, .0, abs(r - .74)) * .9 + exp(-r * r * 5.) * .35) * step(-.12, p.y) * uA, 1.); }', { uA: { value: 0 } }), 0, 0, -0.1);
  // --- Torn sheets: crates and foes burst into these
  const PN = touch ? 42 : 66, tornG = facet([[-0.3, -0.2, 0], [0.28, -0.24, 0.05], [0.32, 0.22, -0.04], [-0.26, 0.26, 0.06]], [[0, 1, 2], [0, 2, 3]]), torn = [red, ivory, jade].map(m => { const q = new InstancedMesh(tornG, m, PN / 3 | 0); q.frustumCulled = false; q.castShadow = true; q.visible = false; scene.add(q); return q; }), bits = Array.from({ length: (PN / 3 | 0) * 3 }, () => ({ life: 0 })); let nextBit = 0;
  const tear = (x, y, z, n, sp, size, w = 1, h = 1) => { for (let i = 0; i < n; i++) { const b = bits[nextBit++ % bits.length], a = Math.random() * TAU; Object.assign(b, { life: 1.02, x: x + (Math.random() - 0.5) * w, y: y + Math.random() * h, z: z + (Math.random() - 0.5) * 0.8, vx: cos(a) * sp * Math.random(), vy: sp * (0.4 + 0.7 * Math.random()), vz: -sp * (0.2 + Math.random()), r: Math.random() * 6, w: (Math.random() - 0.5) * 16, k: size * (0.5 + Math.random()) }); } };

  // --- The gauntlets themselves
  const flight = paperFlight(scene, paint, fx, touch, tear, ringMat, flat);
  const make = gauntlets(paint), cuffs = [0, 1].map(i => { const c = make.make(); scene.add(c.group); return { ...c, i, sd: i ? 1 : -1, open: 0, pos: new Vector3(), q: new Quaternion() }; });
  const wings = [-1, 1].map(sd => { const w = makeFan([jade, jade2, gold], 13, 0.55, 3.7, 0.42, PI * 0.86), g = new Group(); w.g.rotation.y = PI; g.add(w.g); g.visible = false; scene.add(g); return { ...w, holder: g, sd }; });
  const shard = facet([[-0.16, 0, 0], [0.16, 0, 0], [0, 0.62, 0], [0, 0.1, 0.09]], [[0, 3, 2], [3, 1, 2], [0, 1, 3]]), SN = touch ? 90 : 150, storm = [jade, gold, red].map(m => { const q = new InstancedMesh(shard, m, SN / 3); q.frustumCulled = false; q.visible = false; scene.add(q); return q; }), sseed = Array.from({ length: SN }, (_, i) => ({ a: i * 2.399, r: 3.2 + 5.5 * ((i * 0.618) % 1), h: ((i * 0.377) % 1), d: ((i * 0.731) % 1), k: 0.55 + 0.9 * ((i * 0.271) % 1) ** 2, w: 3 + 5 * ((i * 0.519) % 1) }));
  const rays = add(scene, new PlaneGeometry(2, 2), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uA: { value: 0 }, uTime: T }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * 11.; p.z -= 2.6; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uA, uTime; varying vec2 q; void main(){ float r = length(q), a = atan(q.y, q.x); float k = pow(.5 + .5 * sin(a * 8. + uTime * .5), 4.) + .6 * pow(.5 + .5 * sin(a * 13. - uTime * .8 + 2.), 6.) + .35 * pow(.5 + .5 * sin(a * 27. + uTime * .4), 9.); float v = (k * smoothstep(1., .08, r) * .42 + exp(-r * r * 22.) * .55) * uA; gl_FragColor = vec4(mix(vec3(1.1, .50, .10), vec3(1.5, 1.15, .6), exp(-r * 5.)) * v, v); }' })); rays.frustumCulled = false; rays.renderOrder = 6; rays.visible = false;
  // Sheets of dusk hung behind him: they darken the day without touching him.
  const veils = Array.from({ length: 7 }, () => { const m = add(scene, new PlaneGeometry(2, 2), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 }, uZ: { value: 6 } }, vertexShader: 'uniform float uZ; void main(){ gl_Position = projectionMatrix * vec4(position.xy * uZ * 3., -uZ, 1.); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(.012, .022, .10, uA); }' })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; return m; });
  // The crease that runs out from his fists
  const crease = add(scene, new PlaneGeometry(1.5, 1).rotateX(-PI / 2).translate(0, 0, -0.5), glowing('uniform float uTime, uK, uA; varying vec2 q; void main(){ float x = abs(q.x * 2. - 1.), w = .10 + .05 * sin(q.y * 40.); float head = smoothstep(uK + .01, uK - .02, q.y), tip = exp(-pow((q.y - uK) * 16., 2.)); float v = (smoothstep(w, w * .3, x) * 1.6 + exp(-x * x * 14.) * .6) * head * uA + tip * exp(-x * x * 5.) * 2.6 * uA; gl_FragColor = vec4(mix(vec3(.10, 1.5, 1.0), vec3(1.6, 2.6, 2.2), smoothstep(.12, .0, x)) * v, 1.); }', { uK: { value: 0 }, uA: { value: 0 } })); crease.renderOrder = 4; crease.visible = false;
  const shut = panels.filter(d => d.s > altar.s).sort((a, b) => a.s - b.s)[0];
  const spark = add(scene, new SphereGeometry(1, 48, 32), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); v = -p.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uA; varying vec3 n, v; void main(){ float f = 1. - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(mix(vec3(.05, .7, .5), vec3(1.3, 1.6, 1.0), f) * pow(f, 4.) * uA, 1.); }' })); spark.visible = false;
  const seat = add(scene, flat, ringMat([0.12, 1.5, 1.0]), altar.x, altar.y + 0.05, -altar.s); seat.scale.setScalar(2.2);
  const trace = add(scene, new TorusGeometry(0.44, 0.022, 6, 40).rotateX(PI / 2), light(0.9, 1.1, 0.9)), shade = add(scene, flat, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 1 } }, vertexShader: PLAIN, fragmentShader: 'uniform float uA; varying vec2 q; void main(){ float r = length(q * 2. - 1.); gl_FragColor = vec4(.05, .015, .05, pow(max(0., 1. - r), 1.3) * uA); }' })); shade.renderOrder = 1;
  const MINT = new Color(0.4, 2.6, 1.9), GOLD = new Color(3, 1.7, 0.4), WHITE = new Color(1.1, 0.75, 0.3);

  const lane = add(scene, new PlaneGeometry(14.6, 8.6).rotateX(-PI / 2), glowing('uniform float uA, uTime; uniform vec3 uC; varying vec2 q; void main(){ float s = smoothstep(.35, .5, abs(fract(q.y * 7. + uTime * 2.) - .5) * 1.2), e = smoothstep(0., .05, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); gl_FragColor = vec4(uC * .55, (.16 + .5 * s) * e * uA); }', { uA: { value: 0 }, uC: { value: new Color() } }, { blending: 1 })); lane.visible = false;
  const sweep = new Group(), fans = [0, 1].map(() => { const f = makeFan([red, foil('red', { tone: [0.55, 0.05, 0.03] }), gold], 13, 0.30, 7.75, 0.34, PI / 2); sweep.add(f.g); return f; }); sweep.visible = false; scene.add(sweep);
  const ridge = (() => { const g = new Group(), n = 14; for (let i = 0; i < n; i++) { const m = add(g, soft(new ConeGeometry(0.78, 1.5, 4, 1).rotateY(PI / 4)), i % 2 ? jade : gold, (i - (n - 1) / 2) * 1.03, 0.6, 0); m.scale.z = 0.7; } add(g, new PlaneGeometry(14.6, 1.6).rotateX(-PI / 2), light(0.15, 1.5, 0.95), 0, 0.05, 0); g.visible = false; scene.add(g); return g; })();
  const darts = Array.from({ length: 8 }, () => { const g = new Group(); add(g, soft(new ConeGeometry(0.34, 1.5, 4).rotateX(PI)), red); add(g, soft(new ConeGeometry(0.5, 0.8, 4)), gold, 0, 1.1, 0); g.visible = false; scene.add(g); const r = add(scene, new PlaneGeometry(2, 2).rotateX(-PI / 2), glowing('uniform float uA; varying vec2 q; void main(){ float r = length(q * 2. - 1.); gl_FragColor = vec4(vec3(1.5, .10, .04), min(1., (smoothstep(.10, .03, abs(r - .88)) + .38 * step(r, .88)) * uA)); }', { uA: { value: 0 } }, { blending: 1 })); r.visible = false; return { g, r }; });
  // --- Cranelets: each waits in its own hiding place, then keeps up behind him for the rest of the way
  const chicks = STRAYS.length ? (() => { const mk = creatures(paint).cranelet; return STRAYS.map((q, i) => { const c = mk(); c.group.scale.setScalar(1.15); scene.add(c.group); const nest = new Mesh(new TorusGeometry(0.42, 0.022, 6, 36).rotateX(PI / 2), new MeshBasicMaterial({ color: new Color(2.4, 1.5, 0.35), transparent: true, blending: AdditiveBlending, depthWrite: false })); scene.add(nest); return { q, c, nest, seed: i * 1.7, pos: new Vector3(q.x, q.y, -q.s), yaw: 0, got: 0 }; }); })() : [], wake = [], tmp = new Vector3(), order = []; let reunion = 0;
  function flock(p, dt, pos) {
    const t = p.t, has = q => p.saved?.has?.(q) || [...(p.saved || [])].some(z => z === q || z === q.i || z?.i === q.i && z?.i !== undefined), head = wake[0]; if (!head || head.distanceToSquared(pos) > 0.05) { if (head && head.distanceToSquared(pos) > 60) { const jump = pos.clone().sub(head); for (const v of wake) v.add(jump); } wake.unshift(pos.clone()); if (wake.length > 90) wake.pop(); }
    if (reunion > 0) reunion += dt; for (const c of chicks) { const s = has(c.q); if (s && !order.includes(c)) order.push(c); if (!s && order.includes(c)) order.splice(order.indexOf(c), 1); }
    for (const c of chicks) { const n = order.indexOf(c), old = tmp.copy(c.pos).clone(); if (n < 0) { c.pos.set(c.q.x, c.q.y + 0.12 * sin(t * 1.8 + c.seed), -c.q.s); c.yaw = 0.7 * sin(t * 0.5 + c.seed) + Math.atan2(pos.x - c.pos.x, pos.z - c.pos.z) * 0.6; c.c.group.visible = c.pos.distanceToSquared(pos) < 3000; c.nest.visible = c.c.group.visible; c.nest.position.set(c.q.x, c.q.y - 0.32, -c.q.s); c.nest.scale.setScalar(1 + 0.12 * sin(t * 3)); if (c.c.group.visible) { c.c.pose(t, { fly: 0.15, seed: c.seed }); if (Math.random() < dt * 5) fx.emit(c.q.x + (Math.random() - 0.5) * 0.8, c.q.y, -c.q.s + (Math.random() - 0.5) * 0.8, 0, 0.7, 0, 0.9, 0.10, 2.4, 1.6, 0.4, { drag: 0.6 }); } }
      else { c.nest.visible = false; c.c.group.visible = true; const w = wake[min(wake.length - 1, 5 + n * 4)] || pos; if (p.won) { const a = t * 1.3 + n / order.length * TAU, r = 1.9 + (reunion > 0 ? 1.6 * min(1, reunion) : 0); tmp.set(pos.x + cos(a) * r, pos.y + 1.7 + 0.5 * sin(t * 2 + n) + (reunion > 0 ? min(2.5, reunion) : 0), pos.z + sin(a) * r); } else tmp.set(w.x + 0.42 * sin(t * 2.1 + c.seed * 2), w.y + 1.15 + 0.10 * n % 0.4 + 0.16 * sin(t * 3 + c.seed), w.z + 0.42 * cos(t * 1.7 + c.seed)); if (c.pos.distanceToSquared(tmp) > 1600) c.pos.copy(tmp); c.pos.lerp(tmp, 1 - exp(-dt * 6)); const dx = c.pos.x - old.x, dz = c.pos.z - old.z; if (dx * dx + dz * dz > 1e-5) { const y = Math.atan2(dx, dz), e = Math.atan2(sin(y - c.yaw), cos(y - c.yaw)); c.yaw += e * min(1, dt * 9); } c.c.pose(t, { fly: 1, seed: c.seed }); }
      c.c.group.position.copy(c.pos); c.c.group.rotation.y = c.yaw; }
  }
  function effect(name, p, d) {
    flight.effect(name, p, d);
    if (name === 'stray' && d) { fx.burst(d.x, d.y, -d.s, touch ? 30 : 54, 5, 1.1, 0.24, 3.2, 2.0, 0.6, { drag: 2, up: 1.5 }); fx.ring(d.x, d.y, -d.s, GOLD, 3, 0.7); tear(d.x, d.y - 0.3, -d.s, 6, 4, 0.5); }
    if (name === 'popup' && d) { const px = d.cx ?? d.x, pz = -(d.cs ?? d.s); fx.burst(d.x, d.y + 0.2, -d.s, touch ? 24 : 44, 5, 0.9, 0.22, 0.4, 2.6, 1.8, { drag: 2, up: 2 }); fx.ring(d.x, d.y + 0.15, -d.s, MINT, 4.5, 0.7); tear(px, d.y + 0.3, pz, touch ? 6 : 10, 5, 0.48, 5, 1); }
    if (name === 'anvil' && d) { fx.burst(d.x, d.y + 1.1, -d.s, touch ? 14 : 26, 5, 0.6, 0.2, 3.2, 1.9, 0.7, { drag: 2, up: 2.4 }); fx.ring(d.x, d.y + 1.1, -d.s, MINT, 2.6, 0.5); }
    if (name === 'light') { const m = (TRAIL.marks || []).find(q => q.light === d); if (m) { for (let i = 0; i < 6; i++) fx.burst(m.x, m.y + 1 + i * 3.4, -m.s, touch ? 12 : 26, 6, 1.6, 0.28, 3.4, 1.7, 0.4, { drag: 1.4, up: 2 }); fx.ring(m.x, m.y + 0.3, -m.s, GOLD, 9, 1.1); fx.ring(m.x, m.y + 3.6, -m.s, GOLD, 5, 0.8); tear(m.x, m.y + 1, -m.s, touch ? 12 : 24, 7, 1.2, 3, 2); } }
    if (name === 'unlock' && TRAIL.lock) { const q = TRAIL.lock; for (const e of [-1, 0, 1]) fx.burst(q.x + e * q.w * 0.24, q.y + (q.h || 7) * 0.58, -q.s + 0.6, touch ? 16 : 36, 6, 1.3, 0.28, 3.4, 1.7, 0.4, { drag: 1.6, up: 1 }); fx.ring(q.x, q.y + 3.5, -q.s, GOLD, 9, 1.1); }
    if (name === 'poured') { fx.burst(p.x, p.y + 0.6, -p.s, touch ? 16 : 32, 4.5, 0.7, 0.2, 1.5, 1.9, 2.8, { drag: 2.4, up: 2 }); fx.ring(p.x, p.y + 0.1, -p.s, MINT, 3, 0.5); }
    if (name === 'reunion') { reunion = 0.001; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fx.burst(p.x + cos(a) * 3, p.y + 2.4, -p.s + sin(a) * 3, touch ? 10 : 20, 5, 1.4, 0.26, i % 2 ? 3.2 : 0.6, 1.9, i % 2 ? 0.4 : 1.7, { drag: 1.6, up: 2 }); } fx.ring(p.x, p.y + 2, -p.s, GOLD, 9, 1.2); }
    if (name === 'coil' || name === 'coilout') { fx.burst(p.x, p.y + 0.6, -p.s, touch ? 14 : 26, 5, 0.7, 0.2, 3, 1.3, 0.3, { drag: 2 }); fx.ring(p.x, p.y + 0.6, -p.s, GOLD, 2.4, 0.4); }
    if (name === 'dart') { fx.burst(d.x, court.y + 0.4, -d.s, touch ? 14 : 24, 5, 0.6, 0.2, 3, 0.9, 0.3, { drag: 2, up: 2 }); fx.ring(d.x, court.y + 0.1, -d.s, new Color(2.6, 0.8, 0.2), 1.8, 0.35); }
    const { x, y, s } = p, z = -s, n = touch ? 0.6 : 1;
    switch (name) {
      case 'drop': fx.burst(d[0], d[2], -d[1], 10 * n | 0, 2.7, 0.56, 0.2, 1.4, 1.9, 2.6, { drag: 3, up: 1 }); break;
      case 'core': fx.burst(d.x, d.y, -d.s, 40 * n | 0, 4.5, 1, 0.26, 3.2, 1.4, 0.2, { drag: 2 }); fx.ring(d.x, d.y, -d.s, GOLD, 2.4, 0.6); break;
      case 'crease': fx.burst(x, y + 0.6, z - 0.4, 12 * n | 0, 3.4, 0.5, 0.18, 0.4, 2.4, 1.7, { drag: 2.6 }); break;
      case 'panel': if (d) { fx.burst(d.x, d.y + 0.1, -d.s, 26 * n | 0, 4, 0.8, 0.2, 0.4, 2.5, 1.8, { drag: 2.4, up: 1.5 }); fx.ring(d.x, d.y + 0.1, -d.s, MINT, 3, 0.5); } break;
      case 'burst': { const w = d?.w || 3, gx = d?.x ?? x, gy = d?.y ?? y, gs = -(d?.s ?? s); tear(gx, gy + 0.3, gs, touch ? 13 : 22, 6.1, 0.57, w, d?.h || 2); fx.burst(gx, gy + 1, gs, 24 * n | 0, 6, 0.58, 0.18, 3, 1.8, 0.8, { drag: 2, up: 2 }); fx.ring(gx, gy + 1, gs, GOLD, 4, 0.5); break; }
      case 'float': fx.burst(x, y + 0.3, z, 16 * n | 0, 3, 0.7, 0.2, 1.3, 1.7, 2, { drag: 2 }); break;
      case 'launch': case 'bounce': { const q = pads.find(q => q.d === d) || pads.find(q => abs(q.d.s - s) < 4); if (q) q.pop = 0; const L = name === 'launch'; fx.burst(x, y + 0.1, z, 30 * n | 0, 5, 0.8, 0.24, L ? 0.5 : 2.6, L ? 2.5 : 1.2, L ? 1.8 : 0.3, { drag: 2, up: 3 }); fx.ring(x, y + 0.1, z, L ? MINT : GOLD, 3.2, 0.5); break; }
      case 'beat': if (d?.d) { const fy = d.d.y + (d.u || 0) + 0.5; tear(d.x, fy - 0.3, -d.s, 6, 4.5, 0.42); fx.burst(d.x, fy, -d.s, 30 * n | 0, 6, 0.9, 0.3, 3, 0.7, 0.3, { drag: 2, up: 2 }); fx.ring(d.x, fy, -d.s, GOLD, 2.2, 0.4); } break;
      case 'parry': case 'clang': case 'dizzy': if (d?.d) fx.burst(d.x, d.d.y + 0.6, -d.s, 20 * n | 0, 6.5, 0.4, 0.13, 3.4, 2.4, 1, { drag: 1.5 }); if (name === 'parry') fx.ring(x, y + 0.8, z, MINT, 2.6, 0.35); break;
      case 'block': fx.burst(x, y + 0.9, z - 1.2, 50 * n | 0, 7, 0.8, 0.24, 0.6, 2.6, 1.9, { drag: 2 }); fx.ring(x, y + 0.9, z - 0.8, MINT, 4, 0.5); break;
      case 'catch': { const q = posts[(d || 1) - 1]; if (q) { fx.burst(q.x, cy + 2.8, -q.s - 3.3, 56 * n | 0, 6, 1.2, 0.28, 3.6, 1.9, 0.4, { drag: 2, up: 2 }); fx.ring(q.x, cy + 2.8, -q.s - 3.3, GOLD, 4, 0.7); } break; }
      case 'hurt': case 'hit': case 'lost': fx.burst(x, y + 0.6, z, 26 * n | 0, 5, 0.7, 0.24, 2.6, 1.0, 0.6, { drag: 2 }); break;
      case 'bloom': fx.burst(x, y + 0.7, z + 0.8, 70 * n | 0, 9, 1.1, 0.22, 2.8, 1.8, 0.5, { drag: 2.2 }); break;
      case 'clasp': cuffs.forEach(c => { fx.burst(c.pos.x, c.pos.y, c.pos.z, 26 * n | 0, 4.5, 0.6, 0.15, 3.2, 2.2, 0.7, { drag: 2.4 }); fx.ring(c.pos.x, c.pos.y, c.pos.z, GOLD, 1.3, 0.35); }); break;
      case 'born': fx.burst(x, y + 0.6, z, 90 * n | 0, 11, 1.1, 0.26, 0.6, 2.6, 1.8, { drag: 2.6 }); break;
      case 'slam': if (p.mode === 'gift') { fx.ring(x, altar.y + 0.1, z, WHITE, 8, 0.7); fx.ring(x, altar.y + 0.12, z, MINT, 5, 0.9); fx.burst(x, altar.y + 0.2, z, 80 * n | 0, 9, 1, 0.3, 2.6, 1.8, 0.8, { drag: 2.2, flat: true }); } break;
    }
  }
  const hand = new Vector3(), elb = new Vector3(), dir = new Vector3(), out = new Vector3(), third = new Vector3(), M = new Matrix4(), home = new Vector3(), hq = new Quaternion(), wait = new Vector3();
  function frame(p, dt, pos, hero, cam, beak) { // pos: his feet in the world
    const t = p.t; T.value = t; flight.frame(p, dt, pos, cam); if (chicks.length) flock(p, dt, pos); const gift = p.mode === 'gift', g = p.modeAge;
    drops.forEach((d, i) => { const c = place(d), on = !p.caught.has(d) && abs(c[1] - p.s) < 60 && (d.pop === undefined || (p.pops?.[d.pop] ?? 0) > 0.85); o.position.set(c[0], c[2] + 0.1 * sin(3 * t + i), -c[1]); o.rotation.set(0, t * 1.4 + i, 0); o.scale.setScalar(on ? 0.27 * (cam ? smooth((cam.position.distanceTo(o.position) - 2.2) / 2.4) : 1) : 0); o.updateMatrix(); dropM.setMatrixAt(i, o.matrix); }); dropM.instanceMatrix.needsUpdate = true;
    nuts.forEach((n, i) => { n.visible = !p.found.has(cores[i]) && abs(cores[i].s - p.s) < 70; n.rotation.y = t * 1.5; n.position.y = cores[i].y + 0.1 * sin(t * 1.7 + i); n.userData.ring.rotation.set(t * 0.9, t * 0.6, 0); });
    signs.forEach((q, i) => { const a = q.q; q.g.visible = abs(a.s - p.s) < 40; if (!q.g.visible) return; const past = p.s > a.s + 1.5 || a.broken; q.gone += ((past ? 1 : 0) - q.gone) * min(1, dt * 6); const h = a.kind === 'ledge' ? 1.9 : a.kind === 'slot' ? 3.1 : (a.h || 2.4) + 1.1; q.g.position.set(a.x + (a.kind === 'ledge' ? (a.w || 4) * 0.32 : 0), a.y + h + 0.1 * sin(t * 2 + i), -a.s + 0.9); q.g.rotation.y = 0.35 * sin(t * 1.3 + i); q.g.scale.setScalar(max(0.001, (1 - q.gone) * (0.95 + 0.06 * sin(t * 4)))); if (a.kind === 'ledge') { q.f.scale.y = 0.8 + 0.28 * sin(t * 5); q.f.rotation.y = t; } else if (a.kind === 'slot') q.f.scale.x = 1 + 0.14 * sin(t * 4); });
    // A broken crate used to send sixty full sheets through the camera.
    // Shrink fragments in the sightline and submit only live instances.
    {
      const eye = cam?.position, X = eye ? pos.x - eye.x : 0,
        Y = eye ? pos.y + 0.67 - eye.y : 0, Z = eye ? pos.z - eye.z : 0;
      const length2 = X * X + Y * Y + Z * Z, drag = exp(-dt * 1.3);
      for (const m of torn) m.count = 0;
      bits.forEach((b, i) => {
        if (b.life <= 0) return;
        b.life -= dt;
        b.vx *= drag; b.vz *= drag; b.vy = b.vy * drag - 7 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt;
        let size = b.k * smooth(b.life * 2.1);
        if (length2 > 0.1) {
          const dx = b.x - eye.x, dy = b.y - eye.y, dz = b.z - eye.z;
          const k = clamp((dx*X + dy*Y + dz*Z) / length2);
          const off2 = (dx-k*X)**2 + (dy-k*Y)**2 + (dz-k*Z)**2;
          size *= smooth((off2 - 0.34) / 1.36) * smooth((dx*dx + dy*dy + dz*dz - 1.6) / 7.2);
        }
        if (size < 0.019) return;
        const m = torn[i % 3];
        o.position.set(b.x, b.y, b.z); o.rotation.set(b.r, b.r * 0.7, b.r * 0.4);
        o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix);
      });
      for (const m of torn) { m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = true; }
    }
    seams.forEach((m, i) => { const d = panels[i], near = abs(d.s - p.s); m.visible = near < 46; if (!m.visible) return; const use = p.owned && p.s > d.s - 4.4 && p.s < d.s + 2.2 && abs(p.x - d.x) < 4; m.material.uniforms.uA.value = (p.owned || gift && g > 4.8 ? 0.55 : 0.12) + (use && !p.boss ? 0.75 + 0.35 * sin(t * 7) : 0); });
    pads.forEach(q => { const { d } = q; q.g.visible = abs(d.s - p.s) < 48; if (!q.g.visible) return; q.pop += dt; q.g.position.set(d.x, d.y + 0.02, -d.s); const k = exp(-q.pop * 4) * cos(q.pop * 17), live = !q.fan || p.owned; q.lay.position.y = 0.06 + 0.9 * max(0, k); q.lay.scale.setScalar(1 + 0.12 * k); q.f.g.rotation.z += dt * (0.15 + 5 * exp(-q.pop * 2)); q.f.open(live ? 1 : 0.55, 0.02 * sin(t * 2)); q.ring.material.uniforms.uA.value = live ? 0.75 + 0.2 * sin(t * 4) : 0.15; });
    airs.forEach(({ w, m, r }) => { const on = Math.hypot(w.s - p.s, w.x - p.x) < 62; m.visible = r.visible = on; if (on && Math.random() < 0.5) { const a = Math.random() * TAU, k = sqrt(Math.random()) * w.r; fx.emit(w.x + cos(a) * k, w.y0 + Math.random() * 1.5, -w.s + sin(a) * k, -sin(a) * 1.5, 5 + Math.random() * 3, cos(a) * 1.5, 1.1, 0.12, 1.2, 1.5, 1.4, { drag: 0.4 }); } });
    // Her assault: a wing over the floor, a crease along it, darts out of the sky
    { const a = p.boss && !p.won ? p.atk : null, u = a ? a.t - a.lead : -1, cx = court.x, c0 = court.y, go = a && u >= 0, z = a ? -a.front : 0;
      const band = !!a && a.kind !== 'darts' && u < 0.25; lane.visible = band; if (band) { lane.position.set(cx, c0 + 0.06, -(END - 1.9)); lane.material.uniforms.uA.value = smooth(a.t / 0.25) * (0.55 + 0.35 * sin(t * 18)) * (u > 0 ? 1 - u * 4 : 1); lane.material.uniforms.uC.value.setRGB(...(a.kind === 'wing' ? [2.6, 0.35, 0.12] : [0.2, 2.0, 1.3])); }
      const wing = !!a && a.kind === 'wing';
      sweep.visible = wing;
      if (wing) {
        const k = smooth(a.t / a.lead), set = smooth((k - 0.32) / 0.68);
        // Bank the blades so the leading edge skims the floor while Pleat
        // stays visible. The foremost pleat tracks the front hit test.
        sweep.position.set(cx, c0 + 0.54 + 0.81 * (1 - set), go ? z + 0.33 : -(END + 6.88) + 2.21 * k);
        sweep.scale.set(1, 0.17 + 0.033 * (1 - set), 0.82);
        sweep.rotation.x = -0.68 + 0.072 * set + 0.034 * sin(t * 8.5);
        const out = go ? 1 - smooth((u / a.dur - 0.87) / 0.13) : smooth(k * 1.4);
        fans.forEach((f, i) => {
          const side = i ? 1 : -1;
          f.g.position.set(side * 7.61, 0, i * -0.046);
          f.g.rotation.z = side * PI / 4;
          f.open(max(0.02, out), (go ? 0.018 : 0.012) * sin(t * 21));
        });
        if (go) for (let i = 0; i < 3; i++) fx.emit(cx + (Math.random() - 0.5) * 14, c0 + 0.53, z + 0.46, 0, 0.6, 5, 0.5, 0.2, 3, 1.4, 0.5, {drag: 1});
      }
      const wv = go && a.kind === 'wave'; ridge.visible = !!wv; if (wv) { const h = smooth(u / 0.15) * (1 - smooth((u / a.dur - 0.88) / 0.12)); ridge.position.set(cx, c0 + 0.02, z); ridge.scale.set(1, max(0.01, 0.62 * h), 1); for (let i = 0; i < 2; i++) fx.emit(cx + (Math.random() - 0.5) * 14, c0 + 0.5, z, 0, 2.2, 1, 0.45, 0.16, 0.5, 2.6, 1.7, { drag: 1.5 }); }
      const marks = a && a.kind === 'darts' ? a.marks : []; darts.forEach((d, i) => { const m = marks[i]; d.g.visible = d.r.visible = !!m && m.t < 1.5; if (!d.g.visible) return; const f = clamp(m.t / 0.8); d.g.position.set(m.x, c0 + 0.75 + 15 * (1 - f) ** 1.4, -m.s); d.g.rotation.y = m.t * (f < 1 ? 14 : 0) + i; d.g.scale.setScalar(1 - smooth((m.t - 1.2) / 0.3)); d.r.position.set(m.x, c0 + 0.07, -m.s); d.r.scale.setScalar(1.2 * (1.5 - 0.5 * f)); d.r.material.uniforms.uA.value = (0.6 + 1.2 * f) * (1 - smooth((m.t - 0.8) / 0.3)); }); }
    // Court
    const at = p.s > END - 48; pins.forEach((q, i) => { q.g.visible = at; if (!at) return; const done = i < p.lit, on = i === p.lit && p.boss && !p.won && !['sweep','darts','crest'].includes(p.pleat?.stage) && (p.pleat?.stage!=='glide'||p.pleat.drafts===2), w = on ? p.wind : null; q.ring.material.uniforms.uA.value = done ? 0.15 : on ? 1.1 + 0.3 * sin(t * 5) : 0.12; q.ring.material.uniforms.uC.value.setRGB(...(w?.charge ? [2.4, 1.2, 0.15] : [0.12, 1.5, 1.0])); q.inner.visible = !!w && !w.charge; if (w) q.inner.scale.setScalar(0.3 + 1.4 * clamp(w.time / w.lead)); q.f.g.rotation.z += dt * (w?.charge ? 5 : 0.2); q.tie += ((done ? 1 : 0) - q.tie) * min(1, dt * 5); });
    // On the third catch the tether ends stop following Pleat immediately.
    // The outer ribbons curl back first and the middle one ties off last.
    ribbons.forEach((m, i) => {
      const q = pins[i], tip = q.freeTip ||= new Vector3();
      if (beak && (!p.won || !q.hasTip)) { tip.copy(beak); q.hasTip = true; }
      const k = p.won ? smooth((p.modeAge - i * 0.045) / 0.62) : 0;
      m.visible = at && q.tie > 0.02 && k < 0.995 && !!(beak || (p.won && q.hasTip));
      if (!m.visible) return;
      const a = m.geometry.attributes.position, px = q.q.x, py = cy + 2.7, pz = -q.q.s - 3.36;
      const length = q.tie * (p.won ? 0.89 * (1 - k) : 1);
      const curl = sin(k * PI);
      for (let j = 0; j < RN; j++) {
        const f = j / (RN - 1), u = f * length, a0 = 6.7 * f - 8 * k + i;
        const bx = px + (tip.x - px) * u + curl * f * (0.68 * sin(a0) + (i===0 ? -1 : 1));
        const by = py + (tip.y - py) * u - 1.1 * sin(PI * u) + 0.12 * sin(u * 14 - t * 5) + curl * f * cos(a0);
        const bz = pz + (tip.z - pz) * u - 0.74 * f * curl;
        const wd = (0.22 + 0.075 * (j % 2)) * (1 - k) * (1 - 0.32 * f);
        a.setXYZ(j * 2, bx - wd * 0.3, by - wd * 0.8, bz);
        a.setXYZ(j * 2 + 1, bx + wd * 0.3, by + wd * 0.8, bz + 0.082 * (j % 2 ? 1 : -1) * (1-k));
      }
      a.needsUpdate = true;
      m.geometry.computeVertexNormals();
    });
    const w = p.boss && !p.won ? p.wind : null, gk = w && !w.charge ? (w.time - w.lead + 0.32) / 0.75 : -1; warn.visible = !!w && !w.charge && w.time < w.lead + 0.3; if (warn.visible) { const z0 = -END - 9, ts = p.target?.s ?? END; warn.position.set(p.target?.x || 0, cy + 0.07, (z0 - ts + 1.8) / 2); warn.scale.set(3.6, 1, abs(z0 + ts - 1.8)); warn.material.uniforms.uA.value = smooth(w.time / 0.3) * (0.5 + 0.5 * clamp(w.time / w.lead)); }
    gust.visible = gk > 0 && gk < 1.35; if (gust.visible) { const tx = p.target?.x || 0; gseed.forEach(([a, b, c, d], i) => { const k = gk * 1.5 - a * 0.5, on = k > 0 && k < 1; o.position.set(tx * (0.4 + 0.6 * k) + (b - 0.5) * (2 + 3 * k), cy + 0.3 + c * 2.6 * (1 - 0.3 * k), -END - 10 + k * 17); o.rotation.set(0.05 * (d - 0.5), 0, d * 3); o.scale.set(on ? 1 : 0, 1, on ? 1.2 + 2.4 * d : 0); o.updateMatrix(); gust.setMatrixAt(i, o.matrix); }); gust.instanceMatrix.needsUpdate = true; }
    // --- Gauntlets: waiting on the altar, flying to him, then on his wrists
    const shield = clamp(p.shield || 0), fold = clamp(p.foldT || 0), has = gift || p.owned; hero.group.updateMatrixWorld(true);
    cuffs.forEach(c => {
      const L = hero.motion.now.limbs[c.i]; hand.copy(L.hand).multiply(hero.squash).applyMatrix4(hero.group.matrixWorld); elb.copy(L.elbow).multiply(hero.squash).applyMatrix4(hero.group.matrixWorld); dir.subVectors(hand, elb).normalize(); out.set(c.sd, 0.35, 0.25).transformDirection(hero.group.matrixWorld); out.addScaledVector(dir, -out.dot(dir)).normalize(); third.crossVectors(out, dir); M.makeBasis(out, dir, third); hq.setFromRotationMatrix(M); home.lerpVectors(elb, hand, 0.62);
      wait.set(altar.x + c.sd * 0.62 * cos(t * 0.9), altar.y + 1.75 + 0.12 * sin(t * 2.2 + c.i), -altar.s + c.sd * 0.62 * sin(t * 0.9)); let k = has ? 1 : 0, sc = 1.12, op = max(0.5, shield, sin(fold * PI));
      if (gift) { // out and round him like moons, then home with a snap
        const up = smooth((g - 0.5) / 1.2), a = g * 4.2 + c.i * PI, r = 2.0 - 0.4 * smooth((g - 2) / 1.2); wait.lerp(third.set(pos.x + cos(a) * r, pos.y + 1.7 + 0.3 * sin(a * 0.7), pos.z + sin(a) * r), up); k = clamp((g - 3.0) / 0.3) ** 2; sc = 1.35 - 0.23 * k; op = max(0.35 * (1 - k), smooth((g - 3.6) / 0.16) * (1 - smooth((g - 4.25) / 0.2)), smooth((g - 4.8) / 0.1) * (1 - smooth((g - 5.9) / 0.6)), 0.5 * smooth((g - 5.6) / 0.5), 0.12); }
      else if (!has) { sc = 1.35; op = 0.5 + 0.2 * sin(t * 1.4); }
      else if (p.glide) { op = 1; sc = 1.23 + 0.075 * p.glide.burst; }
      else if (p.dive) { op = 0.16; sc = 1.24; }
      else if (p.crane) { op = 0.68 + 0.2 * sin(p.crane.t * 19 + c.i * PI); }
      else if (p.stamp) { op = 1 - 0.49 * smooth((t - p.stamp.at) * 2.7); }
      const vis = has && !gift ? (p.form || p.mode === 'lost' ? 0 : 1) : 1; c.vis = (c.vis ?? 1) + (vis - (c.vis ?? 1)) * min(1, dt * 16); c.pos.lerpVectors(wait, home, k); c.q.setFromAxisAngle(elb.set(0.3, 1, 0.2).normalize(), t * 1.6 + c.i * 2).slerp(hq, k); c.group.position.copy(c.pos); c.group.quaternion.copy(c.q); c.group.scale.setScalar(max(0.001, sc * c.vis)); c.group.visible = c.vis > 0.02 && (has || abs(altar.s - p.s) < 60); c.open += (op - c.open) * min(1, dt * 22); c.set({ open: c.open, glow: gift ? 0.12 + 0.35 * smooth((g - 3.2) / 0.3) * (1 - smooth((g - 5.2) / 1)) : 0.03 + 0.4 * max(shield, fold, p.glide?.charged ? 1 : p.glide || p.dive || p.crane ? 0.67 : 0), side: c.sd });
    });
    seat.visible = !has && abs(altar.s - p.s) < 48;
    // The great fans open behind him like wings
    const bl = gift ? smooth((g - 2.55) / 0.5) * (1 - smooth((g - 4.32) / 0.22)) : 0, snap = gift ? smooth((g - 3.6) / 0.14) : 0; wings.forEach(w => { w.holder.visible = gift && g > 2.4 && g < 4.7; if (!w.holder.visible) return; const rise = smooth((g - 2.4) / 0.5), fall = smooth((g - 4.32) / 0.3); w.holder.position.set(pos.x + w.sd * 0.55, pos.y + 0.25 - 1.6 * (1 - rise), pos.z + 1.25); w.holder.rotation.set(0.10 - 0.5 * fall, -w.sd * (0.24 - 0.14 * snap), -w.sd * (0.86 + 0.05 * sin(g * 5)) * (0.4 + 0.6 * rise)); w.holder.scale.setScalar((0.55 + 0.45 * rise + 0.12 * snap * (1 - smooth((g - 3.75) / 0.4))) * (1 - 0.6 * fall)); w.open(bl * (0.86 + 0.14 * snap), 0.03 * sin(g * 9)); });
    if (jade.own?.uGlow) jade.own.uGlow.value = jade2.own.uGlow.value = gift ? 0.25 * bl + 0.5 * max(0, 1 - abs(g - 3.65) * 3) : 0;
    // Paper blades spiral in, and at the snap are thrown out again
    // Keep the paper storm behind the presentation. In front of the
    // camera, feather any flying scrap that would cover Kiln's amber eye.
    const son = gift && g > 0.7 && g < 5.4;
    let ax,ay,az,invLen;
    if(son && cam){
      ax=pos.x-cam.position.x;ay=pos.y+.89-cam.position.y;az=pos.z-cam.position.z;
      invLen=1/max(.01,ax*ax+ay*ay+az*az);
    }
    storm.forEach((m, k) => { m.visible = son; if (!son) return; for (let i = 0; i < SN / 3; i++) { const q = sseed[i * 3 + k], in_ = smooth((g - 0.7 - q.d * 0.8) / 1.9), thr = max(0, g - 3.6), a = q.a + g * (1.1 + 1.5 * in_), r = max(1.55, q.r * (1 - 0.70 * in_)) + thr * q.w * exp(-thr * 1.1) * 1.6, y = pos.y - 2 + 4.6 * q.h + (1 - in_) * (-2.5 + 3 * q.h), born = smooth((g - 0.7 - q.d * 0.5) / 0.4), die = 1 - smooth((g - 4.3 - q.d * 0.6) / 0.5); o.position.set(pos.x + cos(a) * r, y + thr * 0.6 - thr * thr * 1.2 * q.d, pos.z + sin(a) * r); o.rotation.set(sin(g * 3 + i) * 1.2 + 1.1, -a, g * q.w + i); let near = cam ? smooth((cam.position.distanceTo(o.position) - 1.3) / 1.2) : 1;
      if(cam && near>0){
        const dx=o.position.x-cam.position.x, dy=o.position.y-cam.position.y, dz=o.position.z-cam.position.z;
        const u=(ax*dx+ay*dy+az*dz)*invLen;
        if(u>0 && u<1)near*=smooth((Math.hypot(dx-u*ax,dy-u*ay,dz-u*az)-.6)/.44);
      }
      o.scale.setScalar(q.k * born * die * near); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; });
    if (gift && g > 0.9 && g < 3.5) for (let i = 0; i < 2; i++) { const a = t * 7 + i * PI, r = 2.6 - 1.4 * smooth((g - 1) / 2.2); fx.emit(pos.x + cos(a) * r, pos.y + 0.2 + 1.2 * ((g * 1.7 + i * 0.5) % 1), pos.z + sin(a) * r, -sin(a) * 2, 0.8, cos(a) * 2, 0.8, 0.13, 3, 1.9, 0.5, { drag: 1 }); }
    const dark = gift ? smooth((g - 0.4) / 1.2) * (1 - smooth((g - 4.7) / 0.9)) : 0; if (dark > 0.01 && cam) { const dd = cam.position.distanceTo(pos); veils.forEach((m, i) => { m.visible = true; m.material.uniforms.uZ.value = dd + 1.6 + i * 1.1 + i * i * 0.5; m.material.uniforms.uA.value = 0.10 * dark; }); } else veils.forEach(m => m.visible = false);
    rays.visible = gift && g > 1.6 && g < 5; if (rays.visible) { rays.position.set(pos.x, pos.y + 0.7, pos.z); rays.material.uniforms.uA.value = smooth((g - 1.6) / 1.4) * (1 - smooth((g - 4.2) / 0.5)) * (0.75 + 0.45 * max(0, 1 - abs(g - 3.65) * 2.6)); }
    const pop = gift ? g - 3.6 : 9; spark.visible = pop >= 0 && pop < 0.6; if (spark.visible) { spark.position.set(pos.x, pos.y + 0.6, pos.z); spark.scale.setScalar(1 + pop * 11); spark.material.uniforms.uA.value = (1 - pop / 0.6) ** 2 * 0.45; }
    crease.visible = gift && g > 4.78 && !!shut; if (crease.visible) { const L = max(1, shut.s - altar.s - 0.7), u = clamp((g - 4.8) / 0.28); crease.position.set(altar.x, altar.y + 0.06, -altar.s - 0.7); crease.scale.set(1, 1, L); crease.material.uniforms.uK.value = u * 1.05; crease.material.uniforms.uA.value = 1 - smooth((g - 5.6) / 0.9); if (u < 1) for (let i = 0; i < 4; i++) fx.emit(altar.x + (Math.random() - 0.5) * 0.5, altar.y + 0.15, -altar.s - 0.7 - u * L, (Math.random() - 0.5) * 4, 3 + Math.random() * 3, 0, 0.6, 0.16, 0.6, 2.6, 1.9, { drag: 1, grav: 9 }); }
    // Windbreak
    breakG.visible = shield > 0.03 && !gift; if (breakG.visible) { const f = p.boss ? PI : p.yaw; breakG.position.set(pos.x + sin(f) * 0.75, pos.y + 0.28, pos.z + cos(f) * 0.75); breakG.rotation.set(0, f, 0); breakG.rotateX(0.22); breakF.open(smooth(shield), 0.015 * sin(t * 30) * (gk > 0 ? 2 : 0.5)); breakGlow.material.uniforms.uA.value = shield * (w?.charge ? 1.2 : 0.6); }
    if (p.won && p.modeAge < 5) for (let i = 0; i < 2; i++) fx.emit((Math.random() - 0.5) * 12 + court.x, cy + 5 + Math.random() * 3, -END + (Math.random() - 0.5) * 9, 0, -1, 0, 2.4, 0.22, 3, i ? 1.9 : 0.6, 0.4, { drag: 0.5 });
    // Where he will land
    let ly = null; for (const d of decks) if (abs(d.s - p.s) < d.d * 0.5 + 0.2 && abs(pos.x - d.x) < d.w * 0.5 && p.y - d.y > 0.25 && !(ly > d.y)) ly = d.y; for (const d of panels) if (p.s > d.s && p.s < d.s + d.len && abs(pos.x - d.x) < d.w * 0.5) { const q = panelPose(p, d), yy = d.y + clamp((p.s - d.s) / max(0.1, q.run)) * q.rise; if (abs(q.angle) < 0.83 && p.y - yy > 0.25 && !(ly > yy)) ly = yy; } const show = ly != null && !p.ground && p.mode !== 'lost' && !gift; shade.visible = trace.visible = show; if (show) { const hi = p.y - ly; shade.position.set(pos.x, ly + 0.04, pos.z); shade.scale.setScalar(0.62 + hi * 0.05); shade.material.uniforms.uA.value = 0.7 / (1 + 0.25 * hi); trace.visible = hi > 0.5; trace.position.set(pos.x, ly + 0.07, pos.z); }
  }
  return { effect, frame, cuffs };
}
