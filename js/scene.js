/* The evening, set in text characters on one grid (js/glyph.js) that stays on screen the whole visit.
   The beach is described in numbers, material by material: air, sun, water, sand, rope, leaf, wood, cloth.
   Each material has its own characters and its own way of choosing among them, and the same scene is worked
   out again for every frame. The fishing net is a small cloth simulation (Verlet points and distance
   constraints) hanging from a beam that swings like a lever.

   Opening a page does not leave the beach: a wave of characters climbs the grid and the hour behind it is later.
   Going back runs the same wave down again. The loop stops whenever nobody can see it. */
(() => {
  const cv = document.getElementById('scene');
  const hero = document.getElementById('hero');
  const sunEl = document.getElementById('sun');
  const handle = document.getElementById('netHandle');
  const hint = document.getElementById('lower') || document.getElementById('hint');   // "Pull the net down": hidden until a keyboard focuses it
  const reduced = document.documentElement.classList.contains('still');   // set by the pause button, or by a device that asks for less motion (index.html)
  const A = window.Letters, { rgb, mix, code } = Glyph;
  const INK = '#1e0e0d', INK2 = '#2b1514';
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
  let W = 0, H = 0, L = {}, t = 0, last = 0, running = false, visible = true;
  const G = Glyph.make(cv, { again: () => { CV.ok = 0; if (W) { grain(); draw(0); } } });
  let small = false, sizeKey = '', pausedAt = 0;
  const inRoom = () => document.body.classList.contains('in-room');

  // seeded random so the scene is the same on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // a second stream for ambient sparkle and birds, so the layout stream never shifts
  let aseed = 11;
  const arnd = () => ((aseed = (aseed * 48271) % 2147483647) / 2147483647);

  const wash = (time) => {               // 0..1, the waves running up the sand
    const p = (time % 7.5) / 7.5;
    return p < .42 ? Math.sin((p / .42) * Math.PI / 2) : Math.cos(((p - .42) / .58) * Math.PI / 2) ** 1.6;
  };

  /* ---------- layout ---------- */
  function layout() {
    const r = hero.getBoundingClientRect();
    W = r.width; H = r.height; sizeKey = W + 'x' + H + '@' + (window.devicePixelRatio || 1);
    small = Math.min(W, H) < 600 || matchMedia('(pointer: coarse)').matches;
    const mob = W < 700 && H > W;
    const hz = H * (mob ? .50 : .56);
    const shore = H * (mob ? .79 : .81);
    const u = mob ? W / 600 : Math.min(W / 1440, H / 900) * 1.05;
    const sunD = mob ? W * .8 : Math.min(W * .56, H * .62, 620);
    seed = 7;
    L = { mob, hz, shore, u, sunD, sunX: W / 2, sunR: sunD / 2, sink: L.sink || 0 };
    L.clouds = Array.from({ length: 7 }, (_, i) => ({ y: hz * (.18 + i * .1), x: rnd(), len: .12 + rnd() * .22, th: (3 + rnd() * 5) * u, sp: .002 + rnd() * .004, c: i < 3 ? '#9a4a6a' : i < 5 ? '#d96a5e' : '#ffb76b' }));

    L.net = mob
      ? { px: W * .93, yw: hz + H * .10, k: u * .52 }
      : { px: W * .935, yw: shore - H * .02, k: u };
    L.far = mob
      ? [{ x: W * .1, yw: hz + H * .045, k: u * .22 }]
      : [{ x: W * .115, yw: hz + H * .07, k: u * .42 }, { x: W * .255, yw: hz + H * .05, k: u * .3 }];
    L.palms = mob
      ? [{ x0: -W * .02, y0: H, x1: W * .07, y1: hz - H * .26, w: 16 * u, f: 150 * u },
         { x0: W * 1.05, y0: H, x1: W * .965, y1: hz - H * .16, w: 14 * u, f: 125 * u }]
      : [{ x0: -W * .01, y0: H, x1: W * .085, y1: hz - H * .36, w: 22 * u, f: 190 * u },
         { x0: W * .05, y0: H, x1: W * .02, y1: hz - H * .2, w: 18 * u, f: 160 * u },
         { x0: W * 1.02, y0: H, x1: W * .985, y1: hz - H * .3, w: 20 * u, f: 175 * u }];

    flock.birds = null; wetW = 0;
    L.birds = Array.from({ length: 4 }, (_, i) => ({
      cx: W * (mob ? .3 + .2 * i : .58 + .07 * i), cy: H * (.12 + .05 * (i % 2)), r: (30 + rnd() * 50) * u, sp: (.08 + rnd() * .08) * (i % 2 ? 1 : -1), ph: rnd() * TAU, s: (8 + rnd() * 5) * u, fl: 1.85 + (i % 3) * .23 + (i >> 1) * .11
    }));

    const beach = (f) => shore + (H - shore) * f;
    const s = mob ? u * .8 : u * 1.12;
    L.people = mob ? [
      { kind: 'walk', x: W * .3, y: beach(.28), h: 44 * s, v: 9, look: 'woman' },
      { kind: 'walk', x: W * .7, y: beach(.3), h: 48 * s, v: -11, look: 'man', pair: true },
      { kind: 'candy', x: W * .52, y: beach(.86), h: 70 * s },
      { kind: 'ball', x: W * .82, y: beach(.78), h: 40 * s },
      { kind: 'tea', x: W * .06, y: beach(.7), h: 110 * s, bench: false }   // no bench here: it would crowd the bottle
    ] : [
      { kind: 'walk', x: W * .34, y: beach(.2), h: 46 * s, v: 13, look: 'woman' },
      { kind: 'walk', x: W * .52, y: beach(.24), h: 50 * s, v: -10, look: 'man', pair: true },
      { kind: 'walk', x: W * .74, y: beach(.18), h: 44 * s, v: 15, look: 'man', kid: true },
      { kind: 'walk', x: W * .9, y: beach(.22), h: 46 * s, v: -12, look: 'woman' },
      { kind: 'candy', x: W * .4, y: beach(.86), h: 78 * s },
      { kind: 'kite', x: W * .62, y: beach(.7), h: 46 * s },
      { kind: 'ball', x: W * .76, y: beach(.84), h: 44 * s },
      { kind: 'tea', x: W * .12, y: beach(.95), h: 74 * s }   // clear of the palm trunks
    ];
    L.canoe = mob ? { x: W * .2, y: hz + H * .07, k: u * .55 } : { x: W * .22, y: hz + H * .12, k: u };
    L.ship = { y: hz, k: mob ? u * .5 : u };
    // one character of the grid: about 250 across a laptop, 100 across a phone held upright
    G.size(W, H, mob ? W / 100 : clamp((window.devicePixelRatio >= 1.5 ? 5.1 : 6) * u, W < 900 ? 4.2 : 5, 11));
    const at = (x, y) => ({ c: Math.round(x / G.cw), r: Math.round(y / G.ch) });
    L.doors = { projects: at(W * (mob ? .8 : .87) - 42 * Math.min(1, G.cw / 6) - 4, beach(mob ? .5 : .62) - 5 * G.ch), hello: at(W * (mob ? .4 : .56) - 40 * Math.min(1, G.cw / 6), shore + (H - shore) * (mob ? .15 : .12)) };
    for (const [k, a] of [['projects', A.basket], ['hello', A.bottle]]) { const q = L.doors[k]; Object.assign(q, { x: q.c * G.cw, y: q.r * G.ch, w: a.w * G.cw, h: a.h * G.ch }); }
    const tea = L.people.find((p) => p.kind === 'tea'); L.doors.about = { x: (Math.round(tea.x / G.cw) - 1) * G.cw, y: (Math.round(tea.y / G.ch) - A.cart.h) * G.ch, w: A.cart.w * G.cw, h: A.cart.h * G.ch };
    grain(); buildStars();
    shells = Array.from({ length: mob ? 3 : 5 }, (_, i) => { const q = mob ? .22 + .5 * h2(i, 3, 91) : .25 + .54 * h2(i, 3, 91); return { x: W * q, y: shore + (H - shore) * .16 * (.3 + 1.1 * h2(i, 4, 91)), s: SHELL[i % 4], k: ['#ffe9b0', '#b85a66', '#f0c8a8'][i % 3] }; });
    buildNet();
    placeHandle();
    dispatchEvent(new CustomEvent('scene:layout'));
  }

  /* ---------- the net ---------- */
  const N = { a: 0, va: 0, target: 0, up: .28, down: -.36, drag: false, pts: [], R: 8, C: 18, sub: 0, fish: [], drips: [], ripples: [], caught: false, lowerUntil: 0, touched: false };

  function geom(a, net) {
    const k = net.k, P = { x: net.px, y: net.yw - 92 * k };
    const L1 = 270 * k, L2 = 95 * k;
    const ca = Math.cos(a), sa = Math.sin(a);
    const S = { x: P.x - L1 * ca, y: P.y - L1 * sa };
    const Q = { x: P.x + L2 * ca, y: P.y + L2 * sa };
    // the spars rotate with the beam a little
    const sp = 110 * k, dp = 46 * k, rot = a * .5, cr = Math.cos(rot), sr = Math.sin(rot);
    const TL = { x: S.x + (-sp) * cr - dp * sr, y: S.y + (-sp) * sr + dp * cr };
    const TR = { x: S.x + sp * cr - dp * sr, y: S.y + sp * sr + dp * cr };
    return { P, S, Q, TL, TR, k };
  }

  function buildNet() {
    N.a = N.target = N.up; N.va = 0;
    const g = geom(N.a, L.net), { R, C } = N;
    const span = Math.hypot(g.TR.x - g.TL.x, g.TR.y - g.TL.y), half = span / 2;
    N.pts = []; N.rest = [];
    for (let r = 0; r <= R; r++) {
      const f = 1.02 + r * .1, sag = half * Math.sqrt(1.5 * (f - 1));
      const row = [];
      for (let c = 0; c <= C; c++) {
        const q = c / C, x = g.TL.x + (g.TR.x - g.TL.x) * q, y = g.TL.y + (g.TR.y - g.TL.y) * q + sag * (1 - (2 * q - 1) ** 2);
        row.push({ x, y, px: x, py: y, wet: false });
      }
      N.pts.push(row);
    }
    N.h = []; N.v = [];
    for (let r = 0; r <= R; r++) {
      const hr = [], vr = [];
      for (let c = 0; c < C; c++) { const a = N.pts[r][c], b = N.pts[r][c + 1]; hr.push(Math.hypot(a.x - b.x, a.y - b.y)); }
      if (r < R) for (let c = 0; c <= C; c++) { const a = N.pts[r][c], b = N.pts[r + 1][c]; vr.push(Math.hypot(a.x - b.x, a.y - b.y)); }
      N.h.push(hr); N.v.push(vr);
    }
  }

  function placeHandle() {
    const g = geom(N.up, L.net);
    const x0 = g.TL.x - 30 * g.k, x1 = g.TR.x + 30 * g.k, y0 = g.S.y - 40 * g.k, y1 = g.TL.y + 150 * g.k;
    Object.assign(handle.style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px' });
    // the keyboard-only net button shows here when focused: phones just under the horizon on the right
    const hw = Math.max(hint.offsetWidth, 156);   // it is 1 px wide until focused, so plan for its shown width
    Object.assign(hint.style, L.mob
      ? { left: Math.round(W - hw - 8) + 'px', top: Math.round(L.hz + 8) + 'px' }
      : { left: Math.min(g.TL.x - 40, W * .87 - 40 - hw) + 'px', top: (y1 + 6) + 'px' });   // and left of the basket (site.js puts it at 87%)
  }

  function constrain(a, b, rest, pa, pb) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, diff = (d - rest) / d;
    if (pa && pb) return;
    if (pa) { b.x -= dx * diff; b.y -= dy * diff; }
    else if (pb) { a.x += dx * diff; a.y += dy * diff; }
    else { a.x += dx * diff * .5; a.y += dy * diff * .5; b.x -= dx * diff * .5; b.y -= dy * diff * .5; }
  }

  function stepNet(dt) {
    // the beam: a damped spring toward its target, the stones pull it home
    const k = N.drag ? 90 : (N.target === N.down ? 14 : 9), damp = N.drag ? 16 : 3.2;
    N.va += (k * (N.target - N.a) - damp * N.va) * dt;
    N.a += N.va * dt;
    if (!N.drag && N.lowerUntil && t > N.lowerUntil) { N.lowerUntil = 0; N.target = N.up; }

    const g = geom(N.a, L.net), yw = L.net.yw, grav = 900 * g.k / (L.mob ? .8 : 1);
    const { R, C, pts } = N;
    for (let r = 0; r <= R; r++) {
      pts[r][0].x = g.TL.x; pts[r][0].y = g.TL.y; pts[r][C].x = g.TR.x; pts[r][C].y = g.TR.y;
      for (let c = 1; c < C; c++) {
        const p = pts[r][c];
        let vx = p.x - p.px, vy = p.y - p.py;
        const under = p.y > yw;
        if (under) { vx *= .82; vy *= .8; }
        p.px = p.x; p.py = p.y;
        p.x += vx * .995; p.y += vy * .995 + (under ? -grav * .25 : grav) * dt * dt;
        if (under && !p.wet && vy > 1.2 && rnd() < .25) ripple(p.x, yw, 26 * g.k);
        if (!under && p.wet && r === R && rnd() < .5) N.drips.push({ x: p.x, y: p.y, vy: 0 });
        p.wet = under;
      }
    }
    for (let i = 0; i < 6; i++) {
      for (let r = 0; r <= R; r++) {
        for (let c = 0; c < C; c++) constrain(pts[r][c], pts[r][c + 1], N.h[r][c], c === 0, c + 1 === C);
        if (r < R) for (let c = 1; c < C; c++) constrain(pts[r][c], pts[r + 1][c], N.v[r][c], false, false);
      }
    }
    // fish: count time the bottom of the net spends under water
    const mid = pts[R][C >> 1];
    if (mid.y > yw) N.sub += dt;
    else if (N.sub > .5) { catchFish(); N.sub = 0; }
    else N.sub = 0;
    return g;
  }

  function catchFish() {
    N.fish = [0, 1, 2].map((i) => ({ c: (N.C >> 1) - 2 + i * 2, ph: rnd() * TAU, hop: 0, life: 14, flip: rnd() < .5 ? 1 : -1, col: ['#f2b06b', '#e8c9a8', '#f08a5d'][i] }));
    if (!N.caught) { N.caught = true; document.body.classList.add('caught'); }
  }


  /* ---------- the hour ---------- */
  // how late it is: 0 on the beach, later in each page. A wave carries the change across the grid.
  const LOST = document.body.classList.contains('lost');   // the not-found page: on a phone the sand is kept clear for its 404
  const HOUR = { '': 0, projects: .84, about: .92, hello: 1, lost: .5 };
  const eve = { from: 0, to: 0, p: 1, dir: 1, night: 0, moon: 0, moonTo: 0 };
  function goTo(id) {
    const to = HOUR[id || ''] || 0; eve.moonTo = id === 'hello' ? 1 : 0;
    if (to === eve.to) return;
    if (eve.p < 1 && to === eve.from) { eve.from = eve.to; eve.to = to; eve.p = 1 - eve.p; eve.dir = -eve.dir; }   // turned round half way: the same wave, back the way it came
    else { eve.from = eve.p < .5 ? eve.from : eve.to; eve.to = to; eve.p = 0; eve.dir = to > eve.from ? 1 : -1; }
    if (reduced) { eve.p = 1; eve.moon = eve.moonTo; }
  }
  // the edge of that wave, as a row for every column; rows below it have already changed (or above it, going back)
  let front = new Float32Array(1);
  const E = (c, r) => (eve.p >= 1 ? eve.to : (eve.dir > 0 ? r > front[c] : r < front[c]) ? eve.to : eve.from);

  /* ---------- colour of air, sea and sand, straight from the page's palette ---------- */
  const ramp = (stops) => { const o = new Float32Array(257 * 3); for (let i = 0; i <= 256; i++) { const p = i / 256; let k = 0; while (k < stops.length - 2 && p > stops[k + 1][0]) k++; const [a, x] = stops[k], [b, y] = stops[k + 1], q = clamp((p - a) / (b - a || 1)); const m = mix(rgb(x), rgb(y), q); o.set(m, i * 3); } return (p) => { const i = (clamp(p) * 256 | 0) * 3; return [o[i], o[i + 1], o[i + 2]]; }; };
  const SKY = ramp([[0, '#6a2f52'], [.32, '#b44f68'], [.7, '#f08a5d'], [.93, '#ffb76b'], [1, '#ffcf8a']]), SKYN = ramp([[0, '#21122c'], [.42, '#33193d'], [.76, '#4a2348'], [.95, '#6d3551'], [1, '#93485a']]);
  const SEA = ramp([[0, '#e98a6a'], [.1, '#c4566a'], [.4, '#7e3a5c'], [.8, '#4b2a52'], [1, '#5a3050']]), SEAN = ramp([[0, '#4a2550'], [.3, '#38203f'], [.7, '#2a1a37'], [1, '#21162e']]);
  const SAND = ramp([[0, '#b97548'], [.2, '#d69a60'], [.5, '#bf7c4e'], [1, '#7d4534']]), SANDN = ramp([[0, '#33203a'], [.4, '#2e1c34'], [1, '#1f1228']]);
  const DISC = ramp([[0, '#ffe9b0'], [.45, '#ffab3f'], [.75, '#ff8a2a'], [1, '#f0561c']]);

  /* ---------- grain: two fixed fields of numbers the materials read ---------- */
  let rnA, rnB, base, late, rhz = 0, rsh = 0, HB = 0;
  const h2 = (x, y, s = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // smooth noise between those numbers; each field is worked out once and then looked up, since the air and the sea ask for it all over the page
  const FIELD = []; const field = (s) => { const f = FIELD[s] = new Float32Array(65536); for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++) f[i++] = h2(x, y, s); return f; };
  const floor = Math.floor;
  const vn = (x, y, s = 0) => { const N = FIELD[s] || field(s), X = floor(x), Y = floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), A = X & 255, C = (X + 1) & 255, r = (Y & 255) << 8, q = ((Y + 1) & 255) << 8, m = N[r | A], n = N[q | A], k = m + (N[r | C] - m) * u; return k + (n + (N[q | C] - n) * u - k) * v; };
  function grain() {
    const { cols, rows, cw, ch } = G, n = cols * rows; rnA = new Float32Array(n); rnB = new Float32Array(n); base = new Float32Array(n * 3); late = new Float32Array(n * 3); front = new Float32Array(cols);
    rhz = Math.round(L.hz / ch); rsh = Math.round(L.shore / ch);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      rnA[i] = h2(c, r, 1); rnB[i] = h2(c, r, 2); const y = (r + .5) * ch;
      const a = r < rhz ? SKY(y / L.hz) : r < rsh ? SEA((y - L.hz) / (L.shore - L.hz)) : SAND((y - L.shore) / (H - L.shore));
      const b = r < rhz ? SKYN(y / L.hz) : r < rsh ? SEAN((y - L.hz) / (L.shore - L.hz)) : SANDN((y - L.shore) / (H - L.shore));
      for (let k = 0; k < 3; k++) { base[i * 3 + k] = a[k]; late[i * 3 + k] = b[k]; }
    }
  }
  // a cell of a material: its average colour, the character, and the colour of that character's ink.
  // the paper is set a touch the other way, so the cell as a whole keeps the colour it should have
  const CV = {}; for (let i = 0; i < 95; i++) CV[i] = 0;
  function cell(i, r, g, b, s, fr, fg, fb) {
    const F = G.fg(), B = G.bg(), j = i * 4, k = s ? CV[s] * .8 : 0;
    B[j] = clamp(r + (r - fr) * k, 0, 255); B[j + 1] = clamp(g + (g - fg) * k, 0, 255); B[j + 2] = clamp(b + (b - fb) * k, 0, 255); F[j] = clamp(fr, 0, 255); F[j + 1] = clamp(fg, 0, 255); F[j + 2] = clamp(fb, 0, 255); F[j + 3] = s;
  }
  const bitsOf = (m) => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  const c_ = (s) => [...s].map(code);
  const AIR = c_(' .-~='), RING = [c_('.-~='), c_(',///'), c_("':||"), c_('.\\\\\\\\')], FIRE = [c_('.-~=='), c_('.,///'), c_("':|||"), c_(".'\\\\\\\\\\\\")], CORE = c_(' .:*+');
  const SEAC = c_(" .-~-~="), GLINT = c_('~-='), DRY = c_("    .,.:';"), RIPPLE = c_('~-_.'), WET = c_('_-~='), LACE = c_("'.~.'");

  /* ---------- air and sun ---------- */
  function sky(d) {
    const { cols, cw, ch } = G, { sunX, sunR, hz, sunD } = L, sy = hz - sunD * .16 + L.sink, sky0 = par.y * 4 * L.u, dx0 = par.x * 8 * L.u, sN = 1 - eve.night, halo2 = sunR * 1.95;
    for (let r = 0, i = 0; r < rhz; r++) { const y = (r + .5) * ch - sky0, v = .30 * d * clamp(1 - y / (hz * .7)), ro = .16 * d * ss(.74, 1, y / hz);
      for (let c = 0; c < cols; c++, i++) {
        const e = E(c, r), j = i * 3, x = (c + .5) * cw - dx0, X = x - sunX, Y = y - sy, q = Math.sqrt(X * X + Y * Y); let R = lerp(base[j], late[j], e), Gg = lerp(base[j + 1], late[j + 1], e), Bb = lerp(base[j + 2], late[j + 2], e);
        if (v || ro) { const w = (v + ro * .6) * (1 - e) * .8; R += (42 - R) * w; Gg += (24 - Gg) * w; Bb += (56 - Bb) * w; }
        const angle = q < halo2 ? Math.atan2(Y, X) : 0, an = ((angle + Math.PI / 2) % Math.PI + Math.PI) % Math.PI, dir = (an + Math.PI / 8 + (rnA[i] - .5) * .34) / (Math.PI / 4) & 3;
        let cut = 0; if (Math.abs(q - sunR) < ch * .8) { let m = 0; for (let b = 0; b < 32; b++) { const u = X + ((b & 3) - 1.5) * cw / 4, w = Y + ((b >> 2) - 3.5) * ch / 8; if (u * u + w * w < sunR * sunR) m |= 1 << b; } cut = m >>> 0; }
        const inside = cut ? bitsOf(cut) : q < sunR ? 32 : 0, p = q / sunR; let air = [R, Gg, Bb];
        if (inside < 32) {
          const g = q < halo2 ? 1 - e : 0; let ring = 0;
          if (g) { ring = .62 * (1 - ss(.92, 1.95, p)) * g; const z = ss(1.05, 1.7, p); R += (lerp(255, 226, z) - R) * ring; Gg += (lerp(184, 108, z) - Gg) * ring; Bb += (lerp(108, 96, z) - Bb) * ring; }
          air = [R, Gg, Bb];
          if (!inside) {   // wind: long flat strokes that drift, and near the sun they bend round it
            const st = vn(x / (15 * cw) + t * .010, r * .62, 7) * .72 + vn(x / (5 * cw) - t * .014, r * 1.3, 8) * .28; let lv = clamp((st - .26) * 7.4, 0, 4) | 0, set = AIR;
            const bend = g && p < 1.9 && vn(c * .3, r * .5, 12) < 1.25 - ss(1.0, 1.9, p) * 1.1; if (bend) { const rg = q / (ch * 1.4), k = vn(Math.floor(rg) * 3.7, angle * (4 + rg * .5) + t * .05 * (Math.floor(rg) % 2 ? 1 : -1), 9); set = RING[dir]; lv = clamp(k * 5.6 - 1, 0, 3) | 0; }
            const up = (34 + lv * 9) * (1 - e * .62); cell(i, R, Gg, Bb, set[lv], Math.min(255, R + up), Math.min(255, Gg + up * 1.05), Math.min(255, Bb + up * .75)); continue;
          }
        }
        // the sun: strokes run round it, open and pale in the middle where the name is, tight at the rim
        let [a, b, f] = DISC(p); if (e) { a = lerp(a, 214, e * .85); b = lerp(b, 98, e * .85); f = lerp(f, 66, e * .85); a = lerp(a, air[0], e * .35); b = lerp(b, air[1], e * .35); f = lerp(f, air[2], e * .35); }
        if (inside < 32) {   // on the rim itself: the character that has the shape of whichever side is smaller
          const small = inside > 16 ? ~cut >>> 0 : cut, one = [a, b, f], P = inside > 16 ? one : air, I = inside > 16 ? air : one, F = G.fg(), B = G.bg(), k = i * 4, w = Math.min(inside, 32 - inside) / 32 * .7; for (let z = 0; z < 3; z++) { B[k + z] = P[z] + (I[z] - P[z]) * w; F[k + z] = I[z]; } F[k + 3] = Glyph.match(small, 1); continue; }
        const bandN = Math.floor(q / (ch * 1.25)), tw = vn(bandN * 7.1 + 3, angle * (3 + bandN * .9) + (bandN % 2 ? 1 : -1) * t * .10, 5), lv = clamp(ss(.30, 1, p) * 2.5 + tw * 2.6 - .7, 0, 4) | 0, s = p < .34 ? (tw > .6 ? CORE[tw > .78 ? 3 : 2] : 0) : FIRE[dir][lv], hot = tw > .52 ? 1 : 0;
        if (hot && p > .5) cell(i, a, b, f, s, Math.min(255, a + 20), Math.min(255, b + 62), Math.min(255, f + 58)); else cell(i, a, b, f, s, a - 26 * p, b - 62 * p, f - 40 * p);
      } }
  }
  const put = (x, y, s, col, a = 1, paper) => { const c = Math.floor(x / G.cw), r = Math.floor(y / G.ch); if (c >= 0 && r >= 0 && c < G.cols && r < G.rows) G.put(c, r, code(s), rgb(col), paper ? rgb(paper) : null, a); };
  const word = (x, y, s, col, a = 1) => { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') put(x + i * G.cw, y, s[i], col, a); };
  const at = (art, c, r, a = 1, dim) => G.stamp(Math.round(c), Math.round(r), art, art.ink || { '.': [INK] }, a, dim === undefined ? eve.night * .55 : dim, [30, 16, 34]);
  // the sky's own drawing: streaks of cloud lit from below, stars, birds
  const RIM = { '#9a4a6a': '#d96a5e', '#d96a5e': '#ffab3f', '#ffb76b': '#ffe9b0' };
  function clouds(dx, dy) {
    for (const k of L.clouds) {
      const x = ((k.x + (reduced ? 0 : t * k.sp)) % 1.3) * W * 1.1 - W * .2 + dx, w = k.len * W, r = Math.round((k.y + dy) / G.ch), c0 = Math.round(x / G.cw), n = Math.round(w / G.cw);
      for (let i = 0; i < n; i++) { const c = c0 + i, u = i / n, q = Math.min(u, 1 - u) * n; if (c < 0 || c >= G.cols || r < 0 || r >= rhz) continue; const e = E(c, r), a = clamp(q / 5 + .25) * (1 - e * .7), near = 1 - Math.min(1, Math.abs(c * G.cw - L.sunX) / (W * .55));
        G.put(c, r, code(q < 2 ? '-' : (i * 7 + r) % 11 < 3 ? '~' : '='), rgb(near > .45 && !e ? RIM[k.c] : k.c), null, a); { const B = G.bg(), j = (r * G.cols + c) * 4, K = rgb(k.c); for (let z = 0; z < 3; z++) B[j + z] += (K[z] - B[j + z]) * a * .42; }
        if (u > .15 && u < .65 && k.th > 4 * L.u) G.put(c, r - 1, code((i * 5) % 7 < 2 ? '-' : '~'), rgb(k.c), null, a * .75); }
    }
  }
  let stars = [], nstars = [];
  function buildStars() {
    let s = 2026; const r = () => ((s = (s * 69621) % 2147483647) / 2147483647); stars = []; nstars = [];
    const n = L.mob ? 7 : 12; for (let i = 0; i < 300 && stars.length < n; i++) { const x = W * (.04 + r() * .92), y = L.hz * (.08 + r() ** 1.4 * .34); if (Math.hypot(x - L.sunX, (y - L.hz + L.sunD * .16) * 1.15) < L.sunR * 1.5) continue; stars.push({ x, y, on: .16 + stars.length / n * .62, ph: r() * TAU, sp: .5 + r() * 1.2 }); }
    for (let i = 0; i < (L.mob ? 46 : 90); i++) nstars.push({ x: r() * W, y: r() ** 1.3 * L.hz * .86, ph: r() * TAU, sp: .4 + r() * 1.3, k: r() });
  }
  function starlight(d, dx, dy) {
    for (const s of stars) { const v = clamp((d - s.on) / .1) * (1 - eve.night); if (v > .05) put(s.x + dx, s.y + dy, '.', '#fff4e6', v * (.6 + .4 * Math.sin(t * s.sp + s.ph))); }
    const br = reduced ? .5 : .5 + .5 * Math.sin(t * .8), ex = W * (L.mob ? .26 : .335) + dx, ey = L.hz * (L.mob ? .22 : .2) + dy; put(ex, ey, br > .6 ? '*' : '+', '#fff4e6', .75 + .25 * br);
    for (const s of nstars) { const c = s.x / G.cw | 0, r = s.y / G.ch | 0, e = E(c, r); if (e < .5) continue; const f = Math.sin(t * s.sp + s.ph), a = (.35 + .5 * s.k) * (.75 + .25 * f); put(s.x, s.y, s.k > .86 ? (f > .3 ? '*' : '+') : s.k > .5 ? '.' : "'", s.k > .7 ? '#ffe9b0' : '#d9c4e0', a); }
  }
  const WING = [['\\', 'v', '/'], ['-', 'v', '-'], ['/', '^', '\\']];
  const bird = (x, y, s, pose, col, a) => { const w = WING[pose]; if (s < G.cw * 1.1) { put(x, y, pose === 2 ? '^' : pose ? '-' : 'v', col, a); return; } put(x - G.cw, y, w[0], col, a); put(x, y, w[1], col, a); put(x + G.cw, y, w[2], col, a); };
  function birds() { for (const b of L.birds) { const a = b.ph + (reduced ? 0 : t * b.sp), f = reduced ? 0 : Math.sin(t * b.fl * 1.5 + b.ph); bird(b.cx + Math.cos(a) * b.r, b.cy + Math.sin(a) * b.r * .4, b.s, f > .4 ? 0 : f < -.4 ? 2 : 1, '#3a1c1f', .9 * (1 - eve.night * .8)); } }
  // now and then a few far-off birds cross the whole sky, slowly, and once in a while a loose V of them
  const flock = { next: 7 + arnd() * 6, birds: null, v: 0 };
  function farBirds(dt) {
    if (reduced || eve.night > .5) return;
    if (!flock.birds) {
      if (t < flock.next) return; const dir = arnd() < .5 ? 1 : -1, vee = ++flock.v % 4 === 3, n = vee ? (L.mob ? 5 : 7) : 2 + (arnd() < .45), y = L.hz * (.14 + arnd() * .26), sp = W / (42 + arnd() * 22), g = Math.max(L.u, .7);
      flock.birds = Array.from({ length: n }, (_, i) => { const k = vee ? (i + 1) >> 1 : i; return { x: (dir > 0 ? -20 : W + 20) - dir * k * (vee ? 15 : 14 + arnd() * 12) * g, y: y + (vee ? (i % 2 ? -1 : 1) * k * 9 * g : i ? (arnd() - .5) * 18 * g : 0), v: dir * sp * (vee ? 1 : 1 + (arnd() - .5) * .06), ph: arnd() * 3, k }; });
    }
    let gone = 0;
    for (const b of flock.birds) { b.x += b.v * dt; b.ph += dt; if ((b.v > 0 && b.x > W + 30) || (b.v < 0 && b.x < -30)) { gone++; continue; } const f = Math.sin(b.ph * 5 - b.k); bird(b.x, b.y, 0, b.ph % 5 > 3 ? 1 : f > .35 ? 0 : f < -.35 ? 2 : 1, '#3a1824', .75); }
    if (gone === flock.birds.length) { flock.birds = null; flock.next = t + 24 + arnd() * 34; }
  }
  const gull = { next: 4 + arnd() * 4, b: null };
  function gulls(dt) {
    if (reduced || eve.night > .5) return;
    if (!gull.b) { if (t < gull.next) return; const dir = arnd() < .5 ? 1 : -1; gull.b = { x: dir > 0 ? -40 : W + 40, y: L.hz * (.5 + arnd() * .28), v: dir * W / (11 + arnd() * 5), ph: arnd() * 3, dir }; }
    const b = gull.b; b.x += b.v * dt; b.ph += dt; if ((b.v > 0 && b.x > W + 50) || (b.v < 0 && b.x < -50)) { gull.b = null; gull.next = t + 16 + arnd() * 22; return; }
    const cyc = b.ph % 3.4, p = cyc < 1.6 ? [0, 1, 2, 1][Math.floor(cyc / .16) % 4] : 1, s = [['\\', '_', 'o', '_', '/'], ['-', '=', 'o', '=', '-'], ['/', '"', 'o', '"', '\\']][p], y = b.y + Math.sin(b.ph * 1.3) * 3 * L.u;
    s.forEach((q, i) => put(b.x + (i - 2) * G.cw, y, q, '#fff4e6')); put(b.x + b.dir * G.cw * 3, y, b.dir > 0 ? '>' : '<', '#c4501c');
  }
  function moon() {
    if (eve.moon <= .01) return; const x = W / 2, y = lerp(-60, L.moonY || 150, ss(0, 1, eve.moon)), R = (L.mob ? 30 : 36), cx = Math.round(x / G.cw), cy = Math.round(y / G.ch), rx = R / G.cw, ry = R / G.ch;
    for (let r = Math.floor(-ry * 1.7); r <= ry * 1.7; r++) for (let c = Math.floor(-rx * 1.7); c <= rx * 1.7; c++) { const q = Math.hypot(c / rx, r / ry), C = cx + c, Rr = cy + r; if (C < 0 || Rr < 0 || C >= G.cols || Rr >= G.rows) continue;
      if (q > 1) { if (q < 1.7 && h2(c, r, 77) > .45) G.put(C, Rr, code(q < 1.3 ? ':' : '.'), rgb('#c4566a'), null, .5 * (1.7 - q)); continue; }
      const lit = clamp(.62 - (c / rx) * .28 - (r / ry) * .34), cr = vn(c * .55 + 9, r * .9 + 4, 71), hole = cr > .60; const col = mix([150, 140, 176], [255, 246, 226], clamp(lit + .25 - (hole ? .3 : 0))), s = hole ? (cr > .7 ? '@' : 'o') : lit > .7 ? '.' : lit > .45 ? ':' : lit > .25 ? '+' : '#';
      G.put(C, Rr, code(s), mix(col, [120, 100, 150], .42), col); }
  }

  /* ---------- water ---------- */
  function sea() {
    const { cols, cw, ch } = G, { sunX, sunR, hz, shore } = L, sinkN = 1 - eve.night * .72;
    for (let r = rhz; r < rsh + 1 && r < G.rows; r++) { const y = (r + .5) * ch, u = clamp((y - hz) / (shore - hz)), z = 1 / (.10 + u), k = 2.2 * z, sp = (.35 + .9 * u);
      const spread = sunR * (.30 + .30 * u), off = Math.floor(h2(r, 5, 33) * 9);
      for (let c = 0; c < cols; c++) { const i = r * cols + c, j = i * 3, e = E(c, r), x = (c + .5) * cw, X = x - sunX;
        let R = lerp(base[j], late[j], e), Gg = lerp(base[j + 1], late[j + 1], e), Bb = lerp(base[j + 2], late[j + 2], e);
        const q = Math.sqrt(X * X * .8 + (y - hz) * (y - hz)) / (sunR * 1.9); if (q < 1) { const z = ss(0, .7, q), a = .72 * (1 - ss(0, 1, q)) * (1 - e * .82); R += (lerp(252, 186, z) - R) * a; Gg += (lerp(150, 76, z) - Gg) * a; Bb += (lerp(98, 104, z) - Bb) * a; }
        // swell: three trains of waves, squeezed toward the horizon; the crest decides the character
        const px = x / W * (L.mob ? 9 : 18), w = Math.sin(px * (1.2 + k * .16) + r * 2.4 + t * sp) * .5 + Math.sin(px * 2.7 - r * 1.7 + t * sp * .8) * .3 + (vn(px * 1.6 + t * .15, r * .9 + t * .05, 21) - .5) * 1.1;
        let s = w > .62 ? 6 : w > .36 ? 5 : w > .10 ? 4 : w > -.12 ? 2 : w > -.34 ? 1 : 0; const lift = (w * 26 + 30) * (1 - e * .5);
        let f0 = R + lift + 10, f1 = Gg + lift * .75 + 6, f2 = Bb + lift * .8 + 8;
        // the road of light: loose dashes that open and close, close together at the horizon and scattered nearer the beach
        const wide = sunR * (.34 + .34 * u), path = Math.exp(-1.6 * ((X + w * 16 * L.u) / wide) ** 2), run = Math.round(5 - 1 * u), slot = Math.floor((c + r * 7 + off) / run), life = path > .14 ? h2(slot, r, 31) + .34 * Math.sin(t * (.7 + h2(slot, r, 32)) + slot * 2.1) : 0, gl = path * (1.02 - .42 * u) - (1 - life) * .62;
        if (gl > .12 && path > .14 && !((c + r * 7 + off) % run === run - 1 && u > .12)) { const h = ss(.12, .5, gl), hot = u < .16 ? [255, 233, 176] : u < .42 ? [255, 207, 138] : u < .7 ? [255, 183, 107] : [240, 148, 98]; if (e) { hot[0] = lerp(hot[0], 216, e); hot[1] = lerp(hot[1], 138, e); hot[2] = lerp(hot[2], 98, e); }
          const m = (.10 + .26 * h) * (1 - .35 * u) * (1 - .55 * e); R += (hot[0] - R) * m; Gg += (hot[1] - Gg) * m; Bb += (hot[2] - Bb) * m; cell(i, R, Gg, Bb, GLINT[h > .7 ? 2 : h > .3 ? 1 : 0], lerp(Math.min(255, hot[0] + 14), R, e * .45), lerp(Math.min(255, hot[1] + 14), Gg, e * .45), lerp(Math.min(255, hot[2] + 20), Bb, e * .45)); continue; }
        cell(i, R, Gg, Bb, SEAC[s], Math.min(255, f0), Math.min(255, f1), Math.min(255, f2)); }
    }
    // the line where sea meets sky, and the sun melting into it
    const r = rhz; for (let c = 0; c < cols; c++) { const e = E(c, r), n = Math.exp(-Math.pow((c * cw - sunX) / sunR, 2)); G.put(c, r, code((c * 7 + (t * 1.5 | 0)) % 9 < 2 ? '-' : '='), mix([255, 214, 160], [200, 122, 90], e), null, (.42 + .5 * n) * (1 - e * .4)); }
    const dy = L.sunD * .16 - L.sink; if (Math.abs(dy) < sunR) { const half = Math.sqrt(sunR * sunR - dy * dy); for (let k = 0; k < (L.mob ? 2 : 3); k++) { const hw = half * (.92 - k * .26) * (reduced ? 1 : 1 + .05 * Math.sin(t * .45 + k * 2.4)), wob = reduced ? 0 : Math.sin(t * (.6 + k * .21) + k * 1.9) * cw * (1 + k), a = Math.round((sunX - hw + wob) / cw), b = Math.round((sunX + hw + wob) / cw);
      for (let c = a; c <= b; c++) { const q = Math.abs((c - (a + b) / 2) / ((b - a) / 2 || 1)); if (k && (c + k * 3) % 5 === 0) continue; G.put(c, r + k, code(q > .72 ? '~' : '='), rgb(q > .72 ? '#f0561c' : q > .36 ? '#ffab3f' : '#ffe9b0'), null, (1 - eve.night * .5) * (k > 1 ? .8 : 1)); { const j = ((r + k) * G.cols + c) * 4, B = G.bg(); if (c >= 0 && c < G.cols) for (let z = 0; z < 3; z++) B[j + z] += (rgb(q > .72 ? '#d9603c' : q > .36 ? '#f58a34' : '#ffc262')[z] - B[j + z]) * (.55 - k * .14) * (1 - q * .6) * (1 - eve.night * .5); } } } }
  }
  const sparks = []; function spark() {
    if (reduced) return; for (let i = 0; i < (L.mob ? 8 : 14); i++) { const p = Math.floor(t * 5 + i * 1.37), u = h2(p, i, 41) ** 1.5, q = (t * 5 + i * 1.37) % 1; if (q > .6) continue; const half = L.sunR * (.16 + .5 * u); put(L.sunX + (h2(p, i, 42) + h2(p, i, 43) - 1) * half, L.hz + 8 + u * (L.shore - L.hz - 16), q < .2 ? '+' : '*', '#fff4e6', (1 - eve.night * .7)); }
  }

  /* ---------- sand ---------- */
  const edge = (x, r, tt = t) => L.shore + r + Math.sin(x * .012 + tt * .4) * 3 + Math.sin(x * .031 - tt * .23) * 2;
  let wetW = 0, peak = { r: 0, t: 0 }, prevW = 0;
  function sand(wv, reach, dt) {
    const { cols, cw, ch } = G, { sunX, sunR, shore } = L, band = H - shore, rw = band * .16; wetW = Math.max(wv, wetW - dt * .07); if (reduced) wetW = .9;
    if (wv < prevW && prevW > .9) { peak.r = rw * prevW; peak.t = t; } prevW = wv; const age = t - peak.t;
    for (let c = 0; c < cols; c++) { const x = (c + .5) * cw, X = x - sunX, eg = edge(x, reach), wg = edge(x, rw * wetW), tg = edge(x, peak.r || rw * .9, peak.t);
      for (let r = Math.max(rsh, 0); r < G.rows; r++) { const i = r * cols + c, j = i * 3, y = (r + .5) * ch, e = E(c, r), f = clamp((y - shore) / band); let R = lerp(base[j], late[j], e), Gg = lerp(base[j + 1], late[j + 1], e), Bb = lerp(base[j + 2], late[j + 2], e);
        if (y < eg) {   // water running up
          const d = eg - y, w = vn(x / 40 + t * .5, r * .8 - t * .3, 51); { const z = .35 + .65 * clamp(d / (ch * 2.2)); R = lerp(R, lerp(126, 40, e), z); Gg = lerp(Gg, lerp(56, 26, e), z); Bb = lerp(Bb, lerp(92, 52, e), z); } const m = Math.exp(-((X / (sunR * .62)) ** 2)) * (1 - e * .7); R += (236 - R) * m * .5; Gg += (138 - Gg) * m * .5; Bb += (98 - Bb) * m * .5;
          if (y + ch > eg || d < ch * .5) { const fr = clamp((eg - (y - ch / 2)) / ch), a = (.40 + .45 * wv) * (1 - e * .55) * (.55 + .6 * vn(x / 26, 3 + t * .12, 52)), s = fr < .35 ? '"' : fr < .62 ? '~' : rnA[i] > .5 ? '_' : '-'; const T = [250, 224, 204]; const wm = a * .4; R += (T[0] - R) * wm; Gg += (T[1] - Gg) * wm; Bb += (T[2] - Bb) * wm; cell(i, R, Gg, Bb, code(s), lerp(R, 255, .4 + a * .6), lerp(Gg, 240, .4 + a * .6), lerp(Bb, 224, .4 + a * .6)); }
          else if (d < ch * 3 && rnB[i] + w * .6 > 1.05) cell(i, R, Gg, Bb, LACE[rnA[i] * 5 | 0], lerp(255, 120, e), lerp(226, 92, e), lerp(204, 130, e));
          else cell(i, R, Gg, Bb, w > .56 ? code('~') : w > .38 ? code('-') : code('_'), R + 42 * (1 - e * .6), Gg + 34 * (1 - e * .6), Bb + 30 * (1 - e * .6)); continue; }
        const wet = y < wg ? .5 + .5 * clamp((wg - y) / rw) : 0, sun = Math.exp(-((X / (sunR * (wet ? .55 : 1.0))) ** 2)) * clamp(1 - f / .30) * (1 - e * .85);
        if (wet) { const k = wet * .52; R = lerp(R, 92, k); Gg = lerp(Gg, 50, k); Bb = lerp(Bb, 58, k); } R += (255 - R) * sun * (wet ? .62 : .34); Gg += (190 - Gg) * sun * (wet ? .55 : .34); Bb += (118 - Bb) * sun * (wet ? .4 : .28);
        if (wet) { const w = vn(x / 34, r * 1.7 + Math.floor(t * 1.6) * .21, 53), a = 20 + 60 * sun; cell(i, R, Gg, Bb, w > .60 ? WET[3] : w > .46 ? WET[1] : w > .34 ? WET[0] : 0, Math.min(255, R + a), Math.min(255, Gg + a * .75), Math.min(255, Bb + a * .5)); continue; }
        // dry: combed by the wind into low ridges near the water, loose grains nearer you
        const rd = Math.sin(y * (.30 - .12 * f) + Math.sin(x * .008 + r * .5) * 2.2 + vn(x / 90, r * .3, 55) * 5), g = rnA[i], up = rd > .72; let s = 0, d = 0;
        if (up && vn(x / 30, r * 2.1, 56) > .42) { s = RIPPLE[g > .8 ? 1 : g > .22 ? 0 : 3]; d = 24; } else if (g > .52 - f * .16) { s = DRY[(g * 97 | 0) % 10]; d = rnB[i] > .7 ? 34 : -30; }
        if (Math.abs(y - tg) < ch * .55 && age < 6 && rnB[i] > .24) { s = code(rnA[i] > .5 ? '-' : '.'); d = -46 * (1 - age / 6); }
        d *= 1 - e * .7; cell(i, R + (up ? 6 : 0) * (1 - e), Gg + (up ? 4 : 0) * (1 - e), Bb, s, clamp(R + d, 0, 255), clamp(Gg + d * .85, 0, 255), clamp(Bb + d * .7, 0, 255)); }
    }
  }
  // long evening shadows fall toward you and lean away from the sun: the sand's own characters, darker
  function shade(x, y, w, len, a = .8) {
    if (eve.night > .6) return; a *= .62 * (1 - eve.night); const lean = (x - L.sunX) / W * len * 1.8, F = G.fg(), B = G.bg();
    for (let r = Math.floor(y / G.ch); r * G.ch < y + len && r < G.rows; r++) { const q = clamp(((r + .5) * G.ch - y) / len), m = x + lean * q, hw = w * (.5 + .2 * q); if (r < 0) continue;
      for (let c = Math.floor((m - hw) / G.cw); c <= (m + hw) / G.cw; c++) { if (c < 0 || c >= G.cols) continue; const i = (r * G.cols + c) * 4, cover = clamp((Math.min((c + 1) * G.cw, m + hw) - Math.max(c * G.cw, m - hw)) / G.cw), k = a * (q < .6 ? 1 - q * .5 : (1 - q) * 1.75) * cover; if (k <= .03) continue;
        for (let j = 0; j < 3; j++) { const T = [106, 51, 40][j]; B[i + j] += (T - B[i + j]) * k; F[i + j] = B[i + j] * (1 - .25 * k); } if (k > .3) F[i + 3] = code(q < .5 ? ':' : '.'); } }
  }
  const steps = { list: null, laid: 0, next: 1.5 };
  function prints(dt, reach) {
    if (!steps.list) { if (t < steps.next && !reduced) return; const dir = arnd() < .5 ? 1 : -1, n = L.mob ? 12 : 20, x0 = W * (dir > 0 ? .1 + arnd() * .2 : .9 - arnd() * .2), gap = Math.max(G.cw * 3, 19 * Math.max(L.u, .7)), y0 = L.shore + (H - L.shore) * (.14 + arnd() * .08); steps.list = Array.from({ length: n }, (_, i) => ({ x: x0 + dir * i * gap, y: y0 + (i % 2) * G.ch, a: reduced ? 1 : 0, s: dir > 0 ? (i % 2 ? ',' : "'") : (i % 2 ? '.' : '`') })); steps.laid = 0; }
    let left = 0; steps.laid += dt * 1.9; steps.list.forEach((s, i) => { if (!reduced) { if (i < steps.laid && !s.done) { s.a = Math.min(1, s.a + dt * 3); if (s.a >= 1) s.done = true; } if (s.done && s.y < edge(s.x, reach)) s.wet = true; if (s.wet) s.a = Math.max(0, s.a - dt * 1.4); else if (s.done && steps.laid > steps.list.length + 14) s.a = Math.max(0, s.a - dt * .3); } if (i >= steps.laid || s.a > 0) left++; if (s.a > .05) put(s.x, s.y, s.s, '#4a241d', .85 * s.a * (1 - eve.night * .7)); });
    if (!left) { steps.list = null; steps.next = t + 18 + arnd() * 20; }
  }
  let shells = []; const SHELL = ['@', '(', '&', '6'];
  function shell(reach) { for (const s of shells) { const wet = edge(s.x, reach) >= s.y; put(s.x, s.y, s.s, wet ? '#b85a66' : s.k, wet ? .6 : 1 - eve.night * .6); if (!wet && s.s === '(') put(s.x + G.cw, s.y, ')', s.k, .7 * (1 - eve.night * .6)); } }

  /* ---------- wood and rope: the fishing nets ---------- */
  function ripple(x, y, max) { if (N.ripples.length < 40) N.ripples.push({ x, y, r: 2, max, a: .5 }); }
  const DUSKINK = [23, 12, 24], inkAt = (c) => mix(rgb(c), DUSKINK, eve.night);
  function frame(g, yw, col, lw, a = 1) {
    const k = g.k, dk = yw - 58 * k, w = (v, min) => Math.max(min, v * k * lw), big = k > .5, O = { a, lit: mix(rgb(col), [138, 74, 46], a < 1 ? 0 : .75 * (1 - eve.night * .8)), fill: () => '=' };
    const K = rgb(col), wood = (c, r, s, warm) => { if (c < 0 || r < 0 || c >= G.cols || r >= G.rows) return; const j = (r * G.cols + c) * 4, B = G.bg(); for (let z = 0; z < 3; z++) B[j + z] += (K[z] - B[j + z]) * .82; G.put(c, r, code(s), warm ? O.lit : K, null); };
    for (let i = -3; i <= 4; i++) { if (!big && i % 2) continue; const c = Math.floor((g.P.x + i * 22 * k) / G.cw); for (let r = Math.round(dk / G.ch); r <= (yw + 6 * k) / G.ch; r++) wood(c, r, (r + i) % 4 ? '|' : 'H', 1); }
    G.ink(col, O); G.poly([g.P.x - 75 * k, dk - 5 * k, g.P.x + 100 * k, dk - 5 * k, g.P.x + 100 * k, dk + 3 * k, g.P.x - 75 * k, dk + 3 * k]); if (!big) G.line(g.P.x - 75 * k, dk, g.P.x + 100 * k, dk, 1.6); G.done();
    ropeStart(); rope(g.P.x - 18 * k, dk, g.P.x, g.P.y, col, big ? .6 : .2); rope(g.P.x, g.P.y, g.P.x + 18 * k, dk, col, big ? .6 : .2);
    ropeStart(); if (big) { const h = Math.max(4 * k * lw, G.ch * .42); rope(g.Q.x, g.Q.y - h, g.S.x, g.S.y - h * .5, col, .5); rope(g.Q.x, g.Q.y + h, g.S.x, g.S.y + h * .5, col, .85); } else rope(g.Q.x, g.Q.y, g.S.x, g.S.y, col, .5);
    const ext = .35; ropeStart(); rope(g.TL.x, g.TL.y, g.S.x + (g.S.x - g.TL.x) * ext, g.S.y + (g.S.y - g.TL.y) * ext, col, big ? .5 : .15); rope(g.TR.x, g.TR.y, g.S.x + (g.S.x - g.TR.x) * ext, g.S.y + (g.S.y - g.TR.y) * ext, col, big ? .5 : .15);
    const top = { x: g.P.x + (g.S.x - g.P.x) * .45, y: g.P.y + (g.S.y - g.P.y) * .45 - 30 * k };
    ropeStart(); for (const [p, q] of [[g.P, top], [top, g.S], [top, g.TL], [top, g.TR]]) rope(p.x, p.y, q.x, q.y, col, .06);
    for (const [f, len] of [[.35, 40], [.55, 62], [.72, 30], [.9, 52], [1, 74]]) { const x = g.P.x + (g.Q.x - g.P.x) * f, y = g.P.y + (g.Q.y - g.P.y) * f, r = Math.round((y + (len + 5) * k) / G.ch); if (!big) continue;
      for (let q = Math.round(y / G.ch) + 1; q < r; q++) put(x, (q + .5) * G.ch, '|', inkAt('#3a1c1f')); put(x - G.cw * .5, (r + .5) * G.ch, '(', col, 1, inkAt('#2b1514')); put(x + G.cw * .5, (r + .5) * G.ch, ')', inkAt('#8a4a2e'), 1, inkAt('#2b1514')); }
  }
  // a rope one character thick: each cell takes the character of the rope's own slope, and a + where two cross
  let ropes = 1, seen = null;
  function ropeStart() { if (!seen || seen.length !== G.cols * G.rows) seen = new Uint16Array(G.cols * G.rows); ropes = (ropes + 1) & 65535 || 1; }
  function rope(x0, y0, x1, y1, col, pad = .3, a = 1, below = 1e9) {
    x0 /= G.cw; x1 /= G.cw; y0 /= G.ch; y1 /= G.ch; const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.01)), sl = dy / (Math.abs(dx) + 1e-6) * Math.sign(dx || 1), K = rgb(col), B = G.bg();
    for (let i = 0; i <= n; i++) { const x = x0 + dx * i / n, y = y0 + dy * i / n, c = Math.floor(x), r = Math.floor(y); if (c < 0 || r < 0 || c >= G.cols || r >= G.rows || y * G.ch > below) continue; const k = r * G.cols + c, f = y - r; let s;
      if (Math.abs(sl) < .42) s = f < .30 ? "'" : f < .72 ? '-' : '_'; else if (Math.abs(sl) > 2.4) s = '|'; else s = sl > 0 ? '\\' : '/';
      if (seen[k] === ropes) { const was = G.fg()[k * 4 + 3], now = code(s); if (was !== now && (s === '|' || s === '-' || s === '_') !== (was === code('/') || was === code('\\')) && (Math.abs(sl) < .42) !== (was === code('-') || was === code('_') || was === code("'"))) G.put(c, r, code('+'), K, null, a); continue; } seen[k] = ropes;
      for (let z = 0; z < 3; z++) B[k * 4 + z] += (K[z] - B[k * 4 + z]) * pad * a; G.put(c, r, code(s), K, null, a); }
  }
  // the two nets far off are small enough to letter by hand
  function farNet(n) { const f = L.mob ? A.farnetS : A.farnet; at({ ...f, ink: { '.': ['#4a2030'], p: ['#4a2030', '#5a2a3c'] } }, n.x / G.cw - f.at, n.yw / G.ch - f.h + 1, .92, eve.night * .5); }
  function drawNet(g) {
    frame(g, L.net.yw, inkAt(INK), 1); const { R, C, pts } = N, yw = L.net.yw, wide = Math.hypot(pts[0][C].x - pts[0][0].x, pts[0][C].y - pts[0][0].y), sc = Math.max(2, Math.round(G.cw * 3 / (wide / C))), sr = Math.max(2, Math.round(G.ch * 2.1 / (Math.abs(pts[R][C >> 1].y - pts[0][C >> 1].y) / R + 1)));
    ropeStart(); const K = inkAt(INK), under = pts[R][C >> 1].y > yw;
    for (let r = sr; r <= R + sr - 1; r += sr) { const q = Math.min(r, R); for (let c = 1; c <= C; c++) rope(pts[q][c - 1].x, pts[q][c - 1].y, pts[q][c].x, pts[q][c].y, K, .05, 1, under ? yw : 1e9); }
    for (let c = 0; c <= C; c += sc) for (let r = 1; r <= R; r++) rope(pts[r - 1][c].x, pts[r - 1][c].y, pts[r][c].x, pts[r][c].y, K, c && c < C ? .05 : .28, 1, under ? yw : 1e9);
    for (let c = 1; c <= C; c++) rope(pts[0][c - 1].x, pts[0][c - 1].y, pts[0][c].x, pts[0][c].y, K, .28);
    for (const f of N.fish) { const p = pts[R][f.c]; if (!reduced) f.ph += .1; const hop = Math.max(0, Math.sin(f.ph * .7)) ** 6 * 12 * g.k; word(p.x - G.cw, p.y - G.ch * .6 - hop, f.flip * (hop > 1 ? -1 : 1) > 0 ? '><>' : '<><', f.col); }
  }

  /* ---------- people: a round head, cloth and limbs, dark against the light with one warm edge ---------- */
  const sunSide = (x) => (x < L.sunX ? 1 : -1);
  // a figure is lettered to fit its height: a head, shoulders, cloth, and legs that take four different steps
  const WALK = [['/', '\\'], ['|', '\\'], ['|', '|'], ['/', '|']];
  function person(x, y, h, o = {}) {
    if (eve.night > .97) return; const n = Math.max(4, Math.round(h / G.ch)), big = n >= 5, w = big ? 2 : 1, c = Math.round(x / G.cw - w / 2), r0 = Math.round(y / G.ch) - n, a = 1 - eve.night * .35, k = sunSide(x), woman = o.look === 'woman', step = o.ph === undefined ? -1 : Math.floor(((o.ph / TAU) % 1 + 1) % 1 * 4), legs = Math.max(1, Math.round(n * (woman ? .16 : .42)));
    const K = inkAt(INK), LIT = mix(rgb('#ffb76b'), DUSKINK, eve.night), COAT = inkAt(o.cloth || '#5a2c24');
    const solid = (cc, r, s) => { G.put(cc, r, code(s), COAT, K, a); }, limb = (cc, r, s, warm, pad = .22) => { if (cc < 0 || r < 0 || cc >= G.cols || r >= G.rows) return; const B = G.bg(), j = (r * G.cols + cc) * 4; for (let z = 0; z < 3; z++) B[j + z] += (K[z] - B[j + z]) * pad * a; G.put(cc, r, code(s), warm ? LIT : K, null, a); };
    const arm = (r, l, rr) => { for (const [cc, s, warm] of [[c - 1, l, k < 0], [c + w, rr, k > 0]]) G.put(cc, r, code(s), warm ? LIT : COAT, K, a); }; const edgeOf = (r, l, rr) => { limb(c - 1, r, l, k < 0); limb(c + w, r, rr, k > 0); };
    if (big) { G.put(c, r0, code('('), k < 0 ? LIT : COAT, K, a); G.put(c + 1, r0, code(')'), k > 0 ? LIT : COAT, K, a); if (woman) limb(o.dir > 0 ? c - 1 : c + 2, r0 + 1, o.dir > 0 ? ')' : '(', 0); } else G.put(c, r0, code(woman ? '@' : 'O'), LIT, K, a);
    const top = r0 + 1, hip = r0 + n - legs;
    for (let r = top; r < hip; r++) { const q = (r - top) / Math.max(1, hip - top - 1); for (let i = 0; i < w; i++) solid(c + i, r, (r + i) & 1 ? '#' : 'H');
      if (r === top) edgeOf(r, '/', '\\'); else if (big && r === top + 1 && !woman) arm(r, '/', '\\'); else if (woman) { if (q > .45) edgeOf(r, '/', '\\'); } else if (!o.noArms && q < .8) { if (step === 0 || step === 3) limb(c - 1, r, '/', k < 0); else limb(c - 1, r, '|', k < 0); if (step === 0 || step === 1) limb(c + w, r, '\\', k > 0); else limb(c + w, r, '|', k > 0); } }
    for (let r = hip; r < r0 + n; r++) { const last = r >= r0 + n - Math.max(1, legs >> 1), f = WALK[step < 0 ? 2 : step]; if (w === 1) { if (step < 0 || !last || step === 2) solid(c, r, 'H'); else { limb(c + (f[0] === '/' ? -1 : 0), r, f[0], k < 0); limb(c + (f[1] === '\\' ? 1 : 0), r, f[1], k > 0); } } else if (r === hip && legs > 2) { solid(c, r, 'H'); solid(c + 1, r, 'H'); } else if (!last || step < 0 || step === 2) { const foot = r === r0 + n - 1 && step < 0; limb(c, r, step < 0 && !last ? '|' : '|', k < 0, .85); limb(c + 1, r, '|', k > 0, .85); if (foot) { limb(c - 1, r, '_', 0, .1); limb(c + 2, r, '_', 0, .1); } } else { limb(c - (f[0] === '/' ? 1 : 0), r, f[0], k < 0, .3); limb(c + 1 + (f[1] === '\\' ? 1 : 0), r, f[1], k > 0, .3); } }
  }
  function steam(x, y, n, ph, sp = .35) { if (reduced) return; for (let i = 0; i < n; i++) { const p = (t * sp + i / n + ph) % 1; put(x + Math.sin(p * 5 + i * 2) * G.cw * .9, y - p * G.ch * 2.6, "~)('"[(p * 4 + i) % 4 | 0], '#fff0e2', Math.sin(p * Math.PI) * .62); } }
  function teaCart(p) {
    const w = A.cart.w, c = Math.round(p.x / G.cw) - 1, r = Math.round(p.y / G.ch) - A.cart.h, h = p.h; shade(p.x + w * G.cw * .45, p.y, w * G.cw * .8, h * .5);
    if (p.bench !== false) { const bx = p.x + h * 1.5 * 1.35; shade(bx + h * .55, p.y, h * 1.05, h * .45, .6); }
    at(A.cart, c, r, 1, eve.night * .35); if (!L.mob || 1) { const lx = (c + 17) * G.cw, ly = (r + 4.5) * G.ch, F = G.fg(), B = G.bg(), R = h * .62; for (let y = Math.floor((ly - R) / G.ch); y <= (ly + R) / G.ch; y++) for (let x = Math.floor((lx - R) / G.cw); x <= (lx + R) / G.cw; x++) { if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) continue; const q = Math.hypot((x + .5) * G.cw - lx, (y + .5) * G.ch - ly) / R; if (q > 1) continue; const a = (1 - q) ** 1.6 * (.34 + .2 * eve.night), i = (y * G.cols + x) * 4; for (let j = 0; j < 3; j++) { const T = [255, 196, 90][j]; B[i + j] += (T - B[i + j]) * a; F[i + j] += (T - F[i + j]) * a * .6; } } }
    steam((c + 5) * G.cw, (r + 4) * G.ch, 2, 0); steam((c + 16) * G.cw, (r + 5) * G.ch, 1, .5, .31);
    if (p.bench !== false) { const bx = Math.round((p.x + h * 1.5 * 1.35) / G.cw), y = Math.round(p.y / G.ch) - A.bench.h; at(A.bench, bx, y, 1, eve.night * .35); steam((bx + 6) * G.cw, (y + 1) * G.ch, 1, .2, .38); steam((bx + 10) * G.cw, (y + 1) * G.ch, 1, .7, .29); }
  }
  function floss(cx, y, single) { const art = single ? A.puff : L.mob ? A.flossS : A.floss, c = Math.round(cx / G.cw - art.w / 2), r = Math.round(y / G.ch - art.h / 2); at(art, c, r, 1, eve.night * .6); }
  function candy(p) {
    const h = p.h, x = p.x, y = p.y, dx = x + h * .55, kx = dx + h * .32, kh = h * .58; shade(x, y, h * .24, h * .8); shade(dx, y, h * .24, h * .8); shade(kx, y, h * .15, h * .5);
    person(x, y, h, { look: 'man' }); G.ink(inkAt(INK)); G.line(x + h * .12, y - h * .2, x + h * .14, y - h * 1.4, 1.4); G.done(); const tx = x + h * .14, ty = y - h * 1.45;
    floss(tx, ty + h * .18);
    person(dx, y, h * 1.06, { look: 'man' }); person(kx, y, kh, { look: 'man' }); G.ink(inkAt(INK)); G.line(kx + kh * .1, y - kh * .55, kx + kh * .24, y - kh * 1.05); G.done(); floss(kx + kh * .26, y - kh * 1.2, 1);
  }
  function kiteKid(p) {
    const h = p.h, x = p.x, y = p.y, sw = reduced ? 0 : 1, kx = x + h * 2.6 + Math.sin(t * .7) * h * .3 * sw, ky = L.hz - H * .2 + Math.sin(t * 1.1) * h * .2 * sw; shade(x, y, h * .22, h * .8); person(x, y, h, { look: 'man' });
    { ropeStart(); const X0 = x + h * .1, Y0 = y - h * .82, X1 = x + h * 2.2, Y1 = ky + (y - ky) * .6, Y2 = ky + G.ch * 1.6; let px = X0, py = Y0; for (let i = 1; i <= 14; i++) { const q = i / 14, a = (1 - q) ** 2, b = 2 * (1 - q) * q, c = q * q, nx = a * X0 + b * X1 + c * kx, ny = a * Y0 + b * Y1 + c * Y2; rope(px, py, nx, ny, inkAt('#4a241d'), .08, .9); px = nx; py = ny; } } at(A.kite, kx / G.cw - 1, ky / G.ch - 1);
    for (let i = 1; i <= 4; i++) put(kx + Math.sin(t * 3 * sw + i) * G.cw * .9, ky + (i + 1.4) * G.ch, i % 2 ? '~' : "'", i % 2 ? '#c44a3a' : INK, 1 - eve.night * .5);
  }
  function ballKids(p) {
    const h = p.h, x = p.x, y = p.y, gap = h * 2.4, cyc = reduced ? .3 : (t * .45) % 2, q = cyc < 1 ? cyc : 2 - cyc, run = x + gap * .15 + (reduced ? 0 : Math.sin(t * .8) * h * .4); shade(run, y, h * .24, h * .8); shade(x + gap, y, h * .26, h * .75);
    person(run, y, h, { look: 'man', ph: reduced ? undefined : t * 7 }); person(x + gap, y, h * .92, { look: 'woman', ph: reduced ? undefined : t * 5, dir: -1 }); const bx = run + (x + gap - run) * q, by = y - h * .35 - Math.sin(q * Math.PI) * h * 1.1; put(bx, by, 'O', '#fff4e6', 1 - eve.night * .4);
  }
  function walker(p, dt) {
    if (!reduced) { p.x += p.v * L.u * dt; if (p.x > W + 60) p.x = -60; if (p.x < -60) p.x = W + 60; } const ph = reduced ? undefined : p.x / (p.h * .5), dir = Math.sign(p.v), off = Math.max(p.h * .34, G.cw * 2.6);
    shade(p.x, p.y, p.h * .28, p.h * .7, .7); if (p.pair) shade(p.x - dir * off, p.y + 1, p.h * .28, p.h * .65, .7); person(p.x, p.y, p.h, { look: p.look, ph, dir });
    if (p.pair) person(p.x - dir * off, p.y + 1, p.h * .94, { look: 'woman', ph: ph === undefined ? undefined : ph + 1, dir }); if (p.kid) person(p.x - dir * off, p.y, p.h * .58, { look: 'man', ph: ph === undefined ? undefined : ph * 1.6, dir });
  }

  /* ---------- the crab keeps a burrow: come near and it runs for it, sinks in, peeks, and climbs back out ---------- */
  let fseed = 29; const frnd = () => ((fseed = (fseed * 16807) % 2147483647) / 2147483647);
  const crab = { x: NaN, home: 0, to: 0, wait: 2, frame: 0, st: '', sink: 0, hole: 0 }, crabY = () => L.shore + (H - L.shore) * (L.mob ? .52 : .56);
  function crabNear(x, y) { if (reduced || isNaN(crab.x)) return; if (Math.hypot(x - crab.x, (y - crabY() + 8) * 1.3) > 70 * Math.max(L.u, .7)) return; if (!crab.st || crab.st === 'out') { crab.st = 'flee'; crab.to = crab.hole; } else if (crab.st === 'peek') { crab.st = 'in'; crab.wait = 2.5 + frnd() * 2; } }
  function crabby(dt) {
    const y = crabY(), sp = Math.max(L.u, .7), go = (v) => { const d = crab.to - crab.x, s = Math.sign(d) * Math.min(Math.abs(d), v * sp * dt); crab.x += s; crab.frame += Math.abs(s) / 7; if (Math.abs(crab.to - crab.x) < .5) crab.x = crab.to; return crab.x === crab.to; };
    if (isNaN(crab.x) || crab.W !== W) { crab.W = W; crab.home = W * (L.mob ? .34 : .8); crab.hole = crab.home + 34 * sp; crab.x = crab.to = crab.home; crab.st = ''; crab.sink = 0; }
    if (!reduced) { crab.wait -= crab.st === 'flee' || (!crab.st && crab.x !== crab.to) ? 0 : dt;
      if (crab.st === 'flee') { if (go(150)) { crab.st = 'in'; crab.sink = 0; crab.wait = 3.5 + frnd() * 3; } } else if (crab.st === 'in') { crab.sink = 1; if (crab.wait <= 0) { crab.st = 'peek'; crab.wait = 1.6 + frnd() * 1.2; } } else if (crab.st === 'peek') { if (crab.wait <= 0) crab.st = 'out'; } else if (crab.st === 'out') { crab.sink = 0; crab.st = ''; crab.to = crab.x; crab.wait = 1 + frnd() * 2; } else if (crab.x === crab.to) { if (crab.wait <= 0) { crab.to = crab.home + (arnd() - .5) * 80 * sp; crab.wait = 2.5 + arnd() * 5; } } else go(34); }
    const r = Math.round(y / G.ch) - 2, hc = Math.round(crab.hole / G.cw) - 2; at(A.burrow, hc, r); if (crab.st === 'peek') { if (t % 1.3 > .12) { G.put(hc + 1, r, code('o'), rgb('#ffe9b0'), null); G.put(hc + 2, r, code('o'), rgb('#ffe9b0'), null); } return; } if (!crab.sink) at(A.crab[Math.floor(crab.frame) & 1], crab.x / G.cw - 3, r);
  }

  /* ---------- small lights ---------- */
  const glow = (x, y, R, a, T = [255, 211, 107]) => { const F = G.fg(), B = G.bg(); for (let r = Math.floor((y - R) / G.ch); r <= (y + R) / G.ch; r++) for (let c = Math.floor((x - R) / G.cw); c <= (x + R) / G.cw; c++) { if (c < 0 || r < 0 || c >= G.cols || r >= G.rows) continue; const q = Math.hypot((c + .5) * G.cw - x, (r + .5) * G.ch - y) / R; if (q >= 1) continue; const k = (1 - q) ** 2 * a, i = (r * G.cols + c) * 4; for (let j = 0; j < 3; j++) { B[i + j] += (T[j] - B[i + j]) * k; F[i + j] += (T[j] - F[i + j]) * k; } } };
  function lamps() {
    const tw = (p, s) => (reduced ? 1 : .55 + .45 * Math.sin(t * s + p)); for (const [x, p] of [[L.mob ? .15 : .3, 0], [L.mob ? .86 : .72, 2.1], [L.mob ? .62 : .82, 4]]) { put(W * x, L.hz - G.ch * .5, '.', '#fff4e6', tw(p, 1.1)); if (eve.night > .3) { glow(W * x, L.hz - 2, 26 * L.u + 8, .4 * eve.night); put(W * x, L.hz + G.ch * 1.5, ':', '#ffb76b', .5 * eve.night * tw(p, 1.1)); } }
  }
  const flies = Array.from({ length: 9 }, (_, i) => ({ side: i % 2, xf: arnd(), yf: arnd(), ph: arnd() * TAU, sp: .25 + arnd() * .3, bl: 1.4 + arnd() * 1.4 }));
  function fireflies() { if (reduced) return; for (const f of flies) { const z = L.mob ? .22 : .17, x = (f.side ? W * (1 - z + f.xf * z) : W * f.xf * z) + Math.sin(t * f.sp + f.ph) * 26 * L.u, y = L.hz * .78 + f.yf * (L.shore - L.hz * .78 + (H - L.shore) * .4) + Math.cos(t * f.sp * 1.3 + f.ph) * 14 * L.u, a = Math.max(0, Math.sin(t * f.bl + f.ph)); if (a > .12) { glow(x, y, 16, a * .4); put(x, y, a > .7 ? '*' : '.', '#ffe9b0', a); } } }
  function canoe(k) { const y = k.y + (reduced ? 0 : Math.sin(t * 1.2) * 2 * k.k), c = k.x / G.cw - 6, r = Math.round((k.y + 2) / G.ch) - 3; at(A.canoe, c, r - 1); const fl = reduced ? 1 : .8 + .2 * Math.sin(t * 9) * Math.sin(t * 2.3); glow((Math.round(c) + .5) * G.cw, (r + 1.5) * G.ch, 20 * k.k + 6, .5 * fl); put((Math.round(c) + .5) * G.cw, (r + 1.5) * G.ch, '*', '#fff4e6', fl); void y; }
  function ship() { const x = ((reduced ? .78 : .74 + t * .0009) % 1.1) * W; at({ ...A.ship, ink: { '.': ['#6e3048'] } }, x / G.cw, rhz - 2, .85 * (1 - eve.night * .3)); }

  /* ---------- palms: a bent trunk with ring scars, and leaves that are nothing but strokes ---------- */
  const PALM_SP = [.6, .47, .71];
  function trunk(p, ox) {
    const cx = (p.x0 + p.x1) / 2 + (p.x1 - p.x0) * .35, cy = (p.y0 + p.y1) / 2, k = p.x1 < L.sunX ? 1 : -1, pt = (q) => { const a = (1 - q) ** 2, b = 2 * (1 - q) * q, c = q * q; return [a * p.x0 + b * cx + c * p.x1 + ox, a * p.y0 + b * cy + c * p.y1, Math.max(p.w * (1 - .55 * q), G.cw * .9)]; };
    const { cw, ch } = G, B = G.bg(), K = inkAt(INK), BARK = [inkAt('#5e2d26'), inkAt('#432019'), inkAt('#c06a3c')];
    for (let r = Math.max(0, Math.round(p.y1 / ch)); r < G.rows && (r + .5) * ch < p.y0 + ch; r++) {   // row by row: where the trunk is, how wide, and which scar is on it
      let q = clamp((p.y0 - (r + .5) * ch) / (p.y0 - p.y1)); for (let z = 0; z < 3; z++) { const m = pt(q); q = clamp(q + (m[1] - (r + .5) * ch) / (p.y0 - p.y1)); } const m = pt(q), a = (m[0] - m[2] / 2) / cw, b = (m[0] + m[2] / 2) / cw, lo = Math.floor(a), hi = Math.floor(b), sun = k > 0 ? hi : lo;
      for (let c = lo; c <= hi; c++) { if (c < 0 || c >= G.cols) continue; const cov = Math.min(b, c + 1) - Math.max(a, c); if (cov < .12) continue; const j = (r * G.cols + c) * 4, edge = cov < .55; for (let z = 0; z < 3; z++) B[j + z] += (K[z] - B[j + z]) * Math.min(1, cov * 1.25);
        if (edge) G.put(c, r, code(c === lo ? (hi > lo ? ']' : '|') : '['), K, null); else { const lit = c === sun || (c === sun - k && Math.min(b, sun + 1) - Math.max(a, sun) < .55); G.put(c, r, code(lit ? (r % 3 ? (k > 0 ? ')' : '(') : '=') : r % 3 === 0 ? '=' : (c + r) & 1 ? '#' : '%'), lit ? BARK[2] : BARK[r % 3 ? 1 : 0], null); } } }
  }
  function fronds(p, i, ox) {
    const FAN = [-1.72, -1.3, -.92, -.5, -.12, .3, .72, 1.12, 1.55, 1.9, -2.02], sp = PALM_SP[i % 3], flip = i % 2 ? -1 : 1, X0 = p.x1 + ox, side = sunSide(p.x1), K = inkAt(INK), B = G.bg(), { cw, ch } = G;
    const dark = (c, r, s, col, pad) => { if (c < 0 || r < 0 || c >= G.cols || r >= G.rows) return; const j = (r * G.cols + c) * 4; for (let z = 0; z < 3; z++) B[j + z] += (K[z] - B[j + z]) * pad; G.put(c, r, code(s), col, null); };
    for (let f = 0; f < FAN.length; f++) {
      const sway = reduced ? 0 : Math.sin(t * sp + i - f % 3 * .35) * .05, ang = -Math.PI / 2 + FAN[f] * flip + sway * (1 + f % 3), ca = Math.cos(ang), sa = Math.sin(ang), len = p.f * (.86 + .16 * Math.sin(f * 2.3 + i)), hang = .34 + .3 * Math.abs(ca), mx = X0 + ca * len * .52, my = p.y1 + sa * len * .5 - len * .14, ex = X0 + ca * len, ey = p.y1 + sa * len * .42 + len * hang, warm = ca * side > .15;
      const RIB = inkAt(warm ? '#a85a34' : '#6a3328'), n = Math.max(6, Math.round(Math.hypot(ex - X0, ey - p.y1) / cw * 1.15)); let was = -1;
      for (let s = 0; s <= n; s++) {
        const q = s / n, a = (1 - q) ** 2, b = 2 * (1 - q) * q, e = q * q, x = a * X0 + b * mx + e * ex, y = a * p.y1 + b * my + e * ey, dx = 2 * (1 - q) * (mx - X0) + 2 * q * (ex - mx), dy = 2 * (1 - q) * (my - p.y1) + 2 * q * (ey - my), c = Math.floor(x / cw), r = Math.floor(y / ch); if (c === was && Math.abs(dx) > Math.abs(dy)) continue; was = c;
        const sl = dy / ch / (Math.abs(dx) / cw + .01) * Math.sign(dx || 1);
        // the leaves hang off the rib like a comb, every other one shorter, and lean the way the branch is going
        const ll = len * .30 * Math.sin(Math.PI * (.12 + .84 * q)) ** .8 * (s & 1 ? 1 : .62) / ch, lean = clamp(dx / (Math.abs(dy) + Math.abs(dx) + 1) * (1 - q * .55), -1, 1) * .95, leaf = lean > .30 ? '\\' : lean < -.30 ? '/' : '|';
        if (((c + i) % 3 + 3) % 3 !== 2 || q < .14) for (let k = 1; k <= ll; k++) dark(Math.floor(x / cw + lean * k), r + k, k > ll - 1 && k > 1 ? (lean > .3 ? '`' : lean < -.3 ? "'" : "'") : leaf, K, .15 * (1 - k / (ll + 1)));
        if (Math.abs(sl) > .9 || q < .5) dark(c, r - 1, sl > .4 ? '`' : sl < -.4 ? "'" : '"', K, .10);
        dark(c, r, Math.abs(sl) < .42 ? (s & 1 ? '-' : '=') : Math.abs(sl) > 2.4 ? '|' : sl > 0 ? '\\' : '/', q < .16 ? RIB : K, q < .16 ? .8 : .34);
      }
    }
    const r = Math.round(p.y1 / G.ch), c = Math.round(X0 / G.cw); for (const [dx, dy] of [[-1, 1], [0, 1], [1, 1]]) if (p.w > 9) G.put(c + dx, r + dy, code(dx ? 'o' : 'O'), rgb(inkAt('#c98548')), inkAt(INK2));
  }

  /* ---------- the wave that brings the later hour ---------- */
  function wave() {
    if (eve.p >= 1) return; const { cols, rows, ch } = G, up = eve.dir > 0, B2 = Math.max(4, Math.round(rows * .09));
    for (let c = 0; c < cols; c++) { const f = front[c]; for (let k = -2; k < B2; k++) { const r = Math.round(f) + (up ? k : -k); if (r < 0 || r >= rows) continue; const n = vn(c * .21, r * .5 + t * 3, 61);
      if (k < 0) { if (h2(c, r, (t * 9) | 0) > .82) G.put(c, r, code("'.*"[(c + r) % 3]), rgb('#fff4e6'), null, .9); continue; } if (k < 2) { G.put(c, r, code('%&8@O'[(c * 7 + r * 3 + (t * 12 | 0)) % 5]), rgb(k ? '#e98a6a' : '#b85a66'), rgb(k ? '#ffe9b0' : '#fff4e6')); continue; }
      const q = (k - 2) / (B2 - 2); if (n > .30 + q * .5) G.put(c, r, code(q < .3 ? '=' : q < .65 ? '~' : '-'), mix([255, 233, 176], [196, 86, 106], q), mix([184, 90, 102], [75, 42, 82], q), 1 - q * .6); } }
  }

  /* ---------- a frame ---------- */
  const DUSK = 300, dusk = () => (reduced ? 0 : (1 - Math.cos(TAU * t / DUSK)) / 2);   // one slow breath of the evening light
  const netBusy = () => N.drag || Math.abs(N.va) > .002 || Math.abs(N.a - N.target) > .002;
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  let tick = 0, held = null;
  function draw(dt) {
    if (!G.cols || !base) return; tick++;
    if (!CV.ok) { for (let i = 0; i < 95; i++) CV[i] = Glyph.ink(i); CV.ok = 1; }
    if (eve.p < 1) { eve.p = Math.min(1, eve.p + dt / .78); const q = eve.p, k = q < .5 ? 2 * q * q : 1 - 2 * (1 - q) ** 2, a = G.rows * .035, top = -a * 2 - 4, bot = G.rows + a * 2 + 4; for (let c = 0; c < G.cols; c++) front[c] = (eve.dir > 0 ? lerp(bot, top, k) : lerp(top, bot, k)) + a * (.7 * Math.sin(c * .05 + t * 2) + .3 * Math.sin(c * .14 - t * 3.4)); eve.night = lerp(eve.from, eve.to, ss(.15, .85, q)); } else eve.night = eve.to;
    if (eve.moon !== eve.moonTo) eve.moon = clamp(eve.moon + Math.sign(eve.moonTo - eve.moon) * dt / 1.1);
    if (!reduced) { const e = Math.min(1, dt * 3.5); par.x += (par.tx - par.x) * e; par.y += (par.ty - par.y) * e; }
    const d = dusk(), skx = par.x * 8 * L.u, sky_ = par.y * 4 * L.u, ox = -par.x * 12 * L.u;
    sky(d); starlight(d, skx, sky_); clouds(skx, sky_); moon(); birds(); farBirds(dt); ship(); gulls(dt);
    sea(); spark(); L.far.forEach(farNet); canoe(L.canoe); lamps();
    for (let i = N.ripples.length - 1; i >= 0; i--) { const r = N.ripples[i]; r.r += 34 * dt * (L.mob ? .7 : 1); r.a = .7 * (1 - r.r / r.max); if (r.a <= 0) { N.ripples.splice(i, 1); continue; } const n = Math.max(6, r.r / G.cw * 3 | 0); for (let k = 0; k < n; k++) { const a = k / n * TAU, c = Math.abs(Math.cos(a)); put(r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r * .32, c > .86 ? (Math.cos(a) > 0 ? ')' : '(') : '-', '#ffdebe', r.a); } }
    const g = stepNet(Math.min(dt, 1 / 30)); if (!N.drag && Math.abs(N.va) < 3e-4 && Math.abs(N.a - N.target) < 3e-4) { N.a = N.target; N.va = 0; } drawNet(g);
    for (let i = N.drips.length - 1; i >= 0; i--) { const q = N.drips[i]; q.vy += 600 * g.k * dt; q.y += q.vy * dt; if (q.y > L.net.yw) { if (rnd() < .3) ripple(q.x, L.net.yw, 12 * g.k); N.drips.splice(i, 1); continue; } put(q.x, q.y, "'", '#fff4e6'); }
    for (const f of N.fish) f.life -= dt; N.fish = N.fish.filter((f) => f.life > 0 && N.pts[N.R][f.c].y < L.net.yw);
    const wv = reduced ? .35 : wash(t), reach = (H - L.shore) * .16 * wv; sand(wv, reach, dt); prints(dt, reach); shell(reach);
    for (const p of [...L.people, { door: 'projects', y: doorY('projects') }, { door: 'hello', y: doorY('hello') }].sort((a, b) => a.y - b.y)) { if ((eve.night > .7 || (small && LOST)) && p.kind !== 'tea') continue; if (p.door) { doors(p.door); continue; } if (p.kind === 'walk') walker(p, dt); else if (p.kind === 'candy') candy(p); else if (p.kind === 'kite') kiteKid(p); else if (p.kind === 'ball') ballKids(p); else if (p.kind === 'tea') teaCart(p); }
    if (eve.night < .7 && !(small && LOST)) crabby(dt); fireflies(); L.palms.forEach((p, i) => { fronds(p, i, ox); trunk(p, ox); }); wave(); G.show();
  }
  // the basket and the bottle stand on the sand with everyone else; the links over them are placed by js/site.js
  const hop = { projects: 0, hello: 0 };
  const doorY = (k) => (L.doors ? L.doors[k].y + L.doors[k].h : 0);
  function doors(which) {
    const b = L.doors; if (!b) return; for (const [art, d, k] of [[A.basket, b.projects, 'projects'], [A.bottle, b.hello, 'hello']]) { if (k !== which) continue; const up = hop[k] > t ? 1 : 0; shade((d.c + art.w / 2) * G.cw, (d.r + art.h - .4) * G.ch, art.w * G.cw * .8, G.ch * 1.8, .7); at(art, d.c, d.r - up); }
  }

  function settled() {
    return Math.abs(N.va) < .002 && Math.abs(N.a - N.target) < .002 && !N.drag && !N.drips.length && !N.ripples.length && !N.fish.length;
  }

  // draw only while someone can see the beach: not in a background tab
  const canRun = () => visible && !document.hidden;
  // the clock keeps going while the loop sleeps, so the wave sound keeps its rhythm
  const liveT = () => (running || reduced || !pausedAt ? t : t + (performance.now() - pausedAt) / 1000);
  let raf = 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; if (running) { running = false; pausedAt = performance.now(); } }
  function loop(now) {
    raf = 0;
    if (!running) return;
    if (!canRun()) { stop(); return; }
    // characters read best at an easy pace: 24 steps a second, 12 behind an open page, and full speed only while the net or the wave moves
    const gap = netBusy() || eve.p < 1 ? 1000 / 60 : inRoom() ? 1000 / 12 : 1000 / 24;
    if (now - last < gap - 4) { raf = requestAnimationFrame(loop); return; }
    const dt = Math.min((now - last) / 1000 || 1 / 60, .066); last = now;
    if (!reduced) t += dt;
    draw(dt);
    if (reduced && settled() && eve.p >= 1) stop();
    else raf = requestAnimationFrame(loop);
  }
  function kick() {
    if (running || !canRun()) return;
    if (pausedAt && !reduced) t = liveT();
    pausedAt = 0; running = true; last = performance.now(); raf = requestAnimationFrame(loop);
  }

  /* ---------- input ---------- */
  function angleFor(py) {
    const g = geom(N.up, L.net), L1 = 270 * L.net.k;
    const s = Math.max(-1, Math.min(1, (g.P.y - py) / L1));
    return Math.max(N.down - .05, Math.min(N.up, Math.asin(s)));
  }
  function touched() {
    if (N.touched) return; N.touched = true;
  }
  // drag the net down, or just tap it: a tap lowers it for you (nothing on screen says so; it's there to be found)
  let tap = null;
  handle.addEventListener('pointerdown', (e) => {
    handle.setPointerCapture(e.pointerId); N.drag = true; touched();
    if (window.haptic) window.haptic(15);   // a small tug you can feel (js/site.js decides when it's allowed)
    tap = { x: e.clientX, y: e.clientY, at: performance.now() };
    N.target = angleFor(e.clientY - hero.getBoundingClientRect().top + 60 * L.net.k); kick();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!N.drag) return;
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) tap = null;
    N.target = angleFor(e.clientY - hero.getBoundingClientRect().top + 60 * L.net.k);
  });
  const release = () => { if (N.drag) { N.drag = false; N.target = N.up; kick(); } };
  handle.addEventListener('pointerup', () => {
    const wasTap = tap && performance.now() - tap.at < 450; tap = null;
    if (wasTap && N.drag) { N.drag = false; lowerNet(); } else release();
  });
  handle.addEventListener('pointercancel', release);

  // depth follows a mouse (not touch): -1..1 across the window
  const spotsBox = matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced ? { d: 0 } : null;
  if (spotsBox) addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    par.tx = Math.max(-1, Math.min(1, (e.clientX / innerWidth - .5) * 2)); par.ty = Math.max(-1, Math.min(1, (e.clientY / innerHeight - .5) * 2));
  }, { passive: true });
  let lastRip = 0;
  cv.addEventListener('pointermove', (e) => {
    if (reduced) return;   // a still beach stays still
    const r = hero.getBoundingClientRect(), y = e.clientY - r.top, x = e.clientX - r.left;
    if (y > L.hz + 6 && y < L.shore && performance.now() - lastRip > 140) {
      lastRip = performance.now(); ripple(x, y, 30 * L.u * (.4 + (y - L.hz) / (L.shore - L.hz))); kick();
    }
  });

  /* fx-02: a pointer or a tap near the crab sends it to its burrow */
  if (!reduced) {
    const nearCrab = (e) => { const r = hero.getBoundingClientRect(); crabNear(e.clientX - r.left, e.clientY - r.top); };
    hero.addEventListener('pointermove', nearCrab, { passive: true });
    hero.addEventListener('pointerdown', nearCrab, { passive: true });
  }

  const lowerNet = () => {
    touched(); N.target = N.down; N.lowerUntil = t + (reduced ? 0 : 2.2); kick();
    if (reduced) { // no animation: show the net back up with its catch
      setTimeout(() => { catchFish(); N.target = N.up; N.a = N.up; N.va = 0; buildNet(); catchFish(); kick(); }, 50);
    }
  };
  const lowerBtn = document.getElementById('lower');
  if (lowerBtn) lowerBtn.addEventListener('click', () => { if (window.haptic) window.haptic(15); lowerNet(); });

  /* ---------- sound: a recorded-style loop of the beach ---------- */
  // A real recording of waves on a beach with gulls overhead, looped seamlessly (audio/shore.*; see audio/CREDITS.txt).
  // It plays through an <audio> element, not Web Audio, because iPhones keep media playing when the
  // ring switch is on silent, and Web Audio goes quiet there. The loop starts downloading once the page has loaded,
  // and only for someone who asked for it.
  let audio = null, fadeRaf = 0;
  function startSound() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const a = new Audio();
    const opus = a.canPlayType('audio/webm; codecs="opus"') === 'probably';
    a.src = opus ? 'audio/shore.webm' : 'audio/shore.m4a';
    a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', '');
    try { a.volume = 0; } catch (e) {}
    a.addEventListener('playing', () => { unhook(); sbtn.classList.remove('waiting'); });
    return a;
  }
  // a gentle fade where the browser lets us set the level (iPhones don't, and the loop starts quietly anyway)
  function fadeTo(v, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const from = audio.volume, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      try { audio.volume = from + (v - from) * k; } catch (e) {}
      if (k < 1) fadeRaf = requestAnimationFrame(step); else if (done) done();
    };
    fadeRaf = requestAnimationFrame(step);
  }
  const LEVEL = .75;
  // Quiet until someone turns it on with this switch. The choice is remembered: a visitor who left it on
  // hears the waves again after their first tap, click or key press, since browsers allow no sound before that.
  const sbtn = document.getElementById('sound');
  const icon = document.createElement('canvas'); icon.setAttribute('aria-hidden', 'true');
  sbtn.innerHTML = ''; sbtn.append(icon);
  let wantOn = false;
  try { wantOn = !document.body.classList.contains('lost') && localStorage.getItem('sea') === 'on'; } catch (e) {}
  sbtn.setAttribute('aria-label', 'Beach sound'); sbtn.title = 'Beach sound';   // one fixed name; aria-pressed carries on/off
  const showState = () => {
    sbtn.setAttribute('aria-pressed', wantOn);
    if (window.Sprites) { icon.dataset.f = 0; Sprites.paint(icon, wantOn ? 'wavebar' : 'wavebar-off', 0); clearInterval(icon.beat); if (wantOn && !reduced) icon.beat = setInterval(() => { if (!document.hidden && audio && !audio.paused) Sprites.paint(icon, 'wavebar', icon.dataset.f = (+icon.dataset.f + 1) % 4); }, 260); }
  };
  const play = () => {
    if (!audio) audio = startSound();
    let p; try { p = audio.play(); } catch (err) { return; }
    const go = () => { try { if (audio.volume < .3) audio.volume = .3; } catch (e) {} fadeTo(LEVEL, 700); };   // heard straight away, then up to full
    if (p && p.then) p.then(go, () => {}); else go();
  };
  const apply = () => {
    if (wantOn) play();
    else if (audio) fadeTo(0, 350, () => { if (!wantOn) audio.pause(); });
  };
  showState();
  if (wantOn) sbtn.classList.add('waiting');   // the note glows softly until the waves start, a hint with no words
  // Only some events may start media, and which ones differs by browser (a press, a touch's end, a click, a key),
  // so listen for all of them from the press onward and stop once it plays.
  const UNLOCK = ['pointerdown', 'mousedown', 'pointerup', 'touchend', 'click', 'keydown'];
  const unhook = () => UNLOCK.forEach((ev) => removeEventListener(ev, first, true));
  function first(e) {
    if (e.target && e.target.closest && e.target.closest('#sound')) return;   // the switch handles itself
    if (!wantOn) { unhook(); sbtn.classList.remove('waiting'); return; }
    if (audio && !audio.paused) { unhook(); return; }
    play();
  }
  UNLOCK.forEach((ev) => addEventListener(ev, first, true));
  // Fetch the loop as soon as the page is up, and try to start it: browsers that already allow sound on this
  // site (a returning visitor) play it with no click at all; the rest wait for the first click or tap above.
  const warm = () => {
    if (!wantOn || audio) return;
    audio = startSound();
    try { audio.load(); } catch (e) {}
    let p; try { p = audio.play(); } catch (e) { return; }
    if (p && p.then) p.then(() => fadeTo(LEVEL, 1200), () => {});
  };
  if (document.readyState === 'complete') setTimeout(warm, 300); else addEventListener('load', () => setTimeout(warm, 300), { once: true });
  sbtn.addEventListener('click', () => {
    // the switch as the very first interaction: sound is meant to be on but hasn't started, so start it
    if (wantOn && (!audio || audio.paused)) { play(); return; }
    wantOn = !wantOn;
    try { localStorage.setItem('sea', wantOn ? 'on' : 'off'); } catch (e) {}
    if (!wantOn) sbtn.classList.remove('waiting');
    showState(); apply();
  });

  /* ---------- lifecycle ---------- */
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); else stop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else kick();
    // no waves from a background tab; back on when it's visible again, if they're wanted
    try { if (audio) { if (document.hidden) audio.pause(); else if (wantOn) play(); } } catch (e) {}
  });
  // relayout only when the hero really changed size (phones fire resize when the address bar slides)
  let rz;
  const resized = () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      const r = hero.getBoundingClientRect();
      if (r.width + 'x' + r.height + '@' + (window.devicePixelRatio || 1) === sizeKey) return;
      layout(); draw(0); kick();
    }, 120);
  };
  addEventListener('resize', resized);
  addEventListener('orientationchange', resized);
  if (window.ResizeObserver) new ResizeObserver(resized).observe(hero);
  let sy = 0, sTick = false;
  addEventListener('scroll', () => {
    sy = scrollY;
    if (!sTick) { sTick = true; requestAnimationFrame(() => {
      sTick = false; if (sy > H * 1.2) return;
      L.sink = Math.min(sy * .12, L.sunD * .2);
      sunEl.style.transform = `translate(-50%, calc(-66% + ${L.sink}px))`;
      if (reduced || !running) draw(0);
    }); }
  }, { passive: true });

  layout();
  draw(0);
  // the net button is placed by its width, which changes once its font arrives
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (L.net) placeHandle(); });
  sunEl.classList.remove('fallback');
  kick();
  // a page opens or closes: the wave, the later hour, and the sun lower on the sea
  let sinkRaf = 0;
  function sinkTo(id) {
    cancelAnimationFrame(sinkRaf); goTo(id);
    const from = L.sink || 0, to = (id === 'hello' ? .72 : id ? .44 : 0) * L.sunD, t0 = performance.now();
    const go = (now) => {
      const q = reduced ? 1 : clamp((now - t0) / 900), e = q * q * (3 - 2 * q); L.sink = from + (to - from) * e;
      sunEl.style.transform = `translate(-50%, calc(-66% + ${L.sink}px))`; if (reduced || !running) draw(0); if (q < 1) sinkRaf = requestAnimationFrame(go);
    };
    if (reduced) go(performance.now()); else sinkRaf = requestAnimationFrame(go); kick();
  }
  window.Scene = { wash: () => wash(liveT()), layout: () => L, sinkTo, lowerNet, hop: (k) => { if (!reduced) hop[k] = t + .35; }, get grid() { return G; }, eve };
})();
