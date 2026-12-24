// Folded flight surfaces, courier and wind knots. Pieces with a common pivot
// share one mesh. All the paper uses the level's own front/back foil shader.
import { Group, Mesh, DoubleSide, Color } from '../lib.js';
import { facet, foilMaterial, join, tint } from './paint.js';
import { clamp, smooth, windKnots } from './trail.js';

const { PI, sin, cos, abs, max } = Math, TAU = PI * 2;
const silk = (tone, metal = 0.15, back = tone) =>
  ({ tone, back, metal, rough: 0.38, gild: 0.46 });
const viridian = silk([0.012, 0.31, 0.19], .25, [.012, .25, .185]);
const ink = silk([0.009, 0.034, 0.103], .19);
const turquoise = silk([0.055, 0.6, 0.48], .23);
const rice = silk([0.97, 0.79, 0.54]);
const vermilion = silk([0.69, 0.036, 0.012], .19);
const leaf = silk([1, 0.55, 0.08], .73);
const MINT = new Color(.37, 2.4, 1.46), GOLD = new Color(2.95, 1.62, .41);

function folds() {
  const parts = [];
  return {
    panel(tone, ...pts) { parts.push(tint(facet(pts, [pts.map((_, i) => i)]), tone)); },
    finish() { const g = join(parts); for (const p of parts) p.dispose(); return g; }
  };
}
const between = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];

// Pleats open from the shoulder in a broken swallowtail silhouette. The gold
// edge follows each fold in 3D, including the pointed tips.
function sail(side, small = false) {
  const { panel, finish } = folds();
  const root = [0, 0, 0];
  const edge = [
    [2.05, .33, .53], [1.93, .56, .11], [1.96, .23, -.32],
    [1.68, .43, -.55], [1.59, .13, -.94], [1.37, .31, -.88],
    [1.04, .09, -1.18], [.89, .21, -.92], [.47, .04, -1.28], [.29, .14, -.69]
  ].map(([x,y,z])=>[x*side,y,z]);
  for (let j = 0; j < edge.length-1; j++) {
    const a = edge[j], b = edge[j+1];
    const u = between(root, a, 0.82), v = between(root, b, 0.82);
    const mid = between(root, a, 0.92), end = between(root, b, 0.92);
    panel(small ? (j%2 ? rice : leaf) : (j%2 ? viridian : ink), root,u,v);
    panel(j%2 ? rice : leaf, u,mid,end,v);
    panel(small ? vermilion : j < 3 ? turquoise : vermilion, mid,a,b,end);
  }
  return finish();
}

function courierBody() {
  const { panel, finish } = folds();
  const tail = [0,.31,-1.86], beak = [0,.39,1.72], crown = [0,.74,1.10];
  for (const side of [-1,1]) {
    const a = [side*.43,.09,-.23], b = [side*.21,.04,.58], n = [side*.105,.47,1.16];
    panel(rice, a,tail,[0,.33,.28],b);
    panel(viridian, a,b,[0,-.23,.07],tail);
    panel(rice, b,[0,.33,.28],crown,n);
    panel(leaf, b,n,[0,.36,.96]);
    panel(vermilion, n,crown,beak);
    panel(ink, [side*.124,.52,1.155], [side*.11,.59,1.13], [side*.095,.53,1.27]);
    panel(vermilion, tail,a,[side*.22,.1,-1.35]);
  }
  return finish();
}

// A wind knot is an octagonal accordion frame with a small red tie. Its
// middle stays completely open, even when the camera looks straight through.
function knot() {
  const { panel, finish } = folds();
  const v = (i, r, z=0) => [r*sin(i*TAU/16), r*cos(i*TAU/16), z];
  for (let i=0; i<16; i++) {
    const j=i+1, a=v(i,1.28), b=v(j,1.28), c=v(i,1.43,i%2 ? .095 : -.095),
      d=v(j,1.43,i%2 ? -.095 : .095);
    panel(leaf,a,b,d); panel(i%2 ? rice : leaf,a,c,d);
    panel(i%2 ? viridian : leaf,c,d,v(j,1.51),v(i,1.51));
    if (i%2===0) panel(vermilion,c,v(i+.33,1.48),v(i,1.66),v(i-.33,1.48));
  }
  for (const k of [-1,1]) {
    const a=[k*.04,1.44,0], b=[k*.59,1.77,.045], c=[k*.27,1.44,.13];
    panel(vermilion,a,b,c);
    panel(leaf,c,b,[k*.71,1.61,.02]);
    panel(ink,[k*.08,1.43,0],[k*.32,1.43,0],[k*.26,1.16,0]);
  }
  return finish();
}

function rosette() {
  const { panel, finish } = folds();
  const v = (i,r,y=0) => [r*sin(i*TAU/10), y, r*cos(i*TAU/10)];
  for (let i=0;i<10;i++) {
    const stem=v(i,.29), l=v(i-.31,.71), h=v(i,.74,.14), r=v(i+.31,.71), tip=v(i,1,.07);
    panel(i%2 ? viridian : vermilion,stem,l,h);
    panel(i%2 ? turquoise : rice,stem,h,r);
    panel(leaf,l,h,tip); panel(i%2 ? rice : leaf,h,tip,r);
  }
  return finish();
}

export function paperFlight(scene, paint, fx, touch, tear, ring, flat) {
  const material = () => foilMaterial(paint, { vertexColors:true, side:DoubleSide, glowColor:[.87,.61,.21] });
  const wings = material(), gild = material(), mail = material();
  const mesh = (parent,geo,mat) => { const m=new Mesh(geo,mat); parent.add(m); return m; };
  const plane = new Group(), bird = new Group();
  scene.add(plane,bird);
  const glider = [-1,1].map(k=>mesh(plane,sail(k),wings));
  mesh(bird,courierBody(),mail);
  const feathers = [-1,1].map(k=>mesh(bird,sail(k,true),mail));
  const seals = mesh(scene,rosette(),gild), geo = knot();
  const loops = windKnots.map(q=>{
    const m=mesh(scene,geo,gild);
    m.position.set(q.x,q.y,-q.s); m.rotation.y=q.yaw;
    return m;
  });
  const aim=mesh(scene,flat,ring([.24,2.75,1.65]));
  const wake=mesh(scene,flat,ring([3.1,1.85,.55]));
  const diveCue=mesh(scene,flat,ring([1.1,2.3,1.6]));
  let openness=0, target=null, sampled=-9;
  function effect(name,p,d) {
    if (name==='paperGlide' || name==='paperDive' || name==='paperCast') {
      const hot=name==='paperDive' && d.charged;
      fx.ring(p.x,p.y+.44,-p.s,hot? GOLD:MINT,2.3,.36);
      tear(p.x,p.y+.62,-p.s,touch?3:5,2.3,.16,.62,.42);
    } else if (name==='paperStamp' || name==='paperBoost') {
      const stamp=name==='paperStamp';
      const r=stamp? d.r:1.6;
      if (!stamp) fx.ring(d.x,d.y+.09,-d.s,GOLD,r*1.68,.38);
      tear(d.x,d.y+.1,-d.s,touch?4:7,stamp?4.7:3.1,.26,r*.8,.3);
      fx.burst(d.x,d.y+.18,-d.s,touch?5:8,4.1,.39,.11,2.3,1.2,.30,{up:2,drag:3.2});
    } else if (name==='paperHit' || name==='paperCatch') {
      const hit=name==='paperHit', q=hit?d:p;
      fx.burst(q.x,q.y+(hit?0:.88),-q.s,touch?6:10,2.8,.43,.13,.38,2.5,1.62,{up:1,drag:2.7});
    }
  }
  function frame(p,dt,pos,cam) {
    const t=p.t, g=p.glide, d=p.dive, c=p.crane, seal=p.stamp;
    const active=p.owned && !p.won && (p.mode==='run' || p.mode==='ride');
    openness+=((g || d ? 1:0)-openness)*-Math.expm1(-dt*(g?21:31));
    plane.visible=active && openness>.02;
    if (plane.visible) {
      const bank=g?.bank || 0, push=g?.burst || 0, fold=d ? smooth((t-d.at)*11):0;
      plane.position.set(pos.x,pos.y+.83,pos.z);
      plane.rotation.set(.08-.22*push,p.yaw,bank*.57,'YXZ');
      plane.scale.setScalar(openness);
      wings.own.uGlow.value=(g?.charged || d?.charged ? .2:.045)+.42*push;
      for(let i=0;i<2;i++){
        const k=i?1:-1, m=glider[i], flap=sin(t*8.2)*.055 + .42*push;
        m.position.set(k*(.44-.18*fold),.04,-.11);
        m.rotation.set(-.05,k*(1.22*(1-openness)+.45*fold),k*(flap+fold*1.06),'YZX');
        if (!touch && g && Math.random()<dt*12) {
          const a=p.yaw, off=k*2.18;
          fx.emit(pos.x+cos(a)*off,pos.y+1.05,pos.z-sin(a)*off,-p.vx*.16,.19,p.vs*.16,
            .43,.075,g.charged?3:.4,1.92,g.charged ? .5 : 1.3,{drag:2});
        }
      }
    }
    // A radial footprint previews a dive only where a real surface exists.
    diveCue.visible=false;
    if (active && g && !p.boss) {
      const ground=p.stampPage();
      if(ground && p.y-ground.y>.25 && p.y-ground.y<8) {
        diveCue.visible=true; diveCue.position.set(p.x,ground.y+.055,-p.s);
        diveCue.scale.setScalar(g.charged?4.3:2.87);
        diveCue.material.uniforms.uA.value=.23+.09*sin(t*8);
      }
    }
    bird.visible=active && !!c;
    if (bird.visible) {
      const u=c.t/c.T, up=sin(PI*u*7), k=smooth(u*10)*smooth((1-u)*10);
      bird.position.set(c.x,c.y,-c.s);
      bird.rotation.set(.12*sin(TAU*u),c.yaw,-.25*cos(TAU*u),'YXZ');
      bird.scale.setScalar((p.boss ? .5 : .43)*max(.06,k));
      feathers[0].rotation.z=-(.31+.47*up);
      feathers[1].rotation.z=.31+.47*up;
      mail.own.uGlow.value=.1+.16*sin(u*PI);
      if (Math.random()<dt*(touch?20:34)) fx.emit(c.x,c.y,-c.s,0,.22,0,.36,.115,3,1.75,.42,{drag:3});
    }
    seals.visible=wake.visible=!!seal && active;
    if(seals.visible) {
      const u=clamp((t-seal.at)/.52), radius=seal.r*(.27+.73*smooth(u*2.5));
      seals.position.set(seal.x,seal.y+.07,-seal.s);
      seals.rotation.y=u*.52;
      seals.scale.set(radius*.85,1+u*1.3,radius*.85).multiplyScalar(1-smooth((u-.42)/.58));
      wake.position.copy(seals.position); wake.scale.setScalar(radius*1.08);
      wake.material.uniforms.uA.value=.45*(1-u);
    }
    gild.own.uGlow.value=.14+.08*sin(t*4.8);
    for (let i=0;i<windKnots.length;i++) {
      const q=windKnots[i], m=loops[i], delta=t-p.knots[i];
      m.visible=active && !p.boss && delta>1.92 && abs(q.s-p.s)<34 && abs(q.y-p.y)<12 &&
        (q.pop==null || p.pops[q.pop]>.73);
      if(!m.visible) continue;
      // A missed loop behind the player folds away. A camera orbit must
      // never place the opaque gold frame across Kiln's silhouette.
      if (cam) {
        const dx=cam.position.x-q.x, dy=cam.position.y-q.y, dz=cam.position.z+q.s;
        const tx=pos.x-q.x, tz=pos.z+q.s;
        const distance=dx*dx+dy*dy+dz*dz, behind=tx*(dx-tx)+tz*(dz-tz);
        if (distance<7.6 || (behind<0 && tx*tx+tz*tz<63)) {m.visible=false;continue;}
      }
      m.scale.setScalar(smooth((delta-1.92)*2)*smooth((34-abs(q.s-p.s))/6));
      m.rotation.z=.05*sin(t*2.8+i); m.position.y=q.y+.052*sin(t*3.8+i);
    }
    aim.visible=false;
    if(active && !p.boss && !p.crane && p.ground && p.guardT>0){
      if(t-sampled>.064 || t<sampled){sampled=t;target=p.craneAim();}
      if(target){
        aim.visible=true;
        aim.position.set(target.x,target.y-.28,-target.s);
        aim.scale.setScalar(1.37+.14*sin(t*14));
      }
    } else sampled=-9;
  }
  return {effect,frame};
}
