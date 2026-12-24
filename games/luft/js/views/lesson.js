// Lesson and endgame player. Every step kind in content/lessons.js is handled here.
import { S, save, log, addCard, gradeCard, skillUp, award } from '../store.js';
import { esc, icon, wait, on, plural, toast } from '../ui.js';
import { Chess } from '../chess.js';
import { stage, runPuzzle, explain } from '../stage.js';
import { LESSONS, lessonById, courseOf } from '../content/lessons.js';
import { ENDGAMES, endgameById } from '../content/endgames.js';
import { pick } from '../bank.js';
import { analyse } from '../engine.js';
import { uciToMove } from '../core/tactics.js';
import { gameFromPuzzle } from '../core/rating.js';
import { win, mateIn } from '../core/evalmath.js';
import { nextLesson, level } from '../plan.js';
import { drillRound } from './drill.js';
import { sfx } from '../sound.js';
import { feathers } from '../art.js';
const AR = l => (l || []).map(([from, to, c]) => ({ from, to, c: c || 'good' }));
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export default function (root, [id], q, kind) {
  const E = kind === 'end', L = E ? endgameById(id) : lessonById(id); if (!L) { location.hash = '#/learn'; return; }
  const steps = [...L.steps.filter(s => !s.hide), ...(L.drills || []).map(d => ({ end: d }))], back = E ? '#/learn/endgames' : '#/learn/lessons';
  const st = stage(root, { title: L.title, back, right: '<div class="bar" style="width:110px"><i style="width:0"></i></div>' }); let i = 0, alive = true, slips = 0, run = 0; const { board, coach } = st, bar = st.right.querySelector('i');
  const nextBtn = (t = 'Continue') => [['next', t, 'pri', () => step(i + 1)]];
  const right = (s, sq) => { sfx('good'); if (sq) board.badge(sq, 'good'); coach.say('That’s it', s.ok || 'Exactly right.', 'good'); board.allow(null); st.acts(nextBtn()); };
  async function step(n) {
    const me = ++run; if (n >= steps.length) return finish(); i = n; const s = steps[n]; bar.style.width = `${n / steps.length * 100}%`; board.stop(); board.badge(); board.marks([]); board.stars([]); board.tapMode(null); board.allow(null); st.body.innerHTML = ''; coach.steps = null;
    const prev = n ? [['prev', '', 'prevb', () => step(n - 1), 'back']] : [];
    if (s.fen) { const c = new Chess(s.fen), side = E ? L.drills?.[0]?.side || 'w' : (s.move || s.stars) ? c.turn() : 'w'; if (board.side !== side) board.flip(side); board.set(s.fen); }
    else if (!board.fen) board.set(START);
    if (s.t) { coach.say(n ? '' : L.title, s.t, 'info'); board.marks(s.marks || []); board.arrows(AR(s.arrows)); st.acts([...prev, ...nextBtn()]); return; }
    if (s.stars) return stars(s);
    if (s.move) return findMove(s);
    if (s.tap) return tapAll(s);
    if (s.choices) return choose(s);
    if (s.bank) return bank(s, me);
    if (s.drill) return drill(s, me);
    if (s.end) return playEnd(s.end, me);
  }
  function findMove(s) {
    let miss = 0; coach.say('Your turn', s.q, 'info'); st.acts([['hint', 'Hint', '', () => { board.marks([s.move[0].slice(0, 2)]); coach.say('A nudge', 'The marked piece makes the move.', 'info'); }, 'hint']]);
    const go = () => board.allow(new Chess(s.fen).turn(), async m => {
      if (s.move.includes(m.lan)) return right(s, m.to); miss++; slips++; board.badge(m.to, 'bad'); board.shake(); sfx('bad'); board.allow(null);
      const again = () => { board.set(s.fen); coach.say('Your turn', s.q, 'info'); findMoveAgain(); }, findMoveAgain = () => { if (miss > 1) board.marks([s.move[0].slice(0, 2)]); go(); st.acts([['hint', 'Hint', '', () => board.marks([s.move[0].slice(0, 2)]), 'hint'], ...(miss > 1 ? [['show', 'Show me', '', show]] : [])]); };
      const show = async () => { board.set(s.fen); await board.playLine(s.fen, [s.move[0]]); right({ ok: s.ok }); };
      st.acts([['again', 'Try again', 'pri', again]]); if (s.no) return coach.say('Not quite', s.no, 'warn'); coach.busy(); const e = await explain(s.fen, m.lan).catch(() => null); if (!alive || board.o.move) return; const why = e?.steps.filter(x => !x.reveal) || [];
      if (e && e.tone === 'bad' && why.length) coach.walk(e, { steps: why }); else coach.say('Not quite', `${m.san} is legal, but it is not the move this lesson is after. ${s.q}`, 'warn');
    }); go();
  }
  function tapAll(s) {
    const got = new Set(); coach.say('Your turn', s.q, 'info'); const left = () => s.tap.length - got.size; st.acts([['show', 'Show me', '', () => { board.tapMode(null); board.marks(s.tap.map(x => [x, 'good'])); right(s); }]]);
    board.tapMode(sq => { if (got.has(sq)) return; if (s.tap.includes(sq)) { got.add(sq); sfx('tick'); board.marks([...got].map(x => [x, 'good'])); if (!left()) { board.tapMode(null); right(s); } } else { slips++; board.marks([...[...got].map(x => [x, 'good']), [sq, 'bad']]); board.shake(); } });
  }
  function choose(s) {
    coach.say('Your turn', s.q, 'info'); if (s.arrows) board.arrows(AR(s.arrows)); if (s.marks) board.marks(s.marks); st.acts([]); st.body.innerHTML = s.choices.map((c, k) => `<button class="opt" data-ch="${k}">${esc(c)}</button>`).join('');
    st.body.onclick = e => { const b = e.target.closest('[data-ch]'); if (!b || b.disabled) return; if (+b.dataset.ch === s.a) { b.classList.add('right'); st.body.onclick = null; right(s); } else { slips++; b.classList.add('wrong'); b.disabled = true; sfx('bad'); coach.say('Not that one', 'Have another look and try again.', 'warn'); } };
  }
  function stars(s) {
    let left = [...s.stars]; coach.say('Your turn', s.q, 'info'); st.acts([['reset', 'Start over', '', () => step(i), 'undo']]); board.stars(left);
    const go = () => board.allow('w', m => { if (left.includes(m.to)) { left = left.filter(x => x !== m.to); sfx('good'); } const f = board.fen.split(' '); f[1] = 'w'; f[3] = '-'; board.set(f.join(' '), { anim: false, last: [m.from, m.to] }); board.stars(left); if (!left.length) return right(s); go(); }); go();
  }
  async function bank(s, me) {
    const { th, r, n } = s.bank; coach.say('Your turn', s.q, 'info'); let list; try { list = await pick({ rating: (r[0] + r[1]) / 2, theme: th, n, spread: (r[1] - r[0]) / 2, lo: r[0] - 60, hi: r[1] + 60 }); } catch { coach.say('Puzzles are not on this device yet', 'Connect once and they will be saved for next time.', 'warn'); st.acts(nextBtn('Skip for now')); return; }
    for (let k = 0; k < list.length && alive && me === run; k++) { const p = list[k]; st.h1.textContent = `${L.title}: ${k + 1} of ${list.length}`; const res = await runPuzzle(st, p, { prompt: { title: `${p.side === 'w' ? 'White' : 'Black'} to move`, text: k ? 'Find the best move.' : s.q } }); if (!res || !alive || me !== run) return; log('p'); S.seen.push(p.id); if (!res.ok) { slips++; addCard('p:' + p.id, 'pz', { line: p.line }); gradeCard('p:' + p.id, 0); } skillUp('tactics', gameFromPuzzle(p.r + (res.ok ? 150 : -250)), .06); await new Promise(z => st.acts([['next', k < list.length - 1 ? 'Next one' : 'Continue', 'pri', z]])); }
    st.h1.textContent = L.title; if (alive && me === run) step(i + 1);
  }
  async function drill(s, me) { const res = await drillRound(st, s.drill, 6, () => alive && me === run, s.q); if (!alive || me !== run || !res) return; coach.say(res.ok === res.n ? 'Perfect' : 'Good practice', `${res.ok} of ${res.n} right. ${res.ok > 4 ? 'That habit is taking hold.' : 'It gets quicker each time you do it.'}`, 'good'); st.acts(nextBtn()); }
  /** Play the ending out against the full-strength engine. The coach steps in when the result changes. */
  function playEnd(d, me) {
    let c = new Chess(d.fen), hist = [], moves = 0; const mine = d.side, goalTxt = d.goal === 'win' ? 'Win this position.' : `Hold the draw for ${d.hold} moves.`; if (board.side !== mine) board.flip(mine); board.set(d.fen);
    coach.say(d.goal === 'win' ? 'Now play it out' : 'Now defend it', `${goalTxt} ${d.note}`, 'info'); const live = () => alive && me === run;
    const acts = () => st.acts([['hint', 'Hint', '', async () => { const a = await analyse(c.fen(), { depth: 16, multipv: 1, pri: 6 }); if (!a || !live()) return; const u = a.lines[0].uci; coach.say('Try this', `${new Chess(c.fen()).move(uciToMove(u)).san}. ${mateIn(a.lines[0].cp) > 0 ? `It leads to checkmate in ${mateIn(a.lines[0].cp)}.` : d.goal === 'win' ? 'It keeps the win.' : 'It holds the draw.'}`, 'info', { arrows: [{ from: u.slice(0, 2), to: u.slice(2, 4), c: 'good' }] }); }, 'hint'], ['undo', 'Take back', '', () => { if (!hist.length) return; c = new Chess(hist.pop()); moves = Math.max(0, moves - 1); board.set(c.fen()); turn(); }, 'undo'], ['restart', 'Restart', '', () => step(i), 'repeat']]);
    const over = () => { const mate = c.isCheckmate(), won = mate && c.turn() !== mine; if (mate || c.isGameOver() || (d.goal === 'draw' && moves >= d.hold)) { board.allow(null); const ok = d.goal === 'win' ? won : !mate; if (ok) { sfx('win'); skillUp('endgames', Math.max(L.min + 250, S.skill.endgames?.r || 0), .2); coach.say(won ? 'Checkmate' : 'You held it', d.goal === 'win' ? `Done in ${plural(moves, 'move')}. Come back in a few days and see if it still feels easy.` : 'A draw from a worse position is worth half a point, every time.', 'good'); st.acts(nextBtn(i < steps.length - 1 ? 'Continue' : 'Finish')); } else { sfx('end'); skillUp('endgames', L.min - 150, .12); coach.say(mate ? 'They got through' : c.isStalemate() ? 'Stalemate' : 'Only a draw', c.isStalemate() ? 'They have no legal move but are not in check. Always leave the king a square until the final blow.' : mate ? 'It happens. Try again and watch the moment it turns.' : 'The win slipped away. Try again: slow and steady.', 'warn'); st.acts([['restart', 'Try again', 'pri', () => step(i)], ['undo', 'Take back', '', () => { if (hist.length) { c = new Chess(hist.pop()); board.set(c.fen()); turn(); } }]]); } return true; } return false; };
    const reply = async () => { board.allow(null); const t = performance.now(), a = await analyse(c.fen(), { depth: 14, multipv: 1, pri: 6 }); if (!a || !live()) return; await wait(Math.max(0, 420 - (performance.now() - t))); if (!live()) return; const m = c.move(uciToMove(a.lines[0].uci)); board.set(c.fen(), { last: [m.from, m.to], sound: m }); if (!over()) turn(); };
    const turn = () => { acts(); if (c.turn() !== mine) return reply(); analyse(c.fen(), { depth: 14, multipv: 3, pri: 2 }); board.allow(mine, async m => {
      const f = c.fen(); hist.push(f); c.move(m); moves++; board.allow(null); if (over()) return; const e = await explain(f, m.lan, { depth: 14 }).catch(() => null); if (!live()) return;
      const lost = e && (d.goal === 'win' ? win(e.before) > 80 && win(e.after) < 68 : win(e.after) < 30 && win(e.before) > 38);
      if (lost) { slips++; st.acts([['undo', 'Take it back', 'pri', () => { c = new Chess(hist.pop()); moves--; board.set(c.fen()); coach.say('Your move', 'Same position. What holds it together?', 'info'); turn(); }, 'undo'], ['on', 'Play on', '', () => { board.set(c.fen()); reply(); }]]); coach.walk({ ...e, title: d.goal === 'win' ? `${m.san} lets the win slip` : `${m.san} breaks the defence`, tone: 'bad' }, { home: { fen: c.fen() } }); return; }
      if (moves === 1 || moves % 5 === 0) coach.say('', mateIn(e?.after || 0) > 0 ? `On track: checkmate in ${mateIn(e.after)} with best play.` : d.goal === 'win' ? 'Still winning. Keep going.' : `Still holding. ${Math.max(0, d.hold - moves)} to go.`, 'good'); reply();
    }); }; turn();
  }
  function finish() {
    bar.style.width = '100%'; const first = !(E ? S.ends : S.lessons)[id]; (E ? S.ends : S.lessons)[id] = { t: Date.now(), slips }; log('l'); sfx('win'); feathers(slips ? 8 : 16); if (!E && ['plans', 'strong', 'expert'].includes(L.c)) skillUp('strategy', Math.max(courseOf(L)?.min || 0, S.game.r) + (slips ? 0 : 150), .1); if (L.id === 'opening-rules') skillUp('openings', S.game.r + 60, .15);
    if (first && !E && Object.keys(S.lessons).length === 1) award('lesson1', 'First lesson'); const list = E ? ENDGAMES : LESSONS, n = E ? ENDGAMES[ENDGAMES.indexOf(L) + 1] : nextLesson(); save();
    board.allow(null); coach.say(slips ? 'Lesson done' : 'Lesson done, no slips', slips ? `${plural(slips, 'slip')} on the way, which is how it sticks. The positions you missed will come back for another look.` : 'Clean work. Now look for this in your own games.', 'good'); st.body.innerHTML = '';
    st.acts([['back', 'All lessons', '', () => { location.hash = back; }], n ? ['go', 'Next: ' + n.title, 'pri', () => { location.hash = `#/${E ? 'end' : 'lesson'}/${n.id}`; }] : ['go', 'Today', 'pri', () => { location.hash = '#/today'; }]]);
  }
  step(0); return () => { alive = false; st.stopPuzzle?.(); st.end(); };
}
