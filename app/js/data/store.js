import { dateKey } from '../lib/dates.js';
import { defaultGroups, findGroupByName, newGroup } from '../lib/groups.js';
import { createFixed, materialize } from '../lib/recurring.js';

/**
 * Estado de la app en memoria. Cada cambio es síncrono: se guarda en `storage` sin esperar
 * (las escrituras se lanzan en orden) y se avisa a los suscriptores con `{}`; si un guardado
 * falla, se les avisa con `{error}`. Deshacer es de un solo paso y cubre gastos y fijos.
 */
export function createStore({ storage, now = () => new Date(), idGen = () => crypto.randomUUID() }) {
  const state = { expenses: [], groups: [], rules: [], settings: {} };
  const subs = new Set();
  let last = null; // { kind, token, expenses, rules }
  let tokens = 0;

  const iso = () => { const d = now(); return dateKey(d) + 'T' + d.toTimeString().slice(0, 8); };
  const today = () => dateKey(now());
  const emit = ev => { for (const fn of [...subs]) fn(ev); };
  const persist = () => {
    const snap = { expenses: state.expenses, groups: state.groups, rules: state.rules, settings: state.settings };
    // Se lanza ya, sin esperar: IndexedDB ejecuta las transacciones en el orden en que se abren.
    let p;
    try { p = Promise.resolve(storage.saveAll(snap)); } catch (error) { p = Promise.reject(error); }
    p.catch(error => emit({ error }));
  };
  const commit = () => { persist(); emit({}); };
  const remember = kind => { last = { kind, token: ++tokens, expenses: state.expenses, rules: state.rules }; };

  function runRecurring() {
    const { created, rules } = materialize(state.rules, today(), idGen, iso());
    if (!created.length) return 0;
    state.rules = rules;
    state.expenses = [...state.expenses, ...created];
    last = null;
    commit();
    return created.length;
  }

  const store = {
    state,
    /** Vuelve a leer lo guardado (otra ventana de la app pudo cambiarlo). No escribe nada. */
    async reload() {
      const d = await storage.loadAll();
      Object.assign(state, { expenses: d.expenses || [], groups: d.groups || [], rules: d.rules || [], settings: d.settings || {} });
      last = null;
      emit({});
    },
    async load() {
      const d = await storage.loadAll();
      Object.assign(state, { expenses: d.expenses || [], groups: d.groups || [], rules: d.rules || [], settings: d.settings || {} });
      if (!state.groups.length) state.groups = defaultGroups(iso(), idGen);
      if (!runRecurring()) commit();
    },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },

    addExpense({ desc, amountCents, groupId, date }) {
      remember('add');
      const t = iso();
      const e = { id: idGen(), desc, amountCents, groupId, date, recurringId: null, createdAt: t, updatedAt: t };
      state.expenses = [...state.expenses, e];
      commit();
      return e;
    },
    addFixed({ desc, amountCents, groupId, day }) {
      remember('fixed');
      const r = createFixed({ desc, amountCents, groupId, day }, today(), idGen, iso());
      state.rules = [...state.rules, r.rule];
      if (r.expense) state.expenses = [...state.expenses, r.expense];
      commit();
      return r;
    },
    updateExpense(id, { desc, amountCents, groupId, date }) {
      const old = state.expenses.find(e => e.id === id);
      if (!old) return;
      remember('edit');
      state.expenses = state.expenses.map(e => e === old ? { ...e, desc, amountCents, groupId, date, updatedAt: iso() } : e);
      // En un fijo, descripción, importe y grupo valen también para los meses siguientes; el día no.
      if (old.recurringId) state.rules = state.rules.map(r => r.id === old.recurringId ? { ...r, desc, amountCents, groupId } : r);
      commit();
    },
    deleteExpense(id) {
      if (!state.expenses.some(e => e.id === id)) return;
      remember('delete');
      state.expenses = state.expenses.filter(e => e.id !== id);
      commit();
    },
    stopRule(id) {
      if (!state.rules.some(r => r.id === id)) return;
      remember('stop');
      state.rules = state.rules.map(r => r.id === id ? { ...r, active: false } : r);
      commit();
    },
    updateRule(id, { desc, amountCents, groupId, day }) {
      if (!state.rules.some(r => r.id === id)) return;
      remember('rule');
      state.rules = state.rules.map(r => r.id === id ? { ...r, desc, amountCents, groupId, day } : r);
      commit();
    },
    addGroup(name) {
      const found = findGroupByName(state.groups, name);
      if (found) {
        if (found.hidden) store.updateGroup(found.id, { hidden: false });
        return state.groups.find(g => g.id === found.id);
      }
      const g = newGroup(name, state.groups, iso(), idGen);
      state.groups = [...state.groups, g];
      commit();
      return g;
    },
    updateGroup(id, patch) {
      state.groups = state.groups.map(g => g.id === id ? { ...g, ...patch } : g);
      commit();
    },
    replaceAll({ groups, expenses, rules }) {
      Object.assign(state, { groups, expenses, rules });
      last = null;
      commit();
    },
    setSetting(key, value) {
      state.settings = { ...state.settings, [key]: value };
      commit();
    },
    runRecurring,
    /** Señal de la última acción que se puede deshacer; el aviso la guarda para deshacer solo esa. */
    undoToken: () => last?.token ?? null,
    undo(token) {
      if (!last || (token !== undefined && token !== last.token)) return null;
      const { kind, expenses, rules } = last;
      last = null;
      Object.assign(state, { expenses, rules });
      commit();
      return { kind };
    },
  };
  return store;
}
