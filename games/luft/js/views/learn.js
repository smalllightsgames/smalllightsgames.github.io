import { S, due } from '../store.js';
import { esc, icon, seg, segs, plural } from '../ui.js';
import { COURSES, LESSONS } from '../content/lessons.js';
import { ENDGAMES } from '../content/endgames.js';
import { OPENINGS } from '../content/openings.js';
import { bust } from '../chars.js';
import { nextLesson, nextEndgame, level } from '../plan.js';
const FACE = { first: ['wP', 'happy', '#ffd9a8'], safe: ['wR', 'stern', '#c9e6e0'], tactics: ['bN', 'cheeky', '#bcd4ff'], plans: ['wB', 'calm', '#e8d0a9'], strong: ['bQ', 'fierce', '#ffc9d8'], expert: ['bK', 'stern', '#c3c9ee'] };
let tab = 'lessons';
export default function (root, args) {
  if (['lessons', 'endgames', 'openings'].includes(args[0])) tab = args[0]; const r = level();
  const item = (href, done, lock, t, sub, right = '', hot) => `<a class="item" href="${href}"><span class="dot ${done ? 'done' : hot ? 'sun' : lock ? 'lock' : ''}">${icon(done ? 'check' : lock ? 'mountain' : 'play2', 19)}</span><span class="t"><b>${esc(t)}</b><span>${esc(sub)}</span></span><span class="soft small">${right}</span></a>`;
  const V = {
    lessons() {
      const nx = nextLesson(), cur = nx?.c;
      return COURSES.map(c => { const L = LESSONS.filter(l => l.c === c.id), n = L.filter(l => S.lessons[l.id]).length, open = c.id === cur || (!cur && c.min <= r); return `<section class="mt2"><details ${open ? 'open' : ''}><summary class="course"><span class="face" style="--fc:${FACE[c.id][2]}">${bust(FACE[c.id][0], FACE[c.id][1])}</span><span class="grow"><span class="row"><h2 class="grow">${c.name}</h2><span class="soft small">${n} of ${L.length}</span></span><span class="soft">${c.line}</span><span class="bar"><i style="width:${n / L.length * 100}%"></i></span></span></summary><div class="list">${L.map(l => item('#/lesson/' + l.id, S.lessons[l.id], false, l.title, l.sum, `${l.mins} min`, l === nx)).join('')}</div></details></section>`; }).join('');
    },
    endgames() {
      const g = [...new Set(ENDGAMES.map(e => e.group))], nx = nextEndgame();
      return `<p class="soft mt2" style="max-width:60ch">Learn the idea, then play it out against the full-strength engine. If the win slips away, the coach shows you where.</p>` + g.map(x => `<section class="mt2"><h2>${x}</h2><div class="list">${ENDGAMES.filter(e => e.group === x).map(e => item('#/end/' + e.id, S.ends[e.id], e.min > r + 400, e.title, e.sum, e.min ? `from ${e.min}` : '', e === nx)).join('')}</div></section>`).join('');
    },
    openings() {
      const d = due(['op']).length, box = (t, l) => `<section class="mt2"><h2>${t}</h2><div class="list">${l.map(o => { const n = o.lines.filter(x => S.lines[o.id + '/' + x.name]).length; return item('#/opening/' + o.id, n === o.lines.length, o.min > r + 400, o.name, o.line, `${n}/${o.lines.length}`, S.rep?.includes(o.id)); }).join('')}</div></section>`;
      return `${r < 800 ? `<div class="card mt2"><h3>Openings can wait a little</h3><p class="soft" style="margin-top:5px">At this level games are decided by free pieces, not by move 8. Learn the ideas in “Your first ten moves”, pick one opening for each colour, and leave it there.</p><a class="btn sm mt" href="#/lesson/opening-rules">Your first ten moves</a></div>` : ''}${d ? `<a class="btn pri mt2" href="#/solve/review?k=op">${icon('repeat', 20)}Review ${plural(d, 'line')}</a>` : ''}${box('With White', OPENINGS.filter(o => o.side === 'w'))}${box('With Black', OPENINGS.filter(o => o.side === 'b'))}
      <section class="mt2"><h2>Your own lines</h2><p class="soft">Build your repertoire by playing the moves on a board. Lines you save come back for review.</p><div class="list mt">${(S.custom || []).map(c => item('#/opening/my/' + c.id, S.lines['my/' + c.id], false, c.name, c.moves, c.side === 'w' ? 'White' : 'Black')).join('')}</div><a class="btn mt" href="#/opening/new">${icon('plus', 20)}Add a line</a></section>`;
    } };
  const draw = () => { root.innerHTML = `<div class="page" style="max-width:820px"><header><h1>Learn</h1></header>${seg('tab', [['lessons', 'Lessons'], ['endgames', 'Endgames'], ['openings', 'Openings']], tab)}${V[tab]()}</div>`; };
  draw(); segs(root, (_, v) => { tab = v; draw(); });
}
