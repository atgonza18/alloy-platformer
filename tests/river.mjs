// No WebGL context, save data, or devices. Coordinates and inputs are those of the actual hall.
import assert from 'node:assert/strict';
import { Bench, STEP } from '../src/bench/trail.js';
import { forks, lift, SHELF_LANE } from '../src/bench/channels.js';
import { WORLDS, RUNGS } from '../src/bench/layout.js';

function steer(p, x=0, s=0, frames=1) {
  const l = Math.max(1, Math.hypot(x,s));
  const input = {x:x/l,s:s/l,side:x/l,forward:s/l,look:0};
  for (let k=0;k<frames;k++) p.step(STEP,input);
}
function fromCompass(p,form,branch,early=0) {
  p.welcome(0);
  p.shape(form);
  assert.equal(p.mode,'run');
  const fork = -branch[0].z + early;
  for (let n=0;n<1200 && p.mode==='run' && p.ground?.id!=='shelf';n++){
    steer(p,p.s>=fork && p.s<fork+3.7 ? branch.side : 0,1);
  }
}
for (const form of [1,3]) {
  for (const w of WORLDS) {
    const p = new Bench();
    const branch = w.n>6 ? lift : forks[w.n-1];
    fromCompass(p,form,branch,-.15);
    if(w.n>6) {
      assert.equal(p.ground?.id,'shelf','jump to upper rail');
      assert.ok(Math.abs(p.s-SHELF_LANE)<.1 && Math.abs(p.x-9)<.1);
      for(let i=30;i<=33;i++)assert.ok(p.caught.has(i),'airborne drop '+i);
      assert.equal(p.form,form,'hold the selected form through the bounce');
      for (let n=0;n<650 && p.mode==='run';n++){
        const dx=w.mx-p.x, turn=Math.abs(dx)<.8;
        steer(p,turn?0:Math.sign(dx),turn?1:0);
      }
    }
    assert.equal(p.mode,'ride','enter '+w.name+' from '+p.x+','+p.s);
    assert.equal(p.ride.n,w.n);
    assert.equal(p.deaths,0);
  }
  console.log('PASS '+(form===1?'Melt':'Ball')+' reaches ten correct rings from spawn, including four via the pincushion');
}
{
  const p=new Bench();
  p.shape(1);
  steer(p,0,1,150);
  assert.equal(p.lane.id,0);
  steer(p,0,0,60);
  const x=p.x,s=p.s;
  steer(p,0,0,60);
  assert.equal(p.x,x);
  assert.equal(p.s,s);
  p.jump();steer(p,1,0,2);
  assert.equal(p.lane,null);assert.ok(p.vy>0);assert.equal(p.form,0);
  p.jump();assert.equal(p.form,4);
  console.log('PASS Release comes to rest, jump releases the channel, double jump inflates');
}
{
  const ev=[],p=new Bench(e=>ev.push(e));
  p.welcome(0);assert.equal(p.mode,'tour');
  steer(p,0,0,645);assert.equal(p.mode,'run');
  assert.deepEqual(ev.slice(0,2),['tour','tourEnd']);
  const next=new Bench();next.load(p.save());next.welcome(0);assert.equal(next.mode,'run');
  for(const skip of [b=>b.jump(), b=>steer(b,0,1), b=>b.flip(), b=>b.shape(1)]) {
    const b=new Bench();b.welcome(0);skip(b);assert.equal(b.mode,'run');assert.equal(b.introduced,true);
  }
  for (const reason of ['calm','cast','home']) {
    const b=new Bench();b.calm=reason==='calm';
    if(reason==='cast')b.queue.push(4);
    b.welcome(reason==='home'?6:0);
    assert.equal(b.mode,'run');
    if(reason==='cast'){steer(b,0,0,120);assert.equal(b.mode,'cast');assert.equal(b.castN,4);}
  }
  console.log('PASS The first tour runs once, skips immediately, and gives way to reduced motion, new casts and returns');
}
{
  const events=[],p=new Bench((name,data)=>events.push([name,data]));
  assert.equal(p.drops.length,55);
  for(let n=0;n<=10;n++){
    p.count=n;
    assert.equal(p.drops.filter(d=>p.dropLive(d.i)).length,39+n+(n===10?6:0));
  }
  p.load({v:1,caught:[0,0,4,55,-1,null,2.2,'6'],keepsake:true});
  assert.deepEqual([...p.caught],[0,4]);assert.equal(p.keepsake,false);
  const all=p.drops.map(d=>d.i);
  p.load({v:1,caught:all.slice(0,-1),introduced:true});
  steer(p,0,0,100);assert.equal(p.mode,'run');
  const last=p.drops.at(-1);
  p.place(last.x,last.s,last.y-.7);steer(p,0,0,4);
  assert.equal(p.mode,'memory');assert.equal(p.caught.size,55);
  steer(p,0,0,1120);assert.equal(p.mode,'run');assert.ok(p.keepsake);
  assert.deepEqual(events.filter(a=>a[0]==='knock').map(a=>a[1]),[1,2,3,4]);
  const q=new Bench();q.load(p.save());q.welcome(0);q.place(-4,59,0);
  steer(q,0,0,180);assert.equal(q.mode,'run');assert.equal(q.keepsake,true);
  q.spin();assert.equal(q.mode,'memory');steer(q,0,0,45);q.jump();assert.equal(q.mode,'run');
  const c=new Bench();c.calm=true;c.load({v:1,caught:all});c.welcome(0);
  steer(c,0,0,122);assert.equal(c.mode,'memory');
  steer(c,0,0,700);assert.ok(c.keepsake);assert.equal(c.knocked,0);
  console.log('PASS 55-drop gating, old saves, actual last pickup, four knocks, replay, skip and reduced motion');
}

{
  const p=new Bench();
  p.count=10;
  for(const d of p.drops){
    if(d.i>=30 && d.i<=33)continue; // The four airborne drops use the actual bounce tests above.
    p.place(d.x,d.s,d.y-.7);
    p.enter('run');p.caught.clear();steer(p,0,0,12);
    assert.ok(p.ground && p.caught.has(d.i),'pickup blocked by scenery at drop '+d.i);
  }
  p.place(0,76,12);p.caught.clear();
  steer(p,0,0,6);p.shape(2);p.jump();
  steer(p,0,1,80);steer(p,0,0,70);steer(p,-1,0,73);steer(p,1,0,155);
  assert.equal(p.ground.id,'rul');
  assert.deepEqual([...p.caught],[24,25,26]);
  console.log('PASS All 51 stationary pickups have clear contact, including a spring jump onto the ruler and a sweep of its three drops');
}
{
  const p=new Bench();
  p.count=10;p.place(-2.3,67.25,12);steer(p,0,0,20);
  for(const target of [...RUNGS,{id:'rafter',x:0,s:74}]) {
    const aim=()=>steer(p,(target.x-p.x)*1.34,(target.s-p.s)*1.34);
    for(let u=0;u<10;u++)aim();
    p.jump();
    for(let j=0;j<180;j++){aim();if(p.ground)break;}
    assert.equal(p.ground?.id,target.id);
  }
  assert.deepEqual([...p.caught],RUNGS.map((_,i)=>i+39));
  console.log('PASS Ten consecutive jumps from the shelf to the overhead beam, collecting every rung drop');
}
{
  for(const form of [1,3]){
    const p=new Bench();p.shape(form);
    for(let i=0;i<915;i++)steer(p,p.s>=53.36?1:0,1);
    assert.equal(p.ground?.id,'shelf');
    assert.equal(p.mode,'run');
    assert.equal(p.form,form);
    assert.ok(p.x>15);
  }
  console.log('PASS Holding the launch diagonal rides the upper rail past Twinrail until the player steers in');
}
{
  const p=new Bench();
  p.arriveFrom(1);p.welcome(1);
  assert.equal(p.mode,'run');
  const next=new Bench();next.load(p.save());next.welcome(0);assert.equal(next.mode,'tour');
  console.log('PASS Returning from a first world preserves the intro for the next fresh visit');
}
