import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, chromium, setBase, openApp, ready, demoState } from './helpers.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

const saved = p => p.evaluate(() => import('/js/data/db.js').then(m => m.loadAll()));
async function quickSave(p, price, group) {
  await p.locator('#price').click(); await p.keyboard.type(price);
  await p.locator('.g[data-g]', { hasText: group }).click(); await p.locator('#save').click();
}

test('si no se puede guardar, se avisa y no se queda en silencio', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  const n = (await saved(p)).expenses.length;
  await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw new DOMException('lleno', 'QuotaExceededError'); }; });
  await quickSave(p, '5', 'Ocio'); await p.waitForTimeout(300);
  assert.ok(await p.locator('#alert').isVisible());
  assert.equal(await p.locator('#alert').innerText(), 'No se ha podido guardar. Libera espacio en el móvil y vuelve a intentarlo.');
  const kept = await saved(p); // un guardado que falla no borra lo que ya había
  assert.deepEqual([kept.expenses.length, kept.groups.length], [n, 8]);
  await p.waitForSelector('.fxfull', { state: 'detached' }); await p.waitForTimeout(100);
  await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
  await quickSave(p, '6', 'Casa'); await p.waitForTimeout(300);
  assert.equal(await p.locator('#alert').isVisible(), false);
});
test('si no se pueden abrir los datos, se dice y no se deja apuntar encima', async () => {
  const context = await browser.newContext({ viewport: { width: 412, height: 870 }, locale: 'es-ES' });
  await context.addInitScript(() => { IDBFactory.prototype.open = function () { throw new DOMException('roto', 'UnknownError'); }; });
  const p = await context.newPage(); await p.goto(server.url); await ready(p);
  assert.equal(await p.locator('#alert').innerText(), 'No se han podido abrir tus datos. Cierra la app y vuelve a abrirla.');
  assert.equal(await p.locator('.g[data-g]').count(), 0);
  await context.close();
});
test('dos ventanas de la app no se pisan los gastos', async () => {
  const a = await openApp(browser);
  const b = await a.context().newPage(); await b.goto(server.url); await ready(b);
  await quickSave(b, '7', 'Ocio'); await b.waitForSelector('#toast.show');
  await a.waitForTimeout(300);
  await quickSave(a, '9', 'Casa'); await a.waitForSelector('#toast.show'); await a.waitForTimeout(200);
  assert.deepEqual((await saved(a)).expenses.map(e => e.amountCents).sort(), [700, 900]);
  assert.equal(await a.locator('#tot').innerText(), '16,00 €');
});
test('al guardar se quita el aviso anterior: su Deshacer no puede deshacer el gasto nuevo', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  const n = (await saved(p)).expenses.length;
  await p.locator('#tabs [data-i="1"]').click(); await p.waitForTimeout(500);
  await p.locator('#list .it', { hasText: 'Café' }).first().click(); await p.waitForTimeout(350);
  await p.locator('#sheet [data-act="del"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  await p.locator('#tabs [data-i="0"]').click(); await p.waitForTimeout(500);
  await quickSave(p, '5', 'Ocio'); await p.waitForTimeout(100);
  assert.equal(await p.locator('#toast.show').count(), 0);
  await p.waitForSelector('#toast.show'); assert.equal(await p.locator('#tm').innerText(), 'Ocio  5,00 €');
  await p.locator('#undo').click(); await p.waitForTimeout(150);
  const d = await saved(p);
  assert.equal(d.expenses.length, n - 1); assert.ok(!d.expenses.some(e => e.amountCents === 500));
});
test('mientras el almacenamiento no sea permanente, se pide de nuevo al guardar', async () => {
  const context = await browser.newContext({ viewport: { width: 412, height: 870 }, locale: 'es-ES', hasTouch: true });
  await context.addInitScript(() => { window.__persist = 0;
    Object.defineProperty(navigator, 'storage', { value: { persist: async () => { window.__persist++; return false; }, persisted: async () => false, estimate: async () => ({}) } }); });
  const p = await context.newPage(); await p.goto(server.url); await ready(p);
  await quickSave(p, '5', 'Ocio'); await p.waitForSelector('#toast.show'); await p.waitForTimeout(700);
  await quickSave(p, '6', 'Casa'); await p.waitForSelector('.fxfull', { state: 'detached' }); await p.waitForTimeout(200);
  assert.ok(await p.evaluate(() => window.__persist) >= 2);
  await context.close();
});
