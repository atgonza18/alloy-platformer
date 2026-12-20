// One small desktop page. Throttle animation callbacks to avoid continuous
// GPU work. Use the saved original measurements, never load the old game.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:'+(process.env.PORT||4187)+'/';
const args=['--mute-audio','--enable-gpu'];
if(process.platform==='darwin')args.push('--use-angle=metal');
(async()=>{
  const b=await chromium.launch({args,headless:true});
  const watchdog=setTimeout(()=>b.close(),38000);
  try {
    const p=await b.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
    const errors=[];
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,320))});
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,250))});
    await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    const standalone=await p.request.get(base+'Alloy.html');
    assert.ok((await standalone.body()).equals(fs.readFileSync('dist/Alloy.html')));
    await p.goto(base+'comparison/');
    await p.click('[data-mode=touch]');
    await p.click('[data-view="2"]');
    await p.click('[data-cut="0"]');
    await p.waitForFunction(()=>document.querySelector('#after').naturalWidth===960);
    assert.ok(await p.evaluate(()=>/touch-(kiln|upgrade)-2[.]png$/.test(document.querySelector('#after').src)&&document.querySelector('#divider').hidden&&document.querySelector('#calls').textContent.includes('→')));
    await p.click('[data-cut="39"]');
    await p.focus('#wipe');await p.keyboard.press('ArrowRight');
    assert.equal(await p.inputValue('#wipe'),'40');
    assert.equal(await p.evaluate(()=>document.querySelector('#play').href),base);
    console.log('offline file and comparison OK');
    await p.addInitScript(()=>{
      const request=window.requestAnimationFrame.bind(window);
      const pixel=new Uint8Array(4);
      window.samples=[];
      window.requestAnimationFrame=cb=>setTimeout(()=>request(now=>{
        const a=window.__alloy;
        if (window.stride && a?.state==='play' && stride.length < 24) {
          const before = a.frame;
          cb(now);
          if (a.frame!==before) stride.push([now,a.char.group.position.z,a.P.pos.z,a.camera.position.z]);
          return;
        }
        if(!window.measure||a?.state!=='play'||samples.length>=5)return cb(now);
        const r=a.renderer,gl=r.getContext(),info=r.info,reset=info.autoReset,start=a.frame;
        info.autoReset=false;info.reset();
        try {
          const t=performance.now();
          cb(now);
          if(a.frame===start)return;
          const submit=performance.now()-t;
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          samples.push({ms:+(performance.now()-t).toFixed(2),submit:+submit.toFixed(2),calls:info.render.calls,triangles:info.render.triangles});
        }finally{info.autoReset=reset;}
      }),window.stride && stride.length<24 ? 0 : 165);
    });
    await p.goto(base+'?level=1');
    const wait=fn=>p.waitForFunction(fn,null,{polling:155});
    await wait(()=>window.__alloy?.state==='title'&&document.querySelector('#loader.done'));
    const state=()=>p.evaluate(()=>({phase:__alloy.state,frame:__alloy.frame,audio:__alloy.sfx.ctx?.state}));
    const sleeping=async phase=>{
      const s=await state();await p.waitForTimeout(610);
      const t=await state();console.log(phase,s,t);
      assert.equal(t.phase,phase);assert.equal(s.frame,t.frame);
    };
    await p.waitForTimeout(4180);
    await sleeping('title');
    await p.keyboard.press('Enter');
    await wait(()=>__alloy.state==='play'&&__alloy.sfx.running);
    // Settle the camera using logic alone before the five spaced frames.
    for(let i=0;i<5;i++){
      await p.evaluate(()=>{for(let i=0;i<30;i++)__alloy.frameUpdate(1/60)});
      await p.waitForTimeout(185);
    }
    await p.evaluate(()=>window.measure=true);
    await wait(()=>samples.length===5);
    const result=await p.evaluate(()=>{
      const a=__alloy,gl=a.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {camera:a.camera.position.toArray(),pos:a.P.pos.toArray(),device:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
        quality:a.quality.mode,ratio:a.quality.pr,msaa:a.composer.readBuffer.samples,cap:a.fpsCap,samples};
    });
    console.log(result);
    await p.screenshot({path:'comparison/shots/desktop-kiln-timing.png'});
    await p.keyboard.press('Escape');
    await wait(()=>__alloy.state==='pause'&&!__alloy.sfx.running);
    await sleeping('pause');
    const f=(await state()).frame;
    await p.click('#btn-resume');
    await wait(()=>__alloy.state==='play'&&__alloy.sfx.running);
    await p.waitForTimeout(420);
    const resumed=await state();console.log('resumed',resumed);assert.ok(resumed.frame>f);
    assert.equal(result.cap,60);
    // One short stretch at the browser's native cadence, bounded to 24
    // frames. All the rest of this check uses spaced animation callbacks.
    await p.keyboard.down('w');
    await p.evaluate(()=>window.stride=[]);
    await wait(()=>stride.length===24);
    await p.keyboard.up('w');
    const run=await p.evaluate(()=>{
      const a=__alloy;
      const timing=stride.slice(1).map(([t],i)=>+(t-stride[i][0]).toFixed(2));
      const motion=stride.every(([,z,,cam],i)=>!i||(z<stride[i-1][1]&&cam<=stride[i-1][3]));
      return {timing,motion,position:a.P.pos.toArray(),form:a.P.form};
    });
    console.log('motion',run);
    assert.ok(run.motion);
    assert.ok(run.position[2]<7);
    await p.keyboard.press('Space');
    await p.waitForTimeout(240);
    assert.ok(await p.evaluate(()=>__alloy.P.pos.y>0));
    await p.keyboard.press('Escape');
    await p.click('#btn-controls');
    await p.click('#btn-fps');
    assert.equal(await p.evaluate(()=>__alloy.fpsCap),30);
    await p.click('#btn-fps');
    assert.equal(await p.evaluate(()=>__alloy.fpsCap),60);
    result.run=run;
    await p.close();
    assert.deepEqual(errors,[]);
    fs.writeFileSync('comparison/kiln-timing.json',JSON.stringify(result,null,2)+'\n');
  } finally {clearTimeout(watchdog);await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
