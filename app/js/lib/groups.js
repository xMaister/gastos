import { norm, capitalize } from './text.js';
import { addDays } from './dates.js';

// Colores de los grupos, por orden de creación
export const PALETTE = ['#16a34a', '#dc2626', '#2563eb', '#ea580c', '#7c3aed', '#db2777', '#0d9488', '#64748b', '#4f46e5', '#ca8a04'];
export const DEFAULT_GROUP_NAMES = ['Súper', 'Comer fuera', 'Transporte', 'Casa', 'Ocio', 'Compras', 'Salud', 'Otros'];

export const defaultGroups = (nowISO, idGen) =>
  DEFAULT_GROUP_NAMES.map((name, i) => ({ id: idGen(), name, colorIndex: i, hidden: false, createdAt: nowISO }));

/** Grupos visibles, del más usado en los últimos 90 días al menos; si empatan, el más antiguo primero. */
export function orderByUse(groups, expenses, todayKey) {
  const from = addDays(todayKey, -89), count = new Map();
  for (const e of expenses) if (e.date >= from && e.date <= todayKey) count.set(e.groupId, (count.get(e.groupId) || 0) + 1);
  return groups.filter(g => !g.hidden)
    .map((g, i) => ({ g, i }))
    .sort((a, b) => (count.get(b.g.id) || 0) - (count.get(a.g.id) || 0) || String(a.g.createdAt).localeCompare(String(b.g.createdAt)) || a.i - b.i)
    .map(x => x.g);
}

export const findGroupByName = (groups, name) => { const k = norm(name); return groups.find(g => norm(g.name) === k); };

export const newGroup = (name, groups, nowISO, idGen) =>
  ({ id: idGen(), name: capitalize(name), colorIndex: groups.length % PALETTE.length, hidden: false, createdAt: nowISO });
