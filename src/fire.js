// Fire and molten metal. Flames climb through their own turbulence and cool from a white root to soot red;
// molten metal carries cooling plates with white-hot seams between them.
const N = `float rh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p + 19.19); return fract(p.x * p.y * 43.7); }
float rn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return rn(p) * 0.53 + rn(p * 2.13 + 3.7) * 0.3 + rn(p * 4.41 + 9.1) * 0.17; }
// Colour of iron by heat, 0 dull to 1 white.
vec3 glow(float t){ t = clamp(t, 0.0, 1.0);
  vec3 c = mix(vec3(0.012, 0.004, 0.004), vec3(0.42, 0.022, 0.003), smoothstep(0.0, 0.26, t));
  c = mix(c, vec3(1.55, 0.21, 0.012), smoothstep(0.2, 0.5, t));
  c = mix(c, vec3(2.35, 0.86, 0.09), smoothstep(0.46, 0.76, t));
  return mix(c, vec3(2.9, 2.15, 1.02), smoothstep(0.74, 1.0, t)); }`;

export const FLAME_FRAG = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform float uTime, uK, uSeed, uGain, uJet; uniform vec2 uSize; uniform sampler2D uFilm;
vec3 cell(vec2 q, float i){ float w = uJet > 0.5 ? 64.0 : 128.0; q = clamp(q, vec2(0.75 / w, 0.004), vec2(1.0 - 0.75 / w, 0.996));
  vec3 c = texture2D(uFilm, (vec2(mod(i, 8.0), 7.0 - floor(i / 8.0)) + q) / 8.0).rgb; return pow(c, vec3(2.2)) * 6.0; }
vec3 film(vec2 q, float t){ t = mod(t, 64.0); float i = floor(t); return mix(cell(q, i), cell(q, mod(i + 1.0, 64.0)), t - i); }
void main(){
  float y = vUv.y, layer = floor(vWP.z * 9.0 + 0.5) * 0.37 + uSeed * 5.3; vec3 c;
  float t = uTime * 30.0 + layer * 23.0;
  if (uJet > 0.5) c = film(vec2(vUv.x, y), t);
  else {
    float tall = uSize.y / 5.4, x = (vUv.x * uSize.x) / (4.0 * tall) + layer;
    c = film(vec2(fract(x), y * 0.9), t);
    float e = min(vUv.x, 1.0 - vUv.x) * uSize.x, l = dot(c, vec3(0.3, 0.5, 0.2));
    c *= smoothstep(0.0, 0.34 + 0.4 * y, e + min(0.3, l * 0.12)) * smoothstep(1.0, 0.84, y);
  }
  // Fuel is still mixing at the burner: the root runs blue and half clear.
  float root = smoothstep(0.055, 0.0, y); c = mix(c, vec3(0.07, 0.2, 0.75) * (0.4 + 0.16 * c.g), root * 0.75);
  // Expose for the flame, the way a camera would: hold the core back so its folds read, and lift the thin red tips.
  float raw = max(c.r, max(c.g, c.b)); c *= 0.60 * pow(raw + 0.015, -0.36) * vec3(1.06, 0.80, 0.50);
  float m = max(c.r, c.g), a = 1.0 - exp(-m * 1.5); if (a * uK < 0.004) discard;
  gl_FragColor = vec4(c * uK * uGain, a * uK * 0.82); }`;

export const MOLTEN_FRAG = `precision highp float; varying vec3 vWP; varying vec2 vUv; uniform float uTime, uFogK, uGain, uScale, uUv, uCrust; uniform vec2 uFlow; uniform vec3 uFog;
${N}
vec2 h2(vec2 p){ return vec2(rh(p), rh(p + 37.7)); }
void main(){
  float d = distance(cameraPosition, vWP); vec3 col;
  if (uUv > 0.5) {
    // A falling pour: a bright rope of metal that necks, twists and drags a duller skin at its sides.
    float x = vUv.x * 2.0 - 1.0, s = sqrt(1.02 - clamp(vUv.y, 0.0, 1.0)) * 5.5 - uTime * 2.3;
    float wob = (rn(vec2(s * 0.7, 3.0)) - 0.5) * 0.3, r = abs(x + wob * 0.5);
    float n = fb(vec2(x * 3.2 + wob * 3.0, s * 1.6)), k = fb(vec2(x * 11.0 + n * 2.0, s * 3.4));
    float heat = 0.99 - r * r * 0.42 + (n - 0.5) * 0.42 - smoothstep(0.52, 0.7, k) * 0.24 * (0.4 + r);
    col = glow(heat) * uGain;
  } else {
    vec2 p = vWP.xz * uScale + uFlow * uTime;
    vec2 w = vec2(fb(p * 0.8 + uTime * 0.035), fb(p * 0.8 + 5.0 - uTime * 0.03)) - 0.5;
    vec2 q = p * 2.1 + w * 1.9, c = floor(q); float f1 = 9.0, f2 = 9.0; vec2 id = c;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = c + vec2(i, j), o = h2(g); o = 0.5 + 0.38 * sin(uTime * 0.21 + o * 6.283); float e = length(g + o - q); if (e < f1) { f2 = f1; f1 = e; id = g; } else if (e < f2) f2 = e; }
    float seam = f2 - f1, rough = fb(q * 4.2 + w * 3.0), age = rh(id + 3.0);
    seam += (rough - 0.5) * 0.24;
    float open = smoothstep(0.34, 0.62, fb(p * 0.55 + w * 1.4 + 11.0) + 0.05);          // bright leads where the crust has torn apart
    float skin = smoothstep(0.05, 0.27, seam) * (1.0 - open * 0.94) * uCrust * mix(0.8, 1.0, age);
    float heat = mix(0.9 - 0.34 * smoothstep(0.25, 0.75, rough) - 0.12 * (1.0 - open), 0.05 + 0.13 * (1.0 - age) + 0.34 * smoothstep(0.42, 0.06, seam), skin);
    heat += 0.05 * sin(uTime * 1.3 + rough * 9.0 + age * 6.0);
    col = glow(heat);
    // Plates have thickness: light the rounded shoulders and the wrinkled top.
    float h = skin * (0.5 + 0.7 * rough) * smoothstep(0.0, 0.5, seam); vec2 sl = vec2(dFdx(h), dFdy(h)) / max(vec2(1e-4), vec2(length(dFdx(vWP.xz)), length(dFdy(vWP.xz)))) ;
    float near = smoothstep(70.0, 16.0, d), lit = clamp(0.5 + dot(sl, vec2(0.55, -0.8)) * 0.5, 0.0, 1.6);
    col += skin * near * (vec3(0.11, 0.07, 0.065) * lit * (0.4 + rough) + vec3(0.6, 0.15, 0.02) * smoothstep(0.75, 1.5, lit) * 0.3);
    col *= uGain * 1.05;
  }
  col = mix(col, uFog, 1.0 - exp(-d * d * uFogK));
  gl_FragColor = vec4(col, 1.0); }`;

// Flames filmed from a fluid simulation of burning gas (firesim/f.c): 64 frames, one wall that tiles sideways and one jet.
let films = null;
export function fireFilms(Texture, wall, jet) {
  if (films) return films;
  const load = (src) => { const t = new Texture(), im = new Image(); t.generateMipmaps = false; t.minFilter = t.magFilter = 1006; im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = src; return t; };
  return films = { wall: load(wall), jet: load(jet) };
}
