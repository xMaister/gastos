import test from 'node:test';
import assert from 'node:assert/strict';
import { weekRange, monthsDesc, monthlySeries, closedAverage, byDayDesc, groupTotals } from '../../app/js/lib/periods.js';

let k = 0;
const X = (amountCents, date, groupId = 'g') => ({ id: 'e' + (++k), desc: '', amountCents, groupId, date, recurringId: null });

test('semana, meses con gastos, serie y media de meses cerrados', () => {
  assert.deepEqual(weekRange('2026-12-20'), { from: '2026-12-14', to: '2026-12-20' });
  const e = [X(1000, '2026-12-01'), X(500, '2026-12-25'), X(2000, '2026-10-03'), X(300, '2026-10-04')];
  assert.deepEqual(monthsDesc(e, '2026-12-18'), ['2026-12', '2026-10']); // sin noviembre, sin el 25 futuro
  assert.deepEqual(monthlySeries(e, '2026-12-18', 3), [{ ym: '2026-10', cents: 2300 }, { ym: '2026-11', cents: 0 }, { ym: '2026-12', cents: 1000 }]);
  assert.equal(closedAverage([{ cents: 2300 }, { cents: 0 }, { cents: 1000 }]), 1150);
  assert.deepEqual(byDayDesc([X(1, '2026-12-01'), X(2, '2026-12-03'), X(3, '2026-12-03')]).map(d => [d.date, d.totalCents]), [['2026-12-03', 5], ['2026-12-01', 1]]);
  assert.deepEqual(groupTotals([X(300, '2026-12-01', 'g1'), X(100, '2026-12-01', 'g2')]).map(r => [r.groupId, r.cents, r.share]), [['g1', 300, 75], ['g2', 100, 25]]);
});
