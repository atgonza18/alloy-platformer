// The same sculpture, studio reflection chart and acting curves as the C++
// motion study. Decode once. The idle/run/jump share one skinned body.
import * as T from 'three';
import encoded from './kiln-data.js';
import { poseGLSL, vertex, fragment } from './metal.js';

export const K = {
  chest:0, hip:1, upper:2, fore:4, hand:6, thigh:8, calf:10, foot:12,
  eye:14, top:15, bottom:16, shell:17, brow:18, pool:19, reservoir:20,
  spring:21, threads:22, mitts:27, toes:29, drops:31, count:34
};
export const CHANNELS=55;
const STEEL=0, LENS=1, COPPER=2, SOCKET=3, LID=4, SHELL=5, FOLD=6,
      POOL=7, HOT=8, DROP=9, GLOVE=10, BOOT=11;
const V=T.Vector3;
const TAU=Math.PI*2;

function loadAsset(){
  const s=atob(encoded);
  const bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  const data=new DataView(bytes.buffer);
  let at=0;
  const word=()=>{const v=data.getUint16(at,true);at+=2;return v;};
  const unit=()=>{const v=data.getInt16(at,true)/8192;at+=2;return v;};
  const byte=()=>bytes[at++]/255;
  const count=word(),triangles=word(),space=count+16500;
  const position=new Float32Array(3*space),normal=new Float32Array(3*space);
  const influences=new Uint8Array(4*space),weights=new Uint8Array(4*space),finish=new Float32Array(4*space);
  for(let i=0;i<count;i++){
    const j=i*3,k=i*4;
    position[j]=unit();position[j+1]=unit();position[j+2]=unit();
    normal[j]=byte()*2-1;normal[j+1]=byte()*2-1;normal[j+2]=byte()*2-1;
    finish[k]=STEEL;finish[k+1]=byte();finish[k+3]=byte();finish[k+2]=unit();
    for(let r=0;r<4;r++)influences[k+r]=bytes[at++];
    let left=255;
    for(let r=0;r<3;r++){weights[k+r]=bytes[at++];left-=weights[k+r];}
    weights[k+3]=left;
  }
  const body=new Uint16Array(triangles*3);
  for(let i=0;i<body.length;i++)body[i]=word();
  const curves=n=>{const q=new Float32Array(n*CHANNELS);for(let i=0;i<q.length;i++)q[i]=unit();return q;};
  const poses={bind:curves(1),idle:curves(180),run:curves(280),jump:curves(108)};
  const swatch=new Uint8Array(128*128*4);
  for(let k=0;k<swatch.length;k+=4){
    swatch[k]=bytes[at++];swatch[k+1]=bytes[at++];swatch[k+2]=bytes[at++];swatch[k+3]=255;
  }
  if(at!==s.length)throw Error('Incomplete Kiln data');
  const chart=new T.DataTexture(swatch,128,128,T.RGBAFormat);
  chart.minFilter=chart.magFilter=T.LinearFilter;chart.needsUpdate=true;
  return {count,body,position,normal,influences,weights,finish,poses,chart};
}

// A short ribbon of liquid alloy, swept along an artist-defined curve.
function tube(path,radius,n=36,m=9){
  class Path extends T.Curve {
    getPoint(t,dest=new V()){return dest.copy(path(t));}
  }
  return new T.TubeGeometry(new Path(),n,radius,m,false);
}
function lid(side){
  const g=new T.BufferGeometry(),pos=[],norm=[],idx=[];
  const n=20,m=7;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const a=side*j*1.78/m,b=(i/n-.5)*Math.PI;
    const x=Math.sin(b),y=Math.sin(a)*Math.cos(b),z=Math.cos(a)*Math.cos(b);
    norm.push(x,y,z);pos.push(.256*x,.256*y,.256*z);
    if(i&&j){
      const k=j*(n+1)+i;
      if(side>0)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
      else idx.push(k-n-2,k,k-n-1,k-n-2,k-1,k);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setIndex(idx);return g;
}
export function sculpt(uniforms){
  const {count,body,position,normal,influences,weights,finish,poses,chart}=loadAsset();
  const indices=[];
  let cursor=count;
  function add(joint,surface,g,occ=1){
    const p=g.attributes.position,a=g.attributes.normal;
    if(cursor+p.count>position.length/3)throw Error('Kiln geometry capacity');
    position.set(p.array,3*cursor);normal.set(a.array,3*cursor);
    for(let i=cursor;i<cursor+p.count;i++){
      influences[i*4]=joint;
      weights[i*4]=255;
      finish[i*4]=surface;
      finish[i*4+1]=occ;
    }
    for(const i of g.index.array)indices.push(cursor+i);
    cursor+=p.count;
    g.dispose();
  }
  function oval(joint,surface,x,y,z,rx,ry,rz,n=12){
    add(joint,surface,new T.SphereGeometry(1,n,Math.max(6,Math.round(n*.62)))
      .scale(rx,ry,rz).translate(x,y,z));
  }
  // The orb, machined copper seat and folded steel eyelids are physical
  // surfaces. Looking around moves the iris inside the curved cornea.
  oval(K.eye,LENS,0,0,0,.245,.245,.245,26);
  add(K.eye,SOCKET,new T.TorusGeometry(.285,.057,7,28).translate(0,0,.014));
  add(K.eye,COPPER,new T.TorusGeometry(.267,.049,9,38).scale(1,1,1.19).translate(0,0,.055));
  add(K.eye,COPPER,new T.TorusGeometry(.225,.008,5,28).translate(0,0,.101),.86);
  add(K.top,LID,lid(1));add(K.bottom,LID,lid(-1));
  const eyeEnd=indices.length;
  // A shared shell wraps the rolling form and stretches to an inverted pear
  // on inflation. The drawn lip drops with the eye as Kiln turns to liquid.
  oval(K.shell,SHELL,0,0,0,1,1,1,32);
  add(K.brow,FOLD,tube(t=>{
    const x=t*2-1;
    return new V(.58*x,.23+.09*Math.cos(4.56*x),.125-.34*x*x);
  },.092,24,9));
  const shellEnd=indices.length;
  for(let i=0;i<2;i++){
    const m=K.mitts+i;
    oval(m,GLOVE,0,.013,-.028,.297,.214,.202,13);
    for(let k=0;k<4;k++){
      const r=(k===0||k===3)?.093:.116;
      oval(m,GLOVE,(k-1.5)*.165,-.054,.119-.04*Math.abs(k-1.5),r,.179,r*1.05,9);
    }
    oval(m,GLOVE,i?-.246:.246,.022,.092,.10,.12,.134,9);
  }
  const handsEnd=indices.length;
  for(let i=0;i<2;i++)oval(K.toes+i,BOOT,0,0,.057,.138,.127,.172,12);
  const feetEnd=indices.length;
  // The silhouette stays open between turns, even when the coil compresses.
  const helix=(t,r)=>{
    const a=t*TAU*2.5-.62;
    r*=1-.37*t**12;
    return new V(Math.cos(a)*r,.034+.963*t,Math.sin(a)*r);
  };
  add(K.spring,FOLD,tube(t=>helix(t,.293),.093,92,12));
  add(K.spring,HOT,tube(t=>helix(t,.383),.013,92,5));
  oval(K.spring,FOLD,0,.048,0,.446,.088,.442,20);
  const coilEnd=indices.length;
  oval(K.pool,POOL,0,0,0,1,1,1,28);
  const poolEnd=indices.length;
  oval(K.reservoir,POOL,0,0,0,1,1,1,20);
  for(let i=0;i<5;i++){
    const g=new T.CylinderGeometry(1,1,1,9,5,true).translate(0,.5,0);
    const p=g.attributes.position;
    for(let k=0;k<p.count;k++){
      const r=.69+1.14*(p.getY(k)-.51)**2;
      p.setX(k,p.getX(k)*r);p.setZ(k,p.getZ(k)*r);
    }
    g.computeVertexNormals();add(K.threads+i,FOLD,g);
  }
  const streamEnd=indices.length;
  for(let i=0;i<3;i++)oval(K.drops+i,DROP,0,0,0,1,1,1,10);
  const beadEnd=indices.length;
  for(const face of body)indices.push(face);
  const end=indices.length;
  // Index ranges share the same attributes and program. Hidden forms do
  // no vertex work after a transition, including in the shadow pass.
  function variant(...ranges){
    const from=indices.length;
    for(const [first,last] of ranges)for(let k=first;k<last;k++)indices.push(indices[k]);
    return [from,indices.length-from];
  }
  const solid=variant([0,eyeEnd],[streamEnd,end]);
  const ranges={
    all:[0,end],ball:[0,shellEnd],solid,greeting:solid,
    spring:variant([0,handsEnd],[feetEnd,coilEnd]),
    pool:variant([0,handsEnd],[coilEnd,poolEnd],[streamEnd,beadEnd]),
    pour:variant([0,eyeEnd],[coilEnd,beadEnd]),
    inflate:[0,feetEnd]
  };
  const geometry=new T.BufferGeometry();
  const attribute=(name,data,dim,normalized=false)=>geometry.setAttribute(name,
    new T.BufferAttribute(data.subarray(0,cursor*dim),dim,normalized));
  attribute('position',position,3);attribute('normal',normal,3);
  attribute('influences',influences,4);attribute('weights',weights,4,true);
  attribute('finish',finish,4);
  geometry.setIndex(indices);
  const joints=Array.from({length:K.count},()=>new T.Matrix4());
  uniforms.uJoints={value:joints};uniforms.uChart={value:chart};
  const defines={BONES:K.count};
  const material=new T.ShaderMaterial({uniforms,defines,vertexShader:vertex,fragmentShader:fragment});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Kiln';mesh.frustumCulled=false;mesh.castShadow=true;
  const depth=mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.defines=defines;
  depth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=poseGLSL+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed = articulate(position, jointsForVertex());');
  };
  depth.customProgramCacheKey=()=>'kiln-skin-'+K.count;
  return {mesh,joints,ranges,poses};
}

