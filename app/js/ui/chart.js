import { esc } from './dom.js';
import { formatEUR, formatEURShort, formatCompact } from '../lib/money.js';
import { monthName, monthShort } from '../lib/dates.js';
import { closedAverage } from '../lib/periods.js';

// Columna de base recta y extremo de arriba redondo.
const pill = (x0, base, bw, h) => {
  const r = bw / 2, y0 = base - h;
  return `M${x0.toFixed(1)} ${base}V${(y0 + r).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(x0 + bw).toFixed(1)} ${(y0 + r).toFixed(1)}V${base}Z`;
};

/**
 * Gráfico de columnas del gasto de cada mes (serie del más antiguo al actual).
 * Ejes izquierdo y de base, total encima de cada columna, media de los meses cerrados y su leyenda arriba a la derecha.
 */
export function chartSVG(series, { selected = series.length - 1, width = 328, currentYear = new Date().getFullYear() } = {}) {
  const W = Math.max(200, Math.round(width)), H = 190, n = series.length, many = n > 6, last = n - 1;
  const avg = closedAverage(series);
  const vmax = Math.max(...series.map(x => x.cents), avg, 1);
  const steps = [5000, 10000, 20000, 25000, 50000, 100000, 200000, 500000, 1000000];
  const st = steps.find(s => vmax / s <= 4) || 1000000, maxT = Math.ceil(vmax / st) * st;
  const top = 34, base = H - 24, x0 = 1, x1 = W - 2, slot = (x1 - x0) / n;
  const cx = i => x0 + slot * (i + .5), y = v => base - (v / maxT) * (base - top);
  const bw = Math.min(10, slot * .4);
  let m = '';
  if (avg) {
    const label = 'media ' + formatEURShort(avg), tw = label.length * 5.9;
    m += `<line class="avg2" x1="${x0}" x2="${x1}" y1="${y(avg).toFixed(1)}" y2="${y(avg).toFixed(1)}"/>`
      + `<g class="akey"><line x1="${(x1 - tw - 20).toFixed(1)}" x2="${(x1 - tw - 7).toFixed(1)}" y1="11" y2="11"/><text x="${x1}" y="15" text-anchor="end">${esc(label)}</text></g>`;
  }
  series.forEach((x, i) => {
    const c = cx(i), cls = `${i === last ? ' cur' : ''}${i === selected ? ' sel' : ''}`, h = Math.max(base - y(x.cents), bw / 2);
    m += `<path class="bar2${cls}" d="${pill(c - bw / 2, base, bw, h)}"/>`;
    m += `<text class="cv2${cls}" x="${c.toFixed(1)}" y="${(base - h - 7).toFixed(1)}" text-anchor="middle" style="font-size:${many ? 10 : 12}px">${esc(many ? formatCompact(x.cents) : formatEURShort(x.cents))}</text>`;
    m += `<text class="cx${i === selected ? ' on' : ''}" x="${c.toFixed(1)}" y="${H - 6}" text-anchor="middle"${many ? ' style="font-size:10px"' : ''}>${esc(monthShort(x.ym))}</text>`;
    m += `<rect class="hit" data-ci="${i}" x="${(c - slot / 2).toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${H}" tabindex="0" role="button" aria-label="${esc(monthName(x.ym, currentYear) + ', ' + formatEUR(x.cents))}"></rect>`;
  });
  m += `<line class="bl" x1="${x0}" x2="${x1}" y1="${base}" y2="${base}"/><line class="ya" x1="${x0}" x2="${x0}" y1="${top - 6}" y2="${base}"/>`;
  const aria = 'Gasto por mes: ' + series.map(x => monthName(x.ym, currentYear) + ' ' + formatEUR(x.cents)).join(', ');
  return `<svg class="cs" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">${m}</svg>`;
}
