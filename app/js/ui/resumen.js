import { ICONS } from './icons.js';
import { chartSVG } from './chart.js';
import { setFilter } from './gastos.js';
import { $, esc, dot, reduceMotion } from './dom.js';
import { groupTotals, inRange, monthlySeries, monthsDesc, ofMonth, weekRange } from '../lib/periods.js';
import { formatEUR } from '../lib/money.js';
import { monthName } from '../lib/dates.js';
import { backupReminder } from '../lib/backup.js';

const EMPTY = '<p class="empty">Cuando apuntes gastos, aquí verás en qué se te va el dinero.</p>';
let ctx, store;
let range = 6, chSel = null;
let pinned = false, pinH = 0, pinOff = 0, pinBase = 0, autoScroll = false, autoT = 0;

const G = id => store.state.groups.find(g => g.id === id);
const series = () => monthlySeries(store.state.expenses, ctx.today(), range);

function card(items) {
  const rows = groupTotals(items), max = rows[0]?.cents || 1;
  return `<div class="card">${rows.map(({ groupId, cents, share }) => {
    const g = G(groupId);
    return `<button type="button" class="rr" data-g="${esc(groupId)}" style="${dot(g)}"><span class="n"><i></i><span>${esc(g?.name ?? '')}</span><span class="p">${share} %</span></span><span>${esc(formatEUR(cents))}</span><span class="t"><b style="width:${+(cents / max * 100).toFixed(1)}%"></b></span></button>`;
  }).join('')}</div>`;
}

function chartHTML() {
  const s = series(), sel = chSel == null || chSel >= s.length ? s.length - 1 : chSel;
  const seg = `<div class="seg rng" role="group" aria-label="Meses del gráfico">${[[3, '3 meses'], [6, '6 meses'], [12, '1 año']].map(([r, t]) => `<button type="button" data-r="${r}"${r === range ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${t}</button>`).join('')}</div>`;
  const width = ($('res').clientWidth || 360) - 64;
  return `<div class="card ch">${seg}${chartSVG(s, { selected: sel, width, currentYear: Number(ctx.today().slice(0, 4)) })}</div>`;
}

function options() {
  const act = store.state.rules.filter(r => r.active), total = act.reduce((a, r) => a + r.amountCents, 0);
  const op = (key, title, sub = '') => `<button type="button" class="op" data-op="${key}"><span>${title}${sub ? `<small>${sub}</small>` : ''}</span>${ICONS.chevron}</button>`;
  return `<div class="card opts">${op('fijos', 'Fijos', `${act.length} ${act.length === 1 ? 'fijo' : 'fijos'}, ${esc(formatEUR(total))} al mes`)}${op('grupos', 'Grupos')}${op('copia', 'Copia de seguridad')}${op('exportar', 'Exportar a Excel')}</div>`;
}

function draw() {
  const today = ctx.today(), year = Number(today.slice(0, 4)), { expenses } = store.state;
  let html;
  if (ctx.period === 'semana') {
    const { from, to } = weekRange(today), items = inRange(expenses, from, to);
    html = items.length ? card(items) : EMPTY;
  } else {
    const ms = monthsDesc(expenses, today);
    html = ms.length
      ? ms.slice(0, ctx.shown).map(ym => `<i class="anc" data-anc="${ym}"></i><div class="mh2" data-ym="${ym}"><span>${esc(monthName(ym, year))}</span></div>` + card(ofMonth(expenses, ym, today))).join('')
        + (ms.length > ctx.shown ? '<button type="button" class="more" data-more>Ver más</button>' : '')
      : EMPTY;
  }
  const rem = backupReminder({ lastBackupAt: store.state.settings.lastBackupAt, todayKey: today, hasData: expenses.length > 0 });
  const remind = rem ? `<div class="card remind"><span>Guarda la copia de ${esc(monthName(rem, Number(rem.slice(0, 4))).toLowerCase())}</span><button type="button" class="save" data-op="backup-now">Guardar copia</button></div>` : '';
  $('res').innerHTML = remind + `<div class="chw" id="chw">${chartHTML()}</div>` + html + options();
  if (pinned) pinH = $('chw').offsetHeight;
}

/** El mes cuya línea está fija arriba (bajo el gráfico, si está fijo). */
export function visibleMonth() {
  const v = $('v-resumen'), edge = v.getBoundingClientRect().top + 4 + (pinned ? pinOff : 0);
  let ym = null;
  v.querySelectorAll('.mh2').forEach(h => { if (h.getBoundingClientRect().top <= edge) ym = h.dataset.ym; });
  return ym || v.querySelector('.mh2')?.dataset.ym || ctx.today().slice(0, 7);
}

function setPin(top, off) {
  const v = $('v-resumen');
  v.style.setProperty('--pt', top + 'px'); v.style.setProperty('--pin', off + 'px');
  pinOff = off;
}
function pin(on) {
  pinned = on;
  $('res').classList.toggle('pinned', on);
  if (on) { pinH = $('chw').offsetHeight; setPin(0, pinH); } else setPin(0, 0);
}

/** Tocar una columna: el gráfico se queda fijo arriba y los resúmenes suben hasta ese mes. */
export function goMonth(i) {
  chSel = i;
  const ym = series()[i]?.ym;
  if (!ym) return;
  if (ctx.period !== 'mes') ctx.setPeriod('mes');
  const idx = monthsDesc(store.state.expenses, ctx.today()).indexOf(ym);
  if (idx >= ctx.shown) ctx.shown = Math.ceil((idx + 1) / 3) * 3;
  ctx.redraw();
  const v = $('v-resumen'), a = v.querySelector(`.anc[data-anc="${ym}"]`);
  if (!a) return;
  pin(true);
  const mt = parseFloat(getComputedStyle(a.nextElementSibling).marginTop) || 0;
  const target = v.scrollTop + a.getBoundingClientRect().top - v.getBoundingClientRect().top + mt - pinH;
  autoScroll = true; clearTimeout(autoT);
  const done = () => { if (!autoScroll) return; autoScroll = false; clearTimeout(autoT); pinBase = v.scrollTop; ctx.drawTotal(true); };
  const smooth = !reduceMotion() && Math.abs(v.scrollTop - Math.max(0, target)) > 1;
  v.addEventListener('scrollend', done, { once: true });
  v.scrollTo({ top: Math.max(0, target), behavior: smooth ? 'smooth' : 'auto' });
  autoT = setTimeout(done, smooth ? 900 : 50);
}

export function mountResumen(c) {
  ctx = c; store = c.store;
  const prev = ctx.visibleMonth;
  ctx.visibleMonth = () => (ctx.page === 2 && ctx.period === 'mes' ? visibleMonth() : prev());
  draw();
  store.subscribe(ev => { if (!ev.error) draw(); });
  ctx.onRedraw(draw);
  ctx.onPeriod(() => { if (pinned) pin(false); });
  ctx.onPage(i => { if (i !== 2 && pinned) pin(false); });
  let w = 0;
  addEventListener('resize', () => { const nw = $('res').clientWidth; if (nw !== w) { w = nw; draw(); } });

  // Al deslizar a mano, el gráfico fijo sube con el resto y deja de estar fijo.
  $('v-resumen').addEventListener('scroll', () => {
    if (!pinned || autoScroll) return;
    const dlt = $('v-resumen').scrollTop - pinBase;
    if (dlt <= 0) { setPin(0, pinH); return; }
    if (dlt >= pinH) { pin(false); return; }
    setPin(-dlt, pinH - dlt);
  }, { passive: true });

  $('res').addEventListener('keydown', e => {
    const col = e.target.closest('.hit[data-ci]');
    if (col && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goMonth(+col.dataset.ci); }
  });
  $('res').addEventListener('click', e => {
    const r = e.target.closest('[data-r]');
    if (r) { range = +r.dataset.r; chSel = null; draw(); return; }
    const col = e.target.closest('[data-ci]');
    if (col) { goMonth(+col.dataset.ci); return; }
    if (e.target.closest('[data-more]')) { ctx.shown += 3; ctx.redraw(); return; }
    const row = e.target.closest('.rr[data-g]');
    if (row) { setFilter(row.dataset.g); ctx.goTo(1); return; }
    const op = e.target.closest('[data-op]');
    if (op) ctx.openOption?.(op.dataset.op);
  });
}
