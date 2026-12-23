/* Dungeon Janitor: the simulation. No DOM and no three.js in here, so it can be
   run headless for balance testing (see tools/balance.js). The view and UI listen
   to events sent through `emit`. World units are tiles; mess lives on a finer grid. */
(function () {
  const DJ = globalThis.DJ;
  const { MESS, M, TRAPS, CLASSES, BOSSES, QUALITY, PERKS, FLOORS, INCIDENTS, TIERS } = DJ;
  const S = (DJ.S = 4); // mess cells per tile side
  const DIRS = (DJ.DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hyp = Math.hypot;

  DJ.rng = function (seed) {
    let a = seed >>> 0;
    const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.int = (n) => Math.floor(r() * n);
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.shuffle = (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    r.range = (lo, hi) => lo + r() * (hi - lo);
    return r;
  };

  /* ---------- map ---------- */
  DJ.genMap = function (rng, floorIdx, floorId) {
    const shape = rng.pick([[[3, 2]], [[3, 3], [4, 2], [2, 3]], [[3, 3], [4, 3], [4, 2]]][Math.min(floorIdx, 2)]);
    const [C, R] = shape, total = C * R;
    const want = floorIdx === 0 ? 6 : clamp(total - rng.int(3), 6, 10);
    // carve a random connected set of rooms
    const at = (c, r) => r * C + c, rooms = new Array(total).fill(null), links = [];
    const nb = (i) => { const c = i % C, r = (i / C) | 0, o = []; if (c) o.push(i - 1); if (c < C - 1) o.push(i + 1); if (r) o.push(i - C); if (r < R - 1) o.push(i + C); return o; };
    const stack = [rng.int(total)]; rooms[stack[0]] = { i: stack[0] }; let count = 1;
    while (count < want) {
      const cur = rng() < 0.75 ? stack[stack.length - 1] : rng.pick(stack), opts = nb(cur).filter((n) => !rooms[n]);
      if (!opts.length) { stack.splice(stack.indexOf(cur), 1); if (!stack.length) break; continue; }
      const n = rng.pick(opts); rooms[n] = { i: n }; links.push([cur, n]); stack.push(n); count++;
    }
    for (let i = 0; i < total; i++) if (rooms[i]) for (const n of nb(i)) if (n > i && rooms[n] && !links.some(([a, b]) => (a === i && b === n) || (a === n && b === i)) && rng() < 0.3) links.push([i, n]);
    const W = C * 6 + 1, H = R * 6 + 1, N = W * H;
    const m = { W, H, N, t: new Uint8Array(N), solid: new Uint8Array(N).fill(1), opaque: new Uint8Array(N).fill(1), rooms: [], props: [], drains: [], torches: [], pits: [], floorId };
    const id = (x, z) => z * W + x;
    const open = (x, z) => { const k = id(x, z); m.t[k] = 1; m.solid[k] = 0; m.opaque[k] = 0; };
    for (const r of rooms) if (r) {
      r.x0 = (r.i % C) * 6 + 1; r.z0 = ((r.i / C) | 0) * 6 + 1; r.links = []; r.kind = 'open'; r.cx = r.x0 + 2; r.cz = r.z0 + 2;
      for (let z = 0; z < 5; z++) for (let x = 0; x < 5; x++) open(r.x0 + x, r.z0 + z);
      m.rooms.push(r);
    }
    for (const [a, b] of links) {
      const p = rooms[a], q = rooms[b]; p.links.push(q); q.links.push(p);
      const wide = rng() < 0.28 ? 1 : 0;
      for (let k = -wide; k <= wide; k++) p.z0 === q.z0 ? open(Math.max(p.x0, q.x0) - 1, p.cz + k) : open(p.cx + k, Math.max(p.z0, q.z0) - 1);
    }
    // farthest pair of rooms becomes entrance and vault
    const bfs = (s) => { const d = new Map([[s, 0]]), q = [s]; for (const r of q) for (const l of r.links) if (!d.has(l)) { d.set(l, d.get(r) + 1); q.push(l); } return d; };
    let best = [-1];
    for (const r of m.rooms) for (const [q, d] of bfs(r)) { const score = d + rng() * 0.5; if (score > best[0]) best = [score, r, q]; }
    const ent = best[1], vault = best[2]; ent.kind = 'entrance'; vault.kind = 'vault';
    const rest = rng.shuffle(m.rooms.filter((r) => r !== ent && r !== vault));
    rest.sort((a, b) => a.links.length - b.links.length);
    const closet = rest.shift(); closet.kind = 'closet';
    const kinds = ['pit', 'chest', ...rng.shuffle(['pillars', 'fountain', 'clutter', 'pit', 'chest', 'pillars', 'clutter'])];
    rng.shuffle(rest).forEach((r, i) => (r.kind = kinds[i] || 'open'));
    const block = (r, x, z, type, opaque) => { const k = id(r.x0 + x, r.z0 + z); if (!m.t[k] || m.solid[k]) return; m.solid[k] = 1; if (opaque) m.opaque[k] = 1; m.props.push({ type, x: r.x0 + x + 0.5, z: r.z0 + z + 0.5, r: rng.int(4), v: rng() }); };
    const theme = FLOORS[floorId].prop;
    for (const r of m.rooms) {
      r.wp = [r.cx, r.cz];
      if (r.kind === 'pit') {
        const cells = rng.pick([[[1, 1], [3, 3]], [[1, 1], [3, 1]], [[1, 3], [1, 1]], [[3, 1], [3, 3], [1, 1]]]);
        for (const [x, z] of cells) { const k = id(r.x0 + x, r.z0 + z); m.t[k] = 2; m.solid[k] = 1; m.pits.push([r.x0 + x, r.z0 + z]); }
      } else if (r.kind === 'pillars') { for (const [x, z] of [[1, 1], [3, 1], [1, 3], [3, 3]]) if (rng() < 0.85) block(r, x, z, 'pillar', true); }
      else if (r.kind === 'fountain') { block(r, 2, 2, 'fountain', false); r.wp = [r.cx, r.cz + 1]; }
      else if (r.kind === 'chest') { block(r, 2, 1, 'chest', false); block(r, 0, 0, theme, false); block(r, 4, 0, theme, false); }
      else if (r.kind === 'clutter') { for (const [x, z] of [[0, 0], [1, 0], [4, 4], [3, 4], [4, 0], [0, 4], [0, 3]]) if (rng() < 0.6) block(r, x, z, rng() < 0.5 ? theme : 'shelf', false); }
      else if (r.kind === 'closet') { block(r, 0, 0, 'locker', false); block(r, 1, 0, 'locker', false); block(r, 4, 0, 'desk', false); m.props.push({ type: 'bell', x: r.x0 + 4.5, z: r.z0 + 4.5, r: 0, v: 0 }); m.drains.push([r.cx, r.cz]); }
      else if (r.kind === 'open') { if (rng() < 0.6) block(r, 0, 4, theme, false); if (rng() < 0.6) block(r, 4, 0, theme, false); }
      else if (r.kind === 'vault') { block(r, 0, 0, 'pillar', true); block(r, 4, 0, 'pillar', true); }
      if (r.kind !== 'closet') { block(r, 0, 4, rng() < 0.3 ? theme : null, false); }
      for (const x of [1, 3]) if (!m.t[id(r.x0 + x, r.z0 - 1)]) m.torches.push({ x: r.x0 + x + 0.5, z: r.z0 + 0.02, lit: true });
    }
    m.props = m.props.filter((p) => { if (p.type) return true; const k = id(p.x | 0, p.z | 0); m.solid[k] = 0; return false; });
    const extra = m.rooms.filter((r) => r !== closet && r !== ent && r !== vault && r.kind !== 'pit'); // second drain, away from the closet
    extra.sort((a, b) => hyp(b.cx - closet.cx, b.cz - closet.cz) - hyp(a.cx - closet.cx, a.cz - closet.cz));
    if (extra[0]) m.drains.push([extra[0].x0 + 3, extra[0].z0 + 3].map((v) => v));
    m.drains = m.drains.filter(([x, z]) => !m.solid[id(x, z)]);
    m.entrance = ent; m.vault = vault; m.closet = closet;
    m.floorCells = 0; for (let k = 0; k < N; k++) if (m.t[k] === 1 && !m.solid[k]) m.floorCells++;
    m.fields = new Map();
    return m;
  };

  class Sim {
    constructor(opts) {
      this.emit = opts.emit || (() => {});
      this.rand = Math.random;
      if (opts.save) this.load(opts.save);
      else {
        const seed = opts.seed >>> 0, r = DJ.rng(seed ^ 0x51ab);
        const floors = r.shuffle(Object.keys(FLOORS)).slice(0, 3), early = r.shuffle(['inspector', 'speedrunner', 'influencer']);
        this.run = {
          v: 1, seed, janitor: opts.janitor || 'mort', tier: opts.tier ?? 1, daily: opts.daily || null, night: 1, vault: 10, scrap: 30 + (opts.janitor === 'grubb' ? 15 : 0),
          sack: [], perks: {}, prints: [...DJ.STARTERS, r.pick(['spring', 'flame', 'shock', 'frost'])], traps: [], store: [], signs: [], signMax: 2 - (opts.tier === 3 ? 1 : 0),
          floors, bosses: [early[0], early[1], 'chosen'], intel: null, usedNames: [], usedIncidents: [], uid: 1,
          stats: { ejected: 0, escaped: 0, cleaned: 0, busted: 0, tips: 0, combos: {}, best: null, perfect: 0, grades: '' }, over: null,
        };
        if (opts.guided) { this.run.guided = 1; this.run.floors = ['crypt', ...floors.filter((f) => f !== 'crypt'), 'larder'].slice(0, 3); this.run.bosses = ['inspector', ...early.filter((b) => b !== 'inspector').slice(0, 1), 'chosen']; }
      }
      this.beginFloor(true);
    }

    /* ---------- run structure ---------- */
    pk(id) { return this.run.perks[id] || 0; }
    get tier() { return TIERS[this.run.tier]; }
    get floorIdx() { return Math.floor((this.run.night - 1) / 3); }
    get floorId() { return this.run.floors[this.floorIdx % 3]; }
    // nights one to three of a first contract are lessons: 1, 2 or 3, else 0
    get train() { return this.run.guided && this.run.night < 4 ? this.run.night : 0; }
    get isBoss() { return this.run.night % 3 === 0; }
    get bossId() { return this.isBoss ? (this.floorIdx < 3 ? this.run.bosses[this.floorIdx] : ['inspector', 'speedrunner', 'influencer', 'chosen'][(this.run.seed + this.floorIdx) % 4]) : null; }
    get sackMax() { return 8 + (this.run.janitor === 'grubb' ? 4 : 0) + 4 * this.pk('sack'); }
    get bucketMax() { return Math.round((this.run.janitor === 'grubb' ? 110 : 150) * (1 + 0.6 * this.pk('bucket'))); }
    save() { return JSON.stringify(this.run); }
    load(json) { this.run = typeof json === 'string' ? JSON.parse(json) : json; }

    beginFloor(resume) { this.trapSaid = -9; this.comboT = {};
      const run = this.run, f = this.floorIdx;
      this.map = DJ.genMap(DJ.rng(run.seed * 31 + f * 977 + 5), f, this.floorId);
      const m = this.map, n = m.W * m.H * S * S;
      this.GW = m.W * S; this.GH = m.H * S;
      this.mt = new Uint8Array(n); this.ma = new Float32Array(n); this.fire = new Float32Array(n); this.zap = new Float32Array(n); this.shine = new Float32Array(n);
      this.cellOk = new Uint8Array(n);
      for (let z = 0; z < this.GH; z++) for (let x = 0; x < this.GW; x++) { const k = ((z / S) | 0) * m.W + ((x / S) | 0); this.cellOk[z * this.GW + x] = m.t[k] === 1 && !m.solid[k] ? 1 : 0; }
      this.dirty = new Uint8Array(m.N); this.burning = new Set(); this.mver = 1;
      if (!resume || run.night % 3 === 1) { if (!resume) { run.store.push(...run.traps); run.traps = []; } run.signs = resume ? run.signs : []; }
      this.loot = []; this.heroes = []; this.stations = []; this.rats = []; this.shots = []; this.seeps = [];
      const c = m.closet;
      this.j = { x: c.cx + 0.5, z: c.cz + 1.5, vx: 0, vz: 0, dir: Math.PI / 2, bucket: {}, amt: 0, stun: 0, dash: 0, dashCd: 0, act: 'idle', actT: 0, useT: 0, sus: 0, mopT: 0, moving: false, still: 0 };
      this.moplets = []; this.syncMoplets();
      const r = DJ.rng(run.seed + f * 13 + 1);
      for (let i = 0; i < 3; i++) { const t = this.randomTile(r); this.seeps.push([t[0] + 0.5, t[1] + 0.5]); }
      this.emit('floor', { floorId: this.floorId, idx: f });
      this.aftermath();
      this.beginShift();
    }

    randomTile(r = this.rand, filter) {
      const m = this.map;
      for (let i = 0; i < 400; i++) { const x = Math.floor(r() * m.W), z = Math.floor(r() * m.H), k = z * m.W + x; if (m.t[k] === 1 && !m.solid[k] && (!filter || filter(x, z))) return [x, z]; }
      return [m.closet.cx, m.closet.cz];
    }
    // the mess you inherit when you arrive on a new floor
    aftermath() {
      if (this.train === 1) return this.recount();
      const cls = this.run.night < 3 ? ['knight', 'barbarian', 'rogue', 'mage'] : ['knight', 'rogue', 'mage', 'cleric', 'bard', 'ranger'];
      const far = (x, z) => hyp(x - this.map.closet.cx, z - this.map.closet.cz) > 2.5;
      const n = this.floorIdx === 0 ? 5 : 8;
      for (let i = 0; i < n; i++) {
        const [x, z] = this.randomTile(this.rand, far), c = cls[i % cls.length];
        this.splat(x + 0.5, z + 0.5, M.jam, 1.0, 1); this.splat(x + 0.5 + this.rand() - 0.5, z + 0.5 + this.rand() - 0.5, CLASSES[c].mess, 0.85, 0.9);
        if (i < 5) this.dropLoot(x + 0.5, z + 0.5, this.makeLoot(c));
      }
      this.recount();
    }

    beginShift() {
      const run = this.run, r = DJ.rng(run.seed * 7 + run.night * 131);
      this.phase = 'shift'; this.time = 0; this.raidT = 0; this.streak = 0; this.streakT = 0; this.shots = []; this.heroes = []; this.stations = []; this.rats = []; this.hurtBy = {}; this.j.sus = 0; this.boxes = 0;
      this.clock = this.tier.clock ? this.tier.clock + 6 * Math.min(this.floorIdx, 2) + 20 * this.pk('break') : 0;
      if (run.night === 1 || this.train) this.clock = 0; // the first shifts wait for you
      for (const t of run.traps) { t.cd = 0; t.lured = {}; }
      // incidents
      this.incidents = [];
      const again = run.inc && run.inc.n === run.night;
      if (again) this.incidents = run.inc.list.slice();
      else if (run.night > 1 && !this.isBoss && !this.train) {
        const count = run.tier === 3 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          let pool = Object.keys(INCIDENTS).filter((k) => !run.usedIncidents.includes(k) && !this.incidents.includes(k));
          if (!pool.length) { run.usedIncidents = []; pool = Object.keys(INCIDENTS); }
          const k = r.pick(pool); this.incidents.push(k); run.usedIncidents.push(k);
        }
      }
      run.inc = { n: run.night, list: this.incidents.slice() };
      const has = (k) => this.incidents.includes(k); this.has = has;
      if (has('pipe')) { const t = this.randomTile(r, (x, z) => hyp(x - this.j.x, z - this.j.z) > 4); this.stations.push({ kind: 'pipe', x: t[0] + 0.5, z: t[1] + 0.5, hold: 2.2, t: 0, label: 'Fix valve' }); }
      if (has('rats')) for (let i = 0; i < 4; i++) this.spawnRat(4 + i * 7);
      if (has('bloom')) for (const q of this.map.rooms) this.splat(q.x0 + 0.6 + r() * 3.8, q.z0 + 0.6 + r() * 3.8, M.slime, 1.1, 1);
      if (has('delivery') && !again) { const kind = r.pick(Object.keys(TRAPS)); const t = this.newTrap(kind); run.store.push(t); this.emit('toast', { title: 'Delivery', text: `${t.name} the ${TRAPS[kind].name} is waiting in Plans.` }); }
      // work orders
      this.chores = [];
      if (run.night > 1 && !this.train) {
        const pool = r.shuffle(Object.keys(DJ.CHORES).filter((k) => k !== 'kevin' || this.map.pits.length));
        for (const k of pool.slice(0, 2)) this.addChore(k, r);
      }
      this.makeRoute(r); this.makeParty(r); this.lesson = this.train ? this.makeLesson() : null;
      this.recount();
      this.emit('phase', { phase: 'shift' });
    }

    // the guided nights put every spill, trap and target somewhere sensible
    makeLesson() {
      const j = this.j, m = this.map, rt = this.routeTiles, n = this.train, at = (x, z) => this.path(Math.floor(j.x), Math.floor(j.z), x, z), on = (x, z) => rt.some((t) => t[0] === x && t[1] === z), old = this.run.traps[0]; let best = null;
      rt.forEach(([x, z], i) => { if (i < 5 || i > rt.length - 4 || !this.canPlace(x, z)) return; const p = at(x, z), a = rt[i - 1], b = rt[i + 1], room = m.rooms.some((R) => x > R.x0 && x < R.x0 + 4 && z > R.z0 && z < R.z0 + 4), sc = p.length + (a[0] === b[0] || a[1] === b[1] ? 0 : 3) + (room ? 0 : 2); if (!best || sc < best.sc) best = { x, z, i, sc, p }; });
      if (old) { const i = Math.max(0, rt.findIndex((t) => t[0] === old.x && t[1] === old.z)); best = { x: old.x, z: old.z, i, p: at(old.x, old.z) }; } if (!best) return null;
      const free = (x, z) => m.t[z * m.W + x] === 1 && !m.solid[z * m.W + x], near = [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -1]].map(([a, b]) => [best.x + a, best.z + b]).filter(([x, z]) => free(x, z)), stand = near.find(([x, z]) => !on(x, z)) || near[0] || [best.x, best.z], front = rt[Math.max(0, best.i - 1)], p = [[Math.floor(j.x), Math.floor(j.z)], ...best.p], L = { trap: [best.x, best.z], stand, front, walk: p[Math.min(3, p.length - 1)], spills: [] };
      if (n === 1) { const s = [0.42, 0.7, 0.98].map((k) => p[Math.min(p.length - 1, Math.max(4, Math.round(k * (p.length - 1))))]); s[2] = near.find(([x, z]) => on(x, z) && (x !== s[1][0] || z !== s[1][1])) || s[2]; for (const [x, z] of s) { if (L.spills.some((q) => q[0] === x && q[1] === z)) continue; L.spills.push([x, z]); this.splat(x + 0.5, z + 0.5, M.jam, 0.75, 1); this.splat(x + 0.25, z + 0.75, M.jam, 0.45, 1); } }
      if (n === 2 && !this.run.sack.length && !this.loot.length) this.dropLoot(best.x + 0.5, best.z + 1.5, this.makeLoot('mage', 1));
      if (n === 3 && this.clean > 0.94) { const t = p[Math.min(5, p.length - 1)]; this.splat(t[0] + 0.5, t[1] + 0.5, M.oil, 1, 1); }
      return L;
    }
    skipLessons() { this.run.guided = 0; this.lesson = null; for (const q of this.queue || []) if (q.t > 1e6) q.t = this.raidT + 1; for (const t of this.run.traps) if (t.cd > 60) t.cd = 1; }

    addChore(kind, r) {
      const c = { kind, done: false, n: 0, need: 1 }, m = this.map; this.chores.push(c);
      const st = (x, z, hold, label, extra) => this.stations.push({ kind, x, z, hold, t: 0, label, chore: c, ...extra });
      const away = (x, z) => hyp(x - this.j.x, z - this.j.z) > 3;
      if (kind === 'torches') { const ts = r.shuffle(m.torches).slice(0, 3); c.need = ts.length; for (const t of ts) { t.lit = false; st(t.x, t.z + 0.6, 0.5, 'Relight', { torch: t }); } this.emit('torches'); }
      if (kind === 'statue') { const t = this.randomTile(r, away); st(t[0] + 0.5, t[1] + 0.5, 1.8, 'Polish'); }
      if (kind === 'bones') { c.need = 3; for (let i = 0; i < 3; i++) { const t = this.randomTile(r, away); st(t[0] + 0.5, t[1] + 0.5, 0.35, 'Collect Dave'); } }
      if (kind === 'parcel') { c.need = 2; st(m.entrance.cx + 1.5, m.entrance.cz + 0.5, 0.4, 'Pick up parcel', { stage: 0 }); }
      if (kind === 'ring') { let best = null; for (let i = 0; i < 60; i++) { const t = this.randomTile(r, away), d = this.tileMess(t[0], t[1]); if (!best || d > best[2]) best = [t[0], t[1], d]; } c.tile = best[1] * m.W + best[0]; if (best[2] < 3) this.splat(best[0] + 0.5, best[1] + 0.5, M.jam, 0.8, 1); }
    }
    finishChore(c) {
      if (c.done) return; c.done = true; const d = DJ.CHORES[c.kind], run = this.run;
      if (d.reward) { run.scrap += d.reward; this.emit('text', { x: this.j.x, z: this.j.z, str: `+${d.reward} scrap`, cls: 'good' }); }
      if (d.loot) this.dropLoot(this.j.x, this.j.z, this.makeLoot(null, d.loot + (this.rand() < 0.25 ? 1 : 0)));
      this.emit('chore', { c, name: d.name }); this.emit('sfx', { n: 'chore' });
    }

    makeRoute(r) {
      if (this.train) r = DJ.rng(this.run.seed * 7 + 131); // the same way in on every lesson night
      const m = this.map, mids = r.shuffle(m.rooms.filter((q) => !['entrance', 'vault', 'closet'].includes(q.kind)));
      mids.sort((a, b) => (b.kind === 'chest') - (a.kind === 'chest') + (r() - 0.5));
      const n = Math.min(mids.length, this.run.night === 1 || this.train ? 1 : 1 + r.int(2));
      this.route = [...mids.slice(0, n).map((q) => ({ x: q.wp[0], z: q.wp[1], chest: q.kind === 'chest' })), { x: m.vault.cx, z: m.vault.cz, vault: true }];
      let at = [m.entrance.cx, m.entrance.cz]; this.routeTiles = [at];
      for (const w of this.route) { const p = this.path(at[0], at[1], w.x, w.z); this.routeTiles.push(...p); at = [w.x, w.z]; }
    }
    makeParty(r) {
      const run = this.run, n = run.night, boss = this.bossId, has = this.has;
      if (this.train === 1) { this.party = [{ cls: 'barbarian', t: 0.4, mul: 1 }, { cls: 'mage', t: 1e9, mul: 1 }]; return; } // the second one waits until the trap is reset
      if (this.train === 2) { this.party = [{ cls: 'knight', t: 1, mul: 0.6 }, { cls: 'barbarian', t: 4, mul: 0.6 }, { cls: 'mage', t: 7, mul: 0.6 }].slice(1); return; }
      const pool = Object.keys(CLASSES).filter((k) => CLASSES[k].from <= n);
      let size = (boss ? 1 + Math.floor(n / 3) : 2 + Math.floor((n - 1) * 0.62)) + (n > 1 ? this.tier.extra : 0);
      this.party = [];
      const bag = r.shuffle(pool); let prevB = 0;
      const add = (cls, t, mul = 1) => this.party.push({ cls, t, mul });
      if (has('coupon')) size *= 2;
      for (let i = 0; i < size; i++) { let c = i < bag.length ? bag[i] : r.pick(pool); if (n > 5 && i === size - 1 && !this.party.some((p) => p.cls === 'cleric')) c = 'cleric'; add(c, 0, has('coupon') ? 0.5 : 1); }
      if (has('openmic')) for (let i = 0; i < 1 + Math.ceil(n / 3); i++) add('bard', 0);
      if (boss === 'influencer') for (let i = 0; i < 3; i++) add('fan', 0);
      const order = { knight: 0, barbarian: 1, rogue: 2, ranger: 3, bard: 4, cleric: 5, mage: 6, fan: 7 };
      this.party.sort((a, b) => order[a.cls] - order[b.cls]);
      let t = 1; for (const p of this.party) { p.t = t; t += r.range(0.75, 1.5); }
      if (has('double') && this.party.length > 1) { const half = Math.ceil(this.party.length / 2); this.party.forEach((p, i) => { if (i >= half) p.t += 13; }); const extra = r.pick(pool); add(extra, t + 13); }
      if (boss) this.party.push({ cls: BOSSES[boss].cls, boss, t: boss === 'speedrunner' ? 5 : t + 0.6, mul: 1 });
    }

    ringBell() {
      if (this.phase !== 'shift') return;
      this.recount(); this.bellClean = this.clean; this.wary = clamp((0.86 - this.clean) / 0.7, 0, 1);
      this.grade = this.clean >= 0.95 ? 'S' : this.clean >= 0.86 ? 'A' : this.clean >= 0.72 ? 'B' : this.clean >= 0.5 ? 'C' : 'D';
      if (this.has('spot') && this.clean >= 0.9) { this.run.scrap += 25; this.emit('toast', { title: 'Spot check passed', text: '+25 scrap. They ran a finger along the skirting.' }); }
      this.phase = 'raid'; this.raidT = 0; this.queue = this.party.slice().sort((a, b) => a.t - b.t); this.total = this.queue.length;
      this.res = { ejected: 0, escaped: 0, stolen: 0, busted: 0, tips: 0, survivors: [] }; this.hurtBy = {}; this.rats = [];
      this.stations = this.stations.filter((s) => s.kind === 'pipe');
      this.emit('phase', { phase: 'raid' }); this.emit('sfx', { n: 'bell' });
    }

    endRaid() {
      const run = this.run, res = this.res, st = run.stats; this.phase = 'done'; this.shots = [];
      res.night = run.night; res.grade = this.grade; res.clean = this.bellClean; res.boss = this.bossId; res.total = this.total;
      res.cleanPay = { S: 16, A: 11, B: 7, C: 3, D: 0 }[this.grade]; res.perfect = res.escaped === 0; res.perfectPay = res.perfect ? 6 + Math.floor(run.night / 2) : 0;
      res.wage = 6 + 4 * this.pk('raise') + (this.isBoss ? 12 : 0); res.fraud = res.escaped * 6 * this.pk('fraud');
      run.scrap += res.cleanPay + res.perfectPay + res.wage + res.fraud;
      st.ejected += res.ejected; st.escaped += res.escaped; st.busted += res.busted; st.grades += this.grade; if (res.perfect) st.perfect++;
      const top = Object.entries(this.hurtBy).sort((a, b) => b[1] - a[1])[0];
      run.intel = res.escaped && top ? top[0] : null; res.intel = run.intel;
      res.reviews = [];
      if (!res.escaped) res.reviews.push({ who: null, stars: 0, text: DJ.REVIEWS.silent[0] });
      else for (const h of res.survivors.slice(0, 2)) {
        const dmg = h.lastElem && h.hp < h.maxhp ? h.lastElem : this.bellClean < 0.5 ? 'dirty' : 'none', pool = DJ.REVIEWS[dmg];
        res.reviews.push({ who: h.name + ' the ' + (h.boss ? BOSSES[h.boss].name : CLASSES[h.cls].name), stars: h.hp > h.maxhp * 0.7 ? 4 : h.hp > h.maxhp * 0.35 ? 3 : 2, text: pool[(this.rand() * pool.length) | 0] });
      }
      if (run.vault <= 0) run.over = 'fired'; else if (run.night === 9 && !run.endless) run.over = 'won';
      this.emit('phase', { phase: 'done', res });
    }
    // three cards to choose from after a night
    draft() {
      const run = this.run, r = DJ.rng(run.seed * 17 + run.night * 53 + 3), out = []; if (this.train === 1) return ['mop', 'boots', 'sack'].map((perk) => ({ perk }));
      const prints = r.shuffle(Object.keys(TRAPS).filter((k) => !run.prints.includes(k)));
      if (prints.length && (run.night <= 4 || r() < 0.6)) out.push({ print: prints[0] });
      const n = this.isBoss ? 4 : 3;
      for (const k of r.shuffle(Object.keys(PERKS).filter((k) => this.pk(k) < PERKS[k].max))) { if (out.length >= n) break; if (k === 'moplet' && run.night < 2) continue; out.push({ perk: k }); }
      return r.shuffle(out);
    }
    take(card) {
      const run = this.run;
      if (card.print) run.prints.push(card.print);
      else { run.perks[card.perk] = this.pk(card.perk) + 1; if (card.perk === 'sign') run.signMax++; if (card.perk === 'raise') run.scrap += 25; if (card.perk === 'fraud') run.vault = Math.min(12, run.vault + 2); }
      this.syncMoplets();
    }
    syncMoplets() { while (this.moplets.length < this.pk('moplet')) this.moplets.push({ x: this.j.x + this.moplets.length * 0.4 - 0.5, z: this.j.z + 0.5, dir: 0, tile: -1, think: 0 }); }
    nextNight() {
      const run = this.run, before = this.floorIdx; run.night++;
      if (this.floorIdx !== before) { run.vault = Math.min(12, run.vault + 2); this.beginFloor(false); } else this.beginShift();
    }

    score() { const st = this.run.stats, g = { S: 60, A: 40, B: 25, C: 10, D: 0 }; let n = st.ejected * 12 + st.perfect * 30 + st.tips * 3 + Object.keys(st.combos).length * 15 - st.busted * 15; for (const c of st.grades) n += g[c]; n += this.run.vault * 10; return Math.max(0, Math.round(n * [0.6, 1, 1.4, 1.9][this.run.tier])); }

    /* ---------- grid helpers ---------- */
    solidAt(x, z) { const m = this.map, tx = Math.floor(x), tz = Math.floor(z); return tx < 0 || tz < 0 || tx >= m.W || tz >= m.H ? 1 : m.solid[tz * m.W + tx]; }
    pitAt(x, z) { const m = this.map, tx = Math.floor(x), tz = Math.floor(z); return tx >= 0 && tz >= 0 && tx < m.W && tz < m.H && m.t[tz * m.W + tx] === 2; }
    los(x0, z0, x1, z1) {
      const m = this.map, d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / 0.2);
      for (let i = 1; i < n; i++) { const f = i / n; if (m.opaque[Math.floor(z0 + (z1 - z0) * f) * m.W + Math.floor(x0 + (x1 - x0) * f)]) return false; }
      return true;
    }
    field(gx, gz) {
      const m = this.map, key = gz * m.W + gx; let d = m.fields.get(key); if (d) return d;
      d = new Int16Array(m.N).fill(-1); d[key] = 0; const q = [key];
      for (let h = 0; h < q.length; h++) { const k = q[h], x = k % m.W, z = (k / m.W) | 0; for (const [dx, dz] of DIRS) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= m.W || nz >= m.H) continue; const n = nz * m.W + nx; if (d[n] < 0 && !m.solid[n]) { d[n] = d[k] + 1; q.push(n); } } }
      m.fields.set(key, d); return d;
    }
    // tile path that prefers straight lines, so footprints on the floor are trustworthy
    path(x, z, gx, gz) {
      const m = this.map, d = this.field(gx, gz), out = []; let k = z * m.W + x, last = -1;
      if (d[k] < 0) { let b = 1e9; for (let i = 0; i < m.N; i++) if (d[i] >= 0) { const e = hyp((i % m.W) - x, ((i / m.W) | 0) - z); if (e < b) { b = e; k = i; } } out.push([k % m.W, (k / m.W) | 0]); }
      while (d[k] > 0) {
        let pick = -1; const cx = k % m.W, cz = (k / m.W) | 0;
        for (let o = 0; o < 4; o++) { const i = last >= 0 ? (last + o) % 4 : o, n = (cz + DIRS[i][1]) * m.W + cx + DIRS[i][0]; if (d[n] === d[k] - 1) { pick = i; break; } }
        if (pick < 0) break; last = pick; k += DIRS[pick][1] * m.W + DIRS[pick][0]; out.push([k % m.W, (k / m.W) | 0]);
      }
      return out;
    }

    /* ---------- mess ---------- */
    cell(x, z) { const gx = Math.floor(x * S), gz = Math.floor(z * S); return gx < 0 || gz < 0 || gx >= this.GW || gz >= this.GH ? -1 : gz * this.GW + gx; }
    messAt(x, z) { const c = this.cell(x, z); return c < 0 || this.ma[c] < 0.22 ? 0 : this.mt[c]; }
    add(c, type, a) {
      if (!this.cellOk[c]) return 0;
      if (type === M.water && this.fire[c] > 0) { this.fire[c] = 0; this.burning.delete(c); this.ma[c] *= 0.5; }
      if (this.mt[c] === type) { const o = this.ma[c]; this.ma[c] = Math.min(1, o + a); return this.ma[c] - o; }
      if (a >= this.ma[c] * 0.6) { this.mt[c] = type; this.ma[c] = Math.min(1, Math.max(a, this.ma[c] * 0.7)); return a; }
      return 0;
    }
    splat(x, z, type, r, amount = 1) {
      const R = Math.ceil(r * S), gx = Math.floor(x * S), gz = Math.floor(z * S), p = this.rand() * 6.28; let used = 0;
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const X = gx + dx, Z = gz + dz; if (X < 0 || Z < 0 || X >= this.GW || Z >= this.GH) continue;
        const d = hyp(dx, dz) / S, a = Math.atan2(dz, dx), edge = r * (0.78 + 0.16 * Math.sin(a * 3 + p) + 0.12 * Math.sin(a * 7 + p * 2));
        if (d <= edge) used += this.add(Z * this.GW + X, type, amount * (d < edge * 0.65 ? 1 : 0.6));
      }
      this.mver++; return used;
    }
    each(x, z, r, fn) {
      const R = Math.ceil(r * S), gx = Math.floor(x * S), gz = Math.floor(z * S);
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const X = gx + dx, Z = gz + dz; if (X < 0 || Z < 0 || X >= this.GW || Z >= this.GH) continue; const d = hyp((X + 0.5) / S - x, (Z + 0.5) / S - z); if (d <= r) fn(Z * this.GW + X, d); }
    }
    tileMess(tx, tz) { let s = 0; for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) s += this.ma[(tz * S + z) * this.GW + tx * S + x]; return s; }
    signed(x, z) { for (const s of this.run.signs) if (hyp(s.x + 0.5 - x, s.z + 0.5 - z) < 2.4) return true; return false; }
    recount() {
      const m = this.map; let ev = 0;
      for (let tz = 0; tz < m.H; tz++) for (let tx = 0; tx < m.W; tx++) {
        const k = tz * m.W + tx; if (m.t[k] !== 1 || m.solid[k]) continue; let s = 0, e = 0;
        for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) { const c = (tz * S + z) * this.GW + tx * S + x; if (this.ma[c] > 0.05) { s += this.ma[c]; e += this.ma[c] * MESS[this.mt[c]].evidence; } }
        if (s > 1) this.dirty[k] = 1; if (e && !this.signed(tx + 0.5, tz + 0.5)) ev += e;
      }
      for (const l of this.loot) if (!this.signed(l.x, l.z)) ev += 7;
      this.clean = clamp(1 - ev / (m.floorCells * S * S * 0.2), 0, 1);
    }
    take_(c, a, bucket) { // remove mess from one cell, returning how much came up
      const r = Math.min(this.ma[c], a); if (r <= 0) return 0; this.ma[c] -= r; if (this.ma[c] < 0.04) { this.ma[c] = 0; }
      if (this.fire[c] > 0 && this.ma[c] === 0) { this.fire[c] = 0; this.burning.delete(c); }
      if (bucket) { const j = this.j, t = this.mt[c]; if (j.amt < this.bucketMax) { j.bucket[t] = (j.bucket[t] || 0) + r; j.amt += r; } }
      return r;
    }
    mopAt(x, z, r, rate, dt, own) {
      const j = this.j, full = own && j.amt >= this.bucketMax, tiles = new Set(); let got = 0, type = 0;
      this.each(x, z, r, (c) => { if (this.ma[c] <= 0) return; type = this.mt[c]; got += this.take_(c, rate * MESS[type].mop * (full ? 0.22 : 1) * dt, own); const gx = c % this.GW, gz = (c / this.GW) | 0; tiles.add(((gz / S) | 0) * this.map.W + ((gx / S) | 0)); if (this.ma[c] < 0.3) this.shine[c] = 1; });
      if (!got) return 0;
      this.mver++; this.run.stats.cleaned += got;
      for (const k of tiles) if (this.dirty[k]) {
        const tx = k % this.map.W, tz = (k / this.map.W) | 0; if (this.tileMess(tx, tz) > 0.5) continue;
        this.dirty[k] = 0; for (let a = 0; a < S * S; a++) { const c = (tz * S + ((a / S) | 0)) * this.GW + tx * S + (a % S); this.ma[c] = 0; this.shine[c] = 1; }
        if (own) { this.streak++; this.streakT = 3.2; if (this.streak % 8 === 0) { this.run.scrap++; this.emit('text', { x: tx + 0.5, z: tz + 0.5, str: '+1', cls: 'scrap' }); } }
        this.emit('tile', { x: tx + 0.5, z: tz + 0.5, streak: this.streak, own });
        const ring = this.chores && this.chores.find((c) => c.tile === k && !c.done); if (ring) this.finishChore(ring);
      }
      if (full && own && this.time - (this.fullT || -9) > 4) { this.fullT = this.time; this.emit('toast', { title: 'Bucket’s full', text: 'Empty it at a drain, or slop it somewhere useful.' }); }
      return got ? type : 0;
    }
    flammable(t) { return t === M.oil || t === M.glitter || t === M.slime || (t === M.jam && this.pk('volatile')); }
    ignite(x, z, r) {
      let lit = 0;
      this.each(x, z, r, (c) => { const t = this.mt[c]; if (this.ma[c] > 0.2 && this.flammable(t) && this.fire[c] <= 0) { this.fire[c] = this.fireTime(); this.burning.add(c); lit = t; } else if (t === M.ice && this.ma[c] > 0.1) { this.mt[c] = M.water; this.mver++; } });
      if (lit) this.combo(lit === M.slime ? 'flambe' : lit === M.glitter ? 'disco' : 'grease', x, z);
      return lit;
    }
    fireTime() { return (2.4 + this.rand() * 0.8) * (this.floorId === 'furnace' ? 1.5 : 1) * (1 + this.pk('accelerant')); }
    tickFire() {
      if (!this.burning.size) return; this.mver++;
      for (const c of [...this.burning]) {
        this.fire[c] -= 0.1; this.ma[c] = Math.max(0.12, this.ma[c] - 0.02);
        for (const n of [c - 1, c + 1, c - this.GW, c + this.GW]) if (n >= 0 && n < this.ma.length && this.ma[n] > 0.15 && this.fire[n] <= 0 && this.flammable(this.mt[n]) && this.rand() < 0.3) { this.fire[n] = this.fireTime(); this.burning.add(n); }
        if (this.fire[c] <= 0) { this.fire[c] = 0; this.burning.delete(c); this.mt[c] = M.soot; this.ma[c] = this.rand() < 0.55 ? 0.45 : 0; }
      }
    }
    // charge every connected water cell; returns the set of live cells
    electrify(x, z, r) {
      const live = new Set(), q = []; this.each(x, z, r, (c) => { if (this.mt[c] === M.water && this.ma[c] > 0.18) { live.add(c); q.push(c); } });
      for (let h = 0; h < q.length && live.size < 1400; h++) { const c = q[h]; this.zap[c] = 0.7; for (const n of [c - 1, c + 1, c - this.GW, c + this.GW]) if (n >= 0 && n < this.ma.length && !live.has(n) && this.mt[n] === M.water && this.ma[n] > 0.18) { live.add(n); q.push(n); } }
      if (live.size) this.mver++; return live;
    }
    tickMess() { // slow chemistry, sampled
      const n = this.ma.length, crypt = this.floorId === 'crypt', tries = 90; let slimeN = 0;
      for (let i = 0; i < tries; i++) {
        const c = (this.rand() * n) | 0; if (this.ma[c] < 0.3) continue; const t = this.mt[c];
        if (t === M.slime) { slimeN++; if (this.phase !== 'done' && this.rand() < (crypt ? 0.9 : 0.4)) for (let k = 0; k < 3; k++) { const d = [1, -1, this.GW, -this.GW][(this.rand() * 4) | 0], b = c + d; if (b > 0 && b < n && this.ma[b] < 0.2) this.add(b, M.slime, 0.7); } this.mver++; }
        else if (t === M.water && this.floorId === 'larder') { this.mt[c] = M.ice; this.mver++; }
        else if (t === M.ice && this.floorId !== 'larder' && this.rand() < 0.3) { this.mt[c] = M.water; this.mver++; }
      }
      const nat = this.floorId === 'cistern' ? M.water : this.floorId === 'furnace' ? M.oil : 0;
      if (nat && this.phase === 'shift' && this.rand() < 0.03) { const s = this.seeps[(this.rand() * 3) | 0]; this.splat(s[0], s[1], nat, 0.55, 0.6); }
    }

    /* ---------- loot ---------- */
    makeLoot(cls, q, hero) {
      cls = cls || ['knight', 'barbarian', 'rogue', 'mage', 'cleric', 'bard', 'ranger'][(this.rand() * 7) | 0];
      q = q || (this.rand() < 0.06 + this.run.night * 0.008 ? 3 : this.rand() < 0.26 + this.run.night * 0.02 ? 2 : 1);
      const pick = (a) => a[(this.rand() * a.length) | 0], who = hero || pick(DJ.HERO_NAMES);
      return { id: this.run.uid++, cls, q: Math.min(3, q), name: `${who}’s ${pick(DJ.LOOT_ADJ[Math.min(3, q) - 1])} ${pick(CLASSES[cls].item)}` };
    }
    dropLoot(x, z, item) { const a = this.rand() * 6.28, d = 0.35; let nx = x + Math.cos(a) * d, nz = z + Math.sin(a) * d; if (this.solidAt(nx, nz)) { nx = x; nz = z; } if (this.solidAt(nx, nz)) { const p = this.path(Math.floor(x), Math.floor(z), this.map.closet.cx, this.map.closet.cz)[0]; if (p) { nx = p[0] + 0.5; nz = p[1] + 0.5; } } const l = { ...item, x: nx, z: nz, t: 0 }; this.loot.push(l); this.emit('loot', l); }
    grindValue(it) { return Math.round(QUALITY[it.q].scrap * (1 + 0.45 * this.pk('recycler'))); }
    boxCost() { return Math.round(14 + this.run.night * 2 + 5 * (this.boxes || 0)); }
    buyBox() { const c = this.boxCost(); if (this.run.scrap < c || this.run.sack.length >= this.sackMax) return null; this.run.scrap -= c; this.boxes = (this.boxes || 0) + 1; const it = this.makeLoot(null, this.rand() < 0.14 ? 3 : this.rand() < 0.5 ? 2 : 1); this.run.sack.push(it); this.emit('sfx', { n: 'brain' }); return it; }
    grind(i) { const it = this.run.sack.splice(i, 1)[0]; if (!it) return 0; const v = this.grindValue(it); this.run.scrap += v; this.emit('sfx', { n: 'grind' }); return v; }

    /* ---------- traps ---------- */
    newTrap(kind) {
      const run = this.run; let free = DJ.TRAP_NAMES.filter((n) => !run.usedNames.includes(n)); if (!free.length) { run.usedNames = []; free = DJ.TRAP_NAMES; }
      const name = free[(this.rand() * free.length) | 0]; run.usedNames.push(name);
      const t = { id: run.uid++, kind, name, x: 0, z: 0, dir: 0, cd: 0, brains: [], knows: {}, kills: 0, load: { t: M.water, a: kind === 'bucket' ? 26 : 0 }, lured: {} };
      if (this.pk('brains')) t.brains.push(this.makeLoot(null, 1));
      return t;
    }
    cost(kind) { return Math.round(TRAPS[kind].cost * (1 + 0.12 * (this.run.traps.length + this.run.store.length))); }
    autoDir(kind, x, z) {
      if (!TRAPS[kind].dir) return 0; const rt = this.routeTiles, i = rt.findIndex(([a, b]) => a === x && b === z), at = (d) => { const X = x + DIRS[d][0], Z = z + DIRS[d][1], m = this.map; return X < 0 || Z < 0 || X >= m.W || Z >= m.H ? 0 : m.t[Z * m.W + X]; };
      let fwd = 0; if (i >= 0) { const a = rt[Math.max(0, i - 1)], b = rt[Math.min(rt.length - 1, i + 1)]; fwd = DIRS.findIndex(([dx, dz]) => dx === Math.sign(b[0] - a[0]) && (b[0] !== a[0] || dz === Math.sign(b[1] - a[1]))); if (fwd < 0) fwd = 0; }
      if (kind === 'spring') { for (let d = 0; d < 4; d++) if (at(d) === 2) return d; for (const d of [(fwd + 1) % 4, (fwd + 3) % 4]) if (at(d)) { let n = 0, X = x, Z = z; while (n < 4 && this.map.t[(Z += DIRS[d][1]) * this.map.W + (X += DIRS[d][0])] === 1) n++; if (n && n < 3) return d; } return (fwd + 2) % 4; }
      let best = 0, bn = -1; for (let d = 0; d < 4; d++) { let n = 0; for (let k = 0; k < 6; k++) { const X = x + DIRS[d][0] * k, Z = z + DIRS[d][1] * k; if (!at(d) && k) break; if (this.map.opaque[Z * this.map.W + X]) break; if (rt.some(([a, b]) => a === X && b === Z)) n++; } if (d === (fwd + 2) % 4) n += 0.5; if (n > bn) { bn = n; best = d; } } return best;
    }
    canPlace(x, z) {
      const m = this.map; if (x < 0 || z < 0 || x >= m.W || z >= m.H) return false; const k = z * m.W + x;
      if (m.t[k] !== 1 || m.solid[k]) return false;
      if (Math.max(Math.abs(x - m.entrance.cx), Math.abs(z - m.entrance.cz)) < 2 || Math.max(Math.abs(x - m.vault.cx), Math.abs(z - m.vault.cz)) < 2) return false;
      if (m.drains.some(([a, b]) => a === x && b === z)) return false;
      return !this.run.traps.some((t) => t.x === x && t.z === z) && !this.run.signs.some((s) => s.x === x && s.z === z);
    }
    buy(kind, x, z, dir) { const c = this.cost(kind); if (this.run.scrap < c || !this.canPlace(x, z)) return null; this.run.scrap -= c; const t = this.newTrap(kind); t.x = x; t.z = z; t.dir = dir; t.paid = c; t.bought = this.run.night; this.run.traps.push(t); this.emit('sfx', { n: 'build' }); this.emit('traps'); return t; }
    unstore(i, x, z, dir) { if (!this.canPlace(x, z)) return null; const t = this.run.store.splice(i, 1)[0]; t.x = x; t.z = z; t.dir = dir; t.cd = 0; this.run.traps.push(t); this.emit('sfx', { n: 'build' }); this.emit('traps'); return t; }
    store(t) { const i = this.run.traps.indexOf(t); if (i >= 0) { this.run.traps.splice(i, 1); this.run.store.push(t); this.emit('traps'); } }
    refund(t) { return t.bought === this.run.night && this.phase === 'shift' ? t.paid : Math.round(TRAPS[t.kind].cost * 0.6); }
    sell(t) { const i = this.run.traps.indexOf(t); if (i < 0) return; this.run.traps.splice(i, 1); this.run.scrap += this.refund(t); for (const b of t.brains) if (this.run.sack.length < this.sackMax) this.run.sack.push(b); this.emit('sfx', { n: 'grind' }); this.emit('traps'); }
    install(t, i) { if (t.brains.length >= 3) return false; const it = this.run.sack.splice(i, 1)[0]; if (!it) return false; t.brains.push(it); this.emit('sfx', { n: 'brain' }); return true; }
    uninstall(t, i) { if (this.run.sack.length >= this.sackMax) return false; this.run.sack.push(t.brains.splice(i, 1)[0]); return true; }
    iq(t) { let q = 35; for (const b of t.brains) q += QUALITY[b.q].iq; for (const k in t.knows) q += 7 * t.knows[k]; return q; }
    iqTier(t) { const q = this.iq(t); return q >= 150 ? 3 : q >= 110 ? 2 : q >= 70 ? 1 : 0; }
    brain(t) { const o = {}; for (const b of t.brains) o[b.cls === 'fan' ? 'bard' : b.cls] = (o[b.cls === 'fan' ? 'bard' : b.cls] || 0) + QUALITY[b.q].mul; const ks = Object.keys(o); if (t.brains.length === 3 && ks.length === 1) o[ks[0]] *= 1.5; o.round = t.brains.length === 3 && ks.length === 3; o.same = t.brains.length === 3 && ks.length === 1; return o; }
    stats(t) {
      const d = TRAPS[t.kind], b = this.brain(t), tier = this.iqTier(t), n = (k) => b[k] || 0;
      let dmg = d.dmg * (1 + 0.25 * n('knight') + 0.45 * n('barbarian') + 0.1 * n('ranger')) * (b.round ? 1.2 : 1) * (tier >= 2 ? 1.15 : 1);
      if (d.elem === 'shock') dmg *= 1 + 0.45 * this.pk('carpet'); if (d.elem === 'fire') dmg *= 1 + 0.3 * this.pk('accelerant');
      let cd = d.cd * Math.pow(0.7, n('cleric')) * (1 + 0.1 * n('barbarian')) * Math.pow(0.82, this.pk('overclock'));
      return { dmg, cd: Math.max(1.5, cd), far: n('ranger'), crit: n('rogue') ? Math.min(0.9, 0.35 * n('rogue')) : 0, patient: !!n('rogue'), net: Math.round(n('mage')), stubborn: !!n('knight'), charm: n('bard') ? 2.6 + n('bard') : 0, tier };
    }
    reach(t, st) { // how far a directional trap really gets before a wall
      const d = TRAPS[t.kind], [dx, dz] = DIRS[t.dir]; let n = 0; const max = d.zone === 'lane' ? 12 : d.range + Math.round(st.far);
      while (n < max - 1 && !this.map.opaque[(t.z + dz * (n + 1)) * this.map.W + t.x + dx * (n + 1)]) n++; return n;
    }
    inZone(t, st, x, z, extra = 0) {
      const d = TRAPS[t.kind], rx = x - t.x - 0.5, rz = z - t.z - 0.5;
      if (d.zone === 'tile') return hyp(rx, rz) < 0.6 + 0.7 * st.far + extra;
      if (d.zone === 'circle') return hyp(rx, rz) < d.range + st.far + extra && this.los(t.x + 0.5, t.z + 0.5, x, z);
      const [dx, dz] = DIRS[t.dir], along = rx * dx + rz * dz, side = Math.abs(rx * dz - rz * dx); return side < 0.55 + extra * 0.4 && along > -0.55 && along < this.reach(t, st) + 0.55;
    }
    zoneTiles(t) {
      const st = this.stats(t), d = TRAPS[t.kind], out = [];
      if (d.zone === 'line' || d.zone === 'lane') { const [dx, dz] = DIRS[t.dir], n = this.reach(t, st); for (let i = 0; i <= n; i++) out.push([t.x + dx * i, t.z + dz * i]); return out; }
      const r = Math.ceil((d.range || 0) + st.far); if (t.kind === 'spring') { const [dx, dz] = DIRS[t.dir]; for (let i = 0; i <= 3; i++) { out.push([t.x + dx * i, t.z + dz * i]); if (this.map.opaque[(t.z + dz * (i + 1)) * this.map.W + t.x + dx * (i + 1)]) break; } return out; }
      if (t.kind === 'spikes' && !st.far) return [[t.x, t.z]];
      const R = t.kind === 'spikes' ? 0.6 + 0.7 * st.far : (d.range || 0) + (d.zone === 'circle' ? st.far : 0);
      for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { const X = t.x + x, Z = t.z + z; if (hyp(x, z) <= R + 0.2 && X >= 0 && Z >= 0 && X < this.map.W && Z < this.map.H && this.map.t[Z * this.map.W + X] && this.los(t.x + 0.5, t.z + 0.5, X + 0.5, Z + 0.5)) out.push([X, Z]); }
      return out;
    }

    tickTrap(t, dt) {
      if (t.cd > 0) { t.cd -= dt; if (t.cd <= 0) { t.cd = 0; this.emit('ready', t); } }
      if (t.queued) { t.queued.t -= dt; if (t.queued.t <= 0) { const q = t.queued; t.queued = null; if (t.cd <= 0) this.fireTrap(t, q.depth, 0.5); } return; }
      if (t.cd > 0) return;
      const st = this.stats(t);
      if (st.charm || t.kind === 'mimic') for (const h of this.heroes) { // lure passers-by
        const r = Math.max(st.charm, t.kind === 'mimic' ? TRAPS.mimic.range + st.far : 0);
        if (h.lured[t.id] || h.cls === 'bard' || h.boss || h.detour || h.stun > 0 || h.frozen > 0 || hyp(h.x - t.x - 0.5, h.z - t.z - 0.5) > r || !this.los(h.x, h.z, t.x + 0.5, t.z + 0.5)) continue;
        h.lured[t.id] = 1; this.detour(h, { x: t.x, z: t.z, kind: 'lure' }); this.say(h, t.kind === 'mimic' ? 'Ooh, a chest!' : 'What a charming floor tile.');
      }
      let n = 0; for (const h of this.heroes) if (!h.air && this.inZone(t, st, h.x, h.z)) n++;
      if (!n) { t.wait = 0; return; }
      if (st.patient && n < 2 && this.heroes.length > 1) { t.wait = (t.wait || 0) + dt; if (t.wait < (TRAPS[t.kind].zone === 'tile' ? 0.22 : 0.9)) return; }
      this.fireTrap(t, 1, 0);
    }
    fireTrap(t, depth, extra) {
      const d = TRAPS[t.kind], st = this.stats(t), cx = t.x + 0.5, cz = t.z + 0.5, hit = this.heroes.filter((h) => !h.air && this.inZone(t, st, h.x, h.z, extra));
      if (depth > 1 && !hit.length && t.kind !== 'bin') return;
      t.wait = 0; t.cd = st.cd; t.fired = this.time; const crit = st.crit && this.rand() < st.crit; let dmg = st.dmg * (crit ? 2 : 1);
      if (st.tier >= 3 && this.rand() < 0.25) t.cd = 0.8;
      this.emit('fire', { t, crit });
      const H = (h, a, e = d.elem) => this.hurt(h, a, e, t, st);
      if (t.kind === 'spikes') hit.forEach((h) => H(h, dmg));
      if (t.kind === 'mimic') hit.slice(0, 1 + Math.round(st.far)).forEach((h) => { if (H(h, dmg)) h.stun = Math.max(h.stun, 1.1); });
      if (t.kind === 'flame') { hit.forEach((h) => { if (H(h, dmg)) h.burn = Math.max(h.burn, 2); }); for (const [x, z] of this.zoneTiles(t)) this.ignite(x + 0.5, z + 0.5, 0.7); }
      if (t.kind === 'shock') {
        const live = this.electrify(cx, cz, d.range + st.far), done = new Set(hit);
        let wet = 0; hit.forEach((h) => { const w = live.has(this.cell(h.x, h.z)); if (w) wet++; if (H(h, dmg * (w ? 2 : 1))) h.stun = Math.max(h.stun, w ? 0.9 : 0.4); });
        for (const h of this.heroes) if (!done.has(h) && live.has(this.cell(h.x, h.z))) { wet++; if (H(h, dmg * 2)) h.stun = Math.max(h.stun, 0.9); }
        if (wet) this.combo('wetfloor', cx, cz);
      }
      if (t.kind === 'frost') {
        let froze = 0; this.each(cx, cz, d.range + st.far, (c) => { if (this.mt[c] === M.water && this.ma[c] > 0.15) { this.mt[c] = M.ice; froze++; } if (this.fire[c] > 0) { this.fire[c] = 0; this.burning.delete(c); } }); if (froze > 12) this.combo('blackice', cx, cz); this.mver++;
        hit.forEach((h) => { const wet = this.messAt(h.x, h.z) === M.ice; if (H(h, dmg)) h.frozen = Math.max(h.frozen, (h.boss ? 0.8 : 1.7) + (wet ? 0.8 : 0)); });
      }
      if (t.kind === 'spring') { const [dx, dz] = DIRS[t.dir]; hit.forEach((h) => { const ice = this.messAt(h.x, h.z) === M.ice; if (H(h, dmg, 'push')) this.push(h, dx, dz, (h.boss ? 1.6 : 3) * (ice ? 2 : 1) + st.far, t, ice); }); }
      if (t.kind === 'bucket') {
        const a = Math.min(26, t.load.a), r = d.range + st.far * 0.5; if (a > 4) { this.splat(cx, cz, t.load.t, r, 0.95); t.load.a -= a; } const near = this.heroes.filter((h) => !h.air && hyp(h.x - cx, h.z - cz) < (a > 4 ? r : 0.65)); near.forEach((h) => { if (H(h, dmg)) { h.stun = Math.max(h.stun, 0.45); h.burn = t.load.t === M.water ? 0 : h.burn; } }); if (near.length > 1 && a > 4) this.combo('splash', cx, cz); this.emit('splash', { x: cx, z: cz, type: a > 4 ? t.load.t : 0 });
      }
      if (t.kind === 'bin') this.shots.push({ kind: 'bin', x: cx, z: cz, dx: DIRS[t.dir][0], dz: DIRS[t.dir][1], hits: new Set(), t, st, dmg, life: 3, carry: this.messAt(cx, cz) });
      if (hit.length && this.rand() < 0.3) this.think(t);
      if (st.net) { // wake neighbours
        const near = this.run.traps.filter((o) => o !== t && o.cd <= 0 && !o.queued && hyp(o.x - t.x, o.z - t.z) < 4.6).sort((a, b) => hyp(a.x - t.x, a.z - t.z) - hyp(b.x - t.x, b.z - t.z)).slice(0, st.net);
        for (const o of near) { o.queued = { t: 0.28, depth: depth + 1 }; this.emit('chain', { a: t, b: o }); }
      }
      if (depth >= 3) this.combo('assembly', cx, cz);
    }
    think(t) { const pool = DJ.THOUGHTS[this.iqTier(t)]; this.say(t, pool[(this.rand() * pool.length) | 0], 'trap'); }
    say(ref, str, cls) { const gap = cls ? 'trapSaid' : 'heroSaid'; if (this.time - (ref.saidT || -9) < 2.5 || this.time - (this[gap] || -9) < (cls ? 2.2 : ref.boss ? 0 : 1.5)) return; ref.saidT = this[gap] = this.time; this.emit('say', { ref, str, cls }); }
    combo(id, x, z) {
      const st = this.run.stats, first = !st.combos[id]; st.combos[id] = (st.combos[id] || 0) + 1;
      this.comboT = this.comboT || {}; if (this.time - (this.comboT[id] || -9) < (id === 'natural' ? 12 : 1.2)) return; this.comboT[id] = this.time;
      if (this.phase === 'raid') this.run.scrap += 1; this.emit('combo', { id, x, z, first });
    }

    /* ---------- heroes ---------- */
    spawn(p) {
      const c = CLASSES[p.cls], b = p.boss && BOSSES[p.boss], n = this.run.night, m = this.map;
      const mul = (0.74 + 0.2 * (n - 1) + 0.014 * (n - 1) * (n - 1)) * this.tier.hp * (p.mul || 1), hp = Math.round((b ? b.hp * (0.3 + 0.52 * mul) : c.hp * mul));
      const h = {
        id: this.run.uid++, cls: p.cls, boss: p.boss || null, name: b ? b.name : DJ.HERO_NAMES[(this.rand() * DJ.HERO_NAMES.length) | 0],
        x: m.entrance.cx + 0.5 + (this.rand() - 0.5) * 0.5, z: m.entrance.cz + 0.5 + (this.rand() - 0.5) * 0.5, hp, maxhp: hp, spd: (b ? b.spd : c.spd) * (0.94 + this.rand() * 0.12), dir: 0,
        ox: (this.rand() - 0.5) * 0.44, oz: (this.rand() - 0.5) * 0.44, wp: p.boss === 'speedrunner' ? this.route.length - 1 : 0, path: [], stun: 0.5, frozen: 0, burn: 0, admire: 0, slip: 0, shield: p.cls === 'knight', shieldT: 0,
        heal: 0, lured: {}, admired: 0, disarmCd: 0, lives: b ? b.lives || 1 : 1, laps: b ? b.laps || 1 : 1, saidT: -9, dot: 0, immune: null, flashCd: 4, hiss: 0,
      };
      this.repath(h); this.heroes.push(h); this.emit('spawn', h);
      if (b) { this.emit('boss', { h, b }); this.say(h, b.line); } else if (this.rand() < 0.3) this.say(h, DJ.HERO_IDLE[(this.rand() * DJ.HERO_IDLE.length) | 0]);
    }
    repath(h) { const g = h.detour || this.route[h.wp]; h.path = this.path(Math.floor(h.x), Math.floor(h.z), g.x, g.z); h.pi = 0; }
    detour(h, d) { h.detour = d; this.repath(h); }
    push(h, dx, dz, dist, t, ice) { if (ice) this.combo('curling', h.x, h.z); h.air = { dx, dz, left: dist, t }; h.detour = null; }
    hurt(h, dmg, elem, t, st) {
      if (h.gone) return false; const trap = !!t; if (trap && this.train === 1) { t.cd = 999; this.applyDamage(h, h.hp, elem, t); return true; }
      if (trap) {
        const dodge = (h.cls === 'rogue' && !h.boss ? 0.2 : 0) + 0.38 * this.wary; if (h.frozen <= 0 && h.stun <= 0 && this.rand() < dodge * (st.tier >= 1 ? 0.5 : 1)) { this.emit('text', { x: h.x, z: h.z, str: this.wary > 0.25 ? 'Saw it coming' : 'Dodged', cls: 'miss' }); return false; }
        if (h.shield && !st.stubborn) { h.shield = false; h.shieldT = 7; this.emit('text', { x: h.x, z: h.z, str: 'Blocked', cls: 'miss' }); this.emit('sfx', { n: 'block', x: h.x, z: h.z }); return false; }
        dmg *= 1 + (t.knows[h.cls] || 0) * 0.12 * (1 + this.pk('school'));
      }
      if (h.immune === elem) { this.emit('text', { x: h.x, z: h.z, str: 'Plot armour', cls: 'miss' }); return false; }
      const on = this.messAt(h.x, h.z), elemental = elem === 'fire' || elem === 'shock' || elem === 'frost' || elem === 'magic';
      if (this.run.intel === elem) dmg *= 0.6;
      if (elemental && this.heroes.some((o) => o !== h && o.cls === 'mage' && hyp(o.x - h.x, o.z - h.z) < 4)) dmg *= 0.7;
      if (on === M.jam && trap) dmg *= 1.25;
      if (elem === 'phys' && h.frozen > 0) { dmg *= 1.5 + 0.6 * this.pk('blackice'); h.frozen = 0; this.combo('shatter', h.x, h.z); this.emit('shatter', h); }
      if (h.boss === 'inspector') dmg *= 0.3 + 0.75 * this.clean;
      this.applyDamage(h, dmg, elem, t);
      if (trap && !h.gone && on === M.arcane && elem !== 'magic') { this.combo('echo', h.x, h.z); this.applyDamage(h, dmg * (this.pk('echo') ? 1 : 0.5), 'magic', t); }
      if (!h.gone && h.disarm) h.disarm = null;
      if (this.rand() < 0.6) this.splat(h.x + (this.rand() - 0.5) * 0.6, h.z + (this.rand() - 0.5) * 0.6, M.jam, 0.34 + dmg * 0.006, 0.85);
      return true;
    }
    applyDamage(h, dmg, elem, t) {
      h.hp -= dmg; h.lastElem = elem; h.hitT = this.time; this.hurtBy[elem] = (this.hurtBy[elem] || 0) + dmg; this.emit('hurt', { h, dmg, elem });
      if (h.hp <= 0 && !h.gone) this.eject(h, elem, t);
    }
    eject(h, elem, t) {
      if (h.lives > 1) { h.lives--; h.hp = h.maxhp; h.immune = elem; h.stun = 1.3; h.frozen = 0; h.burn = 0; this.emit('revive', h); this.say(h, 'The prophecy says no!'); this.emit('toast', { title: 'Plot armour', text: `Now immune to ${DJ.ELEMENTS[elem].name}. Try something else.` }); return; }
      h.gone = true; h.out = 'ejected'; this.res.ejected++;
      if (t) { t.kills++; const max = 5; t.knows[h.cls] = Math.min(max, (t.knows[h.cls] || 0) + 1); if (this.rand() < 0.5) this.say(t, DJ.TRAP_KILL[(this.rand() * DJ.TRAP_KILL.length) | 0], 'trap'); this.emit('learn', { t, cls: h.cls }); }
      const pit = elem === 'chute';
      if (!pit) { this.splat(h.x, h.z, M.jam, h.boss ? 1.7 : 1.05, 1); this.splat(h.x + (this.rand() - 0.5) * 1.6, h.z + (this.rand() - 0.5) * 1.6, CLASSES[h.cls].mess, h.boss ? 1.6 : 0.95, 0.95); }
      if (this.pk('glitterbomb')) for (const o of this.heroes) if (o !== h && !o.gone && hyp(o.x - h.x, o.z - h.z) < 1.8) this.applyDamage(o, 12 * this.pk('glitterbomb'), 'phys', t);
      const who = h.boss ? 'The ' + h.name.replace(/^The /, '') : h.name; let lx = h.x, lz = h.z;
      for (let i = 0; i < (h.boss ? 3 : 1); i++) this.dropLoot(lx, lz, this.makeLoot(h.cls === 'fan' ? 'bard' : h.cls, h.boss ? 2 + (i === 0) : 0, who));
      this.emit('eject', { h, elem });
    }
    leave(h) { // reached the vault
      const steal = Math.min(this.run.vault, h.boss ? BOSSES[h.boss].steal : 1); this.run.vault -= steal; this.res.stolen += steal; this.emit('steal', { h, steal });
      if (h.laps > 1) { h.laps--; h.x = this.map.entrance.cx + 0.5; h.z = this.map.entrance.cz + 0.5; h.stun = 0.6; this.repath(h); this.say(h, h.laps === 1 ? 'Last lap!' : 'New split!'); this.emit('warp', h); return; }
      h.gone = true; h.out = 'escaped'; if (h.boss || h.cls !== 'fan') { this.res.escaped++; } this.res.survivors.push(h); this.emit('escape', h);
    }
    tickHero(h, dt) {
      const m = this.map, on = this.messAt(h.x, h.z), c = this.cell(h.x, h.z);
      h.moving = false; h.slip -= dt; h.disarmCd -= dt;
      if (!h.shield && h.cls === 'knight') { h.shieldT -= dt; if (h.shieldT <= 0) h.shield = true; }
      // damage over time
      if (c >= 0 && this.fire[c] > 0) h.burn = Math.max(h.burn, 0.9); if (on === M.water) h.burn = 0;
      let dps = 0, de = 'fire'; if (h.burn > 0) { h.burn -= dt; dps = 9 * (1 + 0.3 * this.pk('accelerant')) * (1 + 0.05 * this.run.night); } else if (on === M.slime) { dps = 3.5 * (1 + 0.05 * this.run.night); de = 'goo'; }
      if (dps) { h.dot += dt; if (h.dot > 0.5) { h.dot = 0; if (h.immune !== de) { let d = dps * 0.5; if (this.run.intel === de) d *= 0.6; if (h.boss === 'inspector') d *= 0.3 + 0.75 * this.clean; this.applyDamage(h, d, de, null); if (h.gone) return; } } }
      // flying
      if (h.air) {
        const a = h.air, step = Math.min(a.left, 9 * dt), nx = h.x + a.dx * step, nz = h.z + a.dz * step;
        if (this.pitAt(nx, nz)) { h.x = nx; h.z = nz; if (!h.boss) { this.combo('chute', h.x, h.z); h.air = null; h.lives = 1; this.hurtBy.push = (this.hurtBy.push || 0) + h.hp; this.eject(h, 'chute', a.t); return; } this.applyDamage(h, 45, 'push', a.t); h.air = null; h.stun = 1; if (!h.gone) { const p = this.path(Math.floor(h.x), Math.floor(h.z), m.vault.cx, m.vault.cz)[0]; if (p) { h.x = p[0] + 0.5; h.z = p[1] + 0.5; } this.repath(h); } return; }
        if (this.solidAt(nx + a.dx * 0.25, nz + a.dz * 0.25)) { const f = a.left; h.air = null; h.stun = 0.8; this.combo('filed', h.x, h.z); this.emit('slam', h); this.applyDamage(h, 9 + 6 * f * (1 + 0.04 * this.run.night), 'push', a.t); if (!h.gone) this.repath(h); return; }
        h.x = nx; h.z = nz; a.left -= step; for (const o of this.heroes) if (o !== h && !o.air && !o.gone && !a.hit && hyp(o.x - h.x, o.z - h.z) < 0.45) { a.hit = 1; o.stun = Math.max(o.stun, 0.6); this.applyDamage(o, 8, 'push', a.t); }
        if (a.left <= 0.01) { h.air = null; h.stun = Math.max(h.stun, 0.35); this.repath(h); } return;
      }
      if (h.frozen > 0) { h.frozen -= dt; return; } if (h.stun > 0) { h.stun -= dt; return; }
      if (h.admire > 0) { h.admire -= dt; return; }
      // class habits
      if (h.cls === 'cleric' && !h.boss) { h.heal += dt; if (h.heal > 2.2) { h.heal = 0; const w = this.heroes.filter((o) => !o.gone && !o.boss && o.hp < o.maxhp && hyp(o.x - h.x, o.z - h.z) < 3.4).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0]; if (w) { w.hp = Math.min(w.maxhp, w.hp + 7 + this.run.night * 1.2); this.emit('heal', { h, w }); } } }
      if (h.boss === 'influencer') { h.flashCd -= dt; if (h.flashCd <= 0) { h.flashCd = 5; let n = 0; for (const t of this.run.traps) if (hyp(t.x + 0.5 - h.x, t.z + 0.5 - h.z) < 3 && !this.stats(t).stubborn) { t.cd = Math.max(t.cd, 3.5); n++; } this.emit('flash', h); if (n) this.say(h, 'Say cheese!'); } }
      if (h.boss === 'inspector' && on && !this.signed(h.x, h.z)) { h.hp = Math.min(h.maxhp, h.hp + dt * h.maxhp * 0.03); h.hiss -= dt; if (h.hiss <= 0) { h.hiss = 3; this.say(h, 'VIOLATION.'); this.emit('text', { x: h.x, z: h.z, str: 'Violation!', cls: 'bad' }); } }
      if (h.disarm) { h.disarm.t -= dt; if (h.disarm.t <= 0) { const t = h.disarm.trap; t.cd = Math.max(t.cd, this.stats(t).cd * 0.8); h.disarm = null; h.disarmCd = 6; this.emit('disarm', t); this.emit('text', { x: t.x + 0.5, z: t.z + 0.5, str: 'Disarmed', cls: 'bad' }); } return; }
      if (h.cls === 'rogue' && !h.boss && h.disarmCd <= 0 && on !== M.soot) for (const t of this.run.traps) { if (t.cd > 0 || t.kind === 'mimic' || hyp(t.x + 0.5 - h.x, t.z + 0.5 - h.z) > 1.25 || this.messAt(t.x + 0.5, t.z + 0.5) === M.soot || this.stats(t).stubborn) continue; h.disarm = { t: 1.15, trap: t }; h.dir = Math.atan2(t.z + 0.5 - h.z, t.x + 0.5 - h.x); this.say(h, 'Tripwire. Amateurs.'); return; }
      if (on === M.glitter && h.cls !== 'bard' && !h.boss && this.time > h.admired) { h.admire = 1.5; h.admired = this.time + 7; this.say(h, 'So... sparkly...'); return; }
      // floor loot is irresistible
      if (!h.detour && !h.boss) for (const l of this.loot) if (hyp(l.x - h.x, l.z - h.z) < 1.7 && this.los(h.x, h.z, l.x, l.z)) { this.detour(h, { x: Math.floor(l.x), z: Math.floor(l.z), kind: 'loot', ref: l }); break; }
      if (h.detour && h.detour.kind === 'loot' && !this.loot.includes(h.detour.ref)) { h.detour = null; this.repath(h); }
      // walk
      let spd = h.spd; if (h.cls === 'barbarian' && h.hp < h.maxhp / 2) spd *= 1.4; if (h.cls !== 'bard' && this.heroes.some((o) => o.cls === 'bard' && !o.boss && !o.gone && hyp(o.x - h.x, o.z - h.z) < 3)) spd *= 1.2;
      const heavy = h.boss === 'speedrunner' ? 0.6 : 1; if (on === M.slime) spd *= 0.48 * heavy; else if (on === M.oil) spd *= 0.65 * heavy; else if (on === M.water) spd *= 0.88;
      if (h.slip <= 0 && (on === M.ice || (on === M.water && this.pk('wet') && this.rand() < dt * 1.2) || (!on && this.pk('polish') && c >= 0 && this.shine[c] > 0.05 && this.rand() < dt * 0.8))) { h.slip = 2.6; h.stun = on === M.ice ? 0.9 : 0.7; h.air = { dx: Math.round(Math.cos(h.dir)), dz: 0, left: 0.8, t: null }; if (!h.air.dx) h.air.dz = Math.round(Math.sin(h.dir)) || 1; this.emit('slip', h); return; }
      if (h.pi >= h.path.length) return this.arrive(h);
      const last = h.pi === h.path.length - 1, p = h.path[h.pi], tx = p[0] + 0.5 + h.ox * (last ? 0.6 : 1), tz = p[1] + 0.5 + h.oz * (last ? 0.6 : 1), dx = tx - h.x, dz = tz - h.z, d = hyp(dx, dz), step = spd * dt;
      if (d < 0.12 || step >= d) { h.pi++; } if (d > 0.001) { const k = Math.min(1, step / d); h.x += dx * k; h.z += dz * k; const want = Math.atan2(dz, dx); let da = ((want - h.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI; h.dir += da * Math.min(1, dt * 9); }
      h.moving = true; h.trail = (h.trail || 0) + step; if (h.trail > 0.55) { h.trail = 0; if (h.hp < h.maxhp * 0.75) this.splat(h.x, h.z, M.jam, 0.3, 0.55); else if (this.rand() < 0.35) this.splat(h.x, h.z, M.soot, 0.24, 0.5); }
    }
    arrive(h) {
      if (h.detour) { const d = h.detour; h.detour = null; if (d.kind === 'loot') { const i = this.loot.indexOf(d.ref); if (i >= 0) { this.loot.splice(i, 1); h.stun = 0.9; this.say(h, 'Finders keepers.'); this.emit('lootgone', d.ref); } } else h.stun = 0.9; this.repath(h); return; }
      const w = this.route[h.wp]; if (w.vault) return this.leave(h);
      h.wp++; h.stun = w.chest ? 1.4 : 0.3; if (w.chest) this.emit('chest', { x: w.x, z: w.z }); this.repath(h);
    }

    /* ---------- vision and suspicion ---------- */
    sight(h) { let r = h.cls === 'ranger' ? 6.4 : h.boss ? 5 : 3.8; if (this.has('blackout')) r *= 0.6; if (this.messAt(h.x, h.z) === M.soot) r *= 0.5; return r; }
    sees(h, x, z) {
      if (h.gone || h.frozen > 0 || h.stun > 0 || h.admire > 0 || h.air) return false; const dx = x - h.x, dz = z - h.z, d = hyp(dx, dz); if (d > this.sight(h)) return false;
      if (d > 0.6) { const a = Math.abs(((Math.atan2(dz, dx) - h.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (a > 0.68) return false; } return this.los(h.x, h.z, x, z);
    }
    suspicion(dt) {
      const j = this.j, hidden = this.run.janitor === 'flint' && j.still > 0.35; let seen = 0, who = null; this.watch = 0;
      if (!hidden && j.stun <= 0) for (const h of this.heroes) if (this.sees(h, j.x, j.z)) { seen++; h.watching = true; if (!who || h.boss) who = h; } else h.watching = false;
      this.watch = seen; let rate = -9;
      if (seen) { rate = { mop: -14, idle: j.still > 1.5 ? 5 : 0, walk: 0, slop: 62, rearm: 58, loot: 40, dash: 34 }[j.act] ?? 0; if (rate > 0) { rate *= (this.run.janitor === 'mort' ? 0.75 : 1) * Math.pow(0.6, this.pk('hush')) * (this.heroes.some((h) => h.boss === 'influencer') ? 2 : 1) * (1 + 0.15 * (seen - 1)); if (this.rand() < dt * 1.2) this.say(who, DJ.HERO_SUS[(this.rand() * DJ.HERO_SUS.length) | 0]); } }
      if (seen && j.act === 'mop') { j.tip = (j.tip || 0) + dt; if (j.tip > 1.6) { j.tip = 0; const n = 1 + this.pk('tips'); this.run.scrap += n; this.res.tips += n; this.run.stats.tips += n; this.combo('natural', j.x, j.z); this.emit('tip', { h: who, n }); this.say(who, DJ.HERO_SEES[(this.rand() * DJ.HERO_SEES.length) | 0]); } }
      j.sus = clamp(j.sus + rate * dt, 0, 100);
      if (this.train === 1) j.sus = Math.min(j.sus, 80); if (j.sus >= 100) { j.sus = 30; j.stun = 2.6; j.act = 'idle'; this.res.busted++; const lost = this.run.sack.splice(-2, 2); this.run.scrap = Math.max(0, this.run.scrap - 5); this.say(who || this.heroes[0], DJ.HERO_BUST[(this.rand() * 2) | 0]); this.emit('busted', { lost, who }); }
    }

    /* ---------- the janitor ---------- */
    moveBody(o, dx, dz, r) { if (!this.solidAt(o.x + dx + Math.sign(dx) * r, o.z - r * 0.8) && !this.solidAt(o.x + dx + Math.sign(dx) * r, o.z + r * 0.8)) o.x += dx; if (!this.solidAt(o.x - r * 0.8, o.z + dz + Math.sign(dz) * r) && !this.solidAt(o.x + r * 0.8, o.z + dz + Math.sign(dz) * r)) o.z += dz; }
    nearUse() { // what the Use button would do right now
      const j = this.j; let best = null, bd = 1.25;
      for (const s of this.stations) { const d = hyp(s.x - j.x, s.z - j.z); if (d < bd) { bd = d; best = { station: s, label: s.label, hold: s.hold }; } }
      for (const t of this.run.traps) if (t.cd > 0.6 && this.phase === 'raid') { const d = hyp(t.x + 0.5 - j.x, t.z + 0.5 - j.z); if (d < bd) { bd = d; best = { trap: t, label: `Reset ${t.name}`, hold: this.run.janitor === 'flint' ? 0.5 : 1 }; } }
      return best;
    }
    slop() {
      const j = this.j; if (j.stun > 0 || j.amt < 3) return false; const fx = Math.cos(j.dir), fz = Math.sin(j.dir); let d = 1.25; while (d > 0.3 && this.map.opaque[Math.floor(j.z + fz * d) * this.map.W + Math.floor(j.x + fx * d)]) d -= 0.2;
      const x = j.x + fx * d, z = j.z + fz * d; let type = 0; for (const k in j.bucket) if (!type || j.bucket[k] > j.bucket[type]) type = +k;
      const want = Math.min(38, j.bucket[type]); let used = want;
      const tb = this.run.traps.find((t) => t.kind === 'bucket' && hyp(t.x + 0.5 - x, t.z + 0.5 - z) < 1.05);
      if (tb && (tb.load.t !== type || tb.load.a < 50)) { tb.load = { t: type, a: Math.min(78, (tb.load.t === type ? tb.load.a : 0) + want) }; this.emit('text', { x: tb.x + 0.5, z: tb.z + 0.5, str: `Loaded: ${MESS[type].name}`, cls: 'good' }); }
      else if (this.map.pits.some(([a, b]) => hyp(a + 0.5 - x, b + 0.5 - z) < 0.85)) { const c = this.chores && this.chores.find((q) => q.kind === 'kevin' && !q.done); if (c && want > 14 && this.phase === 'shift') { this.finishChore(c); this.emit('toast', { title: 'Kevin is fed', text: 'Something in the pit burped and threw this up.' }); } }
      else this.splat(x, z, type, 0.55 + 0.4 * Math.min(1, want / 30), 1);
      j.bucket[type] -= used; if (j.bucket[type] < 0.5) delete j.bucket[type]; j.amt = 0; for (const k in j.bucket) j.amt += j.bucket[k];
      j.act = 'slop'; j.actT = 0.7; this.emit('slop', { x, z, type }); return true;
    }
    tickJanitor(dt, inp) {
      const j = this.j, run = this.run, M_ = this.map; j.dashCd -= dt; j.actT -= dt; j.mopping = false;
      if (j.stun > 0) { j.stun -= dt; j.moving = false; j.useT = 0; return; }
      const on = this.messAt(j.x, j.z), ooze = run.janitor === 'ooze'; let mag = hyp(inp.mx, inp.mz), mx = inp.mx, mz = inp.mz; if (mag > 1) { mx /= mag; mz /= mag; mag = 1; }
      let sp = 3.5 * (1 + 0.12 * this.pk('boots')) * (run.janitor === 'grubb' ? 1.15 : ooze ? 0.88 : 1) * (inp.mop ? 0.84 : 1); if (on === M.slime && !this.pk('boots') && !ooze) sp *= 0.7;
      if (inp.dash && j.dashCd <= 0 && mag > 0.1) { j.dash = 0.17; j.dashCd = 1.1; j.act = 'dash'; j.actT = 0.4; j.shoved = 0; this.emit('dash', j); }
      if (j.dash > 0) { j.dash -= dt; sp *= 2.9; if (this.pk('shove') && !j.shoved && this.phase === 'raid') for (const h of this.heroes) if (!h.air && !h.gone && hyp(h.x - j.x, h.z - j.z) < 0.75) { j.shoved = 1; const ax = Math.abs(mx) > Math.abs(mz); this.push(h, ax ? Math.sign(mx) : 0, ax ? 0 : Math.sign(mz), h.boss ? 1 : 2, null, this.messAt(h.x, h.z) === M.ice); this.emit('sfx', { n: 'shove', x: h.x, z: h.z }); } }
      const tvx = mx * sp, tvz = mz * sp, k = 1 - Math.exp(-dt * (on === M.ice ? 4 : 16)); j.vx += (tvx - j.vx) * k; j.vz += (tvz - j.vz) * k;
      if (hyp(j.vx, j.vz) > 0.05) this.moveBody(j, j.vx * dt, j.vz * dt, 0.25); j.moving = mag > 0.1; j.still = j.moving || inp.mop ? 0 : j.still + dt; if (j.moving) j.walked = (j.walked || 0) + sp * dt;
      if (mag > 0.1) { const w = Math.atan2(mz, mx); const da = ((w - j.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI; j.dir += da * Math.min(1, dt * 14); }
      if (ooze) this.mopAt(j.x, j.z, 0.42, 4.2, dt, true);
      if (inp.mop) {
        if (!inp.mx && !inp.mz) { let bd = 1e9, bx = 0, bz = 0; this.each(j.x, j.z, 1.05, (c) => { if (this.ma[c] < 0.1) return; const dx = ((c % this.GW) + 0.5) / S - j.x, dz = (((c / this.GW) | 0) + 0.5) / S - j.z, d = Math.abs(hyp(dx, dz) - 0.5); if (d < bd) { bd = d; bx = dx; bz = dz; } }); if (bd < 1e9 && hyp(bx, bz) > 0.2) { let a = Math.atan2(bz, bx) - j.dir; a = Math.atan2(Math.sin(a), Math.cos(a)); j.dir += a * Math.min(1, dt * 9); } } // standing still, the mop finds the nearest mess
        this.mopAt(j.x, j.z, 0.34, 3.6, dt, true);
        j.mopping = true; j.mopT += dt; const s = Math.sin(j.mopT * 10) * 0.34, f = 0.52, fx = Math.cos(j.dir), fz = Math.sin(j.dir); j.mx = j.x + fx * f - fz * s; j.mz = j.z + fz * f + fx * s;
        const ty = this.mopAt(j.mx, j.mz, 0.42 * (1 + 0.35 * this.pk('mop')), 6.4, dt, true); j.mopHit = ty; if (j.actT <= 0) j.act = 'mop';
        for (const r of this.rats) if (hyp(r.x - j.mx, r.z - j.mz) < 0.8) this.scare(r);
      } else if (j.actT <= 0) j.act = j.moving ? 'walk' : 'idle';
      if (inp.slop) this.slop();
      const u = this.nearUse(); j.near = u;
      if (inp.use && u) { j.useT += dt; if (u.trap) { j.act = 'rearm'; j.actT = 0.25; } if (j.useT >= u.hold) { j.useT = 0; this.finishUse(u); } } else j.useT = 0;
      // drains
      if (j.amt > 0) for (const [x, z] of M_.drains) if (hyp(x + 0.5 - j.x, z + 0.5 - j.z) < 0.85) { const rate = Math.min(j.amt, dt * 110), f = 1 - rate / j.amt; for (const q in j.bucket) { j.bucket[q] *= f; } j.amt -= rate; j.drained = (j.drained || 0) + rate; const per = this.pk('compost') ? 18 : 55; if (j.drained > per) { j.drained -= per; run.scrap++; this.emit('text', { x: j.x, z: j.z, str: '+1', cls: 'scrap' }); } if (j.amt < 0.6) { j.amt = 0; j.bucket = {}; this.emit('sfx', { n: 'drained' }); } this.emit('drain', { x: x + 0.5, z: z + 0.5 }); break; }
      // pockets
      for (let i = this.loot.length - 1; i >= 0; i--) { const l = this.loot[i]; if (l.t > 0.5 && hyp(l.x - j.x, l.z - j.z) < 0.6) { if (run.sack.length >= this.sackMax) { if (this.time - (this.sackT || -9) > 3) { this.sackT = this.time; this.emit('toast', { title: 'Pockets full', text: 'Open Plans to grind loot or feed it to a trap.' }); } break; } this.loot.splice(i, 1); run.sack.push({ id: l.id, cls: l.cls, q: l.q, name: l.name }); if (this.phase === 'raid') { j.act = 'loot'; j.actT = 0.5; } this.emit('pickup', l); } }
    }
    finishUse(u) {
      if (u.trap) { u.trap.cd = 0; if (this.train === 1) for (const q of this.queue) if (q.t > 1e6) q.t = this.raidT + 1.6; this.emit('rearm', u.trap); this.emit('ready', u.trap); return; }
      const s = u.station, c = s.chore; this.stations.splice(this.stations.indexOf(s), 1);
      if (s.kind === 'pipe') { this.emit('toast', { title: 'Valve fixed', text: '+5 scrap. The puddle is still yours to deal with.' }); this.run.scrap += 5; this.emit('sfx', { n: 'chore' }); return; }
      if (s.torch) { s.torch.lit = true; this.emit('torches'); }
      if (s.kind === 'parcel' && s.stage === 0) { const v = this.map.vault; this.stations.push({ kind: 'parcel', stage: 1, x: v.cx - 0.5, z: v.cz + 0.5, hold: 0.4, t: 0, label: 'Deliver parcel', chore: c }); }
      c.n++; this.emit('sfx', { n: 'tick' }); if (c.n >= c.need) this.finishChore(c);
    }

    /* ---------- small creatures ---------- */
    spawnRat(delay) { const r = this.map.rooms[(this.rand() * this.map.rooms.length) | 0]; this.rats.push({ x: r.x0 + 0.5, z: r.z0 + 4.5, hx: r.x0 + 0.5, hz: r.z0 + 4.5, delay, dir: 0, carry: null, flee: 0 }); }
    scare(r) { if (r.delay > 0 || r.flee) return; r.flee = 1; if (r.carry) { this.dropLoot(r.x, r.z, r.carry); r.carry = null; } this.run.scrap += 2; this.emit('text', { x: r.x, z: r.z, str: '+2', cls: 'scrap' }); this.emit('sfx', { n: 'squeak', x: r.x, z: r.z }); }
    tickRat(r, dt) {
      if (r.delay > 0) { r.delay -= dt; return; } if (hyp(r.x - this.j.x, r.z - this.j.z) < 0.9) this.scare(r);
      let g; if (r.flee || r.carry) g = [r.hx, r.hz]; else { let b = null, bd = 99; for (const l of this.loot) { const d = hyp(l.x - r.x, l.z - r.z); if (d < bd) { bd = d; b = l; } } if (!b) { g = [r.hx, r.hz]; } else { g = [b.x, b.z]; if (bd < 0.35) { this.loot.splice(this.loot.indexOf(b), 1); r.carry = { id: b.id, cls: b.cls, q: b.q, name: b.name }; this.emit('lootgone', b); this.emit('sfx', { n: 'squeak', x: r.x, z: r.z }); } } }
      const gx = Math.floor(g[0]), gz = Math.floor(g[1]), tx = Math.floor(r.x), tz = Math.floor(r.z); let ax = g[0], az = g[1]; if (gx !== tx || gz !== tz) { const p = this.path(tx, tz, gx, gz)[0]; if (p) { ax = p[0] + 0.5; az = p[1] + 0.5; } }
      const d = hyp(ax - r.x, az - r.z), s = (r.flee ? 4.2 : r.carry ? 1.9 : 1.6) * dt; if (d > 0.02) { r.x += ((ax - r.x) / d) * Math.min(d, s); r.z += ((az - r.z) / d) * Math.min(d, s); r.dir = Math.atan2(az - r.z, ax - r.x); }
      if ((r.flee || r.carry) && hyp(r.x - r.hx, r.z - r.hz) < 0.2) { if (r.carry) this.emit('toast', { title: 'Rat got away', text: `${r.carry.name} now belongs to the rats.` }); r.dead = true; }
    }
    tickMoplet(p, dt) {
      p.think -= dt; const m = this.map; if (p.tile < 0 || p.think <= 0) { p.think = 2.5; let b = -1, bd = 1e9; for (let k = 0; k < m.N; k++) if (this.dirty[k] && !m.solid[k]) { const x = k % m.W, z = (k / m.W) | 0; if (this.signed(x + 0.5, z + 0.5)) continue; const d = hyp(x + 0.5 - p.x, z + 0.5 - p.z); if (d < bd) { bd = d; b = k; } } p.tile = b; }
      if (p.tile < 0) return; const gx = p.tile % m.W, gz = (p.tile / m.W) | 0, tx = Math.floor(p.x), tz = Math.floor(p.z); let ax = gx + 0.5 + Math.sin(this.time * 5) * 0.35, az = gz + 0.5 + Math.cos(this.time * 3.7) * 0.35;
      if (gx !== tx || gz !== tz) { const q = this.path(tx, tz, gx, gz)[0]; if (q) { ax = q[0] + 0.5; az = q[1] + 0.5; } } const d = hyp(ax - p.x, az - p.z), s = 1.9 * dt; if (d > 0.02) { p.x += ((ax - p.x) / d) * Math.min(d, s); p.z += ((az - p.z) / d) * Math.min(d, s); p.dir = Math.atan2(az - p.z, ax - p.x); }
      this.mopAt(p.x, p.z, 0.36, 2.6, dt, false); if (!this.dirty[p.tile]) p.tile = -1;
    }
    tickShot(s, dt) {
      s.life -= dt; const n = 6.5 * dt; s.x += s.dx * n; s.z += s.dz * n; if (s.carry && this.rand() < 0.5) this.splat(s.x, s.z, s.carry, 0.3, 0.7);
      for (const h of this.heroes) if (!s.hits.has(h) && !h.gone && hyp(h.x - s.x, h.z - s.z) < 0.68 + 0.15 * s.st.far) { s.hits.add(h); if (this.hurt(h, s.dmg, 'phys', s.t, s.st)) h.stun = Math.max(h.stun, 0.7); if (s.hits.size === 3) this.combo('binday', s.x, s.z); }
      if (this.map.opaque[Math.floor(s.z + s.dz * 0.4) * this.map.W + Math.floor(s.x + s.dx * 0.4)] || s.life <= 0) { s.dead = true; this.emit('crash', s); }
    }

    /* ---------- main step ---------- */
    update(dt, inp) {
      if (this.phase === 'done') return; this.time += dt; this.streakT -= dt; if (this.streakT <= 0) this.streak = 0;
      this.tickJanitor(dt, inp); if (this.phase === 'done') return;
      for (const l of this.loot) l.t += dt;
      this.acc = (this.acc || 0) + dt; if (this.acc > 0.1) { this.acc = 0; this.tickFire(); this.tickMess(); for (const s of this.stations) if (s.kind === 'pipe' && this.rand() < 0.35) this.splat(s.x + (this.rand() - 0.5) * 1.6, s.z + (this.rand() - 0.5) * 1.6, M.water, 0.5, 0.6); }
      this.acc2 = (this.acc2 || 0) + dt; if (this.acc2 > 0.2) { this.acc2 = 0; this.recount(); }
      for (const p of this.moplets) this.tickMoplet(p, dt);
      if (this.rats.length) { for (const r of this.rats) this.tickRat(r, dt); this.rats = this.rats.filter((r) => !r.dead); }
      if (this.phase === 'shift') { if (this.clock > 0) { this.clock -= dt; if (this.clock <= 0) { this.clock = 0; this.ringBell(); } } return; }
      this.raidT += dt; while (this.queue.length && this.queue[0].t <= this.raidT) this.spawn(this.queue.shift());
      for (const h of this.heroes) if (!h.gone) this.tickHero(h, dt);
      this.heroes = this.heroes.filter((h) => !h.gone);
      for (const t of this.run.traps) this.tickTrap(t, dt);
      for (const s of this.shots) this.tickShot(s, dt); this.shots = this.shots.filter((s) => !s.dead); this.heroes = this.heroes.filter((h) => !h.gone);
      this.suspicion(dt);
      if (!this.heroes.length && !this.queue.length && !this.shots.length) { this.endT = (this.endT || 0) + dt; if (this.endT > 1.2) { this.endT = 0; this.endRaid(); } } else this.endT = 0;
      if (this.run.vault <= 0 && this.phase === 'raid') this.endRaid();
    }
  }
  DJ.Sim = Sim;
})();
