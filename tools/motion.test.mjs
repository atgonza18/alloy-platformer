// Synthetic timing tests only. No rendering or browser needed.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { FramePacer, RenderPose, follow, cameraReach, followZoom } from '../src/motion.mjs';

function simulate(hz, target, jitter = 0) {
  const clock = new FramePacer();
  const draws = [];
  for (let i = 0; i < hz * 5; i++) {
    const now = i * 1000 / hz + Math.sin(i * 1.37) * jitter;
    if (clock.due(now, target)) draws.push(now);
  }
  return draws;
}

for (const hz of [60, 75, 90, 120, 144, 165]) {
  for (const cap of [30, 60]) {
    const frames = simulate(hz, cap);
    assert.equal(frames.length, cap * 5);
    const intervals = frames.slice(1).map((x, i) => (x - frames[i]) * hz / 1000);
    assert.ok(Math.max(...intervals) <= Math.ceil(hz / cap) + .001);
    assert.ok(Math.min(...intervals) >= Math.floor(hz / cap) - .001);
  }
}
for (const jitter of [.8, 2, 3.9]) assert.equal(simulate(60, 60, jitter).length, 300);
const clock = new FramePacer();
assert.ok(clock.due(0,60) && clock.due(6000,60));
assert.ok(!clock.due(6002,60));
assert.ok(clock.due(6003,30));
clock.reset();
assert.ok(clock.due(6004,30));

const p = {pos:new Vector3(),yaw:0,roll:0};
const picture = new RenderPose(p);
let time = 0, remainder = 0, cam = 0, last = 0;
const step = 1 / 120;
for (let i = 0; i < 300; i++) {
  const dt = [16.1,17.3,15.8,17.4,33.2][i % 5] / 1000;
  remainder += dt;
  time += dt;
  while (remainder >= step) {
    picture.remember(p);
    p.pos.z -= 7 * step;
    p.roll += 12 * step;
    remainder -= step;
  }
  picture.sample(p, remainder / step);
  assert.ok(Math.abs(picture.pos.z + 7*(time-step)) < 1e-8);
  assert.ok(Math.abs(picture.roll - 12*(time-step)) < 1e-8);
  cam = follow(cam, last, picture.pos.z, 15, dt);
  if (time > 1.4) assert.ok(Math.abs(cam-picture.pos.z-7/15) < .00001);
  last = picture.pos.z;
}
p.yaw = Math.PI-.1;
picture.remember(p);
p.yaw = -Math.PI+.1;
picture.sample(p,.5);
assert.ok(Math.abs(picture.yaw-Math.PI) < 1e-8);
p.pos.z += 20;
picture.sample(p, .2);
assert.equal(picture.pos.z,p.pos.z);
console.log('Passed 30/60 FPS pacing at 60–165 Hz, jitter, sleep, constant-speed motion, camera, angle wrap and teleport checks.');


// A real obstruction should limit the camera. A grazed edge should ease
// it in. A wall behind the origin and a floor under the boom should not.
const origin=new Vector3(0,1.25,0), ray=new Vector3(0,0,1);
const box=(x,y,z,w,h,d)=>({min:new Vector3(x,y,z),max:new Vector3(x+w,y+h,z+d)});
const wall=box(-1,0,3,2,4,.4), floor=box(-12,-2,-12,24,2,24);
const reach=(obs=wall)=>cameraReach(origin,ray,6.4,[obs]);
assert.ok(reach()<=2.7 && reach()>2.5);
assert.equal(reach({...wall,noCam:true}),6.4);
assert.equal(reach({...wall,off:true}),6.4);
assert.equal(reach({...wall,grate:true}),6.4);
assert.equal(reach(box(-1,0,-1,2,5,.625)),6.4);
assert.equal(reach(floor),6.4);
let prev=reach();
for(let i=1;i<=80;i++){
  origin.x=i*.05;
  const d=reach();
  assert.ok(d>=prev-1e-7 && d-prev<.25);
  prev=d;
}
origin.x=0;prev=6.4;
for(let i=0;i<=150;i++){
  const pitch=(12-i)*.003;
  ray.set(0,Math.sin(pitch),Math.cos(pitch));
  const d=reach(floor);
  assert.ok(Math.abs(d-prev)<.14);
  assert.ok(1.25+ray.y*d>=.29999);
  prev=d;
}
console.log('Passed corner, wall, floor and camera clearance checks.');


const zoomAt = hz => {
  const cam={zoom:10.6,zoomVelocity:0};
  let previous=cam.zoom;
  for(let i=0;i<hz/2;i++){
    followZoom(cam,5.8,1/hz);
    assert.ok(cam.zoom<=previous && cam.zoom>5.8);
    assert.ok(previous-cam.zoom<19/hz);
    if(i===0 && hz===60)assert.ok(previous-cam.zoom<.07);
    previous=cam.zoom;
  }
  return cam.zoom;
};
for(const hz of [30,48,60,90,120]) assert.ok(Math.abs(zoomAt(60)-zoomAt(hz))<1e-8);
console.log('Passed smooth zoom and refresh-rate invariance checks.');
