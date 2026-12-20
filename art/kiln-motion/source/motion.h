#pragma once
#include "vectors.h"
enum Take {IDLE, RUN, JUMP};
constexpr int FPS=60, length[]={360,280,324};
constexpr float speed=7, stride=7.f*28/FPS, g=26, v0=9.6f, airTime=2*v0/g;
struct Limb {
  V shoulder, elbow, fist, knee, foot;
  float wrist=0, curl=1, toe=0, turn=0;
};
struct Pose {
  V chest,hip;
  float pitch=0,bank=0,twist=0;
  float lid=0,focus=0,lookX=0,lookY=0;
  float heat=1,alt=0,track=0;
  float impactTime=-10,launchTime=-10;
  float mercury=0,flick=0,spark=0;
  Limb arm[2];
  Axes basis()const {return yaw(twist)*roll(bank)*tilt(pitch);}
};
inline float blink(float t,float a){return ease(t,a,a+.071f,a+.099f,a+.222f);}
inline Pose idle(float t){
  Pose p;
  float u=t*TAU/6;
  float b=sinf(2*u+.18f)+.16f*sinf(4*u-.3f);
  float shift=sinf(u-.44f);
  float hear=ease(t,.87f,1.35f,2.53f,3.13f);
  float inspect=ease(t,3.25f,3.91f,4.49f,5.32f);
  float listen=ease(t,1.07f,1.63f,2.30f,2.87f);
  float pause=pulse(t,2.69f,.18f);
  float nod=pulse(t,4.82f,.14f);
  p.mercury=ease(t,3.684f,4.132f,4.171f,4.767f);
  p.flick=ease(t,3.601f,3.855f,4.582f,4.924f);
  p.spark=ease(t,3.822f,4.291f,4.372f,4.814f);
  float release=pulse(t,3.806f,.096f);
  float settle=pulse(t,4.734f,.084f);
  float floatUp=pulse(t,4.239f,.26f);
  p.chest={-.044f+.051f*shift+.06f*hear,1.283f+.036f*b+.112f*hear-.036f*inspect-.047f*pause-.029f*nod,.084f+.036f*shift-.055f*hear+.072f*inspect};
  p.hip={.033f+.031f*shift,.56f+.016f*b+.045f*hear,-.19f-.032f*hear};
  p.bank=.083f-.10f*listen+.085f*inspect+.019f*sinf(u-.55f);
  p.pitch=-.022f-.031f*b-.136f*listen+.113f*inspect+.06f*nod-.13f*floatUp;
  p.twist=-.081f-.208f*hear+.298f*inspect+.039f*sinf(u+.23f);
  p.lookX=-.479f-.121f*ease(t,.78f,.91f,1.88f,2.04f)+.073f*ease(t,2,2.12f,2.64f,2.76f)
           +.421f*ease(t,3.09f,3.25f,4.65f,4.932f)+.036f*sinf(u);
  p.lookY=.088f+.104f*ease(t,.79f,.99f,2.48f,2.81f)-.191f*ease(t,3.19f,3.38f,4.73f,4.88f)+.37f*p.mercury;
  p.lid=blink(t,.375f)+blink(t,2.666f)+blink(t,4.871f);
  p.focus=.05f-.58f*hear+.55f*inspect+.25f*pause+.07f*b-.94f*p.mercury;
  p.heat=.93f+.143f*sinf(2*u-.54f)+.41f*pulse(t,1.35f,.27f)+.25f*nod+.411f*release+.29f*settle;
  Axes A=p.basis();
  for(int i=0;i<2;i++){
    float side=i?1:-1;
    auto& a=p.arm[i];
    a.shoulder=p.chest+A*V(side*.743f,-.012f,-.101f);
    if(!i){
      a.elbow={-1.073f+.033f*shift-.041f*b,.762f+.055f*b+.092f*hear,.061f+.067f*inspect};
      a.fist={-.952f,.243f,.693f};
      a.wrist=-.05f;
      a.curl=.956f+.034f*sinf(u+.8f);
      a.turn=-.371f;
      a.foot={-.529f,.13f,-.39f};
      a.knee={-.531f,.412f+.033f*b+.044f*hear,-.073f+.027f*shift};
    }else{
      a.elbow={1.035f+.048f*shift+.062f*inspect,.823f+.05f*b+.041f*hear+.105f*inspect,-.05f-.078f*hear+.182f*inspect};
      a.fist={.839f+.052f*shift-.044f*inspect,.856f+.063f*sinf(2*u-.42f)+.14f*hear+.108f*inspect-.054f*nod+.111f*release-.051f*settle,
              .66f-.075f*hear+.21f*inspect+.04f*sinf(u-.52f)};
      a.wrist=-1.025f-.41f*inspect-.092f*b-.178f*release;
      a.curl=.94f-.592f*inspect+.052f*cosf(2*u)-.14f*p.flick;
      a.turn=-.56f+.186f*inspect;
      a.foot={.598f,.13f,.097f};
      a.knee={.514f,.411f+.026f*b+.031f*hear,.158f+.067f*inspect};
    }
  }
  return p;
}
// An authored airborne recovery follows a planted interval. The contact
// segment cancels the track velocity exactly. Cubic end tangents hold the
// correct speed across toe-off and touchdown.
inline float hermite(float a,float b,float v,float w,float u){
  return a+(b-a)*(3-2*u)*u*u+u*(1-u)*(v*(1-u)-w*u);
}
inline Pose running(float cycles){
  Pose p;
  float phase=TAU*cycles, arc=phase/10;
  float th=phase-.79f;
  float bounce=-cosf(th*2), lead=sinf(th);
  float hipSwing=cosf(th+1.26f);
  p.chest={-.083f*cosf(th+.24f),1.346f+.086f*bounce-.015f*cosf(4*th+.53f),.274f+.038f*sinf(2*th)};
  p.hip={-.044f*cosf(th-.10f),.623f+.097f*bounce,-.144f-.023f*sinf(2*th-.4f)};
  p.bank=.115f*cosf(th-.31f)-.038f*sinf(arc);
  p.twist=.19f*lead-.047f*sinf(arc);
  p.pitch=.095f+.079f*cosf(th*2-.89f);
  p.lid=blink(cycles,3.37f)+blink(cycles,8.17f);
  p.focus=.83f+.12f*cosf(2*th);
  p.lookX=-.19f*lead-.064f*cosf(arc)-.09f;
  p.lookY=.076f+.035f*cosf(th*2-.53f);
  p.heat=1.14f+.152f*cosf(2*th-.7f);
  p.track=stride*cycles;
  p.impactTime=frac(2*cycles)*.5f*28/FPS;
  Axes A=p.basis();
  for(int i=0;i<2;++i){
    Limb& a=p.arm[i];
    float side=i?1:-1;
    float t=frac(cycles+.5f*i);
    float contact=.249f;
    float z=0,lift=0,toe=0;
    if(t<=contact){
      z=stride*(.5f*contact-t);
    }else{
      float u=(t-contact)/(1-contact);
      float rise=sinf(PI*u);
      z=hermite(-.5f*contact*stride,.5f*contact*stride,-stride*(1-contact),-stride*(1-contact),u);
      lift=.382f*rise*rise*(1+.56f*cosf(PI*u))+.082f*sq(sinf(2*PI*u));
      toe=.98f*sinf(TAU*u)*rise+.47f*sq(rise);
    }
    a.foot={side*(.369f+.063f*lift),.13f+lift,z};
    a.toe=toe;
    a.knee={side*(.361f+.041f*hipSwing*side+.097f*lift),
            (a.foot.y+p.hip.y)*.5f+.11f+.081f*sinf(TAU*t-1.79f),
            .139f+.59f*z+.63f*lift};
    float swing=-side*sinf(th+.34f), follow=-side*sinf(th-.032f);
    a.shoulder=p.chest+A*V(side*.73f,.022f+.067f*swing,-.112f+.04f*swing);
    // Low pendulum on the gather, fast leading knuckles, lagging elbows.
    a.elbow={side*(.992f-.013f*swing)+p.chest.x,.876f+.059f*bounce+.12f*sq(swing)-.117f*swing,-.142f+.41f*swing};
    float sweep=follow*sqrtf(sq(follow)+.025f);
    a.fist={side*(1.044f-.097f*follow-.024f*sq(follow))+p.chest.x,
            .524f+.067f*bounce+.292f*sq(follow)+.165f*follow,.256f+.855f*follow-.026f*sq(follow)};
    a.fist.x-=side*.095f*max(0.f,-sweep);
    a.wrist=-.398f-.626f*follow;
    a.turn=side*(-.198f-.485f*max(0.f,follow));
    a.curl=.91f+.074f*follow;
  }
  return p;
}

// Two passes in the jump take, first at game time then slowed to half.
// The crouch belongs to this acting study. The flight itself starts at y=0
// with the game's instantaneous vertical velocity.
inline Pose leaping(float time){
  Pose p=idle(0);
  const float t=time-.39f, land=t-airTime;
  const float u=clamp(t/airTime);
  p.alt=max(0.f,t*(v0-g*.5f*t));
  p.launchTime=t;
  p.impactTime=land;
  float ready=ease(t,-.36f,-.247f,-.215f,-.094f);
  float load=ease(t,-.274f,-.108f,-.095f,.023f);
  float push=pulse(t,.032f,.074f);
  float fly=ease(t,-.096f,.19f,.545f,airTime+.017f);
  float fold=ease(t,.059f,.325f,.384f,.694f);
  float fall=ease(t,.43f,.684f,.734f,.884f);
  float catchWeight=ease(land,-.024f,.102f,.119f,.401f);
  float echo=ease(land,.217f,.412f,.432f,.608f);
  float grounded=load+catchWeight;
  float air=ease(t,-.106f,.106f,.614f,airTime+.035f);
  float asym=sinf(u*PI);
  p.chest.x+=.042f*ready+.04f*air-.071f*fold+.063f*grounded-.022f*echo;
  p.chest.y+=.097f*ready-.39f*load+.204f*push-.095f*fold+.109f*fall-.419f*catchWeight+.076f*echo;
  p.chest.z+=.079f*grounded+.067f*air-.049f*echo;
  p.hip.y+=.055f*ready-.225f*load+.102f*push-.078f*fold+.075f*fall-.245f*catchWeight+.047f*echo;
  p.hip.z-=.07f*air;
  p.bank+=-.064f*grounded-.049f*air-.163f*fold+.052f*echo;
  p.twist+=.061f*grounded+.16f*air-.438f*fold+.079f*fall;
  p.pitch+=-.15f*ready+.105f*grounded-.195f*push+.174f*fold+.086f*fall-.041f*echo;
  p.lid=blink(time,.20f)*.77f+blink(land+.005f,0);
  p.lookY+=.257f*ease(t,-.365f,-.251f,.157f,.359f)-.288f*ease(land,-.39f,-.16f,.153f,.4f);
  p.lookX+=.212f*air+.076f*grounded;
  p.focus+=-.43f*ready+.89f*load-.47f*air+.34f*fold+.9f*catchWeight;
  p.heat+=.492f*load+.65f*push+.397f*fly+.91f*catchWeight+.265f*echo;
  Axes A=p.basis();
  for(int i=0;i<2;i++){
    float side=i?1:-1;
    auto& a=p.arm[i];
    a.shoulder=p.chest+A*V(side*(.743f+.033f*grounded),-.012f+.079f*fly,-.101f+side*.1f*fly);
    V center(side*1.10f,.633f,.074f);
    V brace(side*1.017f,.242f,.707f);
    float prepare=ease(t,-.239f,-.111f,-.068f,.09f);
    float braceIn=ease(land,-.229f,.001f,.185f,.52f);
    float braced=prepare+braceIn;
    a.elbow=mix(a.elbow,center,braced);
    a.fist=mix(a.fist,brace,braced);
    a.wrist=mix(a.wrist,-.03f,braced);
    a.turn=mix(a.turn,-side*.013f,braced);
    if(i){
      a.fist.y+=.178f*ready+.088f*echo;
      a.elbow.y+=.079f*ready+.052f*echo;
    }
    // The planted arm drives down, then leads the leap. The other arm
    // trails a few beats and opens wide against the bent knee.
    float lag=i?.086f:0;
    float lift=ease(t,-.081f,.098f,.54f,airTime-.016f);
    float reach=ease(t-lag,-.02f,.199f,.311f,.659f);
    float widen=ease(t,.34f,.561f,.591f,.749f);
    V wind(side*1.097f,.804f,-.196f);
    V trail(side*1.158f,.362f,-.45f);
    V up=i?V(1.065f,1.17f,-.243f):V(-.978f,1.661f,.253f);
    V punch=i?V(1.301f,1.08f,.479f):V(-1.006f,2.094f,.681f);
    V catchArm(side*1.091f,.877f,.104f);
    V catchFist(side*1.284f,.667f,.582f);
    V e=mix(mix(wind,up,reach),catchArm,widen);
    V f=mix(mix(trail,punch,reach),catchFist,widen);
    a.elbow=mix(a.elbow,e,lift);
    a.fist=mix(a.fist,f,lift);
    a.wrist=mix(a.wrist,-.069f+(i?-.312f:.923f)*reach-.192f*widen,lift);
    a.turn=mix(a.turn,-side*(.24f+.44f*reach),lift);
    a.curl-=.778f*ease(t-lag,.217f,.428f,.53f,.726f)-.033f*grounded+.069f*ready;
    V legUp=i?V(.535f,.292f,.479f):V(-.436f,.152f,-.697f);
    V kneeUp=i?V(.549f,.597f,.448f):V(-.487f,.364f,-.206f);
    float take=ease(t,-.008f,.138f,.537f,airTime);
    V foot=mix(V(.359f*side,.089f,-.303f),legUp,fold);
    V knee=mix(V(.41f*side,.348f,-.096f),kneeUp,fold);
    if(!i)foot.z-=.16f*asym;
    a.foot=mix(a.foot,foot,take);
    a.knee=mix(a.knee,knee,take);
    a.toe=take*((i?.68f:1.17f)*(1-fold)+(i?-.32f:1.25f)*fold);
    a.knee.x+=side*.094f*grounded;
    a.knee.y-=.135f*grounded;
    a.knee.z+=.116f*grounded;
  }
  return p;
}
inline Pose samplePose(Take take,float frame){
  if(take==RUN) return running(frame/28);
  if(take==JUMP)return leaping(frame<108?frame/FPS:(frame-108)/(FPS*2.f));
  return idle(frame/FPS);
}
