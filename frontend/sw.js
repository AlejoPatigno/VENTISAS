const CACHE_NAME = 'venti-sas-v2';
const ASSETS = [
  './',
  './index.html',
  './icon.svg',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  const pathname = new URL(event.request.url).pathname;
  if (pathname === '/api' || pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match('./index.html', { cacheName: CACHE_NAME }))
  );
});
