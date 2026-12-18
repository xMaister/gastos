import { MAX_CENTS } from './money.js';
import { longDate, parseKey, addMonths, monthOf } from './dates.js';

const pad = n => String(n).padStart(2, '0');
export const localStamp = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

const NOT_A_BACKUP = 'El archivo no es una copia de Gastos.';
const TOO_NEW = 'Esta copia es de una versión más nueva de Gastos.';
const DAMAGED = 'La copia está dañada y no se puede restaurar.';

export function makeBackup({ groups, expenses, rules }, now) {
  const exportedAt = localStamp(now);
  const text = JSON.stringify({ app: 'gastos', version: 1, exportedAt, groups, expenses, recurring: rules }, null, 1);
  return { filename: `gastos-copia-${exportedAt.slice(0, 10)}.txt`, text };
}

const isStr = v => typeof v === 'string';
const isCents = v => Number.isInteger(v) && v >= 1 && v <= MAX_CENTS;
const isDate = v => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isYm = v => isStr(v) && /^\d{4}-\d{2}$/.test(v);

function valid({ groups, expenses, recurring }) {
  if (![groups, expenses, recurring].every(Array.isArray)) return false;
  if (!groups.every(g => g && isStr(g.id) && isStr(g.name) && Number.isInteger(g.colorIndex))) return false;
  const ids = new Set(groups.map(g => g.id));
  const ruleOk = r => r && isStr(r.id) && isStr(r.desc) && isCents(r.amountCents) && ids.has(r.groupId)
    && Number.isInteger(r.day) && r.day >= 1 && r.day <= 28 && typeof r.active === 'boolean' && isYm(r.lastMonth);
  const expOk = e => e && isStr(e.id) && isStr(e.desc) && isCents(e.amountCents) && ids.has(e.groupId)
    && isDate(e.date) && (e.recurringId == null || isStr(e.recurringId));
  return recurring.every(ruleOk) && expenses.every(expOk);
}

export function parseBackup(text) {
  let j;
  try { j = JSON.parse(text); } catch { return { ok: false, error: NOT_A_BACKUP }; }
  if (!j || typeof j !== 'object' || j.app !== 'gastos') return { ok: false, error: NOT_A_BACKUP };
  if (j.version !== 1) return { ok: false, error: Number(j.version) > 1 ? TOO_NEW : NOT_A_BACKUP };
  if (!valid(j)) return { ok: false, error: DAMAGED };
  return { ok: true, data: { groups: j.groups, expenses: j.expenses, rules: j.recurring, exportedAt: isStr(j.exportedAt) ? j.exportedAt : '' } };
}

export function restoreQuestion(currentCount, data) {
  const when = isDate(data.exportedAt?.slice(0, 10)) ? ' del ' + longDate(data.exportedAt.slice(0, 10)) : '';
  return `Esto sustituirá tus ${currentCount} gastos actuales por los ${data.expenses.length} de la copia${when}. ¿Restaurar?`;
}

/** Mes del que toca guardar copia ("AAAA-MM"), o null. Del día 1 al 7, si hay datos y la última copia tiene más de 25 días o no hay ninguna. */
export function backupReminder({ lastBackupAt, todayKey, hasData }) {
  if (!hasData || Number(todayKey.slice(8, 10)) > 7) return null;
  if (lastBackupAt && isDate(lastBackupAt.slice(0, 10))) {
    const days = Math.round((parseKey(todayKey) - parseKey(lastBackupAt.slice(0, 10))) / 86400000);
    if (days <= 25) return null;
  }
  return addMonths(monthOf(todayKey), -1);
}
