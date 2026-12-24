// Stockfish 19 (lite, single thread) in a worker, behind a small job queue.
import { parseInfo } from './core/evalmath.js';
let w = null, ready = null, dead = false, cur = null; const queue = [], opts = {}, cache = new Map(), flying = new Map();
export const engineState = () => (dead ? 'backup' : ready ? 'stockfish' : 'idle');
export function warm() {
  return (ready ||= new Promise(res => {
    const fail = () => { if (!dead) { dead = true; w?.terminate(); w = null; res(false); if (cur) { const j = cur; cur = null; queue.unshift(j); } pump(); } };
    try { w = new Worker(new URL('../engine/stockfish-19-lite-single.js', import.meta.url)); } catch { return fail(); }
    const t = setTimeout(fail, 20000); w.onerror = e => { e.preventDefault?.(); clearTimeout(t); fail(); };
    w.onmessage = e => { const l = String(e.data); if (l.includes('uciok')) { clearTimeout(t); res(true); } else line(l); };
    w.postMessage('uci');
  }));
}
function line(l) {
  if (!cur) return; if (l.startsWith('info')) { const i = parseInfo(l); if (i) { cur.by.set(i.mpv, i); cur.got = Math.max(cur.got || 0, i.depth); } }
  else if (l.startsWith('bestmove')) { const j = cur; cur = null; const lines = [...j.by.values()].sort((a, b) => b.cp - a.cp).map(i => ({ uci: i.pv[0], cp: i.cp, pv: i.pv })); const r = lines.length ? { lines, depth: j.got || j.depth } : null; if (r && !j.cut && (!j.movetime || r.depth >= j.depth)) { cache.set(j.key, r); if (cache.size > 500) cache.delete(cache.keys().next().value); } j.res(r); pump(); }
}
function pump() {
  if (cur || !queue.length) return; queue.sort((a, b) => b.pri - a.pri || a.n - b.n); const j = queue.shift();
  if (dead) { import('./mini.js').then(m => j.res(m.miniAnalyse(j.fen, { multipv: j.multipv, ms: Math.min(700, j.movetime || 500) })), () => j.res(null)).then(pump); return; }
  cur = j; j.by = new Map(); if (opts.mpv !== j.multipv) { opts.mpv = j.multipv; w.postMessage('setoption name MultiPV value ' + j.multipv); }
  w.postMessage('position fen ' + j.fen); w.postMessage('go' + (j.depth ? ' depth ' + j.depth : '') + (j.movetime ? ' movetime ' + j.movetime : ''));
}
let n = 0;
/**
 * Best lines for the side to move, best first. Resolves null when cancelled or when there are no legal moves.
 * Two callers asking about the same position share one search, which takes the higher priority of the two.
 */
export function analyse(fen, { depth = 12, multipv = 1, movetime = 0, pri = 1, signal } = {}) {
  const key = `${fen}|${depth}|${multipv}`; if (cache.has(key)) return Promise.resolve(cache.get(key));
  const on = flying.get(key); if (on && !signal) { on.pri = Math.max(on.pri, pri); return on.done; }
  const j = { fen, depth, multipv, movetime, pri, key, n: n++ };
  j.done = warm().then(() => new Promise(res => {
    if (signal?.aborted) return res(null); j.res = res;
    signal?.addEventListener('abort', () => { const i = queue.indexOf(j); if (i >= 0) { queue.splice(i, 1); res(null); } else if (cur === j) { j.cut = true; w?.postMessage('stop'); } }, { once: true }); queue.push(j); pump();
  })).finally(() => { if (flying.get(key) === j) flying.delete(key); });
  if (!signal) flying.set(key, j); return j.done;
}
/** Ask a running analysis to answer now with what it has. */
export const hurry = fen => { if (cur?.fen === fen) { cur.cut = true; w?.postMessage('stop'); } };
