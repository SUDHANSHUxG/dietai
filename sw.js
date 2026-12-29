/* Diet AI service worker: the app and the pictures of the food open without internet. */
var CACHE = 'dietai-v15'; /* v15: the page for Indians abroad, Keralam, the seller's own name */
var FOOD = 'dietai-food-1'; /* the pictures stay when the app is updated; raise this number only if the pictures change */
var ASSETS = ['/', '/hi/', '/foods.js?v=13', '/fonts/anek.woff2', '/fonts/anek-rupee.woff2', '/events.js', '/manifest.json', '/hi/manifest.json', '/app-192.png', '/app-512.png'];
var FIRST = ['thali', 'roti', 'rice', 'dal', 'dahi'].map(function (n) { return '/food/' + n + '.webp'; }).concat(['/food/s/thali.webp']);

function fill(name, list) { /* best effort: one missing file does not stop the rest */
  return caches.open(name).then(function (c) { return Promise.all(list.map(function (u) { return c.add(u).catch(function () {}); })); });
}
function keep(name, req, r) {
  if (r && r.ok) { var copy = r.clone(); caches.open(name).then(function (c) { c.put(req, copy); }); }
  return r;
}

self.addEventListener('install', function (e) {
  e.waitUntil(Promise.all([fill(CACHE, ASSETS), fill(FOOD, FIRST)]).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== FOOD; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  // never touch payments or anything on another address
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // pages and scripts: the network first, so updates land; the saved copy when there is no internet.
  // Each page is saved under its own address: a guide must never take the place of the app.
  if (e.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html') || url.pathname.endsWith('.js')) {
    var page = !url.pathname.endsWith('.js');
    e.respondWith(
      fetch(e.request).then(function (r) { return keep(CACHE, e.request, r); }).catch(function () {
        return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || (page ? caches.match('/') : Response.error()); });
      })
    );
    return;
  }
  // pictures, fonts and icons: the saved copy first
  var box = url.pathname.indexOf('/food/') === 0 ? FOOD : CACHE;
  e.respondWith(caches.match(e.request).then(function (m) { return m || fetch(e.request).then(function (r) { return keep(box, e.request, r); }); }));
});
