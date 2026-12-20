// Track a deadline across display refreshes. Measuring only the time since
// the last draw discards the excess on every frame (e.g. 48 fps at 144 Hz).
export class FramePacer {
  reset() { this.next = undefined; }
  due(now, fps) {
    const period = 1000 / fps;
    if (this.fps !== fps || this.next === undefined) {
      this.fps = fps;
      this.next = now + period;
      return true;
    }
    // A slightly early callback on a 60 Hz display is still the only
    // opportunity to draw this refresh. Allow timing jitter within a
    // quarter interval while keeping a fixed deadline on faster panels.
    if (now < this.next - Math.min(4.16, period * .25)) return false;
    // Missed an entire interval? Start fresh without a burst of catch-up draws.
    this.next = now - this.next >= period ? now + period : this.next + period;
    return true;
  }
}

// Only the visible pose is interpolated. The collider, saves and inputs
// always use the latest state at 120 Hz. Never blend across a respawn.
export class RenderPose {
  constructor(player) {
    this.before = player.pos.clone();
    this.pos = player.pos.clone();
    this.remember(player);
  }
  remember(player) {
    this.before.copy(player.pos);
    this.yaw0 = player.yaw;
    this.roll0 = player.roll;
    this.phase0 = player.phase || 0;
  }
  sample(player, fraction) {
    const t = this.before.distanceToSquared(player.pos) > 0.75 ** 2
      ? 1 : Math.max(0, Math.min(1, fraction));
    this.pos.lerpVectors(this.before, player.pos, t);
    const dy = player.yaw - this.yaw0;
    this.yaw = this.yaw0 + Math.atan2(Math.sin(dy), Math.cos(dy)) * t;
    this.roll = this.roll0 + (player.roll - this.roll0) * t;
    this.phase = this.phase0 + ((player.phase || 0) - this.phase0)*t;
  }
}

// Exact first-order follow for a moving target. This keeps camera lag
// constant even when one refresh spans a different number of physics steps.
export function follow(value, from, to, rate, dt) {
  const k = rate * dt;
  if (k <= 0) return value;
  const a = -Math.expm1(-k);
  return value + (from - value) * a + (to - from) * (1 - a / k);
}

// Scale the stride with Kiln, never the controller. Give a smaller runner
// a slightly longer reach through stance so the cadence stays relaxed.
export const KILN_SCALE = .72;
export const REEL_STRIDE = 7*28/60;
export const strideLength = run => 1.12 + (REEL_STRIDE*KILN_SCALE*1.135-1.12)*run;
export const strideAngle = (distance,run) => 2*Math.PI*distance/strideLength(run);

// Match the rendered runner along the viewing direction. A conventional
// follow delay of 7 / 15 metres makes a stop or reversal look like a zoom.
// Keep the lateral and vertical easing, even while steering around a bend.
export function steadyDepth(target, runner, yaw) {
  const x = Math.sin(yaw), z = Math.cos(yaw);
  const lag = (runner.x - target.x)*x + (runner.z - target.z)*z;
  target.x += x*lag;
  target.z += z*lag;
}

// Swept camera boom. Find how much the padded obstacle would have to
// grow for the segment to graze it. At a corner, use this clearance to
// pull in continuously instead of switching from a miss to a close hit.
export function cameraReach(origin,dir,length,colliders) {
  const pad=.3, margin=1.62;
  const ux=Math.max(Math.abs(dir.x),1e-7);
  const uy=Math.max(Math.abs(dir.y),1e-7);
  const uz=Math.max(Math.abs(dir.z),1e-7);
  const xy=1/(ux+uy),xz=1/(ux+uz),yz=1/(uy+uz);
  const ex=origin.x+dir.x*length,ey=origin.y+dir.y*length,ez=origin.z+dir.z*length;
  const radius=margin+pad;
  const x0=Math.min(origin.x,ex)-radius,x1=Math.max(origin.x,ex)+radius;
  const y0=Math.min(origin.y,ey)-radius,y1=Math.max(origin.y,ey)+radius;
  const z0=Math.min(origin.z,ez)-radius,z1=Math.max(origin.z,ez)+radius;
  let best=length;
  for(const c of colliders){
    const lo=c.min,hi=c.max;
    if(c.noCam || c.grate || c.off || hi.z<z0 || lo.z>z1 || hi.x<x0 || lo.x>x1 || hi.y<y0 || lo.y>y1)continue;
    // A floor entirely below a rising boom cannot come between the
    // player and the camera. Ignore it even inside the easing margin.
    if(dir.y>=0 && hi.y+pad<origin.y) continue;
    const edge=pad-(c.type==='cyl' ? c.r*.18 : 0);
    // Signed slab coordinates, with each axis pointing along the ray.
    const ax=(dir.x<0?origin.x-hi.x:lo.x-origin.x)-edge;
    const bx=(dir.x<0?origin.x-lo.x:hi.x-origin.x)+edge;
    const ay=(dir.y<0?origin.y-hi.y:lo.y-origin.y)-pad;
    const by=(dir.y<0?origin.y-lo.y:hi.y-origin.y)+pad;
    const az=(dir.z<0?origin.z-hi.z:lo.z-origin.z)-edge;
    const bz=(dir.z<0?origin.z-lo.z:hi.z-origin.z)+edge;
    if(ax<0 && ay<0 && az<0 && bx>0 && by>0 && bz>0)continue;
    // An interval exists iff every entry precedes every exit. Solving
    // those linear inequalities gives the distance to a near miss.
    const gap=Math.max(0,-bx,-by,-bz,ax-length*ux,ay-length*uy,az-length*uz,
      (ax*uy-by*ux)*xy,(ay*ux-bx*uy)*xy,
      (ax*uz-bz*ux)*xz,(az*ux-bx*uz)*xz,
      (ay*uz-bz*uy)*yz,(az*uy-by*uz)*yz);
    if(gap>=margin)continue;
    // Reduce anticipation for objects beyond the near end of the boom.
    // A wall in front of the player should never zoom the camera behind it.
    const behind=Math.max((1.3*ux-bx)/Math.max(margin*(1-ux*1.45),1.3*ux),
      (1.3*uy-by)/Math.max(.18,1.3*uy),(1.3*uz-bz)/Math.max(margin*(1-uz*1.45),1.3*uz));
    const t=Math.max(gap/margin,behind);
    if(t>=1)continue;
    // When pitching towards the floor, approach its *actual* intersection.
    // Expanding a nearly parallel surface would cause a sudden zoom.
    const vertical=dir.y<0 && ay>0 ? ay/uy : (ay-gap)/(uy+.025);
    const approach=Math.max(1.3,(ax-gap*(1-ux))/(ux+.025),vertical,(az-gap*(1-uz))/(uz+.025));
    best=Math.min(best,approach+(length-approach)*t*t*(3-2*t));
  }
  return best;
}


// Critically damped form zoom. An exact step is independent of frame
// cadence and starts by accelerating from rest rather than jumping.
export function followZoom(camera,goal,dt) {
  const rate=10.5, displacement=camera.zoom-goal;
  const change=camera.zoomVelocity+rate*displacement;
  const decay=Math.exp(-rate*dt);
  camera.zoom=goal+(displacement+change*dt)*decay;
  camera.zoomVelocity=(camera.zoomVelocity-rate*change*dt)*decay;
}
