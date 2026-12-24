// Node-only acceptance checks. Use real Fold physics, foes and relic updates.
// No renderer, browser, device, save storage or audio required.
import assert from 'node:assert/strict';
import { makeRelics } from '../src/foldworks/relics.js';
import {Fold,STEP,decks,court} from '../src/foldworks/trail.js';
import {arm,pleatBot} from '../src/foldworks/foes.js';arm(Fold);
const events=[]; const p=new Fold((name,d)=>events.push([name,d]));
function born(i=24,dx=0,ds=0){p.reset();p.owned=true;p.finishGift();const g=decks[i];p.ground=p.safe=g;p.x=g.x+dx;p.s=g.s+ds;p.y=g.y;p.yaw=Math.PI;events.length=0}
function run(n,x=0,s=0){const L=Math.max(1,Math.hypot(x,s));const c={x:x/L,s:s/L,side:x/L,forward:s/L,look:0};for(let i=0;i<n;i++)p.step(STEP,c)}

const saw = name => events.some(([n]) => name === n);
const approach = () => {
  born(24); p.shape(3); run(49,0,1); p.shape(3);
  assert.ok(saw('burst')); // Clear the actual gate before shooting or gliding.
};

// Holding the guard on a solid gate must not remotely open another page.
born(24); run(4); p.flip(); p.spin(); run(120);
assert.ok(saw('paperCast') && saw('paperCatch'));
assert.equal(p.popWant[2],0); assert.equal(p.crane,null);

// Grounded gear still takes priority.
born(26); run(1); p.flip(); assert.ok(p.liftT>0); run(158);
assert.equal(p.ground.i,27);
born(25); run(3); p.flip(); assert.equal(p.popWant[2],1);
born(27); run(3); p.flip(); assert.equal(p.presses[1].want,1);
assert.ok(!p.crane);

// The lighthouse launches directly over Whirl. A mid-flight stomp here
// carries Kiln clear off the Great Coil before he can regain control.
for (const [x,s,forward=0] of [[0,0],[-1.9,1.6],[1.9,-1.6],[0,0,1],[0,0,-1]]) {
  born(87,x,s); p.popWant[4]=p.pops[4]=1;
  const landing=p.ground.to;
  p.flip(); assert.ok(p.liftT>0 && p.fanDestination===landing);
  for(let i=0;i<360&&!p.ground;i++) run(1,0,forward);
  assert.ok(!p.fanDestination && p.inv>0 && Math.hypot(p.vx,p.vs)<=7.0001);
  run(48);
  assert.equal(p.ground?.i,landing.i);
  assert.ok(p.foes.some(f=>f.d===landing && f.kind==='whirl' && !f.dead));
  assert.ok(!saw('clang') && !saw('lost') && p.liftT===0);
  assert.equal(p.hits,0);
}

// Real mesh updates on CPU with a supplied pair of wrist transforms.
import {Scene,Vector3,Matrix4,Group,PerspectiveCamera} from '../src/lib.js';
const scene = new Scene(), fx = {burst(){},ring(){},emit(){}}, cam = new PerspectiveCamera(60,1.5,.1,200);
const hero={group:new Group(),motion:{now:{limbs:[-1,1].map(k=>({hand:new Vector3(.8*k,.5,0),elbow:new Vector3(.5*k,.7,-.02)}))},forms:[1,0,0,0,0]},squash:new Vector3(1,1,1)};
const pos = new Vector3();
function tick(){pos.set(p.x,p.y,-p.s);hero.group.position.copy(pos);cam.position.copy(pos).add(new Vector3(0,4,6));cam.lookAt(pos);cam.updateMatrixWorld();gear.frame(p,1/60,pos,hero,cam);scene.updateMatrixWorld();let bad=[];scene.traverseVisible(q=>{if(q.matrixWorld.elements.some(v=>!Number.isFinite(v)))bad.push(q.id)});if(bad.length) throw new Error('bad transforms '+bad.join())}

const gear=makeRelics(scene,{u:{},env:null},fx,false);
p.event=(name,d)=>{events.push([name,d]); if(name.startsWith('paper'))gear.effect(name,p,d)};

// Glide through the loop, pull into a dive and stamp open the side route.
approach(); tick(); p.jump(); run(25,0,1); p.flip(); tick();
assert.equal(p.paperStatus.kind,'glide');
run(35,0,1); tick(); assert.ok(p.paperStatus.charged && saw('paperBoost'));
run(32,0,1); p.spin(); tick(); assert.equal(p.paperStatus.kind,'dive');
run(32); tick();
assert.equal(p.ground.i,25); assert.ok(p.stamp?.charged && saw('paperStamp'));
assert.equal(p.popWant[2],1); assert.ok(saw('paperHit'));
assert.equal(p.deaths,0); assert.equal(p.hits,0);
assert.ok(!p.sailed && !p.glide && !p.dive);

// A slightly earlier Fold brings the stamp directly down on Whirl. Ordinary
// stomp logic used to bounce the locked dive twice and then damage Kiln.
approach(); p.jump(); run(20,0,1); p.flip(); run(81,0,1);
const whirl=p.foes.find(f=>f.d.i===25 && f.kind==='whirl');
assert.ok(p.glide?.charged && p.stampPage()?.ref.i===25 && !whirl.dead);
p.spin(); assert.ok(p.dive);
run(18);
assert.equal(p.ground?.i,25);
assert.ok(!p.dive && p.stamp?.charged && whirl.dead && !saw('clang'));
assert.equal(p.popWant[2],1);
assert.equal(events.filter(([name])=>name==='paperStamp').length,1);
run(132); assert.equal(p.hits,0); assert.equal(p.hp,3);

// Ordinary jumps still rebound from Whirl. The solid Overleaf also
// rebounds a dive, but the player can change form immediately afterward.
born(25,0,-2.4); p.jump(); run(64,0,1); run(7);
assert.ok(saw('clang') && p.vy>0 && !p.ground && !saw('paperStamp'));
born(25,0,-2.4); run(320);
assert.ok(saw('hurt') && p.hits>0);
born(104); p.shape(2); p.jump(); run(48,0,1); p.flip(); p.spin();
assert.ok(p.dive); run(4);
assert.ok(saw('clang') && p.vy>0 && !p.dive && !saw('paperStamp'));
p.shape(3); assert.equal(p.form,3);

// Striking directly in the first knot buffers the dive across the gap.
approach(); p.jump(); run(25,0,1); p.flip(); run(16,0,1); p.spin();
assert.ok(p.glide?.diveQ>0 && !p.dive);
run(54,0,1); assert.ok(p.stamp && p.ground.i===25 && p.popWant[2]===1);
assert.equal(p.deaths,0);

// Taking the eastern bridge reveals another stream of wind across the valley.
born(25); run(5); p.flip(); run(126); p.jump(); run(30,1,0); p.flip(); run(50,1,0);
assert.ok(p.knots[2]>0 && p.glide.charged);

// A different line reaches the high left-hand core. A crane can't collect it.
born(28); run(18,-.55,1); p.jump(); run(23,-.55,1); p.flip();
run(53,-.65,1); assert.ok(p.glide.charged);
run(33,-.4,1); p.spin(); run(34); assert.equal(p.ground.i,30);
assert.equal(p.found.size,1);

// The same bridge can be opened across the gap by the courier.
approach(); p.flip(); tick(); assert.equal(p.paperStatus.kind,'guard');
p.spin(); assert.equal(p.paperStatus.kind,'crane'); run(30); tick();
assert.equal(p.popWant[2],0);
run(29); tick(); assert.equal(p.popWant[2],1);
run(65); tick(); assert.ok(saw('paperCatch') && !p.crane);
const save=p.save(); assert.ok(!('glide' in save) && !('crane' in save));
assert.ok(p.load(JSON.stringify(save)));
assert.ok(p.owned && p.popWant[2]===1 && !p.crane && !p.stamp);

// A single pass can turn Crumple into a temporary step and raise the ramp.
born(27,0,-2.9); run(1); p.flip(); run(4); p.spin(); run(65); tick();
assert.ok(p.foes.some(f=>f.d.i===27 && f.kind==='crumple' && f.state==='box'));
assert.equal(p.presses[1].want,1); assert.ok(saw('foe:box'));
p.retry(); assert.ok(!p.crane && !p.glide && !p.stamp && !p.dive);
// Sample the rendered geometry without a GPU. The fan's actual gold edge
// should pass just above the puddle, across the court, close to collision time.
born(court.i); p.boss=true;
for (const elapsed of [.1,.64,1.12]) {
  const front=court.s+5-13*elapsed/1.43;
  p.t=1.32+elapsed; p.atk={kind:'wing',lead:1.32,dur:1.43,t:p.t,front}; tick();
  const fan=scene.children.find(m=>m.visible && m.isGroup && m.children.length===2 && Math.abs(m.scale.y-.17)<.05);
  assert.ok(fan);
  const v=new Vector3(), mat=new Matrix4();
  let count=0, left=0, right=0, low=Infinity, high=0, lead=0;
  fan.traverseVisible(m=>{
    if(!m.isInstancedMesh) return;
    count++;
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mat); mat.premultiply(m.matrixWorld);
      const b=m.geometry.attributes.position;
      for(let j=0;j<b.count;j++){
        v.fromBufferAttribute(b,j).applyMatrix4(mat);
        left=Math.min(left,v.x); right=Math.max(right,v.x);
        low=Math.min(low,v.y-court.y); high=Math.max(high,v.y-court.y);
        lead=Math.max(lead,v.z+front);
      }
    }
  });
  assert.equal(count,6);
  assert.ok(left< -7.3 && right>7.3);
  assert.ok(low>.39 && high>1.72 && high<2.05 && lead>.38 && lead<.7);
}
// The three tethers actually detach in the victory shot. Their ends must
// remain free even if Pleat's head rises during her exit.
p.lit=3; p.atk=null;
const beak=new Vector3(0,court.y+4,-court.s-8);
const ropes=scene.children.filter(m=>m.isMesh && m.geometry.attributes.position.count===52 &&
  m.material.color?.getHex()===0xc01a1c);
const draw=()=>gear.frame(p,1/60,pos,hero,cam,beak);
for(let j=0;j<72;j++) draw();
assert.equal(ropes.filter(m=>m.visible).length,3);
p.won=true; p.mode='dawn'; p.modeAge=0; draw();
assert.ok(ropes.every(m=>m.geometry.attributes.position.getZ(51)-beak.z>.35));
beak.y+=3; p.modeAge=.72; draw();
assert.ok(ropes.every(m=>!m.visible));
// One continuous route from the first page, using only movement and actions.
// No checkpoint jumps, unlocked powers, disabled foes or scripted pickups.
p.reset(); events.length=0;
function steer(x,s,until,seconds=2.5) {
  for(let i=0;i<seconds/STEP;i++) {
    const dx=x-p.x, ds=s-p.s, length=Math.hypot(dx,ds);
    if(until ? until(i*STEP) : length<.22) break;
    const m=Math.max(1.05,length);
    run(1,dx/m,ds/m);
  }
}
const onDeck=i=>assert.equal(p.ground?.i,i,'Expected deck '+i+' at '+p.t.toFixed(2)+'s');
const edge=(i,gap=.6)=>steer(0,decks[i].s+decks[i].d/2-gap);
const landed=t=>t>.14 && p.ground && p.ground.kind!=='trampoline';
function hop(x,s,time=2.6) {p.jump(); steer(x,s,landed,time)}
function onto(i) {hop(decks[i].x,decks[i].s); onDeck(i); run(5)}
function cross(i,j) {edge(i); onto(j)}
function floatTo(x,s,rise=.44) {
  if(p.form!==2) p.shape(2);
  hop(x,s,rise); p.jump(); steer(x,s,landed,2.8);
}

// Lower mill, kite village, then the return coil to the altar.
cross(0,1); cross(1,2); cross(2,3); p.shape(1); cross(3,4);
p.shape(1); edge(4); hop(.35,51.6); onDeck(6);
cross(6,7); p.shape(1); edge(7); p.shape(2); onto(8); p.shape(2);
cross(8,9); cross(9,10); cross(10,12);
steer(-3.5,95); onto(59); steer(-11,95);
hop(-15.4,95,.74); steer(-22.4,98,landed,2.6); onDeck(61);
steer(-22.5,101.55); floatTo(-24,110.6,.46); onDeck(66);
floatTo(-18.6,116.6); floatTo(-17.2,124); steer(-16,130);
floatTo(-19.6,135.4); steer(-19.6,135.4); assert.ok(p.lights.has(1));
steer(-15.6,140.8); p.shape(3); run(670); onDeck(21);
p.shape(1); cross(21,22); cross(22,23);
steer(0,209.8,()=>p.mode==='gift',.9); assert.ok(saw('gift')); run(834);
assert.ok(p.owned && p.mode==='run');

// Glide through the first knot, stamp the bridge, climb the lighthouse.
steer(0,decks[24].s); run(12); p.shape(3); run(49,0,1); p.shape(3);
p.jump(); run(20,0,1); p.flip(); run(81,0,1); p.spin(); run(130);
onDeck(25); assert.ok(p.popWant[2] && saw('paperStamp'));
steer(20,238.6,null,3.8); steer(20.4,243.6); hop(23,249);
steer(29.6,247); hop(35,246.6); p.flip(); run(255);
for(let i=79;i<=87;i++) onto(i);
steer(37.3,251.8); assert.ok(p.lights.has(2));

// Hands off during the long flight and each coil, including its exit.
p.flip(); run(330); onDeck(100);
steer(27.65,320.6); p.shape(3); steer(28,320.6,()=>p.coil,1.5);
run(690); onDeck(101);
steer(25,347.4,()=>p.coil,1.5); run(720); onDeck(37);
assert.ok(p.rolled.has('great') && p.rolled.has('down'));

// Descend to the Deep Fold, ride the updraft and face Pleat.
p.shape(3); cross(37,38); p.shape(3); edge(38,.7); p.shape(3);
onto(39); cross(39,40); p.shape(1);
steer(-4.85,404.7,t=>!p.ground && t>.32,2); steer(-4.85,405,()=>p.ground,2); onDeck(105);
steer(-2,410.4); hop(-4,416); steer(-7,423.4); hop(-9,430); steer(-11.2,430);
assert.ok(p.lights.size===3 && p.unlocked);
steer(-7.4,435.6,()=>p.y>34.8,5.5); steer(-1,438,()=>p.ground?.i===44,1.5);
edge(44); floatTo(0,454.7); cross(45,46); cross(46,47); assert.ok(p.boss);
for(let i=0;i<40/STEP&&!p.won;i++) run(1,...pleatBot(p));
assert.ok(p.won && p.lit===3); assert.equal(p.hits,0); assert.equal(p.deaths,0);
console.log('Gauntlets passed: stamps, rebounds, core, crane, living step, reload, fan landings, mesh checks, sweep and ribbon release. First page through all three pins and Pleat in '+p.t.toFixed(2)+' simulated seconds without damage.');
