// The lagoon. Waves come from a wind spectrum turned into moving height maps (the way ocean scenes in films are made),
// and the lake mirrors the garden itself, drawn a second time from under the surface.
import { DataArrayTexture, RGBAFormat, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, HalfFloatType, WebGLRenderTarget, PerspectiveCamera, Vector3, Vector4, Matrix4, Color } from './lib.js';

export const SEA = { n: 128, frames: 40, loop: 5, size: 15, slope: 0.62, height: 0.2 };

function fft(re, im, n, off, stride) {
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { const a = off + i * stride, b = off + j * stride; let t = re[a]; re[a] = re[b]; re[b] = t; t = im[a]; im[a] = im[b]; im[b] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1;
    for (let k = 0; k < h; k++) { const c = Math.cos(2 * Math.PI * k / len), s = Math.sin(2 * Math.PI * k / len);
      for (let i = k; i < n; i += len) { const a = off + i * stride, b = a + h * stride, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  }
}
export function waveField() {
  const { n, frames, loop, size } = SEA, N = n * n; let seed = 90210; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283185 * rnd());
  const hr = new Float32Array(N), hi = new Float32Array(N), kx = new Float32Array(N), kz = new Float32Array(N), om = new Float32Array(N), dk = 2 * Math.PI / size, wx = 0.52, wz = 0.854, peak = 2.6;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, x = (i < n / 2 ? i : i - n) * dk, z = (j < n / 2 ? j : j - n) * dk, k = Math.hypot(x, z); kx[a] = x; kz[a] = z; if (!k || k > dk * n * 0.42) continue;
    const c = (x * wx + z * wz) / k, spread = c > 0 ? 0.16 + 0.84 * c * c : 0.1 * (1 - c * c) + 0.02, p = Math.exp(-0.9 * (peak * dk / k) ** 2) / k ** 3.35 * spread, s = Math.sqrt(p) * 0.707;
    hr[a] = gauss() * s; hi[a] = gauss() * s; om[a] = Math.max(1, Math.round(Math.sqrt(9.81 * k * (1 + (k / 300) ** 2)) * loop / 6.283185)) * 6.283185 / loop;
  }
  const out = new Uint8Array(N * 4 * frames), A = [0, 1].map(() => [new Float32Array(N), new Float32Array(N)]); let gain = 0, tall = 0;
  for (let f = 0; f < frames; f++) {
    const t = f / frames * loop, [[r0, i0], [r1, i1]] = A;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      // Each wave and its mirror make a real surface. Slopes ride in one transform, height and crowding in the other.
      const a = j * n + i, b = (n - j) % n * n + (n - i) % n, c = Math.cos(om[a] * t), s = Math.sin(om[a] * t), c2 = Math.cos(om[b] * t), s2 = Math.sin(om[b] * t);
      const re = hr[a] * c + hi[a] * s + hr[b] * c2 + hi[b] * s2, im = hi[a] * c - hr[a] * s - hi[b] * c2 + hr[b] * s2, x = kx[a], z = kz[a], k = Math.hypot(x, z);
      r0[a] = -im * x - re * z; i0[a] = re * x - im * z; r1[a] = re - im * k; i1[a] = im + re * k;
    }
    for (const [r, m] of A) { for (let j = 0; j < n; j++) fft(r, m, n, j * n, 1); for (let i = 0; i < n; i++) fft(r, m, n, i, n); }
    if (!f) { let q = 0, h = 0; for (let a = 0; a < N; a++) q += r0[a] ** 2 + i0[a] ** 2, h += r1[a] ** 2; gain = 0.165 / Math.sqrt(q / N / 2) / SEA.slope * 127; tall = 0.31 / Math.sqrt(h / N) * 127; }
    const g = gain, y = tall, put = (v) => Math.max(0, Math.min(255, 127.5 + v + (rnd() - 0.5)));
    for (let a = 0, o = f * N * 4; a < N; a++, o += 4) out[o] = put(r0[a] * g), out[o + 1] = put(i0[a] * g), out[o + 2] = put(r1[a] * y), out[o + 3] = put(i1[a] * g * 0.55);
  }
  const t = new DataArrayTexture(out, n, n, frames); t.format = RGBAFormat; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// The garden seen from below the waterline.
export function gardenMirror(touch) {
  const rt = new WebGLRenderTarget(touch ? 320 : 512, touch ? 512 : 384, { type: HalfFloatType, depthBuffer: true, generateMipmaps: false }), eye = new PerspectiveCamera(), uMatrix = { value: new Matrix4() }, uMirror = { value: rt.texture }, uReflect = { value: 0 };
  const p = new Vector3(), to = new Vector3(), up = new Vector3(), n = new Vector3(), clip = new Vector4(), q = new Vector4(), size = new Vector3(), was = new Color(), hidden = []; let beat = 0;
  return { uMirror, uReflect, uMatrix, hide: hidden, followKoi() {}, dispose() { rt.dispose(); },
    draw(gl, camera, tier, h, scene, sky) {
      if (tier > 1) { uReflect.value = 0; return; }
      // The matrix travels with the picture, so a frame-old reflection still lands in the right place.
      if (uReflect.value && beat++ % (tier ? 3 : touch ? 2 : 1)) return;
      uReflect.value = 1; camera.updateMatrixWorld();
      const w = Math.round((touch ? 400 : 620) * Math.min(1, camera.aspect)), tall = Math.round((touch ? 400 : 620) / Math.max(1, camera.aspect)); (rt.width !== w || rt.height !== tall) && rt.setSize(w, tall);
      p.setFromMatrixPosition(camera.matrixWorld); if (p.y < h + 0.05) return;
      const e = camera.matrixWorld.elements; to.set(p.x - e[8], 2 * h - (p.y - e[9]), p.z - e[10]); up.set(e[4], -e[5], e[6]); // looking the same way, upside down
      p.y = 2 * h - p.y; eye.position.copy(p); eye.up.copy(up); eye.lookAt(to); eye.near = camera.near; eye.far = touch ? 46 : 70; eye.updateMatrixWorld(); eye.fov = camera.fov; eye.aspect = camera.aspect; eye.updateProjectionMatrix();
      uMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // Slide the near plane onto the water so nothing under it is drawn.
      n.set(0, 1, 0).transformDirection(eye.matrixWorldInverse); size.set(0, h - 0.03, 0).applyMatrix4(eye.matrixWorldInverse); clip.set(n.x, n.y, n.z, -size.dot(n));
      const m = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); clip.multiplyScalar(2 / clip.dot(q)); m[2] = clip.x; m[6] = clip.y; m[10] = clip.z + 1; m[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      const old = gl.getRenderTarget(), alpha = gl.getClearAlpha(), auto = gl.shadowMap.autoUpdate, need = gl.shadowMap.needsUpdate, show = hidden.map(o => o.visible); gl.getClearColor(was);
      for (const o of hidden) o.visible = false; uMirror.value = null; const lit = sky.visible; sky.visible = false;
      gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = false;
      try { gl.setRenderTarget(rt); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(scene, eye); } finally { uMirror.value = rt.texture; gl.setRenderTarget(old); gl.setClearColor(was, alpha); hidden.forEach((o, i) => o.visible = show[i]); gl.shadowMap.autoUpdate = auto; gl.shadowMap.needsUpdate = need; sky.visible = lit; }
    } };
}

const SAMPLE = `
  precision highp sampler2DArray;
  uniform sampler2DArray uSea;
  // xy slope, z height, w how tightly the crest is squeezed.
  vec4 sea(vec2 p,float size,float t){
    float f=fract(t/${SEA.loop.toFixed(1)})*${SEA.frames.toFixed(1)},i=floor(f); vec2 q=p/size;
    vec4 a=mix(texture(uSea,vec3(q,i)),texture(uSea,vec3(q,mod(i+1.,${SEA.frames.toFixed(1)}))),f-i)*2.-1.;
    return vec4(a.xy*${SEA.slope.toFixed(2)},a.zw);
  }`;

export const lagoonVert = (disturbance) => disturbance + SAMPLE + `
  uniform float uTime;
  uniform mat4 uMatrix;
  varying vec3 wp;
  varying vec4 mirrored,wake;
  varying vec3 swell;
  void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    mirrored=uMatrix*vec4(wp,1.);
    wake=vec4(0.);
    swell=vec3(0.,0.,1.);
    // Raised copper runnels share this material but have their own level.
    if(position.y<.18) {
      float t=uTime;
      wp.y+=.085*sea(wp.xz,${SEA.size.toFixed(1)},t).z;
      swell.z=0.;
      if(uHitCount>0) wp.y+=displace(wp.xz,wake);
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }
`;

export const lagoonFrag = SAMPLE + `
  varying vec3 wp,swell;
  varying vec4 mirrored,wake;
  uniform float uReflect,uEconomy,uTime,uDepth;
  uniform sampler2D uMirror,uBubbles,uFloor,uWave,uCoast;
  uniform samplerCube uEnv,uHorizon;
  uniform vec4 uRipple,uKoi,uSeam,uBearing;
  vec4 shore(vec2 p){return texture2D(uCoast,(p+vec2(32.,uDepth-18.))/vec2(64.,uDepth));}
  void main(){
    vec3 V=cameraPosition-wp; float d=length(V); V/=max(.001,d);
    vec2 p=wp.xz; float t=uTime,near=1.-smoothstep(9.,26.,d),mid=1.-smoothstep(24.,62.,d);
    bool lake=swell.z<.5;
    // Three octaves of the same wind: swell, chop, and the fine skin that catches light.
    vec4 A=sea(p,${SEA.size.toFixed(1)},t);
    vec4 B=sea(mat2(.8,.6,-.6,.8)*p+3.7,4.3,t*1.87+1.3);
    vec4 C=uEconomy>.5?vec4(0.):sea(mat2(.34,.94,-.94,.34)*p+(lake?vec2(0.):vec2(t*.9,-t*.4)),1.27,t*3.4+2.1);
    // Gusts leave calm lanes between ruffled ones.
    float gust=smoothstep(.3,.72,texture2D(uWave,p*.021+vec2(.004,-.006)*t).a*.6+texture2D(uWave,p.yx*.047-vec2(.007,.003)*t).g*.4);
    vec2 slope=A.xy*.78+(mat2(.8,-.6,.6,.8)*B.xy)*(.34+.42*gust)*mix(.6,1.,mid)+(mat2(.34,-.94,.94,.34)*C.xy)*(.12+.26*gust)*near;
    slope=-slope; if(!lake)slope*=.6;
    vec2 diff=p-uRipple.xy;
    float wave=length(diff)-uRipple.z,crest=(1.-smoothstep(.0,.53,abs(wave)))*uRipple.w;
    slope+=normalize(diff+.0001)*crest*.3*sign(wave)+wake.xy;
    float collar=0.;
    if(uSeam.w>.001&&lake){
      vec2 gap=p-uSeam.xy; float dist=length(gap);
      if(dist<5.8){
        vec2 axis=gap/(.01+dist); float side=dot(axis,uBearing.xy);
        float e=dist-uSeam.z*(1.+.23*side)+.2*B.z+.1*C.z;
        float bevel=1.-smoothstep(.021,.44,abs(e-.05)),inner=1.-smoothstep(.0,.76,abs(e+.108)),trail=1.-smoothstep(.034,.31,abs(e-.43-.161*side));
        collar=uSeam.w*(bevel*.83+.31*trail+.26*inner)*(.7+.3*C.z);
        slope+=axis*uSeam.w*(.246*bevel-.187*inner-.102*trail);
      }
    }
    vec3 N=normalize(vec3(slope.x,1.,slope.y)),R=reflect(-V,N);
    float nv=max(dot(N,V),.03),flat_=max(V.y,.02);
    // Waves seen edge-on hide each other, so far water never becomes a perfect mirror.
    float F=.02+.98*pow(1.-mix(nv,max(nv,flat_+.12),.55),5.);
    vec4 foot=shore(p+slope*.4);

    // --- What the surface reflects
    vec3 env=textureLod(uEnv,vec3(R.x,abs(R.y)+.02,R.z),1.2).rgb,refl=env;
    if(uReflect>.5&&lake){
      vec2 right=vec2(viewMatrix[0][0],viewMatrix[2][0]),ahead=normalize(-V.xz+1e-4);
      vec2 sv=vec2(dot(slope,right),dot(slope,ahead));
      vec2 uv=mirrored.xy/mirrored.w+vec2(sv.x*.085,-sv.y*.2)*(.5+.5*near);
      // Ripples too fine to draw smear a reflection up and down, not sideways.
      float s=.006+.013*(1.-near);
      vec4 m=texture2D(uMirror,clamp(uv,.002,.998))*.4+texture2D(uMirror,clamp(uv+vec2(.001,s),.002,.998))*.3+texture2D(uMirror,clamp(uv-vec2(.001,s*1.3),.002,.998))*.3;
      vec2 edge=smoothstep(vec2(-.02),vec2(.05),min(uv,1.-uv));
      refl=mix(env,m.rgb/max(.01,m.a),clamp(m.a,0.,1.)*edge.x*edge.y);
    }

    // --- What comes up through it
    vec3 T=refract(-V,N,.75);
    float bed=texture2D(uFloor,p*.031).a,depth=lake?mix(1.7,3.6,bed)-.5*foot.a:.35,run=depth/max(.45,-T.y);
    vec2 fp=p+T.xz*run;
    vec4 stone=texture2D(uFloor,fp*.17); vec4 broad=texture2D(uFloor,fp*.043+.3);
    vec2 cq=fp*.115+slope*.05;
    float beam=texture2D(uFloor,cq+vec2(.017,-.021)*t).r; if(uEconomy<.5)beam=min(beam,texture2D(uFloor,cq*1.31+vec2(-.019,.014)*t+.4).r)*1.35+.15*beam;
    vec3 ground=mix(vec3(.16,.17,.11),vec3(.56,.52,.35),stone.b*.65+broad.b*.35)*(.45+.75*stone.g);
    ground*=.55+2.6*beam*beam;
    vec3 fade=exp(-run*vec3(.78,.2,.19));
    float lift=.5+.5*clamp(A.z*.75+B.z*.3,-1.,1.);
    vec3 body=mix(vec3(.004,.045,.062),vec3(.014,.165,.17),lift*lift);
    // Low sun lights the thin backs of the waves from behind.
    vec3 L=normalize(vec3(-.386,.318,-.93));
    float thin=smoothstep(.12,.95,A.z*.6+B.z*.55)*pow(clamp(dot(-V.xz,L.xz)*.5+.62,0.,1.),2.);
    body+=vec3(.012,.15,.118)*thin*(.45+.55*near);
    body*=1.-.45*foot.a;
    vec3 under=ground*fade*mid+body*(1.-.55*fade.g);
    if(uKoi.w>.001&&lake){
      vec2 delta=p-uKoi.xy,spine=vec2(dot(delta,uBearing.zw),dot(delta,vec2(-uBearing.w,uBearing.z)));
      vec2 hull=spine/vec2(uKoi.z,1.46); under*=1.-.62*uKoi.w*exp(-dot(hull,hull));
    }
    if(wake.w>.002){
      vec4 deepAir=texture2D(uBubbles,fp*.48+vec2(.026,-.27)*t),nearAir=texture2D(uBubbles,p*.78+slope*.36+vec2(-.057,-.56)*t);
      float air=clamp(wake.w,0.,1.);
      under*=1.-air*.5; under+=vec3(.05,.24,.26)*air*(.33+deepAir.r)+vec3(.5,.8,.82)*nearAir.r*air;
    }
    vec3 col=mix(under,refl,clamp(F,0.,1.));

    // --- Sun on the facets
    vec3 Hh=normalize(L+V); float nh=max(dot(N,Hh),0.),a=mix(.055,.16,1.-near),a2=a*a,k=nh*nh*(a2-1.)+1.;
    float spec=a2/(3.1416*k*k)*(.02+.98*pow(1.-max(dot(V,Hh),0.),5.))/(4.*max(.12,nv));
    col+=vec3(3.2,2.45,1.6)*min(spec*mix(.16,.6,near),1.6);

    // --- Foam: thin at the stone, torn on the few crests that break
    float tear=.5+.5*C.z*.6+.25*B.z;
    float line=1.-smoothstep(.02,.16,abs(foot.a-.5+.10*B.z)),brk=smoothstep(.62,1.,A.w*.7+B.w*.5)*gust;
    float grain=smoothstep(.42,.74,texture2D(uWave,p*.61+slope*.5+vec2(.05,-.03)*t).a*.55+texture2D(uWave,p.yx*1.37-vec2(.04,.06)*t).g*.45);
    float foam=(line*.34+brk*.55*near)*grain*tear;
    float white=wake.z*(.3+.5*grain)+wake.w*.3*grain+collar*(.12+.75*grain)+crest*.25*grain;
    col=mix(col,vec3(.74,.84,.86),clamp((foam+white)*mix(.7,1.,near),0.,.9));
    col+=vec3(.10,.5,.47)*crest;
    if(d>30.){ float bank=smoothstep(30.,72.,d); col=mix(col,textureLod(uHorizon,-V,1.2).rgb,bank); }
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const foamFrag = `
  varying vec3 wp;
  varying vec2 tex;
  uniform sampler2D uWave;
  uniform float uTime;
  float rh(vec2 p){p=fract(p*vec2(.3183,.3678));p+=dot(p,p+19.19);return fract(p.x*p.y*43.7);}
  float rn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return rn(p)*.5+rn(p*2.17+3.7)*.29+rn(p*4.6+9.1)*.21;}
  void main(){
    // White water boils up at the foot of the fall, then thins into torn sheets as it slides away.
    vec2 q=tex*2.-1.; float t=uTime,r=length(vec2(max(0.,abs(q.x)-.42)*1.6,q.y*.95+.1));
    vec2 out_=normalize(q+vec2(0.,.35))*t*.55;
    vec2 w=vec2(fb(wp.xz*1.1-out_+t*.4),fb(wp.xz*1.1-out_+7.))-.5;
    float big=fb(wp.xz*1.6-out_*1.6+w*1.8),fine=fb(wp.xz*5.2-out_*4.+w*3.2);
    float boil=smoothstep(.62,.1,r+(big-.5)*.7);
    float sheets=smoothstep(.98,.3,r+(big-.5)*.5)*smoothstep(.42,.62,big*.55+fine*.45);
    float a=clamp(boil*(.72+.5*fine)+sheets*.62,0.,.97);
    float relief=clamp(.45+(fine-.5)*1.5+(big-.5)*1.2,0.,1.);
    vec3 col=mix(vec3(.24,.44,.5),vec3(1.06,1.12,1.13),relief);
    gl_FragColor=vec4(col,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
