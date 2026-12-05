const prefix = 'vietnam-passport:' + self.registration.scope + ':';
const cacheName = prefix + 'v2';
const assets = ['./index.html', './style.css', './app.js', './booklet.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets.map(
    path => new Request(new URL(path, self.registration.scope), { cache: 'reload' })
  ))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const urls = assets.map(path => new URL(path, self.registration.scope).href);
  if (request.mode !== 'navigate' && !urls.includes(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = request.mode === 'navigate' ? new URL('./index.html', self.registration.scope) : request;
    return (await cache.match(key)) || fetch(request);
  })());
});
