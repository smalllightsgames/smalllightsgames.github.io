// Board themes, piece sets and colour mode.
import { S } from './store.js';
export const BOARDS = [
  { id: 'sky', name: 'Open sky', l: '#e9f3fd', d: '#7ba6d8' }, { id: 'maple', name: 'Maple', l: '#efd9b0', d: '#b3804d', hl: '#ffe04ab0', hl0: '#ffe04a70', wood: 1 }, { id: 'walnut', name: 'Walnut', l: '#d9b98c', d: '#7a4e31', wood: 1 },
  { id: 'rosewood', name: 'Rosewood', l: '#e7c7a4', d: '#8b3f36', wood: 1 }, { id: 'club', name: 'Club green', l: '#eeeed5', d: '#769656', hl: '#f7ee4fc4', hl0: '#f7ee4f8c' }, { id: 'marble', name: 'Marble', l: '#f1f1ee', d: '#8d9aa5', marble: 1 },
  { id: 'slate', name: 'Slate', l: '#c9d1da', d: '#64748a' }, { id: 'night', name: 'Night', l: '#7787a8', d: '#3c4a6b', hl: '#ffc94a90', hl0: '#ffc94a5c' }, { id: 'plum', name: 'Plum', l: '#eadff0', d: '#8d6ba6' },
  { id: 'coral', name: 'Coral', l: '#ffe9de', d: '#e2886b' }, { id: 'print', name: 'Newspaper', l: '#ffffff', d: '#c4c4c0', hatch: 1 }, { id: 'contrast', name: 'High contrast', l: '#ffffff', d: '#4d6fd6', hl: '#ffb300d8', hl0: '#ffb300a0' } ];
export const PIECES = [['cburnett', 'Classic'], ['merida', 'Tournament'], ['celtic', 'Carved'], ['spatial', 'Slim'], ['fantasy', 'Fantasy'], ['chessnut', 'Bold'], ['rhosgfx', 'Terracotta'], ['papercut', 'Papercut'], ['totoy', 'Toy box']];
const cache = {}, sets = {};
/** The whole board as one CSS background, so scrolling and dragging never repaint squares. n is how many squares across. */
export function boardImage(id, n = 8) {
  const k = id + n; if (cache[k]) return cache[k];
  const t = BOARDS.find(b => b.id === id) || BOARDS[0];
  // Plain boards are two flat colours, so a gradient draws them perfectly sharp at any size.
  if (!t.wood && !t.marble && !t.hatch) return (cache[k] = `conic-gradient(${t.d} 25%,${t.l} 0 50%,${t.d} 0 75%,${t.l} 0) 0 0/${200 / n}% ${200 / n}%`);
  // The rest are drawn once. Each square is worked out on a 96 by 96 grid and scaled to px pixels.
  const px = n > 2 ? 132 : 110, z = 96, c = document.createElement('canvas'); c.width = c.height = px * n; const x = c.getContext('2d');
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < n; r++) for (let f = 0; f < n; f++) {
    const dark = (r + f) % 2; x.save(); x.translate(f * px, r * px); x.scale(px / z, px / z); x.beginPath(); x.rect(0, 0, z, z); x.clip(); x.fillStyle = dark ? t.d : t.l; x.fillRect(0, 0, z, z);
    if (t.wood) { x.fillStyle = `rgba(${dark ? '40,16,4' : '110,60,20'},${R() * .1})`; x.fillRect(0, 0, z, z); const a = R() * 30, w = 2 + R() * 3; for (let i = -4; i < 26; i++) { x.beginPath(); x.strokeStyle = `rgba(${dark ? '30,12,4' : '120,70,28'},${.05 + R() * .13})`; x.lineWidth = .5 + R() * 1.8; const y = i * (z / 22) + R() * 3; x.moveTo(0, y); x.bezierCurveTo(z * .3, y + w + Math.sin(i + a) * 4, z * .6, y - w, z, y + Math.cos(i + a) * 3); x.stroke(); } }
    if (t.marble) for (let i = 0; i < 5; i++) { x.beginPath(); x.strokeStyle = `rgba(${dark ? '255,255,255' : '90,100,115'},${.06 + R() * .16})`; x.lineWidth = .6 + R() * 1.6; let X = R() * z, y = -4; x.moveTo(X, y); while (y < z + 6) { X += (R() - .45) * 26; y += 8 + R() * 14; x.lineTo(X, y); } x.stroke(); }
    if (t.hatch && dark) { x.fillStyle = '#fff'; x.fillRect(0, 0, z, z); x.strokeStyle = '#8e8e8a'; x.lineWidth = 4; for (let i = -z; i < z; i += 16) { x.beginPath(); x.moveTo(i, z); x.lineTo(i + z, 0); x.stroke(); } }
    x.restore();
  }
  return (cache[k] = `url(${c.toDataURL(t.hatch ? 'image/png' : 'image/jpeg', .9)}) 0 0/100% 100%`);
}
/** Each piece becomes a short blob address, which keeps the page's styles small however detailed the set is. */
export async function pieceSet(id) { if (!sets[id]) { const j = await (await fetch(`pieces/${id}.json`)).json(); sets[id] = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, `url("${URL.createObjectURL(new Blob([v], { type: 'image/svg+xml' }))}")`])); } return sets[id]; }
export async function applyLook() {
  const L = S.look, el = document.documentElement, host = matchMedia('(prefers-color-scheme: dark)').matches;
  if (L.mode === 'auto') delete el.dataset.mode; else el.dataset.mode = L.mode;
  el.toggleAttribute('data-contrast', !!L.contrast); el.dataset.text = L.text; el.toggleAttribute('data-still', L.anim === 'off');
  const dark = L.mode === 'dark' || (L.mode === 'auto' && host);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0f1828' : '#74bdfb');
  const t = BOARDS.find(b => b.id === L.board) || BOARDS[0];
  let st = document.getElementById('look'); if (!st) { st = document.createElement('style'); st.id = 'look'; document.head.append(st); }
  const board = `.bd .bg{background:${boardImage(t.id)}}.bd .cl{color:${t.d}}.bd .cd{color:${t.l}}:root{--hl:${t.hl || '#ffd943d0'};--hl0:${t.hl0 || '#ffdf5cb0'}}`; if (!st.textContent) st.textContent = board;
  let set; try { set = await pieceSet(L.pieces); } catch { set = await pieceSet((L.pieces = 'cburnett')); }
  st.textContent = board + Object.entries(set).map(([k, u]) => `.${k}{background-image:${u}}.bd .p.${k}{background-image:${u},var(--ground)}`).join('');
}
export const animMs = () => ({ off: 0, fast: 110, normal: 190, slow: 320 }[S.look.anim] ?? 190);
