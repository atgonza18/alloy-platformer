// Kiln's blue-steel studio reflections come from the C++ light chart. A
// small amount of the sector's own cubemap keeps him grounded in the level.
export const poseGLSL = /* glsl */`
attribute vec4 influences;
attribute vec4 weights;
attribute vec4 finish;
uniform mat4 uJoints[BONES];
uniform vec3 uStretch;
uniform float uTime, uRipple;
uniform vec4 uShapes;
uniform vec4 uAct;
uniform vec2 uOpen;

mat4 jointsForVertex(){
  mat4 m=uJoints[int(influences.x)];
  if(weights.x>.999)return m;
  m=m*weights.x+uJoints[int(influences.y)]*weights.y;
  if(weights.z>.001)m+=uJoints[int(influences.z)]*weights.z;
  if(weights.w>.001)m+=uJoints[int(influences.w)]*weights.w;
  return m;
}
vec3 articulate(vec3 p, mat4 joint){
  float mat=finish.x;
  if(mat==0. && abs(p.x)>.71 && p.z>.48 && p.y<.53){
    // Uncurl and fan the sculpted fingertips during the bead toss and
    // the reach at the top of a jump. The palm stays on its anchor.
    vec3 finger=p-vec3(sign(p.x)*1.181,.389,.536);
    float spread=(p.x>0.?uOpen.y:uOpen.x)*smoothstep(-.01,.11,finger.z);
    float tip=smoothstep(.018,.21,-finger.y);
    p+=spread*vec3(finger.x*(.072+.154*tip),-.069*tip,.023+.109*tip);
  }
  if(mat==5.){
    float y=p.y;
    p.xz*=1.+uShapes.w*(.27*y-.42*max(-y,0.)*max(-y,0.));
    p.xz*=1.+.021*sin(y*10.+p.x*2.6)*max(0.,1.-uShapes.w-uShapes.z-uShapes.y);
  }
  if(mat==7.){
    float a=atan(p.z,p.x+.00001);
    p.xz*=1.+.071*sin(3.*a+1.67*uTime)+.058*sin(5.*a-2.17*uTime);
  }
  vec3 q=(joint*vec4(p,1.)).xyz;
  if(mat==0.){
    // Compress the volume into a pooled meniscus between solid forms.
    float k=uShapes.x;
    q.xz*=k*(1.52-.52*k);
    q.y=mix(.09,q.y,k*k);
    q.y=max(.003,q.y);
  }
  if(uRipple>.001)q+=uRipple*.007*sin(q.yzx*12.+vec3(5.,7.,4.)*uTime);
  return q*uStretch;
}
`;

export const vertex = /* glsl */`
${poseGLSL}
varying vec3 vWorld,vNormalW,vLocal;
varying vec4 vFinish;
void main(){
  mat4 joint=jointsForVertex();
  vec4 wp=modelMatrix*vec4(articulate(position,joint),1.);
  mat3 m=mat3(joint);
  vec3 n=normal;
  if(finish.x==5.)n.y-=uShapes.w*.31*(1.-n.y*n.y);
  vec3 N=cross(m[1],m[2])*n.x+cross(m[2],m[0])*n.y+cross(m[0],m[1])*n.z;
  vNormalW=normalize(mat3(modelMatrix)*(N/uStretch)+vec3(0.,1.e-13,0.));
  vWorld=wp.xyz;
  vLocal=position;
  vFinish=finish;
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`;

export const fragment = /* glsl */`
uniform sampler2D uChart;
uniform samplerCube uEnv;
uniform vec3 uSunDir;
uniform vec4 uAct,uShapes;
uniform float uTime,uHeat,uWhite,uFlash,uShield,uParty,uTemper;
uniform int uSkin;
varying vec3 vWorld,vNormalW,vLocal;
varying vec4 vFinish;

float sq(float f){return f*f;}
float spot(vec2 p,vec2 size){vec2 d=p/size;return exp(-dot(d,d));}
vec3 amber(vec3 n,vec3 axis,float facing){
  // Warm, recessed iris. Its focus changes under a stationary glass cornea.
  vec3 look=normalize(vec3(sin(uAct.x),sin(uAct.y),cos(uAct.x)*cos(uAct.y)));
  float radius=length(axis-look);
  float aa=clamp(fwidth(radius)*.53,.008,.11);
  vec2 q=axis.xy-look.xy;
  float a=atan(q.y,q.x+.00001);
  float vein=.45*sin(49.*a+radius*15.)+.5*sin(29.*a-radius*19.);
  vec3 iris=mix(vec3(.015,.003,.001),vec3(.51,.096,.006),smoothstep(.227,.35,radius));
  iris*=1.+.31*vein*(1.-smoothstep(.015,.065,aa));
  iris=mix(iris,vec3(.085,.012,.003),smoothstep(.345,.438,radius));
  iris=mix(iris,vec3(.003,.0015,.006),1.-smoothstep(.225-aa,.225+aa,radius));
  float hot=1.-smoothstep(-.64,.28,n.y-.19*n.x);
  vec3 orb=mix(vec3(.208,.023,.004),vec3(1.52,.32,.004),hot);
  orb+=vec3(1.04,.54,.013)*spot(n.xy-vec2(.06,-.62),vec2(.48,.17));
  orb=mix(orb,iris,1.-smoothstep(.433-aa,.433+aa,radius));
  orb=mix(orb,vec3(.051,.026,.092),.73*smoothstep(.05,.47,n.y));
  orb+=vec3(.16,.044,.016)*spot(n.xy-vec2(.42,.16),vec2(.25,.057));
  orb*=.52+.48*(1.-smoothstep(-.10,.75,axis.y+.16*uAct.z));
  orb*=.48+.52*smoothstep(.03,.63,facing);
  orb+=vec3(3.25,2.68,2.45)*spot(n.xy-vec2(-.262,.341),vec2(.081+aa*.46));
  orb+=vec3(.91,.73,1.08)*spot(n.xy-vec2(.526,.246),vec2(.048,.118));
  orb+=vec3(.96,.51,.063)*spot(n.xy-vec2(.017,-.721),vec2(.228,.046));
  return orb;
}
void main(){
  vec3 V=normalize(cameraPosition-vWorld);
  vec3 N=normalize(vNormalW);
  vec3 n=normalize(mat3(viewMatrix)*N+vec3(.0,.0,1.e-5));
  vec3 h=normalize(n-.56*vec3((mat3(viewMatrix)*V).xy,0.));
  vec3 R=reflect(-V,N);
  float facing=clamp(dot(V,N),.0,1.);
  float rim=1.-facing;
  float kind=floor(vFinish.x+.5);
  vec3 local=normalize(vLocal+vec3(0.,.00001,0.));
  vec3 studio=texture2D(uChart,vec2(.5)+h.xy*(63.5/128.)).rgb;
  vec3 tint=min(textureLod(uEnv,R,1.55).rgb,vec3(2.));
  vec3 chrome=.58*studio*sqrt(studio)+1.09*studio*studio*studio*studio*studio*studio;
  chrome*=vec3(.77,.81,.894);
  chrome+=tint*(.014+.048*rim)+.25*pow(max(0.,dot(R,uSunDir)),86.);
  chrome+=vec3(.07,.093,.128)*sq(sq(rim));
  vec3 alloy=chrome;
  if(uSkin==1)alloy*=vec3(1.61,.564,.231);
  else if(uSkin==2)alloy*=.96+.78*cos(vec3(.35,2.25,4.44)+6.*rim+4.*vWorld.y+1.2*R.x);
  else if(uSkin==3){
    float fold=sin(38.*vLocal.y+4.*sin(9.*vLocal.x)+sin(13.*vLocal.z));
    alloy=chrome*mix(vec3(.11,.135,.195),vec3(.58,.61,.73),smoothstep(.18,1.,fold));
  }else if(uSkin==4)alloy=chrome*vec3(1.81,.889,.162)+vec3(.096,.029,.001);
  vec3 col=alloy*(.165+.835*vFinish.y);
  vec3 fire=vec3(3.1,.355,.011)*uTemper;
  if(kind==0.){
    float strength=clamp(vFinish.w,0.,1.);
    float dist=abs(vFinish.z);
    float aa=clamp(fwidth(vFinish.z)*.56,.001,.021);
    float core=(1.-smoothstep(.019-aa,.019+aa,dist))*strength;
    float glow=exp(-sq(dist/.061))*strength;
    col*=.61+.39*smoothstep(.018,.231,vLocal.y);
    col+=vec3(.45,.052,.002)*glow*uTemper;
    col=mix(col,fire+vec3(.45,.30,.072)*exp(-sq(dist/.009)),core);
  }else if(kind==1.){
    col=amber(n,local,facing);
  }else if(kind==2.){
    col=chrome*vec3(1.64,.496,.166)+vec3(.135,.018,.004);
    col*=vFinish.y*(.62+.38*smoothstep(-.22,.07,-vLocal.y));
  }else if(kind==3.)col=chrome*vec3(.13,.071,.067)+.003;
  else if(kind==4.)col=chrome*.51;
  else if(kind==5.){
    // One flowing crescent on the back of every shape. When tucked into
    // a ball it spirals across the skin as the whole eye assembly rolls.
    float r=max(0.,1.-uShapes.w-uShapes.z-uShapes.y);
    float curve=local.y-.42*local.x*local.x-.13+.117*local.z;
    curve=mix(curve,local.y+.346+.28*local.x-.161*local.z*local.z,r);
    float aa=min(.072,.45*fwidth(curve));
    float band=1.-smoothstep(.027-aa,.027+aa,abs(curve));
    col+=.118*fire*exp(-sq(curve/.118));
    col=mix(col,fire,band);
  }else if(kind==7.){
    float edge=length(local.xz)+.016*sin(4.*uTime+9.*local.z);
    float w=abs(edge-.895);
    col+=.081*fire*exp(-sq(w/.17));
    col=mix(col,fire,.86*(1.-smoothstep(.012,.045,w)));
  }else if(kind==8.)col=fire+.056*alloy;
  else if(kind==9.){
    col=col*1.44+vec3(.21,.157,.138)*rim;
    col+=vec3(2.16,1.47,1.17)*spot(n.xy-vec2(-.25,.49),vec2(.146,.083));
  }
  if(kind!=1.){
    col+=vec3(.46,.171,.032)*uHeat*(.217+rim);
    if(uWhite>.001)col=mix(col,vec3(3.,1.54,.391)*(.29+.84*facing)+.35*col,uWhite);
    if(uParty>.5)col+=(.57+.55*cos(6.283*(uTime*.61+vWorld.y*.74+vec3(0.,.33,.67))))*rim;
  }
  col+=vec3(.28,.31,.39)*uFlash;
  col+=vec3(.12,.64,1.15)*uShield*(.55+.45*sin(uTime*13.))*(.10+rim*rim*1.42);
  gl_FragColor=vec4(min(col,vec3(10.)),1.);
}
`;

