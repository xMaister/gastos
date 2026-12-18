import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, chromium, setBase, openApp, activeTag, demoState } from './helpers.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

const saved = p => p.evaluate(() => import('/js/data/db.js').then(m => m.loadAll()));
async function toGastos(p, per = 'semana') {
  if (per === 'mes') await p.locator('#per [data-p="mes"]').click();
  await p.locator('#tabs [data-i="1"]').click(); await p.waitForTimeout(500);
}
// Total, en la página, de los gastos de un mes hasta hoy.
const monthTotal = (p, ym) => p.evaluate(async ym => {
  const [{ loadAll }, { formatEUR }, { ofMonth, sum }, { dateKey }] = await Promise.all(['/js/data/db.js', '/js/lib/money.js', '/js/lib/periods.js', '/js/lib/dates.js'].map(u => import(u)));
  return formatEUR(sum(ofMonth((await loadAll()).expenses, ym, dateKey(new Date()))));
}, ym);
// Textos de las filas que hay bajo la cabecera de un día.
const rowsUnder = (p, day) => p.evaluate(day => {
  const h = [...document.querySelectorAll('#list .dh')].find(x => x.firstElementChild.textContent === day);
  return h ? [...h.nextElementSibling.querySelectorAll('.it .m')].map(x => x.textContent) : null;
}, day);

test('Semana: días con su total en bloques; vacío con su texto', async () => {
  const e = await openApp(browser); await toGastos(e);
  assert.equal(await e.locator('#list .empty').innerText(), 'Aún no has apuntado nada esta semana.');
  await e.locator('#per [data-p="mes"]').click();
  assert.equal(await e.locator('#list .empty').innerText(), 'Aún no has apuntado nada este mes.');
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p);
  assert.deepEqual(await p.locator('#list .dh span').allInnerTexts(), ['Hoy', 'Ayer', 'Miércoles 16', 'Martes 15', 'Lunes 14']);
  assert.equal(await p.locator('#list .dh b').first().innerText(), '1,80 €');
  assert.deepEqual(await rowsUnder(p, 'Ayer'), ['Metro', 'Café', 'Mercadona']);
  assert.equal(await p.locator('#list .mh2').count(), 0);
  assert.equal(await activeTag(p), 'BODY');
});
test('Mes: nombre del mes fijo arriba, total de arriba sigue al mes, Ver más carga 3 más', async () => {
  const p = await openApp(browser, {state: demoState({today:'2026-12-18', months:12})}); await toGastos(p, 'mes');
  assert.deepEqual(await p.locator('#list .mh2').allInnerTexts(), ['Diciembre', 'Noviembre', 'Octubre']);
  assert.equal(await p.locator('#tot').innerText(), await monthTotal(p, '2026-12'));
  await p.evaluate(() => { const v = document.getElementById('v-gastos'), a = v.querySelector('.anc[data-anc="2026-11"]');
    v.scrollTop += a.getBoundingClientRect().top - v.getBoundingClientRect().top + 60; });
  await p.waitForTimeout(400);
  assert.equal(await p.locator('#tot').innerText(), await monthTotal(p, '2026-11'));
  const stuck = await p.evaluate(() => { const v = document.getElementById('v-gastos').getBoundingClientRect().top;
    return [...document.querySelectorAll('#list .mh2')].filter(h => Math.abs(h.getBoundingClientRect().top - v) < 1).map(h => h.dataset.ym); });
  assert.ok(stuck.includes('2026-11'));
  await p.locator('#list [data-more]').click();
  assert.equal(await p.locator('#list .mh2').count(), 6);
  assert.equal(await p.locator('#list .mh2').nth(5).innerText(), 'Julio');
});
test('editar en la hoja: precio, día (calendario) y grupo con lápiz; Deshacer', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p);
  await p.locator('#list .it', { hasText: 'Mercadona' }).first().click(); await p.waitForTimeout(350);
  assert.ok(await p.locator('#sheet .etag').isVisible());
  assert.equal(await p.locator('#e-desc').inputValue(), 'Mercadona'); assert.equal(await p.locator('#e-price').inputValue(), '23,40');
  assert.equal(await p.locator('#e-dayt').innerText(), 'Ayer'); assert.equal(await activeTag(p), 'BODY');
  assert.equal(await p.locator('#e-groups').isVisible(), false);
  assert.equal(await p.locator('#e-g .g').innerText(), 'Súper');
  await p.locator('#e-price').fill('25,10');
  assert.equal(await p.locator('#e-date').getAttribute('max'), '2026-12-18');
  await p.locator('#e-date').fill('2026-12-15'); assert.equal(await p.locator('#e-dayt').innerText(), '15 dic');
  await p.locator('#e-g .pen').click(); assert.ok(await p.locator('#e-groups').isVisible());
  await p.locator('#e-groups .g', { hasText: 'Compras' }).click();
  assert.equal(await p.locator('#e-groups').isVisible(), false); assert.equal(await p.locator('#e-g .g').innerText(), 'Compras');
  await p.locator('#sheet [data-act="upd"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  assert.equal(await p.locator('#tm').innerText(), 'Cambiado: Mercadona  25,10 €');
  assert.ok((await rowsUnder(p, 'Martes 15')).includes('Mercadona'));
  assert.ok(!(await rowsUnder(p, 'Ayer')).includes('Mercadona'));
  const e = (await saved(p)).expenses.find(x => x.desc === 'Mercadona' && x.date === '2026-12-15');
  assert.deepEqual([e.amountCents, e.groupId], [2510, 'g6']);
  await p.locator('#undo').click(); await p.waitForTimeout(100);
  assert.ok((await rowsUnder(p, 'Ayer')).includes('Mercadona'));
});
test('precio vacío en la hoja: no guarda y se abre el precio', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p);
  await p.locator('#list .it', { hasText: 'Mercadona' }).first().click(); await p.waitForTimeout(350);
  await p.locator('#e-price').fill(''); await p.locator('#e-desc').click();
  await p.locator('#sheet [data-act="upd"]').click();
  assert.equal(await p.evaluate(() => document.activeElement.id), 'e-price');
  assert.ok(await p.locator('#sheet').isVisible());
  await p.locator('#dim').click({ position: { x: 20, y: 20 } }); await p.waitForSelector('#sheet', { state: 'hidden' });
  assert.equal((await saved(p)).expenses.find(x => x.desc === 'Mercadona' && x.date === '2026-12-17').amountCents, 2340);
});
test('fijo: símbolo de repetir; Dejar de repetir quita el símbolo y se puede deshacer', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p, 'mes');
  const row = p.locator('#list .it', { hasText: 'Netflix' }).first();
  assert.equal(await row.locator('.rep').count(), 1);
  await row.click(); await p.waitForTimeout(350);
  assert.match(await p.locator('#sheet .row').innerText(), /Se repite cada mes\s*El día 1 de cada mes/);
  await p.locator('#sheet [data-act="stop"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  assert.equal(await p.locator('#tm').innerText(), 'Netflix ya no se repite');
  assert.equal(await row.locator('.rep').count(), 0);
  assert.equal((await saved(p)).rules.find(r => r.id === 'r1').active, false);
  await p.locator('#undo').click(); await p.waitForTimeout(100);
  assert.equal(await row.locator('.rep').count(), 1);
});
test('editar un fijo: el importe vale para los meses siguientes, el día solo mueve ese gasto', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p, 'mes');
  await p.locator('#list .it', { hasText: 'Gimnasio' }).first().click(); await p.waitForTimeout(350);
  await p.locator('#e-price').fill('39'); await p.locator('#e-date').fill('2026-12-02');
  await p.locator('#sheet [data-act="upd"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  const r = (await saved(p)).rules.find(x => x.id === 'r2');
  assert.deepEqual([r.amountCents, r.day], [3900, 1]);
});
test('Borrar desde la hoja y Deshacer', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p);
  const before = await p.locator('#list .it').count();
  await p.locator('#list .it', { hasText: 'Café' }).first().click(); await p.waitForTimeout(350);
  await p.locator('#sheet [data-act="del"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  assert.equal(await p.locator('#tm').innerText(), 'Borrado: Café');
  assert.equal(await p.locator('#list .it').count(), before - 1);
  await p.locator('#undo').click(); await p.waitForTimeout(100);
  assert.equal(await p.locator('#list .it').count(), before);
});
test('filtro por grupo: pastilla arriba y ✕ lo quita', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toGastos(p);
  await p.evaluate(() => import('/js/ui/gastos.js').then(m => m.setFilter('g1')));
  assert.equal(await p.locator('#flt').innerText(), 'Súper');
  assert.deepEqual([...new Set(await p.locator('#list .it .s').allInnerTexts())], ['Súper']);
  await p.locator('#flt').click();
  assert.equal(await p.locator('#flt').count(), 0);
  assert.ok((await p.locator('#list .it .s').allInnerTexts()).includes('Comer fuera'));
});
test('descripción de 60 caracteres: la fila acaba en puntos suspensivos y el importe se ve entero', async () => {
  const st = demoState({ today: '2026-12-18', months: 0 });
  st.expenses.push({ id: 'long', desc: 'Comida con amigos de las motos en el bar de la carretera vie', amountCents: 9999999, groupId: 'g2', date: '2026-12-18', recurringId: null, createdAt: '2026-12-18T09:00:00', updatedAt: '2026-12-18T09:00:00' });
  const p = await openApp(browser, { state: st }); await toGastos(p);
  const m = await p.evaluate(() => { const r = document.querySelector('.it[data-id="long"]'), t = r.querySelector('.m'), a = r.lastElementChild;
    return { cut: t.scrollWidth > t.clientWidth, ellipsis: getComputedStyle(t).textOverflow, amount: a.textContent, whole: a.scrollWidth <= a.clientWidth, inside: a.getBoundingClientRect().right <= r.getBoundingClientRect().right }; });
  assert.deepEqual(m, { cut: true, ellipsis: 'ellipsis', amount: '99.999,99 €', whole: true, inside: true });
});
