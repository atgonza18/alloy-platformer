// Pleat's articulated fans. One dynamic vertex buffer per fan with a fixed
// pattern of folds, thin stamped edging and lozenges cut from colored foil.
// The updates below touch only the moving ribs, positions and normals.
import { BufferAttribute, BufferGeometry, Mesh, DynamicDrawUsage } from '../lib.js';
import { TONES } from './paint.js';

const { sin,cos,min,PI,sqrt }=Math;
const ink = {tone:[.013,.026,.085], back:[.024,.037,.117], metal:.25, rough:.38, gild:.24};
const COUNT=18;
const pt=()=>new Float32Array(3);
function blend(q,a,b,t,offset=0) {
  q[0]=a[0]+(b[0]-a[0])*t;
  q[1]=a[1]+(b[1]-a[1])*t;
  q[2]=a[2]+(b[2]-a[2])*t+offset;
}

export function pinion(hand, material, side) {
  const geometry=new BufferGeometry();
  const colors=[],under=[],finish=[],edge=[],vertices=[];
  const ribs=Array.from({length:COUNT+1},(_,i)=>{
    const k=i/COUNT;
    return {
      v:Array.from({length:8},pt),
      k, sign:i%2?1:-1,
      span:(3.15+.95*sin(PI*min(1,k*1.08+.10))+(i>=COUNT-1?.5:0))*(i%2?.93:1),
      cup:.18*sin(k*3)
    };
  });
  const blends=[];
  function between(a,b,t,h=0) {const q=pt();blends.push({q,a,b,t,h});return q;}
  function face(color,a,b,c,d) {
    if(side<0) [a,b,c,d]=[d,c,b,a];
    vertices.push(a,b,c,a,c,d);
    // The diagonal of a quadrilateral is a tessellation edge, not a fold.
    edge.push(1,1,1,0,1,1,0,1,1,1,1,1,0,1,1,0,0,1);
    for(let j=0;j<6;j++){
      colors.push(...color.tone);
      under.push(...color.back);
      finish.push(color.metal,color.rough,color.gild);
    }
  }
  for(let i=0;i<COUNT;i++) {
    const a=ribs[i].v,b=ribs[i+1].v, c=i>=COUNT-4 && i!==COUNT-3?TONES.copper:TONES.red;
    face(i%2?TONES.red:TONES.copper,a[0],b[0],b[1],a[1]);
    face(c,a[1],b[1],b[2],a[2]);
    face(TONES.gold,a[2],b[2],b[3],a[3]);
    face(c,a[3],b[3],b[4],a[4]);
    face(ink,a[4],b[4],b[5],a[5]);
    face(i%6===0||i%6===5?TONES.copper:TONES.ivory,a[5],b[5],b[6],a[6]);
    face(TONES.gold,a[6],b[6],b[7],a[7]);
    // Gold lozenge and narrow radial spine. Points derived from the actual
    // folds ensure that fast changes of camber do not detach the pattern.
    const badge=(u,d)=>between(between(a[4],a[5],u),between(b[4],b[5],u),d,.037);
    face(TONES.gold,badge(.055,.5),badge(.5,.21),badge(.945,.5),badge(.5,.79));
    if(i%2===0 || i===COUNT-1) {
      const u=i===COUNT-1?b:a,v=u===a?b:a;
      const spine=(lo,hi,start,end)=>{
        const a0=between(u[lo],v[lo],0,.026),a1=between(u[lo],v[lo],start,.026);
        const b0=between(u[hi],v[hi],0,.026),b1=between(u[hi],v[hi],end,.026);
        face(TONES.gold,a0,a1,b1,b0);
      };
      spine(0,2,.37,.074);spine(2,6,.074,.044);
    }
  }
  const P=new Float32Array(vertices.length*3),N=new Float32Array(P.length);
  const attr=(key,x,moving=false)=>{
    const a=new BufferAttribute(x instanceof Float32Array?x:new Float32Array(x),3);
    if(moving)a.setUsage(DynamicDrawUsage);
    geometry.setAttribute(key,a);
    return a;
  };
  const position=attr('position',P,true),normal=attr('normal',N,true);
  attr('edge',edge);attr('color',colors);attr('under',under);attr('finish',finish);
  const mesh=new Mesh(geometry,material);
  mesh.name=side>0?'Pleat • right fan':'Pleat • left fan';
  mesh.frustumCulled=false;
  mesh.castShadow=true;
  hand.add(mesh);
  function place(q,r,z,rib,dx,dy,bend) {
    q[0]=dx*r;
    q[1]=dy*r;
    q[2]=z*(.25+r/3.6)+(-.1*r*r*(.5+.6*bend)+rib.cup*r)*.35-bend*.16*r*rib.k;
  }
  const fill=(open,bend,lift)=>{
    const start=1.72+lift, fan=.42+2.43*open;
    for(const rib of ribs) {
      const a=start-fan*rib.k,x=side*cos(a),y=sin(a),z=rib.sign*(.3-.15*open),v=rib.v;
      place(v[0],.24,z*.6,rib,x,y,bend);
      place(v[2],rib.span*.56,z*1.25,rib,x,y,bend);
      place(v[6],rib.span,z,rib,x,y,bend);
      place(v[7],rib.span+.10,z,rib,x,y,bend);
      blend(v[1],v[0],v[2],.42);
      blend(v[3],v[2],v[6],.084);
      blend(v[4],v[2],v[6],rib.sign>0?.68:.32);
      blend(v[5],v[2],v[6],rib.sign>0?.89:.72);
    }
    for(const item of blends)blend(item.q,item.a,item.b,item.t,item.h);
    for(let i=0,j=0;i<vertices.length;i++,j+=3) {
      const u=vertices[i];P[j]=u[0];P[j+1]=u[1];P[j+2]=u[2];
    }
    for(let j=0;j<P.length;j+=9) {
      const x=P[j+3]-P[j],y=P[j+4]-P[j+1],z=P[j+5]-P[j+2],
            a=P[j+6]-P[j],b=P[j+7]-P[j+1],c=P[j+8]-P[j+2];
      const u=y*c-z*b,v=z*a-x*c,w=x*b-y*a;
      const k=1/(sqrt(u*u+v*v+w*w)||1);
      for(let i=j;i<j+9;i+=3) {N[i]=u*k; N[i+1]=v*k; N[i+2]=w*k;}
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
  fill(.9,0,0);
  return fill;
}
