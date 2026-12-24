// The Foldworks printshop. A single mipmapped sheet contains six woodblocks.
// Edges of a block have 4px bleed so ink stays put as the camera pulls back.
import { CanvasTexture, RepeatWrapping } from '../lib.js';
const { PI, sin, cos, min } = Math, TAU = 2*PI;

export const SHEET_HEIGHT=2560;
export const blocks = { screen:[0,2048,1024,512], dawn:[0,0,1024], court:[0,1024,512], jade:[512,1024,512],
  copper:[0,1536,512], ivory:[512,1536,512] };

export function printshop(compact=false) {
  let n=6379;
  const random=()=>(n=(n*16807)%2147483647)/2147483647;
  const cv=document.createElement('canvas'), s=compact ? .5 : 1;
  cv.width=1024*s; cv.height=SHEET_HEIGHT*s;
  const c=cv.getContext('2d',{alpha:false});
  c.scale(s,s); c.lineJoin='round'; c.lineCap='round';
  const sun='#ee5533', red='#b82e27', gilt='#f4bc51', straw='#ffe599', pearl='#f7e0ac',
    midnight='#182d48', indigo='#27385c', lake='#247776', deep='#113651';
  function stroke(t,w=2){c.strokeStyle=t;c.lineWidth=w;c.stroke();}
  function fill(t){c.fillStyle=t;c.fill();}
  function path(a,t,edge,w){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(t){c.closePath();fill(t);} if(edge)stroke(edge,w);
  }
  function circle(r,t,edge,w,x=0,y=0){
    c.beginPath();c.arc(x,y,r,0,TAU);if(t)fill(t);if(edge)stroke(edge,w);
  }
  function tone(y0,y1,...stops) {
    const g=c.createLinearGradient(0,y0,0,y1);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));return g;
  }
  function begin(id,t) {
    c.save();
    const [x,y,r]=blocks[id];
    c.translate(x+r/2,y+r/2);c.scale(r/1024,r/1024);
    c.beginPath();c.rect(-512,-512,1024,1024);c.clip();
    c.fillStyle=t;c.fillRect(-512,-512,1024,1024);
  }
  function local(x,y,s,a,fn){c.save();c.translate(x,y);c.scale(s,s);c.rotate(a);fn();c.restore();}
  function mirror(fn){c.save();fn();c.scale(-1,1);fn();c.restore();}
  function glint(x,y,r,t){path([x,y-r,x+r*.28,y-r*.22,x+r*.7,y,x+r*.22,y+r*.2,x,y+r,x-r*.24,y+r*.2,x-r*.73,y,x-r*.27,y-r*.2],t);}
  function trim(r,k,t,w) {
    path([-r+k,-r,r-k,-r,r,-r+k,r,r-k,r-k,r,-r+k,r,-r,r-k,-r,-r+k,-r+k,-r],null,t,w);
  }
  function blossom(x,y,s,t){
    local(x,y,s,.12,()=>{
      for(let i=0;i<5;i++){
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-39,-24,-8,-54);c.lineTo(-2,-43);
        c.lineTo(7,-55);c.quadraticCurveTo(37,-20,0,0);fill(t);c.rotate(TAU/5);
      }
      circle(10,gilt);
    });
  }
  function border(shadow) {
    trim(486,122,shadow,14); trim(486,122,gilt,7); trim(465,123,straw,2.6);
    for(let k=0;k<4;k++)local(0,0,1,k*PI/2,()=>{
      path([-190,-486,-131,-463,0,-440,131,-463,190,-486],null,gilt,3);
      mirror(()=>{
        glint(139,-473,6,straw);
        path([291,-464,338,-454,453,-339,465,-292],null,gilt,4);
        glint(216,-474,7,straw);
      });
      glint(0,-465,17,straw);
    });
  }
  function wave(x,y,r,t,n=4,w=3) {
    for(let k=1;k<=n;k++){c.beginPath();c.arc(x,y,r*k/n,PI,TAU);stroke(t,w);}
  }
  function tide(t,r,top){
    const h=r*.55;
    for(let j=0;top+j*h<590;j++){
      const y=top+j*h;
      for(let i=-6;i<=6;i++){
        const x=(i*2+(j%2))*r;
        for(let k=1;k<=4;k++){
          const arc=k*.25;
          const inset=Math.acos(min(1,h/(r*arc)));
          c.beginPath();c.arc(x,y,r*arc,PI+inset,TAU-inset);stroke(t,4);
        }
      }
    }
  }
  function skyCloud(x,y,s,t){
    local(x,y,s,0,()=>{
      c.beginPath();c.moveTo(-150,19); c.bezierCurveTo(-154,-7,-118,6,-84,-7);
      c.bezierCurveTo(-77,-39,-44,-33,-28,-28);c.bezierCurveTo(16,-102,66,-65,71,-30);
      c.bezierCurveTo(116,-43,123,-8,129,0);c.lineTo(202,6);c.lineTo(172,18);
      c.lineTo(43,22);c.lineTo(12,35);c.lineTo(-62,35);c.lineTo(-45,20);c.closePath();fill(t);
      path([-133,54,-25,54],null,t,6);path([108,37,166,37],null,t,6);
    });
  }
  // Creases are drawn as separate triangles so highlights survive downsampling.
  function crane(x,y,size,rot,silver,accent){
    local(x,y,size,rot,()=>{
      path([-92,4,-197,-147,2,-60,67,-41,92,-112,125,-114,188,-60,136,-78,126,-34,93,49,5,86,-73,48,-198,44],accent,midnight,4);
      path([-192,-142,13,-58,-32,27],silver);
      path([-191,-140,-52,-34,-25,35],gilt);
      path([-191,-140,-41,-2,-87,-1],pearl);
      path([-188,42,-95,-2,-30,28],silver);
      path([-88,0,43,-188,47,32,-30,54],silver,midnight,3);
      path([-29,36,43,-188,47,27,15,56],accent);
      path([14,70,42,-157,18,2],gilt);
      path([-89,0,12,48,91,11,5,84],silver);
      path([4,83,90,10,81,55],accent);
      path([66,16,90,-108,121,-114,81,54],silver);
      path([91,-111,123,-112,179,-65,110,-87],sun);
      circle(3,midnight,null,0,108,-100);
    });
  }
  begin('dawn',tone(-511,511,'#694140','#9e3832','#cf522c','#912c2a'));
  // Vermilion sunset, paired folded cranes and the sea between the islands.
  circle(372,tone(-372,372,'#ffc064','#f77635',sun),gilt,8);
  circle(383,null,straw,3);circle(404,null,gilt,3);
  for(let i=0;i<64;i++)local(0,0,1,TAU*i/64,()=>{
    path([-4,-388,0,-398,4,-388],straw);
  });
  circle(210,tone(-300,210,'#fff4c9','#ffc858','#ef672c'),straw,5,0,-107);
  skyCloud(-317,-182,.75,straw);skyCloud(235,-261,.66,pearl);skyCloud(-131,-354,.36,pearl);
  path([-420,74,-342,-20,-171,69,-124,24,20,-142,124,-19,168,0,224,-48,372,46,412,62,278,179,-244,169],indigo,gilt,5);
  path([-96,-12,20,-142,120,-20,44,-57,48,-28,1,-70,-26,-32,-24,-56],pearl);
  path([-413,51,-287,101,-156,60,-51,85,43,68,204,93,311,55,411,48,327,208,188,336,51,387,-165,355,-291,277],lake,gilt,6);
  c.save();c.clip();tide('#76a592',65,155);c.restore();
  path([-395,154,-276,213,-115,187,27,230,166,202,277,187,395,149,296,264,139,368,0,398,-150,369,-319,250],deep,straw,5);
  c.save();c.clip();tide('#40798b',69,258);c.restore();
  mirror(()=>{
    for(let i=0;i<4;i++)glint(287+i*37,290-i*38,i%2?8:14,straw);
    blossom(346,337,.46,'#f5ceb6');blossom(397,266,.28,gilt);
  });
  crane(-228,90,.94,-.22,pearl,'#d28547');
  c.save();c.scale(-1,1);crane(-221,130,.83,.16,pearl,'#d28547');c.restore();
  border(indigo);c.restore();

  begin('court',tone(-510,510,'#233955','#152842','#263857'));
  // Quiet ink ground keeps the returning feathers and strike lanes unobscured.
  tide('#2c4561',72,-434);
  circle(397,'#1a2d46','#916840',5);circle(383,null,gilt,4);circle(358,null,'#705748',3);
  circle(312,'#233957','#3b5265',4);
  for(let k=0;k<12;k++)local(0,0,1,k*TAU/12,()=>{
    glint(0,-371,k%3===0?15:8,gilt);path([-16,-332,0,-343,16,-332,0,-318],'#765646');
  });
  circle(204,'#733b3d','#b8814d',5);circle(174,'#a54836');
  crane(0,30,1.30,-.26,'#bd975e','#7d5338');
  for(let i=0;i<3;i++){
    c.beginPath();c.arc(0,0,267+13*i,-1.23+i*.29,1.58-i*.41);stroke('#98754c',i===0?9:4);
    c.beginPath();c.arc(0,0,264+14*i,PI*.57+i*.17,PI*1.42-i*.15);stroke('#98754c',i===1?10:4);
  }
  border(midnight);c.restore();

  // Repeating prints use the same corner creases as the underlying sheets.
  for(const [id,base,shadow,light,motif] of [
    ['jade','#117568','#0c4a4d','#539884','#358270'],
    ['ivory','#e9c98a','#a96839','#fff0bf','#ddae70'],
    ['copper','#b55031','#72302d','#da8b41','#ba5b37']]){
    begin(id,tone(-512,512,light,base,base,base,shadow));
    if(id==='jade')tide(motif,89,-408);
    if(id==='copper'){
      for(let j=-3;j<=3;j++)for(let i=-2;i<=2;i++)local(i*290+(j%2)*145,j*168,1,0,()=>{
        for(let k=0;k<6;k++){
          c.rotate(TAU/6);path([0,0,96,0,72,42,49,83,0,0,72,42],null,motif,4);
        }
      });
    }
    if(id==='ivory'){
      skyCloud(-285,-245,.95,light);skyCloud(220,191,1.05,light);
      skyCloud(152,-93,.41,light);skyCloud(-100,92,.54,light);
      blossom(336,-245,1.3,motif);blossom(-288,265,.89,motif);
      blossom(245,-138,.49,motif);blossom(-341,177,.51,motif);
    }
    for(let i=0;i<4;i++)local(0,0,1,PI*i/2,()=>{
      c.globalAlpha=.14;
      path([0,0,-512,-512,-148,-512],shadow);path([0,0,-148,-512,512,-512],light);
      c.globalAlpha=1;
      path([0,0,455,455],null,light,3);
    });
    border(shadow);
    trim(431,131,shadow,4);
    c.restore();
  }
  // A folding screen, painted across all the pleats as one landscape. Keep
  // the upper centre empty for the actual liquid-form instruction.
  c.save(); c.translate(512,2304);
  c.fillStyle=tone(-256,256,'#691e29','#ad2927','#c04426','#8a231a');
  c.fillRect(-512,-256,1024,512);
  circle(100,tone(-196,0,'#ffe784','#ed8036'),straw,3,-262,-55);
  skyCloud(-394,-40,.65,'#ef9950'); skyCloud(319,-109,.8,'#e99542');
  skyCloud(119,-21,.28,'#df7231'); skyCloud(-190,-13,.42,'#eca450');
  const distant=[-528,37,-340,-25,-223,38,-141,-4,-71,56,45,15,134,43,189,-23,231,-44,262,-74,309,-5,338,4,390,-23,528,32,529,270,-527,270];
  path(distant,'#973025','#da8842',4.5);
  path([-515,87,-441,51,-371,86,-290,-8,-236,-47,-148,59,-22,102,65,89,111,116,181,65,272,106,352,57,472,74,524,47,526,268,-515,268],'#5f2832','#e7a356',5);
  path([-295,4,-236,-47,-177,26,-221,-3,-213,16,-248,-16],gilt);
  // Cliffside print mill, paper roofs and a streak of molten gold.
  local(345,61,.73,0,()=>{
    for(let i=0;i<3;i++) {
      const w=81-i*14,y=-61*i;
      path([-w,y,w,y,w,y-61,-w,y-61],midnight);
      for(let j=-1;j<=1;j++){c.fillStyle=gilt;c.fillRect(j*w*.54-9,y-45,17,21);}
      path([-w-34,y-69,-w,y-51,-w*.5,y-65,0,y-84,w*.6,y-65,w+33,y-70,w,y-44,-w,y-44],midnight,gilt,3);
    }
    path([0,-218,10,-183,-10,-183],gilt);
  });
  path([-525,164,-375,103,-205,119,-115,137,41,115,167,156,291,93,366,51,525,13,525,260,-525,260],midnight,gilt,6);
  c.save();c.clip();tide('#524252',68,138);c.restore();
  for(let i=0;i<2;i++)local(i===0?-396:433,84,.8,i===0?-.2:.22,()=>{
    for(let j=0;j<3;j++){
      const x=j*28-30,h=122-j*32;
      path([x-6,54,x+4,50,x,-h],indigo);
      for(let a=0;a<4;a++){
        const y=-h+20+a*22,w=26+a*4;
        path([x-w,y+12,x,y-14,x+w,y+14,x,y+6],indigo,gilt,2);
      }
    }
  });
  for(const e of [-1,1])for(let j=0;j<2;j++) {
    c.fillStyle=j===0?gilt:straw;
    c.fillRect(-512,e*(j?210:231),1024,j?3:9);
  }
  mirror(()=>{
    for(let i=0;i<3;i++){
      const x=343+i*38,y=154;
      path([x-14,y,x,y+9,x+14,y,x,y+24],gilt);
    }
  });
  c.restore();
  const ink=new CanvasTexture(cv);ink.anisotropy=4;

  // Small, repeatable mulberry fibres. No noise functions or CPU animation
  // are needed when a page folds or a lantern swings.
  const paper=document.createElement('canvas');paper.width=paper.height=384;
  const p=paper.getContext('2d',{alpha:false});
  p.fillStyle='#7f7f7f';p.fillRect(0,0,384,384);
  for(let j=0;j<5400;j++){
    const x=random()*384,y=random()*384,length=1.5+random()**3*22, a=random()*PI;
    const dx=cos(a)*length,dy=sin(a)*length;
    p.lineWidth=.52+random()*1.2;
    p.strokeStyle=j%2?'rgba(227,192,236,.48)':'rgba(22,39,13,.38)';
    p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+dx*.39+1,y+dy*.52,x+dx,y+dy);p.stroke();
  }
  p.fillStyle='rgba(253,207,88,.93)';
  for(let j=0;j<460;j++)p.fillRect(384*random(),384*random(),.7+random()*3,.7+random()*2);
  const fibre=new CanvasTexture(paper);
  fibre.wrapS=fibre.wrapT=RepeatWrapping;fibre.anisotropy=2;
  return {ink,fibre};
}
