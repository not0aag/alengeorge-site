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

  let K_; const init = S_ => { S = S_; L = S.L; C = S.C; cols = L.cols; rows = L.rows; wl = L.wl; const n = cols * rows; const K = K_ = { on: 0, S, L, C, cols, rows, wl, mod, tri, dock, go, cell, set, plus, wet, lawn, where, geo, WARM, WHITE, mirror }; movers = ['street', 'plane'].map(n => SKY.life[n](K)); };
  const run = when => (S_, t) => { if (S !== S_ || !movers) init(S_); if (when === 'before') { for (const m of movers) if (m.before) m.before(t); return; } for (const m of movers) if (m.after) m.after(t); };
  return { init, before: run('before'), after: run('after') };
})();
