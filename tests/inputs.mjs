// node tests/inputs.mjs on Node 22.15+ or 24+. No browser or device access.
// Load the production input code without the title bootstrap. Substitute a
// tiny display for WebGL and the map, leaving the actual shell, quest,
// gamepad reader, camera projection, DOM handlers and saved game in place.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import * as lib from '../src/lib.js';
import { Fold } from '../src/foldworks/trail.js';
import { frameCourt } from '../src/foldworks/view.js';

const file=name=>new URL('../src/'+name,import.meta.url).href;
const controls=file('game.js'),shell=file('shell.js'),level=file('foldworks/main.js');
const hook=registerHooks({
  load(url,context,nextLoad) {
    if(![controls,shell,level].includes(url))return nextLoad(url,context);
    let source=readFileSync(new URL(url),'utf8');
    const slice=(a,b)=>{
      const i=source.indexOf(a),j=source.indexOf(b,i);
      assert.ok(i>=0 && j>i,'missing input boundary '+a);
      return source.slice(i,j);
    };
    if(url===controls)source=slice('var axis =','var alloy =')+
      slice('var PAD = Object.freeze','var MenuRepeat =')+
      'export { PAD, Controller, keyboardAxes, keyboardLook };';
    if(url===shell)source=source
      .replace("import { Lux } from './lux.js';","const {Lux,createMap,createThread,readyToPresent}=globalThis.__noGL;")
      .replace("import { createMap } from './map.js';","")
      .replace("import { createQuest, createThread }","import { createQuest }")
      .replace("import { BayBudget, readyToPresent }","import { BayBudget }");
    if(url===level)source=source.replace("import { createView } from './view.js';","const {createView}=globalThis.__noGL;");
    return {format:'module',shortCircuit:true,source};
  }
});

const noop=()=>{};
const {court}=Fold.parts;
const createMap=()=>({event:noop,show:noop,hud:noop,dispose:noop,reset:noop});
const createThread=()=>({update:noop,dispose:noop}),readyToPresent=noop;
class Lux {constructor(){this.readBuffer={scissor:{set:noop}}} grade(){} setSize(){} render(){} dispose(){}}
function createView({touch}) {
 const scene=new lib.Scene(),cam=new lib.PerspectiveCamera(),aim=new lib.Vector3(),v=new lib.Vector3();
 cam.aspect=touch?390/844:960/600;
 return {scene,cam,remember:noop,warm:noop,dispose:noop,effect:noop,resize:noop,frame(p){
  if(p.boss)this.moveYaw=frameCourt(cam.position,aim,v,p.x,p.s,cam.aspect,0);
 }};
}
globalThis.__noGL={createView,Lux,createMap,createThread,readyToPresent};
const {PAD,Controller,keyboardLook,keyboardAxes}=await import(controls);
const {openFoldworks}=await import(level);
hook.deregister();
delete globalThis.__noGL;
class NodeEl extends EventTarget {
 constructor(){super();this.style={setProperty:noop};this.dataset={};this.hidden=false;this.firstChild=this.previousElementSibling=this.parentNode=this;this.innerHTML=this.textContent='';
 this.classList={s:new Set(),add(...q){q.forEach(k=>this.s.add(k))},remove(...q){q.forEach(k=>this.s.delete(k))},toggle(k,y){if(y)this.add(k);else this.remove(k)},contains(k){return this.s.has(k)}}}
 append(){} remove(){} setAttribute(){} getBoundingClientRect(){return {width:0}}
 querySelector(s){return s==='dialog[open]'?null:this}querySelectorAll(){return [new NodeEl(),new NodeEl(),new NodeEl()]}
}
globalThis.KeyboardEvent=class extends Event {constructor(type,o){super(type,o);this.code=o.code}};
const mem=new Map(),localStorage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
Object.defineProperty(globalThis,'localStorage',{value:localStorage,configurable:true});
Object.assign(globalThis,{devicePixelRatio:1,innerWidth:960,innerHeight:600});
let window,document,els,host, __alloy;
async function boot(touch=false){
 globalThis._pad=null;window=globalThis.window=new EventTarget();document=globalThis.document=new NodeEl();
 Object.defineProperty(window,'_pad',{get:()=>globalThis._pad,set:q=>globalThis._pad=q});
 els={};const el=k=>els[k]??=new NodeEl();Object.assign(document,{head:el('head'),body:el('body'),createElement:()=>new NodeEl(),getElementById:el});
 const canvas=document.createElement('canvas');canvas.width=canvas.clientWidth=960;canvas.height=canvas.clientHeight=600;
 host={canvas,renderer:{setDrawingBufferSize:noop,getPixelRatio:()=>1,setRenderTarget:noop,render:noop},sfx:{unlock:noop,rest:noop,setTrack:noop},pad:new Controller(),PAD,pads:()=>_pad?[_pad]:[],usingPad:()=>false,cam:{},axes:{},keyboardLook,keyboardAxes,layout:()=>'wasd',touch,tapMelt:()=>true,calm:false,
 show:(k,v)=>el(k).hidden=!v,hint:noop,banner:noop,stick:{paint:noop,reset:noop,x:0,y:0},padMenu:{clear:noop,update:noop},coreRow:()=>'',fmtTime:String,
 getGraphics:()=>'auto',getLimit:()=>60,makePacer:()=>({reset:noop}),setLoad:noop,fadeNotes:noop,onWin:t=>t,onPad:noop};
 const o=await openFoldworks(host);__alloy={orchard:o};return o;
}
const key=(k,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:k,bubbles:true,cancelable:true}));
function detail(x){return [x.mode,x.s,x.x,x.lit,x.objective()]}
const fighter=({upTo,useKeys})=>{
 const o=__alloy.orchard,p=o.trail,P=p.constructor.parts,q=P.court, commands=[],seen=new Set(),actions=new Set();
 const keyboard=(i,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:i,bubbles:true,cancelable:true}));
 let holds=[];
 if(!useKeys)window._pad={id:'Xbox Standard (simulated)',mapping:'standard',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const set=(i,val)=>{if(useKeys)keyboard(['Space','Digit1','KeyF',null,null,null,'KeyQ','KeyE',null,'Escape'][i],val);else Object.assign(_pad.buttons[i],{pressed:!!val,value:val?1:0})};
 const tick=(n=1)=>{for(let j=0;j<n;j++)o.advance(1/30)};
 const move=(x,s)=>{
  if(!useKeys){_pad.axes[0]=x;_pad.axes[1]=-s;return;}
  const live=['KeyA','KeyD','KeyS','KeyW'].filter((k,i)=>[-x,x,-s,s][i]>.48);
  for(const k of holds)if(!live.includes(k))keyboard(k,false);
  for(const k of live)if(!holds.includes(k))keyboard(k,true);
  holds=live;
 };
 const tap=i=>{set(i,true);tick();set(i,false);tick();actions.add(i)};
 tick(3);tap(9);const paused=o.paused;tap(9);const resumed=!o.paused;
 const start=p.lit;
 let sideStep=0,fell=0,prev='',maxGap=0;
 for(let i=0;i<325 && (p.lit<upTo || upTo===3 && !p.won);i++){
  let s=p.objective(),k=p.pleat, x=0,z=0,button=-1;
  if(s!==prev){commands.push([+p.t.toFixed(2),s,+p.x.toFixed(2),+(p.s-q.s).toFixed(2)]);prev=s}
  seen.add(k.stage);
  if(/^Melt/.test(s))button=1;
  if(/^(Stand in|Take the dart|Return to the|Glide to the|Jump the crease with)/.test(s)) {
   const dx=p.target.x-p.x,dz=p.target.s-p.s;
   let mag=Math.max(.65,Math.hypot(dx,dz));x=dx/mag;z=dz/mag;
  }
  if(/^Jump/.test(s)&&p.ground)button=0;
  if(/^Glide into/.test(s)){x=-1;sideStep++;maxGap=Math.max(maxGap,Math.abs(p.s-q.s));}
  if(/^Bank right/.test(s)){x=1;sideStep++;maxGap=Math.max(maxGap,Math.abs(p.s-q.s));}
  if(/^Fold/.test(s)){
    if(/ribbon/.test(s))button=p.modeAge>.47?6:-1;
    else if(/dart/.test(s))button=k.warning>.30&&p.guardT<=0?7:-1;
    else if(/air/.test(s))button=p.y>q.y+.56?6:-1;
    else button=6;
  }
  if(/^Strike/.test(s))button=2;
  move(x,z);
  if(button>=0){tap(button);tick(2)}else tick(4);
 }
 move(0,0);tick(2);
 return {start,upTo,paused,resumed,seen:[...seen],buttons:[...actions],sideStep,maxGap,lit:p.lit,won:p.won,health:p.hp,deaths:p.deaths,commands:commands.slice(-22),mode:p.mode};
 };
for(const useKeys of [false,true]){
 mem.clear();
 let o=await boot(),p=o.trail;
 p.load({v:1,owned:true,checkpoint:court.i,lights:[1,2,3]});if(p.boss)p.event('boss');
 for(const upTo of [1,2,3]){
  const a=fighter({useKeys,upTo});
  console.log(useKeys?'Keyboard':'Gamepad','ribbon',a.lit,'after resuming from',a.start,'with',a.health,'health');
  if(a.lit!==upTo||!a.paused||!a.resumed||a.health<3)console.log(a);
  assert.ok(a.paused&&a.resumed);assert.equal(a.lit,upTo);assert.equal(a.deaths,0);assert.equal(a.health,3);
  if(upTo<3){
   assert.equal(JSON.parse(mem.get('alloy-world-6')).ribbons,upTo);
   o=await boot();p=o.trail;
   assert.equal(p.lit,upTo);assert.ok(p.boss);assert.equal(p.pleat.stage,upTo===1?'darts':'crest');
  }else{
   assert.ok(a.sideStep>0 && p.won);for(let i=0;i<180;i++)o.advance(1/30);assert.ok(o.paused && !els.win.hidden);
  }
 }
}
for(const touch of [true,false]){
 mem.clear();const o=await boot(touch),p=o.trail,d=Fold.parts.altar; p.checkpoint=p.safe=d;p.spawn(true);p.s=d.s-3.25;
 const tick=n=>{for(let i=0;i<n;i++)o.advance(1/40)};
 if(touch)host.stick.y=1;else key('KeyW',true);
 tick(16);host.stick.y=0;key('KeyW',false);assert.equal(p.mode,'gift');tick(315);assert.equal(p.mode,'run');assert.equal(p.owned,true);
 const press=(id,k)=>{if(touch){const btn=els[id];btn.dispatchEvent(new Event('pointerdown'));btn.dispatchEvent(new Event('pointerup'))}else{key(k,true);key(k,false)}};
 press('btn-magnet','KeyQ');tick(4);assert.equal(p.paperStatus.kind,'guard');press('btn-attack','KeyF');tick(5);assert.equal(p.paperStatus.kind,'crane');
 tick(58);press('btn-jump','Space');tick(9);press('btn-magnet','KeyE');tick(8);assert.equal(p.paperStatus.kind,'glide');
 press('btn-attack','KeyF');tick(1);assert.equal(p.paperStatus.kind,'dive');tick(20);assert.ok(p.ground);
 console.log(touch?'pointer':'keys', 'walk-in, gift, guard, crane, glide and dive complete');
}
