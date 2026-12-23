// What the elements do to Kiln, because he is steel: fire brings out temper colours and then a glow, water beads on him,
// quenches him and in the end rusts him, a charge crawls over him and stands iron filings on end. In the Hall, the falling
// quicksilver makes him grow. All of it is looks and sound: nothing here moves him, hurts him or changes what he can do.
//   elements.hit('fire' | 'water' | 'charge', amount 0..1, from?)   one splash, flare or shock (from = Vector3 of its source)
//   elements.feel('fire' | 'water' | 'charge', amount 0..1, from?)  the same, called every frame he stays in it
//   elements.clear()                                                back to clean cold steel at normal size
//   char.elements                                                   this object
//   char.react = { heat, wet, rust, charge }                        what he is showing now, each 0..1
import { Vector3, Vector4, Matrix4, Quaternion, Color, InstancedMesh, ConeGeometry, SphereGeometry, MeshStandardMaterial, DynamicDrawUsage } from './lib.js';

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = (x) => (x = clamp(x), x * x * (3 - 2 * x)), rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;

export const elementUniforms = () => ({
  uReact: { value: new Vector4() },             // heat, wet, rust, charge
  uReactFrom: { value: new Vector4(0, 1, 0, 0) }, // towards the fire; hottest colour still in the steel
  uReactAt: { value: new Vector4(0, 0, 0, 1) }, // middle of the body, its size
  uCoat: { value: new Vector4() }               // quicksilver poured on: how much, height it has run down to
});

// Fragment helpers. temper() and uEnv come from the code they are pasted after.
export const elementsGLSL = `
uniform vec4 uReact,uReactFrom,uReactAt,uCoat;
float eh(vec3 p){p=fract(p*vec3(.1031,.1137,.1379));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float en(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(eh(i),eh(i+vec3(1,0,0)),f.x),mix(eh(i+vec3(0,1,0)),eh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(eh(i+vec3(0,0,1)),eh(i+vec3(1,0,1)),f.x),mix(eh(i+vec3(0,1,1)),eh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bumped(vec3 N,float h,float k){
  vec3 sx=dFdx(vWorld),sy=dFdy(vWorld),a=cross(sy,N),b=cross(N,sx);float det=dot(sx,a);
  return normalize(abs(det)*N-k*sign(det)*(dFdx(h)*a+dFdy(h)*b)+N*1e-9);
}
// Drops: some sit, some gather weight and run.
float beads(vec3 p,float much){
  vec3 q=p*5.4;float lane=eh(floor(vec3(q.x,0.,q.z)));
  q.y+=uTime*(.25+2.6*lane*lane*step(.55,lane));
  vec3 c=floor(q),f=fract(q)-.5;float k=eh(c+7.);
  f-=(vec3(eh(c),eh(c+3.),eh(c+5.))-.5)*.46;f.y*=mix(1.,.62,step(.55,lane));
  float r=mix(.16,.34,k);
  return k<much?max(0.,1.-dot(f,f)/(r*r)):0.;
}
struct Feel{float heat,held,rust,bead;};
Feel feelSkin(inout vec3 N,float joint){
  Feel e;e.heat=e.held=e.rust=e.bead=0.;vec3 p=vSkin;
  vec3 rel=(vWorld-uReactAt.xyz)/max(.1,uReactAt.w);
  float thin=smoothstep(.22,.85,length(rel)),toward=clamp(dot(rel,uReactFrom.xyz),-.8,.8);
  if(uReact.x+uReactFrom.w>.004){
    // The side towards the fire and the thin parts, his hands and feet, get hot first.
    float n=en(p*1.5+vec3(0.,uTime*.25,0.))-.5,lay=.70+.46*toward+.26*thin+.24*n;
    e.heat=uReact.x*lay;e.held=max(e.heat,uReactFrom.w*(lay+.10*(1.-thin)));
  }
  if(uReact.z>.004){
    float n=en(p*2.1)*.52+en(p*5.7+4.)*.31+en(p*14.+9.)*.17;
    e.rust=smoothstep(0.,.13,uReact.z*1.12-n-.06+.34*joint*smoothstep(0.,.3,uReact.z)+.10*thin);
    if(e.rust>.01)N=bumped(N,en(p*19.)*.6+en(p*41.)*.4,.055*e.rust);
  }
  if(uReact.y>.01){
    float h=beads(p,uReact.y*.62),g=beads(p.zxy*vec3(1.7,1.7,1.7)+2.3,uReact.y*.5);
    e.bead=max(h,g*.8);
    N=bumped(N,sqrt(max(0.,e.bead)),.085*(1.-.6*e.rust));
  }
  return e;
}
vec3 hotSteel(float t){
  vec3 c=mix(vec3(0.),vec3(.50,.020,.002),smoothstep(.40,.56,t));
  c=mix(c,vec3(1.75,.22,.012),smoothstep(.54,.76,t));
  c=mix(c,vec3(2.3,.74,.075),smoothstep(.74,.98,t));
  return mix(c,vec3(2.7,1.62,.62),smoothstep(1.0,1.28,t));
}
vec3 wearElements(vec3 col,Feel e,vec3 N,vec3 V,vec3 R,float facing){
  float rim=1.-facing;
  if(e.held>.003){
    col*=mix(vec3(1.),temper(clamp(e.held*1.75,0.,.97)),smoothstep(.03,.16,e.held)*.96);
    col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.62,.40,.34),.86*smoothstep(.40,.66,e.heat));
    // Glowing steel is brightest where you look into it; the grain and the scale on it stay darker.
    float scale=en(vSkin*3.1)*.6+en(vSkin*9.)*.4;
    col+=hotSteel(e.heat-.10*smoothstep(.45,.75,scale))*(.16+.84*facing*facing)*(.72+.28*vFinish.y);
  }
  if(e.rust>.003){
    vec3 p=vSkin,light=min(textureLod(uEnv,N,4.6).rgb,vec3(1.4))*1.15+.16+vec3(1.,.93,.82)*.55*max(0.,dot(N,uSunDir));
    float n=en(p*8.3);
    vec3 r=mix(vec3(.235,.052,.014),vec3(.60,.205,.045),smoothstep(.25,.8,n))*(.72+.5*en(p*27.));
    col=mix(col,r*light,e.rust*.95);
  }
  if(uReact.y>.01){
    vec3 sky=min(textureLod(uEnv,R,.4).rgb,vec3(3.));
    float w=uReact.y,edge=e.bead*(1.-e.bead)*4.;
    col*=1.-.16*w-.24*edge*w;
    col+=sky*w*(.035+.50*rim*rim*rim*rim)*(1.-.7*e.rust)+sky*e.bead*(.10+.35*rim);
    col+=vec3(1.9,1.95,2.)*pow(max(0.,dot(R,uSunDir)),46.)*(w*.35+e.bead);
  }
  if(uReact.w>.01){
    float beat=floor(uTime*21.),a=en(vSkin*2.7+vec3(beat*.37,uTime*2.3,beat*.11)),b=en(vSkin.zxy*4.6+vec3(uTime*3.1,beat*.53,0.));
    float line=1.-smoothstep(0.,.030+fwidth(a),abs(a-.5)),fine=1.-smoothstep(0.,.022+fwidth(b),abs(b-.5));
    float lit=step(.30,eh(vec3(beat,3.,1.)));
    col+=vec3(.62,1.25,3.1)*uReact.w*lit*(line*1.25+fine*.55)*step(.42,en(vSkin*1.3+beat*.21))+vec3(.03,.07,.20)*uReact.w*rim;
  }
  return col;
}
`;

const GROWN = 3.3, FILINGS = 54, DROPS = 46;

export function createElements({ scene, char, fx, sfx, isTouch }) {
  const U = char.uniforms, R = char.react = { heat: 0, wet: 0, rust: 0, charge: 0 }, few = isTouch ? 0.55 : 1;
  const mid = new Vector3(), from = new Vector3(0, 1, 0), aim = new Vector3(), a = new Vector3(), b = new Vector3(), m = new Matrix4(), q = new Quaternion(), sz = new Vector3(), up = new Vector3(0, 1, 0);
  const now = { fire: 0, water: 0, charge: 0 };
  let held = 0, soak = 0, tick = 0, creak = 0, drip = 0, bead = 0, flake = 0, hiss = 0, quenched = 0, t = 0, form = 0, thump = 0;
  // Growing in the Hall.
  const grow = { size: 1, want: 1, coat: 0, run: 1, full: 0, rest: 0, gulp: 0, seen: 0, note: 0 };
  char.size = 1;

  const steel = new MeshStandardMaterial({ color: 0x3b3f4c, metalness: 0.95, roughness: 0.4, envMapIntensity: 1.3 }), silver = new MeshStandardMaterial({ color: 0xe6ebf5, metalness: 1, roughness: 0.07, envMapIntensity: 1.6 });
  const filings = new InstancedMesh(new ConeGeometry(0.014, 0.17, 4).translate(0, 0.085, 0), steel, FILINGS), drops = new InstancedMesh(new SphereGeometry(1, 12, 8), silver, DROPS);
  for (const o of [filings, drops]) o.visible = false, o.frustumCulled = false, o.instanceMatrix.setUsage(DynamicDrawUsage), scene.add(o);
  const grains = Array.from({ length: FILINGS }, (_, i) => { const z = 1 - 2 * (i + 0.5) / FILINGS, r = Math.sqrt(1 - z * z), w = i * 2.39996; return { dir: new Vector3(Math.cos(w) * r, z, Math.sin(w) * r), k: 0, at: new Vector3(), v: new Vector3(), fall: 0, h: 0.6 + Math.random() * 0.8, on: i % 7 }; });
  const pool = Array.from({ length: DROPS }, () => ({ on: 0, p: new Vector3(), v: new Vector3(), r: 0.1 }));

  function towards(src) { if (src) aim.copy(src).sub(mid), aim.lengthSq() > 1e-4 && from.lerp(aim.normalize(), 0.5).normalize(); }
  function feel(kind, amount = 1, src) { amount > (now[kind] || 0) && (now[kind] = clamp(amount)); kind === 'fire' && towards(src); }
  function hit(kind, amount = 1, src) {
    if (kind === 'fire') { towards(src); R.heat = clamp(R.heat + 0.75 * amount); quenched = 0; }
    if (kind === 'water') { feel('water', amount); R.heat > 0.3 && quench(); R.wet = clamp(R.wet + 0.6 * amount); spray(6 * amount); }
    if (kind === 'charge') { R.charge = clamp(R.charge + amount); sfx.noise?.(0.16, 5200, 2600, { vol: 0.05 }); for (const g of grains) g.fall = 0; }
  }
  // A point on him, in the world. Follows the statue's limbs; other forms are taken as round.
  function onBody(out, k = Math.random() * 6 | 0) {
    const M = char.motion;
    if (M.forms[0] > 0.8) { const L = M.now.limbs; out.copy(k === 0 ? M.now.head : k === 1 ? M.now.hip : k < 4 ? L[k - 2].hand : k < 6 ? L[k - 4].elbow : M.now.head).multiply(char.squash); }
    else out.set(0, M.forms[1] > 0.5 ? 0.12 : M.forms[4] > 0.5 ? 1.1 : M.forms[2] > 0.5 ? 0.7 : 0.46, 0);
    return char.group.localToWorld(out);
  }
  const reach = (k) => (char.motion.forms[0] > 0.8 ? [0.76, 0.36, 0.35, 0.35, 0.28, 0.28, 0.74][k] : char.motion.forms[4] > 0.5 ? 0.95 : char.motion.forms[1] > 0.5 ? 0.45 : 0.45) * char.group.scale.x;
  function spray(n) { for (let i = 0; i < n * few; i++) onBody(a), fx.emit(a.x + rnd(0.2), a.y + rnd(0.2), a.z + rnd(0.2), rnd(2), 1.2 + Math.random() * 2, rnd(2), 0.45, 0.07, 0.55, 0.8, 0.95, { grav: 9, a: 0.7 }); }
  function steam(n, hard = 1) { for (let i = 0; i < n * few; i++) onBody(a), fx.emit(a.x + rnd(0.25), a.y + rnd(0.2), a.z + rnd(0.25), rnd(1.5 * hard), (0.9 + Math.random() * 2.2) * hard, rnd(1.5 * hard), 0.8 + Math.random() * 0.8, 0.42, 0.42, 0.46, 0.52, { grav: -1.4, drag: 1.7, grow: 2.6, a: 0.30 }); }
  function quench() {
    const hot = R.heat; quenched = 1; held = Math.max(held, Math.min(0.55, hot)); R.heat *= 0.35;
    steam(10 + 24 * hot, 1.25); sfx.noise?.(0.9 + 0.6 * hot, 7200, 1500, { vol: 0.15 + 0.14 * hot, rev: 0.35 }); sfx.noise?.(0.22, 1600, 420, { vol: 0.13 }); sfx.tone?.(1240, 760, 0.16, { vol: 0.025, delay: 0.12 }); char.kickSquash(2.2);
  }
  function flakes(n) { for (let i = 0; i < n; i++) onBody(a), fx.emit(a.x + rnd(0.28), a.y + rnd(0.25), a.z + rnd(0.28), rnd(1.6), 0.6 + Math.random() * 1.6, rnd(1.6), 0.7, 0.055, 0.62, 0.2, 0.05, { grav: 8, a: 0.95 }); }

  function clear() {
    R.heat = R.wet = R.rust = R.charge = held = soak = quenched = 0; now.fire = now.water = now.charge = 0;
    grow.size = grow.want = char.size = 1; grow.coat = grow.full = grow.rest = grow.gulp = 0; grow.run = 1;
    for (const g of grains) g.k = g.fall = 0; for (const d of pool) d.on = 0; filings.visible = drops.visible = false; write();
    if (sfx.body) sfx.body.heft = 1, sfx.body.rusty = 0;
  }
  function write() {
    U.uReact.value.set(R.heat, R.wet, R.rust, R.charge); U.uReactFrom.value.set(from.x, from.y, from.z, held); U.uReactAt.value.set(mid.x, mid.y, mid.z, char.group.scale.x / 0.72 * 0.98); U.uCoat.value.set(grow.coat, grow.run, 0, 0);
  }

  // --- What is touching him, level by level.
  function sense(c) {
    const { world: W, P } = c, p = P.pos, y = p.y + 0.6;
    if (P.dead > 0) { P.deadKind === 'zap' && R.charge < 0.5 && hit('charge', 1); P.deadKind === 'melt' && feel('fire', 1); return; }
    if (W.level === 3) {
      for (const j of W.jets) { if (j.k < 0.3) continue; const x = clamp(p.x, j.x, j.x + j.len), d = Math.hypot(p.x - x, (y - j.y) * 0.8, p.z - j.z); d < 2.1 && feel('fire', j.k * ease((2.1 - d) / 1.7) * 0.95, a.set(x, j.y, j.z)); }
      for (const q_ of W.curtains) { const d = Math.abs(p.z - q_.z); d < 2.6 && Math.abs(p.x - q_.x) < q_.w / 2 + 0.6 && p.y > q_.y - 1 && p.y < q_.y + q_.h && feel('fire', ease((2.6 - d) / 2.1), a.set(p.x, y + 0.2, q_.z)); }
      for (const g of c.gobs || []) { const o = g.pos || g.p; if (!o || g.dead) continue; const d = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z); d < 1.8 && feel('fire', 0.7 * ease((1.8 - d) / 1.3), o); }
      const lava = p.y - W.moltenY; lava < 11 && feel('fire', 0.50 * ease((11 - lava) / 9), a.set(p.x, W.moltenY, p.z));
      c.heatK > 0.25 && feel('fire', c.heatK, null);
      P.invuln > 1.75 && feel('fire', 0.85);
    } else if (W.level === 4) {
      const g = W.garden, near = (o, r, h = 2.6) => Math.hypot(p.x - o.x, p.z - o.z) < r && Math.abs(p.y - o.y) < h;
      for (const o of g.deeps?.gates || []) { const d = Math.abs(p.z - o.z); if (d < 1 && Math.abs(p.x - o.x) < o.w / 2 + 0.5 && p.y > o.y - 1 && p.y < o.y + o.H) feel('water', d < 0.6 ? 0.45 + 0.55 * o.k : 0.3); }
      for (const o of g.deeps?.geysers || []) o.t < 1.4 && Math.hypot(p.x - o.x, p.z - o.z) < 1.9 && p.y < o.y + 7.5 && feel('water', 1);
      for (const j of g.crossings.jets) Math.abs(p.z - j.z) < 0.75 && Math.abs(p.x - j.x) < j.w / 2 + 0.5 && p.y < j.y + 1.2 && p.y > j.y - 0.6 && feel('water', 0.75);
      for (const w of g.crossings.races) w.phase !== 'idle' && w.phase !== 'call' && w.phase !== 'passed' && Math.abs(w.front - p.z) < 0.7 && Math.abs(p.x - w.x) < 2.9 && p.y < w.y + 0.9 && feel('water', 0.9);
      for (const o of g.crossings.ferries) o.state === 'ride' && near(o.c, 2.3) && Math.abs(p.y - o.y) < 1 && feel('water', 0.16);
      p.y < g.water.lake.position.y + 0.16 && feel('water', 1);
      c.ripple && c.ripple.cooldown > 1.2 && feel('water', 0.45);
    } else if (W.level === 1) {
      const w = W.waterPos; Math.hypot(p.x - w.x, p.z - w.z) < 3.2 && Math.abs(p.y - w.y) < 1.1 && feel('water', 0.7);
    } else if (W.level === 2) {
      const k = Math.max(c.magK || 0, P.zip ? 1 : 0); k > 0.25 && feel('charge', 0.42 * k);
    }
  }

  // --- The Hall's fall of quicksilver.
  function hallFall(dt, c) {
    const { P, cam, hint } = c, p = P.pos, G = grow, ok = c.playing && c.world.level === 0 && P.dead <= 0;
    const under = ok && G.rest <= 0 && Math.hypot(p.x, p.z) < 0.55 + 0.35 * (G.size - 1) && p.y < 3;
    G.rest = Math.max(0, G.rest - dt);
    if (G.full > 0) { // All he can hold: he shivers, then lets go.
      G.full -= dt; const w = 1 - G.full / 1.5; G.want = GROWN * (1 + 0.035 * Math.sin(t * (20 + 26 * w)) * w); cam.shake = Math.max(cam.shake, 0.10 + 0.25 * w);
      if (Math.random() < dt * (8 + 26 * w)) char.kickSquash(rnd(2.4));
      if (G.full <= 0) shed(c);
    } else if (under) {
      if (!G.seen) G.seen = 1, hint('Quicksilver. It wants to join him.', 3);
      G.want = Math.min(GROWN, G.want + dt * (0.075 + 0.034 * G.size)); G.coat = Math.min(1, G.coat + dt * 1.6); G.run = Math.max(0, G.run - dt * 1.1);
      if ((G.gulp -= dt) <= 0) { // Metal arrives in swallows; each one is lower than the last.
        const s = G.size, f = 330 / Math.pow(s, 1.05); G.gulp = 0.30 + 0.10 * s; char.kickSquash(-2.4 - s * 0.5); char.burst(0.28); G.want = Math.min(GROWN, G.want + 0.022);
        sfx.tone?.(f * 1.7, f * 0.8, 0.24, { type: 'sine', vol: 0.13 }); sfx.tone?.(f * 0.5, f * 0.36, 0.42, { type: 'sine', vol: 0.12 + 0.03 * s }); sfx.noise?.(0.16, 900, 260, { vol: 0.04 });
      }
      const top = char.group.scale.x * 1.62; // crown of the splash, on his shoulders
      for (let n = dt * 46 * few + G.note; (G.note = n) >= 1; G.note = --n) { const w = Math.random() * 6.283, s = 1 + G.size * 0.7; fx.emit(p.x + Math.cos(w) * 0.1, p.y + top, p.z + Math.sin(w) * 0.1, Math.cos(w) * s, 1.5 + Math.random() * 1.6, Math.sin(w) * s, 0.5, 0.085, 0.8, 0.86, 1, { grav: 9, a: 0.8 }); }
      if (G.want >= GROWN - 0.001) G.full = 1.5, hint('Full to the brim', 1.6), sfx.tone?.(58, 104, 1.5, { type: 'triangle', vol: 0.16 });
    } else {
      G.want = Math.max(1, G.want - dt * (G.rest > 0 ? 9 : 0.20 + 0.10 * (G.size - 1))); G.coat = Math.max(0, G.coat - dt * (G.size > 1.03 ? 0.25 : 1.1)); G.size < 1.02 && (G.run = 1);
      if (G.size > 1.08 && ok && G.rest <= 0 && (G.note += dt * 5 * G.size) >= 1) { G.note = 0; onBody(a, 2 + (Math.random() * 2 | 0)); toss(a, b.set(rnd(0.3), -0.2, rnd(0.3)), 0.045 + 0.02 * G.size); Math.random() < 0.4 && sfx.tone?.(700 + Math.random() * 500, 1500, 0.05, { vol: 0.03 }); }
    }
    const was = G.size; G.size += (G.want - G.size) * (1 - Math.exp(-dt * (G.rest > 0 ? 11 : 7))); Math.abs(G.size - 1) < 0.004 && G.want === 1 && (G.size = 1);
    char.size = G.size;
    // Heavy steps.
    if (G.size > 1.25 && c.stepped) { const k = (G.size - 1.25) / 2; cam.shake = Math.max(cam.shake, 0.08 + 0.34 * k); sfx.tone?.(74 / Math.sqrt(G.size), 34, 0.30, { type: 'sine', vol: 0.10 + 0.14 * k }); }
    if (P.onGround && !thump && G.size > 1.25) cam.shake = Math.max(cam.shake, 0.16 * G.size); thump = P.onGround ? 1 : 0;
    return was;
  }
  function toss(p, v, r) { const d = pool.reduce((x, y) => x.on <= y.on ? x : y); d.on = 2.6; d.p.copy(p); d.v.copy(v); d.r = r; }
  function shed(c) {
    const { P, cam, hint } = c, p = P.pos, s = grow.size; grow.full = 0; grow.rest = 1.1; grow.want = 1;
    for (let i = 0; i < DROPS; i++) { const w = i * 2.39996, h = Math.random(), k = 2.4 + Math.random() * 3.6; toss(a.set(p.x + Math.cos(w) * 0.55 * s * (0.4 + 0.6 * h), p.y + 0.3 + h * 1.2 * s, p.z + Math.sin(w) * 0.55 * s * (0.4 + 0.6 * h)), b.set(Math.cos(w) * k, 1.5 + Math.random() * 4.5, Math.sin(w) * k), 0.09 + Math.random() * 0.17); }
    fx.burst(p.x, p.y + s * 0.7, p.z, Math.round(46 * few), 7, 0.9, 0.16, 1, 1.08, 1.3, { grav: 9, up: 3, a: 0.9 }); fx.ring(p.x, p.y + 0.08, p.z, new Color(0.8, 0.95, 1.4), 7, 0.7);
    cam.shake = 1.1; char.kickSquash(-9); char.burst(1.4); char.flash = 0.5; sfx.splash?.(1.6); sfx.noise?.(0.7, 2600, 300, { vol: 0.24, rev: 0.5 }); sfx.tone?.(150, 38, 0.7, { type: 'sine', vol: 0.3 }); [0, 0.09, 0.2, 0.34, 0.5].forEach((d, i) => sfx.tone?.(500 + 210 * i, 900 + 260 * i, 0.07, { vol: 0.05, delay: 0.15 + d }));
    hint('That is all the metal one Kiln can hold', 3);
  }

  function frame(dt, c) {
    if (!(dt > 0)) return write();
    t += dt; const { P, playing } = c, body = char.group.scale.x / 0.72;
    mid.set(0, char.motion.forms[1] > 0.5 ? 0.15 : 0.78, 0).applyMatrix4(char.group.matrixWorld);
    now.fire = now.water = now.charge = 0; playing && sense(c);
    for (const k in extra) if (extra[k] > now[k]) now[k] = extra[k]; extra.fire = extra.water = extra.charge = 0;

    // Fire. Steel warms fast close to the flame and loses it slowly in air.
    const hot = now.fire;
    if (hot > R.heat) R.heat += (hot - R.heat) * (1 - Math.exp(-dt * 2.6)), quenched = 0; else R.heat = Math.max(hot * 0.98, R.heat - dt * (0.055 + 0.26 * R.heat));
    held = Math.max(held - dt * (R.heat > 0.05 ? 0.02 : 0.062), Math.min(0.56, R.heat));
    if (R.heat < 0.02 && hot < 0.02 && held < 0.02) held = 0;
    if (R.heat > 0.55 && playing) {
      char.soft = Math.max(char.soft, 0.12 * R.heat);
      if ((drip += dt * (R.heat - 0.5) * 9) > 1) { drip = 0; onBody(a, 2 + (Math.random() * 4 | 0)); fx.emit(a.x + rnd(0.1), a.y - 0.08, a.z + rnd(0.1), rnd(0.25), -0.2, rnd(0.25), 0.7, 0.11, 3, 0.95, 0.12, { grav: 7 }); }
    }
    if (hot < R.heat - 0.05 && R.heat > 0.1 && playing) { // cooling metal ticks, and now and then groans
      if ((tick -= dt * (0.6 + 2.4 * R.heat)) < 0) tick = 0.12 + Math.random() * 0.5, sfx.tone?.(2100 + Math.random() * 2300, 1900, 0.022, { vol: 0.030 });
      if ((creak -= dt) < 0) creak = 1.6 + Math.random() * 2.2, sfx.tone?.(210 + Math.random() * 90, 150, 0.28, { type: 'sawtooth', vol: 0.012 });
    }

    // Water. On hot steel it explodes into steam; on cold steel it beads, and if it never dries, it rusts.
    const damp = now.water;
    if (damp > 0.12 && R.heat > 0.34 && !quenched) quench();
    if (damp > 0.1) R.heat *= Math.exp(-dt * 5 * damp);
    if (R.heat > 0.12 && R.wet > 0.05 && (hiss += dt * 14 * R.heat) > 1) hiss = 0, steam(2, 0.6);
    R.wet = damp > R.wet ? R.wet + (damp - R.wet) * (1 - Math.exp(-dt * 7)) : Math.max(0, R.wet - dt * (0.085 + 0.9 * R.heat));
    if (R.wet > 0.2 && playing && (bead += dt * R.wet * 7 * few) > 1) bead = 0, onBody(a, 2 + (Math.random() * 4 | 0)), fx.emit(a.x + rnd(0.08), a.y - 0.1 * body, a.z + rnd(0.08), 0, -0.3, 0, 0.45, 0.05, 0.5, 0.75, 0.9, { grav: 9, a: 0.75 });
    soak = R.wet > 0.3 ? Math.min(14, soak + dt) : Math.max(0, soak - dt * 0.7);
    const spun = c.spin > 0.05, changed = form !== P.form && (P.form === 1 || form === 1); form = P.form;
    let lose = R.heat > 0.3 ? 0.9 : spun ? 1.5 : R.wet < 0.12 ? 0.07 : 0;
    if (soak > 5 && R.wet > 0.3 && !lose) R.rust = Math.min(0.56, R.rust + dt * 0.05);
    if (changed && R.rust > 0.06) flakes(Math.round(26 * R.rust * few) + 4), R.rust *= 0.12, soak = 0, sfx.noise?.(0.3, 3800, 1500, { vol: 0.06 });
    if (lose && R.rust > 0) { if ((flake += dt * (spun ? 46 : 9) * Math.min(1, R.rust * 2)) > 1) flakes(Math.min(5, flake | 0)), flake = 0; R.rust = Math.max(0, R.rust - dt * lose); spun && (soak = Math.min(soak, 2)); }

    // Charge.
    R.charge = now.charge > R.charge ? R.charge + (now.charge - R.charge) * (1 - Math.exp(-dt * 8)) : Math.max(0, R.charge - dt * 0.75);
    if (R.charge > 0.55 && Math.random() < dt * 10) onBody(a), fx.emit(a.x + rnd(0.3), a.y + rnd(0.3), a.z + rnd(0.3), rnd(3), rnd(3), rnd(3), 0.16, 0.12, 0.7, 1.3, 3, { drag: 2 }), Math.random() < 0.4 && sfx.noise?.(0.05, 6500, 4200, { vol: 0.03 });
    stand(dt);

    hallFall(dt, c); c.stepped = false; roll(dt, c);
    if (sfx.body) sfx.body.heft = grow.size, sfx.body.rusty = R.rust;
    write();
  }
  const extra = { fire: 0, water: 0, charge: 0 };

  // Filings: hair on a magnet. When the field goes they drop.
  function stand(dt) {
    const on = R.charge > 0.12; let any = false, i = 0, M = char.motion;
    for (const g of grains) {
      if (on) g.fall = 0, g.k += (Math.min(1, R.charge * 1.7) - g.k) * (1 - Math.exp(-dt * 9)); else if (g.k > 0.03 && !g.fall) g.fall = 0.001, g.v.copy(g.dir).multiplyScalar(0.8), g.v.y += 0.5;
      if (g.k <= 0.03) { m.makeScale(0, 0, 0); filings.setMatrixAt(i++, m); continue; }
      any = true;
      if (!g.fall) { onBody(g.at, g.on % 7); g.at.addScaledVector(g.dir, reach(g.on % 7) * 0.93); a.copy(g.dir); a.x += 0.16 * Math.sin(t * 17 + i); a.z += 0.16 * Math.cos(t * 19 + i * 2); q.setFromUnitVectors(up, a.normalize()); }
      else { g.fall += dt; g.v.y -= 12 * dt; g.at.addScaledVector(g.v, dt); a.copy(g.dir); a.y -= g.fall * 5; q.setFromUnitVectors(up, a.normalize()); if (g.fall > 0.6) g.k = g.fall = 0; }
      const s = g.k * char.group.scale.x / 0.72; m.compose(g.at, q, sz.set(s, s * g.h, s)); filings.setMatrixAt(i++, m);
    }
    filings.visible = any; any && (filings.instanceMatrix.needsUpdate = true);
  }
  // Shed quicksilver: falls, bounces low, then runs home to the pool in the middle.
  function roll(dt, c) {
    let any = false, i = 0;
    for (const d of pool) {
      if (d.on > 0) {
        any = true; d.on -= dt; d.v.y -= 22 * dt; d.p.addScaledVector(d.v, dt);
        if (d.p.y < d.r + 0.03) { d.p.y = d.r + 0.03; d.v.y < -1.6 ? (d.v.y *= -0.34) : (d.v.y = 0); d.v.x *= 1 - dt * 2; d.v.z *= 1 - dt * 2; const l = Math.hypot(d.p.x, d.p.z) || 1, k = dt * (d.on < 1.9 ? 13 : 0); d.v.x -= d.p.x / l * k; d.v.z -= d.p.z / l * k; l < 0.9 && d.on < 1.9 && (d.on = Math.min(d.on, 0.2)); }
        const s = d.r * Math.min(1, d.on * 5), f = d.p.y <= d.r + 0.031 ? 0.8 : 1; m.makeScale(s / Math.sqrt(f), s * f, s / Math.sqrt(f)).setPosition(d.p.x, d.p.y - d.r * (1 - f), d.p.z);
      } else m.makeScale(0, 0, 0);
      drops.setMatrixAt(i++, m);
    }
    drops.visible = any; any && (drops.instanceMatrix.needsUpdate = true);
  }
  return char.elements = { hit, clear, frame, react: R, grow, get size() { return grow.size; }, get zoom() { return 1 + 0.30 * (grow.size - 1); }, get lift() { return 1.0 * (grow.size - 1); },
    feel(kind, amount = 1, src) { amount > extra[kind] && (extra[kind] = clamp(amount)); kind === 'fire' && towards(src); } };
}
