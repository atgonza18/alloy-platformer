// node tests/pleat.mjs. No WebGL or DOM required. The only state injected
// is a legal court start, saved checkpoint or explicit player error.
import assert from 'node:assert/strict';
import { Fold, court, STEP, END, marks } from '../src/foldworks/trail.js';
import { arm, pleatStep, pleatBot } from '../src/foldworks/foes.js';
import { Vector3 } from '../src/lib.js';
import { frameCourt } from '../src/foldworks/view.js';
import { creatures } from '../src/foldworks/creatures.js';
arm(Fold);
function start(ribbon=0) {
  const events=[];
  const p=new Fold(name=>events.push({name}));
  p.events=events;
  p.owned=p.unlocked=true;
  p.checkpoint=court;
  p.lights=new Set(marks.filter(m=>m.light!==undefined).map(m=>m.light));
  p.lit=ribbon;
  p.spawn(true);
  assert.equal(p.boss,true);
  return p;
}
const still=()=>[0,0];
function step(p,[x,s]) {
  p.step(STEP,{x,s,look:0,hold:true});
  assert.ok(Number.isFinite(p.x+p.y+p.s+p.vy));
  assert.equal(typeof p.objective(),'string');
}
function until(p,done,seconds=45,control=pleatBot) {
  for(let i=0;!done() && i<seconds/STEP;i++)step(p,control(p));
  assert.ok(done(),['stall',p.mode,p.pleat?.stage,pleatStep(p),p.t.toFixed(2)].join(' '));
}
function checkRig(bird,p,frames) {
  bird.pose(p.t,{pull:p.won?0:1-.22*p.lit, warn:p.pleat.warning, freed:p.lit, joy:p.won?1:0},frames*STEP,p);
  const signals=bird.group.children.find(c=>c.name.includes('folded signals'));
  if(signals.visible) {
    const g=signals.geometry;
    assert.ok(g.drawRange.count<g.attributes.position.count,'folded signal buffer capacity');
    assert.equal(g.drawRange.count%3,0);
    assert.ok(g.attributes.dye.array.every(Number.isFinite));
  }
  if(p.won && p.modeAge>5.5) {
    // Once the flock has flown away, a complete bridge remains in place.
    assert.ok(signals.visible);
    const g=signals.geometry;
    let start=Infinity,end=-Infinity;
    for(let i=0;i<g.drawRange.count;i++) {
      const s=-g.attributes.position.getZ(i)-END;
      start=Math.min(start,s);
      end=Math.max(end,s);
    }
    assert.ok(start<=court.d/2 && start>=court.d/2-.3 && end>18,'bridge spans court to cloud');
  }
  bird.group.traverse(o=>{
    if(!o.geometry) return;
    assert.ok(o.matrixWorld.elements.every(Number.isFinite));
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(!o.geometry.attributes.normal || o.geometry.attributes.normal.array.every(Number.isFinite));
  });
}
const paced=[];
for (const [skip,digital] of [[1,false],[12,true],[24,false],[36,true],[48,false]]) {
  const p=start();
  const bird=skip===1 ? creatures({u:{},env:null}).pleat() : null;
  if(bird) {bird.group.position.set(court.x,court.y,-(END+10.5));bird.group.scale.setScalar(1.35);}
  let i=0,input=still(),saw=0,wing=0;
  const progress=new Set();
  until(p,()=>p.won,52,()=>{
    const cue=pleatStep(p);
    if(cue)progress.add(cue);
    if(p.atk?.kind==='wing') wing++;
    if(p.pleat?.stage==='glide')saw=Math.max(saw,p.pleat.drafts);
    if(i%skip===0) {
      input=pleatBot(p);
      if(digital)input=input.map(Math.round);
    }
    if(bird && i%15===0)checkRig(bird,p,15);
    i++;
    return input;
  });
  assert.equal(p.lit,3);
  assert.ok(p.done.has('keeper'));
  assert.equal(saw,2);
  assert.ok(wing>120);
  assert.ok(progress.has('guard') && progress.has('locked') && progress.has('fire') && progress.has('dive'));
  for(const name of ['wave','wing','dart','paperCast','paperCatch','paperGlide','paperStamp','paperDive','won'])
    assert.ok(p.events.some(e=>e.name===name),name);
  assert.equal(p.events.filter(e=>e.name==='catch').length,3);
  assert.equal(p.events.filter(e=>e.name==='won').length,1);
  if(skip===1)assert.equal(p.hits,0);
  assert.equal(p.save().ribbons,0);
  paced.push({inputMs:Math.round(skip*STEP*1000),digital,hits:p.hits,time:+p.t.toFixed(2)});
  if(bird)for(let j=0;j<6/STEP;j++) {
    step(p,still());
    if(j%24===0)checkRig(bird,p,24);
  }
}
for(let n=0;n<=2;n++) {
  const p=start(n);
  until(p,()=>p.deaths===1,26,still);
  until(p,()=>p.mode==='run',3,still);
  assert.equal(p.hp,3);
  assert.equal(p.lit,n);
  const save=JSON.stringify(p.save());
  const resumed=new Fold();
  assert.equal(resumed.load(save),true);
  assert.equal(resumed.lit,n);
  assert.equal(resumed.boss,true);
  until(resumed,()=>resumed.won);
  resumed.reset();
  assert.equal(resumed.lit,0);
  assert.equal(resumed.boss,false);
  assert.equal(resumed.pleat,null);
}
{
  const saved=start(1).save();
  for (const ribbons of [undefined,3,-1,'2',.5]) {
    const restored=new Fold();
    assert.equal(restored.load(JSON.stringify({...saved,ribbons})),true);
    assert.equal(restored.lit,0);
    assert.equal(restored.pleat.stage,'sweep');
  }
}
{
  const p=start();
  until(p,()=>p.mode==='ride');
  until(p,()=>p.modeAge>1.05,2,still);
  assert.equal(pleatStep(p),'late');
  p.flip();
  assert.equal(p.lit,0);
  until(p,()=>p.mode==='run',2,still);
  assert.equal(p.lit,0);
  assert.ok(p.wind?.charge);
  // Early button after takeoff latches inside the catch window.
  until(p,()=>p.mode==='ride');
  until(p,()=>p.modeAge>.13,1,still);
  p.flip();
  until(p,()=>p.mode==='run',2,still);
  assert.equal(p.lit,1);
  until(p,()=>p.won);
}
{
  const p=start(2);
  until(p,()=>p.pleat.drafts===1);
  // Early attack cannot bypass the second bird. Late landing preserves
  // the first fan and relaunches without repeating the crest.
  p.spin();
  assert.ok(!p.dive);
  until(p,()=>p.ground,6,still);
  assert.equal(p.pleat.drafts,1);
  assert.equal(pleatStep(p),'boost');
  until(p,()=>p.won);
}
{
  const p=start(2);
  until(p,()=>p.pleat.drafts===2);
  p.spin();
  until(p,()=>p.ground,6,still);
  assert.equal(p.lit,2);
  assert.equal(p.pleat.drafts,2);
  until(p,()=>p.won);
}
// The two guide birds must be reachable with only Left then Right on
// screen. Feed the same orientation used by the shell in both aspect ratios.
for (const aspect of [960/600,390/844]) {
  const p=start(2), eye=new Vector3(), aim=new Vector3(), v=new Vector3();
  until(p,()=>pleatStep(p)==='left');
  for (let i=0; i<3.4/STEP && p.pleat.drafts<2; i++) {
    const yaw=frameCourt(eye,aim,v,p.x,p.s,aspect,p.y-court.y);
    const side=p.pleat.drafts===1?1:-1;
    step(p,[Math.cos(yaw)*side, Math.sin(yaw)*side]);
  }
  assert.equal(p.pleat.drafts,2,'both airborne turns on pure left and right');
  assert.equal(p.hits,0);
  until(p,()=>p.won);
}
console.log('Pleat passed. Saved ribbon retries, missed and buffered catches, glider recovery, off-center dive, complete rig and ending.',paced);
