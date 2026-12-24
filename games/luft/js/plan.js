// Decides what is worth doing today. Order of priority: old mistakes that are due, one new idea,
// puzzles aimed at the weakest theme, then a real game where it all gets used.
import { S, today, save, due, skillOf, REVIEW } from './store.js';
import { dayKey } from './ui.js';
import { LESSONS, COURSES, courseOf } from './content/lessons.js';
import { ENDGAMES } from './content/endgames.js';
import { OPENINGS } from './content/openings.js';
import { THEMES } from './content/themes.js';
import { BOTS } from './botlist.js';
export const level = () => S.game.r;
const courseDone = id => LESSONS.filter(l => l.c === id).every(l => S.lessons[l.id]);
export function nextLesson() {
  const r = level(), fit = COURSES.filter(c => c.min <= r + 200), start = Math.max(0, COURSES.findLastIndex(c => c.min <= r));
  const order = S.isNew && !courseDone('first') ? COURSES : [...COURSES.slice(start), ...COURSES.slice(0, start).reverse()].filter(c => fit.includes(c) && !(c.id === 'first' && S.knows));
  for (const c of order) { const l = LESSONS.find(x => x.c === c.id && !S.lessons[x.id]); if (l) return l; } return null;
}
export const nextEndgame = () => ENDGAMES.filter(e => e.min <= level() + 150 && !S.ends[e.id])[0] || null;
export const suggestedOpening = () => { const mine = OPENINGS.filter(o => S.rep?.includes(o.id)), pool = mine.length ? mine : OPENINGS.filter(o => o.min <= level() + 50 && o.min <= 400); return pool.find(o => o.lines.some(l => !S.lines[o.id + '/' + l.name] && (l.min || 0) <= level() + 100)) || pool[0]; };
/** Theme with the lowest recent success, among those the player has met and those that suit the level. */
export function weakTheme() { const p = Object.entries(S.themes).filter(([k, t]) => THEMES[k] && t.n >= 4 && THEMES[k][1] <= level() + 250).sort((a, b) => a[1].e - b[1].e)[0]; return p && p[1].e < .68 ? p[0] : null; }
export const TAGS = { hanging: 'leaving pieces unprotected', badtrade: 'trades that lose material', missedthreat: 'not answering a threat', mate: 'getting checkmated', fork: 'walking into forks', pin: 'pinned pieces', skewer: 'skewers', discovered: 'discovered attacks', discoveredcheck: 'discovered checks', trapped: 'getting a piece trapped', tactic: 'their tactics', development: 'slow development', kingsafety: 'an unsafe king', endgame: 'endgame technique', missmate: 'missing a checkmate', misstactic: 'missing a win of material', stalemate: 'stalemate', general: 'small slips' };
export const topTag = () => { const e = Object.entries(S.tags || {}).filter(([k]) => k !== 'general').sort((a, b) => b[1] - a[1])[0]; return e && e[1] >= 3 ? e[0] : null; };
export function buildPlan() {
  const key = dayKey(); if (S.plan?.day === key) return S.plan;
  const r = level(), items = [], n = due(REVIEW).length, max = S.goal.mins <= 5 ? 2 : S.goal.mins <= 10 ? 3 : S.goal.mins <= 20 ? 4 : 5, dayNo = Math.floor(Date.now() / 864e5);
  const L = nextLesson(), lesson = L && { k: 'lesson', id: L.id };
  if (S.isNew && !courseDone('first')) { if (n) items.push({ k: 'review', n: Math.min(n, max * 4) }); items.push(lesson); const L2 = LESSONS.find(x => x.c === 'first' && x.id !== L.id && !S.lessons[x.id]); if (L2) items.push({ k: 'lesson', id: L2.id }); if (Object.keys(S.lessons).length >= 4) items.push({ k: 'puzzles', n: 5 }); if (Object.keys(S.lessons).length >= 6) items.push({ k: 'game' }); }
  else {
    if (n) items.push({ k: 'review', n: Math.min(n, max * 4) });
    if (r < 700 && dayNo % 2) items.push({ k: 'drill', id: dayNo % 4 === 1 ? 'spot' : 'safe' });
    if (lesson) items.push(lesson);
    items.push({ k: 'puzzles', n: S.goal.mins <= 5 ? 5 : S.goal.mins <= 10 ? 8 : 12, th: weakTheme() }); items.push({ k: 'game' });
    const e = nextEndgame(); if (e && r >= 400) items.push({ k: 'end', id: e.id }); if (r >= 800) items.push({ k: 'open', id: suggestedOpening()?.id });
    if (dayNo % 3 === 0 && e && r >= 600) items.splice(2, 0, items.splice(items.findIndex(i => i.k === 'end'), 1)[0]);
  }
  const t = today(); S.plan = { day: key, items: items.filter(Boolean).slice(0, max + (n ? 1 : 0)), base: { p: t.p, rv: t.rv, g: t.g } }; save(); return S.plan;
}
export function describe(i) {
  const t = today(), b = S.plan?.base || { p: 0, rv: 0, g: 0 };
  switch (i.k) {
    case 'review': { const d = t.rv - b.rv; return { title: 'Fix old mistakes', sub: `${i.n} thing${i.n > 1 ? 's' : ''} you missed before, back for another look`, to: '#/solve/review', ic: 'repeat', mins: Math.ceil(i.n * .5), done: d >= i.n || !due(REVIEW).length, prog: Math.min(1, d / i.n) }; }
    case 'lesson': { const l = LESSONS.find(x => x.id === i.id); return { title: l.title, sub: `Lesson. ${l.sum}`, to: '#/lesson/' + l.id, ic: 'learn', mins: l.mins, done: !!S.lessons[l.id] }; }
    case 'puzzles': { const d = t.p - b.p; return { title: i.th ? `${i.n} puzzles: ${THEMES[i.th][0].toLowerCase()}` : `${i.n} puzzles`, sub: i.th ? 'Your least reliable theme lately' : 'Picked to be a fair fight at your level', to: '#/solve/' + (i.th ? 'theme?t=' + i.th : 'rated'), ic: 'puzzle', mins: Math.ceil(i.n * .6), done: d >= i.n, prog: Math.min(1, d / i.n) }; }
    case 'game': return { title: 'Play one game', sub: 'The coach talks you through it, move by move', to: '#/play', ic: 'play', mins: 8, done: t.g > b.g };
    case 'drill': return { title: i.id === 'safe' ? 'Is it safe?' : 'Spot the free piece', sub: 'Quick eye training. The habit that wins most games at this level', to: '#/drill/' + i.id, ic: 'eye', mins: 2, done: !!t['d_' + i.id] };
    case 'end': { const e = ENDGAMES.find(x => x.id === i.id); return { title: e.title, sub: `Endgame. ${e.sum}`, to: '#/end/' + e.id, ic: 'crown', mins: 5, done: !!S.ends[e.id] }; }
    case 'open': { const o = OPENINGS.find(x => x.id === i.id); return { title: o.name, sub: 'Learn or refresh one line', to: '#/opening/' + o.id, ic: 'compass', mins: 4, done: !!t.o }; }
  }
}
export const matchBot = () => BOTS.reduce((a, b) => (Math.abs(b.r - level()) < Math.abs(a.r - level()) ? b : a));
export function weakSkill() { const k = ['safety', 'tactics', 'endgames', 'openings', 'strategy'].filter(k => skillOf(k).n >= 3).sort((a, b) => skillOf(a).r - skillOf(b).r)[0]; return k; }
