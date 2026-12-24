// The coach. Takes engine facts plus board facts and returns a short walkthrough:
//   { tone, verdict, title, steps: [{ text, fen, play, arrows, marks }], habit, tag, better }
// Rules the coach follows:
//   1. Never state something the board or the engine line does not show.
//   2. Show the consequence on the board before naming the principle.
//   3. Explain successes as carefully as errors, so good habits get repeated on purpose.
//   4. Match the depth of the words to the player's level.
import { Chess } from '../chess.js';
import { win, accuracy, mateIn, VAL, NAME, MATE } from './evalmath.js';
import { motifs, mateThreat, playLine, hanging, exchange, phase, undeveloped, uciToMove, say, other, pieces } from './tactics.js';

export const VERDICT = {
  best: { label: 'Best move', tone: 'good' }, great: { label: 'Great find', tone: 'good' }, good: { label: 'Good move', tone: 'good' },
  book: { label: 'Opening theory', tone: 'info' }, inaccuracy: { label: 'Slight slip', tone: 'warn' },
  mistake: { label: 'Mistake', tone: 'bad' }, blunder: { label: 'Blunder', tone: 'bad' }, miss: { label: 'Missed chance', tone: 'warn' },
  forced: { label: 'Only move', tone: 'info' },
};
/** Same win-chance drops Lichess uses: 5, 10 and 15 points out of 100. */
export function classify({ before, after, isBest, second, legal, wasMate }) {
  if (legal === 1) return 'forced';
  const drop = win(before) - win(after);
  if (isBest || drop < 1.5) {
    if (isBest && second !== undefined && win(before) - win(second) > 18 && win(before) > 35) return 'great';
    return isBest ? 'best' : 'good';
  }
  if (drop < 5) return 'good';
  // Still clearly winning after the slip: call it a missed chance, not a disaster.
  if (win(after) > 70 && (wasMate || drop < 25)) return 'miss';
  return drop >= 15 ? 'blunder' : drop >= 10 ? 'mistake' : 'inaccuracy';
}

const A = (from, to, c = 'good') => ({ from, to, c });
const cap = s => s[0].toUpperCase() + s.slice(1);
const your = (p, mine) => `${mine ? 'your' : 'their'} ${NAME[p.type]} on ${p.square}`;

/** One sentence for a motif, from the point of view of the reader (`mine` = reader made the move). */
export function motifText(mo, m, mine = true, sure = true) {
  const who = mine ? 'You' : 'They', T = p => your(p, !mine);
  const list = ts => say.list(ts.map(t => (t.type === 'k' ? (mine ? 'their king' : 'your king') : T(t))));
  switch (mo.id) {
    case 'mate': return `${m.san} is checkmate. The king is attacked and every square it could run to is covered.`;
    case 'backrank': return `${m.san} is a back-rank mate. The king is boxed in on its home row, usually by its own pawns, so one heavy piece finishes the game.`;
    case 'smothered': return `${m.san} is a smothered mate. The king is surrounded by its own pieces, and only a knight can reach it.`;
    case 'fork': return `${m.san} is a fork: one ${NAME[m.promotion || m.piece]} attacks ${list(mo.targets)} at the same time. ${sure ? 'It is very hard to save both.' : 'There is a way out, but only with the right reply.'}`;
    case 'discoveredcheck': return `Moving the ${NAME[m.piece]} opens a line for the ${NAME[mo.piece]} on ${mo.from}, which now gives check. The ${NAME[m.piece]} gets a free move while ${mine ? 'they deal' : 'you deal'} with it.`;
    case 'discovered': return `Moving the ${NAME[m.piece]} uncovers the ${NAME[mo.piece]} on ${mo.from}, which now attacks ${list(mo.targets)}. That is a discovered attack.`;
    case 'pressure': return `${m.san} attacks ${T(mo.targets[0])} once more. It is pinned to the king, so it cannot run away.`;
    case 'pin': return mo.back.type === 'k'
      ? `${m.san} pins ${T(mo.front)} to the king. It cannot leave that line, because the king would be exposed.`
      : `${m.san} pins ${T(mo.front)}. If it moves, the ${NAME[mo.back.type]} behind it on ${mo.back.square} is lost.`;
    case 'skewer': return !sure ? `${m.san} lines up ${mo.front.type === 'k' ? 'the king' : T(mo.front)} and the ${NAME[mo.back.type]} on ${mo.back.square}. There is a defence, but it costs time.` : mo.front.type === 'k'
      ? `${m.san} is a skewer. The king has to step aside, and then the ${NAME[mo.back.type]} on ${mo.back.square} falls.`
      : `${m.san} is a skewer. ${cap(T(mo.front))} is attacked, and if it moves, the ${NAME[mo.back.type]} behind it is lost.`;
    case 'promotion': return `The pawn reaches the last row and becomes a ${NAME[m.promotion]}.`;
    case 'trapped': return `${cap(T(mo.target))} is attacked and has no safe square to go to.${sure ? ' It is trapped.' : ''}`;
    case 'threat': return `${m.san} attacks ${T(mo.targets[0])}${mo.targets[0].gain >= VAL[mo.targets[0].type] ? ', which nothing is defending' : ', which is worth more than the piece attacking it'}.`;
    case 'check': return `${m.san} gives check, so ${mine ? 'they have' : 'you have'} to respond right away.${mo.also ? ` It also adds an attacker to ${T(mo.also)}.` : ''}`;
  }
  return who + ' moved.';
}
const motifArrows = (mo, m) => {
  const from = mo.from || m.to;
  if (mo.targets) return mo.targets.map(t => A(from, t.square, 'hit'));
  if (mo.front) return [A(from, mo.back.square, 'hit')];
  if (mo.target) return [A(m.to, mo.target.square, 'hit')];
  if (mo.king) return [A(m.to, mo.king, 'hit')];
  return [];
};

/** Plain description of where the game stands, for the reader. */
export function standing(cp) {
  const mt = mateIn(cp);
  if (mt) return mt > 0 ? `you have a forced mate in ${mt}` : `they have a forced mate in ${-mt}`;
  const w = win(cp);
  return w > 90 ? 'you are completely winning' : w > 73 ? 'you are clearly better' : w > 58 ? 'you are a little better'
    : w >= 42 ? 'the game is level' : w >= 27 ? 'you are a little worse' : w >= 10 ? 'you are in trouble' : 'you are losing badly';
}

const still = s => s.replace(' are ', ' are still ').replace(' is ', ' is still ').replace(' have ', ' still have ');
/** Describe a line and what it wins. Returns null when nothing concrete happens. */
function lineStory(fen, ucis, mine, level) {
  const L = playLine(fen, ucis, 9);
  if (!L.moves.length) return null;
  const sans = L.moves.map(m => m.san);
  const first = L.moves[0];
  if (L.mate) return { L, text: L.moves.length === 1 ? null : `The line runs ${sans.join(' ')}, and it is checkmate.`, mate: true, first };
  const shown = L.at, gain = `${mine ? 'you come' : 'they come'} out ${worthText(L.swing)} ahead`;
  // Beginners get the outcome; longer lines are played on the board rather than listed.
  if (L.swing >= 1) return { L, shown, swing: L.swing, first, text: level < 900 && shown > 4 ? `Play the next few moves through and ${gain}.` : `After ${sans.slice(0, Math.max(1, shown)).join(' ')} ${gain}.` };
  return { L, first, swing: L.swing };
}
const worthText = n => (n >= 9 ? 'a queen' : n >= 5 ? `about a rook (${n} points)` : n >= 3 ? `a piece (${n} points)` : n === 1 ? 'a pawn' : `${n} points`);

/** Why did the opponent's reply work? Finds the concrete reason a move failed. */
function whyItFailed(fenAfter, reply, me, level) {
  const c = new Chess(fenAfter), u = uciToMove(reply.pv[0]);
  const mo = motifs(fenAfter, u), m = mo.move;
  const story = lineStory(fenAfter, reply.pv, false, level);
  const arrows = [A(u.from, u.to, 'bad')];
  const mt = mateIn(reply.cp);
  if (mt > 0) {
    const text = mo.list.some(x => ['mate', 'backrank', 'smothered'].includes(x.id)) ? `Now ${motifText(mo.list[0], m, false)}`
      : `It allows ${m.san}, and there is no way to stop checkmate. ${story?.text || ''}`;
    return { tag: 'mate', text, arrows, play: reply.pv.slice(0, 9) };
  }
  const wins = story?.swing ?? 0;
  if (m.captured && wins >= 1) {
    const t = { type: m.captured, square: m.to };
    const loose = c.attackers(m.to, me).length === 0;
    const text = loose
      ? `${cap(your(t, true))} has no defender, so ${m.san} simply takes it.`
      : VAL[m.captured] > VAL[m.piece] ? `${m.san} takes ${your(t, true)} with a ${NAME[m.piece]}. You can take back, but you have swapped a ${NAME[m.captured]} for a ${NAME[m.piece]}.`
      : `${m.san} takes ${your(t, true)}, and you cannot take back without losing more.`;
    return { tag: loose ? 'hanging' : 'badtrade', text: text + (wins < VAL[m.captured] || !loose ? ` ${story.text}` : ''), arrows, play: reply.pv.slice(0, story.shown || 1), marks: [m.to] };
  }
  const strong = mo.list.find(x => ['fork', 'pin', 'skewer', 'discovered', 'discoveredcheck', 'trapped', 'promotion'].includes(x.id));
  if (strong && wins >= 1) return { tag: strong.id, text: `It allows a trick. ${motifText(strong, m, false)} ${story.text}`, arrows: [...arrows, ...motifArrows(strong, m)], play: reply.pv.slice(0, story.shown) };
  if (wins >= 1) return { tag: 'tactic', text: `${m.san} is strong here. ${story.text}`, arrows, play: reply.pv.slice(0, story.shown) };
  return null;
}

/** One thing their best reply does after a small slip, read straight off the board. Null when there is nothing plain to point at. */
function whatItAllows(fenAfter, reply, me) {
  if (!reply?.pv?.length) return null;
  const c = new Chess(fenAfter), them = other(me), home = undeveloped(c, them), mo = motifs(fenAfter, uciToMove(reply.pv[0])), m = mo.move, lead = `Their best answer is ${m.san}, which`;
  if (m.san.startsWith('O-O')) return `${lead} gets their king to safety.`;
  if (m.captured) return new Chess(mo.after).attackers(m.to, me).length ? `${lead} swaps a ${NAME[m.piece]} for your ${NAME[m.captured]} at a moment that suits them.` : null;
  const top = mo.list.find(x => ['fork', 'pin', 'skewer', 'discovered', 'discoveredcheck', 'trapped', 'pressure', 'threat', 'check'].includes(x.id));
  if (top) { const t = motifText(top, m, false, false); return t.startsWith(m.san) ? `Look out: ${t}` : `Look out for ${m.san}. ${t}`; }
  if (home.includes(m.from)) return `${lead} brings a new ${NAME[m.piece]} into the game.`;
  if (m.piece === 'p' && 'cdef'.includes(m.to[0]) && '45'.includes(m.to[1])) return `${lead} takes space in the centre.`;
  return null;
}

/** Positional reasons, used only when nothing is won or lost by force. */
function quietReason(fen, m, me) {
  const c = new Chess(fen), n = c.moveNumber(), ph = phase(c), und = undeveloped(c, me);
  if (ph === 'opening' || (n <= 14 && und.length)) {
    if (m.piece === 'q' && n <= 6 && und.length >= 3) return { tag: 'development', text: 'The queen came out before the smaller pieces. They can now chase it and get developed for free while you spend moves running.' };
    if (m.piece === 'k' && !m.san.startsWith('O-O')) return { tag: 'kingsafety', text: 'Moving the king early gives up the right to castle, and leaves it in the middle where lines open first.' };
    if ('nb'.includes(m.piece) && !und.includes(m.from) && und.length >= 2) return { tag: 'development', text: `That ${NAME[m.piece]} had already moved, while ${und.length} of your knights and bishops are still at home. Bringing out a new piece does more.` };
    if (m.piece === 'p' && 'ah'.includes(m.from[0]) && und.length >= 2) return { tag: 'development', text: 'A pawn move on the edge does not help a piece come out or fight for the centre. Early on, each move should do one of those.' };
  }
  if (ph === 'endgame' && m.piece !== 'k' && m.piece !== 'p') return { tag: 'endgame', text: 'With few pieces left, the king is a strong piece and passed pawns decide games. The better move uses one of those.' };
  return null;
}

/**
 * Why a move is good. `did` = true when the player made it ("You took..."),
 * false when the coach is recommending it ("It takes...").
 */
function whyItWorks(fen, uci, line, me, level, did = true, prev = null) {
  const mo = motifs(fen, uciToMove(uci)), m = mo.move, out = [], before = new Chess(fen), after = new Chess(mo.after);
  const v = (past, now) => (did ? 'You ' + past : 'It ' + now);
  const story = lineStory(fen, line?.pv?.[0] === uci ? line.pv : [uci], true, level);
  const mated = after.isCheckmate();
  const loses = mated ? 0 : exchange(after, m.to).gain - (m.captured ? VAL[m.captured] : 0) - (m.promotion ? VAL[m.promotion] - 1 : 0);
  const top = mo.list.find(x => x.id !== 'check' && (x.id !== 'threat' || (story?.swing ?? 0) >= 1 || x.targets[0].type !== 'p'));
  if (top) out.push({ tag: top.id, text: motifText(top, m, true, !(line?.pv?.length >= 4) || !story || story.mate || story.swing >= 1), arrows: motifArrows(top, m) });
  if (loses >= 1 && !m.promotion) {
    const by = exchange(after, m.to).move, king = by?.piece === 'k';
    out.unshift({ tag: 'sacrifice', text: `This is a sacrifice: a ${NAME[m.piece]} for ${m.captured ? `a ${NAME[m.captured]}` : 'nothing right away'}. ${king ? 'It drags the king out into the open, where your other pieces can chase it.' : story?.mate || story?.swing >= 1 ? 'It works because of what comes next.' : `The engine likes it because ${standing(line?.cp ?? 0)} afterwards.`}`, arrows: [A(m.from, m.to)] });
  } else if (m.captured && !mated) {
    const free = !before.attackers(m.to, other(me)).length, gain = exchange(before, m.to).gain, what = NAME[m.captured];
    if (prev?.captured && prev.to === m.to) out.unshift({ tag: 'recapture', text: `${v('took', 'takes')} back on ${m.to}. When a trade starts, finishing it keeps the material even.`, arrows: [] });
    else if (free) out.unshift({ tag: 'free', text: `The ${what} on ${m.to} had no defender, so ${did ? 'you took it' : 'this takes it'} for free.`, arrows: [A(m.from, m.to)] });
    else if (gain >= 1 && VAL[m.captured] > VAL[m.piece]) out.unshift({ tag: 'goodtrade', text: `${v('gave', 'gives')} a ${NAME[m.piece]} for a ${what}. Even if they take back, you come out ahead.`, arrows: [A(m.from, m.to)] });
    else if (gain >= 1) out.unshift({ tag: 'capture', text: `${v('took', 'takes')} the ${what} on ${m.to}. They cannot take back without losing more, so the capture is safe.`, arrows: [A(m.from, m.to)] });
    else if (!out.length) out.push({ tag: 'trade', text: `This is an even trade on ${m.to}. Nobody loses anything by it.`, arrows: [] });
  }
  if (!mated) {
    const mt = mateThreat(before, me);
    const still = mt && after.moves({ verbose: true }).some(x => x.san.endsWith('#'));
    if (mt && !still) out.unshift({ tag: 'stopmate', text: `They were threatening ${mt.san}. ${did ? 'You saw it and stopped it' : 'This move stops it'} in time.`, arrows: [A(mt.from, mt.to, 'bad')] });
    else {
      const risk = hanging(before, me, 2);
      if (risk.length) {
        const left = hanging(after, me, 2).map(h => h.square);
        const saved = risk.find(h => (h.square === m.from ? !left.includes(m.to) && loses < 1 : !left.includes(h.square) && after.get(h.square)?.color === me));
        if (saved) out.push({ tag: 'saved', text: `Your ${NAME[saved.type]} on ${saved.square} was in danger from ${saved.by.san}. This move ${saved.square === m.from ? 'gets it out of trouble' : 'deals with that'}.`, arrows: [A(saved.by.from, saved.square, 'bad')] });
      }
    }
  }
  const n = before.moveNumber(), und = undeveloped(before, me), quiet = !out.length || (out.length === 1 && out[0].tag === 'threat');
  if (quiet) {
    let r = null;
    if (m.san.startsWith('O-O')) r = { tag: 'castle', text: 'Castling tucks the king behind its pawns and brings a rook towards the centre: two useful things in one move.' };
    else if (und.includes(m.from)) r = { tag: 'develop', text: `${v('brought', 'brings')} a new ${NAME[m.piece]} into the game, where it covers more squares than it did at home.` };
    else if (m.piece === 'p' && n <= 8 && 'cdef'.includes(m.to[0]) && '45'.includes(m.to[1])) r = { tag: 'centre', text: 'This pawn claims space in the centre and gives your pieces room to come out.' };
    else if (m.piece === 'r' && !pieces(before).some(p => p.type === 'p' && p.color === me && p.square[0] === m.to[0]) && m.from[0] !== m.to[0]) r = { tag: 'openfile', text: 'The rook now stands on a file with none of your own pawns in the way, so it can see down the board.' };
    else if (m.piece === 'k' && phase(before) === 'endgame' && !before.inCheck()) r = { tag: 'activeking', text: 'In the endgame the king is a fighting piece. Walking it towards the action is the right idea.' };
    if (r) out.unshift({ arrows: [], ...r });
  }
  const ck = !out.length && mo.list.find(x => x.id === 'check'); if (ck) out.push({ tag: 'check', text: motifText(ck, m), arrows: ck.also ? [A(m.to, ck.also.square)] : [] });
  return { m, after: mo.after, reasons: out, story };
}

const HABIT = {
  hanging: 'Before you let go of a piece, ask: can anything take this, and what am I leaving behind?',
  badtrade: 'Compare what you give with what you get. Pawn 1, knight 3, bishop 3, rook 5, queen 9.',
  missedthreat: 'After every move they make, ask: what does that threaten?',
  mate: 'When their queen or rook points at your king, look at every check they have before you choose a move.',
  fork: 'Scan for squares where one enemy piece could hit two of yours. Knights and queens do this most.',
  pin: 'Notice when two of your pieces stand on one line with an enemy bishop, rook or queen able to join it.',
  skewer: 'Keep your king and queen off the same open line as your rooks.',
  discovered: 'Look behind the piece that can move. The piece at the back may be the real threat.',
  discoveredcheck: 'Look behind the piece that can move. The piece at the back may be the real threat.',
  trapped: 'Before a piece goes deep into their side, find its way out first.',
  promotion: 'Count how many moves a passed pawn needs, and whether your king or a piece can stop it.',
  tactic: 'Before each move, look at their checks, then captures, then threats.',
  development: 'In the opening, ask which piece is doing the least, and move that one.',
  kingsafety: 'Castle in the first ten moves unless you have a very clear reason not to.',
  endgame: 'When the queens are off, bring the king towards the centre.',
  missfree: 'At the start of every turn, check which enemy pieces have no defender.',
  misstactic: 'When you see a check or a capture, follow it one move further before you dismiss it.',
  missmate: 'When their king is short of squares, check every check.',
  general: 'Take a breath and ask what their last move changed.',
};
const PRAISE = {
  free: 'You checked for loose pieces. Do that every turn and you will win a lot of games.',
  goodtrade: 'You compared the values before trading. Keep doing that.', capture: 'Counting attackers and defenders is what made that safe.',
  fork: 'Remember this shape: one attacker, two targets.', pin: 'Pinned pieces are poor defenders. Look for ways to attack this one again.',
  pressure: 'A pinned piece is a fixed target. Keep adding attackers until it falls.', skewer: 'Valuable pieces lined up on one line are always worth a look.', discovered: 'Discovered attacks give you two moves in one.',
  discoveredcheck: 'Discovered attacks give you two moves in one.', trapped: 'Taking away escape squares is as good as attacking.',
  saved: 'You asked what they were threatening. That question saves more games than any other.', castle: 'An early castle means one less thing to worry about.',
  develop: 'New piece, new square. That is how good openings are played.', centre: 'Pieces in the centre reach more squares.',
  mate: 'You looked at the king first. Always do.', backrank: 'Whenever a king has no escape square, look for a rook or queen check on the back row.',
  smothered: 'A crowded king is a target for a knight.', openfile: 'Rooks need open files. Look for them once pawns are traded.', activeking: 'Active kings win endgames.',
  promotion: 'Passed pawns are worth more with every step.', general: 'Calm, useful moves add up.',
  stopmate: 'You asked what they were threatening. That question saves more games than any other.', sacrifice: 'You looked past the first capture to what came after it. That is real calculation.',
  recapture: 'Finish every trade that starts. Forgetting to take back is a common way to lose a piece.', trade: 'Even trades are fine. When you are ahead they are better than fine.',
  threat: 'A threat makes them answer you. Good moves often do two jobs like this.', check: 'Checks are strongest when they also improve your position.',
};

/**
 * Walk through one move.
 * @param o.fen      position before the move
 * @param o.uci      move played
 * @param o.lines    engine lines before the move, best first: [{uci, cp, pv}]
 * @param o.reply    engine line after the move, for the opponent: {cp, pv}
 * @param o.level    player's rating, sets how much detail is given
 */
export function coachMove({ fen, uci, lines, reply, level = 600, book = false, prev = null }) {
  const c = new Chess(fen), me = c.turn(), best = lines[0];
  const legal = c.moves().length, isBest = best.uci === uci;
  const own = lines.find(l => l.uci === uci);
  const done = new Chess(fen); const m = done.move(uciToMove(uci));
  const after = done.isCheckmate() ? MATE : done.isGameOver() ? 0 : reply ? -reply.cp : own?.cp ?? best.cp;
  const before = Math.max(best.cp, isBest ? after : -Infinity);
  let verdict = done.isCheckmate() ? 'best' : classify({ before, after, isBest, second: lines[1]?.cp, legal, wasMate: mateIn(best.cp) > 0 });
  if (book && ['good', 'best', 'inaccuracy'].includes(verdict)) verdict = 'book';
  const out = { verdict, ...VERDICT[verdict], san: m.san, uci, bestUci: best.uci, before, after, drop: Math.max(0, win(before) - win(after)), acc: accuracy(win(before), win(after)), steps: [] };
  const good = ['best', 'great', 'good', 'book', 'forced'].includes(verdict);

  if (good) {
    const w = whyItWorks(fen, uci, own || best, me, level, true, prev), r = w.reasons;
    out.tag = r[0]?.tag || 'general';
    out.title = verdict === 'great' ? `${m.san} was the only move that kept things going` : r[0] ? TITLES[r[0].tag]?.(m) || `${m.san} is a good move` : `${m.san} keeps everything in order`;
    out.steps.push({ text: r[0]?.text || (verdict === 'forced' ? 'This was the only legal move.' : `Nothing is left loose, and ${standing(after)}.`), fen, play: [uci], arrows: r[0]?.arrows || [] });
    if (r[1]) out.steps.push({ text: r[1].text, fen: w.after, play: [], arrows: r[1].arrows });
    if (w.story?.text && (w.story.swing >= 1 || w.story.mate) && w.story.L.moves.length > 1 && r[0]?.tag !== 'free') out.steps.push({ text: `See how it plays out. ${w.story.text}`, fen, play: w.story.L.moves.slice(0, w.story.mate ? 9 : Math.max(2, w.story.shown || 2)).map(x => x.lan), arrows: [] });
    if (verdict === 'great' && lines[1]) out.steps.push({ text: `Other moves were much worse here. After ${sanOf(fen, lines[1].uci)}, the next best, ${standing(lines[1].cp)}.`, fen, play: [], arrows: [A(...ft(lines[1].uci), 'warn')] });
    out.habit = PRAISE[out.tag] || PRAISE.general;
    return out;
  }

  // Errors: consequence first, then the better idea, then the habit.
  const fail = reply && !done.isGameOver() ? whyItFailed(done.fen(), reply, me, level) : null;
  const bw = whyItWorks(fen, best.uci, best, me, level, false, prev), br = bw.reasons[0];
  const missMate = mateIn(best.cp) > 0 && !(mateIn(after) > 0);
  const missWin = !missMate && bw.story?.swing >= 2;
  const moved = standing(before) !== standing(after);
  const already = hanging(c, me, 2).find(h => reply && uciToMove(reply.pv[0]).to === h.square && h.square !== m.from);
  if (done.isStalemate()) {
    out.tag = 'stalemate'; out.title = `${m.san} is stalemate`;
    out.steps.push({ text: 'They are not in check, but they have no legal move, so the game is a draw. When you are far ahead, always leave the king a square until you give check.', fen, play: [uci], arrows: [] });
    out.habit = 'When winning, before each move ask: what can they still move?';
  } else if (fail) {
    const mt = fail.tag === 'mate' && mateIn(reply.cp) === 1 ? mateThreat(c, me) : null;
    out.tag = mt ? 'missedthreat' : fail.tag;
    if (mt) out.steps.push({ text: `Look at the position before your move. They were already threatening ${mt.san}.`, fen, play: [], arrows: [A(mt.from, mt.to, 'bad')], marks: [mt.to] });
    out.title = mt ? 'A threat went unanswered' : already && ['hanging', 'badtrade'].includes(fail.tag) ? `Your ${NAME[already.type]} was in danger` : ['hanging', 'badtrade'].includes(fail.tag) && fail.marks[0] === m.to ? `${m.san} puts your ${NAME[done.get(m.to).type]} where it can be taken` : fail.tag === 'hanging' ? `${m.san} leaves a piece unprotected` : fail.tag === 'mate' ? `${m.san} lets them checkmate you` : `${m.san} runs into ${sanOf(done.fen(), reply.pv[0])}`;
    if (already && ['hanging', 'badtrade'].includes(fail.tag)) out.steps.push({ text: `Look at the position before your move. Your ${NAME[already.type]} on ${already.square} was already under attack, and ${m.san} did not deal with it.`, fen, play: [], arrows: [A(already.by.from, already.square, 'bad')], marks: [already.square] });
    out.steps.push({ text: fail.text, fen: done.fen(), play: fail.play, arrows: fail.arrows, marks: fail.marks });
  } else {
    const q = quietReason(fen, m, me);
    out.tag = missMate ? 'missmate' : missWin ? 'misstactic' : q?.tag || 'general';
    out.title = missMate ? 'You had a checkmate here' : missWin ? 'There was something to win here' : win(before) > 58 ? `${m.san} lets some of your edge slip` : win(before) >= 42 ? `${m.san} gives them an easier game` : `${m.san} makes a hard game harder`;
    // "It was level, now it is level" explains nothing. When the picture has not changed, say what the move allows, or how much it cost.
    const slip = () => (moved ? `Nothing is lost at once, but it makes their job easier. Before this move ${standing(before).replace(' are ', ' were ').replace(' is ', ' was ').replace(' have ', ' had ')}. Now ${standing(after)}.`
      : `Nothing is lost at once, and ${still(standing(after))}. ${whatItAllows(done.fen(), reply, me) || `It costs a little, though: your chances slip from about ${Math.round(win(before))} to ${Math.round(win(after))} in 100.`}`);
    if (!missMate && !missWin) out.steps.push({ text: q?.text || slip(), fen, play: [uci], arrows: [] });
  }
  if (missMate || missWin) out.missed = true;
  const bs = bw.m.san;
  out.steps.push({
    reveal: true, text: br?.text.startsWith(bs) ? `${out.steps.length ? 'Here is the better move.' : 'Here it is.'} ${br.text}` : `${out.steps.length ? 'Better was' : 'The move was'} ${bs}. ${br ? br.text : mateIn(best.cp) > 0 ? `It keeps the win on track: ${standing(best.cp)}.` : moved ? `It keeps things solid, and ${standing(best.cp)}.` : 'It keeps things solid.'}`,
    fen, play: [best.uci], arrows: [A(...ft(best.uci)), ...(br?.arrows || [])],
  });
  if (bw.story?.text && (bw.story.swing >= 1 || bw.story.mate) && bw.story.L.moves.length > 1) out.steps.push({ reveal: true, text: bw.story.text, fen, play: bw.story.L.moves.slice(0, bw.story.mate ? 9 : Math.max(2, bw.story.shown || 2)).map(x => x.lan), arrows: [] });
  if (!out.habit) out.habit = missWin && br?.tag === 'free' ? HABIT.missfree : HABIT[out.tag] || HABIT.general;
  out.better = best.uci;
  return out;
}
const ft = u => [u.slice(0, 2), u.slice(2, 4)];
export const sanOf = (fen, uci) => { try { return new Chess(fen).move(uciToMove(uci)).san; } catch { return uci; } };
const TITLES = {
  stopmate: () => 'You stopped a checkmate', sacrifice: m => `A ${NAME[m.piece]} sacrifice that works`, recapture: () => 'You took back',
  free: m => `You won a free ${NAME[m.captured]}`, goodtrade: () => 'A profitable trade', capture: () => 'The exchange works for you', trade: () => 'A fair trade',
  fork: () => 'A fork: two targets, one move', pin: () => 'You pinned a piece', skewer: () => 'A skewer', discovered: () => 'A discovered attack', discoveredcheck: () => 'A discovered check',
  pressure: () => 'More pressure on a pinned piece', saved: () => 'You spotted the threat', castle: () => 'King to safety', develop: m => `The ${NAME[m.piece]} joins the game`, centre: () => 'Space in the centre',
  mate: () => 'Checkmate', backrank: () => 'Back-rank checkmate', smothered: () => 'Smothered mate', promotion: () => 'A new queen', trapped: () => 'Nowhere to run',
  threat: () => 'You made a real threat', openfile: () => 'A rook with a view', activeking: () => 'Your king steps up', check: () => 'Check with a purpose',
};

/** Walk a solved puzzle: every move of the solution, with the reason for it. */
export function coachPuzzle({ fen, solution, themes = [], level = 600 }) {
  const c = new Chess(fen), steps = [];
  const line = playLine(fen, solution, 20);
  let lastArgs = [fen, uciToMove(solution[0])];
  solution.forEach((u, i) => {
    const at = c.fen(), mo = motifs(at, uciToMove(u)), m = c.move(uciToMove(u));
    if (i % 2 === 0) lastArgs = [at, uciToMove(u)];
    if (i % 2 === 0) {
      const top = mo.list[0];
      const free = m.captured && !new Chess(at).attackers(m.to, other(m.color)).length;
      let text = top && top.id !== 'check' ? motifText(top, m) : m.captured ? `${m.san} ${free ? `takes the ${NAME[m.captured]}, which nothing was defending` : `takes the ${NAME[m.captured]}`}.` : top ? motifText(top, m) : i === 0 ? `${m.san} is the key move. It is quiet, but watch what it sets up.` : `${m.san} keeps the pressure on.`;
      if (i > 0 && m.captured && top?.id === 'check') text = `${m.san} takes the ${NAME[m.captured]} with check.`;
      steps.push({ text, fen: at, play: [u], arrows: top ? motifArrows(top, m) : [A(m.from, m.to)] });
    } else {
      const replies = new Chess(at).moves().length;
      steps.push({ text: replies === 1 ? `${m.san} is their only legal move.` : `They try ${m.san}, the toughest reply.`, fen: at, play: [u], arrows: [] });
    }
  });
  const fin = new Chess(line.end), won = !fin.isGameOver() && hanging(fin, fin.turn(), 2)[0], lastTop = motifs(...lastArgs).list[0]?.id;
  const end = line.mate ? 'The game ends in checkmate.' : line.swing >= 1 ? `Count it up: you finish ${worthText(line.swing)} ahead of where you started.` : won && ['fork', 'pin', 'skewer', 'trapped', 'discovered', 'discoveredcheck'].includes(lastTop) ? `They cannot hold everything. The ${NAME[won.type]} on ${won.square} is about to fall.` : 'The position is now clearly in your favour.';
  steps.push({ text: end, fen: line.end, play: [], arrows: [] });
  const tag = motifs(fen, uciToMove(solution[0])).list[0]?.id;
  return { tone: 'good', verdict: 'best', label: 'Solved', steps, tag, habit: PUZZLE_HABIT(themes, tag) };
}
const PUZZLE_HABIT = (th, tag) => {
  const h = { br: PRAISE.backrank, fk: PRAISE.fork, pn: PRAISE.pin, sk: PRAISE.skewer, da: PRAISE.discovered, hp: PRAISE.free, tp: PRAISE.trapped, sm: PRAISE.smothered,
    df: 'Ask what each defender is doing. A piece with two jobs can be pulled away from one.', cd: 'If a piece is protected once, look at capturing the protector.', at: 'Sometimes you give up a piece to pull the king or queen onto a bad square.',
    pr: PRAISE.promotion, ap: PRAISE.promotion, zz: 'In the endgame, having to move can be a disadvantage.', qm: 'Once checks and captures run out, look for the quiet move that creates two threats.', dm: 'Good defence starts with naming the threat.',
    iz: 'Before you recapture, look for a stronger move in between.', m1: PRAISE.mate, m2: 'Look at every check, then ask what squares the king has left.' };
  for (const t of th) if (h[t]) return h[t];
  return PRAISE[tag] || 'Checks first, then captures, then threats. That order finds most tactics.';
};

/** Three-stage hint: idea, then piece, then move. */
export function hint(fen, uci, stage) {
  const mo = motifs(fen, uciToMove(uci)), m = mo.move, top = mo.list[0]?.id;
  const c = new Chess(fen);
  if (stage === 0) {
    const h = hanging(c, m.color, 2)[0];
    const idea = { mate: 'There is a checkmate. Look at every check.', backrank: 'Look at the king on its back row. Where can it run?', smothered: 'The king is crowded by its own pieces.', fork: 'One of your pieces can attack two things at once.',
      pin: 'Two of their pieces stand on the same line.', skewer: 'Two of their pieces stand on the same line.', discovered: 'Move one piece to uncover another.', discoveredcheck: 'Move one piece to uncover another.', promotion: 'A pawn wants to become something bigger.', trapped: 'One of their pieces is running out of squares.' }[top];
    if (idea) return idea;
    if (mateThreat(c, m.color)) return 'They are threatening checkmate. Find it first, then stop it.';
    if (m.captured && !c.attackers(m.to, other(m.color)).length) return 'Something of theirs is not defended.';
    if (h) return `Something of yours is under attack. Find it first.`;
    if (m.san.startsWith('O-O')) return 'Think about your king.';
    if (undeveloped(c, m.color).includes(m.from)) return 'Which of your pieces has not joined the game yet?';
    return m.captured ? 'Look at your captures, one by one.' : 'Improve the piece that is doing the least.';
  }
  return stage === 1 ? `Look at your ${NAME[m.piece]} on ${m.from}.` : `Try ${m.san}.`;
}

/** Warn before a move that gives something away. Uses the engine reply, so it is never a false alarm. */
export function blunderCheck(fen, uci, lines, reply, level) {
  const r = coachMove({ fen, uci, lines, reply, level });
  if (!['mistake', 'blunder'].includes(r.verdict) || r.drop < 12) return null;
  const kind = { hanging: 'leaves something unprotected', badtrade: 'loses a trade', mate: 'puts your king in danger', fork: 'walks into a double attack' }[r.tag] || 'has a problem';
  return { ...r, warn: `Hold on. ${r.san} ${kind}. What would you do next if you were them?` };
}

/**
 * What did their last move do? Used after every bot move in coached games.
 * Only reports a real threat: a mate in one, or material they could take for a profit.
 */
export function theirMove(fen, uci) {
  const mo = motifs(fen, uciToMove(uci)), m = mo.move, c = new Chess(mo.after), me = c.turn();
  if (c.isGameOver()) return null;
  const mt = mateThreat(c, me);
  if (mt) return { tone: 'bad', tag: 'mate', title: 'Careful', text: `${m.san} threatens ${mt.san}. Deal with that before anything else.`, arrows: [A(mt.from, mt.to, 'bad')] };
  const h = c.inCheck() ? [] : hanging(c, me, 1), before = withTurnHanging(fen, me);
  if (m.captured) {
    const back = exchange(c, m.to);
    if (back.gain >= 1) return { tone: 'info', tag: 'recapture', title: `They took your ${NAME[m.captured]}`, text: `Look at ${m.to}. Can you take back?`, arrows: [A(m.from, m.to, 'warn')] };
    return { tone: 'warn', tag: 'lost', title: `They took your ${NAME[m.captured]}`, text: h[0] ? `And ${m.san} is not the end of it: your ${NAME[h[0].type]} on ${h[0].square} is in danger too.` : `It cannot be taken back safely. Settle down, and look for what the ${NAME[m.piece]} left behind.`, arrows: h[0] ? [A(h[0].by.from, h[0].square, 'bad')] : [] };
  }
  if (h.length) {
    const t = h.find(x => !before.includes(x.square)) || h[0], more = h.length > 1 && h[1].gain >= 3 ? ` Your ${NAME[h.find(x => x !== t).type]} on ${h.find(x => x !== t).square} needs help too.` : '';
    return { tone: t.gain >= 3 ? 'bad' : 'warn', tag: 'threat', title: 'What does that threaten?', text: `Your ${NAME[t.type]} on ${t.square} is in danger from the ${NAME[t.by.piece]} on ${t.by.from}. Move it, protect it, or find something bigger.${more}`, arrows: [A(t.by.from, t.square, 'bad')] };
  }
  if (c.inCheck()) return { tone: 'info', tag: 'check', title: 'You are in check', text: 'Three ways out: move the king, block the line, or take the piece giving check.', arrows: [A(m.to, c.findPiece({ type: 'k', color: me })[0], 'bad')] };
  return null;
}
const withTurnHanging = (fen, me) => { try { return hanging(new Chess(fen), me, 1).map(h => h.square); } catch { return []; } };
