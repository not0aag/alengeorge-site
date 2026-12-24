/* People, fires, fireflies on the islands. */
(SKY.life = SKY.life || {}).island = K => {
  const { clamp, lerp, smooth, hash, noise } = SKY, { S, L, C, cols, rows, wl, mod, tri, cell, set, lawn, where, geo } = K;
  const G = SKY.parts.island, A = { walkers: [], flies: [], glow: [] };
  // ---- the islands
  const free = (c, r) => { const h = cell(c, r - 1); return lawn(c, r) >= 0 && (r + 1 >= rows || lawn(c, r + 1) >= 0) && h >= 0 && (C.tags[h] === 5 || !S.land[h]); }; // room for head, body and the ground under them
  /* Everybody who moves is drawn between cells: the step from one cell to the next is a short cross-fade, never a blink.
     parts: [columns, rows up, letter or a pair of letters that take turns with the column, colour] */
  const figure = (p, parts, k = 1) => { const c0 = Math.floor(p.c), r0 = Math.floor(p.r), u = smooth(.25, .75, p.c - c0), v = smooth(.47, .53, p.r - r0), m = new Map(); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const w = (x ? u : 1 - u) * (y ? v : 1 - v), c = c0 + x, r = r0 + y; if (w < .06) continue; for (const [d, h, ch, q] of parts) { if (!free(c + d, r)) continue; const i = cell(c + d, r - h), o = m.get(i); if (i >= 0 && (!o || o[0] < w)) m.set(i, [w, ch[ch.length > 1 ? c & 1 : 0], q]); } } for (const [i, [w, ch, q]] of m) set(i, ch, q, Math.sqrt(w) * k); };
  const route = P => { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot((P[i][0] - P[i - 1][0]) * 111120, (P[i][1] - P[i - 1][1]) * 80600)); return s => { s = clamp(s, 0, d[d.length - 1]); let i = 1; while (i < d.length - 1 && d[i] < s) i++; const u = (s - d[i - 1]) / (d[i] - d[i - 1]); return geo(lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u), 1); }; };
  const walk = t => { for (const w of A.walkers) { const span = w.b - w.a, at = (w.at + w.v * t / span) / 2, p = w.R(tri(at) * span + w.a), e = mod(at, 1) < .5 ? 1 : -1; figure(p, w.parts[e], lerp(.45, .8, G.deep(p.r))); } };
  // the fire: every tongue swells and sinks, the letters stay where they are; a spark now and then; the grass and the faces round it breathe with it
  const fires = t => { A.glow.forEach(([i, f, k]) => { const m = 1 + k * .5 * (noise(t * .8, f * 9) - .5); for (let o = i * 3, e = o + 3; o < e; o++) S.ink[o] = Math.min(255, S.ink[o] * m); });
    for (const [c, r] of S.fires || []) { for (let y = 0; y < 4; y++) for (let d = -1; d <= 1; d++) { const h = (d ? 1.5 : 2.6) + 1.5 * noise(t * 1.1 + d * 7 + c, 3), k = clamp(h - y); if (k < .08) continue; const i = cell(c + d, r - y); if (i >= 0) set(i, '#*^\''[y], [[255, 232, 156], [255, 178, 66], [255, 118, 46], [255, 90, 40]][y], k); }
      for (let n = 0; n < 3; n++) { const a = mod(t / (4 + n) + n * .37 + .2, 1), i = cell(Math.round(c + Math.sin(n * 2.3 + a * 2) * 2.4 * a), Math.round(r - 3 - a * 5)); if (i >= 0) set(i, '.', [255, 150, 60], .9 * Math.sin(a * 3.14)); } } };
  // somebody standing about lifts an arm once in a while
  const idle = t => { for (const [c, r, q, s, ch] of S.people || []) { const a = mod(t / (15 + 6 * hash(s, 2)) + .5, 1) * 18, i = cell(c, r), up = a > 1 && a < 4, k = .35 + .65 * Math.min(1, Math.abs(a - 1) * 2, Math.abs(a - 4) * 2); if (i >= 0 && a < 5) set(i, up ? 'Y' : ch, q, .6 * k); } };
  // fireflies low over the dark grass, each glowing where it is and turning up somewhere near next time; and a raccoon's eyes beside the picnic
  const small = t => { for (let n = 0; n < A.flies.length; n++) { const [x, y] = A.flies[n], u = t / (6 + 3 * hash(n, 4)) + hash(n, 5), b = Math.floor(u), a = u - b; if (a > .4) continue; const i = lawn(Math.round(x + 8 * (hash(n, b, 6) - .5)), Math.round(y + 2 * (hash(n, b, 7) - .5))); if (i >= 0) set(i, '.', [214, 255, 110], .8 * Math.sin(a / .4 * 3.14)); }
    if (A.coon >= 0) { const a = mod(t, 31), k = Math.min(1, Math.abs(mod(t, 7.3) - 6.9) * 6) * smooth(0, .6, a) * (1 - smooth(22, 23, a)); if (k > .05 || !t) set(A.coon, '"', [180, 255, 170], .75 * (t ? k : 1)); } };
  {
    const ave = route(G.G.avenue), p1 = route(G.PATH), p2 = route(G.PATH2), Q = G.COAT, K = G.SKIN, one = (d, q, k) => [[d, 0, '+|', Q[q]], [d, 1, 'o', K[k]]], w = (R, a, b, at, v, f) => A.walkers.push({ R, a, b, at, v, parts: { 1: f(1), [-1]: f(-1) } }), pair = (q, k) => () => [...one(0, q, k), ...one(2, k, q % 3)], dog = q => e => [...one(0, q, 1), [2 * e, 0, '-', [84, 76, 72]], [3 * e, 0, '==', [206, 160, 110]]];
    const bike = q => e => [[-1, 0, 'o', [120, 126, 146]], [0, 0, '^', Q[q]], [1, 0, 'o', [120, 126, 146]], [0, 1, 'o', K[0]], [2 * e, 0, '-', [255, 236, 180]], [3 * e, 0, '-', [120, 108, 80]]];
    w(ave, 60, 330, .3, 1, pair(0, 1)); w(ave, 40, 420, .75, 2.4, bike(3)); w(p2, 40, 300, .5, 1, dog(4)); w(p1, 60, 420, .45, 1, pair(1, 2));
    for (let n = 0; n < 60; n++) { const c = Math.floor(hash(n, 1) * cols), r = Math.floor(lerp(L.row(-48), rows - 2, hash(n, 2))), i = cell(c, r); if (i >= 0 && C.tags[i] === 5 && S.code[i] === 32) A.flies.push([c, r]); } A.flies.length = Math.min(A.flies.length, L.phone ? 5 : 9);
    A.glow = []; for (const [c, r] of S.fires || []) for (let y = -4; y <= 4; y++) for (let d = -15; d <= 15; d++) { const i = cell(c + d, r + y), k = 1 - Math.hypot(d / 16, y / 5); if (i >= 0 && k > 0 && S.land[i] && S.still.code[i] !== 32) A.glow.push([i, 1, k]); }
    const m = where(-32, -53.2); A.coon = lawn(Math.round(m.c), Math.round(m.r));
  }
  return { after: t => { idle(t); walk(t); fires(t); small(t); } };
};
