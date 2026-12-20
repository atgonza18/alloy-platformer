// CPU-only checks. No browser or GPU is required.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeCell } from '../src/cells.mjs';
import { FinishTile, UV_SCALE, topFinish, flutes } from '../src/surfaces.js';
import { Character, FORM } from '../src/character.js';
import { K, CHANNELS } from '../src/sculpt.js';
import { KILN_SCALE, strideAngle, strideLength } from '../src/motion.mjs';

const stats = {bytes:0,triangles:0,vertices:0};
const shapes=[
  new THREE.BoxGeometry(2,1,3),
  new THREE.OctahedronGeometry(.5,0).translate(0,2,0),
  new THREE.SphereGeometry(.6,13,12).translate(1,-1,0)
];
const attributes=['position','normal','color','sparkle','rock'];
for(const shape of shapes) {
  const n=shape.attributes.position.count;
  for(const name of attributes.slice(2)){
    const size=name==='color'?3:1;
    const a=Float32Array.from({length:n*size},(_,i)=>2*Math.sin(i));
    shape.setAttribute(name,new THREE.BufferAttribute(a,size));
  }
}
const merged=mergeCell(shapes,attributes,stats);
assert.ok(merged.index.array instanceof Uint16Array);
const expanded=merged.toNonIndexed();
for(const name of attributes) {
  const expected=shapes.flatMap(g=>Array.from((g.index?g.toNonIndexed():g).attributes[name].array));
  assert.deepEqual(Array.from(expanded.attributes[name].array),expected);
}
assert.ok(stats.bytes < stats.triangles*3*44);
const large=new THREE.BufferGeometry();
large.setAttribute('position',new THREE.BufferAttribute(new Float32Array(65538*3),3));
const indexed=mergeCell([large,shapes[0]],['position'],stats);
assert.ok(indexed.index.array instanceof Uint32Array);
assert.equal(indexed.index.getX(65538),65538+shapes[0].index.getX(0));

// The bridge uses negative repeats and a hard seam between top and side.
// Bake before moving each part and keep the coordinates in 16 bits per axis.
const deck=topFinish(new THREE.BoxGeometry(4,1,9).translate(2,0,-6),
  FinishTile.OBSERVATORY,2,-6,4,3);
const drum=flutes(new THREE.CylinderGeometry(2,2,4,12),4);
const finish=deck.attributes.finish;
const corners=[];
for(let i=0;i<finish.count;i++){
  if(deck.attributes.normal.getY(i)===1){
    assert.equal(finish.getZ(i),FinishTile.OBSERVATORY);
    corners.push([finish.getX(i)/UV_SCALE,finish.getY(i)/UV_SCALE]);
  } else assert.equal(finish.getZ(i),FinishTile.BRUSH);
}
assert.deepEqual(corners.sort(),[[0,-1],[0,2],[1,-1],[1,2]]);
const wrapped=drum.attributes.finish;
assert.equal(wrapped.getX(12),4*UV_SCALE);
assert.equal(wrapped.getZ(12),FinishTile.FLUTING);
const before=[...finish.array,...wrapped.array];
const batch=mergeCell([deck.rotateY(.7),drum.translate(-3,0,12)],['position','finish'],stats);
const after=batch.attributes.finish;
assert.ok(after.array instanceof Int16Array && !after.normalized);
assert.deepEqual([...after.array],before);
for(let i=0;i<batch.index.count;i+=3) {
  const tile=j=>after.getZ(batch.index.getX(i+j));
  assert.equal(tile(0),tile(1));
  assert.equal(tile(0),tile(2));
}
console.log('Passed textured deck seams, cylindrical wrapping and packed surface batching.');

const person=new Character(null);
const B=person.mesh.geometry;
assert.ok(B.index.array.every(i=>i<B.attributes.position.count));
for (const name of Object.keys(B.attributes))assert.ok(B.attributes[name].array.every(Number.isFinite),name);
// Check the shipped mesh and C++ curves, including the eyelid and eye
// anchors, rather than recreating a separate procedural walk for the test.
const {influences,weights}=B.attributes;
assert.ok(influences.array.every(i=>i<K.count));
for(let i=0;i<weights.array.length;i+=4){
  const w=weights.array;
  assert.equal(w[i]+w[i+1]+w[i+2]+w[i+3],255);
}
const motion=person.motion;
assert.equal(person.rig.poses.run.length,10*28*CHANNELS);
assert.equal(person.rig.poses.idle.length,180*CHANNELS);
for (const run of [.32,.48,.73,1]) for(const leg of [0,1])for(const cycle of [0,3,9]){
  const stride=strideLength(run);
  let planted;
  for(let i=0;i<=28;i++){
    const d=stride*i/(4*28);
    motion.sample(0,{run,grounded:true,form:FORM.SOLID,t:0,phase:Math.PI*(2*cycle+leg)+strideAngle(d,run)});
    motion.body();
    const limb=motion.now.limbs[leg];
    const plant=limb.foot.z*KILN_SCALE+d;
    planted??=plant;
    // Quantisation in the pose file is to the nearest 1/8192.
    assert.ok(Math.abs(plant-planted)<.00013);
    assert.ok(Math.abs(limb.foot.y-.13)<.00008);
    for(const [name,joint] of [['hand',K.hand],['foot',K.foot]]){
      const anchor=motion.bind.limbs[leg][name].clone().applyMatrix4(person.rig.joints[joint+leg]);
      assert.ok(anchor.distanceTo(limb[name])<1e-6);
    }
  }
}
console.log('Kiln skin weights, real stride contacts and both wrist and ankle anchors passed.');
const state={form:0,t:0,phase:0,run:0,air:0,vy:0,roll:0,charge:0,wave:0,acc:new THREE.Vector3(),
  pour:null,mass:34,slam:0,boost:0,juggle:0,attitude:0,cheer:0,hasPack:true,hasHarness:true,attack:0,
  mag:0,hang:0,throwK:0};
let step=0;
function advance(n) {
  while(n-- > 0){
    const dt=[1/120,1/60,1/60,1/30,.05][step++%5];
    state.t+=dt; state.phase+=dt*12; state.roll+=dt*15;
    person.update(dt,state);
    const {start,count}=B.drawRange;
    assert.ok(start>=0 && count>0 && count%3===0 && start+count<=B.index.count);
    for(const matrix of person.uniforms.uJoints.value)
      assert.ok(matrix.elements.every(Number.isFinite),'finite joint matrix at '+step);
  }
}
const counts={};
for (const [form,key] of [[0,'solid'],[1,'pool'],[2,'spring'],[3,'ball'],[4,'inflate'],[0,'solid']]) {
  person.morph();
  state.form=form; state.run=+(form===FORM.SOLID);
  advance(46);
  assert.deepEqual([B.drawRange.start,B.drawRange.count],person.rig.ranges[key]);
  counts[key]=B.drawRange.count/3;
}
state.wave=1;state.title=true;state.run=0;
advance(80);
const drop=new THREE.Vector3().setFromMatrixPosition(person.rig.joints[K.drops]);
assert.ok(drop.y>motion.now.limbs[1].hand.y+.5);
assert.ok(motion.present>.99);
assert.equal(person.group.scale.x,KILN_SCALE);
assert.ok(new THREE.Vector3().setFromMatrixPosition(person.rig.joints[K.eye])
  .distanceTo(new THREE.Vector3(0,0,.365).applyQuaternion(motion.chest).add(motion.now.head))<.00001);
state.wave=0;state.title=false;
advance(20);
assert.equal(B.drawRange.count,person.rig.ranges.greeting[1]);
const temp=new THREE.Vector3();
for (const get of ['nozzlePos','handPos','ringPoint']) assert.ok(person[get](1,temp).toArray().every(Number.isFinite));
assert.ok(counts.ball<counts.solid/5);
for (const [name,group] of [['pack',person.pack],['harness',person.harness]]) {
  let draws=0;
  group.traverse(obj=>{if(obj.isMesh)draws++;});
  assert.ok(draws<16,name+' batching');
  console.log(name,draws,'meshes including animated parts');
}
state.form=FORM.PUDDLE;
state.pour={top:1.95,prog:.4,land:0};advance(24);
state.pour=null;state.form=0;state.wave=0;state.attack=1;advance(24);
console.log('Per-form triangles',counts);
console.log('Passed lossless scenery batching, index widths, pose transitions, gear and pouring checks.');
