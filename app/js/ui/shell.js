import { monthOf } from '../lib/dates.js';
import { inRange, ofMonth, sum, weekRange } from '../lib/periods.js';
import { formatEUR } from '../lib/money.js';
import { showToast } from './toast.js';
import { reduceMotion, EASE_OUT } from './dom.js';

/**
 * Banda de arriba (secciones, Semana/Mes y total) y paso entre secciones deslizando o tocando.
 * Completa `ctx` con period, page, shown, setPeriod, goTo, onPage, onPeriod, onRedraw, redraw, visibleMonth, drawTotal y toast.
 */
export function mountShell(ctx) {
  const $ = id => document.getElementById(id);
  const pager = $('pager'), tot = $('tot');
  const pageFns = [], periodFns = [], redrawFns = [];
  let totKey = '';

  Object.assign(ctx, {
    period: 'semana', page: 0, shown: 3,
    visibleMonth: () => monthOf(ctx.today()),
    toast: showToast,
    onPage(fn) { pageFns.push(fn); },
    onPeriod(fn) { periodFns.push(fn); },
    onRedraw(fn) { redrawFns.push(fn); },
    redraw() { redrawFns.forEach(fn => fn()); ctx.drawTotal(false); },
    drawTotal(animate) {
      const { expenses } = ctx.store.state, today = ctx.today();
      let k, val;
      if (ctx.period === 'semana') { const r = weekRange(today); k = 'w' + r.from; val = sum(inRange(expenses, r.from, r.to)); }
      else { k = ctx.visibleMonth(); val = sum(ofMonth(expenses, k, today)); }
      if (animate && k !== totKey && !reduceMotion())
        tot.animate([{ opacity: .15, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT });
      totKey = k;
      tot.textContent = formatEUR(val);
    },
    setPeriod(p) {
      if (p !== 'semana' && p !== 'mes') return;
      const changed = p !== ctx.period;
      ctx.period = p;
      document.querySelectorAll('#per button').forEach(b => { const on = b.dataset.p === p; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      if (changed) { ctx.shown = 3; periodFns.forEach(fn => fn(p)); ctx.redraw(); }
      else ctx.drawTotal(false);
    },
    goTo(i, { smooth = true } = {}) {
      pager.scrollTo({ left: i * pager.clientWidth, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' });
      setPage(i);
    },
  });

  function setPage(i) {
    if (i === ctx.page) return;
    const from = ctx.page;
    ctx.page = i;
    document.querySelectorAll('#tabs button').forEach(b => {
      const on = +b.dataset.i === i; b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    // Al salir de Apuntar se cierra el teclado; nunca se abre solo al entrar.
    if (i !== 0) document.activeElement?.blur?.();
    ctx.drawTotal(true);
    pageFns.forEach(fn => fn(i, from));
  }

  pager.addEventListener('scroll', () => setPage(Math.round(pager.scrollLeft / pager.clientWidth)), { passive: true });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) ctx.goTo(+b.dataset.i); });
  $('per').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) ctx.setPeriod(b.dataset.p); });
  addEventListener('resize', () => { pager.scrollLeft = ctx.page * pager.clientWidth; });
  for (const id of ['v-gastos', 'v-resumen']) {
    let raf = 0;
    $(id).addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; ctx.drawTotal(true); }); }, { passive: true });
  }
  ctx.store.subscribe(ev => { if (!ev.error) ctx.drawTotal(false); });
  ctx.drawTotal(false);
  return ctx;
}
