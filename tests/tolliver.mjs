// node tests/tolliver.mjs. All movement and boss counters go through the
// ordinary stick and button methods. Only the initial court and fault
// injections (fall, lost echo and damage) are set up by the harness.
import assert from 'node:assert/strict';
import { Twin, STEP, COURT } from '../src/rails/trail.js';
import { arm, duelBot, FIGHT, stepOf, cues } from '../src/rails/foes.js';
import { tolliver } from '../src/rails/tolliver.js';
arm(Twin);
const idle = [0,0];
function court(lit=0) {
  const seen = [];
  const p = new Twin((e,d)=>seen.push(e));
  p.owned = p.unlocked = true;
  p.drain = 1;
  p.lights = new Set([1,2,3]);
  p.lit=lit;
  p.checkpoint=COURT;
  p.spawn(true);
  assert.equal(p.act,lit+1);
  return {p,seen};
}
function step(p,[x,s]=idle) {
  p.step(STEP,{x,s,look:0,hold:true});
  assert.ok(Number.isFinite(p.x+p.s+p.y+p.gap+p.wheelK));
}
function until(p,done,limit=70,control=duelBot) {
  for (let i=0;i<limit/STEP&&!done();i++) step(p,control(p));
  assert.ok(done(), 'stalled at '+[p.t,p.act,p.tolliver.state,stepOf(p)].join(' '));
}
const results=[];
for (const cadence of [1,12,30]) {
  const {p,seen}=court();
  const rig=cadence===1 ? tolliver({touch:true,u:{}}) : null;
  let input=idle,i=0;
  const phases=new Set(), leads=new Set();
  until(p,()=>p.won,85,()=>{
    if(i%cadence===0) input=duelBot(p);
    const st=stepOf(p);
    if(st) phases.add(st);
    for(const q of cues(p)) assert.ok(Number.isFinite(q.x+q.s+q.y));
    for(const w of p.steam) {
      if(w.tell>0 && !w.on) leads.add(w.id);
      if(w.on>.3) assert.ok(leads.has(w.id));
    }
    if(rig && i%10===0) {
      rig.follow(p,p.t,10*STEP);
      assert.ok(rig.own.uB.value.every(Number.isFinite));
      const pass=rig.group.children.find(o=>o.name.includes('pressure'));
      if(pass.visible) {
        assert.ok(pass.geometry.drawRange.count<=pass.geometry.index.count);
        assert.ok(pass.geometry.attributes.position.array.every(Number.isFinite));
      }
    }
    i++;
    return input;
  });
  for (const name of ['foe:ear','foe:valves','foe:giggle','foe:fly','foe:slide','foe:hug','won']) assert.ok(seen.includes(name),name);
  assert.equal(seen.filter(e=>e==='foe:bite').length,3);
  assert.equal(seen.filter(e=>e==='foe:both9').length,3);
  assert.equal(p.lit,3);
  assert.equal(p.wheelK,1);
  assert.ok(phases.has('parry') && phases.has('piston'));
  results.push({reactionMs:Math.round(cadence*STEP*1000),time: +p.t.toFixed(2),hits:p.hits});
  for(let j=0;j<6/STEP;j++) {
    step(p);
    if(rig && j%6===0) {
      rig.follow(p,p.t,6*STEP);
      assert.ok(rig.mouth.z > -FIGHT.front, 'Trunk turned backwards during the victory arc');
    }
  }
  assert.ok(seen.includes('foe:heart') && seen.includes('foe:lift'));
}
{
  const {p}=court();
  until(p,()=>stepOf(p)==='parry');
  const prev=p.shoes;
  until(p,()=>p.tolliver.relay.missed,4,()=>idle);
  assert.equal(p.shoes,prev);
  assert.equal(p.hits,1);
  until(p,()=>p.act===2);
  assert.equal(p.hp,3);
  assert.equal(p.save().acts,1);
  const restored=new Twin();
  restored.load(JSON.stringify(p.save()));
  assert.equal(restored.lit,1);
  restored.checkpoint=COURT;
  restored.spawn(true);
  assert.equal(restored.act,2);
}
{
  const {p,seen}=court(1);
  until(p,()=>stepOf(p)==='side');
  p.y=FIGHT.y-5;
  p.ground=null;
  p.edge9();
  assert.equal(p.fly9.why,'puff');
  until(p,()=>p.act===3);
  assert.ok(seen.includes('foe:puff'));
  p.hp=1;
  p.inv=0;
  p.hurt(1,0);
  until(p,()=>p.mode==='run'&&p.hp===3,5,()=>idle);
  assert.equal(p.act,3);
  assert.equal(p.lit,2);
}
{
  const {p}=court(2);
  until(p,()=>p.wheelK===.25);
  p.popEcho();
  until(p,()=>p.tolliver.state==='reverse',35,()=>idle);
  assert.equal(p.wheelK,.25);
  until(p,()=>p.tolliver.relay.stage==='piston');
  // Idling next to the brake cannot finish the fight.
  until(p,()=>p.tolliver.relay.piston>=1,3,()=>idle);
  assert.equal(p.wheelK,.75);
  until(p,()=>stepOf(p)==='hug');
  for(let j=0;j<9/STEP;j++) step(p);
  assert.equal(p.won,false);
  until(p,()=>p.won);
}
console.log('Tolliver passed. Clean and paced inputs, finite rig, miss, checkpoint, recovery, emergency reverse and rescue.',results);
