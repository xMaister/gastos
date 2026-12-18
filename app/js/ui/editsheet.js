import { ICONS } from './icons.js';
import { showSheet, closeSheet } from './sheet.js';
import { $, esc, dot, reduceMotion, EASE_OUT, nudge } from './dom.js';
import { orderByUse } from '../lib/groups.js';
import { parseAmount, formatEUR, amountToInput } from '../lib/money.js';
import { cleanText } from '../lib/text.js';
import { addDays, shortDate } from '../lib/dates.js';

let ctx = null, openId = null;
const sheetDay = (key, today) => key === today ? 'Hoy' : key === addDays(today, -1) ? 'Ayer' : shortDate(key);
const groupOf = id => ctx.store.state.groups.find(g => g.id === id);
const activeRule = e => e.recurringId && ctx.store.state.rules.find(r => r.id === e.recurringId && r.active);

/** Hoja para editar un gasto sin salir de Gastos: etiqueta rellena, grupo con lápiz, fijo, Borrar y Guardar cambios. */
export function openEditSheet(c, id) {
  ctx = c;
  const { expenses, groups } = ctx.store.state, today = ctx.today();
  const e = expenses.find(x => x.id === id);
  if (!e) return;
  openId = id;
  const g = groupOf(e.groupId), rule = activeRule(e);
  const list = orderByUse(groups, expenses, today);
  if (g && !list.includes(g)) list.unshift(g);
  showSheet(`<div data-sheet="edit"><div class="grab"></div>
 <div class="etag" id="etag">
  <div class="f"><input id="e-desc" type="text" value="${esc(e.desc)}" placeholder="Qué es" aria-label="Qué es" maxlength="60" enterkeyhint="next"><label class="day eday">${ICONS.calendar}<span id="e-dayt">${esc(sheetDay(e.date, today))}</span><input type="date" id="e-date" value="${esc(e.date)}" max="${today}" aria-label="Día del gasto"></label></div>
  <div class="f pr"><div class="w"><input id="e-price" type="text" inputmode="decimal" value="${esc(amountToInput(e.amountCents))}" placeholder="0,00" aria-label="Precio" enterkeyhint="done" maxlength="9"><span>€</span></div></div>
 </div>
 <div class="eg1" id="e-g"><span class="g sel" data-cur="${esc(e.groupId)}" style="${dot(g)}"><i></i><span>${esc(g?.name ?? '')}</span></span><button type="button" class="pen" data-act="pen" aria-label="Cambiar grupo" aria-expanded="false">${ICONS.pencil}</button></div>
 <div class="egs" id="e-groups" hidden>${list.map(x => `<button type="button" class="g${x.id === e.groupId ? ' sel' : ''}" data-eg="${esc(x.id)}" style="${dot(x)}"><i></i><span>${esc(x.name)}</span></button>`).join('')}</div>`
    + (rule ? `<div class="row"><span>Se repite cada mes<small>El día ${rule.day} de cada mes</small></span><button type="button" data-act="stop">Dejar de repetir</button></div>` : '')
    + '<div class="eacts"><button type="button" class="del" data-act="del">Borrar</button><button type="button" class="save" data-act="upd">Guardar cambios</button></div></div>', { label: 'Gasto' });
}

function togglePen(open) {
  const l = $('e-groups'); if (!l) return;
  l.hidden = !open;
  $('e-g').querySelector('.pen').setAttribute('aria-expanded', String(open));
  $('e-g').classList.toggle('open', open);
  if (open && !reduceMotion()) [...l.children].forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 20, easing: EASE_OUT, fill: 'backwards' }));
}

const undo = () => ctx.store.undo();

async function act(a) {
  const store = ctx.store, e = store.state.expenses.find(x => x.id === openId);
  if (!e) { closeSheet(); return; }
  if (a === 'upd') {
    const cents = parseAmount($('e-price').value);
    if (!cents) { $('e-price').focus(); nudge($('etag')); return; }
    const desc = cleanText($('e-desc').value), today = ctx.today(), d = $('e-date').value;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : e.date;
    const groupId = $('e-g').querySelector('.g').dataset.cur || e.groupId;
    store.updateExpense(e.id, { desc, amountCents: cents, groupId, date });
    await closeSheet();
    ctx.toast(`Cambiado: ${desc || groupOf(groupId)?.name || ''}  ${formatEUR(cents)}`, { onUndo: undo });
  } else if (a === 'stop') {
    const rule = activeRule(e); if (!rule) return;
    store.stopRule(rule.id);
    await closeSheet();
    ctx.toast(`${rule.desc || groupOf(rule.groupId)?.name || ''} ya no se repite`, { onUndo: undo });
  } else if (a === 'del') {
    store.deleteExpense(e.id);
    await closeSheet();
    ctx.toast(`Borrado: ${e.desc || groupOf(e.groupId)?.name || ''}`, { onUndo: undo });
  }
}

document.addEventListener('click', ev => {
  if (!ev.target.closest('#sheet [data-sheet="edit"]')) return;
  const gb = ev.target.closest('[data-eg]');
  if (gb) {
    const g = groupOf(gb.dataset.eg), cur = $('e-g').querySelector('.g');
    cur.dataset.cur = g.id; cur.setAttribute('style', dot(g)); cur.innerHTML = `<i></i><span>${esc(g.name)}</span>`;
    $('e-groups').querySelectorAll('.g').forEach(x => x.classList.toggle('sel', x === gb));
    togglePen(false);
    if (!reduceMotion()) cur.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 220, easing: EASE_OUT });
    return;
  }
  if (ev.target.closest('[data-act="pen"]')) { togglePen($('e-groups').hidden); return; }
  const b = ev.target.closest('[data-act]');
  if (b) act(b.dataset.act);
});
document.addEventListener('change', ev => {
  if (ev.target.id !== 'e-date' || !ctx) return;
  const v = ev.target.value, today = ctx.today();
  if (v && v <= today) $('e-dayt').textContent = sheetDay(v, today);
});
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter') return;
  if (ev.target.id === 'e-desc') { ev.preventDefault(); $('e-price').focus(); }
  else if (ev.target.id === 'e-price') { ev.preventDefault(); ev.target.blur(); }
});
