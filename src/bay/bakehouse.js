// The night bakery, three local draws. City supplies the valve and cowl.
import { Group,Mesh,BufferGeometry,Float32BufferAttribute,Color,CylinderGeometry,
  SphereGeometry,TorusGeometry,BoxGeometry,ShaderMaterial,mergeGeometries } from '../lib.js';
import {OVEN,TREAT,switchAt as button,bakeryLift as vent,breakfast as bun} from './bakery.js';
export function bakehouse(scene,touch,calm) {
  const root=new Group(), lit={value:0}, clock={value:0};
  root.name='Night bakery'; scene.add(root);
  const enamel=new ShaderMaterial({
    uniforms:{lit,clock},
    vertexShader:`
      attribute vec3 glaze; attribute float heat;
      varying vec3 shade; uniform float lit,clock;
      void main(){
        vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 d=(modelMatrix*vec4(position,1.)).xyz;
        vec3 V=normalize(cameraPosition-d);
        float k=clamp(.55+.62*dot(n,normalize(vec3(-.3,1.,.45))),.21,1.24);
        float shine=pow(max(0.,dot(n,normalize(V+vec3(-.6,.8,.2)))),20.);
        shade=glaze*k+vec3(.42,.24,.11)*shine+.19*pow(1.-clamp(dot(n,V),0.,1.),3.);
        float blink=.84+.16*sin(clock*3.);
        if(heat==1.)shade+=mix(vec3(1.,.27,.03),vec3(.16,1.,.79),lit)*2.*blink;
        if(heat==2.)shade+=mix(vec3(.04,.013,.01),vec3(.17,1.63,1.25),lit)*blink;
        if(heat==3.)shade+=vec3(1.65,.71,.06)*blink;
        gl_Position=projectionMatrix*viewMatrix*vec4(d,1.);
      }`,
    fragmentShader:'varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}'
  });
  let batch=[];
  const put=(geo,x,y,z,hex,mode=0)=>{
    const g=geo.index?geo.toNonIndexed():geo;
    if(g!==geo)geo.dispose();
    g.deleteAttribute('uv');g.translate(x,y,z);
    const C=new Color(hex),n=g.attributes.position.count,colors=new Float32Array(n*3);
    for(let i=0;i<n;i++)C.toArray(colors,3*i);
    g.setAttribute('glaze',new Float32BufferAttribute(colors,3));
    g.setAttribute('heat',new Float32BufferAttribute(new Float32Array(n).fill(mode),1));
    batch.push(g);
  };
  const mesh=(g,m,name)=>{
    const o=new Mesh(g,m);o.name=name;o.userData.mirror=false;root.add(o);return o;
  };
  const pack=name=>{
    const g=mergeGeometries(batch);batch.forEach(o=>o.dispose());batch=[];
    return mesh(g,enamel,name);
  };
  const copper=0xdf8945,dark=0x20253c,cream=0xffdf99,brass=0xffbf58,N=touch?20:32;
  const ring=(x,y,z,r,w,col,h=0)=>put(new TorusGeometry(r,w,5,N).rotateX(Math.PI/2),x,y,z,col,h);
  const puck=(x,y,z,r,col,h=0)=>put(new CylinderGeometry(r,r+.012,.025,N),x,y,z,col,h);
  const vx=vent.x,vz=-vent.s,bx=button.x,bz=-button.s;
  const D=Math.hypot(vx-bx,vz-bz),A=-Math.atan2(vz-bz,vx-bx);
  for(const [w,h,col,mode] of [[.17,.034,copper,0],[.057,.05,cream,2]])
    put(new BoxGeometry(D,.032,w).rotateY(A),(vx+bx)*.5,h,(vz+bz)*.5,col,mode);
  puck(bx,.056,bz,.64,dark);ring(bx,.088,bz,.58,.058,copper);
  ring(bx,.1,bz,.45,.025,brass,1);puck(bx,.087,bz,.34,copper,1);
  puck(vx,.06,vz,1.12,dark);ring(vx,.095,vz,1.08,.055,copper);
  ring(vx,.102,vz,.946,.024,brass,2);
  for(let i=-5;i<=5;i++){
    const x=i*.155;
    put(new BoxGeometry(.065,.035,2*Math.sqrt(.84-x*x)),vx+x,.087,vz,0x865a48);
  }
  for(const z of [-.25,.19])for(const s of [-1,1])
    put(new BoxGeometry(.59,.02,.104).rotateY(-.56*s),vx+.224*s,.114,vz+z,brass,2);
  pack('Copper button and steam grate');

  // Braided loaf on a gilded pastry case.
  const ball=(x,y,z,w,h,d,color,heat=0,angle=0)=>
    put(new SphereGeometry(1,touch?9:13,touch?6:8).scale(w,h,d).rotateZ(angle),x,y,z,color,heat);
  put(new CylinderGeometry(.64,.465,.235,16),0,-.16,0,0xb24c1d);
  ring(0,-.07,0,.623,.044,brass,3);
  ball(0,.02,0,.68,.385,.52,0xf28923);
  for(const j of [-1,0,1]){
    ball(.29*j,.215-.077*Math.abs(j),0,.291,.291,.51,0xffb043,0,.28);
    for(let i=0;i<3;i++)ball(.29*j+i*.04-.075,.455-.075*Math.abs(j)-.022*i,.11*i,.034,.022,.065,cream,3);
  }
  for(let i=0;i<5;i++){
    const x=Math.cos(i*2.513)*.955,z=Math.sin(i*2.513)*.955,y=.33+.31*Math.sin(i*7.6);
    ball(x,y,z,.043,.164,.043,cream,3);ball(x,y,z,.101,.039,.04,cream,3);
  }
  const reward=pack('First batch');
  const pos=[],seed=[],uv=[];
  const plume=(n,x,y,z,r,h,type)=>{
    for(let i=0;i<n;i++)for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
        pos.push(x,y,z);uv.push(u,v);seed.push(i/n,r,h,type);
    }
  };
  plume(touch?27:43,vx,.09,vz,.83,vent.y1,0);
  plume(touch?7:12,-16.1,22.28,-119.487,.53,4.6,1);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('seed',new Float32BufferAttribute(seed,4));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const steam=mesh(g,new ShaderMaterial({
    uniforms:{lit,clock},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed; uniform float lit,clock;
      varying vec2 v; varying float alpha; varying vec3 c;
      void main(){
        float t=fract(seed.x+clock*mix(.435,.26,seed.w));
        float a=seed.x*71.75+clock*.7;
        vec3 p=position;
        p.xz+=vec2(cos(a),sin(a))*seed.y*(.55+.33*sin(a*3.));
        p.y+=seed.z*t;
        p.x+=seed.w*2.35*t*t;
        float size=seed.y*(.26+t*.63);
        vec4 q=modelViewMatrix*vec4(p,1.);
        q.xy+=uv*size*vec2(1.,1.85-seed.w*.7);
        gl_Position=projectionMatrix*q;
        alpha=lit*smoothstep(.0,.075,t)*(1.-smoothstep(.6,1.,t))*.47;
        c=mix(vec3(.24,1.24,1.55),vec3(1.35,.92,.63),seed.w+t*.54);
        v=uv;
      }`,
    fragmentShader:`
      varying vec2 v; varying float alpha; varying vec3 c;
      void main(){
        float r=max(0.,1.-dot(v,v));
        gl_FragColor=vec4(c,alpha*r*r);
      }`
  }),'Warm updraft');
  // Bounds of unextruded quads would hide the shaft on the way up.
  steam.frustumCulled=false;
  return p=>{
    root.visible=!!(p.owned&&!p.pocket&&!p.boss&&!p.draining&&
      Math.abs(p.x+19)<39&&Math.abs(p.s-115)<42);
    if(!root.visible)return;
    const on=p.pulled.has(OVEN);
    lit.value=on?1:0;
    clock.value=p.t*(calm ? .48 : 1);
    steam.visible=on;reward.visible=on&&!p.pulled.has(TREAT);
    reward.position.set(bun.x,bun.y+1.04+(calm?0:.126*Math.sin(p.t*3)),-bun.s);
    reward.rotation.y=calm ? .13 : p.t*.82;
  };
}
