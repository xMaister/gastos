import { amountToInput } from './money.js';

const field = v => /[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
const ddmmyyyy = key => `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`;

// CSV que Excel en español abre bien: BOM, separador ";" y coma decimal.
export function toCSV({ expenses, groups }) {
  const names = new Map(groups.map(g => [g.id, g.name]));
  const rows = [...expenses].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(e =>
    [ddmmyyyy(e.date), field(e.desc || ''), field(names.get(e.groupId) || ''), amountToInput(e.amountCents), e.recurringId ? 'Sí' : ''].join(';'));
  return '\uFEFF' + ['Fecha;Descripción;Grupo;Importe;Fijo', ...rows, ''].join('\r\n');
}
