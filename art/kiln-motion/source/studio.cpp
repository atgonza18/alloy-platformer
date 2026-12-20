// Kiln motion studio | C++17 | offline RGB24 to stdout, status to stderr.
// This renderer never loads the game or opens a display or a GPU context.
#include "studio.h"
#include <ctime>
#include <unistd.h>
#ifdef __APPLE__
#include <pthread.h>
#endif
int main(int argc, char** argv){
#ifdef __APPLE__
  pthread_set_qos_class_self_np(QOS_CLASS_BACKGROUND,0);
#endif
  if(argc<2){
    fprintf(stderr,"usage: studio idle|run|jump [width [start [count [samples [rest [step]]]]]]\n");
    return 2;
  }
  if(strcmp(argv[1],"idle")&&strcmp(argv[1],"run")&&strcmp(argv[1],"jump")){
    fprintf(stderr,"Choose idle, run, or jump.\n");return 2;
  }
  auto arg=[&](int i,int def){return argc<=i?def:atoi(argv[i]);};
  Take take=strcmp(argv[1],"jump")==0?JUMP:strcmp(argv[1],"run")==0?RUN:IDLE;
  int w=arg(2,1440),h=w*9/16,start=arg(3,0),frames=arg(4,length[take]-start),aa=arg(5,2);
  int rest=arg(6,4),step=arg(7,1);
  if(w<160||w>2560||w%16||start<0||frames<1||aa<1||aa>3||rest<0||rest>100||step<1) return 2;
  double total=0;
  Stage stage(w,h,aa);
  Sculpture kiln(.022f);
  Detail detail;
  for(int i=0;i<frames;++i) {
    clock_t t0=clock();
    int frame=(i*step+start)%length[take];
    kiln.frame(samplePose(take,frame));
    detail.frame(kiln);
    stage.draw(kiln,detail,take,frame);
    if(fwrite(stage.film.data(),sizeof(RGB),w*h,stdout)!=size_t(w*h))return 1;
    fflush(stdout);
    double dt=(clock()-t0)/double(CLOCKS_PER_SEC);total+=dt;
    if(frames==1||i%30==0||i==frames-1){
      fprintf(stderr,"%s %d/%d   average CPU %.0f ms/frame\n",argv[1],i+1,frames,1000*total/(i+1));fflush(stderr);
    }
    if(i+1<frames&&rest>0){
      int ticks=int((dt*rest+.015)*1.e6);
      while(ticks>0){usleep(min(400000,ticks));ticks-=400000;}
    }
  }
  fprintf(stderr,"Smallest projected body margin %.1f px, view separation %.1f px.\n",stage.shotMargin,stage.shotGap);
  return 0;
}
