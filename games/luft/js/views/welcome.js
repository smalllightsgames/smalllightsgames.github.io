import { S, save, setRating } from '../store.js';
import { $, go, on, seg, segs, esc, icon, toast } from '../ui.js';
import { scene, wren } from '../art.js';
import { SOURCES, fromSource, puzzleFromGame, gameFromPuzzle, placement, bandOf } from '../core/rating.js';
import { pick } from '../bank.js';
import { stage, runPuzzle } from '../stage.js';
import { boardPicker, piecePicker, wirePickers, wireBackup } from './settings.js';
import { buildPlan, describe } from '../plan.js';
const ROUNDS = 8;
export default function (root) {
  const d = { exp: null, src: 'chesscom', num: '', days: 4, mins: 10 }; let st = null, alive = true;
  const shell = (n, h) => { st?.end(); st = null; document.documentElement.classList.add('focus'); root.innerHTML = `<div class="welcome"><div class="top"><button class="ib" data-go="back" aria-label="Back">${icon('back')}</button><div class="bar" role="img" aria-label="Step ${n} of 5"><i style="width:${n * 20}%"></i></div></div><div class="in stack" style="gap:18px">${h}</div></div>`; root.querySelector('h1').tabIndex = -1; root.querySelector('h1').focus({ preventScroll: true }); };
  let at = 'hello'; const S0 = {
    hello() { root.innerHTML = `<div class="welcome hi"><div class="first"><div class="in"><h1>Luft</h1><p>A chess trainer with a coach who shows you why. Every mistake, every good move, right there on the board.</p><button class="btn" data-go="exp">Get started</button><button class="lk" data-go="file">I have a Luft backup</button><input type="file" id="file" accept="application/json,.json" hidden></div>${scene}</div></div>`; wireBackup($('#file')); },
    exp() { shell(1, `<h1>How much chess have you played?</h1><div class="stack">${[['new', 'I am brand new', 'Start with how the pieces move'], ['rules', 'I know the rules', 'I have played a few games'], ['some', 'I play now and then', 'I win some, I lose some'], ['rated', 'I have a rating', 'From Chess.com, Lichess or a club']].map(([v, t, s]) => `<button class="opt" data-exp="${v}"><span class="grow">${t}<small>${s}</small></span>${icon('next', 20)}</button>`).join('')}</div>`); },
    rating() { shell(2, `<h1>What is your rating?</h1><p class="soft">Rapid is best if you have it. A rough number is fine. It only sets the starting point.</p>${seg('src', Object.entries(SOURCES).slice(0, 3).map(([k, v]) => [k, k === 'fide' ? 'FIDE or club' : v.label]), d.src, 'Where is it from')}<label class="field"><span>Rating</span><input type="number" inputmode="numeric" id="num" min="100" max="2900" placeholder="400" value="${d.num}"></label><p class="small" id="err" role="alert" style="color:var(--bad)" hidden>Enter a number between 100 and 2900.</p><button class="btn pri full" data-go="place">Continue</button><button class="btn ghost full" data-go="skip-rating">I am not sure</button>`); $('#num').focus(); },
    place() { shell(3, `<h1>Eight quick puzzles</h1><p>They get harder when you solve one and easier when you miss one, so nobody gets them all. It helps me pick the right training for you.</p><div class="coach">${wren('good')}<div class="say"><p>I’m Wren, your coach. Take your time, there is no clock. I’ll explain everything once we start training.</p></div></div><button class="btn pri full" data-go="test">Start</button><button class="btn ghost full" data-go="goal">Skip this</button>`); },
    goal() { shell(4, `<h1>How much time do you have?</h1><p class="soft">${d.ok ? `${d.ok} of ${ROUNDS} solved, so I have a good idea of where to begin. ` : ''}Short and regular beats long and rare. You can miss days without losing anything.</p><div class="field"><span>Days a week</span>${seg('days', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [7, '7']], d.days)}</div><div class="field"><span>Minutes a day</span>${seg('mins', [[5, '5'], [10, '10'], [20, '20'], [30, '30+']], d.mins)}</div><button class="btn pri full" data-go="look">Continue</button>`); },
    look() { shell(5, `<h1>Pick your board</h1><div class="field"><span>Board</span>${boardPicker(6)}</div><div class="field"><span>Pieces</span>${piecePicker(6)}</div><p class="soft small">There are more in Settings.</p><button class="btn pri full" data-go="done">See my plan</button>`); },
    done() {
      finish(); const p = buildPlan(), b = bandOf(S.game.r);
      root.innerHTML = `<div class="welcome"><div></div><div class="in stack" style="gap:18px"><h1>Here is where you start</h1><div class="card sky"><div class="row" style="align-items:flex-end"><span class="big">${Math.round(S.game.r)}</span><span class="soft">give or take ${Math.round(S.game.rd)}</span></div><h2 class="mt">${b.name}</h2><p>${b.line}</p></div><div class="coach good">${wren('good')}<div class="say"><p>${S.game.r < 700 ? 'You do not need to learn openings by heart. We will work on two things: not giving pieces away, and spotting when they do.' : S.game.r < 1400 ? 'We will sharpen your tactics, build simple plans and turn your own mistakes into practice.' : 'We will dig into your own games, tighten your calculation and keep your endgames honest.'}</p></div></div><h2>Today</h2><div class="list">${p.items.map(i => { const x = describe(i); return `<div class="item"><span class="dot">${icon(x.ic, 20)}</span><span class="t"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></span><span class="soft small">${x.mins} min</span></div>`; }).join('')}</div><button class="btn pri full" data-go="app">Let’s begin</button></div></div>`;
    } };
  function finish() {
    if (S.on) return; const base = { new: 200, rules: 350, some: 700, rated: d.num ? fromSource(d.src, d.num) : 500 }[d.exp || 'rules'], rd = d.exp === 'rated' && d.num ? SOURCES[d.src].rd : d.exp === 'new' ? 280 : 220;
    let g = { r: base, rd }; const pz = d.pz || { r: puzzleFromGame(base), rd: 200 };
    if (d.pz && !(d.exp === 'rated' && d.num)) g = { r: Math.max(d.exp === 'some' ? 250 : 150, gameFromPuzzle(d.pz.r)), rd: Math.round(Math.max(150, Math.hypot(d.pz.rd, 110))) };
    S.isNew = d.exp === 'new'; S.knows = !S.isNew; S.goal.days = +d.days; S.goal.mins = +d.mins; S.goal.target = Math.max(300, Math.ceil((g.r + 100) / 100) * 100); S.src = d.exp === 'rated' && d.num ? { src: d.src, num: +d.num } : null; S.playSet = { mode: g.r < 900 ? 'practice' : 'rated', time: '0', side: 'r' }; S.start = Date.now(); S.on = true; S.plan = null;
    setRating('game', g); setRating('puzzle', pz); save();
  }
  async function test() {
    at = 'test'; const start = d.exp === 'rated' && d.num ? fromSource(d.src, d.num) : { rules: 350, some: 650 }[d.exp] || 350; const known = d.exp === 'rated' && d.num, belief = placement(d.exp === 'some' && !known ? 700 : start, known ? 250 : d.exp === 'rules' ? 350 : 500); let me = belief.est(); const used = new Set();
    st = stage(root, { title: 'Puzzle 1 of ' + ROUNDS, back: '#/welcome' }); st.top.querySelector('a').addEventListener('click', e => { e.preventDefault(); show('goal'); }); let ok = 0;
    for (let i = 0; i < ROUNDS && alive && at === 'test'; i++) {
      st.h1.textContent = `Puzzle ${i + 1} of ${ROUNDS}`; let p; try { p = (await pick({ rating: Math.max(420, me.r - 40), n: 3, spread: 60 })).find(x => !used.has(x.id)); } catch { toast('Puzzles could not load. You can do this later.'); return show('goal'); } used.add(p.id); if (!alive || at !== 'test') return;
      let skip; const passed = new Promise(r => (skip = r)); st.acts([['skip', 'I don’t see it', '', () => skip(false)]]);
      const r = await Promise.race([runPuzzle(st, p, { quick: true, hints: false }).then(x => x?.ok), passed, new Promise(r => { st.coach.say(`${p.side === 'w' ? 'White' : 'Black'} to move`, i ? 'Find the best move.' : 'Find the best move. Drag a piece, or tap it and then tap where it should go.', 'info'); })]); if (!alive || at !== 'test') return; st.stopPuzzle?.();
      if (r) ok++; me = belief.seen(p.r, r); st.acts([]); st.board.allow(null); st.coach.say(r ? 'Yes' : 'Next one', r ? 'Well seen.' : 'That one was tricky. Here comes another.', r ? 'good' : 'info'); await new Promise(r => setTimeout(r, 900));
    }
    if (alive && at === 'test') { d.pz = { r: me.r, rd: Math.max(110, me.rd) }; d.ok = ok; show('goal'); }
  }
  const show = k => { at = k; document.documentElement.classList.add('focus'); root.parentNode.scrollTop = 0; S0[k](); };
  const back = { exp: 'hello', rating: 'exp', place: () => (d.exp === 'rated' ? 'rating' : 'exp'), goal: () => (d.exp === 'new' ? 'exp' : 'place'), look: 'goal' };
  on(root, 'click', '[data-exp]', b => { d.exp = b.dataset.exp; show(d.exp === 'rated' ? 'rating' : d.exp === 'new' ? 'goal' : 'place'); });
  on(root, 'click', '[data-go]', b => { let k = b.dataset.go; if (k === 'back') { k = back[at]; k = typeof k === 'function' ? k() : k; } if (k === 'app') return go('#/today'); if (k === 'test') return test(); if (k === 'file') return $('#file').click(); if (k === 'skip-rating') { d.exp = 'some'; d.num = ''; k = 'place'; } else if (at === 'rating' && k === 'place') { const v = +$('#num').value; if (!(v >= 100 && v <= 2900)) { $('#err').hidden = false; $('#num').focus(); return; } d.num = v; } show(k); });
  on(root, 'keydown', '#num', (_, e) => { if (e.key === 'Enter') root.querySelector('[data-go=place]').click(); });
  segs(root, (k, v) => { d[k] = v; }); wirePickers(root); if (S.on) { go('#/today'); return; } show('hello'); return () => { alive = false; st?.end(); };
}
