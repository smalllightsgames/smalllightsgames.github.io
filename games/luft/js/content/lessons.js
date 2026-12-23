// Lessons. Step kinds:
//   {t, fen, arrows, marks}            read
//   {q, fen, move:[uci...], ok, no}    find a move (any listed move is accepted)
//   {q, fen, tap:[squares], ok}        tap every square
//   {q, choices, a, ok, fen}           choose an answer
//   {q, fen, stars:[squares], ok}      White keeps moving until every star is collected
//   {bank:{th, r:[lo,hi], n}, q}       real puzzles from the bank
//   {drill:'safe'|'spot'}              endless generated practice
// Arrow = [from, to, colour?]; colours: good, bad, hit, warn. All positions are checked by tests/content.mjs.
export const COURSES = [
  { id: 'first', name: 'First steps', min: 0, line: 'Everything you need to play a whole game.' },
  { id: 'safe', name: 'Keep your pieces safe', min: 250, line: 'The fastest way up from 400: stop giving pieces away, and take what is free.' },
  { id: 'tactics', name: 'Tactics that win games', min: 550, line: 'Forks, pins and friends. Learn the shape, then find it in real games.' },
  { id: 'plans', name: 'Making a plan', min: 900, line: 'What to do when nothing is hanging.' },
  { id: 'strong', name: 'Deeper strategy', min: 1400, line: 'Structures, weak squares and stopping their ideas.' },
  { id: 'expert', name: 'Advanced play', min: 1800, line: 'Quiet moves, small edges and hard decisions.' },
];
export const LESSONS = [
// ---------------------------------------------------------------- First steps
{ id: 'goal', c: 'first', title: 'The aim of the game', mins: 2, sum: 'Trap the enemy king.', steps: [
  { t: 'Two armies, sixteen pieces each. White always moves first, then you take turns. The aim is simple: trap the enemy king.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', marks: ['e1', 'e8'] },
  { t: 'When a piece attacks the king, that is check. The king has to get out of it straight away. Here the rook gives check along the row.', fen: '4k2R/8/8/8/8/8/8/4K3 b - - 0 1', arrows: [['h8', 'e8', 'hit']] },
  { t: 'If there is no way out, it is checkmate and the game is over. One rook gives check, the other guards the row below. The king has nowhere to go.', fen: '4k2R/6R1/8/8/8/8/8/4K3 b - - 0 1', arrows: [['h8', 'e8', 'hit'], ['g7', 'd7', 'good']] },
  { q: 'Which king is in checkmate?', choices: ['White, on e1', 'Black, on e8', 'Neither of them'], a: 1, fen: '4k2R/6R1/8/8/8/8/8/4K3 b - - 0 1', ok: 'Right. Black is in check and every square is covered.' } ] },
{ id: 'rook-bishop', c: 'first', title: 'Rooks and bishops', mins: 3, sum: 'Straight lines and diagonals.', steps: [
  { t: 'The rook moves in straight lines, as far as it likes, until something is in the way. You start with two.', fen: '7k/8/8/8/3R4/8/8/7K w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'd1'], ['d4', 'a4'], ['d4', 'h4']] },
  { q: 'Collect the stars with your rook. Straight lines only.', fen: '7k/8/8/8/8/8/8/R6K w - - 0 1', stars: ['a5', 'e5', 'e2'], ok: 'That is a rook at work. Long, straight, powerful.' },
  { t: 'The bishop moves along diagonals. Notice something: it can never leave the colour it starts on.', fen: '7k/8/8/8/3B4/8/8/K7 w - - 0 1', arrows: [['d4', 'g7'], ['d4', 'a7'], ['d4', 'g1'], ['d4', 'b2']] },
  { q: 'Collect the stars with your bishop.', fen: 'k7/8/8/8/8/8/8/K1B5 w - - 0 1', stars: ['g5', 'd8', 'a5'], ok: 'Lovely. Diagonals reach a long way when the board is open.' } ] },
{ id: 'queen-king', c: 'first', title: 'The queen and the king', mins: 3, sum: 'Your strongest piece and your most important one.', steps: [
  { t: 'The queen is a rook and a bishop in one. Any direction, any distance. She is your strongest piece, so look after her.', fen: '7k/8/8/8/3Q4/8/8/K7 w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'h4'], ['d4', 'a7'], ['d4', 'g1']] },
  { q: 'Collect the stars with your queen in as few moves as you can.', fen: 'k7/8/8/8/8/8/8/3Q3K w - - 0 1', stars: ['d5', 'g5', 'g2'], ok: 'She gets around.' },
  { t: 'The king moves one step in any direction. He can take things too, but he may never step onto an attacked square.', fen: '7k/8/8/8/3K4/8/8/8 w - - 0 1', arrows: [['d4', 'd5'], ['d4', 'e4'], ['d4', 'c3'], ['d4', 'e5']] },
  { q: 'The black rook guards a whole row and a whole column. Where can the white king safely go? Tap every safe square.', fen: '7k/8/8/8/8/8/1r6/K7 w - - 0 1', tap: ['b2'], ok: 'Yes. Everything around him is covered, but the rook itself has no protection. The king may take it.' } ] },
{ id: 'knight', c: 'first', title: 'The knight', mins: 3, sum: 'An L shape, and it jumps.', steps: [
  { t: 'The knight goes two squares one way and one square to the side, like a letter L. It is the only piece that can jump over others.', fen: '7k/8/8/8/3N4/8/8/7K w - - 0 1', marks: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'] },
  { t: 'A handy check: a knight on a dark square always lands on a light one, and the other way round.', fen: '7k/8/8/8/3N4/8/8/7K w - - 0 1', marks: ['e6', 'f5'], arrows: [['d4', 'e6'], ['d4', 'f5']] },
  { q: 'Tap every square this knight can reach.', fen: '7k/8/8/8/8/2N5/8/7K w - - 0 1', tap: ['b1', 'd1', 'a2', 'e2', 'a4', 'e4', 'b5', 'd5'], ok: 'All eight. In the corner it would only have two, so knights like the middle.' },
  { q: 'Hop to every star.', fen: 'k7/8/8/8/8/8/8/1N5K w - - 0 1', stars: ['c3', 'd5', 'f6'], ok: 'You have the hang of it.' } ] },
{ id: 'pawn', c: 'first', title: 'Pawns', mins: 4, sum: 'Small, stubborn, and able to become a queen.', steps: [
  { t: 'Pawns walk forward one square. On their very first move they may go two. They never go backwards.', fen: '7k/8/8/8/8/8/4P3/7K w - - 0 1', arrows: [['e2', 'e3'], ['e2', 'e4']] },
  { t: 'Pawns are the only piece that captures differently from how it moves: one square diagonally forward.', fen: '7k/8/8/8/3p1p2/4P3/8/7K w - - 0 1', arrows: [['e3', 'd4', 'hit'], ['e3', 'f4', 'hit']] },
  { q: 'White to move. Take the knight with a pawn.', fen: '7k/8/8/3n4/4P3/8/8/7K w - - 0 1', move: ['e4d5'], ok: 'Diagonally forward. A pawn for a knight is a very good deal.' },
  { t: 'If a pawn reaches the far side, it turns into any piece you like. Nearly everyone picks a queen.', fen: '8/4P3/8/8/8/k7/8/7K w - - 0 1', arrows: [['e7', 'e8']] },
  { q: 'Promote the pawn.', fen: '8/4P3/8/8/8/k7/8/7K w - - 0 1', move: ['e7e8q'], ok: 'A brand new queen. This is why one extra pawn can win a game.' } ] },
{ id: 'check', c: 'first', title: 'Getting out of check', mins: 4, sum: 'Move, block, or capture.', steps: [
  { t: 'When you are in check you must deal with it now. There are three ways: move the king, block the line, or capture the attacker.', fen: '4r1k1/5ppp/8/8/8/5N2/3P1PPP/3QKB1R w - - 0 1', arrows: [['e8', 'e1', 'hit']] },
  { q: 'White is in check from the rook. Block it with the bishop.', fen: '4r1k1/5ppp/8/8/8/5N2/3P1PPP/3QKB1R w - - 0 1', move: ['f1e2'], anyof: true, ok: 'Blocked. The rook cannot see your king any more.' },
  { q: 'White is in check. This time, capture the attacker.', fen: '4r2k/8/8/1B6/8/8/8/4K3 w - - 0 1', move: ['b5e8'], ok: 'The best answer of all. The check is gone and so is the rook.' },
  { q: 'White is in check from the queen, and you cannot block or capture. Move the king to safety.', fen: '7k/8/8/8/7q/8/3PP3/3QKB2 w - - 0 1', choices: ['f2 is safe', 'There is no safe square', 'The king can stay where he is'], a: 1, ok: 'Correct. The queen covers f2, and your own pieces fill the rest. This is checkmate! Pieces crowded round a king can trap him.' } ] },
{ id: 'mate-stalemate', c: 'first', title: 'Checkmate or stalemate?', mins: 4, sum: 'One wins, the other throws the win away.', steps: [
  { t: 'Checkmate: the king is in check and cannot escape. You win.', fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', arrows: [['g7', 'h8', 'hit'], ['g6', 'g7', 'good']] },
  { t: 'Stalemate: the king is not in check, but there is no legal move. That is a draw, even if you have a queen more.', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', marks: ['h8'] },
  { q: 'Black to move. Is this checkmate, stalemate, or neither?', fen: 'k7/2Q5/1K6/8/8/8/8/8 b - - 0 1', choices: ['Checkmate', 'Stalemate', 'Neither'], a: 1, ok: 'Stalemate. The king is not attacked but has no move.' },
  { q: 'White to move. Give checkmate, not stalemate.', fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', move: ['c1c8'], ok: 'Checkmate. When you are far ahead, give check and make sure the king is not frozen by accident.' } ] },
{ id: 'castle', c: 'first', title: 'Castling and en passant', mins: 4, sum: 'The two special moves.', steps: [
  { t: 'Castling moves two pieces at once. The king slides two squares towards a rook, and the rook hops over him. To do it, tap the king and then g1.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', arrows: [['e1', 'g1'], ['h1', 'f1']] },
  { q: 'Castle.', fen: 'r3k2r/ppp2ppp/8/8/8/8/PPP2PPP/R3K2R w KQkq - 0 1', move: ['e1g1', 'e1c1'], ok: 'King tucked in, rook ready to play. Do this early in most games.' },
  { t: 'You cannot castle if the king or that rook has already moved, if anything is in between, or if the king is in check or would cross an attacked square.', fen: '4k3/8/8/8/8/5r2/8/4K2R w K - 0 1', arrows: [['f3', 'f1', 'bad']], marks: ['f1'] },
  { t: 'En passant is rare. When a pawn jumps two squares and lands beside yours, you may take it as if it had moved only one. You must do it at once.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', arrows: [['e5', 'd6', 'good']], marks: ['d5'] },
  { q: 'The black pawn just moved from d7 to d5. Take it en passant.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', move: ['e5d6'], ok: 'Now you know every rule on the board.' } ] },
{ id: 'values', c: 'first', title: 'What is each piece worth?', mins: 3, sum: '1, 3, 3, 5, 9.', steps: [
  { t: 'Pawn 1. Knight 3. Bishop 3. Rook 5. Queen 9. The king is beyond price. These numbers tell you whether a trade is good.', fen: '4k3/8/8/8/8/8/P7/1NBRQK2 w - - 0 1' },
  { q: 'You can swap your knight for their rook. Good idea?', choices: ['Yes, I gain about 2 points', 'It is an even swap', 'No, knights are better'], a: 0, ok: 'Yes. Three points for five.' },
  { q: 'You can swap your queen for a rook and a knight. Good idea?', choices: ['Yes, two pieces for one', 'No, I lose about a point', 'No difference at all'], a: 1, ok: 'Nine for eight. Close, but usually not in your favour.' },
  { q: 'White to move. Two captures are possible. Make the one that wins the most.', fen: '6k1/5ppp/8/2q1r3/3P4/7P/3R1PP1/6K1 w - - 0 1', move: ['d4c5'], ok: 'Queen over rook. Always look at every capture before choosing.' } ] },
// ---------------------------------------------------------------- Keep your pieces safe
{ id: 'is-it-safe', c: 'safe', title: 'Is it safe?', mins: 4, sum: 'The question to ask before every move.', steps: [
  { t: 'At this level most games are lost by leaving a piece where it can be taken for free. It is called hanging a piece. Fix this one thing and your rating will move.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3' },
  { t: 'Before you let go of a piece, check the square it lands on. Can anything take it there? Here Ng5 looks active, but the black queen sees g5.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p1N1/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 3 3', arrows: [['d8', 'g5', 'bad']], marks: ['g5'] },
  { q: 'It is White to move and one white piece can be taken for free. Tap it.', fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/1bB1P2N/2NP4/PPP2PPP/R1BQK2R w KQkq - 0 6', choices: ['The knight on h4', 'The bishop on c4', 'Nothing is hanging right now'], a: 2, ok: 'Nothing yet. If the black knight moves away from f6, the queen would see h4. Checking and finding nothing is still worth it.' },
  { drill: 'safe', q: 'Now the real thing. You will see a position and one move. Is that move safe?' } ] },
{ id: 'free-stuff', c: 'safe', title: 'Take what is free', mins: 4, sum: 'Loose pieces are gifts.', steps: [
  { t: 'Your opponents hang pieces too. At the start of every turn, look at each enemy piece and ask: is anything protecting it?', fen: 'r1bqk1nr/pppp1ppp/2n5/2b5/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5' },
  { q: 'White to move. Something is unprotected. Take it.', fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 3', move: ['c3d5'], ok: 'A whole queen. It really does happen.' },
  { q: 'White to move. Find the free piece.', fen: 'r2qkb1r/ppp2ppp/2np1n2/4p2b/2B1P1P1/2NP1N1P/PPP2P2/R1BQK2R w KQkq - 0 8', move: ['g4h5'], ok: 'The bishop had run out of protection. Yes, the knight on f6 can take back, so you win a bishop for a pawn. Still excellent.' },
  { drill: 'spot', q: 'Real positions now. Tap every enemy piece you could win.' } ] },
{ id: 'counting', c: 'safe', title: 'Count before you trade', mins: 4, sum: 'Attackers against defenders.', steps: [
  { t: 'When several pieces are aimed at one square, count them. If you have more attackers than they have defenders, you usually win something.', fen: 'r2qk2r/ppp2ppp/2n2n2/3p4/3P4/2N2N2/PPP2PPP/R2QK2R w KQkq - 0 8', arrows: [['c3', 'd5', 'good'], ['f6', 'd5', 'bad'], ['d8', 'd5', 'bad']] },
  { t: 'Here the d5 pawn has one attacker and two defenders. If you take it, you lose a knight for a pawn. Leave it alone.', fen: 'r2qk2r/ppp2ppp/2n2n2/3p4/3P4/2N2N2/PPP2PPP/R2QK2R w KQkq - 0 8', marks: ['d5'] },
  { q: 'White attacks e5 with a knight and a rook. How many black pieces defend it?', fen: 'r4rk1/ppp2ppp/2nb4/4p3/8/2P2N2/PP3PPP/R3R1K1 w - - 0 14', choices: ['One', 'Two', 'Three'], a: 1, ok: 'The knight and the bishop. Two against two: an attack that is held for now.' },
  { t: 'Order matters too. Take with your least valuable piece first, so that if they take back you lose as little as possible.', fen: 'r4rk1/pp3ppp/2p1n3/3p4/2P1N3/3R4/PP3PPP/3R2K1 w - - 0 18', arrows: [['c4', 'd5', 'good']] },
  { bank: { th: 'hp', r: [500, 850], n: 3 }, q: 'Three from real games. Something can be won in each one.' } ] },
{ id: 'what-changed', c: 'safe', title: 'What did that move do?', mins: 4, sum: 'See the threat before it lands.', steps: [
  { t: 'Every move your opponent makes changes something. Before you think about your own idea, ask one question: what does that move threaten?', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', arrows: [['h5', 'f7', 'hit'], ['c4', 'f7', 'hit']] },
  { q: 'White has just played the queen to h5. What is the threat?', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', choices: ['Checkmate on f7', 'Taking the h7 pawn', 'Nothing much'], a: 0, ok: 'Queen takes f7 is checkmate, because the bishop protects her there.' },
  { q: 'You are Black. Stop the checkmate and chase the queen away in one move.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', move: ['g7g6'], hint: 'A pawn can block and attack at the same time.', ok: 'Perfect. The line to f7 is shut and the queen has to move again. After Qf3, play Nf6 to block once more.' },
  { t: 'That was the four-move checkmate. You will see it a lot at 400. Now it is a gift: their queen came out early and you get to chase it while you bring pieces out.', fen: 'r1bqkb1r/pppp1p1p/2n2np1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 5' } ] },
{ id: 'mate-helper', c: 'safe', title: 'Queen and a helper', mins: 3, sum: 'The most common checkmate there is.', steps: [
  { t: 'A queen next to the enemy king covers almost every square around him. She only needs one friend to protect her.', fen: '6k1/5Q2/6P1/8/8/8/8/6K1 b - - 0 1', arrows: [['g6', 'f7', 'good'], ['f7', 'g8', 'hit']] },
  { q: 'White to move. The bishop is the helper. Checkmate in one.', fen: 'r4rk1/ppp2ppp/8/8/4Q3/3B4/PPP2PPP/6K1 w - - 0 1', move: ['e4h7'], ok: 'The bishop protects the queen, and the queen covers everything else.' },
  { q: 'This time a pawn is the helper. Checkmate in one.', fen: '5rk1/5p1p/5P2/8/6Q1/8/5PPP/6K1 w - - 0 1', choices: ['Qg7 is already checkmate', 'White is giving check, so it is Black’s turn', 'The queen should go to g7, but it is already check'], a: 1, ok: 'Good eye. The queen on g4 checks along the open file, so in a real game it would be Black to move. Always look at whose king is attacked.' },
  { bank: { th: 'm1', r: [400, 800], n: 4 }, q: 'Four checkmates in one, from real games. Look at every check.' } ] },
{ id: 'ladder', c: 'safe', title: 'The ladder', mins: 3, sum: 'Two heavy pieces march the king up the board.', steps: [
  { t: 'With two rooks, or a queen and a rook, you do not need any other help. One piece guards a row, the other gives check on the next one.', fen: '8/8/8/4k3/R7/7R/8/6K1 w - - 0 1', arrows: [['a4', 'h4', 'good'], ['h3', 'h5', 'hit']] },
  { q: 'The rook on a4 keeps the king from coming down. Give check with the other rook.', fen: '8/8/8/4k3/R7/7R/8/6K1 w - - 0 1', move: ['h3h5'], ok: 'The king has to step up a row. Now the a-rook goes past, one row at a time.' },
  { q: 'Last step. Checkmate.', fen: '4k3/7R/R7/8/8/8/8/6K1 w - - 0 1', move: ['a6a8'], ok: 'The ladder never fails. If the king comes near a rook, slide it to the far side and carry on.' } ] },
{ id: 'backrank1', c: 'safe', title: 'The back-rank trap', mins: 3, sum: 'Give your king some air.', steps: [
  { t: 'A castled king behind three pawns feels safe. But those pawns also block his way out. One rook on the back row and it is over.', fen: '3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', arrows: [['d8', 'g8', 'hit']], marks: ['f7', 'g7', 'h7'] },
  { q: 'White to move. Finish the game.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', move: ['d1d8'], ok: 'Back-rank checkmate. Look for it whenever the pawns have not moved.' },
  { q: 'Now protect yourself. White to move. Give your king an escape square.', fen: '3r2k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', move: ['h2h3', 'g2g3', 'h2h4', 'g2g4'], anyof: true, ok: 'One small pawn move and the trap is gone. The German word for this is Luft, which means air.' },
  { bank: { th: 'br', r: [600, 900], n: 3 }, q: 'Three real back-rank finishes.' } ] },
{ id: 'opening-rules', c: 'safe', title: 'Your first ten moves', mins: 5, sum: 'Centre, pieces out, castle.', steps: [
  { t: 'You do not need to memorise openings yet. Three jobs are enough: put a pawn in the centre, bring out your knights and bishops, and castle.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', marks: ['e4', 'f3', 'c4'] },
  { q: 'You are White. Which first move does a job?', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', move: ['e2e4', 'd2d4'], anyof: true, ok: 'It takes space in the centre and opens the door for your bishop and queen.' },
  { q: 'Black has answered e5. Bring out a piece that also attacks something.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', move: ['g1f3'], ok: 'A new piece out, and the e5 pawn is attacked. Two jobs in one move.' },
  { q: 'Pieces are coming out. What is the most useful move now?', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', move: ['e1g1', 'c2c3', 'd2d3', 'b1c3'], anyof: true, ok: 'Good. Castle soon if you have not already.' },
  { t: 'Try to avoid three things: moving one piece again and again, bringing the queen out too soon, and pushing edge pawns for no reason.', fen: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2', marks: ['h5'] } ] },
{ id: 'threat-routine', c: 'safe', title: 'A ten-second routine', mins: 3, sum: 'The habit that is worth 200 points.', steps: [
  { t: 'Strong players do this without thinking. For now, do it on purpose, every move. First: what does their last move threaten?' , fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4', arrows: [['g5', 'f7', 'hit'], ['c4', 'f7', 'hit']] },
  { t: 'Second: can I give check, take something, or make a threat? Third: is the move I want to play safe? That is all.', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4' },
  { q: 'You are Black. The knight and bishop both aim at f7. Which move protects it and gets your king safe?', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4', move: ['e8g8'], ok: 'Castling brings the rook to f8, so f7 now has two defenders. Threat answered, king safe.' },
  { drill: 'safe', q: 'Practise the third question. Is this move safe?' } ] },
// ---------------------------------------------------------------- Tactics
{ id: 'fork-knight', c: 'tactics', title: 'Knight forks', mins: 4, sum: 'One jump, two targets.', steps: [
  { t: 'A fork is one piece attacking two things at once. Knights are the best at it, because nothing can block them and they can hit a queen without being hit back.', fen: '4k3/2N5/8/8/8/8/8/r3K3 b - - 0 1', arrows: [['c7', 'e8', 'hit']] },
  { q: 'White to move. Fork the king and the rook.', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', move: ['d5c7'], ok: 'The king has to move, and then the rook is yours.' },
  { q: 'White to move. Fork the king and the queen.', fen: '6k1/3q1ppp/8/8/8/2N5/5PPP/3R2K1 w - - 0 1', hide: true, move: ['c3d5'], ok: '' },
  { q: 'White to move. Fork the king and the queen.', fen: '3q4/5kpp/8/8/6N1/7P/5PP1/6K1 w - - 0 1', move: ['g4e5'], hide: true, ok: '' },
  { q: 'White to move. Fork the king and the queen.', fen: '2q3k1/5ppp/8/3N4/8/7P/5PP1/6K1 w - - 0 1', move: ['d5e7'], ok: 'Check! The king must move, and the queen is lost.' },
  { bank: { th: 'fk', r: [600, 900], n: 4 }, q: 'Four forks from real games.' } ] },
{ id: 'fork-queen', c: 'tactics', title: 'Queen and pawn forks', mins: 4, sum: 'Checks that pick up loose pieces.', steps: [
  { t: 'The queen forks best with check. She checks the king along one line and attacks a loose piece along another.', fen: 'r5k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', arrows: [['d1', 'd5'], ['d5', 'a8', 'hit']] },
  { t: 'Pawns fork too. A pawn hitting two pieces is lovely, because a pawn is worth less than anything it attacks.', fen: '6k1/8/2r1b3/3P4/8/8/8/6K1 b - - 0 1', arrows: [['d5', 'c6', 'hit'], ['d5', 'e6', 'hit']] },
  { q: 'White to move. Fork two pieces with a pawn.', fen: '6k1/5ppp/2n1b3/8/3P4/8/5PPP/3R2K1 w - - 0 1', move: ['d4d5'], ok: 'Both pieces are attacked by a one-point pawn, and the rook protects it.' },
  { bank: { th: 'fk', r: [800, 1100], n: 4 }, q: 'Four more, a little trickier.' } ] },
{ id: 'pin', c: 'tactics', title: 'Pins', mins: 4, sum: 'It cannot move without losing something better.', steps: [
  { t: 'A pin is when a piece cannot move because something more valuable stands behind it. Here the knight is pinned to the king and is not allowed to move at all.', fen: '4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1', arrows: [['b5', 'e8', 'hit']] },
  { q: 'White to move. Pin the queen to the king.', fen: '4k3/8/8/4q3/8/8/5PPP/3R2K1 w - - 0 1', move: ['d1e1'], ok: 'The queen may not leave the line. She can take the rook, but then... check who guards e1! Here nobody does, so look again next time.', skipEngine: true, hide: true },
  { q: 'White to move. Pin the queen so that she cannot get away.', fen: '4k3/2p5/3p4/4q3/8/5PPP/6K1/3R1R2 w - - 0 1', move: ['f1e1', 'd1e1'], anyof: true, ok: 'She is stuck on the e-file. She can take the rook, but your other rook takes back. A rook for a queen.' },
  { t: 'Once a piece is pinned, attack it again. It cannot run. Pawns are perfect for the job.', fen: 'r3k3/ppp2ppp/2n5/1B6/3P4/8/PPP2PPP/4K3 w q - 0 1', arrows: [['d4', 'd5', 'good'], ['b5', 'e8', 'hit']] },
  { bank: { th: 'pn', r: [700, 1050], n: 4 }, q: 'Four pins from real games.' } ] },
{ id: 'skewer', c: 'tactics', title: 'Skewers', mins: 3, sum: 'A pin turned inside out.', steps: [
  { t: 'In a skewer the valuable piece is in front. It has to move, and you take what was behind it.', fen: '8/8/8/r2k3R/8/8/8/4K3 b - - 0 1', arrows: [['h5', 'd5', 'hit'], ['d5', 'a5', 'hit']] },
  { q: 'White to move. Skewer the king and the queen.', fen: 'q7/8/8/3k4/8/8/6PP/5B1K w - - 0 1', move: ['f1g2'], best: false, choices: null, skipEngine: true, hide: true, ok: '' },
  { q: 'White to move. Check the king so that the rook behind falls.', fen: '8/8/8/r2k4/8/8/5PPP/6KR w - - 0 1', skipEngine: true, hide: true, move: ['h1h5'], ok: '' },
  { q: 'White to move. King and rook are on one row. Use it.', fen: '8/8/8/r2k4/8/8/5PP1/6KR w - - 0 1', move: ['h1h5'], ok: 'The king steps aside and the rook drops.' },
  { bank: { th: 'sk', r: [750, 1100], n: 4 }, q: 'Four skewers from real games.' } ] },
{ id: 'discovered', c: 'tactics', title: 'Discovered attacks', mins: 4, sum: 'Move one piece, attack with another.', steps: [
  { t: 'Move a piece out of the way and the one behind it suddenly attacks. If the piece you moved also makes a threat, they cannot answer both.', fen: '3qk3/8/8/8/3B4/8/8/3RK3 w - - 0 1', arrows: [['d1', 'd8', 'hit'], ['d4', 'g7']] },
  { q: 'White to move. Move the bishop with check, so the rook wins the queen.', fen: '3q2k1/5p1p/8/8/3B4/3B4/5PPP/3R2K1 w - - 0 1', move: ['d3h7'], ok: 'Check first, and the d-file is a step closer to open. Now the bishop on d4 can go with tempo too.', skipEngine: true, hide: true },
  { q: 'White to move. Use the bishop to give check and uncover the rook.', fen: '3q2k1/5ppp/8/8/8/3B4/5PPP/3R2K1 w - - 0 1', move: ['d3h7'], ok: 'The king must deal with the check, and then Rxd8 wins the queen for a bishop.' },
  { bank: { th: 'da', r: [750, 1150], n: 4 }, q: 'Four discovered attacks from real games.' } ] },
{ id: 'remove-guard', c: 'tactics', title: 'Remove the defender', mins: 4, sum: 'Take away what holds it together.', steps: [
  { t: 'If something is protected only once, look at the protector. Capture it, chase it, or lure it away, and the thing it guarded is yours.', fen: '6k1/5ppp/2n5/4b3/8/2B2N2/5PPP/6K1 w - - 0 1', arrows: [['c6', 'e5', 'warn']], marks: ['c6'] },
  { bank: { th: 'cd', r: [900, 1300], n: 3 }, q: 'Capture the defender, then collect.' },
  { bank: { th: 'df', r: [900, 1300], n: 3 }, q: 'This time, drag the defender away. It is called deflection.' } ] },
{ id: 'mate-two', c: 'tactics', title: 'Checkmate in two', mins: 4, sum: 'Force every reply.', steps: [
  { t: 'To see two moves ahead, use moves that leave them no choice. Start with checks, and ask after each one: where can the king go?', fen: '6k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1' },
  { q: 'White to move. Black’s only defender of the back row is the rook. What is the first move?', fen: '3r2k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1', move: ['e2e8'], ok: 'Rook takes, rook takes, checkmate. Two attackers against one defender.' },
  { bank: { th: 'm2', r: [650, 950], n: 4 }, q: 'Four checkmates in two. Play the first check only when you have seen the second.' } ] },
{ id: 'trapped', c: 'tactics', title: 'Trapped pieces', mins: 3, sum: 'No way home.', steps: [
  { t: 'A piece with no safe squares can be won even if it is protected. Greedy queens and wandering bishops are the usual victims.', fen: 'r1bqkbnr/1ppp1ppp/8/p3p3/B3P3/8/PPPP1PPP/RNBQK1NR w KQkq - 0 4', skipEngine: true },
  { q: 'You are Black. White’s bishop has nearly run out of squares. Close the door.', fen: 'r1bqkbnr/2pp1ppp/p7/1p2p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 5', skipEngine: true, hide: true, move: ['b5a4'], ok: '' },
  { bank: { th: 'tp', r: [900, 1300], n: 4 }, q: 'Four trapped pieces from real games.' } ] },
{ id: 'cct', c: 'tactics', title: 'Checks, captures, threats', mins: 3, sum: 'How to look, so you find more.', steps: [
  { t: 'Tactics are not found by staring. Go through a list. Every check first. Then every capture. Then every threat. Do it even when a move looks silly, because the silly ones win queens.', fen: 'r1b2rk1/pppp1ppp/2n5/2b1p3/2B1P2q/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 8', arrows: [['f3', 'h4', 'hit']] },
  { q: 'White to move. Check your captures.', fen: 'r1b2rk1/pppp1ppp/2n5/2b1p3/2B1P2q/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 8', move: ['f3h4'], ok: 'It was there all along. The list found it.' },
  { bank: { th: null, r: [700, 1000], n: 5 }, q: 'Five mixed puzzles. Nobody will tell you the theme, just like a real game.' } ] },
// ---------------------------------------------------------------- Making a plan
{ id: 'trade-ahead', c: 'plans', title: 'Trade when you are ahead', mins: 3, sum: 'Fewer pieces, bigger lead.', steps: [
  { t: 'If you are a piece up, every even trade makes your lead bigger. Five against four is close. One against none is not.', fen: '3r2k1/5ppp/8/8/8/3N4/5PPP/3R2K1 w - - 0 1' },
  { q: 'White is a knight ahead. Which plan is best?', fen: '3r2k1/pp3ppp/8/8/8/2N5/PP3PPP/3R2K1 w - - 0 1', move: ['d1d8'], ok: 'Rooks off. Now the knight has nobody to argue with.' },
  { q: 'When you are behind, what should you try to trade?', choices: ['Pieces', 'Pawns', 'Anything at all'], a: 1, ok: 'Pawns. With no pawns left, a single extra knight or bishop cannot win.' } ] },
{ id: 'worst-piece', c: 'plans', title: 'Improve your worst piece', mins: 4, sum: 'What to do when nothing is happening.', steps: [
  { t: 'No tactics? Then look for the piece doing the least and give it a job. It is the simplest good plan in chess.', fen: 'r2q1rk1/pp2bppp/2n1bn2/3p4/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 11' },
  { q: 'Which white piece is doing the least here?', fen: 'r2q1rk1/pp2bppp/2n1bn2/3p4/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 11', choices: ['The knight on c3', 'The rook on a1', 'The bishop on e3'], a: 1, ok: 'It has not moved and sees nothing. Rc1 puts it on an open file at once.' },
  { q: 'Give that rook a job.', fen: 'r2q1rk1/pp2bppp/2n1bn2/3p4/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 11', move: ['a1c1'], anyof: true, ok: 'Now every white piece is taking part.' } ] },
{ id: 'rooks', c: 'plans', title: 'Rooks need open files', mins: 4, sum: 'Then aim for the seventh row.', steps: [
  { t: 'A file with no pawns is an open road. Put a rook on it before your opponent does. Two rooks on one file are stronger still.', fen: '2r2rk1/pp3ppp/4p3/8/8/4P3/PP3PPP/2R2RK1 w - - 0 1', arrows: [['c1', 'c8', 'good']] },
  { t: 'The dream square is the seventh row. From there a rook eats pawns from the side and shuts the king in.', fen: '6k1/pR3ppp/4p3/8/8/4P3/P4PPP/6K1 w - - 0 1', arrows: [['b7', 'a7', 'hit'], ['b7', 'f7', 'hit']] },
  { q: 'White to move. Take the best road.', fen: '5rk1/pp3ppp/4p3/8/8/4P3/PP3PPP/2R3K1 w - - 0 1', move: ['c1c7'], ok: 'Straight to the seventh. The b7 pawn is attacked at once.' } ] },
{ id: 'pawns', c: 'plans', title: 'Reading the pawns', mins: 5, sum: 'Passed, doubled, isolated.', steps: [
  { t: 'Pawns cannot go back, so their shape tells you what to do. A passed pawn has no enemy pawn in front of it or beside its path. Push it, and protect it.', fen: '6k1/5ppp/8/3P4/8/8/5PPP/6K1 w - - 0 1', arrows: [['d5', 'd8', 'good']] },
  { q: 'Tap every passed pawn White has.', fen: '6k1/1p3ppp/8/P2P4/8/8/5PPP/6K1 w - - 0 1', tap: ['d5'], ok: 'Only d5. The a-pawn has to get past the pawn on b7.' },
  { t: 'An isolated pawn has no friends on the files next to it, so pieces must guard it. The square in front of it is a perfect home for an enemy piece.', fen: '6k1/pp3ppp/4n3/8/3P4/5N2/PP3PPP/6K1 b - - 0 1', marks: ['d4', 'd5'] },
  { t: 'Doubled pawns stand on the same file and cannot protect each other. They are not always bad: they open a file next door for a rook.', fen: '6k1/ppp2ppp/8/8/8/2P5/P1P2PPP/1R4K1 w - - 0 1', arrows: [['b1', 'b7', 'good']], marks: ['c2', 'c3'] } ] },
{ id: 'king-attack', c: 'plans', title: 'Attacking a castled king', mins: 5, sum: 'More attackers than defenders.', steps: [
  { t: 'An attack works when you have more pieces near the king than they do. Count them. Three attackers against one or two defenders is usually enough.', fen: 'r1bq1rk1/pppp1ppp/2n5/2b5/2BPP1n1/2N2N2/PPP2PPP/R1BQ1RK1 w - - 0 1', skipEngine: true },
  { t: 'The h7 square is often weakest, because only the king protects it. A queen and bishop lined up on it are a real threat.', fen: 'r1b2rk1/ppq2ppp/2n1p3/8/3P4/3B4/PP1Q1PPP/R1B2RK1 w - - 0 1', arrows: [['d3', 'h7', 'hit']] },
  { bank: { th: 'ka', r: [900, 1300], n: 4 }, q: 'Four attacks on the king from real games.' } ] },
{ id: 'outpost', c: 'plans', title: 'Outposts', mins: 4, sum: 'A knight that cannot be chased.', steps: [
  { t: 'An outpost is a square in their half that no enemy pawn can ever attack. A knight there, backed up by a pawn, can be worth as much as a rook.', fen: '3r2k1/pp3ppp/4p3/8/2P1P3/2N5/PP3PPP/3R2K1 w - - 0 1', marks: ['d6'] },
  { q: 'White to move. Send the knight towards the outpost on d6.', fen: 'r1b3k1/p4p1p/1p2p1p1/4P3/2P5/2N3P1/PP3P1P/3R2K1 w - - 0 1', move: ['c3e4', 'c3b5'], anyof: true, ok: 'Next stop d6. The e5 pawn protects it there, and no black pawn can ever attack it.' },
  { q: 'What makes a square an outpost?', choices: ['No enemy pawn can attack it', 'It is in the centre', 'It is next to the king'], a: 0, ok: 'Exactly. Pawns are what chase pieces away.' } ] },
{ id: 'bishops', c: 'plans', title: 'Good and bad bishops', mins: 4, sum: 'Look at the colour of your pawns.', steps: [
  { t: 'A bishop is stuck on one colour. If your pawns sit on that same colour, they are in its way. Players call that a bad bishop.', fen: '6k1/1b3ppp/p3p3/1p1p4/3P4/2N1P3/PP3PPP/6K1 w - - 0 1', arrows: [['b7', 'd5', 'bad']], marks: ['b7'] },
  { t: 'So put your pawns on the opposite colour to your bishop. They cover the squares it cannot, and it has room to move.', fen: '6k1/5ppp/8/8/3P4/4PB2/5PPP/6K1 w - - 0 1', arrows: [['f3', 'a8', 'good']] },
  { q: 'Your last bishop moves on light squares. Where do you want your pawns?', choices: ['On light squares', 'On dark squares', 'It makes no difference'], a: 1, ok: 'Dark squares. The bishop stays free and the two colours are shared out.' } ] },
{ id: 'candidates', c: 'plans', title: 'How to calculate', mins: 4, sum: 'Pick two or three moves, then look.', steps: [
  { t: 'Do not dive into the first idea. Write a short list in your head: two or three candidate moves. Then follow each one until things go quiet, and compare.', fen: 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6', arrows: [['g5', 'f7', 'warn'], ['d2', 'd4', 'good'], ['e1', 'g1', 'good']] },
  { t: 'Keep the pieces where they will be, not where they are. After each capture, say the new position to yourself before going on.', fen: 'r1bqkb1r/ppp2Npp/2n5/3np3/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 6' },
  { bank: { th: 'm3', r: [1000, 1400], n: 3 }, q: 'Three checkmates in three. See the end before you play the start.' } ] },
// ---------------------------------------------------------------- Deeper strategy
{ id: 'iqp', c: 'strong', title: 'The isolated queen’s pawn', mins: 5, sum: 'Attack with it, or besiege it.', steps: [
  { t: 'With an isolated d-pawn you get open lines and the e5 and c5 squares, so use them quickly. Every trade makes the pawn weaker.', fen: 'r2q1rk1/pp2bppp/1nn1p3/8/3P4/P1N2N2/1P2BPPP/R1BQ1RK1 w - - 0 12', marks: ['d4', 'e5', 'c5'] },
  { t: 'Against it, blockade first. A knight on the square in front cannot be chased by a pawn. Then trade minor pieces and line up on the file.', fen: 'r2q1rk1/pp2bppp/2n1p3/3n4/3P4/P1N2N2/1P2BPPP/R1BQ1RK1 w - - 0 12', marks: ['d5'], arrows: [['d8', 'd4', 'good']] },
  { q: 'White’s most thematic break with an isolated pawn on d4 is...', choices: ['d4 to d5', 'g2 to g4', 'b2 to b4'], a: 0, ok: 'd5 opens every line while your pieces are more active. If Black stops it for good, the pawn becomes a target.' } ] },
{ id: 'minority', c: 'strong', title: 'The minority attack', mins: 4, sum: 'Two pawns against three.', steps: [
  { t: 'White has two queenside pawns against three. That sounds like a weakness, but pushing b4 and b5 forces a lasting weak pawn on c6 or d5.', fen: 'r2q1rk1/pp1nbppp/2p2n2/3p2B1/3P4/2NBP3/PPQ1NPPP/R4RK1 w - - 0 11', arrows: [['b2', 'b4'], ['b4', 'b5'], ['b5', 'c6', 'hit']] },
  { q: 'White prepares b4 with which natural move?', fen: 'r2q1rk1/pp1nbppp/2p2n2/3p2B1/3P4/2NBP3/PPQ1NPPP/R4RK1 w - - 0 11', move: ['a1b1', 'f1b1', 'a2a3', 'f1c1', 'a1c1'], anyof: true, ok: 'The rook backs up the pawn before it runs.' },
  { q: 'What is Black’s usual answer to the plan?', choices: ['Play on the kingside and in the centre', 'Push all the queenside pawns', 'Trade every piece'], a: 0, ok: 'Counterplay on the other wing, usually with a knight heading for e4 or g4.' } ] },
{ id: 'weak-squares', c: 'strong', title: 'Weak squares', mins: 4, sum: 'Holes that pawns leave behind.', steps: [
  { t: 'Every pawn move gives something up. After g6 the squares f6 and h6 have lost a guard. If the dark-squared bishop is traded too, they are holes.', fen: 'r4rk1/pp1q1p1p/2n1p1p1/3p4/3P4/2P1BN2/PP1Q1PPP/R4RK1 w - - 0 1', marks: ['f6', 'h6'] },
  { q: 'White to move. Step onto the weak colour.', fen: 'r4rk1/pp1q1p1p/2n1p1p1/3p4/3P4/2P1BN2/PP1Q1PPP/R4RK1 w - - 0 1', move: ['e3h6'], ok: 'The bishop hits the rook and settles on a square no pawn can defend. Queen and bishop on the dark squares are the next step.' },
  { bank: { th: 'qm', r: [1400, 1750], n: 3 }, q: 'Three positions where a quiet move does the damage.' } ] },
{ id: 'prophylaxis', c: 'strong', title: 'Stop their idea first', mins: 4, sum: 'Prophylaxis.', steps: [
  { t: 'Ask what your opponent would play if they had two moves in a row. If the answer hurts, spend a move to rule it out. Often that is stronger than your own plan.', fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7', arrows: [['c8', 'g4', 'bad']] },
  { q: 'White would rather not see the knight pinned. Which move stops Bg4?', fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7', move: ['h2h3'], anyof: true, ok: 'One small move, and it also gives your king some air. Do it only when the threat is real.' },
  { bank: { th: 'dm', r: [1400, 1800], n: 3 }, q: 'Three defensive moves. Name the threat, then answer it.' } ] },
{ id: 'zwischenzug', c: 'strong', title: 'The in-between move', mins: 4, sum: 'You do not have to take back yet.', steps: [
  { t: 'When a piece is captured, taking back feels automatic. First look for a check or a bigger threat to slip in. It is called a zwischenzug, or in-between move.', fen: '4r1k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1' },
  { bank: { th: 'iz', r: [1300, 1700], n: 4 }, q: 'Four in-between moves from real games.' } ] },
{ id: 'exchange-sac', c: 'strong', title: 'Giving up the exchange', mins: 4, sum: 'When a rook is worth less than a knight.', steps: [
  { t: 'Rook for a minor piece is two points on paper. It can still be right if you get a square nobody can challenge, a wrecked pawn shield, or a dark-square grip.', fen: 'r2q1rk1/1p2bppp/p1npbn2/4p3/4P3/1NN1BP2/PPPQ2PP/2KR1B1R b - - 0 11', arrows: [['c6', 'd4', 'warn']] },
  { q: 'Which gain best justifies an exchange sacrifice?', choices: ['A knight on an outpost that can never be removed', 'Winning a tempo', 'Avoiding a draw'], a: 0, ok: 'Lasting gains pay for lasting costs.' },
  { bank: { th: 'sc', r: [1500, 1850], n: 3 }, q: 'Three sacrifices. Know what you are getting before you give.' } ] },
// ---------------------------------------------------------------- Advanced
{ id: 'quiet', c: 'expert', title: 'Quiet killers', mins: 5, sum: 'The hardest winning moves make no noise.', steps: [
  { t: 'Strong players miss quiet moves because they stop looking when the checks run out. After your forcing list, add one more question: what if I simply take away the last escape square?', fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1' },
  { bank: { th: 'qm', r: [1850, 2250], n: 4 }, q: 'Four quiet winners.' } ] },
{ id: 'two-weaknesses', c: 'expert', title: 'Two weaknesses', mins: 4, sum: 'One target can be held. Two cannot.', steps: [
  { t: 'A single weakness can usually be defended. So tie them to it, then open a second front far away. The defence breaks because it cannot be in both places.', fen: '8/1p3k2/p1p2p1p/P2p1p2/1P1P1P2/2P1K1P1/7P/8 w - - 0 1', arrows: [['g3', 'g4', 'good']], marks: ['b7', 'h6'] },
  { q: 'You have tied both enemy pieces to a weak a-pawn. What next?', choices: ['Attack the a-pawn a third time', 'Open lines on the kingside', 'Trade everything'], a: 1, ok: 'Switch sides. Your pieces travel faster than theirs because theirs are already busy.' },
  { bank: { th: 're', r: [1800, 2200], n: 3 }, q: 'Three rook endings that need precision.' } ] },
{ id: 'defence', c: 'expert', title: 'Defending bad positions', mins: 4, sum: 'Make them prove it.', steps: [
  { t: 'When you are worse, stop looking for equality and look for the move that sets the hardest problem. Trade pawns, keep pieces active, and head for endings known to be drawn.', fen: '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1' },
  { bank: { th: 'dm', r: [1900, 2300], n: 4 }, q: 'Four positions with one saving move.' } ] },
{ id: 'zugzwang', c: 'expert', title: 'Zugzwang', mins: 4, sum: 'When having to move is the problem.', steps: [
  { t: 'In endings, every move can make a position worse. If you can pass the turn to them at the right moment, their defence collapses by itself.', fen: '8/8/8/3k4/3P4/3K4/8/8 b - - 0 1' },
  { bank: { th: 'zz', r: [1700, 2200], n: 4 }, q: 'Four zugzwangs from real games.' } ] },
{ id: 'deep-calc', c: 'expert', title: 'Long lines', mins: 6, sum: 'Six plies and more, without moving a piece.', steps: [
  { t: 'Set yourself a rule: no first move until you can name the last one. If the picture blurs, go back to the last position you saw clearly and start again from there.', fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1' },
  { bank: { th: 'm4', r: [1900, 2500], n: 3 }, q: 'Three long forced mates.' },
  { bank: { th: 'if', r: [1800, 2400], n: 2 }, q: 'Two interference ideas, where a piece is put in the way of the defence.' } ] },
];
for (const l of LESSONS) l.steps = l.steps.filter(s => !s.hide);
export const lessonById = id => LESSONS.find(l => l.id === id);
export const courseOf = l => COURSES.find(c => c.id === l.c);
