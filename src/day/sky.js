/* The sky over one day. Two gradients stand side by side, one under the sun and one opposite it, each six colours from the horizon to the top; they change at their own pace and melt into each other across the picture.
   So the warm band starts in the sun's corner and spreads, while the blue shadow of the earth climbs on the other side with a belt of pink above it. Clouds are laid over it. Pure black at night. */
SKY.daySky = (() => {
  const { interp, hash, smooth } = SKY; let L, W, sk, lo, hi, dot;
  // height of the sun -> colours from the horizon up
  const ALT = [-17.5, -15.5, -12, -8, -4, 0, 4, 10, 20, 45], NIGHT = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], NOON = [[36, 88, 136], [28, 80, 136], [20, 70, 132], [14, 58, 126], [9, 46, 116], [6, 38, 106]];
  const DUSK = [NIGHT, [[10, 3, 3], [5, 2, 4], [2, 1, 5], [1, 1, 4], [0, 0, 3], [0, 0, 1]],
    [[74, 20, 10], [50, 12, 22], [24, 8, 34], [10, 6, 28], [4, 4, 19], [1, 2, 10]], [[118, 36, 12], [92, 24, 26], [54, 15, 46], [23, 10, 47], [8, 7, 33], [2, 4, 18]],
    [[184, 62, 8], [172, 48, 20], [128, 30, 56], [62, 22, 74], [22, 16, 62], [5, 9, 36]], [[230, 124, 12], [226, 104, 20], [192, 62, 44], [118, 38, 88], [42, 28, 98], [8, 17, 68]],
    [[250, 186, 26], [244, 158, 30], [204, 96, 50], [106, 54, 102], [30, 44, 112], [7, 27, 88]], [[226, 186, 54], [212, 156, 60], [130, 94, 90], [40, 64, 124], [11, 47, 116], [6, 33, 96]],
    [[78, 104, 116], [56, 96, 128], [32, 80, 132], [17, 62, 126], [9, 45, 112], [6, 35, 98]], NOON];
  const DAWN = [NIGHT, [[4, 1, 3], [2, 1, 3], [1, 1, 4], [0, 1, 3], [0, 0, 2], [0, 0, 1]],
    [[70, 24, 14], [44, 15, 28], [19, 11, 38], [7, 9, 33], [2, 5, 21], [1, 2, 11]], [[112, 46, 20], [90, 32, 38], [46, 23, 58], [15, 18, 56], [5, 11, 40], [2, 5, 21]],
    [[156, 76, 26], [154, 62, 46], [118, 46, 74], [52, 34, 88], [16, 25, 74], [5, 13, 45]], [[238, 158, 22], [228, 116, 42], [184, 68, 78], [98, 52, 110], [27, 42, 108], [7, 25, 78]],
    [[250, 196, 44], [238, 156, 54], [168, 88, 82], [72, 68, 118], [19, 55, 120], [7, 36, 97]], [[230, 176, 84], [206, 146, 96], [122, 104, 116], [36, 76, 126], [12, 55, 120], [7, 39, 102]],
    [[104, 112, 122], [68, 100, 132], [28, 82, 134], [16, 64, 128], [9, 48, 114], [6, 37, 102]], NOON];
  const FAR = [NIGHT, [[1, 1, 3], [1, 1, 3], [1, 1, 3], [1, 1, 3], [0, 0, 2], [0, 0, 1]],
    [[5, 6, 25], [5, 6, 25], [6, 5, 25], [5, 4, 21], [2, 3, 14], [1, 1, 8]], [[8, 11, 40], [9, 11, 42], [14, 11, 44], [15, 9, 40], [6, 6, 26], [2, 3, 14]],
    [[14, 26, 66], [20, 27, 72], [52, 29, 78], [58, 25, 72], [19, 15, 56], [4, 7, 31]], [[22, 42, 98], [72, 46, 104], [148, 50, 94], [76, 36, 100], [18, 23, 88], [5, 13, 58]],
    [[84, 62, 108], [156, 70, 96], [124, 60, 106], [48, 46, 116], [13, 33, 102], [6, 23, 77]], [[104, 86, 100], [90, 82, 110], [54, 72, 120], [26, 58, 118], [11, 43, 104], [6, 31, 88]],
    [[50, 90, 124], [40, 84, 130], [26, 72, 130], [15, 58, 124], [8, 43, 110], [6, 34, 98]], NOON];
  // clouds: the sunny side and the shaded side. Going down: white, gold, coral, dusky rose, grey violet, nothing
  const LIT = [[0, 0, 0], [0, 0, 1], [5, 4, 12], [27, 18, 42], [128, 46, 70], [240, 98, 62], [255, 160, 62], [252, 200, 112], [236, 220, 186], [240, 243, 243]], BODY = [[0, 0, 0], [0, 0, 1], [4, 3, 10], [14, 11, 34], [36, 22, 62], [70, 34, 86], [92, 52, 98], [92, 76, 116], [84, 96, 126], [82, 102, 134]];
  const SH = 16, TL = [], TD = []; // the same colours for a sun a little lower (0) or higher (16) than it is: near the sun's low corner clouds catch the light first and keep it longest
  const at = (T, a) => [0, 1, 2].map(j => interp(a, ALT, T.map(v => v[j]))), grad = (T, a) => { const p = [0, 1, 2, 3, 4, 5].map(i => at(T.map(v => v[i]), a)), e = (a, b) => a.map((v, j) => Math.max(0, 2 * v - b[j])); return [e(p[0], p[1]), ...p, e(p[5], p[4])]; };
  // a soft curve through six colours: no corner anywhere, so no line shows
  const soft = (p, u, o) => { const x = Math.min(4.9999, Math.max(0, u * 5)), i = x | 0, t = x - i, s = 1 - t, a = s * s * s / 6, b = (3 * t * t * t - 6 * t * t + 4) / 6, d = t * t * t / 6, c = 1 - a - b - d; for (let j = 0; j < 3; j++) o[j] = p[i][j] * a + p[i + 1][j] * b + p[i + 2][j] * c + p[i + 3][j] * d; };
  const init = S => { sk = S.daysky; L = S.L; lo = new Float32Array(L.cols); hi = new Float32Array(L.cols); dot = new Float32Array(L.cols * L.wl); for (let i = 0; i < dot.length; i++) dot[i] = .95 + .1 * hash(i % L.cols, i / L.cols | 0, 33); W = SKY.dayClouds.init(S); };
  const A = [0, 0, 0], F = [0, 0, 0];
  // brightness of every sky cell, into out[] (3 numbers a cell)
  const paint = (l, out, ease = 1) => { const { cols, wl } = L, { den, lit } = SKY.dayClouds.frame(l), a = l.alt, near = grad(l.side > 0 ? DAWN : DUSK, a), far = grad(FAR, a), low = smooth(16, 5, a); if (W.any) for (let i = 0; i <= SH; i++) { const b = a + (i / SH * 8 - 4.2) * low; TL[i] = at(LIT, b); TD[i] = at(BODY, b); }
    // the light below the horizon walks toward the north as the night goes on; low down it reaches far across, high up it stays near its corner
    const x0 = interp(a, [-16, -7, 0], [.2, .05, -.06]), wl0 = interp(a, [-15, -9, -4, 2, 12], [.3, .5, .72, .86, 1]), wh = interp(a, [-15, -8, 0, 12], [.26, .4, .55, .8]), rise = interp(a, [-14, -8, -3, 3, 14], [.62, .78, .98, 1.08, 1]), belt = interp(a, [-9, -4, 0, 5], [1.35, 1.12, .92, .9]);
    for (let c = 0; c < cols; c++) { const s = (l.side > 0 ? 1 - c / cols : c / cols) - x0; lo[c] = Math.exp(-(s / wl0) * (s / wl0) * 1.5); hi[c] = Math.exp(-(s / wh) * (s / wh) * 1.5) - lo[c]; }
    for (let r = 0; r < wl; r++) { const u = 1 - r / wl, w = u * u * (3 - 2 * u); soft(near, Math.pow(u, rise), A); soft(far, Math.pow(u, belt), F); const R = F[0], G = F[1], B = F[2], dR = A[0] - R, dG = A[1] - G, dB = A[2] - B;
      for (let c = 0; c < cols; c++) { const n = r * cols + c; if (!sk[n]) continue; const q = n * 3, g = lo[c] + hi[c] * w, z0 = dot[n]; let x = (R + dR * g) * z0, z = (G + dG * g) * z0, b = (B + dB * g) * z0;
        if (W.any) { const d = den[n]; if (d > .01) { const v = lit[n], s = (v + (.24 + .5 * v - v) * low * .8) * (1 - (.3 - .3 * g) * low), p = Math.min(SH, Math.max(0, (.7 * g + .45 * (1 - u)) * SH)) + .5 * dot[n] | 0, T = TL[p > SH ? SH : p], M = TD[p > SH ? SH : p], k = d * .94; x += (M[0] + (T[0] - M[0]) * s - x) * k; z += (M[1] + (T[1] - M[1]) * s - z) * k; b += (M[2] + (T[2] - M[2]) * s - b) * k; } }
        out[q] += (x - out[q]) * ease; out[q + 1] += (z - out[q + 1]) * ease; out[q + 2] += (b - out[q + 2]) * ease; } } };
  return { init, paint };
})();
