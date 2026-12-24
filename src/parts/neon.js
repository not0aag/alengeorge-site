/* Air and street light: the night sky, haze between the rows, roof neon, cranes, the shore.
   The sky is drawn as strokes: a stream line field bends the cloud banks, and every letter is
   picked by the direction and the position of the stroke that crosses its cell. */
SKY.parts.neon = (() => { const { K, PAL, noise, smooth, ramp, clamp, lerp, hash, hex, rng, PX, PY } = SKY;
  const SET = "  ..':;-~=+*o";
  const h3 = s => s.split(' ').map(x => hex('#' + x));
  // cloud colours, unlit back -> lit belly -> hottest edge
  const BLUE = h3('0b1658 1434b0 1c56ff 4a8eff b4d6ff'), RED = h3('2a0a3a 7a0f38 dc1838 ff3d4a ffb09a'), VIO = h3('140c48 3a1a8c 7a2cd0 b45cf0 f0b8ff');

  // ---- the shape of the sky. Banks are placed by hand: u = share of the width, h = % of the tower's height,
  // w and v = half sizes, tilt = % of height gained per width. The texture inside them drifts; the composition stays.
  const BANKS = [ // u, h, w, v below, v above, tilt, power
    [.02, 46, .27, 7, 17, 8, 1.1], [.335, 60, .17, 4.5, 9, 40, 1], [.555, 76, .15, 4, 7, 26, .9], [.80, 62, .30, 8, 17, 16, 1.25], [.72, 90, .16, 2.5, 5, 12, .6], [.06, 77, .11, 2, 5, 18, .5], [.98, 88, .12, 3, 7, 24, .7]];
  // slow folds: where the air lifts and drops again, so strokes climb, crest and fall
  const FOLDS = [[.60, 68, 17, 13, -8.5], [.71, 57, 17, 10, 6], [.89, 71, 21, 13, -9], [.105, 60, 22, 13, -9], [.045, 41, 17, 8, 4], [.375, 65, 17, 11, -6], [.79, 84, 17, 10, 6]]; // u, h, half sizes in cells, push in rows
  const F = { d: 0, belly: 0, slope: 0, off: 0, k: 0, seg: 0, mix: 0, h: 0, p: 0, u: 0, x: 0, hit: 0 };
  const SP = 1.55; // rows between strokes
  const psi = (L, c, r, x, y) => { let a = r + 11 * (noise(x * .016 + 5, y * .045 + 3) - .5) + 3.6 * (noise(x * .05 + 31, y * .11 + 17) - .5);
    for (const q of FOLDS) { const X = (c - q[0] * L.cols) / q[2] / (L.phone ? .8 : 1), Y = (r - L.wl + q[1] * L.U / PY) / q[3], d = X * X + Y * Y; if (d < 6) a += q[4] * (L.phone ? .55 : 1) * Math.exp(-d); } return a; };
  const bank = (u, h, n) => { let d = 0; bank.v = 9; for (const q of BANKS) { const X = (u - q[0]) / q[2]; if (X > 1.2 || X < -1.2) continue; const Y = h - q[1] - q[5] * (u - q[0]) + 13 * (n - .5), V = Y / (Y < 0 ? q[3] : q[4]), e = q[6] * (1.25 - X * X - V * V * (V < 0 ? .9 : .55)); if (e > d) { d = e; bank.v = V; } } return clamp(d * (.18 + 1.5 * smooth(.26, .72, n)) - .1 + .5 * (n - .5)); };
  const field = (L, c, r, t) => {
    const p = (c * PX + 3 - L.cx) / L.U, h = (L.wl - r - .5) * PY / L.U, u = (c + .5) / L.cols, x = c + t * .14 + 200, y = r - L.wl + 110;
    const a = psi(L, c, r, x, y), ax = psi(L, c + 1, r, x + 1, y) - a, ay0 = psi(L, c, r + 1, x, y + 1) - a, ay = Math.abs(ay0) < .2 ? (ay0 < 0 ? -.2 : .2) : ay0;
    F.p = p; F.h = h; F.u = u; F.x = x; F.slope = -ax / ay;
    const q = a / SP, k = Math.floor(q), g = Math.max(.35, Math.hypot(ax, ay)); F.k = k; F.off = (k + .5 - q) * SP / (ay < 0 ? -g : g); F.hit = Math.abs(F.off) < .52 ? 1 : 0;
    // the noise is read along the stroke lines, so cloud edges run with the strokes
    const n = noise(x * .024 + 9, a * .10 + 2) * .6 + noise(x * .07 + 77, a * .3 + 40) * .4, dn = 2.6 * PY / L.U, n2 = noise(x * .024 + 9, a * .10 + 2.26) * .6 + noise(x * .07 + 77, a * .3 + 40.78) * .4;
    F.d = bank(u, h, n); const V = bank.v; F.belly = clamp((F.d - bank(u, h - dn, n2)) * 1.1 + .75 * Math.exp(-(V + 1) * 1.15) * (.35 + n) );
    F.seg = noise(x * .075 + k * 17.3, k * 7.7 + 3.1); const m0 = L.phone ? .46 : .43; F.mix = clamp((u + .16 * (hash(k, 5) - .5) + .22 * (noise(x * .03 + 8, y * .1) - .5) - m0) / .26);
    return F;
  };
  const tint = (o, mix, v) => { // blue, through a little violet, to red
    const m = smooth(0, 1, mix), w = Math.max(0, 1 - Math.abs(m - .5) * 3.4) * .8, a = ramp(BLUE, v), b = ramp(RED, v), z = ramp(VIO, v);
    for (let i = 0; i < 3; i++) o[i] = lerp(lerp(a[i], b[i], m), z[i], w); return o; };
  const quiet = (L, c, h) => { // darker air round the tower's upper half and the green crown
    const a = Math.abs(c * PX + 3 - L.cx) / PX, cn = 1 - (1 - smooth(3, 12, a)) * (.4 + .5 * smooth(48, 60, h)), q = (c * PX - L.X(48.6)) / PX / 13, v = (h - 46) / 13; return cn * (1 - .9 * Math.exp(-(q * q + v * v))); };

  // painted colour of the sky, used behind building edges and in the water
  const C = [0, 0, 0];
  const sky = (S, c, r, t) => { const { L } = S; field(L, c, r, t); const lift = Math.pow(clamp(r / L.wl), 2), e = F.d * (.25 + .75 * F.belly) * quiet(L, c, F.h); tint(C, F.mix, .15 + .5 * F.belly); return [5 + 6 * lift + C[0] * e * .5, 6 + 8 * lift + C[1] * e * .5, 16 + 30 * lift + C[2] * e * .5]; };

  // ---- the living sky
  let Q = null;
  const FLAT = "-~-=~-", HOT = "===~==";
  const one = (S, n, t) => { // work out cell n of the list
    const { L } = S, i = Q.list[n], c = i % L.cols, r = i / L.cols | 0, g = Q.g[n]; field(L, c, r, t);
    const calm = quiet(L, c, F.h) * Q.clear[n], city = lerp(.30, .5, F.mix) * Math.exp(-Math.pow(F.h / lerp(30, 50, F.mix), 2)) * (.5 + F.seg); let b = Math.max(F.d * (.30 + .95 * F.belly) * calm, city * (.4 + .6 * Q.clear[n]));
    const band = .30 + 1.15 * smooth(.25, .72, F.seg) * (.5 + .5 * hash(F.k, 3)); const s = F.slope, as = Math.abs(s); b *= F.hit ? band : band * (.55 - .22 * smooth(.35, .6, as) + .2 * smooth(.7, 1.1, as));
    let code = 32;
    if (b > .045) { const run = hash(F.k, Math.floor((F.x + F.k * 5) / 7), 9) * 6 | 0; // one letter holds for a stretch of the stroke
      if (as > 2.6) code = 124; else if (as + (g - .5) * .1 > 1.25) code = s < 0 ? 47 : 92;
      else if (!F.hit) code = b > .15 ? (F.off > 0 ? 95 : 45) : 46;
      else if (F.off > .22) code = 95; else code = (b > .72 ? HOT : b < .12 ? "--~--." : FLAT).charCodeAt(run);
      tint(C, F.mix, clamp(.16 + b * .72, 0, .82)); let k = .6 + .9 * clamp(b * 1.3); k = Math.min(k, 262 / Math.max(C[0], C[1], C[2])); Q.ink[n * 3] = C[0] * k; Q.ink[n * 3 + 1] = C[1] * k; Q.ink[n * 3 + 2] = C[2] * k;
    } else if (g > .95 && F.h < 80) { code = 46; const k = 1 - F.h / 110; Q.ink[n * 3] = 16 + 26 * F.mix * k; Q.ink[n * 3 + 1] = 24; Q.ink[n * 3 + 2] = 60 + 40 * k; }
    Q.code[n] = code; Q.b[n] = Math.max(b, F.d * .6); };
  const init = S => {
    const { L } = S, { cols, wl } = L, list = []; for (let i = 0; i < cols * wl; i++) if (S.sky[i]) list.push(i);
    const solid = new Float32Array(cols * wl); for (let i = 0; i < solid.length; i++) solid[i] = S.sky[i] ? 0 : 1; const near = SKY.blur(solid, cols, wl, 1.5, 1.1, 1);
    const n = list.length, r = rng(41); Q = { S, list, n, g: new Float32Array(n), clear: new Float32Array(n), code: new Uint8Array(n), ink: new Float32Array(n * 3), b: new Float32Array(n), at: new Int32Array(cols * wl).fill(-1), last: -1e9, turn: 0, order: new Int32Array(n), stars: [] };
    for (let j = 0; j < n; j++) { Q.g[j] = r() * .9999; Q.clear[j] = 1 - .8 * smooth(.02, .4, near[list[j]]); Q.at[list[j]] = j; Q.order[j] = j; }
    for (let j = n - 1; j > 0; j--) { const k = r() * (j + 1) | 0, a = Q.order[j]; Q.order[j] = Q.order[k]; Q.order[k] = a; }
    // stars: never evenly spread, never by the tower
    const want = Math.round(n / (L.phone ? 85 : 95)); for (let tries = 0; Q.stars.length < want && tries < 9000; tries++) { const j = r() * n | 0, i = list[j], c = i % cols, y = i / cols | 0, h = (wl - y) * PY / L.U; if (Math.abs(c * PX - L.cx) < 5 * PX || near[i] > .02) continue;
      if (r() > smooth(48, 92, h) * (.25 + 1.2 * smooth(.35, .7, noise(c * .06 + 5, y * .1 + 9)))) continue; if (Q.stars.some(s => Math.abs(s.c - c) < 4 && Math.abs(s.y - y) < 2)) continue;
      const z = r(), big = z > .95 && Q.stars.filter(s => s.z === 2).every(s => Math.abs(s.c - c) > 22) ? 2 : z > .74 ? 1 : 0, w = r(), col = w < .62 ? [150, 190, 255] : w < .85 ? [225, 236, 255] : [255, 150, 160]; Q.stars.push({ j, c, y, z: big, col, sp: .35 + r() * .9, ph: r() * 6.28, a: [.42 + .3 * r(), .75, 1][big] }); }
  };
  const frame = (S, t) => {
    if (!Q || Q.S !== S) return; const { list, n, code, ink, order } = Q, near = Math.abs(t - Q.last) < 1.5 && t >= Q.last;
    if (!near) for (let j = 0; j < n; j++) one(S, j, t); else { const m = Math.ceil(n / 10), a = Q.turn * m, e = Math.min(n, a + m); for (let j = a; j < e; j++) one(S, order[j], t); Q.turn = (Q.turn + 1) % 10; }
    Q.last = t; const A = S.code, B = S.ink;
    for (let j = 0; j < n; j++) { const i = list[j] * 3, o = j * 3; A[list[j]] = code[j]; B[i] = ink[o]; B[i + 1] = ink[o + 1]; B[i + 2] = ink[o + 2]; }
    for (const s of Q.stars) { if (Q.b[s.j] > .12) continue; const i = list[s.j], w = .5 + .5 * Math.sin(t * s.sp + s.ph), k = s.a * (.62 + .5 * w * w); A[i] = s.z === 2 ? 42 : s.z ? 43 : 46; for (let q = 0; q < 3; q++) B[i * 3 + q] = Math.min(255, s.col[q] * k); }
  };

  // ---- air between the rows
  const hazeAt = p => { const m = smooth(45, 105, p), w = Math.max(0, 1 - Math.abs(m - .5) * 3) * .6; return [lerp(lerp(24, 200, m), 110, w), lerp(lerp(70, 24, m), 40, w), lerp(lerp(230, 62, m), 200, w)]; };
  const veil = (g, S, f) => { const { L } = S, amt = [.46, .3, .2, 0][f], top = [44, 30, 15, 0][f]; if (f === 0) cranes(g, S); if (!amt) return;
    g.save(); g.globalCompositeOperation = 'source-atop'; if (f === 1) { const b = SKY.MAP.find(b => b.id === 'td_terrace'), x = L.X(b.x), w = b.w * L.U / 2 + 2; g.beginPath(); g.rect(0, 0, L.W, L.base); g.rect(x - w, 0, 2 * w, L.Y(22)); g.rect(L.cx - 5 * L.U, 0, 10 * L.U, L.Y(12)); g.clip('evenodd'); }
    for (let x = 0; x < L.W; x += 12) { const p = (x + 6 - L.cx) / L.U, c = hazeAt(p), k = amt * (.75 + .5 * noise(x * .012 + f * 9, 2.2)); const q = g.createLinearGradient(0, L.Y(top), 0, L.base); q.addColorStop(0, K.col(c, f ? 0 : k * .35)); q.addColorStop(.55, K.col(c, k * .45)); q.addColorStop(1, K.col(c, k)); g.fillStyle = q; g.fillRect(x, 0, 12, L.base); }
    g.restore(); };

  // is this cell hidden by a building in a nearer row?
  const hidden = (L, c, r, f) => { const x = c * PX + 3, y = r * PY + 5; for (const b of SKY.MAP) if (b.f > f && Math.abs(x - L.X(b.x)) < b.w * L.U * .5 + 1 && y > L.Y(b.h) + 30) return true; return false; };

  const crane = (g, S, p, h, len, back, seed, tall) => { const { L } = S, c = Math.round(L.X(p) / PX), r0 = Math.round(L.Y(h) / PY), ink = [96, 120, 190], dim = [60, 74, 130], put = (a, b, ch, k) => { if (!hidden(L, a, b, 0)) S.put(a, b, ch, k); }; if (c < 0 || c >= L.cols) return;
    for (let r = r0; r < (tall ? r0 + tall : L.wl - 6); r++) put(c, r, (r - r0) % 2 ? 'X' : 'H', dim);
    const s = Math.sign(len); for (let i = 1; i <= Math.abs(len); i++) put(c + s * i, r0, i % 2 ? '=' : '-', ink); for (let i = 1; i <= back; i++) put(c - s * i, r0, i === back ? '#' : '=', dim);
    put(c, r0 - 1, 'A', ink); put(c + s, r0 - 1, s > 0 ? '\\' : '/', dim); put(c, r0 - 2, '*', PAL.red[3]); K.halo(g, c * PX + 3, (r0 - 2) * PY + 4, 8, 9, PAL.red[3], .5); S.light(c, r0 - 2, t => .4 + .8 * Math.pow(.5 + .5 * Math.cos(t * 1.7 + seed), 3)); put(c + s * (Math.abs(len) + 1), r0, '*', PAL.red[4]); };
  const cranes = (g, S) => { if (!S.L.phone) crane(g, S, 183.4, 70.4, -6, 2, 1, 2); };

  // ---- the waterline
  const shore = (g, S) => { const { L } = S, { cols, wl } = L, b = wl - 1, r = rng(7);
    K.rect(g, 0, L.base - 9, L.W, 9, '#050817'); for (let c = 0; c < cols; c++) S.put(c, b, hash(c, 1) < .7 ? '_' : '.', [22, 34, 82]);
    // trees: dark rounded clumps, the city's light caught on their tops
    for (let c = 1; c < cols - 5;) { const w = 4 + r() * 10 | 0, blue = c / cols < .55; if (r() < .6 && Math.abs(c + w / 2 - L.cx / PX) > w / 2 + 6) for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i), d = .7 + .6 * r(), rim = blue ? [34 * d, 66 * d, 150 * d] : [96 * d, 34 * d, 84 * d];
      S.put(c + i, b - 1, e ? '*%^"*%'[r() * 6 | 0] : i ? '\\' : '/', e ? [16, 24, 58] : rim); if (e > 0) S.put(c + i, b - 2, e === 1 ? (i < w / 2 ? '.' : '.') : '~^-"-'[r() * 5 | 0], rim); else S.put(c + i, b - 2, ' ', [0, 0, 0]); } c += w + 2 + r() * 9 | 0; }
    // lamps
    for (let c = 2 + r() * 3 | 0; c < cols - 1; c += 3 + r() * 7 | 0) { const z = r(), hue = z < .45 ? PAL.ice : z < .74 ? PAL.blue : z < .9 ? PAL.red : PAL.warm, tall = r() < .3, y = tall ? b - 1 : b; S.put(c, y, tall ? 'o' : r() < .5 ? '*' : 'o', hue[4]); if (tall) S.put(c, b, '|', [50, 60, 110]); K.halo(g, c * PX + 3, y * PY + 4, 15 + r() * 10, 11, hue[3], .55); const f = .7 + r(), ph = r() * 6; S.light(c, y, t => .86 + .16 * Math.sin(t * f + ph)); }
    ferry(g, S); };
  const ferry = (g, S) => { const { L } = S, b = L.wl - 1, art = [
      "      _[=]_|_      ",
      "   /#=##=##=##=#\\   ",
      "  |:o:oo:oo:oo:o:|  ",
      "  \\==============/  "], n = art[0].length, c0 = Math.min(L.cols - n, Math.round(L.X(L.phone ? 24 : 110) / PX)), W = [214, 230, 255], D = [96, 128, 200], G = [255, 232, 196];
    art.forEach((s, y) => { const i = s.search(/\S/), k = s.trimEnd().length; K.rect(g, (c0 + i) * PX, (b - 3 + y) * PY, (k - i) * PX, PY, '#0a1236'); });
    art.forEach((s, y) => { const r = b - 3 + y; for (let q = 0; q < n; q++) { const ch = s[q], edge = ch === ' '; if (edge) continue; const lit = ch === '#' || ch === 'o'; S.put(c0 + q, r, ch, y === 3 ? [58, 96, 214] : lit ? (hash(q >> 1, y, 4) < .4 ? G : [190, 222, 255]) : ch === '=' || ch === ':' ? D : W); if (lit) { const ph = hash(q, y) * 6; S.light(c0 + q, r, t => .93 + .09 * Math.sin(t * .8 + ph)); } } }); };
  // the dark itself: deep navy rising to the roofs on the left, wine on the right, a faint blue even at the top
  const night = S => { const { L } = S; for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) { const i = (r * L.cols + c) * 3, u = c / L.cols, w = r >= L.wl, h = w ? (r - L.wl) / (L.rows - L.wl) : 1 - r / L.wl, m = smooth(.38, .8, u + .12 * (noise(c * .02 + 3, r * .05) - .5)), k = w ? .30 + .3 * Math.exp(-h * 4) : .16 + 1 * Math.pow(1 - h, 1.7) * (.7 + .6 * noise(c * .025 + 9, r * .07 + 4)), q = quiet(L, c, (L.wl - r) * PY / L.U), e = k * (w ? 1 : .35 + .65 * q);
      if (!w && !S.sky[r * L.cols + c]) continue; S.air[i] += lerp(4, 30, m) * e; S.air[i + 1] += lerp(10, 5, m) * e; S.air[i + 2] += lerp(48, 24, m) * e; } };
  return { SET, sky, night, veil, shore, init, frame }; })();
