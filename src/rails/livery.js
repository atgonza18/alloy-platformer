// The express shares a single atlas across both trains, including the turntable.
// UVs occupy the paint channel on inlays so they batch with their host carriage.
import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, PlaneGeometry } from '../lib.js';
import { S, cyl, hoop, moved, lantern, tint } from './things.js';

const { PI, sin, cos, min, max, abs, hypot } = Math, TAU = PI * 2;
const prints = {
  wings:[0,0,1024,496], clock:[0,506,512,512], post:[516,516,504,144],
  green:[516,682,504,144], red:[516,848,504,144], floor:[0,1024,1024,1024]
};
export function inlay(id, w, h) {
  const g = tint(new PlaneGeometry(w, h), { tone:[0,0,1], kind: id === 'floor' ? 22 : 21 });
  const [x,y,W,H] = prints[id], {uv,color} = g.attributes;
  for (let i=0;i<4;i++) color.setXYZ(i, (x + W*uv.getX(i))/1024, 1-(y + H*(1-uv.getY(i)))/2048, 1);
  return g;
}

function enamel(touch) {
  const cv = document.createElement('canvas'), f = touch ? .5 : 1;
  cv.width = 1024*f; cv.height = 2048*f;
  const c = cv.getContext('2d');
  c.scale(f,f); c.textAlign='center'; c.textBaseline='middle'; c.lineJoin='round';
  const gold = '#efbe6e', ivory = '#fff1be', umber = '#824527', ink = '#102538', wine = '#8d2730', jade = '#0a4e50';
  function gradient(y,h,colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((t,i)=>g.addColorStop(i/(colors.length-1),t));
    return g;
  }
  function finish(t,s,w) { if(t) {c.fillStyle=t;c.fill();} if(s) {c.strokeStyle=s;c.lineWidth=w;c.stroke();} }
  function circle(r,t,s,w,x=0,y=0){c.beginPath();c.arc(x,y,r,0,TAU);finish(t,s,w);}
  function poly(a,t,s,w){c.beginPath();for(let i=0;i<a.length;i+=2) c.lineTo(a[i],a[i+1]); c.closePath();finish(t,s,w);}
  function text(t,x,y,sz,color,width){c.font='bold '+sz+'px Georgia, serif';c.fillStyle=color;c.fillText(t,x,y,width);}
  function repeat(n,fn){c.save();for(let i=0;i<n;i++){fn(i);c.rotate(TAU/n);}c.restore();}
  function mirror(fn){c.save();fn();c.scale(-1,1);fn();c.restore();}
  function tick(r,l,w,t){c.fillStyle=t;c.fillRect(-w/2,-r,w,l);}
  function pin(x,y,r){circle(r,umber,ink,1,x,y);circle(r*.74,gold,null,0,x,y-r*.16);circle(r*.37,ivory,null,0,x-r*.22,y-r*.35);}
  function gleam(x,y,R,t){poly([x,y-R,x+R*.24,y-R*.2,x+R*.76,y,x+R*.24,y+R*.2,x,y+R,x-R*.24,y+R*.2,x-R*.76,y,x-R*.24,y-R*.2],t);}
  // A twin-rail sunrise framed by a pair of swept feather wings.
  c.save(); c.translate(512,244);
  const brass=gradient(-238,476,[umber,ivory,gold,'#a66435',gold,ivory,umber]);
  mirror(()=>{
    for(let i=0;i<5;i++){
      const y=-114+i*49, end=496-i*45;
      poly([128,y+6,end,y-37,end-38,y+11,132,y+40],brass,ink,8);
      poly([157,y+11,end-18,y-27,end-29,y-14],ivory);
    }
  });
  circle(234,brass,ink,6);circle(216,ink,umber,4);circle(202,null,gold,4);
  repeat(72,i=>tick(211,i%3?5:10,i%3?3:6,gold));
  circle(184,gradient(-174,360,[jade,ink,'#193f4f']),gold,4);
  repeat(40,()=>tick(174,97,5,'#30585a'));
  circle(97,gradient(-122,166,[ivory,gold,'#cb5235']),gold,5,0,-31);
  poly([-180,9,-109,-64,-75,-41,0,-146,76,-40,121,-80,179,7,115,117,-114,118],ink,ivory,6);
  poly([-88,-18,0,-146,77,-37,16,-81,36,-40,-11,-81,-32,-59,-9,-100],ivory);
  mirror(()=>{poly([9,2,66,2,121,131,86,156],gold); gleam(148,-84,16,ivory);});
  poly([-222,26,-171,31,-129,20,130,20,171,31,222,26,206,73,221,122,123,109,-118,109,-221,122,-206,73],wine,gold,6);
  text('TWINRAIL',0,73,68,ivory,368);
  text('E X P R E S S',0,143,26,ivory,204);
  gleam(0,168,15,gold);
  c.restore();
  // Carriage timepiece with a railway minute track and sweeping red second hand.
  c.save();c.translate(256,762);
  circle(248,gradient(-240,482,[ivory,umber,gold,ivory]),ink,6);circle(228,ink,umber,5);
  repeat(60,i=>tick(219,i%5?11:27,i%5?3:9,i%5?ivory:gold));
  circle(184,gradient(-172,342,['#e9b777','#fff4cc','#f3cd88']),gold,3);
  circle(104,null,'#bd8555',2);
  for(let i=1;i<=12;i++){let a=TAU*i/12;text(String(i),143*sin(a),3-143*cos(a),49,ink,75);}
  text('T · R',0,53,24,umber,90);
  for(const [a,r,w] of [[-0.95,117,24],[1.05,168,15],[3.43,182,5]]){
    c.save();c.rotate(a);poly([0,-r,w*.53,-r*.65,w*.25,31,0,43,-w*.25,31,-w*.53,-r*.65],w<6?wine:ink);c.restore();
  }
  circle(17,wine,ink,4);circle(8,gold);c.restore();
  for(const [id,label,t] of [['post','ALPINE POST',jade],['green','№  09   •   PINE',jade],['red','№  11   •   RUBY',wine]]){
    const [x,y,W,H]=prints[id];c.save();c.translate(x+W/2,y+H/2);
    poly([-246,-39,-215,-65,215,-65,246,-39,246,39,215,65,-215,65,-246,39],t,gold,8);
    mirror(()=>pin(224,0,9));gleam(0,49,8,ivory);gleam(0,-49,8,ivory);
    for(let y of [-49,49]){c.fillStyle=gold;c.fillRect(-192,y,176,3);c.fillRect(16,y,176,3);}
    text(label,0,3,55,ivory,403);c.restore();
  }
  // Burnished outer race, parquet plates, minute markers, and the Aftercast seal.
  c.save(); c.translate(512,1536);
  circle(511,ink);
  repeat(36,i=>{
    const rad=TAU/72, plate=['#735444','#735040','#865c44','#795749'][i%4];
    for(const [ri,ro,col] of [[35,198,'#43393c'],[199,359,plate],[360,448,'#34505a']]){
      c.beginPath();c.arc(0,0,ro,-rad,rad);c.arc(0,0,ri,rad,-rad,true);c.closePath();finish(col,'#241f2d',1.7);
    }
    for(let j=0;j<7;j++){
      const y=(j-3)*4.5;c.fillStyle='rgba(18,20,23,.13)';c.fillRect(207,y,133+(i*17+j*3)%14,1.3);
    }
    pin(429,0,4);pin(215,0,3);
  });
  for(const r of [122,177,193,202,351,356,363,441,450,483,496])circle(r,null,r%2?gold:'#c28848',r===193||r===450?5:2);
  repeat(120,i=>tick(480,i%10===0?26:i%2?9:15,i%10===0?6:2.5,i%10===0?ivory:'#dca66c'));
  repeat(12,i=>{poly([0,-439,13,-408,0,-371,-13,-408],i%3?'#bf834e':'#c4efea',ink,3);});
  circle(163,'#223244','#ab865c',3);circle(129,'#1c4047','#a07749',3);
  repeat(60,i=>tick(156,i%5?7:18,i%5?2:5,'#b69362'));
  repeat(2,()=>{
    poly([-67,-80,67,-80,56,-51,14,0,-14,0,-56,-51],ink,'#d0a36a',7);
    poly([-48,-60,48,-60,0,0],'#73b6bc');
    poly([-92,-89,92,-89,67,-76,-67,-76],gold);
    c.beginPath();c.moveTo(62,-66);c.bezierCurveTo(123,-32,105,23,54,38);c.bezierCurveTo(89,17,81,-25,62,-66);finish('#e3c38a');
  });
  gleam(0,0,23,ivory);c.restore();
  const tex=new CanvasTexture(cv);tex.anisotropy=4;return tex;
}

// Mipmapped rivets and rolled panel seams replace hundreds of tiny spheres.
// RGB stores contact shading and the X/Z surface slope. A selects exposed brass.
function pressedTin() {
  const n=256, data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i+.5-n/2, y=j+.5-n/2, u=abs(x), v=abs(y), d=min(u*.6,v), k=(i+j*n)*4;
    const dx=(i+.5)%128-64, dz=v-14, r=hypot(dx,dz);
    const rib = d<3 ? .44 : d<5 ? -.43 : d<8 ? -.14 : 0;
    const ball = r<5 ? .75 : r<6 ? -1 : r<8 ? .3 : 0;
    const nx=(u*.6<v?rib*Math.sign(x):0)+ball*dx/6;
    const nz=((u*.6>=v?rib:0)+ball*dz/6)*Math.sign(y);
    const patina=sin(.12*i)*sin(.4*j)*4+sin(7*i)*3+sin(i*1325+j*195.51)*6;
    data[k]=min(255,(r<5?230:r<7?72:d<2?176:d<4?113:d<8?137:183)+patina);
    data[k+1]=128+min(125,max(-125,nx*110));data[k+2]=128+min(125,max(-125,nz*110));
    data[k+3]=r<5?245:d<1.5?36:0;
  }
  const t=new DataTexture(data,n,n); t.wrapS=t.wrapT=RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=2;t.needsUpdate=true;return t;
}

const embossed=`
uniform sampler2D uInk, uPress;
void stuff(vec3 fin, vec3 lp, vec3 ln){
  if(fin.z>22.5){
    // Split anthracite faces and small copper inclusions. Break up the black
    // silhouette of the hoppers, including in the unlit mouth of the tunnel.
    vec2 uv=face(lp,ln)*2.36;
    vec4 grain=texture2D(uGrain,uv*.36);
    vec2 cell=uv+vec2(uv.y*.37,uv.x*-.24)+.26*grain.gb;
    vec2 f=fract(cell)-.5;
    float h=hash2(floor(cell)), faceLight=hash2(floor(cell)+3.);
    float seam=abs(f.x)+abs(f.y*1.1-.1);
    float edge=1.-smoothstep(.55,.85,seam);
    vec3 rock=mix(vec3(.034,.038,.048),vec3(.093,.112,.141),h);
    alb=rock*(.54+.46*edge)*(.58+grain.r*.86);
    rough=.35+.22*faceLight;
    metal=.4; coat=.43;
    float dust=max(0.,1.-length(vWP-cameraPosition)*.025);
    vec2 facets=vec2(h-.5,faceLight-.5)*.70+(grain.gb-.5)*.20;
    Nb=normalize(Ng+lift(facets*dust,Ng));
    glow=rock*.37+vec3(.63,.21,.036)*smoothstep(.90,.98,h)*(1.-edge)*grain.r;
    return;
  }
  if(fin.z>20.5){
    vec4 ink=texture2D(uInk,alb.rg); if(ink.a<.38)discard;
    vec4 grain=texture2D(uGrain,lp.xz*vec2(1.6,.16));
    float gold=smoothstep(.08,.38,ink.r-ink.b);
    alb=ink.rgb*ink.rgb*(.72+.36*grain.r);
    if(fin.z>21.5) {
      alb*=.77+.37*grain.a; metal=.25+.24*gold;rough=.47-.16*gold;
      Nb=normalize(Ng+vec3(grain.g-.5,0.,grain.b-.5)*.15); coat=.38;
    } else {
      glow=alb*.12;metal=.14+.5*gold;rough=.30;coat=.64;
    }
    return;
  }
  if(fin.z>19.5){
    vec2 uv=lp.xz/vec2(3.84,3.2)+vec2(0.,.09);
    vec4 panel=texture2D(uPress,uv);
    vec4 grain=texture2D(uGrain,lp.xz*vec2(.48,.094));
    vec4 cl=texture2D(uGrain,lp.xz*.15);
    float wet=smoothstep(.4,.71,grain.r*.73+cl.r*.27);
    vec2 slope=(panel.gb-.502)*1.75+(grain.gb-.5)*.056+(cl.gb-.5)*.043;
    if(Ng.y>.9)Nb=normalize(Ng+vec3(slope.x,0.,slope.y));
    alb=mix(alb*vec3(.83,.94,1.03),vec3(.91,.51,.16),panel.a)*(panel.r*1.34)*(.75+cl.a*.52);
    rough=.34-.19*wet;metal=.14+.49*panel.a;coat=.58+.58*wet;
    float edge=smoothstep(3.15,5.4,abs(abs(vWP.x)-9.));
    float ice=smoothstep(.68,.88,grain.r*.29+cl.r*.35+edge*.43);
    white=ice*.72*max(0.,Ng.y);coat*=1.-white;
    return;
  }
`;
export function makeLivery(touch) {
  const uInk={value:enamel(touch)}, uPress={value:pressedTin()};
  return {
    dress(m){
      const old=m.onBeforeCompile, key=m.customProgramCacheKey;
      m.onBeforeCompile=function(shader,r){
        old.call(this,shader,r);
        Object.assign(shader.uniforms,{uInk,uPress});
        shader.fragmentShader=shader.fragmentShader.replace('void stuff(vec3 fin, vec3 lp, vec3 ln){',embossed);
      };
      m.customProgramCacheKey=function(){return key.call(this)+'-enamel';};
      return m;
    },
    uInk,
    dispose(){uInk.value.dispose();uPress.value.dispose();}
  };
}

export function turntable(d,w) {
  const r=w/2, G=[
    cyl(0,-.12,0,r,r,.24,S.navy,72),cyl(0,-.75,0,r*.98,r*.92,1,S.cherry,64),
    inlay('floor',w,w).rotateX(-PI/2).translate(0,.016,0),
    moved(hoop(r-.12,.13,S.gold,88,6),0,0,0,0,PI/2),
    moved(hoop(r-.54,.043,S.brass,88,4),0,-.02,0,0,PI/2)
  ];
  for(let i=0;i<24;i++){
    const x=sin(i*TAU/24)*(r-.33), z=cos(i*TAU/24)*(r-.33);
    G.push(cyl(x,-.32,z,.21,.30,.7,S.gold,8));
    if(i%2) G.push(cyl(x,.09,z,.24,.28,.12,S.iron,8),...lantern(x,.14,z,S.brass,S.bulb));
    else G.push(cyl(x,.08,z,.18,.23,.1,S.brass,10),cyl(x,.14,z,.12,.12,.03,S.bulb,10));
  }
  return G;
}
