// Sella la versión de la caché del service worker con un resumen de los archivos de la app.
// Así, cada despliegue con cambios instala un service worker nuevo y el móvil recibe la versión nueva.
// Uso (lo hace el despliegue): node tools/stamp-sw.mjs [carpeta de la app]
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

async function files(dir, root = dir) {
  const out = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) out.push(...await files(p, root)); else out.push(relative(root, p).split('\\').join('/'));
  }
  return out.sort();
}

export async function stampServiceWorker(appDir) {
  const swPath = join(appDir, 'sw.js'), sw = await readFile(swPath, 'utf8');
  const hash = createHash('sha256');
  for (const f of await files(appDir)) {
    if (f === 'sw.js') continue;
    hash.update(f + '\0'); hash.update(await readFile(join(appDir, f))); hash.update('\0');
  }
  // El propio sw.js cuenta, sin su línea de versión.
  hash.update(sw.replace(/const CACHE = '[^']*';/, ''));
  const version = 'gastos-' + hash.digest('hex').slice(0, 12);
  const next = sw.replace(/const CACHE = '[^']*';/, `const CACHE = '${version}';`);
  if (next !== sw) await writeFile(swPath, next);
  return version;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = process.argv[2] || fileURLToPath(new URL('../app/', import.meta.url));
  console.log(await stampServiceWorker(dir));
}
