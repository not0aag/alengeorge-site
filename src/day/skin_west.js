/* What the buildings are made of, seen by daylight: the west side, from the dome to St. Regis. */
/* SKY.SKIN[id] = { a, k, g, draw }
   a  colour of the material in plain white light, 0..255
   k  kind, which picks the letters and a plain pattern: glass mirrors the sky, stone has windows cut into it, metal is ribbed, slab has balconies
   g  optional, 0..1: how much sky the glass mirrors
   draw(p)  optional, called once per cell when the scene is built, to draw this building's own pattern. p = { x, w, f, h, way, night }: x column from its left edge, w its width, f rows below its roof, h its height,
            way 0 front, 1 east side, 2 west side, 3 roof edge, night the letter the night picture has there (32 = none). Return [brightness, colour or null, mirror or null]; brightness 1 = as the material is */
SKY.SKIN = {};
{ const G = 'glass', T = 'stone', M = 'metal', B = 'slab', concrete = [168, 160, 146], pane = [50, 72, 94], shade = [58, 62, 72], roofing = [104, 110, 118], rust = [196, 74, 48], white = [236, 232, 224];
  const K = SKY.SKIN, on = (p, s) => s.includes(String.fromCharCode(p.night));
  // the row of the building this cell is in, counted from its top; cells come row by row, so a step back to the left is a new row. Kept on p, which lives as long as one build of the scene
  const at = (p, id) => { const all = p.rows = p.rows || {}, m = all[id] = all[id] || { r: 0, x: -1, n: 0 }; if (p.x <= m.x) m.r++; m.x = p.x; return m; };
  const wall = p => p.night !== 32 && !p.lamp; // structure, as the night sees it

  // the CN Tower: pale concrete poured in one go. Legs bright, the grooves between them in shade, a dark glass strip for the lifts; the pod is a dark roof, two window bands with a pale floor between, a white ring, its underside in shade; the mast is steel, white and dull red by turns
  // p.line is the whole row as the night sees it, p.y its height in % of the tower, p.d how far from the axis
  K.cn = { a: [234, 212, 180], k: M, g: 0, draw: p => { const { d, y, line: s } = p, has = q => s.includes(q);
    if (s.length < 3) return [1, (y - 83) / 2.9 % 2 < 1 ? rust : white];
    if (y > 78 && s.length > 2) { if (has('^')) return [.8, roofing]; if (has('=')) return d < 2 ? [.9, pane, .05] : [1]; if (has('@')) return [1.1, white]; }
    if (y > 56 && !has('H')) return has('*') ? (d % 2 ? [.62, roofing] : [.95, roofing]) : has('/=') ? [.8, roofing] : has('[-') ? [.92] : has('[') ? (on(p, '[]') ? [.6] : [d % 3 ? .62 : .95, pane, .05]) : has('(=') ? [.74] : has('@') ? [1.14, white] : [.56];
    if (y > 65) return [d ? 1.02 : .62];
    if (on(p, '|/\\o')) return [d < 2 ? .98 : 1.1]; if (!d) return [1, [74, 98, 118], .06]; return [d < 3 ? .6 : d < 4 ? .7 : .8]; } };

  // the stadium: white roof panels in nested shells, every seam a thin shadow along the curve, darker towards the rim; below it a concrete ring with piers, dark openings and the hotel's glass in the middle
  K.dome = { a: [206, 204, 198], k: M, g: 0, draw: p => { const m = at(p, 'dome'); if (!p.x && on(p, '=')) { m.n++; m.belt = m.r; } if (m.belt === m.r) return [m.n > 1 ? .9 : 1.06];
    const side = p.w > 20 ? Math.abs(p.x - 32) / 32 : 1;
    if (!m.n) { const x = (p.way === 3 ? .86 : 1) - .2 * side * side, s = (m.r + 3) * .8, u = (p.x - 32) / s, rib = Math.abs(u - Math.round(u)) * s; return on(p, '#') ? [x * .8] : on(p, '"_=/\\') ? [x * .5, [150, 164, 186]] : on(p, '|') ? [x * .74] : m.r > 4 && rib < .5 ? [x * .66, [150, 164, 186]] : [x]; }
    if (m.n > 1) return on(p, 'I_') ? [.92] : on(p, '#') ? [.6, pane, .06] : [.5, shade];
    return on(p, '|') && (side > .36 || p.w < 20) ? [.92] : p.lamp ? (side > .36 ? [.72, [150, 158, 168]] : [on(p, '=') ? 1.1 : .76, [52, 78, 104], .06]) : [.62, [84, 92, 106], .02]; } };

  // TD Terrace: tall silver glass, brighter than the sky behind it. Folded facets lean from floor to floor, a fine line at every fourth floor, the sloping top edged bright
  K.td = { a: [198, 206, 196], k: G, draw: p => { const m = at(p, 'td'); if (on(p, '|_\\.') || p.way === 3) return [1.24, null, .06]; const u = p.x + (m.r % 24 < 12 ? m.r % 24 : 24 - m.r % 24) * .32, k = Math.floor(u / 4.2); return [(k % 2 ? .66 : 1) * (m.r % 4 === 2 ? 1.16 : 1), k % 2 ? [150, 178, 180] : null, .06]; } };

  // RBC Centre: deep blue glass, darker than the sky behind it, a pale light shelf at every second floor
  K.rbc = { a: [36, 62, 112], k: G, draw: p => { const m = at(p, 'rbc'); if (m.r < 2 && p.x < 7) return [.9, roofing, .05]; if (p.way === 1 || p.x > p.w - 3) return [on(p, '#') ? .8 : 1.15, null, .1]; if (m.r === 2) return [1, [150, 178, 204], .1]; return on(p, '|') ? [1.3, null, .1] : m.r % 2 ? [.86, null, .1] : [.8, [104, 146, 190], .1]; } };

  // the Ritz: smoky green glass under a sail, fine uprights, a floor line at every second floor
  K.ritz = { a: [100, 122, 104], k: G, draw: p => { if (p.way === 3 || p.f < 1) return [1.5, null, .14]; if (on(p, '|_I')) return [1.5, null, .12]; if (on(p, '#')) return [.6, null, .08]; return p.way ? [p.f % 2 ? .78 : .98, null, .12] : [(p.x % 2 ? 1.12 : .84) * (p.f % 2 ? .9 : 1.1), null, .12]; } };

  // Simcoe Place: warm pale stone, ribbon windows held by broad piers
  K.simcoe = { a: [204, 184, 152], k: T, g: .03, draw: p => p.way === 3 ? [1.15] : on(p, 'H|') ? [1.06] : on(p, '-+_[]') ? [.96] : p.f % 2 ? [p.x % 4 === 1 ? .8 : .8, p.x % 4 === 1 ? null : pane, .05] : [.86] };

  // Delta: a white frame round two upright sheets of blue glass
  K.delta = { a: [198, 206, 208], k: G, draw: p => p.way === 3 ? [1.15, null, .06] : on(p, '|') ? [1, null, .05] : on(p, '-=') ? [.8, null, .06] : [p.f % 2 ? .82 : 1, [62, 98, 128], .12] };

  // the flats along the quay: balcony slabs in each house's own colour, dark glass set back between them, so every floor is a line
  const flats = (glass, odd, deep) => p => p.way === 3 ? [1.18] : p.night === 73 || p.night === 72 || on(p, '_[]') && !p.lamp ? [1.04] : p.f % 2 === odd ? [p.way === 1 ? 1.06 : 1] : on(p, '|()=') ? [.84] : [deep || .86, glass, .08];
  K.wing1 = { a: [150, 190, 176], k: B, draw: flats([38, 92, 96], 0) };
  K.wing2 = { a: [178, 198, 196], k: B, draw: flats([42, 84, 110], 1) };
  K.qq1 = { a: [206, 172, 126], k: B, draw: flats([74, 72, 72], 0) };
  K.qq2 = { a: [140, 112, 98], k: B, draw: flats([48, 52, 62], 1) };
  K.qq3 = { a: [186, 118, 92], k: B, draw: flats([62, 58, 66], 0) };
  K.club1 = { a: [198, 190, 188], k: B, draw: flats([56, 70, 98], 0) };
  K.club2 = { a: [204, 192, 170], k: B, draw: flats([66, 78, 92], 1) };
  K.club3 = { a: [170, 190, 178], k: B, draw: flats([48, 82, 88], 0) };

  // the Ice pair: rounded and white, slab edges like stacked plates over deep blue glass
  K.ice = { a: [220, 224, 224], k: B, draw: p => { const m = at(p, 'ice'); return p.way === 3 || m.r < 3 ? [m.r === 2 ? .66 : 1.06] : m.r % 2 ? [1] : [on(p, '|') ? .8 : .95, [48, 88, 124], .1]; } };

  // Queens Quay Terminal: a long sand-coloured warehouse, big square windows between piers, green glass on its roof
  K.quay = { a: [200, 170, 124], k: T, g: .03, draw: p => { const m = at(p, 'quay'); return p.way === 3 ? [1.16] : m.r < 4 ? (wall(p) && !on(p, '-') ? [.9, [130, 168, 158], .06] : [.8, [70, 112, 110], .1]) : on(p, 'I+/_=') ? [1.02] : on(p, '-') ? [.92] : [.84, pane, .06]; } };

  K.grey = { a: concrete, k: T, g: .03, draw: p => p.way === 3 ? [1.15] : on(p, '|') ? [1] : p.f % 2 ? [.8, pane, .05] : [.86] };
  K.gap = { a: [52, 92, 130], k: G, draw: p => [p.f % 4 ? .85 : 1.2, null, .12] };
  K.york16 = { a: [64, 122, 124], k: G };
  K.york18 = { a: [84, 122, 128], k: G, draw: p => p.way === 3 ? [1.4, null, .14] : on(p, '|') || p.f % 4 === 2 ? [1.3, null, .12] : [p.x % 2 ? .82 : .96, null, .12] };
  // St. Regis: blue-grey glass, a stone line at every second floor
  K.stregis = { a: [88, 116, 150], k: G, draw: p => p.way === 3 || on(p, '/=+') ? [1, [184, 182, 176], .06] : [.9, null, .12] };
}
