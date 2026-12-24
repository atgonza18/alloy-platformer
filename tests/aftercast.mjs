// Step the actual train simulation at 120Hz, including foes and moving decks.
import assert from 'node:assert/strict';
import {Twin,STEP,LEN} from '../src/rails/trail.js';
import {arm} from '../src/rails/foes.js';
import {decks,plugs} from '../src/rails/layout.js';
arm(Twin);
const events=[];
const p=new Twin((name,d)=>events.push([name,d]));
function spawn(x,s,y=0) {
  p.reset(); p.owned=true; p.finishGift(); events.length=0;
  p.x=x; p.s=s; p.y=p.py=y;
  p.ground=p.floorAt(x,s,y+0.1)?.ref; p.safe = p.ground;
}
function run(n,x=0,s=0){const l=Math.max(1,Math.hypot(x,s));const q={x:x/l,s:s/l,side:x/l,forward:s/l,look:0}; for(let j=0;j<n;j++)p.step(STEP,q)}
function go(x,s,n=600,rad=0.45){for(let i=0;i<n;i++){const a=x-p.x,b=s-p.s, d=Math.hypot(a,b); if(d<rad)break;run(1,a,b);}}

const saw = name => events.some(([n]) => name === n);

// Feed non-identical samples through a tape boundary, compare every pose.
spawn(-9,86);
const track=[];
for(let i=0;i<575;i++){
  run(1,.55*Math.sin(i*.041),0);
  track.push(p.x);
}
p.flip();
for(let i=0;i<p.rec.max;i++) {
  run(1);
  assert.equal(p.echo.x,track[track.length-p.rec.max+i]);
}
assert.equal(p.echo.state,'hold');

// Route around a loose drop instead of through it. Only the pulse touches it.
spawn(-12,129); run(500); p.flip();
go(-12,126); go(-6,126); go(-6,129); run(15);
assert.equal(p.caught.size,0);
p.spin(); run(54);
assert.deepEqual([...p.caught].map(q=>[q.x,q.s]),[[-9,129]]);

// Original replay preserves chronological order after wrapping and is immutable.
spawn(-9,86); run(510);
const rows=p.rec.max, first=p.past.x;
p.flip();
assert.equal(p.echo.n,rows); assert.equal(p.echo.len,LEN);
assert.equal(p.echo.tape[0],first); assert.equal(p.linkStatus.kind,'replay');
run(34,1); const from=p.x;
p.flip(); assert.equal(p.echo.x,from); assert.equal(p.x,first);
assert.equal(p.linkStatus.kind,'swap');
assert.equal(p.echo.tape[0],first);
p.retry(); assert.equal(p.relay,null); assert.equal(p.memN,0);

// Continuous greenhouse route. No warps after the first pedal.
spawn(-12,77.4); run(1); p.flip();
assert.equal(p.echo.anchor,'pedal'); assert.equal(p.linkStatus.kind,'anchor');
go(-6,77.4); run(12); assert.ok(p.pulled.has('les1'));
assert.ok(plugs.find(q=>q.id==='g-les1').broken);
go(-9,79.4); go(-9,86);
assert.match(p.objective(),/vault/);
p.jump(); run(43,0,1);
assert.ok(p.linkStatus.perfect); p.flip(); assert.ok(p.echo.perfect);
assert.ok(p.vaulted); assert.equal(p.linkStatus.kind,'vault');
run(110,0,1); assert.equal(p.ground.id,'lesson2');
go(-9,109,400,.60); run(12);
p.flip(); run(53,0,1); p.jump(); run(218,0,1);
assert.ok(p.s>123 && p.y===0 && p.ground);
assert.equal(p.deaths,0); assert.equal(p.hits,0);
assert.ok(!p.held.has('les3'));

// The air twin can pull Kiln out of a missed jump, without rearming a vault.
spawn(-9,86); run(20); p.jump(); run(18,0,1);
const height=p.y, station=p.s;
p.flip(); assert.ok(!p.echo.perfect && p.vy>12);
run(33,0,1); p.flip();
assert.equal(p.y,height); assert.equal(p.s,station); assert.ok(!p.canVault());

// The pumpcar carries the pinned twin instead of sliding out from under it.
spawn(0,234.6,1.4); run(1); p.flip(); go(0,239.4); run(630);
assert.ok(p.held.has('pump'));
assert.equal(p.echo.on,decks.find(d=>d.id==='pumpcar'));
assert.ok(Math.abs(p.echo.s-259.6)<.01 && p.s>263);

// Crossing a live dining roof and firing back to a waiting partner rings
// both gongs, throws an intervening enemy and opens the cake platform.
spawn(-13.4,137); run(8); p.flip();
assert.equal(p.echo.anchor,'bell'); p.shape(2); run(30,.59,.83);
p.jump(); go(-4.6,150,420,.75); run(53); p.spin();
assert.equal(p.linkStatus.kind,'pulse'); run(62);
assert.ok(p.pulled.has('gong') && p.pulled.has('pop2'));
assert.ok(saw('relayHit') && saw('relayEnd'));
const save=p.save(); assert.ok(!('relay' in save));
assert.ok(p.load(save)); assert.ok(p.owned && p.pulled.has('gong')); assert.equal(p.relay,null);

// A prior strike can still be recorded next to the first bell.
spawn(-13.4,137); run(40); p.spin(); run(20); p.flip();
assert.equal(p.echo.state,'run'); assert.ok(!p.echo.anchor);

// The boss can request a cast even in the first simulation frame.
spawn(-9,86); p.boss=true; assert.ok(p.call()); assert.ok(p.ghost());
console.log('Aftercast passed: 480-frame replay, remote collection, swap, greenhouse, vault recovery, pumpcar, gongs, combat, save/load, boss cast.');
