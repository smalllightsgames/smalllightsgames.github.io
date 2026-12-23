// Win-chance curve and move accuracy as published by Lichess (lichess.org/page/accuracy).
export const MATE = 100000;
export const win = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1);
export const accuracy = (before, after) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, before - after)) - 3.1669));
export const mateIn = cp => (Math.abs(cp) > MATE - 500 ? Math.sign(cp) * Math.ceil((MATE - Math.abs(cp)) / 2) : 0);
export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
/** Parse one UCI info line. Scores become centipawns for the side to move; mates sit near +/-MATE. */
export function parseInfo(line) {
  const m = /^info .*?\bdepth (\d+).*?(?: multipv (\d+))?.*? score (cp|mate) (-?\d+)( (?:lower|upper)bound)?.*? pv (.+)$/.exec(line);
  if (!m || m[5]) return null;
  const v = +m[4];
  const cp = m[3] === 'cp' ? v : v > 0 ? MATE - v * 2 + 1 : -MATE - v * 2;
  const mp = / multipv (\d+)/.exec(line);
  return { depth: +m[1], mpv: mp ? +mp[1] : 1, cp, pv: m[6].trim().split(' ') };
}
