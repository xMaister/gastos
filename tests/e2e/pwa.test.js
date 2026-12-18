import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, chromium, setBase, openApp, ready, demoState } from './helpers.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

const saved = p => p.evaluate(() => import('/js/data/db.js').then(m => m.loadAll()));
const G = [{ id: 'g4', name: 'Casa', colorIndex: 3, hidden: false, createdAt: '2026-01-01T00:00:00' }];

test('manifiesto válido: Gastos, standalone, vertical, iconos 192 y 512', async () => {
  const p = await openApp(browser);
  const m = await p.evaluate(async () => {
    const href = document.querySelector('link[rel=manifest]').getAttribute('href');
    const j = await (await fetch(href)).json();
    const sizes = await Promise.all(j.icons.map(i => new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth + 'x' + im.naturalHeight); im.onerror = () => r('error'); im.src = i.src; })));
    return { j, sizes, theme: document.querySelector('meta[name=theme-color]').content };
  });
  assert.deepEqual([m.j.name, m.j.short_name, m.j.display, m.j.orientation, m.j.lang, m.j.start_url, m.j.theme_color, m.j.background_color],
    ['Gastos', 'Gastos', 'standalone', 'portrait', 'es', './', '#ffffff', '#f1f2f4']);
  assert.deepEqual(m.j.icons.map(i => [i.sizes, i.purpose || 'any']), [['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']]);
  assert.deepEqual(m.sizes, ['192x192', '512x512', '512x512']);
  assert.equal(m.theme, '#ffffff'); // la barra de estado, del blanco de la banda de arriba
});
test('sin conexión desde la segunda visita, con la letra', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); await ready(p);
  assert.ok(await p.evaluate(() => !!navigator.serviceWorker.controller));
  await p.context().setOffline(true);
  await p.reload(); await ready(p);
  assert.ok(await p.locator('#tabs').isVisible());
  assert.equal(await p.locator('#tot').innerText(), '113,80 €');
  assert.equal(await p.evaluate(async () => { await document.fonts.load('300 16px Geist'); return document.fonts.check('300 16px Geist'); }), true);
  await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(400);
  assert.equal(await p.locator('.cs .bar2').count(), 6);
  await p.context().setOffline(false);
});
test('abrir dos veces el mismo día no duplica fijos; tras meses sin abrir apunta los saltados', async () => {
  const state = { groups: G, expenses: [], settings: {},
    rules: [{ id: 'r', desc: 'Luz', amountCents: 6420, groupId: 'g4', day: 5, active: true, lastMonth: '2026-09' }] };
  const p = await openApp(browser, { state });
  assert.deepEqual((await saved(p)).expenses.map(e => e.date).sort(), ['2026-10-05', '2026-11-05', '2026-12-05']);
  await p.reload(); await ready(p);
  assert.equal((await saved(p)).expenses.length, 3);
});
test('a medianoche con la app abierta se apunta el fijo del día', async () => {
  const state = { groups: G, expenses: [], settings: {},
    rules: [{ id: 'r', desc: 'Móvil', amountCents: 1500, groupId: 'g4', day: 19, active: true, lastMonth: '2026-11' }] };
  const p = await openApp(browser, { now: '2026-12-18T23:59:50', state, install: true });
  await p.locator('#tabs [data-i="1"]').click(); await p.clock.runFor(600);
  assert.equal((await saved(p)).expenses.length, 0);
  await p.clock.runFor(20000);
  await p.clock.runFor(600);
  const d = await saved(p);
  assert.deepEqual(d.expenses.map(e => [e.desc, e.date]), [['Móvil', '2026-12-19']]);
  assert.equal(await p.locator('#list .dh span').first().innerText(), 'Hoy');
  assert.equal(await p.locator('#tot').innerText(), '15,00 €');
});
test('al volver a primer plano otro día se apuntan los fijos pendientes', async () => {
  const state = { groups: G, expenses: [], settings: {},
    rules: [{ id: 'r', desc: 'Móvil', amountCents: 1500, groupId: 'g4', day: 19, active: true, lastMonth: '2026-11' }] };
  const p = await openApp(browser, { now: '2026-12-18T10:00:00', state });
  await p.clock.setFixedTime(new Date('2026-12-19T10:00:00'));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(100);
  assert.equal((await saved(p)).expenses.length, 1);
});

import { cp, mkdtemp, readFile as rf, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampServiceWorker } from '../../tools/stamp-sw.mjs';
import { startServer as serve } from './server.js';

test('al publicar una versión nueva, la app abierta se actualiza sola al volver a ella', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gastos-upd-'));
  await cp(fileURLToPath(new URL('../../app/', import.meta.url)), dir, { recursive: true });
  await stampServiceWorker(dir);
  const site = await serve(dir + '/');
  const context = await browser.newContext({ viewport: { width: 412, height: 870 }, locale: 'es-ES' });
  try {
    const p = await context.newPage();
    await p.goto(site.url); await ready(p);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await ready(p);
    assert.ok(await p.evaluate(() => !!navigator.serviceWorker.controller));
    // Se publica una versión nueva: otro estilo y otra versión de la caché.
    await writeFile(join(dir, 'css/app.css'), (await rf(join(dir, 'css/app.css'), 'utf8')) + '\n#tabs{outline:3px solid rgb(1, 2, 3)}\n');
    await stampServiceWorker(dir);
    // El usuario vuelve a la app (sin cerrarla).
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForFunction(() => getComputedStyle(document.getElementById('tabs')).outlineColor === 'rgb(1, 2, 3)', null, { timeout: 15000 });
  } finally { await context.close(); await site.close(); await rm(dir, { recursive: true, force: true }); }
});
test('si estás a medias apuntando, la versión nueva espera a que salgas de la app', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gastos-upd2-'));
  await cp(fileURLToPath(new URL('../../app/', import.meta.url)), dir, { recursive: true });
  await stampServiceWorker(dir);
  const site = await serve(dir + '/');
  const context = await browser.newContext({ viewport: { width: 412, height: 870 }, locale: 'es-ES' });
  try {
    const p = await context.newPage();
    await p.goto(site.url); await ready(p);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await ready(p);
    await p.locator('#desc').click(); await p.keyboard.type('Pan');
    await writeFile(join(dir, 'css/app.css'), (await rf(join(dir, 'css/app.css'), 'utf8')) + '\n#tabs{outline:3px solid rgb(1, 2, 3)}\n');
    await stampServiceWorker(dir);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.evaluate(() => new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })));
    await p.waitForTimeout(500);
    assert.equal(await p.locator('#desc').inputValue(), 'Pan'); // no se ha recargado encima de lo que escribías
  } finally { await context.close(); await site.close(); await rm(dir, { recursive: true, force: true }); }
});
