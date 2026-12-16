/* The evening: one canvas drawn over a CSS sky and an HTML sun.
   The fishing net is a small cloth simulation (Verlet points + distance
   constraints) hanging from a beam that swings like a lever.

   How a frame is made: everything is drawn smooth into an offscreen work
   canvas, parts that never move (far nets, the candy seller, the tea cart,
   palm trunks, the net once it hangs still) come from small cached layers,
   then the frame is snapped to the palette. Only pixels whose colour changed
   since the last frame are snapped again, and only the changed rectangle is
   copied to the visible canvas. The loop stops whenever nobody can see it. */
(() => {
  const cv = document.getElementById('scene');
  const hero = document.getElementById('hero');
  const sunEl = document.getElementById('sun');
  const handle = document.getElementById('netHandle');
  const hint = document.getElementById('lower') || document.getElementById('hint');   // "Pull the net down": hidden until a keyboard focuses it
  const out = cv.getContext('2d');                  // the visible canvas only receives snapped pixels
  const wk = document.createElement('canvas');      // smooth drawing happens here
  const wctx = wk.getContext('2d', { willReadFrequently: true });
  const scratch = document.createElement('canvas'); // used once per layout to build cached layers
  let ctx = wctx;                  // what the drawing helpers draw into (swapped while building layers)
  // about 2 CSS px per art pixel, nudged so one art pixel is a whole number of device pixels
  let P = 2;
  const pickP = () => { const d = window.devicePixelRatio || 1; return Math.max(2, Math.round(2 * d)) / d; };
  const PAL = Pixel.palette(['#1e0e0d', '#2b1514', '#3a1c1f', '#4a241d', '#5e2d26', '#6a3328', '#2a1838', '#3a2147', '#4b2a52', '#6e3554', '#8c4060', '#7e3a5c', '#9a4a6a', '#b85a66', '#c4566a', '#d96a5e', '#e98a6a', '#f08a5d', '#f0561c', '#ff8a2a', '#ffab3f', '#ffb76b', '#ffcf8a', '#ffd36b', '#ffe9b0', '#fff4e6', '#e9e1d4', '#c9b7a6', '#8a7068', '#6d5a54', '#f58bbd', '#ffd6ea', '#c44a3a', '#d9a066', '#f2b06b', '#a85a4a']);
  // motion stops only when the visitor presses the pause button in the header (html.still)
  const reduced = document.documentElement.classList.contains('still');

  const INK = '#1e0e0d', INK2 = '#2b1514', FAR = 'rgba(44,18,26,.78)';
  const TAU = Math.PI * 2;
  let W = 0, H = 0, AW = 0, AH = 0, L = {}, t = 0, last = 0, running = false, visible = true;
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
    W = r.width; H = r.height; P = pickP();
    sizeKey = W + 'x' + H + '@' + P;
    AW = Math.ceil(W / P); AH = Math.ceil(H / P);
    cv.width = AW; cv.height = AH; wk.width = AW; wk.height = AH;
    cv.style.width = AW * P + 'px'; cv.style.height = AH * P + 'px';
    Pixel.minLine(wctx, P * .95);
    small = Math.min(W, H) < 600 || matchMedia('(pointer: coarse)').matches;
    snap.fresh = true; lay.dirty = true; netFrame.layer = null;
    const mob = W < 700 && H > W;
    const hz = H * (mob ? .50 : .56);
    const shore = H * (mob ? .865 : .85);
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

    // glitter on the water under the sun, and faint swell lines
    L.glints = Array.from({ length: mob ? 90 : 150 }, () => ({
      yf: rnd() ** 1.7, xf: rnd() * 2 - 1, len: 6 + rnd() * 22, ph: rnd() * TAU, sp: 1.5 + rnd() * 3
    }));
    // tiny bright sparks that flash for a few frames and land somewhere new
    L.sparks = Array.from({ length: mob ? 10 : 18 }, () => ({ x: 0, y: 0, w: 0, c: 0, age: -arnd() * .8, life: .1 }));
    flock.birds = null; wetW = 0;
    L.swell = Array.from({ length: 34 }, () => ({ yf: rnd() ** 1.4, xf: rnd(), len: .05 + rnd() * .2, ph: rnd() * TAU }));
    L.birds = Array.from({ length: 4 }, (_, i) => ({
      cx: W * (mob ? .3 + .2 * i : .58 + .07 * i), cy: H * (.12 + .05 * (i % 2)), r: (30 + rnd() * 50) * u, sp: (.08 + rnd() * .08) * (i % 2 ? 1 : -1), ph: rnd() * TAU, s: (8 + rnd() * 5) * u, fl: 1.85 + (i % 3) * .23 + (i >> 1) * .11
    }));

    const beach = (f) => shore + (H - shore) * f;
    const s = mob ? u * .62 : u;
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

  function ripple(x, y, max) { if (N.ripples.length < 40) N.ripples.push({ x, y, r: 2, max, a: .5 }); }

  /* ---------- drawing helpers ---------- */
  const PALM_SP = [.6, .47, .71];   // each palm sways at its own pace
  function trunk(p) {
    const steps = 18, pts = [];
    const cx = (p.x0 + p.x1) / 2 + (p.x1 - p.x0) * .35, cy = (p.y0 + p.y1) / 2;
    for (let s = 0; s <= steps; s++) {
      const q = s / steps, a = (1 - q) ** 2, b = 2 * (1 - q) * q, c = q * q;
      pts.push({ x: a * p.x0 + b * cx + c * p.x1, y: a * p.y0 + b * cy + c * p.y1, w: p.w * (1 - .55 * q) });
    }
    ctx.fillStyle = INK; ctx.beginPath();
    for (let s = 0; s <= steps; s++) { const n = nrm(pts, s); ctx.lineTo(pts[s].x + n.x * pts[s].w / 2, pts[s].y + n.y * pts[s].w / 2); }
    for (let s = steps; s >= 0; s--) { const n = nrm(pts, s); ctx.lineTo(pts[s].x - n.x * pts[s].w / 2, pts[s].y - n.y * pts[s].w / 2); }
    ctx.fill();
    ctx.beginPath(); ctx.arc(p.x1, p.y1 + p.w * .4, p.w * .55, 0, TAU); ctx.fill();
  }
  function fronds(p, i) {
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    const fr = 9, sp = PALM_SP[i % 3];
    for (let f = 0; f < fr; f++) {
      // outer fronds lag a little behind the inner ones
      const sway = reduced ? 0 : Math.sin(t * sp + i - f % 3 * .35) * .05;
      const ang = -Math.PI / 2 + (f / (fr - 1) - .5) * Math.PI * 1.9 + sway * (1 + f % 3) + (i % 2 ? .1 : -.1);
      const len = p.f * (.75 + .25 * Math.sin(f * 2.3 + i));
      const droop = .55 + .3 * Math.abs(Math.cos(ang));
      const ex = p.x1 + Math.cos(ang) * len, ey = p.y1 + Math.sin(ang) * len * .55 + len * droop * .5;
      const mx = p.x1 + Math.cos(ang) * len * .55, my = p.y1 + Math.sin(ang) * len * .55 - len * .08;
      ctx.lineWidth = Math.max(1.5, p.w * .16);
      ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
      ctx.lineWidth = Math.max(1, p.w * .09); ctx.beginPath();
      for (let s = 1; s <= 14; s++) {
        const q = s / 15, a = (1 - q) ** 2, b = 2 * (1 - q) * q, c = q * q;
        const x = a * p.x1 + b * mx + c * ex, y = a * p.y1 + b * my + c * ey;
        const dx = 2 * (1 - q) * (mx - p.x1) + 2 * q * (ex - mx), dy = 2 * (1 - q) * (my - p.y1) + 2 * q * (ey - my);
        const d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, ll = len * .22 * (1 - q * .6);
        const back = .6;
        ctx.moveTo(x, y); ctx.lineTo(x + (nx - dx / d * back) * ll, y + (ny - dy / d * back) * ll + ll * .35);
        ctx.moveTo(x, y); ctx.lineTo(x + (-nx - dx / d * back) * ll, y + (-ny - dy / d * back) * ll + ll * .35);
      }
      ctx.stroke();
    }
  }
  function nrm(pts, s) {
    const a = pts[Math.max(0, s - 1)], b = pts[Math.min(pts.length - 1, s + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    return { x: -dy / d, y: dx / d };
  }

  function frame(g, yw, col, lw) {        // platform, posts, beam, spars, stones
    const k = g.k;
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round';
    const dk = yw - 58 * k;
    ctx.lineWidth = Math.max(1, 5 * k * lw);
    ctx.beginPath();
    for (let i = -3; i <= 4; i++) { const x = g.P.x + i * 22 * k; ctx.moveTo(x, dk); ctx.lineTo(x + (i % 2) * 3 * k, yw + 8 * k); }
    ctx.stroke();
    ctx.fillRect(g.P.x - 75 * k, dk - 5 * k, 175 * k, 7 * k);
    ctx.lineWidth = Math.max(1, 6 * k * lw);
    ctx.beginPath(); ctx.moveTo(g.P.x - 18 * k, dk); ctx.lineTo(g.P.x, g.P.y); ctx.lineTo(g.P.x + 18 * k, dk); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, 8 * k * lw);
    ctx.beginPath(); ctx.moveTo(g.Q.x, g.Q.y); ctx.lineTo(g.S.x, g.S.y); ctx.stroke();
    // spars cross at S and stick up past it
    ctx.lineWidth = Math.max(1, 4.5 * k * lw);
    const ext = .35;
    ctx.beginPath();
    ctx.moveTo(g.TL.x, g.TL.y); ctx.lineTo(g.S.x + (g.S.x - g.TL.x) * ext, g.S.y + (g.S.y - g.TL.y) * ext);
    ctx.moveTo(g.TR.x, g.TR.y); ctx.lineTo(g.S.x + (g.S.x - g.TR.x) * ext, g.S.y + (g.S.y - g.TR.y) * ext);
    ctx.stroke();
    // ropes and the stones that balance the beam
    ctx.lineWidth = Math.max(.6, 1.2 * k * lw);
    const top = { x: g.P.x + (g.S.x - g.P.x) * .45, y: g.P.y + (g.S.y - g.P.y) * .45 - 30 * k };
    ctx.beginPath();
    ctx.moveTo(g.P.x, g.P.y); ctx.lineTo(top.x, top.y); ctx.lineTo(g.S.x, g.S.y);
    ctx.moveTo(top.x, top.y); ctx.lineTo(g.TL.x, g.TL.y); ctx.moveTo(top.x, top.y); ctx.lineTo(g.TR.x, g.TR.y);
    const stones = [[.35, 40], [.55, 62], [.72, 30], [.9, 52], [1, 74]];
    for (const [f, len] of stones) {
      const x = g.P.x + (g.Q.x - g.P.x) * f, y = g.P.y + (g.Q.y - g.P.y) * f;
      ctx.moveTo(x, y); ctx.lineTo(x, y + len * k);
    }
    ctx.stroke();
    for (const [f, len] of stones) {
      const x = g.P.x + (g.Q.x - g.P.x) * f, y = g.P.y + (g.Q.y - g.P.y) * f + len * k;
      ctx.beginPath(); ctx.ellipse(x, y + 5 * k, 7 * k, 6 * k, 0, 0, TAU); ctx.fill();
    }
  }

  function farNet(n) {
    const g = geom(N.up, { px: n.x, yw: n.yw, k: n.k });
    frame(g, n.yw, FAR, 1.2);
    ctx.strokeStyle = FAR; ctx.lineWidth = .8; ctx.beginPath();
    const half = (g.TR.x - g.TL.x) / 2;
    for (let r = 0; r <= 4; r++) {
      const sag = half * (.3 + r * .22);
      ctx.moveTo(g.TL.x, g.TL.y); ctx.quadraticCurveTo(g.S.x, g.TL.y + sag * 2, g.TR.x, g.TR.y);
    }
    ctx.stroke();
  }

  function drawNet(g) {
    if (netFrame.layer && netFrame.a === N.a) blit(netFrame.layer); else frame(g, L.net.yw, INK, 1);
    const { R, C, pts } = N, yw = L.net.yw;
    const lines = () => {
      ctx.beginPath();
      for (let r = 0; r <= R; r++) { ctx.moveTo(pts[r][0].x, pts[r][0].y); for (let c = 1; c <= C; c++) ctx.lineTo(pts[r][c].x, pts[r][c].y); }
      for (let c = 1; c < C; c++) { ctx.moveTo(pts[0][c].x, pts[0][c].y); for (let r = 1; r <= R; r++) ctx.lineTo(pts[r][c].x, pts[r][c].y); }
      ctx.stroke();
    };
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(.7, 1.3 * g.k);
    // the part under water is drawn faintly; skip that pass when no line reaches the water
    let lo = -Infinity; for (const row of pts) for (const p of row) if (p.y > lo) lo = p.y;
    const wet = lo > yw - ctx.lineWidth;
    if (wet) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, yw); ctx.clip(); lines(); ctx.restore(); } else lines();
    if (wet) { ctx.save(); ctx.beginPath(); ctx.rect(0, yw, W, H - yw); ctx.clip(); ctx.globalAlpha = .3; lines(); ctx.restore(); }
    // fish in the net
    for (const f of N.fish) {
      const p = pts[R][f.c], k = g.k;
      if (!reduced) f.ph += .016 * 6;
      const hop = Math.max(0, Math.sin(f.ph * .7)) ** 6 * 10 * k;
      drawFish(p.x, p.y - 5 * k - hop, 9 * k, f.col, f.flip * (hop > 1 ? -1 : 1), Math.sin(f.ph) * .4);
    }
  }
  function drawFish(x, y, s, col, dir, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(dir, 1);
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .7, s * .8, 0); ctx.quadraticCurveTo(0, s * .7, -s, 0);
    ctx.moveTo(s * .6, 0); ctx.lineTo(s * 1.3, -s * .5); ctx.lineTo(s * 1.3, s * .5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-s * .5, -s * .1, s * .12, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function figure(x, y, h, o = {}) {
    // a simple silhouette person: o.look 'man' | 'woman' | 'kid', o.ph walking phase, o.dir
    const hr = h * .085, sw = o.ph === undefined ? 0 : Math.sin(o.ph) * .45;
    const neck = y - h + hr * 2.1, hip = y - h * .47;
    ctx.fillStyle = o.col || INK; ctx.strokeStyle = o.col || INK; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y - h + hr, hr, 0, TAU); ctx.fill();
    ctx.lineWidth = h * .07;
    if (o.look === 'woman') {
      ctx.beginPath();
      ctx.moveTo(x - h * .075, neck); ctx.lineTo(x + h * .075, neck);
      ctx.lineTo(x + h * .14 + sw * h * .03, y - h * .04); ctx.lineTo(x - h * .14 + sw * h * .03, y - h * .04); ctx.closePath(); ctx.fill();
      // the end of a saree falling from the shoulder
      ctx.beginPath(); ctx.moveTo(x + h * .06 * (o.dir || 1), neck); ctx.quadraticCurveTo(x - h * .12 * (o.dir || 1), neck + h * .15, x - h * .16 * (o.dir || 1), neck + h * .36);
      ctx.lineWidth = h * .05; ctx.stroke();
      ctx.lineWidth = h * .06;
      ctx.beginPath(); ctx.moveTo(x - h * .04, y - h * .05); ctx.lineTo(x - h * .04 - sw * h * .08, y);
      ctx.moveTo(x + h * .04, y - h * .05); ctx.lineTo(x + h * .04 + sw * h * .08, y); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - h * .085, neck); ctx.lineTo(x + h * .085, neck);
      ctx.lineTo(x + h * .065, hip); ctx.lineTo(x - h * .065, hip); ctx.closePath(); ctx.fill();
      ctx.lineWidth = h * .075;
      ctx.beginPath();
      ctx.moveTo(x - h * .03, hip); ctx.lineTo(x - h * .03 + sw * h * .22, y);
      ctx.moveTo(x + h * .03, hip); ctx.lineTo(x + h * .03 - sw * h * .22, y);
      ctx.stroke();
    }
    if (!o.noArms) {
      ctx.lineWidth = h * .05;
      ctx.beginPath();
      ctx.moveTo(x - h * .07, neck + h * .03); ctx.lineTo(x - h * .09 - sw * h * .16, neck + h * .32);
      ctx.moveTo(x + h * .07, neck + h * .03); ctx.lineTo(x + h * .09 + sw * h * .16, neck + h * .32);
      ctx.stroke();
    }
  }

  function seated(x, y, h, dir, glass) {
    const hr = h * .085, seat = y - h * .3;
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, seat - h * .5 + hr, hr, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - h * .08, seat - h * .5 + hr * 2.1); ctx.lineTo(x + h * .08, seat - h * .5 + hr * 2.1); ctx.lineTo(x + h * .07, seat); ctx.lineTo(x - h * .07, seat); ctx.closePath(); ctx.fill();
    ctx.lineWidth = h * .075;
    ctx.beginPath(); ctx.moveTo(x, seat); ctx.lineTo(x + dir * h * .2, seat); ctx.lineTo(x + dir * h * .22, y); ctx.stroke();
    ctx.lineWidth = h * .05;
    const hx = x + dir * h * .13, hy = seat - h * .28;
    ctx.beginPath(); ctx.moveTo(x + dir * h * .05, seat - h * .38); ctx.lineTo(x + dir * h * .1, seat - h * .2); ctx.lineTo(hx, hy); ctx.stroke();
    if (glass) tumbler(hx + dir * h * .02, hy - h * .02, h * .07);
  }

  function tumbler(x, y, s) {
    ctx.fillStyle = 'rgba(255,236,214,.55)'; ctx.beginPath();
    ctx.moveTo(x - s * .5, y - s * .6); ctx.lineTo(x + s * .5, y - s * .6); ctx.lineTo(x + s * .4, y + s * .6); ctx.lineTo(x - s * .4, y + s * .6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9a066'; ctx.beginPath();
    ctx.moveTo(x - s * .44, y - s * .25); ctx.lineTo(x + s * .44, y - s * .25); ctx.lineTo(x + s * .4, y + s * .6); ctx.lineTo(x - s * .4, y + s * .6); ctx.closePath(); ctx.fill();
  }

  function steam(x, y, s, n, seedPh, sp = .35) {
    ctx.strokeStyle = 'rgba(255,240,226,.4)'; ctx.lineWidth = Math.max(1, s * .08); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const p = ((t * sp + i / n + seedPh) % 1);
      ctx.globalAlpha = Math.sin(p * Math.PI) * .8;
      ctx.beginPath();
      const yy = y - p * s * 2.2, xo = (i - (n - 1) / 2) * s * .35;
      ctx.moveTo(x + xo, yy);
      ctx.bezierCurveTo(x + xo - s * .3, yy - s * .3, x + xo + s * .3, yy - s * .55, x + xo, yy - s * .85);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function teaSteam(p) {
    if (reduced) return;
    const h = p.h, x = p.x, y = p.y, w = h * 1.5, kx = x + w * .25, ky = y - h * .78, bx = x + w * 1.35;
    steam(kx + h * .17, ky - h * .12, h * .2, 2, 0, .35); steam(x + w * .62, y - h * .82, h * .16, 2, .5, .31);
    if (p.bench !== false) { steam(bx + h * .43, y - h * .64, h * .12, 1, .2, .38); steam(bx + h * .67, y - h * .64, h * .12, 1, .7, .29); }
  }
  function teaCart(p) {             // everything but the steam, which teaSteam adds live
    const h = p.h, x = p.x, y = p.y, w = h * 1.5;
    figure(x + w * .55, y - h * .05, h, { look: 'man', noArms: false });
    ctx.fillStyle = INK2;
    ctx.fillRect(x, y - h * .62, w, h * .4);                    // cart body
    ctx.fillStyle = INK;
    ctx.fillRect(x - w * .03, y - h * .66, w * 1.06, h * .06);    // counter
    ctx.beginPath(); ctx.arc(x + w * .2, y - h * .12, h * .12, 0, TAU); ctx.arc(x + w * .8, y - h * .12, h * .12, 0, TAU); ctx.fill();
    ctx.fillRect(x + w * .05, y - h * 1.25, h * .03, h * .6); ctx.fillRect(x + w * .92, y - h * 1.25, h * .03, h * .6);
    ctx.beginPath(); ctx.moveTo(x - w * .08, y - h * 1.18); ctx.lineTo(x + w * 1.08, y - h * 1.18); ctx.lineTo(x + w, y - h * 1.32); ctx.lineTo(x, y - h * 1.32); ctx.closePath(); ctx.fill();
    // backlit by the low sun, like the basket: a warm rim on every top edge, one art pixel thick,
    // snapped to the art grid so it stays a clean line
    const R = (x0, y0, w0, h0) => { const X = Math.round(x0 / P) * P, Y = Math.ceil(y0 / P) * P; ctx.fillRect(X, Y, Math.max(P, Math.round((x0 + w0) / P) * P - X), Math.max(P, Math.round((y0 + h0) / P) * P - Y)); };
    ctx.fillStyle = '#ffab3f';
    R(x, y - h * 1.32, w, P);                                    // canopy
    R(x - w * .03, y - h * .66, w * 1.06, P);                    // counter
    R(x + w * .92 + h * .03 - P, y - h * 1.18, P, h * .52);      // the pole on the sun side
    ctx.fillStyle = '#ffd36b'; R(x + w * .55, y - h * 1.32, w * .38, P);   // hottest where it faces the sun
    // a small lantern hanging under the canopy by the far pole, glowing
    const lx = x + w * .84, ly = y - h * 1.0, lr = Math.max(P * 1.5, h * .06);
    const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, h * .7);
    lg.addColorStop(0, 'rgba(255,211,107,.55)'); lg.addColorStop(.4, 'rgba(255,171,63,.22)'); lg.addColorStop(1, 'rgba(255,171,63,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, h * .7, 0, TAU); ctx.fill();
    ctx.fillStyle = INK; R(lx - P / 2, y - h * 1.18, P, ly - lr * 1.3 - (y - h * 1.18));   // its string
    R(lx - lr, ly - lr * 1.4, lr * 2, P);                                                 // cap
    ctx.fillStyle = '#ffd36b'; R(lx - lr, ly - lr * 1.4 + P, lr * 2, lr * 2.4 - P);
    ctx.fillStyle = '#fff4e6'; R(lx - P / 2, ly - lr * .6, P, lr * 1.2);
    ctx.fillStyle = INK; R(lx - lr, ly + lr, lr * 2, P);                                  // base
    // its light on the counter by the tumblers
    ctx.fillStyle = '#ffcf8a'; R(x + w * .62, y - h * .66, w * .36, P);
    // steel kettle catching the light
    const kx = x + w * .25, ky = y - h * .78;
    const grd = ctx.createLinearGradient(kx - h * .1, ky, kx + h * .1, ky);
    grd.addColorStop(0, '#6d5a54'); grd.addColorStop(.35, '#f3dccb'); grd.addColorStop(1, '#4b3a36');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.ellipse(kx, ky, h * .1, h * .12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a7068'; ctx.lineWidth = h * .025; ctx.beginPath(); ctx.moveTo(kx + h * .08, ky - h * .02); ctx.lineTo(kx + h * .17, ky - h * .1); ctx.stroke();
    for (let i = 0; i < 4; i++) tumbler(x + w * (.5 + i * .12), y - h * .73, h * .1);
    // the bench beside it, two people with their tea
    if (p.bench === false) return;
    const bx = x + w * 1.35;
    ctx.fillStyle = INK; ctx.fillRect(bx, y - h * .32, h * 1.1, h * .05);
    ctx.fillStyle = '#ffab3f'; R(bx, y - h * .32, h * 1.1, P); ctx.fillStyle = INK;
    ctx.fillRect(bx + h * .05, y - h * .3, h * .04, h * .3); ctx.fillRect(bx + h * .98, y - h * .3, h * .04, h * .3);
    seated(bx + h * .28, y - h * .02, h, 1, true);
    seated(bx + h * .82, y - h * .02, h, -1, true);
  }

  function candy(p) {
    const h = p.h, x = p.x, y = p.y;
    // the seller with his pole of pink cotton candy bags
    figure(x, y, h, { look: 'man' });
    ctx.strokeStyle = INK; ctx.lineWidth = h * .035;
    ctx.beginPath(); ctx.moveTo(x + h * .1, y - h * .2); ctx.lineTo(x + h * .14, y - h * 1.45); ctx.stroke();
    const top = { x: x + h * .14, y: y - h * 1.45 };
    const glow = ctx.createRadialGradient(top.x, top.y + h * .1, 0, top.x, top.y + h * .1, h * .7);
    glow.addColorStop(0, 'rgba(255,170,210,.35)'); glow.addColorStop(1, 'rgba(255,170,210,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(top.x, top.y + h * .1, h * .7, 0, TAU); ctx.fill();
    const bags = [[0, -.05], [-.17, .08], [.17, .08], [-.1, .26], [.1, .26], [0, .42], [-.22, .32], [.22, .3]];
    for (const [dx, dy] of bags) {
      const bx = top.x + dx * h, by = top.y + dy * h;
      const g = ctx.createRadialGradient(bx - h * .03, by - h * .04, 0, bx, by, h * .12);
      g.addColorStop(0, '#ffd6ea'); g.addColorStop(1, '#f58bbd');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, h * .1, 0, TAU); ctx.fill();
    }
    // a dad and his kid, the kid already holding one
    const dx = x + h * .55;
    figure(dx, y, h * 1.06, { look: 'man' });
    const kx = dx + h * .3, kh = h * .58;
    figure(kx, y, kh, { look: 'man' });
    ctx.strokeStyle = INK; ctx.lineWidth = kh * .05;
    ctx.beginPath(); ctx.moveTo(kx + kh * .09, y - kh * .55); ctx.lineTo(kx + kh * .2, y - kh * 1.05); ctx.stroke();
    ctx.fillStyle = '#f9a6cc'; ctx.beginPath(); ctx.arc(kx + kh * .22, y - kh * 1.17, kh * .16, 0, TAU); ctx.fill();
  }

  function kiteKid(p) {
    const h = p.h, x = p.x, y = p.y;
    figure(x, y, h, { look: 'man' });
    const kx = x + h * 2.6 + (reduced ? 0 : Math.sin(t * .7) * h * .3);
    const ky = L.hz - H * .2 + (reduced ? 0 : Math.sin(t * 1.1) * h * .2);
    ctx.strokeStyle = 'rgba(30,14,13,.6)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + h * .1, y - h * .82); ctx.quadraticCurveTo(x + h * 2.2, ky + (y - ky) * .6, kx, ky + h * .2); ctx.stroke();
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(reduced ? .2 : .2 + Math.sin(t * 1.3) * .12);
    ctx.fillStyle = '#c44a3a'; ctx.beginPath(); ctx.moveTo(0, -h * .32); ctx.lineTo(h * .22, 0); ctx.lineTo(0, h * .32); ctx.lineTo(-h * .22, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c46b'; ctx.beginPath(); ctx.moveTo(0, -h * .32); ctx.lineTo(h * .22, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, h * .32);
    for (let i = 1; i <= 5; i++) ctx.lineTo((reduced ? 0 : Math.sin(t * 3 + i) * h * .06) + (i % 2 ? h * .05 : -h * .05), h * .32 + i * h * .1);
    ctx.stroke(); ctx.restore();
  }

  function ballKids(p) {
    const h = p.h, x = p.x, y = p.y, gap = h * 2.4;
    const cyc = reduced ? .3 : (t * .45) % 2, q = cyc < 1 ? cyc : 2 - cyc;
    const runner = x + gap * .15 + Math.sin(t * .8) * h * .4;
    figure(runner, y, h, { look: 'man', ph: reduced ? undefined : t * 7 });
    figure(x + gap, y, h * .92, { look: 'woman', ph: reduced ? undefined : t * 5, dir: -1 });
    const bx = runner + (x + gap - runner) * q, by = y - h * .35 - Math.sin(q * Math.PI) * h * 1.1;
    ctx.fillStyle = '#e9e1d4'; ctx.beginPath(); ctx.arc(bx, by, h * .08, 0, TAU); ctx.fill();
  }

  function walker(p, dt) {
    if (!reduced) { p.x += p.v * L.u * dt; if (p.x > W + 60) p.x = -60; if (p.x < -60) p.x = W + 60; }
    const ph = reduced ? undefined : (p.x / (p.h * .5));
    const dir = Math.sign(p.v);
    figure(p.x, p.y, p.h, { look: p.look, ph, dir, col: INK2 });
    if (p.pair) figure(p.x - dir * p.h * .32, p.y + 1, p.h * .94, { look: 'woman', ph: ph === undefined ? undefined : ph + 1, dir, col: INK2 });
    if (p.kid) figure(p.x - dir * p.h * .3, p.y, p.h * .55, { look: 'man', ph: ph === undefined ? undefined : ph * 1.6, dir, col: INK2 });
  }

  function canoe(c) {
    const k = c.k, x = c.x, y = c.y + (reduced ? 0 : Math.sin(t * 1.2) * 2 * k);
    ctx.fillStyle = INK; ctx.beginPath();
    ctx.moveTo(x - 46 * k, y - 6 * k); ctx.quadraticCurveTo(x, y + 9 * k, x + 46 * k, y - 6 * k); ctx.lineTo(x + 40 * k, y - 2 * k); ctx.quadraticCurveTo(x, y + 4 * k, x - 40 * k, y - 2 * k); ctx.fill();
    figure(x + 6 * k, y - 3 * k, 34 * k, { look: 'man', noArms: true });
    ctx.strokeStyle = INK; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(x - 6 * k, y - 34 * k); ctx.lineTo(x + 26 * k, y + 8 * k); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,170,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 50 * k, y + 5 * k); ctx.lineTo(x + 50 * k, y + 5 * k); ctx.stroke();
  }

  function ship() {
    const k = L.ship.k, w = 70 * k;
    const x = ((reduced ? .78 : .74 + t * .0009) % 1.1) * W, y = L.hz;
    ctx.fillStyle = 'rgba(70,30,40,.55)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w * .93, y - 6 * k); ctx.lineTo(x + w * .05, y - 6 * k); ctx.fill();
    ctx.fillRect(x + w * .65, y - 14 * k, w * .2, 8 * k); ctx.fillRect(x + w * .72, y - 20 * k, w * .05, 6 * k);
    ctx.fillRect(x + w * .1, y - 11 * k, w * .45, 5 * k);
  }

  function birds() {
    ctx.strokeStyle = 'rgba(40,16,20,.75)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const b of L.birds) {
      const a = b.ph + (reduced ? 0 : t * b.sp);
      const x = b.cx + Math.cos(a) * b.r, y = b.cy + Math.sin(a) * b.r * .4, s = b.s, f = reduced ? 0 : Math.sin(t * b.fl + b.ph) * .25;
      ctx.lineWidth = Math.max(1.2, s * .18);
      ctx.beginPath(); ctx.moveTo(x - s, y - s * (.15 + f)); ctx.quadraticCurveTo(x - s * .45, y - s * .45, x, y); ctx.quadraticCurveTo(x + s * .45, y - s * .45, x + s, y - s * (.15 + f)); ctx.stroke();
    }
  }

  // now and then a few far-off birds cross the whole sky, slowly
  const flock = { next: 7 + arnd() * 6, birds: null };
  function farBirds(dt) {
    if (reduced) return;
    if (!flock.birds) {
      if (t < flock.next) return;
      const dir = arnd() < .5 ? 1 : -1, n = 2 + (arnd() < .45), y = L.hz * (.14 + arnd() * .3), u = L.u;
      const sp = W / (42 + arnd() * 22);                   // about a minute to cross
      flock.birds = Array.from({ length: n }, (_, i) => ({
        x: dir > 0 ? -20 - i * (14 + arnd() * 12) * u : W + 20 + i * (14 + arnd() * 12) * u,
        y: y + (i ? (arnd() - .5) * 18 * u : 0), v: dir * sp * (1 + (arnd() - .5) * .06),
        s: (5.5 + arnd() * 1.5) * Math.max(u, .7), ph: arnd() * 3, fr: .15 + arnd() * .05, glide: 1 + arnd() * 2, bob: arnd() * TAU
      }));
    }
    ctx.strokeStyle = 'rgba(58,24,36,.62)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 1;
    let gone = 0;
    for (const b of flock.birds) {
      b.x += b.v * dt; b.ph += dt;
      if ((b.v > 0 && b.x > W + 30) || (b.v < 0 && b.x < -30)) { gone++; continue; }
      // three wing frames, flap for a few seconds, then hold them flat and glide
      const cyc = b.ph % (2.6 + b.glide), pose = cyc < 2.6 ? [0, 1, 2, 1][Math.floor(cyc / b.fr) % 4] : 1;
      const s = b.s, x = b.x, y = b.y + Math.sin(b.ph * .9 + b.bob) * 1.5 * L.u;
      const tip = [-.62, -.12, .34][pose], elb = [-.3, -.26, -.06][pose];
      ctx.beginPath();
      ctx.moveTo(x - s, y + tip * s); ctx.lineTo(x - s * .42, y + elb * s); ctx.lineTo(x, y);
      ctx.lineTo(x + s * .42, y + elb * s); ctx.lineTo(x + s, y + tip * s); ctx.stroke();
    }
    if (gone === flock.birds.length) { flock.birds = null; flock.next = t + 24 + arnd() * 34; }
  }

  // short sparks on the glitter path: a few frames each, then somewhere new
  function sparks(dt) {
    if (reduced) return;
    const { hz, shore, sunX, sunR } = L, cols = ['#fff4e6', '#ffe9b0', '#ffd36b'];
    for (const s of L.sparks) {
      s.age += dt;
      if (s.age >= s.life) {
        const yf = arnd() ** 1.5, half = sunR * (.16 + .5 * yf);  // narrow at the horizon, wider near the shore
        s.y = hz + 3 + yf * (shore - hz - 6);
        s.x = sunX + (arnd() + arnd() - 1) * half;
        s.w = P * (1.5 + arnd() * 2.5 + yf * 3.5);
        s.c = yf < .3 ? 0 : yf < .7 ? 1 : 2;
        s.life = .07 + arnd() * .12; s.age = -arnd() * .35;
      }
      if (s.age < 0) continue;
      ctx.globalAlpha = .55 + .45 * Math.sin(Math.PI * s.age / s.life);
      ctx.fillStyle = cols[s.c]; ctx.fillRect(s.x - s.w / 2, s.y, s.w, P);
    }
    ctx.globalAlpha = 1;
  }


  /* ---------- little lives on the beach (round 10) ---------- */
  const px = (v) => Math.round(v / P) * P;
  // depth: the sky drifts with the mouse, the palms move the other way, the sea stays put
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  // a seagull now and then, close enough to see it is white
  const gull = { next: 4 + arnd() * 4, b: null };
  function gulls(dt) {
    if (reduced) return;
    if (!gull.b) {
      if (t < gull.next) return;
      const dir = arnd() < .5 ? 1 : -1, u = Math.max(L.u, .6);
      gull.b = { x: dir > 0 ? -40 : W + 40, y: L.hz * (.5 + arnd() * .28), v: dir * W / (11 + arnd() * 5), s: (11 + arnd() * 4) * u, ph: arnd() * 3, dir };
    }
    const b = gull.b; b.x += b.v * dt; b.ph += dt;
    if ((b.v > 0 && b.x > W + 50) || (b.v < 0 && b.x < -50)) { gull.b = null; gull.next = t + 16 + arnd() * 22; return; }
    const cyc = b.ph % 3.4, pose = cyc < 1.6 ? [0, 1, 2, 1][Math.floor(cyc / .13) % 4] : 1;
    const s = b.s, x = b.x, y = b.y + Math.sin(b.ph * 1.3) * 3 * L.u;
    const tip = [-.55, -.1, .3][pose], elb = [-.32, -.22, -.02][pose];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const wing = (lw, col, a) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      ctx.moveTo(x - s * a, y + tip * s * a); ctx.lineTo(x - s * .4, y + elb * s); ctx.lineTo(x, y);
      ctx.lineTo(x + s * .4, y + elb * s); ctx.lineTo(x + s * a, y + tip * s * a); ctx.stroke(); };
    wing(Math.max(P * 2.2, s * .2), '#3a1c1f', 1.02);
    wing(Math.max(P * 1.2, s * .12), '#fff4e6', .86);
    ctx.fillStyle = '#fff4e6'; ctx.fillRect(px(x - s * .22), px(y - P), px(s * .44), px(P * 2.2));
    ctx.fillStyle = '#ffab3f'; ctx.fillRect(px(x + b.dir * s * .26), px(y - P * .5), P, P);
  }
  // a crab that scuttles sideways, stops, and scuttles back
  const CRAB = [
    ['r.r.......r.r', 'rrr.......rrr', '.r..e...e..r.', '..r.e...e.r..', '...rrrrrrr...', '..rrhrrrhrr..', '.r.rrrrrrr.r.', 'r..r.r.r.r..r'],
    ['r.r.......r.r', 'rrr.......rrr', '.r..e...e..r.', '..r.e...e.r..', '...rrrrrrr...', '..rrhrrrhrr..', '.r.rrrrrrr.r.', '.r.r.r.r.r.r.']
  ];
  const CC = { r: '#c44a3a', e: '#1e0e0d', h: '#f2b06b' };
  const crab = { x: NaN, home: 0, to: 0, wait: 2, frame: 0 };
  function crabby(dt) {
    const k = Math.max(1, Math.round(L.u * 1.6)) * P, y = L.shore + (H - L.shore) * (L.mob ? .52 : .56);
    if (isNaN(crab.x)) { crab.home = W * (L.mob ? .34 : .87); crab.x = crab.to = crab.home; }
    if (!reduced) {
      if (crab.x === crab.to) {
        crab.wait -= dt;
        if (crab.wait <= 0) { crab.to = crab.home + (arnd() - .5) * 80 * Math.max(L.u, .7); crab.wait = 2.5 + arnd() * 5; }
      } else {
        const d = crab.to - crab.x, st = Math.sign(d) * Math.min(Math.abs(d), 34 * Math.max(L.u, .7) * dt);
        crab.x += st; crab.frame += Math.abs(st) / (k * 1.5);
        if (Math.abs(crab.to - crab.x) < .5) crab.x = crab.to;
      }
    }
    const rows = CRAB[Math.floor(crab.frame) % 2], x0 = px(crab.x - 6.5 * k), y0 = px(y - 8 * k);
    ctx.fillStyle = 'rgba(30,14,13,.35)'; ctx.fillRect(x0 + k, y0 + 8 * k, 11 * k, k);
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < 13; c++) {
      const ch = rows[r][c]; if (ch === '.') continue;
      ctx.fillStyle = CC[ch]; ctx.fillRect(x0 + c * k, y0 + r * k, k, k);
    }
  }
  // lamps: a light on the far ship, a lantern on the canoe, and two boats out on the horizon
  function lamps() {
    const tw = (ph, sp) => (reduced ? 1 : .55 + .45 * Math.sin(t * sp + ph));
    const dot = (x, y, a, r) => { ctx.globalAlpha = .3 * a; ctx.fillStyle = '#ffd36b'; ctx.fillRect(px(x - r), px(y - r), px(r * 2 + P), px(r * 2 + P));
      ctx.globalAlpha = a; ctx.fillStyle = '#fff4e6'; ctx.fillRect(px(x), px(y), P, P); ctx.globalAlpha = 1; };
    for (const [xf, ph] of [[L.mob ? .15 : .3, 0], [L.mob ? .86 : .72, 2.1], [L.mob ? .62 : .82, 4]]) dot(W * xf, L.hz - P, tw(ph, 1.1), P);
    const c = L.canoe, k = c.k, cy = c.y + (reduced ? 0 : Math.sin(t * 1.2) * 2 * k);
    const fl = reduced ? 1 : .8 + .2 * Math.sin(t * 9) * Math.sin(t * 2.3);
    dot(c.x - 40 * k, cy - 14 * k, fl, 2.5 * P);
    ctx.fillStyle = INK; ctx.fillRect(px(c.x - 40 * k), px(cy - 10 * k), P, px(8 * k));
  }
  // fireflies by the palms once the sun is this low
  const flies = Array.from({ length: 9 }, (_, i) => ({ side: i % 2, xf: arnd(), yf: arnd(), ph: arnd() * TAU, sp: .25 + arnd() * .3, bl: 1.4 + arnd() * 1.4 }));
  function fireflies() {
    if (reduced) return;
    for (const f of flies) {
      const zone = L.mob ? .22 : .17, bx = f.side ? W * (1 - zone + f.xf * zone) : W * f.xf * zone;
      const x = bx + Math.sin(t * f.sp + f.ph) * 26 * L.u, y = L.hz * .78 + f.yf * (L.shore - L.hz * .78 + (H - L.shore) * .4) + Math.cos(t * f.sp * 1.3 + f.ph) * 14 * L.u;
      const a = Math.max(0, Math.sin(t * f.bl + f.ph)); if (a < .1) continue;
      ctx.globalAlpha = a * .3; ctx.fillStyle = '#ffd36b'; ctx.fillRect(px(x - P), px(y - P), P * 3, P * 3);
      ctx.globalAlpha = a; ctx.fillStyle = '#ffe9b0'; ctx.fillRect(px(x), px(y), P, P);
    }
    ctx.globalAlpha = 1;
  }
  // footprints along the wet sand; the waves wash them away, then someone walks by again
  const steps = { list: [], laid: 0, next: 1.5, path: null };
  function prints(dt, reach) {
    const sh = L.shore, band = H - sh;
    if (!steps.path && t >= steps.next) {
      const dir = arnd() < .5 ? 1 : -1, n = L.mob ? 14 : 22, x0 = W * (dir > 0 ? .08 + arnd() * .2 : .92 - arnd() * .2);
      const gap = (L.mob ? 15 : 19) * Math.max(L.u, .7), y0 = sh + band * (.06 + arnd() * .05), drift = band * (arnd() - .3) * .1;
      steps.path = Array.from({ length: n }, (_, i) => ({ x: x0 + dir * i * gap, y: y0 + drift * i / n + (i % 2 ? 3 : -3) * L.u, a: 0 }));
      steps.list = steps.path; steps.laid = 0;
    }
    if (!steps.path) return;
    if (!reduced) {
      steps.laid += dt * 1.9;
      const shown = Math.min(steps.list.length, Math.floor(steps.laid));
      let left = 0;
      steps.list.forEach((s, i) => {
        if (i < shown && !s.done) { s.a = Math.min(1, s.a + dt * 3); if (s.a >= 1) s.done = true; }
        if (s.y - sh < reach + 2 && s.a > 0 && s.done) s.a = Math.max(0, s.a - dt * 1.6), s.wet = true;
        else if (s.wet && s.a > 0) s.a = Math.max(0, s.a - dt * .25);
        if (i >= shown || s.a > 0) left++;
      });
      if (!left) { steps.path = null; steps.next = t + 18 + arnd() * 20; return; }
    } else steps.list.forEach((s) => { s.a = 1; });
    const k = Math.max(1, Math.round(L.u * 1.4)) * P;
    for (const s of steps.list) {
      if (s.a <= 0) continue;
      ctx.globalAlpha = .45 * s.a; ctx.fillStyle = '#1e0e0d';
      ctx.fillRect(px(s.x), px(s.y), k * 2, k); ctx.fillRect(px(s.x + k * 2.5), px(s.y), k, k);
    }
    ctx.globalAlpha = 1;
  }
  // sand the wave has just left stays dark and glossy, mirroring the sun, then dries
  let wetW = 0;
  function wetSand(wv, dt) {
    wetW = Math.max(wv, wetW - dt * .07);
    const k = Math.min(1, (wetW - wv) * 6) * (.35 + .65 * wetW);
    if (reduced || k < .02) return;
    const { shore, sunX, sunR } = L, rw = (H - shore) * .16, edge = (x, f) => shore + rw * f + Math.sin(x * .012 + t * .4) * 3;
    ctx.fillStyle = `rgba(52,20,40,${.36 * k})`; ctx.beginPath();
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, edge(x, wv));
    for (let x = Math.floor(W / 24) * 24; x >= 0; x -= 24) ctx.lineTo(x, edge(x, wetW));
    ctx.fill();
    // the reflection, broken into short horizontal strokes, one every other art row
    const y0 = edge(sunX, wv) + P, y1 = edge(sunX, wetW);
    for (let y = y0, n = 0; y < y1; y += P * 2, n++) {
      const j = Math.sin(n * 12.9898 + Math.floor(t * 3) * 1.7) * 43758.5453, r = j - Math.floor(j);
      const half = sunR * (.18 + .22 * r) * (1 - .4 * (y - y0) / Math.max(1, y1 - y0));
      ctx.fillStyle = `rgba(255,183,107,${(.2 + .16 * r) * k})`;
      ctx.fillRect(sunX - half + (r - .5) * sunR * .1, y, half * 2, P);
    }
  }

  /* ---------- cached layers ---------- */
  const lay = { dirty: true, far: null, candy: null, tea: null, palms: [], crowns: [] };
  const netFrame = { layer: null, a: NaN };
  // draw once into a full-size scratch canvas, then keep only the rectangle that has ink
  function makeLayer(fn) {
    scratch.width = AW; scratch.height = AH;
    const c = scratch.getContext('2d', { willReadFrequently: true });
    Pixel.minLine(c, P * .95);
    c.setTransform(1 / P, 0, 0, 1 / P, 0, 0); c.lineJoin = 'round'; c.lineCap = 'round';
    const prev = ctx; ctx = c; fn(); ctx = prev;
    const d = c.getImageData(0, 0, AW, AH).data;
    let x0 = AW, y0 = AH, x1 = -1, y1 = -1;
    for (let y = 0, i = 3; y < AH; y++) for (let x = 0; x < AW; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    if (x1 < 0) return null;
    const lc = document.createElement('canvas'); lc.width = x1 - x0 + 1; lc.height = y1 - y0 + 1;
    lc.getContext('2d', { willReadFrequently: true }).drawImage(scratch, x0, y0, lc.width, lc.height, 0, 0, lc.width, lc.height);
    return { cv: lc, x: x0, y: y0 };
  }
  function blit(l, ox = 0) {
    if (!l) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(l.cv, l.x + ox, l.y); ctx.setTransform(1 / P, 0, 0, 1 / P, 0, 0);
  }
  function buildLayers() {
    lay.dirty = false;
    lay.far = makeLayer(() => L.far.forEach(farNet));
    const cand = L.people.find((p) => p.kind === 'candy'), tea = L.people.find((p) => p.kind === 'tea');
    lay.candy = cand ? makeLayer(() => candy(cand)) : null;
    lay.tea = tea ? makeLayer(() => teaCart(tea)) : null;
    lay.palms = L.palms.map((p) => makeLayer(() => trunk(p)));
    // each palm's fronds get their own canvas, redrawn about 15 times a second
    lay.crowns = L.palms.map((p) => {
      const x0 = Math.max(0, Math.floor((p.x1 - p.f * 1.35) / P)), x1 = Math.min(AW, Math.ceil((p.x1 + p.f * 1.35) / P));
      const y0 = Math.max(0, Math.floor((p.y1 - p.f) / P)), y1 = Math.min(AH, Math.ceil((p.y1 + p.f * 1.45) / P));
      if (x1 <= x0 || y1 <= y0) return null;
      const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
      const cx = c.getContext('2d', { willReadFrequently: true }); Pixel.minLine(cx, P * .95);
      return { cv: c, c: cx, x: x0, y: y0, tick: NaN };
    });
  }
  function crown(p, i, ox = 0) {
    const cr = lay.crowns[i];
    if (!cr) { fronds(p, i); return; }
    const tick = reduced ? 0 : Math.floor(t * 15);
    if (cr.tick !== tick) {
      cr.tick = tick;
      const c = cr.c, prev = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cr.cv.width, cr.cv.height);
      c.setTransform(1 / P, 0, 0, 1 / P, -cr.x, -cr.y); c.lineJoin = 'round';
      ctx = c; fronds(p, i); ctx = prev;
    }
    blit(cr, ox);
  }
  // someone is pulling the beam, or it is still swinging back: worth full frame rate on a phone.
  // (The cloth itself is always drawn live: where it touches the water it keeps trembling.)
  const netBusy = () => N.drag || Math.abs(N.va) > .002 || Math.abs(N.a - N.target) > .002;

  /* ---------- snapping to the palette, only where pixels changed ---------- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - .47);
  const QT = new Uint8Array(16 * 256);     // per dither cell: channel value -> 5-bit level, exactly as Pixel.quantize does it
  for (let b = 0; b < 16; b++) for (let v = 0; v < 256; v++) QT[b * 256 + v] = Math.max(0, Math.min(255, v + BAYER[b] * 22)) >> 3;
  const PACK = new Uint32Array(PAL.cols.length);
  { const b8 = new Uint8Array(PACK.buffer); PAL.cols.forEach((c, k) => b8.set([c[0], c[1], c[2], 255], k * 4)); }
  const LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1, NOALPHA = LE ? 0x00ffffff : 0xffffff00;
  function nearest(r, g, b) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < PAL.cols.length; i++) {
      const c = PAL.cols[i], dr = r - c[0], dg = g - c[1], db = b - c[2];
      const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  const snap = { fresh: true, prev: null, img: null, o32: null };
  function present() {
    if (snap.fresh || !snap.img || snap.img.width !== AW || snap.img.height !== AH) {
      snap.img = out.createImageData(AW, AH); snap.o32 = new Uint32Array(snap.img.data.buffer);
      snap.prev = new Uint32Array(AW * AH);
    }
    const full = snap.fresh; snap.fresh = false;
    const src = wctx.getImageData(0, 0, AW, AH), s8 = src.data, s32 = new Uint32Array(s8.buffer);
    const prev = snap.prev, o32 = snap.o32, lut = PAL.lut;
    let x0 = AW, x1 = -1, y0 = -1, y1 = -1;     // the rectangle that holds every changed pixel
    for (let y = 0, i = 0; y < AH; y++) {
      const row = (y & 3) << 10;                  // dither row * 4 cells * 256
      let rx0 = -1, rx1 = -1;
      for (let x = 0; x < AW; x++, i++) {
        const v = s32[i];
        if (v === prev[i] && !full) continue;
        prev[i] = v;
        if (rx0 < 0) rx0 = x; rx1 = x;
        const j = i << 2;
        if (s8[j + 3] < 110) { o32[i] = v & NOALPHA; continue; }
        const q = row | ((x & 3) << 8);
        const key = (QT[q | s8[j]] << 10) | (QT[q | s8[j + 1]] << 5) | QT[q | s8[j + 2]];
        let k = lut[key];
        if (k === 255) { const r5 = key >> 10, g5 = (key >> 5) & 31, b5 = key & 31; k = lut[key] = nearest(r5 * 8 + 4, g5 * 8 + 4, b5 * 8 + 4); }
        o32[i] = PACK[k];
      }
      if (rx0 >= 0) { if (y0 < 0) y0 = y; y1 = y; if (rx0 < x0) x0 = rx0; if (rx1 > x1) x1 = rx1; }
    }
    if (y0 >= 0) out.putImageData(snap.img, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }

  /* ---------- the frame ---------- */
  function draw(dt) {
    if (!AW) return;
    if (lay.dirty) buildLayers();
    ctx = wctx;
    const { hz, shore, sunX, sunR } = L;
    ctx.setTransform(1 / P, 0, 0, 1 / P, 0, 0);
    // sky, streaks of cloud, and the sun
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#6a2f52'); sky.addColorStop(.32, '#b44f68'); sky.addColorStop(.7, '#f08a5d'); sky.addColorStop(.93, '#ffb76b'); sky.addColorStop(1, '#ffcf8a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz + 1);
    if (!reduced) { const e = Math.min(1, dt * 3.5); par.x += (par.tx - par.x) * e; par.y += (par.ty - par.y) * e; }
    const skx = px(par.x * 8 * L.u), sky_ = px(par.y * 4 * L.u), fgx = Math.round(-par.x * 12 * L.u / P);
    ctx.save(); ctx.translate(skx, sky_);
    for (const c of L.clouds) {
      const x = ((c.x + (reduced ? 0 : t * c.sp)) % 1.3) * W * 1.1 - W * .2;
      ctx.fillStyle = c.c; ctx.fillRect(x, c.y, c.len * W, c.th); ctx.fillRect(x + c.len * W * .15, c.y - c.th * .6, c.len * W * .5, c.th * .6);
    }
    const sy0 = hz - L.sunD * .16 + L.sink;
    const halo = ctx.createRadialGradient(sunX, sy0, sunR * .9, sunX, sy0, sunR * 1.9);
    halo.addColorStop(0, 'rgba(255,190,110,.55)'); halo.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.fillStyle = halo; ctx.fillRect(sunX - sunR * 2, sy0 - sunR * 2, sunR * 4, hz - (sy0 - sunR * 2));
    const disc = ctx.createRadialGradient(sunX, sy0 - sunR * .15, 0, sunX, sy0, sunR);
    disc.addColorStop(0, '#ffe9b0'); disc.addColorStop(.45, '#ffab3f'); disc.addColorStop(.75, '#ff8a2a'); disc.addColorStop(1, '#f0561c');
    ctx.save(); ctx.beginPath(); ctx.rect(-skx, -sky_, W, hz); ctx.clip();
    ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(sunX, sy0, sunR, 0, TAU); ctx.fill();
    ctx.restore();
    birds();
    farBirds(dt);
    ship();
    ctx.restore();
    gulls(dt);
    // the sea
    const sea = ctx.createLinearGradient(0, hz, 0, shore);
    sea.addColorStop(0, '#e98a6a'); sea.addColorStop(.12, '#b85a66'); sea.addColorStop(.45, '#6e3554'); sea.addColorStop(1, '#3a2147');
    ctx.fillStyle = sea; ctx.fillRect(0, hz, W, shore - hz + 2);
    const glow = ctx.createRadialGradient(sunX, hz, 0, sunX, hz, sunR * 1.8);
    glow.addColorStop(0, 'rgba(255,190,110,.55)'); glow.addColorStop(1, 'rgba(255,170,100,0)');
    ctx.save(); ctx.beginPath(); ctx.rect(0, hz, W, shore - hz); ctx.clip();
    ctx.fillStyle = glow; ctx.fillRect(sunX - sunR * 2, hz, sunR * 4, sunR * 1.8);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,214,160,.7)'; ctx.fillRect(0, hz - .5, W, 1.2);
    // swell lines
    ctx.lineWidth = 1;
    for (const s of L.swell) {
      const y = hz + s.yf * (shore - hz), x = ((s.xf + (reduced ? 0 : t * .004)) % 1) * W * 1.2 - W * .1;
      ctx.strokeStyle = s.col || (s.col = `rgba(255,205,175,${.06 + .1 * (1 - s.yf)})`);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s.len * W, y); ctx.stroke();
    }
    // glitter path under the sun
    for (const g of L.glints) {
      const a = reduced ? .5 : .5 + .5 * Math.sin(t * g.sp + g.ph);
      if (a < .15) {                               // dark for a moment: come back somewhere else on the path
        if (g.on) { g.on = false; g.xf = arnd() * 2 - 1; g.len = 6 + arnd() * 22; }
        continue;
      }
      g.on = true;
      const yy = hz + 2 + g.yf * (shore - hz - 4), half = sunR * (.32 + .3 * g.yf);
      ctx.fillStyle = g.col || (g.col = `rgb(255,${200 + 40 * (1 - g.yf) | 0},150)`); ctx.globalAlpha = a * (.9 - .5 * g.yf);
      const ww = g.len * (.4 + .6 * g.yf) * L.u * 1.4;
      ctx.fillRect(sunX + g.xf * half - ww / 2, yy, Math.max(ww, P * 2), P * (1 + (g.yf > .5)));
    }
    ctx.globalAlpha = 1;
    sparks(dt);
    blit(lay.far);
    canoe(L.canoe);
    lamps();
    // ripples
    for (let i = N.ripples.length - 1; i >= 0; i--) {
      const r = N.ripples[i]; r.r += 34 * dt * (L.mob ? .7 : 1); r.a = .5 * (1 - r.r / r.max);
      if (r.a <= 0) { N.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,222,190,${r.a})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .2, 0, 0, TAU); ctx.stroke();
    }
    // the net
    const g = stepNet(Math.min(dt, 1 / 30));
    // once the beam has come to rest, park it exactly and keep its posts, beam and stones as a layer
    if (netFrame.layer && N.a !== netFrame.a) netFrame.layer = null;
    if (!netFrame.layer && !N.drag && Math.abs(N.va) < 3e-4 && Math.abs(N.a - N.target) < 3e-4) {
      N.a = N.target; N.va = 0; netFrame.a = N.a;
      netFrame.layer = makeLayer(() => frame(geom(N.a, L.net), L.net.yw, INK, 1));
    }
    drawNet(g);
    for (let i = N.drips.length - 1; i >= 0; i--) {
      const d = N.drips[i]; d.vy += 600 * g.k * dt; d.y += d.vy * dt;
      if (d.y > L.net.yw) { if (rnd() < .3) ripple(d.x, L.net.yw, 12 * g.k); N.drips.splice(i, 1); continue; }
      ctx.fillStyle = '#fff4e6'; ctx.fillRect(d.x - P / 2, d.y, P, P * 1.5);
    }
    for (const f of N.fish) f.life -= dt;
    N.fish = N.fish.filter((f) => f.life > 0 && N.pts[N.R][f.c].y < L.net.yw);

    // the beach and the waves running up it
    const sand = ctx.createLinearGradient(0, shore, 0, H);
    sand.addColorStop(0, '#6a3328'); sand.addColorStop(.25, '#4a241d'); sand.addColorStop(1, '#2b1712');
    ctx.fillStyle = sand; ctx.fillRect(0, shore, W, H - shore);
    const wv = wash(t), reach = (H - shore) * .16 * wv;
    ctx.fillStyle = 'rgba(150,80,95,.55)'; ctx.beginPath(); ctx.moveTo(0, shore);
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, shore + reach + Math.sin(x * .012 + t * .4) * 3);
    ctx.lineTo(W, shore); ctx.fill();
    ctx.strokeStyle = `rgba(255,232,210,${.35 + .4 * wv})`; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, shore + reach + Math.sin(x * .012 + t * .4) * 3);
    ctx.stroke();
    wetSand(wv, dt);
    prints(dt, reach);
    // wet sand mirrors a little of the sun
    const wet = ctx.createLinearGradient(0, shore, 0, shore + (H - shore) * .3);
    wet.addColorStop(0, 'rgba(255,170,110,.18)'); wet.addColorStop(1, 'rgba(255,170,110,0)');
    ctx.fillStyle = wet; ctx.fillRect(sunX - sunR * .8, shore, sunR * 1.6, (H - shore) * .3);

    for (const p of L.people) {
      if (p.kind === 'walk') walker(p, dt);
      else if (p.kind === 'candy') blit(lay.candy);
      else if (p.kind === 'kite') kiteKid(p);
      else if (p.kind === 'ball') ballKids(p);
      else if (p.kind === 'tea') { blit(lay.tea); teaSteam(p); }
    }
    crabby(dt);
    fireflies();
    L.palms.forEach((p, i) => { crown(p, i, fgx); blit(lay.palms[i], fgx); });
    present();
  }

  function settled() {
    return Math.abs(N.va) < .002 && Math.abs(N.a - N.target) < .002 && !N.drag && !N.drips.length && !N.ripples.length && !N.fish.length;
  }

  // draw only while someone can see the beach: not in a background tab, not scrolled away, not under a room
  const canRun = () => visible && !document.hidden && !inRoom();
  // the clock keeps going while the loop sleeps, so the wave sound keeps its rhythm
  const liveT = () => (running || reduced || !pausedAt ? t : t + (performance.now() - pausedAt) / 1000);
  let raf = 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; if (running) { running = false; pausedAt = performance.now(); } }
  function loop(now) {
    raf = 0;
    if (!running) return;
    if (!canRun()) { stop(); return; }
    // 60 frames a second, but on phones the ambient life steps at 30 unless the net is moving
    const gap = small && !netBusy() ? 1000 / 30 : 1000 / 60;
    if (now - last < gap - 4) { raf = requestAnimationFrame(loop); return; }
    const dt = Math.min((now - last) / 1000 || 1 / 60, .066); last = now;
    if (!reduced) t += dt;
    draw(dt);
    if (reduced && settled()) stop();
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
  // ring switch is on silent, and Web Audio goes quiet there. Nothing downloads until the first tap.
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
  // Waves play by default. Browsers only allow sound after the visitor does something,
  // so they start on the first tap, click or key press. The note icon turns them off,
  // and the choice is remembered for the next visit.
  const sbtn = document.getElementById('sound');
  const icon = document.createElement('canvas'); icon.setAttribute('aria-hidden', 'true');
  sbtn.innerHTML = ''; sbtn.append(icon);
  let wantOn = true;
  try { wantOn = localStorage.getItem('waves') !== 'off'; } catch (e) {}
  sbtn.setAttribute('aria-label', 'Beach sound'); sbtn.title = 'Beach sound';   // one fixed name; aria-pressed carries on/off
  const showState = () => {
    sbtn.setAttribute('aria-pressed', wantOn);
    if (window.Sprites) Sprites.paint(icon, 'note', 2, wantOn ? 0 : 1);
  };
  const play = () => {
    if (!audio) audio = startSound();
    let p; try { p = audio.play(); } catch (err) { return; }
    const go = () => fadeTo(LEVEL, 2200);
    if (p && p.then) p.then(go, () => {}); else go();
  };
  const apply = () => {
    if (wantOn) play();
    else if (audio) fadeTo(0, 350, () => { if (!wantOn) audio.pause(); });
  };
  showState();
  if (wantOn) sbtn.classList.add('waiting');   // the note glows softly until the waves start, a hint with no words
  // Only some events may start media (a touch's end, a click, a key), so keep listening until it plays.
  const UNLOCK = ['pointerup', 'touchend', 'click', 'keydown'];
  const unhook = () => UNLOCK.forEach((ev) => removeEventListener(ev, first, true));
  function first(e) {
    if (e.target && e.target.closest && e.target.closest('#sound')) return;   // the switch handles itself
    if (!wantOn) { unhook(); sbtn.classList.remove('waiting'); return; }
    if (audio && !audio.paused) { unhook(); return; }
    play();
  }
  UNLOCK.forEach((ev) => addEventListener(ev, first, true));
  sbtn.addEventListener('click', () => {
    // the switch as the very first interaction: sound is meant to be on but hasn't started, so start it
    if (wantOn && (!audio || audio.paused)) { play(); return; }
    wantOn = !wantOn;
    try { localStorage.setItem('waves', wantOn ? 'on' : 'off'); } catch (e) {}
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
  // a room covering the beach stops the loop (the sun's sink still animates, see sinkTo); closing it restarts it
  if (window.MutationObserver) new MutationObserver(() => { if (inRoom()) stop(); else kick(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // relayout only when the hero really changed size (phones fire resize when the address bar slides)
  let rz;
  const resized = () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      const r = hero.getBoundingClientRect();
      if (r.width + 'x' + r.height + '@' + pickP() === sizeKey) return;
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
  // sink the sun a little when a room opens, and bring it back after
  let sinkRaf = 0;
  function sinkTo(target) {
    cancelAnimationFrame(sinkRaf);
    const from = L.sink || 0, to = target * L.sunD, t0 = performance.now();
    const go = (now) => {
      const q = reduced ? 1 : Math.min(1, (now - t0) / 900), e = 1 - (1 - q) ** 3;
      L.sink = from + (to - from) * e;
      sunEl.style.transform = `translate(-50%, calc(-66% + ${L.sink}px))`;
      // under a room nobody sees the beach, so draw only the final frame of the sink
      if ((reduced || !running) && (!inRoom() || q >= 1)) draw(0);
      if (q < 1) sinkRaf = requestAnimationFrame(go);
      else kick();
    };
    sinkRaf = requestAnimationFrame(go);
  }
  window.Scene = { wash: () => wash(liveT()), layout: () => L, sinkTo, lowerNet };
})();
