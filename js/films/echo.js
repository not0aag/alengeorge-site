/* echo-lab: a clap in a street seen from above; the sound is traced ray by ray off the buildings and the echoes arrive one by one. */
(() => {
  const DUR = 9.5, FADE = .45, Q = .6;   // Q: rows per column, so a circle stays round
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p;
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const INK = '#1e0e0d', CREAM = '#fff4e6', PALE = '#ffe9b0', SUN = '#ffd36b', GOLD = '#ffab3f', ROSE = '#cf8f98', CORAL = '#d96a5e';

  // letters five rows high for the words that matter
  const BIG = {
    ' ': ['  ', '  ', '  ', '  ', '  '], A: ['.==.', 'H  H', 'H==H', 'H  H', 'H  H'], B: ['H==.', 'H  H', 'H==<', 'H  H', "H=='"], C: ['.==.', 'H  H', 'H   ', 'H  H', "'=='"], E: ['H==', 'H  ', 'H= ', 'H  ', 'H=='],
    H: ['H  H', 'H  H', 'H==H', 'H  H', 'H  H'], L: ['H  ', 'H  ', 'H  ', 'H  ', 'H=='], N: ['H  H', 'H\\ H', 'H\\\\H', 'H \\H', 'H  H'], O: ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], P: ['H==.', 'H  H', "H=='", 'H   ', 'H   '],
    R: ['H==.', 'H  H', "H=='", 'H \\ ', 'H  \\'], S: ['.==.', 'H   ', "'==.", '   H', "'=='"], U: ['H  H', 'H  H', 'H  H', 'H  H', "'=='"], V: ['H   H', 'H   H', 'H   H', ' \\ / ', '  V  '], Y: ['H H', 'H H', "'H'", ' H ', ' H ']
  };
  function big(K, c, r, s, ink, paper) { for (const l of s) { const g = BIG[l]; for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] !== ' ') K.put(c + x, r + y, g[y][x], ink, paper); c += g[0].length + 1; } return c; }
  function strip(K, before, loud, after, step) {
    K.fill(0, 37, 90, 8, ' ', INK, INK); K.fill(0, 37, 90, 1, '-', '#6e3554', INK); let c = 2;
    before.forEach((s, i) => K.text(c, 40 + i * 2, s, CREAM)); c += Math.max(...before.map((s) => s.length)) + 2;
    c = big(K, c, 39, loud, '#b5835f', CREAM) + 1; after.forEach((s, i) => K.text(c, 40 + i * 2, s, CREAM));
    for (let i = 0; i < 3; i++) K.text(76 + i * 4, 37, i === step ? '(@)' : ' o ', i === step ? GOLD : i < step ? '#9a4a5e' : '#6e4a78', INK);
  }

  /* ---------- the street: column, row, width, height, colour ---------- */
  const HOUSES = [[0, 0, 16, 9, 0], [18, 0, 16, 7, 2], [36, 0, 20, 10, 0], [58, 0, 13, 8, 0], [73, 0, 17, 9, 0], [0, 19, 13, 9, 0], [15, 20, 21, 8, 0], [38, 19, 15, 9, 1], [54, 20, 18, 8, 2], [74, 18, 16, 10, 2]];
  const ROOF = [['#5a2a48', '#c07a94', '#8a4a62', '#3a1a30', '#7a4464'], ['#4a2a5e', '#a884c0', '#7a4a8a', '#2a1838', '#6c4684'], ['#6a3442', '#d08a80', '#9a5a5a', '#3a1a28', '#8c4c58']];
  const VENTS = [[4, 2], [9, 5], [21, 4], [28, 2], [41, 6], [50, 5], [45, 7], [61, 3], [66, 5], [78, 5], [85, 2], [3, 24], [8, 21], [19, 22], [29, 25], [41, 25], [47, 21], [57, 23], [66, 21], [64, 25], [78, 20], [84, 24]];
  const LAMPS = [[10, 9], [30, 9], [50, 10], [71, 9], [20, 18], [37, 18], [60, 18], [82, 17]], ME = [15.5, 13], YOU = [70.5, 13];

  /* ---------- the sound: 2400 rays, each followed from wall to wall; lengths in columns ---------- */
  const V = 20, CLAP = .7, FAR = 135, NR = 2400, SHOWN = 80, BINS = 84, SPAN = 130, EAR = 1.75, RAYS = [], HITS = [];
  function trace() {
    const box = HOUSES.map(([x, y, w, h]) => [x, y ? y / Q : -99, x + w, y ? 99 : h / Q]), ex = YOU[0], ey = (YOU[1] + .5) / Q;
    for (let k = 0; k < NR; k++) {
      const a = (k + .5) / NR * Math.PI * 2, pts = []; let dx = Math.cos(a), dy = Math.sin(a), x = ME[0], y = (ME[1] + .5) / Q, len = 0, b = 0;
      pts.push(x, y, 0);
      while (len < FAR && b < 60) {
        let go = Math.min(dx > 0 ? (90 - x) / dx : dx < 0 ? -x / dx : 1e9, dy > 0 ? (28 / Q - y) / dy : dy < 0 ? -y / dy : 1e9), side = 0;
        for (const [x0, y0, x1, y1] of box) { const tx = dx ? ((dx > 0 ? x0 : x1) - x) / dx : -1e9, ty = dy ? ((dy > 0 ? y0 : y1) - y) / dy : -1e9, on = Math.max(tx, ty); if (on < 1e-6 || on >= go) continue; const hx = x + dx * on, hy = y + dy * on; if (hx < x0 - 1e-6 || hx > x1 + 1e-6 || hy < y0 - 1e-6 || hy > y1 + 1e-6) continue; go = on; side = tx > ty ? 1 : 2; }
        go = Math.min(go, FAR - len);
        const near = clamp((ex - x) * dx + (ey - y) * dy, 0, go), miss = Math.hypot(x + dx * near - ex, y + dy * near - ey); if (miss < EAR && near > 0) HITS.push([len + near, Math.pow(.7, b)]);
        x += dx * go; y += dy * go; len += go; pts.push(x, y, len); if (!side) break; if (side === 1) dx = -dx; else dy = -dy; b++;
      }
      if (k % (NR / SHOWN) === 0) RAYS.push(pts);
    }
    HITS.sort((a, b) => a[0] - b[0]); const bins = new Float32Array(BINS); for (const [l, e] of HITS) { const i = Math.floor(l / SPAN * BINS); if (i < BINS) bins[i] += e; } loudest = Math.max(...bins);
  }
  let loudest = 1;

  /* ---------- what stays still ---------- */
  function street(K) {
    K.fill(0, 0, 90, 28, (c, r) => { const h = hash(c, r + 5); return h < .05 ? '.' : h < .065 ? ',' : ' '; }, '#4e3644', '#2a1a26');
    for (const r of [9, 18]) K.fill(0, r, 90, 1, (c) => c % 6 ? '=' : '|', '#70525e', '#4a3440');
    for (let c = 1; c < 90; c += 5) K.text(c, 14, '--', '#8a7272');
    for (const [x, y, w, h, k] of HOUSES) {
      const [pap, top, left, dark, tex] = ROOF[k]; K.fill(x + w, y + (y ? 1 : 0), 1, h, ' ', '#160a12', '#160a12'); K.fill(x + 1, y + h, w, 1, ' ', '#160a12', '#160a12');
      K.fill(x, y, w, h, (c, r) => hash(c >> 1, r * 3 + x) < .3 ? '-' : hash(c, r) < .2 ? '.' : ' ', tex, pap);
      for (let c = x; c < x + w; c++) { K.put(c, y, '=', top, left); K.put(c, y + h - 1, '=', tex, dark); } for (let r = y; r < y + h; r++) { K.put(x, r, '|', top, left); K.put(x + w - 1, r, '|', tex, dark); }
    }
    for (const [c, r] of VENTS) { K.text(c, r, '[=]', '#4a2a3e', '#a8848e'); K.put(c + 3, r, ' ', '#2a121e', '#2a121e'); }
    for (const [c, r] of LAMPS) { K.ink('#ffab3f', { a: .16, fill: () => ' ' }).oval(c + .5, r + .5, 3.4, 2).done(); K.text(c - 1, r, '(*)', '#fff0b8', '#8a4a34'); K.put(c, r, '*', '#7a3a1e', SUN); }
    // what you hear
    K.fill(0, 28, 90, 9, ' ', '#7d4a78', '#1e0e18'); K.fill(0, 28, 90, 1, '-', '#7d4a78', '#1e0e18'); for (let r = 29; r < 37; r++) { K.put(0, r, '|', '#7d4a78'); K.put(89, r, '|', '#7d4a78'); } K.put(0, 28, '.', '#7d4a78'); K.put(89, 28, '.', '#7d4a78');
    K.text(2, 28, ' what you hear ', PALE, '#1e0e18'); K.fill(3, 35, BINS, 1, '-', '#8a4a68');
    for (let i = 0; i < 4; i++) { const c = 3 + Math.round(i * 34.3 / SPAN * BINS); K.put(c, 35, '+', ROSE); if (i < 2) K.text(i ? c - 2 : c, 36, i ? '0.1 s' : '0 s', ROSE); }
  }
  const MAN = { rows: ['###', '" "', '/#\\', '| |'], tone: ['hhh', 'sss', 'ccc', 'l l'] };
  const HAIR = ['#6a4a7e', '#4a2c5e'], SKIN = ['#b87a5a', '#f2c6a0'], LEG = ['#c0a0b8', '#4b2a52'], RED = { h: HAIR, s: SKIN, l: LEG, c: ['#ffd0c0', '#d96a5e'] }, BLUE = { h: HAIR, s: SKIN, l: LEG, c: ['#dcdcff', '#7a7ab8'] };
  const RING = [[-2, -3, '.'], [-1, -3, '-'], [0, -3, "'"], [1, -3, '-'], [2, -3, '.'], [-4, -2, '.'], [-3, -2, "'"], [3, -2, "'"], [4, -2, '.'], [-5, -1, '/'], [5, -1, '\\'], [-5, 0, '|'], [5, 0, '|'], [-5, 1, '\\'], [5, 1, '/'], [-4, 2, "'"], [-3, 2, '.'], [3, 2, '.'], [4, 2, "'"], [-2, 3, "'"], [-1, 3, '-'], [0, 3, '.'], [1, 3, '-'], [2, 3, "'"]];

  let key = '', keepF, keepB; const bins = new Float32Array(BINS);
  function scene(K, t) {
    const G = K.G, k = G.cols + 'x' + G.rows + '@' + G.dw; if (!RAYS.length) trace();
    if (k !== key) { street(K); key = k; keepF = G.fg().slice(); keepB = G.bg().slice(); } else { G.fg().set(keepF); G.bg().set(keepB); }
    // every ray: a pale head and a short tail that turns the corner behind it
    const now = (t - CLAP) * V;
    if (now > 0) for (const p of RAYS) {
      const end = p[p.length - 1]; if (now - 4.5 > end) continue;
      for (let s = 0; s < 5; s++) { const l = now - 4 + s; if (l < 0 || l > end) continue; let j = 0; while (j < p.length - 6 && p[j + 5] < l) j += 3; const d = p[j + 5] - p[j + 2] || 1, q = (l - p[j + 2]) / d, x = lerp(p[j], p[j + 3], q), y = lerp(p[j + 1], p[j + 4], q) * Q, dx = p[j + 3] - p[j], dy = p[j + 4] - p[j + 1], g = Math.abs(dy) < Math.abs(dx) * .45 ? '-' : Math.abs(dy) > Math.abs(dx) * 2.2 ? '|' : dx * dy > 0 ? '\\' : '/';
        K.put(Math.floor(x), Math.floor(y), g, s === 4 ? PALE : s === 3 ? SUN : s === 2 ? GOLD : s === 1 ? '#f08a5d' : '#9a4a4a'); }
    }
    for (const [c, r] of LAMPS) K.put(c, r, '*', '#7a3a1e', SUN);
    // the two people
    const man = (at, ink) => { MAN.ink = ink; K.stamp(MAN, at[0] - 1.5, at[1] - 2); }; man(ME, RED); man(YOU, BLUE);
    if (t > CLAP - .15 && t < CLAP + .35) { const q = (t - CLAP + .15) / .5; for (let a = 0; a < 8; a++) { const n = a * Math.PI / 4, r = 3.6 + q * 3; K.put(Math.floor(ME[0] + Math.cos(n) * r), Math.floor(ME[1] + Math.sin(n) * r * Q), q < .5 ? '*' : '+', SUN); } }
    K.text(ME[0] - 2.5, 16, 'clap!', PALE); K.text(YOU[0] - 1.5, 16, 'you', PALE);
    // what has arrived so far
    bins.fill(0); let first = -1, hit = false; for (const [l, e] of HITS) { if (l > now) break; const i = Math.floor(l / SPAN * BINS); if (first < 0) first = i; if (now - l < 2.4) hit = true; if (i < BINS) bins[i] += e; }
    if (hit) for (const [x, y, s] of RING) K.put(Math.floor(YOU[0]) + x, YOU[1] + y, s, SUN);
    if (now > 0 && now < SPAN) for (let r = 29; r < 35; r++) K.put(3 + Math.floor(now / SPAN * BINS), r, ':', '#a8708e');
    for (let i = 0; i < BINS; i++) if (bins[i] > 0) { const h = Math.max(.3, Math.sqrt(bins[i] / loudest) * 6), n = Math.floor(h), q = h - n, a = i === first; for (let j = 0; j < n; j++) K.put(3 + i, 34 - j, a ? 'H' : '#', a ? '#a8601e' : '#8a2e34', a ? SUN : CORAL); if (q > .15 && n < 6) K.put(3 + i, 34 - n, q < .5 ? '_' : '=', a ? SUN : CORAL); }
    if (first >= 0) K.text(first - 14, 30, 'straight to you', SUN);
    if (t < 1.4) strip(K, ['A'], 'CLAP', ['in the', 'street...'], 0); else if (t < 4.2) strip(K, ['...the', 'sound'], 'BOUNCES', ['off every', 'wall.'], 1); else strip(K, ['Traced', 'ray by ray:'], 'EVERY ECHO', ['you would', 'hear.'], 2);
  }

  // the last moment crumbles, character by character, back into the first
  const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let f0 = null, b0 = null;
  function draw(K, t) {
    const p = (t - DUR + FADE) / FADE; if (p <= 0) return scene(K, t);
    const f = K.G.fg(), b = K.G.bg(), n = K.G.cols; scene(K, 0); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(f.length); } f0.set(f); b0.set(b); scene(K, t);
    for (let r = 0; r < K.R; r++) for (let c = 0; c < K.C; c++) if ((ORDER[(r & 3) * 4 + (c & 3)] + .5) / 16 < p) { const i = (r * n + c) * 4; for (let j = i; j < i + 4; j++) { f[j] = f0[j]; b[j] = b0[j]; } }
  }
  window.Films = window.Films || {}; window.Films.echo = { dur: DUR, still: 5.4, draw };
})();
