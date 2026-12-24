/* The shared hand: colours, light and facades that every part of the picture uses. */
(function (R) {
  const SKY = R.SKY, { hex, hash, rng, clamp, lerp, ramp } = SKY, PX = 6, PY = 9;
  const h = s => s.split(' ').map(x => hex('#' + x));
  const PAL = SKY.PAL = {
    night: h('03040b 070a1c 0b1233 101c52'),
    blue: h('050a24 0a1c5e 1238c4 1f6bff 5cb8ff e2f6ff'),       // electric blue, leads
    red: h('18040f 4d0a22 b30f30 ff2140 ff6e58 ffe2d2'),        // hot red, leads
    pink: h('1a0628 4b0f5e a81a9a ff3fae ff93cf ffe6f4'),       // only where blue and red light mix
    warm: h('1c0f14 5c2a1c b8602a ffb45a ffdc96 fff6dc'),       // a few office lamps, never more than one window in eight
    ice: h('0a1226 1c2f5c 4a78b8 a8d4ff d8efff ffffff'),        // cool white
    green: h('02120c 04402a 0a9a4c 1cff7a 8dffb8 e6fff0'),      // TD Terrace ONLY
  };
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const col = (c, a = 1) => typeof c === 'string' ? css(hex(c), a) : css(c, a);
  const K = SKY.K = { css, col };
  K.grad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => { const at = Array.isArray(s) && typeof s[0] === 'number' && s.length === 2 && typeof s[1] !== 'number'; q.addColorStop(at ? s[0] : i / (stops.length - 1), col(at ? s[1] : s)); }); return q; };
  K.rect = (g, x, y, w, h, c) => { g.fillStyle = typeof c === 'string' && c[0] !== '#' ? c : Array.isArray(c) || typeof c === 'string' ? col(c) : c; g.fillRect(x, y, w, h); };
  K.poly = (g, pts, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = Array.isArray(c) || typeof c === 'string' && c[0] === '#' ? col(c) : c; g.fill(); };
  K.line = (g, pts, c, w = 1, a = 1) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = Array.isArray(c) || c[0] === '#' ? col(c, a) : c; g.lineWidth = w; g.stroke(); };
  // a light that falls off fast with a long faint tail
  K.halo = (g, x, y, rx, ry, c, a = .5) => { if (SKY.cur && g === SKY.cur.g) g = SKY.cur.gh; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, d] of [[0, 1], [.18, .67], [.42, .31], [.7, .09], [1, 0]]) q.addColorStop(p, col(c, a * d)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  // a neon tube: dark seat, colour, pale heart, a little spill
  K.neon = (g, pts, hue, w = 2.4, spill = .35) => { K.line(g, pts, '#04050c', w * 2.4); g.save(); g.globalCompositeOperation = 'lighter'; K.line(g, pts, hue[2], w * 4, spill); K.line(g, pts, hue[3], w); K.line(g, pts, hue[4], w * .45); g.restore(); };
  // a beacon on a roof: x in painting pixels. Slow flash with a long rest.
  K.beacon = (S, x, y, o = {}) => { const c = Math.floor(x / PX), r = Math.floor(y / PY), hue = o.hue || PAL.red, period = o.period || 3 + 3 * hash(c, r, 5), ph = hash(c, r, 6); K.halo(S.g, x, y, o.size || 16, (o.size || 16) * 1.1, hue[3], .75); S.put(c, r, o.ch || '*', hue[4]); if (!o.steady) S.light(c, r, t => .35 + .95 * Math.pow(.5 + .5 * Math.cos((t / period + ph) * 6.2832), 4)); };

  /* A building front, laid on the letter grid so windows stay crisp.
     o: { x,y,w,h (painting pixels, snapped here), kind, hue (window colour ramp), wall (4 or 5 stops dark..hot..dark, left to right),
          lit 0..1, warm 0..1 share of warm windows, seed, side: 'l'|'r' lit edge colour ramp, dim 0..1 } */
  K.facade = (g, S, o) => {
    const x0 = Math.round(o.x / PX), x1 = Math.max(x0 + 2, Math.round((o.x + o.w) / PX)), y0 = Math.round(o.y / PY), y1 = Math.round((o.y + o.h) / PY), X = x0 * PX, Y = y0 * PY, W = (x1 - x0) * PX, H = (y1 - y0) * PY;
    const hue = o.hue || PAL.blue, seed = o.seed || 1, lit = o.lit == null ? .5 : o.lit, warm = o.warm == null ? .08 : o.warm, dim = o.dim == null ? 1 : o.dim, kind = o.kind || 'grid';
    g.fillStyle = K.grad(g, X, 0, X + W, 0, o.wall || [hue[0], hue[1], ramp(hue, .3), hue[1], hue[0]]); g.fillRect(X, Y, W, H);
    g.fillStyle = K.grad(g, 0, Y, 0, Y + H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']].map((s, i) => [s[0], i ? [3, 4, 12] : [3, 4, 12]])); g.globalAlpha = .0; g.fillRect(X, Y, W, H); g.globalAlpha = 1;
    const put = (c, r, ch, v, wm) => { const q = ramp(wm ? PAL.warm : hue, v); S.put(c, r, ch, [q[0] * dim, q[1] * dim, q[2] * dim]); g.fillStyle = col(q, .55 * dim); g.fillRect(c * PX + 1, r * PY + 2, PX - 1.5, PY - 3); };
    for (let r = y0 + 1; r < y1; r++) { const fl = hash(r >> (kind === 'scatter' ? 0 : 1), x0, seed), on = fl < lit;
      for (let c = x0; c < x1; c++) { const k = hash(c, r, seed), u = c - x0, last = c === x1 - 1, wm = hash(c >> 1, r, seed + 9) < warm;
        if (kind === 'bands') { if ((r - y0) % 2 === 0) { if (on && !last) k < .9 && put(c, r, k < .5 ? '=' : k < .7 ? '#' : '-', .55 + .4 * k, wm); } }
        else if (kind === 'strips') { if (u % 2 === 0 && !last) hash(c, r >> 1, seed) < lit && put(c, r, k < .6 ? '|' : k < .85 ? 'I' : ':', .5 + .45 * k, wm); }
        else if (kind === 'balcony') { if ((r - y0) % 2 === 0) { if (k < .82) put(c, r, k < .3 ? '~' : k < .6 ? '-' : '_', .38 + .3 * k, false); } else if (hash(c, r, seed + 2) < lit * .6) put(c, r, k < .5 ? '#' : 'n', .62 + .35 * k, wm); }
        else if (kind === 'grid') { if (u % 2 === (last ? 9 : 0) || W < 30) { if (k < lit) put(c, r, k < lit * .4 ? '#' : k < lit * .75 ? 'H' : ':', .55 + .42 * hash(c, r, seed + 3), wm); } }
        else if (kind === 'scatter') { if (k < lit * .5) put(c, r, hash(c, r, seed + 4) < .5 ? '"' : ':', .5 + .45 * hash(c, r, seed + 3), wm); }
      } }
    // the two edges and the roof: a dark line, then a thin bright one, so towers part from each other
    K.rect(g, X, Y, 1.5, H, '#03040b'); K.rect(g, X + W - 1.6, Y, 1.6, H, '#03040b'); K.rect(g, X, Y, W, 1.4, col(hue[3], .8 * dim));
    if (o.side) { const xx = o.side === 'l' ? X + 1 : X + W - 2.6; K.rect(g, xx, Y, 1.7, H, col((o.edge || hue)[3], .9)); }
    return { x0, x1, y0, y1, X, Y, W, H };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
