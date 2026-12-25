/* What the buildings are made of, seen by daylight: the east side. Every pattern hangs on the letters of the night picture, as in skin_core.js: a pier, a slab or an edge at night is the bright material, a pane is dark glass. */
{ const G = 'glass', B = 'slab', T = 'stone', pane = [48, 70, 92], white = [232, 232, 226], roofing = [108, 112, 118];
  const { fine, block, mast, green } = SKY.skinKit, K = SKY.SKIN, on = (p, s) => s.includes(String.fromCharCode(p.night)), wall = p => p.night !== 32 && !p.lamp;
  // what has been passed so far in this row; cells come row by row, so a step back to the left is a new row
  const at = (p, id) => { const all = p.rows = p.rows || {}, m = all[id] = all[id] || { r: 0, x: -1, n: 0, last: 0 }; if (p.x <= m.x) { m.r++; m.n = m.last = 0; } m.x = p.x; return m; };

  // CIBC Square: glass cut like a gem. The seams that glow at night are thin silver by day; the facet leaning up holds the bright sky, the one leaning down the dark city, the ones beside them lie between. West tower blue, east tower silver green
  const gem = (id, seam, up, down, side) => p => { const m = at(p, id); if (p.way === 3 || p.f < 1) return [1.05, seam, .08]; if (p.way === 1) return [p.f % 2 ? .74 : .86, side, .1];
    if (p.lamp && on(p, '*/\\')) { m.n++; m.last = p.night === 42 ? (p.x < p.w * .3 ? 92 : 1) : p.night; return [1.25, seam, .04]; } if (p.way === 2) return [on(p, '|') ? 1.05 : .8, on(p, '|') ? seam : side, .1]; if (on(p, 'I|')) return [.95, seam, .08];
    const k = m.n === 1 && m.last === 47 ? 0 : m.n === 1 && m.last === 92 ? 1 : 2; return [p.f % 2 ? .9 : 1.04, [up, down, side][k], [.12, .05, .09][k]]; };
  // the same on a narrow tower: one silver line from side to side and back (SKY.zig), bright glass right of it, deep glass left of it
  const facets = (id, turned, seam, right, left, wide) => p => { if (p.w > 8) return wide(p); if (p.way === 3) return [1.15, seam, .03]; const [e] = SKY.zig(p.x, p.f, p.w, turned); return e === 0 ? [1, seam, .04] : e > 0 ? [p.f % 2 ? .94 : 1.04, right, .08] : [p.f % 2 ? .9 : 1, left, .03]; };
  K.cibcL = { a: [134, 164, 180], k: G, draw: facets('cibcL', 0, [206, 226, 238], [84, 128, 176], [30, 56, 98], gem('cibcL', [236, 246, 255], [92, 134, 172], [30, 54, 90], [50, 80, 118])), roof: ({ w }) => block(w * .55, 2, .7) };
  K.cibcR = { a: [150, 174, 186], k: G, draw: facets('cibcR', 1, [252, 246, 226], [158, 182, 172], [66, 92, 92], gem('cibcR', [255, 250, 232], [34, 60, 68], [158, 176, 160], [80, 112, 110])) };

  // Scott Street: pale balconies in even floors, windows set back between them
  K.scott = { a: [222, 208, 190], k: B, draw: fine('scott', {}, p => p.way === 3 ? [1.2] : wall(p) ? [p.f % 2 ? .72 : 1.02] : p.f % 2 ? [.8, pane, .05] : [.9]) };

  // the L Tower: a curved blade of sea-blue glass. The curl on its back is bright, floors are fine pale lines
  K.ltower = { a: [50, 112, 128], k: G, draw: (a => p => { const m = at(p, 'ltower'); if (on(p, '/(,') || on(p, '|') && !m.n) { m.n = 1; m.last = 1; return [1.1, white, .05]; } if (m.last) { m.last = 0; if (p.way !== 3 && !on(p, '|')) return [p.f % 4 === 1 ? 1.15 : 1, [226, 236, 234], .05]; } return p.w > 7 ? a(p) : on(p, '|') ? [.8, [176, 214, 212], .05] : [p.f % 4 === 1 ? 1.15 : .8, [26, 96, 110], .06]; })(fine('ltower', { group: [5, [1, .84, 1.06]] }, (p, m) => p.way === 3 || on(p, '/') ? [1, white, .08] : on(p, '|') ? [.86, [200, 220, 216], .08] : on(p, '-=') ? [1.24, null, .1] : [p.f % 2 ? .78 : .92, null, m.u % 5 > 2 ? .15 : .07])) };

  // Sky Tower, the tallest at the right: white fins from foot to head, a white belt every few floors, clear dark glass between, so it is a drawn column and never a piece of sky
  K.sky = { a: [250, 234, 208], k: G, g: .04, draw: p => { if (p.way === 3) return [1.12]; if (p.w < 9 && p.night !== 42) { const belt = p.night === 61 && p.lamp; if (belt) return [1.05]; if (p.way === 2) return [p.f % 2 ? .62 : .7, [150, 168, 180], .04]; if (on(p, '|/\\()')) return [1.08]; return [p.f % 2 ? .9 : 1, [32, 60, 82], .05]; } if (p.way === 2) return [on(p, '|=') ? .8 : .56]; if (on(p, '|()')) return [1.02]; if (on(p, '=')) return [.96]; if (on(p, '-')) return [.62, [168, 184, 190], .06]; return [1, p.f % 2 ? [44, 72, 88] : [54, 86, 100], p.x < p.w * .55 ? .22 : .1]; } };

  // the Star: heavy brown concrete, everything twice the size of its neighbours: thick piers, windows two rows tall sunk deep between them, a dark slot under the parapet
  K.star = { a: [186, 128, 92], k: T, g: .03, draw: fine('star', { awn: [90, 132, 120], lit: 1.1, dim: 1 }, (p, m) => p.way === 3 ? [1.2] : p.way ? lie(p.f % 3 !== 1 && p.x % 2 ? [.5, [58, 50, 52]] : [.66], -.8) : p.f === 2 ? [.46, [70, 54, 50]] : m.u % 3 === 0 ? [1.04] : p.f % 3 === 1 ? [.8] : [.66, [42, 48, 62], .06]), roof: ({ w }) => [...block(w * .4, 2, .75)] };
  K.prestige = { a: [206, 204, 214], k: B, draw: p => p.way === 3 ? [1.1] : p.f % 2 ? [p.way ? .56 : .8] : [p.way ? .5 : .72, [96, 108, 136], .08] }; // white balcony slabs over grey glass
  // Sugar Wharf's two tall ones: white balcony guards gathered in drifting patches, like clouds, over blue grey glass
  const cloud = p => p.way === 3 ? [1.05] : on(p, '=') ? [p.way ? .66 : .94] : [p.way ? .56 : p.f % 2 ? .84 : .74, [92, 116, 146], .08]; K.sugar1 = { a: [208, 212, 224], k: B, draw: cloud }; K.sugar2 = { a: [200, 212, 222], k: B, draw: cloud };

  // Pinnacle: grey-green balconies, belts at every third or fourth floor, one white spine from top to bottom
  K.pinnacle = { a: [98, 146, 118], k: B, draw: fine('pinnacle', { mech: [.55], par: 1, lit: 1.15 }, (p, m) => p.way === 3 ? [1.15] : on(p, 'IH') ? [1, [250, 236, 212]] : on(p, '=') && !p.lamp ? [1.16] : p.f % 2 ? [.9, [38, 74, 70], m.u % 4 === 2 ? .2 : .08] : [p.way ? .7 : .84]), roof: ({ w }) => mast(w * .72, 1) };

  // the teal one: a round tower, pale balcony rings over deep sea green glass, bright where it bows towards us and turning away on both sides, under a white visor; before it a lower block in a white frame, a band of shade under its own visor
  K.teal = { a: [138, 198, 182], k: B, g: .04, draw: fine('teal', { awn: [222, 206, 170], lit: 1, dim: 1 }, (p, m) => { const s = at(p, 'teal'), n = p.w - Math.max(1, Math.round(p.w * .16)), e = Math.max(4, Math.round(n * .72)), u = m.u, odd = p.f % 2, deep = [18, 84, 88], cream = [238, 236, 220]; if (on(p, '/') && !p.lamp && !s.y) s.y = s.r; const d = s.y ? s.r - s.y : -1;
    if (p.way === 3) return p.x < p.w * .3 && s.r ? [.7, [84, 120, 66]] : [1.1, cream]; if (p.way) return lie(odd ? [.6, deep] : [.6], -.9);
    if (d >= 0 && u <= e) return !d ? [1.12, cream] : u === 0 || u === e ? [1, cream] : d === 1 ? [.6, deep] : d % 2 ? [.78, [92, 158, 146], .04] : [u % 4 === 0 ? .7 : .8, [36, 78, 84], .1]; if (d > 0) return lie(odd ? [.55, deep] : [.6], .7);
    const t = (u - (n - 1) / 2) / (n / 2), k = 1 - .3 * t * t; return lie(odd ? [.9 * k, deep, .05 + .12 * Math.exp(-Math.pow((t + .3) / .3, 2))] : [1.08 * k], t * .9); }) };

  // Harbour Square: long balconies, floor over floor. A is grey, B is grey with a cream edge and a flank of turquoise glass, C is told below. Dividers between the flats stand in shade, the corner flats have more glass
  const long = (id, o, glass, pier, wing) => fine(id, o, (p, m) => { const a = wing && p.x > p.w * .69 ? wing : null; if (p.way === 3) return [1.16, a]; if (p.way === 1) return [p.f % 2 ? .62 : .8, a]; if (p.way === 2) return p.f % 2 ? [.7, glass, .04] : [.72];
    if (on(p, '|') && !p.lamp) return [pier, a]; return p.f % 2 ? [m.v > 0 && m.v < 3 ? 1.2 : .9, glass, m.v > 0 && m.v < 3 ? .18 : .06] : [.98, a]; });
  // A: weathered grey brown concrete. Unbroken balconies from the corner to a blank cream lift spine, the last bay behind it in shade
  K.hsqA = { a: [142, 106, 78], k: B, draw: fine('hsqA', { awn: [150, 60, 48], lit: 1 }, p => { const s = Math.round(p.w * .62); if (!p.way && !p.f) return [.8, [120, 108, 98]]; if (p.way === 3) return [p.x < s ? 1.12 : 1.3]; if (p.way) return [p.f % 2 ? .46 : .62];
    return !p.x ? [1.2] : p.x === s ? [1.12, [236, 208, 164]] : p.x > s ? [p.f % 2 ? .5 : .72] : p.f % 2 ? [.62, [70, 56, 50], .03] : [1.04]; }) };
  // B: paler, cooler concrete. Balconies on the left two thirds, then a smooth cream end wall with one small window to a floor; round the corner a flank of deep turquoise glass between pale floors. On the roof a plant house with a blue end
  K.hsqB = { a: [190, 184, 176], k: B, draw: fine('hsqB', { awn: [58, 92, 140], lit: 1 }, p => { const s = Math.round(p.w * .56), cream = [246, 214, 164]; if (!p.way && !p.f) return p.x > p.w * .45 ? [1, [44, 104, 156]] : [.72]; if (p.way === 3) return [1.16, p.x >= s ? cream : null];
    if (p.way === 1) return p.x < p.w * .8 ? [.92, cream] : p.f % 2 ? [.9, [24, 74, 86], .1] : [.86, [112, 140, 138], .03]; if (p.way) return [.6];
    return !p.x ? [1.14] : p.x >= s ? p.f % 2 && p.x === s + 1 ? [.8, [104, 96, 88], .06] : [1.02, cream] : p.f % 2 ? [.72, [66, 74, 84], .08] : [.94]; }), roof: ({ w }) => block(w * .68, 2, .9, [44, 104, 156]) };
  // Harbour Square C, the long one, a wall that turns: a far end facing away, a tan stair core from the ground to the roof, the brown front in stacks of balconies with a pale belt every fourth floor, a bay that curves back into shade, then the sand coloured end wing that steps forward and stands on the ground. Before it a low deck of slanting fins under trees, a pool among them
  const sand = [238, 176, 122], umber = [172, 118, 80], den = [84, 62, 52], leaf = [[66, 112, 48], [48, 88, 42], [84, 128, 56]], lie = (q, b) => { q[1] = q[1] || null; q[2] = q[2] == null ? .03 : q[2]; q[3] = [b, 0]; return q; };
  const bank = fine('hsqC', { lit: 1, dim: 1 }, (p, m) => { const s = Math.max(1, Math.round(p.w * .1)), n = p.w - s, u = p.x - s, [a, z, e] = [.1, .62, .77].map(k => Math.round(n * k)), f = p.f, odd = f % 2;
    if (p.way === 3) return u >= e ? [1.12, sand] : u > z ? [.8, sand] : [1, sand]; if (p.way === 2 || u < a) return lie(odd ? [.95, den] : [.66], -.8);
    if (u >= e) return u === e ? lie([1.14, sand], .3) : f === 1 ? [.6, den] : lie(odd ? (u - e) % 3 === 2 ? [.98, sand] : [1, [116, 88, 68], .06] : [u === n - 1 ? .86 : 1.04, sand], .3);
    if (u > a && f === 1) return lie([.7, den], -.2); if (u === a) return lie([1.12, sand], -.2);
    if (u > z) { const k = (u - z) / Math.max(1, e - z); return lie(odd ? [.8 - .3 * k, den] : [(f % 4 ? .6 : .76) - .3 * k], -.3 - .5 * k); }
    const post = (u - a) % 5 === 0, g = 1 - .16 * (u - a) / (z - a); return lie(post ? [.86 * g] : odd ? [1.4 * g, den, .06] : f % 4 ? [.74 * g] : [1.12 * g], -.2); });
  K.hsqC = { a: umber, k: B, draw: p => { const q = bank(p), m = p.walks.hsqC, d = m.r - m.low, e = p.w * .79; if (p.x > e || p.way === 3 && m.low < 0) return q; const tree = SKY.noise(p.x * .55 + 7, 4.5), crown = tree > .52 && p.x > 1; if (m.low < 0 && m.r - m.top === p.h - 5 && crown) { return [.7 + .5 * tree, leaf[p.x * 5 % 3], .02, [0, .5], 'leaf']; }
    if (m.low >= 0 && d >= 0) { if (d < 1) return Math.abs(p.x / e - .56) < .1 ? [.95, [66, 146, 160], .12] : [.8 + .4 * tree, leaf[p.x * 7 % 3], .02, [0, .4 * tree], 'leaf']; if (d === 1) return [1.02, sand]; return (p.x + d) % 4 === 0 ? [1, sand] : [.8, den, .05]; } return q; }, roof: ({ w }) => [...block(w * .1 + 2, Math.round(w * .07), .8, sand), ...block(w * .84, Math.max(2, Math.round(w * .1)), .85, sand)] };

  // the harbour hotel: two towers of pale concrete, eight-sided, so each shows a shaded side, a broad front and one more face turned east, parted by bright corners; a blank parapet and a dark slot under it. The north one is a cool grey grid, thin piers and windows in pairs; the south one is cream, long windows on either side of one blank pier, and carries the round restaurant
  const hotel = (id, awn, glass, pier, crown) => fine(id, { awn, lit: 1, dim: 1 }, (p, m) => { const n = p.w - Math.max(1, Math.round(p.w * .2)), j = Math.round(n * .7), u = m.u, odd = p.f % 2;
    if (m.top < 0) return crown(p, m); if (p.way === 3) return [1.16]; if (p.way) return lie(odd && p.x % 2 ? [.7, glass] : [.7], -.85); if (p.f === 1) return [1.04]; if (p.f === 2) return [.5, glass];
    if (u === j) return [1.12]; if (u > j) return lie(odd && (u - j) % 2 ? [.8, glass, .06] : [.84], .7); return !u || pier(u, j) ? [1.04] : odd ? [.74, glass, .05] : [.8]; });
  // the restaurant, a drum: grey cap, pale band, a ring of dark glass, a neck in shade
  const drum = (p, m) => { const t = Math.max(-1, Math.min(1, (p.x - (p.w - 1) / 2) / (p.w * .34))), r = m.r; return lie(r < 2 ? [.8, [128, 128, 130]] : r === 2 ? [1.04] : r === 3 ? on(p, '()') ? [.9] : [.95, [34, 54, 76], .1] : [.55, [116, 100, 88]], t * .9); };
  K.westinN = { a: [182, 170, 156], k: T, g: .03, draw: hotel('westinN', [60, 110, 128], [48, 62, 84], u => u % 3 === 0, () => [.72, roofing]) };
  K.westinS = { a: [248, 204, 146], k: T, g: .03, draw: hotel('westinS', [170, 60, 48], [70, 66, 70], (u, j) => u === j >> 1, drum) };
  // the low blocks at the pier: a long slab of green glass behind, before it fronts of dark glass in thick white frames, and deep shaded yards between them
  K.low = { a: [240, 234, 218], k: B, g: .03, draw: fine('low', { lit: 1, dim: 1 }, (p, m) => { if (m.top < 0) return [.75, roofing]; if (p.way === 3 && m.r > m.top && !m.y) m.y = m.r; const d = m.y ? m.r - m.y : -1, post = on(p, '|') && !p.lamp;
    if (d < 0) return p.way === 3 ? [1.04, [206, 224, 212]] : p.way ? [.5, [40, 92, 88]] : post ? [.9, [150, 196, 180]] : p.f % 2 ? [.85, [30, 88, 86], .1] : [.8, [104, 164, 148], .05];
    const frame = post || m.bars % 2; if (!d) return on(p, '=') ? [1.12] : [.62, [120, 124, 128]]; if (!frame || p.way) return lie(d % 2 ? [.55, [44, 58, 74], .04] : [.5, [120, 124, 130]], -.5); return post ? [1.08] : d % 2 ? [.8, [36, 70, 90], .12] : [.86]; }) };

  // 10 Queens Quay, all upright where its neighbours lie in floors: a shaded west part of piers and deep slots, a broad blank wall of sand concrete from the ground to the crown, one dark strip of windows beside it, then a wall with small square windows that turns the corner into the sun
  K.qq10 = { a: [238, 180, 126], k: T, g: .02, draw: fine('qq10', { lit: 1, dim: 1, awn: [96, 72, 60] }, (p, m) => { const n = p.w - Math.max(1, Math.round(p.w * .3)), l = Math.round(n * .42), f = p.f, u = m.u;
    if (p.way === 3) return [1.14]; if (p.way === 1) return lie(f % 2 && (p.x - n) % 2 ? [.9, [96, 76, 64], .05] : [.96], .75); if (f === 1) return [.7, [84, 66, 56], .05];
    if (u < l) return lie(u % 2 ? [.8, [62, 56, 60], .05] : [.72], -.6); if (u < l + 3) return lie([u === l ? 1.12 : 1.02], .12); if (u === l + 3) return f % 4 ? [.8, [48, 66, 70], .1] : [.8, [120, 112, 100]];
    return lie(f % 2 && (u - l) % 2 ? [.9, [92, 72, 62], .06] : [.92], .2); }), roof: ({ w }) => [...block(w * .3, 3, .8, [206, 166, 120]), ...mast(w * .82, 1)] };
}
