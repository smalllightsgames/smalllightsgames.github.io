// Opening trainer and repertoire builder.
import { S, save, log, addCard, gradeCard, skillUp } from '../store.js';
import { esc, icon, wait, sheet, seg, segs, toast, $, plural } from '../ui.js';
import { Chess } from '../chess.js';
import { stage } from '../stage.js';
import { openingById, OPENINGS } from '../content/openings.js';
import { openingNames, nameKey } from '../bank.js';
import { level } from '../plan.js';
import { sfx } from '../sound.js';
const START = new Chess().fen();
const find = (oid, name) => (oid === 'my' ? (S.custom || []).find(c => c.id === name) : openingById(oid)?.lines.find(l => l.name === name));
/** Play one line. With `test`, moves come from memory first and explanations only after a miss. */
export async function runLine(st, card, test) {
  const o = card.oid === 'my' ? find('my', card.name) : openingById(card.oid), l = find(card.oid, card.name); if (!o || !l) return { ok: true, misses: 0 };
  const { board, coach } = st, side = o.side, sans = l.moves.split(' '), c = new Chess(), why = o.why || {}; let misses = 0, live = true; st.stopPuzzle = () => { live = false; done?.(null); }; let done; const left = new Promise(z => (done = z)); const names = await openingNames();
  st.h1.textContent = o.name === l.name ? o.name : `${o.name}: ${l.name}`; if (board.side !== side) board.flip(side); board.set(START); board.badge(); board.arrows([]); await wait(250);
  const general = m => (m.san.startsWith('O-O') ? 'King safe, rook in play.' : 'nb'.includes(m.piece) && /[18]$/.test(m.from) ? `The ${m.piece === 'n' ? 'knight' : 'bishop'} joins the game.` : m.captured ? 'Take back and keep things even.' : m.piece === 'p' ? 'It supports the centre and opens lines for your pieces.' : 'It improves the piece and keeps the position together.');
  let said = false;
  for (let i = 0; i < sans.length && live; i++) {
    const mine = (i % 2 === 0) === (side === 'w'), f = c.fen(), m = c.move(sans[i]), key = sans.slice(0, i + 1).join(' ');
    if (!mine) { await wait(said ? 750 : 420); if (!live) return null; board.set(c.fen(), { last: [m.from, m.to], sound: m }); continue; }
    const txt = why[key] || general(m), nm = names[nameKey(f)];
    if (!test) coach.say(`Play ${m.san}`, txt, 'info', { arrows: [{ from: m.from, to: m.to, c: 'good' }] }); else coach.say(nm ? nm.slice(4) : 'Your move', i < 2 ? 'Play the line from memory.' : 'What comes next?', 'info');
    if (test) st.acts([['hint', 'Show me', '', () => { misses++; board.arrows([{ from: m.from, to: m.to, c: 'good' }]); coach.say(m.san, txt, 'info'); }, 'hint']]); else st.acts([]);
    const r = await Promise.race([left, new Promise(z => { const ask = () => board.allow(side, x => { if (x.lan === m.lan) { board.badge(x.to, 'good'); return z(true); } misses++; board.shake(); board.badge(x.to, 'bad'); sfx('bad'); setTimeout(() => { if (!live) return; board.set(f, { last: board.last }); board.badge(); board.arrows([{ from: m.from, to: m.to, c: 'good' }]); coach.say(`The line goes ${m.san}`, txt, 'warn'); ask(); }, 480); }); ask(); })]);
    if (!r || !live) return null; board.allow(null); said = !!why[key]; if (test && why[key]) coach.say(m.san, txt, 'good');
  }
  if (!live) return null; board.allow(null); st.stopPuzzle = null; sfx('good'); coach.say(misses ? 'Line complete' : 'Clean', o.plan ? `From here: ${o.plan[0].toLowerCase() + o.plan.slice(1)}` : 'That is the whole line.', 'good'); return { ok: !misses, misses };
}
export default function (root, [oid, name]) {
  let alive = true, st = null; if (oid === 'new') return builder(root); const my = oid === 'my', o = my ? find('my', name) : openingById(oid); if (!o) { location.hash = '#/learn/openings'; return; }
  const key = n => oid + '/' + n, play = async (l, test) => {
    const n = my ? o.id : l.name; st?.end(); st = stage(root, { title: o.name, back: '#/learn/openings' }); st.top.querySelector('a').addEventListener('click', e => { if (!my) { e.preventDefault(); st.stopPuzzle?.(); st.end(); st = null; list(); } });
    const r = await runLine(st, { oid, name: n }, test); if (!r || !alive || !st) return; log('o'); const id = 'o:' + key(n); if (test || !S.cards[id]) { addCard(id, 'op', { oid, name: n }); gradeCard(id, test ? (r.misses ? (r.misses > 2 ? 0 : 1) : 2) : 0); } if (test || S.lines[key(n)]) { S.lines[key(n)] = { t: Date.now(), ok: !r.misses }; skillUp('openings', level() + (r.misses ? -80 : 160), .12); } else S.lines[key(n)] = { t: Date.now(), ok: false }; save();
    st.acts([['mem', test ? 'Again' : 'Now from memory', test && !r.misses ? '' : 'pri', () => play(l, true)], ['done', 'Done', test && !r.misses ? 'pri' : '', () => { if (my) location.hash = '#/learn/openings'; else { st.end(); st = null; list(); } }]]);
  };
  const list = () => { const inRep = S.rep?.includes(oid); root.innerHTML = `<div class="page" style="max-width:760px"><header><a class="btn ghost sm" style="margin-left:-14px" href="#/learn/openings">${icon('back', 18)}Openings</a><h1>${o.name}</h1><p>${o.line}</p></header><div class="card"><h3>The plan</h3><p style="margin-top:5px">${o.plan}</p></div><label class="tog mt"><span>In my repertoire<small>Lines from here come up in your daily plan</small></span><input type="checkbox" role="switch" id="rep" ${inRep ? 'checked' : ''}></label><section class="mt2"><h2>Lines</h2><div class="list mt">${o.lines.map((l, i) => { const x = S.lines[key(l.name)]; return `<button class="item" data-l="${i}"><span class="dot ${x?.ok ? 'done' : ''}">${icon(x?.ok ? 'check' : 'play2', 19)}</span><span class="t"><b>${esc(l.name)}</b><span>${esc(l.moves.split(' ').slice(0, 8).map((m, k) => (k % 2 ? m : `${k / 2 + 1}.${m}`)).join(' '))}</span></span><span class="soft small">${x ? (x.ok ? 'Known' : 'Started') : (l.min || 0) > level() + 200 ? 'Tricky' : ''}</span></button>`; }).join('')}</div></section></div>`;
    root.querySelector('#rep').addEventListener('change', e => { S.rep = (S.rep || []).filter(x => x !== oid); if (e.target.checked) S.rep.push(oid); save(); }); root.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => { const l = o.lines[+b.dataset.l]; play(l, !!S.lines[key(l.name)]); })); };
  if (my) play(o, !!S.lines[key(o.id)]); else list(); return () => { alive = false; st?.stopPuzzle?.(); st?.end(); };
}
function builder(root) {
  const st = stage(root, { title: 'Add a line', back: '#/learn/openings', right: `<button class="ib" id="fl" aria-label="Turn the board">${icon('flip')}</button>` }), c = new Chess(); let names = {}; openingNames().then(n => { names = n; draw(); });
  st.right.querySelector('#fl').onclick = () => { st.board.flip(); draw(); }; let last = '';
  const draw = () => { const h = c.history(); for (let i = 0; ; i++) { const n = names[nameKey(c.fen())]; if (n) last = n.slice(4); break; } if (!h.length) last = ''; st.coach.say(last || 'Play the moves for both sides', h.length ? h.map((m, i) => (i % 2 ? m : `${i / 2 + 1}.${m}`)).join(' ') : `Your side is at the bottom: ${st.board.side === 'w' ? 'White' : 'Black'}. Turn the board to switch.`, 'info'); st.acts([['undo', 'Undo', '', () => { if (c.undo()) { st.board.set(c.fen()); draw(); } }, 'undo'], ['save', 'Save line', 'pri', keep]]); st.board.allow('both', m => { c.move(m); draw(); }); };
  const keep = async () => { const h = c.history(); if (h.length < 3) return toast('Play at least three moves first.'); let nm = last || 'My line'; const p = sheet(`<h2>Save this line</h2><label class="field mt"><span>Name</span><input type="text" id="ln" maxlength="60" value="${esc(nm)}"></label><div class="row mt2"><button class="btn grow" data-v="">Cancel</button><button class="btn pri grow" data-v="y">Save</button></div>`); const inp = $('#ln'); inp.addEventListener('input', () => (nm = inp.value.trim() || nm)); if (await p !== 'y') return; const id = Date.now().toString(36); (S.custom ||= []).push({ id, side: st.board.side, name: nm, moves: h.join(' '), lines: [] }); addCard('o:my/' + id, 'op', { oid: 'my', name: id }); save(); toast('Saved. It will come up in your review.'); location.hash = '#/learn/openings'; };
  st.board.set(START); draw(); return () => st.end();
}
