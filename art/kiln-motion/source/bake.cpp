// Bake Kiln's sculpture, lighting and acting curves into a compact browser
// asset. No implicit field or offline renderer is needed at play time.
#include "kiln.h"
#include "lighting.h"
#include <array>

constexpr float cell=.045f;
Pose neutral(){
  Pose p;
  p.chest=V(0,1.32f,.08f);p.hip=V(0,.561f,-.192f);
  for(int i=0;i<2;i++){
    float j=i?1:-1;
    auto& a=p.arm[i];
    a.shoulder=p.chest+V(j*.743f,-.012f,-.101f);
    a.elbow=V(j*1.095f,.866f,-.091f);
    a.fist=V(j*1.181f,.389f,.536f);
    a.knee=V(j*.529f,.418f,.111f);
    a.foot=V(j*.566f,.13f,-.066f);
  }
  return p;
}
void u8(int i){putchar(std::clamp(i,0,255));}
void norm(float f){u8(int(roundf(f*255)));}
void i16(int n){putchar(n&255);putchar((n>>8)&255);}
void q(float f){i16(int(roundf(f*8192)));}
void xyz(V p){q(p.x);q(p.y);q(p.z);}
void writePose(const Pose &p){
  xyz(p.chest);q(p.pitch);q(p.bank);q(p.twist);xyz(p.hip);
  q(p.lid);q(p.focus);q(p.lookX);q(p.lookY);q(p.heat);
  q(p.mercury);q(p.flick);q(p.spark);
  for(const auto &a:p.arm){
    xyz(a.shoulder);xyz(a.elbow);xyz(a.fist);xyz(a.knee);xyz(a.foot);
    q(a.wrist);q(a.turn);q(a.curl);q(a.toe);
  }
}
using Weights=std::array<float,14>;
Weights weights(V p){
  int i=p.x>0;
  float x=fabsf(p.x),y=p.y,z=p.z;
  Weights w={};
  // The axilla and inner thigh are open space in this rest pose.
  if(x>.849f || (x>.658f && (y>.714f || z>.332f))){
    float a=s(.675f,1.016f,x)*s(1.41f,1.019f,y);
    float b=s(1.015f,.718f,y-.37f*(z+.076f));
    float c=s(.278f,.556f,z-.39f*(y-.383f));
    a=mix(a,1.f,s(.95f,.654f,y));
    w[0]=1-a;
    w[2+i]=a*(1-b);
    w[4+i]=a*b*(1-c);
    w[6+i]=a*b*c;
  }else{
    float h=s(1.032f,.574f,y);
    float t=s(.083f,.304f,x)*s(.761f,.525f,y);
    float l=s(.131f,.319f,x)*s(.562f,.286f,y);
    float f=s(.351f,.206f,y);
    w[0]=(1-h)*(1-t);
    w[1]=h*(1-t);
    w[8+i]=t*(1-l);
    w[10+i]=t*l*(1-f);
    w[12+i]=t*l*f;
  }
  return w;
}
void pack(const Weights& w){
  std::array<int,14> order{};
  for(int k=0;k<14;k++)order[k]=k;
  std::sort(order.begin(),order.end(),[&](int a,int b){return w[a]>w[b];});
  float sum=0;for(int k=0;k<4;k++){u8(order[k]);sum+=w[order[k]];}
  int used=0;
  for(int k=0;k<3;k++){
    int amount=min(255-used,int(roundf(w[order[k]]/sum*255)));
    u8(amount);used+=amount;
  }
}
int main(){
  Sculpture hero(cell);Pose bind=neutral();hero.frame(bind);
  const Mesh& m=hero.body;
  if(m.verts.size()>=65535||m.tris.size()>=65535)return 2;
  i16(m.verts.size());i16(m.tris.size());
  fprintf(stderr,"%zu vertices, %zu triangles\n",m.verts.size(),m.tris.size());
  std::vector<Weights> skin;
  for(const Vertex& v:m.verts)skin.push_back(weights(v.p));
  // Diffuse the painted weights over the actual surface. This stops the
  // inside of the fist pulling the foot along when the two are close.
  std::vector<int> degree(skin.size());
  for(const Tri& t:m.tris){degree[t.a]+=2;degree[t.b]+=2;degree[t.c]+=2;}
  std::vector<Weights> tmp(skin.size());
  for(int pass=0;pass<5;pass++){
    std::fill(tmp.begin(),tmp.end(),Weights{});
    for(const Tri& t:m.tris){
      for(int k=0;k<14;k++){
        tmp[t.a][k]+=skin[t.b][k]+skin[t.c][k];
        tmp[t.b][k]+=skin[t.a][k]+skin[t.c][k];
        tmp[t.c][k]+=skin[t.a][k]+skin[t.b][k];
      }
    }
    for(size_t i=0;i<tmp.size();i++)
      for(int k=0;k<14;k++)skin[i][k]=mix(skin[i][k],tmp[i][k]/max(1,degree[i]),.662f);
  }
  int vertex=0;
  for(auto& v:m.verts){
    xyz(v.p);norm(.5f+.5f*v.n.x);norm(.5f+.5f*v.n.y);norm(.5f+.5f*v.n.z);
    norm(v.occ);norm(v.width);q(v.vein);pack(skin[vertex++]);
  }
  for(auto t:m.tris){
    if(max(t.a,max(t.b,t.c))>=int(m.verts.size()))return 3;
    auto& a=m.verts[t.a];auto& b=m.verts[t.b];auto& c=m.verts[t.c];
    if(dot(cross(b.p-a.p,c.p-a.p),a.n+b.n+c.n)<0)std::swap(t.b,t.c);
    i16(t.a);i16(t.b);i16(t.c);
  }
  writePose(bind);
  for(int f=0;f<360;f+=2)writePose(samplePose(IDLE,f));
  for(int f=0;f<280;f++)writePose(samplePose(RUN,f));
  for(int f=0;f<108;f++)writePose(samplePose(JUMP,f));
  for(int y=0;y<128;y++)for(int x=0;x<128;x++){
    float a=x*2.f/127-1,b=y*2.f/127-1;
    V rgb=metal(V(a,b,sqrtf(max(0.f,1-a*a-b*b))).norm());
    u8(int(rgb.x+.5f));u8(int(rgb.y+.5f));u8(int(rgb.z+.5f));
  }
}
