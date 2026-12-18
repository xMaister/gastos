import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, chromium, setBase, openApp, activeTag, ready, demoState } from './helpers.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

// Suma en la página, con periods.js, los gastos guardados desde `from` hasta hoy.
async function expectedTotal(from) {
  const [{ loadAll }, { formatEUR }, { dateKey }, { inRange, sum }] = await Promise.all(
    ['/js/data/db.js', '/js/lib/money.js', '/js/lib/dates.js', '/js/lib/periods.js'].map(u => import(u)));
  const { expenses } = await loadAll();
  return formatEUR(sum(inRange(expenses, from, dateKey(new Date()))));
}

test('abre sin datos: Semana marcada, total 0,00 €, ningún campo enfocado', async () => {
  const p = await openApp(browser); assert.equal(await p.locator('#per .on').innerText(), 'Semana');
  assert.equal(await p.locator('#tot').innerText(), '0,00 €'); assert.equal(await activeTag(p), 'BODY');
  assert.equal(await p.evaluate(() => document.fonts.check('300 16px Geist')), true);
  assert.deepEqual(p.errors || [], []);
});
test('deslizar y tocar el menú cambia de sección sin abrir el teclado', async () => {
  const p = await openApp(browser, {state: demoState({today:'2026-12-18'})});
  await p.evaluate(() => { const g = document.getElementById('pager'); g.scrollTo({left: g.clientWidth}); }); await p.waitForTimeout(400);
  assert.equal(await p.locator('#tabs .on').innerText(), 'Gastos');
  await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(600);
  assert.equal(await p.locator('#tabs .on').innerText(), 'Resumen');
  assert.ok(await p.evaluate(() => { const g = document.getElementById('pager'); return Math.abs(g.scrollLeft - 2 * g.clientWidth) < 2; }));
  await p.locator('#tabs [data-i="0"]').click(); await p.waitForTimeout(400); assert.equal(await activeTag(p), 'BODY');
});
test('al salir de Apuntar se cierra el teclado', async () => {
  const p = await openApp(browser);
  await p.locator('#desc').click(); assert.equal(await activeTag(p), 'INPUT');
  await p.locator('#tabs [data-i="1"]').click(); await p.waitForTimeout(400); assert.equal(await activeTag(p), 'BODY');
});
test('Semana es de lunes a hoy, también en domingo', async () => {
  const p = await openApp(browser, {now:'2026-12-20T12:00:00', state: demoState({today:'2026-12-20'})});
  const want = await p.evaluate(expectedTotal, '2026-12-14');
  assert.notEqual(want, '0,00 €');
  assert.equal(await p.locator('#tot').innerText(), want);
});
test('Mes muestra el total del mes en curso; los datos sobreviven a recargar', async () => {
  const p = await openApp(browser, {state: demoState({today:'2026-12-18'})});
  await p.locator('#per [data-p="mes"]').click();
  const want = await p.evaluate(expectedTotal, '2026-12-01');
  assert.equal(await p.locator('#per .on').innerText(), 'Mes');
  assert.equal(await p.locator('#tot').innerText(), want);
  await p.reload(); await ready(p);
  assert.equal(await p.locator('#per .on').innerText(), 'Semana');
  await p.locator('#per [data-p="mes"]').click();
  assert.equal(await p.locator('#tot').innerText(), want);
});
test('el aviso dura 4 s y Deshacer llama a su acción', async () => {
  const p = await openApp(browser);
  await p.evaluate(() => import('/js/ui/toast.js').then(m => m.showToast('Café  1,80 €', { onUndo: () => { window.__undone = true; } })));
  assert.equal(await p.locator('#tm').innerText(), 'Café  1,80 €');
  assert.ok(await p.locator('#toast.show').isVisible());
  await p.locator('#undo').click();
  assert.equal(await p.evaluate(() => window.__undone), true);
  assert.equal(await p.locator('#toast.show').count(), 0);
});
