SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  const dark = q => { q.ch = ' '; q.tile = 1; q.c = [6, 7, 12]; }; // glass with nobody behind it
  const at = {}; // outlines of the two plaza towers, so the line of light behind them knows its gap
  // Harbour Plaza: a black louvred cap on a thin collar of ice light. Both keep quiet beside the line of light between them.
  // West: steel blue, one deep balcony that walks left and right, floor by floor. East: silver bands with a dark notch that walks
  const plaza = (id, k) => { const E = id === 'plazaE', ink = E ? [104, 128, 170] : [98, 152, 190], B0 = E ? 79 : 73; const B = at[id] = box(id, { side: -1, sw: .22, fall: 1, seed: B0, shade: q => {
      if (q.k === 0) return edge(q, '=', ink, q.face ? .3 : E ? .8 : 1); if (q.k === 1) return dark(q);
      if (q.k === 2) { q.ch = '='; q.c = mul([150, 214, 244], (q.face ? .2 : .56) * k); q.glow = q.face ? .1 : .3 * k; return; }
      if (q.k === 3) return dark(q);
      if (!q.face && q.i === 0 && !E) return edge(q, '|', ink, 1.1);
      const w = Math.max(2, Math.round(q.n * (E ? .38 : .5))), z = [0, 1, 2, 3, 2, 1][mod((q.f >> 1) + (E ? 2 : 0), 6)], s = Math.round(z / 3 * (q.n - w)), inn = q.i >= s && q.i < s + w;
      if (q.f % 2) { // homes: a few neighbouring floors awake, then a stretch asleep; one kind of lamp to a tower
        const f = q.f >> 1, g = q.i / 3 | 0, on = (E ? [0, 0, 1, 1, 0, 1, 0, 0, 0, 1] : [0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1])[f % (E ? 10 : 12)], h = hash(g, f, B0); if (q.face || q.k < 5 || q.b < 3 || !q.i || q.i % 3 === 0 && !E || !on || h > .6) return dark(q);
        lamp(q, E ? PAL.gold : PAL.cream, (E ? .46 : .6) + .3 * hash(g, f, 8)); q.a = [1, 1, 1]; q.wave = flick(g, f, B0); return; } if (q.face) return q.i ? dark(q) : T(q, ['-'], ink, { shade: .3 });
      if (E ? inn : !inn) return dark(q); edge(q, '=', ink, (E ? .72 : .8) * (1 - .3 * q.u)); } });
    if (!E) beacon(C, B.c0, B.r0 - 1, .7); const m = (B.c0 + B.c1) >> 1; art(m - 2, B.r0 - 1, E ? ['  .__', '_/| '] : ['__.  ', '  |\\_'], [84, 94, 122]); if (E) { beacon(C, B.c1 - 1, B.r0 - 1, .8); line(); } };
  // St. Regis: a sliver of blue glass whose shoulder sweeps up to the spire; the line of light is drawn last, in the gap between the plaza towers
  let reg, red, regLay; const axis = () => Math.round(C.cx(Z.stregis[0] + .3));
  const stregis = () => { const e = axis(), W0 = Math.max(4, Math.round(Z.stregis[1] * C.u)), l = Math.round(C.cx(Z.stregis[0]) - W0 / 2), drop = d => d < 2 ? 0 : d < 3 ? 1 : d < 4 ? 3 : 6;
    reg = box('stregis', { side: 0, seed: 71, top: u => Math.round(drop(Math.abs(l + Math.floor(u * W0) - e)) * Math.min(1, C.v)), shade: q => { const d = Math.abs(q.col - e), near = Math.exp(-d / 2.2), low = 1 - .5 * smooth(.1, .7, q.k / q.H);
      if (q.k === 0) { q.ch = d < 2 ? '=' : q.col < e ? '/' : '\\'; q.tile = 1; q.c = mul([176, 172, 255], .9); return; } if (d > 1 && homes(q, { lit: .1, wide: 1, k: .6, from: 7 })) return;
      if (q.f % 2) { q.ch = d % 3 === 2 ? '+' : '='; q.tile = 1; q.c = mul([92, 84, 255], (.5 + near) * low); } else { q.c = mul([40, 38, 220], (.16 + .5 * near) * low); q.m = 'pane'; q.a = [40, 40, 120]; } } }); regLay = C.lay; };
  const line = () => { const was = [C.cur, C.lay]; C.cur = SKY.ID.stregis; C.lay = regLay; const shut = Math.round(C.cx(Z.rbpS[0]) - Z.rbpS[1] * C.u / 2); let e = axis(); const a = at.plazaW ? at.plazaW.c1 : 0, z = at.plazaE.c0 - 1; if (z >= a && !C.L.tall) e = clamp(e, Math.min(a + 1, z), Math.max(a, z - 1)); const free = C.L.tall ? c => c >= reg.c0 && c < reg.c1 && c < shut : c => c >= a && c <= z, tip = Math.round(C.ry(Z.stregis[5])), foot = C.L.tall ? C.rows - 5 : Math.round(C.ry(Z.rbcwp[2])), n = foot - tip;
    // the light that runs up it, once in 82/14 seconds so the film closes: it swells at the foot, climbs with a soft head and a long tail, leaves by the tip, then the edge rests
    const pulse = (t, h) => { const p = (t / 5.857) % 1, z = -.1 + 1.75 * p * (1 + .25 * p) - h; return z < 0 ? Math.exp(-z * z * 260) : Math.exp(-z * 3.6) * (1 - smooth(.72, 1, p)); };
    for (let r = tip; r < C.rows - (C.L.tall ? 5 : 1); r++) { const h = (foot - r) / n, climb = t => .5 + 1.2 * pulse(t, h), side = t => .55 + 1.3 * pulse(t, h), body = r > reg.r0, open = free(e) || !C.L.tall && r < at.plazaE.r0;
      if (!open) continue; put(e, r, r === tip ? '*' : r < tip + 3 ? '|' : body && (r - reg.r0) % 6 === 0 ? 'H' : 'I', [248, 240, 255], 2.4, climb); C.lamp(e, r, [112, 66, 255], C.L.tall ? 1.3 : 2.6);
      for (const d of [-1, 1]) if (free(e + d)) { if (body) put(e + d, r, '|', [150, 112, 255], .75, side); else if (r === reg.r0) put(e + d, r, d < 0 ? '/' : '\\', [186, 164, 255], .8); } } [C.cur, C.lay] = was; };
  // Commerce Court West: brushed steel a row behind, so half as bright. A clean roof edge, two pairs of cool office floors, a dark plant floor, a plain mast on legs
  const commerce = () => { const steel = [142, 158, 176], B = box('commerce', { side: 1, seed: 91, shade: q => { const g = q.k >> 1;
      if (q.k === 0) return edge(q, '=', [178, 194, 210], q.face ? .35 : .9); if (q.face) return dark(q);
      if (q.i === 0) return edge(q, '|', steel, .72); if (g === 6) return q.k % 2 ? T(q, ['|'], steel, { shade: .4 }) : dark(q);
      if (q.k % 2 === 0) return edge(q, '-', steel, .5); if (g === 2 || g === 3 || g === 8) return lamp(q, [104, 128, 132], .5 + .25 * hash(q.i, g, 91)); dark(q); } });
    const m = Math.round((B.f0 + B.f1) / 2) - 1, r = B.r0 - 1; if (C.L.tall) put(m, r, 'I', [150, 160, 176]); if (C.L.tall) put(m, r - 1, '|', [130, 140, 156]);
    // the red granite that still shows past the slab: its corner, falling away (on a phone the two stand side by side)
    if (!C.L.tall) for (let c = Math.max(B.c1, red.f0); c < red.c1; c++) for (let y = Math.max(red.roof(c) + 1, B.r0 - 1); y < C.rows; y++) C.tile(c, y, 'I', mul([168, 40, 42], 1 - .6 * smooth(.05, .6, (y - B.r0) / B.H))); };
  // Scotia Plaza: deep red granite, its head falling away to the right in shallow square steps, each edged in light. On a wide screen only that head shows over the steel slab
  const scotia = () => { const B = red = box('scotia', { side: -1, sw: .3, seed: 83, fall: 1, top: u => (u > .84 ? 2 : u > .5 ? 1 : 0) * Math.max(1, C.v), shade: q => {
      if (q.k === 0) return edge(q, q.i && q.B.roof(q.col) > q.B.roof(q.col - 1) ? '\\' : '=', [255, 78, 66], q.face ? .45 : 1.1); if (q.i % 2 === 0) return edge(q, 'I', [190, 44, 46], q.face ? .4 : .9); dark(q); } });
    beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .7); };
  // the Canada Trust tower: stone shoulders stepping in, each ledge lit from below, a white drum, a lattice mast and its lantern
  const trust = () => { const W = Math.max(4, Math.round(Z.trust[1] * C.u)), mi = Math.floor(W * .54), far = Math.max(mi, W - 1 - mi); const step = d => (d > .85 ? 9 : d > .65 ? 5 : d > .42 ? 2 : 0) * C.v;
    const B = box('trust', { side: -1, sw: .2, pow: .72, fall: .6, seed: 97, top: u => step(Math.abs(Math.floor(u * W) - mi) / far), shade: q => { const c = q.col - q.B.c0, d = Math.abs(c - mi), pier = d % 3 === 0, y = q.r - q.B.r0;
      if (q.k === 0) { q.ch = y < 1 ? '#' : '='; q.c = mul(y < 1 ? [255, 250, 236] : [255, 226, 178], (q.face ? .3 : .5) * (y < 1 ? 1.2 : 1)); q.glow = y < 1 ? .9 : .35; return; }
      if (q.face) return dark(q); if (pier) return edge(q, d ? '|' : 'I', [214, 184, 148], d ? .5 : 1);
      // offices in blocks of three floors, a dark block between; the stone course is drawn only over a lit block
      const g = mod(Math.floor(y - 9 * C.v), 9), on = q.k > 1 && g > 1 && g < 7; if (on && g % 2 === 0 && hash(q.col, y | 0, 97) > .14) return lamp(q, PAL.gold, .6 + .25 * hash(d, y | 0, 7)); on && g % 2 ? edge(q, '-', [150, 126, 104], .7) : dark(q); } });
    const m = B.c0 + mi, up = Math.max(5, Math.round((Z.trust[5] - Z.trust[2]) * C.v)), W1 = [255, 248, 228]; for (let y = 1; y <= up; y++) { const r = B.r0 - y;
      if (y > up - 3) { const a = up - y; put(m, r, a ? '#' : 'A', W1, 1.5); if (a) for (const d of [-1, 1]) put(m + d, r, a === 1 ? d < 0 ? '(' : ')' : d < 0 ? '\\' : '/', [255, 238, 200], .9); } else { put(m, r, y % 2 ? 'H' : 'X', [236, 240, 255], .8); if (y < 2) { put(m - 1, r, '/', [200, 210, 240], .4); put(m + 1, r, '\\', [200, 210, 240], .4); } } } beacon(C, m, B.r0 - up - 1, .8); };
  const slim = (f, o) => (...a) => K.slim(f, o)(...a); return { plaza, stregis: slim(stregis), commerce: slim(commerce, 1), scotia: slim(scotia), trust: slim(trust) };
});
