import { norm } from './text.js';

const newestFirst = (a, b) => b.date.localeCompare(a.date) || String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''));

/** La descripción anterior que mejor encaja con lo escrito, o null. */
export function suggestDesc(expenses, query) {
  const q = norm(query);
  if (q.length < 2) return null;
  const seen = new Map();
  for (const e of [...expenses].sort(newestFirst)) {
    const k = norm(e.desc);
    if (!k || k === q) continue;
    const starts = k.startsWith(q);
    if (!starts && !(q.length >= 3 && k.includes(q))) continue;
    const r = seen.get(k);
    if (r) r.n++; else seen.set(k, { text: e.desc, n: 1, starts });
  }
  const best = [...seen.values()].sort((a, b) => (b.starts - a.starts) || b.n - a.n)[0];
  return best ? best.text : null;
}

/** Último importe pagado con esa descripción, o null. */
export function lastPrice(expenses, desc) {
  const k = norm(desc);
  if (!k) return null;
  const e = [...expenses].sort(newestFirst).find(x => norm(x.desc) === k);
  return e ? e.amountCents : null;
}
