/* What the buildings are made of, seen by daylight: the bank towers and everything not named elsewhere.
   Every pattern hangs on the night picture: a cell that is a pane at night (dark or lit) is dark glass by day, a letter that is a pier, a slab or an edge at night is the bright material. Nothing moves when the lamps come on. */
{ const G = 'glass', T = 'stone', M = 'metal', B = 'slab', concrete = [168, 160, 146], pane = [54, 72, 92], bronze = [60, 48, 38];
  const K = SKY.SKIN, dark = 32, bar = 124, eye = 73; // space, | and I
  // where the front begins: just right of the last column seen of a west side. Kept on p, which lives as long as one build of the scene
  const front = (p, id) => { const m = p.at = p.at || {}; if (m[id] == null) m[id] = 0; if (p.way === 2 && p.f && p.x < p.w * .4) m[id] = Math.max(m[id], p.x + 1); return p.x - m[id]; };
  const wall = p => p.night !== dark && !p.lamp; // structure, as the night sees it

  // First Canadian Place: white marble, the brightest thing downtown. Square windows cut in level rows, tall blank plates at the crown, one louvred plant floor, black notched corners
  K.fcp = { a: [226, 221, 208], k: T, draw: p => { const i = front(p, 'fcp'), last = p.w - 1 - (p.x - i), f = p.f - 4; if (p.way === 3) return [1.16]; if (!p.f) return p.night === 58 || p.night === 91 || p.night === 93 ? [.7] : [.9, [170, 70, 74]]; // the cleaner's cradle, the masts
    if (p.way) return i >= -1 ? [.3, pane, .02] : [f >= 0 && f % 2 ? .72 : 1]; if (i >= last) return [.3, pane, .02];
    if (!i || i === last - 1) return [1.1]; if (f < 0) return [i % 2 ? .84 : 1.08]; if (f === 9 || f === 10) return i % 2 ? [.92] : [.55, pane, .04];
    return f % 2 && i % 2 ? [.86, pane, .08] : [f % 2 ? .86 : 1.06]; } };

  // Scotia Plaza: deep red granite, windows in upright slots, each step of the head edged bright
  K.scotia = { a: [158, 46, 38], k: T, draw: p => p.way === 3 ? [1.35] : p.way ? [.95] : p.night === eye ? [1.12] : [.5, [120, 34, 34], .03] };

  // the TD Centre: black steel, bronze glass, hair-thin uprights from top to bottom. The darkest towers, so they part the pale ones beside them
  const black = p => p.way === 3 ? [1.7] : p.f < 3 ? [.7] : p.night === bar ? [1.25] : p.way ? [.8] : [.72, bronze, .05];
  K.tdc1 = { a: [50, 48, 54], k: M, draw: black };
  K.tdc2 = { a: [50, 52, 62], k: M, draw: black };

  // Commerce Court: stainless steel in level courses, ribbon windows between them, a ribbed plant floor. The red corner past its edge is Scotia Plaza
  K.commerce = { a: [178, 188, 192], k: M, draw: p => { if (p.x > p.w * .5 && p.night === eye) return [1, [158, 46, 38], .02]; if (p.way === 3) return [1.2]; if (!p.f) return [.8]; if (p.f >> 1 === 6) return p.f % 2 ? [.7] : [.7, pane, .04];
    return p.f % 2 ? [.95, pane, .12] : [p.x ? 1 : 1.1]; } };

  // the Canada Trust tower: warm pale stone, piers running up through every step, bronze glass between
  K.trust = { a: [208, 180, 142], k: T, draw: p => p.way === 3 ? [1.2] : p.way ? [p.f % 2 ? .62 : .9] : p.night === bar || p.night === eye ? [1.12] : wall(p) ? [.84] : [1.05, [84, 76, 70], .08] };

  // Ten York: deep navy glass in tall unbroken sheets, held by a few pale lines
  K.tenyork = { a: [40, 68, 104], k: G, draw: p => p.way === 3 ? [1.9, null, .3] : wall(p) ? [1.7, null, .34] : [p.way ? .85 : p.f % 4 ? .8 : .95, null, .17] };

  // One York: sea-green glass in bays of five, a pale post between bays, a slab line at every second floor
  K.oneyork = { a: [70, 108, 102], k: G, draw: p => { if (p.way === 3) return [1.7]; if (p.way) return [p.f % 2 ? .7 : .95, null, .1]; return p.night === bar ? [1.55, null, .14] : wall(p) ? [1.12, null, .12] : [p.f % 2 ? .66 : .84, null, .11]; } };

  // Harbour Plaza: two of a kind, told apart by tone. West is slate blue, its deep balcony walking left and right; east is silver with a dark notch that walks
  const plaza = (lit, off, glass, deep) => p => p.way === 3 ? [1.2] : p.f < 4 ? [p.f === 2 ? 1 : .34, null, .05] : p.f % 2 ? [off, glass, .12] : p.way ? [.66] : wall(p) ? [lit] : [deep];
  K.plazaW = { a: [104, 138, 170], k: B, draw: plaza(1, .95, [40, 66, 96], .46) };
  K.plazaE = { a: [212, 212, 210], k: B, draw: plaza(1.04, 1, pane, .64) };

  // Maple Leaf Square: slim and pale green, slab ends sticking out over dark glass
  K.maple = { a: [136, 184, 164], k: B, draw: p => p.way === 3 ? [1.25] : p.f % 2 ? [1, [44, 84, 78], .12] : [p.way ? .8 : p.x && p.x < 3 ? 1.12 : .92] };

  // WaterPark Place: cobalt glass, a thin sill at every second floor
  K.rbcwp = { a: [48, 80, 134], k: G, draw: p => p.way === 3 ? [1.5] : wall(p) ? [1.35, null, .24] : [p.f % 2 ? .75 : 1, null, .17] };

  // whatever has no page of its own: far ones are quiet glass in the haze, near ones plain concrete with level windows
  K._far = { a: [112, 132, 150], k: G };
  K._near = { a: concrete, k: B };
  K.road = { a: [120, 118, 114], k: T };
  K.shore = { a: [150, 142, 128], k: T };
}
