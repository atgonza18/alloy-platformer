// One bounded draw, shared by all of Tolliver's signals. Positions come from
// collision shapes and the animated end of the trunk. Nothing simulates here.
import { Mesh, BufferAttribute, BufferGeometry, ShaderMaterial, DoubleSide, DynamicDrawUsage } from '../lib.js';
import { bend, BEND } from './bend.js';
const { max, min, cos, sin, hypot, PI, abs } = Math;
const ice = [.07, 1.94, 2.45], gold = [2.65, 1.05, .1], red = [2.95, .113, .036], rose = [2.4, .2, .45];
const capacity = 64;
const vertex = BEND + `
attribute vec4 dye;
attribute vec3 setting;
varying vec2 vU;
varying vec4 vC;
varying vec3 vK;
void main() {
  vU = uv;
  vC = dye;
  vK = setting;
  gl_Position = projectionMatrix * viewMatrix * vec4(bent(position), 1.);
}`;
const fragment = `
uniform float clock9;
varying vec2 vU;
varying vec4 vC;
varying vec3 vK;
float line9(float x, float w, float f) {return 1. - smoothstep(max(0.,w-f),w+f,abs(x));}
void main(){
  vec3 rgb = vC.rgb;
  float a = 0., x = abs(vU.x), y = vU.y, time9 = clock9, k = vK.x, hot = vK.y;
  if(vC.a < .5) {
    // Danger zone has an unbroken edge, directional chevrons and a tell
    // that fills toward the centre. Never depend solely on a colour change.
    float f = clamp(fwidth(x), .009, .09);
    float rail = line9(x-.94,.032,f);
    float saw = abs(fract(y + x*.46 - time9 * (.58 + hot*1.5)) - .5);
    float chevron = line9(saw,.062, .042)*(1.-smoothstep(.56,.92,x));
    float fill = smoothstep(.96-k,.99-k,x);
    float light9 = rail + chevron * (.37+.44*k);
    a = (.11 + fill*.24 + .6*light9 + .14*hot) * (1. - smoothstep(.97,1.,x));
    rgb = mix(rgb*.37, rgb, min(1.,light9+.27*k));
    rgb += vec3(1.8,1.12,.55)*hot*(rail + chevron*.75);
  } else if(vC.a < 1.5) {
    // The face of a pressure gauge, including an elapsed arc and a set
    // of inward teeth. The same language calls out a tap, a swap or a jump.
    float r = length(vU);
    if (r>1.) discard;
    float f = clamp(fwidth(r),.009,.068);
    float angle = atan(vU.x, vU.y + .0001)/6.2831853 + .5;
    float tick = abs(fract(angle*20.+.5)-.5);
    float major = abs(fract(angle*4.+.5)-.5);
    float marks = line9(tick,.11,.065)*line9(r-.895,.046,f);
    float teeth = line9(r - .54 - major*.90,.048,f) * (1.-smoothstep(.12,.18,major));
    float dial = line9(r-.783,.029+hot*.018,f);
    float sweep = line9(r-.695,.045,f) * (1.-smoothstep(k-.01,k+.01,angle)) * step(.002,k);
    float haze = max(0.,1.-abs(r-.73)*4.);
    a = dial*.92 + marks*.64 + sweep*.90 + .7*teeth + haze*.29 + (1.-smoothstep(.2,.8,r))*.14*hot;
    rgb *= .63 + .32*dial + .28*sweep + .24*hot;
    rgb += vec3(1.,.86,.53)*sweep*.4;
  } else if(vC.a < 2.5) {
    // A double pulse travels along a tension line.
    float f = abs(fract(y - time9*(1.3+hot*2.8)) - .5);
    float run = line9(f,.12,.05);
    float line = line9(x,.12+run*.18,.095), fall = max(0.,1.-x);
    a = (.48+.35*k)*line + fall*fall*.55 + run*.3*fall;
    rgb = rgb*(.7 + .4*run) + (.23+.55*run)*line;
  } else if (vC.a < 3.5) {
    float r = length(vU), f = clamp(fwidth(r),.012,.068);
    a = line9(r-.81,.016+.04*k,f) + .46*line9(r-.68,.015,f) + .28*line9(r-.77,.20,f);
  } else {
    vec2 q = vec2(vU.x, vU.y + .09);
    q.y -= sqrt(abs(q.x))*.59;
    float d = length(q*vec2(1.,1.09)) - .51;
    a = (.24 + .44*hot) * (1. - smoothstep(-.02,.02,d)) + line9(d,.032,.02);
  }
  a = clamp(a*vK.z,0.,1.);
  if(a < .014) discard;
  gl_FragColor = vec4(rgb, a);
}`;

export function pressure(group, C, touch) {
  const geometry = new BufferGeometry();
  function attribute(name, size) {
    const attr = new BufferAttribute(new Float32Array(capacity * 4 * size), size).setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, attr);
    return attr;
  }
  const pos = attribute('position', 3), uv = attribute('uv', 2), dye = attribute('dye', 4), settings = attribute('setting', 3);
  const indices = [];
  for (let j=0; j<capacity*4; j+=4) indices.push(j,j+1,j+2,j,j+2,j+3);
  geometry.setIndex(indices);
  const clock9 = { value: 0 };
  const material = new ShaderMaterial({ uniforms: { uBend: bend, clock9 }, vertexShader: vertex,
    fragmentShader: fragment, transparent: true, depthWrite: false, side: DoubleSide });
  material.forceSinglePass = true;
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 4;
  mesh.name = 'Tolliver • pressure circuit';
  group.add(mesh);
  let count, nextMist = 0, previous = 0;
  function quad(x, y, s, X, Y, S, dx, ds, type, col, k, hot, alpha, a=-1, b=1) {
    if (count >= capacity) return;
    const i = count++ * 4;
    pos.setXYZ(i, x-dx,y,-s+ds);
    pos.setXYZ(i+1, x+dx,y,-s-ds);
    pos.setXYZ(i+2, X+dx,Y,-S-ds);
    pos.setXYZ(i+3, X-dx,Y,-S+ds);
    uv.setXY(i,-1,a); uv.setXY(i+1,1,a); uv.setXY(i+2,1,b); uv.setXY(i+3,-1,b);
    for (let j=i; j<i+4; j++) {
      dye.setXYZW(j,col[0],col[1],col[2],type);
      settings.setXYZ(j,k,hot,alpha);
    }
  }
  function seal(q, dy, radius, col, progress=0, active=0, alpha=1, type=1) {
    const { x, y, s } = q;
    quad(x,y+dy,s-radius,x,y+dy,s+radius,radius,0,type,col,progress,active,alpha);
  }
  // Short segmented arcs follow heave and bend. Space the wavelets in metres.
  function wire(x,y,s, X,Y,S, col, lift, width, hot, strength) {
    const ax = X-x, az = S-s, d = max(.01,hypot(ax,az)), n = touch ? 6 : 10;
    const h = d / 3, dx = az/d*width, ds = -ax/d*width;
    for (let i=0; i<n; i++) {
      const k=i/n, v=(i+1)/n;
      quad(x+ax*k,y+(Y-y)*k+4*lift*k*(1-k),s+az*k, x+ax*v,y+(Y-y)*v+4*lift*v*(1-v),s+az*v,
        dx,ds,2,col,.95,hot,strength,k*h,v*h);
    }
  }
  // Use the locomotive's existing lit vapour pool. No new sprite emitters.
  function lane(p,c,w,emit) {
    const x=w.kind==='bar' ? w.x-w.len/2 : w.x, s=w.s, hx=w.hx, hs=w.hs;
    const Y=w.y+.075 + (w.kind==='bar' ? p.tolliver.heave : 0);
    quad(x,Y,s,x+hx*w.len,Y,s+hs*w.len,hs*w.w/2,-hx*w.w/2,0,red,w.tell,w.on,.94,0,w.len/2.75);
    if (w.on>.1 && emit) {
      const n = w.kind === 'bar' ? 2 : touch ? 3 : 5;
      for (let j=0;j<n;j++) {
        const a = (j+.6+.27*sin(p.t*23+j*3))*w.len/n;
        const b = w.w * .34 * sin(j*3.1+p.t*19+w.x);
        c.fx.puff(x+a*hx+hs*b,Y+.54,s*-1-a*hs+hx*b, hx*4, 1.85, -hs*4,
          .57+.29*abs(b), .55, { a:.79*w.on });
      }
    }
  }
  return function renderPressure(p,c) {
    const t = p.tolliver, r = t.relay, now = p.t, u = t.heave + .095;
    mesh.visible = false;
    count = 0;
    if (!r || !p.boss || p.won) return;
    if (now<previous) nextMist = now;
    previous = clock9.value = now;
    const emit = now >= nextMist;
    if (emit) nextMist = now + (touch ? .108 : .073);
    for (const w of p.steam) lane(p,c,w,emit);
    if (p.act === 1) {
      const B = p.brakes;
      for (const b of B) {
        if (!b.on && !r.surge) continue;
        const aimed = r.lock && r.target===b.i, caught = aimed && r.source===r.target;
        const col = aimed && !caught ? red : b.i===r.source ? ice : gold;
        seal(b,.12,2.23,col, aimed ? r.warning : b.k, aimed ? 1 : .28, .92);
        if (aimed) seal(b,.13,2.3+1.8*(1-r.warning), col,r.warning,1,.77,3);
      }
      if (r.source>=0 && !r.lock) {
        const a=B[r.source], b=B[1-r.source];
        wire(a.x,a.y+.53,a.s,b.x,b.y+.53,b.s,ice,.85,.15,0,.75);
      }
      if (r.target>=0 && (r.lock || r.surge>0)) {
        const q = B[r.target], captured = r.lock ? r.target===r.source : !r.missed;
        const col=captured?ice:red, f=r.lock?r.warning:r.surge;
        const m=c.mouth;
        wire(m.x,m.y,-m.z,q.x,q.y+.66,q.s,col,.3,r.lock?.20+.15*f:.27+.53*f,f,r.lock?.94:f);
        if (r.lock && captured) {
          const b=B[1-r.target];
          wire(q.x,q.y+.45,q.s,b.x,b.y+.45,b.s,ice,.56,.23,f,.91);
        }
        if (!r.lock && emit && f>.2) for(let j=0;j<(touch?4:8);j++) {
          const a=j*2.4+now, v=3+4*f;
          c.fx.puff(q.x,q.y+.24,-q.s,cos(a)*v,2+f*3,sin(a)*v,1.36,.65,{a:.88});
          c.fx.spit(q.x,q.y+.4,-q.s, cos(a)*8,6+f*5,sin(a)*8,.58);
        }
      }
      if (r.surge>0) for (const b of B) if (!r.missed || b.i===r.target)
        seal(b,.16,2.2+4.8*(1-r.surge),r.missed?red:gold,r.surge,0,r.surge,3);
    } else if (p.act===2) {
      if (t.state==='climb') {
        for(const q of C.ears) if (p.s<C.front+11) seal(q,.26,1.88,gold,.45,.35,.8);
        for (const v of p.valves) {
          if (!v.on && !v.open) continue;
          const pinned = v.i===r.source;
          seal(v,u,1.53,v.open||pinned?ice:gold,v.k,1,v.open?.37:.96);
          if (v.open && emit && r.surge>.36)
            c.fx.puff(v.x,v.y+.8,-v.s,0,4.9,1,.76,.73,{a:.76});
        }
        if (r.source>0) {
          const a=p.valves[r.source], b=p.valves[3-r.source];
          wire(a.x,a.y+u+.85,a.s,b.x,b.y+u+.85,b.s,ice,.56,.165,.3,.96);
        }
        if (r.stage==='tickle') {
          seal(p.tickle,u+.06,1.86,gold,t.tick,1);
          seal(p.tickle,u+.08,1.38,rose,.8,.65,.78,4);
        }
        if (t.hump) {
          const h=t.hump, y=C.y+7+u+h.k*.75;
          quad(C.x-2.96,y,h.s,C.x+2.96,y,h.s,0,.61,0,gold,h.tell,h.k,.8,0,4);
        }
      }
    } else if (p.act===3 || t.state==='slide') {
      const W=p.wheels, z=C.piston;
      for (const w of W) {
        const held=r.source===w.i, hot=r.warning>0&&r.lastSide===w.i;
        const col=hot?red:held?ice:gold;
        const target=r.target<0 || r.target===w.i;
        seal(w,u,1.95,col, hot ? r.warning : min(w.w*.17,1),target?1:.3,r.stage==='wheels'?.79:.36);
        if (w.w>2 && emit) {
          const a=w.a*1.2, x=cos(a), s=sin(a);
          c.fx.spit(w.x+1.15*x,w.y+1.16+u,-w.s+s*1.15, -s*4, 1.5, x*4, .41);
        }
        if (r.charges || r.source===w.i) wire(w.x,w.y+.9+u,w.s,z.x,z.y+u+.15,z.s,
          col,.35,.14+.13*r.surge,r.surge,.78);
      }
      const armed=r.stage==='piston';
      seal(z,u+.14,2.10,armed?gold:ice,p.wheelK,armed?1:0,armed?.65:.27);
      if (armed) {
        const phase=now*1.38%1;
        seal(z,u+.38,2.23+phase*.89,gold,1,1,1-phase,3);
      }
      if (r.surge>0) seal(z,u+.18,1.6+(1-r.surge)*6,gold,r.surge,0,r.surge,3);
    } else if(t.state==='hug') {
      const pulse=.5+.5*sin(now*5);
      seal(C.hug,u+.13,2.2+pulse*.28,rose,0,pulse,.97,4);
    }
    if(count) {
      for (const a of [pos,uv,dye,settings]) {
        a.clearUpdateRanges?.();
        a.addUpdateRange?.(0,count*4*a.itemSize);
        a.needsUpdate = true;
      }
      geometry.setDrawRange(0,count*6);
      mesh.visible=true;
    }
  };
}
