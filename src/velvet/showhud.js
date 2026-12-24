// Showtime on the picture: a slim row of golden theatre lamps under the clock, lit by applause, and the word the house calls out.
// createShowHud() -> { frame(p, dt), event(e, p, d), dispose() }.  showSound(e, d, p, sfx): what the house sounds like when it loves him.
import { crowd } from './sounds.js';
const N = 9, CSS = `
#show9{position:absolute;right:max(19px,env(safe-area-inset-right));top:calc(max(16px,env(safe-area-inset-top)) + clamp(33px,3.9vw,52px) + 12px);width:172px;pointer-events:none;opacity:0;transform:translateY(-6px);transition:opacity .35s,transform .35s;text-align:right;z-index:1}
#show9.on{opacity:1;transform:none}
#show9 .rail{position:relative;display:flex;justify-content:space-between;padding:5px 9px 6px;border-radius:14px;background:linear-gradient(#ffe9a8,#c98a2c 38%,#7c4413);box-shadow:0 3px 10px #10041ca0,inset 0 1px 0 #fff6d8,inset 0 -1px 2px #3b1606}
#show9 .rail:before{content:"";position:absolute;inset:3px;border-radius:11px;background:linear-gradient(#2c0713,#4a0d1f);box-shadow:inset 0 1px 4px #0a0106}
#show9 i{position:relative;width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#8a5a3c,#4b2417 60%,#2a100c);box-shadow:0 0 0 1px #d29a4766}
#show9 i:after{content:"";position:absolute;inset:0;border-radius:50%;opacity:var(--k,0);background:radial-gradient(circle at 42% 36%,#fffdf0,#ffe08a 45%,#ffa93a);box-shadow:0 0 7px 2px #ffc65ad0,0 0 15px 4px #ff9a2e70}
#show9.star i:after{background:radial-gradient(circle at 42% 36%,#fff,#fff0b8 45%,#ff7fa0);box-shadow:0 0 8px 3px #ffd98ae0,0 0 18px 6px #ff4f7a90}
#show9 b{display:block;margin-top:5px;padding-right:3px;color:#fff1cf;font:italic 750 clamp(17px,1.7vw,24px)/1.05 var(--display-round,"Avenir Next","Trebuchet MS",sans-serif);text-shadow:0 2px 0 #3a0a1c,0 0 10px #220410,0 0 3px #220410;white-space:nowrap;opacity:0;transition:opacity .22s}
#show9 b small{color:#ffc65a;font:inherit;font-size:.72em;margin-left:6px}
#show9 b.on{opacity:1}#show9 b.pop{animation:show9pop .34s cubic-bezier(.2,1.7,.4,1)}
#show9 .num{height:4px;margin:5px 4px 0;border-radius:3px;background:#22040fb0;overflow:hidden;display:none}#show9 .num u{display:block;height:100%;width:100%;transform-origin:left;background:linear-gradient(90deg,#ffb23e,#fff3c4);border-radius:3px}
#show9.dance .num{display:block}#show9.dance.warn .num u{background:#ff5b6e}
@keyframes show9pop{from{transform:scale(.6) rotate(-4deg)}to{transform:none}}
@media (max-width:820px),(max-height:500px){#show9{width:112px}#show9 .rail{padding:4px 6px}#show9 i{width:7px;height:7px}#show9 b{font-size:15px;margin-top:4px}}
@media (prefers-reduced-motion:reduce){#show9{transition:none;transform:none}#show9 b.pop{animation:none}}`;
export function createShowHud() {
  const host = document.getElementById('hud'), css = document.createElement('style'), el = document.createElement('div'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; css.textContent = CSS; el.id = 'show9'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="rail">' + '<i></i>'.repeat(N) + '</div><div class="num"><u></u></div><b></b>'; document.head.append(css); host?.append(el);
  const lamps = [...el.querySelectorAll('i')], word = el.querySelector('b'), bar = el.querySelector('u'), was = new Float32Array(N).fill(-1), on = {}; let love = 0, t = 0, text = '', k0 = -1, pop = 0;
  const flag = (n, q, k) => { if (on[k] !== q) { on[k] = q; n.classList.toggle(k, q); } };
  return {
    frame(p, dt) {
      const S = p.show9; if (!S) return; t += dt; const star = S.star > 0, num = S.number?.on ? S.number : null, seen = p.mode === 'run' && !p.watching && !p.draining && !p.won && (S.love > 0.012 || star || !!num); flag(el, seen, 'on'); if (!seen) return;
      flag(el, star, 'star'); flag(el, !!num, 'dance'); love += ((star ? S.star / 12 : S.love) - love) * -Math.expm1(-dt * 9);
      for (let i = 0; i < N; i++) { let k = Math.min(1, Math.max(0, love * N - i)); if (star && !calm) k *= 0.62 + 0.38 * Math.sin(t * 11 - i * 1.3); else if (!calm && love > 0.85) k *= 0.86 + 0.14 * Math.sin(t * 6 + i); k = Math.round(k * 25) / 25; if (k !== was[i]) { was[i] = k; lamps[i].style.setProperty('--k', k); } }
      if (num) { flag(el, num.out > 0.35, 'warn'); const k = Math.round(num.k * 100) / 100; if (k !== k0) { k0 = k; bar.style.transform = `scaleX(${k})`; } }
      const show = S.wordT > 0 && !!S.word, w = show ? S.word + '|' + (S.combo > 1 && !star && !num ? S.combo : '') : ''; if (show && w !== text) { text = w; const [a, c] = w.split('|'); word.textContent = a; if (c) { const q = document.createElement('small'); q.textContent = '×' + c; word.append(q); } word.classList.remove('pop'); on.pop = false; pop = 2; } else if (pop && !--pop) flag(word, true, 'pop'); if (!show) text = ''; word.classList.toggle('on', show);
    },
    event() {},
    dispose() { el.remove(); css.remove(); }
  };
}
const hz = m => 440 * 2 ** ((m - 69) / 12), SCALE = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95];
let roseN = 0;
export function showSound(e, d, p, s) {
  if (!e.startsWith('show:')) return false; const S = p.show9; switch (e) {
    case 'show:love': { const n = Math.min(9, S?.combo || 1); s.bell(hz(SCALE[n]), 0.7, 0.035 + 0.004 * n); if (d.n > 0.045) crowd.claps(s, 0.25 + 0.05 * n, 0.6 + 0.08 * n, 6 + 2 * n, 0.05); return true; }
    case 'show:rose': if (roseN++ % 2 === 0) s.bell(hz(SCALE[roseN % 5] + 12), 0.35, 0.018); return true;
    case 'show:star': [62, 69, 74, 78, 81, 86, 90, 93].forEach((m, i) => s.bell(hz(m), 1.4, 0.075, i * 0.055)); s.fanfare(); crowd.applause(s, 1); return true;
    case 'show:starend': [86, 81, 78, 74].forEach((m, i) => s.bell(hz(m), 0.8, 0.045, i * 0.09)); return true;
    case 'show:wave': [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => s.bell(hz(m), 0.9, 0.06, i * 0.045)); s.noise(0.9, 500, 2600, { vol: 0.12, q: 0.7, attack: 0.3, rev: 0.6 }); crowd.claps(s, 0.7, 1.4, 26, 0.3); return true;
    case 'show:number': [69, 74, 78, 81].forEach((m, i) => s.bell(hz(m), 1, 0.06, i * 0.1)); return true;
    case 'show:numberhop': d ? s.bell(hz(93), 0.6, 0.07) : [0, 0.3, 0.6].forEach((q, i) => s.bell(hz(81 + i * 2), 0.3, 0.055, q)); return true;
    case 'show:numberwon': [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => s.bell(hz(m), 1.5, 0.07, i * 0.07)); crowd.ovation(s); return true;
    case 'show:numberlost': [78, 74, 69].forEach((m, i) => s.bell(hz(m), 0.6, 0.04, i * 0.13)); return true;
    case 'show:slow': s.noise(1.4, 900, 180, { vol: 0.14, q: 0.8, attack: 0.05, rev: 0.6 }); return true;
  } return true;
}
