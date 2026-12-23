// Fullscreen the document so the HUD and the touch layer stay with the canvas.
// On iPhones without element fullscreen, give the reachable web-app route instead.
export function installDisplay() {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('[data-alloy-display]')];
  const home = matchMedia('(display-mode: standalone)');
  const phone = /iPhone|iPod|iPad/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const capable = !!((root.requestFullscreen && document.fullscreenEnabled !== false) ||
    (root.webkitRequestFullscreen && document.webkitFullscreenEnabled !== false));
  const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const tips = document.getElementById('screen-note');
  function setHelp(visible) {
    tips.hidden = !visible;
    for (const b of buttons) if (!b.dataset.hud) b.setAttribute('aria-expanded', String(visible));
  }
  function update() {
    const installed = home.matches || !!navigator.standalone;
    const title = active() ? 'Exit full screen' : capable ? 'Full screen' : 'Play full screen';
    for (const b of buttons) {
      b.hidden = installed || (!capable && (!phone || b.dataset.hud));
      b.title = title;
      b.setAttribute('aria-label', title);
      if (!b.dataset.hud) b.textContent = title;
      if (capable) b.setAttribute('aria-pressed', String(active()));
    }
    root.classList.toggle('expanded-screen', active());
    setHelp(false);
  }
  async function toggle(e) {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.blur();
    if (!capable) {
      setHelp(tips.hidden);
      return;
    }
    try {
      if (active()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } catch {
      tips.textContent = phone ? 'Open the game link in Safari. Tap Share → Add to Home Screen. Turn on Open as Web App and tap Add.' :
        'This window blocked full screen. Open the game in its own browser tab and use the View menu.';
      setHelp(true);
      if (document.getElementById('pause').classList.contains('hidden') &&
          !document.getElementById('options').open) {
        const alert = document.getElementById('screen-toast');
        alert.textContent = tips.textContent;
        alert.hidden = false;
        clearTimeout(alert.t);
        alert.t = setTimeout(() => { alert.hidden = true; }, 4200);
      }
    }
  }
  for (const b of buttons) b.addEventListener('click', e => {
    if (!b.dataset.hud) b.closest('.card, dialog')?.querySelector('.screen-help-slot')?.append(tips);
    toggle(e);
  });
  for (const name of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(name, update);
  home.addEventListener?.('change', update);
  document.getElementById('options').addEventListener('close', () => setHelp(false));
  // Hiding the help reflows the centred card. Wait until click has targeted
  // Resume, otherwise a finger can lift over a different button.
  document.getElementById('btn-resume').addEventListener('click', () => setHelp(false), true);
  update();
}
