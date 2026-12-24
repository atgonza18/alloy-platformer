// Signed slope of the union of the copper channels, including the forks.
// Both triangles at a junction read the same field in tabletop coordinates.
// Packed at ~8 samples per desk unit with a separate strip for the shelf.
import { DataTexture, RGBAFormat, LinearFilter } from '../lib.js';
export function bedField(channels){
  const W=640,H=768,rgba=new Uint8Array(W*H*4);
  const mass=new Float32Array(W*H), gx=new Float32Array(W*H),gz=new Float32Array(W*H),r=new Float32Array(W*H);
  r.fill(1.5);
  const per=new Float32Array(W*H),px=new Float32Array(W*H),pz=new Float32Array(W*H);
  const floor=Math.floor,ceil=Math.ceil,min=Math.min,max=Math.max;
  for(const path of channels){
    const shift=path[0].y>8?14:8;
    let left=W,right=0,top=H,bot=0;
    for(let i=1;i<path.length;i++){
      const p=path[i-1],q=path[i],x=p.x+40,y=shift-p.z;
      const dx=q.x-p.x,dy=p.z-q.z,len=dx*dx+dy*dy||1;
      const margin=max(p.w,q.w)*1.52;
      const i0=max(0,floor((x+min(0,dx)-margin)*8)),i1=min(W,ceil((x+max(0,dx)+margin)*8));
      const j0=max(0,floor((y+min(0,dy)-margin)*8)),j1=min(H,ceil((y+max(0,dy)+margin)*8));
      left=min(left,i0);right=max(right,i1);top=min(top,j0);bot=max(bot,j1);
      for(let j=j0;j<j1;j++)for(let k=i0;k<i1;k++){
        const u=(k+.5)/8-x,v=(j+.5)/8-y,a=max(0,min(1,(u*dx+v*dy)/len));
        const w=p.w+(q.w-p.w)*a,h=(u-a*dx)/w,l=(v-a*dy)/w;
        const radial=Math.sqrt(h*h+l*l),n=j*W+k;
        if(radial>=1.5||per[n]&&per[n]<radial)continue;
        const nx=p.nx+(q.nx-p.nx)*a,nz=p.nz+(q.nz-p.nz)*a,d=nx*h-nz*l;
        per[n]=max(.0001,radial);px[n]=nx*d;pz[n]=nz*d;
      }
    }
    for(let j=top;j<bot;j++)for(let k=left;k<right;k++){
      const n=j*W+k,v=per[n];if(!v)continue;
      const w=Math.exp(-v*v*3.5)*min(1,(1.5-v)*3);
      r[n]=min(r[n],v);gx[n]+=px[n]*w;gz[n]+=pz[n]*w;mass[n]+=w;per[n]=0;
    }
  }
  for(let i=0;i<mass.length;i++){
    const m=mass[i]||1;
    rgba[4*i]=128+Math.round(80*gx[i]/m);
    rgba[4*i+1]=128+Math.round(80*gz[i]/m);
    rgba[4*i+2]=Math.round(160*r[i]);rgba[4*i+3]=255;
  }
  const t=new DataTexture(rgba,W,H,RGBAFormat);t.magFilter=LinearFilter;t.minFilter=LinearFilter;
  t.needsUpdate=true;return t;
}
