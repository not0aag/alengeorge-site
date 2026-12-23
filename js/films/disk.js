/* Two snapshots of one disk, Monday and Friday. Every chunk of every file is matched across them,
   so the change comes apart into kept, moved, freed and new. */
(() => {
  const dur = 9.5, INK = '#1e0e0d', PALE = '#ffe9b0', CREAM = '#fff4e6', GOLD = '#ffab3f', SUN = '#ffd36b', ROSE = '#cf8f98', WINE = '#6e3554', PLUM = '#4b2a52', PANEL = '#24101e';
  const clamp = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, p) => a + (b - a) * p, hash = (n) => { n = Math.sin(n * 127.1 + 11.7) * 43758.5; return n - Math.floor(n); };

  /* ---------- lettering five rows high: # is solid, the slants round the corners ---------- */
  const BIG = {
    0: ['/###\\', '## ##', '## ##', '## ##', '\\###/'], 1: ['/## ', ' ## ', ' ## ', ' ## ', '####'], 2: ['####\\', '   ##', '/###/', '##   ', '#####'],
    3: ['####\\', '   ##', ' ####', '   ##', '####/'], 4: ['## ##', '## ##', '#####', '   ##', '   ##'], 5: ['#####', '##   ', '####\\', '   ##', '####/'],
    6: ['/###/', '##   ', '####\\', '## ##', '\\###/'], 7: ['#####', '   ##', '  ##/', ' ##/ ', ' ##  '], 8: ['/###\\', '## ##', '>###<', '## ##', '\\###/'],
    9: ['/###\\', '## ##', '\\####', '   ##', '/###/'], '+': ['   ', ' # ', '###', ' # ', '   '], '-': ['   ', '   ', '###', '   ', '   ']
  };
  const wide = (s) => { let n = -1; for (const c of s) n += BIG[c][0].length + 1; return n; };
  function big(K, x, y, s, col, dark) {
    for (const c of s) { const g = BIG[c]; for (let r = 0; r < 5; r++) for (let i = 0; i < g[r].length; i++) { const q = g[r][i]; if (q === '#') K.put(x + i, y + r, '#', dark, col); else if (q !== ' ') K.put(x + i, y + r, q, col); } x += g[0].length + 1; }
  }

  /* ---------- the wall behind, the caption, the step marks ---------- */
  const wall = []; for (let r = 0; r < 45; r++) { const p = Math.min(1, r / 38), a = [44, 20, 36], b = [30, 14, 13]; wall.push(a.map((v, i) => v + (b[i] - v) * p)); }
  function back(K) { for (let r = 0; r < 45; r++) for (let c = 0; c < 90; c++) { const h = hash(c + r * 90); K.put(c, r, h > .93 ? '.' : h > .9 ? "'" : ' ', '#4a2638', wall[r]); } }
  function panel(K, x, y, w, h, edge) { K.fill(x, y, w, h, ' ', edge, PANEL); for (let c = x + 1; c < x + w - 1; c++) { K.put(c, y, '-', edge); K.put(c, y + h - 1, '-', edge); } for (let r = y + 1; r < y + h - 1; r++) { K.put(x, r, '|', edge); K.put(x + w - 1, r, '|', edge); } K.put(x, y, '.', edge); K.put(x + w - 1, y, '.', edge); K.put(x, y + h - 1, "'", edge); K.put(x + w - 1, y + h - 1, "'", edge); }
  function bar(K, cap, step) {
    K.fill(0, 40, 90, 5, ' ', INK, INK); K.fill(0, 40, 90, 1, '=', WINE, INK); K.text(3, 42, cap, CREAM);
    for (let i = 0, x = 78; i < 3; i++) { if (i === step) { K.text(x, 42, '[=]', '#8a4a1e', GOLD); x += 5; } else { K.put(x, 42, 'o', i < step ? ROSE : '#7a4a80'); x += 3; } }
  }
  const mid = (K, x, y, s, col, paper) => K.text(Math.round(x - s.length / 2), y, s, col, paper);

  /* ---------- the chunks: k kept, m moved to backup, f freed, n new ---------- */
  const NAMES = ['photos', 'games', 'downloads', 'backup'], MON = ['kkmkkkmkkmkkmk', 'kffmkffkfkfmfkf', 'fkfmfkfmfkf', ''], NEW = [5, 9, 4, 0], FRI = ['', '', '', ''], LINKS = [];
  const KIND = {   // two characters, their colour, the paper, a deeper shade for lettering
    u: ['[]', '#8a6494', '#4c3254'], k: ['[]', '#a8854e', PALE, '#d9b878'], m: ['[]', '#9a5410', GOLD, '#c87a1e'], f: ['><', '#f0a0ac', '#7a2c44'], n: ['++', '#7a2018', '#e8705e', '#b84a3a'], '*': ['**', '#a86a10', '#fff0b0']
  };
  MON.forEach((row, f) => { for (let i = 0; i < row.length; i++) { const k = row[i]; if (k === 'k') { LINKS.push({ k, f, i, tf: f, ti: FRI[f].length }); FRI[f] += 'k'; } if (k === 'm') { LINKS.push({ k, f, i, tf: 3, ti: FRI[3].length }); FRI[3] += 'm'; } } });
  NEW.forEach((n, f) => { FRI[f] += 'n'.repeat(n); });
  const KEEP = 2.3, MOVE = 4.1, FREE = 5.1, FRESH = 5.7, FLY = .45, TOTAL = { k: 18, m: 8, f: 14, n: 18 };
  for (const k of 'km') { const ks = LINKS.filter((l) => l.k === k), [a, b] = k === 'k' ? [KEEP, 4] : [MOVE, 5]; ks.forEach((l, i) => { l.t = a + (b - a - FLY) * i / (ks.length - 1); }); }
  const leave = {}, land = {}; for (const l of LINKS) { leave[l.f * 20 + l.i] = l.t; land[l.tf * 20 + l.ti] = l.t + FLY; }
  // eight chunks to a line, two lines to a folder
  const MX = 1, FX = 53, px = (x, i) => x + 10 + (i % 8) * 3, py = (f, i) => 10 + f * 5 + (i >> 3) * 2;
  function chunk(K, x, y, k) { const q = KIND[k]; x = Math.round(x); y = Math.round(y); K.put(x, y, q[0][0], q[1], q[2]); K.put(x + 1, y, q[0][1], q[1], q[2]); }
  const TAB = '/--\\   ', FRONT = ['|_____|', '|=====|'];
  function folder(K, x, y) { for (let i = 0; i < 7; i++) { if (i < 4) K.put(x + i, y, TAB[i], i % 3 ? '#8a4a16' : '#d97a24', i % 3 ? '#d97a24' : null); K.put(x + i, y + 1, FRONT[0][i], '#d98420', SUN); K.put(x + i, y + 2, FRONT[1][i], '#c4701a', GOLD); } }

  function scene(K, t) {
    back(K);
    for (const [x, day, gb, col, dark] of [[MX, 'Monday', 40, '#c06a80', '#93465c'], [FX, 'Friday', 44, '#f08a5d', '#c45f34']]) {
      panel(K, x, 0, 36, 30, PLUM); K.text(x + 3, 2, day, CREAM); K.text(x + 3, 4, 'gigs', ROSE); big(K, x + 22, 1, String(gb), col, dark);
      K.fill(x + 3, 6, 30, 1, '.', '#5a3a4a', '#140808'); K.fill(x + 3, 6, gb / 2, 1, '=', dark, col); K.put(x + 2, 6, '[', ROSE); K.put(x + 33, 6, ']', ROSE);
      NAMES.forEach((s, f) => { folder(K, x + 2, 10 + f * 5); K.text(x + 10, 9 + f * 5, s, ROSE); });
    }
    big(K, 40, 9, '+4', SUN, '#d9962a'); mid(K, 45, 15, 'gigs?', SUN);
    // Monday, then Friday
    let seen = 0;
    MON.forEach((row, f) => { for (let i = 0; i < row.length; i++) { const k = row[i], at = k === 'f' ? FREE + (seen % 9) / 9 * .5 : leave[f * 20 + i]; seen++; chunk(K, px(MX, i), py(f, i), t >= at ? k : 'u'); } });
    FRI.forEach((row, f) => { for (let i = 0; i < row.length; i++) { const k = row[i], at = k === 'n' ? FRESH + ((i % 12) / 12 + f * .02) * .8 : land[f * 20 + i]; chunk(K, px(FX, i), py(f, i), t < at ? 'u' : k === 'n' && t < at + .2 ? '*' : k); } });
    // chunks on their way across
    for (const l of LINKS) {
      const p = (t - l.t) / FLY; if (p <= 0 || p >= 1) continue; const e = p * p * (3 - 2 * p), hop = l.k === 'm' ? 3.6 : 1.8;
      for (let g = 2; g >= 0; g--) { const q = e - g * .05; if (q < 0) continue; const x = lerp(px(MX, l.i), px(FX, l.ti), q), y = lerp(py(l.f, l.i), py(l.tf, l.ti), q) - Math.sin(q * Math.PI) * hop; if (g) K.put(x, y, g > 1 ? '.' : '-', KIND[l.k][2]); else chunk(K, x, y, l.k); }
    }
    // the four answers
    [['kept', 'k', KEEP], ['moved', 'm', MOVE], ['freed', 'f', FREE], ['new', 'n', FRESH]].forEach(([s, k, t0], j) => {
      const x = 1 + j * 22.33 | 0, a = t - t0; if (a <= 0) return; const q = KIND[k], col = k === 'f' ? '#c4566e' : q[2];
      panel(K, x, 32, 21, 7, col); K.text(x + 2, 32, ' '.repeat(s.length + 5), INK, PANEL); chunk(K, x + 3, 32, k); K.text(x + 6, 32, s, CREAM); K.text(x + 13, 38, ' gigs ', ROSE, PANEL);
      const n = (k === 'f' ? '-' : k === 'n' ? '+' : '') + Math.round(TOTAL[k] * clamp(a / 1.2)); big(K, Math.round(x + 10.5 - wide(n) / 2), 33, n, col, k === 'f' ? '#96384e' : q[3]);
    });
    if (t < 2.2) bar(K, 'The disk grew 4 gigs, but what changed?', 0); else if (t < 6.6) bar(K, 'It matches every chunk across two snapshots.', 1); else bar(K, 'Kept, moved, freed or new: now you know.', 2);
  }

  /* ---------- the last half second scatters back into the first moment ---------- */
  let f0 = null, b0 = null;
  function draw(K, t) {
    const p = (t - dur + .45) / .45; if (p <= 0) return scene(K, t); scene(K, 0); const f = K.G.fg(), b = K.G.bg(); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(b.length); } f0.set(f); b0.set(b); if (p >= 1) return;
    scene(K, t); for (let i = 0; i < f.length; i += 4) if (hash(i * .37 + 5) < p) for (let j = i; j < i + 4; j++) { f[j] = f0[j]; b[j] = b0[j]; }
  }
  Films.disk = { dur, still: 8, draw };
})();
