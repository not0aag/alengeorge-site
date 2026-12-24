SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby, doors } = K;
  // one letter of structure, lit by where it stands on the wall
  const ink = (q, ch, c, k = 1) => { q.ch = ch; q.tile = 1; q.m = null; q.c = mul(c, k * tone(q)); };
  // former Toronto Star building: brown concrete, a deep square grid between heavy corners, a violet band under the parapet
  const star = () => { const B = box('star', { side: -1, sw: .24, seed: 23, shade: q => { const post = q.i % 4 === 0 || q.edge, odd = mod(q.f, 2), stone = [128, 92, 78];
      if (q.k === 0) return edge(q, '=', q.face ? [92, 72, 72] : [172, 134, 118]);
      if (q.k === 1) { if (!q.face && q.u > .08 && q.u < .8) { q.ch = '='; q.c = mul([116, 92, 255], .36); q.glow = 1.2; return; } return ink(q, q.face ? '-' : '=', stone, .8); }
      if (q.k === 2) return ink(q, '-', mix(stone, [110, 84, 200], q.face ? 0 : .5), .8);
      if (q.face) return odd ? ink(q, '=', stone, 1.1) : ink(q, q.i % 2 ? ' ' : '|', stone);
      if (odd) return ink(q, post ? '#' : '=', post ? [118, 86, 76] : [98, 70, 62], q.edge ? 1.1 : .9);
      if (post) return ink(q, q.edge ? '#' : 'H', [118, 86, 76], q.edge ? 1.1 : .85);
      // rooms go dark in blocks of a whole bay
      const g = q.i / 4 | 0, on = hash(g, (q.f + g * 3) / 7 | 0, 4), c = hash(g, q.f, 5) < .6 ? PAL.gold : PAL.cream;
      if (q.b > 3 && on < .34 && hash(g, q.f, 9) > .15) return lamp(q, c, .5 + .45 * hash(g, q.f, 6)); ink(q, q.i % 4 === 2 ? '_' : ' ', [84, 62, 62], .7); } });
    top(B, .62, ['_[::]_'], [104, 82, 84]); doors(B, [.55]); };
  // Prestige: white balcony slabs on every floor, a wave running through them, a set-back box of clear glass on top
  const prestige = () => { const B = box('prestige', { side: -1, sw: .2, home: 1, top: u => u < .22 || u > .94 ? 2 : 0, shade: q => { const deck = q.r - q.B.r0;
      if (deck === 0) return edge(q, '=', [206, 224, 255]); if (deck < 3) { if (q.k === 0) return edge(q, '_', [140, 154, 190]); if (q.i % 3 === 2) return ink(q, '|', [150, 186, 240]); q.c = mul([70, 112, 176], .5 + .25 * (deck === 2)); q.m = 'pane'; q.spill = .1; return; }
      if (deck === 3) return edge(q, '=', q.face ? [90, 98, 128] : [176, 186, 216]);
      const w = Math.sin(q.f * .42 - q.i * .55 + 1) + .5 * Math.sin(q.f * .17 + q.i * .3);
      if (mod(q.f, 2)) return q.face ? ink(q, q.i ? '-' : '=', [160, 166, 200], 1.2) : ink(q, w > .15 ? '=' : '-', w > .15 ? [176, 182, 214] : [112, 120, 160]);
      if (q.edge > 0 || q.face && q.i === 0) return ink(q, ' ', [90, 98, 136]); if (homes(q, { lit: .3, from: 4 })) return; ink(q, w > .75 && !q.face ? '.' : ' ', [120, 128, 166], .8); } });
    beacon(C, B.f1 - 2, B.r0 - 1, .8); top(B, .3, ['__/'], [110, 122, 160]); };
  // SkyTower: a twelve-sided shaft. It narrows by a letter on each side at the third belt and again at the crown, an open ring. Two pale lines run up its folds
  const skytower = () => { const r0 = Math.round(C.ry(Z.sky[2])), foot = C.ry(Z.sky[3]), row = h => Math.round(r0 + (1 - h / 67.7) * (foot - r0)), belts = [38, 50, 62].map(row), rb = row(63.5), lineC = [186, 198, 250];
    const W = Math.max(4, Math.round(Z.sky[1] * C.u)), wide = W > 6 ? 2 : 1, inset = r => r < rb ? wide : r < belts[1] && wide > 1 ? 1 : 0, cut = u => { const d = Math.min(Math.floor(u * W), W - 1 - Math.floor(u * W)); return d >= wide ? 0 : d === 1 || wide === 1 ? rb - r0 : belts[1] - r0; };
    const B = box('sky', { side: -1, sw: .22, fall: 0, seed: 7, top: cut, shade: q => { const { r, i, n } = q, h = 67.7 * (1 - (r - r0) / (foot - r0)), first = q.col === q.B.c0 + inset(r), last = q.col === q.B.c1 - 1 - inset(r);
      if (r < rb) { const up = (r - r0) / (rb - r0), k = q.face ? .5 : .62 + .5 * up;
        if (q.k === 0) return edge(q, first ? '/' : last ? '\\' : '=', [206, 220, 255], q.face ? .7 : 1); if (first || last) return edge(q, first ? '(' : ')', [150, 170, 226], first ? .6 : 1);
        if ((q.col - q.B.c0) % 3 === 0 && W > 6) return edge(q, '|', [178, 196, 246], k); return edge(q, r - r0 === (rb - r0 >> 1) ? '-' : ' ', [128, 148, 214], k); }
      if (r === rb) { q.ch = '='; q.c = mul([196, 212, 255], q.face ? .14 : .36); q.glow = q.face ? .4 : .75; return; }
      const lean = y => Math.min(n - 3 >> 1, Math.round(clamp((67.7 * (1 - (y - r0) / (foot - r0)) - 50) / 12, 0, 1) * n * .24)), a = Math.max(lean(r), q.face ? 0 : inset(r) && 1), L = a, Rr = n > 5 ? n - 2 - (inset(r) ? 0 : 0) - lean(r) : n - 1 - a, bend = a !== lean(r + 1);
      if (belts.includes(r)) { const x = !q.face && (i === L || i === Rr); q.ch = x ? '#' : '='; q.c = mul([190, 204, 255], q.face ? .08 : x ? .34 : .24); q.glow = .5; return; }
      if (q.face) { if (first) return edge(q, '|', [92, 108, 190], .8); return ink(q, mod(q.f, 4) === 1 ? '=' : ' ', [74, 92, 196]); }
      if (i === L) return edge(q, bend ? '/' : '|', lineC); if (i === Rr) return edge(q, bend ? '\\' : '|', lineC);
      if (i < L || i > Rr) return ink(q, i === 0 || last ? '|' : mod(q.f, 4) === 1 ? '=' : ' ', [56, 94, 224], .95);
      const c = mix([84, 86, 182], [138, 172, 238], smooth(20, 62, h));
      if (homes(q, { lit: h > 50 ? .24 : h > 38 ? .34 : .28, wide: 2, from: 6, k: .95 })) return;
      if (h > 62) return ink(q, ' ', c);
      if (h > 50) return ink(q, mod(q.f, 2) ? '-' : i === L + 1 ? ':' : ' ', c, mod(q.f, 4) === 1 ? 1.2 : .75);             // smooth glass
      if (h > 38) return ink(q, mod(q.f, 2) ? (i - L) % 3 === 0 ? ' ' : '-' : i === L + 1 ? ':' : ' ', c, 1.15);              // short balconies
      ink(q, mod(q.f, 2) ? i === L + 1 ? '-' : '=' : i === Rr - 1 ? ':' : ' ', c, 1.05); } });            // long balconies
    pair(B); for (let c = B.f0; c < B.f1; c++) C.lamp(c, rb - 1, [90, 120, 220], .35); art((B.c0 + B.c1) / 2 - 1.5, B.r0 - 1, ['_|_'], [130, 144, 196]); };
  // Sugar Wharf's two tall ones: dark glass, pale balconies gathered in drifting patches, slab ends sticking out at the corners
  const sugar = (id, pale, deep, wave, arm) => { const B = box(id, { side: -1, sw: .24, home: 1, shade: q => { const w = wave(q.face ? q.i - 3 : q.i, q.f), odd = mod(q.f, 2);
      if (q.k === 0) return edge(q, '=', pale, q.face ? .5 : 1.1); if (q.k === 1) return ink(q, q.i % 2 ? ' ' : '|', deep, 1.2);
      if ((q.edge > 0 || q.face && q.i === 0) && !odd) return ink(q, ' ', deep); if (homes(q, { lit: .24, from: 3 })) return;
      if (w > .25) return ink(q, odd ? '=' : w > .95 ? '-' : ' ', pale, q.face ? 1.1 : 1); ink(q, odd ? '-' : ' ', deep, q.face ? 1.5 : 1.1); } });
    top(B, .5, arm, [116, 126, 168]); beacon(C, B.f0 + 1, B.r0 - 1, .8); };
  const east = () => {
    sugar('sugar1', [168, 172, 220], [62, 66, 134], (i, f) => Math.sin(f * .55 + i * .9) + .7 * Math.sin(f * .24 - i * .5 + 2) + .25, ['-.-.']);
    sugar('sugar2', [136, 178, 214], [40, 72, 130], (i, f) => 1.6 - Math.abs(i - 3 - 2.2 * Math.sin(f * .3 + .6)) * .62, ['.-.-']);
    // the blue office block: a dark west face, a broad front of flat panes that catches one slanting gleam
    let B = box('sugar3', { side: -1, sw: .2, shade: q => { if (q.k === 0) return edge(q, '=', q.face ? [50, 80, 160] : [104, 156, 250]); if (q.face) return ink(q, mod(q.f, 3) ? q.i === 0 ? '|' : ' ' : '-', [46, 74, 170], 1.1);
      if (office(q, { lit: .42, run: .12, gap: .42, c: [PAL.ice, PAL.cool, PAL.cream], from: 3, k: .8, mull: 5 })) return; const g = Math.exp(-Math.pow((q.i + q.f * .9 - q.n * .95) / 2.2, 2)), c = mix([34, 66, 166], [92, 148, 246], g);
      if (q.i % 5 === 4) return ink(q, '|', c, .9); ink(q, mod(q.f, 2) ? g > .5 ? '=' : '-' : g > .6 ? ':' : ' ', c); } }); top(B, .55, [':'], [80, 110, 190]); top(B, .85, ['!'], [80, 110, 190]);
    // an older brown tower: close upright piers, a plain cap
    B = box('east2', { side: -1, sw: .2, top: u => u < .12 || u > .84 ? 1 : 0, shade: q => { const c = [122, 88, 92]; if (q.k === 0) return edge(q, '=', q.face ? [70, 54, 62] : [150, 114, 112]); if (q.k < 3) return ink(q, '-', c, .8); if (q.i % 2 && homes(q, { lit: .34, wide: 1 })) return; ink(q, q.i % 2 ? mod(q.f, 3) ? ' ' : '-' : q.face ? ':' : 'I', c, .95); } }); top(B, .62, ['  /', '_/|'], [120, 104, 116]);
    // a pale stack of balconies, each pair of floors pushed the other way, a black box on top
    B = box('east1', { side: -1, sw: .16, home: 1, top: u => u < .22 || u > .8 ? 2 : 0, shade: q => { const deck = q.r - q.B.r0, x = q.col - q.B.c0, W = q.B.W, way = mod(q.f, 4) < 2;
      if (deck < 2) return deck ? ink(q, x % 2 ? 'H' : ':', [66, 72, 108], 1.2) : edge(q, '=', [92, 100, 140]); if (deck === 2) return edge(q, '=', [196, 200, 224]);
      if (mod(q.f, 2)) return ink(q, way ? x === W - 1 ? ' ' : '=' : x === 0 ? ' ' : '=', way ? [158, 164, 194] : [116, 124, 164], q.face ? 1.6 : 1.1);
      if (x === 0 || x === W - 1) return ink(q, ' ', [90, 96, 134]); if (homes(q, { lit: .36, from: 1 })) return; ink(q, x % 3 === 1 ? '|' : ' ', [84, 92, 132], .8); } }); doors(B, [.4]);
    // the low blocks at the water: a long green glass slab behind, white framed fronts before it, each with a dark flank
    const slab = Math.max(3, Math.round(3.6 * C.v)), step = Math.max(9, Math.round(10.2 * C.u));
    B = box('low', { side: -1, sw: .04, home: 1, top: u => u < .13 ? slab : 0, shade: q => { const deck = q.r - q.B.r0, x = q.col - q.B.c0, p = x % step, fl = Math.round(step * .42), white = [190, 206, 232];
      if (deck < slab) { if (deck === 0) return edge(q, '=', [96, 176, 178]); if (homes(q, { lit: .22, from: 1 })) return; return ink(q, x % 6 === 0 ? '|' : deck % 2 ? '-' : ' ', [48, 112, 124], .9); }
      if (p < fl) { if (deck === slab) return ink(q, '_', [90, 112, 158]); if (homes(q, { lit: .34, from: 1 })) return; return ink(q, mod(deck - slab, 2) ? p % 2 ? '.' : ':' : '-', [58, 84, 140]); }
      if (deck === slab) return edge(q, '=', white, 1.1); if (p === fl || p === step - 1) return edge(q, '|', white, .95); if (homes(q, { lit: .5, from: 1 })) return; ink(q, mod(deck - slab, 2) ? ' ' : (p - fl) % 3 ? '-' : '+', [96, 138, 196]); } });
    art(B.c0 + B.W * .24, B.r0 - 1, ['__'], [170, 180, 206]); art(B.c0 + B.W * .52, B.r0 - 1, ['_n_'], [130, 146, 180]); art(B.c0 + B.W * .92, B.r0 - 1, ['I', 'I'], [120, 92, 92]); doors(B, [.09, .3, .52, .74, .93]); };
  return { star, prestige, skytower: (...a) => K.slim(skytower)(...a), east };
});
