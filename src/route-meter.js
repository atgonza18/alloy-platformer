// Two small instruments on the existing Quicksilver display. Gameplay owns
// each timer. Only the segment changing this frame is written to the DOM.
const verbs={
  record:'Echo',replay:'Replay',anchor:'Anchor',swap:'Linked',pulse:'Pulse',vault:'Vault',
  ready:'Fold',glide:'Glide',dive:'Dive',guard:'Guard',crane:'Crane',spent:'Land'
};
const stages={
  pedals:'Pedals',parry:'Deflect',valves:'Valves',tickle:'Tickle',wheels:'Brakes',piston:'Piston',saved:'Safe',
  sweep:'Sweep',wing:'Wing',darts:'Darts',carry:'Catch',return:'Return',crest:'Crest',glide:'Glide',charge:'Ribbon'
};
export function routeMeter({cfg,p,body,$,put,cleanup,touch}){
  const rail=cfg.n===9, style=document.createElement('style');
  style.textContent=`
/* Park discoveries under the upper-left counters, away from the jumps. */
:is(.twinrail,.paperland) #hud:has(#banner.show) #way-note{opacity:0;visibility:hidden}
:is(.twinrail,.paperland) #way-note{left:max(18px,env(safe-area-inset-left));top:calc(max(14px,env(safe-area-inset-top)) + 174px);transform:translateY(-5px);max-width:min(31vw,310px)}
:is(.twinrail,.paperland) #way-note.show{transform:none}
:is(.twinrail,.paperland) #way-note .in{gap:1px 8px;padding:8px 12px}
:is(.twinrail,.paperland) #way-note .t{font-size:17px}
:is(.twinrail,.paperland) #way-note svg{width:32px;height:32px}
@media(max-width:680px),(max-height:480px){
:is(.twinrail,.paperland) #way-note{max-width:80vw;top:auto;bottom:28%;left:max(12px,env(safe-area-inset-left))}
:is(.twinrail,.paperland) #way-note .in{grid-template-columns:auto auto;align-items:center}
:is(.twinrail,.paperland) #way-note .in .k,:is(.twinrail,.paperland) #way-note .in .s{display:none}
:is(.twinrail,.paperland) #way-note .t{font-size:12px}
:is(.twinrail,.paperland) #way-note svg{width:17px;height:17px;grid-row:auto}
}
.paperland #hud:has(#garden-guide.duel:not([hidden])) #banner.show{visibility:hidden}
.route-duel :is(#way-chip,#way-note,#banner,#sector-card,#hint){display:none!important}
.route-duel #boss-bar:not([hidden]){display:flex;align-items:center;justify-content:center;gap:8px;top:calc(max(19px,env(safe-area-inset-top)) + 43px);width:max-content;padding:4px 13px;background:linear-gradient(115deg,#102336ed,#12162cce);border-radius:15px 4px;box-shadow:0 1px 0 #f2b96699}
.route-duel #boss-bar b{margin:0;font:italic 720 12px/1.23 var(--display-round);color:#fff4ce}
.route-duel #boss-bar span{grid-template-columns:repeat(3,19px);gap:3px}
.route-duel #boss-bar i{height:6px;margin:0;background:#746b67;box-shadow:inset 0 .5px #fffffc4a}
.route-duel #boss-bar i.done{background:linear-gradient(#c9fff2,#54d4ce);box-shadow:0 0 6px #5ccdeaa3}
.route-duel #boss-bar i.next{background:linear-gradient(#fff5a7,#f99448)}
.route-duel #garden-guide{flex-wrap:nowrap;max-width:52vw;min-height:35px}
.route-duel #garden-guide.cue #garden-key,.route-duel #garden-guide.duel.urgent.cue{color:#fff9eb}
.route-duel #garden-guide.cue #jet-meter{background:#ffbc63}
.route-duel #garden-guide.cue{box-shadow:0 0 0 1.5px #ffe89e,0 0 12px #f8a134;background:linear-gradient(105deg,#42252a,#662625)}
#power-status .link-rail{position:absolute;left:0;right:1px;bottom:-5px;background:#11192aba;box-shadow:0 .5px 0 #ffefe785;border-radius:4px;overflow:hidden}
#power-status .link-rail i{display:block;height:3px;background:#9fffee;transform-origin:left}
#power-status .link-rail i.accent{background:#ffd47b}
:is(.twinrail,.paperland) #power-status{width:max-content;white-space:nowrap}
@media(orientation:portrait),(max-width:610px){
.route-duel #garden-guide{width:max-content;max-width:92vw;top:calc(max(18px,env(safe-area-inset-top)) + 83px)}
.route-duel #boss-bar:not([hidden]){top:calc(max(18px,env(safe-area-inset-top)) + 130px)}
}
@media(orientation:landscape) and (max-height:485px){
.route-duel #garden-guide{top:max(6px,env(safe-area-inset-top));font-size:11px;min-height:28px;max-width:45vw;padding:4px 11px}
.route-duel #boss-bar:not([hidden]){top:calc(max(6px,env(safe-area-inset-top)) + 33px);padding:2px 8px}
.route-duel #boss-bar b{font-size:10px}
}`;
  document.head.append(style);
  const meter=document.createElement('span'),line=document.createElement('i');
  meter.className='link-rail';meter.append(line);$('power-status').append(meter);
  const bar=$('boss-bar'),dots=Array.from(bar.querySelectorAll('i')),label=bar.querySelector('b');
  const guide=$('garden-guide'),jet=$('jet-meter'),before=jet.style.transform;
  cleanup.push(()=>{style.remove();meter.remove();jet.style.transform=before;guide.classList.remove('charging','cue')});
  let last=-1,prev='';
  return function update(pad,hot,objective){
    const status=rail?p.linkStatus:p.paperStatus, relay=rail?p.tolliver?.relay:p.pleat;
    const duel=!!(p.boss&&!p.won);
    if(body.contains('route-duel')!==duel)body.toggle('route-duel',duel);
    if(bar.hidden===duel)bar.hidden=!duel;
    if(p.owned&&status){
      const val=Math.round(100*status.fill), timer=!!(status.seconds>.03&&!['ready','spent'].includes(status.kind));
      const word=status.perfect&&status.kind==='record'?'Vault!':
        !rail && status.charged && status.kind==='glide' && !duel ? 'Charged' : verbs[status.kind]||cfg.power.verb;
      put('pow-name',word+(timer?' '+Math.ceil(status.seconds*10)/10+'s':''));
      const strike=!rail && (objective.startsWith('Strike') || !duel && status.kind==='glide');
      put('forge',touch&&!pad?'':strike?(pad?'X':'F'):pad?'LT':'Q');
      if(last!==val){line.style.transform='scaleX('+val/100+')';last=val;}
      line.classList.toggle('accent',!!status.perfect||!!status.charged||!!relay?.lock);
    }
    // During a catch the bar drains through the actual input window.
    // The darts also give an early release cue for the next wingbeat.
    const catchNow=!rail && p.mode==='ride' && !p.latched && p.modeAge>=.18 && p.modeAge<=1.04;
    const alert=catchNow || (!rail && relay?.stage==='darts' && p.atk?.fired && !p.atk.crossed && !p.guardT);
    const fraction=catchNow ? (1.04-p.modeAge)/.86 : relay?.warning;
    const warn=duel && hot && fraction>0;
    guide.classList.toggle('charging',!!warn);
    guide.classList.toggle('cue',!!(duel && (relay?.lock||alert)));
    if(warn)jet.style.transform='scaleX('+Math.min(1,fraction)+')';
    if(!duel)return;
    const done=Math.min(3,p.lit||0);
    const sub=relay?.stage, name=!rail&&p.mode==='ride'&&p.latched?'Tied':stages[sub]||'';
    const counter=rail&&relay?.goal&&sub!=='saved'?' '+relay.charges+'/'+relay.goal:'';
    const title=cfg.boss+(name?'  ·  '+name+counter:'');
    if(prev!==title+done){
      prev=title+done;label.textContent=title;bar.setAttribute('aria-label',title);
      dots.forEach((d,i)=>{d.classList.toggle('next',i===done);d.classList.toggle('done',i<done)});
    }
  };
}
