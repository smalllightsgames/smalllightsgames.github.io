// Endgame school. `steps` use the lesson format; `drills` are played out against the full-strength engine.
// drill: {fen, side: 'w'|'b' (you), goal: 'win'|'draw', hold: moves to survive for a draw, note}
export const ENDGAMES = [
{ id: 'kq', min: 0, title: 'King and queen', sum: 'The checkmate you will use most.', group: 'Basic checkmates', steps: [
  { t: 'The queen cannot do it alone. She pushes the king to the edge, then your own king walks over to help.', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' },
  { t: 'Keep the queen a knight’s jump away from their king. Wherever he steps, she follows with the same jump, and his box shrinks.', fen: '8/8/8/4k3/2Q5/8/8/4K3 b - - 0 1', arrows: [['c4', 'e5', 'warn']] },
  { t: 'Once he is stuck on the edge, stop. Leave him two squares to shuffle between and bring your king. Get too greedy and it is stalemate.', fen: '3k4/1Q6/8/8/8/4K3/8/8 w - - 0 1', arrows: [['e3', 'd6', 'good']] },
  { q: 'White to move. Finish it.', fen: '3k4/1Q6/3K4/8/8/8/8/8 w - - 0 1', move: ['b7d7', 'b7b8'], ok: 'The king protects the queen, so she can stand right next to him.' } ],
  drills: [{ fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', side: 'w', goal: 'win', note: 'Checkmate the king without stalemating him.' }] },
{ id: 'rr', min: 0, title: 'Two rooks', sum: 'The ladder, from start to finish.', group: 'Basic checkmates', steps: [
  { t: 'One rook holds a row, the other checks on the next. If the king attacks a rook, slide it to the opposite side of the board.', fen: '8/8/8/4k3/8/8/8/R3K2R w - - 0 1', arrows: [['a1', 'a4', 'good'], ['h1', 'h5', 'hit']] } ],
  drills: [{ fen: '8/8/8/4k3/8/8/8/R3K2R w - - 0 1', side: 'w', goal: 'win', note: 'Walk the king up the board, one row at a time.' }] },
{ id: 'kr', min: 400, title: 'King and rook', sum: 'Build a box and shrink it.', group: 'Basic checkmates', steps: [
  { t: 'The rook draws a box the king cannot leave. Make the box smaller whenever you can. When you cannot, move your king closer.', fen: '8/8/8/4k3/8/3R4/3K4/8 w - - 0 1', arrows: [['d3', 'd8', 'good'], ['d3', 'h3', 'good']] },
  { t: 'When the kings face each other with one square between them, give check from the side. He has to step back a row.', fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1', arrows: [['a1', 'a8', 'hit']] },
  { q: 'White to move. The kings are face to face. Finish it.', fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1', move: ['a1a8'], ok: 'Your king covers all three escape squares.' } ],
  drills: [{ fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', side: 'w', goal: 'win', note: 'Box, king, box, king, check from the side.' }] },
{ id: 'square', min: 250, title: 'The pawn race', sum: 'Can the king catch it?', group: 'King and pawn', steps: [
  { t: 'Draw a square from the pawn to the far side of the board. If the enemy king can step inside it, he catches the pawn. If not, just run.', fen: '8/8/8/8/P5k1/8/8/6K1 w - - 0 1', marks: ['a4', 'e4', 'e8', 'a8'] },
  { q: 'White to move. The black king is on g4. Can he catch the a-pawn?', fen: '8/8/8/8/P5k1/8/8/6K1 w - - 0 1', choices: ['Yes', 'No, the pawn wins the race'], a: 1, ok: 'The square runs from a4 to e8. The king on g4 is outside, and it is your move.' } ],
  drills: [{ fen: '8/8/8/8/P5k1/8/8/6K1 w - - 0 1', side: 'w', goal: 'win', note: 'Make a queen, then use what you know.' }] },
{ id: 'opposition', min: 500, title: 'The opposition', sum: 'The most useful idea in king endings.', group: 'King and pawn', steps: [
  { t: 'When the kings face each other with one square between them, the side that does not have to move is in charge. That is called having the opposition.', fen: '8/8/4k3/8/4K3/4P3/8/8 b - - 0 1', arrows: [['e4', 'e6', 'warn']] },
  { t: 'Black must give way. The moment he steps left, you go right, and your king gets in front of the pawn to clear the road.', fen: '8/8/3k4/8/4K3/4P3/8/8 w - - 0 1', arrows: [['e4', 'f5', 'good']] },
  { q: 'White to move. Black has stepped aside. Go past him.', fen: '8/8/3k4/8/4K3/4P3/8/8 w - - 0 1', move: ['e4f5'], ok: 'King first, pawn second. Remember that order.' },
  { q: 'Is it better to have your king in front of the pawn or behind it?', choices: ['In front', 'Behind', 'It makes no difference'], a: 0, ok: 'In front. The king clears the path and the pawn follows.' } ],
  drills: [{ fen: '8/8/4k3/8/4K3/4P3/8/8 b - - 0 1', side: 'w', goal: 'win', note: 'You have the opposition. Get your king in front, then promote.' },
    { fen: '8/8/8/4k3/4p3/8/4K3/8 w - - 0 1', side: 'w', goal: 'draw', hold: 16, note: 'Now defend. Stay in front of the pawn. When he comes forward, step straight back, never sideways.' }] },
{ id: 'rookpawn', min: 700, title: 'The edge pawn', sum: 'Why a-pawns and h-pawns often draw.', group: 'King and pawn', steps: [
  { t: 'With a pawn on the edge, the defender only has to reach the corner. There is no other side to come round from, so it ends in stalemate.', fen: '7k/8/6K1/7P/8/8/8/8 b - - 0 1', marks: ['h8'] },
  { q: 'You are Black and a pawn down. Where should your king run?', fen: '8/8/3k4/6KP/8/8/8/8 b - - 0 1', choices: ['To the h8 corner', 'To the h-pawn itself', 'Towards the middle'], a: 0, ok: 'Reach h8 or g8 and you cannot be moved out.' } ],
  drills: [{ fen: '8/4k3/8/6KP/8/8/8/8 b - - 0 1', side: 'b', goal: 'draw', hold: 14, note: 'Get to the corner and stay there.' }] },
{ id: 'outside', min: 900, title: 'The outside passed pawn', sum: 'A decoy that wins on the other wing.', group: 'King and pawn', steps: [
  { t: 'A passed pawn far from the other pawns is a decoy. Their king has to go and stop it. While he is away, your king eats everything else.', fen: '8/5pk1/6p1/7p/P6P/6P1/5PK1/8 w - - 0 1', arrows: [['a4', 'a8', 'good'], ['g2', 'f6', 'good']] },
  { q: 'What should you do first in the ending above?', fen: '8/5pk1/6p1/7p/P6P/6P1/5PK1/8 w - - 0 1', choices: ['Run with the a-pawn at once', 'Bring the king to the centre', 'Push all the kingside pawns'], a: 1, ok: 'King to the centre first. Then the pawn and the king work as a pair.' } ],
  drills: [{ fen: '8/5pk1/6p1/7p/P6P/6P1/5PK1/8 w - - 0 1', side: 'w', goal: 'win', note: 'Centralise, use the a-pawn as bait, then win the kingside pawns.' }] },
{ id: 'breakthrough', min: 1000, title: 'The breakthrough', sum: 'Three pawns against three, and one gets through.', group: 'King and pawn', steps: [
  { t: 'When pawns are locked face to face, a sacrifice can open a road. Kings are too far away to help either side.', fen: '8/ppp5/8/PPP5/8/7k/8/7K w - - 0 1' },
  { q: 'White to move. Break through.', fen: '8/ppp5/8/PPP5/8/7k/8/7K w - - 0 1', move: ['b5b6'], ok: 'If axb6, then c6! If cxb6, then a6! Either way, one pawn runs free.' } ],
  drills: [{ fen: '8/ppp5/8/PPP5/8/7k/8/7K w - - 0 1', side: 'w', goal: 'win', note: 'Sacrifice, queen, and stay calm.' }] },
{ id: 'triangle', min: 1500, title: 'Triangulation', sum: 'Lose a move on purpose.', group: 'King and pawn', steps: [
  { t: 'Sometimes you want the same position with the other side to move. Your king takes three steps to come back; his can only take two.', fen: '8/2k5/p1P5/P1K5/8/8/8/8 w - - 0 1', arrows: [['c5', 'd5'], ['d5', 'd4'], ['d4', 'c5']] },
  { q: 'White to move. Start the triangle.', fen: '8/2k5/p1P5/P1K5/8/8/8/8 w - - 0 1', move: ['c5d5'], ok: 'When you return to c5 it will be Black’s turn, and he must give ground.' } ],
  drills: [{ fen: '8/2k5/p1P5/P1K5/8/8/8/8 w - - 0 1', side: 'w', goal: 'win', note: 'Pass the move back to him, then go in.' }] },
{ id: 'philidor', min: 1000, title: 'The Philidor defence', sum: 'Rook ending: how to draw a pawn down.', group: 'Rook endings', steps: [
  { t: 'You are Black, a pawn down. Put your king in front of the pawn and your rook on your third row. Their king cannot come forward.', fen: '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1', arrows: [['h6', 'a6', 'good']] },
  { t: 'Wait along that row. Only when the pawn steps onto it do you send your rook to the far end and give check after check from behind.', fen: '4k3/R7/4P2r/3K4/8/8/8/8 b - - 0 1', arrows: [['h6', 'h1', 'good']] },
  { q: 'The pawn has just moved to e6. What now?', fen: '4k3/R7/1r2P3/3K4/8/8/8/8 b - - 0 1', move: ['b6b1', 'b6b2', 'b6b3'], anyof: true, ok: 'With the pawn on e6, their king has no shelter from checks from behind.' } ],
  drills: [{ fen: '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1', side: 'b', goal: 'draw', hold: 18, note: 'Third row, wait, then check from behind.' }] },
{ id: 'lucena', min: 1100, title: 'The Lucena position', sum: 'Rook ending: how to win a pawn up.', group: 'Rook endings', steps: [
  { t: 'Your king is in front of the pawn, but he cannot get out without being checked for ever. The answer is to build a bridge.', fen: '6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1', arrows: [['f1', 'f4', 'good']] },
  { q: 'White to move. Put the rook on the fourth row, ready to block checks later.', fen: '6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1', move: ['f1f4', 'f1e1'], anyof: true, ok: 'Now the king comes out, and when the checks come, the rook steps in between. That is the bridge.' },
  { t: 'Here is the end of it. The king has walked out, Black has just checked from behind, and the rook blocks on g4. The pawn cannot be stopped.', fen: '8/3k2P1/8/6K1/4R3/8/8/6r1 w - - 0 1', arrows: [['e4', 'g4', 'good']] } ],
  drills: [{ fen: '6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1', side: 'w', goal: 'win', note: 'Rook to the fourth row, king out, block the check.' }] },
{ id: 'rookbehind', min: 900, title: 'Rooks belong behind passed pawns', sum: 'Yours or theirs.', group: 'Rook endings', steps: [
  { t: 'With your rook behind your own passed pawn, it gains room with each step the pawn takes. In front, it loses room and ends up stuck.', fen: '1r3k2/5pp1/7p/P7/8/8/5PPP/R5K1 w - - 0 1', arrows: [['a1', 'a7', 'good']] },
  { q: 'Their passed pawn is on b3. Where does your rook belong?', fen: '6k1/5pp1/7p/8/8/1p6/5PPP/R5K1 w - - 0 1', move: ['a1b1', 'a1a3'], anyof: true, ok: 'Get to the b-file and stop it early. The longer you wait, the more it costs.' } ],
  drills: [{ fen: '2r3k1/5pp1/7p/PP6/8/8/5PPP/R5K1 w - - 0 1', side: 'w', goal: 'win', note: 'Two passed pawns, rook behind. Push them together, but mind your back row.' }] },
{ id: 'vancura', min: 1800, title: 'The Vancura defence', sum: 'Side checks against an edge pawn.', group: 'Rook endings', steps: [
  { t: 'Against a rook’s pawn with their rook stuck in front of it, attack the pawn from the side. Their king has nowhere to hide from side checks.', fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1', arrows: [['f6', 'a6', 'good'], ['f6', 'f5', 'hit']] },
  { t: 'Keep your king on g7 or h7. Any closer and a check from their rook wins at once; any other row and they get a free move.', fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1', marks: ['g7', 'h7'] } ],
  drills: [{ fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1', side: 'b', goal: 'draw', hold: 22, note: 'Check from the side when the king guards the pawn. Otherwise stay on the sixth row.' }] },
{ id: 'qvp', min: 1300, title: 'Queen against a pawn', sum: 'One step from promotion.', group: 'Piece endings', steps: [
  { t: 'The pawn is about to promote. Check, and keep checking, until their king has to stand in front of his own pawn. That gives you one free move to bring your king closer.', fen: '7K/8/8/8/8/8/3pk3/6Q1 w - - 0 1' },
  { q: 'Which pawns on the seventh row usually draw against a queen?', choices: ['Edge and bishop pawns (a, c, f, h)', 'Centre pawns (d, e)', 'All of them'], a: 0, ok: 'With those, the defender has a stalemate trick. Centre and knight pawns lose.' } ],
  drills: [{ fen: '7K/8/8/8/8/8/3pk3/6Q1 w - - 0 1', side: 'w', goal: 'win', note: 'Force him in front of the pawn, step closer, repeat.' }] },
{ id: 'bb', min: 1400, title: 'Two bishops', sum: 'Drive the king into a corner.', group: 'Piece endings', steps: [
  { t: 'Side by side, two bishops build a wall the king cannot cross. Shrink the space, bring your king, and finish in a corner. Any corner will do.', fen: '8/8/8/4k3/8/3BB3/3K4/8 w - - 0 1', arrows: [['d3', 'h7', 'good'], ['e3', 'h6', 'good']] } ],
  drills: [{ fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', side: 'w', goal: 'win', note: 'Bishops together in the centre, then the king.' }] },
{ id: 'bn', min: 2000, title: 'Bishop and knight', sum: 'The hardest basic checkmate.', group: 'Piece endings', steps: [
  { t: 'He can only be mated in a corner of your bishop’s colour. Drive him to the edge, then along it, with the knight tracing a letter W.', fen: '7k/8/5K2/4N3/4B3/8/8/8 w - - 0 1', marks: ['a8', 'h1'] },
  { t: 'You have 50 moves. If it goes wrong, slow down: king and knight close together, bishop on a long diagonal.', fen: '7k/8/5K2/4N3/4B3/8/8/8 w - - 0 1' } ],
  drills: [{ fen: '7k/8/5K2/4N3/4B3/8/8/8 w - - 0 1', side: 'w', goal: 'win', note: 'Light corners: a8 or h1.' }] },
];
export const endgameById = id => ENDGAMES.find(e => e.id === id);
