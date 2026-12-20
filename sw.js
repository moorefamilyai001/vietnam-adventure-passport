const prefix = 'vietnam-passport:' + self.registration.scope + ':';
const cacheName = prefix + 'v14';
const assets = ['./index.html', './style.css', './app.js', './booklet.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './photo-credits.js',
  './explore-photos/an-bang.webp', './explore-photos/ao-dai.webp', './explore-photos/bich-dong.webp',
  './explore-photos/bridge.webp', './explore-photos/buffalo.webp', './explore-photos/cat-ba.webp',
  './explore-photos/cathedral.webp', './explore-photos/citadel.webp', './explore-photos/dong-xuan.webp',
  './explore-photos/fish-sauce.webp', './explore-photos/hoa-lo.webp', './explore-photos/hoan-kiem.webp',
  './explore-photos/hoi-an.webp', './explore-photos/kayak.webp', './explore-photos/lan-ha.webp',
  './explore-photos/lanterns.webp', './explore-photos/ma-pi-leng.webp', './explore-photos/mausoleum.webp',
  './explore-photos/my-son.webp', './explore-photos/ngoc-son.webp', './explore-photos/nho-que.webp',
  './explore-photos/night-market.webp', './explore-photos/ninh-binh.webp', './explore-photos/old-quarter.webp',
  './explore-photos/pearl.webp', './explore-photos/pepper.webp', './explore-photos/phu-quoc.webp',
  './explore-photos/puppets.webp', './explore-photos/reef.webp', './explore-photos/seafood.webp',
  './explore-photos/tam-coc.webp', './explore-photos/temple-literature.webp', './explore-photos/tet.webp',
  './explore-photos/tra-que.webp', './explore-photos/trang-an.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets.map(
    path => new Request(new URL(path, self.registration.scope), { cache: 'reload' })
  ))).then(() => self.skipWaiting()));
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
