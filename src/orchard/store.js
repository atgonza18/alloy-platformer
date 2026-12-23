// The sculpted pieces and painted textures travel in their own file and are only fetched for this level.
export let INDEX, OUTLINE, BLOB, TEX;
export async function openStore() {
  if (BLOB) return; const el = document.getElementById('alloy-orchard'); let j;
  if (el) j = JSON.parse(el.textContent); else { const r = await fetch('orchard.json'); if (!r.ok) throw new Error('orchard ' + r.status); j = await r.json(); }
  ({ INDEX, OUTLINE, BLOB, TEX } = j);
}
