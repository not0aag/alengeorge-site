/* The CN Tower and TD Terrace. */
SKY.MAP = [{ id: 'td_terrace', x: SKY.SIZE.td[0], w: SKY.SIZE.td[1], h: SKY.SIZE.td[2] }];
SKY.parts.heroes = (() => {
  const { clamp, lerp, smooth, interp, hash, noise } = SKY, { mul, add, mix } = SKY.tools;

  // ---- CN Tower. Full width of the concrete, % of height (nearly straight high up, opening fast at the foot)
  const HS = [0, 3, 8, 15, 23.3, 29.5, 35.6, 43, 52.8, 60.7], WS = [8.9, 8, 7.2, 6.4, 5.8, 5.05, 4.45, 3.8, 3.3, 3.1], TURN = 41;
  const cn = C => {
    const { rows, u, v } = C, cx = (C.L.cx - 3) / 6, hAt = r => Math.max(0, (rows - r - .5) / v - SKY.SHORE), row = h => Math.floor(rows - (h + SKY.SHORE) * v), cv = SKY.font().cover;
    const ink = (d, r, ch, q, glow, wave) => C.put(cx + d, r, ch, mul(q, Math.max(.16, cv[ch.charCodeAt(0)])), glow, wave);
    const line = h => h < TURN ? mix([96, 168, 255], [255, 98, 208], smooth(TURN - 5, TURN, h)) : mix([255, 98, 208], [255, 70, 74], smooth(TURN, TURN + 5, h));
    const spill = h => mix([12, 62, 236], [190, 18, 46], smooth(TURN - 5, TURN + 5, h));
    const small = v < .9, R = Math.max(small ? 4 : 5, Math.round(8.3 * u / 2 - .5));
    const pod = small ? ['rim', 'ring', 'glass', 'cap', 'lamps'] : ['rim', 'ring', 'ring2', 'glass', 'sill', 'glass', 'cap', 'drum', 'lamps'], foot = row(60.9);
    // shaft: a lit left flank, two dark grooves, the light line in the right one, a shaded right flank
    for (let r = foot + 1; r < rows; r++) { const h = hAt(r), hw = interp(h, HS, WS) * u / 2, n = Math.round(hw), q = line(h), low = 1 - smooth(0, 30, h), hi = smooth(38, 60, h), g1 = n > 2 ? -Math.max(1, Math.round(hw * .34)) : -9;
      for (let d = -n - 1; d <= n + 1; d++) { const f = clamp(hw - Math.abs(d) + .5); if (f < .15) continue; C.dim(cx + d, r, 0);
        const head = t => { const p = ((t / 7) % 1) * 104 - 10, z = p - h; return z > 0 ? Math.exp(-z / 9) : Math.exp(-z * z / 5); };
        if (d === 1) { ink(d, r, 'HMHN'[r & 3], q, .8, t => .88 + .5 * head(t)); continue; }
        if (d === 2 && hw > 2.6) { ink(d, r, 'IHIl'[r & 3], mul(spill(h), 1.05), .5); continue; }
        const lit = mix([48, 76, 196], [150, 44, 84], hi), dark = mix([14, 20, 66], [44, 10, 32], hi);
        let k = d === g1 || d === 0 && n > 3 ? .02 : d < g1 || g1 === -9 && d < 0 ? lerp(.45, .95, Math.pow(clamp(-d / Math.max(1, hw)), 1.4)) : d < 1 ? .34 : .1 + .3 * Math.pow(clamp((d - 1) / Math.max(1, hw - 1)), 2);
        k *= (.7 + .4 * low) * (.84 + .32 * noise(d * .7 + 9, h * .4)); let c = mix(dark, lit, k); c = add(c, spill(h), .9 * Math.exp(-Math.abs(d - 1) * .85) * (d === g1 ? .35 : 1));
        ink(d, r, f < .6 ? (d < 0 ? 'J' : 'L') : d === g1 ? '!' : k > .55 ? 'HNHUM'[(r * 3 + d + 50) % 5] : k > .25 ? 'IHlI'[(r + d + 50) & 3] : ':|!:'[(r * 2 + d + 50) & 3], mul(c, f < .6 ? .55 : 1), .1); } }
    for (const h of [14, 24, 34, 47]) { const n = Math.round(interp(h, HS, WS) * u / 2), r = row(h); for (const d of [-n, n]) ink(d, r, '*', [255, 60, 60], .3, SKY.pulse(d, r, 2.4)); }
    // pod, row by row
    const put = (r, w, l, mid, e, f, glow, wave) => { for (let d = -w; d <= w; d++) { const s = d === -w ? l : d === w ? e : mid[(d + 400) % mid.length]; if (s !== ' ') ink(d, r, s, f(d / w, d), glow, wave); else C.put(cx + d, r, ' ', [0, 0, 0]); } };
    const round = (a, b) => t => mix(a, b, Math.pow(Math.abs(t + .12), 1.7)), breathe = t => .95 + .07 * Math.sin(t * .9 + 1.2);
    let r = foot; for (const k of pod) {
      if (k === 'rim') put(r, R - 2, '\\', '=', '/', round([255, 214, 204], [232, 92, 104]), .55, breathe);
      if (k === 'ring') put(r, R, '(', '@', ')', round([255, 74, 72], [226, 18, 48]), .95, breathe);
      if (k === 'ring2') put(r, R, '(', '#', ')', round([242, 44, 58], [150, 10, 40]), .5, breathe);
      if (k === 'glass') put(r, R, '[', 'H:', ']', (t, d) => d & 1 ? mix([92, 116, 220], [40, 46, 124], t * t) : mix([255, 226, 180], [160, 104, 96], t * t), .16);
      if (k === 'sill') put(r, R, '[', '=', ']', round([84, 70, 176], [36, 26, 92]), .05);
      if (k === 'cap') put(r, R - 1, '/', '#', '\\', round([184, 176, 246], [70, 64, 158]), .1);
      if (k === 'drum') put(r, R - 3, '[', 'H', ']', round([210, 170, 214], [96, 60, 128]), .1);
      if (k === 'lamps') for (let d = -R + (small ? 1 : 2); d <= R - (small ? 1 : 2); d++) { const on = (d + R) % 2 === 0; if (on) ink(d, r, '*', [255, 240, 224], .75, t => .85 + .18 * Math.sin(t * (1 + .4 * hash(d, 4)) + 6 * hash(d, 7))); }
      r--; }
    // upper shaft, sky pod, mast
    const colR = row(80.8), s1 = row(89.1), s2 = row(92), tip = row(99.6);
    for (let y = colR + 1; y <= r; y++) { const t = (y - colR) / (r - colR), q = mix([222, 26, 48], [255, 96, 92], t * t); ink(0, y, 'HMHN'[y & 3], q, .5); ink(-1, y, 'JI'[y & 1], mul(q, .82), .2); ink(1, y, 'LI'[y & 1], mul(q, .5), .1); }
    put(colR, 2, '(', '@', ')', round([255, 170, 150], [236, 40, 60]), .7); put(colR - 1, 2, '(', '=', ')', round([255, 110, 104], [190, 24, 48]), .4); put(colR - 2, 1, '/', 'A', '\\', round([255, 130, 118], [200, 30, 50]), .3);
    for (let y = tip; y < colR - 2; y++) ink(0, y, y > s1 ? 'H' : y > s2 ? 'I' : '|', y > s1 ? [246, 44, 60] : y > s2 ? [222, 34, 54] : [204, 32, 52], y > s1 ? .5 : .3);
    ink(0, s1, '#', [255, 120, 110], .4); ink(0, tip - 1, '*', [255, 236, 228], 1, t => .45 + .75 * Math.pow(.5 + .5 * Math.cos(t / 3.6 * 6.2832), 3));
  };

  // ---- TD Terrace: a glass sail, highest at its left corner. Beads up both edges and along the curve, green light broken up floor by floor
  const PRO = [[0, 1], [.246, 1], [.343, .982], [.457, .958], [.6, .932], [.714, .91], [.817, .884], [.897, .857], [.96, .82], [1, .76]];
  const td = C => {
    const o = SKY.MAP[0], H = (o.h + SKY.SHORE) * C.v, at = u => { for (let i = 1; i < PRO.length; i++) if (u <= PRO[i][0]) return lerp(PRO[i - 1][1], PRO[i][1], (u - PRO[i - 1][0]) / (PRO[i][0] - PRO[i - 1][0])); return .76; };
    const crown = Math.round(H * .30), cv = SKY.font().cover;
    const B = C.box({ x: o.x, w: o.w, h: o.h, seed: 9, side: 0, top: u => (1 - at(u)) * H, shade: q => {
      const y = q.r - q.B.r0, k = 1 - smooth(crown - 2, crown + 2, y), n = noise(q.i * .22 + 3, y * .5), dark = add(mul([3, 30, 18], k * (.7 + .7 * n)), mul([5, 12, 38], (1 - k) * (.7 + .6 * n)));
      q.c = dark; q.m = 'pane'; q.a = [40, 90, 70];
      if (y < crown && q.k > 0) { const band = y % 2 === 1, br = hash(y, 3) , g = noise(q.i * .28 + y * 7.7, y * 3.1), cut = band ? .30 : .56; // long bars on every other floor, short ones between
        if (g > cut) { const hot = band ? lerp(.62, 1.1, br) * smooth(cut, cut + .16, g) : .42; const e = mix([4, 74, 34], [64, 214, 116], clamp(hot)); q.c = hot > .95 ? add(e, [40, 24, 40]) : e; q.ch = hot > .6 ? '=' : '-'; q.c = mul(q.c, Math.max(.16, cv[q.ch.charCodeAt(0)]) * 1.75); q.glow = 1.5 * hot; const ph = q.u * .8 + y * .05; q.wave = t => .72 + .48 * Math.pow(.5 + .5 * Math.cos((t / 7.5 - ph) * 6.2832), 2); }
        else { q.c = [3, 34, 18]; q.ch = '-'; } }
      else if (y >= crown) { const f = y - crown, l = 1 - .5 * smooth(0, H - crown, f), run = hash((q.i / 4) | 0, f, 5), on = hash(f, 8) < .5 ? .62 : .2;
        if (f % 3 === 0) { const gr = Math.exp(-f / 26); q.c = mul(mix([46, 66, 96], [26, 120, 72], gr), l * .7); q.ch = '-'; q.glow = .12 * gr; }
        else if (f % 3 === 1 && run < on) { q.c = mul(run < .1 ? SKY.PAL.gold : run < .4 ? SKY.PAL.ice : SKY.PAL.cool, l * (.6 + .4 * hash(q.i, f))); q.m = 'pane'; q.a = [10, 10, 10]; } }
    } });
    // the beads
    const bead = (c, r, ch, k) => C.put(c, r, ch, mul([232, 255, 226], k * Math.max(.16, cv[ch.charCodeAt(0)])), .5 * k, t => .94 + .08 * Math.sin(t * (.7 + .5 * hash(c, r)) + 6 * hash(r, c)));
    const Y = c => B.r0 + (1 - at(clamp((c + .5 - B.c0) / B.W))) * H + .35;
    for (let c = B.c0 + 1; c < B.c1 - 1; c++) { const y = Y(c), y2 = Y(c + 1), r = Math.floor(y), f = y - r, st = y2 - y; for (let q = B.r0 - 1; q < r; q++) if (q >= B.roof(c)) C.put(c, q, ' ', [0, 0, 0]); bead(c, r, st > .7 ? '\\' : f < .3 ? "'" : f < .66 ? '-' : '_', 1); if (Math.floor(y2) > r + 1) bead(c, r + 1, '\\', 1); }
    bead(B.c0, B.r0, '.', 1); const e = C.rows; for (let r = B.r0 + 1; r < e; r++) bead(B.c0, r, '|', 1 - .8 * smooth(.2, .75, (r - B.r0) / H)); for (let r = Math.floor(Y(B.c1 - 1)); r < e; r++) bead(B.c1 - 1, r, '|', 1 - .8 * smooth(.2, .75, (r - B.r0) / H));
  };
  return { cn, td };
})();
