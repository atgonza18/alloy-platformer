#pragma once
#include "clay.h"
#include "motion.h"

struct Sculpture {
  Pose p;
  Axes R;
  V eyeOrigin;
  Mesh body;
  Clay clay;
  Sculpture(float voxel):clay(voxel,{-1.91f,-.34f,-1.44f},{1.91f,2.63f,1.83f}){}
  V H(float x,float y,float z)const{return p.chest+R*V(x,y,z);}
  void frame(Pose pose){
    p=pose;
    R=p.basis();
    eyeOrigin=H(0,0,.365f);
    clay.clear();
    trunk();
    for(int i=0;i<2;++i)leg(i);
    for(int i=0;i<2;++i)arm(i);
    socket();
    if(p.flick>.001f){
      V root=p.arm[1].fist+V(-.009f,.191f,.176f);
      V tip=root+V(-.076f*p.mercury,.189f*p.flick+.364f*p.mercury,.019f*p.flick);
      V drop=tip+V(.124f*p.spark,-.156f*p.spark,.015f*p.spark);
      float tension=1-p.mercury;
      float r=.092f*p.flick;
      // An index-knuckle bead lifts, leaves a brief filament and merges
      // back into the same surface. Its satellite has a slight phase lag.
      clay.join(root,root+V(0,.172f*p.flick*tension,0),.064f,.024f,.047f);
      if(r>.009f)clay.oval(tip,V(r,r*(1+.264f*tension),r),.029f);
      if(p.spark>.037f)
        clay.ball(drop,.035f*p.spark,.027f);
    }
    // The liquid channel is cut into the continuous shoulder surface.
    // The bright core and the rolled lips therefore follow the same fold.
    auto seam=[&](V q,float &f){
      float x=fabsf(q.x),z=q.z;
      float y=-.065f+.312f*s(.025f,.802f,x)+.112f*s(.48f,.06f,x)*s(-.42f,.32f,z);
      y+=.084f*s(-.44f,-.068f,z)-.074f*s(.057f,.427f,z);
      y-=.28f*s(.847f,1.22f,x);
      y+=s(.40f,.79f,x)*(R.local(p.arm[q.x>0].shoulder-p.chest).y+.012f);
      f=s(.506f,.236f,z)*s(1.16f,.911f,x);
      f*=max(s(.02f,-.24f,z),s(.325f,.563f,x));
      return q.y-y;
    };
    clay.apply(p.chest-V(1.33f,.711f,1),p.chest+V(1.33f,.794f,.842f),[&](V a,float d){
      if(fabsf(d)>.14f)return d;
      float f;float ridge=seam(R.local(a-p.chest),f);
      if(!f||fabsf(ridge)>.235f)return d;
      return d+f*(.029f*bell(ridge/.074f)-.0096f*bell((fabsf(ridge)-.101f)/.067f));
    });
    if(p.alt<.17f)clay.ground(-p.alt,.032f);
    clay.extract(body);
    for(Vertex& v:body.verts) {
      V q=R.local(v.p-p.chest);
      float z=q.z;
      v.vein=seam(q,v.width);
      // Darken the cavity immediately under the folded brow.
      float r=sqrtf(q.x*q.x+q.y*q.y);
      float inward=s(.417f,.266f,r)*s(.21f,.40f,z)*s(.593f,.44f,z);
      v.occ*=1-.69f*inward;
    }
  }
  void trunk(){
    clay.oval(p.hip,V(.328f,.196f,.254f),.096f);
    clay.join(p.hip,H(0,-.235f,-.024f),.202f,.348f,.117f);
    clay.oval(H(0,-.137f,.026f),{.519f,.371f,.423f},.124f,R);
    clay.oval(H(0,.048f,-.035f),{.652f,.487f,.503f},.158f,R);
    clay.oval(H(0,.116f,-.138f),{.869f,.312f,.387f},.191f,R);
    clay.oval(H(0,.249f,.282f),{.512f,.207f,.242f},.097f,R);
    for(float sign:{-1.f,1.f}){
      clay.oval(H(sign*.46f,.147f,.164f),{.298f,.202f,.26f},.112f,R);
    }
    // The top of his head folds into the ridge of each shoulder.
    for(int i=0;i<2;++i){
      const Limb& a=p.arm[i]; float j=i?1.f:-1.f;
      clay.join(H(j*.486f,.065f,-.106f),a.shoulder,.313f,.352f,.168f);
      clay.oval(a.shoulder+R*V(.01f*j,.047f,-.016f),{.361f,.356f,.346f},.085f,R);
    }
  }
  void leg(int i){
    auto& a=p.arm[i]; float j=i?1.f:-1.f;
    Axes m=yaw(.173f*j)*tilt(a.toe);
    V heel=a.foot+m*V(0,.032f,-.086f);
    V hip=p.hip+V(.153f*j,0,.018f);
    clay.join(hip,a.knee,.139f,.165f,.102f);
    clay.join(a.knee,heel,.179f,.157f,.084f);
    clay.oval(a.foot+m*V(0,-.008f,.019f),{.231f,.174f,.292f},.073f,m);
    clay.oval(a.foot+m*V(0,-.077f,.106f),{.25f,.141f,.248f},.065f,m);
  }
  void arm(int i){
    auto& a=p.arm[i]; float j=i?1.f:-1.f;
    V bicep=mix(a.shoulder,a.elbow,.42f)+V(j*.022f,.037f,-.043f);
    clay.join(a.shoulder,bicep,.327f,.254f,.124f);
    clay.join(bicep,a.elbow,.248f,.207f,.104f);
    V v=a.fist-a.elbow;
    // The taper at the elbow and the swelling before the wrist create
    // a continuous S curve rather than an articulated mechanical forearm.
    V m=a.elbow+v*.435f+V(j*.104f,.035f,-.042f);
    V wrist=a.fist-v*.148f+V(j*.035f,.023f,0);
    clay.join(a.elbow,m,.213f,.357f,.083f);
    clay.join(m,wrist,.357f,.258f,.12f);
    Axes N=yaw(a.turn)*roll(j*a.wrist)*tilt(.01f+a.wrist*.081f);
    V palm=a.fist+N*V(0,.049f,-.026f);
    clay.oval(palm,{.346f,.244f,.233f},.102f,N);
    // Four individual curled knuckles. Index and middle fingers carry
    // the weight when planted. The outside pair spread during flight.
    float open=1-a.curl;
    for(int digit=0;digit<4;digit++){
      float x=digit-1.5f;
      float outside=fabsf(x)-.5f;
      float size=.131f-.024f*outside;
      float dx=x*(.203f+.016f*open);
      float dy=-.035f+.028f*outside-.013f*x;
      float dz=.222f-.088f*outside+.012f*x;
      V start=a.fist+N*V(dx*.778f,.04f,dz*.512f);
      V knuckle=a.fist+N*V(dx,dy,dz+.026f*open);
      V tip=a.fist+N*V(dx*.991f+open*x*.037f,-.193f+.012f*outside-.071f*open,.149f-.042f*outside+.139f*open);
      clay.join(start,knuckle,size*.93f,size,.032f);
      clay.join(knuckle,tip,size,size*.96f,.012f);
    }
    V thumb=a.fist+N*V(-j*.262f,.007f,.011f);
    V tip=a.fist+N*V(-j*(.196f+.125f*open),-.014f+.096f*open,.162f+.056f*open);
    clay.join(thumb,tip,.123f,.092f,.026f);
  }
  void socket(){
    // Spherical socket, lifted lower meniscus and a swept, asymmetric
    // upper edge, modelled as folds of the same living metal as the torso.
    clay.ball(H(0,.018f,.491f),.341f,.062f,true);
    clay.bead([&](float t,float &r){
      float a=(t-.5f)*3.98f;
      r=.046f+.046f*s(.183f,.92f,fabsf(sinf(a)));
      return H(.381f*sinf(a),-.342f*cosf(a)-.005f,.393f-.074f*sq(sinf(a)));
    },27,.067f);
    float drop=.062f*p.focus+.058f*p.lid;
    clay.bead([&](float t,float &r){
      float x=1.48f*(t-.5f);
      float y=.329f-.176f*s(.005f,.462f,fabsf(x))+.106f*s(.454f,.72f,fabsf(x));
      y-=drop*s(.523f,.017f,fabsf(x));
      y+=x*(.052f+.068f*p.focus);
      float z=.5f-.299f*s(.069f,.748f,fabsf(x));
      r=.099f+.028f*s(.174f,.478f,fabsf(x));
      return H(x,y,z);
    },36,.108f);
  }
};
