// Spaced repetition on a difficulty / stability / retrievability model
// (the family FSRS belongs to), cut down to what chess cards need.
// Stability S = days until recall probability falls to 90%.
const DAY = 864e5;
export const retrievability = (S, days) => (1 + days / (9 * S)) ** -1;

export const newCard = (id, kind, data = {}, now = Date.now()) =>
  ({ id, kind, ...data, S: 0, D: 5, reps: 0, lapses: 0, last: now, due: now });

/** grade: 0 missed, 1 solved with help or slowly, 2 solved, 3 solved fast */
export function review(card, grade, now = Date.now()) {
  const c = { ...card };
  const days = Math.max(0, (now - c.last) / DAY);
  c.D = Math.min(10, Math.max(1, c.D + [1.6, 0.6, -0.3, -0.9][grade]));
  if (!c.S) c.S = [0.4, 1, 2.5, 5][grade];
  else if (grade === 0) { c.S = Math.max(0.4, Math.min(c.S * 0.35, 6)); c.lapses++; }
  else {
    const R = retrievability(c.S, days);
    // Bigger gain when the card was nearly forgotten; smaller when hard or already very stable.
    const gain = 1 + (11 - c.D) * 0.32 * c.S ** -0.12 * (Math.exp((1 - R) * 2.2) - 1 + 0.18) * [0, 0.7, 1.35, 1.8][grade];
    c.S = Math.min(365, c.S * Math.max(1.05, gain));
  }
  c.reps++;
  c.last = now;
  c.due = now + (grade === 0 ? 10 * 60e3 : c.S * DAY);
  return c;
}
export const isDue = (c, now = Date.now()) => c.due <= now;
/** A card retires once it has survived a long gap without a recent miss. */
export const isMastered = c => c.S >= 60 && c.reps >= 4;
export const dueCards = (cards, now = Date.now()) =>
  Object.values(cards).filter(c => isDue(c, now) && !isMastered(c)).sort((a, b) => a.due - b.due);
export const dueLabel = (c, now = Date.now()) => {
  const d = (c.due - now) / DAY;
  return d <= 0 ? 'now' : d < 1 ? 'later today' : d < 1.5 ? 'tomorrow' : `in ${Math.round(d)} days`;
};
