SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  // Ritz-Carlton: a pale blank screen for a crown, a warm strip and a short blue one under it, homes behind shifted panes, one lit belt, then the closer floors of the hotel
  const ritz = () => { const B = box('ritz', { side: 1, sw: .3, fall: 2, shade: q => { const f = q.f, belt = Math.floor(q.H * .565), d = f - belt, hotel = d > 1;
      if (q.k === 0) return edge(q, '=', [172, 184, 216]); if (f <= 1) return T(q, ['I:'], [104, 116, 152], { shade: .5 }); if (f === 2) return lamp(q, PAL.cream, .8 + .16 * hash(q.i, 5));
      if (f === 3) { if (!q.face && q.u < .75) { q.c = [20, 40, 220]; q.ch = '='; q.glow = .7; C.lamp(q.col, q.r, [20, 30, 255], .7); return; } return T(q, ['-'], [92, 108, 146], { shade: .5 }); }
      if (d === 0) { lamp(q, mix(PAL.cream, PAL.gold, .25), q.face ? 1.1 : .84 + .16 * hash(q.i, 4), '#'); return; } if (Math.abs(d) === 1) return T(q, [d < 0 ? '_' : '='], [120, 124, 146], { shade: .6 });
      if (q.edge === -1) return edge(q, hotel ? 'I' : '|', [128, 170, 196]); if (homes(q, hotel ? { lit: .3, wide: 1, from: 5 } : { lit: .36, wide: 2, from: 5 })) return;
      if (hotel) return T(q, d % 2 ? [' '] : ['='], [66, 78, 118], { glass: [50, 70, 130] }); if (q.face) return T(q, ['---', '  :'], [58, 100, 122], { shade: .55 });
      T(q, ['==--', '   |', '-==-', '|   ', '--==', ' |  ', '=--=', '  | '], [64, 116, 138], { glass: [36, 84, 132] }); } });
    pair(B); top(B, .5, ['_nn_'], [100, 112, 150]); };
  // Simcoe Place: a pale portal, a dark recess stepping in behind it, and a bowed glass front held inside
  const simcoe = () => { const B = box('simcoe', { side: 1, sw: .1, shade: q => { const a = q.i, z = q.n - 1 - q.i, e = Math.min(a, z), f = q.f;
      if (q.k === 0) return edge(q, '=', [136, 150, 200]); if (q.face) return T(q, ['|', ':'], [70, 82, 128], { shade: .5 }); if (f === 1) return T(q, ['   |'], [92, 104, 150], { glass: [30, 36, 60] }); if (f === 2 && e > 0) return T(q, ['_'], [104, 116, 164]);
      if (e === 0) return edge(q, 'H', [112, 126, 178]); if (e === 1) return T(q, ['|', '|', '|', '+'], [74, 86, 134]);
      if (f === 3) return T(q, ['.   '], [70, 80, 124]); if (e === 2) return T(q, ['-', ' '], [66, 80, 128]); if (f === 4) return e === 3 ? (q.ch = ' ', q.tile = 1, q.c = [0, 0, 0]) : T(q, ['_'], [104, 156, 236]);
      if (e === 3) return edge(q, '|', [92, 140, 232]); const bow = Math.sin(Math.PI * q.u);
      if (f === 5) return lamp(q, PAL.gold, (.62 + .4 * bow) * (.85 + .2 * hash(a, 3)), a % 5 === 1 ? 'H' : null);
      if (office(q, { lit: .62, run: .24, gap: .4, up: 1, c: [PAL.gold, PAL.cream, PAL.gold, PAL.amber], from: 6, k: .55 + .4 * bow, mull: 5 })) return;
      T(q, ['--+--', '  |  ', '==+==', '  |  '], mix([44, 74, 150], [92, 138, 224], bow * bow), { up: 1, at: 1, glass: [50, 96, 190] }); } }); top(B, .26, ['   *', '_[::]_'], [70, 82, 124]); top(B, .55, ['!    !'], [80, 92, 134]); };
  // RBC Centre: a blade of blue light at the right corner, standing above the roof like a fin. Its light washes over the glass and thins out to the left
  const rbc = () => { const plant = Math.round(16 * C.v), B = box('rbc', { side: 0, shade: q => { const f = q.f, g = .34 + 1.25 * Math.pow(q.u, 1.7) + .8 * Math.exp(-q.k / 5), far = q.u < .45;
      if (f === 1) return T(q, ['|:::'], mul([70, 110, 255], .7 * g + .2)); if (f === plant) return T(q, ['!!!|'], mul([54, 92, 240], .6 * g + .2)); if (q.i % 4 === 3) { q.ch = f % 2 ? '|' : 'I'; q.tile = 1; q.c = mul([66, 108, 255], .5 * g + .2); return; }
      if (f !== plant + 1 && office(q, { lit: .7, run: .3, gap: .3 + .3 * smooth(.5, 1, q.u), c: [PAL.cream, PAL.ice, PAL.cream, PAL.cool], from: 4, k: .9 })) return;
      if (f % 2) { q.ch = far ? '-' : '='; q.tile = 1; q.c = mul([38, 84, 250], .66 * g + .14); return; } q.c = mul([16, 46, 182], (.3 + .5 * q.u) * g * (.75 + .5 * noise(q.i * .4, f * 1.3))); q.m = 'pane'; q.a = mul([3, 8, 30], .25 + .75 * hash(f, 9) * (.5 + q.u)); } });
    const e = B.c1 - 1, up = Math.max(2, Math.round(2.2 * C.v)), t = B.roof(e) - up, H = C.rows - t;
    for (let r = t; r < C.rows - 2; r++) { const k = lerp(1, .4, Math.pow((r - t) / H, .7)), hi = r < B.r0, run = s => .96 + .2 * Math.pow(.5 + .5 * Math.sin(s * .8 - r * .11), 2), node = !hi && (r - B.r0) % 6 === 5;
      put(e, r, r === t ? '/' : node ? '=' : '#', mul(node ? [70, 118, 255] : [112, 158, 255], k), (node ? 1 : 2.1) * k, run); C.lamp(e, r, [20, 60, 255], (r < B.r0 + 6 ? 2.2 : 1.1) * k); if (r > t) put(e - 1, r, r === t + 1 ? '/' : node ? '-' : hi ? '#' : 'H', mul([48, 98, 255], k * .95), 1.5 * k, run); }
    for (let c = B.c0; c < e - 1; c++) put(c, B.r0, '=', mix([70, 116, 226], [96, 150, 255], (c - B.c0) / B.W), .6 + .6 * (c - B.c0) / B.W); put(B.c0, B.r0 + 2, '#', [214, 232, 255], .8); put(B.c0 + 1, B.r0 + 2, '#', [150, 190, 255], .8); beacon(C, B.c0, B.r0 - 1, .8); top(B, .4, ['-T-', '_n_'], [70, 100, 200]); };
  // Delta: a slim blue pane and its dark return, meeting in one bright fold. Mostly empty glass, so the terrace behind keeps its shape
  const delta = () => { const B = box('delta', { side: 1, sw: .46, shade: q => { const f = q.f; if (q.k === 0) return edge(q, '=', q.face ? [70, 110, 190] : [120, 174, 255]); if (!q.face && q.edge === 1) return edge(q, '|', [116, 174, 255]);
      if (f === 1 && !q.face) { q.ch = '#'; q.c = [70, 120, 220]; q.glow = .5; return; } if (f < 3) return T(q, ['_'], [60, 104, 200], { shade: .5 }); if (homes(q, { lit: q.face ? .3 : .15, wide: 1, from: 4 })) return;
      if (q.face) return T(q, q.i === q.n - 1 ? ['|'] : ['  :', ' : ', ':  ', '   '], [56, 90, 170], { shade: .62 }); if (q.edge === -1) return edge(q, f % 5 === 2 ? '+' : '|', [44, 88, 190]);
      T(q, f % 2 === 0 ? [f % 6 === 2 ? '=' : '-'] : [' '], [44, 88, 196], { glass: [40, 92, 220] }); } }); pair(B, .8); };
  // 18 York: a crown of warm grey slats over blue office glass, pale floor ends down the left return, a mast at the right corner
  const york18 = () => { const B = box('york18', { side: -1, sw: .2, shade: q => { const f = q.f, cr = Math.max(3, Math.round(3.6 * C.v)); if (q.k === 0) return edge(q, '=', q.face ? [90, 100, 136] : [150, 146, 164]);
      if (q.face) return q.r % 2 ? T(q, ['='], [150, 164, 204], { shade: .6 }) : T(q, [' '], [40, 56, 104]); if (q.edge === 1) return edge(q, '|', [120, 160, 226], .9);
      if (f < cr) { if (f === 2 && q.u > .55 && q.u < .85) { q.ch = '='; q.c = [60, 110, 200]; q.glow = .8; return; } return T(q, ['-'], [128, 112, 112]); } if (f === cr) return T(q, ['='], [84, 116, 184]);
      if (office(q, { lit: .9, run: .26, gap: .3, up: cr + 1, c: [PAL.cream, PAL.ice, PAL.gold], from: 5, k: .8 })) return; T(q, ['===+', '   |'], [58, 92, 172], { up: cr + 1 }); } }); beacon(C, B.c1 - 2, B.r0 - 2); art(B.c1 - 2, B.r0 - 1, ['!'], [90, 100, 140]); top(B, .4, ['_[:]__'], [60, 72, 118]); };
  return { ritz, simcoe, rbc, delta, york18 };
});
