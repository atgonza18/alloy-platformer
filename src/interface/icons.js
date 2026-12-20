// All four forms use the same studio colours as Kiln. SVG keeps the
// silhouettes and the fill meter sharp at phone and desktop sizes.
const alloy = `<defs>
  <radialGradient id="pearl" cx=".36" cy=".22" r=".8">
    <stop stop-color="#fffbfa"/><stop offset=".12" stop-color="#ede1ff"/>
    <stop offset=".32" stop-color="#9faad0"/><stop offset=".61" stop-color="#45567b"/>
    <stop offset=".76" stop-color="#273458"/><stop offset=".93" stop-color="#bbc9e2"/>
    <stop offset="1" stop-color="#ffe5c3"/>
  </radialGradient>
</defs>`;
const shapes = [
  '',
  `<path d="M2 31C4 27 11 29 15 23C20 12 28 12 34 23C38 29 45 26 46 31S33 35 25 35Q-1 38 2 31Z" fill="url(#pearl)" stroke="#ede5ff" stroke-width="1.3"/>
   <path d="M7 31C15 30 18 19 23 19" stroke="#fff" stroke-width="1.9" stroke-linecap="round" fill="none"/>`,
  `<path d="M14 6C19 2 38 4 38 9C38 15 10 12 10 19S38 25 38 20S10 17 10 30S38 36 38 31S10 30 10 39C10 44 31 45 36 41" fill="none" stroke="#1b1c42" stroke-width="5.7" />
   <path d="M14 6C19 2 38 4 38 9C38 15 10 12 10 19S38 25 38 20S10 17 10 30S38 36 38 31S10 30 10 39C10 44 31 45 36 41" stroke="#e7eaff" stroke-width="3.6" stroke-linecap="round" fill="none"/>`,
  `<circle cx="24" cy="25" r="16" fill="url(#pearl)" stroke="#eef0ff" stroke-width="1.25"/>
   <ellipse cx="18" cy="16" rx="4" ry="2" fill="#fff" transform="rotate(-27 18 16)"/>`,
  `<path d="M24 40C21 38 9 27 10 18A14 14 0 0 1 38 18C39 27 27 38 24 40Z" fill="url(#pearl)" stroke="#f1e5ff" stroke-width="1.3"/>
   <path d="M14 19Q15 10 21 10" stroke="white" fill="none" stroke-width="2" stroke-linecap="round"/>
   <circle cx="24" cy="43" r="2.5" fill="url(#pearl)" stroke="#feddb7"/>`
];
export function icon(form){
  const name='pearl-'+form;
  // Each control is self-contained so hiding Forge cannot hide a gradient.
  return '<svg class="form-icon" viewBox="0 0 48 48" aria-hidden="true">'+
    ((form===2?'':alloy)+shapes[form]).replaceAll('pearl',name)+'</svg>';
}
const starPath='M13 2Q14 1 15 4L18 10L25 11Q27 11 25 13L20 18L21 25Q21 27 19 26L13 22L7 26Q5 27 5 25L6 18L1 13Q-1 11 2 11L9 10Z';
export function coreRow(count,total,hall){
  const n=hall?1:total;
  let row='';
  for(let i=0;i<n;i++)row+='<svg viewBox="-2 -1 30 30" class="'+(i<count?'found':'')+'"><path d="'+starPath+'"/></svg>';
  return row;
}
