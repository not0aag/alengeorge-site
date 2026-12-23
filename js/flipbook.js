/* A little book to flip through. Two pages side by side where there is room, one on phones.
   js/site.js loads this file the first time the book is asked for and calls FlipBook.toggle(button).
   Text comes from a small JSON file, and is cut into pages to fit the screen.
   <div data-src="books/book.json" id="peekBook" hidden>, opened by
   <button data-book-open aria-controls="peekBook" aria-expanded="false">.
   JSON: { "title", "author", "note", "parts": [ { "label", "paras": ["...", ...] } ] } */
(function (root) {
  'use strict';
  const still = () => document.documentElement.classList.contains('still') ||
    (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function mount(el) {
    if (el._book) return el._book;
    el.classList.add('fb');
    el.innerHTML =
      '<div class="fb-top"><p class="fb-title"></p><button class="fb-x" type="button" aria-label="Close the book">Close</button></div>' +
      '<div class="fb-book" tabindex="0" role="group" aria-roledescription="book" aria-label="Book">' +
        '<div class="fb-page fb-l" aria-hidden="false"></div><div class="fb-page fb-r"></div>' +
        '<div class="fb-leaf" aria-hidden="true"><div class="fb-face fb-front fb-page"></div><div class="fb-face fb-back fb-page"></div></div>' +
        '<div class="fb-measure fb-page" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="fb-nav"><button class="fb-prev" type="button" aria-label="Previous page">Previous</button>' +
        '<span class="fb-count" aria-live="polite"></span>' +
        '<button class="fb-next" type="button" aria-label="Next page">Next</button></div>' +
      '<div class="fb-jump" role="group" aria-label="Go to"></div>';
    const book = el.querySelector('.fb-book'), L = el.querySelector('.fb-l'), R = el.querySelector('.fb-r');
    const leaf = el.querySelector('.fb-leaf'), front = el.querySelector('.fb-front'), back = el.querySelector('.fb-back');
    const meas = el.querySelector('.fb-measure'), count = el.querySelector('.fb-count'), jump = el.querySelector('.fb-jump');
    const prevB = el.querySelector('.fb-prev'), nextB = el.querySelector('.fb-next'), title = el.querySelector('.fb-title');
    let data = null, pages = [], at = 0, busy = false, wide = true, starts = [], cut = '';

    const two = () => el.clientWidth >= 620;
    const size = () => el.clientWidth + ' ' + L.clientHeight;
    const step = () => (wide ? 2 : 1);

    // cut every part's paragraphs into pages that fit the page box exactly
    function paginate() {
      wide = two(); el.classList.toggle('fb-one', !wide); cut = size();
      pages = []; starts = [];
      const note = (data.note ? '<p class="fb-cn">' + esc(data.note) + '</p>' : '') + '<p class="fb-hint">Tap Next or swipe to turn the page</p>';
      const cover = '<canvas class="fb-art" aria-hidden="true"></canvas>' +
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
          pages.push({ html: html(lo), part: pi, word: i }); i += lo; first = false;
        }
      });
      pages.push({ cls: 'fb-end', html: '<p class="fb-ct">The end</p><span class="fb-orn"></span><p class="fb-ca">' + esc(data.credit || '') + '</p>' });
      if (wide && pages.length % 2 === 1) pages.push({ cls: 'fb-blank', html: '' });
      jump.innerHTML = '<button class="fb-j" type="button" data-to="0">Cover</button>' +
        starts.map((s) => '<button class="fb-j" type="button" data-to="' + s.at + '">' + esc(s.label) + '</button>').join('');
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
      box.querySelectorAll('.fb-art').forEach(paint);
    };
    function show() {
      at = Math.max(0, Math.min(at, pages.length - 1)); if (wide) at -= at % 2;
      fill(L, pages[at], at); fill(R, wide ? pages[at + 1] : null, at + 1);
      R.hidden = !wide;
      prevB.disabled = at === 0; nextB.disabled = at + step() >= pages.length;
      count.textContent = (wide ? 'Pages ' + (at + 1) + '–' + Math.min(at + 2, pages.length) : 'Page ' + (at + 1)) + ' of ' + pages.length;
      book.setAttribute('aria-label', title.textContent + ', ' + count.textContent);
      let cur = null; jump.querySelectorAll('.fb-j').forEach((b) => { b.classList.remove('on'); b.removeAttribute('aria-current'); if (+b.dataset.to <= at) cur = b; }); if (cur) { cur.classList.add('on'); cur.setAttribute('aria-current', 'true'); }
    }
    function go(to, dir) {
      if (busy || !pages.length) return;
      to = Math.max(0, Math.min(to, pages.length - 1)); if (wide) to -= to % 2;
      if (to === at) return;
      if (still()) { at = to; show(); return; }
      busy = true; const fwd = dir ? dir > 0 : to > at;
      // the leaf is a right-hand page with the next left-hand page on its back
      if (wide) {
        fill(front, fwd ? pages[at + 1] : pages[to + 1], fwd ? at + 1 : to + 1);
        fill(back, fwd ? pages[to] : pages[at], fwd ? to : at);
        // under the leaf: the far side already shows the new spread
        if (fwd) fill(R, pages[to + 1], to + 1); else fill(L, pages[to], to);
      } else {
        // one page: the old one lifts away, or the earlier one comes back down over it
        fill(front, fwd ? pages[at] : pages[to], fwd ? at : to); if (fwd) fill(L, pages[to], to);
      }
      leaf.className = 'fb-leaf ' + (fwd ? 'fb-fwd' : 'fb-bwd');
      book.classList.add(fwd ? 'fb-t-fwd' : 'fb-t-bwd');
      const done = () => { if (!busy) return; leaf.className = 'fb-leaf'; book.classList.remove('fb-t-fwd', 'fb-t-bwd'); at = to; busy = false; show(); };
      const end = (e) => { if (e.target !== leaf || e.pseudoElement) return; leaf.removeEventListener('animationend', end); done(); }; leaf.addEventListener('animationend', end);
      setTimeout(() => { leaf.removeEventListener('animationend', end); done(); }, 1000);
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
    book.addEventListener('pointerdown', (e) => { down = e.isPrimary && !e.button; sx = e.clientX; sy = e.clientY; });
    book.addEventListener('pointerup', (e) => {
      if (!down) return; down = false; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) (dx < 0 ? nextB : prevB).click();
      else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) { const r = book.getBoundingClientRect(); (e.clientX > r.left + r.width / 2 ? nextB : prevB).click(); }
    });
    book.addEventListener('pointercancel', () => { down = false; });
    let rt = 0;
    const refit = () => { clearTimeout(rt); rt = setTimeout(() => {
      if (!data || !el.clientWidth || busy || size() === cut) return; const keep = pages[at] || {}, end = at > 0 && at + step() >= pages.length; paginate();
      if (keep.word === undefined) at = end ? pages.length - 1 : 0; else pages.forEach((p, i) => { if (p.part === keep.part && p.word <= keep.word) at = i; }); show();   // the same words stay open
    }, 150); };
    addEventListener('resize', refit);

    const load = fetch(el.dataset.src || 'books/book.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => {
      data = d; title.textContent = d.title + ' · ' + d.author; paginate(); show();
    }).catch(() => { L.innerHTML = '<p class="fb-ct">The book didn\'t load this time.</p><p>Try again in a moment.</p>'; R.hidden = true; prevB.disabled = nextB.disabled = true; removeEventListener('resize', refit); el._book = null; });
    return (el._book = { load, go: (n) => go(n), get at() { return at; }, get pages() { return pages.length; }, refit });
  }

  function toggle(b) {
    const t = document.getElementById(b.getAttribute('aria-controls')); if (!t) return;
    const open = t.hidden; t.hidden = !open; b.setAttribute('aria-expanded', open); if (!open) return;
    const had = t._book, g = mount(t); if (had) g.refit();
    t.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
    g.load.then(() => { const k = t.querySelector('.fb-book'); if (k && !t.hidden) k.focus({ preventScroll: true }); });
  }

  /* the cover picture: a beetle seen from above, dark against a low sun, woven from small letters.
     It is worked out once on a small grid, then every point of the grid becomes a letter in its own colour. */
  function beetle() {
    const W = 48, H = 44, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), dot = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
    if (!c) return null;
    const cx = 24, cy = 22, d = (x, y) => Math.hypot(x + .5 - cx, y + .5 - cy);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = d(x, y);
      if (r < 16.5) dot(x, y, d(x - 1, y - 1) >= 16.5 ? '#ffcf8a' : d(x + 1, y + 1) >= 16.5 ? '#e98a6a' : '#f2b06b');
      else if (r >= 18.5 && r < 19.5) dot(x, y, '#ffcf8a');
    }
    const line = (x0, y0, x1, y1) => {   // one point wide, corner to corner
      let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
      for (;;) { dot(x0, y0, '#2a1838'); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    };
    const poly = (pts, mirror) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [p, q] = pts[i]; mirror ? line(47 - a, b, 47 - p, q) : line(a, b, p, q); } };
    poly([[18, 13], [14, 11], [13, 8]]); poly([[18, 13], [14, 11], [13, 8]], 1);
    poly([[17, 21], [13, 20], [11, 23]]); poly([[17, 21], [13, 20], [11, 23]], 1);
    poly([[18, 29], [14, 31], [13, 35]]); poly([[18, 29], [14, 31], [13, 35]], 1);
    poly([[21, 7], [19, 5], [17, 4]]); poly([[21, 7], [19, 5], [17, 4]], 1);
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
    return cv;
  }
  const INK = '=+*oxO%#8@';
  let cover = null;
  function paint(cv) {
    const S = 9, src = cover || (cover = beetle()); if (!src) return; const w = src.width, h = src.height; cv.width = w * S; cv.height = h * S; const g = cv.getContext('2d'); if (!g) return;
    const px = src.getContext('2d').getImageData(0, 0, w, h).data; g.font = '600 13px "IBM Plex Mono",monospace'; g.textAlign = 'center';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!px[i + 3]) continue; const c = px[i] + ',' + px[i + 1] + ',' + px[i + 2], l = (px[i] + px[i + 1] + px[i + 2]) / 765;
      g.fillStyle = 'rgba(' + c + ',.62)'; g.beginPath(); g.arc((x + .5) * S, (y + .5) * S, S * .62, 0, 7); g.fill();
      g.fillStyle = 'rgb(' + c + ')'; g.fillText(INK[Math.min(9, l * 10 | 0)], (x + .5) * S, (y + 1) * S + 1);
    }
  }

  root.FlipBook = { mount, toggle };
})(typeof window !== 'undefined' ? window : globalThis);
