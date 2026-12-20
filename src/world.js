// Galactic Nebula, Sector 1: level geometry, colliders, pickups and scenery.
// The level runs along -Z. Collider types: box, ramp (slope along z), cyl (vertical cylinder).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeCell } from './cells.mjs';
import { FinishTile, UV_SCALE, finishAttribute, makeFinishes, topFinish, facetCrystal } from './surfaces.js';
import { addLandmarks } from './landmarks.js';
import { FORM } from './character.js';
import { buildLevel2 } from './level2.js';
import { buildLevel3 } from './level3.js';
import { buildHub } from './hub.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const C = (r, g, b) => new THREE.Color(r, g, b);
const CYAN = C(0.3, 1.5, 2.2), PINK = C(2.4, 0.4, 1.45), GOLD = C(2.4, 1.5, 0.35), VIOLET = C(1.3, 0.55, 2.4), WARM = C(2.6, 1.5, 0.5);
const STEEL = C(.19,.265,.345), STEEL_D = C(.048,.069,.117), BRASS = C(0.95, 0.62, 0.22), WOOD = C(0.46, 0.29, 0.17), WOOD_D = C(0.3, 0.18, 0.11);
const ROCK_A = C(0.43, 0.39, 0.56), ROCK_B = C(0.13, 0.09, 0.24), TEAL = C(0.09, 0.5, 0.48), PURP = C(0.4, 0.2, 0.62), STONE = C(0.6, 0.57, 0.7);
const RIM = C(0.22, 0.62, 0.48), DEEP = C(0.2, 0.08, 0.32), MINT = C(0.5, 0.85, 0.78);
const SUN = new V3(0.5, 0.74, 0.45).normalize();
// per-level palette for the rock, moss and grass (the builders below read these)
const PALS = {
  0: { ROCK_A: [0.17, 0.13, 0.31], ROCK_B: [0.026, 0.016, 0.13], TEAL: [0.012, 0.30, 0.25], PURP: [0.016, 0.14, 0.27], RIM: [0.22, 0.62, 0.48], DEEP: [0.2, 0.08, 0.32], MINT: [0.5, 0.85, 0.78] },
  1: { ROCK_A: [0.17, 0.13, 0.31], ROCK_B: [0.026, 0.016, 0.13], TEAL: [0.012, 0.30, 0.25], PURP: [0.016, 0.14, 0.27], RIM: [0.22, 0.62, 0.48], DEEP: [0.2, 0.08, 0.32], MINT: [0.5, 0.85, 0.78] },
  2: { ROCK_A: [0.22, 0.25, 0.24], ROCK_B: [0.037, 0.079, 0.098], TEAL: [0.026, 0.23, 0.112], PURP: [0.29, 0.38, 0.044], RIM: [0.34, 0.5, 0.16], DEEP: [0.05, 0.09, 0.13], MINT: [0.6, 0.78, 0.36] },
  3: { ROCK_A: [0.095, 0.073, 0.082], ROCK_B: [0.03, 0.03, 0.038], TEAL: [0.2, 0.2, 0.22], PURP: [0.16, 0.1, 0.1], RIM: [0.4, 0.2, 0.08], DEEP: [0.06, 0.04, 0.04], MINT: [0.6, 0.5, 0.4] },
};
const PAL_REF = { ROCK_A, ROCK_B, TEAL, PURP, RIM, DEEP, MINT };
export const LEVELS = { 0: { sector: 'Between sectors', name: 'The Quicksilver Hall' }, 1: { sector: 'Sector 1', name: 'Galactic Nebula' }, 2: { sector: 'Sector 2', name: 'Resonant Chime-Spires' }, 3: { sector: 'Sector 3', name: 'The Crucible' } };
export const SECRETS = {
  0: () => [],
  1: (touch) => [
    { id: 'duck', name: 'Quicksilver duck', hint: 'Something is paddling in the pond' },
    { id: 'deck', name: 'Maintenance deck', hint: 'Look down from the gear platforms at the start' },
    { id: 'falls', name: 'Behind the falls', hint: 'Follow the water over the edge' },
    { id: 'chorus', name: 'Crystal chorus', hint: 'Crystals ring when you brush past them' },
    { id: 'mill', name: 'Windmill watch', hint: 'The windmill has a balcony. Bring a spring' },
    { id: 'showoff', name: 'Show-off', hint: 'Stand still and let the metal get bored' },
    { id: 'seal', name: 'Seal breaker', hint: 'A cracked seal on the Forge island wants a slam' },
    { id: 'party', name: 'Party alloy', hint: touch ? 'Tap the mass vial five times' : 'An old cheat code: up up down down left right left right B A' },
  ],
  2: () => [
    { id: 'winds', name: 'Wind section', hint: 'Three sets of wind chimes hang over the spires. Give each a spin' },
    { id: 'conductor', name: 'The conductor', hint: 'Stun three chimebacks with one note' },
    { id: 'greatbell', name: 'The Great Bell', hint: 'The biggest bell of all is out of reach. Throw something at it' },
  ],
  3: () => [
    { id: 'quench', name: 'Tempered', hint: 'Hot metal and cold water. The smiths knew what that does' },
    { id: 'ingot', name: 'Foundry gold', hint: 'Something is stacked under the casting floor, past the drain' },
    { id: 'meltdown', name: 'Meltdown', hint: 'Slag-gobs fear one thing. Show three of them in a single burn' },
  ],
};

let seed = 1337;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vnoise = (x, y, z) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), fx), lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), fx), fy),
    lerp(lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), fx), lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), fx), fy), fz);
};

// chunky cells for boulder shapes: returns [distance to nearest cell point, distance to the second nearest]
const _wo = [0, 0];
const worley3 = (x, y, z) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let f1 = 9, f2 = 9;
  for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = xi + dx, cy = yi + dy, cz = zi + dz;
    const px = cx + h3(cx, cy, cz) - x, py = cy + h3(cx + 17.3, cy + 3.1, cz + 5.7) - y, pz = cz + h3(cx + 5.9, cy + 11.3, cz + 29.1) - z;
    const d = Math.sqrt(px * px + py * py + pz * pz);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  _wo[0] = f1; _wo[1] = f2; return _wo;
};

// Identical, seeded surface maps persist across visits to the hall and sectors.
const surfaceMaps = {};
// Tileable detail map shared by the level's materials (sampled triplanar, so nothing needs UVs):
// R,G = slope of a cracked-boulder height field, B = rock tone, A = fine grain.
function makeDetailTex() {
  const S = 256, cells = 5, data = new Uint8Array(S * S * 4), H = new Float32Array(S * S);
  let sd = 9781; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + 0.15 + 0.7 * rnd()) / cells, (j + 0.15 + 0.7 * rnd()) / cells, rnd()]);
  const hh = (x, y, per) => { const s = Math.sin(((x % per) + per) % per * 127.1 + ((y % per) + per) % per * 311.7 + per * 17.3) * 43758.5453; return s - Math.floor(s); };
  const tn = (x, y, per) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return lerp(lerp(hh(xi, yi, per), hh(xi + 1, yi, per), fx), lerp(hh(xi, yi + 1, per), hh(xi + 1, yi + 1, per), fx), fy); };
  const fbm = (u, v, per, oct) => { let a = 0.5, t = 0; for (let o = 0; o < oct; o++) { t += a * tn(u * per, v * per, per); per *= 2; a *= 0.5; } return t / (1 - Math.pow(0.5, oct)); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, wu = u + 0.05 * (fbm(u, v, 4, 3) - 0.5), wv = v + 0.05 * (fbm(u + 0.37, v + 0.11, 4, 3) - 0.5);
    let f1 = 9, f2 = 9, id = 0;
    for (const pt of pts) { let dx = Math.abs(wu - pt[0]), dy = Math.abs(wv - pt[1]); dx = Math.min(dx, 1 - dx % 1); dy = Math.min(dy, 1 - dy % 1); const d = Math.hypot(dx, dy) * cells; if (d < f1) { f2 = f1; f1 = d; id = pt[2]; } else if (d < f2) f2 = d; }
    const edge = f2 - f1, chunk = sstep(0.0, 0.22, edge), n8 = fbm(u, v, 8, 3), n16 = fbm(u + 0.5, v + 0.2, 16, 3), fine = fbm(u + 0.13, v + 0.71, 20, 3);
    const k = (y * S + x) * 4;
    H[y * S + x] = chunk * (0.7 + 0.3 * id) + 0.22 * (n8 - 0.5) + 0.07 * (n16 - 0.5);
    data[k + 2] = Math.max(0, Math.min(255, 255 * (0.52 + 0.3 * (id - 0.5) - 0.34 * (1 - sstep(0, 0.07, edge)) + 0.22 * (n16 - 0.5))));
    data[k + 3] = Math.max(0, Math.min(255, 255 * fine));
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const xm = (x + S - 1) % S, xp = (x + 1) % S, ym = (y + S - 1) % S, yp = (y + 1) % S, k = (y * S + x) * 4;
    data[k] = Math.max(0, Math.min(255, 127.5 + 127.5 * (H[y * S + xp] - H[y * S + xm]) * 7));
    data[k + 1] = Math.max(0, Math.min(255, 127.5 + 127.5 * (H[yp * S + x] - H[ym * S + x]) * 7));
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Tileable turf map for the tops of the islands: thousands of overlapping blade strokes.
// R = brightness (it averages 0.5, so the colours underneath keep their hue), G,B = slope for a little relief.
function makeGrassTex() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  let sd = 20771; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgb(54,54,54)'; g.fillRect(0, 0, S, S);
  const N = 5200;
  for (let i = 0; i < N; i++) {
    const x = rnd() * S, y = rnd() * S, k = i / N; // later strokes lie on top and catch more light
    const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4 + Math.sin(x * 0.0245) * 0.5 + Math.cos(y * 0.0123) * 0.5;
    const len = 16 + rnd() * 26, w = 1.6 + rnd() * 2.2, bend = (rnd() - 0.5) * 0.9;
    const tx = x + Math.cos(a) * len, ty = y + Math.sin(a) * len;
    const mx = (x + tx) / 2 + Math.cos(a + 1.57) * len * bend * 0.4, my = (y + ty) / 2 + Math.sin(a + 1.57) * len * bend * 0.4;
    const nx = Math.cos(a + 1.57) * w, ny = Math.sin(a + 1.57) * w;
    const lo = (36 + 56 * k + rnd() * 28) | 0, hi = (118 + 104 * k + rnd() * 30) | 0;
    for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) {
      if (Math.max(x, tx, mx) + ox < -6 || Math.min(x, tx, mx) + ox > S + 6 || Math.max(y, ty, my) + oy < -6 || Math.min(y, ty, my) + oy > S + 6) continue;
      const gr = g.createLinearGradient(x + ox, y + oy, tx + ox, ty + oy);
      gr.addColorStop(0, `rgb(${lo},${lo},${lo})`); gr.addColorStop(1, `rgb(${hi},${hi},${hi})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x + ox - nx, y + oy - ny);
      g.quadraticCurveTo(mx + ox - nx * 0.6, my + oy - ny * 0.6, tx + ox, ty + oy); g.quadraticCurveTo(mx + ox + nx * 0.6, my + oy + ny * 0.6, x + ox + nx, y + oy + ny);
      g.closePath(); g.fill();
    }
  }
  const src = g.getImageData(0, 0, S, S).data, L = new Float32Array(S * S); let mean = 0;
  for (let i = 0; i < S * S; i++) { L[i] = src[i * 4] / 255; mean += L[i]; } mean /= S * S;
  const data = new Uint8Array(S * S * 4), cl = (v) => Math.max(0, Math.min(255, v));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = y * S + x, xm = y * S + (x + S - 1) % S, xp = y * S + (x + 1) % S, ym = ((y + S - 1) % S) * S + x, yp = ((y + 1) % S) * S + x;
    data[k * 4] = cl(255 * (0.5 + (L[k] - mean))); data[k * 4 + 1] = cl(127.5 + 127.5 * (L[xp] - L[xm]) * 2.2); data[k * 4 + 2] = cl(127.5 + 127.5 * (L[yp] - L[ym]) * 2.2); data[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  t.userData.redraw = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
  return t;
}

const GLSL_NOISE = `
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }`;
const skyVert = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// The expensive nebula is rendered once into a cube map (bakeSky); the live sky only samples it.
const skyBakeFrag = `
precision highp float;
varying vec3 vDir; uniform vec3 uSun;
${GLSL_NOISE}
float fbm(vec3 p){ float a = 0.5, v = 0.0; for(int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
float galaxy(vec3 d, vec3 c, float size, float squash, float rot){
  float dc = dot(d, c); if (dc < 0.8) return 0.0;
  vec3 u = normalize(cross(c, vec3(0.0, 1.0, 0.0))), v = cross(u, c);
  vec2 p = vec2(dot(d, u), dot(d, v)); float cr = cos(rot), sr = sin(rot); p = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
  p.y *= squash; p /= size; float r = length(p); if (r > 1.0) return 0.0;
  float a = atan(p.y, p.x);
  float arms = pow(0.5 + 0.5 * cos(a * 2.0 - 7.0 * log(r + 0.04)), 2.0);
  float dust = 0.6 + 0.4 * noise(vec3(p * 14.0, 3.0));
  return (arms * exp(-r * 3.4) * 1.1 * dust + exp(-r * r * 60.0) * 2.2 + exp(-r * 5.0) * 0.25) * smoothstep(1.0, 0.55, r);
}
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 col = mix(vec3(0.012, 0.01, 0.045), vec3(0.03, 0.018, 0.085), h * 0.5 + 0.5);
  vec3 q = d * 2.1;
  float w = fbm(q + 1.7);
  float n1 = fbm(q * 1.25 + w * 1.7 + 3.1);
  float n2 = fbm(q * 1.9 - w * 1.3 + 11.0);
  col += vec3(0.62, 0.10, 0.52) * pow(smoothstep(0.38, 0.86, n1), 1.5) * 0.6;
  col += vec3(0.04, 0.42, 0.55) * pow(smoothstep(0.42, 0.9, n2), 1.6) * 0.55;
  col += vec3(0.22, 0.1, 0.6) * smoothstep(0.35, 0.8, w) * 0.22;
  col += vec3(0.9, 0.5, 0.75) * pow(smoothstep(0.62, 0.95, n1 * n2 * 2.2), 2.0) * 0.35;
  // Great ribbons of gas and a bright atmospheric limb baked into the sky.
  float curve=h+.103+.176*sin(3.6*d.x+1.7*d.z+.65*w)+.084*(n1-.5);
  float veil=exp(-abs(curve)*12.0)*(.2+1.25*n2);
  col=col*vec3(.56,.48,.96)+mix(vec3(.03,.46,.93),vec3(.99,.073,.42),smoothstep(-.7,.65,d.x))*veil;
  col+=vec3(.35,.54,.96)*exp(-abs(curve+.025)*106.)*.76;
  col+=vec3(.36,.086,.19)*exp(-abs(d.y+.235)*5.)*(.32+n1);
  for (int k = 0; k < 2; k++){
    float sc = k == 0 ? 210.0 : 120.0; vec3 g = floor(d * sc); float st = hash(g + float(k) * 31.0);
    vec3 fc = fract(d * sc) - 0.5; float m = smoothstep(0.42, 0.0, length(fc));
    vec3 tint = mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.8, 0.6), fract(st * 13.0));
    col += tint * step(k == 0 ? 0.994 : 0.9975, st) * m * (k == 0 ? 1.6 : 3.4);
  }
  col += vec3(0.75, 0.85, 1.25) * galaxy(d, normalize(vec3(-0.55, 0.42, -0.72)), 0.3, 2.3, 0.5);
  col += vec3(1.25, 0.75, 0.95) * galaxy(d, normalize(vec3(0.72, 0.5, -0.48)), 0.2, 1.7, -0.9);
  col += vec3(0.7, 1.1, 1.2) * galaxy(d, normalize(vec3(0.15, 0.72, 0.68)), 0.16, 2.6, 1.9) * 0.8;
  float sd = max(dot(d, uSun), 0.0);
  col += vec3(1.0, 0.82, 0.66) * (pow(sd, 120.0) * 1.4 + pow(sd, 9.0) * 0.14);
  col += vec3(1.0, 0.97, 0.92) * smoothstep(0.9989, 0.9994, sd) * 5.0;
  gl_FragColor = vec4(col, 1.0);
}`;
const skyDayFrag = `
precision highp float;
varying vec3 vDir; uniform vec3 uSun;
${GLSL_NOISE}
float fbm(vec3 p){ float a = 0.5, v = 0.0; for(int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 zen = vec3(0.015, 0.15, 0.42), mid = vec3(0.04, 0.43, 0.67), hor = vec3(1.08, 0.69, 0.35);
  vec3 col = mix(hor, mid, smoothstep(-0.02, 0.24, h)); col = mix(col, zen, smoothstep(0.18, 0.9, h));
  col = mix(col, vec3(0.62, 0.7, 0.76), smoothstep(0.0, -0.3, h));
  float sd = max(dot(d, uSun), 0.0);
  col += vec3(1.0, 0.78, 0.46) * (pow(sd, 5.0) * 0.2 + pow(sd, 36.0) * 0.3);
  vec2 uv = d.xz / (abs(h) + 0.3);
  float c = fbm(vec3(uv * 1.25, 1.7)), c2 = fbm(vec3(uv * 3.3 + 4.0, 5.3));
  float cl = smoothstep(0.48, 0.74, c + 0.22 * c2) * smoothstep(0.03, 0.26, h);
  vec3 cc = mix(vec3(0.62, 0.64, 0.74), vec3(0.9, 0.87, 0.82), smoothstep(0.35, 0.8, c2 + 0.5 * (c - 0.5)));
  cc += vec3(0.9, 0.6, 0.3) * pow(sd, 4.0) * 0.22;
  col = mix(col, cc, cl * 0.86);
  float disk=length(d.xy-vec2(-.46,.104));
  if(d.z<0.) col+=vec3(2.,1.27,.62)*(exp(-disk*6.)*.63+1.-smoothstep(.091,.094,disk));
  col += vec3(1.0, 0.94, 0.82) * smoothstep(0.9987, 0.9994, sd) * 4.0;
  gl_FragColor = vec4(col, 1.0);
}`;
const skyForgeFrag = `
precision highp float;
varying vec3 vDir; uniform vec3 uSun;
${GLSL_NOISE}
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  float n = noise(d * 3.0 + 2.0) * 0.6 + noise(d * 7.0 + 9.0) * 0.4;
  vec3 col = vec3(0.04, 0.026, 0.03) * (0.6 + 0.8 * n);
  col += vec3(2.4, 0.66, 0.09) * smoothstep(0.02, -0.8, h) * (0.5 + 0.6 * n);
  col += vec3(0.9, 0.28, 0.05) * smoothstep(0.4, -0.05, h) * 0.2;
  float az = atan(d.z, d.x), side = smoothstep(0.5, 0.85, abs(d.x) / (length(d.xz) + 1e-4));
  col += vec3(0.45, 0.62, 1.0) * smoothstep(0.1, 0.18, h) * smoothstep(0.7, 0.55, h) * side * step(0.5, fract(az * 3.8)) * 1.3;
  float sd = max(dot(d, uSun), 0.0);
  col += vec3(0.7, 0.82, 1.0) * (pow(sd, 6.0) * 0.45 + pow(sd, 70.0) * 2.4);
  gl_FragColor = vec4(col, 1.0);
}`;
const skyLiveFrag = `
precision highp float; varying vec3 vDir; uniform samplerCube uSky; uniform float uTime, uStars;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vDir); vec3 col = textureCube(uSky, d).rgb;
  vec3 g = floor(d * 150.0); float st = hash(g); vec3 fc = fract(d * 150.0) - 0.5;
  col += vec3(0.8, 0.9, 1.0) * step(0.9968, st) * smoothstep(0.4, 0.0, length(fc)) * (0.5 + 0.5 * sin(uTime * (1.5 + st * 40.0) + st * 90.0)) * 2.2 * uStars;
  gl_FragColor = vec4(col, 1.0);
}`;
const portalFrag = `
precision highp float; varying vec2 vUv; uniform float uTime, uOpen;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x);
  float sp = mix(0.6, 3.0, uOpen);
  float sw = 0.5 + 0.5 * sin(a * 3.0 + 9.0 * r - uTime * sp);
  float sw2 = 0.5 + 0.5 * sin(a * 5.0 - 14.0 * r + uTime * sp * 0.7);
  vec3 open = mix(vec3(0.05, 0.4, 0.9), vec3(0.5, 1.6, 2.2), sw) + vec3(1.4, 0.9, 0.4) * sw2 * 0.35 + vec3(2.5) * exp(-r * r * 9.0);
  vec3 shut = mix(vec3(0.12, 0.02, 0.1), vec3(0.5, 0.08, 0.3), sw) * 0.7;
  vec3 c = mix(shut, open, uOpen);
  float m = smoothstep(1.0, 0.9, r);
  gl_FragColor = vec4(c * m, m * mix(0.55, 0.6 + 0.4 * sw, uOpen));
}`;

export function buildWorld(scene, opts = {}) {
  const touch = !!opts.touch, HUBL = opts.level === 0, LV = HUBL ? 0 : opts.level === 2 ? 2 : opts.level === 3 ? 3 : 1, L1 = LV === 1, L3 = LV === 3, S1 = L1 || HUBL;   // the hall between sectors (level 0) borrows Sector 1's sky and light
  for (const k in PAL_REF) PAL_REF[k].setRGB(...PALS[LV][k]);
  seed = 1337;
  const W = {
    level: LV, sector: LEVELS[LV].sector, name: LEVELS[LV].name,
    colliders: [], drops: [], wells: [], cores: [], molds: [], checkpoints: [], hazards: [], vents: [], signs: [], gears: [],
    spawn: new V3(0, 0, 8), goal: new V3(3.5, 4.4, -249), killY: -16, coresNeeded: 4, plateNeed: 50, uTime: { value: 0 }, sunDir: SUN,
    waterPos: new V3(11, 0, -14.4), pads: [], chimes: [], zones: {}, isles: [], noGrass: [],
    uPlayer: { value: new V3(0, -99, 0) }, uEnv: { value: null },
    secrets: SECRETS[LV](touch),
  };
  const G = { matte: [], metal: [], glow: [], crystal: [], gem: [], brass: [] };
  const halos = [], rivets = [];
  const col = new THREE.Color();
  W.detailTex = surfaceMaps.detail ??= makeDetailTex();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), eulG = new THREE.Euler();
  const tf = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(_m.compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz)));
  const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
  const prep = (g, c, sp = 0, rk = 0, kind = 'matte') => {
    // Shared vertices carry identical positions, normals and procedural
    // colours. Keep hard edges authored by the source geometry intact.
    if (g.index) g = g.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, nr = g.attributes.normal, n = p.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (typeof c === 'function') c(col, p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i)); else col.copy(c);
      arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (kind === 'matte') {
      g.setAttribute('sparkle', new THREE.BufferAttribute(new Float32Array(n).fill(sp), 1));
      g.setAttribute('rock', new THREE.BufferAttribute(new Float32Array(n).fill(rk), 1));
    } else if (kind === 'metal' && !g.attributes.finish) {
      g.setAttribute('finish',finishAttribute(n));
    }
    g.clearGroups(); return g;
  };
  const put = (kind, g, c, sp, rk) => { G[kind].push(prep(g, c, sp, rk, kind)); };
  // a smooth, lumpy sphere (shared vertices, so it shades round instead of faceted)
  const blob = (rad, detail, amp = 0.3, freq = 1.4, sy = 1, seedv = 0) => {
    let g = new THREE.IcosahedronGeometry(rad, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (vnoise(x * freq / rad + seedv, y * freq / rad + 3.1, z * freq / rad + seedv * 0.7) - 0.5) * 2 * amp; p.setXYZ(i, x * k, y * k * sy, z * k); }
    g.computeVertexNormals(); return g;
  };
  const HK = S1 ? .56 : 0.25;
  const halo = (x, y, z, c, k = 1) => halos.push(x, y, z, c.r * k * HK, c.g * k * HK, c.b * k * HK);

  // ---------------- collider + mesh builders ----------------
  const cyl = (x, z, r, top, h, o = {}) => { const c = { type: 'cyl', x, z, r, min: new V3(x - r, top - h, z - r), max: new V3(x + r, top, z + r), ...o }; W.colliders.push(c); return c; };
  const addBox = (cx, top, cz, w, d, h = 1, o = {}) => {
    if (!o.noMesh) {
      const g = new THREE.BoxGeometry(w, h, d).translate(cx, top - h / 2, cz);
      if (o.panel) topFinish(g, FinishTile.OBSERVATORY, cx, o.panel.z, o.panel.width, o.panel.span);
      put(o.kind || 'metal', g, o.color || STEEL);
    }
    const c = { type: 'box', min: new V3(cx - w / 2, top - h, cz - d / 2), max: new V3(cx + w / 2, top, cz + d / 2), noCam: !!o.noCam };
    if (!o.noCollide) W.colliders.push(c);
    return c;
  };
  const addRamp = (cx, w, z0, y0, z1, y1, thick = 1, o = {}) => {
    const zc = (z0 + z1) / 2, d = Math.abs(z1 - z0), yTop = Math.max(y0, y1), yBot = Math.min(y0, y1) - thick, h = yTop - yBot;
    if (!o.noMesh) {
      const g = new THREE.BoxGeometry(w, h, d).translate(cx, yBot + h / 2, zc), pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) > yTop - 0.001) { const t = (pos.getZ(i) - z0) / (z1 - z0); pos.setY(i, y0 + (y1 - y0) * Math.max(0, Math.min(1, t))); }
      g.computeVertexNormals(); put(o.kind || 'metal', g, o.color || STEEL);
    }
    const c = { type: 'ramp', min: new V3(cx - w / 2, yBot, Math.min(z0, z1)), max: new V3(cx + w / 2, yTop, Math.max(z0, z1)), z0, y0, z1, y1, noCam: true };
    if (!o.noCollide) W.colliders.push(c);
    return c;
  };
  const tube = (x0, y0, z0, x1, y1, z1, r, kind, c) => {
    const a = new V3(x0, y0, z0), b = new V3(x1, y1, z1), len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, 12, 1);
    g.applyMatrix4(_m.compose(a.clone().add(b).multiplyScalar(0.5), _q.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()), new V3(1, 1, 1)));
    put(kind, g, kind === 'glow' ? c.clone().multiplyScalar(0.55) : c);
  };

  // a floating rock island: one smooth skin (sparkly moss on top, boulders down the sides) so it shades round, not faceted
  const GRASS = new THREE.Color(), RC = new THREE.Color();
  const grassAt = (c, x, z, sv, rr) => {
    const n = vnoise(x * 0.3 + sv, 0, z * 0.3), n2 = vnoise(x * 0.9 + 7, 3, z * 0.9);
    c.copy(TEAL).lerp(PURP, sstep(0.38, 0.62, n)).multiplyScalar(0.6 + 0.45 * n2); c.lerp(RIM, sstep(0.84, 1, rr) * 0.55);
  };
  const rockIsland = (cx, top, cz, r, depth, o = {}) => {
    const straight = o.straight ?? Math.min(depth * 0.25, 1.8), far = !!o.far, sv = R() * 50, lnX = o.col ? (vnoise(sv, 1.3, 7.1) - 0.5) * 0.3 * (o.lean ?? 1) : 0, lnZ = o.col ? (vnoise(sv, 4.7, 2.9) - 0.5) * 0.3 * (o.lean ?? 1) : 0;
    const nA = Math.max(far ? 18 : 28, Math.min(far ? 40 : 100, Math.round(r * (far ? 4 : 8.5))));
    const colm = !!o.col, M = far ? (colm ? 12 : 8) : Math.max(9, Math.min(colm ? 26 : 17, Math.round(depth * (colm ? 1.15 : 1.4)))), ts = Math.min(0.8, straight / depth);
    const pos = [], colr = [], spk = [], rck = [], idx = [];
    const v = (x, y, z, c, sp, rk) => { pos.push(x, y, z); colr.push(c.r, c.g, c.b); spk.push(sp); rck.push(rk); };
    const outline = (a) => 1 + 0.045 * vnoise(Math.cos(a) * 2.3 + sv, 3.3, Math.sin(a) * 2.3 + sv);
    grassAt(GRASS, cx, cz, sv, 0); v(cx, top, cz, GRASS, 1, 0);
    const rows = [];
    for (const f of (far ? [0.55, 0.92] : [0.3, 0.55, 0.75, 0.9, 0.97])) rows.push({ f, dy: 0, kind: 0 });
    rows.push({ f: 1.0, dy: -0.045, kind: 1 }, { f: 1.012, dy: -0.15, kind: 2 }, { f: 0.99, dy: -0.3, kind: 3 });
    for (let j = 1; j <= M; j++) rows.push({ t: j / M, kind: 4 });
    const fq = 0.6 / Math.max(1, Math.min(1.6, r / 5)), ampK = Math.min(1, r / 3.5);
    for (const row of rows) for (let i = 0; i < nA; i++) {
      const a = i / nA * TAU, ca = Math.cos(a), sa = Math.sin(a), ol = outline(a);
      if (row.kind < 4) {
        const rad = r * row.f * (row.f > 0.95 ? ol : 1 + (ol - 1) * row.f), x = cx + ca * rad, z = cz + sa * rad;
        grassAt(GRASS, x, z, sv, row.f);
        if (row.kind === 2) GRASS.multiplyScalar(0.62); else if (row.kind === 3) GRASS.multiplyScalar(0.42).lerp(ROCK_A, 0.35);
        v(x, top + row.dy, z, GRASS, row.kind === 0 ? 1 : row.kind === 1 ? 0.9 : row.kind === 2 ? 0.5 : 0.15, row.kind === 3 ? 0.6 : 0);
      } else {
        const t = row.t, last = t >= 0.999;
        const uu = (t - ts) / (1 - ts);
        let prof = t <= ts ? 0.96 - 0.06 * (t / ts) : colm ? 0.9 - (o.waist ?? 0.1) * Math.sin(Math.PI * Math.min(1, uu * 1.25)) + (o.flare ?? 0.16) * uu * uu : 0.9 * Math.pow(1 - uu, 0.78);
        if (colm && t > ts) { // ledges that step in and out with height, and big lopsided buttresses
          const k = sstep(0, 0.12, uu), st = vnoise(sv * 1.7, uu * (far ? 3.2 : 5.5), 3.3) - 0.5;
          prof += k * (st * 0.2 + (Math.abs(st) < 0.07 ? 0.05 : 0) + (vnoise(ca * 1.15 + sv, uu * 2.6 + sv, sa * 1.15 + sv) - 0.5) * 0.4 + (vnoise(ca * 3.1 + sv, uu * 6.0, sa * 3.1 - sv) - 0.5) * 0.12);
        }
        let rad = r * prof * ol, y = top - 0.3 - (depth - 0.3) * t;
        if (last && !colm) rad = r * 0.03;
        else {
          const px = cx + ca * rad, pz = cz + sa * rad, w = worley3(px * fq, y * fq * (colm ? 0.5 : 1.7) + sv, pz * fq), edge = w[1] - w[0];
          const taper = t <= ts ? 0.55 : 1;
          rad += ((0.6 - w[0]) * 0.75 * sstep(0, 0.16, edge) - (1 - sstep(0, 0.1, edge)) * 0.16) * ampK * taper;
          rad *= 1 + (vnoise(ca * 1.7 + sv, t * 3, sa * 1.7 + sv) - 0.5) * (t <= ts ? 0.05 : 0.3);
          y += (vnoise(ca * 2.5 + sv, 9, sa * 2.5 + t * 9) - 0.5) * depth * 0.07;
        }
        const ln = colm && t > ts ? uu * uu * depth : 0, x = cx + ca * rad + lnX * ln, z = cz + sa * rad + lnZ * ln;
        const band = 0.82 + 0.34 * vnoise(0.3 + sv, y * 1.9, 0.7), ao = t < 0.12 ? 0.62 + 3 * t : 1;
        RC.copy(ROCK_A).lerp(ROCK_B, sstep(0.05, 0.95, t)).multiplyScalar(band * ao).lerp(DEEP, sstep(0.6, 1, t) * 0.5);
        let moss = 0;
        if (t < 0.3) { moss = sstep(0.5, 0.78, vnoise(ca * 5 + sv, 1.7, sa * 5 + sv)) * (1 - t / 0.3) * 0.85; if (moss > 0) { grassAt(GRASS, x, z, sv, 1); RC.lerp(GRASS.multiplyScalar(0.6), moss); } }
        v(x, y, z, RC, moss * 0.6, 1 - moss * 0.7);
      }
    }
    RC.copy(ROCK_B); v(cx, top - depth - 0.25, cz, RC, 0, 1);
    for (let i = 0; i < nA; i++) idx.push(0, 1 + (i + 1) % nA, 1 + i);
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nA; i++) {
      const a = 1 + j * nA + i, b = 1 + j * nA + (i + 1) % nA, c = a + nA, d = b + nA;
      idx.push(a, b, c, b, d, c);
    }
    const tip = 1 + rows.length * nA, lastRow = 1 + (rows.length - 1) * nA;
    for (let i = 0; i < nA; i++) idx.push(lastRow + i, lastRow + (i + 1) % nA, tip);
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setAttribute('sparkle', new THREE.Float32BufferAttribute(spk, 1)); g.setAttribute('rock', new THREE.Float32BufferAttribute(rck, 1));
    g.setIndex(idx); g.computeVertexNormals();
    G.matte.push(g);
    if (!far || o.grass) W.isles.push({ cx, top, cz, r, sv, far });
    if (o.noCollide) return null;
    return cyl(cx, cz, r, top, o.h ?? straight + 0.4, o.c);
  };
  const col2 = new THREE.Color();

  // round, cloud-like trees: a bent trunk and smooth clumps of sparkling leaves
  const tree = (x, y, z, s = 1, magenta = false, solid = true, far = false) => {
    const th = 1.5 * s, bend = (R() - 0.5) * 0.5 * s, ba = R() * TAU;
    const tg = new THREE.CylinderGeometry(0.1 * s, 0.2 * s, th, far ? 7 : 12, far ? 2 : 5), tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) { const hy = tp.getY(i) / th + 0.5, k = 1 + 0.9 * Math.pow(1 - hy, 4), off = Math.sin(hy * Math.PI * 0.5) * bend; tp.setXYZ(i, tp.getX(i) * k + Math.cos(ba) * off, tp.getY(i), tp.getZ(i) * k + Math.sin(ba) * off); }
    tg.computeVertexNormals(); tg.translate(x, y + th / 2, z);
    put('matte', tg, (c, px, py) => c.copy(WOOD_D).multiplyScalar(0.8 + 0.5 * (py - y) / th), 0, 0.25);
    const tx = x + Math.cos(ba) * bend, tz = z + Math.sin(ba) * bend;
    const base = magenta ? C(.93,.053,.196) : S1 ? C(.49,.055,.39) : C(.96,.265,.019);
    const hi = magenta ? C(1.5,.39,.12) : S1 ? C(1.18,.13,.74) : C(1.3,.76,.13);
    const lo = S1 ? C(.091,.007,.145) : C(.20,.02,.016);
    const clumps = [[0, th + 0.72 * s, 0, 1.1 * s], [0.72 * s, th + 0.24 * s, 0.3 * s, 0.72 * s], [-0.64 * s, th + 0.34 * s, -0.4 * s, 0.78 * s], [0.08 * s, th + 0.28 * s, -0.72 * s, 0.6 * s], [-0.2 * s, th + 0.16 * s, 0.68 * s, 0.6 * s]];
    for (const [ox, oy, oz, rr] of (far ? clumps.slice(0, 3) : clumps)) {
      const g = blob(rr, far ? 2 : 4, 0.14, 1.9, 0.86, x + ox * 3), cy0 = y + oy, sv = R() * 20;
      g.translate(tx + ox, cy0, tz + oz);
      put('matte', g, (c, px, py, pz, nx, ny) => {
        const h = sstep(-rr * 0.8, rr * 0.8, py - cy0), n = vnoise(px * 1.3 + sv, py * 1.3, pz * 1.3);
        c.copy(lo).lerp(base, sstep(0.0, 0.55, h)).multiplyScalar(0.75 + 0.6 * h).lerp(hi, sstep(0.35, 0.8, n) * 0.55 * h + Math.max(0, ny) * 0.22);
      }, -0.85, 0); // negative sparkle selects the leaf texture on a crown
    }
    if (solid) cyl(x, z, 0.26 * s, y + th, th, { noCam: true });
  };
  // glowing mushrooms, pebbles and little flowers scattered round the rim of an island
  const decor = (cx, top, cz, r, n, sd = 0) => {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, rr = r * (0.72 + R() * 0.22), x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, kind = (i + sd) % 3, s = 0.7 + R() * 0.7;
      if (kind === 0) {
        const c0 = [CYAN, PINK, VIOLET][Math.floor(R() * 3)];
        for (let k = 0; k < 3; k++) {
          const mx = x + (R() - 0.5) * 0.6, mz = z + (R() - 0.5) * 0.6, hgt = (0.16 + R() * 0.2) * s, cr = (0.1 + R() * 0.09) * s;
          put('matte', new THREE.CylinderGeometry(cr * 0.28, cr * 0.4, hgt, 8).translate(mx, top + hgt / 2, mz), C(0.75, 0.7, 0.85));
          put('glow', new THREE.SphereGeometry(cr, 14, 7, 0, TAU, 0, Math.PI / 2).scale(1, 0.75, 1).translate(mx, top + hgt - 0.01, mz), c0.clone().multiplyScalar(0.42));
        }
        halo(x, top + 0.3, z, c0, 0.1);
      } else if (kind === 1) {
        for (let k = 0; k < 3; k++) { const pr = (0.12 + R() * 0.2) * s; put('matte', blob(pr, 2, 0.22, 1.5, 0.7, i * 3 + k).translate(x + (R() - 0.5) * 0.9, top + pr * 0.3, z + (R() - 0.5) * 0.9), (c) => c.copy(ROCK_A).multiplyScalar(0.8 + R() * 0.3), 0, 1); }
      } else {
        const c0 = [GOLD, PINK, CYAN][Math.floor(R() * 3)];
        for (let k = 0; k < 5; k++) { const fx = x + (R() - 0.5) * 0.8, fz = z + (R() - 0.5) * 0.8, hgt = 0.12 + R() * 0.16; put('matte', new THREE.CylinderGeometry(0.012, 0.012, hgt, 5).translate(fx, top + hgt / 2, fz), C(0.15, 0.5, 0.4)); put('glow', new THREE.SphereGeometry(0.045, 8, 6).translate(fx, top + hgt, fz), c0.clone().multiplyScalar(0.5)); }
      }
    }
  };
  const crystals = (x, y, z, n, s, c0, lit = true) => {
    for (let i = 0; i < n; i++) {
      const h = s * (0.7 + R() * 1.0) * (i === 0 ? 1.5 : 1), w = h * (0.15 + R() * 0.06);
      const g = new THREE.CylinderGeometry(0.02, w * 0.8, h, 6, 2), p = g.attributes.position, k = w / ((0.02 + w * 0.8) / 2);
      for (let v = 0; v < p.count; v++) if (Math.abs(p.getY(v)) < 0.001) p.setXYZ(v, p.getX(v) * k, h * 0.22, p.getZ(v) * k);
      g.translate(0, h / 2, 0);
      const an = R() * TAU, off = i === 0 ? 0 : s * (0.25 + R() * 0.45), tilt = i === 0 ? 0.08 : 0.2 + R() * 0.4;
      tf(g, x + Math.cos(an) * off, y - 0.12, z + Math.sin(an) * off, Math.sin(an) * tilt, 0, -Math.cos(an) * tilt);
      const fg = flat(g), yb = y, ht = h;
      put('gem', fg, (c, px, py) => { const tip = Math.max(0, (py - yb) / ht); c.copy(c0).multiplyScalar(0.3 + 0.7 * tip); });
    }
    if (lit) { halo(x, y + s * 0.8, z, c0, 0.22); W.chimes.push({ x, y, z, r: s * 0.95 + 0.35, note: W.chimes.length, color: c0, t: 0 }); }
  };
  const lantern = (x, y, z, hgt = 2.2, c0 = WARM) => {
    put('matte', new THREE.CylinderGeometry(0.06, 0.085, hgt, 10).translate(x, y + hgt / 2, z), WOOD_D);
    put('matte', new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8).rotateZ(Math.PI / 2).translate(x + 0.2, y + hgt - 0.05, z), WOOD_D);
    put('glow', new THREE.SphereGeometry(0.17, 18, 12).scale(1, 1.25, 1).translate(x + 0.4, y + hgt - 0.38, z), c0);
    put('metal', new THREE.ConeGeometry(0.21, 0.17, 16).translate(x + 0.4, y + hgt - 0.1, z), BRASS);
    put('metal', new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16).translate(x + 0.4, y + hgt - 0.62, z), BRASS);
    put('metal', new THREE.TorusGeometry(0.175, 0.012, 6, 20).rotateX(Math.PI / 2).translate(x + 0.4, y + hgt - 0.38, z), BRASS);
    halo(x + 0.4, y + hgt - 0.38, z, c0, 0.5);
  };
  const neonRail = (x, y, z0, z1, c0, post = 0.5) => {
    tube(x, y + post, z0, x, y + post, z1, 0.05, 'glow', c0);
    const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 3.5) + 1);
    for (let i = 0; i < n; i++) { const z = lerp(z0, z1, i / (n - 1)); put('metal', new THREE.CylinderGeometry(0.05, 0.07, post, 12).translate(x, y + post / 2, z), STEEL_D); }
  };

  // brass gears (one geometry per tooth count/axis, scaled per instance)
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0b455, metalness: 0.78, roughness: 0.38, envMapIntensity: 1.7, emissive: new THREE.Color(0.1, 0.055, 0.012) });
  const gearCache = {};
  const gearGeo = (teeth, solid, axis) => {
    const key = teeth + (solid ? 's' : 'h') + axis; if (gearCache[key]) return gearCache[key];
    const sh = new THREE.Shape(), ri = 0.86;
    for (let i = 0; i < teeth; i++) {
      const a0 = i / teeth * TAU, da = TAU / teeth;
      [[ri, 0], [ri, 0.2], [1, 0.3], [1, 0.7], [ri, 0.8]].forEach(([r, f], k) => { const a = a0 + f * da, x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0 && k === 0) sh.moveTo(x, y); else sh.lineTo(x, y); });
    }
    sh.closePath();
    if (!solid) {
      const hole = (cx, cy, r) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, TAU, true); sh.holes.push(p); };
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; hole(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.17); }
    }
    let g = new THREE.ExtrudeGeometry(sh, { depth: 0.84, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.022, bevelOffset: -0.022, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.42);
    const hub = new THREE.CylinderGeometry(0.2, 0.2, 1.3, 20).rotateX(Math.PI / 2).toNonIndexed();
    const parts = [g.index ? g.toNonIndexed() : g, hub];
    if (!solid) for (const zz of [-0.5, 0.5]) { parts.push(new THREE.TorusGeometry(0.76, 0.035, 8, 40).translate(0, 0, zz).toNonIndexed()); parts.push(new THREE.TorusGeometry(0.3, 0.035, 8, 24).translate(0, 0, zz).toNonIndexed()); }
    g.clearGroups(); for (const q of parts) { q.deleteAttribute('uv'); q.clearGroups(); } g = mergeGeometries(parts);
    g.setAttribute('gp', g.attributes.position.clone());
    if (axis === 'y') g.rotateX(-Math.PI / 2); else if (axis === 'x') g.rotateY(Math.PI / 2);
    return gearCache[key] = g;
  };
  const addGear = (x, y, z, rad, thick, axis, speed, o = {}) => {
    const m = new THREE.Mesh(gearGeo(o.teeth || Math.max(9, Math.round(rad * 6)), !!o.solid, axis), brassMat);
    if (axis === 'y') m.scale.set(rad, thick, rad); else if (axis === 'x') m.scale.set(thick, rad, rad); else m.scale.set(rad, rad, thick);
    m.position.set(x, y, z); m.castShadow = !o.far; m.receiveShadow = !o.far; scene.add(m);
    W.gears.push({ mesh: m, axis, speed, phase: o.phase || 0 });
    return m;
  };
  const gearPlatform = (x, top, z, rad, speed) => {
    addGear(x, top - 0.175, z, rad, 0.35, 'y', speed, { solid: true });
    return cyl(x, z, rad * 0.93, top, 0.35, { spin: speed, noCam: true });
  };

  // Keep the route clear. Sectors use optional hints. The Hall keeps its plaques.
  const tucked = LV >= 1; let tipTex = null; const tipMats = {}; W.tips = [];
  const tipMat = (accent) => tipMats[accent] || (tipMats[accent] = new THREE.MeshBasicMaterial({ map: tipTex || (tipTex = canvasTex(128, 128, (g, w, h) => {
    g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4); g.fillStyle = 'rgba(40,26,78,0.72)'; g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.rect(-36, -36, 72, 72); g.fill(); g.stroke(); g.rotate(-Math.PI / 4);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 62px "Saira Condensed", "Arial Narrow", sans-serif'; g.fillText('?', 0, 4); g.restore();
  })), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(accent).multiplyScalar(1.3) }));
  const tipGeo = tucked ? new THREE.PlaneGeometry(0.62, 0.62) : null;
  const sign = (x, y, z, lines, accent = '#5fe0ff', ry = 0) => {
    if (tucked) { const mk = new THREE.Mesh(tipGeo, tipMat(accent)); mk.position.set(x, y - 0.3, z); mk.renderOrder = 2; scene.add(mk); W.tips.push({ mk, lines, y0: y - 0.3, want: 0, near: 0, auto: false, asked: false, d: 0, k: 0 }); return; }
    const tex = canvasTex(1024, 360, (g, w, h) => {
      const ch = 34;
      g.beginPath(); g.moveTo(ch, 6); g.lineTo(w - 6, 6); g.lineTo(w - 6, h - ch); g.lineTo(w - ch, h - 6); g.lineTo(6, h - 6); g.lineTo(6, ch); g.closePath();
      g.fillStyle = 'rgba(22,10,48,0.66)'; g.fill(); g.strokeStyle = accent; g.lineWidth = 5; g.stroke();
      g.fillStyle = accent; g.fillRect(40, 44, 10, 84);
      g.textBaseline = 'middle';
      g.fillStyle = '#fbf6ff'; g.font = '700 84px "Saira Condensed", "Arial Narrow", sans-serif'; g.fillText(lines[0], 72, 92, w - 120);
      g.fillStyle = '#cdbdf2'; g.font = '500 58px "Saira Condensed", "Arial Narrow", sans-serif';
      if (lines[1]) g.fillText(lines[1], 72, 196, w - 120);
      if (lines[2]) g.fillText(lines[2], 72, 272, w - 120);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.62), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, color: C(1.3, 1.3, 1.3) }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); W.signs.push({ mesh: m, tex, baseY: y });
  };

  // ---------------- pickups ----------------
  const drop = (x, y, z, big = false, well = -1) => { const d = { pos: new V3(x, y, z), big, taken: false, well, t: 0, phase: W.drops.length * 0.7 }; W.drops.push(d); return d; };
  const line = (x0, y0, z0, x1, y1, z1, n) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); drop(lerp(x0, x1, t), lerp(y0, y1, t), lerp(z0, z1, t)); } };
  const ring = (cx, y, cz, r, n, well = -1, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; drop(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, false, well); } };
  const well = (x, y, z) => {
    const idx = W.wells.length; W.wells.push({ pos: new V3(x, y, z) });
    put('metal', new THREE.CylinderGeometry(1.05, 1.2, 0.3, 36, 1).translate(x, y + 0.15, z), BRASS);
    put('glow', new THREE.CylinderGeometry(0.86, 0.86, 0.04, 36).translate(x, y + 0.31, z), C(0.55, 0.9, 1.25));
    cyl(x, z, 1.1, y + 0.3, 0.3, { noCam: true });
    ring(x, y + 1.15, z, 0.62, 8, idx); halo(x, y + 0.6, z, CYAN, 0.3);
  };
  const core = (x, y, z, r = 1.3) => W.cores.push({ pos: new V3(x, y, z), r, taken: false });
  const mold = (form, x, y, z, c0) => W.molds.push({ form, pos: new V3(x, y + 1.15, z), color: c0, taken: false });
  const checkpoint = (x, y, z, r = 1.6) => { W.checkpoints.push({ pos: new V3(x, y, z), r, active: W.checkpoints.length === 0, pulse: 0 }); W.noGrass.push({ x, z, y, r0: 0.76, r1: 1.14 }); };

  // everything a level needs to describe itself
  const K = { THREE, W, scene, opts, touch, G, put, prep, blob, halo, cyl, addBox, addRamp, tube, tf, flat, rockIsland, grassAt, tree, decor, crystals, lantern, neonRail, addGear, gearPlatform, sign, drop, line, ring, well, core, mold, checkpoint,
    brassMat, canvasTex, C, V3, TAU, R, h3, vnoise, worley3, sstep, lerp, mergeGeometries, mergeVertices, SUN,
    COL: { CYAN, PINK, GOLD, VIOLET, WARM, STEEL, STEEL_D, BRASS, WOOD, WOOD_D, ROCK_A, ROCK_B, TEAL, PURP, STONE } };
  let level2 = null;
  if (L1) {
  // =====================================================================
  // 0. Start: riveted steel bridge out of the sector gate
  // =====================================================================
  checkpoint(0, 0, 8);
  rockIsland(0, -0.5, 11.5, 4.6, 7, { noCollide: true });
  addBox(0, 0, 4.35, 5, 22.7, 0.5, { panel: { width: 2.8, span: 3, z: 8 } });
  for (const sx of [-1, 1]) {
    addBox(sx * 2.39, 0.5, 4.35, 0.22, 22.7, 0.95, { color: STEEL_D, noCam: true });
    addBox(sx * 1.5, -0.5, 2, 0.3, 18, 0.55, { color: STEEL_D, noCollide: true });
    for (let z = 15.4; z > -6.9; z -= 0.6) rivets.push(sx * 2.27, 0.3, z, sx * 2.51, 0.3, z);
    // Keep the turntable open. The inlaid rails lead into the arch
    // without running a bright horizontal line through the title.
    neonRail(sx * 2.39, 0.5, 3.06, -6.6, sx < 0 ? PINK : CYAN, 0.35);
    addGear(sx * 2.72, -0.35, 7.2, 1.35, 0.22, 'x', sx * 0.5);
    addGear(sx * 2.72, -0.1, 5.0, 0.9, 0.22, 'x', -sx * 0.75, { phase: 0.3 });
    addGear(sx * 2.72, -0.45, -3.6, 1.5, 0.22, 'x', -sx * 0.45);
    addGear(sx * 2.72, -0.1, -5.95, 0.85, 0.22, 'x', sx * 0.8, { phase: 0.2 });
    gearPlatform(sx * 4.35, -0.5, 1.5, 1.7, sx * 0.4);
    put('metal', new THREE.CylinderGeometry(0.16, 0.16, 1.2, 14).rotateZ(Math.PI / 2).translate(sx * 3.3, -0.72, 1.5), STEEL_D);
    drop(sx * 4.35, 0.3, 1.5, true);
  }
  for (let z = 15.5; z > -6.6; z -= 3) { put('metal', new THREE.BoxGeometry(4.5, 0.016, 0.14).translate(0, 0.008, z), STEEL_D); for (let x = -2; x <= 2; x += 0.5) rivets.push(x, 0.012, z + 0.2); }
  // Split the arrival gate into two engine pylons. Keep the centre low so
  // the chase camera can follow both a slide and a rising Forge balloon.
  addBox(0, .48, 15.69, 5.5, .64, .98, { color: STEEL_D, noCam: true });
  put('brass',new THREE.BoxGeometry(5.6,.1,.7).translate(0,.5,15.69),BRASS);
  for(const side of [-1,1]) {
    const x=side*3.82;
    addBox(x,2.18,11.88,1.16,1.14,2.72,{color:STEEL_D});
    put('brass',new THREE.BoxGeometry(1.3,.25,1.26).translate(x,2.25,11.88),BRASS);
    put('glow',new THREE.BoxGeometry(.11,1.87,1.22).translate(x,1.21,11.88),side<0?PINK:CYAN);
    addGear(x,3.11,11.88,1.08,.25,'z',.28*side);
    for(let n=0;n<5;n++)
      put('glow',tf(new THREE.BoxGeometry(.25,.075,.05),side*(.5+n*.44),.28,15.358,0,0,-side*.32),side<0?PINK:CYAN);
  }
  for(let i=0;i<5;i++) drop(.84*Math.cos(i*.98),.69,2.4-i*2);
  // secret: a maintenance deck slung under the bridge, spotted from the gear platforms
  {
    const dy = -3.4;
    addBox(1.8, dy, -0.6, 6.4, 9.6, 0.3, { color: STEEL_D });
    for (let z = 3.4; z > -5.2; z -= 2.4) put('metal', new THREE.BoxGeometry(6.0, 0.016, 0.12).translate(1.8, dy + 0.008, z), STEEL);
    for (const [hx, hz] of [[-1.2, 3.9], [-1.2, -5.1], [4.8, 3.9], [4.8, -5.1]]) put('metal', new THREE.CylinderGeometry(0.05, 0.05, 2.95, 8).translate(hx > 2.5 ? 2.45 : hx, dy + 1.45, hz), STEEL_D);
    for (const hz of [-5.38, 4.18]) tube(-1.3, dy + 0.5, hz, 4.9, dy + 0.5, hz, 0.04, 'glow', GOLD);
    put('matte', new THREE.BoxGeometry(1.5, 0.7, 0.7).translate(-0.4, dy + 0.35, 2.9), WOOD); put('matte', new THREE.BoxGeometry(0.7, 0.5, 0.6).translate(-0.3, dy + 0.95, 2.9), C(0.52, 0.34, 0.2));
    addBox(-0.4, dy + 0.7, 2.9, 1.5, 0.7, 0.7, { noMesh: true, noCam: true });
    put('glow', new THREE.SphereGeometry(0.13, 14, 10).translate(0.4, dy + 2.45, -0.6), WARM); halo(0.4, dy + 2.45, -0.6, WARM, 0.5);
    put('metal', new THREE.CylinderGeometry(0.012, 0.012, 0.45, 5).translate(0.4, dy + 2.7, -0.6), STEEL_D);
    addGear(-1.15, dy + 1.2, -2.2, 0.8, 0.16, 'x', 0.9); addGear(-1.15, dy + 1.95, -3.3, 0.5, 0.16, 'x', -1.44, { phase: 0.2 });
    sign(1.6, dy + 2.0, -5.2, ['MAINTENANCE DECK', 'You looked down. Respect.', 'The spring pad goes back up'], '#ffd35a');
    drop(0.4, dy + 0.75, -0.6, true); drop(1.6, dy + 0.75, -2.6, true); drop(-0.4, dy + 0.75, 0.9, true);
    W.zones.deck = { min: new V3(-1.4, dy - 0.2, -5.4), max: new V3(5.0, dy + 0.4, 4.2) };
    W.padSpots = [[4.15, dy, -4.4, 17.4]];
  }

  // =====================================================================
  // 1. Island A: pond, waterfall, windmill mound, gear steps, spring pad
  // =====================================================================
  rockIsland(0, 0, -19, 12, 12, { straight: 2 });
  sign(-3.6, 2.4, -9.2, touch ? ['MOVE · LEFT STICK', 'Jump with the JUMP button', 'Drag the screen to look around'] : ['MOVE · W A S D', 'Jump with SPACE', 'Drag the mouse to look around'], '#5fe0ff', 0.4);
  sign(8.4, 2.9, -18.6, ['MERCURY DROPLETS', 'Fill the vial: mass powers', 'plates and the Alloy Forge'], '#ffd35a', -0.75);
  tree(-5.5, 0, -12.5, 1.25); tree(5.6, 0, -10.6, 0.85, true); tree(8.6, 0, -22.6, 1.05, true); tree(-9.6, 0, -16.5, 0.8);
  crystals(-2.9, 0, -9.6, 4, 0.9, PINK); crystals(5.0, 0, -19.6, 5, 1.0, CYAN); crystals(0.2, 0, -29.8, 4, 0.8, VIOLET); crystals(-10.2, 0, -20.6, 3, 0.7, CYAN);
  lantern(-2.1, 0, -7.6, 2.3); lantern(1.7, 0, -7.6, 2.3);
  for(let i=0;i<6;i++) drop(.46*i-.64*Math.sin(i*1.18+.8),.72,-9.5-3.02*i);
  ring(-5.5, 0.75, -12.5, 1.7, 5, -1, 0.5);
  // pond + waterfall
  {
    const pc = new V3(7.2, 0.04, -16.5), dir = new V3(pc.x, 0, pc.z + 19).normalize(), rim = new V3(dir.x * 12, 0.03, -19 + dir.z * 12), right = new V3(-dir.z, 0, dir.x);
    const isleA = W.isles.find(q => q.cz === -19 && q.r === 12), outA = Math.atan2(dir.z, dir.x);
    // a low pebble bank holds the water in; it dips where the stream runs out
    {
      const prof = [[1.76, -0.012], [1.9, 0.03], [2.04, 0.072], [2.2, 0.084], [2.42, 0.058], [2.64, 0.02], [2.84, -0.012]].map(([r, y]) => new THREE.Vector2(r, y));
      const bank = new THREE.LatheGeometry(prof, 64), bp = bank.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), an = Math.atan2(z, x);
        let da = Math.abs(an - outA); if (da > Math.PI) da = TAU - da;
        const gap = sstep(0.27, 0.6, da), lump = 0.75 + 0.5 * vnoise(Math.cos(an) * 2.6 + 4, 1.3, Math.sin(an) * 2.6), wob = 1 + 0.035 * (vnoise(Math.cos(an) * 3.1, 7.7, Math.sin(an) * 3.1 + 2) - 0.5);
        bp.setXYZ(i, x * wob, y > 0 ? y * lump * gap - (1 - gap) * 0.012 : y, z * wob);
      }
      bank.computeVertexNormals(); bank.translate(pc.x, 0, pc.z);
      put('matte', bank, (c, x, y, z) => {
        const rr = Math.hypot(x - pc.x, z - pc.z), n = vnoise(x * 4.1, 2.2, z * 4.1);
        c.setRGB(0.25, 0.25, 0.35).multiplyScalar(0.7 + 0.55 * n).lerp(col2.setRGB(0.1, 0.17, 0.22), sstep(2.08, 1.9, rr) * 0.85);
        if (rr > 2.3) { grassAt(GRASS, x, z, isleA.sv, Math.hypot(x, z + 19) / 12); c.lerp(GRASS, sstep(2.3, 2.76, rr)); }
      }, 0, 0.45);
    }
    // the water: rippled surface, a refracted pebble bed that sinks into teal, caustics, foam along the bank
    const pondU = { uDuck: { value: new V3(0, 0, 1) }, uWalk: { value: new V3(0, 0, 0) } };
    const pondMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.1, envMapIntensity: 2.2 });
    pondMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = W.uTime; sh.uniforms.uDet = { value: W.detailTex }; sh.uniforms.uDuck = pondU.uDuck; sh.uniforms.uWalk = pondU.uWalk;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec2 vL;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vL = position.xz; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uTime; uniform sampler2D uDet; uniform vec3 uDuck, uWalk; varying vec3 vWPos; varying vec2 vL;
float wHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float wHgt(vec2 p){
  float t = uTime, h = 0.0;
  h += sin(dot(p, vec2(2.9, 1.6)) + t * 1.25) * 0.30;
  h += sin(dot(p, vec2(-2.1, 3.7)) - t * 1.6) * 0.22;
  h += sin(dot(p, vec2(6.4, -4.6)) + t * 2.5) * 0.10;
  h += sin(dot(p, vec2(-8.6, -7.4)) - t * 3.0) * 0.06;
  h += (wNoise(p * 5.0 + vec2(t * 0.45, -t * 0.3)) - 0.5) * 0.36;
  float dd = length(p - uDuck.xy); h += sin(dd * 15.0 - t * 6.5) * exp(-dd * 1.8) * 0.75 * uDuck.z;
  float dw = length(p - uWalk.xy); h += sin(dw * 13.0 - t * 9.0) * exp(-dw * 1.5) * 1.1 * uWalk.z;
  return h;
}
float wCaust(vec2 p, float t){
  vec2 q = p; float c = 0.0, a = 1.0;
  for (int i = 0; i < 3; i++){
    q += vec2(sin(q.y * 1.7 + t * 0.9 + float(i) * 1.3), cos(q.x * 1.9 - t * 0.7 + float(i) * 2.1)) * 0.55;
    c += a * abs(sin(q.x * 2.3) * sin(q.y * 2.1)); a *= 0.6; q *= 1.7;
  }
  return pow(1.0 - clamp(c / 1.96, 0.0, 1.0), 6.0);
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  float wr = length(vL) / 2.0;
  float wh0 = wHgt(vL), whx = wHgt(vL + vec2(0.035, 0.0)), whz = wHgt(vL + vec2(0.0, 0.035));
  float wAmp = 0.042 * smoothstep(1.02, 0.78, wr) + 0.006;
  vec3 wN = normalize(vec3(-(whx - wh0) / 0.035 * wAmp, 1.0, -(whz - wh0) / 0.035 * wAmp));
  vec3 wV = normalize(cameraPosition - vWPos);
  vec3 wRf = refract(-wV, wN, 0.75);
  float wSl = 1.0 / max(0.3, -wRf.y);
  float wDep = 0.85 * max(0.0, 1.0 - wr * wr) + 0.01;
  vec2 wB = vL + wRf.xz * wSl * wDep;
  wDep = 0.85 * max(0.0, 1.0 - dot(wB, wB) / 4.0) + 0.01; wB = vL + wRf.xz * wSl * wDep;
  vec4 wT = texture2D(uDet, wB * 1.55 + 0.31), wT2 = texture2D(uDet, wB * 0.37 + 0.6);
  vec3 wBed = mix(vec3(0.16, 0.2, 0.26), vec3(0.72, 0.68, 0.62), smoothstep(0.3, 0.75, wT.b)) * (0.6 + 0.7 * wT2.b);
  wBed *= 1.0 + 3.2 * wCaust(wB * 2.6, uTime) * smoothstep(0.02, 0.3, wDep);
  vec3 wAbs = exp(-wDep * (1.0 + wSl) * vec3(3.6, 1.25, 1.05));
  vec3 wCol = wBed * wAbs + vec3(0.008, 0.13, 0.21) * (1.0 - wAbs.g);
  float wAng = atan(vL.y, vL.x + 1e-5);
  float wLap = wr + 0.012 * sin(wAng * 7.0 + uTime * 1.3) + 0.009 * sin(wAng * 13.0 - uTime * 2.1) + 0.014 * wh0;
  float wFoam = smoothstep(0.925, 0.955, wLap) * (0.25 + 0.6 * wNoise(vL * 11.0 + uTime * 0.3));
  wFoam = max(wFoam, smoothstep(0.865, 0.89, wLap) * smoothstep(0.915, 0.89, wLap) * 0.3 * wNoise(vL * 14.0 - uTime * 0.4));
  wCol = mix(wCol, vec3(0.7, 0.85, 0.92), wFoam);
  diffuseColor.rgb = wCol;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.6, wFoam);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.specularColor = vec3(0.085);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(1.5));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += wCol * 0.14;');
    };
    const pond = new THREE.Mesh(new THREE.CircleGeometry(2.07, 56).rotateX(-Math.PI / 2), pondMat);
    pond.position.copy(pc); pond.receiveShadow = true; scene.add(pond);
    W.pond = { x: pc.x, z: pc.z, y: pc.y, r: 1.9, U: pondU, walk: 0 };
    W.noGrass.push({ x: pc.x, z: pc.z, y: 0, r0: -1, r1: 2.7 }, { seg: [pc.x + dir.x * 2, pc.z + dir.z * 2, rim.x + dir.x * 0.4, rim.z + dir.z * 0.4], y: 0, r1: 1.02 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, rr = 0.28 + R() * 0.2; if (i === 0) continue; put('matte', blob(rr, 3, 0.2, 1.4, 0.75, i * 1.7).translate(pc.x + Math.cos(a) * 2.1, 0.08, pc.z + Math.sin(a) * 2.1), (c, x, y) => c.copy(ROCK_A).multiplyScalar(0.75 + y * 1.2), 0, 1); }
    for (const [da, rr, rd] of [[-0.5, 0.36, 2.12], [0.52, 0.3, 2.16]]) put('matte', blob(rr, 3, 0.2, 1.4, 0.75, da * 9).translate(pc.x + Math.cos(outA + da) * rd, 0.07, pc.z + Math.sin(outA + da) * rd), (c, x, y) => c.copy(ROCK_A).multiplyScalar(0.75 + y * 1.2), 0, 1);
    // secret: a quicksilver duck paddling round the pond
    {
      const dg = new THREE.Group(), chromeD = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.07, envMapIntensity: 1.9, emissive: new THREE.Color(0.04, 0.08, 0.12) });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16).scale(0.82, 0.68, 1.15), chromeD); body.position.y = 0.16; dg.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 14).rotateX(-0.9), chromeD); tail.position.set(0, 0.3, -0.3); dg.add(tail);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), chromeD); head.position.set(0, 0.45, 0.2); dg.add(head);
      const beak = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10).scale(0.95, 0.42, 1.3), brassMat); beak.position.set(0, 0.42, 0.37); dg.add(beak);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0x0a0a14 })); e.position.set(sx * 0.085, 0.5, 0.33); dg.add(e); const wg = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10).scale(0.3, 0.6, 1), chromeD); wg.position.set(sx * 0.24, 0.2, -0.02); dg.add(wg); }
      dg.traverse(m => { if (m.isMesh) m.castShadow = true; });
      scene.add(dg); W.duck = { group: dg, cx: pc.x, cz: pc.z, y: pc.y, hop: 0, t: 0, pos: new V3(pc.x, pc.y, pc.z) };
    }
    // the stream bed: a strip of wet pebbles from the bank to the lip of the island
    {
      const olA = 1 + 0.045 * vnoise(dir.x * 2.3 + isleA.sv, 3.3, dir.z * 2.3 + isleA.sv);
      const A = pc.clone().addScaledVector(dir, 1.8), B = new V3(dir.x * (12 * olA - 0.05), 0, -19 + dir.z * (12 * olA - 0.05)), bp = [], bi = [], rows = 9, colsN = [-1, -0.62, 0, 0.62, 1];
      for (let k = 0; k <= rows; k++) for (const sv2 of colsN) { const t = k / rows, hw = 0.78 + 0.26 * t; bp.push(lerp(A.x, B.x, t) + right.x * hw * sv2, 0.016 - 0.012 * Math.abs(sv2) ** 3, lerp(A.z, B.z, t) + right.z * hw * sv2); }
      for (let k = 0; k < rows; k++) for (let j = 0; j < 4; j++) { const a = k * 5 + j, b2 = a + 1, c2 = a + 5, d2 = a + 6; bi.push(a, c2, b2, b2, c2, d2); }
      const bed = new THREE.BufferGeometry(); bed.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bed.setIndex(bi); bed.computeVertexNormals();
      if (bed.attributes.normal.getY(0) < 0) bed.index.array.reverse(), bed.computeVertexNormals();
      put('matte', bed, (c, x, y, z) => {
        const sd = Math.abs((x - pc.x) * right.x + (z - pc.z) * right.z), n = vnoise(x * 4.1, 2.2, z * 4.1);
        c.setRGB(0.36, 0.37, 0.46).multiplyScalar(0.7 + 0.5 * n);
        if (sd > 0.6) { grassAt(GRASS, x, z, isleA.sv, Math.hypot(x, z + 19) / 12); c.lerp(GRASS, sstep(0.62, 1.0, sd)); }
      }, 0, 0.45);
    }
    // the stream and the falls: one ribbon whose pattern is carried along at the speed the water would really have
    const pts = [pc.clone().addScaledVector(dir, 1.5), rim.clone().addScaledVector(dir, -0.4), rim.clone().addScaledVector(dir, 0.45).setY(-0.25), rim.clone().addScaledVector(dir, 0.85).setY(-1.6), rim.clone().addScaledVector(dir, 1.05).setY(-6), rim.clone().addScaledVector(dir, 1.15).setY(-17)];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3), n = 60, m = 6, pos = [], uv = [], aF = [], aA = [], aD = [], idx = [];
    let tau = 0, prev = curve.getPoint(0); const tan = new V3(), nrm = new V3();
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = curve.getPoint(t); curve.getTangent(t, tan);
      const speed = Math.sqrt(2.6 + 18 * Math.max(0, 0.03 - p.y)); tau += p.distanceTo(prev) / speed; prev = p;
      const fall = sstep(0.12, 0.8, -tan.y), wdt = 0.56 + 0.24 * sstep(0, 0.25, t) + 0.22 * t;
      nrm.crossVectors(right, tan).normalize();
      const alpha = sstep(0, 0.05, t) * (t > 0.8 ? (1 - t) / 0.2 : 1), dropK = Math.max(0, Math.min(1, (0.03 - p.y) / 16));
      for (let j = 0; j <= m; j++) {
        const sv2 = j / m * 2 - 1, bulge = 1 - sv2 * sv2, off = bulge * (0.03 + 0.14 * fall) - (1 - bulge) * 0.022 * (1 - fall);
        pos.push(p.x + right.x * wdt * sv2 + nrm.x * off, p.y + nrm.y * off, p.z + right.z * wdt * sv2 + nrm.z * off);
        uv.push(j / m, tau); aF.push(fall); aA.push(alpha); aD.push(dropK);
      }
      if (i < n) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b2 = a + 1, c2 = a + m + 1, d2 = c2 + 1; idx.push(a, b2, c2, b2, d2, c2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aFall', new THREE.Float32BufferAttribute(aF, 1)); g.setAttribute('aAlpha', new THREE.Float32BufferAttribute(aA, 1)); g.setAttribute('aDrop', new THREE.Float32BufferAttribute(aD, 1));
    g.setIndex(idx); g.computeVertexNormals();
    const fall = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime, uSun: { value: SUN } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute float aFall, aAlpha, aDrop; varying vec2 vUv; varying float vF, vA, vD; varying vec3 vWP, vN;
void main(){ vUv = uv; vF = aFall; vA = aAlpha; vD = aDrop; vN = normal; vWP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `precision highp float; varying vec2 vUv; varying float vF, vA, vD; varying vec3 vWP, vN; uniform float uTime; uniform vec3 uSun;
${GLSL_NOISE}
void main(){
  float u = vUv.x, s = abs(u * 2.0 - 1.0), ta = vUv.y - uTime;
  float n1 = noise(vec3(u * 5.0, ta * 1.5, 1.0)), n2 = noise(vec3(u * 13.0 + 4.0, ta * 3.2, 7.0)), n3 = noise(vec3(u * 31.0, ta * 6.0, 3.0));
  float streak = n1 * 0.5 + n2 * 0.33 + n3 * 0.22;
  float edge = smoothstep(1.0, 0.7, s);
  float foamFlat = smoothstep(0.62, 0.78, streak) * 0.6 + (1.0 - edge) * (0.3 + 0.5 * n2);
  float foamFall = smoothstep(0.5, 0.8, streak + 0.12 * (1.0 - edge) + 0.1 * vD);
  float foam = clamp(mix(foamFlat, foamFall, vF), 0.0, 1.0);
  vec3 N = normalize(vN + vec3(n2 - 0.5, 0.0, n3 - 0.5) * 0.55);
  vec3 V = normalize(cameraPosition - vWP);
  float fres = pow(1.0 - abs(dot(N, V)), 3.0);
  vec3 body = mix(vec3(0.08, 0.33, 0.42), vec3(0.14, 0.42, 0.68), vF) * (0.75 + 0.5 * n1);
  body += vec3(0.35, 0.28, 0.65) * fres * 0.45;
  vec3 col = mix(body, vec3(0.8, 0.9, 0.98), foam);
  vec3 H = normalize(uSun + V); col += vec3(1.0, 0.95, 0.85) * pow(max(dot(N, H), 0.0), 80.0) * 1.5 * (1.0 - foam);
  float tear = smoothstep(0.02, 0.9, vD);
  float strand = smoothstep(tear * 0.6 - 0.1, tear * 0.6 + 0.12, streak * 0.85 + 0.22 * edge);
  float a = mix(0.78 + 0.22 * foam, 0.5 + 0.45 * foam, vF) * smoothstep(1.0, 0.88, s) * strand * vA;
  gl_FragColor = vec4(col, a);
}` }));
    fall.frustumCulled = false; scene.add(fall); W.waterPos.copy(rim);
    ring(pc.x, 0.75, pc.z, 2.7, 5, -1, 1.2);
    // secret: a ledge behind the falls, with a spring pad back up
    {
      const lx = rim.x + dir.x * 2.0, lz = rim.z + dir.z * 2.0, ly = -3.4;
      rockIsland(lx, ly, lz, 2.1, 3.4, { straight: 1.1 });
      W.zones.falls = { x: lx, y: ly, z: lz, r: 2.1 };
      W.fallsSplash = new V3(rim.x + dir.x * 0.95, ly + 0.1, rim.z + dir.z * 0.95);
      crystals(lx + right.x * 1.35 + dir.x * 0.3, ly, lz + right.z * 1.35 + dir.z * 0.3, 4, 0.75, CYAN);
      drop(lx - right.x * 0.9, ly + 0.75, lz - right.z * 0.9, true); drop(lx - right.x * 1.3 + dir.x * 0.7, ly + 0.75, lz - right.z * 1.3 + dir.z * 0.7, true); drop(lx + dir.x * 0.2, ly + 0.75, lz + dir.z * 0.2, true);
      W.padSpots.push([lx + dir.x * 1.05, ly, lz + dir.z * 1.05, 15.8]);
      decor(lx, ly, lz, 1.9, 3, 0);
    }
  }
  decor(0, 0, -19, 12, 16, 0);
  // windmill mound, reached over two turning gears; an optional core sits up there
  rockIsland(-7, 3, -23, 3.6, 3.3, { straight: 3.0, h: 3 });
  {
    const wx = -8.4, wz = -24.3, by = 3, bal = by + 3.4;
    const tw = new THREE.CylinderGeometry(0.62, 1.0, 3.4, 22, 6); tw.translate(wx, by + 1.7, wz);
    put('matte', tw, (c, x, y) => c.copy(STONE).multiplyScalar(0.78 + 0.3 * vnoise(x * 2, y * 3.1, 4.2) - 0.12 * sstep(by + 1.2, by, y)), 0, 0.8);
    for (const [yy, rr] of [[0.9, 0.91], [2.5, 0.72]]) put('metal', new THREE.TorusGeometry(rr, 0.045, 8, 32).rotateX(Math.PI / 2).translate(wx, by + yy, wz), BRASS);
    const dA = 0.64, dx = Math.sin(dA), dz = Math.cos(dA);
    put('matte', new THREE.BoxGeometry(0.5, 0.95, 0.1).rotateY(dA).translate(wx + dx * 0.93, by + 0.47, wz + dz * 0.93), WOOD_D);
    put('glow', new THREE.BoxGeometry(0.26, 0.36, 0.06).rotateY(dA + 1.6).translate(wx + Math.sin(dA + 1.6) * 0.78, by + 1.9, wz + Math.cos(dA + 1.6) * 0.78), WARM);
    put('glow', new THREE.BoxGeometry(0.26, 0.36, 0.06).rotateY(dA - 1.5).translate(wx + Math.sin(dA - 1.5) * 0.72, by + 2.3, wz + Math.cos(dA - 1.5) * 0.72), WARM);
    // balcony (reachable with a spring jump from the mound): a secret lookout
    put('matte', new THREE.CylinderGeometry(1.3, 1.2, 0.14, 28).translate(wx, bal - 0.07, wz), (c, x, y, z) => c.copy(WOOD).multiplyScalar(0.85 + 0.3 * vnoise(x * 5, 1, z * 5)));
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; put('matte', new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6).translate(wx + Math.cos(a) * 1.22, bal + 0.21, wz + Math.sin(a) * 1.22), WOOD_D); }
    put('matte', new THREE.TorusGeometry(1.22, 0.03, 6, 40).rotateX(Math.PI / 2).translate(wx, bal + 0.42, wz), WOOD_D);
    put('metal', new THREE.SphereGeometry(0.74, 26, 12, 0, TAU, 0, Math.PI / 2).scale(1, 1.2, 1).translate(wx, bal, wz), C(0.2, 0.52, 0.78));
    put('metal', new THREE.SphereGeometry(0.09, 12, 8).translate(wx, bal + 0.95, wz), BRASS);
    put('metal', new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6).translate(wx, bal + 1.2, wz), BRASS);
    put('glow', new THREE.BoxGeometry(0.3, 0.16, 0.01).translate(wx + 0.16, bal + 1.36, wz), PINK.clone().multiplyScalar(0.5));
    cyl(wx, wz, 0.98, bal - 0.14, 3.26, { noCam: true }); cyl(wx, wz, 1.3, bal, 0.14, { noCam: true }); cyl(wx, wz, 0.72, bal + 0.8, 0.8, { noCam: true });
    // a brass telescope on the balcony, pointed at the ringed planet
    put('metal', new THREE.CylinderGeometry(0.05, 0.075, 0.6, 12).rotateZ(1.0).rotateY(0.9).translate(wx - 0.95, bal + 0.55, wz + 0.25), BRASS);
    put('metal', new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6).translate(wx - 0.95, bal + 0.22, wz + 0.25), STEEL_D);
    drop(wx + 0.75, bal + 0.75, wz - 0.7, true); drop(wx - 0.3, bal + 0.75, wz - 1.0, true);
    W.zones.mill = { x: wx, z: wz, y: bal, r: 1.4 };
    // lattice sails on a shaft
    put('metal', new THREE.CylinderGeometry(0.09, 0.09, 1.0, 12).rotateX(Math.PI / 2).rotateY(dA).translate(wx + dx * 1.05, by + 2.9, wz + dz * 1.05), STEEL_D);
    const hubG = new THREE.Group(); hubG.position.set(wx + dx * 1.5, by + 2.9, wz + dz * 1.5); hubG.rotation.y = dA; scene.add(hubG);
    const parts = [new THREE.CylinderGeometry(0.17, 0.17, 0.4, 16).rotateX(Math.PI / 2).toNonIndexed(), new THREE.SphereGeometry(0.15, 14, 10).translate(0, 0, 0.22).toNonIndexed()];
    for (let i = 0; i < 4; i++) {
      const rz = i * Math.PI / 2, add = (g) => parts.push(g.rotateZ(rz).toNonIndexed());
      add(new THREE.BoxGeometry(0.09, 2.7, 0.07).translate(0, 1.45, 0.08));
      add(new THREE.BoxGeometry(0.05, 1.95, 0.04).translate(0.62, 1.78, 0.08));
      for (let k = 0; k < 6; k++) add(new THREE.BoxGeometry(0.62, 0.04, 0.035).translate(0.31, 0.84 + k * 0.38, 0.08));
      add(new THREE.BoxGeometry(0.56, 1.86, 0.012).translate(0.31, 1.78, 0.065));
    }
    for (const q of parts) q.deleteAttribute('uv');
    W.blades = new THREE.Mesh(prep(mergeGeometries(parts), (c, x, y, z) => { const rr = Math.hypot(x, y); c.copy(Math.abs(z - 0.065) < 0.008 && rr > 0.7 ? col2.setRGB(0.82, 0.74, 0.66) : rr < 0.3 ? BRASS : WOOD_D); }), null);
    W.blades.castShadow = true; hubG.add(W.blades);
  }
  {
    const g1 = gearPlatform(-2.2, 1.3, -25.5, 1.7, 0.5), g2 = gearPlatform(-4.6, 2.5, -28.3, 1.5, -0.6);
    put('metal', new THREE.CylinderGeometry(0.17, 0.2, 0.95, 14).translate(-2.2, 0.475, -25.5), STEEL_D); cyl(-2.2, -25.5, 0.2, 0.95, 0.95, { noCam: true });
    put('metal', new THREE.CylinderGeometry(0.17, 0.2, 2.15, 14).translate(-4.6, 1.075, -28.3), STEEL_D); cyl(-4.6, -28.3, 0.2, 2.15, 2.15, { noCam: true });
    drop(-2.2, 2.05, -25.5); drop(-4.6, 3.25, -28.3);
    void g1; void g2;
  }
  line(-5.3, 3.75, -25.0, -5.5, 3.75, -21.0, 3);
  core(-6.0, 4.2, -22.2);
  // spring pads (the first one has a core hanging above it)
  const springPad = (px, py, pz, power) => {
    const g = new THREE.Group(); g.position.set(px, py, pz); scene.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.08, 32), brassMat); base.position.y = 0.04; g.add(base);
    const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 3; pts.push(new V3(Math.cos(a) * 0.52, i / 60, Math.sin(a) * 0.52)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x2f7dff, metalness: 0.9, roughness: 0.25, emissive: new THREE.Color(0.03, 0.14, 0.6) }));
    coil.position.y = 0.06; g.add(coil);
    const top = new THREE.Group(); g.add(top);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x2f6bdc, metalness: 0.85, roughness: 0.3 })); top.add(plate);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.035, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(0.3, 1.3, 2.6) })); top.add(glowRing);
    for (const m of [base, coil, plate]) { m.castShadow = true; m.receiveShadow = true; }
    const pad = { x: px, z: pz, y: py + 0.3, r: 0.9, power, anim: 0, coil, top };
    W.pads.push(pad);
    cyl(px, pz, 0.95, py + 0.3, 0.3, { noCam: true });
    halo(px, py + 0.6, pz, C(0.3, 1.0, 2.4), 0.3);
    return pad;
  };
  {
    const px = 2.5, pz = -27.5;
    W.pad = springPad(px, 0, pz, 19.5);
    line(px, 2.4, pz, px, 4.6, pz, 3);
    core(px, 6.0, pz, 1.5);
  }
  for (const [px, py, pz, pw] of W.padSpots) springPad(px, py, pz, pw);

  // =====================================================================
  // 2. Island B, wooden stairs, rope bridge
  // =====================================================================
  rockIsland(3.5, 5.5, -38.5, 6.5, 9, { straight: 1.6 });
  checkpoint(3.5, 5.5, -36.6);
  tree(7.6, 5.5, -37.2, 1.1); tree(-0.6, 5.5, -36.2, 0.8, true); crystals(0.2, 5.5, -41.4, 4, 0.9, CYAN); crystals(7.4, 5.5, -41.2, 3, 0.7, PINK);
  ring(3.5, 6.25, -38.9, 2.9, 6, -1, 0.3);
  decor(3.5, 5.5, -38.5, 6.5, 9, 1);
  addRamp(3.5, 2.6, -41, 5.75, -44.333, 7.0, 0.5, { noMesh: true });
  for (let i = 0; i < 6; i++) { const z = -41 - i * 0.6667; put('matte', new THREE.BoxGeometry(2.6, 0.25 * (i + 1) + 0.4, 0.667).translate(3.5, 5.5 + 0.125 * (i + 1) - 0.2, z - 0.333), i % 2 ? WOOD : C(0.52, 0.34, 0.2)); }
  addBox(3.5, 7, -45.87, 2.6, 3.07, 0.3, { kind: 'matte', color: WOOD });
  for (const sx of [-1, 1]) { put('matte', new THREE.BoxGeometry(0.2, 5, 0.2).translate(3.5 + sx * 1.1, 4.4, -46.6), WOOD_D); put('matte', new THREE.BoxGeometry(0.16, 1.2, 0.16).translate(3.5 + sx * 1.38, 6.1, -42.8), WOOD_D); tube(3.5 + sx * 1.38, 6.2, -41.1, 3.5 + sx * 1.38, 7.75, -44.6, 0.05, 'matte', WOOD_D); }
  line(3.5, 6.75, -41.8, 3.5, 7.75, -44.4, 3);
  {
    const z0 = -47.4, n = 12, x = 3.5, sag = (t) => 7 - 0.7 * Math.sin(Math.PI * t);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; addBox(x, sag(t), z0 - i - 0.5, 2.2, 0.92, 0.12, { kind: 'matte', color: i % 2 ? WOOD : C(0.53, 0.35, 0.21), noCam: true }); }
    for (const sx of [-1, 1]) {
      for (const hy of [1.0, 0.02]) {
        const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new V3(x + sx * 1.12, sag(t) + hy - (hy > 0.5 ? 0.25 * Math.sin(Math.PI * t) : 0.08), z0 - 12 * t)); }
        put('matte', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.045, 8), C(0.55, 0.42, 0.26));
      }
      for (let i = 1; i < 12; i += 2) { const t = i / 12; tube(x + sx * 1.12, sag(t) - 0.06, z0 - i, x + sx * 1.12, sag(t) + 1.0 - 0.25 * Math.sin(Math.PI * t), z0 - i, 0.025, 'matte', C(0.55, 0.42, 0.26)); }
      for (const t of [0.25, 0.5, 0.75]) { const yy = sag(t) + 1.0 - 0.25 * Math.sin(Math.PI * t) - 0.22; put('glow', new THREE.SphereGeometry(0.11, 14, 10).translate(x + sx * 1.12, yy, z0 - 12 * t), sx < 0 ? PINK : WARM); halo(x + sx * 1.12, yy, z0 - 12 * t, sx < 0 ? PINK : WARM, 0.3); }
      addBox(x + sx * 1.2, 7.95, z0 - 6, 0.12, 12, 1.85, { noMesh: true, noCam: true });
      lantern(x + sx * 1.25, 7, z0 + 0.25, 2.1); lantern(x + sx * 1.25, 7, z0 - 12.3, 2.1);
    }
    for (let i = 1; i <= 5; i++) { const t = i / 6; drop(x, sag(t) + 0.75, z0 - 12 * t); }
  }

  // =====================================================================
  // 3. Island C: the crystal press (liquid slide), plasma walkway, grate deck
  // =====================================================================
  rockIsland(3.5, 7, -66.4, 7, 10, { straight: 1.6 });
  checkpoint(5.9, 7, -61.2);
  mold(FORM.PUDDLE, 3.5, 7, -62.5, PINK);
  line(1.8, 7.75, -60.6, 1.8, 7.75, -62.8, 3);
  sign(-0.6, 9.2, -63.4, touch ? ['LIQUID SLIDE · MELT', 'Flow under the crystal', 'and the plasma gates'] : ['LIQUID SLIDE · HOLD SHIFT', 'Flow under the crystal', 'and the plasma gates'], '#ff7ad9', 0.25);
  {
    const c = addBox(3.5, 10.6, -65.9, 16, 4, 3.15, { noMesh: true, noCam: true }); void c;
    const g = new THREE.BoxGeometry(16, 3.15, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, p.getZ(i) * 0.55); p.setX(i, p.getX(i) * 0.94); }
    put('crystal', flat(g.translate(3.5, 9.025, -65.9)), C(1, 1, 1));
    for (const sx of [-1, 1]) { rockIsland(3.5 + sx * 6.1, 9.0, -65.9, 1.0, 2.6, { straight: 2.4, h: 2 }); crystals(3.5 + sx * 4.2, 10.6, -65.9, 4, 1.3, sx < 0 ? VIOLET : PINK); }
    crystals(3.5, 10.6, -65.9, 5, 1.6, VIOLET);
    put('glow', new THREE.BoxGeometry(11, 0.05, 0.05).translate(3.5, 7.47, -63.92), PINK); put('glow', new THREE.BoxGeometry(11, 0.05, 0.05).translate(3.5, 7.47, -67.88), PINK);
    line(3.5, 7.3, -64.6, 3.5, 7.3, -67.2, 3);
  }
  tree(8.2, 7, -70.4, 0.9, true); crystals(-0.8, 7, -70.6, 4, 0.8, CYAN);
  decor(3.5, 7, -66.4, 7, 8, 2);
  line(3.5, 7.75, -69.4, 3.5, 7.75, -72.4, 3);
  // steel walkway with two plasma gates
  addBox(3.5, 7, -79.4, 3, 12, 0.4, { panel: {width: 2.8, span: 3, z: -77.9} });
  for (const sx of [-1, 1]) { addBox(3.5 + sx * 1.42, 7.45, -79.4, 0.16, 12, 0.85, { color: STEEL_D, noCam: true }); neonRail(3.5 + sx * 1.42, 7.45, -73.6, -85.2, sx < 0 ? PINK : CYAN, 0.45); for (let z = -73.7; z > -85.2; z -= 0.6) rivets.push(3.5 + sx * 1.33, 7.28, z); }
  put('metal', new THREE.BoxGeometry(0.4, 0.5, 12).translate(3.5, 6.4, -79.4), STEEL_D);
  for (const z of [-77.4, -81.4]) {
    for (const sx of [-1, 1]) { put('metal', new THREE.BoxGeometry(0.34, 3.6, 0.34).translate(3.5 + sx * 1.72, 8.6, z), STEEL_D); put('metal', new THREE.SphereGeometry(0.26, 20, 14).translate(3.5 + sx * 1.72, 10.5, z), BRASS); }
    const beams = []; for (let i = 0; i < 6; i++) beams.push(7.55 + i * 0.46);
    W.hazards.push({ min: new V3(1.9, 7.42, z - 0.22), max: new V3(5.1, 10.05, z + 0.22), beams, z, x: 3.5, kind: 'plasma' });
    W.colliders.push({ type: 'box', min: new V3(1.9, 7.42, z - 0.1), max: new V3(5.1, 10.05, z + 0.1), noCam: true });
  }
  drop(3.5, 7.3, -77.4); drop(3.5, 7.75, -79.4); drop(3.5, 7.3, -81.4); drop(3.5, 7.75, -83.6);
  // grate deck (top level) and the lower deck it drips onto
  addBox(3.5, 7, -87.15, 7, 3.5, 0.4); addBox(3.5, 7, -93.65, 7, 3.5, 0.4); addBox(1, 7, -90.4, 2, 3, 0.4); addBox(6, 7, -90.4, 2, 3, 0.4);
  W.colliders.push({ type: 'box', min: new V3(2, 6.82, -91.9), max: new V3(5, 7, -88.9), grate: true, noCam: true });
  W.grate = { x: 3.5, z: -90.4, top: 7 };
  {
    const tex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffe2a8'; g.lineWidth = 9; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, metalness: 1, roughness: 0.3, side: THREE.DoubleSide, color: 0xe9b25a }));
    m.position.set(3.5, 6.99, -90.4); m.receiveShadow = true; scene.add(m);
    for (const [bx, bz, bw, bd] of [[3.5, -88.86, 3.2, 0.07], [3.5, -91.94, 3.2, 0.07], [1.96, -90.4, 0.07, 3.2], [5.04, -90.4, 0.07, 3.2]]) put('glow', new THREE.BoxGeometry(bw, 0.03, bd).translate(bx, 7.015, bz), GOLD);
  }
  for (const sx of [-1, 1]) {
    addBox(3.5 + sx * 3.42, 9.2, -90.4, 0.16, 10, 2.2, { noMesh: true, noCam: true });
    for (const hy of [0.6, 1.3, 2.0]) tube(3.5 + sx * 3.42, 7 + hy, -85.5, 3.5 + sx * 3.42, 7 + hy, -95.3, 0.045, 'glow', sx < 0 ? PINK : CYAN);
    for (let z = -85.6; z > -95.4; z -= 2.4) put('metal', new THREE.BoxGeometry(0.14, 2.2, 0.14).translate(3.5 + sx * 3.42, 8.1, z), STEEL_D);
    for (const z of [-86, -95]) put('metal', new THREE.BoxGeometry(0.4, 4.6, 0.4).translate(3.5 + sx * 3.2, 4.3, z), STEEL_D);
    addBox(3.5 + sx * 3.2, 6.6, -86, 0.4, 0.4, 4.6, { noMesh: true, noCam: true }); addBox(3.5 + sx * 3.2, 6.6, -95, 0.4, 0.4, 4.6, { noMesh: true, noCam: true });
    addBox(3.5 + sx * 3.42, 2.45, -96.9, 0.16, 23, 0.9, { color: STEEL_D, noCam: true });
  }
  addBox(3.5, 10.2, -95.65, 7, 0.5, 3.2, { color: STEEL_D });
  put('glow', new THREE.BoxGeometry(5, 0.08, 0.05).translate(3.5, 9.0, -95.38), GOLD);
  sign(3.5, 9.6, -94.9, ['DRIP THROUGH THE GRATE', touch ? 'Melt while standing on it' : 'Melt while standing on it · SHIFT'], '#ffd35a');
  line(3.5, 7.75, -86.2, 3.5, 7.75, -88.0, 2);
  line(3.5, 6.0, -90.4, 3.5, 4.4, -90.4, 3);
  core(3.5, 3.15, -90.4, 1.4);
  addBox(3.5, 2, -96.9, 7, 23, 0.5);
  for (let z = -86; z > -108; z -= 4) put('metal', new THREE.BoxGeometry(6.6, 0.016, 0.14).translate(3.5, 2.008, z), STEEL_D);
  checkpoint(3.5, 2, -95.6);
  mold(FORM.SPRING, 3.5, 2, -100.6, VIOLET);
  line(3.5, 2.75, -93, 3.5, 2.75, -98.4, 3); line(1.8, 2.75, -103.4, 5.2, 2.75, -106.2, 3);
  sign(0.4, 4.3, -104.6, touch ? ['SPRING · TAP SPRING', 'Then jump to launch', 'up the cliffs'] : ['SPRING · PRESS 2', 'Then jump to launch', 'up the cliffs'], '#b98cff', 0.35);

  // =====================================================================
  // 4. Cliffs, mass plate, star-bridge
  // =====================================================================
  rockIsland(3.5, 6.6, -111.6, 3.4, 12, { straight: 5.2, h: 5.2 });
  rockIsland(3.5, 11.2, -120.2, 4.9, 15, { straight: 5.6, h: 5.6 });
  crystals(1.2, 6.6, -112.8, 3, 0.7, VIOLET); ring(3.5, 7.35, -111.4, 1.5, 4);
  checkpoint(6.0, 11.2, -118.0);
  mold(FORM.BALL, 1.4, 11.2, -118.4, CYAN);
  tree(0.4, 11.2, -121.6, 0.8); crystals(7.2, 11.2, -119.6, 3, 0.8, PINK);
  ring(3.5, 11.95, -119.2, 2.2, 5, -1, 0.9);
  decor(3.5, 11.2, -120.2, 4.9, 5, 0);
  well(6.3, 11.2, -122.0);
  sign(0.2, 13.6, -124.2, [`MASS PLATE · ${W.plateNeed}`, `Stand on it with ${W.plateNeed}+ mass`, 'to forge the star-bridge'], '#ffd35a', 0.3);
  {
    const px = 3.5, pz = -123.2, y = 11.2, g = new THREE.Group(); g.position.set(px, y, pz); scene.add(g);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.1, 28), brassMat); rim.position.y = 0.05; rim.receiveShadow = true; g.add(rim);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.1, 28), new THREE.MeshBasicMaterial({ color: C(0.7, 0.16, 0.2) })); disc.position.y = 0.09; g.add(disc);
    W.plate = { x: px, z: pz, y, r: 1.0, pressed: false, k: 0, disc }; W.noGrass.push({ x: px, z: pz, y, r0: -1, r1: 1.38 });
    const segs = [], n = 8, z0 = -125.0;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.94), new THREE.MeshBasicMaterial({ color: i % 2 ? C(0.5, 1.5, 2.0) : C(2.0, 1.4, 0.4), transparent: true, opacity: 0.1, depthWrite: false }));
      m.position.set(3.5, y - 0.07, z0 - i - 0.5); scene.add(m); segs.push(m);
    }
    const c = { type: 'box', min: new V3(2.2, y - 0.25, z0), max: new V3(4.8, y, z0), off: true, noCam: true }; W.colliders.push(c);
    W.bridge = { c, k: 0, segs, z0, len: n };
    line(3.5, 11.95, -126.2, 3.5, 11.95, -132, 4);
    core(3.5, 12.35, -129, 1.3);
  }

  // =====================================================================
  // 5. Ball run: ramp, kicker, big jump to Island D
  // =====================================================================
  addBox(3.5, 11.2, -135.5, 7, 5, 1.0);
  rockIsland(3.5, 10.2, -135.5, 3.2, 9, { noCollide: true });
  sign(0.2, 13.3, -136.6, touch ? ['BALL · TAP BALL', 'Roll downhill for speed', 'and launch off the ramp'] : ['BALL · PRESS 3', 'Roll downhill for speed', 'and launch off the ramp'], '#5fe0ff', 0.3);
  addRamp(3.5, 7, -138, 11.2, -162, 4.2, 1.2);
  addBox(3.5, 4.2, -166, 7, 8, 1.2);
  addRamp(3.5, 7, -170, 4.2, -174, 6.2, 1.2);
  rockIsland(3.5, 3.0, -166, 3.4, 8, { noCollide: true });
  for (const sx of [-1, 1]) {
    addRamp(3.5 + sx * 3.7, 0.4, -138, 11.8, -162, 4.8, 1.8, { color: STEEL_D });
    addBox(3.5 + sx * 3.7, 4.8, -166, 0.4, 8, 1.8, { color: STEEL_D, noCam: true });
    addRamp(3.5 + sx * 3.7, 0.4, -170, 4.8, -174, 6.8, 1.8, { color: STEEL_D });
    addBox(3.5 + sx * 3.7, 11.8, -135.5, 0.4, 5, 1.6, { color: STEEL_D, noCam: true });
    tube(3.5 + sx * 3.7, 11.86, -138, 3.5 + sx * 3.7, 4.86, -162, 0.05, 'glow', sx < 0 ? PINK : CYAN);
    tube(3.5 + sx * 3.7, 4.86, -162, 3.5 + sx * 3.7, 4.86, -170, 0.05, 'glow', sx < 0 ? PINK : CYAN);
    tube(3.5 + sx * 3.7, 4.86, -170, 3.5 + sx * 3.7, 6.86, -174, 0.05, 'glow', GOLD);
    addGear(3.5 + sx * 3.98, 9.6, -141, 1.6, 0.22, 'x', sx * 0.5); addGear(3.5 + sx * 3.98, 3.4, -167, 1.8, 0.22, 'x', -sx * 0.4);
  }
  for (let i = 0; i < 5; i++) put('glow', new THREE.BoxGeometry(2.4 - i * 0.34, 0.03, 0.12).translate(3.5, 4.215, -163.2 - i * 1.3), GOLD);
  for (let i = 0; i < 8; i++) { const z = -140.5 - i * 2.7; drop(3.5, 11.2 - 7 * (z + 138) / -24 + 0.75, z); }
  drop(1.4, 4.95, -166, true); drop(5.6, 4.95, -166, true);
  core(3.5, 5.3, -166, 3.6);
  for (let i = 0; i < 5; i++) { const t = i / 4; drop(3.5, 7.4 + 1.4 * Math.sin(Math.PI * (0.25 + t * 0.6)) - t * 1.6, -175.4 - t * 7); }
  rockIsland(3.5, 4.2, -190.5, 9, 11, { straight: 1.8 });
  checkpoint(3.5, 4.2, -188.2, 3.2);
  mold(FORM.INFLATE, 3.5, 4.2, -193.4, GOLD);
  tree(9.6, 4.2, -191.5, 1.15); tree(-3.2, 4.2, -187.4, 0.9, true); crystals(8.2, 4.2, -196, 5, 1.0, PINK); crystals(-2.6, 4.2, -194.8, 3, 0.8, CYAN);
  lantern(1.3, 4.2, -198.4, 2.3); lantern(5.4, 4.2, -198.4, 2.3);
  ring(3.5, 4.95, -190.5, 4.2, 6, -1, 0.5);
  well(-0.8, 4.2, -192.6);
  decor(3.5, 4.2, -190.5, 9, 12, 1);
  // secret: a cracked furnace seal that only a slam will open
  {
    const sx = 7.7, sz = -185.3, sy = 4.2, g = new THREE.Group(); g.position.set(sx, sy, sz); scene.add(g);
    const rimM = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.1, 36), brassMat); rimM.position.y = 0.05; rimM.receiveShadow = true; g.add(rimM);
    const tex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#23262f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a3f4c'; c.lineWidth = 6; for (const rr of [44, 84, 118]) { c.beginPath(); c.arc(128, 128, rr, 0, 7); c.stroke(); }
      c.strokeStyle = '#ff9a2e'; c.lineWidth = 5; c.lineCap = 'round'; let sd2 = 7; const rr2 = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 6; i++) { let a = i / 6 * 6.283 + rr2(), x = 128, y = 128; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (rr2() - 0.5) * 1.1; x += Math.cos(a) * 24; y += Math.sin(a) * 24; c.lineTo(x, y); } c.stroke(); }
    });
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.1, 36), [new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: 0.8, roughness: 0.5 }), new THREE.MeshBasicMaterial({ map: tex, color: C(1.5, 1.5, 1.5) }), new THREE.MeshStandardMaterial({ color: 0x23262f })]); lid.position.y = 0.09; g.add(lid);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(0.98, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(3.0, 1.2, 0.25) })); pit.position.y = 0.105; pit.visible = false; g.add(pit);
    W.seal = { x: sx, z: sz, y: sy, r: 1.15, broken: false, lid, pit, t: 0 }; W.noGrass.push({ x: sx, z: sz, y: sy, r0: -1, r1: 1.27 });
  }
  sign(7.3, 6.6, -195.4, touch ? ['FORGE INFLATION', 'Jump, then tap JUMP in mid-air', 'Burns mass · tap again to let go'] : ['FORGE INFLATION', 'Jump, then hold SPACE in mid-air', 'Burns mass · ride the updrafts'], '#ffd35a', -0.3);

  // =====================================================================
  // 6. The chasm: updraft vents, an optional asteroid, the sector portal
  // =====================================================================
  for (const z of [-212.5, -224]) {
    const g = blob(2.2, 4, 0.2, 1.5, 1, z), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (p.getY(i) > 0 ? 0.35 : 1.2));
    g.computeVertexNormals(); g.translate(3.5, -3.9, z); put('matte', g, (c, x, y) => c.copy(ROCK_A).lerp(ROCK_B, sstep(-3.5, -6.5, y)), 0, 1);
    put('metal', new THREE.TorusGeometry(1.9, 0.14, 12, 48).rotateX(Math.PI / 2).translate(3.5, -3.1, z), BRASS);
    cyl(3.5, z, 1.7, -3, 2, { noCam: true });
    W.vents.push({ x: 3.5, z, y0: -3, y1: 12.5, r: 2.7 });
    for (const y of [5.2, 7.4, 9.6]) drop(3.5, y, z);
  }
  line(3.5, 6.6, -202, 3.5, 5.4, -208.4, 4); line(3.5, 9.4, -216.2, 3.5, 8.4, -220.4, 3); line(3.5, 9.6, -227.6, 3.5, 6.6, -233.6, 3);
  rockIsland(-6.5, 6.5, -218, 2.6, 5, { straight: 1.2 });
  crystals(-7.6, 6.5, -219, 3, 0.8, VIOLET); core(-6.5, 7.6, -218, 1.3); ring(-6.5, 7.25, -218, 1.5, 4, -1, 0.4);
  rockIsland(3.5, 4.4, -245, 10, 13, { straight: 2 });
  tree(-3, 4.4, -241, 1.2, true); tree(10.4, 4.4, -243, 1.0); tree(9, 4.4, -251, 0.9, true); crystals(-2.4, 4.4, -249, 5, 1.2, CYAN); crystals(8.6, 4.4, -238.6, 4, 0.9, PINK); crystals(-1.8, 4.4, -238.4, 3, 0.7, VIOLET);
  lantern(1.2, 4.4, -236.2, 2.3); lantern(5.6, 4.4, -236.2, 2.3);
  ring(3.5, 5.15, -243.5, 3.6, 8);
  decor(3.5, 4.4, -245, 10, 14, 2);
  addGear(3.5, 6.9, -249.5, 3.5, 0.3, 'z', 0.2, { teeth: 22 });

  // decorative far islands, drifting rocks and giant gears
  for (const [x, y, z, r, d] of [[-27, -2, -42, 7, 9], [29, 7, -72, 9, 12], [-28, 10, -112, 8, 11], [31, -4, -150, 10, 13], [-30, 2, -203, 9, 12], [33, 11, -238, 7, 9], [-22, 15, -262, 6, 8], [21, -6, -14, 5, 7], [-19, 5, 24, 6, 8], [17, -3, 31, 7, 9], [0, 12, -290, 12, 15]]) {
    rockIsland(x, y, z, r, d, { noCollide: true, far: true, grass: x === 21 });
    tree(x - r * 0.3, y, z + r * 0.2, 1.0 + R() * 0.6, R() > 0.5, false, true); tree(x + r * 0.4, y, z - r * 0.3, 0.8 + R() * 0.5, R() > 0.5, false, true);
    crystals(x + r * 0.1, y, z + r * 0.5, 4, 1.2 + R(), [PINK, CYAN, VIOLET][Math.floor(R() * 3)], false);
    if (R() > 0.45) addGear(x + (x > 0 ? -1 : 1) * r * 0.2, y - 2.2, z + r * 0.96, r * 0.42, 0.4, 'z', (R() - 0.5) * 0.6, { far: true });
  }
  for (let i = 0; i < 22; i++) {
    const s = 0.5 + R() * 1.6, x = (R() > 0.5 ? 1 : -1) * (12 + R() * 34), y = -9 + R() * 28, z = 34 - R() * 310, g = blob(s, 3, 0.32, 1.3, 0.75, i * 2.3);
    g.translate(x, y, z); put('matte', g, (c, px, py) => c.copy(ROCK_A).lerp(ROCK_B, sstep(y + s * 0.4, y - s, py)), 0, 1);
    if (i % 4 === 0) crystals(x, y + s * 0.5, z, 3, 0.6, [PINK, CYAN, VIOLET][i % 3], false);
  }

  } else level2 = HUBL ? buildHub(K) : L3 ? buildLevel3(K) : buildLevel2(K);

  addLandmarks(K);
  // ---------------- static meshes ----------------
  const NOISE_FN = `float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }`;
  const matteMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.88, envMapIntensity: 0.7 });
  const detailTex = W.detailTex, grassTex = surfaceMaps.grass ??= makeGrassTex();
  const finishes = surfaceMaps.finishes ??= makeFinishes();
  const finishUniform = 'uniform highp sampler2DArray uFinish;';
  const VARY_V = 'attribute float sparkle; attribute float rock; varying vec3 vWP; varying vec3 vWN; varying float vSp; varying float vRk;';
  const VARY_SET = 'vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * normal); vSp = sparkle; vRk = rock;';
  const VARY_F = 'uniform float uTime; uniform sampler2D uDet; varying vec3 vWP; varying vec3 vWN; varying float vSp; varying float vRk;';
  // Keep a view through leaves that come between the lens and Kiln on
  // turns. Use the leaf pattern for the edge, without another drawing pass.
  const canopyDepth = { value: 0 };
  const clearLeaves = L1 || LV === 2 ? `
    if (vViewPosition.z < uCanopyDepth) {
      vec2 lens = vViewPosition.xy - vec2(0.,.06)*vViewPosition.z;
      float gap = smoothstep(0.,1.55,uCanopyDepth-vViewPosition.z);
      if (dot(lens,lens) < (3.13-1.42*dT.b)*gap) discard;
    }` : '';
  // Matte surfaces: triplanar cracked-rock relief on the cliffs, soft grain and twinkling flecks on moss and leaves.
  matteMat.onBeforeCompile = (sh) => {
    sh.uniforms.uCanopyDepth = canopyDepth;
    sh.uniforms.uFinish = { value: finishes };
    sh.uniforms.uTime = W.uTime; sh.uniforms.uDet = { value: detailTex }; sh.uniforms.uGrass = { value: grassTex }; sh.uniforms.uTurf = { value: touch ? 0.86 : 0.74 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VARY_V}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VARY_SET}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${VARY_F}\n${finishUniform}\nuniform sampler2D uGrass; uniform float uTurf, uCanopyDepth;\n${NOISE_FN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 dN = normalize(vWN);
  vec3 dBw = dN*dN; dBw *= dBw; dBw /= (dBw.x + dBw.y + dBw.z);
  vec3 dP = vWP * ${S1 ? '0.19' : L3 ? '0.27' : 'vec3(0.17, 0.075, 0.17)'};
  vec4 dX=vec4(.5), dY=vec4(.5), dZ=vec4(.5);
  bool leaves = vSp < 0.;
  if (leaves) {
    // Project along the three face axes to avoid stretching around crowns.
    vec3 q=vWP*.68;
    dX=texture(uFinish,vec3(q.zy,${FinishTile.LEAVES}.));
    dY=texture(uFinish,vec3(q.xz,${FinishTile.LEAVES}.));
    dZ=texture(uFinish,vec3(q.xy,${FinishTile.LEAVES}.));
  } else if (vRk>0.) {
    dX = texture2D(uDet, dP.zy); dY = texture2D(uDet, dP.xz); dZ = texture2D(uDet, dP.xy);
  }
  vec4 dT = dX * dBw.x + dY * dBw.y + dZ * dBw.z; float bMortar = 1.0;
  float dFine = texture2D(uDet, vWP.xz * 0.61 + vWP.y * 0.37).a;
  float dBig = leaves ? .5 : .1 + .8*dT.a;
  if (leaves) {
    ${clearLeaves}
    float paint=clamp(dT.b*1.86,.5,1.41);
    diffuseColor.rgb *= mix(vec3(.82,.74,1.),vec3(1.16,1.1,.91),dT.b)*paint;
  }
  diffuseColor.rgb *= (0.82 + 0.36 * dBig) * mix(0.8 + 0.4 * dFine, ${L3 ? '0.74 + 0.42 * dFine' : '0.42 + 1.2 * dT.b'}, vRk);
  ${LV === 2 ? 'diffuseColor.rgb *= mix(vec3(1.0), (0.74 + 0.52 * vn3(vec3(vWP.x * 0.12, vWP.y * 1.35, vWP.z * 0.12))) * mix(vec3(1.0), vec3(1.14, 1.02, 0.86), vn3(vWP * 0.21)), vRk * (1.0 - dBw.y));' : ''}
  ${L3 ? `{ // firebrick, laid in courses with sooty mortar
    vec2 bq = dBw.y > 0.5 ? vWP.xz : vec2(dBw.x > dBw.z ? vWP.z : vWP.x, vWP.y);
    bq /= vec2(0.86, 0.4);
    vec2 bWidth=fwidth(bq);
    float bRow = floor(bq.y); bq.x += 0.5 * mod(bRow, 2.0);
    vec2 bf = fract(bq); float bId = h31(vec3(floor(bq.x), bRow, 3.0));
    vec2 bEdge=min(bf,1.-bf);
    vec2 bShade=smoothstep(-bWidth*.32,vec2(.06,.12)+bWidth*.32,bEdge);
    bMortar = mix(bShade.x*bShade.y,.823,smoothstep(.24,.82,max(bWidth.x,bWidth.y)));
    diffuseColor.rgb *= mix(vec3(1.0), (0.6 + 0.75 * bId) * mix(vec3(0.26, 0.24, 0.24), vec3(1.0), bMortar), vRk);
    diffuseColor.rgb *= mix(1.0, 0.45 + 0.55 * smoothstep(-0.2, 0.7, vn3(vWP * 0.09) + 0.4 * dBig), vRk); }` : ''}
  float gM = smoothstep(0.86, 0.97, vSp) * smoothstep(0.6, 0.9, dN.y);
  vec4 gT = vec4(.5);
  if (gM>0.) {
    gT = texture2D(uGrass, vWP.xz * 0.43);
    float blades = texture2D(uGrass,vWP.zx*vec2(1.07,-1.07)+.37).r;
    diffuseColor.rgb *= mix(1.,(.3+gT.r+.4*blades)*uTurf,gM);
  }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 gW = dBw.x * vec3(0.0, dX.g - 0.5, dX.r - 0.5) + dBw.y * vec3(dY.r - 0.5, 0.0, dY.g - 0.5) + dBw.z * vec3(dZ.r - 0.5, dZ.g - 0.5, 0.0);
    gW -= dN * dot(gW, dN);
    normal = normalize((viewMatrix * vec4(normalize(dN - gW * (leaves ? .32 : ${L3 ? '0.4' : '3.2'} * vRk) - vec3(gT.g - 0.5, 0.0, gT.b - 0.5) * 1.5 * gM), 0.0)).xyz);
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 sp = vWP * 8.0; float hh = h31(floor(sp)); vec3 fc = fract(sp) - 0.5;
    float tw = 0.5 + 0.5 * sin(uTime * (1.2 + hh * 3.0) + hh * 60.0);
    totalEmissiveRadiance += ${S1 ? 'mix(vec3(0.3, 1.5, 1.6), vec3(1.6, 0.5, 1.7), fract(hh * 7.0))' : 'mix(vec3(1.5, 1.2, 0.5), vec3(0.6, 1.4, 1.2), fract(hh * 7.0)) * 0.22'} * step(0.86, hh) * (1.-smoothstep(0.,.26,length(fc))) * (1.-smoothstep(.15,.58,length(fwidth(sp)))) * tw * abs(vSp) * smoothstep(0.2, 0.8, vWN.y) * 3.0;
    float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
    totalEmissiveRadiance += diffuseColor.rgb * rimF * (0.7 * abs(vSp) + 0.25 * vRk) * ${S1 ? '1.0' : '0.25'};
    ${L3 ? 'totalEmissiveRadiance += diffuseColor.rgb * vec3(2.6, 0.62, 0.08) * ((1.-smoothstep(-13.,2.,vWP.y)) * 1.1 + 0.025) * (0.6 + 0.4 * (1.0 - dBw.y));' : ''} }`);
  };
  // The two rows of bridge lamps are three units apart. Project their
  // mirrored positions into the deck, then stretch and soften the hot spots
  // in the direction of the brushed steel. No extra camera or light passes.
  const lampReflections = L1 ? `
    if(mUp>.5 && abs(vWP.x)<2.23 && abs(vWP.y)<.052 && vWP.z>-7. && vWP.z<15.6) {
      vec3 ray=vWP-cameraPosition;
      vec2 point=vWP.xz+ray.xz*(.81/max(.25,-ray.y));
      vec2 mark=vec2(abs(point.x)-2.35,mod(point.y+1.5,3.)-1.5);
      mark.x+=.047*(mFine-.5);
      vec2 streak=mark*vec2(5.4,1.53);
      float spot=1./(1.+dot(streak,streak));
      vec3 lamp=mix(vec3(1.,.144,.29),vec3(.114,.53,1.),step(0.,point.x));
      totalEmissiveRadiance+=(lamp*.24+vec3(.21,.124,.065))*(.28+spot)*spot*(.72+.57*mFine);
      totalEmissiveRadiance+=vec3(.064,.032,.068)*smoothstep(-3.,8.,vWP.z)*mFine;
    }` : '';
  // Keep the local grain tied to moving parts. Only the large surfaces have
  // an authored finish projection. Their lighting uses the same PBR pass.
  const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.42, envMapIntensity: 1.5 });
  metalMat.defaultAttributeValues = { finish:[0,0,0] };
  metalMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = W.uTime;
    sh.uniforms.uDet = { value: detailTex };
    sh.uniforms.uFinish = { value: finishes };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 finish;
        varying vec3 vWP, vWN, vFinish;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWP = (modelMatrix * vec4(transformed,1.)).xyz;
        vWN = normalize(mat3(modelMatrix) * normal);
        vFinish = vec3(finish.xy / ${UV_SCALE}., finish.z);
        if (finish.z == 0.) vFinish.xy = position.xz*.42 + position.y*vec2(.19,.37);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        ${finishUniform}
        uniform sampler2D uDet;
        varying vec3 vWP, vWN, vFinish;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 plate = texture(uFinish,vFinish);
        float stone = float(abs(vFinish.z-${FinishTile.SLATE}.0)<.25);
        float mUp = smoothstep(.6,.95,vWN.y);
        float mFine = texture2D(uDet,vWP.xz*.29+vWP.y*.19).a;
        float cut = clamp(plate.b*2.-1.,-1.,1.);
        float trim = plate.a;
        vec3 tint = ${S1 ? 'mix(vec3(.82,.82,1.16),vec3(.59,1.1,1.18),smoothstep(.24,.76,mFine))'
          : L3 ? 'mix(vec3(1.34,.81,.64),vec3(.91,.98,1.18),smoothstep(.2,.75,mFine))'
          : 'mix(vec3(.93,1.,1.12),vec3(1.17,1.02,.84),mFine)'};
        diffuseColor.rgb *= mix(vec3(1.),tint,.62*mUp) * (.81+.38*mFine);
        diffuseColor.rgb *= 1.+cut*1.08;
        diffuseColor.rgb = mix(diffuseColor.rgb,${L3?'vec3(.67,.28,.071)':'vec3(.86,.44,.135)'}*(.76+.53*mFine),trim);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(.46-.205*cut-.112*trim+.25*stone+.19*(mFine-.5),.22,.86);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(mix(metalnessFactor,.09,stone),.84,trim);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 slope=(plate.rg-vec2(128./255.))*.46;
        vec3 relief=mUp>.5 ? vec3(slope.x,0.,slope.y) :
          vec3(vWN.z*slope.x,slope.y,-vWN.x*slope.x);
        normal=normalize(normal-mat3(viewMatrix)*relief);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(.12,.052,.013)*trim;
        ${lampReflections}
        ${L3 ? 'totalEmissiveRadiance += diffuseColor.rgb * vec3(2.6, 0.62, 0.08) * ((1.-smoothstep(-13.,2.,vWP.y)) * 1.1 + 0.02) * (1.0 - 0.7 * mUp);' : ''}`);
  };
  // Etch the chime makers' rose into the bells and exposed gear faces.
  // gp is the position before an axle is turned. Local UVs rotate with it.
  brassMat.defaultAttributeValues={ gp:[0,0,0] };
  brassMat.onBeforeCompile = sh => {
    sh.uniforms.uFinish={ value:finishes };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gp; varying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = dot(gp, gp) > 0.0 ? gp : position.xzy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${finishUniform}\nvarying vec3 vOP;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 lathe=texture(uFinish, vec3(.5+vOP.xy*.49,${FinishTile.DIAL}.));
        float groove=length(vOP.xy)*70.;
        float rings=sin(groove)*(1.-smoothstep(1.,3.,fwidth(groove)));
        diffuseColor.rgb *= (.55+.9*lathe.b+.065*rings)*mix(vec3(1.),vec3(.45,.23,.09),lathe.a);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor *= 1.23 - .49*lathe.b + .46*lathe.a + .14*rings;`);
  };
  const gemMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.15, roughness: 0.08, envMapIntensity: 2.4, flatShading: true });
  facetCrystal(gemMat,detailTex);
  // Static scenery is merged per map cell rather than into one mesh for the whole sector, so the view, the shadow
  // pass and the reflection probe each draw only the cells they can actually see.
  const CELL = 26;
  W.scenery = {bytes:0, vertices:0, triangles:0};
  const mk = (list, mat, shadow = true) => {
    const attributes = ['position'];
    if (!mat.isMeshBasicMaterial) attributes.push('normal');
    if (mat.vertexColors) attributes.push('color');
    if (mat === matteMat) attributes.push('sparkle','rock');
    if (mat === metalMat) attributes.push('finish');
    const cells = new Map();
    for (const g of list) {
      g.computeBoundingBox(); const b = g.boundingBox, k = Math.floor((b.min.x + b.max.x) / 2 / CELL) + ',' + Math.floor((b.min.z + b.max.z) / 2 / CELL);
      let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(g);
    }
    list.length = 0;
    for (const a of cells.values()) {
      const geometry = mergeCell(a,attributes,W.scenery);
      a.length = 0;
      const m = new THREE.Mesh(geometry,mat);
      m.castShadow = shadow; m.receiveShadow = shadow; scene.add(m);
    }
  };
  mk(G.matte, matteMat); mk(G.metal, metalMat);
  const brass2 = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.27, envMapIntensity: 1.25, emissive: new THREE.Color(0.05, 0.026, 0.004) });
  if (!S1) { brassMat.color.set(0xf2a73a); brassMat.metalness = 1; brassMat.roughness = 0.24; brassMat.envMapIntensity = 1.25; brassMat.emissive.setRGB(0.05, 0.026, 0.004); }
  brass2.onBeforeCompile = sh => {
    sh.uniforms.uFinish = { value: finishes };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBrush;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrush=position.xz*vec2(.32,.7)+position.y*vec2(.1,.68);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${finishUniform}\nvarying vec2 vBrush;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float patina=texture(uFinish,vec3(vBrush,${FinishTile.BRUSH}.)).b;
        diffuseColor.rgb*=mix(vec3(.51,.28,.13),vec3(1.45,1.68,1.83),patina);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.55-.5*patina,.13,.5);');
  };
  mk(G.brass, brass2);
  mk(G.glow, new THREE.MeshBasicMaterial({ vertexColors: true }), false);
  mk(G.gem, gemMat, false);
  mk(G.crystal, new THREE.MeshStandardMaterial({ color: 0xa058ff, metalness: 0.9, roughness: 0.06, transparent: true, opacity: 0.46, depthWrite: false, envMapIntensity: 1.8, side: THREE.DoubleSide, emissive: new THREE.Color(0.1, 0.02, 0.2) }), false);
  if (W.blades) W.blades.material = matteMat;
  {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshStandardMaterial({ color: 0x9aa6ba, metalness: 1, roughness: 0.3 }), rivets.length / 3);
    for (let i = 0; i < rivets.length / 3; i++) { _m.makeTranslation(rivets[i * 3], rivets[i * 3 + 1], rivets[i * 3 + 2]); im.setMatrixAt(i, _m); }
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; scene.add(im);
  }
  W.mats = { matteMat, metalMat, gemMat, brassMat, brass2 };
  const haloTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  W.haloTex = haloTex;
  {
    const g = new THREE.BufferGeometry(), n = halos.length / 6, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p.set(halos.slice(i * 6, i * 6 + 3), i * 3); c.set(halos.slice(i * 6 + 3, i * 6 + 6), i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex, size: 3.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
    // The follow camera can pass right through a lamp. Fade its halo at
    // the vertex so a single magnified point never covers the whole frame.
    pts.material.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', `#include <logdepthbuf_vertex>
        float haloFade = smoothstep(.8, 2.7, -mvPosition.z);
        vColor.rgb *= haloFade;
        gl_PointSize = max(1., min(gl_PointSize, 1.2*scale)*haloFade);`);
    };
    pts.frustumCulled = false; scene.add(pts);
  }

  // plasma gate beams
  const plasmaMat = new THREE.MeshBasicMaterial({ color: C(4, 0.6, 2.4) });
  for (const hz of W.hazards) for (const y of hz.beams) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.3, 6).rotateZ(Math.PI / 2), plasmaMat); b.position.set(hz.x, y, hz.z); scene.add(b); }

  // ---------------- grass: real blades on every island you can stand on ----------------
  {
    let gs = 777; const gr = () => (gs = (gs * 16807) % 2147483647) / 2147483647;
    // one tuft = four curved, tapering blades fanning out of a point
    const tp = [], tn = [], tc = [], tg = [], ti = [];
    for (let b = 0; b < 4; b++) {
      const yaw = b / 4 * TAU + gr() * 1.3, lean = 0.35 + gr() * 0.75, h = 0.2 + gr() * 0.16, w = 0.018 + gr() * 0.009;
      const dx = Math.cos(yaw), dz = Math.sin(yaw), base = tp.length / 3, nl = Math.hypot(dx * 0.45, 1, dz * 0.45);
      for (const [t, wk] of [[0, 1], [0.56, 0.83], [1, 0]]) {
        const off = 0.025 + lean * h * t * t, cx = dx * off, cz = dz * off, y = h * (t - 0.16 * lean * t * t * t);
        for (const sd of (wk > 0 ? [-1, 1] : [0])) {
          tp.push(cx - dz * w * wk * sd, y, cz + dx * w * wk * sd); tn.push(dx * 0.45 / nl, 1 / nl, dz * 0.45 / nl);
          const sh = 0.26 + 1.12 * Math.pow(t, 0.75); tc.push(sh, sh, sh); tg.push(t);
        }
      }
      ti.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3));
    tuft.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); tuft.setAttribute('gt', new THREE.Float32BufferAttribute(tg, 1)); tuft.setIndex(ti);
    // lit like the ground it grows from (normals point up), swaying in the wind and parting round the player
    const grassDensity = { value: 1 };
    const grassMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    grassMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = W.uTime; sh.uniforms.uPlayer = W.uPlayer;
      sh.uniforms.uDensity = grassDensity;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gt; uniform float uTime, uDensity; uniform vec3 uPlayer; varying float vGT;')
        .replace('#include <project_vertex>', `vGT = gt;
  // Grass is baked in world space. Column 0.w holds its shuffled rank.
  vec4 gRoot = instanceMatrix[3];
  vec4 gW = vec4(mat3(instanceMatrix) * transformed + gRoot.xyz, 1.);
  float gPh = gRoot.x * 0.6 + gRoot.z * 0.45, gB = gt * gt;
  vec2 gWind = vec2(sin(uTime * 1.7 + gPh) + 0.45 * sin(uTime * 3.3 + gPh * 2.1), cos(uTime * 1.3 + gPh * 0.8)) * 0.034;
  gWind += vec2(0.8, 0.45) * 0.075 * pow(0.5 + 0.5 * sin(uTime * 0.6 + gRoot.x * 0.11 - gRoot.z * 0.17), 3.0);
  vec2 gD = gRoot.xz - uPlayer.xz; float gL = length(gD);
  float gPush = (1. - smoothstep(0.15, 0.85, gL)) * (1. - smoothstep(0.2, 0.9, abs(gRoot.y - uPlayer.y)));
  gW.xz += (gWind + gD / max(gL, 0.05) * gPush * 0.17) * gB;
  gW.y -= (gPush * 0.11 + dot(gWind, gWind) * 3.0) * gB;
  float dist = distance(gRoot.xyz, cameraPosition);
  float coverage = uDensity * (1. - .86*smoothstep(10.,33.,dist));
  float grow = smoothstep(0.,.085,coverage-instanceMatrix[0].w);
  gW.xyz = mix(gRoot.xyz, gW.xyz, grow * (1.0 - smoothstep(20.0, 35.0, dist)));
  vec4 mvPosition = viewMatrix * gW;
  gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGT;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.14 + 0.24 * vGT * vGT);');
    };
    const dens = touch ? 5 : 11, cell = 1 / Math.sqrt(dens), big = touch ? 1.35 : 1, gc = new THREE.Color(), gp = new V3(), gsv = new V3();
    const blocked = (x, z, top) => {
      for (const ng of W.noGrass) {
        if (Math.abs(ng.y - top) > 0.6) continue;
        if (ng.seg) { const [ax, az, bx2, bz2] = ng.seg, ex = bx2 - ax, ez = bz2 - az, k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); if (Math.hypot(x - ax - ex * k, z - az - ez * k) < ng.r1) return true; }
        else { const d = Math.hypot(x - ng.x, z - ng.z); if (d > ng.r0 && d < ng.r1) return true; }
      }
      for (const c of W.colliders) {
        if (c.max.y <= top + 0.03 || c.min.y >= top + 0.28) continue;
        if (c.type === 'cyl') { if (Math.hypot(x - c.x, z - c.z) < c.r + 0.12) return true; }
        else if (x > c.min.x - 0.08 && x < c.max.x + 0.08 && z > c.min.z - 0.08 && z < c.max.z + 0.08) {
          if (c.type !== 'ramp' || c.y0 + (c.y1 - c.y0) * Math.max(0, Math.min(1, (z - c.z0) / (c.z1 - c.z0))) > top + 0.03) return true;
        }
      }
      return false;
    };
    W.grass = [];
    for (const is of W.isles) {
      const list = [], R0 = is.r * 1.06, nC = Math.ceil(2 * R0 / cell);
      for (let j = 0; j < nC; j++) for (let i = 0; i < nC; i++) {
        const x = is.cx - R0 + (i + gr()) * cell, z = is.cz - R0 + (j + gr()) * cell, d = Math.hypot(x - is.cx, z - is.cz), an = Math.atan2(z - is.cz, x - is.cx);
        const ol = 1 + 0.045 * vnoise(Math.cos(an) * 2.3 + is.sv, 3.3, Math.sin(an) * 2.3 + is.sv);
        if (is.rect) { if (Math.abs(x - is.cx) > is.rect[0] || Math.abs(z - is.cz) > is.rect[1] || blocked(x, z, is.top)) continue; list.push([x, z, 0.5]); continue; }
        if (d > is.r * (is.far ? 0.9 : 0.972) * ol || blocked(x, z, is.top)) continue;
        list.push([x, z, d / (is.r * ol)]);
      }
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(gr() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; } // shuffled, so drawing fewer thins it evenly
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(tuft, grassMat, list.length);
      list.forEach(([x, z, rr], k) => {
        const tall = (0.68 + 0.55 * vnoise(x * 0.45 + 3, 5, z * 0.45) + 0.25 * gr()) * (1 - 0.35 * sstep(0.9, 0.972, rr)) * big;
        eulG.set(0, gr() * TAU, 0); _q.setFromEuler(eulG); gsv.set(big * (0.9 + 0.3 * gr()), tall, big * (0.9 + 0.3 * gr()));
        im.setMatrixAt(k, _m.compose(gp.set(x, is.top, z), _q, gsv));
        grassAt(gc, x, z, is.sv, rr); gc.multiplyScalar(0.8 + 0.34 * gr()); if (gr() < 0.18) gc.lerp(MINT, 0.3); im.setColorAt(k, gc);
      });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.layers.set(2); im.computeBoundingSphere();
      // This row is free for an affine instance after the bounds are computed.
      // With the same curve in the vertex shader all removed tufts are already
      // below the surface when the CPU skips their triangles.
      for(let i=0;i<list.length;i++) im.instanceMatrix.array[i*16+3]=(i+.5)/list.length;
      scene.add(im);
      W.grass.push({ im, total: list.length, cx: is.cx, cy: is.top, cz: is.cz, r: is.r });
    }
    W.grassK = 1;
    W.setGrass = (k) => { W.grassK = grassDensity.value = k; };
  }

  // ---------------- mercury droplets ----------------
  // Liquid metal: a smooth pendant drop shaped in the vertex shader (it wobbles like surface tension is holding it together)
  // shared studio highlights keep the distant collectible path legible.
  const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMapIntensity: 1.9, emissive: new THREE.Color(0.05, 0.1, 0.14) });
  W.chrome = chrome;
  const dropVert = `uniform float uTime, uTear; varying vec3 vWN, vWP;
vec3 dShape(vec3 d, float ph){
  float y = d.y, up = max(y, 0.0);
  float k = mix(1.0, 1.24 * pow(max(0.0, 0.5 - 0.5 * y), 0.4), uTear);
  vec3 p = vec3(d.x * k, y * (1.0 + 0.62 * uTear * up) - 0.1 * uTear, d.z * k);
  float a = 0.075 * sin(uTime * 3.1 + ph) + 0.03 * sin(uTime * 7.3 + ph * 2.0);
  p.xz *= 1.0 + a; p.y *= 1.0 - 1.7 * a;
  p.xz *= 1.0 + 0.04 * sin(atan(d.z, d.x + 1e-5) * 3.0 + uTime * 2.2 + ph * 1.7) * (1.0 - y * y);
  return p;
}
void main(){
  vec3 d = normalize(position), c = instanceMatrix[3].xyz; float ph = c.x * 1.7 + c.z * 2.3 + c.y * 0.9;
  vec3 ax = abs(d.y) < 0.97 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), t1 = normalize(cross(ax, d)), t2 = cross(d, t1);
  vec3 p0 = dShape(d, ph), p1 = dShape(normalize(d + t1 * 0.04), ph), p2 = dShape(normalize(d + t2 * 0.04), ph);
  vec4 wp = modelMatrix * instanceMatrix * vec4(p0, 1.0);
  vWP = wp.xyz; vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * cross(p1 - p0, p2 - p0));
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
  const dropFrag = `precision highp float; uniform samplerCube uEnv; uniform vec3 uSun; varying vec3 vWN, vWP;
void main(){
  vec3 N = normalize(vWN), V = normalize(cameraPosition - vWP);
  float ndv = clamp(dot(N, V), 0.0, 1.0), fres = pow(1.0 - ndv, 4.0);
  vec3 R = reflect(-V, N);
  vec3 env = mix(textureLod(uEnv, R, 0.0).rgb, textureLod(uEnv, R, 2.5).rgb, 0.3);
  env = mix(env, env * env * 1.5, 0.55);
  vec3 col = (.5*env+.1) * mix(vec3(.19,.49,.84), vec3(1.), fres);
  col *= mix(0.6, 1.1, smoothstep(-0.8, 0.45, R.y)) * (1.0 - 0.5 * smoothstep(0.2, 0.0, abs(R.y + 0.04)));
  float nh = max(dot(N, normalize(uSun + V)), 0.0);
  col += vec3(1.0, 0.97, 0.9) * (pow(nh, 480.0) * 8.0 + pow(nh, 36.0) * 0.1);
  col += vec3(.08,1.06,1.92)*fres + vec3(.025,.138,.25);
  col *= .26 + .74*smoothstep(-.5,.5,R.y);
  col += vec3(.045,.4,.71)*smoothstep(.05,0.,abs(ndv-.64));
  col += vec3(.32,.67,.84)*pow(max(0.,N.y),4.);
  gl_FragColor = vec4(col, 1.0);
}`;
  const mkDropMat = (tear) => new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime, uTear: { value: tear }, uEnv: W.uEnv, uSun: { value: SUN } }, vertexShader: dropVert, fragmentShader: dropFrag });
  const dropGeo = new THREE.SphereGeometry(1, 16, 12); W.dropGeo = dropGeo;
  const dropMat = mkDropMat(1); W.dropMat = dropMat; W.beadMat = mkDropMat(0);
  // Compact live drops into two buffers. A distant glint needs only 64
  // triangles and casts no shadow. Anything beyond the fog is skipped.
  const dropMeshes = [dropGeo, new THREE.SphereGeometry(1,8,5)].map((g,i)=>{
    const im = new THREE.InstancedMesh(g,dropMat,Math.max(1,W.drops.length));
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.castShadow = i===0;
    im.frustumCulled = false;
    scene.add(im);
    return im;
  });
  const dHaloGeo = new THREE.BufferGeometry(), dHalo = new Float32Array(W.drops.length * 3);
  dHaloGeo.setAttribute('position', new THREE.BufferAttribute(dHalo, 3));
  const dHalos = new THREE.Points(dHaloGeo, new THREE.PointsMaterial({ map: haloTex, size: 0.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C(0.35, 0.75, 1.0), opacity: 0.13 }));
  dHalos.frustumCulled = false; scene.add(dHalos);

  // ---------------- alloy cores (gold star ingots) ----------------
  const starGeo = (() => {
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.23 : 0.52; if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2 }).translate(0, 0, -0.05);
  })();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.22, emissive: new THREE.Color(0.85, 0.42, 0.05), envMapIntensity: 1.5 });
  for (const c of W.cores) {
    const g = new THREE.Group(); g.position.copy(c.pos); scene.add(g);
    const star = new THREE.Mesh(starGeo, goldMat); g.add(star);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.03, 6, 44), brassMat); g.add(r1);
    const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: C(1.6, 0.95, 0.25), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glowS.scale.setScalar(3.2); g.add(glowS);
    c.group = g; c.star = star; c.r1 = r1;
  }

  // ---------------- form molds ----------------
  for (const mo of W.molds) {
    const g = new THREE.Group(); g.position.copy(mo.pos);
    let icon;
    if (mo.form === FORM.PUDDLE) icon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16).scale(1, 0.32, 1), chrome);
    else if (mo.form === FORM.SPRING) { icon = new THREE.Group(); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 10, 24).rotateX(Math.PI / 2 + 0.25), chrome); t.position.y = -0.3 + i * 0.2; icon.add(t); } }
    else if (mo.form === FORM.BALL) icon = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 20), chrome);
    else { icon = new THREE.Group(); icon.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18), chrome)); const nz = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 12), brassMat); nz.position.y = -0.46; icon.add(nz); }
    g.add(icon);
    const ringMat = new THREE.MeshBasicMaterial({ color: mo.color });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.022, 6, 48), ringMat), r2 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.015, 6, 48), ringMat);
    g.add(r1, r2);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: mo.color, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 1.2; g.add(beam);
    scene.add(g); mo.group = g; mo.icon = icon; mo.r1 = r1; mo.r2 = r2;
  }

  // ---------------- checkpoints ----------------
  W.checkpoints.forEach((c, i) => {
    c.mat = new THREE.MeshBasicMaterial({ color: C(0.1, 0.35, 0.5), side: THREE.DoubleSide });
    c.ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 48).rotateX(-Math.PI / 2), c.mat); c.ring.position.set(c.pos.x, c.pos.y + 0.035, c.pos.z);
    c.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: C(0.3, 1.2, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    c.beam.position.set(c.pos.x, c.pos.y + 1.5, c.pos.z);
    if (i > 0) scene.add(c.ring, c.beam);
  });

  // ---------------- vents ----------------
  const ventTex = canvasTex(64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * w, y = Math.random() * h, l = 30 + Math.random() * 70;
      const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(160,240,255,0)'); gr.addColorStop(0.5, 'rgba(160,240,255,0.5)'); gr.addColorStop(1, 'rgba(160,240,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, 2, l); g.fillRect(x - w, y, 2, l); g.fillRect(x, y - h, 2, l);
    }
  }, { repeat: true });
  ventTex.repeat.set(3, 1);
  for (const v of W.vents) {
    const hgt = v.y1 - v.y0;
    const colm = new THREE.Mesh(new THREE.CylinderGeometry(v.r * 0.9, v.r * 0.7, hgt, 24, 1, true), new THREE.MeshBasicMaterial({ map: ventTex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, color: C(0.5, 0.9, 1.3) }));
    colm.position.set(v.x, v.y0 + hgt / 2, v.z); scene.add(colm);
    for (let i = 1; i <= 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(v.r * 0.82, 0.025, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(0.3, 1.0, 1.5), transparent: true, opacity: 0.7 }));
      r.position.set(v.x, v.y0 + i * 4.4, v.z); scene.add(r);
    }
  }

  // ---------------- sector portal (locked until enough cores) ----------------
  const portal = new THREE.Group(); portal.position.copy(W.goal);
  W.portalMat = new THREE.ShaderMaterial({ uniforms: { uTime: W.uTime, uOpen: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: portalFrag, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const sockets = [];
  {
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 16, 64), brassMat); ringM.position.y = 2.5; ringM.castShadow = true; portal.add(ringM);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.0, 48), W.portalMat); disc.position.y = 2.5; portal.add(disc);
    W.portalBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: C(0.5, 1.6, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    W.portalBeam.position.set(0, 64, 0); portal.add(W.portalBeam);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.5 + (i - 2.5) * 0.2), s = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: C(0.1, 0.08, 0.12) }));
      s.scale.setScalar(0.42); s.position.set(Math.cos(a) * 2.75, 2.5 + Math.sin(a) * 2.75, 0.05); portal.add(s); sockets.push(s);
    }
    const base = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: GOLD })); base.position.y = 0.04; portal.add(base);
  }
  scene.add(portal); if (HUBL) portal.visible = false;   // the hall has its own rings
  W.portal = { open: false, k: 0 }; W.noGrass.push({ x: W.goal.x, z: W.goal.z, y: W.goal.y, r0: 2.08, r1: 2.62 });
  W.setCores = (n) => sockets.forEach((s, i) => s.material.color.copy(i < n ? GOLD : i < W.coresNeeded ? col2.setRGB(0.3, 0.1, 0.16) : col2.setRGB(0.1, 0.08, 0.12)));

  // ---------------- sky ----------------
  W.skyMat = new THREE.ShaderMaterial({ uniforms: { uSun: { value: SUN } }, vertexShader: skyVert, fragmentShader: S1 ? skyBakeFrag : L3 ? skyForgeFrag : skyDayFrag, side: THREE.BackSide, depthWrite: false, fog: false });
  W.skyGroup = new THREE.Group(); W.skyGroup.scale.setScalar(0.104); scene.add(W.skyGroup);
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), W.skyMat); W.sky.frustumCulled = false; W.sky.renderOrder = -10; W.skyGroup.add(W.sky);
  W.bakeSky = (renderer, size) => {
    const rt = new THREE.WebGLCubeRenderTarget(size, { depthBuffer:false, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); W.skyRT = rt;
    const s = new THREE.Scene(), bakeGeo = new THREE.SphereGeometry(50, 48, 24); s.add(new THREE.Mesh(bakeGeo, W.skyMat));
    new THREE.CubeCamera(1, 200, rt).update(renderer, s);
    bakeGeo.dispose(); W.skyMat.dispose();   // only needed for the bake
    W.sky.material = new THREE.ShaderMaterial({ uniforms: { uSky: { value: rt.texture }, uTime: W.uTime, uStars: { value: S1 ? 1 : 0 } }, vertexShader: skyVert, fragmentShader: skyLiveFrag, side: THREE.BackSide, depthWrite: false, fog: false });
    return W.sky.material;
  };
  if (S1) {
    // constellations
    const lp = [], sp = [], add = (base, pts, links) => {
      const c = new V3(...base).normalize(), u = new V3().crossVectors(c, new V3(0, 1, 0)).normalize(), v = new V3().crossVectors(u, c);
      const w = pts.map(([a, b]) => c.clone().addScaledVector(u, a).addScaledVector(v, b).normalize().multiplyScalar(860));
      w.forEach(p => sp.push(p.x, p.y, p.z)); links.forEach(([i, j]) => lp.push(w[i].x, w[i].y, w[i].z, w[j].x, w[j].y, w[j].z));
    };
    add([-0.25, 0.62, -0.74], [[-0.14, -0.06], [-0.06, 0.02], [0.02, -0.02], [0.1, 0.06], [0.16, 0.0], [0.1, -0.1]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]]);
    add([0.5, 0.74, -0.2], [[-0.1, 0.0], [-0.02, 0.08], [0.06, 0.0], [-0.02, -0.08], [0.14, 0.05]], [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4]]);
    add([-0.7, 0.45, 0.2], [[-0.1, -0.08], [-0.03, 0.0], [0.04, -0.03], [0.1, 0.07], [0.03, 0.12]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]]);
    // the Duck
    add([0.55, 0.55, 0.6], [[-0.13, -0.02], [-0.07, -0.08], [0.04, -0.08], [0.1, -0.02], [0.05, 0.02], [0.06, 0.09], [0.12, 0.1], [0.17, 0.07], [0.12, 0.05], [-0.09, 0.03]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 4], [4, 9], [9, 0]]);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: C(0.45, 0.75, 1.2), transparent: true, opacity: 0.45, fog: false, depthWrite: false })); lines.frustumCulled = false; W.skyGroup.add(lines);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const st = new THREE.Points(sg, new THREE.PointsMaterial({ map: haloTex, size: 13, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C(0.9, 1.1, 1.5), fog: false })); st.frustumCulled = false; W.skyGroup.add(st);
    // shooting stars
    const streakTex = canvasTex(256, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(200,230,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 5, w, 6); });
    W.shooters = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, color: C(1.6, 1.8, 2.4) }));
      m.frustumCulled = false; m.visible = false; W.skyGroup.add(m);
      W.shooters.push({ mesh: m, t: 2 + i * 3.1, start: new V3(), dir: new V3() });
    }
  }
  // ringed planet
  if (S1) {
    const ptex = canvasTex(256, 128, (g, w, h) => { for (let y = 0; y < h; y++) { const n = vnoise(0.3, y * 0.09, 1.7), n2 = vnoise(4, y * 0.31, 2); g.fillStyle = `rgb(${200 + 55 * n | 0},${120 + 70 * n2 | 0},${150 + 60 * (1 - n) | 0})`; g.fillRect(0, y, w, 1); } });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(62, 48, 32), new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.9, metalness: 0, fog: false, emissive: new THREE.Color(0.1, 0.03, 0.12) }));
    const rg = new THREE.RingGeometry(80, 128, 96, 1), rp = rg.attributes.position, ruv = rg.attributes.uv;
    for (let i = 0; i < rp.count; i++) ruv.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - 80) / 48, 0.5);
    const rtex = canvasTex(256, 4, (g, w, h) => { for (let x = 0; x < w; x++) { const a = (0.25 + 0.75 * vnoise(x * 0.11, 1, 5)) * (x < 8 || x > w - 8 ? 0.2 : 1) * (Math.abs(x - 96) < 7 ? 0.08 : 1); g.fillStyle = `rgba(${255},${205 + 40 * vnoise(x * 0.05, 3, 1) | 0},${190},${a * 0.8})`; g.fillRect(x, 0, 1, h); } });
    const rings = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rtex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, color: C(0.9, 0.8, 0.95) }));
    rings.rotation.x = Math.PI / 2 - 0.35; planet.add(rings); planet.rotation.z = 0.32; planet.position.set(-206, 48, -347); W.skyGroup.add(planet); W.planet = planet;
  }
  // a nebula whale, far off, swimming slow circles round the sector
  if (L1) {
    const wg = new THREE.Group(), wm = new THREE.MeshBasicMaterial({ color: C(0.1, 0.16, 0.36), fog: false, transparent: true, opacity: 0.85 });
    const body = blob(1, 4, 0.05, 1.2, 1, 3.3), bp = body.attributes.position;
    for (let i = 0; i < bp.count; i++) { const z = bp.getZ(i), k = z > 0 ? 1 - 0.25 * z * z : 1 - 0.78 * z * z; bp.setXYZ(i, bp.getX(i) * 9 * k, bp.getY(i) * 7 * k + (z < 0 ? z * z * 5 : 0), z * 30); }
    wg.add(new THREE.Mesh(body, wm));
    const tail = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(11, 0.9, 5), wm); tail.position.set(0, 5, -31); wg.add(tail);
    for (const sx of [-1, 1]) { const fin = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8).scale(8, 0.7, 3.2), wm); fin.position.set(sx * 11, -3.5, 9); fin.rotation.set(0, sx * 0.5, sx * -0.35); wg.add(fin); }
    const dots = []; for (let i = 0; i < 46; i++) { const z = -24 + (i % 23) * 2.2, sd = i < 23 ? -1 : 1, k = 1 - 0.0011 * z * z; dots.push(sd * 8.6 * k * 0.92, 1.5 + Math.sin(z * 0.2) * 1.2, z); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
    wg.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: haloTex, size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C(0.5, 1.3, 1.8), fog: false })));
    wg.traverse(o => { o.frustumCulled = false; });
    W.skyGroup.add(wg); W.whale = { group: wg, tail };
  }
  // drifting motes
  {
    const n = 900, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = (Math.random() - 0.5) * 90; arr[i * 3 + 1] = -12 + Math.random() * 40; arr[i * 3 + 2] = 30 - Math.random() * (S1 ? 300 : 220); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    W.motes = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex, size: 0.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: S1 ? C(0.9, 0.7, 1.4) : C(1.0, 0.85, 0.5), opacity: S1 ? 0.7 : 0.4 }));
    W.motes.frustumCulled = false; scene.add(W.motes);
  }
  // ---------------- lights ----------------
  scene.add(S1 ? new THREE.HemisphereLight(0x9a8cff, 0x24123a, 0.72) : L3 ? new THREE.HemisphereLight(0x62749f, 0xd9480f, 0.62) : new THREE.HemisphereLight(0x9cc0ff, 0x4a3e30, 0.5));
  // coloured rim lights from the nebula, so the rounded rocks and leaves get a magenta and a teal edge
  { const r1 = new THREE.DirectionalLight(S1 ? 0xff5fc8 : L3 ? 0xff6a1c : 0xffc27a, S1 ? 0.55 : L3 ? 0.5 : 0.28); r1.position.set(-0.7, L3 ? -0.55 : -0.15, -0.6); scene.add(r1); const r2 = new THREE.DirectionalLight(S1 ? 0x40d8ff : L3 ? 0x86a8ff : 0x8fd6ff, S1 ? 0.5 : L3 ? 0.4 : 0.24); r2.position.set(0.75, 0.1, -0.45); scene.add(r2); }
  const sun = new THREE.DirectionalLight(S1 ? 0xfff0de : L3 ? 0xd4e2ff : 0xffe9c8, L3 ? 1.9 : 2.5);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(opts.lowShadow ? 768 : 1024);
  const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 110;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target); W.sun = sun;
  const shadowCell = (sc.right - sc.left) / sun.shadow.mapSize.x;
  const shadowX = new V3(SUN.z,0,-SUN.x).normalize();
  const shadowY = new V3().crossVectors(SUN,shadowX);
  const snap = v => Math.round(v/shadowCell)*shadowCell - v;
  W.theme = HUBL ? { fog: [0.0103, 0.004, 0.0331], fogD: 0.0026, exposure: 1.04, bloom: 0.42, bloomT: 0.95, env: 1, track: 4 } : L1 ? { fog: [0.13, 0.075, 0.30], fogD: 0.0165, exposure: 0.96, bloom: 0.30, bloomT: 1.24, env: .62, track: 1 } : L3 ? { fog: [0.145, 0.044, 0.038], fogD: 0.021, exposure: 0.97, bloom: 0.27, bloomT: 1.38, env: 0.42, track: 3 } : { fog: [0.14, 0.36, 0.43], fogD: 0.018, exposure: 0.91, bloom: 0.24, bloomT: 1.45, env: 0.34, track: 2 };
  if (level2 && level2.finish) level2.finish({ matteMat, metalMat, gemMat, brassMat, brass2, haloTex, chrome, dropGeo, dropMat, starGeo, goldMat });

  // ---------------- per-frame animation ----------------
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(), sv = new V3(), pv = new V3(), bx = new V3(), by = new V3(), bz = new V3();
  W.update = (dt, t, focus, eye = focus, pickupScale = 1) => {
    W.uTime.value = t;
    if (clearLeaves) canopyDepth.value = eye.distanceTo(focus) - 1.05;
    for (const g of W.gears) g.mesh.rotation[g.axis] = t * g.speed + g.phase;
    if (L1) W.blades.rotation.z = t * 0.9;
    for(const im of dropMeshes) im.count=0;
    let live=0;
    W.drops.forEach((d,i)=>{
      if(d.taken && d.well>=0 && (d.t-=dt)<=0) d.taken=false;
      if(d.taken||pickupScale<.01)return;
      const d2=eye.distanceToSquared(d.pos);
      if(d2>68*68)return;
      pv.copy(d.pos);pv.y+=Math.sin(t*2+d.phase)*.1;
      const im=dropMeshes[d2<20*20?0:1];
      const r=(d.big ? .3 : .175)*pickupScale; mx.makeScale(r,r,r);
      im.setMatrixAt(im.count++,mx.setPosition(pv));
      pv.toArray(dHalo,live++*3);
    });
    for(const im of dropMeshes){im.visible=im.count>0;im.instanceMatrix.needsUpdate=true;}
    dHaloGeo.setDrawRange(0,live);
    dHaloGeo.attributes.position.needsUpdate = true;
    for (const c of W.cores) { c.group.visible = !c.taken && c.pos.distanceToSquared(eye)<4900; c.group.position.y = c.pos.y + Math.sin(t * 1.7 + c.pos.z) * 0.12; c.star.rotation.y = t * 1.6; c.r1.rotation.set(t * 0.9, t * 0.6, 0); }
    for (const c of W.molds) { c.group.visible = !c.taken && c.pos.distanceToSquared(eye)<3600; c.group.position.y = c.pos.y + Math.sin(t * 1.7) * 0.12; c.icon.rotation.y = t * 1.3; c.r1.rotation.set(t * 0.9, t * 0.6, 0); c.r2.rotation.set(-t * 0.7, 0, t * 0.8); }
    for (const c of W.checkpoints) {
      c.pulse = Math.max(0, c.pulse - dt * 0.8);
      const a = c.active ? 1 : 0;
      c.mat.color.setRGB(0.1 + 0.4 * a + c.pulse * 2, 0.35 + 1.4 * a + c.pulse * 2, 0.5 + 1.8 * a + c.pulse * 2);
      c.beam.material.opacity = 0.05 * a + c.pulse * 0.4;
    }
    // spring pads
    for (const pad of W.pads) { pad.anim = Math.max(0, pad.anim - dt * 2.2); const ext = 0.22 + 0.5 * pad.anim * Math.abs(Math.sin(pad.anim * 9)); pad.coil.scale.y = ext; pad.top.position.y = 0.06 + ext + 0.02; }
    if (L1) {
    // the duck paddles a lazy figure round the pond, and hops when it quacks
    { const d = W.duck; d.t += dt * (1 + d.hop * 3); d.hop = Math.max(0, d.hop - dt * 1.6);
      const a = d.t * 0.45, rr = 1.05 + 0.3 * Math.sin(d.t * 0.31);
      d.pos.set(d.cx + Math.cos(a) * rr, d.y + 0.02 * Math.sin(t * 2.3) + Math.abs(Math.sin(d.hop * 9)) * 0.5 * d.hop, d.cz + Math.sin(a) * rr);
      d.group.position.copy(d.pos); d.group.rotation.set(Math.sin(t * 1.7) * 0.05 - d.hop * 0.3, -a + d.hop * 12, Math.sin(t * 2.1) * 0.06); }
    }
    for (const c of W.chimes) c.t = Math.max(0, c.t - dt);
    if (L1) { const po = W.pond, pp = W.uPlayer.value, d = W.duck, inP = Math.abs(pp.y - po.y) < 0.5 && Math.hypot(pp.x - po.x, pp.z - po.z) < po.r;
      po.walk += ((inP ? 1 : 0) - po.walk) * Math.min(1, dt * 5); po.in = inP;
      po.U.uDuck.value.set(d.pos.x - po.x, d.pos.z - po.z, 1 + d.hop * 1.5); if (inP) po.U.uWalk.value.set(pp.x - po.x, pp.z - po.z, 0); po.U.uWalk.value.z = po.walk; }
    for (const gq of W.grass) {
      const d = Math.hypot(eye.x-gq.cx,eye.z-gq.cz,eye.y-gq.cy)-gq.r*1.08;
      gq.im.visible = d < 35;
      if (gq.im.visible) gq.im.count = Math.ceil(gq.total * W.grassK * (1-.86*sstep(10,33,d)));
    }
    if (L1) {
    { const sl = W.seal; sl.t = Math.max(0, sl.t - dt); sl.lid.visible = !sl.broken; sl.pit.visible = sl.broken; if (!sl.broken) sl.lid.position.y = 0.09 + Math.abs(Math.sin(sl.t * 30)) * 0.03 * sl.t; }
    { const wa = t * 0.018 + 2.2, wr = 330; W.whale.group.position.set(Math.cos(wa) * wr, 55 + Math.sin(t * 0.11) * 14, -110 + Math.sin(wa) * wr); W.whale.group.rotation.set(Math.sin(t * 0.11) * -0.08, -wa, Math.sin(t * 0.07) * 0.06); W.whale.tail.rotation.x = Math.sin(t * 0.9) * 0.35; }
    // plate + star-bridge
    const pl = W.plate, br = W.bridge;
    pl.k += ((pl.pressed ? 1 : 0) - pl.k) * Math.min(1, dt * 6); pl.disc.position.y = 0.09 - 0.07 * pl.k;
    pl.disc.material.color.setRGB(0.7 + 1.6 * pl.k, 0.16 + 1.3 * pl.k, 0.2 + 0.1 * pl.k);
    if (pl.pressed) br.k = Math.min(1, br.k + dt * 0.9);
    br.c.off = br.k <= 0.02; br.c.min.z = br.z0 - br.len * br.k;
    br.segs.forEach((m, i) => { const a = Math.max(0, Math.min(1, br.k * br.len - i)); m.material.opacity = 0.1 + 0.72 * a; m.scale.set(0.92 + 0.08 * a, 1, 1); m.position.y = pl.y - 0.07 - (1 - a) * 0.0; });
    }
    // portal
    const po = W.portal; po.k += ((po.open ? 1 : 0) - po.k) * Math.min(1, dt * 1.5); W.portalMat.uniforms.uOpen.value = po.k; W.portalBeam.material.opacity = 0.35 * po.k;
    ventTex.offset.y = -t * 0.9;
    plasmaMat.color.setRGB(3.2 + Math.sin(t * 40) * 0.7, 0.5, 2.0 + Math.sin(t * 31) * 0.4);
    W.motes.position.y = Math.sin(t * 0.2) * 0.6;
    if (S1) W.planet.rotation.y = t * 0.01;
    if (S1) for (const s of W.shooters) {
      s.t -= dt;
      if (s.t < 0) { s.t = 5 + Math.random() * 7; s.life = 0; const a = Math.random() * TAU, e = 0.25 + Math.random() * 0.6; s.start.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(800); s.dir.set(Math.random() - 0.5, -0.3 - Math.random() * 0.3, Math.random() - 0.5).normalize(); }
      if (s.life !== undefined && s.life < 0.9) {
        s.life += dt; const k = s.life / 0.9, len = 150 * Math.sin(Math.PI * k);
        s.mesh.visible = true; s.mesh.position.copy(s.start).addScaledVector(s.dir, k * 420);
        bz.copy(s.mesh.position).normalize().negate(); bx.copy(s.dir); by.crossVectors(bz, bx).normalize(); bz.crossVectors(bx, by);
        s.mesh.quaternion.setFromRotationMatrix(mx.makeBasis(bx, by, bz)); s.mesh.scale.set(Math.max(1, len), 5, 1); s.mesh.material.opacity = Math.sin(Math.PI * k);
      } else s.mesh.visible = false;
    }
    if (level2) level2.update(dt, t, focus);

    // Align the orthographic shadow map with its world-space texel grid.
    const target = sun.target.position.copy(focus);
    target.addScaledVector(shadowX,snap(focus.dot(shadowX)));
    target.addScaledVector(shadowY,snap(focus.dot(shadowY)));
    sun.position.copy(target).addScaledVector(SUN,55);
  };
  W.reset = () => {
    W.drops.forEach(d => { d.taken = false; d.t = 0; }); W.cores.forEach(c => c.taken = false); W.molds.forEach(c => c.taken = false);
    W.checkpoints.forEach((c, i) => { c.active = i === 0; c.pulse = 0; });
    if (L1) { W.plate.pressed = false; W.plate.k = 0; W.bridge.k = 0; W.bridge.c.off = true; W.bridge.c.min.z = W.bridge.z0; W.seal.broken = false; W.seal.t = 0; }
    W.portal.open = false; W.portal.k = 0; W.setCores(0);
    for (const d of W.drops) if (d.home) d.pos.copy(d.home);
    if (level2) level2.reset();
    for (const s of W.tips) { s.want = 0; s.near = 0; s.auto = false; s.asked = false; s.k = 0; }
  };
  W.redrawSigns = () => { W.signs.forEach(s => s.tex.userData.redraw()); if (tipTex) tipTex.userData.redraw(); };
  if (tucked) {
    W.tip = { near: null, list: [], open: 0 };   // the tips the hero could ask for from where it stands, nearest first
    // p: the hero, cp: the camera, live: the player is in control (time beside a marker only counts then). Returns a tip that has just come up by itself.
    W.updateTips = (dt, p, cp, t, live) => {
      const off = !!W.signsOff, L = W.tip.list; L.length = 0; let up = 0, cand = null;
      for (const s of W.tips) {
        const mk = s.mk, mp = mk.position, d = Math.hypot(p.x - mp.x, p.z - mp.z), inR = d < 11 && Math.abs(p.y - s.y0) < 6.5;
        if (live) {
          if (inR) { s.d = d; L.push(s); if (d < 8) s.near += dt; } else s.asked = false;
          if (d < 8 && inR && !s.auto && s.near > (L1 ? 2.75 : 8) && (!cand || d < cand.d)) cand = s;
          if (s.want > 0) { s.want -= dt; if (d > 16) s.want = 0; }
        }
        if (s.want > 0) up++;
        s.k += ((s.want > 0 ? 1 : 0) - s.k) * Math.min(1, dt * 8);
        mk.visible = !off && d < 24;
        if (!off) { mk.scale.setScalar((inR ? 1 + 0.1 * Math.sin(t * 4.5) : 0.82) * (1 + 0.75 * s.k)); mk.rotation.y = Math.atan2(cp.x - mp.x, cp.z - mp.z); mp.y = s.y0 + 0.07 * Math.sin(t * 1.6 + mp.z); }
      }
      if (L.length > 1) L.sort((x, y) => x.d - y.d);
      W.tip.near = L[0] || null;
      if (cand && !up) { cand.auto = true; cand.want = 7; up = 1; } else cand = null;   // beside it a while: its tip comes up once by itself, the nearest first and one at a time
      W.tip.open = up;
      return cand;
    };
    // Asked for: the nearest tip comes up; ask again and the next one in reach takes its place, then they are put away (-1).
    W.askTip = () => {
      const L = W.tip.list; if (!L.length) return 0;
      const next = L.find(s => s.want <= 0 && !s.asked);
      for (const s of W.tips) s.want = 0;
      if (next) { next.asked = true; next.auto = true; next.want = 9; W.tip.open = 1; return next; }
      for (const s of L) s.asked = false;
      W.tip.open = 0; return -1;
    };
    W.tipBump = (p, secs) => { for (const s of W.tips) if (!s.auto && Math.hypot(p.x - s.mk.position.x, p.z - s.mk.position.z) < 10 && Math.abs(p.y - s.y0) < 30) s.near += secs; };   // a fall ends far below the spot it began
  }
  // free everything this level put on the GPU
  W.dispose = () => {
    const seen = new Set();
    scene.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) { if (seen.has(m)) continue; seen.add(m); for (const k of ['map', 'alphaMap', 'emissiveMap']) if (m[k] && m[k].dispose) m[k].dispose(); if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u].value; if (v && v.isTexture && v !== W.uEnv.value && v.dispose) v.dispose(); } m.dispose(); }
      if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose();
      if (o.isInstancedMesh) o.dispose();   // releases the per-instance buffers (grass, droplets, rivets)
    });
    if (W.critters) W.critters.dispose();
    if (W.skyRT) W.skyRT.dispose();
  };
  W.setCores(0);
  return W;
}
