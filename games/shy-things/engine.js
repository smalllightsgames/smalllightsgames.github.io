/* Shy Things: the rules. No drawing here. Runs in the page and in the solver.
   Table units: 360 wide, 500 tall. An object is a point with a radius of 20. */
(function (root) {
'use strict';
const W = 360, H = 500, R = 20, TOUCH = 42, STRIKE = 4, GOSSIP = 5;

/* What each kind of object does. gait = step length on each beat, repeating. */
const KINDS = {
  c: {name: 'teacup',      gait: [18, 18, 0, 28]},
  p: {name: 'pepper pot',  gait: [20]},
  m: {name: 'matchbox',    gait: [0]},
  f: {name: 'fork',        gait: [26, 12]},
  k: {name: 'key',         gait: [24]},
  o: {name: 'portrait',    gait: [0]},
  g: {name: 'glove',       gait: [0]},
  s: {name: 'cotton reel', gait: [20]},
  t: {name: 'thimble',     gait: [15]}
};

const d2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
const dist = (a, b) => Math.sqrt(d2(a, b));
const angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };

/* State: o = objects {k kind, h habit, x, y, dir, lit, n steps taken}, order = who moved last (newest first),
   walk = the last finished walk by someone, wb = who made it, cat = who the cat is watching (-1 nobody) */
function make(t) {
  return {
    o: t.o.map(a => ({k: a[0], h: a[0], x: a[1], y: a[2], dir: a[3] || 0, lit: !!a[4], n: 0})),
    order: [], walk: [], wb: -1, cat: -1
  };
}
const clone = s => ({o: s.o.map(o => ({k: o.k, h: o.h, x: o.x, y: o.y, dir: o.dir, lit: o.lit, n: o.n})), order: s.order.slice(), walk: s.walk, wb: s.wb, cat: s.cat});

/* ---------- Being seen ---------- */
function litBy(s, f, i) {                 // does flame f reach object i?
  const F = s.o[f], O = s.o[i], e = d2(F, O), a = Math.atan2(O.y - F.y, O.x - F.x);
  for (let b = 0; b < s.o.length; b++) {
    if (b === f || b === i) continue;
    const B = s.o[b], d = d2(F, B);
    if (d >= e) continue;
    if (angDiff(Math.atan2(B.y - F.y, B.x - F.x), a) < Math.asin(Math.min(1, R / Math.sqrt(d)))) return false;
  }
  return true;
}
function staredAt(s, p, i) {              // does portrait p's stare land on object i?
  const P = s.o[p], O = s.o[i], a = P.dir * Math.PI / 4, cx = Math.cos(a), cy = Math.sin(a);
  const f = (O.x - P.x) * cx + (O.y - P.y) * cy, l = (O.y - P.y) * cx - (O.x - P.x) * cy;
  if (f <= 0 || Math.abs(l) >= 24) return false;
  for (let b = 0; b < s.o.length; b++) {
    if (b === p || b === i) continue;
    const B = s.o[b], g = (B.x - P.x) * cx + (B.y - P.y) * cy, m = (B.y - P.y) * cx - (B.x - P.x) * cy;
    if (g > 0 && g < f && Math.abs(m) < 24 && Math.abs(m - l) < 26) return false;
  }
  return true;
}
/* Who can see object i when your thumb is over it? null, or {by: 'flame'|'portrait'|'cat', who} */
function watcher(s, i, t) {
  if (t.cat && s.cat === i) return {by: 'cat', who: -1};
  for (let j = 0; j < s.o.length; j++) {
    if (j === i) continue;
    if (s.o[j].lit && litBy(s, j, i)) return {by: 'flame', who: j};
    if (s.o[j].k === 'o' && staredAt(s, j, i)) return {by: 'portrait', who: j};
  }
  return null;
}

/* ---------- Moving ---------- */
function advance(s, i, dx, dy, len, t) {  // walk in a straight line until something is in the way
  const o = s.o[i], d = Math.sqrt(dx * dx + dy * dy);
  if (!d || len <= 0) return 0;
  const ux = dx / d, uy = dy / d, x0 = t.mirror ? t.mirror + 26 : 26;
  let x = o.x, y = o.y, gone = 0;
  while (gone < len) {
    const step = Math.min(1, len - gone), nx = x + ux * step, ny = y + uy * step;
    if (nx < x0 && nx < x || nx > W - 26 && nx > x || ny < 34 && ny < y || ny > H - 30 && ny > y) break;
    let hit = false;
    for (let j = 0; j < s.o.length; j++) {
      if (j === i) continue;
      const q = s.o[j], e = (nx - q.x) * (nx - q.x) + (ny - q.y) * (ny - q.y);
      if (e < TOUCH * TOUCH && e < (x - q.x) * (x - q.x) + (y - q.y) * (y - q.y)) { hit = true; break; }
    }
    if (hit) break;
    x = nx; y = ny; gone += step;
  }
  if (gone < 3) return 0;
  o.x = x; o.y = y; o.n++;
  return gone;
}
function nearest(s, i) {
  let best = -1, bd = 1e9;
  for (let j = 0; j < s.o.length; j++) if (j !== i) { const d = d2(s.o[i], s.o[j]); if (d < bd - 1e-6) { bd = d; best = j; } }
  return best;
}
/* One beat in the dark for object i. b = which beat of this hold. Returns what happened:
   'step' 'bump' 'rest' 'still' 'turn' 'rattle' 'light' 'out' */
function beat(s, i, b, t) {
  const o = s.o[i], gait = KINDS[o.h].gait, len = gait[b % gait.length];
  const moved = () => { const k = s.order.indexOf(i); if (k !== 0) { if (k > 0) s.order.splice(k, 1); s.order.unshift(i); } return 'step'; };
  switch (o.h) {
    case 'c': {                            // towards the nearest flame
      let f = -1, bd = 1e9;
      for (let j = 0; j < s.o.length; j++) if (j !== i && s.o[j].lit) { const d = d2(o, s.o[j]); if (d < bd) { bd = d; f = j; } }
      if (f < 0) return 'still';
      if (!len) return 'rest';
      return advance(s, i, s.o[f].x - o.x, s.o[f].y - o.y, len, t) ? moved() : 'bump';
    }
    case 'p': {                            // away from whatever is nearest
      const j = nearest(s, i); if (j < 0) return 'still';
      return advance(s, i, o.x - s.o[j].x, o.y - s.o[j].y, len, t) ? moved() : 'bump';
    }
    case 't': {                            // to whatever is nearest
      const j = nearest(s, i); if (j < 0) return 'still';
      return advance(s, i, s.o[j].x - o.x, s.o[j].y - o.y, len, t) ? moved() : 'bump';
    }
    case 'f': {                            // after whatever moved last
      const j = s.order.find(q => q !== i); if (j === undefined) return 'still';
      return advance(s, i, s.o[j].x - o.x, s.o[j].y - o.y, len, t) ? moved() : 'bump';
    }
    case 'k': {                            // straight ahead; turns right when it bumps
      const a = o.dir * Math.PI / 4;
      if (advance(s, i, Math.cos(a), Math.sin(a), len, t)) return moved();
      o.dir = (o.dir + 2) % 8; return 'bump';
    }
    case 's': {                            // round whatever is nearest, clockwise
      const j = nearest(s, i); if (j < 0) return 'still';
      const c = s.o[j], r = dist(o, c), a = Math.atan2(o.y - c.y, o.x - c.x) + len / r;
      const nx = c.x + Math.cos(a) * r, ny = c.y + Math.sin(a) * r, g = Math.hypot(nx - o.x, ny - o.y);
      return advance(s, i, nx - o.x, ny - o.y, g, t) ? moved() : 'bump';
    }
    case 'g': {                            // repeats the last walk it saw
      if (!s.walk.length || s.wb === i || b >= s.walk.length) return 'still';
      const v = s.walk[b], g = Math.hypot(v[0], v[1]);
      if (g < 1) return 'rest';
      return advance(s, i, v[0], v[1], g, t) ? moved() : 'bump';
    }
    case 'o':                              // turns its head a notch
      o.dir = (o.dir + 1) % 8; return 'turn';
    case 'm':                              // four beats, then it lights or goes out
      if (b < STRIKE - 1) return 'rattle';
      if (b >= STRIKE) return 'still';
      o.lit = !o.lit; return o.lit ? 'light' : 'out';
  }
  return 'still';
}

/* A hold: hide object i for a while. Keeps the record the glove and the cat need. */
function openHold(s, i) { return {i, b: 0, vec: [], any: false}; }
function holdBeat(s, h, t) {
  const o = s.o[h.i], x = o.x, y = o.y, r = beat(s, h.i, h.b, t);
  h.vec.push([o.x - x, o.y - y]); if (r === 'step') h.any = true;
  h.b++; return r;
}
function closeHold(s, h) {
  if (!h.any) return;
  if (s.o[h.i].h !== 'g') { s.walk = h.vec; s.wb = h.i; }
  s.cat = h.i;
}
const canGossip = o => o.k !== 'o';
function swapHabits(s, i, j) { const a = s.o[i].h; s.o[i].h = s.o[j].h; s.o[j].h = a; s.o[i].n++; s.o[j].n++; }

/* ---------- Wishes ---------- */
function wishOne(s, w, t) {
  const o = s.o[w[1]];
  switch (w[0]) {
    case 'near': return dist(o, s.o[w[2]]) <= 60;
    case 'warm': return s.o.some((f, j) => j !== w[1] && f.lit && dist(o, f) <= (t.warm || 150));
    case 'by': return s.o[w[2]].lit && dist(o, s.o[w[2]]) <= (t.warm || 150);
    case 'dark': return s.o.some(f => f.lit) && !s.o.some((f, j) => f.lit && (j === w[1] || litBy(s, j, w[1])));
    case 'spot': return dist(o, {x: t.spot[0], y: t.spot[1]}) <= 27;
    case 'alone': { for (let j = 0; j < s.o.length; j++) if (j !== w[1] && dist(o, s.o[j]) < w[2]) return false; return true; }
    case 'seen': return s.o.some((p, j) => p.k === 'o' && j !== w[1] && staredAt(s, j, w[1]));
    case 'lit': return o.lit;
  }
  return false;
}
const granted = (s, t) => t.wish.every(w => wishOne(s, w, t));

/* ---------- Solver: fewest lifts, assuming nothing gets seen ---------- */
function key(s, t, glove) {
  let k = '';
  for (const o of s.o) k += Math.round(o.x / 5) + ',' + Math.round(o.y / 5) + (o.k === 'o' || o.h === 'k' ? 'd' + o.dir : '') + (o.lit ? 'L' : '') + (t.gossip ? o.h : '') + ';';
  k += s.order.slice(0, 2).join('') + (t.cat ? 'c' + s.cat : '');
  if (glove) { let x = 0, y = 0; for (const v of s.walk) { x += v[0]; y += v[1]; } k += 'w' + s.walk.length + ',' + Math.round(x / 5) + ',' + Math.round(y / 5); }
  return k;
}
/* returns {par, ways, path:[[i, beats] or [i, j, 'swap']]} or null */
function solve(t, maxLifts, opt = {}) {
  const maxBeats = opt.beats || 12, cap = opt.cap || 60000, glove = t.o.some(a => a[0] === 'g');
  const start = opt.start ? clone(opt.start) : make(t); if (granted(start, t)) return null;
  let layer = [{s: start, path: null}], seen = new Set([key(start, t, glove)]), nodes = 0;
  for (let lift = 1; lift <= maxLifts; lift++) {
    const next = [], wins = [];
    for (const nd of layer) {
      for (let i = 0; i < start.o.length; i++) {
        if (watcher(nd.s, i, t)) continue;
        const s = clone(nd.s), h = openHold(s, i);
        let idle = 0;
        for (let b = 0; b < maxBeats; b++) {
          if (watcher(s, i, t)) break;     // walked into view of a flame or a stare
          const r = holdBeat(s, h, t);
          if (r === 'still' || r === 'bump' && s.o[i].h !== 'k') { if (++idle > 1 || r === 'still') break; continue; }
          idle = 0;
          if (r === 'rest' || r === 'rattle') continue;
          const c = clone(s); closeHold(c, h);
          if (granted(c, t)) { wins.push({up: nd, a: [i, b + 1]}); continue; }
          if (lift === maxLifts) continue;
          const k = key(c, t, glove); if (seen.has(k)) continue;
          seen.add(k); next.push({s: c, up: nd, a: [i, b + 1]});
          if (++nodes > cap) return null;
        }
      }
      if (t.gossip && lift < maxLifts) for (let i = 0; i < start.o.length; i++) for (let j = i + 1; j < start.o.length; j++) {
        const a = nd.s.o[i], b = nd.s.o[j];
        if (!canGossip(a) || !canGossip(b) || a.h === b.h || dist(a, b) > 78 || watcher(nd.s, i, t) || watcher(nd.s, j, t)) continue;
        const c = clone(nd.s); swapHabits(c, i, j);
        const k = key(c, t, glove); if (seen.has(k)) continue;
        seen.add(k); next.push({s: c, up: nd, a: [i, j, 'swap']});
      }
    }
    if (wins.length) {
      const trace = w => { const p = []; for (let n = w; n && n.a; n = n.up) p.unshift(n.a); return p; };
      const paths = wins.map(trace);
      /* prefer the way with the most room for error: the most neighbours that also work */
      const id = p => p.map(a => a.join('.')).join('|'), all = new Set(paths.map(id));
      let best = paths[0], bs = -1;
      for (const p of paths) {
        let sc = 0; const l = p[p.length - 1];
        for (const dn of [-2, -1, 1, 2]) if (all.has(id([...p.slice(0, -1), [l[0], l[1] + dn]]))) sc += 2;
        const beats = p.reduce((q, a) => q + (a[2] ? 5 : a[1]), 0); sc -= beats * .05;
        if (sc > bs) { bs = sc; best = p; }
      }
      return {par: lift, ways: paths.length, path: best, slack: bs, nodes};
    }
    layer = next;
  }
  return null;
}
/* Plays a path and returns the states after each lift */
function replay(t, path) {
  const s = make(t), out = [clone(s)];
  for (const a of path) {
    if (a[2]) swapHabits(s, a[0], a[1]);
    else { const h = openHold(s, a[0]); for (let b = 0; b < a[1]; b++) { if (watcher(s, a[0], t)) return null; holdBeat(s, h, t); } closeHold(s, h); }
    out.push(clone(s));
  }
  return out;
}

/* ---------- Night: everyone moves at once, for 40 beats ---------- */
function night(t, beats = 40, onBeat) {
  const s = make(t), b = s.o.map(() => 0), trail = s.o.map(o => [[o.x, o.y]]), log = [];
  let vec = s.o.map(() => []);
  for (let n = 0; n < beats; n++) {
    const seen = s.o.map((o, i) => watcher(s, i, t));
    for (let i = 0; i < s.o.length; i++) {
      if (seen[i]) continue;
      const o = s.o[i], x = o.x, y = o.y;
      const r = beat(s, i, b[i] % (o.h === 'm' ? 8 : 1e9), t); b[i]++;
      if (r === 'step') { trail[i].push([o.x, o.y]); vec[i].push([o.x - x, o.y - y]); if (o.h !== 'g') { s.walk = vec[i].slice(-12); s.wb = i; } }
      if (r === 'light' || r === 'out') log.push([n, i, r]);
    }
    if (onBeat) onBeat(s, n);
  }
  return {s, trail, log};
}

const api = {W, H, R, TOUCH, STRIKE, GOSSIP, KINDS, make, clone, dist, litBy, staredAt, watcher, beat, openHold, holdBeat, closeHold, canGossip, swapHabits, granted, wishOne, solve, replay, night, nearest, key};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Shy = api;
})(typeof self !== 'undefined' ? self : this);
