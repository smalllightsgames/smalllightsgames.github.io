// The opponents. Ratings are approximate: see tests/ladder.mjs and the notes in Settings.
import { bust } from './chars.js';
export const BOTS = [
  { id: 'pip', mood: 'happy', name: 'Pip', r: 150, pc: 'bP', bg: '#ffd9a8', line: 'Just learned the rules. Often forgets to take back.' },
  { id: 'moss', mood: 'sleepy', name: 'Moss', r: 250, pc: 'wP', bg: '#a7d8a0', style: { pawns: 1.2 }, line: 'Loves pushing pawns. Leaves pieces behind.' },
  { id: 'dot', mood: 'fierce', name: 'Dot', r: 350, pc: 'bQ', bg: '#ffb3a7', style: { queen: 1.4, attack: .6 }, script: { w: ['e2e4', 'd1h5', 'f1c4', 'h5f7'], b: ['e7e5', 'd8h4', 'f8c5', 'h4f2'] }, line: 'Brings the queen out early and goes for a quick checkmate.' },
  { id: 'otto', mood: 'cheeky', name: 'Otto', r: 450, pc: 'bN', bg: '#bcd4ff', style: { knights: 1 }, line: 'Knights everywhere. Watch for forks.' },
  { id: 'hazel', mood: 'glad', name: 'Hazel', r: 550, pc: 'wB', bg: '#e8d0a9', style: { quiet: .8 }, line: 'Careful and quiet. Waits for you to slip.' },
  { id: 'rook', mood: 'stern', name: 'Bram', r: 700, pc: 'wR', bg: '#c9e6e0', style: { trade: 1 }, line: 'Trades everything. Good practice for simple endings.' },
  { id: 'ivy', mood: 'fierce', name: 'Ivy', r: 850, pc: 'wQ', bg: '#d8c4f2', style: { attack: 1 }, line: 'Attacks your king from move one.' },
  { id: 'finn', mood: 'happy', name: 'Finn', r: 1000, pc: 'wN', bg: '#ffc9d8', line: 'A steady club beginner. Takes what you leave.' },
  { id: 'marta', mood: 'calm', name: 'Marta', r: 1200, pc: 'bB', bg: '#b7e3f5', style: { quiet: .6 }, line: 'Develops well and rarely blunders outright.' },
  { id: 'theo', mood: 'cheeky', name: 'Theo', r: 1400, pc: 'bR', bg: '#f2c48f', style: { attack: .7 }, line: 'Knows a few openings and calculates two moves deep.' },
  { id: 'saga', mood: 'sleepy', name: 'Saga', r: 1600, pc: 'bN', bg: '#a9c1b0', style: { pawns: .5 }, line: 'Grinds. Small edges turn into long endings.' },
  { id: 'luca', mood: 'cheeky', name: 'Luca', r: 1800, pc: 'wB', bg: '#e6b8b8', style: { attack: .6 }, line: 'Sharp and well prepared.' },
  { id: 'vera', mood: 'stern', name: 'Vera', r: 2000, pc: 'bQ', bg: '#c3c9ee', line: 'Expert level. Punishes loose moves at once.' },
  { id: 'north', mood: 'stern', name: 'North', r: 2300, pc: 'bK', bg: '#9fb4cf', line: 'Very strong. Bring your best preparation.' } ];
export const botById = id => BOTS.find(b => b.id === id);
export const face = b => `<span class="face" style="--fc:${b.bg}">${bust(b.pc, b.mood)}</span>`;
/** A bot that sits at the player's own level, so the result is always worth something. */
export const matched = r => ({ id: 'match', mood: 'glad', name: 'Echo', r: Math.round(Math.max(120, Math.min(2400, r)) / 10) * 10, pc: 'wK', bg: '#8fc6f7', line: 'Plays at your level and moves with you.' });
