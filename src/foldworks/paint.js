// Folded foil: one lit surface for copper, lacquer, jade and folded stone, and the flat-faced geometry it is made for.
import { Vector4, ShaderMaterial, MeshStandardMaterial, Texture, Vector2, Vector3, Color, BufferGeometry, BufferAttribute, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, DoubleSide, FrontSide, LinearMipmapLinearFilter } from '../lib.js';
import { ART } from './art.js';
import { printshop, SHEET_HEIGHT } from './prints.js';

export const TONES = {
  red: { tone: [0.50, 0.006, 0.020], back: [1.0, 0.40, 0.09], metal: 0.30, rough: 0.30, gild: 0.45 },
  ivory: { tone: [0.70, 0.50, 0.29], back: [0.82, 0.42, 0.16], metal: 0.0, rough: 0.62, gild: 0.22 },
  jade: { tone: [0.008, 0.15, 0.085], back: [0.85, 0.50, 0.12], metal: 0.24, rough: 0.36, gild: 0.6 },
  copper: { tone: [0.62, 0.105, 0.040], back: [0.42, 0.03, 0.03], metal: 0.72, rough: 0.27, gild: 0.35 },
  gold: { tone: [1.0, 0.42, 0.06], back: [0.70, 0.30, 0.05], metal: 0.80, rough: 0.24, gild: 0.3 },
  bark: { tone: [0.27, 0.090, 0.050], back: [0.2, 0.08, 0.05], metal: 0.1, rough: 0.66, gild: 0.15 },
  grass: { tone: [0.09, 0.27, 0.05], back: [0.42, 0.50, 0.10], metal: 0.02, rough: 0.5, gild: 0.2 },
  rock: { tone: [0.60, 0.36, 0.205], back: [0.4, 0.2, 0.14], metal: 0.12, rough: 0.66, gild: 0.3 },
  slate: { tone: [0.38, 0.19, 0.145], back: [0.3, 0.15, 0.12], metal: 0.12, rough: 0.6, gild: 0.3 }
};
export const SUN = new Vector3(-0.46, 0.74, 0.50).normalize();
// Aerial perspective, shared by every shader in the level. d is the distance to the eye.
export const SEE = `uniform vec4 uSee; uniform vec2 uSeeY; // where Kiln is; his feet and head
void seen(vec3 p){} // nothing solid is ever see-through: the camera keeps clear of big things (src/freecam.js) and small ones duck()
// Small plants and props bow down out of the line between the camera and Kiln. Vertex stage: scale the thing about its root by duck(root).
float duck(vec3 root){ if (uSee.w < .01) return 1.; vec3 k = uSee.xyz - cameraPosition, a = root - cameraPosition; float L = length(k); k /= L; float d = clamp(dot(a, k), 0., L), off = length(a - k * d); float line = 1. - smoothstep(1.1, 2.3, off + max(0., d - L + 1.9) * 2.5), close = 1. - smoothstep(2.2, 3.8, length(a)); return 1. - max(line, close) * uSee.w; }
`;
export const HAZE = `uniform float uTime, uHush, uDawn, uSea;
vec3 haze(vec3 c, vec3 p, float d){ vec3 v = (p - cameraPosition) / max(d, .01); float f = 1. - exp(-pow(max(0., d - 26.) * .0101, 1.39)), low = smoothstep(uSea + 27., uSea + 7., p.y) * smoothstep(3., 22., d);
  float s = max(0., dot(v, vec3(-.36, .10, -.92))); vec3 g = mix(vec3(.17, .10, .36), vec3(.05, .11, .44), smoothstep(-.14, .16, v.y)); g += vec3(.40, .14, .04) * s * s * s * smoothstep(.35, -.05, abs(v.y)); vec3 m = mix(vec3(.16, .085, .30), vec3(.62, .24, .18), .25 + .75 * s);
  c = mix(c, g, clamp(f, 0., .82)); c = mix(c, m, low * .93); return mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.10, .13, .30) + c * vec3(.10, .15, .24), uHush * .86); }
`;
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function loadPaint(renderer, env) {
  const pics = {}; await Promise.all(Object.entries(ART).map(async ([k, v]) => { pics[k] = await image(v); }));
  const tex = (im, o = {}) => { const t = new Texture(im); t.anisotropy = 4; t.colorSpace = SRGBColorSpace; Object.assign(t, o); t.needsUpdate = true; return t; };
  const hammer = tex(pics.hammer, { colorSpace: '', wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, anisotropy: 8 });
  const {ink,fibre}=printshop(renderer?.capabilities?.maxTextureSize < SHEET_HEIGHT);
  const u = { uLightShift: {value:new Vector3()}, uInk: {value:ink}, uFibre: {value:fibre}, uTime: { value: 0 }, uHush: { value: 0 }, uDawn: { value: 0 }, uSea: { value: -48 }, uHammer: { value: hammer }, uEnv: { value: env }, uHero: { value: new Vector3(0, -99, 0) }, uHeroK: { value: 0 }, uHeroC: { value: new Color(0.25, 1.5, 0.95) }, uSee: { value: new Vector4(0, 0, 0, 0) }, uSeeY: { value: new Vector2(0, 1) } };
  return { u, env, renderer, sky: tex(pics.sky), cloud: tex(pics.cloud), sea: tex(pics.sea, { colorSpace: '', wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter }), hammer };
}

// o: tone, back, metal, rough, gild, side, glow, vertexColors (then color, back and finish come from tint()), relief, scale, edge:false for geometry without creases
export function foilMaterial(paint, o = {}) {
  const own = { uBack: { value: new Color(...(o.back || o.tone || [0.6, 0.3, 0.1])) }, uFin: { value: new Vector3(o.metal ?? 0.3, o.rough ?? 0.4, o.gild ?? 0.5) }, uGlow: { value: o.glow || 0 }, uGlowC: { value: new Color(...(o.glowColor || o.tone || [1, 1, 1])) }, uFlash: { value: 0 }, uRelief: { value: new Vector2(o.relief ?? 1, o.scale ?? 0.78) } };
  const m = new MeshStandardMaterial({ color: new Color(...(o.vertexColors ? [1, 1, 1] : o.tone || [1, 1, 1])), metalness: 1, roughness: 1, side: o.side ?? DoubleSide, envMap: paint.env, envMapIntensity: 0.70, vertexColors: !!o.vertexColors });
  m.shadowSide = DoubleSide; m.own = own; const tint = !!o.vertexColors, creased = o.edge !== false, sway = !!o.sway; m.customProgramCacheKey = () => 'foil' + tint + creased + sway + !!o.arch;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, own, { uTime: paint.u.uTime, uHush: paint.u.uHush, uDawn: paint.u.uDawn, uSea: paint.u.uSea, uEnvC: paint.u.uEnv, uHammer: paint.u.uHammer, uInk:paint.u.uInk, uLightShift:paint.u.uLightShift, uFibre:paint.u.uFibre, uHero: paint.u.uHero, uHeroK: paint.u.uHeroK, uHeroC: paint.u.uHeroC, uSee: paint.u.uSee, uSeeY: paint.u.uSeeY });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
${creased ? 'attribute vec3 edge;' : ''} ${tint ? 'attribute vec3 finish, under;' : ''} varying vec3 vEdge, vLP, vWP, vLN, vFin, vUnder; varying float vHue; ${sway ? SEE + 'uniform float uTime;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
vEdge = ${creased ? 'edge' : 'vec3(1.)'}; vLN = normal; vLP = position; vFin = ${tint ? 'finish' : 'vec3(0.)'}; vUnder = ${tint ? 'under' : 'vec3(0.)'};
vec4 wq = vec4(transformed, 1.); vHue = 0.;
#ifdef USE_INSTANCING
vLP *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vHue = fract(sin(dot(instanceMatrix[3].xz, vec2(12.99, 78.2))) * 437.5) - .5;
${sway ? `{ vec3 rt = instanceMatrix[3].xyz; float k = duck(rt), b = position.y * position.y, g = sin(uTime * 1.7 + rt.x * .35 + rt.z * .22) + .5 * sin(uTime * 3.9 + rt.x * 1.3 + position.x * 2.); transformed *= k; transformed.xz += b * vec2(.16, .09) * (g + .7) * k; wq = vec4(transformed, 1.); }` : ''}
wq = instanceMatrix * wq;
#endif
vWP = (modelMatrix * wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vEdge, vLP, vWP, vLN, vFin, vUnder; varying float vHue; uniform samplerCube uEnvC; vec3 flatN; uniform sampler2D uHammer, uInk, uFibre; uniform vec3 uLightShift; uniform vec3 uBack, uFin, uGlowC, uHero, uHeroC; uniform vec2 uRelief; uniform float uGlow, uFlash, uHeroK; ${SEE} ${HAZE} vec4 hm; vec2 hq; float wear, crease; vec3 fin;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${o.arch ? `
  // Only the overhead roll can cross the close chase camera. Feather the
  // cutaway with screen-stable dithering while retaining opaque depth.
  if(vLP.y>2.35 && uSee.w>.01){
    vec3 eye=vWP-cameraPosition, axis=uSee.xyz-cameraPosition;
    float t=clamp(dot(eye,axis)/max(dot(axis,axis),.001),0.,1.);
    float side=length(eye-axis*t), edge=mix(3.2,1.15,t);
    float keep=min(smoothstep(3.25,4.82,length(eye)),smoothstep(edge,edge+.71,side));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(keep<=grain) discard;
  }` : ''}
seen(vWP); { vec3 a = abs(vLN); hq = (a.y > a.x && a.y > a.z ? vLP.xz : a.x > a.z ? vLP.zy : vLP.xy) * uRelief.y; hm = texture2D(uHammer, hq); vec4 wide = texture2D(uHammer, hq * .23 + .37); fin = ${tint ? 'vFin' : 'uFin'}; if (!gl_FrontFacing) { diffuseColor.rgb = ${tint ? 'vUnder' : 'uBack'}; fin.x = max(fin.x, .7); fin.y = min(fin.y, .4); }
  // Raised ink and foil. The reverse-colour attribute is the stamp UV on
  // sheets and lanterns, keeping them in the existing world batch.
  if(fin.z>2.1&&fin.z<2.4){
    float paintLight=.93+.07*sin(uTime*2.6+vWP.y*1.1+vWP.x*.87);
    fin.x=.01;fin.y=.59;fin.z=.25;
    diffuseColor.rgb*=vec3(1.06,.91,.73)*paintLight;
  }
  if(fin.z>1.84&&fin.z<1.89){
    float y=vUnder.y+.042*(wide.b-.5);
    float pages=smoothstep(.135,.205,y)*(1.-smoothstep(.77,.85,y));
    float bands=abs(fract(y*5.3)-.5);
    float score=(1.-smoothstep(.03,.16,bands))*(1.-smoothstep(.042,.18,fwidth(y)));
    float band=smoothstep(.83,.88,max(vUnder.x,vUnder.z)*min(vUnder.x,vUnder.z));
    vec3 paper=vec3(.76,.48,.224)*(.91+.16*hm.b-.46*score);
    diffuseColor.rgb=mix(diffuseColor.rgb*.68,paper,pages*(1.-band));
    fin=vec3(.086,.51,.35);
    hm.rg=mix(vec2(.5),hm.rg,.37);
  }
  ${o.arch ? 'diffuseColor.rgb*=.87; fin.y=max(.42,fin.y);' : ''}
  bool printed = fin.z > 2.5;
  if (printed) {
    vec3 ink=texture2D(uInk,vUnder.xy).rgb;
    float foil=smoothstep(.42,.55,ink.r-ink.b)*smoothstep(.83,.96,ink.r)*smoothstep(.48,.63,ink.g);
    float gain=vUnder.z;
    diffuseColor.rgb=ink*ink*gain*vec3(.86,.93,1.04);
    fin.x=mix(.036,.60,foil); fin.y=mix(.57,.31,foil); fin.z=.33;
    vec3 grain=texture2D(uFibre,hq*.57).rgb;
    float fleck=smoothstep(.14,.40,grain.r-grain.b);
    diffuseColor.rgb*=.73+grain.g*.54;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.57,.22),fleck*.46);
    hm.rg=mix(vec2(.5),hm.rg,.32)+vec2(grain.r-.5,grain.g-.5)*.48;
  }
  float px = length(fwidth(vWP)) * .62; vec3 e3 = vEdge / max(fwidth(vEdge), 1e-5) * px; float ed = min(e3.x, min(e3.y, e3.z)), wd = .016 + px * .6;
  wear = fin.z * smoothstep(110., 45., length(vViewPosition)) * smoothstep(wd * 1.5, wd * .35, ed + (hm.b - .5) * .035) * min(1., .04 / max(px, .001)); crease = smoothstep(.42, .0, ed);
  float mot = (hm.b - .5) * .47 + (wide.b - .5) * .88; diffuseColor.rgb *= 1. + mot * (gl_FrontFacing ? mix(.24, .66, fin.x) : .3); diffuseColor.rgb *= 1. + .12 * crease; ${sway ? 'diffuseColor.rgb = (gl_FrontFacing ? vFin.z < 0. ? vFin : vec3(1.) : vec3(.8, .9, .6)) * vColor.rgb * mix(.6, 1.52, smoothstep(.0, .62, vLP.y)); fin.x=.065;fin.y=.72;wear = 0.;' : ''} diffuseColor.rgb *= vec3(1. + .30 * vHue, 1. - .5 * vHue, 1. - .3 * vHue) * (1. + .25 * vHue);
  // Stone lies in beds: thin dark seams, warm and pale bands, a little copper caught between
  if (abs(fin.x - .12) < .004) { float yb = vWP.y * .85 + (wide.b - .5) * 1.5 + hm.b * .22, b = fract(yb), k = floor(yb), h = fract(sin(k * 91.7) * 43.7); diffuseColor.rgb *= mix(vec3(.72, .62, .64), vec3(1.30, 1.22, 1.10), h); diffuseColor.rgb *= 1. - .55 * smoothstep(.10, .0, b) * smoothstep(60., 25., length(vViewPosition)); if (h > .90) { fin.x = .55; fin.y = .36; diffuseColor.rgb = vec3(.62, .16, .06) * (.8 + .5 * hm.b); } }
  // Paper: long pale fibres and a soft tooth
  if (fin.x < .015) {
    vec3 fibre=texture2D(uFibre,hq*.72+wide.rg*.047).rgb;
    float strand=texture2D(uHammer,hq*vec2(2.4,.23)+.2).b;
    float fleck=smoothstep(.14,.39,fibre.r-fibre.b);
    diffuseColor.rgb*=.77+.31*fibre.r+.15*strand;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.59,.23),fleck*.55);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.98,.89),smoothstep(.2,.63,wide.b));
    hm.rg+=vec2(fibre.r-.5,fibre.g-.5)*.41;
  }
  // Broken gold leaf catches light patch by patch; paper peeks through
  // from below at the edge of a hammered foil sheet.
  if (fin.x>.73 && diffuseColor.r>diffuseColor.b*1.65) {
    vec3 leaf=texture2D(uFibre,hq*.49+wide.rg*.014).rgb;
    float seam=smoothstep(.39,.73,wide.b)*smoothstep(.34,.71,hm.b);
    diffuseColor.rgb*=mix(vec3(1.04,.88,.72),vec3(1.17,1.31,1.26),seam);
    diffuseColor.rgb+=vec3(.11,.061,.012)*smoothstep(.49,.71,leaf.r);
    fin.y=clamp(fin.y+.10*(leaf.g-.5),.22,.62);
  }
  // Jade: pale verdigris blooming in the hollows
  if (fin.x > .2 && fin.x < .29) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .40, .27), smoothstep(.50, .85, wide.b * .7 + hm.b * .4) * .75);
  // Age: verdigris in jade, scuffed copper showing through lacquer
  float scuff = smoothstep(.66, .92, hm.b * .62 + wide.b * .48) * fin.z * (fin.x > .1 && fin.x < .6 ? .34 : .05); wear = clamp(max(wear, scuff), 0., 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, .52, .15), wear * .85); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(fin.y + (hm.b - .5) * .17, .28, wear * .8), .16, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(fin.x, .92, wear * .85);')
      .replace('#include <normal_fragment_maps>', `{ flatN = normal; vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition); vec2 d1 = dFdx(hq), d2 = dFdy(hq); vec3 q2 = cross(dp2, normal), q1 = cross(normal, dp1), T = q2 * d1.x + q1 * d2.x, B = q2 * d1.y + q1 * d2.y; float iv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); float k = uRelief.x * mix(.135, .23, smoothstep(.2, .7, fin.x)) * (fin.x > .2 && fin.x < .4 ? .55 : 1.) * smoothstep(70., 12., length(vViewPosition)); normal = normalize(normal - (T * (hm.r - .5) + B * (hm.g - .5)) * iv * k); }`)
      .replace('#include <emissivemap_fragment>', `if(vFin.z>2.1&&vFin.z<2.4) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.54,1.21,1.04);
       totalEmissiveRadiance += uGlowC * uGlow * (.55 + .9 * hm.b); { vec3 h = uHero - vWP; totalEmissiveRadiance += diffuseColor.rgb * uHeroC * uHeroK / (.4 + dot(h, h)); }`)
      .replace('#include <opaque_fragment>', `{ vec3 Nw = inverseTransformDirection(normal, viewMatrix), Fw = inverseTransformDirection(flatN, viewMatrix), Vw = normalize(vWP - cameraPosition), SUNW = vec3(-.458, .737, .498); vec3 A = reflectedLight.indirectDiffuse, S = reflectedLight.indirectSpecular; bool lac = fin.x > .19 && fin.x < .41 && gl_FrontFacing; outgoingLight -= lac ? S * .82 : S * (vec3(1.) - mix(vec3(1.), vec3(1.0, .78, .55), smoothstep(.4, .7, fin.x)));
  // Shade is coloured, not grey: open sky from above, warm cloud light from below
  vec3 shade = mix(vec3(1.05, .50, .30), vec3(.52, .56, .90), smoothstep(-.7, .8, Nw.y)); shade = mix(shade, vec3(.92, .66, .60), smoothstep(.45, .8, fin.x) * .8); outgoingLight += A * (shade * .74 - 1.); outgoingLight += diffuseColor.rgb * (1. - .35 * fin.x) * vec3(1.10, .46, .20) * .50 * smoothstep(.25, -1., Fw.y);
  // Light coming through: paper and leaf glow where the sun is behind them
  float thru = max(0., -dot(Fw, SUNW)) * (fin.x < .015 ? .5 : fin.x > .29 && fin.x < .31 ? .0 : fin.x < .05 ? 1.1 : 0.); outgoingLight += diffuseColor.rgb * diffuseColor.rgb * vec3(2.6, 1.7, .9) * thru; if (!gl_FrontFacing && fin.x > .69 && fin.x < .71) outgoingLight += diffuseColor.rgb * vec3(1.0, .62, .34) * (.18 + .8 * max(0., -dot(Fw, SUNW)));
  // The low sun ahead: a streak that runs toward the eye over every dent
  vec3 Rw = reflect(Vw, Nw), q = Rw - normalize(vec3(-.36, .34, -.86)); q.y *= .42; float gl = dot(q, q), face = .3 + .7 * smoothstep(-.3, .6, dot(Nw, SUNW)); outgoingLight += diffuseColor.rgb * vec3(1.5, 1.0, .60) * (exp(-gl * 5.) * .55 + exp(-gl * 38.) * 2.1 + exp(-gl * 260.) * 5.) * smoothstep(.0, .8, fin.x) * (1.15 - fin.y) * face;
  // Lacquer: a clear hard coat over the colour
  if (fin.x > .19 && fin.x < .41 && gl_FrontFacing) { vec3 Cw = normalize(mix(Fw, Nw, .18)), C = reflect(Vw, Cw); float fr = .035 + .34 * pow(1. - max(0., dot(-Vw, Cw)), 4.5); outgoingLight = outgoingLight * (1. - fr * .7) + min(textureLod(uEnvC, C, 1.5).rgb, vec3(2.)) * fr * mix(vec3(1.), diffuseColor.rgb * 3., .45); vec3 c = C - normalize(vec3(-.36, .34, -.86)); outgoingLight += vec3(1.6, 1.25, .9) * (exp(-dot(c, c) * 420.) * 2.2 + exp(-dot(c, c) * 30.) * .16) * face; }
  // The lower mill is bright and clear, the paper gardens go cool at the
  // altar, and the copper rings catch a final low sun before the night stage.
  vec3 airTint=vec3(1.)+uLightShift.x*vec3(-.12,.065,.14)+uLightShift.y*vec3(.06,-.039,.03)+uLightShift.z*vec3(-.16,.008,.19);
  outgoingLight*=airTint;
  float stageDistance=smoothstep(19.,64.,length(vViewPosition));
  outgoingLight=mix(outgoingLight,vec3(.085,.086,.23)+outgoingLight*.28,uLightShift.z*stageDistance*.86);
  outgoingLight = mix(outgoingLight, vec3(3., 2.8, 2.5), uFlash); outgoingLight = haze(outgoingLight, vWP, length(vWP - cameraPosition)); }
#include <opaque_fragment>`).replace('#include <fog_fragment>', '');
  };
  return m;
}
// Painted glass eye. The pupil looks along uLook; uLid 0 open, 1 shut. Sphere centred on the eye, front along +Z.
export function eyeMaterial(paint, iris = [0.03, 0.16, 0.75], white = [0.92, 0.88, 0.80]) {
  const own = { uIris: { value: new Color(...iris) }, uWhite: { value: new Color(...white) }, uLook: { value: new Vector2() }, uLid: { value: 0.22 } };
  const m = new ShaderMaterial({ uniforms: { uTime: paint.u.uTime, uHush: paint.u.uHush, uDawn: paint.u.uDawn, uSea: paint.u.uSea, uEnv: paint.u.uEnv, ...own }, vertexShader: 'varying vec3 vP, vN, vO; void main(){ vO = normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uIris, uWhite; uniform vec2 uLook; uniform float uLid; uniform samplerCube uEnv; varying vec3 vP, vN, vO; ${HAZE}
void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN), o = normalize(vO); vec2 p = o.xy - uLook * .45; float r = length(p), a = atan(p.y, p.x), w = fwidth(r) * 1.2;
  vec3 ir = uIris * (.55 + 1.5 * smoothstep(.05, -.5, p.y)) * (1. + .22 * sin(a * 23.) + .16 * sin(a * 41. + 2.)); ir = mix(ir, uIris * .12, smoothstep(.40, .52, r)); vec3 c = mix(ir, uWhite, smoothstep(.54 - w, .54 + w, r)); c = mix(c, vec3(.004, .004, .012), 1. - smoothstep(.25 - w, .25 + w, r));
  float up = .72 - uLid * 1.4; c *= mix(.35, 1., smoothstep(up + .12, up - .28, o.y)); c = mix(vec3(.05, .012, .012), c, smoothstep(up + .03, up - .03, o.y)); c *= .75 + .45 * max(0., dot(N, normalize(vec3(-.46, .74, .5))));
  c += textureLod(uEnv, reflect(-V, N), .5).rgb * (.05 + .5 * pow(1. - max(0., dot(N, V)), 4.)); vec2 g = o.xy - vec2(-.20, .24); c += vec3(3.) * smoothstep(.13, .08, length(g)) + vec3(.8, .9, 1.2) * smoothstep(.07, .03, length(o.xy - vec2(.2, -.2)));
  gl_FragColor = vec4(haze(c, vP, length(cameraPosition - vP)), 1.); }` }); m.own = own; return m;
}

// --- Folded geometry. points [[x,y,z]…], faces [[i,j,k,…]…] (planar polygons, counter-clockwise from outside)
export function facet(points, faces) {
  const p = [], n = [], e = [], a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (const f of faces) for (let k = 1; k < f.length - 1; k++) {
    const t = [f[0], f[k], f[k + 1]].map(i => points[i]); a.set(...t[0]); b.set(...t[1]).sub(a); c.set(...t[2]).sub(a); b.cross(c); if (b.lengthSq() < 1e-14) continue; b.normalize();
    // A line that only splits a polygon is no crease: its coordinate stays at 1.
    const first = k === 1, last = k === f.length - 2; for (let i = 0; i < 3; i++) { p.push(...t[i]); n.push(b.x, b.y, b.z); e.push(+(i === 0), last ? +(i === 1) : 1, first ? +(i === 2) : 1); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('normal', new Float32BufferAttribute(n, 3)); g.setAttribute('edge', new Float32BufferAttribute(e, 3)); g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g;
}
// Chamfered plate, top at y 0, centred. thick downwards.
export function plate(w, d, thick = 0.4, chamfer = 0.8, under = 1) {
  const a = w / 2, b = d / 2, c = chamfer, r = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], P = [...r.map(q => [q[0], 0, q[1]]), ...r.map(q => [q[0] * under, -thick, q[1] * under])];
  return facet(P, [[7, 6, 5, 4, 3, 2, 1, 0], [8, 9, 10, 11, 12, 13, 14, 15], ...r.map((_, i) => { const j = (i + 1) % 8; return [i, j, j + 8, i + 8]; })]);
}
// Give any ordinary geometry (sphere, tube, lathe) the crease attribute, with no creases.
export function soft(g) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count; g.setAttribute('edge', new BufferAttribute(new Float32Array(n * 3).fill(1), 3)); if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2)); return g; }
// Colour a piece for a vertexColors material: t is a TONES entry or {tone, back, metal, rough, gild}. Returns the geometry.
export function tint(g, t, shade = 1) { const n = g.attributes.position.count, put = (name, v) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(v, i * 3); g.setAttribute(name, new BufferAttribute(a, 3)); }; put('color', t.tone.map(x => x * shade)); put('under', t.back || t.tone); put('finish', [t.metal ?? 0.3, t.rough ?? 0.4, t.gild ?? 0.5]); return g; }
export function join(list) { const g = new BufferGeometry(), first = list[0].attributes; for (const k in first) { if (!list.every(q => q.attributes[k])) continue; const z = first[k].itemSize, a = new Float32Array(list.reduce((s, q) => s + q.attributes[k].count * z, 0)); let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new BufferAttribute(a, z)); } g.computeBoundingSphere(); return g; }
export { FrontSide, DoubleSide };
