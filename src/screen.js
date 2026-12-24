/* Puts the letters on the screen with three plain canvas layers, so it moves the same everywhere:
   the colour of each cell, times the letter shapes, with the glow screened over the top.
   Give it a window { c0, r0, cols, rows, dw, dh, w, h } to draw only that part, with larger letters. */
(function (R) {
  const SKY = R.SKY;
  SKY.screen = (cv, S, win) => {
    const { L } = S, { cols, rows, dw, dh } = win || L, c0 = win ? win.c0 : 0, r0 = win ? win.r0 : 0, all = L.cols, n = cols * rows, W = cols * dw, H = rows * dh;
    cv.width = W; cv.height = H; if (cv.style) { cv.style.width = (win ? win.w : cols * L.cw) + 'px'; cv.style.height = (win ? win.h : rows * L.ch) + 'px'; }
    const g = cv.getContext('2d', { alpha: false }), small = () => { const c = SKY.canvas(cols, rows), x = c.getContext('2d'), d = x.createImageData(cols, rows); for (let i = 3; i < n * 4; i += 4) d.data[i] = 255; return { c, x, d }; };
    const ink = small(), glow = small(), M9 = SKY.masks(6, 9), cover = new Float32Array(128); for (let k = 0; k < 128; k++) { let s = 0; for (let i = 0; i < 54; i++) s += M9[k * 54 + i]; cover[k] = s / 54 / 255; }
    // white letters on black: one sheet with the alphabet, one with the whole picture; only letters that change are redrawn
    const M = SKY.masks(dw, dh), sheet = SKY.canvas(16 * dw, 8 * dh), q = sheet.getContext('2d'), sd = q.createImageData(16 * dw, 8 * dh);
    for (let k = 0; k < 128; k++) for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) { const o = (((k >> 4) * dh + y) * 16 * dw + (k & 15) * dw + x) * 4, v = M[(k * dh + y) * dw + x]; sd.data[o] = sd.data[o + 1] = sd.data[o + 2] = v; sd.data[o + 3] = 255; } q.putImageData(sd, 0, 0);
    const shape = SKY.canvas(W, H), z = shape.getContext('2d', { alpha: false }), had = new Uint8Array(n).fill(255);
    const near = new Float32Array(n * 3), far = new Float32Array(n * 3), tmp = new Float32Array(n * 3);
    const few = (a, k) => { // short gaussian, k = [middle, next, ...]
      const pass = (src, out, len, lines, st, ln) => { for (let l = 0; l < lines; l++) { const b = l * ln; for (let i = 0; i < len; i++) { const o = b + i * st; for (let c = 0; c < 3; c++) { let v = src[o + c] * k[st === 3 ? 0 : 1][0]; const w = k[st === 3 ? 0 : 1]; for (let j = 1; j < w.length; j++) v += w[j] * (src[b + Math.max(0, i - j) * st + c] + src[b + Math.min(len - 1, i + j) * st + c]); out[o + c] = v; } } } };
      pass(a, tmp, cols, rows, 3, cols * 3); pass(tmp, a, rows, cols, cols * 3, 3); };
    const line = new Float32Array(Math.max(cols, rows) + 64);
    const box = (a, len, lines, st, ln, r) => { const w = 1 / (2 * r + 1); for (let l = 0; l < lines; l++) for (let c = 0; c < 3; c++) { const b = l * ln + c, e = b + (len - 1) * st; for (let i = 0; i < len; i++) line[i + r + 1] = a[b + i * st]; for (let i = 0; i <= r; i++) { line[i] = a[b]; line[len + r + 1 + i] = a[e]; } let s = 0; for (let i = 0; i <= 2 * r; i++) s += line[i]; for (let i = 0; i < len; i++) { s += line[i + 2 * r + 1] - line[i]; a[b + i * st] = s * w; } } };
    const gauss = s => { const k = [], m = Math.ceil(s * 3); let t = 0; for (let i = 0; i <= m; i++) { k.push(Math.exp(-i * i / 2 / s / s)); t += i ? 2 * k[i] : k[i]; } return k.map(v => v / t); }, KN = [gauss(.87), gauss(.61)];
    return { draw(lift = 1) {
      const C = S.code, I = S.ink, a = ink.d.data, b = glow.d.data, air = S.air;
      for (let i = 0; i < n; i++) { const j = win ? ((i / cols | 0) + r0) * all + i % cols + c0 : i, k = C[j], cv2 = cover[k], o = i * 4, p = i * 3, J = j * 3; if (k !== had[i]) { had[i] = k; z.drawImage(sheet, (k & 15) * dw, (k >> 4) * dh, dw, dh, i % cols * dw, (i / cols | 0) * dh, dw, dh); }
        for (let c = 0; c < 3; c++) { const v = I[J + c], e = v * cv2; a[o + c] = v; near[p + c] = e; far[p + c] = e * e * .0017225; } }
      few(near, KN); for (const r of [3, 3, 3]) box(far, cols, rows, 3, cols * 3, r); for (const r of [2, 2, 1]) box(far, rows, cols, cols * 3, 3, r);
      for (let i = 0; i < n; i++) { const J = (win ? ((i / cols | 0) + r0) * all + i % cols + c0 : i) * 3; for (let c = 0; c < 3; c++) b[i * 4 + c] = near[i * 3 + c] * .5 + far[i * 3 + c] + air[J + c]; }
      ink.x.putImageData(ink.d, 0, 0); glow.x.putImageData(glow.d, 0, 0);
      g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = false; g.drawImage(ink.c, 0, 0, cols, rows, 0, 0, W, H);
      g.globalCompositeOperation = 'multiply'; g.drawImage(shape, 0, 0);
      g.globalCompositeOperation = 'screen'; g.imageSmoothingEnabled = true; g.drawImage(glow.c, 0, 0, cols, rows, 0, 0, W, H);
      if (lift < 1) { g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(0,0,0,${1 - lift})`; g.fillRect(0, 0, W, H); } } };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
