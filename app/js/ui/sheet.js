import { $, reduceMotion, EASE_OUT, EASE_IN } from './dom.js';
import { isDateMenuOpen, closeDateMenu } from './datemenu.js';

// Hoja inferior con el fondo oscurecido. Entra en 280 ms y sale en 220 ms.
export const isSheetOpen = () => !$('sheet').hidden;

export function showSheet(html, { label = 'Gasto' } = {}) {
  const sheet = $('sheet'), dim = $('dim'), was = isSheetOpen();
  closeDateMenu();
  [dim, sheet].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  sheet.innerHTML = html;
  sheet.setAttribute('aria-label', label);
  dim.hidden = false; sheet.hidden = false;
  sheet.scrollTop = 0;
  document.activeElement?.blur?.(); // ningún campo se enfoca solo
  if (reduceMotion()) return;
  if (was) sheet.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 180, easing: EASE_OUT });
  else {
    dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    sheet.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 280, easing: EASE_OUT });
  }
}

export async function closeSheet() {
  const sheet = $('sheet'), dim = $('dim');
  if (!isSheetOpen()) return;
  closeDateMenu();
  document.activeElement?.blur?.();
  if (!reduceMotion()) await Promise.all([
    dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished,
    sheet.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 220, easing: EASE_IN, fill: 'forwards' }).finished,
  ]).catch(() => {});
  dim.hidden = true; sheet.hidden = true; sheet.innerHTML = '';
  [dim, sheet].forEach(el => el.getAnimations().forEach(a => a.cancel()));
}

document.addEventListener('click', e => { if (e.target.id === 'dim') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && isSheetOpen() && !isDateMenuOpen()) closeSheet(); });
