import { S, load, subscribe, due, isBlocked } from './store.js';
import { $, icon, toast, esc } from './ui.js';
import { applyLook } from './look.js';
import { wren } from './art.js';
load();
const TABS = [['today', 'Today', 'today'], ['learn', 'Learn', 'learn'], ['puzzles', 'Puzzles', 'puzzle'], ['play', 'Play', 'play'], ['progress', 'Progress', 'progress'], ['settings', 'Settings', 'settings']];
const V = { today: 'today', welcome: 'welcome', learn: 'learn', lesson: 'lesson', end: 'lesson', opening: 'opening', puzzles: 'puzzles', solve: 'solve', drill: 'drill', play: 'play', game: 'game', review: 'review', progress: 'progress', settings: 'settings' };
const PARENT = { lesson: 'learn', end: 'learn', opening: 'learn', solve: 'puzzles', drill: 'puzzles', game: 'play', review: 'play', welcome: 'today' };
let cleanup = null, token = 0;
let built = false;
/** Built once. After that only the marker and the count change. */
function tabs(cur) {
  const n = due(['pz', 'mine', 'op']).length, el = $('#tabs');
  if (!built) { built = true; el.innerHTML = `<div class="brand">${wren('info').replace('class="bird"', 'class="bird" width="38"')}Luft</div>` + TABS.map(([id, t, ic]) => `<a href="#/${id}" data-tab="${id}">${icon(ic, 23)}<span>${t}</span>${id === 'puzzles' ? '<b hidden></b>' : ''}</a>`).join(''); }
  for (const a of el.querySelectorAll('[data-tab]')) if (a.dataset.tab === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  const b = $('b', el); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; b.setAttribute('aria-label', `${n} to review`);
}
const calm = matchMedia('(prefers-reduced-motion:reduce)');
async function route() {
  const id = ++token; let [path, qs] = (location.hash.slice(2) || 'today').split('?'); let [name, ...args] = path.split('/').map(decodeURIComponent);
  if (!V[name]) name = 'today'; if (!S.on && name !== 'welcome') { location.replace('#/welcome'); return; }
  const slow = setTimeout(() => { if (id === token) $('#main').innerHTML = '<div class="page stack"><div class="skel" style="height:180px"></div><div class="skel" style="height:60px"></div><div class="skel" style="height:60px"></div></div>'; }, 180);
  let mod; try { mod = await import(`./views/${V[name]}.js`); } catch (e) { clearTimeout(slow); console.error(e); return oops(); } clearTimeout(slow); if (id !== token) return;
  try { cleanup?.(); } catch (e) { console.error(e); } cleanup = null; document.documentElement.classList.remove('focus');
  const root = document.createElement('div'); root.style.minHeight = '100%'; root.dataset.view = name; $('#main').replaceChildren(root); $('#main').scrollTop = 0; tabs(PARENT[name] || name);
  try { const c = await mod.default(root, args, new URLSearchParams(qs || ''), name); if (id === token) cleanup = c; else c?.(); } catch (e) { console.error(e); if (id === token) oops(e); }
  if (id === token) { if (root.querySelector('.stage')) root.style.height = '100%'; const h = root.querySelector('h1'); document.title = (h ? h.textContent + ' · ' : '') + 'Luft'; if (id > 1 && !calm.matches && S.look.anim !== 'off') root.animate([{ opacity: 0, transform: root.querySelector('.stage') ? 'none' : 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.8,.2,1)' }); if (id > 1 && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'; } }
}
function oops() { document.documentElement.classList.remove('focus'); $('#main').innerHTML = `<div class="page stack" style="max-width:520px"><h1>That did not load</h1><p class="soft">${navigator.onLine ? 'Something went wrong opening this screen.' : 'You are offline, and this part has not been saved to the device yet.'} Your progress is safe.</p><div class="row wrap"><button class="btn pri" onclick="location.reload()">Try again</button><a class="btn" href="#/today">Go to Today</a></div></div>`; }
addEventListener('hashchange', route);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook);
let lastDue = -1; subscribe(() => { const n = due(['pz', 'mine', 'op']).length; if (n !== lastDue) { lastDue = n; const cur = $('#tabs [aria-current]'); if (cur) tabs(cur.getAttribute('href').slice(2)); } });
applyLook().catch(e => console.error(e)); await route(); $('#boot')?.remove();
if (isBlocked()) toast('This browser is blocking storage, so progress will not be kept.');
const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 700));
/* Once the first screen is up: fetch the other screens so every tab opens at once, then start the engine, then keep a copy of the app on the device. */
idle(async () => {
  const [eng, bank] = await Promise.all([import('./engine.js'), import('./bank.js'), ...[...new Set(Object.values(V))].map(v => import(`./views/${v}.js`))]).catch(() => []); if (!eng) return;
  bank.prefetch(S.puzzle.r); idle(() => { eng.warm(); setTimeout(keep, 1500); });
});
function keep() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(r => r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && had) toast('A new version is ready. It opens next time you start Luft.'); }); })).catch(() => {}); }
}
