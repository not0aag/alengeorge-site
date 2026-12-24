/* What the buildings are made of, seen by daylight: the bank towers and everything not named elsewhere.
   Every pattern hangs on the night picture: a cell that is a pane at night (dark or lit) is dark glass by day, a letter that is a pier, a slab or an edge at night is the bright material. Nothing moves when the lamps come on. */
{ const G = 'glass', T = 'stone', M = 'metal', B = 'slab', concrete = [168, 160, 146], pane = [54, 72, 92], bronze = [60, 48, 38];
  const { fine, block, mast, crane } = SKY.skinKit, K = SKY.SKIN, dark = 32, bar = 124, eye = 73; // space, | and I
  const wall = p => p.night !== dark && !p.lamp; // structure, as the night sees it

  let tip = {}; // letters met so far in each column of its masts, from the top
  // First Canadian Place: white marble, the brightest thing downtown. Square windows cut in level rows, tall blank plates at the crown, one louvred plant floor, black notched corners
  K.fcp = { a: [248, 222, 180], k: T, draw: fine('fcp', { lit: 1, dim: 1 }, (p, m) => { const i = m.u, f = p.f - 4, n = p.way || p.f ? 9 : (tip = p.x === 0 && p.night === 61 ? {} : tip)[p.x] = (tip[p.x] || 0) + 1; if (p.way === 3) return [1.16]; if (!p.f) return p.night === 58 || p.night === 91 || p.night === 93 ? [.7] : n <= Math.max(3, p.w * .34) ? [1.1, [206, 44, 44]] : [.95, [206, 198, 196]]; // the cleaner's cradle, the masts: pale steel with red tips
    if (p.way) return [f >= 0 && f % 2 ? .66 : .9]; if (m.v === 0) return [.3, pane, .02]; if (!i) return [1.1]; if (m.v === 1) return [.92]; if (f < 0) return [i % 2 ? .78 : 1.02]; if (f === 9 || f === 10) return i % 2 ? [.82] : [.66, [124, 124, 122], .04];
    return f % 2 && i % 2 ? [.9, [104, 116, 128], .16] : [f % 2 ? .84 : .98]; }) };

  // a pattern of its own for a tower of a few letters: one plain rhythm, calmer towards the foot (ease: the value at the head, the value it settles to)
  const { smooth } = SKY, thin = (a, b) => p => p.w < 9 ? a(p) : b(p), ease = (p, v, rest) => v + (rest - v) * .75 * smooth(.3, .75, p.f / p.h);

  // Scotia Plaza: deep red granite, windows in upright slots, each step of the head edged bright
  K.scotia = { a: [170, 44, 34], k: T, g: .02, draw: thin(p => p.way === 3 ? [1.7, [214, 74, 56]] : p.x % 2 ? [ease(p, .5, .72), [128, 26, 24]] : [ease(p, 1.12, .8)], fine('scotia', {}, (p, m) => p.way === 3 ? [1.35] : p.way ? [.8] : p.night === eye ? [1.12] : p.f % 6 === 5 ? [.7] : [.5, [120, 34, 34], .06])) };

  // the TD Centre: black steel, bronze glass, hair-thin uprights from top to bottom. The darkest towers, so they part the pale ones beside them
  const black = id => fine(id, { lit: 1.5, dim: .8, mech: [.45] , steel: [70, 70, 76] }, (p, m) => p.way === 3 ? [1.7] : p.f < 3 ? [m.u % 2 ? .6 : .9] : p.night === bar ? [1.35] : p.way ? [.8] : [p.f % 2 ? .66 : .86, bronze, m.u % 3 ? .02 : .06]);
  const slab = (hi, lo) => p => p.way === 3 ? [2.5] : p.x === 0 ? [2] : p.f === 2 || p.f === 3 ? [.55] : [p.x % 2 ? lo : ease(p, hi, lo * 1.25), null, .015];
  K.tdc1 = { a: [54, 44, 38], k: M, g: .02, draw: thin(slab(1.35, .8), black('tdc1')), roof: ({ w }) => block(w * .55, 2, .7) };
  K.tdc2 = { a: [48, 42, 42], k: M, g: .02, draw: thin(slab(1.45, .75), black('tdc2')), roof: ({ w }) => mast(w * .55, 2) };

  // Commerce Court: stainless steel in level courses, ribbon windows between them, a ribbed plant floor. The red corner past its edge is Scotia Plaza
  K.commerce = { a: [142, 152, 156], k: M, draw: thin(p => p.way === 3 ? [1.4, null, .02] : !p.f ? [.8] : p.f % 4 < 2 ? [ease(p, 1.22, 1), [168, 178, 182], .03] : [ease(p, .8, .95), [84, 98, 112], .05], fine('commerce', { lit: 1.15, dim: .8 }, (p, m) => { if (p.x > p.w * .5 && p.night === eye) return [1, [158, 46, 38], .02]; if (p.way === 3) return [1.3]; if (!p.f) return [.8]; if (p.f >> 1 === 6) return [m.u % 2 ? .5 : .8]; if (p.way) return [p.f % 2 ? .5 : .66];
    return p.f % 2 ? [.95, [66, 84, 104], m.u % 3 ? .1 : .2] : [.9]; })), roof: ({ w }) => block(w * .2, 2, .7) };

  // the Canada Trust tower: warm pale stone, piers running up through every step, bronze glass between
  K.trust = { a: [230, 184, 126], k: T, draw: thin(p => p.way === 3 ? [1.3] : !p.f ? [1.05] : p.x % 2 ? [1.1] : [ease(p, .72, .85), [176, 134, 92], .02], fine('trust', { lit: 1.05, dim: .8 }, p => p.way === 3 ? [1.2] : p.way ? [p.f % 2 ? .5 : .72] : p.night === bar || p.night === eye ? [1.12] : p.f && p.f % 9 === 8 ? [.6] : wall(p) ? [.84] : [1.05, [84, 76, 70], .12])) };

  // Ten York: deep navy glass in tall unbroken sheets, held by a few pale lines
  K.tenyork = { a: [40, 68, 104], k: G, draw: fine('tenyork', { mech: [.36], group: [8, [1, .86, 1.06]] }, (p, m) => p.way === 3 ? [1.9, null, .3] : wall(p) ? [1.7, null, .3] : [p.way ? .85 : p.f % 4 ? .74 : 1, null, m.bars === 1 ? .32 : .16]), roof: ({ w }) => crane(w * .32, 3) };

  // One York: sea-green glass in bays of five, a pale post between bays, a slab line at every second floor
  K.oneyork = { a: [70, 108, 102], k: G, draw: fine('oneyork', { mech: [.12, .56], par: 1, awn: [214, 120, 60], group: [6, [1, .86, 1.08]] }, (p, m) => { if (p.way === 3) return [1.7]; if (p.way) return [p.f % 2 ? .62 : .86, null, .1]; return p.night === bar ? [1.6, null, .12] : wall(p) ? [1.12, null, .12] : [p.f % 2 ? .62 : .84, null, m.bars % 2 ? .28 : .13]; }) };

  // Harbour Plaza: two of a kind, told apart by tone. West is slate blue, its deep balcony walking left and right; east is silver with a dark notch that walks
  const plaza = (id, lit, off, glass, deep) => fine(id, { lit: 1.08, dim: .74, mech: [.42], par: 1 }, (p, m) => p.way === 3 ? [1.2] : p.f < 4 ? [p.f === 2 ? 1 : .34, null, .05] : p.f % 2 ? [off, glass, m.u % 3 ? .1 : .22] : p.way ? [.5] : wall(p) ? [lit] : [deep]);
  K.plazaW = { a: [92, 122, 152], k: B, draw: plaza('plazaW', .96, .95, [44, 68, 96], .56), roof: ({ w }) => block(w * .4, 2, .7, [96, 104, 112]) };
  K.plazaE = { a: [236, 214, 178], k: B, draw: plaza('plazaE', .98, 1, [82, 92, 104], .7), roof: ({ w }) => mast(w * .3, 1) };

  // Maple Leaf Square: slim and pale green, slab ends sticking out over dark glass
  K.maple = { a: [136, 184, 164], k: B, draw: fine('maple', { mech: [.5], par: 1 }, (p, m) => p.way === 3 ? [1.25] : p.f % 2 ? [1, [44, 84, 78], .16] : [p.way ? .7 : p.x && p.x < 3 ? 1.12 : .92]), roof: () => mast(1, 3) };

  // WaterPark Place: cobalt glass, a thin sill at every second floor
  K.rbcwp = { a: [48, 80, 134], k: G, draw: fine('rbcwp', {}, (p, m) => p.way === 3 ? [1.5] : wall(p) ? [1.35, null, .2] : [p.f % 2 ? .72 : 1, null, m.u % 4 < 2 ? .26 : .14]) };

  // whatever has no page of its own: far ones are quiet glass in the haze, near ones plain concrete with level windows
  K._far = { a: [112, 132, 150], k: G, draw: p => [p.way === 3 ? 1.1 : (p.way ? .66 : 1) * (p.f % 3 ? .84 : 1), null, p.way ? .16 : .3] };
  K._near = { a: concrete, k: B };
  K.road = { a: [120, 118, 114], k: T };
  K.shore = { a: [150, 142, 128], k: T };
  // Royal Bank Plaza: glass with gold in it, folded like a screen, each fold bright on one side and deep amber on the other
  K.rbpS = K.rbpN = { a: [232, 170, 58], k: 'glass', g: .06, draw: p => { const n = p.w < 10 ? 2 : 3, a = p.x % n; return p.way === 3 ? [1.4, [255, 206, 104], .05] : a === 0 ? [ease(p, 1.3, 1.12), null, .1] : a === n - 1 ? [ease(p, p.f % 6 === 5 ? .7 : .9, .9), [150, 88, 22], .03] : [p.f % 3 === 2 ? .8 : 1, null, .06]; } };
}
