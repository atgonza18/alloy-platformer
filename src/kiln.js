import * as T from 'three';
import { K, CHANNELS } from './sculpt.js';
import { KILN_SCALE, REEL_STRIDE, strideLength } from './motion.mjs';

const TAU=2*Math.PI, flight=19.2/26;
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const ease=(dt,hz)=>-Math.expm1(-dt*hz);
const vec=()=>new T.Vector3();
const one=new T.Vector3(1,1,1);
const unit=new T.Quaternion();
const tmp=vec(),delta=vec(),scale=vec(),offset=vec();
const spin=new T.Quaternion(),euler=new T.Euler(),basis=new T.Matrix4();
const M=new T.Matrix4();

function read(curve,frame,out,loop=true){
  const n=curve.length/CHANNELS;
  frame=loop?(frame%n+n)%n:Math.max(0,Math.min(n-1,frame));
  const i=Math.floor(frame),a=i*CHANNELS,b=(loop?(i+1)%n:Math.min(i+1,n-1))*CHANNELS;
  for(let k=0;k<CHANNELS;k++)out[k]=mix(curve[a+k],curve[b+k],frame-i);
}
function blend(out,other,k){
  if(k<=0)return;
  for(let i=0;i<CHANNELS;i++)out[i]+=k*(other[i]-out[i]);
}
function rot(x=0,y=0,z=0,order='YXZ'){
  return spin.setFromEuler(euler.set(x,y,z,order));
}
function place(m,position,q=unit,x=1,y=x,z=x){
  return m.compose(position,q,scale.set(x,y,z));
}
function at(m,x,y,z,r,sy=r,sz=r){
  return place(m,tmp.set(x,y,z),unit,r,sy,sz);
}
function attach(m,bind,target,q){
  basis.makeRotationFromQuaternion(q);
  basis.setPosition(delta.copy(target).sub(tmp.copy(bind).applyQuaternion(q)));
  m.copy(basis);
}
function span(bindStart,bindEnd){
  const d=vec().subVectors(bindEnd,bindStart);
  return {start:bindStart, length:d.length(),axis:d.normalize()};
}
// Align and lengthen along a bind segment, preserving its radial thickness.
// The neighboring spans share weighted vertices across the liquid joints.
function stretch(m,b,a,end){
  delta.subVectors(end,a);
  const len=Math.max(.001,delta.length());
  delta.multiplyScalar(1/len);
  spin.setFromUnitVectors(b.axis,delta);
  m.makeRotationFromQuaternion(spin);
  const ratio=len/b.length-1;
  const axis=b.axis,te=m.elements;
  for(let k=0;k<3;k++){
    const c=ratio*axis.getComponent(k);
    te[4*k]+=c*delta.x;te[4*k+1]+=c*delta.y;te[4*k+2]+=c*delta.z;
  }
  m.setPosition(tmp.copy(b.start).applyMatrix4(m).negate().add(a));
}
function points(){
  return {head:vec(),hip:vec(),limbs:Array.from({length:2},()=>({
    shoulder:vec(),elbow:vec(),hand:vec(),knee:vec(),foot:vec(),socket:vec(),heel:vec()
  }))};
}
function unpack(p,row){
  p.head.fromArray(row,0);p.hip.fromArray(row,6);
  for(let i=0;i<2;i++){
    const a=p.limbs[i],j=17+i*19;
    a.shoulder.fromArray(row,j);
    a.elbow.fromArray(row,j+3);
    a.hand.fromArray(row,j+6);
    a.knee.fromArray(row,j+9);
    a.foot.fromArray(row,j+12);
    a.socket.copy(p.hip);a.socket.x+=(i?1:-1)*.153;a.socket.z+=.018;
    a.heel.copy(a.foot);a.heel.y+=.032;a.heel.z-=.086;
  }
  return p;
}
const holes=[[0,.02],[-.32,.24],[.32,.22],[-.3,-.26],[.31,-.24]];

// A pose row contains a chest transform, pelvis, eyelids and gaze, three
// droplet channels, then two sets of FK/IK anchors from the C++ study.
export class KilnMotion {
  constructor(rig){
    this.rig=rig;
    this.bind=unpack(points(),rig.poses.bind);
    this.now=points();
    this.spans=this.bind.limbs.map(a=>({
      upper:span(a.shoulder,a.elbow),fore:span(a.elbow,a.hand),
      thigh:span(a.socket,a.knee),calf:span(a.knee,a.heel)
    }));
    this.data=new Float32Array(CHANNELS);
    this.other=new Float32Array(CHANNELS);
    this.face=vec();this.eye=vec();this.chest=new T.Quaternion();
    this.eyeRotation=new T.Quaternion();this.localRoll=new T.Quaternion();
    this.forms=new Float32Array([1,0,0,0,0]);
    this.rest=0;this.showcase=0;this.airborne=false;this.elapsed=0;this.landed=1;this.impact=0;
    this.startup=true;
    this.droplets=Array.from({length:3},()=>({pos:vec(),v:vec()}));
  }
  splash(force){
    for(let i=0;i<3;i++){
      const d=this.droplets[i],a=i*TAU/3+.56;
      d.pos.set(Math.cos(a)*.25,.26,Math.sin(a)*.25);
      d.v.set(Math.cos(a)*3.42,3.6+.63*i,Math.sin(a)*3.42).multiplyScalar(Math.min(force,1.6));
    }
  }
  sample(dt,s){
    const poses=this.rig.poses,out=this.data,other=this.other;
    const air=s.grounded===undefined ? s.air>.35 : !s.grounded;
    const airborne=air&&!s.title&&s.form===0&&!s.pour&&!s.slam;
    const moving=smooth(s.run/.26),pace=clamp(s.run),act=s.attack||0;
    // Ease into the bead toss on the menu. Hold its apex while the
    // display sleeps, then let the same idle clip continue on Play.
    if(s.title){
      this.showcase+=dt;
      this.rest=.945+.825*ease(this.showcase,1.53);
    }else{
      this.showcase=0;
      this.rest=moving>.97||airborne?0:(this.rest+dt)%6;
    }
    read(poses.idle,(this.rest+2.455)*30,out);
    if(moving>0){
      read(poses.run,s.phase*(28/TAU),other);
      const stride=strideLength(pace)/(KILN_SCALE*REEL_STRIDE);
      for(let i=0;i<2;i++){
        const j=17+i*19;
        // Shorten the reach at a walk. The contact interval exactly
        // cancels forward travel at the full running cadence.
        other[j+11]+=.59*other[j+14]*(stride-1);
        other[j+14]*=stride;
        other[j+13]=mix(.13,other[j+13],.33+.67*pace);
        other[j+18]*=.44+.56*pace;
        other[j+8]=mix(.269,other[j+8],Math.min(1,stride));
        other[j+7]=mix(.638,other[j+7],.26+.74*pace);
      }
      other[1]=mix(1.333,other[1],.23+.77*pace);
      other[5]*=.44+.56*pace;
      blend(out,other,moving);
    }
    // The physics controller owns the launch. No anticipatory animation
    // can postpone a jump, a buffered press or a mid-air transformation.
    if(airborne){
      this.landed=1;
      if(!this.airborne)this.elapsed=0;
      this.elapsed+=dt;
      const clock=clamp((9.6-s.vy)/19.2)*flight;
      const age=Math.max(0,Math.min(this.elapsed+.022,s.airTime??this.elapsed));
      // Hold the gather on spring-assisted launches and follow early
      // releases toward the catch pose without replaying the takeoff.
      let k=Math.min(clock,age*1.96+.05);
      if(s.vy>9.6)k=Math.min(.184,age);
      if(!s.jumping&&s.vy<0)k=Math.max(.485,clock);
      read(poses.jump,60*(.39+k),other,false);
      blend(out,other,smooth((this.elapsed+.005)/.079));
      this.impact=Math.max(this.impact,clamp(-s.vy/9));
    }else{
      if(this.airborne){this.landed=0;this.impact=Math.max(this.impact,.28);}
      if(this.landed<.65&&s.form===0&&!s.slam){
        this.landed+=dt;
        const time=this.landed*(1+.364*moving);
        read(poses.jump,60*(.39+flight+time),other,false);
        blend(out,other,this.impact*(1-.48*moving)*(1-smooth((time-.086)/(.41-.267*moving))));
      }else{this.landed=1;this.impact=0;}
    }
    this.airborne=airborne;
    const pull=s.mag||0,hang=s.hang||0,thrown=clamp(s.throwK||0),joy=s.cheer||0;
    out[5]+=.18*act-.048*pull;
    out[3]+=.113*act-.125*joy;
    out[10]=mix(out[10],.88,clamp(act+pull*.48));
    for(let i=0;i<2;i++){
      const side=i?1:-1,j=17+i*19;
      out[j+3]=mix(out[j+3],side*1.11,act);
      out[j+4]=mix(out[j+4],1.05,act);
      out[j+6]=mix(out[j+6],side*1.51,act);
      out[j+7]=mix(out[j+7],1.05,act);
      out[j+8]=mix(out[j+8],.15,act);
      const reach=clamp(pull*.75+thrown);
      out[j+6]=mix(out[j+6],side*.81,reach);
      out[j+7]=mix(out[j+7],1.07+.22*thrown,reach);
      out[j+8]=mix(out[j+8],1.04+.19*thrown,reach);
      const raise=clamp(joy+.97*hang);
      out[j+3]=mix(out[j+3],side*.98,raise);
      out[j+4]=mix(out[j+4],1.51,raise);
      out[j+6]=mix(out[j+6],side*(1.12-.65*hang),raise);
      out[j+7]=mix(out[j+7],2.02+.064*Math.sin(s.t*6+i),raise);
      out[j+8]=mix(out[j+8],.23,raise);
      out[j+15]=mix(out[j+15],.09,clamp(act+raise));
    }
    // The offset title lens sees the side of his hand. Turn the palm
    // under the bead and clear the eye, then fade back to the reel pose.
    const present=this.present=smooth((1-out[53])*1.2)*(s.wave||0);
    out[39]+=present*.07;
    out[40]-=present*.2;
    out[42]+=present*.227;
    out[43]-=present*.146;
    out[44]+=present*.096;
    out[51]=mix(out[51],.173,present);
    out[52]=mix(out[52],.39,present);
    unpack(this.now,out);
  }
  body(s){
    const p=this.now,b=this.bind,v=this.data,J=this.rig.joints;
    // The reference stores pitch, bank, twist. Apply yaw, roll, pitch
    // in exactly the order used to construct its shoulder anchors.
    this.chest.copy(rot(v[3],v[5],v[4],'YZX'));
    attach(J[K.chest],b.head,p.head,this.chest);
    attach(J[K.hip],b.hip,p.hip,rot(0,-.43*v[5],-.23*v[4]));
    for(let i=0;i<2;i++){
      const a=p.limbs[i],d=this.spans[i],j=17+i*19,sn=i?1:-1;
      stretch(J[K.upper+i],d.upper,a.shoulder,a.elbow);
      stretch(J[K.fore+i],d.fore,a.elbow,a.hand);
      const pitch=.01+v[j+15]*.081-(i?1.315*this.present:0);
      attach(J[K.hand+i],b.limbs[i].hand,a.hand,rot(pitch,v[j+16],sn*v[j+15],'YZX'));
      stretch(J[K.thigh+i],d.thigh,a.socket,a.knee);
      stretch(J[K.calf+i],d.calf,a.knee,a.heel);
      attach(J[K.foot+i],b.limbs[i].foot,a.foot,rot(v[j+18]));
    }
  }

  reshape(dt,s,melting){
    const f=this.forms;
    const target=s.pour||melting ? 1 : s.slam ? 3 : s.form;
    const k=this.startup||f[target]>.994?1:ease(dt,melting?26:19);
    this.startup=false;
    for(let i=0;i<f.length;i++)f[i]=mix(f[i],+(i===target),k);
    const r=this.rig.ranges;
    let range=r.all;
    if(f[target]>.993){
      range=target===0?(s.wave>.014?r.greeting:r.solid):
        target===1?(s.pour?r.pour:r.pool):target===2?r.spring:target===3?r.ball:r.inflate;
    }
    this.rig.mesh.geometry.setDrawRange(...range);
  }
  formsAndEye(s){
    const J=this.rig.joints,v=this.data,f=this.forms,full=f[0];
    const alt=Math.max(.00001,1-full);
    const l=f[1]/alt,c=f[2]/alt,b=f[3]/alt,i=f[4]/alt;
    const hs=1-.55*s.charge+Math.max(-.26,Math.min(.414,s.vy*.022))*s.air;
    const bob=.038*Math.sin(s.t*2.59);
    const r=.78*(1+.018*Math.sin(s.t*4.3)+.045*(s.boost||0));
    const pouring=!!s.pour;
    const eyeY=pouring?.096:.174;
    const y=l*eyeY+c*(1.24*hs)+b*.46+i*(1.098+bob);
    const z=l*.152+c*.03;
    const rx=l*.433+c*.492+b*.46+i*(1.032*r);
    const ry=l*.176+c*.302+b*.46+i*(1.04*r);
    const rz=l*.331+c*.317+b*.46+i*(.949*r);
    const gain=alt*(pouring?.00001:1);
    this.face.set(0,Math.max(.092,y),z);
    this.localRoll.copy(rot(-.158*l,0,.07*i*Math.sin(s.t*2.6)));
    // Blend from the current orientation, independent of the total number
    // of revolutions. Multiplying accumulated roll by b rewinds every lap.
    if(b>0)this.localRoll.slerp(rot(s.roll),clamp(b));
    place(J[K.shell],this.face,this.localRoll,Math.max(.00001,rx*gain),Math.max(.00001,ry*gain),Math.max(.00001,rz*gain));
    this.eye.set(0,.17*i+.019*l,rz*(.892+.047*i)).applyQuaternion(this.localRoll).add(this.face);
    tmp.set(0,0,.365).applyQuaternion(this.chest).add(this.now.head);
    this.eye.lerp(tmp,full*full);
    const faceSize=full+.665*f[1]+.776*f[2]+.595*f[3]+1.035*f[4];
    this.eyeRotation.copy(this.localRoll).slerp(this.chest,full);
    place(J[K.eye],this.eye,this.eyeRotation,faceSize*(pouring?.55:1));
    place(J[K.brow],this.eye,this.eyeRotation,Math.max(.00001,faceSize*gain));
    const blink=clamp(v[9]),focus=v[10];
    J[K.top].copy(J[K.eye]).multiply(M.makeRotationX(-mix(1.052-.28*focus,-.36,blink)));
    J[K.bottom].copy(J[K.eye]).multiply(M.makeRotationX(mix(1.24,.335,blink)));
    const coil=Math.max(.00001,f[2]);
    at(J[K.spring],0,.002,0,coil,coil*(1.195*hs-.048),coil);
    const fluid=Math.max(.00001,f[1]),mv=s.run;
    const prog=clamp(s.pour?.prog||0),land=s.pour?.land||0;
    const spread=fluid*(pouring?(land?Math.min(.661,.203+1.25*land):.155):.652+.049*mv);
    at(J[K.pool],0,.042,-.114*mv,spread,.089*fluid,spread*(1+.336*mv));
    const level=Math.max(.023,s.pour?.top||.05),rad=pouring?.69*(1-prog)+.0001:.00001;
    at(J[K.reservoir],0,level+.026,0,rad,pouring?.075:.00001,rad);
    for(let k=0;k<5;k++){
      const lower=Math.min(level,land?.024:.05+.127*k);
      const thick=pouring?(.072+.018*Math.sin(9*s.t+k*2.17))*(1-.46*prog)*(level>.31?1:.49):.00001;
      at(J[K.threads+k],holes[k][0],lower,holes[k][1],thick,pouring?Math.max(.00001,level-lower):.00001,thick);
    }
    for(let k=0;k<2;k++){
      const d=k?1:-1;
      const hand=Math.max(.00001,(.68*f[1]+.604*f[2]+.428*f[4])*(pouring?.00001:1));
      const flap=Math.sin(s.t*3.94+d)*.054-(s.boost||0)*.091;
      tmp.set(d*(l*.455+c*.471+i*.557),.088*l+(1.24*hs-.097)*c+(.763+bob+flap)*i,
        .386*l+.251*c+.132*i);
      place(J[K.mitts+k],tmp,rot(.25*l,-d*(.44*c+.135*l),-d*.77*c),hand,hand*(1-.405*l),hand);
      const size=Math.max(.00001,f[4]);
      at(J[K.toes+k],.123*d,.288+bob,.024+.061*Math.sin(s.t*3.6+k*3),size);
    }
  }
  drops(dt,s){
    const J=this.rig.joints,v=this.data,p=this.now,f=this.forms;
    const strength=clamp(1-(s.run||0)*3-s.air-(s.attack||0)-(s.hang||0)-(s.mag||0))*f[0];
    const jug=clamp(s.juggle||0)*strength;
    const h=p.limbs[1].hand;
    for(let k=0;k<3;k++){
      const d=this.droplets[k];
      if(d.pos.y>0||d.v.y>0){
        d.v.y-=dt*22;d.pos.addScaledVector(d.v,dt);
        if(d.pos.y<0){d.pos.set(0,0,0);d.v.set(0,0,0);}
      }
      let radius=.00001;
      tmp.copy(h);
      if(s.pour){
        const progress=(1.6*s.t+.333*k)%1;
        tmp.set(holes[k+1][0],s.pour.top*(1-progress),holes[k+1][1]);
        radius=.094*(1-.49*s.pour.prog);
      }else if(d.pos.y>.006){
        tmp.copy(d.pos);radius=.067*smooth(d.pos.y/.144);
      }else if(jug>.012){
        const a=TAU*(s.t*1.15+k/3);
        tmp.set(.73*Math.sin(a),1.77+.37*Math.sin(2*a),.67);
        radius=.073*jug;
      }else if(f[1]>.5){
        const a=(1.632*s.t+k/3)%1;
        tmp.set((k===1?-.43:.32)+.053*Math.sin(22*a),.051+.22*Math.sin(Math.PI*a),-.38-.746*a);
        radius=.068*f[1]*Math.sin(Math.PI*a);
      }else if(k<2){
        tmp.x+=-.009-.076*v[14]+(k?.124*v[16]:0);
        tmp.y+=.191+.189*v[15]+.364*v[14]-(k?.156*v[16]:0);
        tmp.z+=.176+.019*v[15];
        const lift=this.present;
        tmp.x+=lift*(.10-(k?.085:0));
        tmp.y+=lift*(.063+(k?.42*v[16]:0));
        radius=(k?.041*v[16]:.093*v[15])*strength*(1+.64*lift);
      }
      place(J[K.drops+k],tmp,unit,Math.max(.00001,radius));
    }
  }
  update(dt,s,hero){
    this.reshape(dt,s,hero.meltT>0);
    this.sample(dt,s);
    this.body(s);
    this.formsAndEye(s);
    this.drops(dt,s);
    const f=this.forms,U=hero.uniforms,v=this.data;
    const full=f[0];
    const springiness=1+(hero.squashY-1)*(1-.86*full);
    const width=1/Math.sqrt(springiness);
    // Scale gear, contacts and hands together. Preserve the ball radius,
    // grate height and balloon dimensions used by the controller.
    hero.group.scale.setScalar(mix(1,KILN_SCALE,full)-.14*f[2]);
    hero.squash.set(width,springiness,width);
    U.uOpen.value.set(clamp(1-v[34]),clamp(1-v[53]));
    U.uAct.value.set(v[11]+.37*(1-full),v[12],v[10],v[9]);
    U.uShapes.value.set(full,f[1],f[2],f[4]);
    U.uFlash.value=hero.flash;U.uHeat.value=hero.heat;U.uTemper.value=v[13]+.43*hero.heat;
    U.uWhite.value=hero.white;U.uRipple.value=hero.wobble;
    U.uParty.value=hero.party;U.uShield.value=s.shield||0;U.uTime.value=s.t;
    hero.infl=f[4];
  }
}

