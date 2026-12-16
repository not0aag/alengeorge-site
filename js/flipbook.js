/* A little pixel book to flip through. Two pages side by side on wide screens, one on phones.
   Text comes from a small JSON file loaded on first open, and is cut into pages to fit the screen.
   <div data-flipbook data-src="books/book.json" id="peekBook" hidden>, opened by
   <button data-book-open aria-controls="peekBook" aria-expanded="false">.
   JSON: { "title", "author", "note", "parts": [ { "label", "paras": ["...", ...] } ] } */
(function (root) {
  'use strict';
  const still = () => document.documentElement.classList.contains('still') ||
    (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const buzz = (p) => { try { if (root.haptic) root.haptic(p); } catch (e) {} };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function mount(el) {
    if (el._book) return el._book;
    el.classList.add('fb');
    el.innerHTML =
      '<div class="fb-top"><p class="fb-title"></p><button class="fb-x" type="button" aria-label="Close the book">×</button></div>' +
      '<div class="fb-book" tabindex="0" role="group" aria-roledescription="book" aria-label="Book">' +
        '<div class="fb-page fb-l" aria-hidden="false"></div><div class="fb-page fb-r"></div>' +
        '<div class="fb-leaf" aria-hidden="true"><div class="fb-face fb-front fb-page"></div><div class="fb-face fb-back fb-page"></div></div>' +
        '<div class="fb-measure fb-page" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="fb-nav"><button class="btn fb-prev" type="button" aria-label="Previous page">◀</button>' +
        '<span class="fb-count" aria-live="polite"></span>' +
        '<button class="btn main fb-next" type="button" aria-label="Next page">▶</button></div>' +
      '<div class="fb-jump" role="group" aria-label="Go to"></div>';
    const book = el.querySelector('.fb-book'), L = el.querySelector('.fb-l'), R = el.querySelector('.fb-r');
    const leaf = el.querySelector('.fb-leaf'), front = el.querySelector('.fb-front'), back = el.querySelector('.fb-back');
    const meas = el.querySelector('.fb-measure'), count = el.querySelector('.fb-count'), jump = el.querySelector('.fb-jump');
    const prevB = el.querySelector('.fb-prev'), nextB = el.querySelector('.fb-next'), title = el.querySelector('.fb-title');
    let data = null, pages = [], at = 0, busy = false, wide = true, starts = [];

    const two = () => root.matchMedia ? matchMedia('(min-width: 720px)').matches : true;
    const step = () => (wide ? 2 : 1);

    // cut every part's paragraphs into pages that fit the page box exactly
    function paginate() {
      wide = two(); el.classList.toggle('fb-one', !wide);
      pages = []; starts = [];
      const note = (data.note ? '<p class="fb-cn">' + esc(data.note) + '</p>' : '') + '<p class="fb-hint">Tap ▶ or swipe to turn the page</p>';
      const cover = '<canvas class="fb-art" aria-hidden="true"></canvas>' +   /* fx-07: the pixel cover picture */
        '<p class="fb-ct">' + esc(data.title) + '</p><p class="fb-ca">' + esc(data.author) + '</p>';
      // wide: the cover on the left and the note on the inside page next to it, so no spread opens half empty
      if (wide) pages.push({ cls: 'fb-cover', html: cover }, { cls: 'fb-gap fb-inside', html: note });
      else pages.push({ cls: 'fb-cover', html: cover + note });
      data.parts.forEach((part, pi) => {
        if (pi > 0 && part.gap) pages.push({ cls: 'fb-gap', html: '<p>' + esc(part.gap) + '</p>' });
        if (wide && pages.length % 2 === 1) pages.push({ cls: 'fb-blank', html: '' });   // each part starts on a left page
        starts.push({ label: part.label, at: pages.length });
        const words = []; part.paras.forEach((p, i) => { p.split(/\s+/).filter(Boolean).forEach((w, j) => words.push({ w, br: i > 0 && j === 0 })); });
        let i = 0, first = true;
        while (i < words.length) {
          const head = first ? '<p class="fb-part">' + esc(part.label) + '</p>' : '';
          const html = (n) => head + build(words, i, n);
          let lo = 1, hi = Math.min(words.length - i, 400);
          meas.innerHTML = html(hi);
          if (meas.scrollHeight > meas.clientHeight + 1) {
            while (lo < hi) { const mid = (lo + hi + 1) >> 1; meas.innerHTML = html(mid); if (meas.scrollHeight > meas.clientHeight + 1) hi = mid - 1; else lo = mid; }
          } else lo = hi;
          pages.push({ html: html(lo) }); i += lo; first = false;
        }
      });
      pages.push({ cls: 'fb-end', html: '<p class="fb-ct">The end</p><canvas class="fb-orn" aria-hidden="true"></canvas><p class="fb-ca">' + esc(data.credit || '') + '</p>' });
      if (wide && pages.length % 2 === 1) pages.push({ cls: 'fb-blank', html: '' });
      jump.innerHTML = '<button class="btn fb-j" type="button" data-to="0">Cover</button>' +
        starts.map((s) => '<button class="btn fb-j" type="button" data-to="' + s.at + '">' + esc(s.label) + '</button>').join('');
    }
    function build(words, from, n) {
      let out = '<p>', open = true;
      for (let k = from; k < from + n; k++) {
        if (words[k].br && k > from) { out += '</p><p>'; }
        out += esc(words[k].w) + ' ';
      }
      return out + (open ? '</p>' : '');
    }
    const fill = (box, p, num) => {
      box.className = box.className.replace(/\s?fb-(cover|gap|inside|blank|end)\b/g, '') + (p && p.cls ? ' ' + p.cls : '');
      box.innerHTML = p ? p.html + (p.cls ? '' : '<span class="fb-num">' + (num + 1) + '</span>') : '';
      art(box, box === L || box === R);   /* fx-07: paint the cover picture and the end ornament */
    };
    function show() {
      at = Math.max(0, Math.min(at, pages.length - 1)); if (wide) at -= at % 2;
      fill(L, pages[at], at); fill(R, wide ? pages[at + 1] : null, at + 1);
      R.hidden = !wide;
      prevB.disabled = at === 0; nextB.disabled = at + step() >= pages.length;
      count.textContent = (wide ? 'Pages ' + (at + 1) + '–' + Math.min(at + 2, pages.length) : 'Page ' + (at + 1)) + ' of ' + pages.length;
      book.setAttribute('aria-label', title.textContent + ', ' + count.textContent);
      let cur = null; jump.querySelectorAll('.fb-j').forEach((b) => { b.classList.remove('on'); if (+b.dataset.to <= at) cur = b; }); if (cur) cur.classList.add('on');
    }
    function go(to, dir) {
      if (busy || !pages.length) return;
      to = Math.max(0, Math.min(to, pages.length - 1)); if (wide) to -= to % 2;
      if (to === at) return;
      buzz(8);
      if (still()) { at = to; show(); return; }
      busy = true; const fwd = dir ? dir > 0 : to > at;
      // the leaf shows the page being turned on its front and the page it lands on on its back
      if (wide) {
        fill(front, fwd ? pages[at + 1] : pages[at], fwd ? at + 1 : at);
        fill(back, fwd ? pages[to] : pages[to + 1], fwd ? to : to + 1);
        // under the leaf: the far side already shows the new spread
        if (fwd) fill(R, pages[to + 1], to + 1); else fill(L, pages[to], to);
      } else {
        fill(front, pages[at], at); fill(back, pages[to], to); fill(L, pages[to], to);
      }
      leaf.className = 'fb-leaf ' + (fwd ? 'fb-fwd' : 'fb-bwd');
      book.classList.add(fwd ? 'fb-t-fwd' : 'fb-t-bwd');   /* fx-07: shade the pages under the turning leaf */
      const done = () => { leaf.className = 'fb-leaf'; book.classList.remove('fb-t-fwd', 'fb-t-bwd'); at = to; busy = false; show(); };
      leaf.addEventListener('animationend', done, { once: true });
      setTimeout(() => { if (busy) done(); }, 900);
    }
    prevB.addEventListener('click', () => go(at - step(), -1));
    nextB.addEventListener('click', () => go(at + step(), 1));
    jump.addEventListener('click', (e) => { const b = e.target.closest('.fb-j'); if (b) go(+b.dataset.to); });
    el.querySelector('.fb-x').addEventListener('click', () => { const o = document.querySelector('[aria-controls="' + el.id + '"]'); if (o) { o.click(); o.focus({ preventScroll: true }); } });
    book.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); nextB.click(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prevB.click(); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(pages.length - 1); }
    });
    // swipe to turn
    let sx = 0, sy = 0, down = false;
    book.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; });
    book.addEventListener('pointerup', (e) => {
      if (!down) return; down = false; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) (dx < 0 ? nextB : prevB).click();
      else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { const r = book.getBoundingClientRect(); (e.clientX > r.left + r.width / 2 ? nextB : prevB).click(); }
    });
    let rt = 0;
    const refit = () => { clearTimeout(rt); rt = setTimeout(() => { if (!data || el.hidden) return; const keep = at && pages[at]; paginate(); at = keep ? Math.min(at, pages.length - 1) : 0; show(); }, 150); };
    addEventListener('resize', refit);

    const load = fetch(el.dataset.src || 'books/book.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => {
      data = d; title.textContent = d.title + ' · ' + d.author; paginate(); show();
    }).catch(() => { L.innerHTML = '<p class="fb-ct">The book didn\'t load this time.</p><p>Try again in a moment.</p>'; R.hidden = true; prevB.disabled = nextB.disabled = true; });
    return (el._book = { load, go: (n) => go(n), get at() { return at; }, get pages() { return pages.length; }, refit });
  }

  function auto() {
    document.querySelectorAll('[data-book-open]').forEach((b) => b.addEventListener('click', () => {
      const t = document.getElementById(b.getAttribute('aria-controls')); if (!t) return;
      const open = t.hidden; t.hidden = !open; b.setAttribute('aria-expanded', open);
      if (open) {
        const g = mount(t); g.refit();
        t.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
        g.load.then(() => { const bk = t.querySelector('.fb-book'); if (bk) bk.focus({ preventScroll: true }); });
      }
    }));
  }

  /* fx-07: the cover picture, original pixel art: a beetle seen from above, dark against a low sun with a
     solid 1-px ring, lit from the upper left (rim light on the lit edges, plum shadow on the far ones).
     Every few seconds its legs flicker, the way the first page says. 48x44 art pixels at 2 CSS px. */
  const BEETLE = [];
  function beetle(f) {
    if (BEETLE[f]) return BEETLE[f];
    const W = 48, H = 44, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), dot = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
    if (!c) return null;
    const cx = 24, cy = 22, d = (x, y) => Math.hypot(x + .5 - cx, y + .5 - cy);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = d(x, y);
      if (r < 16.5) dot(x, y, d(x - 1, y - 1) >= 16.5 ? '#ffcf8a' : d(x + 1, y + 1) >= 16.5 ? '#e98a6a' : '#f2b06b');
      else if (r >= 18.5 && r < 19.5) dot(x, y, '#ffcf8a');
    }
    const line = (x0, y0, x1, y1) => {   // Bresenham, so legs stay one clean pixel wide
      let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
      for (;;) { dot(x0, y0, '#2a1838'); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    };
    const poly = (pts, mirror) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [p, q] = pts[i]; mirror ? line(47 - a, b, 47 - p, q) : line(a, b, p, q); } };
    const t = f === 1;   // frame 1: a tripod of legs shifted, and the feelers flicked
    poly([[18, 13], [14, 11], t ? [12, 9] : [13, 8]]); poly([[18, 13], [14, 11], [13, 8]], 1);
    poly([[17, 21], [13, 20], [11, 23]]); poly([[17, 21], [13, 20], t ? [10, 22] : [11, 23]], 1);
    poly([[18, 29], [14, 31], t ? [12, 34] : [13, 35]]); poly([[18, 29], [14, 31], [13, 35]], 1);
    poly([[21, 7], [19, 5], t ? [18, 3] : [17, 4]]); poly([[21, 7], [19, 5], [17, 4]], 1);
    const inE = (x, y) => ((x + .5 - 24) / 8) ** 2 + ((y + .5 - 26) / 10) ** 2 < 1;
    const inP = (x, y) => ((x + .5 - 24) / 6.5) ** 2 + ((y + .5 - 14.5) / 3.6) ** 2 < 1;
    const inH = (x, y) => ((x + .5 - 24) / 3.5) ** 2 + ((y + .5 - 9) / 2.6) ** 2 < 1;
    const part = (x, y) => (inP(x, y) ? 'p' : inE(x, y) ? 'e' : inH(x, y) ? 'h' : '');
    for (let y = 4; y < 38; y++) for (let x = 14; x < 34; x++) {
      const k = part(x, y); if (!k) continue;
      let col = k === 'e' ? '#4b2a52' : k === 'p' ? '#3a2147' : '#2a1838';
      if (k === 'e' && x === 23 && y > 17) col = '#2a1838';
      else if (k === 'e' && x === 24 && y > 17) col = '#6e3554';
      if (k === 'e' && part(x, y - 1) === 'p') col = '#2a1838';
      if (k === 'p' && part(x, y - 1) === 'h') col = '#1e0e14';
      if (k === 'e' && x === 19 && y >= 20 && y <= 27) col = y === 21 || y === 22 ? '#b85a66' : '#8c4060';
      if (k === 'e' && x === 27 && y >= 21 && y <= 23) col = '#6e3554';
      if (k === 'p' && y === 13 && (x === 21 || x === 22)) col = '#6e3554';
      if (!part(x + 1, y) || !part(x, y + 1)) col = '#1e0e14';
      else if (!part(x - 1, y) || !part(x, y - 1)) col = '#8c4060';
      dot(x, y, col);
    }
    for (const [x, y] of [[5, 6], [42, 9], [44, 36]]) dot(x, y, '#ffe9b0');
    return (BEETLE[f] = cv);
  }
  const ORN = ['..........#..........', '...#.....###.....#...', '#######.#####.#######', '...#.....###.....#...', '..........#..........'];
  function ornament(cv) {
    cv.width = ORN[0].length; cv.height = ORN.length; cv.style.width = cv.width * 2 + 'px'; cv.style.height = cv.height * 2 + 'px';
    const c = cv.getContext('2d'); if (!c) return; c.fillStyle = '#8a3b1c';
    ORN.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') c.fillRect(x, y, 1, 1); });
  }
  function drawBeetle(cv, f) {
    const c = cv.getContext && cv.getContext('2d'); if (!c) return;
    const src = beetle(f); if (!src) return;
    if (cv.width !== src.width) { cv.width = src.width; cv.height = src.height; cv.style.width = src.width * 2 + 'px'; cv.style.height = src.height * 2 + 'px'; }
    c.clearRect(0, 0, cv.width, cv.height); c.drawImage(src, 0, 0);
  }
  // the flicker: a long rest, then four quick frames; only while the cover is on screen and motion is on
  const twitch = new Set(); let twRaf = 0, twT0 = 0;
  const TW = [[0, 2800], [1, 140], [0, 120], [1, 140], [0, 0]];
  function twTick(now) {
    twRaf = 0;
    for (const cv of twitch) if (!cv.isConnected || cv.closest('[hidden]') || still()) { if (cv.isConnected) drawBeetle(cv, 0); twitch.delete(cv); }
    if (!twitch.size || document.hidden) return;
    let t = (now - twT0) % 3340, f = 0;
    for (const [fr, ms] of TW) { if (t < ms || !ms) { f = fr; break; } t -= ms; }
    for (const cv of twitch) if (cv._f !== f) { cv._f = f; drawBeetle(cv, f); }
    twRaf = requestAnimationFrame(twTick);
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && twitch.size && !twRaf) twRaf = requestAnimationFrame(twTick); });
  function art(box, lively) {
    box.querySelectorAll('.fb-orn').forEach(ornament);
    box.querySelectorAll('.fb-art').forEach((cv) => {
      drawBeetle(cv, 0); cv._f = 0;
      if (lively && !still() && root.requestAnimationFrame) { if (!twitch.size) twT0 = performance.now(); twitch.add(cv); if (!twRaf) twRaf = requestAnimationFrame(twTick); }
    });
  }

  root.FlipBook = { mount };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); }
})(typeof window !== 'undefined' ? window : globalThis);
