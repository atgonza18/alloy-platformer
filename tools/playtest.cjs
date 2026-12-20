// Optional regression checks using isolated browser profiles. The opening run
// uses input. Later encounters use the game's hooks to place the player.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base='http://127.0.0.1:'+(process.env.PORT||4187)+'/';
const errors=[];
const checkMemory=()=>{
  if(process.platform==='darwin' && require('node:child_process').execFileSync('sysctl',['-n','kern.memorystatus_vm_pressure_level'],{encoding:'utf8'}).trim()!=='1')
    throw Error('Pausing tests because memory pressure is elevated.');
};
const setup=async(page,url)=>{
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500));});
  await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('file:')?r.continue():r.abort());
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>setTimeout(()=>request(cb),145);
  });
  await page.goto(url);
  await ready(page);
};
const ready=page=>page.waitForFunction(()=>window.__alloy?.state==='title'&&document.querySelector('#loader.done'),null,{timeout:90000});
async function desktop(browser){
 const page=await browser.newPage({viewport:{width:960,height:540}});
 await setup(page,base);
 await page.click('#btn-play'); await page.fill('#prof-input','Meteor'); await page.click('#prof-list .primary');
 await page.waitForFunction(()=>__alloy.state==='play');
 await page.keyboard.press('Escape'); assert.equal(await page.evaluate(()=>__alloy.state),'pause');
 await page.click('#btn-controls');
 await page.click('[data-layout="arrows"]');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('#options').open);
 assert.equal(await page.evaluate(()=>__alloy.state),'pause');
 await page.click('#btn-resume');
 // Both hands can work independently. Restore the default layout for
 // the opening run so the player starts on the same route each time.
 await page.keyboard.down('d');
 await page.evaluate(()=>{for(let i=0;i<20;i++)__alloy.frameUpdate(1/60)});
 await page.keyboard.up('d');
 assert.ok(await page.evaluate(()=>__alloy.cam.yaw<-.4));
 await page.keyboard.press('c');
 await page.evaluate(()=>{for(let i=0;i<48;i++)__alloy.frameUpdate(1/60)});
 assert.ok(await page.evaluate(()=>Math.abs(__alloy.cam.yaw)<.02));
 await page.keyboard.press('p');await page.click('#btn-controls');
 await page.click('[data-layout="wasd"]');await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('#options').open);
 await page.click('#btn-resume');
 console.log('opening route', await page.evaluate(()=>{
   const a=__alloy,p=a.P;
   const run=n=>{for(let i=0;i<n;i++)a.frameUpdate(1/60)};
   run(90);
   const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
   key('KeyW',true);
   run(181);key('KeyD',true);a.cam.manualT=2;run(30);key('KeyD',false);
   let peak=0;const grass=[];
   for(let i=0;i<210 && p.checkpoint===0;i++){
     run(1);peak=Math.max(peak,p.pos.y);
     if(i%30===0)grass.push(a.world.grass.reduce((s,g)=>s+(g.im.visible?g.im.count:0),0));
     if(i===60)a.render();
   }
   key('KeyW',false);run(10);
   if(peak<5 || p.checkpoint!==1||a.stats.cores<1)throw Error('pad '+JSON.stringify([peak,p.pos.toArray(),a.stats]));
   a.saveRun();
   return [p.pos.toArray(),peak,p.mass,a.stats.cores,p.checkpoint,grass];
 }));
 checkMemory();await page.reload();await ready(page);
 await page.click('#btn-play');
 assert.deepEqual(await page.evaluate(()=>[__alloy.prof.name,__alloy.P.checkpoint,__alloy.stats.cores]),['Meteor',1,1]);
 console.log('profile reloaded at checkpoint 1');
 console.log('shape and gate checks',await page.evaluate(()=>{
   const a=__alloy, p=a.P,w=a.world;
   const step=n=>{for(let i=0;i<n;i++)a.step(1/120)};
   const check=(v,msg)=>{if(!v)throw Error(msg+JSON.stringify([p.pos.toArray(),p.form,a.state,p.mass,p.vel.y]))};
   const put=(x,y,z)=>{p.pos.set(x,y,z);p.vel.set(0,0,0);p.ground=null;p.onGround=false;p.coyote=0;p.jumpBuf=0;step(1)};
   const use=f=>{a.requestForm(f);step(1);check(p.form===f,'form '+f)};
   for(const m of w.molds){
     put(m.pos.x,m.pos.y-.95,m.pos.z);
     if(a.state==='cine')a.endCine(true);
     check(a.unlocked[m.form],'unlock '+m.form);
   }
   put(0,0,8);step(4);
   a.meltDown();step(2);check(p.form===1,'melt');
   put(3.5,7,-65);a.meltUp();step(6);check(p.form===1,'under press');
   put(3.5,7,-71);step(12);check(p.form===0,'reform');
   put(3.5,7,-90.4);a.meltDown();step(8);check(!!p.pour,'grate');
   step(280);a.meltUp();step(4);check(!p.pour && p.form===0,'drain');
   put(0,0,8);use(2);a.pressJump();step(73);a.releaseJump();check(p.pos.y>5,'spring');step(140);
   use(3);a.ctl.wz=-1;step(52);check(p.roll>1,'rolling');
   a.ctl.wz=0;a.requestForm(3);put(0,0,8);step(6);
   const mass=p.mass;
   a.pressJump();step(80);a.releaseJump();a.pressJump();step(12);
   check(p.mass===mass && p.form===0 && p.vel.y>7,'queued jump');
   a.releaseJump();step(130);a.pressJump();step(42);a.releaseJump();a.pressJump();
   check(p.form===4 && p.mass===mass-6,'midair forge');
   a.boost();check(p.mass===mass-10,'boost');a.slam();check(p.slam,'slam');step(60);
   check(p.onGround&&!p.slam,'slam landing');
   put(30,.55,5);p.vel.y=-7.7;a.pressJump();check(p.form===4,'gap rescue');a.releaseJump();step(2);
   put(0,0,8);a.combat.attack();check(a.combat.S.atkT>0,'attack');
   a.addMass(60);put(w.plate.x,w.plate.y,w.plate.z);check(w.plate.pressed,'mass plate');
   for(const c of w.cores){if(!c.taken)put(c.pos.x,c.pos.y-.8,c.pos.z);}
   check(w.portal.open,'gate');put(w.goal.x,w.goal.y+.4,w.goal.z);check(a.state==='win'&&a.prof.done[1],'win');
   return [a.state,a.stats.cores,p.mass];
 }));
 checkMemory();
 await page.click('#btn-next',{timeout:30000});
 await page.waitForFunction(()=>__alloy.world.level===0&&['play','cine'].includes(__alloy.state));
 await page.evaluate(()=>{for(let i=0;i<400;i++)__alloy.frameUpdate(1/60);__alloy.render()});
 assert.equal(await page.evaluate(()=>__alloy.world.hub.portals[1].open),true);
 console.log('Hall opened second mirror');
 checkMemory();
 await page.evaluate(()=>{const a=__alloy,o=a.world.hub.portals[1];a.P.pos.set(o.x,.6,o.z);a.P.vel.set(0,0,0);a.step(1/120)});
 await page.waitForFunction(()=>__alloy.world.level===2&&__alloy.state==='play',null,{timeout:60000});
 console.log('second sector',await page.evaluate(()=>{
   const a=__alloy,p=a.P,w=a.world,at=v=>{p.pos.copy(v);p.vel.set(0,0,0);a.step(1/120)};
   at(w.harness.pos);if(a.state==='cine')a.endCine(true);
   a.combat.magDown();if(!a.combat.S.mag)throw Error('magnet');a.combat.magUp();
   const old=p.hp;p.invuln=0;a.hurt(1,0);if(!(p.hp<old))throw Error('damage');
   a.die('fall');for(let i=0;i<114;i++)a.step(1/120);
   if(p.dead>0)throw Error('respawn');
   return [a.world.name,a.stats.deaths,a.combat.owned];
 }));
 checkMemory();await page.evaluate(()=>__alloy.switchLevel(3,true));
 console.log('third sector',await page.evaluate(()=>{
   const a=__alloy,p=a.P;p.pos.copy(a.world.kiln.pos);p.vel.set(0,0,0);a.step(1/120);
   if(a.state==='cine')a.endCine(true);
   const mass=p.mass;a.crucible.heatDown();
   if(!a.crucible.hot||p.mass!==mass-5)throw Error('White Heat '+JSON.stringify([p.mass,mass,a.crucible.owned,a.state]));
   a.frameUpdate(1/60);a.render();return [a.world.name,mass,p.mass];
 }));
 await page.close();
}
// Keep both thumbs independent and leave the middle of the canvas draggable.
const checkLayout=async(page,expectedPower='form-4')=>{
 const pads=await page.evaluate(()=>[...document.querySelectorAll('#forms button,#touch button,#stick')].filter(b=>b.offsetWidth).map(b=>{
   const {x,y,width:w,height:h}=b.getBoundingClientRect();
   return {id:b.id,x,y,w,h,hit:document.elementFromPoint(x+w/2,y+h/2)?.closest('#stick,button')?.id};
 }));
 const {width,height}=page.viewportSize();
 assert.equal(pads.length,7);
 const find=id=>pads.find(b=>b.id===id);
 assert.ok(find(expectedPower));
 for(const [i,b] of pads.entries()){
   assert.equal(b.hit,b.id,'unobstructed touch center');
   assert.ok(b.w>=44&&b.h>=44&&b.x>=0&&b.x+b.w<=width&&b.y>=0&&b.y+b.h<=height-16,b.id+' bounds');
   for(const c of pads.slice(i+1)){
     assert.ok(b.x+b.w+5<=c.x||c.x+c.w+5<=b.x||b.y+b.h+5<=c.y||c.y+c.h+5<=b.y,b.id+' overlaps '+c.id);
   }
 }
 const melt=find('form-1'),jump=find('btn-jump'),stick=find('stick');
 assert.ok(stick.x+stick.w<width/2&&melt.x+melt.w/2>width/2&&melt.x<jump.x);
 assert.ok(Math.abs(melt.y+melt.h/2-jump.y-jump.h/2)<2);
 assert.equal(await page.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2).id),'c');
};
async function portrait(page,touch){
 const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=async(selector,id,dy=.5)=>{
   const b=await page.locator(selector).boundingBox();
   return {id,x:b.x+b.width/2,y:b.y+b.height*dy};
 };
 const run=n=>page.evaluate(n=>{
   for(let i=0;i<n;i++)__alloy.frameUpdate(1/60);
   return __alloy.P.pos.z;
 },n);
 const form=()=>page.evaluate(()=>[__alloy.P.form,__alloy.P.wantSolid,document.querySelector('#form-1 .chip-name').textContent]);
 const place=z=>page.evaluate(z=>{
   const a=__alloy;
   a.P.pos.set(3.5,7,z);a.P.vel.set(0,0,0);a.P.ground=null;a.cam.yaw=0;
   a.step(1/120);
 },z);
 // Landscape keeps the original hold-to-slide gesture.
 await send('touchStart',await point('#form-1',1));
 assert.deepEqual(await form(),[1,false,'Melt']);
 await send('touchEnd');await run(2);
 assert.deepEqual(await form(),[0,false,'Melt']);
 for(const [width,height] of [[320,568],[375,552],[430,932],[390,844]]){
   await page.setViewportSize({width,height});
   await checkLayout(page);
 }
 // The media query change event follows layout on the next refresh.
 await page.waitForFunction(()=>document.getElementById('help-touch').textContent.includes('Tap Melt'),null,{polling:50,timeout:1500});
 const left=await point('#stick',1,.075),right=await point('#form-1',2);
 // Cross the edge of the pad, reverse and stop on the flat bridge. Use the
 // rendered pose, since physics is one fractional step ahead of the view.
 await run(88);
 const track=()=>page.evaluate(()=>{
   const a=__alloy, depth=[];
   for(let i=0;i<29;i++){
     a.frameUpdate(1/60);
     const aim=a.char.group.position.clone(); aim.y+=1.25;
     depth.push(aim.sub(a.camera.position).dot(a.camera.getWorldDirection(aim.clone())));
   }
   return {depth,z:a.P.pos.z,scale:visualViewport.scale};
 });
 // The browser can acknowledge a move before delivering its coalesced
 // pointer event. Wait for the frame that actually consumed the sample.
 const slide=async (y,sign)=>{
   await send('touchMove',await point('#stick',1,y));
   await page.waitForFunction(s=>s*__alloy.ctl.wz>.99,sign,{polling:30,timeout:1500});
   return track();
 };
 const initial=await track();
 await send('touchStart',left);
 const forward=await slide(-.16,-1);
 const reverse=await slide(1.06,1);
 await send('touchEnd');
 const stop=await track();
 assert.ok(forward.z<initial.z-1 && reverse.z>forward.z+.5,'continuous movement across stick bounds');
 const samples=[initial,forward,reverse,stop],depths=samples.flatMap(s=>s.depth);
 assert.ok(Math.max(...depths)-Math.min(...depths)<.012,'steady touch camera on reversal');
 assert.ok(samples.every(s=>s.scale===initial.scale),'steady page zoom');
 assert.equal(await page.evaluate(()=>Math.abs(__alloy.ctl.wz)),0);
 console.log('portrait stick reversal, camera depth and page scale');
 await send('touchStart',left);
 await send('touchStart',left,right);
 const z=await run(15);
 await send('touchEnd',right);
 assert.ok(await run(20)<z-1,'steering continues after lifting the Melt finger');
 assert.deepEqual(await form(),[1,false,'Stand']);
 await send('touchEnd');
 await page.tap('#form-1');assert.deepEqual(await form(),[0,false,'Melt']);
 await page.tap('#form-1');await place(-65.9);
 await page.tap('#form-1');assert.deepEqual(await form(),[1,true,'Stay']);
 await page.tap('#form-1');assert.deepEqual(await form(),[1,false,'Stand']);
 await page.tap('#form-1');await send('touchStart',left);
 assert.ok(await run(48)<-68.5);
 await send('touchEnd');assert.deepEqual(await form(),[0,false,'Melt']);
 await run(30);await place(-90.4);
 await page.tap('#form-1');await run(5);
 assert.ok(await page.evaluate(()=>!!__alloy.P.pour));
 await page.tap('#form-1');assert.deepEqual(await form(),[1,true,'Stay']);
 // Drop five units, then allow the puddle to settle on the lower deck.
 await run(132);
 assert.ok(await page.evaluate(()=>!__alloy.P.pour&&__alloy.P.onGround&&Math.abs(__alloy.P.pos.y-2)<.01));
 assert.deepEqual(await form(),[0,false,'Melt']);
 await page.tap('#form-2');assert.equal(await page.evaluate(()=>__alloy.P.form),2);
 console.log('landscape hold, portrait thumb targets, two-finger steering, tap Melt, Stand, crystal and grate');
 for(const level of [2,3]){
   checkMemory();await page.evaluate(level=>__alloy.switchLevel(level,true),level);
   await page.waitForFunction(()=>__alloy.state==='play');
   await checkLayout(page,'btn-magnet');
   await page.tap('#btn-magnet');
   assert.ok(await page.evaluate(()=>__alloy.combat.S.mag||__alloy.crucible.hot));
   await page.tap('#form-1');assert.deepEqual(await form(),[1,false,'Stand']);
   await page.tap('#btn-jump');await run(3);
   assert.deepEqual(await form(),[0,false,'Melt']);
 }
 console.log('portrait Magnet, Heat and jumping out of liquid');
}
async function mobile(browser){
 const page=await browser.newPage({viewport:{width:812,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});
 await setup(page,pathToFileURL('dist/Alloy.html').href+'?level=1&unlock=1');
 await page.tap('#btn-play');
 await page.evaluate(()=>{for(let i=0;i<122;i++)__alloy.frameUpdate(1/60)});
 await page.tap('#form-2');assert.equal(await page.evaluate(()=>__alloy.P.form),2);
 await page.tap('#form-3');assert.equal(await page.evaluate(()=>__alloy.P.form),3);
 await page.tap('#form-3');
 const touch=await page.context().newCDPSession(page);
 const stick=await page.locator('#stick').boundingBox();
 const point={x:stick.x+stick.width/2,y:stick.y+5};
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 await page.evaluate(()=>{for(let i=0;i<30;i++)__alloy.frameUpdate(1/60)});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.ok(await page.evaluate(()=>__alloy.P.pos.z<6));
 // Two taps in one frame must survive event coalescing. A third
 // releases the balloon. Exercise both this edge and real touch events.
 await page.evaluate(()=>{
   const a=__alloy,button=document.getElementById('btn-jump');
   const tap=()=>{for(const type of ['pointerdown','pointerup'])button.dispatchEvent(new PointerEvent(type,{pointerId:90,pointerType:'touch'}))};
   const mass=a.P.mass;
   tap();tap();a.step(1/120);
   if(!a.ctl.latched||a.P.form!==4||a.P.mass!==mass-6)throw Error('two taps between ticks');
   tap();for(let i=0;i<150;i++)a.step(1/120);
   if(a.P.form!==0||!a.P.onGround)throw Error('touch release');
 });
 await page.tap('#btn-jump');await page.tap('#btn-jump');
 await page.waitForFunction(()=>__alloy.P.form===4 && __alloy.ctl.latched,null,{polling:60,timeout:1800});
 assert.deepEqual(await page.evaluate(()=>[__alloy.P.form,__alloy.ctl.latched]),[4,true]);
 await page.tap('#btn-jump');
 await page.waitForFunction(()=>__alloy.P.form===0);
 await page.tap('#btn-pause');await page.tap('#btn-resume');
 console.log('standalone touch, stick, jump, latched inflation, release and pause');
 await portrait(page,touch);
 await page.close();
}
(async()=>{
 const args=['--mute-audio','--enable-gpu'];
 if(process.platform==='darwin')args.push('--use-angle=metal');
 const browser=await chromium.launch({headless:true,args});
 const timeout=setTimeout(()=>browser.close(),95000);
 try {
   const device=process.argv[2]||'desktop';
   assert.ok(['desktop','touch'].includes(device));
   await (device==='desktop'?desktop(browser):mobile(browser));
   assert.deepEqual(errors,[]);
 }
 finally {clearTimeout(timeout);await browser.close();}
})().catch(err=>{console.error(err,errors);process.exitCode=1;});
