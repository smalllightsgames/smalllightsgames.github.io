// The coach. Takes engine facts plus board facts and returns a short walkthrough:
//   { tone, verdict, title, steps: [{ text, fen, play, arrows, marks }], habit, tag, better }
// Rules the coach follows:
//   1. Never state something the board or the engine line does not show.
//   2. Show the consequence on the board before naming the principle.
//   3. Explain successes as carefully as errors, so good habits get repeated on purpose.
//   4. Match the depth of the words to the player's level.
import { Chess } from '../chess.js';
import { win, accuracy, mateIn, VAL, NAME, MATE } from './evalmath.js';
import { motifs, mateThreat, playLine, hanging, exchange, phase, undeveloped, uciToMove, say, other, pieces, purposes, contrast } from './tactics.js';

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
    case 'threat': return `${m.san} attacks ${T(mo.targets[0])}${VAL[mo.targets[0].type] > VAL[m.promotion || m.piece] ? ', which is worth more than the piece attacking it' : ', which nothing is defending'}.`;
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

/** How the engine's view of the game changed, without repeating itself when the label is the same. */
function shift(before, after) {
  const a = standing(before), b = standing(after);
  if (a !== b) return `Before this move ${a.replace(' are ', ' were ').replace(' is ', ' was ').replace(' have ', ' had ')}. Now ${b}.`;
  return `${cap(still(b))}, but it costs a little: your chances slip from about ${Math.round(win(before))} to ${Math.round(win(after))} in 100.`;
}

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
  const shown = L.at, gain = outcome(mine, L.swing, L.count);
  // Beginners get the outcome; longer lines are played on the board rather than listed.
  if (L.swing >= 1) return { L, shown, swing: L.swing, first, gain, text: level < 900 && shown > 4 ? `Play the next few moves through and ${gain}.` : `After ${sans.slice(0, Math.max(1, shown)).join(' ')} ${gain}.` };
  return { L, first, swing: L.swing };
}
const worthText = n => (n === 1 ? '1 point' : `${n} points`);
const like = n => ({ 1: ', the value of a pawn', 3: ', the value of a knight or bishop', 5: ', the value of a rook', 9: ', the value of a queen' })[n] || '';
/**
 * Where a line leaves the material count. `count` is read off the final position, so taking
 * back in an even trade is reported as level and never as a win.
 */
function outcome(mine, swing, count) {
  const who = mine ? 'you' : 'they';
  if (count >= 1) return `${who} are ${worthText(count)} ahead${like(count)}`;
  if (count === 0) return 'material is level again';
  return `${who} have won ${worthText(swing)} back, but are still ${worthText(-count)} behind`;
}

/** Why did the opponent's reply work? Finds the concrete reason a move failed. */
function whyItFailed(fenAfter, reply, me, level, gave = 0, took = '') {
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
  // `gave` is what the reader's own move captured. Only a loss beyond that is a loss.
  const wins = (story?.swing ?? 0) - gave, got = took ? ` You had taken ${took} first, so that is ${worthText(wins)} lost overall.` : '';
  if (m.captured && wins >= 1) {
    const t = { type: m.captured, square: m.to };
    const loose = c.attackers(m.to, me).length === 0, d = new Chess(mo.after), back = !loose && exchange(d, m.to).gain >= 1;
    const text = loose ? `${cap(your(t, true))} has no defender, so ${m.san} simply takes it.${wins + gave <= VAL[m.captured] ? got : ''}`
      : back && VAL[m.captured] > VAL[m.piece] ? `${m.san} takes ${your(t, true)} with a ${NAME[m.piece]}. You can take back, but you have swapped a ${NAME[m.captured]} for a ${NAME[m.piece]}.`
      : back ? `${m.san} starts a run of captures that ends badly for you.`
      : `${m.san} takes ${your(t, true)}, and you cannot take back without losing more.`;
    return { tag: loose ? 'hanging' : 'badtrade', text: text + (wins + gave > VAL[m.captured] || !loose ? ` ${story.text}` : ''), arrows, play: reply.pv.slice(0, story.shown || 1), marks: [m.to] };
  }
  const strong = mo.list.find(x => ['fork', 'pin', 'skewer', 'discovered', 'discoveredcheck', 'trapped', 'promotion'].includes(x.id));
  if (strong && wins >= 1) return { tag: strong.id, text: `It allows a trick. ${motifText(strong, m, false)} ${story.text}`, arrows: [...arrows, ...motifArrows(strong, m)], play: reply.pv.slice(0, story.shown) };
  if (wins >= 1) { const x = mo.list[0]; return { tag: 'tactic', text: `${x ? motifText(x, m, false) : `${m.san} is strong here.`} ${story.text}`, arrows: x ? [...arrows, ...motifArrows(x, m)] : arrows, play: reply.pv.slice(0, story.shown) }; }
  return null;
}

/** Plain words for a board fact from purposes(). `mine` = the reader's move. Reads on from "It ". */
function purposeText(p, mine) {
  const my = mine ? 'your' : 'their', yr = mine ? 'their' : 'your', N = NAME[p.type];
  switch (p.id) {
    case 'matethreat': return `threatens ${p.san}`;
    case 'castle': return `tucks ${my} king away and brings a rook towards the centre`;
    case 'makepasser': return `makes a passed pawn: none of ${yr} pawns can stop it any more`;
    case 'pushpasser': return `pushes a passed pawn, now ${p.steps === 1 ? 'one step' : `${p.steps} steps`} from becoming a queen`;
    case 'guards': return `looks after ${my} ${N} on ${p.square}, which was in danger`;
    case 'removes': return `takes the piece that was attacking ${my} ${N} on ${p.square}`;
    case 'outnumbers': return `attacks ${yr} ${N} on ${p.square} with ${p.a} pieces, and it has ${p.d ? `only ${p.d === 1 ? 'one defender' : `${p.d} defenders`}` : 'no defender'}`;
    case 'hits': return `attacks ${yr} pawn on ${p.square}, which nothing is defending`;
    case 'central': return `puts a knight in the middle of the board, where it reaches the most squares`;
    case 'escapes': return `moves ${my} ${N} out of danger`;
    case 'kicks': return `attacks ${yr} ${N} on ${p.square} with a pawn, so it has to move`;
    case 'break': return `challenges ${yr} pawn on ${p.square}, which opens lines for ${my} pieces`;
    case 'outpost': return `puts a knight on a strong square: a pawn protects it, and none of ${yr} pawns can chase it away`;
    case 'develops': return `brings a new piece into the game`;
    case 'openfile': return p.half ? `puts a rook on a file with none of ${my} own pawns in the way` : `takes over an open file with a rook`;
    case 'activeking': return `brings ${my} king towards the middle, where it is strongest once few pieces are left`;
    case 'aims': return `adds another attacker to ${yr} ${N} on ${p.square}`;
    case 'opens': return `opens the way for ${my} ${N} on ${p.square}`;
    case 'centre': return `claims space in the centre`;
    case 'freer': return `gives ${my} ${N} more room: ${p.now} squares to go to instead of ${p.was}`;
  }
}
const purposeArrows = (p, m, c = 'good') => (p.id === 'matethreat' ? [A(p.from, p.to, c)] : ['guards', 'kicks', 'break', 'aims', 'outnumbers', 'hits'].includes(p.id) ? [A(m.to, p.square, c)] : []);

/** What is different on the board a few moves later. `a` = after the reader's move, `b` = after the better one. */
function contrastText(x, san) {
  switch (x.id) {
    case 'theirpasser': return `they end up with a passed pawn on ${x.square}, which none of your pawns can stop`;
    case 'mypasser': return `you miss out on a passed pawn. After ${san} you get one on ${x.square}`;
    case 'uncastled': return `your king is still in the middle. After ${san} it gets castled`;
    case 'openking': return `your king on ${x.square} has ${x.n ? 'only one pawn' : 'no pawns'} in front of it while their queen is still on the board`;
    case 'behind': return `${x.n === 1 ? 'one of your knights and bishops is' : `${x.n} of your knights and bishops are`} still at home. After ${san} it is ${x.m || 'none'}`;
    case 'doubled': return `you have two pawns stuck on the same file, the ${x.file} file, where they cannot protect each other`;
    case 'cramped': return `their pieces have more room than yours: ${x.them} possible moves to your ${x.me}. After ${san} it is ${x.them2} to ${x.me2}`;
  }
}

/** Positional reasons, used only when nothing is won or lost by force. */
function quietReason(fen, m, me, best) {
  const c = new Chess(fen), n = c.moveNumber(), ph = phase(c), und = undeveloped(c, me);
  if (ph === 'opening' || (n <= 14 && und.length)) {
    if (m.piece === 'q' && n <= 6 && und.length >= 3) return { tag: 'development', text: 'The queen came out before the smaller pieces. They can now chase it and get developed for free while you spend moves running.' };
    if (m.piece === 'k' && !m.san.startsWith('O-O')) return { tag: 'kingsafety', text: 'Moving the king early gives up the right to castle, and leaves it in the middle where lines open first.' };
    if ('nb'.includes(m.piece) && !und.includes(m.from) && und.length >= 2) return { tag: 'development', text: `That ${NAME[m.piece]} had already moved, while ${und.length} of your knights and bishops are still at home. Bringing out a new piece does more.` };
    if (m.piece === 'p' && 'ah'.includes(m.from[0]) && und.length >= 2) return { tag: 'development', text: 'A pawn move on the edge does not help a piece come out or fight for the centre. Early on, each move should do one of those.' };
  }
  const b = c.get(best.slice(0, 2)).type;
  if (ph === 'endgame' && m.piece !== 'k' && m.piece !== 'p' && 'kp'.includes(b)) return { tag: 'endgame', text: `With few pieces left, ${b === 'k' ? 'the king is a strong piece. The better move uses it' : 'pawns decide games. The better move is a pawn move'}.` };
  return null;
}

const DRIFT = {
  theirpasser: { habit: 'Before you trade pawns, check whether it leaves one of theirs with a clear run.' }, mypasser: { habit: 'Look for pawn moves that leave one of yours with a clear run.' },
  uncastled: { tag: 'kingsafety' }, openking: { tag: 'kingsafety', habit: 'Think twice before moving the pawns in front of your king.' }, behind: { tag: 'development' },
  doubled: { habit: 'When you take back with a pawn, look at the pawn shape it leaves.' }, cramped: { habit: 'With nothing to attack, find the piece with the fewest moves and give it a better square.' },
};
/**
 * No material changes hands, so say what the move allows. Their best answer first, because it is
 * on the board next; otherwise what is different a few moves down each line.
 */
function whyItDrifts(fen, m, after, reply, best, bs, me) {
  if (!reply?.pv?.length) return null;
  const u = uciToMove(reply.pv[0]), mo = motifs(after, u), r = mo.move, x = mo.list.find(o => o.id !== 'check' && (o.id !== 'threat' || o.targets[0].type !== 'p') && (o.id !== 'pin' || o.front.type !== 'p')), wins = (playLine(after, reply.pv, 9).swing || 0) >= 1;
  if (x && !['mate', 'backrank', 'smothered'].includes(x.id)) return { tag: ['fork', 'pin', 'skewer', 'discovered', 'discoveredcheck', 'trapped'].includes(x.id) ? x.id : null, text: `Their best answer is ${r.san}. ${motifText(x, r, false, wins)}`, fen: after, play: [reply.pv[0]], arrows: motifArrows(x, r) };
  const p = purposes(after, u)[0];
  if (p && !['freer', 'aims', 'centre', 'opens', 'develops', 'central', 'escapes', 'guards'].includes(p.id)) return { text: `It allows ${r.san}, their best answer. It ${purposeText(p, false)}.`, fen: after, play: [reply.pv[0]], arrows: purposeArrows(p, r, 'bad') };
  // Same number of moves down each line, so the two positions can fairly be compared.
  const n = Math.min(6, reply.pv.length, (best.pv?.length || 1) - 1), a = new Chess(after), b = new Chess(fen);
  if (n >= 2) { for (const v of reply.pv.slice(0, n)) a.move(uciToMove(v)); for (const v of best.pv.slice(0, n + 1)) b.move(uciToMove(v)); }
  const d = n >= 2 && !a.isGameOver() && !b.isGameOver() ? contrast(a.fen(), b.fen(), me).find(x => x.id !== 'behind' || !undeveloped(new Chess(fen), me).includes(m.from)) : null;
  if (d) return { ...DRIFT[d.id], text: `Play a few moves on and ${contrastText(d, bs)}.`, fen, play: [m.lan, ...reply.pv.slice(0, n)], arrows: [] };
  if (p) return { text: `It allows ${r.san}, their best answer. It ${purposeText(p, false)}.`, fen: after, play: [reply.pv[0]], arrows: purposeArrows(p, r, 'bad') };
  return r.captured ? { text: `Their best answer is ${r.san}. It is a fair trade, but it suits them more than you.`, fen: after, play: [reply.pv[0]], arrows: [] } : null;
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
    else if (gain >= 1 && VAL[m.captured] > VAL[m.piece]) out.unshift({ tag: 'goodtrade', text: `${v('gave', 'gives')} a ${NAME[m.piece]} for a ${what}. Even if they take back, you gain by the trade.`, arrows: [A(m.from, m.to)] });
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
    else if (!out.length && !mo.list.some(x => x.id === 'check')) { const tactical = story && (story.mate || story.swing >= 1), p = purposes(fen, uciToMove(uci)).find(x => !tactical || !['freer', 'opens', 'develops', 'centre', 'activeking', 'openfile'].includes(x.id)); if (p) out.push({ tag: PTAG[p.id] || p.id, text: `${did ? m.san : 'It'} ${purposeText(p, true)}.`, arrows: purposeArrows(p, m) }); }
  }
  const ck = !out.length && mo.list.find(x => x.id === 'check'); if (ck) out.push({ tag: 'check', text: motifText(ck, m), arrows: ck.also ? [A(m.to, ck.also.square)] : [] });
  return { m, after: mo.after, reasons: out, story };
}

const PTAG = { develops: 'develop', escapes: 'saved', guards: 'saved', aims: 'pressing', kicks: 'threat', opens: 'freer', matethreat: 'threat', outnumbers: 'pressing', hits: 'threat', removes: 'saved', central: 'develop', centre: 'centre' };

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
  pressing: 'Attack things more times than they are defended. It is the simplest way to win material.', freer: 'With nothing to attack, giving a piece more squares is a useful move.', break: 'Pawns open the lines your pieces need.', outpost: 'Look for squares their pawns can no longer guard.', makepasser: 'Passed pawns are worth more with every step.', pushpasser: 'Passed pawns are worth more with every step.',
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
  const gave = (m.captured ? VAL[m.captured] : 0) + (m.promotion ? VAL[m.promotion] - 1 : 0);
  const fail = reply && !done.isGameOver() ? whyItFailed(done.fen(), reply, me, level, gave, m.captured && !m.promotion ? `a ${NAME[m.captured]}` : '') : null;
  const bw = whyItWorks(fen, best.uci, best, me, level, false, prev), br = bw.reasons[0];
  const missMate = mateIn(best.cp) > 0 && !(mateIn(after) > 0);
  // Something was there to win only if the better line really ends with more material than this one.
  const mine = reply && !done.isGameOver() ? playLine(done.fen(), reply.pv, 9) : null, had = playLine(fen, best.pv || [best.uci], 9);
  const extra = mine ? had.count + mine.count : 0, missWin = !missMate && had.swing >= 1 && extra >= 1;
  const takeBack = missWin && prev?.captured && prev.to === best.uci.slice(2, 4);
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
    const q = quietReason(fen, m, me, best.uci);
    out.tag = missMate ? 'missmate' : missWin ? 'misstactic' : q?.tag || 'general';
    out.title = missMate ? 'You had a checkmate here' : takeBack ? 'You could have taken back' : missWin ? `There ${extra === 1 ? 'was a point' : extra === 2 ? 'were 2 points' : 'was something'} to win here` : win(before) > 73 && win(after) < 60 ? `${m.san} lets a winning position slip` : win(before) > 58 ? `${m.san} lets some of your edge slip` : win(before) >= 42 ? `${m.san} gives them an easier game` : `${m.san} makes a hard game harder`;
    if (!missMate && !missWin) {
      const why = q || whyItDrifts(fen, m, done.fen(), reply, best, bw.m.san, me);
      if (why?.tag) out.tag = why.tag;
      if (why?.habit) out.habit = why.habit;
      out.steps.push({ text: why?.text || `Nothing is lost at once. ${shift(before, after)}`, fen: why?.fen || fen, play: why?.play || [uci], arrows: why?.arrows || [] });
      if (why && !q) out.steps.push({ text: shift(before, after), fen: done.fen(), play: [], arrows: [] });
    }
  }
  if (missMate || missWin) out.missed = true;
  const bs = bw.m.san;
  out.steps.push({
    reveal: true, text: br?.text.startsWith(bs) ? `${out.steps.length ? 'Here is the better move.' : 'Here it is.'} ${br.text}` : `${out.steps.length ? 'Better was' : 'The move was'} ${bs}. ${br ? br.text : missWin ? 'Watch what follows.' : mateIn(best.cp) > 0 ? `It keeps the win on track: ${standing(best.cp)}.` : `It keeps things solid, and ${standing(best.cp)}.`}`,
    fen, play: [best.uci], arrows: [A(...ft(best.uci)), ...(br?.arrows || [])],
  });
  if (bw.story?.text && (bw.story.swing >= 1 || bw.story.mate) && (bw.story.L.moves.length > 1 || missWin)) out.steps.push({ reveal: true, text: bw.story.text + (missWin ? ` After ${m.san}, ${mine.count === 0 ? 'material is level' : mine.count < 0 ? `you are ${worthText(-mine.count)} ahead` : `you are ${worthText(mine.count)} behind`}.` : ''), fen, play: bw.story.L.moves.slice(0, bw.story.mate ? 9 : Math.max(2, bw.story.shown || 2)).map(x => x.lan), arrows: [] });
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
  pressing: () => 'You added pressure', freer: () => 'More room for your pieces', break: () => 'A pawn break', outpost: () => 'A strong square for a knight', makepasser: () => 'You made a passed pawn', pushpasser: () => 'The passed pawn moves up',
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
  const end = line.mate ? 'The game ends in checkmate.' : line.swing >= 1 ? `Count it up: you finish ${worthText(line.swing)} better off than you started.` : won && ['fork', 'pin', 'skewer', 'trapped', 'discovered', 'discoveredcheck'].includes(lastTop) ? `They cannot hold everything. The ${NAME[won.type]} on ${won.square} is about to fall.` : 'The position is now clearly in your favour.';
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
