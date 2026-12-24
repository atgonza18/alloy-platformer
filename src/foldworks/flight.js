// Pleat's folded guidance. One dynamic mesh made of real triangles: birds,
// a held dart, raised paper edges, the post marks and the rescue flock.
// Coordinates are arena-space metres. No texture uploads or point lights.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, DynamicDrawUsage, DoubleSide } from '../lib.js';
import { END, court, clamp, smooth } from './trail.js';
import { drafts } from './pleat.js';
const { sin,cos,PI,hypot,max,min }=Math, TAU=2*PI;
const jade=[.065,1.53,1.06], silk=[1.62,1.21,.74], gold=[2.57,1.18,.156],
      vermilion=[.67,.037,.04], rose=[1.02,.096,.059], ink=[.03,.045,.14], white=[2.05,2.22,1.9];
const CAP=3600;
const floor=court.y+.114;
const at=(q,r,a,y=floor)=>[q.x+r*cos(a),y,q.s+r*sin(a)];
const shader={
  vertexShader:`attribute vec4 dye;
    varying vec4 vDye;
    void main(){
      vDye=dye;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`varying vec4 vDye;
    void main(){gl_FragColor=vDye;}`,
  transparent:true,depthWrite:false,side:DoubleSide
};
export function flight(group) {
  const g=new BufferGeometry();
  const P=new BufferAttribute(new Float32Array(CAP*3),3).setUsage(DynamicDrawUsage);
  const C=new BufferAttribute(new Float32Array(CAP*4),4).setUsage(DynamicDrawUsage);
  g.setAttribute('position',P);g.setAttribute('dye',C);
  const mesh=new Mesh(g,new ShaderMaterial(shader));
  mesh.material.forceSinglePass=true;
  mesh.frustumCulled=mesh.visible=false;
  mesh.renderOrder=4;
  mesh.name='Pleat • folded signals';
  group.add(mesh);
  let n=0;
  function v(p,c,a) {
    P.setXYZ(n,p[0],p[1],-p[2]);
    C.setXYZW(n,c[0],c[1],c[2],a);n++;
  }
  function tri(a,b,c,col,f=1) {
    if(n+3>CAP) return;
    v(a,col,f);v(b,col,f);v(c,col,f);
  }
  function quad(a,b,c,d,col,f=1) {
    tri(a,b,c,col,f);tri(a,c,d,col,f);
  }
  function rim(q,r,w,col,alpha,y=floor,turn=0,fill=1,segments=32) {
    for(let i=0;i<segments*fill;i++) {
      const a=turn+i/segments*TAU,b=a+TAU/segments;
      quad(at(q,r,a,y),at(q,r+w,a,y),at(q,r+w,b,y),at(q,r,b,y),col,alpha);
    }
  }
  function blossom(q,r,t,color,k,alpha=1) {
    const y=floor+.012;
    // A seal cut from eight folded petals. Half the petal reflects gold.
    for(let i=0;i<8;i++) {
      const a=i*PI/4+t*.31, b=at(q,r*.76,a,y), end=at(q,r*(1.11+.04*sin(t*3)),a,y+.09);
      tri(b,at(q,r*.915,a-.135,y),end,color,.84*alpha);
      tri(b,end,at(q,r*.915,a+.135,y),silk,.75*alpha);
    }
    rim(q,r*.76,.035,color,.92*alpha,y);
    rim(q,r*.62,.068,color,.80*alpha,y,PI*.5,k);
  }
  // Physical folded neck, bill, forked tail and two independent wing planes.
  function bird(x,y,s,size,t,turn,col,alpha=1) {
    const cs=cos(turn),sn=sin(turn);
    function pt(a,b,d) {
      return [x+(cs*a-sn*d)*size,y+b*size,s+(sn*a+cs*d)*size];
    }
    const root=pt(0,0,.36), keel=pt(0,-.28,-.16), spine=pt(0,.18,-.3),
          crown=pt(0,.85,.56), bill=pt(0,.63,.92);
    for(const d of [-1,1]) {
      const side=pt(d*.24,-.05,-.21), neck=pt(d*.09,.72,.48);
      const flap=sin(t*8+d*.21), tip=pt(d*1.1,.43+.49*flap,-.54-.08*flap);
      tri(spine,side,pt(d*.18,.26,-1.04),gold,alpha);
      tri(keel,side,root,ink,alpha);
      tri(side,spine,root,silk,alpha);
      tri(root,neck,crown,white,alpha);
      tri(root,neck,side,col,alpha);
      tri(neck,crown,bill,gold,alpha);
      tri(root,side,tip,col,alpha);
      tri(side,pt(d*.74,.26+.34*flap,-.87),tip,silk,alpha);
      tri(root,pt(d*.78,.26+.32*flap,-.12),tip,white,alpha);
    }
  }
  function arrow(p,q,col,t) {
    const x=q.x-p.x,z=q.s-p.s,L=hypot(x,z);
    if(L<2.01) return;
    const at9=(u,side)=>[p.x+u*x-side*z/L,floor+.045,p.s+u*z+side*x/L];
    const m=min(8,Math.floor(L*.94));
    for(let i=0;i<m;i++) {
      const u=(i+t*.95%1)/m,alpha=.81*sin(PI*u);
      const a=at9(u-.17/L,0),b=at9(u+.19/L,0);
      tri(a,b,at9(u-.21/L,.28),col,alpha);
      tri(a,b,at9(u-.21/L,-.28),silk,alpha);
    }
  }
  function ribbon(q,t,color,stretch=1) {
    for(const d of [-1,1]) {
      let a,b;
      for(let i=0;i<=13;i++) {
        const u=i/13,ang=2.1*t+4*u+d*PI, r=1.34-.6*u;
        const c=at(q,r,ang,floor+u*2.25*stretch);
        const e=at(q,r+.04,ang,c[1]+.112*stretch);
        if(i) quad(a,b,e,c,color,.53*sin(PI*u));
        a=c;b=e;
      }
    }
  }
  // A folded-edge halo distinguishes the two flight targets from the
  // smaller paper swifts. Draw in the same mesh and behind the moving bird.
  function halo(d,y,t) {
    const r=1.12+.06*sin(5*t);
    const pt=(angle,R)=>[d.x+cos(angle)*R, y+.27+sin(angle)*R, d.s+.48];
    const center=pt(0,0);
    for(let i=0;i<16;i++) {
      const a=i*TAU/16,b=a+TAU/16;
      tri(center,pt(a,r),pt(b,r),ink,i%2?.69:.77);
      quad(pt(a,r),pt(a,r+.065),pt(b,r+.065),pt(b,r),i%2?jade:gold,.95);
      if(i%4===0) {
        tri(pt(a-.1,r+.06),pt(a+.1,r+.06),pt(a,r+.27),gold,.96);
        tri(pt(a-.1,r+.06),pt(a,r+.06),pt(a,r+.27),silk,.85);
      }
    }
  }
  // As her third ribbon catches, a folded footbridge opens across the
  // clouds. Each pleat hinges up in turn, unrolls and drops flat in front
  // of the next one. Render from far to near to preserve the fold ridges.
  function bridge(age) {
    const panels=17, step=.78, edge=END+court.d*.5-.12, deck=floor-.23;
    const point=(x,y,u)=>[x,deck+y+.38*sin(PI*u/panels),edge+step*u];
    const rail=[.94,.389,.06], indigo=[.066,.112,.255];
    for(let i=panels-1;i>=0;i--) {
      const open=smooth((age-i*.087)/.405);
      if(open<.001)continue;
      const arch=1.16*sin(PI*open),end=i+open;
      const a=(x,y=0)=>point(x,y,i);
      const b=(x,y=0)=>point(x,arch+y,end);
      const mid=(x,y=0)=>point(x,arch*.65+y+.052,i+.5*open);
      for(const side of [-1,1]) {
        const x=side*3.3;
        quad(a(0),a(x),b(x),b(0),i%2?vermilion:rose);
        tri(a(0),b(x),b(0),i%2?rose:vermilion,.8);
        quad(a(x*.76),a(x*.94),b(x*.94),b(x*.76),indigo);
        quad(a(x*.76),a(x*.79),b(x*.79),b(x*.76),gold);
        tri(a(x*.85),mid(x*.81),b(x*.85),gold);
        tri(a(x*.85),mid(x*.9),b(x*.85),rail);
        // Gold running seam and turned-up guard on each edge.
        quad(a(x),a(x,.26),b(x,.26),b(x),ink);
        quad(a(x,.26),a(x*.947,.26),b(x*.947,.26),b(x,.26),rail);
        if(i%3===0) {
          tri(a(x*.92,.27),a(x*1.04,.27),a(x,.94),rose);
          tri(a(x*.92,.27),a(x,.27),a(x,.94),gold);
        }
        if(open<1) quad(b(0),b(x),b(x,.09),b(0,.09),silk);
      }
    }
  }
  return function show(p,t) {
    mesh.visible=false;
    if(!p?.boss || !p.pleat) return;
    n=0;
    const q=p.pleat,a=p.atk,h=p.target;
    if(q.flare) {
      const u=(p.t-q.flare.at)/.89,b=q.flare;
      if (u>=0 && u<1) {
        const col=b.kind==='gold'?gold:jade;
        rim(b,.7+3.22*u,.12*(1-u)+.03,col,1-u,max(floor,b.y+.03));
        for(let i=0;i<14;i++) {
          const ang=i*TAU/14+t, Y=max(floor,b.y)+.6+u*(4.5+.72*cos(i*14))-3.5*u*u;
          const R=.32+u*(1.6+.67*sin(i*6.57)),r=.22*(1-u);
          tri(at(b,R,ang,Y+r),at(b,R+r,ang,Y-r),at(b,R,ang+.15,Y),i%2?col:silk,1-u);
        }
      }
    }
    if(p.mode==='ride' && !p.latched) {
      const k=clamp((p.modeAge-.19)/.83),post=q.target;
      if(post) {
        for(let i=0;i<12;i++) {
          const ang=i/12*TAU+.28*t;
          const f=(a,r)=>[post.x+cos(a)*r,post.y+.91+sin(a)*r,post.s];
          tri(f(ang-.105,.94),f(ang+.105,.94),f(ang,1.38),k>i/12?gold:jade,.92);
        }
      }
    } else if(p.mode==='run' && h) {
      if (q.stage==='wing' || q.stage==='carry' || q.stage==='return' || q.stage==='charge') {
        const hot=q.stage==='charge', col=hot || q.guard ? gold:jade;
        arrow(p,h,col,t);
        blossom(h,1.79,t,col,hot?1:q.warning,.83);
        if(hot || q.guard) ribbon(h,t,col,hot?1:.71);
      }
      if (q.stage==='carry') {
        const u=.84*t, x=p.x+.74*cos(u),s=p.s+.6*sin(u), y=p.y+1.53+.11*cos(4*t);
        bird(x,y,s,.48,t,PI*.31,jade);
      }
      if(a?.kind==='darts' && !a.crossed) {
        for (const mark of a.marks) {
          const k=clamp(mark.t/.8);
          rim(mark,1.33-.45*k,.067,p.guardT>0?jade:gold,.9,floor+.016,-PI*.5,k,22);
        }
      }
      if(a?.kind==='wave') {
        // Mark the moment the swept crease is close enough to surf.
        const r=clamp((a.t-a.lead)/a.dur), depth=a.t<a.lead ? END+3.12 : a.front;
        const alive=sin(PI*clamp(.08+.91*r));
        for(let i=-7;i<=7;i++) {
          const crest=.22+alive*(.71+.075*cos(t*6+i*.82));
          tri([i-.41,floor,depth],[i+.41,floor,depth],[i,floor+crest,depth+.28],i%2?jade:gold,.69);
        }
      }
      if(q.stage==='crest' || q.stage==='glide') {
        for(let i=q.drafts; i<2; i++) {
          const d=drafts[i], active=q.stage==='glide' && i===q.drafts;
          const alpha=active ? 1:.4,col=active?jade:silk,dy=.17*sin(3*t+i*.9);
          if(active) {ribbon(d,t,col);arrow(p,d,col,t);halo(d,d.y+dy,t);}
          bird(d.x,d.y+dy,d.s,active?.9:.53,t+i,PI-.32, col,alpha);
          blossom(d,1.6,t,col,active?1:.45,alpha);
        }
        if(q.drafts===2) {
          blossom(h,2.13,t,gold,1);
          arrow(p,h,gold,t);
          rim(h,.72+.72*(t*1.7%1),.082,gold,.94);
        }
      }
    }
    if(q.stage==='saved') bridge(p.t-q.tiedAt);
    if(p.won && p.modeAge<5.4) {
      const w=clamp(p.modeAge/5.4),b=clamp((1-w)*3.3);
      for(let i=0;i<8;i++) {
        const d=i%2?1:-1, u=clamp((w*1.7-i*.055)/1.2);
        const x=d*(.7+9.75*u),s=END+2.85+u*7, y=floor+.84+u*7.8+1.12*sin(PI*u);
        bird(x,y,s,.46+i*.027,t+i,-d*1.05,i%2?jade:gold,b*min(1,u*6));
      }
    }
    if(n) {
      for(const a of [P,C]) {
        a.clearUpdateRanges?.();a.addUpdateRange?.(0,n*a.itemSize);a.needsUpdate=true;
      }
      g.setDrawRange(0,n);
      mesh.visible=true;
    }
  };
}
