/* A simple stand-in player. Drives the title-screen diorama and the balance test. */
(function () {
  const DJ = globalThis.DJ, hyp = Math.hypot;
  DJ.Bot = class {
    constructor(sim, skill = 1) { this.s = sim; this.skill = skill; this.think = 0; this.goal = null; }
    steer(gx, gz) {
      const s = this.s, j = s.j, tx = Math.floor(j.x), tz = Math.floor(j.z), X = Math.floor(gx), Z = Math.floor(gz); let ax = gx, az = gz;
      if (X !== tx || Z !== tz) { const p = s.path(tx, tz, X, Z)[0]; if (p) { ax = p[0] + 0.5; az = p[1] + 0.5; } }
      const dx = ax - j.x, dz = az - j.z, d = hyp(dx, dz) || 1; return [dx / d * Math.min(1, d * 6), dz / d * Math.min(1, d * 6)];
    }
    dirtiest() {
      const s = this.s, m = s.map; let b = null, bs = -1;
      for (let k = 0; k < m.N; k++) { if (m.t[k] !== 1 || m.solid[k]) continue; const x = k % m.W, z = (k / m.W) | 0; if (s.signed(x + 0.5, z + 0.5)) continue; const q = s.tileMess(x, z); if (q < 0.9) continue; const d = s.field(Math.floor(s.j.x), Math.floor(s.j.z))[k], sc = q / (1.5 + d * d * 0.35); if (sc > bs) { bs = sc; b = [x + 0.5, z + 0.5]; } }
      return b;
    }
    input(dt) {
      const s = this.s, j = s.j, o = { mx: 0, mz: 0, mop: false, slop: false, use: false, dash: false }; this.think -= dt;
      if (s.phase === 'raid') {
        const t = s.run.traps.filter((t) => t.cd > 2.5).sort((a, b) => hyp(a.x - j.x, a.z - j.z) - hyp(b.x - j.x, b.z - j.z))[0]; const near = j.near && j.near.trap;
        if (near && s.watch === 0) { o.use = true; return o; }
        if (s.watch > 0) { o.mop = true; } if (t && this.skill > 0.4) { [o.mx, o.mz] = this.steer(t.x + 0.5, t.z + 0.5); return o; }
        o.mop = true; const g = this.dirtiest(); if (g) [o.mx, o.mz] = this.steer(g[0], g[1]); return o;
      }
      if (j.amt > s.bucketMax * 0.92) this.draining = true; if (j.amt < 1) this.draining = false;
      if (this.draining) { const d = s.map.drains.slice().sort((a, b) => hyp(a[0] - j.x, a[1] - j.z) - hyp(b[0] - j.x, b[1] - j.z))[0]; if (d) { [o.mx, o.mz] = this.steer(d[0] + 0.5, d[1] + 0.5); return o; } }
      if (s.loot.length && s.run.sack.length < s.sackMax) { const l = s.loot.slice().sort((a, b) => hyp(a.x - j.x, a.z - j.z) - hyp(b.x - j.x, b.z - j.z))[0]; if (hyp(l.x - j.x, l.z - j.z) < 4) { [o.mx, o.mz] = this.steer(l.x, l.z); o.mop = true; return o; } }
      if (j.near && j.near.station) { o.use = true; return o; }
      if (this.think <= 0 || !this.goal) { this.goal = this.dirtiest(); this.think = 0.5; }
      if (this.goal) { [o.mx, o.mz] = this.steer(this.goal[0] + Math.sin(s.time * 7) * 0.3, this.goal[1] + Math.cos(s.time * 5) * 0.3); o.mop = true; }
      else if (s.loot.length) { [o.mx, o.mz] = this.steer(s.loot[0].x, s.loot[0].z); }
      return o;
    }
    // spend everything on traps along tonight's footprints
    build() {
      const s = this.s, run = s.run, n = s.routeTiles.length, r = s.rand; const dirAt = (i) => { const a = s.routeTiles[i], b = s.routeTiles[Math.min(n - 1, i + 1)]; return Math.max(0, DJ.DIRS.findIndex(([x, z]) => x === b[0] - a[0] && z === b[1] - a[1])); };
      for (const t of run.traps.slice()) if (!s.routeTiles.some(([x, z]) => hyp(x - t.x, z - t.z) < 1.5)) s.store(t);
      const spot = (kind) => { for (let k = 0; k < 40; k++) { const i = 2 + ((r() * (n - 4)) | 0), [x, z] = s.routeTiles[i]; if (!s.canPlace(x, z)) continue; let d = dirAt(i); if (kind === 'spring') { d = (d + 1 + 2 * ((r() * 2) | 0)) % 4; for (let q = 0; q < 4; q++) if (s.pitAt(x + DJ.DIRS[q][0] + 0.5, z + DJ.DIRS[q][1] + 0.5)) d = q; } return [x, z, d]; } return null; };
      while (run.store.length) { const p = spot(run.store[0].kind); if (!p || !s.unstore(0, ...p)) break; }
      for (let i = run.sack.length - 1; i >= 0; i--) { const it = run.sack[i], t = run.traps.filter((t) => t.brains.length < 3)[0]; if (t && (it.q > 1 || run.traps.length > 4)) s.install(t, i); }
      const need = () => Math.min(...run.prints.map((k) => s.cost(k)));
      while (run.sack.length) s.grind(0);
      for (let g = 0; g < 30 && run.scrap >= need() && run.traps.length < 14; g++) { const k = run.prints[(r() * run.prints.length) | 0]; if (s.cost(k) > run.scrap) continue; const p = spot(k); if (p) s.buy(k, ...p); }
      while (run.traps.some((t) => t.brains.length < 3) && run.scrap > 60) { const it = s.buyBox(); if (!it) break; s.install(run.traps.find((t) => t.brains.length < 3), run.sack.length - 1); }
      run.signs = []; for (let i = 0; i < run.signMax; i++) { const t = s.routeTiles[(r() * n) | 0]; run.signs.push({ x: t[0], z: t[1] }); }
    }
  };
})();
