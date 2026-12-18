// Fechas como texto "AAAA-MM-DD" en hora local. La semana empieza el lunes.
const pad = n => String(n).padStart(2, '0');
export const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (key, n) => { const d = parseKey(key); d.setDate(d.getDate() + n); return dateKey(d); };
export const weekStartKey = key => addDays(key, -((parseKey(key).getDay() + 6) % 7));
export const monthOf = key => key.slice(0, 7);
export const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const dayOfMonth = key => Number(key.slice(8, 10));

const cap = t => t[0].toUpperCase() + t.slice(1);
const fMonth = new Intl.DateTimeFormat('es-ES', { month: 'long' });
const fShortMonth = new Intl.DateTimeFormat('es-ES', { month: 'short' });
const fWeekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });
const ymDate = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1); };
const shortMonthText = d => fShortMonth.format(d).replace('.', '').slice(0, 3);

export const monthName = (ym, currentYear) => cap(fMonth.format(ymDate(ym))) + (Number(ym.slice(0, 4)) !== currentYear ? ' ' + ym.slice(0, 4) : '');
export const monthShort = ym => shortMonthText(ymDate(ym));
export function dayLabel(key, todayKey) {
  if (key === todayKey) return 'Hoy';
  if (key === addDays(todayKey, -1)) return 'Ayer';
  const d = parseKey(key);
  return cap(fWeekday.format(d)) + ' ' + d.getDate();
}
export const shortDate = key => { const d = parseKey(key); return d.getDate() + ' ' + shortMonthText(d); };
export const longDate = key => { const d = parseKey(key); return d.getDate() + ' de ' + fMonth.format(d); };
