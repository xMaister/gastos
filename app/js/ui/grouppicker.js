import { ICONS } from './icons.js';
import { $, esc, dot, reduceMotion, EASE_OUT } from './dom.js';

/** Solo el grupo elegido con un lápiz; el lápiz despliega los demás (hojas de editar gasto y fijo). */
export function groupPickerHTML(list, current) {
  const g = list.find(x => x.id === current);
  return `<div class="eg1" id="e-g"><span class="g sel" data-cur="${esc(current)}" style="${dot(g)}"><i></i><span>${esc(g?.name ?? '')}</span></span><button type="button" class="pen" data-act="pen" aria-label="Cambiar grupo" aria-expanded="false">${ICONS.pencil}</button></div>`
    + `<div class="egs" id="e-groups" hidden>${list.map(x => `<button type="button" class="g${x.id === current ? ' sel' : ''}" data-eg="${esc(x.id)}" style="${dot(x)}"><i></i><span>${esc(x.name)}</span></button>`).join('')}</div>`;
}

export const pickedGroup = () => $('e-g')?.querySelector('.g')?.dataset.cur;

function togglePen(open) {
  const l = $('e-groups'); if (!l) return;
  l.hidden = !open;
  $('e-g').querySelector('.pen').setAttribute('aria-expanded', String(open));
  $('e-g').classList.toggle('open', open);
  if (open && !reduceMotion()) [...l.children].forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 20, easing: EASE_OUT, fill: 'backwards' }));
}

document.addEventListener('click', ev => {
  if (!ev.target.closest('#sheet')) return;
  const gb = ev.target.closest('[data-eg]');
  if (gb) {
    const cur = $('e-g').querySelector('.g');
    cur.dataset.cur = gb.dataset.eg; cur.setAttribute('style', gb.getAttribute('style')); cur.innerHTML = gb.innerHTML;
    $('e-groups').querySelectorAll('.g').forEach(x => x.classList.toggle('sel', x === gb));
    togglePen(false);
    if (!reduceMotion()) cur.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 220, easing: EASE_OUT });
    return;
  }
  if (ev.target.closest('[data-act="pen"]')) togglePen($('e-groups').hidden);
});
