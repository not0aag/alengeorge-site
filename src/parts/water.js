/* The lake at night, traced from the picture above it.
   Every frame the light of the city is read as it stands (each letter's colour times the ink it covers), and every cell of
   water sends one ray off its little slope back up to it. Nothing is painted: a window that goes dark goes dark down here too.
     gather  the city's light, one running sum per column, so a ray that widens (rough water) costs the same as a sharp one
     trace   slope -> place looked at -> light; the lagoon looks at the trees and lamps of the island in front of it instead
     write   letters picked by how bright a cell is and which way the light runs through it
   The waves are pairs of fixed noise fields turned in phase (A cos p + B sin p), an idea learned from hanriver.py by
   @leo.code.art (credit, own code), so the water lives without sliding anywhere. */
SKY.parts.water = (() => {
  const { noise, clamp, lerp, smooth, hash } = SKY;
  // how the lake behaves. calm 0 = glass, 1 = this night, 2 = a breeze, 3 = a windy day
  const LAKE = SKY.LAKE = { calm: 1, gain: 2, streak: 1.6, vivid: 1.3, dark: 10, core: 195, focus: 1 };
  //   gain  strength of the mirror      streak  the long line a strong light draws toward us    vivid  1 = colours as they are
  //   dark  light weaker than this sinks into black    core  how bright the brightest light can get
  //   focus how much deeper the dim strips between towers sink than the bright line of a tower, 0..1
  // length and thickness in cells at the far shore and at the island, seconds per turn, how far the turn runs ahead down the rows
  const WAVES = [
    { l: [40, 110], h: [2.4, 6], T: 34, run: 1.2 },     // 0 slow swell
    { l: [22, 60], h: [1, 2.3], T: 26, run: 1.6 },      // 1 ripple: the long dark breaks
    { l: [10, 30], h: [.7, 1.2], T: 19, run: 0 },       // 2 facet
    { l: [4, 11], h: [.5, .8], T: 14, run: 0 } ];       // 3 glint
  const REACH = 97; // how high up the tower (in % of its height) the last row before the island still sees
  // the lake by day. still / breeze: how much it moves without and with wind (LAKE.calm is the night). body: its own colour, still and in the breeze. glitter: the sun on the ripples. caps: small white crests at midday. shoal: how far the shallows of the beach glow turquoise
  const DAY = LAKE.day = { still: .5, breeze: 1.7, body: [.34, .7], mirror: [1.16, .44], glitter: 250, caps: 120, shoal: .62 };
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
    const cv = SKY.font().cover, cover = new Float32Array(128); for (let k = 33; k < 127; k++) cover[k] = Math.max(.1, cv[k]);
    W = { S, shoal, foam, cool: new Float32Array(cols), lee, F, n, nh, N, sc, at, bank, cover, raw: cv, sum: new Float32Array(cols * (wl + 1) * 3), hot: new Float32Array(cols * (wl + 1) * 3), tmp: new Float32Array((wl + 1) * 6), out: new Float32Array(N * 3), br: new Float32Array(N), level: new Uint8Array(N), kind: new Uint8Array(N), col: new Float32Array(cols), lead: new Float32Array(cols), turn: Float32Array.from({ length: N }, (_, i) => { const c = i % cols, j = i / cols | 0; return .06 + .84 * clamp(.5 + 1.5 * (.6 * noise(c / 15 / sc, j * .9 + 11) + .32 * noise(c / 5 / sc, j * 1.7 + 50) + .08 * hash(c, j, 77) - .5)); }), veil: new Float32Array(cols), glit: new Float32Array(cols) };
  };

  // strokes from faint to blazing: light that lies flat, that stands (a tower's line), that sits high or low in its cell
  const SETS = [" ..--~===+%##", " .::|||IIHH##", " .''\"\"^==+%##", " ..,___==+%##"].map(s => Array.from(s, c => c.charCodeAt(0)));
  const DAYSET = Array.from(" ..---~====+**", c => c.charCodeAt(0)); // by day only lying strokes, so a ripple thins out at both ends:  . - ~ = ~ - .
  // full daylight: letters that fill their cell, so the lake is one deep blue and not lines on black
  const FULL = Array.from(" zz%%%%888##M", c => c.charCodeAt(0));
  const STEP = [2.3, 4.6, 8, 13, 20, 29, 40, 54, 72, 94, 120, 150];
  // every column takes a little from its neighbours: no lens is perfectly sharp, and single windows stop crackling
  const soften = (a, cols, m, tmp) => { for (let y = 0; y < m; y++) tmp[y] = a[y]; for (let c = 0; c < cols; c++) { const o = c * m, n = c < cols - 1 ? o + m : o; for (let y = 0; y < m; y++) { const v = a[o + y]; a[o + y] = tmp[y] * .25 + v * .5 + a[n + y] * .25; tmp[y] = v; } } };
  const mean3 = a => (a[0] + a[1] + a[2]) / 3;
  const frame = (S, t) => {
    if (!W || W.S !== S) init(S); const sun = S.day ? S.day.k : 0, body = S.day ? S.day.water : null, day = sun > 0 ? S.day : null; // by day the lake mirrors the sky plainly and shows its own colour
    const { L } = S, { F, n, nh, N, sc, at, bank, cover, raw, sum, hot, tmp, out, br, level, kind, col, lead } = W, cols = L.cols, wl = L.wl, land = S.land, ink = S.ink, cod = S.code, w1 = wl + 1, D = w1 * 3, wind = day ? day.wind * lerp(.4, 1, smooth(8.6, 10.6, day.h)) * (1 - .62 * smooth(16.4, 17.7, day.h)) : 0, // on the water the breeze comes later and goes earlier
      K = day ? lerp(LAKE.calm, lerp(DAY.still, DAY.breeze, wind), sun) : LAKE.calm, cs = [0, 0, 0, 0], sn = [0, 0, 0, 0], [F0, F1, F2, F3] = F;
    // dusk: the sky is a mirror's first guest, not a lamp. ref: how bright that sky is, what is darker sinks and what is brighter comes forward
    const { turn, veil, shoal, foam, cool, lee } = W, skin = S.sky, dusk = S.day ? smooth(-17, -8.5, S.day.alt) : 0, bright = a => a[0] * .3 + a[1] * .5 + a[2] * .2, ref = day ? Math.max(14, bright(day.low) * .55 + bright(day.high) * .3 + bright(day.glow) * .3) : 1, rf = 1 / ref, soak = Math.min(1, sun * 6), low = day ? smooth(17, 3, day.alt) : 0, lying = S.day ? Math.max(sun, smooth(-12, -5, S.day.alt)) : 0, bR = body ? body[0] * (1 - .12 * wind) : 0, bG = body ? body[1] * (1 + .1 * wind) : 0, bB = body ? body[2] * (1 - .1 * wind) : 0, bL = body ? body[0] * .3 + body[1] * .5 + body[2] * .2 : 0, sR = day ? day.sun[0] / 255 : 0, sG = day ? day.sun[1] / 255 : 0, sB = day ? day.sun[2] / 255 : 0; // bR.. the lake's colour, greener in the breeze
    // where the sun plays on the ripples: right in the morning, close by at noon, left in the afternoon
    const gx = day ? (.5 + .72 * Math.sin((day.az - 345) / 57.3)) * cols : 0, gw = day ? (.08 + .07 * smooth(10, 60, day.alt)) * cols : 1, gk = day ? DAY.glitter * (.3 + .7 * wind) * smooth(2, 25, day.alt) * sun : 0, gy = day ? .2 + .4 * smooth(15, 65, day.alt) : 0, cap = day ? DAY.caps * smooth(.3, .9, wind) : 0, capT = 3.05 - .85 * wind, still = (1 - wind) * sun, shal = DAY.shoal * sun; if (day) cool.fill(0);
    // ---- gather. Strong light counts for more than its share, neon more than window gold, green most (a dark-adapted eye sees it best), the street at the edge less
    for (let c = 0; c < cols; c++) { let R = 0, G = 0, B = 0, X = 0, Y = 0, Z = 0, o = c * D; for (let y = 1; y <= wl; y++) { o += 3; const i = (wl - y) * cols + c, k = raw[cod[i]]; if (k > 0) { const q = i * 3, r = ink[q] * k, g = ink[q + 1] * k, b = ink[q + 2] * k, m = r > g ? r > b ? r : b : g > b ? g : b; if (m > 2) {
          let v = r >= g && g > b ? 3 * (g - b) / r : 0; v = v > 1 ? 1 : v; const s = g > r && g > b ? 2.6 * (1 - (r > b ? r : b) / g) : 0, lo = r < g ? r < b ? r : b : g < b ? g : b; let e = (.05 + m * .014) * (1 - .45 * v + .5 * (1 - v) * (m - lo) / m + s) * (y < 6 ? .34 : 1); if (sun) e += (.5 - e) * sun; if (dusk) e += (.5 - e) * dusk * (skin[i] ? 1 : .45); R += r * e; G += g * e; B += b * e;
          if (m > 24 && y > 5 && sun < 1) { const h = (m - 24) / m * e, l = lo * .6; X += (r - l) * h; Y += (g - l) * h; Z += (b - l) * h; } } } sum[o] = R; sum[o + 1] = G; sum[o + 2] = B; hot[o] = X; hot[o + 1] = Y; hot[o + 2] = Z; } }
    soften(sum, cols, D, tmp); if (sun < 1) soften(hot, cols, D, tmp);
    // which columns lead: the brightest line of a tower keeps its light, the dim strips between towers give theirs up
    { const r = Math.max(4, Math.round(9 * sc)); let a = 0; for (let c = 0; c < cols; c++) { const o = c * D + wl * 3; col[c] = Math.sqrt(sum[o] + sum[o + 1] + sum[o + 2]); } for (let c = -r; c <= r; c++) a += col[Math.abs(c)];
      for (let c = 0; c < cols; c++) { const q = clamp((col[c] * (2 * r + 1) / (a + 1e-3) - .7) / .6); lead[c] = LAKE.dark * (1 - .5 * LAKE.focus + LAKE.focus * 5 * (1 - q * q * (3 - 2 * q))); const x = c + r + 1; a += col[x < cols ? x : 2 * cols - 1 - x] - col[Math.abs(c - r)]; } }
    // ---- trace
    const VV = LAKE.vivid + .55 * low * sun, CORE = LAKE.core, edge = cols - 1.01;
    for (let j = 0; j < n; j++) {
      const u = Math.min(1, j / (nh - 1)), base = j * cols, h0 = at[j], step = at[j + 1] - at[j], side = (.1 + 1.1 * u) * Math.sqrt(sc) * K, up = (.015 + .065 * u) * K, rough = step * .6 + h0 * (.01 + .03 * u) * K, gain = LAKE.gain * (j < 1 ? .5 : 1), mid = lerp(1, .74, u), b1 = lerp(.08, .4, u) * K, b2 = lerp(.05, .17, u) * K, b3 = .05 * K,
        sa = Math.min(wl - 1, h0 * .42) | 0, sb = Math.min(wl, h0 * 1.15 + 3) | 0, sk = (1 - sun) * LAKE.streak * (.25 + .75 * u) / (9 + .5 * (sb - sa));
      for (let k = 0; k < 4; k++) { const p = 6.28318 * t / F[k].T + F[k].ph[j]; cs[k] = Math.cos(p); sn[k] = Math.sin(p); }
      const dl = lerp(lerp(.8, .46, u), lerp(.5, .3, u), wind) * lerp(DAY.mirror[0], DAY.mirror[1], wind), bo = lerp(DAY.body[0], DAY.body[1], wind) * lerp(1.02, .86, u) * (1 - .5 * low) * (j < 1 ? .3 : j < 2 ? .75 : 1), rim = j < 1 ? .45 : 1, e1 = .12 + .11 * wind, e2 = .05 + .14 * wind, e3 = .02 + .12 * wind, gu = gk > 0 ? Math.exp(-Math.pow((u - gy) / .5, 2)) : 0, gi = 1 / (gw * (.55 + .9 * u)), caps = j > 2 ? cap * (.55 + .45 * u) : 0;
      if (day) { let a = noise(t * .05, j / 11 + 7.3), a2 = noise(t * .03, j * .83 + 60); for (let c = 0; c < cols; c += 16) { const b = noise((c + 16) / 95 / sc + t * .05, j / 11 + 7.3), b2 = noise((c + 16) / 60 / sc + t * .03, j * .83 + 60); for (let k = 0; k < 16 && c + k < cols; k++) { const v = a2 + (b2 - a2) * k / 16; veil[c + k] = 1 + (.1 + .22 * wind) * (a + (b - a) * k / 16 - .5) + (v > .62 ? (v - .62) * wind * .9 : 0); } a = b; a2 = b2; } if (S.cloudShade) for (let c = 0; c < cols; c++) { const s = SKY.dayShade.at(c, j); if (s > .01) { veil[c] *= 1 - .46 * s; cool[c] = .3 * s; } } } // slow cloud light, long pale lines the wind draws, and the shadows of the clouds themselves
      const c0 = cs[0], c1 = cs[1], c2 = cs[2], c3 = cs[3], s0 = sn[0], s1 = sn[1], s2 = sn[2], s3 = sn[3];
      for (let c = 0; c < cols; c++) {
        const i = base + c, q = i * 3; if (land[wl * cols + i]) { br[i] = 0; continue; }
        const shade = veil[c], swell = F0.A[i] * c0 + F0.B[i] * s0, rip = F1.A[i] * c1 + F1.B[i] * s1, facet = F2.A[i] * c2 + F2.B[i] * s2, glint = F3.A[i] * c3 + F3.B[i] * s3;
        let x = c + side * (.45 * swell + .8 * rip + .35 * facet); x = x < 0 ? -x : x; if (x > edge) x = 2 * edge - x; const x0 = x | 0, v = x - x0, v0 = 1 - v;
        // which facets lean our way: nearly all far off, with long dark breaks close by
        let w = mid + b1 * rip + b2 * facet + b3 * glint + .08 * K * swell; w = w < 0 ? 0 : w > 1.25 ? 1.25 : w; w *= w;
        let R = 0, G = 0, B = 0, dk = 3; const s = bank[i];
        if (s < 0 || lying) { const part = s < 0 ? 1 : lying; // by day the lagoon behind the island holds the same sky as the open lake
          dk += (lead[x0] * v0 + lead[x0 + 1] * v - dk) * part;
          let h = h0 * (1 + up * (.8 * swell + .7 * rip + .2 * facet)); if (lying) { const top = wl * (1.8 - .5 * lee[i] - .5 * lying); if (h > top) h = top; } let a = h - rough, b = h + rough; a = a < 0 ? 0 : a; b = b > wl ? wl : b;
          if (b > a + .5) { const a0 = a | 0, b0 = Math.min(wl - 1, b | 0), av = a - a0, bv = b - b0, z = gain * part / (b - a);
            for (let d = 0; d < 2; d++) { const z1 = z * (d ? v : v0), p = (x0 + d) * D + a0 * 3, e = (x0 + d) * D + b0 * 3; R += z1 * (sum[e] + (sum[e + 3] - sum[e]) * bv - sum[p] - (sum[p + 3] - sum[p]) * av); G += z1 * (sum[e + 1] + (sum[e + 4] - sum[e + 1]) * bv - sum[p + 1] - (sum[p + 4] - sum[p + 1]) * av); B += z1 * (sum[e + 2] + (sum[e + 5] - sum[e + 2]) * bv - sum[p + 2] - (sum[p + 5] - sum[p + 2]) * av); } }
          if (sk > 0) for (let d = 0; d < 2; d++) { const z1 = gain * part * sk * (d ? v : v0), p = (x0 + d) * D + sa * 3, e = (x0 + d) * D + sb * 3; R += z1 * (hot[e] - hot[p]); G += z1 * (hot[e + 1] - hot[p + 1]); B += z1 * (hot[e + 2] - hot[p + 2]); } }
        if (s >= 0) { const d = (wl + j - s) * 1.25 * (1 + .12 * K * (rip + facet)), y = s - d + .3, y0 = Math.floor(y), i2 = y0 * cols + x0, yv = y - y0; if (y0 >= wl && land[i2]) for (let e = -1; e < 3; e++) { const i3 = i2 + e * cols; if (land[i3] && (soak || ink[i3 * 3] > 120)) { const v = ink[i3 * 3], k = raw[cod[i3]] * (soak ? (v > 120 ? 1 - soak : 0) + soak * clamp((v - 60) / 140) : 1) * (e < 0 ? 1 - yv : e > 1 ? yv : 1) * .33; R += ink[i3 * 3] * k; G += ink[i3 * 3 + 1] * k; B += ink[i3 * 3 + 2] * k; } } }
        const m = (R + G + B) / 3; R = m + (R - m) * VV; G = m + (G - m) * VV; B = m + (B - m) * VV; if (R < 0) R = 0; if (G < 0) G = 0; if (B < 0) B = 0;
        let l = (R > G ? R > B ? R : B : G > B ? G : B) * .5 + R * .15 + G * .25 + B * .1; if (sun) { dk += (1 - dk) * sun; let q = l * rf * (1 - .45 * lee[i]); if (still > 0) q += (q - 1) * still * (q > 1 ? 1.1 : .3); q = q > 2.4 ? 2.4 : q < 0 ? 0 : q; w += (dl * (.3 + .7 * q) * (1 + wind * (.22 * rip + .3 * facet)) * shade * rim - w) * sun; if (w < 0) w = 0; } let z = w * l / (l + dk); z /= 1 + z * l / CORE; R *= z; G *= z; B *= z; l *= z;
        // the water's own body: a trace of navy on the backs of the swell, black between
        const s4 = .4 * swell + .4 * rip + .15 * facet - .95; if (body) { let a = (.72 + .16 * swell + .13 * rip + .1 * facet + .05 * glint) * lerp(.7, 1.05, u); if (sun) { const f = bo * (1 - .2 * lee[i]) * (1 + .16 * swell + e1 * rip + e2 * facet + e3 * glint) * shade; a += ((f < .3 ? .2 + f / 3 : f) - a) * sun; } const e = a > 0 ? a : 0; R += bR * e; G += bG * e; B += bB * e; l += bL * e;
          if (sun) { const h = shoal[i] * shal; if (h > .01) { R += bR * h * .9; G += bG * h; B += bB * h * .62; l += bL * h; } const co = cool[c]; if (co > 0) { R *= 1 - co; G *= 1 - co * .45; }
            if (s < 0) { if (gu > .02) { const d = (c - gx) * gi, e = 1 - d * d; if (e > 0) { const p = e * e * gu, f = 1.05 * glint + .4 * facet + .15 * rip - 2.35 + 1.75 * p; if (f > 0) { const g = gk * (f > 1 ? 1 : f); R += g * sR; G += g * sG; B += g * sB; l += g * .85; } } }
              if (caps > 0) { const f = .95 * glint + .4 * facet + .2 * swell - capT; if (f > 0) { const g = caps * (f > .5 ? 1 : f * 2) * shade; R += g * sR * .92; G += g * sG; B += g * sB; l += g * .9; } } } } }
        if (s4 > 0) { R += 1.2 * s4; G += 3.4 * s4; B += 11 * s4; l += 3 * s4; }
        out[q] = R; out[q + 1] = G; out[q + 2] = B; br[i] = l;
      } }
    // foam: a thin broken line that comes and goes along the sand
    if (sun > .05) { const g = (46 + 44 * wind) * sun * (day.sun[0] * day.hit[3] + mean3(day.amb)) / 255; for (let k = 0; k < foam.length; k++) { const i = foam[k], c = i % cols, f = smooth(.36, .66, noise(c / 8 / sc, t * .11 + 5)) * (.55 + .45 * Math.sin(t * .5 + c * .05)); if (f < .06) continue; const q = i * 3, v = g * f; out[q] += v * .92; out[q + 1] += v; out[q + 2] += v * .96; br[i] += v; } }
    // ---- write
    for (let j = 0; j < n; j++) for (let c = 0; c < cols; c++) {
      const i = j * cols + c, I = wl * cols + i; if (land[I]) continue; const l = br[i], o = I * 3; let k = level[i]; // a letter holds on a little before it changes, so nothing chatters
      while (k < 12 && l > STEP[k] * 1.12) k++; while (k > 0 && l < STEP[k - 1] * .88) k--; level[i] = k; if (!k) { cod[I] = 32; ink[o] = ink[o + 1] = ink[o + 2] = 0; continue; }
      let h; if (sun > turn[i]) h = FULL[k]; else {
      const lf = c ? br[i - 1] : l, rt = c < cols - 1 ? br[i + 1] : l, a = j ? br[i - cols] : l, b = j < n - 1 ? br[i + cols] : l, side = lf > rt ? lf : rt, was = kind[i];
      const kd = side < l * (was === 1 ? .82 : .62) && a > l * .5 && b > l * .5 ? 1 : a > b * (was === 2 ? 1.6 : 2.2) + 4 ? 2 : b > a * (was === 3 ? 1.6 : 2.2) + 4 ? 3 : 0; kind[i] = kd;
      h = lying > turn[i] ? DAYSET[k] : SETS[kd][k]; }
      cod[I] = h;
      const e = 1 / cover[h], q = i * 3; let R = out[q] * e, G = out[q + 1] * e, B = out[q + 2] * e; const m = Math.max(R, G, B); if (m > 255) { const z = 255 / m, wh = Math.min(.42, (m / 255 - 1) * .1); R *= z; G *= z; B *= z; R += (255 - R) * wh; G += (255 - G) * wh; B += (255 - B) * wh; }
      ink[o] = R; ink[o + 1] = G; ink[o + 2] = B; }
  };
  return { init, frame };
})();
