import { PALETTE } from '../lib/groups.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
/** Estilo en línea con el color del grupo en --d. */
export const dot = g => `--d:${PALETTE[(g?.colorIndex ?? 0) % PALETTE.length]}`;
export const groupColor = g => PALETTE[(g?.colorIndex ?? 0) % PALETTE.length];
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)', EASE_IN = 'cubic-bezier(.4,0,1,1)', EASE_IO = 'cubic-bezier(.4,0,.2,1)';
export const vibrate = () => { try { navigator.vibrate?.(20); } catch { /* sin vibración */ } };
/** Pequeña sacudida de un elemento (precio vacío). */
export function nudge(el) {
  el.classList.remove('nudge'); void el.offsetWidth;
  if (!reduceMotion()) el.classList.add('nudge');
}
