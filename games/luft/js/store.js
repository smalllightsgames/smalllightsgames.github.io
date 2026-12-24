// All progress lives in this browser. One JSON record, saved shortly after each change.
import { dayKey } from './ui.js';
import * as srs from './core/srs.js';
const KEY = 'luft-v1';
const fresh = () => ({
  v: 1, on: false, name: '', start: Date.now(),
  goal: { days: 4, mins: 10, target: 600 },
  game: { r: 400, rd: 250 }, puzzle: { r: 720, rd: 250 },
  hist: { game: [], puzzle: [] },
  look: { board: 'sky', pieces: 'cburnett', mode: 'auto', sound: true, coords: true, dots: true, anim: 'normal', contrast: false, text: 'normal', speak: false, autoq: true },
  coach: { warn: true, live: true, detail: 'auto' },
  lessons: {}, ends: {}, lines: {}, mine: [], cards: {}, themes: {}, skill: {}, days: {}, games: [], seen: [], best: {}, awards: {}, plan: null, last: null,
});
export let S = fresh();
const subs = new Set(); let timer = 0, blocked = false;
export function load() {
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j?.v === 1) { const f = fresh(); S = { ...f, ...j, look: { ...f.look, ...j.look }, goal: { ...f.goal, ...j.goal }, coach: { ...f.coach, ...j.coach }, hist: { ...f.hist, ...j.hist } }; } } catch { blocked = true; }
  return S;
}
export function flush() { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); blocked = false; } catch { blocked = true; } }
export const isBlocked = () => blocked;
export function save() { subs.forEach(f => f()); if (!timer) timer = setTimeout(flush, 400); }
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush());
export const exportData = () => JSON.stringify(S);
export function importData(txt) { const j = JSON.parse(txt); if (j?.v !== 1 || !j.game || !j.puzzle) throw new Error('not a Luft backup'); S = { ...fresh(), ...j }; flush(); }
export function reset() { S = fresh(); flush(); }

// ---- daily log ----
export const today = () => (S.days[dayKey()] ||= { p: 0, ok: 0, g: 0, l: 0, rv: 0, s: 0 });
export function log(k, n = 1) { today()[k] = (today()[k] || 0) + n; save(); }
/** Active seconds, counted only while the page is visible and being used. */
let touched = 0; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = Date.now(); }, { passive: true, capture: true });
setInterval(() => { if (!document.hidden && Date.now() - touched < 90e3 && S.on) { today().s += 5; if (!timer) timer = setTimeout(flush, 4000); } }, 5000);
export const active = d => d && (d.p >= 3 || d.g || d.l || d.rv || d.s >= 240);
export function weekDays(base = new Date()) { const m = new Date(base); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return [...Array(7)].map((_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); return { key: dayKey(d), d, on: !!active(S.days[dayKey(d)]) }; }); }
/** Weeks in a row that reached the chosen number of days. A missed day never resets it. */
export function weekStreak() { let n = 0; const d = new Date(); if (weekDays(d).filter(x => x.on).length >= S.goal.days) n++; for (let i = 1; i < 200; i++) { const w = new Date(); w.setDate(w.getDate() - 7 * i); if (weekDays(w).filter(x => x.on).length >= S.goal.days) n++; else break; } return n; }

// ---- ratings, cards ----
export function setRating(kind, next) { S[kind] = { r: next.r, rd: next.rd, t: next.t, s: next.s || 0 }; const h = S.hist[kind]; h.push([Date.now(), Math.round(next.r), Math.round(next.rd)]); if (h.length > 600) h.splice(1, 200, ...h.slice(1, 201).filter((_, i) => i % 2)); save(); }
export function addCard(id, kind, data) { if (!S.cards[id]) S.cards[id] = srs.newCard(id, kind, data); save(); return S.cards[id]; }
export function gradeCard(id, g) { if (S.cards[id]) { S.cards[id] = srs.review(S.cards[id], g); save(); } }
/** Everything that comes back for review: puzzles, moments from your games, opening lines, lesson questions. */
export const REVIEW = ['pz', 'mine', 'op', 'ls'];
export const due = kinds => srs.dueCards(S.cards).filter(c => !kinds || kinds.includes(c.kind));
export function trimCards() { const c = Object.values(S.cards); if (c.length > 900) c.filter(srs.isMastered).sort((a, b) => a.last - b.last).slice(0, c.length - 900).forEach(x => delete S.cards[x.id]); }
export function markSeen(id) { S.seen.push(id); if (S.seen.length > 3000) S.seen.splice(0, 600); }

// ---- skills: a rating-like number for each area, moved gently by evidence ----
export const SKILLS = { safety: 'Keeping pieces safe', tactics: 'Tactics', endgames: 'Endgames', openings: 'Openings', strategy: 'Strategy' };
export function skillUp(k, perf, w = 0.2) { const s = (S.skill[k] ||= { r: S.game.r, n: 0 }); const a = Math.max(w, 1 / (s.n + 2)); s.r = Math.max(100, Math.min(2800, s.r + a * (Math.max(s.r - 500, Math.min(s.r + 500, perf)) - s.r))); s.n++; save(); }
export const skillOf = k => S.skill[k] || { r: S.game.r, n: 0 };
export function award(id, text) { if (S.awards[id]) return false; S.awards[id] = Date.now(); save(); return text || true; }
