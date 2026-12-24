/* Paint first, then letters. The letter pass (shape-matched edge letters, ink divided by
   coverage, noisy ramp, glow on brightness squared) is learned from canal.py by
   @leo.code.art, whose header allows use and changes with credit. Rewritten for the browser. */
(function (R) {
  const SKY = R.SKY = R.SKY || {};
  const PX = 6, PY = 9, N = 3;                       // painting pixels per letter cell, samples per cell side
  const RAMP = " .:;/+irxvzoakuwXSZ4A0HKN8%#@MWB";
  const EDGES = "_-/\\|()<>^vLJ7TFY+Xox=*#@";
  const LR = .25, LG = .64, LB = .11;
  SKY.PX = PX; SKY.PY = PY; SKY.RAMP = RAMP;
  SKY.canvas = SKY.canvas || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });

  // ---- small tools
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const interp = (v, xs, ys) => { if (v <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (v <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (v - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const NT = 256, nt = new Float32Array(NT * NT); { const r = rng(77); for (let i = 0; i < nt.length; i++) nt[i] = r(); }
  const noise = (x, y) => { // 0..1, smooth, repeats every 256
    let xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const x0 = xi & 255, x1 = xi + 1 & 255, y0 = (yi & 255) << 8, y1 = (yi + 1 & 255) << 8;
    const a = nt[y0 + x0], b = nt[y0 + x1], c = nt[y1 + x0], d = nt[y1 + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const hex = h => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  // colour along stops: ramp(['#..','#..'],t) -> [r,g,b]
  const ramp = (stops, t) => { t = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, t | 0), f = t - i, a = stops[i], b = stops[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
  Object.assign(SKY, { clamp, lerp, smooth, interp, rng, hash, noise, hex, ramp });

  // ---- where things go. One unit (U) = 1% of the CN Tower's height, in painting pixels.
  SKY.layout = (vw, vh, dpr = 1) => {
    const phone = vw < 640 && vh > vw;
    let cw = phone ? Math.max(3.8, vw / 98) : Math.max(5.6, Math.min(vw / 240, vh / 88));
    const dw = Math.max(3, Math.round(cw * dpr)), dh = Math.round(dw * 1.5); cw = dw / dpr; // whole screen pixels per letter, so every letter is crisp
    const cols = Math.ceil(vw / cw - .01), rows = Math.ceil(vh / (dh / dpr) - .01);
    const L = { vw, vh, cw, ch: dh / dpr, dw, dh, cols, rows, phone, W: cols * PX, H: rows * PY };
    L.wl = Math.round(rows * (phone ? .748 : .747));  // first water row
    L.base = L.wl * PY;                               // y of the waterline
    L.U = phone ? L.H * .62 / 100 : Math.min(L.H * .69 / 100, L.W / 205);
    L.cx = Math.round(cols * (phone ? .25 : .243)) * PX + PX / 2; // axis of the CN Tower, middle of a cell
    L.X = phone ? p => L.cx + L.U * (p < 0 ? p : p < 60 ? p * .74 : 44.4 + (p - 60) * .5)
                : p => L.cx + L.U * (p < 0 ? p * .86 : p < 60 ? p : 60 + (p - 60) * .86);
    L.Y = p => L.base - L.U * p;
    L.sx = x => Math.round(x / PX) * PX; L.sy = y => Math.round(y / PY) * PY; // snap to the letter grid
    return L;
  };

  // ---- letter masks: every letter is fitted to nearly fill its cell
  const INK = '"IBM Plex Mono", "IBMPlexMono", Menlo, Consolas, monospace';
  let big = null;
  const glyphs = () => {
    if (big) return big; big = new Array(128);
    const S = 116, c = SKY.canvas(175, 210), g = c.getContext('2d', { willReadFrequently: true });
    for (let k = 33; k < 127; k++) {
      const ch = String.fromCharCode(k); g.clearRect(0, 0, 175, 210); g.font = `600 ${S}px ${INK}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineJoin = 'round'; g.fillText(ch, 86, 148); g.strokeText(ch, 86, 148);
      const d = g.getImageData(0, 0, 175, 210).data; let a = 175, b = 210, e = 0, f = 0;
      for (let y = 0; y < 210; y++) for (let x = 0; x < 175; x++) if (d[(y * 175 + x) * 4 + 3] > 20) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
      const w = e - a + 1, h = f - b + 1, bottom = Math.min(102, f + 1 - 48); let top = Math.max(0, Math.min(bottom - h, 104 - h));
      let tw = Math.min(w, 70), th = Math.min(h, 96); if ('@#%W8MB'.includes(ch)) { tw = 72; th = 96; }
      const t = SKY.canvas(78, 106), q = t.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high';
      q.drawImage(c, a, b, w, h, (78 - tw) / 2, Math.min(106 - th, Math.max(0, top)), tw, th); big[k] = t;
    }
    return big;
  };
  // alpha masks of size w x h, 128 letters, one long Uint8 array
  SKY.masks = (w, h) => {
    const G = glyphs(), out = new Uint8Array(128 * w * h), c = SKY.canvas(78, 106), g = c.getContext('2d', { willReadFrequently: true });
    for (let k = 33; k < 127; k++) { const d = G[k].getContext('2d').getImageData(0, 0, 78, 106).data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; const y1 = Math.max((y * 106 / h | 0) + 1, (y + 1) * 106 / h | 0), x1 = Math.max((x * 78 / w | 0) + 1, (x + 1) * 78 / w | 0);
        for (let j = y * 106 / h | 0; j < y1; j++) for (let i = x * 78 / w | 0; i < x1; i++) { s += d[(j * 78 + i) * 4 + 3]; n++; }
        out[(k * h + y) * w + x] = Math.round(255 * Math.pow(s / n / 255, .79)); } }
    return out;
  };
  let F = null;
  const font = () => {
    if (F) return F; const m = SKY.masks(6, 9), cover = new Float32Array(128); for (let k = 0; k < 128; k++) { let s = 0; for (let i = 0; i < 54; i++) s += m[k * 54 + i]; cover[k] = s / 54 / 255; }
    const m2 = SKY.masks(24, 30), prof = []; for (const ch of EDGES) { const k = ch.charCodeAt(0), p = new Float32Array(9); for (let y = 0; y < 30; y++) for (let x = 0; x < 24; x++) p[(y / 10 | 0) * 3 + (x / 8 | 0)] += m2[(k * 30 + y) * 24 + x] / 80;
      let a = 0, n = 0; for (const v of p) a += v / 9; for (let i = 0; i < 9; i++) { p[i] -= a; n += p[i] * p[i]; } n = Math.sqrt(n) + .42 * 255; for (let i = 0; i < 9; i++) p[i] /= n; prof.push([k, p]); }
    return F = { cover, prof };
  };

  // energy (0..255 brightness a cell should have) -> ink colour for a letter
  const inkOf = (code, r, g, b, e, out, o, lum0) => {
    const l = r * LR + g * LG + b * LB, v = e / Math.max(font().cover[code], .175), k = (1.52 + .62 * clamp(1 - l / 160)) * (l > 0 ? Math.max(1, v / (l + 1) * .55) : 1);
    let R1 = v + (r - l) * k, G1 = v + (g - l) * k, B1 = v + (b - l) * k; const m = Math.max(R1, G1, B1, 1); if (m > 255) { const q = Math.pow(m / 255, .83); R1 /= q; G1 /= q; B1 /= q; }
    out[o] = clamp(R1, 0, 255); out[o + 1] = clamp(G1, 0, 255); out[o + 2] = clamp(B1, 0, 255);
  };
  const LV = [[0, 22, 43, 76, 124, 193, 255], [0, 9, 28, 68, 131, 207, 255]], EN = [[0, 9, 19, 47, 104, 163, 215, 255], [0, 3, 10, 27, 68, 107, 142, 171]];

  // one cell of flat colour -> ramp letter + ink. For anything worked out live (water, sky).
  // set: string from thin to full; c: [r,g,b] painted colour 0..255 (may run past 255)
  SKY.cell = (S, col, row, c, set) => {
    const i = row * S.L.cols + col, l = c[0] * LR + c[1] * LG + c[2] * LB, lev = interp(l, LV[0], LV[1]);
    const z = Math.pow(clamp((lev - 9) / 227), .74), n = set.length - 1, k = Math.round(clamp(z * n + S.grain[i] * n / 31, 0, n));
    const code = set.charCodeAt(k); S.code[i] = code; if (code === 32) { S.ink[i * 3] = S.ink[i * 3 + 1] = S.ink[i * 3 + 2] = 0; return; }
    inkOf(code, c[0], c[1], c[2], interp(lev, EN[0], EN[1]), S.ink, i * 3);
  };

  // ---- the scene
  SKY.build = (vw, vh, dpr) => {
    const L = SKY.layout(vw, vh, dpr), n = L.cols * L.rows;
    const S = { L, code: new Uint8Array(n), ink: new Float32Array(n * 3), grain: new Float32Array(n), sky: new Uint8Array(n), stamps: [], lights: [], mean: null };
    const r = rng(1712); for (let i = 0; i < n; i++) S.grain[i] = r() * 2.72 - 1.36;
    const c = SKY.canvas(L.W, L.base), g = c.getContext('2d', { willReadFrequently: true }); S.g = g;
    S.gh = SKY.canvas(L.W, L.base).getContext('2d', { willReadFrequently: true }); SKY.cur = S; // light in the air has its own sheet, so it never turns into letters
    // S.put: lay one exact letter over the finished picture. c = [r,g,b] is the final ink. o: {soft:true} keeps it only if the cell is not empty sky
    S.put = (col, row, ch, c, o) => { if (col >= 0 && row >= 0 && col < L.cols && row < L.rows) S.stamps.push([row * L.cols + col, ch.charCodeAt(0), c[0], c[1], c[2]]); };
    // S.light: a cell whose brightness lives. wave(t) -> multiplier. Applied over whatever is in the cell.
    S.light = (col, row, wave) => { if (col >= 0 && row >= 0 && col < L.cols && row < L.rows) S.lights.push([row * L.cols + col, wave]); };
    const P = SKY.parts;
    for (const front of [0, 1, 2, 3]) {
      P.towers && P.towers.row(g, S, front);
      if (front === 1 && P.td) P.td.paint(g, S);
      if (front === 1 && P.cn) P.cn.paint(g, S);     // the tower stands in front of rows 0 and 1; row 2 has the dome beside it
      P.neon && P.neon.veil(g, S, front);
    }
    P.neon && P.neon.shore(g, S);
    compile(S, c, S.gh.canvas); S.still = { code: S.code.slice(), ink: S.ink.slice() };
    P.neon && P.neon.init && P.neon.init(S); P.water && P.water.init(S);
    return S;
  };

  const compile = (S, canvas, haze) => {
    const { L } = S, W = L.W, H = L.base, d = canvas.getContext('2d').getImageData(0, 0, W, H).data, wl = L.wl, cols = L.cols;
    const sw = cols * N, sh = wl * N, smp = new Float32Array(sw * sh * 4); // premultiplied samples (2 x 3 painting pixels each)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, q = ((y / 3 | 0) * sw + (x >> 1)) * 4, a = d[p + 3] / 255 / 6; smp[q] += d[p] * a; smp[q + 1] += d[p + 1] * a; smp[q + 2] += d[p + 2] * a; smp[q + 3] += a; }
    // glow of the painting itself: only bright spots, three widths, on one value per cell
    const br = new Float32Array(cols * wl * 3);
    for (let r = 0; r < wl; r++) for (let c = 0; c < cols; c++) { let R0 = 0, G0 = 0, B0 = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const q = ((r * 3 + j) * sw + c * 3 + i) * 4, l = (smp[q] * .4 + smp[q + 1] * .34 + smp[q + 2] * .26) / 255, f = clamp((l - .42) * 1.5) / 9; R0 += smp[q] * f; G0 += smp[q + 1] * f; B0 += smp[q + 2] * f; } const o = (r * cols + c) * 3; br[o] = R0; br[o + 1] = G0; br[o + 2] = B0; }
    const b1 = blur(br, cols, wl, 1.1, .8), b2 = blur(br, cols, wl, 3.6, 2.6), b3 = blur(br, cols, wl, 11, 8), glow = S.glow = new Float32Array(br.length); for (let i = 0; i < glow.length; i++) glow[i] = b1[i] * .3 + b2[i] * .5 + b3[i] * .85;
    // light hung in the air: what the halos painted, plus a little of the widest glow. Shown behind the letters.
    const hz = haze.getContext('2d').getImageData(0, 0, W, H).data, hc = new Float32Array(cols * wl * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, a = hz[p + 3] / 255 / 54; if (a) { const o = ((y / PY | 0) * cols + (x / PX | 0)) * 3; hc[o] += hz[p] * a; hc[o + 1] += hz[p + 1] * a; hc[o + 2] += hz[p + 2] * a; } }
    const hs = blur(hc, cols, wl, .9, .7); S.air = new Float32Array(cols * L.rows * 3); for (let i = 0; i < hs.length; i++) { S.air[i] = Math.min(80, hs[i] * .3 + b3[i] * .55 + b2[i] * .12); glow[i] += hs[i] * .5; }
    const F1 = font(), Lm = new Float32Array(cols * wl), cell = S.mean = new Float32Array(cols * wl * 3), hi = new Float32Array(cols * wl), lo = new Float32Array(cols * wl), sl = new Float32Array(cols * wl * 9);
    for (let r = 0; r < wl; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, sk = SKY.parts.neon ? SKY.parts.neon.sky(S, c, r, 0) : [4, 5, 14]; let A = 0, h = 0, l0 = 1e9, m = 0;
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const q = ((r * 3 + j) * sw + c * 3 + k) * 4, a = smp[q + 3]; A += a / 9; let R0 = smp[q] + sk[0] * (1 - a) + glow[i * 3], G0 = smp[q + 1] + sk[1] * (1 - a) + glow[i * 3 + 1], B0 = smp[q + 2] + sk[2] * (1 - a) + glow[i * 3 + 2]; const l = R0 * LR + G0 * LG + B0 * LB; sl[i * 9 + j * 3 + k] = l; if (l > h) h = l; if (l < l0) l0 = l; m += l / 9; cell[i * 3] += R0 / 9; cell[i * 3 + 1] += G0 / 9; cell[i * 3 + 2] += B0 / 9; }
      Lm[i] = m; hi[i] = h; lo[i] = l0; S.sky[i] = A < .2 ? 1 : 0;
    }
    const soft = blur(Lm, cols, wl, .96, .96, 1);
    for (let i = 0; i < cols * wl; i++) {
      const lt = Lm[i] + .58 * (Lm[i] - soft[i]) + .1 * (hi[i] - Lm[i]), lev = interp(lt, LV[0], LV[1]); let code;
      if (S.sky[i]) { SKY.cell(S, i % cols, i / cols | 0, [cell[i * 3], cell[i * 3 + 1], cell[i * 3 + 2]], SKY.parts.neon && SKY.parts.neon.SET || RAMP); continue; }
      if (hi[i] - lo[i] > 50 && lev < 143) { let best = -1e9; for (const [k, p] of F1.prof) { let s = 0; for (let j = 0; j < 9; j++) s += (sl[i * 9 + j] - Lm[i]) * p[j]; if (s > best) { best = s; code = k; } } }
      else code = RAMP.charCodeAt(Math.round(clamp(Math.pow(clamp((lev - 9) / 227), .74) * 31 + S.grain[i], 0, 31)));
      S.code[i] = code; if (code !== 32) inkOf(code, cell[i * 3], cell[i * 3 + 1], cell[i * 3 + 2], interp(lev, EN[0], EN[1]), S.ink, i * 3);
    }
    for (let i = 0; i < cols * wl; i++) if (!S.sky[i]) for (let c = 0; c < 3; c++) S.air[i * 3 + c] = Math.min(96, S.air[i * 3 + c] + cell[i * 3 + c] * .17);
    if (SKY.parts.neon && SKY.parts.neon.night) SKY.parts.neon.night(S);
    for (const [i, k, r, g, b] of S.stamps) { S.code[i] = k; S.ink[i * 3] = r; S.ink[i * 3 + 1] = g; S.ink[i * 3 + 2] = b; S.sky[i] = 0; const cv = F1.cover[k]; if (i < cols * wl) { cell[i * 3] = Math.max(cell[i * 3], r * cv); cell[i * 3 + 1] = Math.max(cell[i * 3 + 1], g * cv); cell[i * 3 + 2] = Math.max(cell[i * 3 + 2], b * cv); } }
  };
  const blur = SKY.blur = (a, w, h, sx, sy, ch = 3) => { // plain gaussian, edges repeat
    const pass = (src, s, dx) => { if (s <= 0) return src; const r = Math.ceil(s * 3), k = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / 2 / s / s); k.push(v); t += v; } const o = new Float32Array(src.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < ch; c++) { let v = 0; for (let i = -r; i <= r; i++) { const X = dx ? clamp(x + i, 0, w - 1) : x, Y = dx ? y : clamp(y + i, 0, h - 1); v += src[(Y * w + X) * ch + c] * k[i + r]; } o[(y * w + x) * ch + c] = v / t; } return o; };
    return pass(pass(a, sx, true), sy, false);
  };

  // ---- one moment. still: no motion at all (reduced motion uses t = 0 once)
  SKY.frame = (S, t) => {
    const { L } = S; S.ink.set(S.still.ink); S.code.set(S.still.code);
    SKY.parts.neon && SKY.parts.neon.frame && SKY.parts.neon.frame(S, t);
    for (const [i, w] of S.lights) { const m = w(t); S.ink[i * 3] = Math.min(255, S.ink[i * 3] * m); S.ink[i * 3 + 1] = Math.min(255, S.ink[i * 3 + 1] * m); S.ink[i * 3 + 2] = Math.min(255, S.ink[i * 3 + 2] * m); }
    SKY.parts.water && SKY.parts.water.frame(S, t);
  };

  // ---- plain drawing, for checking pictures outside a browser. k = output pixels per painting pixel
  SKY.toRGBA = (S, k) => {
    const { cols, rows } = S.L, w = PX * k, h = PY * k, W = cols * w, H = rows * h, M = SKY.masks(w, h), F1 = font(), out = new Uint8ClampedArray(W * H * 4), e = new Float32Array(cols * rows * 3), e2 = new Float32Array(e.length);
    for (let i = 0; i < cols * rows; i++) for (let c = 0; c < 3; c++) { const v = S.ink[i * 3 + c] * F1.cover[S.code[i]]; e[i * 3 + c] = v; e2[i * 3 + c] = v * v / 65025; }
    const near = blur(e, cols, rows, .87, .61), far = blur(e2, cols, rows, 3.5, 2.2);
    const s = new Float32Array(e.length); for (let i = 0; i < s.length; i++) s[i] = Math.min(255, near[i] * .56 + far[i] * 112 + (S.air ? S.air[i] : 0));
    for (let y = 0; y < H; y++) { const r = y / h | 0, fy = clamp(y / h - .5, 0, rows - 1.001), y0 = fy | 0, v = fy - y0; for (let x = 0; x < W; x++) { const c = x / w | 0, i = r * cols + c, m = M[(S.code[i] * h + y % h) * w + x % w] / 255, fx = clamp(x / w - .5, 0, cols - 1.001), x0 = fx | 0, u = fx - x0, p = (y * W + x) * 4, a = (y0 * cols + x0) * 3, b = a + 3, d = a + cols * 3, f = d + 3;
      for (let q = 0; q < 3; q++) { const g = (s[a + q] * (1 - u) + s[b + q] * u) * (1 - v) + (s[d + q] * (1 - u) + s[f + q] * u) * v, l = S.ink[i * 3 + q] * m; out[p + q] = 255 - (255 - l) * (255 - g) / 255; } out[p + 3] = 255; } }
    return { W, H, data: out };
  };
  SKY.parts = SKY.parts || {};
})(typeof globalThis !== 'undefined' ? globalThis : window);
