/* The city's own light. Nothing is painted: every letter cell above the water is a small piece of wall, glass or lamp.
   1. Buildings are laid from far to near. Each is a box seen at its corner: a front, a narrower side that falls away, a roofline.
      Laying one also darkens what stands right behind its outline, so near and far part from each other.
   2. Lamps are kept apart as `em`. When all stands, their light is spread out and falls on the walls around them.
   3. Only then is the letter chosen, from the family of that material (glass, stone, steel, balcony ...), fuller where more light lands.
   The sky is nothing at all: black, except the thin glow that hugs a light. */
(function (R) {
  const SKY = R.SKY, { clamp, lerp, smooth, hash, noise, hex } = SKY;
  // letters of one material, thin to full. The order is put right by measuring how much each one inks.
  const SETS = { glass: "  .:~=+x%#", pane: " .:-=+xX%#", steel: " .:!|iIH#", stone: " .:;+=oO0@", slab: " .-_~=z%#", brick: " .:;+x%X#@", ring: " .:-~=oe0%@", rib: " .:|l1IH#", water: " .-~=#", dot: " .:" };
  let T = null; const sets = () => { if (T) return T; const cv = SKY.font().cover; T = {}; for (const k in SETS) T[k] = Array.from(new Set(SETS[k]), c => c.charCodeAt(0)).map(c => [c, c === 32 ? 0 : cv[c]]).sort((a, b) => a[1] - b[1]); return T; };
  const lum = (r, g, b) => r * .3 + g * .5 + b * .2;

  const mk = S => {
    const { L } = S, cols = L.cols, rows = L.wl, R = L.rows, n = cols * R, wn = cols * rows;
    const col = new Float32Array(n * 3), em = new Float32Array(n * 3), alb = new Float32Array(n * 3), set = new Array(n).fill(null), fix = new Uint8Array(n), recv = new Uint8Array(n), tags = new Uint8Array(n), solid = new Uint8Array(n), depth = new Float32Array(n);
    // for the hours with daylight: which building a letter belongs to, which way it faces (0 the lake, 1 east, 2 west, 3 up), how much shade it stands in, whether it is a lamp
    const own = S.own = new Uint8Array(n), way = S.way = new Uint8Array(n), shade = S.shade = new Float32Array(n).fill(1), floor = S.floor = new Uint8Array(n); S.fix = fix; S.mat = set; const lay = S.lay = new Uint8Array(n); // which building was laid later, so nearer
    const C = { S, L, cols, rows, R, u: L.U / 6, v: L.V / 9, wave: new Map(), rooms: [], tags, cur: 0, lay: 0, way: 0, floor: 0,
      // column of a map position, row of a height
      cx: p => L.X(p) / 6, ry: L.row };
    const ok = (c, r) => c >= 0 && r >= 0 && c < cols && r < R;
    // one cell of wall: colour = how bright the cell shall look, m = material, a = what light it throws back
    C.wall = (c, r, q, m, a) => { if (!ok(c, r)) return; const i = r * cols + c, p = i * 3; col[p] = q[0]; col[p + 1] = q[1]; col[p + 2] = q[2]; em[p] = em[p + 1] = em[p + 2] = 0; const A = a || q, z = Math.max(18, A[0], A[1], A[2]); alb[p] = A[0] / z; alb[p + 1] = A[1] / z; alb[p + 2] = A[2] / z; set[i] = m; fix[i] = 0; recv[i] = 0; tags[i] = 0; solid[i] = 1; own[i] = C.cur; lay[i] = C.lay; way[i] = C.way; shade[i] = 1; floor[i] = C.floor; C.wave.delete(i); };
    // one exact letter that is a piece of wall: it takes light from the lamps around it. q = colour of the ink
    C.tile = (c, r, ch, q) => { if (!ok(c, r)) return; const i = r * cols + c, k = ch.charCodeAt(0), v = SKY.font().cover[k]; C.wall(c, r, [q[0] * v, q[1] * v, q[2] * v], 'glass', q); fix[i] = k; recv[i] = 1; };
    C.tag = (c, r, id) => { if (ok(c, r)) tags[r * cols + c] = id; };
    // one exact letter. glow: how much light it gives off (0..1.5)
    C.put = (c, r, ch, q, glow, wave) => { if (!ok(c, r)) return; const i = r * cols + c, p = i * 3; col[p] = q[0]; col[p + 1] = q[1]; col[p + 2] = q[2]; fix[i] = ch.charCodeAt(0); recv[i] = 0; tags[i] = 0; solid[i] = 1; own[i] = C.cur; lay[i] = C.lay; way[i] = C.way; shade[i] = 1; floor[i] = C.floor; for (let k = 0; k < 3; k++) em[p + k] = q[k] * (glow || 0); if (!glow) alb[p] = alb[p + 1] = alb[p + 2] = .25; if (wave) C.wave.set(i, wave); else C.wave.delete(i); };
    // light without a letter: throws on the walls around it
    C.letter = (c, r) => ok(c, r) && fix[r * cols + c] ? String.fromCharCode(fix[r * cols + c]) : '';
    C.lamp = (c, r, q, k = 1) => { if (!ok(c, r)) return; const p = (r * cols + c) * 3; for (let j = 0; j < 3; j++) em[p + j] += q[j] * k; };
    C.dim = (c, r, k) => { if (!ok(c, r)) return; const p = (r * cols + c) * 3; shade[p / 3] *= .35 + .65 * k; for (let j = 0; j < 3; j++) { col[p + j] *= k; em[p + j] *= k; alb[p + j] *= k; } };
    C.is = (c, r) => ok(c, r) && solid[r * cols + c];
    C.get = (c, r) => { const p = (r * cols + c) * 3; return [col[p], col[p + 1], col[p + 2]]; };
    C.end = () => { SKY.seams(S);
      S.lamp = new Uint8Array(n); for (let i = 0; i < n; i++) if (em[i * 3] + em[i * 3 + 1] + em[i * 3 + 2] > 4) S.lamp[i] = 1;
      const near = SKY.blur(em, cols, R, 1.7, 1.15), wide = SKY.blur(em, cols, R, 6.5, 4.4), all = SKY.blur(col, cols, R, 2.4, 1.6), sets_ = sets(), cv = SKY.font().cover, mean = S.mean = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const p = i * 3; S.sky[i] = solid[i] ? 0 : 1; if (i >= wn) { if (!solid[i]) continue; if (own[i] === 210) S.land[i] = 1; }
        if (solid[i] && (!fix[i] || recv[i])) { const g = recv[i] ? .2 + 1.3 * cv[fix[i]] : 1; for (let j = 0; j < 3; j++) col[p + j] += alb[p + j] * (near[p + j] * 1.5 + wide[p + j] * 2.1) * g; }
        for (let j = 0; j < 3; j++) { const halo = near[p + j] * .38 + wide[p + j] * .85; S.air[p + j] = solid[i] ? Math.min(90, col[p + j] * .2 + halo * .5) : Math.max(0, Math.min(110, halo + all[p + j] * .3 - 2.6)); }
        if (!solid[i]) { S.code[i] = 32; continue; }
        let r = col[p], g = col[p + 1], b = col[p + 2]; const l = lum(r, g, b), top = Math.max(r, g, b); let k = fix[i];
        if (!k) { const want = top / (70 + .78 * top) * (1 + .16 * S.grain[i]), F = sets_[set[i]] || sets_.glass; let d = 9; for (const [c, q] of F) { const e = Math.abs(q - want); if (e < d) { d = e; k = c; } } if (top < 5) k = 32; }
        S.code[i] = k; if (k === 32) continue; const e = 1 / Math.max(cv[k], .16); r *= e; g *= e; b *= e; const m = Math.max(r, g, b); if (m > 255) { const z = 255 / m, w = Math.min(.55, (m / 255 - 1) * .16); r = r * z + (255 - r * z) * w; g = g * z + (255 - g * z) * w; b = b * z + (255 - b * z) * w; }
        S.ink[p] = r; S.ink[p + 1] = g; S.ink[p + 2] = b; for (let j = 0; j < 3; j++) mean[p + j] = Math.min(255, col[p + j] * 1.15 + near[p + j] * .5); }
      for (const [i, w] of C.wave) S.lights.push([i, w]);
    };

    // ---- the box
    /* o: x (map), w, h (% of the tower), side: 1 right / -1 left / 0 none, sw: share of the side face, fall: rows the roofline drops along the side,
          top(u) rows cut off the roofline, shade(q) -> fills q.c (colour), q.m (material) or q.ch (letter), q.glow, q.wave
       q: c,r cell; k rows below the roof; b rows above the water; face 0 front 1 side; u 0..1 along the face; i,n column in the face and its width; f floor row (slanted on the side) */
    C.box = o => { C.lay++;
      const W = Math.max(4, Math.round(o.w * C.u)), c0 = Math.round(C.cx(o.x) - W / 2), c1 = c0 + W, r0 = Math.round(C.ry(o.h)), side = o.side || 0, sw = side ? Math.max(1, Math.round(W * (o.sw || .26))) : 0, fall = o.fall == null ? Math.min(2.4, (rows - r0) * .035) : o.fall;
      const f0 = side < 0 ? c0 + sw : c0, f1 = side > 0 ? c1 - sw : c1, top = o.top || (() => 0), inside = [];
      const B = Object.assign(o, { c0, c1, r0, f0, f1, W, H: rows - r0, C });
      const roof = []; for (let c = c0; c < c1; c++) { const s = c < f0 ? (f0 - c) / sw : c >= f1 ? (c - f1 + 1) / sw : 0; roof.push(Math.round(r0 + s * fall + top((c + .5 - c0) / W))); }
      B.roof = c => roof[clamp(c - c0, 0, W - 1)];
      // what stands behind sinks away along the outline
      for (let c = c0 - 3; c < c1 + 3; c++) { const a = c < c0 ? c0 - c : c >= c1 ? c - c1 + 1 : 0, t = B.roof(c); for (let r = t - 2; r < rows; r++) { const d = Math.max(a, (t - r) * 1.4); if (d > 0) C.dim(c, r, d < 1.5 ? .02 : d < 2.9 ? .3 : .62); } }
      const q = { B, hash: (a, b) => hash(a, b, B.seed || 1) };
      for (let c = c0; c < c1; c++) { const isSide = c < f0 || c >= f1, n_ = isSide ? sw : f1 - f0, i = isSide ? (c < f0 ? c - c0 : c - f1) : c - f0, away = isSide ? (c < f0 ? sw - i : i + 1) / sw : 0;
        for (let r = roof[c - c0]; r < rows; r++) { const b = rows - r; q.c = null; q.ch = null; q.m = 'glass'; q.glow = 0; q.tile = 0; q.spill = 0; q.wave = null; q.a = null; q.C = C; q.col = c; q.r = r; q.k = r - roof[c - c0]; q.b = b; q.face = isSide ? 1 : 0; q.u = (i + .5) / n_; q.i = i; q.n = n_; q.f = Math.round(r - r0 - away * fall * (b / (rows - r0))); q.edge = i === 0 && !isSide ? -1 : i === n_ - 1 && !isSide ? 1 : 0; q.H = B.H;
          if (B.cut && B.cut(c, r)) continue; C.way = q.k === 0 ? 3 : isSide ? c < f0 ? 2 : 1 : 0; C.floor = Math.min(255, q.k); B.shade(q); if (B.pow && q.c) { const p = B.pow * (B.sink ? 1 - B.sink * Math.min(1, Math.max(0, (q.k / q.H - .2) / .45)) : 1); q.c = mul(q.c, p); q.glow *= p; } if (q.c) { if (q.tile) C.tile(c, r, q.ch, q.c); else if (q.ch) C.put(c, r, q.ch, q.c, q.glow || q.spill, q.wave); else { C.wall(c, r, q.c, q.m, q.a); if (q.spill) C.lamp(c, r, q.c, q.spill); if (q.wave) C.wave.set(r * cols + c, q.wave); } } } }
      C.way = 0; C.floor = 0; return B; };
    return C;
  };

  /* The seam: where two buildings meet in the picture, the farther one gives up the one cell that touches the nearer one. S.seam holds the letter that draws it (| : . beside a wall, _ - over a roof, / \\ on a slope), S.way the side of the nearer building it lies on */
  SKY.seams = S => { const { cols, wl } = S.L, { own, lay, way } = S, seam = S.seam = new Uint8Array(own.length), solid = i => lay[i] > 0;
    for (let r = 1; r < wl - 1; r++) for (let c = 1; c < cols - 1; c++) { const i = r * cols + c; if (!solid(i)) continue; const near = j => own[j] !== own[i] && lay[j] > lay[i], R = near(i + 1), L = near(i - 1), D = near(i + cols); if (!R && !L && !D) continue; const h = hash(c, r, 61);
      if (D && !R && !L) { const a = near(i + cols + 1), b = near(i + cols - 1); seam[i] = (near(i + 1 - cols) || near(i - 1 - cols)) ? 0 : (a && b) ? h < .7 ? 95 : 45 : a ? 47 : 92; if (a && !b && !near(i + 2 * cols - 1) || b && !a && !near(i + 2 * cols + 1)) seam[i] = 95; way[i] = 3; if (!seam[i]) seam[i] = 45; }
      else { const slope = !near(i - cols + (R ? 1 : -1)); seam[i] = slope ? D ? R ? 47 : 92 : 46 : h < .62 ? 124 : h < .9 ? 58 : 46; way[i] = R ? 2 : 1; } } };

  // ---- light on a wall. base: dark colour of the material. Bright at the street, dark in the middle, a sheen across
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  SKY.tools = { mul, add, mix, lum };
  SKY.city = S => { const C = mk(S), P = SKY.parts; S.C = C; P.towers.lay(C); C.cur = SKY.ID.shore; P.shore.lay(C); C.cur = 210; P.island && P.island.lay(C); C.end(); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
