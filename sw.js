/* Yeni sürümde yalnızca V değerini artırın: eski önbellek silinir, yeni dosyalar yüklenir. */
const V = 'deneme-takip-v1';
const FILES = ['./', './index.html', './style.css', './app.js', './db.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).catch(() =>
    r.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
