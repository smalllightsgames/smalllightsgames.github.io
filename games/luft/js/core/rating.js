// Glicko-1, applied one game at a time, with a session weight.
//   weight 1    = Rated
//   weight 0.4  = Relaxed: the result counts as 40% of a game's evidence
//   weight 0    = Practice: nothing moves
// Reference: M. Glickman, "The Glicko system" (glicko.net/glicko/glicko.pdf).
export const Q = Math.LN10 / 400;
export const RD_MAX = 350;
export const RD_FLOOR = { game: 55, puzzle: 60 };
// An idle player drifts from RD 55 back to 350 in about two years.
const C2_PER_DAY = (RD_MAX ** 2 - 55 ** 2) / 730;

export const WEIGHT = { rated: 1, relaxed: 0.4, practice: 0 };

export const g = rd => 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / Math.PI ** 2);

/** Expected score (0..1) for a player rated r against (rj, rdj). */
export const expected = (r, rj, rdj = 0) => 1 / (1 + 10 ** ((-g(rdj) * (r - rj)) / 400));

/** RD grows while you are away, because we become less sure of you. */
export const inflate = (rd, days) => Math.min(RD_MAX, Math.sqrt(rd * rd + C2_PER_DAY * Math.max(0, days)));

/**
 * One result. Returns the new rating, RD, and the change.
 * @param me {r, rd, t?}  t = ms timestamp of last rated result
 * @param opp {r, rd}
 * @param score 1 win, 0.5 draw, 0 loss
 */
export function update(me, opp, score, { weight = 1, floor = RD_FLOOR.game, now = Date.now() } = {}) {
  const rd0 = me.t ? inflate(me.rd, (now - me.t) / 864e5) : me.rd;
  if (!weight) return { r: me.r, rd: me.rd, t: me.t, delta: 0 };
  const gj = g(opp.rd), e = expected(me.r, opp.r, opp.rd);
  const invD2 = Q * Q * gj * gj * e * (1 - e) * weight;
  const denom = 1 / (rd0 * rd0) + invD2;
  const r = Math.max(100, me.r + (Q / denom) * weight * gj * (score - e));
  const rd = Math.max(floor, Math.sqrt(1 / denom));
  return { r, rd, t: now, delta: Math.round(r) - Math.round(me.r) };
}

/** What a win, draw and loss would do. Shown before the game starts. */
export const preview = (me, opp, opts) => ({
  win: update(me, opp, 1, opts).delta,
  draw: update(me, opp, 0.5, opts).delta,
  loss: update(me, opp, 0, opts).delta,
});

export const isProvisional = rd => rd > 110;
export const confidence = rd => (rd > 200 ? 'Still finding your level' : rd > 110 ? 'Settling in' : rd > 75 ? 'Fairly sure' : 'Well established');

// ---- Converting an outside rating to our starting point ----
// These pools are not the same scale. The table is an approximation used only
// as a first guess; a wider starting RD lets real results correct it quickly.
const interp = (tbl, x) => {
  if (x <= tbl[0][0]) return tbl[0][1] + (x - tbl[0][0]);
  for (let i = 1; i < tbl.length; i++) {
    const [x1, y1] = tbl[i], [x0, y0] = tbl[i - 1];
    if (x <= x1) return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
  }
  const l = tbl[tbl.length - 1];
  return l[1] + (x - l[0]);
};
const LICHESS = [[600, 250], [800, 420], [1000, 620], [1200, 830], [1400, 1060], [1600, 1310], [1800, 1570], [2000, 1830], [2200, 2060], [2400, 2300]];
const FIDE = [[1000, 850], [1400, 1300], [1600, 1550], [1800, 1780], [2000, 2010], [2200, 2230], [2400, 2450]];
export const SOURCES = {
  chesscom: { label: 'Chess.com', rd: 110, to: x => x },
  lichess: { label: 'Lichess', rd: 130, to: x => interp(LICHESS, x) },
  fide: { label: 'FIDE or national', rd: 130, to: x => interp(FIDE, x) },
  guess: { label: 'My own estimate', rd: 200, to: x => x },
};
export const fromSource = (src, x) => Math.round(Math.min(2800, Math.max(100, SOURCES[src].to(+x))));

// Puzzle ratings run higher than game ratings for the same person.
const PUZZLE = [[100, 420], [400, 720], [800, 1080], [1200, 1450], [1600, 1810], [2000, 2150], [2400, 2450]];
export const puzzleFromGame = r => Math.round(interp(PUZZLE, r));
export const gameFromPuzzle = p => Math.round(Math.max(100, interp(PUZZLE.map(([a, b]) => [b, a]), p)));

// ---- Level bands drive wording, lesson order and the daily mix ----
export const BANDS = [
  { id: 'new', min: 0, name: 'First steps', line: 'Learning how the pieces move and what checkmate looks like.' },
  { id: 'safe', min: 250, name: 'Keeping pieces safe', line: 'Most games here are decided by free pieces. Give away fewer, take more.' },
  { id: 'tactics', min: 600, name: 'Seeing tactics', line: 'Forks, pins and simple mates start to win games on purpose.' },
  { id: 'club', min: 1000, name: 'Playing with a plan', line: 'Two-move tactics, basic endgames and sensible openings.' },
  { id: 'strong', min: 1400, name: 'Joining it up', line: 'Calculation, pawn structure and turning small edges into wins.' },
  { id: 'expert', min: 1800, name: 'Fine margins', line: 'Prophylaxis, exact endgames and a real repertoire.' },
  { id: 'master', min: 2000, name: 'Advanced', line: 'Deep calculation, quiet moves and positions with no easy answer.' },
];
export const bandOf = r => BANDS.filter(b => r >= b.min).pop();
export const bandIndex = r => BANDS.indexOf(bandOf(r));
