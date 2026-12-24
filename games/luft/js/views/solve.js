// Every puzzle mode: rated, practice, by theme, review, own mistakes, daily, rush, survival, sprint.
import { feathers } from '../art.js';
import { S, save, log, due, addCard, gradeCard, setRating, skillUp, markSeen, trimCards, award, REVIEW } from '../store.js';
import { esc, icon, dayKey, signed, plural, toast, wait } from '../ui.js';
import { stage, runPuzzle } from '../stage.js';
import { pick, parse, themeName, THEMES, prefetch, seeded } from '../bank.js';
import { update, gameFromPuzzle } from '../core/rating.js';
import { dueLabel } from '../core/srs.js';
import { Chess } from '../chess.js';
import { sfx } from '../sound.js';
import { runLine } from './opening.js';
import { askCard, questionOf } from '../ask.js';
/** What solving a rated puzzle counts for when it took a hint: a draw. A miss is 0 and a clean solve is 1. */
const HINTED = .5;
const mineToPz = c => ({ id: c.id, fen: c.fen, start: c.fen, side: c.fen.split(' ')[1], solution: c.line?.length ? c.line : [c.best], ok: c.ok || [], r: S.puzzle.r, rd: 120, th: [], card: c });
export default function (root, [mode = 'rated'], q) {
  let alive = true, tick = 0; const theme = THEMES[q.get('t')] ? q.get('t') : null; const titles = { rated: 'Rated puzzles', practice: 'Practice', theme: themeName(theme) || 'By theme', review: 'Review', mine: 'My mistakes', daily: 'Daily three', rush: +q.get('m') ? `${q.get('m')}-minute rush` : 'Survival', sprint: 'Sprint' }; if (!titles[mode]) mode = 'rated';
  const st = stage(root, { title: titles[mode], back: mode === 'daily' ? '#/today' : '#/puzzles', right: '<span class="chip" id="sc"></span>' }), sc = st.right.querySelector('#sc'), { coach, board } = st;
  const stat = (p, ok) => { for (const t of p.th) if (THEMES[t]) { const x = (S.themes[t] ||= { n: 0, ok: 0, e: .7 }); x.n++; if (ok) x.ok++; x.e = x.e * .85 + (ok ? .15 : 0); } const g = gameFromPuzzle(p.r + (ok ? 170 : -230)); skillUp(p.th.includes('eg') ? 'endgames' : 'tactics', g, .05); if (p.th.includes('hp')) skillUp('safety', g, .06); if (p.th.includes('qm') || p.th.includes('dm')) skillUp('strategy', g, .06); };
  const missCard = p => { const id = p.card?.id || 'p:' + p.id; if (!p.card) addCard(id, 'pz', { line: p.line }); gradeCard(id, 0); trimCards(); };
  const empty = (t, s, to, l) => { board.set('4k3/8/8/8/8/8/8/4K3 w - - 0 1'); coach.say(t, s, 'good'); st.acts([['go', l, 'pri', () => { location.hash = to; }]]); };
  const fail = () => { coach.say('Puzzles are not on this device yet', 'Connect once and they will be saved for next time.', 'warn'); st.acts([['r', 'Try again', 'pri', () => location.reload()]]); };
  const cont = (label = 'Next puzzle', extra = []) => new Promise(z => st.acts([...extra, ['next', label, 'pri', () => z(true)]]));

  async function endless() {
    let streak = 0, count = 0; sc.textContent = mode === 'rated' ? Math.round(S.puzzle.r) : 'Unrated';
    while (alive) {
      const base = S.puzzle.r - (S.puzzle.r < 900 ? 90 : 50); let p; try { [p] = await pick({ rating: Math.max(410, mode === 'rated' ? base : theme ? base - 40 : base - 80), theme: mode === 'theme' ? theme : null }); } catch { return fail(); } if (!alive) return; if (!p) return empty('No more of these', 'You have solved them all.', '#/puzzles', 'Back');
      let d = 0; const r = await runPuzzle(st, p, { hints: true, note: mode === 'rated' ? 'Solved with a hint, this one counts as a draw.' : '', prompt: mode === 'theme' && !count ? { title: `${p.side === 'w' ? 'White' : 'Black'} to move`, text: `Theme: ${titles.theme.toLowerCase()}.` } : undefined, onFirst: (ok, res) => {
        if (mode !== 'rated') return; const u = update(S.puzzle, { r: p.r, rd: p.rd }, ok ? 1 : res.hints && !res.misses && !res.shown ? HINTED : 0, { floor: 60 }); d = u.delta; setRating('puzzle', u); sc.textContent = Math.round(u.r); sc.className = 'chip ' + (d > 0 ? 'good' : 'bad'); } });
      if (!r || !alive) return; count++; streak = r.ok ? streak + 1 : 0; markSeen(p.id); log('p'); if (r.ok) log('ok'); stat(p, r.ok); if (!r.ok) missCard(p); prefetch(S.puzzle.r); if (streak === 5) award('five', 'Five in a row');
      const bits = [mode === 'rated' ? `<span class="chip ${d > 0 ? 'good' : d < 0 ? 'bad' : ''}">${signed(d)}</span>` : '', r.hints ? '<span class="chip">Hint used</span>' : '', `<span class="chip">Puzzle ${p.r}</span>`, ...p.th.filter(t => THEMES[t]).slice(0, 3).map(t => `<span class="chip">${themeName(t)}</span>`), streak > 2 ? `<span class="chip good">${streak} in a row</span>` : '', !r.ok ? '<span class="chip">Saved for review</span>' : ''];
      st.body.innerHTML = `<div class="row wrap" style="gap:6px">${bits.join('')}</div>`; await cont(); if (!alive) return; st.body.innerHTML = ''; board.badge();
    }
  }
  async function review(list, again) {
    const n = list.length; let ok = 0; if (!n) return empty('Nothing to review', mode === 'mine' ? 'Play a game and go through it with me. The moments you missed will collect here.' : 'Everything you missed is resting. It comes back when it is about to fade.', mode === 'mine' ? '#/play' : '#/solve/rated', mode === 'mine' ? 'Play a game' : 'Solve something new');
    for (let i = 0; i < n && alive; i++) {
      const c = list[i]; sc.textContent = `${i + 1} of ${n}`; let r, p;
      if (c.kind === 'op') { r = await runLine(st, c, true); if (!r || !alive) return; gradeCard(c.id, r.misses ? (r.misses > 2 ? 0 : 1) : 2); skillUp('openings', S.game.r + (r.misses ? -120 : 160), .1); log('o'); }
      else if (c.kind === 'ls') { r = await askCard(st, c); if (!r || !alive) return; gradeCard(c.id, r.ok ? 2 : r.misses === 1 && !r.shown ? 1 : 0); }
      else { p = c.kind === 'mine' ? mineToPz(c) : parse(c.line); r = await runPuzzle(st, p, { prompt: c.kind === 'mine' ? { title: 'From your own game', text: `You played ${c.playedSan} here. Find something better.` } : { title: `${p.side === 'w' ? 'White' : 'Black'} to move`, text: 'You have met this one before.' } }); if (!r || !alive) return; gradeCard(c.id, r.ok ? (r.ms < 9000 ? 3 : 2) : r.misses + r.hints <= 1 && !r.shown ? 1 : 0); if (c.kind === 'pz') stat(p, r.ok); }
      log('rv'); if (r.ok) ok++; const now = S.cards[c.id]; st.body.innerHTML = `<div class="row wrap"><span class="chip ${r.ok ? 'good' : ''}">Back ${dueLabel(now)}</span></div>`; await cont(i < n - 1 ? 'Next' : 'Finish'); st.body.innerHTML = '';
    }
    if (!alive) return; const left = again(); board.allow(null); coach.say('Review done', `${ok} of ${n} right first time.${left ? ` ${plural(left, 'more')} waiting whenever you like.`.replace('mores', 'more') : ''}`, 'good'); st.acts([['back', 'Today', '', () => { location.hash = '#/today'; }], left ? ['more', 'Keep going', 'pri', () => start()] : ['p', 'New puzzles', 'pri', () => { location.hash = '#/solve/rated'; }]]);
  }
  async function daily() {
    const key = dayKey(), rng = seeded('luft' + key), b = Math.round(S.puzzle.r / 100) * 100; if (S.best.daily?.[key]) { const x = S.best.daily[key]; return empty(`${x.ok} of 3 today`, 'Three new ones tomorrow.', '#/puzzles', 'More puzzles'); }
    let ok = 0, list; try { list = []; for (const o of [-180, 0, 200]) list.push((await pick({ rating: Math.max(430, b + o), rng, seen: false }))[0]); } catch { return fail(); }
    for (let i = 0; i < 3 && alive; i++) { const p = list[i]; sc.textContent = `${i + 1} of 3`; const r = await runPuzzle(st, p, { prompt: { title: ['The easier one', 'The fair one', 'The hard one'][i], text: `${p.side === 'w' ? 'White' : 'Black'} to move.` } }); if (!r || !alive) return; if (r.ok) ok++; else missCard(p); log('p'); if (r.ok) log('ok'); stat(p, r.ok); markSeen(p.id); await cont(i < 2 ? 'Next' : 'Finish'); }
    if (!alive) return; S.best.daily = { ...Object.fromEntries(Object.entries(S.best.daily || {}).slice(-60)), [key]: { ok } }; save(); sfx('win'); if (ok) feathers(ok * 6); coach.say(`${ok} of 3`, ok === 3 ? 'All three, hard one included. Lovely.' : 'See you tomorrow for three more.', 'good'); st.acts([['t', 'Today', 'pri', () => { location.hash = '#/today'; }]]);
  }
  async function timed() {
    const mins = +q.get('m') || 0, sprint = mode === 'sprint', key = sprint ? 'sprint' : 'rush' + mins; let left = mins * 60, el = 0, score = 0, lives = 3, stop = null; const missed = [];
    board.set('4k3/8/8/8/8/8/8/4K3 w - - 0 1'); const head = () => { sc.className = 'chip' + (mins && left <= 20 ? ' bad' : ''); sc.textContent = mins ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : sprint ? `${el} s` : 'No clock'; st.body.innerHTML = `<div class="row" style="justify-content:space-between"><span><span class="big">${score}</span> <span class="soft">${sprint ? 'of 10' : 'solved'}</span></span>${sprint ? '' : `<span class="row" style="gap:4px;color:var(--bad)" role="img" aria-label="${lives} lives left">${[0, 1, 2].map(i => `<span style="opacity:${i < lives ? 1 : .22}">${icon('heart', 24)}</span>`).join('')}</span>`}</div>`; };
    head(); coach.say(titles[mode], sprint ? 'Ten puzzles below your level. How fast can you see them?' : mins ? `As many as you can in ${mins} minutes. Three misses ends it.` : 'No clock. Three misses ends it.', 'info'); await new Promise(z => st.acts([['go', 'Start', 'pri', z]])); if (!alive) return; st.acts([]); coach.clear();
    let run = true; const over = new Promise(z => (stop = z)), t0 = Date.now(); tick = setInterval(() => { el = Math.floor((Date.now() - t0) / 1000); if (mins) { left = Math.max(0, mins * 60 - el); if (!left && run) { run = false; stop(); } } head(); }, 500);
    let level = sprint ? Math.max(430, S.puzzle.r - 350) : Math.max(430, Math.min(900, S.puzzle.r - 450)), queue = [];
    const more = async () => { const x = await pick({ rating: level, n: 2, spread: 70 }); queue.push(...x.filter(p => !queue.some(k => k.id === p.id))); }; try { await more(); } catch { clearInterval(tick); return fail(); }
    while (run && alive) {
      const p = queue.shift(); if (!p) { await more(); continue; } level += sprint ? 4 : score < 10 ? 32 : 45; if (queue.length < 1) more().catch(() => {}); markSeen(p.id);
      const r = await Promise.race([runPuzzle(st, p, { quick: true }), over]); if (!r || !alive) break; log('p'); if (r.ok) { log('ok'); score++; } else { missed.push(p); missCard(p); if (!sprint) lives--; } stat(p, r.ok); head(); if (!sprint && lives <= 0) break; if (sprint && score >= 10) break; await wait(r.ok ? 170 : 520);
    }
    clearInterval(tick); if (!alive) return; run = false; st.stopPuzzle?.(); board.allow(null); el = Math.round((Date.now() - t0) / 1000); sfx('win'); const best = S.best[key], isBest = sprint ? !best || el < best : score > (best || 0); if (isBest) S.best[key] = sprint ? el : score; save(); head();
    coach.say(isBest && best ? 'A new best' : sprint ? `${el} seconds` : `${score} solved`, sprint ? (missed.length ? `${plural(missed.length, 'miss', 'misses')} along the way.` : 'Not one miss.') : best && !isBest ? `Your best is ${best}.` : 'Speed comes from seeing the same shapes again and again.', 'good', { extra: missed.length ? '<p class="mt">Shall we go through the ones you missed?</p>' : '' });
    st.acts([...(missed.length ? [['walk', `Go through ${plural(missed.length, 'miss', 'misses')}`, 'pri', async () => { st.body.innerHTML = ''; for (const [i, p] of missed.entries()) { sc.textContent = `${i + 1} of ${missed.length}`; const r = await runPuzzle(st, p, {}); if (!r || !alive) return; await cont(i < missed.length - 1 ? 'Next' : 'Finish'); } if (alive) { coach.say('Good work', 'They will come back in your review, so you can prove you have them.', 'good'); st.acts([['b', 'Back to puzzles', 'pri', () => { location.hash = '#/puzzles'; }]]); } }]] : []), ['again', 'Go again', missed.length ? '' : 'pri', () => start()]]);
  }
  function start() {
    if (mode === 'review') { for (const c of Object.values(S.cards)) if (c.kind === 'ls' && !questionOf(c)) delete S.cards[c.id]; /* a lesson that has since been rewritten */ const k = q.get('k'), f = () => due(k ? [k] : REVIEW); return review(f().slice(0, 12), () => f().length); }
    if (mode === 'mine') { const f = () => Object.values(S.cards).filter(c => c.kind === 'mine').sort((a, b) => a.due - b.due); return review(f().slice(0, 10), () => 0); }
    return mode === 'daily' ? daily() : mode === 'rush' || mode === 'sprint' ? timed() : endless();
  }
  start(); return () => { alive = false; clearInterval(tick); st.stopPuzzle?.(); st.end(); };
}
