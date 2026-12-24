// The pressure circuit on Tolliver. Reuses the cuff's cast/swap and the normal
// jump / strike buttons. This state lives for one act, never in a profile.
const { hypot, abs, max, min } = Math;
const close = (p, q, radius, h = 1.2) => !!p && abs(p.y - q.y) < h && hypot(p.x - q.x, p.s - q.s) < radius;
export function newRelay(act) {
  return {
    stage: ['off', 'pedals', 'valves', 'wheels', 'saved'][act],
    charges: act === 4 ? 4 : 0, goal: act < 3 ? 3 : 4, target: -1,
    warning: 0, surge: 0, linked: false, source: -1,
    lock: false, cooldown: 0, caught: 0, switchCount: 0, misses: 0,
    swing: -1, piston: 0, lift: 0, jump: false
  };
}

// A socket accepts an echo in any form. Side valves and wheels first need
// a strike. Being able to re-seat a lost twin keeps retries to one button.
function socket(p, body, casting = false) {
  const t = p.tolliver;
  if (!body || !p.boss || p.won) return -1;
  if (p.act === 1) return p.brakes.findIndex(b => b.on && close(body, b, b.r + .13, .87));
  if (p.act === 2) return p.valves.findIndex(v =>
    v.i && v.on && close(body, v, 2.08) && (!casting || p.t - v.hitAt < 4));
  if (p.act === 3 && t.relay.stage === 'wheels')
    return p.wheels.findIndex(w => w.on && close(body, w, 2.23) &&
      (!casting || p.t - (w.hitAt ?? -9) < 5));
  return -1;
}

export function castRelay(p, flip) {
  const t = p.tolliver, r = t.relay;
  const here = socket(p, p, true), previous = p.ghost();
  if (here >= 0 && previous && socket(p, previous) < 0 && p.cool <= 0) p.popEcho();
  const old = p.ghost(), from = socket(p, p), to = socket(p, old);
  flip.call(p);
  const e = p.ghost();
  if (!e) return;
  if (old !== e) {
    p.newEcho(e);
    if (here < 0) return;
    // Keep the twin's feet at the player's feet. The ordinary swap then
    // always has a valid destination, even beside a solid brake wheel.
    Object.assign(e, { x: p.x, s: p.s, y: p.y, yaw: p.yaw, phase: p.phase,
      vx: 0, vy: 0, vs: 0, spin: 0, form: 0, state: 'hold', t: e.len,
      hold: 9, holdMax: 9, ground: true, ox: 0, os: 0, oy: 0, trail: [], on: null });
    p.lift_(true);
    t.echoed = here;
    r.source = here;
    // An expired partner can be replaced on the last active wheel. Doing
    // so leaves both wheels staffed, just like a clean exchange.
    if (p.act === 3 && r.charges && here === r.lastSide) r.lastSwitch = r.switchCount - 1;
    return;
  }
  if (from < 0 || to < 0 || from === to || socket(p, p) !== to || socket(p, e) !== from) return;
  // A clean switch kills carry-over speed. Continuing to lean on the stick
  // is fine, but a quick tap cannot launch Kiln over the far edge.
  p.vx = p.vs = 0;
  e.hold = e.holdMax = 9;
  r.switchCount++;
  t.echoed = r.source = from;
  if (p.act === 3) {
    p.wheels[from].w = 7;
    p.wheels[to].w = 9;
  }
}

export function updateRelay(p, dt) {
  const t = p.tolliver, r = t.relay;
  r.surge = max(0, r.surge - dt * 1.32);
  r.cooldown = max(0, r.cooldown - dt);
  if (p.act > 3) return r;
  const e = p.ghost();
  const src = e?.state === 'hold' ? socket(p, e) : -1;
  const me = socket(p, p);
  t.echoed = r.source = src;
  r.linked = src >= 0 && me >= 0 && me !== src;
  if (r.linked && e) e.hold = e.holdMax = 9;
  // The two catwalks move vertically as the boiler heaves.
  if (src >= 0 && p.act > 1) {
    e.y = (p.act === 2 ? p.valves : p.wheels)[src].y + t.heave;
  }
  return r;
}

function brakeBite(p) {
  const t = p.tolliver, r = t.relay;
  t.both = 0;
  r.charges = ++p.shoes;
  r.warning = 0;
  r.lock = false;
  r.surge = 1;
  p.steam = [];
  p.rings = [];
  p.popEcho();
  p.event('foe:pair', t);
  p.event('foe:bite', { n: p.shoes });
  p.react('cheer', .8);
  p.go9('bite');
  p.say(['', 'One brake caught!', 'Two down. Watch for a double blast!', 'Brakes locked. Climb aboard!'][p.shoes], 1.7);
}

// Round 1 teaches two feet. Round 2 turns the second foot into a decoy.
// Round 3 is a return salvo. The aim locks before the swap, never tracks
// the player after the warning starts, and a miss never resets a prior shoe.
export function intercept(p, dt, slow) {
  const t = p.tolliver, r = t.relay;
  if (!r.lock) {
    if (!r.linked || r.cooldown > 0) return false;
    if (!t.round) {
      if (t.both > .33) brakeBite(p);
      return true;
    }
    r.lock = true;
    r.target = 1 - r.source;
    r.swapsAtLock = r.switchCount;
    r.warning = .01;
    p.steam = [];
    p.rings = [];
    t.kind = 'parry';
    p.go9('tell');
    p.event('foe:tell', { kind: 'parry' });
    return true;
  }
  const q = p.brakes[r.target];
  Object.assign(t.gaze, { x:q.x, s:q.s, y:q.y+.62 });
  r.warning = min(1, r.warning + dt / ((t.round === 1 ? 2.05 : r.caught ? 1.48 : 1.74) * slow + min(1, .32 * r.misses)));
  if (r.warning < 1) return true;
  const saved = r.source === r.target && r.switchCount > r.swapsAtLock && !close(p, q, 2.4);
  p.event('foe:blow', { kind: 'parry' });
  r.warning = 0;
  r.lock = false;
  r.surge = 1;
  r.missed = !saved;
  t.blow = 1;
  p.go9('rest');
  if (!saved) {
    r.misses++;
    r.cooldown = 1.1;
    if (close(p, q, 2.55, 2.5)) p.hurt(q.x - p.x || .15, -1);
    p.say('Swap when the red target locks on you', 2.2);
  } else if (++r.caught >= t.round) {
    brakeBite(p);
  } else {
    r.cooldown = .58;
    p.event('foe:pair', t);
    p.say('One more blast! Wait for the target', 1.45);
  }
  return true;
}

export function valves(p, dt) {
  const t = p.tolliver, r = t.relay, V = p.valves;
  V[0].on = !V[0].open;
  V[1].on = V[2].on = V[0].open && !V[1].open;
  for (const v of V) {
    const held = r.source === v.i;
    v.k = v.open || held ? 1 : max(0, v.k - dt / 4);
    if (!v.on || p.spinT <= 0 || r.swing === p.spinId || !close(p, v, 2.08, 1.65)) continue;
    r.swing = p.spinId;
    v.k = 1;
    v.hitAt = p.t;
    p.event('foe:valve', { i: v.i, by: 'me' });
    if (!v.i) {
      v.open = true;
      v.on = false;
      r.charges = 1;
      r.surge = 1;
      p.react('cheer', .5);
      p.say('Two side valves. Keep one open with Echo', 2.5);
    } else if (held || r.source < 1) {
      t.last = v.i;
    } else {
      V[1].open = V[2].open = true;
      V[1].on = V[2].on = false;
      V[1].k = V[2].k = 1;
      r.surge = 1;
      r.charges = 3;
      r.stage = 'tickle';
      p.popEcho();
      p.steam = [];
      t.hump = null;
      t.hn = 0;
      p.event('foe:valves', t);
      p.react('cheer', .8);
      p.say('Pressure down! Roll on the ticklish spot', 2.1);
    }
  }
  if (!V[1].open && V[0].open) r.charges = r.source > 0 ? 2 : 1;
}

// Charge a wheel, leave the echo winding it and strike the second wheel.
// Each strike reverses the clutch. The only way to reach the new wheel
// while the other stays powered is to exchange places with the twin.
export function brakeTrain(p, dt, slow, platform) {
  const t = p.tolliver, r = t.relay, W = p.wheels;
  if (r.stage === 'piston') {
    r.piston = min(1, r.piston + dt * 2.5);
    const high = p.y - platform.y - t.heave;
    if (!p.ground && !p.fly9 && high > .62 && p.jumping) r.jump = true;
    if (p.ground && r.jump) {
      if (r.piston > .45 && close(p, platform, platform.r + .35, .8)) {
        r.charges = r.goal;
        r.surge = p.wheelK = 1;
        r.stage = 'saved';
        r.piston = 0;
        p.event('foe:pair', t);
      }
      r.jump = false;
    }
  } else {
    if (r.source >= 0) {
      r.target = 1 - r.source;
      W[r.source].w = max(5, W[r.source].w);
    } else {
      r.target = -1;
      r.warning = 0;
    }
    const side = socket(p, p);
    if (side >= 0 && p.spinT > 0 && r.swing !== p.spinId) {
      r.swing = p.spinId;
      const w = W[side];
      w.hitAt = p.t;
      w.hits.push(p.t);
      if (w.hits.length > 4) w.hits.shift();
      w.w = 10;
      p.event('foe:wheel', { i: side, by: 'me' });
      if (r.linked && r.target === side && (r.charges === 0 || (side !== r.lastSide && r.switchCount > r.lastSwitch))) {
        r.lastSwitch = r.switchCount;
        r.charges++;
        r.warning = 0;
        r.surge = 1;
        r.target = 1 - side;
        r.lastSide = side;
        p.wheelK = r.charges / r.goal;
        p.event('foe:both9', t);
        if (r.charges === 3) {
          r.stage = 'piston';
          r.target = -1;
          p.popEcho();
          p.say('Jump on the center piston to brake!', 2.3);
        }
      }
    }
    if (r.charges && r.stage !== 'piston') {
      // Superheated wheel. The glow fills, then the twin vents it safely.
      // A miss costs a little time, never a charge.
      r.target = 1 - r.lastSide;
      if (r.source === r.target) {
        r.warning = min(1, r.warning + dt / (2.5 * slow + min(1.5, r.misses * .45)));
        if (r.warning >= 1) {
          r.warning = 0;
          r.misses++;
          const hot = W[r.lastSide];
          if (close(p, hot, 2.45) && !p.fly9) {
            p.gap = max(40, p.gap - 18);
            p.pop9(7.2);
            p.event('foe:blow', { kind: 'bar' });
            p.say('Swap to the cool wheel!', 1.7);
          }
        }
      } else r.warning = 0;
    }
  }
  for (const w of W) {
    w.on = r.stage === 'wheels';
    w.a += w.w * dt * (w.i ? 1 : -1);
    w.w = r.stage === 'piston' ? 9 : w.w * Math.exp(-.84 * dt);
  }
}
