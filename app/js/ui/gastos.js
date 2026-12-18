import { ICONS } from './icons.js';
import { openEditSheet } from './editsheet.js';
import { $, esc, dot } from './dom.js';
import { byDayDesc, inRange, monthsDesc, ofMonth, weekRange } from '../lib/periods.js';
import { formatEUR } from '../lib/money.js';
import { dayLabel, monthName, monthOf } from '../lib/dates.js';

let ctx, store, filter = null;
const G = id => store.state.groups.find(g => g.id === id);
const REP = ICONS.repeat.replace('<svg', '<svg class="rep"');

/** Muestra solo los gastos de un grupo (desde Resumen), o todos con null. */
export function setFilter(groupId) { filter = groupId || null; draw(); }

/** El mes cuya línea está fija arriba en Gastos (en Mes). */
export function visibleMonth() {
  const v = $('v-gastos'), edge = v.getBoundingClientRect().top + 4;
  let ym = null;
  v.querySelectorAll('.mh2').forEach(h => { if (h.getBoundingClientRect().top <= edge) ym = h.dataset.ym; });
  return ym || v.querySelector('.mh2')?.dataset.ym || monthOf(ctx.today());
}

function row(e) {
  const g = G(e.groupId), rec = e.recurringId && store.state.rules.some(r => r.id === e.recurringId && r.active);
  return `<div class="it" data-id="${esc(e.id)}" role="button" tabindex="0" style="${dot(g)}"><div><div class="m">${esc(e.desc || g?.name || '')}${rec ? REP : ''}</div><div class="s"><i></i><span>${esc(g?.name ?? '')}</span></div></div><span>${esc(formatEUR(e.amountCents))}</span></div>`;
}

function dayBlocks(list, today) {
  return byDayDesc(list).map(({ date, items, totalCents }) =>
    `<div class="dh"><span>${esc(dayLabel(date, today))}</span><b>${esc(formatEUR(totalCents))}</b></div><div class="card">${items.map(row).join('')}</div>`).join('');
}

function draw() {
  const today = ctx.today(), year = Number(today.slice(0, 4));
  const all = store.state.expenses, list = filter ? all.filter(e => e.groupId === filter) : all;
  const fg = filter && G(filter);
  let html = fg ? `<div class="fltw"><button type="button" class="g flt" id="flt" style="${dot(fg)}" aria-label="Quitar filtro: ${esc(fg.name)}"><i></i><span>${esc(fg.name)}</span>${ICONS.x}</button></div>` : '';
  if (ctx.period === 'semana') {
    const { from, to } = weekRange(today), items = inRange(list, from, to);
    html += items.length ? dayBlocks(items, today) : '<p class="empty">Aún no has apuntado nada esta semana.</p>';
  } else {
    const ms = monthsDesc(list, today);
    html += ms.length
      ? ms.slice(0, ctx.shown).map(ym => `<i class="anc" data-anc="${ym}"></i><div class="mh2" data-ym="${ym}"><span>${esc(monthName(ym, year))}</span></div>` + dayBlocks(ofMonth(list, ym, today), today)).join('')
        + (ms.length > ctx.shown ? '<button type="button" class="more" data-more>Ver más</button>' : '')
      : '<p class="empty">Aún no has apuntado nada este mes.</p>';
  }
  $('list').innerHTML = html;
}

export function mountGastos(c) {
  ctx = c; store = c.store;
  const prev = ctx.visibleMonth;
  ctx.visibleMonth = () => (ctx.page === 1 && ctx.period === 'mes' ? visibleMonth() : prev());
  draw();
  store.subscribe(ev => { if (!ev.error) draw(); });
  ctx.onRedraw(draw);
  const list = $('list');
  list.addEventListener('click', e => {
    if (e.target.closest('#flt')) { setFilter(null); return; }
    if (e.target.closest('[data-more]')) { ctx.shown += 3; ctx.redraw(); return; }
    const r = e.target.closest('.it[data-id]');
    if (r) openEditSheet(ctx, r.dataset.id);
  });
  list.addEventListener('keydown', e => {
    const r = e.target.closest('.it[data-id]');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEditSheet(ctx, r.dataset.id); }
  });
}
