/* Off the clock, Say hi, the hand-drawn arrows and the sound mark, set by hand in characters.
   Moving pictures are put together on a small sheet: put(x, y, rows, tone) lays a piece down,
   and a space in tone leaves what is under it. */
(() => {
  const sheet = (w, h) => {
    const R = Array.from({ length: h }, () => Array(w).fill(' ')), T = R.map((r) => r.slice());
    const S = {
      set(x, y, ch, k) { if (y >= 0 && y < h && x >= 0 && x < w && k && k !== ' ') { R[y][x] = ch; T[y][x] = k; } return S; },
      put(x, y, rows, tone) { rows.forEach((r, j) => [...r].forEach((ch, i) => S.set(x + i, y + j, ch, (tone[j] || '')[i]))); return S; },
      line(x, y, r, k) { [...r].forEach((ch, i) => ch !== ' ' && S.set(x + i, y, ch, k)); return S; },
      done: () => [R.map((r) => r.join('')), T.map((r) => r.join(''))]
    };
    return S;
  };
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const SH = ['#1c0c22', '#2a1838'];   // the shadow on the table

  /* ---------- the gym: a barbell pulled off the floor, held, set back down ---------- */
  const PLATES = [
    ' /=\\             /=\\ ',
    ' |#|/\\         /\\|#| ',
    ' |#||H         H||#| ',
    '=|#||H[=======]H||#|=',
    ' |#||H         H||#| ',
    ' |#|\\/         \\/|#| ',
    ' \\=/             \\=/ '
  ], PTONE = [
    ' oor             oor ',
    ' orrbb         bborr ',
    ' orrbB         bBorr ',
    'sorrbBdsssssssdbBorrs',
    ' rrRbB         bBrrR ',
    ' rrRBB         BBrrR ',
    ' rRR             rRR '
  ];
  const barbell = times(6, (f) => {
    const S = sheet(21, 12), y = [4, 4, 3, 2, 3, 4][f], low = f === 1 || f === 5;
    S.line([1, 1, 3, 5, 3, 1][f], 11, '='.repeat([19, 19, 15, 11, 15, 19][f]), 'z').put(0, y, PLATES, PTONE);
    if (low) S.line(1, 4, '.-.             .-.', 'x').line(0, 10, "'", 'p').line(20, 10, '`', 'p').line(0, 11, '.', 'p').line(20, 11, '.', 'p');
    if (f === 3) S.line(10, 2, '*', 'g').line(8, 1, "'", 'y').line(12, 1, '.', 'y');
    return S.done();
  });

  Sprites.add({
    barbell: { cell: [6, 10], frames: barbell, ink: {
      o: ['#ffcf8a', '#f0561c'], r: ['#ff9a6a', '#c44a3a'], R: ['#d96a5e', '#8a2a22'], x: ['#ff9a6a', '#8a2a22'], b: ['#b8d6ee', '#4a68b0'], B: ['#7d9ed1', '#2f3f86'],
      s: ['#d6d2e4'], d: ['#e9e1d4', '#4a4a66'], z: SH, p: ['#c9b7a6'], g: ['#fff4e6'], y: ['#ffd36b'] } }
  });

  /* ---------- reading: the book hops, swings open, a small sun rises from the pages, and it closes ---------- */
  const cover = (S, x, y, w, h) => {        // dusk and one sun, squeezed to w x h as it swings
    const hz = Math.round(h * .62), c = x + (w - 1) / 2, r = Math.max(.5, (w - 5) / 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const edge = i === 0 || i === w - 1, top = j === 0 || j === h - 1, d = Math.abs(x + i - c);
      let ch = ' ', k = j < 2 ? 'u' : j < hz ? 'm' : 'n';
      if (j === hz - 1 && d <= r) { ch = d > r - 1 ? (x + i < c ? '(' : ')') : '#'; k = 'S'; }
      else if (j === hz - 2 && d < r) { ch = d > r - 1.1 ? (x + i < c ? '.' : '.') : '-'; k = d > r - 1.1 ? 'l' : 'S'; if (k === 'S') ch = '='; }
      else if (j === hz) ch = '=';
      else if (j === hz + 1 && !edge) ch = (i * 5) % 7 < 3 ? '~' : ' ';
      if (edge) ch = top ? '+' : '|'; else if (top) ch = '-';
      S.set(x + i, y + j, ch, k);
    }
  };
  const TEXT = ['--- -----', '------ --', '-- ------', '----- ---', '---- ----', '------', '--- ---- '];
  const page = (S, x, y, w, h, side) => {   // side 0: left, with a small sun; 1: right, with a red initial
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.set(x + i, y + j, ' ', 'P');
    for (let j = 1; j < h - 1; j++) S.line(x + 1, y + j, TEXT[(j + side * 3) % 7].slice(0, w - 2), 'P');
    if (w > 6) {
      if (side) S.line(x + 1, y + 1, '#', 'R').line(x + 2, y + 1, ' ', 'P');
      else { for (let i = 0; i < w; i++) S.set(x + i, y + 1, ' ', 'P').set(x + i, y + 2, ' ', 'P'); S.line(x + w / 2 - 1 | 0, y + 1, '()', 'O').line(x + 3, y + 2, '----', 'r'); }
    }
    for (let i = 0; i < w; i++) S.set(x + i, y + h - 1, '_', 'e');
  };
  const edges = (S, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.set(x + i, y + j, '|', 'e'); };
  const shade = (S, x, w) => S.line(x, 11, '='.repeat(w), 'z');
  const open = (S, y, h) => { page(S, 1, y, 10, h, 0); page(S, 12, y, 10, h, 1); for (let j = 0; j < h; j++) S.set(11, y + j, '|', 'c').set(0, y + j, '|', 'n').set(22, y + j, '|', 'n'); S.set(11, 11, 'V', 'R'); };
  const dust = (S, a, b) => S.line(a, 10, "'", 'p').line(b, 10, '`', 'p').line(a - 1, 11, '.', 'p').line(b + 1, 11, '.', 'p');
  const BOOK = [
    (S) => { shade(S, 6, 11); cover(S, 6, 3, 10, 8); edges(S, 16, 3, 1, 8); },
    (S) => { shade(S, 5, 13); cover(S, 5, 4, 12, 7); edges(S, 17, 4, 1, 7); },
    (S) => { shade(S, 8, 9); edges(S, 15, 2, 2, 8); cover(S, 7, 1, 9, 9); dust(S, 5, 18); },
    (S) => { shade(S, 9, 8); page(S, 9, 1, 9, 8, 1); edges(S, 18, 1, 1, 8); cover(S, 8, 0, 4, 9); },
    (S) => { shade(S, 7, 13); page(S, 10, 2, 10, 8, 1); edges(S, 20, 2, 1, 8); for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) S.set(5 + i, 1 + j, (i + j) % 2 ? '.' : ' ', 'G'); for (let j = 0; j < 8; j++) S.set(10, 2 + j, '/', 'c').set(12, 2 + j, '/', 'c'); },
    (S) => { shade(S, 1, 21); open(S, 4, 7); S.line(9, 3, '.-"-.', 'O'); dust(S, 0, 22); },
    (S) => { shade(S, 1, 21); S.line(10, 0, '\\|/', 'y').line(8, 1, '--(#)--', 'O').set(10, 1, '(', 'Q').set(11, 1, '#', 'Q').set(12, 1, ')', 'Q').line(9, 2, "' | `", 'y').line(5, 1, '+', 'w').line(17, 0, '+', 'w'); open(S, 3, 8); },
    (S) => { shade(S, 1, 21); S.line(9, 1, '. | .', 'y').line(10, 2, '(#)', 'Q'); open(S, 3, 8); },
    (S) => { shade(S, 7, 13); page(S, 11, 2, 9, 8, 1); edges(S, 20, 2, 1, 8); page(S, 5, 2, 5, 8, 0); for (let j = 0; j < 9; j++) S.set(10, 1 + j, '|', 'G'); },
    (S) => { shade(S, 7, 10); edges(S, 15, 2, 3, 8); cover(S, 8, 1, 7, 9); },
    (S) => { shade(S, 5, 13); cover(S, 5, 4, 12, 7); edges(S, 17, 4, 1, 7); dust(S, 3, 19); },
    (S) => { shade(S, 7, 9); cover(S, 6, 2, 10, 8); edges(S, 16, 2, 1, 8); }
  ];
  Sprites.add({
    book: { cell: [6, 10], frames: BOOK.map((f) => { const S = sheet(23, 12); f(S); return S.done(); }), ink: {
      u: ['#e98a6a', '#6e3554'], m: ['#e98a6a', '#8c4060'], n: ['#d96a5e', '#3a2147'], S: ['#f0561c', '#ffd36b'], l: ['#ffd36b', '#8c4060'],
      P: ['#8a7068', '#fff4e6'], e: ['#8a7068', '#e9e1d4'], c: ['#8a7068', '#c9b7a6'], R: ['#ffcf8a', '#c44a3a'], O: ['#ff8a2a'], r: ['#d96a5e', '#fff4e6'], Q: ['#f0561c', '#ffd36b'],
      G: ['#b8693a', '#ffcf8a'], y: ['#ffd36b'], w: ['#fff4e6'], z: SH, p: ['#c9b7a6'] } }
  });

  /* ---------- travelling: a folded map, a route drawing itself to a red X ---------- */
  const ROUTE = [[3, 7, "'"], [3, 6, '|'], [4, 5, '/'], [5, 4, '.'], [6, 4, '-'], [8, 4, '-'], [9, 5, '`'], [10, 5, '-'], [11, 6, '`'], [12, 6, '-'], [13, 6, '-'], [15, 5, '.'], [16, 4, "'"]];
  const travel = times(6, (f) => {
    const S = sheet(21, 12), hi = (x) => (x >= 4 && x <= 10) || x >= 18;
    S.line(1, 11, '='.repeat(19), 'z');
    for (let x = 1; x < 21; x++) for (let j = 0; j < 10; j++) {
      const y = j + (hi(x) ? 0 : 1), k = x < 8 ? 'P' : x < 15 ? 'q' : 'P';
      S.set(x, y, j === 0 ? '-' : j === 9 ? '_' : x === 7 || x === 14 ? '|' : ' ', k);
    }
    S.put(3, 1, [' &@ ', '(@&)'], [' tt ', 'ettt'.replace('e', 't')]);
    S.put(14, 7, [' .--. ', '(~~~~)'], [' wwww ', 'wWWWWw']);
    S.line(2, 8, '[]', 'n');
    ROUTE.slice(0, [3, 6, 9, 12, 13, 13][f]).forEach(([x, y, ch]) => S.set(x, y, ch, x > 7 && x < 15 ? 'D' : 'd'));
    if (f === 4) S.put(15, 1, ['\\ /', ' X ', '/ \\'], ['XXX', 'XXX', 'XXX']);
    else S.put(15, 1, ['\\ /', ' X ', '/ \\'], ['d d', ' d ', 'd d']);
    return S.done();
  });
  Sprites.add({
    travel: { cell: [6, 10], frames: travel, ink: {
      P: ['#c9b7a6', '#fff4e6'], q: ['#b09a88', '#e2d8c8'], t: ['#3f6e34', '#a8c44e'], w: ['#4a68b0', '#b8d6ee'], W: ['#2f3f86', '#7d9ed1'], n: ['#fff4e6', '#2f3f86'],
      d: ['#c4321f', '#fff4e6'], D: ['#c4321f', '#e2d8c8'], X: ['#fff4e6', '#f0561c'], y: ['#ffd36b'], z: SH } }
  });

  /* ---------- coding: a laptop, typing, a </> rising off it ---------- */
  const coding = times(6, (f) => {
    const S = sheet(21, 12);
    S.line(1, 11, '='.repeat(19), 'z');
    S.put(3, 0, [
      '.-------------.',
      '|             |', '|             |', '|             |', '|             |', '|             |', '|             |', '|             |',
      "'-------------'"
    ], [
      'fffffffffffffff',
      'fsssssssssssssf', 'fsssssssssssssf', 'fsssssssssssssf', 'fsssssssssssssf', 'fsssssssssssssf', 'fsssssssssssssf', 'fsssssssssssssf',
      'fffffffffffffff'
    ]);
    S.line(5, 1, '=====', 'p').line(11, 1, '{', 'w').line(5, 2, '===', 'b').line(9, 2, '();', 'w').line(7, 3, '========', 'g').line(7, 4, '=====', 'y').line(9, 5, '======;', 'b');
    const n = [1, 2, 3, 4, 5, 5][f];
    S.line(7, 6, '====='.slice(0, n), 'p'); if (f !== 1 && f !== 3) S.set(7 + n, 6, ' ', 'C');
    S.line(5, 7, '}', 'w');
    S.put(0, 9, [' /:::::::::::::::::\\ ', '/______[_____]______\\'], [' kkkkkkkkkkkkkkkkkkk ', 'KKKKKKKKKKKKKKKKKKKKK']);
    if (f) S.line(18, [0, 4, 3, 2, 1, 0][f], '</>', f === 5 ? 'T' : 't');
    return S.done();
  });
  Sprites.add({
    coding: { cell: [6, 10], frames: coding, ink: {
      f: ['#7a7a96', '#2e2a40'], s: ['#4a4a66', '#1c1736'], p: ['#f58bbd', '#1c1736'], b: ['#7d9ed1', '#1c1736'], g: ['#a8c44e', '#1c1736'], y: ['#ffd36b', '#1c1736'], w: ['#fff4e6', '#1c1736'],
      C: ['#fff4e6', '#fff4e6'], k: ['#4a4a66', '#b4b0c8'], K: ['#d6d2e4', '#7a7a96'], t: ['#ff8a2a'], T: ['#ffcf8a'], z: SH } }
  });

  /* ---------- geography: a cloth flag on its pole, one country after another ---------- */
  const flags = (() => {
    const ink = { z: SH, w: ['#ffe9b0', '#8a4a2e'], k: ['#ffcf8a', '#b8693a'], o: ['#fff4e6', '#ff8a2a'], O: ['#ff8a2a'] }, seen = {}; let next = 0;
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
    const key = (c, p) => { const id = c + p; if (!seen[id]) { seen[id] = String.fromCharCode(0x100 + next++); ink[seen[id]] = p ? [c, p] : [c]; } return seen[id]; };
    const red = '#d0312d', white = '#fff4e6', green = '#1f8a4a', navy = '#1c2f6e', blue = '#1f4fa0', gold = '#ffcc33', W = 19, H = 7;
    const third = (a, b, c) => (x) => (x < 6 ? a : x < 13 ? b : c), rows = (a, b, c) => (x, y) => (y < 2 ? a : y < 5 ? b : c);
    const art = (at, list, base) => (x, y) => { const r = list[y - at[1]], ch = r && r[x - at[0]]; return ch && ch !== ' ' ? [base[1], ch, base[2]] : null; };
    // each country: the cloth's colour at x, y, and what is printed on it: [paper, character, its colour]
    const N = [
      { c: (x) => (x < 5 || x > 13 ? red : white), e: (x, y) => { const r = ['', '    ^    ', ' \\/###\\/ ', ' <#####> ', '  \\###/  ', '    |    '][y], ch = r && r[x - 5]; return ch && ch !== ' ' ? (ch === '#' ? [red, '#', '#ff8a7a'] : [white, ch, red]) : null; } },
      { c: () => white, e: (x, y) => { const r = ['', '  .-.  ', ' /###\\ ', '(#####)', ' \\###/ ', "  '-'  "][y], ch = r && r[x - 6]; return ch && ch !== ' ' ? (ch === '#' ? [red, '#', '#ff8a7a'] : [white, ch, red]) : null; } },
      { c: rows('#ff9933', white, green), e: art([7, 2], ['.-|-.', '(-*-)', "'-|-'"], [0, white, navy]) },
      { c: (x, y) => (Math.abs(x - 9) / 8 + Math.abs(y - 3) / 3 <= 1.02 ? (Math.abs(x - 9) <= [0, 0, 1, 2, 1, 0, 0][y] ? '#203f8f' : '#fedf3a') : '#1f9a4a'), e: art([7, 3], ['~~--~'], [0, '#203f8f', white]) },
      { c: third('#1f9a4a', white, red) },
      { c: rows('#2a2224', red, gold) },
      { c: (x, y) => (x === 5 || x === 6 || y === 3 ? '#fecc02' : '#1f63a8') },
      { c: third(blue, white, red) }
    ];
    const lum = (h) => { const [r, g, b] = hex(h); return r * .3 + g * .6 + b * .1; };
    const frames = [];
    for (const n of N) for (let q = 0; q < 4; q++) {
      const S = sheet(21, 12), a = (x) => (x * 2 * Math.PI) / 13 - q * Math.PI / 2, up = (x) => (x < 2 ? 0 : Math.sin(a(x)) > 0 ? 1 : 0);
      S.line(0, 11, '====', 'z');
      for (let y = 2; y < 11; y++) S.set(1, y, '|', 'k'); S.set(1, 1, 'o', 'w');
      for (let x = 0; x < W; x++) {
        const d = up(x), s = Math.cos(a(x)), lit = s > .5 ? 1 : s < -.5 ? -1 : 0, ch = lit > 0 ? '/' : lit < 0 ? '\\' : '-';
        for (let y = 0; y < H; y++) {
          const e = n.e && n.e(x, y), c0 = e ? e[0] : n.c(x, y), c = lit < 0 ? mix(c0, '#3a1c3a', .2) : lit > 0 ? mix(c0, '#fff4e6', .1) : c0;
          S.set(2 + x, 3 - d + y, e ? e[1] : ch, key(e ? e[2] : lum(c) > 150 ? mix(c, '#6e3554', .3) : mix(c, '#fff4e6', .32), c));
        }
      }
      S.put(17, 0, ['(?)'], ['ooo']);
      frames.push(S.done());
    }
    return { cell: [6, 10], ink, frames };
  })();
  Sprites.add({ flags });

  /* ---------- investing: candles climbing across a screen, coins beside it ---------- */
  const chart = times(8, (f) => {
    const S = sheet(21, 12), fall = f >= 4 ? 1 : 0;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 18; x++) { const e = y === 0 || y === 8, s = x === 0 || x === 17; S.set(x, y, e && s ? '+' : e ? '-' : s ? '|' : x + y * 2 < 9 && x + y * 2 > 4 ? '/' : y % 2 ? ' ' : '.', e || s ? (y === 8 ? 'F' : 'f') : x + y * 2 < 9 && x + y * 2 > 4 ? 'h' : 's'); }
    //        body top, height, wick above, wick below, up or down (rows above the base of its group of four)
    const C = [[0, 1, 1, 0, 1], [1, 2, 0, 1, 1], [1, 1, 1, 0, 0], [2, 2, 1, 0, 1]], on = (x, y, ch, k) => { if (x > 0 && x < 17 && y > 0 && y < 8) S.set(x, y, ch, k); };
    for (let i = -8; i < 6; i++) {
      const g = Math.floor(i / 4), [top, h, a, b, u] = C[((i % 4) + 4) % 4], x = 12 + 2 * i - f, y = 3 - top - 2 * g + fall;
      for (let j = 0; j < h; j++) on(x, y + j, u ? '#' : '=', u ? 'g' : 'r');
      if (a) on(x, y - 1, '|', u ? 'G' : 'R'); if (b) on(x, y + h, '|', u ? 'G' : 'R');
    }
    S.put(5, 9, ['[|||||]', '/=======\\'], ['kkkkkkk', 'KKKKKKKKK'].map((r) => r)).put(4, 10, ['/=======\\'], ['KKKKKKKKK']);
    S.put(13, 9, ['(======)', '(======)', '(======)'], ['cCCCCCCd', 'cCCCCCCd', 'cCCCCCCd']);
    S.put(16, 6, ['.---.', '|(O)|', "'---'"], ['cCCCd', 'cCOCd', 'cCCCd']);
    if (f === 2 || f === 6) S.set(f === 2 ? 17 : 19, f === 2 ? 6 : 8, '*', 'w');
    return S.done();
  });
  Sprites.add({
    chart: { cell: [6, 10], frames: chart, ink: {
      f: ['#e9e1d4', '#7a7a96'], F: ['#b4b0c8', '#4a4a66'], s: ['#3a4a86', '#1e1c48'], h: ['#7d9ed1', '#2f3f86'], g: ['#1f2e26', '#a8c44e'], G: ['#a8c44e', '#1e1c48'], r: ['#5a1a18', '#e98a6a'], R: ['#e98a6a', '#1e1c48'],
      k: ['#b4b0c8', '#4a4a66'], K: ['#e9e1d4', '#7a7a96'], c: ['#7a5224', '#ffe9b0'], C: ['#7a5224', '#e8c060'], d: ['#ffe9b0', '#b88a34'], O: ['#7a5224', '#ffe9b0'], w: ['#fff4e6', '#e8c060'] } }
  });

  /* ---------- Say hi ---------- */
  Sprites.add({
    scroll: { cell: [4.5, 7.5], ink: { a: ['#ffe9b0', '#b8693a'], b: ['#d9a066', '#8a4a2e'], p: ['#8a7068', '#fff4e6'], s: ['#ffcf8a', '#c44a3a'] },
      frames: [[['(=====)', ' |---| ', ' |--@| ', '(=====)'], ['aaaaaaa', ' ppppp ', ' pppsp ', 'bbbbbbb']]] },
    stamp: { cell: [6, 10], ink: {
      e: ['#4a2348', '#fff4e6'], a: ['#ffe9b0', '#e98a6a'], b: ['#fff4e6', '#f2b06b'], c: ['#f0561c', '#ffe9b0'], C: ['#d96a5e', '#ffcf8a'], w: ['#ffcf8a', '#2f3f86'], W: ['#7d9ed1', '#2f3f86'], m: ['#a8587a'], M: ['#6e3554', '#fff4e6'] },
      frames: [[[
        '     """""""""',
        " .-\"\"-.  --  '",
        '/ .--. \\.--.  ',
        '|( == )|####) ',
        "\\ '--' /~==~~'",
        " '-..-'......."
      ], [
        '     eeeeeeeee',
        ' mmmmMMaaaaaae',
        'm mmmmMMbbbbbe',
        'mm mm mMcccCCe',
        'm mmmmMMwwwWWe',
        ' mmmmMMeeeeeee'
      ]]] },
    seal: { cell: [4.5, 7.5], ink: { l: ['#ffb08a', '#f0561c'], L: ['#f0561c'], r: ['#7a231c', '#c44a3a'], e: ['#ff9a6a', '#c44a3a'], d: ['#e07a5a', '#9a3226'], D: ['#9a3226'], s: ['#ffcf8a', '#7a231c'], k: ['#ffb08a'] },
      frames: [
        [[' /.--.\\ ', '/ \\||/ \\', '|-(@@)-|', '\\ /||\\ /', " \\`--'/ "], [' LlleeD ', 'lrrrrrrd', 'lrrssrrd', 'errrrrrd', ' DddddD ']],
        [[' /.-    ', '/ \\| -.\\', '|-(  /\\|', '\\ /| @)-', "  `-  |/"], [' Lll    ', 'lrrr eed', 'lrr  rrd', 'errr srd', '  dd  dd']]
      ] }
  });

  /* the paper plane, its trail drifting back as it flies on */
  const paperPlane = times(6, (f) => {
    const S = sheet(16, 7), d = f > 1 && f < 5 ? 0 : 1;
    for (let x = 0; x < 6; x++) { const p = (x + f) % 6; if (p % 3 !== 2) S.set(x, 6 - (x > 3 ? 1 : 0), x < 2 ? '.' : x < 4 ? '-' : "'", x > 3 ? 'o' : 'r'); }
    S.put(1, d - 0, [
      '           _,-7',
      '       _,-"  / ',
      "   _,-\"    ,/, ",
      '<""____,-"/::/ ',
      '    `\\\\ /::/   ',
      '      `|:/     '
    ], [
      '           wwpp',
      '       wwppppq ',
      '   wwppppppqqs ',
      'wpppppppqqsss  ',
      '    kksssss    ',
      '      kksq     '
    ]);
    return S.done();
  });
  Sprites.add({
    'paper-plane': { cell: [6, 10], frames: paperPlane, ink: { w: ['#fff4e6'], p: ['#b09a88', '#fff4e6'], q: ['#8a7068', '#e9e1d4'], s: ['#6d5a54', '#c9b7a6'], k: ['#e9e1d4', '#8a7068'], o: ['#ffab3f'], r: ['#e98a6a'] } }
  });

  /* the bottle after the cork came out: a rolled letter showing at its mouth, a glint sliding along the glass */
  const bottleOpen = times(3, (f) => {
    const S = sheet(18, 5);
    S.put(0, 0, [
      ' .--------.       ',
      '/         `-.     ',
      '|           __].  ',
      '\\         .-\'     ',
      ' \'--------\'   [#] '
    ], [
      ' eaaaaaaaae       ',
      'ahhhhhhhhhhee     ',
      'ahhhhhhhhhhHHHm   ',
      'addddddddddee     ',
      ' edddddddde   CCC '
    ]);
    S.line(2, 1, '~~~', 'i'); S.line([3, 6, 9][f], 1, f ? '//' : "''", 'w'); S.line(15, 2, '==@', 'p').set(14, 2, ']', 'm');
    return S.done();
  });
  Sprites.add({
    'bottle-open': { cell: [6, 10], frames: bottleOpen, ink: { e: ['#3f9a8c'], a: ['#a8e0c4', '#1f5a62'], h: ['#5fb8a0', '#2f8a84'], i: ['#a8e0c4', '#2f8a84'], H: ['#a8e0c4', '#1f5a62'], d: ['#5fb8a0', '#1f5a62'], m: ['#eaf4f4', '#173a44'], w: ['#ffffff', '#5fb8a0'], p: ['#a8794a', '#fff4e6'], C: ['#ffcf8a', '#8a4a2e'] } }
  });

  /* a chalk arrow with a loop in it, curling down to the right */
  const arrow = times(4, (f) => {
    const n = f === 2 ? 1 : 0, S = sheet(15, 8), w = f & 1;
    S.line(2, 0, w ? '_.~X~._' : '_.-X-._', 'a').line(0, 1, "-'  / \\  `.", 'a').line(3, 2, '(   )   \\', 'a').line(3, 3, w ? "`-~-'" : "`-.-'", 'a');
    S.line(11, 3, n ? '\\' : '|', 'a').line(11 + n, 4, '|', 'a').line(11 + n, 5, '|', 'a').line(9 + n, 6, '\\###/', 'a').line(10 + n, 6, '###', 'h').line(10 + n, 7, '\\#/', 'a').line(11 + n, 7, '#', 'h');
    return S.done();
  });
  Sprites.add({ arrow: { cell: [6, 10], frames: arrow, ink: { a: ['#fff4e6', '#2a1018'], h: ['#d8c4b0', '#fff4e6'] } } });

  /* the sound mark: a small wave that runs while sound is on, and lies flat with a slash when it is off */
  const LEVEL = ['_', '.', '-', "'"];
  const wavebar = times(4, (f) => {
    const S = sheet(7, 4);
    for (let x = 0; x < 7; x++) { const v = Math.round((Math.sin((x - f * 2) * Math.PI / 4) * .5 + .5) * 7); S.set(x, 2 - (v >> 2), LEVEL[v & 3], 'a'); }
    return S.done();
  });
  Sprites.add({
    wavebar: { cell: [4.5, 7.5], frames: wavebar, ink: { a: ['#ffd36b'] } },
    'wavebar-off': { cell: [4.5, 7.5], ink: { a: ['#c9b7a6'], s: ['#fff4e6'] }, frames: [[['     / ', '--- /--', '   /   ', '  /    '], ['     s ', 'aaa saa', '   s   ', '  s    ']]] }
  });
})();
