// The Quicksilver Hall: the room between the sectors. A round chrome floor under an open ribbed dome, floating in
// Sector 1's nebula. A crucible in the roof pours a thread of quicksilver into a pool at the centre; channels in the
// floor carry it out to four great rings, and each ring holds a mirror of liquid metal that shows the sector behind it.
// A sector you have not earned yet is frozen over with black iron and barred; finishing the one before it melts the seal.
// This file only builds the place. Who may enter what, and what happens when you step in, is decided in main.js.
import * as THREE from 'three';
import { FinishTile, topFinish } from './surfaces.js';
import { PREVIEWS } from './previews.js';

const NOISE2 = `float rh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p + 19.19); return fract(p.x * p.y * 43.7); }
float rn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return rn(p) * 0.55 + rn(p * 2.1 + 3.7) * 0.3 + rn(p * 4.3 + 9.1) * 0.15; }`;
// what quicksilver looks like: a mirror of the live reflection probe, the same recipe as the droplets
const MERC = `vec3 merc(vec3 N, vec3 V, samplerCube env, vec3 sun){
  float ndv = clamp(dot(N, V), 0.0, 1.0), fres = pow(1.0 - ndv, 4.0); vec3 R = reflect(-V, N);
  vec3 e = mix(textureLod(env, R, 0.0).rgb, textureLod(env, R, 2.5).rgb, 0.3); e = mix(e, e * e * 1.5, 0.55);
  vec3 col = e * mix(vec3(0.8, 0.85, 0.92), vec3(1.0), fres);
  float nh = max(dot(N, normalize(sun + V)), 0.0);
  col += vec3(1.0, 0.97, 0.9) * (pow(nh, 480.0) * 8.0 + pow(nh, 36.0) * 0.1);
  return col + vec3(0.05, 0.12, 0.2) * fres + vec3(0.015, 0.03, 0.045); }`;
const W_VERT = 'varying vec2 vUv; varying vec3 vWP; varying vec3 vWN; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }';
// The mirror in a ring. Open: the sector's picture seen through a skin of liquid metal that swells and ripples, and shifts
// a little as you walk past, like a window. Sealed: a crust of black iron with the picture only just showing through the
// cracks. uSeal runs from 1 (sealed) to 0 (open): the crust melts from the middle outwards behind a white-hot edge.
const FILM_FRAG = `precision highp float; varying vec2 vUv; varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uTex0, uTex1; uniform samplerCube uEnv; uniform float uTime, uSeal, uMould, uPhase, uHit, uPics; uniform vec3 uCol, uSun;
${NOISE2}
${MERC}
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p);
  float side = gl_FrontFacing ? 1.0 : -1.0;
  vec3 N = normalize(vWN) * side, V = normalize(cameraPosition - vWP), T = normalize(cross(vec3(0.0, 1.0, 0.0), N));
  float sw = fb(p * 2.2 + vec2(uTime * 0.11, -uTime * 0.07));
  float ring = sin(r * 17.0 - uTime * 1.7 + sw * 4.0) + uHit * 3.0 * sin(r * 26.0 - uTime * 14.0);
  vec2 warp = (vec2(fb(p * 3.1 + uTime * 0.13), fb(p * 3.1 + 7.3 - uTime * 0.1)) - 0.5) * 0.05 + p * ring * 0.006;
  vec2 uv = (vUv - 0.5) * vec2(side, 1.0) * 0.8 + 0.5 + warp + vec2(-dot(V, T) * side, -V.y) * 0.075;
  float cyc = uTime * 0.09 + uPhase, ph = fract(cyc), mk = smoothstep(0.84, 1.0, ph) * uPics;
  vec3 a = texture2D(uTex0, uv).rgb, b = texture2D(uTex1, uv).rgb;
  vec3 img = mod(floor(cyc), 2.0) > 0.5 ? mix(b, a, mk) : mix(a, b, mk);
  img = pow(img, vec3(1.3)) * 1.3; img = mix(vec3(dot(img, vec3(0.3, 0.59, 0.11))), img, 1.2);
  vec3 Np = normalize(N + T * warp.x * 7.0 + vec3(0.0, 1.0, 0.0) * warp.y * 7.0);
  vec3 sheen = merc(Np, V, uEnv, uSun);
  float fres = pow(1.0 - clamp(dot(Np, V), 0.0, 1.0), 3.0);
  vec3 col = mix(img, sheen, 0.05 + 0.42 * fres);
  float rim = smoothstep(0.78, 0.99, r);
  col = mix(col, sheen * 1.1 + uCol * 0.3, rim * 0.8);
  col += uCol * 0.045 * (0.5 + 0.5 * ring) * smoothstep(0.25, 1.0, r) + vec3(1.2) * uHit * smoothstep(0.5, 0.0, abs(ring)) * 0.25;
  float n = fb(p * 3.0 + 11.0), n2 = fb(p * 9.0 + 3.0), n3 = fb(p * 2.4 + 5.0), crack = smoothstep(0.04, 0.0, abs(n3 - 0.47)), gap = smoothstep(0.5, 0.44, n3);
  vec3 iron = vec3(0.035, 0.036, 0.046) * (0.5 + 1.2 * n) + vec3(0.08, 0.09, 0.11) * pow(n2, 3.0);
  iron += vec3(0.5, 0.55, 0.7) * pow(max(dot(reflect(-V, N), uSun), 0.0), 12.0) * 0.1;
  vec3 shut = mix(iron, img * 0.42 * (0.8 + 0.2 * sin(uTime * 0.9 + n * 7.0)) + uCol * 0.015, gap * 0.9) + uCol * crack * 0.2 * (0.6 + 0.4 * sin(uTime * 1.5 + n * 9.0));
  if (uMould > 0.5) { // not a mirror yet: a sand mould with the runners still glowing
    float sp = abs(sin(atan(p.y, p.x) * 3.0)), run = smoothstep(0.035, 0.0, abs(r - 0.66)) + smoothstep(0.03, 0.0, abs(r - 0.3)) + smoothstep(0.05, 0.0, sp) * step(0.3, r) * step(r, 0.66);
    vec3 sand = vec3(0.075, 0.058, 0.05) * (0.55 + 0.9 * n2) * (0.7 + 0.5 * n);
    col = sand + vec3(2.6, 0.75, 0.1) * run * (0.45 + 0.4 * sin(uTime * 1.2 + r * 9.0)) * (0.6 + 0.6 * n);
  } else {
    float d = r + (n - 0.5) * 0.35 - (1.0 - uSeal) * 1.5, live = step(0.001, uSeal);
    col = mix(col, shut, smoothstep(0.0, 0.06, d) * live);
    col += (vec3(3.0, 1.7, 0.6) + uCol) * smoothstep(0.15, 0.0, abs(d)) * live * step(uSeal, 0.999);
  }
  gl_FragColor = vec4(col, smoothstep(1.0, 0.975, r)); }`;
const POOL_FRAG = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform samplerCube uEnv; uniform float uTime; uniform vec3 uPlayer, uSun;
${NOISE2}
${MERC}
void main(){
  vec2 p = vWP.xz; float r = length(p);
  vec2 g = cos(r * 9.0 - uTime * 5.0) * 0.2 * exp(-r * 0.5) * p / max(r, 0.05);
  vec2 q = p - uPlayer.xz; float rq = length(q), near = smoothstep(0.7, 0.2, abs(uPlayer.y - vWP.y));
  g += cos(rq * 11.0 - uTime * 7.0) * 0.22 * exp(-rq * 0.9) * near * q / max(rq, 0.05);
  g += (vec2(fb(p * 1.3 + uTime * 0.2), fb(p * 1.3 + 5.0 - uTime * 0.17)) - 0.5) * 0.07;
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = normalize(cameraPosition - vWP);
  vec3 col = merc(N, V, uEnv, uSun) * (1.0 - 0.45 * smoothstep(0.86, 1.0, length(vUv - 0.5) * 2.0));
  gl_FragColor = vec4(col, 1.0); }`;
const STREAM_VERT = `uniform float uTime; varying vec3 vWP; varying vec3 vWN; varying vec2 vUv;
void main(){ vUv = uv; vec3 p = position; float k = 1.0 + 0.22 * sin(p.y * 2.6 + uTime * 11.0) + 0.12 * sin(p.y * 6.1 + uTime * 17.0);
  p.xz *= k; p.x += 0.025 * sin(p.y * 0.9 + uTime * 3.0); p.z += 0.02 * cos(p.y * 1.1 + uTime * 2.3);
  vec4 wp = modelMatrix * vec4(p, 1.0); vWP = wp.xyz; vWN = normalize(mat3(modelMatrix) * vec3(normal.x, 0.0, normal.z)); gl_Position = projectionMatrix * viewMatrix * wp; }`;
const STREAM_FRAG = `precision highp float; varying vec3 vWP; varying vec3 vWN; uniform samplerCube uEnv; uniform vec3 uSun;
${MERC}
void main(){ gl_FragColor = vec4(merc(normalize(vWN), normalize(cameraPosition - vWP), uEnv, uSun), 1.0); }`;
// a channel in the floor: empty and dark, or running with quicksilver up to uFill of its length (0 at the pool, 1 at the ring)
const CHAN_FRAG = `precision highp float; varying vec2 vUv; uniform float uTime, uFill; uniform vec3 uCol;
${NOISE2}
void main(){
  float across = smoothstep(0.5, 0.3, abs(vUv.x - 0.5)), fill = smoothstep(uFill + 0.015, uFill - 0.015, vUv.y) * step(0.001, uFill);
  float flow = fb(vec2(vUv.x * 3.0, vUv.y * 46.0 - uTime * 3.2));
  vec3 q = (vec3(0.3, 0.34, 0.42) + uCol * 0.1) * (0.5 + 1.0 * flow) * (0.5 + 0.5 * across);
  vec3 col = mix(vec3(0.012, 0.013, 0.02), q, fill * across);
  col += (uCol + vec3(1.5)) * smoothstep(0.035, 0.0, abs(vUv.y - uFill)) * step(0.002, uFill) * step(uFill, 0.998) * across;
  gl_FragColor = vec4(col, 1.0); }`;

export const HALL = { R: 15.4, RP: 12, RY: 2.45, RR: 2.16 };

export function buildHub(K) {
  const { W, scene, put, prep, cyl, tube, sign, checkpoint, addGear, canvasTex, C, V3, TAU, mergeGeometries, SUN, COL } = K;
  const { RP, RY } = HALL, RH = 17, RING = 2.38;
  W.spawn.set(0, 0, 9.5); W.goal.set(0, -500, 0); W.killY = -60; W.coresNeeded = 99; W.waterPos.set(0, -900, 0);
  checkpoint(0, 0, 9.5);
  const DARK = C(0.1, 0.11, 0.17), MID = C(0.19, 0.21, 0.31), LIGHT = C(0.6, 0.66, 0.8), IRON = C(0.15, 0.165, 0.24), BR = COL.BRASS;
  const dyn = new THREE.Group(); scene.add(dyn);
  const ni = (g) => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; };
  const flatRing = (r0, r1, y, seg = 96, a0 = 0, da = TAU) => new THREE.RingGeometry(r0, r1, seg, 1, a0, da).rotateX(-Math.PI / 2).translate(0, y, 0);
  const later = [], MATS = {};
  const part = (parent, kind, g, col) => { const m = new THREE.Mesh(g, undefined); m.castShadow = true; m.receiveShadow = true; parent.add(m); later.push(() => { m.geometry = prep(g, col, 0, 0, kind); m.material = MATS[kind]; }); return m; };

  // ---------------------------------------------------------------- the floor: an inlaid chrome dial
  cyl(0, 0, RH, 0, 0.6);
  put('metal', topFinish(flatRing(0.01, 3.66, 0),FinishTile.DIAL,0,0,7.32,7.32), DARK);
  put('brass', flatRing(3.66, 4.02, 0), BR);
  for (let i = 0; i < 20; i++) put('metal', flatRing(4.02, 9.2, 0, 5, i / 20 * TAU, TAU / 20), i % 2 ? MID : IRON);
  put('brass', flatRing(9.2, 9.4, 0), BR);
  for (let i = 0; i < 40; i++) put('metal', flatRing(9.4, 14.7, 0, 3, (i + 0.5) / 40 * TAU, TAU / 40), i % 2 ? IRON : DARK);
  put('brass', flatRing(14.7, 14.9, 0), BR);
  put('metal', flatRing(14.9, RH, 0), MID);
  put('metal', new THREE.CylinderGeometry(RH, RH, 0.6, 96, 1, true).translate(0, -0.3, 0), IRON);
  put('metal', new THREE.CylinderGeometry(RH - 0.25, 7, 5, 72, 1, true).translate(0, -3.1, 0), DARK);
  put('metal', new THREE.CylinderGeometry(7, 4.2, 2.4, 48).translate(0, -6.8, 0), IRON);
  addGear(0, -5.4, 0, 10.5, 0.55, 'y', 0.06, { far: true, teeth: 44 });
  addGear(0, -8.3, 0, 6, 0.5, 'y', -0.11, { far: true, teeth: 26 });

  // ---------------------------------------------------------------- pillars, rail and the ribbed dome
  const DEG = Math.PI / 180, pol = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
  for (let i = 0; i < 10; i++) {
    const a = i * 36 * DEG, [x, z] = pol(16.25, a), [x1, z1] = pol(3.4, a), [xc, zc] = pol(15.2, a);
    if (i !== 5) {   // no pillar behind the way in: that is where the camera stands
      put('metal', new THREE.CylinderGeometry(0.4, 0.48, 10, 24).translate(x, 5.4, z), LIGHT);
      put('brass', new THREE.CylinderGeometry(0.62, 0.74, 0.5, 24).translate(x, 0.25, z), BR);
      put('brass', new THREE.CylinderGeometry(0.72, 0.46, 0.55, 24).translate(x, 10.2, z), BR);
      put('glow', new THREE.CylinderGeometry(0.43, 0.43, 0.06, 20, 1, true).translate(x, 9.6, z), C(0.25, 0.9, 1.4));
    }
    put('metal', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(x, 10.6, z), new V3(xc, 17.8, zc), new V3(x1, 18.6, z1)), 26, 0.19, 8, false), MID);
  }
  put('metal', new THREE.TorusGeometry(16.25, 0.4, 12, 120).rotateX(Math.PI / 2).translate(0, 10.6, 0), IRON);
  put('glow', new THREE.TorusGeometry(15.8, 0.045, 6, 120).rotateX(Math.PI / 2).translate(0, 10.35, 0), C(0.22, 0.8, 1.25));
  put('metal', new THREE.TorusGeometry(12.5, 0.13, 8, 96).rotateX(Math.PI / 2).translate(0, 16.15, 0), LIGHT);
  put('brass', new THREE.TorusGeometry(3.4, 0.3, 12, 64).rotateX(Math.PI / 2).translate(0, 18.6, 0), BR);
  put('metal', new THREE.TorusGeometry(16.7, 0.11, 8, 120).rotateX(Math.PI / 2).translate(0, 0.95, 0), LIGHT);
  for (let i = 0; i < 40; i++) { const [x, z] = pol(16.7, (i + 0.5) / 40 * TAU); put('metal', new THREE.CylinderGeometry(0.06, 0.07, 0.95, 8).translate(x, 0.47, z), IRON); }
  // the crucible in the roof, and the thread of quicksilver it pours
  put('brass', new THREE.CylinderGeometry(1.9, 0.34, 2.4, 44).translate(0, 16.7, 0), BR);
  put('brass', new THREE.TorusGeometry(1.9, 0.13, 10, 48).rotateX(Math.PI / 2).translate(0, 17.9, 0), BR);
  put('metal', new THREE.CylinderGeometry(0.34, 0.2, 0.7, 20).translate(0, 15.15, 0), IRON);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; tube(Math.cos(a) * 1.9, 17.9, Math.sin(a) * 1.9, Math.cos(a) * 3.3, 18.6, Math.sin(a) * 3.3, 0.07, 'metal', LIGHT); }
  const env = (o = {}) => ({ uTime: W.uTime, uEnv: W.uEnv, uSun: { value: SUN }, ...o });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.68, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: env({ uPlayer: W.uPlayer }), vertexShader: W_VERT, fragmentShader: POOL_FRAG }));
  pool.position.y = 0.035; dyn.add(pool);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 14.8, 14, 40, true), new THREE.ShaderMaterial({ uniforms: env(), vertexShader: STREAM_VERT, fragmentShader: STREAM_FRAG }));
  stream.position.y = 7.4; dyn.add(stream);

  // ---------------------------------------------------------------- the four rings
  const DEFS = [
    { n: 1, a: -54, col: C(0.45, 1.25, 2.2), css: '#7fe6ff', name: 'Galactic Nebula' },
    { n: 2, a: -18, col: C(2.3, 1.5, 0.42), css: '#ffd35a', name: 'Resonant Chime-Spires' },
    { n: 3, a: 18, col: C(2.6, 0.85, 0.16), css: '#ff9a4a', name: 'The Crucible' },
    { n: 4, a: 54, col: C(0.75, 0.85, 1.1), css: '#b9c6e6', name: 'Unforged', mould: true },
  ];
  const loader = new THREE.TextureLoader(), blankTex = new THREE.DataTexture(new Uint8Array([20, 20, 28, 255]), 1, 1); blankTex.needsUpdate = true;
  const pic = (url) => { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; return t; };
  const numTex = (txt) => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 96px "Saira Condensed", "Arial Narrow", sans-serif'; g.fillText(txt, w / 2, h / 2 + 6); });
  const filmGeo = new THREE.CircleGeometry(HALL.RR, 72), chanGeo = new THREE.PlaneGeometry(0.46, 7.5).rotateX(-Math.PI / 2), numGeo = new THREE.PlaneGeometry(0.86, 0.86);
  const portals = [];
  for (const d of DEFS) {
    const a = d.a * DEG, [x, z] = pol(RP, a), nx = -Math.sin(a), nz = Math.cos(a);
    const st = (g) => g.rotateY(-a).translate(x, 0, z);   // from the ring's own frame (mirror in XY, +Z towards the pool) into the hall
    put('metal', st(new THREE.TorusGeometry(RING, 0.3, 20, 80).translate(0, RY, 0)), d.mould ? C(0.2, 0.15, 0.13) : IRON);
    put('brass', st(new THREE.TorusGeometry(HALL.RR - 0.02, 0.075, 10, 80).scale(1, 1, 3.2).translate(0, RY, 0)), BR);
    if (!d.mould) for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const b = (i + 0.5) / 16 * TAU; put('brass', st(new THREE.SphereGeometry(0.085, 10, 6).translate(Math.cos(b) * RING, RY + Math.sin(b) * RING, s * 0.3)), BR); }
    for (const s of [-1, 1]) {
      put('metal', st(new THREE.BoxGeometry(1.15, 0.8, 1.7).translate(s * 2.3, 0.4, 0)), DARK);
      put('brass', st(new THREE.BoxGeometry(1.25, 0.1, 1.8).translate(s * 2.3, 0.82, 0)), BR);
      cyl(x + Math.cos(a) * s * 2.3, z + Math.sin(a) * s * 2.3, 0.75, 0.87, 0.87, { noCam: true });
      put('brass', st(new THREE.BoxGeometry(0.07, 0.05, 7.5).translate(s * 0.27, 0.025, 4.3)), BR);
    }
    put('brass', st(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 36).rotateX(Math.PI / 2).translate(0, RY + RING + 0.72, 0)), BR);
    put('metal', st(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 36).rotateX(Math.PI / 2).translate(0, RY + RING + 0.72, 0)), DARK);
    if (d.mould) {   // still on its casting frame: props, and a flask of sand round the foot
      for (const s of [-1, 1]) { const b = new V3(s * 3.4, 0, 1.6).applyAxisAngle(new V3(0, 1, 0), -a), t = new V3(s * 1.7, RY + 1.4, 0.2).applyAxisAngle(new V3(0, 1, 0), -a); tube(x + b.x, 0, z + b.z, x + t.x, t.y, z + t.z, 0.09, 'metal', LIGHT); }
      put('metal', st(new THREE.BoxGeometry(5.4, 0.55, 1.1).translate(0, 0.27, -0.2)), C(0.24, 0.17, 0.12));
    }
    const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = -a; dyn.add(grp);
    const pics = d.mould ? [] : (PREVIEWS[d.n] || []).map(pic);
    const film = new THREE.Mesh(filmGeo, new THREE.ShaderMaterial({
      uniforms: env({ uTex0: { value: pics[0] || blankTex }, uTex1: { value: pics[1] || pics[0] || blankTex }, uPics: { value: pics.length > 1 ? 1 : 0 }, uSeal: { value: 1 }, uMould: { value: d.mould ? 1 : 0 }, uPhase: { value: d.n * 0.37 }, uHit: { value: 0 }, uCol: { value: d.col } }),
      vertexShader: W_VERT, fragmentShader: FILM_FRAG, side: THREE.DoubleSide, transparent: true }));
    film.position.y = RY; grp.add(film);
    const chan = new THREE.Mesh(chanGeo, new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime, uFill: { value: 0 }, uCol: { value: d.col } }, vertexShader: W_VERT, fragmentShader: CHAN_FRAG }));
    chan.position.set(0, 0.012, 4.3); grp.add(chan);
    const nt = numTex(d.mould ? '?' : String(d.n)), numMat = new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false, color: new THREE.Color(0.3, 0.3, 0.35) });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(numGeo, numMat); m.position.set(0, RY + RING + 0.72, s * 0.18); if (s < 0) m.rotation.y = Math.PI; grp.add(m); }
    // the lock: an iron cross with a boss at its centre, on both faces of the mirror
    let bars = null;
    if (d.n > 1 && !d.mould) {
      bars = new THREE.Group(); bars.position.y = RY; grp.add(bars);
      for (const s of [-1, 1]) {
        const g = mergeGeometries([ni(new THREE.BoxGeometry(0.3, 4.72, 0.13).rotateZ(Math.PI / 4)), ni(new THREE.BoxGeometry(0.3, 4.72, 0.13).rotateZ(-Math.PI / 4)), ni(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 28).rotateX(Math.PI / 2)), ni(new THREE.TorusGeometry(0.62, 0.07, 8, 28))]);
        part(bars, 'metal', g, C(0.09, 0.095, 0.13)).position.z = s * 0.2;
      }
    }
    const lines = [`SECTOR ${d.n} · ${d.name.toUpperCase()}`, '', ''];
    sign(x + nx * 0.05, RY + RING + 2.25, z + nz * 0.05, lines, d.css, -a);
    const sg = W.signs[W.signs.length - 1]; sg.mesh.scale.setScalar(0.82);
    portals.push({ n: d.n, name: d.name, a, x, z, nx, nz, col: d.col, css: d.css, mould: !!d.mould, open: false, k: 1, fill: 0, anim: -1, hit: 0, film, chan, numMat, bars, grp, lines, sg, glow: null });
  }

  const DUR = 3.3;
  W.hub = {
    R: HALL.R, portals, unsealT: DUR,
    // put a ring in its state at once (no show)
    set(n, open) { const p = portals[n - 1]; if (!p || p.mould) return; p.open = !!open; p.anim = -1; p.k = open ? 0 : 1; p.fill = open ? 1 : 0; },
    // start the show: quicksilver runs down the channel, the lock spins off, the crust melts
    unseal(n) { const p = portals[n - 1]; if (!p || p.mould) return 0; p.open = true; p.anim = 0; p.k = 1; p.fill = 0; return DUR; },
    label(n, l1, l2) { const p = portals[n - 1]; if (!p || (p.lines[1] === l1 && p.lines[2] === l2)) return; p.lines[1] = l1; p.lines[2] = l2; p.sg.tex.userData.redraw(); },
    ripple(n) { const p = portals[n - 1]; if (p) p.hit = 1; },
  };

  const finish = (M) => {
    MATS.metal = M.metalMat; MATS.brass = M.brass2;
    for (const f of later) f(); later.length = 0;
    const glowGeo = new THREE.PlaneGeometry(7.5, 5.2).rotateX(-Math.PI / 2);
    for (const p of portals) {
      p.glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ map: M.haloTex, color: p.col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      p.glow.position.set(0, 0.02, 2.3); p.glow.renderOrder = 2; p.grp.add(p.glow);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.haloTex, color: C(0.6, 0.8, 1.1), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(2.2); sp.position.set(0, 0.25, 0); dyn.add(sp);
    if (W.motes) { W.motes.position.z = 110; }   // the drifting motes are laid out along a sector's length; bring them round the hall
  };
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const update = (dt, t) => {
    for (const p of portals) {
      if (p.anim >= 0) {
        p.anim += dt; const u = p.anim;
        p.fill = ease(u / 1.2); p.k = 1 - ease((u - 1.0) / (DUR - 1.2));
        if (u >= DUR) { p.anim = -1; p.k = 0; p.fill = 1; }
      }
      p.hit = Math.max(0, p.hit - dt * 1.6);
      const U = p.film.material.uniforms; U.uSeal.value = p.k; U.uHit.value = p.hit; p.chan.material.uniforms.uFill.value = p.fill;
      const lit = p.mould ? 0.16 : 1 - p.k;
      if (p.glow) p.glow.material.opacity = (p.mould ? 0.03 : 0.085 * lit + 0.01) * (0.85 + 0.15 * Math.sin(t * 1.3 + p.n));
      const w = p.mould ? 0.35 + 0.15 * Math.sin(t * 1.2) : 0.12 + 0.88 * lit;
      p.numMat.color.setRGB(0.25 + p.col.r * 0.8 * w, 0.25 + p.col.g * 0.8 * w, 0.28 + p.col.b * 0.8 * w);
      if (p.bars) { const b = p.anim >= 0 ? ease((p.anim - 0.75) / 0.95) : p.open ? 1 : 0; p.bars.visible = b < 0.995; p.bars.rotation.z = b * 2.4; p.bars.scale.setScalar(Math.max(0.001, 1 - b)); }
    }
  };
  const reset = () => {};
  return { finish, update, reset };
}
