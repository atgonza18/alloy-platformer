// Narrow-band signed distance sculpt. The surface net is rebuilt at each sample
// so the shoulder, wrist, hip and knuckles can flow into one another.
#pragma once
#include "vectors.h"

struct Vertex { V p,n; float occ,vein,width; };
struct Tri { int a,b,c; };
struct Mesh {
  std::vector<Vertex> verts;
  std::vector<Tri> tris;
  void reset(){verts.clear(); tris.clear();}
  void quad(int a,int b,int c,int d){
    tris.push_back({a,b,c});
    tris.push_back({a,c,d});
  }
};
struct Clay {
  V origin;
  float h,inv;
  int nx,ny,nz,plane;
  std::vector<float> d;
  std::vector<int> ids;

  Clay(float cell,V lo,V hi):origin(lo),h(cell),inv(1/cell) {
    V l=(hi-lo)*inv;
    nx=int(l.x)+2; ny=int(l.y)+2; nz=int(l.z)+2;
    plane=nx*ny;
    d.resize(plane*nz);
    ids.resize(plane*2);
    clear();
  }
  void clear(){std::fill(d.begin(),d.end(),.42f);}
  int at(int x,int y,int z) const {return x+y*nx+z*plane;}
  V loc(int x,int y,int z)const{return origin+V(x,y,z)*h;}
  float sample(V p)const {
    V t=(p-origin)*inv;
    int x=int(t.x), y=int(t.y), z=int(t.z);
    if(x<0||x>=nx-1||y<0||y>=ny-1||z<0||z>=nz-1) return .42f;
    const float* f=&d[at(x,y,z)];
    float a=t.x-x,b=t.y-y,c=t.z-z;
    float xy0=mix(mix(f[0],f[1],a),mix(f[nx],f[nx+1],a),b);
    f+=plane;
    return mix(xy0,mix(mix(f[0],f[1],a),mix(f[nx],f[nx+1],a),b),c);
  }
  V gradient(V p) const {
    V x(h*.96f,0,0),y(0,h*.96f,0),z(0,0,h*.96f);
    return V(sample(p+x)-sample(p-x),sample(p+y)-sample(p-y),sample(p+z)-sample(p-z));
  }
  template<typename F> void apply(V lo,V hi,F op){
    V a=vmax((lo-origin)*inv,V(0)), b=vmin((hi-origin)*inv+V(1),V(nx-1,ny-1,nz-1));
    for(int k=int(a.z);k<=int(b.z);++k)
      for(int j=int(a.y);j<=int(b.y);++j){
        int n=at(int(a.x),j,k);
        for(int i=int(a.x);i<=int(b.x);++i,++n) d[n]=op(loc(i,j,k),d[n]);
      }
  }
  void ball(V c,float r,float k,bool cut=false) {
    V rad(r+.076f+k);
    apply(c-rad,c+rad,[&](V p,float old){
      float v=(p-c).len()-r;
      return cut?softMax(old,-v,k):softMin(old,v,k);
    });
  }
  // A scaled smooth oval with a distance approximation close to its surface.
  void oval(V c,V radius,float k,Axes m={}) {
    V rad=vabs(m.x)*radius.x+vabs(m.y)*radius.y+vabs(m.z)*radius.z+V(.065f+k);
    V v(1/radius.x,1/radius.y,1/radius.z);
    apply(c-rad,c+rad,[&](V p,float old){
      V b=m.local(p-c)*v;
      float len=b.len();
      float v0=(len-1)*len/sqrtf(max(.00001f,(b*v).len2()));
      if(len<.31f)v0=-.095f;
      return softMin(old,v0,k);
    });
  }
  void join(V a,V b,float ra,float rb,float k){
    V pad(.067f+k);
    V u=b-a;
    float l=u.len(), slope=clamp((ra-rb)/max(.0001f,l),-.996f,.996f);
    float bias=slope/sqrtf(1-slope*slope);
    u=u/max(l,.00001f);
    apply(vmin(a-V(ra),b-V(rb))-pad,vmax(a+V(ra),b+V(rb))+pad,[&](V p,float old){
      V q=p-a; float z=dot(q,u), h2=max(0.f,q.len2()-z*z);
      float t=clamp(z-bias*sqrtf(h2),0,l);
      float dist=sqrtf(h2+sq(z-t))-(ra-t*slope);
      return softMin(old,dist,k);
    });
  }
  void ground(float y,float k){
    apply(origin,V(10,y+k+.08f,10),[&](V p,float old){return softMax(old,y-p.y,k);});
  }
  // Artist-drawn cubic tube. Blend the curve as a single volume, so sampling
  // it more finely does not thicken the bead or leave knots in the surface.
  template<typename F> void bead(F path,int steps,float k) {
    struct Segment {V a,u;float r,l2,dr;};
    std::vector<Segment> seg;
    steps=min(steps,64);
    V a,lo(10),hi(-10); float r=0;
    for(int i=0;i<=steps;i++){
      float rad=0; V b=path(float(i)/steps,rad);
      if(i>0) seg.push_back({a,b-a,r,1/max(1.e-7f,(b-a).len2()),rad-r});
      lo=vmin(lo,b-V(rad));hi=vmax(hi,b+V(rad)); a=b;r=rad;
    }
    V pad(k+.044f);
    // Splitting the volume into small blocks keeps most distance checks
    // confined to the few nearby spans of the cubic.
    V mn=vmax((lo-pad-origin)*inv,V(0));
    V mx=vmin((hi+pad-origin)*inv+V(1),V(nx-1,ny-1,nz-1));
    for(int z=int(mn.z);z<=int(mx.z);z+=5)
      for(int y=int(mn.y);y<=int(mx.y);y+=5)
       for(int x=int(mn.x);x<=int(mx.x);x+=5){
         V center=loc(x+2,y+2,z+2);
         float best=1;
         float tmp[64];
         int chosen[64];int count=0;
         for(int i=0;i<steps;i++){
           const auto &g=seg[i];
           V q=center-g.a;
           float t=clamp(dot(q,g.u)*g.l2);
           tmp[i]=(q-g.u*t).len()-(g.r+g.dr*t);
           best=min(best,tmp[i]);
         }
         if(best>k+.055f+3.5f*h)continue;
         for(int i=0;i<steps;i++)if(tmp[i]<best+7.6f*h)chosen[count++]=i;
         for(int w=z;w<=min(z+4,int(mx.z));w++)
          for(int j=y;j<=min(y+4,int(mx.y));j++)
           for(int i=x;i<=min(x+4,int(mx.x));i++){
             float &old=d[at(i,j,w)];
             if(old<best-k-3.65f*h)continue;
             V p=loc(i,j,w);float v=.6f;
             for(int l=0;l<count;l++) {
               const auto &g=seg[chosen[l]];
               V q=p-g.a;
               float t=clamp(dot(q,g.u)*g.l2);
               float f=(q-g.u*t).len()-(g.r+g.dr*t);
               v=min(v,f);
             }
             old=softMin(old,v,k);
           }
       }
  }
  float occlusion(V p,V n) const {
    float a=max(0.f,.056f-sample(p+n*.056f))*5.2f;
    a+=max(0.f,.14f-sample(p+n*.14f))*1.84f;
    a+=max(0.f,.29f-sample(p+n*.29f))*.96f;
    return clamp(1-a,.25f,1.f);
  }
  // Surface nets with a projection onto the zero set. Vertex normals come
  // from the continuous density field, independent of quad triangulation.
  void extract(Mesh& mesh) {
    mesh.reset();
    int off[8]={0,1,nx,nx+1,plane,plane+1,plane+nx,plane+nx+1};
    int edge[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
    V corners[8];
    for(int i=0;i<8;i++)corners[i]=V(i&1,(i>>1)&1,(i>>2)&1);
    for(int z=0;z<nz-1;++z) {
      int base=(z&1)*plane,prev=plane-base;
      for(int y=0;y<ny-1;++y)for(int x=0;x<nx-1;++x) {
        int id=x+y*nx;
        const float* f=&d[z*plane+id];
        if(f[0]>max(.048f,h*2.18f) || f[0]<-max(.05f,h*2.18f)) continue;
        int mask=0;
        for(int i=0;i<8;++i)mask|=(f[off[i]]<0)<<i;
        if(mask==0||mask==255)continue;
        V m;
        int count=0;
        for(auto& e:edge){
          int a=e[0],b=e[1];
          if(((mask>>a)^(mask>>b))&1){
            float t=f[off[a]]/(f[off[a]]-f[off[b]]);
            m+=mix(corners[a],corners[b],t);
            count++;
          }
        }
        V p=loc(x,y,z)+m*(h/count);
        V n=gradient(p).norm();
        p=p-n*sample(p);
        int j=ids[id+base]=int(mesh.verts.size());
        mesh.verts.push_back({p,n,occlusion(p,n),0,0});
        int e=mask&1?~mask:mask;
        if(y&&z&&(e&2)) mesh.quad(j,ids[id+base-nx],ids[id+prev-nx],ids[id+prev]);
        if(x&&z&&(e&4)) mesh.quad(j,ids[id+prev],ids[id+prev-1],ids[id+base-1]);
        if(x&&y&&(e&16))mesh.quad(j,ids[id+base-1],ids[id+base-1-nx],ids[id+base-nx]);
      }
    }
  }
};
