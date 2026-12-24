// Keep every landmark and moving part. Only the static root of a model
// changes at distance. Collapse tiny bevels to the nearest grid point and
// keep exact colors, normals and silhouettes on the surviving triangles.
import {BufferGeometry, BufferAttribute, Mesh, Group, InstancedMesh, Matrix4, Sphere, Vector3,
  Frustum, LatheGeometry, Vector2} from '../lib.js';
import { clamp } from './kit.js';

function compact(children, material, grid) {
  let vertices=0;
  for(const o of children) vertices+=o.geometry.attributes.position.count;
  if(!vertices)return null;
  const P=new Float32Array(vertices*3), N=new Float32Array(vertices*3), C=new Float32Array(vertices*3);
  let size=0;
  for(const o of children){
    const a=o.geometry.attributes, p=a.position.array, n=a.normal.array,c=a.color.array;
    // Keep each surface continuous. Quantize the position, never the normals.
    const step=1/grid;
    for(let j=0;j<p.length;j+=9){
      const x0=Math.round(p[j]*step), y0=Math.round(p[j+1]*step), z0=Math.round(p[j+2]*step);
      const x1=Math.round(p[j+3]*step), y1=Math.round(p[j+4]*step), z1=Math.round(p[j+5]*step);
      const x2=Math.round(p[j+6]*step), y2=Math.round(p[j+7]*step), z2=Math.round(p[j+8]*step);
      if(x0===x1&&y0===y1&&z0===z1||x0===x2&&y0===y2&&z0===z2||x1===x2&&y1===y2&&z1===z2)continue;
      const ax=x1-x0,ay=y1-y0,az=z1-z0,bx=x2-x0,by=y2-y0,bz=z2-z0;
      if(ay*bz===az*by&&az*bx===ax*bz&&ax*by===ay*bx)continue;
      P[size]=x0*grid; P[size+1]=y0*grid; P[size+2]=z0*grid;
      P[size+3]=x1*grid; P[size+4]=y1*grid; P[size+5]=z1*grid;
      P[size+6]=x2*grid; P[size+7]=y2*grid; P[size+8]=z2*grid;
      for(let k=0;k<9;k++){N[size+k]=n[j+k];C[size+k]=c[j+k];}
      size+=9;
    }
  }
  if(!size)return null;
  const g=new BufferGeometry();
  for(const [key,values] of [['position',P],['color',C],['normal',N]])
    g.setAttribute(key,new BufferAttribute(values.slice(0,size),3));
  const mesh=new Mesh(g,material);
  mesh.receiveShadow=false;
  return mesh;
}

export function exhibit(M,mats) {
  const group=M.m.group;
  const staticParts=group.children.filter(c=>c.isMesh && !c.isInstancedMesh &&
    !c.geometry.index && c.geometry.attributes.color && !c.material.transparent && c.name!=='glow');
  // A very small light is still legible across the room. Leave lit windows
  // and every articulating group alone, including the moving train and wheel.
  const metal=staticParts.filter(c=>c.name==='metal');
  const opaque=staticParts.filter(c=>c.name!=='metal');
  const far=new Group();
  for (const m of [compact(opaque,mats.matte,.105), compact(metal,mats.metal,.0875)]) if(m)far.add(m);
  far.visible=false; group.add(far);
  M.lod=value=>{
    if (far.visible===value)return;
    for (const o of staticParts) o.visible=!value;
    far.visible=value;
  };
  M.far=far;
  M.bound=new Sphere(new Vector3(M.w.x,M.w.y+4,-M.w.s),9.15);
  M.ringBound=new Sphere(new Vector3(M.w.mx,M.w.y+1,-M.w.ms),2.3);
  M.elapsed=0; M.active=true;
}

// Sort the fixed workshop parts into contiguous cells before Model merges them.
// One draw per material, no index buffer uploads, no new batches. Draw all cells
// between the first and last visible one, including anything crossing a boundary.
// Only for world-space, non-indexed, immovable geometry. Keep transparent order.
export function finishRoom(model, shadows) {
  const tables=new Map();
  for (const [name,parts] of Object.entries(model.lists)) {
    if (model.mats[name].transparent || parts.length<8 || parts.some(g=>g.index)) continue;
    const buckets=new Map();
    for (const part of parts) {
      part.computeBoundingBox();
      const b=part.boundingBox, at=b.getCenter(new Vector3());
      const x=Math.round(at.x/7), y=Math.floor(at.y/5), depth=Math.round(-at.z/6);
      const key=depth*10000+y*100+x;
      if(!buckets.has(key)) buckets.set(key,{key,box:b.clone(),list:[]});
      const cell=buckets.get(key);
      cell.box.union(b);cell.list.push(part);
    }
    const cells=[...buckets.values()].sort((a,b)=>a.key-b.key);
    let cursor=0;
    parts.length=0;
    for(const cell of cells) {
      cell.start=cursor;
      for(const part of cell.list) {parts.push(part);cursor+=part.attributes.position.count;}
      cell.end=cursor;
      cell.box.expandByScalar(.04);
      delete cell.list;
    }
    tables.set(name,cells);
  }
  model.finish(shadows);
  const spans=[];
  for (const o of model.g.children) {
    const cells=tables.get(o.name);
    if(cells && o.isMesh && !o.geometry.index && o.geometry.attributes.position.count===cells[cells.length-1].end)
      spans.push({g:o.geometry,cells});
  }
  return (clip,baking)=>{
    for(const {g,cells} of spans) {
      // The one-time sun bake sees the whole room, even behind the camera.
      if(baking){g.setDrawRange(0,Infinity);continue;}
      let i=0,j=cells.length-1;
      while(i<=j && !clip.intersectsBox(cells[i].box)) i++;
      while(j>=i && !clip.intersectsBox(cells[j].box)) j--;
      if(i>j)g.setDrawRange(0,0);
      else g.setDrawRange(cells[i].start,cells[j].end-cells[i].start);
    }
  };
}

export function director() {
  const clip=new Frustum(), projection=new Matrix4();
  const begin=cam=>clip.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const select=(M,cam,p,dt,step,quality,baking)=>{
    const w=M.w, inRide=p.ride?.w===w, hero=p.mouth===w||inRide||p.mode==='cast'&&p.castN===w.n;
    const gap=cam.position.distanceTo(M.bound.center);
    const visible=baking||hero||clip.intersectsSphere(M.bound);
    M.g.visible=visible;
    const switchAt=quality>=3?28:quality===0?42:36;
    M.lod(!baking && !hero && gap>switchAt+(M.far.visible?-3:1));
    const ring=M.ring?.group;
    if(ring)ring.visible=!p.ride && p.mode!=='memory' && gap<53 && clip.intersectsSphere(M.ringBound);
    M.elapsed+=dt;
    if(!visible){M.active=false;return 0;}
    const frameGap=gap<25||hero ? 0 : gap<45||w.n>=9 ? 2 : 4;
    if(M.active && frameGap>0 && (step+w.n)%frameGap && M.elapsed<.12)return 0;
    const elapsed=Math.min(.12,M.elapsed); M.elapsed=0; M.active=true;
    return elapsed||dt;
  };
  return {begin,select,clip};
}

export function beads(mats,drops) {
  const profile=[[0,0],[.16,.05],[.215,.17],[.17,.31],[.07,.46],[0,.60]];
  const geo=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y-.28)),12);
  const cs=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<cs.length;i+=3){cs[i]=.73;cs[i+1]=.82;cs[i+2]=1;}
  geo.setAttribute('color',new BufferAttribute(cs,3));
  const mesh=new InstancedMesh(geo,mats.metal,drops.length);
  mesh.frustumCulled=false;
  mesh.name='Quicksilver drops';
  const m=new Matrix4();
  return {mesh,frame(p,camera){
    let n=0;
    for(const d of drops) {
      if(p.caught.has(d.i)||!p.dropLive(d.i))continue;
      const dx=d.x-camera.x,dy=d.y-camera.y,dz=-d.s-camera.z;
      const scale=clamp((63-Math.sqrt(dx*dx+dy*dy+dz*dz))/9);
      if(!scale)continue;
      m.makeScale(scale,scale,scale).setPosition(d.x,d.y+.08*Math.sin(p.t*2.1+d.i),-d.s);
      mesh.setMatrixAt(n++,m);
    }
    mesh.count=n; mesh.visible=n>0; mesh.instanceMatrix.needsUpdate=true;
  }};
}
