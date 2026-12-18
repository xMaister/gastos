import { monthOf, addMonths, dayOfMonth } from './dates.js';

const pad = n => String(n).padStart(2, '0');
const expenseFor = (rule, ym, idGen, nowISO) => ({
  id: idGen(), desc: rule.desc, amountCents: rule.amountCents, groupId: rule.groupId,
  date: `${ym}-${pad(rule.day)}`, recurringId: rule.id, createdAt: nowISO, updatedAt: nowISO,
});

// Apunta, sin duplicar, cada mes pendiente desde lastMonth hasta hoy, cada uno en su día.
function advance(rule, todayKey, idGen, nowISO) {
  const created = [];
  if (!rule.active) return { rule, created };
  const thisMonth = monthOf(todayKey);
  let last = rule.lastMonth;
  for (let ym = addMonths(last, 1); ym <= thisMonth; ym = addMonths(ym, 1)) {
    if (ym === thisMonth && dayOfMonth(todayKey) < rule.day) break;
    created.push(expenseFor(rule, ym, idGen, nowISO));
    last = ym;
  }
  return { rule: last === rule.lastMonth ? rule : { ...rule, lastMonth: last }, created };
}

export function createFixed({ desc, amountCents, groupId, day }, todayKey, idGen, nowISO) {
  const base = { id: idGen(), desc, amountCents, groupId, day, active: true, lastMonth: addMonths(monthOf(todayKey), -1) };
  const { rule, created } = advance(base, todayKey, idGen, nowISO);
  return { rule, expense: created[0] || null };
}

export function materialize(rules, todayKey, idGen, nowISO) {
  const created = [];
  const next = rules.map(r => { const a = advance(r, todayKey, idGen, nowISO); created.push(...a.created); return a.rule; });
  return { created, rules: next };
}
