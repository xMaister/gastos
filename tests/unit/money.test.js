import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, formatEUR, formatEURShort, formatCompact, amountToInput } from '../../app/js/lib/money.js';

test('parseAmount entiende cómo se escribe en España', () => {
  assert.equal(parseAmount('23,40'), 2340); assert.equal(parseAmount('23.40'), 2340);
  assert.equal(parseAmount('12,5'), 1250); assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('1.234,56'), 123456); assert.equal(parseAmount('1.234'), 123400);
  assert.equal(parseAmount('1234'), 123400); assert.equal(parseAmount(' 5 € '), 500);
  assert.equal(parseAmount('12,'), 1200); assert.equal(parseAmount('99999,99'), 9999999);
});

test('parseAmount rechaza lo que no es un importe válido', () => {
  for (const t of ['', '0', '0,00', 'abc', '-3', '12,345', '100000', '1,2,3']) assert.equal(parseAmount(t), 0, t);
});

test('formatos', () => {
  assert.equal(formatEUR(2340), '23,40 €'); assert.equal(formatEUR(123456), '1234,56 €');
  assert.equal(formatEUR(1234500), '12.345,00 €'); assert.equal(formatEURShort(42740), '427 €');
  assert.equal(formatCompact(42740), '427'); assert.equal(formatCompact(123456), '1,2k');
  assert.equal(amountToInput(2340), '23,40'); assert.equal(amountToInput(123456), '1234,56');
});
