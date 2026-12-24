// Board facts the coach is allowed to state. Everything here is computed, never guessed.
import { Chess } from '../chess.js';
import { VAL, NAME } from './evalmath.js';

export const other = c => (c === 'w' ? 'b' : 'w');
const FILES = 'abcdefgh';
export const xy = s => [FILES.indexOf(s[0]), +s[1] - 1];
export const sq = (x, y) => (x >= 0 && x < 8 && y >= 0 && y < 8 ? FILES[x] + (y + 1) : null);
export const uciToMove = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
export const pieces = c => c.board().flat().filter(Boolean);
export const material = (c, col) => pieces(c).reduce((s, p) => s + (p.color === col ? VAL[p.type] : 0), 0);
export const balance = (c, col) => material(c, col) - material(c, other(col));

/** Same position with the other side to move, or null if that would be illegal. */
export function flip(c) {
  if (c.inCheck()) return null;
  const f = c.fen().split(' ');
  f[1] = other(f[1]); f[3] = '-';
  try { return new Chess(f.join(' ')); } catch { return null; }
}
export const withTurn = (c, col) => (c.turn() === col ? c : flip(c));

// Capture counting runs hundreds of times per explanation, so it works on the vendored
// chess.js 1.4.0 internals: the public API builds two FEN strings and a SAN for every move.
const X88 = s => (8 - +s[1]) * 16 + s.charCodeAt(0) - 97;
const cheapest = (c, to, x) => {
  const from = c.attackers(to, c.turn()).sort((a, b) => (VAL[c.get(a).type] || 99) - (VAL[c.get(b).type] || 99)), out = [];
  for (const f of from) { const m = c._moves({ square: f }).filter(q => q.to === x).sort((a, b) => (VAL[b.promotion] || 0) - (VAL[a.promotion] || 0))[0]; if (m) out.push([f, m]); if (out.length === 2) break; }
  return out;
};
function gainOn(c, to, x, type) {
  let best = 0, by = null;
  for (const [f, m] of cheapest(c, to, x)) {
    c._makeMove(m);
    const g = VAL[type] + (m.promotion ? VAL[m.promotion] - 1 : 0) - gainOn(c, to, x, m.promotion || m.piece)[0];
    c._undoMove();
    if (g > best) { best = g; by = [f, m]; }
    if (g >= VAL[type]) break;
  }
  return [best, by];
}
/** Net material the side to move wins by capturing on `to` (0 if it should not). */
export function exchange(c, to) {
  const t = c.get(to);
  if (!t || t.type === 'k') return { gain: 0 };
  const [gain, by] = gainOn(c, to, X88(to), t.type);
  return by ? { gain, move: c.moves({ verbose: true, square: by[0] }).find(q => q.to === to && q.promotion === by[1].promotion) } : { gain: 0 };
}

/** Pieces of `col` the opponent could take for a net profit right now. */
export function hanging(c, col, min = 1) {
  const o = withTurn(c, other(col));
  if (!o) return [];
  const out = [];
  for (const p of pieces(o)) {
    if (p.color !== col || p.type === 'k') continue;
    const x = exchange(o, p.square);
    if (x.gain >= min) out.push({ ...p, gain: x.gain, by: x.move, defended: o.attackers(p.square, col).length > 0 });
  }
  return out.sort((a, b) => b.gain - a.gain);
}

const DIRS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
DIRS.q = [...DIRS.b, ...DIRS.r];

/** Pins and skewers made by the sliding piece on `from`. */
export function lines(c, from) {
  const p = c.get(from), out = [];
  if (!p || !DIRS[p.type]) return out;
  const [x0, y0] = xy(from);
  for (const [dx, dy] of DIRS[p.type]) {
    let first = null;
    for (let i = 1; i < 8; i++) {
      const s = sq(x0 + dx * i, y0 + dy * i);
      if (!s) break;
      const t = c.get(s);
      if (!t) continue;
      if (t.color === p.color) break;
      if (!first) { first = { ...t, square: s }; continue; }
      const a = VAL[first.type], b = t.type === 'k' ? 99 : VAL[t.type];
      if (first.type === 'k' || a > b) { if (b >= 3 && (first.type === 'k' || a > VAL[p.type])) out.push({ kind: 'skewer', at: from, front: first, back: { ...t, square: s } }); }
      else if (b > a && b > VAL[p.type]) out.push({ kind: 'pin', front: first, back: { ...t, square: s } });
      break;
    }
  }
  return out;
}

/** A skewer only counts if the piece behind really falls once the front one steps aside. */
function skewerWorks(c, l, me) {
  if (l.front.type !== 'k') return !c.attackers(l.back.square, l.back.color).some(s => s !== l.front.square) || VAL[l.back.type] > VAL[c.get(l.at).type];
  const steps = c.moves({ verbose: true }).filter(x => x.piece === 'k');
  return steps.length > 0 && steps.every(x => { c.move(x); const g = exchange(c, l.back.square).gain; c.undo(); return g >= 2; });
}

/** What the piece on `s` attacks that it could profitably take, plus the king. */
export function threats(c, s) {
  const p = c.get(s), out = [];
  if (!p) return out;
  const mine = withTurn(c, p.color) || c;
  for (const t of pieces(c)) {
    if (t.color === p.color || !c.attackers(t.square, p.color).includes(s)) continue;
    if (t.type === 'k') { out.push({ ...t, gain: 99 }); continue; }
    const guarded = c.attackers(t.square, t.color).length > 0;
    const gain = guarded ? VAL[t.type] - VAL[p.type] : VAL[t.type];
    if (gain > 0 && (mine === c || mine.moves({ verbose: true, square: s }).some(m => m.to === t.square))) out.push({ ...t, gain });
  }
  return out.sort((a, b) => b.gain - a.gain);
}

/** Motifs created by playing `move` in `fen`. Order = most worth naming first. */
export function motifs(fen, move) {
  const c = new Chess(fen), me = c.turn(), them = other(me);
  const before = c.get(move.from) && lines(c, move.from);
  const m = c.move(move), out = [];
  if (c.isCheckmate()) {
    const k = c.findPiece({ type: 'k', color: them })[0], home = them === 'w' ? '1' : '8';
    const ks = xy(k);
    const own = [[-1, 0], [1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => sq(ks[0] + a, ks[1] + b)).filter(Boolean);
    const smother = m.piece === 'n' && own.every(s => c.get(s)?.color === them);
    const back = k[1] === home && 'rq'.includes(c.get(m.to).type) && m.to[1] === home;
    out.push({ id: smother ? 'smothered' : back ? 'backrank' : 'mate', king: k });
    return { move: m, after: c.fen(), list: out };
  }
  const th = threats(c, m.to);
  const safe = exchange(c, m.to).gain <= 0 || (c.inCheck() && !c.moves({ verbose: true }).some(x => x.to === m.to));
  if (safe && th.length >= 2 && th[1].gain >= 2) out.push({ id: 'fork', from: m.to, targets: th.slice(0, 3) });
  // Discovered attack: a friendly slider behind the moved piece now hits something.
  for (const p of pieces(c)) {
    if (p.color !== me || p.square === m.to || !DIRS[p.type]) continue;
    const was = new Chess(fen);
    for (const t of threats(c, p.square)) {
      if (t.square === m.to || was.attackers(t.square, me).includes(p.square)) continue;
      if (t.type === 'k' || t.gain >= 3) out.push({ id: t.type === 'k' ? 'discoveredcheck' : 'discovered', from: p.square, piece: p.type, targets: [t] });
    }
  }
  if (safe) for (const l of lines(c, m.to)) {
    if (before?.some(b => b.kind === l.kind && b.front.square === l.front.square)) continue;
    if (l.kind === 'skewer' && !skewerWorks(c, l, me)) continue;
    out.push({ id: l.kind, from: m.to, front: l.front, back: l.back });
  }
  // One more attacker on a piece that a different piece already pins to the king.
  if (safe && !c.inCheck()) for (const t of pieces(c)) {
    if (t.color === me || t.type === 'k' || t.type === 'p' || !c.attackers(t.square, me).includes(m.to)) continue;
    const k = c.findPiece({ type: 'k', color: them })[0], d = new Chess(c.fen()); d.remove(t.square);
    const by = d.attackers(k, me).filter(s => s !== m.to && !c.attackers(k, me).includes(s))[0];
    if (by) out.push({ id: 'pressure', from: m.to, targets: [{ ...t, gain: 2 }], by });
  }
  if (m.promotion) out.push({ id: 'promotion', to: m.to });
  if (safe && th[0] && th[0].type !== 'k') out.push({ id: 'threat', from: m.to, targets: th.slice(0, 1) });
  if (c.inCheck() && !out.some(o => o.id === 'fork' || o.id === 'discoveredcheck')) {
    // A check often does a second job: another attacker on a piece already under fire.
    const also = pieces(c).filter(t => t.color === them && !'kp'.includes(t.type) && c.attackers(t.square, me).includes(m.to) && c.attackers(t.square, me).length > 1).sort((a, b) => VAL[b.type] - VAL[a.type])[0];
    out.push({ id: 'check', from: m.to, also });
  }
  // Trapped: an attacked enemy piece with no safe square.
  for (const h of hanging(c, them, 2)) {
    if (h.type === 'p' || !c.attackers(h.square, me).length) continue;
    const esc = c.moves({ verbose: true, square: h.square });
    if (c.inCheck()) continue;
    const ok = esc.some(x => { c.move(x); const lost = exchange(c, x.to).gain - (x.captured ? VAL[x.captured] : 0); c.undo(); return lost < 1; });
    if (!ok && !c.attackers(h.square, them).length) out.push({ id: 'trapped', target: h });
  }
  const score = o => ({ promotion: 9, discoveredcheck: 7, check: 0.5, pressure: 2.6 })[o.id] ?? (
    o.id === 'fork' ? Math.min(10, o.targets[1].gain) + 1 : o.id === 'pin' ? (o.back.type === 'k' && VAL[o.front.type] > VAL[m.piece] ? VAL[o.front.type] + 3 : 2)
    : o.id === 'skewer' ? VAL[o.back.type] + 2 : o.id === 'trapped' ? VAL[o.target.type] : o.id === 'discovered' ? Math.min(9, o.targets[0].gain) : o.targets[0].gain * 0.5);
  out.sort((a, b) => score(b) - score(a));
  return { move: m, after: c.fen(), list: out };
}

/**
 * Play a line of UCI moves. `swing` is the material `col` has gained by `at`, the earliest
 * quiet point from which the gain is kept for the rest of the line, and `count` is how far
 * ahead (or behind) `col` really is there. Half-finished exchanges are never counted.
 */
export function playLine(fen, ucis, max = 8) {
  const c = new Chess(fen), col = c.turn(), start = balance(c, col), moves = [], quiet = [];
  for (const u of ucis.slice(0, max)) { try { moves.push(c.move(uciToMove(u))); } catch { break; } }
  const d = new Chess(fen);
  moves.forEach((m, i) => {
    d.move(m);
    const next = moves[i + 1];
    const settled = next ? !next.captured : !d.isGameOver() ? !hanging(d, other(d.turn()), 1).length || !m.captured && !d.inCheck() && !hangingNow(d) : true;
    if (settled) quiet.push({ at: i + 1, v: balance(d, col) - start });
  });
  let swing = 0, at = 0;
  if (quiet.length) {
    swing = quiet.at(-1).v;
    // Earliest point that already shows the final count and never drops below it afterwards.
    for (let i = quiet.length - 1; i >= 0 && (swing > 0 ? quiet[i].v >= swing : quiet[i].v === swing); i--) if (quiet[i].v === swing) at = quiet[i].at;
  }
  return { moves, swing, at, count: start + swing, mate: c.isCheckmate(), end: c.fen(), side: col };
}
const hangingNow = c => pieces(c).some(p => p.color !== c.turn() && exchange(c, p.square).gain >= 1);

/** A checkmate the opponent would play at once if it were their turn. */
export function mateThreat(c, me) {
  const o = withTurn(c, other(me));
  return o ? o.moves({ verbose: true }).find(m => m.san.endsWith('#')) || null : null;
}

export function phase(c) {
  const heavy = pieces(c).reduce((s, p) => s + ('nb'.includes(p.type) ? 3 : p.type === 'r' ? 5 : p.type === 'q' ? 9 : 0), 0);
  return heavy <= 26 ? 'endgame' : c.moveNumber() <= 10 && heavy > 48 ? 'opening' : 'middlegame';
}
export const undeveloped = (c, col) => {
  const r = col === 'w' ? '1' : '8';
  return [['b', 'n'], ['c', 'b'], ['f', 'b'], ['g', 'n']].filter(([f, t]) => { const p = c.get(f + r); return p && p.type === t && p.color === col; }).map(([f]) => f + r);
};
const joiner = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
export const say = { list: joiner, piece: p => `${NAME[p.type]} on ${p.square}`, the: p => `the ${NAME[p.type]} on ${p.square}` };

/** Give a material amount a name a beginner can picture. */
export const worth = n => {
  n = Math.abs(Math.round(n));
  return n >= 9 ? 'a queen' : n >= 7 ? 'far more than a rook' : n >= 5 ? 'a rook' : n >= 3 ? 'a whole piece' : n === 2 ? 'a rook for a smaller piece, or two pawns' : 'a pawn';
};

const fileOpen = (c, f, col) => !pieces(c).some(p => p.type === 'p' && p.color === col && p.square[0] === f);
/** No enemy pawn can block or take this pawn on its way up. */
export function passed(c, s, col) {
  const [x, y] = xy(s), up = col === 'w' ? 1 : -1;
  return !pieces(c).some(p => { if (p.type !== 'p' || p.color === col) return false; const [a, b] = xy(p.square); return Math.abs(a - x) <= 1 && (b - y) * up > 0; });
}
const reach = (c, s, col) => { const o = withTurn(c, col); return o ? o.moves({ square: s, verbose: true }).length : 0; };

/**
 * What a quiet move does, as plain facts read off the board, most telling first.
 * Each entry is { id, ... } with the squares involved. The coach turns them into words.
 */
export function purposes(fen, move) {
  const b = new Chess(fen), me = b.turn(), them = other(me), c = new Chess(fen), m = c.move(move), out = [];
  if (c.isGameOver()) return out;
  const n = b.moveNumber(), ph = phase(b), und = undeveloped(b, me);
  const mt = !c.inCheck() && mateThreat(c, them), had = mateThreat(b, them);
  if (mt && !had) out.push({ id: 'matethreat', san: mt.san, from: mt.from, to: mt.to });
  // Something now has more attackers than defenders.
  if (!c.inCheck()) for (const p of pieces(c)) if (p.color === them && p.type !== 'k' && c.attackers(p.square, me).includes(m.to)) {
    const w = b.attackers(p.square, me).length, a = c.attackers(p.square, me).length, d = c.attackers(p.square, them).length;
    if (a >= 2 && a > d && a > w && exchange(withTurn(c, me) || c, p.square).gain >= 1) { out.push({ id: 'outnumbers', type: p.type, square: p.square, a, d }); break; }
  }
  if (m.san.startsWith('O-O')) out.push({ id: 'castle' });
  if (m.piece === 'p' && passed(c, m.to, me)) out.push({ id: passed(b, m.from, me) ? 'pushpasser' : 'makepasser', steps: me === 'w' ? 8 - +m.to[1] : +m.to[1] - 1 });
  // A pawn or piece of ours that was short of defenders and now has enough.
  const loose = hanging(b, me, 1).filter(h => h.square !== m.from), still = hanging(c, me, 1).map(h => h.square), held = loose.find(h => !still.includes(h.square) && c.get(h.square)?.color === me);
  if (held && m.captured && held.by.from === m.to) out.push({ id: 'removes', type: held.type, square: held.square });
  else if (held && !m.captured) out.push({ id: 'guards', type: held.type, square: held.square, by: held.by.from });
  if (hanging(b, me, 1).some(h => h.square === m.from) && !still.includes(m.to)) out.push({ id: 'escapes', type: m.piece, square: m.from });
  if (m.piece === 'p') {
    const hit = pieces(c).filter(p => p.color === them && c.attackers(p.square, me).includes(m.to));
    const big = hit.find(p => !'pk'.includes(p.type)); if (big) out.push({ id: 'kicks', type: big.type, square: big.square });
    const pawn = hit.find(p => p.type === 'p'); if (pawn) out.push({ id: 'break', square: pawn.square });
  }
  if (m.piece === 'n' && (me === 'w' ? +m.to[1] >= 4 : +m.to[1] <= 5)) {
    const [x, y] = xy(m.to), up = me === 'w' ? 1 : -1, chased = pieces(c).some(p => { if (p.type !== 'p' || p.color === me) return false; const [a, d] = xy(p.square); return Math.abs(a - x) === 1 && (d - y) * up > 0; });
    if (!chased && c.attackers(m.to, me).some(s => c.get(s).type === 'p')) out.push({ id: 'outpost' });
  }
  if (und.includes(m.from) && n <= 20) out.push({ id: 'develops' });
  const bare = !m.captured && pieces(c).find(p => p.color === them && p.type === 'p' && !out.some(o => o.square === p.square) && c.attackers(p.square, me).includes(m.to) && !b.attackers(p.square, me).includes(m.from) && !c.attackers(p.square, them).length);
  if (bare) out.push({ id: 'hits', type: 'p', square: bare.square });
  if (m.piece === 'n' && ['d4', 'e4', 'd5', 'e5'].includes(m.to) && !out.some(o => o.id === 'outpost')) out.push({ id: 'central' });
  if (m.piece === 'r' && m.from[0] !== m.to[0] && fileOpen(c, m.to[0], me) && !(fileOpen(b, m.from[0], me))) out.push({ id: 'openfile', half: !fileOpen(c, m.to[0], them) });
  if (m.piece === 'k' && ph === 'endgame' && !b.inCheck()) {
    const mid = s => { const [x, y] = xy(s); return Math.max(Math.abs(3.5 - x), Math.abs(3.5 - y)); }; if (mid(m.to) < mid(m.from)) out.push({ id: 'activeking' });
  }
  // One more attacker on something already under fire.
  for (const p of pieces(c)) if (p.color === them && p.type !== 'k' && !out.some(o => o.square === p.square)) {
    const was = b.attackers(p.square, me), now = c.attackers(p.square, me); if (now.includes(m.to) && !was.includes(m.from) && now.length > c.attackers(p.square, them).length - 1 && now.length >= 2) { out.push({ id: 'aims', type: p.type, square: p.square, n: now.length }); break; }
  }
  // A piece behind the moved one that suddenly sees much more of the board.
  if (!b.inCheck() && !c.inCheck()) for (const p of pieces(c)) if (p.color === me && 'brq'.includes(p.type) && p.square !== m.to && b.get(p.square)?.type === p.type) {
    const g = reach(c, p.square, me) - reach(b, p.square, me); if (g >= 3) { out.push({ id: 'opens', type: p.type, square: p.square, g }); break; }
  }
  if (m.piece === 'p' && n <= 12 && 'cdef'.includes(m.to[0]) && '45'.includes(m.to[1])) out.push({ id: 'centre' });
  if (!b.inCheck() && !c.inCheck() && 'nbrq'.includes(m.piece)) { const a = reach(b, m.from, me), d = reach(c, m.to, me); if (d >= a + 3) out.push({ id: 'freer', type: m.piece, was: a, now: d }); }
  return out;
}

/**
 * Compare where two lines lead, for `me`. Only differences you can point at on the board.
 */
export function contrast(fenA, fenB, me) {
  const a = new Chess(fenA), b = new Chess(fenB), them = other(me), out = [];
  const runners = (c, col) => pieces(c).filter(p => p.type === 'p' && p.color === col && passed(c, p.square, col));
  const doubled = (c, col) => { const f = {}; pieces(c).forEach(p => { if (p.type === 'p' && p.color === col) f[p.square[0]] = (f[p.square[0]] || 0) + 1; }); return Object.keys(f).filter(k => f[k] > 1); };
  const cover = (c, col) => { const k = c.findPiece({ type: 'k', color: col })[0], [x, y] = xy(k), up = col === 'w' ? 1 : -1; return [-1, 0, 1].filter(d => [1, 2].some(e => { const s = sq(x + d, y + up * e); const p = s && c.get(s); return p && p.type === 'p' && p.color === col; })).length; };
  const queens = c => pieces(c).some(p => p.type === 'q' && p.color === them);
  const castled = c => { const k = c.findPiece({ type: 'k', color: me })[0]; return 'gcb'.includes(k[0]) && k[1] === (me === 'w' ? '1' : '8') || k[0] === 'h' && k[1] === (me === 'w' ? '1' : '8'); };
  const free = (c, col) => { const o = withTurn(c, col); return o ? o.moves().length : null; };
  const far = (p, col) => (col === 'w' ? +p.square[1] >= 4 : +p.square[1] <= 5);
  const ra = runners(a, them), rb = runners(b, them), ma = runners(a, me), mb = runners(b, me);
  const np = ra.find(p => far(p, them) && !rb.some(q => q.square[0] === p.square[0])); if (np) out.push({ id: 'theirpasser', square: np.square });
  const nm = mb.find(p => far(p, me) && !ma.some(q => q.square[0] === p.square[0])); if (nm) out.push({ id: 'mypasser', square: nm.square });
  if (castled(b) && !castled(a) && phase(a) !== 'endgame') out.push({ id: 'uncastled' });
  if (queens(a) && phase(a) !== 'endgame' && cover(a, me) < cover(b, me) && cover(a, me) <= 1) out.push({ id: 'openking', square: a.findPiece({ type: 'k', color: me })[0], n: cover(a, me) });
  const ua = undeveloped(a, me).length, ub = undeveloped(b, me).length; if (ua > ub && phase(a) !== 'endgame') out.push({ id: 'behind', n: ua, m: ub });
  const da = doubled(a, me), db = doubled(b, me); if (da.length > db.length) out.push({ id: 'doubled', file: da.find(f => !db.includes(f)) });
  const fa = free(a, me), fb = free(b, me), ta = free(a, them), tb = free(b, them);
  if (fa !== null && fb !== null && ta !== null && tb !== null && fa < ta && fb - tb - (fa - ta) >= 8) out.push({ id: 'cramped', me: fa, them: ta, me2: fb, them2: tb });
  return out;
}
