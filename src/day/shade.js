/* What stands between the sun and the things it lights: shadows of clouds that drift over the city, the lake and the island, shadows that towers throw on the towers behind them, and clouds passing in the glass. */
SKY.dayShade = (() => {
  const { clamp, lerp, smooth, interp, noise, hash } = SKY; let L, W; const RAD = Math.PI / 180, STEP = 8;
  // hour -> how much of the ground lies in cloud shadow
  const COVER = [[7.5, 0], [9.5, .55], [12, .85], [14.5, 1], [17, .8], [19.2, 0]], CH = COVER.map(v => v[0]), CV = COVER.map(v => v[1]);
  const init = (S, glass) => { L = S.L; const { cols, rows, wl } = L, names = Object.keys(SKY.SIZE), B = {}, un = 1 / (L.col(1) - L.col(0)), x0 = L.col(0), n = wl * cols, pane = [], solid = [];
    for (let i = 0; i < n; i++) if (!S.sky[i]) { const o = S.own[i], c = i % cols, r = i / cols | 0, b = B[o] = B[o] || { o, c0: c, c1: c, r0: r, tall: (SKY.SIZE[names[o - 1]] || [0, 0, 6])[2], d: (SKY.SIZE[names[o - 1]] || [0, 0, 0, 0, 2450])[4] }; b.c0 = Math.min(b.c0, c); b.c1 = Math.max(b.c1, c); solid.push(i); if (glass[i] > .03) pane.push(i); }
    const list = Object.values(B); for (const b of list) { b.f = b.d / 2600; b.bin = b.d < 2420 ? 0 : b.d < 2900 ? 1 : 2; b.top = new Float32Array(b.c1 - b.c0 + 1); b.by = b.o > names.length ? [] : list.filter(a => a.o <= names.length && b.d - a.d > 12 && b.d - a.d < 700).map(a => { const s = SKY.SIZE[names[a.o - 1]], k = a.d / 2600; return { z: (b.d - a.d) / 5.53, a: (s[0] - s[1] / 2) * k, b: (s[0] + s[1] / 2) * k, h: s[2] * k }; }); }
    W = { B, list, un, x0, solid: Int32Array.from(solid), pane: Int32Array.from(pane), glass, lit: new Float32Array(cols * rows).fill(1), row: [0, 1, 2].map(() => new Float32Array(cols + 80)), gw: Math.ceil(cols / STEP) + 2, ground: null, power: 0 }; W.ground = new Float32Array(W.gw * (rows - wl)); return W; };
  // one patch of cloud shadow: 0 sun .. 1 shade, soft edges
  const patch = (x, z, H, k) => smooth(.64 - .13 * k, .8 - .13 * k, .72 * noise(x / 34 - H * .62 + 70, z * 1.3 + 9 + H * .11) + .28 * noise(x / 11 - H * 1.9, z * 3 + 40));
  // before the daylight of the solid things is worked out: how much of the sun reaches every cell, S.sunlit 0..1
  const frame = (S, l) => { const { cols, rows, wl } = L, { B, list, un, x0, solid, lit, row, ground, gw } = W, H = l.h, k = interp(H, CH, CV), P = W.power = k * smooth(5, 20, l.alt); S.sunlit = lit; S.cloudShade = P > 0 ? W : null;
    if (l.alt < 1) { if (W.was !== 1) lit.fill(1); W.was = 1; return; } W.was = 0;
    for (let b = 0; b < 3; b++) for (let c = 0; c < cols + 80; c++) row[b][c] = P > 0 ? .62 * P * patch((c - x0) * un, 1.7 + b * .55, H, k) : 0;
    // towers in the way: where the top of their shadow reaches on every column of the ones behind
    const az = (l.az - 163) * RAD, ca = Math.cos(l.alt * RAD), sz = ca * Math.cos(az), sx = ca * Math.cos((l.az - 78) * RAD), sy = Math.sin(l.alt * RAD), cast = smooth(.05, .2, sz) * smooth(2, 9, l.alt);
    for (const b of list) { b.top.fill(1e4); if (cast > 0) for (const a of b.by) { const s = a.z / sz, h = a.h - s * sy; if (h < 2) continue; const c0 = Math.max(b.c0, Math.ceil(x0 + (a.a - s * sx) / b.f / un)), c1 = Math.min(b.c1, Math.floor(x0 + (a.b - s * sx) / b.f / un)), r = L.row(h / b.f); for (let c = c0; c <= c1; c++) if (r < b.top[c - b.c0]) b.top[c - b.c0] = r; } }
    for (let j = 0; j < solid.length; j++) { const i = solid[j], c = i % cols, r = (i - c) / cols, b = B[S.own[i]], q = r - b.top[c - b.c0], v = q > 1 ? 1 : q < -1 ? 0 : (q + 1) / 2; lit[i] = (1 - row[b.bin][c + ((wl - r) * .3 | 0)]) * (1 - .8 * cast * v); }
    if (P > 0) for (let j = 0; j < rows - wl; j++) { const u = j / (rows - wl), p = .55 + 1.5 * u; for (let g = 0; g < gw; g++) ground[j * gw + g] = P * patch((g * STEP - x0) * un / p, .4 + 2.2 * (1 - u) * (1 - u), H, k); } };
  // cloud shadow on the lake and the island: x column, j row below the city's edge -> 0..1
  const at = (c, j) => { const g = c / STEP | 0, f = c / STEP - g, o = j * W.gw + g, G = W.ground; return G[o] + (G[o + 1] - G[o]) * f; };
  // clouds in the glass, over the daylight that is already there
  const mirror = (S, l, D) => { const k = interp(l.h, CH, CV) * .8 + .2 * smooth(-1, 6, l.alt), P = k * smooth(-1, 8, l.alt); if (P <= .01) return; const { cols } = L, { pane, glass, B } = W, H = l.h, R = l.low[0] * .5 + 88 * smooth(0, 14, l.alt), G = l.low[1] * .5 + 92 * smooth(0, 14, l.alt), U = l.low[2] * .45 + 88 * smooth(0, 14, l.alt);
    for (let j = 0; j < pane.length; j++) { const i = pane[j], o = S.own[i], c = i % cols, r = (i - c) / cols, x = (c - B[o].c0) / 9 + o * 3.7, m = .7 * noise(x - H * .5, r / 8 + x * .3 + o * 1.9) + .3 * noise(x * 2.7 - H * 1.3, r / 3 + o), v = smooth(.5, .72, m) * glass[i] * 1.5 * P; if (v < .01) continue; const q = i * 3, s = .45 + .55 * S.sunlit[i]; D[q] += R * v * s; D[q + 1] += G * v * s; D[q + 2] += U * v * s; } };
  // the island in the same drifting shade
  const land = (S, l, D) => { if (!(W.power > 0)) return; const { cols, rows, wl } = L; for (let r = wl; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; if (!S.land[i]) continue; const s = at(c, r - wl); if (s < .01) continue; const q = i * 3; D[q] *= 1 - .5 * s; D[q + 1] *= 1 - .46 * s; D[q + 2] *= 1 - .36 * s; } };
  return { init, frame, at, mirror, land };
})();
