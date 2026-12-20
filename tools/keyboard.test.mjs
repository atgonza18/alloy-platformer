// Test keyboard steering, recentering and layout fallback without a page.
import assert from 'node:assert/strict';
import {layoutFor,keyboardAxes,keyboardLook,resetLook,centerBehind} from '../src/keyboard.mjs';

for(const id of ['arrows','wasd','classic'])assert.equal(layoutFor(id),id);
for(const id of [null,undefined,'__proto__','constructor','new'])assert.equal(layoutFor(id),'wasd');
const axes=(layout,...codes)=>keyboardAxes({},Object.fromEntries(codes.map(k=>[k,true])),layout);
assert.deepEqual(axes('wasd','KeyW','ArrowRight'),{forward:1,side:0,x:1,y:0});
assert.deepEqual(axes('arrows','ArrowUp','KeyD'),axes('wasd','KeyW','ArrowRight'));
assert.deepEqual(axes('classic','ArrowRight','KeyW','ArrowUp'),{forward:1,side:1,x:0,y:0});
assert.deepEqual(axes('classic','ArrowRight','KeyA','KeyW','ArrowDown'),{forward:0,side:0,x:0,y:0});
assert.deepEqual(axes('arrows','KeyD','KeyA','ArrowDown'),{forward:-1,side:0,x:0,y:0});

function turn(hz){
  const cam={yaw:0,pitch:.3};resetLook(cam);
  const active=axes('wasd','ArrowRight','ArrowDown'),still=axes('wasd');
  for(let i=0;i<hz/2;i++)keyboardLook(cam,active,1/hz);
  const held=cam.yaw;
  for(let i=0;i<hz;i++)keyboardLook(cam,still,1/hz);
  assert.equal(cam.lookX,0);
  assert.ok(Math.abs(cam.yaw+1.25)<.00006 && Math.abs(cam.pitch-1.03)<.00006);
  return held;
}
for (const hz of [30,48,60,90,120,144])assert.ok(Math.abs(turn(hz)-turn(60))<.000001);
const cam={yaw:Math.PI-.1,pitch:.72};
centerBehind(cam,.1);
assert.ok(Math.abs(cam.recenter-Math.PI-.1)<1e-7);
for(let i=0;i<40;i++)keyboardLook(cam,{x:0,y:0},1/60);
assert.equal(cam.recenter,null);assert.equal(cam.pitch,.3);
assert.ok(Math.abs(cam.yaw-Math.PI-.1)<1e-7);
centerBehind(cam,Math.PI);
keyboardLook(cam,axes('wasd','ArrowUp'),1/60);
assert.equal(cam.recenter,null);
resetLook(cam);assert.equal(cam.lookY,0);
console.log('Three keyboard layouts, refresh-independent turns, centering and manual override passed.');
