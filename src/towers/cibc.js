SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  // one letter of structure, lit like the wall it sits on
  const ink = (q, ch, c, o) => { q.ch = ch; q.tile = 1; q.m = null; q.c = mul(c, tone(q, o)); };
  // folded glass: two sets of slanted lines, one letter per row, that meet every half period. at(x, y): '*' a crossing, '/' or '\\' a line, 1 inside the diamond on the middle axis (up = its upper half), 0 in the ones between
  const fold = P => (x, y) => { const h = P / 2, a = mod(x + y, P), b = mod(x - y, P); if (!a && !b) return '*'; if (!a) return '/'; if (!b) return '\\'; const u = Math.abs(mod(x, P) - h), v = Math.abs(mod(y + h, P) - h); return u + v < h ? 1 : 0; };
  const star = (q, c, g) => { const ph = hash(q.i, q.k) * 6; q.ch = '*'; q.c = c; q.glow = g; q.wave = t => .85 + .22 * Math.sin(t * .9 + ph); };

  // CIBC Square, west tower: big folds of glass that catch the light on their upper half, black between them, a clear glass screen for a crown, a bright fin on the corner
  const west = () => { const B = box('cibcL', { side: 1, sw: .28, fall: 1, shade: q => { const y = q.r - q.B.r0, P = Math.max(4, 2 * Math.round((q.n - 2) / 2)), S = Math.round(2 * C.v);
      if (q.face) { if (q.k === 0) return edge(q, '=', [84, 108, 176]); if (q.k <= S) return ink(q, q.i % 2 ? ':' : '|', [110, 140, 200]); if (q.i === 0) return ink(q, mod(y, 6) < 3 ? '\\' : '/', [120, 156, 250], { shade: .8 }); if (office(q, { lit: .4, run: .2, gap: .3, c: [PAL.cream, PAL.ice], k: .8, from: 5 })) return; return T(q, ['-', ' '], [70, 100, 190]); }
      if (q.i === 0) return edge(q, 'I', [150, 214, 255]); if (q.k === 0) return edge(q, '=', [170, 204, 246]); if (q.k <= S) return ink(q, q.k === S ? '-' : (q.n - 1 - q.i) % 3 ? ' ' : '|', [120, 164, 214]);
      const x = q.i - 1, v = y - S - 1, z = fold(P)(x, v); if (z === '*') return star(q, [150, 166, 200], .7); if (z === '/' || z === '\\') return ink(q, z, [190, 212, 250]);
      if (z) { const up = mod(v + P / 2, P) < P / 2; return ink(q, up ? '%' : q.r % 2 ? '=' : '-', up ? [52, 96, 206] : [40, 66, 150]); }
      if (office(q, { lit: .5, run: .3, gap: .3, c: [PAL.cream, PAL.gold], from: 5, k: .7 })) return; ink(q, ' ', [30, 44, 90]); } }); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .8); art(B.f0 + 3, B.roof(B.f0 + 4) - 1, ['\\_ '], [120, 136, 190]); };
  // CIBC Square, east tower: black glass, thin white lines crossing in stars, white office floors, a lantern behind a grid between two dark turned-up corners, and a lower shoulder; blue fins down the west side
  const east = () => { const B = box('cibcR', { side: -1, sw: .27, fall: 0, top: u => u > .72 ? Math.round(3.4 * C.v) : 0, shade: q => { const y = q.r - q.B.r0, P = Math.max(4, 2 * Math.round((q.n - 1) / 2)), L = Math.round(4 * C.v), low = q.r - q.k > q.B.r0;
      if (q.face) { const p = mod(y, 6), a = q.i >= q.n / 2 ? 1 : 0, j = q.i - Math.round(a * q.n / 2), w = a ? 1 : .62; if (q.k === 0) return edge(q, q.i === q.n - 1 ? '/' : '_', [130, 170, 255], w); return ink(q, j ? p === 0 ? '\\' : p === 5 ? '/' : '|' : p < 3 ? '%' : 'H', mul(j ? [130, 170, 255] : [36, 78, 226], w), { shade: .95 }); }
      if (q.i === 0) return edge(q, y ? 'I' : '\\', [150, 178, 240]);
      if (!low && y < L) { if (y === 0) return edge(q, '=', [120, 138, 190]); const g = q.i % 3 === 0; q.ch = g ? '|' : '#'; q.c = mul(mix([176, 200, 255], [248, 250, 255], y / (L - 1)), g ? .14 : y === L - 1 ? .56 : .42); q.glow = g ? .3 : .85; return; }
      if (low && q.k === 0) return edge(q, q.i === q.n - 1 ? '/' : '_', [150, 170, 224]);
      const z = fold(P)(q.i - 1, y - L); if (z === '*') return star(q, [184, 190, 208], 1.2); if (z === '/' || z === '\\') { q.ch = z; q.c = mul([228, 236, 255], .2 - .1 * smooth(.2, .7, q.k / q.H)); q.glow = .3; return; }
      if (!low && y === L) return ink(q, '=', [70, 84, 130]); if (office(q, { lit: .7, run: .22, gap: .34, c: [PAL.cream, PAL.ice, PAL.ice, PAL.gold], from: 2, k: .75 })) return; T(q, ['-', ' '], [50, 62, 110]); } }); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .8); beacon(C, B.f0, B.r0 - 1, .8); art(B.f0 + 3, B.r0 - 1, ['\\_ '], [120, 136, 190]); };
  const cibc = id => id === 'cibcL' ? west() : east();

  // 88 Scott: pale round balconies stacked like plates, the crown stepping back on the lake side
  const scott = () => { const B = box('scott', { side: 1, sw: .17, home: 1, top: u => (u < .17 ? 4 : u < .4 ? 1.6 : 0) * C.v, shade: q => { const l = q.i === 0 ? q.face ? ')' : '(' : 0; if (q.k === 0) return edge(q, l || '=', [206, 210, 236]); const slab = mod(q.f, 2) === 0; if (!slab && homes(q, { lit: .42, wide: 1, step: 1 })) return; if (slab) return ink(q, l || '=', l ? [186, 192, 226] : [146, 152, 190]); ink(q, q.i === 0 ? '|' : mod(q.i + (q.f >> 2), 3) ? ' ' : ':', [84, 92, 140]); } }); beacon(C, B.c0 + 2, B.roof(B.c0 + 2) - 1, .7); };

  // the L Tower: a blade. The point is up on the left, the roof slides down to the right, the dark back swells out below; blank slabs on top, small white balconies in two staggered rows
  const ltower = () => { const s = Z.ltower, w = Math.round(s[1] * C.u), c0 = Math.round(C.cx(s[0]) - w / 2), r0 = Math.round(C.ry(s[2])), H = C.rows - r0, N = 3.4 * C.u / 1.6, lead = r => Math.max(0, Math.ceil(N * Math.pow(1 - clamp((r - r0) / H / .62), 2) - .5)), ridge = Math.ceil(N), slope = u => 2.2 * C.v * Math.max(0, u * w - ridge) / (w - ridge);
    const B = box('ltower', { side: 0, seed: 13, home: 1, top: slope, cut: (c, r) => c - c0 < lead(r), shade: q => { const l = lead(q.r), d = slope(q.u), g = d - Math.round(d);
      if (q.k === 0 && q.i >= ridge) return edge(q, g < -.17 ? '"' : g > .17 ? '_' : '-', [196, 226, 255], 1.1); if (q.i === l) return edge(q, l !== lead(q.r + 1) || q.r - r0 < 2 ? '/' : '|', [130, 190, 255]); if (q.i === ridge) return edge(q, '|', [96, 142, 196]); if (q.i === q.n - 1) return edge(q, '|', [88, 150, 190]);
      if (q.i < ridge) { if (q.r % 2 && hash(q.i, q.r, 4) < .2) return lamp(q, PAL.amber, .5, 'n'); return ink(q, q.r % 2 ? ' ' : '-', [38, 62, 128]); }
      const y = q.r - r0, j = q.i - ridge - 1; if (y < 6) return ink(q, y % 2 ? '=' : j % 3 === 1 ? ':' : ' ', [104, 164, 206]); if (homes(q, { lit: .5, wide: 2, from: 3, up: 1 })) return; const b = y >> 2 & 1 ? 1 : 2; if (y % 2) return ink(q, j === 3 ? '+' : '-', [66, 146, 180]); ink(q, j === b ? 'u' : j === 3 ? '|' : j === b - 1 ? ':' : ' ', j === b ? [190, 214, 236] : [66, 146, 180]); } }); beacon(C, B.c0 + ridge, B.r0 - 1); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .8); };

  // WaterPark Place, the second RBC building: two steps of deep blue glass. A blue line round the roof, the blue light standing on the corner, one small bright square that colours the panes beside it, warm floors far below.
  // Between its two neighbours only a slit of it shows; there the light is lifted so that the slit still reads as blue floors
  const wp = () => { const g0 = Math.round(C.cx(Z.hsqB[0]) + Z.hsqB[1] * C.u / 2), g1 = Math.round(C.cx(Z.hsqC[0]) - Z.hsqC[1] * C.u / 2), roofB = Math.round(C.ry(Z.hsqB[2]));
    const B = box('rbcwp', { side: 1, sw: .1, top: u => u > .74 ? 2 * C.v : 0, shade: q => { const slit = q.r >= roofB && q.col >= g0 && q.col < g1;
      if (slit) { const j = q.col - g0, n = g1 - g0, m = j === 0 || j === n - 1 ? 2.2 : 3; if (q.r % 2 && hash(q.r, 5) < .55 && j) { lamp(q, hash(q.r, 6) < .3 ? PAL.ice : PAL.cream, 1.5 * m / 3); return; } return ink(q, j === 1 ? 'I' : q.r % 2 ? ':' : '=', mul(j === 1 ? [70, 120, 255] : [40, 84, 240], m)); }
      if (q.k === 0) { q.ch = '='; q.c = mul([96, 150, 255], q.face ? .18 : .4); q.glow = .5; return; } if (!q.face && q.i === 0) { q.ch = 'H'; q.c = [70, 116, 255]; q.glow = .9; return; }
      if (q.k > 8 && office(q, { lit: .5, run: .2, gap: .34, c: [PAL.cream, PAL.gold, PAL.ice], k: .85, mull: 5 })) return; if (q.i % 4 === 3) return ink(q, '|', [96, 146, 255]); ink(q, q.k % 2 ? '%' : '=', q.k % 2 ? [30, 74, 236] : [44, 92, 240]); } });
    const l = Math.round(lerp(B.c0, B.c1, .44)); for (let i = 0; i < 2; i++) put(l + i, B.r0 + 1, '#', [206, 226, 255], 1.3); top(B, .3, ['_[::]_'], [70, 100, 190]); lobby(B, [190, 214, 255]); };
  return { cibc, scott, ltower, wp };
});
