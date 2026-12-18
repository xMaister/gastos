import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, chromium, setBase, openApp, activeTag, demoState } from './helpers.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

const saved = p => p.evaluate(() => import('/js/data/db.js').then(m => m.loadAll()));
const group = (p, name) => p.locator('.g[data-g]', { hasText: name });
async function fill(p, desc, price) {
  await p.locator('#desc').click(); await p.keyboard.type(desc);
  await p.locator('#price').click(); await p.keyboard.type(price);
}
async function saveAndWait(p) {
  await p.locator('#save').click(); await p.waitForSelector('.fxfull');
  await p.waitForSelector('.fxfull', { state: 'detached' }); await p.waitForSelector('#toast.show'); await p.waitForTimeout(600);
}

test('apuntar: qué es, precio, grupo y Guardar; tick, aviso y etiqueta limpia sin teclado', async () => {
  const p = await openApp(browser); await p.locator('#desc').click(); await p.keyboard.type('Comida con amigos de las motos');
  await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.activeElement.id), 'price');
  await p.keyboard.type('32'); await p.locator('.g[data-g]', {hasText:'Comer fuera'}).click();
  await p.locator('#save').click(); await p.waitForSelector('.fxfull'); await p.waitForTimeout(1700);
  assert.equal(await p.locator('#tm').innerText(), 'Comida con amigos de las motos  32,00 €');
  assert.equal(await p.locator('#desc').inputValue(), ''); assert.equal(await activeTag(p), 'BODY');
  assert.equal(await p.locator('.fxfull').count(), 0);
  assert.equal(await group(p, 'Comer fuera').count(), 1);
  const d = await saved(p);
  assert.deepEqual(d.expenses.map(e => [e.desc, e.amountCents, e.date]), [['Comida con amigos de las motos', 3200, '2026-12-18']]);
  assert.equal(await p.locator('#tot').innerText(), '32,00 €');
  assert.deepEqual(p.errors || [], []);
});
test('Intro en el precio guarda si hay grupo', async () => {
  const p = await openApp(browser);
  await p.locator('#price').click(); await p.keyboard.type('5');
  await group(p, 'Ocio').click(); await p.locator('#price').click(); await p.keyboard.press('Enter');
  await p.waitForSelector('#toast.show');
  assert.equal(await p.locator('#tm').innerText(), 'Ocio  5,00 €');
});
test('Deshacer devuelve texto, precio, grupo y fecha', async () => {
  const p = await openApp(browser);
  await p.locator('#day').click(); await p.locator('#menu [data-w="ayer"]').click();
  await fill(p, 'Pan', '1,20'); await group(p, 'Súper').click();
  await saveAndWait(p); await p.locator('#undo').click(); await p.waitForTimeout(150);
  assert.equal(await p.locator('#desc').inputValue(), 'Pan'); assert.equal(await p.locator('#price').inputValue(), '1,20');
  assert.equal(await p.locator('#selg').innerText(), 'Súper'); assert.equal(await p.locator('#day').innerText(), 'Ayer');
  assert.equal((await saved(p)).expenses.length, 0);
  assert.equal(await activeTag(p), 'BODY');
});
test('Guardar sin precio: sacudida y se abre el precio, no guarda', async () => {
  const p = await openApp(browser);
  await group(p, 'Casa').click();
  assert.equal(await p.locator('#save').getAttribute('aria-disabled'), 'true');
  await p.locator('#save').click({ force: true }); // aria-disabled: se puede tocar, pero no guarda
  assert.equal(await p.evaluate(() => document.activeElement.id), 'price');
  assert.ok(await p.locator('#tag.nudge').count());
  await p.waitForTimeout(100); assert.equal((await saved(p)).expenses.length, 0);
  await p.keyboard.type('3'); assert.equal(await p.locator('#save').getAttribute('aria-disabled'), 'false');
});
test('sugerencias: solo rellenan al tocarlas', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  await p.locator('#desc').click(); await p.keyboard.type('Ca');
  assert.ok(await p.locator('#h-desc').isVisible()); assert.equal(await p.locator('#h-desc').innerText(), 'Café');
  assert.equal(await p.locator('#desc').inputValue(), 'Ca');
  assert.ok(!(await p.locator('#h-price').isVisible()));
  await p.locator('#h-desc').click();
  assert.equal(await p.locator('#desc').inputValue(), 'Café');
  assert.ok(await p.locator('#h-price').isVisible()); assert.equal(await p.locator('#h-price').innerText(), '1,80 €');
  assert.equal(await p.locator('#price').inputValue(), '');
  await p.locator('#h-price').click();
  assert.equal(await p.locator('#price').inputValue(), '1,80'); assert.ok(!(await p.locator('#h-price').isVisible()));
});
test('elegir, cambiar con ↺ y crear grupo; "super" usa Súper; ✕ y Escape cancelan', async () => {
  const p = await openApp(browser);
  await group(p, 'Ocio').click();
  assert.equal(await p.locator('#selg').innerText(), 'Ocio'); assert.equal(await p.locator('.g[data-g]').count(), 0);
  await p.locator('#chg').click(); await p.waitForTimeout(100);
  assert.equal(await p.locator('.g[data-g]').count(), 8); assert.equal(await p.locator('#selg').count(), 0);
  await p.locator('#addg').click(); assert.equal(await p.evaluate(() => document.activeElement.id), 'ng');
  await p.keyboard.type('super'); await p.keyboard.press('Enter');
  assert.equal(await p.locator('#selg').innerText(), 'Súper');
  assert.equal((await saved(p)).groups.length, 8);
  await p.locator('#chg').click(); await p.locator('#addg').click(); await p.keyboard.type('Motos');
  await p.locator('#ngno').click();
  assert.equal(await p.locator('#ng').count(), 0); assert.equal(await p.locator('#addg').count(), 1);
  await p.locator('#addg').click(); await p.keyboard.type('Motos'); await p.keyboard.press('Escape');
  assert.equal(await p.locator('#ng').count(), 0);
  await p.locator('#addg').click(); await p.keyboard.type('motos'); await p.locator('#ngok').click();
  assert.equal(await p.locator('#selg').innerText(), 'Motos');
  await p.waitForTimeout(100); assert.equal((await saved(p)).groups.length, 9);
});
test('menú de fecha: Ayer se mantiene; Cada mes día 25 avisa "se apuntará el día 25" y no aparece en Gastos', async () => {
  const p = await openApp(browser);
  await p.locator('#day').click();
  const items = await p.locator('#menu [data-w]').allInnerTexts();
  assert.deepEqual(items.slice(0, 3), ['Hoy', 'Ayer', 'Otro día']); assert.match(items[3], /^Cada mes\s*día 1$/);
  await p.locator('#menu [data-w="ayer"]').click();
  assert.equal(await p.locator('#menu').isVisible(), false);
  await fill(p, 'Pan', '1,20'); await group(p, 'Súper').click(); await saveAndWait(p);
  assert.equal(await p.locator('#day').innerText(), 'Ayer');
  assert.deepEqual((await saved(p)).expenses.map(e => e.date), ['2026-12-17']);
  await p.locator('#day').click(); await p.locator('#menu [data-w="mes"]').click();
  assert.equal(await p.locator('#menu .dg button.on').innerText(), '1');
  assert.equal(await p.locator('#menu .dg button').count(), 28);
  await p.locator('#menu .dg button', { hasText: /^25$/ }).click();
  assert.equal(await p.locator('#day').innerText(), 'Día 25');
  await fill(p, 'Móvil', '15'); await group(p, 'Casa').click(); await saveAndWait(p);
  assert.equal(await p.locator('#tm').innerText(), 'Móvil  15,00 €, se apuntará el día 25');
  assert.equal(await p.locator('#day').innerText(), 'Hoy');
  const d = await saved(p);
  assert.equal(d.expenses.length, 1); assert.deepEqual(d.rules.map(r => [r.desc, r.day, r.lastMonth]), [['Móvil', 25, '2026-11']]);
  await p.locator('#day').click(); await p.locator('#menu [data-w="mes"]').click(); await p.locator('#menu .dg button', { hasText: /^1$/ }).click();
  await fill(p, 'Netflix', '13,99'); await group(p, 'Ocio').click(); await saveAndWait(p);
  assert.equal(await p.locator('#tm').innerText(), 'Netflix  13,99 €, el día 1 de cada mes');
});
test('Ayer vuelve a Hoy tras 5 minutos en segundo plano', async () => {
  const p = await openApp(browser);
  await p.locator('#day').click(); await p.locator('#menu [data-w="ayer"]').click();
  const vis = state => p.evaluate(s => { Object.defineProperty(document, 'visibilityState', { value: s, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, state);
  await vis('hidden'); await p.clock.setFixedTime(new Date('2026-12-18T10:03:00')); await vis('visible');
  assert.equal(await p.locator('#day').innerText(), 'Ayer');
  await vis('hidden'); await p.clock.setFixedTime(new Date('2026-12-18T10:09:00')); await vis('visible');
  assert.equal(await p.locator('#day').innerText(), 'Hoy');
});
test('Otro día: el selector no deja pasar de hoy', async () => {
  const p = await openApp(browser);
  await p.locator('#day').click();
  assert.equal(await p.locator('#menu input[type=date]').getAttribute('max'), '2026-12-18');
  await p.locator('#menu input[type=date]').fill('2026-12-03');
  assert.equal(await p.locator('#day').innerText(), '3 dic');
});
test('primer uso y textos largos: 60 caracteres no rompen la etiqueta; grupo de 24 cabe en su botón', async () => {
  const st = demoState({ today: '2026-12-18', months: 0 });
  st.groups.push({ id: 'g9', name: 'Mantenimiento de la moto', colorIndex: 8, hidden: false, createdAt: '2026-02-01T00:00:00' });
  const p = await openApp(browser, { state: st });
  await p.locator('#desc').click(); await p.keyboard.type('x'.repeat(70));
  assert.equal((await p.locator('#desc').inputValue()).length, 60);
  const fits = sel => p.evaluate(s => { const e = document.querySelector(s); return e.scrollWidth <= e.clientWidth; }, sel);
  assert.ok(await fits('.tag'));
  assert.ok(await fits('.g[data-g="g9"]'));
  await p.locator('.g[data-g="g9"]').click(); await p.waitForSelector('#selg'); await p.waitForTimeout(600); // tras el viaje del grupo
  assert.ok(await fits('.pick')); assert.ok(await fits('#selg'));
  const empty = await openApp(browser);
  assert.equal(await empty.locator('.g[data-g]').count(), 8); assert.equal(await empty.locator('#addg').innerText(), '+ Nuevo');
});
test('360×560: Apuntar cabe sin desplazamiento con el teclado cerrado', async () => {
  const p = await openApp(browser, {viewport:{width:360,height:560}, state: demoState({today:'2026-12-18'})});
  assert.ok(await p.evaluate(() => { const s = document.querySelector('.stage'); return s.scrollHeight <= s.clientHeight; }));
});
