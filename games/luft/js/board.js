// The board. Pieces are absolutely placed and moved with transforms only, so
// animation stays on the compositor and a full position change touches just what moved.
import { Chess } from './chess.js';
import { icon, announce } from './ui.js';
import { animMs } from './look.js';
import { S } from './store.js';
import { moveSound } from './sound.js';
import { NAME } from './core/evalmath.js';
import { uciToMove } from './core/tactics.js';
const F = 'abcdefgh', AR = { good: '#17a266', bad: '#e0383f', hit: '#ff7a33', warn: '#d99412', user: '#1f8bff' };
export class Board {
  constructor(el, o = {}) {
    this.el = el; this.o = { side: 'w', move: null, ...o }; this.pcs = new Map(); this.sel = null; this.run = 0;
    el.className = 'bd'; el.tabIndex = 0; el.setAttribute('role', 'application'); el.innerHTML = '<div class="bg"></div><div class="hl" style="inset:0"></div><div class="hov" hidden></div><div class="ps" style="inset:0"></div><svg class="ar" viewBox="0 0 8 8" aria-hidden="true"></svg>';
    [this.bg, this.hl, this.hov, this.ps, this.svg] = el.children; this.lay = {}; this.coords();
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.drag(e)); el.addEventListener('pointerup', e => this.up(e)); el.addEventListener('pointercancel', () => this.cancel()); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('keydown', e => { el.classList.remove('ptr'); this.key(e); });
    if (o.fen) this.set(o.fen, { anim: false });
  }
  get side() { return this.o.side; }
  flip(side) { this.o.side = side || (this.o.side === 'w' ? 'b' : 'w'); this.coords(); for (const p of this.pcs.values()) this.at(p.el, p.sq); this.redraw(); }
  coords() {
    this.el.querySelectorAll('.co').forEach(x => x.remove()); if (!S.look.coords) return; const w = this.o.side === 'w'; let h = '';
    for (let i = 0; i < 8; i++) { const r = w ? 8 - i : i + 1, f = w ? F[i] : F[7 - i]; h += `<span class="co ${i % 2 ? 'cl' : 'cd'}" style="top:${i * 12.5 + .8}%;right:.7%" aria-hidden="true">${r}</span><span class="co ${i % 2 ? 'cl' : 'cd'}" style="left:${i * 12.5 + .8}%;bottom:.8%" aria-hidden="true">${f}</span>`; }
    this.bg.insertAdjacentHTML('afterend', h);
  }
  xy(sq) { const f = F.indexOf(sq[0]), r = +sq[1] - 1; return this.o.side === 'w' ? [f, 7 - r] : [7 - f, r]; }
  sqAt(e) { const b = this.box || this.el.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8); if (x < 0 || y < 0 || x > 7 || y > 7) return null; return this.o.side === 'w' ? F[x] + (8 - y) : F[7 - x] + (y + 1); }
  at(el, sq) { const [x, y] = this.xy(sq); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; el.style.setProperty('--at', `translate(${x * 100}%,${y * 100}%)`); }
  /** Show a position. Matches old pieces to new squares so that only real changes move. */
  set(fen, { anim = true, last, sound } = {}) {
    this.closePromo(); const c = new Chess(fen); this.c = c; this.fen = fen; const ms = anim ? animMs() : 0, want = new Map();
    for (const p of c.board().flat()) if (p) want.set(p.square, p.color + p.type.toUpperCase());
    const free = [], need = [];
    for (const [sq, k] of want) if (this.pcs.get(sq)?.k !== k) need.push([sq, k]);
    for (const [sq, p] of this.pcs) if (want.get(sq) !== p.k) { free.push(p); this.pcs.delete(sq); }
    const dist = (a, b) => Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), a[1] - b[1]);
    for (const [sq, k] of need) {
      let bi = -1, bd = 99; free.forEach((p, i) => { if (p.k === k) { const d = last && p.sq === last[0] && sq === last[1] ? -1 : dist(p.sq, sq); if (d < bd) { bd = d; bi = i; } } });
      let p; if (bi >= 0) { p = free.splice(bi, 1)[0]; p.el.style.transition = ms && !p.held ? `transform ${ms}ms cubic-bezier(.25,.8,.3,1)` : 'none'; if (ms) { p.el.classList.add('go'); setTimeout(() => p.el.classList.remove('go'), ms); } }
      else { p = { k, el: document.createElement('div') }; p.el.className = 'p ' + k; this.ps.append(p.el); }
      p.held = false; p.sq = sq; this.at(p.el, sq); this.pcs.set(sq, p);
    }
    for (const p of free) { if (ms) setTimeout(() => p.el.remove(), ms * .6); else p.el.remove(); }
    this.last = last || null; this.sel = null; this.lay = { ...(this.keep ? { mk: this.lay.mk } : {}) }; if (c.inCheck()) this.lay.chk = [c.findPiece({ type: 'k', color: c.turn() })[0]];
    this.redraw(); this.arrows([]); this.badge(); if (sound) moveSound(sound); this.label();
  }
  label() { const c = this.c, L = x => c.board().flat().filter(p => p && p.color === x).map(p => `${NAME[p.type]} ${p.square}`).join(', '); this.el.setAttribute('aria-label', `Chess board. ${c.turn() === 'w' ? 'White' : 'Black'} to move${c.inCheck() ? ', in check' : ''}. White: ${L('w')}. Black: ${L('b')}. Use the arrow keys and Enter to move.`); }
  redraw() {
    let h = ''; const add = (sq, cls) => { if (!sq) return; const [x, y] = this.xy(sq); h += `<div class="sq ${cls}" style="transform:translate(${x * 100}%,${y * 100}%)">${cls === 'star' ? '<svg viewBox="0 0 24 24"><path fill="#ffc233" stroke="#a36100" stroke-width="1.4" stroke-linejoin="round" d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z"/></svg>' : ''}</div>`; };
    this.last?.forEach((s, i) => add(s, i ? 'last' : 'last from')); this.lay.chk?.forEach(s => add(s, 'chk')); if (this.sel) add(this.sel, 'sel');
    (this.lay.dt || []).forEach(m => add(m.to, 'dt' + (m.captured ? ' cap' : ''))); (this.lay.mk || []).forEach(m => Array.isArray(m) ? add(m[0], 'mk ' + m[1]) : add(m, 'mk')); (this.lay.star || []).forEach(s => add(s, 'star')); if (this.cur) add(this.cur, 'cur');
    this.hl.innerHTML = h;
  }
  marks(list) { this.lay.mk = list; this.redraw(); }
  stars(list) { this.lay.star = list; this.redraw(); }
  arrows(list) {
    this.ar = list || []; this.svg.innerHTML = this.ar.filter(a => a.from !== a.to).map(a => { const [x1, y1] = this.xy(a.from).map(v => v + .5), [x2, y2] = this.xy(a.to).map(v => v + .5), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, ex = x2 - ux * .12, ey = y2 - uy * .12, bx = ex - ux * .36, by = ey - uy * .36, c = AR[a.c] || AR.good; return `<g opacity=".86"><path d="M${x1 + ux * .3} ${y1 + uy * .3}L${bx} ${by}" stroke="${c}" stroke-width=".15" stroke-linecap="round"/><path fill="${c}" d="M${ex} ${ey}L${bx - uy * .21} ${by + ux * .21}L${bx + uy * .21} ${by - ux * .21}z"/></g>`; }).join('');
  }
  badge(sq, tone) { this.el.querySelector('.badge')?.remove(); if (!sq) return; const [x, y] = this.xy(sq), d = document.createElement('div'); d.className = 'badge ' + tone; d.innerHTML = icon(tone === 'good' ? 'check' : tone === 'bad' ? 'x' : 'info', 16); d.style.cssText = `left:${Math.min(93.5, x * 12.5 + 8.6)}%;top:${Math.max(-1, y * 12.5 - 2.6)}%`; this.el.append(d); }
  shake() { this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); }
  /** Let a colour move. fn(move) is called with a legal chess.js move; the board already shows it. */
  allow(side, fn) { this.o.move = side; this.o.fn = fn; this.o.tap = null; this.el.classList.toggle('can', !!side); }
  tapMode(fn) { this.o.tap = fn; this.o.move = null; this.el.classList.toggle('can', !!fn); }
  mine(sq) { const p = this.c?.get(sq); return p && this.o.move && (this.o.move === 'both' ? p.color === this.c.turn() : p.color === this.o.move && this.c.turn() === this.o.move); }
  pick(sq) { this.sel = sq; this.lay.dt = sq ? this.dests(sq) : []; if (!S.look.dots) this.lay.dt = []; this.redraw(); }
  dests(sq) { return this.c.moves({ verbose: true, square: sq }).filter((m, i, a) => a.findIndex(x => x.to === m.to) === i); }
  down(e) {
    if (e.button === 2) { this.rs = this.sqAt(e); this.el.setPointerCapture(e.pointerId); return; } if (this.pro) return;
    this.box = this.el.getBoundingClientRect(); const sq = this.sqAt(e); if (!sq) return; if (this.cur) { this.cur = null; }
    if (this.uar) { this.uar = null; this.arrows([]); }
    if (this.o.tap) { this.o.tap(sq); return; }
    if (this.sel && this.sel !== sq && !this.mine(sq)) { this.tryMove(this.sel, sq); return; }
    if (!this.mine(sq)) { if (this.sel) this.pick(null); return; }
    const was = this.sel === sq; this.pick(sq); const p = this.pcs.get(sq); if (!p) return; this.d = { p, sq, was, x: e.clientX, y: e.clientY, on: false, id: e.pointerId }; this.el.setPointerCapture(e.pointerId); e.preventDefault(); if (e.pointerType === 'mouse') { this.el.classList.add('ptr'); this.el.focus({ preventScroll: true }); };
  }
  drag(e) {
    const d = this.d; if (!d || e.pointerId !== d.id) return; if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; d.on = true; d.touch = e.pointerType !== 'mouse'; d.p.el.classList.add('drag'); d.p.el.classList.toggle('big', d.touch); this.hov.className = 'hov' + (d.touch ? ' wide' : ''); }
    d.cx = e.clientX; d.cy = e.clientY; if (d.raf) return; d.raf = requestAnimationFrame(() => { d.raf = 0; if (this.d !== d) return; const b = this.box, z = b.width / 8, t = this.sqAt({ clientX: d.cx, clientY: d.cy }); d.p.el.style.transform = `translate(${d.cx - b.left - z * (d.touch ? .75 : .5)}px,${d.cy - b.top - z * (d.touch ? 1.35 : .5)}px)`; if (t !== d.over) { d.over = t; this.hov.hidden = !t || t === d.sq; if (t) this.at(this.hov, t); } });
  }
  up(e) {
    if (e.button === 2) { const t = this.sqAt(e); if (this.rs && t && t !== this.rs) { this.uar = [...(this.uar || []), { from: this.rs, to: t, c: 'user' }]; this.arrows([...this.uar]); } this.rs = null; return; }
    const d = this.d; this.d = null; if (!d) return; d.p.el.classList.remove('drag', 'big'); this.hov.hidden = true;
    if (d.on) { const t = this.sqAt(e); d.p.held = true; if (!t || t === d.sq || !this.tryMove(d.sq, t)) { d.p.held = false; d.p.el.style.transition = 'transform 120ms'; this.at(d.p.el, d.sq); } } else if (d.was) this.pick(null);
  }
  cancel() { const d = this.d; this.d = null; this.hov.hidden = true; if (d) { d.p.el.classList.remove('drag', 'big'); this.at(d.p.el, d.sq); } }
  tryMove(from, to) {
    const ms = this.c.moves({ verbose: true, square: from }).filter(m => m.to === to || (m.san.startsWith('O-O') && this.c.get(to)?.type === 'r' && this.c.get(to).color === m.color && (to[0] === 'h') === (m.to[0] === 'g')));
    if (!ms.length) { this.pick(null); return false; }
    if (ms[0].promotion) { this.promo(from, to, ms); return true; } this.commit(ms[0]); return true;
  }
  commit(m) { const f = new Chess(this.fen); const mv = f.move({ from: m.from, to: m.to, promotion: m.promotion }); this.set(f.fen(), { last: [m.from, m.to], sound: mv }); announce(mv.san); this.o.fn?.(mv); }
  promo(from, to, ms) { const [x] = this.xy(to), top = this.xy(to)[1] === 0, v = document.createElement('div'), d = document.createElement('div'); v.className = 'veil'; d.className = 'promo'; d.style.cssText = `left:${x * 12.5}%;${top ? 'top' : 'bottom'}:0`; const col = ms[0].color; d.innerHTML = 'qrbn'.split('').map(k => `<button class="${col + k.toUpperCase()}" data-k="${k}" aria-label="${NAME[k]}"></button>`).join(''); this.pro = [v, d]; this.el.append(v, d); this.at(this.pcs.get(from).el, to); const done = k => { this.closePromo(); const m = ms.find(q => q.promotion === k); if (m) this.commit(m); else { this.at(this.pcs.get(from).el, from); this.pick(null); } }; v.onpointerdown = e => { e.stopPropagation(); done(null); }; d.onpointerdown = e => e.stopPropagation(); d.onclick = e => { const b = e.target.closest('button'); if (b) done(b.dataset.k); }; d.querySelector('button').focus(); }
  closePromo() { this.pro?.forEach(x => x.remove()); this.pro = null; }
  key(e) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (this.pro) { if (e.key === 'Escape') this.pro[0].onpointerdown(e); return; }
    if (!this.o.move && !this.o.tap) return;
    if (D) { e.preventDefault(); e.stopPropagation(); let [x, y] = this.xy(this.cur || (this.o.side === 'w' ? 'e2' : 'e7')); x = Math.max(0, Math.min(7, x + D[0])); y = Math.max(0, Math.min(7, y + D[1])); this.cur = this.o.side === 'w' ? F[x] + (8 - y) : F[7 - x] + (y + 1); this.redraw(); const p = this.c.get(this.cur); announce(this.cur + (p ? ` ${p.color === 'w' ? 'white' : 'black'} ${NAME[p.type]}` : ' empty')); }
    else if ((e.key === 'Enter' || e.key === ' ') && this.cur) { e.preventDefault(); e.stopPropagation(); const q = this.cur; if (this.o.tap) return this.o.tap(q); if (this.sel && this.sel !== q && !this.mine(q)) this.tryMove(this.sel, q); else if (this.mine(q)) this.pick(this.sel === q ? null : q); } else if (e.key === 'Escape') this.pick(null);
  }
  /** Play moves one after another. Starting anything new stops it. */
  async playLine(fen, ucis, { gap = 620, onMove } = {}) {
    const id = ++this.run; if (this.fen !== fen) { this.set(fen); await new Promise(r => setTimeout(r, animMs() + 260)); } const c = new Chess(fen); let first = true;
    for (const u of ucis) { if (id !== this.run) return false; if (!first) await new Promise(r => setTimeout(r, gap)); first = false; if (id !== this.run || !this.el.isConnected) return false; let m; try { m = c.move(uciToMove(u)); } catch { break; } this.set(c.fen(), { last: [m.from, m.to], sound: m }); onMove?.(m); }
    return id === this.run;
  }
  stop() { this.run++; }
}
