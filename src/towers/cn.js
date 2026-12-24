/* The CN Tower. */
(() => {
  const { clamp, lerp, smooth, interp, hash, noise } = SKY, { mul, add, mix } = SKY.tools;

  // ---- CN Tower. Full width of the concrete, % of height (nearly straight high up, opening fast at the foot)
  const HS = [0, 1.5, 3.5, 6, 9, 12.5, 17, 23.3, 29.5, 35.6, 43, 52.8, 60.7], WS = [10.8, 9.8, 9, 8.25, 7.55, 6.95, 6.35, 5.8, 5.05, 4.45, 3.8, 3.3, 3.1], TURN = 37;
  const WHITE = [232, 238, 255], RED = [255, 58, 58], WARN = [255, 34, 30];
  // the one light that blinks, 30 times a minute: up fast, down slowly, never out. It stops at 1, above that a lamp burns white
  const flash = t => { const p = (t / 2 + .16) % 1; return .4 + .6 * (p < .15 ? smooth(0, .15, p) : Math.pow(1 - smooth(.15, 1.08, p), 1.3)); };
  const cn = C => {
    const { rows, u, v } = C, cx = (C.L.cx - 3) / 6, hAt = r => Math.max(0, (rows - r - .5) / v - SKY.SHORE), row = h => Math.floor(rows - (h + SKY.SHORE) * v), cv = SKY.font().cover;
    const ink = (d, r, ch, q, glow, wave) => C.put(cx + d, r, ch, mul(q, Math.max(.16, cv[ch.charCodeAt(0)])), glow, wave);
    const LINE = [WHITE, RED], SPILL = [[92, 104, 142], [186, 20, 40]], EDGE = [[132, 142, 178], [182, 66, 84]], STONE = [[62, 68, 94], [112, 34, 48]];
    const tone = (p, h) => mix(p[0], p[1], smooth(TURN - 5, TURN + 5, h));
    const small = v < .9, R = Math.max(small ? 4 : 5, Math.round(8.3 * u / 2 - .5)), half = h => Math.round(interp(h, HS, WS) * u / 2);
    const foot = row(60.9), pod = small ? ['rim', 'ring', 'table', 'cap', 'lamps'] : ['rim', 'ring', 'ring2', 'glass', 'sill', 'table', 'cap', 'lamps'];
    // shaft: dark concrete between two thin edges, the left one clear; down its middle one clean line of light, white below and red above, and what it throws on the wall. show.js lets the change from white to red drift slowly up and down.
    // Near the ground the three legs part: hollow(a, h) is the dark opening between the middle leg and the outer ones
    const hollow = (a, h) => { const g = smooth(15, 0, h), n = half(h); return g > .12 && a > Math.max(1, n * .32) && a < n * (.36 + .4 * g); }; SKY.cnShape = { half, hollow, step: 1 / v, LINE, SPILL, EDGE, STONE };
    for (let r = foot + 1; r < rows; r++) { const h = hAt(r), n = half(h), up = half(hAt(r - 1)), q = tone(LINE, h), head = t => SKY.comet(t, h);
      for (let d = -n; d <= n; d++) { const a = Math.abs(d); C.dim(cx + d, r, 0);
        if (!d) ink(d, r, 'H', q, .7, t => .92 + .85 * head(t));
        else if (a === n) ink(d, r, up < n ? d < 0 ? '/' : '\\' : '|', mul(tone(EDGE, h), (d < 0 ? 1.3 : .62) + .7 * smooth(24, 14, h)), .08, t => .94 + .5 * head(t));
        else if (a === 1) ink(d, r, '|', mul(tone(SPILL, h), d < 0 ? 1.3 : 1.05), .3, t => .9 + .7 * head(t));
        else if (hollow(a, h)) C.put(cx + d, r, ' ', [0, 0, 0]);
        else ink(d, r, d < 0 ? 'l' : ':', mul(tone(STONE, h), (d < 0 ? .36 + .34 * (a - 1) / n : .5) * (.7 + .6 * noise(d * .7 + 9, h * .4))), 0, t => .94 + .5 * head(t)); } }
    // warning lights on the edges of the concrete: steady, two to a level
    for (const h of [25.5, 37.5, 49]) { const r = row(h), n = half(hAt(r)); for (const d of [-n, n]) ink(d, r, 'o', WARN, .22); }
    // pod, row by row
    const put = (r, w, l, mid, e, f, glow, wave) => { for (let d = -w; d <= w; d++) { const s = d === -w ? l : d === w ? e : mid[(d + 400) % mid.length]; if (s !== ' ') ink(d, r, s, f(d / w, d), glow, wave); else C.put(cx + d, r, ' ', [0, 0, 0]); } };
    const round = (a, b) => t => mix(a, b, Math.pow(Math.abs(t + .12), 1.7)), breathe = t => .94 + .05 * Math.sin(t * .9 + 1.2) + .22 * SKY.comet(t, 64);
    let r = foot; for (const k of pod) {
      if (k === 'rim') put(r, R - 2, '\\', '=', '/', round([206, 40, 54], [120, 14, 34]), .3, breathe);
      if (k === 'ring') put(r, R - 1, '(', '@', ')', round([255, 62, 60], [226, 22, 46]), 1, breathe);
      if (k === 'ring2') put(r, R, '(', '=', ')', round([255, 96, 84], [206, 26, 48]), .5, breathe);
      if (k === 'glass') put(r, R, '[', ' : ', ']', (t, d) => Math.abs(d) === R ? mul([112, 116, 196], d < 0 ? 1 : .6) : hash(d, r, 3) > .6 ? [150, 172, 226] : [58, 66, 140], .08); // the lookout: a few cool panes
      if (k === 'table') put(r, R, '[', '=', ']', (t, d) => Math.abs(d) === R ? mul([150, 120, 110], d < 0 ? 1 : .6) : mul([255, 178, 82], 1 - .3 * Math.pow(Math.abs(t + .12), 1.7)), .45, t => .95 + .04 * Math.sin(t * .6)); // the restaurant, one warm ring
      if (k === 'sill') put(r, R, '[', '-', ']', round([196, 200, 255], [104, 104, 190]), .12);
      if (k === 'cap') put(r, R - 1, '/', '=', '\\', round([150, 146, 214], [70, 66, 140]), .08);
      if (k === 'lamps') for (let d = 2 - R; d <= R - 2; d++) ink(d, r, d & 1 ? '.' : '*', [255, 236, 210], d & 1 ? .2 : .7, t => .86 + .1 * Math.sin(t * .8 - d * .7) + .4 * SKY.comet(t, 66));
      r--; }
    // upper shaft and mast: red, brightest at each step where the steel gets thinner
    const colR = row(80.8), tip = row(99.6), STEP = [87, 90, 93, 97].map(row), climb = (y, k) => t => .92 + k * SKY.comet(t, hAt(y));
    for (let y = colR + 1; y <= r; y++) { const t = Math.pow(Math.abs((y - colR) / (r - colR) - .4) / .6, 2), q = mix([190, 22, 42], [255, 84, 80], t); ink(0, y, 'H', q, .45, climb(y, .8)); ink(-1, y, '|', mul(q, .72), .12, climb(y, .5)); ink(1, y, '|', mul(q, .4), .06, climb(y, .5)); }
    put(colR, 2, '(', '@', ')', round([255, 104, 92], [236, 40, 56]), .6); put(colR - 1, 2, '(', '=', ')', round([255, 214, 184], [206, 96, 88]), .25); put(colR - 2, 1, '/', '^', '\\', round([255, 110, 100], [190, 26, 46]), .2);
    for (const d of [-2, 2]) ink(d, colR, 'o', WARN, .25);
    for (let y = tip + 1; y < colR - 2; y++) { let near = 9; for (const s of STEP) near = Math.min(near, y >= s ? y - s : 9); const k = .62 + .38 * Math.exp(-near / 1.3), top = Math.min(1, (y - tip) / 4);
      ink(0, y, y > STEP[0] ? 'H' : y > STEP[2] ? 'I' : '|', mul([246, 44, 58], k), .3 * k, climb(y, .9 * top)); }
    for (const s of STEP) ink(0, s, '+', [236, 66, 62], .3);
    ink(0, tip, '@', [255, 44, 36], .8, flash); // sits on the last letter of the mast, at the true height
  };
  (SKY.parts.heroes = SKY.parts.heroes || {}).cn = cn;
})();
