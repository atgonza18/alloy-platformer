// Sunspool Canyon's surfaces: carved sandstone, living sand, canvas with the sun behind it, copper, brass and enamel,
// desert plants, and one still shadow map that holds the whole canyon. Everything is made here, no image files.
import { Vector2, Vector3, Vector4, Matrix4, Color, DataTexture, DepthTexture, WebGLRenderTarget, ShaderMaterial, MeshLambertMaterial, MeshStandardMaterial, Scene, Camera, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RedFormat, UnsignedIntType, DoubleSide, FrontSide } from '../lib.js';
const { sin, cos, floor, max, min, abs, PI } = Math;

export const SUN = new Vector3(-0.60, 0.70, 0.36).normalize();
const SUNG = `vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)})`;
// tone linear colour, metal, rough, kind: 0 plain, 1 woven strips, 2 wound wire, 3 enamel under glass, 4 wood, 5 plain cloth
export const TONES = {
  brass: { tone: [0.86, 0.46, 0.115], metal: 1, rough: 0.30, kind: 0 },
  bronze: { tone: [0.52, 0.27, 0.085], metal: 1, rough: 0.42, kind: 0 },
  copper: { tone: [0.93, 0.30, 0.13], metal: 1, rough: 0.27, kind: 0 },
  weave: { tone: [0.88, 0.27, 0.12], metal: 1, rough: 0.34, kind: 1 },
  wire: { tone: [0.86, 0.10, 0.055], metal: 1, rough: 0.27, kind: 2 },
  teal: { tone: [0.006, 0.30, 0.235], metal: 0.15, rough: 0.30, kind: 3 },
  navy: { tone: [0.012, 0.055, 0.14], metal: 0.15, rough: 0.28, kind: 3 },
  cream: { tone: [0.80, 0.66, 0.44], metal: 0, rough: 0.35, kind: 3 },
  wood: { tone: [0.40, 0.185, 0.075], metal: 0, rough: 0.7, kind: 4 },
  iron: { tone: [0.12, 0.10, 0.13], metal: 1, rough: 0.45, kind: 0 },
  hole: { tone: [0.085, 0.030, 0.034], metal: 0, rough: 1, kind: 5 }
};
// Small plants and props bow out of the line between the camera and Kiln. Vertex stage: scale about the root by duck(root).
export const SEE = `uniform vec4 uSee; uniform vec2 uSeeY;
void seen(vec3 p){}
float duck(vec3 root){ if (uSee.w < .01) return 1.; vec3 k = uSee.xyz - cameraPosition, a = root - cameraPosition; float L = length(k); k /= L; float d = clamp(dot(a, k), 0., L), off = length(a - k * d); float line = 1. - smoothstep(1.0, 2.2, off + max(0., d - L + 1.9) * 2.5), close = 1. - smoothstep(2.0, 3.6, length(a)); return 1. - max(line, close) * uSee.w; }
`;
// Desert air: clear close by, then lavender far off, golden toward the sun, and warm dust lying on the sand.
export const HAZE = `uniform float uTime, uHush, uDawn, uSea;
vec3 haze(vec3 c, vec3 p, float d){ vec3 v = (p - cameraPosition) / max(d, .01); float s = max(0., dot(v, ${SUNG})), s2 = s * s; float f = 1. - exp(-pow(max(0., d - 60.) * .0031, 1.25)); vec3 far = mix(vec3(.40, .34, .66), vec3(.62, .46, .62), smoothstep(.12, -.10, v.y)); far = mix(far, vec3(1.25, .80, .46), s2 * .75);
  float low = exp(-max(0., p.y - uSea - 1.) * .16) * (1. - exp(-max(0., d - 26.) * .0085)); vec3 dust = mix(vec3(.86, .50, .36), vec3(1.5, .92, .50), s2);
  c = mix(c, far, f * .86); c = mix(c, dust, low * .50); return mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.07, .08, .22) + c * vec3(.10, .09, .16), uHush * .86); }
`;
// The still shadow of the whole canyon, clouds passing over it, and the colour of shade.
export const LIGHT = `uniform highp sampler2DShadow uShade; uniform highp mat4 uShadeM; uniform float uShadeOn; uniform sampler2D uGrain;
float sunlit(vec3 p, vec3 n){ float cl = smoothstep(.60, .40, texture2D(uGrain, (p.xz - p.y * vec2(.7, -.4)) * .0021 + uTime * .0006).a) * .34 + .66; if (uShadeOn < .5) return cl; vec3 q = (uShadeM * vec4(p + n * .22 + ${SUNG} * .10, 1.)).xyz; if (q.x < .001 || q.y < .001 || q.x > .999 || q.y > .999 || q.z > 1.) return cl; vec2 e = vec2(1.1, .62) / vec2(textureSize(uShade, 0)) * vec2(1., 1.); float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, s = 0.; vec2 r = vec2(cos(a), sin(a)); mat2 m = mat2(r.x, r.y, -r.y, r.x);
  s += texture(uShade, vec3(q.xy + m * vec2(.9, .2) * e, q.z)); s += texture(uShade, vec3(q.xy + m * vec2(-.3, .9) * e, q.z)); s += texture(uShade, vec3(q.xy + m * vec2(-.8, -.5) * e, q.z)); s += texture(uShade, vec3(q.xy + m * vec2(.5, -.8) * e, q.z)); return s * .25 * cl; }
uniform vec4 uLamp[4];
vec3 lamps(vec3 p, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uLamp[i].xyz - p; float l = dot(d, d); c += vec3(1.75, .74, .24) * uLamp[i].w * (.25 + .75 * max(0., dot(n, d) / sqrt(l + .01))) / (.5 + l * .11) * smoothstep(260., 60., l); } return c; }
vec3 shadeOf(vec3 n, float ao){ vec3 up = vec3(.36, .40, .98), side = vec3(.60, .41, .64), down = vec3(1.10, .54, .24); vec3 c = n.y > 0. ? mix(side, up, n.y) : mix(side, down, -n.y); c += vec3(.36, .15, .05) * max(0., -dot(n.xz, ${SUNG}.xz)) * (1. - abs(n.y)); return c * mix(vec3(.50, .26, .34), vec3(1.), ao) * ao; }
`;
export const OWN = ['uTime', 'uHush', 'uDawn', 'uSea', 'uShade', 'uShadeM', 'uShadeOn', 'uGrain', 'uSee', 'uSeeY', 'uHero', 'uHeroK', 'uHeroC', 'uDrain', 'uTrail', 'uFeet', 'uLamp'];

// 256 x 256, repeats. r soft bumps, gb their slope, a slow wide clouds
function grain() {
  const n = 256, layer = (cells, seed) => { let q = seed; const R = () => (q = q * 16807 % 2147483647) / 2147483647, t = Float32Array.from({ length: cells * cells }, R), a = new Float32Array(n * n), f = cells / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let u = x * f, v = y * f; const i = floor(u), j = floor(v), i1 = (i + 1) % cells, j1 = (j + 1) % cells; u -= i; v -= j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); a[y * n + x] = (t[j * cells + i] * (1 - u) + t[j * cells + i1] * u) * (1 - v) + (t[j1 * cells + i] * (1 - u) + t[j1 * cells + i1] * u) * v; } return a; };
  const L = [layer(8, 11), layer(16, 29), layer(32, 37), layer(64, 83), layer(128, 97)], W = [layer(3, 7), layer(7, 5), layer(17, 3)], h = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const r = 1 - abs(L[1][i] * 2 - 1); h[i] = L[0][i] * 0.24 + r * r * 0.26 + L[2][i] * 0.22 + L[3][i] * 0.16 + L[4][i] * 0.12; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, gx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], gy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], b = v => max(0, min(255, 127.5 + v)); d[i * 4] = max(0, min(255, h[i] * 255)); d[i * 4 + 1] = b(gx * 1100); d[i * 4 + 2] = b(gy * 1100); d[i * 4 + 3] = (W[0][i] * 0.5 + W[1][i] * 0.32 + W[2][i] * 0.18) * 255; }
  const t = new DataTexture(d, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export async function loadPaint(renderer, env) {
  const g = grain(), blank = new DataTexture(new Uint8Array(4), 2, 2, RedFormat); blank.needsUpdate = true;
  const u = { uTime: { value: 0 }, uHush: { value: 0 }, uDawn: { value: 0 }, uSea: { value: -6 }, uDrain: { value: 0 }, uGrain: { value: g }, uEnv: { value: env }, uShade: { value: null }, uShadeM: { value: new Matrix4() }, uShadeOn: { value: 0 }, uTrail: { value: blank }, uFeet: { value: new Vector4(0, 0, 0, 0) }, uLamp: { value: [0, 1, 2, 3].map(() => new Vector4(0, -999, 0, 0)) }, uHero: { value: new Vector3(0, -99, 0) }, uHeroK: { value: 0 }, uHeroC: { value: new Color(1.5, 0.62, 0.20) }, uSee: { value: new Vector4() }, uSeeY: { value: new Vector2(0, 1) } };
  const none = new DepthTexture(1, 1, UnsignedIntType); none.compareFunction = 515; none.needsUpdate = true; u.uShade.value = none; return { u, env, renderer, grain: g };
}
const bind = (s, paint, own) => { for (const k of OWN) s.uniforms[k] = paint.u[k]; Object.assign(s.uniforms, own); };

// A matte surface with our own light. o: key, attrs (vertex head), move (vertex body: may change transformed; set vWN), head, body (sets alb, Nb world normal, ao, glow), end
function matte(paint, o, extra = {}) {
  const m = new MeshLambertMaterial({ color: 0xffffff, vertexColors: !!o.colors, side: FrontSide, ...extra }), own = o.own || {}; m.own = own; m.customProgramCacheKey = () => 'sun7' + o.key; m.shadowSide = DoubleSide;
  m.onBeforeCompile = s => { bind(s, paint, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP, vWN; uniform float uTime, uDrain; ${o.attrs || ''}`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.norm || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wq; mat3 wr = mat3(modelMatrix);\n#ifdef USE_INSTANCING\nwr = wr * mat3(instanceMatrix);\n#endif\nvWN = wr * objectNormal; ${o.move || ''}\nwq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWP = (modelMatrix * wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP, vWN; ${SEE.split('float duck')[0]} ${HAZE} ${LIGHT} uniform vec3 uHero, uHeroC; uniform float uHeroK, uDrain; uniform sampler2D uTrail; uniform vec4 uFeet; vec3 alb, Nb, Ng, glow; float ao, dist, open; ${o.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nNg = normalize(vWN) * (gl_FrontFacing ? 1. : -1.); Nb = Ng; alb = diffuseColor.rgb; ao = 1.; glow = vec3(0.); dist = length(cameraPosition - vWP); open = 1.; ${o.body || ''}\ndiffuseColor.rgb = alb;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(Nb, 0.)).xyz);')
      .replace('#include <opaque_fragment>', `{ float lit = sunlit(vWP, Ng); vec3 Vw = (cameraPosition - vWP) / dist, h = uHero - vWP; outgoingLight = reflectedLight.directDiffuse * lit * mix(1., ao, .35) + alb * (shadeOf(Nb, ao) + lamps(vWP, Nb) * ao) + vec3(.030, .022, .070) * ao * (.6 + .4 * Nb.y) + glow + alb * uHeroC * uHeroK / (.4 + dot(h, h)); ${o.end || ''} outgoingLight = haze(outgoingLight, vWP, dist); }\n#include <opaque_fragment>`).replace('#include <fog_fragment>', ''); };
  return m;
}

// --- Sandstone. attribute rock: x bed (metres through the layers, may follow an arch), y openness, z sand dust on it, w paler or redder
export function rockMaterial(paint, o = {}) {
  return matte(paint, { key: 'rock' + (o.far ? 'far' : ''), attrs: 'attribute vec4 rock; varying vec4 vRock;', move: `vRock = rock; ${o.far ? 'transformed.x += sin(position.y * .5 + uTime * 1.6 + position.z * .03) * .10 * smoothstep(60., 10., position.y - 0.);' : ''}`, head: `varying vec4 vRock; float hsh(float n){ return fract(sin(n * 91.7) * 4375.85); }
vec4 tri(float k, vec3 w, vec3 q){ return texture2D(uGrain, q.zy * k) * w.x + texture2D(uGrain, q.xz * k + .31) * w.y + texture2D(uGrain, q.xy * k + .67) * w.z; }
vec3 triN(float k, vec3 w, vec3 q){ vec2 a = texture2D(uGrain, q.zy * k).gb - .5, b = texture2D(uGrain, q.xz * k + .31).gb - .5, c = texture2D(uGrain, q.xy * k + .67).gb - .5; return vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.x, c.y, 0.) * w.z; }`,
    body: `{ vec3 w = pow(abs(Ng), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vWP; vec4 big = tri(.031, w, q), mid = tri(.17, w, q); float top = smoothstep(.62, .92, Ng.y), bed = vRock.x + (big.a - .5) * 2.6 + (mid.r - .5) * .34, fw = fwidth(bed);
  // Beds: thick courses with a dark seam under each, thin lines inside them
  float b1 = bed * .62, k1 = floor(b1), f1 = fract(b1), h1 = hsh(k1), b2 = bed * 2.7 + h1 * 3., k2 = floor(b2), f2 = fract(b2), h2 = hsh(k2 + 7.); float s1 = 1. - smoothstep(.12, .7, fw * .62), s2 = 1. - smoothstep(.10, .55, fw * 2.7), wall = 1. - top;
  vec3 red = vec3(.60, .185, .075), deep = vec3(.42, .098, .050), pale = vec3(.84, .40, .19), dusty = vec3(.88, .50, .22);
  alb = mix(red, deep, smoothstep(.55, .95, hsh(k1 + 3.)) * .75); alb = mix(alb, pale, smoothstep(.45, .98, h1) * .62); alb = mix(alb, pale, (h2 - .5) * .42 * s2 * wall + .05); alb *= 1. + (big.a - .5) * .75 + (mid.r - .5) * .50; alb = mix(alb, vec3(.30, .085, .10), smoothstep(.56, .78, big.r) * .30 * wall); alb *= mix(vec3(.86, .74, .74), vec3(1.10, 1.12, 1.10), vRock.w);
  float keep = smoothstep(.34, .60, mid.a * .5 + big.r * .6), seam = smoothstep(.085, .0, f1) * s1 * wall * keep, line = smoothstep(.20, .0, f2) * s2 * wall * (.35 + .65 * h2); alb *= 1. - .40 * seam; alb *= 1. - .20 * line;
  // Upright cracks and rain-washed streaks
  float crack = 0.; alb *= 1. - .20 * smoothstep(.50, .75, texture2D(uGrain, vec2((q.x + q.z) * .11, q.y * .012)).a) * wall;
  float foot = smoothstep(uSea + 5.5, uSea + .4, vWP.y); alb = mix(alb, dusty * .9, foot * smoothstep(.2, .7, mid.r + big.a * .4) * .7); float sandy = max(vRock.z, top * .80) * smoothstep(.25, .62, mid.r * .6 + big.a * .55 + top * .16); alb = mix(alb, dusty * (.86 + .36 * mid.r), sandy * .78);
  float hol = 1.; if (top > .01) { vec4 pa = texture2D(uGrain, mat2(.8, .6, -.6, .8) * q.xz * .043 + .2), pb = texture2D(uGrain, mat2(.6, .8, -.8, .6) * q.xz * .37); pb = mix(pb, texture2D(uGrain, mat2(.96, -.28, .28, .96) * q.xz * .83), .45); float lay = smoothstep(.36, .60, pa.a * .8 + texture2D(uGrain, q.xz * .019).r * .22 + (pb.r - .5) * .16), cr = 0.; vec3 slab = mix(vec3(.80, .370, .155), vec3(.72, .285, .115), pb.a) * (.86 + .30 * pb.r); slab *= 1. - .38 * cr * (1. - lay); alb = mix(alb, mix(slab, dusty * (.92 + .3 * pb.r), lay * .85), top); hol = 1. - .35 * cr * (1. - lay) * top - .18 * smoothstep(.0, .5, lay) * (1. - lay) * 4. * .25 * top; }
  ao = hol * vRock.y * (1. - .42 * seam) * (1. - .22 * line) * (1. - .4 * crack);
  vec2 bg = vec2(0.); if (vRock.w > .9) { float cy = vWP.y * 1.05, row = floor(cy), al = abs(Ng.x) > abs(Ng.z) ? q.z : q.x, cx = al * .52 + .5 * mod(row, 2.) + hsh(row) * .2, col = floor(cx); vec2 f = vec2(fract(cx), fract(cy)), e = min(f, 1. - f) / vec2(.52, 1.05), px = vec2(fwidth(cx), fwidth(cy)); float s = (1. - smoothstep(.15, .6, max(px.x, px.y))) * wall, m = 1. - smoothstep(.02, .06 + px.y, min(e.x, e.y)); alb = mix(alb, mix(vec3(.80, .40, .19), vec3(.90, .55, .29), hsh(row * 13. + col)) * (.78 + .44 * mid.r), .72 * wall); alb *= 1. - .32 * m * s; ao *= 1. - .2 * m * s; bg = vec2(f.x < .5 ? -1. : 1., f.y < .5 ? -1. : 1.) * (1. - smoothstep(.03, .15, e)) * s; seam = line = 0.; s1 *= .15; s2 *= .15; }
  // Slope of all that: round shoulders on each course, noise from chips to boulders
  vec3 g = triN(.17, w, q) * mix(1.15, .5, top) + triN(.055, w, q) * .9 * wall + triN(.9, w, q + 3.) * mix(.62, .3, top) * smoothstep(34., 8., dist)${o.far ? '' : ' + triN(4.2, w, q) * .34 * smoothstep(9., 2., dist)'}; vec3 px = dFdx(vWP), py = dFdy(vWP), r1 = cross(py, Ng), r2 = cross(Ng, px); float det = dot(px, r1), bx = dFdx(vRock.x), by = dFdy(vRock.x); vec3 gb = sign(det) * (bx * r1 + by * r2) / max(abs(det), 1e-7); gb *= min(1., 1.6 / max(length(gb), .01));
  float d1 = (f1 < .085 ? 1.5 * keep : -(f1 - .42) * .8) * s1, d2 = (f2 < .2 ? 1. : -(f2 - .5) * .8) * s2 * (.4 + .6 * h2); g += gb * (d1 * .62 + d2 * .52) * wall; g += (abs(Ng.x) > abs(Ng.z) ? vec3(0., bg.y, bg.x) : vec3(bg.x, bg.y, 0.)) * -.5 * -1.; g -= Ng * dot(g, Ng); Nb = normalize(Ng - g * mix(1., .55, top)); }`,
    end: `outgoingLight += alb * alb * vec3(1.5, .62, .28) * lit * smoothstep(.30, .02, abs(dot(Nb, ${SUNG}) - .06)) * .30; outgoingLight += vec3(.34, .30, .55) * alb * pow(1. - max(0., dot(Vw, Nb)), 3.) * ao * .8;` }, { side: o.side ?? FrontSide });
}

// --- Sand. attributes: low (y after the drain, middle), slope (nx, nz before; nx, nz after)
export function sandMaterial(paint) {
  return matte(paint, { key: 'sand', attrs: 'attribute float low; attribute vec4 slope;', norm: 'vec2 sl = mix(slope.xy, slope.zw, uDrain); objectNormal = normalize(vec3(sl.x, 1., sl.y));', move: 'transformed.y = mix(position.y, low, uDrain);',
    body: `{ vec2 p = vWP.xz; vec4 a = texture2D(uGrain, p * .013), b = texture2D(uGrain, p * .061 + .4); float steep = length(vWN.xz) / max(vWN.y, .01), lee = smoothstep(.02, .30, dot(vWN.xz, vec2(.86, -.5)) / max(vWN.y, .01)); alb = mix(vec3(.80, .400, .120), vec3(.92, .53, .195), a.a * .8 + b.r * .3); alb = mix(alb, vec3(.78, .33, .11), smoothstep(.5, .8, b.a) * .35);
  // Two sizes of ripple run across the wind; the small ones only near the eye
  vec2 wd = normalize(vec2(.86 + (a.r - .5) * .9, -.5 + (a.a - .5) * 1.1)); float ph = dot(p, vec2(.86, -.5)) + (a.a - .5) * 9. + (b.a - .5) * 1.1 + (b.r - .5) * .22, calm = smoothstep(.30, .62, texture2D(uGrain, p * .021 + .7).a + .16); float fw = fwidth(ph); vec2 g = vec2(0.); float tone = 0.;
  { float k = 8.6, x = ph * k, s = 1. - smoothstep(.6, 2.6, fw * k), c = cos(x + .55 * sin(x)); g += wd * c * .36 * s * calm; tone += sin(x + .5 * sin(x)) * s * calm * .07; }
  { float k = 2.6, x = ph * k + (b.r - .5) * .9, s = 1. - smoothstep(.6, 2.6, fw * k), c = cos(x + .7 * sin(x)); g += wd * c * .15 * s; tone += sin(x + .7 * sin(x)) * s * .022; }
  { float x = ph * .42 + .9 * sin(dot(p, vec2(.5, .86)) * .11 + a.r * 4.) + a.a * 2., f = fract(x), s = 1. - smoothstep(.3, 1., fwidth(x)), w0 = .5 + .5 * smoothstep(.35, .65, a.a); float up = smoothstep(.0, .70, f) * (1. - smoothstep(.70, .76, f)), down = smoothstep(.70, .75, f) * (1. - smoothstep(.93, 1., f)); g += wd * (up * .17 - down * .52) * s * w0; tone += (smoothstep(.60, .70, f) * (1. - smoothstep(.70, .73, f)) * .20 - down * .10) * s * w0; g *= 1. - .5 * down * s; }
  g *= 1. - .75 * lee; g += (b.gb - .5) * .32 + (texture2D(uGrain, p * .55).gb - .5) * .20 * smoothstep(26., 6., dist); g += (texture2D(uGrain, p * 3.1).gb - .5) * .30 * smoothstep(7., 1.5, dist);
  // Where he has walked
  float near = smoothstep(25., 21., length(p - uFeet.xz)); if (near > 0.) { vec2 t = p * ${(1 / 51.2).toFixed(8)}; float e = ${(1 / 256).toFixed(8)}, h0 = texture2D(uTrail, t).r, hx = texture2D(uTrail, t + vec2(e, 0.)).r - texture2D(uTrail, t - vec2(e, 0.)).r, hz = texture2D(uTrail, t + vec2(0., e)).r - texture2D(uTrail, t - vec2(0., e)).r; g = mix(g, vec2(0.), min(1., h0 * 1.6) * near); g -= vec2(hx, hz) * 1.5 * near; ao *= 1. - .42 * h0 * near; alb *= 1. - .16 * h0 * near; }
  // Sand on the move: pale snakes that run low over the ground with the wind
  float wq = dot(p, vec2(.86, -.5)), wr = dot(p, vec2(.5, .86)); float sn = texture2D(uGrain, vec2(wq * .010 - uTime * .085, wr * .055 + a.r * .16)).r * texture2D(uGrain, vec2(wq * .031 - uTime * .21, wr * .15)).a; sn = smoothstep(.27, .46, sn) * smoothstep(3., 12., dist) * (1. - lee * .6); alb = mix(alb, vec3(.98, .70, .40), sn * .34); g *= 1. - sn * .45;
  alb *= 1. + tone; alb *= mix(vec3(1.), vec3(.94, .82, .78), lee * .55); Nb = normalize(Ng + vec3(-g.x, 0., -g.y)); ao *= .96; }`,
    end: `{ float back = max(0., dot(-Vw, ${SUNG})); outgoingLight += alb * vec3(1.5, .95, .5) * lit * pow(1. - max(0., dot(Vw, Nb)), 4.) * (.25 + back) * .55; vec3 H = normalize(Vw + ${SUNG}); float px = max(dist * .0022, .006); vec2 c = vWP.xz / (.028 * exp2(floor(log2(max(px * 60., 1.))))); vec2 ic = floor(c); vec3 r = fract(sin(vec3(dot(ic, vec2(127.1, 311.7)), dot(ic, vec2(269.5, 183.3)), dot(ic, vec2(419.2, 371.9)))) * 43758.5) - .5; vec3 n = normalize(Nb + r * 1.5); float sp = smoothstep(.988, .999, dot(n, H)) * smoothstep(.45, .1, length(fract(c) - .5)) * step(.12, r.z); outgoingLight += vec3(3.6, 2.9, 1.9) * sp * lit * smoothstep(50., 12., dist); outgoingLight += alb * vec3(1., .8, .5) * pow(max(0., dot(Nb, H)), 26.) * .30 * lit; }` });
}

// --- Canvas. uv in metres of cloth; sways with attribute-free waves. o.tone, o.sway metres, o.trim gold edge from uv2-like attribute edge (0 at the hem)
export function canvasMaterial(paint, o = {}) {
  const own = { uCloth: { value: new Color(...(o.tone || [0.012, 0.38, 0.36])) }, uSway: { value: o.sway ?? 0.12 } };
  return matte(paint, { key: 'cloth' + (o.colors ? 'c' : ''), colors: o.colors, own, attrs: 'uniform float uSway; attribute float hem; varying vec3 vCl;', move: 'vCl = vec3(uv, hem); { vec3 w0 = (modelMatrix * vec4(position, 1.)).xyz; float e = min(1., hem * .45); transformed += objectNormal * uSway * e * (sin(uTime * 1.3 + w0.x * .28 + w0.z * .22) + .45 * sin(uTime * 2.9 + w0.x * .9 - w0.z * .5 + w0.y * .4)); }',
    head: 'varying vec3 vCl; uniform vec3 uCloth;',
    body: `{ vec2 q = vCl.xy; vec4 a = texture2D(uGrain, q * .08), f = texture2D(uGrain, q * vec2(.9, .09)), f2 = texture2D(uGrain, q * vec2(.10, .95) + .3); alb = ${o.colors ? 'diffuseColor.rgb' : 'uCloth'}; float s = 1. - smoothstep(4., 16., dist); alb *= .86 + .30 * f.r + .26 * (f2.r - .3); alb *= 1. + (a.a - .5) * .5; vec2 wv = sin(q * 62.8); alb *= 1. + .10 * wv.x * wv.y * s; alb = mix(alb, alb * vec3(1.9, 1.25, 1.1) + .015, smoothstep(.55, .85, a.a) * .35);
  float sx = abs(fract(q.x / 2.4) - .5) * 2.4, seam = smoothstep(.09, .06, sx); alb *= 1. - .32 * seam; float st = smoothstep(.10, .085, abs(sx - .0)) * smoothstep(.2, .35, abs(fract(q.y * 5.) - .5)); float hemd = smoothstep(.34, .30, vCl.z); alb = mix(alb, vec3(.80, .40, .10) * (.7 + .5 * f.r), hemd * .9); alb *= 1. - .5 * smoothstep(.05, .0, abs(vCl.z - .33)); vec3 g = vec3((f.g - .5), (a.g - .5) * .8, (f2.b - .5)) * .30; Nb = normalize(Ng - g); open = 1. - .7 * hemd; }`,
    end: `{ float thru = max(0., -dot(Nb, ${SUNG})); float lit2 = sunlit(vWP, -Ng); outgoingLight += (sqrt(alb) * .30 + alb) * alb * vec3(3.4, 3.0, 2.2) * thru * lit2 * open * 2.2; outgoingLight += alb * vec3(.4, .5, .5) * .25; }` }, { side: DoubleSide });
}

// --- Flowers and desert grass, instanced: vertex colours, sway, duck(), light through the petals. attribute kindl: 1 petal, 0 leaf
export function plantMaterial(paint) {
  return matte(paint, { key: 'plant', colors: true, attrs: SEE + 'varying float vH, vHu;', move: `{ vH = position.y; vHu = 0.;
#ifdef USE_INSTANCING
vec3 rt = instanceMatrix[3].xyz; float k = duck(rt), b = position.y * position.y; vHu = fract(sin(dot(rt.xz, vec2(12.99, 78.2))) * 437.5) - .5; float gs = sin(uTime * 1.9 + rt.x * .35 + rt.z * .22) + .5 * sin(uTime * 4.3 + rt.x * 1.3 + position.x * 2.); transformed *= k; transformed.xz += b * vec2(.14, -.08) * (gs + .8) * k;
#endif
}`, head: 'varying float vH, vHu;', body: 'alb *= vec3(1. + .4 * vHu, 1. - .25 * vHu, 1. + .3 * vHu); ao = .62 + .5 * smoothstep(0., .4, vH); Nb = normalize(Ng * .7 + vec3(0., .8, 0.) + vec3(-.60, .70, .36) * .4);', end: `outgoingLight += alb * vec3(1.5, 1.2, .7) * max(0., -dot(Ng, ${SUNG})) * lit * .9;` }, { side: DoubleSide });
}

// --- Copper, brass, bronze, enamel, woven copper, wound wire, wood. Colour every piece with tint(geometry, TONES.x)
// o: colors (tint() used, default true) or tone, metal, rough, kind; glow; side
export function metalMaterial(paint, o = {}) {
  const tinted = !o.tone, own = { uFin: { value: new Vector3(o.metal ?? 1, o.rough ?? 0.3, o.kind ?? 0) }, uGlow: { value: o.glow || 0 }, uGlowC: { value: new Color(...(o.glowColor || o.tone || [1, 0.4, 0.1])) }, uFlash: { value: 0 } };
  const m = new MeshStandardMaterial({ color: tinted ? 0xffffff : new Color(...o.tone), vertexColors: tinted, metalness: 1, roughness: 1, envMap: paint.env, envMapIntensity: 0.9, side: o.side ?? FrontSide }); m.own = own; m.customProgramCacheKey = () => 'sun7metal' + tinted; m.shadowSide = DoubleSide;
  m.onBeforeCompile = s => { bind(s, paint, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${tinted ? 'attribute vec3 finish;' : ''} varying vec3 vWP, vWN, vLP, vLN, vFin;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vLP = position; vLN = normal; vFin = ${tinted ? 'finish' : 'vec3(0.)'}; vec4 wq = vec4(transformed, 1.); mat3 wr = mat3(modelMatrix);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq; wr = wr * mat3(instanceMatrix);\n#endif\nvWP = (modelMatrix * wq).xyz; vWN = wr * normal; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP, vWN, vLP, vLN, vFin; ${SEE.split('float duck')[0]} ${HAZE} ${LIGHT} uniform vec3 uFin, uGlowC, uHero, uHeroC; uniform float uGlow, uFlash, uHeroK; float hash1(float n){ return fract(sin(n * 91.7) * 4375.85); } vec3 fin, Ng, slp; vec4 g1, g2; float dist, lit;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ fin = ${tinted ? 'vFin' : 'uFin'}; dist = length(cameraPosition - vWP); Ng = normalize(vWN) * (gl_FrontFacing ? 1. : -1.); vec3 a = abs(vLN); vec2 q = a.y > a.x && a.y > a.z ? vLP.xz : a.x > a.z ? vLP.zy : vLP.xy; g1 = texture2D(uGrain, q * .23); g2 = texture2D(uGrain, q * 1.3 + .2); vec3 up = vec3(0., 1., 0.); slp = vec3(0.); lit = sunlit(vWP, Ng); vec2 gr = (g2.gb - .5) * .05 + (g1.gb - .5) * .12;
  if (fin.z < .5) { diffuseColor.rgb *= .90 + .22 * g1.r; float age = smoothstep(.52, .78, g1.a * .7 + g2.r * .35); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .55, .60), age * .5); fin.y += age * .16 + (g2.r - .45) * .16; }
  else if (fin.z < 1.5) { vec2 p = q * 2.3; p = vec2(p.x + p.y, p.x - p.y) * .7071; vec2 c = floor(p), f = fract(p) - .5; bool o = mod(c.x + c.y, 2.) > .5; if (o) f = f.yx; float e = .5 - max(abs(f.x), abs(f.y)), bend = f.x * 1.6; gr += (o ? vec2(.7071, -.7071) : vec2(.7071, .7071)) * bend * .9 + (o ? vec2(.7071, .7071) : vec2(.7071, -.7071)) * f.y * .5; diffuseColor.rgb *= mix(.16, 1., smoothstep(.0, .13, e)) * (.75 + .4 * fract(sin(dot(c, vec2(12.9, 78.2))) * 437.)); fin.y = .30 + .1 * g2.r; fin.x *= smoothstep(.0, .1, e); }
  else if (fin.z < 2.5) { float w = vLP.y * 7.5 + g1.r * .5, f = fract(w) - .5, s = 1. - smoothstep(.3, 1.2, fwidth(w)); gr = vec2(0.); diffuseColor.rgb *= mix(1., 1. - 3.2 * f * f, s) * (.8 + .5 * fract(sin(floor(w) * 91.7) * 437.) * s + .2 * (1. - s)); Ng = normalize(Ng + mat3(1.) * vec3(0., f * 1.5 * s, 0.)); }
  else if (fin.z < 3.5) { vec2 mo = q * 7.; vec2 mf = abs(fract(mo) - .5); float ms = 1. - smoothstep(.2, .9, length(fwidth(mo))); diffuseColor.rgb *= mix(1., (.70 + .55 * fract(sin(dot(floor(mo), vec2(12.9, 78.2))) * 437.)) * (1. - .55 * smoothstep(.40, .48, max(mf.x, mf.y))), ms); diffuseColor.rgb *= .75 + .6 * g1.a; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.4, 1.5, 1.7) + .01, smoothstep(.4, .8, g2.a) * .5); gr *= .25; }
  else if (fin.z < 4.5) { vec2 wq = a.y > .7 ? q : q.xy; bool up2 = a.y < .7; vec2 pq = up2 ? (a.x > a.z ? vec2(q.x, q.y) : q) : q; float px = pq.x * 2.2, pf = fract(px), w = texture2D(uGrain, vec2(pq.x * 1.7 + floor(px) * .37, pq.y * .05 + hash1(floor(px)))).r; diffuseColor.rgb *= (.55 + .9 * w) * (.75 + .5 * hash1(floor(px) + 4.)) * mix(1., smoothstep(.0, .07, min(pf, 1. - pf)) * .75 + .25, 1. - smoothstep(.2, .8, fwidth(px))); }
  slp = vec3(a.y > a.x && a.y > a.z ? vec3(gr.x, 0., gr.y) : a.x > a.z ? vec3(0., gr.y, gr.x) : vec3(gr, 0.)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(fin.y, .14, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(fin.x, 0., 1.);')
      .replace('#include <normal_fragment_maps>', '{ vec3 N2 = normalize(Ng - slp); normal = normalize((viewMatrix * vec4(N2, 0.)).xyz); }')
      .replace('#include <opaque_fragment>', `{ vec3 Nw = inverseTransformDirection(normal, viewMatrix), Vw = (cameraPosition - vWP) / dist, h = uHero - vWP; vec3 dir = (reflectedLight.directDiffuse + reflectedLight.directSpecular) * lit; outgoingLight = dir + reflectedLight.indirectSpecular * mix(vec3(.62, .60, .78), vec3(1.), lit) * (fin.z > 2.5 && fin.z < 3.5 ? .3 : .75) + diffuseColor.rgb * fin.x * (.55 * lit * max(0., dot(Nw, ${SUNG})) + .10) + diffuseColor.rgb * (1. - fin.x) * (shadeOf(Nw, 1.) + lamps(vWP, Nw)) + diffuseColor.rgb * fin.x * lamps(vWP, Nw) * .8;
  // The sky and the sand in it: a bright band where the horizon lies, hot sand below
  vec3 R = reflect(-Vw, Nw); float hz = exp(-R.y * R.y * 30.); vec3 en = mix(vec3(.46, .44, .66), vec3(1.0, .50, .20), smoothstep(.06, -.10, R.y)) + vec3(1.0, .82, .6) * hz * .7; outgoingLight += diffuseColor.rgb * fin.x * en * (.30 + .30 * lit) * (1. - fin.y * .5); vec3 q = R - ${SUNG}; float gd = dot(q, q); outgoingLight += mix(vec3(1.), diffuseColor.rgb, fin.x) * vec3(1.8, 1.4, .9) * (exp(-gd * 9.) * .35 * fin.x + exp(-gd * 90.) * 1.6 * (1.1 - fin.y)) * lit;
  if (fin.z > 2.5 && fin.z < 3.5) { float fr = .03 + .22 * pow(1. - max(0., dot(Vw, Ng)), 5.); outgoingLight += en * fr + vec3(3.) * exp(-gd * 600.) * lit; }
  outgoingLight += diffuseColor.rgb * uHeroC * uHeroK / (.4 + dot(h, h)) + uGlowC * uGlow; outgoingLight = mix(outgoingLight, vec3(3., 2.7, 2.2), uFlash); outgoingLight = haze(outgoingLight, vWP, dist); }\n#include <opaque_fragment>`).replace('#include <fog_fragment>', ''); };
  return m;
}
export const foilMaterial = metalMaterial;

// --- Falling sand. uv.x across, uv.y down from the lip 0..1; own uTall metres, uWide metres. It parts round Kiln.
export function fallMaterial(paint, o = {}) {
  const own = { uTall: { value: o.tall || 20 }, uWide: { value: o.wide || 5 }, uSeed: { value: o.seed || 0 }, uThick: { value: o.thick ?? 1 } };
  const U = {}; for (const k of OWN) U[k] = paint.u[k]; Object.assign(U, own);
  const m = new ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: 'uniform float uTime, uSeed; varying vec2 vUv; varying vec3 vWP; void main(){ vUv = uv; vec3 p = position; p.x += uv.y * .22 * sin(uv.y * 17. - uTime * 3.1 + uv.x * 14. + uSeed); p.z += uv.y * .35 * sin(uv.x * 11. + uv.y * 7. - uTime * 1.4 + uSeed); vec4 w = modelMatrix * vec4(p, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vWP; uniform float uTall, uWide, uSeed, uThick; ${SEE.split('float duck')[0]} ${HAZE} ${LIGHT}
void main(){ float y = vUv.y * uTall, x = (vUv.x - .5) * uWide, v = sqrt(y + .6), dist = length(cameraPosition - vWP); vec4 a = texture2D(uGrain, vec2(x * .10 + uSeed, v * .16 - uTime * .30)), b = texture2D(uGrain, vec2(x * .37 + uSeed * 2. + a.r * .02, v * .34 - uTime * .62)), c = texture2D(uGrain, vec2(x * 1.3, v * .8 - uTime * 1.5));
  float st = a.r * .55 + b.r * .55 + (c.r - .4) * .30 * smoothstep(40., 8., dist), col = texture2D(uGrain, vec2(x * .045 + uSeed, .3 + uTime * .004)).a; float d = smoothstep(.34, .86, st + (col - .5) * .9 + .10); float e = min(vUv.x, 1. - vUv.x) * uWide; d *= smoothstep(0., .9, e + (a.r - .5) * 1.2); d *= smoothstep(0., .02, vUv.y + (b.r - .4) * .02); d = mix(d, d * .7 + .12, smoothstep(.75, 1., vUv.y)); d *= 1. - smoothstep(.93, 1., vUv.y);
  vec3 k = vWP - uSee.xyz; float part = smoothstep(.7, 2.0, length(vec3(k.x, max(0., k.y - .6) * .35, k.z)) + (b.r - .5) * .5); d *= mix(1., part, uSee.w) * smoothstep(4., 13., dist);
  float lit = sunlit(vWP, vec3(0.)); vec3 V = (vWP - cameraPosition) / dist; float s = pow(max(0., dot(V, ${SUNG})), 3.); vec3 col2 = mix(vec3(.74, .43, .30) * (.45 + .95 * st), vec3(1.50, .88, .36) * (.62 + .75 * st), lit) + vec3(1.6, 1., .5) * s * lit; gl_FragColor = vec4(haze(col2, vWP, dist), min(.94, d * uThick)); }` }); m.own = own; return m;
}

// --- The still shadow map: one long picture of the canyon from the sun. Drawn again only when something says so.
export function stillShade(paint, touch, box) { // box {x, y0, y1, z0, z1}: half width and lengths it must hold
  const W = touch ? 1024 : 2048, H = touch ? 2048 : 4096, rt = new WebGLRenderTarget(W, H, { depthBuffer: true }), t = new DepthTexture(W, H, UnsignedIntType); t.compareFunction = 515; t.minFilter = t.magFilter = LinearFilter; rt.depthTexture = t;
  const cam = new Camera(), scene = new Scene(), at = new Vector3(0, (box.y0 + box.y1) / 2, (box.z0 + box.z1) / 2), V = new Matrix4().lookAt(at.clone().addScaledVector(SUN, 300), at, new Vector3(0, 0, -1)).setPosition(at.clone().addScaledVector(SUN, 300)); cam.matrixAutoUpdate = false; cam.matrix.copy(V); cam.matrixWorld.copy(V); cam.matrixWorldInverse.copy(V).invert();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; const v = new Vector3(); for (const x of [-box.x, box.x]) for (const y of [box.y0, box.y1]) for (const z of [box.z0, box.z1]) { v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); x0 = min(x0, v.x); x1 = max(x1, v.x); y0 = min(y0, v.y); y1 = max(y1, v.y); z0 = min(z0, -v.z); z1 = max(z1, -v.z); }
  cam.projectionMatrix.makeOrthographic(x0, x1, y1, y0, z0 - 5, z1 + 5); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); scene.matrixWorldAutoUpdate = false;
  const flat = new ShaderMaterial({ side: DoubleSide, uniforms: { uDrain: paint.u.uDrain }, vertexShader: 'void main(){ mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' }); flat.colorWrite = false; const pairs = []; let dirty = true;
  paint.u.uShade.value = t; paint.u.uShadeM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  return { camera: cam, add(m) { const c = m.isInstancedMesh ? new InstancedMesh(m.geometry, flat, m.count) : new Mesh(m.geometry, flat); if (m.isInstancedMesh) c.instanceMatrix = m.instanceMatrix; c.frustumCulled = false; c.matrixAutoUpdate = false; pairs.push([m, c]); scene.add(c); }, touch() { dirty = true; },
    draw(renderer) { if (!dirty) return; dirty = false; for (const [m, c] of pairs) { let q = m, on = true; while (q) { if (!q.visible && !q.userData.far) on = false; q = q.parent; } c.visible = on; m.updateWorldMatrix(true, false); c.matrixWorld.copy(m.matrixWorld); } const was = renderer.getRenderTarget(), auto = renderer.autoClear, up = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = up; paint.u.uShadeOn.value = 1; }, dispose() { rt.dispose(); t.dispose(); flat.dispose(); } };
}

// --- Geometry helpers for metal pieces
export function tint(g, t, shade = 1) { const n = g.attributes.position.count, put = (name, v) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(v, i * 3); g.setAttribute(name, new BufferAttribute(a, 3)); }; put('color', t.tone.map(x => x * shade)); put('finish', [t.metal ?? 0, t.rough ?? 0.5, t.kind ?? 0]); return g; }
export const soft = g => g.index ? g.toNonIndexed() : g;
export function join(list) { list = list.map(soft); const g = new BufferGeometry(), first = list[0].attributes; for (const k in first) { if (!list.every(q => q.attributes[k])) continue; const z = first[k].itemSize, a = new Float32Array(list.reduce((s, q) => s + q.attributes[k].count * z, 0)); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new BufferAttribute(a, z)); } g.computeBoundingSphere(); return g; }
