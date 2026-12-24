/* Centre Island by daylight: mown lawns, meadow, crowns lit from the sun's side, pale paths, roofs, a few flower beds,
   and one soft shadow for every tree and house that swings round with the sun. Lengths are metres: X to the right of the view, Z ahead of it. */
SKY.dayLand = (() => {
  const { hash, lerp, noise, smooth, clamp } = SKY, RAD = Math.PI / 180, VIEW = -12, KY = 111120, KX = 80600; let L, C, I, W;
  const KIND = { maple: 0, poplar: 1, grand: 4 };
  // houses [latitude, longitude, width, depth, height, roof]
  const HOUSES = [[43.62245, -79.37835, 26, 9, 5, [44, 84, 92]], [43.62205, -79.37625, 12, 8, 5, [184, 78, 48]], [0, 0, 8.5, 6, 5, [50, 104, 176]]];
  // flowers: a border here and there along the avenue
  const FLOWERS = [[176, 48, 50], [184, 132, 44], [166, 62, 112], [182, 130, 118]];
  const LAWN = [[40, 88, 30], [54, 98, 30], [34, 76, 32]], MEADOW = [[86, 98, 34], [62, 88, 34]], PATH = [178, 150, 106], SAND = [170, 146, 100], WALL = [140, 128, 108], EARTH = [44, 40, 28], REED = [38, 66, 28], BARK = [92, 66, 44], WOOD = [128, 98, 68], IRON = [66, 72, 74];
  const GROUND = 1, LEAF = 2, THING = 3, WET = 4;
  // by day only, all on open lawn: low round bushes [x, y, half width in metres], flower beds in even rows with a green border, benches that look at the city
  const BUSHES = [[-59, -28.6, 5], [-47, -30.6, 4], [18.5, -36.2, 4], [141, -37.2, 4.5], [146.5, -37.8, 3], [178, -44.6, 5], [90, -52.6, 4.5], [-12, -51.2, 3.6]], BEDS = [[32.5, -40.2, 6, 0], [10, -49.9, 7, 1], [80.5, -55.4, 6.5, 2], [150, -45.6, 7, 0]], BENCHES = [[134, -40.2], [24, -37.6], [98, -39.4]];
  const BLOOM = [[[226, 58, 60], [240, 186, 52]], [[214, 84, 160], [236, 214, 206]], [[236, 170, 44], [206, 56, 66]]];
  const inside = (P, a, o) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [y1, x1] = P[i], [y2, x2] = P[j]; if ((y1 > a) !== (y2 > a) && o < (x2 - x1) * (a - y1) / (y2 - y1) + x1) k = !k; } return k; };
  const mix = (a, b, k) => [0, 1, 2].map(j => lerp(a[j], b[j], k));
  // the sideways place of a ground point; Z comes with it
  const right = (a, o) => (o - SKY.EYE.lon) * KX * Math.cos(VIEW * RAD) - (a - SKY.EYE.lat) * KY * Math.sin(VIEW * RAD);
  const init = S => { L = S.L; C = S.C; I = SKY.parts.island; const { cols, rows, wl } = L, n = cols * rows; W = { A: new Float32Array(n * 3), O: new Float32Array(n * 3), cls: new Uint8Array(n), N: new Float32Array(n * 4), leaf: new Set(), list: null, shade: new Float32Array(n), under: new Float32Array(n), Z: new Float64Array(rows), kx: new Float64Array(rows), x0: new Float64Array(rows), cast: [], trunk: new Set(), house: [], kind: new Uint8Array(n), dap: new Float32Array(n), stamp: new Map(), bush: new Set(), seat: new Set(), open: new Uint8Array(n), tuft: new Float32Array(n), when: new Float32Array(n) };
    for (let r = wl; r < rows; r++) { const y = -(r + .5 - wl) / C.v - SKY.SHORE, x = c => (c + .5 - L.cx / 6) / C.u, p = SKY.ground(x(0), y), q = SKY.ground(x(100), y); W.Z[r] = p[2]; W.x0[r] = right(p[0], p[1]); W.kx[r] = (right(q[0], q[1]) - W.x0[r]) / 100; }
    for (const [c, r] of S.leaves || []) if (c >= 0 && c < cols && r >= 0 && r < rows) W.leaf.add(r * cols + c);
    const deep = z => { let b = wl; for (let r = wl; r < rows - 1; r++) if (Math.abs(W.Z[r] - z) < Math.abs(W.Z[b] - z)) b = r; return Math.abs(W.Z[b] - W.Z[Math.min(rows - 1, b + 1)] || 5); }; // metres of ground one row covers there
    // every leaf learns which way it faces: half from the round of its crown, half from its own heap. The nearest tree is written last
    for (const [x, y, h, w, name] of S.trees.slice().sort((a, b) => b[1] - a[1])) { const kind = KIND[name], t = I.spot(S, x, y), H = h * t.mr, B = w * t.mc, r1 = Math.round(t.r), c0 = Math.round(t.c), s = Math.round(x * 7 + y * 3), flip = hash(s, 1) < .5 ? -1 : 1, g = SKY.ground(x, y);
      const heaps = I.HEAPS[name].map(([a, b, p, q], i) => [flip * a * (.9 + .2 * hash(s, i, 1)), b + (.05 * hash(s, i, 2) - .035) * (i ? 1 : .4), p * (.92 + .16 * hash(s, i, 3)), q * (.94 + .12 * hash(s, i, 4))]);
      W.cast.push({ X: right(g[0], g[1]), Z: g[2], h: h * .92, a: w * .66, v: h * (kind === 1 ? .74 : .62), dz: deep(g[2]), k: 1 });
      for (let r = Math.round(r1 - H * .42); r <= r1; r++) for (let d = -1; d <= 2; d++) W.trunk.add(r * cols + c0 + d);
      for (let r = Math.max(wl, Math.floor(r1 - H * 1.1)); r <= Math.min(rows - 1, r1); r++) for (let c = Math.max(0, Math.floor(c0 - B * .62)); c <= Math.min(cols - 1, c0 + B * .62); c++) { const i = r * cols + c; if (!W.leaf.has(i)) continue; const X = (c - c0) / B, Y = (r1 - r) / H; let f = null;
        for (const o of heaps) { const ex = (X - o[0]) / o[2], ey = (Y - o[1]) / o[3], d = ex * ex + ey * ey; if (d < 1.05) f = [ex, ey, d]; }
        let gx = X / .5, gy = (Y - .6) / .42; const gd = Math.hypot(gx, gy); if (gd > .97) { gx *= .97 / gd; gy *= .97 / gd; } const gz = Math.sqrt(1 - gx * gx - gy * gy); let nx = gx, ny = gy, nz = gz, ao = .72; if (f) { const m = Math.min(1, f[2]); nx = gx * .5 + f[0] * .55; ny = gy * .5 + f[1] * .55; nz = gz * .5 + .55 * Math.sqrt(1 - m); ao = lerp(1, .74, m * m * (f[1] < 0 ? 1 : .3)); }
        const e = Math.hypot(nx, ny, nz) || 1, q = i * 4; W.kind[i] = kind; W.N[q] = nx / e; W.N[q + 1] = ny / e; W.N[q + 2] = nz / e; W.N[q + 3] = ao * lerp(.66, 1, smooth(.25, .75, Y)); } }
    for (const [x, y, h, w] of S.willows) { const g = SKY.ground(x, y); W.cast.push({ X: right(g[0], g[1]), Z: g[2], h: h * .8, a: w * .56, v: h * .5, dz: deep(g[2]), k: .9 }); }
    for (let i = wl * cols; i < n; i++) W.dap[i] = hash(i % cols >> 1, i / cols | 0, 57) < .24 ? .55 : 1; // specks of sun on the shaded grass
    const stamp = (c, r, a, x) => { if (c >= 0 && c < cols && r >= wl && r < rows) W.stamp.set(r * cols + c, [a, x]); };
    for (const [x, y, m] of BUSHES) { const t = I.spot(S, x, y), B = Math.max(3, m * t.mc), H = Math.max(2, 2.6 * t.mr), g = SKY.ground(x, y), c0 = Math.round(t.c), r1 = Math.round(t.r); W.cast.push({ X: right(g[0], g[1]), Z: g[2], h: 2, a: m, v: 1.8, dz: deep(g[2]), k: .7 });
      for (let r = r1 - Math.ceil(H); r <= r1; r++) for (let c = Math.floor(c0 - B); c <= c0 + B; c++) { if (c < 0 || c >= cols || r < wl || r >= rows) continue; const X = (c - c0) / B, Y = (r1 - r + .3) / H, d = X * X * (1 + .5 * hash(x | 0, c > c0)) + Y * Y * .9; if (d > 1.06) continue; const i = r * cols + c, nz = Math.sqrt(Math.max(.05, 1 - Math.min(1, d))), e = Math.hypot(X, Y, nz), q = i * 4; W.bush.add(i); W.kind[i] = 3; W.N[q] = X / e; W.N[q + 1] = Y / e; W.N[q + 2] = nz / e; W.N[q + 3] = lerp(.7, 1, smooth(0, .7, Y)); } }
    // a flower bed: a full round of blossom, one colour inside another, with a leaf showing here and there and a border of dark green
    for (const [x, y, m, k] of BEDS) { const t = I.spot(S, x, y), B = Math.max(4, m * t.mc * .72), H = Math.max(1.25, 1.9 * t.mr), c0 = Math.round(t.c), r0 = Math.round(t.r); for (let j = -3; j <= 3; j++) for (let d = -Math.ceil(B) - 1; d <= B + 1; d++) { const e = Math.hypot(d / B, j / H) + .12 * (noise((c0 + d) / 2.3, j * 1.7 + k * 9) - .5); if (e > 1) continue; const h = hash(c0 + d, r0 + j, 71), v = hash(c0 + d, r0 + j, 72), on = e < .8 && (h > .14 || hash(c0 + d - 1, r0 + j, 71) <= .14); stamp(c0 + d, r0 + j, on ? BLOOM[k][e < .42 ? 1 : 0].map(z => z * (.86 + .14 * v)) : v < .5 ? [26, 72, 28] : [38, 96, 34], on ? .92 : .8); } }
    // by day the picnic fire is cold: pale stones round dark ash
    W.ash = new Map(); for (const [c, r] of S.fires || []) for (let d = -2; d <= 2; d++) W.ash.set(r * cols + c + d, Math.abs(d) === 2 ? [112, 108, 100] : d ? [52, 47, 43] : [78, 60, 48]);
    for (const [x, y] of BENCHES) { const t = I.spot(S, x, y), c0 = Math.round(t.c), r0 = Math.round(t.r); for (let d = -2; d <= 2; d++) { stamp(c0 + d, r0 - 1, WOOD, 1.25); W.seat.add((r0 - 1) * cols + c0 + d); stamp(c0 + d, r0, Math.abs(d) === 2 ? IRON : [26, 58, 24], .8); } }
    const box = (a, o, w, d, h, k = 1) => { const g = SKY.see(a, o, 0); W.cast.push({ X: right(a, o), Z: g[2], h: h * .8, a: w * .56, b: d * .8, v: h * .8, dz: deep(g[2]), k }); };
    for (const [a_, o_, w, d, h, roof] of HOUSES) { const [a, o] = a_ ? [a_, o_] : SKY.ground(176, -54.6); box(a, o, w, d, h); const g = SKY.see(a, o, 1), m = SKY.size(1, g[2]), c = L.col(g[0]), r = L.row(g[1]), H = Math.max(3, Math.round(h * m * C.v)), rf = Math.max(1, Math.round(H * .42)); W.house.push([c - w * m * C.u * .5 - 3, c + w * m * C.u * .5 + 3, Math.round(r) - H + 1, Math.round(r) - H + 1 + rf, roof, Math.round(r)]); }
    for (const [x, y, w, d, h, k] of [[114, -57.6, 13, 13, 8, 1], [157.5, -57.4, 7, 5, 6, .9], [132.6, -55.6, 14, 2, 15, .4], [36, -59, 13, 3, 1.6, .7]]) { const g = SKY.ground(x, y); box(g[0], g[1], w, d, h, k); } };

  const lawn = (c, r, a, o, X, Z) => { // calm tones: broad patches, soft mowing lines that run away from us, tufts only in the meadow
    const wide = noise(X / 46 + 7, Z / 70 + 3), mow = Math.sin((X * .94 + Z * .24) * Math.PI / 7.5), S0 = smooth(-.45, .45, mow) - .5; let m = 0; for (let j = 0; j < 5; j++) { const u = (hash(j, 1) - .5) * 16 + (noise(X / 11, Z / 15 + j) - .5) * 22, v = (hash(j, 2) - .5) * 22, A = a + v / KY, O = o + u / KX; if (inside(I.G.meadowN, A, O) || I.G.meadowC && inside(I.G.meadowC, A, O)) m += .2; }
    let q = mix(LAWN[2], LAWN[1], smooth(.2, .8, wide)); q = mix(q, LAWN[0], .4); const cut = smooth(.3, .55, noise(X / 60 + 40, Z / 80)) * (1 - m); let k = 1 + .44 * S0 * cut + .06 * (hash(c, r, 13) - .5);
    if (m > 0) { const t = noise(X / 9, Z / 13), tuft = smooth(.55, .8, t); q = mix(q, mix(MEADOW[1], MEADOW[0], tuft), m); k *= lerp(1, .84 + .3 * tuft + .16 * (hash(c, r, 14) - .5), m); }
    return [q, k]; };

  // called once per land cell when the scene is built. c, r cell; code the letter of the night picture; R, G, B its colour. -> [colour, kind, brightness]
  const skin = (S, i, c, r, code, R, G, B) => { const { cols, rows, wl } = L, y = (r - wl) / (rows - wl), m = Math.max(R, G, B, 1), tag = C.tags[i], far = lerp(1.04, .74, y), chr = String.fromCharCode(code); let a, kind = 'grass', x = far, cls = GROUND;
    const X = W.x0[r] + W.kx[r] * c, Z = W.Z[r], g = SKY.ground((c + .5 - L.cx / 6) / C.u, -(r + .5 - wl) / C.v - SKY.SHORE), green = () => { const o = lawn(c, r, g[0], g[1], X, Z); a = o[0]; x *= o[1]; const p = i - cols; if (C.tags[p] === 5 && S.still.code[p] === 58 && S.still.ink[p * 3] > S.still.ink[p * 3 + 2] && Math.abs(noise(X / 15 + 3, 1) - .5) > .23) { const u = Math.round(X / 34) * 7; a = hash(c, r, 41) < .5 ? FLOWERS[(hash(u, 5) * 3 | 0) + (hash(c, r, 43) < .2 ? 1 : 0)] : [34, 78, 28]; x = far * .9; } };
    const st = W.stamp.get(i), free = tag === 5 && (code === 32 || G > R && G > B);
    if (W.leaf.has(i) || W.bush.has(i) && free) { const k = W.kind[i]; cls = LEAF; if (k !== 3) kind = 'leaf'; a = mix([[44, 100, 32], [30, 90, 44], [80, 118, 36], [40, 88, 34], [36, 92, 30]][k], [[66, 112, 32], [42, 98, 42], [104, 128, 40], [56, 100, 36], [74, 118, 34]][k], noise(c / 13, r / 9)); x = far * (.8 + .2 * hash(c, r, 12) + .26 * noise(c / 2.6, r / 1.4 + 30)); }
    else if (W.ash.has(i)) { a = W.ash.get(i); cls = THING; kind = 'stone'; }
    else if (st && free) { a = st[0]; x = far * st[1] * .88; } // still grass in the letters it takes, so late in the evening the lawn is whole again
    else if (code === 32 && W.house.some(b => c > b[0] + 2 && c < b[1] - 2 && r >= b[3] && r <= b[5])) { cls = THING; kind = 'slab'; a = WALL; }
    else if (code === 32 && !I.isLand(g[0], g[1])) { cls = WET; kind = 'slab'; a = [16, 62, 78]; let u = 0; for (let j = 1; j < 5; j++) if (S.land[i - j * cols] && S.still.code[i - j * cols] === 61 && C.tags[i - j * cols] !== 5) u = 1; W.under[i] = u ? .16 : .5; }
    else if (code === 32) green();
    else if (tag === 5 && chr === '|') { a = IRON; kind = 'metal'; cls = THING; }
    else if (tag === 5 && G > R && G > B) green();
    else if (tag === 5 && R > B) { a = PATH; kind = 'slab'; x *= .7 + .1 * noise(c / 5, r); if (chr === ':') { x *= .92 + .2 * hash(c / 3 | 0, r, 61); a = c % 3 ? [178, 144, 100] : [122, 96, 68]; } } // boards across the way we look, a dark joint after every second letter
    else if (tag === 5 && chr === '-') { const v = noise(c / 6, r * .7 + 20); a = mix(EARTH, [82, 112, 42], smooth(.42, .6, v)); x *= 1 + .25 * hash(c, r, 15); } // reeds in clumps along the lagoon
    else if (tag === 5) { const up = i - cols, open = r <= wl + 1 || first(S, c, r); a = open ? mix(REED, SAND, .25 + .75 * smooth(.35, .62, noise(X / 38, 5))) : REED; kind = open ? 'slab' : 'grass'; x *= open ? .68 : .9; }
    else { cls = THING; const lo = Math.min(R, G, B), h = W.house.find(b => c >= b[0] && c <= b[1] && r >= b[2] && r < b[3]); kind = 'glass';
      if (W.trunk.has(i) && '|\\/'.includes(chr)) { a = BARK; kind = 'stone'; } else if (h) { a = h[4]; kind = 'slab'; } else if (chr === '|' && m < 150 && lo > m * .5) { a = WOOD; kind = 'stone'; } else a = [R, G, B].map(v => v / m * (lo > m * .72 ? 164 : 188)); }
    const e = L.phone ? 3 : 6, d = Math.min(c, cols - 1 - c), k = x * (d < e ? smooth(-.5, e, d) : 1), q = i * 3; for (let j = 0; j < 3; j++) W.A[q + j] = a[j] * k; const o = late(i, c, r, code, R, G, B, m, tag, y), z = o[3] * k / x; for (let j = 0; j < 3; j++) W.O[q + j] = o[j] * z; W.cls[i] = cls; if (cls === GROUND) { W.open[i] = kind === 'grass' && !st ? 1 : a === PATH || tag === 5 && R > B && !(G > R) && code !== 32 ? 2 : 0; W.tuft[i] = hash(c, r, 81) < .03 + .62 * smooth(.46, .74, noise(c / 10, r / 2.6 + 5)) ? .95 : .25; W.when[i] = hash(c, r, 82) * .6; } return [a, kind, x]; };
  const first = (S, c, r) => { for (let y = L.wl; y < r; y++) if (S.land[y * L.cols + c]) return false; return true; };

  // what little light the land has after 22:30 stays just as the finished night picture had it
  const late = (i, c, r, code, R, G, B, m, tag, y) => { const f = lerp(1, .55, y); return W.leaf.has(i) ? [44, 92, 38, (.6 + .7 * hash(c, r, 12)) * f] : tag === 5 && (code === 32 || G > R && G > B) ? [66, 104, 44, (.5 + .42 * noise(c / 9, r / 2.2) + .2 * hash(c, r, 13)) * f] : tag === 5 ? (R > B ? [178, 156, 124, .8 * f] : [150, 150, 132, .8 * f]) : code === 32 ? [58, 92, 42, .6 * f] : [R / m * 190, G / m * 190, B / m * 190, f]; };

  // one shadow: an ellipse on the ground, stretched away from the sun, never thinner than a row of letters is deep. Drawn 1.6 times life size: the ground is seen so flat that a true one would hide in one row
  const drop = (o, sx, sz, cot, power) => { const { shade, Z, kx, x0, cls } = W, { cols, rows, wl } = L, len = o.h * cot, X = o.X - sx * len, z = o.Z - sz * len, al = o.b ? 0 : Math.hypot(o.a, o.v * cot), lx = o.v * cot * sx, lz = o.v * cot * sz; let xx, xz, zz;
    if (o.b) { xx = o.a * o.a + lx * lx; zz = o.b * o.b + lz * lz; xz = lx * lz; } else { const p = al * al, q = o.a * o.a; xx = sx * sx * p + sz * sz * q; zz = sz * sz * p + sx * sx * q; xz = sx * sz * (p - q); }
    const flat = zz; zz += o.dz * o.dz * .8; const det = xx * zz - xz * xz, a = zz / det, b = -xz / det, c_ = xx / det, k = power * o.k * Math.pow(flat / zz, .12), reach = Math.sqrt(zz * 1.35);
    for (let r = wl; r < rows; r++) { const v = Z[r] - z; if (v > reach || v < -reach) continue; const mid = -b * v / a, dis = mid * mid - (c_ * v * v - 1.35) / a; if (dis <= 0) continue; const w = Math.sqrt(dis), c0 = Math.max(0, Math.ceil((X + mid - w - x0[r]) / kx[r])), c1 = Math.min(cols - 1, Math.floor((X + mid + w - x0[r]) / kx[r]));
      for (let c = c0; c <= c1; c++) { const i = r * cols + c; if (cls[i] !== GROUND) continue; const u = x0[r] + kx[r] * c - X, d = a * u * u + 2 * b * u * v + c_ * v * v; let f = (1.35 - d) / .95; if (f <= 0) continue; if (f > 1) f = 1; f = f * f * (3 - 2 * f) * k; if (f > shade[i]) shade[i] = f; } } };

  const hush = (D, quiet) => { for (const i of W.list) { const o = W.open[i]; if (!o) continue; const z = o === 2 ? 1 + .36 * quiet : 1 + (W.tuft[i] - 1) * smooth(W.when[i], W.when[i] + .4, quiet), q = i * 3; D[q] *= z; D[q + 1] *= z; D[q + 2] *= z; } };
  // called every other frame: D holds the daylight of every cell (3 numbers each), l the moment (day/clock.js)
  const frame = (S, l, D) => { const { A, O, cls, N, shade } = W, n = cls.length; if (!W.list) { W.list = []; for (let i = 0; i < n; i++) if (cls[i]) W.list.push(i); W.list = Int32Array.from(W.list); }
    const w = smooth(-12.4, -7.5, l.alt), v = 1 - w; if (w === 0) { const [a, b, c] = l.amb.map(v => (v * .5 + (l.amb[0] + l.amb[1] + l.amb[2]) / 6) / 255 * .95); for (const i of W.list) { const q = i * 3; D[q] = O[q] * a; D[q + 1] = O[q + 1] * b; D[q + 2] = O[q + 2] * c; } hush(D, 1); return; }
    const rel = (l.az - 360 - VIEW) * RAD, ca = Math.cos(l.alt * RAD), sa = Math.sin(l.alt * RAD), sx = Math.sin(rel), sz = Math.cos(rel), list = W.list, noon = smooth(25, 60, l.alt), mean = (l.amb[0] + l.amb[1] + l.amb[2]) / 3;
    const dusk = smooth(-11, -2.5, l.alt) * (1 - smooth(1, 11, l.alt)), rim = smooth(-11, -2.5, l.alt) * (1 - smooth(8, 24, l.alt)) * .75, day = smooth(2, 12, l.alt), soft = l.amb.map(v => (v * .5 + mean * .5) / 255 * (.95 + .5 * noon)), sun = l.sun.map(v => v / 255 * .98), g = Math.max(0, sa) * .92 + .4 * ca * smooth(0, 7, l.alt) * (1 - .5 * noon), G = sun.map(v => v * g), glow = l.glow, base = [.115 * dusk, .1 * dusk, .3 * dusk], blue = smooth(-12.8, -7, l.alt) * (1 - smooth(-1, 7, l.alt)), sky = [.036 * blue, .072 * blue, .098 * blue]; // the bright evening sky on the open ground: lawn and path stay readable while the trees stand dark against them
    const quiet = smooth(10.5, 1.5, l.alt); // as the light goes the open lawn falls quiet, letter by letter, down to a few tufts; paths, crowns and buildings keep a little more light and stand out
    // the sun touches crowns a little before and after it reaches the lawn
    const power = smooth(.5, 7, l.alt) * .95; for (const i of list) shade[i] = 0; if (power > .004) { const cot = Math.min(4.6, ca / Math.max(.05, sa)); for (const o of W.cast) drop(o, sx, sz, cot, power); }
    for (let k = 0; k < list.length; k++) { const i = list[k], q = i * 3, t = cls[i], R = A[q], Gr = A[q + 1], B = A[q + 2];
      if (t === WET) { const u = W.under[i]; D[q] = l.water[0] * u; D[q + 1] = l.water[1] * u; D[q + 2] = l.water[2] * u * 1.2; continue; }
      const li = (R + 2 * Gr + B) * .25;
      if (t === LEAF) { const p = i * 4, nx = N[p], ny = N[p + 1], nz = N[p + 2], ao = N[p + 3]; let s = nx * sx * ca + ny * sa - nz * sz * ca; s = s * .8 + .2; if (s < .1) s = .1 * Math.exp(4 * (s - .1)); s *= ao * 1.3; const u = (.8 + .3 * ny) * ao, e = Math.max(0, nx * sx * .8 + ny * .55 + .05) * (1 - nz) * rim;
        D[q] = R * (soft[0] * u + sun[0] * s) + li * base[0] * u + glow[0] * e; D[q + 1] = Gr * (soft[1] * u + sun[1] * s) + li * base[1] * u + glow[1] * e; D[q + 2] = B * (soft[2] * u * 1.1 + sun[2] * s) + li * base[2] * u + glow[2] * e; if (quiet) { const z = 1 + quiet * (.2 + .55 * (1 - nz)); D[q] *= z; D[q + 1] *= z; D[q + 2] *= z; } continue; }
      if (t === THING) { if (quiet) { const z = 1 + .4 * quiet; D[q] *= z; D[q + 1] *= z; D[q + 2] *= z; } const w = dusk * .1; D[q] += li * (base[0] + glow[0] / 255 * w * 3); D[q + 1] += li * (base[1] + glow[1] / 255 * w * 3); D[q + 2] += li * base[2]; if (day > 0) { const h = .16 * day * ca; D[q] += R * sun[0] * h; D[q + 1] += Gr * sun[1] * h; D[q + 2] += B * sun[2] * h; } continue; }
      const f = shade[i] * W.dap[i], s = 1 - f, u = 1 - f * .3, e = li * li / 95; D[q] = R * (soft[0] * u + G[0] * s) + e * base[0] * 1.5 + (R + 26) * sky[0]; D[q + 1] = Gr * (soft[1] * u + G[1] * s) + e * base[1] * 1.5 + (Gr + 20) * sky[1]; D[q + 2] = B * (soft[2] * u + G[2] * s) + e * base[2] * 1.5 + (B + 40) * sky[2]; }
    if (w < 1) for (const i of list) { const q = i * 3; for (let j = 0; j < 3; j++) D[q + j] = D[q + j] * w + O[q + j] * soft[j] * v; }
    if (quiet) hush(D, quiet); };
  return { init, skin, frame, kindAt: i => W.seat.has(i) ? 3 : W.cls[i] };
})();
