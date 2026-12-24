// An aerial tram over the pass. Two cars share one movement, including
// the counterweight, cable sag, wheel hangers and a little pendulum roll.
import { Group, Mesh, InstancedMesh, Object3D, Matrix4, Frustum, Sphere } from '../lib.js';
import { TONES as T, join } from './paint.js';
import { bend } from './bend.js';
const {sin,cos,abs,floor,max,hypot}=Math;
const height=x=>17.6+.00185*x*x+.042*x;
export function tram(day,mat,{box,ball,tube,rod,pillow,V3}){
  const wire=[],pod=[],sunset={...T.cherry,tone:[.72,.018,.008]};
  const bar=(list,x,y,z,a,b,c,r,col,n=5)=>list.push(rod(V3(x,y,z),V3(a,b,c),r,col,n));
  for(const z of [-3,3]){
    for(let x=-168;x<168;x+=8){
      bar(wire,x,height(x),z,x+8,height(x+8),z,.081,T.black,4);
      bar(wire,x,height(x)+.52,z,x+8,height(x+8)+.52,z,.048,T.iron,3);
    }
    for(const x of [-66,66]){
      const h=height(x);
      for(const i of [-1,1])bar(wire,x+i*4,-29,z,x+i*.6,h,z,.38,T.iron);
      for(let i=0;i<8;i++){
        const a=1-i/8,b=a-.125;
        bar(wire,x-(3*a+.56),h-a*36,z,x+(3*b+.56),h-b*36,z,.135,T.oxblood);
        bar(wire,x+(3*a+.56),h-a*36,z,x-(3*b+.56),h-b*36,z,.135,T.oxblood);
      }
      wire.push(box(5,1,1.7,x,h-.5,z,T.cherry),ball(.43,x,h+.98,z,T.redlamp,7));
    }
  }
  for(const x of [-66,66])wire.push(box(3.5,.77,9,x,height(x)-.8,0,T.cream));
  // Enamel skirt, wraparound amber glass and pale ribs. Reuse the same
  // material atlas and day/night grading as the train it passes over.
  const h=-5.35;
  pod.push(box(5.5,1.65,3.4,0,h-1.05,0,sunset),box(4.95,.36,3.05,0,h-2,0,T.navy),
    box(5.73,.16,3.6,0,h-.21,0,T.gold),box(5.42,1.82,3.32,0,h+.74,0,T.window),
    box(5.96,.38,3.90,0,h+1.7,0,T.cherry),pillow(6.26,.41,4.2,0,h+1.89,0,12),
    box(5.55,.095,3.54,0,h-1.58,0,T.ivory),box(4,.28,.52,0,.15,0,T.black));
  for(const x of [-2.66,-1.33,0,1.33,2.66])pod.push(box(.15,1.9,3.42,x,h+.7,0,T.cream));
  for(const z of [-1.736,1.736]){
    pod.push(box(5.47,.14,.065,0,h-.93,z,T.cream),box(.94,.94,.095,0,h-.93,z,T.gold).translate(0,-h+.93,-z).rotateZ(.7854).translate(0,h-.93,z),
      ball(.409,0,h-.93,z,T.navy,10),ball(.236,0,h-.93,z+Math.sign(z)*.275,T.ivory,8));
  }
  for(const x of [-1.5,1.5]){
    bar(pod,x,h+2,0,x*.21,.08,0,.153,T.navy);
    bar(pod,x,.22,-.3,x,.22,.3,.47,T.iron,8);
    bar(pod,x,.22,-.31,x,.22,.31,.26,T.gold,7);
    pod.push(ball(.18,x,h-1.84,1.7,T.lantern,7));
  }
  const group=new Group(), cable=new Mesh(join(wire),mat), car=new InstancedMesh(join(pod),mat,2);
  group.name='Edelweiss tramway';group.add(cable,car);day.add(group);
  for(const m of [cable,car]){m.frustumCulled=false;m.receiveShadow=true;}
  const pose=new Object3D();group.rotation.y=-.24;
  return (line,t,cs,mouth)=>{
    const period=388, i=floor((line+cs+period*.36-70)/period), s=70+i*period-line;
    group.visible=s-cs>-116&&s-cs<232&&s<mouth-35;
    if(!group.visible)return;
    group.position.z=-s;
    const phase=.098*t+i*1.94;
    for(let j=0;j<2;j++){
      const x=j===0?7+44*sin(phase): -14-44*sin(phase);
      pose.position.set(x,height(x),j===0?-3:3);
      pose.rotation.set(.021*cos(t*1.6+j),0,.042*sin(t*1.4+.33*j)-.052*cos(phase));
      pose.updateMatrix();car.setMatrixAt(j,pose.matrix);
    }
    car.instanceMatrix.needsUpdate=true;
  };
}

// Keep a stable CPU copy for each bank. Frustum rejection happens in
// curved-track space, so trees are already present as a curve opens up.
export function sceneryVisibility(){
  const space=new Matrix4(),frustum=new Frustum(),sphere=new Sphere();
  function see(x,y,z,r,curved=true){
    if(curved){
      const b=bend.value,w=max(0,hypot(x-b.z,z-b.w)-26)*.01;
      x-=b.x*w*w*Math.sign(z-b.w);y+=b.y*w*w;
      r+=w*.02*hypot(b.x,b.y)*r;
    }
    sphere.center.set(x,y,z);sphere.radius=r;return frustum.intersectsSphere(sphere);
  }
  function save(mesh){
    const d=mesh.userData;d.matrixBank=mesh.instanceMatrix.array.slice();d.n=mesh.count;
    mesh.geometry.computeBoundingSphere();d.ball=mesh.geometry.boundingSphere;
  }
  function draw(mesh,z,mirror=1){
    const {matrixBank:a,n,ball:b}=mesh.userData,d=mesh.instanceMatrix.array;
    if(!a)return;
    let k=0;
    for(let j=0;j<n;j++){
      const i=j*16,scale=max(hypot(a[i],a[i+2]),abs(a[i+5]));
      if(!see((a[i+12]+b.center.x)*mirror,a[i+13]+b.center.y*a[i+5],z+a[i+14]+b.center.z,b.radius*scale+2.5))continue;
      for(let n=0;n<16;n++)d[k*16+n]=a[i+n];k++;
    }
    mesh.count=k;mesh.visible=k>0;
    if(k)mesh.instanceMatrix.needsUpdate=true;
  }
  return {draw,see,save,begin(cam){frustum.setFromProjectionMatrix(space.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));}};
}
