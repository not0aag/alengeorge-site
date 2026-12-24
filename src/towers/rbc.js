SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  // homes in clusters: a few floors with people in, then a few without. One warmth for the whole house
  const nest = (q, o) => { if (hash((q.f + 2) / (o.band || 5) | 0, 21, q.B.seed) > (o.keep || .6) || !homes(q, o)) return false; const m = Math.max(...q.c) / Math.max(...o.tint); q.c = mul(o.tint, m); return true; };
  const hush = (q, k) => { q.c = mul(q.c, k); };
  // Ritz-Carlton: a pale blank screen for a crown, a warm strip and a short blue one under it, homes behind shifted panes, one lit belt, then the closer floors of the hotel
  const ritz = () => { const B = box('ritz', { side: 1, sw: .3, fall: 2, shade: q => { const f = q.f, belt = Math.floor(q.H * .565), d = f - belt, hotel = d > 1;
      if (q.k === 0) return edge(q, '=', [150, 162, 196]); if (f <= 1) return T(q, ['I:'], [84, 96, 130], { shade: .5 }); if (f === 2) return lamp(q, PAL.cream, .8 + .16 * hash(q.i, 5));
      if (f === 3) { if (!q.face && q.u < .75) { q.c = [16, 28, 120]; q.ch = '='; q.glow = .3; return; } return T(q, ['-'], [92, 108, 146], { shade: .5 }); }
      if (d === 0) { lamp(q, mix(PAL.cream, PAL.gold, .25), q.face ? 1.1 : .84 + .16 * hash(q.i, 4), '#'); return; } if (Math.abs(d) === 1) return T(q, [d < 0 ? '_' : '='], [120, 124, 146], { shade: .6 });
      if (q.edge === -1) return edge(q, hotel ? 'I' : '|', [128, 170, 196]); if (!q.face && nest(q, { lit: hotel ? .2 : .3, wide: 2, from: 5, tint: PAL.gold })) return;
      if (hotel) return T(q, d % 4 ? [' '] : ['-'], [66, 78, 118], { glass: [0, 0, 0] }); if (q.face) return T(q, f % 4 ? [' '] : ['-'], [58, 100, 122], { shade: .5, glass: [0, 0, 0] });
      T(q, ['--  ', '    ', ' -- ', '    ', '  --', '    ', '-  -', '    '], [52, 96, 118], { glass: [0, 0, 0] }); } });
    top(B, .5, ['_nn_'], [100, 112, 150]); };
  // Simcoe Place: a pale portal, a dark recess stepping in behind it, and a bowed glass front held inside
  const simcoe = () => { const B = box('simcoe', { side: 1, sw: .1, shade: q => { const a = q.i, z = q.n - 1 - q.i, e = Math.min(a, z), f = q.f;
      if (q.k === 0) return edge(q, '=', [112, 124, 166]); if (q.face) return T(q, ['|', ' '], [70, 82, 128], { shade: .35 }); if (f === 1) return T(q, ['   |'], [92, 104, 150], { glass: [30, 36, 60] }); if (f === 2 && e > 0) return T(q, ['_'], [104, 116, 164]);
      if (e === 0) return edge(q, a ? '|' : 'H', a ? [66, 76, 112] : [78, 88, 126]); if (e === 1) return T(q, [' '], [0, 0, 0]);
      if (f === 3) return T(q, ['.   '], [70, 80, 124]); if (e === 2) return T(q, [' '], [0, 0, 0]); if (f === 4) return e === 3 ? (q.ch = ' ', q.tile = 1, q.c = [0, 0, 0]) : T(q, ['_'], [84, 116, 170]);
      if (e === 3) return edge(q, '|', [60, 92, 158]); const bow = Math.sin(Math.PI * q.u);
      if (f === 5) return lamp(q, PAL.gold, (.62 + .4 * bow) * (.85 + .2 * hash(a, 3)), a % 5 === 1 ? 'H' : null);
      if (office(q, { lit: .3, run: .24, gap: .4, up: 1, c: [PAL.gold], from: 6, k: .5 + .3 * bow, mull: 5 })) return;
      T(q, ['--+--', '     ', '     ', '     '], mix([36, 54, 100], [66, 94, 150], bow * bow), { up: 1, at: 1, glass: [0, 0, 0] }); } }); top(B, .26, ['   *', '_[::]_'], [70, 82, 124]); };
  // RBC Centre: a blade of blue light at the right corner, standing above the roof like a fin. Its light washes over the glass and thins out to the left
  const rbc = () => { const plant = Math.round(16 * C.v), B = box('rbc', { side: 0, shade: q => { const f = q.f, g = .16 + 1.2 * Math.pow(q.u, 2) + .85 * Math.exp(-q.k / 5) * (.35 + .65 * q.u);
      if (f === 1 || f === plant) return T(q, [f === 1 ? '|   ' : '!!!!'], mul([64, 104, 255], .8 * g + .16), { glass: [0, 0, 0] });
      if (q.i && f === 5 && q.u < .6) { q.c = mul(PAL.ice, .4 + .16 * hash(q.i, f)); q.m = 'pane'; q.a = [8, 12, 24]; return; } // the one floor still at work
      if (q.i === 0) return edge(q, '|', [44, 80, 210]);
      if (q.i % 4 === 3) { q.ch = '|'; q.tile = 1; q.c = mul([54, 96, 255], .62 * g + .06); return; }
      if (f % 2) { q.ch = q.u < .5 ? '-' : '='; q.tile = 1; q.c = mul([32, 78, 250], .72 * g + .05); return; } if (q.u < .5) { q.ch = ' '; q.tile = 1; q.c = [0, 0, 0]; return; } q.c = mul([12, 40, 190], .6 * q.u * g); q.m = 'pane'; q.a = mul([2, 6, 30], .3 + .9 * q.u); } });
    const e = B.c1 - 1, up = Math.max(2, Math.round(2.2 * C.v)), t = B.roof(e) - up, H = C.rows - t;
    for (let r = t; r < C.rows - 2; r++) { const k = lerp(1, .4, Math.pow((r - t) / H, .7)), hi = r < B.r0, run = s => .86 + .4 * Math.pow(.5 + .5 * Math.sin(s * .4 + r * .11), 3), node = !hi && (r - B.r0) % 6 === 5;
      put(e, r, r === t ? '/' : node ? '=' : '#', mul(node ? [70, 118, 255] : [112, 158, 255], k), (node ? 1 : 2.1) * k, run); C.lamp(e, r, [20, 60, 255], (r < B.r0 + 6 ? 2.2 : 1.1) * k); if (r > t) put(e - 1, r, r === t + 1 ? '/' : node ? '-' : hi ? '#' : 'H', mul([48, 98, 255], k * .95), 1.5 * k, run); }
    for (let c = B.c0; c < e - 1; c++) put(c, B.r0, '=', mix([70, 116, 226], [104, 156, 255], (c - B.c0) / B.W), .6 + .6 * (c - B.c0) / B.W); top(B, .4, ['-T-', '_n_'], [70, 100, 200]); };
  // Delta: a slim blue pane and its dark return, meeting in one bright fold. Mostly empty glass, so the terrace behind keeps its shape
  const delta = () => { const B = box('delta', { side: 1, sw: .46, shade: q => { const f = q.f; if (q.k === 0) return edge(q, '=', q.face ? [36, 56, 98] : [84, 124, 186]); if (!q.face && q.edge === 1) return edge(q, '|', [84, 126, 190]);
      if (f < 3) return T(q, [' '], [0, 0, 0]); if (!q.face && q.i && nest(q, { lit: .24, wide: 2, from: 4, band: 4, k: .8, tint: PAL.gold })) return;
      if (q.face) return T(q, q.i === q.n - 1 ? ['|'] : [' '], [44, 66, 116], { shade: .5, glass: [0, 0, 0] }); if (q.edge === -1) return edge(q, '|', [30, 50, 92]);
      T(q, f % 5 === 2 ? ['-'] : [' '], [40, 66, 118], { glass: [0, 0, 0] }); } }); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, .7); };
  // 18 York: a crown of warm grey slats over blue office glass, pale floor ends down the left return, a mast at the right corner
  const york18 = () => { const B = box('york18', { side: -1, sw: .2, shade: q => { const f = q.f, cr = Math.max(3, Math.round(3.6 * C.v)); if (q.k === 0) return edge(q, '=', q.face ? [56, 62, 84] : [128, 126, 142]);
      if (q.face) return q.r % 4 === 1 ? T(q, ['-'], [120, 128, 156], { shade: .5 }) : T(q, [' '], [0, 0, 0]); if (q.edge === 1) return edge(q, '|', [96, 108, 140], .9);
      if (f < cr) { return T(q, f % 2 ? [' '] : ['-'], [104, 98, 108], { glass: [0, 0, 0] }); } if (f === cr) return T(q, ['='], [84, 90, 116]);
      if (office(q, { lit: .4, run: .26, gap: .36, up: cr + 1, c: [PAL.cream], from: 5, k: .7 })) return; T(q, ['---+', '    ', '    ', '    '], [60, 72, 106], { up: cr + 1, glass: [0, 0, 0] }); } }); beacon(C, B.c1 - 2, B.r0 - 2); art(B.c1 - 2, B.r0 - 1, ['!'], [90, 100, 140]); top(B, .4, ['_[:]__'], [60, 72, 118]); };
  return { ritz, simcoe, rbc, delta, york18 };
});
