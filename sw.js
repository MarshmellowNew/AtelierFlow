// Офлайн-кэш. При изменении файлов увеличьте номер версии.
const CACHE = 'atelier-flow-b94bf53eda';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/build.js', 'js/calc.js', 'js/chart.js', 'js/chartlogic.js', 'js/crochet.js', 'js/crochetview.js', 'js/custom.js', 'js/customart.js', 'js/cut.js', 'js/cutlogic.js', 'js/draft.js', 'js/draw.js', 'js/file.js', 'js/font.js', 'js/guide.js', 'js/help.js', 'js/icons.js', 'js/knit.js', 'js/knitart.js', 'js/knitmodels.js', 'js/knitview.js', 'js/main.js', 'js/media.js', 'js/modelpdf.js', 'js/models.js', 'js/modelview.js', 'js/nest.js', 'js/patterns.js', 'js/pdf.js', 'js/pieces.js', 'js/scan.js', 'js/scanview.js', 'js/screen.js', 'js/shaping.js', 'js/sheet.js', 'js/stash.js', 'js/stashlogic.js', 'js/store.js', 'js/technique.js', 'js/tile.js', 'js/trace.js', 'js/traceview.js', 'js/util.js', 'js/yarn.js', 'js/yarnpanel.js', 'js/yarnpick.js', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/pdf-lib.min.js', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('atelier-flow-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
// Сначала сеть (свежая версия), при отсутствии связи — копия из кэша.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit ?? Response.error())));
});
