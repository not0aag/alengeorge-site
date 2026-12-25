/* The brush for everything that moves on the finished picture (after the daylight is added). It works with how bright a whole cell looks, not with ink,
   so a figure on bright grass never carries a black cell: what lies behind keeps showing through as far as the figure does not cover it.
   add() gathers one figure between the cells, flush() lays it down. */
SKY.lifeBrush = K => { const { S, L, cols, rows, cell } = K, { clamp, lerp, smooth, hash } = SKY, cv = SKY.font().cover, n = cols * rows, W = new Float32Array(n), B = new Float32Array(n), Q = new Float32Array(n * 3), X = new Uint8Array(n); let list = [];
  const o = { solid: 0, d: 0, lv: [0, 0, 0], left: 0, right: 0, h: 23.9, dark: 1 };
  // once a frame: d = how much of the daylight figure shows, lv = the light on it, left / right = where its small shadow falls
  o.begin = () => { const l = S.day; o.h = S.hour == null ? 23.9 : S.hour; if (!l) { o.d = 0; o.dark = 1; return o; } o.d = l.k; o.dark = l.dark; const m = (l.amb[0] + l.amb[1] + l.amb[2]) / 3, noon = smooth(25, 60, l.alt), hot = .16 + .56 * smooth(4, 48, l.alt); for (let j = 0; j < 3; j++) o.lv[j] = (l.amb[j] * .4 + m * .6) / 255 * (.95 + .5 * noon) + l.sun[j] / 255 * hot;
    const al = Math.max(3, l.alt) * Math.PI / 180, a = clamp(Math.sin((l.az + 12) * Math.PI / 180) / Math.tan(al) * 1.3, -1, 1), p = .5 * smooth(.5, 8, l.alt); o.left = p * Math.max(0, a); o.right = p * Math.max(0, -a); return o; };
  // cell i takes the look (R, G, B) as far as it is covered (w); the letter changes once half of it is
  o.paint = (i, R, G, B, w, ch) => { if (i < 0 || w < .015) return; const q = i * 3, I = S.ink, c = S.code[i], e = c === 32 ? 0 : cv[c], u = 1 - w; if (w >= .5 || c === 32) S.code[i] = ch; const f = 1 / Math.max(.12, cv[S.code[i]]); R = (I[q] * e * u + R * w) * f; G = (I[q + 1] * e * u + G * w) * f; B = (I[q + 2] * e * u + B * w) * f; const m = Math.max(R, G, B), z = m > 255 ? 255 / m : 1; I[q] = R * z; I[q + 1] = G * z; I[q + 2] = B * z; };
  // colour q: by night a thin letter ch that shines k by itself, by day the full letter dch in the light of the hour, z = how much of that light reaches it
  o.put = (i, ch, q, k, dch, w, z = 1) => { if (i < 0 || w < .01) return; const d = o.d, a = d > .3 + .4 * hash(i, 77) ? dch : ch, e = k * cv[ch] * (1 - d); if (!W[i]) { list.push(i); B[i] = 0; Q[i * 3] = Q[i * 3 + 1] = Q[i * 3 + 2] = 0; } W[i] += w; if (w > B[i]) { B[i] = w; X[i] = a; } for (let j = 0; j < 3; j++) Q[i * 3 + j] += w * q[j] * (e + d * o.lv[j] * z * .86); };
  o.flush = (k = 1) => { for (const i of list) { const w = W[i], c = Math.min(1, w); o.paint(i, Q[i * 3] / w, Q[i * 3 + 1] / w, Q[i * 3 + 2] / w, (c * o.d + Math.sqrt(c) * (1 - o.d)) * k, X[i]); if (o.solid) K.body(i, c * k, o.solid); W[i] = 0; } list.length = 0; };
  // a letter at a place between the cells
  o.at = (c, r, ch, q, k, dch, w = 1, z = 1) => { const x = Math.floor(c), y = Math.floor(r), u = smooth(.1, .9, c - x), v = smooth(.1, .9, r - y); o.put(cell(x, y), ch, q, k, dch, w * (1 - u) * (1 - v), z); o.put(cell(x + 1, y), ch, q, k, dch, w * u * (1 - v), z); o.put(cell(x, y + 1), ch, q, k, dch, w * (1 - u) * v, z); o.put(cell(x + 1, y + 1), ch, q, k, dch, w * u * v, z); };
  o.shade = (i, k) => { if (i < 0 || k < .01) return; k = 1 - k; S.ink[i * 3] *= k; S.ink[i * 3 + 1] *= k; S.ink[i * 3 + 2] *= k; };
  return o; };
/* The city's street: by night rooms, the elevator, a streetcar, cars, people. Drawn before the water, so the lake mirrors all of it. By day the same cars, streetcar and walkers are small coloured shapes, drawn on the finished picture; their lamps come up from 20:15.
   Whatever moves shares its light between the cells it is passing, so nothing jumps from letter to letter. */
(SKY.life = SKY.life || {}).street = K => {
  const { clamp, lerp, smooth, hash, noise } = SKY, { S, L, C, cols, rows, wl, mod, tri, cell, set } = K;
  const A = { rail: wl - 2, road: wl - 5, rooms: [], end: L.col(121) }, axis = Math.round(L.cx / 6 - .5);
  { const rooms = C.rooms.filter(([c, r]) => { const i = r * cols + c, q = S.still.ink; return S.still.code[i] !== 32 && q[i * 3] > 60 && q[i * 3] > q[i * 3 + 2]; }), n = Math.min(26, rooms.length); for (let k = 0; k < n; k++) { const [c, r] = rooms[Math.floor((k + .5) * rooms.length / n)]; A.rooms.push([c, r, k % 9 === 4 ? 0 : k % 3 ? 2 : 1, k * 7 + 1]); } }
  { let q = Math.round(L.row(65.5)); for (let y = Math.round(L.row(75)); y < L.row(60); y++) if ([-2, -1, 0, 1, 2].some(d => S.still.code[y * cols + axis + d] === 42)) { q = y; break; } A.ledge = q + 1; }

  // colour q over what is there, k = how much of the cell it covers; the letter changes only once it covers half
  const over = (i, ch, q, k) => { if (i < 0 || k < .02) return; const o = i * 3, was = S.code[i] === 32 ? 0 : 1; if (k >= .5) S.code[i] = ch.charCodeAt(0); else if (!was) S.code[i] = ch === '_' ? 95 : 58; for (let j = 0; j < 3; j++) S.ink[o + j] = lerp(was * S.ink[o + j], q[j], k); };
  const across = (x, r, ch, q, k = 1) => { const c = Math.floor(x), f = x - c; over(cell(c, r), ch, q, k * (1 - f)); over(cell(c + 1, r), ch, q, k * f); };

  // ---- the CN Tower: four people roped together round the ledge, and one car in the shaft, about a minute from foot to pod
  const edgewalk = t => { const w = 9.2 * C.u / 2 * .74; for (let n = 0; n < 4; n++) { const a = (t / 150 - .1 + n * .075) * Math.PI * 2, k = smooth(0, .35, Math.cos(a)); across(axis + Math.sin(a) * w, A.ledge, 'i', [255, 250, 236], k); } };
  const lift = t => { const u = tri(t / 140 + .2), y = L.row(lerp(1, 60.5, smooth(.06, .94, u))), r = Math.floor(y), f = y - r; for (const [d, k] of [[0, 1 - f], [1, f]]) if (r + d < L.row(SKY.SIZE.qq2[2] + 3)) over(cell(axis, r + d), ':', [255, 236, 200], k); };

  // ---- the street
  const tagged = (r, id, c) => { const i = cell(c, r); return i >= 0 && C.tags[i] === id ? i : -1; };
  // one streetcar on Queens Quay, there and back with a quiet while between. At t = 0 it stands clear in the gap left of the tower
  const M = 30.2 * SKY.size(1, 2650) * C.u, V = 2.1, run = (A.end + M) / V, loop = run + 36, t0 = (L.col(-10.6) + M) / V, RED = [255, 46, 40], PANE = [255, 226, 178];
  const streetcar = t => { const T = t + t0, back = mod(Math.floor(T / loop), 2), s = mod(T, loop); if (s > run) return; const x = back ? A.end - s * V : s * V - M;
    for (let c = Math.floor(x) - 1; c <= x + M + 1; c++) { const k = clamp(Math.min(c + 1, x + M) - Math.max(c, x)) * smooth(0, 7, A.end - c), i = tagged(A.rail, 2, c); if (i < 0) continue; const e = Math.min(c + .5 - x, x + M - c - .5), cap = clamp(1.3 - e);
      over(i, e < .95 ? (c + .5 - x < M / 2 ? '[' : ']') : '#', [0, 1, 2].map(n => lerp(PANE[n], RED[n], cap)), k); const up = i - cols; if (S.code[up] === 32 || S.code[up] === 95) over(up, '_', RED, k * .8); }
    const nose = back ? x - 1 : x + M, c = Math.floor(nose); for (const d of [0, 1]) over(tagged(A.rail, 2, c + d), '-', [255, 244, 214], .5 * (d ? nose - c : 1 - nose + c) * smooth(0, 7, A.end - c)); };
  // the raised expressway behind: few cars, all of one lane at one pace
  const CARS = []; for (let n = 0, m = Math.ceil(cols / 24); n < m; n++) CARS.push([n % 2 ? 1 : -1, (n + .7 * hash(n, 1)) / m * (cols + 8)]);
  const cars = t => { for (const [d, at] of CARS) { const x = mod(at + d * 1.7 * t, cols + 8) - 4, c = Math.round(x); for (let i = c - 2; i <= c + 2; i++) { const a = Math.abs(i - x), behind = (i - x) * d < 0; over(tagged(A.road, 1, i), '-', d > 0 ? [214, 52, 44] : [236, 224, 196], .85 * clamp(1 - a / (d > 0 || behind ? 1.2 : 1.9))); } } };
  // a few people out late on the promenade
  const WALK = [[-19.8, 5, 0], [37.5, 6, 2], [88, 6, 4]], strollers = t => { for (const [x, w, s] of WALK) for (const d of [0, 1.6]) across(L.col(x) + d + w * Math.sin(t / 26 + s), wl - 1, 'i', d ? [196, 150, 128] : [214, 196, 176], .8); };

  // ---- people at home: a television, someone passing the window, a lamp fading out for the night
  const dim = (i, k) => { for (let j = 0; j < 3; j++) S.ink[i * 3 + j] *= k; };
  const homes = t => { for (const [c, r, kind, s] of A.rooms) { const i = r * cols + c; if (kind === 0) { const f = .62 + .3 * noise(t * .5 + s * 9, s); for (let j = 0; j < 3; j++) S.ink[i * 3 + j] = [110, 164, 240][j] * f; } else if (kind === 1) { const x = mod(t / 40 + hash(s, 2), 1) * 24 - 4; for (const d of [0, 1]) if (S.code[i + d] !== 32) dim(i + d, 1 - .55 * clamp(1.3 - Math.abs(x - d))); } else dim(i, .25 + .75 * smooth(-.95, -.75, Math.sin(t / 34 + s * 1.7))); } };

  // ---- the same street by day. w = what the night's lights have not yet taken over
  const P = SKY.lifeBrush(K), PAINT = [[232, 234, 236], [206, 52, 46], [58, 112, 196], [236, 186, 60], [150, 160, 170], [70, 150, 130]], EIGHT = 56, HASH = 35, busy = h => .3 * smooth(5.2, 7, h) * (1 - smooth(20, 22, h)) + .7 * Math.exp(-((h - 8.1) ** 2) / 1.6) + .7 * Math.exp(-((h - 17.2) ** 2) / 2.6);
  const MORE = CARS.map(([d, at], n) => [d, at + (cols + 8) / CARS.length * (.42 + .16 * hash(n, 8)), n]);
  const light = (i, q, w) => { if (i >= 0) P.paint(i, q[0], q[1], q[2], w, 45); };
  /* the waterfront by day: a pale edge of stone, under it the foot of the wall as a thin broken line with the lake showing through, trees in small round heaps, yellow umbrellas on the little beach west of the tower, a few boats tied up. x in the picture's own units */
  const EDGE = wl - 1, HEAP = [...(L.phone ? [] : [-14.6, -10]), 24.4, 28.8, 49.8, 72.6, 97, 101.4, 131, 140, 163, 167.6], BEACH = [-33.5, -20.5], wetAt = K.wet, small = L.phone;
  const waterfront = (t, w) => { for (let c = 0; c < cols; c++) { const s = c > L.col(BEACH[0]) && c < L.col(BEACH[1]), i = cell(c, EDGE), e = Math.min(1, Math.min(c + 1, cols - c) / 6); P.paint(i, (s ? 226 : 196) * P.lv[0] * .62, (s ? 196 : 188) * P.lv[1] * .62, (s ? 142 : 172) * P.lv[2] * .62, .8 * w * e, HASH); const z = hash(c, 61), g = smooth(.4, .56, noise(c * .21 + 3, 5.5)) * (z < .84 ? 1 : .15); P.paint(wetAt(c, wl), 40 * P.lv[0] * .6, 50 * P.lv[1] * .6, 60 * P.lv[2] * .6, .8 * w * e * g, z < .3 ? 95 : z < .64 ? 45 : 46); }
    const k = C.u / 1.56, side = P.left > P.right ? -1 : 1; for (const x of HEAP) { const m = L.col(x), R = 2.5 * k, c0 = Math.floor(m - R), n = hash(Math.round(x * 3), 5); for (let c = c0; c <= m + R + 1; c++) { const u = (c - m) / R, a = clamp(1.35 - u * u); P.put(cell(c, EDGE - 1), HASH, [36, 78, 36], 0, 56, a, .62 - .2 * u * side); if (Math.abs(u) < .7) P.put(cell(c, EDGE - 2), HASH, n < .5 ? [78, 122, 42] : [54, 106, 46], 0, 56, clamp(1.6 - 2.8 * u * u), .92 - .4 * u * side); } }
    // LOW white houses at the feet of the WaterClub pair. West: a pavilion of clear glass between thin posts under a flat roof, half of it two floors high (on the phone, where the first tower stands alone, one floor at its foot). East: white terraces in two steps, planted along the edge
    { const X = x => Math.round(L.col(x)), lay = (c, up, q, z) => P.put(cell(c, EDGE - up), HASH, q, 0, HASH, 1, z), WHITE = [240, 230, 208], PANE = [70, 100, 104];
      for (let c = X(small ? 12.4 : 31.4), a = c, m = small ? a : X(34.6), b = X(small ? 18.8 : 38.4); c < b; c++) { const post = (c - a) % 4 === 0 || c === b - 1; lay(c, 1, post ? WHITE : PANE, post ? .74 : .8); lay(c, 2, WHITE, .86); if (c < m) lay(c, 3, c === m - 1 || c === a ? WHITE : PANE, c === a ? .8 : .72); }
      if (!small) for (let c = X(43.8), m = X(45.4), b = X(48); c < b; c++) { lay(c, 1, c < m || (c - m) % 3 === 0 ? WHITE : [150, 146, 134], c < m ? .84 : .66); P.put(cell(c, EDGE - (c > m ? 3 : c < m ? 2 : 1)), HASH, c === m ? WHITE : c < m ? [78, 122, 52] : [66, 112, 50], 0, c === m ? HASH : 56, .9, .8); if (c >= m) lay(c, 2, WHITE, .84); } }
    // the belt of trees in front of the stadium, and on a wide screen the long pale green roof on the quay beside it
    if (!small) for (let c = Math.round(L.col(-24.5)), z = L.col(-15.8); c < z; c++) { P.put(cell(c, EDGE - 2), HASH, [136, 158, 122], 0, HASH, 1, .78); P.put(cell(c, EDGE - 1), HASH, [58, 74, 84], 0, 73, .9, c % 4 ? .7 : 1.5); }
    for (const [c, r, a, l, u, q, ch] of SKY.grove) P.put(cell(c, r), HASH, q, 0, ch, a, (.26 + 1.05 * l) * (1 - .3 * u * side) + .05 * Math.sin(t * .5 + c * .35 + r));
    for (let n = 0; n < (small ? 3 : 4); n++) { const m = Math.round(L.col(lerp(BEACH[0] + 2.4, BEACH[1] - 2.4, n / (small ? 2 : 3)))); for (const d of cols > 300 ? [-1, 0, 1] : [0, 1]) P.put(cell(m + d, EDGE - 1), HASH, [255, 206, 44], 0, HASH, 1, 1.15); } };
  const jogger = t => { const a = L.col(-60), b = L.col(172), s = mod(t * 5.2, 2 * (b - a)), x = s < b - a ? a + s : 2 * b - a - s; P.at(x, wl - 1, EIGHT, [236, 60, 120], 0, EIGHT, 1); };
  const byDay = t => { P.begin(); const h = P.h, w = 1 - P.dark; if (w < .01) return; const on = h > 12 ? smooth(20.2, 20.9, h) : 1 - smooth(5.3, 6, h), many = busy(h);
    const car = (d, at, n, k) => { if (k < .02) return; const x = mod(at + d * 1.7 * t, cols + 8) - 4, c = Math.floor(x), q = PAINT[Math.floor(hash(n, 12) * 6)]; for (let i = c - 2; i <= c + 3; i++) { const a = Math.abs(i - x), v = clamp(1.7 - a); P.put(tagged(A.road, 1, i), HASH, q, 0, HASH, v * k); } P.flush(w); if (on > 0) for (const i of [Math.floor(x + d * 2), Math.floor(x + d * 2) + 1]) light(tagged(A.road, 1, i), d > 0 ? [96, 22, 18] : [110, 102, 78], on * w * k * .8 * clamp(1 - Math.abs(i - x - d * 2))); };
    CARS.forEach(([d, at], n) => car(d, at, n, 1)); for (const [d, at, n] of MORE) car(d, at, n + 40, clamp((many - .9 * hash(n, 9)) * 5));
    const T = t + t0, back = mod(Math.floor(T / loop), 2), s = mod(T, loop); if (s <= run) { const x = back ? A.end - s * V : s * V - M; for (let c = Math.floor(x) - 1; c <= x + M + 1; c++) { const k = clamp(Math.min(c + 1, x + M) - Math.max(c, x)) * smooth(0, 7, A.end - c), i = tagged(A.rail, 2, c); if (i < 0) continue; const e = Math.min(c + .5 - x, x + M - c - .5); P.put(i, HASH, e < 1.2 ? [226, 40, 34] : [198, 44, 40], 0, HASH, k); P.put(i - cols, HASH, [232, 226, 216], 0, 61, k * .8); } P.flush(w); if (on > 0) { const nose = back ? x - 1 : x + M, c = Math.floor(nose); for (const d of [0, 1]) light(tagged(A.rail, 2, c + d), [120, 112, 90], on * w * (d ? nose - c : 1 - nose + c) * smooth(0, 7, A.end - c)); } }
    waterfront(t, w); P.flush(w);
    // along the promenade, and roped together in red on the tower's ledge from ten to half past eight
    const out = smooth(7.5, 9.5, h) * (1 - smooth(19, 20.5, h)); for (const [x, m, s] of WALK) for (const d of [0, 1.6]) P.at(L.col(x) + d + m * Math.sin(t / 26 + s), wl - 1, EIGHT, d ? [214, 92, 70] : [240, 236, 226], 0, EIGHT, .85); for (const [x, m, s] of [[8, 6, 1], [58, 7, 3], [108, 6, 5]]) for (const d of [0, 1.7]) P.at(L.col(x) + d + m * Math.sin(t / 24 + s), wl - 1, EIGHT, d ? [84, 146, 216] : [244, 200, 90], 0, EIGHT, .85 * out); if (h > 5.8 && h < 20.5) jogger(t);
    const up = smooth(9.6, 10.4, h), g = 9.2 * C.u / 2 * .74; for (let n = 0; n < 4; n++) { const a = (t / 150 - .1 + n * .075) * Math.PI * 2; P.at(axis + Math.sin(a) * g, A.ledge, EIGHT, [236, 84, 46], 0, EIGHT, .9 * up * smooth(0, .35, Math.cos(a))); } P.flush(w); };
  return { after: byDay, before: t => { lift(t); edgewalk(t); cars(t); streetcar(t); homes(t); strollers(t); } };
};
