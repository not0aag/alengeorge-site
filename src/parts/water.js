/* The lake at night, traced from the picture above it.
   Every frame the light of the city is read as it stands (each letter's colour times the ink it covers), and every cell of
   water sends one ray off its little slope back up to it. Nothing is painted: a window that goes dark goes dark down here too.
     gather  the city's light, one running sum per column, so a ray that widens (rough water) costs the same as a sharp one
     trace   slope -> place looked at -> light; the lagoon looks at the trees and lamps of the island in front of it instead
     write   letters picked by how bright a cell is and which way the light runs through it
   Looking down at the lake near the island it mirrors less and shows its own teal; far off it is nearly all mirror (Fresnel).
   S.moon lays a thin silver path, S.wake (a ship, from the frame before) breaks the mirror behind it. Both may be missing.
   The waves are pairs of fixed noise fields turned in phase (A cos p + B sin p), an idea learned from hanriver.py by
   @leo.code.art (credit, own code), so the water lives without sliding anywhere. */
SKY.parts.water = (() => {
  const { noise, clamp, lerp, smooth, hash } = SKY;
  // how the lake behaves. calm 0 = glass, 1 = this night, 2 = a breeze, 3 = a windy day
  const LAKE = SKY.LAKE = { calm: .78, gain: 2.05, streak: 1.75, reach: 1.65, vivid: 1.3, dark: 10, core: 195, focus: 1 };
  //   gain  strength of the mirror      streak  the long line a strong light draws toward us    vivid  1 = colours as they are
  //   reach how much of a tower's high light the ripples lean back to the quay: every line starts at the wall, not at the lamp's own image
  //   dark  light weaker than this sinks into black    core  how bright the brightest light can get
  //   focus how much deeper the dim strips between towers sink than the bright line of a tower, 0..1
  // length and thickness in cells at the far shore and at the island, seconds per turn, how far the turn runs ahead down the rows
  const WAVES = [
    { l: [32, 120], h: [2, 6.4], T: 34, run: 1.2 },     // 0 slow swell
    { l: [17, 66], h: [1, 2.5], T: 26, run: 1.6 },      // 1 ripple: the long dark breaks
    { l: [7, 32], h: [.7, 1.2], T: 19, run: 0 },       // 2 facet
    { l: [3.2, 12], h: [.5, .8], T: 14, run: 0 } ];       // 3 glint
  const REACH = 97; // how high up the tower (in % of its height) the last row before the island still sees
  // the lake by day. still / breeze: how much it moves without and with wind (LAKE.calm is the night). body: its own colour, still and in the breeze. glitter: the sun on the ripples. caps: small white crests at midday. shoal: how far the shallows of the beach glow turquoise. quay: how much more light and colour of the buildings the broken water under the wall keeps in the breeze, and how far the shaded side of a building shows its own colour (brick, stone, cream) instead of the lake's
  const DAY = LAKE.day = { still: .5, breeze: 1.7, body: [.34, .7], mirror: [1.16, .44], glitter: 250, caps: 120, shoal: .62, quay: [.34, .62, .5] };
  let W = null;

  const init = S => {
    const { L } = S, cols = L.cols, wl = L.wl, n = L.rows - wl, nh = Math.max(8, Math.min(n, Math.round((34 - SKY.SHORE) * L.V / 9))), N = cols * n, sc = L.phone ? .72 : cols / 412;
    const F = WAVES.map((w, k) => { const A = new Float32Array(N), B = new Float32Array(N), ph = new Float32Array(n);
      for (const [D, o] of [[A, 11 + k * 37], [B, 143 + k * 29]]) { let v = 0, m = 0, q = 0;
        for (let j = 0; j < n; j++) { const u = Math.min(1, j / (nh - 1)), e = Math.pow(u, .85), len = lerp(w.l[0], w.l[1], e) * sc, th = lerp(w.h[0], w.h[1], e); v += 1 / th; ph[j] = -w.run * v;
          for (let c = 0; c < cols; c++) { const x = (c - cols * .5) / len, y = noise(x + o, v + o * 1.7) + noise(x * 1.31 + o * 2.3 + 50, v * 1.17 + o) - 1; D[j * cols + c] = y; m += y; q += y * y; } }
        m /= N; const sd = Math.sqrt(q / N - m * m) || 1; for (let i = 0; i < N; i++) D[i] = (D[i] - m) / sd; }
      return { A, B, ph, T: w.T }; });
    // the height each row looks at: nearly true near the city, drawn together toward the viewer so the whole tower fits
    const H = REACH * L.V / 9, at = new Float32Array(n + 1); for (let j = 0; j <= n; j++) { const u = (j + .5) / nh; at[j] = H * (.42 * u + .58 * u * u); }
    // water behind an island looks at that island: first land row above it, or -1 for the open harbour
    const bank = new Int16Array(N).fill(-1); for (let c = 0; c < cols; c++) { let last = -1; for (let j = 0; j < n; j++) { if (S.land[(wl + j) * cols + c]) last = wl + j; bank[j * cols + c] = last; } }
    const lee = new Float32Array(N), rr = Math.round(22 * sc); for (let j = 0; j < n; j++) for (let c = 0; c < cols; c++) { let a = 0, k = 0; for (let d = -rr; d <= rr; d++) { const x = c + d; if (x < 0 || x >= cols || S.land[(wl + j) * cols + x]) continue; const w = rr + 1 - Math.abs(d); k += w; if (bank[j * cols + x] >= 0) a += w; } lee[j * cols + c] = k ? a / k : 0; } // 0 open harbour .. 1 lagoon, without an edge
    // the shallows in front of the beach, 0..1, and the last cells of water before the sand
    const shoal = new Float32Array(N), foam = []; { const T = new Float32Array(cols), Q = new Float32Array(cols), k = 2.6 * L.V / 9, r = Math.round(9 * sc); for (let c = 0; c < cols; c++) { let j = 0; while (j < n && !S.land[(wl + j) * cols + c]) j++; T[c] = j; if (j > 3 && j < n) foam.push((j - 1) * cols + c); }
      for (let c = 0; c < cols; c++) { let a = 0, w = 0; for (let d = -r; d <= r; d++) if (c + d >= 0 && c + d < cols) { a += T[c + d]; w++; } Q[c] = Math.min(T[c], a / w); } for (let j = 0; j < n; j++) for (let c = 0; c < cols; c++) shoal[j * cols + c] = lerp(T[c] < n ? Math.exp(-Math.max(0, Q[c] - j - 1) / k) : 0, .3, lee[j * cols + c]);
      const row = new Float32Array(cols), w = Math.round(20 * sc); for (let j = 0; j < n; j++) { for (let c = 0; c < cols; c++) { let a = 0, k = 0; for (let d = -w; d <= w; d++) { const x = c + d; if (x < 0 || x >= cols || S.land[(wl + j) * cols + x]) continue; const g = w + 1 - Math.abs(d); k += g; a += g * shoal[j * cols + x]; } row[c] = k ? a / k : 0; } for (let c = 0; c < cols; c++) shoal[j * cols + c] = row[c]; } } // no edge where a spit of land ends
    // where the lake meets the wall: a thin dark line in pieces, never a bar. By night it is the first row; by day the city's wall lies on that row and the line shows on the second, letter by letter. anc: how firm it is, stone: its letter (0 = none)
    const anc = new Float32Array(cols * 2), stone = new Uint8Array(cols * 2); const wob = x => .65 * noise(x / 11 / sc + 3, 8.5) + .35 * noise(x / 3.5 / sc, 21.5), cut = Array.from({ length: cols }, (_, c) => wob(c)).sort((a, b) => a - b)[cols * .4 | 0]; // three fifths of the shore have it
      for (let c = 0; c < cols; c++) { const f = x => smooth(cut - .03, cut + .04, wob(x)), a = f(c), e = Math.min(f(c - 1), f(c + 1)); anc[c] = a; if (a > .45) stone[c] = (e < .45 ? '.' : noise(c / 6 / sc + 40, 2.5) > .5 ? '_' : '-').charCodeAt(0); const g = x => smooth(cut + .02, cut + .08, wob(x + 31)), b = g(c); anc[cols + c] = b; if (b > .45) stone[cols + c] = Math.min(g(c - 1), g(c + 1)) < .45 ? 46 : noise(c / 5 / sc + 70, 4.5) > .5 ? 95 : 45; }
    // sparks and small crests come in short dashes that thin out at both ends, never longer than five letters, and each dash has its own moment
    const dash = new Float32Array(N), beat = new Float32Array(N); for (let j = 0; j < n; j++) for (let c = -(hash(j, 5, 91) * 6 | 0), k = 0; c < cols; k++) { const m = (L.phone ? 3 : 4) + (hash(j, k, 92) * (L.phone ? 2 : 2.99) | 0), b = hash(j, k, 93); for (let d = 0; d < m; d++) if (c + d >= 0 && c + d < cols) { const i = j * cols + c + d; dash[i] = d === m - 1 ? 0 : Math.sqrt(Math.sin(Math.PI * (d + .5) / (m - 1))); beat[i] = b; } c += m; }
    const cv = SKY.font().cover, cover = new Float32Array(128); for (let k = 33; k < 127; k++) cover[k] = Math.max(.1, cv[k]);
    W = { S, dash, beat, spark: new Float32Array(N), wave: new Float32Array(N), held: new Uint8Array(N), jit: Float32Array.from({ length: N }, (_, i) => hash(i % cols, i / cols | 0, 95)), anc, stone, mark: new Uint8Array(N), wash: new Float32Array(N), washed: false, shoal, foam, cool: new Float32Array(cols), lee, F, n, nh, N, sc, at, bank, cover, raw: cv, sum: new Float32Array(cols * (wl + 1) * 3), hot: new Float32Array(cols * (wl + 1) * 3), tmp: new Float32Array((wl + 1) * 6), peak: new Float32Array(cols), roof: Float32Array.from({ length: cols }, (_, c) => { let r = 0; while (r < wl && S.sky[r * cols + c]) r++; return wl - r; }), out: new Float32Array(N * 3), br: new Float32Array(N), level: new Uint8Array(N), kind: new Uint8Array(N), col: new Float32Array(cols), lead: new Float32Array(cols), turn: Float32Array.from({ length: N }, (_, i) => { const c = i % cols, j = i / cols | 0; return .06 + .84 * clamp(.5 + 1.5 * (.6 * noise(c / 15 / sc, j * .9 + 11) + .32 * noise(c / 5 / sc, j * 1.7 + 50) + .08 * hash(c, j, 77) - .5)); }), veil: new Float32Array(cols), glit: new Float32Array(cols), mean: new Float32Array((wl + 1) * 3) };
  };

  // strokes from faint to blazing: light that lies flat, that stands (a tower's line), that sits high or low in its cell
  const SETS = [" ..--~===+%##", " .::|||IIHH##", " .''\"\"^==+%##", " ..,___==+%##"].map(s => Array.from(s, c => c.charCodeAt(0)));
  /* under a bright sky the lake is a quiet, closed weave of z s x (fuller where it is brighter), and only the crests of the ripples are strokes: = in the middle, ~ - . toward the ends, never whole rows.
     The light of a cell stays what it is, so it is one smooth sheet with fine ripples on it */
  const STEP = [2.3, 4.6, 8, 13, 20, 29, 40, 54, 72, 94, 120, 150];
  // every column takes a little from its neighbours: no lens is perfectly sharp, and single windows stop crackling
  const soften = (a, cols, m, tmp) => { for (let y = 0; y < m; y++) tmp[y] = a[y]; for (let c = 0; c < cols; c++) { const o = c * m, n = c < cols - 1 ? o + m : o; for (let y = 0; y < m; y++) { const v = a[o + y]; a[o + y] = tmp[y] * .25 + v * .5 + a[n + y] * .25; tmp[y] = v; } } };
  const day0 = (s, h) => s * h * .06; // what little sun the wet stone takes
  const mean3 = a => (a[0] + a[1] + a[2]) / 3;
  const frame = (S, t) => {
    if (!W || W.S !== S) init(S); const sun = S.day ? S.day.k : 0, body = S.day ? S.day.water : null, day = sun > 0 ? S.day : null; // by day the lake mirrors the sky plainly and shows its own colour
    const { L } = S, { F, n, nh, N, sc, at, bank, cover, raw, sum, hot, tmp, out, br, level, kind, col, lead, peak, roof } = W, cols = L.cols, wl = L.wl, land = S.land, ink = S.ink, cod = S.code, w1 = wl + 1, D = w1 * 3, wind = day ? day.wind * lerp(.4, 1, smooth(8.8, 12.4, day.h)) * (1 - .7 * smooth(16, 18.2, day.h)) : 0, // on the water the breeze comes later and goes earlier
      K = day ? lerp(LAKE.calm, lerp(DAY.still, DAY.breeze, wind), sun) : LAKE.calm, cs = [0, 0, 0, 0], sn = [0, 0, 0, 0], [F0, F1, F2, F3] = F, { spark, wave, dash, beat, held, jit } = W;
    // dusk: the sky is a mirror's first guest, not a lamp. ref: how bright that sky is, what is darker sinks and what is brighter comes forward
    const { anc, stone, mark, wash, turn, veil, shoal, foam, cool, lee } = W, skin = S.sky, dusk = S.day ? smooth(-17, -8.5, S.day.alt) : 0, bright = a => a[0] * .3 + a[1] * .5 + a[2] * .2, ref = day ? Math.max(14, bright(day.low) * .55 + bright(day.high) * .3 + bright(day.glow) * .3) : 1, rf = 1 / ref, soak = Math.min(1, sun * 6), low = day ? smooth(17, 3, day.alt) : 0, lying = S.day ? Math.max(sun, smooth(-12, -5, S.day.alt)) : 0, bR = body ? body[0] * (1 - .12 * wind) : 0, bG = body ? body[1] * (1 + .1 * wind) : 0, bB = body ? body[2] * (1 - .1 * wind) : 0, bL = body ? body[0] * .3 + body[1] * .5 + body[2] * .2 : 0, sR = day ? day.sun[0] / 255 : 0, sG = day ? day.sun[1] / 255 : 0, sB = day ? day.sun[2] / 255 : 0; // bR.. the lake's colour, greener in the breeze
    // where the sun plays on the ripples: right in the morning, close by at noon, left in the afternoon
    // a high sun scatters sparks over the breeze, a low one lays one narrow path from the city to us, near the side it stands on
    const lowK = day ? smooth(-1, 3, day.alt) * smooth(24, 9, day.alt) : 0, gx = day ? (.5 + .47 * Math.tanh(1.6 * Math.sin((day.az - 345) / 57.3))) * cols : 0, gw = day ? lerp(.08 + .07 * smooth(10, 60, day.alt), L.phone ? .1 : .055, lowK) * cols : 1, gk = day ? DAY.glitter * lerp((.3 + .7 * wind) * smooth(2, 25, day.alt), .62, lowK) * sun : 0, gy = day ? .2 + .4 * smooth(15, 65, day.alt) : 0, cap = day ? DAY.caps * smooth(.3, .9, wind) : 0, capT = 3.05 - .85 * wind, still = (1 - wind) * sun, shal = DAY.shoal * sun; if (day) cool.fill(0);
    // the moon's path: its column, how bright, and the height at which its own image lies
    const mo = S.moon, mk = mo ? mo.k * (1 - sun) * 84 : 0, mh = mo ? Math.min(wl - mo.r, at[nh - 1] * .92) : 0;
    // a ship's wake: a V that opens behind the stern and calms down
    if (W.washed) { wash.fill(0); W.washed = false; } if (S.wake && S.wake.length) { for (const { c: c0, r: r0, dir, k } of S.wake) if (k > .01) { const b = dir < 0 ? 1 : -1, len = Math.round(40 * Math.sqrt(sc)), op = 3.6 * L.V / 9; W.washed = true; for (let d = -2; d < len; d++) { const c = Math.round(c0) + b * d; if (c < 0 || c >= cols) continue; const e = Math.max(0, Math.abs(c - c0) / len), half = .9 + op * Math.pow(e, .75), f = k * Math.pow(1 - Math.min(1, e), 1.15) * smooth(-2, 2, d); for (let j = Math.max(0, Math.floor(r0 - wl - half)); j <= Math.min(n - 1, r0 - wl + half + 1); j++) { const y = Math.abs(j + wl - r0 - .3) / (half + .6), a = f * (y < 1 ? smooth(1, .55, y) : 0), i = j * cols + c; if (a > wash[i]) wash[i] = a; } } } S.wake.length = 0; }
    // ---- gather. Strong light counts for more than its share, neon more than window gold, green most (a dark-adapted eye sees it best), the street at the edge less
    for (let c = 0; c < cols; c++) { let R = 0, G = 0, B = 0, X = 0, Y = 0, Z = 0, o = c * D; for (let y = 1; y <= wl; y++) { o += 3; const i = (wl - y) * cols + c, k = raw[cod[i]]; if (k > 0) { const q = i * 3, r = ink[q] * k, g = ink[q + 1] * k, b = ink[q + 2] * k, m = r > g ? r > b ? r : b : g > b ? g : b; if (m > 2) {
          let v = r >= g && g > b ? 3 * (g - b) / r : 0; v = v > 1 ? 1 : v; const s = g > r && g > b ? 2.6 * (1 - (r > b ? r : b) / g) : 0, lo = r < g ? r < b ? r : b : g < b ? g : b; let e = (.05 + m * .014) * (1 - .45 * v + .5 * (1 - v) * (m - lo) / m + s) * (y < 6 ? .34 : 1); if (sun) e += (.5 - e) * sun; if (dusk) e += (.5 - e) * dusk * (skin[i] ? 1 : .45); if (dusk < 1 && skin[i]) e *= .22 + .78 * dusk; R += r * e; G += g * e; B += b * e;
          if (m > 24 && y > 5 && sun < 1) { const h = (m - 24) / m * e, l = lo * .6; X += (r - l) * h; Y += (g - l) * h; Z += (b - l) * h; } } } sum[o] = R; sum[o + 1] = G; sum[o + 2] = B; hot[o] = X; hot[o + 1] = Y; hot[o + 2] = Z; } }
    soften(sum, cols, D, tmp); if (sun < 1) soften(hot, cols, D, tmp);
    // the city's light averaged over its whole width: under the wall a building is told from its neighbours by what it has more or less than this, so the lake as a whole keeps its colour
    const avg = W.mean; if (sun) { avg.fill(0); for (let c = 0; c < cols; c++) for (let y = 0, o = c * D; y < D; y++) avg[y] += sum[o + y]; for (let y = 0; y < D; y++) avg[y] /= cols; }
    // which columns lead: the brightest line of a tower keeps its light, the dim strips between towers give theirs up
    { const r = Math.max(4, Math.round(9 * sc)); let a = 0; for (let c = 0; c < cols; c++) { const o = c * D + wl * 3; col[c] = Math.sqrt(sum[o] + sum[o + 1] + sum[o + 2]); } for (let c = -r; c <= r; c++) a += col[Math.abs(c)];
      for (let c = 0; c < cols; c++) { const q = clamp((col[c] * (2 * r + 1) / (a + 1e-3) - .7) / .6); lead[c] = LAKE.dark * (1 - .5 * LAKE.focus + LAKE.focus * 5 * (1 - q * q * (3 - 2 * q))); const x = c + r + 1; a += col[x < cols ? x : 2 * cols - 1 - x] - col[Math.abs(c - r)]; } }
    // the same for the lamps alone: only the middle of a tower's light draws the long line to the wall, so neighbours stay apart
    const night = 1 - sun, far = night > 0 ? LAKE.reach * night : 0; if (far) { const r = Math.max(3, Math.round(6 * sc)); let a = 0; for (let c = 0; c < cols; c++) { const o = c * D + (roof[c] | 0) * 3; col[c] = Math.sqrt(hot[o] + hot[o + 1] + hot[o + 2]); } for (let c = -r; c <= r; c++) a += col[Math.abs(c)];
      for (let c = 0; c < cols; c++) { const q = clamp((col[c] * (2 * r + 1) / (a + 1e-3) - .75) / .6); peak[c] = q * q * (3 - 2 * q); const x = c + r + 1; a += col[x < cols ? x : 2 * cols - 1 - x] - col[Math.abs(c - r)]; lead[c] *= 1 + .7 * night * (1 - peak[c]); } }
    // ---- trace
    const H1 = REACH * L.V / 9, VV = LAKE.vivid + .3 * low * sun, CORE = LAKE.core, edge = cols - 1.01, ax = Math.round(L.cx / 6 - .5);
    for (let j = 0; j < n; j++) {
      const u = Math.min(1, j / (nh - 1)), base = j * cols, h0 = at[j], step = at[j + 1] - at[j], side = (.1 + 1.1 * u) * Math.sqrt(sc) * K, up = (.015 + .065 * u) * K, rough = step * .6 + h0 * (.01 + .03 * u + .07 * night * (1 - dusk)) * K, fr = u * u * (3 - 2 * u), gain = LAKE.gain * lerp(1.1, .86, fr) * (j < 1 ? .8 : 1), mid = lerp(1, .76, u), b1 = lerp(.07, .42, u) * K, b2 = lerp(.09, .15, u) * K, b3 = lerp(.1, .045, u) * K, deep = 1 - .3 * fr, own = lerp(.82, 1.32, fr),
        sa = Math.min(wl - 1, h0 * (L.phone ? .25 : .38)) | 0, sb = Math.min(wl, h0 * (L.phone ? 1.4 : 1.22) + 4) | 0, sk = (1 - sun) * LAKE.streak * (L.phone ? 1.35 : 1) * (.25 + .75 * u) / (9 + .5 * (sb - sa)), lean = Math.round(.8 * H1), fk = far * gain * (1 - .7 * u) / (9 + .5 * lean);
      // the CN Tower: at its foot the line takes the colour of the nearest light above, the white shaft, and only further out that of the red pod high up. nk: how far out, tR..: that colour, as a share of all the light that leans in
      const nk = fk > 0 ? smooth(.12, .58, u) : 1; let tR = 0, tG = 0, tB = 0; if (nk < 1) { const o = ax * D, y1 = roof[ax], y2 = y1 < sb + lean ? y1 : sb + lean, lum = y => hot[o + y * 3] + hot[o + y * 3 + 1] + hot[o + y * 3 + 2], l0 = lum(sb), need = y2 > sb ? .1 * (lum(y2) - l0) : 0; if (need > 1) { let y = sb; while (y < y2 - 1 && lum(y + 1) - l0 < need) y++; const v = clamp((need - lum(y) + l0) / (lum(y + 1) - lum(y) + 1e-6)), e = o + sb * 3, p = o + y * 3, m = k => (hot[p + k] + (hot[p + k + 3] - hot[p + k]) * v - hot[e + k]) / need; tR = m(0); tG = m(1); tB = m(2); } }
      const nf = tR + tG + tB > 0 ? 1 - nk : 0;
      // under the wall the picture of the city is clearest; the breeze breaks it into pieces but every piece keeps its place and colour
      const near = sun * Math.exp(-Math.pow(u / .36, 2)), qL = near * wind * DAY.quay[0], qC = near * wind * DAY.quay[1], qO = near * DAY.quay[2]; let aR = 0, aG = 0, aB = 0, aL = 0; if (near > .03) { const a = Math.max(0, h0 - rough) | 0, b = Math.min(wl, Math.max(a + 1, Math.round(h0 + rough))), z = gain / (b - a); aR = z * (avg[b * 3] - avg[a * 3]); aG = z * (avg[b * 3 + 1] - avg[a * 3 + 1]); aB = z * (avg[b * 3 + 2] - avg[a * 3 + 2]); aL = 1.6 / (aR * .3 + aG * .5 + aB * .2 + 1); }
      for (let k = 0; k < 4; k++) { const p = 6.28318 * t / F[k].T + F[k].ph[j]; cs[k] = Math.cos(p); sn[k] = Math.sin(p); }
      const dl = lerp(lerp(.8, .46, u), lerp(.5, .3, u), wind) * lerp(DAY.mirror[0], DAY.mirror[1], wind), bo = lerp(DAY.body[0], DAY.body[1], wind) * lerp(1.02, .86, u) * (1 - .5 * low) * (j < 1 ? .62 : 1), rim = j < 1 ? .72 : 1, e0 = lerp(.07, .25, u), e1 = (.12 + .11 * wind) * lerp(.7, 1.15, u), e2 = (.05 + .14 * wind) * lerp(1.25, .85, u), e3 = (.03 + .12 * wind) * lerp(1.5, .7, u), gu = gk > 0 ? lerp(Math.exp(-Math.pow((u - gy) / .5, 2)), smooth(.02, .3, u), lowK) : 0, gi = 1 / (gw * (.55 + .9 * u)), caps = j > 2 ? cap * (.55 + .45 * u) : 0;
      if (day) { let a = noise(t * .05, j / 11 + 7.3), a2 = noise(t * .03, j * .83 + 60); for (let c = 0; c < cols; c += 16) { const b = noise((c + 16) / 95 / sc + t * .05, j / 11 + 7.3), b2 = noise((c + 16) / 60 / sc + t * .03, j * .83 + 60); for (let k = 0; k < 16 && c + k < cols; k++) { const v = a2 + (b2 - a2) * k / 16; veil[c + k] = 1 + (.24 + .08 * wind) * (a + (b - a) * k / 16 - .5) + (v > .62 ? (v - .62) * wind * .9 : 0); } a = b; a2 = b2; } if (near * wind > .03) for (let c = 0; c < cols; c++) veil[c] += (1 - veil[c]) * .6 * near * wind; if (S.cloudShade) for (let c = 0; c < cols; c++) { const s = SKY.dayShade.at(c, j); if (s > .01) { veil[c] *= 1 - .46 * s; cool[c] = .3 * s; } } } // slow cloud light, long pale lines the wind draws, and the shadows of the clouds themselves
      const mw = 1 / (lerp(1.6, 5.2, u) * Math.sqrt(sc) + .5), mg = mk > 0 && j > 1 ? mk * (.4 * smooth(.08, .5, u) + .5 * Math.exp(-Math.pow((h0 - mh) / (rough * 2 + 5), 2))) : 0, thr = lerp(1.75, lerp(3, 2.45, wind), sun);
      const c0 = cs[0], c1 = cs[1], c2 = cs[2], c3 = cs[3], s0 = sn[0], s1 = sn[1], s2 = sn[2], s3 = sn[3];
      for (let c = 0; c < cols; c++) {
        const i = base + c, q = i * 3; if (land[wl * cols + i]) { br[i] = 0; continue; }
        const shade = veil[c], swell = F0.A[i] * c0 + F0.B[i] * s0, rip = F1.A[i] * c1 + F1.B[i] * s1, facet = F2.A[i] * c2 + F2.B[i] * s2, glint = F3.A[i] * c3 + F3.B[i] * s3;
        wave[i] = .5 * facet + .5 * glint + .3 * rip; spark[i] = 0; const wa = wash[i], sh = side * (1 + 2.6 * wa); let x = c + sh * (.45 * swell + .8 * rip + .35 * facet) + wa * 4.5 * glint; x = x < 0 ? -x : x; if (x > edge) x = 2 * edge - x; const x0 = x | 0, v = x - x0, v0 = 1 - v;
        // which facets lean our way: nearly all far off, with long dark breaks close by
        let w = mid + b1 * rip + b2 * facet + b3 * glint + .08 * K * swell - wa * (.16 - .34 * glint - .3 * facet); w = w < 0 ? 0 : w > 1.25 ? 1.25 : w; w *= w;
        let R = 0, G = 0, B = 0, dk = 3; const s = bank[i];
        if (s < 0 || lying) { const part = s < 0 ? 1 : lying; // by day the lagoon behind the island holds the same sky as the open lake
          dk += (lead[x0] * v0 + lead[x0 + 1] * v - dk) * part;
          let h = h0 * (1 + up * (.8 * swell + .7 * rip + .2 * facet) + wa * .14 * facet); if (lying) { const top = wl * (1.8 - .5 * lee[i] - .5 * lying); if (h > top) h = top; } let a = h - rough, b = h + rough; a = a < 0 ? 0 : a; b = b > wl ? wl : b;
          if (b > a + .5) { const a0 = a | 0, b0 = Math.min(wl - 1, b | 0), av = a - a0, bv = b - b0, z = gain * part / (b - a);
            for (let d = 0; d < 2; d++) { const z1 = z * (d ? v : v0), p = (x0 + d) * D + a0 * 3, e = (x0 + d) * D + b0 * 3; R += z1 * (sum[e] + (sum[e + 3] - sum[e]) * bv - sum[p] - (sum[p + 3] - sum[p]) * av); G += z1 * (sum[e + 1] + (sum[e + 4] - sum[e + 1]) * bv - sum[p + 1] - (sum[p + 4] - sum[p + 1]) * av); B += z1 * (sum[e + 2] + (sum[e + 5] - sum[e + 2]) * bv - sum[p + 2] - (sum[p + 5] - sum[p + 2]) * av); } }
          if (sk > 0) for (let d = 0; d < 2; d++) { const z1 = gain * part * sk * (d ? v : v0), p = (x0 + d) * D + sa * 3, e = (x0 + d) * D + sb * 3; R += z1 * (hot[e] - hot[p]); G += z1 * (hot[e + 1] - hot[p + 1]); B += z1 * (hot[e + 2] - hot[p + 2]);
            const y1 = roof[x0 + d], y2 = y1 < sb + lean ? y1 : sb + lean; if (y2 > sb && part) { const z2 = fk * part * peak[x0 + d] * (d ? v : v0), g = (x0 + d) * D + y2 * 3; let r = hot[g] - hot[e], q = hot[g + 1] - hot[e + 1], b = hot[g + 2] - hot[e + 2]; if (nf && x0 + d - ax < 4 && ax - x0 - d < 4) { const a = r + q + b; r += (a * tR - r) * nf; q += (a * tG - q) * nf; b += (a * tB - b) * nf; } R += z2 * r; G += z2 * q; B += z2 * b; } } }
        if (s >= 0) { const d = (wl + j - s) * 1.25 * (1 + .12 * K * (rip + facet)), y = s - d + .3, y0 = Math.floor(y), i2 = y0 * cols + x0, yv = y - y0; if (y0 >= wl && land[i2]) for (let e = -1; e < 3; e++) { const i3 = i2 + e * cols; if (land[i3] && (soak || ink[i3 * 3] > 120)) { const v = ink[i3 * 3], k = raw[cod[i3]] * (soak ? (v > 120 ? 1 - soak : 0) + soak * clamp((v - 60) / 140) : 1) * (e < 0 ? 1 - yv : e > 1 ? yv : 1) * .33; R += ink[i3 * 3] * k; G += ink[i3 * 3 + 1] * k; B += ink[i3 * 3 + 2] * k; } } }
        const xR = R - aR, xG = G - aG, xB = B - aB, m = (R + G + B) / 3; R = m + (R - m) * VV; G = m + (G - m) * VV; B = m + (B - m) * VV; if (R < 0) R = 0; if (G < 0) G = 0; if (B < 0) B = 0;
        let l = (R > G ? R > B ? R : B : G > B ? G : B) * .5 + R * .15 + G * .25 + B * .1; if (sun) { dk += (1 - dk) * sun; let q = l * rf * (1 - .45 * lee[i]); if (still > 0) q += (q - 1) * still * (q > 1 ? 1.1 : .3); q = q > 2.4 ? 2.4 : q < 0 ? 0 : q; w += (dl * (.3 + .7 * q) * (1 + wind * (.22 * rip + .3 * facet)) * (1 + wa * (.45 * glint + .35 * facet - .15)) * shade * rim * deep - w) * sun; if (w < 0) w = 0; } const cr = .9 * glint + .42 * facet + .3 * swell - thr; if (cr > 0) { w *= 1 + .55 * (cr > 1 ? 1 : cr); mark[i] = 1; } else if (cr < -.18) mark[i] = 0; let z = w * l / (l + dk); z /= 1 + z * l / CORE; R *= z; G *= z; B *= z; l *= z;
        // the water's own body: a trace of navy on the backs of the swell, black between
        const s4 = .4 * swell + .4 * rip + .15 * facet - .95; if (body) { let a = (.72 + .16 * swell + .13 * rip + .1 * facet + .05 * glint) * lerp(.7, 1.05, u); if (sun) { const f = bo * own * (1 - .2 * lee[i]) * (1 + e0 * swell + e1 * rip + e2 * facet + e3 * glint) * shade; a += ((f < .3 ? .2 + f / 3 : f) - a) * sun; } const e = a > 0 ? a : 0; R += bR * e; G += bG * e; B += bB * e; l += bL * e;
          if (sun) { const h = shoal[i] * shal; if (h > .01) { R += bR * h * .9; G += bG * h; B += bB * h * .62; l += bL * h; } const co = cool[c]; if (co > 0) { R *= 1 - co; G *= 1 - co * .45; }
            if (near > .03 && s < 0) { const x = xR * .3 + xG * .5 + xB * .2; if (x < 0) { const p = -x * aL, o = qO * (p < 1 ? p : 1), z = l / ((xR + aR) * .3 + (xG + aG) * .5 + (xB + aB) * .2 + 4); R += ((xR + aR) * z - R) * o; G += ((xG + aG) * z - G) * o; B += ((xB + aB) * z - B) * o; } const y = .55 * facet + .45 * rip, f = shade * (1 + wind * (y < -1.1 ? -.95 : y > 1.1 ? .95 : y * .86)), a = x * qL * f, e = qC * f; R += a + (xR - x) * e; G += a + (xG - x) * e; B += a + (xB - x) * e; if (R < 0) R = 0; if (G < 0) G = 0; if (B < 0) B = 0; l += a; if (l < 0) l = 0; }
            if (s < 0) { if (gu > .02) { const d = (c - gx) * gi, e = 1 - d * d; if (e > 0) { const p = e * e * gu, f = 1.05 * glint + .4 * facet + .15 * rip - 2.08 + (1.75 + .3 * lowK) * p; if (f > 0 && dash[i]) { const z = dash[i] * (f > .7 ? 1 : f / .7) * smooth(-.35, .75, Math.sin(t * (.8 + .7 * beat[i]) + beat[i] * 44)), g = gk * z; spark[i] = z * Math.min(1, gk / 90); R += g * sR; G += g * sG; B += g * sB; l += g * .85; } } }
              if (caps > 0) { const f = .95 * glint + .4 * facet + .2 * swell - capT; if (f > 0 && dash[i]) { const z = dash[i] * (f > .5 ? 1 : f * 2) * smooth(-.35, .75, Math.sin(t * (.6 + .5 * beat[i]) + beat[i] * 71)), g = caps * z * shade; if (z > spark[i]) spark[i] = z; R += g * sR * .92; G += g * sG; B += g * sB; l += g * .9; } } } } }
        if (s4 > 0) { const e = s4 * (.7 + .8 * fr); R += e; G += 4.1 * e; B += 10.6 * e; l += 3 * e; }
        if (mg > 0 && s < 0) { const d = (c - mo.c - .9 * rip * side) * mw, p = 1 - d * d; if (p > 0) { const f = .85 * glint + .5 * facet + .3 * rip - 1.15 + 1.3 * p; if (f > 0) { const g = mg * p * (f > 1 ? 1 : f) / (1 + l * .09); R += g * .78; G += g * .86; B += g; l += g * .87; } } }
        if (j < 2) { const a = 1 - (j ? .8 * sun : .9) * anc[j * cols + c]; R *= a; G *= a; B *= a; l *= a; }
        out[q] = R; out[q + 1] = G; out[q + 2] = B; br[i] = l;
      } }
    // foam: a thin broken line that comes and goes along the sand
    if (sun > .05) { const g = (46 + 44 * wind) * sun * (day.sun[0] * day.hit[3] + mean3(day.amb)) / 255; for (let k = 0; k < foam.length; k++) { const i = foam[k], c = i % cols, f = smooth(.36, .66, noise(c / 8 / sc, t * .11 + 5)) * (.55 + .45 * Math.sin(t * .5 + c * .05)); if (f < .06) continue; const q = i * 3, v = g * f; out[q] += v * .92; out[q + 1] += v; out[q + 2] += v * .96; br[i] += v; } }
    // the colour of that line: ink-slate by day, near black with a breath of blue at night
    const st = [0, 1, 2].map(k => S.day ? [7, 8, 14][k] * (1 - sun) + (S.day.amb[k] * .3 + day0(S.day.sun[k], S.day.hit[0]) + [6, 9, 15][k]) * sun : [7, 8, 14][k]);
    // ---- write
    const plain = S.day ? .27 * smooth(-14, -7, S.day.alt) * (1 - smooth(5, 15, S.day.alt)) : 0, crest = lerp(.62, .8, sun); // at dawn and dusk the lake is softer in colour than the sky it mirrors
    if (plain > .004) for (let i = 0; i < N; i++) if (br[i] > 1) { const q = i * 3, m = (out[q] * .35 + out[q + 1] * .4 + out[q + 2] * .25) * plain; out[q] = out[q] * (1 - plain) + m; out[q + 1] = out[q + 1] * (1 - plain) + m; out[q + 2] = out[q + 2] * (1 - plain) + m; }
    for (let j = 0; j < n; j++) for (let c = 0; c < cols; c++) {
      const i = j * cols + c, I = wl * cols + i; if (land[I]) continue; const l = br[i], o = I * 3; if (j < 2 && stone[i] && (!j || sun > turn[i])) { const h = stone[i], e = 1 / cover[h], q = i * 3; cod[I] = h; for (let k = 0; k < 3; k++) ink[o + k] = Math.min(235, (st[k] * .4 + out[q + k] * .5) * e); continue; } let k = level[i]; // a letter holds on a little before it changes, so nothing chatters
      while (k < 12 && l > STEP[k] * 1.12) k++; while (k > 0 && l < STEP[k - 1] * .88) k--; level[i] = k; if (!k) { cod[I] = 32; ink[o] = ink[o + 1] = ink[o + 2] = 0; continue; }
      let h; if (lying > turn[i]) { const q = i * 3, m = Math.max(out[q], out[q + 1], out[q + 2]), z = spark[i]; if (z > .1 && (z > .34 || m < 80)) h = z > .62 || m > 190 ? 61 : z > .3 || m > 60 ? 126 : 45; else {
        const y = wave[i] + .3 * (jit[i] - .5), was = held[i], need = m * (.86 + .28 * jit[i]) / 250; // was: 1 a crest, 2 z s x, 3 %, 4 fuller
        if (need < .41 && y > crest - (was === 1 ? .12 : 0) || mark[i] && need < .43) { held[i] = 1; const g = y < crest + .16 ? .74 : 1; h = need * g > .235 ? 61 : need * g > .13 ? 126 : need * g > .05 ? 45 : 46; }
        else { const e = need > (was === 4 ? .62 : .67) ? 4 : need > (was > 2 ? .41 : .445) ? 3 : 2; held[i] = e; h = e === 4 ? z > .03 ? 37 : need > .76 ? 77 : 56 : e === 3 ? 37 : jit[i] < .45 ? 122 : jit[i] < .8 ? 115 : 120; } } }
      else if (mark[i] && k > 1) h = k > 7 ? 61 : k > 3 ? 126 : 45; else {
      const lf = c ? br[i - 1] : l, rt = c < cols - 1 ? br[i + 1] : l, a = j ? br[i - cols] : l, b = j < n - 1 ? br[i + cols] : l, side = lf > rt ? lf : rt, was = kind[i];
      const kd = side < l * (was === 1 ? .82 : .62) && a > l * .5 && b > l * .5 ? 1 : a > b * (was === 2 ? 1.6 : 2.2) + 4 ? 2 : b > a * (was === 3 ? 1.6 : 2.2) + 4 ? 3 : 0; kind[i] = kd;
      h = SETS[kd][k]; }
      cod[I] = h;
      const e = 1 / cover[h], q = i * 3; let R = out[q] * e, G = out[q + 1] * e, B = out[q + 2] * e; const m = Math.max(R, G, B); if (m > 255) { const z = 255 / m, wh = spark[i] > .1 ? .55 * spark[i] : Math.min(mark[i] ? .6 : .42, (m / 255 - 1) * (mark[i] ? .25 : .1)); R *= z; G *= z; B *= z; R += (255 - R) * wh; G += (255 - G) * wh; B += (255 - B) * wh; }
      ink[o] = R; ink[o + 1] = G; ink[o + 2] = B; }
  };
  return { init, frame };
})();
