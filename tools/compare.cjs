// Refresh current shots without running the archived original or its
// synchronous throughput test. Run one isolated page at a time, at rest.
// Requires local Playwright and the preview. node tools/compare.cjs desktop
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const mode=process.argv[2];
if(!['desktop','touch'].includes(mode))throw Error('Choose desktop or touch.');
const touch=mode==='touch';
const url='http://127.0.0.1:'+(process.env.PORT||4187)+'/';
const results='comparison/results.json';
const data=JSON.parse(fs.readFileSync(results));
const shots='comparison/shots/';
const sleep=t=>new Promise(r=>setTimeout(r,t));
const guest='?level=1&pr=1';
function checkMemory(){
  if(process.platform==='darwin' && execFileSync('sysctl',['-n','kern.memorystatus_vm_pressure_level'],{encoding:'utf8'}).trim()!=='1')
    throw Error('Memory pressure is elevated. Deferring the local capture.');
}

(async()=>{
  checkMemory();
  const args=['--mute-audio','--enable-gpu'];
  if(process.platform==='darwin')args.push('--use-angle=metal');
  const browser=await chromium.launch({args,headless:true});
  const watchdog=setTimeout(()=>browser.close(),85000);
  try{
    const page=await browser.newPage({viewport:{width:data.width,height:data.height},deviceScaleFactor:1,
      isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error') errors.push(e.text().slice(0,700));});
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.addInitScript(()=>{
      // Allow loader and transition callbacks. All other draws are
      // explicitly requested, with pauses in between to limit load.
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>setTimeout(()=>raf(t=>{
        if(!document.querySelector('#loader.done')||window.__alloy?.state==='boot')cb(t);
      }),140);
      let seed=17859;
      Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
    });
    await page.goto(url+guest);
    await page.waitForFunction(()=>window.__alloy?.state==='title'&&document.querySelector('#loader.done'),null,{polling:220,timeout:40000});
    await page.evaluate(()=>{
      window.a=__alloy;
      window.advance=n=>{for(let i=0;i<n;i++)a.frameUpdate(1/60)};
      window.key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
    });
    async function shoot(name,steps=0) {
      await sleep(250);
      await page.evaluate(n=>{advance(n);a.render()},steps);
      await sleep(240);
      await page.screenshot({path:shots+mode+'-kiln-'+name+'.png',scale:'css'});
    }
    await shoot('title',102);
    if(!touch) {
      const box=await page.evaluate(()=>document.getElementById('turn').getBoundingClientRect().toJSON());
      await page.mouse.move(box.x+box.width*.6,box.y+box.height*.41);
      await page.mouse.down();
      await page.mouse.move(box.x+box.width*.91,box.y+box.height*.4,{steps:5});
      await page.mouse.up();
      await page.evaluate(()=>advance(40));
      assert.ok(await page.evaluate(()=>Math.abs(a.P.yaw)>1));
      await page.evaluate(()=>document.querySelector('#turn').click());
      await page.evaluate(()=>advance(38));
    }
    await page.evaluate(()=>document.querySelector('#btn-play').click());
    const samples=[];
    for(const sector of [1,2,3]){
      checkMemory();
      if(sector>1)await page.evaluate(n=>a.switchLevel(n,true),sector);
      const reference=data.samples.find(x=>x.sector===sector&&x.mode===mode&&x.build==='original');
      await page.evaluate(()=>{delete window.__debugCam;advance(125)});
      // Also save the unforced chase view. The matched shots below use
      // the original camera anchor for the comparison slider only.
      await shoot(sector===1?'play':'play-'+sector);
      await page.evaluate(anchor=>{
        window.__debugCam=c=>c.position.fromArray(anchor);
        advance(1);
      },reference.camera);
      const draws=[];
      for(let i=0;i<3;i++){
        await sleep(235);
        draws.push(await page.evaluate(()=>{
          const r=a.renderer,info=r.info;
          const reset=info.autoReset;
          a.frameUpdate(1/60);
          info.autoReset=false;info.reset();
          try{
            const begin=performance.now();
            a.render();
            const submitMs=+(performance.now()-begin).toFixed(2);
            return {calls:info.render.calls,triangles:info.render.triangles,submitMs};
          }
          finally{info.autoReset=reset;}
        }));
      }
      await sleep(235);
      await page.screenshot({path:shots+mode+'-kiln-'+sector+'.png',scale:'css'});
      const details=await page.evaluate(()=>{
        const gl=a.renderer.getContext();
        const ext=gl.getExtension('WEBGL_debug_renderer_info');
        return {sector:a.world.level,state:a.state,coarse:matchMedia('(pointer:coarse)').matches,quality:a.quality.mode,
          device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),pos:a.P.pos.toArray(),
          camera:a.camera.position.toArray(),scenery:a.world.scenery,frame:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
      });
      assert.deepEqual(details.frame,[data.width,data.height]);
      assert.equal(details.coarse,touch);assert.equal(details.sector,sector);
      assert.equal(details.state,'play');assert.deepEqual(details.camera,reference.camera);
      assert.ok(reference.pos.every((x,i)=>Math.abs(x-details.pos[i])<.001));
      const mean=k=>Math.round(draws.reduce((total,d)=>total+d[k],0)/draws.length);
      const sample={mode,build:'kiln',...details,draws,calls:mean('calls'),triangles:mean('triangles')};
      samples.push(sample);
      console.log(mode,sector,sample.calls,sample.triangles,details.scenery);
      if(sector===1&&!touch){
        await page.evaluate(()=>{
          delete window.__debugCam;
          key('KeyW',true);advance(190);key('KeyW',false);advance(60);
          // Original walking camera distance for the meadow comparison.
          window.__debugCam=c=>c.position.copy(a.cam.target).addScaledVector(c.getWorldDirection(c.position.clone()),-6.8);
        });
        await shoot('meadow',1);
        await page.evaluate(()=>{delete window.__debugCam; a.cam.yaw=Math.PI-.09;a.cam.manualT=4;a.cam.dist=2.8;});
        await shoot('face',1);
      }
    }
    assert.deepEqual(errors,[]);
    data.samples=data.samples.filter(s=>s.mode!==mode||s.build!=='kiln').concat(samples);
    data.note='Archived original and visor measurements come from the first review. Current counts average three draws per matched camera in an isolated, paced guest page. Touch is browser emulation.';
    fs.writeFileSync(results,JSON.stringify(data,null,2)+'\n');
    require('./embed.cjs');
  }finally{clearTimeout(watchdog);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
