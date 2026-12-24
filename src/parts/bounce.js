/* Light that falls from one thing onto another. The lake shows the city a second time; this is the other half of a night full of lamps.
   Every strong light is cut into short pieces that stand at their real place and height. Once per window size, each piece sends its light to the walls around it:
   weaker with the square of the distance, stronger where the wall faces it, stopped by whatever building stands between. What arrives is kept as a short list
   (cell, piece, share). Each frame only reads how bright the pieces are now, so when the light climbs the CN Tower, the glass beside it follows.
   A wall in front of a light turns its back to it: only the edge on that side catches a thin line. The black gaps and the sky are left alone.
   The quay, the island's near shore and the leaves that face the city take a little of the colour that stands above them (S.skyglow, one colour per column). */
SKY.parts.bounce = (() => {
  const { clamp, smooth, hash } = SKY, KX = 80600, KY = 111120, E = SKY.EYE, ca = Math.cos(E.az * Math.PI / 180), sa = Math.sin(E.az * Math.PI / 180);
  // who is strong enough to light a neighbour, and how strong it is for its size
  const LIGHTS = { cn: 1.5, rbc: 1.35, td: 2.2, stregis: 1.8, ice: .8, tenyork: .5, dome: .45, scotia: .8, sky: .45, trust: .6 };
  const GAIN = 1, LIMIT = 84, SEEN = 5; // how much light there is (a building that shines itself hardly shows what falls on it), the most a cell can gain, and what is too little to bother with
  let S, A;
  const init = S_ => {
    S = S_; const { L, C } = S, { cols } = L, wl = L.wl, still = S.still, cv = SKY.font().cover, n = cols * wl, ids = Object.keys(SKY.SIZE).filter(id => SKY.WORLD[id]);
    const laid = b => b.n - (b.id === 'rbc' ? 90 : 0); // the picture lays RBC over its western neighbour
    const B = ids.map(id => { const w = SKY.WORLD[id], s = SKY.SIZE[id], a = (w[0] - E.lat) * KY, o = (w[1] - E.lon) * KX, W = Math.max(4, Math.round(s[1] * C.u)), c0 = Math.round(C.cx(s[0]) - W / 2); return { id, e: o * ca - a * sa, n: a * ca + o * sa, w: w[2], top: w[3] + w[4], foot: w[4], y0: s[3], my: w[3] / (s[2] - s[3]), c0, c1: c0 + W, r0: Math.round(C.ry(s[2])) }; }).sort((a, b) => laid(b) - laid(a));
    const own = new Int16Array(n).fill(-1); B.forEach((b, k) => { for (let r = Math.max(0, b.r0); r < wl; r++) for (let c = Math.max(0, b.c0); c < Math.min(cols, b.c1); c++) own[r * cols + c] = k; });
    const up = (b, r) => b.foot + ((wl - r - .5) / C.v - SKY.SHORE - b.y0) * b.my, energy = i => { const k = cv[still.code[i]], p = i * 3; return [still.ink[p] * k, still.ink[p + 1] * k, still.ink[p + 2] * k]; };
    // ---- the pieces: letters of strong colour, a few floors at a time
    const P = [], step = Math.max(4, Math.round(6 * C.v)); let pick = [];
    B.forEach((b, k) => { const g = LIGHTS[b.id]; if (!g) return; const mast = b.id === 'cn'; for (let r1 = wl; r1 > Math.max(0, b.r0); r1 -= step) { let m = 0, c = 0, all = [0, 0, 0]; const hot = [];
        for (let r = Math.max(b.r0 - 2, r1 - step, 0); r < r1; r++) for (let x = Math.max(0, b.c0); x < Math.min(cols, b.c1); x++) { const i = r * cols + x; if (own[i] !== k && r >= b.r0) continue; const q = energy(i), hi = Math.max(...q), lo = Math.min(...q), z = Math.max(0, hi - lo * .75 - 16); if (z < 6) continue; m += z; c += x * z; for (let j = 0; j < 3; j++) all[j] += q[j]; hot.push([z, i]); }
        if (m < 60) continue; hot.sort((a, b) => b[0] - a[0]); const s = hot.slice(0, 7).map(a => a[1]), top = Math.max(...all), low = Math.min(...all) * .55; // the colour itself, without the grey in it
        const q = all.map(v => (v - low) / (top - low)), mid = [0, 0, 0]; for (const i of s) energy(i).forEach((v, j) => mid[j] += v); const u = (c / m + .5 - (b.c0 + b.c1) / 2) / (b.c1 - b.c0);
        P.push({ k, b, col: c / m, e: b.e + u * b.w, n: b.n - (mast ? 0 : 8), h: up(b, r1 - step / 2), q, pow: g * Math.pow(m / C.u / C.v, .6), s, was: Math.max(...mid) }); } });
    // is there a building between the two? Seen from above, each one is a square as wide as its front
    const blocked = (p, b, h, x, y) => { const dx = x - p.e, dy = y - p.n; for (const o of B) { if (o === b || o === p.b) continue; const t = clamp(((o.e - p.e) * dx + (o.n - p.n) * dy) / (dx * dx + dy * dy + 1)); if (t <= .04 || t >= .96) continue; if (Math.hypot(p.e + dx * t - o.e, p.n + dy * t - o.n) < o.w * .42 && p.h + (h - p.h) * t < o.top) return true; } return false; };
    // ---- the walls. Side by side in the picture reads as side by side (close); a tower with a colour of its own keeps it, only its edge answers (wide), and the two the lake loves most, green and red, stay pure
    const cells = []; const dark = i => { const c = i % cols, k = own[i]; if (c < 2 || c > cols - 3 || i < cols * 2 || i >= n - cols * 6) return false; for (let y = -1; y <= 1; y++) for (let d = -2; d <= 2; d++) if (own[i + y * cols + d] !== k) return false; return true; };
    B.forEach((b, k) => { if (b.id === 'td' || b.id === 'cn') return; const gap = p => Math.max(0, b.c0 - p.b.c1, p.b.c0 - b.c1) / C.u, near = P.filter(p => p.b !== b && Math.hypot(p.e - b.e, p.n - b.n) < 420); if (!near.length) return; const close = near.map(p => 1 + 2.4 * Math.exp(-gap(p) / 6)), fall = near.map(p => Math.exp(-gap(p) / 30)), wide = LIGHTS[b.id] ? 0 : .5; const W = b.c1 - b.c0, calm = GAIN * (LIGHTS[b.id] ? .22 : 1), slab = new Map();
      for (let r = Math.max(0, b.r0); r < wl - 3; r++) { const h = up(b, r); for (let c = Math.max(0, b.c0); c < Math.min(cols, b.c1); c++) { const i = r * cols + c; if (own[i] !== k) continue; const code = still.code[i]; if (code === 32 && !(hash(c, r, 61) < .13 && dark(i))) continue; const u = (c + .5 - b.c0) / W, x = b.e + (u - .5) * b.w, y = b.n - b.w * .3; let a = [0, 0], z = [0, 0], sum = 0;
          for (let j = 0; j < near.length; j++) { const p = near[j], dx = p.e - x, dy = p.n - y, dh = p.h - h, d2 = dx * dx + dy * dy + dh * dh, d = Math.sqrt(d2);
            const front = Math.max(0, -dy / d), into = p.col < c ? c - b.c0 : b.c1 - 1 - c, beside = Math.abs(p.e - b.e) > b.w * .5, edge = beside ? close[j] * Math.abs(dx) / d * Math.exp(-into / (1.1 + 1.6 * C.u)) : .7 * Math.exp(-(r - b.r0) / 1.2) * (dh > 0 ? 1 : 0), face = wide * front * (.14 + .86 * Math.exp(-into / (1 + W * .2))) + edge; if (face < .03) continue;
            const v = calm * fall[j] * p.pow * face * 5200 / (d2 + 2600); if (v < SEEN * .3) continue; const key = j * 400 + (r >> 2); let s = slab.get(key); if (s === undefined) slab.set(key, s = blocked(p, b, h, b.e, b.n - b.w * .3)); if (s) continue; sum += v; if (v > a[1]) { z = a; a = [P.indexOf(p), v]; } else if (v > z[1]) z = [P.indexOf(p), v]; }
          if (sum < SEEN || code === 32 && sum < 13) continue; const l = LIMIT * sum / (sum + LIMIT) / (a[1] + z[1]), [R, G, Bl] = energy(i), own_ = Math.max(R, G, Bl), hold = R > Bl * 1.5 && own_ > 60 ? .25 : 1 - .45 * clamp(own_ / 150); // a lit room hardly shows it
          cells.push([i, a[0], a[1] * l * hold, z[0], z[1] * l * hold, code === 32 ? '.:\''.charCodeAt(hash(c, r, 62) * 3 | 0) : 0, code === 32 ? .2 : .55]); } } });
    // ---- what the city sends across the water: one colour per column, spread wide because it comes from far away
    const G = new Float32Array(cols * 3); for (let c = 0; c < cols; c++) for (let r = 0; r < wl - 6; r++) { const i = r * cols + c; if (still.code[i] === 32) continue; const q = energy(i), hi = Math.max(...q), lo = Math.min(...q), v = q[0] > q[2] * 1.4 && q[1] > q[0] * .5 ? .35 : 1; for (let j = 0; j < 3; j++) G[c * 3 + j] += (q[j] - lo * .6) * (.2 + hi / 160) * v; }
    const near = SKY.blur(G, cols, 1, 1.6 * C.u, 0), wide = SKY.blur(G, cols, 1, 3.4 * C.u, 0), unit = 4200 * C.v, even = a => { for (let c = 0; c < cols; c++) { const m = Math.max(a[c * 3], a[c * 3 + 1], a[c * 3 + 2], 1), k = 255 / (m + unit * .55); for (let j = 0; j < 3; j++) a[c * 3 + j] *= k; } return a; }; even(near); even(wide); S.skyglow = near;
    const rims = [], rim = (i, src, k) => { const c = i % cols, e = 1 / Math.max(cv[still.code[i]], .2); rims.push([i, c, src[c * 3] * k * e, src[c * 3 + 1] * k * e, src[c * 3 + 2] * k * e]); };
    for (let c = 0; c < cols; c++) { const i = (wl - 1) * cols + c; if (still.code[i] === 95 || still.code[i] === 46) rim(i, near, .2); }
    const wet = i => i >= wl * cols && !S.land[i], leaf = new Uint8Array(cols * L.rows); for (const [c, r] of S.leaves || []) if (c >= 0 && c < cols && r >= 0 && r < L.rows) leaf[r * cols + c] = 1;
    for (let i = (wl + 1) * cols; i < cols * L.rows; i++) { const k = still.code[i]; if (k === 32 || !S.land[i]) continue; const r = i / cols | 0, y = (r - wl) / (L.rows - wl), far = 1 - .7 * smooth(.3, 1, y); // the further from the city, the less
      if (leaf[i]) { let d = 1; while (d < 3 && leaf[i - d * cols]) d++; if (d < 3) rim(i, wide, (d === 1 ? .15 : .07) * far); } // the top of a tree looks at the city, the rest of it at us
      else if (C.tags[i] === 5) { if (wet(i - cols)) rim(i, near, .17 * far); else if (wet(i - 2 * cols)) rim(i, near, .06 * far); else if ((k === 45 || k === 58) && still.ink[i * 3] > 90 && C.tags[i - cols] === 5 && still.ink[(i - cols) * 3] < 90) rim(i, wide, .1 * far); } }
    // flat lists for the frame
    const N = cells.length, M = rims.length; A = { N, M, P, now: new Float32Array(P.length * 3), cell: new Int32Array(N), a: new Uint16Array(N), b: new Uint16Array(N), ka: new Float32Array(N), kb: new Float32Array(N), ch: new Uint8Array(N), rim: new Int32Array(M), col: new Uint16Array(M), q: new Float32Array(M * 3) };
    cells.forEach(([i, a, x, b, y, ch], j) => { const e = 1 / Math.max(cv[ch || still.code[i]], .2); A.cell[j] = i; A.a[j] = a * 3; A.b[j] = b * 3; A.ka[j] = x * e; A.kb[j] = y * e; A.ch[j] = ch; }); rims.forEach(([i, c, r, g, b], j) => { A.rim[j] = i; A.col[j] = c; A.q[j * 3] = r; A.q[j * 3 + 1] = g; A.q[j * 3 + 2] = b; });
  };
  const frame = (S_, t) => {
    if (S !== S_) init(S_); const { N, M, P, now, cell, a, b, ka, kb, ch, rim, col, q } = A, I = S.ink, K = S.code, cv = SKY.font().cover, shine = S.shine;
    for (let j = 0; j < P.length; j++) { const p = P[j]; let m = 0; for (const i of p.s) { const o = i * 3; m += Math.max(I[o], I[o + 1], I[o + 2]) * cv[K[i]]; } m = Math.min(1.7, m / p.was); now[j * 3] = p.q[0] * m; now[j * 3 + 1] = p.q[1] * m; now[j * 3 + 2] = p.q[2] * m; }
    for (let j = 0; j < N; j++) { const i = cell[j], o = i * 3; if (K[i] === 32) { if (!ch[j]) continue; K[i] = ch[j]; I[o] = I[o + 1] = I[o + 2] = 0; } const x = a[j], y = b[j], u = ka[j], v = kb[j], r = now[x] * u + now[y] * v, g = now[x + 1] * u + now[y + 1] * v, l = now[x + 2] * u + now[y + 2] * v, z = 1 - (r > g ? r > l ? r : l : g > l ? g : l) * .0022; // the wall's own colour steps back a little
      I[o] = Math.min(255, I[o] * z + r); I[o + 1] = Math.min(255, I[o + 1] * z + g); I[o + 2] = Math.min(255, I[o + 2] * z + l); }
    for (let j = 0, p = 0; j < M; j++, p += 3) { const o = rim[j] * 3, s = shine ? shine[col[j]] : 1; I[o] = Math.min(255, I[o] + q[p] * s); I[o + 1] = Math.min(255, I[o + 1] + q[p + 1] * s); I[o + 2] = Math.min(255, I[o + 2] + q[p + 2] * s); }
  };
  return { init, frame, get size() { return A && [A.N, A.M, A.P.length]; } };
})();
