/* What the buildings are made of, seen by daylight: the west side, from the dome to St. Regis. */
/* SKY.SKIN[id] = { a, k, g, draw }
   a  colour of the material in plain white light, 0..255
   k  kind, which picks the letters and a plain pattern: glass mirrors the sky, stone has windows cut into it, metal is ribbed, slab has balconies
   g  optional, 0..1: how much sky the glass mirrors
   draw(p)  optional, called once per cell when the scene is built, to draw this building's own pattern. p = { x, w, f, h, way, night }: x column from its left edge, w its width, f rows below its roof, h its height,
            way 0 front, 1 east side, 2 west side, 3 roof edge, night the letter the night picture has there (32 = none). Return [brightness, colour or null, mirror or null]; brightness 1 = as the material is
   roof({ w, h })  optional: things on the roof that only daylight shows, [[x from the left edge, rows above the roof, brightness, colour or null], ..] */
SKY.SKIN = {};
/* What every building has, however it is made. fine(id, o, draw) wraps a building's own pattern and adds: level floors on the front, a lit corner on one side and a shaded one on the other, a plant floor of louvres, panes that change tone from one group of floors to the next, and a street floor.
   o = { lit, dim  brightness of the two corners; mech [share of the height, ..] where the plant floors lie, par 0 / 1 so that they fall on a window row; group [floors, [tones]] ; awn colour of the awnings } */
SKY.skinKit = (() => { const steel = [120, 124, 128], red = [214, 40, 40], white = [250, 236, 214];
  // walks along with the cells, row by row: u columns from the left corner of the front, v from the right one, bars how many uprights came before in this row, low the row where the street floor starts, foot whether this cell is part of it
  const walk = (p, id) => { const all = p.walks = p.walks || {}, m = all[id] = all[id] || { r: 0, x: -1, top: -1, a: -1, z: -1, end: -1, bars: 0, low: -1 }; if (p.x <= m.x) { m.r++; m.end = m.z; m.a = m.z = -1; m.bars = 0; } m.x = p.x; if (p.way === 3 && m.top < 0) m.top = m.r;
    const over = !p.way && !p.f; if (!p.way) { if (m.a < 0) m.a = p.x; m.z = p.x; if (m.top >= 0) p.f = m.r - m.top; } m.u = p.x - m.a; m.v = m.end - p.x; if (over && m.low < 0 && m.top >= 0 && p.f > p.h * .7) m.low = m.r; m.foot = !p.way && m.low >= 0;  if (p.night === 124 && m.u) m.bars++; return m; };
  // street floor: awnings over the entrance, glass doors in a pale frame, shop windows between piers
  const foot = (p, m, awn) => { const c = String.fromCharCode(p.night); return c === '_' ? [m.u % 2 ? 1.05 : .74, awn] : '[]'.includes(c) ? [.9, white] : '#0'.includes(c) ? [.8, [76, 118, 134], .12] : '|()IH'.includes(c) ? [1] : '=-'.includes(c) ? [.94] : m.r === m.low ? [.76] : m.u % 4 === 3 ? [.6] : [.66, [46, 62, 76], .12]; };
  const fine = (id, o, draw) => p => { const m = walk(p, id); if (m.foot && o.awn) return foot(p, m, o.awn); const q = draw(p, m); if (p.way || m.top < 0 || p.f < 1 || m.foot) return q; const inside = m.u && m.v;
    if (inside && o.mech && o.mech.some(y => p.f === Math.round(p.h * y / 2) * 2 + (o.par || 0))) return [p.x % 2 ? .5 : .74, o.steel || steel, .02];
    if (o.group && q[2] > .04) { const [n, t] = o.group, k = t[(p.f / n | 0) % t.length]; q[0] *= k; q[2] *= k * k; } q[0] *= m.u === 0 ? o.lit || 1.12 : m.v === 0 ? o.dim || .8 : 1; return q; };
  // roof things, all in whole letters: a block n wide with a lit and a shaded end, a mast, the arm of a window cleaner's crane
  const at = x => Math.round(x), block = (x, n, v = .8, c = steel, y = 1) => Array.from({ length: n }, (_, i) => [at(x) + i, y, v * (n > 1 && i === n - 1 ? .62 : i ? 1 : 1.2), c]), mast = (x, n, c = steel) => Array.from({ length: n }, (_, i) => [at(x), 1 + i, .85, c]);
  const crane = (x, n) => [[at(x), 1, .9, [150, 144, 126]], ...Array.from({ length: n }, (_, i) => [at(x) - i, 2, .9, [150, 144, 126]])], green = (x, n) => Array.from({ length: n }, (_, i) => [at(x) + i, 1, i % 3 === 1 ? .95 : .7, [78, 128, 62]]);
  return { walk, foot, fine, block, mast, crane, green, steel, white }; })();
{ const G = 'glass', T = 'stone', M = 'metal', B = 'slab', concrete = [168, 160, 146], pane = [50, 72, 94], roofing = [104, 110, 118], rust = [196, 74, 48], white = [236, 232, 224];
  const { fine, block, mast, green } = SKY.skinKit, K = SKY.SKIN, on = (p, s) => s.includes(String.fromCharCode(p.night));
  // the row of the building this cell is in, counted from its top; cells come row by row, so a step back to the left is a new row. Kept on p, which lives as long as one build of the scene
  const at = (p, id) => { const all = p.rows = p.rows || {}, m = all[id] = all[id] || { r: 0, x: -1, n: 0 }; if (p.x <= m.x) m.r++; m.x = p.x; return m; };
  const wall = p => p.night !== 32 && !p.lamp; // structure, as the night sees it

  const smoothTop = d => 1 - Math.min(1, Math.abs(d) / 3);
  // the CN Tower: pale concrete poured in one go. Legs bright, the grooves between them in shade, a dark glass strip for the lifts; the pod is a dark roof, two window bands with a pale floor between, a white ring, its underside in shade; the mast is steel, white and dull red by turns
  // p.line is the whole row as the night sees it, p.y its height in % of the tower, p.d how far from the axis
  K.cn = { a: [234, 212, 180], k: M, g: 0, draw: p => { const { d, y, line: s } = p, has = q => s.includes(q);
    if (s.length < 3) return [1, (y - 83) / 2.9 % 2 < 1 ? rust : white];
    if (y > 78 && s.length > 2) { if (has('^')) return [.8, roofing]; if (has('=')) return d < 2 ? [.9, pane, .05] : [1]; if (has('@')) return [1.1, white]; }
    if (y > 56 && !has('H')) return has('*') ? (d % 2 ? [.62, roofing] : [.95, roofing]) : has('/=') ? [.8, roofing] : has('[-') ? [.92] : has('[') ? (on(p, '[]') ? [.6] : [d % 3 ? .62 : .95, pane, .05]) : has('(=') ? [.74] : has('@') ? [1.14, white] : [.56];
    if (y > 65) return [d ? 1.02 : .62];
    if (on(p, '|/\\o')) return [d < 2 ? .98 : 1.1]; if (!d) return [1, [74, 98, 118], .06]; return [d < 3 ? .6 : d < 4 ? .7 : .8]; } };

  // the stadium: three smooth white shells nested in each other, laid where the night picture has them. Each ends in a bright lip and throws one thin line of shadow on the next; light falls off evenly from the crown to the sides.
  // Below the belt a concrete ring: piers in an even beat, two floors of glass between them, the hotel's blue glass in the middle; then the street floor with doors and canopies
  const arc = (a, k, z, h) => t => { const d = t < k ? (k - t) / (k - a) : (t - k) / (z - k); return d >= 1 ? 0 : h * Math.pow(1 - Math.pow(d, 2.05), .62); }, ARC = [arc(0, .45, 1, 1), arc(.12, .52, .935, .75), arc(.25, .52, .8, .41)];
  // how far a point lies inside a curve, in rows, measured square to it, so that a line keeps its width where the curve is steep
  const deep = (f, t, y, w, H) => { const g = Math.abs(f(t + .8 / w) - f(t - .8 / w)) * H / 1.6; return (f(t) * H - y) / Math.sqrt(1 + 2.25 * g * g); };
  K.dome = { a: [240, 224, 200], k: M, g: 0, draw: p => { const m = at(p, 'dome'); if (!p.x && on(p, '=')) { m.n++; m.belt = m.r; } if (m.belt === m.r) return [m.n > 1 ? .8 : 1.1]; const small = p.w < 20, t = (p.x + .5) / p.w, side = small ? 1 : Math.abs(t - .5) * 2;
    if (!m.n) { const w = small ? 61 : p.w, H = w * .153, y = Math.round(H) - m.r - .5, u = small ? t * p.w / w : t, [a, b, c] = ARC.map(f => deep(f, u, y, w, H)), top = p.way === 3, up = top ? .7 : 1, tint = top ? [202, 204, 206] : null, fall = 1 - .34 * Math.pow(Math.min(1, Math.abs(u - .46) * 2), 2);
      if (a < .8) return [1.15 * up * fall, tint]; for (const [q, f] of [[b, ARC[1]], [c, ARC[2]]]) if (f(u) > 0 && y > 0 && Math.abs(q + .25) <= .56) return [.42 * up * fall, top ? [176, 192, 220] : [208, 204, 204]]; // the lip, the shadow line
      return [(b < 0 ? .8 : c < 0 ? .94 : .86) * up * fall + .1 * up * (b < 0 ? 0 : c < 0 ? smoothTop(b) : smoothTop(c)), tint]; }
    const row = m.r - m.belt; if (m.n > 1) return on(p, '_') ? [.9, [186, 70, 58]] : on(p, 'I|') && !p.lamp ? [.9] : p.lamp ? [.62, [110, 146, 160], .1] : row === 1 ? [.6] : [.5, [48, 58, 72], .06];
    if (on(p, '|') && !p.lamp) return [side > .36 || small ? .98 : .8]; const hotel = side < .36, x = Math.round((t - .5) * p.w); if (row === 1) return [.34, hotel ? [70, 92, 120] : [104, 108, 116], .02]; // the belt's own shadow
    if (hotel) return x % 4 === 0 ? [.62, [120, 150, 176], .1] : [row % 2 ? .62 : .92, [48, 84, 120], .24]; return row % 2 ? [.52] : [p.x % 2 ? .82 : .66, [54, 70, 88], .1]; } };

  // TD Terrace: tall silver glass, brighter than the sky behind it. Folded facets lean from floor to floor, a fine line at every fourth floor, the sloping top edged bright
  K.td = { a: [198, 206, 196], k: G, draw: p => { const m = at(p, 'td'); if (p.way === 3) return [1.24, null, .06]; if (on(p, '|_\\.')) return [1.2, null, .06]; const z = m.r % 24, u = p.x + (z < 12 ? z : 24 - z) * .32, k = Math.floor(u / 4.2), e = u / 4.2 - k < .24; if (m.r % 24 === 21) return [p.x % 2 ? .5 : .66, [130, 142, 146], .02]; return [(k % 2 ? .6 : .9) * (m.r % 4 === 2 ? 1.18 : 1) * (e ? 1.2 : 1), k % 2 ? [150, 178, 180] : null, k % 2 ? .1 : .26]; } };

  // RBC Centre: deep blue glass, darker than the sky behind it, a pale light shelf at every second floor
  K.rbc = { a: [36, 62, 112], k: G, draw: p => { const m = at(p, 'rbc'); if (m.r < 2 && p.x < 7) return [.9, roofing, .05]; if (p.way === 1 || p.x > p.w - 3) return [on(p, '#') ? .8 : 1.15, null, .1]; if (m.r === 2) return [1, [150, 178, 204], .1]; if (on(p, '|')) return [1.5, null, .12]; if (m.r > 9 && (m.r - 10) % 14 === 0) return [p.x % 2 ? .5 : .8, [86, 100, 120], .02]; const bay = p.x < p.w * .3 ? .3 : p.x < p.w * .6 ? .14 : .22; return m.r % 2 ? [.8, null, bay] : [.8, [104, 146, 190], .1]; } };

  // the Ritz: smoky green glass under a sail, fine uprights, a floor line at every second floor
  K.ritz = { a: [100, 122, 104], k: G, draw: fine('ritz', { mech: [.62], group: [6, [1, .86, 1.08]] }, (p, m) => { if (p.way === 3 || p.f < 1) return [1.5, null, .14]; if (on(p, '|_I')) return [1.5, null, .12]; if (on(p, '#')) return [.6, null, .08]; return p.way ? [p.f % 2 ? .78 : .98, null, .12] : [(m.u % 2 ? 1.2 : .74) * (p.f % 2 ? .86 : 1.1), null, m.u % 4 < 2 ? .26 : .12]; }) };

  // Simcoe Place: warm pale stone, ribbon windows held by broad piers
  K.simcoe = { a: [222, 186, 136], k: T, g: .03, draw: fine('simcoe', { mech: [.12, .55] }, (p, m) => p.way === 3 ? [1.15] : on(p, 'H|') ? [1.06] : on(p, '-+_[]') ? [.94] : p.f % 2 ? [m.u % 4 === 1 ? .8 : .76, m.u % 4 === 1 ? null : pane, .08] : [.84]), roof: ({ w }) => [...mast(1, 4, SKY.skinKit.white), [2, 3, 1, [214, 40, 40]], [3, w < 12 ? 2 : 3, 1, SKY.skinKit.white], ...block(w * .68, 2), ...block(w * .84, 2, .7)] };

  // Delta: a white frame round two upright sheets of blue glass
  K.delta = { a: [214, 210, 196], k: G, draw: fine('delta', { mech: [.5], group: [5, [1, .84]] }, (p, m) => p.way === 3 ? [1.15, null, .06] : on(p, '|') ? [1, null, .05] : on(p, '-=') ? [.8, null, .06] : [p.f % 2 ? .74 : 1, [62, 98, 128], m.bars ? .3 : .14]), roof: () => block(1, 2) };

  // the flats along the quay: balcony slabs in each house's own colour, dark glass set back between them, so every floor is a line. A divider between two flats stands in the shade of the slab above; the corner flat has more glass and is lighter; the top floor is set back
  const flats = (id, awn, glass, odd, o = {}) => fine(id, { awn, mech: [.5], par: 1 - odd, group: [6, [1, .82, 1.1]], ...o }, (p, m) => p.way === 3 ? [1.18] : p.night === 73 || p.night === 72 || on(p, '_[]') && !p.lamp ? [1.04] : p.f % 2 === odd ? [p.way === 1 ? 1.06 : p.f > 1 || p.w < 10 ? .98 : .8] : on(p, '|()=') ? [.84] : p.way ? [.8, glass, .1] : m.u % 3 === 0 && m.v > 1 && p.w > 9 ? [.42] : m.v === 1 || m.v === 2 ? [1.3, glass, .2] : [.8, glass, .1]);
  K.wing1 = { a: [150, 196, 172], k: B, draw: flats('wing1', [226, 206, 160], [38, 92, 96], 0), roof: ({ w }) => green(w * .72, Math.max(2, Math.round(w * .2))) };
  K.wing2 = { a: [178, 200, 196], k: B, draw: flats('wing2', [206, 84, 60], [42, 84, 110], 1) };
  K.qq1 = { a: [226, 178, 116], k: B, draw: flats('qq1', [186, 62, 48], [74, 72, 72], 0), roof: ({ w }) => mast(w * .72, 2) };
  K.qq2 = { a: [150, 114, 94], k: B, draw: flats('qq2', [222, 190, 140], [48, 52, 62], 1) };
  K.qq3 = { a: [196, 116, 82], k: B, draw: flats('qq3', [226, 214, 190], [62, 58, 66], 0) };
  K.club1 = { a: [214, 196, 176], k: B, draw: flats('club1', [62, 96, 150], [56, 70, 98], 0), roof: ({ w }) => [...block(w * .8, 2, .75), ...mast(w * .3, 1)] };
  K.club2 = { a: [226, 200, 158], k: B, draw: flats('club2', [62, 122, 104], [66, 78, 92], 1), roof: ({ w }) => [...block(w * .74, 2, .7)] };
  K.club3 = { a: [170, 194, 172], k: B, draw: flats('club3', [214, 150, 70], [48, 82, 88], 0) };

  // the Ice pair: rounded and white, slab edges like stacked plates over deep blue glass
  K.ice = { a: [238, 228, 212], k: B, draw: p => { const m = at(p, 'ice'); return p.way === 3 || m.r < 3 ? [m.r === 2 ? .66 : 1.06] : (m.r - 5) % 18 === 0 ? [p.x % 2 ? .5 : .74, [120, 128, 136], .02] : m.r % 2 ? [p.x < p.w * .62 ? .96 : .8] : [on(p, '|') ? .8 : .95, p.x % 4 === 1 ? [84, 124, 154] : [48, 88, 124], p.x < p.w * .5 ? .26 : .12]; } };

  // Queens Quay Terminal: a long sand-coloured warehouse, big square windows between piers, green glass on its roof
  K.quay = { a: [214, 172, 114], k: T, g: .03, draw: p => { const m = at(p, 'quay'); return p.way === 3 ? (p.x % 6 > 1 ? [1.16] : [.6, [84, 120, 66]]) : m.r < 4 ? (wall(p) && !on(p, '-') ? [.9, [140, 176, 164], .06] : [.8, [70, 112, 110], .26]) : on(p, 'I+/_=') ? [on(p, '_') ? .9 : 1.04, on(p, '_') ? [70, 120, 104] : null] : on(p, '-') ? [.9] : [.84, pane, m.r % 2 ? .1 : .16]; } };

  K.grey = { a: concrete, k: T, g: .03, draw: p => p.way === 3 ? [1.15] : on(p, '|') ? [1] : p.f % 2 ? [.8, pane, .05] : [.86] };
  K.gap = { a: [52, 92, 130], k: G, draw: p => [p.f % 4 ? .85 : 1.2, null, p.x % 2 ? .24 : .12] };
  K.york16 = { a: [64, 122, 124], k: G, g: .22 };
  K.york18 = { a: [84, 122, 128], k: G, draw: fine('york18', { mech: [.4], group: [4, [1, .84, 1.06]] }, (p, m) => p.way === 3 ? [1.4, null, .14] : on(p, '|') || p.f % 4 === 2 ? [1.3, null, .12] : [m.u % 2 ? .76 : .96, null, m.u < p.w / 2 ? .28 : .14]), roof: ({ w }) => block(w * .2, 2, .7) };
  // St. Regis: blue-grey glass, a stone line at every second floor
  K.stregis = { a: [88, 116, 150], k: G, draw: p => p.way === 3 || on(p, '/=+') ? [1, [184, 182, 176], .06] : [.9, null, .24] };
}
