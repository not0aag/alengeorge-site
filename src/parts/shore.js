/* The waterline: a dark stone edge, lamps in small groups with quiet stretches between, trees with a string of lights, wave decks, a jetty with two moored sailing ships. */
SKY.parts.shore = (() => {
  const { mul } = SKY.tools;
  const WARM = [255, 200, 128], COOL = [176, 208, 255], WOOD = [176, 118, 72];
  // x in map units, so the same things stand at the same places on every screen. Wave decks: foot of Rees and of Simcoe Street
  const LAMPS = [[-63, 2], [-21.6, 2], [9.6, 2], [34, 2, 1], [55, 3], [115, 3], [150, 2, 1], [176, 2]], TREES = [6.1, 49.8, 140, 163], DECKS = [-15.6, 79.6], SHIPS = [15.6], OPEN = [-14, 24, 92, 158];
  const lay = C => {
    const { cols, rows, L } = C, b = rows - 1, cv = SKY.font().cover, X = x => Math.round(L.col(x)), glow = new Float32Array(cols);
    const ink = (c, y, ch, q, g, w) => C.put(c, y, ch, mul(q, Math.max(.16, cv[ch.charCodeAt(0)])), g, w), open = c => C.tags[(b - 3) * cols + c] === 9 && c >= 0 && c < cols;
    // gaps between the buildings go back to black: what stands there is chosen below. A lobby roof ('_' or '[') means a building
    for (let c = 0; c < cols; c++) if (open(c) && !'_['.includes(C.letter(c, b - 2) || ' ')) for (const r of [b - 2, b - 1]) C.tile(c, r, ' ', [0, 0, 0]);
    // shop fronts: a row of them counts as one, and few are still open; the old terminal keeps its light
    for (let c = Math.max(0, X(-29)); c < cols; c++) if ('#0'.includes(C.letter(c, b - 1) || ' ')) { let z = c; while (z < cols && '#0|'.includes(C.letter(z, b - 1) || ' ')) z++; const at = ((c + z) / 2 - L.cx / 6) / C.u, k = at > 60 && at < 82 ? 1 : OPEN.some(x => Math.abs(x - at) < 4) ? .8 : .2; for (let i = c; i < z; i++) { C.dim(i, b - 1, k); if (k > .5) glow[i] = .3; } c = z; }
    const step = Math.round(3.6 * C.u);
    for (const [x, n, cool] of LAMPS) for (let i = 0; i < n; i++) { const c = X(x) + i * step, q = cool ? COOL : WARM, ph = c; if (c < 1 || c > cols - 2) continue; ink(c, b - 1, 'o', q, .75, t => .95 + .05 * Math.sin(t * .4 + ph)); for (let d = -4; d <= 4; d++) glow[c + d] = Math.max(glow[c + d] || 0, 1 - Math.abs(d) / 5); }
    // the edge: near black, a little stone where a lamp stands over it
    for (let c = 0; c < cols; c++) { const g = glow[c]; ink(c, b, '_', [22 + 96 * g, 28 + 66 * g, 58 + 14 * g]); }
    for (const [x, n] of LAMPS) for (let i = 0; i < n; i++) ink(X(x) + i * step, b, '|', [84, 76, 92], .06);
    for (const x of DECKS) { const c = X(x), s = '_.-=-._.-=-._'; for (let i = 0; i < s.length; i++) ink(c - 6 + i, b, s[i], mul(WOOD, s[i] === '=' ? 1.35 : s[i] === '-' ? 1.05 : .7), s[i] === '=' ? .2 : 0); }
    for (const x of TREES) { const c = X(x); for (let d = -2; d <= 2; d++) if ('&%:()'.includes(C.letter(c + d, b - 3) || ' ')) C.tile(c + d, b - 3, '-', [44, 46, 70]); [...'(&*&)'].forEach((ch, i) => i === 2 ? ink(c, b - 2, '*', [255, 206, 130], .3) : ink(c - 2 + i, b - 2, ch, ch === '&' ? [46, 112, 78] : [34, 82, 60])); ink(c - 1, b - 1, "'", [255, 190, 110], .12); ink(c, b - 1, '|', [96, 78, 66]); ink(c + 1, b - 1, "'", [255, 190, 110], .12); }
    // sailing ships tied up in front of the quay: a dark hull on the water, bare masts, one small light
    for (const x of SHIPS) { const c = X(x), q = [78, 80, 108]; for (const [d, h] of [[0, 5], [3, 4]]) for (let y = 0; y <= h; y++) ink(c + d, b - y, y === h - 1 ? '+' : '|', q); [...'\\_____/'].forEach((ch, d) => C.tile(c - 2 + d, b + 1, ch, [112, 100, 104])); ink(c + 1, b, '.', [255, 206, 140], .2); }
    // the tracks run along Queens Quay as far as the tunnel just before Bay Street
    for (let c = 0; c < Math.min(cols, X(121)); c++) C.tag(c, b - 1, 2);
  };
  return { lay };
})();
