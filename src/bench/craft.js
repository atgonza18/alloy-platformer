// The Maker works in naval brass, lampblack and blue enamel. Decals are
// drawn once, mipmapped and fixed to the desk. All measurements are local.
import {CanvasTexture, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, InstancedMesh, SphereGeometry,
  RepeatWrapping, Color, Matrix4, Vector3, Vector4, Object3D, AdditiveBlending, Group, CircleGeometry} from '../lib.js';
import {hash, clamp, mix, smooth} from './kit.js';
import {WORLDS, DECKS} from './layout.js';
import {bedField} from './meniscus.js';
import {channels, along, spine, lift, shelf, forks} from './channels.js';

const {cos,sin,PI}=Math, TAU=PI*2;
export function parchment(w,h,paint) {
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const map=new CanvasTexture(c); map.colorSpace='srgb'; map.anisotropy=4;
  return map;
}
function disc(g,r,c,line=0) {
  g.beginPath();g.arc(0,0,r,0,TAU);
  if(line){g.lineWidth=line;g.strokeStyle=c;g.stroke();}
  else{g.fillStyle=c;g.fill();}
}
function path(g,shape,color,w=0){
  const p=new Path2D(shape);
  if(w){g.strokeStyle=color;g.lineWidth=w;g.stroke(p);}
  else{g.fillStyle=color;g.fill(p);}
}
export function plate(g,x,y,w,h,c,r=0){
  g.beginPath();
  if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);
  g.fillStyle=c;g.fill();
}
function ink(g){
  const brass=g.createLinearGradient(-280,-310,300,320);
  for(const [a,b] of [[0,'#96512a'],[.22,'#ffda86'],[.32,'#e69041'],[.56,'#fff0a0'],[.67,'#aa5325'],[.83,'#fabb64'],[1,'#944229']])brass.addColorStop(a,b);
  return brass;
}

function seal(g,w,h) {
  g.translate(w/2,h/2);
  const brass=ink(g),blue='#10313a',deep='#0a151d',cream='#ffe4a2';
  disc(g,512,'#140d0b');
  disc(g,508,brass);disc(g,496,'#562b1a');disc(g,489,brass);disc(g,478,deep);
  const base=g.createRadialGradient(-130,-350,15,30,-25,620);
  base.addColorStop(0,'#3e7b74');base.addColorStop(.52,'#164555');base.addColorStop(1,'#0e1f2c');
  disc(g,469,base);disc(g,424,brass,3);disc(g,412,brass,3);disc(g,342,brass,2);
  // Ebony and mother-of-pearl marquetry, with hand-filed minute marks.
  for(let i=0;i<120;i++){
    g.save();g.rotate(i*TAU/120);
    const d=i%10===0?32:i%5===0?22:11;
    plate(g,-(d>22?4:1.5),-466,d>22?8:3,d,i%10?brass:cream);
    if(i%10===0){
      path(g,'M0 -407 L19 -372 L0 -352 L-19 -372 Z',brass);
      path(g,'M0 -399 L10 -373 L0 -359 L-10 -373 Z',i%30===0?'#fff1c0':'#4bbdad');
      path(g,'M24 -379 Q97 -387 174 -328 M20 -370 Q94 -366 166 -321',brass,3);
    }
    g.restore();
  }
  for(let i=0;i<24;i++){
    g.save();g.rotate(i*TAU/24);
    const end=i%6===0?397:i%3===0?333:266;
    path(g,'M-31 -192 L0 -'+end+' L31 -192 Z',i%3?'#3e7776':brass);
    path(g,'M0 -192 L0 -'+end+' L31 -192 Z',i%3?'#285857':'#713e26');
    path(g,'M-31 -192 L0 -'+end+' L31 -192',brass,2.5);
    g.restore();
  }
  disc(g,207,brass);disc(g,199,deep);disc(g,186,blue);disc(g,179,brass,3);
  for(let j=0;j<4;j++){
    g.rotate(PI/2);path(g,'M0 -154 C-123 -92 -28 -47 0 -10 C34 -61 104 -104 0 -154 Z',brass,3);
  }
  disc(g,71,deep);disc(g,65,brass);disc(g,57,'#ac4822');
  path(g,'M0 -42 C-8 -23 -29 -9 -29 8 A29 29 0 0 0 29 8 C29 -9 8 -23 0 -42Z',cream);
  for(let i=0;i<1400;i++) {
    const x=hash(i*3)*1024-512, y=hash(i*3+1)*1024-512;
    if(x*x+y*y<512*512)plate(g,x,y,1+hash(i*3+2)*11,.9,i%2?'#ffeeb32c':'#1208063f');
  }
}

function plans(g,w,h){
  g.fillStyle='#123454';g.fillRect(0,0,w,h);
  for(let i=0;i<=32;i++){g.fillStyle=i%5?'#b6e4ed1c':'#b6e4ed45';g.fillRect(i*32,0,1,h);g.fillRect(0,i*32,w,1);}
  g.strokeStyle='#99cbd9';g.lineWidth=3;g.strokeRect(20,20,w-40,h-40);g.lineWidth=1;g.strokeRect(29,29,w-58,h-58);
  g.fillStyle='#e2f8ff';g.font='bold 31px Georgia';g.fillText('K I L N    /    01',52,80);
  g.font='italic 21px Georgia';g.fillText('study of a living alloy',52,113);
  g.save();g.translate(w*.53,408);
  const c='#e2faff';
  for(const r of [79,100,112,177,231])disc(g,r,'#b7f3ff80',2);
  g.setLineDash([11,7]);path(g,'M-313 0 H277 M0 -262 V254',c,1.5);g.setLineDash([]);
  // Front elevation, the optic and folded arms
  path(g,'M-128 -36 Q-106 -131 2 -121 Q117 -121 134 -32 Q121 108 4 118 Q-119 101 -128 -36Z',c,5);
  path(g,'M-110 -20 Q5 -113 112 -23 Q-3 80 -110 -20 Z',c,4);
  for(const r of [43,58,63])disc(g,r,c,3);
  for(let i=0;i<2;i++){
    g.scale(-1,1);
    path(g,'M119 -49 C162 -124 253 -64 236 19 Q279 66 245 133 Q195 169 144 126 C127 110 136 73 157 50 Q106 27 119 -49 M68 94 Q116 111 134 181 Q89 207 35 186 L23 121 M151 47 Q201 6 240 22 M170 129 L168 104 M199 139 L197 109',c,4);
  }
  g.restore();
  g.font='23px Georgia';g.fillStyle='#f1fcff';g.fillText('I.   Quicksilver',59,745);
  path(g,'M48 686 H710 M47 797 H699 M349 689V932','#b9e3f6',2);
  for(let i=0;i<4;i++) {
    g.save();g.translate(395+i*85,748);disc(g,31,'#cfedf7',2);disc(g,12+i*4,'#cfedf7',2);g.restore();
  }
  g.font='italic 24px Georgia';g.fillText('Keep the little spark.',63,861);
  g.font='22px Georgia';g.fillText('M.    /    SERIES 04',393,859);
  const fade=g.createLinearGradient(0,0,w,0);fade.addColorStop(0,'#0004');fade.addColorStop(.45,'#bdf4ff16');fade.addColorStop(.495,'#ffffff15');fade.addColorStop(.502,'#19314c40');fade.addColorStop(1,'#0002');
  g.fillStyle=fade;g.fillRect(0,0,w,h);
}

export function worktop(group,B) {
  const gold=0xeab257, burn=0x7c3e21;
  const face=new Mesh(new CircleGeometry(3.54,96).rotateX(-PI/2),new MeshStandardMaterial({map:parchment(1024,1024,seal),roughness:.41,metalness:.24}));
  face.position.set(0,.018,7);face.receiveShadow=true;group.add(face);
  for(const [r,rim,tint] of [[3.54,.062,gold],[3.67,.035,burn],[3.76,.02,gold],[2.94,.019,gold],[1.43,.018,gold]])
    B.torus(0,.04,7,r,rim,tint,{m:'metal',rx:PI/2,n:80,n2:6,ao:false});
  for(let j=0;j<12;j++){
    const a=(j+.5)*TAU/12;
    B.cyl(3.625*sin(a),.025,7+3.625*cos(a),.055,.05,.046,gold,{m:'metal',n:8,ao:false});
  }
  const paper=new Mesh(new PlaneGeometry(5.8,7.5).rotateX(-PI/2),new MeshStandardMaterial({map:parchment(768,992,plans),roughness:.93}));
  paper.position.set(-7.35,.055,5.6);paper.rotation.y=-.24; paper.receiveShadow=true;group.add(paper);
  B.box(-7.45,.01,5.72,5.89,.024,7.7,0xffdfa6,{m:'matte',r:0,ry:-.195});
  // Low-profile brass dividers, a wooden drafting pencil and washers.
  const tool=B.part(6.85,.09,5.9); tool.g.rotation.y=-.41;
  for(const side of [-1,1]){
    const arm=tool.part(); arm.g.rotation.y=side*.33;
    arm.box(0,0,0,.21,.16,5,gold,{m:'metal',r:.04});
    arm.box(0,.152,0,.115,.015,3.72,0x15635c,{m:'gloss',r:0});
    for(let i=0;i<16;i++)arm.box(0,.171,-1.65+i*.208,i%4?.054:.095,.011,.018,0xffd486,{m:'metal',r:0});
    arm.cone(0,.08,-2.49,.096,.88,side<0?0x394355:0xf9cc84,{m:'metal',rx:-PI/2,n:8});
    arm.cyl(0,.167,2.16,.13,.12,.05,gold,{m:'metal',n:10});
  }
  for(const [r,y,t] of [[.56,.12,burn],[.44,.19,gold],[.3,.232,0x24565c],[.15,.275,gold]])
    tool.cyl(0,y,2.2,r,r,.047,t,{m:'metal',n:24});
  const pencil=B.part(-5.84,.142,5.1);pencil.g.rotation.y=2.58;
  pencil.cyl(0,0,-2.35,.13,.13,4.7,0xde632b,{m:'gloss',n:6,rx:PI/2});
  pencil.cone(0,0,2.35,.13,.54,0xffd294,{m:'wood',rx:PI/2,n:6});
  pencil.cone(0,0,2.86,.036,.169,0x343645,{m:'matte',rx:PI/2,n:6});
  pencil.cyl(0,0,-2.7,.14,.14,.38,gold,{m:'metal',rx:PI/2,n:12});
  for(const [x,z,r] of [[4.7,7,.32],[5.11,7.95,.47],[6.01,7.38,.35],[-4.45,8.4,.39]]){
    B.torus(x,.071,z,r,.07,gold,{m:'metal',rx:PI/2,n:30,n2:6,ao:false});
    B.torus(x,.05,z,r+.1,.035,burn,{m:'metal',rx:PI/2,n:30,n2:5});
    for(let k=0;k<12;k++) B.box(x+sin(TAU*k/12)*(r+.11),.014,z+cos(TAU*k/12)*(r+.11),.107,.087,.14,gold,{m:'metal',ry:TAU*k/12,r:0});
  }
}
// The long mullions, reflected sky and pools of honey light are baked
// once into the wood's finish rather than adding a light for every model.
export function stain(mat,marks,upper=false) {
  const h=upper?19:78, top=upper?85:64;
  const veil=parchment(1536,upper?320:1302,(g,W,H)=>{
    g.save();g.scale(W/92,H/h);g.translate(46,top);
    g.fillStyle=upper?'#b39d96':'#9587a1';g.fillRect(-46,-top,92,h);
    const glow=(x,s,R,c,b)=>{
      const a=g.createRadialGradient(x,-s,0,x,-s,R);a.addColorStop(0,c);a.addColorStop(.72,b);a.addColorStop(1,'#0000');
      g.fillStyle=a;g.fillRect(x-R,-s-R,2*R,2*R);
    };
    if(!upper){
      glow(-21,17,46,'#ffebcc','#ffddb05d');
      glow(27,18,29,'#ffdf82','#ffb45655');
      glow(2,-5,17,'#ffe0a8','#edd6be72');
      glow(8,61,11,'#ffc96caa','#ff9e4a32');
      g.save();g.transform(1,-.38,0,1,-46,4);
      g.shadowColor='#ffe5c18c';g.shadowBlur=26;
      for(let i=0;i<5;i++)for(let j=0;j<3;j++) {
        g.fillStyle='rgba(255,235,191,'+(.63-j*.14)+')';g.fillRect(j*22,-8-i*9,20,7.8);
      }
      g.restore();
    }else{glow(0,70,36,'#f6bc98','#ebb47272');}
    // Contact at the bases, including the tools beside the spawn.
    for(const w of WORLDS) if((w.n>6)===upper){
      glow(w.x+1,w.s+1.1,10,'#251825d9','#281521a0');
      glow(w.x,w.s,7.84,'#160f1dff','#1e1024d0');
      glow(w.mx,w.ms,2,'#201424a1','#411c287e');
    }
    if(!upper)for(const d of DECKS) if(d.y>0&&d.s<64)glow(d.x+.35,d.s+.55,(d.r||d.w*.6)*1.65,'#311727fa','#30172977');
    if(!upper)glow(0,-7,4.28,'#0c0f23d6','#1a1726bb');
    for (const line of channels) if((line[0].y>0)===upper){
      g.beginPath();line.forEach((p,i)=>i?g.lineTo(p.x,p.z):g.moveTo(p.x,p.z));
      g.lineWidth=line.id===0?4.3:2.55;g.lineCap='round';g.strokeStyle='#24152688';g.stroke();
    }
    g.restore();
  });
  mat.userData.veil=veil; mat.userData.ink=marks;
  mat.onBeforeCompile=s=>{
    s.uniforms.uLightMap={value:veil};
    if(marks)s.uniforms.uPrint={value:marks};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vBoard;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvBoard=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vBoard;uniform sampler2D uLightMap;${marks?'uniform sampler2D uPrint;':''}`)
      .replace('#include <map_fragment>',`#include <map_fragment>
vec3 pool=texture2D(uLightMap,vBoard).rgb;
float grain=diffuseColor.r;
diffuseColor.rgb*=vec3(.41,.38,.47)+pool*vec3(1.14,1.09,1.17);
${marks?'vec4 stamp=texture2D(uPrint,vBoard); diffuseColor.rgb=mix(diffuseColor.rgb,stamp.rgb,stamp.a);':''}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(.59-grain*.44-pool.r*.14,.27,.62);`);
  };
  mat.customProgramCacheKey=()=>marks?'worktable':'walnut-shelf';
  return mat;
}

export function shadow(group) {
  const map=parchment(96,96,g=>{
    const k=g.createRadialGradient(48,48,0,48,48,48);
    k.addColorStop(0,'#10091efa');k.addColorStop(.4,'#160f23b8');k.addColorStop(.72,'#100b1848');k.addColorStop(1,'#10061800');
    g.fillStyle=k;g.fillRect(0,0,96,96);
  });
  const material=new MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new Mesh(new PlaneGeometry(2.7,1.75).rotateX(-PI/2),material);
  mesh.renderOrder=4;group.add(mesh);
  return {mesh,place(p,x,y,s){
    const height=p.ground?.y ?? p.surface(x,s,0)?.y;
    const air=y-height;
    mesh.visible=!p.ride&&air<5&&air>-.2;
    if(!mesh.visible)return;
    const w=1+.08*air;
    mesh.scale.set(w,1,w); mesh.position.set(x+.035,height+.12,-s+.035);
    material.opacity=clamp(.82-air*.145);
  }};
}

// The alloy has a crowned surface and a contact line against each copper lip.
// A single render supplies a half-size linear colour buffer. Reproject the
// previous one onto the far workshop and use the studio probe off screen.
export function quicksilver(env) {
  const clock={value:0}, kiln={value:new Vector4()}, motion={value:new Vector3()}, bed={value:bedField(channels)};
  const previous={value:null}, project={value:new Matrix4()}, weight={value:0};
  const mat=new MeshStandardMaterial({color:0xbdd3eb,roughness:.132,metalness:1,envMap:env,envMapIntensity:.39});
  mat.addEventListener('dispose',()=>bed.value.dispose());
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{riverTime:clock,kilnPos:kiln,bedField:bed,travel:motion,oldImage:previous,oldClip:project,hasImage:weight});
    const shared=`
uniform sampler2D bedField;
vec3 slopeAt(vec3 p){
  vec2 texel=vec2(p.x+40.,mix(8.,14.,step(8.,p.y))-p.z)/vec2(80.,96.);
  return (texture2D(bedField,texel).rgb*255.-vec3(128.,128.,0.))/vec3(80.,80.,160.);
}
varying vec3 runRel;
varying vec3 pool;
uniform vec3 travel;
uniform float riverTime;
`;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
${shared}
uniform vec4 kilnPos;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
vec2 rel=position.xz-kilnPos.xy;
runRel=vec3(rel,kilnPos.z*step(abs(position.y-kilnPos.w),1.));
float rim=pow(min(1.,slopeAt(position).z),4.);
float dome=(1.-rim)*(.043+.009*sin(position.z*1.8+riverTime*2.3)+.004*sin(4.6*position.x-4.1*riverTime));
float wake=exp(-dot(rel,rel)*.57)*runRel.z;
transformed.y+=dome + wake*.048*sin(6.*length(rel)-riverTime*9.);
pool=transformed;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
${shared}
uniform sampler2D oldImage;
uniform mat4 oldClip;
uniform float hasImage;
float mercuryBand(float v,float radius,float w){return 1.-smoothstep(radius,radius+w,abs(v));}
vec3 workshopLight(vec3 R,vec3 P) {
  // Long bright mullions, deep blue enamel, warm timber and brass.
  float sky=smoothstep(-.2,.76,R.y);
  vec3 col=mix(vec3(.036,.023,.027),vec3(.041,.092,.178),sky);
  float windowX=R.x+.31*R.z+P.x*.005;
  float window=mercuryBand(windowX+.36,.11,.037)*smoothstep(.03,.22,R.y);
  float muntin=mercuryBand(windowX+.365,.014,.014)+mercuryBand(R.y-.55,.010,.012);
  col+=vec3(1.26,1.67,2.32)*window*(1.-.86*min(muntin,1.));
  col+=vec3(1.67,1.92,2.25)*mercuryBand(windowX-.22,.024,.017)*smoothstep(.08,.4,R.y);
  col+=vec3(.13,.22,.37)*mercuryBand(R.y-.24-.09*R.z,.066,.063);
  col+=vec3(1.05,.421,.14)*mercuryBand(R.x-.71+.12*R.y,.055,.065);
  col+=vec3(.47,.17,.035)*mercuryBand(R.y+.12,.054,.043);
  col*=1.-.76*mercuryBand(windowX-.035,.066,.05);
  col+=vec3(.48,.73,1.02)*mercuryBand(windowX+.108+.19*R.y,.018,.022);
  // A reflected ray points to the last shaded image of the display wall.
  // Keep the ray above the bench so the metal never samples its own trail.
  float dist=min(58.,max(7.,(-65.6-P.z)/min(-.01,R.z)));
  vec4 hit=oldClip*vec4(P+R*dist,1.);
  vec2 uv=hit.xy/max(.001,hit.w)*.5+.5;
  float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  float fit=hasImage*smoothstep(.0,.13,border)*smoothstep(.095,.35,R.y)*step(.1,hit.w);
  vec3 reflected=texture2D(oldImage,clamp(uv,.002,.998)).rgb;
  return col+fit*(min(reflected,vec3(2.))*.63-col*.42);
}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec3 field=slopeAt(pool);
float u=clamp(field.z,0.,1.);
float t=riverTime;
vec2 q=pool.xz;
float a=sin(dot(q,vec2(.93,-1.32))-t*1.67);
float b=cos(dot(q,vec2(2.32,1.65))+t*2.09-.6*a);
float c=sin(dot(q,vec2(5.68,-3.74))-t*4.13+1.6*b);
vec2 gradient=field.xy*(.314+.59*u*u*u*u)+vec2(.084*a+.029*b+.012*c,.043*a-.05*b+.016*c);
float along=dot(runRel.xy,travel.xy),side=dot(runRel.xy,vec2(travel.y,-travel.x));
float lor=length(runRel.xy);
float pressure=runRel.z*exp(-lor*1.23);
float crest=abs(side)+along*.29-.34;
float wake=travel.z*exp(-abs(crest)*5.4)*exp(-abs(along)*.57)*smoothstep(-.54,.12,-along);
gradient+=pressure*.65*runRel.xy + vec2(travel.y,-travel.x)*sign(side)*wake*.38;
vec3 N=normalize(vec3(gradient.x,1.,gradient.y));
normal=normalize((viewMatrix*vec4(N,0.)).xyz);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
vec3 eye=normalize(cameraPosition-pool);
vec3 reflected=reflect(-eye,N);
float edge=pow(abs(u),12.);
float grazing=pow(1.-clamp(dot(N,eye),0.,1.),5.);
vec3 mirror=workshopLight(reflected,pool);
float contact=mercuryBand(abs(u)-.962,.009,.023);
float flash=pow(max(0.,dot(reflected,normalize(vec3(-.5,.63,-.48)))),128.);
totalEmissiveRadiance+=mirror*(.47+.20*grazing)+vec3(3.6,3.35,3.)*flash+
 vec3(.97,.68,.36)*(contact*.46+edge*.11)+vec3(.55,.81,1.)*(wake*.34+pressure*.18);`);
  };
  mat.customProgramCacheKey=()=> 'workshop-mercury-1';
  // A handful of actual detached globules follow the path of the runner.
  const beads=new InstancedMesh(new SphereGeometry(1,8,5),new MeshStandardMaterial({
    color:0xc7dbf6,metalness:.98,roughness:.13,envMap:env,envMapIntensity:.93}),16);
  const dummy=new Object3D();
  beads.frustumCulled=false;beads.visible=false;beads.name='Liquid wake';
  return {mat,clock,beads,capture(camera,buffer){
    previous.value=buffer.texture;
    project.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    weight.value=1;
  },track(p){
    kiln.value.set(p.x,-p.s,p.flowing?1:0,p.y);
    const speed=Math.max(.01,Math.hypot(p.vx,p.vs));
    motion.value.set(p.vx/speed,-p.vs/speed,p.flowing?Math.min(1,speed/10):0);
    if(p.mode!=='run')weight.value=0;
    const v=motion.value;
    beads.visible=!!(v.z>.25 && !p.calm && p.mode==='run' && p.ground);
    if(beads.visible)for(let i=0;i<beads.count;i++){
      const age=(p.t*(2.3+(i%5)*.21)+.618*i)%1, arc=4*age*(1-age);
      const side=(i%2?1:-1)*(.23+age*(.32+.045*(i%6)));
      const back=.28+age*1.72, r=(.025+(i%4)*.013)*Math.sqrt(arc)*v.z;
      dummy.position.set(p.x+v.y*side-v.x*back,p.y+.072+arc*(.072+.027*(i%7)),-p.s-v.x*side-v.y*back);
      dummy.scale.set(r,r*(1.22-.46*age),r);dummy.updateMatrix();beads.setMatrixAt(i,dummy.matrix);
      if(i===beads.count-1)beads.instanceMatrix.needsUpdate=true;
    }
  }};
}
