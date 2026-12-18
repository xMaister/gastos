import { ICONS } from './icons.js';
import { showSheet, closeSheet } from './sheet.js';
import { $, esc, nudge } from './dom.js';
import { groupPickerHTML, pickedGroup } from './grouppicker.js';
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
 </div>` + groupPickerHTML(list, e.groupId)
    + (rule ? `<div class="row"><span>Se repite cada mes<small>El día ${rule.day} de cada mes</small></span><button type="button" data-act="stop">Dejar de repetir</button></div>` : '')
    + '<div class="eacts"><button type="button" class="del" data-act="del">Borrar</button><button type="button" class="save" data-act="upd">Guardar cambios</button></div></div>', { label: 'Gasto' });
}

// Cada aviso deshace solo su propia acción.
const undoer = () => { const t = ctx.store.undoToken(); return () => ctx.store.undo(t); };

async function act(a) {
  const store = ctx.store, e = store.state.expenses.find(x => x.id === openId);
  if (!e) { closeSheet(); return; }
  if (a === 'upd') {
    const cents = parseAmount($('e-price').value);
    if (!cents) { $('e-price').focus(); nudge($('etag')); return; }
    const desc = cleanText($('e-desc').value), today = ctx.today(), d = $('e-date').value;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : e.date;
    const groupId = pickedGroup() || e.groupId;
    store.updateExpense(e.id, { desc, amountCents: cents, groupId, date });
    const onUndo = undoer();
    await closeSheet();
    ctx.toast(`Cambiado: ${desc || groupOf(groupId)?.name || ''}  ${formatEUR(cents)}`, { onUndo });
  } else if (a === 'stop') {
    const rule = activeRule(e); if (!rule) return;
    store.stopRule(rule.id);
    const onUndo = undoer();
    await closeSheet();
    ctx.toast(`${rule.desc || groupOf(rule.groupId)?.name || ''} ya no se repite`, { onUndo });
  } else if (a === 'del') {
    store.deleteExpense(e.id);
    const onUndo = undoer();
    await closeSheet();
    ctx.toast(`Borrado: ${e.desc || groupOf(e.groupId)?.name || ''}`, { onUndo });
  }
}

document.addEventListener('click', ev => {
  if (!ev.target.closest('#sheet [data-sheet="edit"]')) return;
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
