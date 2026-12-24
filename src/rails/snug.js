// Inside light. One material for everything solid in a carriage's room: its own lamps, sunlight that falls through the windows as moving patches,
// soft corners, Kiln's shadow, and a hole that opens towards the lens. Plus glass, light shafts and the closed window panes. Used by cars.js and inside.js.
import { Vector2, Vector3, Vector4, Color, ShaderMaterial, DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, DoubleSide, FrontSide, AdditiveBlending } from '../lib.js';
import { bend, BEND } from './bend.js';
const { max, min, floor } = Math;
// kinds 0..11 as in paint.js (0 metal, 1 cloth, 2 cord, 3 lacquer, 4 wood, 5 plain, 6 wall paper, 7 light: rough = strength, metal = blink, 8 plank floor, 9 chequered tiles, 10 carpet, 11 damask), then 12 leaf, 13 ice, 14 snow, 15 jelly and gems, 16 book spines, 17 brick, 18 water (moves), 19 screen of stars
const t = (r, g, b, kind = 5, rough = 0.7, metal = 0) => ({ tone: [r, g, b], metal, rough, kind });
export const S = {
  gold: t(1.0, 0.60, 0.20, 0, 0.24, 1), brass: t(0.86, 0.50, 0.17, 0, 0.28, 1), copper: t(0.86, 0.30, 0.13, 0, 0.3, 1), iron: t(0.10, 0.10, 0.13, 0, 0.5, 1), steel: t(0.62, 0.64, 0.70, 0, 0.22, 1),
  cherry: t(0.50, 0.018, 0.028, 3, 0.2), pine: t(0.014, 0.16, 0.085, 3, 0.2), navy: t(0.016, 0.035, 0.17, 3, 0.25), cream: t(0.84, 0.70, 0.46, 3, 0.35), teal: t(0.012, 0.22, 0.25, 3, 0.2), plum: t(0.17, 0.020, 0.12, 3, 0.25), rose: t(0.72, 0.16, 0.18, 3, 0.3), mint: t(0.26, 0.60, 0.42, 3, 0.35), sky: t(0.16, 0.42, 0.78, 3, 0.35), sun: t(0.95, 0.52, 0.07, 3, 0.3), white: t(0.86, 0.84, 0.80, 3, 0.25), black: t(0.022, 0.018, 0.026, 3, 0.15),
  walnut: t(0.17, 0.066, 0.030, 4, 0.5), oak: t(0.42, 0.21, 0.088, 4, 0.6), pale: t(0.64, 0.42, 0.22, 4, 0.7), mahogany: t(0.27, 0.072, 0.032, 4, 0.4), planks: t(0.34, 0.16, 0.065, 8, 0.4), dark: t(0.12, 0.052, 0.028, 8, 0.35),
  red: t(0.42, 0.020, 0.030, 1, 0.9), green: t(0.030, 0.19, 0.09, 1, 0.9), blue: t(0.030, 0.075, 0.34, 1, 0.9), violet: t(0.16, 0.05, 0.34, 1, 0.9), pink: t(0.78, 0.26, 0.32, 1, 0.9), linen: t(0.80, 0.74, 0.62, 1, 0.9), ochre: t(0.70, 0.33, 0.06, 1, 0.9), aqua: t(0.05, 0.38, 0.42, 1, 0.9), grey: t(0.27, 0.27, 0.30, 1, 0.9), wool: t(0.86, 0.80, 0.72, 1, 0.9),
  leather: t(0.27, 0.10, 0.040, 5, 0.5), tan: t(0.50, 0.25, 0.10, 5, 0.6), paper: t(0.84, 0.72, 0.50, 5, 0.9), hemp: t(0.46, 0.29, 0.14, 2, 0.9), soil: t(0.060, 0.030, 0.018, 5, 1), clay: t(0.55, 0.19, 0.085, 5, 0.8), stone: t(0.36, 0.35, 0.38, 5, 0.9), coal: t(0.022, 0.022, 0.030, 5, 0.35),
  leaf: t(0.065, 0.30, 0.055, 12, 0.5), fern: t(0.12, 0.42, 0.06, 12, 0.5), jungle: t(0.020, 0.17, 0.070, 12, 0.5), petal: t(0.95, 0.22, 0.36, 12, 0.6), lily: t(0.98, 0.76, 0.86, 12, 0.6), poppy: t(0.98, 0.17, 0.035, 12, 0.6), bell: t(0.40, 0.22, 0.95, 12, 0.6), butter: t(1.0, 0.72, 0.10, 12, 0.6),
  ice: t(0.55, 0.80, 0.94, 13, 0.08), snow: t(0.90, 0.94, 1.0, 14, 0.9), jam: t(0.62, 0.012, 0.045, 15, 0.1), jade: t(0.03, 0.50, 0.26, 15, 0.1), gem: t(0.10, 0.34, 0.95, 15, 0.1), honey: t(0.95, 0.42, 0.04, 15, 0.1), pud: t(0.18, 0.060, 0.030, 15, 0.35),
  tiles: t(0.78, 0.72, 0.62, 9, 0.12), books: t(0.4, 0.12, 0.06, 16, 0.6), brick: t(0.42, 0.13, 0.075, 17, 0.9), water: t(0.05, 0.42, 0.55, 18, 0.05), night: t(0.012, 0.022, 0.10, 19, 0.5),
  bulb: t(1.0, 0.64, 0.30, 7, 3.2), candle: t(1.0, 0.56, 0.20, 7, 3.6, 1), ember: t(1.0, 0.26, 0.05, 7, 2.6, 1), ice_: t(0.35, 0.85, 1.0, 7, 1.8), moss_: t(0.40, 1.0, 0.45, 7, 1.6), rose_: t(1.0, 0.32, 0.42, 7, 1.8), moon: t(0.62, 0.74, 1.0, 7, 1.7), violet_: t(0.62, 0.36, 1.0, 7, 1.8)
};
export const paperOf = (r, g, b, r2 = 0.8, kind = 6) => t(r, g, b, kind, r2), carpetOf = (r, g, b) => t(r, g, b, 10, 1), tilesOf = (r, g, b) => t(r, g, b, 9, 0.12), shade = (T, k) => ({ ...T, tone: T.tone.map(v => v * k) }), hue = (T, a) => ({ ...T, tone: a });
let G0; export function grain() { if (G0) return G0; const n = 128, d = new Uint8Array(n * n * 4), L = [8, 16, 32, 64].map((c, k) => { let q = 97 + k * 31; const R = () => (q = q * 16807 % 2147483647) / 2147483647, a = Array.from({ length: c * c }, R); return (x, y) => { let u = x * c / n, v = y * c / n; const i = floor(u), j = floor(v); u -= i; v -= j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const A = (i, j) => a[(j % c) * c + i % c]; return (A(i, j) * (1 - u) + A(i + 1, j) * u) * (1 - v) + (A(i, j + 1) * (1 - u) + A(i + 1, j + 1) * u) * v; }; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (L[0](x, y) * 0.4 + L[1](x, y) * 0.3 + L[2](x, y) * 0.2 + L[3](x, y) * 0.1); d[i + 1] = 255 * (L[2](x, y) * 0.5 + L[3](x, y) * 0.5); d[i + 2] = 255 * L[1](x, y); d[i + 3] = 255 * L[0](x, y); }
  const t = new DataTexture(d, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return G0 = t; }
// Shared by all: Kiln (feet), the outside light, time
export const air = { uTime: { value: 0 }, uMe: { value: new Vector4(0, 0, 0, 1) }, uGrain: { value: null }, uBend: bend, uSunC: { value: new Color(5.2, 4.3, 3.0) }, uSkyC: { value: new Color(0.55, 0.80, 1.25) }, uSunD: { value: new Vector3(0.52, 0.62, -0.42).normalize() }, uSpeed: { value: 22 }, uDrain: { value: 0 }, uPass: { value: 0 }, uTun: { value: 0 } };
export const HOLE = `uniform vec4 uMe; // x, y feet, z, how wide the hole is
void hole(vec3 p, float wide){ if (uMe.w < .01) return; vec3 a = vec3(uMe.x, uMe.y + .75, uMe.z), k = a - cameraPosition; float L = length(k); if (L > 30.) return; k /= L; vec3 v = p - cameraPosition; float d = dot(v, k), t = d / L, o = length(v - k * d), r = mix(1.7, 1., smoothstep(1.2, 4.5, d)) * wide * uMe.w; if (d < -.3 || t > .97 || p.y < uMe.y + .16) return; float h = smoothstep(r, r * .62, o) * smoothstep(.97, .88, t); if (h > fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .94 + .03) discard; }
`;
// How the world goes past outside: light and dark at place z. 0..1
export const PASS = `uniform float uTime, uSpeed, uDrain, uPass, uTun; uniform sampler2D uGrain; float past(float z, float y){ float q = (z - uPass) * .0085, a = texture2D(uGrain, vec2(q * .9, .13 + y * .006)).r, b = texture2D(uGrain, vec2(q * 5.3, .71)).g; return smoothstep(.34, .56, a * .8 + b * .28); }
`;
export const LN = 8;
export function room(o = {}) { // the light of one carriage: lamps [[x, y, s, reach, r, g, b], ...]; win {n, first (z), pitch, half, sill, spring}; glassRoof 0..1
  const L = o.lamps || []; const u = { uL: { value: Array.from({ length: LN }, (_, i) => L[i] ? new Vector4(L[i][0], L[i][1], -L[i][2], L[i][3]) : new Vector4(0, -99, 0, 1)) }, uLC: { value: Array.from({ length: LN }, (_, i) => L[i] ? new Color(L[i][4], L[i][5], L[i][6]) : new Color(0, 0, 0)) },
    uTop: { value: new Color(...(o.top || [0.42, 0.34, 0.28])) }, uLow: { value: new Color(...(o.low || [0.30, 0.20, 0.16])) }, uCar: { value: new Vector4(o.x || 0, -(o.s || 0), (o.w || 10) / 2, (o.d || 30) / 2) }, uWin: { value: new Vector4(o.win?.first ?? 0, o.win?.pitch ?? 3, o.win?.half ?? 0.9, o.win?.n ?? 0) }, uWinY: { value: new Vector4(o.win?.sill ?? -4.9, o.win?.spring ?? -2.7, o.glassRoof || 0, o.win?.sun ?? 1) }, uMood: { value: o.mood || 0 }, uC2: { value: new Color(...(o.second || [0.5, 0.3, 0.12])) } }; return u; }
export const BONES = 30; const VERT = `attribute vec3 finish; varying vec3 vP, vN, vC, vF, vL; ${BEND}
#ifdef BONES
attribute float trim; uniform mat4 uB[BONES];
#endif
void main(){ vec4 q = vec4(position, 1.); vec3 n = normal;
#ifdef BONES
mat4 bm = uB[int(trim + .5)]; q = bm * q; n = mat3(bm) * n;
#endif
#ifdef USE_INSTANCING
q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#endif
vL = position; q = modelMatrix * q; vP = q.xyz; vN = mat3(modelMatrix) * n; vC = color; vF = finish;
#ifdef USE_INSTANCING_COLOR
vC *= instanceColor;
#endif
gl_Position = projectionMatrix * viewMatrix * vec4(bent(q.xyz), 1.); }`;
const LIT = `uniform vec4 uL[${LN}]; uniform vec3 uLC[${LN}]; uniform vec3 uTop, uLow, uSunC, uSkyC, uSunD, uC2; uniform vec4 uCar, uWin, uWinY; uniform float uMood;
float pane(float z, float y){ if (uWin.w < .5) return 0.; float k = (z - uWin.x) / uWin.y; if (k < 0. || k > uWin.w) return 0.; float x = abs(fract(k) - .5) * uWin.y, h = uWin.z, a = y > uWinY.y ? length(vec2(x, y - uWinY.y)) : x; return smoothstep(h + .05, h - .06, a) * smoothstep(uWinY.x - .05, uWinY.x + .05, y) * smoothstep(.03, .08, x) * smoothstep(.02, .07, abs(y - uWinY.y)); }
// Sun through the windows on the sunny side, or through a glass roof
float sunIn(vec3 p){ float o = 0.; vec3 q; float k = (uCar.x + uCar.z + .15 - p.x) / uSunD.x; q = p + uSunD * k; o = pane(q.z, q.y) * uWinY.w; if (uWinY.z > .01) { k = (-.2 - p.y) / uSunD.y; q = p + uSunD * k; vec2 b = abs(q.xz - uCar.xy); if (b.x < uCar.z && b.y < uCar.w && k > 0.) { vec2 g = abs(fract((q.xz - uCar.xy) / vec2(1.7, 1.55)) - .5); o = max(o, uWinY.z * smoothstep(.49, .465, max(g.x, g.y))); } } return o * mix(.12, 1., past(p.z, 0.)) * (1. - uTun); }
vec3 sky(){ return mix(uSkyC, vec3(.10, .32, .60) * (.4 + 1.6 * past(vP.z * .4, 3.)), uTun); }
`;
// The solid things of a room
export function snug(paint, light, o = {}) {
  air.uGrain.value ||= grain(); const m = new ShaderMaterial({ vertexColors: true, side: o.side ?? FrontSide, defines: o.bones ? { BONES } : {}, uniforms: { ...light, ...air, uInk: o.uInk || {value:null}, uFlash: { value: 0 }, uHoleR: { value: o.hole ?? 1.5 }, ...(o.bones ? { uB: { value: o.bones } } : {}) }, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vF, vL; ${HOLE} ${PASS} ${LIT} uniform sampler2D uInk; uniform float uFlash, uHoleR; float h1(float n){ return fract(sin(n * 91.7) * 4375.85); } float h2(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.2))) * 437.58); }
vec2 face(vec3 q, vec3 n){ vec3 a = abs(n); return a.y > a.x && a.y > a.z ? q.xz : a.x > a.z ? q.zy : q.xy; }
void main(){ hole(vP, vP.y > -1.75 || abs(vP.x - uCar.x) > uCar.z - .4 || abs(vP.z - uCar.y) > uCar.w - .5 ? 3.4 : uHoleR); vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(cameraPosition - vP), alb = vC, glow = vec3(0.); float k = floor(vF.z + .5), rough = vF.y, metal = 0., coat = 0., nap = 0., soft = 0., fw; vec2 q = face(vP, N); vec4 g1 = texture2D(uGrain, q * .21), g2 = texture2D(uGrain, q * 1.1 + .3);
// Applied enamel stamps and woven runners use the existing room pass.
if(k>20.5) {
          vec4 ink=texture2D(uInk,vC.rg); if(ink.a<.38)discard;
          alb=ink.rgb*ink.rgb;metal=.19;coat=.52;rough=.29;glow=alb*.085;
        } else if(k>19.5) {
          vec2 loom=abs(vL.xz);
          float hem=abs(loom.x-1.07);
          float knot=abs(fract(loom.y*1.86)-.5)*.54;
          float line=abs(hem+knot-.145);
          float aa=max(.005,fwidth(loom.y)*.66);
          float weave=1.-smoothstep(.013,.013+aa,line);
          weave+=1.-smoothstep(.014,.014+aa,abs(hem-.214));
          weave+=1.-smoothstep(.024,.024+aa,hem+knot);
          float band=1.-smoothstep(.153,.165,hem);
          alb*=.83+.34*g1.r-.39*band;
          alb=mix(alb,vec3(.80,.50,.18),min(1.,weave)*(1.-smoothstep(.045,.14,aa))*.72);
          alb*=.74+.28*g2.r+.18*g2.b;
          nap=.83; rough=1.;
        } else if (k < .5) { metal = 1.; alb *= .85 + .3 * g1.r; rough += (g2.r - .5) * .18; }
else if (k < 1.5) { nap = 1.; alb *= .78 + .22 * g1.r + .28 * g2.g; }
else if (k < 2.5) { float w = (vL.x + vL.y * 1.3 + vL.z) * 34., s = 1. - smoothstep(.5, 2., fwidth(w)); alb *= mix(1.04, .6 + .7 * abs(sin(w)), s) * (.85 + .3 * g2.r); }
else if (k < 3.5) { coat = 1.; alb *= .92 + .16 * g1.r; }
else if (k < 4.5) { float w = texture2D(uGrain, vec2(q.x * 1.3, q.y * .10)).r; alb *= .45 + 1.1 * w; coat = .3; }
else if (k < 5.5) { alb *= .84 + .32 * g1.r; }
else if (k < 6.5) { float s = q.x * 1.9, a = abs(fract(s) - .5), id = floor(s); fw = fwidth(s); float f = 1. - smoothstep(.3, 1., fw); alb = mix(alb, alb * .74, smoothstep(.24, .26, a) * f + (1. - f) * .5); vec2 c = vec2(fract(s) - .5, fract(q.y * 1.35 + .5 * mod(id, 2.)) - .5); float fl = smoothstep(.16, .12, length(c * vec2(1., 1.4)) + .035 * cos(atan(c.y, c.x) * 5.)); alb = mix(alb, uC2, fl * f * .75); alb *= .92 + .16 * g1.r; }
else if (k < 7.5) { float fl = vF.x > .5 ? .80 + .20 * sin(uTime * 11. + vP.x * 7. + vP.z * 5.) * sin(uTime * 7.3 + vP.z * 3.) : 1.; glow = alb * vF.y * fl; float r = max(0., dot(N, V)); glow *= .55 + .75 * r; alb *= .1; }
else if (k < 8.5) { float px = q.x * 1.9, id = floor(px), pf = fract(px), py = q.y * .23 + h1(id) * 3.; fw = fwidth(px); float s = 1. - smoothstep(.2, .9, fw), w = texture2D(uGrain, vec2(q.x * 1.6 + id * .37, q.y * .09)).r, gap = max(smoothstep(.06, .0, min(pf, 1. - pf)), smoothstep(.012, .0, min(fract(py), 1. - fract(py)))) * s; alb *= (.42 + 1.05 * w) * (.80 + .4 * h2(vec2(id, floor(py)))); alb *= 1. - .6 * gap; coat = .75; rough = .3; }
else if (k < 9.5) { vec2 u = q * .92, c = floor(u), f = abs(fract(u) - .5); fw = fwidth(u.x); float s = 1. - smoothstep(.2, .8, fw), ch = mod(c.x + c.y, 2.); alb = mix(alb, uC2, ch); alb *= .86 + .28 * g1.r; alb *= 1. - .55 * smoothstep(.47, .49, max(f.x, f.y)) * s; coat = 1.3; }
else if (k < 10.5) { nap = .8; vec2 u = mat2(.7071, .7071, -.7071, .7071) * q / .85, f = abs(fract(u) - .5); fw = fwidth(u.x); float s = 1. - smoothstep(.12, .6, fw), a = smoothstep(.05, .02, .5 - max(f.x, f.y)) + smoothstep(.19, .15, f.x + f.y) * .9 + smoothstep(.08, .05, length(f - .27)) * .7; alb *= .68 + .36 * g2.r + .3 * g2.g; alb = mix(alb, uC2, min(1., a) * .62 * s); vec2 b = abs(vP.xz - uCar.xy); }
else if (k < 11.5) { vec2 u = q / vec2(.95, 1.25); u.x += .5 * mod(floor(u.y), 2.); vec2 f = fract(u) - .5; f.x = abs(f.x); fw = fwidth(u.x); float s = 1. - smoothstep(.1, .5, fw), lz = f.x * 1.15 + abs(f.y), tulip = smoothstep(.02, -.02, length((f - vec2(.055, .07)) * vec2(2.2, 1.)) - .15), stem = smoothstep(.02, .008, abs(f.x)) * step(-.27, f.y) * step(f.y, .0), lf = smoothstep(.02, -.02, length((mat2(.75, .66, -.66, .75) * (f - vec2(.10, -.14))) * vec2(1., 2.6)) - .11), line = smoothstep(.022, .010, abs(lz - .47)); alb = mix(alb, uC2, min(1., tulip + stem + lf + line * .8) * .42 * s); nap = .3; }
else if (k < 12.5) { soft = 1.; alb *= .72 + .5 * g2.r; }
else if (k < 13.5) { coat = 2.; float c1 = abs(g1.b - .5) * 2.; alb = mix(alb * .55, alb, .5 + .5 * g1.r) + vec3(.35) * smoothstep(.05, .0, c1) * .8; vec2 u = q * vec2(.37, .29); alb += .16 * smoothstep(.02, .0, abs(fract(u.x + .18 * sin(q.y * .7 + 1.)) - .5)) + .13 * smoothstep(.016, .0, abs(length(q - uCar.xy) - 3.3 - .3 * g1.r)); rough = .05; }
else if (k < 14.5) { soft = .6; alb *= .92 + .12 * g2.r; float sp = h2(floor(vP.xz * 34.) + floor(vP.y * 34.)); glow += step(.992, sp) * vec3(.9) * max(0., sin(sp * 900. + dot(V, vec3(40.)))); }
else if (k < 15.5) { coat = 2.; soft = .8; alb *= .8 + .4 * g1.r; }
else if (k < 16.5) { float b = q.x * 7.5, id = floor(b), f = fract(b); float h = h1(id + floor(q.y * 1.35) * 7.); vec3 c = .5 + .5 * cos(6.28 * (h * 3. + vec3(0., .4, .62))); alb = mix(vec3(.30, .06, .03), c * c * .5, .65) * (.55 + .45 * sin(f * 3.14)); float ry = fract(q.y * 1.35); alb = mix(alb, vec3(.8, .5, .15), step(.7, h) * step(abs(ry - .72), .03) + step(h, .6) * step(abs(ry - .3), .02)); alb *= step(ry, .72 + .22 * h1(id * 3.)) * .9 + .1; }
else if (k < 17.5) { vec2 u = q * vec2(1.7, 3.4); u.x += .5 * mod(floor(u.y), 2.); vec2 f = abs(fract(u) - .5); float s = 1. - smoothstep(.2, .8, fwidth(u.y)); alb *= .6 + .7 * h2(floor(u)); alb = mix(alb, vec3(.42, .36, .30), smoothstep(.43, .47, max(f.x, f.y * .95)) * s); }
else if (k < 18.5) { float a = texture2D(uGrain, q * .23 + uTime * vec2(.03, .021)).r, b = texture2D(uGrain, q * .31 - uTime * vec2(.024, .03)).r, c = smoothstep(.09, .0, abs(a - b)); alb *= .7 + .5 * a; glow += alb * .35 + vec3(.5, .95, 1.) * c * .5; coat = 2.; N = normalize(N + vec3(a - .5, 0., b - .5) * .35); }
else { vec2 u = q * 2.1, id = floor(u), f = fract(u) - .5; float h = h2(id); vec2 o = vec2(h1(h * 7.), h1(h * 13.)) - .5; float r = .03 + .10 * h * h * h; glow += step(.45, h) * smoothstep(r, r * .2, length(f - o * .7)) * mix(vec3(.6, .8, 1.), vec3(1., .75, .45), h1(h * 31.)) * (1.4 + .8 * sin(uTime * (1. + 3. * h) + h * 60.)); alb *= .7 + .9 * g1.r; }
float ry = vP.y, wall = uCar.z - abs(vP.x - uCar.x), ao = (.62 + .38 * smoothstep(-.1, 1.3, min(wall, uCar.w - abs(vP.z - uCar.y)))) * (.72 + .28 * smoothstep(0., .9, ry + 6.42)); if (N.y > .6) { float d = length(vP.xz - uMe.xz), h = uMe.y - vP.y; if (h > -.15 && h < 5.) ao *= 1. - .62 * smoothstep(.95 + h * .10, .25, d) * (1. - h * .16); }
float NV = max(0., dot(N, V)); vec3 R = reflect(-V, N), dif = mix(uLow, uTop, N.y * .5 + .5) * ao, spec = vec3(0.); float sh = mix(120., 5., clamp(rough * 1.3, 0., 1.));
for (int i = 0; i < ${LN}; i++) { vec3 d = uL[i].xyz - vP; float l2 = dot(d, d), r = uL[i].w; if (l2 > r * r) continue; float l = sqrt(l2), a = 1. - l2 / (r * r); a *= a; a /= .55 + l2 * .09; d /= max(l, .01); float nl = dot(N, d), w = mix(max(0., nl * .75 + .25), .5 + .5 * abs(nl), soft); dif += uLC[i] * a * w * mix(ao, 1., .5); spec += uLC[i] * a * pow(max(0., dot(N, normalize(d + V))), sh) * (sh + 5.) * .05; }
float side = max(0., -N.x * sign(vP.x - uCar.x)) ; vec3 sk = sky(); dif += sk * (uWin.w > .5 ? .30 * exp(-wall * .34) * (.6 + side) * smoothstep(-6.8, -3.6, ry) : 0.) + sk * uWinY.z * .55 * (.55 + .45 * N.y);
float si = sunIn(vP), ns = max(soft * .35, dot(N, uSunD)); if (si > .003) { dif += uSunC * si * max(0., ns); spec += uSunC * si * pow(max(0., dot(N, normalize(uSunD + V))), sh) * (sh + 5.) * .02; }
vec3 c = alb * dif; if (nap > 0.) c += nap * (alb * 1.6 + .03) * pow(1. - NV, 2.5) * dif * .8; if (soft > 0.) c += alb * alb * dif * soft * .55;
vec3 ev = mix(uLow * .7, uTop * 2.2, smoothstep(-.4, .8, R.y)) + sk * .9 * smoothstep(.35, .8, abs(R.x)) * smoothstep(.5, .1, abs(R.y - .08)) * step(.5, uWin.w); ev *= .55 + .9 * texture2D(uGrain, R.xy * .35 + R.z * .2).r;
if (metal > .5) { c = alb * (ev * 1.05 + min(spec * 1.1, vec3(2.2)) + dif * .22); c *= mix(vec3(.80, .58, .46), vec3(1.), smoothstep(.1, 1.1, dot(c, vec3(.4)))); c /= 1. + c.r * .28; } if (coat > 0.) c += coat * (ev * (.035 + .5 * pow(1. - NV, 5.)) + min(spec * .22, vec3(1.2)));
c += glow; c = mix(c, vec3(3., 2.6, 2.), uFlash); gl_FragColor = vec4(c, 1.); }` }); m.fog = false; return m;
}
// Clear glass and water skins inside or on a carriage. attribute color = colour of the glass, finish.x = how thick to look, finish.y = frost
export function glassy(light, o = {}) {
  air.uGrain.value ||= grain(); return new ShaderMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: o.side ?? DoubleSide, uniforms: { ...light, ...air, uHoleR: { value: o.hole ?? 1.3 }, uA: { value: 1 } }, vertexShader: VERT, fragmentShader: `varying vec3 vP, vN, vC, vF, vL; ${HOLE} ${PASS} ${LIT} uniform float uHoleR, uA; void main(){ hole(vP, uHoleR); vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(cameraPosition - vP), R = reflect(-V, N); float f = pow(1. - max(0., dot(N, V)), 3.); vec4 g = texture2D(uGrain, vP.zy * .33 + vP.x * .2); float fr = vF.y * smoothstep(.42, .75, g.r); vec3 sk = mix(uSkyC, vec3(.12, .4, .7), uTun); vec3 c = vC * (.5 * (uTop + sk * .5)); float st = smoothstep(.0, .12, fract((vP.z + vP.y * .8) * .19)) * smoothstep(.30, .18, fract((vP.z + vP.y * .8) * .19)); c += sk * (f * 1.1 + st * .22 * (.4 + .6 * past(vP.z, 0.))); float s = pow(max(0., dot(R, uSunD)), 60.); c += uSunC * s * 1.3 * (1. - uTun); c = mix(c, vec3(.75, .88, 1.) * (sk + uTop) * .7, fr); gl_FragColor = vec4(c, min(.95, vF.x * .5 + f * .55 + st * .07 + s + fr * .7) * uA); }` }); }
// Light you can see in the air (additive): shafts from windows, lamp halos, glowing plankton. finish.x strength, finish.y: 0 even, 1 fades along uv.y
export function shine(light, o = {}) { air.uGrain.value ||= grain(); return new ShaderMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { ...light, ...air, uK: { value: 1 } }, vertexShader: VERT.replace('varying vec3 vP', 'varying vec2 vU; varying vec3 vP').replace('vL = position;', 'vL = position; vU = uv;'), fragmentShader: `varying vec2 vU; varying vec3 vP, vN, vC, vF, vL; ${HOLE} ${PASS} ${LIT} uniform float uK; void main(){ float a = vF.x * uK; if (vF.y > .5) { a *= vU.y * vU.y * smoothstep(0., .25, vU.x) * smoothstep(1., .75, vU.x) * mix(.2, 1., past(vP.z, 0.)) * (1. - uTun); a *= .7 + .6 * texture2D(uGrain, vec2(vP.z * .4, vP.y * .2 + uTime * .02)).r; } else { vec2 q = vU * 2. - 1.; float r = dot(q, q); a *= max(0., 1. - r); a *= a; } a *= smoothstep(.4, 1.8, length(cameraPosition - vP)); gl_FragColor = vec4(vC * a, 1.); }` }); }
// A window from outside while nobody is home: warm light, curtains, somebody's lamp; the sky and the snow go past in the glass. uv = -1..1 across, 0..1 up; finish: x seed, y style, z unused
export function panes() { air.uGrain.value ||= grain(); return new ShaderMaterial({ vertexColors: true, side: FrontSide, uniforms: { ...air, uLive: { value: 0 } }, vertexShader: VERT.replace('varying vec3 vP', 'varying vec2 vU; varying vec3 vP').replace('vL = position;', 'vL = position; vU = uv;'), fragmentShader: `varying vec2 vU; varying vec3 vP, vN, vC, vF, vL; ${HOLE} ${PASS} uniform vec3 uSkyC, uSunC, uSunD; float h1(float n){ return fract(sin(n * 91.7) * 4375.85); }
void main(){ hole(vP, 2.6); vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float d = length(cameraPosition - vP), NV = max(0., dot(N, V)); vec3 T = normalize(cross(vec3(0., 1., 0.), N)); vec2 par = vec2(dot(V, T), V.y) / max(.25, NV) * .55, q = vU - vec2(par.x, par.y * .6); // looking in: the back of the room slides
vec3 warm = vC * (1.15 - .5 * smoothstep(.15, 1.2, q.y)); warm *= .75 + .5 * smoothstep(.9, .0, length(q - vec2(h1(vF.x) - .5, .72))); float lamp = smoothstep(.26, .08, length((q - vec2(h1(vF.x + 3.) * 1.2 - .6, .74)) * vec2(1., 1.5))); warm += vec3(3.2, 1.9, .8) * lamp; warm *= 1. - .55 * smoothstep(.30, .26, q.y + .10 * step(.5, h1(vF.x + 5.)) * step(abs(q.x), .4));
float cur = abs(vU.x) + .30 * vU.y - .12 * sin(vU.y * 5.); float cf = smoothstep(.70, .76, cur); warm = mix(warm, vC * vec3(.65, .42, .5) * (.55 + .4 * sin(vU.x * 42.)) + vC * .15, cf * .85); warm = mix(warm, vC * .5, .0);
vec4 g = texture2D(uGrain, vP.zy * .5); float frost = smoothstep(.55, 1.15, max(abs(vU.x), 1. - vU.y * 1.7) + (g.g - .5) * .7) * .75; float fres = .10 + .75 * pow(1. - NV, 3.); vec3 sk = mix(uSkyC, vec3(.12, .4, .7), uTun) * (.45 + .85 * past(vP.z + vU.x, vP.y)); float st = smoothstep(.02, .10, abs(fract((vP.z + vP.y) * .23) - .5) - .33);
vec3 c = mix(warm * mix(1., 1.6, max(uDrain, uTun)), sk, fres * (.55 + .4 * st)); c = mix(c, vec3(.72, .86, 1.05) * (.55 + .5 * uSkyC) + warm * .12, frost * (1. - .4 * uDrain)); vec3 R = reflect(-V, N); c += uSunC * pow(max(0., dot(R, uSunD)), 90.) * 1.2 * (1. - uTun); gl_FragColor = vec4(c, 1.); }` }); }
