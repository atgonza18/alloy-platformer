// The last reach of the Quench Gardens: water curtains the Ripple parts, geysers it wakes, a court of bells it rings,
// and five small secrets on islands off the main path.
import { Vector2, Vector3, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ConeGeometry,
  PlaneGeometry, CircleGeometry, LatheGeometry, AdditiveBlending, DoubleSide, mergeGeometries } from './lib.js';

const VERT = 'varying vec3 vWP; varying vec2 vUv; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }';
const COLUMN = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform float uTime, uK;
float rh(vec2 p){p=fract(p*vec2(.3183,.3678));p+=dot(p,p+19.19);return fract(p.x*p.y*43.7);}
float rn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}
void main(){
  float a = vUv.x * 9.0, y = vUv.y, s = y * 3.2 - uTime * 5.4;
  float n = rn(vec2(a, s)) * .5 + rn(vec2(a * 2.7 + 3., s * 2.1)) * .32 + rn(vec2(a * 6.1, s * 4.3)) * .18;
  float top = smoothstep(1., .55, y + (n - .5) * .9);
  float white = smoothstep(.36, .68, n + .22 * y);
  vec3 col = mix(vec3(.05, .4, .46), vec3(1.05, 1.2, 1.22), white) * (.75 + .5 * n);
  float al = top * mix(.45, .95, white) * uK;
  if (al < .01) discard; gl_FragColor = vec4(col, al); }`;
// A sheet of falling water that a wave splits down the middle. uK 1 is shut, 0 is drawn right back to the posts.
const SHEET = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform float uTime, uK, uSeed; uniform vec2 uSize; uniform samplerCube uEnv;
float rh(vec2 p){p=fract(p*vec2(.3183,.3678));p+=dot(p,p+19.19);return fract(p.x*p.y*43.7);}
float rn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return rn(p)*.52+rn(p*2.07+3.7)*.3+rn(p*4.3+9.1)*.18;}
void main(){
  float v = 1. - vUv.y, u = (vUv.x - .5) * uSize.x, half_ = uSize.x * .5, layer = floor(vWP.z * 9. + .5) * .7 + uSeed * 9.;
  // The gap opens from the floor up, and the parted water crowds against its sides.
  float gap = (1. - uK) * (half_ + .5) * (.55 + .45 * smoothstep(0., .55, v)), side = abs(u);
  float s = sqrt(v + .012) * 3.4 - uTime * 1.75, x = (side - gap) * half_ / max(.25, half_ - gap) * sign(u) * mix(1., .72, 1. - uK) + layer;
  float big = fb(vec2(x * 1.15 + layer, s * 1.25)), mid = fb(vec2(x * 3.2 + big * 1.9, s * 2.7)), fine = fb(vec2(x * 9.5 + mid * 2.4, s * 6.4)), body = big * .46 + mid * .34 + fine * .2;
  float lip = mix(1., smoothstep(-.05, .28, side - gap + (mid - .5) * .5), smoothstep(0., .06, 1. - uK)), air = smoothstep(.0, .4, v);
  float white = smoothstep(.6 - .3 * air, .8 - .28 * air, body); white = max(white, smoothstep(.8, 1., v + .3 * (mid - .5)) * .95); white = max(white, (1. - smoothstep(.1, .7, side - gap)) * step(.02, 1. - uK) * .8);
  float holes = smoothstep(.27 + .06 * v, .43 + .06 * v, body + .12 * (1. - v));
  vec3 V = normalize(cameraPosition - vWP), N = normalize(vec3((mid - .5) * 2.4 + (big - .5) * 1.4, (fine - .5) * 1.3, sign(V.z))), L = normalize(vec3(-.56, .6, -.46));
  float f = .03 + .97 * pow(1. - max(0., dot(N, V)), 4.);
  vec3 glass = mix(vec3(.012, .1, .125), vec3(.05, .34, .37), .35 * big + .75 * mid); glass = mix(glass, textureLod(uEnv, reflect(-V, N), 1.2).rgb, min(.8, f + .1)); glass += vec3(2.4, 2.2, 1.8) * pow(max(0., dot(N, normalize(L + V))), 80.);
  float relief = clamp(.5 + (body - .5) * 2.4 + .25 * dot(N, L), 0., 1.); vec3 froth = mix(vec3(.2, .4, .5), vec3(1.05, 1.13, 1.15), relief) + vec3(.4, .45, .36) * pow(max(0., dot(-V, L)), 3.);
  float a = mix(.55 + .35 * f, .95, white) * lip * mix(1., holes, air) * smoothstep(0., .01, v) * smoothstep(half_ + .02, half_ - .12, side + (mid - .5) * .16);
  if (a < .01) discard; gl_FragColor = vec4(mix(glass, froth, white), min(.97, a)); }`;
export const RANGE = 7.6, LAUNCH = 18.4;

export function buildDeeps(K, g, h) {
  const { W, scene, drop, checkpoint, touch, R } = K, { part, drum, orb, rim, band, sweep, brass, copper, ivory, navy } = g, { deck, bowl, cascade, isle, bloom, tree, kit, pads } = h;
  const gates = [], geysers = [], bells = [], secrets = [], side = [-1, 1];
  const box = (x, y, z, w, ht, d, c, m = 1) => part(new BoxGeometry(w, ht, d).translate(x, y, z), c, m);
  const metal = (c, r = 0.28) => new MeshStandardMaterial({ color: c, metalness: 1, roughness: r, envMapIntensity: 1.5 });

  // A trough on two posts, pouring a curtain of water across the way.
  function gate(x, y, z, w, H = 4.4, base = y) {
    for (const s of side) {
      const u = x + s * (w / 2 + 0.36);
      drum(u, y + H + 0.1, z, 0.2, 0.3, y - base + H + 0.4, navy, 0, 12); rim(u, y + 0.22, z, 0.36, 0.07, brass, 1, 12); rim(u, y + H - 0.5, z, 0.25, 0.06, copper, 1, 12); orb(u, y + H + 0.62, z, 0.2, brass, 1, 1, 1.3, 1);
    }
    const top = y + H; box(x, top + 0.14, z, w + 1.25, 0.16, 0.86, copper); for (const s of side) box(x, top + 0.34, z + s * 0.4, w + 1.25, 0.34, 0.09, brass); box(x, top + 0.3, z, w + 1.1, 0.1, 0.72, 0x1c8f93, 0);
    for (let i = 0; i < 5; i++) orb(x + (i - 2) * w / 4.6, top + 0.34, z + 0.47, 0.1, copper, 1);
    box(x, y + 0.02, z, w + 0.3, 0.05, 0.9, 0x175a63, 0); for (const s of side) box(x, y + 0.04, z + s * 0.46, w + 0.3, 0.07, 0.07, brass);
    const planes = [-0.15, 0.15].map(o => new PlaneGeometry(w + 0.2, H, 1, 1).translate(0, H / 2, o));
    const mat = new ShaderMaterial({ uniforms: { uTime: W.uTime, uK: { value: 1 }, uSeed: { value: gates.length * 0.77 + 0.3 }, uSize: { value: new Vector2(w + 0.2, H) }, uEnv: W.uEnv }, vertexShader: VERT, fragmentShader: SHEET, transparent: true, depthWrite: false, side: DoubleSide });
    const mesh = new Mesh(mergeGeometries(planes), mat); mesh.position.set(x, y + 0.08, z); mesh.renderOrder = 6; scene.add(mesh);
    gates.push({ x, y, z, w, H, off: 0, k: 1, mesh, mat });
  }
  function geyser(x, y, z) {
    rim(x, y + 0.05, z, 1.02, 0.12, brass, 1, 30); rim(x, y + 0.06, z, 0.72, 0.06, copper, 1, 26); band(x, y + 0.02, z, 0, 0.7, 0x0c3a44, 0, 26);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; part(new ConeGeometry(0.13, 0.42, 5).rotateZ(-Math.PI / 2 - 0.3).rotateY(-a).translate(x + 1.22 * Math.cos(a), y + 0.12, z + 1.22 * Math.sin(a)), copper, 1); }
    const mat = new ShaderMaterial({ uniforms: { uTime: W.uTime, uK: { value: 0 } }, vertexShader: VERT, fragmentShader: COLUMN, transparent: true, depthWrite: false, side: DoubleSide });
    const mesh = new Mesh(new CylinderGeometry(1.15, 0.52, 1, 20, 8, true).translate(0, 0.5, 0), mat); mesh.position.set(x, y, z); mesh.visible = false; mesh.renderOrder = 6; scene.add(mesh);
    const ring = new Mesh(new TorusGeometry(0.86, 0.035, 6, 40).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: new Color(0.2, 1.8, 1.6) })); ring.position.set(x, y + 0.14, z); scene.add(ring);
    geysers.push({ x, y, z, t: 9, mesh, mat, ring, drip: 0 });
  }
  function bell(x, y, z, note) {
    for (const s of side) { drum(x + s * 0.95, y + 2.9, z, 0.09, 0.15, 2.9, navy, 0, 10); rim(x + s * 0.95, y + 0.12, z, 0.22, 0.07, brass, 1, 12); orb(x + s * 0.95, y + 3, z, 0.15, brass); }
    sweep([[x - 1.35, y + 3.05, z], [x - 0.6, y + 2.86, z], [x, y + 2.82, z], [x + 0.6, y + 2.86, z], [x + 1.35, y + 3.05, z]], 0.12, copper, 1, 12);
    const m = metal(0xc97a34, 0.3); m.emissive = new Color(0.1, 1, 0.85); m.emissiveIntensity = 0;
    const b = new Mesh(new LatheGeometry([[0, 0], [0.16, -0.02], [0.26, -0.14], [0.3, -0.5], [0.4, -0.84], [0.58, -1.04], [0.6, -1.1], [0.5, -1.1]].map(p => new Vector2(...p)), 28), m); m.side = DoubleSide;
    const s = new Group(); s.position.set(x, y + 2.78, z); const cl = new Mesh(new SphereGeometry(0.13, 12, 8), m); cl.position.y = -1.12; b.castShadow = true; s.add(b, cl); scene.add(s);
    const floor = new Mesh(new TorusGeometry(1.5, 0.04, 6, 44).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: new Color(0.9, 0.42, 0.08) })); floor.position.set(x, y + 0.05, z); scene.add(floor);
    bells.push({ x, y, z, note, lit: 0, hit: 9, swing: s, m, floor });
  }
  const spot = (id, x, y, z, r, ripple, o = {}) => secrets.push({ id, x, y, z, r, ripple, t: 9, ...o });

  // The Curtain Walk.
  deck(0, 1.098, -310.8, 3.95); checkpoint(0, 1.098, -310.8, 3.7);
  kit.path(0.3, 1.05, -314.1, -335, 4.1); kit.row(0.3, 1.05, -315.4);
  for (const z of [-319, -325.2, -330.6, -332.9]) gate(0.3, 1.05, z, 3.9);
  for (const z of [-322, -327.8]) drop(0.3, 1.95, z, true);
  // Two geysers climb to the high terrace.
  deck(0, 1.12, -339, 4.4); checkpoint(0, 1.12, -338.6, 4); geyser(1.5, 1.12, -340.7);
  deck(3.6, 5.3, -347.2, 2.8, false); geyser(3, 5.3, -348.2); drop(2.6, 6.6, -344.2, true);
  // It floats, so the camera has a clear view from the court below.
  g.pier(-1.2, 10, -354.6, 3.9, true, 8.96); K.cyl(-1.2, -354.6, 3.86, 10, 1.1, { noCam: true }); drum(-1.2, 9, -354.6, 2.9, 1.3, 0.7, navy, 0, 28); rim(-1.2, 8.34, -354.6, 1.42, 0.08, brass, 1, 28); drum(-1.2, 8.3, -354.6, 1.1, 0.35, 1.1, copper, 1, 18); orb(-1.2, 7.1, -354.6, 0.3, brass, 1, 1, 1.5, 1); checkpoint(-1.2, 10, -354.2, 3.5); geyser(-3.2, 10, -355.4); drop(1.2, 12.6, -351, true);
  for (let i = 0; i < 4; i++) drop(-0.9 + i * 0.25, 10.6 - i * 1.15, -359.4 - i * 1.25, i === 3);
  // Three bells, all inside one count.
  deck(0, 3.6, -370.5, 7.4); checkpoint(0, 3.6, -368.4, 5.6);
  band(0, 3.612, -370.5, 3.1, 3.22, copper, 1, 60); band(0, 3.612, -370.5, 3.3, 3.34, brass, 1, 60);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; band(0, 3.61, -370.5, 0, 2.7, i % 2 ? navy : 0x2a7a78, 0, 6, a, 0.62); }
  bell(-5.3, 3.6, -367.4, 523.25); bell(5.3, 3.6, -367.4, 659.25); bell(2.6, 3.6, -375.9, 783.99);
  bowl(-1.4, 3.1, -381.2, 2.36, 'chorus'); bowl(1.1, 2.6, -387.2, 2.36, 'timed'); pads.at(-1).pair = 110; bowl(-0.6, 2.1, -393.4, 2.36, 'timed'); pads.at(-1).pair = 110;
  gate(0.2, 1.2, -390.3, 5.4, 5.4, -0.8); bowl(0, 1.5, -399.3, 2.36); drop(0, 2.5, -399.3, true);

  // Scenery beside the new reach.
  for (const s of side) {
    isle(s * 12.4, 2.9, -316 - s * 3, 3.1, 1.05); cascade(s * 11.4, 4.9, -327 + s * 2, 4, -s * 1.2, 3.4, 2.3); isle(s * 15.4, 8.2, -338, 3.8, 1.25, true);
    cascade(s * 12.8, 7.4, -352 - s * 2.4, 4.6, -s * 0.9, 4, 2.7); isle(s * 13.4, 5.2, -364.5, 3.2, 1.1); cascade(s * 11.9, 5.2, -379.5 - s * 2, 4.2, -s * 1.1, 3.4, 2.4); isle(s * 12, 2.4, -391.5, 3, 1.1); isle(s * 16.4, 9.4, -385, 3.9, 1.2, true);
    for (let i = 0; i < 9; i++) bloom(s * (5.6 + 2.4 * R()), -315 - i * 9.6 - R() * 3, 0.7 + R() * 0.5);
    kit.lantern(s * 3.1, 10, -356.6, 0.85); kit.lantern(s * 6.3, 3.6, -372.6, 1);
  }

  // --- Secrets ---
  // A kettle left on its stone, by the shore.
  deck(10.5, 1.7, -28.7, 2.15, false); { const x = 11, y = 1.7, z = -29.1; drum(x, y + 0.42, z, 0.62, 0.74, 0.42, ivory, 3, 14); orb(x, y + 0.86, z, 0.46, copper, 1, 1, 0.82, 1, 18); rim(x, y + 1.18, z, 0.2, 0.05, brass, 1, 16); orb(x, y + 1.29, z, 0.1, brass);
    sweep([[x - 0.4, y + 0.8, z], [x - 0.66, y + 0.94, z], [x - 0.82, y + 1.2, z]], 0.075, copper, 1, 10, 8); part(new TorusGeometry(0.4, 0.04, 6, 20, Math.PI).translate(x, y + 1.16, z), brass, 1); spot('kettle', x, y, z, 3.4, true, { sx: x - 0.84, sy: y + 1.3 }); } drop(9.6, 2.6, -28, true);
  // An anvil on an islet; its lily only rises for a wave.
  bowl(6.95, 1.25, -137.2, 2.1, 'timed'); pads.at(-1).pair = 100; deck(11.7, 1.4, -139.6, 2.3, false); { const x = 12, y = 1.4, z = -140; drum(x, y + 0.5, z, 0.5, 0.58, 0.5, 0x5b3a22, 0, 14); box(x, y + 0.58, z, 0.86, 0.16, 0.5, 0x2b3038); box(x, y + 0.76, z, 0.42, 0.24, 0.3, 0x2b3038); box(x, y + 0.98, z, 1.1, 0.24, 0.44, 0x3a414c);
    part(new ConeGeometry(0.19, 0.62, 12).rotateZ(Math.PI / 2).translate(x - 0.84, y + 1, z), 0x3a414c, 1); part(new BoxGeometry(0.4, 0.18, 0.2).translate(x + 0.25, y + 1.2, z), brass, 1); part(new CylinderGeometry(0.03, 0.03, 0.9, 7).rotateZ(1.2).translate(x + 0.75, y + 1.34, z), 0x5b3a22, 0); spot('anvil', x, y, z, 3.4, true, { sy: y + 1.2 }); } drop(11, 2.3, -138.8, true);
  // A dry basin that fills when it is asked.
  deck(-8.95, 1.2, -201.7, 2.2, false); { const x = -9.3, y = 1.2, z = -202; drum(x, y + 0.4, z, 0.36, 0.6, 0.4, navy, 0, 14); drum(x, y + 0.66, z, 0.98, 0.4, 0.28, copper, 1, 22); rim(x, y + 0.67, z, 0.98, 0.07, brass, 1, 26); orb(x, y + 0.98, z, 0.15, brass, 1, 1, 1.9, 1);
    const water = new Mesh(new CircleGeometry(0.93, 28).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x1fb3b0, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.6 })); water.position.set(x, y + 0.67, z); water.visible = false; scene.add(water); spot('wishing', x, y, z, 3.4, true, { sy: y + 0.9, water }); }
  // An old forge bellows, on a ledge no jump can reach.
  g.pier(-9.7, 15, -357.4, 2.3, false, 13.96); K.cyl(-9.7, -357.4, 2.26, 15, 1.1, { noCam: true }); drum(-9.7, 14, -357.4, 1.7, 0.6, 0.6, navy, 0, 22); drum(-9.7, 13.4, -357.4, 0.55, 0.12, 0.9, copper, 1, 14); { const x = -10.4, y = 15, z = -357.8; for (let i = 0; i < 6; i++) { drum(x, y + 0.42 + i * 0.2, z, 0.66 - i * 0.05, 0.52 - i * 0.05, 0.12, 0x7a3b22, 0, 18); drum(x, y + 0.3 + i * 0.2, z, 0.52 - i * 0.05, 0.66 - i * 0.05, 0.1, 0x5c2917, 0, 18); } drum(x, y + 0.2, z, 0.78, 0.8, 0.12, brass, 1, 20); drum(x, y + 1.6, z, 0.5, 0.46, 0.1, brass, 1, 20); part(new TorusGeometry(0.26, 0.045, 6, 18, Math.PI).translate(x, y + 1.6, z), copper, 1); part(new ConeGeometry(0.16, 0.7, 10).rotateZ(Math.PI / 2).translate(x + 0.95, y + 0.34, z), copper, 1); spot('bellows', x, y, z, 2.1, false, { sy: y + 1.6 }); }
  for (let i = 0; i < 3; i++) drop(-9 - i * 0.5, 15.9, -356.4 - i, true);
  // The mould Kiln was poured from, cracked open.
  bowl(-6.7, 1.3, -341.4, 2.1); deck(-11.2, 1.4, -345.2, 2.3, false); { const x = -11.6, y = 1.4, z = -345.7; for (const s of side) { part(new SphereGeometry(0.95, 20, 12, 0, Math.PI).scale(0.86, 1.06, 0.5).rotateY(s * 1.05 + (s < 0 ? 0 : Math.PI)).translate(x + s * 0.86, y + 0.86, z - 0.1), 0x4a3a35, 3); part(new TorusGeometry(0.86, 0.09, 6, 26).scale(1, 1.15, 1).rotateY(s * 1.05).translate(x + s * 0.82, y + 0.92, z), brass, 1); }
    orb(x, y + 0.3, z + 0.3, 0.3, 0xdfe3ea, 1, 1.3, 0.5, 1, 18); orb(x + 0.5, y + 0.12, z + 0.7, 0.14, 0xdfe3ea, 1, 1.2, 0.6, 1, 12); spot('mould', x, y, z, 2.1, false, { sy: y + 1.4 }); } drop(-10.4, 2.3, -344.4, true); drop(-6.7, 2.3, -341.4, false);
  return { gates, geysers, bells, secrets, pads: pads.filter(a => a.mode === 'chorus'), solved: false, start: -306, end: -402 };
}

export function createDeeps(env, D) {
  const { world, P, sfx, fx, hint, secret, hurt, heal, isTouch, power } = env, { water } = world.garden, p = P.pos, mint = new Color(0.21, 1.89, 1.51);
  let clock = 0, told = {}, spark = 0;
  const near = (o, r) => Math.hypot(p.x - o.x, p.z - o.z) < r && Math.abs(p.y - o.y) < 3.4, once = (k, m) => { if (!told[k]) { told[k] = 1; hint(m, 3); } };
  const button = isTouch ? 'Tap Ripple' : 'Press Q';
  function solve(instant) { D.solved = true; for (const b of D.bells) b.lit = Infinity; for (const a of D.pads) { a.life = Infinity; a.delay = instant ? 0 : 0.5; if (instant) a.k = 1; } }
  function ripple() {
    for (const q of D.gates) if (Math.hypot(p.x - q.x, p.z - q.z) < RANGE && Math.abs(p.y - q.y) < 6) {
if (!q.off) { sfx.splash(0.8); sfx.noise?.(0.7, 700, 2600, { vol: 0.1, rev: 0.4 }); for (const d of [-1, 1]) fx.burst(q.x + d * q.w * 0.42, q.y + 1.2, q.z, isTouch ? 9 : 16, 3.2, 0.8, 0.16, 0.7, 1.15, 1.25, { grav: 9, up: 3.5, a: 0.7 }); }
      q.off = 2.6;
    }
    for (const q of D.geysers) if (P.onGround && near(q, 2.2)) {
      q.t = 0; P.vel.set(P.vel.x, LAUNCH, P.vel.z); P.onGround = false; P.ground = null; P.jumping = false; P.coyote = 0; P.launchT = 0;
      sfx.splash(1); sfx.tone?.(70, 190, 0.5, { type: 'sine', vol: 0.2 }); fx.burst(q.x, q.y + 0.4, q.z, isTouch ? 22 : 40, 6.5, 1, 0.2, 0.7, 1.3, 1.4, { grav: 13, up: 11, a: 0.85 }); fx.ring(q.x, q.y + 0.1, q.z, mint, 3.2, 0.5); return;
    }
    let rung = 0;
    if (!D.solved) for (const b of D.bells) if (near(b, 4.3)) { b.lit = 10; b.hit = 0; rung = 1; sfx.bell(b.note, 2.2, 0.13); sfx.bell(b.note * 2.01, 1.4, 0.04, 0.02); fx.ring(b.x, b.y + 0.1, b.z, mint, 2.4, 0.6); }
    if (rung && D.bells.every(b => b.lit > 0)) { solve(); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => sfx.bell(f, 1.6, 0.09, 0.35 + i * 0.14)); hint('The bells answer. A lily rises.', 3); }
    for (const s of D.secrets) if (s.ripple && near(s, s.r)) find(s);
  }
  function find(s) {
    s.t = 0; secret(s.id);
    if (s.id === 'kettle') { sfx.tone?.(900, 2150, 1.1, { type: 'sine', vol: 0.07 }); sfx.noise?.(1.2, 3000, 6000, { vol: 0.05 }); }
    if (s.id === 'anvil') [0, 0.24, 0.42].forEach((d, i) => { sfx.bell(1480 + i * 40, 0.9, 0.12, d); sfx.bell(2390, 0.5, 0.05, d); });
    if (s.id === 'wishing') { s.water.visible = true; sfx.splash(0.6); heal?.(1); }
  }
  function step(dt) {
    clock += dt; if (P.dead > 0) return;
    for (const s of D.secrets) { if (!s.ripple && s.t > 6 && P.onGround && near(s, s.r)) find(s); s.t += dt; if (s.ripple && near(s, s.r)) once(s.id, button + ' beside it'); }
    if (p.z > D.start + 4 || p.z < D.end - 4) return;
    for (const q of D.gates) {
      const was = q.off; q.off = Math.max(0, q.off - dt); q.k = Math.max(0, Math.min(1, q.k + dt * (q.off > 0 ? -7 : 3.6))); if (was && !q.off && Math.abs(p.z - q.z) < 12) sfx.splash(0.6);
      if (q.k > 0.55 && Math.abs(p.z - q.z) < 0.62 && Math.abs(p.x - q.x) < q.w / 2 + 0.35 && p.y < q.y + q.H * 0.78 && p.y > q.y - 1.6) { if (!P.invuln || P.invuln <= 0) { hurt(0, p.z >= q.z ? 1 : -1); once('burn', button + ' to part the water'); } }
    }
    for (const q of D.geysers) { q.t += dt; if (P.onGround && near(q, 2.1)) once('geyser', button + ' to ride the geyser'); }
    if (!D.solved) { for (const b of D.bells) { const was = b.lit; b.lit = Math.max(0, b.lit - dt); b.hit += dt; if (was && !b.lit) sfx.bell(b.note / 2, 0.6, 0.05); } if (P.onGround && p.z < -364 && p.z > -378) once('bells', 'Ring all three bells before the first goes quiet'); } else for (const b of D.bells) b.hit += dt;
  }
  function frame(dt, t) {
    for (const q of D.gates) { q.mesh.visible = Math.abs(q.z - p.z) < 48; q.mat.uniforms.uK.value = q.k * q.k * (3 - 2 * q.k); }
    if ((spark -= dt) <= 0) { spark = isTouch ? 0.05 : 0.025; for (const q of D.gates) if (Math.abs(q.z - p.z) < 24) { const e = 1 - q.k, s = Math.random() < 0.5 ? -1 : 1, u = s * (e * q.w * 0.5 + Math.random() * (1 - e) * q.w * 0.5); fx.emit?.(q.x + u, q.y + 0.12, q.z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 1.6, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 2.4, 0.42, 0.09 + Math.random() * 0.1, 0.72, 0.95, 1, { grav: 7, a: 0.55 }); } }
    for (const q of D.geysers) { const vis = Math.abs(q.z - p.z) < 44, up = q.t < 1.5; q.mesh.visible = vis && up; q.ring.visible = vis; if (up) { const k = Math.min(1, q.t / 0.22), f = 1 - Math.max(0, (q.t - 0.75) / 0.75); q.mesh.scale.set(1 + 0.3 * (1 - f), Math.max(0.05, 6.4 * k * (0.35 + 0.65 * f)), 1 + 0.3 * (1 - f)); q.mat.uniforms.uK.value = Math.min(1, f * 1.4); }
      q.ring.scale.setScalar(1 + 0.12 * Math.sin(t * 4)); if (vis && !up && Math.abs(q.z - p.z) < 22 && (q.drip -= dt) <= 0) { q.drip = 0.2; fx.emit?.(q.x + (Math.random() - 0.5) * 0.7, q.y + 0.1, q.z + (Math.random() - 0.5) * 0.7, 0, 1.6 + Math.random() * 1.4, 0, 0.5, 0.07, 0.6, 1.3, 1.4, { grav: 7, a: 0.7 }); } }
    for (const b of D.bells) { b.swing.visible = Math.abs(b.z - p.z) < 48; b.swing.rotation.x = 0.55 * Math.sin(b.hit * 6.5) * Math.exp(-b.hit * 1.1); const l = b.lit > 0 ? (b.lit < 3 ? 0.5 + 0.5 * Math.sin(t * 16) : 1) : 0; b.m.emissiveIntensity = l * 0.7; b.floor.material.color.setRGB(l ? 0.2 : 0.9, l ? 0.5 + 1.4 * l : 0.42, l ? 0.4 + 1.2 * l : 0.08); }
    for (const s of D.secrets) if (s.t < 2 && s.ripple && Math.random() < dt * 26) { const hot = s.id === 'anvil', dry = s.id === 'wishing'; fx.emit?.(s.sx ?? s.x, s.sy, s.z, (Math.random() - 0.5) * (hot ? 5 : 0.6), hot ? 3 + Math.random() * 2 : dry ? 3.4 : 2.2, (Math.random() - 0.5) * (hot ? 5 : 0.6), hot ? 0.6 : 1, hot ? 0.06 : dry ? 0.12 : 0.34, hot ? 3 : 0.8, hot ? 1.3 : 1.1, hot ? 0.3 : 1.2, { grav: hot ? 9 : dry ? 8 : -1, a: hot ? 1 : 0.6, grow: hot ? 1 : 1.8 }); }
  }
  function objective() {
    if (p.z > D.start || p.z < D.end) return '';
    if (p.z > -336) return 'Ripple \xB7 Part the water and run';
    if (p.z > -351 && p.y < 9.4) return 'Ripple \xB7 Ride the geyser up';
    if (p.z > -362) return 'Glide down to the bell court';
    if (!D.solved) return `Ripple \xB7 Ring all three bells (${D.bells.filter(b => b.lit > 0).length} / 3)`;
    return 'Ripple \xB7 Raise the lilies, then part the water';
  }
  const calm = () => { for (const q of D.gates) q.off = 0, q.k = 1; for (const q of D.geysers) q.t = 9; if (!D.solved) for (const b of D.bells) b.lit = 0; };
  return { ripple, step, frame, objective, respawn: calm, reset() { D.solved = false; told = {}; for (const s of D.secrets) { s.t = 9; if (s.water) s.water.visible = false; } calm(); }, restore(cp, won) { if (won || cp >= world.garden.arena.checkpoint) solve(true); } };
}
