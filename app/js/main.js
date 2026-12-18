import * as db from './data/db.js';
import { createStore } from './data/store.js';
import { dateKey } from './lib/dates.js';
import { mountShell } from './ui/shell.js';

const store = createStore({ storage: db });
await store.load();

const ctx = { store, today: () => dateKey(new Date()) };
mountShell(ctx);

document.documentElement.dataset.ready = '1';
