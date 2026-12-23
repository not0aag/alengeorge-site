/* Every public bench on one map. Tap one for backrest, shade and view; people who sit there confirm it,
   and its pin turns from amber to green. */
(() => {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p, seg = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // letters five rows high for the words that matter; every stroke is a character on its own paper
  const BIG = {
    ' ': ['  ', '  ', '  ', '  ', '  '], A: ['.==.', 'H  H', 'H==H', 'H  H', 'H  H'], B: ['H==.', 'H  H', 'H==<', 'H  H', "H=='"], C: ['.==.', 'H  H', 'H   ', 'H  H', "'=='"],
    D: ['H==.', 'H  H', 'H  H', 'H  H', "H=='"], E: ['H==', 'H  ', 'H= ', 'H  ', 'H=='], F: ['H==', 'H  ', 'H= ', 'H  ', 'H  '], G: ['.==.', 'H   ', 'H =.', 'H  H', "'=='"],
    H: ['H  H', 'H  H', 'H==H', 'H  H', 'H  H'], I: ['H', 'H', 'H', 'H', 'H'], L: ['H  ', 'H  ', 'H  ', 'H  ', 'H=='], M: ['H   H', 'H\\ /H', 'H V H', 'H   H', 'H   H'],
    N: ['H  H', 'H\\ H', 'H\\\\H', 'H \\H', 'H  H'], O: ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], P: ['H==.', 'H  H', "H=='", 'H   ', 'H   '], R: ['H==.', 'H  H', "H=='", 'H \\ ', 'H  \\'],
    T: ['=H=', ' H ', ' H ', ' H ', ' H ']
  };
  function big(K, c, r, s, ink, paper) {
    for (const l of s) { const g = BIG[l]; let w = 0; for (let y = 0; y < 5; y++) { w = Math.max(w, g[y].length); for (let x = 0; x < g[y].length; x++) if (g[y][x] !== ' ') K.put(c + x, r + y, g[y][x], ink, paper); } c += w + 1; }
    return c;
  }
  // the strip under the picture: small words, the big ones, small words; and where in the story we are
  function strip(K, [before, loud, after], step, steps) {
    K.fill(0, 37, 90, 8, ' ', '#1e0e0d', '#1e0e0d'); K.fill(0, 37, 90, 1, '-', '#6e3554', '#1e0e0d'); let c = 2;
    before.forEach((s, i) => K.text(c, 40 + i * 2, s, '#fff4e6')); if (before.length) c += Math.max(...before.map((s) => s.length)) + 2;
    c = big(K, c, 39, loud, '#b5835f', '#fff4e6') + 1; after.forEach((s, i) => K.text(c, 40 + i * 2, s, '#fff4e6'));
    for (let i = 0; i < steps; i++) K.text(88 - (steps - i) * 4, 37, i === step ? '(@)' : ' o ', i === step ? '#ffab3f' : i < step ? '#9a4a5e' : '#6e4a78', '#1e0e0d');
  }
  // the last moment crumbles, character by character, back into the first
  const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let f0 = null, b0 = null;
  function loop(K, t, dur, paint) {
    const p = (t - dur + .45) / .45; if (p <= 0) { paint(K, t); return; }
    const f = K.G.fg(), b = K.G.bg(); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(f.length); }
    paint(K, 0); f0.set(f); b0.set(b); paint(K, t);
    for (let r = 0; r < K.R; r++) for (let c = 0; c < K.C; c++) { if ((ORDER[(r & 3) * 4 + (c & 3)] + .5) / 16 >= p) continue; const i = (r * K.G.cols + c) * 4; for (let k = i; k < i + 4; k++) { f[k] = f0[k]; b[k] = b0[k]; } }
  }

  const CREAM = '#fff4e6', PALE = '#ffe9b0', GOLD = '#ffab3f', MINT = '#8fd18a', CORAL = '#e8705e', PANEL = '#2a1424', EDGE = '#7d4a78';
  const X = (v) => v / 4, Y = (v) => v * 37 / 270;   // the map was planned on 360 x 270
  const bez = (P, u) => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return [a * P[0] + b * P[2] + c * P[4], a * P[1] + b * P[3] + c * P[5]]; };
  const PA = [-10, 262, 110, 150, 372, 52], PB = [262, -10, 226, 150, 300, 282];
  const TREES = [[40, 140], [150, 140], [178, 60], [30, 205], [205, 240], [330, 150], [300, 214], [250, 30], [335, 95], [118, 238]];
  // benches: path, how far along, which side of it, confirmed from the start; or a spot off the paths
  const BENCH = [[PA, .42, -1, false], [PA, .2, 1, true], [PA, .68, 1, true], [PA, .86, -1, false], [PB, .18, 1, true], [PB, .45, -1, false], [PB, .75, 1, true], [null, 0, 0, false, 52, 118], [null, 0, 0, true, 160, 30]];
  const SPOT = BENCH.map(([P, u, s, , bx, by]) => { if (!P) return [Math.floor(X(bx)), Math.floor(Y(by))]; const [x, y] = bez(P, u), [x2, y2] = bez(P, u + .01), nx = y - y2, ny = x2 - x, l = Math.hypot(nx, ny); return [Math.floor(X(x + nx / l * 13 * s)), Math.floor(Y(y + ny / l * 13 * s))]; });
  const SX = SPOT[0][0], SY = SPOT[0][1];

  // anything round: its ends are the characters that lean with the curve, set(c, r, u, v) fills the inside
  function round(K, x, y, rx, ry, edge, set) {
    const top = Math.round(y - ry), n = Math.round(ry * 2);
    for (let i = 0; i < n; i++) {
      const r = top + i, v = (i + .5) / n * 2 - 1, h = Math.sqrt(1 - v * v) * rx, a = Math.round(x - h), b = Math.round(x + h) - 1, mid = Math.abs(v) < .3;
      for (let c = a; c <= b; c++) set(c, r, (c + .5 - x) / rx, v); if (edge) { K.put(a - 1, r, mid ? '(' : v < 0 ? '/' : '\\', edge); K.put(b + 1, r, mid ? ')' : v < 0 ? '\\' : '/', edge); }
    }
  }
  const LEAF = '%&%@&', SHADES = [['#a4d47c', '#5f9a4c'], ['#79ac62', '#437a42'], ['#5a8c50', '#335e38']];
  function crown(K, x, y, rx, ry) { round(K, x, y, rx, ry, '#4a8246', (c, r, u, v) => { const d = u * .8 + v, q = SHADES[d < -.35 ? 0 : d < .55 ? 1 : 2]; K.put(c, r, LEAF[(c * 2 + r * 3) % 5], q[0], q[1]); }); }

  /* ---------- the park from above, set once and kept ---------- */
  let mf = null, mb = null, face = 0;
  function park(K) {
    const f = K.G.fg(), b = K.G.bg(), now = Glyph.ink(37); if (mf && mf.length === f.length && face === now) { f.set(mf); b.set(mb); return; }
    // grass, in loose tufts
    for (let r = 0; r < 45; r++) for (let c = 0; c < 90; c++) { const h = hash(c, r + 9), m = hash((c + r) >> 3, (r >> 2) + 40); K.put(c, r, h < .1 ? '"' : h < .2 ? ',' : h < .3 ? "'" : h < .36 ? '.' : ' ', h < .06 ? '#7a9a52' : '#64824a', m < .5 ? '#4a6238' : '#465d35'); }
    // the pond
    const px = X(92), py = Y(76); round(K, px, py, 13.4, 4.5, '#75864e', (c, r) => K.put(c, r, '.,'[(c + r) & 1], '#4f6038', '#75864e'));
    round(K, px, py, 11.6, 3.5, '#4a5a94', (c, r, u, v) => K.put(c, r, '~~- ~-'[(c + r * 2) % 6], v < -.3 ? '#8c9ed6' : '#6c7cbc', v < -.3 ? '#4a5a94' : '#3d4a7e'));
    for (const [x, y, w] of [[17, 8, 4], [24, 9, 3], [20, 11, 5], [27, 12, 2]]) K.fill(x, y, w, 1, '=', '#ffb56a');
    // the paths: one runs down, its sides drawn row by row; the other crosses it
    let u = 0, was = 0; for (let r = 0; r < 38; r++) { while (Y(bez(PB, u)[1]) < r + .5 && u < 1) u += .002; const x = X(bez(PB, u)[0]), a = Math.round(x) - 2, s = r && a !== was ? a > was ? '\\' : '/' : '|'; was = a; for (let c = 0; c < 4; c++) K.put(a + c, r, c % 3 ? hash(a + c, r) < .3 ? '.' : ' ' : s, c % 3 ? '#b8915a' : '#97733f', '#e2c28e'); K.put(a + 4, r, ' ', '#38502c', '#3d5430'); }
    for (const [d, w, col, lit] of [[.5, 2.3, '#8f7048', '#6f5536'], [0, 2.1, '#e2c28e', '#c09a62']]) { K.ink(col, { lit, fill: (c, r) => { const h = hash(c, r + 200); return h < .2 ? '.' : h < .3 ? ':' : h < .4 ? ',' : ' '; } }); K.curve(X(PA[0]), Y(PA[1]) + d, X(PA[2]), Y(PA[3]) + d, X(PA[4]), Y(PA[5]) + d, w, 40).done(); }
    // two beds of flowers
    for (const [x, y] of [[250, 128], [180, 204]]) { K.ink('#36502c', { fill: () => ',', lit: '#5a7a42' }).oval(X(x), Y(y), 2.8, 1.5).done(); for (let i = 0; i < 7; i++) K.put(X(x) - 2.4 + hash(i, x) * 4.4, Y(y) - 1 + hash(i, y + 7) * 2 - .4, '*', i % 2 ? '#ff8a70' : '#ffd36b'); }
    for (const [x, y] of SPOT) K.text(x - 2, y, '[===]', '#5a3018', '#c88850');
    // trees, crowns seen from above with the light from the left
    for (const [x, y] of TREES) { const c = Math.round(X(x)) + .5, r = Math.round(Y(y)); round(K, c + 1, r + 1, 3.4, 2, null, (a, b) => K.put(a, b, ' ', '#26391f', '#2c4226')); crown(K, c, r, 3.4, 2); }
    if (!mf || mf.length !== f.length) { mf = new Uint8Array(f.length); mb = new Uint8Array(b.length); } mf.set(f); mb.set(b); face = now;
  }

  /* ---------- small pieces ---------- */
  // a ring: the character at each cell leans the way the circle runs there
  function ring(K, x, y, rx, ry, col) {
    let k = -1; for (let i = 0; i < 120; i++) { const a = i * Math.PI / 60, u = Math.cos(a), v = Math.sin(a), px = x + u * rx, py = y + v * ry, c = Math.floor(px), r = Math.floor(py); if (r < 0 || c + r * 90 === k) continue; k = c + r * 90;
      const sl = Math.abs(ry * u / (rx * v || 1e-6)); K.put(c, r, sl > 1.5 ? u < 0 ? '(' : ')' : sl < .3 ? v < 0 ? '-' : py - r < .5 ? '-' : '_' : u * v < 0 ? '\\' : '/', col); }
  }
  // a map pin with a little bench in it; its point stands on x, y
  const PIN = { rows: ['/---\\', '|H=H|', '\\___/', '  V  '], tone: ['cbbbc', 'bwwwb', 'cbbbc', '  e  '] };
  const AMBER = { b: ['#a8552c', GOLD], w: ['#8a3a10', '#ffd98a'], c: [GOLD], e: ['#ffc86a', '#7a3a18'] }, GREEN = { b: ['#2e6a3a', MINT], w: ['#1f5a2c', '#d6f5cc'], c: [MINT], e: ['#c8f5b8', '#24502e'] };
  function pin(K, x, y, ok) { K.G.stamp(Math.round(x) - 2, Math.round(y) - 3, PIN, ok ? GREEN : AMBER); }
  const tick = (K, x, y, ink, paper, a = 1) => { K.text(x, y, '  //', ink, paper, a); K.text(x, y + 1, '\\\\/ ', ink, paper, a); };
  const ARROW = { rows: ['|\\   ', '| \\  ', '|  \\ ', '|/\\-`', '  \\\\ '], tone: ['kk   ', 'kkk  ', 'kkkk ', 'kkkkk', '  kk '], ink: { k: ['#3a2147', CREAM] } };
  function person(K, x, y, f) {   // feet on y
    const a = ['...', '(")', '/#\\', f === 0 ? '/ \\' : f === 1 ? ' )\\' : '|_|'], q = [['#6a4a7a', '#3a2147'], ['#5a2f2a', '#f2c6a0'], ['#ffd0b0', CORAL], ['#d8b0d8', '#4b2a52']];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) K.put(x - 1 + c, y - 3 + r, a[r][c], q[r][0], r === 3 && a[r][c] === ' ' ? null : q[r][1]);
  }
  function panel(K, x, y, w, h) {
    K.fill(x, y, w, h, ' ', PANEL, PANEL); K.fill(x, y, w, 1, '-', EDGE, PANEL); K.fill(x, y + h - 1, w, 1, '-', EDGE, PANEL);
    for (let r = y; r < y + h; r++) { const e = r === y ? '.' : r === y + h - 1 ? "'" : '|'; K.put(x, r, e, EDGE, PANEL); K.put(x + w - 1, r, e, EDGE, PANEL); if (r > y) K.put(x + w, r, ' ', '#1a2a14', '#26351d'); } K.fill(x + 1, y + h, w, 1, ' ', '#1a2a14', '#26351d');
  }
  // the bench from the side: a back, a seat, a tree over it and the water behind
  const SEAT = { rows: ['.=================.', '|=================|', ' ||             || ', '/=================\\', "'-||-----------||-'", '  ||           ||  '], tone: ['lllllllllllllllllll', 'lllllllllllllllllll', ' dd             dd ', 'lllllllllllllllllll', 'mmmmmmmmmmmmmmmmmmm', '  dd           dd  '], ink: { l: ['#8a4e26', '#d8985a'], m: ['#5a3018', '#a8683e'], d: ['#d8985a', '#5a3424'] } };
  function view(K, x, y, w) {
    for (let r = 0; r < 9; r++) for (let c = 0; c < w; c++) {
      if (x + c > 89) break; const h = hash((c + r * 3) >> 2, r + 5);
      if (r < 5) K.put(x + c, y + r, h < .3 ? '-' : h < .45 ? '~' : ' ', '#ffd09a', r < 2 ? '#f0985e' : r < 4 ? '#f6aa6c' : '#ffc07c');
      else if (r < 8) K.put(x + c, y + r, r === 5 ? '=' : h < .6 ? '~' : '-', r === 5 ? '#ffd38a' : '#8c9cd0', r === 5 ? '#7a6a92' : '#4a5a8a');
      else K.put(x + c, y + r, '"\',"'[(c * 3) % 4], '#86a85a', '#4d6a3c');
    }
    K.stamp(SEAT, x + 5, y + 3);
    const tx = x + w - 8;
    for (let r = 3; r < 9; r++) { K.put(tx - 1, y + r, '|', '#a8703e', '#5a3424'); K.put(tx, y + r, ':', '#8a5a34', '#5a3424'); } K.put(tx - 2, y + 8, '/', '#5a3424'); K.put(tx + 1, y + 8, '\\', '#5a3424');
    crown(K, tx, y + 3, 6.2, 3);
  }

  const ASK = [['backrest', 4], ['shade', 4.45], ['view of the water', 4.9]], OK = 7.7;
  function paint(K, t) {
    park(K);
    SPOT.forEach(([x, y], i) => { const t0 = .3 + i * .16, hop = t > t0 && t < t0 + .4 ? Math.sin((t - t0) / .4 * Math.PI) * 2 : i === 0 && t > 3.2 && t < 3.5 ? 1 : 0; pin(K, x, y - 1 - Math.round(hop), BENCH[i][3] || (i === 0 && t >= OK && t < 9.4)); });
    // the tap
    if (t > 3.15 && t < 3.8) { const p = (t - 3.15) / .65, rx = 4 + p * 5, q = K.mix(K.rgb(CREAM), K.rgb('#6a8a50'), p * p); ring(K, SX + .5, SY - 2, rx, rx * .6, q); }
    if (t > OK && t < 8.3) { const r = 4 + (t - OK) * 9; for (let a = 0; a < 8; a++) { const an = a * Math.PI / 4; K.put(SX + Math.cos(an) * r, SY - 2 + Math.sin(an) * r * .6, a % 2 ? '*' : '+', a % 2 ? '#c8f5b8' : CREAM); } }
    // someone walks over and sits down
    if (t >= 5.6) {
      const p = clamp((t - 5.6) / 1.7), sat = p >= 1; let [x, y] = bez(PA, lerp(.02, .4, p)); x = X(x); y = Y(y); const q = clamp((p - .85) / .15); x = lerp(x, SX + 5, q); y = lerp(y, SY, q);
      person(K, Math.round(x), Math.round(y), sat ? 2 : Math.floor(t * 7) % 2);
      if (t > 7.45) { const bx = SX + 4, by = SY - 8 + (t < 7.55 ? 1 : 0); K.fill(bx, by, 8, 4, ' ', CREAM, CREAM); K.text(bx, by, '.------.', '#c8a88a', CREAM); K.text(bx, by + 3, "'-,----'", '#c8a88a', CREAM); K.put(bx + 1, by + 4, '/', CREAM); tick(K, bx + 2, by + 1, '#2e7a3a', CREAM); }
    }
    // the pointer
    if (t > 2.4 && t < 4.4) { const p = seg(t, 2.4, 3.15); K.stamp(ARROW, lerp(76, SX + 1, p), lerp(34, SY - 2, p)); }
    // what the colours mean
    panel(K, 1, 0, 26, 5); for (const [r, ok, s] of [[1, false, 'new, unconfirmed'], [3, true, 'confirmed']]) { const q = ok ? GREEN : AMBER; K.text(3, r, '(H)', q.w[0], q.b[1]); K.text(8, r, s, PALE); }
    // the card
    const slide = seg(t, 3.35, 3.8) - seg(t, 8.75, 9.1);
    if (slide > 0) {
      const x = Math.round(lerp(91, 47, slide)), y = 8, w = 41; panel(K, x, y, w, 28); view(K, x + 1, y + 1, w - 2);
      K.text(x + 3, y + 11, 'At the pond', CREAM);
      ASK.forEach(([s, t0], j) => { if (t < t0) return; const r = y + 13 + j * 3, a = clamp((t - t0) / .15); K.fill(x + 3, r, 6, 2, ' ', '#1d3a22', '#1d3a22'); if (a >= 1) tick(K, x + 4, r, '#a5e8a0', '#1d3a22'); K.text(x + 11, r + 1, s, PALE, null, a); });
      const ok = t >= OK, s = ok ? 'confirmed' : 'unconfirmed', n = s.length + 6, c = ok ? MINT : GOLD, d = ok ? '#3e8a4a' : '#a8552c';
      K.fill(x + 3, y + 23, n, 3, ' ', d, c); K.fill(x + 4, y + 23, n - 2, 1, '-', d, c); K.fill(x + 4, y + 25, n - 2, 1, '-', d, c); for (let r = 0; r < 3; r++) { K.put(x + 3, y + 23 + r, r === 1 ? '|' : r ? "'" : '.', d, c); K.put(x + 2 + n, y + 23 + r, r === 1 ? '|' : r ? "'" : '.', d, c); } K.text(x + 6, y + 24, s, '#1e0e0d', c);
    }

    if (t < 2.5) strip(K, [['Every', 'public'], 'BENCH', ['on one map.']], 0, 3);
    else if (t < 5.5) strip(K, [[], 'TAP ONE', ['backrest? shade?', 'a view?']], 1, 3);
    else if (t < 8) strip(K, [['People who', 'sit there'], 'CONFIRM IT', []], 2, 3);
    else strip(K, [['Find a'], 'GOOD PLACE', ['to sit.']], 2, 3);
  }

  window.Films.bench = { dur: 9.5, still: 5.3, draw(K, t) { loop(K, t, 9.5, paint); } };
})();
