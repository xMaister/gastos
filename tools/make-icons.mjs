// Genera los iconos de la app (Niebla): una etiqueta blanca redondeada sobre #f1f2f4 con un tick fino verde #1f9d55.
// Uso: node tools/make-icons.mjs   (usa el Chromium de Playwright ya instalado)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = fileURLToPath(new URL('../app/icons/', import.meta.url));

// Lienzo de 512. `safe` es la fracción que ocupa el dibujo: 1 en los normales, 0,8 en el enmascarable (margen seguro del 20 %).
const svg = safe => {
  const s = 512 * safe, o = (512 - s) / 2, k = s / 512;
  const tag = { x: o + 96 * k, y: o + 136 * k, w: 320 * k, h: 240 * k, r: 56 * k };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${10 * k}" stdDeviation="${16 * k}" flood-color="#000" flood-opacity=".10"/></filter></defs>
  <rect width="512" height="512" fill="#f1f2f4"/>
  <rect x="${tag.x}" y="${tag.y}" width="${tag.w}" height="${tag.h}" rx="${tag.r}" fill="#fff" filter="url(#sh)"/>
  <path d="M${o + 196 * k} ${o + 262 * k}l${44 * k} ${44 * k} ${84 * k}-${96 * k}" fill="none" stroke="#1f9d55" stroke-width="${20 * k}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
};

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size, safe] of [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable-512.png', 512, .8]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(safe)}`);
  await page.screenshot({ path: out + name, omitBackground: false });
}
await browser.close();
