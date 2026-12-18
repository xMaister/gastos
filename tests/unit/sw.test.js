import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { relative, join } from 'node:path';

const APP = fileURLToPath(new URL('../../app/', import.meta.url));
async function walk(dir) {
  const out = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) out.push(...await walk(p)); else out.push(relative(APP, p).split('\\').join('/'));
  }
  return out;
}

test('el service worker precarga exactamente los archivos de app/ (salvo él mismo), con caché versionada', async () => {
  const sw = await readFile(join(APP, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = 'gastos-[\w]+'/);
  const list = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  const files = (await walk(APP)).filter(f => f !== 'sw.js').sort();
  assert.deepEqual(list.filter(f => f !== './').sort(), files);
  assert.ok(list.includes('./'));
});

import { cp, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { stampServiceWorker } from '../../tools/stamp-sw.mjs';

test('la versión de la caché cambia cuando cambia cualquier archivo de la app, y solo entonces', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gastos-sw-'));
  try {
    await cp(APP, dir, { recursive: true });
    const version = async () => (await readFile(join(dir, 'sw.js'), 'utf8')).match(/const CACHE = '([^']+)'/)[1];
    const a = await stampServiceWorker(dir); assert.equal(await version(), a);
    assert.equal(await stampServiceWorker(dir), a);
    await writeFile(join(dir, 'js/ui/apuntar.js'), '// cambio\n', { flag: 'a' });
    const b = await stampServiceWorker(dir);
    assert.notEqual(a, b); assert.match(b, /^gastos-[0-9a-f]{12}$/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test('el despliegue sella la caché antes de subir la app', async () => {
  const yml = await readFile(fileURLToPath(new URL('../../.github/workflows/pages.yml', import.meta.url)), 'utf8');
  const stamp = yml.indexOf('node tools/stamp-sw.mjs'), upload = yml.indexOf('upload-pages-artifact');
  assert.ok(stamp > 0 && stamp < upload);
});
test('la precarga pide los archivos a la red, no a la caché HTTP', async () => {
  assert.match(await readFile(join(APP, 'sw.js'), 'utf8'), /cache: 'reload'/);
});
