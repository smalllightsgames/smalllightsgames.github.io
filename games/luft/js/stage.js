// Shared parts of every screen that has a board: layout, the coach panel, and the puzzle runner.
import { Board } from './board.js';
import { Chess } from './chess.js';
import { esc, icon, announce, wait } from './ui.js';
import { wren } from './art.js';
import { speak, hush, sfx } from './sound.js';
import { S } from './store.js';
import { uciToMove } from './core/tactics.js';
import { analyse } from './engine.js';
import { coachMove, coachPuzzle, hint } from './core/coach.js';
import { animMs } from './look.js';

export function stage(root, { title, back = '#/today', right = '', side = 'w', fen, who = false }) {
  document.documentElement.classList.add('focus');
  root.innerHTML = `<div class="stage"><header class="top"><a class="ib" href="${back}" aria-label="Back">${icon('back')}</a><h1>${esc(title)}</h1><div class="row right">${right}</div></header>
  <div class="play"><div class="bcol ${who ? 'duo' : ''}">${who ? '<div class="who op"></div>' : ''}<div class="b"></div>${who ? '<div class="who me"></div>' : ''}</div>
  <div class="side"><div class="cz" ></div><div class="body stack"></div><div class="acts" hidden></div></div></div></div>`;
  const q = s => root.querySelector(s), st = { root, top: q('.top'), h1: q('h1'), right: q('.right'), body: q('.body'), actsEl: q('.acts'), op: q('.op'), me: q('.me'), sideEl: q('.side') };
  st.board = new Board(q('.b'), { side, fen }); st.coach = new Coach(q('.cz'), st.board); st.fns = {};
  st.actsEl.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) st.fns[b.dataset.a]?.(b); });
  /** acts([['next','Next puzzle','pri',fn], ...]) */
  st.acts = list => { st.fns = {}; st.actsEl.hidden = !list.length; st.actsEl.classList.toggle('three', list.length > 2); st.actsEl.innerHTML = list.map(([k, t, c, f, ic]) => { st.fns[k] = f; return `<button class="btn ${c || ''}" data-a="${k}">${ic ? icon(ic, 20) : ''}${t}</button>`; }).join(''); };
  const keys = e => { if (e.target.closest('input,textarea,dialog,select')) return; if (e.key === 'ArrowRight' && st.coach.next()) e.preventDefault(); if (e.key === 'ArrowLeft' && st.coach.prev()) e.preventDefault(); };
  addEventListener('keydown', keys);
  st.end = () => { removeEventListener('keydown', keys); st.board.stop(); st.coach.dead = true; hush(); document.documentElement.classList.remove('focus'); };
  return st;
}

export class Coach {
  constructor(el, board) {
    this.el = el; this.b = board; this.steps = null;
    el.addEventListener('click', e => { const t = e.target.closest('[data-c]'); if (!t) return; ({ next: () => this.next(), prev: () => this.prev(), again: () => this.show(this.i), say: () => speak(this.said), close: () => this.close() })[t.dataset.c]?.(); });
  }
  /** A single remark. */
  say(title, text, tone = 'info', { arrows, extra = '', habit } = {}) {
    this.steps = null; this.said = `${title ? title + '. ' : ''}${text || ''}`; this.draw({ title, text, tone, extra, habit }); if (arrows) this.b.arrows(arrows);
    announce(this.said); speak(this.said);
  }
  draw({ title, text, tone, extra = '', habit, nav = '' }) {
    this.el.innerHTML = `<div class="coach ${tone} ${nav ? 'walk' : ''}">${wren(tone)}<div class="say">${title ? `<h2>${esc(title)}</h2>` : ''}${text ? `<p class="step">${esc(text)}</p>` : ''}${extra}</div>${nav}${habit ? `<div class="habit">${icon('repeat', 20)}<span>${esc(habit)}</span></div>` : ''}</div>`;
  }
  /** Walk through steps on the board. home = position to return to when closed. */
  walk(r, { home = null, onClose = null, start = true, steps = r.steps } = {}) {
    this.r = r; this.steps = steps; this.home = home; this.onClose = onClose; this.i = 0; this.b.stop();
    if (start) this.show(0); else this.frame();
  }
  frame() {
    const s = this.steps[this.i], n = this.steps.length, last = this.i === n - 1;
    const nav = `<div class="nav"><button class="ib" data-c="prev" aria-label="Previous step" ${this.i ? '' : 'disabled'}>${icon('back')}</button><div class="dots" role="img" aria-label="Step ${this.i + 1} of ${n}">${this.steps.map((_, i) => `<i class="${i === this.i ? 'on' : ''}"></i>`).join('')}</div>${S.look.speak ? `<button class="ib" data-c="say" aria-label="Read aloud">${icon('speak')}</button>` : ''}<button class="ib" data-c="again" aria-label="Show this step again">${icon('repeat')}</button>${last && this.onClose ? `<button class="btn sm pri" data-c="close">Got it</button>` : `<button class="ib" data-c="next" aria-label="Next step" ${last ? 'disabled' : ''}>${icon('next')}</button>`}</div>`;
    this.draw({ title: this.r.title, text: s.text, tone: this.r.tone || 'info', nav, habit: last ? this.r.habit : '' }); this.said = (this.i ? '' : (this.r.title || '') + '. ') + s.text;
  }
  async show(i) {
    this.i = i; const had = document.activeElement?.dataset?.c; this.frame(); if (had) this.el.querySelector(`[data-c="${had}"]:not([disabled])`)?.focus();
    const s = this.steps[i], b = this.b, id = ++b.run; announce(this.said); speak(this.said);
    if (b.fen !== s.fen) b.set(s.fen); else b.arrows([]);
    const c = new Chess(s.fen), has = a => c.get(a.from), mv = s.play?.[0] && uciToMove(s.play[0]), own = a => mv && a.from === mv.from && a.to === mv.to;
    b.marks(s.marks || []); b.arrows((s.arrows || []).filter(a => (!mv ? true : own(a) || (has(a) && a.c === 'bad'))));
    if (!mv) return;
    await wait(animMs() + 520); if (b.run !== id || this.dead) return;
    b.marks([]); const ok = await b.playLine(s.fen, s.play, { gap: 900 });
    if (ok && this.steps?.[i] === s && s.play.length === 1) { const e = new Chess(b.fen); b.arrows((s.arrows || []).filter(a => !own(a) && e.get(a.from) && a.c !== 'bad')); }
  }
  next() { if (!this.steps || this.i >= this.steps.length - 1) return false; this.show(this.i + 1); return true; }
  prev() { if (!this.steps || !this.i) return false; this.show(this.i - 1); return true; }
  close() { const f = this.onClose, h = this.home; this.steps = null; this.b.stop(); this.b.marks([]); if (h) this.b.set(h.fen, { last: h.last }); f?.(); }
  clear() { this.steps = null; this.el.innerHTML = ''; }
  busy(text = 'Looking at the position') { this.steps = null; this.draw({ title: '', text: text + '…', tone: 'info' }); }
}

/** Engine facts plus the coach's explanation for one move. */
export async function explain(fen, uci, { level = S.game.r, book = false, prev = null, depth = 12, signal, pri = 5, movetime = 0 } = {}) {
  const c = new Chess(fen); c.move(uciToMove(uci)); const over = c.isGameOver();
  const [a, r] = await Promise.all([analyse(fen, { depth, multipv: 3, pri, signal, movetime }), over ? null : analyse(c.fen(), { depth, multipv: 1, pri, signal, movetime })]);
  if (!a || (!over && !r)) return null; return coachMove({ fen, uci, lines: a.lines, reply: r?.lines[0], level, book, prev });
}

/**
 * Runs one puzzle on a stage. Coach explains misses straight away and walks through the answer at the end.
 * pz: {fen, first?, start, side, solution, ok?}. Returns {ok, misses, hints, ms, shown}.
 */
export function runPuzzle(st, pz, { quick = false, prompt, hints = true, note = '', onFirst, extra } = {}) {
  const { board, coach } = st, t0 = performance.now(), res = { ok: false, misses: 0, hints: 0, shown: false }; let i = 0, stagei = 0, over = false, told = false; const col = pz.side === 'w' ? 'White' : 'Black';
  return new Promise(done => {
    const first = ok => { if (!told) { told = true; onFirst?.(ok, res); } };
    const finish = ok => { if (over) return; over = true; st.stopPuzzle = null; board.allow(null); res.ok = ok && !res.misses && !res.hints && !res.shown; res.ms = performance.now() - t0; first(res.ok); if (!quick) { const w = coachPuzzle({ fen: pz.start, solution: pz.solution, themes: pz.th, level: S.game.r }); w.title = res.shown ? 'Here is the idea' : res.misses ? 'You got there' : TIT[w.tag] || 'Solved'; w.tone = res.shown ? 'info' : 'good'; res.walk = w; coach.walk(w, { start: res.shown }); } done(res); };
    st.stopPuzzle = () => { over = true; done(null); };
    const cur = () => { const c = new Chess(pz.start); for (let k = 0; k < i; k++) c.move(uciToMove(pz.solution[k])); return c.fen(); };
    const buttons = () => { if (quick) return; st.acts([...(hints ? [['hint', stagei ? 'Another hint' : 'Hint', '', help, 'hint'], ...(res.misses || res.hints > 1 ? [['show', 'Show me', '', reveal]] : [])] : []), ...(extra || [])]); };
    const ask = () => { const f = cur(); if (board.fen !== f) board.set(f, { last: board.last }); board.badge(); board.allow(pz.side, play); buttons(); };
    const help = () => { if (over) return; res.hints++; const f = cur(), u = pz.solution[i], t = hint(f, u, stagei); coach.say(stagei === 0 ? 'Here is a nudge' : '', t, 'info', { extra: note && res.hints === 1 ? `<p class="soft small mt">${note}</p>` : '' }); if (stagei === 1) board.marks([u.slice(0, 2)]); if (stagei === 2) board.arrows([{ from: u.slice(0, 2), to: u.slice(2, 4), c: 'good' }]); stagei = Math.min(2, stagei + 1); buttons(); };
    const reveal = () => { res.shown = true; finish(false); };
    const play = async m => {
      if (over) return; const want = pz.solution[i], f = cur(), alt = i === pz.solution.length - 1 && pz.ok?.includes(m.lan);
      if (m.lan === want || alt || m.san.endsWith('#')) {
        i++; stagei = 0; board.badge(m.to, 'good'); board.marks([]); if (i >= pz.solution.length || m.san.endsWith('#') || alt) { sfx('good'); return finish(true); }
        board.allow(null); await wait(quick ? 180 : 420); if (over) return; const c = new Chess(cur()), r = c.move(uciToMove(pz.solution[i])); i++; board.set(c.fen(), { last: [r.from, r.to], sound: r }); if (!quick) coach.say('Yes. Keep going', 'They have answered. What now?', 'good'); ask(); return;
      }
      res.misses++; first(false); board.badge(m.to, 'bad'); board.shake(); sfx('bad'); board.allow(null);
      if (quick) return finish(false);
      coach.busy('Let me look at that one'); st.acts([['again', 'Try again', 'pri', () => { coach.clear(); intro(true); board.set(f); board.marks([]); ask(); }], ['show', 'Show me', '', reveal]]);
      const e = await explain(f, m.lan, { movetime: 900 }).catch(() => null); if (over || board.o.move) return;
      if (!e) return coach.say('Not this time', 'There is something stronger here. Try again.', 'warn');
      const why = e.steps.filter(s => !s.reveal), fine = e.drop < 10 || !['mistake', 'blunder', 'miss', 'inaccuracy'].includes(e.verdict);
      if (fine || !why.length) coach.say(fine ? 'Close, but there is more' : 'There is something better', fine ? `${m.san} is playable. There is a move here that wins much more.` : `${m.san} lets a big chance go. Look at every check and every capture before you choose.`, 'warn');
      else coach.walk({ ...e, tone: e.tone === 'good' ? 'info' : e.tone, habit: e.habit }, { steps: why });
    };
    const intro = again => coach.say(prompt?.title ?? `${col} to move`, prompt?.text ?? (again ? 'Take your time. What did you miss?' : 'Find the best move.'), 'info');
    (async () => {
      const id = ++board.run; board.o.side !== pz.side && board.flip(pz.side); board.allow(null); board.marks([]); board.stars([]);
      if (!quick) intro(); board.set(pz.first ? pz.fen : pz.start, { anim: !quick });
      if (pz.first) { await wait(quick ? 160 : 480); if (over || board.run !== id) return; const c = new Chess(pz.fen), m = c.move(uciToMove(pz.first)); board.set(c.fen(), { last: [m.from, m.to], sound: m }); }
      ask();
    })();
  });
}
const TIT = { mate: 'Checkmate', backrank: 'Back-rank checkmate', smothered: 'Smothered mate', fork: 'A fork: two targets, one move', pin: 'A pin', skewer: 'A skewer', discovered: 'A discovered attack', discoveredcheck: 'A discovered check', trapped: 'Nowhere to run', promotion: 'A new queen' };
