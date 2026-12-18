import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, parseBackup, restoreQuestion } from '../../app/js/lib/backup.js';

const S = { groups:[{id:'g', name:'Casa', colorIndex:3, hidden:false, createdAt:'2026-01-01T00:00:00'}],
  expenses:[{id:'e', desc:'Luz', amountCents:6420, groupId:'g', date:'2026-12-01', recurringId:'r', createdAt:'x', updatedAt:'x'}],
  rules:[{id:'r', desc:'Luz', amountCents:6420, groupId:'g', day:1, active:true, lastMonth:'2026-12'}] };
test('copia: nombre .txt y vuelta atrás exacta', () => {
  const b = makeBackup(S, new Date(2026, 11, 18, 10));
  assert.equal(b.filename, 'gastos-copia-2026-12-18.txt');
  const p = parseBackup(b.text); assert.equal(p.ok, true);
  assert.deepEqual({groups:p.data.groups, expenses:p.data.expenses, rules:p.data.rules}, S);
  assert.equal(p.data.exportedAt, '2026-12-18T10:00:00');
});
test('el archivo sigue el formato del diseño: app, version, exportedAt, groups, expenses, recurring', () => {
  const j = JSON.parse(makeBackup(S, new Date(2026, 11, 18, 10)).text);
  assert.deepEqual(Object.keys(j), ['app', 'version', 'exportedAt', 'groups', 'expenses', 'recurring']);
  assert.equal(j.app, 'gastos'); assert.equal(j.version, 1);
});
test('archivos que no valen: no es copia, dañada, versión nueva, grupo inexistente, día 31', () => {
  assert.deepEqual(parseBackup('hola'), {ok:false, error:'El archivo no es una copia de Gastos.'});
  assert.equal(parseBackup(JSON.stringify({app:'otra', version:1})).ok, false);
  assert.deepEqual(parseBackup(JSON.stringify({...JSON.parse(makeBackup(S,new Date()).text), version:2})), {ok:false, error:'Esta copia es de una versión más nueva de Gastos.'});
  const bad = JSON.parse(makeBackup(S, new Date()).text); bad.expenses[0].groupId = 'zzz';
  assert.deepEqual(parseBackup(JSON.stringify(bad)), {ok:false, error:'La copia está dañada y no se puede restaurar.'});
  const bad2 = JSON.parse(makeBackup(S, new Date()).text); bad2.recurring[0].day = 31; assert.equal(parseBackup(JSON.stringify(bad2)).ok, false);
});
test('dañadas: importe no entero, cero, fecha mal escrita, id no texto, listas que faltan', () => {
  const mk = f => { const j = JSON.parse(makeBackup(S, new Date()).text); f(j); return parseBackup(JSON.stringify(j)).ok; };
  assert.equal(mk(j => { j.expenses[0].amountCents = 12.5; }), false);
  assert.equal(mk(j => { j.expenses[0].amountCents = 0; }), false);
  assert.equal(mk(j => { j.expenses[0].amountCents = 10000000; }), false);
  assert.equal(mk(j => { j.expenses[0].date = '1/12/2026'; }), false);
  assert.equal(mk(j => { j.expenses[0].id = 7; }), false);
  assert.equal(mk(j => { delete j.expenses; }), false);
  assert.equal(mk(j => { j.recurring[0].groupId = 'zzz'; }), false);
  assert.equal(mk(j => { j.expenses = []; j.recurring = []; }), true);
});
test('pregunta de restaurar', () => {
  const p = parseBackup(makeBackup(S, new Date(2026, 11, 1, 9)).text);
  assert.equal(restoreQuestion(214, p.data), 'Esto sustituirá tus 214 gastos actuales por los 1 de la copia del 1 de diciembre. ¿Restaurar?');
});

import { backupReminder } from '../../app/js/lib/backup.js';
test('recordatorio de copia: días 1 a 7, copia de más de 25 días o ninguna, y solo con datos', () => {
  assert.equal(backupReminder({ lastBackupAt: null, todayKey: '2027-01-03', hasData: true }), '2026-12');
  assert.equal(backupReminder({ lastBackupAt: '2026-12-20T10:00:00', todayKey: '2027-01-03', hasData: true }), null);
  assert.equal(backupReminder({ lastBackupAt: '2026-12-05T10:00:00', todayKey: '2027-01-03', hasData: true }), '2026-12');
  assert.equal(backupReminder({ lastBackupAt: '2026-12-09T10:00:00', todayKey: '2027-01-03', hasData: true }), null);
  assert.equal(backupReminder({ lastBackupAt: null, todayKey: '2027-01-08', hasData: true }), null);
  assert.equal(backupReminder({ lastBackupAt: null, todayKey: '2027-01-07', hasData: true }), '2026-12');
  assert.equal(backupReminder({ lastBackupAt: null, todayKey: '2027-01-03', hasData: false }), null);
});
