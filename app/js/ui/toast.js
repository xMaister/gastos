// Aviso inferior: texto y, si hay acción, Deshacer en amarillo. Dura 4 s.
const DURATION = 4000;
let timer = 0, undoFn = null;
const el = id => document.getElementById(id);

function hide() {
  clearTimeout(timer); el('toast').classList.remove('show'); undoFn = null;
  if (document.activeElement === el('undo')) el('undo').blur(); // el foco no se queda en un aviso oculto
}

export function showToast(text, { onUndo, color } = {}) {
  const tm = el('tm');
  tm.textContent = text;
  if (color) { const i = document.createElement('i'); i.style.setProperty('--d', color); tm.prepend(i); }
  el('undo').hidden = !onUndo;
  undoFn = onUndo || null;
  el('toast').classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(hide, DURATION);
}
export const hideToast = hide;

document.addEventListener('click', e => {
  if (e.target.closest('#undo')) { const fn = undoFn; hide(); fn?.(); }
});
