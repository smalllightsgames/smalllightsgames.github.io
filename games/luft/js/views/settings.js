import { S, save, exportData, importData, reset, setRating, flush } from '../store.js';
import { $, $$, on, seg, segs, esc, icon, toast, sheet, dayKey, plural } from '../ui.js';
import { BOARDS, PIECES, applyLook, boardImage, pieceSet } from '../look.js';
import { SOURCES, fromSource, puzzleFromGame } from '../core/rating.js';
import { sfx, speak } from '../sound.js';
import { engineState } from '../engine.js';
import { Board } from '../board.js';
/** Loads a backup chosen in a file input, after showing what is inside it. Used here and on the first screen. */
export function wireBackup(input) {
  input.addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const txt = await f.text(), j = JSON.parse(txt); if (j?.v !== 1 || !j.game || !j.puzzle) throw new Error('not a backup');
      if (await sheet(`<h2>Load this backup?</h2><p class="mt">It replaces the progress in this browser. The backup has ${plural(+j.games?.length || 0, 'game')} and a rating of ${Math.round(+j.game.r || 0)}.</p><div class="row mt2"><button class="btn grow" data-v="">Cancel</button><button class="btn pri grow" data-v="y">Load it</button></div>`) === 'y') { importData(txt); location.hash = '#/today'; location.reload(); }
    } catch { toast('That file is not a Luft backup.'); }
    e.target.value = '';
  });
}
export const boardPicker = n => `<div class="sw" data-pick="board">${BOARDS.slice(0, n).map(b => `<button data-id="${b.id}" aria-pressed="${S.look.board === b.id}"><span class="pv" style='background-image:${boardImage(b.id, 2)}'></span>${b.name}</button>`).join('')}</div>`;
export const piecePicker = n => `<div class="sw" data-pick="pieces">${PIECES.slice(0, n).map(([id, t]) => `<button data-id="${id}" aria-pressed="${S.look.pieces === id}"><span class="pv pc" data-set="${id}"></span>${t}</button>`).join('')}</div>`;
export function wirePickers(root, fn) {
  // Piece previews are drawn only when they scroll into view, one set at a time.
  const draw = p => pieceSet(p.dataset.set).then(s => { p.innerHTML = ['wK', 'bN', 'wP', 'bQ'].map((k, i) => `<i style='left:${i % 2 * 48}%;top:${i > 1 ? 48 : 0}%;background-image:${s[k]}'></i>`).join(''); }).catch(() => {});
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); draw(e.target); } }), { rootMargin: '80px' });
  const fill = () => $$('[data-set]:empty', root).forEach(p => io.observe(p));
  new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.querySelector?.('[data-set]')))) fill(); }).observe(root, { childList: true, subtree: true }); fill();
  on(root, 'click', '[data-pick] button', async b => { const k = b.parentNode.dataset.pick; S.look[k] = b.dataset.id; $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); save(); await applyLook(); sfx('move'); fn?.(); });
}
const tog = (k, t, s, v) => `<label class="tog"><span>${t}${s ? `<small>${s}</small>` : ''}</span><input type="checkbox" role="switch" data-t="${k}" ${v ? 'checked' : ''}></label>`;
export default function (root) {
  const L = S.look;
  root.innerHTML = `<div class="page"><header><h1>Settings</h1></header><div class="two"><div class="stack" style="gap:34px">
  <section class="stack"><h2>Board and pieces</h2><div style="max-width:300px;width:100%"><div id="pre"></div></div>${boardPicker()}<h3 class="mt">Pieces</h3>${piecePicker()}</section>
  <section class="stack"><h2>Look and feel</h2><div class="field"><span>Colours</span>${seg('mode', [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']], L.mode)}</div><div class="field"><span>Piece movement</span>${seg('anim', [['off', 'None'], ['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']], L.anim)}</div><div class="field"><span>Text size</span>${seg('text', [['normal', 'Normal'], ['large', 'Large']], L.text)}</div>${tog('look.sound', 'Sounds', '', L.sound)}${tog('look.coords', 'Letters and numbers on the board', '', L.coords)}${tog('look.dots', 'Show where a piece can go', '', L.dots)}${tog('look.contrast', 'High contrast', 'Stronger text and borders', L.contrast)}</section></div>
  <div class="stack" style="gap:34px"><section class="stack"><h2>Coach</h2>${tog('look.speak', 'Read aloud', 'Uses your device’s own voice', L.speak)}${tog('coach.live', 'Comment during coached games', 'After your moves and theirs', S.coach.live)}${tog('coach.warn', 'Warn me before a big mistake', 'Practice games only. You always get the last word', S.coach.warn)}</section>
  <section class="stack"><h2>Goals</h2><label class="field"><span>Your name</span><input type="text" id="name" maxlength="24" value="${esc(S.name)}" placeholder="Optional" autocomplete="off"></label><div class="field"><span>Days a week</span>${seg('days', [2, 3, 4, 5, 7].map(x => [x, x]), S.goal.days)}</div><div class="field"><span>Minutes a day</span>${seg('mins', [[5, '5'], [10, '10'], [20, '20'], [30, '30+']], S.goal.mins)}</div><label class="field"><span>Rating goal</span><input type="number" id="target" min="200" max="2800" step="50" value="${S.goal.target}"></label></section>
  <section class="stack"><h2>Rating</h2><p class="soft">Now at ${Math.round(S.game.r)}, give or take ${Math.round(S.game.rd)}. If your rating somewhere else has moved, you can set it again.</p><div><button class="btn" data-do="rating">Set my rating</button></div></section>
  <section class="stack"><h2>Your data</h2><p class="soft">Everything stays in this browser. Nothing is sent anywhere. Save a backup if you want to move to another device.</p><div class="row wrap"><button class="btn" data-do="export">${icon('download', 20)}Save backup</button><button class="btn" data-do="import">${icon('upload', 20)}Load backup</button></div><div><button class="btn ghost bad" data-do="reset">Start again from nothing</button></div><input type="file" id="file" accept=".json,application/json" hidden></section>
  <section class="stack"><h2>About Luft</h2><p class="soft">In chess, luft is a breathing space for the king. Ratings here use the Glicko system. They are an estimate for this app, not an official Chess.com number, and the bots’ ratings are approximate too.</p><details><summary>Credits and licences</summary><div class="stack small soft"><p>Engine: Stockfish 19, through <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a>, GPLv3. <a href="engine/COPYING-GPLv3.txt">Licence</a>.</p><p>Rules: chess.js by Jeff Hlywa, BSD-2. Puzzles: Lichess puzzle database, public domain (CC0). Opening names: lichess-org/chess-openings.</p><p>Pieces: Classic by Colin M.L. Burnett and Tournament by Armando Hernandez Marroquin, GPLv2+. Carved, Slim and Fantasy by Maurizio Monge, MIT. Bold by Alexis Luengas, Apache 2.0. Terracotta by RhosGFX, CC0. Papercut by Nikolay Anzarov and Toy box by Kosal Sen, CC BY 4.0.</p><p>Icons: Lucide, ISC. Fonts: Figtree and Gabarito, SIL Open Font Licence. <a href="LICENCES.txt">Full licence texts</a>.</p></div></details><p class="soft small" id="eng"></p></section></div></div></div>`;
  const b = new Board($('#pre'), { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3' }); b.last = ['f1', 'c4']; b.redraw();
  const es = () => { const s = engineState(); $('#eng', root).textContent = s === 'backup' ? 'Stockfish could not start in this browser, so a simpler built-in engine is standing in. Analysis will be weaker.' : ''; }; es();
  wirePickers(root);
  segs(root, (k, v) => { if (k === 'days' || k === 'mins') { S.goal[k] = +v; S.plan = null; } else S.look[k] = v; save(); applyLook(); });
  on(root, 'change', '[data-t]', t => { const [a, k] = t.dataset.t.split('.'); S[a][k] = t.checked; save(); applyLook(); if (k === 'coords') b.coords(); if (k === 'speak' && t.checked) speak('Hello. I will read my comments to you.'); if (k === 'sound') sfx('move'); });
  $('#name').addEventListener('input', e => { S.name = e.target.value.trim(); save(); });
  $('#target').addEventListener('change', e => { S.goal.target = Math.max(200, Math.min(2800, +e.target.value || S.goal.target)); e.target.value = S.goal.target; save(); });
  on(root, 'click', '[data-do]', async t => {
    const k = t.dataset.do;
    if (k === 'export') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' })); a.download = `luft-backup-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Backup saved'); }
    if (k === 'import') $('#file').click();
    if (k === 'reset' && await sheet('<h2>Start again?</h2><p class="mt">This removes your ratings, games, lessons and saved mistakes from this browser. It cannot be undone.</p><div class="row mt2"><button class="btn grow" data-v="">Keep my progress</button><button class="btn bad grow" data-v="y">Remove it all</button></div>') === 'y') { reset(); location.hash = '#/welcome'; location.reload(); }
    if (k === 'rating') { const p = sheet(`<h2>Set my rating</h2><div class="stack mt">${seg('src', Object.entries(SOURCES).map(([k, v]) => [k, k === 'fide' ? 'FIDE' : k === 'guess' ? 'Estimate' : v.label]), 'chesscom')}<label class="field"><span>Rating</span><input type="number" inputmode="numeric" id="newr" min="100" max="2900"></label><div class="row"><button class="btn grow" data-v="">Cancel</button><button class="btn pri grow" data-v="ok">Set</button></div></div>`); const dl = $('dialog'); let src = 'chesscom', num; segs(dl, (_, v) => { src = v; }); $('#newr').addEventListener('input', e => { num = +e.target.value; }); if (await p === 'ok') { if (num >= 100 && num <= 2900) { const r = fromSource(src, num); setRating('game', { r, rd: SOURCES[src].rd, t: Date.now() }); setRating('puzzle', { r: puzzleFromGame(r), rd: 150, t: Date.now() }); S.plan = null; toast('Rating set to ' + r); location.reload(); flush(); } else toast('Enter a number between 100 and 2900.'); } }
  });
  wireBackup($('#file'));
}
