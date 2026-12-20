#pragma once
#include "kiln.h"
enum Surface { STEEL, SOCKET, COPPER, AMBER, LID, PIPING, BEAD };
template<class F> void patch(Mesh& mesh,int cols,int rows,F f){
  int start=int(mesh.verts.size());
  for(int j=0;j<=rows;j++)
    for(int i=0;i<=cols;i++){
      Vertex v={};
      f(v,float(i)/cols,float(j)/rows);
      mesh.verts.push_back(v);
      if(i&&j){
        int k=start+j*(cols+1)+i;
        mesh.quad(k,k-1,k-cols-2,k-cols-1);
      }
    }
}
struct Detail {
  Mesh shell,bronze,glass,visor,lip,beads;
  void frame(const Sculpture& hero){
    shell.reset();bronze.reset();glass.reset();visor.reset();lip.reset();beads.reset();
    V c=hero.eyeOrigin; Axes R=hero.R;
    auto torus=[&](Mesh& m,float a,float b,float y,float factor,float occ){
      patch(m,96,24,[&](Vertex& v,float u,float t){
        float theta=TAU*u,phi=TAU*t;
        V normal=R*V(cosf(theta),sinf(theta),0);
        v.p=c+normal*(a+b*cosf(phi))+R.z*(y+factor*b*sinf(phi));
        v.n=(normal*cosf(phi)+R.z*(sinf(phi)/factor)).norm();
        v.occ=occ*(.866f+.134f*sinf(phi));
      });
    };
    torus(shell,.284f,.057f,.012f,1.27f,1);
    torus(bronze,.268f,.048f,.054f,1.19f,1);
    torus(bronze,.224f,.007f,.101f,.85f,.91f);
    torus(bronze,.307f,.006f,.088f,.85f,.63f);
    auto sphere=[](Mesh& m,V center,float r,Axes A){
      patch(m,r>.1f?90:18,r>.1f?46:12,[&](Vertex& v,float u,float q){
        float a=u*TAU, b=PI*q;
        v.n=A*V(cosf(a)*sinf(b),sinf(a)*sinf(b),cosf(b));
        v.p=center+v.n*r;
        v.occ=1;
      });
    };
    sphere(glass,c,.245f,R);
    // Two curved metal lids pivot on the globe. They cover the iris in
    // three dimensions even when the character turns away from the lens.
    for(int side:{-1,1}){
      float f=hero.p.lid,h=hero.p.focus;
      float cut=side<0?mix(1.24f,.335f,f):mix(1.052f-h*.28f,-.355f,f);
      auto point=[&](float u,float t){
        float longitude=(u-.5f)*PI;
        float angle=mix(cut+.113f*sinf(longitude)*side,1.76f,t)*side;
        return R*V(sinf(longitude),cosf(longitude)*sinf(angle),cosf(longitude)*cosf(angle));
      };
      patch(visor,64,16,[&](Vertex& v,float u,float t){
        v.n=point(u,t);
        v.p=c+v.n*.255f;v.occ=.76f+.20f*s(.04f,.52f,t);
      });
      patch(lip,64,10,[&](Vertex& v,float u,float t){
        V n=point(u,0);
        V back=(point(u,.003f)-n).norm();
        v.n=n*cosf(t*TAU)+back*sinf(t*TAU);
        v.p=c+n*.251f+v.n*.0085f; v.occ=.72f;
      });
    }
    float dt=hero.p.impactTime;
    if(dt>0&&dt<.47f&&hero.p.launchTime>0){
      // Little detached beads rejoin the ground after the heavy landing.
      for(int i=0;i<12;i++){
        float a=i*2.4f, d=1.06f+dt*(1.71f+.67f*cosf(9.5f*i));
        float y=dt*(1.47f+1.09f*sinf(7.7f*i)-6.49f*dt);
        float r=(.025f+.011f*cosf(41.1f*i))*s(-.04f,.055f,y);
        if(r>.001f)sphere(beads,V(d*cosf(a),y+.005f,d*sinf(a)),r,{});
      }
    }
  }
};
