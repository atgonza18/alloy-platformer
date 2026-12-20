// The Crucible, Sector 3: the inside of a foundry the size of a cathedral. Black iron gantries hang over a sea of molten metal;
// presses, drop-hammers, flame jets and slag plugs bar the way. The level runs along -Z.
// This file only describes the place; the rules for White Heat and everything it touches live in crucible.js.
import * as THREE from 'three';
import { FinishTile, topFinish } from './surfaces.js';

const NOISE2 = `float rh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p + 19.19); return fract(p.x * p.y * 43.7); }
float rn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return rn(p) * 0.55 + rn(p * 2.1 + 3.7) * 0.3 + rn(p * 4.3 + 9.1) * 0.15; }`;
const WP_VERT = 'varying vec3 vWP; varying vec2 vUv; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }';
// molten metal: bright yellow-white where it wells up, orange in the flow, dark plates of crust drifting on top
const MOLTEN_FRAG = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform float uTime, uFogK, uGain, uScale, uUv, uCrust; uniform vec2 uFlow; uniform vec3 uFog;
${NOISE2}
void main(){
  vec2 p = mix(vWP.xz, vUv * vec2(3.0, 9.0), uUv) * uScale + uFlow * uTime;
  vec2 wq = vec2(fb(p * 0.7 + uTime * 0.03), fb(p * 0.7 + 5.0 - uTime * 0.025));
  float w = fb(p + 1.4 * wq);
  float crack = abs(fb(p * 2.3 + wq * 2.0 + 7.0) - 0.5);
  float crust = smoothstep(0.33, 0.47, w) * uCrust;
  vec3 hot = mix(vec3(1.9, 0.3, 0.02), vec3(3.0, 1.5, 0.3), smoothstep(0.36, 0.12, w));
  vec3 dark = vec3(0.045, 0.014, 0.01) + vec3(1.7, 0.3, 0.02) * smoothstep(0.035, 0.0, crack) * 0.8 + vec3(0.42, 0.06, 0.0) * smoothstep(0.6, 0.36, w);
  vec3 col = mix(hot, dark, crust) * uGain * (0.92 + 0.08 * sin(uTime * 1.7 + w * 20.0));
  float d = distance(cameraPosition, vWP);
  col = mix(col, uFog, 1.0 - exp(-d * d * uFogK));
  gl_FragColor = vec4(col, 1.0); }`;
// a sheet of flame: uv.y runs from the burner (0) to the tip (1)
const FLAME_FRAG = `precision highp float; varying vec2 vUv; uniform float uTime, uK, uSeed, uGain;
${NOISE2}
void main(){
  float t = uTime * 2.6 + uSeed * 7.0;
  float n = rn(vec2(vUv.x * 6.0 + uSeed, vUv.y * 3.5 - t)) * 0.55 + rn(vec2(vUv.x * 13.0 - uSeed, vUv.y * 8.0 - t * 1.8)) * 0.3 + rn(vec2(vUv.x * 27.0, vUv.y * 16.0 - t * 2.6)) * 0.15;
  float mid = 1.0 - abs(vUv.x * 2.0 - 1.0);
  float heat = (1.0 - vUv.y * 0.9) * smoothstep(0.0, 0.3, mid);
  float f = heat * 0.95 + (n - 0.5) * (0.75 + 0.7 * vUv.y);
  float a = smoothstep(0.24, 0.62, f) * smoothstep(0.0, 0.05, vUv.y) * uK;
  vec3 col = mix(vec3(1.5, 0.2, 0.02), vec3(2.1, 0.8, 0.1), smoothstep(0.35, 0.8, f));
  col = mix(col, vec3(2.5, 1.7, 0.6), smoothstep(0.9, 1.3, f));
  gl_FragColor = vec4(col * a * uGain, a); }`;
// slag: glassy black crust shot through with veins that still glow
const SLAG_VERT = 'varying vec3 vP; varying vec3 vN; varying vec3 vWP; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }';
const SLAG_FRAG = `precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vWP; uniform float uTime, uFogK, uGlow, uScale, uSeed, uHurt; uniform vec3 uFog, uSun;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main(){
  vec3 q = vP * uScale + uSeed;
  float n = n3(q) * 0.6 + n3(q * 2.3 + 4.0) * 0.4;
  float vein = smoothstep(0.045, 0.0, abs(n - 0.5));
  vec3 N = normalize(vN), V = normalize(cameraPosition - vWP);
  float lit = 0.3 + 0.7 * max(dot(N, uSun), 0.0), fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 col = vec3(0.075, 0.062, 0.07) * (0.5 + n) * lit * 1.7 + vec3(0.5, 0.2, 0.08) * fres * 0.5;
  col += vec3(0.5, 0.42, 0.4) * pow(max(dot(reflect(-V, N), uSun), 0.0), 40.0) * 0.6;
  col += vec3(2.5, 0.6, 0.05) * vein * (0.55 + 0.45 * sin(uTime * 2.0 + n * 30.0)) * uGlow;
  col += vec3(2.6, 2.2, 1.6) * uHurt;
  float d = distance(cameraPosition, vWP);
  col = mix(col, uFog, 1.0 - exp(-d * d * uFogK));
  gl_FragColor = vec4(col, 1.0); }`;
const POOL_FRAG = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform float uTime;
${NOISE2}
void main(){
  float r = length(vUv - 0.5) * 2.0; vec2 p = vWP.xz * 1.6;
  float w = fb(p + vec2(uTime * 0.25, -uTime * 0.18)), w2 = fb(p * 2.3 - vec2(uTime * 0.3, uTime * 0.22));
  vec3 col = mix(vec3(0.02, 0.2, 0.22), vec3(0.1, 0.62, 0.6), w) + vec3(0.6, 1.1, 1.0) * smoothstep(0.62, 0.74, w2) * 0.5;
  col += vec3(0.5, 0.9, 0.85) * smoothstep(0.82, 1.0, r) * 0.25;
  gl_FragColor = vec4(col, smoothstep(1.0, 0.96, r) * 0.9); }`;
const EMBER_VERT = `attribute float seed; uniform float uTime, uScale, uY0; varying float vK; varying float vS;
void main(){ vec3 p = position; float sp = 0.7 + seed * 1.6;
  float h = mod(position.y + uTime * sp, 62.0); p.y = uY0 + h;
  p.x += sin(uTime * (0.4 + seed) + seed * 40.0) * (0.5 + h * 0.03); p.z += cos(uTime * (0.3 + seed * 0.7) + seed * 23.0) * (0.5 + h * 0.03);
  vK = smoothstep(62.0, 30.0, h) * smoothstep(0.0, 2.0, h) * (0.55 + 0.45 * sin(uTime * (3.0 + seed * 9.0) + seed * 80.0)); vS = seed;
  vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(40.0, (0.05 + 0.07 * seed) * uScale / max(0.1, -mv.z)); }`;
const EMBER_FRAG = `precision highp float; varying float vK; varying float vS;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, r) * vK; if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(2.6, 0.7, 0.08), vec3(3.0, 1.7, 0.4), vS) * a, a); }`;

export function buildLevel3(K) {
  const { W, scene, put, prep, blob, halo, cyl, addBox, addRamp, tube, sign, drop, line, ring, well, core, checkpoint, addGear, canvasTex, C, V3, TAU, R, vnoise, lerp, mergeGeometries, touch, SUN } = K;
  const MOLTEN = -13, FOG = new THREE.Color(0.145, 0.044, 0.038), FOGK = 0.021 * 0.021;
  W.moltenY = MOLTEN; W.killY = MOLTEN + 0.5; W.coresNeeded = 4; W.hpMax = 3; W.sinkV = -8; W.spawn.set(0, 0, 4.4); W.goal.set(0, 23, -339);
  const IRON = C(0.12, 0.125, 0.15), IRON_L = C(0.2, 0.21, 0.26), PLATE = C(0.2, 0.21, 0.25), BRICK = C(0.27, 0.11, 0.075), BRICK_D = C(0.1, 0.05, 0.042), SOOT = C(0.03, 0.026, 0.03);
  const EMBER = C(2.6, 0.85, 0.12), HOTC = C(3.2, 2.0, 0.55), AMBER = C(1.7, 0.95, 0.08), TEALG = C(0.25, 1.25, 1.1), COPPER = C(0.85, 0.38, 0.17), GOLDM = C(1.0, 0.72, 0.26), COLD = C(0.55, 0.7, 0.95), EDGE = C(1.5, 0.5, 0.08);
  const dyn = new THREE.Group(); scene.add(dyn);
  const ni = (g) => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; };
  const merge = (list) => mergeGeometries(list.map(ni));
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const brick = (c, x, y, z) => c.copy(BRICK).lerp(BRICK_D, 0.25 + 0.5 * vnoise(x * 0.31, y * 0.9, z * 0.31));
  const uni = (o = {}) => ({ uTime: W.uTime, uFog: { value: FOG }, uFogK: { value: FOGK }, uSun: { value: SUN }, ...o });
  // moving parts wear the same materials as the static scenery, which only exist once the world has finished building
  const later = [], MATS = {};
  const part = (parent, kind, g, col, o = {}) => {
    const m = new THREE.Mesh(g, undefined); m.castShadow = o.shadow !== false; m.receiveShadow = o.shadow !== false; parent.add(m);
    later.push(() => { m.geometry = prep(g, col, 0, o.rk || 0, kind); m.material = MATS[kind]; });
    return m;
  };

  // ---------------------------------------------------------------- shared materials
  const moltenMat = (o = {}) => new THREE.ShaderMaterial({ uniforms: uni({ uGain: { value: o.gain || 1 }, uScale: { value: o.scale || 0.16 }, uUv: { value: o.uv ? 1 : 0 }, uCrust: { value: o.crust === undefined ? 1 : o.crust }, uFlow: { value: new THREE.Vector2(o.fx || 0, o.fz || 0) }, ...(o.fogK !== undefined ? { uFogK: { value: o.fogK } } : {}) }), vertexShader: WP_VERT, fragmentShader: MOLTEN_FRAG, side: o.uv ? THREE.DoubleSide : THREE.FrontSide });
  const poolMolten = moltenMat({ gain: 0.9, scale: 0.9, fx: 0.05, fz: 0.08, crust: 0.6 }), streamMat = moltenMat({ gain: 1.1, scale: 1, uv: true, fz: 2.6, crust: 0 });
  const flameMat = (seed, gain = 0.8) => new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime, uK: { value: 1 }, uSeed: { value: seed }, uGain: { value: gain } }, vertexShader: WP_VERT, fragmentShader: FLAME_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const slagMat = (o = {}) => new THREE.ShaderMaterial({ uniforms: uni({ uGlow: { value: o.glow === undefined ? 1 : o.glow }, uScale: { value: o.scale || 1.6 }, uSeed: { value: o.seed || 0 }, uHurt: { value: 0 } }), vertexShader: SLAG_VERT, fragmentShader: SLAG_FRAG });
  const wallSlag = slagMat({ scale: 1.1, glow: 0.9 });

  // ---------------------------------------------------------------- structure
  // an iron gantry: chequer plate on I-beams, hung from the roof on rods, with a thin line of ember light along each edge
  const deck = (x, y, z0, z1, w, o = {}) => {
    const len = Math.abs(z1 - z0), zc = (z0 + z1) / 2, zh = Math.max(z0, z1), zl = Math.min(z0, z1);
    const sheet=box(w, 0.14, len, x, y - 0.07, zc);
    const width=o.treadWidth || w;
    put('metal',topFinish(sheet,FinishTile.FOUNDRY,x,zc,width,len/Math.max(1,Math.round(len/3.5))),o.color || PLATE);
    for (const sx of [-1, 1]) {
      put('metal', box(0.2, 0.56, len, x + sx * (w / 2 - 0.1), y - 0.42, zc), IRON);
      put('metal', box(0.34, 0.07, len, x + sx * (w / 2 - 0.1), y - 0.72, zc), IRON);
      put('glow', box(0.045, 0.02, len, x + sx * (w / 2 - 0.05), y + 0.012, zc), EDGE);
      if (!o.noRods) for (let z = zh - 0.4; z > zl; z -= 7.5) tube(x + sx * (w / 2 - 0.1), y - 0.2, z, x + sx * (w / 2 + 0.5), 60, z, 0.05, 'metal', IRON);
    }
    for (let z = zh - 0.6; z > zl; z -= 2.4) put('metal', box(w - 0.3, 0.3, 0.14, x, y - 0.3, z), IRON);
    return addBox(x, y, zc, w, len, 0.75, { noMesh: true });
  };
  // a firebrick block banded with iron
  const block = (x, top, z, w, d, h, o = {}) => {
    put('matte', new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3)), Math.max(1, Math.round(d / 3))).translate(x, top - h / 2 - (o.plain ? 0 : 0.015), z), o.color || brick, 0, 1);
    if (!o.plain) { put('metal', box(w + 0.1, 0.16, d + 0.1, x, top - 0.13, z), PLATE); put('metal', box(w + 0.14, 0.22, d + 0.14, x, top - Math.min(h * 0.6, 1.5), z), IRON); }
    return o.noCollide ? null : addBox(x, top, z, w, d, h, { noMesh: true, noCam: !!o.noCam });
  };
  // a round firebrick hearth
  const drum = (x, top, z, r, h) => {
    put('matte', new THREE.CylinderGeometry(r, r * 0.93, h, 44, 3).translate(x, top - h / 2 - 0.015, z), brick, 0, 1);   // a hair under the walking height: a gantry plate laid over the rim wins cleanly
    put('metal', new THREE.CylinderGeometry(r + 0.06, r + 0.06, 0.14, 48).translate(x, top - 0.12, z), PLATE);
    put('metal', new THREE.TorusGeometry(r + 0.04, 0.12, 8, 56).rotateX(Math.PI / 2).translate(x, top - 0.6, z), IRON);
    put('glow', new THREE.TorusGeometry(r + 0.02, 0.025, 6, 64).rotateX(Math.PI / 2).translate(x, top + 0.012, z), EDGE);
    return cyl(x, z, r, top, h, { noCam: true });
  };
  // a brick bulkhead across the gantry with one opening: nothing gets round it or over it
  const bulkhead = (x, y, z, w, oh, o = {}) => {
    const th = o.th || 1.2, H = o.H || 9.6, below = o.below === undefined ? 1.8 : o.below, wl = o.wl === undefined ? 7 : o.wl, wr = o.wr === undefined ? 7 : o.wr;
    for (const [sx, wing] of [[-1, wl], [1, wr]]) if (wing > 0) block(x + sx * (w / 2 + wing / 2), y + H, z, wing, th, H + below, { plain: true });
    if (oh < H) block(x, y + H, z, w, th, H - oh, { plain: true });
    put('metal', merge([box(0.3, oh + 0.3, th + 0.3, x - w / 2 - 0.15, y + oh / 2 + 0.15, z), box(0.3, oh + 0.3, th + 0.3, x + w / 2 + 0.15, y + oh / 2 + 0.15, z), box(w + 0.6, 0.35, th + 0.3, x, y + oh + 0.17, z),
      box(wl + wr + w, 0.3, th + 0.16, x + (wr - wl) / 2, y + H - 0.15, z)]), IRON);
  };
  const chain = (x, y0, y1, z, r = 0.06) => { const n = Math.max(2, Math.round((y1 - y0) / (r * 5))), parts = []; for (let i = 0; i < n; i++) parts.push(new THREE.TorusGeometry(r * 2, r * 0.6, 5, 8).rotateY(i % 2 ? Math.PI / 2 : 0).translate(x, y0 + (i + 0.5) * (y1 - y0) / n, z)); put('metal', merge(parts), IRON_L); };
  // a hanging ladle: a pot of molten metal on chains
  const ladleGeo = () => new THREE.LatheGeometry([[0.0, 0], [0.7, 0.02], [0.95, 0.3], [1.05, 0.9], [1.1, 1.6], [1.18, 1.72], [1.12, 1.78], [1.0, 1.66]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const ladle = (x, y, z, s) => {
    const g = ladleGeo(); g.scale(s, s, s).translate(x, y, z); put('metal', g, IRON_L);
    put('metal', new THREE.TorusGeometry(1.14 * s, 0.07 * s, 8, 32).rotateX(Math.PI / 2).translate(x, y + 1.2 * s, z), IRON);
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.0 * s, 28).rotateX(-Math.PI / 2), poolMolten); m.position.set(x, y + 1.55 * s, z); dyn.add(m);
    for (const sx of [-1, 1]) tube(x + sx * 1.12 * s, y + 1.3 * s, z, x + sx * 0.35 * s, y + 3.6 * s, z, 0.045 * s, 'metal', IRON);
    tube(x, y + 3.6 * s, z, x, 60, z, 0.06 * s, 'metal', IRON);
    halo(x, y + 1.9 * s, z, EMBER, 0.5 * s);
  };
  // molten metal pouring from a spout in the wall into the sea
  const pourFall = (x, y, z, w) => { const h = y - MOLTEN, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2), streamMat); m.position.set(x, MOLTEN + h / 2, z); dyn.add(m); put('metal', box(1.6, 0.5, w + 0.8, x + (x > 0 ? 0.7 : -0.7), y + 0.1, z), IRON); halo(x, MOLTEN + 1.5, z, EMBER, 1.6); };
  // a tap that keeps dripping mercury: droplets that come back, so a burn is never out of reach
  const font = (x, y, z, sx = 1) => {
    const idx = W.wells.length; W.wells.push({ pos: new V3(x, y, z) });
    tube(x + sx * 1.0, y - 0.6, z, x + sx * 1.0, y + 2.2, z, 0.07, 'metal', COPPER); tube(x + sx * 1.0, y + 2.2, z, x, y + 2.2, z, 0.07, 'metal', COPPER);
    put('brass', new THREE.CylinderGeometry(0.2, 0.12, 0.3, 14).translate(x, y + 2.05, z), GOLDM); put('glow', new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2).translate(x, y + 0.012, z), C(0.3, 0.6, 0.85));
    ring(x, y + 1.0, z, 0.42, 5, idx); halo(x, y + 1.0, z, C(0.5, 0.9, 1.3), 0.25);
  };

  // ---------------------------------------------------------------- hazards and machines (the state lives here; crucible.js runs it)
  W.jets = []; W.curtains = []; W.hammers = []; W.rockers = []; W.slags = []; W.moulds = []; W.doors = []; W.flues = []; W.pools = []; W.gobSpawns = []; W.gearTrain = [];
  const jetGeo = (() => { const a = new THREE.PlaneGeometry(1, 1).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), b = a.clone().rotateX(Math.PI / 2); return mergeGeometries([a, b]); })();
  // a gas burner that fires a bar of flame along +x from (x, y, z); steady ones never go out
  const jet = (x, y, z, len, o = {}) => {
    const py = o.postY === undefined ? y - 1.5 : o.postY;
    put('metal', merge([box(0.5, 0.5, 0.5, x - 0.3, y, z), box(0.14, y - 0.25 - py, 0.14, x - 0.3, (y - 0.25 + py) / 2, z), box(1.0, 0.12, 0.3, x + 0.1, py, z)]), IRON_L);
    put('metal', new THREE.CylinderGeometry(0.11, 0.16, 0.36, 10).rotateZ(-Math.PI / 2).translate(x - 0.02, y, z), COPPER);
    const mat = flameMat(W.jets.length * 1.7), m = new THREE.Mesh(jetGeo, mat); m.position.set(x, y, z); m.scale.set(len, 1.25, 1.25); m.frustumCulled = false; dyn.add(m);
    const j = { x, y, z, len, r: 0.34, period: o.period || 2.6, duty: o.duty === undefined ? 0.46 : o.duty, phase: o.phase || 0, steady: !!o.steady, k: o.steady ? 1 : 0, on: !!o.steady, mesh: m, mat };
    W.jets.push(j); return j;
  };
  // a fire door: a wall of flame that never goes out. Only something hotter walks through.
  const curtain = (x, y, z, w) => {
    const h = 8; bulkhead(x, y, z, w, h);
    put('metal', box(w, 0.2, 0.7, x, y + 0.02, z), IRON); put('glow', box(w, 0.03, 0.3, x, y + 0.135, z), EMBER);
    const g = mergeGeometries([new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.16), new THREE.PlaneGeometry(w, h * 0.85).translate(0, h * 0.425, -0.16)]);
    const mat = flameMat(3.3 + W.curtains.length, 0.4), m = new THREE.Mesh(g, mat); m.position.set(x, y + 0.1, z); m.frustumCulled = false; dyn.add(m);
    halo(x, y + 1.6, z, EMBER, 0.4);
    const c = addBox(x, y + h, z, w, 0.5, h, { noMesh: true, noCam: true });
    W.curtains.push({ x, y, z, w, h, mesh: m, mat, c, part: 0 });
  };
  // a press that never lifts: half a metre of daylight under it and no way round
  const press = (x, y, z0, z1, w) => {
    const len = Math.abs(z1 - z0), zc = (z0 + z1) / 2, gap = 0.46, h = 9.1, zf = Math.max(z0, z1);
    for (const sx of [-1, 1]) block(x + sx * (w / 2 + 3.65), y + 9.6, zf - 0.6, 7, 1.2, 11.4, { plain: true });
    put('metal', box(w + 0.6, h, len, x, y + gap + h / 2, zc), IRON); put('metal', box(w + 0.8, 0.3, len + 0.2, x, y + gap + 0.15, zc), PLATE);
    for (const fz of [zf + 0.11, Math.min(z0, z1) - 0.11]) for (let i = 0; i < 4; i++) put('glow', box(w / 8, 0.2, 0.02, x - w / 2 + (i * 2 + 0.5) * w / 8, y + gap + 0.15, fz), AMBER);
    put('glow', box(w * 0.5, 0.012, len, x, y + 0.008, zc), C(0.1, 0.5, 0.6));
    for (const sx of [-0.7, 0.7]) tube(x + sx, y + gap + h, zc, x + sx, 60, zc, 0.22, 'metal', IRON_L);
    addBox(x, y + gap + h, zc, w + 0.6, len, h, { noMesh: true, noCam: true });
  };
  // a drop-hammer: the head falls on the walkway on a fixed beat
  const hammer = (x, y, z, o = {}) => {
    const hw = o.hw || 3.5, hd = o.hd || 2.2, hh = 1.7, lift = o.lift || 4.4;
    for (const sx of [-1, 1]) { put('metal', box(0.5, lift + hh + 2.2, 0.7, x + sx * (hw / 2 + 0.45), y + (lift + hh + 2.2) / 2 - 1.2, z), IRON); addBox(x + sx * (hw / 2 + 0.45), y + lift + hh + 1, z, 0.5, 0.7, lift + hh + 2.2, { noMesh: true, noCam: true }); }
    put('metal', box(hw + 1.6, 0.8, 1.2, x, y + lift + hh + 0.9, z), IRON_L); tube(x, y + lift + hh + 1.3, z, x, 60, z, 0.16, 'metal', IRON);
    if (!o.noAnvil) { put('metal', box(hw - 0.2, 0.06, hd + 0.1, x, y + 0.03, z), IRON_L); for (let i = 0; i < 7; i++) put('glow', box((hw - 0.3) / 14, 0.012, hd, x - (hw - 0.3) / 2 + (i * 2 + 0.5) * (hw - 0.3) / 14, y + 0.068, z), C(0.8, 0.42, 0.03)); }
    const grp = new THREE.Group(); grp.position.set(x, y + lift, z); dyn.add(grp);
    part(grp, 'metal', merge([box(hw, hh, hd, 0, hh / 2, 0), box(hw * 0.5, 0.3, hd * 0.6, 0, hh + 0.15, 0), new THREE.CylinderGeometry(0.22, 0.22, 6, 12).translate(0, hh + 3.2, 0)]), IRON_L);
    part(grp, 'metal', box(hw + 0.04, 0.16, hd + 0.04, 0, 0.08, 0), C(0.5, 0.52, 0.6));
    const face = new THREE.Mesh(merge([box(hw * 0.7, 0.3, 0.02, 0, hh * 0.55, hd / 2 + 0.012), box(hw * 0.7, 0.3, 0.02, 0, hh * 0.55, -hd / 2 - 0.012)]), new THREE.MeshBasicMaterial({ color: AMBER.clone() })); grp.add(face);
    const c = addBox(x, y + lift + hh, z, hw, hd, hh, { noMesh: true, noCam: true });
    const h = { x, y, z, hw, hd, hh, lift, period: o.period || 2.8, phase: o.phase || 0, grp, face, c, off: lift, state: 'up', rocker: null };
    W.hammers.push(h); return h;
  };
  // a rocker beam: the hammer strikes one end, and whatever sits on the other is thrown up to the gantry. Only a spring stores the blow.
  const rocker = (sx, y, z, hx, ham) => {
    const px = (sx + hx) / 2 + 0.25, len = Math.abs(hx - sx) + 1.6, mid = (sx + hx) / 2 - px;
    put('metal', merge([box(0.5, 0.5, 1.5, px, y + 0.25, z), new THREE.CylinderGeometry(0.2, 0.2, 1.7, 12).rotateX(Math.PI / 2).translate(px, y + 0.5, z)]), IRON);
    const grp = new THREE.Group(); grp.position.set(px, y + 0.5, z); dyn.add(grp);
    part(grp, 'metal', merge([box(len, 0.16, 1.0, mid, 0, 0), box(len, 0.3, 0.12, mid, -0.1, 0.5), box(len, 0.3, 0.12, mid, -0.1, -0.5)]), IRON_L);
    part(grp, 'brass', new THREE.CylinderGeometry(0.85, 0.85, 0.1, 28).translate(sx - px, 0.13, 0), GOLDM);
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 36).rotateX(Math.PI / 2).translate(sx - px, 0.2, 0), new THREE.MeshBasicMaterial({ color: TEALG.clone() })); grp.add(ringM);
    cyl(sx, z, 0.85, y + 0.45, 0.45, { noCam: true });
    const r = { seat: new V3(sx, y + 0.45, z), grp, ringM, k: 0, ham, dir: sx < hx ? 1 : -1 }; ham.rocker = r; W.rockers.push(r); return r;
  };
  // a plug of cooled slag in a bulkhead. Only a white-hot ball goes through it.
  const slag = (x, y, z, w, o = {}) => {
    const h = 7.6, th = 1.3, sink = o.sink || 0, g = new THREE.BoxGeometry(w, h + sink, th, 8, 14, 4), p = g.attributes.position, sv = W.slags.length * 3.1;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), n = vnoise(px * 0.9 + sv, py * 0.8, pz * 1.4 + sv) - 0.5, ed = Math.abs(px) > w / 2 - 0.01 ? 0 : 1; p.setXYZ(i, px + n * 0.25 * ed, py, pz + (pz > 0 ? 1 : -1) * (0.1 + n * 0.5) + 0.25 * Math.sin(py * 1.3 + sv)); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wallSlag); m.position.set(x, y + (h - sink) / 2, z); m.castShadow = true; dyn.add(m);
    bulkhead(x, y, z, w, h, { below: 1.8 + sink, wl: o.wl, wr: o.wr });
    const c = addBox(x, y + h, z, w, th, h + sink + 0.5, { noMesh: true, noCam: true });
    const s = { x, y, z, w, th, h, mesh: m, c, broken: false, cd: 0 }; W.slags.push(s); return s;
  };
  // a furnace door in a brick wall. It lifts when its lock is turned.
  const door = (x, y, z, wallW) => {
    const dw = 4.2, dh = 5.2, th = 1.4, H = 15;
    for (const sx of [-1, 1]) block(x + sx * (wallW / 4 + dw / 4), y + H, z, wallW / 2 - dw / 2, th, H + 12, { plain: true });
    block(x, y + H, z, dw, th, H - dh, { plain: true });
    put('metal', merge([box(0.4, dh + 0.3, th + 0.3, x - dw / 2 - 0.1, y + dh / 2, z), box(0.4, dh + 0.3, th + 0.3, x + dw / 2 + 0.1, y + dh / 2, z), box(dw + 1.0, 0.45, th + 0.3, x, y + dh + 0.2, z)]), IRON);
    const grp = new THREE.Group(); grp.position.set(x, y, z); dyn.add(grp);
    const slab = [box(dw, dh, 0.5, 0, dh / 2, 0)]; for (let i = 0; i < 4; i++) slab.push(box(dw, 0.22, 0.62, 0, 0.6 + i * 1.35, 0)); for (const sx of [-1.2, 1.2]) slab.push(box(0.22, dh, 0.6, sx, dh / 2, 0));
    part(grp, 'metal', merge(slab), IRON_L);
    part(grp, 'brass', merge([new THREE.CylinderGeometry(0.62, 0.62, 0.16, 28).rotateX(Math.PI / 2).translate(0, 2.3, 0.36), new THREE.TorusGeometry(0.62, 0.07, 8, 28).translate(0, 2.3, 0.42)]), GOLDM);
    const hole = new THREE.Mesh(merge([new THREE.CircleGeometry(0.17, 16).translate(0, 2.4, 0.445), new THREE.PlaneGeometry(0.14, 0.4).translate(0, 2.12, 0.445)]), new THREE.MeshBasicMaterial({ color: EMBER.clone() })); grp.add(hole);
    const c = addBox(x, y + dh, z, dw, th, dh, { noMesh: true });
    const d = { x, y, z, dh, grp, hole, c, open: false, k: 0, lock: new V3(x, y + 2.3, z + 0.9) }; W.doors.push(d); return d;
  };
  // a mould. Its mouth is a slot half a metre high, so only the liquid gets in, and it only takes metal that is white-hot.
  const mould = (x, y, z, kind) => {
    // housing: x +-1.8, z -1.9..2.3, with a cavity x +-1.0, z -1.1..2.3 under a roof 0.46 off the floor
    const cw = 1.0, sw = 0.8, sx0 = cw + sw / 2;
    put('metal', merge([box(sw, 2.3, 4.2, x - sx0, y + 1.15, z + 0.2), box(sw, 2.3, 4.2, x + sx0, y + 1.15, z + 0.2), box(cw * 2, 2.3, 0.8, x, y + 1.15, z - 1.5), box(cw * 2, 1.84, 3.4, x, y + 1.38, z + 0.6)]), IRON_L);
    put('metal', merge([box(cw * 2 + sw * 2 + 0.2, 0.25, 4.4, x, y + 2.42, z + 0.2), box(0.5, 1.4, 0.5, x - sx0 - 0.65, y + 0.7, z + 0.2), box(0.5, 1.4, 0.5, x + sx0 + 0.65, y + 0.7, z + 0.2), box(cw * 2 + sw * 2 + 0.1, 0.2, 0.12, x, y + 1.3, z + 2.34)]), IRON);
    addBox(x - sx0, y + 2.3, z + 0.2, sw, 4.2, 2.3, { noMesh: true, noCam: true }); addBox(x + sx0, y + 2.3, z + 0.2, sw, 4.2, 2.3, { noMesh: true, noCam: true });
    addBox(x, y + 2.3, z - 1.5, cw * 2, 0.8, 2.3, { noMesh: true, noCam: true }); addBox(x, y + 2.3, z + 0.6, cw * 2, 3.4, 1.84, { noMesh: true, noCam: true });
    for (let i = 0; i < 5; i++) put('glow', box(0.2, 0.2, 0.02, x - 0.7 + i * 0.35, y + 0.62, z + 2.312), AMBER);
    put('glow', box(cw * 2, 0.012, 3.3, x, y + 0.008, z + 0.6), C(0.9, 0.3, 0.03));
    // the runner that leads in
    for (const sx of [-1, 1]) { put('metal', box(0.2, 0.36, 4, x + sx * (cw + 0.1), y + 0.18, z + 4.3), IRON_L); addBox(x + sx * (cw + 0.1), y + 0.36, z + 4.3, 0.2, 4, 0.36, { noMesh: true, noCam: true }); }
    put('glow', box(cw * 2, 0.012, 4, x, y + 0.008, z + 4.3), C(0.5, 0.16, 0.02));
    // the window on top glows the shape being cast
    const shape = kind === 'key' ? merge([new THREE.TorusGeometry(0.34, 0.11, 8, 20).rotateX(Math.PI / 2).translate(-0.55, 0, 0), box(1.1, 0.1, 0.16, 0.25, 0, 0), box(0.14, 0.1, 0.36, 0.5, 0, 0.18), box(0.14, 0.1, 0.28, 0.74, 0, 0.14)])
      : (() => { const ps = [new THREE.CylinderGeometry(0.62, 0.62, 0.12, 24), new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12)]; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ps.push(box(0.26, 0.12, 0.2).rotateY(-a).translate(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72)); } return merge(ps); })();
    const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.04, 0.01) }), win = new THREE.Mesh(shape.clone(), winMat); win.position.set(x, y + 2.56, z + 0.2); win.scale.setScalar(1.15); dyn.add(win);
    const itemMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ee, metalness: 1, roughness: 0.22, envMapIntensity: 1.5, emissive: new THREE.Color(0, 0, 0) }), item = new THREE.Mesh(shape, itemMat); item.visible = false; item.castShadow = true; dyn.add(item);
    halo(x, y + 0.5, z + 2.6, EMBER, 0.25);
    const m = { kind, basin: new V3(x, y, z + 0.2), top: new V3(x, y + 2.7, z + 0.2), target: new V3(), win, winMat, item, itemMat, done: false, t: -1, fly: -1, onDone: null };
    W.moulds.push(m); return m;
  };
  // a quench pool: a round basin of water for cooling hot metal
  const pool = (x, y, z, r) => {
    put('metal', new THREE.TorusGeometry(r + 0.05, 0.14, 8, 44).rotateX(Math.PI / 2).translate(x, y + 0.06, z), IRON_L);
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime }, vertexShader: WP_VERT, fragmentShader: POOL_FRAG, transparent: true, depthWrite: false })); m.position.set(x, y + 0.05, z); dyn.add(m);
    halo(x, y + 0.5, z, TEALG, 0.35); W.pools.push({ x, y, z, r, cd: 0 });
  };
  const gob = (x, y, z) => W.gobSpawns.push({ x, y, z });
  const ingots = (x, y, z, ry = 0) => put('brass', merge([box(0.5, 0.22, 1.0, -0.28, 0.11, 0), box(0.5, 0.22, 1.0, 0.28, 0.11, 0), box(0.5, 0.22, 1.0, 0, 0.33, 0.06)]).rotateY(ry).translate(x, y, z), GOLDM);

  // =====================================================================
  // 0. The charging floor: arrival, the first burners, the first press
  // =====================================================================
  checkpoint(0, 0, 4.4);
  deck(0, 0, 10.5, -10, 7, { treadWidth: 5.1 });
  // the blast furnace behind the gate: the backdrop of the title screen
  block(0, 26, 13.2, 30, 4, 44, { plain: true });
  { // the fire inside: the mouth of the furnace is a window on the melt
    const sh = new THREE.Shape(); sh.moveTo(-4.4, -0.2); sh.lineTo(4.4, -0.2); sh.lineTo(4.4, 2.2); sh.absarc(0, 2.2, 4.4, 0, Math.PI, false); sh.lineTo(-4.4, -0.2);
    const g = new THREE.ShapeGeometry(sh, 24), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 9);
    const m = new THREE.Mesh(g.rotateY(Math.PI), moltenMat({ gain: 0.7, scale: 0.42, uv: true, fz: -0.22, crust: 0.45 })); m.position.set(0, 0, 11.17); dyn.add(m);
  }
  put('metal', new THREE.TorusGeometry(4.5, 0.32, 10, 40, Math.PI).translate(0, 2.2, 11.1), IRON); for (const sx of [-1, 1]) put('metal', box(0.6, 2.6, 0.7, sx * 4.5, 0.9, 11.1), IRON);
  for (let i = -3; i <= 3; i++) put('metal', box(0.16, 6.4, 0.16, i * 1.15, 3.2 - Math.abs(i) * 0.3, 11.05), SOOT);
  halo(0, 3, 10.4, EMBER, 1.1);
  ring(0, .87, 4.4, 1.7, 6);
  for(let i=0;i<4;i++) drop(-.79*Math.cos(i*1.36),.76,.5-1.9*i);
  ingots(-2.6, 0, -3.4); ingots(2.6, 0, -3.4);
  sign(4.6, 2.7, -7.6, ['THE CRUCIBLE', 'Fire and falling iron crack your temper', 'Three cells, then back to the checkpoint'], '#ffb040', -0.5);
  deck(0, 0, -10, -24, 3.2);
  jet(-1.9, 0.95, -14.6, 3.9, { period: 2.6, phase: 0 }); jet(-1.9, 0.95, -19.6, 3.9, { period: 2.6, phase: 1.3 });
  sign(-3.6, 2.9, -11.4, ['BURNERS', 'They fire on a beat', 'Wait for the gap, then go'], '#ffb040', 0.55);
  drop(0, 0.9, -17.1, true);
  deck(0, 0, -24, -40, 3.2);
  press(0, 0, -27, -30.4, 3.2);
  sign(3.4, 2.4, -24.6, ['THE PRESS', touch ? 'Use MELT to flow underneath' : 'Hold SHIFT and flow underneath', 'Nothing solid fits'], '#5fe0ff', -0.6);
  line(0, 0.3, -27.6, 0, 0.3, -29.8, 3);

  // =====================================================================
  // 1. The kiln hearth: the Kiln Heart, and the first wall of fire
  // =====================================================================
  drum(0, 0, -47.5, 7.6, 3.2);
  checkpoint(0, 0, -42);
  put('metal', new THREE.CylinderGeometry(0.9, 1.15, 0.7, 8).translate(0, 0.35, -48.5), IRON_L); put('brass', new THREE.TorusGeometry(0.92, 0.07, 8, 32).rotateX(Math.PI / 2).translate(0, 0.7, -48.5), GOLDM); cyl(0, -48.5, 1.0, 0.7, 0.7, { noCam: true });
  W.kiln = { pos: new V3(0, 2.2, -48.5), taken: false };
  halo(0, 2.2, -48.5, EMBER, 0.7);
  for (const [bx, bz, s] of [[-5.2, -51, 1], [5.4, -50.4, 0.9], [5.0, -44.2, 0.8]]) { put('metal', merge([box(1.3 * s, 0.5 * s, 0.7 * s, bx, 0.25 * s, bz), box(0.8 * s, 0.4 * s, 0.5 * s, bx, 0.7 * s, bz), box(1.7 * s, 0.3 * s, 0.8 * s, bx, 1.05 * s, bz)]), IRON_L); cyl(bx, bz, 0.7 * s, 1.2 * s, 1.2 * s, { noCam: true }); }
  well(-4.6, 0, -45);
  sign(-4.4, 3.4, -52.2, ['THE KILN HEART', 'Take it and you can burn white-hot', touch ? 'Tap HEAT. A burn costs 5 mass' : 'Press Q. A burn costs 5 mass'], '#ffb040', 0.5);
  deck(0, 0, -54.6, -64, 3.2);
  curtain(0, 0, -58.4, 3.2);
  sign(4.0, 3.2, -55.4, ['FIRE DOOR', 'It never goes out', 'Only something hotter walks through'], '#ffb040', -0.6);
  font(0.9, 0, -62.4, 1);

  // =====================================================================
  // 2. The slag gallery: two lanes, each plugged with slag
  // =====================================================================
  addRamp(0, 3.0, -64, 0, -72, -2, 0.8, { color: PLATE });
  deck(0, -2, -72, -89, 3.0);
  deck(6.5, -2, -72.4, -75.6, 10, { noRods: true });           // the cross-walk to the far lane
  deck(10, -2, -75.6, -92, 3.0);
  // one bulkhead crosses both lanes, with a plug in each opening
  slag(0, -2, -80, 3.0, { wl: 7, wr: 3.5 }); slag(10, -2, -80, 3.0, { wl: 3.5, wr: 7 });
  slag(10, -2, -85.5, 3.0, { wl: 3.5, wr: 7 });
  sign(-4.0, 1.2, -66.4, ['SLAG', 'Only a white-hot BALL breaks it', touch ? 'HEAT, then BALL, and keep rolling' : 'Q, then 3, and keep rolling'], '#ffb040', 0.6);
  line(0, -1.1, -82.5, 0, -1.1, -87, 3);
  { // the far lane ends in a cage with a core inside
    const x = 10, z0 = -86.2, z1 = -92, bars = [];
    for (let z = z0 - 0.4; z > z1; z -= 0.45) for (const sx of [-1, 1]) bars.push(box(0.08, 5, 0.08, x + sx * 1.5, 0.5, z));
    for (let bx = -1.5; bx <= 1.5; bx += 0.375) bars.push(box(0.08, 5, 0.08, x + bx, 0.5, z1));
    bars.push(box(3.2, 0.14, 5.9, x, 3.07, (z0 + z1) / 2), box(3.2, 0.14, 0.14, x, 0.6, z1), box(0.14, 0.14, 5.9, x - 1.5, 0.6, (z0 + z1) / 2), box(0.14, 0.14, 5.9, x + 1.5, 0.6, (z0 + z1) / 2));
    put('metal', merge(bars), IRON_L);
    for (const sx of [-1, 1]) addBox(x + sx * 1.6, 7.6, (z0 + z1) / 2, 0.2, 5.8, 9.6, { noMesh: true, noCam: true });
    addBox(x, 7.6, z1 - 0.1, 3.4, 0.2, 9.6, { noMesh: true, noCam: true }); addBox(x, 3.14, (z0 + z1) / 2, 3.4, 5.8, 0.14, { noMesh: true, noCam: true });
    core(10, -0.9, -89.6, 1.2); drop(10, -1.1, -77.5, true);
  }

  // =====================================================================
  // 3. The casting floor: cast a key, open the furnace door
  // =====================================================================
  checkpoint(0, -2, -91.5);
  // the floor is four slabs round a grate
  block(-2.35, -2, -101.2, 11.3, 24.4, 2.6); block(6.85, -2, -101.2, 2.3, 24.4, 2.6); block(4.5, -2, -96.4, 2.4, 14.8, 2.6); block(4.5, -2, -109.8, 2.4, 7.2, 2.6);
  { // the grate: only the liquid drips through, into a sump with one low drain
    const bars = []; for (let i = 0; i < 9; i++) bars.push(box(0.08, 0.1, 2.4, 3.42 + i * 0.27, -2.05, -105)); bars.push(box(2.4, 0.1, 0.1, 4.5, -2.05, -103.85), box(2.4, 0.1, 0.1, 4.5, -2.05, -106.15), box(2.4, 0.08, 0.08, 4.5, -2.07, -105));
    put('metal', merge(bars), IRON_L);
    W.colliders.push({ type: 'box', min: new V3(3.3, -2.2, -106.2), max: new V3(5.7, -2, -103.8), grate: true, noCam: true });
    deck(6.3, -6.4, -101.9, -108.1, 9.4, { noRods: true });
    put('glow', box(2.2, 0.02, 2.2, 4.5, -6.38, -105), C(0.5, 0.16, 0.02));
    const wall = (cx, cz, w, d, h = 1.8) => { put('matte', box(w, h, d, cx, -4.6 - h / 2, cz), brick, 0, 1); addBox(cx, -4.6, cz, w, d, h, { noMesh: true, noCam: true }); };
    wall(2.0, -105, 0.4, 5.6); wall(4.6, -102.2, 5.6, 0.4); wall(4.6, -107.8, 5.6, 0.4);
    wall(7.0, -105, 0.4, 5.6, 1.34);                                     // the drain: a slot under this wall
    for (let i = 0; i < 6; i++) put('glow', box(0.02, 0.18, 0.4, 7.21, -5.85, -107 + i * 0.8), AMBER);
    for (const [cx, cz, w, d] of [[10.9, -105, 0.2, 6.2], [9.1, -101.95, 3.8, 0.2], [9.1, -108.05, 3.8, 0.2]]) { put('metal', merge([box(w, 0.12, d, cx, -5.5, cz), box(w, 0.12, d, cx, -5.95, cz)]), IRON_L); addBox(cx, -5.4, cz, w, d, 1.0, { noMesh: true, noCam: true }); }
    for (const [px, pz] of [[10.9, -102], [10.9, -105], [10.9, -108], [7.3, -101.95], [7.3, -108.05]]) put('metal', box(0.12, 1.0, 0.12, px, -5.9, pz), IRON);
    core(3.3, -5.5, -103.5, 1.2);
    ingots(7.75, -6.4, -102.9, 1.2); ingots(7.7, -6.4, -107.0, 0.4);
    W.zones.ingot = { x: 7.7, y: -6.4, z: -105, r: 2.6 };
    line(8.8, -5.5, -103.4, 8.8, -5.5, -106.6, 3);
    sign(10.4, -4.2, -100.6, ['WAY BACK UP', 'The floor is a spring-jump high'], '#5fe0ff', -1.2);
  }
  const mouldA = mould(-5.2, -2, -103.2, 'key');
  sign(-1.4, 1.0, -93.2, ['THE MOULD', 'It takes liquid metal, white-hot', touch ? 'HEAT, then MELT into the slot' : 'Q, then hold SHIFT into the slot'], '#ffb040', 0.35);
  const doorA = door(0, -2, -114.1, 46);
  mouldA.onDone = { door: doorA }; mouldA.target.copy(doorA.lock);
  well(5.9, -2, -92.4);
  gob(1.5, -2, -100); gob(-1, -2, -108);
  sign(3.9, 1.2, -111.4, ['SLAG-GOBS', touch ? 'ATTACK knocks them flat' : 'F knocks them flat', 'White Heat melts them for mass'], '#d58cff', -0.3);
  ladle(-11.5, 1.5, -97, 1.5); ladle(12.5, 3.2, -106, 1.2);

  // =====================================================================
  // 4. Hammer row, and the rocker up to the high gantry
  // =====================================================================
  deck(0, -2, -113.4, -140.5, 3.5);
  checkpoint(0, -2, -117.4);
  hammer(0, -2, -122.5, { phase: 0 }); hammer(0, -2, -129, { phase: 0.95 }); hammer(0, -2, -135.5, { phase: 1.9 });
  sign(3.8, 1.0, -117.6, ['DROP-HAMMERS', 'The head shakes before it falls', 'Run on the lift'], '#ffb040', -0.6);
  core(0, 3.3, -132.25, 1.25); drop(0, -1.1, -125.75, true);
  deck(0.6, -2, -140.5, -147, 8.2);
  const hamR = hammer(3.0, -2, -144, { hw: 2.0, hd: 1.8, phase: 0.4, period: 3.2, noAnvil: true });
  rocker(-1.6, -2, -144, 3.0, hamR);
  sign(-4.6, 1.2, -141.2, ['THE ROCKER', 'The hammer strikes the far end', touch ? 'Sit on the plate as a SPRING' : 'Sit on the plate as a SPRING (2)'], '#5fe0ff', 0.7);
  deck(0, 7, -147.6, -153.5, 6.4);
  checkpoint(0, 7, -151.4);
  font(2.3, 7, -149.2, 1);

  // =====================================================================
  // 5. The chute: a long roll through two plugs, and a leap at the bottom
  // =====================================================================
  addRamp(0, 3.2, -153.5, 7, -193.5, -4, 0.9, { color: PLATE });
  const yAt = (z) => 7 - (-153.5 - z) * 0.275, tilt = -Math.atan2(11, 40), clen = Math.hypot(40, 11);
  for (const sx of [-1, 1]) { put('metal', box(0.18, 0.5, clen, sx * 1.69, -0.1, 0).rotateX(tilt).translate(0, 1.5, -173.5), IRON); put('glow', box(0.05, 0.03, clen, sx * 1.55, 0.03, 0).rotateX(tilt).translate(0, 1.5, -173.5), EDGE); }
  for (let z = -158; z > -192; z -= 8.5) for (const sx of [-1, 1]) tube(sx * 1.7, yAt(z), z, sx * 2.2, 60, z, 0.05, 'metal', IRON);
  slag(0, yAt(-171), -171, 3.2, { sink: 1 }); slag(0, yAt(-185), -185, 3.2, { sink: 1 });
  sign(4.4, 9.8, -152.2, ['THE CHUTE', 'Two plugs on the way down', 'Ignite at the top, roll, jump the gap'], '#ffb040', -0.6);
  drop(0, yAt(-162) + 0.9, -162, true); drop(0, yAt(-178) + 0.9, -178, true);
  deck(0, -4, -193.5, -197.5, 3.2);
  core(0, -1.6, -200.8, 1.4);
  deck(0, -5, -202.6, -225.2, 8.4);
  checkpoint(0, -5, -207.5);
  pool(-2.4, -5, -212, 1.7);
  sign(-5.2, -2.2, -209, ['QUENCH POOL', 'Plunge in white-hot', 'and your temper mends'], '#5fe0ff', 0.6);
  well(2.7, -5, -216.5);
  sign(5.2, -2.0, -221, ['THE STACK', 'Hot air only lifts hot metal', touch ? 'HEAT, jump, then JUMP again and hold' : 'Q, jump, then hold SPACE in mid-air'], '#ffb040', -0.6);

  // =====================================================================
  // 6. The stack: a chimney climbed as a white-hot balloon
  // =====================================================================
  const SX = 0, SZ = -231, SR = 5.0, SY0 = -5, SY1 = 23;
  {
    const N = 18, seg = TAU / N, inner = [], outer = [];
    const panel = (list, r, a0, y0, y1, inside) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, 3, Math.max(1, Math.round((y1 - y0) / 4)), true, Math.PI / 2 - a0 - seg, seg); if (inside) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); } g.translate(SX, (y0 + y1) / 2, SZ); list.push(ni(g)); };
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) * seg, front = Math.sin(a) > 0.93, back = Math.sin(a) < -0.93;   // the way in (+z, at the foot) and the way out (-z, at the top)
      const spans = front ? [[SY0 + 3.4, 44]] : back ? [[MOLTEN - 1, SY1], [SY1 + 4.2, 44]] : [[MOLTEN - 1, 44]];
      for (const [y0, y1] of spans) {
        panel(inner, SR - 1.0, i * seg, Math.max(y0, SY0 - 0.5), y1, true); panel(outer, SR + 0.55, i * seg, y0, y1, false);
        W.colliders.push({ type: 'cyl', x: SX + Math.cos(a) * SR, z: SZ + Math.sin(a) * SR, r: 1.0, min: new V3(SX + Math.cos(a) * SR - 1, y0, SZ + Math.sin(a) * SR - 1), max: new V3(SX + Math.cos(a) * SR + 1, Math.min(y1, 32), SZ + Math.sin(a) * SR + 1), noCam: true });
      }
    }
    put('matte', merge(inner), brick, 0, 1);
    // the outside skin is only drawn while you are outside it, so the camera can always see into the flue
    const shell = part(dyn, 'matte', merge(outer), brick, { rk: 1 }); W.stack = { x: SX, z: SZ, r: SR, shell };
    for (const y of [8, 17, 32, 44]) put('metal', new THREE.TorusGeometry(SR + 0.62, 0.16, 8, 48).rotateX(Math.PI / 2).translate(SX, y, SZ), IRON);
    // door frames: they also close off the cut ends of the hollow wall
    const frame = (y0, hgt, zs) => put('metal', merge([box(1.1, hgt, 1.9, SX - 2.55, y0 + hgt / 2, SZ + zs * 4.25), box(1.1, hgt, 1.9, SX + 2.55, y0 + hgt / 2, SZ + zs * 4.25), box(6.2, 0.7, 1.9, SX, y0 + hgt + 0.35, SZ + zs * 4.55), box(4.4, 0.16, 2.6, SX, y0 - 0.08, SZ + zs * 4.9)]), IRON);
    frame(SY0, 3.4, 1); frame(SY1, 4.2, -1);
    addBox(SX, SY0, SZ + 4.9, 4.4, 2.6, 0.6, { noMesh: true, noCam: true }); addBox(SX, SY1, SZ - 4.9, 4.4, 2.6, 0.6, { noMesh: true, noCam: true });
    // floor of the flue, with the burner that feeds it
    put('matte', new THREE.CylinderGeometry(SR - 0.2, SR - 0.2, 1.0, 36).translate(SX, SY0 - 0.515, SZ), brick, 0, 1); cyl(SX, SZ, SR, SY0, 1.2, { noCam: true });
    put('metal', new THREE.TorusGeometry(1.5, 0.12, 8, 32).rotateX(Math.PI / 2).translate(SX + 1.6, SY0 + 0.06, SZ), IRON_L); put('glow', new THREE.CircleGeometry(1.4, 28).rotateX(-Math.PI / 2).translate(SX + 1.6, SY0 + 0.03, SZ), C(1.3, 0.4, 0.05));
    halo(SX + 1.6, SY0 + 0.8, SZ, EMBER, 0.9);
    // baffles: half-floors that turn the climb into a zigzag, and give somewhere to land when a burn runs out
    const baffle = (y, side) => { put('metal', new THREE.CylinderGeometry(SR - 1.02, SR - 1.02, 0.4, 28, 1, false, side > 0 ? 0 : Math.PI, Math.PI).translate(SX + side * 0.3, y - 0.2, SZ), PLATE); put('glow', box(0.05, 0.03, 7.6, SX + side * 0.3, y + 0.012, SZ), EDGE); addBox(SX + side * 2.5, y, SZ, 4.4, 9, 0.4, { noMesh: true, noCam: true }); };
    baffle(5, -1); baffle(14, 1);
    line(SX - 2.6, 5.9, SZ - 1.5, SX - 2.6, 5.9, SZ + 1.5, 3); line(SX + 2.6, 14.9, SZ - 1.5, SX + 2.6, 14.9, SZ + 1.5, 3); drop(SX - 1.6, 5.9, SZ, true); drop(SX + 1.6, 14.9, SZ, true);
    // a balcony opposite the way out, with a core on it
    put('metal', merge([box(4.6, 0.3, 2.7, SX, SY1 - 0.15, SZ + 2.75), box(4.6, 0.5, 0.14, SX, SY1 - 0.45, SZ + 1.45)]), PLATE); put('glow', box(4.6, 0.03, 0.05, SX, SY1 + 0.012, SZ + 1.43), EDGE);
    addBox(SX, SY1, SZ + 2.75, 4.6, 2.7, 0.3, { noMesh: true, noCam: true });
    core(SX, SY1 + 1.2, SZ + 2.7, 1.3);
    put('metal', new THREE.CylinderGeometry(SR - 1.0, SR - 1.0, 0.3, 28).translate(SX, 31.2, SZ), SOOT);
    W.colliders.push({ type: 'cyl', x: SX, z: SZ, r: SR, min: new V3(SX - SR, 31, SZ - SR), max: new V3(SX + SR, 32, SZ + SR), noCam: true });
    const colMat = new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 22; i++) { const x = Math.random() * w, y = Math.random() * h, l = 30 + Math.random() * 70; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,190,110,0)'); gr.addColorStop(0.5, 'rgba(255,190,110,0.5)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(x, y, 2, l); g.fillRect(x, y - h, 2, l); } }, { repeat: true }), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, color: C(1.6, 0.8, 0.3) });
    colMat.map.repeat.set(4, 2);
    const colm = new THREE.Mesh(new THREE.CylinderGeometry(SR - 1.3, SR - 1.3, 30, 24, 1, true), colMat); colm.position.set(SX, SY0 + 15, SZ); dyn.add(colm);
    W.flues.push({ x: SX, z: SZ, r: SR - 1.05, y0: SY0 - 0.5, y1: SY1 + 1.3, colm, colMat, k: 0 });
  }

  // =====================================================================
  // 7. The gear works: cast a gear, and the ladle ferry runs
  // =====================================================================
  deck(0, 23, -236.2, -254, 10.4);
  checkpoint(0, 23, -238.6);
  const mouldB = mould(-3.4, 23, -249.4, 'gear');
  sign(4.4, 26.2, -238.6, ['THE GEAR TRAIN', 'One wheel is missing', 'Cast it, and the ferry runs'], '#ffb040', -0.55);
  gob(2.6, 23, -244.5); gob(1.4, 23, -250.4);
  well(3.8, 23, -241.2);
  { // the gear train on a frame beside the dock: the cast wheel drops into the gap
    put('metal', merge([box(0.3, 5.5, 0.3, 4.9, 25.75, -249.6), box(0.3, 5.5, 0.3, 4.9, 25.75, -253.4), box(0.3, 0.3, 4.1, 4.9, 28.4, -251.5)]), IRON);
    addGear(4.6, 27.3, -250.4, 0.9, 0.22, 'x', 0, {}); addGear(4.6, 25.2, -252.7, 1.15, 0.22, 'x', 0, {});
    W.gearTrain = W.gears.slice(-2); mouldB.target.set(4.6, 26.25, -251.62);
  }
  // the ferry: a lidded ladle on an overhead rail, rising as it crosses
  const FA = new V3(0, 23, -256.2), FB = new V3(0, 26, -282.2);
  {
    tube(0, FA.y + 6.6, FA.z + 3, 0, FB.y + 6.6, FB.z - 3, 0.12, 'metal', IRON_L);
    for (const z of [FA.z + 3, (FA.z + FB.z) / 2, FB.z - 3]) tube(0, lerp(FA.y, FB.y, (FA.z + 3 - z) / (FA.z - FB.z + 6)) + 6.6, z, 0, 60, z, 0.07, 'metal', IRON);
    const grp = new THREE.Group(); grp.position.copy(FA); dyn.add(grp);
    const pot = ladleGeo(); pot.scale(1.5, 1.0, 1.5).translate(0, -1.74, 0);
    part(grp, 'metal', merge([pot, new THREE.CylinderGeometry(1.86, 1.86, 0.14, 36).translate(0, -0.07, 0)]), IRON_L);
    part(grp, 'brass', new THREE.TorusGeometry(1.84, 0.07, 8, 48).rotateX(Math.PI / 2).translate(0, -0.02, 0), GOLDM);
    const rods = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, g = new THREE.CylinderGeometry(0.035, 0.035, 6.75, 6).translate(0, 3.3, 0); const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const k = 1 - p.getY(v) / 6.6; p.setX(v, p.getX(v) + Math.cos(a) * 1.7 * k); p.setZ(v, p.getZ(v) + Math.sin(a) * 1.7 * k); } g.computeVertexNormals(); rods.push(g); }
    rods.push(box(0.5, 0.36, 0.9, 0, 6.6, 0));
    part(grp, 'metal', merge(rods), IRON);
    grp.add(new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.03, 6, 48).rotateX(Math.PI / 2).translate(0, 0.012, 0), new THREE.MeshBasicMaterial({ color: EDGE.clone() })));
    const c = cyl(FA.x, FA.z, 1.86, FA.y, 0.5, { noCam: true });
    W.ferry = { a: FA, b: FB, pos: FA.clone(), grp, c, r: 1.86, active: false, u: 0, dir: 0, wait: 0 };
    mouldB.onDone = { ferry: true };
    // steady burners across the ferry's path: two to jump, one to flow under
    const fy = (z) => lerp(FA.y, FB.y, (FA.z - z) / (FA.z - FB.z));
    const bar = (z, h) => { jet(-2.6, fy(z) + h, z, 5.2, { steady: true, postY: fy(z) - 3 }); };
    bar(-263, 0.36); bar(-269.5, 1.0); bar(-269.5, 1.9); bar(-276, 0.36);
    for (const z of [-263, -269.5, -276]) { tube(-2.9, fy(z) - 3, z, -8, fy(z) - 3, z, 0.07, 'metal', IRON); tube(-8, fy(z) - 3, z, -8, 60, z, 0.07, 'metal', IRON); }
    core(0, fy(-272.6) + 4.3, -272.6, 1.3);
    sign(-4.6, 26.4, -252.6, ['THE FERRY', 'Jump the low flames', touch ? 'MELT under the high one' : 'Hold SHIFT under the high one'], '#5fe0ff', 0.6);
  }

  // =====================================================================
  // 8. The gauntlet: everything at once
  // =====================================================================
  deck(0, 26, -284.2, -290, 7.6);
  checkpoint(0, 26, -287);
  well(-2.5, 26, -287.4);
  deck(0, 26, -290, -314, 3.4);
  curtain(0, 26, -292.6, 3.4);
  press(0, 26, -296, -299.4, 3.4);
  hammer(0, 26, -304.6, { period: 2.4, phase: 0 }); hammer(0, 26, -309.9, { period: 2.4, phase: 1.2 });
  sign(4.8, 28.8, -288.4, ['THE GAUNTLET', 'Fire, the press, the hammers, the slag', 'One after another'], '#ffb040', -0.6);
  addRamp(0, 3.4, -314, 26, -326, 23, 0.8, { color: PLATE });
  slag(0, 24.25, -321, 3.4, { sink: 1.2 });
  drop(0, 26.9, -301.8, true); drop(0, 26.9, -307.25, true);
  font(0.9, 26, -312.6, 1);   // a tap before the last plug, so nobody is ever stranded between the fire door and the slag

  // =====================================================================
  // 9. The tap-hole terrace and the sector gate
  // =====================================================================
  drum(0, 23, -336, 10, 3.6);
  checkpoint(0, 23, -328.4);
  gob(-4.5, 23, -333); gob(4.5, 23, -334); gob(-2.8, 23, -341.5); gob(3.4, 23, -341.8);
  ladle(-13.5, 24, -338, 1.7); ladle(13.5, 26, -332, 1.4);
  ingots(-6.8, 23, -330.4, 0.3); ingots(6.8, 23, -330.4, -0.3);
  ring(0, 23.95, -333.5, 2.4, 8);

  // =====================================================================
  // The hall itself
  // =====================================================================
  {
    const X = 44, ZA = 15.5, ZB = -372, TOP = 62, SEG = 26, HH = TOP - MOLTEN + 3, HY = (TOP + MOLTEN - 3) / 2;
    for (let z = ZA; z > ZB; z -= SEG) {
      const zc = z - SEG / 2;
      for (const sx of [-1, 1]) {
        put('matte', new THREE.BoxGeometry(2, HH, SEG, 1, 8, 4).translate(sx * (X + 1), HY, zc), brick, 0, 1);
        put('metal', box(2.4, HH, 2.0, sx * (X - 0.6), HY, z), IRON);                                                         // buttress
        put('metal', box(1.2, 1.0, SEG, sx * (X - 0.5), 18, zc), IRON); put('metal', box(1.2, 1.0, SEG, sx * (X - 0.5), 40, zc), IRON);   // wall girders
        tube(sx * (X - 1.6), 9, z, sx * (X - 1.6), 9, z - SEG, 0.7, 'metal', SOOT);                                            // a fat pipe along the wall
        // tall slot windows letting in cold daylight
        put('glow', box(0.05, 13, 2.6, sx * (X - 0.02), 49, zc), COLD.clone().multiplyScalar(0.9)); put('metal', merge([box(0.3, 13.6, 0.2, sx * (X - 0.1), 49, zc), box(0.3, 0.2, 2.8, sx * (X - 0.1), 49, zc)]), IRON);
      }
      put('metal', merge([box(2 * X, 1.6, 1.2, 0, TOP - 2, z), box(1.0, 0.8, SEG, -15, TOP - 1.6, zc), box(1.0, 0.8, SEG, 15, TOP - 1.6, zc)]), IRON);
      put('glow', box(2 * X + 4, 1, SEG, 0, TOP + 0.5, zc), C(0.012, 0.008, 0.008));   // the roof: unlit, so it throws no shadow over the whole hall
    }
    // end walls
    put('matte', new THREE.BoxGeometry(2 * X + 4, HH, 2, 8, 6, 1).translate(0, HY, ZA + 1), brick, 0, 1);
    put('matte', new THREE.BoxGeometry(2 * X + 4, HH, 2, 8, 6, 1).translate(0, HY, ZB - 1), brick, 0, 1);
    put('glow', merge([new THREE.CircleGeometry(9, 40, 0, Math.PI).translate(0, 30, ZB + 0.05), box(18, 14, 0.02, 0, 23, ZB + 0.05)]), C(1.5, 0.46, 0.06));
    put('metal', new THREE.TorusGeometry(9.2, 0.6, 10, 40, Math.PI).translate(0, 30, ZB + 0.3), IRON); for (let i = -3; i <= 3; i++) put('metal', box(0.4, 24, 0.4, i * 2.4, 28 - Math.abs(i) * 0.6, ZB + 0.5), SOOT);
    // furnace mouths along the walls, some pouring into the sea
    let i = 0;
    for (let z = -6; z > ZB + 20; z -= 39) {
      const sx = i++ % 2 ? 1 : -1, y = -4 + ((i * 7) % 3) * 6;
      put('glow', merge([new THREE.CircleGeometry(3.2, 28, 0, Math.PI).rotateY(sx > 0 ? -Math.PI / 2 : Math.PI / 2).translate(sx * (X - 0.03), y + 1.5, z), box(0.02, 3, 6.4, sx * (X - 0.03), y, z)]), HOTC.clone().multiplyScalar(0.6));
      put('metal', new THREE.TorusGeometry(3.3, 0.3, 8, 28, Math.PI).rotateY(Math.PI / 2).translate(sx * (X - 0.2), y + 1.5, z), IRON);
      halo(sx * (X - 2), y + 1, z, EMBER, 2.2);
      if (i % 2) pourFall(sx * (X - 3.2), y - 1.5, z, 2.2);
    }
    // hanging ladles and chains for depth
    for (const [x, y, z, s] of [[-19, 6, -18, 2.2], [21, 10, -40, 2.6], [-24, 14, -78, 2.8], [22, 2, -128, 2.4], [-18, 12, -160, 2.6], [23, 16, -196, 3.0], [-22, 30, -262, 2.6], [20, 28, -300, 2.4], [-26, 20, -232, 2.2], [27, 34, -250, 2.0]]) ladle(x, y, z, s);
    for (const [x, z] of [[-9, -22], [10, -60], [-12, -126], [11, -168], [-10, -200], [12, -270], [-11, -306]]) chain(x, 30 + (Math.abs(z) % 9), 60, z, 0.09);
    // brick piers standing in the melt under the main floors
    for (const [x, top, z, r] of [[0, -3.2, -47.5, 5.2], [-2.3, -4.6, -101, 4.6], [0, -6.0, -214, 3.2], [0, 19.4, -336, 6]]) put('matte', new THREE.CylinderGeometry(r, r * 1.25, top - MOLTEN + 1, 24, 4).translate(x, (top + MOLTEN - 1) / 2, z), brick, 0, 1);
  }

  // ---------------------------------------------------------------- the molten sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(96, 420, 1, 1).rotateX(-Math.PI / 2), moltenMat({ gain: 0.62, scale: 0.1, fz: 0.03, fogK: FOGK * 0.45 }));
  sea.position.set(0, MOLTEN, -178); sea.frustumCulled = false; scene.add(sea);

  // ---------------------------------------------------------------- slag-gobs
  const gobGeo = (() => { const g = blob(0.5, 3, 0.2, 1.5, 0.82, 4.2); g.translate(0, 0.4, 0); return g; })();
  const gobEye = new THREE.SphereGeometry(0.085, 10, 8);
  W.mkGob = (i) => {
    const grp = new THREE.Group(); dyn.add(grp);
    const mat = slagMat({ scale: 3.2, seed: i * 2.7, glow: 1.2 }), body = new THREE.Mesh(gobGeo, mat); body.castShadow = true; grp.add(body);
    const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.6, 0.3) });
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(gobEye, eyeMat); e.position.set(sx * 0.17, 0.5, 0.4); e.scale.set(1, 1.35, 0.6); grp.add(e); }
    return { grp, body, mat, eyeMat };
  };

  // ---------------------------------------------------------------- finishing: props that need the shared materials
  let kilnProp = null; const smoke = [];
  const embers = { value: 600 };
  const finish = (M) => {
    MATS.metal = M.metalMat; MATS.matte = M.matteMat; MATS.brass = M.brass2;
    for (const f of later) f(); later.length = 0;
    // the Kiln Heart: a caged ember turning over its pedestal
    const g = new THREE.Group(); g.position.copy(W.kiln.pos); dyn.add(g);
    const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.0, 0.5) })); g.add(heart);
    const cage = new THREE.Group(); g.add(cage);
    const cageGeo = new THREE.TorusGeometry(0.5, 0.035, 8, 40);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(cageGeo, K.brassMat); r.rotation.set(i * 1.05, i * 0.7, 0); cage.add(r); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.haloTex, color: C(2.2, 0.9, 0.2), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(3.2); g.add(gl);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 7, 18, 1, true), new THREE.MeshBasicMaterial({ color: C(2.0, 0.8, 0.2), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 2; g.add(beam);
    kilnProp = { g, heart, cage };
    // smoke and heat haze lying over the melt
    for (let i = 0; i < 30; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.haloTex, color: i % 3 ? C(0.9, 0.3, 0.08) : C(0.35, 0.2, 0.16), transparent: true, opacity: 0.05 + 0.07 * R(), depthWrite: false, fog: false }));
      const s = 24 + R() * 30; sp.scale.set(s * 1.6, s * 0.55, 1); sp.position.set((R() - 0.5) * 80, MOLTEN + 2 + R() * 7, 10 - R() * 370); scene.add(sp);
      smoke.push({ sp, x0: sp.position.x, ph: R() * 6, sp0: 0.5 + R() });
    }
    // shafts of cold daylight from the high windows
    const shaftTex = canvasTex(64, 256, (cx, w, h) => { cx.clearRect(0, 0, w, h); const im = cx.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = 1 - Math.abs(x / (w - 1) * 2 - 1), a = Math.pow(u, 1.5) * (1 - y / h) * 235, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a; } cx.putImageData(im, 0, 0); });
    const shaftGeo = new THREE.PlaneGeometry(9, 58), shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, color: C(0.6, 0.75, 1.0), transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < 14; i++) { const sx = i % 2 ? 1 : -1, m = new THREE.Mesh(shaftGeo, shaftMat); m.position.set(sx * 27, 27, 2 - i * 26 - 13); m.rotation.set(0, 0, sx * 0.62); scene.add(m); }
    // embers rising off the melt
    const n = touch ? 700 : 1300, ep = new Float32Array(n * 3), es = new Float32Array(n);
    for (let i = 0; i < n; i++) { ep[i * 3] = (R() - 0.5) * 84; ep[i * 3 + 1] = R() * 62; ep[i * 3 + 2] = 14 - R() * 384; es[i] = R(); }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('seed', new THREE.BufferAttribute(es, 1));
    const em = new THREE.Points(eg, new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime, uScale: embers, uY0: { value: MOLTEN } }, vertexShader: EMBER_VERT, fragmentShader: EMBER_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    em.frustumCulled = false; scene.add(em);
    if (W.motes) W.motes.visible = false;
  };
  W.setEmberScale = (s) => { embers.value = s; };
  const update = (dt, t, focus) => {
    W.waterPos.set(focus.x, -900, focus.z);
    for (const j of W.jets) { j.mesh.visible = j.k > 0.02; j.mat.uniforms.uK.value = j.k; j.mesh.scale.x = j.len * (0.35 + 0.65 * j.k); }
    for (const c of W.curtains) c.mat.uniforms.uK.value = 1 - 0.8 * c.part;
    for (const h of W.hammers) { h.grp.position.y = h.y + h.off + (h.state === 'warn' ? Math.sin(t * 80) * 0.035 : 0); const w = h.state === 'warn' ? 1 : h.state === 'drop' || h.state === 'down' ? 0.6 : 0.1; h.face.material.color.setRGB(1.9 * w + 0.08, 0.95 * w * (h.state === 'warn' ? 0.45 : 1) + 0.03, 0.05); }
    for (const r of W.rockers) { r.grp.rotation.z = r.dir * (0.09 - 0.2 * r.k); const p = 0.6 + 0.4 * Math.sin(t * 4); r.ringM.material.color.setRGB(0.25 * p, 1.25 * p, 1.1 * p); }
    for (const s of W.slags) s.mesh.visible = !s.broken;
    for (const d of W.doors) { d.k += ((d.open ? 1 : 0) - d.k) * Math.min(1, dt * 1.4); d.grp.position.y = d.y + (d.dh + 0.4) * d.k; const p = d.open ? 0.12 : 0.7 + 0.3 * Math.sin(t * 3); d.hole.material.color.setRGB(2.6 * p, 0.85 * p, 0.12 * p); }
    for (const m of W.moulds) { const k = m.done ? 0.22 : m.t >= 0 ? Math.min(1, m.t / 0.9) : 0.05 + 0.03 * Math.sin(t * 2); m.winMat.color.setRGB(3.2 * k, 1.7 * k * k + 0.03, 0.4 * k * k); }
    const fe = W.ferry; fe.grp.position.copy(fe.pos); fe.grp.rotation.z = Math.sin(t * 1.3) * 0.01 * (fe.dir ? 1 : 0.3);
    for (const f of W.flues) { f.colMat.opacity = 0.08 + 0.34 * f.k; f.colMat.map.offset.y = -t * (0.5 + 1.2 * f.k); f.colm.rotation.y = t * 0.3; }
    W.stack.shell.visible = Math.hypot(focus.x - W.stack.x, focus.z - W.stack.z) > W.stack.r + 0.3 || focus.y > 33;
    if (kilnProp) { kilnProp.g.visible = !W.kiln.taken; kilnProp.g.position.y = W.kiln.pos.y + Math.sin(t * 1.7) * 0.1; kilnProp.cage.rotation.set(t * 0.9, t * 1.3, 0); kilnProp.heart.rotation.y = -t * 2; kilnProp.heart.scale.setScalar(1 + 0.12 * Math.sin(t * 6)); }
    for (const f of smoke) f.sp.position.x = f.x0 + Math.sin(t * 0.05 * f.sp0 + f.ph) * 9;
  };
  const reset = () => {
    W.kiln.taken = false;
    for (const s of W.slags) { s.broken = false; s.c.off = false; s.cd = 0; }
    for (const d of W.doors) { d.open = false; d.k = 0; d.c.off = false; }
    for (const m of W.moulds) { m.done = false; m.t = -1; m.fly = -1; m.item.visible = false; }
    for (const g of W.gearTrain) g.speed = 0;
    const fe = W.ferry; fe.active = false; fe.u = 0; fe.dir = 0; fe.wait = 0; fe.pos.copy(fe.a); fe.c.x = fe.a.x; fe.c.z = fe.a.z; fe.c.min.set(fe.a.x - fe.r, fe.a.y - 0.5, fe.a.z - fe.r); fe.c.max.set(fe.a.x + fe.r, fe.a.y, fe.a.z + fe.r);
    for (const h of W.hammers) { h.off = h.lift; h.state = 'up'; }
    for (const c of W.curtains) { c.c.off = false; c.part = 0; }
  };
  return { finish, update, reset };
}
