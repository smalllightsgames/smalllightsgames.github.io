/* Dungeon Janitor: the guided first nights. One instruction at a time, an arrow on the exact spot, and nothing else to press by mistake. */
(function () {
  const DJ = globalThis.DJ, $ = (id) => document.getElementById(id), hyp = Math.hypot;
  DJ.TRAINING_SEED = 24;
  const PARTS = ['hNight', 'gClean', 'gSus', 'party', 'cVault', 'cScrap', 'orders', 'pail', 'cSack', 'bBell', 'bPlans', 'bDash', 'bUse', 'bSlop', 'bMop'];
  const ARROW = '<svg viewBox="0 0 64 80"><path d="M20 4h24a4 4 0 0 1 4 4v28h10a4 4 0 0 1 3 6.500L35 76a4 4 0 0 1-6 0L3 42.500A4 4 0 0 1 6 36h10V8a4 4 0 0 1 4-4z"/></svg>';
  // ui: live access to the game, handed over by ui.js
  DJ.makeGuide = (ui) => {
    let steps = [], i = -1, shown = new Set(), t = 0, held = null, wasT = null, layer = null, el = {};
    const build = () => { if (layer) return; layer = document.createElement('div'); layer.id = 'guide'; layer.hidden = true; layer.innerHTML = `<div id="gHole"></div><div id="gArrow">${ARROW}</div><b id="gWord"></b><div id="gThumb"><i></i></div><div id="coach" role="status" aria-live="polite"><em></em><p></p><div class="row"><button class="btn jam" id="gOk">Got it</button><button id="gSkip">Skip the lesson</button></div></div>`; document.body.append(layer); for (const k of ['gHole', 'gArrow', 'gWord', 'gThumb', 'coach', 'gOk', 'gSkip']) el[k] = $(k); el.word = el.gWord; el.no = el.coach.querySelector('em'); el.txt = el.coach.querySelector('p'); el.gOk.onclick = () => { ui.click(); next(); }; el.gSkip.onclick = () => { ui.click(); finish(true); }; };
    const S = () => ui.sim, R = () => ui.sim.run, J = () => ui.sim.j, L = () => ui.sim.lesson, touch = () => ui.touch, dist = (x, z) => hyp(J().x - x, J().z - z), mid = (a) => [a[0] + 0.5, a[1] + 0.5];
    const patch = (x0, z0, x1, z1) => { const s = S(), q = DJ.S, G = s.GW, c = []; let b = null, bd = 1e9; for (let z = Math.max(0, z0 * q); z < Math.min(s.GH, z1 * q); z++) for (let x = Math.max(0, x0 * q); x < Math.min(G, x1 * q); x++) { if (s.ma[z * G + x] < 0.12) continue; const X = (x + 0.5) / q, Z = (z + 0.5) / q, d = dist(X, Z); c.push([X, Z]); if (d < bd) { bd = d; b = [X, Z]; } } if (!b) return null; let n = 0, sx = 0, sz = 0; for (const [X, Z] of c) if (hyp(X - b[0], Z - b[1]) < 0.7) { n++; sx += X; sz += Z; } return [sx / n, sz / n]; };
    const spill = (min = 5) => { const s = S(), m = s.map; let b = null, bd = 1e9; for (let k = 0; k < m.N; k++) { if (!s.dirty[k] || m.solid[k]) continue; const x = k % m.W, z = (k / m.W) | 0; if (s.tileMess(x, z) < min) continue; const d = dist(x + 0.5, z + 0.5); if (d < bd) { bd = d; b = [x, z]; } } return b && (patch(b[0], b[1], b[0] + 1, b[1] + 1) || mid(b)); };
    const todo = () => S().clean < 0.93 && (spill() || spill(1.2));
    const around = ([x, z]) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += S().tileMess(x + a, z + b); return n; };
    const puddle = (q) => patch(q[0] - 1, q[1] - 1, q[0] + 2, q[1] + 2) || mid(q);
    // most of a spill gone is good enough: the last smears vanish by themselves
    const wiped = (q) => { if (around(q) > 7) return false; const s = S(), n = DJ.S; for (let z = (q[1] - 1) * n; z < (q[1] + 2) * n; z++) for (let x = (q[0] - 1) * n; x < (q[0] + 2) * n; x++) if (x >= 0 && z >= 0 && x < s.GW && z < s.GH && !L().spills.some((o) => o !== q && Math.floor(x / n) === o[0] && Math.floor(z / n) === o[1])) s.ma[z * s.GW + x] = 0; s.recount(); return true; };
    const left = () => (L() ? L().spills.filter((q) => !q.done && !(q.done = wiped(q))) : []), nearest = (list) => list.slice().sort((a, b) => dist(...mid(a)) - dist(...mid(b)))[0];
    const trap = () => R().traps[0], mopAt = (p) => (p && dist(p[0], p[1]) < 0.98 ? (touch() ? { el: 'bMop', word: 'Hold', mark: p } : { at: p, word: 'Hold Space' }) : p ? { at: p, word: 'Go here' } : null), K = (t, k) => (touch() ? t : `<kbd>${k}</kbd>`), TAP = () => (touch() ? 'Tap' : 'Click');

    /* ---------- the lessons ---------- */
    const NIGHT = {
      1: [
        { say: () => (touch() ? 'You are the janitor. Drag your thumb on the left side to walk to the arrow.' : 'You are the janitor. Walk to the arrow: <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>'), to: () => ({ at: mid(L().walk), word: 'Go here' }), thumb: 1, done: () => dist(...mid(L().walk)) < 0.75 },
        { say: () => `This red stuff is jam. Probably. Walk up to it and hold ${K('<b>Mop</b>', 'Space')} until it is gone.`, show: ['bMop'], to: () => mopAt(puddle(L().spills[0])), done: () => wiped(L().spills[0]) },
        { say: () => 'Clean. Follow the arrow and mop up the rest.', show: ['gClean'], to: () => { const q = nearest(left()); return q && mopAt(puddle(q)); }, done: () => !left().length },
        { say: () => `Heroes will be here soon to rob the vault. You need a trap. ${TAP()} <b>Plans</b>.`, show: ['bPlans'], lock: 'bPlans', to: () => ({ el: 'bPlans' }), done: () => ui.plan || R().traps.length },
        { say: () => `${TAP()} <b>Pokey Plate</b>.`, lock: 'pick', to: () => ({ el: '#pTray [data-k=spikes]' }), done: () => (ui.sel && ui.sel.t === 'new') || R().traps.length, redo: () => !ui.plan && !R().traps.length && -1 },
        { say: () => `Now ${TAP().toLowerCase()} the glowing tile. Heroes will walk right over it.`, lock: 'tile', tile: () => L().trap, to: () => ({ at: mid(L().trap), y: 0, tile: 1, word: TAP() + ' here' }), done: () => R().traps.length, redo: () => (!ui.plan ? -2 : !ui.sel ? -1 : 0) },
        { say: () => `Trap set. ${TAP()} <b>Back to work</b>.`, lock: 'pDone', to: () => ({ el: 'pDone' }), done: () => !ui.plan },
        { say: () => 'Go and stand next to your trap.', to: () => ({ at: mid(L().stand), word: 'Stand here' }), done: () => dist(...mid(L().stand)) < 0.7 },
        { say: () => `Ready. ${TAP()} <b>Ring bell</b> to let the heroes in.`, show: ['bBell'], lock: 'bBell', to: () => ({ el: 'bBell' }), done: () => S().phase !== 'shift' },
        { say: () => `Here comes one. They think you are only the janitor. When their light falls on you, hold ${K('<b>Mop</b>', 'Space')} and they will not look twice.`, show: ['gSus'], ok: 1, wait: () => S().raidT > 1.7, to: () => { const h = S().heroes[0]; return h && { at: [h.x, h.z], y: 1.5, word: 'Hero' }; }, done: () => S().phase === 'done' },
        { say: () => `Hold ${K('<b>Mop</b>', 'Space')} and look innocent.`, to: () => (touch() ? { el: 'bMop', word: 'Hold' } : { at: [J().x, J().z], y: 1.5, word: 'Hold Space' }), done: () => S().res.ejected > 0 || S().phase === 'done' },
        { say: () => `Got one! Now the trap needs a reset. Stand next to it and hold ${K('<b>Fix</b>', 'E')}.`, show: ['bUse'], to: () => { const q = trap(), n = J().near; if (!q) return null; return n && n.trap && touch() ? { el: 'bUse', word: 'Hold' } : { at: [q.x + 0.5, q.z + 0.5], y: 0.5, word: n && n.trap ? 'Hold E' : 'Go here' }; }, done: () => S().phase === 'done' || !trap() || trap().cd <= 0 || !S().queue.some((q) => q.t > 1e6) },
        { say: () => `One more on the way. Hold ${K('<b>Mop</b>', 'Space')} while they look at you.`, to: () => { const h = S().heroes[0]; return h && { at: [h.x, h.z], y: 1.5, word: 'Hero' }; }, done: () => S().phase === 'done' || S().res.ejected > 1 },
        { say: () => 'That is the job: clean, set traps, act natural.', done: () => S().phase === 'done' },
      ],
      2: [
        { say: () => 'Heroes drop things when they leave in a hurry. Walk over the loot to pick it up.', to: () => { const l = nearest(S().loot.map((q) => [q.x - 0.5, q.z - 0.5])); return l && { at: mid(l), y: 0.6, word: 'Pick up' }; }, done: () => R().sack.length || !S().loot.length || (trap() && trap().brains.length) },
        { say: () => `Loot makes traps smarter. ${TAP()} <b>Plans</b>.`, show: ['bPlans'], lock: 'bPlans', to: () => ({ el: 'bPlans' }), done: () => ui.plan || !trap() || trap().brains.length || !R().sack.length },
        { say: () => `${TAP()} your trap. Its name is ${trap().name}.`, lock: 'tile', tile: () => [trap().x, trap().z], to: () => ({ at: [trap().x + 0.5, trap().z + 0.5], tile: 1, word: TAP() + ' here' }), done: () => !trap() || ui.card === trap() || trap().brains.length || !R().sack.length, redo: () => !ui.plan && -1 },
        { say: () => `${TAP()} <b>Feed</b> to give it the loot.`, lock: 'feed', to: () => ({ el: '#pCard [data-c=feed]' }), done: () => !trap() || trap().brains.length || !R().sack.length, redo: () => (!ui.plan ? -2 : ui.card !== trap() && -1) },
        { say: () => `${trap().name} just got cleverer. You can afford a second trap: pick one below, then ${TAP().toLowerCase()} a tile with footprints on it.`, enter: () => ui.closeCard(), to: () => (ui.sel ? null : { el: 'pTray', word: 'Pick one' }), show: ['bBell'], done: () => R().traps.length > 1 || !ui.plan || R().scrap < 12 },
        { say: () => `Good. ${TAP()} <b>Back to work</b>.`, to: () => ({ el: 'pDone' }), done: () => !ui.plan },
        { say: () => (todo() ? 'Mop the floors, then ring the bell. The cleaner it is, the less heroes watch out for traps.' : `Spotless. ${TAP()} <b>Ring bell</b> when you are ready.`), to: () => { const p = todo(), q = p && mopAt(p); return !q ? { el: 'bBell' } : q.el ? q : { ...q, word: 'Mop here' }; }, done: () => S().phase !== 'shift' },
        { say: () => `Two heroes tonight. Traps reset slowly on their own. Hold ${K('<b>Fix</b>', 'E')} next to one to speed it up, but not while they are looking.`, done: () => t > 9 || S().phase === 'done' },
      ],
      3: [
        { say: () => { const b = DJ.BOSSES[S().bossId]; return `<b>${b.name}</b> visits tonight. ${b.desc}`; }, ok: 1 },
        { say: () => 'One last trick. Mop up a mess: it goes into your bucket.', show: ['pail'], to: () => mopAt(spill()), done: () => J().amt > 18 || !spill() },
        { say: () => 'Now carry it here, right in front of your trap.', to: () => ({ at: mid(L().front), word: 'Go here' }), done: () => dist(...mid(L().front)) < 1.5 || J().amt < 3 },
        { say: () => `${touch() ? 'Tap <b>Slop</b>' : 'Press <kbd>Q</kbd>'} to throw it on the floor. Heroes slip, stick and burn in mess just like you would.`, show: ['bSlop'], to: () => (touch() ? { el: 'bSlop' } : { at: [J().x, J().z], y: 1.4, word: 'Press Q' }), done: () => J().act === 'slop' || J().amt < 3 },
        { say: () => 'You know everything now. Clean up, set traps in Plans, and ring the bell when you are ready. Good luck.', done: () => t > 9 || S().phase !== 'shift' },
      ],
    };
    const START = { 1: [], 2: ['gClean', 'gSus', 'party', 'cVault', 'cScrap', 'cSack', 'pail', 'bMop', 'bUse', 'bDash', 'hNight'], 3: ['gClean', 'gSus', 'party', 'cVault', 'cScrap', 'cSack', 'pail', 'bMop', 'bUse', 'bDash', 'hNight', 'bPlans', 'bBell', 'orders'] };
    const apply = () => { document.body.classList.toggle('guiding', i >= 0); for (const p of PARTS) $(p).classList.toggle('g-off', i >= 0 && !shown.has(p)); };
    const cur = () => steps[i];
    function enter() { const s = cur(); t = 0; held = null; wasT = null; for (const p of s.show || []) if (!shown.has(p)) { shown.add(p); const e = $(p); e.classList.add('g-new'); setTimeout(() => e.classList.remove('g-new'), 900); } apply(); if (s.enter) s.enter(); }
    function next() { i++; if (i >= steps.length) return finish(S().train === 3); if (i) ui.chime(); enter(); }
    function finish(all) { i = -1; steps = []; layer.hidden = true; apply(); ui.view.mark = null; if (all) { ui.taught(); S().skipLessons(); ui.refresh(); } }
    const lockEl = (s) => (s.lock === 'pick' ? '#pTray [data-k=spikes]' : s.lock === 'feed' ? '#pCard [data-c=feed]' : s.lock === 'tile' ? '#cv' : s.lock ? '#' + s.lock : null);
    const nudge = () => { el.coach.classList.remove('no'); void el.coach.offsetWidth; el.coach.classList.add('no'); };
    // while a step asks for one press, every other press is ignored
    for (const ev of ['pointerdown', 'click']) document.addEventListener(ev, (e) => { const s = cur(); if (!s || layer.hidden || e.target.closest('#coach,#bPause,#screen')) return; const q = lockEl(s); if (s.ok ? !held : !q || e.target.closest(q)) return; e.stopPropagation(); e.preventDefault(); if (ev === 'pointerdown') nudge(); }, true);

    const G = {
      start() { build(); i = -1; steps = []; layer.hidden = true; const n = S().train; if (!n || !S().lesson) { apply(); return; } steps = NIGHT[n]; shown = new Set(START[n]); next(); },
      stop() { if (!layer) return; i = -1; steps = []; layer.hidden = true; apply(); if (ui.view) ui.view.mark = null; },
      get on() { return i >= 0; },
      get paused() { return !!(cur() && cur().ok && held); },
      // is a keyboard or pad shortcut allowed right now?
      ok(a) { const s = cur(); if (!s) return true; const id = { plans: 'bPlans', bell: 'bBell', slop: 'bSlop', dash: 'bDash', close: 'pDone' }[a]; const good = (id === 'pDone' || shown.has(id)) && (!s.lock || s.lock === id) && !G.paused; if (!good) nudge(); return good; },
      trays(k) { const n = cur() ? S().train : 0; return n === 1 ? k === 'spikes' : n === 2 ? k !== 'loot' : true; },
      // near enough counts: a tap beside the glowing tile still lands on it
      tile(x, z) { const s = cur(); if (!s || !s.tile) return [x, z]; const q = s.tile(); if (Math.max(Math.abs(q[0] - x), Math.abs(q[1] - z)) <= 1) return q; nudge(); return null; },
      get only() { const s = cur(); return s && s.tile ? s.tile() : null; },
      tick(dt) {
        const s0 = cur(); if (!s0) return; const play = ui.mode === 'play'; layer.hidden = !play; if (!play) return; t += dt; let s = s0;
        if (s.ok) { if (!held && (!s.wait || s.wait())) held = true; if (s.done && s.done()) { next(); s = cur(); } } else { for (let n = 0; n < 9 && s && !s.ok && s.done && s.done(); n++) { next(); s = cur(); } const back = s && s.redo && s.redo(); if (back) { i += back; enter(); s = cur(); } } if (!s) return;
        const waiting = s.ok && !held, full = !ui.plan && !s.ok && !s.lock && S().run.night > 1 && J().amt > S().bucketMax * 0.97, dr = full && nearest(S().map.drains); el.coach.hidden = waiting;
        const say = full ? 'Your bucket is full. Stand on a drain to empty it.' : s.say(); if (say !== wasT) { wasT = say; el.txt.innerHTML = say; el.coach.classList.remove('in'); void el.coach.offsetWidth; el.coach.classList.add('in'); } const no = `${i + 1}/${steps.length}`; if (el.no.textContent !== no) el.no.textContent = no; el.gOk.hidden = !s.ok; el.coach.classList.toggle('plan', ui.plan);  if (s.tile && ui.plan) { const q = s.tile(); ui.view.panX = q[0] + 0.5; ui.view.panZ = q[1] + 0.5; } el.gThumb.hidden = !(s.thumb && touch() && !document.body.classList.contains('stick'));
        // where to point
        let to = waiting ? null : full ? { at: mid(dr), word: 'Stand here' } : s.to && s.to(); el.coach.classList.toggle('up', ui.plan && !!to && /pTray/.test(to.el || '')); let V = ui.view, W = V.w, H = V.h, box = null; if (typeof to === 'object' && to && to.el) { const e = to.el[0] === '#' ? document.querySelector(to.el) : $(to.el); if (!e || !e.offsetParent) to = null; else { if (e.scrollIntoView && /data-/.test(to.el) && t < dt * 2.5) e.scrollIntoView({ block: 'nearest', inline: 'center' }); const r = e.getBoundingClientRect(); box = [r.left, r.top, r.width, r.height]; } }
        const mk = to && (to.mark || (!(to.y > 0.4) && to.at)); V.mark = mk ? { x: mk[0], z: mk[1], sq: !!to.tile } : null;
        const A = el.gArrow; A.hidden = el.word.hidden = !to; if (to) {
          let x, y, a = 0; const bob = Math.abs(Math.sin(performance.now() / 210)) * 13;
          if (box) { x = box[0] + box[2] / 2; if (to.el === 'pTray') x = Math.min(x, W / 2); const up = box[1] < 170; y = up ? box[1] + box[3] + 12 + bob : box[1] - 12 - bob; a = up ? 180 : 0; x = Math.max(34, Math.min(W - 34, x)); }
          else { const p = V.screen(to.at[0], to.y || 0, to.at[1]); x = p[0]; y = p[1] - 16 - bob; if (ui.plan && y < 116) { y = p[1] + 34 + bob; a = 180; } const c = el.coach.getBoundingClientRect(), low = c.top > H / 2, top = ui.plan ? (a ? 0 : 90) : low || !c.height ? 150 : c.bottom + 124, bot = low && !ui.plan ? c.top - 20 : H - 48, m = 48, cx = Math.max(m, Math.min(W - m, x)), cy = Math.max(top, Math.min(bot, y)); if (Math.abs(cx - x) > 2 || (y < top - 14 && !ui.plan) || y > bot + 2) { a = (Math.atan2(p[1] - cy, p[0] - cx) * 180) / Math.PI - 90; x = cx; y = cy; } }
          A.style.transform = `translate(${x}px,${y}px) rotate(${a}deg)`; const w = to.word || TAP(); if (el.word.textContent !== w) el.word.textContent = w; const ra = (a * Math.PI) / 180, lw = el.word.offsetWidth / 2 + 6, q = el.coach.getBoundingClientRect(), lx = Math.max(lw, Math.min(W - lw, x + Math.sin(ra) * 103)); let ly = Math.max(18, Math.min(H - 18, y - Math.cos(ra) * 103)); if (q.height && lx + lw > q.left && lx - lw < q.right && ly + 18 > q.top && ly - 18 < q.bottom + 8) ly = q.top > H / 2 ? q.top - 24 : q.bottom + 28; el.word.style.transform = `translate(-50%,-50%) translate(${lx}px,${ly}px)`;
        }
        // a spotlight on the one thing to press
        const hole = s.lock && to ? box || (() => { const c = V.screen(to.at[0], 0, to.at[1]), e = V.screen(to.at[0] + 0.62, 0, to.at[1]), r = Math.abs(e[0] - c[0]) + 6; return [c[0] - r, c[1] - r, r * 2, r * 2]; })() : null; el.gHole.hidden = !hole; if (hole) { const q = box ? 8 : 0; Object.assign(el.gHole.style, { left: hole[0] - q + 'px', top: hole[1] - q + 'px', width: hole[2] + q * 2 + 'px', height: hole[3] + q * 2 + 'px', borderRadius: box ? '18px' : '50%' }); }
      },
    };
    return G;
  };
})();
