// The opponents, drawn as chess pieces with faces. Each one is a few flat shapes with a shaded side.
const PAL = { w: { a: '#ffffff', b: '#d5e4f8', c: '#9fbbe0', eye: '#16284b', blush: '#ffb9a3' }, b: { a: '#3a4a70', b: '#27345a', c: '#5a6d99', eye: '#ffffff', blush: '#e88a78' } };
const FOOT = '<path d="M52 176h96a12 12 0 0 1 12 12v22H40v-22a12 12 0 0 1 12-12z"/><rect x="54" y="160" width="92" height="22" rx="10"/>';
const NECK = '<path d="M66 170c16-18 21-34 22-58h24c1 24 6 40 22 58z"/><rect x="68" y="104" width="64" height="15" rx="7.500"/>';
const BODY = {
  p: `<circle cx="100" cy="70" r="41"/>${NECK}${FOOT}`,
  b: `<circle cx="100" cy="17" r="9"/><path d="M100 20c30 20 43 42 43 60 0 20-19 32-43 32S57 100 57 80c0-18 13-40 43-60z"/>${NECK}${FOOT}`,
  r: `<path d="M50 32a5 5 0 0 1 5-5h17a5 5 0 0 1 5 5v11h12V32a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v11h12V32a5 5 0 0 1 5-5h17a5 5 0 0 1 5 5v62a14 14 0 0 1-14 14H64a14 14 0 0 1-14-14z"/><path d="M66 104h68l8 64H58z"/>${FOOT}`,
  q: `<circle cx="46" cy="35" r="8"/><circle cx="82" cy="20" r="8"/><circle cx="118" cy="20" r="8"/><circle cx="154" cy="35" r="8"/><path d="M46 38l20 26 16-42 18 34 18-34 16 42 20-26-9 58c-2 12-20 18-45 18s-43-6-45-18z"/>${NECK}${FOOT}`,
  k: `<path d="M93 6h14v12h12v13h-12v13H93V31H81V18h12z"/><path d="M100 40c30 0 50 8 50 24 0 10-9 24-14 40-2 6-16 10-36 10s-34-4-36-10c-5-16-14-30-14-40 0-16 20-24 50-24z"/>${NECK}${FOOT}`,
  n: `<path d="M92 14l14 13c33 5 47 40 43 84-2 22-7 37-7 53H64c0-26 15-38 27-52-10 1-17 8-27 10-14 2-26-11-21-25 5-12 22-19 28-38 3-11 7-20 11-26l4-17z"/>${FOOT}` };
// x, y and spread of the eyes, and how big they are
const EYES = { p: [96, 68, 16, 6], b: [96, 78, 16, 6], r: [96, 74, 18, 6.2], q: [97, 86, 18, 5.8], k: [97, 78, 19, 6.2] };
const line = (d, c, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function look(k, m, p) {
  if (k === 'n') return side(m, p);
  const [x, y, s, r] = EYES[k], L = x - s, R = x + s, my = y + 17, by = y - 13;
  const dot = '<g fill="' + p.eye + `"><ellipse cx="${L}" cy="${y}" rx="${r}" ry="${r * 1.18}"/><ellipse cx="${R}" cy="${y}" rx="${r}" ry="${r * 1.18}"/></g>`, shut = up => line(`M${L - 6} ${y}q6 ${up ? -7 : 6} 12 0M${R - 6} ${y}q6 ${up ? -7 : 6} 12 0`, p.eye);
  const cheeks = `<g fill="${p.blush}" opacity=".75"><circle cx="${L - 6}" cy="${y + 11}" r="5"/><circle cx="${R + 6}" cy="${y + 11}" r="5"/></g>`, brow = (a, b) => line(`M${L - 7} ${by + a}L${L + 5} ${by + b}M${R - 5} ${by + b}L${R + 7} ${by + a}`, p.eye, 3.8);
  const smile = line(`M${x - 7} ${my - 2}q7 8 14 0`, p.eye, 3.6), flat = line(`M${x - 6} ${my}h12`, p.eye, 3.6), smirk = line(`M${x - 6} ${my + 1}q8 3 13-4`, p.eye, 3.6);
  return { happy: dot + cheeks + smile, glad: shut(true) + cheeks + smile, sleepy: shut(false) + flat, calm: dot + smile, fierce: dot + brow(-1, 5) + smirk, stern: dot + brow(1, 4) + flat, cheeky: dot + line(`M${L - 6} ${by - 3}q6-5 12 0`, p.eye, 3.6) + smirk }[m] || dot + smile;
}
/** Knights are seen from the side, so they get one eye. */
function side(m, p) {
  const open = `<ellipse cx="87" cy="62" rx="6" ry="7.2" fill="${p.eye}"/>`, blush = `<circle cx="80" cy="82" r="6.5" fill="${p.blush}" opacity=".7"/>`, smile = line('M49 105q9 1 14-7', p.eye, 3.8), nose = `<circle cx="51" cy="91" r="2.6" fill="${p.c}"/>`;
  return nose + ({ sleepy: line('M79 62q7 6 14 0', p.eye) + line('M49 103l13-3', p.eye, 3.8), cheeky: open + line('M78 47q8-7 16-1', p.eye, 3.8) + smile + blush, happy: open + smile + blush }[m] || open + smile);
}
let n = 0;
/** bust('bQ', 'fierce'): a piece with a face, as an SVG picture. */
export function bust(pc, mood = 'calm', cls = '') {
  const p = PAL[pc[0]], k = pc[1].toLowerCase(), id = 'bu' + n++;
  return `<svg class="bust ${cls}" viewBox="14 0 172 210" aria-hidden="true"><clipPath id="${id}"><path d="M112 0h90v212h-90c14-20 10-60 4-104 8-30 6-70-4-108z"/></clipPath><g fill="${p.a}">${BODY[k]}</g><g fill="${p.b}" clip-path="url(#${id})">${BODY[k]}</g>${k === 'b' ? line('M118 38L104 60', p.c, 5) : k === 'n' ? line('M118 40c14 14 17 38 13 66M106 30l-2 12', p.c, 5) : k === 'q' ? line('M64 104c20 9 52 9 72 0', p.c, 4) : k === 'r' ? line('M58 54h84', p.c, 4) : ''}${look(k, mood, p)}</svg>`;
}
