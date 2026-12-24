// Engraved faces and a sheet of patinated brass behind the models. All 26
// little drawers share a single atlas and a single draw call.
import {Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, BufferGeometry, BufferAttribute,
  Color, AdditiveBlending, Group, InstancedMesh, SphereGeometry, Object3D, Matrix4} from '../lib.js';
import {parchment,plate} from './craft.js';
import {along,forks,shelf,spine,lift} from './channels.js';
import {WORLDS} from './layout.js';
import {clamp,smooth,hash,mix} from './kit.js';
const {PI,sin,cos,abs,min,max}=Math;
const TAU=2*PI;
const labels=['Springs','Bobbins','Buckles','Nickel','Felt','Wicks','Pigment','Spindles','Brass','Wire','Petals','Keys','Tin','Lenses','Silk','Cobalt','Rivets','Pivots','Pins','Screws','Glass','Thread','Silver','Wax','Gears','Pearls'];
const patina=['#723c28','#304e4f','#573025','#784627','#432426','#6f3928'];
function face(g,n){
  const x=n%4*384,y=Math.floor(n/4)*236;
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,384,236);g.clip();
  const stain=g.createLinearGradient(0,0,0,236);
  stain.addColorStop(0,'#261b1b');stain.addColorStop(.17,patina[(n*7+1)%6]);stain.addColorStop(.62,patina[(n*7+1)%6]);stain.addColorStop(1,'#2a1820');
  plate(g,0,0,384,236,stain);
  for(let j=0;j<340;j++){
    const k=hash(n*363+j);
    plate(g,hash(j*1.4)*460-96,k*236,34+138*hash(j+9),hash(j+33)*2.1,j%3?'#0c0c1219':'#ffda8f16');
  }
  for(const [d,c] of [[6,'#100f14'],[9,'#ac7142'],[13,'#271613'],[22,'#ad7540'],[25,'#3d1e17']]){
    g.strokeStyle=c;g.lineWidth=2.2;g.strokeRect(d,d,384-2*d,236-2*d);
  }
  plate(g,93,38,198,70,'#190f0c',6);
  const gold=g.createLinearGradient(83,40,300,116);
  gold.addColorStop(0,'#a86b37');gold.addColorStop(.34,'#ffdb8b');gold.addColorStop(.66,'#90572c');gold.addColorStop(1,'#c98b40');
  plate(g,94,35,196,69,gold,5);plate(g,109,43,166,50,'#68351c',2);plate(g,112,46,160,44,'#f5d698',2);
  g.fillStyle='#4d2b1b';g.font='italic bold 31px Georgia';g.textAlign='center';g.fillText(labels[n],192,78,151);
  for(const u of [-1,1]){
    g.beginPath();g.arc(192+u*91,69,3,0,TAU);g.fill();
    g.strokeStyle=gold;g.lineWidth=3;g.beginPath();g.moveTo(192+u*38,145);g.lineTo(192+u*88,145);
    g.lineTo(192+u*102,130);g.lineTo(192+u*137,130);g.stroke();
    plate(g,192+u*138-3,126,7,7,gold);
  }
  const v=g.createRadialGradient(196,161,3,196,161,43);v.addColorStop(0,'#080615fc');v.addColorStop(1,'#10061300');
  plate(g,144,112,109,96,v);
  g.restore();
}
function gallery(g,w,h){
  const base=g.createLinearGradient(0,0,0,h);
  base.addColorStop(0,'#0c111d');base.addColorStop(.37,'#17313a');base.addColorStop(1,'#1e1a24');
  plate(g,0,0,w,h,base);
  const gold='#bf844d',cream='#ffe6a7';
  for(let i=0;i<2900;i++)plate(g,hash(i*7.1)*w,hash(i+373)*h,.4+1.5*hash(i+33),hash(1+i)*46,'#8175590c');
  for(let i=0;i<4;i++){
    g.save();g.translate((i+.5)*w/4,h*.74);
    const haze=g.createRadialGradient(0,0,3,0,0,264);
    haze.addColorStop(0,['#914a2699','#8f3655a0','#367595ac','#b348298a'][i]);
    haze.addColorStop(1,'#11263400');plate(g,-280,-298,560,450,haze);
    for(let j=0;j<34;j++){
      const x=hash(i*63+j)*488-244,y=hash(j+i*37)*248-247;
      g.fillStyle=j%7?'#e4bd707c':cream;
      g.beginPath();g.arc(x,y,j%7?.91:1.7,0,TAU);g.fill();
    }
    for(const [r,k] of [[191,2],[185,.8],[158,1.5],[152,.8],[144,.65]]){
      g.beginPath();g.arc(0,0,r,0,TAU);g.strokeStyle=gold;g.lineWidth=k;g.stroke();
    }
    for(let k=0;k<90;k++) {
      g.save();g.rotate(k*TAU/90);plate(g,-.7,-182,1.4,k%5?6:16,k%5?gold:cream);g.restore();
    }
    for(const a of [-1,1]){
      plate(g,a*252,-h,2,2*h,gold);plate(g,a*244,-h,1,2*h,gold);
      g.strokeStyle=gold;g.lineWidth=2;g.beginPath();
      g.arc(a*246,-167,46,a===1?PI*.5:0,a===1?PI:PI*.5);g.stroke();
      plate(g,a*218-4,-104,8,8,gold);
    }
    g.restore();
  }
}
export function cabinet(group,W){
  const gold=0xd69a4d;
  const P=[],UV=[], idx=[];
  let slot=0;
  for(const x of [-26,-20.5,-15,-9.5,-4,2,16,21.5,27])for(let row=0;row<3;row++){
    if(x===-4 && row===1)continue;
    const y=.6+row*3.35,z=-65.537,n=slot++;
    const u=n%4/4,v=1-Math.floor(n/4)/7;
    P.push(x-2.42,y+.06,z,x+2.42,y+.06,z,x+2.42,y+2.97,z,x-2.42,y+2.97,z);
    UV.push(u+.002,v-1/7+.002,u+.248,v-1/7+.002,u+.248,v-.002,u+.002,v-.002);
    idx.push(n*4,n*4+1,n*4+2,n*4,n*4+2,n*4+3);
    W.box(x,y,-65.72,5,3.05,.3,0x4d2920,{m:'wood',r:.09});
    W.torus(x,y+1.16,-65.49,.33,.055,gold,{m:'metal',n:16,n2:4});
    W.cyl(x,y+1.16,-65.47,.12,.23,.26,gold,{m:'metal',rx:PI/2,n:12});
    W.ball(x,y+1.16,-65.21,.24,gold,{m:'metal',n:10,sz:.75});
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(new Float32Array(P),3));
  geo.setAttribute('uv',new BufferAttribute(new Float32Array(UV),2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const drawerMap=parchment(1536,1652,(g)=>{for(let j=0;j<labels.length;j++)face(g,j);});
  const drawerMesh=new Mesh(geo,new MeshStandardMaterial({map:drawerMap,roughness:.56,metalness:.14}));
  drawerMesh.receiveShadow=true;group.add(drawerMesh);
  const panels=new Mesh(new PlaneGeometry(91,12),new MeshBasicMaterial({map:parchment(2048,270,gallery)}));
  panels.position.set(0,18.02,-85.52);group.add(panels);
  for (const y of [.4,10.57,11.2])W.box(0,y,-65.73,91,.083,.3,gold,{m:'metal',r:.022});
  for (const x of [-29,-23.27,-17.76,-12.26,-6.74,-1,4.84,13.27,18.75,24.26,29.73]){
    W.box(x,.37,-65.66,.133,10.1,.17,0x955731,{m:'metal',r:.056});
  }
  for(let i=0;i<121;i++)W.box((i-60)*.733,11.17,-65.721,.046,i%5?.138:.28,.086,0xe6af5e,{m:'metal',r:0});
}

// One travelling spark traces a useful fork. It physically demonstrates
// the two jumps to the shelf, then leads sideways to the chosen world.
export function guide(group){
  const count=17;
  const beads=new InstancedMesh(new SphereGeometry(1,8,6),new MeshBasicMaterial({color:new Color(3.5,.84,.062)}),count);
  beads.frustumCulled=false;beads.name='Guide spark';group.add(beads);
  const halo=new Mesh(new PlaneGeometry(1.26,1.26),new MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,map:parchment(96,96,g=>{
      const k=g.createRadialGradient(48,48,0,48,48,48);
      k.addColorStop(0,'#fff4bc');k.addColorStop(.19,'#ffa836bf');k.addColorStop(1,'#d96a0b00');
      g.fillStyle=k;g.fillRect(0,0,96,96);
    })
  }));
  group.add(halo);
  const m=new Matrix4(),out={};
  let number=0, distance=0, prevShelf=false;
  function trace(f,n,upper,d) {
    const w=WORLDS[n-1];
    if(!upper){
      const path=n>6?lift:forks[n-1];
      if(d<=path.start)return along(spine,d,f);
      d-=path.start;
      if(d<=path.total || n<=6)return along(path,d,f);
      const u=clamp((d-path.total)/20);
      f.x=9; f.s=61.5+5.6*u; f.y=1.7+u*(35.5-25.2*u);
      return f;
    }
    const start= n===10?13:n===7?-13:0;
    f.x=mix(start,w.mx,clamp(d/(abs(start-w.mx)||1)));
    f.s=67.1+1.4*clamp(d-abs(start-w.mx));
    f.y=12;
    return f;
  }
  function frame(p,dt,cam) {
    const upper=p.y>10 && p.s>64;
    let n=p.suggest;
    if(upper) n=n>=7?n:WORLDS.slice(6).reduce((a,b)=>abs(p.x-a.mx)<abs(p.x-b.mx)?a:b).n;
    else if(p.s>46) n=10;
    else if(!n|| (n<7 && p.s>WORLDS[n-1].ms+2)) n=p.s<14?3:p.s<34?5:10;
    const ok=p.mode==='run' && !p.calm && p.y<16 && p.y>=-.3 && !p.flight && !p.mouth;
    beads.visible=halo.visible=ok;
    if(!ok)return;
    const path=n>6?lift:forks[n-1];
    const len=upper ? abs(WORLDS[n-1].mx-(n===10?13:n===7?-13:0))+1.4 : path.start+path.total+(n>6?20:0);
    const start=upper?0:max(0,min(path.start-1,(p.s+4)*1.065));
    if(number!==n || upper!==prevShelf || distance>len+5 || distance<start-5){
      number=n;prevShelf=upper;distance=start;
    }
    distance+=dt*(upper?10:n>6?15:9.35);
    const fade=smooth((len+5-distance)/3.3);
    const radius=.149*fade;
    let j=0;
    for(;j<count;j++){
      const d=distance-.175*j;
      if(d<0)break;
      trace(out,n,upper,d);
      const r=radius*(j===0?1:.67*(1-j/count));
      const y=out.y+.138+.055*sin(d*2.8+p.t*4);
      m.makeScale(r,r*.84,r).setPosition(out.x,y,-out.s);
      beads.setMatrixAt(j,m);
      if(!j){
        halo.position.set(out.x,y+.29,-out.s);halo.quaternion.copy(cam.quaternion);halo.material.opacity=fade*.46;
      }
    }
    beads.count=j;beads.instanceMatrix.needsUpdate=true;
  }
  return {frame,beads,halo};
}
