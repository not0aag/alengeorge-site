/* Tiny stars and a waxing gibbous moon, late in the evening and through the night. The sky behind them stays black.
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
  /* the moon once and for all, waxing gibbous, three quarters lit, its bright limb to the right and a touch down as it stands over Toronto in the evening: a true round disc (a letter is taller than wide, so its real measure counts), worked out in 8 x 8 points a letter. The left falls into shade along a curved soft line. The seas lie where they lie on the real one.
     Its letters are round and full all through; the edge is made by brightness alone, a letter that the disc fills by half shines half as much */
  const SEAS = [[-.36, .38, .36, .3, .95], [.2, .42, .2, .17, .85], [.4, .16, .23, .19, .9], [.68, .3, .1, .11, .8], [.58, -.06, .15, .17, .6], [-.68, .1, .2, .42, .75], [-.24, -.28, .27, .17, .7], [-.55, -.36, .12, .11, .7], [.0, .72, .3, .05, .4]]; // Imbrium, Serenitatis, Tranquillitatis, Crisium, Fecunditatis, Procellarum, Nubium, Humorum, Frigoris: middle, half width and height, how dark
  const rise = S => { const { L } = S, cols = L.cols, [x0, y0] = moonAt(.3), asp = L.dh / L.dw, R = L.phone ? 4.9 : Math.max(3.6, Math.min(5.9, 5.9 * cols / 412)), C = Math.round(L.col(x0)) + .5, Y = Math.round(L.row(y0)) + .5, n = 8, cells = [], cv = SKY.font().cover, FAMILY = ['o', 'o', '0', '8', '8'].map(c => c.charCodeAt(0));
    for (let r = Math.floor(Y - R) - 1; r <= Y + R + 1; r++) for (let c = Math.floor(C - R * asp) - 1; c <= C + R * asp + 1; c++) { let v = 0, m = 0; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const X = (c + (a + .5) / n - C) / asp / R, Q = -(r + (b + .5) / n - Y) / R, d = X * X + Q * Q; if (d > 1) continue; const z = Math.sqrt(1 - d); let sea = 0; for (const [x, y, w, h, k] of SEAS) { const e = Math.hypot((X - x) / w, (Q - y) / h) + .35 * (SKY.noise(X * 4 + 5, Q * 4 + 9) - .5); sea = Math.max(sea, k * smooth(1.25, .55, e)); }
        const ray = .1 * Math.exp(-(Math.pow(X + .1, 2) + Math.pow(Q + .7, 2)) / .03), side = .085 + .915 * Math.pow(smooth(-.04, .34, X * .63 - Q * .24 + z * .74), .7); m++; v += (1 - .62 * sea + ray) * (.72 + .28 * Math.pow(z, .7)) * side * (.97 + .06 * SKY.noise(X * 9, Q * 9 + 3)); }
      const f = m / n / n; if (f < .14) continue; const i = r * cols + c, e = v / m, k = FAMILY[Math.max(0, Math.min(4, Math.floor(smooth(.2, .86, e) * 5)))]; if (i >= 0) cells.push({ i, k, v: Math.min(1, e * Math.pow(f, 1.2) * .41 / Math.max(.12, cv[k])) }); if (e < .02) cells.pop(); }
    const at = [], vv = [], H = R * (L.phone ? 5.9 : 6.5); for (let r = Math.max(0, Math.floor(Y - H)); r <= Y + H; r++) for (let c = Math.max(0, Math.floor(C - H * asp)); c <= Math.min(cols - 1, C + H * asp); c++) { const d = Math.hypot((c + .5 - C) / asp, r + .5 - Y) / R, i = r * cols + c; if (!S.daysky[i]) continue; const e = (15 * Math.exp(-Math.pow(d / 2.1, 2)) + 6.5 * Math.exp(-Math.pow(d / 4, 2))) * smooth(H / R, H / R * .3, d); if (e > .04) { at.push(i); for (let j = 0; j < 3; j++) vv.push(e * [.88, .93, 1.04][j] + .9 * (SKY.hash(c, r, 71 + j) - .5)); } } // a grain finer than one step of light, so the glow has no rings
    W.moon = cells; W.halo = { at: Int32Array.from(at), v: Float32Array.from(vv), k: 0 }; W.mid = [Math.floor(C), Math.floor(Y)]; };
  const frame = (S, l, t) => { S.moon = null; if (S.halo) S.halo.k = 0; if (!W.moon) rise(S); const h = l.h < 12 ? l.h + 24 : l.h; if (h < 21.85 || h > 28.5) return; const { L, list, R } = W, cols = L.cols;
    for (const s of list) { const k = smooth(s.on, s.on + .45, h) * smooth(s.off, s.off - .45, h) * (s.tw ? 1 - s.tw + s.tw * Math.sin(6.2832 * (t / s.p + s.q)) : 1); if (k > .03) put(S, s.i, s.code, s.ink[0] * k, s.ink[1] * k, s.ink[2] * k); }
    const k = smooth(T0, T0 + .75, h) * smooth(T1 - .02, T1 - .75, h); if (k < .01) return;
    // it hangs still
    // its light is added to the light of the sky behind, always in its own letters: so it comes and goes as a whole disc, and the dark seas never turn into holes
    const cv = SKY.font().cover; for (const e of W.moon) if (S.daysky[e.i]) { const q = e.i * 3, z = cv[e.k], o = S.code[e.i], b = o === 32 ? 0 : cv[o] / z; S.code[e.i] = e.k; for (let j = 0; j < 3; j++) S.ink[q + j] = Math.min(255, S.ink[q + j] * b + [236, 232, 218][j] * e.v * k); }
    S.halo = W.halo; S.halo.k = k;
    S.moon = { c: W.mid[0], r: W.mid[1], k }; };
  return { init, frame };
})();
