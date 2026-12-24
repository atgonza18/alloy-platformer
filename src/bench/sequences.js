import {CatmullRomCurve3,Vector3} from '../lib.js';
import {clamp,mix,smooth} from './kit.js';

// The camera travels backwards down the river to become the chase camera.
// Interpolate time along each beat so it can linger on the two moving models.
const spline = pts=>new CatmullRomCurve3(pts.map(p=>new Vector3(...p)));
const track=spline([[38,18.2,-67.8],[33,18.1,-65.2],[20,19.6,-62],[10.5,19,-58],[2.5,23,-38],[-1.6,17,-11],[-1.3,9.2,8.8],[-.3,5.3,13.34],[0,3.54,13.72]]);
const aim=spline([[35.7,16.28,-78.7],[32,15.85,-76],[18,15.36,-76],[10.4,14.25,-74],[3.5,10.6,-61],[0,1,-28],[0,.55,-6],[0,.95,4],[0,1.17,7]]);
const pt=new Vector3(),ahead=new Vector3();
const ramp=(g,start,end)=>smooth((g-start)/(end-start));
export function shot(p,g,want,look,defaultFov,aspect) {
  const tall=aspect<1;
  if(p.mode==='tour'){
    const u=clamp(g/5.35), v=u*u*(3-2*u)*.66+u*.34;
    track.getPoint(v,pt);aim.getPoint(v,ahead);
    const settle=ramp(g,4.35,5.35);
    if(tall){pt.y+=.95;pt.z+=3.25;}
    want.lerpVectors(pt,want,settle);look.lerpVectors(ahead,look,settle);
    return mix(tall?76:49+8*ramp(g,.7,3.3),defaultFov,settle);
  }
  if(p.mode==='memory'){
    // A macro shot of the key turning, then the letter rising from the box.
    const t=p.calm?4.8:g, k=ramp(t,1.7,3.12), h=ramp(t,2.7,3.75);
    const reach=Math.max(1,1.52/aspect);
    pt.set(-3.1-.9*k,5.29+2.26*k+1.55*h,mix(-65.2+4.28*reach,-63.3+Math.max(4.56,5.84/aspect),k));
    pt.z+=Math.sin(k*Math.PI)*1.44;
    ahead.set(-4,5.48+2.69*h,-65.15+1.88*k);

    // A remote pickup can be above the shelf or under the desk. Cut under
    // the ink fade instead of flying the camera through solid furniture.
    const settle=p.calm ? 1 : p.atDrawer ? ramp(t,0,.56)*(1-ramp(t,8.4,9.2))
      : +(t>=.25 && t<8.93);
    want.lerpVectors(want,pt,settle);look.lerpVectors(look,ahead,settle);
    return mix(defaultFov,45+2*h,settle);
  }
  return defaultFov;
}

const style=`
.bench-scene #hud,.bench-scene #touch{visibility:hidden!important;pointer-events:none!important}
#bench-reel{display:none;position:fixed;inset:0;z-index:7;user-select:none;pointer-events:none;
  color:#fff2d2;text-align:center;overflow:hidden;font-family:Georgia,serif;
  background:linear-gradient(#150c1726,transparent 23% 58%,#10091820 77%,#100915bb)}
.bench-scene #bench-reel{display:block}
#bench-reel .caption{position:absolute;bottom:max(14%,env(safe-area-inset-bottom));width:100%;
  text-shadow:0 3px 2px #140b0ffc,0 0 24px #11080ffd;will-change:opacity}
#bench-reel .stamp{display:flex;align-items:center;justify-content:center;gap:.86em;line-height:1}
#bench-reel .stamp span{font:700 clamp(10px,1.23vw,17px) var(--font-body,system-ui);
  text-transform:uppercase;letter-spacing:.27em;color:#ffdfa2}
#bench-reel .stamp:before,#bench-reel .stamp:after{content:'';height:1px;width:min(11vw,140px);background:linear-gradient(90deg,transparent,#e3aa60)}
#bench-reel .stamp:after{transform:scaleX(-1)}
#bench-reel strong{display:block;letter-spacing:-.038em;line-height:1.12;font-family:Georgia,serif;
  font-weight:600;font-size:clamp(33px,min(8.6vw,12vh),110px);margin-top:.09em;font-style:italic}
#bench-reel small{position:absolute;bottom:max(24px,env(safe-area-inset-bottom));right:max(26px,env(safe-area-inset-right));
  color:#ffebbd;text-shadow:0 1px 4px #000;font:650 14px var(--font-body,system-ui)}
.bench-story #bench-reel .caption{display:none}
.bench-story #bench-reel:after{content:'';position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse at center,#45241d,#160c14 80%);opacity:var(--ink,0)}
.bench-scene:has(#pause:not(.hidden)) #bench-reel{display:none}
@media(max-width:600px){#bench-reel .caption{bottom:20%}#bench-reel strong{font-size:10.8vw}}
`;
export function reel(touch){
  const tag=document.createElement('div');tag.id='bench-reel';
  tag.innerHTML=`<style>${style}</style><div class="caption"><div class="stamp"><span>Maker’s workshop</span></div><strong>The Workbench</strong></div><small></small>`;
  document.body.append(tag);
  const cap=tag.querySelector('.caption'),skip=tag.querySelector('small');
  return { frame(p) {
    if(p.mode!=='tour'&&p.mode!=='memory')return;
    const screen=p.mode==='memory'?'Close':'Skip';
    const text= document.body.classList.contains('gamepad')?'A   ·   '+screen:touch?'Tap to '+screen.toLowerCase():'Space   ·   '+screen;
    if(skip.textContent!==text)skip.textContent=text;
    if(p.mode==='memory'){
      const t=p.modeAge;
      const ink=p.calm || p.atDrawer ? 0 : t<1
        ? ramp(t,0,.19)*(1-ramp(t,.31,.6))
        : ramp(t,8.56,8.86)*(1-ramp(t,9,9.2));
      const value=ink.toFixed(2);
      if(tag.style.getPropertyValue('--ink')!==value)tag.style.setProperty('--ink',value);
    }
    if(p.mode==='tour')cap.style.opacity=(ramp(p.modeAge,.25,.91)*(1-ramp(p.modeAge,2.8,3.6))).toFixed(2);
  },dispose(){tag.remove();}};
}
