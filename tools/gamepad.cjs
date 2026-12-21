// Optional Playwright smoke check. Only the isolated page receives a test
// gamepad. Use "node tools/gamepad.cjs webkit touch" for a coarse pointer.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const engine = process.argv[2] || 'chromium';
const touch = process.argv[3] === 'touch';
const level = Number(process.argv[4] || 1);
const target = new URL(process.argv[5] || pathToFileURL('dist/Alloy.html'));
target.searchParams.set('unlock','1');
target.searchParams.set('pr','1');
if (level !== 1) target.searchParams.set('level',String(level));
function memory() {
  if (process.platform === 'darwin') {
    assert.equal(execFileSync('sysctl',['-n','kern.memorystatus_vm_pressure_level'],{encoding:'utf8'}).trim(),'1','Memory pressure elevated');
  }
}
async function check(browser) {
  const page = await browser.newPage({viewport:touch ? {width:390,height:760} : {width:800,height:480},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:1,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message.slice(0,250)));
  page.on('console',e=>{ if(e.type()==='error'&&!e.text().includes('favicon')) errors.push(e.text().slice(0,200)); });
  page.setDefaultTimeout(14000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===target.origin?r.continue():r.abort());
  await page.addInitScript(()=>{
    // Pace the small test window and keep its sound off.
    localStorage.setItem('alloy-sfx','0');
    localStorage.setItem('alloy-music','0');
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>setTimeout(()=>raf(fn),105);
    const device={index:1,id:'Test standard gamepad',mapping:'standard',connected:false,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    let polled;
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value(){
      if(polled) { const fn=polled; polled=null; queueMicrotask(fn); }
      return [null,device.connected?device:null];
    }});
    window.sample=(pressed=[],axes=[0,0,0,0],connected=true)=>new Promise((resolve,reject)=>{
      const deadline=setTimeout(()=>reject(new Error('Controller not read in '+window.__alloy?.state)),2500);
      polled=()=>{clearTimeout(deadline);resolve()};
      device.axes=axes;
      device.buttons.forEach((b,i)=>{b.pressed=pressed.includes(i);b.value=Number(b.pressed)});
      if (connected!==device.connected) {
        device.connected=connected;
        const event=new Event(connected?'gamepadconnected':'gamepaddisconnected');
        Object.defineProperty(event,'gamepad',{value:device});
        dispatchEvent(event);
      }
    });
  });
  try {
    await page.goto(target.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__alloy?.state==='title' && document.querySelector('#loader.done'),null,{polling:100});
    memory();
    // A title frame has rendered. All input after this point follows
    // the real page clock, with the expensive draw removed for the test.
    await page.evaluate(()=>{ __alloy.composer.render=()=>{}; });
    const run=fn=>page.evaluate(fn);
    const sample=(...args)=>page.evaluate(args=>window.sample(...args),args);
    const tap=async key=>{await sample([key]);await sample()};
    const focus=()=>run(()=>document.querySelector('.pad-focus')?.id);
    const state=()=>run(()=>__alloy.state);
    const form=()=>run(()=>__alloy.P.form);
    const keys=()=>run(()=>Array.from(document.querySelectorAll('.chip-key'),el=>el.textContent));
    await sample();
    assert.equal(await run(()=>document.body.classList.contains('gamepad')),false,'neutral pad');
    if(level===1) {
      // D-pad to Finishes, right to Options. No mouse or keyboard.
      await tap(13);assert.equal(await focus(),'btn-finishes');
      await tap(15);assert.equal(await focus(),'btn-options');
      await tap(0);assert.equal(await run(()=>document.querySelector('#options').open),true);
      assert.equal(await run(()=>document.querySelector('#pad-help').offsetHeight>0),true);
      await tap(1); assert.equal(await run(()=>document.querySelector('#options').open),false);
      await tap(12);assert.equal(await focus(),'btn-play');
      await tap(0);
      assert.equal(await run(()=>document.querySelector('#prof-input')?.placeholder),'Kiln');
    }
    await tap(0);
    assert.equal(await state(),'play');
    if(level===1) assert.equal((await run(()=>__alloy.prof.name)).toLowerCase(),'kiln');
    assert.deepEqual(await keys(),['B','Y','RB','A ×2']);
    assert.equal(await run(()=>getComputedStyle(document.querySelector('#touch')).display),'none');
    await sample([],[0,-.65,.78,0]);
    assert.ok(await run(()=>Math.hypot(__alloy.ctl.wx,__alloy.ctl.wz)>.45 && Math.abs(__alloy.cam.lookX)>.2),'move + turn');
    await sample([11]);
    assert.ok(await run(()=>__alloy.cam.recenter!=null || Math.abs(__alloy.cam.lookX)<.01));
    await sample();
    console.log(engine,touch?'coarse':'desktop','Sector',level,'menu, A, prompts, both sticks and camera center passed.');
    if(level===1) {
      await tap(1); assert.equal(await form(),1);
      await sample([4]); await sample(); assert.equal(await form(),1,'LB cannot release toggled liquid');
      await tap(1); assert.equal(await form(),0);
      await sample([4]); assert.equal(await form(),1);
      await sample(); assert.equal(await form(),0);
      await tap(3); assert.equal(await form(),2);
      await tap(5); assert.equal(await form(),3);
      await tap(5); assert.equal(await form(),0);
      await sample([0]);assert.ok(await run(()=>__alloy.P.vel.y>0),'jump');
      await sample(); await sample([0]);assert.equal(await form(),4);
      await sample([0,7]);assert.ok(await run(()=>__alloy.P.boostT>0),'boost');
      await sample([0,1]);assert.ok(await run(()=>__alloy.P.form===0&&(__alloy.P.slam||__alloy.P.onGround)),'slam');
      await sample();
      console.log('Liquid toggle and hold, Spring, Ball, jump, Forge, boost and slam passed.');
    }
    await sample([2]);assert.ok(await run(()=>__alloy.combat.S.atkT>0),'spin strike');await sample();
    if(level===2) {
      await sample([6]); assert.ok(await run(()=>__alloy.combat.S.mag),'magnet');
      await sample(); assert.equal(await run(()=>__alloy.combat.S.mag),false);
    }
    if(level===3) {
      await sample([6]);assert.ok(await run(()=>__alloy.crucible.hot),'White Heat'); await sample();
    }
    await tap(9); assert.equal(await state(),'pause');
    const f=await run(()=>__alloy.frame);
    await page.waitForTimeout(185);
    assert.equal(await run(()=>__alloy.frame),f,'no paused frames');
    await tap(9); assert.equal(await state(),'play');
    await sample([4],[-.6,0,0,0]);
    await sample([],[],false); assert.equal(await state(),'pause');
    assert.equal(await run(()=>document.querySelector('#pad-lost').hidden),false);
    if(touch) assert.equal(await run(()=>document.body.classList.contains('touch')),true);
    await sample(); await tap(0); assert.equal(await state(),'play');
    await sample();
    assert.equal(await form(),0,'no stuck slide on unplug');
    await page.keyboard.press('Escape');
    assert.equal(await state(),'pause');
    assert.equal(await run(()=>document.body.classList.contains('gamepad')),false);
    assert.equal(await run(()=>document.body.classList.contains('touch')),touch);
    assert.deepEqual(errors,[]);
    console.log('Attack, power, pause sleep, disconnect, resume and keyboard/touch handoff passed.');
  } catch(error) {
    console.error('Page',errors,await page.evaluate(()=>[window.__alloy?.state,document.body.className,
      document.querySelector('.pad-focus')?.outerHTML.slice(0,120),window.__alloy?.P.form]).catch(()=>null));
    throw error;
  }
}
(async()=>{
  memory();
  const browser=await require('playwright')[engine].launch({headless:true,args:engine==='chromium'?['--mute-audio','--enable-gpu','--use-angle=metal']:[]});
  const watchdog=setTimeout(()=>browser.close(),42000);
  try { await check(browser); }
  finally { clearTimeout(watchdog); await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
