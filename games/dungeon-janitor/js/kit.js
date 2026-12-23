/* Dungeon Janitor: loads the packed KayKit models, recolours them, and runs the shared skeleton. */
(function () {
  const DJ = globalThis.DJ, T = globalThis.THREE; if (!T || !DJ.CAST) return;
  const raw = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const open = (o) => { const r = { dir: o.dir, p: new Int16Array(raw(o.p)), n: new Int8Array(raw(o.n)), c: new Uint8Array(raw(o.c)), i: new Uint16Array(raw(o.i)) }; if (o.j) { r.j = new Uint8Array(raw(o.j)); r.w = new Uint8Array(raw(o.w)); } return r; };
  const CAST = open(DJ.CAST), PROPS = open(DJ.PROPS), RIG = DJ.CAST.rig, CLIPS = DJ.CAST.clips, ANIM = new Int16Array(raw(DJ.CAST.anim)); for (const k of ['p', 'n', 'c', 'i', 'j', 'w', 'anim']) { delete DJ.CAST[k]; delete DJ.PROPS[k]; }
  const SRGB = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; SRGB[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }

  /* ---------- colour rules ---------- */
  const hsl = (r, g, b) => { const x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
  const rgb = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
  const IS = {
    all: () => true, eye: (h, s, l) => l < 0.16, green: (h, s, l) => h > 125 && h < 192 && s > 0.2 && l > 0.12, purple: (h, s) => h > 225 && h < 280 && s > 0.15, blue: (h, s, l) => h > 190 && h < 226 && s > 0.17 && l > 0.16, pink: (h, s) => h > 312 && h < 346 && s > 0.3,
    red: (h, s) => (h > 340 || h < 13) && s > 0.5, orange: (h, s, l) => h > 12 && h < 32 && s > 0.54 && l < 0.64, leather: (h, s, l) => h > 5 && h < 33 && s > 0.17 && s < 0.54 && l < 0.6, skin: (h, s, l) => h > 14 && h < 36 && s > 0.3 && l >= 0.6, grey: (h, s, l) => s < 0.16 && l > 0.2, pale: (h, s, l) => s < 0.26 && l > 0.72, dark: (h, s, l) => l < 0.24, fur: (h, s, l) => s < 0.2 && l > 0.2 && l < 0.44, bone: (h, s, l) => h > 14 && h < 40 && l > 0.3, wood: (h, s, l) => h > 5 && h < 33 && s > 0.17, cap: (h, s, l) => s < 0.22 && l < 0.385, stone: (h, s, l) => s < 0.22 && l >= 0.385, gem: (h, s, l) => h > 58 && h < 195 && s > 0.25, cloth: (h, s) => (h > 335 || h < 14) && s > 0.5, earth: (h, s, l) => h < 40 && s > 0.075 && l < 0.45, gold: (h, s, l) => h > 14 && h < 52 && s > 0.7 && l < 0.75,
  };
  // rules: [predicate, '#target', option]; option < 0 is metal, > 0 is glow
  function paint(c, rules) {
    const n = c.length / 4, out = new Float32Array(n * 4), done = new Uint8Array(n), H = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = hsl(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255); H.set(v, i * 3); out[i * 4] = SRGB[c[i * 4]]; out[i * 4 + 1] = SRGB[c[i * 4 + 1]]; out[i * 4 + 2] = SRGB[c[i * 4 + 2]]; out[i * 4 + 3] = c[i * 4 + 3] / 64; }
    for (const [k, to, opt] of rules || []) { const f = IS[k]; let m = 0, q = 0; const hit = []; for (let i = 0; i < n; i++) if (!done[i] && f(H[i * 3], H[i * 3 + 1], H[i * 3 + 2])) { hit.push(i); m += H[i * 3 + 2]; q++; } if (!q) continue; m /= q; const t = to && hsl(...[1, 3, 5].map((a) => parseInt(to.slice(a, a + 2), 16) / 255));
      for (const i of hit) { done[i] = 1; if (t) { const e = H[i * 3 + 2] / m, l = Math.max(0.02, Math.min(0.97, t[2] * (0.62 + 0.38 * e))), v = rgb(t[0] + (e - 1) * 14, t[1], l); for (let a = 0; a < 3; a++) out[i * 4 + a] = v[a] <= 0.04045 ? v[a] / 12.92 : ((v[a] + 0.055) / 1.055) ** 2.4; } if (opt !== undefined) out[i * 4 + 3] = opt; } }
    return out;
  }

  /* ---------- geometry ---------- */
  // keep: only triangles whose colours pass a test, to lift weeds or rocks off their floor tile
  function get(src, name, rules, keep) {
    const e = src.dir[name]; if (!e) throw new Error('No model called ' + name); const [v, n, i0, m] = e, p = new Float32Array(n * 3), q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { p[i] = src.p[v * 3 + i] / 4096; q[i] = src.n[v * 3 + i] / 127; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('tint', new T.BufferAttribute(paint(src.c.subarray(v * 4, (v + n) * 4), rules), 4)); let ix = src.i.slice(i0, i0 + m); if (keep) { const ok = Array.from({ length: n }, (_, i) => IS[keep](...hsl(src.c[(v + i) * 4] / 255, src.c[(v + i) * 4 + 1] / 255, src.c[(v + i) * 4 + 2] / 255))), l = []; for (let i = 0; i < m; i += 3) if (ok[ix[i]] && ok[ix[i + 1]] && ok[ix[i + 2]]) l.push(ix[i], ix[i + 1], ix[i + 2]); ix = new Uint16Array(l); } g.setIndex(new T.BufferAttribute(ix, 1));
    if (src.j) { g.setAttribute('skinIndex', new T.BufferAttribute(src.j.slice(v * 4, (v + n) * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(src.w.slice(v * 4, (v + n) * 4), 4, true)); } return g;
  }
  // every piece gets an id; the renderer inks a line wherever two ids meet. Tiny pieces share their neighbour's id, so small details stay clean
  let NEXT = 20; const fresh = () => (NEXT = NEXT > 880 ? 20 : NEXT + 1);
  function merge(list) { // any mix of indexed and plain pieces that carry position, normal and tint
    let n = 0, m = 0, sk = false; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; if (g.attributes.skinIndex) sk = true; }
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), t = new Float32Array(n * 4), id = new Float32Array(n), ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m), j = sk && new Uint8Array(n * 4), w = sk && new Uint8Array(n * 4); let o = 0, k = 0, host = 0;
    for (const g of list) { const a = g.attributes, c = a.position.count; p.set(a.position.array, o * 3); q.set(a.normal.array, o * 3); t.set(a.tint.array, o * 4); if (a.oid) id.set(a.oid.array, o); else { g.computeBoundingSphere(); const big = g.boundingSphere.radius > (sk ? 0.2 : 0.075) || !host; if (big) host = fresh(); id.fill(host, o, o + c); } if (sk && a.skinIndex) { j.set(a.skinIndex.array, o * 4); w.set(a.skinWeight.array, o * 4); } if (g.index) { const I = g.index.array || g.index; for (let i = 0; i < I.length; i++) ix[k++] = I[i] + o; } else for (let i = 0; i < c; i++) ix[k++] = i + o; o += c; }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(q, 3)); r.setAttribute('tint', new T.BufferAttribute(t, 4)); r.setAttribute('oid', new T.BufferAttribute(id, 1)); r.setIndex(new T.BufferAttribute(ix, 1)); if (sk) { r.setAttribute('skinIndex', new T.BufferAttribute(j, 4)); r.setAttribute('skinWeight', new T.BufferAttribute(w, 4, true)); } return r;
  }
  const solid = (list, id = fresh()) => { const g = merge(list); g.attributes.oid.array.fill(id); return g; }; // one id for all: lines only around the outside
  const B = Object.fromEntries(RIG.bones.map((n, i) => [n, i])), NB = RIG.bones.length, IBM = RIG.ibm.map((a) => new T.Matrix4().fromArray(a)), BIND = IBM.map((m) => m.clone().invert());
  // fix a home-made piece, given in the bone's own space, to that bone
  const pin = (bone, g) => { const b = B[bone], c = g.index ? g.toNonIndexed() : g.clone(), n = c.attributes.position.count, j = new Uint8Array(n * 4), w = new Uint8Array(n * 4); c.applyMatrix4(BIND[b]); for (let i = 0; i < n; i++) { j[i * 4] = b; w[i * 4] = 255; } c.setAttribute('skinIndex', new T.BufferAttribute(j, 4)); c.setAttribute('skinWeight', new T.BufferAttribute(w, 4, true)); return c; };
  // cut away whatever sits above a height in the bone's space, so hats fit
  const crop = (bone, y, g) => { const h = BIND[B[bone]].elements[13] + y, p = g.attributes.position.array, I = g.index.array, l = []; for (let i = 0; i < I.length; i += 3) if (!(p[I[i] * 3 + 1] > h && p[I[i + 1] * 3 + 1] > h && p[I[i + 2] * 3 + 1] > h)) l.push(I[i], I[i + 1], I[i + 2]); g.setIndex(l); return g; };
  const box = {}; const size = (name) => box[name] || (box[name] = (() => { const g = get(PROPS, name); g.computeBoundingBox(); return g.boundingBox; })());

  /* ---------- skeleton ---------- */
  function rig() { const bones = RIG.bones.map((n, i) => { const b = new T.Bone(), r = RIG.rest[i]; b.name = n; b.position.set(r[0], r[1], r[2]); b.quaternion.set(r[3], r[4], r[5], r[6]); return b; }); bones.forEach((b, i) => { if (RIG.parent[i] >= 0) bones[RIG.parent[i]].add(b); }); return { bones, skel: new T.Skeleton(bones, IBM) }; }
  const REST = new Float32Array(NB * 4); RIG.rest.forEach((r, i) => REST.set(r.slice(3), i * 4));
  const UPPER = new Uint8Array(NB); RIG.bones.forEach((n, i) => { if (/arm|wrist|hand|head|chest/.test(n)) UPPER[i] = 1; });
  class Pose { constructor() { this.q = new Float32Array(NB * 4); this.p = new Float32Array(6); } }
  function sample(name, t, out) { // root and hips move, every other bone only turns
    const c = CLIPS[name], [dur, n, off, rot, pos] = c, f = Math.max(0, Math.min(1, t / dur)) * (n - 1), a = Math.min(n - 2, f | 0), k = f - a; let o = off; out.q.set(REST); for (let i = 0; i < 2; i++) for (let e = 0; e < 3; e++) out.p[i * 3 + e] = RIG.rest[i][e]; let pi = 0;
    const doPos = (b) => { const s = o + a * 3; for (let e = 0; e < 3; e++) out.p[b * 3 + e] = (ANIM[s + e] + (ANIM[s + 3 + e] - ANIM[s + e]) * k) / 8192; o += n * 3; pi++; };
    for (const [b, m] of rot) { while (pi < pos.length && pos[pi][0] < b) doPos(pos[pi][0]); const s = m === 1 ? o : o + a * 4, z = m === 1 ? 0 : 4; for (let e = 0; e < 4; e++) out.q[b * 4 + e] = (ANIM[s + e] + (ANIM[s + z + e] - ANIM[s + e]) * k) / 32767; o += m * 4; } while (pi < pos.length) doPos(pos[pi][0]); return out;
  }
  const mix = (A, C, k, mask) => { for (let b = 0; b < NB; b++) { if (mask && !mask[b]) continue; const o = b * 4; let d = 0; for (let e = 0; e < 4; e++) d += A.q[o + e] * C.q[o + e]; const s = d < 0 ? -k : k; let l = 0; for (let e = 0; e < 4; e++) { A.q[o + e] = A.q[o + e] * (1 - k) + C.q[o + e] * s; l += A.q[o + e] ** 2; } l = 1 / Math.sqrt(l || 1); for (let e = 0; e < 4; e++) A.q[o + e] *= l; } if (!mask) for (let e = 0; e < 6; e++) A.p[e] += (C.p[e] - A.p[e]) * k; };
  const TMP = new Pose();
  class Animator {
    constructor() { Object.assign(this, rig()); this.pose = new Pose(); this.from = new Pose(); this.clip = null; this.t = 0; this.f = 1; this.fd = 0.15; this.speed = 1; this.up = null; this.upT = 0; this.upW = 0; this.hold = false; }
    play(name, fade = 0.16, speed = 1, loop = true) { this.speed = speed; this.loop = loop; if (this.clip === name) return; this.from.q.set(this.pose.q); this.from.p.set(this.pose.p); this.f = this.clip ? 0 : 1; this.fd = fade; const keep = /Walk|Run/.test(name) && /Walk|Run/.test(this.clip || ''); this.t = keep ? (this.t / CLIPS[this.clip][0]) * CLIPS[name][0] : loop ? Math.random() * CLIPS[name][0] : 0; this.clip = name; }
    shot(name, speed = 1) { this.up = name; this.upT = 0; this.upS = speed; } // one-off gesture on the upper body
    tick(dt) {
      if (this.hold) return; const d = CLIPS[this.clip][0]; this.t += dt * this.speed; if (this.loop) this.t = ((this.t % d) + d) % d; else this.t = Math.min(this.t, d); sample(this.clip, this.t, this.pose); if (this.f < 1) { this.f = Math.min(1, this.f + dt / this.fd); const k = 1 - this.f * this.f * (3 - 2 * this.f); mix(this.pose, this.from, k); }
      if (this.up) { this.upT += dt * this.upS; const u = CLIPS[this.up][0]; if (this.upT >= u) this.up = null; else { const w = Math.min(1, this.upT / 0.08, (u - this.upT) / 0.18); mix(this.pose, sample(this.up, this.upT, TMP), w, UPPER); } }
    }
    apply() { const q = this.pose.q, p = this.pose.p; this.bones.forEach((b, i) => b.quaternion.fromArray(q, i * 4)); this.bones[0].position.fromArray(p, 0); this.bones[1].position.fromArray(p, 3); }
    // turn the head or chest a little on top of the clip
    nudge(bone, x, y, z) { this.bones[B[bone]].quaternion.multiply(NQ.setFromEuler(NE.set(x, y, z))); }
    // world matrices in the character's own space, then two-bone reach for each hand
    reach(side, target, pole) {
      const u = this.bones[B['upperarm.' + side]], l = this.bones[B['lowerarm.' + side]], h = this.bones[B['hand.' + side]]; this.bones[0].updateMatrixWorld(true); const inv = IM.copy(this.bones[0].parent ? this.bones[0].parent.matrixWorld : IM.identity()).invert(); const S = V[0].setFromMatrixPosition(u.matrixWorld).applyMatrix4(inv), E = V[1].setFromMatrixPosition(l.matrixWorld).applyMatrix4(inv), H = V[2].setFromMatrixPosition(h.matrixWorld).applyMatrix4(inv), a = S.distanceTo(E), b = E.distanceTo(H), to = V[3].copy(target).sub(S); let d = to.length(); to.divideScalar(d || 1); d = Math.min(d, (a + b) * 0.995); const ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), po = V[4].copy(pole).addScaledVector(to, -pole.dot(to)).normalize(), ne = V[5].copy(S).addScaledVector(to, a * ca).addScaledVector(po, a * Math.sqrt(1 - ca * ca)), nh = V[6].copy(S).addScaledVector(to, d);
      const aim = (bone, was, now) => { bone.parent.getWorldQuaternion(QP); RP.setFromRotationMatrix(IR.extractRotation(inv)); QP.premultiply(RP); const w = QW.copy(QP).multiply(bone.quaternion); QD.setFromUnitVectors(was.normalize(), now.normalize()); w.premultiply(QD); bone.quaternion.copy(QP.invert().multiply(w)); bone.updateMatrixWorld(true); };
      aim(u, V[7].copy(E).sub(S), V[8].copy(ne).sub(S)); E.setFromMatrixPosition(l.matrixWorld).applyMatrix4(inv); H.setFromMatrixPosition(h.matrixWorld).applyMatrix4(inv); aim(l, V[7].copy(H).sub(E), V[8].copy(nh).sub(E));
    }
  }
  const NQ = new T.Quaternion(), NE = new T.Euler(), IM = new T.Matrix4(), IR = new T.Matrix4(), QP = new T.Quaternion(), QW = new T.Quaternion(), QD = new T.Quaternion(), RP = new T.Quaternion(), V = Array.from({ length: 9 }, () => new T.Vector3());

  // bake a posed copy, for icons and portraits
  function still(g, clip, at = 0.3, tweak) { const a = new Animator(), root = new T.Group(); root.add(a.bones[0]); a.play(clip); a.t = at * CLIPS[clip][0]; a.tick(0); a.apply(); if (tweak) tweak(a); root.updateMatrixWorld(true); a.skel.update(); const M = a.bones.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, IBM[i])), s = g.attributes, n = s.position.count, r = new T.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 3), v = new T.Vector3(), w = new T.Vector3(); for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, X = 0, Y = 0, Z = 0; for (let e = 0; e < 4; e++) { const k = s.skinWeight.array[i * 4 + e] / 255; if (!k) continue; const m = M[s.skinIndex.array[i * 4 + e]]; v.fromBufferAttribute(s.position, i).applyMatrix4(m); w.fromBufferAttribute(s.normal, i).transformDirection(m); x += v.x * k; y += v.y * k; z += v.z * k; X += w.x * k; Y += w.y * k; Z += w.z * k; } const l = Math.hypot(X, Y, Z) || 1; p.set([x, y, z], i * 3); q.set([X / l, Y / l, Z / l], i * 3); } r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(q, 3)); r.setAttribute('tint', s.tint); if (s.oid) r.setAttribute('oid', s.oid); r.setIndex(g.index); return r; }

  DJ.kit = { part: (n, r) => get(CAST, n, r), prop: (n, r, keep) => get(PROPS, n, r, keep), has: (n) => !!PROPS.dir[n], pivot: (n) => PROPS.dir[n][4], size, merge, solid, fresh, pin, crop, Animator, still, CLIPS, B, names: { cast: Object.keys(CAST.dir), props: Object.keys(PROPS.dir) } };
})();
