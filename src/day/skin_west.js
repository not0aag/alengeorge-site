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
{ const G = 'glass', T = 'stone', M = 'metal', B = 'slab', concrete = [168, 160, 146], pane = [50, 72, 94], roofing = [104, 110, 118], rust = [196, 74, 48], white = [236, 232, 224], steel = [196, 186, 176];
  const { smooth } = SKY, mod = (a, n) => ((a % n) + n) % n, { walk, fine, block, mast, green } = SKY.skinKit, K = SKY.SKIN, on = (p, s) => s.includes(String.fromCharCode(p.night));
  // the row of the building this cell is in, counted from its top; cells come row by row, so a step back to the left is a new row. Kept on p, which lives as long as one build of the scene
  const at = (p, id) => { const all = p.rows = p.rows || {}, m = all[id] = all[id] || { r: 0, x: -1, n: 0 }; if (p.x <= m.x) m.r++; m.x = p.x; return m; };
  const wall = p => p.night !== 32 && !p.lamp; // structure, as the night sees it

  const smoothTop = d => 1 - Math.min(1, Math.abs(d) / 3);
  // the CN Tower: pale concrete poured in one go. Warm grey concrete: the middle leg and the outer ones bright, the two grooves between them dark (the glass lifts run there); the pod is a pale steel roof, two window bands with a pale floor between, a thick white ring, its underside in shade; the mast is white with three thin red bands and a red tip
  // p.line is the whole row as the night sees it, p.y its height in % of the tower, p.d how far from the axis
  K.cn = { a: [240, 196, 156], k: M, g: 0, draw: p => { const { d, y, line: s } = p, has = q => s.includes(q);
    if (s.length < 3) return [1, y > 98.4 || [89, 92.2, 95.8].some(b => y >= b && y < b + SKY.cnShape.step) ? rust : white];
    if (y > 78 && s.length > 2) { if (has('^')) return [.8, roofing]; if (has('=')) return d < 2 ? [.9, pane, .05] : [1]; if (has('@')) return [1.1, white]; }
    if (y > 56 && !has('H')) return has('*') ? [d % 2 ? .74 : .96, steel] : has('/=') ? [d < 3 ? 1.02 : .84, steel] : has('[-') ? [.92] : has('[') ? (on(p, '[]') ? [.6] : has('=') ? [d % 3 ? .7 : .9, [92, 78, 62], .05] : [d % 3 ? .62 : .95, pane, .05]) : has('(=') ? [1.04, white] : has('@') ? [1.14, white] : [.56];
    if (y > 65) return [d ? 1.02 : .86]; const q = SKY.cnShape, n = q.half(y), v = Math.max(1, Math.round(n * .36)); if (d < v) return [1.06]; if (d === v) return [.6, [84, 88, 98], .06]; const g = smooth(15, 2, y); if (d === n) return [1.12 + .3 * g];
    if (q.hollow(d, y)) return [.46 - .1 * smooth(12, 0, y), [158, 156, 164]]; if (g > .12 && d <= n * .32) return [.96]; return [Math.max(.8 + .1 * (d - 2) / Math.max(1, n - 2), 1.3 * g)]; } }; // the middle leg, the openings, the two outer legs

  // the stadium, as it stands on a summer day: one great white arch with a bright lip, under it a broad grey band in its shade, and below that the smooth white shell of the front panel.
  // Below the belt a ring of sand coloured concrete: piers in an even beat, a few small dark windows, three big blue ones in the middle, a red sign on either side; then the porch, behind a belt of trees (SKY.grove)
  const arc = (a, k, z, h) => t => { const d = t < k ? (k - t) / (k - a) : (t - k) / (z - k); return d >= 1 ? 0 : h * Math.pow(1 - Math.pow(d, 2.05), .62); }, ARC = [arc(0, .45, 1, 1), arc(.12, .52, .935, .75)];
  // how far a point lies inside a curve, in rows, measured square to it, so that a line keeps its width where the curve is steep
  const deep = (f, t, y, w, H) => { const g = Math.abs(f(t + .8 / w) - f(t - .8 / w)) * H / 1.6; return (f(t) * H - y) / Math.sqrt(1 + 2.25 * g * g); };
  // seams between the roof panels: they run together toward the top of their own shell
  const seam = (u, y, mid, half, H, w) => { const k = Math.sqrt(Math.max(.02, 1 - Math.pow(Math.min(1, y / H), 2.05))), n = Math.max(3, Math.round(half * w / 9)), f = x => Math.floor((x - mid) / (half * k) * n + .5); return f(u) !== f(u - 1 / w); };
  const SAND = [236, 184, 134], WHITE = [224, 218, 208];
  // the whole thing is round, so every cell says which way it faces ([west .. east, up]) and the sun walks over it from right to left in the course of the day
  K.dome = { a: [240, 224, 200], k: M, g: 0, draw: p => { const m = at(p, 'dome'), { x0, W, foot, H, peak, first, low } = SKY.DOME, r = peak + m.r, u = (first + p.x + .5 - x0) / W, row = r - foot, s = (u - .5) * 2, side = Math.abs(s);
    if (row < 0) { const y = -row - .5, [a, b] = ARC.map(f => deep(f, u, y, W, H)), v = y / H, turn = (c, h) => { const q = Math.max(-1, Math.min(1, (u - c) / h)); return q * Math.abs(q) * .8; };
      if (a < .8) { const e = turn(.45, .5); return [.96, WHITE, 0, [e, .5 * (1 - Math.abs(e))]]; }; // the bright lip
      if (b < 0) { const k = a / (a - b); return [.74 - .26 * k, [186, 194, 210], 0, [turn(.45, .5) * .7, .36]]; } // the band under it, deeper in shade the nearer it comes to the front panel
      const e = turn(.52, .44); return [(.9 + .06 * smoothTop(b)) * (seam(u, y, .52, .41, H * .75, W) ? .84 : 1), WHITE, 0, [e, (.14 + .4 * Math.min(1, v / .7)) * (1 - Math.abs(e))]]; } // the front panel, its seams a breath darker
    const N = low - foot, x = Math.round((u - .5) * W), bow = [s * side * .75, 0]; if (!row) return [1.12, null, 0, [bow[0], .3]]; if (r === low) return [.96, SAND, 0, [bow[0], .2]];
    if (r > low) return p.lamp ? [.6, [110, 146, 160], .1] : on(p, 'I|') ? [.86, SAND] : on(p, '_') ? [.74, SAND] : r === low + 1 ? [.5, [120, 108, 96]] : [.42, [52, 60, 72], .05]; // the concourse: a deep porch behind pillars
    if (on(p, '|') && !p.lamp && side > .4) { m.pier = m.r * 1000 + p.x; return [1.08, SAND, 0, bow]; } // big square piers, each with its shadow
    if (row === 2 && side > .55 && on(p, '=')) return [.85, [206, 48, 52]]; if (row === 1) return [.56, SAND, 0, bow]; // the shade under the belt
    if (side < .36 && row > 2) return Math.abs(side - .12) * W < 1 ? [.84, SAND, 0, bow] : [[1, .8, .66, .58][row - 3] || .58, [60, 82, 104], [.17, .11, .08, .06][row - 3] || .06, [0, 0]]; // three great windows, sky above, the dark hall below
    if (m.pier === m.r * 1000 + p.x - 1) return [.6, SAND, 0, bow]; if (side > .4 && row === Math.round(N * .6) && mod(Math.floor(side * W / 16 + .3), 2)) return [.62, [62, 76, 92], .06, bow]; return [row % 2 ? .84 : .78, SAND, 0, bow]; } };

  // TD Terrace: deep blue-green silver glass, darker than a cloud and greener than the sky. Three tall flat facets meet in two straight folds that lean a little; white floor lines all the way down, one plant floor under the crown, the curve and both corners edged bright
  K.td = { a: [84, 112, 110], k: G, draw: p => { const m = at(p, 'td'), v = m.r / p.h, u = (p.x + .5) / p.w, silver = [206, 222, 218]; if (p.way === 3 || on(p, '|_\\.') || p.f < (u > (p.w < 20 ? .3 : .55) ? 2 : 1) || !p.x || p.x === p.w - 1) return [p.x > p.w * .8 ? .92 : 1.08, silver, .04];
    if (m.r === Math.round(p.h * .3)) return [p.x % 2 ? .5 : .66, [96, 112, 118], .02]; const a = .3 + .12 * v, b = .7 - .1 * v, e = Math.min(Math.abs(u - a), Math.abs(u - b)) * p.w < .5, k = u < a ? 0 : u < b ? 1 : 2;
    if (m.r % 2 && v > .1) return [[1.12, .92, 1.02][k], [238, 230, 206], .01]; if (e) return [.74, [134, 162, 160], .04]; return [[.84, .56, .7][k], null, [.05, .02, .035][k]]; } };

  // RBC Centre: grey green glass, darker than the sky behind it, a paler crown, a light shelf at every second floor; where it is narrow, at every third, and one bright corner
  K.rbc = { a: [80, 110, 112], k: G, draw: p => { const m = at(p, 'rbc'), thin = p.w < 14; if (m.r < 2 && p.x < 7) return [.9, roofing, .05]; if (thin) return p.way === 3 || m.r === 2 ? [1.2, [212, 226, 238], .03] : !p.x || p.x === p.w - 1 ? [1.05, [170, 200, 232], .03] : m.r < 5 ? [.94, [138, 164, 156], .03] : m.r % 3 === 0 ? [.84, [116, 146, 142], .03] : [.72, [68, 96, 100], .03]; // so few letters: a dark slab with a pale line round it, or it is lost in the sky
    if (p.way === 1 || p.x > p.w - 3) return [on(p, '#') ? .8 : 1.15, null, .1]; if (m.r > 1 && m.r < 5) return [m.r === 2 ? 1 : .86, [150, 172, 166], .06];
    if (on(p, '|')) return [1.5, null, .12]; if (m.r > 9 && (m.r - 10) % 14 === 0) return [p.x % 2 ? .5 : .8, [86, 100, 120], .02]; const bay = p.x < p.w * .3 ? .3 : p.x < p.w * .6 ? .14 : .22; return m.r % 2 ? [.72, null, bay * .5] : [.8, [112, 142, 142], .06]; } };

  // the Ritz: smoky grey green glass under a pale blank screen, floor by floor, the panes a little shifted; below the plant floor the hotel, greyer
  K.ritz = { a: [116, 132, 100], k: G, draw: fine('ritz', { mech: [.62] }, (p, m) => { const f = m.top < 0 ? 0 : p.f, hotel = f > p.h * .62, cap = Math.max(2, Math.round(p.h * .08)); if (p.way === 3 || f < cap) return [p.way === 1 ? .74 : 1, [212, 194, 172], .02]; if (f === cap) return [.62, null, .03]; const v = f % 2 ? .72 : hotel ? 1.04 : (m.u * 3 + (f >> 1) * 2) % 5 < 2 ? 1.4 : 1.02; return [v * (p.way ? .8 : 1), hotel ? [140, 134, 122] : null, .05]; }) };

  // Simcoe Place: a great square frame of pale stone, a dark recess all the way round inside it, and in the opening one smooth sheet of blue glass that takes the sky. n: how wide the front is, from its first whole row, for the flats on the quay hide a part of it
  K.simcoe = { a: [230, 212, 184], k: G, g: .03, draw: p => { const m = walk(p, 'simcoe'); m.n = Math.max(m.n || 0, m.end + 1); if (p.way === 3 || m.top < 0) return [1.08, null, .03]; if (p.way) return [.66, null, .03]; const n = m.n || p.w, e = Math.min(p.x, n - 1 - p.x), leg = Math.max(1, Math.round(n * .075)), cap = Math.max(1, Math.round(p.h * .05)), gap = Math.max(1, Math.round(n * .1)), lid = Math.max(1, Math.round(p.h * .07));
    if (e < leg || p.f <= cap) return [p.x < leg ? 1.06 : 1, null, .03]; if (e < leg + gap || p.f <= cap + lid) return [.8, [58, 58, 88], .02]; return [p.f % 4 === 1 ? 1.06 : .94, [92, 132, 172], .22]; } };

  // Delta: a pale frame round two upright sheets of glass, the left one full of sky, the right one dark
  K.delta = { a: [214, 210, 196], k: G, draw: fine('delta', { mech: [.5], group: [5, [1, .84]] }, (p, m) => p.way === 3 ? [1.15, null, .06] : on(p, '|') ? [1, null, .05] : on(p, '-=') ? [.8, null, .06] : p.way === 1 ? [p.f % 2 ? .7 : .84, [40, 68, 94], .05] : [p.f % 2 ? .86 : .94, [132, 162, 204], .16]), roof: () => block(1, 2) };

  // the flats along the quay: balcony slabs in each house's own colour, dark glass set back between them, so every floor is a line. A divider between two flats stands in the shade of the slab above; the corner flat has more glass and is lighter; the top floor is set back
  const flats = (id, awn, glass, odd, o = {}) => fine(id, { awn, mech: [.5], par: 1 - odd, group: [6, [1, .82, 1.1]], ...o }, (p, m) => p.way === 3 ? [1.18] : p.w < 11 ? p.f % 2 === odd ? [p.way ? .7 : 1] : [p.way ? .7 : 1, glass, p.way ? .04 : m.u ? .1 : .16] : p.night === 73 || p.night === 72 || on(p, '_[]') && !p.lamp ? [1.04] : p.f % 2 === odd ? [p.way === 1 ? 1.06 : p.f > 1 || p.w < 10 ? .98 : .8] : on(p, '|()=') ? [.84] : p.way ? [.8, glass, .1] : m.u % 3 === 0 && m.v > 1 && p.w > 9 ? [.42] : m.v === 1 || m.v === 2 ? [1.3, glass, .2] : [.8, glass, .1]);
  // Harbourpoint, three towers of one family in front of the CN Tower, all of masonry, each with its own front. quayside: what they share: a parapet, a lift house of darker brick with a cap, a side in quiet floors
  const quayside = (id, o, front) => fine(id, o, (p, m) => p.way === 3 ? [1.16, o.rim] : m.top < 0 ? [on(p, '_') ? .66 : on(p, '[') ? 1.1 : .92, o.house] : p.way ? [p.f % 2 ? .66 : .78, o.side] : p.f < 1 ? [1.1, o.rim] : front(p, m));
  // the tall sand coloured one: smooth walls from the ground to the roof, a broad blank bay on the left, and tall dark slots of windows between the piers
  K.qq1 = { a: [248, 184, 124], k: B, draw: quayside('qq1', { awn: [186, 62, 48], house: [204, 128, 84], mech: [.46], steel: [168, 134, 98], lit: 1.1, dim: .9 }, (p, m) => { const n = m.u + m.v + 1, bay = Math.max(1, Math.round(n * .26)), k = m.u - bay; return k < 0 || !m.v || k % 2 ? [k < 0 ? 1.02 : .94] : p.f < 3 ? [.86] : [p.f % 2 ? .92 : .74, [82, 80, 84], .07]; }) };
  // the brown one: two shoulders of brick, and between them cream balconies over deep shade
  K.qq2 = { a: [190, 112, 82], k: B, draw: quayside('qq2', { awn: [222, 190, 140], house: [150, 96, 78], mech: [.46], steel: [146, 88, 68], lit: 1.12, dim: .86 }, (p, m) => { const n = m.u + m.v + 1, arm = n > 9 ? 2 : 1; return m.u < arm || m.v < arm ? [1] : p.f < 2 ? [.86] : p.f % 2 ? [.8, [70, 74, 88], .1] : [.98, [232, 190, 144]]; }) };
  // the low one: olive stone with square windows in pairs, a pale corner, and a redder wing of balconies turned to the east
  K.qq3 = { a: [212, 152, 100], k: B, draw: quayside('qq3', { awn: [226, 214, 190], house: [206, 124, 78], side: [178, 104, 78], mech: [], lit: 1 }, (p, m) => !m.u ? [1.08, [236, 194, 138]] : m.u % 3 === 0 ? [.96] : p.f % 3 ? [p.f % 3 === 1 ? .74 : .92, [76, 80, 78], .05] : [.9]) };
  // the WaterClub pair, read upright: cream piers over grey green glass, one white rib from the ground to the roof, a white belt at every fourth floor. Each turns its round corner of balconies outward (wing1 left, wing2 right), e counts from there.
  // The crown is stepped: a glass top floor under a cream rim, the lift house, a white canopy whose wing thins out to its raised tip
  const blinds = (x, f, s) => SKY.hash(x, f >> 1, 31 + s) > .9; // drawn blinds, two floors high
  const club = (id, awn, flip, tone) => { const cream = [246, 224, 184], white = [255, 242, 214], pane = [66, 92, 80], rail = [146, 166, 138]; return fine(id, { awn, lit: 1, dim: 1 }, (p, m) => { const n = p.w - Math.max(1, Math.round(p.w * .3)), e = flip ? n - 1 - p.x : p.x, small = n < 7, f = m.r - m.top;
      if (m.top < 0) return on(p, '[]') ? [p.night === 91 ? 1.1 : .74, [240, 206, 164], .02] : on(p, ':') ? [.66, pane, .06] : on(p, "-'_") ? [[1.1, .8, .5]["_-'".indexOf(String.fromCharCode(p.night))], white, .02] : [1.16 - .02 * p.x, white, .02];
      if (p.way === 3) return [p.x < n ? 1.08 : .82, cream, .02]; const belt = f % 4 === 0, slab = f % 2 === 0;
      if (p.way) { const s = p.x - n; return belt ? [.94 - .08 * s, cream, .02] : flip && !s ? (slab ? [.96, cream, .02] : [.6, rail, .05]) : s === p.w - n - 1 ? [.7, cream, .02] : [slab ? .6 : .5, pane, .04]; }
      if (e === (small ? 2 : 4)) return [1.22, white, .02]; if (belt) return [e ? 1 : .9, cream, .02]; if (f === 1) return e && e < n - 1 ? [.7, pane, .14] : [1, cream, .02];
      if (e === 0) return slab ? [.84, cream, .02] : [.58, rail, .05]; if (e === n - 1) return [.96, cream, .02]; if (e === 1 && !small) return slab ? [1.04, cream, .02] : [.74, rail, .06]; if (tone && e === 2) return [.76, [206, 198, 166], .02];
      return blinds(p.x, f, tone) ? [.64, [186, 176, 144], .03] : [slab ? .6 : .68, pane, slab ? .05 : .08]; }); };
  K.wing1 = { a: [216, 210, 170], k: M, draw: club('wing1', [226, 206, 160], false, 0) };
  K.wing2 = { a: [216, 210, 170], k: M, draw: club('wing2', [206, 84, 60], true, 3) };
  // the first drum of Harbourpoint: a wide round of grey blue glass behind fine pale uprights, which crowd together where it turns away; the sky stands in the middle of it. On top a rim, a pale storey set back, a sand coloured lift house
  K.club1 = { a: [150, 166, 200], k: M, draw: fine('club1', { awn: [120, 136, 160], lit: 1, dim: 1 }, (p, m) => { const s = ((p.x + .5) / p.w - .5) * 2, e = Math.abs(s), bow = [s * e * .8, 0], sand = [226, 208, 186], pale = [204, 200, 200], glass = [84, 94, 118], turn = 1 - .34 * Math.pow(e, 2.6) - .1 * Math.max(0, s);
    if (m.top < 0) return [on(p, '_n') ? 1.04 : on(p, '0:') ? .62 : .9, sand, .02]; const f = m.r - m.top; if (p.way === 3) return [f ? .92 : 1.06, pale, .03, [bow[0], .25]]; if (f === 1) return [m.u % 3 === 1 ? .56 : .92, m.u % 3 === 1 ? glass : sand, .03, bow];
    const sky = Math.pow(1 - Math.min(1, Math.abs(s + .12)), 2); return p.x % 2 ? [(f % 3 ? .9 : 1) * turn, pale, .03, bow] : e > .9 ? [.56, pale, .03, bow] : [((f % 3 ? .54 : .84) + .16 * sky) * turn, glass, .03 + .13 * sky, bow]; }) };
  // Harbour front pair behind the Terminal, both round: the light runs over them as over a drum. turn: how far a wall at s (-1 .. 1 across the drum) looks away
  const turn = s => [Math.sign(s) * s * s * .8, 0], over = s => 1.06 - .34 * Math.pow(Math.abs(s + .2) / 1.2, 2.2);
  // the broad one: thin pale floors on cool glass, a tall strip in the middle that is all sky, and to the right of it warm balconies; a cream ring of penthouses behind the shelf of the roof
  K.club2 = { a: [198, 192, 190], k: B, draw: fine('club2', { awn: [62, 122, 104], lit: 1, dim: 1 }, (p, m) => { const n = p.w, x = p.x, s = (x + .5) / n * 2 - 1, f = m.r - m.top, v = over(s), a = Math.round(n * .44), z = a + Math.max(1, Math.round(n * .2)), w = Math.max(0, Math.min(1, s * 1.7 - .1)), tint = (c, e) => c.map((k, j) => k + (e[j] - k) * w);
    if (m.top < 0) return on(p, ':|0') && m.r > 1 && !on(p, '|') ? [.6, [82, 78, 80], .05] : [m.r ? .96 : 1.08, [244, 212, 168], .02, turn(s)]; if (p.way === 3) return [1.1, [222, 218, 214], .03]; if (p.way) return [.7];
    if (f < 3) return [f === 1 ? .52 : .95, f === 1 ? [84, 92, 108] : null, f === 1 ? .1 : .02, turn(s)];
    if (x >= a && x < z) return f % 2 ? [1, [140, 156, 178], .22, [0, 0], G] : [1, [178, 186, 200], .12, [0, 0], G];
    return f % 2 ? [.9 * v, tint([80, 88, 104], [112, 88, 70]), .11 - .07 * w, turn(s)] : [.92 * v, tint([194, 194, 202], [232, 194, 148]), .03, turn(s)]; }) };
  // the slim one: a smooth drum of pewter glass between three bright uprights, and leaning on its left a lower, flat, darker wing; on the roof a silver drum and a dark flat disc
  K.club3 = { a: [186, 184, 188], k: G, draw: fine('club3', { awn: [214, 150, 70], lit: 1, dim: 1 }, (p, m) => { const w = Math.round(p.w * .22), n = p.w - w, q = p.x - w, s = (q + .5) / n * 2 - 1, f = m.r - m.top, v = over(s);
    if (m.top < 0) return p.x < p.w * .56 ? [1.12, [216, 218, 224], .06, [0, .2], M] : [m.r < 2 ? .8 : .62, [92, 94, 102], .03, [0, 0], M];
    if (p.way === 3) return [q < 0 ? .8 : 1.1, [206, 206, 210], .04, null, B]; if (p.way) return [.7]; if (q < 0) return [f % 2 ? .62 : .86, f % 2 ? [58, 66, 84] : [122, 126, 142], f % 2 ? .08 : .03, null, B];
    if (f === 1) return [.6, [74, 80, 94], .1, turn(s)]; if (q % 4 === 2) return [1.02 * v, [222, 216, 210], .04, turn(s), M];
    return [(f % 4 === 2 ? .66 : .92) * v, s > .45 ? [168, 146, 134] : [140, 142, 150], (s > .45 ? .06 : .13) * (f % 4 === 2 ? .5 : 1), turn(s)]; }) };

  // Ice: a dark flat disc, under it a drum half beige panel, half dark glass; then pale slab edges over blue-green glass, the far half in shade
  K.ice = { a: [204, 210, 204], k: B, draw: p => { const m = at(p, 'ice'), round = 1 - .42 * Math.pow(Math.abs((p.x + .5) / p.w - .42) * 1.72, 2.4); return p.way === 3 || m.r < 3 ? [m.r === 2 ? .6 : .92, [124, 128, 136], .03] : m.r > 3 && m.r < 8 ? (p.x < p.w * .45 ? [m.r % 2 ? 1 : .84, [218, 188, 146], .02] : [m.r % 2 ? .9 : .7, [62, 78, 92], .06]) : m.r % 2 ? [.98 * round * (p.x < p.w * .5 ? 1 : .8)] : [.95 * round, p.x % 4 === 1 && p.w > 9 ? [92, 134, 146] : [52, 88, 102], p.x < p.w * .5 ? .16 : .06]; } }; // light runs round the drum

  // Queens Quay Terminal: a long warehouse of pale sand concrete, cast as one even grid: broad piers, broad floors, and in every opening one big dark green pane. A plain stair tower closes it on the right, a bright cornice on top; above that two set-back houses of green glass with a dark court between them.
  // F is where the front begins, k counts along it, y down from the cornice, g up from the ground
  K.quay = { a: [238, 188, 130], k: T, g: .03, draw: p => { const m = at(p, 'quay'), y = m.r - 4, g = p.h - 1 - y, mint = [138, 168, 140], pale = [180, 202, 172], leaf = [84, 132, 104], pane = [48, 92, 88]; if (y === 1 && !p.way && m.F == null) m.F = p.x;
    if (y === -4) return [1, [214, 152, 140]]; if (y < 0) return on(p, '/\\') || y === -3 && wall(p) ? [1.02, pale, .03, null, G] : p.x > p.w * .57 && p.x < p.w * .69 ? [.6, [58, 96, 92], .06, null, G] : on(p, '|+') ? [.96, pale, .06, null, G] : [y === -1 ? .74 : .9, y === -1 ? leaf : mint, .06, null, G];
    if (y === 0) return [1.2]; const h0 = Math.round(p.w * .1), h1 = Math.round(p.w * .42), i = p.x - h0; if (g < 3 && i >= g && p.x < h1) return i === g || g === 2 ? [1, pale, .1, null, G] : [i % 3 ? .7 : .92, i % 3 ? [62, 122, 98] : mint, .06, null, G]; // the glass hall at its foot
    const k = p.x - m.F, n = p.w - m.F, open = y % 2 === 1; if (m.F == null || k < 0) return p.way === 3 && y < 3 ? [1.04] : open && p.x % 2 ? [.6, pane, .05, null, G] : [.8]; // the flank
    if (k >= n - 3) return [k === n - 2 && open && g ? .5 : k === n - 3 ? .92 : 1.08, k === n - 2 && open && g ? pane : null]; // the stair tower
    if (k % 4 === 0) return [1.08]; return !g ? [.62, [58, 66, 66], .05, null, G] : open ? [.72, pane, k % 4 === 1 ? .1 : .16, null, G] : [.98]; } };

  // 16 York: dark teal glass, seen only in the gap beside Ice
  K.york16 = { a: [44, 82, 92], k: G, g: .1 };
  // 18 York: a flat crown of grey brown slats over blue glass
  K.york18 = { a: [84, 108, 156], k: G, draw: fine('york18', { mech: [.4], group: [4, [1, .84, 1.06]] }, (p, m) => p.way === 3 || p.f < p.h * .1 ? [p.way === 3 ? .98 : p.f % 2 ? .8 : .96, [128, 116, 112], .02] : on(p, '|') || p.f % 4 === 2 ? [1.25, null, .1] : [m.u % 2 ? .76 : .92, null, m.u < p.w / 2 ? .2 : .1]) };
  // St. Regis: blue grey glass, a stone line at every second floor
  K.stregis = { a: [112, 124, 134], k: G, draw: p => p.way === 3 || on(p, '/=+') ? [1, [184, 182, 176], .06] : [.9, null, .24] };

  // the back row, seen through three kilometres of summer air: pale, soft, each house in a tint of its own, a faint line now and then and nothing more. The mirror value takes the colour of the sky low over the horizon, which is what haze does
  const hazy = (a, every = 3, g = .3) => ({ a, k: G, draw: p => p.way === 3 ? [1.08, null, g] : p.way ? [.62, null, g * .8] : [p.f % every === every - 1 ? 1.06 : .92, null, g] });
  for (const [id, a, n, g] of [['far1', [112, 128, 148], 4], ['well', [104, 134, 146], 3], ['canada1', [138, 148, 160], 3], ['canada2', [148, 150, 158], 4], ['hve1', [152, 150, 150], 3], ['hve2', [146, 142, 146], 4], ['king1', [112, 124, 148], 5, .32], ['king2', [96, 128, 160], 3, .34], ['king3', [142, 150, 160], 4, .32], ['nobu', [136, 138, 150], 3, .32], ['nobuW', [120, 132, 152], 4, .36], ['nobuE', [112, 132, 156], 4, .36], ['riu', [128, 138, 152], 5, .38], ['front300', [146, 154, 164], 4, .3], ['festival', [112, 142, 150], 3, .34], ['grey', [196, 160, 164], 4, .1], ['gap', [92, 124, 152], 4, .32]]) K[id] = hazy(a, n, g || .26);
  // nearer or plainly of another stuff than their neighbours, so the haze leaves them their own colour. up: the uprights the night letters draw
  const hue = (a, line, o = {}) => ({ a, k: G, draw: (p, m = walk(p, 'hue')) => { const up = p.night === 124 && m.u > 0; if (o.cap && !p.way && m.top < 0) return p.x === 1 ? [.8, [120, 124, 128], .05] : [1, o.cap, .04]; if (p.way === 3) return [1.1, line, .1]; if (p.way) return [.58, null, .1]; return o.blank && m.u >= p.w * o.blank ? [1.04, line, .1] : up || p.f % o.n === o.n - 1 ? [.94, line, .1] : [.9, null, o.g || .14]; } });
  K.king1 = hue([92, 84, 86], [158, 152, 150], { n: 9, cap: [238, 176, 92] }); // dark brown-grey behind white uprights, a sand coloured box on the roof
  K.king3 = hue([128, 152, 176], [196, 204, 212], { n: 4, blank: .5, g: .2 }); // pale glass on the left, a white wall on the right
  K.nobu = hue([100, 88, 88], [142, 128, 124], { n: 3 }); // brown-grey frames
  K.nobuW = hue([62, 82, 116], [92, 112, 144], { n: 4 }); K.nobuE = hue([72, 94, 122], [98, 122, 150], { n: 4 }); K.festival = hue([58, 98, 108], [104, 142, 148], { n: 4 }); // navy glass, and the film tower's dark teal
  K.city1 = hue([92, 128, 122], [176, 188, 180], { n: 3, g: .2 }); K.green = hue([88, 122, 112], [150, 168, 158], { n: 3, g: .18 }); // the green glass of the railway lands, pale floor edges
}
/* The golden hour on glass and on the white roof (mix.js, solid): c  the light in the shade, as a share of the soft light, g  the sky that stands in the glass, s  tint of the low sun, round  a drum. Only what looks west turns gold */
SKY.EVE = { dome: { c: [1.6, 1.44, 1.88], g: [120, 110, 160], s: [1.34, 1.56, 1.62] }, club1: { c: [1.04, 1.16, 1.62], g: [100, 116, 176], round: 1 }, club2: { c: [1.24, 1.14, 1.5], g: [146, 128, 188], round: 1 }, club3: { c: [.94, 1.12, 1.36], g: [84, 122, 160], round: 1 }, tenyork: { c: [.98, 1.14, 1.54], g: [92, 122, 184] },
  oneyork: { c: [1.1, 1.1, 1.3], g: [112, 112, 156] }, york18: { c: [.94, 1.06, 1.4], g: [88, 98, 156] }, york16: { c: [.9, 1.2, 1.5], g: [76, 116, 160] }, ice: { c: [.98, 1.2, 1.36], g: [84, 130, 164], round: 1 } };
