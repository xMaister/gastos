// Guarda la app para usarla sin conexión: primero la caché, después la red.
// El despliegue sella CACHE con un resumen de los archivos (tools/stamp-sw.mjs); las cachés viejas se borran al activarse.
const CACHE = 'gastos-v1';
const FILES = [
  './',
  'css/app.css',
  'fonts/Geist-Variable.woff2',
  'fonts/OFL.txt',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'js/data/db.js',
  'js/data/store.js',
  'js/lib/backup.js',
  'js/lib/csv.js',
  'js/lib/dates.js',
  'js/lib/groups.js',
  'js/lib/money.js',
  'js/lib/periods.js',
  'js/lib/recurring.js',
  'js/lib/suggest.js',
  'js/lib/text.js',
  'js/main.js',
  'js/ui/ajustes.js',
  'js/ui/apuntar.js',
  'js/ui/chart.js',
  'js/ui/datemenu.js',
  'js/ui/dom.js',
  'js/ui/editsheet.js',
  'js/ui/gastos.js',
  'js/ui/grouppicker.js',
  'js/ui/icons.js',
  'js/ui/install.js',
  'js/ui/resumen.js',
  'js/ui/sheet.js',
  'js/ui/shell.js',
  'js/ui/toast.js',
  'manifest.webmanifest',
];

self.addEventListener('install', e => {
  // cache: 'reload' pide cada archivo a la red, no a la caché HTTP del navegador.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('gastos-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('./') : undefined))
    .then(hit => hit || fetch(req)));
});
