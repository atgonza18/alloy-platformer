import {wiredController} from './rematch.mjs';

// ?usb=1 gives the player a lightweight, local input check before any
// 3D resources load. Normal Gamepad API users go straight into the game.
const $=id=>document.getElementById(id);
const overlay=$('wired-screen'),button=$('wired-connect'),play=$('wired-play');
const first=new URLSearchParams(location.search).get('usb')==='1';
let usb;
try { if(window.isSecureContext) usb=navigator.usb; } catch {}
const messages={
  off:'Plug in your PDP Rematch, then choose it in Chrome’s USB window.',
  select:'Choose the Rematch Xbox Wired Controller, then click Connect.',
  starting:'Waking your controller…',
  waiting:'USB open. Move the left stick or press A to check the buttons.',
  ready:'Input received. Press A to play.',
  lost:'Controller unplugged. Reconnect the cable and try again.',
  cancelled:'No controller selected. Plug in the Rematch and try again.',
  denied:'Open this link directly in Google Chrome and allow USB access.',
  busy:'USB is busy. Close other controller tabs, reconnect the cable and try again.',
  unsupported:'This interface does not match the supported PDP Rematch.',
  unavailable:'Open this link in Google Chrome on your Mac to connect the PDP Rematch.'
};
let release,previous,ready=false,queued=0,last='';
const gate=new Promise(resolve=>{release=resolve});
const names=['A','B','X','Y','LB','RB','LT','RT','View','Menu','Left click','Right click','Up','Down','Left','Right'];
const controls=document.querySelectorAll('[data-rematch]');
function status(value) {
  ready=value==='ready';
  const active=ready||value==='waiting';
  button.disabled=value==='starting'||value==='select'||!usb;
  button.textContent=active ? 'Disconnect' : 'Connect wired controller';
  button.classList.toggle('primary',!active);
  play.classList.toggle('primary',ready);
  play.textContent=ready?'Play Alloy':first && !previous?'Continue without USB':'Back';
  $('wired-text').textContent=messages[value];
  $('wired-check').textContent=last='';
  $('wired-check').hidden=!ready;
  for(const item of controls) item.textContent=ready?'Rematch connected':'Wired controller';
  window.dispatchEvent(new Event('alloywired'));
}
function show(from) {
  previous=from;
  overlay.hidden=false;
  (ready || !usb ? play : button).focus({preventScroll:true});
  window.dispatchEvent(new Event('alloywired'));
}
function enter() {
  if(overlay.hidden) return;
  overlay.hidden=true;
  if(queued) { cancelAnimationFrame(queued);queued=0; }
  if(!ready && controller.active) controller.stop();
  previous?.focus({preventScroll:true});
  release();
  window.dispatchEvent(new Event('alloywired'));
}
let startHeld=false;
function input(pad) {
  if(overlay.hidden || document.hidden) return;
  // Consume the confirmation here so it cannot press Play a second
  // time on the title or spend a jump on the first gameplay frame.
  if(pad.buttons[0].pressed) startHeld=true;
  else if(startHeld) { startHeld=false; enter(); return; }
  if(queued) return;
  queued=requestAnimationFrame(()=>{
    queued=0;
    if(!ready || overlay.hidden) return;
    const keys=[];
    for(let i=0;i<16;i++) if(pad.buttons[i].pressed) keys.push(names[i]);
    const a=pad.axes;
    if(Math.hypot(a[0],a[1])>.2) keys.push('Left stick');
    if(Math.hypot(a[2],a[3])>.2) keys.push('Right stick');
    const label=keys.join(' + ') || 'Connected · Try a stick or button';
    if(label!==last) $('wired-check').textContent=last=label;
  });
}
const controller=wiredController(usb,status,input);
window.alloyWire={gate,controller,get showing(){return !overlay.hidden}};
$('wired-logo').src=document.querySelector('.wordmark').getAttribute('src');
for(const item of controls) {
  item.hidden=!usb;
  item.addEventListener('click',()=>show(item));
}
button.addEventListener('click',()=>{
  startHeld=false;
  if(controller.active) controller.stop();
  else controller.connect();
});
play.addEventListener('click',enter);
window.addEventListener('keydown',e=>{
  if(overlay.hidden) return;
  e.stopImmediatePropagation();
  if(e.code==='Escape') enter();
},true);
window.addEventListener('pagehide',()=>controller.stop());
status(usb?'off':'unavailable');
if(first) show(null);
else release();
