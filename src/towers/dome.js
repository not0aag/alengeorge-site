SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  const dome = () => { let peak = 1e4;
    const { rows } = C, x0 = C.cx(Z.dome[0] - Z.dome[1] / 2), x1 = C.cx(Z.dome[0] + Z.dome[1] / 2), W = x1 - x0, foot = Math.round(C.ry(lerp(Z.dome[3], Z.dome[2], .47))), H = foot - C.ry(Z.dome[2]), m = .45, L_ = rows - foot;
    // two shells: the great arch, and behind its lower edge the inner roof, set to the right so that the arch looks thick on the left
    const shell = (a, p, z, h) => c => { const t = (c + .5 - x0) / W, d = t < p ? (p - t) / (p - a) : (t - p) / (z - p); return d >= 1 ? 0 : h * Math.pow(1 - Math.pow(d, 2.05), .62); }, A = shell(0, m, 1, H), hi = H * .75, M = shell(.12, .52, .935, hi), N = shell(.25, .52, .8, hi * .55);
    const lead = f => c => { const s = (f(c + 1) - f(c - 1)) / 2; return Math.abs(s) < .42 ? null : s > 0 ? '/' : '\\'; }, la = lead(A), lm = lead(M), ln = lead(N), step = a => '"=_'[clamp((1 - (a % 1)) * 3 | 0, 0, 2)];
    const xm = x0 + W * .52, rib = (c, y) => { const k = Math.pow(Math.max(.02, 1 - Math.pow(y / (hi * 1.4), 2.05)), .5); return (c - xm) / (W * .41 * k) * 3 + 40.5; }; // the seams of the inner roof run together toward its top
    const ink = (c, r, ch, q, k = 1) => C.tile(c, r, ch, mul(q, k)), SKIN = [44, 92, 255], RIM = [206, 224, 255], INNER = [150, 150, 255], STONE = [126, 118, 150], WARM = [255, 186, 104];
    for (let c = Math.floor(x0) - 2; c <= x1 + 2; c++) for (let r = foot - Math.ceil(A(c)) - 2; r < rows; r++) C.dim(c, r, r < foot - A(c) - .5 ? .02 : .1);
    // the lower half: a few tall piers, a terrace, gates; and in the middle the great window with the field behind it
    const n0 = Math.floor(W), w0 = Math.round(W * .31), w1 = n0 - 1 - w0, ww = w1 - w0, T_ = L_ - 5, pier = Math.max(6, Math.round(W / 8));
    for (let c = Math.floor(x0); c < x1; c++) { const a = A(c), e = M(c), n = N(c), i0 = c - Math.floor(x0), t = (c + .5 - x0) / W, sun = .7 + .5 * Math.exp(-Math.pow((t - .4) / .28, 2)), steep = la(c);
      for (let r = Math.floor(foot - a); r < foot; r++) { const y = foot - r - .5, k = a - y, j = mod(Math.round(c - (t - m) * y * 1.5), 9); if (k < -.5) continue; if (c >= 0 && c < C.cols) peak = Math.min(peak, r);
        if (k < .75) put(c, r, steep || step(a), mul(RIM, sun), .8); // the rim
        else if (y > e + .75) { if (j === 0) ink(c, r, ' ', SKIN); else if (k < 1.75) { put(c, r, '#', mul(SKIN, sun * 1.25), .8); } else if (k < 2.75) put(c, r, steep || '=', mul(SKIN, .95 * sun), .4); else ink(c, r, ' ', SKIN); } // panels, washed blue from the rim down, black by the next arch
        else if (y > e - .25 && e > 0) { const w = Math.exp(-Math.pow((t - .52) / .25, 4)), breathe = T0 => .9 + .1 * Math.sin(T0 * .45 + t * 3); put(c, r, lm(c) || step(e), mix(mul(INNER, .85 * sun), [255, 164, 74], w), .3 + .3 * w, w > .06 ? breathe : null); } // the seam where the great arch rides over the inner roof: a little of the stadium's warm light leaks out
        else if (y > n - .25 && y <= n + .75 && n > 0) ink(c, r, ln(c) || step(n), INNER, .42 * sun);
        else { if (y > n + .75 && y > e - 1.3 && e > 2) { ink(c, r, lm(c) || '-', [96, 116, 255], .6 * sun); continue; } const q = rib(c, y), on = y > n && y < e - 1 && Math.floor(q) !== Math.floor(rib(c - 1, y)); ink(c, r, on ? '|' : ' ', INNER, .34 * sun); } }
      const wall = Math.min(i0, n0 - 1 - i0), g = i0 - w0, i = mod(wall, pier), near = 1.1 - .7 * Math.abs(t - .42);
      for (let r = foot; r < rows; r++) { const y = r - foot, win = g >= 0 && g <= ww && y > 0 && y < T_;
        if (y === 0) put(c, r, '=', mul(SKIN, .95 * sun), .3); // the lip under the roof
        else if (win) { const last = T_ - 1, bar = g === 0 || g === ww, u = (g + .5) / (ww + 1), b = Math.max(3, Math.round(ww * .16)), mid = Math.abs(g - ww / 2);
          if (bar) ink(c, r, '|', RIM, .6); else if (y === last) put(c, r, '=', mul([80, 226, 104], .66 + .34 * Math.sin(Math.PI * u)), .5); // the field
          else if (y === 1) mod(g, 4) === 2 ? put(c, r, '"', [226, 236, 255], .5) : ink(c, r, ' ', RIM); // floodlights
          else if (mid <= b) { const on = mid > b - 1 ? 0 : 1; put(c, r, on ? y === 2 && Math.abs(g - ww / 2) < .6 ? ':' : '#' : mid === b || mid > b - 1 ? g < ww / 2 ? '[' : ']' : ' ', on ? [64, 196, 255] : [120, 140, 190], on ? .45 : 0, on ? T0 => .84 + .16 * Math.sin(T0 * .5 + g * .35) : null); } // the scoreboard
          else { const h = hash(g, y, 17); put(c, r, h < .8 ? h < .3 ? '=' : ':' : ' ', mul(WARM, .4 + .3 * h), .3); } } // the stands
        else if (y === T_) i0 && mod(i0, 14) === 7 ? put(c, r, 'o', WARM, .4) : ink(c, r, '=', STONE, .62 * near);
        else if (wall === 0) ink(c, r, '|', STONE, .9);
        else if (i === 0 && y < T_) ink(c, r, '|', STONE, .5 * near);
        else if (y > T_ && y < L_ - 1) { const d = i - (pier >> 1), open = hash(wall / pier | 0, t < .5 ? 7 : 8, 3) > .3; if (i === 0) ink(c, r, 'I', STONE, .6 * near); else if (Math.abs(d) < 2 && y > T_ + 1 && open) y === T_ + 2 ? ink(c, r, '_', WARM, .4) : put(c, r, d ? '#' : '|', mul(WARM, d ? .72 : .3), .25); else ink(c, r, ' ', STONE); } // the gates
        else ink(c, r, ' ', STONE); } }
    SKY.DOME = { x0, W, foot, H, peak, first: Math.max(0, Math.floor(x0)), low: foot + T_ }; // the same shape for the daylight, also when part of it lies outside the picture
    for (const [a, z] of [[.1, .2], [.8, .9]]) for (let c = Math.round(x0 + W * a); c < x0 + W * z; c++) put(c, foot + 2, '=', [214, 44, 54], .4); // the two red signs, as plain bars of light
    for (const [u, two] of [[.3, 1], [.55, 0], [.7, 1]]) for (let i = 0; i <= two; i++) { const c = Math.round(x0 + W * u) + i * 2; if (!C.letter(c, rows - 2).trim()) put(c, rows - 2, 'i', i ? [150, 120, 128] : [176, 156, 148], 0); } // a few people on their way out
  };
  /* The belt of trees at the stadium's foot: round clumps of mixed size that grow into one another. One list for day and night: SKY.grove = [column, row, cover, light 0..1, how far it faces right, colour, letter by day, number of the tree] */
  const GREEN = [[84, 126, 44], [54, 104, 48], [104, 128, 52], [44, 90, 54], [70, 112, 50]], grove = () => { const D = SKY.DOME, base = C.rows - 2, phone = C.cols < 200, a = phone ? D.x0 + D.W * .33 : -2, z = D.x0 + D.W * (phone ? .84 : .69), k = Math.max(.86, C.u / 1.6), G = [], list = SKY.grove = [];
    for (let c = a, n = 0; c < z; n++) { const big = hash(n, 3, 71), R = k * lerp(2.4, 4.7, big), h = k * [3.1, 1.7, 4.4, 2.3, 3.6, 1.5, 2.8][n % 7] * lerp(.85, 1.1, big) * lerp(.6, 1, smooth(z, z - 9, c + R)); G.push([c + R, R, h, GREEN[(n * 3 + (hash(n, 7, 73) * 2 | 0)) % 5]]); c += R * lerp(1.15, 1.55, hash(n, 9, 74)); }
    for (let r = base - 6; r <= base; r++) for (let c = Math.max(0, Math.floor(a)); c < Math.min(C.cols, z + 5); c++) { let best = 9, next = 9, g = null, U = 0, V = 0; const y = base - r + .35; for (const q of G) { const u = (c + .5 - q[0]) / q[1], v = y / (q[2] + .35), d = u * u + v * v + .16 * (hash(c, r, 75) - .5); if (d < best) { next = best; best = d; g = q; U = u; V = v; } else if (d < next) next = d; }
      const w = clamp((1.16 - best) * 3.2); if (w < .3) continue; const l = clamp((.3 + .66 * V - .12 * U * U) * (1 - .5 * smooth(.3, .02, next - best)) + .24 * (hash(c, r, 76) - .5)); list.push([c, r, w, l, U, g[3], '%&8'.charCodeAt(l > .62 ? 2 : l > .4 ? 1 : 0), G.indexOf(g)]); } };
  // a dark street tree, n letters wide, its foot on row r; one side catches the lamps
  const tree = (c, r, n, h) => { for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) { const X = c + i, R = r - y; if (y === 0) { if (i === n >> 1) C.tile(X, R, '|', [74, 62, 58]); continue; } if (y === h - 1 && h > 2 && (i === 0 || i === n - 1)) continue; const e = hash(X, R, 5), k = (.7 + .6 * i / n) * (y === h - 1 ? .75 : 1); C.tile(X, R, i === 0 ? '(' : i === n - 1 ? ')' : e < .3 ? '&' : e < .65 ? '%' : ':', mul([24, 66, 54], k)); } };
  // the raised expressway behind the first row of buildings: seen only in the gaps
  const road = (a, z) => { const r = C.rows - 5; for (let c = Math.round(C.cx(a)); c < C.cx(z); c++) { if (mod(c, 17) === 5 && !C.is(c, r - 1)) put(c, r - 1, 'r', [150, 116, 84], .06); for (let y = r + 2; y < C.rows - 1; y++) if (!C.is(c, y)) { C.tile(c, y, ' ', [8, 8, 14]); C.tag(c, y, 9); }
    C.tile(c, r, '_', [54, 60, 96]); C.tag(c, r, 1); C.tile(c, r + 1, mod(c, 6) === 0 ? 'T' : '-', [44, 46, 70]); C.tag(c, r + 1, 9); } };
  // street level in one gap between two buildings, from column p to q: low shops with awnings, trees, a lamp, someone walking
  const street = (p, q) => { const b = C.rows - 2; for (let c = p, n = 0; c < q; n++) { const h = hash(p, n, 41), l = [[255, 190, 104], [255, 160, 84], [140, 196, 240], [255, 214, 150]][hash(p, n, 42) * 4 | 0], left = q - c;
      if (left >= 5 && (n % 2 === 0) === (hash(p, 7, 3) < .62)) { const w = Math.min(left, 5 + (h * 3 | 0)), sign = [[255, 84, 130], [70, 214, 200], [150, 120, 255]][mod(p + n, 3)]; // a shop
        for (let i = 0; i < w; i++) { const e = i === 0 || i === w - 1, d = i === w >> 1; C.tile(c + i, b - 1, e ? i ? '\\' : '/' : h < .5 ? '=' : i % 2 ? '=' : '-', mul(mix(l, [96, 104, 180], .45), .62)); if (e) C.tile(c + i, b, '|', [96, 84, 92]); else if (d) C.tile(c + i, b, 'n', mul(l, .6)); else put(c + i, b, '#', mul(l, .42 + .22 * hash(i, p, 43)), .1); }
        if (h > .4) put(c + (w >> 1), b - 1, '=', sign, .16); c += w + 1; }
      else if (left >= 4) { const w = Math.min(left, 4 + (h * 3 | 0)); tree(c, b, w, 3); if (h < .5) C.tile(c + 1, b, 'i', [136, 104, 96]); c += w + 1; }
      else { put(c, b - 1, '.', [255, 204, 132], .2); C.tile(c, b, '|', [92, 88, 116]); if (left > 2) C.tile(c + 2, b, 'i', [120, 112, 150]); break; } } };
  // tracks along Queens Quay, and what stands beside them. West of the tower lies the park: a few trees
  const rail = (a, z) => { const r = C.rows - 2, open = c => c >= 0 && c < C.cols && C.tags[(r - 1) * C.cols + c] === 9; if (a < -40) { const was = C.cur; grove(); for (const [c, y, w, l, , , , n] of SKY.grove) if (w > .5 && y > SKY.DOME.low) { C.cur = c >= SKY.DOME.first ? SKY.ID.dome : was; C.tile(c, y, l > .5 && n % 3 === 0 ? hash(c, y, 5) < .4 ? '&' : hash(c, y, 5) < .75 ? '%' : ':' : ' ', mul([24, 66, 54], .3 + .55 * l)); C.tag(c, y, 0); } C.cur = was; }
    for (let c = 0; c < C.cols; c++) if (open(c) && !open(c - 1)) { let q = c; while (open(q)) q++; if (q - c > 2) street(c + (c ? 1 : 0), q); c = q; }
    for (let c = Math.max(0, Math.round(C.cx(a))); c < Math.min(C.cols, C.cx(z)); c++) C.tag(c, r, 2); };
  return { dome, road, rail };
});
