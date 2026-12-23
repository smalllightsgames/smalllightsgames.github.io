// Board-vision drills. Answers come from exact exchange counting, so they are always right.
import { S, log, today, save, skillUp } from '../store.js';
import { Chess } from '../chess.js';
import { wait, esc, icon, plural } from '../ui.js';
import { stage } from '../stage.js';
import { pick } from '../bank.js';
import { exchange, hanging, pieces, withTurn, say, other } from '../core/tactics.js';
import { VAL, NAME } from '../core/evalmath.js';
import { sfx } from '../sound.js';
const rnd = a => a[Math.floor(Math.random() * a.length)];
export function safeTask(fen, wantSafe) {
  const c = new Chess(fen), opts = []; for (const m of c.moves({ verbose: true })) { if (m.piece === 'k' || m.promotion || m.san.startsWith('O') || (m.piece === 'p' && !m.captured)) continue; c.move(m); const over = c.isGameOver(), x = over ? null : exchange(c, m.to), att = over ? [] : c.attackers(m.to, c.turn()), def = over ? [] : c.attackers(m.to, m.color); c.undo(); if (!x) continue; const net = (m.captured ? VAL[m.captured] : 0) - x.gain, safe = net >= 0; if (safe === wantSafe && (safe ? att.length || Math.random() < .3 : -net >= 2)) opts.push({ m, safe, x, att, def, net }); }
  return opts.length ? { fen, ...rnd(opts) } : null;
}
export function spotTask(fen) { const c = new Chess(fen), me = c.turn(); if (c.inCheck()) return null; const h = hanging(c, other(me), 1); return h.length && h.length <= 3 ? { fen, me, h } : null; }
async function make(kind, n) { const out = []; const pool = await pick({ rating: Math.max(500, Math.min(1500, S.puzzle.r)), n: 60, spread: 250, seen: false }); for (const p of pool) { const fen = kind === 'spot' ? p.start : Math.random() < .5 ? p.start : p.fen; const t = kind === 'spot' ? spotTask(fen) : safeTask(fen, Math.random() < .5); if (t) out.push(t); if (out.length >= n) break; } return out; }
/** Runs n rounds on an existing stage. Resolves {ok, n} or null if it was left. */
export async function drillRound(st, kind, n, alive, q) {
  const { board, coach } = st; let ok = 0, list; coach.busy('Setting up'); st.acts([]); try { list = await make(kind, n); } catch { coach.say('Not on this device yet', 'Connect once and the positions will be saved for next time.', 'warn'); return { ok: 0, n: 0 }; }
  for (let i = 0; i < list.length; i++) {
    if (!alive()) return null; const t = list[i], c = new Chess(t.fen), side = c.turn(); if (board.side !== side) board.flip(side); board.allow(null); board.tapMode(null); board.badge(); board.set(t.fen); board.marks([]); st.body.innerHTML = '';
    const good = kind === 'safe' ? await askSafe(st, t, i, list.length, q) : await askSpot(st, t, i, list.length, q); if (!alive()) return null; if (good) ok++; skillUp('safety', good ? S.game.r + 180 : S.game.r - 260, .06);
    await new Promise(z => st.acts([['next', i < list.length - 1 ? 'Next' : 'Finish', 'pri', z]]));
  }
  st.body.innerHTML = ''; return { ok, n: list.length };
}
function askSafe(st, t, i, n, q) {
  const { board, coach } = st, m = t.m, nm = NAME[m.piece]; board.arrows([{ from: m.from, to: m.to, c: 'warn' }]); coach.say(`${i + 1} of ${n}`, `${i ? '' : (q || '') + ' '}You are ${m.color === 'w' ? 'White' : 'Black'}. Is ${m.san} safe for the ${nm}?`, 'info');
  return new Promise(res => { const ans = async a => {
    const good = a === t.safe; sfx(good ? 'good' : 'bad'); st.acts([]); const c = new Chess(t.fen); c.move(m); await board.playLine(t.fen, [m.lan]); const by = t.x.move, last = t.att.length ? `They have ${plural(t.att.length, 'attacker')} on ${m.to} and you have ${plural(t.def.length, 'defender')}.` : '';
    const why = t.safe ? (t.att.length ? `${last} If they take, you take back and lose nothing.` : `Nothing of theirs reaches ${m.to}.`) : t.def.length ? `${last} ${by.san} costs you more than you get back.` : `${by.san} simply takes it, and nothing of yours can take back.`;
    if (!t.safe && by) board.arrows([{ from: by.from, to: by.to, c: 'bad' }]); board.badge(m.to, t.safe ? 'good' : 'bad'); coach.say(good ? 'Right' : t.safe ? 'It is safe' : 'It is not safe', why + (m.captured && t.safe && t.net > 0 ? ` And you win ${t.net === 1 ? 'a pawn' : 'material'}.` : ''), good ? 'good' : 'warn', { arrows: null }); res(good); };
    st.acts([['yes', 'Safe', '', () => ans(true), 'shield'], ['no', 'Not safe', '', () => ans(false), 'x']]); });
}
function askSpot(st, t, i, n, q) {
  const { board, coach } = st, want = t.h.map(h => h.square), got = new Set(); let miss = 0; coach.say(`${i + 1} of ${n}`, `${i ? '' : (q || '') + ' '}You are ${t.me === 'w' ? 'White' : 'Black'}. ${want.length === 1 ? 'One of their pieces can be won. Tap it.' : `${want.length} of their pieces can be won. Tap them all.`}`, 'info');
  return new Promise(res => {
    const end = ok => { board.tapMode(null); board.marks(want.map(x => [x, 'good'])); board.arrows(t.h.map(h => ({ from: h.by.from, to: h.square, c: 'good' }))); const f = t.h[0]; coach.say(ok ? 'Good eye' : 'Here it is', t.h.length > 1 ? `${say.list(t.h.map(h => h.by.san))} each win something.` : f.defended ? `${f.by.san} wins material. The ${NAME[f.type]} is protected, but not enough.` : `${f.by.san} takes the ${NAME[f.type]}. Nothing protects it.`, ok ? 'good' : 'info'); res(ok); };
    st.acts([['show', 'Show me', '', () => end(false)]]);
    board.tapMode(sq => { if (got.has(sq)) return; if (want.includes(sq)) { got.add(sq); sfx('tick'); board.marks([...got].map(x => [x, 'good'])); if (got.size === want.length) { sfx('good'); end(!miss); } } else { const p = new Chess(t.fen).get(sq); if (!p || p.color === t.me) return; miss++; board.shake(); sfx('bad'); const c = new Chess(t.fen), a = c.attackers(sq, t.me).length, d = c.attackers(sq, p.color).length; board.marks([...[...got].map(x => [x, 'good']), [sq, 'bad']]); coach.say('Not that one', a ? `You can reach the ${NAME[p.type]} on ${sq}, but it has ${plural(d, 'defender')}. You would lose more than you win.` : `None of your pieces attacks ${sq}.`, 'warn'); } });
  });
}
export default function (root, [kind = 'safe']) {
  const T = { safe: 'Is it safe?', spot: 'Spot the free piece', coords: 'Find the square' }; if (!T[kind]) kind = 'safe'; let alive = true, timer = 0; const st = stage(root, { title: T[kind], back: '#/puzzles' });
  const again = () => (kind === 'coords' ? coords() : go());
  async function go() { const r = await drillRound(st, kind, 10, () => alive); if (!r || !alive) return; today()['d_' + kind] = 1; log('p', Math.min(3, r.ok)); S.best[kind] = Math.max(S.best[kind] || 0, r.ok); save(); sfx('win'); st.board.marks([]); st.coach.say(`${r.ok} of ${r.n}`, r.ok >= 9 ? 'Sharp eyes. Take that into your next game.' : r.ok >= 6 ? 'Solid. This gets faster every time.' : 'This is the skill that moves ratings most at the start. A few minutes a day is enough.', 'good'); st.acts([['back', 'Done', '', () => history.back()], ['again', 'Go again', 'pri', again]]); }
  function coords() {
    let n = 0, miss = 0, left = 30, want; const { board, coach } = st; board.set('8/8/8/8/8/8/8/8 w - - 0 1'.replace(/^8\/8/, '4k3/8').replace('8 w', '4K3 w')); board.el.querySelectorAll('.co').forEach(x => x.remove()); if (Math.random() < .5) { board.flip(); board.el.querySelectorAll('.co').forEach(x => x.remove()); }
    const next = () => { want = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); st.body.innerHTML = `<div class="row" style="justify-content:space-between"><span class="big" style="font-size:3.6rem" aria-live="assertive">${want}</span><span class="soft"><span class="num" style="font-size:1.4rem;color:var(--ink)">${n}</span> found<br><span id="cl">${left}</span> seconds</span></div>`; };
    coach.say('', `Tap the square as fast as you can. You are playing ${board.side === 'w' ? 'White' : 'Black'}.`, 'info'); st.acts([['go', 'Start', 'pri', () => { st.acts([]); next(); board.tapMode(sq => { if (sq === want) { n++; sfx('tick'); board.marks([[sq, 'good']]); next(); } else { miss++; board.marks([[sq, 'bad']]); board.shake(); } }); timer = setInterval(() => { left--; const e = root.querySelector('#cl'); if (e) e.textContent = left; if (!left) { clearInterval(timer); board.tapMode(null); board.marks([]); board.coords(); const best = S.best.coords || 0; S.best.coords = Math.max(best, n); today().d_coords = 1; save(); st.body.innerHTML = ''; coach.say(plural(n, 'square'), n > best && best ? `A new best. It was ${best}.` : `Your best is ${S.best.coords}. ${miss ? `${plural(miss, 'miss', 'misses')} this time.` : 'No misses.'}`, 'good'); st.acts([['back', 'Done', '', () => history.back()], ['again', 'Go again', 'pri', coords]]); } }, 1000); }]]);
  }
  again(); return () => { alive = false; clearInterval(timer); st.end(); };
}
