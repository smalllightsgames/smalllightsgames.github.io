// A live game against a bot, with the coach alongside.
import { S, save, setRating, log, award, skillUp } from '../store.js';
import { $, esc, icon, wait, toast, sheet, signed, announce } from '../ui.js';
import { Chess } from '../chess.js';
import { stage, explain } from '../stage.js';
import { analyse } from '../engine.js';
import { chooseMove, kFromRating, skill } from '../core/bots.js';
import { botById, matched, face } from '../botlist.js';
import { update, preview, WEIGHT, isProvisional } from '../core/rating.js';
import { hint, theirMove } from '../core/coach.js';
import { uciToMove, exchange, balance } from '../core/tactics.js';
import { VAL } from '../core/evalmath.js';
import { openingNames, nameKey } from '../bank.js';
import { sfx } from '../sound.js';
import { feathers } from '../art.js';
import { bust } from '../chars.js';
/** Asking for help part way through a relaxed game turns it into practice. Once it is under way, the result is charged first, as a loss. */
const LATE = 8; // half-moves
function charge(g) { const u = update(S.game, { r: g.bot.r, rd: 60 }, 0, { weight: WEIGHT[g.mode] }); g.delta = u.delta; g.paid = true; setRating('game', u); }
/** Close a game, apply the rating change, store it. */
export function settle(g, res, how) {
  if (g.over) return g; g.over = true; g.res = res; g.how = how; const w = g.help ? 0 : WEIGHT[g.mode]; g.from = Math.round(S.game.r);
  if (w && g.moves.length > 1) { const u = update(S.game, { r: g.bot.r, rd: 60 }, res === 'win' ? 1 : res === 'draw' ? .5 : 0, { weight: w }); g.delta = u.delta; setRating('game', u); if (u.r >= S.goal.target) { award('goal' + S.goal.target, 'Rating goal'); g.goal = S.goal.target; S.goal.target += 100; } }
  if (g.moves.length > 1) { S.games.push({ id: g.id, t: g.t, bot: g.bot, side: g.side, mode: g.help && g.mode !== 'practice' ? 'practice' : g.mode, moves: g.moves.join(' '), res, how, delta: g.delta || 0 }); if (S.games.length > 150) S.games.splice(0, S.games.length - 150); if (g.moves.length >= 12) log('g'); if (res === 'win') award('win1', 'First win'); }
  save(); return g;
}
export default function (root) {
  const g = S.current; if (!g) { location.hash = '#/play'; return; } const bot = { ...(botById(g.bot.id) || matched(g.bot.r)), ...g.bot }, me = g.side, opp = me === 'w' ? 'b' : 'w', c = new Chess(), hist = g.moves.map(u => c.move(uciToMove(u)));
  const st = stage(root, { title: bot.name, back: '#/play', side: me, who: true, right: `<button class="ib" id="fl" aria-label="Turn the board">${icon('flip')}</button>` }), { board, coach } = st; let alive = true, busy = false, stage3 = 0, last = null, lastSay = 0, timer = 0, stamp = 0, names = {}; openingNames().then(n => (names = n)); const k = kFromRating(bot.r), coached = () => S.coach.live && (g.help || g.mode === 'relaxed');
  $('#fl').onclick = () => { board.flip(); rows(); };
  const fmt = s => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : s >= 10 ? '0:' + String(Math.floor(s)).padStart(2, '0') : s.toFixed(1));
  function rows() {
    const cap = col => { const n = { p: 8, n: 2, b: 2, r: 2, q: 1 }, t = {}; c.board().flat().forEach(p => { if (p && p.color !== col) t[p.type] = (t[p.type] || 0) + 1; }); const o = col === 'w' ? 'b' : 'w'; return ['q', 'r', 'b', 'n', 'p'].map(x => `<i class="${o + x.toUpperCase()}"></i>`.repeat(Math.max(0, n[x] - (t[x] || 0)))).join(''); }, bal = balance(c, me);
    const row = (col, f, nm, r) => `${f}<div><div>${esc(nm)} <span class="soft" style="font-weight:500">${r}</span></div><div class="cap">${cap(col)}${(col === me ? bal : -bal) > 0 ? `<em>+${Math.abs(bal)}</em>` : ''}</div></div>${g.clock ? `<span class="clock ${c.turn() === col && !g.over ? 'on' : ''} ${g.clock[col] < 20 ? 'low' : ''}" data-ck="${col}">${fmt(g.clock[col])}</span>` : ''}`;
    const mine = row(me, `<span class="face" style="--fc:#7db9f3">${bust(me + 'K', 'glad')}</span>`, S.name || 'You', Math.round(S.game.r)), his = row(opp, face(bot), bot.name, bot.r), top = board.side !== me; st.op.innerHTML = top ? mine : his; st.me.innerHTML = top ? his : mine;
  }
  st.body.innerHTML = '<div class="why" hidden></div><div class="mvs" role="group" aria-label="Moves so far" hidden></div>'; const [whyEl, strip] = st.body.children;
  /** The moves so far, in one row that scrolls sideways. Only new moves are added to the page. */
  function moveStrip(on = hist.length - 1) {
    strip.hidden = !hist.length; while (strip.childElementCount > hist.length) strip.lastElementChild.remove();
    for (let i = strip.childElementCount; i < hist.length; i++) { const b = document.createElement('button'); b.dataset.ply = i; b.textContent = hist[i].san; if (!(i % 2)) b.dataset.n = i / 2 + 1 + '.'; strip.append(b); }
    strip.querySelector('.on')?.classList.remove('on'); strip.children[on]?.classList.add('on'); if (on === hist.length - 1) requestAnimationFrame(() => { strip.scrollLeft = 1e6; });
  }
  function side() { const v = last && coached(); whyEl.hidden = !v; whyEl.innerHTML = v ? `<button class="item" id="why"><span class="chip ${last.tone}">${last.label}</span><span class="t"><b>${esc(last.san)}</b></span><span class="lk">Why?</span></button>` : ''; moveStrip(); }
  st.body.addEventListener('click', e => { if (e.target.closest('#why') && last) { const was = board.o.move, l = last; busy = true; coach.walk(l, { home: { fen: c.fen(), last: lastSq() }, onClose: () => { busy = false; resume(); } }); } const p = e.target.closest('[data-ply]'); if (p && !busy) { const n = +p.dataset.ply, m = hist[n]; board.set(m.after, { last: [m.from, m.to] }); moveStrip(n); if (n < hist.length - 1) st.acts([['live', 'Back to the game', 'pri', () => { board.set(c.fen(), { last: lastSq() }); moveStrip(); resume(); }]]); else resume(); } });
  const lastSq = () => { const m = hist.at(-1); return m && [m.from, m.to]; };
  function acts() { if (g.over) return; const flag = ['quit', 'Resign', '', quit, 'flag']; st.acts(g.mode === 'rated' && !g.help ? [flag] : [['hint', stage3 ? 'More' : 'Hint', '', doHint, 'hint'], ['undo', 'Take back', '', takeBack, 'undo'], flag]); }
  const useHelp = async w => { if (g.help) return true; if (g.mode === 'rated') return false; const late = g.moves.length >= LATE, y = await sheet(`<h2>Turn this into a practice game?</h2><p class="mt">${w} are for practice. ${late ? `The game carries on, but it is well under way, so for your rating it counts as a loss (${signed(preview(S.game, { r: bot.r, rd: 60 }, { weight: WEIGHT[g.mode] }).loss)}).` : 'The game carries on, but your rating will not change.'}</p><div class="row mt2"><button class="btn grow" data-v="">Keep it ${g.mode}</button><button class="btn pri grow" data-v="y">Make it practice</button></div>`) === 'y'; if (y) { if (late) charge(g); g.help = true; save(); rows(); } return y; };
  async function doHint() { if (c.turn() !== me || busy) return; if (!await useHelp('Hints')) return; const f = c.fen(), a = await analyse(f, { depth: 12, multipv: 3, pri: 6 }); if (!a || !alive || c.fen() !== f) return; const u = a.lines[0].uci; coach.say(['An idea', 'The piece', 'The move'][stage3], hint(f, u, stage3), 'info'); if (stage3 === 1) board.marks([u.slice(0, 2)]); if (stage3 === 2) board.arrows([{ from: u.slice(0, 2), to: u.slice(2, 4), c: 'good' }]); stage3 = Math.min(2, stage3 + 1); acts(); }
  async function takeBack() { if (busy || c.turn() !== me || g.moves.length < 2) return; if (!await useHelp('Takebacks')) return; c.undo(); c.undo(); hist.splice(-2); g.moves.splice(-2); last = null; stage3 = 0; save(); board.marks([]); board.set(c.fen(), { last: lastSq() }); rows(); side(); coach.say('Back one move', 'Same position, fresh eyes. What did they threaten?', 'info'); yours(); }
  async function quit() { const lose = !g.help && g.moves.length > 1, pv = preview(S.game, { r: bot.r, rd: 60 }, { weight: WEIGHT[g.mode] }); const v = await sheet(`<h2>Stop here?</h2><p class="mt">${lose ? `Resigning counts as a loss (${signed(pv.loss)}).` : 'This is a practice game, so nothing changes.'}${c.moveNumber() < 12 ? '' : ' At this level almost any position can still turn around.'}</p><div class="stack mt2"><button class="btn pri" data-v="">Play on</button>${g.moves.length > 20 ? '<button class="btn" data-v="d">Offer a draw</button>' : ''}<button class="btn bad" data-v="r">Resign</button></div>`); if (!alive || g.over) return; if (v === 'r') end('loss', 'resigning'); if (v === 'd') { const a = await analyse(c.fen(), { depth: 12, multipv: 1, pri: 7 }), cp = (a?.lines[0].cp || 0) * (c.turn() === opp ? 1 : -1); if (cp < 30) end('draw', 'agreement'); else toast(`${bot.name} would rather play on.`); } }
  function clockRun() { clearInterval(timer); if (!g.clock || g.over) return; stamp = performance.now(); timer = setInterval(() => { const n = performance.now(), t = c.turn(); if (!busy || t === opp) g.clock[t] = Math.max(0, g.clock[t] - (n - stamp) / 1000); stamp = n; const e = root.querySelector(`[data-ck=${t}]`); if (e) { e.textContent = fmt(g.clock[t]); e.classList.toggle('low', g.clock[t] < 20); } if (!g.clock[t]) { const other = t === me ? opp : me, can = c.board().flat().filter(p => p && p.color === other).length > 1; end(can ? (t === me ? 'loss' : 'win') : 'draw', 'time'); } }, 100); }
  const tickOver = col => { if (g.clock) g.clock[col] += g.time[1]; };
  function checkEnd() { if (!c.isGameOver()) return false; if (c.isCheckmate()) end(c.turn() === me ? 'loss' : 'win', 'checkmate'); else end('draw', c.isStalemate() ? 'stalemate' : c.isThreefoldRepetition() ? 'repetition' : c.isInsufficientMaterial() ? 'too few pieces to win' : 'the 50-move rule'); return true; }
  function resume() { if (g.over) return showEnd(); acts(); if (c.turn() === me) yours(true); }
  function yours(quiet) { if (!alive || g.over) return; const f = c.fen(); board.allow(me, onMove); if (!quiet) { stage3 = 0; } acts(); if (coached() || S.coach.warn && g.help) analyse(f, { depth: 12, multipv: 3, pri: 1, movetime: 1500 }); }
  async function onMove(m) {
    if (busy || g.over) return; const f = c.fen(), prev = hist.at(-1) || null; board.allow(null); board.marks([]); st.acts([]);
    const test = new Chess(f); test.move(m); const book = !!names[nameKey(test.fen())]; let e = null; const need = coached() || (g.help && S.coach.warn), job = need ? explain(f, m.lan, { book, prev, movetime: 700 }).catch(() => null) : null;
    if (g.help && S.coach.warn && !test.isGameOver()) {
      busy = true; e = await job; if (!alive) return; busy = false;
      if (e && ['mistake', 'blunder'].includes(e.verdict) && e.drop >= 12 && !g.warned?.includes(f + m.lan)) {
        busy = true; const back = () => { busy = false; board.badge(); board.set(f, { last: lastSq() }); coach.say('Good. Look again', 'What are they threatening, and what is loose?', 'info'); yours(); }, on = () => { busy = false; (g.warned ||= []).push(f + m.lan); board.badge(); board.set(test.fen(), { last: [m.from, m.to] }); commit(m, e, f); };
        const w = { hanging: 'leaves something unprotected', badtrade: 'loses a trade', mate: 'puts your king in danger', missedthreat: 'does not deal with their threat', fork: 'walks into a double attack', missmate: 'misses something big', misstactic: 'misses something big', stalemate: 'ends the game in stalemate' }[e.tag] || 'has a problem';
        sfx('bad'); board.badge(m.to, 'warn'); coach.say('Hold on', `${m.san} ${w}. What would you do next if you were them?`, 'warn'); const A = [['back', 'Take it back', 'pri', back, 'undo'], ['why', 'Show me', '', () => { coach.walk(e, { steps: e.steps.filter(s => !s.reveal).length ? e.steps.filter(s => !s.reveal) : e.steps }); st.acts([A[0], A[2]]); }], ['on', 'Play it', '', on]]; st.acts(A); return;
      }
    }
    commit(m, e, f, job);
  }
  async function commit(m, e, f, job) {
    hist.push(c.move(m)); g.moves.push(m.lan); tickOver(me); last = null; save(); rows(); side(); if (checkEnd()) return; const ply = g.moves.length; theirs();
    if (!e && job) e = await job; if (!alive || !e || !coached() || g.moves.length < ply || g.moves.length > ply + 1 || g.over) return; last = e; if (['mistake', 'blunder', 'miss'].includes(e.verdict)) (g.bad ||= []).push(ply); side(); if (g.moves.length === ply) remark(e);
  }
  /** A short remark on the player's move: always for errors, now and then for good moves. */
  function remark(e) { if (busy) return; const say = ['great', 'blunder', 'mistake', 'miss', 'inaccuracy'].includes(e.verdict) || ['fork', 'pin', 'skewer', 'discovered', 'free', 'goodtrade', 'saved', 'stopmate', 'castle', 'trapped', 'sacrifice'].includes(e.tag) || g.moves.length - lastSay > 6; if (!say) { coach.say('', e.verdict === 'book' ? `${e.san} is a known opening move.` : `${e.san} is fine.`, 'good'); return; } lastSay = g.moves.length; coach.say(e.title, e.steps[0].text, e.tone); }
  async function theirs() {
    const f = c.fen(), t0 = performance.now(), sk = skill(k), quick = g.clock && g.clock[opp] < 30; board.allow(null); let u = null; const n = hist.length, scr = bot.script?.[opp], half = Math.floor(n / 2);
    if (scr && half < scr.length) { const s = uciToMove(scr[half]), lm = c.moves({ verbose: true }).find(x => x.from === s.from && x.to === s.to); if (lm) { const d = new Chess(f); d.move(lm); if (d.isCheckmate() || exchange(d, lm.to).gain - (lm.captured ? VAL[lm.captured] : 0) <= 0) u = lm; } }
    if (!u) { const a = await analyse(f, { depth: sk.depth, multipv: sk.width, pri: 9, movetime: 900 }); if (!alive || g.over || c.fen() !== f) return; if (!a) return end('draw', 'an engine problem');
      if (n < 12 && Math.random() < (bot.r < 600 ? .35 : .8)) { const b = c.moves({ verbose: true }).filter(x => { const d = new Chess(f); d.move(x); const l = a.lines.find(q => q.uci === x.lan); return names[nameKey(d.fen())] && l && l.cp >= a.lines[0].cp - (bot.r < 1000 ? 70 : 45); }); if (b.length) u = b[Math.floor(Math.random() * Math.min(b.length, 6))]; }
      u ||= chooseMove(c, a.lines, k, { style: bot.style }); if (bot.r >= 1600 && a.lines[0].cp < -1100) { g.low = (g.low || 0) + 1; if (g.low >= 4) return end('win', 'resignation'); } else g.low = 0; }
    const think = quick ? 200 : 360 + Math.random() * 440 + (coached() && last && last.tone !== 'good' ? 700 : 0); await wait(Math.max(0, think - (performance.now() - t0))); while (busy && alive) await wait(120); if (!alive || g.over || c.fen() !== f) return;
    const m = c.move(u); hist.push(m); g.moves.push(m.lan); tickOver(opp); save(); board.set(c.fen(), { last: [m.from, m.to], sound: m }); announce(`${bot.name} plays ${m.san}`); rows(); side(); if (checkEnd()) return; yours();
    if (g.help && S.coach.live) { const w = theirMove(f, m.lan); if (w && (S.game.r < 1400 || w.tone === 'bad')) coach.say(w.title, w.text, w.tone, { arrows: S.game.r < 1000 ? w.arrows : null }); }
  }
  function end(res, how) { if (g.over) return; clearInterval(timer); settle(g, res, how); board.allow(null); busy = false; sfx(res === 'win' ? 'win' : 'end'); if (res === 'win') feathers(); rows(); showEnd(); }
  function showEnd() {
    const r = g.res, t = r === 'win' ? 'You won' : r === 'draw' ? 'A draw' : g.how === 'resigning' ? 'Game over' : `${bot.name} won`, moved = g.paid || !g.help && g.mode !== 'practice' && g.moves.length > 1;
    const how = { checkmate: 'by checkmate', resigning: 'You resigned', resignation: `${bot.name} resigned`, time: 'on time', stalemate: 'by stalemate', repetition: 'the same position came up three times', agreement: 'by agreement' }[g.how] || `by ${g.how}`; coach.say(t, `${how[0].toUpperCase() + how.slice(1)}. ${r === 'win' ? 'Let’s look at what you did well, and the one or two moments that could have gone wrong.' : r === 'draw' ? 'There will be a moment where one of you could have won it. Shall we find it?' : 'Every strong player has lost thousands of these. Let’s find the moment it turned, so it does not catch you twice.'}`, r === 'win' ? 'good' : 'info', { extra: moved ? `<div class="row mt"><span class="big">${Math.round(S.game.r)}</span><span class="chip ${g.delta > 0 ? 'good' : g.delta < 0 ? 'bad' : ''}">${signed(g.delta || 0)}</span><span class="soft small">give or take ${Math.round(S.game.rd)}${isProvisional(S.game.rd) ? '. Big swings are normal while I learn your level' : ''}</span></div>${g.goal ? `<p class="mt"><b>You reached your goal of ${g.goal}.</b> Next stop, ${S.goal.target}.</p>` : ''}` : '' }); side();
    st.acts(g.moves.length > 3 ? [['again', 'New game', '', () => { location.hash = '#/play'; }], ['rev', 'Go through it', 'pri', () => { location.hash = '#/review/' + g.id; }]] : [['again', 'New game', 'pri', () => { location.hash = '#/play'; }]]);
  }
  board.set(c.fen(), { anim: false, last: lastSq() }); rows(); side(); if (g.over) showEnd(); else { clockRun(); if (!g.moves.length) coach.say(`You are ${me === 'w' ? 'White' : 'Black'}`, g.help ? (S.game.r < 700 ? 'Before each move, ask: can they take it? I will speak up if something is about to go wrong.' : 'I am here if you want an idea or a second look.') : g.mode === 'relaxed' ? 'I will comment as we go. No warnings, though: you are in charge.' : 'Rated game, so I will stay quiet. Afterwards we go through it together.', 'info'); else coach.say('Welcome back', 'Take a moment to look around the board before you move.', 'info'); if (c.turn() === me) yours(); else theirs(); }
  return () => { alive = false; clearInterval(timer); save(); st.end(); };
}
