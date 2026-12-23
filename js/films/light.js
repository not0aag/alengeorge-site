/* caustics: a picture shapes the top of a clear slab; sunlight bends on its way through and draws the picture on a wall. */
(() => {
  const DUR = 9.5, FADE = .45, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p, seg = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const INK = '#1e0e0d', CREAM = '#fff4e6', PALE = '#ffe9b0', SUN = '#ffd36b', GOLD = '#ffab3f', ROSE = '#cf8f98';

  // letters five rows high for the words that matter
  const BIG = {
    ' ': ['  ', '  ', '  ', '  ', '  '], A: ['.==.', 'H  H', 'H==H', 'H  H', 'H  H'], B: ['H==.', 'H  H', 'H==<', 'H  H', "H=='"], C: ['.==.', 'H  H', 'H   ', 'H  H', "'=='"], D: ['H==.', 'H  H', 'H  H', 'H  H', "H=='"],
    E: ['H==', 'H  ', 'H= ', 'H  ', 'H=='], H: ['H  H', 'H  H', 'H==H', 'H  H', 'H  H'], I: ['H', 'H', 'H', 'H', 'H'], L: ['H  ', 'H  ', 'H  ', 'H  ', 'H=='], N: ['H  H', 'H\\ H', 'H\\\\H', 'H \\H', 'H  H'],
    O: ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], P: ['H==.', 'H  H', "H=='", 'H   ', 'H   '], R: ['H==.', 'H  H', "H=='", 'H \\ ', 'H  \\'], S: ['.==.', 'H   ', "'==.", '   H', "'=='"],
    T: ['=H=', ' H ', ' H ', ' H ', ' H '], U: ['H  H', 'H  H', 'H  H', 'H  H', "'=='"], W: ['H   H', 'H   H', 'H   H', 'H A H', 'H/ \\H']
  };
  function big(K, c, r, s, ink, paper) { for (const l of s) { const g = BIG[l]; for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] !== ' ') K.put(c + x, r + y, g[y][x], ink, paper); c += g[0].length + 1; } return c; }
  function strip(K, before, loud, after, step) {
    K.fill(0, 37, 90, 8, ' ', INK, INK); K.fill(0, 37, 90, 1, '-', '#6e3554', INK); let c = 2;
    before.forEach((s, i) => K.text(c, 40 + i * 2, s, CREAM)); c += Math.max(...before.map((s) => s.length)) + 2;
    c = big(K, c, 39, loud, '#b5835f', CREAM) + 1; after.forEach((s, i) => K.text(c, 40 + i * 2, s, CREAM));
    for (let i = 0; i < 3; i++) K.text(76 + i * 4, 37, i === step ? '(@)' : ' o ', i === step ? GOLD : i < step ? '#9a4a5e' : '#6e4a78', INK);
  }

  /* ---------- the picture: a planet and its ring, on a square from -1 to 1 ---------- */
  const TC = Math.cos(.3), TS = Math.sin(.3), PLANET = .5, THICK = .4, HOLE = .68;
  const round = (r, a0 = 0, a1 = TAU, n = 28) => { const p = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; p.push(Math.cos(a) * r, Math.sin(a) * r * .94); } return p; };
  const hoop = (r0, r1, a0, a1, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), x = Math.cos(a) * r1 * .97, y = Math.sin(a) * r1 * THICK; p.push(x * TC - y * TS, x * TS + y * TC); } for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n), x = Math.cos(a) * r0 * .97, y = Math.sin(a) * r0 * THICK; p.push(x * TC - y * TS, x * TS + y * TC); } return p; };
  const BALL = round(PLANET), BACK = [hoop(HOLE, 1, -Math.PI, 0)], FRONT = [hoop(HOLE, 1, 0, Math.PI)];

  /* ---------- where things stand ---------- */
  const O = [4, 22], AV = [35, -2.4], BV = [11, -7], SX = 9.5, SY = 5.6, WALL = { c: 52, r: 1, w: 37, h: 31 };
  const slab = (u, v) => [O[0] + AV[0] * u + BV[0] * v, O[1] + AV[1] * u + BV[1] * v], DET = AV[0] * BV[1] - AV[1] * BV[0];
  const uOf = (x, y) => ((x - O[0]) * BV[1] - (y - O[1]) * BV[0]) / DET, vOf = (x, y) => (AV[0] * (y - O[1]) - AV[1] * (x - O[0])) / DET;
  const onSlab = (p) => { const q = []; for (let i = 0; i < p.length; i += 2) q.push(...slab(p[i] * .47 + .5, .5 - p[i + 1] * .47)); return q; };
  const S = { ball: onSlab(BALL), back: BACK.map(onSlab), front: FRONT.map(onSlab) };

  // the picture on the wall, row by row: [column, characters, b body, c paler band, r far side of the ring, f near side]
  const PLANET_ROWS = [
    [[12, '.-======-.', 'b']],
    [[3, '_.---._', 'r'], [11, '/==========\\', 'b']],
    [[1, '.=======', 'r'], [9, '/~-~~~~-~~~~~-~\\', 'c']],
    [[0, '/===\'', 'r'], [8, '|================|', 'b']],
    [[0, '\\====.', 'f'], [8, '|~~~-~~~~~-~~~~~|', 'c'], [25, '|-.', 'r']],
    [[1, "'=====-.", 'f'], [9, '================|', 'b'], [25, '|==-.', 'r']],
    [[3, "'=======-.", 'f'], [13, '~~~-~~~~~~~|', 'c'], [27, "'===.", 'r']],
    [[6, "'==========-.", 'f'], [19, '=====/', 'b'], [28, "'===\\", 'f']],
    [[10, '\\', 'b'], [11, "'============-----===/", 'f']],
    [[11, '\\======', 'b'], [18, "'==========='", 'f']],
    [[13, "'-====-'", 'b']]
  ], CELLS = [], AT = [54, 11]; for (let r = 0; r < PLANET_ROWS.length; r++) for (const [c, w, key] of PLANET_ROWS[r]) for (let i = 0; i < w.length; i++) CELLS.push([AT[0] + c + i, AT[1] + r, w.charCodeAt(i) - 32, key]);
  // light leaving the slab: every ray keeps its place in the order, but is packed where the picture is bright
  const RAYS = []; for (let k = 0; k < 210; k++) {
    const u = hash(k, 1), row = CELLS[Math.floor(hash(k, 2) * CELLS.length)][1], line = CELLS.filter((q) => q[1] === row), [x0, y0] = slab(u, 1 - (row - AT[1] + .5) / PLANET_ROWS.length);
    RAYS.push([x0, y0, line[Math.floor(u * line.length)][0] + .5, row + .5, 2.1 + hash(k, 3) * 6.5]);
  }
  const slope = (dx, dy, y) => { const m = Math.abs(dy) / (Math.abs(dx) || .01), up = dx * dy < 0, f = y - Math.floor(y); return m < .2 ? '-' : m < .75 ? (f < .34 ? (up ? "'" : '`') : f < .67 ? '-' : '.') : m > 2.4 ? '|' : up ? '/' : '\\'; };

  /* ---------- what stays still ---------- */
  function room(K) {
    const top = K.rgb('#2c1424'), low = K.rgb(INK), dim = [110, 70, 110];
    for (let r = 0; r < 37; r++) { const q = K.mix(top, low, Math.floor(r / 6.2) / 5), k = K.mix(q, dim, .34); for (let c = 0; c < 90; c++) { const h = hash(c, r + 60); K.put(c, r, h < .05 ? '.' : h < .065 ? "'" : ' ', k, q); } }
    // the Sun
    const ray = (c, r) => slope(c + .5 - SX, (r + .5 - SY) / .6, r + .5);
    for (const [r, col, lit] of [[9.2, '#4a1e2a', '#7a3438'], [7.6, '#8a3a34', '#c4603e'], [6.3, '#d0603e', '#ff9a5e']]) K.ink(col, { fill: ray, lit }).oval(SX, SY, r, r * .6).done();
    K.ink(SUN, { fill: (c, r) => hash(c >> 1, r) > .5 ? '=' : '-', lit: '#d9852a' }).oval(SX, SY, 5.3, 3.2).done(); K.ink(PALE, { fill: (c, r) => (c + r) & 1 ? '.' : ' ', lit: '#e8a94a' }).oval(SX - .8, SY - .6, 2.8, 1.7).done();
    // the wall
    const W = WALL, edge = '#7d4a8a', pap = '#2a1828';
    K.fill(W.c, W.r, W.w, W.h, (c, r) => { const h = hash(c, r + 7); return h < .1 ? '.' : h < .13 ? ':' : ' '; }, '#4a2c48', pap);
    for (let c = W.c; c < W.c + W.w; c++) { K.put(c, W.r, '=', edge, '#3e2248'); K.put(c, W.r + W.h - 1, '=', edge, '#3e2248'); } for (let r = W.r; r < W.r + W.h; r++) { K.put(W.c, r, '|', edge, '#3e2248'); K.put(W.c + W.w - 1, r, '|', edge, '#3e2248'); }
    K.text(W.c + 10, 33, 'a wall, 1 m away', ROSE);
    // the picture you start with
    K.fill(3, 27, 28, 10, ' ', '#0e0608', '#0e0608'); K.fill(2, 26, 28, 10, ' ', CREAM, CREAM); K.fill(2, 35, 28, 1, '_', '#c8b098', CREAM); K.stamp(CARD, 3, 28); K.text(22, 30, 'your', '#6e3554'); K.text(22, 32, 'picture', '#6e3554');
    K.text(27, 24, 'clear slab, almost flat', ROSE);
  }
  const CARD = { rows: ['      .####.      ', " _.-'/======\\     ", "(  ( |######|'-._ ", " '-._-.=====| )  )", "     '--..__..-'  ", "      '####'      "],
    tone: ['      bbbbbb      ', ' rrrrbbbbbbbb     ', 'r  r bbbbbbbbrrrr ', ' rrrrffbbbbbb r  r', '     rfffffffrrr  ', '      bbbbbb      '], ink: { b: ['#a070a0', '#3a2147'], r: ['#6e3554'], f: [CREAM, '#3a2147'] } };

  function glass(K, carve) {
    const [a, b] = O, [c, d] = slab(1, 0), [e, f] = slab(1, 1), [g, h] = slab(0, 1), T = 1.5;
    K.ink('#5a4a78', { pad: 0, fill: () => '|', lit: '#7f6ca4' }).poly([a + 1, b - .8, c - 1, d - .8, c, d, c, d + T, a, b + T, a, b]).done(); K.ink('#6a5a88', { pad: 0, fill: () => '/', lit: '#8a7aa8' }).poly([c - 1.5, d, e - 1.5, f + .3, e, f, e, f + T, c, d + T]).done();
    K.ink('#a898c8', { pad: 0, fill: (x, y) => { const u = uOf(x + .5, y + .5); return u < carve ? (x + y * 2) % 3 ? '~' : '-' : (x * 2 + y) % 7 ? ' ' : '.'; }, lit: '#8878ac' }).poly([a, b, c, d, e, f, g, h]).done();
    if (carve <= 0) return;
    const clip = (x, y) => uOf(x / K.G.cw, y / K.G.ch) < carve, ring = { clip, pad: 0, fill: () => '=', lit: '#a294c4' };
    for (const p of S.back) K.ink('#d6cbec', ring).poly(p).done(); K.ink('#f0eafc', { clip, pad: 0, fill: (x, y) => y & 1 ? '#' : '=', lit: '#b4a6d4' }).poly(S.ball).done(); for (const p of S.front) K.ink('#d6cbec', ring).poly(p).done();
    if (carve < 1) { const [x0, y0] = slab(carve, 0), [x1, y1] = slab(carve, 1); for (let i = 0; i <= 16; i++) { const x = lerp(x0, x1, i / 16), y = lerp(y0, y1, i / 16) - .3; K.put(Math.floor(x), Math.floor(y), '/', '#a8601e', SUN); } }
  }
  // the wall is lit a little at a time, dark red first and pale gold last
  const LEVEL = ['#4a2236', '#7a3440', '#c8583e', '#f08a5d', '#ffab3f', '#ffd36b'];
  function lit(K, fill) {
    const { rgb, mix } = K, k = clamp(fill * 6 - .5, 0, 5), i = Math.floor(k), q = k - i, two = (a) => mix(rgb(a[i]), rgb(a[Math.min(5, i + 1)]), q), col = two(LEVEL), pale = rgb('#fff0c4');
    const pap = { b: mix(col, rgb('#ffb440'), fill * .8), c: col, r: mix(col, rgb('#ffdc94'), fill * .8), f: mix(col, pale, fill * .9) };
    const ink = {}; for (const key in pap) ink[key] = mix(pap[key], rgb(fill < .3 ? '#ffb08a' : '#9a4a1e'), fill < .3 ? .4 : .5);
    for (const [c, r, g, key] of CELLS) if (fill >= .5 || hash(c, r + 31) < fill * 2) K.G.put(c, r, g, ink[key], pap[key]);
  }

  let key = '', keepF, keepB;
  function scene(K, t) {
    const G = K.G, carve = seg(t, .4, 2), k = G.cols + 'x' + G.rows + '@' + G.dw;
    if (k !== key) { room(K); keepF = [G.fg().slice()]; keepB = [G.bg().slice()]; glass(K, 1); keepF.push(G.fg().slice()); keepB.push(G.bg().slice()); key = k; }
    const done = carve >= 1 ? 1 : 0; G.fg().set(keepF[done]); G.bg().set(keepB[done]); if (!done) glass(K, carve);
    const fill = Math.round(seg(t, 2.8, 6.4) * 24) / 24; if (fill > 0) lit(K, fill);
    // sunlight coming down
    const on = seg(t, 1.6, 2.4);
    if (on > 0) for (let i = 0; i < 5; i++) {
      const [x1, y1] = slab(.06 + i * .2, .6), a = 1.8 - i * .34, x0 = SX + Math.cos(a) * 8, y0 = SY + Math.sin(a) * 8 * .6, n = Math.ceil(Math.max(Math.abs(x1 - x0), y1 - y0)), ph = Math.floor(t * 9);
      for (let j = 0; j <= n * on; j++) { const gap = ((j - ph + i * 2) % 6 + 6) % 6 > 3; const x = lerp(x0, x1, j / n), y = lerp(y0, y1, j / n), low = y > slab(uOf(x, y), 1)[1]; K.put(Math.floor(x), Math.floor(y), slope(x1 - x0, (y1 - y0), y), low ? (gap ? '#9080b4' : '#a8501e') : gap ? '#7a4034' : '#ffa862'); }
    }
    // and leaving, bent toward the wall
    for (const p of RAYS) { const q = (t - p[4]) / .75; if (q <= 0 || q >= 1) continue; const dx = p[2] - p[0], dy = p[3] - p[1]; for (let j = 3; j >= 0; j--) { const z = q - j * .024; if (z < 0) continue; const x = p[0] + dx * z, y = p[1] + dy * z; K.put(Math.floor(x), Math.floor(y), j ? slope(dx, dy, y) : '*', j === 0 ? PALE : j === 1 ? '#ffb25e' : '#d0703e'); } }
    // the picture goes up into the slab
    if (t < 2.3) { const p = (t * 1.6) % 1; for (let i = 0; i < 3; i++) K.put(12, 25 - i, i === 2 ? '^' : (i + Math.floor(t * 6)) % 2 ? ':' : '|', GOLD); }
    if (t < 2.4) strip(K, ['Start', 'with a'], 'PICTURE', ['it shapes', 'a clear slab.'], 0); else if (t < 5) strip(K, ['Sunlight'], 'BENDS', ['as it goes', 'through...'], 1); else strip(K, ['...and', 'lands'], 'ON THE WALL', ['as your', 'picture.'], 2);
  }

  // the last moment crumbles, character by character, back into the first
  const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let f0 = null, b0 = null;
  function draw(K, t) {
    const p = (t - DUR + FADE) / FADE; if (p <= 0) return scene(K, t);
    const f = K.G.fg(), b = K.G.bg(), n = K.G.cols; scene(K, 0); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(f.length); } f0.set(f); b0.set(b); scene(K, t);
    for (let r = 0; r < K.R; r++) for (let c = 0; c < K.C; c++) if ((ORDER[(r & 3) * 4 + (c & 3)] + .5) / 16 < p) { const i = (r * n + c) * 4; for (let j = i; j < i + 4; j++) { f[j] = f0[j]; b[j] = b0[j]; } }
  }
  window.Films = window.Films || {}; window.Films.light = { dur: DUR, still: 7, draw };
})();
