/* The sky over one day. Two gradients stand side by side, one under the sun and one opposite it, each six colours from the horizon to the top; they change at their own pace and melt into each other across the picture.
   So the warm band starts in the sun's corner and spreads, while the blue shadow of the earth climbs on the other side with a belt of pink above it. Clouds are laid over it. Pure black at night. */
SKY.daySky = (() => {
  const { interp, hash, smooth } = SKY; let L, W, sk, lo, hi, dot;
  // height of the sun -> colours from the horizon up
  const ALT = [-17.5, -15.5, -12, -8, -4, 0, 4, 10, 20, 32, 45, 60], NIGHT = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], NOON = [[166, 128, 142], [146, 134, 162], [98, 134, 186], [44, 118, 188], [12, 92, 184], [4, 62, 160]]; // a clear azure that melts through light lavender into blush
  const DUSK = [NIGHT, [[10, 3, 3], [5, 2, 4], [2, 1, 5], [1, 1, 4], [0, 0, 3], [0, 0, 1]],
    [[74, 20, 10], [50, 12, 25], [22, 9, 38], [9, 8, 34], [3, 5, 23], [1, 2, 11]], [[118, 36, 12], [92, 24, 30], [50, 16, 54], [20, 13, 56], [7, 9, 41], [2, 5, 21]],
    [[184, 62, 8], [172, 48, 20], [128, 30, 56], [62, 22, 74], [22, 16, 62], [5, 9, 36]], [[230, 124, 12], [226, 104, 20], [192, 62, 44], [118, 38, 88], [42, 28, 98], [8, 17, 68]],
    [[250, 186, 26], [244, 158, 30], [204, 96, 50], [106, 54, 102], [30, 44, 112], [7, 27, 88]], [[230, 176, 56], [218, 146, 64], [170, 98, 94], [62, 68, 134], [13, 52, 128], [7, 37, 108]],
    [[228, 158, 66], [214, 136, 84], [164, 108, 124], [56, 84, 156], [11, 64, 150], [6, 46, 130]], NOON];
  const DAWN = [NIGHT, [[4, 2, 3], [3, 1, 3], [1, 1, 4], [0, 1, 4], [0, 0, 3], [0, 0, 1]],
    [[72, 30, 16], [50, 20, 26], [22, 14, 38], [8, 11, 38], [2, 6, 25], [1, 2, 12]], [[122, 58, 26], [104, 44, 38], [60, 32, 58], [20, 24, 62], [6, 14, 46], [2, 6, 24]],
    [[198, 108, 38], [194, 94, 54], [166, 74, 72], [84, 48, 94], [18, 33, 86], [5, 15, 50]], [[248, 172, 52], [240, 140, 64], [206, 100, 86], [114, 70, 116], [28, 52, 118], [7, 28, 84]],
    [[252, 202, 78], [246, 168, 78], [208, 116, 94], [98, 80, 138], [17, 66, 136], [7, 40, 106]], [[232, 194, 104], [186, 170, 126], [80, 138, 158], [28, 96, 150], [9, 66, 136], [6, 43, 112]],
    [[188, 134, 120], [180, 130, 134], [114, 146, 180], [20, 122, 184], [7, 88, 172], [5, 62, 150]], [[180, 122, 122], [176, 124, 136], [116, 144, 182], [21, 120, 186], [7, 88, 176], [4, 62, 154]], [[178, 116, 122], [175, 121, 136], [122, 141, 182], [26, 118, 186], [7, 87, 178], [4, 62, 156]], NOON];
  // the side away from the sun, evening and morning
  const FAR = [NIGHT, [[1, 1, 3], [1, 1, 3], [1, 1, 3], [1, 1, 3], [0, 0, 2], [0, 0, 1]],
    [[5, 6, 25], [5, 6, 26], [5, 6, 27], [4, 5, 24], [2, 3, 16], [1, 1, 8]], [[8, 11, 40], [9, 12, 44], [12, 13, 50], [12, 11, 46], [5, 7, 31], [2, 3, 16]],
    [[14, 26, 66], [20, 27, 72], [52, 29, 78], [58, 25, 72], [19, 15, 56], [4, 7, 31]], [[22, 42, 98], [72, 46, 104], [148, 50, 94], [76, 36, 100], [18, 23, 88], [5, 13, 58]],
    [[84, 62, 108], [156, 70, 96], [124, 60, 106], [48, 46, 116], [13, 33, 102], [6, 23, 77]], [[150, 92, 104], [142, 84, 116], [86, 78, 132], [34, 64, 130], [12, 49, 118], [6, 36, 102]],
    [[186, 124, 112], [176, 116, 124], [122, 118, 158], [38, 90, 160], [11, 62, 144], [7, 46, 126]], NOON];
  const AWAY = [...FAR.slice(0, 3), [[9, 13, 42], [12, 15, 46], [20, 17, 48], [20, 14, 44], [6, 9, 32], [2, 4, 17]],
    [[24, 36, 74], [54, 42, 78], [112, 54, 78], [80, 40, 80], [20, 26, 70], [4, 11, 38]], [[48, 60, 104], [138, 78, 100], [196, 92, 90], [90, 52, 106], [20, 36, 98], [5, 19, 66]],
    [[130, 98, 108], [208, 122, 88], [168, 98, 102], [62, 70, 134], [12, 48, 114], [6, 31, 88]], [[120, 130, 126], [96, 126, 138], [46, 106, 146], [17, 82, 142], [8, 58, 126], [6, 39, 104]],
    [[176, 124, 126], [166, 124, 140], [108, 140, 180], [19, 116, 182], [7, 83, 168], [5, 60, 148]], [[176, 118, 124], [170, 121, 138], [114, 141, 181], [21, 117, 185], [7, 86, 175], [4, 61, 153]], [[177, 115, 122], [173, 120, 137], [121, 140, 182], [26, 117, 185], [7, 86, 178], [4, 62, 156]], NOON];
  // clouds in three steps: the side in the light, the half light, the side in shade. By day white over blue grey; with a low sun molten amber, coral rose and cool violet; then nothing
  const LIT = [[0, 0, 0], [0, 0, 1], [5, 4, 12], [30, 16, 36], [158, 52, 56], [252, 112, 46], [255, 166, 58], [255, 206, 110], [252, 234, 200], [255, 253, 252]], BODY = [[0, 0, 0], [0, 0, 1], [3, 3, 10], [10, 10, 34], [28, 21, 62], [70, 36, 90], [98, 54, 102], [98, 80, 120], [118, 106, 138], [136, 118, 140]];
  const HALF = [[0, 0, 0], [0, 0, 1], [4, 3, 11], [22, 11, 38], [92, 30, 74], [184, 62, 86], [222, 92, 88], [208, 142, 118], [196, 176, 174], [198, 190, 200]];
  // the evening tables know nothing between 20 and 45 degrees; the morning's crisp blue needs two more steps there
  const ease2 = (a, b, k) => a.map ? a.map((v, i) => ease2(v, b[i], k)) : a + (b - a) * k; for (const T of [DUSK, FAR, LIT, BODY, HALF]) T.splice(9, 1, ease2(T[8], T[9], .5), T[9], T[9]);
  DUSK[9] = [[208, 142, 94], [196, 128, 108], [150, 122, 146], [44, 98, 170], [9, 74, 166], [5, 54, 146]]; // peach on the way from blush to gold
  // by day the blush is a long soft fade out of the blue, never a band: every table leans to NOON once the sun stands high
  for (const T of [DUSK, FAR, DAWN, AWAY]) for (const [i, k] of [[8, .35], [9, .5], [10, .85], [11, 1]]) T[i] = ease2(T[i], NOON, T === DUSK && i < 10 ? k * .4 : k);
  const SH = 16, TL = [], TD = [], TH = []; // the same colours for a sun a little lower (0) or higher (16) than it is: near the sun's low corner clouds catch the light first and keep it longest
  const at = (T, a) => [0, 1, 2].map(j => interp(a, ALT, T.map(v => v[j]))), grad = (T, a) => { const p = [0, 1, 2, 3, 4, 5].map(i => at(T.map(v => v[i]), a)), e = (a, b) => a.map((v, j) => Math.max(0, 2 * v - b[j])); return [e(p[0], p[1]), ...p, e(p[5], p[4])]; };
  // a soft curve through six colours: no corner anywhere, so no line shows
  const soft = (p, u, o) => { const x = Math.min(4.9999, Math.max(0, u * 5)), i = x | 0, t = x - i, s = 1 - t, a = s * s * s / 6, b = (3 * t * t * t - 6 * t * t + 4) / 6, d = t * t * t / 6, c = 1 - a - b - d; for (let j = 0; j < 3; j++) o[j] = p[i][j] * a + p[i + 1][j] * b + p[i + 2][j] * c + p[i + 3][j] * d; };
  const init = S => { sk = S.daysky; L = S.L; lo = new Float32Array(L.cols); hi = new Float32Array(L.cols); dot = new Float32Array(L.cols * L.wl); for (let i = 0; i < dot.length; i++) dot[i] = .95 + .1 * hash(i % L.cols, i / L.cols | 0, 33); W = SKY.dayClouds.init(S); };
  const A = [0, 0, 0], F = [0, 0, 0];
  // brightness of every sky cell, into out[] (3 numbers a cell)
  const paint = (l, out, ease = 1) => { const { cols, wl } = L, { den, lit } = SKY.dayClouds.frame(l), a = l.alt, gold = l.side > 0 ? 0 : 8 * smooth(42, 24, a) * smooth(-2, 15, a), near = grad(l.side > 0 ? DAWN : DUSK, a), far = grad(l.side > 0 ? AWAY : FAR, a), low = smooth(16, 5, a), deepen = .34 - .16 * smooth(8, 26, a), tall = 1 + (L.phone ? .3 : .05) * smooth(10, 28, a); if (W.any) for (let i = 0; i <= SH; i++) { const b = a + (i / SH * 6.6 - 2.6) * low; TL[i] = at(LIT, b - gold); TD[i] = at(BODY, b - gold * .6); TH[i] = at(HALF, b - gold * .8); } // in the afternoon the clouds turn to honey well before the sky does
    // the light below the horizon walks toward the north as the night goes on; low down it reaches far across, high up it stays near its corner
    const x0 = interp(a, [-16, -7, 0], [.2, .05, -.06]), wl0 = interp(a, [-15, -9, -4, 2, 12], [.3, .5, .72, .86, 1]), wh = interp(a, [-15, -8, 0, 12], [.26, .4, .55, .8]), rise = interp(a, [-14, -8, -3, 3, 14], [.62, .78, .98, 1.08, 1]), belt = interp(a, [-9, -4, 0, 5], [1.35, 1.12, .92, .9]);
    for (let c = 0; c < cols; c++) { const s = (l.side > 0 ? 1 - c / cols : c / cols) - x0; lo[c] = Math.exp(-(s / wl0) * (s / wl0) * 1.5); hi[c] = Math.exp(-(s / wh) * (s / wh) * 1.5) - lo[c]; }
    for (let r = 0; r < wl; r++) { const u = 1 - r / wl, w = u * u * (3 - 2 * u), top = L.phone ? 1 - deepen * smooth(.5, 1, u) : 1; soft(near, Math.pow(u, rise * tall), A); soft(far, Math.pow(u, belt * tall), F); for (let j = 0; j < 3; j++) { const m = top + (1 - top) * j * .3; A[j] *= m; F[j] *= m; } const R = F[0], G = F[1], B = F[2], dR = A[0] - R, dG = A[1] - G, dB = A[2] - B;
      for (let c = 0; c < cols; c++) { const n = r * cols + c; if (!sk[n]) continue; const q = n * 3, g = lo[c] + hi[c] * w, z0 = dot[n]; let x = (R + dR * g) * z0, z = (G + dG * g) * z0, b = (B + dB * g) * z0;
        if (W.any) { const d = den[n]; if (d > .01) { const v = lit[n], s = (v + (.09 + .86 * v - v) * low * .8) * (1 - (.12 - .12 * g) * low), p = Math.min(SH, Math.max(0, (.7 * g + .45 * (1 - u)) * SH)) + .5 * dot[n] | 0, T = TL[p > SH ? SH : p], H = TH[p > SH ? SH : p], k = d * .94, U = s < .5 ? TD[p > SH ? SH : p] : H, V = s < .5 ? H : T, e = s < .5 ? s * 2 : s * 2 - 1; x += (U[0] + (V[0] - U[0]) * e - x) * k; z += (U[1] + (V[1] - U[1]) * e - z) * k; b += (U[2] + (V[2] - U[2]) * e - b) * k; } }
        out[q] += (x - out[q]) * ease; out[q + 1] += (z - out[q + 1]) * ease; out[q + 2] += (b - out[q + 2]) * ease; } } };
  return { init, paint };
})();
