/* On a narrow tower one line runs from side to side and back, floor by floor, and parts it into big facets. x column, f rows below the roof, w width -> [columns right of the line, its letter] */
SKY.zig = (x, f, w, turned) => { const n = Math.max(2, w - 1), t = (f + (turned ? n : 0)) % (2 * n), k = t < n ? t : 2 * n - t; return [x - k, t === 0 || t === n ? '*' : t < n ? '\\' : '/']; };
/* Two exceptions to the seams of city.js. The curved edge of the L Tower keeps its drawn letters by day too (glint.js gives them their light), and where only one column of the gold tower shows, that column stays gold */
{ const seams = SKY.seams; SKY.seams = S => { seams(S); const { own, seam, lay } = S, l = SKY.ID.ltower, g = SKY.ID.rbpS; for (let i = 1; i < S.L.wl * S.L.cols; i++) if (own[i] === g && seam[i] && !S.L.tall && own[i - 1] !== g && own[i + 1] !== g) seam[i] = 0; S.sail = (S.sail || []).filter(([i, k]) => own[i] === l && !seam[i] && (seam[i] = k)).map(a => a[0]); }; }
SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  // one letter of structure, lit like the wall it sits on
  const ink = (q, ch, c, o) => { q.ch = ch; q.tile = 1; q.m = null; q.c = mul(c, tone(q, o)); };
  // folded glass: two sets of slanted lines, one letter per row, that meet every half period. at(x, y): '*' a crossing, '/' or '\\' a line, 1 inside the diamond on the middle axis (up = its upper half), 0 in the ones between
  const fold = P => (x, y) => { const h = P / 2, a = mod(x + y, P), b = mod(x - y, P); if (!a && !b) return '*'; if (!a) return '/'; if (!b) return '\\'; const u = Math.abs(mod(x, P) - h), v = Math.abs(mod(y + h, P) - h); return u + v < h ? 1 : 0; };
  const star = (q, c, g) => { const ph = hash(q.i, q.k) * 6; q.ch = '*'; q.c = c; q.glow = g; q.wave = t => .85 + .22 * Math.sin(t * .9 + ph); };

  // below the roofs of the front row only a slit of the towers shows: there they sink to a trace
  const sunk = q => C.L.tall ? 1 : q.r > C.ry(Z.hsqC[2]) - 1 ? .3 : 1;
  // the one floor left on in a tower: a cleaning crew, a late desk
  const late = (q, at, l, r, c) => { if (q.k !== Math.round(q.H * at) || q.u < l || q.u > r) return false; lamp(q, c, .62 + .3 * hash(q.i, 3)); return true; };

  // CIBC Square, west tower: big folds of glass, pale lines on deep blue black. Each diamond catches a little sky along its upper half and is black below; a clear glass screen for a crown, a bright fin on the corner
  const west = () => { const B = box('cibcL', { side: 1, sw: .28, fall: 1, shade: q => { const y = q.r - q.B.r0, P = Math.max(4, 2 * Math.round((q.n - 2) / 2)), S = Math.round(2 * C.v), d = sunk(q);
      if (q.face) { if (q.k === 0) return edge(q, '=', [84, 108, 176], .7); if (q.k <= S) return ink(q, q.i % 2 ? ':' : ' ', [110, 140, 200]); if (q.i === 0) return ink(q, mod(y, 6) < 3 ? '\\' : '/', [84, 116, 220], { shade: .6 * d }); return ink(q, ' ', [30, 44, 90]); }
      if (q.i === 0) return edge(q, 'I', [150, 214, 255], d); if (q.k === 0) return edge(q, '=', [170, 204, 246]); if (q.k <= S) return ink(q, q.k === S ? '-' : (q.n - 1 - q.i) % 3 ? ' ' : '|', [120, 164, 214]);
      const x = q.i - 1, v = y - S - 1, z = fold(P)(x, v); if (z === '*') return star(q, mul([150, 176, 220], d), .7 * d); if (z) if (z !== 1) { q.ch = z; q.c = mul([168, 206, 255], d * (.2 - .06 * smooth(.1, .6, q.k / q.H))); q.glow = .25; return; }
      if (z && mod(v + P / 2, P) < P / 2) return ink(q, '=', mul([44, 84, 200], d)); if (late(q, .3, .2, .9, PAL.gold)) return; ink(q, ' ', [30, 44, 90]); } }); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .8); art(B.f0 + 3, B.roof(B.f0 + 4) - 1, ['\\_ '], [120, 136, 190]); };
  // CIBC Square, east tower: black glass, thin white lines crossing in stars, a lantern behind a grid between two dark turned-up corners, and a lower shoulder; one blue fin down the shaded west side, black beside it, keeps the pair apart
  const east = () => { const B = box('cibcR', { side: -1, sw: .27, fall: 0, top: u => u > .72 ? Math.round(3.4 * C.v) : 0, shade: q => { const y = q.r - q.B.r0, P = Math.max(4, 2 * Math.round((q.n - 1) / 2)), L = Math.round(4 * C.v), low = q.r - q.k > q.B.r0, d = sunk(q);
      if (q.face) { const p = mod(y, 6), j = q.i - (q.n >> 1); if (q.k === 0) return edge(q, q.i === q.n - 1 ? '/' : j < 0 ? ' ' : '_', [130, 170, 255], .8); if (j) return ink(q, ' ', [30, 40, 90]); return ink(q, p === 5 ? '/' : p ? '|' : '\\', [70, 116, 255], { shade: .8 * d }); }
      if (q.i === 0) return edge(q, y ? '|' : '\\', [170, 190, 240], d);
      if (!low && y < L) { if (y === 0) return edge(q, '=', [120, 138, 190]); const g = q.i % 3 === 0; q.ch = g ? '|' : '#'; q.c = mul(mix([150, 180, 255], [236, 242, 255], y / (L - 1)), g ? .12 : y === L - 1 ? .44 : .26); q.glow = g ? .2 : .6; return; }
      if (low && q.k === 0) return edge(q, q.i === q.n - 1 ? '/' : '_', [150, 170, 224]);
      const z = fold(P)(q.i - 1, y - L); if (z === '*') return star(q, mul([200, 204, 216], d), 1.1 * d); if (z === '/' || z === '\\') { q.ch = z; q.c = mul([236, 238, 250], d * (.21 - .06 * smooth(.1, .6, q.k / q.H))); q.glow = .3; return; }
      if (!low && y === L) return ink(q, '=', [70, 84, 130]); if (late(q, .27, .3, .75, PAL.cream)) return; ink(q, q.i === q.n - 1 ? '|' : ' ', [150, 164, 214], { shade: 1 }); } }); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .8); beacon(C, B.f0, B.r0 - 1, .8); art(B.f0 + 3, B.r0 - 1, ['\\_ '], [120, 136, 190]); };
  // both of them where they are only a few letters wide: the west one blue under a flat screen, the east one white with a notch cut from its corner
  const narrow = id => { const L = id === 'cibcL', c = L ? [120, 186, 255] : [240, 240, 250], S = Math.round(2.6 * C.v), N = Math.round(3.4 * C.v), B = box(id, { side: L ? 1 : -1, sw: .16, fall: 0, cut: L ? null : (c_, r) => c_ >= B0.c1 - 2 && r < B0.r0 + N, shade: q => { const x = q.col - q.B.c0, w = q.B.W, d = sunk(q), z = 1 - .5 * smooth(.25, .7, q.k / q.H);
      if (q.k === 0) return edge(q, '=', c, 1.1); if (q.k < S) { if (L) return ink(q, x % 2 ? ' ' : '|', c, { shade: .8 }); q.ch = '#'; q.c = mul([200, 214, 255], .16 + .1 * q.k / S); q.glow = .5; return; } if (q.k === S) return ink(q, '-', c, { shade: .9 });
      if (!L && x >= w - 2 && q.k === N) return ink(q, '_', c, { shade: 1 }); const [e, ch] = SKY.zig(x, q.k, w, !L); if (e === 0) { if (ch === '*') return star(q, mul(c, .62 * d * z), .5 * d); q.ch = ch; q.c = mul(c, .3 * d * z); q.glow = .25; return; }
      if (late(q, .24, 0, 1, L ? PAL.gold : PAL.cream) || late(q, .4, .3, 1, PAL.gold)) return; if (e > 0 && q.k % 2) return ink(q, '-', L ? [44, 84, 200] : [84, 92, 130], { shade: .7 }); ink(q, ' ', [30, 44, 90]); } }); beacon(C, L ? B.c1 - 1 : B.c0, B.r0 - 1, .8); return B; };
  let B0; const cibc = id => { const s = Z[id], W = Math.max(4, Math.round(s[1] * C.u)), c0 = Math.round(C.cx(s[0]) - W / 2); if (W > 8) return id === 'cibcL' ? west() : east(); B0 = { c1: c0 + W, r0: Math.round(C.ry(s[2])) }; return narrow(id); };

  // 88 Scott: pale round balconies stacked like plates, the crown stepping back on the lake side
  const scott = () => { const B = box('scott', { pow: .62, side: 1, sw: .17, home: 1, top: u => (u < .17 ? 4 : u < .4 ? 1.6 : 0) * C.v, shade: q => { const l = q.i === 0 ? q.face ? ')' : '(' : 0; if (q.k === 0) return edge(q, l || '=', [206, 210, 236]); const slab = mod(q.f, 2) === 0; if (!slab && homes(q, { lit: .24, wide: 1, step: 1 })) return; if (slab) return ink(q, l || '=', l ? [186, 192, 226] : [146, 152, 190]); ink(q, q.i === 0 ? '|' : mod(q.i + (q.f >> 2), 3) ? ' ' : ':', [84, 92, 140]); } }); beacon(C, B.c0 + 2, B.roof(B.c0 + 2) - 1, .7); };

  // the L Tower: a blade. The point is up on the left, the roof slides down to the right, the dark back swells out below; blank slabs on top, small white balconies in two staggered rows
  const ltower = () => { const s = Z.ltower, w = Math.round(s[1] * C.u), c0 = Math.round(C.cx(s[0]) - w / 2), r0 = Math.round(C.ry(s[2])), H = C.rows - r0, N = w < 8 ? w * .5 : w * .34, lead = r => Math.max(0, Math.ceil(N * Math.pow(1 - clamp((r - r0) / H / (w < 8 ? .72 : .5)), 2) - .5)), ridge = Math.min(w - 1, Math.ceil(N)),
    // the sail's edge, letter by letter: / where the curve moves over, ( just below that, | where it runs straight
    sail = r => { const l = lead(r); return r === r0 ? ',' : lead(r + 1) !== l || r - r0 < 2 ? '/' : lead(r - 1) !== l && lead(r + 2) === l && l ? '(' : '|'; }, rim_ = []; slope = u => 2.2 * C.v * Math.max(0, u * w - ridge) / (w - ridge) * (w < 8 ? 0 : 1);
    const B = box('ltower', { side: 0, seed: 13, home: 1, top: slope, cut: (c, r) => c - c0 < lead(r), shade: q => { const l = lead(q.r), d = slope(q.u), g = d - Math.round(d);
      if (q.k === 0 && q.i >= ridge) return edge(q, g < -.17 ? '"' : g > .17 ? '_' : '-', [196, 226, 255], 1.1); if (q.i === l) { const s = sail(q.r); if (l || q.k / q.H < .62) rim_.push([q.r * C.cols + q.col, s.charCodeAt(0)]); return edge(q, s, [206, 232, 255], 1.25); } if (q.i === ridge) return edge(q, '|', [96, 142, 196]); if (q.i === q.n - 1) return edge(q, '|', [88, 150, 190]);
      if (w < 8) { if (q.i > l && q.k % 4 === 2 && hash(q.i, q.k, 5) < .3) return lamp(q, PAL.gold, .5); return ink(q, q.r % 2 ? ' ' : '-', [48, 128, 160]); }
      if (q.i < ridge) { if (q.r % 2 && hash(q.i, q.r, 4) < .2) return lamp(q, PAL.amber, .5, ':'); return ink(q, q.r % 2 ? ' ' : '-', [38, 62, 128]); }
      const y = q.r - r0, j = q.i - ridge - 1; if (y < 6) return ink(q, y % 2 ? '=' : j % 3 === 1 ? ':' : ' ', [104, 164, 206]); if (homes(q, { lit: .16, wide: 2, from: 3, up: 1 })) return; const b = y >> 2 & 1 ? 1 : 3; if (y % 4 === 1) return ink(q, '-', [66, 146, 180], { shade: 1 }); ink(q, y % 4 === 3 && Math.abs(j - b) < 1 ? 'u' : ' ', [170, 204, 230]); } }); C.S.sail = rim_; beacon(C, B.c0 + ridge, B.r0 - 1); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .8); };

  // WaterPark Place, the second RBC building: two steps of deep blue glass behind the front row. A blue line round the roof, a blue light standing on the corner, plain dark blue panes. In the slit between its two neighbours: one thin blue line
  const wp = () => { const g0 = Math.round(C.cx(Z.hsqB[0]) + Z.hsqB[1] * C.u / 2), g1 = Math.round(C.cx(Z.hsqC[0]) - Z.hsqC[1] * C.u / 2), roofB = Math.round(C.ry(Z.hsqB[2]));
    const B = box('rbcwp', { side: 1, sw: .1, top: u => u > .74 ? 2 * C.v : 0, shade: q => {
      if (q.r >= roofB && q.col >= g0 && q.col < g1) return ink(q, q.col === g0 + 1 ? '|' : ' ', mul([60, 104, 255], q.col === g0 + 1 ? 1.5 : 1));
      if (q.k === 0) { q.ch = '='; q.c = mul([80, 130, 255], q.face ? .14 : .3); q.glow = .35; return; } if (!q.face && q.i === 0) { q.ch = 'H'; q.c = [56, 96, 230]; q.glow = .7; return; }
      if (q.i % 4 === 3) return ink(q, '|', [80, 126, 255]); ink(q, q.k % 2 ? '=' : ' ', [36, 78, 230]); } });
    top(B, .3, ['_[::]_'], [70, 100, 190]); };
  const slim = f => (...a) => K.slim(f)(...a); return { cibc: slim(cibc), scott, ltower: slim(ltower), wp };
});
