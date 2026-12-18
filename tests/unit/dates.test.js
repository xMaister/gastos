import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, addDays, weekStartKey, monthOf, addMonths, monthName, monthShort, dayLabel, shortDate, longDate } from '../../app/js/lib/dates.js';

// 18-12-2026 es viernes
test('claves locales y semana desde el lunes', () => {
  assert.equal(dateKey(new Date(2026, 11, 18, 23, 59)), '2026-12-18');
  assert.equal(weekStartKey('2026-12-18'), '2026-12-14'); assert.equal(weekStartKey('2026-12-20'), '2026-12-14');
  assert.equal(weekStartKey('2026-12-14'), '2026-12-14'); assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addMonths('2026-01', -1), '2025-12'); assert.equal(monthOf('2026-12-05'), '2026-12');
});

test('nombres en español', () => {
  assert.equal(monthName('2026-11', 2026), 'Noviembre'); assert.equal(monthName('2025-11', 2026), 'Noviembre 2025');
  assert.equal(monthShort('2026-09'), 'sep'); assert.equal(monthShort('2026-12'), 'dic');
  assert.equal(dayLabel('2026-12-18', '2026-12-18'), 'Hoy'); assert.equal(dayLabel('2026-12-17', '2026-12-18'), 'Ayer');
  assert.equal(dayLabel('2026-12-16', '2026-12-18'), 'Miércoles 16'); assert.equal(shortDate('2026-12-15'), '15 dic');
  assert.equal(longDate('2026-12-01'), '1 de diciembre');
});
