/* Önce internet, olmazsa kayıtlı kopya: güncellemeler hemen gelir, salonda çekmese de açılır. */
const CACHE = 'optraining-25';
const FILES = ['./', 'style.css', 'en.js', 'dil.js', 'data.js', 'engine.js', 'figure.js', 'log.js', 'kayit.js', 'app.js', 'logo.svg', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('optraining-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  // no-cache: tarayıcının 10 dakikalık kopyası yerine sunucudaki son hâli sorar
  e.respondWith(fetch(u.origin === location.origin ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
