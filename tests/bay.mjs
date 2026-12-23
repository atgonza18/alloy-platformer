// CPU regression checks. No browser, network or writes to a player's profile.
import assert from 'node:assert/strict';
import {Bay,STEP} from '../src/bay/trail.js';
import {arm} from '../src/bay/foes.js';
import {bakehouse} from '../src/bay/bakehouse.js';
import {BayBudget} from '../src/bay/budget.js';
import {OVEN,TREAT,bakeryLift as vent,switchAt as button,ventAt} from '../src/bay/bakery.js';
import {Group, Vector3} from '../src/lib.js';
import {freeCam} from '../src/freecam.js';

arm(Bay);
const events=[];
const p=new Bay(name=>events.push(name));
const deck=id=>Bay.parts.decks.find(d=>d.id===id);
function at(d,x=d.x,s=d.s){
  Object.assign(p,{x,s,y:d.y,py:d.y,vx:0,vs:0,vy:0,ground:d});
}
function move(seconds,x=0,s=0){
  for(let i=0;i<Math.round(seconds/STEP);i++)p.step(STEP,{s,x,hold:false,look:0});
}
const passed=n=>console.log('PASS',n);
assert.equal(p.ground.id,'ferry');assert.equal(p.owned,false);
move(.57,0,1);assert.ok(p.s>-52);p.shape(1);move(.58,0,1);
assert.equal(p.form,1);
passed('Ferry start, movement and melt');
p.reset();
at(deck('sq2'),button.x,button.s);p.resize(0,true);move(.1);
assert.equal(p.pulled.has(OVEN),false);
assert.equal(ventAt(p,vent.x,vent.s,0),null);
passed('Unowned power cannot start the shortcut');
p.reset();at(Bay.parts.altar);move(.05);
assert.equal(p.mode,'gift');move(7);assert.equal(p.mode,'run');
assert.ok(p.giant&&p.owned&&events.includes('worn'));
assert.equal(p.lights.size,0);
passed('Bellows Heart sequence, giant form and main objectives');
p.reset();p.owned=true;
at(deck('sq2'),button.x,button.s);move(.04);
assert.equal(p.pulled.has(OVEN),false);
assert.match(p.objective(),/Shrink/);
p.flip(-1);move(.7);
assert.ok(p.tiny&&p.pulled.has(OVEN));
p.flip(1);move(.41);move(.52,-.848,-.53);
assert.equal(p.updraft,vent);move(3.15);
assert.ok(p.y>23&&p.y<24);
p.hp=1;move(1.13,0,1);move(.5);
assert.equal(p.ground.id,'w6-roof');
assert.ok(p.pulled.has(TREAT));assert.equal(p.hp,3);
assert.equal(events.filter(x=>x==='first-batch').length,1);
assert.equal(events.filter(x=>x==='oven').length,1);assert.equal(p.lights.size,0);
passed('Shrink, copper valve, grow, walk to vent, ride, land, restore health once');
const save=JSON.parse(JSON.stringify(p.save()));
p.reset();assert.equal(p.pulled.size,0);
p.load(save);assert.ok(p.pulled.has(OVEN)&&p.pulled.has(TREAT));
assert.equal(p.checkpoint.id,'w6-roof');
const old={...save,pulled:[]};p.load(old);
assert.ok(!p.pulled.has(OVEN)&&p.owned);
passed('Save, reload, restart and compatibility with pre-bakery saves');
for(const touch of [false,true]){
  const s=new Group(),show=bakehouse(s,touch,false);
  const visible=()=>{let n=0;s.traverseVisible(o=>{if(o.isMesh)n++});return n};
  const q={x:-19,s:111,t:2,pulled:new Set(),owned:true};show(q);assert.equal(visible(),1);
  q.pulled.add(OVEN);show(q);assert.equal(visible(),3);
  q.pulled.add(TREAT);show(q);assert.equal(visible(),2);
  q.s=0;show(q);assert.equal(visible(),0);
  s.traverse(o=>{if(o.geometry){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));o.geometry.dispose();o.material.dispose()}});
  const b=new BayBudget(touch,false);
  const auto=b.ratio(3024,1964,2);
  for(let n=0;n<139;n++)b.sample(.025);
  assert.equal(b.tier,1);assert.equal(b.ratio(3024,1964,2),auto);
  for(let n=0;n<266;n++)b.sample(.025);
  assert.equal(b.tier,3);assert.ok(b.ratio(3024,1964,2)<auto);
  for(let n=0;n<600;n++)b.sample(1/60);
  assert.equal(b.tier,2);assert.equal(b.ratio(3024,1964,2),auto);
  b.configure('auto',30);
  for(let n=0;n<120;n++)b.sample(1/30);
  assert.equal(b.tier,0);
  b.configure('fast',60);assert.equal(b.detail,3);
  b.configure('sharp',60);assert.equal(b.detail,0);
  passed((touch?'Touch':'Desktop')+' prop visibility, adaptive quality, 30/60 pacing target and recovery');
}
const rig=freeCam({cam:{},coarse:()=>false,follow:(v,w,x)=>x,followZoom:()=>{}});
rig.reset();rig.snap();rig.world.decks=[deck('noodle0')];rig.world.fitAwnings=true;
const pos=new Vector3(-42.83205017,.655,-33.998075),eye=new Vector3(),look=new Vector3();
rig.place({size:1,vx:0,vs:0,ground:deck('row0'),form:0},pos,1/60,eye,look,{side:1,lift:1,goal:7.9,aspect:1.6});
assert.ok(eye.distanceTo(look)>5);
passed('Noodle Row camera clears the canvas stall');
p.reset();p.owned=true;
for(const q of Bay.parts.sails){p.lights.add(q.n);p.sails[q.n]=1}
p.unlocked=true;p.drain=1;p.drainT=25;p.checkpoint=Bay.parts.court;p.spawn(true);
move(.9);assert.ok(p.boss&&Number.isFinite(p.y));assert.equal(p.lights.size,3);
p.spawn(true);assert.ok(p.boss);
passed('Staged three-lantern court entry and boss respawn');
