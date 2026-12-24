SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  const at = {}; // outlines of the two plaza towers, so the line of light behind them knows its gap
  // Harbour Plaza: white balcony edges, a black louvred cap on a collar of ice light.
  // West: one deep balcony that walks left and right, floor by floor. East: full white bands with a dark notch that walks
  const plaza = (id, k) => { const E = id === 'plazaE', ink = E ? [214, 222, 250] : [152, 180, 244]; const B = at[id] = box(id, { side: 1, sw: .22, fall: 1, seed: E ? 79 : 73, shade: q => {
      if (q.k === 0) return edge(q, '=', [84, 102, 160], q.face ? .5 : 1); if (q.k === 1) return T(q, ['|:'], [44, 56, 92], { at: E ? 1 : 0 });
      if (q.k < 4) { const a = q.k === 2; q.ch = a ? '#' : '='; q.c = mul(a ? [226, 244, 255] : [104, 188, 255], (q.face ? .3 : .62) * k); q.glow = (a ? .95 : .7) * k * (q.face ? .5 : 1); return; }
      const w = Math.max(2, Math.round(q.n * (E ? .3 : .56))), z = [0, 1, 2, 3, 2, 1][mod((q.f >> 1) + (E ? 2 : 0), 6)], s = Math.round(z / 3 * (q.n - w)), inn = q.i >= s && q.i < s + w, out = E ? !inn : inn, ends = q.i === s || q.i === s + w - 1;
      if (homes(q, { lit: .36, wide: E ? 2 : 3, from: 6, up: 1 })) return; q.tile = 1; const t = tone(q, { shade: .3 });
      if (q.face) { q.ch = q.f % 2 ? (q.i ? ' ' : '|') : '='; q.c = mul(q.f % 2 ? [70, 88, 150] : ink, t); return; }
      if (q.f % 2 === 0) { q.ch = out ? '=' : '-'; q.c = mul(out ? ink : [92, 116, 190], t * (out ? 1 : .8)); return; }
      q.ch = E ? inn ? ':' : ' ' : ends ? '|' : inn ? ' ' : '.'; q.c = mul(ends && !E ? [96, 118, 190] : [54, 100, 200], t); } });
    pair(B); const m = (B.c0 + B.c1) >> 1; art(m - 2, B.r0 - 1, E ? ['  .___', '_/|   '] : ['___.  ', '   |\\_'], [110, 124, 164]); if (E) line(); };
  // St. Regis: a sliver of blue glass whose shoulder sweeps up to the spire; the line of light is drawn last, in the gap between the plaza towers
  let reg, red; const axis = () => Math.round(C.cx(Z.stregis[0] + .3));
  const stregis = () => { const e = axis(), W0 = Math.max(4, Math.round(Z.stregis[1] * C.u)), l = Math.round(C.cx(Z.stregis[0]) - W0 / 2), drop = d => d < 2 ? 0 : d < 3 ? 1 : d < 4 ? 3 : 6;
    reg = box('stregis', { side: 0, seed: 71, top: u => Math.round(drop(Math.abs(l + Math.floor(u * W0) - e)) * Math.min(1, C.v)), shade: q => { const d = Math.abs(q.col - e), near = Math.exp(-d / 2.2), low = 1 - .5 * smooth(.1, .7, q.k / q.H);
      if (q.k === 0) { q.ch = d < 2 ? '=' : q.col < e ? '/' : '\\'; q.tile = 1; q.c = mul([176, 172, 255], .9); return; } if (d > 1 && homes(q, { lit: .2, wide: 1, k: .75, from: 5 })) return;
      if (q.f % 2) { q.ch = d % 3 === 2 ? '+' : '='; q.tile = 1; q.c = mul([92, 84, 255], (.5 + near) * low); } else { q.c = mul([40, 38, 220], (.16 + .5 * near) * low); q.m = 'pane'; q.a = [40, 40, 120]; } } }); };
  const line = () => { let e = axis(); const a = at.plazaW ? at.plazaW.c1 : 0, z = at.plazaE.c0 - 1; if (z >= a) e = clamp(e, Math.min(a + 1, z), Math.max(a, z - 1)); const free = c => c >= a && c <= z, tip = Math.round(C.ry(Z.stregis[5])), n = C.rows - tip;
    for (let r = tip; r < C.rows - 1; r++) { const h = (C.rows - r) / n, climb = t => { const p = (t % 9) / 9, a = p < .42 ? p / .42 : p < .55 ? 1 : 1 + (p - .55) * 1.2, z = a * 1.12 - h; return .94 + .5 * (z < 0 ? Math.exp(z * 60) : Math.exp(-z * 4.5)); }, body = r > reg.r0, open = free(e) || r < at.plazaE.r0;
      if (!open) continue; put(e, r, r === tip ? '*' : r < tip + 3 ? '|' : body && (r - reg.r0) % 6 === 0 ? 'H' : 'I', [248, 240, 255], 2.4, climb); C.lamp(e, r, [112, 66, 255], 2.6);
      for (const d of [-1, 1]) if (free(e + d)) { if (body) put(e + d, r, '|', [150, 112, 255], .75, t => .55 + .6 * climb(t)); else if (r === reg.r0) put(e + d, r, d < 0 ? '/' : '\\', [186, 164, 255], .8); } } };
  // Commerce Court West: a pale steel slab, every floor one even band, a dark plant floor, a mast on white legs
  const commerce = () => { const B = box('commerce', { side: 1, seed: 91, shade: q => { const belt = Math.abs(q.k - q.H * .3) < 1.1;
      if (q.k === 0) return edge(q, '=', [206, 214, 236], q.face ? .5 : 1); if (q.k === 1 || belt) return T(q, ['|'], [70, 80, 116]);
      if (office(q, { lit: .74, run: .3, gap: .3, c: [PAL.cream, PAL.cream, PAL.gold], from: 3, k: .62, up: q.H & 1 })) return;
      const odd = mod(q.f + (q.H & 1), 2); T(q, odd ? ['='] : ['   :'], odd ? mix([164, 176, 208], [120, 122, 140], q.k / q.H) : [70, 80, 116]); } });
    const m = Math.round((B.f0 + B.f1) / 2) - 1, r = B.r0 - 1; for (let y = 0; y < 4; y++) for (let d = -1; d < 2; d++) C.dim(m + d, r - y, .15); art(m - 2, r, ['  *  ', '  |  ', '  |  ', '__|__'], [226, 226, 255]); put(m, r, 'I', [220, 206, 255], .7);
    // the red granite that still shows past the slab: its roof edge, then a pier with small windows
    for (let c = m + 3; c < red.c1; c++) if (red.roof(c) < B.r0) C.tile(c, red.roof(c), '=', [226, 70, 60]);
    for (let c = Math.max(B.c1, red.f0); c < red.c1; c++) for (let y = Math.max(red.roof(c) + 1, B.r0 - 1); y < C.rows; y++) { const i = c - B.c1, k = 1 - .5 * smooth(.1, .8, (y - B.r0) / B.H); if (y % 2 && hash(i, y, 83) < .5) put(c, y, '#', mul([255, 150, 44], .5 * k), .15); else C.tile(c, y, y % 2 ? 'I' : 'H', mul([146, 40, 42], k)); } };
  // Scotia Plaza: red granite, notched corner over corner, upright piers with small square amber windows between, a gold belt under the roof
  const scotia = () => { const B = red = box('scotia', { side: -1, sw: .3, seed: 83, fall: 1, top: u => (u > .88 ? 2 : u > .72 ? 1 : 0) * Math.max(1, C.v), shade: q => { const pier = q.i % 2 === 0;
      if (q.k === 0) return edge(q, '=', [236, 70, 60], q.face ? .5 : 1); if (q.k === 3 && !q.face) { q.ch = pier ? '#' : '+'; q.c = mul(PAL.amber, .5); q.glow = .25; return; }
      if (!pier && q.k > 1 && q.f % 2 && hash(q.i, q.f, 83) < .8) { q.ch = '#'; q.c = mul([255, 150, 44], q.face ? .22 : .5); q.glow = .2; return; } T(q, pier ? ['I', 'H'] : [' '], q.f % 2 ? [176, 40, 44] : [204, 58, 54]); } });
    const c = B.f0 + 1, r = B.roof(c) + 1; put(c, r, '#', [255, 60, 50], .7); put(c + 1, r, '#', [255, 84, 66], .7); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .9); beacon(C, B.c0, B.roof(B.c0) - 1, .6); };
  // the Canada Trust tower: stone shoulders stepping in, each ledge lit from below, a white drum, a lattice mast and its lantern
  const trust = () => { const W = Math.max(4, Math.round(Z.trust[1] * C.u)), mi = Math.floor(W * .54), far = Math.max(mi, W - 1 - mi); const step = d => (d > .8 ? 9 : d > .55 ? 5 : d > .3 ? 2 : 0) * C.v;
    const B = box('trust', { side: -1, sw: .2, fall: .6, seed: 97, top: u => step(Math.abs(Math.floor(u * W) - mi) / far), shade: q => { const c = q.col - q.B.c0, d = Math.abs(c - mi), pier = d % 3 === 0, y = q.r - q.B.r0;
      if (q.k === 0) { q.ch = y < 1 ? '#' : '='; q.c = mul(y < 1 ? [255, 250, 236] : [255, 226, 178], (q.face ? .3 : .5) * (y < 1 ? 1.2 : 1)); q.glow = y < 1 ? .9 : .35; return; }
      if (pier) return T(q, ['I'], q.k === 1 ? [226, 196, 160] : [150, 130, 122]); if (q.k > 1 && q.f % 2 === 0) { if (office(q, { lit: .86, run: .5, gap: .24, c: [PAL.gold, PAL.cream, PAL.gold], from: 2, k: .95 })) return; }
      T(q, q.f % 2 ? ['='] : ['.'], q.f % 2 ? [134, 116, 108] : [90, 78, 78]); } });
    const m = B.c0 + mi, up = Math.max(5, Math.round((Z.trust[5] - Z.trust[2]) * C.v)), W1 = [255, 248, 228]; for (let y = 1; y <= up; y++) { const r = B.r0 - y;
      if (y > up - 3) { const a = up - y; put(m, r, a ? '#' : 'A', W1, 1.5); if (a) for (const d of [-1, 1]) put(m + d, r, a === 1 ? d < 0 ? '(' : ')' : d < 0 ? '\\' : '/', [255, 238, 200], .9); } else { put(m, r, y % 2 ? 'H' : 'X', [236, 240, 255], .8); if (y < 2) { put(m - 1, r, '/', [200, 210, 240], .4); put(m + 1, r, '\\', [200, 210, 240], .4); } } } beacon(C, m, B.r0 - up - 1, .8); };
  return { plaza, stregis, commerce, scotia, trust };
});
