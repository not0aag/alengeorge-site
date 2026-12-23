/* Two plans that both say 10:44 on paper. Each one is ridden over and over with delays:
   the tight change is made 60% of the time, the plan with room to spare every time. */
(() => {
  const dur = 10, INK = '#1e0e0d', PALE = '#ffe9b0', CREAM = '#fff4e6', GOLD = '#ffab3f', SUN = '#ffd36b', ROSE = '#cf8f98', WINE = '#6e3554', PLUM = '#4b2a52', PANEL = '#24101e';
  const clamp = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, p) => a + (b - a) * p, hash = (n) => { n = Math.sin(n * 127.1 + 11.7) * 43758.5; return n - Math.floor(n); };

  /* ---------- lettering five rows high: # is solid, the slants round the corners ---------- */
  const BIG = {
    0: ['/###\\', '## ##', '## ##', '## ##', '\\###/'], 1: ['/## ', ' ## ', ' ## ', ' ## ', '####'], 2: ['####\\', '   ##', '/###/', '##   ', '#####'],
    3: ['####\\', '   ##', ' ####', '   ##', '####/'], 4: ['## ##', '## ##', '#####', '   ##', '   ##'], 5: ['#####', '##   ', '####\\', '   ##', '####/'],
    6: ['/###/', '##   ', '####\\', '## ##', '\\###/'], 7: ['#####', '   ##', '  ##/', ' ##/ ', ' ##  '], 8: ['/###\\', '## ##', '>###<', '## ##', '\\###/'],
    9: ['/###\\', '## ##', '\\####', '   ##', '/###/'], '%': ['##   #/', '##  #/ ', '   #/  ', '  #/ ##', ' #/  ##'], '-': ['     ', '     ', '#####', '     ', '     ']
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

  /* ---------- the buses, eleven characters long ---------- */
  function bus(K, x, y, col, dark, rider) {
    x = Math.round(x); const p = (i, r, s, ink, paper) => { if (x + i > 1 && x + i < 58) K.put(x + i, y + r, s, ink, paper); };
    p(0, 0, '/', col); for (let i = 1; i < 10; i++) p(i, 0, '=', dark, col); p(10, 0, '\\', col);
    p(0, 1, '|', dark, col); p(10, 1, '|', dark, col);
    for (let w = 0; w < 3; w++) { const on = rider && w === 1; p(1 + w * 3, 1, '[', on ? dark : col, on ? CREAM : '#2a1426'); p(2 + w * 3, 1, on ? '@' : '-', on ? '#5a2a3a' : '#5a3a56', on ? CREAM : '#2a1426'); p(3 + w * 3, 1, ']', on ? dark : col, on ? CREAM : '#2a1426'); }
    p(0, 2, '|', dark, col); for (let i = 1; i < 10; i++) p(i, 2, i > 7 ? '#' : '-', dark, col); p(10, 2, '*', CREAM, col);
    for (let i = 0; i < 11; i++) { const s = "'(o)---(o)'"[i], tyre = s === '(' || s === 'o' || s === ')'; p(i, 3, s, s === 'o' ? PALE : tyre ? '#a08a94' : dark, tyre ? '#140808' : null); }
  }

  /* ---------- the rides ---------- */
  const DUR = [1.4, 1, .7, .5, .36, .28, .22, .18], DELAY = [.5, 2.7, 1, .3, 3.4, 1.2, 2.2, .8, 1.4, 4, .6, 1.9, .9, 2.5, .4, 1.1]; while (DUR.length < 30) DUR.push(.2);
  const START = 2.4, RT = [START]; for (const d of DUR) RT.push(RT[RT.length - 1] + d);
  const rides = (t) => { if (t < START) return 0; let k = 0; while (k < 8 && RT[k + 1] <= t) k++; return k < 8 ? k : Math.min(2000, Math.round(8 + Math.pow(clamp((t - RT[8]) / (8.2 - RT[8])), 1.5) * 1992)); };
  const PLANS = [{ y: 0, name: 'Tight plan: 1.6 min to change buses', slack: 1.6, dep: .56, col: '#f08a5d', dark: '#c45f34', deep: '#7a3018' }, { y: 13, name: 'Safe plan: walk, then 10 min to spare', slack: 10, dep: .82, col: '#a8a0e0', dark: '#7a72c0', deep: '#443e84' }];
  const STOPS = [[7, 'start', PALE], [29, 'change', SUN], [53, 'there', PALE]];
  const BINS = [[[45, .15], [46, .2], [47, .13], [48, .07], [49, .03], [50, .02], [78, .08], [79, .14], [80, .1], [81, .06], [82, .02]], [[45, .12], [46, .25], [47, .28], [48, .18], [49, .1], [50, .05], [51, .02]]];

  function scene(K, t) {
    back(K); const n = rides(t); let k = -1; for (let i = 0; i < DUR.length; i++) if (t >= RT[i] && t < RT[i + 1]) k = i;
    PLANS.forEach((P, pi) => {
      const y = P.y; panel(K, 0, y, 90, 13, PLUM); K.text(3, y + 1, P.name, P.col);
      // the road and its three stops
      K.fill(2, y + 10, 56, 1, '=', '#7a5366', '#2e1826');
      for (const [x, s, c] of STOPS) { for (let r = 5; r < 10; r++) K.put(x, y + r, '|', '#a88494'); K.text(x - 1, y + 4, '[=]', '#6a3a2a', c); mid(K, x + .5, y + 11, s, ROSE); }
      if (k >= 0) {
        const p = (t - RT[k]) / DUR[k], d = DELAY[k % 16], arr = .4 + d * .06, made = pi === 1 || d < P.slack, slow = DUR[k] > .3;
        if (!made && p > P.dep) { K.text(30, y + 7, ' o ', '#f2c6a0'); K.text(30, y + 8, '/#\\', CREAM); K.text(30, y + 9, '/ \\', CREAM); }
        bus(K, p < arr ? lerp(2, 17, p / arr) : 17, y + 6, '#9a5266', '#4e2030', p < arr || !made && p < P.dep);
        bus(K, p < P.dep ? 31 : lerp(31, 62, (p - P.dep) / (1 - P.dep)), y + 6, P.col, P.deep, made && p >= arr);
        if (slow) { K.text(10, y + 3, d.toFixed(1) + ' min late', PALE); if (p > P.dep) K.text(32, y + 3, made ? ' made it ' : ' missed it! ', '#1e0e0d', made ? '#8fd18a' : '#e8705e'); }
      } else { bus(K, 2, y + 6, '#9a5266', '#4e2030', true); bus(K, 31, y + 6, P.col, P.deep, false); }
      // how often the change was made
      for (let r = 2; r < 11; r++) K.put(59, y + r, '|', PLUM);
      let m = 0; if (n <= 8) { for (let i = 0; i < n; i++) if (pi || DELAY[i] < P.slack) m++; } else m = pi ? n : Math.round(n * .6);
      const s = n ? Math.round(100 * m / n) + '%' : '-';
      mid(K, 74.5, y + 2, 'change made', ROSE); big(K, Math.round(74.5 - wide(s) / 2), y + 4, s, P.col, P.dark); mid(K, 74.5, y + 10, `of ${n > 999 ? (n / 1000 | 0) + ',' + String(n % 1000).padStart(3, '0') : n} rides`, PALE);
    });
    // when you get there: one pair of columns for every minute
    const at = (m) => 5 + (m - 44) * 2, full = n / 2000;
    K.fill(3, 38, 84, 1, '-', '#8a4a68');
    for (const [m, s] of [[44, '10:44'], [60, '11:00']]) { K.put(at(m), 38, '+', ROSE); K.text(at(m) - 2, 39, s, ROSE); }
    for (let r = 28; r < 38; r++) K.put(at(44), r, ':', SUN); K.text(at(44) - 1, 27, '/\\ on paper', SUN); K.text(69, 27, 'when you get there', PALE);
    BINS.forEach((dd, pi) => { const P = PLANS[pi]; for (const [m, f] of dd) {
      const h = Math.max(f * 34 * full, n > 0 && f > .1 ? .35 : 0), whole = Math.floor(h), rest = h - whole, x = at(m) + pi;
      for (let i = 0; i < whole; i++) K.put(x, 37 - i, pi ? 'H' : '#', P.deep, P.col); if (rest > .15) K.put(x, 37 - whole, rest < .5 ? '_' : rest < .8 ? '=' : '#', P.col); } });
    const a = clamp((full - .4) * 3); if (a > 0) K.text(56, 31, 'missed: next bus in half an hour', '#f08a5d', null, a);
    if (t < START) bar(K, 'Two plans, both say 10:44 on paper.', 0); else if (t < 7) bar(K, 'It rides each one 2,000 times, with delays.', 1); else bar(K, 'The tight change works only 60% of the time.', 2);
  }

  /* ---------- the last half second scatters back into the first moment ---------- */
  let f0 = null, b0 = null;
  function draw(K, t) {
    const p = (t - dur + .45) / .45; if (p <= 0) return scene(K, t); scene(K, 0); const f = K.G.fg(), b = K.G.bg(); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(b.length); } f0.set(f); b0.set(b); if (p >= 1) return;
    scene(K, t); for (let i = 0; i < f.length; i += 4) if (hash(i * .37 + 5) < p) for (let j = i; j < i + 4; j++) { f[j] = f0[j]; b[j] = b0[j]; }
  }
  Films.bus = { dur, still: 8.7, draw };
})();
