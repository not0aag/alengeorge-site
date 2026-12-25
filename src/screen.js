/* Puts the letters on the screen with three plain canvas layers, so it moves the same everywhere:
   the colour of each cell, times the letter shapes, with the glow screened over the top. */
(function (R) {
  const SKY = R.SKY;
  SKY.screen = (cv, S) => {
    const { L } = S, { cols, rows, dw, dh } = L, n = cols * rows, W = cols * dw, H = rows * dh;
    cv.width = W; cv.height = H; if (cv.style) { cv.style.width = cols * L.cw + 'px'; cv.style.height = rows * L.ch + 'px'; }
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
    /* things that glide between the letters of the picture (S.glide, the boats): a sheet of w x h letters at pixel px, py, each row pushed aside by lean[y] pixels. Leaves in front (S.veil) cover them */
    const kit = new Map(), sheetOf = s => { let k = kit.get(s); if (k) return k; const pic = (w, h) => { const c = SKY.canvas(w, h); return { c, x: c.getContext('2d') }; }, i = pic(s.w, s.h), f = pic(s.w, s.h), W1 = s.w * dw, H1 = s.h * dh; k = { i, f, fd: s.fade && f.x.createImageData(s.w, s.h), d: i.x.createImageData(s.w, s.h), m: pic(W1, H1), o: pic(W1, H1), had: new Uint8Array(s.w * s.h).fill(32), cut: null, acc: new Float32Array((s.w + 8) * (s.h + 3) * 4) }; kit.set(s, k); return k; };
    // its light goes into the glow, shared out between the cells it stands on
    const shine = s => { const k = sheetOf(s), A = k.acc, aw = s.w + 8, ah = s.h + 3, C0 = Math.floor(s.px / dw) - 3, R0 = Math.floor(s.py / dh), v = s.py / dh - R0; A.fill(0); for (let y = 0, n = 0; y < s.h; y++) { const X = (s.px + s.lean[y]) / dw - C0, x0 = Math.floor(X), u = X - x0; for (let x = 0; x < s.w; x++, n++) { const c = s.code[n]; if (c === 32) continue; for (let j = 0; j < 4; j++) { const w = (j & 1 ? u : 1 - u) * (j >> 1 ? v : 1 - v), X1 = x0 + x + (j & 1); if (!w || X1 < 0 || X1 >= aw) continue; const o = ((y + (j >> 1)) * aw + X1) * 4, e = w * cover[c] * (s.fade ? s.fade[n * 4 + 3] / 255 : 1); A[o] += s.ink[n * 3] * e; A[o + 1] += s.ink[n * 3 + 1] * e; A[o + 2] += s.ink[n * 3 + 2] * e; A[o + 3] += w * (s.fade ? s.fade[n * 4 + 3] / 255 : 1); } } }
      for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) { const o = (y * aw + x) * 4, a = A[o + 3], c = C0 + x, r = R0 + y; if (!a || c < 0 || c >= cols || r < 0 || r >= rows) continue; const i = r * cols + c, z = s.alpha * (1 - (S.veil ? S.veil[i] : 0)); for (let j = 0; j < 3; j++) { const e = near[i * 3 + j] = near[i * 3 + j] * (1 - a * z) + A[o + j] * z; far[i * 3 + j] = e * e * .0017225; } } };
    const lay = s => { const k = sheetOf(s), a = k.d.data, W1 = s.w * dw, H1 = s.h * dh; for (let i = 0; i < k.had.length; i++) { const c = s.code[i]; if (c !== k.had[i]) { k.had[i] = c; const x = i % s.w * dw, y = (i / s.w | 0) * dh; k.m.x.clearRect(x, y, dw, dh); if (c !== 32) k.m.x.drawImage(sheet, (c & 15) * dw, (c >> 4) * dh, dw, dh, x, y, dw, dh); } a[i * 4] = s.ink[i * 3]; a[i * 4 + 1] = s.ink[i * 3 + 1]; a[i * 4 + 2] = s.ink[i * 3 + 2]; a[i * 4 + 3] = c === 32 ? 0 : 255; }
      k.i.x.putImageData(k.d, 0, 0); const o = k.o.x; o.globalCompositeOperation = 'copy'; o.imageSmoothingEnabled = false; o.drawImage(k.i.c, 0, 0, s.w, s.h, 0, 0, W1, H1); o.globalCompositeOperation = 'multiply'; o.drawImage(k.m.c, 0, 0); if (s.fade) { k.fd.data.set(s.fade); k.f.x.putImageData(k.fd, 0, 0); o.globalCompositeOperation = 'destination-in'; o.drawImage(k.f.c, 0, 0, s.w, s.h, 0, 0, W1, H1); }
      const cut = []; if (S.veil) for (let r = Math.max(0, Math.floor(s.py / dh)); r < Math.min(rows, (s.py + H1) / dh); r++) for (let c = Math.max(0, Math.floor(s.px / dw) - 3); c < Math.min(cols, (s.px + W1) / dw + 3); c++) if (S.veil[r * cols + c] > .02) cut.push(c, r, S.veil[r * cols + c]);
      g.globalAlpha = cut.length ? 1 : s.alpha; let to = g, dx = s.px, dy = s.py; if (cut.length) { if (!k.cut) { const c = SKY.canvas(W1 + 6 * dw, H1); k.cut = { c, x: c.getContext('2d') }; } to = k.cut.x; to.clearRect(0, 0, W1 + 6 * dw, H1); dx = 3 * dw; dy = 0; }
      for (let y = 0, y1; y < s.h; y = y1) { y1 = y + 1; while (y1 < s.h && s.lean[y1] === s.lean[y]) y1++; to.drawImage(k.o.c, 0, y * dh, W1, (y1 - y) * dh, dx + s.lean[y], dy + y * dh, W1, (y1 - y) * dh); }
      if (cut.length) { to.globalCompositeOperation = 'destination-out'; for (let i = 0; i < cut.length; i += 3) { to.fillStyle = `rgba(0,0,0,${cut[i + 2]})`; to.fillRect(cut[i] * dw - s.px + 3 * dw, cut[i + 1] * dh - s.py, dw, dh); } to.globalCompositeOperation = 'source-over'; g.globalAlpha = s.alpha; g.drawImage(k.cut.c, s.px - 3 * dw, s.py); } g.globalAlpha = 1; };
    return { draw(lift = 1) {
      const C = S.code, I = S.ink, a = ink.d.data, b = glow.d.data, air = S.air;
      for (let i = 0; i < n; i++) { const k = C[i], cv2 = cover[k], o = i * 4, p = i * 3; if (k !== had[i]) { had[i] = k; z.drawImage(sheet, (k & 15) * dw, (k >> 4) * dh, dw, dh, i % cols * dw, (i / cols | 0) * dh, dw, dh); }
        for (let c = 0; c < 3; c++) { const v = I[p + c], e = v * cv2; a[o + c] = v; near[p + c] = e; far[p + c] = e * e * .0017225; } }
      if (S.glide) for (const s of S.glide) shine(s);
      const bl = S.bloom == null ? 1 : S.bloom, ha = S.haloK; few(near, KN); for (const r of [3, 3, 3]) box(far, cols, rows, 3, cols * 3, r); for (const r of [2, 2, 1]) box(far, rows, cols, cols * 3, 3, r);
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) b[i * 4 + c] = (near[i * 3 + c] * .5 + far[i * 3 + c]) * bl + air[i * 3 + c] * (ha ? ha[i] : 1);
      const m = S.halo; if (m && m.k > .01) for (let j = 0; j < m.at.length; j++) for (let c = 0; c < 3; c++) b[m.at[j] * 4 + c] += m.v[j * 3 + c] * m.k; // the ring of haze round the moon
      ink.x.putImageData(ink.d, 0, 0); glow.x.putImageData(glow.d, 0, 0);
      g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = false; g.drawImage(ink.c, 0, 0, cols, rows, 0, 0, W, H);
      g.globalCompositeOperation = 'multiply'; g.drawImage(shape, 0, 0);
      if (S.glide && S.glide.length) { g.globalCompositeOperation = 'source-over'; for (const s of S.glide) lay(s); }
      g.globalCompositeOperation = 'screen'; g.imageSmoothingEnabled = true; g.drawImage(glow.c, 0, 0, cols, rows, 0, 0, W, H);
      if (lift < 1) { g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(0,0,0,${1 - lift})`; g.fillRect(0, 0, W, H); } } };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
