// NumTri : garde l'appli et le lecteur en mémoire pour l'utiliser sans internet
var CACHE = 'numtri-v2';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (cles) {
      return Promise.all(cles.filter(function (c) { return c !== CACHE; }).map(function (c) { return caches.delete(c); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var memeSite = url.origin === self.location.origin;
  var cdn = /(^|\.)jsdelivr\.net$|(^|\.)projectnaptha\.com$|(^|\.)unpkg\.com$/.test(url.hostname);
  if (!memeSite && !cdn) return;
  if (memeSite) {
    // la page de l'appli : internet d'abord (pour les mises à jour), sinon la copie gardée
    e.respondWith(
      fetch(req).then(function (rep) {
        var copie = rep.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copie); });
        return rep;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      })
    );
  } else {
    // le lecteur de texte : la copie gardée d'abord (rapide et sans internet)
    e.respondWith(
      caches.open(CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (rep) {
            if (rep && (rep.ok || rep.type === 'opaque')) cache.put(req, rep.clone());
            return rep;
          });
        });
      })
    );
  }
});
