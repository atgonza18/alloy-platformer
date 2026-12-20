// Keep the two hands independent, so turning the view never strafes the
// player. Classic preserves the original arrow and WASD movement aliases.
export const layouts={
  wasd:['W A S D','Arrows'],
  arrows:['Arrows','W A S D'],
  classic:['WASD or arrows','Mouse drag']
};
export const layoutFor = id => Object.prototype.hasOwnProperty.call(layouts,id) ? id : 'wasd';
const axis=(a,b)=>Number(!!a)-Number(!!b);
export function keyboardAxes(out,keys,layout){
  const classic=layout==='classic', arrows=layout==='arrows';
  if(classic){
    out.forward=axis(keys.KeyW||keys.ArrowUp,keys.KeyS||keys.ArrowDown);
    out.side=axis(keys.KeyD||keys.ArrowRight,keys.KeyA||keys.ArrowLeft);
    out.x=out.y=0;
  }else{
    const ax=axis(keys.ArrowRight,keys.ArrowLeft),ay=axis(keys.ArrowUp,keys.ArrowDown);
    const wx=axis(keys.KeyD,keys.KeyA),wy=axis(keys.KeyW,keys.KeyS);
    out.forward=arrows?ay:wy; out.side=arrows?ax:wx;
    out.x=arrows?wx:ax; out.y=arrows?wy:ay;
  }
  return out;
}

export function resetLook(cam){
  cam.lookX=cam.lookY=0;
  cam.recenter=null;
}

export function centerBehind(cam,yaw){
  resetLook(cam);
  cam.dragX=cam.dragY=cam.steer=0;
  // Take a snapshot. Steering with the camera on the following frames
  // must not move this target as Kiln turns.
  const delta=yaw-Math.PI-cam.yaw;
  cam.recenter=cam.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
  cam.manualT=.85;
}
export function keyboardLook(cam,input,dt){
  if(input.x||input.y)cam.recenter=null;
  if(cam.recenter!=null){
    const t=-Math.expm1(-dt*13);
    cam.yaw+=(cam.recenter-cam.yaw)*t;
    cam.pitch+=(.3-cam.pitch)*t;
    if(Math.abs(cam.recenter-cam.yaw)+Math.abs(.3-cam.pitch)<.002) {
      cam.yaw=cam.recenter; cam.pitch=.3; cam.recenter=null;
    }
    return;
  }
  if(!input.x&&!input.y&&!cam.lookX&&!cam.lookY)return;
  const k=-Math.expm1(-dt*19);
  const vx=input.x*2.5, vy=input.y*1.46;
  const dx=(vx-cam.lookX)*k,dy=(vy-cam.lookY)*k;
  // Integrate the exponential velocity profile over the whole frame.
  cam.yaw-=vx*dt-dx/19;
  cam.pitch=Math.max(-.35,Math.min(1.25,cam.pitch-vy*dt+dy/19));
  cam.lookX+=dx;cam.lookY+=dy;
  if(Math.abs(cam.lookX)<.001)cam.lookX=0;
  if(Math.abs(cam.lookY)<.001)cam.lookY=0;
  cam.steer=0;cam.manualT=2.2;
}
