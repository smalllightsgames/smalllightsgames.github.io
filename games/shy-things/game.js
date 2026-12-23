/* Shy Things: screens, touch, saving and story. Rules are in engine.js, pictures in art.js. */
(function () {
'use strict';
const S = window.Shy, A = window.Art, Snd = window.Sound, DATA = window.DATA, ROOMS = A.ROOMS;
/* ---------- Feel: change these to change how the game plays ---------- */
const FEEL = {beat: .6, slowBeat: .85, guideBeat: .8, grace: .28, kindGrace: .7, limit: 44, over: 18, kindOver: 26};

const $ = id => document.getElementById(id), esc = t => String(t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NOTE = {
  c: ['Teacup', 'Walks towards the nearest flame.', 'Small step, small step, pause, big step.'],
  p: ['Pepper pot', 'Walks away from whatever is nearest.', 'Steady steps. Leaves pepper behind.'],
  m: ['Matchbox', 'Four beats in the dark and it lights. Hide it again and it goes out.', 'A flame can see everything that isn\u2019t in a shadow.'],
  f: ['Fork', 'Follows whatever moved last.', 'Long step, short step.'],
  k: ['Key', 'Goes where it points. Turns right when it bumps.', 'Long, even steps.'],
  o: ['Portrait', 'Turns its head a notch for each beat in the dark.', 'Whatever it stares at can\u2019t move.'],
  g: ['Glove', 'Repeats the last walk it saw, step for step.', 'Soft. Listen closely.'],
  s: ['Cotton reel', 'Goes round whatever is nearest, clockwise.', 'It rolls, so follow the curve.'],
  t: ['Thimble', 'Runs to whatever is nearest.', 'Quick little steps.']
};
const PASK = [
  ['They only move when nobody can see them. A lit match counts as somebody.', 'cpm'],
  ['The fork follows whatever moved last. I have been followed round this table all morning.', 'f'],
  ['The key goes where it points, and turns right when it bumps into something.', 'k'],
  ['The portrait stares in a straight line, and what it stares at stays put. Give it the dark and it turns its head, one notch for each beat.', 'o'],
  ['The glove repeats the last walk it saw. And mind the mirror: if you can see a thing in the glass, you can see it. Cover the reflection too.', 'g'],
  ['The reel goes round whatever is nearest. The thimble runs to whatever is nearest. Neither of them will wait for you.', 'st'],
  ['There is a cat. She watches whatever moved last, and it won\u2019t move again until something else does.', ''],
  ['Hide two of them together and they stop to gossip. Five beats later they have swapped habits.', '']
];
const name = k => S.KINDS[k].name, roomOf = i => Math.floor(i / 6);

/* ---------- Saving ---------- */
const KEY = 'shy-things.v2', blank = () => ({v: 2, lots: {}, daily: {}, ink: {}, night: {n: 0, miss: 0, sleep: null}, set: {sound: 1, slow: 0, thumb: 0, edge: 0}, letter: 0, fin: 0, at: 0});
let save = blank(), cloud = null, cloudT = 0;
const better = (a, b) => !a ? b : !b ? a : (b.seal && !a.seal || !!b.seal === !!a.seal && (b.l < a.l || b.l === a.l && b.s < a.s)) ? {...b} : a;
function merge(a, b) {
  const o = {...blank(), ...a}; if (!b || b.v !== 2) return o;
  o.lots = {...a.lots}; for (const i in b.lots || {}) o.lots[i] = better(o.lots[i], b.lots[i]);
  o.daily = {...a.daily}; for (const i in b.daily || {}) o.daily[i] = better(o.daily[i], b.daily[i]);
  o.ink = {...b.ink, ...a.ink}; o.letter = a.letter || b.letter; o.fin = a.fin || b.fin;
  const bn = b.night?.n || 0, an = a.night?.n || 0; if (b.night && (bn > an || bn === an && (b.at || 0) > (a.at || 0))) o.night = {...o.night, ...b.night};
  if ((b.at || 0) > (a.at || 0)) o.set = {...o.set, ...b.set};
  return o;
}
try { save = merge(save, JSON.parse(localStorage.getItem(KEY))); } catch {}
function keep() {
  save.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
  if (cloud) { clearTimeout(cloudT); cloudT = setTimeout(() => { cloud.set(JSON.parse(JSON.stringify(save))).catch(() => {}); }, 1200); }
}
(async () => {                              // the same progress on another device, where the page is signed in
  try {
    const use = window.claude?.use; if (!use) return;
    const [db, user] = await Promise.all([use('db'), use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc('data/users/' + id + '/save'), snap = await doc.get();
    if (snap.exists) { save = merge(save, snap.data()); applySet(); if (view === 'home') home(); }
    if (snap.metadata?.fromCache) return;
    cloud = doc; keep();
  } catch {}
})();
const done = r => { let n = 0; for (let i = r * 6; i < r * 6 + 6; i++) if (save.lots[i]) n++; return n; };
const open = r => r === 0 || done(r - 1) >= 4;
const seals = () => Object.values(save.lots).filter(l => l.seal).length + Object.keys(save.ink).length;
const allDone = () => ROOMS.every((_, r) => done(r) >= 4);
const met = k => { const r = {c: 0, p: 0, m: 0, f: 1, k: 2, o: 3, g: 4, s: 5, t: 4}[k]; return open(r); };
function applySet() { Snd.on = !!save.set.sound; }
applySet();

/* ---------- Screens ---------- */
let view = 'home', G = null;
const screen = $('screen'), playEl = $('play'), sheet = $('sheet');
function show(v, html, bg) {
  view = v; G = null; sheet.hidden = true; playEl.hidden = true; screen.hidden = false;
  screen.className = v; screen.style.background = bg || ''; screen.innerHTML = html; screen.scrollTop = 0;
}
const on = (sel, f) => screen.querySelectorAll(sel).forEach(e => { e.onclick = ev => { Snd.wake(); Snd.tap(); f(e, ev); }; if (e.tagName !== 'BUTTON') e.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); f(e, ev); } }; });
const bar = (t, back = 'home') => `<div class="bar"><button class="back" data-back="${back}" aria-label="Back">\u2039</button><h1>${t}</h1></div>`;
const wireBack = () => on('.back', e => e.dataset.back === 'home' ? home() : go(e.dataset.back));
const nextLot = () => { for (let i = 0; i < 48; i++) if (!save.lots[i] && open(roomOf(i))) return i; return -1; };

function home() {
  const st = ROOMS.map((_, r) => ({open: open(r), done: done(r)})), n = nextLot(), last = allDone() && !save.fin;
  const cta = last ? 'Read the last page' : n < 0 ? 'Every table is done' : n === 0 ? 'Start in the kitchen' : `Carry on: ${ROOMS[roomOf(n)].name.toLowerCase()}, lot ${n + 1}`;
  const today = save.daily[dayKey()];
  show('home', `<header><h1>Shy Things</h1></header><div class="house">${A.house(st)}</div>
    <div class="low"><p id="tell" aria-live="polite">${save.fin ? 'Lot 49. Not for sale.' : Object.keys(save.lots).length ? `${Object.keys(save.lots).length} of 48 lots listed` : '9 Tallow Street. Sale on Saturday.'}</p>
    <button class="big" id="cta" ${!last && n < 0 ? 'disabled' : ''}>${cta}</button>
    <div class="grid"><button data-go="daily">${today ? 'Today\u2019s table: done' : 'Today\u2019s table'}</button><button data-go="night">Goodnight</button><button data-go="book">Notebook</button><button data-go="list">Inventory</button><button data-go="spare">Spare table</button><button data-go="set">Settings</button></div></div>`);
  on('.win', e => { const r = +e.dataset.room; if (open(r)) room(r); else $('tell').textContent = `The ${ROOMS[r].name.toLowerCase()} is locked. Do four tables in the ${ROOMS[r - 1].name.toLowerCase()} first.`; });
  on('#cta', () => last ? finale() : n === 0 && !save.letter ? letter() : lot(n));
  on('[data-go]', e => { const w = e.dataset.go; if (w === 'daily' && !open(1)) $('tell').textContent = 'Do four tables in the kitchen, and a new one will be laid here every day.'; else if (w === 'night' && !open(2)) $('tell').textContent = 'Goodnight opens when the hall does.'; else go(w); });
}
function go(w) {
  if (w.startsWith('room')) return room(+w.slice(4));
  ({home, daily, night: nightScreen, book, list, spare, set: settings})[w]();
}
function letter() {
  show('letter', `<article><p class="from">Dunmore &amp; Sly, Auctioneers</p><p>The contents of 9 Tallow Street go to sale on Saturday. Please list everything in the house, room by room.</p><p>Our last cataloguer, Miss Pask, left on Tuesday without her coat. She told us the lots would not stay where she put them.</p><p>Her notes are still pinned up. You may find them useful.</p><button class="big" id="in">Go in</button></article>`);
  on('#in', () => { save.letter = 1; keep(); lot(0, {guide: true}); });
}
function room(r) {
  const R = ROOMS[r], [note, kinds] = PASK[r];
  show('room', `${bar(R.name)}<div class="pin"><p>${note}</p><p class="sig">W. Pask</p>${kinds ? `<div class="icons">${[...kinds].map(k => `<canvas data-k="${k}"></canvas>`).join('')}</div>` : ''}</div>
    <ol>${[0, 1, 2, 3, 4, 5].map(q => { const i = r * 6 + q, L = DATA.lots[i], b = save.lots[i]; return `<li><button data-lot="${i}"><canvas class="thumb"></canvas><span><b>Lot ${i + 1}</b>${esc(L.w)}<small>${b ? (b.seal ? 'Sealed. ' : 'Done. ') + `${b.l} ${b.l === 1 ? 'lift' : 'lifts'}${b.s ? `, ${b.s} startled` : ''}` : `Can be done in ${L.par}`}</small></span>${b ? `<i class="${b.seal ? 'seal' : 'tick'}"></i>` : ''}</button></li>`; }).join('')}</ol>`, R.wall);
  screen.style.setProperty('--ink', R.ink);
  screen.querySelectorAll('.icons canvas').forEach(c => A.icon(c, c.dataset.k));
  screen.querySelectorAll('[data-lot]').forEach(b => thumb(b.querySelector('canvas'), DATA.lots[+b.dataset.lot].t, r));
  wireBack(); on('[data-lot]', e => lot(+e.dataset.lot));
}
function thumb(cv, t, r, s) {
  const d = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth * d, h = cv.clientHeight * d, z = Math.min(w / 360, h / 470); cv.width = w; cv.height = h;
  A.scene(cv.getContext('2d'), {w, h, z, ox: (w - 360 * z) / 2, oy: (h - 500 * z) / 2, s: s || S.make(t), t, room: r, marks: []});
}
function book() {
  const ks = ['c', 'p', 'm', 'f', 'k', 'o', 'g', 's', 't'];
  show('book', `${bar('Notebook')}<p class="lead">Predict where something will be after five beats in the dark. Get it right and its page is sealed.</p><ol>${ks.map(k => { const [n, a, b] = NOTE[k], m = met(k), walks = !'mo'.includes(k); return `<li class="${m ? '' : 'no'}"><canvas data-k="${k}"></canvas><div><b>${m ? n : 'Not met yet'}</b>${m ? `<p>${a} ${b}</p>` : ''}${m && walks ? (save.ink[k] ? '<i class="seal"></i>' : '') + `<button data-study="${k}">${save.ink[k] ? 'Try again' : 'Prove it'}</button>` : ''}</div></li>`; }).join('')}</ol>`);
  screen.querySelectorAll('canvas').forEach(c => { if (met(c.dataset.k)) A.icon(c, c.dataset.k); });
  wireBack(); on('[data-study]', e => study(e.dataset.study));
}
function list() {
  show('list', `${bar('Inventory')}<p class="lead">9 Tallow Street. ${Object.keys(save.lots).length} of 48 lots listed.</p>${ROOMS.map((R, r) => open(r) ? `<h2>${R.name}</h2><ol start="${r * 6 + 1}">${[0, 1, 2, 3, 4, 5].map(q => { const i = r * 6 + q; return `<li>${save.lots[i] ? esc(DATA.lots[i].lot) : '<span class="gap">Not listed yet</span>'}</li>`; }).join('')}</ol>` : '').join('')}${save.fin ? '<h2>The last page</h2><ol start="49"><li>The contents of 9 Tallow Street, complete. To be sold with the house as one lot, or not at all.</li></ol><button class="big" id="again">See the last page again</button>' : ''}`);
  wireBack(); on('#again', finale);
}
function settings() {
  const n = seals(), s = save.set, sw = (id, t, d) => `<li><button class="sw" role="switch" aria-checked="${!!s[id]}" data-sw="${id}"><span><b>${t}</b>${d}</span><i></i></button></li>`;
  show('set', `${bar('Settings')}<ul>${sw('sound', 'Sound', 'Footsteps tell you how close to the edge something is.')}${sw('slow', 'Gentle pace', 'Slower steps, and more time to rescue something that peeks out.')}${sw('thumb', 'One thumb for mirrors', 'Reflections are covered for you.')}</ul>
    <h2>Shape of the dark</h2><p class="lead">You have ${n} ${n === 1 ? 'seal' : 'seals'}.</p><div class="grid">${A.EDGE.map((e, i) => `<button data-edge="${i}" aria-pressed="${s.edge === i}" ${n < e.at ? 'disabled' : ''}>${e.name}${n < e.at ? `<small>${e.at} seals</small>` : ''}</button>`).join('')}</div>
    <h2>Start over</h2><button id="wipe" class="plain">Erase all progress</button><div class="share"><claude-share></claude-share></div>`);
  wireBack();
  on('[data-sw]', e => { const k = e.dataset.sw; s[k] = s[k] ? 0 : 1; e.setAttribute('aria-checked', !!s[k]); applySet(); keep(); });
  on('[data-edge]', e => { s.edge = +e.dataset.edge; keep(); settings(); });
  let sure = false; on('#wipe', e => { if (!sure) { sure = true; e.textContent = 'Tap again to erase everything'; return; } const set = save.set; save = blank(); save.set = {...set, edge: 0}; keep(); home(); });
}

/* ---------- The table ---------- */
const cv = $('table'), g = cv.getContext('2d'), still = document.createElement('canvas'), sg = still.getContext('2d');
let scale = 1, ox = 0, oy = 0, dpr = 1;
const say = t => { $('say').textContent = t; };
function start(o) {                         // o: {kind, t, room, title, par, path, i, guide, mode}
  view = 'play'; screen.hidden = true; sheet.hidden = true; playEl.hidden = false;
  const s = S.make(o.t);
  G = {mode: 'hold', guide: false, ...o, s, marks: [], live: [], shades: new Map(), fades: [], undo: [], lifts: 0, startles: 0, dirty: true, note: {}, fx: null, wonAt: 0, hinted: false, plan: null, pre: null, states: o.path ? S.replay(o.t, o.path) : null};
  fresh(); chrome(); size(); if (G.guide) replan();
}
function chrome() {
  const R = ROOMS[G.room]; playEl.style.setProperty('--wall', R.wall); playEl.style.setProperty('--on', R.ink);
  $('wish').textContent = G.title; $('wish').className = G.title.length > 42 ? 'long' : ''; $('undo').disabled = !G.undo.length;
  const hold = G.kind === 'lot' || G.kind === 'daily';
  $('undo').hidden = $('redo').hidden = !(hold || G.kind === 'spare' && G.mode === 'hold'); $('hint').hidden = $('count').hidden = !hold;
  $('hint').textContent = G.guide ? 'Stop help' : G.hinted ? 'Show me' : 'Hint'; $('hint').setAttribute('aria-pressed', G.guide);
  $('act').hidden = !G.act; if (G.act) { $('act').textContent = G.act[0]; $('act').onclick = () => { Snd.wake(); Snd.tap(); G.act[1](); }; }
  $('act2').hidden = !G.act2; if (G.act2) { $('act2').textContent = G.act2[0]; $('act2').onclick = () => { Snd.wake(); Snd.tap(); G.act2[1](); }; }
  $('tray').hidden = !G.tray; counts(); lights();
}
const counts = () => { $('count').innerHTML = `<b>${G.lifts}</b> ${G.lifts === 1 ? 'lift' : 'lifts'}<small>best is ${G.par || '-'}</small>`; };
const lights = () => playEl.classList.toggle('lit', G.s.o.some(o => o.lit));
const fresh = () => { G.live = G.s.o.map((_, i) => ({hid: false, t: 0, wait: 0, steps: 0, out: 0, caught: false, shy: G.live[i]?.shy || 0, hold: null, rest: false})); G.pair = null; };

function lot(i, o = {}) {
  const L = DATA.lots[i], r = roomOf(i);
  start({kind: 'lot', i, t: L.t, par: L.par, path: L.path, room: r, title: L.w, guide: o.guide ?? (i < 2 && !save.lots[i])});
  const news = i % 6 === 0 && i > 0 ? PASK[r][1] : '';
  say(L.t.mirror && i === 24 ? 'Use two thumbs: one on the pepper pot, one on its reflection.' : i === 36 ? 'The cat watches whatever moved last. It can\u2019t move twice running.' : i === 42 ? 'Cover the cup and the pot together, and let them talk for five beats.' : news ? `New here: the ${name(news[0])}. ${NOTE[news[0]][1]}` : i < 12 ? 'Tap anything to read its note. Press and hold to hide it.' : '');
}
const day0 = new Date(2026, 11, 22), dayN = () => { const d = new Date(); return Math.max(0, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - day0) / 864e5)); };
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function daily() {
  const L = DATA.daily[dayN() % DATA.daily.length];
  start({kind: 'daily', t: L.t, par: L.par, path: L.path, room: dayN() % 8, title: L.w});
  say(`Today\u2019s table. ${L.t.mirror ? 'Anything in the mirror needs its reflection covered too. ' : L.t.cat ? 'The cat is here. ' : L.t.gossip ? 'They\u2019re in a mood to gossip. ' : ''}Tap anything to read its note.`);
}

/* ---------- Touch ---------- */
const at = e => { const b = cv.getBoundingClientRect(), up = e.pointerType === 'touch' && G.mode === 'hold' ? 10 : 0; return {x: (e.clientX - b.left - ox) / scale, y: (e.clientY - b.top - oy) / scale - up}; };
function real() { return [...G.shades.values()]; }
function covers() {                         // thumbs, plus the helper for the mirror
  const a = real(), m = G.t.mirror; if (!m) return a;
  const all = a.map(s => Object.assign(s, {glass: s.x < m}));
  return all.concat(a.filter(s => s.auto && !s.glass).map(s => ({...s, x: 2 * m - s.x, glass: true, rip: s.rip && {...s.rip, a: Math.PI - s.rip.a}})));
}
cv.addEventListener('pointerdown', e => {
  if (!G) return; Snd.wake(); try { cv.setPointerCapture(e.pointerId); } catch {}
  const p = at(e);
  if (G.mode === 'arrange') { let b = -1, d = 40; G.s.o.forEach((o, i) => { const q = S.dist(o, p); if (q < d && !(G.pins && G.pins[i])) { d = q; b = i; } }); if (b >= 0) G.drag = {i: b, id: e.pointerId, dx: G.s.o[b].x - p.x, dy: G.s.o[b].y - p.y, x: G.s.o[b].x, y: G.s.o[b].y}; else { const i = G.s.o.findIndex(o => S.dist(o, p) < 40); if (i >= 0) say(tell(i)); } return; }
  if (G.mode === 'ring') { G.ring = {x: p.x, y: p.y}; G.ringId = e.pointerId; G.act = ['Look away', lookAway]; chrome(); return; }
  if (G.mode !== 'hold' || G.wonAt || G.shades.size >= (G.t.mirror ? 2 : 1)) return;
  if (!G.shades.size) { G.before = JSON.stringify({s: G.s, m: G.marks}); G.note = {}; G.beats = 0; G.downAt = performance.now(); G.downP = p; fresh(); if (G.guide) G.target = G.plan && G.plan[0]; }
  G.shades.set(e.pointerId, {...p, age: 0, rip: null, auto: !!save.set.thumb || e.pointerType === 'mouse'});
});
cv.addEventListener('pointermove', e => {
  if (!G) return; const p = at(e);
  if (G.drag && G.drag.id === e.pointerId) { const o = G.s.o[G.drag.i]; o.x = Math.max(40, Math.min(320, p.x + G.drag.dx)); o.y = Math.max(50, Math.min(456, p.y + G.drag.dy)); G.dirty = true; return; }
  if (G.ringId === e.pointerId) { G.ring = {x: p.x, y: p.y}; return; }
  const s = G.shades.get(e.pointerId); if (s) Object.assign(s, p);
});
function up(e) {
  if (!G) return;
  if (G.drag && G.drag.id === e.pointerId) { const d = G.drag, o = G.s.o[d.i]; G.drag = null; if (G.s.o.some((q, j) => j !== d.i && S.dist(o, q) < 54) || G.t.spot && G.kind === 'night' && S.dist(o, {x: G.t.spot[0], y: G.t.spot[1]}) < 66 && G.t.wish.some(w => w[1] === d.i)) { o.x = d.x; o.y = d.y; say('Too close. Give it a bit more room.'); } else if (Math.hypot(o.x - d.x, o.y - d.y) < 5) say(tell(d.i)); G.t.o[d.i][1] = o.x; G.t.o[d.i][2] = o.y; G.dirty = true; return; }
  if (G.ringId === e.pointerId) { G.ringId = null; return; }
  const s = G.shades.get(e.pointerId); if (!s) return;
  covers().filter(q => q === s || q.auto && q.glass && s.auto).forEach(q => G.fades.push({...q, f: 0})); G.shades.delete(e.pointerId);
  if (G.shades.size) return;
  G.s.o.forEach((_, i) => uncover(i)); G.dirty = true;
  if (!G.beats && performance.now() - G.downAt < 320) { const i = G.s.o.findIndex(o => S.dist(o, G.downP) < 38), cat = G.t.cat && Math.hypot(G.downP.x - 180, G.downP.y - 18) < 40; if (cat) { Snd.mew(); say('Cat. Watches whatever moved last. It can\u2019t move again until something else does.'); } else if (i >= 0) say(tell(i)); else if (!G.guide) say('Press and hold an object to hide it.'); return; }
  if (G.beats) { G.lifts++; Snd.breath(); }
  if (JSON.stringify({s: G.s, m: G.marks}) !== G.before) { G.undo.push(G.before); $('undo').disabled = false; }
  counts(); lights();
  if (G.kind !== 'spare' && S.granted(G.s, G.t)) return win();
  report(); if (G.guide) replan();
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, e => e.preventDefault(), {passive: false});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && G) for (const id of [...G.shades.keys()]) up({pointerId: id}); });

function tell(i) {
  const o = G.s.o[i], n = NOTE[o.k][0];
  return o.h !== o.k ? `${n}, with the ${name(o.h)}\u2019s habit. ${NOTE[o.h][1]}` : `${n}. ${NOTE[o.k][1]}`;
}

/* ---------- One moment of play ---------- */
function coverOf(i, list) {
  const o = G.s.o[i], m = G.t.mirror; let d = 1e9, sh = null, glass = false;
  for (const s of list) if (!m || !s.glass) { const q = S.dist(o, s); if (q < d) { d = q; sh = s; } }
  if (m) { const r = {x: 2 * m - o.x, y: o.y}; if (r.x > -14) { let e = 1e9; for (const s of list) if (s.glass) e = Math.min(e, S.dist(r, s)); if (e > d) { if (d <= FEEL.limit) glass = true; d = e; } } }
  return {d, sh, glass};
}
function uncover(i) { const l = G.live[i]; if (l.hold) { S.closeHold(G.s, l.hold); l.hold = null; G.dirty = true; } l.hid = false; }
function update(dt) {
  for (const s of real()) { s.age += dt; if (s.rip && (s.rip.t += dt) > .55) s.rip = null; }
  if (G.mode !== 'hold' || !G.shades.size) return;
  const list = covers(), kind = G.guide || save.set.slow, beatLen = G.guide ? FEEL.guideBeat : save.set.slow ? FEEL.slowBeat : FEEL.beat, hid = [];
  const cs = G.s.o.map((_, i) => coverOf(i, list)), first = new Map(); for (const c of cs) if (c.sh) first.set(c.sh, Math.min(first.get(c.sh) ?? 1e9, S.dist(c.sh, G.s.o[cs.indexOf(c)])));
  G.peek = [];
  G.s.o.forEach((o, i) => {
    const l = G.live[i], c = cs[i]; if (l.caught) return;
    if (c.glass) G.note.glass = i;
    if (!l.hid) {
      if (c.d > FEEL.limit) return;
      if (c.d - first.get(c.sh) > 18) { G.peek.push(i); return; }   // a neighbour at the edge still shows, so it stays put
      Object.assign(l, {hid: true, t: 0, steps: 0, out: 0, wait: l.shy, shy: 0, rest: false, hold: S.openHold(G.s, i)});
    }
    if (c.d > FEEL.limit) {
      l.out += dt;
      if (l.out > (kind ? FEEL.kindGrace : FEEL.grace) || c.d > FEEL.limit + (kind ? FEEL.kindOver : FEEL.over)) { const ran = l.steps && !l.rest; uncover(i); if (ran) startle(i); }
      return;
    }
    l.out = 0; l.sh = c.sh; hid.push(i);
  });
  if (G.t.gossip && gossip(hid, dt, beatLen)) return;
  for (const i of hid) {
    const l = G.live[i], w = S.watcher(G.s, i, G.t); if (w) { G.note.watched = {i, ...w}; continue; }
    l.t += dt; if (l.t < beatLen) continue; l.t -= beatLen;
    if (l.wait > 0) { l.wait--; continue; }
    tick(i, l);
  }
}
function tick(i, l) {
  const o = G.s.o[i], x = o.x, y = o.y, was = wouldWin(), n = l.hold.b, r = S.holdBeat(G.s, l.hold, G.t); G.beats++;
  if (r === 'step') {
    l.steps++; l.rest = false; G.dirty = true; G.marks.push({k: o.k, x, y, x2: o.x, y2: o.y, n: G.marks.length});
    const d = Math.hypot(o.x - l.sh.x, o.y - l.sh.y), near = Math.min(1.25, d / FEEL.limit);
    Snd.step(o.k, near, (o.x - l.sh.x) / FEEL.limit);
    if (near > .45) { const s = real().find(q => q.x === l.sh.x && q.y === l.sh.y) || l.sh; s.rip = {a: Math.atan2(o.y - s.y, o.x - s.x), s: Math.min(1, (near - .3) * 1.3), t: 0}; }
    (G.note.walked ??= {})[i] = l.steps;
  } else if (r === 'bump') { G.note.bump = i; l.rest = o.h !== 'k'; Snd.bump(); if (o.h === 'k') G.dirty = true; }
  else if (r === 'rattle') { Snd.rattle(n); G.note.rattle = true; }
  else if (r === 'turn') { Snd.turn(n); G.note.turned = i; G.dirty = true; }
  else if (r === 'light' || r === 'out') { Snd[r](); G.note.struck = {i, r}; G.dirty = true; lights(); }
  else if (r === 'still') G.note.still = i;
  if (!was && wouldWin()) setTimeout(Snd.settle, 140);
}
function wouldWin() { return G.kind !== 'spare' && G.t.wish.length > 0 && S.granted(G.s, G.t); }
function gossip(hid, dt, beatLen) {
  const can = hid.filter(i => S.canGossip(G.s.o[i])); if (can.length < 2) { G.pair = null; return false; }
  const [i, j] = can.sort((a, b) => S.dist(G.s.o[a], G.live[a].sh) - S.dist(G.s.o[b], G.live[b].sh));
  for (const q of [i, j]) { const w = S.watcher(G.s, q, G.t); if (w) { G.note.watched = {i: q, ...w}; return true; } }
  if (!G.pair || G.pair.id !== [i, j].sort().join()) G.pair = {id: [i, j].sort().join(), t: 0, n: 0};
  const p = G.pair; if (p.n >= S.GOSSIP) return true;
  p.t += dt; if (p.t < beatLen) return true; p.t -= beatLen; p.n++; G.beats++;
  if (p.n < S.GOSSIP) Snd.whisper(p.n);
  else { S.swapHabits(G.s, i, j); Snd.swap(); G.note.swapped = [i, j]; G.dirty = true; if (wouldWin()) setTimeout(Snd.settle, 400); }
  return true;
}
function startle(i) {
  const l = G.live[i]; l.caught = true; l.shy = 2; G.startles++; G.note.caught = i; G.fx = {i, t: 0}; G.dirty = true; Snd.caught(); navigator.vibrate?.(35);
  say(`Seen! The ${name(G.s.o[i].k)} froze. Lift, then hide it again.`);
}
function report() {
  const n = G.note, nm = i => name(G.s.o[i].k), st = q => q === 1 ? 'one step' : q + ' steps', w = Object.entries(n.walked || {});
  if (n.caught !== undefined) return say(`The ${nm(n.caught)} was seen. It will take a moment to trust you again.`);
  if (n.swapped) return say(`They swapped habits. The ${nm(n.swapped[0])} now acts like the ${name(G.s.o[n.swapped[0]].h)}, and the ${nm(n.swapped[1])} like the ${name(G.s.o[n.swapped[1]].h)}.`);
  if (n.struck) return say(n.struck.r === 'light' ? 'It lit itself. Now the flame can see the table too.' : 'The flame is out.');
  if (n.turned !== undefined) return say('The portrait has turned its head.');
  if (w.length) return say(w.map(([i, q]) => `The ${nm(i)} walked ${st(q)}.`).join(' ') + (n.bump !== undefined ? ' Then clink: something was in the way.' : ''));
  if (n.watched) return say(n.watched.by === 'cat' ? `The cat is still watching the ${nm(n.watched.i)}. Move something else first.` : n.watched.by === 'portrait' ? `The portrait is staring at the ${nm(n.watched.i)}, even under your thumb.` : `The flame can see the ${nm(n.watched.i)}, even under your thumb.`);
  if (n.glass !== undefined) return say('You could still see it in the mirror. Cover the reflection too.');
  if (n.bump !== undefined) return say('Clink. Something is in the way.');
  if (n.still !== undefined) { const h = G.s.o[n.still].h; return say(h === 'c' ? 'The ' + nm(n.still) + ' stayed put. There\u2019s no flame to walk to.' : h === 'f' ? 'Nothing else has moved, so there\u2019s nothing to follow.' : h === 'g' ? 'There\u2019s no walk for it to repeat yet.' : 'It stayed where it was.'); }
  say('Not long enough. Hold for a few beats.');
}

/* ---------- Help: finds a way from wherever the table is now ---------- */
function findPath() {
  if (S.granted(G.s, G.t)) return null; const id = S.key(G.s, G.t, true);
  if (G.states) { const i = G.states.findIndex(s => S.key(s, G.t, true) === id); if (i >= 0 && i < G.path.length) return G.path.slice(i); }
  const r = S.solve(G.t, G.par + 2, {start: G.s, cap: 16000}); return r && r.path;
}
function replan() {
  G.plan = findPath(); G.pre = null; if (!G.plan) return; const a = G.plan[0]; if (a[2]) return;
  const s = S.clone(G.s), h = S.openHold(s, a[0]); G.pre = [[s.o[a[0]].x, s.o[a[0]].y]]; for (let b = 0; b < a[1]; b++) { S.holdBeat(s, h, G.t); G.pre.push([s.o[a[0]].x, s.o[a[0]].y]); }
}
function guideText() {
  if (!G.plan) return 'No way through from here. Tap Undo or Restart.';
  const a = G.plan[0], i = a[0], o = G.s.o[i], l = G.live[i], n = name(o.k), held = G.shades.size;
  if (a[2]) return !held ? `Cover the ${n} and the ${name(G.s.o[a[1]].k)} together.` : G.note.swapped ? 'Done. Lift your thumb.' : G.pair ? `Let them talk: ${G.pair.n} of 5.` : 'Get both of them under your thumb.';
  if (!held) return o.h === 'm' ? `Press and hold the ${n} to ${o.lit ? 'put it out' : 'light it'}.` : o.k === 'o' ? `Press and hold the portrait for ${a[1]} ${a[1] === 1 ? 'beat' : 'beats'}.` : `Press and hold the ${n}${G.t.mirror && 2 * G.t.mirror - o.x > -14 && !save.set.thumb ? ' and its reflection' : ''}.`;
  if (G.note.caught !== undefined) return 'It got seen, so it froze. Lift, then press it again.';
  if (!l.hid) return G.note.glass === i ? 'You can still see it in the mirror. Cover that too.' : l.steps ? 'Lift your thumb.' : `Not that one yet. Lift, then press the ${n}.`;
  const b = l.hold.b;
  if (b >= a[1]) return o.h === 'm' ? 'Done. Lift your thumb.' : 'That\u2019s far enough. Lift your thumb.';
  if (o.h === 'm') return `Keep holding until it ${o.lit ? 'goes out' : 'lights'}: ${b} of 4.`;
  if (o.k === 'o') return `Count the creaks: ${b} of ${a[1]}.`;
  if (!l.steps) return 'Keep holding. It\u2019s about to walk.';
  const p = G.pre[Math.min(b, G.pre.length - 1)], q = G.pre.slice(b + 1).find(v => Math.hypot(v[0] - p[0], v[1] - p[1]) > 3) || p, d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ahead = ((o.x - l.sh.x) * (q[0] - p[0]) + (o.y - l.sh.y) * (q[1] - p[1])) / d;
  return ahead > 14 ? 'It\u2019s getting ahead. Slide along the line!' : ahead < -20 ? 'You\u2019re ahead of it. Wait there.' : 'Good. It\u2019s right under your thumb.';
}
function drawGuide(now) {
  if (!G.plan) return; const a = G.plan[0], ink = G.s.o.some(o => o.lit) ? '#ffe2a0' : '#1b1d24', pulse = calm ? 0 : Math.sin(now / 220) * 4;
  g.strokeStyle = g.fillStyle = ink; g.lineWidth = 4;
  if (G.pre && G.pre.length > 1) {
    const b = G.live[a[0]].hold?.b || 0, pts = G.pre.slice(Math.min(b, G.pre.length - 2)); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (L > 14) {
      const e = pts[pts.length - 1]; let q = pts[0]; for (const p of pts) if (Math.hypot(p[0] - e[0], p[1] - e[1]) > 6) q = p; const t = Math.atan2(e[1] - q[1], e[0] - q[0]);
      g.lineCap = 'round'; g.setLineDash([1, 10]); g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
      g.save(); g.translate(e[0], e[1]); g.rotate(t); g.beginPath(); g.moveTo(14, 0); g.lineTo(-5, -9); g.lineTo(-5, 9); g.fill(); g.restore();
    }
  }
  if (!G.shades.size) for (const i of a[2] ? [a[0], a[1]] : [a[0]]) { const o = G.s.o[i]; g.beginPath(); g.arc(o.x, o.y, 34 + pulse, 0, 7); g.stroke(); if (G.t.mirror && 2 * G.t.mirror - o.x > -14) { g.beginPath(); g.arc(2 * G.t.mirror - o.x, o.y, 34 + pulse, 0, 7); g.stroke(); } }
}
$('hint').onclick = () => {
  if (!G || G.shades.size || G.wonAt) return; Snd.tap();
  if (G.guide) { G.guide = false; chrome(); return; }
  if (!G.hinted) { const p = findPath(); G.hinted = true; chrome(); if (!p) return say('There\u2019s no way through from here. Try Undo.'); const a = p[0]; return say(a[2] ? `Try letting the ${name(G.s.o[a[0]].k)} and the ${name(G.s.o[a[1]].k)} talk.` : `Try the ${name(G.s.o[a[0]].k)} next.`); }
  G.guide = true; chrome(); replan();
};
$('undo').onclick = () => { if (!G || !G.undo.length || G.wonAt || G.shades.size) return; Snd.tap(); const u = JSON.parse(G.undo.pop()); G.s = u.s; G.marks = u.m; G.live = []; fresh(); G.dirty = true; chrome(); say('Undone.'); if (G.guide) replan(); };
$('redo').onclick = () => { if (!G || G.shades.size) return; Snd.tap(); again(); };
$('leave').onclick = () => { Snd.wake(); Snd.tap(); if (!G) return; const k = G.kind; if (k === 'lot') room(G.room); else if (k === 'study') book(); else home(); };
function again() { const k = G; if (k.kind === 'lot') lot(k.i, {guide: k.guide}); else if (k.kind === 'daily') daily(); else { G.s = S.make(G.t); G.marks = []; G.live = []; G.undo = []; fresh(); G.dirty = true; chrome(); } }

/* ---------- Winning ---------- */
function win() {
  G.wonAt = performance.now(); G.guide && chrome(); say(''); Snd.win(G.room); const me = G, seal = G.lifts <= G.par && !G.startles, res = {l: G.lifts, s: G.startles, seal: seal ? 1 : 0};
  const tally = `${G.lifts} ${G.lifts === 1 ? 'lift' : 'lifts'}, ${G.startles || 'no'} ${G.startles === 1 ? 'startle' : 'startles'}.`;
  if (G.kind === 'lot') {
    const i = G.i, r = G.room, was = [open(r + 1 < 8 ? r + 1 : 0), allDone()]; save.lots[i] = better(save.lots[i], res); keep();
    const opened = r < 7 && !was[0] && open(r + 1), end = !was[1] && allDone(), n = i < 47 && open(roomOf(i + 1)) ? i + 1 : nextLot();
    setTimeout(() => { if (G !== me) return; if (seal) Snd.stamp();
      pop(`<p class="lot"><b>Lot ${i + 1}</b>${esc(DATA.lots[i].lot)}</p><p>${tally} ${seal ? 'Sealed.' : `A seal takes ${G.par} ${G.par === 1 ? 'lift' : 'lifts'} and no startles.`}</p>${opened ? `<p><b>The ${ROOMS[r + 1].name.toLowerCase()} is open.</b></p>` : ''}${end ? '<p><b>There\u2019s a letter for you at the house.</b></p>' : ''}`,
        [end ? ['Go to the house', home] : opened ? [`Go to the ${ROOMS[r + 1].name.toLowerCase()}`, () => room(r + 1)] : n >= 0 ? ['Next table', () => lot(n)] : ['Go to the house', home], ['Play this one again', () => lot(i, {guide: false})]], seal); }, 1900);
  } else {
    save.daily[dayKey()] = better(save.daily[dayKey()], res); keep();
    const txt = `Shy Things, ${new Date().toLocaleDateString(undefined, {day: 'numeric', month: 'long'})}: ${tally}`;
    setTimeout(() => { if (G === me) pop(`<h2>Today\u2019s table, done.</h2><p>${tally} ${seal ? 'Nobody can do better.' : `It can be done in ${G.par}.`}</p><p>A new one is laid tomorrow.</p>`, [['Copy my result', b => { navigator.clipboard?.writeText(txt).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = txt; }); }], ['Back to the house', home]], seal); }, 1900);
  }
}
function pop(html, btns, seal) {
  sheet.innerHTML = `<div>${seal ? '<i class="seal large"></i>' : ''}${html}</div>`; btns.forEach(([t, f], i) => { const b = document.createElement('button'); b.className = i ? 'big quiet' : 'big'; b.textContent = t; b.onclick = () => { Snd.wake(); Snd.tap(); f(b); }; sheet.firstChild.append(b); }); sheet.hidden = false;
}

/* ---------- Prove it: five beats in the dark ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
function study(k) {
  const others = ['p', 'k', 't', 'f', 'g', 's', 'c'].filter(q => q !== k && met(q)); let t, s, goal, hint = '';
  for (let n = 0; n < 900; n++) {
    const o = [[k, rnd(70, 290), rnd(110, 400), k === 'k' ? Math.floor(rnd(0, 8)) : 0]], need = k === 'c' ? 2 : k === 'k' ? 1 : 2;
    if (k === 'c') { const m = ['m', rnd(80, 280), rnd(80, 130), 0, 1], a = Math.atan2(o[0][2] - m[2], o[0][1] - m[1]), d = rnd(75, 130); o.push(m, ['p', m[1] + Math.cos(a) * d, m[2] + Math.sin(a) * d]); }
    else for (let q = 0; q < need; q++) o.push([others[Math.floor(rnd(0, others.length))] || 'p', rnd(60, 300), rnd(90, 420), Math.floor(rnd(0, 8))]);
    if (o.some((a, i) => o.some((b, j) => j > i && Math.hypot(a[1] - b[1], a[2] - b[2]) < 62))) continue;
    t = {o, wish: []}; s = S.make(t); hint = '';
    if (k === 'f') { s.order = [1]; hint = `The ${name(o[1][0])} moved last. `; }
    if (k === 'g') { const a = rnd(0, 6.28), b = a + rnd(-.8, .8); s.walk = [0, 1, 2, 3, 4].map(i => { const q = i < 3 ? a : b; return [Math.cos(q) * 20, Math.sin(q) * 20]; }); s.wb = 1; hint = `The ${name(o[1][0])} just made that walk. `; }
    if (S.watcher(s, 0, t)) continue;
    const e = S.clone(s), h = S.openHold(e, 0); let bump = 0; for (let b = 0; b < 5; b++) if (S.holdBeat(e, h, t) === 'bump') bump++;
    if (S.dist(e.o[0], s.o[0]) < 48 || bump > 1) continue; goal = e; break;
  }
  if (!goal) return;
  start({kind: 'study', t, room: 5, title: `Where will the ${name(k)} be after five beats?`, mode: 'ring', study: k});
  G.s = s; if (k === 'g') { let x = s.o[1].x, y = s.o[1].y; for (const v of s.walk.slice().reverse()) { G.marks.push({k: s.o[1].k, x: x - v[0], y: y - v[1], x2: x, y2: y, n: G.marks.length}); x -= v[0]; y -= v[1]; } }
  G.dirty = true; say(`${hint}${NOTE[k][1]} Tap where you think it will stop.`); G.hintLine = hint;
}
function lookAway() {
  if (!G.ring) return; G.act = null; G.mode = 'dark'; chrome(); say('Listen\u2026'); const me = G, h = S.openHold(G.s, 0); let n = 0;
  const f = () => { if (G !== me) return; if (n++ < 5) { const o = G.s.o[0], x = o.x, y = o.y, r = S.holdBeat(G.s, h, G.t); if (r === 'step') { Snd.step(o.k, .2, 0); G.marks.push({k: o.k, x, y, x2: o.x, y2: o.y, n: G.marks.length}); } else if (r === 'bump') Snd.bump(); G.dirty = true; return setTimeout(f, 600); }
    const d = S.dist(G.s.o[0], G.ring), ok = d <= 34; G.mode = 'look'; G.hit = ok; if (ok) { save.ink[G.study] = 1; keep(); Snd.stamp(); Snd.settle(); } else Snd.breath();
    say(ok ? 'Right. That page is sealed.' : d < 70 ? 'Close. Count its steps and try again.' : 'Not there. Look at the trail it left.');
    G.act = ok ? ['Back to the notebook', book] : ['Try another', () => study(me.study)]; if (ok) G.act2 = ['Another one', () => study(me.study)]; chrome(); };
  setTimeout(f, 500);
}

/* ---------- Goodnight ---------- */
function nightScreen() {
  const N = DATA.nights[save.night.n % DATA.nights.length], sl = save.night.sleep;
  const t = JSON.parse(JSON.stringify(N.t)); if (sl) t.o = sl.o; else if (save.night.o) t.o = save.night.o;
  if (sl && Date.now() - sl.at > 20000) return morning(N, t);
  start({kind: 'night', t, room: 1 + save.night.n % 7, title: N.w, mode: 'arrange', pins: N.free.map(f => !f), act: ['Goodnight', () => asleep(N)]}); G.t.wish = N.t.wish;
  if (save.night.miss >= 2) G.ghost = N.sol.map((a, i) => N.free[i] ? a : null);
  say(save.night.miss >= 2 ? 'The rings are where Miss Pask left them.' : 'Drag the loose things. The pinned one stays where it is until you go, then they all move at once.');
}
function asleep(N) {
  save.night.sleep = {o: G.t.o, at: Date.now()}; keep(); const me = G; G.act = null; G.mode = 'night'; G.eyes = 0; chrome();
  pop('<h2>Goodnight.</h2><p>Close the app or lock your phone. Come back in a minute, or in the morning.</p>', [['Close my eyes for ten seconds instead', () => { sheet.hidden = true; G.eyes = 1; let n = 0; Snd.quiet = .5; S.night(G.t, 0); const s = S.make(G.t), log = []; S.night(G.t, 40, x => log.push(S.clone(x)));
    const f = () => { if (G !== me) { Snd.quiet = 1; return; } if (n < 40) { const p = n ? log[n - 1] : s; log[n].o.forEach((o, i) => { if (S.dist(o, p.o[i]) > 2 && (n + i) % 2 === 0) Snd.step(o.k, .1, (o.x - 180) / 220); if (o.lit !== p.o[i].lit) Snd[o.lit ? 'light' : 'out'](); }); n++; return setTimeout(f, 240); } Snd.quiet = 1; morning(N, me.t); }; f(); }], ['Not yet, I want to move something', () => { save.night.sleep = null; save.night.o = me.t.o; keep(); nightScreen(); }]]);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && G && G.mode === 'night' && !G.eyes && save.night.sleep && Date.now() - save.night.sleep.at > 8000) { save.night.sleep.at = 0; nightScreen(); } });
function morning(N, t) {
  const r = S.night({...t, wish: N.t.wish}), ok = S.granted(r.s, {...t, wish: N.t.wish}), first = S.make(t);
  start({kind: 'night', t: {...t, wish: N.t.wish}, room: 1 + save.night.n % 7, title: ok ? 'Good morning. It worked.' : 'Good morning. Not quite.', mode: 'look', pins: N.free.map(f => !f)});
  const marks = []; r.trail.forEach((p, i) => { for (let q = 1; q < p.length; q++) marks.push({k: r.s.o[i].k, x: p[q - 1][0], y: p[q - 1][1], x2: p[q][0], y2: p[q][1], n: q}); });
  let late = true; const flip = () => { late = !late; G.s = late ? S.clone(r.s) : S.clone(first); G.marks = late ? marks : []; G.dirty = true; G.act2 = [late ? 'See last night' : 'See this morning', flip]; chrome(); };
  G.s = S.clone(r.s); G.marks = marks; G.dirty = true; save.night.sleep = null;
  if (ok) { save.night.n++; save.night.miss = 0; save.night.o = null; Snd.win(2); G.wonAt = performance.now(); } else { save.night.miss = (save.night.miss || 0) + 1; save.night.o = t.o; }
  keep(); G.act = ok ? ['Set the next one', nightScreen] : ['Arrange it again', nightScreen]; G.act2 = ['See last night', flip]; chrome();
  say(ok ? 'They did exactly as you hoped. Follow the trails to see how.' : 'Follow the trails to see what went wrong.');
}

/* ---------- Spare table ---------- */
function spare() {
  const ks = ['c', 'p', 'm', 'f', 'k', 'o', 'g', 's', 't'].filter(met), t = {o: [['c', 110, 400], ['p', 160, 300], ['m', 250, 130]], wish: [], gossip: open(7) ? 1 : 0};
  start({kind: 'spare', t, room: 2, title: 'The spare table. Put out anything you\u2019ve met.', mode: 'arrange', tray: true});
  const flip = () => { const a = G.mode === 'arrange'; if (a) { G.t.o = G.s.o.map(o => [o.k, o.x, o.y, o.dir, o.lit ? 1 : 0]); G.mode = 'hold'; G.s = S.make(G.t); } else G.mode = 'arrange'; G.marks = []; G.undo = []; G.live = []; fresh(); G.dirty = true; G.tray = !a; G.act = [a ? 'Move things' : 'Play', flip]; chrome(); say(a ? 'Press and hold something to hide it.' : 'Drag to move. Tap below to add.'); };
  G.act = ['Play', flip]; G.act2 = ['Clear', () => { G.t.o = []; G.s = S.make(G.t); G.marks = []; G.undo = []; G.live = []; fresh(); G.dirty = true; if (G.mode === 'hold') flip(); }];
  $('tray').innerHTML = ks.map(k => `<button data-add="${k}" aria-label="Add a ${name(k)}"><canvas></canvas></button>`).join('') + (open(6) ? '<button data-add="cat" class="word">Cat</button>' : '');
  chrome(); $('tray').querySelectorAll('button').forEach(b => { const k = b.dataset.add; if (k !== 'cat') A.icon(b.firstChild, k); b.onclick = () => { Snd.wake(); Snd.tap(); if (k === 'cat') { G.t.cat = G.t.cat ? 0 : 1; G.s.cat = -1; G.dirty = true; return; } if (G.t.o.length >= 8) return say('That\u2019s as much as the table will hold.'); for (let n = 0; n < 200; n++) { const p = [k, rnd(60, 300), rnd(90, 430), k === 'k' ? Math.floor(rnd(0, 8)) : k === 'o' ? 2 : 0]; if (G.s.o.every(o => Math.hypot(o.x - p[1], o.y - p[2]) > 58)) { G.t.o.push(p); const s = S.make({o: [p]}); G.s.o.push(s.o[0]); fresh(); G.dirty = true; return; } } }; });
  say('Drag to move. Tap below to add.');
}

/* ---------- The last page ---------- */
function finale() {
  show('letter', `<article><p class="from">Dunmore &amp; Sly, Auctioneers</p><p>We have read your list. It can\u2019t be used. Nobody could split up a house that has been written down like that.</p><p>So it won\u2019t be. It goes in as <b>lot 49: the contents of 9 Tallow Street, complete, to be sold with the house or not at all.</b></p><p>There is one thing left. The house would like a minute to itself, to put something out for you. Turn your phone face down and leave it for one minute.</p><button class="big" id="over">Turn it over</button><button class="big quiet" id="later">Not now</button></article>`);
  on('#later', home); on('#over', minute);
}
function minute() {
  const t = {o: [['c', 180, 366], ['m', 180, 262, 0, 1], ['p', 66, 226], ['f', 112, 152], ['k', 292, 348, 5], ['o', 68, 334, 0], ['g', 294, 226], ['s', 248, 152], ['t', 180, 128]], wish: [['warm', 0]], cat: 1, warm: 190};
  show('dark', '<p id="shh"></p>', '#0c0c12'); let end = Date.now() + 60000, tid = 0; const p = $('shh'), first = performance.now(), secs = () => Math.ceil((end - Date.now()) / 1000);   // by the clock, so it still counts while the phone is asleep
  screen.onpointerdown = () => { if (performance.now() - first < 3000) return; if (secs() <= 0) return; p.textContent = 'Not yet.'; end = Math.max(end, Date.now() + 12000); setTimeout(() => { p.textContent = ''; }, 1500); };
  Snd.quiet = .45; const ks = ['p', 'f', 'k', 'g', 's', 't', 'c'];
  const f = () => { if (view !== 'dark') { Snd.quiet = 1; screen.onpointerdown = null; return; } const left = secs(); if (left > 0) { if (left > 5 && left % 2) Snd.step(ks[left % 7], .1 * (left % 4), Math.sin(left) * .6); if (left === 8) Snd.light(); if (left === 3) Snd.whisper(2); tid = setTimeout(f, 1000); return; }
    Snd.quiet = 1; screen.onpointerdown = null; Snd.win(0); save.fin = 1; keep();
    start({kind: 'fin', t, room: 0, title: 'They\u2019ve laid a place for you.', mode: 'look'}); G.wonAt = performance.now(); G.steam = 0; G.act = ['Drink your tea', () => pop('<p class="lot"><b>Lot 49</b>The contents of 9 Tallow Street, complete. Not for sale.</p><p>The tea is still hot. The coat has gone from the stand in the hall, so Miss Pask must have come back for it.</p><p>Thank you for not looking.</p>', [['Back to the house', home]], true)]; chrome(); say('The tea is hot.'); };
  tid = setTimeout(f, 1000);
}

/* ---------- Drawing ---------- */
function size() {
  if (playEl.hidden) return; const b = cv.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return;
  dpr = Math.min(3, devicePixelRatio || 1); cv.width = still.width = Math.round(b.width * dpr); cv.height = still.height = Math.round(b.height * dpr);
  scale = Math.min(b.width / 360, b.height / 500, 1.5); ox = (b.width - 360 * scale) / 2; oy = (b.height - 500 * scale) / 2; if (G) G.dirty = true;
}
function draw(now) {
  const z = scale * dpr, v = {w: cv.width, h: cv.height, z, ox: ox * dpr, oy: oy * dpr, s: G.s, t: G.t, room: G.room, marks: G.marks, caught: G.fx ? G.fx.i : -1, pins: G.pins, peek: G.shades.size ? G.peek : null};
  if (G.dirty) { A.scene(sg, v); G.dirty = false; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.setTransform(z, 0, 0, z, v.ox, v.oy);
  for (const o of G.s.o) if (o.lit) A.flame(g, o, calm ? 0 : now);
  if (G.ghost && G.mode === 'arrange') { g.setLineDash([5, 5]); g.lineWidth = 2.4; g.strokeStyle = '#1b1d24'; G.ghost.forEach((a, i) => { if (!a) return; g.beginPath(); g.arc(a[1], a[2], 27, 0, 7); g.stroke(); g.fillStyle = '#1b1d24'; g.font = '700 12px "Atkinson Hyperlegible",sans-serif'; g.textAlign = 'center'; g.fillText(name(a[0]), a[1], a[2] + 41); }); g.setLineDash([]); }
  if (G.wonAt) {
    const w = G.t.wish[0], o = G.s.o[G.steam ?? (w ? w[1] : 0)], a = (now - G.wonAt) / 1000; g.lineCap = 'round'; g.lineWidth = 3;
    if (!w || w[0] === 'warm' || w[0] === 'by') for (let i = 0; i < 3; i++) { const p = (a / 2.1 + i / 3) % 1, x = o.x - 9 + i * 9, y = o.y - 20 - p * 34; g.strokeStyle = `rgba(255,240,214,${Math.sin(p * Math.PI) * .75})`; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 7, y - 7, x - 7, y - 13, x, y - 20); g.stroke(); }
    else { const e = Math.max(0, 1 - a / 1.6); if (e) for (let i = 0; i < 10; i++) { const q = i * .628, r = 30 + (1 - e) * 26; g.strokeStyle = `rgba(255,248,220,${e})`; g.beginPath(); g.moveTo(o.x + Math.cos(q) * r, o.y + Math.sin(q) * r); g.lineTo(o.x + Math.cos(q) * (r + 8 * e), o.y + Math.sin(q) * (r + 8 * e)); g.stroke(); } }
    g.lineCap = 'butt';
  }
  if (G.fx) { const o = G.s.o[G.fx.i], e = Math.max(0, 1 - G.fx.t / .9); g.strokeStyle = `rgba(255,250,235,${e})`; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i * .698 + .2; g.beginPath(); g.moveTo(o.x + Math.cos(a) * 29, o.y + Math.sin(a) * 29); g.lineTo(o.x + Math.cos(a) * 38, o.y + Math.sin(a) * 38); g.stroke(); } g.lineCap = 'butt'; }
  if (G.guide && !G.wonAt) drawGuide(now);
  if (G.ring) { const c = G.hit === undefined ? '#1b1d24' : G.hit ? '#1f5f2c' : '#7a2e2a'; g.strokeStyle = 'rgba(255,252,238,.85)'; g.lineWidth = 7; g.beginPath(); g.arc(G.ring.x, G.ring.y, 30, 0, 7); g.stroke(); g.strokeStyle = c; g.lineWidth = 3.4; g.stroke(); }
  for (const f of G.fades) A.shade(g, f, 1 - f.f / .16, now, v, save.set.edge);
  for (const s of covers()) A.shade(g, s, 1, now, v, save.set.edge);
  if (G.mode === 'dark' || G.mode === 'night') { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c0c12'; g.fillRect(0, 0, cv.width, cv.height); if (G.mode === 'night') { const r = cv.width * .07; A.ell(g, cv.width / 2, cv.height * .24, r, r, '#f6ecd2'); A.ell(g, cv.width / 2 + r * .45, cv.height * .24 - r * .3, r * .86, r * .86, '#0c0c12'); } }
}
let last = 0, shown = '';
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!G || playEl.hidden) return;
  update(dt); G.fades = G.fades.filter(f => (f.f += dt) < .16);
  if (G.fx && (G.fx.t += dt) > .9) { G.fx = null; G.dirty = true; }
  const on = G.guide && !G.wonAt; $('guide').hidden = !on; $('wish').hidden = on; if (on) { const x = guideText(); if (x !== shown) $('guide').textContent = shown = x; } else shown = '';
  draw(now);
}
new ResizeObserver(size).observe(cv.parentElement);
document.fonts?.ready.then(() => { if (G) G.dirty = true; });

/* ---------- Begin. Picks a table back up after an update to the page ---------- */
const hot = window.claude?.hot;
hot?.snapshot?.(() => G && G.kind === 'lot' && !G.wonAt ? {i: G.i, s: G.s, m: G.marks, l: G.lifts, st: G.startles, g: G.guide} : {});
const boot = d => {
  if (d && d.s && DATA.lots[d.i] && d.s.o.length === DATA.lots[d.i].t.o.length) { lot(d.i, {guide: !!d.g}); G.s = d.s; G.marks = d.m || []; G.lifts = d.l | 0; G.startles = d.st | 0; fresh(); G.dirty = true; chrome(); if (G.guide) replan(); }
  else if (save.night.sleep && Date.now() - save.night.sleep.at > 20000) nightScreen(); else home();
  requestAnimationFrame(frame);
};
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
if (location.protocol === 'file:') window.__shy = {   // for tests only
  get G() { return G; }, get save() { return save; }, set save(v) { save = v; }, home, room, lot, daily, nightScreen, book, list, settings, spare, study, finale, minute, get map() { return [scale, ox, oy]; }};
})();
