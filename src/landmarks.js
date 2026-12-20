// Handmade details for the three routes. Send every fixed part through the
// world's material/cell batches so they share draws with the surrounding set.
import * as T from 'three';
import { FinishTile, topFinish, flutes } from './surfaces.js';

export function addLandmarks({W, put, halo, C, tube, TAU, touch}) {
  const ink=C(.022,.034,.082), gun=C(.068,.125,.20), bronze=C(.52,.19,.031);
  const gold=C(1,.52,.105), pearl=C(.97,.865,.59), ice=C(.065,1.64,2.24);
  const flame=C(3.2,.45,.04), rose=C(1.85,.055,.36), jade=C(.015,.168,.164);
  const box=(kind,c,x,y,z,w,h,d,rz=0,ry=0)=>put(kind,new T.BoxGeometry(w,h,d).rotateZ(rz).rotateY(ry).translate(x,y,z),c);
  const drum=(kind,c,x,y,z,rt,rb,h,n=12,wraps=0,rows=1)=>{
    const g=new T.CylinderGeometry(rt,rb,h,n).translate(x,y,z);
    put(kind,wraps ? flutes(g,wraps,rows) : g,c);
  };
  const hoop=(kind,c,x,y,z,r,b,arc=TAU,a=0,rx=0)=>put(kind,new T.TorusGeometry(r,b,6,Math.ceil(38*arc/TAU),arc).rotateZ(a).rotateX(rx).translate(x,y,z),c);
  const gem=(kind,c,x,y,z,w,h,d)=>put(kind,new T.OctahedronGeometry().scale(w,h,d).translate(x,y,z),c);
  const sides=[-1,1];

  // Four-point stars echo the signature on the ball and the gateways.
  function northStar(x,y,z,r) {
    const s=new T.Shape();
    for(let i=0;i<8;i++){
      const k=i%2 ? .23 : 1, a=i*TAU/8;
      s[i?'lineTo':'moveTo'](Math.cos(a)*r*k,Math.sin(a)*r*k*1.27);
    }
    s.closePath();
    put('glow',new T.ShapeGeometry(s).translate(x,y,z),C(3.8,2.1,.53));
    hoop('brass',gold,x,y,z-.05,r*.74,r*.055);
    halo(x,y,z,pearl,1.2);
  }

  // Individual stepping stones leave a clear silhouette within the meadow.
  function path(ax,az,bx,bz,y,count,colour) {
    W.noGrass.push({seg:[ax,az,bx,bz],y,r1:1.08});
    for(let i=0;i<count;i++){
      const t=(i+.5)/count, z=az+(bz-az)*t, x=ax+(bx-ax)*t+.13*Math.sin(i*2.8);
      const size=.82+.11*Math.cos(i*5);
      const stone=new T.CylinderGeometry(size,size+.12,.082,7);
      topFinish(stone,FinishTile.SLATE,0,0,2*size,2*size);
      stone.scale(1.22,1,.66).rotateY(.22*Math.cos(i*3)).translate(x,y-.016,z);
      put('metal',stone,colour.clone().multiplyScalar(.96+.13*Math.sin(i*7)));
      if(i%3===1) for(const side of sides) gem('glow',ice,x+side*.91,y+.04,z,.046,.034,.098);
    }
  }

  // Four-petalled sunbells in little drifts, broken up by broad curled leaves.
  function meadow() {
    let seed=387;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const blooms=[C(1.82,.47,.075), C(1.54,.113,.39), C(.93,.66,1.14)];
    for(const {cx,cz,top,r,far,rect} of W.isles){
      if(far || rect || r<3.2) continue;
      for(let i=0;i<r*(touch?1.3:2.1);i++){
        const a=TAU*rand(),d=r*(.39+.52*rand()),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
        if(Math.abs(x-cx)<1.5 || (W.pond && Math.hypot(x-W.pond.x,z-W.pond.z)<3))continue;
        const colour=blooms[i%3];
        for(let j=0;j<3;j++){
          const xx=x+rand()*.55,zz=z+rand()*.55,h=.22+rand()*.24;
          gem('matte',jade,xx,top+h*.44,zz,.029,h*.64,.025);
          gem('glow',colour,xx,top+h,zz,.087,.069,.087);
          for(const s of sides) put('matte',new T.OctahedronGeometry().scale(.045,.16,.063)
            .rotateZ(s*.87).translate(xx-s*.085,top+.107,zz),C(.024,.37,.17));
        }
      }
    }
  }

  if(W.level===1) {
    // Observatory bridge. Slotted guards flank an inlaid navigation strip.
    for (const s of sides) northStar(s*3.82,3.11,11.7,.51);
    for(const s of sides) {
      box('metal',ink,s*1.76,.015,4.35,.69,.034,22.6);
      box('brass',gold,s*1.40,.032,4.35,.05,.035,22.6);
      box('glow',ice,s*1.98,.039,4.35,.033,.016,22.6);
      for(let i=-9;i<35;i++) box('metal',gun,s*1.71,.042,10.54-i*.5,.37,.035,.16,0,-s*.54);
      for(let z=15;z>-7;z-=3) {
        box('metal',ink,s*2.35,.35,z,.31,.74,.32);
        box('brass',gold,s*2.35,.74,z,.32,.06,.35);
        box('glow',s<0?rose:ice,s*2.35,.81,z,.156,.09,.19);
        if(z<10)box('glow',C(.19,.67,.78),s*.24,.023,z-1.33,.53,.012,.067,0,-s*.41);
      }
    }
    // A brass astrolabe frames the first landing. Broken outer hoops point
    // toward the spring pad without adding a collision above the lane.
    for(const [x,y,z,r] of [[0,.18,-5.95,3.68],[3.5,7,-47.25,2.35],[3.5,4.2,-199,3.18]]){
      for(const s of sides){
        const foot=x+s*r;
        drum('metal',ink,foot,y-.38,z,.45,.59,1.24,8);
        drum('brass',gold,foot,y+.18,z,.56,.56,.16,8);
        const a=s<0?1.84:-.32;
        hoop('metal',gun,x,y,z,r,.195,1.62,a);
        hoop('brass',gold,x,y,z,r+.195,.052,1.62,a);
        hoop('glow',s<0?rose:ice,x,y,z+.14,r-.116,.032,1.62,a);
        for(let j=0;j<11;j++){
          const t=.13+j*.107, R=r+.315;
          box('brass',gold,x+s*R*Math.cos(t),y+R*Math.sin(t),z,.1+(j%3===0 ? .28 : .1),.065,.15,s*t);
        }
        gem('glow',s<0?rose:ice,x+s*1.04,y+r+.135,z,.112,.43,.11);
      }
      northStar(x,y+r-.026,z+.18,.59);
    }
    path(0,-7.8,2.42,-26.2,0,15,C(.094,.152,.228));
    path(3.5,-60,3.5,-63.5,7,3,gun);
    // Pieces of an ancient orrery suspended beyond the floating gardens.
    for(const [x,y,z,r] of [[21,6,-29,10],[-24,9,-68,11],[26,10,-132,15],[-23,13,-213,13]]){
      hoop('brass',bronze,x,y,z,r,.54,4.9,.4);
      hoop('glow',ice,x,y,z+.46,r-.12,.078,4.9,.4);
      hoop('metal',gun,x,y,z,r*.87,.22,TAU,0,.88);
      gem('gem',C(.12,.62,.87),x,y,z,r*.18,r*.49,r*.18);
      for(let j=0;j<9;j++){
        const a=.56*j+.4;
        box('brass',gold,x+r*Math.cos(a),y+r*Math.sin(a),z,1.9,.62,1.4,a);
      }
    }
    meadow();
  } else if(W.level===2) {
    // Dark lacquer and gilt frets separate the hero from the brass base.
    for (const [r,c] of [[2.36,ink],[2.22,gold],[2.15,jade],[1.28,ink],[1.18,gun]]) {
      const plate=new T.CylinderGeometry(r,r,.011,48).translate(0,.077+(2.4-r)*.012,4.4);
      put('metal',topFinish(plate,FinishTile.DIAL,0,4.4,4.44,4.44),c);
    }
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      box('glow',i%3?gold:ice,1.96*Math.cos(a),.102,4.4+1.96*Math.sin(a),i%3?.115:.26,.012,.045,0,-a);
    }
    path(0,1.63,0,-8.8,0,9,C(.29,.225,.114));
    path(-.63,-.62,-4.18,-4.89,0,5,C(.29,.225,.114));
    // Bell towers in receding pairs, with long wind pennants and fluted eaves.
    for(const [x,y,z,s] of [[-11,1,-14,1],[13,3,-22,1.28],[-18,7,-52,1.3],[17,7,-78,1.05],[-14,11,-116,1.36],[23,18,-165,1.48],[-18,19,-206,1.5],[21,22,-271,1.4]]){
      drum('matte',C(.064,.138,.137),x,y-21,z,2.64*s,4*s,42,9);
      for(let j=0;j<3;j++){
        const h=y+j*3.03*s,r=(3.2-.47*j)*s;
        drum('metal',ink,x,h,z,r,r*.96,.49*s,8);
        drum('brass',gold,x,h+.22*s,z,r*1.01,r*1.01,.124*s,8);
        drum('metal',jade,x,h+.87*s,z,r*.43,r,1.22*s,8,4);
        for(const side of sides) {
          drum('metal',bronze,x+side*r*.47,h+2.13*s,z,.155*s,.215*s,2.64*s,8);
          if(j===0){
            box('matte',C(.79,.057,.02),x+side*r*.83,h-1.94*s,z,.54*s,3.64*s,.045);
            box('glow',gold,x+side*r*.83,h-3.45*s,z+.036,.54*s,.16*s,.025);
          }
        }
        drum('brass',gold,x,h+2.22*s,z,.34*s,.61*s,1.11*s);
        drum('glow',pearl,x,h+1.68*s,z,.56*s,.63*s,.083*s);
        halo(x,h+1.74*s,z,pearl,1.4);
      }
      drum('brass',gold,x,y+9.34*s,z,.06,1.54*s,1.14*s,8);
      gem('glow',pearl,x,y+10.31*s,z,.22*s,1.08*s,.22*s);
    }
    meadow();
  } else if(W.level===3) {
    // Twin bleed furnaces hung over the lava. Their cold enamel housings
    // frame the hot machinery. Keep the interactive burners visually clear.
    for(const [z,h] of [[-9,0],[-39,0],[-84,-2],[-134,-2],[-190,-5],[-240,23],[-305,24]]){
      for(const s of sides){
        const x=s*9;
        drum('metal',ink,x,h+1,z,2.38,2.98,13,12,3,4);
        drum('metal',gun,x,h+8.7,z,1.2,2.43,3.6,12,3);
        drum('metal',ink,x,h+21,z,1.15,1.25,23,12,2,6);
        drum('glow',flame,x,(h-18.67)/2,z,1.03,.67,h+7.67);
        for(let i=0;i<5;i++){
          drum('metal',bronze,x,h-4.8+i*3,z,3.02,3.02,.46);
          drum('glow',i===3?ice:flame,x,h-4.52+i*3,z,3,3,.115);
        }
        for(let i=0;i<9;i++){
          const a=i*TAU/9;
          box('glow',flame,x+2.68*Math.cos(a),h+.31,z+2.68*Math.sin(a),.19,3.85,.31,0,-a);
        }
        tube(s*8.5,h+2,z,s*3,h+8,z,.43,'metal',gun);
        tube(s*8.5,h+1.16,z,s*3,h+7.16,z,.08,'glow',ice);
        halo(x,h-5,z,flame,2);
      }
      box('metal',ink,0,h+8.15,z,17,1.2,.92);
      box('glow',flame,0,h+7.91,z+.48,15,.094,.1);
      hoop('brass',gold,0,h+8,z+.58,1.21,.17);
      northStar(0,h+8,z+.86,.91);
    }
    for(const s of sides){
      box('metal',ink,s*2.99,.012,.18,.81,.021,20.27);
      box('glow',ice,s*2.55,.025,.18,.062,.018,20.27);
      for(let i=0;i<32;i++)box('brass',gold,s*3.01,.032,10-i*.625,.54,.024,.22,0,-s*.54);
      for(const z of [-12,-17,-22]) box('glow',ice,s*.28,.025,z,.61,.015,.09,0,-s*.45);
    }
  }
}
