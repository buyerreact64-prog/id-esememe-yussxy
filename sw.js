const CACHE_NAME = 'yussxy-admin-v4';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './app-bug.js',
  './manifest.json',
  './logo.jpg',
  './apklogo.jpg'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(request).then(cached => cached || fetch(request))
    );
  }
});