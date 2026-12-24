/* The harbour after six: one slow ferry now and then, one boat at its mooring, two buoys. Calm on purpose. */
(SKY.life = SKY.life || {}).harbour = K => {
  const { clamp, lerp, smooth, hash, noise } = SKY, { S, L, cols, wl, mod, set, wet, where, geo } = K, I = S.ink, code = S.code;
  // lay light on the water: what was there steps back, and only as much letter as there is light
  const lay = (i, r, g, b, hide) => { const o = i * 3, u = 1 - hide, m = Math.max(r, g, b); I[o] *= u; I[o + 1] *= u; I[o + 2] *= u; if (m < 9 || m < Math.max(I[o], I[o + 1], I[o + 2]) * .6) return; code[i] = m > 120 ? 61 : m > 52 ? 45 : m > 22 ? 126 : 46; I[o] = r; I[o + 1] = g; I[o + 2] = b; };
  // one lamp over still water: a thin line that sways a little and loses itself
  const line = (c, r, deep, q, k, t) => { for (let y = 0; y < deep; y++) { const j = r + y, i = wet(c + Math.round(Math.sin(t * .31 + y * 1.1) * .32 * y), j); if (i < 0 || j < wl) continue; const v = k * (1 - y / deep) * smooth(.22, .6, noise(j * 2.3 + c, t * .16)), o = i * 3; if (v < .06) continue; code[i] = y < 2 ? 124 : 58; for (let n = 0; n < 3; n++) I[o + n] = q[n] * v; } };
  // ---- the ferry: 36.9 m long, the same at both ends, two lit decks, a wheelhouse over each end, one funnel.
  // It lies out of sight at the island and leaves after 50 seconds; every leg takes 2 minutes, then it rests for 6. Eased at both ends
  // near the viewer the same stretch of water looks far longer, so the crossing is paced by what the eye sees. A phone shows only the island end of the trip
  const LEG = 480, SAIL = 120, FAR = L.phone ? .46 : 1, BEND = L.phone ? 1.25 : 1.7, ease = p => { p = clamp(p); const w = .22, k = 1 / (1 - w); return p < w ? k * p * p / (2 * w) : p > 1 - w ? 1 - k * (1 - p) * (1 - p) / (2 * w) : k * (p - w / 2); };
  const trip = t => { const T = t + LEG - 50, n = Math.floor(T / LEG), p = (T - n * LEG) / SAIL, out = n % 2 === 1, e = ease(p); return { k: Math.pow(out ? e : 1 - e, BEND) * FAR, out, go: p < 1 ? smooth(0, .2, p) * smooth(0, .2, 1 - p) : 0 }; };
  const FLOORS = ['', 'h', 'hw', 'hwr', 'hwvr', 'hwdvr', 'hwdvrp', 'hwdvrpf'], buf = new Float32Array(48 * 8 * 3);
  const ferry = (t, { k, out, go }) => {
    const p = geo(lerp(43.62262, 43.6399, k), lerp(-79.3789, -79.3757, k)), W = Math.min(46, Math.max(9, Math.round(33 * p.mc))), H = clamp(Math.round(10.2 * p.mr), 2, 7), c0 = Math.round(p.c - W / 2), r0 = Math.round(p.r); if (c0 + W * 2 < 0 || c0 - W > cols) return;
    const lamps = lerp(L.phone ? 1 : .5, 1, k > .9 ? go : 1), plan = FLOORS[H]; buf.fill(0); // alongside the quay most of its lamps are off
    const at = (x, y, ch, q, u = 1) => { const o = (y * W + x) * 3; buf[o] = q[0] * u; buf[o + 1] = q[1] * u; buf[o + 2] = q[2] * u; const i = wet(c0 + x, r0 - y); if (i >= 0) set(i, ch, q, u); };
    for (let y = 0; y < H; y++) { const f = plan[y], cut = f === 'h' ? 1 : f === 'v' || f === 'r' ? Math.round(W * .05) : 0; for (let x = -1; x <= W; x++) { const i = wet(c0 + x, r0 - y), e = x === cut || x === W - 1 - cut, m = Math.abs(x + .5 - W / 2);
        if (i >= 0 && (f !== 'p' && f !== 'f')) code[i] = 32; if (x < cut || x > W - 1 - cut) continue; // a thin black edge keeps it apart from what lies behind
        if (f === 'h') at(x, y, x === cut ? '\\' : e ? '/' : '_', [74, 86, 116], lamps);
        else if (f === 'w') at(x, y, e || x % 6 === 0 ? '|' : '#', e || x % 6 === 0 ? [92, 84, 82] : [255, 190, 104], lamps);
        else if (f === 'd') at(x, y, '-', [104, 112, 134]);
        else if (f === 'v') { if (e) at(x, y, '|', [120, 126, 144]); else if (x % 6 && hash(x / 6 | 0, 3) < .72) at(x, y, '=', [226, 164, 92], lamps); }
        else if (f === 'r') at(x, y, e ? '.' : '_', [150, 160, 184]);
        else { const h = Math.abs(m - W * .31); if (f === 'p' && h < Math.max(1.1, W * .055)) at(x, y, 'n', [150, 190, 226], .8); else if (m < Math.max(.6, W * .035)) at(x, y, 'H', [150, 58, 54], f === 'f' ? .75 : 1); } } }
    let i = wet(c0, r0 - H + 1); if (i >= 0) set(i, '.', out ? [255, 70, 60] : [70, 255, 140]); i = wet(c0 + W - 1, r0 - H + 1); if (i >= 0) set(i, '.', out ? [70, 255, 140] : [255, 70, 60]);
    // its picture in the water: the same lamps upside down, drawn out toward us, bent and broken a little more with every row
    const deep = Math.max(3, Math.round(H * 1.9)); for (let d = 0; d < deep; d++) { const r = r0 + 1 + d, y = Math.min(H - 1, d / 1.9 + .8 | 0), y2 = Math.min(H - 1, y + 1), z = 1 - d / deep, bend = Math.sin(t * .33 + d * 1.25) * (.25 + .2 * d); for (let x = -2; x < W + 2; x++) { const i = wet(c0 + x, r); if (i < 0 || r < wl) continue; const c = c0 + x, s = Math.round(x + bend + 1.6 * (noise(c * .13, d * .8 + t * .1) - .5) * Math.min(1, d / 3)); let R = 0, G = 0, B = 0; for (let j = -1; j < 2; j++) { const a = s + j; if (a < 0 || a >= W) continue; const u = j ? .27 : .46, o = (y * W + a) * 3, q = (y2 * W + a) * 3; R += u * (buf[o] * .65 + buf[q] * .35); G += u * (buf[o + 1] * .65 + buf[q + 1] * .35); B += u * (buf[o + 2] * .65 + buf[q + 2] * .35); }
        if (s < 0 || s >= W) continue; const v = (.35 + .75 * z) * Math.sqrt(z) * Math.max(.8 - d * .22, smooth(.2, .55, noise(c * .24 + Math.sin(t * .13 + r) * .4, r * 1.7 + t * .14))); lay(i, R * v, G * v, B * v, .72 * z); } }
    // under way: a low line of broken water that opens behind it. Its letters stay where they are on the lake and fade
    if (go > .05) { const len = W * .9 * go; for (let d = 1; d < len; d++) { const c = out ? c0 - d : c0 + W - 1 + d, f = 1 - d / len; for (const [y, u] of [[0, .8], [1 + d * 2.2 / W, 1]]) { const r = r0 + Math.round(y), i = wet(c, r); if (i >= 0 && r > wl && hash(c, r, 9) < .3 + .45 * f) set(i, f > .55 ? '~' : '-', [112, 132, 166], (.12 + .5 * f) * u * go); } } }
  };
  // ---- a sailboat at its mooring, sails down, one white light at the masthead
  const moored = t => { const [x, y, m] = [165, -21, 11], p = where(x + 1.2 * Math.sin(t / 40), y), H = Math.max(3, Math.round(m * 1.25 * p.mr)), W = Math.max(3, Math.round(m * p.mc)), c = Math.round(p.c), r = Math.round(p.r); if (c - W > cols) return;
    for (let d = 0; d < W; d++) { const i = wet(c - (W >> 1) + d, r); if (i >= 0) set(i, d === 0 ? '\\' : d === W - 1 ? '/' : '_', [150, 158, 182]); } for (let h = 1; h <= H; h++) { const i = wet(c, r - h); if (i >= 0) set(i, h === H ? '*' : '|', h === H ? [255, 246, 220] : [124, 126, 146]); } for (let d = 1; d < W - (W >> 1) - 1; d++) { const i = wet(c + d, r - 1); if (i >= 0) set(i, '=', [120, 128, 156]); } line(c, r + 1, 5, [226, 216, 190], .6, t); };
  // ---- two buoys, red and green, that swell and fade out of step
  const BUOY = []; // none after dark: their blinking read as stray marks
  const buoys = t => { for (const [x, y, q, at] of BUOY) { const p = where(x, y), c = Math.round(p.c), r = Math.round(p.r), k = .22 + .78 * Math.pow(.5 + .5 * Math.cos((t / 7 + at) * 6.2832), 3); let i = wet(c, r); if (i >= 0) set(i, 'A', q, .42); i = wet(c, r - 1); if (i >= 0) set(i, '*', q, k); line(c, r + 1, 4, q, .55 * k, t); } };
  return { after: t => { buoys(t); const f = trip(t); if (f.k > 0) ferry(t, f); moored(t); } };
};
