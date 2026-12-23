/* umbra: NASA's raw data in, the Moon's shadow across the Earth, and the Sun going dark over one town.
   Stage of 90 x 45 characters, see js/films.js. */
(() => {
  const { rgb, mix, code } = Glyph, DUR = 9.5, FADE = .45, Q = .6;   // Q: rows per column in a round thing
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const INK = rgb('#1e0e0d'), WINE = rgb('#6e3554'), PANEL = rgb('#1e0e18'), EDGE = rgb('#8a4a72'), ROSE = '#cf8f98', PALE = '#ffe9b0', SUN = '#ffd36b', GOLD = '#ffab3f', CREAM = '#fff4e6';
  const E = { x: 67, y: 18.6, r: 19 }, S0 = { x: -5, y: 16, r: 20 }, MOON = 38.5;
  const BOX = { c: 1, r: 23, w: 31, h: 17 }, SKY = { c: 2, r: 24, w: 29, h: 9 }, VIEW = { x: 16.5, y: 28.5, r: 6.6 };

  // where the shadow is: u along the path, 0.6 is the town
  const KEYS = [[.2, -.12], [3.7, .46], [5.1, .575], [5.5, .5982], [6.3, .6018], [6.7, .625], [7.3, .74], [8.7, 1.15]], TOWN_U = .6;
  const along = (t) => { if (t <= .2) return -.12; for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) { const a = KEYS[i - 1], b = KEYS[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return 1.15; };
  const path = (u) => [E.x + (-60 + 86 * u) / 64 * E.r, E.y + (-26 + 78 * u - Math.sin(u * Math.PI) * 8) / 64 * E.r * Q];
  const TOWN = path(TOWN_U);
  const covered = (d, a, b) => { if (d >= a + b) return 0; if (d <= b - a) return 1; return (a * a * Math.acos((d * d + a * a - b * b) / (2 * d * a)) + b * b * Math.acos((d * d + b * b - a * a) / (2 * d * b)) - .5 * Math.sqrt((-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b))) / (Math.PI * a * a); };

  // land, as ovals on the globe: [longitude, latitude, half width, half height, 1 where it is high ground]
  const LAND = [[-1.02, .34, .3, .3, 0], [-.82, .02, .34, .36, 0], [-1.05, -.3, .28, .2, 0], [-.62, -.08, .22, .16, 0], [-.98, .1, .16, .34, 1], [.08, .56, .32, .2, 0], [.22, .62, .24, .12, 0], [.12, .56, .17, .1, 1], [.2, -.62, .24, .14, 0], [.22, -.62, .1, .06, 1],
    [1.3, .62, .42, .26, 0], [1.5, .3, .22, .22, 0], [1.42, .6, .2, .12, 1], [1.24, -.64, .34, .2, 0], [1.7, -.2, .3, .3, 0], [-1.8, .2, .4, .5, 0]];
  const MW = 200, MH = 80, MAP = new Uint8Array(MW * MH);
  const chart = () => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const lo = (x + .5) / MW * 6.2832 - 3.1416, la = 1.5708 - (y + .5) / MH * 3.1416, w = Math.sin(lo * 9 + la * 5) * .1 + Math.cos(la * 13 - lo * 6) * .1; let k = Math.abs(la) > 1.3 ? 3 : 0;
    if (!k) for (const [a, b, p, q, high] of LAND) if (((lo - a) / p) ** 2 + ((la - b) / q) ** 2 < 1 + w * 2) k = Math.max(k, high ? 2 : 1);
    MAP[y * MW + x] = k;
  } };
  const DAY = ['#3f55a6', '#5f7f42', '#a8803f', '#d8d0dc'].map(rgb), NIGHT = ['#171b3c', '#222c2a', '#332a26', '#4a4458'].map(rgb);
  const DAYI = ['#8fb0e8', '#bfd67c', '#ffd58a', '#ffffff'].map(rgb), NIGHTI = ['#343c74', '#4a5a40', '#5c4c36', '#7a7290'].map(rgb), DARK = rgb('#0a0408');

  const BIG = { 0: ' ## ;#  #;#  #;#  #; ## ', 1: ' #  ;##  ; #  ; #  ;### ', 2: '### ;   #; ## ;#   ;####', 3: '### ;   #; ## ;   #;### ', 4: '#  #;#  #;####;   #;   #', 5: '####;#   ;### ;   #;### ', 6: ' ## ;#   ;### ;#  #; ## ', 7: '####;   #;  # ; #  ; #  ', 8: ' ## ;#  #; ## ;#  #; ## ', 9: ' ## ;#  #; ###;   #; ## ',
    '%': '#  #;  # ; ## ; #  ;#  #', d: '### ;#  #;#  #;#  #;### ', a: ' ## ;#  #;####;#  #;#  #', r: '### ;#  #;### ;# # ;#  #', k: '#  #;# # ;##  ;# # ;#  #', '!': '#;#;#; ;#' };
  for (const k in BIG) BIG[k] = BIG[k].split(';');
  const big = (K, c, r, s, ink, paper) => { ink = rgb(ink); paper = rgb(paper); for (const ch of s) { const g = BIG[ch]; for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === '#') K.G.put(c + x, r + y, 3, ink, paper); c += g[0].length + 1; } return c; };
  const frame = (K, b) => { for (let y = b.r; y < b.r + b.h; y++) for (let x = b.c; x < b.c + b.w; x++) { const h = y === b.r || y === b.r + b.h - 1, v = x === b.c || x === b.c + b.w - 1; K.G.put(x, y, h && v ? (y === b.r ? 14 : 7) : h ? 13 : v ? 92 : 0, EDGE, PANEL); } };
  const caption = (K, s, step) => {
    const G = K.G; for (let y = 41; y < G.rows; y++) for (let x = 0; x < G.cols; x++) G.put(x, y, y === 41 ? 13 : 0, WINE, INK);
    K.text(3, 43, s, CREAM); for (let i = 0, x = 78; i < 3; i++) { if (i === step) { K.text(x, 43, '(@)', GOLD); x += 5; } else { K.put(x, 43, 'o', i < step ? '#9a4a5e' : '#5e3a68'); x += 3; } }
  };

  // what never moves: sky, stars, the Sun, the edge of the Earth
  let key = '', keepF, keepB, endF, endB;
  function backdrop(K) {
    const G = K.G, k = G.cols + 'x' + G.rows + '@' + G.dw; if (k === key) { G.fg().set(keepF); G.bg().set(keepB); return; } if (!key) chart();
    const top = rgb('#2a1434'), low = rgb('#170a14'), star = [rgb('#ffe9b0'), rgb('#7a4a80')];
    const ring = [[.36, '#ffe9b0', '#e8963a'], [.62, '#ffd36b', '#d97a26'], [.86, '#ffc04e', '#fff0b8'], [1, '#ffab3f', '#ffe08a'], [1.07, '#d0603e', '#ffab6a'], [1.17, '#8a3a34', '#e07a4e'], [1.32, '#5a2430', '#a84a40'], [1.5, '#3a1a2a', '#6e3038']].map(([d, a, b]) => [d, rgb(a), rgb(b)]);
    for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
      const p = mix(top, low, r / 41), h = hash(c, r), dx = c + .5 - S0.x, dy = (r + .5 - S0.y) / Q, d = Math.hypot(dx, dy) / S0.r;
      let q = null; for (const g of ring) if (d <= g[0]) { q = g; break; }
      if (!q) { G.put(c, r, h > .993 && (r < 30 || r > 33) ? 10 : h > .95 && (r < 29 || r > 33) ? 14 : 0, star[h > .985 ? 0 : 1], p); continue; }
      const a = Math.atan2(dy, dx), s = Math.abs(a) < .35 ? '-' : Math.abs(a) > 1.2 ? '|' : a < 0 ? '/' : '\\', n = hash(c >> 1, r);
      G.put(c, r, code(d > 1 ? (n > .3 ? s : '.') : d > .86 ? (n > .35 ? '=' : '~') : d > .62 ? (n > .5 ? '~' : '-') : d > .36 ? (n > .5 ? '-' : '.') : n > .8 ? '*' : '.'), q[2], q[1]);
    }
    const rim = (f, lo, hi) => { K.ink(f, { fill: () => ' ', clip: (x) => { x = x / G.cw - E.x; return x >= lo && x < hi; } }).oval(E.x, E.y, E.r, E.r * Q).done(); };
    rim('#6f8ad0', -30, -4); rim('#4a5a9c', -4, 6); rim('#232a55', 6, 30);
    frame(K, { c: 1, r: 1, w: 31, h: 7 }); K.text(3, 2, "NASA's raw data", GOLD); frame(K, BOX);
    key = k; keepF = G.fg().slice(); keepB = G.bg().slice();
  }

  function earth(K, t, sx, sy) {
    const G = K.G, rot = t * .05, ry = E.r * Q, lx = -.848, ly = -.15, lz = .5;
    for (let r = Math.floor(E.y - ry); r <= E.y + ry; r++) for (let c = Math.floor(E.x - E.r); c <= E.x + E.r; c++) {
      const nx = (c + .5 - E.x) / E.r, ny = (r + .5 - E.y) / ry, ex = (Math.abs(c + .5 - E.x) + .5) / E.r, ey = (Math.abs(r + .5 - E.y) + .5) / ry; if (ex * ex + ey * ey > 1.02) continue;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lo = Math.atan2(nx, nz) + rot, la = Math.asin(-ny), mx = Math.floor((lo / 6.2832 + .5) * MW) % MW, my = Math.min(MH - 1, Math.floor((.5 - la / 3.1416) * MH));
      const k = MAP[my * MW + mx], li = nx * lx + ny * ly + nz * lz, ld = Math.hypot(c + .5 - sx, (r + .5 - sy) / Q); let day = clamp((li + .12) / .42); day = Math.round(day * 5) / 5;
      if (ld < 6.4) day *= ld < 4 ? .3 : .62;
      const h = hash(mx >> 1, my), s = k === 3 ? (h > .5 ? ':' : '*') : k === 2 ? (h > .4 ? '^' : 'A') : k === 1 ? (h > .6 ? '%' : h > .25 ? '&' : '#') : h > .72 ? '~' : h > .42 ? '-' : h > .3 ? '=' : h > .12 ? '.' : ' ';
      G.put(c, r, code(s), mix(NIGHTI[k], DAYI[k], k ? day : day * .8), mix(NIGHT[k], DAY[k], day));
    }
  }

  const CRATER = ['  .    ', ' o   . ', '   .  o', '  O    '];
  function moon(K, y) {
    const G = K.G, r0 = Math.floor(y - 1.6), pale = rgb('#fff4e6'), dim = rgb('#6a5a6a');
    K.ink('#6a5a6c').oval(MOON + .5, y, 4.4, 2.64).done(); K.ink('#c4b6c2').oval(MOON, y - .1, 3.9, 2.4).done();
    CRATER.forEach((s, j) => { for (let i = 0; i < 7; i++) if (s[i] !== ' ') G.put(MOON - 3.5 + i | 0, r0 + j, code(s[i]), s[i] === '.' ? pale : dim); });
  }

  function scene(K, t) {
    const G = K.G, u = along(t), [sx, sy] = path(u), my = lerp(S0.y + 2.5, sy, (MOON - S0.x) / (sx - S0.x)); backdrop(K);
    // the shadow's cone, from the Moon to where it lands
    K.ink('#08030a', { fill: (c, r) => ((c + r * 2) % 4 ? ' ' : '.'), lit: '#5a3560' }).poly([MOON, my - 2.3, sx, sy - .3, sx, sy + .3, MOON, my + 2.3]).done();
    earth(K, t, sx, sy);
    const on = (x, y) => Math.hypot(x - E.x, (y - E.y) / Q) < E.r - .6;
    // the path so far
    let v0 = 0; while (v0 < u && !on(...path(v0))) v0 += .01; let v1 = Math.min(u, 1.1); while (v1 > v0 && !on(...path(v1))) v1 -= .01;
    if (v1 > v0) { K.ink('#ff9a4a', { pad: .75 }); let [x, y] = path(v0); for (let i = 1; i <= 16; i++) { const [a, b] = path(lerp(v0, v1, i / 16)); K.line(x, y, a, b, .5); x = a; y = b; } K.done(); }
    // you
    const tc = Math.floor(TOWN[0]), tr = Math.floor(TOWN[1]); K.rope(tc - 1, tr + 1.2, tc - 4, tr + 4, PALE); K.text(tc - 8, tr + 4, 'you', CREAM);
    // the shadow itself
    if (on(sx, sy)) { const c = Math.floor(sx) - 2, r = Math.floor(sy) - 1; ['.-.', '(   )', "'-'"].forEach((w, i) => { const x = c + (i === 1 ? 0 : 1); K.fill(x, r + i, w.length, 1, ' ', GOLD, '#0a0408'); K.text(x, r + i, w, GOLD, '#0a0408'); }); }
    K.put(tc, tr, '@', '#d96a5e', '#fff4e6');
    moon(K, my); K.text(MOON - 2, my - 4, 'Moon', PALE); K.text(E.x - 2, 31, 'Earth', PALE);
    // the numbers
    const n = Math.floor(t * 6) + 1; for (let i = 0; i < 3; i++) { let s = ''; for (let j = 0; j < 3; j++) s += ((hash(n * 7 + j, i * 31 + n) * 2 - 1).toFixed(j === 2 ? 4 : 5)).padStart(j === 2 ? 7 : 8) + ' '; K.text(3, 4 + i, s, i ? ROSE : PALE); }
    // the same moment seen from the town
    const dx = (sx - TOWN[0]) / E.r * 64 * 1.9 / 16, dy = (sy - TOWN[1]) / Q / E.r * 64 * 1.9 / 16, d = Math.hypot(dx, dy), f = covered(d, 1, 1.06), dark = f ** 6, full = f > .995;
    const day = rgb('#e89a6a'), night = rgb('#120814'), p = mix(day, night, dark), i0 = mix(rgb('#ffc894'), rgb('#4a2a50'), dark), X = VIEW.x, Y = VIEW.y, R = VIEW.r;
    for (let r = SKY.r; r < SKY.r + SKY.h; r++) for (let c = SKY.c; c < SKY.c + SKY.w; c++) {
      const h = hash(c >> 2, r + 50), q = Math.hypot(c + .5 - X, (r + .5 - Y) / Q) / R, a = Math.atan2((r + .5 - Y) / Q, c + .5 - X);
      if (full && q < 1.85) { const s = Math.abs(Math.sin(a)) < .35 ? '-' : Math.abs(Math.cos(a)) < .35 ? '|' : Math.sin(a) * Math.cos(a) > 0 ? '\\' : '/', g = clamp((1.85 - q) / .8); G.put(c, r, code(s), mix(night, rgb('#f4ecff'), .25 + g * .75), mix(night, rgb('#7a6a9a'), g * .8)); }
      else if (dark > .5 && hash(c, r) > .955) G.put(c, r, hash(r, c) > .5 ? 10 : 14, rgb(PALE), p); else G.put(c, r, code(h > .62 ? '~' : h > .3 ? '-' : '.'), i0, p);
    }
    const inside = (x, y) => x > SKY.c * G.cw && x < (SKY.c + SKY.w) * G.cw && y > SKY.r * G.ch && y < (SKY.r + SKY.h) * G.ch;
    if (full) K.ink('#080306', { fill: (c, r) => ((c + r) % 3 ? ' ' : '.'), lit: '#1c0c1c', clip: inside }).oval(X, Y, R * 1.06, R * 1.06 * Q).done();
    else {   // against the day sky the Moon shows only where it bites into the Sun: a dark disc first, then what is left of the Sun
      const mx = X + dx * R, my = Y + dy * R * Q, off = (x, y) => Math.hypot(x / G.cw - mx, (y / G.ch - my) / Q) / R;
      if (d < 2.06) K.ink('#2a1426', { pad: 0, thin: 8, fill: (c, r) => ((c + r) % 3 ? ' ' : '.'), lit: '#5a3350', clip: (x, y) => inside(x, y) && off(x, y) < 1.2 }).oval(X, Y, R, R * Q).done();
      K.ink(SUN, { pad: 0, thin: 2, fill: (c, r) => (hash(c >> 1, r) > .5 ? '=' : '-'), lit: '#e8963a', clip: (x, y) => inside(x, y) && off(x, y) >= 1.06 }).oval(X, Y, R, R * Q).done();
    }
    K.text(3, 33, 'seen from you', ROSE);
    if (full) { K.text(3, 38, 'total:', SUN); big(K, 10, 34, 'dark!', '#fff0b8', '#c8862a'); } else K.text(big(K, 3, 34, Math.min(99, Math.round(f * 100)) + '%', '#fff4e6', '#c87a5e') + 1, 38, 'covered', PALE);

    if (t < 2.2) caption(K, "It works out eclipses from NASA's raw data.", 0); else if (t < 4.6) caption(K, "It traces where the Moon's shadow lands.", 1); else caption(K, 'And when it goes dark where you are.', 2);
  }

  // the last moments dissolve, letter by letter, into the first
  function loop(K, t) {
    scene(K, t); const p = (t - DUR + FADE) / FADE; if (p <= 0) return; const f = K.G.fg(), b = K.G.bg(), n = K.G.cols;
    if (!endF || endF.length !== f.length) { endF = new Uint8Array(f.length); endB = new Uint8Array(f.length); } endF.set(f); endB.set(b); scene(K, 0);
    for (let i = 0; i < f.length; i += 4) if (hash(i / 4 % n, (i / 4 / n | 0) + 99) > p) for (let k = 0; k < 4; k++) { f[i + k] = endF[i + k]; b[i + k] = endB[i + k]; }
  }
  window.Films = window.Films || {}; window.Films.eclipse = { dur: DUR, still: 5.8, draw: loop };
})();
