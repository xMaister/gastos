import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startServer, chromium, setBase, openApp, ready, demoState } from './helpers.js';
import { makeBackup, parseBackup } from '../../app/js/lib/backup.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

const saved = p => p.evaluate(() => import('/js/data/db.js').then(m => m.loadAll()));
async function option(p, key) {
  await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(500);
  await p.locator(`#res [data-op="${key}"]`).click(); await p.waitForTimeout(350);
}
const rows = p => p.evaluate(() => [...document.querySelectorAll('#sheet .fr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));

test('Fijos: lista con total al mes; cambiar importe y día; Dejar de repetir', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await option(p, 'fijos');
  assert.equal(await p.locator('#sheet .sh').innerText(), 'Fijos\n113,19 € al mes'.replace('\n', '\n'));
  assert.deepEqual(await rows(p), ['Netflix Ocio, día 1 13,99 €', 'Gimnasio Salud, día 1 35,00 €', 'Luz Casa, día 5 64,20 €']);
  await p.locator('#sheet .fr', { hasText: 'Luz' }).click(); await p.waitForTimeout(250);
  assert.equal(await p.locator('#e-desc').inputValue(), 'Luz'); assert.equal(await p.locator('#e-price').inputValue(), '64,20');
  assert.equal(await p.locator('#r-day').innerText(), 'Día 5');
  await p.locator('#e-price').fill('70');
  await p.locator('#r-day').click();
  assert.equal(await p.locator('#menu #m-main').count(), 0);
  assert.equal(await p.locator('#menu .dg button.on').innerText(), '5');
  await p.locator('#menu .dg button', { hasText: /^10$/ }).click();
  assert.equal(await p.locator('#r-day').innerText(), 'Día 10');
  await p.locator('#r-day').click(); await p.keyboard.press('Escape'); // Escape cierra solo el menú
  assert.equal(await p.locator('#menu').isVisible(), false); assert.ok(await p.locator('#sheet').isVisible());
  await p.locator('#sheet [data-act="rsave"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('#tm').innerText(), 'Cambiado: Luz  70,00 €');
  assert.deepEqual(await rows(p), ['Netflix Ocio, día 1 13,99 €', 'Gimnasio Salud, día 1 35,00 €', 'Luz Casa, día 10 70,00 €']);
  assert.match(await p.locator('#sheet .sh').innerText(), /118,99 € al mes/);
  const r3 = (await saved(p)).rules.find(r => r.id === 'r3');
  assert.deepEqual([r3.amountCents, r3.day, r3.desc], [7000, 10, 'Luz']);
  await p.locator('#sheet .fr', { hasText: 'Netflix' }).click(); await p.waitForTimeout(250);
  await p.locator('#sheet [data-act="stop"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  assert.equal(await p.locator('#tm').innerText(), 'Netflix ya no se repite');
  assert.equal((await saved(p)).rules.find(r => r.id === 'r1').active, false);
  await option(p, 'fijos'); assert.equal((await rows(p)).length, 2);
});
test('Fijos vacío: texto que explica cómo crear uno', async () => {
  const p = await openApp(browser); await option(p, 'fijos');
  assert.equal(await p.locator('#sheet .empty').innerText(), 'No tienes fijos. Para crear uno, al apuntar toca «Hoy» y elige «Cada mes».');
});
test('Grupos: renombrar, cambiar color, ocultar (no sale en Apuntar; sus gastos siguen)', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await option(p, 'grupos');
  assert.equal(await p.locator('#sheet .fr').count(), 8);
  await p.locator('#sheet .fr', { hasText: 'Ocio' }).click(); await p.waitForTimeout(250);
  assert.equal(await p.locator('#gr-name').inputValue(), 'Ocio');
  assert.equal(await p.locator('#sheet .sw').count(), 10);
  assert.equal(await p.locator('#sheet .sw[aria-pressed="true"]').getAttribute('data-ci'), '4');
  await p.locator('#gr-name').fill('cine y series'); await p.locator('#sheet .sw[data-ci="2"]').click();
  await p.locator('#sheet [data-act="gsave"]').click(); await p.waitForTimeout(300);
  assert.ok((await rows(p)).some(t => t.startsWith('Cine y series')));
  const g5 = (await saved(p)).groups.find(g => g.id === 'g5');
  assert.deepEqual([g5.name, g5.colorIndex, g5.hidden], ['Cine y series', 2, false]);
  await p.locator('#sheet .fr', { hasText: 'Casa' }).click(); await p.waitForTimeout(250);
  await p.locator('#gr-name').fill('súper'); await p.locator('#sheet [data-act="gsave"]').click();
  assert.equal(await p.evaluate(() => document.activeElement.id), 'gr-name');
  assert.equal((await saved(p)).groups.find(g => g.id === 'g4').name, 'Casa');
  await p.locator('#sheet [data-act="groups"]').click(); await p.waitForTimeout(250);
  await p.locator('#sheet .fr', { hasText: 'Cine y series' }).click(); await p.waitForTimeout(250);
  await p.locator('#sheet [data-act="hide"]').click(); await p.waitForTimeout(300);
  assert.ok((await rows(p)).some(t => t.startsWith('Cine y series') && t.includes('Oculto')));
  const before = (await saved(p)).expenses.filter(e => e.groupId === 'g5').length;
  assert.ok(before > 0);
  await p.locator('#dim').click({ position: { x: 20, y: 20 } }); await p.waitForSelector('#sheet', { state: 'hidden' });
  await p.locator('#tabs [data-i="0"]').click(); await p.waitForTimeout(500);
  assert.equal(await p.locator('.g[data-g="g5"]').count(), 0);
  assert.equal((await saved(p)).expenses.filter(e => e.groupId === 'g5').length, before);
});
test('Guardar copia: archivo gastos-copia-2026-12-18.txt (descarga si no hay compartir)', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await option(p, 'copia');
  assert.equal(await p.locator('#bk-last').innerText(), 'Aún no has hecho ninguna copia.');
  assert.match(await p.locator('#bk-persist').innerText(), /^(Tus datos están protegidos en este móvil|Este móvil podría borrar los datos si se queda sin espacio: haz copias a menudo)$/);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#sheet [data-act="backup"]').click()]);
  assert.equal(dl.suggestedFilename(), 'gastos-copia-2026-12-18.txt');
  const parsed = parseBackup(await readFile(await dl.path(), 'utf8'));
  assert.equal(parsed.ok, true); assert.equal(parsed.data.expenses.length, (await saved(p)).expenses.length);
  await p.waitForTimeout(100);
  assert.equal(await p.locator('#bk-last').innerText(), 'Última copia: 18 de diciembre');
  assert.match((await saved(p)).settings.lastBackupAt, /^2026-12-18T10:00/);
});
test('Restaurar: pregunta con números, Cancelar no toca nada, Restaurar sustituye', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  const n = (await saved(p)).expenses.length;
  const copy = makeBackup({ groups: [{ id: 'x', name: 'Casa', colorIndex: 0, hidden: false, createdAt: '2026-01-01T00:00:00' }],
    expenses: [{ id: 'a', desc: 'Luz', amountCents: 5000, groupId: 'x', date: '2026-11-03', recurringId: null, createdAt: 'x', updatedAt: 'x' },
      { id: 'b', desc: 'Agua', amountCents: 2000, groupId: 'x', date: '2026-11-04', recurringId: null, createdAt: 'x', updatedAt: 'x' }], rules: [] }, new Date(2026, 11, 1, 9));
  const file = { name: copy.filename, mimeType: 'text/plain', buffer: Buffer.from(copy.text) };
  await option(p, 'copia');
  await p.locator('#restore').setInputFiles(file); await p.waitForTimeout(250);
  assert.equal(await p.locator('#sheet .q').innerText(), `Esto sustituirá tus ${n} gastos actuales por los 2 de la copia del 1 de diciembre. ¿Restaurar?`);
  await p.locator('#sheet [data-act="cancel"]').click(); await p.waitForTimeout(250);
  assert.ok(await p.locator('#bk-last').isVisible()); assert.equal((await saved(p)).expenses.length, n);
  await p.locator('#restore').setInputFiles(file); await p.waitForTimeout(250);
  await p.locator('#sheet [data-act="restore"]').click(); await p.waitForSelector('#sheet', { state: 'hidden' });
  assert.equal(await p.locator('#tm').innerText(), 'Copia restaurada');
  const d = await saved(p);
  assert.deepEqual([d.expenses.length, d.groups.length], [2, 1]);
  await p.locator('#tabs [data-i="0"]').click(); await p.waitForTimeout(500);
  assert.equal(await p.locator('.g[data-g]').count(), 1);
});
test('Restaurar un archivo que no es copia: mensaje y datos intactos', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  const n = (await saved(p)).expenses.length; await option(p, 'copia');
  await p.locator('#restore').setInputFiles({ name: 'hola.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') }); await p.waitForTimeout(250);
  assert.equal(await p.locator('#sheet .err').innerText(), 'El archivo no es una copia de Gastos.');
  assert.equal((await saved(p)).expenses.length, n);
});
test('Exportar a Excel descarga un CSV que empieza por BOM y la cabecera', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(500);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#res [data-op="exportar"]').click()]);
  assert.equal(dl.suggestedFilename(), 'gastos-2026-12-18.csv');
  const t = await readFile(await dl.path(), 'utf8');
  assert.ok(t.startsWith('\uFEFFFecha;Descripción;Grupo;Importe;Fijo\r\n'));
});
test('recordatorio de copia entre el día 1 y el 7 si la última tiene más de 25 días', async () => {
  const p = await openApp(browser, { now: '2027-01-03T10:00:00', state: demoState({ today: '2027-01-03' }) });
  await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(500);
  assert.equal(await p.locator('#res .remind span').innerText(), 'Guarda la copia de diciembre');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#res .remind button').click()]);
  assert.equal(dl.suggestedFilename(), 'gastos-copia-2027-01-03.txt');
  await p.waitForTimeout(150);
  assert.equal(await p.locator('#res .remind').count(), 0);
  const q = await openApp(browser, { now: '2027-01-10T10:00:00', state: demoState({ today: '2027-01-10' }) });
  await q.locator('#tabs [data-i="2"]').click(); await q.waitForTimeout(500);
  assert.equal(await q.locator('#res .remind').count(), 0);
});
test('aviso de instalar: sale con beforeinstallprompt, ✕ lo cierra y no vuelve en 30 días', async () => {
  const p = await openApp(browser);
  const fire = () => p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e); });
  await fire();
  assert.equal(await p.locator('#ihint span').innerText(), 'Instálala para abrirla de un toque');
  await p.locator('#ihint [data-act="install"]').click();
  assert.equal(await p.evaluate(() => window.__prompted), true);
  await fire(); await p.locator('#ihint [data-act="close"]').click();
  assert.equal(await p.locator('#ihint').isVisible(), false);
  assert.match((await saved(p)).settings.installHintDismissedAt, /^2026-12-18/);
  await p.reload(); await ready(p); await fire();
  assert.equal(await p.locator('#ihint').isVisible(), false);
});
