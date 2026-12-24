import {RingGeometry, CircleGeometry, Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,Group,Color,DoubleSide} from '../lib.js';
import { Model, mix, hash, smooth, clamp } from './kit.js';
import { parchment, plate } from './craft.js';
const {sin,cos,PI}=Math;
const ramp=(v,a,b)=>smooth((v-a)/(b-a));
const ORIGIN=[-4,5.45,-65.45];

function trace(g,d,w=3,c='#592f21',fill){
  const p=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(p);}
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke(p);}
}
function circle(g,x,y,r,c,stroke=0){
  g.beginPath();g.arc(x,y,r,0,2*PI);
  if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.stroke();}
  else{g.fillStyle=c;g.fill();}
}
function note(g,w,h){
  const sand=g.createLinearGradient(0,0,w,h);
  for(const [v,c] of [[0,'#cc8b56'],[.12,'#ffe6ad'],[.4,'#f3ce8f'],[.53,'#fff2c7'],[.89,'#f9d395'],[1,'#d89856']])sand.addColorStop(v,c);
  plate(g,0,0,w,h,sand);
  for(let i=0;i<4100;i++)plate(g,hash(i)*w,hash(i+114)*h,1+hash(i+13)*6,1.2,i%2?'#90462124':'#fffbdd5f');
  g.strokeStyle='#88522d';g.lineWidth=4;g.strokeRect(19,19,w-38,h-38);
  g.lineWidth=1;g.strokeRect(28,28,w-56,h-56);
  for(const x of [24,w-24])for(const y of [24,h-24]){
    circle(g,x,y,13,'#714529');circle(g,x,y,6,'#ffdc9a');
  }
  for(let i=0;i<6;i++)plate(g,66,144+70*i,w-130,1,'#71412445');
  g.fillStyle='#523322';g.font='italic bold 64px Georgia';g.fillText('Kiln,',80,136);
  g.font='italic 43px Georgia';g.fillText('Three knocks from above.',82,238);
  g.fillText('One back from you.',82,309);g.fillText('That’s how I’ll find you.',82,380);
  g.font='italic bold 43px Georgia';g.fillText('— The Maker',144,501);
  g.lineCap='round';g.lineJoin='round';
  // The Maker's ink study of a cupped hand and the living metal.
  const ink='#61331b';
  g.save();g.translate(766,240);
  for(const r of [104,112,141])circle(g,0,0,r,'#753f2380',r===112?3:1.5);
  for(let i=0;i<36;i++){g.rotate(PI/18);plate(g,-1,-140,2,i%3?7:17,ink);}
  for(let i=0;i<4;i++){circle(g,(i-1.5)*40,-168,10,i===3?'#ae4b1f':ink,4); if(i===3)circle(g,60,-168,5,'#ae4b1f');}
  trace(g,'M-142 206 Q-156 139 -95 122 Q-56 110 -38 128 Q-17 143 0 141 L58 124 C74 120 100 115 99 134 Q98 141 73 152 L23 172 Q61 171 89 158 L161 116 C178 110 190 116 188 129 Q187 137 173 147 L116 194 Q86 215 51 230 L-77 263 L-95 292 L-182 245Z',5,ink,'#edc28b');
  trace(g,'M87 126 L146 84 Q164 76 167 94 L153 120 M164 110 Q182 99 185 118 M-103 200 Q-46 171 17 172 M-119 141 Q-129 168 -115 178 M-63 201 Q-43 196 -24 205 M-83 225 L-45 223 M-116 238 L-65 245 M105 180 L162 139',3);
  for(let i=0;i<9;i++){g.beginPath();g.moveTo(-125+5*i,165+5*i);g.lineTo(-107+6*i,154+5*i);g.stroke();}
  trace(g,'M-6 -86 C-21 -40 -67 -13 -62 26 Q-56 86 0 84 C69 87 91 27 53 -12 Q21 -46 -6 -86Z',5,ink,'#efd7a1');
  trace(g,'M-59 16 Q-40 -20 11 -15 Q37 -13 60 7 Q1 40 -59 16Z',4);
  circle(g,3,21,31,'#8f3d1a');circle(g,3,21,24,'#e98c36');circle(g,1,23,14,'#452518');circle(g,-8,12,6,'#fff8d1');
  trace(g,'M-44 28Q-39 56 -19 60 M-41 -11 L-15 -43 M16 -27 L28 -11',3);
  g.restore();
}

function front(g,w,h) {
  const bg=g.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#0d4946');bg.addColorStop(.43,'#194853');bg.addColorStop(1,'#071629');
  plate(g,0,0,w,h,bg);
  for(let i=0;i<1500;i++)plate(g,hash(i)*w,hash(i+13)*h,hash(i+17)*80,1,'#fffaee0d');
  const gold='#f5ba66';
  g.strokeStyle=gold;g.lineWidth=6;g.strokeRect(19,18,w-38,h-36);g.lineWidth=2;g.strokeRect(31,30,w-62,h-60);
  for(const x of [52,w-52])for(const y of [54,h-54]){
    circle(g,x,y,17,'#9e5c2d');circle(g,x,y,13,'#ffe59b');circle(g,x,y,8,'#77351f');
  }
  for(let i=0;i<55;i++)plate(g,105+i*15.2,h-91,5,i%5?15:31, gold);
  const t=g.createLinearGradient(163,85,920,102);t.addColorStop(0,gold);t.addColorStop(.65,'#fff2b4');t.addColorStop(1,gold);
  g.textAlign='center';g.fillStyle=t;g.font='bold 47px Georgia';g.fillText('T H E   M A K E R',w/2,116);
  g.font='italic 32px Georgia';g.fillText('Fifty-five drops',w/2,h-132);
  circle(g,280,278,133,gold,3); circle(g,280,278,127,gold,1.5);
  for(let i=0;i<18;i++){const a=i*PI/9;circle(g,280+117*cos(a),278+117*sin(a),3,gold);}
}

// A glass casting mould with a real, progressive brass key. The drawer
// and the folding note are articulated meshes in the same room as Kiln.
export function archive(mats){
  const casework=new Model(mats,...ORIGIN,'Maker’s drawer'),gold=0xf2bb66, base=0x572711;
  const box=casework.part(0,0,0,'Sliding box');
  casework.box(0,-1.58,0,5.29,3.15,.26,0x1a0c11,{m:'wood',r:.07});
  box.box(0,-1.46,.09,4.99,2.99,.32,base,{m:'wood',r:.10});
  const face=new Mesh(new PlaneGeometry(4.82,2.87),new MeshBasicMaterial({map:parchment(1024,608,front)}));
  face.position.set(0,.025,.256);box.g.add(face);
  for(const e of [-1,1]){
    box.box(2.37*e,-1.44,.23,.09,2.94,.08,gold,{m:'metal',r:.025});
    box.box(0,1.41*e,.245,4.78,.08,.09,gold,{m:'metal',r:.023});
    box.box(e*2.2,-1.4,-1.67,.18,2.12,3.44,0x93542b,{m:'wood',r:.046});
    box.box(e*2.2,.70,-1.67,.2,.045,3.44,gold,{m:'metal',r:.012});
  }
  box.box(0,-1.33,-1.7,4.42,.16,3.45,0x793825,{m:'wood'});
  box.box(0,-1.1,-1.7,4.35,1.33,3.33,0x672731,{m:'cloth',r:.12});
  const molten={value:0};
  const keyMetal=new MeshStandardMaterial({metalness:.65,roughness:.28,color:0xffc260});
  keyMetal.onBeforeCompile=s=>{
    s.uniforms.gathered=molten;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float gauge;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ngauge=(position.x+1.59)/3.27;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float gauge; uniform float gathered;')
      .replace('#include <color_fragment>',`#include <color_fragment>
float gold=1.-smoothstep(gathered-.012,gathered+.006,gauge);
diffuseColor.rgb=mix(vec3(.06,.16,.21),diffuseColor.rgb,gold);
totalEmissiveRadiance+=vec3(.92,.36,.055)*gold*.48+vec3(2.1,.69,.11)*(1.-smoothstep(0.,.019,abs(gauge-gathered)));`);
  };
  keyMetal.customProgramCacheKey=()=> 'casting-key';
  const key=new Model({...mats,metal:keyMetal},0,.13,.388,'Brass key');
  key.torus(-1.08,0,0,.402,.096,gold,{m:'metal',n:36});
  key.torus(-1.08,0,0,.277,.027,gold,{m:'metal',n:30});
  key.box(.475,-.086,0,2.24,.172,.14,gold,{m:'metal',r:.04});
  for(const [x,len] of [[.98,.275],[1.24,.17],[1.48,.35]])key.box(x,-.07-len,0,.154,len+.055,.14,gold,{m:'metal',r:.035});
  key.ball(-1.08,0,0,.15,0xf77e2f,{m:'glow',k:1.5,n:14});
  key.finish(false);box.g.add(key.g);
  const paper=new Mesh(new PlaneGeometry(4.32,2.63),new MeshBasicMaterial({map:parchment(1024,624,note),side:DoubleSide}));
  box.g.add(paper);
  const strokes=[];
  for(let i=0;i<4;i++){
    const dot=new Mesh(new CircleGeometry(.031,16),new MeshBasicMaterial({color:0xff8b23,depthWrite:false}));
    dot.position.set((706+i*40-512)*4.32/1024,(312-72)*2.63/624,.012);
    paper.add(dot);strokes.push(dot);
  }
  const echo=new Mesh(new RingGeometry(.85,1,40),new MeshBasicMaterial({color:0xff9b30,transparent:true,depthWrite:false}));
  echo.position.set(1.084,.214,.015);paper.add(echo);
  const spark=new Mesh(new CircleGeometry(.038,16),new MeshBasicMaterial({color:new Color(2.7,1.7,.34)}));
  spark.position.set(1.084,.214,.018);paper.add(spark);
  const group=casework.finish(false);
  let last=-1;
  function frame(p){
    const play=p.mode==='memory',t=p.calm?5:p.modeAge;
    if(!play && last===(p.caught.size+(p.keepsake?100:0)))return;
    last=play ? -1 : p.caught.size+(p.keepsake?100:0);
    const shut=1-ramp(t,7.95,8.6);
    const pull=play?ramp(t,1.86,2.97)*shut:0;
    const turn=play?ramp(t,1.12,1.88)*shut:0;
    const fold=play?ramp(t,2.59,3.76)*(1-ramp(t,7.75,8.35)):0;
    molten.value=play?mix(.04,1.08,ramp(t,.31,1.25)):p.caught.size/p.drops.length*1.05;
    box.g.position.z=pull*3.29;
    key.g.rotation.z=turn*PI*.11*Math.sin(turn*PI);
    key.g.rotation.x=turn*2*PI;
    key.g.position.z=.388+.72*sin(turn*PI);
    paper.visible=fold>.005;
    paper.position.set(0,mix(.48,2.96,fold),-1.5+fold*.36);
    strokes.forEach((dot,i)=>{dot.visible=p.calm||t>=4.25+i*.43+(i===3?.56:0);});
    const beat=clamp((t-6.10)/1.15);
    spark.visible=echo.visible=beat>0;
    spark.position.x=1.084+.028*Math.sin(t*3);
    echo.scale.setScalar(.18+beat*.49);
    echo.material.opacity=.82*(1-beat);
    paper.rotation.x=mix(-PI/2,-.145,fold);
  }
  return {group,frame};
}
