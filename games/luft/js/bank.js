// The puzzle bank: 25,452 puzzles from real games, split into files of 100 rating points.
import { Chess } from './chess.js';
import { S } from './store.js';
import { uciToMove } from './core/tactics.js';
export const THEMES = {
  hp: ['Free pieces', 0], m1: ['Checkmate in one', 0], br: ['Back-rank mate', 400], m2: ['Checkmate in two', 500], fk: ['Forks', 550], pn: ['Pins', 600], sk: ['Skewers', 700], da: ['Discovered attacks', 700], tp: ['Trapped pieces', 800], ka: ['Attacking the king', 800],
  op: ['In the opening', 600], eg: ['Endgames', 500], cd: ['Take the defender', 900], df: ['Deflection', 900], at: ['Attraction', 1000], sm: ['Smothered mate', 900], dc: ['Double check', 1000], m3: ['Checkmate in three', 1000], sc: ['Sacrifices', 1200], ap: ['Advanced pawns', 1000], dm: ['Defence', 1100], iz: ['In-between moves', 1300], cl: ['Clearance', 1500], if: ['Interference', 1600], xr: ['X-ray', 1600], qm: ['Quiet moves', 1400], zz: ['Zugzwang', 1500], m4: ['Checkmate in four', 1700], re: ['Rook endings', 1000], pe: ['Pawn endings', 900] };
export const themeName = c => THEMES[c]?.[0];
const files = new Map();
const file = b => { if (!files.has(b)) files.set(b, fetch(`data/puzzles/p${String(b).padStart(4, '0')}.json`).then(r => { if (!r.ok) throw new Error('puzzles'); return r.json(); }).catch(e => { files.delete(b); throw e; })); return files.get(b); };
const LO = 400, HI = 2600, clampBand = r => Math.max(LO, Math.min(HI, Math.floor(r / 100) * 100));
export const prefetch = r => file(clampBand(r)).catch(() => {});
/** Turn a stored line into a puzzle. The first move belongs to the opponent and sets the problem. */
export function parse(line) {
  const [id, f, mv, r, rd, th] = line.split('|'), moves = mv.split(' '), fen = f + ' 0 1', c = new Chess(fen); c.move(uciToMove(moves[0]));
  return { id, line, fen, first: moves[0], start: c.fen(), side: c.turn(), solution: moves.slice(1), r: +r, rd: +rd, th: th ? th.split(' ') : [] };
}
/** Puzzles near a rating, optionally of one theme, that have not been seen lately. */
export async function pick({ rating, theme = null, n = 1, spread = 90, rng = Math.random, seen = true, lo = 0, hi = 4000 }) {
  const skip = seen ? new Set(S.seen) : new Set(), base = clampBand(rating); let pool = [];
  for (let step = 0; step <= 22; step++) {
    const bands = step ? [base - step * 100, base + step * 100] : [base]; let any = false;
    for (const b of bands) if (b >= LO && b <= HI && (b + 99 >= lo) && b <= hi) { any = true; for (const l of await file(b)) { const p = l.split('|'); if (theme && !p[5].split(' ').includes(theme)) continue; if (skip.has(p[0]) || +p[3] < lo || +p[3] > hi) continue; pool.push([l, Math.abs(+p[3] - rating)]); } }
    if ((pool.length >= n * 8 && step >= spread / 100) || (step && !any && pool.length >= n)) break;
  }
  if (!pool.length && seen) return pick({ rating, theme, n, spread, rng, seen: false, lo, hi });
  pool.sort((a, b) => a[1] - b[1]); pool = pool.slice(0, Math.max(n * 8, pool.filter(p => p[1] <= spread).length)); const out = [];
  while (out.length < n && pool.length) out.push(parse(pool.splice(Math.floor(rng() * pool.length), 1)[0][0]));
  return out;
}
export const seeded = str => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let names; export const openingNames = () => (names ||= fetch('data/openings.json').then(r => r.json()).catch(() => ({})));
export const nameKey = fen => fen.split(' ').slice(0, 2).join(' ');
