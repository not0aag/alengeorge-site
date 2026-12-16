/* Pixel-art sprites and hand-lettered headings.
   The sprites inside the rooms use a simple flat style: bold shapes, a few colours each,
   one light and one shade step, a one-pixel ink outline (see flat() at the end of this part).
   The beach props and the globe, book and chart are painted the way the beach is: canvas shapes and gradients
   at the sprite's own tiny size, snapped to one shared warm palette with a
   light ordered dither, then finished by hand. The light is the low sun at
   the upper left: edges facing it catch a warm rim, edges facing away sink a
   step down their own colour ramp toward plum (selective outlines, never a
   uniform black line). Everything is built once, on first use, and cached.
   Headings are lettered with a handwriting font at a tiny size and snapped
   the same way, so the writing is pixel art too. */
window.Sprites = (() => {
  const TAU = Math.PI * 2;
  /* ---------- one palette, as ramps from shadow to light ---------- */
  const RAMPS = [
    ['#3e2c30', '#6d5a54', '#8a7068', '#c9b7a6', '#e9e1d4', '#fff4e6'],                                                                           // warm greys, paper
    ['#1e0e14', '#2a1838', '#3a2147', '#4b2a52', '#6e3554', '#8c4060', '#b85a66', '#d96a5e', '#e98a6a', '#f2b06b', '#ffcf8a', '#ffe9b0', '#fff4e6'], // plum to peach: the sunset
    ['#3a1c1f', '#8a2a22', '#c44a3a', '#f0561c', '#ff8a2a', '#ffab3f', '#ffd36b', '#ffe9b0'],                                                   // fire
    ['#2b1514', '#4a241d', '#6a3328', '#8a4a2e', '#b8693a', '#d9a066', '#ffcf8a'],                                                                // wood and sand
    ['#1c1736', '#26285e', '#2f3f86', '#4a68b0', '#7d9ed1', '#b8d6ee', '#eaf4f4'],                                                                // cobalt and sky
    ['#173a44', '#1f5a62', '#2f8a84', '#5fb8a0', '#a8e0c4', '#eaf4f4'],                                                                           // teal and glass
    ['#1f2e26', '#2a4a30', '#3f6e34', '#6a9a3a', '#a8c44e', '#ffe9b0'],                                                                           // leaf
    ['#4b2a52', '#7e3a5c', '#c4566a', '#f58bbd', '#ffd6ea', '#fff4e6'],                                                                           // pink
    ['#1e0e14', '#2e2a40', '#4a4a66', '#7a7a96', '#b4b0c8', '#e9e1d4'],                                                                           // steel
    ['#2b1514', '#4a2e1a', '#7a5224', '#b88a34', '#e8c060', '#ffe9b0']                                                                            // brass
  ];
  const COLS = [...new Set(RAMPS.flat())];
  const PAL = Pixel.palette(COLS);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const KEY = (r, g, b) => (r << 16) | (g << 8) | b;
  const IDX = new Map(PAL.cols.map((c, i) => [KEY(c[0], c[1], c[2]), i]));
  const DK = COLS.map((_, i) => i), LT = COLS.map((_, i) => i), seen = new Set();
  for (const r of RAMPS) r.forEach((h, j) => {
    const i = COLS.indexOf(h);
    if (seen.has(i)) return; seen.add(i);
    DK[i] = COLS.indexOf(r[Math.max(0, j - 1)]); LT[i] = COLS.indexOf(r[Math.min(r.length - 1, j + 1)]);
  });
  const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* ---------- drawing helpers, all in art pixels ---------- */
  const T = (c) => { const used = new Set(), U = (v) => (typeof v === 'string' && v[0] === '#' && used.add(v), v); return {
    c, used,
    r(x, y, w, h, f) { c.fillStyle = U(f); c.fillRect(x, y, w, h); },
    o(x, y, r, f) { c.fillStyle = U(f); c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); c.fill(); },
    e(x, y, rx, ry, a, f) { c.fillStyle = U(f); c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, TAU); c.fill(); },
    p(pts, f) { c.fillStyle = U(f); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); },
    l(pts, s, w, cap = 'round') { c.strokeStyle = U(s); c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); },
    q(pts, s, w) { // a smooth stroke through points
      c.strokeStyle = U(s); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      const z = pts[pts.length - 1]; c.lineTo(z[0], z[1]); c.stroke();
    },
    arc(x, y, r, a0, a1, s, w) { c.strokeStyle = U(s); c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); },
    rr(x, y, w, h, r, f) { c.fillStyle = U(f); c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); },
    clip(path, draw) { c.save(); c.beginPath(); path(); c.clip(); draw(); c.restore(); },
    at(x, y, a, s, draw) { c.save(); c.translate(x, y); c.rotate(a); if (s) c.scale(s, s); draw(); c.restore(); },
    lg(x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stp(g, stops); return g; },
    rg(x0, y0, r0, x1, y1, r1, stops) { const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); stp(g, stops); return g; },
    // a ball lit from the upper left
    ball(x, y, r, cols) { this.o(x, y, r, this.rg(x - r * .4, y - r * .45, r * .05, x, y, r * 1.02, cols)); },
    heart(x, y, s, f) { this.o(x - s * .5, y, s * .56, f); this.o(x + s * .5, y, s * .56, f); this.p([[x - s * 1.04, y + s * .2], [x + s * 1.04, y + s * .2], [x, y + s * 1.28]], f); },
    // single pixels, for the hand finishing after the snap
    px(x, y, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, 1, 1); },
    pxs(list, col) { c.fillStyle = col; for (let i = 0; i < list.length; i += 2) c.fillRect(list[i], list[i + 1], 1, 1); },
    // rows of characters, each mapped to a colour ('.' or ' ' leaves the pixel)
    map(x, y, rows, key) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = key[row[i]]; if (k) { c.fillStyle = U(k); c.fillRect(x + i, y + j, 1, 1); } } }); },
    // erase pixels
    cut(x, y, w = 1, h = 1) { c.clearRect(x, y, w, h); },
    // a straight one-pixel line, pixel by pixel (for after the snap)
    seg(x0, y0, x1, y1, col) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy; c.fillStyle = col;
      for (;;) { c.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    },
    // a solid one-pixel ring of radius r around (x, y), only on empty pixels
    ring(x, y, r, col, where) {
      const W = c.canvas.width, H = c.canvas.height, img = c.getImageData(0, 0, W, H), d = img.data, q = hex(col);
      for (let j = Math.max(0, Math.floor(y - r - 1)); j <= Math.min(H - 1, y + r + 1); j++) for (let i = Math.max(0, Math.floor(x - r - 1)); i <= Math.min(W - 1, x + r + 1); i++) {
        const k = (j * W + i) * 4, dd = Math.hypot(i + .5 - x, j + .5 - y);
        if (!d[k + 3] && dd >= r - .5 && dd < r + .5 && (!where || where(i, j))) { d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; d[k + 3] = 255; }
      }
      c.putImageData(img, 0, 0);
    },
    // backlit by the low sun behind: a warm rim along every top edge, a dark edge along every bottom one
    backlight(rim, base) {
      const W = c.canvas.width, H = c.canvas.height, img = c.getImageData(0, 0, W, H), d = img.data, src = new Uint8ClampedArray(d), r = hex(rim), b = hex(base);
      const E = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !src[(y * W + x) * 4 + 3];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4;
        if (E(x, y)) continue;
        const q = E(x, y - 1) ? r : E(x, y + 1) ? b : null;
        if (q) { d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; }
      }
      c.putImageData(img, 0, 0);
    },
    // a hard-edged shadow ellipse slipped in behind what is already drawn
    under(x, y, rx, ry, col) {
      c.fillStyle = col;
      for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) {
        const u = (i + .5 - x) / rx, v = (j + .5 - y) / ry;
        if (u * u + v * v <= 1 && !c.getImageData(i, j, 1, 1).data[3]) c.fillRect(i, j, 1, 1);
      }
    },
    // recolour every pixel of one exact colour (alpha 0 for `to` erases)
    swap(from, to) {
      const W = c.canvas.width, H = c.canvas.height, img = c.getImageData(0, 0, W, H), d = img.data, a = hex(from), q = to ? hex(to) : null;
      for (let k = 0; k < d.length; k += 4) if (d[k + 3] && d[k] === a[0] && d[k + 1] === a[1] && d[k + 2] === a[2]) { if (q) { d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; } else d[k + 3] = 0; }
      c.putImageData(img, 0, 0);
    },
    // a one-pixel outline on all eight sides of everything drawn so far
    // (n4: only the four straight sides, which hugs a round shape as a clean ring; where(x, y): limit it)
    outline(col, n4, where) {
      const W = c.canvas.width, H = c.canvas.height, img = c.getImageData(0, 0, W, H), d = img.data, q = hex(col), m = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] > 0 ? 1 : 0;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        if (m[j * W + i] || (where && !where(i, j))) continue;
        let hit = 0;
        for (let v = -1; v <= 1 && !hit; v++) for (let u = -1; u <= 1; u++) { if (n4 && u && v) continue; const a = i + u, b = j + v; if (a >= 0 && b >= 0 && a < W && b < H && m[b * W + a]) { hit = 1; break; } }
        if (hit) { const k = (j * W + i) * 4; d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; d[k + 3] = 255; }
      }
      c.putImageData(img, 0, 0);
    },
    // an ordered-dither stipple of one colour, fading from r0 (solid) to r1 (none)
    halo(x, y, r0, r1, col, sy = 1) {
      c.fillStyle = col;
      for (let j = Math.floor(y - r1 * sy); j <= y + r1 * sy; j++) for (let i = Math.floor(x - r1); i <= x + r1; i++) {
        const d = Math.hypot(i + .5 - x, (j + .5 - y) / sy), a = 1 - (d - r0) / (r1 - r0);
        if (d < r1 && a * 16 > BAYER[((j & 3) << 2) | (i & 3)] + .5) c.fillRect(i, j, 1, 1);
      }
    }
  }; };
  function stp(g, stops) {
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(stops.length > 1 ? i / (stops.length - 1) : 0, s)));
  }

  /* ---------- finishing: snap to the palette, then light and shadow on the edges ----------
     o.d   dither strength (default 6: barely any; gradients get a light stipple)
     o.dk  darken edges that face away from the sun one step (default on)
     o.lt  lighten edges that face the sun one step (default on)
     o.out a broken outline outside the shadow side, two steps down the touching colour */
  function finish(c, w, h, o, used) {
    if (o.flat) return flat(c, w, h, o, used);
    Pixel.quantize(c, w, h, PAL, o.d === undefined ? 6 : o.d);
    if (o.edge === false) return;
    const img = c.getImageData(0, 0, w, h), d = img.data, src = new Uint8ClampedArray(d);
    const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]);
    const K = (j) => IDX.get(KEY(src[j], src[j + 1], src[j + 2]));
    const set = (i, k) => { const q = PAL.cols[k]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!src[i + 3]) {
        if (o.out && (A(x - 1, y) || A(x, y - 1))) {
          const k = K(A(x - 1, y) ? i - 4 : i - w * 4);
          if (k !== undefined) set(i, DK[DK[k]]);
        }
        continue;
      }
      const k = K(i);
      if (k === undefined) continue;
      const away = !A(x + 1, y) || !A(x, y + 1), toward = !A(x - 1, y) || !A(x, y - 1);
      if (away && o.dk !== 0) set(i, DK[k]);
      else if (toward && !away && o.lt !== 0) set(i, LT[k]);
    }
    c.putImageData(img, 0, 0);
  }

  /* ---------- the simple style for the rooms ----------
     Flat shapes in a few colours: every pixel snaps to the nearest colour the sprite itself used
     (so no blends or dither creep in), then a one-pixel outline goes round the silhouette:
     ink on the shadow side, a deep shade of the touching colour on the side facing the sun. */
  const INK = '#3a1c1f';
  function flat(c, w, h, o, used) {
    const P = [...used].map(hex), memo = new Map(), img = c.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < (o.cut || 128)) { d[i + 3] = 0; continue; }
      const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      let k = memo.get(key);
      if (k === undefined) {
        let bd = Infinity;
        for (let j = 0; j < P.length; j++) { const q = P[j], a = d[i] - q[0], b = d[i + 1] - q[1], e = d[i + 2] - q[2], dd = 2 * a * a + 4 * b * b + 3 * e * e; if (dd < bd) { bd = dd; k = j; } }
        memo.set(key, k);
      }
      const q = P[k]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    if (o.ol !== 0) {
      const ink = hex(o.ink || INK), m = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] ? 1 : 0;
      const F = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (m[y * w + x]) continue;
        const L = F(x - 1, y), R = F(x + 1, y), U = F(x, y - 1), B = F(x, y + 1);
        if (!(L || R || U || B)) continue;
        let q = ink;
        if (o.sel !== 0 && !L && !U) { // the side facing the sun: a deep shade of what it touches
          const j = (R ? y * w + x + 1 : (y + 1) * w + x) * 4, k = IDX.get(KEY(d[j], d[j + 1], d[j + 2]));
          if (k !== undefined) q = PAL.cols[DK[DK[DK[k]]]];
        }
        const i = (y * w + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }
  /* ---------- the set ---------- */
  const D = {};

  /* a plain warm card for the project icons: cream face, one step of shade along the far sides,
     an ink edge with clipped corners and a hard 2-px shadow underneath. Four frames for the API;
     only one stitch of shade in a corner moves. */
  D.tile = {
    s: [64, 64], n: 4, o: { edge: false },
    draw() {},
    post(c, t, f) {
      t.r(1, 61, 62, 3, '#c9b7a6');                           // the shadow it casts
      t.r(0, 0, 64, 62, INK);                                 // the ink edge
      t.r(1, 1, 62, 60, '#e9e1d4');                           // the shade on the far sides
      t.r(1, 1, 61, 58, '#fff4e6');                           // the face
      for (const [x, y] of [[0, 0], [63, 0], [0, 61], [63, 61]]) t.cut(x, y);
      t.cut(1, 63); t.cut(62, 63);
      if (f) t.px([0, 4, 59, 4][f], [0, 58, 58, 4][f] - (f === 3 ? 0 : 0), '#e9e1d4');
    }
  };
  /* ---------- small shared pieces, in the simple flat style ---------- */
  const FLAT = { flat: 1 };
  // a four-pointed twinkle drawn pixel by pixel
  const twinkle = (t, x, y, big, col = '#fff4e6', mid = '#ffe9b0') => {
    t.px(x, y, col);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { t.px(x + dx, y + dy, mid); if (big) t.px(x + dx * 2, y + dy * 2, mid); }
  };
  // a flat block: its colour, a light top edge, a darker band down the far side
  function blk(t, x, y, w, h, base, hi, sh, sw = 2) {
    t.r(x, y, w, h, base);
    if (sh) t.r(x + w - sw, y, sw, h, sh);
    if (hi) t.r(x, y, w - (sh ? sw : 0), 1, hi);
  }
  // a flat ball: shade, colour shifted toward the sun, one highlight
  function dot(t, x, y, r, base, sh, hi) {
    t.o(x, y, r, sh); t.o(x - r * .2, y - r * .2, r * .8, base);
    if (hi) t.o(x - r * .42, y - r * .42, Math.max(.9, r * .24), hi);
  }
  // a map pin
  function pin(t, x, y, r) {
    t.p([[x - r * .8, y - r * 1.2], [x + r * .8, y - r * 1.2], [x, y]], '#c44a3a');
    dot(t, x, y - r * 1.6, r, '#f0561c', '#c44a3a');
    t.o(x, y - r * 1.6, r * .42, '#fff4e6');
  }
  // a little ladybird seen from above (legs go on afterwards with bugLegs)
  function bug(t, x, y, r) {
    t.e(x, y - r * .9, r * .5, r * .42, 0, '#4a4a66');
    t.e(x, y + r * .15, r * .9, r, 0, '#c44a3a'); t.e(x - r * .15, y, r * .72, r * .84, 0, '#f0561c');
    t.r(x - .5, y - r * .55, 1, r * 1.6, '#8a2a22');
    t.o(x - r * .45, y - r * .05, r * .2 + .3, '#3a1c1f'); t.o(x + r * .42, y + r * .5, r * .2 + .3, '#3a1c1f');
  }
  const bugLegs = (t, x, y, r, s = 0) => {
    for (let i = -1; i <= 1; i++) { const w = (i + s) & 1, yy = Math.round(y + i * r * .6 + .3); t.px(Math.round(x - r - 1), yy + w, '#8a7068'); t.px(Math.round(x + r), yy + 1 - w, '#8a7068'); }
  };
  // a server tower: steel front, light top, dark side, a few bays with a light each
  function server(t, x, y, w, h, leds) {
    blk(t, x, y, w, h, '#7a7a96', '#b4b0c8', '#4a4a66', 3);
    t.r(x, y, w - 3, 2, '#b4b0c8');
    for (let i = 0, n = leds.length; i < n; i++) { const yy = y + 5 + i * 6; t.r(x + 2, yy, w - 7, 2, '#2e2a40'); t.r(x + w - 6, yy, 1, 2, leds[i]); }
  }
  // a magnifying glass
  function lens(t, x, y, r, hx, hy) {
    t.l([[x, y], [hx, hy]], '#6a3328', 4); t.l([[x, y], [hx - .6, hy - .6]], '#b8693a', 2);
    t.o(x, y, r + 1.6, '#4a4a66'); t.o(x - .4, y - .4, r + .9, '#b4b0c8');
    t.o(x, y, r, '#b8d6ee'); t.e(x + r * .25, y + r * .3, r * .7, r * .6, 0, '#7d9ed1'); t.o(x - r * .1, y - r * .1, r * .75, '#b8d6ee');
  }
  // a photo in a white frame with a little sunset in it (mirror: -1 flips the picture)
  function photo(t, x, y, w, h, m = 1) {
    t.r(x, y, w, h, '#e9e1d4'); t.r(x, y, w - 1, h - 1, '#fff4e6');
    const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 10;
    t.r(ix, iy, iw, ih, '#f2b06b');
    t.clip(() => c0(t).rect(ix, iy, iw, ih), () => {
      const cx = m > 0 ? ix + iw * .7 : ix + iw * .3;
      t.o(cx, iy + ih * .35, ih * .2, '#ffe9b0');
      t.p([[ix - 1, iy + ih], [ix + iw * (m > 0 ? .32 : .68), iy + ih * .38], [ix + iw * (m > 0 ? .62 : .38), iy + ih * .7], [ix + iw * (m > 0 ? .8 : .2), iy + ih * .52], [ix + iw + 1, iy + ih]], '#8c4060');
    });
  }
  const c0 = (t) => { t.c.beginPath(); return t.c; };

  /* everything-is-fine: three servers, the leader wears a crown, one is sparking */
  D.raft = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      server(t, 4, 24, 13, 25, ['#a8c44e', '#a8c44e', '#a8c44e']);
      server(t, 39, 26, 13, 23, ['#f0561c', '#2e2a40', '#f0561c']);
      server(t, 19, 17, 18, 32, ['#a8c44e', '#a8c44e', '#ffd36b', '#a8c44e']);
      t.p([[20, 14], [20, 5], [24.5, 9.5], [28, 3], [31.5, 9.5], [36, 5], [36, 14]], '#ffd36b');
      t.r(20, 11, 16, 3, '#ffab3f'); t.r(27, 11, 2, 2, '#c44a3a');
      t.p([[46, 6], [51, 6], [48, 12], [52, 12], [44, 22], [46, 15], [43, 15]], '#ffd36b');
    },
    post(c, t) { t.pxs([21, 6, 28, 4, 47, 7], '#fff4e6'); twinkle(t, 41, 9, 0, '#fff4e6', '#ffd36b'); }
  };

  /* umbra: the Moon over the Sun, the corona flaring round it, on a patch of night */
  D.eclipse = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      const X = 28, Y = 28;
      t.o(X, Y, 24, '#26285e'); t.o(X - 2, Y - 2, 21, '#2f3f86');
      for (let k = 0; k < 12; k++) {
        const a = k * TAU / 12 + .13, L = k % 2 ? 16 : 20, w = .17;
        t.p([[X + Math.cos(a - w) * 10, Y + Math.sin(a - w) * 10], [X + Math.cos(a) * L, Y + Math.sin(a) * L], [X + Math.cos(a + w) * 10, Y + Math.sin(a + w) * 10]], k % 2 ? '#ff8a2a' : '#ffab3f');
      }
      t.o(X, Y, 14, '#ffd36b'); t.o(X + 1, Y + 1, 13, '#ffab3f'); t.o(X, Y, 12, '#ffe9b0');
      t.o(X + 1.5, Y - .5, 11, '#1c1736');
    },
    post(c, t) { t.pxs([13, 16, 43, 13, 42, 42, 14, 40], '#eaf4f4'); twinkle(t, 44, 22, 0, '#fff4e6', '#b8d6ee'); t.px(19, 21, '#ffe9b0'); }
  };

  /* caustics: sunlight through a clear block, gathered into a little picture on the floor */
  D.light = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      dot(t, 11, 10, 7, '#ffd36b', '#ffab3f', '#ffe9b0');
      t.r(6, 46, 44, 6, '#4b2a52'); t.r(6, 46, 44, 1, '#6e3554');
      t.p([[16, 24], [44, 24], [48, 28], [20, 28]], '#eaf4f4');
      blk(t, 16, 28, 32, 7, '#a8e0c4', null, '#5fb8a0', 3);
      t.r(16, 34, 29, 1, '#5fb8a0');
    },
    post(c, t) {
      for (const [x0, x1, col] of [[18, 26, '#ffd36b'], [24, 30, '#ffe9b0'], [30, 34, '#ffd36b']]) t.seg(x0, 18, x1, 23, col);
      t.seg(20, 36, 27, 44, '#ffd36b'); t.seg(28, 36, 28, 44, '#ffe9b0'); t.seg(36, 36, 29, 44, '#ffd36b');
      t.map(24, 46, ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], { '#': '#ffd36b' });
      t.pxs([25, 47, 26, 47, 25, 48], '#fff4e6');
    }
  };

  /* missed-it: the bus, and the clock it is racing */
  D.bus = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      t.rr(3, 20, 46, 24, 3, '#c44a3a'); t.rr(3, 19, 44, 23, 3, '#f0561c');
      t.r(5, 19, 40, 2, '#ff8a2a');
      for (let i = 0; i < 4; i++) t.r(6 + i * 9, 24, 7, 7, '#b8d6ee');
      t.r(42, 24, 5, 12, '#b8d6ee');
      t.r(3, 34, 38, 3, '#fff4e6');
      for (const x of [13, 37]) { t.o(x, 44, 5, '#2e2a40'); t.o(x, 44, 2, '#b4b0c8'); }
      dot(t, 43, 11, 8, '#fff4e6', '#c9b7a6');
      t.r(42.5, 6, 1.4, 5.5, '#3a1c1f'); t.r(42.5, 10.2, 4.5, 1.4, '#3a1c1f');
    },
    post(c, t) { t.pxs([7, 25, 16, 25, 25, 25, 34, 25, 43, 25], '#eaf4f4'); t.px(38, 6, '#fff4e6'); }
  };

  /* where-did-my-disk-go: a folder of files, looked into */
  D.disk = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      t.rr(4, 10, 16, 8, 2, '#b88a34');
      t.r(4, 14, 40, 30, '#b88a34');
      t.r(9, 9, 28, 20, '#fff4e6'); t.r(12, 13, 18, 1.4, '#c9b7a6'); t.r(12, 17, 14, 1.4, '#c9b7a6');
      t.p([[2, 21], [46, 21], [44, 46], [4, 46]], '#e8c060'); t.r(4, 21, 41, 2, '#ffe9b0'); t.p([[38, 21], [46, 21], [44, 46], [36, 46]], '#b88a34');
      lens(t, 37, 34, 9, 51, 50);
    },
    post(c, t) { t.pxs([32, 29, 33, 28, 31, 30], '#fff4e6'); }
  };

  /* deja-view: the same photo twice, once flipped, found and ticked */
  D.photos = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      t.at(17, 26, -.16, 0, () => { c.translate(-17, -26); photo(t, 4, 12, 24, 28, 1); });
      t.at(36, 32, .1, 0, () => { c.translate(-36, -32); photo(t, 24, 18, 24, 28, -1); });
      dot(t, 46, 12, 7, '#5fb8a0', '#2f8a84');
      t.l([[42.5, 12], [45, 15], [49.5, 9.5]], '#fff4e6', 2.2);
    },
    post(c, t) {}
  };

  /* VisualTaste: a feed of pictures, and the one you liked */
  D.taste = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      t.at(28, 28, -.14, 0, () => { t.rr(-20, -22, 32, 40, 2, '#8c4060'); t.rr(-20, -22, 31, 39, 2, '#b85a66'); });
      photo(t, 14, 8, 30, 38, 1);
      t.heart(42, 41, 6.2, '#c4566a'); t.heart(41, 40, 5.4, '#f58bbd');
    },
    post(c, t) { t.pxs([37, 37, 38, 36, 37, 38], '#ffd6ea'); twinkle(t, 50, 30, 0, '#fff4e6', '#ffd6ea'); }
  };

  /* echo-lab: a street of two buildings and a sound bouncing between them */
  D.echo = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      blk(t, 4, 8, 14, 42, '#b85a66', '#d96a5e', '#8c4060', 3);
      blk(t, 38, 18, 14, 32, '#b85a66', '#d96a5e', '#8c4060', 3);
      for (let y = 13; y < 46; y += 7) { t.r(7, y, 3, 3, '#ffcf8a'); t.r(12, y, 3, 3, y % 2 ? '#ffcf8a' : '#6e3554'); }
      for (let y = 23; y < 46; y += 7) { t.r(41, y, 3, 3, y % 3 ? '#6e3554' : '#ffcf8a'); t.r(46, y, 3, 3, '#ffcf8a'); }
      for (const r of [6, 11, 16]) t.arc(28, 46, r, Math.PI * 1.12, Math.PI * 1.88, r === 6 ? '#a8e0c4' : '#5fb8a0', 2.2);
      t.o(28, 46, 3, '#2f8a84'); t.r(19, 48, 18, 2, '#4b2a52');
    },
    post(c, t) {}
  };

  /* GOSpot: the parking sign and the train it is for */
  D.parking = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      t.r(12, 18, 3, 14, '#7a7a96');
      t.rr(4, 3, 19, 18, 2, '#2f3f86'); t.rr(4, 3, 18, 17, 2, '#4a68b0');
      t.map(9, 6, ['######.', '#######', '##...##', '##...##', '#######', '######.', '##.....', '##.....', '##.....', '##.....'], { '#': '#fff4e6' });
      // the train
      t.p([[3, 31], [44, 31], [52, 38], [53, 46], [3, 46]], '#e9e1d4'); t.p([[3, 30], [43, 30], [51, 37], [51, 44], [3, 44]], '#fff4e6');
      t.r(3, 38, 49, 4, '#6a9a3a'); t.r(3, 41, 50, 2, '#3f6e34');
      for (let i = 0; i < 4; i++) t.r(6 + i * 9, 33, 6, 3, '#2f3f86');
      t.p([[42, 33], [45, 33], [49, 37], [42, 37]], '#2f3f86');
      t.r(1, 49, 54, 2, '#6d5a54');
      for (const x of [10, 20, 34, 44]) t.o(x, 47, 2.4, '#2e2a40');
    },
    post(c, t) { t.pxs([7, 33, 16, 33, 25, 33, 34, 33], '#7d9ed1'); }
  };

  /* BenchFinder: a bench on a patch of grass, and the pin that found it */
  D.bench = {
    s: [56, 56], n: 1, o: FLAT,
    draw(c, t) {
      t.e(28, 47, 25, 6, 0, '#3f6e34'); t.e(27, 46, 24, 5, 0, '#6a9a3a');
      for (const x of [11, 42]) { t.r(x, 30, 3, 15, '#4a241d'); }
      t.r(7, 27, 42, 4, '#b8693a'); t.r(7, 27, 42, 1, '#d9a066'); t.r(7, 30, 42, 1, '#8a4a2e');
      t.r(7, 36, 42, 4, '#b8693a'); t.r(7, 36, 42, 1, '#d9a066'); t.r(7, 39, 42, 1, '#8a4a2e');
      pin(t, 28, 22, 6);
    },
    post(c, t) { t.px(26, 11, '#fff4e6'); t.pxs([6, 47, 49, 46, 15, 50], '#a8c44e'); }
  };
  /* ---------- the steps of a fix ---------- */
  // a thick curved arrow along a circle, with a head at the end
  function curl(t, x, y, r, a0, a1, w, col) {
    t.arc(x, y, r, a0, a1, col, w);
    const ex = x + Math.cos(a1) * r, ey = y + Math.sin(a1) * r, d = a1 > a0 ? 1 : -1, tx = -Math.sin(a1) * d, ty = Math.cos(a1) * d, nx = Math.cos(a1), ny = Math.sin(a1);
    t.p([[ex + nx * w * 1.2, ey + ny * w * 1.2], [ex + tx * w * 1.5, ey + ty * w * 1.5], [ex - nx * w * 1.2, ey - ny * w * 1.2]], col);
  }
  D.again = {   // repeat it: round and round until it happens again
    s: [48, 48], n: 1, o: FLAT,
    draw(c, t) {
      curl(t, 24, 24, 16, 3.5, 5.9, 5, '#ffab3f');
      curl(t, 24, 24, 16, .4, 2.8, 5, '#b85a66');
      bug(t, 24, 25, 6);
    },
    post(c, t) { bugLegs(t, 24, 25, 6); t.px(22, 22, '#ffd36b'); }
  };
  D.narrow = {  // narrow it: everything goes in, one thing comes out
    s: [48, 48], n: 1, o: FLAT,
    draw(c, t) {
      for (const [x, y, a, b] of [[12, 4, '#7d9ed1', '#4a68b0'], [21, 2, '#a8c44e', '#6a9a3a'], [30, 5, '#f58bbd', '#c4566a']]) { t.r(x, y, 6, 6, b); t.r(x, y, 5, 5, a); }
      t.p([[6, 14], [42, 14], [28, 30], [28, 38], [20, 38], [20, 30]], '#e8c060');
      t.p([[33, 14], [42, 14], [28, 30], [28, 38], [25, 38], [25, 30]], '#b88a34');
      t.r(6, 13, 36, 3, '#ffe9b0'); t.r(9, 15, 30, 1, '#7a5224');
      t.o(24, 43, 3.2, '#f0561c');
    },
    post(c, t) { t.px(23, 42, '#ffd36b'); }
  };
  D.why = {     // find why: the light comes on, and there it is
    s: [48, 48], n: 1, o: FLAT,
    draw(c, t) {
      t.o(24, 20, 12, '#ffab3f'); t.o(23, 19, 11, '#ffd36b'); t.o(19, 15, 3, '#ffe9b0');
      t.p([[18, 27], [30, 27], [29, 32], [19, 32]], '#ffab3f');
      blk(t, 18, 32, 12, 8, '#b4b0c8', null, '#7a7a96', 3); t.r(18, 35, 12, 1, '#7a7a96'); t.r(18, 38, 12, 1, '#7a7a96');
      t.r(21, 40, 6, 3, '#4a4a66');
    },
    post(c, t) {
      for (const [x0, y0, x1, y1] of [[24, 1, 24, 3], [8, 7, 10, 9], [40, 7, 38, 9], [4, 20, 6, 20], [42, 20, 44, 20]]) t.seg(x0, y0, x1, y1, '#ffd36b');
      t.seg(21, 22, 24, 25, '#c44a3a'); t.seg(24, 25, 27, 22, '#c44a3a');
    }
  };
  D.fix = {     // fix it: a spanner over a sticking plaster
    s: [48, 48], n: 1, o: FLAT,
    draw(c, t) {
      t.at(24, 24, .78, 0, () => {
        t.rr(-6, -18, 12, 36, 4, '#d96a5e'); t.rr(-6, -18, 10, 36, 4, '#f2b06b');
        t.r(-6, -5, 12, 10, '#fff4e6');
      });
      t.at(24, 24, -.78, 0, () => {
        t.r(-3, -12, 6, 26, '#b4b0c8'); t.r(1, -12, 2, 26, '#7a7a96');
        t.o(0, -15, 7, '#b4b0c8');
        c.globalCompositeOperation = 'destination-out'; t.r(-2.5, -24, 5, 10, '#000'); c.globalCompositeOperation = 'source-over';
        t.o(0, 17, 4.5, '#b4b0c8'); t.o(1, 18, 2, '#7a7a96');
      });
    },
    post(c, t) {}
  };
  D.keep = {    // keep it fixed: a shield with a test that passes
    s: [48, 48], n: 1, o: FLAT,
    draw(c, t) {
      const sh = (k) => [[24, 3 + k], [41 - k, 9 + k * .6], [40 - k, 25], [24, 45 - k * 1.3], [8 + k, 25], [7 + k, 9 + k * .6]];
      t.p(sh(0), '#e8c060');
      t.p(sh(3), '#2f8a84');
      t.p([[24, 6], [24, 41], [11, 25], [10, 11]], '#5fb8a0');
      t.l([[15, 23], [21, 29], [33, 16]], '#fff4e6', 4);
    },
    post(c, t) { twinkle(t, 7, 4, 1); }
  };

  /* ---------- what I'm good at ---------- */
  D['sk-debug'] = {   // the magnifier following a bug as it crawls
    s: [48, 48], n: 4, o: FLAT,
    draw(c, t, f) {
      lens(t, 20, 20, 13, 40, 40);
      t.clip(() => c.arc(20, 20, 12.5, 0, TAU), () => bug(t, 15 + f * 3, 21 - (f & 1), 6));
    },
    post(c, t, f) {
      t.clip(() => c.rect(9, 9, 23, 23), () => bugLegs(t, 15 + f * 3, 21 - (f & 1), 6, f));
      t.pxs([12, 13, 13, 12, 12, 14], '#fff4e6');
    }
  };
  D['sk-sim'] = {     // a server under a little storm: breaking it on purpose
    s: [48, 48], n: 4, o: FLAT,
    draw(c, t, f) {
      const hit = f === 1 || f === 2;
      server(t, 15, 21, 18, 25, hit ? ['#f0561c', '#2e2a40', '#f0561c'] : ['#a8c44e', '#a8c44e', '#a8c44e']);
      const cy = 9 + (f === 3), cl = f === 1 ? ['#fff4e6', '#e9e1d4'] : ['#b4b0c8', '#7a7a96'];
      for (const [x, y, r] of [[15, cy + 2, 5], [23, cy - 1, 7], [31, cy + 1, 6], [36, cy + 3, 4]]) t.o(x, y, r, cl[0]);
      t.r(11, cy + 3, 28, 4, cl[1]); t.r(14, cy + 3, 22, 2, cl[0]);
      if (f === 1) t.p([[24, 13], [29, 13], [26, 18], [30, 18], [21, 27], [24, 20], [21, 20]], '#ffd36b');
    },
    post(c, t, f) {
      if (f === 2) { twinkle(t, 24, 19, 1, '#fff4e6', '#ffd36b'); twinkle(t, 35, 22, 0, '#ffe9b0', '#ff8a2a'); }
      if (f === 3) t.pxs([27, 17, 28, 16, 29, 14], '#b4b0c8');
      if (f === 0) for (let i = 0; i < 3; i++) t.px(17 + i * 7, 17 + i % 2, '#7d9ed1');
    }
  };
  D['sk-graphics'] = { // a lens gathering three warm rays into one bright spot
    s: [48, 48], n: 4, o: FLAT,
    draw(c, t, f) {
      t.p([[3, 42], [10, 36], [46, 36], [39, 42]], '#b8693a'); t.r(3, 42, 37, 3, '#8a4a2e');
      t.r(16, 31, 3, 7, '#b88a34');
      t.e(17.5, 20, 5.5, 12, 0, '#e8c060'); t.e(17.5, 20, 3.5, 10, 0, '#a8e0c4'); t.e(16.5, 18, 1.2, 6, 0, '#eaf4f4');
    },
    post(c, t, f) {
      const R = [[12, 14, '#ffd36b'], [20, 20, '#ff8a2a'], [28, 26, '#ffd36b']], S = [33, 38];
      for (const [y0, y1, col] of R) { t.seg(0, y0, 12, y1, col); t.seg(23, y1, S[0], S[1] - 1, col); }
      R.forEach(([y0, y1], i) => { const u = ((f + i) % 4) / 4, x = u * 12, y = y0 + (y1 - y0) * u; t.px(x, y, '#fff4e6'); });
      const r = [2, 3, 2, 1][f];
      t.c.fillStyle = '#ffd36b'; t.c.fillRect(S[0] - r - 1, S[1] - 1, 2 * r + 3, 3);
      t.c.fillStyle = '#fff4e6'; t.c.fillRect(S[0] - r + 1, S[1] - 1, 2 * r - 1, 2);
    }
  };
  D['sk-mobile'] = {  // a phone with a map, and the pin landing on it
    s: [48, 48], n: 4, o: FLAT,
    draw(c, t, f) {
      t.rr(12, 3, 25, 43, 4, '#2e2a40'); t.rr(12, 3, 23, 42, 4, '#4a4a66');
      t.r(15, 9, 18, 30, '#e9e1d4');
      t.p([[15, 31], [33, 21], [33, 26], [15, 36]], '#b8d6ee');
      t.r(15, 18, 18, 2, '#fff4e6'); t.r(22, 9, 2, 30, '#fff4e6');
      t.r(27, 9, 6, 6, '#a8c44e');
      t.r(20, 41, 8, 1.4, '#7a7a96');
      const up = [0, 4, 6, 2][f];
      t.e(24, 27, 4 - up * .35, 1.6 - up * .1, 0, '#8a7068');
      pin(t, 24, 26 - up, 4.4);
    },
    post(c, t, f) { if (f === 0) t.pxs([18, 27, 30, 27], '#f0561c'); }
  };
  D['sk-ml'] = {      // a small net, a thought travelling through it
    s: [48, 48], n: 4, o: { ...FLAT, sel: 0 },
    draw(c, t, f) {
      const L = [[[8, 14], [8, 34]], [[24, 8], [24, 24], [24, 40]], [[40, 16], [40, 32]]];
      for (let a = 0; a < 2; a++) for (const p of L[a]) for (const q of L[a + 1]) t.l([p, q], (f === 1 && a === 0) || (f === 3 && a === 1) ? '#ffab3f' : '#8c4060', 1.4);
      L.forEach((layer, a) => layer.forEach(([x, y], i) => {
        const lit = (f === 0 && a === 0) || (f === 2 && a === 1 && i !== 1) || (f === 3 && a === 2 && i === 0) || (f === 1 && a === 0);
        if (lit) dot(t, x, y, 4.4, '#ffd36b', '#ff8a2a', '#fff4e6'); else dot(t, x, y, 4, '#5fb8a0', '#2f8a84', '#a8e0c4');
      }));
    },
    post(c, t, f) {}
  };
  D['sk-arch'] = {    // architecture: three little components wired together, a signal hopping between them
    s: [48, 48], n: 4, o: FLAT,
    draw(c, t, f) {
      const wire = (on) => (on ? '#ffab3f' : '#7a7a96');
      // wiring behind the boxes: one trunk down, then a bar out to both sides
      t.r(23, 17, 2, 6, wire(f === 1 || f === 2)); t.r(11, 22, 26, 2, wire(f === 1 || f === 2));
      t.r(11, 22, 2, 7, wire(f === 1)); t.r(35, 22, 2, 7, wire(f === 2));
      // a component: dark outline, a darker base for depth, a cream face, a coloured title bar and two text lines
      const box = (x, y, w, h, bar, on) => {
        t.e(x + w / 2, y + h + 1.5, w / 2, 1.6, 0, '#1e1a2c');
        t.rr(x, y, w, h + 2, 2, '#2e2a40');
        t.rr(x + 1, y + 1, w - 2, h, 1.5, on ? '#c88a3a' : '#8a8298');
        t.rr(x + 1, y + 1, w - 2, h - 2, 1.5, on ? '#fff0c8' : '#e9e1d4');
        t.r(x + 1, y + 1, w - 2, 3, on ? '#ff8a2a' : bar);
        t.r(x + 3, y + 6, w - 7, 1, on ? '#ffab3f' : '#b4b0c8');
        t.r(x + 3, y + 8, w - 9, 1, on ? '#ffab3f' : '#b4b0c8');
      };
      box(15, 4, 18, 12, '#5fb8a0', f === 0);
      box(3, 28, 17, 12, '#7d9ed1', f === 1);
      box(28, 28, 17, 12, '#c06a8a', f === 2);
    },
    post(c, t, f) {
      if (f < 3) { const P = [[24, 19], [12, 25], [36, 25]][f]; t.px(P[0], P[1], '#fff4e6'); }
      if (f === 3) twinkle(t, 24, 22, 0, '#fff4e6', '#ffd36b');
      t.pxs([17, 6, 5, 30, 30, 30], '#fff4e6');
    }
  };

  /* ---------- the languages I write, as pixel marks ---------- */
  const glyph = (t, x, y, rows, col) => t.map(x, y, rows, { '#': col });
  D['lang-rust'] = {  // a cog with an R in it
    s: [40, 40], n: 1, o: FLAT,
    draw(c, t) {
      for (let k = 0; k < 14; k++) { const a = k * TAU / 14; t.at(20, 20, a, 0, () => t.r(-2.2, -18, 4.4, 6, k > 4 && k < 11 ? '#8a2a22' : '#c44a3a')); }
      t.o(20, 20, 14.5, '#8a2a22'); t.o(19, 19, 14, '#c44a3a'); t.o(20, 20, 11, '#3a1c1f');
    },
    post(c, t) {
      glyph(t, 13, 13, ['##########.', '###########', '###.....###', '###.....###', '##########.', '#########..', '###...###..', '###....###.', '###.....###', '###.....###'], '#fff4e6');
      for (const k of [0, 3, 6, 9, 12]) { const a = k * TAU / 14 - Math.PI / 2; t.px(20 + Math.cos(a) * 16.5, 20 + Math.sin(a) * 16.5, '#f0561c'); }
    }
  };
  // round an outer corner by cutting a staircase of pixels (sx, sy: +1 for a left / top corner)
  const corner = (t, x, y, sx, sy, r) => { for (let k = 0; k < r; k++) for (let i = 0; i < r - k; i++) t.cut(x + sx * i, y + sy * k); };
  D['lang-python'] = { // two snakes, blue and yellow, head to tail
    s: [40, 40], n: 1, o: FLAT,
    draw(c, t) {
      const B = [[12, 3, 15, 11], [4, 10, 23, 4], [4, 10, 12, 15], [4, 18, 15, 7]];
      const BC = [[12, 3, 1, 1, 2], [26, 3, -1, 1, 2], [4, 10, 1, 1, 2], [4, 24, 1, -1, 3], [18, 24, -1, -1, 2], [26, 13, -1, -1, 1], [18, 18, -1, 1, 1]];
      for (const [x, y, w, h] of B) t.r(x, y, w, h, '#4a68b0');
      for (const [x, y, w, h] of B) t.r(40 - x - w, 40 - y - h, w, h, '#ffd36b');
      t.r(5, 23, 14, 2, '#2f3f86'); t.r(16, 13, 10, 1, '#2f3f86');
      t.r(14, 35, 13, 1, '#e8c060'); t.r(34, 16, 2, 12, '#e8c060');
      for (const [x, y, sx, sy, r] of BC) { corner(t, x, y, sx, sy, r); corner(t, 39 - x, 39 - y, -sx, -sy, r); }
    },
    post(c, t) { t.r(15, 5, 2, 2, '#fff4e6'); t.r(23, 33, 2, 2, '#fff4e6'); }
  };
  const TS_T = ['########', '########', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...'];
  const TS_S = ['.######', '#######', '##.....', '######.', '.######', '.....##', '.....##', '#######', '######.'];
  D['lang-ts'] = {    // TypeScript: the blue rounded square, TS in the bottom right corner
    s: [40, 40], n: 1, o: FLAT,
    draw(c, t) {
      t.r(3, 3, 34, 34, '#235a97'); t.r(3, 3, 32, 32, '#3178c6'); t.r(4, 3, 30, 1, '#5a9ae0'); t.r(3, 4, 1, 30, '#5a9ae0');
      for (const [x, y, sx, sy] of [[3, 3, 1, 1], [36, 3, -1, 1], [3, 36, 1, -1], [36, 36, -1, -1]]) corner(t, x, y, sx, sy, 3);
    },
    post(c, t) { glyph(t, 17, 24, TS_T, '#fff4e6'); glyph(t, 27, 24, TS_S, '#fff4e6'); }
  };
  D['lang-kotlin'] = { // the folded K: a square with a notch, coral into magenta into violet
    s: [40, 40], n: 1, o: FLAT,
    draw(c, t) {
      t.clip(() => { c.moveTo(4, 4); c.lineTo(36, 4); c.lineTo(20, 20); c.lineTo(36, 36); c.lineTo(4, 36); c.closePath(); }, () => {
        t.r(0, 0, 40, 40, '#b04fc8');
        t.p([[0, 18], [0, 40], [22, 40]], '#e8556b');
        t.p([[18, 0], [40, 0], [40, 22]], '#7f52ff');
      });
    },
    post(c, t) {}
  };
  const GO_G = ['...######..', '.#########.', '####....###', '###........', '###........', '###...#####', '###...#####', '###.....###', '####...####', '.#########.', '...######..'];
  const GO_O = ['...#####...', '.#########.', '####...####', '###.....###', '###.....###', '###.....###', '###.....###', '###.....###', '####...####', '.#########.', '...#####...'];
  const lean = (rows) => rows.map((r, j) => '.'.repeat(Math.floor((10 - j) / 3)) + r);
  D['lang-go'] = {    // GO, leaning forward, with speed lines
    s: [40, 40], n: 1, o: FLAT,
    draw(c, t) {
      for (const [x, y, col] of [[8, 15, '#2e8fb0'], [7, 14, '#5ec8e5']]) { t.map(x, y, lean(GO_G), { '#': col }); t.map(x + 14, y, lean(GO_O), { '#': col }); }
      for (const [y, x, w] of [[16, 1, 6], [20, 2, 5], [24, 1, 5]]) t.r(x, y, w, 2, '#5ec8e5');
    },
    post(c, t) { t.pxs([12, 15, 13, 15, 14, 15, 26, 15, 27, 15], '#d6f3fb'); }
  };
  D['lang-sql'] = {   // a database: a stack of discs, SQL on the front
    s: [40, 40], n: 1, o: FLAT,
    draw(c, t) {
      t.e(20, 33, 15, 5, 0, '#2f3f86'); t.r(5, 9, 30, 24, '#2f3f86'); t.r(5, 9, 27, 24, '#4a68b0');
      for (const y of [17, 25]) { t.e(20, y, 15, 5, 0, '#2f3f86'); t.e(19, y - 1, 14, 4.6, 0, '#4a68b0'); }
      t.e(20, 9, 15, 5, 0, '#7d9ed1'); t.e(20, 9, 11, 3, 0, '#b8d6ee');
    },
    post(c, t) {
      const S = ['.###', '#...', '.##.', '...#', '###.'], Q = ['.##.', '#..#', '#..#', '#.##', '.###'], L = ['#...', '#...', '#...', '#...', '####'];
      glyph(t, 9, 23, S, '#fff4e6'); glyph(t, 15, 23, Q, '#fff4e6'); glyph(t, 21, 23, L, '#fff4e6');
      t.px(19, 28, '#fff4e6');
    }
  };

  /* ---------- the contact page ---------- */
  D.crab = {          // the crab who handles the mail: an envelope in one claw, waving with the other
    s: [48, 40], n: 4, o: {},
    draw(c, t, f) {
      const sx = [0, 1, 0, -1][f], by = [0, 1, 0, 1][f], X = 24 + sx, Y = 27 + by;
      const shell = ['#ffd36b', '#ff8a2a', '#f0561c', '#c44a3a', '#8a2a22'];
      t.e(X + 1, 38, 15, 2, 0, rgba('#2a1838', .8));
      // legs, three a side, shuffling
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const k = (i + f + (s > 0)) % 2, x0 = X + s * (6 + i * 2.6), x1 = X + s * (11 + i * 3.2) + (k ? s : 0);
        t.l([[x0, Y + 2], [x1, Y + 1 - k], [x1 + s * 1.5, 37]], '#c44a3a', 1.6);
      }
      // the waving claw, on the right
      const wa = [-.9, -.45, -1.15, -.55][f];
      t.l([[X + 10, Y - 1], [X + 14, Y - 5]], '#f0561c', 2.4);
      t.at(X + 14, Y - 6, wa, 0, () => {
        t.l([[0, 0], [0, -6]], '#f0561c', 2.6);
        t.e(0, -9, 3.6, 4.2, 0, t.lg(-3, -13, 3, -5, shell));
        t.p([[-1, -12], [1.5, -16 - (f === 2)], [3, -12]], '#ff8a2a');
        t.p([[-3, -12], [-2.5, -15.5], [-.5, -12.5]], '#f0561c');
      });
      // the claw with the envelope, on the left
      t.l([[X - 10, Y - 1], [X - 15, Y - 5]], '#f0561c', 2.4);
      t.at(X - 17, Y - 12 - (f === 1 || f === 3 ? 0 : 1), -.12, 0, () => {
        t.r(-8, -5, 15, 10, '#8a7068'); t.r(-8, -5, 14, 9, '#fff4e6'); t.r(-7, 1, 13, 3, '#e9e1d4');
        t.l([[-8, -5], [-.5, 1], [7, -5]], '#c9b7a6', 1);
        t.o(-.5, 0.5, 1.6, '#c4566a');
        t.e(2, 4, 3.6, 3, 0, t.lg(-1, 1, 5, 7, shell));
        t.p([[0, 1], [6, -1], [5, 3]], '#f0561c');
      });
      // eyes on stalks
      for (const s of [-1, 1]) {
        t.l([[X + s * 3, Y - 5], [X + s * 4, Y - 11 + (f === 3 && s > 0)]], '#c44a3a', 1.4);
        t.o(X + s * 4, Y - 12 + (f === 3 && s > 0), 2.4, '#fff4e6');
      }
      // the shell
      t.e(X, Y, 12, 7.5, 0, t.rg(X - 5, Y - 5, 1, X, Y, 13, shell));
      t.e(X, Y + 4, 9, 2.6, 0, '#c44a3a');
    },
    post(c, t, f) {
      const sx = [0, 1, 0, -1][f], by = [0, 1, 0, 1][f], X = 24 + sx, Y = 27 + by;
      for (const s of [-1, 1]) { const ey = Y - 12 + (f === 3 && s > 0); t.px(X + s * 4 + (s > 0 ? 0 : 1), ey, '#1e0e14'); t.px(X + s * 4 + (s > 0 ? 0 : 1), ey + 1, '#1e0e14'); t.px(X + s * 4 - 1 + (s > 0 ? 0 : 1), ey - 1, '#fff4e6'); }
      // a smile and freckles
      t.pxs([X - 3, Y + 1, X - 2, Y + 2, X - 1, Y + 2, X, Y + 2, X + 1, Y + 2, X + 2, Y + 1], '#8a2a22');
      t.pxs([X - 6, Y - 2, X + 6, Y - 2], '#ffd36b');
      t.pxs([X - 6, Y - 4, X - 5, Y - 5, X - 4, Y - 5], '#ffe9b0');
      if (f === 2) twinkle(t, X + 20, Y - 21, 0, '#fff4e6', '#ffd36b');
    }
  };

  D.mailbox = {       // a mailbox on a post in the sand, flag bobbing, a letter peeking out
    s: [48, 56], n: 4, o: { d: 3 },
    draw(c, t, f) {
      // sand
      t.e(24, 50, 20, 5, 0, t.lg(0, 45, 0, 55, ['#d9a066', '#b8693a', '#8a4a2e']));
      // post
      t.r(21, 28, 6, 22, t.lg(21, 0, 27, 0, ['#d9a066', '#8a4a2e', '#4a241d']));
      t.r(22, 33, 1, 3, '#6a3328'); t.r(24, 41, 1, 4, '#6a3328');
      // the box: rounded top, painted teal, a bit weathered
      t.p([[7, 30], [7, 17], [37, 17], [37, 30]], t.lg(0, 17, 0, 30, ['#5fb8a0', '#2f8a84', '#1f5a62']));
      t.e(22, 17, 15, 7, 0, t.lg(0, 10, 0, 24, ['#a8e0c4', '#5fb8a0', '#2f8a84']));
      t.r(5, 28, 34, 3, '#4a241d');
      // the door at the front, with a letter peeking out
      const up = [0, 1, 2, 1][f];
      t.at(38.5, 17, 0, 0, () => { t.e(0, 0, 3, 7, 0, '#1f5a62'); t.r(-3, 0, 6, 13, '#1f5a62'); });
      t.at(39, 13 - up, -.35, 0, () => { t.r(-7, -4, 14, 9, '#8a7068'); t.r(-7, -4, 13, 8, '#fff4e6'); t.l([[-7, -4], [-.5, 1], [6, -4]], '#c9b7a6', 1); t.o(-.5, .5, 1.4, '#c4566a'); });
      t.e(38.5, 17, 3, 7, 0, t.lg(35, 10, 42, 24, ['#5fb8a0', '#2f8a84', '#173a44']));
      t.r(35.5, 17, 6, 13, t.lg(35, 0, 42, 0, ['#5fb8a0', '#2f8a84', '#173a44']));
      t.r(37, 21, 3, 2, '#e8c060');
      // the flag on its arm, bobbing
      const a = [-.15, -.3, -.12, .02][f];
      t.o(10, 23, 1.5, '#b88a34');
      t.at(10, 23, a, 0, () => { t.r(-1, -16, 2, 17, '#c44a3a'); t.p([[1, -16], [8, -15], [8, -10], [1, -11]], t.lg(0, -16, 8, -10, ['#ff8a2a', '#f0561c', '#c44a3a'])); });
    },
    post(c, t, f) {
      t.pxs([12, 13, 13, 12, 14, 12, 15, 11], '#eaf4f4');
      t.pxs([16, 21, 26, 19, 31, 24], '#a8e0c4');
      t.pxs([9, 47, 12, 50, 33, 49, 38, 51], '#ffcf8a');
    }
  };

  D.moon = {          // a soft glowing moon
    s: [48, 48], n: 1, o: { lt: 0 },
    draw(c, t) {
      t.o(24, 24, 15.5, t.rg(18, 17, 2, 24, 24, 16, ['#fff4e6', '#ffe9b0', '#e9e1d4', '#b4b0c8']));
      for (const [x, y, r] of [[20, 20, 3.4], [29, 18, 2.2], [27, 29, 4], [17, 30, 2], [31, 25, 1.6]]) {
        t.o(x + .5, y + .5, r, '#c9b7a6'); t.o(x - .3, y - .3, r * .8, '#e9e1d4');
      }
    },
    post(c, t) { t.pxs([15, 15, 16, 14, 17, 14, 14, 16], '#fff4e6'); t.swap('#b8d6ee', '#b4b0c8'); t.swap('#7d9ed1', '#b4b0c8'); t.ring(24, 24, 17.3, '#6e3554'); }
  };

  /* ---------- on the beach ---------- */
  D.basket = {        // a woven basket of fresh fish on the sand, backlit by the low sun behind it
    s: [32, 29], n: 1, o: { lt: 0, dk: 0, d: 0 },
    draw(c, t) {
      // the catch, poking out of the top: heads, a tail
      const fish = (x, y, a, C) => t.at(x, y, a, 0, () => {
        t.e(0, 0, 7, 3, 0, t.lg(0, -3, 0, 3, [C[0], C[1], C[2]]));
        t.p([[-6.5, -.5], [-3, -2.6], [-3, 2.6]], C[2]);
      });
      t.at(23, 6, .9, 0, () => { t.p([[0, 3], [-3, -3], [0, -1.5], [3, -3]], '#7e3a5c'); });
      fish(9, 9, -.55, ['#7d9ed1', '#4a68b0', '#26285e']);
      fish(19, 8, .35, ['#ff8a2a', '#c44a3a', '#8a2a22']);
      fish(13, 7, -.2, ['#b4b0c8', '#7a7a96', '#4a4a66']);
      // the basket, in its own shadow
      const body = [[3, 12], [29, 12], [26, 26], [6, 26]];
      t.p(body, t.lg(3, 0, 29, 0, ['#8a4a2e', '#6a3328', '#6a3328', '#4a241d']));
      t.clip(() => body.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))), () => {
        for (let y = 14; y < 26; y += 3) for (let x = 4 + (y % 2) * 2; x < 29; x += 4) t.r(x, y, 2, 1, '#2b1514');
        for (let y = 13; y < 26; y += 3) for (let x = 6 - (y % 2) * 2; x < 28; x += 4) t.r(x, y, 2, 1, x < 22 ? '#b8693a' : '#8a4a2e');
      });
      t.e(16, 12, 13.5, 2.6, 0, t.lg(3, 0, 29, 0, ['#b8693a', '#8a4a2e', '#4a241d']));
      t.e(16, 12, 11, 1.2, 0, '#2b1514');
    },
    post(c, t) {
      t.backlight('#ffab3f', '#2b1514');
      // the fish heads catch it hardest
      const im = c.getImageData(0, 0, 32, 12).data;
      for (let y = 0; y < 11; y++) for (let x = 0; x < 32; x++) { const k = (y * 32 + x) * 4; if (im[k + 3] && im[k] === 255 && im[k + 1] === 171) { t.px(x, y, '#ffd36b'); if (y < 9) t.px(x, y + 1, '#ffab3f'); } }
      t.r(6, 25, 20, 1, '#2b1514'); t.under(17, 26, 15, 2.6, '#2b1514');
      // the rim light running down the lip, a second glint on the fish heads, eyes
      t.pxs([3, 12, 4, 12, 4, 11, 28, 12], '#ffab3f');
      t.pxs([12, 4, 13, 4, 19, 4, 20, 4], '#ffd36b');
      t.pxs([5, 7, 7, 6, 14, 4, 11, 5], '#1e0e14');
      t.pxs([5, 6, 11, 4], '#ffe9b0');
    }
  };

  D.bottle = {        // a message in a bottle, lying on its side, the low sun shining through it from behind
    s: [30, 18], n: 1, o: { lt: 0, dk: 0, d: 0 },
    draw(c, t) {
      t.at(15, 10, -.18, 0, () => {
        const glass = t.lg(0, -5, 0, 5, ['#2f8a84', '#1f5a62', '#173a44']);
        t.rr(-12, -5, 18, 10, 4.5, glass);
        t.p([[5, -4], [9, -2.5], [9, 2.5], [5, 4]], t.lg(0, -4, 0, 4, ['#2f8a84', '#1f5a62', '#173a44']));
        t.r(9, -2.8, 2.5, 5.6, '#1f5a62');
        t.r(11, -2, 3, 4, t.lg(0, -2, 0, 2, ['#b8693a', '#8a4a2e']));
        // light through the glass, and the rolled note inside, tied with string
        t.r(-11, -3.6, 15, 1.2, '#5fb8a0');
        t.rr(-9, -2.2, 12, 4.6, 2, '#e9e1d4'); t.r(-8, .6, 10, 1.8, '#c9b7a6');
        t.r(-3.5, -2.4, 1.4, 5, '#8a4a2e'); t.r(-2.5, 2.2, 1, 1.4, '#8a4a2e');
      });
    },
    post(c, t) {
      // stray blends from the snap, folded back into the glass and the note
      for (const [x, y] of [['#7a7a96', '#2f8a84'], ['#4a4a66', '#1f5a62'], ['#b4b0c8', '#c9b7a6'], ['#6d5a54', '#8a7068'], ['#d9a066', '#b8693a'], ['#7a5224', '#8a4a2e']]) t.swap(x, y);
      t.backlight('#ffab3f', '#2b1514'); t.under(15, 15, 13, 2, '#2b1514');
      t.pxs([6, 6, 7, 6], '#a8e0c4'); t.px(26, 7, '#ffd36b');
    }
  };

  D.fish = {          // a fish from the net: three colours
    s: [28, 16], n: 3, o: {},
    draw(c, t, f) {
      const C = [['#ffe9b0', '#f2b06b', '#d96a5e', '#8c4060'], ['#eaf4f4', '#b8d6ee', '#7d9ed1', '#2f3f86'], ['#ffd6ea', '#f58bbd', '#c4566a', '#7e3a5c']][f];
      t.p([[19, 8], [26, 2.5], [24.5, 8], [26, 13.5]], t.lg(19, 0, 26, 0, [C[2], C[3]]));
      t.p([[9, 4], [14, 1], [17, 4]], C[2]); t.p([[11, 12], [15, 14.5], [16, 12]], C[2]);
      t.e(12, 8, 10, 5, 0, t.lg(0, 3, 0, 13, [C[1], C[1], C[0], C[0]]));
      t.e(13, 6.4, 8.5, 2.6, 0, rgba(C[2], .7));
      t.l([[7, 4.5], [8, 8], [7, 11.5]], C[3], 1);
    },
    post(c, t, f) {
      t.pxs([5, 6, 4, 7], '#1e0e14'); t.px(4, 6, '#fff4e6');
      t.pxs([11, 9, 14, 9, 17, 8, 12, 10], f === 1 ? '#fff4e6' : '#ffe9b0');
      t.pxs([3, 9], f === 1 ? '#2f3f86' : '#8c4060');
    }
  };

  D.arrow = {         // a loopy chalk arrow curling down to the right, nudging toward its target, outlined to read over the net
    s: [48, 48], n: 4, o: { edge: false },
    draw(c, t, f) {
      const n = [0, 1, 2, 1][f], w = (i) => Math.sin(i * 1.7 + f * 1.3) * .35;
      const P = [[5, 9], [13, 5], [22, 7], [27, 14], [24, 21], [17, 21], [15, 15], [20, 11], [29, 13], [34, 21], [36, 29], [38 + n * .4, 36 + n * .4]].map(([x, y], i) => [x + w(i) + (i > 7 ? n * (i - 7) / 4 : 0), y - w(i + 2) + (i > 7 ? n * (i - 7) / 4 : 0)]);
      const tip = [40 + n, 39 + n], hd = [[tip[0] - 8.5, tip[1] - 2], tip, [tip[0] - 1.5, tip[1] - 9]];
      t.q(P.concat([tip]), '#fff4e6', 2.3);
      t.l(hd, '#fff4e6', 2.3);
      t.q(P.slice(0, 5), '#ffe9b0', 1);
    },
    post(c, t, f) { t.px(5, 8, '#fff4e6'); t.outline('#2a1018'); }
  };

  D.spark = {         // a tiny twinkle
    s: [9, 9], n: 2, o: { edge: false },
    draw(c, t, f) {},
    post(c, t, f) {
      if (f === 0) { t.r(4, 0, 1, 9, '#ffe9b0'); t.r(0, 4, 9, 1, '#ffe9b0'); t.r(3, 3, 3, 3, '#ffe9b0'); t.r(4, 1, 1, 7, '#fff4e6'); t.r(1, 4, 7, 1, '#fff4e6'); t.pxs([2, 2, 6, 2, 2, 6, 6, 6], '#ffd36b'); }
      else { t.r(4, 2, 1, 5, '#ffe9b0'); t.r(2, 4, 5, 1, '#ffe9b0'); t.r(4, 3, 1, 3, '#fff4e6'); t.r(3, 4, 3, 1, '#fff4e6'); }
    }
  };

  D.note = {          // the sound switch: a pair of notes, and the same with a slash for off
    s: [14, 14], n: 2, o: { edge: false },
    draw(c, t, f) {},
    post(c, t, f) {
      const N = ['......', '.....#########', '.....#########', '.....##.....##', '.....##......#', '.....#.......#', '.....#.......#', '.....#.......#', '..####....####', '.#####...#####', '.#####...#####', '..###.....###.'];
      t.map(1, 2, N, { '#': '#3a1c1f' });
      t.map(0, 1, N, { '#': '#ffe9b0' });
      t.pxs([6, 2, 7, 2, 8, 2, 2, 9, 3, 9, 10, 9], '#fff4e6');
      if (f) for (let i = 0; i < 12; i++) { t.r(1 + i, 12 - i, 2, 1, '#c44a3a'); t.px(1 + i, 13 - i, '#3a1c1f'); t.px(3 + i, 12 - i, '#ff8a2a'); }
    }
  };
  /* ---------- the contact page and the small link marks ---------- */
  D['paper-plane'] = { // a folded paper plane gliding, a dotted trail behind it
    s: [48, 40], n: 6, o: FLAT,
    draw(c, t, f) {
      const dy = [0, -1, -2, -2, -1, 0][f], a = [0, -.03, -.05, -.02, .02, .03][f];
      t.at(28, 18 + dy, a, 0, () => {
        c.translate(-28, -18);
        t.p([[20, 23], [45, 7], [26, 31]], '#c9b7a6');
        t.p([[7, 18], [45, 7], [20, 23]], '#fff4e6');
        t.p([[20, 23], [45, 7], [23, 26]], '#e9e1d4');
        t.p([[20, 23], [23, 26], [19, 29]], '#8a7068');
      });
    },
    post(c, t, f) {
      // the trail: dashes along a lazy wave, drifting back as the plane flies on
      const dy = [0, -1, -2, -2, -1, 0][f];
      for (let x = 0; x < 19; x++) {
        if ((x + f * 2) % 6 > 2) continue;
        const y = 31 + dy * x / 19 - x * .45 + Math.round(Math.sin((x + f * 2) * TAU / 24) * 2);
        t.px(x, Math.round(y), x > 10 ? '#ffab3f' : '#d96a5e');
      }
    }
  };
  D['ic-github'] = {  // code in a circle
    s: [24, 24], n: 1, o: FLAT,
    draw(c, t) { t.o(12, 12, 10.5, '#2a1838'); t.o(11.5, 11.5, 10, '#4b2a52'); },
    post(c, t) {
      for (const d of [0, 1]) { t.seg(8 + d, 8, 5 + d, 11, '#fff4e6'); t.seg(5 + d, 12, 8 + d, 15, '#fff4e6'); t.seg(15 + d, 8, 18 + d, 11, '#fff4e6'); t.seg(18 + d, 12, 15 + d, 15, '#fff4e6'); }
      t.seg(13, 6, 10, 17, '#ffd36b');
    }
  };
  D['ic-linkedin'] = { // a rounded square with "in"
    s: [24, 24], n: 1, o: FLAT,
    draw(c, t) { t.rr(1, 1, 22, 22, 3, '#2f3f86'); t.rr(1, 1, 21, 21, 3, '#4a68b0'); },
    post(c, t) {
      t.map(5, 5, ['##.........', '##.........', '...........', '##.##.###..', '##.########', '##.###..###', '##.##....##', '##.##....##', '##.##....##', '##.##....##', '##.##....##', '##.##....##'], { '#': '#fff4e6' });
    }
  };
  D['ic-instagram'] = { // a camera outline on a warm square
    s: [24, 24], n: 1, o: FLAT,
    draw(c, t) {
      t.rr(1, 1, 22, 22, 6, '#8c4060');
      t.clip(() => c.roundRect ? c.roundRect(1, 1, 21, 21, 6) : c.rect(1, 1, 21, 21), () => { t.r(0, 0, 24, 24, '#c4566a'); t.p([[0, 9], [0, 24], [15, 24]], '#ff8a2a'); t.p([[0, 18], [0, 24], [6, 24]], '#ffd36b'); t.p([[12, 0], [24, 0], [24, 12]], '#8c4060'); });
    },
    post(c, t) {
      t.map(5, 5, ['.###########', '#..........#', '#........#.#', '#...####...#', '#..#....#..#', '#..#....#..#', '#..#....#..#', '#..#....#..#', '#...####...#', '#..........#', '#..........#', '.###########'].map((r) => r.slice(0, 12)), { '#': '#fff4e6' });
      t.cut(16, 16); t.px(16, 16, '#fff4e6');
    }
  };
  D['ic-mail'] = {     // an envelope
    s: [24, 24], n: 1, o: FLAT,
    draw(c, t) { t.r(2, 5, 20, 14, '#e9e1d4'); t.r(2, 5, 20, 12, '#fff4e6'); t.p([[2, 5], [22, 5], [12, 13]], '#ffcf8a'); },
    post(c, t) { t.seg(2, 6, 11, 13, '#d96a5e'); t.seg(21, 6, 12, 13, '#d96a5e'); }
  };
  D.scroll = {        // the resume: a rolled sheet with a seal
    s: [24, 24], n: 1, o: FLAT,
    draw(c, t) {
      t.r(5, 4, 14, 16, '#fff4e6'); t.r(16, 4, 3, 16, '#e9e1d4');
      t.rr(3, 2, 18, 4, 2, '#b8693a'); t.r(3, 2, 16, 1.5, '#d9a066');
      t.rr(3, 18, 18, 4, 2, '#8a4a2e');
      t.o(15, 15, 2.6, '#c44a3a');
    },
    post(c, t) { for (const [y, w] of [[8, 9], [10, 7], [12, 8]]) t.r(7, y, w, 1, '#c9b7a6'); t.px(14, 14, '#ff8a2a'); }
  };
  D.codeicon = {      // a tiny terminal window
    s: [20, 20], n: 1, o: FLAT,
    draw(c, t) { t.r(1, 2, 18, 16, '#1c1736'); t.r(1, 2, 18, 4, '#4a68b0'); },
    post(c, t) { t.pxs([3, 3, 3, 4, 5, 3, 5, 4], '#b8d6ee'); t.map(4, 9, ['#..', '.#.', '..#', '.#.', '#..'], { '#': '#a8c44e' }); t.r(9, 13, 5, 1, '#fff4e6'); }
  };

  /* ---------- off the clock ---------- */
  D.chart = {         // investing: candles ticking upward on a little screen, a coin catching the light
    s: [64, 64], n: 8, o: { d: 2 },
    draw(c, t, f) {
      // the screen on its stand
      t.p([[24, 46], [34, 46], [37, 53], [21, 53]], t.lg(21, 0, 37, 0, ['#b4b0c8', '#7a7a96', '#4a4a66']));
      t.e(29, 54, 13, 2.6, 0, t.lg(16, 0, 42, 0, ['#e9e1d4', '#7a7a96', '#2e2a40']));
      t.rr(3, 5, 52, 42, 3, t.lg(3, 5, 55, 47, ['#b4b0c8', '#7a7a96', '#4a4a66', '#2e2a40']));
      t.r(6, 8, 46, 35, t.lg(0, 8, 0, 43, ['#26285e', '#1c1736']));
      t.clip(() => c.rect(6, 8, 46, 35), () => {
        for (let y = 12; y < 43; y += 6) t.r(6, y, 46, 1, '#26285e');
        // candles: a pattern of four that repeats 8 px higher, scrolling half a candle a frame
        const s = f / 2, W = 6, P = [0, 6, 3, 8], rise = (i) => Math.floor(i / 4) * 8 + P[((i % 4) + 4) % 4];
        const yy = (v) => Math.round(24 - v + 2 * s), pts = [];
        for (let k = -9; k <= 1; k++) {
          const i = k + Math.floor(s), x = Math.round(48 + (k - (s % 1)) * W);
          const o = rise(i - 1), cl = rise(i), up = cl >= o, ya = yy(Math.max(o, cl)), yb = yy(Math.min(o, cl));
          t.r(x + 1, ya - 2 - (((i % 3) + 3) % 3 === 0), 1, yb - ya + 4 + (i & 1), up ? '#6a9a3a' : '#8c4060');
          t.r(x, ya, 3, Math.max(1, yb - ya), up ? t.lg(x, 0, x + 3, 0, ['#a8c44e', '#6a9a3a']) : t.lg(x, 0, x + 3, 0, ['#e98a6a', '#c44a3a']));
          pts.push([x + 1.5, yy(cl) - 4]);
        }
        t.q(pts, '#ffd36b', 1);
        t.p([[6, 20], [20, 8], [27, 8], [6, 29]], rgba('#2f3f86', .9));
      });
      // a coin stack and one coin standing up, catching the light
      for (let i = 0; i < 4; i++) { t.e(49, 56 - i * 2.4, 7.5, 2.8, 0, '#7a5224'); t.e(49, 55.2 - i * 2.4, 7.5, 2.8, 0, t.lg(42, 0, 56, 0, ['#ffe9b0', '#e8c060', '#b88a34'])); }
      t.e(49, 47.6, 5.6, 1.8, 0, '#b88a34');
      t.o(58, 46, 5.4, t.lg(53, 41, 63, 51, ['#ffe9b0', '#e8c060', '#b88a34', '#7a5224']));
      t.o(58, 46, 3.4, t.lg(55, 43, 61, 49, ['#b88a34', '#e8c060']));
    },
    post(c, t, f) {
      // the newest price blinks; a glint walks round the coin
      
      const g = [[55, 42], [54, 44], [56, 41], [57, 41], [55, 42], [54, 43], [53, 45], [55, 42]][f];
      if (f === 2 || f === 6) twinkle(t, g[0], g[1], f === 2, '#fff4e6', '#ffe9b0'); else t.px(g[0], g[1], '#fff4e6');
      t.pxs([4, 6, 5, 6, 4, 7], '#e9e1d4');
    }
  };

  /* the globe: a little map of the Earth in degrees (lon, lat pairs), filled once into a mask */
  const LAND = [[-166,68,-156,71,-140,70,-125,70,-110,68,-95,72,-82,70,-80,63,-92,58,-82,52,-78,60,-64,60,-56,52,-66,45,-70,42,-76,38,-76,35,-81,31,-80,26,-82,28,-84,30,-90,30,-97,27,-97,21,-92,18,-88,21,-87,16,-83,10,-79,8,-82,8,-86,12,-92,15,-105,20,-110,24,-112,30,-115,31,-117,33,-121,35,-124,40,-124,46,-128,51,-133,56,-140,60,-150,60,-158,57,-165,55,-160,59,-166,62],[-73,78,-60,82,-30,83,-20,80,-20,72,-32,68,-42,60,-50,62,-54,67,-58,75],[-80,8,-77,9,-72,12,-62,11,-52,5,-50,0,-44,-2,-35,-5,-35,-9,-39,-14,-40,-22,-48,-26,-53,-34,-58,-38,-62,-40,-65,-45,-68,-50,-70,-55,-74,-52,-74,-44,-73,-36,-71,-28,-70,-18,-76,-14,-81,-6,-80,-2,-79,2,-78,6],[-9,37,-9,43,-2,44,-4,48,2,51,8,54,8,57,5,58,5,62,14,67,20,70,30,71,40,68,44,66,60,69,70,73,80,73,100,77,115,74,130,72,140,72,160,70,170,70,180,68,178,64,170,60,163,58,156,51,156,57,142,59,136,54,141,48,135,43,130,42,129,37,126,35,126,38,121,40,122,37,119,35,122,30,120,26,116,23,110,21,108,18,109,12,105,9,103,13,100,13,101,7,104,1,100,3,98,8,98,16,94,17,92,22,87,22,80,15,78,8,76,10,73,17,72,21,67,24,62,25,57,26,56,24,58,22,52,17,45,13,43,15,39,21,35,28,34,31,36,36,30,36,27,37,26,40,23,40,21,37,19,41,13,45,17,41,16,38,12,44,9,44,3,43,-1,37,-5,36],[-17,21,-16,28,-10,30,-6,36,0,36,10,37,11,33,20,31,25,32,32,31,34,28,38,22,43,12,51,12,48,5,40,-2,40,-10,40,-16,35,-24,33,-28,28,-33,20,-35,18,-32,15,-27,12,-18,13,-10,9,-1,9,4,5,6,-1,5,-8,4,-13,8,-17,14],[44,-25,47,-25,50,-16,49,-12,44,-16],[114,-22,114,-34,118,-35,124,-33,131,-31,138,-35,141,-38,147,-38,150,-37,153,-28,153,-25,146,-19,142,-11,136,-12,136,-15,131,-12,127,-14,122,-18],[109,1,111,-3,116,-4,119,1,117,7],[95,5,106,-6,103,-5,98,1],[131,-1,141,-3,150,-10,141,-9,137,-5],[130,31,135,34,140,36,142,40,141,45,144,43,140,41,136,36,132,33],[-5,50,1,51,1,53,-3,56,-5,58,-6,56,-3,54,-5,52],[172,-35,178,-38,174,-41,167,-46,172,-41],[-24,64,-14,66,-14,64,-22,63]];
  let MASK = null;
  function landMask() {
    if (MASK) return MASK;
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 180;
    const c = cv.getContext('2d'); c.fillStyle = '#fff';
    for (const p of LAND) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i] + 180, 90 - p[i + 1]); c.closePath(); c.fill(); }
    c.fillRect(0, 156, 360, 24);
    const d = c.getImageData(0, 0, 360, 180).data;
    MASK = new Uint8Array(360 * 180);
    for (let i = 0; i < MASK.length; i++) MASK[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    return MASK;
  }
  const RGB = (list) => list.map(hex), CO = [0, 0, 0];
  const ramp = (cols, v) => { // v 0..1 along a list of colours
    v = Math.max(0, Math.min(.999, v)) * (cols.length - 1);
    const i = v | 0, f = v - i, a = cols[i], b = cols[i + 1];
    for (let k = 0; k < 3; k++) CO[k] = a[k] + (b[k] - a[k]) * f;
    return CO;
  };
  const OCEAN = RGB(['#1c1736', '#26285e', '#2f3f86', '#4a68b0', '#7d9ed1']), GREEN = RGB(['#1f2e26', '#2a4a30', '#3f6e34', '#6a9a3a', '#a8c44e']),
    SAND = RGB(['#2b1514', '#6a3328', '#8a4a2e', '#b8693a', '#d9a066']), ICE = RGB(['#2e2a40', '#7a7a96', '#b4b0c8', '#e9e1d4', '#fff4e6']), AIR = [74, 104, 176];
  D.globe = {         // a desk globe on a brass and wood stand, spinning
    s: [64, 64], n: 24, o: { d: 8 },
    draw(c, t, f) {
      const X = 31, Y = 26, R = 20.5, tilt = .41, spin = -f * TAU / 24, m = landMask();
      const ct = Math.cos(tilt), st = Math.sin(tilt), L = [-.5, -.62, .6], ll = Math.hypot(...L);
      // the stand
      t.e(32, 59, 17, 3.6, 0, t.lg(15, 0, 49, 0, ['#d9a066', '#8a4a2e', '#4a241d']));
      t.r(15, 59, 34, 2, '#4a241d'); t.e(32, 58, 17, 3, 0, t.lg(15, 0, 49, 0, ['#ffcf8a', '#b8693a', '#6a3328']));
      t.p([[29, 47], [35, 47], [36, 57], [28, 57]], t.lg(28, 0, 36, 0, ['#ffe9b0', '#b88a34', '#4a2e1a']));
      t.e(32, 57, 6, 1.6, 0, t.lg(26, 0, 38, 0, ['#e8c060', '#7a5224']));
      // the meridian ring, behind
      t.arc(X, Y, R + 2.6, -Math.PI / 2 - tilt + Math.PI, Math.PI / 2 - tilt + Math.PI, '#7a5224', 1.6);
      // the sphere, pixel by pixel
      const img = c.getImageData(0, 0, 64, 64), d = img.data;
      for (let y = Math.floor(Y - R); y <= Y + R; y++) for (let x = Math.floor(X - R); x <= X + R; x++) {
        const nx = (x + .5 - X) / R, ny = (y + .5 - Y) / R, q = nx * nx + ny * ny;
        if (q > 1) continue;
        const nz = Math.sqrt(1 - q), ax = nx * ct + ny * st, ay = -nx * st + ny * ct;   // undo the axial tilt
        const lat = Math.asin(-ay), lon = Math.atan2(ax, nz) + spin;
        const lo = ((Math.floor((lon / TAU + .5) * 360) % 360) + 360) % 360, la = Math.min(179, Math.floor((.5 - lat / Math.PI) * 180));
        const lit = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / ll), v = .12 + lit * .95;
        const deg = lat * 180 / Math.PI, lond = lo - 180;
        let col;
        if (Math.abs(deg) > 66 && (m[la * 360 + lo] || deg < -60)) col = ramp(ICE, v);
        else if (m[la * 360 + lo]) col = ramp((deg > 14 && deg < 34 && lond > -17 && lond < 60) || (deg < -18 && deg > -31 && lond > 118 && lond < 142) ? SAND : GREEN, v);
        else col = ramp(OCEAN, v * .92);
        // a little rim of atmosphere
        if (q > .86) for (let k = 0; k < 3; k++) col[k] = col[k] * .7 + AIR[k] * .3;
        const i = (y * 64 + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
      // the specular shine, fixed while the world turns under it
      t.e(X - 8, Y - 9, 3.2, 2.2, -.6, rgba('#eaf4f4', .55));
      // the meridian ring in front, and the pivots at the poles
      t.arc(X, Y, R + 2.6, -Math.PI / 2 - tilt, Math.PI / 2 - tilt, t.lg(X, Y - R, X + R, Y + R, ['#ffe9b0', '#e8c060', '#b88a34', '#7a5224']), 2);
      t.l([[X + Math.sin(tilt) * (R + 2.6) * -1 + .5, Y + Math.cos(tilt) * (R + 2.6)], [32, 47]], '#b88a34', 2.4);
      for (const s of [-1, 1]) t.o(X + s * st * (R + 2.6), Y - s * ct * (R + 2.6), 1.6, '#e8c060');
    },
    post(c, t) { t.pxs([24, 16, 25, 16, 23, 17], '#fff4e6'); }
  };

  /* the book: a plain warm cover with a sun on it. It hops, swings open, a small sun
     rises out of the pages, then it closes with a little bounce. */
  let BOOKTEX = null;
  function bookTex() {
    if (BOOKTEX) return BOOKTEX;
    const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); fn(c, T(c)); return cv; };
    const cover = mk(32, 44, (c, t) => {
      // a plain warm cover: dusk, one big sun on the horizon, a simple frame
      t.r(0, 0, 32, 44, '#8c4060');
      t.r(0, 0, 32, 14, '#6e3554');
      t.o(16, 27, 8, '#ffab3f'); t.o(15, 26, 6.5, '#ffd36b'); t.o(13, 24, 1.6, '#ffe9b0');
      t.r(0, 28, 32, 16, '#4b2a52'); t.r(0, 28, 32, 1, '#d96a5e');
      for (const [x, w] of [[6, 7], [19, 9]]) t.r(x, 32 + (x % 3), w, 1, '#6e3554');
      t.r(3, 3, 26, 1, '#d96a5e'); t.r(3, 40, 26, 1, '#d96a5e'); t.r(3, 3, 1, 38, '#d96a5e'); t.r(28, 3, 1, 38, '#d96a5e');
      t.r(0, 0, 1, 44, '#2a1838');
    });
    const inside = mk(32, 44, (c, t) => {
      t.r(0, 0, 32, 44, '#ffcf8a');
      for (let y = 3; y < 44; y += 7) for (let x = 3 + ((y / 7) % 2) * 4; x < 32; x += 8) { t.o(x, y, 1.6, '#d9a066'); t.r(x - .5, y - .5, 1, 1, '#ffe9b0'); }
      t.r(31, 0, 1, 44, '#b8693a');
    });
    const page = (left) => mk(31, 42, (c, t) => {
      t.r(0, 0, 31, 42, '#fff4e6');
      for (let y = left ? 12 : 5; y < 38; y += 3) t.r(left ? 4 : 3, y, (y * 7) % 5 ? 24 : 15, 1, '#c9b7a6');
      if (left) { t.o(15.5, 6, 2.4, '#ffab3f'); t.r(10, 9, 11, 1, '#d96a5e'); }
      else { t.r(3, 5, 4, 4, '#c44a3a'); t.r(4, 6, 2, 2, '#ffcf8a'); }
      t.r(left ? 30 : 0, 0, 1, 42, '#e9e1d4');
    });
    return (BOOKTEX = { cover, inside, pl: page(1), pr: page(0) });
  }
  // a flat leaf hinged at x, swung by angle a (0 = lying right, PI = lying left), drawn in columns so
  // the edge coming toward you grows a little: cheap perspective
  function leaf(c, tex, back, x, y, w, h, a, grow = 5) {
    c.imageSmoothingEnabled = false;
    const cs = Math.cos(a), n = Math.abs(w * cs), g = Math.sin(a) * grow, src = cs >= 0 ? tex : back;
    if (n < 1) { c.fillStyle = '#4b2a52'; c.fillRect(Math.round(x) - (cs < 0), y - g / 2, 1, h + g); return; }
    for (let j = 0; j < Math.ceil(n); j++) {
      const q = (j + .5) / n, u = Math.min(src.width - 1, Math.floor(q * src.width)), sx = cs >= 0 ? x + j : x - j - 1, e = g * q;
      c.drawImage(src, cs >= 0 ? u : src.width - 1 - u, 0, 1, src.height, sx, y - e / 2, 1, h + e);
    }
  }
  //            spine x, lift, cover angle (deg), squash x, squash y, pages in flight (deg), sun
  const BOOK = [[22, 0, 0, 1, 1], [22, 0, 0, 1.08, .86], [25, -6, 22, .95, 1.08], [30, -9, 70, 1, 1, [30]], [35, -6, 118, 1, 1, [70, 95]],
    [40, 2, 170, 1.06, .92, [130, 152], 1], [40, 2, 180, 1, 1, [], 2], [39, 0, 150, 1, 1, [168], 1], [34, -5, 95, 1, 1, [120]], [28, -4, 40, 1, 1],
    [22, 0, 0, 1.08, .88], [22, -2, 0, .97, 1.04]];
  D.book = {
    s: [80, 64], n: 12, o: { d: 4 },
    draw(c, t, f) {
      const [X, lift, deg, sx, sy, fly = [], sun = 0] = BOOK[f], tx = bookTex(), a = deg * Math.PI / 180, W = 32, H = 44, Y = 9 + lift, d = 3;
      // the shadow on the table stays put and shrinks as the book rises
      t.e(X + 17 * (1 + Math.cos(a)) / 2 + 1, 60, 18 + 15 * (1 - Math.cos(a)) / 2 + lift * .8, 2.4 + lift * .12, 0, '#2a1838');
      c.save(); c.translate(X + (deg > 90 ? 0 : W / 2), Y + H + d); c.scale(sx, sy); c.translate(-(X + (deg > 90 ? 0 : W / 2)), -(Y + H + d));
      // the back cover and the edge of the page block, on the right
      t.r(X + d, Y + d, W, H, '#2a1838');
      t.p([[X + W, Y + 1], [X + W + d - 1, Y + d], [X + W + d - 1, Y + H + d - 2], [X + W, Y + H - 1]], '#e9e1d4');
      t.p([[X + 1, Y + H], [X + W, Y + H], [X + W + d - 1, Y + H + d - 1], [X + d, Y + H + d - 1]], '#c9b7a6');
      for (let i = 1; i < d; i++) t.r(X + W + i - .5, Y + 2 + i, .6, H - 4, '#c9b7a6');
      // the open page on the right, and the stack on the left once the cover is down
      if (deg > 0) leaf(c, tx.pr, tx.pr, X, Y + 1, 31, H - 2, 0);
      if (deg >= 150) {
        t.r(X - W - 1, Y + d - 1, 2, H - 1, '#2a1838');
        leaf(c, tx.cover, tx.inside, X, Y - (deg - 150) / 30 * 0, W, H, a);
        t.p([[X - W + 1, Y + H], [X, Y + H], [X, Y + H + d - 1], [X - W + 1 - d + 1, Y + H + d - 1]], '#c9b7a6');
        leaf(c, tx.pr, tx.pl, X, Y + 1, 31, H - 2, a - .03);
      }
      // pages in flight
      for (const p of fly) leaf(c, tx.pr, tx.pl, X, Y + 1, 31, H - 2, p * Math.PI / 180, 4);
      // the front cover, unless it is already lying open
      if (deg < 150) leaf(c, tx.cover, tx.inside, X, Y, W, H, a, 6);
      // the spine and a ribbon
      t.r(X - 1, Y, 2, H + 1, '#3a2147');
      if (deg >= 150) { t.p([[X + 3, Y + H - 2], [X + 6, Y + H - 2], [X + 6, Y + H + 5], [X + 4.5, Y + H + 3.5], [X + 3, Y + H + 5]], '#c44a3a'); }
      c.restore();
      // a small sun rising over the pages like a horizon
      const top = Math.round(Y + H + d - (H + d - 1) * sy);  // the top edge after the squash
      if (sun === 1) t.clip(() => c.rect(0, 0, 80, top + 1), () => { t.halo(X, top + 1, 4, 6.5, '#ffab3f'); t.ball(X, top + 1, 4, ['#fff4e6', '#ffe9b0', '#ffab3f', '#f0561c']); });
      if (sun === 2) {
        const sy2 = Y - 1;
        t.halo(X, sy2, 4.5, 6.5, '#ff8a2a');
        for (let k = 0; k < 8; k++) { const b = k * TAU / 8 + .2; t.l([[X + Math.cos(b) * 7, sy2 + Math.sin(b) * 7], [X + Math.cos(b) * 9.5, sy2 + Math.sin(b) * 9.5]], k % 2 ? '#ffab3f' : '#ffd36b', 1); }
        t.ball(X, sy2, 4.6, ['#fff4e6', '#ffe9b0', '#ffab3f', '#f0561c']);
      }
    },
    post(c, t, f) {
      const [X, lift, deg, , , , sun] = BOOK[f], Y = 9 + lift;
      if (sun === 2) { twinkle(t, X - 16, Y - 2, 0); twinkle(t, X + 15, Y - 6, 1); t.px(X - 2, Y - 7, '#fff4e6'); }
      if (sun === 1 && f === 7) twinkle(t, X + 10, Y + 2, 0, '#ffe9b0', '#ffab3f');
      // puffs of dust where it leaves the table and lands
      const puff = (x0, x1) => { t.pxs([x0, 58, x0 - 1, 57, x0 - 3, 58, x1, 58, x1 + 1, 57, x1 + 3, 58], '#c9b7a6'); t.pxs([x0 - 2, 56, x1 + 2, 56], '#8a7068'); };
      if (f === 2) puff(X - 2, X + 37);
      if (f === 5) puff(X - 35, X + 37);
      if (f === 10) puff(X - 2, X + 37);
    }
  };
  /* ---------- more off the clock: the gym, travel, and a flag game ---------- */
  // a hard shadow slipped in under what is already drawn (one read, one write)
  function puddle(t, x, y, rx, ry, col) {
    const c = t.c, W = c.canvas.width, H = c.canvas.height, img = c.getImageData(0, 0, W, H), d = img.data, q = hex(col);
    for (let j = Math.max(0, Math.floor(y - ry)); j <= Math.min(H - 1, y + ry); j++) for (let i = Math.max(0, Math.floor(x - rx)); i <= Math.min(W - 1, x + rx); i++) {
      const u = (i + .5 - x) / rx, v = (j + .5 - y) / ry, k = (j * W + i) * 4;
      if (u * u + v * v <= 1 && !d[k + 3]) { d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; d[k + 3] = 255; }
    }
    c.putImageData(img, 0, 0);
  }

  //               lift, bend of the bar's ends, squash of the plates
  const LIFT = [[0, 0, 0], [0, 0, 1], [-7, 1, 0], [-11, 0, 0], [-6, -1, 0], [0, 0, 1]];
  D.barbell = {       // a barbell pulled up off the floor, held, and set back down
    s: [64, 64], n: 6, o: FLAT,
    draw(c, t, f) {
      const [lift, bend, sq] = LIFT[f], Y = 42 + lift, E = Y + bend;
      t.l([[2, E], [14, Y], [50, Y], [62, E]], '#7a7a96', 3, 'butt'); t.l([[2, E - 1], [14, Y - 1], [50, Y - 1], [62, E - 1]], '#b4b0c8', 1, 'butt');
      for (const s of [-1, 1]) {
        const at = (x, w) => (s < 0 ? x : 64 - x - w);
        t.r(at(6, 8), E - 16 + sq, 8, 33 - sq, '#8a2a22'); t.r(at(6, 8) + (s < 0 ? 0 : 2), E - 16 + sq, 6, 33 - sq, '#c44a3a');
        t.r(at(6, 8) + (s < 0 ? 1 : 3), E - 14 + sq, 2, 10, '#f0561c');
        corner(t, at(6, 8), E - 16 + sq, 1, 1, 1); corner(t, at(6, 8) + 7, E - 16 + sq, -1, 1, 1); corner(t, at(6, 8), E + 16, 1, -1, 1); corner(t, at(6, 8) + 7, E + 16, -1, -1, 1);
        t.r(at(14, 5), E - 11 + sq, 5, 23 - sq, '#2f3f86'); t.r(at(14, 5) + (s < 0 ? 0 : 1), E - 11 + sq, 4, 23 - sq, '#4a68b0');
        t.r(at(19, 3), Y - 4, 3, 8, '#4a4a66');
      }
    },
    post(c, t, f) {
      const [lift] = LIFT[f];
      puddle(t, 32, 60, 27 + lift, 2.4, '#2a1838');
      if (f === 5 || f === 1) t.pxs([3, 58, 2, 57, 0, 59, 60, 58, 61, 57, 63, 59], '#c9b7a6');
      if (f === 3) { twinkle(t, 31, 25, 1, '#fff4e6', '#ffd36b'); }
    }
  };

  // a dotted route along a smooth curve, from the start dot to the X, one dot every few pixels of road
  const ROUTE = (() => {
    const P = [[13, 45], [12, 20], [40, 52], [46, 27]], pts = [];
    let px = P[0][0], py = P[0][1], run = 0;
    for (let k = 1; k <= 400; k++) {
      const u = k / 400, v = 1 - u;
      const x = v * v * v * P[0][0] + 3 * v * v * u * P[1][0] + 3 * v * u * u * P[2][0] + u * u * u * P[3][0];
      const y = v * v * v * P[0][1] + 3 * v * v * u * P[1][1] + 3 * v * u * u * P[2][1] + u * u * u * P[3][1];
      run += Math.hypot(x - px, y - py); px = x; py = y;
      if (run >= 4) { run = 0; pts.push([Math.round(x - .5), Math.round(y - .5)]); }
    }
    return pts;
  })();
  const REACH = [.18, .42, .66, .9, 1, 1];
  D.travel = {        // a folded paper map: a dotted route draws itself across it to a red X
    s: [64, 64], n: 6, o: FLAT,
    draw(c, t, f) {
      // three panels, folded like an accordion: light, shade, light
      t.p([[5, 13], [23, 10], [23, 51], [5, 54]], '#fff4e6');
      t.p([[23, 10], [41, 13], [41, 54], [23, 51]], '#e9e1d4');
      t.p([[41, 13], [59, 10], [59, 51], [41, 54]], '#fff4e6');
      // a lake and a wood, nothing real
      t.e(50, 42, 5, 3.2, 0, '#7d9ed1'); t.e(49, 41, 3, 1.6, 0, '#b8d6ee');
      t.o(14, 21, 3.5, '#a8c44e'); t.o(18, 19, 2.6, '#a8c44e'); t.o(15, 20, 1.5, '#c8de78');
      // the fold creases
      t.l([[23, 10], [23, 51]], '#c9b7a6', 1, 'butt'); t.l([[41, 13], [41, 54]], '#c9b7a6', 1, 'butt');
    },
    post(c, t, f) {
      puddle(t, 32, 56, 27, 2, '#2a1838');
      // the start
      t.r(11, 43, 4, 4, '#3a1c1f'); t.r(12, 44, 2, 2, '#2f3f86');
      // the route, dot by dot, up to how far it has got this frame
      const end = Math.round(REACH[f] * (ROUTE.length - 1));
      ROUTE.forEach(([x, y], k) => { if (k <= end) t.r(x, y, 2, 2, '#c44a3a'); });
      // the X, pulsing once the route arrives
      const big = f === 4, [x, y] = [48, 24];
      const X = big
        ? ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##']
        : ['#...#', '##.##', '.###.', '##.##', '#...#'];
      const o = (X.length - 1) / 2;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) t.map(x - o + dx, y - o + dy, X, { '#': '#3a1c1f' });
      t.map(x - o, y - o, X, { '#': f >= 4 ? '#f0561c' : '#c44a3a' });
      if (f === 5) for (const [dx, dy] of [[0, -7], [6, -4], [-6, -4], [7, 2], [-7, 2]]) t.px(x + dx, y + dy, '#ffd36b');
    }
  };

  // a laptop, typing: a few lines of code as coloured bars, a cursor, and a </> rising off it
  const CODE = [[0, 9, '#f58bbd'], [0, 6, '#7d9ed1'], [3, 14, '#a8c44e'], [3, 9, '#ffd36b'], [6, 11, '#7d9ed1'], [3, 6, '#f58bbd']];
  const TAG = ['..#....#.#..', '.#....#...#.', '#.....#....#', '.#...#....#.', '..#..#...#..'];
  D.coding = {
    s: [64, 64], n: 6, o: FLAT,
    draw(c, t, f) {
      // lid
      t.r(11, 12, 42, 33, '#2e2a40'); t.r(11, 12, 41, 1, '#4a4a66'); t.r(11, 12, 1, 32, '#4a4a66');
      t.r(14, 15, 36, 27, '#1c1736');
      // base
      t.p([[8, 45], [56, 45], [61, 52], [3, 52]], '#b4b0c8'); t.r(8, 45, 48, 1, '#e9e1d4');
      t.r(3, 52, 58, 3, '#7a7a96'); t.r(26, 47, 12, 2, '#7a7a96');
    },
    post(c, t, f) {
      puddle(t, 32, 57, 28, 2, '#2a1838');
      // lines of code; the last one is being typed
      const typed = [2, 3, 4, 5, 6, 6][f];
      CODE.forEach(([ind, w, col], j) => t.r(17 + ind * 2, 18 + j * 4, j === 5 ? typed : w, 2, col));
      if (f !== 1 && f !== 3) t.r(17 + 6 + typed + 1, 37, 2, 3, '#fff4e6');
      // the </> floating up off the screen
      const Y = [-1, 6, 4, 2, 1, 0][f];
      if (Y >= 0) { t.map(45, Y + 1, TAG, { '#': '#3a1c1f' }); t.map(44, Y, TAG, { '#': f === 5 ? '#ffab3f' : '#ff8a2a' }); }
    }
  };

  /* flags, accurate but simple, filled into a box of w x h */
  const FC = { red: '#d0312d', white: '#fff4e6', blue: '#1f4fa0', navy: '#1c2f6e', green: '#1f8a4a', black: '#2a2224', gold: '#ffcc33', saffron: '#ff9933', sky: '#74acdf', sun: '#f2b31b', ybr: '#fedf3a', gbr: '#1f9a4a', bbr: '#203f8f', gr: '#1f5fae', se: '#1f63a8', sey: '#fecc02', mx: '#1f7a45', mxr: '#c8303a', brown: '#8a4a2e' };
  const LEAF_B = ['.....#.....', '....###....', '.#.#####.#.', '.#########.', '..#######..', '#.#######.#', '###########', '.#########.', '...#####...', '.....#.....', '.....#.....'];
  const LEAF_S = ['...#...', '.#.#.#.', '.#####.', '#######', '.#####.', '...#...', '...#...'];
  function flag(t, code, x, y, w, h) {
    const R = (a, b, cw, ch, col) => t.r(x + a, y + b, cw, ch, col);
    const V = (cols) => { const n = cols.length; cols.forEach((col, i) => { const a = Math.round(i * w / n), b = Math.round((i + 1) * w / n); R(a, 0, b - a, h, col); }); };
    const Hz = (cols) => { const n = cols.length; cols.forEach((col, i) => { const a = Math.round(i * h / n), b = Math.round((i + 1) * h / n); R(0, a, w, b - a, col); }); };
    const cx = x + w / 2, cy = y + h / 2, big = h >= 20;
    switch (code) {
      case 'ca': { const s = Math.round(w / 4); R(0, 0, w, h, FC.white); R(0, 0, s, h, FC.red); R(w - s, 0, s, h, FC.red); const L = big ? LEAF_B : LEAF_S; t.map(Math.round(cx - L[0].length / 2), Math.round(cy - L.length / 2), L, { '#': FC.red }); break; }
      case 'in': { Hz([FC.saffron, FC.white, FC.green]); const r = Math.max(2, Math.round(h * .14)); for (let a = 0; a < 24; a++) t.px(cx + Math.cos(a * TAU / 24) * r - .5, cy + Math.sin(a * TAU / 24) * r - .5, FC.navy); t.px(cx - .5, cy - .5, FC.navy); break; }
      case 'jp': { R(0, 0, w, h, FC.white); t.o(cx, cy, h * .3, FC.red); break; }
      case 'br': { R(0, 0, w, h, FC.gbr); const m = Math.max(2, Math.round(h * .12)); t.p([[x + m, cy], [cx, y + m * .7], [x + w - m, cy], [cx, y + h - m * .7]], FC.ybr); t.o(cx, cy, h * .24, FC.bbr); t.l([[cx - h * .22, cy - 1], [cx + h * .23, cy + 1.5]], FC.white, 1); break; }
      case 'it': V([FC.gbr, FC.white, FC.red]); break;
      case 'de': Hz([FC.black, FC.red, FC.gold]); break;
      case 'fr': V([FC.blue, FC.white, FC.red]); break;
      case 'ng': V([FC.green, FC.white, FC.green]); break;
      case 'mx': { V([FC.mx, FC.white, FC.mxr]); const s = big ? 1 : .6; t.e(cx, cy - s, 3 * s, 2.4 * s, 0, FC.brown); t.arc(cx, cy, 4 * s, .3, Math.PI - .3, FC.mx, 1); break; }
      case 'se': { R(0, 0, w, h, FC.se); const vx = Math.round(w * 5 / 16), vw = Math.max(2, Math.round(w * 2 / 16)), hy = Math.round(h * 4 / 10), hh = Math.max(2, Math.round(h * 2 / 10)); R(vx, 0, vw, h, FC.sey); R(0, hy, w, hh, FC.sey); break; }
      case 'ar': { Hz([FC.sky, FC.white, FC.sky]); const r = big ? 2.6 : 1.6; t.o(cx, cy, r + (big ? 1.4 : .9), FC.sun); t.o(cx, cy, r * .7, '#e8a30b'); break; }
      case 'gr': {
        for (let k = 0; k < 9; k++) { const a = Math.round(k * h / 9), b = Math.round((k + 1) * h / 9); R(0, a, w, b - a, k % 2 ? FC.white : FC.gr); }
        const cs = Math.round(5 * h / 9), bw = Math.max(1, Math.round(h / 9)); R(0, 0, cs, cs, FC.gr);
        R(Math.round((cs - bw) / 2), 0, bw, cs, FC.white); R(0, Math.round(2 * h / 9), cs, Math.round(3 * h / 9) - Math.round(2 * h / 9), FC.white); break;
      }
    }
  }
  const FLAGS = ['ca', 'in', 'jp', 'br', 'it', 'de', 'fr', 'ng', 'mx', 'se', 'ar', 'gr'];
  for (const code of FLAGS) D['flag-' + code] = {
    s: [40, 28], n: 1, o: { flat: 1, ol: 0 },
    draw(c, t) { t.r(0, 0, 40, 28, INK); flag(t, code, 1, 1, 38, 26); }
  };
  const GAME = ['ca', 'jp', 'in', 'br', 'it', 'de', 'se', 'fr'];
  D.flags = {         // guess the flag: a stack of flag cards flipping through, with a question badge
    s: [64, 64], n: 8, o: { flat: 1, ol: 0 },
    draw(c, t, f) {
      const card = (x, y, code) => { t.r(x, y, 40, 28, INK); flag(t, code, x + 1, y + 1, 38, 26); };
      t.r(18, 15, 40, 28, INK); t.r(19, 16, 38, 26, '#c9b7a6'); t.r(19, 16, 38, 2, '#e9e1d4');
      card(11, 22, GAME[(f + 1) % 8]);
      const lift = f % 2 ? 0 : 1;
      card(4, 31 - lift, GAME[f]);
      t.r(5, 59 - lift, 38, 2, '#2a1838');
      // the badge
      t.o(53, 13, 8.5, INK); t.o(53, 13, 7.5, '#ff8a2a'); t.o(52, 12, 6, '#ffab3f');
      t.map(50, 8, ['.###.', '#...#', '...#.', '..#..', '..#..', '.....', '..#..'].map((r) => r), { '#': '#fff4e6' });
      t.map(51, 8, ['.#..', '....', '..#.', '.#..', '.#..', '....', '.#..'], { '#': '#fff4e6' });
    }
  };

  /* fx-06: the portrait beside "Hey, I'm Alen.": his own pixel portrait (he made the picture; cut out here, a little warmer
     and friendlier, his skin a touch deeper as he asked) at golden hour, a low sun behind him. Messy wavy hair, thick brows,
     the thin split moustache and goatee, gold hoops, a black ribbed sweater, in a small gold-rimmed window.
     0-3 idle (a glint runs round the hoops, a star twinkles); 4-7 hello: brows up, then one blink. */
  D['fx06-hey'] = {
    s: [100, 100], n: 8, o: { edge: false },
    draw() {},
    post(c, t, f) {
      const ph = f & 3;
      const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
      const K = {A:'#f7e09c',B:'#ffc46b',C:'#fda64b',D:'#e9a06a',E:'#ffa03b',F:'#e08a4b',G:'#ff864f',H:'#dd873c',I:'#dd873b',J:'#dd863b',K:'#dd873a',L:'#dd833a',M:'#dd753c',N:'#dd6d3b',O:'#b17f52',P:'#da694c',Q:'#cc5738',R:'#b15c5b',S:'#a14e39',T:'#8f4059',U:'#783c32',V:'#6e3554',W:'#6e382e',X:'#6e2c23',Y:'#643530',Z:'#532e2f',a:'#512a29',b:'#4b2a52',c:'#482c34',d:'#4b2526',e:'#3a2147',f:'#3a1e22',g:'#391d20',h:'#362229',i:'#352028',j:'#342028',k:'#341f28',l:'#351b1f',m:'#2a1838',n:'#311c24',o:'#2d1619',p:'#26141a',q:'#231016',r:'#200e14',s:'#1e0d13',t:'#1d0d13',u:'#1d0c12',v:'#170a0d'};
      // run-length rows of the 96x96 picture: a count before a letter repeats it
      const paint = (s, y0) => {
        let x = 0, y = y0, n = '';
        for (const ch of s) {
          if (ch >= '0' && ch <= '9') { n += ch; continue; }
          for (let k = +n || 1; k > 0; k--) {
            if (x >= 1 && x <= 94 && y >= 1 && y <= 94) R(x + 1, y + 1, 1, 1, K[ch]);
            if (++x === 96) { x = 0; y++; }
          }
          n = '';
        }
      };
      // the window: hard shadow, ink edge, gold rim (lit top and left)
      R(2, 98, 98, 2, '#1e0e14'); R(98, 2, 2, 98, '#1e0e14');
      R(0, 0, 98, 98, '#3a1c1f'); R(1, 1, 96, 96, '#d9a066'); R(2, 96, 95, 1, '#b8693a'); R(96, 2, 1, 95, '#b8693a');
      paint('137mOq10muussrq77mOr8mrrt3mqdgu74mOo5mp3qp7mrZYrq71mOZs3mqurssuruq6mqYYZqg68mOUWtmmuZWYY3as3usupmmsUYtq68mOaYfsp3SUT3YZZf3oqtmtTWtq64mO3XurglpaWUSSWYZa3lopfoumuTYtq63mO6uqoofZSSTYYZ3dZaoofovtZgsr3mrrq57mOda3YW3YW3SWYoopssqdZf3ouaouqmppfqppq54mOullold3WYYWYSTrr4surudfqougostqfp4mio53mDsuulWWYdgdYYSoqoUWWYYZrssooquosuffqrtv3mht47mOrrqsuus3WYlla3YoqST3W4Ydusorsl3urppors3mq49mOoopSSWW3ldYYoqoRSTSl4uYYdusoqsuZZYZYSWZtqmr23mememememememememememememOvqSZSSYWo4loroSSTRSr6ufYlupsqaZ5YUdhqmumemememememememememem25eOuSSZSSdWllooruoZYYWSSrp3oqsurZdstrdagsrrlZYWYnvs46eOfSWZSSqal3olld4YRqqf4lusuoYuslglrtsrpdaUWdtqg43eOsqSSogSSuqolul3YddaYlYaad3olqsrYYtlqulddZZpudYYoprqqt39eOSSZdooSSUuola3Y5dSYYrusuusoluuaZusu4lfZZTTpWYqcZZir38eOSS3dSSlWWuq7dYSSluf3doourosddusoYZ3YZWTTUrocqreeqr37eOZ3dadadZWYuussrooYYSofZ3drtsquordoudZZlqrqWWYYopqqchreeq36eOU3daadaarYWqrrtspdZaZqWZddruususoodudZar4uYWYYopqppcr38eDsdaaoaaSYarq3adssuusraYSYZYuus3uqgpsaa3us3uWUaapYYrnq36eOuqadordaSTSqoWaadsoossdYYfSWW3uqlouofuul3u3o3uWYadcYYqnp35eOYduqraaqUUuooUYYuoouq3YooWYpuqdQQNSloloqsoouusosuYYsaacYYohs34eOZSYlaafUUZsooWYYuqvqaZYporZYsSQNNLHLLOOFMNQSolssqaYZraafYYuphnr16ebebebebebebebebebOZSYaauWWauooaUUvuulaaqoqsaYsQNNIHII4KIKNNQSQusUYdtaZYZYprqctbebebebebebebe19bOuoaapsZaau3oYUWW3luoorgdlvNNLIKKH4K3INNQSvrUWusddYpfcrvbu35bOususfaaosroaa4U3ourggs3NLILL4NI3HMNNrqWUautaaYqqZZpbr34bOuguuos4assoddlZddousQgq3NJHKLKJHKILLHHINruaaYuudaducpnZc35bOqaquooruf3auso4douQQqqSNNKIJL3NLKKIJHIHMupaduuoadushZqZc35bOZfuddososusuussoddlsuSqu3NJ5IKJM4NJIIMuqalusadluufYrpc35bOYuaadsllo3uouurusvNNggNNLJIHKLKL4KJJHJIKNvpfouqaduupZZboh35bOYuaouaao3uouuQ5NLILKIHSMZSaSaKI4KIIKMNNvlouSauuqhZnbpp36bOossqaauusoouNNIKLU3aZaaUaWUaSdUK3IKILHIK3NuovSruopZZqbpu36bOsoqaduu3ousLHLSadd3o3fZYSdSdM3IHIHIUSLH3NruuqqlpcZt40bOporvuopoouNLLSZQ3LSuquuadUdoQMN3IJWSZaaUL3NSusuocnZZX39bOurou4orQ3KYMLN4SXXUuqpa3NJJHHZSfWdlflffZNQuusoZcZZo19bVbVbVbVbVbVbVbVbVbVbVSo3uoosN3K3NSNLLgLNQ5SNNLJLNNSXprutrqofQPuussZZpqVbVbVbVbVbVbVbVbVb23VSuuquporJ3KNQSo7vQ4SNHHJNQ3S3XNSQQfdPusp3r42VOs4LuorL3KNovaOgvvoOlvQ3SLIHJ3SXSMLMSS3NfPsuocrs42VOLLSLLQsQL3KNNSQNqddgAAOuMQNLJHH4S4vgNSQNSPuscqDt42VOLQSSHLrN4KINQQ6NQQM3NLHHJ3S7vXXQPuspcq3D39VDDOLQNQXJuJKIKIIHMNQQ3NQNNQN4L3HQSDdvdvOvvSQPuucu6D36V3DOLQLQSSqJ3K4IHJ3M4NLJ4LHHLQ3NUaDDRvvSPuoop7D34V4DOLNNQQHlH4IHIIH5I4H5LHHL7NQSSQNausq9D33V5DSLNQQHSHII3KIIK5I5H3L3HLNMLL6QNNdrMr9D32V6DSLMQQLN4IJK4IHHII4H4L3HLN6LJLKJNdsNu10D30V7DSECCQQNC3I4KI3H4IHH4L4HQL3KI4KINvSQt11D14VTVTVTVTVTVTVTV9DSCQCCNC3I3KIKIHHIKKIHHNL5HLQLK4IK3INrSNtB11DVTVTVTVTVTVTV13T11DFECCNHIKIK9IKKHQ5HFHJNQK6IKLPuQNsBB11D25T10DSASELgCIIKK6IHIKKIJHJ3LHLHLMQKIH3IKLNPXNr4B10D24T11DSEuvsuH5IKK6IKKIN3vNMMLQNSKK4IKNNqNNq4B11D23T10DBBOEEusGIIKKIIKK6IKIQ3NSQQvvXMKKIHIJMNNoPq6B10D22T10D4BSvrsQKIK10IHKIJK3N3SNM6IKNNPqEv7B10D20T10D7BSpu5IK6IJSQMWSUUWSYNNK5IK3NSESAr7B10D19T10D8BSsH8IHYSaUZUUaZaYWdaaUQ4IJNNPuquCu7B10D19T9D9BSuN3IKIIKKNSZSJLLM3LWYQHWadSKIHMNNPu3Eu8B9D18T9D11BSsM3IKIKIZdSv3X4QLLQQNMUYWKL3NSqUUp10B9D17T9D11BSQsJIIKIKIMWQKLPPUS7QrXdaLLNNPp14B9D9TRTRTRTR10D11BSLoMJ3IKKJJKJL4PUQQSUXXvSYUM3Noo14B10DRTRTRT9R9D12BSLQrMKI7KLL8PQQNNS4NSt16B9D15R9D12BSKLQuNJ8KMM9P6NPSq16B9D14R9D13BSKKNNqH6KIKNSS7P7Ngo18B9D13R9D13BSKKJNSr6KIKHNalqqtfS7NgU19B9D13R9D13BS3KJNlUN4KIIHHNUZfW8NXo20B9D13R8D13BSq3KINNrNNL4KI3K10Nds22B8D13R8D11BSssSKKIKJNNrQN8KLKKI5NQrU22B8D12R9D8BquvnquMJ3KJJNNuZSKL5KIKILJ3NsqvS22B9D11R9D7BQrnkpurLJJ3KIKNNrpUQKQHSJQQJLLNQqXQs3u20B9D6RPRPRP9D6BusdkptuuKKJJ4K3NqsZaSWSYQUNWSYr3Qusppsto17B9DPRPR7P9D5BunckkuudXKI6KJ3NSsudaYadUaUqq4Qruqnhpp3u14B9D11P9DBBOtthcckpuuQQHHJ4KIIJ3NQQuusuustu3Q3Ndrsrp3ctussS11B9D11P9DtrustchppkruQNNJKKI5K4N3QSQ3S3Q4NXXou4notqqvuu9B9D11P7Ddatrlrupp3kntsNNJJ7KL4N9Q5NSQdrrnnccuncourvsu7B8D11P6Dprthccttr3kpptuUMJJ3K4IJL5N6Q6N3Qou3pios4cuus3p3B9D11P4Dssrd4cnquikppnksXLJKIK3IKKJK5N5Q7N3QXuo4pu7csuuqrq9D11PDagduu5cikpt3pkknruSHJK4IKIJJ7N3Q7N3QXunnkknt3k7cuutdgd6D11Pq3u5ckikchtt3kppntrHJJK3IKIJIJ17NQQXu4pitjij3k7cuut6D5PDPDPtqu7c4kccttjnppkknusHH8IJ18NQXsnnkppt3kjj3k8cutu3DPDPDP3DYsu6ci5kcchttpnkknpnss3K4HIHH10NL7NQqtp3kntkk6ihi8cqt10Du6ckkjkjjkiicctsn3kpnknusKJHH3IJIM8NLL7NStk3pnntk4ihh4i8cqtr6Dus6cikjikj3ijcchrsnopkjnpnsrQJ3H4J6NM3L7Nrsnknkpusik4ih3ijcchk6cq5Ds5c3k5ik4ihcchrsq3kpknktsLMHH4JM5N3L4NJLHrskp3knriik3ih4ijjcjkk6cuq3Dtccn6kjkikik4ihchkutkkppkkponttS3HJIJ4N4LNNJJLLrunkkpokupk11ijchjiictp3cpqDD3cup4kikjhhkk4ijcjikuuppkkppnkpnrrs5C3G8Couukpnknpts3k10ijkk3icush3crqD3cktp3kiikchkjj3kjckppnutnkkqnkkpknstqrqqC3G6Cqpvqqnnpnkpuq3kik8i3k3ihtui3cnuD3ckpr5kj5kikiichppjpupopokkpokjnnpruupSQS5Oqtupkpnkppotr4knpph12iksti4cqUcc3kupkkii3kjk6icpp3ktut3kp3kpkkppkt3ut5ukkpkjnkkqtu3kjknpph11ijqsph5cuc5ktnkk4ij7ik3pikkputkpnkkp3kpnkpnkknqkpnpknpknpnpuqnkj3inpr3i4kik3ijurkk5cun5kttnkikq10i3p4knsut3kpnnkpnkpnkknpkqikpinpkruup4kiijnpt3ikjjik4iktrnkctnccsnpp4ktukkjqk5ikiki3pkii4ktstspnkkpikpnikkqkpknpikpqtunkjk3ikknppkiikiik3ikjitsnkkti3ckppkjkitskkisrkkik4ik4piikkjkkjtsttsppikqnkiipk3pststtnkkjkj3ijknppk5ih4ikiuqkknsi3cknppiikstpkjnrokjk3ik5p3kjikj4ktst4sqppqrqrsttssrkijj4ikiin3pkk3ijp6iupkkqqkkcckkppkikkrtkkjrrkjj3ik5pkkijk3jkkjjkjpstt4sustkkj4k6ikijkn3pkjjiikpihiikkspiptnkkcc3kppkkiqs3ksrk3ikik5p3kikkj8kj5kjiki6kjii3k3ikkn3pkki3kpiihkkpspkrt3kcc', 0);
      if (f === 4 || f === 5) paint('18bOYuaadsllo3uouQ5NLILKIHSMZSLKL6KIIKMNNvlouSaduupZZboh35bOYuaouaao3uouuNIKLU3aZaaUaWUaaSaKI3KILHIK3NuovSauuqhZnbpp36bOossqaauusoouNHLSadd3o3fZYSdSdUK4IHIUSLH3NruuruopZZqbpu36bOsoqaduu3ousLLSZQ3LSuquuadUdSdM3IHJWSZaaUL3NSuqqlpcZt40bOporvuopoouNLKYMLN4SXXUuqpaoQMN3IZSfWdlflffZNQsuocnZZX39bOurou4orQ3K3NSNLLgLNQ4S3NJJHHNSXprutrqofQPuusoZcZZo19bVbVbVbVbVbVbVbVbVbVbVSo3uoosN3KNQSo7vQ4SNNLJLN3S3XNSQQfdPuussZZpqVbVbVbVbVbVbVbVbVb23VSuuquporJ3KNQSo7vQ4SNHHJNQ3S3XNSQQfdPusp3r21V', 32);
      if (f === 6) paint('20bOurou4orQ3KYMLN4SXXUuqpa3NJJHHZSfWdlflffZNQuusoZcZZo19bVbVbVbVbVbVbVbVbVbVbVSo3uoosN3KNNMNQQ3NQNNQNSSNNLJLNNSXprutrqofQPuussZZpqVbVbVbVbVbVbVbVbVb23VSuuquporJ3KNQMNQQ3NQNNQNSSNHHJNQ3S3XNSQQfdPusp3r42VOs4LuorL3KNoMNQQ3NQNNQNSSLIHJ3SXSMLMSS3NfPsuocrs42VOLLSLLQsQL3KNNS10vMQNLJHH4SLQ4SQNNSPuscqDt42VOLQSSHLrN4KINQQ6NQQM3NLHHJ3SvLQ4SQNNPuspcq3D39VDDOLQNQXJuJKIKIIHMNQQ3NQNNQN4L3HQSDLQ4SQNNPuucu6D36V3DOLQLQSSqJ3K4IHJ3M4NLJ4LHHLQNN8vSPuoop7D34V4DOLNNQQHlH4IHIIH5I4H5LHHL7NQSSQNausq9D16V', 37);
      twinkle(t, 86, 12, 0, '#ffe9b0', ph === 1 || ph === 2 ? '#e98a6a' : '#3a2147');
      // a glint runs down the left hoop, then winks on the right one
      if (f < 4) { const g = [[25, 53], [26, 54], [27, 54], [69, 58]][ph]; t.px(g[0], g[1], '#ffe9b0'); }
      t.cut(0, 0); t.cut(97, 0); t.cut(0, 97);
    }
  };

  /* fx-08: the Say hi room. A postage stamp with its postmark (thumped on when the address is copied),
     an uncorked bottle the note slid out of, and a wax seal with a small sun pressed in it (whole, then cracked). */
  // fill pixels one by one from a test, so round shapes stay crisp after the snap
  const pxfill = (t, x0, y0, w, h, fn) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const k = fn(x, y); if (k) t.px(x, y, k); } };
  D.stamp = {
    s: [42, 30], n: 1, o: { edge: false },
    draw() {},
    post(c, t) {
      const sx = 16, sy = 2, w = 24, h = 26;
      t.r(sx + 1, sy + 1, w, h, '#c9b7a6');                                   // its hard shadow on the paper
      t.r(sx, sy, w, h, '#fff4e6');
      for (let i = 1; i < w; i += 2) { t.cut(sx + i, sy); t.cut(sx + i, sy + h - 1); t.cut(sx + i + 1, sy + h); }   // perforations
      for (let j = 1; j < h; j += 2) { t.cut(sx, sy + j); t.cut(sx + w - 1, sy + j); t.cut(sx + w, sy + j + 1); }
      t.r(sx + 3, sy + 3, w - 6, h - 6, '#d96a5e');                           // the printed frame
      const px = sx + 4, py = sy + 4, pw = w - 8, ph = h - 8;                // a small sunset, the beach again
      t.r(px, py, pw, 5, '#e98a6a'); t.r(px, py + 5, pw, 4, '#f2b06b'); t.r(px, py + 9, pw, 2, '#ffcf8a');
      pxfill(t, px, py, pw, 11, (x, y) => { const d = Math.hypot(x + .5 - (px + pw / 2), y + .5 - (py + 11)); return d < 3 ? '#fff4e6' : d < 5.2 ? '#ffe9b0' : null; });
      t.r(px, py + 11, pw, ph - 11, '#2f3f86'); t.r(px, py + 11, pw, 1, '#4a68b0');
      t.r(px + 5, py + 12, 6, 1, '#ffcf8a'); t.r(px + 6, py + 14, 4, 1, '#f2b06b'); t.r(px + 7, py + 16, 2, 1, '#d96a5e');
      t.r(px + 1, py + 2, 2, 1, '#fff4e6'); t.r(px + 12, py + 1, 3, 1, '#ffcf8a');   // two wisps of cloud
      // the postmark: a ring with two date bars, overlapping the stamp's edge, inked a little unevenly
      const ink = '#6e3554', cx = 14, cy = 15, r = 8.2;
      pxfill(t, 0, 0, 26, 30, (x, y) => { const d = Math.hypot(x + .5 - cx, y + .5 - cy); return Math.abs(d - r) < .6 && (x * 7 + y * 3) % 13 ? ink : null; });
      pxfill(t, 0, 0, 26, 30, (x, y) => { const d = Math.hypot(x + .5 - cx, y + .5 - cy); return Math.abs(d - 5.4) < .5 && (x + y) % 3 ? ink : null; });
      t.r(cx - 2, cy, 5, 1, ink);
    }
  };
  D['bottle-open'] = {
    s: [54, 28], n: 3, o: FLAT,
    draw(c, t) {
      t.at(23, 14, -.12, 1.45, () => {
        t.rr(-13, -5.5, 19, 11, 5, '#1f5a62');
        t.rr(-13, -5.5, 19, 7, 4, '#2f8a84');
        t.p([[5, -4.5], [10, -2.8], [10, 2.8], [5, 4.5]], '#1f5a62');
        t.r(10, -3, 3, 6, '#2f8a84'); t.r(12, -2, 1.5, 4, '#173a44');    // the open mouth
        t.r(-11, -3.8, 14, 1.4, '#5fb8a0');
      });
      t.rr(42, 17, 8, 6, 2, '#b8693a'); t.r(42, 17, 7, 2, '#d9a066');      // the cork, popped out beside it
    },
    post(c, t, f) {
      t.pxs([8, 10, 9, 10, 10, 10, 35, 12], '#a8e0c4');
      if (f) { const x = [0, 12, 25][f]; t.pxs([x, 9, x + 1, 8, x + 1, 9, x + 2, 8, x + 2, 7, x + 3, 7], '#eaf4f4'); }
    }
  };
  D.seal = {
    s: [18, 18], n: 2, o: { edge: false },
    draw() {},
    post(c, t, f) {
      const C = 8.5, R = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.floor(C + 3.9 * Math.cos(i * Math.PI / 4)), Math.floor(C + 3.9 * Math.sin(i * Math.PI / 4))]);
      const blob = (x, y) => { const a = x + .5, b = y + .5; return Math.hypot(a - C, b - C) < 7 || Math.hypot(a - 14.6, b - 13.2) < 1.6 || Math.hypot(a - 2.6, b - 5) < 1.3; };
      const col = (x, y) => {
        if (!blob(x, y)) return null;
        const a = x + .5 - C, b = y + .5 - C, d = Math.hypot(a, b);
        if (d < 2) return '#8a2a22';                                       // the sun, pressed in
        if (R.some(([u, v]) => u === x && v === y)) return '#8a2a22';      // eight rays
        if (!blob(x + 1, y + 1)) return '#8a2a22';                         // the far edge in shade
        if (!blob(x - 1, y - 1)) return '#f0561c';                         // the edge toward the light
        return '#c44a3a';
      };
      if (!f) { pxfill(t, 0, 0, 17, 17, col); return; }
      // cracked when the scroll opens: the right half slips one pixel down and out along a jagged line
      const crack = (x, y) => x - 8 - [0, 1, 0, -1][y & 3];
      pxfill(t, 0, 0, 17, 17, (x, y) => (crack(x, y) < 0 ? col(x, y) : null));
      pxfill(t, 1, 1, 17, 17, (x, y) => (crack(x - 1, y - 1) > 0 ? col(x - 1, y - 1) : null));
    }
  };
  /* fx-09: small idles for the language marks in the strip above the night shore.
     Frame 0 of each is the plain mark (the same pixels as lang-*); the other frames are one short gesture each,
     played now and then by fx09Idles() in js/site.js. The About room keeps using the plain lang-* marks. */
  {
    const rustCog = (c, t, f) => {   // the ring of teeth turns by a third of a tooth per frame; the R stays upright
      const off = f * TAU / 42;
      for (let k = 0; k < 14; k++) {
        const a = k * TAU / 14 + off, u = ((a / TAU) * 14) % 14;
        t.at(20, 20, a, 0, () => t.r(-2.2, -18, 4.4, 6, u > 4.5 && u < 10.5 ? '#8a2a22' : '#c44a3a'));
      }
      t.o(20, 20, 14.5, '#8a2a22'); t.o(19, 19, 14, '#c44a3a'); t.o(20, 20, 11, '#3a1c1f');
    };
    D['fx09-lang-rust'] = { s: [40, 40], n: 3, o: FLAT, draw: rustCog,
      post(c, t, f) {
        glyph(t, 13, 13, ['##########.', '###########', '###.....###', '###.....###', '##########.', '#########..', '###...###..', '###....###.', '###.....###', '###.....###'], '#fff4e6');
        for (const k of [0, 3, 6, 9, 12]) { const a = k * TAU / 14 - Math.PI / 2 + f * TAU / 42; t.px(20 + Math.cos(a) * 16.5, 20 + Math.sin(a) * 16.5, '#f0561c'); }
      } };
    D['fx09-lang-python'] = { s: [40, 40], n: 6, o: FLAT, draw: (c, t) => D['lang-python'].draw(c, t),
      post(c, t, f) {   // 1: both blink; 2-3: the blue one flicks its tongue; 4-5: then the yellow one
        if (f === 1) { t.r(15, 6, 2, 1, '#fff4e6'); t.r(23, 33, 2, 1, '#fff4e6'); return; }
        t.r(15, 5, 2, 2, '#fff4e6'); t.r(23, 33, 2, 2, '#fff4e6');
        const tongue = (x, y, s, fork) => { t.px(x, y, '#c44a3a'); t.px(x - s, y, '#c44a3a'); if (fork) { t.px(x - 2 * s, y - 1, '#f0561c'); t.px(x - 2 * s, y + 1, '#f0561c'); } };
        if (f === 2 || f === 3) tongue(11, 8, 1, f === 3);
        if (f === 4 || f === 5) tongue(28, 31, -1, f === 5);
      } };
    D['fx09-lang-ts'] = { s: [40, 40], n: 3, o: FLAT, draw: (c, t) => D['lang-ts'].draw(c, t),
      post(c, t, f) {   // the mark types itself again: an empty line with a caret, then T, then TS
        if (f !== 1) glyph(t, 17, 24, TS_T, '#fff4e6');
        if (f === 0) glyph(t, 27, 24, TS_S, '#fff4e6');
        if (f) t.r(f === 1 ? 17 : 26, 24, 1, 9, '#b8d6ee');
      } };
    D['fx09-lang-kotlin'] = { s: [40, 40], n: 5, o: FLAT, draw: (c, t) => D['lang-kotlin'].draw(c, t),
      post(c, t, f) {   // a sheen slides across from the lit corner, one diagonal step per frame
        if (!f) return;
        const img = c.getImageData(0, 0, 40, 40), d = img.data, b = 4 + f * 14, L = [255, 244, 230];
        for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
          const i = (y * 40 + x) * 4, k = x + y - b;
          if (!d[i + 3] || d[i] + d[i + 1] + d[i + 2] < 160 || k < -2 || k > 2) continue;
          const m = k === 0 ? .55 : Math.abs(k) === 1 ? .3 : .12;
          for (let j = 0; j < 3; j++) d[i + j] = Math.round(d[i + j] + (L[j] - d[i + j]) * m);
        }
        c.putImageData(img, 0, 0);
      } };
    D['fx09-lang-go'] = { s: [40, 40], n: 3, o: FLAT,
      draw(c, t, f) {   // a little dash: the letters lean in a pixel or two and the speed lines stretch behind
        const dx = f;
        for (const [x, y, col] of [[8, 15, '#2e8fb0'], [7, 14, '#5ec8e5']]) { t.map(x + dx, y, lean(GO_G), { '#': col }); t.map(x + 14 + dx, y, lean(GO_O), { '#': col }); }
        for (const [y, x, w] of [[16, 1, 6], [20, 2, 5], [24, 1, 5]]) t.r(Math.max(0, x - dx), y, w + dx + Math.min(dx, x), 2, '#5ec8e5');
      },
      post(c, t, f) { t.pxs([12 + f, 15, 13 + f, 15, 14 + f, 15, 26 + f, 15, 27 + f, 15], '#d6f3fb'); } };
    D['fx09-lang-sql'] = { s: [40, 40], n: 4, o: FLAT, draw: (c, t) => D['lang-sql'].draw(c, t),
      post(c, t, f) {   // a query runs: a small light steps down the discs
        D['lang-sql'].post(c, t);
        if (f) { const y = [0, 14, 22, 30][f]; t.r(29, y, 2, 1, '#eaf4f4'); t.px(31, y, '#a8e0c4'); t.px(28, y, '#5fb8a0'); }
      } };
  }

  /* ---------- building and caching ---------- */
  const cache = new Map();
  const size = (name) => (D[name] ? D[name].s.slice() : [48, 48]);
  const frames = (name) => (D[name] ? D[name].n || 1 : 1);
  function make(name, frame = 0) {
    const s = D[name], n = frames(name), f = ((Math.floor(+frame) || 0) % n + n) % n, key = name + ':' + f;
    if (cache.has(key)) return cache.get(key);
    const [w, h] = size(name);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true });
    if (s) {
      const t = T(c);
      s.draw(c, t, f);
      finish(c, w, h, s.o || {}, t.used);
      if (s.post) s.post(c, t, f);
    }
    cache.set(key, cv);
    return cv;
  }
  // paint a sprite into a canvas on the page at a whole-number scale
  function paint(cv, name, scale = 2, frame = 0) {
    const src = make(name, frame);
    if (cv.width !== src.width || cv.height !== src.height) { cv.width = src.width; cv.height = src.height; }
    cv.style.width = src.width * scale + 'px'; cv.style.height = src.height * scale + 'px';
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(src, 0, 0);
    return cv;
  }

  /* ---------- hand lettering ---------- */
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const FACE = '"Galmuri7", ui-monospace, monospace';
  function letter(el, opt = {}) {
    const px = opt.px || 2;
    if (!el.dataset.text) el.dataset.text = el.textContent.trim().replace(/\s+/g, ' ');
    const text = el.dataset.text;
    const size = (parseFloat(getComputedStyle(el).fontSize) || 48) / px;
    const fs = opt.face ? Math.max(8, Math.round(size)) : Math.max(8, Math.round(size / 8) * 8);   // Galmuri7 is drawn on an 8px grid
    const font = `400 ${fs}px ${opt.face || FACE}`;
    const m = document.createElement('canvas').getContext('2d'); m.font = font;
    let lines;
    if (el.dataset.lines) lines = el.dataset.lines.split('|');
    else {
      const maxW = Math.max(40, (el.getBoundingClientRect().width || 600) / px - 6);
      lines = []; let cur = '';
      for (const w of text.split(' ')) { const tt = cur ? cur + ' ' + w : w; if (cur && m.measureText(tt).width > maxW) { lines.push(cur); cur = w; } else cur = tt; }
      lines.push(cur);
    }
    const lh = Math.round(fs * (opt.lh || 1.02)), center = opt.center, ol = opt.outline ? (opt.ow || 1) : 0;
    const W = Math.ceil(Math.max(...lines.map((l) => m.measureText(l).width))) + 6 + ol * 2, H = lh * (lines.length - 1) + Math.ceil(fs * 1.25) + 3 + ol * 2;
    let cv = el.querySelector('canvas.hand');
    if (!cv) {
      el.innerHTML = `<span class="sr">${esc(text)}</span>`;
      cv = document.createElement('canvas'); cv.className = 'hand'; cv.setAttribute('aria-hidden', 'true'); el.append(cv);
    }
    cv.width = W; cv.height = H; cv.style.width = W * px + 'px'; cv.style.height = H * px + 'px';
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.clearRect(0, 0, W, H); c.font = font; c.fillStyle = '#000'; c.textAlign = center ? 'center' : 'left';
    lines.forEach((l, i) => { const x = center ? W / 2 : 2 + ol, y = Math.round(fs * .95) + i * lh + 1 + ol; c.fillText(l, x, y); if (opt.bold && opt.face) c.fillText(l, x + 1, y); });   // Galmuri7 gets no double strike; the name's round hand does, as before
    const img = c.getImageData(0, 0, W, H), d = img.data, mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) mask[i] = d[i * 4 + 3] >= (opt.cut || 96) ? 1 : 0;
    const fg = hex(opt.color || '#fff1e4'), sh = opt.shadow ? hex(opt.shadow) : null, oc = ol ? hex(opt.outline) : null;
    const M = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x];
    // an outline ol art pixels thick (rounded corners past 1)
    const near = (x, y) => { for (let dy = -ol; dy <= ol; dy++) for (let dx = -ol; dx <= ol; dx++) if ((dx || dy) && (ol < 2 || dx * dx + dy * dy <= ol * ol + 1) && M(x + dx, y + dy)) return true; return false; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, j = i * 4;
      let col = null;
      if (mask[i]) col = fg;
      else if (sh && x > 0 && y > 0 && mask[i - W - 1]) col = sh;
      else if (oc && near(x, y)) col = oc;
      if (col) { d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255; } else d[j + 3] = 0;
    }
    c.putImageData(img, 0, 0);
    el.classList.add('lettered');
  }
  const jobs = new Map();   // one entry per element, however often it is lettered again
  function hand(el, opt) {
    jobs.set(el, opt);
    const go = () => letter(el, opt);
    if (document.fonts && document.fonts.load) document.fonts.load(opt && opt.face ? `400 24px ${opt.face}` : `400 16px "Galmuri7"`).then(go, go); else go();
  }
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => jobs.forEach((o, el) => letter(el, o)), 150); });

  const refresh = () => jobs.forEach((o, el) => letter(el, o));
  return { make, paint, hand, refresh, palette: PAL, size, frames, has: (n) => !!D[n] };
})();
