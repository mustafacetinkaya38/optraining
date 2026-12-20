/* Önce internet, olmazsa kayıtlı kopya: güncellemeler hemen gelir, salonda çekmese de açılır. */
const CACHE = 'optraining-52';
const FILES = ['./', 'style.css', 'en.js', 'dil.js', 'data.js', 'engine.js', 'hesap.js', 'figure.js', 'log.js', 'kayit.js', 'app.js', 'logo.svg', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
/* Vücut resimleri FILES'ta yok, yalnızca bakılan çizim iner. Sürüm değişince inmiş olanlar yeni kopyaya taşınır */
async function tidy() {
  const now = await caches.open(CACHE);
  for (const k of await caches.keys()) if (k.startsWith('optraining-') && k !== CACHE) {
    const old = await caches.open(k);
    for (const q of await old.keys()) if (q.url.includes('/vucut/') && !await now.match(q)) await now.put(q, await old.match(q));
    await caches.delete(k);
  }
}
self.addEventListener('activate', e => e.waitUntil(tidy().catch(() => {}).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  if (u.pathname.includes('/vucut/')) return e.respondWith(caches.match(e.request).then(async hit => { // resimler değişmez, inmişse internete sorulmaz. Yeni çizim yeni adla konur
    if (hit) return hit;
    const r = await fetch(e.request); if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r;
  }));
  // no-cache: tarayıcının 10 dakikalık kopyası yerine sunucudaki son hâli sorar
  e.respondWith(fetch(u.origin === location.origin ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
