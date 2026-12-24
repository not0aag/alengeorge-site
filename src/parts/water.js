/* The harbour. Black water that only shows itself where the city breaks in it.
   Two ideas are learned from hanriver.py by @leo.code.art (credit, own code): pairs of fixed noise fields
   turned in phase (A cos p + B sin p) so water lives without sliding, and a light column whose centre is
   pushed sideways by the waves, row by row.
   init: 1. five wave fields in perspective, two halves each. 2. a table `src`: for every water cell the light that
   would stand there on calm water (city turned over, smeared downward, widened, heroes added).
   frame: turn the fields, let the slope push the look-up into `src`, let the facets cut it into dashes. */
SKY.parts.water = (() => {
  const { noise, clamp, smooth, hash } = SKY, PAL = SKY.PAL, lum = (r, g, b) => r * .25 + g * .64 + b * .11;
  // length and thickness in cells at the shore and at the viewer's feet, seconds per turn, how far the turn runs ahead down the rows
  const WAVES = [
    { l: [18, 66], h: [1.6, 5.6], T: 14, run: 1.9 },   // 0 swell
    { l: [9, 38], h: [.9, 2.8], T: 9.4, run: 2.6 },  // 1 long
    { l: [3.8, 18], h: [.6, 1.7], T: 7, run: 0 },    // 2 tilt
    { l: [1.9, 8.5], h: [.5, 1.05], T: 4.7, run: 0 },  // 3 facet
    { l: [1.0, 3], h: [.5, .7], T: 3.3, run: 0 } ];  // 4 fine
  let W = null;

  const init = S => {
    const { L } = S, cols = L.cols, wl = L.wl, n = L.rows - wl, nh = Math.min(n, Math.round((33 - SKY.SHORE) * L.V / 9)), N = cols * n, M = S.mean, sc = L.phone ? .72 : cols / 240;
    // ---- waves
    const F = WAVES.map((w, k) => {
      const A = new Float32Array(N), B = new Float32Array(N), ph = new Float32Array(n);
      for (const [D, o] of [[A, 11 + k * 37], [B, 143 + k * 29]]) {
        let v = 0, m = 0, q = 0;
        for (let j = 0; j < n; j++) { const u = Math.min(1, j / (nh - 1)), e = Math.pow(u, .85), len = (w.l[0] + (w.l[1] - w.l[0]) * e) * sc, th = w.h[0] + (w.h[1] - w.h[0]) * e; v += 1 / th; ph[j] = -w.run * v;
          for (let c = 0; c < cols; c++) { const x = (c - cols * .5) / len; const y = noise(x + o, v + o * 1.7) + noise(x * 1.31 + o * 2.3 + 50, v * 1.17 + o) - 1; D[j * cols + c] = y; m += y; q += y * y; } }
        m /= N; const sd = Math.sqrt(q / N - m * m) || 1; for (let i = 0; i < N; i++) D[i] = (D[i] - m) / sd;
      }
      return { A, B, ph, T: w.T };
    });
    // ---- the light on calm water
    const src = new Float32Array(N * 3), kk = 100 * L.V / 9 / (nh * .98); // city rows per water row: the whole tower fits in the harbour
    const wt = new Float32Array(wl), row = new Float32Array(cols * 3), hold = new Float32Array(N), wide = new Float32Array(N * 3);
    const gaussX = (a, o, s, out) => { const r = Math.ceil(s * 2.6), w = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / 2 / s / s); w.push(v); t += v; }
      for (let c = 0; c < cols; c++) for (let q = 0; q < 3; q++) { let v = 0; for (let i = -r; i <= r; i++) v += a[clamp(c + i, 0, cols - 1) * 3 + q] * w[i + r]; out[o + c * 3 + q] = v / t; } };
    const make = () => new Float32Array(cols * 3), row2 = make(), far = make(), [nearA, nearB, farA, farB] = [make(), make(), make(), make()];
    // light of one patch of city as seen j rows down: soft average round the mirrored height, bright cells count more
    const band = (j, spread, c0, c1, fit, out, o) => { const m = kk * (j + .6); let t = 0; for (let r = 0; r < wl; r++) { const d = Math.log((wl - r + 1.5) / (m + 1.5)) / spread; t += wt[r] = Math.exp(-d * d / 2); }
      for (let c = c0; c < c1; c++) { let R = 0, G = 0, B = 0; for (let r = 0; r < wl; r++) { const w = wt[r] / t; if (w < 1e-4) continue; const i = (r * cols + c) * 3; if (S.sky[i / 3]) continue; const l = lum(M[i], M[i + 1], M[i + 2]); if (!fit(M[i], M[i + 1], M[i + 2])) continue; const k = w * Math.min(2.6, l / 60); R += M[i] * k; G += M[i + 1] * k; B += M[i + 2] * k; } const q = o + (c - c0) * 3; out[q] = R; out[q + 1] = G; out[q + 2] = B; } };
    const td = (SKY.MAP || []).find(b => b.id === 'td_terrace') || { x: 48.1, w: 13.2, h: 47.5 }, tx = L.X(td.x) / 6 - .5, cx = L.cx / 6 - .5;
    const green = (r, g, b) => g > r * 1.25 && g > b * 1.18 && g > 30, cool = (r, g, b) => b >= r && !green(r, g, b), hot = (r, g, b) => r > b;
    for (let j = 0; j < n; j++) { const u = Math.min(1, j / (nh - 1));
      // red light and blue light are gathered apart: where both land the stronger keeps its colour, so no mud and no lilac
      band(j, .62 + .3 * u, 0, cols, cool, row, 0); band(j, .62 + .3 * u, 0, cols, hot, row2, 0);
      const sn = (.6 + 1.3 * u) * Math.sqrt(sc), sf = (6 + 9 * u) * sc; gaussX(row, 0, sn, nearA); gaussX(row2, 0, sn, nearB); gaussX(row, 0, sf, farA); gaussX(row2, 0, sf, farB);
      for (let c = 0; c < cols; c++) { const p = c * 3, i = (j * cols + c) * 3, a = nearA[p] + nearA[p + 1] + nearA[p + 2], b = nearB[p] + nearB[p + 1] + nearB[p + 2], A = farA[p] + farA[p + 1] + farA[p + 2], B = farB[p] + farB[p + 1] + farB[p + 2];
        const ka = smooth(.42, .7, a / (a + b + .01)), kb = 1 - ka, e = a * (.25 + ka) + b * (.25 + kb), k = Math.max(0, e - .7 * (A + B)) / (e + 1) * 2.4 + .1, fa = smooth(.25, .75, A / (A + B + .01)); // and columns part from each other
        for (let q = 0; q < 3; q++) { src[i + q] = (nearA[p + q] * (ka + .06) + nearB[p + q] * (kb + .06) * 1.6) * k; wide[i + q] = farA[p + q] * (.3 + fa) + farB[p + q] * (1.3 - fa); } } }
    // the sky lies on the water too: low clouds near the shore, higher ones toward the viewer
    const sheen = new Float32Array(N * 3); { const a = make(), o = make(); for (let j = 0; j < n; j++) { const m = kk * (j + 1) + 9; a.fill(0); for (let c = 0; c < cols; c++) { let t = .01; for (let r = 0; r < wl; r += 2) { const i = r * cols + c; if (!S.sky[i]) continue; const d = (wl - r - m) / (7 + .3 * m), w = Math.exp(-d * d); t += w; for (let q = 0; q < 3; q++) a[c * 3 + q] += M[i * 3 + q] * w; } t = Math.max(t, 3); for (let q = 0; q < 3; q++) a[c * 3 + q] /= t; } gaussX(a, 0, 12 * sc, o); sheen.set(o, j * cols * 3); } }
    const hs = sheen.reduce((a, b) => a + b, 0) / N / 3, hg = 17 / Math.max(3, hs);
    // same exposure whatever the city above weighs
    const ls = []; for (let i = 0; i < N; i++) ls.push(lum(src[i * 3], src[i * 3 + 1], src[i * 3 + 2])); ls.sort((a, b) => a - b); const gain = 230 / Math.max(4, ls[N * .94 | 0]);
    const wsum = wide.reduce((a, b) => a + b, 0) / N / 3, wg = 21 / Math.max(2, wsum);
    const vivid = (a, i, s, top) => { const l = (a[i] + a[i + 1] + a[i + 2]) / 3; let m = 0; for (let q = 0; q < 3; q++) { a[i + q] = Math.max(0, l + (a[i + q] - l) * s); m = Math.max(m, a[i + q]); } if (m > top) for (let q = 0; q < 3; q++) a[i + q] *= Math.pow(top / m, .75); };
    for (let j = 0; j < n; j++) { const u = Math.min(1, j / (nh - 1)), fall = 1.15 - .3 * u; for (let c = 0; c < cols; c++) { const i = (j * cols + c) * 3; for (let q = 0; q < 3; q++) { src[i + q] *= gain * fall; wide[i + q] = wide[i + q] * wg * (1 - .35 * u) + sheen[i + q] * hg * (.4 + .9 * u); } vivid(src, i, 1.6, 245); vivid(wide, i, 1.7, 100); } }
    // ---- the two heroes
    const one = new Float32Array(3 * cols), hero = (x, half, spread, fit, back, amp, w0, w1) => { for (let j = 0; j < n; j++) { const u = Math.min(1, j / (nh - 1)), c0 = clamp(Math.round(x - half), 0, cols - 1), c1 = clamp(Math.round(x + half) + 1, 1, cols); let h = [0, 0, 0], sum = [0, 0]; const got = fit.map((f, z) => { const g = [0, 0, 0]; band(j, spread, c0, c1, f, one, 0); for (let c = 0; c < (c1 - c0) * 3; c++) { g[c % 3] += one[c]; sum[z] += one[c]; } return g; }); h = fit.length > 1 && sum[1] > sum[0] * 1.25 ? got[1] : got[0];
        const m = Math.max(...h); h = m > .5 ? h.map(v => v / m) : back; const lo = Math.min(...h) * .95; h = h.map(v => (v - lo) / (1 - lo)); const p = amp(u), w = (w0 + (w1 - w0) * u) * Math.sqrt(sc), tail = 2 * w;
        for (let c = 0; c < cols; c++) { const d = Math.abs(c - x); if (d > tail * 5) continue; const k = Math.exp(-d * d / w / w), f = Math.max(0, .17 * Math.exp(-d / tail) - .02), i = (j * cols + c) * 3, own = Math.min(1, (k + f) * 16), keep = 1 - own; hold[i / 3] = Math.max(hold[i / 3] * keep, k); for (let q = 0; q < 3; q++) { src[i + q] = src[i + q] * keep + 255 * h[q] * p * (k + f); wide[i + q] = wide[i + q] * keep + own * (h[q] * 62 - (q === 2 && h[1] > .9 ? 9 : 0)); } } } };
    hero(cx, 3.6 * L.U / 6, .17, [cool, hot], [.12, .42, 1], u => 2.6 - .8 * u, 2.3, 4.6);
    const gx = clamp(tx, 3, cols - 4); hero(gx, td.w * L.U / 12 * .8, .5, [green], [.05, 1, .48], u => .7 + .45 * smooth(0, .22, u) - .55 * smooth(.45, 1, u), 3.0, 4.8);
    // ---- letters: how much of its cell each one inks, and which stroke a stretch of water likes
    const m = SKY.masks(6, 9), cover = new Float32Array(128); for (let k = 33; k < 127; k++) { let s = 0; for (let i = 0; i < 54; i++) s += m[k * 54 + i]; cover[k] = Math.max(.1, s / 54 / 255); }
    const hand = new Uint8Array(N); for (let j = 0; j < n; j++) for (let c = 0; c < cols; c++) { const v = noise(c / (5 * sc + 4 * j / nh) + j * 13.7, j * 1.3 + 7); hand[j * cols + c] = v < .42 ? 0 : v < .66 ? 1 : 2; }
    W = { S, F, level: new Uint8Array(N), n, nh, src, wide, hold, cover, hand, sc };
  };

  // strokes from faint to blazing, three hands
  const SETS = [" .._--~==+xXX#", " ..,_-~-=+=oXX", " .'-~-=~=+oxX#"].map(s => Array.from(s, c => c.charCodeAt(0)));
  const STEP = [2, 4.6, 8, 12.5, 18, 25, 34, 45, 59, 76, 97, 122, 152];
  const WHITE = [255, 156, 124, 214, 255, 232, 206, 244, 255], f = [0, 0, 0, 0, 0]; // what a light turns to when it burns: warm, minty or icy white
  const frame = (S, t) => {
    if (!W || W.S !== S) init(S);
    const { L } = S, { F, n, nh, level, src, wide, hold, cover, hand, sc } = W, cols = L.cols, code = S.code, ink = S.ink, cs = F.map(() => 0), sn = F.map(() => 0);
    for (let j = 0; j < n; j++) {
      const u = Math.min(1, j / (nh - 1)), shore = 1 - .93 * Math.exp(-j * j / 1.1), push = (1.1 + 3.4 * u) * sc ** .5, base = j * cols;
      for (let k = 0; k < 5; k++) { const p = 6.28318 * t / F[k].T + F[k].ph[j]; cs[k] = Math.cos(p); sn[k] = Math.sin(p); }
      for (let c = 0; c < cols; c++) {
        const i = base + c; if (S.land[L.wl * cols + i]) continue; for (let k = 0; k < 5; k++) f[k] = F[k].A[i] * cs[k] + F[k].B[i] * sn[k];
        const swell = f[0], long = f[1], tilt = f[2], facet = f[3], fine = f[4];
        // what the slope of the water looks at
        let x = c + push * (.25 * swell + .55 * long + .95 * tilt + .5 * facet); x = x < 0 ? -x : x; if (x > cols - 1.01) x = 2 * (cols - 1.01) - x; const x0 = x | 0, v = x - x0, a = (base + x0) * 3;
        // dashes: the light shows only where the facets lean our way
        let w = .37 + .2 * hold[base + x0] + .15 * swell + .25 * long + .30 * tilt + .30 * facet + .12 * fine; w = w < 0 ? 0 : w > 1.25 ? 1.25 : w; const g = (w * w * 1.25 + .05) * shore;
        let r0 = (src[a] * (1 - v) + src[a + 3] * v) * g, g0 = (src[a + 1] * (1 - v) + src[a + 4] * v) * g, b0 = (src[a + 2] * (1 - v) + src[a + 5] * v) * g;
        // the water itself: navy backs of the swell, the city's haze lying on them
        let s = .49 + .24 * swell + .22 * long + .16 * tilt + .1 * facet; s = s < 0 ? 0 : s; s *= s * shore; const q = i * 3, dim = 1 - Math.min(1, (r0 + g0 + b0) / 90);
        const spark = facet + .9 * fine + .8 * tilt + .4 * long - 3.1, sp = spark > 0 ? Math.min(1, spark) * 1.6 * shore : 0;
        r0 += (2 * s + .7 * wide[q] * (.85 * s + sp)) * dim; g0 += (5 * s + .7 * wide[q + 1] * (.85 * s + sp)) * dim; b0 += (17 * s + .7 * wide[q + 2] * (.85 * s + sp)) * dim;
        // letter by brightness, ink by what the letter leaves bare
        const l = r0 * .3 + g0 * .5 + b0 * .2; let k = level[i]; // a letter holds on a little before it changes, so nothing chatters
        while (k < 13 && l > STEP[k] * 1.07) k++; while (k > 0 && l < STEP[k - 1] * .93) k--; level[i] = k;
        const o = (L.wl * cols + i) * 3, h = SETS[hand[i]][k]; code[L.wl * cols + i] = h; if (h === 32) { ink[o] = ink[o + 1] = ink[o + 2] = 0; continue; }
        const e = 1 / cover[h]; r0 *= e; g0 *= e; b0 *= e; const m = Math.max(r0, g0, b0); if (m > 255) { const z = 255 / m, wht = Math.min(.62, (m / 255 - 1) * .3); const p = r0 > b0 && r0 > g0 ? 0 : g0 > b0 ? 3 : 6; r0 = r0 * z + (WHITE[p] - r0 * z) * wht; g0 = g0 * z + (WHITE[p + 1] - g0 * z) * wht; b0 = b0 * z + (WHITE[p + 2] - b0 * z) * wht; }
        ink[o] = r0; ink[o + 1] = g0; ink[o + 2] = b0;
      }
    }
  };
  return { init, frame };
})();
