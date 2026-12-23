// Thimble Bay's surfaces and its light: blue hour after rain, thousands of lamps, one switch for all of them.
// FOR EVERYBODY (import * as PAINT from './paint.js'):
//   await loadPaint(renderer, env) -> paint {u (shared uniforms), light(), ...}   TONES, tint(geometry, tone, shade), join(list), soft(g)
//   metalMaterial(paint, o)  the one material for nearly everything solid: colour the pieces with tint(g, TONES.x), join them, one draw. o: tone/metal/rough/kind instead of tint, duck (small instanced things
//                            bow out of the picture line), solid (never opens the hole that keeps Kiln visible), glow, glowColor, side, snap (false). Same names as in level 9: brassMaterial, paperMaterial, woodMaterial, glassMaterial ...
//   wetMaterial(paint, o)    the same, for ground: rain film, puddles, mirrored city (true mirror on desktop), rings from rain. Use TONES.asphalt / paving / cobble / boards / quay ... on street decks.
//   windowsMaterial(paint)   facades with real rooms behind the glass. Geometry through facade(g, {wall: [r,g,b], lit: 0..1, style: 0 deco | 1 houses | 2 glass tower | 3 brick works, seed, shop: metres of shop window at the foot}); patterns come from
//                            world metres, so any box or quad with upright walls works; its top faces become plain roof.
//   neonMaterial(paint)      glowing tubes, colour by tint(g, neon('coral' | 'magenta' | 'mint' | 'amber' | 'blue' | 'white' | 'violet' | 'red')), optional power as 2nd argument; go dark by themselves in the blackout. Instancing with instanceColor ok.
//   lanternMaterial(paint)   paper lanterns (tint with TONES.lantern*), swing when instanced (o.swing metres); waterMaterial(paint, o); glows(paint, [{x, y, s, r, col, on: 0 festival | 1 always | 2 only in the dark}]) one draw of soft halos.
//   paint.light(x, y, s, [r,g,b], reach, power = 1, dark = 0)   EVERY lamp, sign, stall, shop you build: call it once while building. They are baked into one coloured light map of the whole city; ground, walls and characters all glow from it.
//                            dark 1 = emergency lamp or torch that burns in the blackout (always warm). paint.relight() when lamps were added after the start. No other cost, so be generous (hundreds are fine).
//   paint.contact(x, s, y, r, k = .6, long = 1, yaw = 0)   soft contact shadow on the ground at height y under something that moves: call it EVERY FRAME (radius r metres, strength k, `long` times as long along yaw). One draw for all.
//                            bodies (p.bodies), traffic, foes and dragon segments get one from WORLD by themselves. paint.contactStill(...) once while building, for things that stand (trees, lamps, stalls).
//   TONES.carRed carBlue carMint carCream carYellow carBlack carWhite carViolet carTeal carCoral, enamel([r,g,b]) = clear-coat car paint · chrome · tyre · leaf leafLight leafDark blossom, leafy([r,g,b]) = leaves with light through them · weave([r,g,b]) = woven cloth.
//                            Round things (smooth normals!) get a rim of sky and lamp light and sharp reflections; big flat faces only soft ones.
//   aliveAt(x, s, drain, back) 0..1 is there current here? (same sum as alive(p) in the shaders) · seaAt(drain, back) height of the sea · MOMENT the timetable of the great moment.
// GLSL for own shaders: `${HAZE} ${LIGHT}` with uni(paint): alive(p), storm(), haze(c, p, dist), sunlit(p, n), keyAt(p), lamps(p, n), shadeOf(p, n, ao), house(p, R, rough) reflections, cityAt(p) baked light, mirrored(p, N, V, blur).
//   surface(paint, {key, own, colors, attrs, norm, move, head, body, end}) builds a lit material from pieces (body sets alb, Nb, ao, glow, metal, rough, coat, nap, napC, alpha). SEE has duck(root). Everything about nearness scales with uSize = p.size.
// Shared uniforms (paint.u): uTime uDrain uBack uSize uRain uWet uHush uDawn uSea uKey uSee uSeeY uHero uHeroK uHeroC uLamp[4] uBolt (lightning: direction, strength) uBoom[3]/uBoomC[3] (fireworks: place + strength, colour)
//   uPock (centre, radius) + uPockC (light, current) = the tiny world he is in: no sky light, no haze, own light. WORLD sets them from p.pocket (its box; colour p.pocket.light = [r,g,b] if given); whoever wants to steer them sets world.pockHeld = true.
import { Vector2, Vector3, Vector4, Matrix4, Color, DataTexture, DepthTexture, WebGLRenderTarget, ShaderMaterial, MeshLambertMaterial, Scene, Camera, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, InstancedBufferAttribute, PlaneGeometry, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, UnsignedIntType, HalfFloatType, AdditiveBlending, DoubleSide, FrontSide } from '../lib.js';
import { TONES as R9 } from '../rails/paint.js';
const { sin, cos, floor, max, min, abs, hypot, exp } = Math;

export const SUN = new Vector3(-0.42, 0.78, -0.47).normalize(); // the last light of the sky: high, ahead over the bay, a little to the left
// kind: 0 metal, 1 velvet, 2 cord, 3 enamel, 4 wood, 5 plain, 6 painted cloth and paper, 7 light itself (rough = how bright; metal 0 festival current, 1 always on, 2 only in the blackout), 8 dry boards, 9 tiles, 10 carpet, 11 wallpaper, 12 ice, 13 leather,
// 15 small lit pane, 16 plaster and concrete, 17 brick, 18 roof felt and gravel, 19 rubber, 20 asphalt, 21 paving, 22 cobbles, 23 quay planks, 24 moss and grass, 25 wet sand, 26 paper lantern, 27 candy and jelly, 28 copper roof with patina, 29 roof tiles
const T = (tone, kind, rough = 0.9, metal = 0) => ({ tone, metal, rough, kind });
export const TONES = { ...R9,
  asphalt: T([0.052, 0.054, 0.072], 20, 0.5), paving: T([0.17, 0.155, 0.17], 21, 0.5), cobble: T([0.125, 0.11, 0.125], 22, 0.45), quay: T([0.20, 0.125, 0.085], 23, 0.5), paint: T([0.62, 0.60, 0.56], 20, 0.5), kerb: T([0.30, 0.28, 0.30], 16, 0.6),
  plaster: T([0.46, 0.36, 0.34], 16), concrete: T([0.25, 0.24, 0.28], 16), cream: T([0.80, 0.64, 0.44], 16), rose: T([0.56, 0.24, 0.24], 16), ochre: T([0.55, 0.31, 0.12], 16), slate: T([0.13, 0.15, 0.21], 16), brick: T([0.34, 0.115, 0.075], 17), darkbrick: T([0.16, 0.070, 0.070], 17), rooftar: T([0.105, 0.10, 0.125], 18), gravel: T([0.24, 0.215, 0.22], 18), patina: T([0.10, 0.34, 0.29], 28, 0.5), rooftile: T([0.34, 0.095, 0.060], 29, 0.6), blueroof: T([0.060, 0.135, 0.26], 29, 0.5),
  rubber: T([0.040, 0.040, 0.048], 19), moss: T([0.075, 0.19, 0.050], 24), grass: T([0.070, 0.20, 0.055], 24), sand: T([0.135, 0.108, 0.105], 25, 0.4), candy: T([0.95, 0.22, 0.38], 27, 0.15), jelly: T([0.12, 0.62, 0.52], 27, 0.1),
  coral: T([0.90, 0.17, 0.11], 3, 0.2), mint: T([0.16, 0.66, 0.46], 3, 0.2), magenta: T([0.74, 0.04, 0.34], 3, 0.2), amber: T([0.94, 0.46, 0.06], 3, 0.2), taxi: T([0.96, 0.52, 0.03], 3, 0.16), tin: T([0.70, 0.71, 0.76], 0, 0.26, 1),
  bulb: T([1.0, 0.62, 0.27], 7, 3.4), alwaysBulb: T([1.0, 0.62, 0.27], 7, 3.2, 1), emergency: T([1.0, 0.22, 0.06], 7, 3.0, 2), torch: T([1.0, 0.50, 0.14], 7, 4.0, 2), redlamp: T([1.0, 0.03, 0.02], 7, 2.2), greenlamp: T([0.10, 1.0, 0.30], 7, 2.6), headlamp: T([1.0, 0.86, 0.62], 7, 4.2, 1), window: T([1.0, 0.56, 0.22], 15, 1), pane: T([1.0, 0.56, 0.22], 15, 1),
  lantern: T([1.0, 0.20, 0.055], 26, 2.1), lanternGold: T([1.0, 0.50, 0.12], 26, 2.1), lanternRose: T([1.0, 0.16, 0.34], 26, 2.0), lanternMint: T([0.18, 0.95, 0.60], 26, 1.6), lanternBlue: T([0.20, 0.45, 1.0], 26, 1.9), lanternWhite: T([1.0, 0.76, 0.48], 26, 2.0) };
// car paint (clear coat over flakes), chrome, leaves with light through them, woven cloth, tyres; enamel([r, g, b]) and weave([r, g, b]) for any other colour
export const enamel = (tone, rough = 0.05) => T(tone, 30, rough), weave = tone => T(tone, 33, 1), leafy = tone => T(tone, 32);
Object.assign(TONES, { carRed: enamel([0.72, 0.030, 0.040]), carBlue: enamel([0.030, 0.13, 0.60]), carMint: enamel([0.20, 0.66, 0.52]), carCream: enamel([0.86, 0.70, 0.46]), carYellow: enamel([0.96, 0.50, 0.02]), carBlack: enamel([0.018, 0.018, 0.030]), carWhite: enamel([0.82, 0.80, 0.76]), carViolet: enamel([0.26, 0.055, 0.50]), carTeal: enamel([0.02, 0.32, 0.36]), carCoral: enamel([0.94, 0.20, 0.11]), chrome: T([0.80, 0.82, 0.88], 31, 0.03, 1), tyre: T([0.030, 0.030, 0.036], 34, 0.5), leaf: leafy([0.060, 0.215, 0.050]), leafLight: leafy([0.17, 0.33, 0.055]), leafDark: leafy([0.030, 0.125, 0.055]), blossom: leafy([0.86, 0.30, 0.42]) });
TONES.road = TONES.asphalt; TONES.stone = TONES.concrete;
export const NEON = { coral: [1.0, 0.20, 0.10], magenta: [1.0, 0.055, 0.42], mint: [0.10, 1.0, 0.55], amber: [1.0, 0.46, 0.06], blue: [0.09, 0.36, 1.0], white: [1.0, 0.82, 0.62], violet: [0.46, 0.14, 1.0], red: [1.0, 0.03, 0.03], cyan: [0.05, 0.80, 1.0] };
export const neon = (name, power = 1, flick = 0) => ({ tone: [].concat(NEON[name] || name), metal: flick, rough: power, kind: 7 }); // flick 0..1: how often this tube stutters

// --- The great moment, k = p.drain 0..1
export const MOMENT = { dark: [0.30, 0.58], sea: [0.62, 0.92], eyes: 0.93, long: 235 };
const sm = (a, b, t) => (t = max(0, min(1, (t - a) / (b - a))), t * t * (3 - 2 * t)), fr = v => v - floor(v), cell = (x, z) => fr(sin(floor(x / 26) * 12.99 + floor(z / 26) * 78.2) * 437.58);
export const aliveAt = (x, s, k = 0, back = 0) => { const h = cell(x, -s), o = max(0, min(1, (s + 30) / 235)); return max(1 - sm(0, 0.012, k - 0.30 - (1 - o) * 0.25 - h * 0.03), sm(0, 0.03, back - min(1, hypot(x, s - 205) / 300) * 0.86 - h * 0.05)); };
export const seaAt = (k = 0, back = 0) => { const d = sm(0.62, 0.92, k) * (1 - sm(0.25, 0.95, back)); return -3 - 8.6 * d; };
export const stormAt = (k = 0, back = 0) => sm(0.50, 0.90, k) * (1 - sm(0.05, 0.75, back));

// Small things bow out of the line between the camera and Kiln. Vertex stage: scale about the root by duck(root).
export const SEE = `uniform vec4 uSee; uniform vec2 uSeeY; uniform float uSize;
void seen(vec3 p){}
float duck(vec3 root){ if (uSee.w < .01) return 1.; vec3 k = uSee.xyz - cameraPosition, a = root - cameraPosition; float L = length(k); k /= L; float z = max(uSize, .12), d = clamp(dot(a, k), 0., L), off = length(a - k * d) / z; float line = 1. - smoothstep(1.0, 2.2, off + max(0., d - L + 1.9 * z) * 2.5 / z), close = 1. - smoothstep(2.0, 3.6, length(a) / z); return 1. - max(line, close) * uSee.w; }
`;
export const HAZE = `uniform float uTime, uHush, uDawn, uSea, uDrain, uBack, uRain, uWet; uniform vec4 uBolt, uPock, uPockC; uniform vec4 uBoom[3]; uniform vec3 uBoomC[3];
#define SUNDIR vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)})
float pocketed(vec3 p){ return uPock.w < .001 ? 0. : 1. - smoothstep(uPock.w * .96, uPock.w, length(p - uPock.xyz)); }
// Is there current here? Goes out block by block from the towers towards the pier, comes back from the quay outwards; tubes stutter while it passes.
float alive(vec3 p){ if (uDrain < .001) return 1.; vec2 c = floor(p.xz / 26.); float h = fract(sin(dot(c, vec2(12.99, 78.2))) * 437.58), o = clamp((30. - p.z) / 235., 0., 1.), q = uDrain - .30 - (1. - o) * .25 - h * .03; float a = 1. - smoothstep(0., .012, q); if (q > -.012 && q < .012) a *= step(.45, fract(sin(floor(uTime * 24.) + h * 40.) * 91.7)); if (uBack > .001) { float b = uBack - min(1., length(vec2(p.x, p.z + 205.)) / 300.) * .86 - h * .05; a = max(a, smoothstep(0., .03, b) * (b < .03 ? step(.35, fract(sin(floor(uTime * 20.) + h * 9.) * 91.7)) : 1.)); } return mix(a, uPockC.w, pocketed(p)); }
float storm(){ return smoothstep(.50, .90, uDrain) * (1. - smoothstep(.05, .75, uBack)); }
float show(vec3 p){ return 1. - alive(p); }
vec3 realm(vec3 p){ float a = alive(p); return vec3(a, 0., 1. - a); }
vec3 airOf(vec3 v){ float h = clamp(v.y, -.2, 1.), w = storm(), sea = max(0., -v.z); vec3 c = mix(vec3(.074, .078, .262), vec3(.026, .046, .200), smoothstep(-.02, .32, h)); c += vec3(.150, .052, .050) * exp(-max(h, 0.) * 8.) * (.35 + .65 * (1. - sea)); vec3 d = mix(vec3(.030, .052, .088), vec3(.014, .022, .050), smoothstep(0., .4, h)) + vec3(.12, .17, .28) * uBolt.w * (.25 + .75 * max(0., dot(v, uBolt.xyz))); return mix(c, d, w) * mix(1., .50, smoothstep(.03, -.35, v.y)); }
vec3 airOf(vec3 v, vec3 r){ return airOf(v); }
// Air after rain: clear for thirty metres, then violet with the glow of the streets lying low in it
vec3 haze(vec3 c, vec3 p, float d){ if (uPock.w > .001 && length(cameraPosition - uPock.xyz) < uPock.w * 1.5) return c; vec3 v = (p - cameraPosition) / max(d, .001); float lift = max(cameraPosition.y, p.y), w = storm(), thin = exp(-max(0., lift - 10.) * .011); float f = 1. - exp(-pow(max(0., d - 26.) * mix(.0027, .0050, w) * (.36 + .64 * thin), 1.18)); vec3 air = airOf(vec3(v.x, v.y + .02, v.z)); float city = smoothstep(265., 170., -p.z) * exp(-max(0., p.y) * .055) * alive(p); air += vec3(.078, .036, .030) * city; for (int i = 0; i < 3; i++) air += uBoomC[i] * uBoom[i].w * .012; c = mix(c, air, mix(f * .90, 1., smoothstep(600., 1300., d)));
  return mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.10, .07, .24) + c * vec3(.10, .06, .12), uHush * .84); }
`;
export const LIGHT = `uniform highp sampler2DShadow uShade; uniform highp mat4 uShadeM, uMirM; uniform float uShadeOn, uMirOn, uSize; uniform sampler2D uGrain, uCity, uMir, uPano, uPlan; uniform vec4 uKey, uSee0, uCityA, uMirY; uniform vec4 uLamp[4];
#define uHeroP uSee0.xyz
// Baked light of the whole city. rgb festival lamps, a = emergency lamps and torches. Left half of the picture: the streets, right half: up at the roofs.
vec4 cityAt(vec3 p){ vec2 q = vec2(p.x - uCityA.x, -p.z - uCityA.y) * uCityA.zw; float in_ = smoothstep(0., .02, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); if (in_ <= 0.) return vec4(0.); q = clamp(q, .002, .998); float up = smoothstep(7., 20., p.y); vec4 c = vec4(0.); if (up < .99) c += texture2D(uCity, vec2(q.x * .5, q.y)) * (1. - up) * (p.y < 0. ? exp(p.y * .16) : 1.); if (up > .01) c += texture2D(uCity, vec2(q.x * .5 + .5, q.y)) * up * exp(-max(0., p.y - 26.) * .030); return c * in_; }
vec3 glowOf(vec3 p){ vec4 c = cityAt(p); float m_ = max(c.r, max(c.g, c.b)); c.rgb = mix(vec3(dot(c.rgb, vec3(.34, .46, .20))) * vec3(1.34, .86, .46), c.rgb, .66) * (m_ * 1.42 / (m_ + .34)); c.rgb /= 1. + .30 * m_; float a = alive(p); return c.rgb * a + vec3(3.4, 1.15, .30) * c.a * (1. - a) * (.88 + .12 * sin(uTime * 9. + p.x + p.z)); }
float sunlit(vec3 p, vec3 n){ if (uShadeOn < .5) return 1.; vec3 q = (uShadeM * vec4(p + n * .22 + SUNDIR * .12, 1.)).xyz; if (q.x < .001 || q.y < .001 || q.x > .999 || q.y > .999 || q.z > 1.) return 1. - pocketed(p); vec2 e = 1.5 / vec2(textureSize(uShade, 0)); float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, s = 0.; vec2 k = vec2(cos(a), sin(a)); mat2 m = mat2(k.x, k.y, -k.y, k.x);
  s += texture(uShade, vec3(q.xy + m * vec2(.9, .2) * e, q.z)); s += texture(uShade, vec3(q.xy + m * vec2(-.3, .9) * e, q.z)); s += texture(uShade, vec3(q.xy + m * vec2(-.8, -.5) * e, q.z)); s += texture(uShade, vec3(q.xy + m * vec2(.5, -.8) * e, q.z)); return s * .25 * (1. - pocketed(p)); }
vec3 keyAt(vec3 p){ return mix(vec3(.36, .48, .98), vec3(.30, .48, .80), storm()) * uKey.rgb; }
vec3 bursts(vec3 p, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 3; i++) if (uBoom[i].w > .002) { vec3 d = uBoom[i].xyz - p; float l = dot(d, d); c += uBoomC[i] * uBoom[i].w * (.30 + .70 * max(0., dot(n, d) / sqrt(l))) * 1700. / (900. + l); } if (uBolt.w > .003) c += vec3(.62, .86, 1.35) * uBolt.w * (.16 + max(0., dot(n, normalize(uBolt.xyz + vec3(0., .5, 0.))))); return c * (1. - pocketed(p)); }
vec3 moving(vec3 p, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) if (uLamp[i].w > .001) { vec3 d = uLamp[i].xyz - p; float l = dot(d, d); c += vec3(1.75, .80, .28) * uLamp[i].w * (.25 + .75 * max(0., dot(n, d) / sqrt(l + .01))) / (.5 + l * .11) * smoothstep(260., 60., l); } return c; }
vec3 lamps(vec3 p, vec3 n){ vec3 g = glowOf(p + vec3(n.x, n.y * .5, n.z) * 1.9); return g * (.70 + .22 * n.y + .30 * abs(n.y - .1)) * (1. - pocketed(p)) + uPockC.rgb * pocketed(p) * (.7 + .3 * n.y) + moving(p, n) + bursts(p, n); }
vec3 glowAt(vec3 p, out vec3 L){ L = vec3(0., .6, 0.); return glowOf(p); }
vec3 lit3(vec3 g, vec3 L, vec3 n){ return g * (.75 + .25 * n.y); }
vec3 shadeOf(vec3 p, vec3 n, float ao){ float u = n.y * .5 + .5; vec3 c = mix(mix(vec3(.046, .042, .110), vec3(.066, .118, .370), u) + vec3(.045, .022, .018) * max(0., n.z), mix(vec3(.065, .110, .175), vec3(.135, .235, .40), u), storm()); c = mix(c, uPockC.rgb * .35 + vec3(.03, .03, .05), pocketed(p)); return c * mix(vec3(.42, .42, .78), vec3(1.), ao) * ao; }
vec3 shadeOf(vec3 n, float ao){ return shadeOf(uHeroP, n, ao); }
// What shines back out of polished things: a painted panorama of a lit street (sky, roofs, windows, lamps, signs), softer the rougher the thing is, in the colours of the real lamps that stand in that direction.
// hFoot: smallest blur step (footprint of the pixel, and at least 2.6 on flat things: big flat faces never show single windows)
float hFoot = 0.;
vec4 townAt(vec3 R, float l){ l += smoothstep(.80, 1., abs(R.y)) * 3.; vec4 t = textureLod(uPano, vec2(atan(R.z, R.x) * .1591549 + .5, R.y * .5 + .5), l); t.rgb *= t.rgb * 7.; return t; }
vec3 house(vec3 p, vec3 R, float rough){ float w = storm(), k = clamp(rough * 1.35, 0., 1.), l = max(k * 5.4, hFoot), up = smoothstep(-.02, .62, R.y); vec4 t = townAt(R, l);
  if (uPock.w > .001 && pocketed(p) > .5) return uPockC.rgb * (.22 + .5 * t.a + 1.1 * min(vec3(1.), t.rgb)) * (.5 + .5 * up);
  vec3 sky = mix(vec3(.24, .17, .42), vec3(.045, .085, .34), up); sky = mix(sky, vec3(.030, .055, .10) + vec3(.3, .42, .7) * uBolt.w, w); vec3 h = normalize(vec3(R.x, .001, R.z)); float flat_ = 1. - smoothstep(.45, 1., abs(R.y)), a = alive(p);
  vec3 g = glowOf(p + h * 5. + vec3(0., 1., 0.)) * .8 + glowOf(p + h * 14. + vec3(0., 3., 0.)) * .9; float gm = max(g.r, max(g.g, g.b)); vec3 wall = mix(vec3(.030, .030, .075), vec3(.020, .024, .040), smoothstep(.02, -.1, R.y)) * mix(1., .6, w) + g * mix(.20, .11, smoothstep(.02, -.1, R.y)) * mix(.45, 1., k);
  vec3 c = mix(wall, sky, t.a) + t.rgb * a * (.22 + mix(.85, .55, k) * min(gm, 1.6)) * mix(vec3(1.), g / max(gm, .05), .35); return c + g * flat_ * mix(.13, .60, k); }
vec3 house(vec3 R, float rough){ return house(uHeroP, R, rough); }
// The picture upside down in wet ground. blur 0..1 draws it out towards the viewer. Needs the plane this ground lies in (uMirY); elsewhere the painted town and the baked light do it.
vec3 mirrored(vec3 p, vec3 N, vec3 V, float blur){
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  if (uMirOn > .5 && abs(p.y - uMirY.x) < .7) {
    vec4 q = uMirM * vec4(p.x, uMirY.x, p.z, 1.);
    vec2 uv = q.xy / max(q.w, .001);
    // Reproject in the cached camera's basis. Ripple crests stay fixed in the
    // harbour even while the player turns. Fade distortion at the image border.
    vec2 axis = uMirY.yz;
    vec2 bend = vec2(dot(N.xz,axis), dot(N.xz,vec2(-axis.y,axis.x)));
    vec2 room = max(vec2(0.), .5 - abs(uv-.5));
    uv += clamp(bend * vec2(.23,.37), -room, room);
    // Three soft vertical taps, exploiting the mirror's existing mip chain.
    float st = blur*.046, lod = max(0., log2(.84 + st*uMirY.w*.70));
    vec2 off = vec2(0., min(st,room.y));
    vec3 mid = min(textureLod(uMir,uv,lod).rgb, vec3(5.));
    vec3 pos = min(textureLod(uMir,uv+off,lod).rgb, vec3(5.));
    vec3 neg = min(textureLod(uMir,uv-off,lod).rgb, vec3(5.));
    return .5 * mid + .25 * (pos + neg);
  }
  vec3 h = normalize(vec3(R.x, .001, R.z)), s = vec3(0.); float sky = 0., l = 1.4 + blur * 2.4; for (int i = 0; i < 3; i++) { float k = float(i) - 1., w = i == 1 ? .5 : .25; vec4 t = townAt(normalize(vec3(R.x, clamp(R.y * exp2(k * (.25 + blur * .9)), .012, .95), R.z)), l); s += t.rgb * w; sky += t.a * w; }
  float tk = 2.6 / max(R.y, .08), a = alive(p); vec3 g = glowOf(p + h * min(tk * .5, 30.) + vec3(0., 1., 0.)) * .8 + glowOf(p + h * min(tk, 60.) + vec3(0., 1., 0.)); float gm = max(g.r, max(g.g, g.b)); vec3 c = mix(vec3(.030, .028, .070) + g * .22, airOf(vec3(R.x, max(R.y, .02), R.z)), sky) + s * a * (.20 + .60 * min(gm, 1.6)) * mix(vec3(1.), g / max(gm, .05), .4) + g * .30; return c / (1. + .25 * max(c.r, max(c.g, c.b))); }
`.replace('uniform float uShadeOn, uMirOn, uSize;', 'uniform float uShadeOn, uMirOn;\n#ifndef SIZED\nuniform float uSize;\n#endif\n');
export const OWN = ['uTime', 'uHush', 'uDawn', 'uSea', 'uDrain', 'uBack', 'uRain', 'uWet', 'uPrint', 'uBolt', 'uPock', 'uPockC', 'uBoom', 'uBoomC', 'uShade', 'uShadeM', 'uShadeOn', 'uMir', 'uMirM', 'uMirOn', 'uMirY', 'uPano', 'uPlan', 'uSize', 'uGrain', 'uCity', 'uCityA', 'uKey', 'uSee', 'uSee0', 'uSeeY', 'uLamp', 'uHero', 'uHeroK', 'uHeroC'];
export const uni = paint => Object.fromEntries(OWN.map(k => [k, paint.u[k]]));

// 256 x 256, repeats. r soft bumps, gb their slope, a slow wide clouds
function grain() {
  const n = 256, layer = (cells, seed) => { let q = seed; const R = () => (q = q * 16807 % 2147483647) / 2147483647, t = Float32Array.from({ length: cells * cells }, R), a = new Float32Array(n * n), f = cells / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let u = x * f, v = y * f; const i = floor(u), j = floor(v), i1 = (i + 1) % cells, j1 = (j + 1) % cells; u -= i; v -= j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); a[y * n + x] = (t[j * cells + i] * (1 - u) + t[j * cells + i1] * u) * (1 - v) + (t[j1 * cells + i] * (1 - u) + t[j1 * cells + i1] * u) * v; } return a; };
  const L = [layer(8, 11), layer(16, 29), layer(32, 37), layer(64, 83), layer(128, 97)], W = [layer(3, 7), layer(7, 5), layer(17, 3)], h = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const r = 1 - abs(L[1][i] * 2 - 1); h[i] = L[0][i] * 0.24 + r * r * 0.26 + L[2][i] * 0.22 + L[3][i] * 0.16 + L[4][i] * 0.12; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, gx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], gy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], b = v => max(0, min(255, 127.5 + v)); d[i * 4] = max(0, min(255, h[i] * 255)); d[i * 4 + 1] = b(gx * 1100); d[i * 4 + 2] = b(gy * 1100); d[i * 4 + 3] = (W[0][i] * 0.5 + W[1][i] * 0.32 + W[2][i] * 0.18) * 255; }
  const t = new DataTexture(d, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// 512 x 128, round the horizon (across) and by height of the ray (up): rgb = lights (square root of a seventh), a = open sky. Every smaller step is really blurred, so rough things get soft, believable reflections.
function town() {
  const w = 512, h = 128, a = new Float32Array(w * h * 4); let q = 4711; const R = () => (q = q * 16807 % 2147483647) / 2147483647, put = (x, y, c, k = 1) => { if (y < 0 || y >= h) return; const i = (y * w + ((x % w) + w) % w) * 4; for (let j = 0; j < 3; j++) a[i + j] = max(a[i + j], c[j] * k); }, spot = (x, y, r, c, k) => { for (let j = -ceil_(r * 2); j <= r * 2; j++) for (let i = -ceil_(r * 2); i <= r * 2; i++) { const d = hypot(i, j) / r; if (d < 2) put(floor(x) + i, floor(y) + j, c, k * exp(-d * d * 1.6)); } }, ceil_ = Math.ceil, Y = v => floor((v * 0.5 + 0.5) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[(y * w + x) * 4 + 3] = y > Y(0.05) ? 1 : 0; const hues = [[1, 0.20, 0.10], [1, 0.06, 0.42], [0.1, 1, 0.55], [1, 0.46, 0.06], [0.09, 0.36, 1], [0.05, 0.8, 1]];
  for (let x = 0; x < w;) { const bw = 16 + floor(R() * 26), gap = R() < 0.22, top = gap ? 0.03 : 0.14 + 0.40 * R() ** 1.4, y1 = Y(top); for (let i = x; i < min(w, x + bw); i++) for (let y = 0; y < y1; y++) a[(y * w + i) * 4 + 3] = 0; if (!gap) { for (let i = x + 1; i < min(w, x + bw - 1); i++) for (let y = Y(0.005); y < Y(0.075); y++) if ((i - x) % 9 > 1) put(i, y, [1, 0.60, 0.28], 1.15); for (let c = 0; c * 5 + 6 < bw; c++) for (let r = 0; Y(0.12) + r * 6 + 4 < y1; r++) if (R() < 0.52) { const cool = R() < 0.14, k = 0.45 + 0.8 * R(); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) put(x + 3 + c * 5 + i, Y(0.12) + r * 6 + j, cool ? [0.5, 0.75, 1] : [1, 0.58, 0.26], k); } if (R() < 0.62) { const c = hues[floor(R() * 6)], X = x + 4 + floor(R() * (bw - 8)), len = 8 + R() * 14; for (let j = 0; j < len; j++) { put(X, Y(0.13) + j, c, 2.4); put(X + 1, Y(0.13) + j, c, 2.4); } } } x += bw; }
  for (let i = 0; i < 26; i++) { const x = i / 26 * w + R() * 8; spot(x, Y(0.10 + 0.10 * R()), 1.5, [1, 0.72, 0.40], 4.5); if (i % 2) spot(x + 5, Y(0.17), 1.2, [1, 0.72, 0.40], 3); } for (let k = 0; k < 5; k++) { const x0 = R() * w, len = 60 + R() * 70; for (let i = 0; i <= 14; i++) { const u = i / 14; spot(x0 + len * u, Y(0.52 - 0.17 * 4 * u * (1 - u)), 0.9, hues[(i + k) % 4], 1.8); } } for (let x = 0; x < w; x++) for (let y = Y(-0.14); y < Y(0); y++) put(x, y, [1, 0.5, 0.24], 0.10 * (y - Y(-0.14)) / 9);
  const enc = (p, n) => { const d = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) d[i] = i % 4 === 3 ? p[i] * 255 : min(255, Math.sqrt(p[i] / 7) * 255); return d; }, mips = [{ data: enc(a, w * h), width: w, height: h }]; let p = a, W = w, H = h; while (W > 1 || H > 1) { const t = new Float32Array(W * H * 4), K = [0.0625, 0.25, 0.375, 0.25, 0.0625]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let k = -2; k <= 2; k++) s += p[(y * W + (x + k + W * 4) % W) * 4 + c] * K[k + 2]; t[(y * W + x) * 4 + c] = s; } const u = new Float32Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let k = -2; k <= 2; k++) s += t[(max(0, min(H - 1, y + k)) * W + x) * 4 + c] * K[k + 2]; u[(y * W + x) * 4 + c] = s; } const W2 = max(1, W >> 1), H2 = max(1, H >> 1), v = new Float32Array(W2 * H2 * 4), sx = W / W2, sy = H / H2; for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) s += u[((y * sy + j) * W + x * sx + i) * 4 + c]; v[(y * W2 + x) * 4 + c] = s / (sx * sy); } p = v; W = W2; H = H2; mips.push({ data: enc(p, W * H), width: W, height: H }); }
  const t = new DataTexture(mips[0].data, w, h, RGBAFormat); t.mipmaps = mips; t.wrapS = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
export async function loadPaint(renderer, env) {
  const g = grain(), see = { value: new Vector4() }, v4 = (...a) => ({ value: new Vector4(...a) }), one = v => ({ value: v }), dot = (...c) => { const t = new DataTexture(new Uint8Array(c), 1, 1, RGBAFormat); t.needsUpdate = true; return t; };
  const u = { uTime: one(0), uHush: one(0), uDawn: one(0), uSea: one(-3), uDrain: one(0), uBack: one(0), uRain: one(0), uWet: one(1), uPrint: v4(0, 0, -1, 0), uBolt: v4(0, 1, 0, 0), uPock: v4(0, -999, 0, 0), uPockC: v4(1, 0.7, 0.4, 1), uBoom: one([0, 1, 2].map(() => new Vector4(0, 80, -300, 0))), uBoomC: one([0, 1, 2].map(() => new Vector3(1, 0.6, 0.3))),
    uSize: one(1), uGrain: one(g), uPano: one(town()), uPlan: one(dot(255, 0, 0, 255)), uEnv: one(env), uKey: v4(1, 1, 1, 1), uCity: one(dot(60, 40, 34, 20)), uCityA: v4(-104, -60, 1 / 208, 1 / 278), uMir: one(dot(20, 14, 40, 255)), uMirM: one(new Matrix4()), uMirOn: one(0), uMirY: v4(0, 0, 0, 0), uShade: one(null), uShadeM: one(new Matrix4()), uShadeOn: one(0), uLamp: one([0, 1, 2, 3].map(() => new Vector4(0, -999, 0, 0))), uHero: one(new Vector3(0, -99, 0)), uHeroK: one(0), uHeroC: one(new Color(1.5, 0.80, 0.30)), uSee: see, uSee0: see, uSeeY: one(new Vector2(0, 1)) };
  const none = new DepthTexture(1, 1, UnsignedIntType); none.compareFunction = 515; none.needsUpdate = true; u.uShade.value = none; const list = [], paint = { u, env, renderer, grain: g, lights: list, stale: true, light(x, y, s, col, reach = 9, power = 1, dark = 0) { list.push([x, y, s, ...col, reach, power, dark]); paint.stale = true; }, relight() { paint.stale = true; }, spots: [], spotN: 0, still: [], contact(x, s, y, r, k = 0.6, long = 1, yaw = 0) { const n = paint.spotN++; if (n >= 220) { paint.spotN = 220; return; } const a = paint.spots[n] || (paint.spots[n] = [0, 0, 0, 0, 0, 0, 0]); a[0] = x; a[1] = s; a[2] = y; a[3] = r; a[4] = k; a[5] = long; a[6] = yaw; }, contactStill(x, s, y, r, k = 0.6, long = 1, yaw = 0) { paint.still.push([x, s, y, r, k, long, yaw]); } }; return paint;
}
const bind = (s, paint, own) => { for (const k of OWN) s.uniforms[k] = paint.u[k]; Object.assign(s.uniforms, own); };
// The hole that keeps Kiln visible, in his own measure
const HOLE = `if (uSee.w > .01) { vec3 sk = uSee.xyz - cameraPosition; float sL = length(sk), z = max(uSize, .12); if (sL < 30. * z) { sk /= sL; vec3 sa = vWP - cameraPosition; float sd = dot(sa, sk), st = sd / sL, so = length(sa - sk * sd) / z, hole = smoothstep(1., .72, so / mix(.55, 1.45, clamp(st, 0., 1.))) * smoothstep(.93, .86, st) * step(-.2, sd) * (vWN.y > .7 && vWP.y < cameraPosition.y || vWP.y < uSee.y - .45 * z ? 0. : 1.); if (hole * uSee.w > fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .96 + .02) discard; } }`;

// One lit surface. o: key, own, colors, attrs (vertex head), norm, move (vertex body: may change transformed and vWN), head, body (sets alb, Nb, ao, glow, metal, rough, coat, nap, napC, alpha), end; solid (no hole), wet (mirror)
export function surface(paint, o, extra = {}) {
  const m = new MeshLambertMaterial({ color: 0xffffff, vertexColors: !!o.colors, side: FrontSide, ...extra }), own = o.own || {}; m.own = own; m.customProgramCacheKey = () => 'bay10' + o.key + !!o.solid + !!o.wet; m.shadowSide = DoubleSide;
  m.onBeforeCompile = s => { bind(s, paint, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP, vWN, vLP, vLN; uniform float uTime, uDrain; ${o.attrs || ''}`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nif (!(dot(objectNormal, objectNormal) > 1e-6)) objectNormal = vec3(0., 1., 0.); ${o.norm || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wq; mat3 wr = mat3(modelMatrix);\n#ifdef USE_INSTANCING\nwr = wr * mat3(instanceMatrix);\n#endif\nvWN = wr * objectNormal; vLP = position; vLN = normal; ${o.move || ''}\nwq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWP = (modelMatrix * wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define SIZED\nvarying vec3 vWP, vWN, vLP, vLN; ${SEE.split('float duck')[0]} ${HAZE} ${LIGHT} uniform vec3 uHero, uHeroC; uniform float uHeroK; vec3 alb, Nb, Ng, glow, napC; float ao, dist, metal, rough, nap, coat, alpha, puddle; float hash1(float n){ return fract(sin(n * 91.7) * 4375.85); } float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.2))) * 437.58); } ${o.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nNg = normalize(vWN) * (gl_FrontFacing ? 1. : -1.); Nb = Ng; alb = diffuseColor.rgb; ao = 1.; glow = vec3(0.); metal = 0.; rough = .8; nap = 0.; coat = 0.; napC = vec3(0.); alpha = 1.; puddle = 0.; dist = length(cameraPosition - vWP); float bend = length(fwidth(vWN)) / max(1e-5, length(fwidth(vWP))); ${o.solid ? '' : HOLE} ${o.body || ''}\ndiffuseColor.rgb = alb; diffuseColor.a = alpha;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(Nb, 0.)).xyz);')
      .replace('#include <opaque_fragment>', `{ float lk = sunlit(vWP, Ng);
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  if (receiveShadow) { DirectionalLightShadow ds = directionalLightShadows[0]; lk *= getShadow(directionalShadowMap[0], ds.shadowMapSize, ds.shadowIntensity, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[0]); }
#endif
  vec3 V = (cameraPosition - vWP) / dist, h = uHero - vWP, K = keyAt(vWP), E = lamps(vWP, Nb) + uHeroC * uHeroK / (.4 + dot(h, h) / (uSize * uSize)), S = shadeOf(vWP, Nb, ao); float NV = clamp(dot(Nb, V), 0., 1.), roundy = smoothstep(.10, .55, bend); { float ft = log2(max(1., length(fwidth(vWN)) * 90.)); hFoot = max(ft, 2.7 * smoothstep(.05, .14, rough) * (1. - roundy)); } float nl = max(0., dot(Nb, SUNDIR)), drop = mix(.62, 1., lk);
  ${o.wet ? 'if (Ng.y > .7) { float em = max(E.r, max(E.g, E.b)); E *= mix(.34, 1.10, smoothstep(.22, 1.45, em)); alb = mix(vec3(dot(alb, vec3(.3, .5, .2))), alb, .86) * vec3(.80, .93, 1.14); }' : ''}
  vec3 dif = alb * (K * nl * lk * mix(1., ao, .3) + S * drop + E * ao * drop);
  if (metal + coat > .01) { vec3 R = reflect(-V, Nb), H = normalize(V + SUNDIR); float sh = mix(260., 7., clamp(rough * 1.5, 0., 1.)), hl = pow(max(0., dot(Nb, H)), sh) * (sh + 6.) * .030; vec3 sp = min(K * lk * hl, vec3(4.)), en = house(vWP, R, rough) * mix(.5, 1., ao);
    if (metal > .01) { vec3 mt = alb * (en * mix(1.25, .9, rough) + sp * 1.5 + E * mix(.05, .45, min(1., rough * 2.5)) + K * lk * nl * mix(.04, .22, min(1., rough * 2.5))); mt += alb * alb * en * pow(1. - NV, 3.) * .5; mt /= 1. + mt.r * .18; dif = mix(dif, mt, metal); }
    if (coat > .01) { float fr = .045 + .62 * pow(1. - NV, 5.) * (1. - rough * .7); vec3 gl = en * fr + sp * .30; dif = dif * (1. - fr * coat * .6) + coat * gl; } }
  if (nap > .01) { float f = pow(1. - NV, 2.1); dif += nap * napC * (S * .9 + E * .5 + K * lk * .3) * f * ao; }
  if (roundy > .01) { float rm = 1. - NV; rm *= rm * roundy * mix(1., ao, .7); dif += (alb * .85 + .045) * rm * (K * lk * (.18 + .85 * max(0., dot(Nb, normalize(SUNDIR - V * .55)))) + E * .24) * (1. - .7 * metal); }
  outgoingLight = dif + glow; ${o.end || ''} if (!(dot(outgoingLight, vec3(1.)) < 180.) || dot(outgoingLight, vec3(1.)) < 0.) outgoingLight = alb * E; outgoingLight = haze(outgoingLight, vWP, dist); }\n#include <opaque_fragment>`).replace('#include <fog_fragment>', ''); };
  return m;
}
export const lit = surface;
const WEAVE = `vec2 face(vec3 q, vec3 n){ vec3 a = abs(n); return a.y > a.x && a.y > a.z ? q.xz : a.x > a.z ? q.zy : q.xy; }
vec3 lift(vec2 g, vec3 n){ vec3 a = abs(n); return a.y > a.x && a.y > a.z ? vec3(g.x, 0., g.y) : a.x > a.z ? vec3(0., g.y, g.x) : vec3(g, 0.); }
vec4 g1, g2;
void stuff(vec3 fin, vec3 lp, vec3 ln){ float k = fin.z; vec2 q = face(k > 7.5 && k < 11.5 ? vWP : lp, k > 7.5 && k < 11.5 ? Ng : ln), gr; g1 = texture2D(uGrain, q * .23); g2 = texture2D(uGrain, q * 1.3 + .2); gr = (g2.gb - .5) * .05 + (g1.gb - .5) * .12; rough = fin.y; metal = 0.;
  if (k < .5) { metal = fin.x; float age = smoothstep(.45, .78, g1.a * .7 + g2.r * .4); alb *= .92 + .2 * g1.r; alb = mix(alb, alb * vec3(.44, .30, .24), age * .5); rough += age * .18 + (g2.r - .45) * .12; ao *= mix(1., .6, smoothstep(.2, -.7, Nb.y)); gr *= 1.2; }
  else if (k < 1.5) { nap = 1.; napC = alb * 2.4 + .05; float cr = smoothstep(.35, .75, g1.a + (g2.r - .5) * .5); alb *= .66 + .5 * cr; gr += (g1.gb - .5) * .5; rough = 1.; }
  else if (k < 2.5) { float w = (lp.x + lp.y * 1.3 + lp.z) * 7., t = fract(w), s = 1. - smoothstep(.3, 1.4, fwidth(w)); alb *= mix(1., .45 + .85 * sin(t * 3.1416), s); metal = fin.x * .8; }
  else if (k < 3.5) { coat = 1.; alb *= .90 + .2 * g1.a; gr *= .10; rough += (g2.r - .5) * .06; }
  else if (k < 4.5) {
    float px = q.x*1.6, id = floor(px), side = fract(px)-.5;
    float s = 1. - smoothstep(.2,.8,fwidth(px));
    float v = hash1(id+4.), bend = .065*g1.a + .018*g1.r;
    vec4 wood = textureLod(uGrain,vec2(q.x*.86+bend+id*.37,q.y*.075+v),
      log2(max(1.,256.*max(fwidth(q.x)*.86,fwidth(q.y)*.075))));
    float edge = smoothstep(.428,.51,abs(side))*s;
    alb *= (.68+.60*wood.r) * mix(1.,.82+.36*v,s) * (1.-.58*edge);
    gr.x += (.13*(wood.g-.5) - .22*edge*sign(side))*s;
    coat = .39*step(fin.y,.75); rough = .46-.11*wood.r;
  }
  else if (k < 5.5) { alb *= .82 + .36 * g1.r; }
  else if (k < 6.5) { vec4 b = texture2D(uGrain, q * vec2(.31, 1.1)); alb *= .80 + .26 * b.r + .18 * g1.a; gr += (b.gb - .5) * .12; }
  else if (k < 7.5) { float al = alive(vWP), on = fin.x < .5 ? al : fin.x < 1.5 ? 1. : 1. - al, fl = .94 + .06 * sin(uTime * 7. + vWP.x * 3. + vWP.z * 5.); glow = alb * fin.y * (.03 + .97 * on) * fl * mix(1., .55 + .6 * max(0., dot(Ng, normalize(cameraPosition - vWP))), .7); alb *= .30; coat = .6; rough = .2; }
  else if (k < 8.5) { float px = q.x * 1.45, id = floor(px), py = q.y * .22 + hash1(id) * 7., jd = floor(py), pf = fract(px), qf = fract(py), r1 = hash2(vec2(id, jd)), fw = fwidth(px), s = 1. - smoothstep(.2, .9, fw), grn = textureLod(uGrain, vec2(q.x * .9 + r1 * 9., q.y * .06 + r1 * 3.), log2(max(1., 256. * fwidth(q.x)))).r; float gap = max(smoothstep(.05, .0, min(pf, 1. - pf)), smoothstep(.012, .0, min(qf, 1. - qf))) * s; alb *= mix(1., (.70 + .5 * r1) * (.62 + .8 * grn), s * .5 + .5) * (1. - .65 * gap); coat = .8; rough = .16 + .2 * g1.a; gr = (g2.gb - .5) * .012 + vec2((r1 - .5) * .03, 0.) * s; }
  else if (k < 9.5) { vec2 u = q / 1.1, c = floor(u), f = abs(fract(u) - .5); float ch = mod(c.x + c.y, 2.), e = smoothstep(.47, .492, max(f.x, f.y)); alb = mix(alb * (.85 + .3 * g1.a), vec3(.055, .11, .10) * (.7 + .8 * g1.a), abs(Ng.y) < .6 ? 0. : ch) * (1. - .55 * e); coat = 1.; rough = .10 + e * .3; gr = (hash2(c) - .5) * vec2(.02); }
  else if (k < 10.5) { vec2 u = q * .9, f = fract(u) - .5; float r = length(f), st = smoothstep(.02, .0, abs(r - .26) - .035) + smoothstep(.09, .06, r) + smoothstep(.03, .0, abs(abs(f.x) + abs(f.y) - .5) - .02) * .6; alb = mix(alb, vec3(.62, .38, .13), min(1., st) * .75); alb *= .7 + .5 * g2.r; nap = 1.; napC = alb * 1.4 + .03; rough = 1.; }
  else if (k < 11.5) { vec2 u = q * vec2(1.7, 1.7); u.x += mod(floor(u.y), 2.) * .5; vec2 f = fract(u) - .5; float a = atan(f.y, f.x), r = length(f), pet = smoothstep(.03, -.02, r - .20 - .08 * cos(a * 5.)), st = smoothstep(.02, .0, abs(f.x - .08 * sin(f.y * 6.3)) - .012); alb = mix(alb, alb * 1.9 + vec3(.05, .035, .01), max(pet, st * .7)); alb *= .86 + .28 * g1.r; }
  else if (k < 12.5) { coat = 1.; float cr = smoothstep(.06, .0, abs(texture2D(uGrain, q * .11).a - .5 + (g1.r - .5) * .4)); alb = mix(alb * (.55 + .5 * g1.a), alb * .4 + .55, cr * .5 * step(.2, alb.b)); rough = fin.y; gr *= .5; nap = .6; napC = alb; }
  else if (k < 13.5) { alb *= .72 + .5 * g2.r; coat = .35; rough = .42; gr += (texture2D(uGrain, q * 3.1).gb - .5) * .10; }
  else if (k < 15.5) { vec3 V = normalize(vWP - cameraPosition); vec2 v = face(lp, ln); vec3 t = abs(Ng.x) > .5 ? vec3(V.z, V.y, abs(V.x)) : vec3(V.x, V.y, abs(V.z)); vec2 rp = v + t.xy / max(.25, t.z) * 1.1; float lampy = exp(-pow(length(vec2(fract(rp.x * .31 + .5) - .5, fract(rp.y * .31) - .7)) * 4., 2.)); glow = alb * (.03 + .97 * alive(vWP)) * (.35 + .5 * g1.r + 2.0 * lampy) * fin.y; alb *= .06; coat = 1.6; rough = .06; gr *= .1; }
  else if (k < 16.5) { vec4 b = texture2D(uGrain, q * vec2(.37, .045)); float st = smoothstep(.52, .72, b.r) * smoothstep(.3, -.2, abs(Ng.y) - .4); alb *= (.80 + .36 * g1.a) * (.9 + .2 * g2.r); alb = mix(alb, alb * vec3(.55, .52, .60), st * .7); gr *= 1.1; coat = .10 * uWet; rough = .7; }
  else if (k < 17.5) { vec2 u = q / vec2(.50, .165); u.x += .5 * mod(floor(u.y), 2.); vec2 id = floor(u), f = fract(u); float s = 1. - smoothstep(.25, 1., fwidth(u.y)), r = hash2(id), m = max(smoothstep(.10, .0, min(f.y, 1. - f.y) ), smoothstep(.04, .0, min(f.x, 1. - f.x))) * s; alb *= mix(1., .62 + .75 * r, s) * (.8 + .4 * g1.a); alb = mix(alb, vec3(.19, .155, .16), m * .75); gr += vec2(f.x < .05 ? -.3 : f.x > .95 ? .3 : 0., f.y < .12 ? -.45 : f.y > .88 ? .45 : 0.) * s; float nk = smoothstep(.60, .70, g2.r) * s; alb *= 1. - .35 * nk; gr += (g2.gb - .5) * .16 * s; coat = .06; rough = .7; }
  else if (k < 18.5) { float w = smoothstep(.50, .64, g1.a); alb *= (.72 + .6 * g2.r) * mix(1., .55, w); alb *= .75; coat = mix(.25, .9, w); rough = mix(.4, .10, w); gr *= mix(2.2, .15, w); vec2 u = q / vec2(4., 2.4), f = abs(fract(u) - .5); alb *= 1. - .35 * smoothstep(.485, .497, max(f.x, f.y)); }
  else if (k < 19.5) { alb *= .8 + .4 * g2.r; coat = .5; rough = .35; }
  else if (k < 20.5) { vec4 b = texture2D(uGrain, q * 3.7), c = texture2D(uGrain, q * 13.); float near_ = smoothstep(22., 3., dist / max(1., uSize)); alb *= (.72 + .5 * g1.a) * mix(1., .45 + 1.1 * b.r, .75); alb += vec3(.10, .09, .10) * smoothstep(.62, .72, b.r) * near_ * alb.b * 4.; float cr = smoothstep(.007, .0, abs(texture2D(uGrain, q * .045).r - .5 + (g2.r - .5) * .06)) * smoothstep(.50, .62, g1.a); alb *= 1. - .5 * cr; gr = (b.gb - .5) * .34 + (c.gb - .5) * .30 * near_ + (g1.gb - .5) * .05; if (uSize < .5) { vec4 d = texture2D(uGrain, q * 41.); alb *= .55 + .9 * d.r; gr += (d.gb - .5) * .5; } coat = .35; rough = .3; }
  else if (k < 21.5) { vec2 u = q / vec2(1.3, .9); u.x += .5 * mod(floor(u.y), 2.); vec2 id = floor(u), f = min(fract(u), 1. - fract(u)) * vec2(1.3, .9); float s = 1. - smoothstep(.2, .8, fwidth(u.y)), j = smoothstep(.030, .008, min(f.x, f.y)) * s, r = hash2(id); vec4 b = texture2D(uGrain, q * 2.9); alb *= mix(1., .80 + .42 * r, s) * (.62 + .5 * b.r + .2 * g1.a); alb = mix(alb, alb * vec3(1.18, .98, .86), step(.72, r) * s); alb = mix(alb, vec3(.020, .024, .026) + vec3(.012, .035, .008) * step(.5, g1.r), j); gr = (b.gb - .5) * .16 + (vec2(r, hash2(id + 3.)) - .5) * .035 * s; if (uSize < .5) { vec4 d = texture2D(uGrain, q * 29.); alb *= .6 + .8 * d.r; gr += (d.gb - .5) * .4; } ao *= 1. - .5 * j; coat = .4; rough = .25; }
  else if (k < 22.5) {
    // Dressed setts. A flattened crown catches reflected shop signs, a narrow
    // chamfer rolls into the dark joint. Let the profile fade into the mip.
    vec2 u = q/vec2(.49,.31);
    float s = 1.-smoothstep(.17,.74,fwidth(u.y));
    u.x += .5*mod(floor(u.y),2.);
    vec2 f = (fract(u)-.5)*vec2(.49,.31);
    float r = hash2(floor(u));
    vec2 edge = max(vec2(0.),abs(f)-vec2(.183,.093));
    float rim = length(edge) + (g2.r-.5)*.015;
    float joint = smoothstep(.046,.066,rim)*s;
    alb *= mix(1.,(.74+.55*r),s)*(.80+.41*g2.r)*(1.-.71*joint);
    alb *= mix(vec3(.90,.97,1.09),vec3(1.11,1.,.92),g1.a);
    gr = (g2.gb-.5)*.10 - (f*.36 + 5.2*edge*sign(f))*s;
    coat = .66; rough = .28+.13*g1.r;
  }
  else if (k < 23.5) {
    // Waxed ferry planks, staggered end-grain, paired brass pegs and caulking.
    vec2 board = vec2(4.10,.435), uv = q/board;
    float row = floor(uv.y);
    uv.x += hash1(row)*5.;
    vec2 f = fract(uv)-.5, seam = (.5-abs(f))*board;
    vec2 px = fwidth(q);
    float aa = max(.001,max(px.x,px.y)*.55), detail = 1.-smoothstep(.028,.16,aa);
    float r = hash2(floor(uv)), sep = min(seam.x,seam.y);
    float bevel = (1.-smoothstep(.006,.040+aa,sep))*detail;
    float joint = (1.-smoothstep(.004,.016+aa,sep))*detail;
    vec2 knot = (f-vec2(r-.5,.38*(r-.5)))*vec2(6.,3.);
    float swirl = max(0.,1.-dot(knot,knot)); swirl *= swirl;
    float grainY = q.y+.065*g1.a+.028*g1.r+.051*swirl;
    vec4 wood = textureLod(uGrain,vec2(q.x*.060+r*3.,grainY*1.08+r*9.),
      log2(max(1.,256.*max(.060*px.x,1.08*px.y))));
    float line = sin(72.*grainY+38.*r+6.*wood.r) * (1.-smoothstep(.009,.052,px.y));
    float timber = .56+.82*wood.r+.11*line-.24*swirl;
    alb *= mix(vec3(.69,.57,.60),vec3(1.08,.86,.78),r)
         * mix(1.,timber,detail) * (1.-.81*joint);
    gr = vec2(.05*(wood.g-.5),.15*(wood.b-.5)+.022*line);
    gr -= sign(f)*vec2(step(seam.x,seam.y),step(seam.y,seam.x))*bevel*.28;
    float pegD = length(vec2(seam.x-.096,seam.y-.098));
    float peg = (1.-smoothstep(.019-aa,.023+aa,pegD))*detail;
    alb *= 1.-.68*(1.-smoothstep(.028-aa,.035+aa,pegD))*detail;
    float trim = 0.;
    if (q.y>26. && q.y<72. && abs(q.x)<6.01) {
      // Twin brass stringers with lozenge insets across the ferry and pier.
      float lat = abs(q.x)-4.62, edge = abs(lat);
      float diamond = edge + abs(fract((q.y-43.)*.575)-.5)*.49;
      float stripe = 1.-smoothstep(.103-aa,.115+aa,edge);
      trim = max(1.-smoothstep(.010-aa,.015+aa,abs(edge-.122)),
                 1.-smoothstep(.046-aa,.052+aa,diamond))*detail;
      alb = mix(alb,vec3(.027,.065,.079),stripe*.86*detail);
      float brass = smoothstep(3.4,5.9,abs(q.x));
      glow += vec3(.083,.032,.009)*brass*(.50+.75*wood.r);
    }
    float fitting = max(trim,peg);
    alb = mix(alb,vec3(.87,.49,.14),fitting);
    glow += vec3(.136,.068,.013)*fitting;
    metal = .8*fitting; coat = .84; rough = mix(.31-.12*wood.r,.18,fitting);
  }
  else if (k < 24.5) { vec4 b = texture2D(uGrain, q * 4.3); alb = mix(alb * .45, alb * vec3(1.5, 1.35, 1.), b.r * .7 + g2.r * .4) * (.7 + .6 * g1.a); gr = (b.gb - .5) * 1.1 + (g2.gb - .5) * .5; nap = .8; napC = alb * 1.4; }
  else if (k < 25.5) { vec4 b = texture2D(uGrain, q * vec2(.9, .21) + g1.gb * .3); alb *= .62 + .42 * b.r + .3 * g1.a; gr = (b.gb - .5) * .5 + (texture2D(uGrain, q * 6.).gb - .5) * .16; coat = .9; rough = .16; }
  else if (k < 26.5) {
    // Stretched paper over a bamboo frame. The vertical scallops follow the
    // normal around each lantern, even when a whole string shares a mesh.
    float nv = clamp(abs(dot(Ng,normalize(cameraPosition-vWP))),0.,1.);
    float on = alive(vWP), phase = lp.y*10.5 + .035*(g1.a-.5);
    float fw = fwidth(phase), closeRib = 1.-smoothstep(.11,.58,fw);
    float y = abs(fract(phase)-.5);
    float wire = (1.-smoothstep(.022,.10+fw*.38,y))*closeRib;
    float flap = (1.-smoothstep(.07,.48,y))*closeRib;
    float xz = 2.*Ng.x*Ng.z/max(.03,dot(Ng.xz,Ng.xz));
    float fold = 4.*xz*xz*(1.-xz*xz);
    float fibre = .78+.23*g1.a+.19*g2.r;
    float paper = fibre*(1.-.37*wire-.10*flap-.14*fold*closeRib);
    float center = nv*nv*(1.-.60*abs(Ng.y));
    vec3 core = alb*mix(alb,vec3(1.),.16)*(.35+.80*center)
              + alb*alb*vec3(1.,.76,.45)*center*.46;
    glow = core*fin.y*paper*(.036+.964*on);
    alb *= (.49-.28*on)*(1.-.43*wire);
    rough = .9;
  }
  else if (k < 27.5) { coat = 1.1; rough = fin.y; vec3 V = normalize(cameraPosition - vWP); glow = alb * alb * lamps(vWP - V * .5, -V) * .35 * (1. - .5 * abs(dot(Ng, V))); gr *= .05; }
  else if (k < 28.5) { float p_ = smoothstep(.42, .62, g1.a * .7 + g2.r * .35); alb = mix(vec3(.30, .115, .055), alb, p_) * (.75 + .5 * g2.r); float px = q.x * 1.3, s = 1. - smoothstep(.2, .8, fwidth(px)); alb *= 1. - .4 * smoothstep(.06, .0, abs(fract(px) - .5)) * s; coat = .5; rough = .3; }
  else if (k < 29.5) { vec2 u = q / vec2(.34, .40); u.x += .5 * mod(floor(u.y), 2.); vec2 id = floor(u), f = fract(u); float s = 1. - smoothstep(.25, .9, fwidth(u.y)), r = hash2(id); float c_ = length(vec2(f.x - .5, f.y * .8)); alb *= mix(1., (.62 + .7 * r) * (1. - .6 * smoothstep(.42, .55, c_)), s); gr = vec2(f.x - .5, .5) * .5 * s + (g2.gb - .5) * .1; coat = .7; rough = .2; }
  else if (k < 30.5) { coat = 1.5; rough = fin.y; float nv = abs(dot(Ng, normalize(cameraPosition - vWP))); vec4 fl = texture2D(uGrain, q * 9.); alb = mix(alb * vec3(.40, .36, .46), alb * 1.12, smoothstep(.05, .85, nv)); alb += alb * smoothstep(.66, .80, fl.r) * smoothstep(9., 2., dist / max(uSize, .3)) * 1.4 * nv; gr = vec2(0.); }
  else if (k < 31.5) { metal = 1.; rough = fin.y; gr *= .05; }
  else if (k < 32.5) { vec4 b = texture2D(uGrain, q * 2.1), c = texture2D(uGrain, q * 6.3); vec3 V = normalize(cameraPosition - vWP); float lf = smoothstep(.36, .62, b.r * .6 + c.r * .4); alb *= mix(.42, 1.35, lf) * (.8 + .4 * g1.a); alb = mix(alb, alb * vec3(1.5, 1.25, .55), smoothstep(.55, .75, c.a) * .5); gr = (b.gb - .5) * .85 + (c.gb - .5) * .6; ao *= mix(.55, 1., lf) * mix(.62, 1., smoothstep(-.6, .5, Ng.y)); glow = alb * vec3(1.25, 1.1, .5) * lamps(vWP - Ng * .6, -Ng) * .42 * lf; nap = .5; napC = alb * 1.6; coat = .25 * lf; rough = .5; }
  else if (k < 33.5) { vec2 u = q * 46.; float s = 1. - smoothstep(.25, .9, fwidth(u.x) + fwidth(u.y)); vec2 f = fract(u) - .5; float ov = mod(floor(u.x) + floor(u.y), 2.); vec2 th = ov < .5 ? vec2(f.x, 0.) : vec2(0., f.y); alb *= mix(1., (ov < .5 ? .92 : 1.10) * (1.12 - 1.1 * dot(th, th) * 2.), s) * (.84 + .3 * g1.a); gr = th * .9 * s + (g1.gb - .5) * .20; nap = .7; napC = alb * 1.5 + .02; rough = 1.; }
  else { float s = 1. - smoothstep(.3, 1., fwidth(q.x * 30.) + fwidth(q.y * 30.)); alb *= .75 + .5 * g2.r; gr = (texture2D(uGrain, q * 8.).gb - .5) * .12 * s; coat = .35; rough = .42; }
  Nb = normalize(Nb - lift(gr, k > 7.5 && k < 11.5 || k > 15.5 && k < 25.5 ? Ng : ln)); if (k > 15.5 && k < 25.5) Nb = normalize(Ng - lift(gr, Ng)); }
`.replace(/\(k > 7\.5 && k < 11\.5 \? vWP : lp, k > 7\.5 && k < 11\.5 \? Ng : ln\)/, '(k > 7.5 && k < 11.5 || k > 15.5 && k < 25.5 ? vWP : lp, k > 7.5 && k < 11.5 || k > 15.5 && k < 25.5 ? Ng : ln)');
// Rain film, puddles, rings
const WET = `float spill = 0.;
uniform vec4 uPrint;
vec2 rings(vec2 q, float t){
  vec2 tile = q*1.68;
  float id = hash2(floor(tile));
  float age = fract(t * (.82 + .56*id) + 13.*id);
  vec2 v = fract(tile)-.5 - .21*(fract(id*vec2(21.37,53.71))-.5);
  float l = length(v), rim = l-.36*age;
  return v/max(l,.01)*sin(69.*rim)*(1.-smoothstep(.0,.085,abs(rim)))
       * (1.-age)*step(id,.94*uRain);
}
void soak(vec2 q){
  if (Ng.y < .7) return;
  vec2 pl = texture2D(uPlan, vec2(q.x-uCityA.x,-q.y-uCityA.y)*uCityA.zw).rg;
  float st = step(-.5,vWP.y)*step(vWP.y,1.);
  ao *= mix(1.,pl.r,st);
  spill = pl.g*st*alive(vWP)*(1.-pocketed(vWP));
  // Reuse the underlying stone's grain at the irregular wet/dry boundary.
  // Along the raised kerbs the same water runs in longer shallow ribbons.
  float a = texture2D(uGrain,q*.031).a;
  vec2 slope = texture2D(uGrain,q*.34 + uTime*vec2(.020,.013)).gb-.5;
  float avenue = step(26.,-q.y)*step(-q.y,179.)*(1.-step(65.,-q.y)*step(-q.y,115.));
  float gutter = (1.-smoothstep(.16,.66,abs(abs(q.x)-11.12)))*avenue;
  float level = .68*a+.26*g1.r+.06*g2.r+.154*gutter+.032*uRain;
  float rim = smoothstep(.486,.526,level);
  puddle = smoothstep(.515,.551,level)*uWet;
  float film = smoothstep(.392,.53,level)*uWet;
  alb *= 1.-.29*film-.14*(rim*uWet-puddle);
  vec2 w = slope*(.018+.019*uRain);
  if (uRain>.08 && dist<32.) w += rings(q,uTime)*.11*(1.-smoothstep(12.,32.,dist));
  // One travelling capillary ring from a wet footfall, including giant landings.
  float age = (uTime-uPrint.z)*2.6;
  if (age>=0. && age<1. && uPrint.w>.0) {
    vec2 delta = (q-uPrint.xy)/uPrint.w;
    float radius = length(delta), edge = radius-(.19+.85*age);
    if (abs(edge)<.17) {
      float wake = (1.-age)*(1.-smoothstep(.0,.17,abs(edge)));
      w += .114*delta/max(radius,.01)*wake*sin(30.*edge);
      glow += vec3(.037,.059,.088)*wake*puddle;
    }
  }
  vec3 W = normalize(vec3(-w.x,1.,-w.y));
  Nb = normalize(mix(mix(Nb,Ng,film*.37),W,puddle));
  rough = mix(mix(rough*.58+.18,.20,film),.025,puddle);
  // A real mirror is already a clear coat. Skip the second panorama lookup.
  if (uMirOn>.5 && abs(vWP.y-uMirY.x)<.7) coat = 0.;
  else coat *= 1.-.9*max(film,puddle);
}
`;
const SHINE = `{ if (Ng.y>.7) {
  vec3 V_ = (cameraPosition-vWP)/max(dist,.001);
  float nv = clamp(dot(normalize(mix(Ng,Nb,.6)),V_),.02,1.);
  float F = mix(.088,1.,pow(1.-nv,mix(3.55,2.88,puddle)));
  vec3 N2 = normalize(mix(Ng,Nb,mix(.21,1.,puddle)));
  vec3 m = mirrored(vWP,N2,V_,clamp(rough*1.98,.055,1.));
  float am = mix(.46*uWet,1.04,puddle)*F*mix(.56,1.,ao);
  outgoingLight = (outgoingLight + alb*vec3(1.25,.74,.34)*spill*.95)
                * (1.-F*.65*puddle) + m*am
                + glowOf(vWP+vec3(0.,1.,0.))*mix(.008,.030,smoothstep(12.,110.,dist));
} }`;
// The one material for nearly everything solid. Colour every piece with tint(geometry, TONES.x), or give tone/metal/rough/kind.
export function metalMaterial(paint, o = {}) {
  const tinted = !o.tone, own = { uFin: { value: new Vector3(o.metal ?? 1, o.rough ?? 0.3, o.kind ?? 0) }, uGlow: { value: o.glow || 0 }, uGlowC: { value: new Color(...(o.glowColor || o.tone || [1, 0.5, 0.18])) }, uFlash: { value: 0 } };
  const m = surface(paint, { key: 'stuff' + tinted + !!o.duck, own, solid: o.solid, wet: o.wet, colors: tinted, attrs: `${o.duck ? SEE : ''} ${tinted ? 'attribute vec3 finish;' : ''} varying vec3 vFin;`, move: `vFin = ${tinted ? 'finish' : 'vec3(0.)'};${o.duck ? '\n#ifdef USE_INSTANCING\ntransformed *= duck((modelMatrix * instanceMatrix[3]).xyz);\n#endif\n' : ''}`, head: `varying vec3 vFin; uniform vec3 uFin, uGlowC; uniform float uGlow, uFlash; ${WEAVE} ${o.wet ? WET : ''}`, body: `stuff(${tinted ? 'vFin' : 'uFin'}, vLP, vLN); ${o.wet ? 'soak(vWP.xz);' : ''}`, end: `${o.wet ? SHINE : ''} outgoingLight += uGlowC * uGlow; outgoingLight = mix(outgoingLight, vec3(3., 2.6, 2.), uFlash);` }, { side: o.side ?? FrontSide });
  if (!tinted) m.color.setRGB(...o.tone); return m;
}
const like = t => (paint, o = {}) => metalMaterial(paint, { ...t, ...o });
export const wetMaterial = (paint, o = {}) => metalMaterial(paint, { solid: true, ...o, wet: true }), foilMaterial = metalMaterial, stuffMaterial = metalMaterial, enamelMaterial = like(TONES.coral), giltMaterial = like(TONES.gilt), brassMaterial = like(TONES.brass), ironMaterial = like(TONES.iron), woodMaterial = like(TONES.walnut), lacquerMaterial = like(TONES.chestnut), paperMaterial = like({ ...TONES.paper, side: DoubleSide }), canvasMaterial = like({ ...TONES.paper, side: DoubleSide }), clothMaterial = like({ ...TONES.cloth, side: DoubleSide }), velvetMaterial = like({ ...TONES.velvet, side: DoubleSide }), iceMaterial = like(TONES.ice), windowMaterial = like(TONES.window);
// Paper lanterns: swing about their upper end when instanced (origin = where they hang)
export function lanternMaterial(paint, o = {}) { const own = { uSwing: { value: o.swing ?? 0.10 }, uFlash: { value: 0 }, uFin: { value: new Vector3(0, 2, 26) }, uGlow: { value: 0 }, uGlowC: { value: new Color(1, 0.5, 0.2) } }; return surface(paint, { key: 'lantern', own, colors: true, attrs: 'attribute vec3 finish; varying vec3 vFin; uniform float uSwing;', move: 'vFin = finish; { vec3 r0 = modelMatrix[3].xyz;\n#ifdef USE_INSTANCING\nr0 = (modelMatrix * instanceMatrix[3]).xyz;\n#endif\n float w = sin(uTime * 1.3 + r0.x * .21 + r0.z * .17) + .5 * sin(uTime * 2.1 + r0.z * .5); transformed.x += w * uSwing * transformed.y; transformed.z += cos(uTime * 1.1 + r0.x) * uSwing * .6 * transformed.y; }', head: `varying vec3 vFin; ${WEAVE}`, body: 'stuff(vFin, vLP, vLN);' }, { side: o.side ?? DoubleSide }); }
// Clear glass: only what shines on it and a breath of colour. Draw it last (renderOrder 6 or more).
export function glassMaterial(paint, o = {}) { const m = surface(paint, { key: 'glass', solid: o.solid, own: { uAlpha: { value: o.alpha ?? 0.10 }, uGlow: { value: o.glow || 0 } }, head: 'uniform float uAlpha, uGlow;', body: 'coat = 1.; rough = .04; { vec3 V = normalize(cameraPosition - vWP); float f = pow(1. - abs(dot(Nb, V)), 3.); alpha = clamp(uAlpha + f * .5, 0., 1.); }', end: 'outgoingLight = outgoingLight * 1.4 + diffuseColor.rgb * uGlow; diffuseColor.a = clamp(diffuseColor.a + dot(outgoingLight, vec3(.03)), 0., 1.);' }, { transparent: true, depthWrite: false, side: o.side ?? DoubleSide }); m.color.setRGB(...(o.tone || [0.62, 0.78, 0.98])); return m; }

// --- Houses: rooms with depth behind every window
export function facade(g, o = {}) { const w = o.wall || [0.42, 0.30, 0.30]; tint(g, { tone: w, metal: o.lit ?? 0.55, rough: (o.style ?? 0) + floor(fr((o.seed ?? 0) * 0.618) * 63) / 64 + 0.004, kind: o.shop ?? 0 }); return g; }
export function windowsMaterial(paint, o = {}) {
  return surface(paint, { key: 'rooms', solid: o.solid ?? true, own: { uFlash: { value: 0 } }, colors: true, attrs: 'attribute vec3 finish; varying vec3 vFin;', move: 'vFin = finish;', head: `varying vec3 vFin; uniform float uFlash; ${WEAVE}
bool isShop = false;
vec3 room(vec2 f, vec3 r, vec2 sz, float dp, float h, vec2 id, out float lampk){ // f metres from the lower left corner of the pane's room, r the look ray (x along, y up, z inwards)
  vec3 p = vec3(f, 0.), t3 = (vec3(r.x > 0. ? sz.x : 0., r.y > 0. ? sz.y : 0., dp) - p) / (r + vec3(1e-4)); float t = min(t3.x, min(t3.y, t3.z)); vec3 q = p + r * t; float hue = hash2(id + 7.); vec3 wall = hue < .45 ? vec3(1., .56, .24) : hue < .68 ? vec3(1., .40, .22) : hue < .82 ? vec3(.95, .74, .46) : hue < .92 ? vec3(.48, .74, .95) : vec3(.95, .30, .46); vec3 c = wall * (.55 + .25 * hash2(id + 2.));
  vec3 lp = vec3(sz.x * (.35 + .3 * h), sz.y * .80, dp * .5); float dl = length(q - lp); if (isShop) c = mix(c, wall * vec3(.62, .50, .46), .5) * (.20 + .95 * exp(-pow((fract(q.x / 1.7) - .5) * 3.2, 2.)) * smoothstep(-.6, 3.2, q.y)); else c *= .14 + 1.45 / (1. + dl * dl * 1.35);
  if (t == t3.y) c *= r.y > 0. ? vec3(.9) : vec3(.34, .24, .20); else if (t == t3.z && isShop) { vec2 g = vec2(q.x * 2.2, (q.y - .35) * 1.55), gi = floor(g), gf = fract(g); float ty = hash2(gi + id), hh = .34 + .42 * hash2(gi + id + 2.), sx = (gf.x - .5) / (.20 + .16 * hash2(gi + 6.)), sy = gf.y / hh, on_ = step(0., g.y) * step(g.y, 4.) * step(.10, hash2(gi + 4.)), wd = ty < .35 ? 1. : ty < .6 ? sqrt(max(0., 1. - pow(sy * 2. - 1., 2.))) : ty < .82 ? (sy > .62 ? .34 : 1.) : 1. - .75 * sy, in_ = on_ * smoothstep(.10, -.04, abs(sx) - wd) * step(sy, 1.); vec3 gc = .5 + .5 * cos(6.283 * (hash2(gi + 1.) + vec3(0., .33, .67))); gc = mix(gc, vec3(1., .8, .5), .15) * (.55 + .75 * sqrt(max(0., 1. - min(1., sx * sx / max(wd * wd, .01))))) * (1. - .35 * smoothstep(.3, .0, gf.y)); float bd = step(0., g.y + .2) * step(g.y, 4.1) * smoothstep(.90, .94, gf.y); float back_ = 1. - .45 * step(0., g.y) * step(g.y, 4.) * smoothstep(1.4, .4, abs(sx)); c = mix(c * back_ * .62, vec3(.62, .34, .15) * .7, bd); c = mix(c, gc * gc * 1.35 * (.35 + .9 * exp(-pow((fract(q.x / 1.7) - .5) * 3., 2.))), in_); } else if (t == t3.z) { vec2 w = q.xy / sz; float pic = step(abs(w.x - .28 - .4 * h), .13) * step(abs(w.y - .60), .13), sh = step(w.y, .34) * step(.25, fract(w.x * 3. + h)); c *= 1. - .55 * pic * step(.4, hash2(id + 3.)); c *= 1. - .55 * sh; } else c *= .72;
  float tz = (dp * (.28 + .3 * hash2(id + 5.))) / max(r.z, .05); if (tz < t) { vec2 k = (p + r * tz).xy; float px = sz.x * (.25 + .5 * hash2(id + 9.)) + sin(uTime * (.15 + .2 * h) + h * 40.) * .25 * sz.x, who = hash2(id + 13.); vec2 d = k - vec2(px, 0.); float m = 0.; if (who > .55) { m = step(length((d - vec2(0., .62)) * vec2(1., .85)), .40); m = max(m, step(length(d - vec2(0., 1.18)), .22)); m = max(m, step(abs(d.x), .17) * step(1.28, d.y) * step(d.y, 1.62)); } else if (who > .25) { float an = atan(d.x, d.y - .7); m = step(length(d - vec2(0., 1.0)), .42 + .20 * sin(an * 7. + h * 9.)); m = max(m, step(abs(d.x), .20) * step(d.y, .55)); } c = mix(c, c * vec3(.10, .08, .11), m); }
  lampk = exp(-pow(length((p + r * (lp.z / max(r.z, .05))).xy - lp.xy) * 3.4, 2.)) * step(lp.z / max(r.z, .05), t); return c + wall * lampk * 3.; }`,
    body: `{ float style = floor(vFin.y + .002), sd = floor(fract(vFin.y + .002) * 64.), litn = vFin.x, shop = vFin.z; vec3 T_ = abs(Ng.x) > abs(Ng.z) ? vec3(0., 0., Ng.x > 0. ? -1. : 1.) : vec3(Ng.z > 0. ? 1. : -1., 0., 0.); vec2 q = vec2(dot(vWP, T_), vWP.y); vec4 a1 = texture2D(uGrain, q * .11), a2 = texture2D(uGrain, q * .9); float al = alive(vWP);
  if (Ng.y > .5) { stuff(vec3(0., .9, 18.), vLP, vLN); } else if (Ng.y < -.5) { alb *= .4; }
  else { vec2 C = style < .5 ? vec2(2.6, 3.6) : style < 1.5 ? vec2(3.0, 3.2) : style < 2.5 ? vec2(1.9, 3.4) : vec2(3.6, 4.0), M = style < .5 ? vec2(.52, .74) : style < 1.5 ? vec2(.44, .56) : style < 2.5 ? vec2(.80, .72) : vec2(.70, .70); bool sh = shop > .1 && q.y < shop; vec2 u; if (sh) { C = vec2(5.2, shop); M = vec2(.86, .74); u = vec2(q.x, q.y) / C; } else u = vec2(q.x, q.y - shop) / C; u.x += sd * .37; vec2 id = floor(u), f = fract(u); float fw = max(fwidth(q.x / C.x), fwidth(q.y / C.y)), fine_ = 1. - smoothstep(.16, .55, fw); id += sd * 3.; float h = hash2(id), h2_ = hash2(id + 31.);
    vec2 e = (.5 * M - abs(f - vec2(.5, sh ? .47 : .5))) * C; float pane = smoothstep(-.02 - fw * .6, .02 + fw * .6, min(e.x, e.y)), frame_ = pane * (1. - smoothstep(.07, .10 + fw, min(e.x, e.y))); vec2 bar = style > 2.5 && !sh ? vec2(.9, 1.0) : sh ? vec2(1.5, 9.) : vec2(M.x * C.x * .5, M.y * C.y * .62); vec2 bf = abs(fract(((f - .5) * C) / bar + .5) - .5) * bar; frame_ = max(frame_, pane * (1. - smoothstep(.03, .05 + fw, bar.x * .5 - max(bf.x, 0.) + (style > 1.5 && style < 2.5 ? 9. : 0.))) * fine_);
    // wall: ribs, sills, courses, streaks
    float rib = style < .5 ? smoothstep(.40, .44, abs(f.x - .5)) : 0., course = smoothstep(.025, .0, abs(f.y - .02)) * fine_; vec3 wl = alb; if (style > 2.5) { stuff(vec3(0., .9, 17.), vLP, vLN); wl = alb; } else { wl *= (.78 + .4 * a1.a) * (.88 + .24 * a2.r); wl = mix(wl, wl * vec3(.62, .60, .70), smoothstep(.50, .72, texture2D(uGrain, q * vec2(.31, .035)).r) * .6); } wl *= 1. + .35 * rib; wl *= 1. - .45 * course; if (style < .5) { float sp = step(abs(f.x - .5), M.x * .5) * (1. - step(abs(f.y - .5), M.y * .5)); wl = mix(wl, vec3(.36, .20, .075) * (.7 + .6 * abs(sin(q.x * 9.))), sp * .7 * fine_); } float sill = step(abs(f.x - .5), M.x * .56) * smoothstep(.03, .0, abs(f.y - (.5 - M.y * .5) + .03)) * fine_; wl *= 1. + .8 * sill; ao *= 1. - .35 * smoothstep(.12, .0, (.5 - M.y * .5) - f.y) * 0.;
    alb = mix(wl, vec3(.030, .026, .036), pane); vec3 V = normalize(vWP - cameraPosition); vec3 r = vec3(dot(V, T_), V.y, max(.04, -dot(V, Ng))); vec2 sz = C * vec2(1., .92); float lk_, on = step(h, sh ? .94 : litn); on *= step(.03, h2_) + (1. - step(.03, h2_)) * step(.5, fract(uTime * 3. + sin(uTime * 7.))); on *= al; vec2 lo = (f) * C; isShop = sh; vec3 rm = room(vec2(lo.x, clamp(lo.y, 0., sz.y)), r, sz, sh ? 5. : 3.4, h, id, lk_); if (sh) rm *= 1.2; float cur = hash2(id + 17.); if (!sh && cur > .55) { float cl = smoothstep(.0, .06, abs(f.x - .5) / M.x - (cur > .8 ? .22 : .33)); rm = mix(rm, vec3(.70, .30, .16) * (.35 + .4 * abs(sin(lo.x * 14.))) * (.5 + h), cl * .85); } if (!sh && cur < .10) rm = mix(rm, vec3(.9, .62, .36) * (.35 + .35 * step(.5, fract(lo.y * 5.))), .9);
    vec3 avg = vec3(.62, .36, .19) * (.7 + .6 * h); rm = mix(avg * (sh ? 1.4 : 1.), rm, fine_); glow = rm * on * pane * (1. - frame_) * (sh ? 1.35 : 1.15); float emer = (1. - al) * step(.94, h2_) * pane; glow += vec3(.85, .30, .07) * emer * .55 * (.8 + .2 * sin(uTime * 11. + h * 30.)); float fw2 = 1. - smoothstep(.5, 1.1, fw); glow = mix(vec3(.62, .36, .19) * litn * al * M.x * M.y, glow, fw2); pane *= mix(M.x * M.y, 1., fw2); alb = mix(alb, vec3(.055, .045, .05), frame_ * .85); coat = pane * (1. - frame_) * 1.35 + .05; rough = mix(.75, .16, pane); if (pane > .5) Nb = normalize(Ng + lift((a1.gb - .5) * .015 + (vec2(h, h2_) - .5) * .02, Ng)); } }`, end: 'outgoingLight = mix(outgoingLight, vec3(3., 2.6, 2.), uFlash);' }, { side: o.side ?? FrontSide });
}
// --- Neon: tubes that burn white in the middle. tint(g, neon('mint', power, flick)). Unlit, cheap.
export function neonMaterial(paint, o = {}) {
  const own = { uPower: { value: o.power ?? 1 } }, m = new ShaderMaterial({ side: o.side ?? FrontSide, uniforms: { ...uni(paint), ...own }, vertexColors: true, vertexShader: `attribute vec3 finish; varying vec3 vC, vWP, vN, vF; void main(){ vec4 q = vec4(position, 1.); vec3 n = normal; vC = color;
#ifdef USE_INSTANCING
q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#endif
#ifdef USE_INSTANCING_COLOR
vC *= instanceColor;
#endif
vF = finish; q = modelMatrix * q; vWP = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: `varying vec3 vC, vWP, vN, vF; ${HAZE} ${LIGHT} uniform float uPower; void main(){ float d = length(cameraPosition - vWP); vec3 V = (cameraPosition - vWP) / d; float nv = abs(dot(normalize(vN), V)), a = alive(vWP); if (vF.x > .01) a *= step(vF.x * .25, fract(sin(floor(uTime * 13.) + floor(vWP.x) * 3.1 + floor(vWP.z)) * 437.5)) * .85 + .15; float co = smoothstep(.52, .98, nv), gz = pow(1. - nv, 3.); vec3 on = (vC * mix(1.75, 3.0, smoothstep(.0, .5, nv)) + (vC * .9 + .34) * co * 1.15 + vec3(.20, .26, .42) * gz) * vF.y * uPower; vec3 off = vC * .07 + vec3(.5, .6, .8) * pow(nv, 40.) * .35 + shadeOf(vWP, normalize(vN), 1.) * .5 * (.3 + pow(1. - nv, 2.)); gl_FragColor = vec4(haze(mix(off, on, a), vWP, d * .7), 1.); }` }); m.own = own; return m;
}
// --- Soft halos round lamps, one draw for all
export function glows(paint, list, o = {}) {
  const q = new PlaneGeometry(1, 1), g = q.toNonIndexed(), n = max(1, list.length), m = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...uni(paint), uK: { value: o.power ?? 1 } }, vertexShader: `attribute vec4 at4, col4; varying vec2 vQ; varying vec4 vC; varying vec3 vWP; void main(){ vQ = position.xy * 2.; vec3 c = at4.xyz; vec3 f = normalize(cameraPosition - c), r = normalize(cross(vec3(0., 1., 0.), f) + vec3(1e-5, 0., 0.)), u = cross(f, r); c += f * at4.w * .25; vC = col4; vWP = at4.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(c + (r * position.x + u * position.y) * at4.w * 2., 1.); }`, fragmentShader: `varying vec2 vQ; varying vec4 vC; varying vec3 vWP; ${HAZE} uniform float uK; void main(){ float r = length(vQ); if (r > 1.) discard; float a = alive(vWP), on = vC.w < .5 ? a : vC.w < 1.5 ? 1. : 1. - a, d = length(cameraPosition - vWP); float k = pow(1. - r, 3.) * .55 + exp(-r * r * 40.) * .6; gl_FragColor = vec4(vC.rgb * k * on * uK * (1. - uHush * .8) * exp(-d * .0022), 1.); }` });
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4); list.forEach((q, i) => { A.set([q.x, q.y, -q.s, q.r ?? 2], i * 4); B.set([...(q.col || [1, 0.5, 0.2]), q.on || 0], i * 4); }); g.setAttribute('at4', new InstancedBufferAttribute(A, 4)); g.setAttribute('col4', new InstancedBufferAttribute(B, 4)); const mesh = new InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.name = 'halos'; return mesh;
}
// --- Water: o.tone, o.wave (metres), o.plane 'sea' for the big one (WORLD) or a small basin
export function waterMaterial(paint, o = {}) {
  const own = { uWave: { value: o.wave ?? 0.02 }, uDeep: { value: new Color(...(o.tone || [0.010, 0.045, 0.075])) }, uWakes: { value: [0, 1, 2, 3].map(() => new Vector4(0, 0, 0, 0)) }, uKeels: { value: [new Vector4(), new Vector4()] } };
  const m = new ShaderMaterial({ transparent: !!o.alpha, side: o.side ?? FrontSide, uniforms: { ...uni(paint), ...own }, vertexShader: `uniform float uTime, uWave; varying vec3 vWP; void main(){ vec4 q = vec4(position, 1.);
#ifdef USE_INSTANCING
q = instanceMatrix * q;
#endif
q = modelMatrix * q; float f = 1.-smoothstep(60.,420.,length(q.xyz-cameraPosition)); q.y += uWave * f * (sin(q.x * .11 + uTime * .8) + sin(q.z * .17 - uTime * 1.05 + q.x * .05) * .8 + sin(q.x * .31 - q.z * .23 + uTime * 1.7) * .35); vWP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: `varying vec3 vWP; uniform vec4 uWakes[4]; uniform vec4 uKeels[2]; uniform vec3 uDeep; uniform float uWave; ${HAZE} ${LIGHT} ${o.head || ''}
// A coarse signed distance to the island and piers, in harbour coordinates.
float shore(vec2 q){
  float x = abs(q.x);
  float edge = max(x-95.,max(q.y,-205.-q.y));
  if (q.y>0.) {
    edge = min(edge,max(x-6.92,abs(q.y-27.5)-15.5));
    edge = min(edge,max(x-6.,abs(q.y-57.5)-14.5));
  } else {
    edge = min(edge,max(abs(q.x+80.)-11.95,abs(q.y+220.)-15.));
    edge = min(edge,max(abs(q.x-79.)-12.95,abs(q.y+220.)-15.));
  }
  return max(0.,edge);
}
void main(){
  float d = max(.001,length(cameraPosition-vWP)), t = uTime;
  vec3 V = (cameraPosition-vWP)/d;
  vec2 q = vWP.xz;
  float nearSea = 1.-smoothstep(20.,135.,d);
  // Two crossing wave trains break the warm reflected lights into short,
  // horizontal flecks. Higher frequencies settle with distance.
  vec4 swell = texture2D(uGrain,q*vec2(.017,.026)+t*vec2(.005,.007));
  vec4 chop = texture2D(uGrain,q*vec2(.054,.131)-t*vec2(.012,.023));
  vec4 ripple = texture2D(uGrain,q*vec2(.124,.38)+t*vec2(.021,-.029));
  vec2 w = (swell.gb-.5)*vec2(.21,.29)
         + (chop.gb-.5)*vec2(.11,.25)*nearSea
         + (ripple.gb-.5)*vec2(.049,.13)*nearSea*nearSea;
  w *= .80+.38*uRain;
  float foam = 0., shoal = 0.;
  if (d<155.) {
    float bank = shore(q), tide = smoothstep(-10.,-3.,uSea);
    float roll = sin(3.35*bank - 2.*t + 9.*swell.r);
    float lip = bank + .66*(chop.a-.5) + .18*roll;
    shoal = (1.-smoothstep(.5,11.5,bank+.9*(swell.a-.5)))*tide;
    float wash = (1.-smoothstep(.12,1.24,lip)) + .31*(1.-smoothstep(.05,.48,abs(lip-1.27)));
    float lace = smoothstep(.33,.71,ripple.r + .69*(chop.r-.5));
    foam = wash * (.25+.86*lace) * tide;
    // Return currents break in short, intermittent curls in the shallow teal.
    float breaker = smoothstep(.74,.97,roll) * smoothstep(.48,.73,chop.a);
    foam += shoal*breaker*lace*.32;
    w += .12*shoal*roll*(chop.gb-.5);
    // Displaced water at Kiln's feet and the island. Skip distant wakes.
    for(int i=0;i<2;i++) {
      vec4 ring = uWakes[i];
      vec2 h = q-ring.xy;
      if(ring.w>.01 && dot(h,h)<16.*ring.z*ring.z){
        float l = length(h), rel = l/ring.z;
        float a = ring.w*(1.-smoothstep(.63,3.9,rel));
        float crest = sin(8.1*rel-4.2*t+2.*chop.r);
        w += h/max(l,.01)*crest*a*.25;
        foam += a*(1.-smoothstep(.90,1.9,rel))*lace*(.8+.48*crest);
      }
    }
    // The nearest two hulls open feathered V wakes in their actual direction
    // of travel. A moored or reversing boat loses the stern trail first.
    for(int i=0;i<2;i++){
      vec4 boat = uWakes[i+2];
      vec2 h = q-boat.xy;
      if(boat.w>.01 && dot(h,h)<625.){
        vec4 keel = uKeels[i];
        vec2 side = vec2(-keel.y,keel.x);
        float trail = -dot(keel.xy,h), across = dot(side,h);
        float len = max(0.,trail+boat.z);
        float delta = abs(across)-min(keel.w,len*.62)-len*.27;
        float a = boat.w*keel.z*smoothstep(0.,1.6,len)*(1.-smoothstep(6.,23.,len));
        float line = 1.-smoothstep(.0,.72+.046*len,abs(delta+(chop.a-.5)*.6));
        float wake = a*line;
        w += side*(.16*sign(across)*wake);
        foam += wake*(.31+.94*lace);
      }
    }
    foam *= 1.-smoothstep(65.,155.,d);
  }
  vec3 N = normalize(vec3(-w.x,1.,-w.y));
  float nv = clamp(dot(N,V),.025,1.), F = .043+.957*pow(1.-nv,4.);
  vec3 m = mirrored(vWP,normalize(vec3(-w.x*.62,1.,-w.y*.63)),V,.23+.18*(1.-nearSea));
  vec3 glow = glowOf(vWP + vec3(0.,2.,3.));
  vec3 depth = mix(uDeep*vec3(.85,1.14,1.36),vec3(.013,.237,.249),shoal*.81);
  depth *= .76+.49*swell.a;
  vec3 c = depth*(1.+2.5*bursts(vWP,N)) + glow*vec3(.13,.086,.074)
         + m*F*1.06;
  float glint = pow(max(0.,dot(N,normalize(V+SUNDIR))),124.);
  c += keyAt(vWP)*glint*.51;
  vec3 whitecap = vec3(.26,.42,.54)+glow*.27+vec3(.17,.22,.36)*uBolt.w;
  c = mix(c,whitecap,min(1.,foam)*.81);
  ${o.body || ''} gl_FragColor = vec4(haze(c, vWP, d * .55), ${o.alpha ? '.86' : '1.'}); }` }); m.own = own; return m;
}

// --- The still shadow map of the whole city from the last light of the sky. Drawn again only when something says so.
export function stillShade(paint, touch, box) {
  const W = touch ? 1024 : 2048, rt = new WebGLRenderTarget(W, W, { depthBuffer: true }), t = new DepthTexture(W, W, UnsignedIntType); t.compareFunction = 515; t.minFilter = t.magFilter = LinearFilter; rt.depthTexture = t;
  const cam = new Camera(), scene = new Scene(), at = new Vector3(0, (box.y0 + box.y1) / 2, (box.z0 + box.z1) / 2), v = new Vector3(), V = new Matrix4(); cam.matrixAutoUpdate = false; V.lookAt(at.clone().addScaledVector(SUN, 400), at, new Vector3(0, 0, -1)).setPosition(at.clone().addScaledVector(SUN, 400)); cam.matrix.copy(V); cam.matrixWorld.copy(V); cam.matrixWorldInverse.copy(V).invert(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const x of [-box.x, box.x]) for (const y of [box.y0, box.y1]) for (const z of [box.z0, box.z1]) { v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); x0 = min(x0, v.x); x1 = max(x1, v.x); y0 = min(y0, v.y); y1 = max(y1, v.y); z0 = min(z0, -v.z); z1 = max(z1, -v.z); }
  cam.projectionMatrix.makeOrthographic(x0, x1, y1, y0, z0 - 5, z1 + 5); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); paint.u.uShadeM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); scene.matrixWorldAutoUpdate = false;
  const flat = new ShaderMaterial({ side: DoubleSide, vertexShader: 'void main(){ mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' }); flat.colorWrite = false; const pairs = []; let dirty = true;
  return { camera: cam, get size() { return pairs.length; }, add(m, when) { const c = m.isInstancedMesh ? new InstancedMesh(m.geometry, flat, m.count) : new Mesh(m.geometry, flat); if (m.isInstancedMesh) c.instanceMatrix = m.instanceMatrix; c.frustumCulled = false; c.matrixAutoUpdate = false; pairs.push([m, c, when]); scene.add(c); dirty = true; }, touch() { dirty = true; },
    draw(renderer) { if (!dirty || !pairs.length) return; dirty = false; for (const [m, c, when] of pairs) { c.visible = when ? !!when() : true; if (m.isInstancedMesh) c.count = m.count; m.updateWorldMatrix(true, false); c.matrixWorld.copy(m.matrixWorld); } const was = renderer.getRenderTarget(), auto = renderer.autoClear, up = renderer.shadowMap.needsUpdate, au = renderer.shadowMap.autoUpdate; renderer.shadowMap.needsUpdate = false; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = up; renderer.shadowMap.autoUpdate = au; paint.u.uShade.value = t; paint.u.uShadeOn.value = 1; }, dispose() { rt.dispose(); t.dispose(); flat.dispose(); } };
}
// --- The light map: every paint.light() laid on the plan of the city, houses throw shade (steps through the plan of the blocks). Baked again when something was added.
export function lightMap(paint, touch, blocks = []) {
  const W = touch ? 256 : 512, rt = new WebGLRenderTarget(W * 2, W, { type: HalfFloatType, depthBuffer: false }), A = paint.u.uCityA.value, x0 = A.x, s0 = A.y, wide = 1 / A.z, long = 1 / A.w, N = 256, d = new Uint8Array(N * N * 4), scene = new Scene(), cam = new Camera(); for (const b of blocks) { const c = cos(b.yaw || 0), i0 = floor((b.x - b.w / 2 - x0) / wide * N), i1 = floor((b.x + b.w / 2 - x0) / wide * N), j0 = floor((b.s - b.d / 2 - s0) / long * N), j1 = floor((b.s + b.d / 2 - s0) / long * N); for (let j = max(0, j0); j <= min(N - 1, j1); j++) for (let i = max(0, i0); i <= min(N - 1, i1); i++) d[(j * N + i) * 4] = max(d[(j * N + i) * 4], min(255, (b.h || 10) * 4)); }
  const plan = new DataTexture(d, N, N, RGBAFormat); plan.minFilter = plan.magFilter = LinearFilter; plan.needsUpdate = true; let mesh = null; const mat = new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, uniforms: { uPlan: { value: plan }, uA: { value: new Vector4(x0, s0, 1 / wide, 1 / long) } }, vertexShader: `attribute vec4 at4, col4; attribute vec2 mode2; uniform vec4 uA; varying vec2 vS; varying vec4 vA, vC; varying float vL, vD; void main(){ vA = at4; vC = col4; vL = mode2.y; vD = mode2.x; vS = at4.xy + position.xy * 2. * at4.w * 2.2; vec2 u = (vS - uA.xy) * uA.zw; u.y = clamp(u.y, -1., 2.); gl_Position = vec4((u.x * .5 + vL * .5) * 2. - 1., u.y * 2. - 1., 0., 1.); }`,
    fragmentShader: `varying vec2 vS; varying vec4 vA, vC; varying float vL, vD; uniform sampler2D uPlan; uniform vec4 uA; void main(){ vec2 q = (vS - uA.xy) * uA.zw; if (q.x < 0. || q.x > 1.) discard; float y = vL < .5 ? 2.5 : 21., dy = vA.z - y, r = vA.w; vec2 d = vS - vA.xy; float l = (dot(d, d) + dy * dy * (vL < .5 ? .30 : .55)) / (r * r), edge = 1. - smoothstep(2.6, 4.8, dot(d, d) / (r * r)); float k = edge / (.10 + l * 1.6) * .25, open = 1.; for (int i = 1; i < 12; i++) { float f = float(i) / 12.; vec2 m = mix(vS, vA.xy, f); float h = texture2D(uPlan, (m - uA.xy) * uA.zw).r * 63.75; open *= 1. - .55 * smoothstep(0., 3., h - mix(y, max(vA.z, y), f)) * smoothstep(0., .12, f) * smoothstep(1., .9, f); } k *= open; gl_FragColor = vD > .5 ? vec4(0., 0., 0., k * vC.w) : vec4(vC.rgb * k * vC.w, 0.); }` }); mat.blendSrcAlpha = null;
  mat.premultipliedAlpha = false; mat.blending = 5; mat.blendEquation = 100; mat.blendSrc = 201; mat.blendDst = 201;
  return { bake(renderer) { if (!paint.stale) return; paint.stale = false; if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.dispose(); } const L = paint.lights, n = L.length * 2, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 2); L.forEach((q, i) => { for (let e = 0; e < 2; e++) { const j = i * 2 + e; a.set([q[0], q[2], q[1], q[6]], j * 4); b.set([q[3], q[4], q[5], q[7]], j * 4); c.set([q[8] ? 1 : 0, e], j * 2); } }); if (!n) return; const g = new PlaneGeometry(1, 1).toNonIndexed(); g.setAttribute('at4', new InstancedBufferAttribute(a, 4)); g.setAttribute('col4', new InstancedBufferAttribute(b, 4)); g.setAttribute('mode2', new InstancedBufferAttribute(c, 2)); mesh = new InstancedMesh(g, mat, n); mesh.frustumCulled = false; scene.add(mesh);
    const was = renderer.getRenderTarget(), auto = renderer.autoClear, col = renderer.getClearColor(new Color()), al = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.setScissorTest(false); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.autoClear = auto; paint.u.uCity.value = rt.texture; }, dispose() { rt.dispose(); plan.dispose(); mat.dispose(); mesh?.geometry.dispose(); } };
}

// --- Geometry helpers
export function tint(g, t, shade = 1) { const n = g.attributes.position.count, put = (name, v) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(v, i * 3); g.setAttribute(name, new BufferAttribute(a, 3)); }; put('color', t.tone.map(x => x * shade)); put('finish', [t.metal ?? 0, t.rough ?? 0.5, t.kind ?? 0]); return g; }
export const soft = g => g.index ? g.toNonIndexed() : g;
export function join(list) { list = list.map(soft); const g = new BufferGeometry(), first = list[0].attributes; for (const k in first) { if (!list.every(q => q.attributes[k])) continue; const z = first[k].itemSize, a = new Float32Array(list.reduce((s, q) => s + q.attributes[k].count * z, 0)); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new BufferAttribute(a, z)); } g.computeBoundingSphere(); return g; }
