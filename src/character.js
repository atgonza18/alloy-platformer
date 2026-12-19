// The liquid-metal character: a raymarched smooth-union of capsules ("blobs")
// driven by per-blob springs, so every pose change reads as metal flowing.
import * as THREE from 'three';

export const FORM = { SOLID: 0, PUDDLE: 1, SPRING: 2, BALL: 3, INFLATE: 4 };
export const NP = 14;
const HEAD = 0, TORSO = 1, HIPS = 2, ARML = 3, ARMR = 4, HANDL = 5, HANDR = 6,
  LEGL = 7, LEGR = 8, FOOTL = 9, FOOTR = 10, D0 = 11, D1 = 12, D2 = 13, DISC = 14;
const N = NP + 1; // + the disc

export const SKINS = [
  { name: 'Liquid chrome', eyeA: [0.18, 0.62, 1.0], eyeB: [1.0, 0.5, 0.1] },
  { name: 'Molten bronze', eyeA: [1.0, 0.45, 0.08], eyeB: [1.0, 0.75, 0.2] },
  { name: 'Oil-slick titanium', eyeA: [0.85, 0.3, 1.0], eyeB: [1.0, 0.4, 0.7] },
  { name: 'Black damascus', eyeA: [0.45, 1.0, 0.2], eyeB: [0.9, 1.0, 0.25] },
  { name: 'Star gold', eyeA: [1.0, 0.95, 0.75], eyeB: [0.4, 0.95, 1.0] },
];

const vert = /* glsl */`
varying vec3 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */`
precision highp float;
uniform vec4 uA[NP];
uniform vec3 uB[NP];
uniform vec4 uDisc, uDisc2, uBound;
uniform vec3 uBox0, uBox1;
uniform float uDiscH, uDisc2H;
uniform vec3 uSquash;
uniform float uK, uWobble, uTime, uBlink, uEyeLift, uFlash, uHeat, uInfl, uEyeSp, uEyeSc, uParty, uWhite;
uniform mat4 uInv, uModel, uViewProj;
uniform samplerCube uEnv;
uniform mat3 uFace;
uniform vec3 uEyeCol, uSunDir;
uniform int uSkin;
varying vec3 vWorld;

float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float sdCap(vec3 p, vec3 a, vec3 b, float r){
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float sdVesica(vec2 p, float r, float d){
  p = abs(p); float b = sqrt(r * r - d * d);
  return ((p.y - b) * d > p.x * b) ? length(p - vec2(0.0, b)) : length(p - vec2(-d, 0.0)) - r;
}
float sdPool(vec3 dp, float R0, float H){
  float ang = atan(dp.z, dp.x);
  float R = R0 * (1.0 + 0.07 * sin(3.0 * ang + uTime * 1.3) + 0.045 * sin(5.0 * ang - uTime * 1.7));
  vec2 dd = vec2(length(dp.xz) - R + H, abs(dp.y));
  return min(max(dd.x, dd.y), 0.0) + length(max(dd, 0.0)) - H;
}
float map(vec3 p){
  vec3 q = p / uSquash;
  float d = 1e5;
  for (int i = 0; i < NP; i++) d = smin(d, sdCap(q, uA[i].xyz, uB[i], uA[i].w), uK);
  d = smin(d, sdPool(q - uDisc.xyz, uDisc.w, uDiscH), uK * 1.6);
  if (uDisc2.w > 0.02) d = smin(d, sdPool(q - uDisc2.xyz, uDisc2.w, uDisc2H), uK * 1.6);
  d -= uWobble * 0.018 * sin(q.y * 11.0 + uTime * 9.0) * sin(q.x * 9.0 - uTime * 6.0) * sin(q.z * 8.0 + uTime * 7.0);
  return d * min(uSquash.x, min(uSquash.y, uSquash.z));
}
vec3 calcN(vec3 p){
  const vec2 e = vec2(0.0025, -0.0025);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
vec4 eyes(vec3 q, out float line, out float glow){
  line = 0.0; glow = 0.0;
  vec3 hp = (q - uA[0].xyz) / uA[0].w; float hl = length(hp);
  if (hl > 1.35 || hl < 0.6) return vec4(0.0);
  vec3 n = uFace * (hp / hl);
  vec4 acc = vec4(0.0);
  for (int k = 0; k < 2; k++){
    float s = k == 0 ? -1.0 : 1.0;
    vec3 e = normalize(vec3(s * 0.43 * uEyeSp, -0.10 + uEyeLift, 0.9));
    float f = dot(n, e); if (f < 0.4) continue;
    vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), e)); vec3 up = cross(e, rt);
    vec2 u = vec2(dot(n, rt) * s, dot(n, up)) / uEyeSc;
    const float th = 0.52;
    vec2 sp = vec2(u.x * cos(th) - u.y * sin(th), u.x * sin(th) + u.y * cos(th));
    sp.y /= max(1.0 - uBlink, 0.06);
    sp.x += 0.028 * sin(sp.y * 17.0 - uTime * 5.0) * smoothstep(0.1, 0.42, sp.y);
    sp.x -= 0.16 * sp.y * sp.y - 0.015;
    float d = sdVesica(sp, 0.47, 0.30);
    float inside = smoothstep(0.012, -0.012, d);
    float rr = length(sp * vec2(1.7, 1.0)); float aa = atan(sp.y, sp.x * 1.7);
    float swirl = 0.5 + 0.5 * sin(aa * 2.0 + 15.0 * rr - uTime * 3.2);
    float core = exp(-rr * rr * 42.0);
    vec3 ec = uEyeCol * (0.3 + 0.85 * swirl * smoothstep(0.5, 0.02, rr)) + vec3(0.8, 0.95, 1.0) * core * 1.1;
    ec += uEyeCol * 0.45 * smoothstep(-0.07, 0.0, d);
    acc = max(acc, vec4(ec * inside, inside));
    line = max(line, smoothstep(0.034, 0.008, abs(d - 0.018)) * (1.0 - inside));
    glow = max(glow, exp(-max(d, 0.0) * 16.0) * (1.0 - inside));
  }
  return acc;
}
void main(){
  vec3 rdW = normalize(vWorld - cameraPosition);
  vec3 ro = (uInv * vec4(cameraPosition, 1.0)).xyz;
  vec3 rd = normalize((uInv * vec4(rdW, 0.0)).xyz);
  vec3 oc = ro - uBound.xyz;
  float bq = dot(oc, rd), cq = dot(oc, oc) - uBound.w * uBound.w, hq = bq * bq - cq;
  if (hq < 0.0) discard;
  hq = sqrt(hq);
  float t = max(-bq - hq, 0.0), tMax = -bq + hq;
  // The body also sits inside a box that hugs it far more closely than the sphere. Rays that miss the box cannot hit
  // the body, so they stop here, and the rest stop marching where they leave the box instead of at the far side of the
  // sphere. The start of the march is left alone on purpose: every ray that hits takes exactly the steps it always did,
  // so the picture is unchanged (starting at the box instead is faster still, but shifts pixels on the outline).
  vec3 rdS = vec3(abs(rd.x) < 1e-6 ? 1e-6 : rd.x, abs(rd.y) < 1e-6 ? 1e-6 : rd.y, abs(rd.z) < 1e-6 ? 1e-6 : rd.z);
  vec3 tb0 = (uBox0 - ro) / rdS, tb1 = (uBox1 - ro) / rdS, tbn = min(tb0, tb1), tbf = max(tb0, tb1);
  float tN = max(max(tbn.x, tbn.y), tbn.z), tF = min(min(tbf.x, tbf.y), tbf.z);
  if (tN > tF || tF < 0.0) discard;
  tMax = min(tMax, tF);
  bool hit = false; vec3 p = ro;
  for (int i = 0; i < 72; i++){
    p = ro + rd * t;
    float d = map(p);
    if (d < 0.0012 + t * 0.0005){ hit = true; break; }
    t += d * 0.92;
    if (t > tMax) break;
  }
  if (!hit) discard;
  vec3 n = calcN(p);
  vec3 q = p / uSquash;
  vec3 pw = (uModel * vec4(p, 1.0)).xyz;
  vec3 N = normalize(mat3(uModel) * n);
  vec3 V = -rdW;
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 5.0);

  vec3 F0; float lod;
  if (uSkin == 0){ F0 = vec3(0.93, 0.95, 0.98); lod = 0.7; }
  else if (uSkin == 1){
    float nz = noise(q * 5.0) + 0.5 * noise(q * 11.0);
    float pat = smoothstep(0.98, 1.16, nz);
    F0 = mix(vec3(1.0, 0.6, 0.28), vec3(0.10, 0.40, 0.36), pat); lod = mix(2.4, 4.8, pat);
  } else if (uSkin == 2){
    float h = ndv * 1.15 + q.y * 0.4 + noise(q * 2.2) * 0.3;
    F0 = 0.55 + 0.45 * cos(6.2831 * (h + vec3(0.0, 0.33, 0.67)));
    F0 = mix(F0, vec3(1.0), 0.12); lod = 0.9;
  } else if (uSkin == 3){
    float w = sin(q.y * 15.0 + noise(q * 3.0) * 7.0 + noise(q * 7.0) * 2.5);
    float b = smoothstep(-0.25, 0.25, w);
    F0 = mix(vec3(0.045, 0.05, 0.055), vec3(0.42, 0.44, 0.47), b); lod = mix(1.6, 3.2, b);
  } else { F0 = vec3(1.0, 0.76, 0.33); lod = 1.1; }
  vec3 R = reflect(rdW, N);
  vec3 env = textureLod(uEnv, R, lod).rgb;
  if (uInfl > 0.01){ // the balloon is one big mirror: deepen the lower hemisphere and add a thin horizon glint so it reads as steel in open sky
    vec3 st = env * mix(0.42, 0.86, smoothstep(-0.55, 0.25, R.y)) * vec3(0.88, 0.93, 1.0);
    st += vec3(0.9, 0.8, 1.2) * smoothstep(0.07, 0.0, abs(R.y - 0.02)) * 0.16;
    env = mix(env, st, uInfl);
  }
  vec3 Fr = F0 + (1.0 - F0) * fres;
  float ao = clamp(map(p + n * 0.14) / 0.14, 0.0, 1.0);
  vec3 col = env * Fr * mix(0.4, 1.0, ao);
  vec3 H = normalize(uSunDir + V);
  col += vec3(1.0, 0.97, 0.92) * pow(max(dot(N, H), 0.0), 320.0) * 5.0 * Fr;
  col += vec3(0.10, 0.12, 0.30) * fres * 0.6;
  if (uSkin == 4){ // star dust caught in the gold
    vec3 g = q * 34.0; float hh = hash(floor(g)); vec3 fc = fract(g) - 0.5;
    col += vec3(1.6, 1.4, 1.0) * step(0.93, hh) * smoothstep(0.3, 0.0, length(fc)) * (0.5 + 0.5 * sin(uTime * (2.0 + hh * 5.0) + hh * 40.0)) * 2.2;
  }
  // molten glow in the folds while the metal is re-forming
  col += vec3(1.6, 0.5, 0.06) * uHeat * ((1.0 - ao) * 1.3 + fres * 0.35);
  // Forge inflation: glowing weld seams on the balloon shell and collars where the limbs join it
  if (uInfl > 0.01){
    vec3 hp = q - uA[0].xyz; float hl = length(hp), shell = abs(hl - uA[0].w);
    vec3 sn = uFace * (hp / max(hl, 1e-4));
    float back = smoothstep(0.3, 0.0, sn.z);
    float l1 = smoothstep(0.02, 0.006, abs(sn.x)) * back * smoothstep(0.93, 0.8, abs(sn.y));
    float l2 = smoothstep(0.02, 0.006, abs(sn.y + 0.2)) * (0.25 + 0.75 * back);
    float l3 = smoothstep(0.02, 0.006, abs(length(sn.xy - vec2(0.0, 0.28)) - 0.5)) * smoothstep(0.1, -0.2, sn.z) * step(sn.y, -0.2);
    float dl = min(min(sdCap(q, uA[3].xyz, uB[3], uA[3].w), sdCap(q, uA[4].xyz, uB[4], uA[4].w)), min(sdCap(q, uA[7].xyz, uB[7], uA[7].w), sdCap(q, uA[8].xyz, uB[8], uA[8].w)));
    float collar = smoothstep(0.022, 0.006, abs(dl - 0.07)) * smoothstep(0.16, 0.05, shell);
    float seam = max(max(max(l1, l2), l3) * smoothstep(0.05, 0.015, shell), collar);
    float pulse = 0.72 + 0.28 * sin(uTime * 7.0 + q.y * 3.0);
    col = mix(col, col * 0.3, seam * 0.85 * uInfl);
    col += vec3(2.3, 0.72, 0.1) * seam * uInfl * pulse;
    col += vec3(1.0, 0.34, 0.05) * uInfl * pow(max(0.0, -N.y), 2.0) * 0.22;
  }

  // White Heat: the metal glows from within, yellow-white through its body and deep orange where it thins toward the edge
  if (uWhite > 0.01){
    float wf = 0.5 + 0.5 * sin(uTime * 9.0 + q.y * 7.0);
    vec3 hotc = mix(vec3(2.5, 0.62, 0.07), vec3(3.1, 2.3, 1.2), clamp(ao * (1.0 - fres * 0.8), 0.0, 1.0));
    col = mix(col, hotc * (0.9 + 0.1 * wf) + col * 0.25, uWhite * 0.85);
  }

  float line, glow;
  vec4 eye = eyes(q, line, glow);
  col *= 1.0 - 0.85 * line;
  col += uEyeCol * glow * 0.3;
  col = mix(col, eye.rgb, eye.a);
  col += uFlash * vec3(0.6, 0.9, 1.0);
  if (uParty > 0.5) col += (0.5 + 0.5 * cos(6.2831 * (uTime * 0.6 + q.y * 0.8 + vec3(0.0, 0.33, 0.67)))) * fres * 0.9;
  if (any(isnan(col))) col = vec3(0.0);
  col = min(col, vec3(24.0));
  vec4 clip = uViewProj * vec4(pw, 1.0);
  gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  gl_FragColor = vec4(col, 1.0);
}`;

const lerp = (a, b, t) => a + (b - a) * t;
const c01 = (v) => Math.max(0, Math.min(1, v));
const sstep = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const STRANDS = [TORSO, ARML, ARMR, LEGL, LEGR], TIPS = [-1, HANDL, HANDR, FOOTL, FOOTR];
const STR_OFF = [[0, 0.02], [-0.32, 0.24], [0.32, 0.22], [-0.3, -0.26], [0.31, -0.24]];
const RIGID = [TORSO, ARML, ARMR, LEGL, LEGR, HIPS, D0, D1, D2];
const TAU = Math.PI * 2;

export class Character {
  constructor(envTexture) {
    this.group = new THREE.Group();
    this.a = new Float32Array(N * 3); this.b = new Float32Array(N * 3); this.r = new Float32Array(N);
    this.va = new Float32Array(N * 3); this.vb = new Float32Array(N * 3); this.vr = new Float32Array(N);
    this.ta = new Float32Array(N * 3); this.tb = new Float32Array(N * 3); this.tr = new Float32Array(N);
    this.k = new Float32Array(N);
    const ks = [170, 200, 220, 130, 130, 105, 105, 185, 185, 200, 200, 48, 56, 64, 150];
    for (let i = 0; i < N; i++) this.k[i] = ks[i];
    this.squash = new THREE.Vector3(1, 1, 1);
    this.squashV = 0; this.squashY = 1;
    this.skin = 0; this.eyeMix = 0; this.blinkT = 2; this.blink = 0;
    this.wobble = 0; this.kSmooth = 0.09; this.flash = 0; this.faceRoll = 0; this.discH = 0.05;
    this.meltT = 0; this.heat = 0; this.white = 0; this.soft = 0; this.eyeLift = 0; this._first = true;
    this.loose = 0; this.infl = 0; this.party = 0;
    this.headTilt = 0; this.headYaw = 0; this._tiltT = 0; this._yawT = 0;
    this.disc2 = new THREE.Vector4(0, -50, 0, 0); this.disc2H = 0.045;

    const uA = [], uB = [];
    for (let i = 0; i < NP; i++) { uA.push(new THREE.Vector4()); uB.push(new THREE.Vector3()); }
    this.uniforms = {
      uA: { value: uA }, uB: { value: uB },
      uDisc: { value: new THREE.Vector4(0, 0.4, 0, 0.05) }, uDiscH: { value: 0.05 },
      uDisc2: { value: this.disc2 }, uDisc2H: { value: 0.045 }, uBound: { value: new THREE.Vector4(0, 0.8, 0, 1.8) }, uBox0: { value: new THREE.Vector3(-2, -2, -2) }, uBox1: { value: new THREE.Vector3(2, 2, 2) },
      uSquash: { value: this.squash }, uK: { value: 0.09 }, uWobble: { value: 0 }, uTime: { value: 0 },
      uBlink: { value: 0 }, uEyeLift: { value: 0 }, uFlash: { value: 0 }, uHeat: { value: 0 }, uWhite: { value: 0 },
      uInfl: { value: 0 }, uEyeSp: { value: 1 }, uEyeSc: { value: 1 }, uParty: { value: 0 },
      uInv: { value: new THREE.Matrix4() }, uModel: { value: new THREE.Matrix4() }, uViewProj: { value: new THREE.Matrix4() },
      uEnv: { value: envTexture }, uFace: { value: new THREE.Matrix3() },
      uEyeCol: { value: new THREE.Vector3(0.18, 0.62, 1) }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
      uSkin: { value: 0 },
    };
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vert, fragmentShader: frag, defines: { NP }, side: THREE.BackSide });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), this.material);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this._m4 = new THREE.Matrix4(); this._eul = new THREE.Euler();

    // invisible blobs that only exist to cast a shadow
    const sg = new THREE.SphereGeometry(1, 12, 8);
    const sm = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.proxies = [];
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(sg, sm); m.castShadow = true; m.frustumCulled = false;
      this.group.add(m); this.proxies.push(m);
    }
    this._buildPack();
    this._buildHarness();
  }

  // The Alloy Forge pack: a steel pressure dome with a grille, three furnace ports, a mass gauge and two thrusters.
  // It rides small on the back, and swells up onto the top of the balloon during Forge inflation.
  _buildPack() {
    const brass = new THREE.MeshStandardMaterial({ color: 0xe0a64c, metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x8a94a8, metalness: 0.95, roughness: 0.32, envMapIntensity: 1.5 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x262b36, metalness: 0.85, roughness: 0.45 });
    const pack = this.pack = new THREE.Group();
    const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); pack.add(o); return o; };
    // mounting plate + dome (bulging backwards, -z)
    add(new THREE.CylinderGeometry(0.165, 0.175, 0.05, 28).rotateX(Math.PI / 2), dark, 0, 0, -0.015);
    add(new THREE.SphereGeometry(0.15, 28, 14, 0, TAU, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.8), steel, 0, 0, -0.03);
    add(new THREE.TorusGeometry(0.152, 0.02, 10, 36), brass, 0, 0, -0.035);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; add(new THREE.SphereGeometry(0.014, 8, 6), steel, Math.cos(a) * 0.152, Math.sin(a) * 0.152, -0.052); }
    // grille slats
    for (let i = -1; i <= 1; i++) add(new THREE.BoxGeometry(0.1 - Math.abs(i) * 0.02, 0.013, 0.02), dark, 0, 0.012 + i * 0.03, -0.146 + Math.abs(i) * 0.006);
    // furnace ports: brass bezels with a glowing lens
    this.portMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.5, 0.1) });
    this.ports = [];
    for (const [px, py] of [[0, 0.092], [-0.094, -0.05], [0.094, -0.05]]) {
      const n = new THREE.Vector3(px, py, -Math.sqrt(Math.max(0.0001, 0.15 * 0.15 - px * px - py * py)) * 0.8).normalize();
      const g = new THREE.Group(); g.position.set(n.x * 0.125, n.y * 0.125, -0.03 + n.z * 0.125); g.lookAt(g.position.clone().add(n)); pack.add(g);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.011, 8, 22), brass));
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 20), this.portMat); lens.position.z = 0.004; g.add(lens);
      this.ports.push(g);
    }
    // side tanks and thrusters
    this.flames = [];
    const fm = this.flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.95, 0.18), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const fm2 = this.flameMat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.2), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    this.nozzles = [];
    for (const sx of [-1, 1]) {
      add(new THREE.CapsuleGeometry(0.042, 0.1, 6, 14), steel, sx * 0.185, 0.0, 0.0); add(new THREE.TorusGeometry(0.044, 0.008, 8, 20).rotateX(Math.PI / 2), brass, sx * 0.185, 0.03, 0.0);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10).rotateZ(Math.PI / 2), dark, sx * 0.15, 0.03, -0.01);
      const nz = new THREE.Group(); nz.position.set(sx * 0.185, -0.1, 0.0); nz.rotation.z = sx * 0.2; pack.add(nz);
      nz.add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.05, 0.075, 16, 1, true), dark));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 20).rotateX(Math.PI / 2), brass); rim.position.y = -0.037; nz.add(rim);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.3, 12, 1, true).rotateX(Math.PI).translate(0, -0.15, 0), fm); f.position.y = -0.04; nz.add(f);
      const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.17, 10, 1, true).rotateX(Math.PI).translate(0, -0.085, 0), fm2); f2.position.y = -0.04; nz.add(f2);
      this.flames.push(f, f2); this.nozzles.push(nz);
    }
    // mass gauge on a little stalk at the top
    const gauge = new THREE.Group(); gauge.position.set(0, 0.2, -0.02); pack.add(gauge);
    gauge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8).translate(0, -0.045, 0.02), dark));
    gauge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.035, 24).rotateX(Math.PI / 2), brass));
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.047, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.68, 0.58) })); face.position.z = -0.019; gauge.add(face);
    for (let i = 0; i < 7; i++) { const a = 2.2 - i / 6 * 4.4, tk = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.011, 0.002), new THREE.MeshBasicMaterial({ color: i > 4 ? 0xb01818 : 0x2a2a30 })); tk.position.set(-Math.sin(a) * 0.037, Math.cos(a) * 0.037, -0.021); tk.rotation.z = a; gauge.add(tk); }
    this.needle = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.04, 0.003).translate(0, 0.016, 0), new THREE.MeshBasicMaterial({ color: 0xc81e1e })); this.needle.position.set(0, 0, -0.023); gauge.add(this.needle);
    this.gauge = gauge;
    this.packS = 1; this.thrust = 0; this.boost = 0;
    this.group.add(pack);
  }
  // The Mag-Gyro harness: a tilted gyro ring round the body, a reactor on the chest and back held by crossed straps, copper coils on the wrists.
  _buildHarness() {
    const gold = new THREE.MeshStandardMaterial({ color: 0xe9a84a, metalness: 1, roughness: 0.24, envMapIntensity: 1.7 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xd9733a, metalness: 1, roughness: 0.3, envMapIntensity: 1.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: 0.85, roughness: 0.42 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xaab4c8, metalness: 1, roughness: 0.18, envMapIntensity: 1.8 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x5c3b22, metalness: 0.05, roughness: 0.78 });
    this.coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.3, 2.4) });
    const H = this.harness = new THREE.Group(); H.visible = false;
    const add = (g, m, parent = H, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };
    // crossed straps, with a reactor where they meet front and back
    for (const sg of [-1, 1]) { const st = add(new THREE.TorusGeometry(0.218, 0.017, 8, 40).scale(1, 1, 1.6).rotateY(Math.PI / 2), leather); st.rotation.z = sg * 0.72; }
    for (const sz of [1, -1]) {
      const r = new THREE.Group(); r.position.z = sz * 0.212; if (sz < 0) r.rotation.y = Math.PI; H.add(r);
      const k = sz > 0 ? 1 : 0.8;
      add(new THREE.CylinderGeometry(0.086 * k, 0.094 * k, 0.03, 24).rotateX(Math.PI / 2), dark, r);
      add(new THREE.TorusGeometry(0.074 * k, 0.019 * k, 10, 28), gold, r, 0, 0, 0.012);
      add(new THREE.CircleGeometry(0.06 * k, 24), this.coreMat, r, 0, 0, 0.02);
      for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.7854; add(new THREE.SphereGeometry(0.012 * k, 8, 6), steel, r, Math.cos(a) * 0.094 * k, Math.sin(a) * 0.094 * k, 0.014); }
    }
    // the gyro ring: gold outside, a dark race inside, one copper coil, two steel bearings
    const tilt = this.ringTilt = new THREE.Group(); tilt.rotation.set(0.3, 0, 0.3); H.add(tilt);
    const spin = this.ringSpin = new THREE.Group(); tilt.add(spin);
    const RR = this.ringR = 0.6;
    add(new THREE.TorusGeometry(RR, 0.033, 12, 72).rotateX(Math.PI / 2), gold, spin);
    add(new THREE.TorusGeometry(RR - 0.03, 0.022, 8, 72).rotateX(Math.PI / 2), dark, spin);
    add(new THREE.TorusGeometry(RR, 0.052, 10, 14, 0.62).rotateX(Math.PI / 2), copper, spin);
    for (let i = 0; i < 5; i++) { const a = -(0.06 + i * 0.125); const c = add(new THREE.TorusGeometry(0.058, 0.01, 6, 16), gold, spin, Math.cos(a) * RR, 0, Math.sin(a) * RR); c.rotation.y = -a; }
    for (const a of [2.2, 4.3]) add(new THREE.SphereGeometry(0.055, 14, 10), steel, spin, Math.cos(a) * RR, 0, Math.sin(a) * RR);
    this.group.add(H);
    // wrist coils follow the arms
    this.wrists = [];
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Group(); w.visible = false;
      for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.088, 0.02, 8, 20).rotateX(Math.PI / 2), copper, w, 0, (k - 1) * 0.04, 0);
      this.group.add(w); this.wrists.push(w);
    }
    this.harS = 0; this.ringA = 0; this._wq = new THREE.Vector3(); this._wy = new THREE.Vector3(0, 1, 0);
  }
  // world position of a point on the gyro ring (for the orbiting iron and the sparks)
  ringPoint(a, out) { const r = this.ringR + 0.12; return this.ringTilt.localToWorld(out.set(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  // world position of a fist (0 = left, 1 = right)
  handPos(i, out) { const j = (i ? HANDR : HANDL) * 3, sx = this.squash.x; return this.group.localToWorld(out.set(this.a[j] * sx, this.a[j + 1] * this.squashY, this.a[j + 2] * sx)); }
  // world position of a thruster mouth (for the exhaust trail)
  nozzlePos(i, out) { return this.nozzles[i].localToWorld(out.set(0, -0.08, 0)); }

  setSkin(i) { this.skin = i; this.uniforms.uSkin.value = i; }

  // throw the loose droplets outwards; the springs pull them back in
  burst(power = 1) {
    for (let i = D0; i <= D2; i++) {
      const an = Math.random() * 6.283;
      this.va[i * 3] += Math.cos(an) * 5 * power; this.va[i * 3 + 1] += (4 + Math.random() * 4) * power; this.va[i * 3 + 2] += Math.sin(an) * 5 * power;
      this.vb[i * 3] = this.va[i * 3]; this.vb[i * 3 + 1] = this.va[i * 3 + 1]; this.vb[i * 3 + 2] = this.va[i * 3 + 2];
    }
    this.wobble = Math.max(this.wobble, 0.9 * power);
    this.kSmooth = Math.max(this.kSmooth, 0.09 + 0.2 * power);
    this.loose = Math.max(this.loose, Math.min(1, power));
  }
  // melt into a slump for a beat, then flow into the new shape
  morph() { this.meltT = 0.13; this.heat = 1; this.burst(1); this.kSmooth = 0.34; this.loose = 1; }
  kickSquash(v) { this.squashV += v; }

  _set(i, ax, ay, az, bx, by, bz, r) {
    const T = this.ta, U = this.tb, j = i * 3;
    T[j] = ax; T[j + 1] = ay; T[j + 2] = az; U[j] = bx; U[j + 1] = by; U[j + 2] = bz; this.tr[i] = r;
  }
  _pt(i, x, y, z, r) { this._set(i, x, y, z, x, y, z, r); }

  _targets(s) {
    const t = s.t;
    let discH = 0.05, eyeLift = 0;
    this._tiltT = 0; this._yawT = 0;
    this.disc2.set(0, -50, 0, 0);
    if (s.pour) {
      const top = Math.max(0.06, s.pour.top), prog = s.pour.prog, landed = s.pour.land;
      for (let i = 0; i < 5; i++) {
        const [ox, oz] = STR_OFF[i], lag = landed > 0 ? 0.03 : (i === 0 ? 0.05 : 0.14 + 0.13 * i);
        const yb = Math.min(top, lag), rr = (0.072 + 0.02 * Math.sin(t * 9 + i * 2.1)) * (1 - prog * 0.45) * (top > 0.3 ? 1 : 0.4);
        this._set(STRANDS[i], ox, top, oz, ox, yb, oz, rr);
        if (TIPS[i] >= 0) this._pt(TIPS[i], ox, yb, oz, 0.09 * (1 - prog * 0.4));
      }
      this._pt(HEAD, 0, 0.1, 0.12, 0.2 + 0.05 * Math.min(1, landed * 3));
      this._pt(HIPS, 0, top + 0.03, 0, 0.11 * (1 - prog));
      for (let i = 0; i < 3; i++) { // pearls of metal running down the streams
        const [ox, oz] = STR_OFF[i + 1], f = (t * 1.5 + i * 0.37) % 1;
        this._pt(D0 + i, ox, top * (1 - f), oz, 0.105 * (1 - prog * 0.4));
      }
      this._pt(DISC, 0, 0.035, 0, landed > 0 ? Math.min(0.68, 0.22 + landed * 1.2) : 0.16);
      this.disc2.set(0, top + 0.03, 0, 0.68 * (1 - prog)); this.disc2H = 0.045;
      discH = 0.05; eyeLift = 0.5;
    } else if (this.meltT > 0) {
      this._pt(HEAD, 0, 0.36, 0.05, 0.3);
      this._pt(TORSO, 0, 0.24, 0, 0.27); this._pt(HIPS, 0, 0.2, -0.05, 0.26);
      let i = 0; for (const id of [ARML, ARMR, HANDL, HANDR, LEGL, LEGR, FOOTL, FOOTR]) { const an = i++ * 0.785; this._pt(id, Math.cos(an) * 0.3, 0.1, Math.sin(an) * 0.3, 0.11); }
      for (let d = 0; d < 3; d++) this._pt(D0 + d, 0, 0.3, 0, 0.1);
      this._pt(DISC, 0, 0.04, 0, s.air > 0.5 ? 0.1 : 0.56); discH = 0.05; eyeLift = 0.25;
    } else if (s.form === FORM.SOLID && s.slam > 0.5) {
      // slam: tucked into a cannonball, fists first
      this._pt(HEAD, 0, 0.62, 0.02, 0.43);
      this._pt(TORSO, 0, 0.5, 0, 0.3); this._pt(HIPS, 0, 0.44, 0, 0.3);
      for (const side of [-1, 1]) {
        const L = side < 0;
        this._set(L ? ARML : ARMR, side * 0.26, 0.5, 0.05, side * 0.3, 0.22, 0.12, 0.09); this._pt(L ? HANDL : HANDR, side * 0.3, 0.16, 0.13, 0.13);
        this._set(L ? LEGL : LEGR, side * 0.16, 0.4, -0.05, side * 0.2, 0.3, -0.2, 0.11); this._pt(L ? FOOTL : FOOTR, side * 0.2, 0.34, -0.26, 0.12);
      }
      for (let i = 0; i < 3; i++) this._pt(D0 + i, 0, 0.9 + i * 0.26, 0, 0.1 - i * 0.022);
      this._pt(DISC, 0, 0.5, 0, 0.06); discH = 0.05; eyeLift = -0.15;
    } else if (s.form === FORM.SOLID) {
      const run = s.run, ph = s.phase, air = s.air, g = 1 - air;
      const kMove = Math.min(1, run * 4), kRun = sstep(0.4, 0.9, run), walk = kMove * (1 - kRun);
      const wave = s.wave || 0, jug = s.juggle || 0, cheer = s.cheer || 0, atk = s.attack || 0, mag = s.mag || 0, hang = s.hang || 0, thr = s.throwK || 0;
      const idle = (1 - kMove) * g, pose = idle * (1 - wave) * (1 - jug) * (s.attitude || 0);
      const s1 = Math.sin(ph), c1 = Math.cos(ph);
      const up = c01(s.vy / 7) * air, down = c01(-s.vy / 9) * air;
      // the body drops as each foot lands and floats up between steps
      const bounce = (0.5 - 0.5 * Math.cos(2 * ph - 0.8)) * (0.035 + 0.055 * run) * kMove * g;
      const by = bounce + Math.sin(t * 2.1) * 0.012 * idle + 0.07 * cheer * Math.abs(Math.sin(t * 7.5)) * g;
      const sway = -s1 * (0.055 * walk + 0.022 * kRun) * g + 0.03 * pose; // hips ride over the planted foot
      const lean = (0.05 * run + 0.14 * run * run) * g + 0.05 * up - 0.03 * down;
      const tw = c1 * (0.05 * walk + 0.1 * kRun) * g;                      // shoulders counter the hips
      const dip = s1 * 0.028 * walk * g;
      this._tiltT = -s1 * 0.09 * walk * g + 0.07 * pose; this._yawT = c1 * 0.1 * kRun * g - 0.12 * pose;
      this._pt(HEAD, -sway * 0.4, 1.17 + by * 0.8, lean * 1.45, 0.40);
      this._set(TORSO, sway * 0.8, 0.58 + by, lean * 0.35, sway * 0.2, 0.77 + by, lean * 0.95, 0.195);
      this._pt(HIPS, sway, 0.46 + by, 0, 0.225);
      for (const side of [-1, 1]) {
        const L = side < 0, a = side * c1, u = 0.5 + 0.5 * a;
        // --- arm: idle -> loose swagger swing -> pumping run
        let hx = side * 0.47, hy = 0.47 + by + Math.sin(t * 2.1 + side) * 0.006, hz = 0.02;
        if (L) { hx = lerp(hx, -0.3, pose); hy = lerp(hy, 0.57 + by, pose); hz = lerp(hz, 0.07, pose); } // hand on hip
        const wx = side * 0.5, wy = 0.44 + 0.06 * u + by, wz = lean + a * 0.26;
        const rx = side * (0.42 - 0.06 * u), ry = 0.5 + 0.25 * u * u + by, rz = lean - 0.3 + 0.66 * u;
        hx = lerp(hx, lerp(wx, rx, kRun), kMove); hy = lerp(hy, lerp(wy, ry, kRun), kMove); hz = lerp(hz, lerp(wz, rz, kRun), kMove);
        hx = lerp(hx, side * (0.5 + 0.12 * down), air); hy = lerp(hy, 0.62 + 0.4 * down + (L ? 0.2 : 0.02) * up, air); hz = lerp(hz, (L ? 0.22 : -0.16) * up, air);
        if (!L && wave > 0) { hx = lerp(hx, 0.62 + Math.sin(t * 7) * 0.1, wave); hy = lerp(hy, 1.08, wave); hz = lerp(hz, 0.1, wave); }
        if (cheer > 0) { hx = lerp(hx, side * (0.66 + 0.05 * Math.sin(t * 9 + side)), cheer); hy = lerp(hy, 1.36 + 0.06 * Math.sin(t * 9 + side * 1.3), cheer); hz = lerp(hz, 0.05, cheer); } // both arms thrown up
        if (jug > 0) { hx = lerp(hx, side * 0.3, jug); hy = lerp(hy, 0.64 + 0.07 * Math.sin(t * 7.85 + (L ? 0 : Math.PI)), jug); hz = lerp(hz, 0.4, jug); }
        if (mag > 0) { hx = lerp(hx, side * 0.36, mag); hy = lerp(hy, 0.88 + 0.015 * Math.sin(t * 34 + side), mag); hz = lerp(hz, 0.46, mag); }   // both palms out, pulling
        if (thr > 0 && !L) { hx = lerp(hx, 0.16, thr); hy = lerp(hy, 0.98, thr); hz = lerp(hz, 0.7, thr); }                                        // the fling
        if (hang > 0 && !L) { hx = lerp(hx, 0.05, hang); hy = lerp(hy, 1.72, hang); hz = lerp(hz, 0.0, hang); }                                    // dangling from a coil by one fist
        if (atk > 0) { hx = lerp(hx, side * 1.15, atk); hy = lerp(hy, 0.74 + side * 0.07, atk); hz = lerp(hz, 0, atk); }                           // spin strike: the arms whip out long
        this._set(L ? ARML : ARMR, side * 0.23 + sway * 0.3, 0.8 + by + side * dip, lean * 0.85 + side * tw, hx * 0.93, hy + 0.06, hz, 0.072);
        this._pt(L ? HANDL : HANDR, hx, hy, hz, 0.1 + 0.055 * atk);
        // --- leg: planted and pushing back, then lifted and reaching forward
        const phi = ph + (L ? 0 : Math.PI), cp = Math.cos(phi), lift = Math.max(0, -Math.sin(phi));
        const stride = 0.17 * kMove + 0.2 * run;
        let fz = (stride * cp - 0.02 * run) * g, fy = 0.1 + lift * (0.09 + 0.15 * run) * (1 - 0.45 * cp) * kMove * g;
        let fx = side * 0.15 + sway * 0.25;
        if (L && pose > 0) { fz += 0.1 * pose; fy += Math.pow(Math.max(0, Math.sin(t * 8.8)), 3) * 0.05 * pose; } // tapping a foot to the beat
        fy += air * (0.1 + (L ? 0.03 : 0.13) * up + 0.02 * down); fz += air * ((L ? -0.14 : 0.2) * up - 0.03); fx += side * 0.04 * down;
        const heel = lift * (0.04 + 0.07 * run) * Math.max(0, -cp) * kMove * g + 0.05 * down, toe = lift * 0.05 * Math.max(0, cp) * kMove * g;
        this._set(L ? LEGL : LEGR, side * 0.13 + sway, 0.36 + by, -side * tw * 0.5, fx, fy + 0.06 + heel * 0.5, fz, 0.1);
        this._set(L ? FOOTL : FOOTR, fx, fy + heel, fz - 0.015, fx * 1.03, fy + toe, fz + 0.1, 0.1);
      }
      for (let i = 0; i < 3; i++) {
        let x = sway * 0.5, y = 0.5 + by + i * 0.08, z = 0, r = 0.1;
        if (jug > 0.02) { const ta = (t * 1.25 + i / 3) * TAU; x = lerp(x, 0.3 * Math.sin(ta), jug); y = lerp(y, 0.88 + 0.21 * Math.sin(2 * ta), jug); z = lerp(z, 0.56, jug); r = lerp(r, 0.085, jug); }
        this._pt(D0 + i, x, y, z, r);
      }
      this._pt(DISC, sway, 0.4 + by, 0, 0.06); discH = 0.05; eyeLift = 0.12 * jug + 0.1 * cheer;
    } else if (s.form === FORM.PUDDLE) {
      const mv = s.run;
      this._pt(HEAD, 0, 0.07, 0.14, 0.25);
      const ids = [TORSO, HIPS, ARML, ARMR, HANDL, HANDR, LEGL, LEGR, FOOTL, FOOTR];
      for (let i = 0; i < ids.length; i++) {
        const an = i * 0.628 + t * 0.5 + Math.sin(t * 0.9 + i) * 0.3;
        const rad = 0.2 + 0.26 * ((i * 7) % 5) / 4;
        this._pt(ids[i], Math.cos(an) * rad, 0.03, Math.sin(an) * rad - mv * 0.18, 0.065 + 0.02 * Math.sin(t * 2 + i * 2));
      }
      for (let i = 0; i < 3; i++) {
        const an = t * 1.2 + i * 2.094;
        this._pt(D0 + i, Math.cos(an) * 0.52, 0.03, Math.sin(an) * 0.52 - mv * 0.3, 0.06);
      }
      this._pt(DISC, 0, 0.035, -mv * 0.08, 0.68 + mv * 0.06); discH = 0.05; eyeLift = 0.5;
    } else if (s.form === FORM.SPRING) {
      const hs = 1 - 0.5 * s.charge + Math.max(-0.25, Math.min(0.4, s.vy * 0.022)) * (s.air > 0.5 ? 1 : 0);
      const sway = Math.sin(t * 3) * 0.01;
      const P = [[-0.19, 0.2, 0.07], [0.19, 0.38, -0.07], [-0.19, 0.56, 0.07], [0.19, 0.74, -0.07], [0, 0.9, 0], [0, 1.02, 0]];
      for (const p of P) p[1] *= hs;
      const seg = (i, p, q, r) => this._set(i, p[0], p[1], p[2], q[0], q[1], q[2], r);
      seg(TORSO, P[0], P[1], 0.078); seg(ARML, P[1], P[2], 0.078); seg(ARMR, P[2], P[3], 0.078); seg(LEGL, P[3], P[4], 0.078); seg(LEGR, P[4], P[5], 0.085);
      this._pt(HANDL, ...P[1], 0.095); this._pt(HANDR, ...P[2], 0.095); this._pt(FOOTL, ...P[3], 0.095); this._pt(FOOTR, ...P[0], 0.095);
      this._set(HIPS, -0.13, 0.11, 0, 0.13, 0.11, 0, 0.12);
      this._pt(HEAD, sway, 1.3 * hs + 0.02, 0, 0.34);
      for (let i = 0; i < 3; i++) this._pt(D0 + i, 0, 0.15, 0, 0.09);
      this._pt(DISC, 0, 0.05, 0, 0.36); discH = 0.05;
    } else if (s.form === FORM.BALL) {
      const cy = 0.46;
      this._pt(HEAD, 0, cy, 0, 0.46);
      for (const i of [TORSO, HIPS]) this._pt(i, 0, cy, 0, 0.26);
      for (const i of [ARML, ARMR, HANDL, HANDR, LEGL, LEGR, FOOTL, FOOTR]) this._pt(i, 0, cy, 0, 0.16);
      const c = Math.cos(s.roll), sn = Math.sin(s.roll);
      const dirs = [[0.75, 0.66, 0], [-0.6, -0.3, 0.74], [-0.2, -0.55, -0.81]];
      for (let i = 0; i < 3; i++) {
        const d = dirs[i]; const y = d[1] * c - d[2] * sn, z = d[1] * sn + d[2] * c;
        this._pt(D0 + i, d[0] * 0.35, cy + y * 0.35, z * 0.35, 0.145);
      }
      this._pt(DISC, 0, cy, 0, 0.1); discH = 0.08;
    } else { // INFLATE: one big pressurised sphere, stubby limbs poking out, face on the front
      const bz = s.boost || 0;
      const bob = Math.sin(t * 2.2) * 0.035, puff = 1 + 0.018 * Math.sin(t * 4.3) + 0.05 * bz;
      const R = 0.78 * puff, cy = 1.12 + bob;
      this._pt(HEAD, 0, cy, 0, R);
      this._pt(TORSO, 0, cy, 0, 0.5); this._pt(HIPS, 0, cy - 0.1, 0, 0.5);
      for (const side of [-1, 1]) {
        const L = side < 0, fl = Math.sin(t * 4.2 + side * 0.9) * 0.055 - bz * 0.12;
        this._set(L ? ARML : ARMR, side * R * 0.84, cy + 0.1, 0.06, side * (R + 0.22), cy + 0.17 + fl, 0.08 - bz * 0.2, 0.088);
        this._pt(L ? HANDL : HANDR, side * (R + 0.31), cy + 0.2 + fl * 1.3, 0.09 - bz * 0.26, 0.12);
        const kick = Math.sin(t * 3.1 + (L ? 0 : Math.PI)) * 0.07;
        this._set(L ? LEGL : LEGR, side * 0.3, cy - R * 0.84, 0.02, side * 0.34, cy - R - 0.1, 0.03 + kick, 0.1);
        this._set(L ? FOOTL : FOOTR, side * 0.34, cy - R - 0.2, 0.0 + kick, side * 0.355, cy - R - 0.21, 0.13 + kick, 0.115);
      }
      for (let i = 0; i < 3; i++) this._pt(D0 + i, 0, cy, 0, 0.3);
      this._pt(DISC, 0, cy, 0, 0.1); discH = 0.08; eyeLift = 0.06;
    }
    this._discHT = discH; this._eyeLiftT = eyeLift;
  }

  update(dt, s, camera) {
    this.meltT = Math.max(0, this.meltT - dt);
    this.soft = Math.max(0, this.soft - dt);
    this.loose = Math.max(0, this.loose - dt * 2.4);
    this._targets(s);
    // In the solid form the rig is crisp, so the run reads as a run; it only goes jelly-loose
    // for a moment after a burst, a landing or a change of shape.
    const solid = s.form === FORM.SOLID && !s.pour && this.meltT <= 0;
    const Lz = solid ? Math.min(1, this.loose) : 1;
    const kMul = lerp(2.3, 1, Lz), zeta = lerp(0.86, 0.44, Lz), jug = (s.juggle || 0) > 0.3;
    if (s.acc && s.form !== FORM.BALL && !s.pour) {
      const lag = [0.006, 0.003, 0.002, 0.004, 0.004, 0.008, 0.008, 0.002, 0.002, 0.001, 0.001, 0.01, 0.01, 0.01, 0];
      const lk = (s.form === FORM.PUDDLE ? 0.5 : 1) * lerp(0.45, 1, Lz);
      for (let i = 0; i < N; i++) {
        const j = i * 3, l = lag[i] * lk;
        this.ta[j] -= s.acc.x * l; this.ta[j + 2] -= s.acc.z * l;
        this.tb[j] -= s.acc.x * l; this.tb[j + 2] -= s.acc.z * l;
      }
    }
    if (this._first) { this.a.set(this.ta); this.b.set(this.tb); this.r.set(this.tr); this._first = false; }
    const steps = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / steps;
    const soft = this.soft > 0 ? 0.3 : 1;
    for (let st = 0; st < steps; st++) {
      for (let i = 0; i < N; i++) {
        const drop = i >= D0 && i <= D2;
        const k = this.k[i] * soft * (drop ? (jug ? 7 : lerp(3, 1, Lz)) : kMul), c = 2 * (drop ? (jug ? 0.7 : lerp(0.6, 0.28, Lz)) : zeta) * Math.sqrt(k);
        for (let d = 0; d < 3; d++) {
          const j = i * 3 + d;
          this.va[j] += ((this.ta[j] - this.a[j]) * k - this.va[j] * c) * h; this.a[j] += this.va[j] * h;
          this.vb[j] += ((this.tb[j] - this.b[j]) * k - this.vb[j] * c) * h; this.b[j] += this.vb[j] * h;
        }
        this.vr[i] += ((this.tr[i] - this.r[i]) * k - this.vr[i] * c) * h; this.r[i] += this.vr[i] * h;
        if (this.r[i] < 0.01) this.r[i] = 0.01;
      }
      const target = 1 + Math.max(-0.14, Math.min(0.2, (s.form === FORM.SOLID || s.form === FORM.BALL ? s.vy : 0) * 0.014 * s.air));
      this.squashV += ((target - this.squashY) * 260 - this.squashV * 17) * h; this.squashY += this.squashV * h;
    }
    if (s.pour) { // the streams are pinned to the grate, not sprung
      for (const i of RIGID) { for (let d = 0; d < 3; d++) { const j = i * 3 + d; this.a[j] = this.ta[j]; this.b[j] = this.tb[j]; this.va[j] = this.vb[j] = 0; } this.r[i] = this.tr[i]; this.vr[i] = 0; }
      this.squashY = 1; this.squashV = 0;
    }
    this.squashY = Math.max(0.55, Math.min(1.5, this.squashY));
    const sx = 1 / Math.sqrt(this.squashY);
    this.squash.set(sx, this.squashY, sx);

    const inflate = s.form === FORM.INFLATE;
    const e = 1 - Math.exp(-dt * 10);
    this.infl = lerp(this.infl, inflate ? 1 : 0, 1 - Math.exp(-dt * (inflate ? 7 : 12)));
    this.boost = lerp(this.boost, s.boost || 0, 1 - Math.exp(-dt * 14));
    this.discH = lerp(this.discH, this._discHT, e);
    this.eyeLift = lerp(this.eyeLift, this._eyeLiftT, e);
    this.headTilt = lerp(this.headTilt, this._tiltT, 1 - Math.exp(-dt * 9)); this.headYaw = lerp(this.headYaw, this._yawT, 1 - Math.exp(-dt * 9));
    this.wobble = Math.max(s.form === FORM.PUDDLE || s.pour ? 0.35 : 0, this.wobble - dt * 1.6);
    const kT = s.pour ? 0.1 : this.meltT > 0 ? 0.34 : s.form === FORM.SOLID ? 0.085 : inflate ? 0.1 : s.form === FORM.PUDDLE ? 0.16 : 0.11;
    this.kSmooth = lerp(this.kSmooth, kT, 1 - Math.exp(-dt * 5));
    this.eyeMix = lerp(this.eyeMix, s.form === FORM.SOLID && this.heat < 0.3 ? 0 : 1, 1 - Math.exp(-dt * 6));
    this.flash = Math.max(0, this.flash - dt * 3);
    this.heat = Math.max(0, this.heat - dt * 2.2);
    this.blinkT -= dt;
    if (this.blinkT < 0) this.blinkT = 2.5 + Math.random() * 3;
    this.blink = this.blinkT < 0.14 ? Math.sin((this.blinkT / 0.14) * Math.PI) : 0;

    const U = this.uniforms, sy = this.squashY;
    let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
    const grow = (x, y, z, r) => { x *= sx; y *= sy; z *= sx; if (x - r < mnx) mnx = x - r; if (x + r > mxx) mxx = x + r; if (y - r < mny) mny = y - r; if (y + r > mxy) mxy = y + r; if (z - r < mnz) mnz = z - r; if (z + r > mxz) mxz = z + r; };
    for (let i = 0; i < NP; i++) {
      const j = i * 3;
      U.uA.value[i].set(this.a[j], this.a[j + 1], this.a[j + 2], this.r[i]);
      U.uB.value[i].set(this.b[j], this.b[j + 1], this.b[j + 2]);
      grow(this.a[j], this.a[j + 1], this.a[j + 2], this.r[i]); grow(this.b[j], this.b[j + 1], this.b[j + 2], this.r[i]);
    }
    const dj = DISC * 3, dR = Math.max(this.r[DISC], this.discH + 0.005);
    U.uDisc.value.set(this.a[dj], this.a[dj + 1], this.a[dj + 2], dR);
    grow(this.a[dj], this.a[dj + 1], this.a[dj + 2], dR * 1.15);
    if (this.disc2.w > 0.02) grow(this.disc2.x, this.disc2.y, this.disc2.z, this.disc2.w * 1.15);
    const bx = (mnx + mxx) / 2, by = (mny + mxy) / 2, bz = (mnz + mxz) / 2;
    const bR = 0.5 * Math.hypot(mxx - mnx, mxy - mny, mxz - mnz) + this.kSmooth * 0.5 + 0.06;
    U.uBound.value.set(bx, by, bz, bR);
    const bm = this.kSmooth * 0.5 + 0.06 + (this.boxPad || 0); U.uBox0.value.set(mnx - bm, mny - bm, mnz - bm); U.uBox1.value.set(mxx + bm, mxy + bm, mxz + bm);
    this.mesh.position.set(bx, by, bz); this.mesh.scale.setScalar(bR);
    U.uDiscH.value = this.discH; U.uDisc2H.value = this.disc2H;
    U.uK.value = this.kSmooth; U.uWobble.value = this.wobble; U.uTime.value = s.t;
    U.uBlink.value = Math.max(this.blink, 0.16 * this.infl + 0.5 * this.boost * this.infl); U.uEyeLift.value = this.eyeLift; U.uFlash.value = this.flash; U.uHeat.value = this.heat; U.uWhite.value = this.white;
    U.uInfl.value = this.infl; U.uEyeSp.value = lerp(1, 0.6, this.infl); U.uEyeSc.value = lerp(1, 0.62, this.infl); U.uParty.value = this.party;
    const sk = SKINS[this.skin];
    if (this.party > 0.5) { const hh = s.t * 0.7; U.uEyeCol.value.set(0.6 + 0.5 * Math.cos(TAU * hh), 0.6 + 0.5 * Math.cos(TAU * (hh + 0.33)), 0.6 + 0.5 * Math.cos(TAU * (hh + 0.67))); }
    else U.uEyeCol.value.set(lerp(sk.eyeA[0], sk.eyeB[0], this.eyeMix), lerp(sk.eyeA[1], sk.eyeB[1], this.eyeMix), lerp(sk.eyeA[2], sk.eyeB[2], this.eyeMix));
    const target = s.form === FORM.BALL ? s.roll : Math.round(this.faceRoll / 6.2832) * 6.2832;
    this.faceRoll = s.form === FORM.BALL ? target : lerp(this.faceRoll, target, 1 - Math.exp(-dt * 12));
    U.uFace.value.setFromMatrix4(this._m4.makeRotationFromEuler(this._eul.set(-this.faceRoll, -this.headYaw, -this.headTilt, 'XYZ')));

    // Forge pack: small on the back of the torso, big on top of the balloon
    const tj = TORSO * 3, hj = HEAD * 3, f = this.infl;
    const showPack = s.hasPack !== false && !s.pour && this.meltT <= 0 && !(s.slam > 0.5) && (s.form === FORM.SOLID || inflate);
    this.packS = lerp(this.packS, showPack ? 1 : 0, 1 - Math.exp(-dt * (showPack ? 9 : 22)));
    this.pack.visible = this.packS > 0.03;
    const sxp = (this.a[tj] + this.b[tj]) * 0.5 * sx, syp = ((this.a[tj + 1] + this.b[tj + 1]) * 0.5 + 0.03) * sy, szp = ((this.a[tj + 2] + this.b[tj + 2]) * 0.5 - this.r[TORSO] - 0.035) * sx;
    const hr = this.r[HEAD], ang = 0.74;
    const ix = this.a[hj] * sx, iy = (this.a[hj + 1] + hr * Math.sin(ang) * 0.97) * sy, iz = (this.a[hj + 2] - hr * Math.cos(ang) * 0.97) * sx;
    this.pack.position.set(lerp(sxp, ix, f), lerp(syp, iy, f), lerp(szp, iz, f));
    this.pack.rotation.set(lerp(0.08, ang, f), 0, 0);
    this.pack.scale.setScalar(Math.max(0.001, this.packS * lerp(1, 2.5, f)));
    this.thrust = lerp(this.thrust, inflate ? 1 + 0.9 * this.boost : s.air > 0.5 && s.vy > 1 ? 0.55 : 0, 1 - Math.exp(-dt * 12));
    for (let i = 0; i < this.flames.length; i++) { const fl = this.flames[i]; fl.visible = this.thrust > 0.05; const fl0 = inflate ? 0.3 + 1.1 * this.boost : this.thrust; fl.scale.set(0.8 + 0.3 * Math.random(), Math.max(0.01, fl0 * (0.75 + Math.random() * 0.55)), 0.8 + 0.3 * Math.random()); }
    const glow = 0.4 + 1.5 * Math.min(1.5, this.thrust) * (0.85 + 0.15 * Math.sin(s.t * 31));
    this.portMat.color.setRGB(1.3 * glow, 0.5 * glow, 0.08 * glow);
    this.needle.rotation.z = 2.2 - (s.mass || 0) / 100 * 4.4 + (inflate ? Math.sin(s.t * 40) * 0.05 : 0);

    // Mag-Gyro harness: rides the torso; the ring precesses lazily and whirls when the magnet is on
    const showHar = !!s.hasHarness && s.form === FORM.SOLID && !s.pour && this.meltT <= 0 && !(s.slam > 0.5);
    this.harS = lerp(this.harS, showHar ? 1 : 0, 1 - Math.exp(-dt * (showHar ? 9 : 24)));
    const hv = this.harS > 0.03, mg = s.mag || 0;
    this.harness.visible = hv; for (const w of this.wrists) w.visible = hv;
    if (hv) {
      const tx = (this.a[tj] + this.b[tj]) * 0.5 * sx, ty = ((this.a[tj + 1] + this.b[tj + 1]) * 0.5 + 0.02) * sy, tz = (this.a[tj + 2] + this.b[tj + 2]) * 0.5 * sx;
      this.harness.position.set(tx, ty, tz);
      this.harness.rotation.set(Math.atan2(this.b[tj + 2] - this.a[tj + 2], Math.max(0.05, this.b[tj + 1] - this.a[tj + 1])), 0, 0);
      this.harness.scale.setScalar(Math.max(0.001, this.harS));
      this.ringA += dt * (0.9 + 9 * mg + 5 * (s.attack || 0)); this.ringSpin.rotation.y = this.ringA;
      this.ringTilt.rotation.set(0.3 + 0.07 * Math.sin(s.t * 1.3) + 0.1 * mg * Math.sin(s.t * 9), 0, 0.3 + 0.07 * Math.cos(s.t * 1.1));
      const gl = 0.75 + 0.25 * Math.sin(s.t * 5) + 1.2 * mg; this.coreMat.color.setRGB(0.35 * gl, 1.2 * gl, 2.3 * gl);
      for (let i = 0; i < 2; i++) {
        const aj = (i ? ARMR : ARML) * 3, w = this.wrists[i], k = 0.8;
        const ax = this.a[aj], ay = this.a[aj + 1], az = this.a[aj + 2], bx2 = this.b[aj], by2 = this.b[aj + 1], bz2 = this.b[aj + 2];
        w.position.set((ax + (bx2 - ax) * k) * sx, (ay + (by2 - ay) * k) * sy, (az + (bz2 - az) * k) * sx);
        this._wq.set(bx2 - ax, by2 - ay, bz2 - az); if (this._wq.lengthSq() > 1e-6) w.quaternion.setFromUnitVectors(this._wy, this._wq.normalize());
        w.scale.setScalar(Math.max(0.001, this.harS * this.r[aj / 3] / 0.072));
      }
    }

    this.group.updateMatrixWorld(true);
    U.uModel.value.copy(this.group.matrixWorld);
    U.uInv.value.copy(this.group.matrixWorld).invert();
    U.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

    for (let i = 0; i < N; i++) {
      const j = i * 3, m = this.proxies[i];
      m.position.set((this.a[j] + this.b[j]) * 0.5 * sx, (this.a[j + 1] + this.b[j + 1]) * 0.5 * sy, (this.a[j + 2] + this.b[j + 2]) * 0.5 * sx);
      if (i === DISC) m.scale.set(this.r[i], this.discH, this.r[i]);
      else {
        const len = Math.hypot(this.a[j] - this.b[j], this.a[j + 1] - this.b[j + 1], this.a[j + 2] - this.b[j + 2]);
        m.scale.setScalar(Math.min(0.85, this.r[i] + len * 0.35));
      }
    }
  }
}
