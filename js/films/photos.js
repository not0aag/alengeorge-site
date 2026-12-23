/* deja-view: a folder of photos. It finds the copies, even cropped, mirrored or turned,
   joins matching corners and outlines the part two photos share. */
(() => {
  const DUR = 9.5, INK = '#1e0e0d', CREAM = '#fff4e6', PALE = '#ffe9b0', ROSE = '#cf8f98', ORANGE = '#f08a5d', PLUM = '#2a1424', LILAC = '#c8c0ff';
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p, seg = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* ---------- letters five rows high, and the strip under the picture ---------- */
  const BIG = {
    ' ': ['  ', '  ', '  ', '  ', '  '], A: ['.==.', 'H  H', 'H==H', 'H  H', 'H  H'], C: ['.==.', 'H   ', 'H   ', 'H   ', "'=='"], D: ['H==.', 'H  H', 'H  H', 'H  H', "H=='"], E: ['H==', 'H  ', 'H= ', 'H  ', 'H=='],
    F: ['H==', 'H  ', 'H= ', 'H  ', 'H  '], H: ['H  H', 'H  H', 'H==H', 'H  H', 'H  H'], I: ['H', 'H', 'H', 'H', 'H'], M: ['H\\ /H', 'H V H', 'H   H', 'H   H', 'H   H'], N: ['H  H', 'H\\ H', 'H\\\\H', 'H \\H', 'H  H'],
    O: ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], P: ['H==.', 'H  H', "H=='", 'H   ', 'H   '], R: ['H==.', 'H  H', "H=='", 'H \\ ', 'H  \\'], S: ['.==.', 'H   ', "'==.", '   H', "'=='"], T: ['=H=', ' H ', ' H ', ' H ', ' H '], U: ['H  H', 'H  H', 'H  H', 'H  H', "'=='"]
  };
  const wide = (s) => { let n = -1; for (const l of s) n += BIG[l][0].length + 1; return n; };
  function big(K, c, r, s, ink, paper, a = 1) {
    for (const l of s) { const g = BIG[l]; for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] !== ' ') K.put(c + x, r + y, g[y][x], ink, paper, a); c += g[0].length + 1; }
    return c;
  }
  function strip(K, before, loud, after, step) {
    K.fill(0, 37, 90, 8, ' ', INK, INK); K.fill(0, 37, 90, 1, '-', '#6e3554', INK); let c = 2;
    before.forEach((s, i) => K.text(c, 40 + i * 2, s, CREAM)); if (before.length) c += Math.max(...before.map((s) => s.length)) + 2;
    c = big(K, c, 39, loud, '#b5835f', CREAM) + 1; after.forEach((s, i) => K.text(c, 40 + i * 2, s, CREAM));
    for (let i = 0; i < 3; i++) K.text(76 + i * 4, 37, i === step ? '(@)' : ' o ', i === step ? '#ffab3f' : i < step ? '#9a4a5e' : '#6e4a78', INK);
  }

  /* ---------- the photos: small made-up scenes, set in characters ---------- */
  // rows of flat colour under a light weave of strokes
  function bands(K, x, y, w, y0, y1, cols, kinds, seed) {
    for (let r = y0; r < y1; r++) { const q = cols[Math.min(cols.length - 1, Math.floor((r - y0) / (y1 - y0) * cols.length))]; for (let c = 0; c < w; c++) K.put(x + c, y + r, kinds[Math.floor(hash((c + r * 3) / 3 | 0, r * 7 + seed) * kinds.length)], q[1], q[0]); }
  }
  const SKY = [['#ffd08a', '#ffe6b4'], ['#ffbf7a', '#ffd9a0'], ['#f8a56a', '#ffc48c']], FIELD = [['#5f8a45', '#86b45c'], ['#4f7a3e', '#74a052'], ['#41683a', '#5f8a45']];
  const DUSK = [['#7a6aa6', '#9484bd'], ['#9a76a0', '#b490b6'], ['#c4849a', '#dc9fae']], ROCK = [['#3a3a4a', '#565669'], ['#2e2e3e', '#4a4a5e']];
  const EVE = [['#f6a86a', '#ffc48c'], ['#f08a5d', '#ffa97a'], ['#e07060', '#f59078']], SEA = [['#6a5a8a', '#8c7aac'], ['#57507e', '#776fa0'], ['#454672', '#66689a']];
  const NIGHT = [['#2e2048', '#54407a'], ['#46285a', '#6a447e'], ['#6e3a62', '#935a84']], ROOM = [['#e9c9a0', '#f6dfbd'], ['#dcb48e', '#ecccaa']], RUG = [['#a86a4a', '#c78a66'], ['#94593e', '#b37556']];
  const TW = 18, TH = 9;   // a picture in the folder
  const SUNF = { rows: ['\\\\|//', '-%@%-', '//|\\\\'], tone: ['yyyyy', 'ybbby', 'ooooo'], ink: { y: ['#b4691a', '#ffd34a'], o: ['#a85a14', '#f2b12a'], b: ['#d09352', '#6e4024'] } };
  const CAT = { rows: ['  /\\      /\\  ', ' /"\'\\____/\'"\\ ', ' |\'  "  "  \'| ', ' | (|)  (|) | ', '---\'  vv  \'---', '  \\_ \'--\' _/  ', '  /\' " \'" \'\\  ', ' /" \' " \' " \\ '],
    tone: ['  ff      ff  ', ' ffffffffffff ', ' ffffffffffff ', ' ffykyffykyff ', 'wwffffffffffww', '  ffffffffff  ', '  bbbbbbbbbb  ', ' bbbbbbbbbbbb '], ink: { f: ['#8a6074', '#5a3a4a'], b: ['#6e4c60', '#4a3140'], y: ['#b4791a', '#ffd34a'], k: ['#3a1c1f', '#ffd34a'], w: ['#8a6a5a'] } };
  function scene(K, x, y, kind) {
    const w = TW, h = TH, shape = (col, lit, fill, ...p) => K.ink(col, { lit, pad: 0, clip: (a, b) => a >= x * K.G.cw && a < (x + w) * K.G.cw && b >= y * K.G.ch && b < (y + h) * K.G.ch, fill: typeof fill === 'string' ? () => fill : fill }).poly(p.map((q, i) => i & 1 ? y + q : x + q)).done();
    if (kind === 'flower') {
      bands(K, x, y, w, 0, 5, SKY, '-~. -', 3); bands(K, x, y, w, 5, h, FIELD, '"\',;"', 5);
      for (const [c, r] of [[1, 3], [7, 1], [12, 2]]) { for (let j = r + 3; j < h; j++) K.put(x + c + 2, y + j, '|', '#a5d477', '#3a5a2e'); K.put(x + c + 1, y + 7, '\\', '#a5d477'); K.put(x + c + 3, y + 7, '/', '#a5d477'); K.stamp(SUNF, x + c, y + r); }
    } else if (kind === 'mountain') {
      bands(K, x, y, w, 0, 7, DUSK, '-~. -', 7);
      shape('#5a3d6a', '#8a68a0', '/', -1.5, 7, 7.5, 1, 8, 1, 8, 7); shape('#47305a', '#6e5088', '\\', 7.5, 7, 7.5, 1, 16.5, 7);
      shape('#3d2850', '#614580', (a) => a < x + 14 ? '/' : '\\', 8.5, 7, 14, 3.6, 20, 7);
      shape(CREAM, '#b99ab8', (a) => a < x + 7.5 ? '/' : '\\', 4.5, 3, 7.5, 1, 10.5, 3, 9, 3.4, 8, 2.9, 6.6, 3.5, 5.6, 2.9);
      bands(K, x, y, w, 7, h, ROCK, '_-.^_', 9);
    } else if (kind === 'boat') {
      bands(K, x, y, w, 0, 5, EVE, '-~. -', 11);
      K.ink('#ffe08a', { pad: 0, clip: (a, b) => b < (y + 5) * K.G.ch, lit: '#f2ae4c', fill: () => '=' }).oval(x + 13, y + 5, 3, 2.1).done();
      bands(K, x, y, w, 5, h, SEA, '~~-~ ', 13);
      for (const [r, a, b] of [[5, 10, 16], [6, 12, 15], [7, 11, 14], [8, 12, 16]]) for (let c = a; c < b; c++) K.put(x + c, y + r, '=', '#ffe08a', '#c98a72');
      shape(CREAM, '#d2a98f', '/', 1.4, 6, 5.8, 6, 5.8, .9); shape('#ffe0c0', '#d2a080', '\\', 6.4, 6, 6.4, 1.8, 9.6, 6);
      K.text(x + 1, y + 6, '\\======/', '#e0a0b8', '#6e3554');
    } else if (kind === 'city') {
      bands(K, x, y, w, 0, h, NIGHT, ". .' ", 15);
      [[0, 3, 5], [3, 4, 7], [7, 3, 4], [10, 3, 8], [13, 3, 6], [16, 2, 5]].forEach(([c, n, k], j) => { for (let r = h - k; r < h; r++) for (let i = 0; i < n; i++) { const lamp = i && r > h - k && hash(c + i, r * 3 + 5) < .5; K.put(x + c + i, y + r, i === 0 ? '|' : r === h - k ? '_' : lamp ? '"' : ' ', lamp ? '#ffc86a' : '#6e4d85', j % 2 ? '#24152e' : '#2f1b3b'); } });
    } else {
      bands(K, x, y, w, 0, 6, ROOM, '-. ~ ', 17); bands(K, x, y, w, 6, h, RUG, '=-_=', 19); K.stamp(CAT, x + 2, y + 1);
    }
  }

  // the cup on the table, small in the folder and large when the two are compared
  const CUPINK = { p: ['#c9b7a6', '#e8dccc'], a: ['#578c89', '#3a6a6a'], b: ['#4a7d7c', '#2f5a5c'], t: ['#dcab7a', '#c08a5a'], u: ['#c49062', '#a8744a'], s: ['#cfe0dc', '#3a6a6a'], S: ['#cfe0dc', '#2f5a5c'], c: ['#cdb49c', CREAM], d: ['#b39a86', '#ecdccb'], k: ['#a8694a', '#6a3a2a'], r: ['#6a3a2a', CREAM], e: ['#b39a86', '#e8d8c8'], h: ['#8a5a38', '#a06c42'] };
  const SMALL = { ink: CUPINK, rows: [
    ". - ~   -   .  ~ -", "  .   (   )   (  .", " ~  -  )   (   ) ~", "-  (~=~~=~~=~).   ", "   |         |==. ", "--=|  .      | |)-", "=-_|       ':|=='=", "-=__\\_______/___=-", "_-= _ ----- _ =- _"], tone: [
    "aaaaaaaaaaaaaaaaaa", "aaaaaasaaasaaasaaa", "aaaaaaasaaasaaasaa", "bbbrkkkkkkkkkrbbbb", "bbbcccccccccdccccb", "tttcccccccccdttcct", "tttccccccccddccctt", "tteeeccccccddeeett", "uuuuhhhhhhhhhhuuuu"] };
  const LARGE = { ink: CUPINK, rows: [
    "  -~-    .   -~~-      .    -~-      -", " .    - ~      .    '    -~-    .     ", "   -~~-         )            .   -~~- ", "  .      )     (      )    -~-        ", " -~-    (       )    (         .   -~-", "     .   )     (      )   -~-         ", "  -~~-     _____________       .   -~ ",
    "    .    (~~=~~~=~~~~=~~~)  -~-      .", " -~-     |`-------------'|==-.  -~-   ", "      .  |               |  .\\    .   ", "   -~-   |    .          |   |  -~-   ", "=-==--=-=|               |  './==-==--",
    "--==-=-===\\           .:/=--'===-=-==-", "=-==-((____\\_________:/_______))-=-==-", "-=_--==`---___________---'=-=--_=-=--=", "=-- _=--=  -===--= _=--==-  _=-=--==-=", "_-==--= _-=-  ==-=--  _-==--==-_ =--=="], tone: [
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', "aaaaaaaaaaaaaaaasaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaasaaaaasaaaaaasaaaaaaaaaaaaaaa", "bbbbbbbbSbbbbbbbSbbbbSbbbbbbbbbbbbbbbb", "bbbbbbbbbSbbbbbSbbbbbbSbbbbbbbbbbbbbbb", "bbbbbbbbbbbSSSSSSSSSSSSSbbbbbbbbbbbbbb",
    'bbbbbbbbbrkkkkkkkkkkkkkkkrbbbbbbbbbbbb', 'bbbbbbbbbccccccccccccccddccccbbbbbbbbb', 'bbbbbbbbbccccccccccccccddcbbccbbbbbbbb', 'bbbbbbbbbccccccccccccccddcbbccbbbbbbbb', 'tttttttttccccccccccccccddcttcctttttttt',
    'ttttttttttcccccccccccdddcccccttttttttt', 'ttttteeeeeecccccccccdddeeeeeeeeetttttt', 'uuuuuuueeeeeeeeeeeeeeeeeeehhuuuuuuuuuu', 'uuuuuuuuuhhhhhhhhhhhhhhhhhhuuuuuuuuuuu', 'uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu'] };
  // a copy of a set piece: cut to a part of it, mirrored, and turned a little by stepping whole runs of characters
  const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '`': "'", "'": '`' };
  function turned(art, c0, c1, r0, r1, sx, sy) {
    const n = c1 - c0, m = r1 - r0, W = n + sx(0), H = m + sy(W - 1) - sy(0), rows = [], tone = [];
    for (let Y = 0; Y < H; Y++) { let a = '', b = ''; for (let X = 0; X < W; X++) { const r = Y - sy(X), c = r < 0 || r >= m ? -1 : n - 1 - X + sx(r); if (c < 0 || c >= n) { a += hash(X, Y + 7) < .1 ? '.' : ' '; b += 'p'; } else { const s = art.rows[r0 + r][c0 + c]; a += FLIP[s] || s; b += art.tone[r0 + r][c0 + c]; } } rows.push(a); tone.push(b); }
    return { rows, tone, ink: CUPINK, find: (c, r) => { const X = n - 1 - (c - c0) + sx(r - r0); return [X, r - r0 + sy(X)]; } };
  }
  const PART = [3, 32, 2, 16], TILT = turned(LARGE, ...PART, (r) => 4 - Math.floor((r + 1) / 3.3), (x) => Math.floor((x + 3.7) / 9.7)), TINY = turned(SMALL, 1, 17, 1, 8, (r) => 2 - Math.floor((r + 1) / 3), (x) => Math.floor((x + 4) / 9));
  function cup(K, x, y, w, h, kind) {
    const copy = kind === 'copy', art = w === TW ? copy ? TINY : SMALL : copy ? TILT : LARGE, W = art.rows[0].length, H = art.rows.length;
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const i = Math.floor((r + .5) / h * H), j = Math.floor((c + .5) / w * W), q = CUPINK[art.tone[i][j]]; K.put(x + c, y + r, art.rows[i][j], q[0], q[1]); }
    if (kind === 'copy2') { K.fill(x, y + h - 2, w, 2, ' ', INK, '#1e0e18'); for (let c = 1; c < w - 2; c += 4) K.text(x + c, y + h - 1, '===', '#8a7048', PALE); }
  }

  /* ---------- the folder ---------- */
  const GRID = ['cup', 'mountain', 'cat', 'copy', 'boat', 'copy2', 'city', 'flower'].map((kind, i) => ({ kind, x: 3 + (i % 4) * 22, y: 7 + (i >> 2) * 16 }));
  const A = { x: 3, y: 5, w: 38, h: 17 }, B = { x: 54, y: 5, w: 33, h: 17 };
  // a picture is set once for each size it is shown at, then laid down again as it is
  const DONE = new Map();
  function picture(K, kind, x, y, w, h) {
    const f = K.G.fg(), b = K.G.bg(), id = kind + w + 'x' + h, N = K.G.cols * 4; let q = DONE.get(id);
    if (!q) { if (kind === 'cup' || kind === 'copy' || kind === 'copy2') cup(K, x, y, w, h, kind); else scene(K, x, y, kind); q = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)]; for (let r = 0; r < h; r++) for (let i = 0, j = (y + r) * N + x * 4; i < w * 4; i++, j++) { q[0][r * w * 4 + i] = f[j]; q[1][r * w * 4 + i] = b[j]; } DONE.set(id, q); return; }
    for (let r = 0; r < h; r++) for (let i = 0, j = (y + r) * N + x * 4, k = r * w * 4; i < w * 4; i++, j++, k++) { f[j] = q[0][k]; b[j] = q[1][k]; }
  }
  function thumb(K, kind, x, y, w, h, ring) {
    K.fill(x + w + 1, y, 1, h + 2, ' ', '#120707', '#120707'); K.fill(x, y + h + 1, w + 2, 1, ' ', '#120707', '#120707');
    K.fill(x - 1, y - 1, w + 2, h + 2, ' ', CREAM, CREAM);
    picture(K, kind, x, y, w, h);
    if (ring) frame(K, x - 1, y - 1, w + 2, h + 2, ring);
  }
  function frame(K, x, y, w, h, c) { for (let i = 0; i < w; i++) { K.put(x + i, y, '=', '#8a3a1c', c); K.put(x + i, y + h - 1, '=', '#8a3a1c', c); } for (let r = 1; r < h - 1; r++) { K.put(x, y + r, '|', '#8a3a1c', c); K.put(x + w - 1, y + r, '|', '#8a3a1c', c); } }
  const LOUPE = ['  .-"""-.    ', ' /       \\   ', '|         |  ', '|         |  ', ' \\       /   ', "  '-...-'\\\\  ", '          \\\\\\'];
  function loupe(K, x, y) {
    x = Math.round(x) - 5; y = Math.round(y) - 3; const b = K.G.bg(), f = K.G.fg();
    LOUPE.forEach((row, r) => { let inside = false; for (let c = 0; c < row.length; c++) { const s = row[c], X = x + c, Y = y + r; if (s !== ' ') { K.put(X, Y, s, r > 5 || c > 10 || (r === 5 && c > 8) ? '#ffcf8a' : '#7a3f1c', r > 5 || c > 10 || (r === 5 && c > 8) ? '#8a4a2e' : '#f0b44c'); inside = c < 5 || r === 0; continue; } if (r && r < 5 && c < 10 && c > 0 && inside) { const i = (Y * K.G.cols + X) * 4; for (let k = i; k < i + 3; k++) { b[k] += (255 - b[k]) * .28; f[k] += (255 - f[k]) * .28; } } } });
  }

  /* ---------- matched corners ---------- */
  const FEAT = [[9, 7], [25, 7], [10, 12], [24, 12], [29, 9], [5, 13], [30, 13], [9, 3], [16, 2], [22, 3], [4, 5], [29, 5]].map((f) => { const g = TILT.find(...f); return [A.x + f[0], A.y + f[1], B.x + g[0], B.y + g[1]]; });
  // a thread one character thick, light on dark paper and dark on light
  function thread(K, x0, y0, x1, y1, p) {
    const n = Math.max(1, Math.ceil(Math.abs(x1 - x0))), s = (y1 - y0) / (x1 - x0), b = K.G.bg();
    for (let i = 0; i <= n * p; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, c = Math.floor(x), r = Math.floor(y), q = y - r, j = (r * K.G.cols + c) * 4, light = b[j] * .3 + b[j + 1] * .6 + b[j + 2] * .1 > 150; K.put(c, r, Math.abs(s) > .5 ? (s > 0 ? '\\' : '/') : q < .3 ? "'" : q < .75 ? '-' : '_', light ? '#6a5fc0' : '#aaa4ea'); }
  }

  /* ---------- the picture at one moment ---------- */
  function paint(K, t) {
    for (let r = 0; r < 37; r++) { const q = K.mix(K.rgb('#2c1424'), K.rgb(INK), Math.floor(r / 6.2) / 5), k = K.mix(q, [110, 70, 110], .34); for (let c = 0; c < 90; c++) { const h = hash(c, r + 60); K.put(c, r, h < .05 ? '.' : h < .065 ? "'" : ' ', k, q); } }
    const fly = seg(t, 3.1, 3.9), dim = seg(t, 2.9, 3.5), found = t >= 2.1, a = GRID[0], b = GRID[3], c2 = GRID[5];
    if (fly < 1) {
      K.text(2, 3, 'a folder of photos', ROSE);
      for (const g of GRID) if (g !== a && g !== b) thumb(K, g.kind, g.x, g.y, TW, TH, found && g === c2 && ORANGE);
      if (dim > 0) { const f = K.G.fg(), p = K.G.bg(), d = dim * .85; for (let i = 0; i < 37 * K.G.cols * 4; i += 4) { f[i] += (36 - f[i]) * d; f[i + 1] += (16 - f[i + 1]) * d; f[i + 2] += (30 - f[i + 2]) * d; p[i] += (36 - p[i]) * d; p[i + 1] += (16 - p[i + 1]) * d; p[i + 2] += (30 - p[i + 2]) * d; } }
    }
    const R = Math.round, box = (g, G) => [R(lerp(g.x, G.x, fly)), R(lerp(g.y, G.y, fly)), R(lerp(TW, G.w, fly)), R(lerp(TH, G.h, fly))], ring = found && fly < 1 && ORANGE;
    thumb(K, 'cup', ...box(a, A), ring); thumb(K, 'copy', ...box(b, B), ring);
    if (fly < 1) {
      // a dashed line runs to each copy
      if (found && dim < .3) { const p = seg(t, 2.1, 2.5), n = R(66 * p); for (let i = 0; i <= n; i++) K.put(a.x + 9 + i, 4, i === 0 || i === 66 ? '.' : i % 3 === 2 ? ' ' : '-', ORANGE); K.put(a.x + 9, 5, '|', ORANGE); if (p >= 1) K.put(b.x + 9, 5, 'v', ORANGE); const m = R(22 * p); K.put(a.x + 9, 18, '|', ORANGE); for (let i = 0; i <= m; i++) K.put(a.x + 9 + i, 19, i === 0 ? "'" : i === 22 ? '.' : i % 3 === 2 ? ' ' : '-', ORANGE); if (p >= 1) { K.put(c2.x + 9, 20, '|', ORANGE); K.put(c2.x + 9, 21, 'v', ORANGE); } }
      if (t > .3 && t < 2.1) { const p = (t - .3) / 1.8 * 8, i = Math.min(7, Math.floor(p)), g = GRID[i], n = GRID[i + 1] || g, q = clamp((p - i - .6) / .4), e = q * q * (3 - 2 * q); loupe(K, lerp(g.x, n.x, e) + 9, lerp(g.y, n.y, e) + 4); }
    } else {
      K.text(A.x + A.w / 2 - 3, 2, 'photo', PALE); K.text(B.x + B.w / 2 - 6, 2, 'a copy, found', PALE);
      const o = clamp((t - 6.2) / .7), P = [[3, 2], [31, 2], [31, 15], [3, 15]];
      FEAT.forEach(([x0, y0, x1, y1], i) => { const s = 4 + i * .16; if (t >= s) thread(K, x0 + .5, y0 + .5, x1 + .5, y1 + .5, seg(t, s, s + .3)); });
      // the outline runs round the shared part, in the photo and in its copy
      for (let i = 0; i < 4; i++) { const [c0, r0] = P[i], [c1, r1] = P[(i + 1) % 4], n = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)), q = clamp(o * 4 - i); if (q > 0) for (let j = 0; j <= n * q; j++) { const c = c0 + (c1 - c0) * j / n, r = r0 + (r1 - r0) * j / n, g = TILT.find(c, r), s = i & 1 ? '|' : '='; K.put(A.x + c, A.y + r, s, '#8a3a1c', ORANGE); K.put(B.x + g[0], B.y + g[1], s, '#8a3a1c', ORANGE); } }
      FEAT.forEach(([x0, y0, x1, y1], i) => { const s = 4 + i * .16; if (t >= s) K.put(x0, y0, 'o', '#3a2f8a', LILAC); if (t >= s + .3) K.put(x1, y1, 'o', '#3a2f8a', LILAC); });
      const u = clamp((t - 6.9) / .3); if (u > 0) {
        K.fill(12, 25, 66, 11, ' ', PLUM, PLUM, u); for (let c = 12; c < 78; c++) { K.put(c, 25, '-', ORANGE, null, u); K.put(c, 35, '-', ORANGE, null, u); } for (let r = 25; r < 36; r++) { const e = r === 25 ? '.' : r === 35 ? "'" : '|'; K.put(12, r, e, ORANGE, null, u); K.put(77, r, e, ORANGE, null, u); }
        big(K, 45 - (wide('SAME PICTURE') >> 1), 27, 'SAME PICTURE', '#8a3a1c', ORANGE, u); K.text(25, 33, 'cropped, mirrored and turned 10 degrees.', CREAM, null, u);
      }
    }
    if (t < 2.1) strip(K, ['A folder of photos.', 'Some are'], 'COPIES', [], 0); else if (t < 4) strip(K, [], 'IT FINDS THEM', ['even cropped', 'or mirrored...'], 1); else strip(K, ['...joins matching corners,', 'outlines the'], 'MATCH', [], 2);
  }

  // the last moment crumbles, character by character, back into the first
  const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let f0 = null, b0 = null;
  function draw(K, t) {
    const p = (t - DUR + .45) / .45; if (p <= 0) { paint(K, t); return; }
    const f = K.G.fg(), b = K.G.bg(); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(f.length); }
    paint(K, 0); f0.set(f); b0.set(b); paint(K, t);
    for (let r = 0; r < K.R; r++) for (let c = 0; c < K.C; c++) { if ((ORDER[(r & 3) * 4 + (c & 3)] + .5) / 16 >= p) continue; const i = (r * K.G.cols + c) * 4; for (let k = i; k < i + 4; k++) { f[k] = f0[k]; b[k] = b0[k]; } }
  }
  Films.photos = { dur: DUR, still: 8, draw };
})();
