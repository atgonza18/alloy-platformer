// Small scalar math types. Right handed, y up. Kiln faces +z.
#pragma once
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <algorithm>
#include <vector>
using std::min;
using std::max;

constexpr float PI=3.14159265359f, TAU=2*PI;
inline float clamp(float x,float a=0,float b=1){return min(b,max(a,x));}
inline float sq(float x){return x*x;}
inline float bell(float x){return expf(-x*x);}
inline float pulse(float x,float c,float w){return bell((x-c)/w);}
inline float frac(float x){return x-floorf(x);}
inline float s(float a,float b,float x){ x=clamp((x-a)/(b-a)); return x*x*(3-2*x); }
template<class T> inline T mix(T a,T b,float x){return a+(b-a)*x;}
template<class T> inline T catmull(T a,T b,T c,T d,float t){
  return b + ((c-a) + ((a*2.f-b*5.f+c*4.f-d) + ((b-c)*3.f+d-a)*t)*t)*(.5f*t);
}
struct V {
  float x=0,y=0,z=0;
  V()=default;
  constexpr explicit V(float x):x(x),y(x),z(x){}
  constexpr V(float a,float b,float c):x(a),y(b),z(c){}
  V operator-()const{return {-x,-y,-z};}
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator*(float b)const{return {x*b,y*b,z*b};}
  V operator/(float b)const{return *this*(1.f/b);}
  V& operator+=(V b){return *this=*this+b;}
  V& operator*=(float b){return *this=*this*b;}
  float len2()const{return x*x+y*y+z*z;}
  float len()const{return sqrtf(len2());}
  V norm()const{return *this/sqrtf(max(1.e-18f,len2()));}
};
inline V operator*(float f,V a){return a*f;}
inline V vabs(V a){return {fabsf(a.x),fabsf(a.y),fabsf(a.z)};}
inline V vmin(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
inline V vmax(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
constexpr V X(1,0,0), Y(0,1,0), Z(0,0,1);
struct Axes {
  V x=X,y=Y,z=Z;
  V operator*(V a)const{return a.x*x+a.y*y+a.z*z;}
  Axes operator*(Axes a)const{return {*this*a.x,*this*a.y,*this*a.z};}
  V local(V a)const{return {dot(a,x),dot(a,y),dot(a,z)};}
};
inline Axes yaw(float a){return {{cosf(a),0,-sinf(a)},Y,{sinf(a),0,cosf(a)}};}
inline Axes tilt(float a){return {X,{0,cosf(a),sinf(a)},{0,-sinf(a),cosf(a)}};}
inline Axes roll(float a){return {{cosf(a),sinf(a),0},{-sinf(a),cosf(a),0},Z};}
inline Axes along(V a,V hint=X){
  V y=a.norm(), z=cross(hint,y).norm();
  return {cross(y,z),y,z};
}
inline float softMin(float a,float b,float k){
  float h=max(k-fabsf(a-b),0.f);
  return min(a,b)-h*h*(.25f/k);
}
inline float softMax(float a,float b,float k){return -softMin(-a,-b,k);}
inline float ease(float t,float a,float b,float c,float d){return s(a,b,t)*s(d,c,t);}
inline float pow4(float x){return sq(x*x);}

