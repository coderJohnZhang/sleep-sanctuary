const CACHE = 'sleep-sanctuary-single-v4';
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && /^sleep-sanctuary-(?:single-)?v\d+$/.test(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.href.startsWith(self.registration.scope)) return;

  if (req.mode === 'navigate') {
    const index = new URL('./index.html', self.registration.scope);
    const root = new URL('./', self.registration.scope);
    if (url.pathname !== root.pathname && url.pathname !== index.pathname) return;
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            await caches.open(CACHE).then((cache) => cache.put(index.href, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(index.href, { cacheName: CACHE }))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { cacheName: CACHE }).then((hit) => hit || fetch(req))
  );
});
