SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  // black steel: fine uprights with nothing between, a blank band under the roof, small amber lights in close rows
  const tdcentre = id => { const two = id === 'tdc2', ink = two ? [84, 98, 142] : [92, 86, 128], B = box(id, { side: 1, sw: .2, shade: q => {
      if (q.k === 0) return edge(q, '=', two ? [84, 98, 140] : [94, 88, 128], q.face ? .5 : 1);
      if (q.k === 1) return T(q, [' '], ink); if (q.k === 2) return T(q, ['||'], ink, { shade: .5 });
      if (!q.face && q.i === 0) return edge(q, 'I', ink, 1.5);
      const plant = mod(q.k, two ? 13 : 11) === 0; if (plant) return T(q, ['::'], ink);
      if (q.k > 3 && q.k % 2 === 0 && q.b > 2 && hash(q.f, 1, q.B.seed) < .92) { const n = noise(q.i * .34 + 5 + q.f * 3.1, q.f * .7 + q.B.seed); if (n > .25 && q.i % 2) { q.ch = n > .58 ? '=' : '-'; q.c = mul(hash(q.i, q.f, 9) < .28 ? PAL.gold : PAL.amber, (q.face ? .3 : .42 + .5 * n)); q.glow = .08; return; } }
      T(q, ['| '], ink, { shade: .5 }); } });
    top(B, two ? .72 : .4, two ? ['_|::|_'] : ['_n_'], mul(ink, 1.5)); };
  // a slim home tower: pale green glass box on the roof, slab ends that stick out on the left, dark glass behind
  const maple = () => { const slab = [122, 176, 166], B = box('maple', { side: 1, sw: .36, home: 1, shade: q => {
      if (q.k === 0) return edge(q, '=', [160, 226, 200], q.face ? .55 : 1);
      if (q.k < 4) { if (q.face) return T(q, [':', '|'], [70, 130, 116], { shade: .6 }); return q.k === 3 ? T(q, ['HHH'], [70, 150, 128]) : q.i === 0 ? edge(q, '|', [150, 220, 194]) : wall(q, [30, 92, 76], { k: q.i === 1 ? 1.25 : .8 }); }
      if (q.k === 4) return T(q, [' '], slab);
      if (mod(q.k, 14) === 0) return q.face ? T(q, [':'], [60, 96, 96]) : edge(q, '=', slab, .9);
      if (homes(q, { lit: .42, wide: 2, up: 1 })) return;
      if (q.face) return T(q, ['-', ' '], [70, 104, 116], { shade: .7 });
      if (q.f % 2 === 0) return q.i === 0 ? edge(q, '[', slab, 1.1) : T(q, ['='], mix(slab, [60, 96, 130], .15 + .5 * hash(q.f, 5))); T(q, ['|.:'], [54, 92, 98]); } }); art(B.f0 + 1, B.r0 - 1, ['n'], [110, 160, 150]); };
  // First Canadian Place: a white slab. Blank stone crown in tall plates, level stone bands with office light between, notched dark corners, a louvred plant floor, two red masts and a thin one
  const fcp = () => { const white = [198, 200, 226], B = box('fcp', { side: -1, sw: .14, fall: .8, seed: 41, shade: q => { const last = q.n - 1;
      if (!q.face && q.i === last) return T(q, [q.k ? ':' : ' '], [44, 46, 66]);
      if (q.k === 0) return edge(q, '=', [232, 232, 250], q.face ? .7 : .9);
      if (q.k < 4) { if (q.face) return T(q, ['|', ':'], [150, 152, 184], { shade: .6 }); if (q.i % 4 === 0) return edge(q, '|', white, q.i ? .62 : 1.05); return edge(q, '#', mix([150, 150, 180], [92, 96, 134], q.u), q.k === 1 ? .95 : q.k === 2 ? .7 : .48); }
      const f = q.k - 4, plant = f === 9 || f === 10; if (q.face) return T(q, [f % 2 ? ' ' : '='], [150, 152, 178], { shade: .5 });
      if (q.i === 0 || q.i === last - 1) return edge(q, f % 2 || q.i ? '|' : 'H', white, q.i ? .5 : .95);
      if (plant) return T(q, ['|'], [92, 94, 124]);
      if (f % 2 === 0) return T(q, ['='], mix(white, [120, 124, 164], smooth(.1, 1, q.u)), { up: 1 });
      // office light: one long run or two short ones on a floor, ends fading into dark glass
      const g = f >> 1, a = hash(g, 1, 41) * .45, z = a + .3 + .5 * hash(g, 2, 41), lit = q.u > a && q.u < z || hash(g, 3, 41) < .35 && q.u > .8; if (lit && g !== 3 && g !== 6) return lamp(q, [PAL.gold, PAL.cream, PAL.amber][hash(g, 4, 41) * 3 | 0], (.55 + .35 * hash(g, 6)) * (.72 + .4 * hash(q.i, g, 7)), hash(q.i, g, 5) < .12 ? 'n=' : null);
      T(q, [' . :'], [96, 100, 130]); } });
    const m = Math.round(lerp(B.c0, B.c1, .5)), up = Math.round((Z.fcp[5] - Z.fcp[2]) * C.v), R = B.r0;
    // the masts: open steel, thick at the foot, a bare rod at the tip, red lights at three heights
    for (const [d, k] of [[-1, 1], [1, .95], [4, .72]]) { const t = d === 4, h = Math.round(up * k); for (let y = 1; y <= h; y++) { const z = y / h; put(m + d, R - y, t || z > .8 ? '|' : z > .45 ? (y % 2 ? 'I' : 'X') : y % 2 ? 'H' : 'X', t ? [150, 124, 146] : mix([226, 84, 92], [150, 58, 78], z), t ? .03 : .08); } for (let y = 0; y < (t ? 1 : 3); y++) beacon(C, m + d, R - h + y * h * .36 - 1, y ? .75 : 1); }
    put(m - 2, R - 1, '/', [130, 100, 128]); put(m + 2, R - 1, '\\', [130, 100, 128]); if (C.u > 1) { put(m, R - 2, '-', [130, 70, 90]); art(m - 5, R - 1, ['_n_'], [128, 132, 162]); art(m + 5, R - 1, ['n_'], [128, 132, 162]); } };
  // One York: blue glass head set back behind the slab, plain steel flank, then the widest wall of gold floors on the water, in bays; terrace and tall lobby at the street
  const oneyork = () => { const low = 3.4 * C.v, bay = C.u > 1 ? 5 : 4, B = box('oneyork', { side: -1, sw: .16, fall: 0, seed: 57, top: u => u > .88 ? low : 0, shade: q => { const y = q.r - q.B.r0, last = q.n - 1;
      if (q.face) { if (q.k === 0) return edge(q, '=', [92, 104, 146]); if (q.i === q.n - 1) return edge(q, '|', [104, 122, 176], .9); return T(q, y % 7 === 3 ? ['--'] : [': ', '  '], [74, 82, 120], { shade: .5 }); }
      if (y < low) { if (q.k === 0) return edge(q, '=', [132, 172, 240]); 
        if (q.i === 0) return edge(q, '|', [110, 150, 226]); if (q.i % bay === bay - 1) return T(q, ['|'], [70, 106, 184]); return wall(q, mix([22, 50, 108], [12, 26, 62], smooth(.1, .9, q.u + y * .09)), { k: 1.05 }); }
      if (y < low + 1) return edge(q, '=', [178, 194, 232], 1 - .35 * q.u);
      if (q.b === 6) return edge(q, '=', [150, 142, 150], 1.3); if (q.b === 5) return T(q, [' : '], [90, 84, 100]); if (q.b < 5) { if (q.i % 3 === 0) return edge(q, '|', [150, 120, 96], 1); return lamp(q, PAL.gold, .72 + .2 * hash(q.i, 2)); }
      const j = Math.floor(y - low - 1), f = j >> 1, bi = q.i / bay | 0, post = q.i % bay === bay - 1;
      if (q.i === 0) return edge(q, '|', [196, 160, 118], .9); if (q.i === last) return T(q, [j % 2 ? '|' : '+'], [110, 92, 88]);
      if (post) return edge(q, j % 2 ? 'I' : '+', [170, 116, 66], .75);
      if (j % 2 === 0) return T(q, ['-'], mix([132, 98, 70], [70, 64, 84], q.u), { up: 1 });
      // each floor is let by the bay: full light, half-drawn blinds, or dark glass
      const s = noise(bi * .9 + 3, f * .42 + 8) * .62 + hash(bi, f, 57) * .5 + (q.b < 16 ? .14 : 0); if (s < .36) return hash(bi, f, 21) < .4 ? T(q, [' .:. '], [120, 88, 60]) : T(q, [' '], [90, 70, 60]);
      const c = mix(PAL.amber, PAL.cream, clamp(hash(bi, f, 4) * .9 + (q.b < 14 ? .1 : -.05))); if (s < .5) { q.ch = '='; q.c = mul(c, .62); q.glow = .12; return; }
      lamp(q, c, (.58 + .5 * hash(bi, f, 6)) * (.8 + .3 * hash(q.i, f)), hash(q.i, f, 15) < .07 ? 'n=u' : null); } });
    art(B.f1 - 7, B.r0 - 1, ['_|:|_/'], [110, 124, 170]); lobby(B, [255, 196, 116], .2, .96); };
  return { tdcentre, maple, fcp, oneyork };
});
