// Wird beim Bauen mit Dateiliste und Kennung gefüllt (vite.config.ts)
const CACHE = 'vb-iphone-8d08edfe2719';
const FILES = ["./","./assets/db.worker-Aq94mSf_.js","./assets/index-BzfitEqC.js","./assets/index-DCp84MQG.css","./assets/lizenzen-CnXSksWq.js","./assets/sqlite3-1OfyVWLO.wasm","./assets/sqlite3-opfs-async-proxy-DZfWh9lZ.js","./icon-180.png","./icon-512.png","./index.html","./manifest.webmanifest"];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

// Nur eigene alte Stände löschen: unter github.io teilen sich alle Seiten den Speicher
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('vb-iphone-') && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('message', event => { if (event.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    event.respondWith(caches.open(CACHE).then(async cache =>
        await cache.match(event.request, { ignoreSearch: true }) ?? fetch(event.request)));
});
