import * as db from './data/db.js';
import { createStore } from './data/store.js';
import { dateKey } from './lib/dates.js';
import { mountShell } from './ui/shell.js';
import { mountApuntar, refreshGroupOrder } from './ui/apuntar.js';
import { mountGastos } from './ui/gastos.js';
import { mountResumen } from './ui/resumen.js';
import { mountAjustes } from './ui/ajustes.js';
import { mountInstallHint } from './ui/install.js';

const SAVE_ERROR = 'No se ha podido guardar. Libera espacio en el móvil y vuelve a intentarlo.';
const LOAD_ERROR = 'No se han podido abrir tus datos. Cierra la app y vuelve a abrirla.';
const alertBar = document.getElementById('alert');
const showAlert = text => { alertBar.textContent = text; alertBar.hidden = false; };

// Otras ventanas de la app (una pestaña de Chrome y la app instalada) se avisan al guardar,
// para que ninguna escriba encima con datos viejos.
const channel = 'BroadcastChannel' in self ? new BroadcastChannel('gastos') : null;
const storage = {
  loadAll: db.loadAll,
  saveAll: state => db.saveAll(state).then(
    () => { alertBar.hidden = true; channel?.postMessage('saved'); },
    error => { showAlert(SAVE_ERROR); throw error; }),
};

async function start() {
  const store = createStore({ storage });
  try {
    await store.load();
  } catch {
    // Sin datos no se monta nada: apuntar encima borraría lo guardado al escribir.
    showAlert(LOAD_ERROR);
    return;
  }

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

  const reload = () => store.reload().catch(() => {});
  channel?.addEventListener('message', reload);
  // Al volver a primer plano se leen los datos de nuevo antes de apuntar fijos.
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    await reload();
    checkDay();
  });
}

await start();
// Versiones nuevas: al volver a la app se busca si hay una, y cuando llega la app se recarga sola,
// salvo si estás a medias apuntando o editando: entonces espera a que salgas de ella.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, hadController = !!sw.controller;
  sw.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return; // primera instalación: nada que recargar
    const $ = id => document.getElementById(id);
    const idle = !$('desc')?.value && !$('price')?.value && $('sheet')?.hidden !== false;
    if (idle) location.reload();
    else document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') location.reload(); });
  });
}
document.documentElement.dataset.ready = '1';
