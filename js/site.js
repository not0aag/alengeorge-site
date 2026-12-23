/* Everything over the scene: the three doors, the project player, the flag game, the pages and the little details.
   Words and controls are ordinary HTML. The pictures are set in text characters (js/sprites.js, js/films.js). */
(() => {
  // html.still is set before anything is drawn (index.html): by the pause button, or by a device that asks for less motion
  const still = document.documentElement.classList.contains('still'), reduced = still;
  const $ = (s) => document.querySelector(s);
  try { console.log('%cHi there, curious one.%c\nEvery picture here is made of letters. Say hi: contact@alengeorge.com', 'font: 16px monospace; color: #ff8a2a', 'font: 13px monospace; color: inherit'); } catch (_) {}
  const GH = 'https://github.com/not0aag/';
  const NEWTAB = '<span class="sr"> (opens in new tab)</span>';
  const bar = $('#bar'), hero = $('#hero');
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 200));

  const projects = window.PROJECTS || [];
  const has = (name) => !!(name && window.Sprites && Sprites.has(name));
  const paint = (cv, name, f = 0) => (has(name) ? Sprites.paint(cv, name, f) : cv);

  /* ---------- a handful of characters thrown in the air ---------- */
  function toss(x, y, n) {
    if (reduced || !document.body.animate) return; const S = '*+o~\'x"^', K = ['#ffe9b0', '#ffcf8a', '#f2b06b', '#e98a6a', '#d96a5e', '#5fb8a0', '#7d9ed1', '#fff4e6'];
    for (let i = 0; i < n; i++) { const b = document.createElement('i'); b.className = 'toss'; b.setAttribute('aria-hidden', 'true'); b.textContent = S[i % S.length]; b.style.cssText = `left:${x}px;top:${y}px;color:${K[i % K.length]}`; document.body.append(b);
      const a = -Math.PI / 2 + (Math.random() - .5) * 1.8, v = 60 + Math.random() * 90, dx = Math.cos(a) * v, up = Math.sin(a) * v, t = 700 + Math.random() * 500;
      b.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx * .7}px,${up}px)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${dx * 1.2}px,${up * .1 + 60}px)`, opacity: 0 }], { duration: t, easing: 'ease-out' }).onfinish = () => b.remove(); }
  }

  /* ---------- a tiny tap you can feel (Android; iPhones have no vibration API, so nothing happens there) ---------- */
  // only after the visitor has done something, never with motion paused, and at most once per 80 ms
  let lastBuzz = 0, touchedPage = false;
  const markGesture = () => { touchedPage = true; };
  addEventListener('pointerdown', markGesture, { capture: true, passive: true });
  addEventListener('keydown', markGesture, { capture: true, passive: true });
  function haptic(p) {
    if (reduced || !navigator.vibrate) return;
    const ua = navigator.userActivation;
    if (!(ua ? ua.hasBeenActive : touchedPage)) return;
    const now = performance.now();
    if (now - lastBuzz < 80) return;
    lastBuzz = now;
    try { navigator.vibrate(p); } catch (e) { /* not allowed here: no buzz */ }
  }
  window.haptic = haptic;   // js/scene.js buzzes when the net is pulled

  /* ---------- Projects: a player. One project at a time with its video already playing;
     swipe, the arrows, the arrow keys or the row of little frames move between them ---------- */
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nameHtml = (p) => esc(p.title || p.name).replace(/-/g, '-<wbr>');
  const tagsOf = (p) => (p.tags && p.tags.length ? p.tags : [p.lang || '']).filter(Boolean).slice(0, 3);
  const say = (box, text) => { const s = box.querySelector('[data-say]'); if (s) s.textContent = text; };
  const screen = $('#screen'), info = $('#info'), strip = $('#strip'), deck = $('#deck');
  const chips = [];
  const V = (document.querySelector('script[src*="site.js"]') || { src: '' }).src.split('v=')[1] || '1';
  let at = -1, moved = false;
  let want = 0, wdir = 0;   // where the visitor asked to go; quick taps while a slide is moving are kept, not dropped
  /* The films are drawn live, character by character (js/films.js and one small file each in js/films/).
     A film's file is fetched when its project, or the one beside it, is on screen. */
  const got = new Map();
  function need(name) {
    if (!name) return Promise.resolve(null); if (window.Films && Films[name]) return Promise.resolve(Films[name]);
    if (!got.has(name)) got.set(name, new Promise((done) => { const s = document.createElement('script'); s.src = `js/films/${name}.js?v=${V}`; s.async = true; s.onload = () => done(Films[name] || null); s.onerror = () => { got.delete(name); done(null); }; document.head.append(s); }));
    return got.get(name);
  }
  const warm = (i) => { const p = projects[(i + projects.length) % projects.length]; if (p && !(navigator.connection && navigator.connection.saveData)) need(p.demo); };
  function slideFor(i) {
    const p = projects[i], el = document.createElement('div'); el.className = 'slide';
    const cv = document.createElement('canvas'); cv.className = 'film'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A short film about ' + (p.title || p.name)); el.append(cv);
    const f = el.film = { stage: FilmStage(cv), film: null, t: 0, on: false, w: 0 };
    need(p.demo).then((film) => { if (!film) { el.classList.add('none'); f.on = false; return; } f.film = film; f.t = still ? film.still : 0; fit(el); });
    return el;
  }
  function fit(el) { const f = el.film; if (!f || !f.film || !el.isConnected) return; const w = screen.clientWidth; if (!w) return; const k = w + '@' + devicePixelRatio; if (f.w !== k) { f.w = k; f.stage.size(w); } f.stage.show(f.film, f.t); }
  const FPS = 15; let filmRaf = 0, filmLast = 0;
  function roll(now) {
    filmRaf = 0; if (document.hidden || !current || current.id !== 'projects') return; let any = false;
    const dt = Math.min((now - filmLast) / 1000, .2), step = dt >= 1 / FPS - .003;
    screen.querySelectorAll('.slide:not(.out)').forEach((el) => { const f = el.film; if (!f || !f.on) return; any = true; if (step && f.film) { f.t = (f.t + dt) % f.film.dur; f.stage.show(f.film, f.t); } });
    if (step) filmLast = now; if (any) filmRaf = requestAnimationFrame(roll);
  }
  const spin = () => { if (!filmRaf) { filmLast = performance.now(); filmRaf = requestAnimationFrame(roll); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) spin(); });
  function playIn(el) { if (!el || !el.film) return; fit(el); if (still) return; el.film.on = true; screen.classList.remove('paused'); spin(); }
  addEventListener('resize', () => Sprites.again());
  if (window.ResizeObserver) new ResizeObserver(() => { const el = screen.querySelector('.slide:not(.out)'); if (el) fit(el); frame(); }).observe(screen);

  // the frame round the film: two rails and two posts of wood, set in characters
  const rail = document.createElement('canvas'); rail.className = 'rail'; rail.setAttribute('aria-hidden', 'true'); deck.append(rail);
  function frame() {
    const w = screen.clientWidth, h = screen.clientHeight, d = devicePixelRatio || 1; if (!w) return; const cols = Math.round((w + 24) / 6), rows = Math.round((h + 20) / 10), X = (w + 24) / cols * d, Y = (h + 20) / rows * d, cv = rail;
    cv.width = Math.round(X * cols); cv.height = Math.round(Y * rows); cv.style.width = w + 24 + 'px'; cv.style.height = h + 20 + 'px'; const c = cv.getContext('2d'); c.font = `600 ${X / .6}px "Plex Art", monospace`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const put = (x, y, s, ink, paper) => { c.fillStyle = paper; c.fillRect(Math.floor(x * X), Math.floor(y * Y), Math.ceil(X), Math.ceil(Y)); c.fillStyle = ink; c.fillText(s, (x + .5) * X, (y + .765) * Y); };
    for (let x = 0; x < cols; x++) { put(x, 0, (x * 7) % 23 === 3 ? '~' : '=', '#e0a468', '#6a3328'); put(x, rows - 1, (x * 5) % 19 === 4 ? '~' : '=', '#b8794e', '#4a241d'); }
    for (let y = 1; y < rows - 1; y++) for (const [x, s] of [[0, '|'], [1, y % 9 === 4 ? ')' : 'H'], [cols - 2, y % 7 === 3 ? '(' : 'H'], [cols - 1, '|']]) put(x, y, s, x < 2 ? '#d9a066' : '#a8683c', x < 2 ? '#5e2d26' : '#4a241d');
    for (const [x, y] of [[0, 0], [cols - 4, 0], [0, rows - 1], [cols - 4, rows - 1]]) '[##]'.split('').forEach((s, k) => put(x + k, y, s, '#ffe9b0', '#a8683c'));
  }
  function infoFor(i) {
    const p = projects[i];
    const code = p.code === false ? ''   // finished, but the repo is still private: no button until it's public
      : `<a class="btn code${p.demoUrl ? ' second' : ''}" href="${GH}${p.name}" target="_blank" rel="noopener"><canvas data-sprite="codeicon" aria-hidden="true"></canvas>Open the code${NEWTAB}</a>`;
    // a demo you can press beats a repo you have to read: it leads whenever there is one
    const tryIt = p.demoUrl ? `<a class="btn go" href="${p.demoUrl}" target="_blank" rel="noopener">Try me${NEWTAB}</a>` : '';
    return `<div class="card">
        <p class="count" aria-hidden="true">${i + 1} / ${projects.length}</p>
        <h3>${nameHtml(p)}</h3>
        <p class="lang">${tagsOf(p).map(esc).join(' · ')}</p>
        <p class="intro">${p.intro}</p>
        <p class="num${p.num[0].length > 8 ? ' wide' : ''}"><b>${esc(p.num[0])}</b> <span>${esc(p.num[1])}</span></p>
        <div class="meta">${tryIt}${code}</div>
      </div>`;
  }
  function showP(i, dir) {
    const n = projects.length;
    i = (i + n) % n;
    if (i === at) return;
    screen.classList.remove('paused');
    const olds = [...screen.querySelectorAll('.slide:not(.out)')], old = olds[0];
    const el = slideFor(i);
    el.style.setProperty('--from', (dir || 0) * 100 + '%');
    screen.append(el);
    playIn(el);
    // a new tap never waits: whatever is on screen slides out at once, so quick taps reverse straight away
    olds.forEach((o) => {
      o.classList.remove('drag'); o.style.transform = '';
      o.style.setProperty('--to', -(dir || 0) * 100 + '%');
      o.classList.add('out');
      if (o.film) o.film.on = false;
      setTimeout(() => { if (o.film) o.film.stage.free(); o.remove(); }, 260);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    // the words change with a short fade, no jumping
    info.classList.add('swap');
    setTimeout(() => {
      info.innerHTML = infoFor(i);
      info.querySelectorAll('canvas[data-sprite]').forEach((cv) => paint(cv, cv.dataset.sprite));
      info.classList.remove('swap');
    }, old ? 120 : 0);
    chips.forEach((c, k) => { c.classList.toggle('on', k === i); c.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    const chip = chips[i];
    if (chip && strip.scrollTo) strip.scrollTo({ left: chip.offsetLeft + chip.offsetWidth / 2 - strip.clientWidth / 2, behavior: old ? 'smooth' : 'auto' });
    at = i;
    // every project has its own address, so one can be sent to someone on its own
    if (current && current.id === 'projects' && old) history.replaceState(history.state, '', '#projects/' + projects[i].name);
    warm(i + 1); warm(i - 1);
    if (dir) haptic(8);
  }
  function request(i, dir) {
    const n = projects.length;
    moved = true; deck.classList.add('moved');
    want = (i + n) % n; wdir = dir;
    showP(want, dir);
  }
  const next = () => request(want + 1, 1);
  const prev = () => request(want - 1, -1);
  function buildPlayer() {
    projects.forEach((p, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip';
      b.setAttribute('aria-label', p.title || p.name);
      const cv = paint(document.createElement('canvas'), p.icon); cv.setAttribute('aria-hidden', 'true'); b.append(cv);
      b.addEventListener('click', () => request(i, i > at ? 1 : -1));
      b.addEventListener('pointerenter', () => warm(i));
      li.append(b); strip.append(li); chips.push(b);
    });
    $('#nextP').addEventListener('click', next);
    $('#prevP').addEventListener('click', prev);
    // swipe: the picture follows your finger, and lets go into the next or previous project
    // the slide stays under the finger (1:1); a long drag or a quick flick moves on, anything else springs back
    let x0 = null, y0 = 0, dx = 0, pid = null, t0 = 0, dragging = false;
    deck.addEventListener('pointerdown', (e) => {
      if (e.button || e.target.closest('button, a')) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; pid = e.pointerId; t0 = performance.now(); dragging = false;
    });
    deck.addEventListener('pointermove', (e) => {
      if (x0 === null || e.pointerId !== pid) return;
      dx = e.clientX - x0;
      if (!dragging) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
        dragging = true; try { deck.setPointerCapture(pid); } catch (_) {}
      }
      const cur = screen.querySelector('.slide.in:not(.out)');
      if (cur) { cur.classList.add('drag'); cur.style.transform = `translateX(${dx}px)`; }
    });
    const end = (e) => {
      if (x0 === null || (e && e.pointerId !== pid)) return;
      const v = Math.abs(dx) / Math.max(1, performance.now() - t0);
      const cur = screen.querySelector('.slide.drag');
      const go = dragging && (Math.abs(dx) > 50 || v > .11);
      if (cur && !go) { cur.classList.remove('drag'); cur.style.transform = ''; }
      if (go) (dx < 0 ? next : prev)();
      try { if (deck.hasPointerCapture(pid)) deck.releasePointerCapture(pid); } catch (_) {}
      x0 = null; pid = null; dragging = false;
    };
    deck.addEventListener('pointerup', end); deck.addEventListener('pointercancel', end);
    // a tap on the video pauses it and plays it again
    screen.addEventListener('click', () => {
      if (Math.abs(dx) > 6) return;
      const el = screen.querySelector('.slide:not(.out)'), f = el && el.film; if (!f || !f.film) return;
      f.on = !f.on; screen.classList.toggle('paused', !f.on); if (f.on) spin();
    });
  }
  // the arrow keys move between projects while the room is open
  addEventListener('keydown', (e) => {
    if (!current || current.id !== 'projects' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });
  // opening the room starts the first video; leaving it stops whatever is playing
  let jumpTo = -1;   // set by a link elsewhere on the site (like a skill's proof) to open a given project
  function playerOpen() {
    if (jumpTo >= 0) { const j = jumpTo; jumpTo = -1; if (at < 0) { want = j; showP(j, 0); } else { request(j, j > at ? 1 : -1); } return; }
    if (at < 0) { want = 0; showP(0, 0); } else playIn(screen.querySelector('.slide:not(.out)'));
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[data-proj]'); if (!a) return;
    const k = projects.findIndex((p) => p.name === a.dataset.proj); if (k >= 0) jumpTo = k;
  }, true);   // capture: set before the link's own handler opens the room
  function playerClose() { screen.querySelectorAll('.slide').forEach((el) => { if (el.film) el.film.on = false; }); }

  /* ---------- the small pictures: the beach now, each page when idle or first opened ---------- */
  const paintIn = (root) => root.querySelectorAll('canvas[data-sprite]').forEach((cv) => paint(cv, cv.dataset.sprite, +(cv.dataset.f || 0)));
  function prep(room) {
    if (!room || room.dataset.p) return;
    room.dataset.p = '1';
    if (room.id === 'projects') buildPlayer(); else if (room.id === 'about') flagGame();
    paintIn(room);
  }
  paintIn(hero);

  // anything with data-anim plays its frames; data-anim is ms per frame, data-hold pauses on some frames.
  // Only canvases on screen step (hidden rooms report not visible), and the loop sleeps when none are.
  const anims = new Map();
  [...document.querySelectorAll('canvas[data-anim]')].forEach((cv, i) => {
    const ms = +cv.dataset.anim, n = has(cv.dataset.sprite) ? Sprites.frames(cv.dataset.sprite) : 1;
    if (n < 2) return;   // a one-frame (or not yet drawn) sprite has nothing to play
    anims.set(cv, { cv, n, ms, f: 0, t: (i * 137) % ms, hold: (cv.dataset.hold || '').split(',').filter(Boolean).map((x) => x.split(':').map(Number)) });
  });
  const live = new Set();
  let animRaf = 0, lastA = 0;
  const tickA = (now) => {
    const dt = Math.min(now - lastA, 100); lastA = now;
    for (const a of live) {
      a.t += dt;
      const h = a.hold.find(([fr]) => fr === a.f), wait = h ? h[1] : a.ms;
      if (a.t >= wait) { a.t = 0; a.f = (a.f + 1) % a.n; paint(a.cv, a.cv.dataset.sprite, a.f); }
    }
    animRaf = live.size && !document.hidden ? requestAnimationFrame(tickA) : 0;
  };
  const startA = () => { if (!animRaf && live.size && !document.hidden) { lastA = performance.now(); animRaf = requestAnimationFrame(tickA); } };
  if (!reduced && anims.size && window.IntersectionObserver) {
    const aio = new IntersectionObserver((es) => {
      for (const e of es) { const a = anims.get(e.target); if (!a) continue; if (e.isIntersecting) live.add(a); else live.delete(a); }
      startA();
    });
    anims.forEach((a) => aio.observe(a.cv));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(animRaf); animRaf = 0; } else startA(); });
  }
  /* ---------- "check it out!" and an arrow at each door, for the first few seconds ---------- */
  // One line, and an arrow over each door. An arrow only ever flips left-right
  // (never rotates). The placement below tries both ways for each arrow and a few spots for the
  // line, and keeps the arrangement where nothing overlaps: not each other, the doors, or the name.
  const pointsEl = $('#points'), lookLbl = $('#lookLbl'), arws = [...pointsEl.querySelectorAll('canvas.arw')];
  const ARW = has('arrow') ? Sprites.size('arrow')[0] : 96;
  const TIP = [ARW * .83, ARW * .81], START = ARW * .3;   // where the arrow's head and its curl sit in the (unflipped) art
  const rel = (el) => { const r = el.getBoundingClientRect(), h = hero.getBoundingClientRect(); return { l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top }; };
  const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const near = (a, b) => hit({ l: a.l - 12, t: a.t - 6, r: a.r + 12, b: a.b + 6 }, b);
  function labelSize() {
    if (lookLbl.offsetWidth) return [lookLbl.offsetWidth, lookLbl.offsetHeight];
    const fs = parseFloat(getComputedStyle(lookLbl).fontSize) || 46;   // before the lettering is ready: a close guess from the font size
    return [Math.round(lookLbl.textContent.trim().length * fs * .52 + 16), Math.round(fs * 1.6)];
  }
  function placePoints() {
    if (pointsEl.hidden) return;
    const L = Scene.layout(), h = hero.getBoundingClientRect(), W = h.width;
    if (!L || !L.hz || !W) return;
    // the name on the sun and the header are no-go; under the horizon is best, but a short landscape phone needs the sky too
    const nb = rel($('#sun h1')), name = { l: nb.l - 8, t: nb.t - 8, r: nb.r + 8, b: nb.b + 8 }, top = 64;
    const dr = arws.map((a) => rel(document.getElementById(a.dataset.for)));
    // the doors, with their sparkles, are no-go for everything but their own arrow's tip
    const doors = dr.map((d) => ({ l: d.l - 4, t: d.t - 14, r: d.r + 12, b: d.b }));
    const [lw, lh] = labelSize();
    const opts = dr.map((d) => {
      const ty = d.t - 4, out = [];
      for (const at of [.5, .25, .8]) for (const flip of [false, true]) {
        const tx = d.l + (d.r - d.l) * at;
        const ax = Math.round((flip ? tx - (ARW - TIP[0]) : tx - TIP[0]) / 2) * 2, ay = Math.round((ty - TIP[1]) / 2) * 2;
        const arrow = { l: ax + 8, t: ay + 8, r: ax + ARW - 8, b: ay + ARW - 10 };
        out.push({ flip, ax, ay, arrow, tail: flip ? ax + ARW - START : ax + START,
          cost: Math.abs(at - .5) * 4 + (ax < 0 || ax + ARW > W || ay < top ? 50 : 0) + (hit(arrow, name) ? 100 : 0) });
      }
      return out;
    });
    // the line sits over the arrow of the middle door (left to right), or failing that over another one
    const order = dr.map((d, k) => [d.l + d.r, k]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), mid = order[1];
    const labelOpts = (chosen) => {
      const out = [];
      chosen.forEach((o, k) => {
        for (const shift of [0, .3, -.3, .6, -.6]) {
          let lx = Math.round((o.tail + shift * lw - lw / 2) / 2) * 2;
          const ly = Math.round((o.ay + 8 - lh) / 2) * 2;
          const clamp = Math.min(Math.max(lx, 6), W - 6 - lw), moved = Math.abs(clamp - lx); lx = clamp;
          const label = { l: lx, t: ly, r: lx + lw, b: ly + lh };
          out.push({ k, lx, ly, label, cost: (k === mid ? 0 : 2) + Math.abs(shift) * 2 + moved / 20 + (ly < L.hz ? 3 : 0) + (ly < top ? 50 : 0) + (hit(label, name) ? 100 : 0) });
        }
      });
      // or centred over all three, when they stand close together (a phone)
      const cx = chosen.reduce((t, o) => t + o.tail, 0) / chosen.length, ay = Math.min(...chosen.map((o) => o.ay));
      const lx = Math.min(Math.max(Math.round((cx - lw / 2) / 2) * 2, 6), W - 6 - lw), ly = Math.round((ay + 8 - lh) / 2) * 2;
      const label = { l: lx, t: ly, r: lx + lw, b: ly + lh };
      out.push({ k: -1, lx, ly, label, cost: 1 + (ly < L.hz ? 3 : 0) + (ly < top ? 50 : 0) + (hit(label, name) ? 100 : 0) });
      return out;
    };
    let best = null;
    const pick = (k, chosen, cost) => {
      if (best && cost >= best.cost) return;
      if (k === arws.length) {
        for (const lo of labelOpts(chosen)) {
          let c = cost + lo.cost;
          doors.forEach((d) => { if (hit(lo.label, d)) c += 100; });
          chosen.forEach((q, j) => { if ((j === lo.k || lo.k < 0 ? hit : near)(lo.label, q.arrow)) c += 100; });
          if (!best || c < best.cost) best = { cost: c, chosen: chosen.slice(), lo };
        }
        return;
      }
      for (const o of opts[k]) {
        let c = cost + o.cost;
        // an arrow may touch only its own door, and keeps a little air from the other arrows
        doors.forEach((d, j) => { if (j !== k && hit(o.arrow, d)) c += 100; });
        for (const q of chosen) if (near(o.arrow, q.arrow)) c += 100;
        chosen.push(o); pick(k + 1, chosen, c); chosen.pop();
      }
    };
    pick(0, [], 0);
    best.chosen.forEach((o, k) => Object.assign(arws[k].style, { left: o.ax + 'px', top: o.ay + 'px', transform: o.flip ? 'scale(-1, 1)' : '' }));
    Object.assign(lookLbl.style, { left: best.lo.lx + 'px', top: best.lo.ly + 'px' });
    pointsEl.dataset.cost = Math.round(best.cost);   // under 50 means nothing overlaps
  }
  let pointsGone = false, pointsT = [];
  const hidePoints = () => {
    if (pointsGone) return; pointsGone = true; pointsT.forEach(clearTimeout);
    pointsEl.classList.remove('on');
    setTimeout(() => { pointsEl.hidden = true; }, reduced ? 0 : 500);
  };
  if (!location.hash) {
    // in within the first second, up for about seven, then gone
    const go = () => {
      if (pointsGone) return;
      pointsEl.hidden = false; placePoints();
      // the lettering can finish a moment later at its real size: place everything again when it does
      if (window.ResizeObserver) { let w0 = lookLbl.offsetWidth, h0 = lookLbl.offsetHeight; new ResizeObserver(() => { if (pointsGone || (lookLbl.offsetWidth === w0 && lookLbl.offsetHeight === h0)) return; w0 = lookLbl.offsetWidth; h0 = lookLbl.offsetHeight; placePoints(); }).observe(lookLbl); }
      requestAnimationFrame(() => pointsEl.classList.add('on'));
      pointsT.push(setTimeout(hidePoints, 7600));
    };
    const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    pointsT.push(setTimeout(() => ready.then(() => requestAnimationFrame(go)), reduced ? 50 : 250));
    // the first click or tap anywhere means they've found their way
    document.addEventListener('pointerdown', hidePoints, { capture: true, once: true });
  } else { pointsEl.hidden = true; pointsGone = true; }
  /* ---------- guess the flag: a tiny game under Geography ---------- */
  const YES = ['Yes! That\'s %.', 'Spot on: %.', 'You know your flags. It\'s %.', 'Right, %!'];
  const NO = ['Close one. That\'s %.', 'Not quite. It\'s %.', 'Tricky. That one is %.'];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // every flag in the world comes from js/flags.js (window.FLAGS) and one picture of them all, both loaded
  // the first time the game opens. The sheet only says which colour goes where: the flag itself is woven below.
  function loadAtlas() {
    return new Promise((done) => {
      const fail = () => done(null);
      const withImage = () => {
        const F = window.FLAGS;
        if (!F || !F.url || !Array.isArray(F.list) || F.list.length < 3 || !(F.w > 0) || !(F.h > 0) || !(F.cols > 0)) { fail(); return; }
        const img = new Image(); img.crossOrigin = 'anonymous';   // its colours are read, so it has to come with permission to
        img.onload = () => done({ img, F, list: F.list.map(([code, name], i) => ({ code, name, i })) });
        img.onerror = fail;
        img.src = F.url;
      };
      if (window.FLAGS) { withImage(); return; }
      const sc = document.createElement('script');
      sc.src = 'js/flags.js'; sc.async = true;
      sc.onload = withImage; sc.onerror = fail;
      document.head.append(sc);
    });
  }
  function flagGame() {
    const btn = $('#geoBtn'), reset = $('#flagReset'), box = $('#flagGame'), cv = $('#flagCv'), q = $('#flagQ'), prog = $('#flagProg'), opts = $('#flagOpts'), res = $('#flagRes'), score = $('#flagScore'), next = $('#flagNext');
    let atlas = null, all = [], deck = [], now = null, right = 0, played = 0, line = 0, loading = null;
    const ROUND = 10;   // ten flags a game, scored out of ten
    // the flag is a piece of cloth: every cell is a crossing of threads, dyed the colour that place has on the flag,
    // and the folds running through it decide the character and how much light it catches
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), G = Glyph.make(cv, { flat: true, again: () => now && draw(now) });
    const WEAVE = ['=', '~', '-', '='], FOLD = ['/', '=', '\\', '='];
    function draw(f) {
      const { F, img } = atlas, k = innerWidth >= 360 ? 3 : 2, g = F.gutter || 0, w = F.w * k, h = F.h * k; ctx.canvas.width = F.w; ctx.canvas.height = F.h;
      ctx.drawImage(img, (f.i % F.cols) * (F.w + g), Math.floor(f.i / F.cols) * (F.h + g), F.w, F.h, 0, 0, F.w, F.h); const d = ctx.getImageData(0, 0, F.w, F.h).data; G.size(w, h, w / (F.w * 2));
      for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) { const x = Math.min(F.w - 1, (c + .5) / G.cols * F.w | 0), y = Math.min(F.h - 1, (r + .5) / G.rows * F.h | 0), i = (y * F.w + x) * 4, a = c * .19 + r * .10, s = Math.sin(a), up = Math.cos(a), base = [d[i], d[i + 1], d[i + 2]], lum = base[0] * .3 + base[1] * .6 + base[2] * .1;
        const paper = Glyph.mix(base, s > 0 ? [255, 250, 240] : [30, 14, 24], Math.abs(s) * (s > 0 ? .07 : .15)), ink = Glyph.mix(paper, lum > 120 ? [40, 20, 30] : [255, 244, 230], .26 + .08 * up); G.put(c, r, Glyph.code(Math.abs(up) > .82 ? FOLD[(r + (up > 0 ? 0 : 2)) % 4] : WEAVE[(c + r * 2) % 4]), ink, paper); }
      G.show(); cv.setAttribute('aria-label', 'A flag. Pick the country it belongs to.');
    }
    // two wrong answers: other flags, and never a name already on a button
    // flags that look the same at this size never appear together
    const twins = [['id','mc'],['td','ro'],['au','nz'],['lu','nl'],['ie','ci'],['ml','gn','sn'],['co','ec','ve']];
    const twinOf = (a, b) => twins.some(t => t.includes(a) && t.includes(b));
    function wrongs(f) {
      const out = [], names = new Set([f.name]);
      for (const x of shuffle(all.slice())) {
        if (x === f || names.has(x.name) || twinOf(x.code, f.code) || out.some(o => twinOf(o.code, x.code))) continue;
        names.add(x.name); out.push(x);
        if (out.length === 2) break;
      }
      return out;
    }
    function round() {
      if (played >= ROUND) { right = 0; played = 0; }   // the last game is over: a new one of ten
      if (!deck.length) deck = shuffle(all.slice());   // a fresh random order every time through
      now = deck.pop();
      draw(now);
      const choices = shuffle([now, ...wrongs(now)]);
      opts.replaceChildren(...choices.map((f) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn opt'; b.textContent = f.name;
        b.addEventListener('click', () => answer(f, b)); return b;
      }));
      prog.textContent = `Flag ${played + 1} of ${ROUND}`;
      score.textContent = `Score: ${right}/${ROUND}`;
      res.textContent = ''; next.style.visibility = 'hidden';
    }
    function answer(f, b) {
      played++;
      const ok = f === now; if (ok) right++;
      haptic(ok ? 12 : [20, 40, 20]);
      opts.querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.textContent === now.name) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      res.textContent = (ok ? YES : NO)[line++ % (ok ? YES : NO).length].replace('%', now.name);
      score.textContent = `Score: ${right}/${ROUND}`;
      if (played >= ROUND) {
        res.textContent += ` That's ${right} out of ${ROUND}${right === ROUND ? '. Perfect!' : right >= 7 ? '. Nice!' : '.'}`;
        next.textContent = 'Play again';
      } else next.textContent = 'Next flag';
      next.style.visibility = ''; next.focus({ preventScroll: true });
      if (!reduced) { cv.classList.remove('fx7-hop', 'fx7-shake'); void cv.offsetWidth; cv.classList.add(ok ? 'fx7-hop' : 'fx7-shake'); }
      if (ok) { const r = cv.getBoundingClientRect(); toss(r.left + r.width / 2, r.top + r.height / 2, played >= ROUND && right === ROUND ? 40 : 18); }
    }
    function start() {
      if (loading) return loading;
      q.textContent = 'Fetching the flags…'; next.style.visibility = 'hidden';
      loading = loadAtlas().then((a) => {
        atlas = a;
        all = a ? a.list : [];
        q.textContent = 'Whose flag is this?';
        if (all.length < 3) { res.textContent = 'The flags didn\'t load this time. Try again later.'; return; }
        deck = []; try { round(); } catch (e) { all = []; res.textContent = 'The flags didn\'t load this time. Try again later.'; }
      });
      return loading;
    }
    // Reset: score back to zero and a brand new random order
    reset.addEventListener('click', () => {
      if (all.length < 3) return;
      haptic(10); right = 0; played = 0; deck = shuffle(all.slice()); next.textContent = 'Next flag'; round();
      const first = opts.querySelector('button'); if (first) first.focus({ preventScroll: true });
    });
    next.addEventListener('click', () => { round(); const first = opts.querySelector('button'); if (first) first.focus({ preventScroll: true }); });
    // one game open at a time: opening either folds the other away
    const tideBtn = document.querySelector('[data-book-open]'), tide = $('#peekBook');   // the flip book
    if (tideBtn && tide) tideBtn.addEventListener('click', () => setTimeout(() => { if (!box.hidden && !tide.hidden) btn.click(); }));
    btn.addEventListener('click', () => {
      const open = box.hidden;
      if (open && tideBtn && tide && !tide.hidden) tideBtn.click();
      box.hidden = !open; btn.setAttribute('aria-expanded', open);
      if (!open) return;
      box.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      start().then(() => {
        if (box.hidden) return;
        const first = opts.querySelector('button:not([disabled])') || (next.style.visibility === 'hidden' ? null : next);
        if (first) first.focus({ preventScroll: true });
      });
    });
    let rw = innerWidth >= 360; addEventListener('resize', () => { if (now && atlas && rw !== innerWidth >= 360) { rw = !rw; draw(now); } });
  }
  /* ---------- resume: a scroll unrolls with the resume on it ---------- */
  const cvDlg = $('#cv'), cvSheet = $('#cvSheet'), cvLink = $('#resume');
  const PDF = cvLink.dataset.href, PREVIEW = PDF.replace(/\.pdf$/, '.webp');
  const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inlinePdf = () => navigator.pdfViewerEnabled && !isIOS && matchMedia('(min-width: 700px)').matches;
  let cvTimer = 0;
  const calm = () => document.documentElement.classList.contains('still');
  function fillSheet() {
    if (inlinePdf()) {
      if (!cvSheet.querySelector('iframe')) cvSheet.innerHTML = `<iframe src="${PDF}#view=FitH&toolbar=0" title="Alen George's resume (PDF)"></iframe>`;
    } else {
      cvSheet.innerHTML = `<img src="${PREVIEW}" alt="Page 1 of Alen George's resume. The full text is in the PDF: use Open in new tab.">`;
    }
  }
  function unroll() {
    clearTimeout(cvTimer); haptic(12);
    fillSheet(); cvDlg.classList.remove('rolling'); cvDlg.showModal();
    $('#cvClose').focus({ preventScroll: true });
  }
  cvLink.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;   // new-tab clicks still open the file
    e.preventDefault();
    unroll();
  });
  function rollUp() {
    if (!cvDlg.open) return;
    if (calm()) return cvDlg.close();
    cvDlg.classList.add('rolling');
    clearTimeout(cvTimer); cvTimer = setTimeout(() => cvDlg.close(), 240);
  }
  $('#cvClose').addEventListener('click', rollUp);
  cvDlg.addEventListener('click', (e) => { if (e.target === cvDlg) rollUp(); });      // a click on the dark backdrop
  cvDlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); rollUp(); } });   // Esc rolls the scroll, not the whole room
  cvDlg.addEventListener('cancel', (e) => { e.preventDefault(); rollUp(); });
  cvDlg.addEventListener('close', () => { cvDlg.classList.remove('rolling'); cvLink.focus({ preventScroll: true }); });
  /* ---------- copy the email ---------- */
  const copy = $('#copy'), copied = $('#copied');
  copy.addEventListener('click', () => {
    haptic(12);
    const done = (ok) => {
      copy.textContent = ok ? 'Copied!' : 'Select it';
      if (!ok) { const r = document.createRange(), a = $('.mail a'); r.selectNodeContents(a); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
      copied.textContent = ok ? 'Email address copied.' : 'Could not copy. Select the address and copy it.';
      setTimeout(() => { copy.textContent = 'Copy'; copied.textContent = ''; }, 2200);
      if (ok) { const n = $('#note'), r = copy.getBoundingClientRect(); n.classList.remove('stamped'); void n.offsetWidth; n.classList.add('stamped'); toss(r.left + r.width / 2, r.top, 18); }
    };
    try { navigator.clipboard.writeText('contact@alengeorge.com').then(() => done(true), () => done(false)); } catch (e) { done(false); }
  });
  /* ---------- pause motion: remembered, and applied before anything moves ---------- */
  const mbtn = $('#motion');
  mbtn.setAttribute('aria-pressed', still);
  mbtn.addEventListener('click', () => {
    try { localStorage.setItem('motion', still ? 'on' : 'off'); location.reload(); }
    catch (e) { document.documentElement.classList.toggle('still'); mbtn.setAttribute('aria-pressed', document.documentElement.classList.contains('still')); }
  });

  /* ---------- doors in the scene: basket, tea cart, bottle. The scene draws them; the links lie over them ---------- */
  const spots = { projects: $('#spotProjects'), about: $('#spotAbout'), hello: $('#spotHello') };
  function placeSpots() {
    const L = Scene.layout(); if (!L || !L.doors) return;
    for (const id in spots) { const d = L.doors[id]; Object.assign(spots[id].style, { left: d.x + 'px', top: d.y + 'px', width: d.w + 'px', height: d.h + 'px' }); }
    placePoints();   // the arrows follow the doors
  }
  addEventListener('scene:layout', placeSpots);
  placeSpots();
  for (const id in spots) { spots[id].addEventListener('pointerenter', () => Scene.hop(id)); spots[id].addEventListener('focus', () => Scene.hop(id)); }

  /* ---------- About: things further down play their entrance when they scroll into view ---------- */
  const aboutRoom = document.getElementById('about');
  const rvItems = [];
  if (aboutRoom && !still && window.IntersectionObserver) {
    const heads = [...aboutRoom.querySelectorAll('h2.hand, h3.hand-s')].slice(1);
    heads.forEach((h) => { h.classList.add('rv'); rvItems.push(h); });
    aboutRoom.querySelectorAll('.skills, .langs, .things').forEach((ul) => [...ul.children].forEach((li, i) => {
      li.classList.add('rv'); li.style.setProperty('--d', (i * .05).toFixed(2) + 's'); rvItems.push(li);
    }));
  }
  const rvIO = rvItems.length ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve && rvIO.unobserve(e.target); }
  }), { root: aboutRoom, rootMargin: '0px 0px -8% 0px' }) : null;
  function revealAbout() {
    if (!rvIO) return;
    rvItems.forEach((el) => { el.classList.remove('in'); rvIO.unobserve && rvIO.unobserve(el); rvIO.observe(el); });
  }

  /* fx-04: the header follows the room. The open room's name gets aria-current and a small rolling wave of characters
     under it (css); arriving from the beach, the name in the corner ripples once, letter by letter. */
  const navLinks = [...document.querySelectorAll('.bar nav a')];
  const homeLink = document.querySelector('.bar .home');
  function rippleName() {
    if (!homeLink || still) return;
    homeLink.classList.remove('fx04-rip'); void homeLink.offsetWidth; homeLink.classList.add('fx04-rip');
  }
  (function splitName() {
    const full = homeLink && homeLink.querySelector('.full');
    if (!full || full.querySelector('.fx04-l')) return;
    const txt = full.textContent;
    const vis = document.createElement('span'); vis.className = 'fx04-l'; vis.setAttribute('aria-hidden', 'true');
    let i = 0;
    for (const ch of txt) {
      if (ch === ' ') { vis.append(' '); continue; }
      const l = document.createElement('i'); l.textContent = ch; l.style.setProperty('--i', i++); vis.append(l);
    }
    full.textContent = ''; const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = txt;
    full.append(sr, vis);
    homeLink.addEventListener('animationend', (e) => { if (e.target === homeLink.querySelector('.fx04-l i:last-child')) homeLink.classList.remove('fx04-rip'); });
    homeLink.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !homeLink.classList.contains('fx04-rip')) rippleName(); });
  })();
  function markNav(room, prev) {
    navLinks.forEach((a) => { if (room && a.getAttribute('href') === '#' + room.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (room && !prev) setTimeout(rippleName, 200);     // the bar turns solid as the wave passes; then the name says hi
  }
  // the sound switch hops when pressed: one squash frame, a 2 px hop, and down
  const sndBtn = document.getElementById('sound');
  if (sndBtn) {
    sndBtn.addEventListener('click', () => { if (still) return; sndBtn.classList.remove('fx04-hop'); void sndBtn.offsetWidth; sndBtn.classList.add('fx04-hop'); });
    sndBtn.addEventListener('animationend', (e) => { if (e.animationName === 'fx04hop') sndBtn.classList.remove('fx04-hop'); });
  }

  /* ---------- rooms: each door opens a page over the beach ---------- */
  const rooms = [...document.querySelectorAll('.room')];
  const isRoom = (id) => rooms.some((r) => r.id === id);
  // "#projects/umbra" is the Projects room, opened on umbra
  const parts = () => location.hash.slice(1).split('/');
  const HOME_TITLE = document.title, ROOM_TITLE = { projects: 'Projects', about: 'About', hello: 'Say hi' };
  let current = null, opener = null, closing = false;
  function show(id) {
    const room = rooms.find((r) => r.id === id) || null;
    if (room === current) return;
    const prev = current;
    markNav(room, prev);   /* fx-04 */
    if (prev && prev.id === 'projects') playerClose();   // no video keeps playing in a closed room
    if (prev) { prev.classList.remove('open'); setTimeout(() => { if (prev !== current) prev.hidden = true; }, still ? 0 : 360); }
    current = room;
    document.title = room ? ROOM_TITLE[room.id] + ' \u00b7 Alen George' : HOME_TITLE;
    document.body.classList.toggle('in-room', !!room);
    bar.classList.toggle('solid', !!room);
    hero.inert = !!room;
    Scene.sinkTo(room ? id : '');   // the wave runs up the grid, and the evening behind the page is later
    if (room) {
      haptic(10);
      hidePoints();
      room.hidden = false;
      prep(room);
      if (room.id === 'hello') new Image().src = PREVIEW;
      if (room.id === 'about') revealAbout();
      if (room.id === 'projects') playerOpen();   // the first video starts as the room opens (a tap or click opened it, so it may play)
      requestAnimationFrame(() => { room.classList.add('open'); dispatchEvent(new CustomEvent('page:open', { detail: room.id })); room.scrollTop = 0; room.querySelector('.back').focus({ preventScroll: true }); });
    } else {
      const back = opener || (prev && spots[prev.id]);
      opener = null;
      if (back) back.focus({ preventScroll: true });
    }
  }
  // how many rooms this visit opened on top of the beach (or of a room it arrived on)
  const depth = () => (history.state && history.state.room ? history.state.depth || 0 : 0);
  const toBeach = () => { history.replaceState(null, '', location.pathname + location.search); show(null); };
  const fromHash = () => {
    const [id, name] = parts();
    if (closing) { closing = false; if (isRoom(id)) { toBeach(); return; } }
    if (id === 'projects' && name) {
      const k = projects.findIndex((p) => p.name.toLowerCase() === name.toLowerCase());
      if (k >= 0) { if (current && current.id === 'projects') request(k, k > at ? 1 : -1); else jumpTo = k; }
    }
    show(id);
  };
  addEventListener('popstate', fromHash);
  addEventListener('hashchange', fromHash);
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    if (!isRoom(id)) return;
    e.preventDefault();
    opener = a;
    if (current && current.id === id) return;
    history.pushState({ room: id, depth: depth() + 1 }, '', '#' + id);
    show(id);
  }));
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); closeRoom(); }));
  // rooms opened here close with Back, so Back doesn't reopen them; a room you arrived on just goes away
  function closeRoom() {
    if (!current) return;
    const d = depth();
    if (d > 0) { closing = true; history.go(-d); } else toBeach();
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && current && !e.defaultPrevented) closeRoom(); });
  fromHash();
  // the rooms nobody has opened yet get their pictures when the browser has a moment
  rooms.forEach((r) => idle(() => prep(r)));
  // when the visitor looks at another tab, the small sun in this one has set; it is back when they are
  { const link = document.querySelector('link[rel="icon"]'), day = link && link.getAttribute('href'); if (link) document.addEventListener('visibilitychange', () => link.setAttribute('href', document.hidden ? 'img/moon.svg' : day)); }

  /* ---------- saved copy for repeat visits (sw.js); only on the real site, not inside previews ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && /(^|\.)alengeorge\.com$|\.pages\.dev$/.test(location.hostname)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }


  /* ---------- About: a patch of wet sand. A finger writes "draw here", a wave takes it, and then it is yours to draw in ---------- */
  (() => {
    const cv = document.querySelector('#about .sand'), room = document.getElementById('about'); if (!cv || !window.Glyph) return;
    const F = { d: ['  #', '  #', ' ##', '# #', ' ##'], r: ['  ', '  ', '##', '# ', '# '], a: ['  ', '  ', '##', '##', '##'], w: ['     ', '     ', '# # #', '# # #', ' # # '], h: ['#  ', '#  ', '## ', '# #', '# #'], e: ['   ', ' # ', '# #', '## ', ' ##'] };
    F.a = ['   ', '   ', ' ##', '# #', ' ##']; F.r = ['   ', '   ', '# #', '## ', '#  '];
    const G = Glyph.make(cv, { flat: true, again: () => size() }), { rgb, mix, code } = Glyph, h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    let deep = null, words = [], t = 0, raf = 0, last = 0, mine = -1, wave = -1, phase = 0, box = '', pen = null, seen = false;
    function size() {
      const r = cv.getBoundingClientRect(), k = r.width + 'x' + r.height + '@' + devicePixelRatio; if (!r.width) return; if (k !== box) { box = k; cv.style.width = cv.style.height = ''; G.size(r.width, r.height, 6); cv.style.width = cv.style.height = ''; deep = new Float32Array(G.cols * G.rows); letters(); if (still) words.forEach((i) => { deep[i] = 1; }); } draw();
    }
    function letters() { words = []; const line = (s, r0) => { let w = -1; for (const q of s) w += F[q][0].length + 1; let c = Math.round((G.cols - w) / 2); for (const q of s) { for (let x = 0; x < F[q][0].length; x++) for (let y = 0; y < 5; y++) if (F[q][y][x] === '#' && c + x >= 0 && c + x < G.cols) words.push((r0 + y) * G.cols + c + x); c += F[q][0].length + 1; } }; const m = Math.max(3, Math.round(G.rows * .5) - (G.cols > 46 ? 2 : 5)); if (G.cols > 46) { let w = 35, c = Math.round((G.cols - w) / 2); for (const s of ['draw', 'here']) for (const q of [...s, ...(s === 'draw' ? [' '] : [])]) { if (q === ' ') { c += 2; continue; } for (let x = 0; x < F[q][0].length; x++) for (let y = 0; y < 5; y++) if (F[q][y][x] === '#') words.push((m + y) * G.cols + c + x); c += F[q][0].length + 1; } } else { line('draw', m); line('here', m + 6); } }
    // how far down the water reaches, in rows: a lazy edge at the top, and now and then a wave that takes everything
    const edge = (c) => { const lazy = G.rows * .10 + Math.sin(t * .8) * .8 + Math.sin(c * .22 + t * .6) * .7; if (wave < 0) return lazy; const q = wave / 2.6, run = Math.sin(Math.min(1, q) * Math.PI); return lazy + run * (G.rows + 2) + Math.sin(c * .3 + t * 2) * run; };
    function draw() {
      const { cols, rows } = G; if (!deep) return;
      for (let c = 0; c < cols; c++) { const e = edge(c); for (let r = 0; r < rows; r++) { const i = r * cols + c, n = h(c, r), v = r / rows, d = e - r;
        if (d > 0) { if (wave >= 0 && d > .6) deep[i] = 0; const s = d < 1 ? (d < .4 ? '"' : '~') : d < 2.4 && n > .45 ? 'o' : Math.sin(c * .5 + r * 2.1 + t * 1.6) > .3 ? '~' : '-', a = d < 1 ? 1 : d < 2.4 ? .55 : .2, P = mix([110, 58, 96], [60, 34, 74], Math.min(1, d / rows)); G.put(c, r, code(s), mix(P, [255, 236, 220], a), mix(P, [255, 226, 206], a * .34)); continue; }
        const wet = Math.max(0, 1 + d / 5), P = mix(mix([206, 146, 92], [150, 88, 60], v), [116, 66, 58], wet * .6), z = deep[i];
        if (z > .05) { G.put(c, r, code(z > .8 ? (n > .5 ? '#' : '%') : z > .4 ? ':' : '.'), mix(P, [58, 28, 26], .85), mix(P, [84, 42, 36], z * .8)); continue; }
        const lip = r + 1 < rows && deep[i + cols] > .5; G.put(c, r, code(lip ? '_' : n > .86 ? '.' : n > .76 ? ',' : n > .72 ? "'" : Math.sin(r * 1.3 + Math.sin(c * .13) * 2) > .86 ? '~' : ' '), mix(P, lip || n > .8 ? [255, 226, 176] : [92, 46, 36], .5), P); } }
      G.show();
    }
    function dig(x, y) { const c = x / G.cw, r = y / G.ch; for (let R = Math.floor(r - 1); R <= r + 1; R++) for (let C = Math.floor(c - 1.4); C <= c + 1.4; C++) { if (C < 0 || R < 0 || C >= G.cols || R >= G.rows) continue; const q = Math.hypot((C + .5 - c) / 1.35, R + .5 - r); if (q < .85) deep[R * G.cols + C] = Math.max(deep[R * G.cols + C], q < .6 ? 1 : .6); } }
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; size(); pen = at(e); if (!seen) { words.forEach((i) => { deep[i] = 0; }); seen = true; } try { cv.setPointerCapture(e.pointerId); } catch (_) {} dig(...pen); mine = 0; wave = -1; draw(); go(); });
    cv.addEventListener('pointermove', (e) => { if (!pen) return; const q = at(e), n = Math.max(1, Math.ceil(Math.hypot(q[0] - pen[0], q[1] - pen[1]) / 4)); for (let i = 1; i <= n; i++) dig(pen[0] + (q[0] - pen[0]) * i / n, pen[1] + (q[1] - pen[1]) * i / n); pen = q; mine = 0; if (still) draw(); });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { pen = null; });
    const on = () => !still && !document.hidden && room.classList.contains('open') && shown; let shown = true;
    if (window.IntersectionObserver) new IntersectionObserver((es) => { shown = es[0].isIntersecting; if (shown) { size(); go(); } }).observe(cv);
    function tick(now) {
      raf = 0; if (!on()) return; const dt = Math.min(.1, (now - last) / 1000); if (dt >= 1 / 16) { last = now; t += dt;
        if (wave >= 0) { wave += dt; if (wave > 2.6) { wave = -1; mine = -1; phase = 5; } } else if (mine >= 0) { if (!pen) mine += dt; if (mine > 5) wave = 0; }
        else { phase = (phase + dt) % 10; if (phase < 1.4) { const n = words.length * phase / 1.4; for (let i = 0; i < n; i++) deep[words[i]] = 1; } else if (phase > 4.6 && phase < 4.8 && wave < 0) wave = 0; }
        draw(); }
      raf = requestAnimationFrame(tick);
    }
    function go() { if (!raf && on()) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    addEventListener('page:open', (e) => { if (e.detail === 'about') { size(); go(); } }); document.addEventListener('visibilitychange', go);
    if (window.ResizeObserver) new ResizeObserver(size).observe(cv.parentNode);
  })();

  /* A picture's frames run faster while it is hovered, focused or tapped,
     and a tap gives skills and languages the same hop the mouse gets. rAF only; nothing runs in still mode. */
  (() => {
    const room = document.getElementById('about');
    if (!room) return;
    const quick = (li, on) => {
      const c = li.querySelector('canvas[data-anim]'), a = c && anims.get(c);
      if (!a) return;
      if (a.ms0 === undefined) a.ms0 = a.ms;
      a.ms = on ? Math.round(a.ms0 * .4) : a.ms0;
    };
    room.querySelectorAll('.skills li, .langs li, .things li').forEach((li) => {
      let t = 0;
      li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') quick(li, true); });
      li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') quick(li, false); });
      li.addEventListener('focusin', () => quick(li, true));
      li.addEventListener('focusout', () => quick(li, false));
      li.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' || calm()) return;
        li.classList.remove('fx06-on'); void li.offsetWidth; li.classList.add('fx06-on'); quick(li, true);
        clearTimeout(t); t = setTimeout(() => { li.classList.remove('fx06-on'); quick(li, false); }, 1400);
      });
    });
  })();

})();
