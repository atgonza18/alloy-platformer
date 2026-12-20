// Tiny CPU-only checks for the authored motion curves. No rendering.
#include "studio.h"

static void check(bool ok,const char *what) {
  if(!ok){fprintf(stderr,"Check failed: %s\n",what);exit(1);}
}
static float poseResidual(const Pose &a,const Pose &b){
  float r=max((a.chest-b.chest).len(),(a.hip-b.hip).len());
  r=max(r,fabsf(a.alt-b.alt));r=max(r,fabsf(a.lid-b.lid));
  r=max(r,(a.basis().z-b.basis().z).len());
  for(int i=0;i<2;i++){
    const Limb& l=a.arm[i];const Limb& m=b.arm[i];
    r=max(r,(l.fist-m.fist).len()); r=max(r,(l.knee-m.knee).len());
    r=max(r,(l.foot-m.foot).len()); r=max(r,(l.elbow-m.elbow).len());
    r=max(r,(l.shoulder-m.shoulder).len());
    r=max(r,fabsf(l.curl-m.curl));r=max(r,fabsf(l.wrist-m.wrist));
  }
  return r;
}
int main(){
  for(Take t:{IDLE,RUN,JUMP}){
    float drift=poseResidual(samplePose(t,0),samplePose(t,length[t]));
    printf("%s loop residual  %.6g\n",t==IDLE?"idle":t==RUN?"run":"jump",drift);
    check(drift<.0001f,"matching loop pose");
  }
  float footError=0;
  for(int i=0;i<=length[IDLE];i++){
    Pose a=samplePose(IDLE,i),zero=idle(0);
    check((a.arm[0].fist-zero.arm[0].fist).len()<1.e-6f,"braced fist");
    for(int j=0;j<2;j++)check((a.arm[j].foot-zero.arm[j].foot).len()<1.e-6f,"planted idle feet");
  }
  for(int step=0;step<20;step++){
    float start=step*.5f;int i=step%2;
    Pose p=running(start);
    V ref=p.arm[i].foot+Z*p.track;
    for(int n=0;n<=96;n++){
      Pose q=running(start+.249f*n/96.f);
      footError=max(footError,(q.arm[i].foot+Z*q.track-ref).len());
    }
  }
  printf("20 stance windows. Maximum foot-anchor drift  %.6g units\n",footError);
  check(footError<1.e-5f,"running world-space anchor");
  check(fabsf(running(10).track-7*length[RUN]/60.f)<.00001f,"track speed");
  for(int n=0;n<108;n++){
    Pose fast=samplePose(JUMP,n),slow=samplePose(JUMP,108+n*2);
    check(poseResidual(fast,slow)<.00001f,"identical half-speed poses");
  }
  float apex=leaping(.39f+airTime/2).alt;
  printf("Flight time %.5f s. Apex %.5f units. Half-speed replay matches.\n",airTime,apex);
  check(fabsf(apex-9.6f*9.6f/52)<1.e-5f,"flight apex");
  check(fabsf(leaping(.39f+airTime).alt)<1.e-5f,"arrival at ground");
  check(poseResidual(leaping(0),leaping(1.8f))<1.e-4f,"jump rest pose");
  // Coarse envelope check at every frame before doing the expensive render.
  // Envelopes deliberately extend past the finger pads on a closed hand.
  for(Take t:{IDLE,RUN,JUMP}){
    float left=9999,right=9999,gap=9999,top=9999,bottom=9999;
    int close=0;
    for(int n=0;n<length[t];n++){
      Pose p=samplePose(t,n);
      float inner[]={0,1280};
      for(int side=0;side<2;side++){
        View cam=lens(p,t,n,side,1280,720);
        auto env=[&](V anchor,float rad){
          V a=cam.project(anchor+Y*p.alt);
          float size=cam.scale*cam.dist/(cam.dist-a.z)*rad;
          if(!side)inner[0]=max(inner[0],a.x+size);
          else inner[1]=min(inner[1],a.x-size);
          left=min(left,a.x-size);
          right=min(right,1280-a.x-size);
          top=min(top,a.y-size);
          bottom=min(bottom,720-a.y-size);
        };
        env(p.chest,.56f);
        for(const Limb& l:p.arm){
          env(l.fist,.411f);env(l.shoulder,.395f);
          env(l.elbow,.241f);env(l.foot,.26f);
          env(l.knee,.169f);
        }
      }
      if(inner[1]-inner[0]<gap){gap=inner[1]-inner[0];close=n;}
    }
    printf("Envelope #%d (px)  L %.1f  R %.1f  T %.1f  B %.1f  gap %.1f at %d\n",int(t),left,right,top,bottom,gap,close);
    check(min(left,right)>0&&min(top,bottom)>0&&gap>0,"camera framing");
  }
  return 0;
}
