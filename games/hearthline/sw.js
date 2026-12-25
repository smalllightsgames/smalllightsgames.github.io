/* Keeps Hearthline on the device so that it opens without a connection.
   The name must change whenever a file does, or players who come back keep the old one.
   A new version waits until the game has been closed, so the files in use always belong together. */
const CACHE = 'hearthline-65afcca84798';
const FILES = ["./", "LICENCES.txt", "css/style.css", "fonts/cabin.woff2", "fonts/hammersmith-one.woff2", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "index.html", "js/audio.js", "js/backdrop.js", "js/data.js", "js/dom.js", "js/folk.js", "js/gfx.js", "js/icons.js", "js/main.js", "js/map.js", "js/models.js", "js/pack.js", "js/rooms.js", "js/sim.js", "js/sites.js", "js/sitescene.js", "js/thumbs.js", "js/town.js", "js/trailscene.js", "js/trip.js", "js/tripui.js", "js/ui.js", "js/world.js", "lib/three-LICENSE.txt", "lib/three.module.min.js", "manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('hearthline-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
