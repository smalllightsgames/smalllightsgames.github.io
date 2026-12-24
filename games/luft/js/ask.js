// The questions a lesson can ask: find a move, tap the squares, choose an answer.
// Lessons and review both use this, so a question you missed comes back exactly as it was.
import { Chess } from './chess.js';
import { esc } from './ui.js';
import { explain } from './stage.js';
import { sfx } from './sound.js';
import { lessonById } from './content/lessons.js';
import { endgameById } from './content/endgames.js';
const AR = l => (l || []).map(([from, to, c]) => ({ from, to, c: c || 'good' })), START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * Ask one question. live() says whether the screen is still on this question.
 * right(square) runs once it is answered, miss() after every wrong answer, shown() if the answer was given away.
 */
export function ask(st, s, { live, right, miss, shown, title = 'Your turn' }) {
  const { board, coach } = st, q = () => coach.say(title, s.q, 'info');
  if (s.move) {
    let n = 0; q(); st.acts([['hint', 'Hint', '', () => { board.marks([s.move[0].slice(0, 2)]); coach.say('A nudge', 'The marked piece makes the move.', 'info'); }, 'hint']]);
    const go = () => board.allow(new Chess(s.fen).turn(), async m => {
      if (s.move.includes(m.lan)) return right(m.to); n++; miss(); board.badge(m.to, 'bad'); board.shake(); sfx('bad'); board.allow(null);
      const show = async () => { shown(); board.set(s.fen); await board.playLine(s.fen, [s.move[0]]); if (live()) right(); };
      const again = () => { board.set(s.fen); q(); if (n > 1) board.marks([s.move[0].slice(0, 2)]); go(); st.acts([['hint', 'Hint', '', () => board.marks([s.move[0].slice(0, 2)]), 'hint'], ...(n > 1 ? [['show', 'Show me', '', show]] : [])]); };
      st.acts([['again', 'Try again', 'pri', again]]); if (s.no) return coach.say('Not quite', s.no, 'warn'); coach.busy(); const e = await explain(s.fen, m.lan).catch(() => null); if (!live() || board.o.move) return; const why = e?.steps.filter(x => !x.reveal) || [];
      if (e && e.tone === 'bad' && why.length) coach.walk(e, { steps: why }); else coach.say('Not quite', `${m.san} is legal, but it is not the move this lesson is after. ${s.q}`, 'warn');
    }); go(); return;
  }
  if (s.tap) {
    const got = new Set(), good = l => l.map(x => [x, 'good']); q(); st.acts([['show', 'Show me', '', () => { shown(); board.tapMode(null); board.marks(good(s.tap)); right(); }]]);
    board.tapMode(sq => { if (got.has(sq)) return; if (s.tap.includes(sq)) { got.add(sq); sfx('tick'); board.marks(good([...got])); if (got.size === s.tap.length) { board.tapMode(null); right(); } } else { miss(); board.marks([...good([...got]), [sq, 'bad']]); board.shake(); } }); return;
  }
  q(); if (s.arrows) board.arrows(AR(s.arrows)); if (s.marks) board.marks(s.marks); st.acts([]); st.body.innerHTML = s.choices.map((c, k) => `<button class="opt" data-ch="${k}">${esc(c)}</button>`).join('');
  st.body.onclick = e => { const b = e.target.closest('[data-ch]'); if (!b || b.disabled) return; if (+b.dataset.ch === s.a) { b.classList.add('right'); st.body.onclick = null; right(); } else { miss(); b.classList.add('wrong'); b.disabled = true; sfx('bad'); coach.say('Not that one', 'Have another look and try again.', 'warn'); } };
}

const lessonOf = c => (c.e ? endgameById(c.l) : lessonById(c.l));
/** The question a review card points at, or undefined if its lesson no longer asks it. */
export const questionOf = c => lessonOf(c)?.steps.find(x => x.q === c.q && (x.move || x.tap || x.choices));
/** A lesson question that is back for review. Resolves {ok, misses, shown}, or null if the screen closed. */
export function askCard(st, c) {
  const L = lessonOf(c), s = questionOf(c);
  const { board, coach } = st, r = { misses: 0, shown: false }; board.stop(); board.badge(); board.marks([]); board.arrows([]); board.stars([]); board.tapMode(null); board.allow(null); st.body.innerHTML = '';
  const side = s.fen && s.move ? new Chess(s.fen).turn() : 'w'; if (board.side !== side) board.flip(side); board.set(s.fen || START);
  return new Promise(done => {
    let open = true; const end = v => { open = false; st.stopPuzzle = null; st.body.onclick = null; board.tapMode(null); board.allow(null); done(v); }; st.stopPuzzle = () => end(null);
    ask(st, s, { live: () => open, title: `From the lesson “${L.title}”`, miss: () => { r.misses++; }, shown: () => { r.shown = true; }, right: sq => { sfx('good'); if (sq) board.badge(sq, 'good'); coach.say('That’s it', s.ok || 'Exactly right.', 'good'); r.ok = !r.misses && !r.shown; end(r); } });
  });
}
