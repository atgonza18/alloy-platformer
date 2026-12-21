// Controller state and device-specific signs without a browser or WebGL.
import assert from 'node:assert/strict';
import { Controller, MenuRepeat, PAD } from '../src/gamepad.mjs';
import { padSign } from '../src/gamepad-ui.mjs';

function device() {
  return { connected:true, mapping:'standard', axes:[0,0,0,0],
    buttons:Array.from({length:17},()=>({value:0,pressed:false})) };
}
const c = new Controller();
const a = device(), b = device();
const raw = {...device(),id:'Generic USB',mapping:''};
const read = () => c.read([null,raw,a,b]);
raw.buttons[0].pressed = true;
c.read([null,raw]); assert.equal(c.connected,false);
c.read([{...raw,id:'Xbox Controller',axes:[0,0,0,0,-1,-1]}]); assert.equal(c.connected,false);
c.read([{...raw,id:'Xbox Controller'}]); assert.equal(c.down,PAD.A);
c.read([]); assert.ok(c.lost);
read(); assert.ok(c.connected); assert.equal(c.index,-1);
a.axes = [.08,-.1,.04,-.08];
read(); assert.ok(!c.active);
b.axes = [.585,0,0,-.6]; read();
assert.equal(c.index,3);
assert.ok(Math.abs(c.move.x-.5)<1e-8 && Math.abs(c.look.y-.5)<1e-8);
a.buttons[0].pressed = true;
b.axes = [1,-1,1,1]; read();
assert.equal(c.down,0);
assert.ok(Math.abs(Math.hypot(c.move.x,c.move.y)-1)<1e-8);
assert.ok(c.move.y>0 && c.look.y<0);
b.axes = [.12,-.1,.14,.13]; read();
assert.ok(!c.active);
b.axes = [0,0,0,0];
for (const [i,bit] of Object.values(PAD).entries()) {
  const key=b.buttons[i];
  key.value=1; key.pressed=true; read();
  assert.equal(c.down,bit); assert.equal(c.held,bit);
  read(); assert.equal(c.down,0); assert.equal(c.up,0);
  key.pressed=false; key.value=0; read();
  assert.equal(c.up,bit); assert.equal(c.held,0);
  read(); assert.equal(c.up,0);
}
b.buttons[6].pressed=true;
for (const [v,h] of [[.04,0],[.49,0],[.55,PAD.LT],[.44,PAD.LT],[.26,0]]) {
  b.buttons[6].value=v; read(); assert.equal(c.held,h);
}
b.buttons[6].pressed=false; b.buttons[6].value=0;
b.buttons[12].pressed=b.buttons[15].pressed=true; read();
assert.ok(Math.abs(c.move.x-Math.SQRT1_2)<1e-8 && c.move.x===c.move.y);
b.axes=[1,0,1,0]; b.buttons[9].pressed=true;
c.suspend(); read();
assert.ok(!c.active && !c.down && !c.up, 'refocusing requires fresh input');
b.connected=false; read(); assert.ok(c.lost && !c.active && !c.held);
read(); assert.ok(!c.down,'another held controller cannot dismiss a disconnect');
a.buttons[0].pressed=false; read(); a.buttons[0].pressed=true; read(); assert.equal(c.down,PAD.A);
a.connected=false; read(); assert.ok(c.lost && !c.connected && !c.active);
read(); assert.ok(!c.lost);
const repeat=new MenuRepeat();
assert.equal(repeat.read({x:0,y:.45},1),0);
assert.equal(repeat.read({x:0,y:1},2),PAD.UP);
assert.equal(repeat.read({x:0,y:.38},175),0);
assert.equal(repeat.read({x:0,y:1},401),PAD.UP);
assert.equal(repeat.read({x:-1,y:0},490),PAD.LEFT);
assert.equal(repeat.read({x:0,y:0},520),0);
assert.equal(repeat.read({x:-1,y:0},550),PAD.LEFT);
assert.match(padSign(['MOVE · W A S D','Jump with SPACE'])[1],/right stick/);
assert.match(padSign(['MOVE · LEFT STICK','JUMP'])[1],/Press A/);
assert.deepEqual(padSign(['MAG-GYRO HARNESS','Hold MAGNET','F throws it']),['MAG-GYRO HARNESS','Hold LT','X throws it']);
assert.equal(padSign(['THE STACK','Q, jump, then hold SPACE'])[1].includes('LT'),true);
console.log('Passed Xbox mapping, analog steering, drift, trigger hysteresis, menu repeat, unplug, focus recovery and pad tips.');
