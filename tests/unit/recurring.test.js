import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixed, materialize } from '../../app/js/lib/recurring.js';

const NOW = '2026-12-18T10:00:00.000Z';
const ids = () => { let i = 0; return () => 'id' + (++i); };

test('crear un fijo cuyo día ya ha pasado: gasto de este mes en su día', () => {
  const { rule, expense } = createFixed({desc:'Luz', amountCents:6420, groupId:'casa', day:1}, '2026-12-18', ids(), NOW);
  assert.equal(expense.date, '2026-12-01'); assert.equal(expense.recurringId, rule.id); assert.equal(rule.lastMonth, '2026-12');
  assert.equal(expense.desc, 'Luz'); assert.equal(expense.amountCents, 6420); assert.equal(expense.groupId, 'casa');
  assert.equal(rule.active, true); assert.equal(rule.day, 1);
});
test('crear un fijo el mismo día del cobro: gasto de hoy', () => {
  const { expense } = createFixed({desc:'Gym', amountCents:3000, groupId:'ocio', day:18}, '2026-12-18', ids(), NOW);
  assert.equal(expense.date, '2026-12-18');
});
test('crear un fijo cuyo día no ha llegado: sin gasto todavía', () => {
  const { rule, expense } = createFixed({desc:'Móvil', amountCents:1500, groupId:'casa', day:25}, '2026-12-18', ids(), NOW);
  assert.equal(expense, null); assert.equal(rule.lastMonth, '2026-11');
});
test('apunta los meses saltados, cada uno en su día, y no duplica', () => {
  const r = [{id:'r', desc:'Luz', amountCents:6420, groupId:'casa', day:5, active:true, lastMonth:'2026-09'}];
  const a = materialize(r, '2026-12-18', ids(), NOW);
  assert.deepEqual(a.created.map(e => e.date), ['2026-10-05','2026-11-05','2026-12-05']);
  assert.equal(a.rules[0].lastMonth, '2026-12');
  assert.equal(r[0].lastMonth, '2026-09');
  assert.equal(materialize(a.rules, '2026-12-18', ids(), NOW).created.length, 0);
});
test('el día del mes en curso solo cuando llega; cambio de año; inactivos no', () => {
  const r = [{id:'r', desc:'Móvil', amountCents:1500, groupId:'casa', day:20, active:true, lastMonth:'2026-11'}];
  assert.equal(materialize(r, '2026-12-18', ids(), NOW).created.length, 0);
  assert.deepEqual(materialize(r, '2026-12-20', ids(), NOW).created.map(e => e.date), ['2026-12-20']);
  const y = [{...r[0], day:1, lastMonth:'2026-11'}];
  assert.deepEqual(materialize(y, '2027-01-03', ids(), NOW).created.map(e => e.date), ['2026-12-01','2027-01-01']);
  assert.equal(materialize([{...r[0], active:false}], '2027-03-01', ids(), NOW).created.length, 0);
});
