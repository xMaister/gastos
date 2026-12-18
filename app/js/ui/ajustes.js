import { ICONS } from './icons.js';
import { showSheet, closeSheet, isSheetOpen } from './sheet.js';
import { openDateMenu } from './datemenu.js';
import { groupPickerHTML, pickedGroup } from './grouppicker.js';
import { $, esc, dot, nudge } from './dom.js';
import { PALETTE, findGroupByName, orderByUse } from '../lib/groups.js';
import { parseAmount, formatEUR, amountToInput } from '../lib/money.js';
import { cleanText, capitalize } from '../lib/text.js';
import { longDate } from '../lib/dates.js';
import { makeBackup, parseBackup, restoreQuestion, localStamp } from '../lib/backup.js';
import { toCSV } from '../lib/csv.js';
import { isPersisted } from '../data/db.js';

let ctx, store;
let ruleDay = 1, groupColor = 0, pending = null;
const G = id => store.state.groups.find(g => g.id === id);
const back = (act, text) => `<button type="button" class="back" data-act="${act}">${ICONS.back}${text}</button>`;
const sheetKind = () => $('sheet').querySelector('[data-sheet]')?.dataset.sheet;

// --- Fijos ---
export function openFijos() {
  const act = store.state.rules.filter(r => r.active).sort((a, b) => a.day - b.day);
  const total = act.reduce((a, r) => a + r.amountCents, 0);
  showSheet(`<div data-sheet="fijos"><div class="grab"></div><div class="sh"><b>Fijos</b><span>${esc(formatEUR(total))} al mes</span></div>`
    + (act.length ? act.map(r => { const g = G(r.groupId);
      return `<button type="button" class="fr" data-rule="${esc(r.id)}" style="${dot(g)}"><span><span class="m">${esc(r.desc || g?.name || '')}</span><small><i></i>${esc(g?.name ?? '')}, día ${r.day}</small></span><span>${esc(formatEUR(r.amountCents))}</span></button>`; }).join('')
      : '<p class="empty">No tienes fijos.</p>') + '</div>', { label: 'Fijos' });
}

function openRule(id) {
  const r = store.state.rules.find(x => x.id === id);
  if (!r) return;
  ruleDay = r.day;
  const list = orderByUse(store.state.groups, store.state.expenses, ctx.today()), g = G(r.groupId);
  if (g && !list.includes(g)) list.unshift(g);
  showSheet(`<div data-sheet="rule" data-id="${esc(r.id)}"><div class="grab"></div>${back('fijos', 'Fijos')}
 <div class="etag" id="etag">
  <div class="f"><input id="e-desc" type="text" value="${esc(r.desc)}" placeholder="Qué es" aria-label="Qué es" maxlength="60" enterkeyhint="next"><button type="button" class="day on" id="r-day" aria-haspopup="menu" aria-expanded="false">${ICONS.repeat}Día ${r.day}</button></div>
  <div class="f pr"><div class="w"><input id="e-price" type="text" inputmode="decimal" value="${esc(amountToInput(r.amountCents))}" placeholder="0,00" aria-label="Precio" enterkeyhint="done" maxlength="9"><span>€</span></div></div>
 </div>` + groupPickerHTML(list, r.groupId)
    + `<div class="row"><span>Se repite cada mes<small>El día ${r.day} de cada mes</small></span><button type="button" data-act="stop">Dejar de repetir</button></div>`
    + '<div class="eacts"><button type="button" class="save" data-act="rsave">Guardar cambios</button></div></div>', { label: 'Fijo' });
}

function saveRule(id) {
  const r = store.state.rules.find(x => x.id === id);
  if (!r) return;
  const cents = parseAmount($('e-price').value);
  if (!cents) { $('e-price').focus(); nudge($('etag')); return; }
  const desc = cleanText($('e-desc').value), groupId = pickedGroup() || r.groupId;
  store.updateRule(id, { desc, amountCents: cents, groupId, day: ruleDay });
  const t = store.undoToken();
  ctx.toast(`Cambiado: ${desc || G(groupId)?.name || ''}  ${formatEUR(cents)}`, { onUndo: () => undoAndRefresh(t) });
  openFijos();
}

async function stopRule(id) {
  const r = store.state.rules.find(x => x.id === id);
  if (!r) return;
  store.stopRule(id);
  const t = store.undoToken();
  await closeSheet();
  ctx.toast(`${r.desc || G(r.groupId)?.name || ''} ya no se repite`, { onUndo: () => undoAndRefresh(t) });
}

function undoAndRefresh(token) {
  if (!store.undo(token)) return;
  if (isSheetOpen() && sheetKind() === 'fijos') openFijos();
}

// --- Grupos ---
export function openGroups() {
  const { groups, expenses } = store.state;
  const count = new Map();
  for (const e of expenses) count.set(e.groupId, (count.get(e.groupId) || 0) + 1);
  showSheet(`<div data-sheet="groups"><div class="grab"></div><div class="sh"><b>Grupos</b></div>`
    + groups.map(g => { const n = count.get(g.id) || 0;
      return `<button type="button" class="fr" data-grp="${esc(g.id)}" style="${dot(g)}"><span><span class="m">${esc(g.name)}</span><small><i></i>${n} ${n === 1 ? 'gasto' : 'gastos'}${g.hidden ? ' · Oculto' : ''}</small></span>${ICONS.chevron}</button>`; }).join('')
    + '</div>', { label: 'Grupos' });
}

function openGroup(id) {
  const g = G(id);
  if (!g) return;
  groupColor = g.colorIndex;
  showSheet(`<div data-sheet="group" data-id="${esc(g.id)}"><div class="grab"></div>${back('groups', 'Grupos')}
 <div class="etag" id="etag"><div class="f"><input id="gr-name" type="text" value="${esc(g.name)}" placeholder="Nombre del grupo" aria-label="Nombre del grupo" maxlength="24" enterkeyhint="done"></div></div>
 <div class="sws" role="group" aria-label="Color">${PALETTE.map((c, i) => `<button type="button" class="sw" data-ci="${i}" style="--d:${c}" aria-label="Color ${i + 1}" aria-pressed="${i === g.colorIndex}"></button>`).join('')}</div>
 <div class="row"><span>${g.hidden ? 'Oculto en Apuntar' : 'Se ve en Apuntar'}</span><button type="button" data-act="hide">${g.hidden ? 'Mostrar' : 'Ocultar'}</button></div>
 <div class="eacts"><button type="button" class="save" data-act="gsave">Guardar cambios</button></div></div>`, { label: 'Grupo' });
}

function saveGroup(id) {
  const name = cleanText($('gr-name').value), clash = name && findGroupByName(store.state.groups, name);
  if (!name || (clash && clash.id !== id)) { $('gr-name').focus(); nudge($('etag')); return; }
  store.updateGroup(id, { name: capitalize(name), colorIndex: groupColor });
  openGroups();
}

// --- Copia de seguridad ---
const lastText = () => { const t = store.state.settings.lastBackupAt; return t ? 'Última copia: ' + longDate(t.slice(0, 10)) : 'Aún no has hecho ninguna copia.'; };

export function openBackup() {
  showSheet(`<div data-sheet="copia"><div class="grab"></div><div class="sh"><b>Copia de seguridad</b></div>
 <p class="note" id="bk-last">${esc(lastText())}</p><p class="note" id="bk-persist"></p>
 <div class="bk"><button type="button" class="save" data-act="backup">Guardar copia</button>
 <label class="btn2">Restaurar copia<input type="file" id="restore" accept=".txt,.json,text/plain,application/json"></label></div>
 <p class="err" id="bk-err" role="alert" hidden></p></div>`, { label: 'Copia de seguridad' });
  isPersisted().catch(() => false).then(ok => {
    const el = $('bk-persist');
    if (el) el.textContent = ok ? 'Tus datos están protegidos en este móvil' : 'Este móvil podría borrar los datos si se queda sin espacio: haz copias a menudo';
  });
}

// Comparte el archivo con el menú de Android; si no se puede, lo descarga.
async function deliver(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: file.name }); return true; }
    catch (e) { if (e?.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; a.hidden = true;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}

export async function backupNow() {
  const { groups, expenses, rules } = store.state, now = new Date();
  const { filename, text } = makeBackup({ groups, expenses, rules }, now);
  if (!(await deliver(new File([text], filename, { type: 'text/plain' })))) return;
  store.setSetting('lastBackupAt', localStamp(now));
  const el = $('bk-last'); if (el) el.textContent = lastText();
}

async function onRestoreFile(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  let text = '';
  try { text = await file.text(); } catch { /* se trata como archivo que no vale */ }
  const res = parseBackup(text);
  if (!res.ok) { const err = $('bk-err'); err.textContent = res.error; err.hidden = false; return; }
  pending = res.data;
  showSheet(`<div data-sheet="confirm"><div class="grab"></div><p class="q">${esc(restoreQuestion(store.state.expenses.length, res.data))}</p>
 <div class="eacts"><button type="button" class="cancel" data-act="cancel">Cancelar</button><button type="button" class="save" data-act="restore">Restaurar</button></div></div>`, { label: 'Restaurar copia' });
}

async function restore() {
  if (!pending) return;
  const { groups, expenses, rules } = pending;
  pending = null;
  store.replaceAll({ groups, expenses, rules });
  store.runRecurring();
  await closeSheet();
  ctx.toast('Copia restaurada');
}

// --- Exportar a Excel ---
export async function exportCSV() {
  const text = toCSV({ expenses: store.state.expenses, groups: store.state.groups });
  await deliver(new File([text], `gastos-${ctx.today()}.csv`, { type: 'text/csv' }));
}

export function mountAjustes(c) {
  ctx = c; store = c.store;
  ctx.openOption = key => ({ fijos: openFijos, grupos: openGroups, copia: openBackup, exportar: exportCSV, 'backup-now': backupNow })[key]?.();

  document.addEventListener('click', e => {
    const box = e.target.closest('#sheet [data-sheet]');
    if (!box) return;
    const kind = box.dataset.sheet, id = box.dataset.id;
    const fr = e.target.closest('.fr');
    if (kind === 'fijos' && fr) { openRule(fr.dataset.rule); return; }
    if (kind === 'groups' && fr) { openGroup(fr.dataset.grp); return; }
    const sw = e.target.closest('.sw');
    if (kind === 'group' && sw) {
      groupColor = +sw.dataset.ci;
      box.querySelectorAll('.sw').forEach(x => x.setAttribute('aria-pressed', String(x === sw)));
      return;
    }
    if (kind === 'rule' && e.target.closest('#r-day')) {
      const b = $('r-day');
      openDateMenu(b, { t: 'mes', day: ruleDay }, r => { ruleDay = r.day; b.innerHTML = ICONS.repeat + 'Día ' + r.day; }, { only: 'days' });
      return;
    }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (!a) return;
    if (a === 'fijos') openFijos();
    else if (a === 'groups') openGroups();
    else if (a === 'rsave') saveRule(id);
    else if (a === 'stop' && kind === 'rule') stopRule(id);
    else if (a === 'gsave') saveGroup(id);
    else if (a === 'hide') { const g = G(id); store.updateGroup(id, { hidden: !g.hidden }); openGroups(); }
    else if (a === 'backup') backupNow();
    else if (a === 'cancel') { pending = null; openBackup(); }
    else if (a === 'restore') restore();
  });
  document.addEventListener('change', e => { if (e.target.id === 'restore') onRestoreFile(e.target); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'gr-name') { e.preventDefault(); e.target.blur(); }
  });
}
