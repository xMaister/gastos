// Revisión final (Impeccable): capturas de cada estado en .impeccable/review/ y comprobaciones mecánicas.
// Uso: node tools/review.mjs   → escribe las capturas y imprime los hallazgos en JSON.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { startServer, chromium, setBase, openApp, demoState } from '../tests/e2e/helpers.js';

const OUT = fileURLToPath(new URL('../.impeccable/review/', import.meta.url));
await mkdir(OUT, { recursive: true });

// Comprobaciones dentro de la página, sobre lo que se ve: banda, sección activa, hoja, menú y aviso.
function audit() {
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; };
  const active = document.querySelectorAll('.view')[[...document.querySelectorAll('#tabs button')].findIndex(b => b.classList.contains('on'))];
  const sheetOpen = !document.getElementById('sheet').hidden;
  const roots = [document.querySelector('.top'), active, document.getElementById('menu'), document.getElementById('toast'), document.getElementById('ihint'), sheetOpen && document.getElementById('sheet')].filter(Boolean);
  const inRoots = el => roots.some(r => r.contains(el)) && !(sheetOpen && !document.getElementById('sheet').contains(el) && !document.getElementById('menu').contains(el) && !document.getElementById('toast').contains(el));
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > .5) return c; } return parse(getComputedStyle(document.body).backgroundColor); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const out = { contrast: [], clipped: [], targets: [], weight: [] };
  const all = [...document.querySelectorAll('body *')].filter(el => inRoots(el) && vis(el));
  for (const el of all) {
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const cs = getComputedStyle(el);
    if (own && !el.closest('[aria-disabled="true"]') && parseFloat(cs.opacity) === 1) {
      const svgText = el instanceof SVGElement;
      const fg = parse(svgText ? cs.fill : cs.color), bg = bgOf(svgText ? el.ownerSVGElement : el), size = parseFloat(cs.fontSize);
      const need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5, r = ratio(fg, bg);
      if (r < need) out.contrast.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${el.textContent.trim().slice(0, 24)}" ${r.toFixed(2)} < ${need}`);
      const w = +cs.fontWeight;
      if (w > 500 || (w === 500 && !el.matches('.seg button.on, .save'))) out.weight.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${el.textContent.trim().slice(0, 24)}" ${w}`);
    }
    if (!(el instanceof SVGElement) && (cs.overflowX === 'hidden' || cs.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && !el.matches('.app, .pager, .view, .card, .rr .t, .sheet, .mb'))
      out.clipped.push(`${el.tagName.toLowerCase()}#${el.id}.${[...el.classList].join('.')} ${el.scrollWidth}>${el.clientWidth}`);
    if (el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('.pager') ) out.clipped.push(`offscreen ${el.tagName.toLowerCase()}#${el.id}.${[...el.classList].join('.')}`);
    if (el.matches('button, input:not([type=date]):not([type=file]), [role=button], label.btn2, label.eday, .menu label, .cs .hit')) {
      const r = el.getBoundingClientRect(), b = getComputedStyle(el, '::before');
      const h = Math.max(r.height, b.content !== 'none' ? parseFloat(b.height) || 0 : 0), w = Math.max(r.width, b.content !== 'none' ? parseFloat(b.width) || 0 : 0);
      const min = el.matches('.g') ? 38 : el.matches('.dg button') ? 36 : el.matches('.cs .hit') ? 0 : 44;
      if (h < min - .5 || (w < min - .5 && !el.matches('.cs .hit'))) out.targets.push(`${el.tagName.toLowerCase()}#${el.id}.${[...el.classList].join('.')} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)}" ${Math.round(w)}×${Math.round(h)}`);
    }
  }
  return out;
}

const states = [
  ['apuntar-vacio', async () => {}],
  ['apuntar-grupo', async p => { await p.locator('#desc').click(); await p.keyboard.type('Comida con amigos de las motos'); await p.locator('#price').click(); await p.keyboard.type('32');
    await p.locator('.g[data-g]', { hasText: 'Comer fuera' }).click(); await p.waitForTimeout(700); await p.evaluate(() => document.activeElement.blur()); }],
  ['tick', async p => { await p.locator('#price').click(); await p.keyboard.type('32'); await p.locator('.g[data-g]', { hasText: 'Ocio' }).click(); await p.waitForTimeout(700);
    await p.locator('#save').click(); await p.waitForTimeout(760); }, { noAudit: true }],
  ['gastos-semana', async p => { await p.locator('#tabs [data-i="1"]').click(); await p.waitForTimeout(600); }],
  ['gastos-mes', async p => { await p.locator('#per [data-p="mes"]').click(); await p.locator('#tabs [data-i="1"]').click(); await p.waitForTimeout(600);
    await p.evaluate(() => { const v = document.getElementById('v-gastos'), a = v.querySelector('.anc[data-anc="2026-11"]'); v.scrollTop += a.getBoundingClientRect().top - v.getBoundingClientRect().top + 140; }); await p.waitForTimeout(400); }],
  ['editar', async p => { await p.locator('#tabs [data-i="1"]').click(); await p.waitForTimeout(600); await p.locator('#list .it', { hasText: 'Mercadona' }).first().click(); await p.waitForTimeout(400);
    await p.locator('#e-g .pen').click(); await p.waitForTimeout(700); }],
  ['resumen-fijo', async p => { await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(600); await p.locator('.cs .hit[data-ci="1"]').click(); await p.waitForTimeout(1200); }],
  ['fijos', async p => { await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(600); await p.locator('#res [data-op="fijos"]').click(); await p.waitForTimeout(500); }],
  ['copia', async p => { await p.locator('#tabs [data-i="2"]').click(); await p.waitForTimeout(600); await p.locator('#res [data-op="copia"]').click(); await p.waitForTimeout(600); }],
];

const server = await startServer(); setBase(server.url);
const browser = await chromium.launch();
const findings = {};
for (const [vw, vh] of [[412, 870], [360, 560]]) for (const scheme of ['light', 'dark']) for (const [name, run, opt = {}] of states) {
  const p = await openApp(browser, { viewport: { width: vw, height: vh }, state: demoState({ today: '2026-12-18' }), context: { deviceScaleFactor: 2, colorScheme: scheme } });
  await run(p);
  const file = `${name}-${vw}-${scheme}.png`;
  await p.screenshot({ path: OUT + file });
  if (!opt.noAudit) { const a = await p.evaluate(audit); for (const [k, v] of Object.entries(a)) for (const f of v) (findings[`${k}: ${f}`] ??= []).push(`${name}-${vw}-${scheme}`); }
  if (p.errors?.length) (findings['errors: ' + p.errors.map(String).join(' | ')] ??= []).push(file);
  await p.context().close();
}
// Las dos vistas que pide la revisión de Impeccable para la web.
for (const [file, w, h] of [['mobile.png', 412, 870], ['desktop.png', 1280, 800]]) {
  const p = await openApp(browser, { viewport: { width: w, height: h }, state: demoState({ today: '2026-12-18' }), context: { deviceScaleFactor: 2 } });
  await p.screenshot({ path: OUT + file }); await p.context().close();
}
// Foco con teclado: cada parada del tabulador en Apuntar debe verse.
const p = await openApp(browser, { state: demoState({ today: '2026-12-18' }) });
const focus = [];
for (let i = 0; i < 16; i++) {
  await p.keyboard.press('Tab');
  focus.push(await p.evaluate(() => { const el = document.activeElement, cs = getComputedStyle(el);
    const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0, caret = el.matches('input[type=text]');
    return `${el.tagName.toLowerCase()}#${el.id}.${[...el.classList].join('.')} ${ring ? 'anillo' : caret ? 'cursor' : 'SIN FOCO VISIBLE'}`; }));
}
await browser.close(); await server.close();
console.log(JSON.stringify({ findings, focus }, null, 1));
