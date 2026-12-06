/* שומר את הספר בטלפון כדי שיעבוד גם בלי אינטרנט.
   כשמעדכנים קבצים — להעלות את מספר הגרסה כדי שכולם יקבלו את החדש. */
// שני ספרים באותה כתובת github.io חולקים את הזיכרון בטלפון — לכן לכל ספר שם משלו
var APP = 'savta-ester';
var VERSION = APP + '-v16';
var FILES = [
  './', 'index.html', 'styles.css', 'app.js', 'data.js', 'manifest.webmanifest',
  'images/cover.jpg', 'images/bagels.jpg', 'images/pashtida.jpg', 'images/family.jpg', 'fonts/playpen-sans-hebrew-hebrew-300-normal.woff2', 'fonts/playpen-sans-hebrew-hebrew-400-normal.woff2', 'fonts/playpen-sans-hebrew-latin-400-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'fonts/rubik-hebrew-300-normal.woff2', 'fonts/rubik-hebrew-400-normal.woff2', 'fonts/rubik-hebrew-500-normal.woff2',
  'fonts/rubik-latin-300-normal.woff2', 'fonts/rubik-latin-400-normal.woff2', 'fonts/rubik-latin-500-normal.woff2'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && (k.indexOf(APP + '-') === 0 || /^v\d+$/.test(k)); }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// קודם מהרשת (כדי לקבל עדכונים), ואם אין אינטרנט — מהשמור בטלפון
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // no-cache: תמיד לבדוק מול האתר אם יש גרסה חדשה, ולא להסתפק בעותק ישן של הדפדפן
  var req = new URL(e.request.url).origin === self.location.origin ? new Request(e.request, { cache: 'no-cache' }) : e.request;
  e.respondWith(fetch(req).then(function (res) {
    var copy = res.clone();
    caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); });
  }));
});
