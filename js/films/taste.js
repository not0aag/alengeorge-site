/* VisualTaste: you swipe pictures, it learns what you like, the feed fills with it. */
(() => {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p, seg = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // letters five rows high for the words that matter; every stroke is a character on its own paper
  const BIG = {
    ' ': ['  ', '  ', '  ', '  ', '  '], '%': ['O  /', '  / ', ' /  ', '/   ', '/  O'], '0': ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], '1': [' /H', ' H', ' H', ' H', ' H'],
    '2': ['.==.', '   H', ' ./ ', './  ', 'H==='], '3': ['===.', '   H', ' ==<', '   H', "==='"], '4': ['H  H', 'H  H', "'==H", '   H', '   H'], '5': ['H===', 'H   ', "'==.", '   H', "==='"],
    '6': ['.==.', 'H   ', 'H==.', 'H  H', "'=='"], '7': ['===H', '   H', '  / ', '  H ', '  H '], '8': ['.==.', 'H  H', '>==<', 'H  H', "'=='"], '9': ['.==.', 'H  H', "'==H", '   H', "'=='"],
    A: ['.==.', 'H  H', 'H==H', 'H  H', 'H  H'], D: ['H==.', 'H  H', 'H  H', 'H  H', "H=='"], E: ['H==', 'H  ', 'H= ', 'H  ', 'H=='], F: ['H==', 'H  ', 'H= ', 'H  ', 'H  '],
    G: ['.==.', 'H   ', 'H =.', 'H  H', "'=='"], H: ['H  H', 'H  H', 'H==H', 'H  H', 'H  H'], I: ['H', 'H', 'H', 'H', 'H'], K: ['H  /', 'H / ', 'H<  ', 'H \\ ', 'H  \\'],
    L: ['H  ', 'H  ', 'H  ', 'H  ', 'H=='], N: ['H  H', 'H\\ H', 'H\\\\H', 'H \\H', 'H  H'], O: ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], P: ['H==.', 'H  H', "H=='", 'H   ', 'H   '],
    R: ['H==.', 'H  H', "H=='", 'H \\ ', 'H  \\'], S: ['.==.', 'H   ', "'==.", '   H', "'=='"], T: ['=H=', ' H ', ' H ', ' H ', ' H '], U: ['H  H', 'H  H', 'H  H', 'H  H', "'=='"],
    W: ['H   H', 'H   H', 'H   H', 'H A H', 'H/ \\H'], Y: ['H H', 'H H', "'H'", ' H ', ' H ']
  };
  function big(K, c, r, s, ink, paper, a = 1) {
    for (const l of s) { const g = BIG[l]; let w = 0; for (let y = 0; y < 5; y++) { w = Math.max(w, g[y].length); for (let x = 0; x < g[y].length; x++) if (g[y][x] !== ' ') K.put(c + x, r + y, g[y][x], ink, paper, a); } c += w + 1; }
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

  const FEED = ['city', 'flower', 'mountain', 'boat', 'flower', 'city', 'flower', 'flower', 'flower', 'flower', 'mountain', 'flower', 'flower', 'boat', 'flower', 'flower'], KINDS = ['flower', 'mountain', 'boat', 'city'];
  const T0 = .7, DT = .78, N = 8, SWIPE = .42, CX = 24, CY = 16, CW = 32, CH = 26, PX = 51, PW = 38;
  const CREAM = '#fff4e6', SHADE = '#d8c4b0', PLUM = '#2a1424', PALE = '#ffe9b0';

  /* ---------- the pictures ---------- */
  // rows of flat colour with a light weave of strokes: [paper, ink, ...]; `kinds` are the characters of the weave
  function bands(K, x, y, w, y0, y1, cols, kinds, seed) {
    for (let r = y0; r < y1; r++) { const q = cols[Math.min(cols.length - 1, Math.floor((r - y0) / (y1 - y0) * cols.length))]; for (let c = 0; c < w; c++) K.put(x + c, y + r, kinds[Math.floor(hash((c + r * 3) / 4 | 0, r * 7 + seed) * kinds.length)], q[1], q[0]); }
  }
  const SKY = [['#ffd08a', '#ffe6b4'], ['#ffbf7a', '#ffd9a0'], ['#f8a56a', '#ffc48c']], FIELD = [['#5f8a45', '#86b45c'], ['#4f7a3e', '#74a052'], ['#41683a', '#5f8a45']];
  const DUSK = [['#7a6aa6', '#9484bd'], ['#9a76a0', '#b490b6'], ['#c4849a', '#dc9fae']], ROCK = [['#3a3a4a', '#565669'], ['#2e2e3e', '#4a4a5e']];
  const EVE = [['#f6a86a', '#ffc48c'], ['#f08a5d', '#ffa97a'], ['#e07060', '#f59078']], SEA = [['#6a5a8a', '#8c7aac'], ['#57507e', '#776fa0'], ['#454672', '#66689a']];
  const NIGHT = [['#2e2048', '#54407a'], ['#46285a', '#6a447e'], ['#6e3a62', '#935a84']];
  function photo(K, x, y, w, h, kind, v) {
    const cw = K.G.cw, ch = K.G.ch, X0 = x * cw, X1 = (x + w) * cw, Y0 = y * ch, Y1 = (y + h) * ch, clip = (a, b) => a >= X0 && a < X1 && b >= Y0 && b < Y1, X = (u) => x + w * u, Y = (u) => y + h * u;
    const shape = (p, col, lit, fill) => { K.ink(col, { clip, lit, fill: typeof fill === 'string' ? () => fill : fill }).poly(p.map((q, i) => i & 1 ? Y(q) : X(q))).done(); };
    if (kind === 'flower') {
      const g = Math.round(h * .55); bands(K, x, y, w, 0, g, SKY, '-~. -', 3); bands(K, x, y, w, g, h, FIELD, '"\',;"', 5);
      for (let i = 0; i < 3; i++) {
        const fx = X(.2 + .3 * i + ((v * 7 + i * 3) % 5 - 2) * .012), fy = Y(.47 + .15 * ((i + v) % 2)), rx = w * .145, ry = rx * cw / ch, c = Math.floor(fx);
        for (let r = Math.floor(fy); r < y + h; r++) { K.put(c, r, '|', '#8fc266', '#3a5a2e'); if ((r + i) % 3 === 0 && r > fy + ry) { if (c - 1 >= x) K.put(c - 1, r, '\\', '#a5d477'); if (c + 1 < x + w) K.put(c + 1, r, '/', '#a5d477'); } }
        if (w > 24) { K.stamp(HEAD, c - 4, Math.round(fy) - 2); continue; }
        // petals point away from the middle
        K.ink('#f7bd2e', { clip, lit: '#b4691a', fill: (a, b) => { const dx = (a + .5 - fx) * cw, dy = (b + .5 - fy) * ch, s = dy / (dx || .01); return Math.abs(s) < .5 ? '=' : Math.abs(s) > 2.2 ? '|' : s > 0 ? '\\' : '/'; } }).oval(fx, fy, rx, ry).done();
        K.ink('#7a4a2a', { clip, lit: '#d09352', fill: (a, b) => '%@'[(a + b) & 1] }).oval(fx, fy, rx * .5, ry * .5).done();
      }
    } else if (kind === 'mountain') {
      bands(K, x, y, w, 0, Math.round(h * .78), DUSK, '-~. -', 7);
      shape([-.1, .8, .42, .16, .95, .8], '#5a3d6a', '#8a68a0', '/'); shape([.42, .8, .42, .16, .95, .8], '#47305a', '#6e5088', '\\');
      shape([.42, .8, .8, .42, 1.2, .8], '#3d2850', '#614580', (a, b) => a < X(.8) ? '/' : '\\');
      shape([.29, .32, .42, .16, .55, .32, .49, .37, .44, .31, .38, .38, .34, .31], CREAM, '#c9a9c4', (a, b) => a < X(.42) ? '/' : '\\');
      const g = Math.round(h * .78); bands(K, x, y, w, g, h, ROCK, '_-.^_', 9);
    } else if (kind === 'boat') {
      const g = Math.round(h * .55); bands(K, x, y, w, 0, g, EVE, '-~. -', 11);
      const sx = X(.7), sr = w * .15; K.ink('#ffe08a', { clip: (a, b) => clip(a, b) && b < (y + g) * ch, lit: '#f2ae4c', fill: () => '=' }).oval(sx, y + g, sr, sr * cw / ch).done();
      bands(K, x, y, w, g, h, SEA, '~~-~ ', 13);
      for (let r = g; r < h - 1; r++) { const m = Math.max(1, Math.round(sr * (1 - (r - g) / (h - g) * .5))), o = Math.round((hash(r, 4) - .5) * 3); if (r % 2 === g % 2) for (let c = -m; c <= m; c++) K.put(Math.floor(sx) + c + o, y + r, '=', '#ffe08a', '#c98a72'); }
      shape([.1, .63, .335, .63, .335, .16], CREAM, '#d2a98f', '/'); shape([.375, .63, .375, .26, .56, .63], '#ffe0c0', '#d2a080', '\\');
      shape([.04, .66, .64, .66, .55, .75, .13, .75], '#6e3554', '#b8688a', '=');
    } else {
      bands(K, x, y, w, 0, h, NIGHT, '. .\' ', 15);
      let c = 0, n = 0; const lift = h > 12 ? 0 : 1;
      while (c < w) {
        const bw = Math.min(w - c, 4 + (hash(n, 21 + v) * 3 | 0)), bh = Math.round(h * (.34 + hash(n, 33 + v) * .46)), d = n % 2;
        for (let r = h - bh; r < h; r++) for (let i = 0; i < bw; i++) {
          const wall = i === 0, lamp = !wall && (r - h + bh) % 2 === 1 && r < h - 1 && hash(c + i, r * 3 + v) < .55, top = r === h - bh;
          K.put(x + c + i, y + r, wall ? '|' : top ? '_' : lamp ? '"' : ' ', lamp ? '#ffc86a' : '#5b3d70', d ? '#24152e' : '#2f1b3b');
        }
        if (n % 3 === 1 && bh < h - 2) { K.put(x + c + 2, y + h - bh - 1, '|', '#24152e'); }
        c += bw; n++;
      }
    }
  }
  // the same four pictures, five characters wide
  const S1 = ['#ffe6b4', '#ffbf7a'], G1 = ['#a5d477', '#4f7a3e'], TINY = {
    flower: { rows: ['-(@)-', '"\\|/"', '""|""'], tone: ['spbps', 'ggggg', 'ggggg'], ink: { s: S1, p: ['#8a4a12', '#ffd34a'], b: ['#e8b070', '#7a4a2a'], g: G1 } },
    mountain: { rows: ['--^--', '-/|\\-', '//|\\\\'], tone: ['sswss', 'smmds', 'mmmdd'], ink: { s: ['#c8a4c6', '#9a76a0'], m: ['#9a78b0', '#5a3d6a'], w: ['#5a3d6a', CREAM], d: ['#7a5a94', '#3d2850'] } },
    boat: { rows: ['-/|--', '/ |\\o', '~\\_/='], tone: ['swwss', 'wwwwy', 'ehhey'], ink: { s: ['#ffb98a', '#f08a5d'], w: ['#b0704e', CREAM], y: ['#d98a2a', '#ffe08a'], e: ['#9c8abc', '#57507e'], h: ['#e0a0b8', '#6e3554'] } },
    city: { rows: ['..|"|', '|"|"|', '|"|"|'], tone: ['ssbyb', 'bybyb', 'bybyb'], ink: { s: ['#a86a98', '#5a3370'], b: ['#8a68a0', '#24152e'], y: ['#ffc86a', '#24152e'] } }
  };
  const HEAD = { rows: ['  \\\\|//  ', ' \\\\@%@// ', '---%@%---', ' //@%@\\\\ ', '  //|\\\\  '], tone: ['  yyyyy  ', ' yybbbyy ', 'yyybbbyyy', ' yybbbyy ', '  ooooo  '], ink: { y: ['#b4691a', '#ffd34a'], o: ['#a85a14', '#f2b12a'], b: ['#d09352', '#6e4024'] } };

  function card(K, x, y, sc, i) {
    const w = Math.max(7, Math.round(CW * sc)), h = Math.max(4, Math.round(CH * sc)), kind = FEED[i % FEED.length]; x = Math.round(x - w / 2); y = Math.round(y - h / 2);
    for (let c = 1; c <= w; c++) K.put(x + c, y + h, ' ', '#120707', '#120707'); for (let r = 1; r <= h; r++) K.put(x + w, y + r, ' ', '#120707', '#120707');
    K.fill(x, y, w, h, ' ', CREAM, CREAM);
    if (w < 12) { K.stamp(TINY[kind], x + 1, y); return [x, y]; }
    const low = Math.max(1, Math.round(4 * sc)); photo(K, x + 2, y + 1, w - 4, h - 1 - low, kind, i);
    K.fill(x, y + h - 1, w, 1, '_', SHADE, CREAM); return [x, y];
  }
  function panel(K, y, h, title) {
    K.fill(PX, y, PW, h, ' ', PLUM, PLUM); K.fill(PX, y, PW, 1, '-', '#7d4a78', PLUM); K.fill(PX, y + h - 1, PW, 1, '-', '#7d4a78', PLUM);
    for (let r = y; r < y + h; r++) { const e = r === y ? '.' : r === y + h - 1 ? "'" : '|'; K.put(PX, r, e, '#7d4a78', PLUM); K.put(PX + PW - 1, r, e, '#7d4a78', PLUM); }
    K.text(PX + 2, y, ' ' + title + ' ', PALE, PLUM);
  }
  const HAND = { rows: ['|\\    ', '|##\\  ', '|####\\', "|#/\\\\'", "'  \\\\ "], tone: ['ee    ', 'eiie  ', 'eiiiie', 'eiiiio', 'o  ii '], ink: { e: ['#8a5a44', '#1e0e0d'], i: ['#6a3328', '#1e0e0d'], o: ['#1e0e0d'] } };

  function paint(K, t) {
    for (let r = 0; r < 37; r++) { const q = K.mix(K.rgb('#2c1424'), K.rgb('#1e0e0d'), Math.floor(r / 6.2) / 5), k = K.mix(q, [110, 70, 110], .34); for (let c = 0; c < 90; c++) { const h = hash(c, r + 60); K.put(c, r, h < .05 ? '.' : h < .065 ? "'" : ' ', k, q); } }
    const k = clamp(Math.floor((t - T0) / DT), -1, N - 1), cur = k >= 0 ? k + (t - (T0 + k * DT) >= SWIPE ? 1 : 0) : 0, live = k >= 0 && cur === k, liked = FEED[cur] === 'flower';
    // the cards on the left
    let x = CX, y = CY, sc = 1, p = 0, stamp = 0; if (live || t > T0) card(K, CX, CY, 1, cur + 1);
    if (live) {
      p = (t - (T0 + k * DT)) / SWIPE; const e = p * p * (1.6 - .6 * p), q = seg(p, 0, 1);
      if (liked) { x = lerp(CX, PX + 4.5, q); y = lerp(CY, 4, q) - Math.sin(p * Math.PI) * 2; sc = lerp(1, .17, q); } else { x = CX - e * 57; y = CY - Math.sin(p * Math.PI) + e * 1.5; }
      stamp = clamp(p * 5) * clamp((.78 - p) * 5);
    }
    const top = () => {
      const [bx, by] = card(K, x, y, sc, cur);
      if (stamp > .05 && sc > .7) { const c = liked ? bx + 3 : bx + Math.round(CW * sc) - 23, r = by + 2, ink = liked ? '#8fd18a' : '#e8776a', pap = liked ? '#2e4a2e' : '#4a1f22'; K.fill(c, r, 20, 7, ' ', pap, pap, stamp); for (let i = 0; i < 20; i++) { const s = i % 19 ? '=' : '+'; K.put(c + i, r, s, ink, pap, stamp); K.put(c + i, r + 6, s, ink, pap, stamp); } for (let i = 1; i < 6; i++) { K.put(c, r + i, '|', ink, pap, stamp); K.put(c + 19, r + i, '|', ink, pap, stamp); } big(K, c + (liked ? 3 : 1), r + 1, liked ? 'LIKE' : 'NOPE', pap, ink, stamp); }
      if (t > .25 && p < .35) K.stamp(HAND, bx + CW * sc / 2 + 1, by + CH * sc - 4);
    };
    if (!(liked && p > 0)) top();
    K.text(CX - 16, 33, '<- skip', '#e8776a'); K.text(CX + 9, 33, 'like ->', '#8fd18a');

    // what it learned
    panel(K, 1, 18, 'what it learned');
    KINDS.forEach((kind, j) => {
      let v = .5; for (let i = 0; i < N; i++) if (FEED[i] === kind) v = clamp(v + (j ? -.12 : .13) * seg(t, T0 + i * DT + SWIPE * .6, T0 + i * DT + SWIPE + .35), .06, 1);
      const r = 3 + j * 4, n = Math.round(26 * v); K.stamp(TINY[kind], PX + 2, r);
      for (let i = 0; i < 26; i++) K.put(PX + 9 + i, r + 1, i < n ? j ? '=' : '#' : '.', i < n ? j ? '#b8688a' : '#ffe08a' : '#4a2a3e', i < n ? j ? '#6e3554' : '#f09a30' : '#120707');
    });
    // up next
    panel(K, 20, 7, 'up next in your feed'); const shift = live ? seg(t, T0 + k * DT, T0 + k * DT + SWIPE) : 0;
    for (let i = 0; i < 6; i++) { const c = Math.round(PX + 2 + (i - shift) * 7); if (c < PX + 1 || c > PX + PW - 6) continue; K.stamp(TINY[FEED[(cur + 1 + i) % FEED.length]], c, 21); K.fill(c, 24, 5, 1, '_', SHADE, CREAM); }
    // how much of the feed is liked
    panel(K, 28, 8, 'pictures you like'); const rate = String(Math.round(lerp(47, 71, seg(t, 2.5, 7.4)))), e = big(K, PX + 2, 29 + 1, rate + '%', '#ffe9b0', '#e08a2c'); K.text(e + 2, 34, 'of the feed', '#cf8f98');
    if (liked && p > 0) top();

    if (t < 2.9) strip(K, [[], 'SWIPE RIGHT', ['on pictures', 'you like.']], 0, 3); else if (t < 5.6) strip(K, [[], 'IT LEARNS', ['your taste', 'as you swipe.']], 1, 3); else strip(K, [[], 'YOUR FEED', ['fills up with', 'what you like.']], 2, 3);
  }

  window.Films.taste = { dur: 9, still: 1.9, draw(K, t) { loop(K, t, 9, paint); } };
})();
