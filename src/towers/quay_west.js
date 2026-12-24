SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  const { ink, none, lit, flank, down } = K.west;
  // Queens Quay: three concrete slabs. One strip climbs the front and carries the lift house above the roof; thin floors far apart, a few rooms lit in groups
  // at: where the strip stands, c: the concrete, k: how light it is, warm: the one colour of its windows, on: [floor below the roof, from, to]
  const SLAB = {
    qq1: { at: .6, c: [206, 166, 122], k: 1, strip: 'I', bay: '-', every: 3, cut: u => u < .12 ? 1 : 0, warm: PAL.gold, on: [[4, .1, .55], [5, .1, .55], [11, .7, .95], [16, .1, .55]] },
    qq2: { at: .34, c: [96, 112, 164], k: .5, strip: 'H', bay: '_', every: 4, cut: u => u > .56 ? 1 : 0, warm: PAL.amber, on: [[13, .5, .75]] },
    qq3: { at: .62, c: [196, 140, 122], k: .95, strip: ':', bay: '=', every: 3, cut: u => u < .3 ? 1 : 0, warm: PAL.cream, on: [[5, .1, .55], [9, .7, 1]] } };
  const ribs = id => {
    const o = SLAB[id], B = box(id, { side: 1, sw: .3, seed: 7, pow: o.k, top: o.cut, shade: q => { const s = Math.round(q.n * o.at);
      if (q.face) return flank(q, o.c, o.every * 2); if (q.k === 0) return edge(q, '=', o.c, 1.1); if (q.i === 0) return edge(q, '|', o.c); if (q.i === s) return ink(q, o.strip, o.c, .62 * down(q));
      if (lit(q, o.on, o.warm)) return; if (q.f % o.every === 0 && q.f) return ink(q, o.bay, o.c, .42 * down(q)); none(q); } });
    // the lift house: the same concrete, one storey over the roof, right on the strip
    const z = B.f0 + Math.round((B.f1 - B.f0) * o.at), t = B.roof(z) - 1; for (let i = -1; i < 2; i++) { put(z + i, t - 1, '_', mul(o.c, .7 * o.k)); put(z + i, t, i ? i < 0 ? '[' : ']' : ' ', mul(o.c, .55 * o.k)); }
    if (id === 'qq1') art(z + 3, B.roof(z + 3) - 1, ['i'], [150, 120, 92]); // an aerial
    K.doors(B, [.4], o.warm); return B; };
  // a grey office slab, far back: pinstripes and two floors of late work
  const grey = () => { const B = box('grey', { side: 0, pow: .5, shade: q => { const c = [150, 160, 200]; if (q.k === 0) return edge(q, '=', c); if (lit(q, [[5, .1, .9], [12, .1, .6]], PAL.cream)) return; if (q.i % 3 === 0) return ink(q, '|', c, .6 * down(q)); none(q); } }); top(B, .5, ['[:::]'], [58, 64, 86]); };
  // blue glass in the gap: an edge and a few floors
  const gap = () => { const B = box('gap', { side: 0, pow: .5, shade: q => { const c = [96, 132, 220]; if (q.k === 0) return edge(q, '=', c); if (q.i === 0) return edge(q, '|', c); if (lit(q, [[6, .1, .9], [16, .2, 1]], PAL.ice, .8)) return; if (q.f % 4 === 0) return ink(q, '-', c, .5 * down(q)); none(q); } }); top(B, .5, ['_n_'], [50, 64, 104]); };
  // WaterClub: green balconies round the outer corner, a white edge, a thin wing of a canopy over the lift house. Each of the pair has one colour of window
  const PAIR = { wing1: { warm: PAL.gold, on: [[4, .5, .95], [5, .5, .95], [11, .25, .6]] }, wing2: { warm: PAL.cream, on: [[6, .2, .5], [11, .2, .75], [12, .2, .5]] } };
  const wing = (id, flip) => {
    const WHITE = [142, 156, 184], GREEN = [40, 122, 116], o = PAIR[id], outer = q => flip ? q.n - 1 - q.i : q.i;
    const B = box(id, { side: 1, sw: .3, seed: 9, top: u => (flip ? u > .62 : u < .1) ? 1 : 0, shade: q => { const e = outer(q), odd = q.f % 2, z = e / q.n;
      if (q.face) return flank(q, GREEN, 4); if (q.k === 0) return edge(q, '=', WHITE); if (e === 0) return odd ? ink(q, flip ? ')' : '(', WHITE, .8 * down(q)) : ink(q, '=', GREEN, .9 * down(q)); if (e === q.n - 1) return ink(q, '|', WHITE, .55 * down(q));
      if (lit(q, o.on, o.warm)) return; if (!odd && z < .62) return ink(q, z < .4 ? '=' : '-', GREEN, (.95 - .7 * z) * down(q)); if (q.f % 4 === 0) return ink(q, '-', GREEN, .36 * down(q)); none(q); } });
    { const c = flip ? B.f1 - 2 : B.f0 + 1, r = B.r0 + (flip ? 9 : 7); put(c, r, 'i', [255, 190, 110], .3); } // a lamp left out on one balcony
    // canopy: its tip lifts at the outer side, light from the lift house on its underside
    const L = Math.max(6, Math.round((B.f1 - B.f0) * 1.05)), n = L - 4, rows = flip ? ['='.repeat(n + 1) + "_-'", ' [' + ':'.repeat(n - 2) + ']   '] : ["'-_" + '='.repeat(n + 1), '   [' + ':'.repeat(n - 2) + '] '];
    const x = flip ? B.f0 + 1 : B.f0, y = B.r0 - 1; rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === ' ') continue; const tip = flip ? L - 1 - i : i, up = j === 0 && tip < 3 ? 1 : 0; put(x + i, y - 1 + j - up, ch, j && ch === ':' ? o.warm : mul(WHITE, j ? .5 : up ? 1.4 : .95 - .25 * tip / L), j && ch === ':' ? .3 : up ? .12 : 0); } });
    K.doors(B, [.45], o.warm); return B; };
  return { ribs, grey, gap, wing };
});
