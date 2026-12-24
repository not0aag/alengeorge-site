/* The city at night: rooms, the elevator, a streetcar, cars, people. Drawn before the water, so the lake mirrors all of it.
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
  return { before: t => { lift(t); edgewalk(t); cars(t); streetcar(t); homes(t); strollers(t); } };
};
