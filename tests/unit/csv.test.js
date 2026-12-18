import test from 'node:test';
import assert from 'node:assert/strict';
import { toCSV } from '../../app/js/lib/csv.js';

test('CSV para Excel en español', () => {
  const t = toCSV({ groups:[{id:'g', name:'Casa'}], expenses:[
    {id:'2', desc:'Café', amountCents:180, groupId:'g', date:'2026-12-03', recurringId:null},
    {id:'1', desc:'Luz; casa', amountCents:6420, groupId:'g', date:'2026-12-01', recurringId:'r'} ]});
  assert.ok(t.startsWith('\uFEFF'));
  assert.deepEqual(t.slice(1).split('\r\n'), ['Fecha;Descripción;Grupo;Importe;Fijo', '01/12/2026;"Luz; casa";Casa;64,20;Sí', '03/12/2026;Café;Casa;1,80;', '']);
});
test('CSV: comillas duplicadas, saltos de línea y miles sin punto', () => {
  const t = toCSV({ groups:[{id:'g', name:'Ca"sa'}], expenses:[
    {id:'1', desc:'Dos\nlíneas', amountCents:123456, groupId:'g', date:'2026-12-01', recurringId:null} ]});
  assert.equal(t.slice(1).split('\r\n')[1], '01/12/2026;"Dos\nlíneas";"Ca""sa";1234,56;');
});
