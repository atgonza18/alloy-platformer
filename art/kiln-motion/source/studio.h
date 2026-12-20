#pragma once
#include "eye.h"
#include "lighting.h"
struct View {
  Axes R;
  V target;
  float cx,cy,scale,dist;
  V aim;
  Axes bone;
  V world(V p)const{return R.local(p-target);}
  V project(V p)const{
    V t=world(p);
    float pr=scale*dist/(dist-t.z);
    return {cx+pr*t.x,cy-pr*t.y,t.z};
  }
  V unproject(float x,float y,float z)const{
    float a=(dist-z)/(scale*dist);
    return target+R*V((x-cx)*a,(cy-y)*a,z);
  }
  float groundY(float z=0)const{
    return cy+scale*(target.y+z*R.z.y)*dist/((dist-z)*R.y.y);
  }
};
inline View lens(const Pose& p,Take take,float frame,int side,float w,float h){
  float t=frame/length[take];
  bool leap=take==JUMP;
  bool run=take==RUN;
  float angle=side?PI-.44f:-.553f;
  float top=side?.272f:.114f;
  float f=side?.206f:.346f;
  float center=side?.792f:.304f;
  float level=side?.461f:.469f;
  float dist=side?9.4f:8.1f;
  if(run){
    float turn=.5f-.5f*cosf(TAU*t);
    angle=side?PI-.28f+.497f*turn:-.477f-.553f*turn;
    top=side?.274f:.116f+.079f*turn;
    f=side?.183f:.28f;
    center=side?.788f:.312f;
    level=side?.447f:.485f;
  }
  if(leap){
    float study=ease(frame,106,137,283,323);
    angle=side?PI-.334f+.61f*study:-.487f-.483f*study;
    top=side?.292f:.126f;
    f=side?.19f:.233f-.022f*s(0.f,1.8f,p.alt);
    center=side?.773f:.301f;
    level=side?.516f:.530f;
    dist=side?9.2f:8.8f;
  }
  float height=leap?1.322f+.797f*s(-.41f,2.19f,p.alt):.941f;
  Axes R=yaw(angle)*tilt(-top);
  V eye=p.basis()*yaw(p.lookX)*tilt(-p.lookY)*Z;
  return {R,{0,height,.06f},w*center,h*level,h*f,dist,R.local(eye).norm(),p.basis()};
}
struct Hit {
  float z;
  V n;
  float occ,vein,width;
  Surface mat;
};
struct Point {
  V loc,n;
  float occ,vein,width;
};
struct RGB {uint8_t r,g,b;};
inline uint8_t channel(float x){return uint8_t(clamp(x+.5f,0,255));}
inline RGB rgb(V a){return {channel(a.x),channel(a.y),channel(a.z)};}
inline V lin(RGB c){return {float(c.r),float(c.g),float(c.b)};}
inline float grain(unsigned x,unsigned y){
  unsigned a=x*40503+y*134775813;
  a=((a>>15)^a)*2246822519u;
  return float((a^(a>>16))&1023)*(1.f/1023)-.5f;
}
struct Stage {
  int W,H,K,nx,ny,clipL=0,clipR=0;
  static constexpr int Slice=36;
  Env env;
  std::vector<RGB> film;
  std::vector<Hit> scan;
  std::vector<Point> points;
  struct Cell {int a,b,c; Surface mat;};
  std::vector<std::vector<Cell>> cells;
  std::vector<V> bloom,tmp;
  int bw,bh;
  float shotMargin=1.e6f,shotGap=1.e6f,rearStart=1.e6f;
  float minX=0,maxX=0,minY=0,maxY=0;
  Stage(int w,int h,int aa):W(w),H(h),K(aa),nx(w*aa),ny(h*aa) {
    film.resize(w*h); scan.resize(nx*Slice);
    cells.resize((ny+Slice-1)/Slice);
    points.reserve(85000);
    bw=(w+5)/6;bh=(h+5)/6;
    bloom.resize(bw*bh);tmp.resize(bw*bh);
  }
  void add(const View& cam,const Mesh& m,Surface mat,const Pose& p) {
    int start=int(points.size());
    for(const Vertex& v:m.verts) {
      V pos=cam.project(v.p+Y*p.alt);
      if(mat==STEEL){
        minX=min(minX,pos.x);maxX=max(maxX,pos.x);
        minY=min(minY,pos.y);maxY=max(maxY,pos.y);
      }
      pos.x*=K;pos.y*=K;
      points.push_back({pos,cam.R.local(v.n),v.occ,v.vein,v.width});
      clipL=min(clipL,int(pos.x)-1);clipR=max(clipR,int(pos.x)+2);
    }
    for(Tri q:m.tris) {
      int a=q.a+start,b=q.b+start,c=q.c+start;
      V A=points[a].loc,B=points[b].loc,C=points[c].loc;
      int y0=int(min(A.y,min(B.y,C.y)))/Slice;
      int y1=int(max(A.y,max(B.y,C.y)))/Slice;
      for(int i=max(y0,0);i<=min(y1,int(cells.size())-1);++i)
        cells[i].push_back({a,b,c,mat});
    }
  }
  void paint(const Cell& q,int y0){
    const Point &a=points[q.a],&b=points[q.b],&c=points[q.c];
    V A=a.loc, B=b.loc,C=c.loc;
    int l=max(0,int(ceilf(min(A.x,min(B.x,C.x))-.5f)));
    int r=min(nx-1,int(floorf(max(A.x,max(B.x,C.x))-.5f)));
    if(l>r)return;
    int top=max(y0,int(ceilf(min(A.y,min(B.y,C.y))-.5f)));
    int end=min(y0+Slice-1,int(floorf(max(A.y,max(B.y,C.y))-.5f)));
    if(top>end)return;
    B=B-A;C=C-A;
    float area=(B.x*C.y-B.y*C.x);
    if(fabsf(area)<1.e-7f)return;
    float inv=1/area;
    for(int y=top;y<=end;y++){
      float dy=y+.5f-A.y;
      auto row=&scan[(y-y0)*nx];
      for(int x=l;x<=r;x++){
        float dx=x+.5f-A.x;
        float u=(dx*C.y-dy*C.x)*inv,v=(B.x*dy-B.y*dx)*inv,w=1-u-v;
        if(u<-.00003f||v<-.00003f||w<-.00003f)continue;
        float z=A.z+B.z*u+C.z*v;
        Hit& h=row[x];
        if(z<=h.z)continue;
        h={z,a.n*w+b.n*u+c.n*v,a.occ*w+b.occ*u+c.occ*v,
            a.vein*w+b.vein*u+c.vein*v,a.width*w+b.width*u+c.width*v,q.mat};
      }
    }
  }
  V light(const Hit& h,const Pose& p,const View& view,float x,float y)const {
    V n=h.n.norm();
    V world=view.unproject(x,y,h.z);
    V dir=V(view.cx-x,y-view.cy,view.scale*view.dist).norm();

    V a=(n+V(-dir.x,-dir.y,0)*.58f).norm();
    V base=env.steel(a);
    V local=view.bone.local(world-p.chest-Y*p.alt);
    float occ=h.occ;
    if(h.mat==AMBER){
      float t=s(.192f,-.036f,local.y+.061f*p.focus);
      return env.amber(n,view.aim,.475f+.525f*t,local);
    }
    if(h.mat==COPPER||h.mat==SOCKET||h.mat==PIPING){
      V metal=env.copper(base);
      metal+=V(30,9,0)*s(.135f,-.17f,local.y);
      if(h.mat==SOCKET)metal=base*V(.271f,.179f,.201f);
      if(h.mat==PIPING)metal*=.6f;
      return metal*(occ*(.56f+.44f*s(.198f,-.142f,local.y)));
    }
    if(h.mat==LID)base*=.793f;
    if(h.mat==STEEL){
      // Fold a warm fluid channel through the shoulders. The back of the
      // vein forms one uninterrupted crescent for the chase-camera read.
      float width=h.width;
      if(width>.006f){
        float d=fabsf(h.vein);
        float g=d/(.012f*width+.0021f);
        float edge=bell((d-.021f*width)/.014f);
        base*=1-.473f*edge*width;
        float heat=p.heat*(.936f+.088f*cosf(22.f*local.x+5*local.z));
        base+=V(92,25,3)*(bell(d/.072f)*width*heat);
        base+=V(254,90,6)*((.96f*bell(.73f*g)+.19f*bell(g*.37f))*heat*width);
        base+=V(153,156,83)*bell(g*1.69f)*heat*width;
      }
    }
    float dist=clamp(world.y*3.25f);
    base*=.112f+.888f*s(0,.66f,dist);
    base=base*V(1.012f,.956f,.922f);
    base+=V(21,9,4)*(1-dist)*s(-.14f,.26f,n.z);
    base+=V(20,11,8)*s(.121f,.8f,-local.x)*s(.327f,.034f,fabsf(n.y+.08f))*s(.08f,.47f,n.z);
    base*=.925f+.045f*local.x+.057f*clamp(local.y,-1,1);
    base+=V(67,25,5)*pulse(world.y,.067f,.045f)*s(.32f,-.61f,n.y);
    base=base*(.23f+.77f*occ);
    // Very fine directionally stretched variations in the temper.
    float u=local.x*29.f+local.z*54.f+local.y*21.f;
    float w=local.x*67.f+local.y*157.f-local.z*103.f;
    float brush=(.013f*sinf(w+.54f*sinf(u))+.009f*sinf(w*1.64f+u))*s(46,156,base.z);
    base*=1+brush;
    base+=V(77,28,9)*pulse(local.x,.048f,.24f)*pulse(local.y,-.27f,.11f)*s(.242f,.485f,local.z);
    return base;
  }
  void background(){
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){
      float u=(x+.5f)/W,v=(y+.5f)/H;
      float r=sq((u-.42f)*1.51f)+sq((v-.52f)*1.52f);
      V c=V(88,108,152)-V(26,29,37)*r;
      c+=V(21,20,17)*s(.543f,.852f,v);
      c=c-V(16,20,29)*s(.827f,1.055f,v);
      c+=V(21,9,8)*s(.33f,.017f,u)*s(.615f,.943f,v);
      c+=V(4,12,20)*s(.55f,.99f,u)*s(.915f,.44f,v);
      film[y*W+x]=rgb(c+V(grain(x,y)*1.63f));
    }
  }
  // A height-dependent penumbra on the virtual studio floor. Every
  // contact has a separate small, dark umbra and a wide soft sky shadow.
  void oval(const View& view,V anchor,float rx,float rz,float strength,V target,float add=0) {
    anchor.y=0;
    V loc=view.project(anchor);
    V d=view.project(anchor+X*rx)-loc, e=view.project(anchor+Z*rz)-loc;
    float det=d.x*e.y-d.y*e.x;
    if(fabsf(det)<.0001f)return;
    float width=2.52f*sqrtf(d.x*d.x+e.x*e.x),height=2.52f*sqrtf(d.y*d.y+e.y*e.y);
    for(int y=max(0,int(loc.y-height));y<min(H,int(loc.y+height)+1);y++){
      RGB* row=&film[y*W];
      for(int x=max(0,int(loc.x-width));x<min(W,int(loc.x+width)+1);x++){
        float a=(x+.5f-loc.x), b=(y+.5f-loc.y);
        float q=sq((e.y*a-e.x*b)/det)+sq((d.x*b-d.y*a)/det);
        if(q<5.86f) {
          float m=expf(-q)*strength;
          V color=lin(row[x]);
          row[x]=rgb(add?color+target*m:mix(color,target,m));
        }
      }
    }
  }
  void track(const View& v,const Pose& p,Take take){
    if(take==IDLE)return;
    float span=1.823f,cy=v.project({0,0,0}).y;
    float fade=v.scale*.27f;
    float left=max(0.f,v.cx-v.scale*span),right=min(float(W),v.cx+v.scale*span);
    for(int y=max(0,int(cy-fade*2.38f));y<min(H,int(cy+fade*2.89f));y++){
      for(int x=int(left);x<int(right);x++){
        V dir=v.R*V((x+.5f-v.cx)/v.scale,(v.cy-y-.5f)/v.scale,-v.dist);
        V C=v.target+v.R.z*v.dist;
        if(dir.y>-.1f)continue;
        V t=C-dir*(C.y/dir.y);
        float dist=t.x*t.x+t.z*t.z;
        float mask=s(3.31f,1.68f,dist);
        if(mask<.002f)continue;
        V col;
        if(take==RUN){
          float z=frac((t.z+p.track)/stride*2+.25f)-.5f;
          float q=fabsf(t.x);
          float dashed=s(.026f,.009f,fabsf(z))*.68f+.32f*s(.610f,.33f,fabsf(z));
          col+=V(31,42,44)*(dashed*pulse(q,.794f,.019f));
          col+=V(24,34,40)*s(.024f,.002f,fabsf(z))*s(.159f,.106f,fabsf(q-.81f));
          col+=V(11,16,27)*pulse(q,.696f,.009f);
        }else{
          float r=sqrtf(dist);
          float d=p.impactTime;
          float w=d>0?s(.461f,.056f,d):0;
          float r0=.81f+2.456f*d;
          col+=V(160,69,18)*(w*(pulse(r,r0,.021f)+.27f*pulse(r,r0-.11f,.065f)));
          float l=p.launchTime;
          if(l>0&&l<.35f)col+=V(63,43,28)*(s(.35f,.024f,l)*pulse(r,.74f+3.04f*l,.028f));
        }
        film[y*W+x]=rgb(lin(film[y*W+x])+col*mask);
      }
    }
  }
  void shadow(const View& v,const Pose& p,Take take){
    track(v,p,take);
    V dark(12,18,40);
    float a=p.alt;
    V offset=v.R.x*(.25f+.31f*a);
    oval(v,offset,1.115f+.196f*a,.702f+.24f*a,.534f/(1+.4f*a),dark);
    oval(v,offset*.52f,.842f+.19f*a,.502f+.2f*a,.412f/(1+1.23f*a),dark);
    for(int i=0;i<2;i++){
      const Limb& l=p.arm[i];
      for(int hand:{0,1}) {
        V c=hand?l.fist:l.foot;
        c.z+=hand?.063f:.05f;
        float h=max(0.f,c.y+a-(hand?.244f:.133f));
        float r=hand?.33f:.241f;
        oval(v,c+offset*(h*.46f),r*1.67f+h*.51f,.412f+h*.586f,.71f/(1+2.16f*h),dark);
        if(h<.58f){
          oval(v,c,r*1.36f+h*.36f,.382f+h*.47f,.982f*expf(-5.61f*h),V(7,9,20));
          oval(v,c+v.R.z*.058f,r*1.16f+h*.36f,.299f+h*.47f,.93f*expf(-8.f*h),V(5,7,17));
          oval(v,c+v.R.z*.171f,r*.86f,.23f,.57f*expf(-12*h),V(65,23,4),1);
          if(h<.145f) {
            for(int j:{-1,1}){
              V center=c+v.R.x*(j*r*.43f)+v.R.z*(.314f);
              oval(v,center,.093f,.252f,.51f*expf(-20*h),V(79,28,8),1);
            }
          }
        }
      }
    }
  }
  void camera(const View& v,const Sculpture& hero,const Detail& detail){
    for(auto& cell:cells)cell.clear();
    points.clear();clipL=nx;clipR=0;
    minX=W;maxX=0;minY=H;maxY=0;
    add(v,hero.body,STEEL,hero.p);
    shotMargin=min(shotMargin,min(min(minX,W-maxX),min(minY,H-maxY)));
    if(v.cx>W*.5f)rearStart=minX;
    else shotGap=min(shotGap,rearStart-maxX);
    add(v,detail.shell,SOCKET,hero.p);
    add(v,detail.bronze,COPPER,hero.p);
    add(v,detail.glass,AMBER,hero.p);
    add(v,detail.visor,LID,hero.p);
    add(v,detail.lip,PIPING,hero.p);
    add(v,detail.beads,BEAD,hero.p);
    int first=max(0,clipL/K),last=min(W,(clipR+K-1)/K);
    float inv=1.f/K;
    for(int i=0;i<int(cells.size());i++){
      if(cells[i].empty())continue;
      int y0=i*Slice;
      for(int j=0;j<Slice;j++){
        Hit* row=&scan[j*nx];
        for(int x=first*K;x<last*K;x++)row[x].z=-100;
      }
      for(auto& c:cells[i])paint(c,y0);
      for(int y=y0/K;y<min(H,(y0+Slice)/K);y++)for(int x=first;x<last;x++){
        V color;
        int count=0;
        const Hit* row=&scan[(y*K-y0)*nx+x*K];
        if(K==2){
          const Hit &a=row[0],&b=row[1],&c=row[nx],&d=row[nx+1];
          if(a.z<-99&&b.z<-99&&c.z<-99&&d.z<-99)continue;
          // Resolve the four coverage samples before lighting when a pixel
          // is smooth. Keep full sample shading on seams and silhouettes.
          if(a.z>-99&&b.z>-99&&c.z>-99&&d.z>-99&&
             a.mat==STEEL&&b.mat==STEEL&&c.mat==STEEL&&d.mat==STEEL&&
             (a.n-d.n).len2()+(b.n-c.n).len2()<.007f&&
             fabsf(a.z-d.z)+fabsf(b.z-c.z)<.042f&&
             (!a.width||fabsf(a.vein)>.034f)){
            Hit sample{(a.z+b.z+c.z+d.z)*.25f,(a.n+b.n+c.n+d.n)*.25f,
              (a.occ+b.occ+c.occ+d.occ)*.25f,(a.vein+b.vein+c.vein+d.vein)*.25f,
              (a.width+b.width+c.width+d.width)*.25f,STEEL};
            color=light(sample,hero.p,v,x+.5f,y+.5f)*4;
            count=4;
          }
        }
        if(count==0)for(int dy=0;dy<K;dy++){
          for(int dx=0;dx<K;dx++){
            const Hit& h=row[dx+dy*nx];
            if(h.z<-99)continue;
            color+=light(h,hero.p,v,x+(dx+.5f)*inv,y+(dy+.5f)*inv);
            count++;
          }
        }
        if(count) {
          RGB& old=film[y*W+x];
          color=(color+lin(old)*(K*K-count))*(inv*inv);
          V bright=vmax(color-V(188),V(0));
          bloom[(y/6)*bw+x/6]+=vmin(bright,V(298))*(1/36.f);
          old=rgb(color+V(grain(x+111,y+19)*1.61f));
        }
      }
    }
  }
  void glow(){
    for(int pass=0;pass<2;pass++){
      int r=pass==0?1:max(2,H/251);
      for(int y=0;y<bh;y++)for(int x=0;x<bw;x++){
        V col;
        for(int j=max(0,x-r);j<=min(x+r,bw-1);j++)col+=bloom[y*bw+j];
        tmp[y*bw+x]=col/(2*r+1);
      }
      for(int y=0;y<bh;y++)for(int x=0;x<bw;x++){
        V col;
        for(int j=max(0,y-r);j<=min(y+r,bh-1);j++)col+=tmp[j*bw+x];
        bloom[y*bw+x]=col/(2*r+1);
      }
      for(int y=0;y<H-6;y++)for(int x=0;x<W-6;x++){
        float u=max(0.f,(x-2.5f)/6),v=max(0.f,(y-2.5f)/6);
        int a=int(u),b=int(v);
        auto t=&bloom[b*bw+a];
        V light=mix(mix(t[0],t[1],u-a),mix(t[bw],t[bw+1],u-a),v-b);
        RGB& pixel=film[y*W+x];
        pixel=rgb(lin(pixel)+light*(pass==0?.248f:.266f));
      }
    }
  }
  void draw(const Sculpture& k,const Detail& detail,Take take,float frame){
    std::fill(bloom.begin(),bloom.end(),V());
    background();
    View front=lens(k.p,take,frame,0,W,H),rear=lens(k.p,take,frame,1,W,H);
    shadow(rear,k.p,take);shadow(front,k.p,take);
    camera(rear,k,detail);camera(front,k,detail);
    glow();
  }
};
