/* Every other building, far to near. Sizes are not chosen here: they come from camera.js (SKY.SIZE: x, width, roof, all in % of the CN Tower's height). 
   This file holds the shared tools and the order from far to near; the buildings themselves are in src/towers, each with its own material, crown, floors, roof machinery and lamps. */
SKY.parts.towers = (() => {
  const { clamp, lerp, smooth, hash, noise, PAL } = SKY, { mul, add, mix } = SKY.tools, { beacon } = SKY, Z = SKY.SIZE;
  let C; const groups = []; SKY.group = f => groups.push(f); const mod = (a, n) => ((a % n) + n) % n;
  // ---- light on a wall: strongest at the lit corner, falling across, down and round it; a little from the street
  const tone = (q, o = {}) => { const s = q.B.side, lit = s ? (s > 0 ? 1.3 - .7 * q.u : .6 + .7 * q.u) : 1.1 - .9 * Math.pow(Math.abs(q.u - .36), 1.3), sheen = noise(q.u * 2.2 + q.B.seed * 7, q.k * .07 + q.B.seed) - .5;
    let k = lit * (1 - .36 * smooth(.08, .85, q.k / q.H)) * (1 + .7 * sheen); if (q.face) k = (o.shade || .36) * (1.1 - .5 * q.u) * (1 - .3 * q.k / q.H); return k + .22 * Math.exp(-q.b / 7); };
  // a flat stretch of material, its letter chosen by how much light it carries
  const wall = (q, base, o = {}) => { q.c = mul(base, tone(q, o) * (o.k || .7)); q.m = o.m || 'glass'; };
  // structure: drawn letter by letter from a small pattern, floor by floor. c = colour of the ink. ' ' = dark glass
  const T = (q, rows, c, o = {}) => { const s = rows[mod(q.f + (o.up || 0), rows.length)], ch = s[mod((o.flip ? q.n - 1 - q.i : q.i) + (o.at || 0), s.length)]; q.tile = 1; q.m = null;
    if (ch === ' ') { const g = noise(q.i * .5 + q.B.seed, q.f * .33 + q.i * .2); q.ch = g > .66 && !q.face ? (g > .8 ? ':' : '.') : ' '; q.c = mul(o.glass || c, .38 * tone(q, o)); return; }
    q.ch = ch; q.c = mul(o.of && o.of[ch] || c, tone(q, o)); };
  const edge = (q, ch, c, k = 1) => { q.ch = ch; q.tile = 1; q.c = mul(c, k * (1 - .45 * smooth(.2, .95, q.k / q.H))); };
  const flick = (c, r, s = 1) => { const h = hash(c, r, 71 + s); if (h > .11) return null; const p = 9 + 22 * hash(c, r, 31), a = hash(c, r, 32); return t => .12 + .92 * smooth(.47, .53, .5 + .5 * Math.cos((t / p + a) * 6.2832)); };
  const lamp = (q, c, k = 1, g) => { const s = q.face ? .42 : 1 - .16 * smooth(.2, .9, q.k / q.H); q.c = mul(c, k * s); q.m = 'pane'; q.tile = 0; q.ch = null; q.a = [8, 8, 8]; q.spill = .1 * s; if (g) q.ch = g[hash(q.i, q.f, 17) * g.length | 0]; };
  // office floors: long runs of light, whole dark floors between
  const office = (q, o) => { const st = o.step || 2; if (q.k < (o.from || 2) || mod(q.f + (o.up || 0), st) || q.b < 3) return false; const f = q.f, on = hash(f, 1, q.B.seed); if (on > o.lit) { if (hash(f, 2, q.B.seed) < .4 && Math.abs(q.i - hash(f, 3, q.B.seed) * q.n) < 1.2) { lamp(q, o.c[0], .55); return true; } return false; }
    const run = noise(q.i * (o.run || .16) + f * 5.3 + (q.face ? 40 : 0), f * 1.7 + q.B.seed); if (run < (o.gap == null ? .36 : o.gap) || o.mull && mod(q.i + 1, o.mull) === 0) return false;
    lamp(q, o.c[hash(f, 4, q.B.seed) * o.c.length | 0], (o.k || 1) * (.5 + .55 * hash(f >> 1, 6, q.B.seed)) * (.74 + .45 * hash(q.i, f, 7)), o.g); return true; };
  // homes: one or two windows at a time, most of them dark. No two rooms the same
  const homes = (q, o) => { const st = o.step || 2; if (q.k < (o.from || 2) || mod(q.f + (o.up || 0), st) || q.b < 3) return false; const wd = o.wide || 2, g = q.i / wd | 0, h = hash(g + (q.face ? 90 : 0), q.f, q.B.seed), cl = noise(g * .45 + q.B.seed * 3, q.f * .13); if (h > o.lit * (.35 + 1.4 * cl) || wd > 1 && q.i % wd === wd - 1 && hash(g, q.f, 3) < .55) return false;
    const z = hash(g, q.f, q.B.seed + 5), c = z < .32 ? PAL.gold : z < .6 ? PAL.amber : z < .8 ? PAL.cream : z < .91 ? PAL.ember : PAL.cool; lamp(q, c, (o.k || .95) * (.5 + .7 * hash(g, q.f, 8)), null); q.wave = flick(g, q.f, q.B.seed); if (!q.face && q.B.home) C.rooms.push([q.col, q.r]); return true; };
  const NEAR = { rbc: 1, stregis: 1, dome: 1, td: 1 }, box = (id, o) => { const s = Z[id], far = NEAR[id] ? 0 : smooth(2750, 3700, s[4]); // the farther back, the quieter, and it sinks into the dark toward its foot, so the front row stands clear
    o = Object.assign({}, o, { pow: (o.pow || 1) * (1 - .4 * far), sink: .75 * far }); C.cur = SKY.ID[id]; const B = C.box(Object.assign({ x: s[0], w: s[1], h: s[2], seed: Math.round(Math.abs(s[0]) * 3) % 89 + 2 }, o)); return B; };
  const put = (c, r, ch, q, glow, wave) => C.put(Math.round(c), Math.round(r), ch, mul(q, Math.max(.16, SKY.font().cover[ch.charCodeAt(0)])), glow, wave);
  // things on roofs, written out as they look. The last line stands on row r. '*' is a red light
  const art = (c, r, lines, col = [104, 118, 160], o = {}) => { c = Math.round(c); r = Math.round(r); lines.forEach((s, y) => { for (let i = 0; i < s.length; i++) { const ch = s[i], R = r - lines.length + 1 + y; if (ch === ' ') continue; if (ch === '*') { beacon(C, c + i, R, .9); continue; } const l = o.lit && o.lit.includes(ch); put(c + i, R, ch, l ? o.lamp || [255, 206, 128] : mul(col, 1.1 - .5 * i / s.length), l ? .5 : 0); } }); };
  const top = (B, a, lines, col, o) => { const L = Math.max(...lines.map(s => s.length)), c = Math.round(B.f0 + (B.f1 - B.f0) * a - L / 2); art(c, B.roof(clamp(Math.round(c + L / 2), B.c0, B.c1 - 1)) - 1, lines, col, o); };
  const rim = (B, ch, col, glow = 0) => { for (let c = B.c0; c < B.c1; c++) { const f = c < B.f0 || c >= B.f1; put(c, B.roof(c), ch, mul(col, f ? .4 : 1), f ? 0 : glow); } };
  const pair = (B, k = 1) => { beacon(C, B.c0, B.roof(B.c0) - 1, k); beacon(C, B.c1 - 1, B.roof(B.c1 - 1) - 1, k); };
  // the ground floor of a building at the water: canopy, doors, lit lobby
  const lobby = (B, col = [255, 190, 110], a = .12, z = .88) => { for (let c = Math.round(lerp(B.c0, B.c1, a)); c < lerp(B.c0, B.c1, z); c++) { const i = c - B.c0; put(c, C.rows - 3, '_', [84, 92, 130]); put(c, C.rows - 2, i % 4 === 0 ? '|' : i % 4 === 2 ? '0' : '#', mul(col, i % 4 === 0 ? .3 : .55 + .4 * hash(i, B.seed)), i % 4 ? .3 : 0); } };

  const lay = C_ => {
    C = C_; const P = SKY.parts.heroes, K = { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby }, H = Object.assign({}, ...groups.map(f => f(K)));
    // everything drawn by one builder belongs to that building until a box says otherwise
    const AS = { tdcentre: 'tdc1', beyond: 'far1', west: 'hve1', theatre: 'king1', skytower: 'sky', east: 'east1', road: 'road', rail: 'road', hsq: 'hsqA', wp: 'rbcwp', plaza: 'plazaW', ribs: 'qq1', wing: 'wing1', club: 'club1', cibc: 'cibcL', westin: 'westinN' }; for (const k in H) { const f = H[k]; H[k] = (...a) => { C.cur = SKY.ID[a[0]] || SKY.ID[k] || SKY.ID[AS[k]] || 0; C.lay++; return f(...a); }; }
    H.beyond(); H.west(); H.theatre(); H.king(); H.stregis(); H.grey(); H.gap(); H.tdcentre('tdc1'); H.tdcentre('tdc2'); H.fcp(); H.scotia(); H.commerce();
    H.rbc(); H.ritz(); H.simcoe(); C.cur = SKY.ID.td; C.lay++; P.td(C); H.rbp('rbpN'); H.rbp('rbpS'); H.york16(); H.maple(); H.trust(); H.cibc('cibcR', -1, true); H.cibc('cibcL', 1, false); H.scott(); H.ltower(); H.skytower(); H.prestige(); H.east();
    H.dome(); C.cur = SKY.ID.cn; C.lay++; P.cn(C); H.delta(); H.york18(); H.ice(); H.tenyork(); H.road(-24, 210); H.oneyork(); H.plaza('plazaW', .8); H.plaza('plazaE', 1); H.wp(); H.pinnacle(); H.teal();
    H.ribs('qq1'); H.ribs('qq2'); H.ribs('qq3'); H.wing('wing1', 0); H.wing('wing2', 1); H.club('club1'); H.club('club2'); H.club('club3'); H.rail(-64, 104); H.quay(); H.hsq(); H.qq10(); H.westin('westinN', false); H.westin('westinS', true); H.star();
  };
  return { lay };
})();
