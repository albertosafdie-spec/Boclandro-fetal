// Bocalandro Fetal · Service Worker offline para GitHub Pages (100% local)
const CACHE_PREFIX = 'bocalandro-fetal-';
const CACHE_NAME = CACHE_PREFIX + 'v32';
const PRECACHE_URLS = ['./', './index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => {
        if (!self.registration || !self.registration.active) return self.skipWaiting();
      })
      .catch((err) => caches.delete(CACHE_NAME).catch(() => {}).then(() => { throw err; }))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Estrategia Network-First: toma actualizaciones al instante con señal y cae al caché sin señal
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.open(CACHE_NAME).then((cache) =>
          cache.match(req).then((hit) => hit || (req.mode === 'navigate' ? cache.match('./index.html') : undefined))
        )
      )
  );
});
