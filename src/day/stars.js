/* Tiny stars and a thin crescent moon, late in the evening and through the night. The sky behind them stays black.
   Points only, most of them faint, in loose clusters with empty places between; more toward the top, none near the towers or in the moon's way. */
SKY.dayStars = (() => {
  const { hash, smooth, lerp, noise } = SKY; let W;
  // where the moon stands: [x, y] in hundredths of the CN Tower's height at 22:15 and at 4:20. It sinks slowly to the left
  const WIDE = [[43, 87], [33, 80]], TALL = [[46, 90], [38, 84]], T0 = 22.2, T1 = 28.25;
  const moonAt = u => { const P = W.P; return [lerp(P[0][0], P[1][0], u), lerp(P[0][1], P[1][1], u)]; };
  const init = S => { const L = S.L, { cols, wl } = L, sk = S.daysky, list = []; W = { L, P: L.phone ? TALL : WIDE };
    // height of the moon in letters; a letter is half as high again as it is wide
    W.R = (L.phone ? 6.2 : Math.max(5.4, Math.min(7.2, 7.2 * cols / 412))) / 2;
    const want = L.phone ? 56 : Math.round(Math.max(60, Math.min(90, 90 * cols / 412))), clear = 8, a = moonAt(0), b = moonAt(1);
    const near = (c, r) => { for (let y = -5; y < 6; y++) for (let x = -clear; x <= clear; x++) { const X = c + x, Y = r + y; if (X >= 0 && X < cols && Y >= 0 && Y < wl && !sk[Y * cols + X]) return true; } return false; };
    const mc = [L.col(a[0]), L.row(a[1])], md = [L.col(b[0]), L.row(b[1])];
    for (let k = 0; k < 6000 && list.length < want; k++) { const c = 2 + hash(k, 1, 141) * (cols - 4) | 0, r = 1 + Math.pow(hash(k, 2, 141), 1.35) * wl * .72 | 0; if (Math.abs(c + .5 - L.cx / 6) < clear + 1) continue; const f = .6 * noise(c / 19 + 5, r / 8 + 3) + .4 * noise(c / 47 + 31, r / 17 + 12); if (hash(k, 3, 141) > .03 + 1.1 * smooth(.42, .66, f) || near(c, r)) continue; if (list.some(q => Math.hypot(q.c - c, (q.r - r) * 1.5) < 3.4 + 5 * hash(k, 11, 141))) continue;
      const u = Math.max(0, Math.min(1, ((c - mc[0]) * (md[0] - mc[0]) + (r - mc[1]) * (md[1] - mc[1])) / Math.max(1, (md[0] - mc[0]) ** 2 + (md[1] - mc[1]) ** 2))); if (Math.hypot(c - lerp(mc[0], md[0], u), (r - lerp(mc[1], md[1], u)) * 1.5) < W.R * 1.5 + 6) continue; // none in the moon's way
      const j = list.length, m = hash(j, 4, 141), plus = j % 30 === 17, code = (plus ? '+' : m < .66 ? '.' : "'").charCodeAt(0), v = plus ? 74 : 70 + 150 * Math.pow(hash(j, 5, 141), 1.9), h = hash(j, 6, 141); // a few brighter points, many faint ones
      list.push({ c, r, i: r * cols + c, code, ink: (h < .24 ? [1, .87, .7] : h < .62 ? [.95, .96, 1] : [.74, .85, 1]).map(x => x * v), on: 21.9 + 1 * hash(j, 7, 141) * (1 - .4 * v / 220), off: 28.3 - .9 * hash(j, 8, 141), p: 9 + 7 * hash(j, 9, 141), q: hash(j, 10, 141), tw: j % 8 === 5 ? .24 : 0 }); }
    W.list = list; };
  // a letter takes a cell only once it outshines what the sky still shows there
  const put = (S, i, code, R, G, B) => { const cv = SKY.font().cover, q = i * 3, old = S.code[i], k = cv[code]; if (old !== 32 && Math.max(S.ink[q], S.ink[q + 1], S.ink[q + 2]) * cv[old] > Math.max(R, G, B) * k) return; S.code[i] = code; S.ink[q] = R; S.ink[q + 1] = G; S.ink[q + 2] = B; };
  // the moon, drawn letter by letter: a slim crescent, its lower half the mirror of the upper one. Second lines: how bright each letter is, 1..9
  const MOON = { 7: [['   (@*-', ' (@@/', '(@@(', '(@@(', '(@@(', ' (@@\\', '   (@*-'], ['   7979', ' 7998', '7995', '8995', '7995', ' 7998', '   7979']], 5: [[' (@*-', '(@/', '@@(', '(@\\', ' (@*-'], [' 7979', '898', '894', '898', ' 7979']] };
  const frame = (S, l, t) => { S.moon = null; const h = l.h < 12 ? l.h + 24 : l.h; if (h < 21.85 || h > 28.5) return; const { L, list, R } = W, cols = L.cols;
    for (const s of list) { const k = smooth(s.on, s.on + .45, h) * smooth(s.off, s.off - .45, h) * (s.tw ? 1 - s.tw + s.tw * Math.sin(6.2832 * (t / s.p + s.q)) : 1); if (k > .03) put(S, s.i, s.code, s.ink[0] * k, s.ink[1] * k, s.ink[2] * k); }
    const k = smooth(T0, T0 + .75, h) * smooth(T1 - .02, T1 - .75, h); if (k < .01) return;
    // it hangs still: the whole film's night is 25 seconds, and a moon that walks from letter to letter would hop
    const H = R > 3 ? 7 : 5, [T, V] = MOON[H], [x0, y0] = moonAt(.3), c0 = Math.round(L.col(x0)) - 3, r0 = Math.round(L.row(y0)) - (H >> 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < T[y].length; x++) if (T[y][x] !== ' ') { const c = c0 + x, r = r0 + y, i = r * cols + c; if (r < 0 || c < 0 || c >= cols || !S.daysky[i]) continue; const e = V[y][x] / 9 * k; put(S, i, T[y].charCodeAt(x), 255 * e, 243 * e, 212 * e); }
    S.moon = { c: c0 + 2, r: r0 + (H >> 1), k }; };
  return { init, frame };
})();
