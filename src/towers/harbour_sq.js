SKY.group(K => {
  const { C, PAL, lerp, hash, noise, mul, beacon, mod, tone, T, edge, flick, lamp, homes, box, put, top, lobby } = K;
  // one letter of structure; a flat pour of concrete, fuller where more light lands
  const cell = (q, ch, c, k = 1) => { q.ch = ch; q.tile = 1; q.m = null; q.c = mul(c, k * tone(q)); };
  const slab = (q, c, k = 1) => cell(q, tone(q) * k > .92 ? '#' : '%', c, k);
  // a small room of its own: on or off, never the same twice
  const room = (q, lit, k = 1) => { const h = hash(q.i, q.f, q.B.seed + 9); if (q.b < 3 || h > lit * (.3 + 1.5 * noise(q.i * .4 + q.B.seed, q.f * .2))) return false; const z = hash(q.i, q.f, 21); lamp(q, z < .5 ? PAL.amber : z < .78 ? PAL.gold : z < .92 ? PAL.ember : PAL.cream, k * (.5 + .5 * hash(q.i, q.f, 8)), '#%n#'); q.wave = flick(q.i, q.f, 5); if (!q.face) C.rooms.push([q.col, q.r]); return true; };

  // Harbour Square: two concrete towers, one with a turquoise side, and the long wall that folds in and comes forward again
  const hsq = () => {
    let B = box('hsqA', { side: 1, sw: .16, home: 1, top: u => u < .3 ? 1 : 0, shade: q => { if (q.k === 0) return edge(q, '=', [128, 160, 196]);
      if (q.i < 2 && !q.face) return cell(q, q.i ? ':' : 'I', [150, 146, 178]);
      if (homes(q, { lit: .3, wide: 1 })) return; T(q, ['[ ]', '---'], [98, 98, 130], { at: -2, of: { '-': [122, 120, 152] } }); } });
    top(B, .62, ['_n_'], [110, 120, 150]);
    B = box('hsqB', { side: 1, sw: .2, home: 1, shade: q => { const strip = q.n - 1 - q.i < 3;
      if (q.face) { if (q.k === 0) return edge(q, '=', [60, 200, 230]); if (homes(q, { lit: .26, wide: 1 })) return; return T(q, ['==', '::'], [50, 190, 220], { shade: .78 }); }
      if (q.k === 0) return edge(q, '=', [120, 220, 150]);
      if (strip) { if (q.n - 1 - q.i === 2) return cell(q, 'I', [184, 160, 136]); if (homes(q, { lit: .8, wide: 1 })) return; return T(q, [':', '='], [150, 128, 108]); }
      if (q.k === 1) return cell(q, '#', [84, 82, 104]);
      if (mod(q.i, 3) === 0) return cell(q, '|', q.i ? [128, 126, 158] : [178, 174, 204]);
      if (homes(q, { lit: .3, wide: 1 })) return; T(q, [' .', '=='], [118, 114, 146]); } });
    top(B, .5, ['   !   ', ' [::]n '], [110, 180, 130]); lobby(B);

    // the long wall: far end turned away, a rounded bay, the main run, a dark inner curve, then the bright end block that stands on the ground
    const cut = n => [Math.round(n * .1), Math.round(n * .62), Math.round(n * .77)], sand = [206, 172, 138];
    B = box('hsqC', { side: -1, sw: .1, home: 1, top: u => u > .5 && u < .76 ? .9 : 0, shade: q => { const [p, m, e] = cut(q.n), post = !q.face && (q.i === p || q.i === e);
      if (q.k === 0) return edge(q, post ? 'H' : '=', q.i > e && !q.face ? [214, 180, 146] : [176, 146, 122], q.face ? .5 : q.i > m && q.i < e ? .62 : 1);
      if (q.face) { if (homes(q, { lit: .22, wide: 1 })) return; return T(q, [':|', '--'], [150, 126, 122]); }
      if (post) return cell(q, 'I', sand, q.i === e ? 1.05 : .95);
      if (q.i < p) { if (homes(q, { lit: .3, wide: 1 })) return; return T(q, ['(  ', '==='], [150, 122, 104]); }
      if (q.i < m) { if (q.k < 3 && q.i < lerp(p, m, .52)) return cell(q, q.k === 1 ? '#' : '=', [104, 84, 74]);
        if (homes(q, { lit: .32, wide: 2, k: .9 })) return; const bay = (q.i - p - 1) / 5 | 0, k = .84 + .34 * hash(bay, 4, 7);
        return T(q, ['    |', '====='], mul([150, 120, 98], k), { at: -p - 1, of: { '|': [122, 100, 90] } }); }
      if (q.i < e) { const k = lerp(.86, .4, (q.i - m) / (e - m)); if (homes(q, { lit: .24, wide: 1, k: .75 })) return; return T(q, [':|', '--'], mul([140, 110, 104], k)); }
      if (q.k < 3) return T(q, ['[__]', '####'], [150, 124, 102], { at: -e - 1 });
      if (homes(q, { lit: .36, wide: 1 })) return; T(q, ['_|', '=='], [184, 154, 126], { at: -e - 1, of: { '_': [116, 100, 96] } }); } });
    top(B, .26, ['  !   ', '_[::]_'], [130, 108, 94]); top(B, .9, ['[:n]'], [150, 126, 106]);
    // garden, and below it the stepped terraces between slanting fins
    const e = B.f0 + cut(B.f1 - B.f0)[2], a = B.c0 - Math.round(C.u), R = C.rows - 2;
    for (let c = a; c < e; c++) { const g = noise(c * .5, 3); if (c >= B.c0 && g > .3) C.tile(c, R - 3, g > .62 ? '&' : g > .46 ? '%' : 'o', mul([54, 110, 70], .35 + .7 * hash(c, 5)));
      C.tile(c, R - 2, c === a ? '_' : '=', [196, 164, 134]);
      for (let y = 0; y < 2; y++) { const i = mod(c + y - a, 5); if (i === 0) C.tile(c, R - y, '\\', [190, 158, 128]); else { const h = hash((c + y - a) / 5 | 0, y, 3), on = h < .5 && i < (h < .25 ? 3 : 4); if (on) put(c, R - y, i === 2 ? 'n' : hash(c, y, 9) < .5 ? '%' : 'H', mul(h < .1 ? PAL.cream : PAL.amber, .5 + .3 * hash(c, y)), .25); else C.tile(c, R - y, y ? '_' : ',', y ? [104, 88, 80] : [58, 112, 72]); } } }
    for (let c = e + 1; c < B.f1; c++) { const i = c - e; put(c, R, i % 3 === 0 ? '|' : '#', mul([255, 194, 116], i % 3 ? .7 : .3), i % 3 ? .3 : 0); }
  };

  // 10 Queens Quay: dark ribs, a bare concrete spine with a stack of windows on each hand, balconies round the corner
  const qq10 = () => { const B = box('qq10', { side: 1, sw: .3, home: 1, top: u => u < .1 || u > .72 ? 1 : 0, shade: q => { const l = Math.round(q.n * .36), r = Math.max(l + 2, Math.round(q.n * .78));
    if (q.k === 0) return edge(q, '=', [190, 160, 130], q.face ? .55 : 1);
    if (q.face) { if (q.k === 1) return cell(q, '#', [190, 160, 134]); if (homes(q, { lit: .3, wide: 1 })) return; return T(q, ['  |', '=-+'], [176, 146, 130], { shade: .5 }); }
    if (q.i === l || q.i === r) { if (q.k > 1 && q.f % 2 === 0 && q.b > 3 && hash(q.i, q.f, 4) < .46) { lamp(q, hash(q.f, q.i) < .3 ? PAL.cool : PAL.cream, .5 + .4 * hash(q.f, 9, q.i), 'nu#'); return; } return T(q, ['n', '-'], [150, 150, 168]); }
    if (q.i > l && q.i < r) return slab(q, [136, 110, 90], q.b < 7 ? 1.2 : 1);
    if (q.i > r) return cell(q, '|', [150, 124, 104]);
    if (q.i === 0) return cell(q, 'I', [196, 162, 132]);
    if (homes(q, { lit: .26, wide: 1 })) return; T(q, q.i % 2 ? [' ', '.'] : ['|', '|'], [104, 86, 84]); } });
    top(B, .4, ['   | ', '_[:]_'], [140, 118, 100]); lobby(B); };

  // Pinnacle Centre: teal glass, a pale frame, long thin balconies, and the double white spine beside a last strip of glass
  const pinnacle = () => { const B = box('pinnacle', { side: -1, sw: .16, home: 1, top: u => (u < .22 ? 2 : u < .5 ? 1 : u < .74 ? 0 : u < .92 ? 1 : 3) * C.v, shade: q => { const f = Math.round(q.n * .28), s = Math.round(q.n * .72), z = Math.max(s + 2, q.n - 1);
    if (q.k === 0) return edge(q, q.i >= s && q.i < z && !q.face ? 'H' : '=', q.i >= s && !q.face ? [186, 208, 216] : [120, 214, 200], q.face ? .5 : 1);
    if (q.face) { if (homes(q, { lit: .24, wide: 1 })) return; return T(q, ['  ', '--'], [70, 150, 150]); }
    if (q.i >= s && q.i < z) return cell(q, q.i === s ? '|' : 'I', q.i === s ? [120, 146, 160] : [150, 174, 186]);
    if (q.i >= z) return T(q, ['=', '-'], [40, 148, 142]);
    if (q.i === f) return cell(q, '|', [128, 172, 176]);
    if (Math.abs(q.k - (q.H * .5 | 0)) < 1) return cell(q, '#', [40, 92, 96]);
    if (homes(q, { lit: .3, wide: q.i < f ? 1 : 2 })) return;
    if (q.i < f) return T(q, ['x', '+'], [28, 118, 122]); T(q, [' ', '-', ' ', '='], [84, 164, 162], { glass: [30, 120, 120] }); } });
    top(B, .7, ['   n  ', '[##:]_'], [84, 120, 130]); beacon(C, B.f1 - 2, B.roof(B.f1 - 2) - 1, .7); };

  // the teal pair by the ferry docks: behind, round balconies under a pale tilted visor; in front, a lower block in a white frame with a visor of its own
  const teal = () => { const B = box('teal', { side: -1, sw: .16, home: 1, top: u => (u < .26 ? 2 : u > .84 ? 1 : 0) * C.v, shade: q => { const at = Math.round(q.H * .36), l = 0, r = Math.max(4, Math.round(q.n * .72)), step = Math.round(q.H * .56), k = q.r - q.B.r0, white = [168, 202, 198], glass = [36, 142, 146];
    if (q.k === 0) { const v = !q.face && q.u > .2 && q.u < .8; return edge(q, v ? '=' : '_', v ? [206, 228, 226] : [96, 190, 186], q.face ? .5 : 1); }
    if (!q.face) { if (k === at && q.i >= l + 1 && q.i < r) return cell(q, q.i === l + 1 ? '/' : '=', [190, 214, 212], 1.1); if (k === at + 1 && q.i <= r) return cell(q, '_', white);
      if (k > at + 1 && q.i <= r || k > step && q.i > r) { const j = q.i - l; if (k > at + 1 && q.i <= r && (j % 3 === 0 || q.i === r)) return cell(q, q.f % 4 === 1 ? '+' : '|', white, .78); if (homes(q, { lit: .46, wide: 1 })) return; return T(q, q.i > r ? ['=', '='] : [' ', '-', ' ', '='], q.i > r ? [58, 176, 172] : [92, 168, 166], { glass }); }
      if (k === step && q.i > r) return cell(q, '_', white); }
    if (homes(q, { lit: .26, wide: 1 })) return;
    if (q.face) return T(q, ['  ', '--'], glass); const c = q.n >> 1, w = Math.max(1, Math.round(q.n * .22)); if (q.i === c - w) return cell(q, '(', [70, 176, 176]); if (q.i === c + w) return cell(q, ')', [70, 176, 176]); if (Math.abs(q.i - c) < w) return T(q, [' ', '-'], [60, 132, 140]); T(q, ['x', '='], glass); } });
    const c = Math.round(lerp(B.f0, B.f1, .3)); beacon(C, c, B.roof(c) - 1, .5); lobby(B); };

  // the Westin: eight-sided concrete, so three faces show: dark, plain, pale. Rows of small hotel windows, one lamp here, two there
  const westin = (id, drum) => { const base = drum ? [118, 120, 152] : [142, 124, 122], B = box(id, { side: -1, sw: .2, seed: drum ? 5 : 12, shade: q => { const j = Math.round(q.n * .7), pale = !q.face && q.i > j, k = q.face ? 1.2 : pale ? 1.12 : .74;
    if (q.k === 0) return edge(q, '=', drum ? [168, 170, 200] : [184, 164, 158], q.face ? .5 : pale ? 1.1 : .85);
    if (!q.face && q.i === j) return cell(q, '|', mul(base, 1.4));
    if (q.f % 2) return cell(q, drum || pale ? '=' : '-', base, k * (pale ? .84 : drum ? .8 : 1.5));
    if (q.i % 2 === 0) { if (room(q, drum && q.k === 2 ? 1.1 : drum ? .5 : .42, .95)) return; const dark = !drum && hash(q.i >> 1, q.f, 6) < .3; return cell(q, dark ? '_' : drum ? 'n' : 'o', base, k * (dark ? .6 : .95)); }
    cell(q, drum && q.i % 4 === 1 ? '|' : ' ', base, k * .7); } });
    if (drum) { // neck, the round room that used to turn, the dark drum above it, vents on the roof
      const m = (B.c0 + B.c1) >> 1, R = Math.round(B.W * .34), i = Math.max(1, R - 2), r = B.r0 - 2;
      for (let d = -R; d <= R; d++) { const s = 1 - .55 * Math.abs(d / R), end = d === -R ? '(' : d === R ? ')' : null, inn = Math.abs(d) <= i, side = d === -i ? '|' : d === i ? '|' : null;
        put(m + d, r, end || (d % 3 ? '=' : '+'), [255, 190, 100], .9);
        if (inn) { put(m + d, r + 1, side || (d % 2 ? ':' : 'H'), mul([132, 124, 138], s)); put(m + d, r - 1, side || '#', mul(d < 0 ? [142, 130, 142] : [112, 106, 126], s)); put(m + d, r - 2, d === -1 || d === i - 1 ? 'n' : '_', mul([150, 146, 172], s)); } }
      beacon(C, m + 1, r - 3, .8); C.S.ring = { m, R, r }; }
    else top(B, .42, ['_n_:_  ', '[####:]'], [168, 138, 116]);
    // the low concrete podium: a lit front, one flank running down to the ground
    lobby(B, [255, 176, 96], .3, .8); for (let y = 0; y < 2; y++) put(drum ? B.c1 + 1 - y : B.f0 + 2 - y, C.rows - 2 - y, '\\', mul(base, .8)); };
  return { hsq, qq10, pinnacle, teal, westin };
});
