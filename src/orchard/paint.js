// Materials for Midnight Orchard. One shader paints every sculpted piece. Lantern light is worked out once into a
// 3D map of the whole trail, so each pear lights the bark, moss, creatures and metal around it for almost nothing.
import { Texture, Data3DTexture, DataArrayTexture, BufferGeometry, BufferAttribute, ShaderMaterial, Vector2, Vector3, Vector4, Color, SRGBColorSpace, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, DoubleSide, FrontSide, RGBAFormat, AdditiveBlending, Matrix4, DepthTexture, UnsignedIntType, WebGLRenderTarget, PerspectiveCamera, Scene, InstancedMesh, Mesh } from '../lib.js';
import { INDEX, BLOB, TEX } from './store.js';
import { nightUniforms } from './night.js';

const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let bytes = null;
export function piece(name) {
  if (!bytes) { const s = atob(BLOB); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
  const [at, n, k, x, y, z, size] = INDEX[name], g = new BufferGeometry(), b = bytes.buffer; let o = at;
  const q = new Uint16Array(b.slice(o, o += n * 8)), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p[i * 3] = x + q[i * 4] / 65535 * size, p[i * 3 + 1] = y + q[i * 4 + 1] / 65535 * size, p[i * 3 + 2] = z + q[i * 4 + 2] / 65535 * size;
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(b.slice(o, o += n * 4)), 4, true)); g.setAttribute('tint', new BufferAttribute(new Uint8Array(b.slice(o, o += n * 4)), 4, true)); g.setAttribute('craft', new BufferAttribute(new Uint8Array(b.slice(o, o += n * 4)), 4, true));
  g.setIndex(new BufferAttribute(new Uint16Array(b.slice(o, o += k * 2)), 1)); g.computeBoundingSphere(); return g;
}

// Light map: x across, y up, z along the trail.
export const FIELD = { x0: -66, y0: -24, z0: 16, step: 1.25, nx: 106, ny: 46 };
export function lightField(lamps, length) {
  const { x0, y0, z0, nx, ny, step } = FIELD, nz = Math.ceil((length + 26) / step), N = nx * ny * nz, e = new Float32Array(N * 3), d = new Float32Array(N * 3);
  for (const [x, y, z, r0, cr, cg, cb] of lamps) {
    const gx = (x - x0) / step, gy = (y - y0) / step, gz = (z0 - z) / step, r = r0 / step;
    for (let k = Math.max(0, Math.ceil(gz - r)); k <= Math.min(nz - 1, gz + r); k++) for (let j = Math.max(0, Math.ceil(gy - r)); j <= Math.min(ny - 1, gy + r); j++) for (let i = Math.max(0, Math.ceil(gx - r)); i <= Math.min(nx - 1, gx + r); i++) {
      const dx = gx - i, dy = gy - j, dz = gz - k, q = dx * dx + dy * dy + dz * dz; if (q > r * r) continue;
      const w = (1 - q / (r * r)) ** 2 / (0.55 + q * 0.42 * step * step), a = ((k * ny + j) * nx + i) * 3, l = Math.sqrt(q) + 0.35, s = w * (cr + cg + cb);
      e[a] += w * cr; e[a + 1] += w * cg; e[a + 2] += w * cb; d[a] += dx / l * s; d[a + 1] += dy / l * s; d[a + 2] -= dz / l * s;
    }
  }
  const E = new Uint8Array(N * 4), D = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const s = e[i * 3] + e[i * 3 + 1] + e[i * 3 + 2] + 1e-4; for (let c = 0; c < 3; c++) E[i * 4 + c] = Math.min(255, Math.sqrt(e[i * 3 + c] / 5) * 255), D[i * 4 + c] = 127.5 + 127.5 * d[i * 3 + c] / s; E[i * 4 + 3] = D[i * 4 + 3] = 255; }
  const make = a => { const t = new Data3DTexture(a, nx, ny, nz); t.format = RGBAFormat; t.minFilter = t.magFilter = LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { E: make(E), D: make(D), size: new Vector3(nx, ny, nz) };
}

export async function loadPaint(env) {
  const pics = {}; await Promise.all(Object.entries(TEX).map(async ([k, v]) => { pics[k] = await image(v); }));
  const tex = (im, o = {}) => { const t = new Texture(im); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; Object.assign(t, o); t.needsUpdate = true; return t; };
  const c = document.createElement('canvas'); c.width = 512; c.height = 2048; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pics.detail, 0, 0);
  const layers = new DataArrayTexture(new Uint8Array(x.getImageData(0, 0, 512, 2048).data.buffer), 512, 512, 4); layers.format = RGBAFormat; layers.wrapS = layers.wrapT = RepeatWrapping; layers.magFilter = LinearFilter; layers.minFilter = LinearMipmapLinearFilter; layers.generateMipmaps = true; layers.anisotropy = 4; layers.needsUpdate = true;
  const u = { uTime: { value: 0 }, uDetail: { value: layers }, uCut: { value: tex(pics.cut) }, uE: { value: null }, uD: { value: null }, uField: { value: new Vector3(1, 1, 1) }, uEnv: { value: env }, uHero: { value: new Vector4(0, 0, 0, 0) }, uHeroC: { value: new Color(0.5, 0.2, 1.1) }, uSee: { value: new Vector4(0, 0, 0, 0) }, uSeeY: { value: new Vector2(0, 1) }, uDawn: { value: 0 }, uHush: { value: 0 }, uDeep: { value: 0 }, uFogC: { value: new Vector3(0.008, 0.036, 0.078) }, uShade: { value: null }, uShadeM: { value: new Matrix4() }, uShadeOn: { value: 0 }, uMoonDir: { value: new Vector3(0.33, 0.60, -0.73).normalize() }, uFogF: { value: new Vector3(0.012, 0.082, 0.172) }, uFogS: { value: new Vector3(0.06, 0.13, 0.22) }, uMoonC: { value: new Vector3(0.40, 0.74, 1.42) }, uAmb: { value: new Vector3(1, 1, 1) } };
  nightUniforms(u);
  return { u, sky: tex(pics.sky), wingU: tex(pics.wingU), wingL: tex(pics.wingL), feeler: tex(pics.feeler), leaves: tex(pics.leaves) };
}

export const SEE = `uniform vec4 uSee; uniform vec2 uSeeY; // where Kiln is; his feet and head
void seen(vec3 p){} // nothing solid is ever see-through: the camera keeps clear of big things (src/freecam.js) and small ones duck()
// Small plants and props bow down out of the line between the camera and Kiln. Vertex stage: scale the thing about its root by duck(root).
float duck(vec3 root){ if (uSee.w < .01) return 1.; vec3 k = uSee.xyz - cameraPosition, a = root - cameraPosition; float L = length(k); k /= L; float d = clamp(dot(a, k), 0., L), off = length(a - k * d); float line = 1. - smoothstep(1.1, 2.3, off + max(0., d - L + 1.9) * 2.5), close = 1. - smoothstep(2.2, 3.8, length(a)); return 1. - max(line, close) * uSee.w; }
`;
export const TAPS = matchMedia?.('(pointer: coarse)').matches ? 4 : 9;
export const LIGHT = SEE + `
#define TAPS ${TAPS}
precision highp sampler3D;
precision highp sampler2DShadow;
uniform sampler3D uE, uD; uniform sampler2DShadow uShade; uniform mat4 uShadeM; uniform float uShadeOn; uniform vec3 uField, uFogC, uFogF, uFogS, uMoonC, uAmb; uniform samplerCube uEnv; uniform float uTime, uDawn, uHush, uDeep; uniform vec4 uHero; uniform vec3 uHeroC;
const vec3 MOON = vec3(.33, .60, -.73), LUNA = vec3(.3345, .2079, -.9191); // where its light comes from; where it hangs in the sky
void lamp(vec3 p, out vec3 e, out vec3 d){ vec3 q = (vec3(p.x - (${FIELD.x0.toFixed(1)}), p.y - (${FIELD.y0.toFixed(1)}), ${FIELD.z0.toFixed(1)} - p.z) / ${FIELD.step.toFixed(2)} + .5) / uField;
  e = texture(uE, q).rgb; e = e * e * 5. * (1. - uHush * .82); d = texture(uD, q).rgb * 2. - 1.;
  vec3 h = uHero.xyz - p; float r = dot(h, h); vec3 g = uHeroC * uHero.w / (.5 + r * .9) * (1. - smoothstep(20., 60., r)); d = normalize(d * dot(e, vec3(.4)) + normalize(h + 1e-4) * dot(g, vec3(.4)) + 1e-5) * mix(length(d), .8, .3); e += g; }
// Moonlight that reaches a point: soft-edged shadows from everything still, and Kiln's own shadow under him.
float moonlit(vec3 p, vec3 n){
  float own = 1.; { vec3 h = vec3(uSee.x, mix(uSeeY.x, uSeeY.y, .5), uSee.z), a = h - p; vec3 m = normalize(MOON); float t = dot(a, m); if (t > 0.) own = 1. - .75 * smoothstep(.95, .25, length(a - m * t)) * smoothstep(7., 1., t) * step(.5, uSee.w); }
  if (uShadeOn < .5) return own;
  vec4 q = uShadeM * vec4(p + n * .16, 1.); vec3 c = q.xyz; vec2 k = abs(c.xy - .5); float edge = smoothstep(.5, .42, max(k.x, k.y)); if (edge < .01 || c.z > 1.) return own * .8;
  float t = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, s = 0.;
  for (int i = 0; i < TAPS; i++) { float r = sqrt((float(i) + .5) / float(TAPS)), a = float(i) * 2.39996 + t; s += texture(uShade, vec3(c.xy + vec2(cos(a), sin(a)) * r * .0042, c.z - .0016)); }
  return own * mix(.8, s / float(TAPS), edge); }
// The air: thin and black-blue close by, teal and layered far off, brighter towards the moon.
vec3 haze(vec3 c, vec3 p, float d){
  float f = 1. - exp(-pow(max(0., d - 11.) * .0172, 1.6)), low = smoothstep(.5, -10., p.y) * (1. - uDeep), up = smoothstep(4., 24., p.y); vec3 v = (p - cameraPosition) / max(d, .01);
  float drift = .5 + .5 * sin(p.x * .11 + uTime * .05 + sin(p.z * .09) * 1.7) * sin(p.z * .13 - uTime * .04 + p.y * .35), sun = pow(max(0., dot(v, LUNA) * .5 + .5), 12.);
  vec3 g = mix(uFogC, uFogF, smoothstep(12., 68., d)) * (1. - .30 * up); g += uFogF * low * (.25 + .45 * drift) + uFogS * sun * .42 * smoothstep(10., 60., d);
  vec3 cave = mix(vec3(.010, .072, .078), vec3(.050, .024, .125), .5 + .5 * sin(p.x * .055 + p.z * .037 + 1.)); g = mix(g, mix(vec3(.004, .010, .026), cave, smoothstep(6., 46., d)) * (.75 + .5 * drift), uDeep); g = mix(g, g * vec3(2.2, 1.35, .9) + vec3(.09, .045, .01), uDawn * .6);
  c = mix(c, g, clamp(max(f, low * (.20 + .34 * drift) * smoothstep(5., 30., d)), 0., .97)); return mix(c, c * vec3(.42, .30, .78), uHush * .55); }
vec3 ambient(vec3 n){ return mix(uAmb, vec3(.62, .85, 1.0), uDeep) * mix(vec3(.020, .055, .10), vec3(.085, .12, .29), n.y * .5 + .5) + vec3(.05, .022, .06) * max(0., n.z) + uDeep * (vec3(.012, .125, .135) * max(0., .25 - n.y) + vec3(.030, .022, .070) * max(0., n.y)); }
`;

// How much of each place there is at a point: lantern road, Tilted Orchard, canopy, court. Smooth, and cheap enough for a vertex.
export const WAYS = `vec4 ways(vec3 p){ float s = -p.z, tilt = smoothstep(34., 15., length(vec2(p.x - 32., s - 158.))), top = smoothstep(13., 20., p.y) * (1. - tilt), end = smoothstep(236., 262., s) * (1. - top); return vec4(smoothstep(105., 40., s) * (1. - top), tilt, top, end); }
`;
// Living rock: folded strata on the walls, loam and moss on the ledges, still puddles in the hollows, veins and lichen that glow. World space, so no two stones match.
export const STONE = `
float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
void stone(vec3 p, vec3 g, float dist, inout vec3 N, out vec3 b, out float ao, out float wet, out vec3 shine){
  vec3 w = abs(g); w *= w; w *= w; w /= w.x + w.y + w.z + 1e-4; float near = 1. - smoothstep(18., 46., dist), fine = 1. - smoothstep(7., 20., dist);
  float bend = .60 * sin(p.x * .23 + p.z * .17) + .38 * sin(p.z * .41 - p.x * .13), h = p.y + bend, c1 = .5 + .5 * sin(p.x * .31 + sin(p.z * .23 + 1.) * 1.8 + p.y * .2), c2 = .5 + .5 * sin(p.z * .27 - sin(p.x * .19) * 2.2 + p.y * .33 + 2.);
  vec3 tx = texture(uDetail, vec3(h * .19, p.z * .075, 0.)).rgb, tz = texture(uDetail, vec3(h * .19, p.x * .075 + .4, 0.)).rgb, ty = texture(uDetail, vec3(p.xz * .092 + bend * .11, 0.)).rgb; float rel = dot(w, vec3(tx.b, ty.b, tz.b));
  vec3 dn = w.x * vec3(0., tx.x - .5, tx.y - .5) + w.y * vec3(ty.x - .5, 0., ty.y - .5) + w.z * vec3(tz.y - .5, tz.x - .5, 0.);
  vec2 fq = w.y > max(w.x, w.z) ? p.xz : w.x > w.z ? p.zy : p.xy; vec3 f = textureLod(uDetail, vec3(fq * .55, 1.), clamp(log2(dist * .55), 0., 7.)).rgb; vec3 fn = w.y > max(w.x, w.z) ? vec3(f.x - .5, 0., f.y - .5) : w.x > w.z ? vec3(0., f.y - .5, f.x - .5) : vec3(f.x - .5, f.y - .5, 0.);
  float band = .5 + .5 * sin(h * 1.7 + rel * 2.4 + c1 * 2.), seam = smoothstep(.90, 1., sin(h * 2.9 + rel * 1.6 + 1.)) * (1. - w.y);
  b = mix(vec3(.058, .088, .175), vec3(.165, .088, .205), band); b = mix(b, vec3(.045, .160, .170), smoothstep(.45, .95, c2) * .75); b = mix(b, vec3(.36, .19, .11), seam * .62); b *= .22 + 1.45 * rel * rel + .55 * (f.b - .4); ao = .30 + .90 * rel;
  float top = smoothstep(.45, .85, g.y), side = smoothstep(-.35, .35, g.y);
  float loam = top * smoothstep(.40, .62, c1 + (f.b - .6) * .7); b = mix(b, vec3(.150, .075, .058) * (.20 + 1.15 * f.b * f.b + .4 * rel), loam * .9);
  float pool = top * smoothstep(.50, .30, rel + (c2 - .5) * .7 + (.55 - c1) * .5), moss = side * smoothstep(.50, .68, c2 * .62 + f.b * .30 + rel * .16 + top * .12) * (1. - pool);
  b = mix(b, mix(vec3(.010, .058, .042), mix(vec3(.105, .36, .13), vec3(.30, .42, .07), c1 * .7), f.b * f.b) * (.55 + .8 * rel), moss); ao = mix(ao, .40 + .8 * f.b, moss);
  wet = max(pool, clamp(smoothstep(.50, .95, c1 * .5 + (1. - rel) * .7), 0., 1.) * .75) * (1. - moss * .9) * near; b *= 1. - .45 * wet;
  N = normalize(N - (dn * 1.15 * near + fn * (.55 + .75 * moss) * fine) * (1. - .96 * pool)); N = normalize(mix(N, g + vec3(.012 * sin(p.x * 3. + uTime), 0., .012 * cos(p.z * 3. - uTime * .8)), pool * .9));
  // Veins that a slow pulse runs along, and rosettes of lichen
  vec2 vq = w.y > .5 ? p.xz : vec2(p.x + p.z, p.y * 1.2); float v = texture(uDetail, vec3(vq * .034 + .21, 0.)).b, fw = fwidth(v) + .002, line = smoothstep(.030 + fw, .004, abs(v - .62)) * smoothstep(.10, .02, fw), halo = smoothstep(.16, .0, abs(v - .62)), where = smoothstep(.40, .85, .5 + .5 * sin(p.x * .19 + sin(p.z * .16) * 2. + p.y * .37)), pulse = .45 + .55 * pow(.5 + .5 * sin(uTime * .8 + vq.x * .35 + vq.y * .22), 3.);
  vec3 teal = vec3(.03, .95, .82), vio = vec3(.58, .20, 1.45), hue = mix(teal, vio, smoothstep(.3, .7, .5 + .5 * sin(p.x * .11 + p.z * .13 + 2.))); shine = hue * (line * 1.0 * pulse + halo * .08) * where * (1. - moss * .8);
  if (fine > .01) { vec2 q = fq * .85, i = floor(q), c = q - i - .5 - .22 * vec2(sin(hs(i) * 90.), cos(hs(i + 3.) * 80.)); float k = hs(i + 7.), r = length(c) + .035 * sin(atan(c.y, c.x + 1e-5) * 7. + k * 40.), R = .10 + .16 * fract(k * 17.); if (k > .76) { float disc = smoothstep(R, R * .82, r), ring = .35 + .65 * smoothstep(.35, 1., sin(r / R * 11. - .6)); vec3 lc = mix(teal, vio, step(.88, k)); shine += lc * disc * ring * .42 * fine * (.8 + .2 * sin(uTime + k * 50.)) * (1. - pool); b = mix(b, lc * .22, disc * .7 * (1. - pool)); } }
  shine *= mix(.30, 1., uDeep); }
`;

export function woodMaterial(paint, o = {}) {
  const own = { uGlow: { value: 1 }, uFlash: { value: 0 }, uCharge: { value: 0 }, uSleep: { value: 0 } };
  const m = new ShaderMaterial({ uniforms: { ...paint.u, ...own }, side: o.side ?? FrontSide, defines: { ...(o.local ? { LOCAL: 1 } : {}), ...(o.small ? { SMALL: 1 } : {}) },
    vertexShader: `${SEE}${WAYS}
attribute vec4 tint, craft; uniform float uTime; varying vec3 vP, vN, vL, vM, vC; varying vec4 vK, vW; varying float vA; flat varying float vKind, vH;
#ifdef USE_INSTANCING_COLOR
varying vec3 vI;
#endif
void main(){
  mat4 m = modelMatrix; vec3 p = position;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
  vI = instanceColor;
#endif
  vK = craft; vKind = floor(craft.x * 255. / 16. + .5); vC = tint.rgb * tint.rgb; vA = tint.a; vL = position; vM = normalize(normal.xyz);
  float k = vKind;
#ifdef SMALL
  p *= max(.02, duck(m[3].xyz));
#endif
  vec4 w = m * vec4(p, 1.);
#ifndef LOCAL
  if (k > 8.5 && k < 9.5) { float s = sin(uTime * 1.5 + w.z * .5 + w.x * .3); w.x += .05 * s * max(0., p.y); w.y += .02 * s; }
#endif
  vP = w.xyz; vW = ways(w.xyz); vH = fract(sin(dot(m[3].xz, vec2(12.9898, 78.233))) * 43758.5); vN = normalize(mat3(m) * normal.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uDetail; uniform sampler2D uCut; uniform float uGlow, uFlash, uCharge, uSleep; varying vec3 vP, vN, vL, vM, vC; varying vec4 vK, vW; varying float vA; flat varying float vKind, vH;
#ifdef USE_INSTANCING_COLOR
varying vec3 vI;
#endif
${LIGHT}
${STONE}
void main(){
  seen(vP);
  float k = vKind, gloss = vK.y, glow = vK.z, ao = vA; vec3 V = cameraPosition - vP; float dist = length(V); V /= dist;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 base = vC, bl = normalize(vM); float near = 1. - smoothstep(16., 34., dist);
#ifdef USE_INSTANCING_COLOR
  base *= vI;
#endif
  bool bark = k < 1.5 && k > .5, cut = k < 2.5 && k > 1.5, moss = k < 3.5 && k > 2.5, glaze = k < 4.5 && k > 3.5, soft = k < 6.5 && k > 5.5, lantern = k < 7.5 && k > 6.5, skin = k < 8.5 && k > 7.5, leaf = k < 9.5 && k > 8.5, fur = k < 10.5 && k > 9.5, metal = k > 10.5;
  float broad = 0., wet = 0., grown = 0.; bool rock = bark && base.b > base.r * 1.15; vec3 shine = vec3(0.);
  if (rock) { vec3 sb; float so; float lum = dot(vC, vec3(.33)) / .150; vec3 gn = N; stone(vP, gn, dist, N, sb, so, wet, shine); base = sb * clamp(lum, .45, 1.7); ao = mix(1., ao, .6) * so; gloss = mix(.30, .97, wet); }
  // Fine relief, laid on from three sides.
  float layer = bark || moss ? 1. : fur ? 2. : 3., scale = bark ? (rock ? .36 : .50) : lantern ? 2.3 : moss ? 1.15 : fur ? 1.5 : skin ? 2.4 : 1.6, amt = bark ? (rock ? 1.5 : 1.35) : moss ? 1.1 : fur ? .8 : skin ? .45 : .16; vec3 h = vec3(1.); float val = .5, web = 0.;
  if (near > .01 && !cut && !rock) {
    vec3 w = abs(bl); w = w * w * w; w /= w.x + w.y + w.z; vec3 q = vL * scale, squash = bark && !rock ? vec3(1., .20, 1.) : vec3(1.); q *= squash; // bark: long split plates; stone: lumps
#ifndef LOCAL
    // Break the pattern: bend it with a slow wander, and let the hollows sit deeper than the ridges.
    if (bark || moss) { q += (bark && !rock ? .10 : .05) * sin(vL.yzx * .7 + vP.zxy * .23 + 1.7); vec2 qb = w.y > max(w.x, w.z) ? q.xz : w.x > w.z ? q.zy : q.xy; broad = texture(uDetail, vec3(qb * .27 + .37, 1.)).b;
      float deep1 = texture(uDetail, vec3(qb, layer)).b; vec3 px = dFdx(vP), py = dFdy(vP), lx = dFdx(vL), ly = dFdy(vL), n0 = normalize(vN), r1 = cross(py, n0), r2 = cross(n0, px); float dt = dot(px, r1); vec3 vl = (lx * dot(V, r1) + ly * dot(V, r2)) / (abs(dt) + 1e-7) * sign(dt); vl *= 1. / max(.35, abs(dot(V, n0))); q -= clamp(vl, -3., 3.) * scale * squash * (1. - deep1) * (bark ? .13 : .05) * smoothstep(16., 5., dist); }
#endif
    vec3 a = texture(uDetail, vec3(q.zy, layer)).rgb, b = texture(uDetail, vec3(q.xz, layer)).rgb, c = texture(uDetail, vec3(q.xy, layer)).rgb; val = dot(w, vec3(a.b, b.b, c.b)); web = val;
    vec2 A = a.xy - .5, B = b.xy - .5, C = c.xy - .5; vec3 dn = (w.x * vec3(0., A.y, A.x) + w.y * vec3(B.x, 0., B.y) + w.z * vec3(C.x, C.y, 0.)) * mix(vec3(1.), squash, .7);
    dn -= bl * dot(dn, bl); vec3 dw = dn; float l = length(vM); // object to world, near enough for our gentle turns
    mat3 T; vec3 dpx = dFdx(vP), dpy = dFdy(vP), dlx = dFdx(vL), dly = dFdy(vL); vec3 r1 = cross(dly, bl), r2 = cross(bl, dlx); float det = dot(dlx, r1); dw = (dpx * dot(dn, r1) + dpy * dot(dn, r2)) / (abs(det) + 1e-9) * sign(det); dw /= max(1e-4, length(dpx) / max(1e-6, length(dlx)));
    N = normalize(N - dw * amt * near * 1.35);
    if (bark) { base *= mix(1., (.10 + 2.0 * val * val + .2 * val) * (.30 + 1.35 * broad), near); base = mix(base, base * vec3(.72, .86, 1.1), smoothstep(.35, .7, broad) * .6); ao *= mix(1., .30 + .95 * val, near); } else if (moss) { base *= mix(1., (.18 + 1.5 * val * val + .2 * val) * (.6 + .8 * broad), near); base = mix(base, base * vec3(1.5, 1.12, .55), smoothstep(.45, .8, val) * near * .7); ao *= mix(1., .35 + .85 * val, near); } else if (fur) { base *= mix(1., .62 + .72 * val, near); }
  }
#ifndef LOCAL
  if (bark && !rock) { // rain-dark hollows, and moss wherever a surface looks up
    float wander = .5 + .5 * sin(vP.x * .71 + sin(vP.z * .53) * 2. + vP.y * .4); wet = smoothstep(.35, .8, wander * .6 + (1. - val) * .5); gloss = mix(gloss, .78, wet * .8); base *= 1. - .38 * wet;
    grown = rock ? 0. : smoothstep(.42, .80, normalize(vN).y * (gl_FrontFacing ? 1. : -1.) + (broad - .5) * .8 + (wander - .5) * .5 + (val - .5) * .3 - .06) * (1. - .75 * uDeep);
    if (grown > .01) { vec3 aw = abs(normalize(vN)); vec2 qm = aw.y > max(aw.x, aw.z) ? vP.xz : aw.x > aw.z ? vP.zy : vP.xy; vec3 t = texture(uDetail, vec3(qm * .8, 1.)).rgb; N = normalize(mix(N, normalize(normalize(vN) + vec3(t.x - .5, 0., t.y - .5) * 1.5), grown)); base = mix(base, mix(vec3(.030, .085, .018), vec3(.20, .34, .045), t.b * t.b) * (.5 + .9 * broad + .2), grown); gloss *= 1. - .8 * grown; ao = mix(ao, .45 + .7 * t.b, grown); } }
#endif
  if (moss || leaf) { vec3 tone = mix(vec3(.82, 1.02, .95), vec3(1.25, 1.02, .62), vW.x); tone = mix(tone, vec3(1.75, .60, .66), vW.y * .85); tone = mix(tone, vec3(.72, 1.04, 1.25), vW.z * .8); tone = mix(tone, vec3(1.35, .98, .50), vW.w * .7); base *= tone * (.88 + .24 * vH); }
  if (cut) { float a = atan(vL.z, vL.x); vec2 q = vec2(cos(a), sin(a)) * min(1., length(vL.xz) / (vK.w * 8.)) * .492 + .5; vec3 c = texture2D(uCut, q).rgb; // honey, cherry, walnut and silver birch, no two alike; damp patches that hold the moon
    vec3 sort = vH < .34 ? vec3(1.06, .92, .78) : vH < .60 ? vec3(1.05, .78, .74) : vH < .82 ? vec3(.86, .80, .86) : vec3(.92, 1.0, 1.02); sort = mix(sort, vec3(.86, .96, 1.10), vW.z * .7); base = c * sort; float g = dot(c, vec3(.5, .4, .1)), damp = smoothstep(.52, .78, .5 + .25 * sin(vP.x * 1.1 + sin(vP.z * .9 + vH * 9.) * 1.6) + .25 * sin(vP.z * 1.3 - vP.x * .6 + vH * 20.) + (.5 - g) * .25);
    wet = damp * .8; base *= 1. - .30 * wet; gloss = mix(.25 + .35 * g, .92, wet); ao = mix(ao, 1., .5); glow = 0.; }
  vec3 e, d; lamp(vP + N * .35, e, d); float dl = length(d), nd = dot(N, d) / max(.05, dl), wrap = (moss || fur || leaf || skin) ? .42 : .18;
  float lit = mix(.62, max(0., (nd + wrap) / (1. + wrap)) * 1.55, clamp(dl * 1.15, 0., 1.));
  float sh = uDeep > .95 ? 0. : moonlit(vP, normalize(vN)); float moon = max(0., (dot(N, MOON) + wrap * .5) / (1. + wrap * .5)) * sh, key = max(0., dot(N, normalize(vec3(-.42, .62, .66))));
  vec3 L = e * lit + uMoonC * moon * 1.75 * mix(.4, 1., ao) * (1. - uDeep) + vec3(.22, .20, .34) * key * .40 + ambient(N) * 1.35; L += e * .16 * ao; L *= mix(.16, 1., ao);
  float nv = clamp(dot(N, V), 0., 1.), rim = pow(1. - nv, 3.2);
  vec3 col = base * L;
  if (moss || leaf || fur || skin) { float through = pow(max(0., dot(-V, normalize(MOON + LUNA))), 2.) * (skin ? .6 : 1.7) * (.35 + .65 * sh); col += base * (vec3(.30, .55, 1.) * through + e * max(0., -nd) * (leaf ? .75 : .32)) * mix(ao, 1., .4) * (skin ? vec3(.8, .45, .5) : vec3(.9, 1.25, .6)); col += (base * .55 + vec3(.05, .09, .17)) * rim * (e * .45 + uMoonC * .52 * (.20 + .80 * max(0., dot(N, MOON) + .35)) * (.3 + .7 * sh)) * (fur || skin ? 1.9 : 1.15) * ao; }
  // Highlights
  float rough = mix(.75, .16, gloss), a2 = rough * rough * rough * rough; vec3 H1 = normalize(V + MOON), H2 = normalize(V + d / max(.05, dl));
  float n1 = max(0., dot(N, H1)), n2 = max(0., dot(N, H2)), s1 = a2 / (3.14 * pow(n1 * n1 * (a2 - 1.) + 1., 2.)), s2 = a2 / (3.14 * pow(n2 * n2 * (a2 - 1.) + 1., 2.));
  vec3 f0 = metal ? base * 1.15 : vec3(.045); float fr = metal ? .3 + .7 * rim : .04 + .55 * rim;
  col += (metal ? base : vec3(1.)) * (uMoonC * .86 * min(s1, 14.) * .095 * sh + e * min(s2, 14.) * .07 * dl) * ao * gloss;
  if ((bark || cut) && wet > .02) { vec3 R = reflect(-V, N); col += (textureLod(uEnv, R, rock ? 4.2 : 3.4).rgb * (rock ? vec3(.30, .62, .85) : vec3(.7, .9, 1.1) * .3) + uFogF * .5 + e * .12) * (rock ? .10 + .90 * rim : .06 + .94 * rim) * wet * (1. - grown) * (.35 + .65 * ao); }
  if (rock) col += shine;
  if (glaze || metal || (skin && gloss > .5)) { vec3 R = reflect(-V, N), env = textureLod(uEnv, R, rough * 6.).rgb; col = metal ? col * .45 + env * base * 1.5 * ao : col + env * fr * (.35 + gloss) * ao; }
  if (lantern) { // skin of a ripe pear with a small sun inside
    float core = pow(nv, 1.6), seams = smoothstep(.42, .08, web) * near, pulse = .92 + .08 * sin(uTime * 1.7 + vP.x * 2. + vP.z); vec3 hot = mix(vec3(.85, .16, .008), vec3(1.9, .74, .085), core * vA) * mix(vec3(1.), base * 1.5, .5);
    col = hot * uGlow * pulse * (1. - .55 * seams) + (vec3(.35, .55, 1.) * min(s1, 9.) * .10 + textureLod(uEnv, reflect(-V, N), 2.).rgb * (.05 + .5 * rim)) ; col += vec3(1.6, .55, .08) * rim * .6 * uGlow; col = mix(col, vec3(.16, .035, .30) * (L * 1.6 + .5) + vec3(.7, .5, 1.) * (min(s1, 9.) * .10 + rim * .35) + textureLod(uEnv, reflect(-V, N), 1.5).rgb * .14, uSleep); }
  else col += base * (glaze ? .35 + 1.6 * pow(1. - nv, 1.5) + .6 * smoothstep(.75, 1., sin(vL.y * 9. + vL.x * 14. + sin(vL.z * 11.))) : 1.) * glow * uGlow * (soft ? 1.45 : 1.8) * (metal ? 1. + 7. * uCharge : 1.);
  col = mix(col, vec3(2.6, 2.3, 2.8), uFlash);
  gl_FragColor = vec4(haze(col, vP, dist), 1.);
}` });
  m.own = own; return m;
}
// Round glass eyes with a real pupil behind the surface.
export function eyeMaterial(paint, iris, ring, o = {}) {
  const own = { uIris: { value: new Color(...iris) }, uRing: { value: new Color(...ring) }, uLook: { value: new Vector2() }, uSlit: { value: o.slit || 0 }, uLid: { value: 0.28 } };
  const m = new ShaderMaterial({ uniforms: { ...paint.u, ...own }, vertexShader: 'varying vec3 vP, vN, vO; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vO = normal; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vN, vO; uniform vec3 uIris, uRing; uniform vec2 uLook; uniform float uSlit, uLid;
${LIGHT}
void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN), o = normalize(vO); vec2 p = o.xy - uLook * .42 * o.z; float r = length(p), a = atan(p.y, p.x), pr = length(p * vec2(1. + uSlit * 1.7, 1. - uSlit * .15));
  float strand = .75 + .25 * sin(a * 31. + sin(a * 7.) * 3.) * smoothstep(.2, .5, r); vec3 c = mix(uIris * 1.7, uIris * .55, smoothstep(.30, .74, r)) * strand; c += uIris * 1.1 * smoothstep(.1, -.5, o.y) * smoothstep(.74, .4, r);
  c = mix(c, uRing, smoothstep(.66, .80, r)); c = mix(c, vec3(.004), 1. - smoothstep(.30, .345, pr)); vec3 e, d; lamp(vP + N * .2, e, d); c *= .55 + .55 * e + vec3(.2, .3, .5); c *= mix(.25, 1., smoothstep(1. - uLid, .62 - uLid, o.y));
  vec3 R = reflect(-V, N), env = textureLod(uEnv, R, 1.).rgb; c += env * (.05 + .5 * pow(1. - max(0., dot(N, V)), 4.)); vec3 q = o - normalize(vec3(-.34, .46, .82)); c += vec3(2.8) * smoothstep(.24, .16, length(q)); q = o - normalize(vec3(.30, -.26, .9)); c += vec3(.55) * smoothstep(.13, .06, length(q));
  gl_FragColor = vec4(haze(c, vP, distance(cameraPosition, vP)), 1.); }` });
  m.own = own; return m;
}

// Mercury and polished steel for the small things.
export function chromeMaterial(paint, tone = [1, 1, 1], o = {}) {
  const own = { uTone: { value: new Color(...tone) }, uWarm: { value: o.warm || 0 } };
  const m = new ShaderMaterial({ uniforms: { ...paint.u, ...own }, vertexShader: `varying vec3 vP, vN; void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uTone; uniform float uWarm; varying vec3 vP, vN;
${LIGHT}
void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float nv = max(0., dot(N, V)); vec3 e, d; lamp(vP, e, d); vec3 c = textureLod(uEnv, reflect(-V, N), .8).rgb * uTone * 1.25 * (.75 + .5 * pow(1. - nv, 3.)) + uTone * (e * .22 + .02);
  c += vec3(2.) * pow(max(0., dot(N, normalize(V + MOON))), 90.) + uTone * uWarm; gl_FragColor = vec4(haze(c, vP, distance(cameraPosition, vP)), 1.); }` });
  m.own = own; return m;
}
// Amethyst glass with light running round inside it.
export function glassMaterial(paint) {
  const own = { uPower: { value: 1 } };
  const m = new ShaderMaterial({ uniforms: { ...paint.u, ...own }, vertexShader: 'varying vec3 vP, vN, vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vL = position; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uPower; varying vec3 vP, vN, vL;
${LIGHT}
void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float nv = max(0., dot(N, V)), a = atan(vL.y, vL.x), run = .5 + .5 * sin(a * 3. - uTime * 5.), fine = .5 + .5 * sin(a * 23. + uTime * 3. + sin(a * 5.) * 2.);
  vec3 c = mix(vec3(.10, .012, .34), vec3(.42, .11, 1.25), pow(nv, 2.) * .55 + run * .35) * (.55 + .6 * uPower) + vec3(.9, .45, 2.0) * pow(run, 6.) * fine * uPower * .8; c += textureLod(uEnv, reflect(-V, N), .6).rgb * (.10 + .8 * pow(1. - nv, 3.)); c += vec3(2.4, 2., 3.) * pow(max(0., dot(N, normalize(V + vec3(-.3, .7, .5)))), 60.);
  gl_FragColor = vec4(haze(c, vP, distance(cameraPosition, vP) * .5), 1.); }` });
  m.own = own; return m;
}

// Dress an ordinary geometry in the attributes woodMaterial reads. kind: 1 bark, 2 cut wood, 3 moss, 4 glaze, 5 matt, 6 soft glow, 9 leaf.
export function dress(g, tone, kind, gloss = 0.2, glow = 0, shade = null) {
  if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, p = g.attributes.position, t = new Float32Array(n * 4), c = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const q = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1, k = Array.isArray(q) ? q : [q, q, q, 1]; for (let j = 0; j < 3; j++) t[i * 4 + j] = Math.sqrt(Math.max(0, tone[j] * k[j])); t[i * 4 + 3] = k[3] ?? 1; c[i * 4] = kind * 16 / 255; c[i * 4 + 1] = gloss; c[i * 4 + 2] = glow * (k[4] ?? 1); c[i * 4 + 3] = 0.31; }
  g.setAttribute('tint', new BufferAttribute(t, 4)); g.setAttribute('craft', new BufferAttribute(c, 4)); return g;
}


// The moon's own view of the wood. Still things are drawn into it only when Kiln has walked a few steps, so it costs almost nothing.
export function moonShade(paint, touch) {
  const size = touch ? 1024 : 2048, half = touch ? 24 : 30, rt = new WebGLRenderTarget(size, size, { depthBuffer: true }), t = new DepthTexture(size, size, UnsignedIntType); t.compareFunction = 515 /* less or equal */; t.minFilter = t.magFilter = LinearFilter; rt.depthTexture = t;
  const cam = new PerspectiveCamera(), box = new Scene(), dir = paint.u.uMoonDir.value, bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), last = new Vector3(1e9, 0, 0), at = new Vector3(); let dirty = false; cam.projectionMatrix.makeOrthographic(-half, half, half, -half, 1, 130); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const flat = new ShaderMaterial({ side: DoubleSide, vertexShader: 'void main(){ mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' }); flat.colorWrite = false;
  const leaf = new ShaderMaterial({ side: DoubleSide, uniforms: { uMap: { value: paint.leaves } }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D uMap; varying vec2 q; void main(){ if (texture2D(uMap, q).a < .45) discard; gl_FragColor = vec4(1.); }' }); leaf.colorWrite = false;
  paint.u.uShade.value = t; box.matrixWorldAutoUpdate = false;
  return { map: t, camera: cam, add(m, leaves) { let c; if (m.isInstancedMesh) { c = new InstancedMesh(m.geometry, flat, m.count); c.instanceMatrix = m.instanceMatrix; c.boundingSphere = m.boundingSphere; } else c = new Mesh(m.geometry, leaves ? leaf : flat); m.updateWorldMatrix(true, false); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); c.matrixWorld.copy(m.matrixWorld); box.add(c); },
    // Call each frame with where Kiln is; the drawing itself happens inside the next render.
    aim(x, y, z) { at.set(Math.round(x / 5) * 5, Math.round(y / 5) * 5, Math.round(z / 5) * 5); if (at.equals(last)) return; last.copy(at); cam.position.copy(at).addScaledVector(dir, 70); cam.lookAt(at); cam.updateMatrixWorld(); dirty = true; },
    draw(renderer) { if (!dirty) return; dirty = false; const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(box, cam); renderer.setRenderTarget(was); renderer.autoClear = auto; paint.u.uShadeM.value.multiplyMatrices(bias, cam.projectionMatrix).multiply(cam.matrixWorldInverse); paint.u.uShadeOn.value = 1; } };
}
