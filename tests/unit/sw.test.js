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
  assert.match(sw, /const CACHE = 'gastos-v\d+'/);
  const list = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  const files = (await walk(APP)).filter(f => f !== 'sw.js').sort();
  assert.deepEqual(list.filter(f => f !== './').sort(), files);
  assert.ok(list.includes('./'));
});
