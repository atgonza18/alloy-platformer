// Skyline for the Foldworks. All the folds of a pavilion are one geometry,
// instanced at different scales and angles. No real-time lights are added.
import { BufferGeometry, Float32BufferAttribute } from '../lib.js';
import { TONES } from './paint.js';
const { sin, cos, PI, abs, hypot, min, max }=Math, TAU=PI*2;
const { gold, red, ivory, copper, jade } = TONES;
const ink={tone:[.019,.05,.112],back:[.012,.023,.065],metal:.23,rough:.35,gild:.27};
const slate={tone:[.056,.122,.186],back:[.028,.063,.11],metal:.11,rough:.64,gild:.19};
const apricot={tone:[.92,.26,.072],back:[.72,.10,.036],metal:.08,rough:.47,gild:.28};
const silk={tone:[.96,.67,.27],back:[1,.48,.14],metal:.01,rough:.61,gild:2.25};
const flame={tone:[1,.38,.052],back:[1,.32,.026],metal:.01,rough:.5,gild:2.25};
const rose={tone:[.58,.042,.053],back:[.36,.02,.015],metal:.09,rough:.46,gild:.24};

// Accumulate non-indexed triangles in the same layout as facet() without
// constructing a temporary geometry object for each individual window.
function paper() {
  const position=[],normal=[],color=[],under=[],finish=[],edge=[];
  function tri(a,b,c,t,s=1,edgeB=1,edgeC=1){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2],
      x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex,l=hypot(x,y,z);
    if(l<1e-6)return;
    const k=1/l, [r,g,b0]=t.tone;
    for(const p of [a,b,c]){
      position.push(p[0],p[1],p[2]);normal.push(x*k,y*k,z*k);
      color.push(r*s,g*s,b0*s);under.push(...(t.back||t.tone));finish.push(t.metal,t.rough,t.gild);
    }
    edge.push(1,edgeB?0:1,edgeC?0:1,0,1,edgeC?0:1,0,edgeB?0:1,1);
  }
  function quad(a,b,c,d,t,s){tri(a,b,c,t,s,0,1);tri(a,c,d,t,s,1,0);}
  function ring(x,y,z,r,n=8,offset=0,fold=null) {
    return Array.from({length:n},(_,k)=>{
      const a=offset+k*TAU/n, [R,Y]=fold?fold(k,a,r,y):[r,y];
      return [x+R*sin(a),Y,z+R*cos(a)];
    });
  }
  function band(lo,hi,t,facets=.12) {
    for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;
      quad(lo[i],lo[j],hi[j],hi[i],t,i%2?1-facets:1+facets*.28);
    }
  }
  function tube(x,z,n,rows,offset=0){
    let old;
    for(const [y,r,t] of rows){
      const q=ring(x,y,z,r,n,offset);if(old)band(old,q,t);old=q;
    }
  }
  function mesh(){
    const g=new BufferGeometry();
    for(const [key,data] of Object.entries({position,normal,color,under,finish,edge}))
      g.setAttribute(key,new Float32BufferAttribute(data,3));
    g.computeBoundingSphere();return g;
  }
  return {tri,quad,ring,band,tube,mesh};
}

// Rice-paper lamp. Three folded octagons give a warm centre and a bright lip.
function hung(b,x,y,z,h,pole=false,loose=false) {
  const r=h*.29;
  if(pole)b.tube(x,z,5,[[y-h*.89,r*.9],[y-h*.74,r*.49,ink],[y-h*.32,r*.27,gold]]);
  b.tube(x,z,6,[[y-h*.44,r*.58],[y-h*.33,r*.58,ink],[y-h*.22,r,flame],
    [y+h*.13,r*1.05,silk],[y+h*.29,r*.73,flame],[y+h*.38,r*1.12,ink],
    [y+h*.41,r*1.1,gold],[y+h*.5,r*.18,red],[y+h*.63,0,gold]]);
  if(loose)b.tube(x,z,4,[[y-h*1.06,r*.21],[y-h*.72,r*.07,rose],[y-h*.70,r*.34,gold],[y-h*.42,r*.09,ink]]);
}

export function dockLamp(){
  const b=paper();hung(b,0,.76,0,.94,true);
  return b.mesh();
}

// Square eaves, folded down at the centre and up at the corners. Silhouettes
// follow the accordion-shaped roofs of the actual rooms.
function roof(b,y,size,rise,t,steps=6){
  const border=(r,h,curve)=>Array.from({length:steps*4},(_,i)=>{
    const f=(i%steps)*2/steps-1, side=Math.floor(i/steps)*PI/2;
    const u=f*r,v=r,Y=h+curve*f**4+.052*(i%2);
    return [u*cos(side)+v*sin(side),Y,v*cos(side)-u*sin(side)];
  });
  let last=border(size*.34,y-.30,0);
  for(const [r,h,c,f] of [[.92,-.27,.94,ink],[1,-.11,1,copper],[1,0,1,gold],
    [.885,.052,.69,t],[.67,.21,.19,t],[.48,.57,.055,t],[.31,1,0,t],[.25,1.05,0,gold]]){
    const next=border(size*r,y+h*rise,rise*c*.5);b.band(last,next,f,.24);last=next;
  }
}
function paperRoom(b,y,w,h,windowTone,panes){
  for(let i=0;i<4;i++){
    const a=PI*i/2,c=cos(a),s=sin(a);
    const p=(x,d,z=0)=>[x*c+(w+z)*s,y+d,(w+z)*c-x*s];
    const panel=(x0,x1,y0,y1,z,t)=>b.quad(p(x0,y0,z),p(x1,y0,z),p(x1,y1,z),p(x0,y1,z),t);
    panel(-w,w,0,h,0,rose);
    panel(-w,w,0,h*.16,.024,ink);
    panel(-w,w,h*.14,h*.20,.043,gold);
    panel(-w,w,h*.22,h*.81,.026,ink);
    for(let j=0;j<panes;j++) {
      const l=-w+2*w*j/panes, r=-w+2*w*(j+1)/panes;
      panel(l+.09,r-.09,h*.28,h*.764,.043,(i+j)%5===1?flame:windowTone);
      if(w>1.5)panel((l+r)/2-.029,(l+r)/2+.029,h*.255,h*.8,.063,copper);
    }
    panel(-w,w,h*.58,h*.603,.072,ink);
    panel(-w,w,h*.826,h*.87,.08,gold);
    panel(-w,w,h*.89,h,.084,ink);
    b.tube(p(-w,0)[0],p(-w,0)[2],5,[[y,.17],[y+h*.2,.15,gold],[y+h,.14,red]]);
  }
}
function flier(b,x,y,z,len,side,t) {
  const slices=6, edge=(k,m)=>{
    const u=k/slices;
    return [x+u*len*.26*side+m*.41*(1-.6*u),y-u*len-z*.001+((k%2)*m)*.17,z+sin(u*7+x)*.43];
  };
  for(let i=0;i<slices;i++)b.quad(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),i===1||i===5?gold:t);
}
// Floating book block. The bellows underneath step from forest blue to gold.
function keel(b,w,d){
  const N=10;
  let prev=b.ring(0,0,0,w,N);
  for(const [yf,rf,t] of [[-.16,1,gold],[-.24,.94,red],[-.46,.93,ivory],[-.56,1,gold],
    [-.89,.94,ink],[-1.3,.78,slate],[-1.5,.88,copper],[-2.1,.73,ink],[-3.2,.63,slate],
    [-3.6,.49,gold],[-5,.36,ink],[-5.4,.41,slate],[-8.4,.02,ink]]) {
    const next=b.ring(0,yf*d,0,w*rf,N,0,(i,a,r,y)=>[r*(i%2 ? .96 : 1),y+(yf<-.8?sin(3*a)*d*.38:0)]);
    b.band(next,prev,t,.26);prev=next;
  }
  b.band(b.ring(0,0,0,w,N),b.ring(0,0,0,0,N),jade);
  for(const m of [-1,1])flier(b,m*w*.69,-.5,w*.62,6.1*d,m,m<0?rose:gold);
}

export function tower(kind) {
  const b=paper(), n=kind===0?3:2;
  keel(b,5.28,1.29);
  for(let i=0;i<n;i++){
    const w=2.63-i*.55,h=3.14-i*.22,y=i*3.76;
    paperRoom(b,y,w,h,silk,i===0?5:4);
    roof(b,y+h-.14,w+1.46,2.05,i%2===kind?ink:rose);
    if(i===0)for(const m of [-1,1])hung(b,m*(w+1.12),y+h-.38,w+1.16,1.26,false,true);
  }
  const h=(n-1)*3.76+3.14-(n-1)*.22+1.84;
  b.tube(0,0,7,[[h-.32,.94],[h,.81,ink],[h+.14,.84,gold],[h+.37,.69,rose],[h+.63,.51,gold],
    [h+.95,.23,ink],[h+1.15,.53,gold],[h+1.57,.14,gold],[h+3.48,0,copper]]);
  return b.mesh();
}

// Oversized pleated fans, recognised by the double gilt tip and darker reverse
// face. Used at the paper mill and beside the final bird's landing.
export function pleatedFan(){
  const b=paper(),n=30, spread=2.52;
  const arc=(i,r)=>{const a=(i/n-.5)*spread;return [r*sin(a),r*cos(a),r*(i%2 ? .056 : -.046)];};
  for(let i=0;i<n;i++){
    let lo=0;
    for(const [r,t] of [[2.25,ink],[2.5,gold],[4.18,ivory],[4.41,copper],[6.37,rose],[6.54,gold],[7,ink],[7.18,gold]]){
      b.quad(arc(i+1,lo),arc(i+1,r),arc(i,r),arc(i,lo),t,i%2?1:.72);lo=r;
    }
  }
  b.tube(0,0,8,[[-1.38,.09],[-.82,.4,gold],[0,.5,ink],[.55,0,gold]]);
  return b.mesh();
}

export function inkMill(){
  const b=paper();keel(b,4.82,.98);paperRoom(b,0,2.6,3.3,silk,5);roof(b,3.22,3.92,1.95,ink);
  b.tube(0,0,8,[[4.24,1.4],[5.14,1.54,copper],[5.48,1.52,gold],[6,1.13,ink],
    [10,1.27,rose],[10.1,1.34,gold],[10.6,1.68,silk],[11.31,1.12,flame],[11.4,1.26,ink],
    [11.78,1.37,gold],[12.96,.44,rose],[14.26,.01,gold]]);
  for(const e of [-1,1]) {
    b.tube(e*3.68,0,6,[[0,.22],[6,.16,red],[6.09,.34,gold],[9,.08,copper]]);
    flier(b,e*3.71,8.88,.33,5.46,e,apricot);
  }
  return b.mesh();
}

// All new pieces are outside the traversable deck and its possible approach.
// Side islands are placed only in margins unused by other islands or wind lanes.
export function landmarks({put,geo,away,level,wheels,spine,END}){
  geo.temple=tower(0);geo.shrine=tower(1);geo.printMill=inkMill();geo.fanwall=pleatedFan();geo.lit=dockLamp();
  const places=[
    [-15.6,21,-7.2,1.14,'temple'],[18,34,-6,1.12,'printMill'],[-24,60,-5,1.1,'shrine'],
    [32,89,-8,1.6,'temple'],[20,118,-5,.94,'shrine'],[-25,157,-6,1.04,'printMill'],
    [19,181,-6,1.12,'temple'],[-17,207,-7.6,1.26,'temple'],[18,217,-4,1.02,'shrine'],
    [44,224,-12,1.54,'printMill'],[-20,292,-7,1.14,'printMill'],[17,303,-6,1.03,'shrine'],
    [-24,334,-5,1.55,'temple'],[-20,369,-7,1.06,'shrine'],[22,388,-6,1.22,'printMill'],
    [-16,443,-4,1.13,'temple'],[18,461,-7,1.37,'shrine'],
    [-20,END+21,-9,1.47,'temple'],[20,END+21,-9,1.47,'temple']
  ];
  for(const [x0,s,dy,k,id] of places){
    let x=x0,side=Math.sign(x),z=-s;
    for(let j=0;j<4&&!away(x,z,5.9*k+1.5);j++)x+=side*5;
    if(!away(x,z,5.9*k+1.5))continue;
    const y=level(min(s,END))+dy, ry=-side*.42;
    put(id,x,y,z,k,ry);
    if(id==='printMill') {
      // The existing animated wheel batch drives the higher mill vanes.
      wheels.push({x:x+sin(ry)*1.6*k,y:y+7.85*k,z:z+cos(ry)*1.6*k,k:k*2.75,v:side*.46,a:s,ry});
    }
    if(id==='shrine')put('fanwall',x+1.2*side*k,y+4*k,z-2.3*k,k*1.59,ry,0,-side*.48);
  }
  for(const d of spine) {
    if(d.kind==='start'||d.kind==='gift')for(const e of [-1,1])put('lit',d.x+e*(d.w*.5-.23),d.y-.04,-d.s-d.d*.31,1.09);
    if(d.kind==='court')for(const e of [-1,1])put('lit',d.x+e*(d.w*.5+1.9),d.y-1,-d.s-.18,.91);
    if(d.kind==='gate'){
      const r=max(3.6,hypot(d.w*.5+.45,2.3));
      for(const e of [-1,1])put('lit',d.x+e*(r+.56),d.y+.38,-d.s+2.49,.96);
    }
  }
}
