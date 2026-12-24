SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  // Queens Quay: three beige concrete slabs. Punched windows between ribs, a plain strip of concrete that climbs the front and carries the lift house above the roof
  // at: where the strip stands, wide: its width, bay: letters of a floor and of the windows under it, k: how light the concrete is, lit: how many are home, sun: lamp left on in the lift house
  const SAND = [186, 154, 122], CLAY = [132, 106, 86], DUSK = [92, 76, 72];
  const SLAB = {
    qq1: { at: .58, wide: 1, strip: ['H', 'I'], bay: ['=', ' '], k: 1, cut: u => u < .12 ? 1 : 0, lit: .34, seed: 23, sun: 0 },
    qq2: { at: .32, wide: 1, strip: ['H'], bay: ['n', ':'], k: .9, cut: u => u > .56 ? 1 : 0, lit: .4, seed: 32, sun: 1 },
    qq3: { at: .7, wide: 1, strip: ['I'], bay: ['-', 'u'], k: 1.2, cut: u => u < .3 ? 1 : 0, lit: .5, seed: 58, sun: 0 } };
  const ribs = id => {
    const o = SLAB[id], span = n => { const w = n > 5 ? o.wide : 1, a = clamp(Math.round(n * o.at - w / 2), 1, n - w); return [a, a + w]; };
    const B = box(id, { side: 1, sw: .3, home: 1, seed: o.seed, top: o.cut, shade: q => {
      const [a, z] = span(q.n), odd = mod(q.f, 2);
      if (q.k === 0) return edge(q, '=', SAND, q.face ? .55 : 1.05);
      if (q.face) { if (homes(q, { lit: .3, wide: 1, from: 2 })) return; return T(q, q.i % 2 ? ['|'] : o.bay, CLAY, { shade: .5 }); }
      if (q.i === 0) return edge(q, odd ? '[' : '|', SAND, .95 * o.k);
      if (q.i >= a && q.i < z) { q.ch = o.strip[(q.f + q.i - a) % o.strip.length]; q.tile = 1; q.c = mul(q.i === a ? SAND : CLAY, tone(q) * o.k); return; }
      if (q.i === q.n - 1 && q.n > 4) return T(q, [']', '|'], DUSK);
      if (homes(q, { lit: o.lit, wide: 1, from: 2, up: 1 })) return;
      T(q, o.bay, CLAY, { of: { ':': DUSK, u: DUSK }, glass: DUSK }); } });
    // the lift house: the same concrete, one storey over the roof, right on the strip
    const [a, z] = span(B.f1 - B.f0), l = B.f0 + a - 1, r = B.f0 + z, t = Math.min(B.roof(l), B.roof(r)) - 1;
    for (let c = l; c <= r; c++) { const m = c > l && c < r; put(c, t - 1, '_', mul(SAND, c === r ? .6 : .95)); put(c, t, c === l ? '[' : c === r ? ']' : o.sun ? '#' : 'H', o.sun && m ? [255, 196, 104] : mul(m ? CLAY : SAND, c === r ? .5 : .9), o.sun && m ? .55 : 0); }
    if (id === 'qq1') art(r + 1, B.roof(r + 1) - 1, ['i'], CLAY); if (id === 'qq2') beacon(C, l, t - 2, .7); if (id === 'qq3') art(l - 1, B.roof(l - 1) - 1, ['n'], CLAY);
    lobby(B); return B; };
  // a grey office slab in fine pinstripes, a dark plant box on its roof
  const grey = () => { const B = box('grey', { side: 0, shade: q => { if (q.k === 0) return edge(q, '=', [150, 160, 196], 1.3); if (q.k < 3) return T(q, ['  '], [60, 68, 100]);
      if (q.i % 2 === 0 && office(q, { lit: .3, run: .3, gap: .45, c: [PAL.cream, PAL.ice], from: 4, step: 3, k: .8 })) return; T(q, ['|!'], [130, 138, 172], { of: { '!': [70, 78, 116] } }); q.c = mul(q.c, 1.8); } }); top(B, .75, ['_____', '[:::]'], [92, 100, 136]); };
  // blue glass in the gap: a lit line at every second floor, dark between
  const gap = () => { const B = box('gap', { side: 0, shade: q => { if (q.k === 0) return edge(q, '=', [110, 146, 224], 1.2); if (office(q, { lit: .5, run: .24, gap: .42, c: [PAL.cool, PAL.cream], from: 3, step: 4, k: .7 })) return; T(q, ['=', ' ', '-', ' '], [44, 80, 160]); q.c = mul(q.c, 1.4); } }); top(B, .8, ['_n_'], [70, 96, 160]); };
  // WaterClub: white frames, green glass, balconies round the outer corner, a thin wing of a canopy over the lift house
  const wing = (id, flip) => {
    const WHITE = [186, 198, 222], FRAME = [112, 128, 156], GREEN = [58, 146, 136], outer = q => flip ? q.n - 1 - q.i : q.i;
    const B = box(id, { side: 1, sw: .3, home: 1, top: u => (flip ? u > .62 : u < .1) ? 1 : 0, shade: q => { const e = outer(q);
      if (q.k === 0) return edge(q, '=', WHITE, q.face ? .6 : 1);
      if (q.face) { if (homes(q, { lit: .26, wide: 2 })) return; return T(q, ['=', ' '], GREEN, { shade: .5, glass: GREEN }); }
      if (e === 0 && q.n > 5) return T(q, flip ? ['=', ')'] : ['=', '('], WHITE, { of: { '=': GREEN } });
      if (homes(q, { lit: .36, wide: 2, up: 1 })) return;
      T(q, flip ? ['==+===+=', '  |   | ', '--+---+-', '  |   | '] : ['==+==+==+', '  |  |  |', '--+--+--+', '  |  |  |'], FRAME, { flip: !!flip, glass: [40, 130, 120], of: { '=': GREEN, '-': [44, 100, 112], '+': WHITE } }); } });
    // canopy: its tip lifts at the outer side, light from the lift house on its underside
    const L = Math.max(6, Math.round((B.f1 - B.f0) * 1.05)), n = L - 4, rows = flip ? ['='.repeat(n + 1) + "_-'", ' [' + ':'.repeat(n - 2) + ']   '] : ["'-_" + '='.repeat(n + 1), '   [' + ':'.repeat(n - 2) + '] '];
    const x = flip ? B.f0 + 1 : B.f0, y = B.r0 - 1; rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === ' ') continue; const tip = flip ? L - 1 - i : i, up = j === 0 && tip < 3 ? 1 : 0; put(x + i, y - 1 + j - up, ch, j && ch === ':' ? [255, 214, 150] : mul(WHITE, j ? .6 : up ? 1.5 : 1.05 - .25 * tip / L), j && ch === ':' ? .3 : up ? .12 : 0); } });
    lobby(B); return B; };
  return { ribs, grey, gap, wing };
});
