// IndexedDB "gastos" v1: almacenes expenses, groups y rules (clave id) y settings (clave key).
const STORES = ['expenses', 'groups', 'rules', 'settings'];
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open('gastos', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of ['expenses', 'groups', 'rules']) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbp = null; reject(req.error); };
  });
  return dbp;
}

const done = tx => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error || new Error('abort'));
});
const all = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

export async function loadAll() {
  const db = await open();
  const tx = db.transaction(STORES, 'readonly');
  const [expenses, groups, rules, settings] = await Promise.all(STORES.map(s => all(tx.objectStore(s).getAll())));
  return { expenses, groups, rules, settings: Object.fromEntries(settings.map(r => [r.key, r.value])) };
}

/** Vacía y reescribe todo en una sola transacción. */
export async function saveAll({ expenses = [], groups = [], rules = [], settings = {} }) {
  const db = await open();
  const tx = db.transaction(STORES, 'readwrite');
  const rows = { expenses, groups, rules, settings: Object.entries(settings).map(([key, value]) => ({ key, value })) };
  const finished = done(tx);
  try {
    for (const s of STORES) { const os = tx.objectStore(s); os.clear(); for (const r of rows[s]) os.put(r); }
  } catch (e) {
    tx.abort(); // si una fila falla, no se queda nada a medias: ni siquiera el vaciado
    finished.catch(() => {});
    throw e;
  }
  return finished;
}

export const requestPersist = async () => !!(await navigator.storage?.persist?.());
export const isPersisted = async () => !!(await navigator.storage?.persisted?.());
