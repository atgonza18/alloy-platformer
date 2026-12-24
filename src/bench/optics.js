// The Lens shares the WebGL context and shader cache. Its own small square
// buffers leave the campaign's render targets alone when the dial is turned.
import { PerspectiveCamera, Vector4 } from '../lib.js';
import { Lux, LOOKS } from '../lux.js';

export function optics(renderer,scene,minis,obstructions,touch) {
  const eye=new PerspectiveCamera(35,1,.3,140);
  eye.layers.enable(2);
  const viewport=new Vector4(), cameraCanvas=renderer.domElement;
  let lens, res=0, angle=0, then=0;
  function draw(n,to,size) {
    const M=minis[n-1];
    if(!M)return false;
    const c=cameraCanvas, ctx=to.getContext?to.getContext('2d'):to;
    size ||= ctx.canvas.width;
    const d=Math.min(touch?480:576, c.width,c.height,size);
    if(!d)return false;
    if(!lens){
      lens=new Lux(renderer,scene,eye,{touch});
      lens.strength=LOOKS.bench.strength;
      lens.threshold=LOOKS.bench.threshold;
      lens.grade(LOOKS.bench.grade);
      lens.beams=0; lens.level=1;
    }
    if(res!==d){res=d;lens.setSize(d,d,0);}
    const now=performance.now()/1000,dt=Math.min(.066,now-then);
    then=now;angle+=dt*.34;lens.time=now;
    const w=M.w, a=M.g.rotation.y+.36*Math.sin(angle), h=(M.m.height||8)*.44;
    eye.position.set(w.x+Math.sin(a)*24,w.y+h+7,-w.s+Math.cos(a)*24);
    eye.lookAt(w.x,w.y+h,-w.s);eye.updateMatrixWorld();
    const was=M.g.visible, far=M.far.visible, hidden=[];
    function hide(o){if(o?.visible){hidden.push(o);o.visible=false;}}
    renderer.getViewport(viewport);
    const scale=renderer.getPixelRatio();
    try{
      for(const o of obstructions)hide(o);
      for(const o of minis){if(o!==M)hide(o.g);hide(o.ring?.group);}
      M.g.visible=true;M.lod(false);
      M.m.frame?.(now,dt,M.s);M.res?.frame?.(now,dt,M.s);
      renderer.setViewport(0,0,d/scale,d/scale);
      lens.render();
      ctx.drawImage(c,0,c.height-d,d,d,0,0,size,size);
    }finally{
      renderer.setRenderTarget(null); renderer.setViewport(viewport);
      M.lod(far);M.g.visible=was;
      for(const o of hidden)o.visible=true;
    }
    return true;
  }
  return {draw,dispose(){lens?.dispose();lens=null;},get size(){return res;}};
}
