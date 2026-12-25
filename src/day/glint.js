/* The sun caught in glass: when it stands low, its reflection runs over the towers that face it, one after another, and every edge towards the sun gets a thin warm rim. */
SKY.dayGlint = (() => {
  const { lerp, smooth, hash } = SKY; let sets, rim, dots, gilt, sail;
  // tower, the hour its flash is brightest, how long it lasts in hours. gem: the facade is cut like a gem (CIBC Square), so whole facets light up one below the other; on all others a column moves across
  const MORNING = [['td', 6.3, .6], ['ltower', 6.5, .5], ['rbpS', 7.5, 3.8], ['rbpN', 7.3, 3.6], ['oneyork', 6.66, .5], ['rbc', 6.84, .5], ['sky', 7, .6], ['ice', 7.16, .45], ['cibcR', 7.34, .55, 1], ['ritz', 7.46, .5], ['cibcL', 7.62, .5, 1], ['rbcwp', 7.78, .45]];
  const EVENING = [['rbcwp', 18.85, .5], ['ritz', 19, .5], ['cibcL', 19.16, .55, 1], ['rbpS', 18.7, 4], ['rbpN', 18.9, 3.8], ['stregis', 19.3, .5], ['tenyork', 19.46, .5], ['sky', 19.62, .6], ['rbc', 19.78, .5], ['cibcR', 19.94, .55, 1], ['td', 20.12, .65], ['teal', 20.28, .5], ['delta', 20.42, .5]];
  const init = S => { const L = S.L, { cols, wl } = L, names = Object.keys(SKY.SIZE), code = S.still.code, all = {}, e = L.phone ? 3 : 6;
    rim = [[], []]; dots = [[], []]; sail = S.sail || []; const drawn = new Set(sail);
    gilt = []; for (let i = 0; i < wl * cols; i++) if ((S.own[i] === SKY.ID.rbpS || S.own[i] === SKY.ID.rbpN) && !S.sky[i] && !S.seam[i]) gilt.push(i);
    for (let i = 0; i < wl * cols; i++) { if (S.sky[i]) continue; const id = names[S.own[i] - 1], c = i % cols, d = Math.min(c, cols - 1 - c); if (!id || d < 2) continue; (all[id] = all[id] || []).push(i);
      const fade = smooth(-.5, e, d) * smooth(wl, wl - 16, i / cols); const kind = (SKY.SKIN[id] || SKY.SKIN._near).k, hold = id === 'cn' ? 1.3 : kind === 'glass' || kind === 'metal' ? 1.15 : kind === 'slab' ? .92 : .8;
      // the rim lies on the nearer building; the letter beyond it is the dark seam, or sky
      if (!S.seam[i] || drawn.has(i)) for (const s of [0, 1]) { const j = i + (s ? -1 : 1); if (S.sky[j] || S.own[j] !== S.own[i] && S.lay[j] < S.lay[i]) rim[s].push(i, fade * hold * (1 - .62 * smooth(.2, .75, (S.floor[i] || 0) / (wl - L.row(SKY.SIZE[id][2])))) * (.88 + .24 * hash(c >> 2, i / cols >> 2, 71))); }
      const g = SKY.SKIN[id] && SKY.SKIN[id].k === 'glass' && (code[i] === 32 || S.lamp[i]); if (g) for (const s of [0, 1]) if (hash(c, i / cols | 0, 72 + s) > .988) dots[s].push(i, (s ? 18.8 : 6.1) + 1.8 * hash(c, i / cols | 0, 74), fade); }
    sets = [MORNING, EVENING].map((list, s) => list.filter(a => all[a[0]] && all[a[0]].length > (a[0].startsWith('rbp') ? 4 : 60)).map(([id, at, len, gem]) => { const cells = all[id]; let a = 1e9, b = 0, top = 1e9, end = 0; for (const i of cells) { const c = i % cols, r = i / cols | 0; a = Math.min(a, c); b = Math.max(b, c); top = Math.min(top, r); end = Math.max(end, r); }
      // each cell: how far it lies from the sun-side edge, and how well it mirrors: panes well, piers little, the shaded foot not at all
      const n = cells.length, x = new Float32Array(n), g = new Float32Array(n), w = b - a + 1; let row = -1, seen = 0, last = 0, facet = 0, had = 0, now = 0; const slot = [];
      cells.forEach((i, j) => { const c = i % cols, r = (i / cols | 0) - top, end1 = end - top + 1; x[j] = s ? c - a : b - c; g[j] = (code[i] === 32 || S.lamp[i] ? 1 : .5) * (.8 + .2 * hash(c, r, 76)) * smooth(-1, 3, r) * smooth(1, .5, r / end1) * smooth(-.5, e, Math.min(c, cols - 1 - c));
        if (!gem) return; if (r !== row) { had = now; row = r; seen = last = now = 0; } // a facet starts at a seam and ends at the next: under a peak on the west tower, over a valley on the east one
        if (S.lamp[i] && S.way[i] !== 3 && (code[i] === 47 || code[i] === 92)) { seen++; last = code[i]; } const inside = seen === 1 && last === (id === 'cibcR' ? 92 : 47) && S.way[i] === 0; if (inside && !now) { now = 1; if (!had) facet++; } slot.push(inside ? facet : 0); if (inside) g[j] = .9; else g[j] = 0; });
      // Royal Bank Plaza has gold in its glass: the glint is gold, fills the bright side of every fold and glides down the tower, for two hours or more
      const gold = id.startsWith('rbp'); if (gold) cells.forEach((i, j) => { const c = i % cols - a, p = w < 10 ? 2 : 3, r = (i / cols | 0) - top; x[j] = w * r / (end - top + 1) * 1.6; g[j] = S.seam[i] ? 0 : (c % p === 0 ? 1.25 : .42) * smooth(-.5, e, Math.min(i % cols, cols - 1 - i % cols)) * (.86 + .14 * hash(c, r, 77)); });
      if (gem) slot.forEach((k, j) => x[j] = w * (.1 + .6 * (k - 1) / Math.max(1, facet - 1)));
      return { at, len: len / 2, w, cells: Int32Array.from(cells), x, g, gold, wide: gold ? w * .55 : gem ? w * .3 : .8 + w * .08 }; })); };
  // called every other frame: may add light to D, the daylight of every cell (3 numbers each). l is the moment (day/clock.js)
  const frame = (S, l, D) => { const alt = l.alt, sun = S.sunlit, day = smooth(0, .3, l.k);
    // gold stays gold in any light: the blue of the sky would turn it olive, so its light is taken as it comes and given back in the colour of the metal
    for (const i of gilt) { const q = i * 3, a = D[q], b = D[q + 1], v = Math.max(a, b) * (1.1 + .28 * day * (1 - l.hit[0])); D[q] = lerp(a, v * 1.08, day); D[q + 1] = lerp(b, v * .775, day); D[q + 2] = lerp(D[q + 2], v * .24, day); }
    // the curved edge of the L Tower: a line of drawn letters, white in daylight
    const soft = (l.amb[0] + l.amb[1] + l.amb[2]) / 3; for (const i of sail) for (let j = 0, q = i * 3; j < 3; j++) D[q + j] = l.amb[j] * .25 + soft * .6 + l.sun[j] * l.hit[0] * .4 * sun[i];
    if (alt < -2 || alt > 42) return; const s = l.side > 0 ? 0 : 1, warm = smooth(0, 25, alt), R = 255, G = lerp(142, 222, warm), B = lerp(62, 150, warm), low = smooth(-.5, 3, alt) * smooth(29, 23, alt);
    const gild = (i, k) => { const q = i * 3; D[q] += 255 * k; D[q + 1] += 178 * k; D[q + 2] += 58 * k; }, hot = s ? [255, lerp(128, 190, warm), lerp(48, 110, warm)] : [255, lerp(150, 200, warm), lerp(104, 150, warm)], edge = (i, k) => { const q = i * 3; D[q] += hot[0] * k; D[q + 1] += hot[1] * k; D[q + 2] += hot[2] * k; };
    const add = (i, k) => { const q = i * 3; D[q] += R * k; D[q + 1] += G * k; D[q + 2] += B * k; };
    // the reflection crosses the front from the sunny edge, rising and fading as it goes
    const rich = smooth(-.5, 3, alt) * smooth(42, 30, alt); for (const T of sets[s]) { const low_ = T.gold ? rich : low; if (low_ <= 0) continue; const u = (l.h - T.at) / T.len; if (u <= -1 || u >= 1) continue; const k = .95 * low_ * (1 - u * u) * (1 - u * u), x0 = T.w * (T.gold ? .45 + .6 * u : .42 + .34 * u), iw = 1 / T.wide, put = T.gold ? gild : add, { cells, x, g } = T; for (let j = 0; j < cells.length; j++) { const z = (x[j] - x0) * iw, f = 1 / (1 + z * z), v = k * f * f * g[j]; if (v > .012) put(cells[j], v); } }
    // single windows, each once
    if (low > 0) { const A = dots[s]; for (let j = 0; j < A.length; j += 3) { const u = (l.h - A[j + 1]) / .16; if (u > -1 && u < 1) add(A[j], .7 * low * A[j + 2] * (1 - u * u) * (1 - u * u)); } }
    const gold = .46 * smooth(-1.8, 3, alt) * smooth(23, 10, alt); if (gold > 0) { const A = rim[s]; for (let j = 0; j < A.length; j += 2) { const i = A[j]; edge(i, gold * A[j + 1] * Math.max(.15, 1 - D[i * 3] / 190)); } } };
  return { init, frame };
})();
