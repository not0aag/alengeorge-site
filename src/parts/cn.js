/* The CN Tower. Drawn row by row on the letter grid: a painted body underneath (for the glow and for
   whatever stands in front of the foot), exact letters on top. u = cells right of the axis, h = % of height. */
SKY.parts.cn = (() => {
  const { K, PAL, clamp, lerp, smooth, interp, hash, ramp, hex } = SKY, PX = 6, PY = 9;
  const mix = (a, b, t) => [0, 1, 2].map(i => lerp(a[i], b[i], clamp(t))), mul = (a, k) => a.map(v => v * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  // full width of the concrete body, % of height (concave: nearly straight high up, opening fast at the foot)
  const HS = [0, 3, 8, 15, 23.3, 29.5, 35.6, 43, 52.8, 60.7], WS = [8.7, 7.9, 7.2, 6.5, 5.8, 5.05, 4.45, 3.8, 3.2, 3];
  const RED = 41;                                             // the line turns from blue to red here
  const FULL = "HNHUMHWH", DARK = "|!:|i", MID = "IlHNIU";
  const BLUE_C = hex('#74bcff'), RED_C = hex('#ff4c4c'), MIXC = hex('#ff62d0');
  const line = h => h < RED ? mix(BLUE_C, MIXC, smooth(RED - 3, RED, h)) : mix(MIXC, RED_C, smooth(RED, RED + 3, h));
  const spill = h => mix([18, 74, 255], [255, 22, 52], smooth(RED - 3.5, RED + 3.5, h));

  // colour of the concrete, as letter ink
  const body = (u, hw, h) => {
    const groove = hw > 2.05 ? -1 : -9, foot = 1 - smooth(0, 26, h), high = smooth(38, 61, h);
    const lit = mix([84, 122, 224], [176, 40, 84], high * .9), shade = mix([10, 18, 70], [46, 8, 30], high);
    let k; if (u === groove) k = .1; else if (u < groove || hw <= 2.05 && u < 0) k = lerp(.26, .9, Math.pow(clamp((-u) / Math.max(1, hw - .5)), 1.6)); else if (u <= 0) k = .28; else k = .08 + .26 * Math.pow(clamp((u - 1) / Math.max(1, hw - 1.5)), 2);
    k *= (.72 + .34 * foot) * (.8 + .5 * SKY.noise(u * .7 + 9, h * .35)); let c = mix(shade, lit, k);
    const d = Math.abs(u - 1); if (d > 0) c = add(c, spill(h), .78 * Math.exp(-(d - 1) * 1.3) * (u < 1 ? .6 : 1) * (u === groove ? .4 : 1));
    return c;
  };

  const paint = (g, S) => {
    const { L } = S, U = L.U, cx = L.cx, C0 = (cx - PX / 2) / PX, cell = h => (L.base - h * U) / PY, row = h => Math.floor(cell(h)), hAt = r => (L.base - (r + .5) * PY) / U;
    const half = h => interp(h, HS, WS) * U / 2 / PX;         // half width in cells
    const covered = (c, r) => r >= L.wl - 1;
    const put = (u, r, ch, c) => { if (!covered(C0 + u, r)) S.put(C0 + u, r, ch, c.map(v => clamp(v, 0, 255))); };
    const light = (u, r, w) => { if (!covered(C0 + u, r)) S.light(C0 + u, r, w); };
    const px = (u0, u1, y, h, c, a = 1) => K.rect(g, cx + u0 * PX, y, (u1 - u0) * PX, h, K.css(c, a));

    // ---- the pod sits on whole rows, counted up from the ring
    const tall = PY / U < 1.32, rim = row(61.4), ring = rim - 1, deck = tall ? 3 : 2, dTop = ring - deck, drum = dTop - 1, lamps = drum - 1, neck = lamps - 1, R = tall ? 5 : 4;
    const colR = row(80.6), colT = colR - 1, step1 = row(89.1), step2 = row(92), top = row(99.4);

    // Light in the air: a small round halo at the pod, and beyond it only the painting's own glow, so the sky keeps its letters. Cells that get an exact
    // letter hide their paint, so there the paint can be as hot as the glow needs.
    K.halo(g, cx, (ring + .2) * PY, 66, 74, PAL.red[3], .62); K.halo(g, cx, (colR + 3) * PY, 30, 120, PAL.red[3], .42);
    const hot = (u, r, c) => { if (!covered(C0 + u, r)) px(u - .5, u + .5, r * PY, PY, c); };

    // ---- body
    for (let y = (rim + 1) * PY; y < L.base; y += 3) { const h = (L.base - y - 1.5) / U, hw = half(h);
      for (let u = -Math.ceil(hw); u <= Math.ceil(hw); u++) { const a = Math.max(-hw, u - .5), b = Math.min(hw, u + .5); if (b - a > .12) px(a, b, y, 3, u === 1 ? mul(line(h), .95) : mul(body(u, hw, h), .62)); }
    }
    for (let r = rim + 1; r < L.wl; r++) { const h = hAt(r), c = line(h), q = 1 - smooth(6, 40, h); hot(1, r, mix(c, [255, 255, 255], .25)); hot(0, r, mul(c, .8)); if (half(h) > 1.7) hot(2, r, mul(c, .5 + .4 * q)); }
    for (let r = rim + 1; r < L.wl; r++) { const h = hAt(r), hw = half(h), n = Math.ceil(hw);
      for (let u = -n; u <= n; u++) { const f = Math.min(hw, Math.abs(u) + .5) - Math.max(0, Math.abs(u) - .5), k = hash(u + 50, r, 3);
        if (u === 1) { put(u, r, "HMHN"[r & 3], line(h)); continue; }
        if (f < .12 && u) continue; const c = body(u, hw, h), dark = u === -1 && hw > 2.05;
        if (u && f < .22) put(u, r, '.', mul(c, .7));
        else if (u && f < .8) put(u, r, u < 0 ? 'J' : 'L', mul(c, .4 + .75 * f));
        else put(u, r, dark ? DARK[k * DARK.length | 0] : u <= -2 || hw <= 2.05 && u < 0 ? FULL[k * FULL.length | 0] : MID[k * MID.length | 0], c);
      } }
    // the lift lights climb the line, a slow pulse
    for (let r = rim + 1; r < L.wl; r++) { const h = hAt(r), wave = t => { const head = ((t / 7) % 1) * 96 - 8, d = head - h; return .9 + .42 * (d > 0 ? Math.exp(-d / 9) : Math.exp(-d * d / 5)); }; for (const u of [0, 1, 2]) light(u, r, u === 1 ? wave : t => .55 + .45 * wave(t)); }
    // little red markers down the legs
    for (const h of [18, 32, 47]) { const r = row(h), n = Math.round(half(h) - .1); for (const u of [-n, n]) { put(u, r, '*', PAL.red[3]); light(u, r, t => .8 + .3 * Math.sin(t * 1.5 + h)); } }

    // ---- pod
    const P = (r, n, c) => { for (let u = -n; u <= n; u++) hot(u, r, c); }, FIRE = [255, 112, 124];
    P(neck, 1, FIRE); P(lamps, R - 1, [255, 140, 120]); for (let r = drum; r < ring; r++) P(r, R - (r === drum), FIRE); P(ring, R, FIRE); P(rim, R - 1, [255, 120, 124]);
    const rows = (r, s, cols) => { const n = s.length >> 1; for (let i = 0; i < s.length; i++) if (s[i] !== ' ') put(i - n, r, s[i], cols(i - n, Math.abs(i - n) / n)); };
    const sh = (hue, a, b) => (u, d) => ramp(hue, lerp(a, b, d * d) + (u < 0 ? .03 : -.02));
    const wide = tall ? ['\\#######/', '(@@@@@@@@@)', '[HHHHHHHHH]', '(=8=8=8=8=)', '\\HHHHHHHHH/', '/#######\\', '*.*.*.*.*'] : ['\\#####/', '(@@@@@@@)', '[HHHHHHH]', '(=8=8=8=)', '/#####\\', '*.*.*.*'];
    rows(rim, wide[0], (u, d) => mix([255, 206, 196], [214, 70, 84], d * d)); rows(ring, wide[1], (u, d) => mix([255, 74, 72], [232, 20, 48], d * d));
    for (let i = 0; i < deck; i++) rows(ring - 1 - i, wide[2 + i], (u, d) => d === 1 ? [70, 88, 168] : i === 1 ? (u & 1 ? ramp(PAL.ice, .5) : [44, 58, 132]) : mix([44, 50, 118], [22, 26, 74], d));
    rows(drum, wide[2 + deck], (u, d) => mix([158, 178, 240], [54, 64, 150], d)); rows(lamps, wide[3 + deck], (u, d) => (u + (tall ? 0 : 1)) % 2 ? [190, 84, 78] : [255, 246, 232]);
    rows(neck, 'H#H', (u, d) => mix([255, 128, 110], [210, 40, 60], d));

    // ---- upper shaft, collar, antenna
    for (let r = colR + 1; r < neck; r++) { const t = (r - colR) / (neck - colR), k = .4 + .26 * t * t; P(r, 1, mix(PAL.red[3], FIRE, t)); put(0, r, 'HMHN#'[r % 5], ramp(PAL.red, k + .14)); put(-1, r, 'Jd'[r & 1], ramp(PAL.red, k)); put(1, r, 'Lb'[r & 1], ramp(PAL.red, k - .12)); }
    P(colR, 1, FIRE); P(colT, 1, FIRE); rows(colR, '(@)', sh(PAL.red, .86, .7)); rows(colT, '/A\\', sh(PAL.red, .8, .56));
    for (let r = top; r < colT; r++) { const a = r > step1, t = a ? (r - step1) / (colT - step1) : (r - top) / (step1 - top); const c = ramp(PAL.red, a ? .56 + .26 * t * t : .5 + .2 * t);
      P(r, 0, a ? FIRE : PAL.red[3]); put(0, r, a ? 'H' : r > step2 ? 'I' : '|', c); }
    put(0, step1, '#', PAL.red[2]); put(0, top - 1, '*', PAL.red[5]); P(top - 1, 0, [255, 170, 170]); put(0, row(96), 'I', PAL.red[2]);
    S.light(C0, top - 1, t => .45 + .75 * Math.pow(.5 + .5 * Math.cos(t / 3.6 * 6.2832), 3));
    for (const u of [-3, -1, 1, 3]) S.light(C0 + u, lamps, t => .88 + .14 * Math.sin(t * (1.1 + .3 * hash(u, 4)) + 6.28 * hash(u, 7)));
    for (let u = -R - 1; u <= R + 1; u++) for (const r of [ring, rim]) S.light(C0 + u, r, t => .95 + .07 * Math.sin(t * .9 + 1.2));
  };
  return { paint };
})();
