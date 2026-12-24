SKY.group(K => {
  const { C, PAL, clamp, lerp, hash, noise, mul, beacon, mod, tone, edge, flick, lamp, box, put, top } = K;
  // one letter of structure
  const cell = (q, ch, c, k = 1) => { q.ch = ch; q.tile = 1; q.m = null; q.c = mul(c, k * tone(q)); }, dark = q => cell(q, ' ', [60, 60, 80]);
  // lit rooms stand in a few groups; the rest of the wall sleeps. A group: top, bottom (parts of the height), left, right (parts of the front), how many are in, their light
  const nest = (q, L, up = 0) => { if (q.face || q.k < 2 || q.b < 5 || mod(q.f + up, 2)) return false; const h = q.k / q.H;
    for (const [a, z, l, r, p, c] of L) if (h >= a && h < z && q.u >= l && q.u < r) { if (hash(q.i, q.f, q.B.seed + 9) > p) return false; lamp(q, c, .55 + .42 * hash(q.i, q.f, 8), hash(q.i, q.f, 12) < .2 ? ':=' : null); q.wave = flick(q.i, q.f, 5); C.rooms.push([q.col, q.r]); return true; }
    return false; };
  // the ground floor: a dark base with a door here and there, a canopy over it and a warm step of light. at: places along the front
  K.doors = (B, at, col = [255, 176, 96]) => { const R = C.rows; for (const a of at) { let c = Math.round(lerp(B.c0, B.c1 - 1, a)); const g = C.L.phone ? 9 : 11, d0 = mod(c - 4 + 5, g) - 5; if (Math.abs(d0) < 3) c += d0 < 0 ? -3 - d0 : 3 - d0; /* clear of the quay lamps */ for (let d = -1; d <= 1; d++) { put(c + d, R - 3, '_', [120, 110, 120]); put(c + d, R - 2, d ? d < 0 ? '[' : ']' : '#', mul(col, d ? .3 : .85), d ? .05 : .4); } } };
  const doors = K.doors;

  // Harbour Square, the two slim towers
  const hsq = () => {
    // slate, nearly all dark: a lit corner, a floor line now and then
    let B = box('hsqA', { side: 1, sw: .16, top: u => u < .3 ? 1 : 0, shade: q => { const c = [112, 128, 172]; if (q.k === 0) return edge(q, '=', c, q.face ? .5 : 1.1); if (q.face) return dark(q);
      if (q.i === 0) return cell(q, '|', [150, 166, 210]); if (nest(q, [[.2, .36, .4, 1, .8, PAL.cream], [.66, .76, .2, .7, .8, PAL.gold]])) return; const z = mod(q.f, 4); cell(q, z === 1 ? '-' : z === 3 && q.i % 2 ? ':' : ' ', c, z === 1 ? .62 : .34); } });
    top(B, .62, ['_n_'], [84, 96, 130]);
    // pale piers from the ground to the roof, and a flank of turquoise glass
    B = box('hsqB', { side: 1, sw: .2, shade: q => { const pale = [206, 208, 232], sea = [44, 196, 222];
      if (q.face) return q.k === 0 ? edge(q, '=', sea) : q.i === q.n - 1 ? cell(q, '|', sea, 1.6) : cell(q, mod(q.f, 2) ? '=' : ' ', sea, 1.7);
      if (q.k === 0) return edge(q, '=', pale); if (q.i === q.n - 1) return dark(q); if (q.i % 3 === 0) return cell(q, '|', pale, q.i ? .78 : 1.1);
      if (nest(q, [[.12, .28, .3, .7, .75, PAL.gold], [.52, .7, 0, .4, .8, PAL.cream]])) return; cell(q, mod(q.f, 2) ? ' ' : '-', pale, .24); } });
    top(B, .5, ['   !   ', ' [::]n '], [120, 126, 156]); doors(B, [.3]);

    // the long wall in red brick: a far end turned away, the main run, a black inner curve, then the end block that stands forward on the ground. Few floors are drawn and few are lit
    const cut = n => [Math.round(n * .1), Math.round(n * .62), Math.round(n * .77)], brick = [124, 62, 52], rose = [196, 104, 82];
    B = box('hsqC', { side: -1, sw: .1, top: u => u > .5 && u < .76 ? .9 : 0, shade: q => { const [p, m, e] = cut(q.n), line = mod(q.f, 4) === 0;
      if (q.face) return q.k ? cell(q, q.i ? ' ' : '|', brick, .8) : edge(q, '=', brick, .4);
      if (q.k === 0) return q.i > m && q.i < e ? edge(q, '-', brick, .5) : edge(q, '=', rose, q.i < p ? .5 : q.i > m ? 1.1 : .85);
      if (q.i === e) return cell(q, '|', rose, 1.15); if (q.i === p) return cell(q, '|', brick, 1); if (q.i === q.n - 1) return cell(q, '|', brick, .7);
      if (q.i < p) return cell(q, line ? '-' : ' ', brick, .5);
      if (q.i > m && q.i < e) return cell(q, line && q.i < m + 3 ? '-' : ' ', brick, .4);
      if (q.i === m) return cell(q, line ? ')' : ' ', brick, .6);
      if (nest(q, [[.1, .24, .14, .34, .85, PAL.amber], [.42, .5, .3, .5, .85, PAL.gold], [.62, .78, .14, .3, .8, PAL.amber], [.56, .66, .46, .6, .8, PAL.ember], [.2, .36, .84, .95, .9, PAL.gold], [.56, .64, .84, .95, .9, PAL.amber]])) return;
      // two storeys of unlit panes to every drawn floor: only just there, so the wall is a wall and not a frame
      if (line) return cell(q, q.i > e ? '=' : '-', brick, q.i > e ? .8 : .56); if (mod(q.f, 4) === 2) return cell(q, q.i > e ? '-' : (q.i - p) % 5 ? '_' : '|', brick, .42); cell(q, (q.i - p) % 5 ? ' ' : '|', brick, .3); } });
    top(B, .26, ['  !   ', '_[::]_'], [120, 84, 70]); top(B, .9, ['[:n]'], [130, 92, 76]);
    // a balcony party: a string of coloured bulbs over a few friends and a rail
    { const n = B.f1 - B.f0, c = B.f0 + Math.round(n * .4), r = B.r0 + Math.round(B.H * .3), bulbs = [[255, 120, 150], [255, 206, 110], [110, 230, 200]];
      for (let i = 0; i < 6; i++) { const ph = i * 1.9; put(c + i, r, i % 2 ? '.' : 'o', bulbs[i % 3], .6, t => .85 + .2 * Math.sin(t * .7 + ph)); put(c + i, r + 1, 'i ii i'[i], [186, 120, 84], .05); put(c + i, r + 2, '=', mul(rose, .8)); } }
    // the garden deck: hedge, a blue pool lit from below, hedge; under it the terrace wall between slanting fins, two rooms on
    const n = B.f1 - B.f0, e = B.f0 + cut(n)[2], a = B.c0 - Math.round(C.u), R = C.rows - 2, p0 = Math.round(lerp(B.c0, e, .34)), p1 = Math.round(lerp(B.c0, e, .74));
    for (let c = a; c < e; c++) { const pool = c >= p0 && c < p1, g = noise(c * .5, 3), ph = c * .8;
      if (pool) { const end = c === p0 || c === p1 - 1; put(c, R - 3, end ? c === p0 ? '(' : ')' : (c - p0) % 3 ? '~' : '=', end ? [120, 190, 210] : [40, 196, 240], end ? .1 : .75, end ? null : t => .92 + .1 * Math.sin(t * .6 + ph)); }
      else if (c >= B.c0 && g > .36) C.tile(c, R - 3, g > .62 ? '&' : g > .5 ? '%' : 'o', mul([54, 110, 70], .3 + .5 * hash(c, 5))); else C.tile(c, R - 3, ' ', brick);
      C.tile(c, R - 2, c === a ? '_' : '=', mul([176, 124, 98], pool ? .55 : .8));
      for (let y = 0; y < 2; y++) { const u = c + y - a, i = mod(u, 6), on = y === 1 && ((u / 6 | 0) === 1 || (u / 6 | 0) === 3) && i > 1 && i < 5; if (i === 0) C.tile(c, R - y, '\\', [150, 108, 88]); else if (on) put(c, R - y, i === 3 ? 'n' : '#', mul(PAL.amber, .75), .2); else C.tile(c, R - y, ' ', brick); } }
    doors(B, [.9]);
  };

  // 10 Queens Quay: a plum black slab. Its bare spine is the one thing lit: stairs climbing floor by floor
  const qq10 = () => { const plum = [138, 100, 138], B = box('qq10', { side: 1, sw: .3, top: u => u < .1 || u > .72 ? 1 : 0, shade: q => { const l = Math.round(q.n * .42), r = l + 3;
    if (q.k === 0) return edge(q, '=', [190, 150, 186], q.face ? .4 : 1); if (q.face) return cell(q, q.i === q.n - 1 ? ':' : ' ', plum, .7);
    if (q.i === l || q.i === r) return cell(q, '|', [176, 140, 170], q.i === l ? .9 : .7);
    if (q.i > l && q.i < r) { if (q.b > 4 && q.k > 1 && mod(q.f, 2) === 0 && q.i - l === (mod(q.f, 4) ? 1 : 2)) { lamp(q, PAL.cream, .6 + .2 * hash(q.f, 3), '#'); return; } return cell(q, mod(q.f, 2) ? q.i - l === 1 ? '/' : '\\' : ' ', plum, .5); }
    if (q.i === 0) return cell(q, '|', plum, 1); if (nest(q, [[.34, .48, .6, 1, .8, PAL.ember], [.7, .78, 0, .4, .8, PAL.amber]])) return; const z = mod(q.f, 6); cell(q, z === 2 ? '-' : z === 4 && q.i % 2 && q.i < l ? ':' : ' ', plum, z === 2 ? .6 : .36); } });
    top(B, .4, ['   | ', '_[:]_'], [120, 92, 116]); doors(B, [.38]); };

  // Pinnacle Centre, second row: teal glass, a pale roofline in steps, the white spine beside a last strip of glass
  const pinnacle = () => { const B = box('pinnacle', { side: -1, sw: .16, pow: .72, top: u => (u < .22 ? 2 : u < .5 ? 1 : u < .74 ? 0 : u < .92 ? 1 : 3) * C.v, shade: q => { const s = Math.round(q.n * .72), z = Math.max(s + 2, q.n - 1), sea = [52, 170, 160];
    if (q.k === 0) return edge(q, q.i >= s && q.i < z && !q.face ? 'H' : '=', q.i >= s && !q.face ? [186, 208, 216] : [120, 214, 200], q.face ? .5 : 1);
    if (q.face) return cell(q, q.i ? ' ' : '|', sea, .7); if (q.i >= s && q.i < z) return cell(q, q.i === s ? ' ' : 'I', [128, 158, 168], .85); if (q.i >= z) return dark(q);
    if (nest(q, [[.12, .24, .2, .5, .85, PAL.cream]])) return; cell(q, mod(q.f, 3) === 0 ? '=' : ' ', sea, .8); } });
    top(B, .7, ['   n  ', '[##:]_'], [70, 100, 108]); beacon(C, B.f1 - 2, B.roof(B.f1 - 2) - 1, .7); };

  // the teal pair by the ferry docks: behind, round balconies under a pale tilted visor; in front, a lower block in a white frame with a visor of its own
  const teal = () => { const B = box('teal', { side: -1, sw: .16, top: u => (u < .26 ? 2 : u > .84 ? 1 : 0) * C.v, shade: q => { const at = Math.round(q.H * .36), r = Math.max(4, Math.round(q.n * .72)), k = q.r - q.B.r0, white = [176, 214, 208], sea = [40, 164, 160];
    if (q.k === 0) { const v = !q.face && q.u > .2 && q.u < .8; return edge(q, v ? '=' : '_', v ? [206, 228, 226] : [96, 190, 186], q.face ? .5 : 1); } if (q.face) return q.i ? dark(q) : cell(q, '|', sea, 1.1);
    if (k === at && q.i > 0 && q.i < r) return cell(q, q.i === 1 ? '/' : '=', white, 1.15); if (k === at + 1 && q.i <= r) return cell(q, ' ', white);
    if (k > at + 1 && q.i <= r) { if (q.i === 0 || q.i === r) return cell(q, '|', white, q.i ? .6 : 1); if (nest(q, [[.48, .7, .05, .8, .8, PAL.gold]])) return; const z = mod(q.f, 3); return cell(q, z === 0 ? '-' : z === 1 && q.i % 3 === 0 ? '|' : ' ', sea, z ? .45 : .8); }
    if (k > at && q.i > r) return dark(q);
    if (nest(q, [[.1, .22, .5, .9, .8, PAL.cream]])) return; const c = q.n >> 1, w = Math.max(1, Math.round(q.n * .22)); if (q.i === c - w) return cell(q, '(', sea, 1.1); if (q.i === c + w) return cell(q, ')', sea, 1.1); cell(q, mod(q.f, 2) && Math.abs(q.i - c) < w ? '-' : ' ', sea, .6); } });
    const c = Math.round(lerp(B.f0, B.f1, .3)); beacon(C, c, B.roof(c) - 1, .5); doors(B, [.42], [255, 206, 150]); };

  // the Westin: eight-sided pale concrete, so three faces show, parted by their corner lines. Hotel floors light up a few together. The north tower is the same stone, further off and nearly asleep
  const westin = (id, drum) => { const stone = [112, 142, 200], B = box(id, { side: -1, sw: .2, seed: drum ? 5 : 12, pow: drum ? 1 : .68, shade: q => { const j = Math.round(q.n * .7), pale = q.i > j, x = drum ? .9 : .7;
    if (q.k === 0) return edge(q, '=', stone, q.face ? .45 : pale ? 1.1 : .9); if (q.face) return cell(q, q.i === 0 ? '|' : mod(q.f, 4) ? ' ' : '-', stone, 1);
    if (q.i === j) return cell(q, '|', stone, 1.05); if (q.i === 0) return cell(q, '|', stone, .85);
    if (nest(q, drum ? [[.08, .2, .1, .68, .85, PAL.gold], [.42, .54, .2, 1, .85, PAL.gold], [.68, .82, 0, .5, .85, PAL.amber]] : [[.26, .34, .1, .6, .8, PAL.gold], [.6, .72, .4, 1, .7, PAL.amber]])) return;
    const z = mod(q.f, 4); const pane = z === 3 && q.i % 2 && (pale || q.i > j - 3); cell(q, z === 1 ? '-' : pane ? ':' : ' ', stone, (z === 1 ? pale ? .85 : .5 : .42) * x); } });
    if (drum) { // neck, the round room that used to turn, the dark drum above it, vents on the roof. Two soft lights still go round it, once in three minutes
      const m = (B.c0 + B.c1) >> 1, R = Math.round(B.W * .34), i = Math.max(1, R - 2), r = B.r0 - 2;
      for (let d = -R; d <= R; d++) { const s = 1 - .55 * Math.abs(d / R), end = d === -R ? '(' : d === R ? ')' : null, side = Math.abs(d) === i ? '|' : null, at = 2 * Math.asin(clamp(d / R, -1, 1));
        put(m + d, r, end || (d % 3 ? '=' : '+'), [255, 184, 92], .9, t => .8 + .26 * Math.cos(at - t * .07));
        if (Math.abs(d) <= i) { put(m + d, r + 1, side || ':', mul([132, 124, 138], s)); put(m + d, r - 1, side || '-', mul([130, 122, 138], s)); put(m + d, r - 2, d === -1 || d === i - 1 ? 'n' : '_', mul([150, 146, 172], s)); } }
      beacon(C, m + 1, r - 3, .8); C.S.ring = { m, R, r }; }
    else top(B, .42, ['_n_:_  ', '[::::]'], [104, 100, 116]);
    doors(B, drum ? [.3, .66] : [.5]); };
  return { hsq, qq10, pinnacle, teal, westin };
});
