import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestDesc, lastPrice } from '../../app/js/lib/suggest.js';

let k = 0;
const D = desc => ({ id: 'e' + (++k), desc, amountCents: 100, groupId: 'g', date: '2026-12-10', recurringId: null, createdAt: '2026-12-10T10:00:' + String(k).padStart(2, '0') });

test('sugerencia: 2 letras por inicio, 3 también por contenido, por frecuencia, nunca la exacta', () => {
  const e = [D('Comida con amigos de las motos'), D('Comida con amigos de las motos'), D('Comic'), D('Café'), D('Café'), D('Café')];
  assert.equal(suggestDesc(e, 'c'), null); assert.equal(suggestDesc(e, 'co'), 'Comida con amigos de las motos');
  assert.equal(suggestDesc(e, 'am'), null); assert.equal(suggestDesc(e, 'amig'), 'Comida con amigos de las motos');
  assert.equal(suggestDesc(e, 'cafe'), null);
});

test('último precio por fecha más reciente', () => {
  const e = [{ ...D('Café'), amountCents: 170, date: '2026-12-01' }, { ...D('café'), amountCents: 180, date: '2026-12-17' }];
  assert.equal(lastPrice(e, 'CAFE'), 180); assert.equal(lastPrice(e, 'té'), null);
});
