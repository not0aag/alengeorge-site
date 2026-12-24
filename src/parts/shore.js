/* The waterline: quay edge, trees, lamps, the island ferry. */
SKY.parts.shore = (() => {
  const { hash, rng } = SKY, { mul } = SKY.tools;
  const lay = C => {
    const { cols, rows, L } = C, b = rows - 1, r = rng(7), cv = SKY.font().cover, ink = (c, y, ch, q, glow, w) => C.put(c, y, ch, mul(q, Math.max(.16, cv[ch.charCodeAt(0)])), glow, w), tower = C.L.cx / 6;
    for (let c = 0; c < cols; c++) ink(c, b, hash(c, 1) < .7 ? '_' : '.', [26, 40, 96]);
    // lamps along the quay, evenly spaced, warm, a cool or a red one now and then
    const gap = L.phone ? 9 : 11; for (let c = 4, i = 0; c < cols - 1; c += gap, i++) { const z = hash(i, 5), q = z < .1 ? [255, 88, 84] : z < .26 ? [150, 200, 255] : [255, 200, 128], ph = z * 40; ink(c, b - 1, 'o', q, .9, t => .92 + .1 * Math.sin(t * .8 + ph)); ink(c, b, '|', [70, 64, 90], .1); for (const d of [-1, 1]) ink(c + d, b, '.', [q[0] * .5, q[1] * .5, q[2] * .5], .1); }
    const art = ["            _||_            ", "         __[====]__         ", "   _/#=#=#=#=#=#=#=#=#\\_    ", "  |#o#o#o#o#o#o#o#o#o#o#o|  ", "  |_=_=_=_=_=_=_=_=_=_=_=|  ", "   \\=====================/   "], c0 = Math.min(cols - 28, Math.round(C.cx(L.phone ? 14 : 121)));
    art.forEach((s, y) => { const a = s.search(/\S/), z = s.trimEnd().length; for (let q = a; q < z; q++) { const ch = s[q], lit = ch === '#' || ch === 'o', y0 = b - 5 + y; if (ch === ' ') { C.put(c0 + q, y0, ' ', [0, 0, 0]); continue; } const warm = hash(q >> 1, y, 4) < .55, ph = hash(q, y) * 6; ink(c0 + q, y0, ch, y === 5 ? [58, 96, 214] : lit ? (warm ? [255, 226, 168] : [196, 224, 255]) : ch === '=' || ch === ':' ? [92, 118, 186] : [214, 230, 255], lit ? .4 : 0, lit ? t => .93 + .09 * Math.sin(t * .8 + ph) : null); } });
  };
  return { lay };
})();
