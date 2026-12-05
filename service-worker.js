const CACHE = 'mrseg-shell-v1';
const SHELL = [
  '/', '/index.html', '/offline.html', '/citySortGame.html',
  '/games/gurugram-civic-drive/index.html',
  '/games/gurugram-civic-drive/style.css',
  '/games/gurugram-civic-drive/game.js',
  '/games/gurugram-civic-drive/city.js',
  '/games/gurugram-civic-drive/assets/three.min.js',
  '/games/gurugram-civic-drive/assets/GLTFLoader.min.js',
  '/games/gurugram-civic-drive/assets/kenney-models-data.js',
  '/games/gurugram-civic-drive/assets/gurugram-map-data.js',
  '/games/gurugram-civic-drive/assets/cyber-city-map.json',
  '/app-icons/mrseg-icon-192.png', '/app-icons/mrseg-icon-512.png'
];
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    try {
      const response = await fetch(req);
      if (response.ok) {
        try { await cache.put(req, response.clone()); } catch (e) { console.warn('Offline cache full; online load continues.', e); }
      }
      return response;
    } catch {
      return cached || (req.mode === 'navigate' ? await cache.match('/offline.html') : Response.error());
    }
  })());
});
