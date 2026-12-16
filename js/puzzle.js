/* Tide channels: turn the channels so the tide fills every pool. A rotate-the-tiles network puzzle
   (after Simon Tatham's Net). Vanilla JS, original art. <div data-tide-puzzle data-size="5" data-seed="42">;
   optional opener <button data-tide-open aria-controls="ID" aria-expanded="false">. */
(function (root) {
  'use strict';
  const T = 16, SEA = 8, DIRS = ['up', 'right', 'down', 'left'];
  const C = { ink: '#1e0e0d', plum: '#3a2147', lit: '#4b2b55', shade: '#2c1836', dim: '#5e3a5a',
    coral: '#d96a5e', orange: '#f08a5d', gold: '#ffab3f', sun: '#ffd36b', cream: '#fff4e6' };

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const rot = (m, k) => { for (k = ((k % 4) + 4) % 4; k--;) m = ((m << 1) | (m >> 3)) & 15; return m; };
  const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
  function nb(n, i, d) { const r = (i / n) | 0, c = i % n;
    if (d === 0) return r ? i - n : -1; if (d === 1) return c < n - 1 ? i + 1 : -1;
    if (d === 2) return r < n - 1 ? i + n : -1; return c ? i - 1 : -1; }

  // random spanning tree grown from the inlet (top middle), max 3 openings per tile
  function generate(n, seed) {
    const rand = rng(seed), inlet = n >> 1;
    for (;;) {
      const sol = new Array(n * n).fill(0), inTree = sol.map(() => false); inTree[inlet] = true;
      let count = 1;
      while (count < n * n) {
        const cand = [];
        for (let a = 0; a < n * n; a++) if (inTree[a] && bits(sol[a]) < 3)
          for (let d = 0; d < 4; d++) { const b = nb(n, a, d); if (b >= 0 && !inTree[b]) cand.push([a, d, b]); }
        if (!cand.length) break;
        const [a, d, b] = cand[(rand() * cand.length) | 0];
        sol[a] |= 1 << d; sol[b] |= 1 << ((d + 2) % 4); inTree[b] = true; count++;
      }
      if (count < n * n) continue;   
      let mask;
      do mask = sol.map((m, i) => i === inlet ? m : rot(m, (rand() * 4) | 0)); while (solved({ n, inlet, mask }));
      return { n, inlet, sol, mask, seed };
    }
  }
  // water spreads through openings that meet; depth -1 = dry
  function flow(st) {
    const { n, inlet, mask } = st, depth = mask.map(() => -1), q = [inlet]; depth[inlet] = 0;
    let leaks = 0;
    for (let h = 0; h < q.length; h++) { const a = q[h];
      for (let d = 0; d < 4; d++) if (mask[a] & (1 << d)) {
        const b = nb(n, a, d);
        if (b < 0 || !(mask[b] & (1 << ((d + 2) % 4)))) { leaks++; continue; }
        if (depth[b] < 0) { depth[b] = depth[a] + 1; q.push(b); }
      } }
    return { depth, leaks, wet: q.length };
  }
  function solved(st) { const f = flow(st); return f.wet === st.n * st.n && f.leaks === 0; }
  // turns to reach the generated layout (other valid layouts exist)
  function par(st) { let p = 0; st.mask.forEach((m, i) => { for (let k = 0; k < 4; k++) if (rot(m, k) === st.sol[i]) { p += k; break; } }); return p; }

  // pixel art at 1x; CSS scales the canvas up
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const ARM = [[5, 0, 6, 5], [11, 5, 5, 6], [5, 11, 6, 5], [0, 5, 5, 6]];
  const ARMI = [[6, 0, 4, 6], [10, 6, 6, 4], [6, 10, 4, 6], [0, 6, 6, 4]];
  const EDGE = [[5, 0, 1, 0, 0, 1], [15, 5, 0, 1, -1, 0], [5, 15, 1, 0, 0, -1], [0, 5, 0, 1, 1, 0]];
  const STAR = [4, 31, 14, 14, 17], SHELL = [21, 31, 31, 14, 4];
  function sprite(g, x, y, rows, c) { rows.forEach((r, j) => { for (let k = 0; k < 5; k++) if (r & (16 >> k)) R(g, x + k, y + j, 1, 1, c); }); }

  function draw(g, st, v) {   // v: {now, wetAt[], pressAt[], winAt}
    const { n, inlet, mask } = st, W = n * T, f = st.f || flow(st), now = v.now || 0;
    const wt = v.winAt ? now - v.winAt : -1, wave = wt >= 0 && wt < 1800 ? wt / 70 : -99;
    [C.plum, C.plum, C.coral, C.coral, C.orange, C.orange, C.gold, C.cream].forEach((c, y) => R(g, 0, y, W, 1, c));
    for (let x = 0; x < W; x += 4) if ((x * 7 + st.seed) % 3 === 0) R(g, x, 7, 3, 1, C.gold);
    for (let k = 0; k < n * 2; k++) { const gx = ((k * 37 + st.seed * 11) % W + (wave > -99 ? (wt / 40) | 0 : 0)) % W; R(g, gx, 2 + (k % 4), 2, 1, C.sun); }
    const ix = inlet * T; R(g, ix + 5, 6, 6, 2, C.coral); R(g, ix + 6, 6, 4, 2, C.gold);
    for (let i = 0; i < n * n; i++) {
      const ox = (i % n) * T, oy = SEA + ((i / n) | 0) * T, m = mask[i], dp = f.depth[i];
      const wet = dp >= 0 && (!v.wetAt || now >= (v.wetAt[i] || 0)), hi = wet && wave - dp >= 0 && wave - dp < 2;
      const pressed = v.pressAt && now - (v.pressAt[i] || -1e9) < 90, r = (x, y, w, h, c) => R(g, ox + x, oy + y, w, h, c);
      r(0, 0, T, T, i === inlet ? C.shade : pressed ? C.lit : C.plum);
      r(0, 0, T, 1, C.lit); r(0, 0, 1, T, C.lit); r(0, 15, T, 1, C.shade); r(15, 0, 1, T, C.shade);
      r(2 + (i * 5) % 3, 12 - (i * 3) % 3, 1, 1, C.lit); r(12 - (i * 7) % 3, 2 + (i * 2) % 3, 1, 1, C.shade);
      const out = wet ? C.coral : C.ink, inn = hi ? C.sun : C.gold, mm = i === inlet ? m | 1 : m, pool = i !== inlet && bits(m) === 1;
      for (let d = 0; d < 4; d++) if (mm & (1 << d)) r(...ARM[d], out);
      if (pool) { r(4, 3, 8, 10, out); r(3, 4, 10, 8, out); } else r(5, 5, 6, 6, out);
      if (wet) {
        for (let d = 0; d < 4; d++) if (mm & (1 << d)) r(...ARMI[d], inn);
        if (pool) { r(5, 4, 6, 8, inn); r(4, 5, 8, 6, inn); } else { r(6, 6, 4, 4, inn); r(7, 7, 1, 1, C.sun); }
        for (let d = 0; d < 4; d++) if (m & (1 << d)) { const b = nb(n, i, d), e = EDGE[d];   // leak: foam where water spills
          if (b < 0 || !(mask[b] & (1 << ((d + 2) % 4)))) for (let k = 0; k < 6; k++) r(e[0] + k * e[2] + (k & 1) * e[4], e[1] + k * e[3] + (k & 1) * e[5], 1, 1, C.cream); }
      }
      if (pool) { const star = (i * 7 + st.seed) % 2;
        sprite(g, ox + 5, oy + 5 - (hi ? 1 : 0), star ? STAR : SHELL, wet ? (star ? C.coral : C.cream) : C.dim); }
    }
  }

  const still = () => document.documentElement.classList.contains('still');
  const kind = m => { const b = bits(m); return b === 1 ? 'pool' : b === 3 ? 'fork' : (m === 5 || m === 10) ? 'straight' : 'bend'; };
  const opens = m => DIRS.filter((_, d) => m & (1 << d)).join(', ').replace(/, (?=\w+$)/, ' and ');

  function mount(el, opts) {
    if (el._tide) return el._tide;
    opts = opts || {};
    const n = Math.max(3, Math.min(8, +(opts.size || el.dataset.size || 5)));
    let seed = +(opts.seed || el.dataset.seed || Math.floor(Date.now() / 864e5));
    el.classList.add('tg');
    el.innerHTML = '<p class="tg-q">Turn the channels so the tide fills every pool.</p>' +
      '<div class="tg-board"><canvas aria-hidden="true"></canvas><div class="tg-grid" role="grid"></div></div>' +
      '<p class="tg-res" role="status" aria-live="polite"></p>' +
      '<div class="tg-row"><span class="tg-moves"></span><button class="tg-btn" type="button">New tide</button></div>';
    if (!el.getAttribute('role')) { el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Tide channels puzzle'); }
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), grid = el.querySelector('.tg-grid'), board = el.querySelector('.tg-board');
    const res = el.querySelector('.tg-res'), movesEl = el.querySelector('.tg-moves'), again = el.querySelector('.tg-btn');
    cv.width = n * T; cv.height = SEA + n * T;
    grid.setAttribute('aria-label', 'Tide channels, ' + n + ' by ' + n + '. Arrow keys move, Enter turns clockwise, Shift+Enter turns back.');
    const cells = [];
    for (let r = 0; r < n; r++) { const row = document.createElement('div'); row.setAttribute('role', 'row'); grid.appendChild(row);
      for (let c = 0; c < n; c++) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'gridcell'); b.tabIndex = -1; row.appendChild(b); cells.push(b); } }
    let st, v, moves, p, focus, raf = 0, won = false;

    function label(i) { const m = st.mask[i], wet = st.f.depth[i] >= 0, r = ((i / n) | 0) + 1, c = i % n + 1;
      cells[i].setAttribute('aria-label', 'Row ' + r + ', column ' + c + ': ' + (i === st.inlet ? 'inlet from the sea, fixed, ' : kind(m) + ', ') + 'open ' + opens(m) + ', ' + (wet ? 'filled' : 'dry'));
      cells[i].setAttribute('aria-disabled', i === st.inlet || won ? 'true' : 'false'); }
    function paint() { raf = 0; v.now = performance.now(); draw(g, st, v);
      const busy = !still() && (v.winAt ? v.now - v.winAt < 1800 : v.wetAt.some(t => t > v.now) || v.pressAt.some(t => v.now - t < 90));
      if (busy) raf = requestAnimationFrame(paint); }
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
    function refresh(animate) {
      const before = st.f ? st.f.depth : null; st.f = flow(st); const now = performance.now();
      let base = Infinity; st.f.depth.forEach((d, i) => { if (d >= 0 && (!before || before[i] < 0)) base = Math.min(base, d); });
      st.f.depth.forEach((d, i) => { v.wetAt[i] = d < 0 ? 0 : (before && before[i] >= 0) || !animate || still() ? 0 : now + (d - base) * 45; });
      cells.forEach((_, i) => label(i));
      movesEl.textContent = 'Moves ' + moves + ' · Leaks ' + st.f.leaks + ' · Par ' + p;
    }
    function start() {
      st = generate(n, seed); won = false; moves = 0; p = par(st); st.f = null;
      v = { wetAt: [], pressAt: [], winAt: 0 };
      el.classList.remove('tg-won'); again.textContent = 'New tide'; res.textContent = '';
      refresh(false); setFocus(focus == null ? st.inlet + n : focus, false); kick();
    }
    function setFocus(i, move) { focus = i; cells.forEach((b, k) => b.tabIndex = k === i ? 0 : -1); if (move) cells[i].focus(); }
    function turn(i, dir = 1) {
      if (won) return;
      if (i === st.inlet) { res.textContent = 'The inlet is fixed. Turn the channels around it.'; return; }
      st.mask[i] = rot(st.mask[i], dir); moves++; v.pressAt[i] = still() ? 0 : performance.now();
      refresh(true);
      if (solved(st)) return win();
      const m = st.mask[i];
      res.textContent = kind(m)[0].toUpperCase() + kind(m).slice(1) + ' now opens ' + opens(m) + '. ' + st.f.wet + ' of ' + n * n + ' filled' + (st.f.leaks ? ', ' + st.f.leaks + (st.f.leaks > 1 ? ' leaks.' : ' leak.') : '.');
      kick();
    }
    function win() {
      won = true; v.winAt = still() ? 0 : performance.now(); v.wetAt = [];
      cells.forEach((_, i) => label(i));
      el.classList.add('tg-won'); again.textContent = 'Play again';
      res.textContent = "Tide's in! No leaks, " + moves + ' moves' + (moves <= p ? ' (par ' + p + ', nice).' : ' (par ' + p + ').');
      again.focus(); kick();
    }
    grid.addEventListener('click', e => { const i = cells.indexOf(e.target.closest('button')); if (i >= 0) { setFocus(i, false); turn(i, 1); } });
    grid.addEventListener('contextmenu', e => { const i = cells.indexOf(e.target.closest('button')); if (i >= 0) { e.preventDefault(); setFocus(i, false); turn(i, -1); } });
    grid.addEventListener('keydown', e => {
      const r = (focus / n) | 0, c = focus % n, k = e.key;
      const to = k === 'ArrowUp' ? (r ? focus - n : -1) : k === 'ArrowDown' ? (r < n - 1 ? focus + n : -1) :
        k === 'ArrowLeft' ? (c ? focus - 1 : -1) : k === 'ArrowRight' ? (c < n - 1 ? focus + 1 : -1) :
null;
      if (to !== null) { e.preventDefault(); if (to >= 0) setFocus(to, true); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); turn(focus, e.shiftKey ? -1 : 1); }
    });
    again.addEventListener('click', () => { const w = won; seed++; start(); if (w) setFocus(focus, true); res.textContent = 'New tide. ' + st.f.wet + ' of ' + n * n + ' filled.'; });

    function fit() {   // whole-number scale (3x+ = 48 px tiles), else fill the width
      const avail = board.clientWidth || el.clientWidth; if (!avail) return;
      const w = n * T; let s = Math.floor(avail / w); s = s >= 3 ? Math.min(s, 6) : avail / w;
      cv.style.width = w * s + 'px'; cv.style.height = (SEA + n * T) * s + 'px';
      grid.style.cssText = 'top:' + SEA * s + 'px;width:' + w * s + 'px;height:' + w * s + 'px;grid-template-columns:repeat(' + n + ',1fr)';
    }
    new ResizeObserver(fit).observe(board);
    start(); fit();
    return (el._tide = { get state() { return st; }, turn });
  }

  function auto() {
    document.querySelectorAll('[data-tide-puzzle]').forEach(el => mount(el));
    document.querySelectorAll('[data-tide-open]').forEach(b => b.addEventListener('click', () => {
      const t = document.getElementById(b.getAttribute('aria-controls')); if (!t) return;
      const open = t.hidden; t.hidden = !open; b.setAttribute('aria-expanded', open);
      if (open) mount(t);
    }));
  }
  root.TidePuzzle = { mount, core: { generate, flow, solved, par, rot, draw, rng, T, SEA } };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); }
  if (typeof module !== 'undefined') module.exports = root.TidePuzzle;
})(typeof window !== 'undefined' ? window : globalThis);
