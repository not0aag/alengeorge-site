/* Which book? A well-loved line appears on an old page, letter by letter; pick the book it comes from.
   Vanilla JS, pixel covers drawn in code. <div data-book-game id="bookGame" hidden>,
   opened by <button data-book-open aria-controls="bookGame" aria-expanded="false">.
   One short line, credited to its author, book and translator. */
(function (root) {
  'use strict';
  const LINE = 'I opened myself to the gentle indifference of the world.';
  const ANSWER = 'The Stranger', CREDIT = 'Albert Camus, The Stranger (translated by Matthew Ward)';
  const BOOKS = [
    { title: 'The Stranger', cover: '#e9c9a6', band: '#3a1c1f', mark: '#d96a5e' },
    { title: 'A Thousand Splendid Suns', cover: '#d96a5e', band: '#ffd36b', mark: '#fff4e6' },
    { title: 'The Kite Runner', cover: '#4b6c8a', band: '#ffab3f', mark: '#fff4e6' }
  ];
  const still = () => document.documentElement.classList.contains('still') ||
    (root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const buzz = (p) => { try { if (root.haptic) root.haptic(p); } catch (e) {} };

  function cover(cv, b) {   // a 14x18 pixel book cover, drawn at 3x by CSS
    const c = cv.getContext('2d'), px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    px(0, 0, 14, 18, '#1e0e0d');
    px(1, 1, 12, 16, b.cover);
    px(1, 1, 2, 16, 'rgba(30,14,13,.25)');       // spine shadow
    px(4, 4, 7, 2, b.band); px(4, 8, 7, 1, b.band);
    px(6, 11, 3, 3, b.mark); px(7, 10, 1, 5, b.mark); px(5, 12, 5, 1, b.mark);   // a little star
    px(12, 2, 1, 15, 'rgba(255,244,230,.35)');   // page edge
  }

  function mount(el) {
    if (el._books) return el._books;
    el.classList.add('bk');
    el.innerHTML =
      '<p class="bk-q">Which book?</p>' +
      '<figure class="bk-page"><span class="bk-stars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
      '<blockquote class="bk-line"><p><span class="bk-typed" aria-hidden="true"></span><span class="bk-caret" aria-hidden="true"></span>' +
      '<span class="sr">' + LINE + '</span></p></blockquote>' +
      '<figcaption class="bk-credit" hidden></figcaption></figure>' +
      '<div class="bk-opts" role="group" aria-label="Pick the book"></div>' +
      '<p class="bk-res" role="status" aria-live="polite"></p>' +
      '<div class="bk-row"><button class="btn main bk-again" type="button" hidden>Read it again</button></div>';
    const typed = el.querySelector('.bk-typed'), page = el.querySelector('.bk-page'), credit = el.querySelector('.bk-credit');
    const opts = el.querySelector('.bk-opts'), res = el.querySelector('.bk-res'), again = el.querySelector('.bk-again');
    let timer = 0, done = false;

    function type() {
      clearTimeout(timer); el.classList.remove('bk-typing');
      if (still()) { typed.textContent = LINE; return; }
      let i = 0; typed.textContent = ''; el.classList.add('bk-typing');
      (function step() {
        typed.textContent = LINE.slice(0, ++i);
        if (i < LINE.length) timer = setTimeout(step, LINE[i - 1] === ' ' ? 70 : 38);
        else el.classList.remove('bk-typing');
      })();
    }
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    function deal() {
      done = false; opts.innerHTML = ''; res.textContent = ''; credit.hidden = true; again.hidden = true;
      page.classList.remove('bk-won');
      shuffle(BOOKS.slice()).forEach((b, n) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'btn bk-opt'; btn.style.setProperty('--d', n * 90 + 'ms');
        btn.innerHTML = '<canvas width="14" height="18" aria-hidden="true"></canvas><span>' + b.title + '</span>';
        cover(btn.querySelector('canvas'), b);
        btn.addEventListener('click', () => pick(btn, b));
        opts.appendChild(btn);
      });
      type();
    }
    function pick(btn, b) {
      if (done || btn.disabled) return;
      if (b.title === ANSWER) {
        done = true; clearTimeout(timer); typed.textContent = LINE; el.classList.remove('bk-typing');
        btn.classList.add('right'); opts.querySelectorAll('.bk-opt').forEach((o) => { o.disabled = true; });
        credit.textContent = CREDIT; credit.hidden = false; page.classList.add('bk-won');
        res.textContent = 'Yes! It\'s the last page of The Stranger.';
        again.hidden = false; buzz([12, 40, 12]);
      } else {
        btn.classList.add('wrong'); btn.disabled = true;
        res.textContent = 'Not ' + b.title + '. Try another.'; buzz(30);
      }
    }
    again.addEventListener('click', () => { deal(); const f = opts.querySelector('button'); if (f) f.focus({ preventScroll: true }); });
    deal();
    return (el._books = { deal, type, get done() { return done; } });
  }

  function auto() {
    document.querySelectorAll('[data-book-open]').forEach((b) => b.addEventListener('click', () => {
      const t = document.getElementById(b.getAttribute('aria-controls')); if (!t) return;
      const open = t.hidden; t.hidden = !open; b.setAttribute('aria-expanded', open);
      if (open) {
        const g = mount(t); if (t._shown) g.type(); t._shown = true;
        t.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
      }
    }));
  }
  root.WhichBook = { mount };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); }
})(typeof window !== 'undefined' ? window : globalThis);
