import { WebGLRenderTarget, HalfFloatType, Vector2, ShaderMaterial } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// One full-size scene buffer. All other targets are small and depthless.
// Sampling between texels lets the texture unit perform part of each blur.
const vertexShader = /* glsl */`
  varying vec2 vUv;
  void main(){
    vUv = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }
`;
const common = /* glsl */`
  uniform sampler2D frame;
  uniform vec2 pixel;
  varying vec2 vUv;
  vec3 atOffset(vec2 v){return texture2D(frame, vUv + v * pixel).rgb;}
`;
const extract = /* glsl */`
  uniform float threshold;
  vec3 glow(vec3 c){
    float y=luminance(c);
    return min(c,vec3(8.))*smoothstep(threshold-.13,threshold+.22,y);
  }
  void main(){
    vec2 p=vec2(1.,-1.);
    // Threshold the sub-samples independently so a moving glint stays hot.
    vec3 s=glow(atOffset(p.xx))+glow(atOffset(p.xy))+glow(atOffset(p.yx))+glow(atOffset(p.yy));
    gl_FragColor=vec4(s*.25,1.);
  }
`;
const down = /* glsl */`
  void main(){
    vec2 p=vec2(.96,-.96);
    vec3 s=atOffset(p.xx)+atOffset(p.xy)+atOffset(p.yx)+atOffset(p.yy);
    gl_FragColor=vec4(.125*s+.5*atOffset(vec2(0.)),1.);
  }
`;
const scatter = /* glsl */`
  uniform sampler2D mid, farGlow, haze;
  vec3 tent(sampler2D src,vec2 delta){
    vec2 flip=vec2(delta.x,-delta.y);
    return .25*(texture2D(src,vUv+delta).rgb+texture2D(src,vUv-delta).rgb+
                texture2D(src,vUv+flip).rgb+texture2D(src,vUv-flip).rgb);
  }
  void main(){
    vec3 halo=.75*tent(frame,.86*pixel)+.88*tent(mid,1.6*pixel)
             +.88*tent(farGlow,3.3*pixel)+.63*tent(haze,6.9*pixel);
    gl_FragColor=vec4(halo,1.);
  }
`;
const present = /* glsl */`
  uniform sampler2D bloom;
  uniform float strength;
  // Calculate edge direction in a bounded approximation of display light.
  // Trace along the silhouette. Leave flat pixels and thin seams in focus.
  float perceptual(vec3 c){
    float y=max(0.,luminance(c));
    return y/(y+.31);
  }
  vec3 smoothEdge(vec3 center){
    float m=perceptual(center);
    float nw=perceptual(atOffset(vec2(-.75,.75)));
    float ne=perceptual(atOffset(vec2(.75,.75)));
    float sw=perceptual(atOffset(vec2(-.75,-.75)));
    float se=perceptual(atOffset(vec2(.75,-.75)));
    float low=min(m,min(min(nw,ne),min(sw,se)));
    float high=max(m,max(max(nw,ne),max(sw,se)));
    float extent=high-low;
    if(extent<max(.044,high*.123)) return center;
    vec2 tangent=vec2(nw+ne-sw-se, nw+sw-ne-se);
    float len=max(abs(tangent.x),abs(tangent.y));
    if(len<.032) return center;
    tangent/=len+.001;
    vec3 inner=.5*(atOffset(.52*tangent)+atOffset(-.52*tangent));
    vec3 outer=.5*(atOffset(1.52*tangent)+atOffset(-1.52*tangent));
    vec3 candidate=mix(inner,outer,.39);
    float y=perceptual(candidate);
    if(y<low || y>high) candidate=inner;
    return mix(center,min(candidate,center+1.2),.81*smoothstep(.04,.235,extent));
  }
  void main(){
    vec3 c=atOffset(vec2(0.));
    vec3 color=smoothEdge(c)+strength*texture2D(bloom,vUv).rgb;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
function pass(source, extra={}){
  const uniforms={frame:{value:null},pixel:{value:new Vector2()},...extra};
  return new ShaderMaterial({vertexShader,fragmentShader:common+source,uniforms,
    depthTest:false,depthWrite:false, toneMapped:source===present});
}
export class Finish {
  constructor(renderer,scene,camera){
    this.renderer=renderer;
    this.scene=scene;
    this.camera=camera;
    this.strength=.3;
    this.threshold=1.24;
    this.readBuffer=new WebGLRenderTarget(1,1,{type:HalfFloatType,resolveDepthBuffer:false});
    this.pyramid=[4,8,16,32,4].map(divisor=>({
      divisor,target:new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false})
    }));
    const tex=i=>({ value:this.pyramid[i].target.texture });
    this.extract=pass(extract,{threshold:{value:this.threshold}});
    this.down=pass(down);
    this.scatter=pass(scatter,{mid:tex(1),farGlow:tex(2),haze:tex(3)});
    this.present=pass(present,{bloom:tex(4),strength:{value:this.strength}});
    this.quad=new FullScreenQuad(this.present);
  }
  setSize(width,height,samples){
    const scene=this.readBuffer;
    if(scene.samples!==samples){scene.dispose();scene.samples=samples;}
    scene.setSize(width,height);
    for(const {divisor,target} of this.pyramid)
      target.setSize(Math.max(1,Math.round(width/divisor)),Math.max(1,Math.round(height/divisor)));
  }
  draw(mat,from,to){
    mat.uniforms.frame.value=from.texture;
    mat.uniforms.pixel.value.set(1/from.width,1/from.height);
    this.renderer.setRenderTarget(to);
    this.quad.material=mat;
    this.quad.render(this.renderer);
  }
  render(){
    const r=this.renderer,p=this.pyramid;
    r.setRenderTarget(this.readBuffer);
    r.render(this.scene,this.camera);
    this.extract.uniforms.threshold.value=this.threshold;
    this.present.uniforms.strength.value=this.strength;
    // Each full-screen triangle covers the target, so clears add no value.
    const clear=r.autoClear;
    r.autoClear=false;
    this.draw(this.extract,this.readBuffer,p[0].target);
    for(let i=1;i<4;i++)this.draw(this.down,p[i-1].target,p[i].target);
    this.draw(this.scatter,p[0].target,p[4].target);
    this.draw(this.present,this.readBuffer,null);
    r.autoClear=clear;
  }
}
