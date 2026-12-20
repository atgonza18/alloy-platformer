// The artwork is drawn once at load, then filtered like ordinary game textures.
// One WebGL2 texture array keeps adjacent designs out of each other's mipmaps.
// In the drawing canvas red is height, green is value, blue is the inlay mask.
import { BufferAttribute, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

export const FinishTile = Object.freeze({
  BRUSH:0, OBSERVATORY:1, FOUNDRY:2, DIAL:3, SLATE:4, LEAVES:5, FLUTING:6
});
const size=256, area=size*size, tau=Math.PI*2;
// Quarter-texel precision. Even the longest deck uses fewer than 8 repeats.
export const UV_SCALE = size*4;
export const finishAttribute = n => new BufferAttribute(new Int16Array(n*3),3);
const clampByte=v=>Math.max(0,Math.min(255,v+.5))|0;
const paint=(height,value,metal=0)=>`rgb(${height},${value},${metal})`;

// Assign coordinates before combining scenery. Top faces use the real panel
// width and spacing, curved housings retain their original cylindrical seam.
export function topFinish(g,tile,cx,cz,width,span){
  const {position:p,normal:n}=g.attributes;
  const out=finishAttribute(p.count);
  for(let i=0;i<p.count;i++) if(n.getY(i)>.7)
    out.setXYZ(i,Math.round(UV_SCALE*(.5+(p.getX(i)-cx)/width)),Math.round(UV_SCALE*(.5+(p.getZ(i)-cz)/span)),tile);
  g.setAttribute('finish',out);
  return g;
}
export function flutes(g,wraps,rows=1){
  const {uv,normal}=g.attributes;
  const out=finishAttribute(uv.count);
  for(let i=0;i<uv.count;i++) if(Math.abs(normal.getY(i))<.99)
    out.setXYZ(i,Math.round(uv.getX(i)*wraps*UV_SCALE),Math.round(uv.getY(i)*rows*UV_SCALE),FinishTile.FLUTING);
  g.setAttribute('finish',out);
  return g;
}

function drawTile(g,tile,random){
  const shadow=paint(82,42),dark=paint(104,82),body=paint(128,132);
  const rim=paint(154,198),light=paint(148,168);
  const gold=paint(145,169,241),copper=paint(117,123,158);
  const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const line=(color,w,...pts)=>{
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.stroke();
  };
  const arc=(color,w,x,y,r,start=0,end=tau)=>{
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(x,y,r,start,end);g.stroke();
  };
  const dot=(color,x,y,r)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  };
  const panel=(color,x,y,w,h,k)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(x+k,y);g.lineTo(x+w-k,y);g.lineTo(x+w,y+k);
    g.lineTo(x+w,y+h-k);g.lineTo(x+w-k,y+h);g.lineTo(x+k,y+h);g.lineTo(x,y+h-k);
    g.lineTo(x,y+k);g.closePath();g.fill();
  };
  const pin=(x,y,r)=>{
    dot(shadow,x,y,r);dot(rim,x,y-.5,r*.69);dot(dark,x,y,r*.42);
  };
  const stroke=(color,w)=>{
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  };
  fill(body,0,0,size,size);
  if(tile===FinishTile.OBSERVATORY){
    // A cut steel cassette with inset sight lines and the same interrupted
    // orbits as the arch at the end of the bridge. Leave the running lane clear.
    fill(dark,0,0,256,256);
    panel(shadow,2,3,252,250,20);panel(rim,5,6,246,244,18);
    panel(paint(121,95),8,9,240,238,17);
    panel(shadow,20,16,216,224,33);panel(light,23,19,210,218,32);
    panel(body,26,22,204,212,31);
    for(const side of [1,-1]){
      g.save();g.translate(128,128);g.scale(side,side);
      line(copper,2.6,-115,37,-115,-89,-90,-114,-42,-114);
      line(gold,1.35,-115,3,-115,-89,-90,-114,-52,-114);
      for(const y of [-66,66]) pin(-114,y,4.8);
      for(let i=-3;i<=3;i++)fill(i===0?gold:shadow,-116,50+i*4,5,1.8);
      arc(paint(114,97),2.6,0,0,86,-.86,.54);
      arc(light,1.1,0,0,84,-.85,.54);
      arc(copper,1.45,0,0,78,-.38,.84);
      for(let i=0;i<9;i++){
        const a=-.76+i*.14;line(i%4?dark:copper,1.55,89*Math.cos(a),89*Math.sin(a),
          (i%4?93:98)*Math.cos(a),(i%4?93:98)*Math.sin(a));
      }
      dot(shadow,78*Math.cos(.84),78*Math.sin(.84),4);
      dot(gold,78*Math.cos(.84),78*Math.sin(.84),2.5);
      line(paint(122,104),1.4,-69,-82,-48,-82,-37,-93,12,-93);
      g.restore();
    }
  }else if(tile===FinishTile.FOUNDRY){
    // Pressed tread, expansion gaps, captive bolts and heat-darkened rails.
    fill(shadow,0,0,256,256);
    for(const x of [0,128]){
      panel(paint(147,172),2+x,3,124,250,11);
      panel(paint(112,91),4+x,6,120,245,10);
      panel(body,9+x,10,110,236,9);
      for(let y=21;y<248;y+=24)for(let col=0;col<4;col++){
        const u=x+26+col*25,d=col%2?5:-5;
        line(dark,6,u-6,y-d+2,u+6,y+d+2);line(light,4.6,u-6,y-d,u+6,y+d);
      }
      for(const dx of [13,115])for(const y of [15,241])pin(x+dx,y,5.2);
      for(const y of [12,239])fill(copper,x+44,y,40,4);
    }
    for(const s of [-1,1]){
      g.save();g.translate(128,128);g.scale(s,1);fill(dark,79,-84,47,168);
      fill(copper,82,-81,3,162);
      for(let y=-69;y<=73;y+=17)line(paint(133,142,210),7,91,y+3,117,y-6);
      g.restore();
    }
  }else if(tile===FinishTile.DIAL){
    // The chime makers use concentric lathe grooves and a twelve-petal rose.
    for(let r=8;r<129;r+=3)arc(paint(120,113),.9,128,128,r);
    for(const r of [34,38,67,73,91,117,121]){
      arc(shadow,3,128,128,r);
      arc(r===73||r===117?gold:light,1.65,128,128,r-1.4);
    }
    for(let i=0;i<12;i++){
      g.save();g.translate(128,128);g.rotate(i*tau/12);
      g.beginPath();g.moveTo(0,15);g.quadraticCurveTo(-22,48,0,64);g.quadraticCurveTo(22,48,0,15);
      stroke(dark,3.5);stroke(copper,1.65);
      line(gold,1.5,0,76,0,86);dot(gold,0,84,2.4);
      for(let k=0;k<5;k++){
        line(k?light:gold,k?1.3:2.8,0,112,0,k?108:101);g.rotate(tau/60);
      }
      g.restore();
    }
  }else if(tile===FinishTile.SLATE){
    // The heptagonal edge follows the actual outline of a stepping stone.
    fill(paint(91,52),0,0,256,256);
    for(const [r,col] of [[126,rim],[121,light],[116,body]]){
      g.beginPath();
      for(let i=0;i<7;i++)g.lineTo(128+r*Math.sin(i*tau/7),128+r*Math.cos(i*tau/7));
      g.closePath();g.fillStyle=col;g.fill();
    }
    for(let i=0;i<150;i++){
      const x=random()*256,y=random()*256;
      line(random()>.55?light:dark,.5+random()*2.7,x,y,x+2+random()*11,y+random()*4);
    }
    for(const side of [-1,1]){
      g.save();g.translate(128,128);g.scale(side,1);
      line(dark,3,105,-52,72,-44,63,-21,40,-9);
      line(light,1.8,105,-50,74,-42,65,-20,40,-8);
      line(copper,2.5,94,-17,76,-31,63,-21);
      g.restore();
    }
    line(shadow,2.2,37,209,75,168,108,162,132,145);
    line(light,1.3,38,211,76,170,109,164,132,146);
  }else if(tile===FinishTile.LEAVES){
    // Clusters of overlapping, two-tone leaves. Repeat edge strokes across
    // the seam, so the canopy can wrap around the rounded tree crowns.
    fill(paint(85,73),0,0,256,256);
    for(let i=0;i<290;i++){
      const x=random()*256,y=random()*256;
      const a=(random()-.5)*2.28,h=10+random()*14,w=6+random()*9;
      const height=104+Math.round(35*random()),value=93+Math.round(69*random());
      for(const dx of [0,x<128?256:-256])for(const dy of [0,y<128?256:-256]){
        if(x+dx < -30||x+dx>286||y+dy < -30||y+dy>286)continue;
        g.save();g.translate(x+dx,y+dy);g.rotate(a);
        g.beginPath();g.moveTo(0,-h);g.quadraticCurveTo(-w*1.7,0,0,h*.72);
        g.quadraticCurveTo(w*1.7,0,0,-h);g.closePath();
        stroke(paint(70,55),2);g.fillStyle=paint(height,value);g.fill();
        g.beginPath();g.moveTo(0,-h);g.quadraticCurveTo(-w*1.7,0,0,h*.72);
        g.fillStyle=paint(height+19,value+27);g.fill();
        g.restore();
      }
    }
  }else if(tile===FinishTile.FLUTING){
    // Standing seams follow the circumference of a kiln or a bell tower.
    for(let x=0;x<256;x+=32){
      fill(dark,x,0,6,256);fill(light,x+6,0,4,256);fill(paint(131,151),x+10,0,8,256);
      fill(copper,x,14,32,3);fill(shadow,x,22,32,6);
      fill(copper,x,233,32,6);
      pin(x+17,44,5.4);pin(x+17,215,5.4);
    }
  }

  if(tile===FinishTile.LEAVES||tile===FinishTile.SLATE)return;
  g.globalAlpha=tile===FinishTile.BRUSH ? .24 : .13;
  for(let i=0;i<500;i++){
    const x=random()*256,y=random()*256,s=random()*110;
    const col=random()>.5?shadow:rim;
    line(col,.25+random(),x,y,x+s,y+.18);
    if(x+s>256)line(col,.6,x-256,y,x+s-256,y+.18);
  }
  g.globalAlpha=.34;
  for(let i=0;i<24;i++){
    const x=18+random()*170,y=15+random()*195;
    line(random()>.5?rim:dark,.6+random(),x,y,x+random()*39,y+random()*14);
  }
  g.globalAlpha=1;
}

export function makeFinishes(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const g=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
  const layers=Object.keys(FinishTile).length;
  const packed=new Uint8Array(area*4*layers);
  let seed=53541;
  const random=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
  for(let tile=0;tile<layers;tile++){
    drawTile(g,tile,random);
    const src=g.getImageData(0,0,size,size).data;
    const start=tile*area*4;
    for(let y=0;y<size;y++){
      const row=y*size,lo=((y-1)&255)*size,hi=((y+1)&255)*size;
      for(let x=0;x<size;x++){
        const k=(row+x)*4,p=start+k;
        const dx=src[(row+((x+1)&255))*4]-src[(row+((x-1)&255))*4];
        const dy=src[(hi+x)*4]-src[(lo+x)*4];
        // Signed slopes, diffuse variation, metal inlay coverage.
        packed[p]=clampByte(128+dx*1.65);
        packed[p+1]=clampByte(128+dy*1.65);
        packed[p+2]=clampByte(src[k+1]+(random()-.5)*19);
        packed[p+3]=src[k+2];
      }
    }
  }
  canvas.width=canvas.height=1;
  const tex=new DataArrayTexture(packed,size,size,layers);
  tex.name='Alloy surface finishes';
  tex.wrapS=tex.wrapT=RepeatWrapping;
  tex.magFilter=LinearFilter;
  tex.minFilter=LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.anisotropy=2;
  tex.needsUpdate=true;
  return tex;
}

// Use the existing mineral texture for internal bands in the crystals.
// Sample object space so the bands stay attached to moving shards.
export function facetCrystal(mat, detail) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uMineral = { value: detail };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMineral;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMineral = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uMineral; varying vec3 vMineral;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 plane=vec2(vMineral.x+.27*vMineral.z,vMineral.y-vMineral.x*.49+.3*vMineral.z);
        vec4 mineral=texture2D(uMineral,plane*vec2(.16,.57));
        float band=smoothstep(.39,.66,mineral.b);
        float glint=1.-smoothstep(.12,.38,mineral.b);
        vec3 tint=mix(vec3(.65,.54,1.),vec3(1.1,1.19,.94),band);
        diffuseColor.rgb*=tint*(.52+.86*mineral.a);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor+=.105*(1.-band);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        totalEmissiveRadiance+=diffuseColor.rgb*(.26+.74*edge*edge)+vec3(.24,.27,.39)*glint;`);
  };
}
