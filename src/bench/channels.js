// A single centreline drives the visible metal, the travelling sparks and
// Kiln's steering. Arc length keeps the speed even in the tighter bends.
import { CatmullRomCurve3, Vector3 } from '../lib.js';
import { RIVER, WORLDS } from './layout.js';
import { clamp, mix } from './kit.js';

const { abs, hypot, sign, min, max } = Math;
export const SHELF_LANE = 67.10;

function path(id, pts, n) {
  const c = new CatmullRomCurve3(pts.map(p => new Vector3(p[0], p[2], -p[1])));
  const line = [];
  line.id = id;
  let L = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPoint(u), t = c.getTangent(u);
    const f = u * (pts.length - 1), k = min(pts.length - 2, Math.floor(f));
    const w = mix(pts[k][3], pts[k + 1][3], f - k);
    const l = hypot(t.x, t.z) || 1;
    if (i) L += hypot(p.x - line[i-1].x, p.z - line[i-1].z);
    line.push({ x:p.x, y:p.y, z:p.z, nx:-t.z/l, nz:t.x/l, w, L });
  }
  line.total = L;
  line.lift = id === 0 || id === -1 ? .028 : .038;
  return line;
}

export const spine = path(0, [[0,-4.03,0,1.38],...RIVER.map(([x,s,w])=>[x,s,0,w])], 130);
export const shelf = path(-1, [[-39,SHELF_LANE,12,.73],[0,SHELF_LANE,12,.81],[39,SHELF_LANE,12,.73]], 72);
const atS = s => spine.reduce((a,b) => abs(-b.z-s)<abs(-a.z-s) ? b : a);
export const forks = WORLDS.slice(0,6).map(w => {
  const p = atS(w.ms-7.4), e = sign(w.mx-p.x);
  const line = path(w.n, [[p.x,-p.z,0,.38],[p.x+e*2,-p.z+2.4,0,.89],
    [mix(p.x,w.mx,.64),w.ms-1.75,0,.94],[w.mx,w.ms,0,1]], 28);
  line.side = e;
  line.start = p.L;
  return line;
});
// The last right fork throws him onto the scarlet pincushion.
const p = atS(53.6);
export const lift = path(11, [[p.x,-p.z,0,.35],[p.x+2,-p.z+2.6,0,.85],[6.7,58.6,0,.94],[9,61.5,0,.99]], 30);
lift.side=1; lift.start=p.L; forks.push(lift);
const taps=WORLDS.slice(6).map(w=>path(w.n,[[w.mx,SHELF_LANE,12,.66],[w.mx,w.ms,12,.87]],5));
export const channels=[spine,...forks,shelf,...taps];

export function along(line,d,out={}) {
  d=clamp(d,0,line.total);
  let a=0, b=line.length-1;
  while (b-a>1) { const m=(a+b)>>1; if(line[m].L<d)a=m; else b=m; }
  const p=line[a], q=line[b], u=(d-p.L)/(q.L-p.L||1);
  out.x=mix(p.x,q.x,u); out.s=-mix(p.z,q.z,u); out.y=p.y;
  out.nx=mix(p.nx,q.nx,u); out.ns=-mix(p.nz,q.nz,u);
  out.w=mix(p.w,q.w,u);
  return out;
}

// Find the closest segment, projecting once onto it. No per-step allocations.
const sample={}, alt={}, dest={};
function project(g,x,s,r) {
  let best=Infinity;
  for(let i=1;i<g.length;i++){
    const a=g[i-1], b=g[i], X=x-a.x, S=s+a.z;
    if (abs(S)>4 || abs(X)>4) continue;
    const dx=b.x-a.x, ds=a.z-b.z;
    const k=clamp((X*dx+S*ds)/(dx*dx+ds*ds||1));
    const u=X-k*dx,v=S-k*ds,d=u*u+v*v;
    if(d<best){best=d; r.L=mix(a.L,b.L,k); r.w=mix(a.w,b.w,k);}
  }
  r.d=Math.sqrt(best);
  return r.d<=r.w+.40;
}
function deckFlow(p,input) {
  const {x,s}=p;
  let g=p.lane || spine;
  if (g===shelf || g[0].y===12) g=spine;
  if (!project(g,x,s,sample)) {
    g=null;
    if(project(spine,x,s,sample))g=spine;
    else for(const b of forks) {
      if(s < -b[0].z-2 || s > -b[b.length - 1].z+2)continue;
      if(project(b,x,s,sample)){g=b;break;}
    }
    if(!g) return null;
  }
  // Returning along a branch releases it at its mouth.
  if (g!==spine && sample.L < .65 && input.s<-.1 && project(spine,x,s,alt)) {
    g=spine; sample.L=alt.L;
  }
  if(g===spine){
    // The fork is a deliberate lateral input. Holding straight always
    // continues downstream, even when the wood winds beneath the camera.
    const lateral=input.side ?? input.x, inFront=Math.cos(input.look||0)>.72;
    const lean=inFront && (input.forward??input.s)>-.1 ? lateral : input.x;
    for(const b of forks){
      const d=sample.L-b.start;
      if(d < -1.25 || d > 3.3 || b.side*lean < .36 || b.side*input.x < .15)continue;
      if (!project(b,x,s,alt) && (d < -.7 || d > 2.75))continue;
      g=b; sample.L=max(alt.d<1.5?alt.L:0, d*.6); break;
    }
  }
  return g;
}

export function current(p,input,speed) {
  const upper=p.ground?.id==='shelf';
  if ((!upper && p.ground?.id!=='bench') || (p.form!==1 && p.form!==3) || p.freeFlow>0) {
    p.lane=null; return false;
  }
  let g=null;
  if (upper) {
    if(p.lane?.[0].y===12 && p.lane!==shelf && input.s>0 && project(p.lane,p.x,p.s,sample))g=p.lane;
    if(!g && project(shelf,p.x,p.s,sample)){
      g=shelf;
      // Carry a held diagonal through the bounce. Lean forward more than
      // sideways to leave the rail, so the first stop is never automatic.
      if (input.s>.32 && input.s>abs(input.x)*1.05) for(const b of taps){
        if(abs(b[0].x-p.x)<1.8){g=b;sample.L=0;break;}
      }
    }
  } else g=deckFlow(p,input);
  p.lane=g;
  if(!g)return false;
  p.laneL=sample.L;
  if(speed<.14){p.driftX=p.driftS=0;return true;}
  let direction;
  if(g===spine) {
    direction=sign(input.s);
    if(abs(input.s)<.16 && abs(input.x)>.4 || sample.L>=g.total-.15 && direction>0) {
      p.lane=null; return false;
    }
  } else if(g===shelf){
    if(abs(input.x)<.18 || (abs(input.s)>.78 && abs(input.x)<.35)){p.lane=null;return false;}
    direction=sign(input.x);
  } else if(upper)direction=1;
  else direction=input.s<-.25 || (input.x*g.side<-.35 && input.s<.18) ? -1 : 1;
  const reach=g===shelf?1.85:1.75;
  along(g,sample.L+direction*reach,dest);
  const dx=dest.x-p.x, ds=dest.s-p.s, dist=hypot(dx,ds);
  const rate=g===spine ? 15.2 : g===shelf ? 14 : 13.6;
  const v=min(rate*min(1,speed*1.24),dist*11)/max(.001,dist);
  p.driftX=dx*v; p.driftS=ds*v;
  if (g===lift && direction>0 && sample.L>g.total-5.7) p.hopToPin();
  return true;
}

// Naming only the approaching pair keeps the table free of floating labels.
export function forkHint(s) {
  for(let i=0;i<6;i+=2){
    const a=forks[i], b=forks[i+1];
    if (s >= -a[0].z-8 && s <= -b[0].z+3.2)
      return '‹ '+WORLDS[i].name+'   ·   '+WORLDS[i+1].name+' ›';
  }
  return s>45?'Upper shelf  ›  Red pincushion':'';
}
