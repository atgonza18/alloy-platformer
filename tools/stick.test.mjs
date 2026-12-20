import assert from 'node:assert/strict';
import {bindStick} from '../src/stick.mjs';
import {steadyDepth, follow} from '../src/motion.mjs';

const base=new EventTarget(), events=new EventTarget();
let reads=0, writes=0, transform='', width=120;
base.getBoundingClientRect=()=>{reads++;return {left:10,top:20,width,height:width}};
base.setPointerCapture=()=>{throw Error('Simulate capture failure')};
const knob={style:{set transform(v){writes++;transform=v}}};
const stick=bindStick(base,knob,events);
const send=(type,id,x=70,y=80,primary=id===1)=>{
  const e=Object.assign(new Event(type,{cancelable:true}),{
    pointerId:id,clientX:x,clientY:y,button:0,pointerType:'touch',isPrimary:primary
  });
  (type==='pointerdown'?base:events).dispatchEvent(e);
};
send('pointerdown',1);
send('pointermove',1,73,76);
assert.equal(Math.hypot(stick.x,stick.y),0,'dead zone');
for(let i=0;i<120;i++)send('pointermove',1,70,79-i);
assert.equal(reads,1);
assert.equal(writes,0);
stick.paint();stick.paint();
assert.equal(writes,1);
assert.equal(stick.y,1);
send('pointerdown',2,34,80);
send('pointerup',2);
send('lostpointercapture',1);
send('pointermove',1,190,-40);
assert.equal(stick.pointer,1);
assert.ok(Math.abs(stick.x-Math.SQRT1_2)<1e-6 && Math.abs(stick.y-Math.SQRT1_2)<1e-6);
width=100;
events.dispatchEvent(new Event('resize'));
send('pointermove',1,60,70);
assert.equal(Math.hypot(stick.x,stick.y),0);
assert.equal(reads,2);
send('pointercancel',1);
assert.equal(stick.pointer,null);
assert.equal(transform,'');
send('pointerdown',1,54,99);
send('pointerdown',5,110,70,true);
assert.equal(stick.pointer,5,'new primary after interruption');
send('pointerup',1);
assert.equal(stick.x,1);
send('pointerup',5);
assert.equal(stick.x,0);
assert.equal(stick.pointer,null);
console.log('Passed joystick capture fallback, two fingers, cancellation, resize and coalesced paint.');

// A constant lens depth should survive every steering angle and reversal.
// Keep sideways and vertical camera damping for the platforming view.
for(const hz of [30,45,60,90,120]){
  const aim={x:0,y:3,z:0}, runner={x:0,y:5,z:0};
  for(let i=0;i<2*hz;i++){
    const yaw=i*3.1/hz, x=Math.sin(yaw),z=Math.cos(yaw);
    const speed=i<hz?-7:7;
    const ox=runner.x,oz=runner.z;
    runner.x+=(x*speed+3*z)/hz;runner.z+=(z*speed-3*x)/hz;
    aim.x=follow(aim.x,ox,runner.x,15,1/hz);
    aim.z=follow(aim.z,oz,runner.z,15,1/hz);
    const lateral=aim.x*z-aim.z*x;
    steadyDepth(aim,runner,yaw);
    assert.ok(Math.abs((aim.x-runner.x)*x+(aim.z-runner.z)*z)<1e-9);
    assert.ok(Math.abs(aim.x*z-aim.z*x-lateral)<1e-9);
    assert.equal(aim.y,3);
  }
}
console.log('Passed touch camera depth, turn and reversal checks at 30–120 Hz.');
