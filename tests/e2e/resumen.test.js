import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, chromium, setBase, openApp, demoState } from './helpers.js';

let server, browser;
before(async () => { server = await startServer(); setBase(server.url); browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server?.close(); });

async function toResumen(p) { await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(500); }
// Serie de n meses y media de los cerrados, calculadas en la página con periods.js.
const series = (p, n) => p.evaluate(async n => {
  const [{ loadAll }, { monthlySeries, closedAverage }, { formatEURShort, formatEUR }, { dateKey }] = await Promise.all(['/js/data/db.js', '/js/lib/periods.js', '/js/lib/money.js', '/js/lib/dates.js'].map(u => import(u)));
  const s = monthlySeries((await loadAll()).expenses, dateKey(new Date()), n);
  return { s: s.map(x => ({ ym: x.ym, short: formatEURShort(x.cents), eur: formatEUR(x.cents) })), avg: 'media ' + formatEURShort(closedAverage(s)) };
}, n);
const chwTop = p => p.evaluate(() => Math.round(document.getElementById('chw').getBoundingClientRect().top - document.getElementById('v-resumen').getBoundingClientRect().top));

test('gráfico: 6 meses de entrada, este mes en negro, total en cada columna, media de meses cerrados', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toResumen(p);
  assert.equal(await p.locator('.rng .on').innerText(), '6 meses');
  assert.equal(await p.locator('.cs .bar2').count(), 6);
  assert.equal(await p.locator('.cs .bar2').nth(5).getAttribute('class'), 'bar2 cur sel');
  assert.equal(await p.locator('.cs .bar2.cur').count(), 1);
  const want = await series(p, 6);
  assert.deepEqual(await p.locator('.cs .cv2').allTextContents(), want.s.map(x => x.short));
  assert.deepEqual(await p.locator('.cs .cx').allTextContents(), ['jul', 'ago', 'sept', 'oct', 'nov', 'dic'].map(m => m.slice(0, 3)));
  assert.equal(await p.locator('.akey text').textContent(), want.avg);
  assert.equal(await p.locator('.cs .avg2').count(), 1);
  assert.equal(await p.locator('.cs .ya').count(), 1); assert.equal(await p.locator('.cs .bl').count(), 1);
  const colors = await p.evaluate(() => ['.bl', '.ya'].map(s => getComputedStyle(document.querySelector('.cs ' + s)).stroke));
  assert.deepEqual(colors, ['rgb(217, 220, 224)', 'rgb(217, 220, 224)']);
  // columnas de base recta y extremo redondo, como mucho 12 px de ancho
  const bw = await p.evaluate(() => document.querySelector('.cs .bar2').getBBox().width);
  assert.ok(bw <= 12 && bw > 4);
  assert.deepEqual(p.errors || [], []);
});
test('1 año: 12 columnas, totales sin €; 3 meses: 3 columnas', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toResumen(p);
  await p.locator('.rng [data-r="12"]').click();
  assert.equal(await p.locator('.cs .bar2').count(), 12);
  const labels = await p.locator('.cs .cv2').allTextContents();
  assert.ok(labels.every(t => !t.includes('€')), labels.join('|'));
  assert.equal(await p.locator('.cs .cv2').first().evaluate(e => e.style.fontSize), '10px');
  assert.equal(await p.locator('.akey text').textContent(), (await series(p, 12)).avg);
  await p.locator('.rng [data-r="3"]').click();
  assert.equal(await p.locator('.cs .bar2').count(), 3); assert.equal(await p.locator('.rng .on').innerText(), '3 meses');
});
test('tocar una columna: el gráfico se queda fijo y el resumen sube a ese mes; deslizar lo suelta', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toResumen(p);
  assert.equal(await p.locator('#per .on').innerText(), 'Semana');
  await p.locator('.cs .hit[data-ci="1"]').click(); await p.waitForTimeout(1100);
  assert.equal(await p.locator('#per .on').innerText(), 'Mes');
  assert.ok(await p.locator('#res.pinned').count());
  assert.equal(await chwTop(p), 0);
  const under = await p.evaluate(() => { const c = document.getElementById('chw').getBoundingClientRect().bottom;
    // las líneas ya pasadas se quedan en el mismo sitio; la última es la que se ve encima
    const h = [...document.querySelectorAll('#res .mh2')].filter(x => Math.abs(x.getBoundingClientRect().top - c) < 2).at(-1); return h?.textContent; });
  assert.equal(under, 'Agosto');
  assert.equal(await p.locator('#tot').innerText(), (await series(p, 6)).s[1].eur);
  assert.equal(await p.locator('.cs .bar2').nth(1).getAttribute('class'), 'bar2 sel');
  await p.evaluate(() => { document.getElementById('v-resumen').scrollTop += 80; }); await p.waitForTimeout(200);
  assert.equal(await chwTop(p), -80);
  await p.evaluate(() => { document.getElementById('v-resumen').scrollTop += 400; }); await p.waitForTimeout(200);
  assert.equal(await p.locator('#res.pinned').count(), 0);
});
test('las columnas también se eligen con el teclado', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toResumen(p);
  assert.equal(await p.locator('.cs .hit[data-ci="2"]').getAttribute('aria-label'), 'Septiembre, ' + (await series(p, 6)).s[2].eur);
  await p.locator('.cs .hit[data-ci="2"]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1100);
  assert.equal(await p.locator('#per .on').innerText(), 'Mes');
  assert.equal(await p.locator('.cs .bar2').nth(2).getAttribute('class'), 'bar2 sel');
});
test('filas por grupo con porcentaje; tocar una lleva a Gastos filtrado', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) }); await toResumen(p);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#res .rr')].map(r => [r.querySelector('.n > span').textContent, r.querySelector('.p').textContent, r.lastElementChild.previousElementSibling.textContent]));
  assert.ok(rows.length >= 3);
  assert.match(rows[0][1], /^\d+ %$/); assert.match(rows[0][2], /^[\d.]+,\d\d €$/);
  const widths = await p.evaluate(() => [...document.querySelectorAll('#res .rr .t b')].map(b => b.style.width));
  assert.equal(widths[0], '100%');
  await p.locator('#res .rr', { hasText: 'Transporte' }).click(); await p.waitForTimeout(600);
  assert.equal(await p.locator('#tabs .on').innerText(), 'Gastos');
  assert.equal(await p.locator('#flt').innerText(), 'Transporte');
  assert.deepEqual([...new Set(await p.locator('#list .it .s').allInnerTexts())], ['Transporte']);
});
test('Mes: una tarjeta por mes bajo su línea, Ver más y opciones abajo', async () => {
  const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
  await p.locator('#per [data-p="mes"]').click(); await toResumen(p);
  assert.deepEqual(await p.locator('#res .mh2').allInnerTexts(), ['Diciembre', 'Noviembre', 'Octubre']);
  await p.locator('#res [data-more]').click();
  assert.equal(await p.locator('#res .mh2').count(), 6); assert.equal(await p.locator('#list .mh2').count(), 6);
  assert.deepEqual(await p.locator('#res .op > span').allInnerTexts(), ['Fijos\n3 fijos, 113,19 € al mes', 'Grupos', 'Copia de seguridad', 'Exportar a Excel']);
});
test('sin datos: gráfico con meses a cero sin errores y el texto vacío', async () => {
  const p = await openApp(browser); await toResumen(p);
  assert.equal(await p.locator('.cs .bar2').count(), 6);
  assert.deepEqual(await p.locator('.cs .cv2').allTextContents(), Array(6).fill('0 €'));
  assert.equal(await p.locator('.cs .avg2').count(), 0);
  assert.equal(await p.locator('#res .empty').innerText(), 'Cuando apuntes gastos, aquí verás en qué se te va el dinero.');
  assert.equal(await p.locator('#res .op > span').first().innerText(), 'Fijos\n0 fijos, 0,00 € al mes');
  assert.deepEqual(p.errors || [], []);
});
