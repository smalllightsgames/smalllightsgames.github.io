// Human-like move choice.
// The engine scores every legal move. The bot then "perceives" each one:
//   - with probability `see` it notices what the engine noticed;
//   - otherwise it judges the move by what a person sees at a glance
//     (what does it capture, does it develop, is it a check?).
// Noise and personality are added on top, and the best-looking move is played.
// The result is mistakes that look human: missed recaptures, ignored threats,
// a queen out too early, rather than random moves.
import { win, VAL, MATE } from './evalmath.js';

const lerp = (a, b, t) => a + (b - a) * t;
export const skill = k => ({
  see: 0.26 + 0.73 * k ** 0.75,
  noise: 17 * (1 - k) ** 1.7 + 0.5,
  // Deeper search over fewer moves is worth about 600 points on its own, so it is kept for skills no bot uses.
  depth: Math.round(k > 0.97 ? 12 : lerp(4, 9, k)),
  width: k > 0.97 ? 12 : 60, // weak bots must be able to consider weak moves
});

// Pairs of [skill k, rating]. Three measurements pin this down:
//  - tests/anchor.mjs plays the strong end against Stockfish 17.1 with UCI_Elo set, one curve fitted through about 300 games;
//  - tests/ladder.mjs plays neighbouring skills against each other, which sets the gaps lower down;
//  - around 1200-1700, average win chance lost per move was matched to people on the same positions.
// Below about 1000 every estimate has a margin of 200-300 points, so treat low bot ratings as approximate.
export const LADDER = [[0, 100], [0.35, 190], [0.5, 340], [0.6, 620], [0.68, 920], [0.74, 1190], [0.8, 1580], [0.848, 1800], [0.872, 2000], [0.9035, 2300], [0.95, 2740], [1, 3000]];
export const kFromRating = r => {
  const L = LADDER;
  if (r <= L[0][1]) return L[0][0];
  for (let i = 1; i < L.length; i++) if (r <= L[i][1]) return lerp(L[i - 1][0], L[i][0], (r - L[i - 1][1]) / (L[i][1] - L[i - 1][1]));
  return 1;
};

const gauss = rng => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
const rankOf = s => +s[1], fileOf = s => s.charCodeAt(0) - 97;

/** What the move looks like at a glance, in centipawns relative to standing still. */
function glance(chess, m, k, rng) {
  const me = m.color, opp = me === 'w' ? 'b' : 'w';
  let s = 0;
  if (m.captured) s += VAL[m.captured] * 95;
  if (m.promotion) s += VAL[m.promotion] * 80;
  if (/[+#]/.test(m.san)) s += m.san.includes('#') ? 3000 : 28;
  // Even weak players notice some of the danger on the square they land on.
  const hit = chess.attackers(m.to, opp).length, held = chess.attackers(m.to, me).length - (m.piece === 'p' ? 0 : 1);
  if (hit && rng() < 0.45 + 0.5 * k) {
    const net = VAL[m.piece] - VAL[m.captured] || 0;
    if (held <= 0) s -= VAL[m.piece] * 90;
    else if (net > 0 && chess.attackers(m.to, opp).some(q => VAL[chess.get(q).type] < VAL[m.piece])) s -= net * 80;
  }
  const home = me === 'w' ? 1 : 8, back = rankOf(m.from) === home;
  if ('nb'.includes(m.piece) && back) s += 32;
  if (m.san.startsWith('O-O')) s += 45;
  if (m.piece === 'p' && 'de'.includes(m.to[0]) && '45'.includes(m.to[1])) s += 26;
  if (m.piece === 'q' && chess.moveNumber() < 7) s -= 18;
  if (m.piece === 'k' && !m.san.startsWith('O-O') && chess.moveNumber() < 25) s -= 40;
  s += 5 * (3.5 - Math.abs(3.5 - fileOf(m.to)));
  return s;
}

/** Personality, in win-chance points. Kept small so style never costs much strength. */
function flavour(chess, m, style) {
  if (!style) return 0;
  const opp = m.color === 'w' ? 'b' : 'w';
  const fwd = (rankOf(m.to) - rankOf(m.from)) * (m.color === 'w' ? 1 : -1);
  let s = 0;
  if (style.attack) {
    const k = chess.findPiece({ type: 'k', color: opp })[0];
    const d = sq => Math.max(Math.abs(fileOf(sq) - fileOf(k)), Math.abs(rankOf(sq) - rankOf(k)));
    s += style.attack * (Math.sign(d(m.from) - d(m.to)) * 1.4 + (/[+]/.test(m.san) ? 2 : 0));
  }
  if (style.trade && m.captured && m.piece !== 'p') s += style.trade * 2.5;
  if (style.pawns && m.piece === 'p') s += style.pawns * (1 + fwd * 0.6);
  if (style.quiet) s += style.quiet * (m.captured ? -1.2 : fwd > 0 && m.piece !== 'p' ? -0.6 : 0.8);
  if (style.queen && m.piece === 'q') s += style.queen * 3;
  if (style.knights && m.piece === 'n') s += style.knights * 2;
  return s;
}

/**
 * @param chess  chess.js position, bot to move
 * @param lines  [{uci, cp}] from the engine, scores for the side to move
 */
export function chooseMove(chess, lines, k, { style = null, rng = Math.random } = {}) {
  const { see, noise } = skill(k);
  const legal = new Map(chess.moves({ verbose: true }).map(m => [m.lan, m]));
  const root = Math.max(-900, Math.min(900, lines[0].cp));
  // Curve flattens far from equality, so keep a little material sense when winning or lost.
  const u = cp => win(cp) + Math.max(-2500, Math.min(2500, cp)) / 140 + (cp > MATE - 500 ? 25 : cp < 500 - MATE ? -25 : 0);
  let best = null, bestU = -Infinity;
  for (const l of lines) {
    const m = legal.get(l.uci);
    if (!m) continue;
    // Quiet mates and long mates are missed more often than obvious ones.
    let p = see;
    if (l.cp > MATE - 500) p = Math.min(1, see + (l.cp >= MATE - 1 ? 0.22 : -0.12));
    // The bigger the punishment the easier it is to notice.
    else if (root - l.cp > 450) p = Math.min(1, see + 0.14);
    const seen = rng() < p;
    const v = (seen ? u(l.cp) : u(root + glance(chess, m, k, rng) * 0.9 - 25)) + gauss(rng) * noise + flavour(chess, m, style) * (1 - 0.6 * k);
    if (v > bestU) { bestU = v; best = m; }
  }
  return best || [...legal.values()][0];
}
