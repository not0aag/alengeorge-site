/* What the buildings are made of, seen by daylight: the east side. Every pattern hangs on the letters of the night picture, as in skin_core.js: a pier, a slab or an edge at night is the bright material, a pane is dark glass. */
{ const G = 'glass', B = 'slab', T = 'stone', pane = [48, 70, 92], white = [232, 232, 226], roofing = [108, 112, 118];
  const K = SKY.SKIN, on = (p, s) => s.includes(String.fromCharCode(p.night)), wall = p => p.night !== 32 && !p.lamp;
  // what has been passed so far in this row; cells come row by row, so a step back to the left is a new row
  const at = (p, id) => { const all = p.rows = p.rows || {}, m = all[id] = all[id] || { r: 0, x: -1, n: 0, last: 0 }; if (p.x <= m.x) { m.r++; m.n = m.last = 0; } m.x = p.x; return m; };

  // CIBC Square: glass cut like a gem. The seams that glow at night are thin silver by day; the facet leaning up holds the bright sky, the one leaning down the dark city, the ones beside them lie between. West tower blue, east tower silver green
  const gem = (id, seam, up, down, side) => p => { const m = at(p, id); if (p.way === 3 || p.f < 1) return [1.05, seam, .08]; if (p.way === 1) return [p.f % 2 ? 1 : 1.12, side, .1];
    if (p.lamp && on(p, '*/\\')) { m.n++; m.last = p.night === 42 ? (p.x < p.w * .3 ? 92 : 1) : p.night; return [1.1, seam, .08]; } if (p.way === 2) return [on(p, '|') ? 1.05 : .8, on(p, '|') ? seam : side, .1]; if (on(p, 'I|')) return [.95, seam, .08];
    return [p.f % 2 ? .93 : 1.04, m.n === 1 && m.last === 47 ? up : m.n === 1 && m.last === 92 ? down : side, .1]; };
  K.cibcL = { a: [134, 164, 180], k: G, draw: gem('cibcL', [214, 226, 228], [150, 186, 204], [46, 78, 112], [84, 122, 152]) };
  K.cibcR = { a: [150, 174, 186], k: G, draw: gem('cibcR', [226, 232, 220], [62, 96, 104], [168, 194, 186], [104, 138, 142]) };

  // Scott Street: buff brick in even floors, windows set back between them
  K.scott = { a: [192, 152, 114], k: B, draw: p => p.way === 3 ? [1.2] : wall(p) ? [p.f % 2 ? .72 : 1.02] : p.f % 2 ? [.8, pane, .05] : [.9] };

  // the L Tower: a curved blade of sea-blue glass. The curl on its back is bright, floors are fine pale lines
  K.ltower = { a: [58, 120, 128], k: G, draw: p => p.way === 3 || on(p, '/') ? [1, white, .08] : on(p, '|') ? [.86, [200, 220, 216], .08] : on(p, '-=') ? [1.24, null, .1] : [p.f % 2 ? .82 : .92, null, .1] };

  // Sky Tower, the tallest at the right: white fins from foot to head, a white belt every few floors, clear dark glass between, so it is a drawn column and never a piece of sky
  K.sky = { a: [234, 232, 222], k: G, g: .04, draw: p => { if (p.way === 3) return [1.12]; if (p.way === 2) return [on(p, '|=') ? .98 : .7]; if (on(p, '|()')) return [1.02]; if (on(p, '=')) return [.96]; if (on(p, '-')) return [.62, [168, 184, 190], .06]; return [1, p.f % 2 ? [44, 72, 88] : [54, 86, 100], .06]; } };

  // the Star: warm limestone, deep square windows between piers
  K.star = { a: [216, 188, 146], k: T, g: .03, draw: p => p.way === 3 ? [1.15] : on(p, '#H|') && !p.lamp ? [1.02] : wall(p) ? [.9] : p.f % 2 ? [.86, pane, .05] : [.88] };
  K.prestige = { a: [104, 128, 156], k: G, draw: p => p.way === 3 ? [1.4, null, .12] : [p.f % 2 ? .8 : 1.1, null, .12] };

  // Pinnacle: grey-green balconies, belts at every third or fourth floor, one white spine from top to bottom
  K.pinnacle = { a: [122, 160, 138], k: B, draw: p => p.way === 3 ? [1.15] : on(p, 'IH') ? [1, white] : on(p, '=') && !p.lamp ? [1.16] : p.f % 2 ? [.9, [42, 80, 80], .09] : [p.way ? .8 : .86] };

  // the teal one: a drum of green glass ringed at every second floor, standing on a darker block
  K.teal = { a: [44, 124, 116], k: G, draw: p => { const m = at(p, 'teal'); if (on(p, '(')) m.n = 1; const drum = m.n && p.night !== 41; if (on(p, ')')) m.n = 0; if (p.way === 3) return [1.5, null, .1]; if (on(p, '()|') && !p.lamp) return [1.5, null, .1]; return on(p, '-=_') && !p.lamp ? [1.32, null, .1] : [drum ? 1.02 : p.way ? .8 : .72, null, .09]; } };

  // Harbour Square: long balconies, floor over floor. A is sand, B is ivory, C is brick with a paler wing
  const long = (id, glass, pier, wing) => p => { const m = at(p, id), a = wing && p.x > p.w * .69 && p.way !== 3 ? wing : null; if (p.way === 3) return [1.16, wing && p.x > p.w * .69 ? wing : null]; if (p.way === 1) return [p.f % 2 ? .82 : 1, a];
    if (on(p, '|') && !p.lamp) return [pier, a]; return p.f % 2 ? [.9, glass, .05] : [p.way ? .92 : 1.02, a]; };
  K.hsqA = { a: [196, 170, 128], k: B, draw: long('hsqA', [70, 68, 66], .9) };
  K.hsqB = { a: [222, 218, 204], k: B, draw: long('hsqB', pane, 1.04) };
  K.hsqC = { a: [186, 98, 66], k: B, draw: long('hsqC', [60, 40, 42], .84, [214, 150, 112]) };

  // the harbour hotel: two slabs of pale concrete, a grid of small square windows, a blank pier down the middle, the round restaurant on the south one
  const hotel = p => p.way === 3 ? [1.16] : p.f < 1 && p.lamp ? [.8, pane, .1] : wall(p) ? [1.04] : p.f % 2 ? [p.x % 2 ? .84 : .9, p.x % 2 ? pane : null, .05] : [.9];
  K.westinN = { a: [176, 172, 164], k: T, g: .03, draw: hotel };
  K.westinS = { a: [208, 192, 164], k: T, g: .03, draw: hotel };

  // 10 Queens Quay: rose concrete round a tall bay of green glass
  K.qq10 = { a: [212, 164, 158], k: B, draw: p => p.way === 3 ? [1.15] : p.x > 3 && p.x < 8 && p.w > 9 && !p.way ? (on(p, '|') ? [1.1] : [on(p, '/\\') ? 1.15 : .9, [58, 112, 112], .1]) : p.way === 1 ? [p.f % 2 ? .84 : 1] : wall(p) ? [1.02] : p.f % 2 ? [.9, [70, 58, 72], .05] : [.95] };
}
