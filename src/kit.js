/* The lamps every part of the picture shares. Numbers are how bright a whole cell looks, not the colour of its ink. */
(function (R) {
  const SKY = R.SKY, { clamp, hash } = SKY;
  const PAL = SKY.PAL = { // window light and neon
    cream: [172, 146, 94], gold: [164, 116, 44], amber: [150, 84, 22], ember: [128, 52, 14], cool: [70, 116, 172], ice: [140, 164, 196],
    blue: [26, 74, 255], deep: [16, 26, 210], red: [214, 24, 44], violet: [150, 112, 255], green: [24, 196, 84] };
  // the light that climbs the CN Tower every nine seconds: how much of it stands at height h (0 foot .. 100 tip)
  SKY.ID = { road: 200, shore: 201 }; Object.keys(SKY.SIZE).forEach((k, i) => { SKY.ID[k] = i + 1; });
  SKY.comet = (t, h) => { const p = ((t / 9 + .42) % 1) * 150 - 12, z = p - h; return z > 0 ? 1.35 * Math.exp(-z / 15) : 1.35 * Math.exp(-z * z / 9); };
  SKY.pulse = (c, r, s = 5) => { const p = s + s * hash(c, r, 5), h = hash(c, r, 6); return t => .3 + .85 * Math.pow(.5 + .5 * Math.cos((t / p + h) * 6.2832), 4); };
  // a red roof light: slow flash, long rest
  SKY.beacon = (C, c, r, k = 1) => { c = Math.round(c); r = Math.round(r); C.put(c, r, '*', [126 * k, 22 * k, 22 * k], .3 * k); }; // steady and small: only the CN Tower blinks
  SKY.mast = (C, c, r0, r1, q, ch = '|') => { c = Math.round(c); for (let r = Math.round(r0); r < r1; r++) C.put(c, r, ch, q); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
