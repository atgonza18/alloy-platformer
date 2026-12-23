// Thimble Bay: how the Thimblefolk and all their small things are made. folk.js moves them.
//   crowdMesh(paint, max, q) one draw for a whole crowd of tin people (q 2 close by, 0 far away): {mesh, begin(), add(M16, look, pose), end()}; look = dress(i) (painted once, packed), pose = Float32Array(16)
//   thingMesh(paint, geometry, max) one draw for many small things of the same kind (cars, umbrellas, cats...): {mesh, begin(), add(x, y, z, yaw, scale, o), end()}
//   Kit: collects pieces, each with colour, material and bone, and bakes them into one geometry.
import { InstancedMesh, BufferGeometry, BufferAttribute, InstancedBufferAttribute, LatheGeometry, SphereGeometry, CylinderGeometry, BoxGeometry, TorusGeometry, CapsuleGeometry, TubeGeometry, PlaneGeometry, CatmullRomCurve3, Vector2, Vector3, Matrix4, Quaternion, Euler, DynamicDrawUsage, DoubleSide, FrontSide } from '../lib.js';
import * as PAINT from './paint.js';
const { sin, cos, floor, max, min, PI, round } = Math, TAU = PI * 2;
// what a piece is made of: [kind, metal, rough, glow]. kinds: 0 enamel, 1 metal, 2 cloth, 3 light, 4 the face, 5 the painted coat, 6 the thimble, 7 plain, 8 rubber, 9 lit window, 10 paper with a light in it
export const MAT = { enamel: [0, 0, 0.2, 0], metal: [1, 1, 0.28, 0], cloth: [2, 0, 0.9, 0], face: [4, 0, 0.22, 0], coat: [5, 0, 0.2, 0], hat: [6, 0.75, 0.26, 0], plain: [7, 0, 0.8, 0], rubber: [8, 0, 0.35, 0], window: [9, 0, 0.1, 1.5], paper: [10, 0, 0.8, 1.5] }, lamp = g => [3, 0, 0.3, g];
export const slot = (i, m = 1) => [-1 - i, m, 0]; // colour i of the wearer, m darker or lighter
const MA = new Matrix4(), QA = new Quaternion(), EA = new Euler(), VA = new Vector3(), VB = new Vector3();
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(MA.compose(VA.set(x, y, z), QA.setFromEuler(EA.set(rx, ry, rz)), typeof s === 'number' ? VB.set(s, s, s) : VB.set(...s)));
let DQ = 1; export const detail = q => { DQ = q; }; export const few = (n, least = 3) => max(least, round(n * DQ)); // how finely everything after this is turned
export const turn = (p, n = 12) => new LatheGeometry(p.map(q => new Vector2(max(0, q[0]), q[1])), few(n, 4)), ball = (r, n = 10, m = max(4, round(n * 0.65))) => typeof r === 'number' ? new SphereGeometry(r, few(n, 4), few(m, 3)) : at(new SphereGeometry(1, few(n, 4), few(m, 3)), 0, 0, 0, 0, 0, 0, r), rod = (a, b, r, R = r, n = 6) => { const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new CylinderGeometry(R, r, L, few(n), 1, r < 0.06); g.applyMatrix4(MA.compose(VA.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), QA.setFromUnitVectors(VB.set(0, 1, 0), d.normalize()), new Vector3(1, 1, 1))); return g; }, box = (w, h, d) => new BoxGeometry(w, h, d), hoop = (r, w, n = 14, m = 5, arc = TAU) => new TorusGeometry(r, w, few(m), few(n, 5), arc), tube = (pts, r, n = 10, m = 5) => new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), few(n), r, few(m)), pill = (r, l, n = 6) => new CapsuleGeometry(r, l, 3, few(n)), sheet = (w, h, a = 1, b = 1) => new PlaneGeometry(w, h, a, b);
export class Kit {
  constructor() { this.p = []; }
  add(g, c, m = MAT.enamel, bone = 0, top = 0) { this.p.push([g, c, m, bone, top]); return this; }
  bake() {
    let nv = 0, ni = 0; for (const [g] of this.p) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), F = new Float32Array(nv * 4), B = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0;
    for (const [g, c, m, bone, top] of this.p) { const n = g.attributes.position.count; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); for (let i = 0; i < n; i++) { C.set(c, (v + i) * 3); F.set(m, (v + i) * 4); B[v + i] = bone + top / 32; } if (g.index) for (const i of g.index.array) I[q++] = i + v; else for (let i = 0; i < n; i++) I[q++] = i + v; v += n; g.dispose(); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('color', new BufferAttribute(C, 3)); g.setAttribute('fin', new BufferAttribute(F, 4)); g.setAttribute('bone', new BufferAttribute(B, 1)); g.setIndex(new BufferAttribute(I, 1)); this.p = []; return g;
  }
}
export const pack = c => floor(min(0.999, max(0, c[0])) * 128) * 16384 + floor(min(0.999, max(0, c[1])) * 128) * 128 + floor(min(0.999, max(0, c[2])) * 128); // squares: dark colours keep their steps
export const rgb = (r, g, b) => pack([r ** 0.5, g ** 0.5, b ** 0.5]);
const UNPACK = 'vec3 unp(float f){ vec3 c = vec3(floor(f / 16384.), floor(mod(f, 16384.) / 128.), mod(f, 128.)) / 127.; return c * c; } mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }';

// ---------------------------------------------------------------- One tin person, 0.75 m with the thimble on, looking along +z.
// bones: 0 body, 1 head, 2 left arm (-x), 3 right arm, 4 thimble, 5 6 legs, 7 key in the back; top: what sits on the thimble
export const TOPS = ['', 'puff', 'visor', 'pompom', 'flower', 'feather', 'bow', 'propeller', 'spool', 'coin', 'pin'];
function person(q) {
  detail(1); const K = new Kit(), n = [6, 10, 14][q], gold = [0.90, 0.54, 0.17], dark = [0.035, 0.028, 0.040], C1 = slot(0), C2 = slot(1), HT = slot(2), FC = slot(3);
  K.add(turn(q ? [[0, 0.095], [0.10, 0.092], [0.170, 0.125], [0.168, 0.185], [0.148, 0.25], [0.118, 0.31], [0.080, 0.355]].slice(1) : [[0.05, 0.09], [0.170, 0.12], [0.150, 0.25], [0.07, 0.36]], n), C1, MAT.coat);
  if (q) { K.add(at(hoop(0.171, 0.012, n, 3), 0, 0.118, 0, PI / 2), gold, MAT.metal); K.add(at(hoop(0.098, 0.022, q === 2 ? 11 : 7, 4), 0, 0.345, 0, PI / 2), C2, MAT.cloth); }
  K.add(at(ball([0.168, 0.146, 0.156], [7, 12, 18][q], [4, 8, 11][q]), 0, 0.472, 0), FC, MAT.face, 1); if (q) K.add(at(ball(0.022, 5, 3), 0, 0.452, 0.158), slot(3, 0.86), MAT.enamel, 1);
  for (const s of [-1, 1]) { const A = s < 0 ? 2 : 3, L = s < 0 ? 5 : 6;
    if (q) { K.add(tube([[s * 0.108, 0.318, 0], [s * 0.168, 0.275, 0.006], [s * 0.192, 0.205, 0.012]], 0.027, q === 2 ? 5 : 3, q === 2 ? 5 : 4), slot(0, 0.9), MAT.enamel, A); K.add(at(hoop(0.029, 0.010, 6, 3), s * 0.192, 0.205, 0.012, PI / 2), C2, MAT.enamel, A); K.add(at(ball([0.036, 0.040, 0.036], 6, 4), s * 0.196, 0.168, 0.014), FC, MAT.enamel, A); if (q === 2) K.add(at(ball(0.017, 4, 3), s * 0.176, 0.178, 0.038), FC, MAT.enamel, A); }
    else K.add(rod([s * 0.112, 0.318, 0], [s * 0.197, 0.165, 0.012], 0.024, 0.036, 3), slot(0, 0.9), MAT.enamel, A);
    if (q) K.add(rod([s * 0.068, 0.12, 0], [s * 0.070, 0.045, 0], 0.030, 0.026, 5), dark, MAT.metal, L); K.add(at(ball([0.056, 0.040, 0.078], [4, 7, 9][q], [3, 4, 5][q]), s * 0.072, 0.034, 0.020), slot(1, 0.55), MAT.enamel, L); if (q === 2) { K.add(at(turn([[0.054, 0], [0.056, 0.014]], 9), s * 0.072, -0.004, 0.020, 0, 0, 0, [1.05, 1, 1.42]), dark, MAT.rubber, L); K.add(at(box(0.050, 0.006, 0.008), s * 0.072, 0.067, 0.048, 0.5), [0.9, 0.85, 0.75], MAT.cloth, L); } }
  // the thimble: rim, dimpled wall, domed top
  K.add(turn(q ? [[0.120, 0.562], [0.146, 0.566], [0.140, 0.582], [0.126, 0.586], [0.106, 0.700], [0.090, 0.728], [0.055, 0.744], [0, 0.750]] : [[0.142, 0.560], [0.128, 0.585], [0.100, 0.715], [0, 0.750]], n), HT, MAT.hat, 4);
  if (q) { K.add(at(hoop(0.126, 0.008, n, 3), 0, 0.600, 0, PI / 2), C2, MAT.enamel, 4); // key in the back
    K.add(rod([0, 0.25, -0.13], [0, 0.25, -0.215], 0.014, 0.014, 4), gold, MAT.metal, 7); for (const s of [-1, 1]) K.add(at(hoop(0.030, 0.011, q === 2 ? 8 : 6, 3), s * 0.034, 0.25, -0.222), gold, MAT.metal, 7);
    const T = (k, g, c, m) => K.add(g, c, m, 4, k), W = [0.88, 0.85, 0.80]; for (const [x, z, r] of [[0.02, 0.01, 0.088], [0.055, -0.05, 0.062], [-0.06, 0.02, 0.066]]) T(1, at(ball([r, r * 0.8, r], 6, 4), x, 0.768, z), W, MAT.cloth);
    T(2, at(turn([[0.146, 0], [0.178, -0.006], [0.215, -0.022], [0.150, 0.012]], 8), 0, 0.574, 0.02, 0.16), dark, MAT.rubber); T(2, at(ball([0.022, 0.026, 0.01], 5, 3), 0, 0.65, 0.119, -0.15), gold, MAT.metal);
    T(3, at(ball(0.036, 6, 4), 0, 0.775, 0), [0.80, 0.05, 0.05], MAT.cloth); T(3, at(sheet(0.05, 0.13), 0.02, 0.50, -0.150, 0.25, PI, 0.12), [0.05, 0.08, 0.35], MAT.cloth);
    for (let i = 0; i < 5; i++) T(4, at(ball([0.026, 0.013, 0.036], 4, 2), 0.075 + cos(i * TAU / 5) * 0.036, 0.725 + sin(i * TAU / 5) * 0.030, 0.09, 1.1, 0, i * TAU / 5), [0.95, 0.35, 0.50], MAT.cloth); T(4, at(ball(0.020, 5, 3), 0.075, 0.728, 0.105), [1, 0.62, 0.08], MAT.enamel);
    T(5, at(turn([[0, 0], [0.030, 0.05], [0.036, 0.12], [0.016, 0.20], [0, 0.23]], 5), 0.115, 0.62, -0.02, -0.35, 0, -0.35, [1, 1, 0.3]), [0.10, 0.62, 0.55], MAT.cloth);
    for (const s of [-1, 1]) T(6, at(ball([0.052, 0.036, 0.022], 5, 3), s * 0.050, 0.772, 0.0, 0, 0, s * 0.45), [0.90, 0.12, 0.22], MAT.cloth); T(6, at(ball(0.022, 4, 3), 0, 0.762, 0.012), [0.90, 0.12, 0.22], MAT.cloth);
    T(7, rod([0, 0.745, 0], [0, 0.80, 0], 0.007, 0.007, 4), gold, MAT.metal); for (const s of [-1, 1]) K.add(at(ball([0.075, 0.006, 0.022], 5, 2), s * 0.072, 0.805, 0, s * 0.3), s < 0 ? [0.95, 0.12, 0.08] : [0.95, 0.70, 0.08], MAT.enamel, 8, 7);
    T(8, at(turn([[0.075, 0], [0.044, 0.020], [0.044, 0.087], [0.075, 0.107], [0, 0.107]], 8), 0, 0.748, 0), [0.62, 0.34, 0.14], MAT.enamel); T(8, at(turn([[0.052, 0], [0.060, 0.03], [0.052, 0.06]], 8), 0, 0.771, 0), [0.92, 0.10, 0.28], MAT.cloth);
    T(9, at(turn([[0, -0.012], [0.082, -0.012], [0.088, 0], [0.082, 0.012], [0, 0.012]], 10), 0, 0.826, 0, PI / 2), [1.0, 0.45, 0.20], MAT.metal); T(10, rod([0, 0.74, 0], [0, 0.85, 0], 0.010, 0.010, 5), [0.6, 0.62, 0.68], MAT.metal); T(10, at(ball(0.040, 6, 4), 0, 0.87, 0), [0.95, 0.14, 0.10], MAT.enamel); }
  detail(1); return K.bake();
}
const RIDE = `attribute float bone; attribute vec4 fin, iA, iB, iC, iF, iD, iE; varying vec4 vFin, vFace, vPat; varying vec3 vC1, vC2; ${UNPACK}
vec3 lift9(vec3 p, vec3 d, float s){ return p + d * s; }
void ride(inout vec3 p, inout vec3 n){ float bt = floor(bone + .001), top = floor(fract(bone + .001) * 32. + .5); if (top > .5 && abs(top - iE.y) > .5) { p = vec3(0., .5, 0.); return; }
 if (bt == 8.) { float a = uTime * 9. + iE.z * 20.; p.xz = p.xz * r2(a); n.xz = n.xz * r2(a); bt = 4.; }
 if (bt == 7.) { float a = uTime * iE.w; p.y -= .25; p.xy = p.xy * r2(a); n.xy = n.xy * r2(a); p.y += .25; }
 if (bt == 5. || bt == 6.) { float s = bt == 5. ? -1. : 1., a = -(iB.z * s * .85 + iB.w * 1.45); p.y -= .11; p.yz = p.yz * r2(a); n.yz = n.yz * r2(a); p.y += .11; }
 if (bt == 2. || bt == 3.) { float s = bt == 2. ? -1. : 1., a9 = bt == 2. ? iA.x : iA.y, a = s * a9 * 2.05, f = -(bt == 2. ? iA.z : iA.w); vec3 q = (p - vec3(s * .112, .318, 0.)) * (1. + .55 * clamp(a9, 0., 1.)); q.xy = q.xy * r2(a); n.xy = n.xy * r2(a); q.yz = q.yz * r2(f); n.yz = n.yz * r2(f); p = q + vec3(s * .112, .318, 0.); }
 if (bt == 4.) { float h = iB.y, a = h * .55 + iC.z * .3; p.y -= .60; p.yz = p.yz * r2(-a); n.yz = n.yz * r2(-a); p.xy = p.xy * r2(h * .8 * (iE.z - .5)); p.y += .60 + h; }
 if (bt == 1. || bt == 4.) { float k = bt == 4. ? 1. - smoothstep(.3, .8, iB.y) : 1.; vec3 q = p - vec3(0., .355, 0.); q.xy = q.xy * r2(iC.z * k); n.xy = n.xy * r2(iC.z * k); q.yz = q.yz * r2(iC.y * k); n.yz = n.yz * r2(iC.y * k); q.xz = q.xz * r2(iC.x); n.xz = n.xz * r2(iC.x); p = q + vec3(0., .355, 0.); }
 if (bt < 4.5 || bt > 6.5) { float w = iC.w; p.y -= .11; p.yz = p.yz * r2(w); n.yz = n.yz * r2(w); p.y += .11; }
 float sq = iB.x; p.y *= sq; p.xz *= 1. / sqrt(max(.3, sq)); n.y /= sq; }`;
// what everything of ours is made of; the coat patterns and the face are painted here so that a man far away has them as well
export const SKIN = `varying vec4 vFin, vFace, vPat; varying vec3 vC1, vC2; uniform float uDark; float an9(vec3 p){ return atan(p.x, p.z); }
float disc(vec2 p, vec2 c, vec2 r, float w){ float d = (length((p - c) / r) - 1.) * min(r.x, r.y); return smoothstep(w, -w, d); }
void stuff9(){ float k = floor(vFin.x + .5); metal = vFin.y; rough = vFin.z; vec4 g1 = texture2D(uGrain, vLP.xy * 1.1 + vLP.z * .7);
 if (k < .5) { coat = 1.; alb *= .88 + .24 * g1.a; rough += (g1.r - .5) * .1; }
 else if (k < 1.5) { alb *= .8 + .35 * g1.r; rough += (g1.r - .5) * .2; }
 else if (k < 2.5) { alb *= .72 + .5 * texture2D(uGrain, vLP.xy * 6. + vLP.z * 5.).r; nap = 1.; napC = alb * 1.4 + .02; }
 else if (k < 3.5) { glow = alb * vFin.w * vPat.w; alb *= .25; }
 else if (k < 4.5) { coat = 1.; vec2 q = vec2(vLP.x / .168, (vLP.y - .472) / .146); float w = max(fwidth(q.x) + fwidth(q.y), .012) * .75, ax = abs(q.x); alb *= .93 + .12 * g1.a;
   if (vLP.z > .0) { float s = sign(q.x); vec2 e = vec2(ax, q.y); float ck = disc(e, vec2(.66, -.24), vec2(.17, .12), .06); alb = mix(alb, vec3(.86, .16, .12), ck * .72);
     float bl = vFace.x, joy = vFace.w; vec2 r = vec2(.235, .30 * mix(1., .06, bl)), c = vec2(.36, .10 - bl * .06); float wh = disc(e, c, r, w), out_ = disc(e, c, r + .035, w); vec3 ink = vec3(.030, .016, .022);
     alb = mix(alb, ink, out_); alb = mix(alb, vec3(.90, .88, .84), wh * (1. - step(.8, bl))); vec2 pq = vec2(q.x - s * c.x, q.y - c.y) - vFace.yz * vec2(.095, .10) + vec2(s * .035, 0.); vec2 pr = vec2(.152, .195) * vec2(1., mix(1., .1, bl)); float pu = disc(pq, vec2(0.), pr, w) * wh; alb = mix(alb, ink, pu); float hl = disc(pq, vec2(.05, .075), vec2(.055, .062), w) + disc(pq, vec2(-.05, -.08), vec2(.028), w); alb = mix(alb, vec3(1.), min(1., hl) * pu * step(bl, .5)); glow += vec3(.9, .95, 1.) * min(1., hl) * pu * step(bl, .5) * .9 + vec3(.20, .19, .18) * wh * (1. - pu) * step(bl, .5);
     if (joy > .5) { float a = q.y - (.13 - 3.2 * (ax - .36) * (ax - .36)); float arc = smoothstep(.045 + w, .045 - w, abs(a)) * smoothstep(.22, .19, abs(ax - .36)); alb = mix(alb, ink, arc); }
     float m = vFace.w > 0. ? 1. : -1., op = abs(vFace.w); vec2 mq = q - vec2(0., -.36); float cur = mq.y - (m > 0. ? 3.0 * mq.x * mq.x - .10 : -2.2 * mq.x * mq.x + .02); float ln = smoothstep(.028 + w, .028 - w, abs(cur)) * smoothstep(.215, .195, ax); float sh = op > .3 ? smoothstep(-w, w, cur) * smoothstep(w, -w, mq.y - .02 - (m > 0. ? .06 : 0.)) * smoothstep(.215, .20, ax) * smoothstep(.3, .5, op) : 0.; if (m < 0.) sh = disc(mq, vec2(0., -.02), vec2(.10, .13), w) * smoothstep(.3, .5, op); alb = mix(alb, vec3(.22, .012, .020), sh); alb = mix(alb, vec3(.80, .20, .20), sh * disc(mq, vec2(0., m > 0. ? -.09 : -.13), vec2(.10, .05), w)); alb = mix(alb, ink, max(ln, 0.) * (m < 0. && op > .4 ? 0. : 1.)); } }
 else if (k < 5.5) { coat = 1.; float a = an9(vLP), y = (vLP.y - .10) / .25, pt = floor(vPat.x + .5), w = max(fwidth(y), fwidth(vLP.x) * 5.) * 1.2 + .01, t = 0.; vec3 B = vC2;
   if (pt < .5) t = smoothstep(.06 + w, .06, abs(y - .42)); else if (pt < 1.5) t = smoothstep(-w, w, sin(y * 25.) - .1); else if (pt < 2.5) { vec2 u = vec2(a * 1.75, y * 3.2); u.x += mod(floor(u.y), 2.) * .5; vec2 f = fract(u) - .5; t = smoothstep(.27 + w, .27 - w, length(f)); } else if (pt < 3.5) t = smoothstep(-w * 2., w * 2., sin(a * 9.)); else if (pt < 4.5) t = smoothstep(.10 + w, .10, abs(y - .45 - .13 * (abs(fract(a * 1.592) - .5) * 4. - 1.))) + smoothstep(.05 + w, .05, abs(y - .12)); else if (pt < 5.5) { vec2 f = step(.5, fract(vec2(a * 1.2732, y * 2.))); t = abs(f.x - f.y); } 
   else if (pt < 6.5) { t = smoothstep(.62, .58, abs(a)) * smoothstep(.86, .82, y); B = vec3(.84, .80, .72); alb = mix(alb, vC2, smoothstep(.05 + w, .05, abs(y - .84))); t *= 1. - .85 * smoothstep(.05 + w, .05, abs(y - .34)) * smoothstep(.36, .33, abs(a)); }
   else if (pt < 7.5) { t = smoothstep(.10, .085, abs(a) - (y > .55 ? (y - .55) * .9 : 0.)); vec2 bq = vec2(abs(a) - .24, fract(y * 3.4) - .5); float bt = smoothstep(.30, .22, length(bq * vec2(3.4, 1.))) * step(y, .85); alb = mix(alb, vec3(.95, .62, .16), bt); metal = bt; }
   else { t = smoothstep(-w, w, y - .74 - .10 * cos(a * 2.)) + smoothstep(.05, .0, abs(y - .12)); }
   alb = mix(alb, B, clamp(t, 0., 1.)); alb *= .88 + .24 * g1.a; float edge = smoothstep(.04, .0, abs(y - .03)); ao = mix(1., .55, smoothstep(.95, 1.1, y)); }
 else if (k < 6.5) { float y = vLP.y, a = an9(vLP); if (y > .608) { vec2 u = vec2(a * 3.82, (y - .608) * 46.); float row = floor(u.y); u.x += mod(row, 2.) * .5; vec2 f = fract(u) - .5; float fw = fwidth(u.y), on = smoothstep(.6, .25, fw) * step(y, .712), r = length(f); float dm = smoothstep(.42, .20, r) * on; ao = 1. - dm * .55; vec3 T = normalize(vec3(vWN.z, 0., -vWN.x) + 1e-4); Nb = normalize(Nb + (T * f.x + vec3(0., 1., 0.) * f.y) * 2.4 * smoothstep(.45, .36, r) * on); alb *= 1. + .2 * on * smoothstep(.36, .46, r); } alb *= .85 + .3 * g1.a; coat = .7; rough += (g1.r - .5) * .14; }
 else if (k < 7.5) { alb *= .85 + .3 * g1.r; }
 else if (k < 8.5) { coat = .6; alb *= .9 + .2 * g1.r; }
 else if (k < 9.5) { vec2 q = vec2(vLP.z + vLP.x * .7, vLP.y); float s = texture2D(uGrain, q * vec2(.7, .1) + vPat.z).r; glow = alb * vFin.w * vPat.w * (.55 + .9 * smoothstep(.35, .6, s)); alb *= .1; coat = 1.; }
 else { float rib = .5 + .5 * sin(vLP.y * 90.); glow = alb * vFin.w * vPat.w * (.55 + .45 * rib) * (.55 + .6 * pow(max(0., dot(Ng, normalize(cameraPosition - vWP))), 1.4)); alb *= .5; } }`;
const SOFT = '{ vec3 b9 = max(vec3(0.), outgoingLight - glow); float m9 = max(b9.r, max(b9.g, b9.b)); outgoingLight = glow + b9 / (1. + max(0., m9 - .55) * 1.15); }'; // paint stays paint under the strongest lamp
const colours = 'if (color.r < -.5) { float sl = floor(-color.r - .5); vColor.rgb = (sl < .5 ? unp(iD.x) : sl < 1.5 ? unp(iD.y) : sl < 2.5 ? unp(iD.z) : unp(iD.w)) * color.g; }', ID = new Matrix4();
const surf = PAINT.surface || PAINT.lit;
function instanced(geo0, n, attrs, mat, shadow) {
  const geo = new BufferGeometry(); for (const k in geo0.attributes) geo.setAttribute(k, geo0.attributes[k]); geo.setIndex(geo0.index); const A = {}; for (const k of attrs) { A[k] = new InstancedBufferAttribute(new Float32Array(n * 4), 4); A[k].setUsage(DynamicDrawUsage); geo.setAttribute(k, A[k]); }
  const mesh = new InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.castShadow = !!shadow; mesh.receiveShadow = true; const M = mesh.instanceMatrix.array, tris = geo.index.count / 3, V = Object.values(A), clip = (q, c) => { q.clearUpdateRanges(); q.addUpdateRange(0, c * q.itemSize); q.needsUpdate = true; };
  return { mesh, A, M, n, k: 0, tris, begin() { this.k = 0; }, end() { mesh.count = this.k; mesh.visible = this.k > 0; if (!this.k) return; clip(mesh.instanceMatrix, this.k); for (const q of V) clip(q, this.k); } };
}
let bodies = []; export const HEROK = { value: 0 }; // his own glow on them: folk.js keeps it gentle when he is a giant
export function crowdMesh(paint, n, q, shadow) {
  bodies[q] ||= person(q); const own = { uDark: { value: 0 }, uHeroK: HEROK }, mat = surf(paint, { key: 'thimblefolk', own, colors: true, attrs: RIDE, norm: 'vec3 rideP = position; ride(rideP, objectNormal);', move: `transformed = rideP; vFin = fin; vFace = iF; vPat = vec4(iE.xyz, 1.); vC1 = unp(iD.x); vC2 = unp(iD.y); ${colours}`, head: SKIN, body: 'stuff9();', end: SOFT }, { side: FrontSide });
  const f = instanced(bodies[q], n, ['iA', 'iB', 'iC', 'iF', 'iD', 'iE'], mat, shadow), { iA, iB, iC, iF, iD, iE } = f.A;
  // look: {d: [c1, c2, hat, face], e: [pattern, top, phase, key speed]}; e: pose array: 0 1 arms up, 2 3 arms forward, 4 squash, 5 hat up, 6 legs, 7 sit, 8 9 10 head yaw pitch roll, 11 lean, 12 eyes shut, 13 14 looks, 15 mouth (-1 worried .. 1 laughing)
  f.add = (x, y, z, yaw, s, look, e) => { if (f.k >= n) return false; const j = f.k++, c = cos(yaw) * s, w = sin(yaw) * s, M = f.M, o = j * 16; M[o] = c; M[o + 1] = 0; M[o + 2] = -w; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = w; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    const i = j * 4; for (let a = 0; a < 4; a++) { iA.array[i + a] = e[a]; iB.array[i + a] = e[4 + a]; iC.array[i + a] = e[8 + a]; iF.array[i + a] = e[12 + a]; iD.array[i + a] = look.d[a]; iE.array[i + a] = look.e[a]; } return true; };
  return f;
}
// Small things. bone: 0 stays, 1 wheels (radius in fin? they only squash), 10 11 wings, 12 tail, 13 head, 14 flutters more the further from the middle, 15 flame, 16 bobs
export const THING = `attribute float bone; attribute vec4 fin, iA, iD; varying vec4 vFin, vFace, vPat; varying vec3 vC1, vC2; ${UNPACK}
void ride(inout vec3 p, inout vec3 n){ float b = floor(bone + .5), t = uTime, ph = iA.w * 40.; if (b == 10. || b == 11.) { float s = b == 10. ? -1. : 1., a = -s * iA.y * smoothstep(0., .25, abs(p.x)) * (1. + .5 * smoothstep(.2, .6, abs(p.x))); p.xy = p.xy * r2(a); n.xy = n.xy * r2(a); } else if (b == 12.) { float a = sin(t * 2.2 + ph + p.y * 4.) * .5 * iA.y; p.xy = p.xy * r2(a * .6); } else if (b == 13.) { p.xz = p.xz * r2(iA.y); n.xz = n.xz * r2(iA.y); } else if (b == 14.) { float k = length(p.xz) + abs(p.y) * .5; p += n * sin(t * 6. + ph + k * 7.) * .06 * k; } else if (b == 15.) { float h = p.y - iA.z; p.xz *= 1. + .22 * sin(t * 13. + ph + h * 9.); p.x += .07 * sin(t * 9. + ph + h * 12.) * max(0., h) * 5.; p.y += max(0., h) * .3 * sin(t * 17. + ph); } else if (b == 16.) p.y += .03 * sin(t * 3. + ph);
 float sq = iA.x; p.y *= sq; p.xz *= mix(1., 1. / sqrt(max(.2, sq)), .7); n.y /= max(.3, sq); }`;
export function thingMesh(paint, geo, n, o = {}) {
  const mat = surf(paint, { key: 'thimblething' + (o.key || ''), own: { uDark: { value: 0 }, uHeroK: HEROK, ...(o.own || {}) }, colors: true, solid: !!o.solid, attrs: THING + (o.attrs || ''), norm: 'vec3 rideP = position; ride(rideP, objectNormal);' + (o.norm || ''), move: `transformed = rideP; vFin = fin; vFace = vec4(0.); vPat = vec4(0., 0., iA.w, iA.z < 0. ? -iA.z : 1.); vC1 = unp(iD.x); vC2 = unp(iD.y); ${colours} ${o.move || ''}`, head: SKIN + (o.head || ''), body: 'stuff9();' + (o.body || ''), end: SOFT }, { side: o.double ? DoubleSide : FrontSide });
  const f = instanced(geo, n, ['iA', 'iD'], mat, o.shadow), { iA, iD } = f.A, E = new Euler(0, 0, 0, 'YXZ'), Q = new Quaternion(), S = new Vector3(), P = new Vector3();
  // o: sq squash, a the moving part, light 0..1.5 (how bright its lamps are), ph phase 0..1, c [packed colours], pitch, roll
  f.add = (x, y, z, yaw, s, o = {}) => { if (f.k >= n) return false; const j = f.k++, i = j * 4; ID.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.pitch || 0, yaw, o.roll || 0)), S.set(s, s, s)).toArray(f.M, j * 16); iA.array[i] = o.sq ?? 1; iA.array[i + 1] = o.a || 0; iA.array[i + 2] = o.flame ?? -(o.light ?? 1) - 1e-5; iA.array[i + 3] = o.ph || 0; const c = o.c; if (c) for (let a = 0; a < 4; a++) iD.array[i + a] = c[a] || 0; return true; };
  return f;
}
