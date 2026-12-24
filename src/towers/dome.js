SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, add, mix, beacon, mod, tone, wall, T, edge, flick, lamp, office, homes, box, put, art, top, rim, pair, lobby } = K;
  const dome = () => {
    const { rows } = C, x0 = C.cx(Z.dome[0] - Z.dome[1] / 2), x1 = C.cx(Z.dome[0] + Z.dome[1] / 2), W = x1 - x0, foot = Math.round(C.ry(lerp(Z.dome[3], Z.dome[2], .47))), H = foot - C.ry(Z.dome[2]), m = .45, L_ = rows - foot;
    // two shells: the great arch, and behind its lower edge the inner roof, set to the right so that the arch looks thick on the left
    const shell = (a, p, z, h) => c => { const t = (c + .5 - x0) / W, d = t < p ? (p - t) / (p - a) : (t - p) / (z - p); return d >= 1 ? 0 : h * Math.pow(1 - Math.pow(d, 2.05), .62); }, A = shell(0, m, 1, H), hi = H * .75, M = shell(.12, .52, .935, hi), N = shell(.25, .52, .8, hi * .55);
    const lead = f => c => { const s = (f(c + 1) - f(c - 1)) / 2; return Math.abs(s) < .42 ? null : s > 0 ? '/' : '\\'; }, la = lead(A), lm = lead(M), ln = lead(N), step = a => '"=_'[clamp((1 - (a % 1)) * 3 | 0, 0, 2)];
    const xm = x0 + W * .52, rib = (c, y) => { const k = Math.pow(Math.max(.02, 1 - Math.pow(y / (hi * 1.4), 2.05)), .5); return (c - xm) / (W * .41 * k) * 5.5 + 40.5; }; // the seams of the inner roof run together toward its top
    for (let c = Math.floor(x0) - 2; c <= x1 + 2; c++) for (let r = foot - Math.ceil(A(c)) - 2; r < rows; r++) C.dim(c, r, .1);
    for (let c = Math.floor(x0); c < x1; c++) { const a = A(c), e = M(c), n = N(c), i0 = c - Math.floor(x0), t = (c + .5 - x0) / W, sun = .72 + .5 * Math.exp(-Math.pow((t - .4) / .28, 2));
      for (let r = Math.floor(foot - a); r < foot; r++) { const y = foot - r - .5, k = a - y; if (k < -.5) continue;
        if (k < .75) put(c, r, la(c) || step(a), mul([196, 218, 255], sun), .8);
        else if (y > e + .75) { const z = clamp((k - .75) / Math.max(1, a - e - 1.5), 0, 1), j = mod(Math.round(c - (t - m) * y * 1.5), 7); // the arch: blue at the rim, paler to its lower edge, cut in panels
          if (j === 0) C.tile(c, r, la(c) || '|', mul([92, 134, 255], sun)); else if (k < 2.1) { C.wall(c, r, mul([30, 78, 230], sun * (j === 1 ? 1.15 : .95)), 'pane', [30, 50, 120]); C.lamp(c, r, [10, 40, 200], .3); } else C.tile(c, r, z > .72 ? '-' : j === 3 && mod(r, 3) === 0 ? 'n' : '=', mul(mix([36, 74, 226], [104, 112, 236], z), sun * (.95 - .3 * z))); }
        else if (y > e - .25 && e > 0) put(c, r, lm(c) || step(e), mul([184, 176, 255], sun), .55);
        else if (y > e - 1.1) C.tile(c, r, ' ', [6, 8, 22]);
        else { const q = rib(c, y), g = rib(c, y + .5) - rib(c, y - .5), on = Math.floor(q) !== Math.floor(rib(c - 1, y)), glow = .42 + .75 * smooth(0, hi, y); // inner roof
          if (y > n - .25 && y <= n + .75 && n > 0) C.tile(c, r, ln(c) || step(n), mul([104, 112, 214], sun));
          else if (on) C.tile(c, r, Math.abs(g) < .24 ? '|' : g < 0 ? '/' : '\\', mul([70, 88, 208], sun * glow));
          else if (y > n && mod(r, 2)) C.tile(c, r, '-', mul([84, 86, 168], sun * .5));
          else C.tile(c, r, y < 1 ? '.' : ' ', mul([60, 70, 150], sun)); } }
      // concrete below: buttresses lit from their feet, a lip, a tall glass front, a terrace, the gates
      const g0 = Math.round(W * .37), gw = Math.round(W * .25), gi = i0 - g0, end = i0 < 4 || i0 >= Math.floor(W) - 4, bay = i0 / 7 | 0, i = mod(i0, 7), T_ = L_ - 5;
      for (let r = foot; r < rows; r++) { const y = r - foot, up = clamp(y / L_, 0, 1), stone = mix([70, 70, 124], [150, 118, 104], up * up), far = Math.abs(t - .5) * 2;
        if (y === 0) put(c, r, '=', mul(far > .82 ? [60, 108, 255] : [84, 110, 220], sun * (far > .82 ? 1.25 : 1)), far > .82 ? .4 : .15);
        else if (end && y < L_ - 1) C.tile(c, r, i0 === 0 || i0 === Math.floor(W) - 1 ? '|' : y % 3 === 2 ? '=' : i0 % 2 ? ':' : ' ', mul(stone, .8)); // stair towers at both ends
        else if (gi >= 0 && gi <= gw && y > 1 && y < T_) { const j = mod(gi, 4), s = y - 2, w = T_ - 3, h = hash(gi >> 2, 61, 8), warm = s >= w - 1;
          if (gi === 0 || gi === gw || mod(gi, 12) === 0) C.tile(c, r, 'H', [112, 122, 190]); else if (j === 0) C.tile(c, r, '|', [70, 100, 184]);
          else C.wall(c, r, mul(warm ? h < .2 ? [40, 90, 170] : [158, 108, 50] : s === 0 ? [86, 146, 226] : [18, 62, 172], .62 + .4 * h - (warm ? 0 : .1 * s)), 'pane', [10, 10, 14]); }
        else if (y === T_) { if (i0 % 7 === 3) put(c, r, 'o', [255, 208, 130], .5); else C.tile(c, r, i0 % 7 === 0 ? '+' : '=', [176, 134, 92]); }
        else if (y > T_ && y < L_ - 1) { const b = i === 0 ? 0 : i, open = hash(bay, 7) > .22, k = .55 + .5 * hash(bay, 9);
          if (b === 0) C.tile(c, r, 'I', stone); else if (y === T_ + 1) C.tile(c, r, b === 1 || b === 6 ? ' ' : '_', [140, 120, 112]);
          else if (b === 2 || b === 5) C.tile(c, r, y === L_ - 2 ? '|' : 'n', mul([150, 116, 88], .8)); else if (b > 2 && b < 5) { if (!open) C.tile(c, r, '-', [54, 60, 100]); else if (y === L_ - 2 && hash(c, 21) < .3) C.tile(c, r, 'i', [150, 96, 60]); else C.wall(c, r, mul([206, 138, 58], k * (y === L_ - 3 ? .8 : .55)), 'pane', [8, 8, 8]); }
          else C.tile(c, r, ' ', stone); }
        else if (y === 3 && (i === 3 || i === 4) && hash(bay, 33, 5) < .75 && (t < .7 || t > .84)) C.wall(c, r, [66, 48, 36], 'pane', [10, 8, 8]);
        else C.tile(c, r, i === 0 ? y === 1 ? 'T' : 'I' : y === 1 ? '-' : y === T_ - 1 ? '_' : ' ', mul(stone, i === 0 ? 1.1 : .75)); } }
    for (const [a, z] of [[.09, .22], [.79, .93]]) for (let c = Math.round(x0 + W * a); c < x0 + W * z; c++) put(c, foot + 1, '=', [255, 62, 70], .8); // the two red signs, as plain bars of light
    { const c = Math.round(x0 + W * .76); for (let y = 2; y < 5; y++) for (let i = 0; i < 3; i++) put(c + i, foot + y, '#', [[255, 210, 90], [90, 220, 255], [255, 80, 120]][(y + i) % 3], .5, t => .75 + .4 * Math.sin(t * 1.7 + y * 2 + i)); } // the screen at the gate
    beacon(C, x0 + W * m, foot - Math.round(H) - 1, .7);
  };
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
  // tracks along Queens Quay, and what stands beside them. West of the tower lies the park: trees, yellow umbrellas on the sand
  const rail = (a, z) => { const r = C.rows - 2, open = c => c >= 0 && c < C.cols && C.tags[(r - 1) * C.cols + c] === 9; if (a < -40) { for (const [x, n, h] of [[-61, 7, 3], [-55.5, 5, 2], [-51, 6, 3], [-34.5, 6, 3]]) tree(Math.round(C.cx(x)), r, n, h);
      const c = Math.round(C.cx(-28.6)), w = Math.max(1, Math.round(1.6 * C.u)) * 4 - 1; for (let i = 0; i < w; i++) { const k = i % 4; C.tile(c + i, r, k === 1 ? '|' : '.', k === 1 ? [120, 104, 92] : [120, 98, 74]); if (k < 3) put(c + i, r - 1, '/^\\'[k], [214, 170, 58], .08); else C.tile(c + i, r - 1, ' ', [0, 0, 0]); } }
    for (let c = 0; c < C.cols; c++) if (open(c) && !open(c - 1)) { let q = c; while (open(q)) q++; if (q - c > 2) street(c + (c ? 1 : 0), q); c = q; }
    for (let c = Math.max(0, Math.round(C.cx(a))); c < Math.min(C.cols, C.cx(z)); c++) C.tag(c, r, 2); };
  return { dome, road, rail };
});
