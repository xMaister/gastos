import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../../app/js/data/store.js';

const ids = () => { let i = 0; return () => 'id' + (++i); };
function mem(initial = null) {
  let data = initial;
  const st = { saved: [], fail: false,
    loadAll: async () => structuredClone(data ?? { expenses: [], groups: [], rules: [], settings: {} }),
    saveAll: async s => { if (st.fail) throw new Error('lleno'); data = structuredClone(s); st.saved.push(data); } };
  return st;
}
const NOW = () => new Date(2026, 11, 18, 10);
async function loaded(st = mem()) { const s = createStore({ storage: st, now: NOW, idGen: ids() }); await s.load(); return s; }

test('primer arranque: 8 grupos por defecto, guardados', async () => {
  const st = mem(); const s = createStore({storage:st, now:() => new Date(2026,11,18,10), idGen:ids()}); await s.load();
  assert.equal(s.state.groups.length, 8); assert.equal(st.saved.at(-1).groups.length, 8);
});
test('apuntar y deshacer', async () => {
  const s = await loaded(); const e = s.addExpense({desc:'Café', amountCents:180, groupId:s.state.groups[1].id, date:'2026-12-18'});
  assert.equal(s.state.expenses.length, 1); assert.equal(e.recurringId, null); assert.ok(e.createdAt);
  assert.deepEqual(s.undo(), {kind:'add'}); assert.equal(s.state.expenses.length, 0);
  assert.equal(s.undo(), null);
});
test('editar un fijo cambia la regla salvo el día; dejar de repetir y deshacer', async () => {
  const s = await loaded(); const { rule, expense } = s.addFixed({desc:'Luz', amountCents:6420, groupId:s.state.groups[3].id, day:1});
  s.updateExpense(expense.id, {desc:'Luz casa', amountCents:7000, groupId:s.state.groups[0].id, date:'2026-12-02'});
  const r = s.state.rules.find(x => x.id === rule.id);
  assert.deepEqual([r.desc, r.amountCents, r.groupId, r.day], ['Luz casa', 7000, s.state.groups[0].id, 1]);
  assert.equal(s.state.expenses[0].date, '2026-12-02');
  s.stopRule(rule.id); assert.equal(s.state.rules[0].active, false); s.undo(); assert.equal(s.state.rules[0].active, true);
});
test('deshacer un fijo quita la regla y su gasto; deshacer borrar y cambiar regla', async () => {
  const s = await loaded(); const { rule } = s.addFixed({desc:'Luz', amountCents:6420, groupId:s.state.groups[3].id, day:1});
  assert.deepEqual(s.undo(), {kind:'fixed'}); assert.equal(s.state.rules.length, 0); assert.equal(s.state.expenses.length, 0);
  const e = s.addExpense({desc:'Pan', amountCents:120, groupId:s.state.groups[0].id, date:'2026-12-18'});
  s.deleteExpense(e.id); assert.equal(s.state.expenses.length, 0); assert.deepEqual(s.undo(), {kind:'delete'}); assert.equal(s.state.expenses.length, 1);
  const f = s.addFixed({desc:'Gym', amountCents:3000, groupId:s.state.groups[4].id, day:25});
  s.updateRule(f.rule.id, {desc:'Gimnasio', amountCents:3500, groupId:s.state.groups[4].id, day:5});
  assert.deepEqual([s.state.rules[0].desc, s.state.rules[0].day], ['Gimnasio', 5]);
  assert.deepEqual(s.undo(), {kind:'rule'}); assert.equal(s.state.rules[0].day, 25);
  assert.equal(rule.active, true);
});
test('grupo con el mismo nombre normalizado reutiliza el existente', async () => {
  const s = await loaded(); assert.equal(s.addGroup('super').name, 'Súper'); assert.equal(s.state.groups.length, 8);
  const g = s.addGroup('motos'); assert.equal(g.name, 'Motos'); assert.equal(s.state.groups.length, 9); assert.equal(g.colorIndex, 8);
});
test('un grupo oculto con ese nombre vuelve a verse', async () => {
  const s = await loaded(); const id = s.state.groups[6].id; s.updateGroup(id, {hidden:true});
  assert.equal(s.addGroup('salud').id, id); assert.equal(s.state.groups[6].hidden, false);
});
test('crear un grupo no rompe el deshacer del gasto anterior', async () => {
  const s = await loaded(); s.addExpense({desc:'Pan', amountCents:120, groupId:s.state.groups[0].id, date:'2026-12-18'});
  s.addGroup('Motos'); s.undo(); assert.equal(s.state.expenses.length, 0); assert.equal(s.state.groups.length, 9);
});
test('cargar dos veces el mismo día no duplica fijos', async () => {
  const st = mem(); const opts = {storage:st, now:() => new Date(2026,11,18,10), idGen:ids()};
  const a = createStore(opts); await a.load(); a.addFixed({desc:'Luz', amountCents:6420, groupId:a.state.groups[3].id, day:1});
  const b = createStore(opts); await b.load(); assert.equal(b.state.expenses.length, 1);
});
test('runRecurring apunta lo pendiente al cambiar el día y lo cuenta', async () => {
  let now = new Date(2026, 11, 18, 10);
  const s = createStore({ storage: mem(), now: () => now, idGen: ids() }); await s.load();
  s.addFixed({desc:'Móvil', amountCents:1500, groupId:s.state.groups[3].id, day:20});
  assert.equal(s.runRecurring(), 0);
  now = new Date(2026, 11, 20, 0, 1); assert.equal(s.runRecurring(), 1); assert.equal(s.runRecurring(), 0);
  assert.equal(s.state.expenses[0].date, '2026-12-20');
});
test('cada cambio avisa y se guarda; un fallo de guardado se avisa con error', async () => {
  const st = mem(); const s = await loaded(st); const seen = [];
  const off = s.subscribe(ev => seen.push(ev));
  s.addExpense({desc:'Pan', amountCents:120, groupId:s.state.groups[0].id, date:'2026-12-18'});
  assert.equal(st.saved.at(-1).expenses.length, 1); assert.equal(seen.length, 1); assert.equal(seen[0].error, undefined);
  st.fail = true; s.setSetting('lastBackupAt', '2026-12-18T10:00:00');
  await new Promise(r => setTimeout(r, 0));
  assert.ok(seen.some(ev => ev.error)); assert.equal(s.state.settings.lastBackupAt, '2026-12-18T10:00:00');
  off(); const n = seen.length; s.setSetting('x', 1); await new Promise(r => setTimeout(r, 0)); assert.equal(seen.length, n);
});
test('restaurar sustituye todo y no deja deshacer', async () => {
  const s = await loaded(); s.addExpense({desc:'Pan', amountCents:120, groupId:s.state.groups[0].id, date:'2026-12-18'});
  s.replaceAll({groups:[{id:'g', name:'Casa', colorIndex:0, hidden:false, createdAt:'x'}], expenses:[], rules:[]});
  assert.deepEqual([s.state.groups.length, s.state.expenses.length], [1, 0]); assert.equal(s.undo(), null);
});

test('Deshacer va atado a su acción: un aviso viejo no deshace la siguiente', async () => {
  const s = await loaded();
  const e = s.addExpense({desc:'Café', amountCents:180, groupId:s.state.groups[1].id, date:'2026-12-18'});
  s.deleteExpense(e.id); const tDelete = s.undoToken();
  s.addExpense({desc:'Pan', amountCents:120, groupId:s.state.groups[0].id, date:'2026-12-18'}); const tAdd = s.undoToken();
  assert.notEqual(tDelete, tAdd);
  assert.equal(s.undo(tDelete), null);
  assert.deepEqual(s.state.expenses.map(x => x.desc), ['Pan']);
  assert.deepEqual(s.undo(tAdd), {kind:'add'}); assert.equal(s.state.expenses.length, 0);
  assert.equal(s.undoToken(), null);
});
test('reload trae lo que otra ventana guardó y olvida el deshacer', async () => {
  const st = mem(); const a = await loaded(st); const b = await loaded(st);
  b.addExpense({desc:'Pan', amountCents:700, groupId:b.state.groups[0].id, date:'2026-12-18'});
  await a.reload();
  assert.equal(a.state.expenses.length, 1); assert.equal(a.undoToken(), null);
  a.addExpense({desc:'Café', amountCents:900, groupId:a.state.groups[0].id, date:'2026-12-18'});
  assert.deepEqual(st.saved.at(-1).expenses.map(x => x.amountCents), [700, 900]);
});
