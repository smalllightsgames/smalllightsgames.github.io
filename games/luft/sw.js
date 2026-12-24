/* Written by tools/build_release.mjs. Keeps Luft on the device so it opens without a connection. */
const APP = 'luft-app-fcbe955180a4', BANK = 'luft-bank-7f6bb1e88440';
const CORE = ["./","index.html","manifest.webmanifest","css/app.css","js/app.js","js/art.js","js/ask.js","js/bank.js","js/board.js","js/botlist.js","js/chars.js","js/charts.js","js/chess.js","js/content/endgames.js","js/content/lessons.js","js/content/openings.js","js/content/themes.js","js/core/bots.js","js/core/coach.js","js/core/evalmath.js","js/core/rating.js","js/core/srs.js","js/core/tactics.js","js/engine.js","js/icons.js","js/look.js","js/mini.js","js/pgn.js","js/plan.js","js/sound.js","js/stage.js","js/store.js","js/ui.js","js/views/drill.js","js/views/game.js","js/views/learn.js","js/views/lesson.js","js/views/opening.js","js/views/play.js","js/views/progress.js","js/views/puzzles.js","js/views/review.js","js/views/settings.js","js/views/solve.js","js/views/today.js","js/views/welcome.js","fonts/figtree.woff2","fonts/gabarito.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/maskable-512.png","engine/COPYING-GPLv3.txt","engine/stockfish-19-lite-single.js","engine/stockfish-19-lite-single.wasm","pieces/cburnett.json","data/openings.json"];
const REST = ["pieces/celtic.json","pieces/chessnut.json","pieces/fantasy.json","pieces/merida.json","pieces/papercut.json","pieces/rhosgfx.json","pieces/spatial.json","pieces/totoy.json","data/puzzles/index.json","data/puzzles/p0400.json","data/puzzles/p0500.json","data/puzzles/p0600.json","data/puzzles/p0700.json","data/puzzles/p0800.json","data/puzzles/p0900.json","data/puzzles/p1000.json","data/puzzles/p1100.json","data/puzzles/p1200.json","data/puzzles/p1300.json","data/puzzles/p1400.json","data/puzzles/p1500.json","data/puzzles/p1600.json","data/puzzles/p1700.json","data/puzzles/p1800.json","data/puzzles/p1900.json","data/puzzles/p2000.json","data/puzzles/p2100.json","data/puzzles/p2200.json","data/puzzles/p2300.json","data/puzzles/p2400.json","data/puzzles/p2500.json","data/puzzles/p2600.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(CORE.map(f => new Request(f, { cache: 'no-cache' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('luft-') && n !== APP && n !== BANK) await caches.delete(n);
  await self.clients.claim();
  const c = await caches.open(BANK), todo = [...REST], one = async () => { for (let f; (f = todo.shift());) if (!await c.match(f)) await c.add(f).catch(() => {}); };
  await Promise.all([one(), one(), one(), one()]);
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(APP)).match(e.request, { ignoreSearch: true }) || await (await caches.open(BANK)).match(e.request, { ignoreSearch: true }); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && REST.some(f => u.pathname.endsWith(f))) (await caches.open(BANK)).put(e.request, r.clone()); return r;
  })());
});
