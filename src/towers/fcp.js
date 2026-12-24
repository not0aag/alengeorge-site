SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  const dark = q => { q.ch = ' '; q.tile = 1; q.c = [6, 7, 12]; }; // glass with nobody behind it
  // on a phone the towers stand wall to wall: there the shade a tower lays on what is behind it is one letter wide, or its neighbour would be all shade
  K.slim = (f, always) => (...a) => { if (!C.L.phone && !always) return f(...a); const d = C.dim; C.dim = (c, r, k) => d(c, r, k < .1 ? .5 : k < .5 ? .92 : 1); const B = f(...a); C.dim = d; return B; }; const slim = f => (...a) => K.slim(f)(...a);
  // black steel, the quietest of all: hair-thin uprights, a clean roof edge, a blank band under it, and level bands of office light, a whole floor at a time
  const tdcentre = id => { const two = id === 'tdc2', ink = two ? [84, 96, 136] : [98, 90, 130], B = box(id, { side: 1, sw: .2, shade: q => {
      if (q.k === 0) return edge(q, '=', two ? [112, 128, 176] : [128, 118, 164], q.face ? .4 : 1);
      if (q.k < 3) return dark(q);
      if (!q.face && q.i === 0) return edge(q, '|', ink, 1.5);
      const f = q.k >> 1, on = [0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0][mod(f + (two ? 0 : 3), 13)], z = 1 - .55 * smooth(.3, .8, q.k / q.H); // a band ends one letter short of the corner
      if (!q.face && on && q.k % 2 && q.i < q.n - 1) { q.ch = '='; q.c = mul(two ? PAL.cream : PAL.gold, (.56 + .16 * hash(q.i, f, q.B.seed)) * z); q.glow = .05; return; }
      if (q.i % 2 === 0) return T(q, ['|'], ink, { shade: .4 }); dark(q); } });
    top(B, two ? .72 : .4, two ? ['_|_'] : ['_n_'], ink); };
  // a slim home tower: pale green glass box on the roof, slab ends that stick out on the left, dark glass behind
  const maple = () => { const slab = [122, 176, 166], B = box('maple', { pow: .6, side: 1, sw: .36, home: 1, shade: q => {
      if (q.k === 0) return edge(q, '=', [160, 226, 200], q.face ? .55 : 1);
      if (q.k < 4) { if (q.face) return dark(q); return q.k === 3 ? T(q, ['-'], [80, 170, 144]) : q.i === 0 ? edge(q, '|', [150, 220, 194]) : wall(q, [24, 78, 64], { k: q.i === 1 ? 1.1 : .6 }); }
      if (q.k === 4) return T(q, [' '], slab);
      if (noise(q.f * .21, 4) > .46 && homes(q, { lit: .5, wide: 2, up: 1 })) return; if (q.face) return dark(q);
      if (q.i === 0) return edge(q, q.f % 2 ? '|' : '[', slab, q.f % 2 ? .5 : 1); if (q.f % 2 === 0 && q.i === 1) return T(q, ['='], slab, { up: 1 }); dark(q); } }); art(B.f0 + 1, B.r0 - 1, ['n'], [110, 160, 150]); };
  // First Canadian Place: a slab of white marble. A blank crown in tall plates, level stone bands, notched dark corners, a louvred plant floor, two red masts and a thin one.
  // Offices are lit in pairs of floors; on one of them somebody walks through and turns the lights off, and later on again
  const fcp = () => { const white = [214, 214, 232], B = box('fcp', { side: -1, sw: .14, fall: .8, seed: 41, shade: q => { const last = q.n - 1, across = 1 - .62 * smooth(.05, 1, q.u);
      if (q.face || q.i === last) return q.k ? dark(q) : edge(q, '=', white, .3);
      if (q.k === 0) return edge(q, '=', [244, 242, 250], 1.1);
      if (q.i === 0) return edge(q, '|', white, 1.2); if (q.i === last - 1) return edge(q, '|', white, .34);
      if (q.k < 4) return q.i % 2 === 0 ? edge(q, '|', white, .92 * across) : dark(q);
      const f = q.k - 4, g = f >> 1; if (f === 9 || f === 10) return q.i % 2 ? edge(q, '|', white, .7 * across) : dark(q);
      const lit = g === 1 || g === 2 || g === 5; if (f % 2 === 0) return edge(q, '=', white, (lit || f === 0 ? 1 : .9) * across * (1 + .5 * q.k / q.H));
      const a = [0, .06, .3, 0, 0, .22][g], z = [0, .74, .84, 0, 0, .66][g]; if (!lit || q.u < a || q.u > z) return dark(q);
      lamp(q, g === 5 ? PAL.gold : PAL.cream, .74 + .2 * hash(q.i, g, 7)); if (g === 2) q.wave = t => { const p = (t + 6) % 84 - q.u * 5; return 1 - .93 * smooth(30, 33, p) * (1 - smooth(58, 61, p)); }; } });
    const m = Math.round(lerp(B.c0, B.c1, .5)), up = Math.round((Z.fcp[5] - Z.fcp[2]) * C.v), R = B.r0;
    // the masts: open steel, thick at the foot, a bare rod at the tip, red lights at three heights
    for (const [d, k] of [[-1, 1], [1, .95], [4, .72]]) { const t = d === 4, h = Math.round(up * k); for (let y = 1; y <= h; y++) { const z = y / h; put(m + d, R - y, t ? z > .6 ? '|' : '!' : z > .72 ? '|' : z > .45 ? (y % 2 ? 'I' : 'X') : y % 2 ? 'H' : 'X', t ? [150, 124, 146] : mix([226, 84, 92], [150, 58, 78], z), t ? .03 : .08); } for (let y = 0; y < (t ? 1 : 3); y++) beacon(C, m + d, R - h + y * h * .36 - 1, y ? .75 : 1); }
    put(m - 2, R - 1, '/', [130, 100, 128]); put(m + 2, R - 1, '\\', [130, 100, 128]); if (C.u > 1) { put(m, R - 2, '-', [130, 70, 90]); art(m - 5, R - 1, ['_n'], [112, 114, 140]); }
    // a window cleaner's cradle, left hanging under the parapet for the night
    const w = B.f0 + (B.f1 - B.f0 > 10 ? 7 : 5); put(w, R + 1, ':', [120, 124, 150]); put(w + 1, R + 1, ':', [120, 124, 150]); put(w, R + 2, '[', [255, 190, 96], .12); put(w + 1, R + 2, ']', [255, 190, 96], .12); };
  // One York: blue glass head set back behind the slab, plain steel flank, then the widest wall of gold floors on the water, in bays; terrace and tall lobby at the street
  const oneyork = () => { const low = 3.4 * C.v, bay = C.u > 1 ? 5 : 4, B = box('oneyork', { side: -1, sw: .16, fall: 0, seed: 57, top: u => u > .88 ? low : 0, shade: q => { const y = q.r - q.B.r0, last = q.n - 1;
      // the escape stair on the flank keeps its lights on all night
      if (q.face) { if (q.k === 0) return edge(q, '=', [92, 104, 146], .8); if (q.i === q.n - 1) return edge(q, '|', [120, 128, 160], .8); if (q.i === q.n - 2 && y > low + 2 && q.b > 6) { return edge(q, Math.floor(y) % 2 ? '\\' : '/', [104, 100, 92], .8); } return dark(q); }
      if (y < low) { if (q.k === 0) return edge(q, '=', [132, 172, 240]); 
        if (q.i === 0) return edge(q, '|', [110, 150, 226]); if (q.i % bay === bay - 1) return T(q, ['|'], [70, 106, 184]); return wall(q, mix([20, 46, 100], [6, 14, 36], smooth(0, .8, q.u + y * .09)), { k: .9 }); }
      if (y < low + 1) return edge(q, '=', [178, 194, 232], 1 - .35 * q.u);
      if (q.b === 6) return edge(q, '=', [150, 142, 150], 1.3); if (q.b === 5) return T(q, [' : '], [90, 84, 100]); if (q.b < 5) { if (q.i % 3 === 0) return edge(q, '|', [150, 120, 96], 1); return lamp(q, PAL.gold, .72 + .2 * hash(q.i, 2)); }
      const j = Math.floor(y - low - 1), f = j >> 1, bi = q.i / bay | 0, post = q.i % bay === bay - 1, on = [1, 1, 0, 1, 0, 0][f % 6];
      if (q.i === 0) return edge(q, '|', [212, 172, 122], 1); if (q.i === last) return edge(q, '|', [120, 98, 88], .5);
      if (post) return edge(q, '|', [150, 104, 62], on ? .6 : .34);
      if (j % 2 === 0) return on ? edge(q, '-', mix([136, 100, 70], [80, 66, 70], q.u), .8) : dark(q);
      // floors are let in twos, bay by bay: full light, half-drawn blinds, or nobody there; between them whole dark floors
      const s = hash(bi, f, 57); if (on ? s < .26 : s < .93) return dark(q);
      const c = mix(PAL.amber, PAL.gold, .55 + .45 * hash(f, 4)); if (on && s < .42) { q.ch = '='; q.c = mul(c, .5); q.glow = .06; return; }
      lamp(q, c, (.66 + .3 * hash(bi, f, 6)) * (.84 + .2 * hash(q.i, f)), hash(q.i, f, 15) < .06 ? ':=' : null); } });
    art(B.f1 - 7, B.r0 - 1, ['_|:|_/'], [110, 124, 170]); lobby(B, [255, 196, 116], .2, .96); };
  return { tdcentre: slim(tdcentre), maple, fcp: slim(fcp), oneyork };
});
