/* What the lights and the wind do to the finished city. The still picture stays the base; this only leans on it.
   1. A slow glow passes along the rooftops from west to east.
   0. The light in the shaft of the CN Tower: white below, red above, and the change between them drifts up and down in 27 seconds (a third of the film, so the loop closes).
   2. Gusts cross the islands: leaves turn over, grass brightens as the wind lies on it.
   3. The water under the CN Tower, TD Terrace and the glow gets brighter with them (S.shine, one number per column). */
SKY.parts.show = (() => {
  const { hash, noise, smooth, clamp } = SKY; let S, L, A;
  const KIN = { '%': '&8*', '&': '%8@', '*': '%&^', '8': '&%@', '@': '8&%', 's': '%*&', '^': '*~"', '"': "^'*", "'": '"~,', '~': "^'-", ',': ".;'", '.': ",:'", ';': ':,.', ':': ';.,', '|': '|:)', '(': '|(:', ')': '|):' };
  const init = S_ => { S = S_; L = S.L; const { cols, rows, wl } = L, cx = Math.round(L.cx / 6 - .5), still = S.still, C = S.C, lit = new Set(S.lights.map(l => l[0]));
    const roofs = [], leaves = [], grass = [], own = new Uint8Array(cols * rows), lum = i => still.ink[i * 3] * .3 + still.ink[i * 3 + 1] * .55 + still.ink[i * 3 + 2] * .15;
    for (let c = 0; c < cols; c++) { if (Math.abs(c - cx) < 6 * L.U / 6) continue; let r = 0; while (r < wl && S.sky[r * cols + c]) r++; const deep = Math.round(7 * L.V / 9); for (let y = r; y < Math.min(wl - 6, r + deep); y++) { const i = y * cols + c; if (still.code[i] !== 32 && lum(i) > 46 && !lit.has(i)) roofs.push([i, c + (y - r) * .4, 1 - .6 * (y - r) / deep]); } }
    for (const [c, r, ch, edge] of S.leaves || []) { if (c < 0 || c >= cols || r < 0 || r >= rows) continue; const i = r * cols + c; if (own[i] || still.code[i] !== ch.charCodeAt(0)) continue; own[i] = 1; leaves.push([i, c, r, edge, KIN[ch] || ch]); }
    for (let i = wl * cols; i < cols * rows; i++) if (!own[i] && C.tags[i] === 5 && still.code[i] !== 32 && lum(i) < 150) grass.push([i, i % cols, i / cols | 0]);
    S.shine = new Float32Array(cols).fill(1); const z = SKY.SIZE.td_terrace || SKY.SIZE.td; A = { cx, tx: z ? L.col(z[0]) : -99, tw: z ? z[1] * L.U / 12 + 2 : 1, roofs, leaves, grass, len: cols / (L.phone ? 5 : 9) }; };
  const glow = (t, c, cols) => { const d = (((t / 21 + .1) % 1) * 1.5 - .25) * cols - c, w = cols * .075; return Math.exp(-d * d / w / w); };
  // how hard the wind blows at one place, 0..1: broad gusts that travel, with ragged fronts
  const wind = (t, c, r) => smooth(.52, .82, noise((c - t * A.len * .16) / A.len + 40, r / 26 + t * .05) * .8 + .2 * noise(c * .22 - t * 1.3, r * .4));
  // the cells of the shaft, each with the pair of colours it takes: the line of light, its glow on the wall, the edges, the concrete
  const shaft = () => { const q = SKY.cnShape, { cols, wl } = L, c0 = Math.round((L.cx - 3) / 6), out = []; if (!q) return out; for (let r = 0; r < wl; r++) { const h = (wl - r - .5) * 9 / L.V - SKY.SHORE, n = q.half(h); if (h > 60.5 || h < 0) continue; for (let d = -n; d <= n; d++) { const c = c0 + d, i = r * cols + c, k = S.still.code[i]; if (c < 0 || S.own[i] !== SKY.ID.cn || S.sky[i] || k === 32 || k === 111) continue; const a = Math.abs(d); out.push([i, h, a ? a === n ? q.EDGE : a === 1 ? q.SPILL : q.STONE : q.LINE, a ? .1 : .3]); } } return out; };
  const spine = t => { const I = S.ink, T = 37 + 8 * Math.sin(t * 6.28319 / 27.3333); for (const [i, h, p, w] of A.shaft) { const o = i * 3, k = smooth(T - 5, T + 5, h), m = Math.max(I[o], I[o + 1], I[o + 2]), R = p[0][0] + (p[1][0] - p[0][0]) * k, G = p[0][1] + (p[1][1] - p[0][1]) * k, B = p[0][2] + (p[1][2] - p[0][2]) * k, e = m / Math.max(R, G, B), x = w * Math.min(1, SKY.comet(t, h)); I[o] = R * e + (255 - R * e) * x; I[o + 1] = G * e + (255 - G * e) * x; I[o + 2] = B * e + (255 - B * e) * x; } };
  const frame = (S_, t) => { if (S !== S_ || !A) init(S_); const { cols } = L, I = S.ink, P = S.shine; if (!A.shaft) A.shaft = shaft(); if (S.hour == null || S.hour > 20.5 || S.hour < 5.8) spine(t);
    for (const [i, c, k] of A.roofs) { const g = glow(t, c, cols) * k; if (g < .02) continue; for (let o = i * 3, e = o + 3; o < e; o++) { const v = Math.min(255, I[o] * (1 + .7 * g)); I[o] = v + (255 - v) * .2 * g; } }
    for (const [i, c, r, edge, kin] of A.leaves) { const w = t ? wind(t, c, r) : 0; if (w < .03) continue; const beat = Math.floor(t * (1.6 + 1.4 * hash(c, r, 8)) + hash(c, r, 9) * 9), h = hash(c + beat * 7, r, 3); if (h < w * .8) S.code[i] = kin.charCodeAt(h / .8 / w * kin.length | 0); const m = 1 + (edge ? .5 : .95) * w; for (let o = i * 3, e = o + 3; o < e; o++) I[o] = Math.min(255, I[o] * m); }
    for (const [i, c, r] of A.grass) { const w = t ? wind(t, c, r) : 0; if (w < .03) continue; const m = 1 + .9 * w; for (let o = i * 3, e = o + 3; o < e; o++) I[o] = Math.min(255, I[o] * m); }
    const cn = SKY.comet(t, 30) * .55 + SKY.comet(t, 62) * .35, td = .3 * Math.cos((t / 8 - .4) * 6.2832); for (let c = 0; c < cols; c++) { const a = (c - A.cx) / (4 * L.U / 6), b = (c - A.tx) / A.tw; P[c] = .94 + cn * Math.exp(-a * a) + td * Math.exp(-b * b) + .3 * glow(t, c, cols); } };
  return { init, frame };
})();
