import { ICONS } from './icons.js';
import { $, esc, reduceMotion, EASE_OUT } from './dom.js';
import { addDays, dateKey } from '../lib/dates.js';

/**
 * Menú de fecha junto a `anchorEl`: Hoy, Ayer, Otro día y Cada mes (cuadrícula del 1 al 28).
 * `current` y el resultado: {t:'hoy'} | {t:'ayer'} | {t:'fecha', d} | {t:'mes', day}.
 * Con {only:'days'} solo muestra la cuadrícula (hoja de Fijos).
 */
let open = null; // { anchor, onPick, opts }

export const isDateMenuOpen = () => !!open;

export function closeDateMenu() {
  if (!open) return;
  open.anchor.setAttribute('aria-expanded', 'false');
  $('menu').hidden = true;
  open = null;
}

export function openDateMenu(anchorEl, current, onPick, opts = {}) {
  if (open?.anchor === anchorEl) { closeDateMenu(); return; }
  closeDateMenu();
  const menu = $('menu'), today = dateKey(new Date());
  const t = current?.t || 'hoy', day = t === 'mes' ? current.day : 1;
  const grid = Array.from({ length: 28 }, (_, i) => `<button type="button" role="menuitemradio" aria-checked="${i + 1 === day}" data-d="${i + 1}"${i + 1 === day ? ' class="on"' : ''}>${i + 1}</button>`).join('');
  const days = `<div id="m-days"${opts.only === 'days' ? '' : ' hidden'}><div class="mh">${opts.only === 'days' ? '' : `<button type="button" id="m-back" aria-label="Volver">${ICONS.back}</button>`}Cada mes, el día</div><div class="dg">${grid}</div></div>`;
  const main = opts.only === 'days' ? '' : `<div id="m-main">
    <button type="button" role="menuitem" data-w="hoy"${t === 'hoy' ? ' class="on"' : ''}>Hoy</button>
    <button type="button" role="menuitem" data-w="ayer"${t === 'ayer' ? ' class="on"' : ''}>Ayer</button>
    <label role="menuitem" data-w="fecha"${t === 'fecha' ? ' class="on"' : ''}>${ICONS.calendar}Otro día<input type="date" id="dpick" max="${today}" value="${t === 'fecha' ? esc(current.d) : ''}" aria-label="Otro día"></label>
    <button type="button" role="menuitem" data-w="mes"${t === 'mes' ? ' class="on"' : ''}>${ICONS.repeat.replace(/ width="13" height="13"/, '')}Cada mes<small>día ${day}</small></button>
  </div>`;
  menu.innerHTML = main + days;
  menu.classList.toggle('wide', opts.only === 'days');
  menu.hidden = false;
  open = { anchor: anchorEl, onPick, opts };
  anchorEl.setAttribute('aria-expanded', 'true');
  place();
  if (!reduceMotion()) menu.animate([{ opacity: 0, transform: 'translateY(-6px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: EASE_OUT });
}

// Debajo del botón, alineado a su derecha; encima si abajo no cabe.
function place() {
  const menu = $('menu'), app = $('app').getBoundingClientRect(), a = open.anchor.getBoundingClientRect();
  menu.style.right = Math.max(8, app.right - a.right) + 'px';
  let top = a.bottom - app.top + 6;
  if (top + menu.offsetHeight > app.height - 8) top = Math.max(8, a.top - app.top - 6 - menu.offsetHeight);
  menu.style.top = top + 'px';
}

function showDays(on) {
  $('m-main').hidden = on; $('m-days').hidden = !on;
  $('menu').classList.toggle('wide', on);
  place();
  if (!reduceMotion()) $(on ? 'm-days' : 'm-main').animate([{ opacity: 0, transform: `translateX(${on ? 12 : -12}px)` }, { opacity: 1, transform: 'none' }], { duration: 180, easing: EASE_OUT });
}

function pick(result) { const fn = open.onPick; closeDateMenu(); fn(result); }

document.addEventListener('click', e => {
  if (!open || !e.target.closest('#menu')) return;
  if (e.target.closest('#m-back')) { showDays(false); return; }
  const d = e.target.closest('button[data-d]');
  if (d) { pick({ t: 'mes', day: +d.dataset.d }); return; }
  const b = e.target.closest('button[data-w]');
  if (!b) return;
  if (b.dataset.w === 'mes') showDays(true); else pick({ t: b.dataset.w });
});
document.addEventListener('change', e => {
  if (!open || e.target.id !== 'dpick' || !e.target.value) return;
  const today = dateKey(new Date()), v = e.target.value;
  if (v > today) return;
  pick(v === today ? { t: 'hoy' } : v === addDays(today, -1) ? { t: 'ayer' } : { t: 'fecha', d: v });
});
document.addEventListener('pointerdown', e => { if (open && !e.target.closest('#menu') && !open.anchor.contains(e.target)) closeDateMenu(); });
document.addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.preventDefault(); const a = open.anchor; closeDateMenu(); a.focus?.(); } });
addEventListener('resize', () => { if (open) place(); });
