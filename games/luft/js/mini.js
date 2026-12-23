// Backup engine for browsers where Stockfish cannot start. Small, slow and honest:
// a short alpha-beta search on material and piece placement.
import { Chess } from './chess.js';
import { VAL, MATE } from './core/evalmath.js';
const C = s => 3.5 - Math.max(Math.abs(3.5 - (s.charCodeAt(0) - 97)), Math.abs(4.5 - s[1]));
function evalu(c) { let s = 0; for (const p of c.board().flat()) if (p) { const v = VAL[p.type] * 100 + (p.type === 'n' || p.type === 'b' ? C(p.square) * 9 : p.type === 'p' ? (p.color === 'w' ? +p.square[1] - 2 : 7 - p.square[1]) * 5 + C(p.square) * 5 : 0); s += p.color === c.turn() ? v : -v; } return s; }
export function miniAnalyse(fen, { multipv = 1, ms = 500 } = {}) {
  const c = new Chess(fen), end = performance.now() + ms; const order = l => l.sort((a, b) => (VAL[b.captured] || 0) * 10 - VAL[b.piece] - (VAL[a.captured] || 0) * 10 + VAL[a.piece]);
  const q = (a, b, d) => { const e = evalu(c); if (e >= b || !d) return e; a = Math.max(a, e); for (const m of order(c.moves({ verbose: true }).filter(m => m.captured))) { c.move(m); const v = -q(-b, -a, d - 1); c.undo(); if (v >= b) return v; a = Math.max(a, v); } return a; };
  const ab = (d, a, b, ply) => { const l = c.moves({ verbose: true }); if (!l.length) return [c.inCheck() ? -MATE + ply : 0, []]; if (!d || performance.now() > end) return [q(a, b, 3), []]; let pv = []; for (const m of order(l)) { c.move(m); const [v0, p] = ab(d - 1, -b, -a, ply + 1); c.undo(); if (-v0 > a) { a = -v0; pv = [m.lan, ...p]; } if (a >= b) break; } return [a, pv]; };
  const out = c.moves({ verbose: true }).map(m => { c.move(m); const [v, p] = ab(1, -1e9, 1e9, 1); c.undo(); return { uci: m.lan, cp: -v, pv: [m.lan, ...p] }; }).sort((a, b) => b.cp - a.cp);
  return { lines: out.slice(0, multipv), depth: 2 };
}
