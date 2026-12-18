// Genera los iconos de la app (Niebla, propuesta A «Etiqueta»): la etiqueta blanca de Apuntar sobre #f1f2f4,
// con la línea gris de «Qué es», el filete, el € en Geist fina y el punto verde de un grupo.
// Uso: node tools/make-icons.mjs   (usa el Chromium de Playwright ya instalado y la letra de app/fonts)
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = fileURLToPath(new URL('../app/icons/', import.meta.url));
const font = (await readFile(new URL('../app/fonts/Geist-Variable.woff2', import.meta.url))).toString('base64');

// Lienzo de 512. Android enseña el 80 % central de un icono enmascarable; ahí cabe la etiqueta entera.
// En los iconos normales («any») el dibujo se amplía un 20 % para que llene igual.
const svg = scale => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#f1f2f4"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <rect x="116" y="150" width="280" height="212" rx="44" fill="#fff"/>
    <rect x="150" y="196" width="96" height="16" rx="8" fill="#c9ccd1"/>
    <rect x="150" y="238" width="212" height="4" rx="2" fill="#e6e8eb"/>
    <text x="362" y="330" text-anchor="end" font-family="Geist" font-weight="300" font-size="88" fill="#0a0a0a" letter-spacing="-2">€</text>
    <circle cx="164" cy="302" r="13" fill="#1f9d55"/>
  </g>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size, scale] of [['icon-192.png', 192, 1.2], ['icon-512.png', 512, 1.2], ['icon-maskable-512.png', 512, 1]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:300 500}
    html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(scale)}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out + name });
}
await browser.close();
