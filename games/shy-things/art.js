/* Shy Things: everything painted. Uses the Shy rules only to know where light and stares fall. */
(function (root) {
'use strict';
const S = root.Shy, TAU = Math.PI * 2;
const C = {bone: '#ece4d3', boneD: '#c4b9a2', ox: '#7a2e2a', oxD: '#561d1c', oxL: '#9b463d', must: '#d9a429', mustD: '#a87817', mustL: '#edc35a',
  soot: '#23252b', tea: '#5c301c', dark: '#14141b', steel: '#cfd8d8', steelD: '#7f8d92', steelL: '#f2f6f4', iron: '#383c46', ironL: '#6d7482',
  navy: '#2b4672', navyD: '#1a2d4d', navyL: '#4a6b9f', teal: '#1d8580', tealD: '#125e5c', tealL: '#46aaa2', wood: '#b98a56', woodD: '#85592f', woodL: '#d8b07c'};

const ROOMS = [
  {name: 'Kitchen',       wall: '#d9a429', ink: '#23252b', cloth: '#7f969c', line: '56,80,90',  pat: 'gingham'},
  {name: 'Dining room',   wall: '#7a2e2a', ink: '#f3e6cf', cloth: '#a9a48c', line: '96,88,58',  pat: 'damask'},
  {name: 'Hall',          wall: '#1f5f5c', ink: '#eef3e6', cloth: '#a88560', line: '92,58,28',  pat: 'planks'},
  {name: 'Gallery',       wall: '#2a3f70', ink: '#eceadd', cloth: '#a79a92', line: '84,66,62',  pat: 'herring'},
  {name: 'Dressing room', wall: '#c4606c', ink: '#2a1518', cloth: '#959ab0', line: '66,70,104', pat: 'stripe'},
  {name: 'Sewing room',   wall: '#d3582c', ink: '#26120b', cloth: '#93a59b', line: '52,84,74',  pat: 'stitch'},
  {name: 'Conservatory',  wall: '#3d6b3c', ink: '#eff3df', cloth: '#b7ac90', line: '110,96,64', pat: 'tiles'},
  {name: 'Attic',         wall: '#553052', ink: '#f2e5e6', cloth: '#8c8398', line: '52,42,66',  pat: 'boards'}
];

function ell(c, x, y, rx, ry, f, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fillStyle = f; c.fill(); }
function poly(c, pts, f) { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); }

/* ---------- Objects, drawn around 0,0 and about 44 across ---------- */
const paint = {
  c(c) {
    c.lineWidth = 5.5; c.strokeStyle = C.boneD; c.beginPath(); c.ellipse(18, 1, 8, 9, .2, -1.7, 1.9); c.stroke();
    c.lineWidth = 3; c.strokeStyle = C.bone; c.beginPath(); c.ellipse(17.4, .2, 8, 9, .2, -1.7, 1.7); c.stroke();
    const b = new Path2D('M-20 -11C-20 6 -13 17 -8 19C-4 21 4 21 8 19C13 17 20 6 20 -11Z');
    c.fillStyle = C.bone; c.fill(b); c.save(); c.clip(b);
    c.fillStyle = C.boneD; c.beginPath(); c.moveTo(7, -14); c.quadraticCurveTo(10, 8, 0, 24); c.lineTo(26, 24); c.lineTo(26, -14); c.fill();
    c.strokeStyle = C.ox; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, -3, 21, 7, 0, 0, 3.15); c.stroke();
    c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 1, 20, 7, 0, 0, 3.15); c.stroke(); c.restore();
    ell(c, 0, -11, 20, 7.4, '#f8f3e6'); ell(c, 0, -10.4, 17, 5.6, C.tea); ell(c, -5, -9.6, 7, 2, '#8a5230');
    poly(c, [[-13, -16.6], [-8, -18], [-10, -14.6]], C.boneD);
  },
  p(c) {
    const b = new Path2D('M-10 -8C-11 4 -16 10 -16 17C-16 24 16 24 16 17C16 10 11 4 10 -8Z');
    c.fillStyle = C.ox; c.fill(b); c.save(); c.clip(b);
    c.fillStyle = C.oxD; c.beginPath(); c.moveTo(4, -10); c.quadraticCurveTo(5, 8, 9, 26); c.lineTo(20, 26); c.lineTo(20, -10); c.fill();
    c.fillStyle = C.oxL; c.beginPath(); c.moveTo(-8, -8); c.quadraticCurveTo(-9, 6, -12, 16); c.lineTo(-9, 17); c.quadraticCurveTo(-5, 4, -5, -8); c.fill(); c.restore();
    c.strokeStyle = C.bone; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-3, 14); c.lineTo(-3, 4); c.arc(-1, 6.6, 2.8, -1.6, 1.6); c.stroke();
    ell(c, 0, -8, 11, 4, C.mustD);
    c.fillStyle = C.must; c.beginPath(); c.moveTo(-11, -9); c.bezierCurveTo(-12, -28, 12, -28, 11, -9); c.ellipse(0, -9, 11, 3.6, 0, 0, 3.15); c.fill();
    ell(c, -4, -17, 3, 4.6, C.mustL, .4);
    for (const [x, y] of [[0, -20], [4, -18], [1, -15.5], [6, -14], [-2, -12]]) ell(c, x, y, 1.1, .8, C.soot);
  },
  m(c, o) {
    poly(c, [[20, -4], [27, -11], [27, 5], [20, 14]], C.mustD); poly(c, [[-23, -4], [-15, -11], [27, -11], [20, -4]], C.mustL);
    c.fillStyle = C.must; c.fillRect(-23, -4, 43, 18); c.fillStyle = C.soot; c.fillRect(-23, 9.5, 43, 4.5);
    ell(c, -2, 3, 5, 5, C.ox); c.strokeStyle = C.ox; c.lineWidth = 1.4;
    for (let i = 0; i < 10; i++) { const a = i * .628; c.beginPath(); c.moveTo(-2 + Math.cos(a) * 6, 3 + Math.sin(a) * 5.4); c.lineTo(-2 + Math.cos(a) * 9.5, 3 + Math.sin(a) * 6.4); c.stroke(); }
    c.strokeStyle = '#e2c79a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, -8); c.lineTo(8, -27); c.stroke(); c.lineCap = 'butt';
    ell(c, 8.2, -28, 2.7, 3.4, o && o.lit ? C.soot : C.ox);
  },
  f(c) {
    const b = new Path2D('M-3 22C-5 22 -5 18 -4 14L-2.4 1C-8 -1 -9.5 -5 -9.5 -10L-9.5 -25L-7 -25L-6.4 -11L-4.4 -11L-4 -26L-1.6 -26L-1.2 -11L1.2 -11L1.6 -26L4 -26L4.4 -11L6.4 -11L7 -25L9.5 -25L9.5 -10C9.5 -5 8 -1 2.4 1L4 14C5 18 5 22 3 22Z');
    c.lineWidth = 2.4; c.lineJoin = 'round'; c.strokeStyle = '#4f5b61'; c.stroke(b); c.fillStyle = C.steel; c.fill(b); c.save(); c.clip(b);
    c.fillStyle = C.steelD; c.fillRect(1.6, -30, 12, 60); c.fillStyle = C.steelL; c.fillRect(-9, -30, 2.4, 30); c.fillRect(-2.6, 0, 1.6, 22); c.restore();
    ell(c, 0, 17, 1.4, 1.4, C.ox);
  },
  k(c) {                                   // lies flat, points along +x
    c.lineJoin = 'round'; c.fillStyle = C.iron; c.strokeStyle = C.iron;
    c.lineWidth = 5; c.beginPath(); c.arc(-14, 0, 8, 0, TAU); c.stroke();
    c.fillRect(-7, -2.6, 28, 5.2); poly(c, [[20, -5], [29, 0], [20, 5]], C.iron);
    c.fillRect(8, 2, 4, 9); c.fillRect(14, 2, 4, 7); c.fillRect(-7, -4.4, 4, 8.8);
    c.strokeStyle = C.ironL; c.lineWidth = 1.5; c.beginPath(); c.arc(-14, 0, 9, 3.4, 5.6); c.moveTo(-2, -1.4); c.lineTo(20, -1.4); c.stroke();
    c.strokeStyle = C.ox; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-20, 4); c.quadraticCurveTo(-28, 8, -25, 14); c.stroke();
  },
  o(c, o, i) {
    const lady = i % 2;
    c.strokeStyle = C.woodD; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, 16); c.lineTo(-12, 23); c.moveTo(8, 16); c.lineTo(12, 23); c.stroke();
    ell(c, 0, -2, 19, 23, C.mustD); ell(c, -1, -3, 17.5, 21.5, C.must); ell(c, 0, -2, 13.5, 17.5, lady ? '#4b2f3f' : '#2d4238');
    c.save(); c.beginPath(); c.ellipse(0, -2, 13.5, 17.5, 0, 0, TAU); c.clip();
    ell(c, 0, 17, 13, 9, lady ? '#c4606c' : C.soot); poly(c, [[-4, 9], [4, 9], [0, 16]], C.bone);
    if (lady) { ell(c, 0, -9, 9.5, 9, '#6b3a22'); ell(c, 0, -17, 4.5, 4, '#6b3a22'); }
    ell(c, 0, -1, 7.6, 9.6, '#e3b896'); ell(c, 3.4, 0, 3.6, 8, 'rgba(150,90,64,.3)');
    if (!lady) { ell(c, 0, -10.5, 8, 3.6, '#4a4440'); c.fillStyle = '#4a4440'; c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(7, 2, 8, 6); c.quadraticCurveTo(3, 6.4, 0, 4.6); c.quadraticCurveTo(-3, 6.4, -8, 6); c.quadraticCurveTo(-7, 2, 0, 3); c.fill(); }
    else ell(c, 0, 5, 2.4, 1.1, C.ox);
    const a = (o ? o.dir : 2) * Math.PI / 4;
    for (const x of [-3.4, 3.4]) { ell(c, x, -2.4, 2.7, 2.1, '#fff'); ell(c, x + Math.cos(a) * 1.4, -2.4 + Math.sin(a) * 1, 1.25, 1.4, C.soot); }
    c.restore(); ell(c, -10, -15, 2.4, 4, C.mustL, .6);
  },
  g(c) {
    const b = new Path2D('M-10 22L-9 8C-15 4 -20 -2 -18 -6C-16 -9 -12 -5 -9 -2L-10 -16C-10 -21 -5 -21 -5 -16L-4 -20C-4 -26 2 -26 1.6 -20L2.4 -17C3 -23 8 -22 7.6 -17L8 -12C9 -17 13.6 -16 13 -10C12.6 -2 13 4 10 9L11 22Z');
    c.fillStyle = C.navy; c.fill(b); c.save(); c.clip(b);
    c.fillStyle = C.navyD; c.beginPath(); c.moveTo(7, -28); c.quadraticCurveTo(5, 0, 5, 26); c.lineTo(20, 26); c.lineTo(20, -28); c.fill();
    c.strokeStyle = C.navyL; c.lineWidth = 1.3; c.beginPath(); for (const x of [-5, -1.2, 3]) { c.moveTo(x, -12); c.lineTo(x * .8, 1); } c.stroke();
    c.fillStyle = C.bone; c.fillRect(-14, 16, 30, 7); c.fillStyle = C.boneD; c.fillRect(5, 16, 12, 7); c.restore();
    c.strokeStyle = C.navyD; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -15); c.lineTo(-4.6, -5); c.moveTo(1.8, -17); c.lineTo(1.6, -5); c.moveTo(7.8, -13); c.lineTo(7, -4); c.stroke();
    ell(c, 0, 12.6, 1.9, 1.9, C.must);
  },
  s(c) {
    ell(c, 0, 17, 18, 6.6, C.woodD); c.fillStyle = C.wood; c.fillRect(-18, 13, 36, 4); ell(c, 0, 13, 18, 6.4, C.woodL);
    const b = new Path2D('M-13 -12C-15 -4 -15 6 -13 13C-6 17 6 17 13 13C15 6 15 -4 13 -12Z');
    c.fillStyle = C.teal; c.fill(b); c.save(); c.clip(b); c.fillStyle = C.tealD; c.fillRect(5, -14, 14, 32); c.fillStyle = C.tealL; c.fillRect(-12, -14, 4, 32);
    c.strokeStyle = 'rgba(8,50,50,.45)'; c.lineWidth = 1; for (let y = -11; y < 18; y += 3.2) { c.beginPath(); c.ellipse(0, y - 3, 16, 4.6, 0, 0, 3.15); c.stroke(); } c.restore();
    ell(c, 0, -12, 18, 6.6, C.woodD); c.fillStyle = C.wood; c.fillRect(-18, -16, 36, 4); ell(c, 0, -16, 18, 6.6, C.woodL); ell(c, 0, -16, 5, 1.9, C.woodD);
    c.strokeStyle = C.teal; c.lineWidth = 1.6; c.beginPath(); c.moveTo(13, 9); c.quadraticCurveTo(24, 12, 21, 21); c.stroke();
  },
  t(c) {
    const b = new Path2D('M-14 16C-13 4 -12 -4 -10 -10C-8 -18 8 -18 10 -10C12 -4 13 4 14 16C10 21 -10 21 -14 16Z');
    c.lineWidth = 2; c.strokeStyle = '#4a5a66'; c.stroke(b); c.fillStyle = '#a5b8c2'; c.fill(b); c.save(); c.clip(b);
    c.fillStyle = '#6d8290'; c.beginPath(); c.moveTo(4, -20); c.quadraticCurveTo(6, 2, 7, 24); c.lineTo(20, 24); c.lineTo(20, -20); c.fill();
    c.fillStyle = '#d7e4e8'; c.beginPath(); c.moveTo(-8, -14); c.quadraticCurveTo(-11, 2, -11, 12); c.lineTo(-7.6, 13); c.quadraticCurveTo(-7, 0, -5, -14); c.fill(); c.restore();
    c.fillStyle = 'rgba(40,56,70,.6)'; for (let r = 0; r < 5; r++) for (let q = -3; q <= 3; q++) { const x = q * (2.6 + r * .32) + (r % 2 ? 1.4 : 0); if (Math.abs(x) < 9 + r) { c.beginPath(); c.arc(x, -11 + r * 4, .85, 0, TAU); c.fill(); } }
    c.strokeStyle = C.ox; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 12, 13.6, 4.4, 0, .1, 3.04); c.stroke();
  }
};
const TILT = [-4, 5, -8, 2, 7, -6], TOP = {m: [8, -29], c: [0, -14], p: [0, -22], f: [0, -25], k: [0, -4], g: [0, -20], s: [0, -17], t: [0, -15]};

const pad = document.createElement('canvas'), pc = pad.getContext('2d');
function sprite(c, s, i, z, opt = {}) {    // z = real pixels per table unit
  const o = s.o[i], n = Math.max(8, Math.ceil(92 * z));
  if (pad.width !== n) pad.width = pad.height = n;
  pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalCompositeOperation = 'source-over'; pc.clearRect(0, 0, n, n);
  pc.setTransform(n / 92, 0, 0, n / 92, n / 2, n / 2);
  pc.save();
  if (o.k === 'k') pc.rotate(o.dir * Math.PI / 4 + (opt.caught ? .3 : 0));
  else if (o.k !== 'm' && o.k !== 'o') { pc.translate(0, 18); pc.rotate((opt.caught ? 15 : TILT[(o.n + i) % 6]) * Math.PI / 180); pc.translate(0, -18); if ((o.k === 'c' || o.k === 'g') && o.n % 3 === 2) pc.scale(-1, 1); }
  paint[o.k](pc, o, i); pc.restore();
  if (opt.dark && !o.lit) {
    const by = s.o.findIndex((f, j) => j !== i && f.lit && S.litBy(s, j, i));
    pc.globalCompositeOperation = 'source-atop';
    if (by < 0) pc.fillStyle = 'rgba(18,17,28,.72)';
    else {
      const f = s.o[by], d = S.dist(o, f) || 1, x = (f.x - o.x) / d * 24, y = (f.y - o.y) / d * 24, l = pc.createLinearGradient(x, y, -x, -y);
      l.addColorStop(0, 'rgba(255,190,96,.35)'); l.addColorStop(.45, 'rgba(60,30,20,.2)'); l.addColorStop(1, 'rgba(18,17,28,.76)'); pc.fillStyle = l;
    }
    pc.fillRect(-46, -46, 92, 92); pc.globalCompositeOperation = 'source-over';
  }
  c.drawImage(pad, o.x - 46, o.y - 46, 92, 92);
  if (o.h !== o.k) {                       // wears a tag showing whose habit it has
    c.strokeStyle = C.bone; c.lineWidth = 1.4; c.beginPath(); c.moveTo(o.x + 12, o.y + 4); c.lineTo(o.x + 22, o.y + 13); c.stroke();
    ell(c, o.x + 25, o.y + 19, 10.5, 10.5, C.soot); ell(c, o.x + 25, o.y + 19, 9.2, 9.2, C.bone);
    c.save(); c.translate(o.x + 25, o.y + 19); c.scale(.3, .3); paint[o.h](c, {lit: false, dir: 2}, 0); c.restore();
  }
}
function icon(cv, k, i = 0) {              // a single object on its own small canvas
  const d = Math.min(3, devicePixelRatio || 1), b = cv.clientWidth || 64; cv.width = cv.height = b * d;
  const c = cv.getContext('2d'); c.setTransform(b * d / 60, 0, 0, b * d / 60, b * d / 2, b * d / 2); paint[k](c, {dir: k === 'k' ? 0 : 1, lit: false}, i);
}
function flame(c, o, now) {
  const [tx, ty] = TOP[o.k] || [0, -20], x = o.x + tx, y = o.y + ty, sw = Math.sin(now / 130 + o.x) * 1.6, t = 19 + Math.sin(now / 61 + o.y) * 1.8;
  for (const [q, f] of [[1, '#f0952f'], [.66, '#ffd257'], [.34, '#fff6d8']]) { c.fillStyle = f; c.beginPath(); c.moveTo(x + sw * q, y - t * q); c.bezierCurveTo(x + 9 * q, y - 6 * q, x + 7 * q, y + 4, x, y + 3); c.bezierCurveTo(x - 7 * q, y + 4, x - 8 * q, y - 6 * q, x + sw * q, y - t * q); c.fill(); }
}

/* ---------- Tabletops ---------- */
function cloth(c, w, h, z, ox, oy, room) { // w,h in real pixels; z = real pixels per table unit
  const r = ROOMS[room], L = a => `rgba(${r.line},${a})`;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = r.cloth; c.fillRect(0, 0, w, h);
  const each = (step, f) => { for (let i = Math.floor(-ox / (step * z)) - 1; i * step * z + ox < w; i++) f(i * step * z + ox, i); };
  const down = (step, f) => { for (let i = Math.floor(-oy / (step * z)) - 1; i * step * z + oy < h; i++) f(i * step * z + oy, i); };
  if (r.pat === 'gingham') { c.fillStyle = L(.16); each(60, x => c.fillRect(x, 0, 22 * z, h)); c.fillStyle = L(.13); down(60, y => c.fillRect(0, y, w, 22 * z)); }
  if (r.pat === 'damask') { down(48, (y, j) => each(60, (x, i) => { const X = x + (j & 1 ? 30 * z : 0); c.fillStyle = L(.13); c.beginPath(); c.moveTo(X, y - 22 * z); c.quadraticCurveTo(X + 7 * z, y - 6 * z, X + 17 * z, y); c.quadraticCurveTo(X + 7 * z, y + 6 * z, X, y + 22 * z); c.quadraticCurveTo(X - 7 * z, y + 6 * z, X - 17 * z, y); c.quadraticCurveTo(X - 7 * z, y - 6 * z, X, y - 22 * z); c.fill(); })); }
  if (r.pat === 'planks') { each(72, (x, i) => { c.fillStyle = L(i & 1 ? .1 : .02); c.fillRect(x, 0, 72 * z, h); c.fillStyle = L(.42); c.fillRect(x, 0, 1.6 * z, h); c.strokeStyle = L(.16); c.lineWidth = z; for (let q = 1; q < 5; q++) { c.beginPath(); for (let y = 0; y <= h; y += 24 * z) c[y ? 'lineTo' : 'moveTo'](x + (q * 14 + Math.sin(y / (70 * z) + i * 2 + q) * 4) * z, y); c.stroke(); } }); }
  if (r.pat === 'herring') { c.strokeStyle = L(.17); c.lineWidth = 3 * z; each(36, (x, i) => { c.beginPath(); for (let y = -36 * z; y < h + 36 * z; y += 9 * z) { c.moveTo(x, y + (i & 1 ? 22 * z : 0)); c.lineTo(x + 36 * z, y + (i & 1 ? 0 : 22 * z)); } c.stroke(); }); }
  if (r.pat === 'stripe') { each(48, (x, i) => { c.fillStyle = L(.15); c.fillRect(x, 0, 18 * z, h); c.fillStyle = 'rgba(255,240,244,.3)'; c.fillRect(x + 31 * z, 0, 3 * z, h); }); }
  if (r.pat === 'stitch') { c.strokeStyle = L(.22); c.lineWidth = 1.6 * z; down(30, (y, j) => each(30, (x, i) => { if ((i + j) % 2) return; c.beginPath(); c.moveTo(x - 4 * z, y - 4 * z); c.lineTo(x + 4 * z, y + 4 * z); c.moveTo(x + 4 * z, y - 4 * z); c.lineTo(x - 4 * z, y + 4 * z); c.stroke(); })); }
  if (r.pat === 'tiles') { down(60, (y, j) => each(60, (x, i) => { c.fillStyle = (i + j) % 2 ? L(.17) : 'rgba(255,250,230,.12)'; c.fillRect(x + z, y + z, 58 * z, 58 * z); })); }
  if (r.pat === 'boards') { down(84, (y, j) => { c.fillStyle = L(j & 1 ? .14 : .03); c.fillRect(0, y, w, 84 * z); c.fillStyle = L(.45); c.fillRect(0, y, w, 1.8 * z); each(150, (x, i) => { const X = x + (j & 1 ? 75 * z : 0); c.fillStyle = L(.4); c.beginPath(); c.arc(X, y + 12 * z, 1.8 * z, 0, TAU); c.arc(X, y + 72 * z, 1.8 * z, 0, TAU); c.fill(); }); }); }
  c.fillStyle = 'rgba(240,238,222,.17)'; for (const o of [-.1, .42]) { c.beginPath(); c.moveTo(w * o, 0); c.lineTo(w * (o + .4), 0); c.lineTo(w * (o + .85), h); c.lineTo(w * (o + .45), h); c.fill(); }
  c.fillStyle = 'rgba(25,25,32,.34)'; c.fillRect(0, 0, w, 6 * z);
  let q = 7 + room; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, n = Math.min(2600, w * h / 700);
  for (let i = 0; i < n; i++) { c.fillStyle = rnd() > .5 ? 'rgba(255,255,245,.07)' : 'rgba(30,35,45,.08)'; c.fillRect(rnd() * w, rnd() * h, (1 + rnd() * 9) * z, (.6 + rnd()) * z); }
}
function spot(c, t, kind) {
  if (!t.spot) return; const [x, y] = t.spot;
  ell(c, x + 3, y + 5, 27, 25, 'rgba(20,20,30,.25)');
  if (kind === 'k') { ell(c, x, y, 26, 26, C.mustD); ell(c, x - 1, y - 1, 24, 24, C.must); ell(c, x, y, 18, 18, C.mustL); ell(c, x, y - 4, 6, 6, C.soot); poly(c, [[x - 3, y - 2], [x + 3, y - 2], [x + 6, y + 12], [x - 6, y + 12]], C.soot); }
  else if (kind === 'g') { c.fillStyle = C.oxD; c.fillRect(x - 27, y - 24, 54, 50); c.fillStyle = C.ox; c.fillRect(x - 24, y - 21, 48, 44); c.fillStyle = C.bone; c.fillRect(x - 20, y - 17, 40, 36); c.strokeStyle = C.boneD; c.lineWidth = 1.6; c.strokeRect(x - 16, y - 13, 32, 28); }
  else { ell(c, x, y, 27, 25, C.bone); c.strokeStyle = C.ox; c.lineWidth = 2.4; c.setLineDash([5, 4]); c.beginPath(); c.ellipse(x, y, 22, 20, 0, 0, TAU); c.stroke(); c.setLineDash([]); ell(c, x, y, 5, 4.6, C.ox); }
}
const MARK = {
  p(c, m) { c.fillStyle = 'rgba(28,28,34,.8)'; for (let i = 0; i < 7; i++) { const a = i * 2.4 + m.n, q = 3 + (i * 37 + m.n * 13) % 11; c.fillRect(m.x + Math.cos(a) * q, m.y + 14 + Math.sin(a) * q * .6, 1.8, 1.5); } },
  c(c, m) { c.strokeStyle = 'rgba(92,48,28,.6)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(m.x, m.y + 17, 9, 4, 0, .4 + m.n, 5.4 + m.n); c.stroke(); },
  f(c, m) { c.fillStyle = 'rgba(30,30,40,.6)'; for (let i = -1.5; i < 2; i++) { c.beginPath(); c.arc(m.x + i * 4, m.y + 18 + (m.n % 2) * 3, 1.2, 0, TAU); c.fill(); } },
  k(c, m) { c.strokeStyle = 'rgba(30,30,40,.4)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + (m.x2 - m.x) * .7, m.y + (m.y2 - m.y) * .7); c.stroke(); },
  s(c, m) { c.strokeStyle = 'rgba(18,110,106,.85)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(m.x, m.y + 14); c.lineTo(m.x2, m.y2 + 14); c.stroke(); },
  t(c, m) { c.strokeStyle = 'rgba(40,50,64,.5)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(m.x, m.y + 15, 5, 2.6, 0, 0, TAU); c.stroke(); },
  g(c, m) { c.fillStyle = 'rgba(26,45,77,.5)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(m.x - 6 + i * 4, m.y + 15 - (i === 1 || i === 2 ? 3 : 0), 1.5, 2.1, 0, 0, TAU); c.fill(); } }
};

/* ---------- Light and stares ---------- */
function wedge(f, o) {                     // the shadow o throws away from flame f
  const d = Math.max(21, S.dist(o, f)), a = Math.atan2(o.y - f.y, o.x - f.x), h = Math.asin(Math.min(1, 20 / d)), n = Math.sqrt(d * d - 400), far = 1600, p = new Path2D(), P = (r, b) => [f.x + Math.cos(b) * r, f.y + Math.sin(b) * r];
  p.moveTo(...P(n, a - h)); p.lineTo(...P(far, a - h)); p.lineTo(...P(far, a + h)); p.lineTo(...P(n, a + h)); p.closePath(); return p;
}
function beam(s, i) {
  const p = s.o[i], a = p.dir * Math.PI / 4, cx = Math.cos(a), cy = Math.sin(a); let far = 700;
  s.o.forEach((b, j) => { if (j === i) return; const g = (b.x - p.x) * cx + (b.y - p.y) * cy, m = (b.y - p.y) * cx - (b.x - p.x) * cy; if (g > 0 && Math.abs(m) < 24) far = Math.min(far, g); });
  const q = new Path2D(), P = (f, l) => [p.x + cx * f - cy * l, p.y + cy * f + cx * l];
  far = Math.max(24, far); const k = Math.min(60, far), e = 8 + (k - 20) / 40 * 15;
  q.moveTo(...P(20, -8)); q.lineTo(...P(k, -e)); q.lineTo(...P(far, -e)); q.lineTo(...P(far, e)); q.lineTo(...P(k, e)); q.lineTo(...P(20, 8)); q.closePath(); return q;
}
const mk = () => { const v = document.createElement('canvas'); return [v, v.getContext('2d')]; };
const [D, dc] = mk(), [F, fc] = mk(), [M, mc] = mk(), [N, nc] = mk();
function night(c, s, t, w, h, z, ox, oy) { // darkness with a hole cut by each flame
  const q = Math.min(1, 420 / w), W2 = Math.ceil(w * q), H2 = Math.ceil(h * q), warm = t.warm || 150;
  for (const v of [D, F]) if (v.width !== W2 || v.height !== H2) { v.width = W2; v.height = H2; }
  const T = x => x.setTransform(z * q, 0, 0, z * q, ox * q, oy * q), all = x => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillRect(0, 0, W2, H2); x.restore(); };
  dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, W2, H2); dc.fillStyle = 'rgba(18,17,28,.84)'; dc.fillRect(0, 0, W2, H2);
  const tints = [];
  s.o.forEach((f, i) => {
    if (!f.lit) return;
    fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, W2, H2); T(fc);
    const g = fc.createRadialGradient(f.x, f.y, 0, f.x, f.y, 560), e = warm / 560;
    g.addColorStop(0, 'rgba(255,214,130,1)'); g.addColorStop(e * .55, 'rgba(244,160,72,.9)'); g.addColorStop(e - .015, 'rgba(210,120,60,.66)'); g.addColorStop(e + .025, 'rgba(150,90,60,.32)'); g.addColorStop(1, 'rgba(120,80,60,.1)');
    fc.fillStyle = g; all(fc); fc.globalCompositeOperation = 'destination-out'; fc.fillStyle = 'rgba(0,0,0,.94)';
    s.o.forEach((o, j) => { if (j !== i) fc.fill(wedge(f, o)); });
    dc.save(); dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'destination-out'; dc.drawImage(F, 0, 0); dc.restore();
    const [k, kc] = mk(); k.width = W2; k.height = H2; kc.drawImage(F, 0, 0); tints.push(k);
  });
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(D, 0, 0, w, h); c.globalAlpha = .4; for (const k of tints) c.drawImage(k, 0, 0, w, h); c.restore();
}

/* ---------- The whole still picture ---------- */
const back = new Map();
function backdrop(w, h, z, ox, oy, room) {
  const id = [w, h, z.toFixed(3), ox | 0, oy | 0, room].join(); if (back.has(id)) return back.get(id);
  if (back.size > 9) back.delete(back.keys().next().value);
  const [v, c] = mk(); v.width = w; v.height = h; cloth(c, w, h, z, ox, oy, room); back.set(id, v); return v;
}
function scene(c, v) {                     // v: {w,h,z,ox,oy,room,s,t,marks,caught,trails,pins}
  const {w, h, z, ox, oy, s, t} = v, dark = s.o.some(o => o.lit);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(backdrop(w, h, z, ox, oy, v.room), 0, 0);
  c.setTransform(z, 0, 0, z, ox, oy);
  if (t.spot) { const q = t.wish.find(a => a[0] === 'spot'); spot(c, t, t.o[q ? q[1] : 0][0]); }
  for (const m of v.marks || []) (MARK[m.k] || MARK.t)(c, m);
  s.o.forEach((o, i) => { if (o.k !== 'o') return; const b = beam(s, i); c.fillStyle = 'rgba(255,252,232,.3)'; c.fill(b); c.strokeStyle = 'rgba(255,252,232,.55)'; c.lineWidth = 1.4; c.stroke(b); });
  if (dark) night(c, s, t, w, h, z, ox, oy);
  else for (const o of s.o) { c.save(); c.translate(o.x + (o.k === 'k' ? 3 : 9), o.y + (o.k === 'k' ? 5 : 19)); c.rotate(o.k === 'k' ? o.dir * Math.PI / 4 : .32); ell(c, 3, 0, o.k === 'm' ? 27 : o.k === 'k' ? 25 : o.k === 'f' ? 15 : 21, 7, 'rgba(24,28,38,.36)'); c.restore(); }
  c.setTransform(z, 0, 0, z, ox, oy);
  if (t.cat) cat(c, s, dark);
  s.o.map((_, i) => i).sort((a, b) => s.o[a].y - s.o[b].y).forEach(i => sprite(c, s, i, z, {dark, caught: v.caught === i}));
  if (v.pins) v.pins.forEach((p, i) => { if (p) { const o = s.o[i]; ell(c, o.x + 1, o.y + 27, 5, 5, 'rgba(20,20,30,.4)'); ell(c, o.x, o.y + 25, 5, 5, C.mustD); ell(c, o.x - 1, o.y + 24, 3, 3, C.mustL); } });
  if (t.mirror) glass(c, v);
}
function glass(c, v) {                     // the left of the table is a mirror of the right
  const {w, h, z, ox} = v, m = Math.round(v.t.mirror * z + ox), a = document.createElement('canvas'); a.width = m; a.height = h; const x = a.getContext('2d');
  x.translate(m, 0); x.scale(-1, 1); x.drawImage(c.canvas, m, 0, Math.min(m, w - m), h, 0, 0, Math.min(m, w - m), h);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(a, 0, 0); c.fillStyle = 'rgba(214,232,240,.2)'; c.fillRect(0, 0, m, h);
  c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(m * .2, 0); c.lineTo(m * .5, 0); c.lineTo(m * .16, h); c.lineTo(-m * .14, h); c.fill();
  const f = 8 * z; c.fillStyle = 'rgba(20,20,30,.3)'; c.fillRect(m, 0, f * 1.1, h); c.fillStyle = C.mustD; c.fillRect(m - f, 0, f, h); c.fillStyle = C.must; c.fillRect(m - f, 0, f * .7, h); c.fillStyle = C.mustL; c.fillRect(m - f, 0, f * .22, h); c.restore();
}
function cat(c, s, dark) {
  const x = 180, y = 32, q = s.o[s.cat], a = q ? Math.atan2(q.y - y, q.x - x) : Math.PI / 2, g = dark ? '#3b3a48' : '#5d6068', g2 = dark ? '#2a2936' : '#474a52';
  if (q) { c.strokeStyle = 'rgba(214,230,120,.75)'; c.lineWidth = 1.8; c.setLineDash([2, 7]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 26); c.lineTo(q.x - Math.cos(a) * 32, q.y - Math.sin(a) * 32); c.stroke(); c.setLineDash([]); c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 30, a + Math.PI - .7, a + Math.PI + .7); c.stroke(); c.lineCap = 'butt'; }
  ell(c, x, y - 2, 30, 24, g); poly(c, [[x - 28, y - 6], [x - 27, y - 32], [x - 8, y - 20]], g); poly(c, [[x + 28, y - 6], [x + 27, y - 32], [x + 8, y - 20]], g);
  for (const e of [-1, 1]) { ell(c, x + e * 25, y + 18, 11, 7, g2); ell(c, x + e * 25, y + 16.5, 10, 6, g); ell(c, x + e * 11, y - 3, 7, 5.6, '#d6e27a'); ell(c, x + e * 11 + Math.cos(a) * 3, y - 3 + Math.sin(a) * 1.8, 2, 4.2, C.soot); c.strokeStyle = 'rgba(240,240,240,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + e * 8, y + 9); c.lineTo(x + e * 27, y + 6); c.moveTo(x + e * 8, y + 11); c.lineTo(x + e * 26, y + 12); c.stroke(); }
  poly(c, [[x - 3.4, y + 5], [x + 3.4, y + 5], [x, y + 9]], '#c4606c');
}

/* ---------- The dark under your thumb ---------- */
const EDGE = [
  {name: 'Plain thumb', at: 0, f: () => 0},
  {name: 'Doily', at: 6, f: a => Math.abs(Math.sin(a * 7)) * 6 - 2},
  {name: 'Ink blot', at: 16, f: a => Math.sin(a * 3 + 1) * 4 + Math.sin(a * 5) * 3 + Math.sin(a * 11 + 2) * 1.6},
  {name: 'Leaf', at: 30, f: a => { const u = Math.abs(Math.atan2(Math.sin(a + 1.57), Math.cos(a + 1.57))); return Math.max(0, 14 - u * 22) + Math.abs(Math.sin(a * 9)) * 3 - 2; }},
  {name: 'Star', at: 45, f: a => (Math.abs((a * 8 / Math.PI) % 2 - 1) - .35) * 11}
];
function rim(sh, r, now, edge) {
  const p = new Path2D(), f = EDGE[edge || 0].f;
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * TAU; let q = r + f(a);
    if (sh.rip) { const d = Math.atan2(Math.sin(a - sh.rip.a), Math.cos(a - sh.rip.a)), e = Math.max(0, 1 - sh.rip.t / .55); q += Math.exp(-((d / .42) ** 2)) * (13 + 3 * Math.sin(now / 28 + i)) * sh.rip.s * e; }
    p[i ? 'lineTo' : 'moveTo'](sh.x + Math.cos(a) * q, sh.y + Math.sin(a) * q);
  }
  p.closePath(); return p;
}
function shade(c, sh, alpha, now, v, edge) {
  const {s, t, z} = v, r = 62 * (.7 + .3 * Math.min(1, sh.age / .1)), peek = !sh.glass && v.peek && v.peek.length, any = !sh.glass && (peek || s.o.some(o => o.lit || o.k === 'o') || t.cat && s.cat >= 0);
  c.globalAlpha = alpha * .22; c.fillStyle = C.dark; c.fill(rim(sh, r + 7, now, edge)); c.fill(rim(sh, r + 3, now, edge)); c.globalAlpha = alpha;
  const p = rim(sh, r, now, edge);
  if (!any) c.fill(p);
  else {                                   // what a flame, a portrait or the cat can see shows through
    const B = 96, n = Math.ceil(B * 2 * z), T = x => x.setTransform(z, 0, 0, z, (B - sh.x) * z, (B - sh.y) * z);
    for (const q of [M, N]) if (q.width !== n) q.width = q.height = n;
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.globalCompositeOperation = 'source-over'; mc.globalAlpha = 1; mc.fillStyle = C.dark; mc.fillRect(0, 0, n, n); mc.globalCompositeOperation = 'destination-out';
    s.o.forEach((o, i) => {
      if (o.lit) { nc.setTransform(1, 0, 0, 1, 0, 0); nc.globalCompositeOperation = 'source-over'; nc.fillStyle = '#000'; nc.fillRect(0, 0, n, n); nc.globalCompositeOperation = 'destination-out'; T(nc); s.o.forEach((b, j) => { if (j !== i) nc.fill(wedge(o, b)); }); mc.setTransform(1, 0, 0, 1, 0, 0); mc.globalAlpha = .55; mc.drawImage(N, 0, 0); }
      if (o.k === 'o') { T(mc); mc.globalAlpha = .55; mc.fill(beam(s, i)); }
    });
    if (peek) { T(mc); mc.globalAlpha = .55; for (const i of v.peek) { mc.beginPath(); mc.arc(s.o[i].x, s.o[i].y, 25, 0, TAU); mc.fill(); } }
    if (t.cat && s.cat >= 0) { const o = s.o[s.cat]; T(mc); mc.globalAlpha = .6; mc.beginPath(); mc.arc(o.x, o.y, 27, 0, TAU); mc.fill(); }
    mc.globalAlpha = 1; mc.globalCompositeOperation = 'destination-in'; T(mc); mc.fill(p);
    c.drawImage(M, sh.x - B, sh.y - B, B * 2, B * 2);
  }
  c.globalAlpha = 1;
  if (sh.rip) {
    const e = Math.max(0, 1 - sh.rip.t / .55); c.fillStyle = `rgba(236,228,211,${e * sh.rip.s * .9})`;
    for (const [o, m] of [[-.28, 14], [0, 21], [.26, 16], [.1, 28]]) { const q = r + m + (1 - e) * 12; c.beginPath(); c.arc(sh.x + Math.cos(sh.rip.a + o) * q, sh.y + Math.sin(sh.rip.a + o) * q, 2.4 * e + .4, 0, TAU); c.fill(); }
  }
}

/* ---------- The house, as SVG. open/done: per room ---------- */
function house(st) {
  const win = (i, x, y, w, h, shape) => {
    const r = ROOMS[i], o = st[i], f = o.open ? r.wall : '#1d2334', glow = o.open ? `<rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" rx="6" fill="${r.wall}" opacity=".28"/>` : '';
    const pane = shape === 'arch' ? `<path d="M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z" fill="${f}"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
    const light = o.open ? `<path d="M${x} ${y + h}L${x} ${y + h * .55}L${x + w * .7} ${y + (shape ? h * .2 : 0)}L${x + w} ${y + (shape ? h * .3 : 0)}L${x + w} ${y + h * .3}L${x + w * .3} ${y + h}Z" fill="#fff3cf" opacity=".28"/>` : '';
    const sash = shape === 'door' ? `<circle cx="${x + w - 8}" cy="${y + h * .55}" r="2.6" fill="#d9a429"/><rect x="${x + 7}" y="${y + 9}" width="${w - 14}" height="${h * .32}" fill="${o.open ? '#fff3cf' : '#2a3248'}" opacity=".5"/>` : `<path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" stroke="#141826" stroke-width="2.4" opacity=".55"/>`;
    const sill = `<rect x="${x - 5}" y="${y + h}" width="${w + 10}" height="5" fill="#cbb694"/>`;
    return `<g class="win" data-room="${i}" role="button" tabindex="0" aria-label="${r.name}, ${o.open ? o.done + ' of 6 done' : 'locked'}">${glow}${pane}${light}${sash}${sill}<rect x="${x - 12}" y="${y - 10}" width="${w + 24}" height="${h + 34}" fill="transparent"/><text x="${x + w / 2}" y="${y + h + 18}" text-anchor="middle" opacity="${o.open ? 1 : .5}">${r.name.replace(' room', '')}</text>${o.open ? `<g transform="translate(${x + w / 2 - 20} ${y + h + 24})">${[0, 1, 2, 3, 4, 5].map(q => `<rect x="${q * 7}" width="5" height="4" fill="${q < o.done ? '#f3d27a' : '#0f1320'}" opacity="${q < o.done ? 1 : .55}"/>`).join('')}</g>` : ''}</g>`;
  };
  const bricks = []; for (let y = 176; y < 440; y += 13) for (let x = 44 + (y % 26 ? 0 : 9); x < 262; x += 37) if ((x * 7 + y * 3) % 5 < 2) bricks.push(`<rect x="${x}" y="${y}" width="15" height="5"/>`);
  return `<svg viewBox="0 0 360 474" role="group" aria-label="The house at 9 Tallow Street"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27345c"/><stop offset=".6" stop-color="#5d5a83"/><stop offset="1" stop-color="#c98a78"/></linearGradient></defs>
  <rect x="-400" width="1160" height="474" fill="url(#hs)"/><circle cx="312" cy="66" r="21" fill="#f6ecd2"/><circle cx="321" cy="60" r="18" fill="#343f69"/>
  <g fill="#f6ecd2">${[[30, 40], [70, 92], [120, 30], [205, 22], [250, 70], [338, 120], [22, 140], [276, 26]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.1 : 1.7}"/>`).join('')}</g>
  <path d="M-400 474V404Q-200 380 0 400T360 392T760 400V474Z" fill="#4a4668"/><path d="M0 350h20v-30h14v18h12v136H0ZM320 336h16v-22h24v160h-40Z" fill="#454264"/>
  <rect x="206" y="66" width="26" height="60" fill="#5a2a2c"/><rect x="202" y="60" width="34" height="8" fill="#7d4440"/>
  <path d="M26 176L151 62L276 176Z" fill="#33303f"/><path d="M151 62L276 176H224L139 73Z" fill="#26232f"/>
  <rect x="40" y="172" width="222" height="272" fill="#8c4b42"/><rect x="206" y="172" width="56" height="272" fill="#743a35"/><g fill="#a86558" opacity=".6">${bricks.join('')}</g>
  <rect x="34" y="168" width="234" height="8" fill="#cbb694"/><rect x="36" y="262" width="230" height="6" fill="#cbb694"/><rect x="36" y="354" width="230" height="6" fill="#cbb694"/>
  <path d="M264 444V352Q300 330 344 356V444Z" fill="${st[6].open ? '#6f9a63' : '#2a3a40'}" opacity=".9"/><path d="M264 352Q300 330 344 356M280 444V345M300 444V341M322 444V346M264 398H344" fill="none" stroke="#dfe6d4" stroke-width="2.4"/>
  ${win(0, 60, 372, 44, 40)}${win(2, 133, 370, 36, 58, 'door')}${win(1, 198, 372, 44, 40)}
  ${win(3, 66, 280, 56, 44)}${win(4, 180, 280, 56, 44)}${win(5, 120, 190, 62, 42)}${win(7, 134, 108, 34, 34, 'arch')}
  <g class="win" data-room="6" role="button" tabindex="0" aria-label="Conservatory, ${st[6].open ? st[6].done + ' of 6 done' : 'locked'}"><path d="M286 440q-12 -34 2 -52q12 20 4 52M308 442q-2 -44 14 -58q8 30 -6 58" fill="${st[6].open ? '#2f5a30' : '#1f2f33'}"/><rect x="262" y="336" width="86" height="126" fill="transparent"/><text x="305" y="459" text-anchor="middle" opacity="${st[6].open ? 1 : .5}">Conservatory</text>${st[6].open ? `<g transform="translate(285 464)">${[0, 1, 2, 3, 4, 5].map(q => `<rect x="${q * 7}" width="5" height="4" fill="${q < st[6].done ? '#f3d27a' : '#0f1320'}"/>`).join('')}</g>` : ''}</g>
  <rect x="-400" y="444" width="1160" height="30" fill="#2b2a3c" style="mix-blend-mode:normal" opacity="0"/></svg>`;
}

root.Art = {C, ROOMS, EDGE, paint, icon, scene, sprite, flame, shade, beam, wedge, ell, TOP};
root.Art.house = house;
})(self);
