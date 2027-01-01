const FILES = ['./','index.html','style.css','app.js','theory.js'];
self.addEventListener('install', e => e.waitUntil(caches.open('chordlab-v1').then(c => c.addAll(FILES))));
// rede primeiro, cache quando estiver offline
self.addEventListener('fetch', e => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
