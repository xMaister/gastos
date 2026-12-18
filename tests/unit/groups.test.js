import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GROUP_NAMES, defaultGroups, orderByUse, findGroupByName, newGroup } from '../../app/js/lib/groups.js';

const G = (id, name, createdAt) => ({ id, name, colorIndex: 0, hidden: false, createdAt });
let k = 0;
const E = (groupId, date) => ({ id: 'e' + (++k), desc: '', amountCents: 100, groupId, date, recurringId: null });
const n = (count, groupId, date) => Array.from({ length: count }, () => E(groupId, date));
const seqIds = () => { let i = 0; return () => 'id' + (++i); };

test('orden por uso en 90 días; empate por antigüedad; ocultos fuera', () => {
  const g = [G('a', 'A', '2026-01-01'), G('b', 'B', '2026-01-02'), G('c', 'C', '2026-01-03'), { ...G('h', 'H', '2026-01-04'), hidden: true }];
  const e = [...n(3, 'b', '2026-12-10'), E('a', '2026-10-01'), E('c', '2026-11-30'), ...n(5, 'c', '2026-08-01'), E('h', '2026-12-01')];
  assert.deepEqual(orderByUse(g, e, '2026-12-18').map(x => x.id), ['b', 'a', 'c']);
});

test('buscar por nombre sin tildes ni mayúsculas, y grupo nuevo', () => {
  const d = defaultGroups('2026-12-18T10:00:00', seqIds());
  assert.deepEqual(d.map(x => x.name), DEFAULT_GROUP_NAMES); assert.deepEqual(d.map(x => x.colorIndex), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(findGroupByName(d, 'super').name, 'Súper');
  const m = newGroup('  moto ', d, '2026-12-18T10:00:00', seqIds()); assert.equal(m.name, 'Moto'); assert.equal(m.colorIndex, 8);
});
