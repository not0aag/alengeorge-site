/* A few small stars and a thin crescent moon, late in the evening and through the night. The sky behind them stays black. */
SKY.dayStars = (() => {
  const { hash, smooth, lerp } = SKY; let W;
  // where the moon stands: [x, y] in hundredths of the CN Tower's height at 22:15 and at 4:20. It sinks slowly to the left
  const WIDE = [[43, 87], [33, 80]], TALL = [[46, 90], [38, 84]], T0 = 22.2, T1 = 28.25;
  const moonAt = u => { const P = W.P; return [lerp(P[0][0], P[1][0], u), lerp(P[0][1], P[1][1], u)]; };
  const init = S => { const L = S.L, { cols, wl } = L, sk = S.daysky, list = []; W = { L, P: L.phone ? TALL : WIDE };
    // height of the moon in letters; a letter is half as high again as it is wide
    W.R = (L.phone ? 6.2 : Math.max(5.4, Math.min(7.2, 7.2 * cols / 412))) / 2;
    const want = L.phone ? 30 : Math.round(Math.max(28, Math.min(45, 45 * cols / 412))), clear = L.phone ? 5 : 7, gap = Math.sqrt(cols * wl / want) * .5, a = moonAt(0), b = moonAt(1);
    const near = (c, r) => { for (let y = -4; y < 5; y++) for (let x = -clear; x <= clear; x++) { const X = c + x, Y = r + y; if (X >= 0 && X < cols && Y >= 0 && Y < wl && !sk[Y * cols + X]) return true; } return false; };
    for (let k = 0; k < 900 && list.length < want; k++) { const c = 3 + hash(k, 1, 141) * (cols - 6) | 0, r = 2 + Math.pow(hash(k, 2, 141), 1.25) * wl * .74 | 0; if (near(c, r)) continue; const g = gap * (.55 + .9 * hash(k, 3, 141)); if (list.some(q => Math.hypot(q.c - c, (q.r - r) * 1.5) < g)) continue;
      const mc = [L.col(a[0]), L.row(a[1])], md = [L.col(b[0]), L.row(b[1])], u = Math.max(0, Math.min(1, ((c - mc[0]) * (md[0] - mc[0]) + (r - mc[1]) * (md[1] - mc[1])) / Math.max(1, (md[0] - mc[0]) ** 2 + (md[1] - mc[1]) ** 2))); if (Math.hypot(c - lerp(mc[0], md[0], u), (r - lerp(mc[1], md[1], u)) * 1.5) < W.R * 1.5 + 6) continue; // none in the moon's way
      const j = list.length, m = hash(j, 4, 141), big = j % 11 === 3 ? 2 : j % 4 === 1 ? 1 : 0, code = (big === 2 ? '*' : big ? '+' : m < .5 ? '.' : m < .8 ? "'" : '*').charCodeAt(0), v = big === 2 ? 178 : big ? 112 : m < .8 ? 128 + 70 * hash(j, 5, 141) : 84, h = hash(j, 6, 141);
      list.push({ c, r, i: r * cols + c, code, ink: (h < .2 ? [1, .86, .68] : h < .6 ? [.92, .95, 1] : [.72, .84, 1]).map(x => x * v), on: 22.25 + 1.25 * (big ? .5 : 1) * hash(j, 7, 141), off: 28.3 - .9 * hash(j, 8, 141), p: 5 + 5 * hash(j, 9, 141), q: hash(j, 10, 141) }); }
    W.list = list; };
  // a letter takes a cell only once it outshines what the sky still shows there
  const put = (S, i, code, R, G, B) => { const cv = SKY.font().cover, q = i * 3, old = S.code[i], k = cv[code]; if (old !== 32 && Math.max(S.ink[q], S.ink[q + 1], S.ink[q + 2]) * cv[old] > Math.max(R, G, B) * k) return; S.code[i] = code; S.ink[q] = R; S.ink[q + 1] = G; S.ink[q + 2] = B; };
  const M = 4, P9 = new Float32Array(9);
  const frame = (S, l, t) => { S.moon = null; const h = l.h < 12 ? l.h + 24 : l.h; if (h < T0 || h > 28.5) return; const { L, list, R } = W, cols = L.cols;
    for (const s of list) { const k = smooth(s.on, s.on + .5, h) * smooth(s.off, s.off - .45, h) * (.86 + .14 * Math.sin(6.2832 * (t / s.p + s.q))); if (k > .03) put(S, s.i, s.code, s.ink[0] * k, s.ink[1] * k, s.ink[2] * k); }
    const k = smooth(T0, T0 + .75, h) * smooth(T1 - .02, T1 - .75, h); if (k < .01) return; const [x, y] = moonAt((h - T0) / (T1 - T0)), mc = L.col(x), mr = L.row(y), lx = -.88, ly = .47; // the lit side looks down to the left, where the sun went
    // the lit part: a disc without a second disc moved away from the sun. Every cell is sampled 6 x 6 and takes the letter that has its shape
    const r2 = R * R, C = .93 * R, o = .5 * R, ox = -lx * o, oy = -ly * o, W2 = R * 1.5; let sc = 0, sr = 0, sn = 0;
    for (let r = Math.floor(mr - R); r <= mr + R; r++) for (let c = Math.floor(mc - W2); c <= mc + W2; c++) { P9.fill(0); let a = 0; for (let v = 0; v < 6; v++) for (let u = 0; u < 6; u++) { const X = (c + (u + .5) / 6 - mc) / 1.5, Y = r + (v + .5) / 6 - mr; if (X * X + Y * Y < r2 && (X - ox) * (X - ox) + (Y - oy) * (Y - oy) > C * C) { P9[(v >> 1) * 3 + (u >> 1)] += .25; a++; } }
      a /= 36; if (a < .3 || r < 0 || c < 0 || c >= cols) continue; const i = r * cols + c; if (!S.daysky[i]) continue; sc += c * a; sr += r * a; sn += a;
      let code = 64, e = 1; if (a < .8) { const p = P9, n = a * 9, mx = (p[2] + p[5] + p[8] - p[0] - p[3] - p[6]) / n, my = (p[6] + p[7] + p[8] - p[0] - p[1] - p[2]) / n, ax = Math.abs(mx), ay = Math.abs(my); code = (ax > 1.7 * ay ? '(' : ay > 1.7 * ax ? my < 0 ? '"' : '_' : mx * my > 0 ? '/' : '\\').charCodeAt(0); e = Math.min(1, .3 + .85 * a); }
      e *= k; put(S, i, code, 248 * e, 236 * e, 206 * e); }
    if (sn) S.moon = { c: Math.round(sc / sn), r: Math.round(sr / sn), k }; };
  return { init, frame };
})();
