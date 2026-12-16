/* Skip a stone: hold to wind up, let go to throw it across the sunset sea, count the skips.
   Vanilla JS, original pixel art drawn in code. <div data-stone-game id="stoneGame" hidden>,
   opened by <button data-stone-open aria-controls="stoneGame" aria-expanded="false">. */
(function (root) {
  'use strict';
  const W = 192, H = 96, HORIZON = 42, WATER = 72, START = { x: 20, y: 63 };
  const C = { ink: '#1e0e0d', cream: '#fff4e6', sun: '#ffd36b', sunHi: '#ffe9b0', gold: '#ffab3f', coral: '#d96a5e',
    orange: '#f08a5d', stone: '#c9b7a6', stoneSh: '#8a7068', sand: '#5e2d26', sandHi: '#7a3b2e', sandLo: '#3a1c1f' };
  const SKY = ['#3a2147', '#47264f', '#5e3a5a', '#7a4560', '#9a5064', '#c4566a', '#d96a5e', '#f08a5d', '#f7a05a', '#ffab3f'];
  const SEA = ['#c4566a', '#9a5064', '#7a4560', '#5e3a5a', '#4b2b55', '#3a2147', '#33203f', '#2c1836'];
  const G = 300, LIFT = 0.12, MIN_VX = 45;

  function mount(el) {
    if (el._stones) return el._stones;
    el.classList.add('sg');
    el.innerHTML = '<p class="sg-q">Skip a stone</p>' +
      '<div class="sg-board"><canvas width="' + W + '" height="' + H + '" tabindex="0" role="button" ' +
      'aria-label="Skip a stone. Press and hold, then let go to throw." aria-describedby="sgHelp"></canvas></div>' +
      '<p class="sg-res" id="sgHelp" aria-live="polite">Hold, and let go when the bar glows gold.</p>' +
      '<div class="sg-row"><span class="sg-n">Skips: <b class="sg-now">0</b></span><span class="sg-n">Best: <b class="sg-best">0</b></span></div>';
    const cv = el.querySelector('canvas'), c = cv.getContext('2d'), res = el.querySelector('.sg-res');
    const nowEl = el.querySelector('.sg-now'), bestEl = el.querySelector('.sg-best');
    const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    const buzz = (p) => { try { if (root.haptic) root.haptic(p); } catch (e) {} };
    let best = 0, bestX = 0;
    try { best = +localStorage.getItem('stones-best') || 0; bestX = +localStorage.getItem('stones-best-x') || 0; } catch (e) {}
    bestEl.textContent = best;

    // state: ready | charge | fly | done
    let mode = 'ready', t0 = 0, power = 0, skips = 0, stone = null, rings = [], drops = [], raf = 0, last = 0, clock = 0, seen = true, sweet = false;
    const powerAt = (t) => (1 - Math.cos(t * 2.6)) / 2;   // swings up and down while held, about 2.4 s a cycle

    function sky() {
      const band = HORIZON / SKY.length;
      SKY.forEach((col, i) => px(0, Math.floor(i * band), W, Math.ceil(band) + 1, col));
      // a few soft cloud streaks
      px(18, 12, 34, 1, '#7a4560'); px(26, 13, 18, 1, '#7a4560'); px(120, 20, 40, 1, '#c4566a'); px(132, 21, 22, 1, '#c4566a');
      // the sun, half under the sea
      const sx = 148, sy = HORIZON, r = 15;
      for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) {
        const d = x * x + y * y; if (d > r * r) continue;
        px(sx + x, sy + y, 1, 1, d < 60 ? C.sunHi : d < 150 ? C.sun : C.gold);
      }
      // birds far off
      const b = (clock * 6) % (W + 40) - 20;
      [[0, 0], [7, 3]].forEach(([dx, dy]) => { const x = Math.round(b + dx), y = 16 + dy + (Math.sin(clock * 5 + dx) > 0 ? 0 : 1);
        px(x, y, 1, 1, C.ink); px(x + 1, y + 1, 1, 1, C.ink); px(x + 2, y, 1, 1, C.ink); });
    }
    function sea() {
      const band = (H - HORIZON) / SEA.length;
      SEA.forEach((col, i) => px(0, HORIZON + Math.floor(i * band), W, Math.ceil(band) + 1, col));
      // the sun's path on the water, shimmering
      for (let y = HORIZON + 1; y < WATER + 8; y += 2) {
        const spread = 4 + (y - HORIZON) * 0.6;
        for (let i = 0; i < 3; i++) {
          const ph = clock * (1.4 + i * 0.5) + y * 1.3 + i * 2;
          if (Math.sin(ph) < 0.15) continue;
          const x = 148 + Math.sin(ph * 0.7 + i) * spread, len = 1 + ((y + i) % 3);
          px(x, y, len, 1, y < HORIZON + 8 ? C.sunHi : C.sun);
        }
      }
      // the line where the stone meets the water
      for (let x = 22; x < W; x += 1) if (((x + Math.floor(clock * 4)) % 9) < 4) px(x, WATER, 1, 1, '#6e3554');
      // where your best throw went down: a little gold marker
      if (bestX > 0) { const x = Math.round(bestX); px(x, WATER - 6, 1, 6, C.ink); px(x + 1, WATER - 6, 3, 2, C.gold); }
    }
    function shore() {
      // a low sand bank on the left you throw from
      for (let x = 0; x < 30; x++) { const top = 66 + Math.round(Math.pow(x / 30, 2) * 12); px(x, top, 1, H - top, x < 26 ? C.sand : C.sandLo); px(x, top, 1, 1, C.sandHi); }
      px(4, 80, 1, 1, '#a85a4a'); px(12, 86, 1, 1, '#6d5a54'); px(20, 84, 1, 1, '#a85a4a');
      // foam along its edge
      for (let i = 0; i < 6; i++) { const x = 24 + i + Math.round(Math.sin(clock * 1.6 + i) * 1.5); px(x, 78 + (i % 2), 1, 1, C.cream); }
    }
    function drawStone(x, y, glow) {
      if (glow) { px(x - 1, y - 1, 5, 4, 'rgba(255,233,176,.35)'); }
      px(x, y, 3, 1, C.stone); px(x, y + 1, 3, 1, C.stoneSh); px(x + 1, y - 0, 1, 1, C.cream);
    }
    function meter() {
      const x = 6, y = 8, h = 30;
      px(x - 1, y - 1, 6, h + 2, C.ink);
      px(x, y, 4, h, '#2c1836');
      const zone = Math.round(h * 0.15);
      px(x, y, 4, zone, '#5e3a24');                                   // the gold zone, dim until you reach it
      const fill = Math.round(h * power), gold = power >= 0.85;
      if (fill) px(x, y + h - fill, 4, fill, gold ? C.sun : power > 0.5 ? C.orange : C.coral);
      if (gold) px(x - 1, y - 2, 6, 1, C.sunHi);
    }
    function effects(dt) {
      rings = rings.filter((r) => (r.age += dt) < 0.9);
      for (const r of rings) {
        const w = Math.round(2 + r.age * 16), col = r.age < 0.3 ? C.cream : r.age < 0.6 ? C.sun : '#9a5064';
        px(r.x - w, WATER, 2, 1, col); px(r.x + w - 1, WATER, 2, 1, col);
        if (r.age < 0.45) { px(r.x - Math.round(w / 2), WATER + 1, 1, 1, col); px(r.x + Math.round(w / 2), WATER + 1, 1, 1, col); }
      }
      drops = drops.filter((d) => (d.vy += G * 0.6 * dt, d.x += d.vx * dt, d.y += d.vy * dt, d.y < WATER + 1));
      for (const d of drops) px(d.x, d.y, 1, 1, C.cream);
    }
    function splash(x, n, big) {
      rings.push({ x: Math.round(x), age: 0 });
      for (let i = 0; i < n; i++) drops.push({ x, y: WATER - 1, vx: (Math.random() - 0.5) * (big ? 40 : 24), vy: -(30 + Math.random() * (big ? 70 : 40)) });
    }

    function step(dt) {
      clock += dt;
      if (mode === 'charge') power = powerAt(clock - t0);
      if (mode === 'fly' && stone) {
        const s = stone;
        s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y >= WATER - 1 && s.vy > 0) {
          if (s.vx > MIN_VX && s.x < W - 4) {
            skips++; nowEl.textContent = skips; buzz(6);
            s.y = WATER - 1; s.vy = -s.vx * LIFT; s.vx *= s.fr;
            splash(s.x, 3, false);
          } else {
            splash(s.x, 7, true); buzz([18, 30, 12]);
            land(s.x); stone = null;
          }
        }
      }
    }
    function render(dt) {
      sky(); sea(); shore(); effects(dt);
      if (mode === 'ready' || mode === 'charge') {
        const bob = mode === 'ready' ? (Math.sin(clock * 3) > 0.6 ? -1 : 0) : 0;
        drawStone(START.x, START.y + bob, mode === 'ready' && Math.sin(clock * 3) > 0.6);
        meter();
      }
      if (stone) drawStone(stone.x, stone.y, false);
    }
    function frame(now) {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      step(dt); render(dt);
      const busy = mode === 'charge' || mode === 'fly' || rings.length || drops.length;
      const idle = !document.documentElement.classList.contains('still');
      if (!el.hidden && seen && (busy || idle)) raf = requestAnimationFrame(frame); else last = 0;
    }
    const kick = () => { if (!raf && !el.hidden) { last = 0; raf = requestAnimationFrame(frame); } };

    function begin() {
      if (mode === 'fly') return;
      mode = 'charge'; t0 = clock; power = 0; skips = 0; nowEl.textContent = 0; buzz(4); kick();
    }
    function release() {
      if (mode !== 'charge') return;
      sweet = power >= 0.85;
      const p = power;
      stone = { x: START.x, y: START.y, vx: 60 + p * 112, vy: -22 - p * 18, fr: (sweet ? 0.885 : 0.855) + (Math.random() - 0.5) * 0.012 };
      mode = 'fly'; buzz(sweet ? [8, 20, 8] : 8); kick();
    }
    function cancel() { if (mode === 'charge') { mode = 'ready'; power = 0; kick(); } }
    function land(x) {
      mode = 'done';
      const msg = skips === 0 ? 'Plop. Straight in. Try a longer hold.' :
        skips === 1 ? 'One skip. Hold a little longer.' :
        (skips + ' skips' + (sweet ? ', with spin' : '') + '!');
      let rec = '';
      if (skips > best) { best = skips; bestX = x; bestEl.textContent = best; rec = ' New best!';
        try { localStorage.setItem('stones-best', best); localStorage.setItem('stones-best-x', Math.round(x)); } catch (e) {} }
      res.textContent = msg + rec + ' Hold to throw again.';
      el.classList.toggle('sg-rec', !!rec);
      setTimeout(() => { if (mode === 'done') { mode = 'ready'; power = 0; } kick(); }, 600);
    }

    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      cv.focus({ preventScroll: true }); begin();
    });
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', cancel);
    cv.addEventListener('lostpointercapture', () => { if (mode === 'charge') release(); });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } else if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); });
    cv.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    cv.addEventListener('blur', cancel);

    function fit() {   // whole-number scale when there's room, else fill the width
      const avail = el.querySelector('.sg-board').clientWidth || el.clientWidth; if (!avail) return;
      let s = Math.floor(avail / W); s = s >= 2 ? Math.min(s, 4) : avail / W;
      cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    }
    if (root.ResizeObserver) new ResizeObserver(fit).observe(el);
    if (root.IntersectionObserver) new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) kick(); }).observe(cv);
    fit(); render(0); kick();
    return (el._stones = { kick, fit, get mode() { return mode; }, get skips() { return skips; }, begin, release });
  }

  function auto() {
    document.querySelectorAll('[data-stone-open]').forEach((b) => b.addEventListener('click', () => {
      const t = document.getElementById(b.getAttribute('aria-controls')); if (!t) return;
      const open = t.hidden; t.hidden = !open; b.setAttribute('aria-expanded', open);
      if (open) { const g = mount(t); g.fit(); g.kick(); }
    }));
  }
  root.StoneSkip = { mount };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); }
})(typeof window !== 'undefined' ? window : globalThis);
