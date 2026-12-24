/* The name, as a neon sign in the empty sky beside the CN Tower. Its letters are made of its own letters. */
SKY.parts.sign = (() => {
  const { clamp, lerp, hash } = SKY, { mix } = SKY.tools, TEXT = ['ALEN', 'GEORGE'];
  const lay = C => { const { L, cols } = C, narrow = L.phone || L.vh > L.vw, x0 = Math.round(L.col(narrow ? 11 : 15)), x1 = Math.round(L.col(narrow ? Math.min(66, (cols * 6 - L.cx) / L.U - 3) : 171)), lines = narrow ? TEXT : [TEXT.join(' ')], W = x1 - x0, k = 8, A = 1.5, y1 = Math.round(L.row(narrow ? 57 : 64.5));
    const cv = SKY.canvas(W * k, Math.round(W * k)), g = cv.getContext('2d', { willReadFrequently: true }); let row = y1; const lit = new Uint8Array(cols * C.rows); C.S.sign = { x0, x1, y1, y0: y1, lit };
    for (let n = lines.length - 1; n >= 0; n--) { const s = lines[n], wide = narrow ? s.length / 6 : 1; g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = '600 100px "IBM Plex Mono"'; const m = g.measureText(s).width, size = 100 * W * wide * k / m, capH = size * .7, H = Math.min(Math.ceil(capH / k / A * (narrow ? 1 : 1)) , narrow ? 17 : 22), sy = H * k * A / capH;
      g.save(); g.scale(1, sy); g.font = `600 ${size}px "IBM Plex Mono"`; g.fillText(s, 0, capH + size * .01); g.restore(); const d = g.getImageData(0, 0, cv.width, Math.ceil(H * k * A) + 4).data, on = (c, r) => { if (c < 0 || r < 0 || c >= W || r >= H) return 0; let z = 0, q = 0; for (let y = 1; y < 12; y += 3) for (let x = 1; x < k; x += 2) { q++; if (d[((r * 12 + y) * cv.width + c * k + x) * 4 + 3] > 120) z++; } return z / q; };
      const top = row - H; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const v = on(c, r); if (v < .34) continue; lit[(top + r) * cols + x0 + c] = 1; const edge = !on(c - 1, r) || !on(c + 1, r) || !on(c, r - 1) || !on(c, r + 1) || on(c - 1, r) < .34 || on(c + 1, r) < .34 || on(c, r - 1) < .34 || on(c, r + 1) < .34, u = c / W, all = TEXT.join(''), ch = all[(c + r * 3) % all.length], hue = u < .5 ? mix([70, 128, 255], [186, 110, 255], u * 2) : mix([186, 110, 255], [255, 64, 84], u * 2 - 1);
          if (edge) C.put(x0 + c, top + r, ch, mix(hue, [255, 255, 255], .42).map(z => z * .72), 1.05); else C.put(x0 + c, top + r, ch, hue.map(z => z * .2), .06); }
      row = top - (narrow ? 3 : 0); C.S.sign.y0 = top; } };
  return { lay };
})();
