// Opt in with ?stats=1, or use the short guest-only /?level=1&check=1
// route. No network, pixel readback, synchronous waits or saved results.
const quantile = (list,p) => {
  if (!list.length) return null;
  const a = list.slice().sort((x,y)=>x-y);
  return a[Math.ceil(a.length*p)-1];
};
const fmt = n => n==null ? 'n/a' : n.toFixed(1);

export function frameMeter(renderer,check) {
  const gl=renderer.getContext();
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const gpuName=debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const meter=document.createElement('output');
  meter.id='frame-meter';
  meter.setAttribute('aria-live','off');
  meter.style.cssText='position:fixed;left:10px;top:88px;z-index:1000;padding:9px 12px;border-radius:8px;background:#031026ec;color:#acfff6;font:12px/1.55 ui-monospace,monospace;max-width:calc(100vw - 20px);pointer-events:none;white-space:pre-line;overflow-wrap:anywhere';
  document.body.appendChild(meter);
  meter.textContent=check?'Checking movement…':'Frame meter · start a run';
  let active=null, last=0, start=0, pending=null, n=0, time=0, ended=false;
  const intervals=[],cpu=[],gpu=[];
  function report(mode,cap) {
    const frames=intervals.length;
    const fps=frames && 1000*frames/intervals.reduce((s,v)=>s+v,0);
    const long=intervals.filter(t=>t>1500/cap).length;
    const msg=[
      check?'Motion check complete · paused':'Frame meter',
      mode+' · '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+' · '+cap+' target',
      fmt(fps)+' draws/s · '+long+' long gaps in '+frames,
      'Frame gap · median '+fmt(quantile(intervals,.5))+' ms · p95 '+fmt(quantile(intervals,.95))+' ms',
      'CPU submit '+fmt(quantile(cpu,.5))+' ms · GPU '+fmt(quantile(gpu,.5))+' ms ('+gpu.length+' samples)'
    ];
    if(check)msg.push(gpuName);
    meter.textContent=msg.join('\n');
  }
  return {
    begin(now){
      if (ended) return;
      if (!time || (!check && now-last>500)) {time=now;last=0;}
      if (last)intervals.push(now-last);
      last=now;
      if(pending && gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT))gpu.push(gl.getQueryParameter(pending,gl.QUERY_RESULT)*1e-6);
        gl.deleteQuery(pending); pending=null;
      }
      if (timer && !pending && n%7===0) {
        active=gl.createQuery();
        if (active)gl.beginQuery(timer.TIME_ELAPSED_EXT,active);
      }
      n++;
      start=performance.now();
    },
    end(now,mode,cap){
      if(ended) return false;
      cpu.push(performance.now()-start);
      if(active){gl.endQuery(timer.TIME_ELAPSED_EXT); pending=active; active=null;}
      if(check && (now-time>=1100 || n>=68 || n>=3 && performance.now()-start>110)) {
        if(pending)gl.deleteQuery(pending);
        ended=true;report(mode,cap);return true;
      }
      if(!check && now-time>1250){
        report(mode,cap);time=now;intervals.length=cpu.length=gpu.length=0;
      }
      return false;
    }
  };
}
