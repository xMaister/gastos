// Importes en céntimos enteros. Formato de España: 23,40 €
export const MAX_CENTS = 9999999; // 99.999,99 €

const nf = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

/** Devuelve céntimos, o 0 si el texto no es un importe válido. */
export function parseAmount(text) {
  let s = String(text ?? '').replace(/[\s€]/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return 0;
  let intPart, dec = '';
  const hasDot = s.includes('.'), hasComma = s.includes(',');
  if (hasDot && hasComma) {
    // los puntos son de miles y la coma es decimal
    if (s.indexOf(',') < s.lastIndexOf('.')) return 0;
    const [i, d, ...rest] = s.split(',');
    if (rest.length) return 0;
    if (!/^\d{1,3}(\.\d{3})*$/.test(i)) return 0;
    intPart = i.replace(/\./g, ''); dec = d;
  } else if (hasComma) {
    const [i, d, ...rest] = s.split(',');
    if (rest.length) return 0;
    intPart = i; dec = d;
  } else if (hasDot) {
    const parts = s.split('.');
    if (parts.length === 2 && parts[1].length !== 3) { intPart = parts[0]; dec = parts[1]; }
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) intPart = s.replace(/\./g, '');
    else return 0;
  } else intPart = s;
  if (!/^\d+$/.test(intPart) || !/^\d{0,2}$/.test(dec)) return 0;
  const cents = Number(intPart) * 100 + Number(dec.padEnd(2, '0') || 0);
  return cents > 0 && cents <= MAX_CENTS ? cents : 0;
}

export const formatEUR = cents => nf.format(cents / 100) + ' €';
export const formatEURShort = cents => nf0.format(Math.round(cents / 100)) + ' €';

/** Para etiquetas apretadas: "427", "1,2k". */
export function formatCompact(cents) {
  const e = Math.round(cents / 100);
  return e >= 1000 ? (e / 1000).toFixed(1).replace('.', ',') + 'k' : String(e);
}

/** Importe para un campo de texto, sin puntos de miles: "1234,56". */
export const amountToInput = cents => nf.format(cents / 100).replace(/\./g, '');
