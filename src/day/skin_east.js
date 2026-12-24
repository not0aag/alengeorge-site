/* What the buildings are made of, seen by daylight: the east side. Every pattern hangs on the letters of the night picture, as in skin_core.js: a pier, a slab or an edge at night is the bright material, a pane is dark glass. */
{ const G = 'glass', B = 'slab', T = 'stone', pane = [48, 70, 92], white = [232, 232, 226], roofing = [108, 112, 118];
  const { fine, block, mast, green } = SKY.skinKit, K = SKY.SKIN, on = (p, s) => s.includes(String.fromCharCode(p.night)), wall = p => p.night !== 32 && !p.lamp;
  // what has been passed so far in this row; cells come row by row, so a step back to the left is a new row
  const at = (p, id) => { const all = p.rows = p.rows || {}, m = all[id] = all[id] || { r: 0, x: -1, n: 0, last: 0 }; if (p.x <= m.x) { m.r++; m.n = m.last = 0; } m.x = p.x; return m; };

  // CIBC Square: glass cut like a gem. The seams that glow at night are thin silver by day; the facet leaning up holds the bright sky, the one leaning down the dark city, the ones beside them lie between. West tower blue, east tower silver green
  const gem = (id, seam, up, down, side) => p => { const m = at(p, id); if (p.way === 3 || p.f < 1) return [1.05, seam, .08]; if (p.way === 1) return [p.f % 2 ? .74 : .86, side, .1];
    if (p.lamp && on(p, '*/\\')) { m.n++; m.last = p.night === 42 ? (p.x < p.w * .3 ? 92 : 1) : p.night; return [.86, seam, .08]; } if (p.way === 2) return [on(p, '|') ? 1.05 : .8, on(p, '|') ? seam : side, .1]; if (on(p, 'I|')) return [.95, seam, .08];
    const k = m.n === 1 && m.last === 47 ? 0 : m.n === 1 && m.last === 92 ? 1 : 2; return [p.f % 2 ? .9 : 1.04, [up, down, side][k], [.12, .05, .09][k]]; };
  // the same on a narrow tower: one silver line from side to side and back (SKY.zig), bright glass right of it, deep glass left of it
  const facets = (id, turned, seam, right, left, wide) => p => { if (p.w > 8) return wide(p); if (p.way === 3) return [1.15, seam, .03]; const [e] = SKY.zig(p.x, p.f, p.w, turned); return e === 0 ? [1, seam, .04] : e > 0 ? [p.f % 2 ? .94 : 1.04, right, .08] : [p.f % 2 ? .9 : 1, left, .03]; };
  K.cibcL = { a: [134, 164, 180], k: G, draw: facets('cibcL', 0, [206, 226, 238], [84, 128, 176], [30, 56, 98], gem('cibcL', [196, 216, 228], [104, 144, 178], [36, 62, 96], [62, 94, 130])), roof: ({ w }) => block(w * .55, 2, .7) };
  K.cibcR = { a: [150, 174, 186], k: G, draw: facets('cibcR', 1, [252, 246, 226], [158, 182, 172], [66, 92, 92], gem('cibcR', [252, 244, 218], [40, 68, 76], [196, 208, 186], [98, 128, 124])) };

  // Scott Street: buff brick in even floors, windows set back between them
  K.scott = { a: [216, 156, 104], k: B, draw: fine('scott', {}, p => p.way === 3 ? [1.2] : wall(p) ? [p.f % 2 ? .72 : 1.02] : p.f % 2 ? [.8, pane, .05] : [.9]) };

  // the L Tower: a curved blade of sea-blue glass. The curl on its back is bright, floors are fine pale lines
  K.ltower = { a: [50, 112, 128], k: G, draw: (a => p => p.w > 7 ? a(p) : on(p, '/') ? [1.05, white, .05] : on(p, '|') ? [.8, [176, 214, 212], .05] : [p.f % 4 === 1 ? 1.15 : .8, [26, 96, 110], .06])(fine('ltower', { group: [5, [1, .84, 1.06]] }, (p, m) => p.way === 3 || on(p, '/') ? [1, white, .08] : on(p, '|') ? [.86, [200, 220, 216], .08] : on(p, '-=') ? [1.24, null, .1] : [p.f % 2 ? .78 : .92, null, m.u % 5 > 2 ? .15 : .07])) };

  // Sky Tower, the tallest at the right: white fins from foot to head, a white belt every few floors, clear dark glass between, so it is a drawn column and never a piece of sky
  K.sky = { a: [250, 234, 208], k: G, g: .04, draw: p => { if (p.way === 3) return [1.12]; if (p.w < 9 && p.night !== 42) { const belt = p.night === 61 && p.lamp; if (belt) return [1.05]; if (p.way === 2) return [p.f % 2 ? .62 : .7, [150, 168, 180], .04]; if (on(p, '|/\\()')) return [1.08]; return [p.f % 2 ? .9 : 1, [32, 60, 82], .05]; } if (p.way === 2) return [on(p, '|=') ? .8 : .56]; if (on(p, '|()')) return [1.02]; if (on(p, '=')) return [.96]; if (on(p, '-')) return [.62, [168, 184, 190], .06]; return [1, p.f % 2 ? [44, 72, 88] : [54, 86, 100], p.x < p.w * .55 ? .22 : .1]; } };

  // the Star: warm limestone, deep square windows between piers
  K.star = { a: [232, 188, 130], k: T, g: .03, draw: fine('star', { awn: [90, 132, 120], mech: [.1], par: 1 }, p => p.way === 3 ? [1.15] : on(p, '#H|') && !p.lamp ? [1.02] : wall(p) ? [.9] : p.f % 2 ? [.86, pane, .08] : [.88]), roof: ({ w }) => [...block(w * .4, 2, .75)] };
  K.prestige = { a: [104, 128, 156], k: G, draw: p => p.way === 3 ? [1.4, null, .12] : [p.f % 2 ? .8 : 1.1, null, .24] };

  // Pinnacle: grey-green balconies, belts at every third or fourth floor, one white spine from top to bottom
  K.pinnacle = { a: [98, 146, 118], k: B, draw: fine('pinnacle', { mech: [.55], par: 1, lit: 1.15 }, (p, m) => p.way === 3 ? [1.15] : on(p, 'IH') ? [1, [250, 236, 212]] : on(p, '=') && !p.lamp ? [1.16] : p.f % 2 ? [.9, [38, 74, 70], m.u % 4 === 2 ? .2 : .08] : [p.way ? .7 : .84]), roof: ({ w }) => mast(w * .72, 1) };

  // the teal one: a drum of green glass ringed at every second floor, standing on a darker block
  K.teal = { a: [44, 124, 116], k: G, draw: fine('teal', { awn: [222, 206, 170] }, p => { const m = at(p, 'teal'); if (on(p, '(')) m.n = 1; const drum = m.n && p.night !== 41; if (on(p, ')')) m.n = 0; if (p.way === 3) return p.x < p.w * .3 ? [.6, [84, 120, 66]] : [1.5, null, .1]; if (on(p, '()|') && !p.lamp) return [1.5, null, .1]; return on(p, '-=_') && !p.lamp ? [1.32, null, .1] : [drum ? 1.02 : p.way ? .8 : .72, null, drum ? (p.x < p.w * .55 ? .28 : .16) : .1]; }) };

  // Harbour Square: long balconies, floor over floor. A is sand, B is cream, C is brick with a paler wing and a garden with a pool on its podium. Dividers between the flats stand in shade, the corner flats have more glass
  const long = (id, o, glass, pier, wing) => fine(id, o, (p, m) => { const a = wing && p.x > p.w * .69 ? wing : null; if (p.way === 3) return [1.16, a]; if (p.way === 1) return [p.f % 2 ? .62 : .8, a]; if (p.way === 2) return p.f % 2 ? [.7, glass, .04] : [.72];
    if (on(p, '|') && !p.lamp) return [pier, a]; return p.f % 2 ? [m.v > 0 && m.v < 3 ? 1.2 : .9, glass, m.v > 0 && m.v < 3 ? .18 : .06] : [.98, a]; });
  K.hsqA = { a: [212, 176, 118], k: B, draw: long('hsqA', { mech: [.5], par: 1, awn: [150, 60, 48] }, [70, 68, 66], .8) };
  K.hsqB = { a: [250, 226, 184], k: B, draw: long('hsqB', { mech: [.55], par: 1, awn: [58, 92, 140] }, pane, .94), roof: ({ w }) => block(w * .68, 2, .75) };
  const brick = long('hsqC', { mech: [.48], par: 1 }, [58, 42, 44], .78, [226, 158, 112]), garden = { '&': [1, [84, 140, 62]], '%': [.8, [66, 116, 54]], o: [1.1, [240, 210, 130]], '~': [1.1, [54, 160, 184], .16], '(': [1.1, white], ')': [1.1, white], '_': [1.02, [226, 158, 112]] };
  K.hsqC = { a: [190, 94, 58], k: B, draw: p => { const q = brick(p), m = p.walks.hsqC; if (!m.foot || p.x > p.w * .8) return q; const g = garden[String.fromCharCode(p.night)], d = m.r - m.low; return d < 1 && g ? [...g] : d < 1 && on(p, '=') ? [1.05, [54, 160, 184], .16] : d === 1 ? [1.05, [226, 158, 112]] : on(p, '#n') ? [.8, [96, 132, 140], .12] : on(p, '\\|') ? [.95] : d === 2 ? [.6, [70, 50, 50], .06] : [.7, [52, 56, 66], .12]; }, roof: ({ w }) => [...block(w * .56, 2, .75), ...green(w * .84, Math.max(2, Math.round(w * .08)))] };

  // the harbour hotel: two slabs of pale concrete, a grid of small square windows, a blank pier down the middle, the round restaurant on the south one
  const hotel = (id, awn, glass) => fine(id, { awn, mech: [.92], dim: .86 }, (p, m) => p.way === 3 ? [1.16] : p.f < 1 && p.lamp ? [.8, pane, .1] : p.way === 1 ? [p.f % 2 ? .6 : .76] : p.way ? [p.f % 2 && p.x % 2 ? .5 : .74] : on(p, '|') ? [1.02] : p.f % 2 ? (m.u % 2 ? [.9, glass, m.u % 4 === 1 ? .14 : .06] : [.8]) : [.94]);
  K.westinN = { a: [176, 156, 134], k: T, g: .03, draw: hotel('westinN', [60, 110, 128], [70, 84, 100]) };
  K.westinS = { a: [236, 208, 162], k: T, g: .03, draw: hotel('westinS', [170, 60, 48], [72, 84, 96]), roof: ({ w }) => block(w * .78, 2, .7) };

  // 10 Queens Quay: rose concrete round a tall bay of green glass
  K.qq10 = { a: [230, 160, 146], k: B, draw: fine('qq10', { awn: [96, 60, 92], mech: [.5], par: 1 }, (p, m) => { const bay = !p.way && m.bars && p.x < 8 && p.w > 9 && !on(p, '|') && p.f < p.h && (m.bars === 1); return p.way === 3 ? [1.15] : on(p, '|') && p.x > 2 && !p.way ? [1.08] : bay ? [on(p, '/\\') ? 1.2 : .86, [50, 108, 108], on(p, '/\\') ? .24 : .12] : p.way === 1 ? [p.f % 2 ? .62 : .78] : wall(p) ? [1.0] : p.f % 2 ? [m.v < 3 ? 1.2 : .9, [70, 58, 72], .08] : [.93]; }), roof: ({ w }) => [...block(w * .6, 2, .75), ...mast(w * .82, 1)] };
}
