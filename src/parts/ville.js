/* Centreville, the little fairground on Centre Island: carousel, wheel, an ice cream stand, a quiet hut, two short strings of bulbs. What turns is in src/life/fair.js. */
SKY.ville = T => {
  const { hash, clamp, lerp } = SKY, { at, put, clear, gr } = T; let C, L;
  const dim = (q, k) => [q[0] * k, q[1] * k, q[2] * k], GOLD = [255, 206, 132], CREAM = [214, 190, 156];
  // light spilling out over the grass in front of something, wider than deep
  const spill = (c, r, w, q, k) => { for (let y = -1; y <= 4; y++) for (let d = -w; d <= w; d++) { const e = Math.hypot(d / w, y / 4.5); if (e >= 1) continue; const a = c + d, b = r + y, i = b * C.cols + a, f = (1 - e) * (1 - e); if (a < 0 || b < 0 || a >= C.cols || b >= C.R || C.tags[i] !== 5) continue; const n = hash(a, b, 31); if (C.letter(a, b) === ' ' && n < .42 * (1 - e)) { C.tile(a, b, n < .1 ? '"' : n < .24 ? ',' : '.', [30, 38, 26]); C.tags[i] = 5; } C.lamp(a, b, q, k * f); } };
  const blank = (c0, c1, r) => { for (let c = c0; c <= c1; c++) C.tile(c, r, ' ', [0, 0, 0]); };

  // a striped tent on slim posts. Under it only black, a thin drum in the middle and the horses
  const carousel = (lat, lon) => { const t = at(lat, lon), w = Math.max(5, Math.round(7.6 * t.mc)), H = Math.max(9, Math.round(9.8 * t.mr)), c = Math.round(t.c), r1 = Math.round(t.r), r0 = r1 - H, rf = Math.round(H * .42), half = y => Math.round(w * Math.pow((y + .7) / rf, 1.15));
    for (let y = 0; y < rf; y++) { const h = Math.min(w, half(y)), r = r0 + y; blank(c - h - 1, c + h + 1, r); for (let d = -h; d <= h; d++) { const e = Math.abs(d) === h, g = Math.floor((Math.asin(d / (h + .5)) / Math.PI + .5) * 9); C.tile(c + d, r, e ? (d < 0 ? '/' : '\\') : g & 1 ? '=' : y === rf - 1 ? '-' : ' ', e ? [255, 214, 164] : g & 1 ? dim([206, 58, 82], .62 + .38 * y / rf) : dim(CREAM, .5)); } }
    put(c, r0 - 1, '!', GOLD, .4);
    const v = r0 + rf; for (let d = -w; d <= w; d++) if ((d + 99) % 3 === 0) put(c + d, v, 'o', [255, 204, 124], .85); else C.tile(c + d, v, '-', CREAM);
    for (let r = v + 1; r < r1 - 1; r++) { blank(c - w - 1, c + w + 1, r); C.tile(c - 1, r, ':', [104, 74, 48]); C.tile(c + 1, r, ':', [104, 74, 48]); }
    const posts = [-w + 1, -Math.round(w * .4), Math.round(w * .4), w - 1]; for (const d of posts) for (let r = v + 1; r < r1 - 1; r++) C.tile(c + d, r, '|', [232, 190, 128]);
    for (let d = -w; d <= w; d++) { C.tile(c + d, r1 - 1, d === -w ? '(' : d === w ? ')' : '=', [186, 142, 96]); C.tile(c + d, r1, Math.abs(d) > w - 2 ? ' ' : '-', [84, 62, 50]); }
    C.S.carousel = { c, w, r0: v + 1, r1: r1 - 2, posts: posts.map(d => c + d) }; spill(c, r1 + 1, w + 9, [255, 150, 92], .1); };

  // two legs and a black disc; rim, spokes and cabins are drawn while it turns
  const wheel = (lat, lon) => { const t = at(lat, lon), R = Math.round(7.4 * t.mr) + .3, r1 = Math.round(t.r), c = Math.round(t.c), cy = Math.round(r1 - R - 2 * t.mr), k = t.mc / t.mr, legs = new Set(); // R ends just past a whole row, so the top of the rim lies flat
    clear(c, cy, Math.ceil(R * k) + 2, Math.ceil(R) + 1);
    for (let r = cy + 1; r <= r1; r++) { const d = Math.round((r - cy) / (r1 - cy) * 4.6 * t.mc); for (const s of [-1, 1]) { C.tile(c + s * d, r, s < 0 ? '/' : '\\', [128, 126, 160]); legs.add(r * C.cols + c + s * d); } } const f = Math.round(4.6 * t.mc); for (const s of [-1, 1]) for (const e of [-1, 1]) C.tile(c + s * f + e, r1, '_', [70, 68, 88]);
    C.S.wheel = { c, r: cy, R, k, legs }; };

  // a long low house: one lit roof edge, dark walls, a window here and there
  const hut = (lat, lon, wm, hm, wallc, roofc) => { const t = at(lat, lon), W = Math.max(7, Math.round(wm * t.mc)), H = Math.max(3, Math.round(hm * t.mr)), c0 = Math.round(t.c - W / 2), r1 = Math.round(t.r), rf = Math.max(1, Math.round(H * .42)), wy = Math.max(1, Math.round((H - rf) * .5));
    for (let y = 0; y < H; y++) { const r = r1 - y, k = y - (H - rf); if (k < 0) { blank(c0 - 1, c0 + W, r); for (let i = 0; i < W; i++) { const lit = y === wy && i > 1 && i < W - 2 && i % 7 > 2 && i % 7 < 5; if (lit) C.wall(c0 + i, r, [150, 100, 40], 'pane', [10, 10, 10]); else C.tile(c0 + i, r, i === 0 || i === W - 1 ? '|' : y === 0 ? '_' : ' ', dim(wallc, y ? .7 : .5)); } }
      else { blank(c0 - 2 + k, c0 + W + 1 - k, r); for (let c = c0 - 1 + k; c <= c0 + W - k; c++) C.tile(c, r, c === c0 - 1 + k ? '/' : c === c0 + W - k ? '\\' : k === rf - 1 ? '=' : k === 0 ? '_' : ' ', dim(roofc, k === rf - 1 ? 1 : .6)); } } };

  // ice cream: a cone on the roof, a striped awning, a bright hatch with somebody in it
  const stand = (lat, lon) => { const t = at(lat, lon), w = Math.max(4, Math.round(3.6 * t.mc)), H = Math.max(6, Math.round(5.6 * t.mr)), c = Math.round(t.c), r1 = Math.round(t.r), r0 = r1 - H + 1, PINK = [255, 122, 158];
    for (let r = r0; r <= r1; r++) blank(c - w - 1, c + w + 1, r); put(c, r0 - 2, '@', [255, 176, 200], .55); C.tile(c, r0 - 1, 'V', [206, 148, 88]);
    for (let d = -w; d <= w; d++) { const s = Math.floor((d + 60) / 2) & 1; if (Math.abs(d) < w) C.tile(c + d, r0, '_', CREAM); C.tile(c + d, r0 + 1, d === -w ? '/' : d === w ? '\\' : s ? '=' : '-', s ? PINK : CREAM); C.tile(c + d, r0 + 2, s ? '"' : "'", dim(s ? PINK : CREAM, .7)); }
    for (let r = r0 + 3; r <= r1; r++) for (const s of [-1, 1]) C.tile(c + s * (w - 1), r, '|', [150, 120, 110]);
    for (let d = -w + 2; d <= w - 2; d++) { const hatch = r1 - 1; for (let r = r0 + 3; r < hatch; r++) put(c + d, r, r === r0 + 3 && d % 3 === 0 ? ':' : ' ', [255, 196, 120], .35); put(c + d, hatch, '=', [255, 200, 130], .3); C.tile(c + d, r1, '_', [90, 66, 70]); }
    C.tile(c - 1, r1 - 2, 'o', [236, 198, 168]); if (r1 - 3 > r0 + 2) { C.tile(c - 1, r1 - 3, 'o', [236, 198, 168]); C.tile(c - 1, r1 - 2, '+', [240, 240, 250]); } spill(c - 3, r1 + 1, w + 7, [255, 150, 124], .1); };

  // bulbs far apart on a wire that sags in one soft curve
  const garland = (x0, y0, x1, y1, h, sag) => { const a = at(...gr(x0, y0)), b = at(...gr(x1, y1)), ca = Math.round(a.c), cb = Math.round(b.c), n = cb - ca, m = Math.max(2, Math.round(n / 5)); for (const [t, c] of [[a, ca], [b, cb]]) for (let y = 0; y <= h * t.mr; y++) C.tile(c, Math.round(t.r) - y, '|', [74, 66, 64]);
    for (let i = 1; i < n; i++) { const u = i / n, y = lerp(a.r - h * a.mr, b.r - h * b.mr, u) + 4 * u * (1 - u) * sag * a.mr + .5, r = Math.floor(y), f = y - r, bulb = Math.round(Math.round((u * m) - .5) * n / m + n / m / 2) === i; if (bulb) { put(ca + i, r, 'o', [255, 200, 112], .7); C.lamp(ca + i, Math.round(lerp(a.r, b.r, u)), [255, 184, 100], .3); } else C.tile(ca + i, r, f < .33 ? '"' : f < .7 ? '-' : '_', [54, 46, 44]); } };

  // what stands where, in the picture's own units
  const place = job => { job(108, -57, () => carousel(...gr(114, -57.6))); job(137, -55, () => wheel(...gr(132.6, -55.6))); job(155, -57, () => stand(...gr(157.5, -57.4))); job(180, -56, () => hut(...gr(176, -54.6), 8.5, 5, [112, 112, 136], [66, 100, 136]));
    job(100, -58.6, () => { garland(92, -56.4, 103.5, -57.6, 5.2, 1.7); garland(163.5, -57, 169, -55.4, 4.6, 1); }); };
  return { open: c => { C = c; L = C.L; }, carousel, wheel, hut, place };
};
