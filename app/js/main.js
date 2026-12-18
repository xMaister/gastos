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

document.documentElement.dataset.ready = '1';
