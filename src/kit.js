/* The lamps every part of the picture shares. Numbers are how bright a whole cell looks, not the colour of its ink. */
(function (R) {
  const SKY = R.SKY, { clamp, hash } = SKY;
  const PAL = SKY.PAL = { // window light and neon
    cream: [172, 146, 94], gold: [164, 116, 44], amber: [150, 84, 22], ember: [128, 52, 14], cool: [70, 116, 172], ice: [140, 164, 196],
    blue: [26, 74, 255], deep: [16, 26, 210], red: [214, 24, 44], violet: [150, 112, 255], green: [24, 196, 84] };
  SKY.pulse = (c, r, s = 5) => { const p = s + s * hash(c, r, 5), h = hash(c, r, 6); return t => .3 + .85 * Math.pow(.5 + .5 * Math.cos((t / p + h) * 6.2832), 4); };
  // a red roof light: slow flash, long rest
  SKY.beacon = (C, c, r, k = 1) => { c = Math.round(c); r = Math.round(r); C.put(c, r, '*', [150 * k, 26 * k, 26 * k], .55 * k, SKY.pulse(c, r, 3)); };
  SKY.mast = (C, c, r0, r1, q, ch = '|') => { c = Math.round(c); for (let r = Math.round(r0); r < r1; r++) C.put(c, r, ch, q); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
