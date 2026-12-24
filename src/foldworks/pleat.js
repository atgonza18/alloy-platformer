// Three ribbons hold a bridge in a crane's beak. Each one needs a different
// fold: windbreak, returning crane, airborne glider + dive. The launch and
// mid-air ribbon catch retain the regular Foldworks controls and events.
import { atPost, clamp, court, END, posts, STEP } from './trail.js';
const { abs, min, max, hypot } = Math;
const distance = (a,b) => hypot(a.x - b.x, a.s - b.s);
const knot = i => ({ x:posts[i].x, s:posts[i].s+3.36, y:court.y+2.72 });
const grace = p => min(.45, .025*p.saved.size + .09*p.pleat.misses);
// Two side fans become stepping stones in the sky. Start across the court
// from the right-hand launch, then bank back toward it and the center seal.
export const drafts = [-1,1].map(d=>({x:d*4.48,s:END+.15,y:court.y+2.15}));
const stageFor = ['sweep','darts','crest','saved'];
const set = (q, stage) => {q.stage=stage; q.age=0; q.warning=0;};
const here = p => !!p.ground && atPost(p);
const pulse = (p,source,kind='mint') => {
  p.pleat.flare = {x:source.x,s:source.s,y:source.y??court.y,kind,at:p.t};
};
function plan() {
  const n=this.lit, last=this.pleat, same=last?.ribbon===n;
  this.atk=null;
  this.wind=null;
  // Restart on the last tied ribbon. A retry from the rear of the
  // court would place both guide birds beyond a left/right crossing.
  if (n>0 && n<3 && this.mode==='run' && this.ground===court) {
    this.x=posts[n-1].x; this.s=posts[n-1].s;
  }
  this.rest= same ? 1.17 : [1.18,.88,.96,0][n];
  this.moves=[];
  this.pleat={
    ribbon:n, stage:stageFor[n], age:0, warning:0, drafts:0,
    misses: same ? last.misses+1 : 0, guard:false, airborne:false, captured:false,
    last:n ? knot(n-1) : null, tiedAt:n && !same ? this.t : -20,
    flare:n && !same ? { ...knot(n-1), at:this.t, kind:'gold' } : null,
    target:n<3?knot(n):null, shotAt:-10, launchedAt:-10, liftedAt:-10
  };
  if (n && !same) this.hp=min(3,this.hp+1);
}
function begin(p,kind) {
  const bonus=grace(p);
  const lead=kind==='wing' ? 1.32+bonus : kind==='darts' ? 1.03+bonus : 1.24+bonus;
  const dur=kind==='wave' ? 1.82+bonus : kind==='wing' ? 1.43+bonus : 1.48;
  p.atk={kind,lead,dur,t:0,front:END+5,marks:[],fired:false,crossed:false};
  p.event('threat',p.atk);
}
function retryBeat(p,notice) {
  const q=p.pleat;
  p.atk=null;
  q.misses++;
  q.guard=false;
  q.warning=0;
  p.rest=min(1.68,.86+q.misses*.16);
  if (notice) p.say(notice,1.45);
}
function charged(p,launch=false) {
  const q=p.pleat;
  set(q,'charge');
  pulse(p,p.target,'gold');
  p.atk=null;
  p.rest=0;
  p.guardT=0;
  p.wind={time:p.target.lead+.56,lead:p.target.lead,charge:true,spent:true,block:true,up:here(p)};
  p.event('charge');
  p.inv=max(p.inv,1.13);
  if (launch) { p.cast(); p.ride(); q.launchedAt=p.t; }
}
function highDraft(p) {
  // Preserve the captured wind after a missed landing. A subsequent tap
  // from the floor launches again, even without another attack.
  p.cast();
  p.vy=10.2;
  p.jumpQ=p.coyote=p.air=0;
  p.ground=null;
  p.jumping=true;
  p.floated=false;
  p.event('launch',court);
}
function catchDraft(p) {
  const q=p.pleat;
  set(q,'glide');
  q.airborne=q.captured=true;
  q.liftedAt=p.t;
  p.atk=null;
  p.vy=max(p.vy,7.2);
  p.inv=max(p.inv,.66);
  p.glide.t=0;
  p.glide.T=2.5+grace(p); p.glide.charged=true;
  pulse(p,p);
  p.event('block');
}
function pulseDarts(p,dt,a,q) {
  // Three darts hit together. The central tell never follows the player
  // after it locks. The outside pair punishes blind sidesteps but any
  // single dart can become Kiln's messenger.
  if (a.t<a.lead) { q.warning=.14*a.t/a.lead; return; }
  if (!a.fired) {
    a.fired=true;
    const x=clamp(p.x,-6.8,6.8), s=clamp(p.s,END-5.85,END+2.04);
    for(const side of [0,-1,1]) {
      const X=x+side*2.95;
      if (abs(X)>7.15) continue;
      a.marks.push({x:X,s:s+(side?.62:0),t:0,side});
    }
    p.event('gust',{lead:a.lead});
  }
  for(const m of a.marks) m.t+=dt;
  const time=a.marks[0].t;
  q.warning=min(1,time/.8);
  if (time>=.8 && !a.crossed) {
    a.crossed=true;
    const target=a.marks.find(m=>distance(p,m)<1.65);
    for(const m of a.marks) p.event('dart',m);
    if (target && p.guardT>0 && p.y-court.y<1.9) {
      p.event('block');
      p.atk=null;
      p.guardT=0;
      p.inv=max(p.inv,.82);
      q.captured=true;
      set(q,'carry');
      // Her other wing pushes a crease across the return route. Players
      // may jump it, fold a second shield, or race to the far post.
      begin(p,'wave');
      p.atk.lead=.58; p.atk.dur=1.21;
      pulse(p,target);
      return;
    }
    if (target && distance(p,target)<1.19 && p.y-court.y<1.4) p.hurt(p.x-target.x || .1,p.s-target.s || -.5);
  }
  if(time>1.31) retryBeat(p,'Stay on a dart mark. Fold to catch it');
}
function sweep(p,a,q) {
  const elapsed=a.t-a.lead;
  q.warning=clamp(a.t/a.lead);
  if (elapsed<0) return;
  if (!a.fired) {a.fired=true;p.event(a.kind,a);}
  a.front=END+5-13*elapsed/a.dur;
  const gap=a.front-p.s, low=p.y-court.y;
  if(a.kind==='wing') {
    if (!a.crossed && gap<.60) {
      a.crossed=true;
      if (q.stage==='sweep') {
        if(p.guardT>0) p.event('block');
        else if(p.form!==1 && low<1.85) p.hurt(0,-1);
        else pulse(p,p);
      } else if (here(p) && (q.guard || p.guardT>0)) {
        p.event('block');
        q.captured=true;
        charged(p);
        return;
      }
      else if (p.guardT>0) p.event('block');
      else if (p.form!==1 && low<1.85) p.hurt(0,-1);
    }
  } else {
    if (q.stage==='crest' && p.glide && low>.32 && gap<1.98 && gap>-1.72) {
      catchDraft(p);
      return;
    }
    if (!a.crossed && gap<.46) {
      a.crossed=true;
      if (low<.47) {if (p.guardT>0) p.event('block');else p.hurt(0,-1);}
    }
  }
  if(elapsed>a.dur && q.stage==='sweep') {
    p.atk=null;
    set(q,'wing');
    p.rest=.92;
    return;
  }
  if(elapsed>a.dur && q.stage==='carry') {p.atk=null;return;}
  if(elapsed>a.dur) retryBeat(p,a.kind==='wing'?'Fold on the left ring to turn her wing':'Jump, then Fold to ride the crease');
}
function gust(dt) {
  const q=this.pleat;
  if (!q || this.won || this.mode!=='run') return;
  q.age+=dt;
  if (q.stage==='charge') {
    if(this.wind) this.wind.up=here(this);
    return;
  }
  if (q.stage==='return') {
    if (this.t-q.shotAt>=.41) {
      this.event('block');
      charged(this);
      pulse(this,q.target,'gold');
    }
    return;
  }
  if(q.stage==='carry') {
    if(this.atk) {this.atk.t+=dt; sweep(this,this.atk,q);}
    return;
  }
  if(q.stage==='glide') {
    const draft=drafts[q.drafts];
    if(draft && this.glide && distance(draft,this)<1.78) {
      q.drafts++;
      q.draftAt=this.t;
      this.glide.t=0;
      this.glide.T=2.55;
      this.glide.charged=true;
      this.glide.burst=.33;
      this.vy=this.y-court.y<3.1 ? 7.55 : 4.2;
      pulse(this,draft,'gold');
      this.event('block');
    }
    const stamp=this.stamp;
    if(stamp && stamp.at>=q.liftedAt && stamp.at!==q.lastStamp) {
      q.lastStamp=stamp.at;
      if (q.drafts===drafts.length && distance(stamp,this.target)<2.02) {
        q.captured=false;
        this.event('block');
        charged(this,true);
        return;
      }
      this.say('Wind saved! Try the center seal again',1.6);
    }
    q.airborne=!!this.glide;
    return;
  }
  if(this.rest>0) {this.rest-=dt;return;}
  if(!this.atk) begin(this,q.stage==='crest'?'wave':q.stage==='sweep'?'wing':q.stage);
  const a=this.atk;
  a.t+=dt;
  if (a.kind==='darts') pulseDarts(this,dt,a,q);
  else {
    if (q.guard && !here(this)) q.guard=false;
    if (q.guard) this.guardT=.32;
    sweep(this,a,q);
  }
}
const text={
  first:'Melt under the first wing', low:'Stay low until the sweep passes',
  left:'Glide into the left paper bird', right:'Bank right into the second bird',
  hop:'Jump the crease with your dart',
  post:'Stand in the left ring', guard:'Fold to catch her wing', wait:'The windbreak is set',
  missed:'Stay on a dart mark', late:'Land and try the ribbon again', locked:'Fold now to catch the dart', dart:'Watch for the falling darts',
  carry:'Take the dart to the right ring', fire:'Strike to send your crane', return:'Your crane is opening the knot',
  ready:'Watch the moving crease', jump:'Jump the crease', unfold:'Fold in the air to glide', crest:'Ride the crease',
  glide:'Glide to the center seal', dive:'Strike to dive onto the seal', falling:'Catch the center seal',
  boost:'Fold to launch again', charge:'Fold to spring up', catch:'Fold now to catch the ribbon', ride:'Reach for the ribbon', tied:'Ribbon tied'
};
export function pleatStep(p) {
  const q=p.pleat, a=p.atk;
  if (!p.boss || p.won || !q) return null;
  if (p.mode==='ride') return p.latched?'tied':p.modeAge<.18?'ride':p.modeAge<=1.04?'catch':'late';
  if (p.mode!=='run') return null;
  if (q.stage==='sweep') return p.form===1?'low':'first';
  if (q.stage==='charge') return here(p)?'charge':'returnPost';
  if (q.stage==='wing') return !here(p)?'post':q.guard?'wait':'guard';
  if (q.stage==='darts') return a?.fired && !a.crossed?'locked':q.misses>0&&!a?.fired?'missed':'dart';
  if (q.stage==='carry') {
    if (a && a.t>=a.lead && !a.crossed && a.front-p.s<4.5 && p.ground) return 'hop';
    return here(p)?'fire':'carry';
  }
  if (q.stage==='return') return 'return';
  if (q.stage==='crest') {
    if (p.glide) return 'crest';
    if (!p.ground && p.jumping) return 'unfold';
    if (!a || a.t<a.lead || a.front-p.s>4.2) return 'ready';
    return 'jump';
  }
  if (q.stage==='glide') {
    if (p.ground) return 'boost';
    if (p.dive) return 'falling';
    if (!p.glide) return 'unfold';
    if (q.drafts<2) return q.drafts?'right':'left';
    return distance(p,p.target)<1.6?'dive':'glide';
  }
  return null;
}

// Attach after the existing foe hooks. Outside the court, buttons and saves
// still run through the game as usual. Only completed ribbons persist.
export function installPleat(Trail) {
  const P=Trail.prototype;
  const old={};
  for(const key of ['flip','spin','objective','reset','save','load','rideStep']) old[key]=P[key];
  Object.assign(P, {
    plan, gust,
    reset() { this.pleat=null;old.reset.call(this); },
    save() { return {...old.save.call(this), ribbons:this.won?0:clamp(this.lit||0,0,2)}; },
    load(o) {
      const ok=old.load.call(this,o);
      if (!ok || !this.unlocked || !this.owned) return ok;
      const data=typeof o==='string'?JSON.parse(o):o;
      if (Number.isInteger(data?.ribbons) && data.ribbons>0 && data.ribbons<=2) {
        this.lit=data.ribbons;
        if (this.boss) {this.plan();for (const f of this.foes) if(f.min) this.home(f);}
      }
      return ok;
    },
    objective() {
      const id=pleatStep(this);
      if(id==='returnPost') return 'Return to the '+this.target.label+' ring';
      return text[id] || old.objective.call(this);
    },
    flip() {
      const q=this.pleat;
      if(!this.boss || !q || this.won) return old.flip.call(this);
      if(this.mode==='ride') {
        // Buffer an early catch, never one held from before take-off.
        if(!this.latched && this.modeAge>=.075 && this.modeAge<.24) q.buffer=true;
        return old.flip.call(this);
      }
      if(this.mode!=='run' || this.stun>0 || this.cool>0 || this.coil || this.pinned || this.riding) return;
      if(q.stage==='charge') {
        if (here(this)) {q.launchedAt=this.t;this.cast();this.ride();}
        return;
      }
      if(q.stage==='crest' || q.stage==='glide') {
        if (!this.ground) {
          if(!this.glide && !this.dive && this.openGlide()) pulse(this,this);
          return;
        }
        if(q.stage==='glide') {highDraft(this);return;}
      }
      this.cast();
      if(q.stage==='wing' && here(this)) q.guard=true;
      this.guardT=(q.stage==='darts' ? .92 : .63)+grace(this);
      this.jumpQ=0;
      this.event('guard');
    },
    rideStep() {
      if(this.pleat?.buffer && !this.latched && this.modeAge>=.24) {
        this.pleat.buffer=false;
        old.flip.call(this);
      }
      old.rideStep.call(this);
      if(this.mode==='run' && !this.latched && this.wind?.charge && this.pleat) {
        set(this.pleat,'charge');
        this.pleat.buffer=false;
      }
    },
    spin() {
      const q=this.pleat;
      if(!this.boss || !q || this.won || this.mode!=='run') return old.spin.call(this);
      if(this.stun>0 || this.spinC>0) return;
      if(q.stage==='glide' && this.glide) {
        if(q.drafts===drafts.length && this.startDive()) this.vx=this.vs=0;
        return;
      }
      if(q.stage==='carry' && here(this)) {
        if(this.sendCrane(q.target)) {
          this.atk=null;
          q.shotAt=this.t;
          q.captured=false;
          this.spinT=.28;
          this.spinC=.58;
          this.guardT=0;
          this.event('spin');
          set(q,'return');
        }
        return;
      }
      old.spin.call(this);
    }
  });
}

// Deterministic rehearsal. Reads only the current cue, locations and inputs.
// Use p.step(STEP,{x,s,look:0,hold:true}) with the returned pair.
export function pleatBot(p) {
  const key=pleatStep(p), q=p.pleat;
  if (!key || !q) return [0,0];
  const to = goal => {
    const x=goal.x-p.x,s=goal.s-p.s,n=max(.65,hypot(x,s));
    return [x/n,s/n];
  };
  switch(key) {
    case 'first': if(p.form!==1) p.shape(1);break;
    case 'left': case 'right': return to(drafts[q.drafts]);
    case 'hop': p.jump(); return to(p.target);
    case 'post': case 'carry': case 'returnPost': case 'glide': return to(p.target);
    case 'guard': case 'charge': case 'boost': p.flip();break;
    case 'locked': if(q.warning>.24 && p.guardT<=0) p.flip();break;
    case 'fire': case 'dive': p.spin();break;
    case 'jump': if(p.ground) p.jump();break;
    case 'unfold': if(p.y>court.y+.55) p.flip();break;
    case 'catch': if(p.modeAge>.51) p.flip();break;
  }
  return [0,0];
}
export function pleatDuel(p,dt=STEP,limit=100) {
  const start=p.t, timeline=[];
  let name;
  for(let i=0;i<limit/dt&&!p.won;i++) {
    const cue=pleatStep(p);
    if(cue!==name) {timeline.push([+(p.t-start).toFixed(2),cue]);name=cue;}
    const [x,s]=pleatBot(p);
    p.step(dt,{x,s,look:0,hold:true});
  }
  return {won:p.won,hits:p.hits,deaths:p.deaths,time:+(p.t-start).toFixed(2),timeline};
}
