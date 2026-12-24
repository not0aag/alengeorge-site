/* What the page may do to the picture: switch the city on, keep the light on one part of it, and carry a small lamp under the pointer. */
SKY.mood = (() => {
  const { clamp, hash, smooth } = SKY, M = { power: 1, sign: 1, dim: 0, box: null, px: -99, py: -99, lamp: 0, rings: [] };
  let S0, mask, amask, air, key = '';
  // rows and columns that stay lit; everything else sinks by `dim`
  const remask = S => { const { cols, rows, wl } = S.L, b = M.box, g = S.sign, soft = 3; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; let k = 1; if (M.dim > 0) { const d = b ? Math.max(b[0] - c, c - b[1], (b[2] - r) * 1.5, (r - b[3]) * 1.5, 0) : 99; k = 1 - M.dim * smooth(0, soft, d); }
        if (M.power < 1) { const at = r < wl ? .1 + .62 * c / cols + .2 * hash(c >> 2, r >> 1, 3) : .3 + .6 * c / cols + .08 * hash(c, r); k *= smooth(at, at + .1, M.power * 1.1); if (S.sign && r >= S.sign.y0 - 1 && r <= S.sign.y1) k = M.power < .8 ? 0 : M.power < .84 ? 1 : M.power < .87 ? .15 : M.power < .93 ? .9 : M.power < .95 ? .3 : 1; } if (g && r > g.y0 - 9 && r < g.y1 + 9) { const d = Math.max(g.x0 - c, c - g.x1, g.y0 - r, r - g.y1, 0); amask[i] = k * (1 - (1 - M.sign) * (1 - smooth(1, 9, d))); if (g.lit[i]) k *= M.sign; } else amask[i] = k; mask[i] = k; }
    for (let i = 0; i < mask.length; i++) for (let j = 0; j < 3; j++) S.air[i * 3 + j] = air[i * 3 + j] * amask[i]; };
  const apply = (S, t) => { const { cols, rows, wl } = S.L; if (S !== S0) { S0 = S; mask = new Float32Array(cols * rows); amask = new Float32Array(cols * rows); air = S.air.slice(); key = ''; }
    const now = [M.power.toFixed(3), M.dim.toFixed(3), M.sign.toFixed(2), M.box].join(); if (now !== key) { key = now; remask(S); }
    const I = S.ink; if (M.dim > 0 || M.power < 1 || M.sign < 1) for (let i = 0; i < mask.length; i++) { const k = mask[i]; if (k < 1) { I[i * 3] *= k; I[i * 3 + 1] *= k; I[i * 3 + 2] *= k; } }
    // the pointer's lamp: letters near it burn brighter, and people switch their lights on as it passes
    if (M.lamp > .02) { const R = Math.max(14, Math.round(cols * .062)), V = Math.round(R / 1.5), c0 = Math.round(M.px), r0 = Math.round(M.py); for (let r = Math.max(0, r0 - V); r < Math.min(rows, r0 + V + 1); r++) for (let c = Math.max(0, c0 - R); c < Math.min(cols, c0 + R + 1); c++) { const d = Math.hypot((c - M.px) / R, (r - M.py) / V); if (d >= 1) continue; const i = r * cols + c, f = Math.min(1, (1 - d) * 1.5) * M.lamp; if (S.code[i] === 32) continue;
          if (r < wl - 2 && !S.sky[i] && (c >> 1) % 2 === 0 && hash(c >> 1, r, 9)  < f * .8 && (r & 1) && !(S.sign && r <= S.sign.y1)) { S.code[i] = hash(c, r, 4) < .8 ? 35 : 37; I[i * 3] = Math.max(I[i * 3], 255 * Math.min(1, f * 2.4)); I[i * 3 + 1] = Math.max(I[i * 3 + 1], 190 * Math.min(1, f * 2.4)); I[i * 3 + 2] = Math.max(I[i * 3 + 2], 110 * Math.min(1, f * 2.4)); continue; }
          for (let j = 0; j < 3; j++) I[i * 3 + j] = Math.min(255, I[i * 3 + j] * (1 + .7 * f) + 8 * f); } }
    // rings on the water where someone touched it
    for (let n = M.rings.length - 1; n >= 0; n--) { const q = M.rings[n], a = t - q.t; if (a > 3 || a < 0) { M.rings.splice(n, 1); continue; } for (let w = 0; w < 2; w++) { const z = cols / 200, R = (a * 9 - w * 4) * z; if (R < 1) continue; const N = Math.round(R * 7 + 24); for (let g = 0; g < N; g++) { const an = g / N * 6.283, c = Math.round(q.c + Math.cos(an) * R * 1.6), r = Math.round(q.r + Math.sin(an) * R * .42); if (c < 0 || c >= cols || r < wl || r >= rows) continue; const i = r * cols + c; if (S.land[i]) continue; const k = Math.sqrt(1 - a / 3) * (w ? .6 : 1); S.code[i] = Math.abs(Math.sin(an)) > .7 ? 61 : 111; I[i * 3] = 190 * k; I[i * 3 + 1] = 220 * k; I[i * 3 + 2] = 255 * k; } } } };
  return Object.assign(M, { apply });
})();
