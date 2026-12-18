import { createRequire } from 'node:module';
export { startServer } from './server.js';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

let base = '';
export const setBase = url => { base = url; };

/** Abre la app con el reloj fijo (o instalado, con `install`); si hay `state`, lo guarda en IndexedDB y recarga. */
export async function openApp(browser, { viewport = { width: 412, height: 870 }, now = '2026-12-18T10:00:00', state = null, hash = '', install = false, context: extra = {} } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: true, locale: 'es-ES', ...extra });
  const page = await context.newPage();
  page.on('pageerror', e => { page.errors = [...(page.errors || []), e]; });
  // install: relojes falsos que se adelantan a mano (medianoche); si no, solo la hora fija.
  if (install) await page.clock.install({ time: new Date(now) }); else await page.clock.setFixedTime(new Date(now));
  await page.goto(base + hash);
  await ready(page);
  if (state) {
    await page.evaluate(s => import('/js/data/db.js').then(m => m.saveAll(s)), state);
    await page.reload();
    await ready(page);
  }
  return page;
}
export const ready = page => page.waitForSelector('html[data-ready]', { state: 'attached' });
export const activeTag = page => page.evaluate(() => document.activeElement?.tagName);

// --- Datos de ejemplo deterministas, portados de la semilla del prototipo ---
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const NAMES = ['Súper', 'Comer fuera', 'Transporte', 'Casa', 'Ocio', 'Compras', 'Salud', 'Otros'];

/** Estado con 8 grupos (g1…g8), gastos de este mes y de `months` meses anteriores, y los fijos Netflix, Gimnasio y Luz. */
export function demoState({ today, months = 12 }) {
  const [y, m, d] = today.split('-').map(Number);
  const t0 = new Date(y, m - 1, d);
  const ago = n => key(new Date(y, m - 1, d - n));
  const monthStart = key(new Date(y, m - 1, 1));
  const at = '2026-01-01T00:00:00';
  const groups = NAMES.map((name, i) => ({ id: 'g' + (i + 1), name, colorIndex: i, hidden: false, createdAt: at }));
  const rules = [
    { id: 'r1', desc: 'Netflix', amountCents: 1399, groupId: 'g5', day: 1, active: true },
    { id: 'r2', desc: 'Gimnasio', amountCents: 3500, groupId: 'g7', day: 1, active: true },
    { id: 'r3', desc: 'Luz', amountCents: 6420, groupId: 'g4', day: 5, active: true },
  ];
  let n = 0;
  const expenses = [];
  const add = (desc, g, cents, date, recurringId = null) =>
    expenses.push({ id: 'e' + (++n), desc, amountCents: cents, groupId: 'g' + g, date, recurringId, createdAt: at, updatedAt: at });
  const seed = [
    ['Café', 2, 180, 0], ['Metro', 3, 150, 1], ['Café', 2, 180, 1], ['Mercadona', 1, 2340, 1], ['Café', 2, 180, 2], ['Metro', 3, 150, 2],
    ['Comida con amigos de las motos', 2, 3200, 3], ['Gasolina', 3, 5000, 4], ['Mercadona', 1, 4785, 5], ['Metro', 3, 150, 5], ['Café', 2, 170, 6],
    ['Farmacia', 7, 895, 7], ['Mercadona', 1, 1890, 9], ['Comida con amigos de las motos', 2, 2850, 10], ['Zapatillas', 6, 5990, 11], ['Cine', 5, 1800, 12],
  ];
  for (const [desc, g, c, a] of seed) if (ago(a) >= monthStart) add(desc, g, c, ago(a));
  let x = 7; const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
  const T = [['Mercadona', 1, 1800, 6200, 4], ['Café', 2, 170, 190, 9], ['Metro', 3, 150, 150, 6], ['Gasolina', 3, 4200, 5600, 2],
    ['Comida con amigos de las motos', 2, 2400, 4200, 1], ['Cine', 5, 900, 1900, 1], ['Farmacia', 7, 450, 1800, 1],
    ['Zapatillas', 6, 3900, 7900, .5], ['Cena de cumpleaños', 2, 2800, 5200, .4], ['Ferretería', 4, 600, 3200, .5]];
  for (let k = 1; k <= months; k++) for (const [desc, g, lo, hi, f] of T) {
    const times = Math.floor(f) + (rnd() < f % 1 ? 1 : 0);
    for (let i = 0; i < times; i++) add(desc, g, Math.round((lo + rnd() * (hi - lo)) / 10) * 10, key(new Date(y, m - 1 - k, 1 + Math.floor(rnd() * 28))));
  }
  for (const r of rules) {
    r.lastMonth = key(new Date(y, m - 2, 1)).slice(0, 7);
    for (let k = months; k >= 0; k--) {
      const dt = key(new Date(y, m - 1 - k, r.day));
      if (dt > key(t0)) continue;
      const cents = r.id === 'r3' && k > 0 ? Math.round((5600 + rnd() * 1600) / 10) * 10 : r.amountCents;
      add(r.desc, Number(r.groupId.slice(1)), cents, dt, r.id);
      r.lastMonth = dt.slice(0, 7);
    }
  }
  return { groups, expenses, rules, settings: {} };
}
