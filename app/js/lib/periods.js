import { weekStartKey, monthOf, addMonths } from './dates.js';

export const sum = list => list.reduce((s, e) => s + e.amountCents, 0);
export const weekRange = todayKey => ({ from: weekStartKey(todayKey), to: todayKey });
export const inRange = (expenses, from, to) => expenses.filter(e => e.date >= from && e.date <= to);

const newestFirst = (a, b) => b.date.localeCompare(a.date) || String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''));

/** Meses con algún gasto hasta hoy, del más reciente al más antiguo. */
export const monthsDesc = (expenses, todayKey) =>
  [...new Set(expenses.filter(e => e.date <= todayKey).map(e => monthOf(e.date)))].sort().reverse();

export const ofMonth = (expenses, ym, todayKey) => expenses.filter(e => monthOf(e.date) === ym && e.date <= todayKey);

export function byDayDesc(expenses) {
  const days = new Map();
  for (const e of [...expenses].sort(newestFirst)) {
    if (!days.has(e.date)) days.set(e.date, []);
    days.get(e.date).push(e);
  }
  return [...days].map(([date, items]) => ({ date, items, totalCents: sum(items) }));
}

export function groupTotals(expenses) {
  const total = sum(expenses), by = new Map();
  for (const e of expenses) by.set(e.groupId, (by.get(e.groupId) || 0) + e.amountCents);
  return [...by].map(([groupId, cents]) => ({ groupId, cents, share: total ? Math.round(cents / total * 100) : 0 }))
    .sort((a, b) => b.cents - a.cents);
}

/** Total de cada uno de los últimos n meses, del más antiguo al actual, con ceros. */
export function monthlySeries(expenses, todayKey, n) {
  const cur = monthOf(todayKey), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const ym = addMonths(cur, -i);
    out.push({ ym, cents: sum(ofMonth(expenses, ym, todayKey)) });
  }
  return out;
}

/** Media de los meses ya cerrados de la serie (todos menos el último). */
export function closedAverage(series) {
  const closed = series.slice(0, -1);
  return closed.length ? Math.round(closed.reduce((s, x) => s + x.cents, 0) / closed.length) : 0;
}
