import { icon } from './icons.js';
export { icon };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Delegated events: one listener per type per root. */
export const on = (root, type, sel, fn) => root.addEventListener(type, e => { const t = e.target.closest?.(sel); if (t && root.contains(t)) fn(t, e); });
let tt; export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); }
export const announce = msg => { $('#live').textContent = msg; };
/** Modal sheet. Resolves with the data-v of the button pressed, or null. */
export function sheet(html) {
  return new Promise(res => {
    const d = document.createElement('dialog'); d.innerHTML = html; document.body.append(d); let v = null;
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { v = b.dataset.v; d.close(); } else if (e.target === d) d.close(); });
    d.addEventListener('close', () => { d.remove(); res(v); }); d.showModal();
  });
}
export const seg = (name, opts, val, label) => `<div class="seg" role="group" aria-label="${esc(label || name)}" data-seg="${name}">${opts.map(([v, t]) => `<button data-val="${v}" aria-pressed="${v == val}">${t}</button>`).join('')}</div>`;
export function segs(root, fn) { on(root, 'click', '[data-seg] button', b => { const g = b.parentNode; $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(g.dataset.seg, b.dataset.val); }); }
export const go = h => { location.hash = h; };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const plural = (n, s, p = s + 's') => `${n} ${n === 1 ? s : p}`;
export const signed = n => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
