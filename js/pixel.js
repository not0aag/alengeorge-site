/* Pixel helpers shared by the scene and the sketches.
   Drawing happens on a small canvas; this snaps every pixel to a fixed
   palette with a 4x4 ordered dither, then CSS scales it up with
   image-rendering: pixelated. */
window.Pixel = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - .47);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  function palette(list) {
    const cols = list.map(hex);
    return { cols, lut: new Uint8Array(32768).fill(255) };
  }
  function nearest(p, r, g, b) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < p.cols.length; i++) {
      const c = p.cols[i], dr = r - c[0], dg = g - c[1], db = b - c[2];
      const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function quantize(ctx, w, h, p, strength = 22) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i += 4) {
        if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
        const o = BAYER[((y & 3) << 2) | (x & 3)] * strength;
        const r = Math.max(0, Math.min(255, d[i] + o)), g = Math.max(0, Math.min(255, d[i + 1] + o)), b = Math.max(0, Math.min(255, d[i + 2] + o));
        const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
        let k = p.lut[key];
        if (k === 255) k = p.lut[key] = nearest(p, (r >> 3) * 8 + 4, (g >> 3) * 8 + 4, (b >> 3) * 8 + 4);
        const c = p.cols[k];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  // never let a line get thinner than one art pixel, or it vanishes in the snap
  function minLine(ctx, min) {
    const proto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    const desc = proto && Object.getOwnPropertyDescriptor(proto, 'lineWidth');
    if (!desc || !desc.set) return;
    Object.defineProperty(ctx, 'lineWidth', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, Math.max(v, min)); } });
  }
  // size a canvas to its box at `px` screen pixels per art pixel; draw in CSS px
  function fit(cv, px) {
    const r = cv.getBoundingClientRect();
    const w = Math.max(1, Math.ceil(r.width / px)), h = Math.max(1, Math.ceil(r.height / px));
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.setTransform(1 / px, 0, 0, 1 / px, 0, 0);
    minLine(c, px * .95);
    return { c, w: r.width, h: r.height, aw: w, ah: h, px };
  }
  return { palette, quantize, fit, minLine };
})();
