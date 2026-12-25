/* What the buildings are made of, seen by daylight: the bank towers and everything not named elsewhere.
   Every pattern hangs on the night picture: a cell that is a pane at night (dark or lit) is dark glass by day, a letter that is a pier, a slab or an edge at night is the bright material. Nothing moves when the lamps come on. */
{ const G = 'glass', T = 'stone', M = 'metal', B = 'slab', concrete = [168, 160, 146], pane = [54, 72, 92], bronze = [60, 48, 38];
  const { fine, block, mast, crane } = SKY.skinKit, K = SKY.SKIN, dark = 32, bar = 124, eye = 73; // space, | and I
  const wall = p => p.night !== dark && !p.lamp; // structure, as the night sees it

  let tip = {}; // letters met so far in each column of its masts, from the top
  // First Canadian Place: white marble, the brightest thing downtown. Square windows cut in level rows, tall blank plates at the crown, one louvred plant floor, black notched corners
  K.fcp = { a: [255, 214, 160], k: T, g: .01, draw: fine('fcp', { lit: 1, dim: 1 }, (p, m) => { const i = m.u, f = p.f - 4, n = p.way || p.f ? 9 : (tip = p.x === 0 && p.night === 61 ? {} : tip)[p.x] = (tip[p.x] || 0) + 1; if (p.way === 3) return [1.5]; if (!p.f) return p.night === 58 || p.night === 91 || p.night === 93 ? [.7] : n <= Math.max(3, p.w * .34) ? [1.1, [206, 44, 44]] : [.85, [70, 76, 90]]; // the cleaner's cradle, the masts: slate grey with red tips, dark enough to hold together against a pale horizon
    if (p.way) return [f >= 0 && f % 2 ? .66 : .9]; if (m.v === 0) return [.3, pane, .02]; if (!i) return [1.65]; if (m.v === 1) return [1.4]; if (f < 0) return [i % 2 ? 1.2 : 1.6]; if (f === 9 || f === 10) return i % 2 ? [.82] : [.66, [124, 124, 122], .04];
    return f % 2 && i % 2 ? [1.05, [158, 146, 122], .05] : [f % 2 ? 1.36 : 1.6]; }) };

  // a pattern of its own for a tower of a few letters: one plain rhythm, calmer towards the foot (ease: the value at the head, the value it settles to)
  const { smooth } = SKY, thin = (a, b) => p => p.w < 9 ? a(p) : b(p), ease = (p, v, rest) => v + (rest - v) * .75 * smooth(.3, .75, p.f / p.h);

  // Scotia Plaza: deep red granite, windows in upright slots, each step of the head edged bright
  K.scotia = { a: [170, 44, 34], k: T, g: .02, draw: thin(p => p.way === 3 ? [1.7, [214, 74, 56]] : p.x % 2 ? [ease(p, .5, .72), [128, 26, 24]] : [ease(p, 1.12, .8)], fine('scotia', {}, (p, m) => p.way === 3 ? [1.35] : p.way ? [.8] : p.night === eye ? [1.12] : p.f % 6 === 5 ? [.7] : [.5, [120, 34, 34], .06])) };

  // the TD Centre: black steel, bronze glass, hair-thin uprights from top to bottom. The darkest towers, so they part the pale ones beside them
  const black = id => fine(id, { lit: 1.5, dim: .8, mech: [.45] , steel: [70, 70, 76] }, (p, m) => p.way === 3 ? [1.7] : p.f < 3 ? [m.u % 2 ? 1 : 1.5, bronze, .02] : p.f % 3 === 0 ? [p.way ? 1.1 : 1.5, [112, 80, 52], .01] : [p.way ? .9 : 1.3, [72, 54, 40], .01]);
  const alone = () => SKY.SIZE.plazaE[0] < -99, steel = (a, b) => p => (alone() && p.w < 9 ? a : b)(p); // on a wide screen only a corner of each slab shows: it needs its floors to be read as a building
  const slab = (hi, lo) => p => p.way === 3 ? [2.5] : p.x === 0 ? [2] : p.f === 2 || p.f === 3 ? [.55] : [p.x % 2 ? lo : ease(p, hi, lo * 1.25), null, .015];
  K.tdc1 = { a: [54, 44, 38], k: M, g: .02, draw: steel(slab(1.35, .8), black('tdc1')), roof: ({ w }) => block(w * .55, 2, .7) };
  K.tdc2 = { a: [48, 42, 42], k: M, g: .02, draw: steel(slab(1.45, .75), black('tdc2')), roof: ({ w }) => mast(w * .55, 2) };

  // Commerce Court: stainless steel in level courses, ribbon windows between them, a ribbed plant floor. The red corner past its edge is Scotia Plaza
  K.commerce = { a: [206, 190, 164], k: M, draw: thin(p => p.x > p.w * .5 && p.night === eye ? [1, [158, 46, 38], .02] : p.way === 3 ? [1.4, null, .02] : !p.f ? [.8] : p.f % 4 < 2 ? [ease(p, 1.12, 1), null, .02] : [ease(p, .82, .9), [172, 162, 146], .03], fine('commerce', { lit: 1.15, dim: .8 }, (p, m) => { if (p.x > p.w * .5 && p.night === eye) return [1, [158, 46, 38], .02]; if (p.way === 3) return [1.3]; if (!p.f) return [.8]; if (p.f >> 1 === 6) return [m.u % 2 ? .5 : .8]; if (p.way) return [p.f % 2 ? .5 : .66];
    return p.f % 2 ? [.95, [66, 84, 104], m.u % 3 ? .1 : .2] : [.9]; })) };

  // the Canada Trust tower: warm pale stone, piers running up through every step, bronze glass between
  const lantern = draw => p => { const q = draw(p); return p.f || p.way ? q : '#A()\\/'.includes(String.fromCharCode(p.night)) && p.night !== dark ? [1.1, [216, 158, 88], .02] : 'HX'.includes(String.fromCharCode(p.night)) ? [1.25, [226, 224, 216], .02] : q; }; // its mast is white, the lantern on it amber
  K.trust = { a: [230, 184, 126], k: T, draw: lantern(thin(p => p.way === 3 ? [1.3] : !p.f ? [1.05] : p.x % 2 ? [1.1] : [ease(p, .72, .85), [176, 134, 92], .02], fine('trust', { lit: 1.05, dim: .8 }, p => p.way === 3 ? [1.2] : p.way ? [p.f % 2 ? .5 : .72] : p.night === bar || p.night === eye ? [1.12] : p.f && p.f % 9 === 8 ? [.6] : wall(p) ? [.84] : [1.05, [84, 76, 70], .12]))) };

  // Ten York: a tall sheet of silver-blue glass in a fine pale grid; the wedge at the top, deepest at the left, and the left edge are plain dark blue
  K.tenyork = { a: [170, 172, 168], k: G, draw: fine('tenyork', { group: [8, [1, .93, 1.04]], lit: 1 }, (p, m) => p.way === 3 ? [1.1, null, .1] : !p.way && (p.f < 4.6 - 2.2 * p.x / p.w || !m.u) ? [p.f % 2 ? .9 : 1, [58, 98, 152], .12] : wall(p) ? [1.16, null, .1] : [p.way ? .72 : (p.f % 4 ? .84 : 1.02) * (m.u % 3 ? 1 : 1.16), null, m.bars === 1 ? .1 : .05]), roof: ({ w }) => crane(w * .32, 3) };

  // One York: a sheet of silver white glass, floor by floor, a hard bright corner, and round it a flank of slate steel in shade. Set back on top a plain screen of pale fins with a dark gap under it; down on the right the glass mirrors the dark tower next door; at the street a black open floor under a white canopy
  K.oneyork = { a: [226, 218, 200], k: G, draw: fine('oneyork', { lit: 1, dim: 1, awn: [120, 126, 134] }, (p, m) => { const f = p.f, u = m.u, n = p.w - Math.max(1, Math.round(p.w * .16)), top = Math.round(p.h * .13), t = u / n, turn = (q, b) => [q[0], q[1] || null, q[2] == null ? .04 : q[2], [b, 0]];
    if (p.way === 3) return [1.12]; if (p.way) return turn([p.x === 1 ? .5 : f % 2 ? .62 : .8, [112, 112, 130], .05], -.7); if (f < top) return [u % 2 ? .74 : .88, [206, 204, 200], .03]; if (f === top) return [.42, [70, 82, 98], .05]; if (f === top + 1) return [1.14];
    if (f === p.h - 6) return [1.1]; if (f > p.h - 6) return u % 4 ? [.5, [40, 46, 56], .06] : [.9]; if (!u) return [1.2]; if (m.v === 0) return turn([f % 2 ? .6 : .8], .6);
    const dark = t > .5 && f > p.h * .4 ? 1 : 0, sky = .5 + .5 * Math.sin(t * 3.4 - f * .13 + 1.2); return f % 2 ? dark ? [.8, [58, 68, 78], .04] : [.84, [186, 184, 180], .02 + .08 * sky] : [(u % 5 === 4 ? 1.06 : .98 - .06 * t) - .36 * dark, null, .03]; }) };

  // Harbour Plaza: two of a kind under one dark crown, told apart by tone. West is a cooler grey, its deep balcony walking left and right; east is silver with a dark notch that walks
  const plaza = (id, lit, off, glass, deep) => fine(id, { lit: 1.08, dim: .74, mech: [.42], par: 1 }, (p, m) => p.f < 4 ? [p.f === 2 ? 1 : .34, p.f === 2 ? null : [70, 74, 84], .05] : p.f % 2 ? [off, glass, m.u % 3 ? .1 : .22] : p.way ? [.5] : wall(p) ? [lit] : [deep]);
  K.plazaW = { a: [186, 182, 170], k: B, draw: plaza('plazaW', .96, .95, [44, 68, 96], .56), roof: ({ w }) => block(w * .4, 2, .7, [96, 104, 112]) };
  K.plazaE = { a: [236, 214, 178], k: B, draw: plaza('plazaE', .98, 1, [82, 92, 104], .7), roof: ({ w }) => mast(w * .3, 1) };

  // Maple Leaf Square: slim and pale green, slab ends sticking out over dark glass
  K.maple = { a: [136, 184, 164], k: B, draw: fine('maple', { mech: [.5], par: 1 }, (p, m) => p.way === 3 ? [1.25] : p.f % 2 ? [1, [44, 84, 78], .16] : [p.way ? .7 : p.x && p.x < 3 ? 1.12 : .92]), roof: () => mast(1, 3) };

  // WaterPark Place: floors of pale blue glass laid between thin courses of pale stone, a stone rim on every set-back; below the shoulder the glass turns dark and a stone pier runs down it
  K.rbcwp = { a: [206, 204, 196], k: G, g: .03, draw: fine('rbcwp', { lit: 1.1, dim: .8 }, p => { const high = p.f < p.h * .3; if (p.way === 3) return [1.16, null, .05]; if (!p.way && !p.f && p.night !== 72 && p.night !== 61) return [.62, [120, 132, 146], .04]; if (p.way === 2) return [p.f % 2 ? .7 : .86, null, .04];
    if (p.way) return [p.f % 2 ? .42 : .54, [104, 122, 146], .05]; if (p.night === 72) return [1.12, null, .05]; if (p.night === bar && !high) return [.86, null, .04]; return high ? p.f % 2 ? [.95, [96, 130, 164], .16] : [.86, [178, 188, 196], .08] : p.f % 2 ? [.9, [38, 56, 80], .08] : [.8, [86, 104, 124], .06]; }) };

  // whatever has no page of its own: far ones are quiet glass in the haze, near ones plain concrete with level windows
  K._far = { a: [112, 132, 150], k: G, draw: p => [p.way === 3 ? 1.1 : (p.way ? .66 : 1) * (p.f % 3 ? .84 : 1), null, p.way ? .16 : .3] };
  K._near = { a: concrete, k: B };
  K.road = { a: [120, 118, 114], k: T };
  K.shore = { a: [150, 142, 128], k: T };
  // Royal Bank Plaza: glass with gold in it, folded like a screen, each fold bright on one side and deep amber on the other
  K.rbpS = K.rbpN = { a: [232, 170, 58], k: 'glass', g: .06, draw: p => { const n = p.w < 10 ? 2 : 3, a = p.x % n; return p.way === 3 ? [1.4, [255, 206, 104], .05] : a === 0 ? [ease(p, 1.3, 1.12), null, .1] : a === n - 1 ? [ease(p, p.f % 6 === 5 ? .36 : .62, .56), [150, 88, 22], .02] : [p.f % 3 === 2 ? .8 : 1, null, .06]; } };
}
