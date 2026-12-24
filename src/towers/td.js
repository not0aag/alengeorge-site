/* TD Terrace. */
SKY.MAP = [{ id: 'td_terrace', x: SKY.SIZE.td[0], w: SKY.SIZE.td[1], h: SKY.SIZE.td[2] }];
(() => {
  const { clamp, lerp, smooth, interp, hash, noise } = SKY, { mul, add, mix } = SKY.tools;

  // ---- TD Terrace: a glass sail, highest at its left corner. Beads up both edges and along the curve, green light broken up floor by floor
  const PRO = [[0, 1], [.246, 1], [.343, .982], [.457, .958], [.6, .932], [.714, .91], [.817, .884], [.897, .857], [.96, .82], [1, .76]];
  const td = C => {
    const o = SKY.MAP[0], H = (o.h + SKY.SHORE) * C.v, at = u => { for (let i = 1; i < PRO.length; i++) if (u <= PRO[i][0]) return lerp(PRO[i - 1][1], PRO[i][1], (u - PRO[i - 1][0]) / (PRO[i][0] - PRO[i - 1][0])); return .76; };
    const crown = Math.round(H * .30), cv = SKY.font().cover;
    // one bar of light walks up the crown, a floor every three seconds
    const climb = y => t => { const p = crown + 4 - ((t / 54 + .52) % 1) * (crown + 8), z = y - p; return .86 + .36 * Math.exp(-z * z / 1.6); };
    const black = q => { q.ch = ' '; q.tile = 1; q.c = [0, 0, 0]; }, LIT = [[5, .2, SKY.PAL.cream], [7, .34, SKY.PAL.cream], [15, .1, SKY.PAL.ice], [17, .3, SKY.PAL.cool], [27, .25, SKY.PAL.cream]];
    const B = C.box({ x: o.x, w: o.w, h: o.h, seed: 9, side: 0, top: u => (1 - at(u)) * H, shade: q => {
      const y = q.r - q.B.r0;
      if (q.k === 0) return black(q);
      if (y < crown) { const band = y % 2 === 1, g = noise(q.i * .2 + y * 7.7, y * 3.1), hot = band ? lerp(.7, 1.1, hash(y, 3)) * smooth(.22, .36, g) : 0; // long bars on every other floor, the dark slab between them
        if (hot > .3) { const e = mix([4, 74, 34], [66, 220, 118], clamp(hot)); q.ch = '='; q.c = mul(hot > .98 ? add(e, [40, 22, 38]) : e, Math.max(.16, cv[61]) * 1.9); q.glow = 1.6 * hot; q.wave = climb(y); }
        else { q.c = band ? [6, 62, 32] : [4, 40, 21]; q.ch = '-'; q.wave = climb(y); } return; }
      const f = y - crown, gr = Math.exp(-f / 9), l = LIT.find(z => z[0] === f);
      if (f < 2) { if (f || q.i % 3 !== 1) return black(q); q.ch = '!'; q.tile = 1; q.c = [20, 70, 44]; return; } // the double plant floor, dark: it cuts the crown loose from the offices
      if (l && noise(q.i * .3 + f * 5.3, f * 1.7) > l[1]) { q.c = mul(l[2], .5 + .3 * hash(q.i, f)); q.m = 'pane'; q.a = [8, 8, 8]; return; }
      if (f % 4 === 2) { q.ch = '-'; q.tile = 1; q.c = mul(mix([48, 66, 100], [26, 130, 76], gr), .9 - .4 * smooth(0, H - crown, f)); return; }
      black(q);
    } });
    // the beads
    const bead = (c, r, ch, k) => C.put(c, r, ch, mul([232, 255, 226], k * Math.max(.16, cv[ch.charCodeAt(0)])), .5 * k, t => .94 + .08 * Math.sin(t * (.7 + .5 * hash(c, r)) + 6 * hash(r, c)));
    const Y = c => B.r0 + (1 - at(clamp((c + .5 - B.c0) / B.W))) * H + .35;
    for (let c = B.c0 + 1; c < B.c1 - 1; c++) { const y = Y(c), y2 = Y(c + 1), r = Math.floor(y), f = y - r, st = y2 - y; for (let q = B.r0 - 1; q < r; q++) if (q >= B.roof(c)) C.put(c, q, ' ', [0, 0, 0]); bead(c, r, st > .7 ? '\\' : f < .3 ? "'" : f < .66 ? '-' : '_', 1); if (Math.floor(y2) > r + 1) bead(c, r + 1, '\\', 1); }
    bead(B.c0, B.r0, '.', 1); const e = C.rows; for (let r = B.r0 + 1; r < e; r++) bead(B.c0, r, '|', 1 - .8 * smooth(.2, .75, (r - B.r0) / H)); for (let r = Math.floor(Y(B.c1 - 1)); r < e; r++) bead(B.c1 - 1, r, '|', 1 - .8 * smooth(.2, .75, (r - B.r0) / H));
  };
  (SKY.parts.heroes = SKY.parts.heroes || {}).td = td;
})();
