// Kiln as liquid metal: how he melts, pools, gathers and sets again.
// The skin of the statue, the pool and every other form are parts of one mesh, so all of this is vertex
// displacement on that one draw call. game.js owns the rig; this file owns what happens between its forms.
import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Euler, Vector3, Vector4 } from './lib.js';

const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (x) => (x = clamp01(x), x * x * (3 - 2 * x));
const ramp = (x, a, b) => smooth((x - a) / (b - a));
const hump = (x) => (x = clamp01(x), 4 * x * (1 - x));
// Flow into a shape: slow to start, a little too far, then back.
const settle = (p) => smooth(p / 0.62) + 0.085 * Math.sin(Math.PI * clamp01((p - 0.4) / 0.6)) * (p < 1 ? 1 : 0);

// Extra kinds in the finish attribute, after the ones game.js already uses (0-11).
export const COIL = 12, PUDDLE = 13;
// Seconds for a change of shape to finish on screen. The form itself is active at once, as before.
const TIME = { melt: 0.54, rise: 0.52, spring: 0.46, ball: 0.4, balloon: 0.5, pool: 0.42 };
const STATUE = 0.72; // size of the statue against the other forms (KILN_SCALE in game.js)

export const flowUniforms = () => ({
  uFlow: { value: new Vector4() },   // melted 0..1, rising, twist, jiggle
  uGlob: { value: new Vector4(0, 0.6, 0, 0) },  // centre of the molten body, waist
  uGlobR: { value: new Vector4(0.6, 0.6, 0.5, 1) }, // its radii, size of the statue
  uPuddle: { value: new Vector4(0, 0, 0, 0) }, // radius, thickness, run, mound height
  uHead: { value: new Vector4(0.24, 0, 0.3, 0.4) }, // bulge: forward, height, radius; mound width
  uWaves: { value: new Vector4() },  // ripple height, ripple phase, arm lobes, edge wobble
  uCoil: { value: new Vector4(1, 1, 0, 0) }, // coil opening, wire thickness, liquid shine, oxide
  uDrop: { value: new Vector4() },   // reach of the drop down to the floor, its spread there
  uFilm: { value: new Vector4() }    // temper colour strength, warmth, drift
});

// A round sheet with most of its rings in the lip. position = (sin a, ring, cos a), normal.x = ring.
export function puddleSheet(segments = 60) {
  let rings = [0, 0.16, 0.32, 0.47, 0.61, 0.74, 0.87, 1, 1.16, 1.32, 1.48, 1.64, 1.8, 2], pos = [], nor = [], idx = [];
  rings.forEach((r, j) => {
    for (let i = 0; i <= segments; i++) {
      let a = i / segments * Math.PI * 2;
      pos.push(Math.sin(a), r, Math.cos(a)), nor.push(0, 1, 0);
      if (i && j) { let k = j * (segments + 1) + i, u = k - segments - 1; idx.push(u - 1, k - 1, k, u - 1, k, u); }
    }
  });
  let g = new BufferGeometry();
  return g.setAttribute('position', new Float32BufferAttribute(pos, 3)), g.setAttribute('normal', new Float32BufferAttribute(nor, 3)), g.setIndex(idx), g;
}

// Goes in front of articulate(). flowNormal/flowMix let the vertex shader use exact normals on molten skin.
export const flowGLSL = `
uniform vec4 uFlow,uGlob,uGlobR,uPuddle,uHead,uWaves,uCoil,uDrop;
vec3 flowNormal; float flowMix, molten;

float edgeOf(float a){
  float s=sin(a),w=uWaves.w,t=uTime,calm=1.-uPuddle.z*max(0.,-cos(a));
  return uPuddle.x*(1.+w*(.050*sin(2.*a+1.07*t)+.043*sin(3.*a-1.61*t+1.)+calm*(.026*sin(5.*a+2.2*t+2.)+.014*sin(9.*a-3.1*t)))
    +uWaves.z*(s*s*s*s*.62-.12));
}
// Disc to ground: a blunt nose, a long thin tail that swims.
vec2 toGround(vec2 d){
  float run=uPuddle.z,back=clamp(-d.y/max(uPuddle.x,.01),0.,1.4);
  d.x*=mix(1.,1.12/(1.+4.6*back*back),run);
  d.y*=1.+run*(d.y<0.?1.55*back:-.02);
  d.x+=run*.10*back*back*sin(2.4*d.y+7.3*uTime);
  return d;
}
float mound(vec2 d,out vec2 slope){
  vec2 h=d-vec2(0.,uHead.x);
  float a=uHead.y*exp(-dot(h,h)/(uHead.z*uHead.z)),b=uPuddle.w*exp(-dot(d,d)/(uHead.w*uHead.w));
  float r=length(d)+1e-4,q=27.*r-uWaves.y,f=uWaves.x*exp(-1.7*r);
  float dome=uPuddle.y*.30/max(uPuddle.x*uPuddle.x,.0004);
  slope=-2.*a*h/(uHead.z*uHead.z)-2.*b*d/(uHead.w*uHead.w)+f*27.*cos(q)*d/r-2.*dome*d;
  return a+b+f*sin(q)+dome*max(0.,uPuddle.x*uPuddle.x-r*r);
}
vec3 sheet(float a,float ring){
  float R=edgeOf(a),lip=min(uPuddle.y*.78,R*.42);
  float psi=max(0.,ring-1.)*3.14159265;
  float r=ring<1.?(R-lip)*ring:R-lip+lip*sin(psi);
  // Mercury does not wet the floor: the lip hangs over its own foot.
  if(psi>1.5708)r-=.35*lip*(1.-sin(psi));
  vec2 d=r*vec2(sin(a),cos(a)),s;
  float y=(uPuddle.y+mound(d,s))*(.5+.5*cos(psi));
  d=toGround(d);
  return vec3(d.x,y+.004,d.y);
}
vec3 puddle(vec3 p){
  float a=atan(p.x,p.z),ring=p.y;
  vec3 q=sheet(a,ring),u=sheet(a+.03,max(ring,.05)),v=sheet(a,ring+.03)-sheet(a,max(ring-.03,0.));
  vec3 c=cross(v,u-sheet(a,max(ring,.05)));
  flowNormal=ring<.02?vec3(0.,1.,0.):normalize(c+vec3(0.,1e-9,0.));
  flowMix=1.;molten=1.;
  return q;
}
// The statue loses its shape from the feet up, runs together into one heavy drop, and the drop feeds the pool.
vec3 melt(vec3 q){
  float m=uFlow.x,keep=uGlobR.w,high=clamp(q.y*.62,0.,1.);
  vec3 c0=vec3(0.,.78,.02);
  // Into the pool he goes feet first; into any other form the limbs are drawn in from their tips.
  float last=mix(clamp(1.15-length((q-c0)*vec3(.95,1.15,1.))*1.05,0.,1.),high,uDrop.z);
  float w=smoothstep(0.,1.,m*1.78-.78*last-.14*(1.-m)*sin(5.*q.x+3.*q.z+1.));
  molten=w;
  vec3 dir=normalize(q-c0+vec3(0.,0.,1e-4));
  // Sag before losing shape: the weight goes down and the skin hangs in folds.
  float sag=smoothstep(-.08,.62,m)*min(1.,m*9.)*(1.-.75*uFlow.y)*uDrop.z;
  q.y-=sag*(.62*high+.30);
  q.xz*=1.+.20*sag*(1.-high)-.10*uFlow.y*m;
  q.xz*=1.-.42*smoothstep(0.,.7,m)*(1.-uDrop.z);
  q.y=max(q.y,.02+.03*sag);
  q*=keep;
  float turn=uFlow.z*(dir.y+.25),cs=cos(turn),sn=sin(turn);
  vec3 r=uGlobR.xyz;
  float waist=1.-uGlob.w*exp(-pow((dir.y+.30)/.42,2.));
  float hang=1.+uFlow.w*(.10*sin(2.*dir.y*3.+uTime*9.)+.06*sin(3.*atan(dir.x,dir.z+1e-4)+4.*dir.y+uTime*5.));
  vec3 e=dir*r;
  e.xz*=waist*hang*(1.+uShapes.w*(.27*dir.y-.42*max(-dir.y,0.)*max(-dir.y,0.)));
  // Heading for the floor the drop is a candle, not a balloon: its foot spreads into the pool.
  float low=smoothstep(.25,mix(-.42,-.85,uFlow.y),dir.y)*uDrop.z;
  e.xz*=1.+low*uDrop.y;
  if(uDrop.z>0.&&dir.y<.25)e.y=mix(max(e.y,-uDrop.x),-uDrop.x,low);
  vec3 n=normalize(dir/r+vec3(0.,1e-5,0.));
  n.y+=low*1.2;
  n.y+=uGlob.w*1.1*(dir.y+.30)*exp(-pow((dir.y+.30)/.42,2.));
  e+=uGlob.xyz;
  q=mix(q,e,w);
  q.xz=mat2(cs,sn,-sn,cs)*q.xz;
  n.xz=mat2(cs,sn,-sn,cs)*n.xz;
  flowNormal=normalize(n);
  flowMix=smoothstep(.12,.95,w);
  if(uPuddle.x>.02){
    // Where the drop meets the pool it draws up a skirt instead of cutting into it.
    vec2 s;
    float top=uPuddle.y+mound(q.xz,s),near=clamp(1.-(q.y-top)/.20,0.,1.);
    near*=near*smoothstep(1.25,.75,length(q.xz)/uPuddle.x);
    q.xz+=normalize(q.xz+1e-4)*.09*near*w;
    q.y-=.05*near*w;
    flowNormal=normalize(mix(flowNormal,vec3(-s.x,1.,-s.y),near*.8*w));
    flowMix=max(flowMix,near*w);
  }
  return q;
}
// A thick column that winds itself into wire. finish.z holds the place along the wire.
vec3 coilWire(vec3 p,float t){
  float a=t*15.70796-.62,r=.293*(1.-.37*pow(t,12.));
  vec3 mid=vec3(cos(a)*r,.034+.963*t,sin(a)*r);
  vec3 off=(p-mid)*uCoil.y;
  float b=a*uCoil.x+(1.-uCoil.x)*3.*t;
  float open=mix(.32,1.,uCoil.x);
  float cs=cos(b-a),sn=sin(b-a);
  off.xz=mat2(cs,sn,-sn,cs)*off.xz;
  return vec3(cos(b)*r*open,mid.y,sin(b)*r*open)+off;
}
`;

// Fragment helpers.
export const skinGLSL = `
uniform vec4 uCoil,uFilm,uFlow;
varying float vMolten;
varying vec3 vSkin;
// Slow swells that travel over the skin and drag the reflections with them.
vec3 swim(vec3 p,float t){
  vec3 q=p+.35*sin(p.yzx*1.7+vec3(t,.7*t,-.8*t));
  return cos(q.yzx*vec3(3.1,2.3,2.9)+vec3(1.3,-1.1,.9)*t)*vec3(.6,.35,.6)+.45*cos(q.zxy*6.7-vec3(1.9,1.2,-1.6)*t);
}
// Mercury: the sky sharp above, the floor dark below, one hard bright line between them.
vec3 mercury(vec3 R,vec3 N,float facing,vec3 studio){
  vec3 sky=min(textureLod(uEnv,vec3(R.x,abs(R.y)*.92+.03,R.z),.35).rgb,vec3(3.2));
  vec3 soft=min(textureLod(uEnv,vec3(R.x*.4,.85,R.z*.4),4.5).rgb,vec3(1.6));
  sky=sky*sky/((.30+sky)*(1.+.40*sky));
  float line=R.y*R.y,blur=fwidth(R.y)*fwidth(R.y)*2.;
  float up=smoothstep(-.06,.07,R.y);
  vec3 floorTone=vec3(.018,.020,.030)+soft*(.05+.20*smoothstep(-.25,-1.,R.y));
  float flat_=smoothstep(.55,1.,N.y);
  vec3 c=mix(floorTone,sky*mix(1.3,.80,flat_)+.10*soft,up);
  c+=(soft*.45+vec3(.26,.28,.34))*exp(-line/(.0067+blur))*sqrt(.0067/(.0067+blur));
  c+=(vec3(.95,.92,.9)*smoothstep(.56,.95,studio.g)+.14*studio*studio)*(1.-.80*flat_);
  c+=vec3(2.4,2.3,2.2)*pow(max(0.,dot(R,uSunDir)),210.);
  float rim=1.-facing;
  c*=mix(1.,.30,smoothstep(.45,.88,rim));
  return c+(soft*.8+.22)*smoothstep(.86,1.,rim)*(1.-smoothstep(.15,.6,fwidth(rim)));
}
// Steel's temper colours by warmth: bare, straw, bronze, violet, blue.
vec3 temper(float h){
  vec3 c=mix(vec3(1.),vec3(1.22,1.,.52),smoothstep(.05,.28,h));
  c=mix(c,vec3(1.20,.60,.27),smoothstep(.28,.50,h));
  c=mix(c,vec3(.80,.36,.92),smoothstep(.50,.72,h));
  return mix(c,vec3(.27,.52,1.32),smoothstep(.72,.95,h));
}
float crinkle(vec3 p){
  p+=.5*sin(p.zxy*1.9);
  return 1.-abs(sin(p.x*2.3+1.3*sin(p.y*1.9))*.65+sin(p.y*3.7-1.4*sin(p.z*2.6+p.x))*.35);
}
`;

const V = () => new Vector3();
const tmp = V(), off = V(), size = V(), head = V(), glob = V(), sit = V();
const q0 = new Quaternion(), q1 = new Quaternion(), eul = new Euler(), M = new Matrix4();
const rot = (q, x, y, z) => q.setFromEuler(eul.set(x, y, z, 'YXZ'));
const TINY = 1e-5, few = (x) => x > TINY ? x : TINY;

// Replaces the statue's cross-fades (KilnMotion.reshape and formsAndEye) with a flow between forms.
export function liquify(KilnMotion, K, holes) {
  const put = (m, p, q, x, y = x, z = x) => m.compose(p, q, size.set(x, y, z));
  const still = new Quaternion();
  const set = (m, x, y, z, a, b = a, c = a) => put(m, tmp.set(x, y, z), still, few(a), few(b), few(c));

  KilnMotion.prototype.reshape = function(dt, s) {
    let f = this.forms, want = s.pour ? 1 : s.slam ? 3 : s.form, F = this.flow;
    if (!F) F = this.flow = { from: new Float32Array(5), geo: new Float32Array([1, 0, 0, 0, 0]), to: 0, p: 1, len: 1, rise: 0, since: 9, R: 0, Rv: 0, jig: 0, jv: 0, wave: 0, clock: 0, run: 0, turn: 0, calm: false };
    if (this.startup) { this.startup = false; F.to = want; F.p = 1; }
    if (F.to !== want) {
      let old = F.to;
      F.from.set(f), F.to = want, F.p = 0, F.since = 0;
      F.len = want === 1 ? f[0] > 0.3 ? TIME.melt : TIME.pool : want === 0 ? f[1] > 0.3 ? TIME.rise : TIME.ball : want === 2 ? TIME.spring : want === 3 ? TIME.ball : TIME.balloon;
      if (F.calm) F.len *= 0.75;
      if (want === 0 && !s.grounded) F.len *= 0.72;
      if (want === 3 && s.slam) F.len = 0.22;
      F.turn = want === 2 ? 1 : want === 3 ? -1 : old === 2 || old === 3 ? 0.6 : 0;
      F.jv += F.calm ? 0 : want === 1 ? 3 : 4.5;
      if (f[0] > 0.98) F.rise = 0; else if (f[0] < 0.02) F.rise = want === 0 ? 1 : 0;
    }
    F.p = Math.min(1, F.p + dt / F.len), F.since += dt;
    let e = settle(F.p);
    for (let i = 0; i < 5; i++) {
      let goal = i === want ? 1 : 0;
      f[i] = F.p >= 1 ? goal : mix(F.from[i], goal, 1 - Math.pow(1 - F.p, 1.3)), F.geo[i] = F.p >= 1 ? goal : mix(F.from[i], goal, e);
    }
    F.rise += ((want === 0 ? 1 : 0) - F.rise) * Math.min(1, dt * 9);
    let r = this.rig.ranges, range = r.all;
    F.p >= 1 && (range = want === 0 ? s.wave > 0.014 ? r.greeting : r.solid : want === 1 ? s.pour ? r.pour : r.pool : want === 2 ? r.spring : want === 3 ? r.ball : r.inflate);
    this.rig.mesh.geometry.setDrawRange(...range);
  };

  KilnMotion.prototype.formsAndEye = function(dt, s) {
    let J = this.rig.joints, v = this.data, f = this.forms, F = this.flow, g = F.geo, U = this.rig.uniforms, calm = (F.calm = !!this.calm) ? 0.25 : 1;
    let full = f[0], m = 1 - full, alt = Math.max(TINY, m), l = f[1] / alt, c = f[2] / alt, b = f[3] / alt, i = f[4] / alt;
    let world = mix(1, STATUE, full) - 0.14 * f[2], keep = STATUE / world, pouring = !!s.pour, busy = F.p < 1;
    let hs = 1 - 0.55 * s.charge + Math.max(-0.26, Math.min(0.414, s.vy * 0.022)) * s.air, bob = 0.038 * Math.sin(s.t * 2.59);
    let grow = 0.78 * (1 + 0.018 * Math.sin(s.t * 4.3) + 0.045 * (s.boost || 0));

    // Springs: what is left over from a change of shape wobbles out of the metal.
    let n = Math.max(1, Math.ceil(dt * 120)), d = dt / n;
    let poolGoal = pouring ? s.pour.land ? Math.min(0.7, 0.2 + 1.25 * s.pour.land) : 0.16 : f[1] * (0.77 * mix(0.42 * ramp(m, 0, 0.14) + 0.58 * ramp(m, 0.15, 0.9), ramp(m, 0.3, 0.86), F.rise)) / Math.max(l, 0.35);
    for (let k = 0; k < n; k++) {
      F.Rv += ((poolGoal - F.R) * 210 - F.Rv * (F.calm ? 26 : 15)) * d, F.R += F.Rv * d;
      F.jv += (-F.jig * 330 - F.jv * 13) * d, F.jig += F.jv * d;
    }
    F.R = Math.max(0, F.R), busy || f[1] || (F.R = F.Rv = 0);
    F.run += ((f[1] > 0.5 && !pouring ? s.run : 0) - F.run) * Math.min(1, dt * 7);
    F.clock += dt * 15, F.wave = Math.max(F.wave * Math.exp(-dt * 2.6), busy && f[1] > 0.02 ? 0.011 * calm * f[1] : 0);
    let jig = F.jig * calm;

    // The drop the statue runs into. Heading for a pool it sinks; out of a pool it is a column with a waist.
    let mm = m, up = F.rise, fall = ramp(mm, 0.12, 0.98);
    let gy = mix(0.70, 0.04, fall) * keep, gr = mix(0.66, 0.80, ramp(mm, 0.2, 0.75)) * mix(1, 0.8, ramp(mm, 0.8, 1)) * keep, gh = mix(0.64, 0.09, ramp(mm, 0.2, 1)) * keep;
    let lift = 1 - ramp(mm, 0.42, 1), thin = hump((mm - 0.25) / 0.8);
    gy = mix(gy, mix(-0.12, 0.84, lift) * keep, up), gr = mix(gr, mix(0.40, 0.54, 1 - ramp(mm, 0.1, 0.6)) * keep, up), gh = mix(gh, mix(0.2, 0.74, lift) * keep, up);
    // Shape of the other forms, by weight.
    let y = c * 1.24 * hs + b * 0.46 + i * (1.098 + bob), z = c * 0.03, rx = c * 0.492 + b * 0.46 + i * 1.032 * grow, ry = c * 0.302 + b * 0.46 + i * 1.04 * grow, rz = c * 0.317 + b * 0.46 + i * 0.949 * grow;
    let shape = busy && F.from[0] < 0.5 && F.to !== 0 ? 1 : 0;
    if (shape) { // between two molten forms: overshoot as well
      let e = g; y = e[2] * 1.24 * hs + e[3] * 0.46 + e[4] * (1.098 + bob), z = e[2] * 0.03, rx = e[2] * 0.492 + e[3] * 0.46 + e[4] * 1.032 * grow, ry = e[2] * 0.302 + e[3] * 0.46 + e[4] * 1.04 * grow, rz = e[2] * 0.317 + e[3] * 0.46 + e[4] * 0.949 * grow;
      // a form that goes into the pool, or comes out of it, does so as a sinking or rising drop
      let w = clamp01(e[1]); y += w * 0.05, rx += w * 0.42, ry += w * 0.05, rz += w * 0.40;
    }
    let solidBall = ramp(mm, 0.05, 0.8), notPool = 1 - l;
    let over = busy && F.to !== 0 ? 1 + 0.10 * Math.sin(Math.PI * clamp01((F.p - 0.45) / 0.55)) : 1;
    let cy = mix(0.74 * keep, y, solidBall), ex = mix(0.6 * keep, rx * over, solidBall), ey = mix(0.66 * keep, ry * over, solidBall), ez = mix(0.5 * keep, rz * over, solidBall);
    if (!shape) gy = gy * l + cy * notPool, gr = gr * l + ex * notPool, gh = gh * l + ey * notPool;
    let gz = shape ? 0 : gr * 0 + (mix(gr / keep * 0.94, 0.42, up) * keep * l + ez * notPool);
    let stretch = 1 + jig * 0.9, girth = 1 / Math.sqrt(Math.max(0.4, stretch));

    // Shell: the finished skin of spring, ball and balloon. The melted statue lies exactly on it when it takes over.
    let done = full <= 0.0001 ? 1 : 0;
    if (done) gy = y, gz = rz;
    this.face.set(0, l >= 1 ? 0.07 : Math.max(0.06, done ? y : gy), done ? z : z * solidBall);
    rot(this.localRoll, 0, 0, 0.07 * i * Math.sin(s.t * 2.6)), b > 0 && this.localRoll.slerp(rot(q0, s.roll, 0, 0), clamp01(b));
    let show = done && !pouring && l < 0.999 ? 1 : TINY;
    if (busy && done) this.localRoll.multiply(rot(q0, 0, F.turn * 1.9 * (1 - smooth(F.p)) * calm, 0));
    put(J[K.shell], this.face, this.localRoll, few(rx * girth * show), few(ry * stretch * show), few(rz * girth * show));

    U.uFlow.value.set(full >= 0.9999 ? 0 : m, up, (l > 0.5 ? 0.35 * jig : F.turn * 1.7 * hump(mm)) * calm, calm * (busy ? hump(mm * 0.9) : 0));
    U.uGlob.value.set(0, gy, z * notPool * solidBall, l * up * 0.46 * thin);
    U.uGlobR.value.set(few((done ? rx : gr) * girth), few((done ? ry : gh) * stretch), few(gz * girth), keep);

    // Pool.
    let fluid = clamp01(f[1] * 1.6), swell = pouring ? 0 : l * mix(0.30 * hump(mm), 0.30 * hump((mm - 0.35) / 0.66), up) * (f[1] > 0.001 ? 1 : 0);
    if (shape && !pouring) swell = 0.32 * hump(clamp01(f[1]));
    let bulge = pouring ? 0 : ramp(f[1], 0.55, 1) * (0.185 + 0.02 * F.run) * (1 - 0.35 * jig), lean = 0.25 + 0.10 * F.run;
    U.uPuddle.value.set(F.R, few((0.118 - 0.012 * F.run) * smooth(F.R / 0.34)), F.run, swell);
    U.uHead.value.set(lean, bulge, 0.33, mix(0.56, 0.34, up));
    U.uDrop.value.set(Math.max(0.02, gy - 0.02), mix(0.62 - 0.3 * ramp(mm, 0.5, 1), 0.10, up), full > 0 ? l : 0, 0);
    U.uWaves.value.set(F.wave + 0.0040 * calm * F.run, F.clock, l * (1 - up) * hump((mm - 0.1) / 0.8) * (shape ? 0 : 1), calm * (0.85 + 0.75 * F.run + 5 * F.wave / 0.02 * 0.1));
    set(J[K.pool], 0, 0, 0, F.R > 0.012 ? 1 : TINY);

    // Eye: rides the head, then the front of the drop, then the bulge at the nose of the pool.
    let back = ramp(m, 0.12, 0.62);
    off.set(0, 0, 0.365).applyQuaternion(this.chest).add(this.now.head).multiplyScalar(keep);
    off.y -= keep * 0.5 * ramp(m, 0, 0.75) * (1 - 0.75 * up) * l;
    let front = gz * (0.87 + 0.05 * i);
    head.set(0, (0.17 * i) * notPool + gh * 0.30 * l, front).applyQuaternion(this.localRoll).add(glob.set(0, gy, z * notPool));
    sit.set(0, 0.118 + bulge * 0.72, lean + 0.235);
    let atNose = shape ? ramp(g[1], 0.35, 1) : l * ramp(mm, mix(0.5, 0.8, up), 0.98);
    head.y = Math.max(head.y, 0.17), head.lerp(sit, atNose), this.eye.copy(off).lerp(head, back);
    let faceSize = full * keep + 0.60 * f[1] + 0.776 * f[2] + 0.595 * f[3] + 1.035 * f[4];
    rot(q1, -0.30, 0, 0), this.eyeRotation.copy(this.localRoll).slerp(q1, atNose).slerp(this.chest, 1 - back);
    put(J[K.eye], this.eye, this.eyeRotation, faceSize * (pouring ? 0.55 : 1));
    put(J[K.brow], this.eye, this.eyeRotation, few(faceSize * (pouring ? 0 : ramp(m, 0.7, 1)) * (1 - 0.22 * l)));
    let blink = clamp01(v[9]), focus = v[10];
    J[K.top].copy(J[K.eye]).multiply(M.makeRotationX(-mix(1.052 - 0.28 * focus, -0.36, blink))), J[K.bottom].copy(J[K.eye]).multiply(M.makeRotationX(mix(1.24, 0.335, blink)));

    // Spring: a column that thins into wire while it winds.
    let coil = f[2], wound = coil >= 1 ? 1 : settle(clamp01((coil - 0.25) / 0.75)), body = ramp(coil, 0.12, 0.45);
    U.uCoil.value.x = mix(0.25, 1, wound), U.uCoil.value.y = mix(1.75, 1, smooth(wound));
    set(J[K.spring], 0, 0.002, 0, body, body ? Math.max(0.02, 0.9637 * gy - 0.048) : 0, body);

    // Grate: what is left above, and the threads through it.
    let prog = clamp01(s.pour?.prog || 0), land = s.pour?.land || 0, level = Math.max(0.023, s.pour?.top || 0.05), rad = pouring ? 0.69 * (1 - prog) + 1e-4 : TINY;
    set(J[K.reservoir], 0, level + 0.026, 0, rad, pouring ? 0.075 : TINY, rad);
    for (let k = 0; k < 5; k++) {
      let lower = Math.min(level, land ? 0.024 : 0.05 + 0.127 * k), thick = pouring ? (0.072 + 0.018 * Math.sin(9 * s.t + k * 2.17)) * (1 - 0.46 * prog) * (level > 0.31 ? 1 : 0.49) : TINY;
      set(J[K.threads + k], holes[k][0], lower, holes[k][1], thick, pouring ? level - lower : TINY, thick);
    }
    // Hands and feet bud out of the skin of the form they belong to.
    let bud2 = settle(clamp01((g[2] - 0.45) / 0.55)), bud4 = settle(clamp01((g[4] - 0.45) / 0.55));
    for (let k = 0; k < 2; k++) {
      let o = k ? 1 : -1, hand = pouring ? 0 : 0.604 * bud2 * (g[2] > 0.45 ? 1 : 0) + 0.428 * bud4 * (g[4] > 0.45 ? 1 : 0), flap = Math.sin(s.t * 3.94 + o) * 0.054 - (s.boost || 0) * 0.091;
      let out = mix(0.45, 1, Math.max(bud2, bud4));
      tmp.set(o * (c * 0.471 + i * 0.557) * out, (1.24 * hs - 0.097) * c + (0.763 + bob + flap) * i, (0.251 * c + 0.132 * i) * out);
      put(J[K.mitts + k], tmp, rot(q0, 0, -o * 0.44 * c, -o * 0.77 * c), few(hand));
      set(J[K.toes + k], 0.123 * o, gy - 0.81 * (g[4] > 0.45 ? Math.min(1, bud4) : 0), 0.024 + 0.061 * Math.sin(s.t * 3.6 + k * 3), g[4] > 0.45 ? bud4 : TINY);
    }
    // How liquid the skin looks, how much oxide has formed on it, and its temper colours.
    U.uCoil.value.z = Math.max(clamp01(m * 1.4) * (l > 0.5 ? 1 : busy ? 1 : 0.55), Math.min(1, Math.abs(jig) * 3)), U.uCoil.value.w = busy ? hump(F.p) : 0;
  };

  // Late beads: three drops that miss the pool, land beside it and roll in.
  KilnMotion.prototype.lateBead = function(k, out) {
    let F = this.flow;
    if (!F || F.to !== 1 || F.from[0] < 0.6 || this.forms[1] < 0.2) return 0;
    let t = F.since - 0.2 - 0.1 * k, a = [1.35, -1.9, 2.75][k], fallT = 0.17, u = t / fallT;
    if (t < 0 || t > 0.95) return 0;
    let r, y;
    if (u < 1) r = mix(0.36, 0.98, u), y = mix(0.44, 0.05, u * u) + 0.12 * u * (1 - u);
    else { let w = clamp01((t - fallT) / 0.62); r = mix(0.98, 0.60, w * w * (3 - 2 * w)), y = 0.052 + 0.05 * Math.max(0, Math.sin(14 * (t - fallT))) * Math.exp(-16 * (t - fallT)); if (w > 0.9 && F.wave < 0.006) F.wave = 0.006; }
    out.set(Math.sin(a) * r, y, Math.cos(a) * r);
    return [0.074, 0.058, 0.066][k] * (1 - ramp(t, 0.72, 0.82));
  };
}
