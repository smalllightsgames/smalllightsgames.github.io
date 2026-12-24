// Puzzle themes: name and the rating from which each one is worth training.
export const THEMES = {
  hp: ['Free pieces', 0], m1: ['Checkmate in one', 0], br: ['Back-rank mate', 400], m2: ['Checkmate in two', 500], fk: ['Forks', 550], pn: ['Pins', 600], sk: ['Skewers', 700], da: ['Discovered attacks', 700], tp: ['Trapped pieces', 800], ka: ['Attacking the king', 800],
  op: ['In the opening', 600], eg: ['Endgames', 500], cd: ['Take the defender', 900], df: ['Deflection', 900], at: ['Attraction', 1000], sm: ['Smothered mate', 900], dc: ['Double check', 1000], m3: ['Checkmate in three', 1000], sc: ['Sacrifices', 1200], ap: ['Advanced pawns', 1000], dm: ['Defence', 1100], iz: ['In-between moves', 1300], cl: ['Clearance', 1500], if: ['Interference', 1600], xr: ['X-ray', 1600], qm: ['Quiet moves', 1400], zz: ['Zugzwang', 1500], m4: ['Checkmate in four', 1700], re: ['Rook endings', 1000], pe: ['Pawn endings', 900] };
export const themeName = c => THEMES[c]?.[0];
