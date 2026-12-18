import * as db from './data/db.js';
import { createStore } from './data/store.js';
import { dateKey } from './lib/dates.js';
import { mountShell } from './ui/shell.js';
import { mountApuntar, refreshGroupOrder } from './ui/apuntar.js';
import { mountGastos } from './ui/gastos.js';
import { mountResumen } from './ui/resumen.js';
import { mountAjustes } from './ui/ajustes.js';
import { mountInstallHint } from './ui/install.js';

const store = createStore({ storage: db });
await store.load();

const ctx = { store, today: () => dateKey(new Date()) };
mountShell(ctx);
mountApuntar(ctx);
mountGastos(ctx);
mountResumen(ctx);
mountAjustes(ctx);
mountInstallHint(ctx);
ctx.onPage(i => { if (i === 0) refreshGroupOrder(); });

// Fijos: al abrir (store.load), al volver a primer plano y al cambiar el día con la app abierta.
let day = ctx.today(), midnight = 0;
function checkDay() {
  store.runRecurring();
  const d = ctx.today();
  if (d !== day) { day = d; ctx.redraw(); scheduleMidnight(); }
}
function scheduleMidnight() {
  clearTimeout(midnight);
  const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1);
  midnight = setTimeout(checkDay, next - n);
}
scheduleMidnight();
setInterval(() => { if (ctx.today() !== day) checkDay(); }, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkDay(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

document.documentElement.dataset.ready = '1';
