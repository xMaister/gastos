/** Texto para comparar: sin tildes, en minúsculas y con espacios normalizados. */
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
export const cleanText = s => String(s ?? '').trim().replace(/\s+/g, ' ');
export const capitalize = s => { const t = cleanText(s); return t ? t[0].toUpperCase() + t.slice(1) : t; };
