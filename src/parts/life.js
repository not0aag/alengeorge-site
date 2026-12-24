/* Everything that moves by itself. This file holds the shared tools; the movers are in src/life, one file per part of the picture.
   A mover returns { before, after }: `before` draws ahead of the water (the lake mirrors it), `after` on top of it. */
SKY.parts.life = (() => {
  const { clamp, lerp, smooth, hash, noise } = SKY; let S, L, C, cols, rows, wl, movers;
  const mod = (a, n) => (a % n + n) % n, tri = p => { p = mod(p, 1); return p < .5 ? p * 2 : 2 - p * 2; };
  // there and back between two landings: slow off, a rest at each end. `go` = how fast it is moving now, 0..1
  const dock = (p, w = .07) => smooth(w, 1 - w, tri(p)), go = p => clamp(Math.abs(dock(p + .004) - dock(p - .004)) / .02);
  const cell = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows ? r * cols + c : -1;
  const set = (i, ch, q, k = 1) => { S.code[i] = ch.charCodeAt(0); S.ink[i * 3] = q[0] * k; S.ink[i * 3 + 1] = q[1] * k; S.ink[i * 3 + 2] = q[2] * k; };
  const plus = (i, q, k) => { if (i < 0) return; const o = i * 3; if (S.code[i] === 32) { S.code[i] = 45; S.ink[o] = S.ink[o + 1] = S.ink[o + 2] = 0; } for (let j = 0; j < 3; j++) S.ink[o + j] = Math.min(255, S.ink[o + j] * (1 - k * .5) + q[j] * k); };
  const wet = (c, r) => { const i = cell(c, r); return i >= 0 && !(r >= wl && S.land[i]) ? i : -1; }; // on the harbour, or in front of the city; islands stand before it
  const lawn = (c, r) => { const i = cell(c, r); return i >= 0 && C.tags[i] === 5 ? i : -1; };
  const where = (x, y, up = 1) => { const [a, o, z] = SKY.ground(x, y), m = SKY.size(1, z); return { c: L.col(x), r: L.row(y), mc: m * C.u, mr: m * C.v }; };
  const geo = (lat, lon, up = 0) => { const [x, y, z] = SKY.see(lat, lon, up), m = SKY.size(1, z); return { c: L.col(x), r: L.row(y), mc: m * C.u, mr: m * C.v, z }; };
  const WARM = [255, 206, 132], WHITE = [226, 232, 246];
  // light a boat leaves on the water under it
  const mirror = (c0, c1, r, deep, q, t, k = .6) => { for (let y = 0; y < deep; y++) for (let c = c0; c <= c1; c++) { const j = r + y, w = noise(c * .55 + t * .5, j * 1.7 - t * .9); if (w > .46 + .3 * y / deep) { const i = wet(c + Math.round(Math.sin(t * .9 + j) * .8), j); if (i >= 0 && j >= wl) plus(i, q, k * (1 - y / deep)); } } };

  /* The dark edge by day. Whatever is a solid body says so while it is drawn: body(cell, how much of it is covered, kind), kind 1 = big, gets a full ring of one cell; 2 = small (a person, a swan, a gull), gets a darker cell at both sides and below, so a crowd never runs together.
     What stands still (bridge, houses, canoes, lamp posts, crowns before water, the shore) is worked out once. At the very end the cells beside a body sink to deep navy, on grass to a black green; their letters stay, so nothing pops, and the edge follows how much of the body there is.
     A willow in front hides both. Soft from sunrise, full from half past six to half past six, gone at nine */
  let big, wee, veil, near, edge, lag, dark_ = [], cells = [], at_ = -9, wetG, list, hid, still; const body = (i, w, kind = 1) => { if (i < 0 || w < .02 || !K_.on) return; if (!big[i] && !wee[i]) list.push(i); const a = kind === 2 ? wee : big; if (w > a[i]) a[i] = w > 1 ? 1 : w; };
  // the cells of one willow: six numbers each, the first is the cell, the fifth how much is covered
  const hide = (o, m, front) => { for (let k = 0; k < m; k += 6) { const i = o[k], w = o[k + 4]; if (w > veil[i]) { if (!veil[i]) hid.push(i); veil[i] = w; } if (front && w > near[i]) near[i] = w; } };
  const rest = () => { const D = SKY.dayLand, k = new Float32Array(cols * rows), at = (c, r) => { const i = cell(c, r); return i < 0 || r < wl || K_.guests.has(i) ? 0 : D.kindAt(i); }; wetG = new Uint8Array(cols * rows); still = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c, me = at(c, r); wetG[i] = r < wl || !S.land[i] || me === 4 ? 1 : 0; if (r <= wl || me === 3 || me === 2) continue; const thing = f => Math.max(...[[-1, 0, 1], [1, 0, 1], [0, 1, 1], [0, -1, .8], [-1, 1, .55], [1, 1, .55], [-1, -1, .45], [1, -1, .45]].map(([x, y, w]) => at(c + x, r + y) === f ? w : 0));
      let v = thing(3) * (wetG[i] ? 1 : .62); if (wetG[i]) { v = Math.max(v, .8 * thing(2)); if (at(c, r + 1) === 1) v = Math.max(v, .34 + .36 * noise(c / 7, r + 3)); } if (v > .05) k[i] = v; }
    for (let i = 0; i < k.length; i++) if (k[i]) still.push(i, k[i]); still = Float32Array.from(still); const flat = a => Float32Array.from(a.flatMap(([x, y, w]) => [x, y * cols + x, w])); full = flat(FULL); part = flat(PART); inv = Float32Array.from(SKY.font().cover, v => 1 / Math.max(.12, v)); };
  let full, part, inv; const ring = (i, b, R) => { const c = i % cols; for (let e = 0; e < R.length; e += 3) { const x = c + R[e], j = i + R[e + 1]; if (x < 0 || x >= cols || j < wl * cols || j >= edge.length) continue; const v = b * R[e + 2] * (1 - near[j]); if (v > edge[j]) { if (!edge[j]) cells.push(j); edge[j] = v; } } };
  const ON = h => smooth(5.7, 6.6, h) * (1 - smooth(18.5, 21, h)), FULL = [[-1, 0, 1], [1, 0, 1], [0, 1, 1], [0, -1, 1], [-1, -1, .55], [1, -1, .55], [-1, 1, .6], [1, 1, .6]], PART = [[-1, 0, .62], [1, 0, .62], [0, 1, .7], [-1, 1, .2], [1, 1, .2]];
  const outline = () => { const on = K_.on, l = S.day; if (!on || !l) { for (const i of dark_) lag[i] = 0; dark_ = []; return; } if (!still) rest(); const I = S.ink, code = S.code, jump = Math.abs(l.h - at_) > .2; cells = []; for (let k = 0; k < still.length; k += 2) { const i = still[k], v = still[k + 1] * (1 - veil[i]); if (v > .02) { edge[i] = v; cells.push(i); } }
    for (const i of list) { if (big[i]) ring(i, Math.min(1, big[i] * 1.5), full); if (wee[i]) ring(i, wee[i], part); }
    const m = (l.amb[0] + l.amb[1] + l.amb[2]) / 765, a = [0, 1, 2].map(j => .55 + .5 * m + .3 * l.amb[j] / 255), SEA = [8 * a[0], 16 * a[1], 34 * a[2]], LAWN = [7 * a[0], 17 * a[1], 11 * a[2]];
    // an edge comes and goes over a few frames, so it never flickers beside somebody who walks
    at_ = l.h; for (const i of dark_) if (!edge[i]) { cells.push(i); edge[i] = 1e-6; } dark_ = [];
    for (const i of cells) { const e = lag[i] = jump ? edge[i] : lag[i] + (edge[i] - lag[i]) * .3; edge[i] = 0; if (e > .01) dark_.push(i); else lag[i] = 0; const k = .87 * on * e * (1 - Math.max(big[i], wee[i])); if (k < .02 || code[i] === 32) continue; const q = i * 3, f = k * inv[code[i]], T = wetG[i] ? SEA : LAWN, u = 1 - k; const a0 = I[q] * u + T[0] * f, a1 = I[q + 1] * u + T[1] * f, a2 = I[q + 2] * u + T[2] * f; if (a0 < I[q]) I[q] = a0; if (a1 < I[q + 1]) I[q + 1] = a1; if (a2 < I[q + 2]) I[q + 2] = a2; } };
  const wipe = () => { for (const i of list) big[i] = wee[i] = 0; for (const i of hid) veil[i] = near[i] = 0; list.length = hid.length = 0; };

  let K_; const init = S_ => { S = S_; L = S.L; C = S.C; cols = L.cols; rows = L.rows; wl = L.wl; const n = cols * rows; dark_ = []; [big, wee, veil, near, edge, lag] = [0, 0, 0, 0, 0, 0].map(() => new Float32Array(n)); list = []; hid = []; still = null; const K = K_ = { body, hide, on: 0, guests: new Set(), S, L, C, cols, rows, wl, mod, tri, dock, go, cell, set, plus, wet, lawn, where, geo, WARM, WHITE, mirror }; movers = ['street', 'harbour', 'fair', 'island', 'plane'].map(n => SKY.life[n](K)); };
  const run = when => (S_, t) => { if (S !== S_ || !movers) init(S_); if (when === 'before') { for (const m of movers) if (m.before) m.before(t); return; } K_.on = S.day ? ON(S.day.h) : 0; for (const m of movers) if (m.after) m.after(t); outline(); wipe(); };
  return { init, before: run('before'), after: run('after') };
})();
