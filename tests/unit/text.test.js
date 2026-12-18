import test from 'node:test';
import assert from 'node:assert/strict';
import { norm, cleanText, capitalize } from '../../app/js/lib/text.js';

test('norm ignora tildes, mayúsculas y espacios', () => {
  assert.equal(norm('  Súper  '), 'super'); assert.equal(norm('Comida  con AMIGOS'), 'comida con amigos');
  assert.equal(cleanText(' a   b '), 'a b'); assert.equal(capitalize('moto'), 'Moto');
});
