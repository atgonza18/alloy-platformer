#pragma once
#include "vectors.h"
#include "motion.h"
// Controlled studio environment. The reflections below are directional
// softboxes sampled on a sphere, with a warmer strip along the floor.
inline V metal(V n){
  V r=n*(2*n.z)-Z;
  float x=r.x,y=r.y,z=r.z;
  float u=n.x,v=n.y,h=n.z;
  float horizon=s(-.18f,.31f,y+.082f*x);
  V l=mix(V(31,36,54),V(59,64,96),horizon);
  l=mix(l,V(40,52,71),clamp(-y*.7f-.14f));
  l+=V(24,15,33)*pulse(y+.23f*x,.51f,.28f);
  l+=V(46,52,76)*pulse(y+.26f*x-.14f*z,.88f,.24f);
  l+=V(24,12,36)*pulse(x-.28f*z,.89f,.2f);
  l=l*(1-.43f*pulse(y+.17f*x,.087f,.17f)*s(-.91f,.7f,z));
  // Large white strip high on the key side, graduating to violet at
  // either end. Hard core and broad lobe give metal its two highlight scales.
  auto soft=[&](V dir,float w,float t,V color,float angle){
    dir=dir.norm();
    V side=cross(dir,Y).norm(),up=cross(side,dir);
    float a=dot(side,r),b=dot(up,r);
    float dx=(a+angle*b)/w,dy=(b-angle*a)/t;
    float rad=dx*dx+dy*dy;
    float facing=s(.34f,.75f,dot(r,dir));
    return color*(facing*(.34f*expf(-rad*.26f)+.49f*expf(-.98f*rad)+.36f*expf(-1.35f*(pow4(dx)+pow4(dy)))));
  };
  l+=soft({-.42f,.735f,.486f},.186f,.449f,{182,170,156},.27f);
  l+=soft({.816f,.473f,.263f},.125f,.51f,{66,76,129},-.18f);
  l+=soft({.737f,.44f,-.626f},.214f,.461f,{164,78,138},.43f);
  l+=soft({-.932f,.095f,-.216f},.138f,.679f,{212,114,56},-.16f);
  l+=soft({-.728f,.585f,-.39f},.34f,.15f,{169,106,86},.14f);
  l+=soft({.426f,-.777f,-.275f},.411f,.173f,{13,53,62},.17f);
  l+=soft({-.357f,-.659f,-.672f},.271f,.056f,{159,72,44},-.19f);
  l+=soft({-.018f,.535f,-.834f},.817f,.075f,{119,113,154},.22f);
  l+=V(9,13,16)*pulse(y+.36f*x,-.565f,.30f)*s(-.55f,.76f,z);
  l+=soft({-.27f,.637f,.671f},.056f,.294f,{70,69,75},.292f);
  l+=soft({-.378f,.878f,-.326f},.232f,.088f,{71,70,74},.153f);
  l+=V(20,9,32)*pulse(x-.24f*z,.069f,.64f)*s(.39f,.79f,y);
  // A little softness on silhouettes, sky and apricot kickers.
  float rim=pow4(clamp(1-h));
  V edge=mix(V(198,129,102),V(143,134,207),s(-.6f,.50f,u+v*.6f));
  edge=mix(edge,V(109,150,197),s(-.15f,-.83f,v));
  l+=edge*(rim*.86f);
  l+=soft({-.74f,.55f,.569f},.047f,.45f,{95,79,79},-.077f);
  l+=soft({.42f,.725f,-.735f},.134f,.385f,{82,57,59},.088f);
  return l;
}
struct Env {
  static constexpr int Size=448;
  std::vector<V> lut;
  Env(){
    lut.resize((Size+1)*(Size+1));
    for(int j=0;j<=Size;j++)for(int i=0;i<=Size;i++){
      float x=(i*2.f)/Size-1,y=(j*2.f)/Size-1;
      V n=V(x,y,sqrtf(max(0.f,1-x*x-y*y))).norm();
      lut[j*(Size+1)+i]=metal(n);
    }
  }
  V steel(V n)const{
    float x=clamp((n.x+1)*(.5f*Size),0,Size-.0001f),y=clamp((n.y+1)*(.5f*Size),0,Size-.0001f);
    int a=int(x),b=int(y);x-=a;y-=b;
    auto t=&lut[(Size+1)*b+a];
    return mix(mix(t[0],t[1],x),mix(t[Size+1],t[Size+2],x),y);
  }
  V copper(V v)const {
    return v*V(1.17f,.623f,.295f)+V(23,3,2)+V(41,29,22)*s(119,214,v.x);
  }
  V amber(V n,V L,float occ,V local)const {
    // A convex cornea with a recessed striated iris and two reflected
    // catch lights. The tracking pupil moves *under* the stationary cornea.
    float angle=1-dot(n,L);
    float x=n.x,y=n.y,h=n.z;
    V red(162,62,9), sun(245,136,7);
    V col=mix(red,sun,s(.23f,-.687f,y-.26f*x));
    col=mix(col,V(58,21,18),s(.095f,.728f,y));
    col*=.71f+.29f*s(.61f,-.37f,y);
    float bands=sinf(x*13+2.9f*y)+.42f*sinf(20.7f*x+5*y)+.22f*sinf(37*x+7*y);
    col=mix(col,V(75,25,7),.31f*pulse(y,.082f+.041f*bands,.124f));
    col+=V(65,46,11)*pulse(x-.31f*y,.04f,.39f)*pulse(y,-.617f,.221f);
    float r=sqrtf(max(0.f,angle*2.f));
    float a=atan2f(n.y-L.y,n.x-L.x);
    float fiber=sinf(a*38+r*6)*.4f+sinf(73*a-r*24)*.29f+sinf(143*a+34*r)*.22f+sinf(97*a)*.38f;
    V iris=mix(V(39,14,14),V(174,72,13),s(.245f,.352f,r));
    iris+=V(28,18,8)*fiber;
    iris=mix(iris,V(53,19,7),s(.343f,.433f,r));
    col=mix(col,iris,s(.463f,.433f,r));
    col=mix(col,V(10,6,16),s(.239f,.225f,r));
    col*=.69f+.31f*s(.18f,.61f,h);
    float sky=s(.015f,.18f,y+.069f*x-.041f*bands);
    col=mix(col,V(59,57,121)+V(94,42,23)*s(.57f,.06f,y),sky*(.14f+.35f*h));
    col+=V(74,55,23)*pulse(y+.097f*x,.286f,.117f)*(.32f+.24f*cosf(x*21));
    col+=V(63,38,5)*pulse(y,.101f+.041f*bands,.044f)*s(.211f,.754f,fabsf(x));
    col+=V(49,35,69)*pulse(y,.61f,.221f);
    col+=V(27,13,23)*s(.53f,.63f,x)*s(.1f,.47f,y);
    col+=V(59,33,8)*s(.61f,.749f,-y);
    col*=occ;
    col*=1-.65f*s(.176f,.219f,sqrtf(sq(local.x)+sq(local.y)));
    col+=V(67,34,9)*pulse(y+.021f*x,-.72f,.131f)*pulse(x,.164f,.427f);
    col+=V(304,244,239)*pulse(x+.19f*y,-.213f,.073f)*pulse(y,.329f,.079f);
    col+=V(178,126,92)*pulse(x,-.113f,.022f)*pulse(y,.481f,.026f);
    col+=V(163,164,198)*pulse(x,.552f,.049f)*pulse(y,.239f,.112f);
    col+=V(238,104,28)*pulse(y-.18f*x,-.743f,.041f)*pulse(x,.062f,.279f);
    return col;
  }
};
