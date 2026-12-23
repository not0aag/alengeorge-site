/* Everything over and below the scene: the pointers at the doors, project icons
   that open into a short note with a live sketch, the flag game, and the little details. */
(() => {
  // motion stops only when the visitor presses the pause button in the header (html.still)
  const still = document.documentElement.classList.contains('still');
  const reduced = still;
  const $ = (s) => document.querySelector(s);
  try { console.log('%cHi there, curious one.%c\nYou found the back room. Every pixel here was drawn for this beach. Say hi: contact@alengeorge.com', 'font: 16px monospace; color: #ff8a2a', 'font: 13px monospace; color: inherit'); } catch (_) {}
  const GH = 'https://github.com/not0aag/';
  const NEWTAB = '<span class="sr"> (opens in new tab)</span>';
  const S = 2;                     // every sprite at 2 CSS px per art pixel, like the beach
  const bar = $('#bar'), hero = $('#hero');
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 200));

  const projects = window.PROJECTS || [];
  // a sprite the artist hasn't drawn yet leaves its canvas empty instead of breaking the page
  const has = (name) => !!(name && window.Sprites && Sprites.has(name));
  const paint = (cv, name, f = 0) => (has(name) ? Sprites.paint(cv, name, S, f) : cv);

  /* ---------- each icon sits on a blue-and-white tile, like the first version; the corners differ by name ---------- */
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const TS = 64;
  const TILEPAL = window.Pixel ? Pixel.palette(['#f6f2e8', '#1f3f9c', '#7d95d1']) : null;
  function tileFor(p) {
    let st = hash(p.name) || 1;
    const r = () => ((st = Math.imul(st ^ (st >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296);
    const cv = document.createElement('canvas'); cv.width = cv.height = TS;
    cv.style.width = cv.style.height = TS * S + 'px';
    const c = cv.getContext('2d', { willReadFrequently: true }), C = '#1f3f9c', C2 = '#7d95d1', BG = '#f6f2e8';
    c.fillStyle = BG; c.fillRect(0, 0, TS, TS);
    c.fillStyle = C; c.fillRect(1, 1, TS - 2, 1); c.fillRect(1, TS - 2, TS - 2, 1); c.fillRect(1, 1, 1, TS - 2); c.fillRect(TS - 2, 1, 1, TS - 2);
    const k = 6 + r() * 3, petals = 3 + ((r() * 3) | 0);
    for (const [x, y] of [[2, 2], [TS - 2, 2], [2, TS - 2], [TS - 2, TS - 2]]) {
      c.fillStyle = r() < .5 ? C : C2; c.beginPath(); c.arc(x, y, k, 0, Math.PI * 2); c.fill();
      c.fillStyle = BG; c.beginPath(); c.arc(x, y, k * .5, 0, Math.PI * 2); c.fill();
      const sx = x < TS / 2 ? 1 : -1, sy = y < TS / 2 ? 1 : -1;
      c.fillStyle = C; for (let i = 0; i < petals; i++) { const a = (i + .5) / petals * Math.PI / 2; c.fillRect(Math.round(x + sx * Math.cos(a) * (k + 3)), Math.round(y + sy * Math.sin(a) * (k + 3)), 1, 1); }
    }
    if (TILEPAL) Pixel.quantize(c, TS, TS, TILEPAL, 0);
    if (has(p.icon)) { const ic = Sprites.make(p.icon); c.drawImage(ic, (TS - ic.width) >> 1, (TS - ic.height) >> 1); }
    return cv;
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
  let at = -1, moved = false;
  let want = 0, wdir = 0;   // where the visitor asked to go; quick taps while a slide is moving are kept, not dropped
  // fetch a project's video in the background (the one showing and its neighbours), so the next one plays at once
  const warmed = new Set();
  function warm(i) {
    const p = projects[(i + projects.length) % projects.length];
    if (!p || !p.demo || warmed.has(p.demo) || (navigator.connection && navigator.connection.saveData)) return;
    warmed.add(p.demo);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'video'; l.href = `vid/${p.demo}.mp4?v=2`; document.head.append(l);
  }
  function slideFor(i) {
    const p = projects[i], el = document.createElement('div');
    el.className = 'slide';
    if (p.demo) {
      el.innerHTML = `<video muted loop playsinline ${still ? 'preload="metadata"' : 'autoplay preload="auto"'} poster="vid/${p.demo}.png?v=2" aria-label="${esc('A short video of ' + (p.title || p.name))}"><source src="vid/${p.demo}.mp4?v=2" type="video/mp4"></video>`;
      const v = el.querySelector('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true;   // silent and inline: the only way phones let a video start on its own
      v.addEventListener('playing', () => { el.classList.add('live'); if (!el.classList.contains('out')) screen.classList.remove('paused'); });
      v.addEventListener('pause', () => { if (!el.classList.contains('out') && el.isConnected && current && current.id === 'projects') screen.classList.add('paused'); });
    } else {
      const cv = tileFor(p); cv.className = 'big'; el.append(cv);
    }
    return el;
  }
  function playIn(el) {
    const v = el && el.querySelector('video');
    if (!v || still) return;
    const go = () => { try { const r = v.play(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
    go();
    // some browsers refuse the first try while the file is still arriving: try again once it can play
    v.addEventListener('canplay', () => { if (v.paused && el.isConnected && !el.classList.contains('out')) go(); }, { once: true });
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
        <p class="num"><b>${esc(p.num[0])}</b> <span>${esc(p.num[1])}</span></p>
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
      const v = o.querySelector('video'); if (v) v.pause();
      setTimeout(() => o.remove(), 260);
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
      const cv = tileFor(p); cv.setAttribute('aria-hidden', 'true'); b.append(cv);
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
      const v = screen.querySelector('.slide:not(.out) video'); if (!v) return;
      if (v.paused) { const r = v.play(); if (r && r.catch) r.catch(() => {}); } else v.pause();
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
  function playerClose() { screen.querySelectorAll('video').forEach((v) => v.pause()); }

  /* ---------- run a sketch only while it is on screen ---------- */
  const PX = 2;
  function runner(el, step) {
    let on = false, last = 0, raf = 0;
    const loop = (now) => {
      if (now - last >= 30) { const dt = Math.min((now - last) / 1000, .066); last = now; step(dt); }
      if (on) raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver((es) => {
      const v = es[0].isIntersecting;
      if (v && !on && !reduced) { on = true; last = performance.now() - 40; raf = requestAnimationFrame(loop); }
      else if (!v) { on = false; cancelAnimationFrame(raf); }
    }, { rootMargin: '60px' }).observe(el);
    return () => step(0);
  }
  function canvasIn(box, label, role) {
    const cv = document.createElement('canvas'); cv.tabIndex = 0;
    cv.setAttribute('role', role); cv.setAttribute('aria-label', label);
    box.prepend(cv);
    return cv;
  }

  /* ---------- sketch 1: five servers electing a leader (Raft) ---------- */
  function raft(box) {
    const cv = canvasIn(box, 'Five servers electing a leader. Press 1 to 5 to cut a server off or reconnect it.', 'application');
    const stat = (box.closest('figure') || box).querySelector('.stat');
    const pal = Pixel.palette(['#10142b', '#1b2247', '#26346b', '#9fb2ff', '#ffb35c', '#fff1c9', '#9fd3ff', '#3a2f4f', '#4a4f6e', '#6b7092', '#e0604a', '#2a1009']);
    let F = Pixel.fit(cv, PX);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const labels = [];
    const nodes = Array.from({ length: 5 }, (_, i) => {
      const lab = document.createElement('span');
      lab.className = 'stat'; lab.style.cssText = 'top:auto;left:auto;transform:translate(-50%,-50%);font-size:15px';
      box.append(lab); labels.push(lab);
      return { i, cut: false, role: i === 0 ? 'l' : 'f', term: 1, voted: 0, votes: 0, timer: rnd(1.6, 2.8), hb: 0, a: -Math.PI / 2 + i * Math.PI * 2 / 5 };
    });
    const pos = (n) => { const R = Math.min(F.w, F.h) * .31; return { x: F.w / 2 + Math.cos(n.a) * R, y: F.h * .54 + Math.sin(n.a) * R }; };
    let packets = [], pulse = 0;
    const send = (from, to, type, term) => { if (!from.cut) packets.push({ from, to, type, term, t: 0 }); };
    const arrive = (p) => {
      const r = p.to;
      if (r.cut || p.from.cut) return;
      if (p.term > r.term) { r.term = p.term; r.role = 'f'; r.voted = 0; }
      if (p.type === 'hb' && p.term >= r.term) { r.role = 'f'; r.timer = rnd(1.6, 2.8); }
      else if (p.type === 'vote' && p.term === r.term && r.role !== 'l' && (!r.voted || r.voted === p.from.i + 1)) { r.voted = p.from.i + 1; r.timer = rnd(1.6, 2.8); send(r, p.from, 'yes', p.term); }
      else if (p.type === 'yes' && r.role === 'c' && r.term === p.term && ++r.votes >= 3) { r.role = 'l'; r.hb = 0; }
    };
    const toggle = (n) => { n.cut = !n.cut; n.timer = rnd(1.6, 2.8); draw(); say(box, `Server ${n.i + 1} ${n.cut ? 'cut off' : 'reconnected'}. ${stat.textContent}`); };
    function render() {
      const { c, w, h } = F, nr = Math.min(w, h) * .075;
      c.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
      c.fillStyle = '#10142b'; c.fillRect(0, 0, w, h);
      // links: solid where two servers can talk, broken where one is cut off
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
        const a = pos(nodes[i]), b = pos(nodes[j]), cut = nodes[i].cut || nodes[j].cut;
        c.strokeStyle = cut ? '#4a4f6e' : '#1b2247'; c.setLineDash(cut ? [4, 6] : []); c.lineWidth = 2;
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
      c.setLineDash([]);
      for (const p of packets) {
        const a = pos(p.from), b = pos(p.to), x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        if (p.to.cut && p.t > .5) continue;
        c.fillStyle = p.type === 'hb' ? '#9fd3ff' : p.type === 'vote' ? '#ffb35c' : '#fff1c9';
        const s = p.type === 'hb' ? 5 : 7; c.fillRect(x - s / 2, y - s / 2, s, s);
      }
      nodes.forEach((n, i) => {
        const { x, y } = pos(n);
        if (n.role === 'l' && !n.cut) { c.strokeStyle = '#ffb35c'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, nr * (1.35 + .15 * Math.sin(pulse * 4)), 0, Math.PI * 2); c.stroke(); }
        c.fillStyle = n.cut ? '#3a2f4f' : n.role === 'l' ? '#ffb35c' : n.role === 'c' ? '#3a2f4f' : '#26346b';
        c.beginPath(); c.arc(x, y, nr, 0, Math.PI * 2); c.fill();
        c.strokeStyle = n.cut ? '#6b7092' : n.role === 'f' ? '#9fb2ff' : '#ffb35c'; c.lineWidth = 3;
        if (n.cut) c.setLineDash([5, 5]);
        c.stroke(); c.setLineDash([]);
        labels[i].style.left = (x / w * 100) + '%'; labels[i].style.top = (y / h * 100) + '%';
        labels[i].textContent = i + 1; labels[i].style.color = n.role === 'l' && !n.cut ? '#2a1009' : '#eef1ff';
        labels[i].style.textShadow = n.role === 'l' && !n.cut ? 'none' : '';
      });
      c.setTransform(1, 0, 0, 1, 0, 0);
      Pixel.quantize(c, F.aw, F.ah, pal, 0);
      const live = nodes.filter((n) => !n.cut).length, top = nodes.filter((n) => n.role === 'l' && !n.cut).sort((a, b) => b.term - a.term)[0];
      const cutTerms = nodes.filter((n) => n.cut).map((n) => n.i + 1);
      stat.textContent = live < 3 ? `Only ${live} of 5 can talk, so no leader` : top ? `Leader: server ${top.i + 1}, term ${top.term}` : 'Electing a new leader…';
      if (cutTerms.length && live >= 3) stat.textContent += ` · cut off: ${cutTerms.join(', ')}`;
    }
    const draw = runner(box, (dt) => {
      pulse += dt;
      for (const n of nodes) {
        if (n.role === 'l') { n.hb -= dt; if (n.hb <= 0) { n.hb = .7; nodes.forEach((m) => m !== n && send(n, m, 'hb', n.term)); } }
        else { n.timer -= dt; if (n.timer <= 0) { n.role = 'c'; n.term++; n.voted = n.i + 1; n.votes = 1; n.timer = rnd(1.6, 2.8); nodes.forEach((m) => m !== n && send(n, m, 'vote', n.term)); } }
      }
      packets = packets.filter((p) => { p.t += dt / .45; if (p.t >= 1) { arrive(p); return false; } return true; });
      render();
    });
    cv.addEventListener('click', (e) => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = nodes.find((n) => { const p = pos(n); return Math.hypot(p.x - x, p.y - y) < Math.min(F.w, F.h) * .14; });
      if (hit) toggle(hit);
    });
    cv.addEventListener('keydown', (e) => { const k = +e.key; if (k >= 1 && k <= 5) { e.preventDefault(); toggle(nodes[k - 1]); } });
    const refit = () => { if (!cv.isConnected) return; F = Pixel.fit(cv, PX); render(); };
    addEventListener('resize', refit); box._refit = refit;
    render();
  }

  /* ---------- sketch 2: drag the Moon over the Sun ---------- */
  function eclipse(box) {
    const cv = canvasIn(box, 'Moon position over the Sun. Drag, or use the arrow keys.', 'slider');
    cv.setAttribute('aria-valuemin', 0); cv.setAttribute('aria-valuemax', 100);
    const stat = (box.closest('figure') || box).querySelector('.stat');
    const pal = Pixel.palette(['#05060f', '#0b1022', '#141a38', '#1f2f5e', '#2c4a86', '#3a6db5', '#6f9fd6', '#a9c8ec', '#fff3c4', '#ffe08a', '#ffffff', '#c9d6ff', '#141522']);
    let F = Pixel.fit(cv, PX), mx = -1.7, my = .12, auto = true, tt = 0;
    const overlap = (r1, r2, d) => {
      if (d >= r1 + r2) return 0;
      if (d <= Math.abs(r2 - r1)) return Math.PI * Math.min(r1, r2) ** 2;
      const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
      return a + b - .5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
    };
    function render() {
      const { c, w, h } = F, R = Math.min(w, h) * .2, cx = w / 2, cy = h * .5;
      c.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
      const d = Math.hypot(mx, my) * R, cover = overlap(R, R * 1.04, d) / (Math.PI * R * R), dark = cover ** 5;
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, `rgb(${58 - 52 * dark | 0},${109 - 100 * dark | 0},${181 - 165 * dark | 0})`);
      sky.addColorStop(1, `rgb(${169 - 160 * dark | 0},${200 - 186 * dark | 0},${236 - 210 * dark | 0})`);
      c.fillStyle = sky; c.fillRect(0, 0, w, h);
      const glow = c.createRadialGradient(cx, cy, R, cx, cy, R * (cover > .985 ? 2.7 : 1.7));
      glow.addColorStop(0, cover > .985 ? 'rgba(235,242,255,.9)' : `rgba(255,240,180,${.6 * (1 - cover)})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = glow; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#141522'; c.beginPath(); c.arc(cx + mx * R, cy + my * R, R * 1.04, 0, Math.PI * 2); c.fill();
      c.setTransform(1, 0, 0, 1, 0, 0);
      Pixel.quantize(c, F.aw, F.ah, pal, 14);
      stat.textContent = cover > .999 ? 'Totality: the Sun is fully covered' : `${Math.round(cover * 100)}% of the Sun covered`;
      cv.setAttribute('aria-valuenow', Math.round(cover * 100)); cv.setAttribute('aria-valuetext', stat.textContent);
    }
    const draw = runner(box, (dt) => { if (auto) { tt += dt; mx = -1.9 + ((tt * .18) % 3.8); my = .1 * Math.cos(tt * .2); } render(); });
    const move = (e) => {
      const r = cv.getBoundingClientRect(), R = Math.min(r.width, r.height) * .2;
      mx = (e.clientX - r.left - r.width / 2) / R; my = (e.clientY - r.top - r.height * .5) / R; auto = false; render();
    };
    let down = false;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); move(e); });
    cv.addEventListener('pointermove', (e) => { if (down) move(e); });
    cv.addEventListener('pointerup', () => { if (down) say(box, stat.textContent); down = false; });
    cv.addEventListener('keydown', (e) => {
      const k = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
      if (k) { e.preventDefault(); mx += k[0]; my += k[1]; auto = false; render(); say(box, stat.textContent); }
    });
    const refit = () => { if (!cv.isConnected) return; F = Pixel.fit(cv, PX); render(); };
    addEventListener('resize', refit); box._refit = refit;
    render();
  }

  /* ---------- sketch 3: light gathering into a picture ---------- */
  function light(box) {
    const cv = canvasIn(box, 'Light forming a picture. Press Enter for another picture.', 'button');
    const stat = (box.closest('figure') || box).querySelector('.stat');
    let F = Pixel.fit(cv, PX);
    const n = 1800, pics = [['saturn', 'Saturn'], ['fish', 'a fish'], ['ag', 'my initials']];
    let pic = 0, phase = 0, plan = [];
    const sample = (kind) => {
      const o = document.createElement('canvas'); o.width = 160; o.height = 120;
      const c = o.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, 160, 120); c.fillStyle = '#fff'; c.strokeStyle = '#fff';
      if (kind === 'saturn') {
        c.lineWidth = 6; c.beginPath(); c.ellipse(80, 60, 60, 14, -.3, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#000'; c.beginPath(); c.arc(80, 60, 30, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(80, 60, 26, 0, Math.PI * 2); c.fill();
        c.lineWidth = 6; c.beginPath(); c.ellipse(80, 60, 60, 14, -.3, -.15, Math.PI + .15, false); c.stroke();
      } else if (kind === 'fish') {
        c.beginPath(); c.moveTo(30, 60); c.quadraticCurveTo(75, 15, 115, 60); c.quadraticCurveTo(75, 105, 30, 60); c.fill();
        c.beginPath(); c.moveTo(108, 60); c.lineTo(140, 34); c.lineTo(140, 86); c.closePath(); c.fill();
        c.fillStyle = '#000'; c.beginPath(); c.arc(50, 54, 5, 0, Math.PI * 2); c.fill();
      } else {
        c.font = '400 112px "Jersey 10 Raw", "Jersey 10", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AG', 80, 64);
      }
      const d = c.getImageData(0, 0, 160, 120).data, pts = [];
      let guard = 0;
      while (pts.length < n && guard++ < 500000) {
        const x = Math.random() * 160, y = Math.random() * 120;
        if (d[((y | 0) * 160 + (x | 0)) * 4] > 128 || Math.random() < .012) pts.push({ x: x / 160, y: y / 120 });
      }
      while (pts.length < n) pts.push({ x: Math.random(), y: Math.random() });
      return pts;
    };
    const pair = (a, b) => {           // a cheap transport plan: match column by column, then by height
      const cols = 45, per = Math.floor(n / cols), out = [];
      a.sort((p, q) => p.x - q.x); b.sort((p, q) => p.x - q.x);
      for (let k = 0; k < cols; k++) {
        const A = a.slice(k * per, (k + 1) * per).sort((p, q) => p.y - q.y), B = b.slice(k * per, (k + 1) * per).sort((p, q) => p.y - q.y);
        A.forEach((p, i) => out.push([p, B[i]]));
      }
      return out;
    };
    const reset = () => {
      const src = Array.from({ length: n }, (_, i) => ({ x: ((i % 60) + Math.random()) / 60, y: ((i / 60 | 0) + Math.random()) / 30 }));
      plan = pair(src, sample(pics[pic][0])); phase = reduced ? 3 : 0;
      stat.textContent = `Picture: ${pics[pic][1]}`;
    };
    const ease = (x) => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    function render() {
      const q = phase < .8 ? 0 : phase < 3 ? ease((phase - .8) / 2.2) : phase < 6 ? 1 : 1 - ease((phase - 6) / 1.5);
      const { c, w, h } = F;
      c.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#0c1024'; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,214,150,.42)';
      const pad = 18, sw = w - pad * 2, sh = h - pad * 2 - 30;
      for (const [a, b] of plan) {
        const x = pad + (a.x + (b.x - a.x) * q) * sw, y = pad + 22 + (a.y + (b.y - a.y) * q) * sh;
        c.fillRect(Math.round(x / PX) * PX, Math.round(y / PX) * PX, PX, PX);
      }
      c.globalCompositeOperation = 'source-over';
    }
    reset();
    const draw = runner(box, (dt) => { phase += dt; if (phase > 7.5) { pic = (pic + 1) % pics.length; reset(); } render(); });
    const next = () => { pic = (pic + 1) % pics.length; reset(); render(); say(box, stat.textContent); };
    cv.addEventListener('click', next);
    cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
    const refit = () => { if (!cv.isConnected) return; F = Pixel.fit(cv, PX); render(); };
    addEventListener('resize', refit); box._refit = refit;
    if (document.fonts) document.fonts.ready.then(() => { if (pics[pic][0] === 'ag') reset(); });
    render();
  }

  var demos = { raft, eclipse, light };


  /* ---------- sprites and lettering: the beach now, each room when idle or first opened ---------- */
  const paintIn = (root) => root.querySelectorAll('canvas[data-sprite]').forEach((cv) => paint(cv, cv.dataset.sprite, +(cv.dataset.f || 0)));
  const HEAD = { color: '#fff1e4', shadow: '#5a2a3a' };
  let resizeStamp = 0, rzT = 0;
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { resizeStamp++; }, 200); });
  function letterRoom(room) {
    room.querySelectorAll('h2.hand').forEach((h) => Sprites.hand(h, { ...HEAD, center: h.classList.contains('center') }));
    room.querySelectorAll('.hand-s').forEach((h) => Sprites.hand(h, { ...HEAD, bold: true }));
    room._lw = room.clientWidth; room._lt = resizeStamp;
  }
  // a room lettered while hidden (or before a resize) wraps for the wrong width: do just that room again
  const reletter = (room) => { if (room.clientWidth !== room._lw || room._lt !== resizeStamp) letterRoom(room); };
  function prep(room) {
    if (!room || room.dataset.p) return;
    room.dataset.p = '1';
    if (room.id === 'projects') {
      buildPlayer();
    } else if (room.id === 'about') flagGame();
    else if (room.id === 'hello') makeStars();
    paintIn(room);
    letterRoom(room);
  }
  paintIn(hero);
  Sprites.hand($('#sun h1'), { face: '"Patrick Hand", "Comic Sans MS", cursive', color: '#3a1210', shadow: '#ffd27a', center: true, lh: .92, bold: true });   // his name keeps the round hand he liked
  // "check it out!": big cream lettering with a thick dark outline so it reads over the sunset
  Sprites.hand($('#lookLbl'), { color: '#fff4e6', outline: '#120707', ow: 2, bold: true, center: true });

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

  /* ---------- "check it out!" and a chalk arrow at each door, for the first few seconds ---------- */
  // One hand-lettered line, and an arrow over each door. An arrow only ever flips left-right
  // (never rotates). The placement below tries both ways for each arrow and a few spots for the
  // line, and keeps the arrangement where nothing overlaps: not each other, the doors, or the name.
  const pointsEl = $('#points'), lookLbl = $('#lookLbl'), arws = [...pointsEl.querySelectorAll('canvas.arw')];
  const ARW = has('arrow') ? Sprites.size('arrow')[0] * S : 96;
  const TIP = [ARW * .83, ARW * .81], START = ARW * .3;   // where the arrow's head and its curl sit in the (unflipped) art
  const rel = (el) => { const r = el.getBoundingClientRect(), h = hero.getBoundingClientRect(); return { l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top }; };
  const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const near = (a, b) => hit({ l: a.l - 12, t: a.t - 6, r: a.r + 12, b: a.b + 6 }, b);
  function labelSize() {
    const cv = lookLbl.querySelector('canvas.hand');
    if (cv && parseFloat(cv.style.width)) return [parseFloat(cv.style.width), parseFloat(cv.style.height)];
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
  // The stand-ins: each is a sprite in js/sprites.js; the words describe it for anyone who can't see it.
  const FLAGS = [
    ['ca', 'Canada', 'Red, white and red bands side by side, with a red maple leaf in the middle.'],
    ['in', 'India', 'Saffron, white and green stripes, with a blue wheel in the middle.'],
    ['jp', 'Japan', 'A red circle on white.'],
    ['br', 'Brazil', 'A yellow diamond on green, with a blue globe in the middle.'],
    ['it', 'Italy', 'Green, white and red bands side by side.'],
    ['de', 'Germany', 'Black, red and gold stripes, top to bottom.'],
    ['fr', 'France', 'Blue, white and red bands side by side.'],
    ['ng', 'Nigeria', 'Green, white and green bands side by side.'],
    ['mx', 'Mexico', 'Green, white and red bands side by side, with an eagle in the middle.'],
    ['se', 'Sweden', 'A yellow cross on blue, set toward the left.'],
    ['ar', 'Argentina', 'Light blue, white and light blue stripes, with a sun in the middle.'],
    ['gr', 'Greece', 'Blue and white stripes, with a white cross on blue in the top corner.']
  ];
  const YES = ['Yes! That\'s %.', 'Spot on: %.', 'You know your flags. It\'s %.', 'Right, %!'];
  const NO = ['Close one. That\'s %.', 'Not quite. It\'s %.', 'Tricky. That one is %.'];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // every flag in the world comes from js/flags.js (window.FLAGS) and one picture of them all, both loaded
  // the first time the game opens. If either can't load, the twelve flags drawn in js/sprites.js stand in.
  function loadAtlas() {
    return new Promise((done) => {
      const fail = () => done(null);
      const withImage = () => {
        const F = window.FLAGS;
        if (!F || !F.url || !Array.isArray(F.list) || F.list.length < 3 || !(F.w > 0) || !(F.h > 0) || !(F.cols > 0)) { fail(); return; }
        const img = new Image();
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
    const sprites = FLAGS.filter(([c]) => has('flag-' + c)).map(([code, name, words]) => ({ code, name, words }));
    let atlas = null, all = [], deck = [], now = null, right = 0, played = 0, line = 0, loading = null;
    const ROUND = 10;   // ten flags a game, scored out of ten
    // whole-number scales only: 3x where there's room, 2x on a phone
    const scale = () => (innerWidth >= 360 ? 3 : 2);
    function draw(f) {
      if (atlas) {
        const { F, img } = atlas, k = scale(), g = F.gutter || 0;
        cv.width = F.w * k; cv.height = F.h * k;
        cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px';
        const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
        c.drawImage(img, (f.i % F.cols) * (F.w + g), Math.floor(f.i / F.cols) * (F.h + g), F.w, F.h, 0, 0, cv.width, cv.height);
        cv.setAttribute('aria-label', 'A flag. Pick the country it belongs to.');
      } else {
        paint(cv, 'flag-' + f.code);
        cv.setAttribute('aria-label', 'The flag: ' + f.words);
      }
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
      /* fx-07: tell the confetti (end of this file) how it went */
      try { box.dispatchEvent(new CustomEvent('fx7:answer', { detail: { ok, perfect: played >= ROUND && right === ROUND } })); } catch (_) {}
    }
    function start() {
      if (loading) return loading;
      q.textContent = 'Fetching the flags…'; next.style.visibility = 'hidden';
      loading = loadAtlas().then((a) => {
        atlas = a;
        all = a ? a.list : sprites;
        q.textContent = 'Whose flag is this?';
        if (all.length < 3) { res.textContent = 'The flags didn\'t load this time. Try again later.'; return; }
        deck = []; round();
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
    if (tideBtn && tide) tideBtn.addEventListener('click', () => { if (!box.hidden && !tide.hidden) btn.click(); });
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
    // the flag keeps whole pixels when the window crosses the 600 px line
    addEventListener('resize', () => { if (now && atlas && cv.width !== atlas.F.w * scale()) draw(now); });
  }

  /* ---------- stars at dusk ---------- */
  function makeStars() {
    const stars = $('#stars');
    // no viewBox: one SVG unit is one CSS px, so every star stays a crisp 2 or 4 px square at any size
    let sst = 11;
    const sr = () => ((sst = (sst * 16807) % 2147483647) / 2147483647);
    stars.innerHTML = Array.from({ length: 46 }, () => {
      const s = sr() < .2 ? 4 : 2;
      return `<rect x="${(sr() * 100).toFixed(1)}%" y="${(sr() * 66).toFixed(1)}%" width="${s}" height="${s}" style="animation-delay:${(sr() * 4).toFixed(1)}s;opacity:${(.4 + sr() * .6).toFixed(2)}"/>`;
    }).join('');
  }

  /* ---------- resume: a pixel scroll unrolls with the resume on it ---------- */
  const cvDlg = $('#cv'), cvSheet = $('#cvSheet'), cvLink = $('#resume');
  const PDF = cvLink.dataset.href, PREVIEW = PDF.replace(/\.pdf$/, '.webp');
  const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inlinePdf = () => navigator.pdfViewerEnabled && !isIOS && matchMedia('(min-width: 700px)').matches;
  let hasPdf = null, hasPreview = false, cvTimer = 0;
  const calm = () => document.documentElement.classList.contains('still');
  function fillSheet() {
    $('#cvBar').classList.toggle('nopdf', hasPdf === false);
    if (hasPdf === false) {
      cvSheet.innerHTML = '<div class="cvsoon"><canvas data-sprite="scroll" data-anim="0" aria-hidden="true"></canvas><p class="t">Fresh copy on the way</p><p>I\'m polishing my resume right now. Send me a note and I\'ll mail it to you the same day.</p><p><a class="btn main" href="mailto:contact@alengeorge.com?subject=Resume">Ask for my resume</a></p></div>';
      if (window.Sprites) cvSheet.querySelectorAll('canvas[data-sprite]').forEach((c) => { try { Sprites.paint(c, c.dataset.sprite, 3, 0); } catch (_) {} });
    } else if (inlinePdf()) {
      if (!cvSheet.querySelector('iframe')) cvSheet.innerHTML = `<iframe src="${PDF}#view=FitH&toolbar=0" title="Alen George's resume (PDF)"></iframe>`;
    } else if (hasPreview) {
      cvSheet.innerHTML = `<img src="${PREVIEW}" alt="Page 1 of Alen George's resume. The full text is in the PDF: use Open in new tab.">`;
    } else {
      cvSheet.innerHTML = `<p class="cvfallback"><a class="btn main" href="${PDF}" target="_blank" rel="noopener">Open the PDF<span class="sr"> (opens in new tab)</span></a></p>`;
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
    if (hasPdf === null) fetch(PDF, { method: 'HEAD' }).then((r) => { hasPdf = r.ok; }, () => { hasPdf = false; }).then(unroll);
    else unroll();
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

  /* ---------- contact: the resume check runs the first time it opens ---------- */
  let contactAwake = false;
  function wakeContact() {
    if (contactAwake) return; contactAwake = true;
    fetch(PDF, { method: 'HEAD' }).then((r) => { hasPdf = r.ok; }, () => { hasPdf = false; });
    fetch(PREVIEW, { method: 'HEAD' }).then((r) => { hasPreview = r.ok; }, () => {});
  }

  /* ---------- copy the email ---------- */
  const copy = $('#copy'), copied = $('#copied');
  copy.addEventListener('click', () => {
    haptic(12);
    const done = (ok) => {
      copy.textContent = ok ? 'Copied!' : 'Select it';
      if (!ok) { const r = document.createRange(), a = $('.mail a'); r.selectNodeContents(a); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
      copied.textContent = ok ? 'Email address copied.' : 'Could not copy. Select the address and copy it.';
      setTimeout(() => { copy.textContent = 'Copy'; copied.textContent = ''; }, 2200);
      try { copy.dispatchEvent(new CustomEvent('fx-copied', { detail: ok })); } catch (_) {}   /* fx-08: the stamp and the confetti listen for this */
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

  /* ---------- doors in the scene: basket, tea cart, bottle ---------- */
  const spots = { projects: $('#spotProjects'), about: $('#spotAbout'), hello: $('#spotHello') };
  function placeSpots() {
    const L = Scene.layout(); if (!L || !L.shore) return;
    const R = hero.getBoundingClientRect(), H = R.height, W = R.width, beach = (f) => L.shore + (H - L.shore) * f;
    const put = (el, x, y, w, h) => Object.assign(el.style, { left: Math.round(x / 2) * 2 + 'px', top: Math.round(y / 2) * 2 + 'px', width: w ? w + 'px' : '', height: h ? h + 'px' : '' });
    // basket of fish on the sand, by the net
    put(spots.projects, W * (L.mob ? .8 : .87) - 32, beach(L.mob ? .5 : .62) - 58);
    // the tea cart, wherever the scene drew it
    const cart = L.people.find((p) => p.kind === 'tea');
    // the hit area hugs the cart and its canopy (a ::before keeps it 48 px or more to tap), so the spark sits on it
    if (cart) { const w = cart.h * 1.75, h = cart.h * 1.4; put(spots.about, Math.max(0, cart.x - cart.h * .12), cart.y - h, w, h); }
    // a bottle washed up where the waves end
    put(spots.hello, W * (L.mob ? .4 : .56) - 30, L.shore + (H - L.shore) * (L.mob ? .12 : .1) - 6);
    // the pointers follow the doors
    placePoints();
  }
  addEventListener('scene:layout', placeSpots);
  placeSpots();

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

  /* ---------- the shore at night along the bottom of every room, with his name over the water ---------- */
  /* fx-09: redrawn. The still parts (sky, moon, sand, trunks) are painted once per width into a cached layer;
     each step adds only what moves: twinkles, the moon's broken path on the water, the boat bobbing with its
     lamp mirrored below it, fronds swaying on two different beats, the foam, and now and then a falling star.
     rAF, about eight steps a second, only while the strip is on screen and the tab is visible; one still frame in still mode. */
  function shoreFoot(el) {
    const cv = el.querySelector('canvas.sf'), c = cv.getContext('2d');
    const ART = 3;                                  // CSS px per art pixel
    const quiet = still || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);   // fx-09: one still frame
    const SEA = 28, SAND = 37, h = 46, INK = '#140a10', INK2 = '#24121a';
    let w = 0, stars = [], t = 0, raf = 0, last = 0, seen = false, bg = null, moonX = 0, shoot = null, nextShoot = 9;
    const rng = (n) => { let x = n; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
    const SKY = ['#1b1f3d', '#1e2042', '#222146', '#27224a', '#2d234d', '#34244f', '#3d2650', '#472851', '#512a52'];
    const SEAC = ['#3a2147', '#36203f', '#33203f', '#2c1d3a', '#291b37', '#261a34', '#22172f', '#1f152b', '#1c1327'];
    const SANDC = ['#5e2d26', '#4a241d', '#3a1c1f', '#2b1514', '#2b1514', '#1e0e0d', '#1e0e0d', '#1e0e0d'];
    let px = (x, y, col, ww = 1, hh = 1) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
    function size() {
      const cw = Math.round(el.getBoundingClientRect().width);
      const nw = Math.max(60, Math.ceil(cw / ART));
      if (nw === w) return false;
      w = nw; cv.width = w; cv.height = h; cv.style.width = w * ART + 'px'; cv.style.height = h * ART + 'px';
      moonX = Math.round(w * .78);
      const r = rng(17 + w); stars = Array.from({ length: Math.round(w / 9) }, () => ({ x: Math.floor(r() * w), y: Math.floor(r() * 23), p: r() * 6.3, b: r() < .25 }))
        .filter((s) => (s.x - moonX) ** 2 + (s.y - 9) ** 2 > 90);
      bg = null;
      return true;
    }
    const palms = () => [[Math.round(w * .04), 1, 4.3, 0], ...(w > 110 ? [[Math.round(w * .955), -1, 5.9, 1.7]] : [])];
    const TRK = 27, crown = (x0, dir) => [Math.round(x0 + dir * TRK * TRK / 90), h - TRK - 1];
    // the quiet layer: banded sky with a one-row dither at each step, the moon and its ring, sea, sand, trunks
    function paintBg() {
      bg = document.createElement('canvas'); bg.width = w; bg.height = h;
      const b = bg.getContext('2d'), keep = px;
      px = (x, y, col, ww = 1, hh = 1) => { b.fillStyle = col; b.fillRect(x, y, ww, hh); };
      for (let y = 0; y < SEA; y++) {
        const k = Math.min(SKY.length - 1, Math.floor(y / SEA * SKY.length)), k2 = Math.min(SKY.length - 1, Math.floor((y + 1) / SEA * SKY.length));
        px(0, y, SKY[k], w, 1);
        if (k2 !== k) for (let x = y & 1; x < w; x += 2) px(x, y, SKY[k2]);
      }
      // a thin lighter line where the sea meets the sky
      px(0, SEA - 1, '#5a2e55', w, 1);
      const my = 9;
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = x * x + y * y; if (d >= 44 && d <= 56) px(moonX + x, my + y, '#2f2a58'); }
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const d = x * x + y * y; if (d > 27) continue;
        px(moonX + x, my + y, d > 18 || x + y > 3 ? '#e9e1d4' : '#fff4e6');
      }
      px(moonX - 2, my - 1, '#e9e1d4', 2, 1); px(moonX + 1, my + 2, '#c9b7a6'); px(moonX + 2, my - 2, '#e9e1d4');
      for (let y = SEA; y < SAND; y++) px(0, y, SEAC[y - SEA], w, 1);
      for (let y = SAND + 1; y < h; y++) px(0, y, SANDC[Math.min(SANDC.length - 1, y - SAND - 1)], w, 1);
      const r = rng(5 + w);
      for (let i = 0; i < w / 14; i++) px(Math.floor(r() * w), SAND + 3 + Math.floor(r() * (h - SAND - 4)), r() < .5 ? '#a85a4a' : '#6d5a54');
      for (const [x0, dir] of palms()) {    // a leaning trunk, ringed every few pixels, and two coconuts
        for (let i = 0; i < TRK; i++) { const x = Math.round(x0 + dir * (i * i) / 90), y = h - 1 - i; px(x, y, i % 3 === 2 ? INK2 : INK, 2, 1); }
        const [tx, ty] = crown(x0, dir);
        px(tx - 1, ty + 1, '#2b1514', 2, 2); px(tx + 1, ty + 2, '#3a1c1f', 1, 1); px(tx - 1, ty, INK, 3, 1);
      }
      px = keep;
    }
    // fronds: each leaf arcs out and droops, two pixels thick near the crown, with a few leaflets hanging from the long ones;
    // the tips sway up to 2 px and the inner part follows a pixel behind (the curve is weighted by f squared)
    const FR = [[-12, 1, 7, 1], [-9, -3, 6, 1], [-4, -6, 4, 0], [2, -6, 4, 0], [7, -4, 6, 1], [11, 0, 7, 1]];
    function fronds(tx, ty, sway) {
      FR.forEach(([fx, fy, droop, leaf], j) => {
        const s = sway * (j % 2 ? .75 : 1), n = Math.max(Math.abs(fx), Math.abs(fy)) + 3;
        for (let k = 1; k <= n; k++) {
          const f = k / n, x = Math.round(tx + fx * f + s * f * f), y = Math.round(ty + fy * f + f * f * droop);
          px(x, y, INK);
          if (f < .6) px(x, y + 1, INK2);
          if (leaf && f > .45 && f < .95 && k % 2) px(x - Math.sign(fx), y + 2, INK2);
        }
      });
    }
    function boat(x, y) {
      px(x, y, INK, 14, 1); px(x + 1, y + 1, INK, 12, 1); px(x + 3, y + 2, INK, 8, 1);
      px(x + 9, y - 7, INK, 1, 7); px(x + 4, y - 5, INK, 5, 1); px(x + 10, y - 6, INK2, 3, 1);
    }
    const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    function draw() {
      if (!bg) paintBg();
      c.drawImage(bg, 0, 0);
      for (const s of stars) {
        const a = quiet ? 1 : .5 + .5 * Math.sin(t * (s.b ? 2.2 : 1.1) + s.p);
        if (a < .3) continue;
        px(s.x, s.y, a > .8 ? '#fff4e6' : '#c9b7a6');
        if (s.b && a > .85) { px(s.x - 1, s.y, '#8a7068'); px(s.x + 1, s.y, '#8a7068'); }
      }
      // the moon on the water: one dash per row under it, alternately long and short, longer and dimmer toward the shore;
      // a gap and a glint walk along each row on its own beat, so it shimmers without the column wandering
      const LEN = [4, 3, 6, 3, 7, 4, 8, 4, 9];
      for (let r = 0; r < SAND - SEA; r++) {
        const y = SEA + r, st = quiet ? 0 : Math.floor(t * 1.7 + r * .43), len = LEN[r % LEN.length], x = moonX - (len >> 1);
        const col = r < 2 ? '#ffe9b0' : r < 4 ? '#c9b7a6' : r < 7 ? '#8a7068' : '#6d5a54';
        const g1 = r > 1 ? Math.floor(hash(st, r) * len) : -1, g2 = r > 4 ? Math.floor(hash(r + 9, st) * len) : -1, glint = Math.floor(hash(r, st) * len);
        for (let i = 0; i < len; i++) if (i !== g1 && i !== g2) px(x + i, y, i === glint && r < 5 ? '#fff4e6' : col);
      }
      // a boat out on the water, rising and settling a pixel, its lamp mirrored in broken strokes below
      const step = quiet ? 0 : Math.floor(t * 2.5), bx = Math.round(w * .3), bob = quiet ? 0 : Math.round(Math.sin(t * .9) * .6), lamp = quiet ? 1 : .6 + .4 * Math.sin(t * 2.4);
      boat(bx, SEA + 2 + bob);
      px(bx + 2, SEA - 3 + bob, lamp > .7 ? '#ffd36b' : '#c4566a', 1, 1);
      if (lamp > .85) { px(bx + 1, SEA - 3 + bob, '#6e3554'); px(bx + 3, SEA - 3 + bob, '#6e3554'); }
      for (let r = 5; r < 8; r++) if (quiet || hash(r, step) > .3) px(bx + 1 + (hash(step, r) > .5 ? 1 : 0), SEA + r, r === 5 ? '#c4566a' : '#6e3554', r === 7 ? 1 : 2, 1);
      // foam where the water meets the sand, running in and out
      const run = quiet ? 0 : Math.sin(t * .8) * 2;
      for (let x = 0; x < w; x++) {
        const yy = SAND + Math.round(Math.sin(x * .19 + t * 1.4) * .6 + run * .5);
        px(x, yy, (x + Math.floor(t * 6)) % 7 < 5 ? '#c9b7a6' : '#8a7068');
      }
      for (const [x0, dir, per, ph] of palms()) {
        const [tx, ty] = crown(x0, dir), sw = quiet ? 0 : Math.sin(t * Math.PI * 2 / per + ph) * 1.6;
        fronds(tx, ty, sw * dir);
      }
      // now and then a star falls, a short trail across the upper sky
      if (shoot) {
        const k = shoot.k, TR = ['#fff4e6', '#e9e1d4', '#c9b7a6', '#8a7068', '#6d5a54'];
        for (let i = 0; i < TR.length; i++) { const q = k - i; if (q < 0 || q > 7) continue; px(shoot.x - q * 2, shoot.y + q, TR[i], 2, 1); }
        if (++shoot.k > 11) shoot = null;
      }
    }
    function loop(now) {
      raf = 0;
      if (!seen || document.hidden) return;
      if (now - last >= 110) {
        const dt = Math.min(.25, (now - last) / 1000); last = now; t += dt;
        if (!shoot && t > nextShoot) { const r = Math.random(); shoot = { x: Math.round(w * (.25 + r * .55)), y: 2 + Math.round(r * 5), k: 0 }; nextShoot = t + 14 + Math.random() * 18; }
        draw();
      }
      raf = requestAnimationFrame(loop);
    }
    const go = () => { if (quiet || raf || !seen || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); };
    const halt = () => { cancelAnimationFrame(raf); raf = 0; };
    size(); draw();
    if (window.IntersectionObserver) new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) { if (size()) draw(); go(); } else halt(); }, { root: el.closest('.room') }).observe(el);
    document.addEventListener('visibilitychange', () => (document.hidden ? halt() : go()));
    addEventListener('resize', () => { if (size()) draw(); });
  }
  document.querySelectorAll('.shorefoot').forEach(shoreFoot);

  /* r13: a faint dusk beach behind every room (sky stays the room's own gradient): a warm haze and low sun on the
     horizon, the sea with a slow glint, a boat and a far net, and two palms at the edges swaying on their own beats.
     Painted at 3 CSS px per art pixel; about six steps a second, only while that room is open and the tab is visible. */
  function duskBack(room) {
    const cv = document.createElement('canvas'); cv.className = 'dusk'; cv.setAttribute('aria-hidden', 'true');
    room.prepend(cv);
    const c = cv.getContext('2d'), ART = 3;
    const quiet = still || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const SEAC = ['#4a2550', '#43234b', '#3c2146', '#351f41', '#2f1c3c', '#2a1a37', '#251832', '#21162e', '#1d1429'];
    const INK = '#170c18';
    let w = 0, h = 0, H = 0, bg = null, t = 0, raf = 0, last = 0, glints = [];
    const px = (x, y, col, ww = 1, hh = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), ww, hh); };
    const rng = (n) => { let x = n; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
    const line = (x0, y0, x1, y1, col, th = 1) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col, th, th);
    };
    function size() {
      const nw = Math.max(80, Math.ceil(room.clientWidth / ART)), nh = Math.max(120, Math.ceil(room.clientHeight / ART));
      if (nw === w && nh === h) return false;
      w = nw; h = nh; H = Math.round(h * .74);
      cv.width = w; cv.height = h;
      const r = rng(31 + w);
      glints = Array.from({ length: Math.round(w / 14) }, () => {
        const y = H + 2 + Math.floor(r() ** 1.6 * (h - H - 4));
        const spread = 4 + (y - H) * .7;
        return { x: Math.round(w / 2 + (r() - .5) * spread * 2), y, l: 1 + Math.floor(r() * (2 + (y - H) / 12)), p: r() * 6.3, warm: r() < .7 };
      });
      bg = null; return true;
    }
    function still_layer() {
      const o = document.createElement('canvas'); o.width = w; o.height = h; const k = o.getContext('2d');
      const save = c; let cc = k;
      const kp = (x, y, col, ww = 1, hh = 1) => { cc.fillStyle = col; cc.fillRect(Math.round(x), Math.round(y), ww, hh); };
      // haze above the horizon, strongest in the middle
      for (let i = 0; i < 18; i++) { cc.globalAlpha = .05 + i * .012; kp(0, H - 18 + i, '#a8484a', w, 1); }
      cc.globalAlpha = 1;
      // a low sun, half under the sea
      const R = Math.max(10, Math.round(Math.min(w, h) * .09)), cx = Math.round(w / 2);
      for (let y = -R; y < 0; y++) { const half = Math.round(Math.sqrt(R * R - y * y)); cc.globalAlpha = .55; kp(cx - half, H + y, y > -R * .45 ? '#d2683e' : '#b85440', half * 2, 1); }
      cc.globalAlpha = 1;
      // the sea, in stepped bands, darker toward you
      for (let y = H; y < h; y++) { const f = Math.min(SEAC.length - 1, Math.floor((y - H) / Math.max(1, (h - H) / SEAC.length))); kp(0, y, SEAC[f], w, 1); }
      cc.globalAlpha = .45; kp(0, H, '#c87a5a', w, 1); cc.globalAlpha = .25; kp(0, H + 1, '#b0604a', w, 1); cc.globalAlpha = 1;
      // a far fishing net on the right, and a small boat on the left
      const nx = Math.round(w * .74), ny = H + 1, S = Math.max(6, Math.round(Math.min(w * .045, h * .045)));
      const ln = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) kp(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, INK); };
      const L = [nx - S * 1.6, ny - S * 1.2], Rt = [nx + S * 1.6, ny - S * 1.2];
      ln(nx, ny, L[0], L[1]); ln(nx, ny, Rt[0], Rt[1]); ln(nx, ny, nx + S * 2.2, ny - S * .2);
      for (let i = 0; i <= 24; i++) { const u = i / 24, x = L[0] + (Rt[0] - L[0]) * u, y = L[1] + Math.sin(u * Math.PI) * S * .9; kp(x, y, INK); }
      for (let k = 1; k < 4; k++) ln(L[0] + (Rt[0] - L[0]) * k / 4, L[1] + Math.sin(k / 4 * Math.PI) * S * .9, nx, ny - S * .35);
      kp(nx - 1, ny - 1, INK, 3, 2);
      const bx = Math.round(w * .2), by = H + 4;
      kp(bx - 4, by, INK, 9, 1); kp(bx - 3, by + 1, INK, 7, 1); kp(bx, by - 4, INK, 1, 4); kp(bx + 1, by - 3, INK, 2, 1);
      return o;
    }
    // palms drawn the same way as the beach's own: a tapering curved trunk, then its fronds
    let F = 18;
    function palm(x0, lean, top, sway, flip) {
      const P = { x0, y0: h + 4, x1: x0 + lean, y1: top, w: Math.max(3, F * .2) };
      const pts = [], cx = (P.x0 + P.x1) / 2 + (P.x1 - P.x0) * .35, cy = (P.y0 + P.y1) / 2;
      for (let q = 0; q <= 1.0001; q += 1 / 18) { const A = (1 - q) ** 2, B = 2 * (1 - q) * q, C = q * q; pts.push({ x: A * P.x0 + B * cx + C * P.x1, y: A * P.y0 + B * cy + C * P.y1, w: P.w * (1 - .55 * q) }); }
      const nrm = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: -dy / d, y: dx / d }; };
      c.fillStyle = INK; c.beginPath();
      pts.forEach((p, i) => { const n = nrm(i); c.lineTo(p.x + n.x * p.w / 2, p.y + n.y * p.w / 2); });
      for (let i = pts.length - 1; i >= 0; i--) { const n = nrm(i), p = pts[i]; c.lineTo(p.x - n.x * p.w / 2, p.y - n.y * p.w / 2); }
      c.fill();
      c.strokeStyle = c.fillStyle = INK; c.lineCap = 'round';
      // the same leaves as the beach's palms: a spine that arches and hangs, with filled leaflets
      const FAN = [-1.72, -1.3, -.92, -.5, -.12, .3, .72, 1.12, 1.55, 1.9];
      for (let f = 0; f < FAN.length; f++) {
        const ang = -Math.PI / 2 + FAN[f] * flip + sway * (1 + f % 3), ca = Math.cos(ang), sa = Math.sin(ang);
        const len = F * (.86 + .16 * Math.sin(f * 2.3 + flip)), hang = .34 + .3 * Math.abs(ca);
        const mx = P.x1 + ca * len * .52, my = P.y1 + sa * len * .5 - len * .14, ex = P.x1 + ca * len, ey = P.y1 + sa * len * .42 + len * hang;
        c.lineWidth = Math.max(1.2, P.w * .3);
        c.beginPath(); c.moveTo(P.x1, P.y1); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
        c.beginPath();
        for (let k = 1; k <= 18; k++) {
          const q = k / 18.5, A = (1 - q) ** 2, B = 2 * (1 - q) * q, C = q * q;
          const x = A * P.x1 + B * mx + C * ex, y = A * P.y1 + B * my + C * ey;
          const dx = 2 * (1 - q) * (mx - P.x1) + 2 * q * (ex - mx), dy = 2 * (1 - q) * (my - P.y1) + 2 * q * (ey - my);
          const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, ll = len * .27 * Math.sin(Math.PI * (.14 + .8 * q)) ** .8;
          for (const side of [1, -1]) {
            c.moveTo(x - ux * .6, y - uy * .6); c.lineTo(x + ux * .6, y + uy * .6);
            c.lineTo(x + (ux * .75 - uy * side * .8) * ll, y + (uy * .75 + ux * side * .8) * ll * .8 + ll * (.35 + .35 * q)); c.closePath();
          }
        }
        c.fill();
      }
    }
    function draw() {
      if (!bg) bg = still_layer();
      c.clearRect(0, 0, w, h); c.drawImage(bg, 0, 0);
      for (const g of glints) {
        const on = quiet ? g.p < 3.6 : Math.sin(t * 1.3 + g.p * 2) > -.2;
        if (on) { c.globalAlpha = .6; px(g.x - g.l / 2, g.y, g.warm ? '#d88a62' : '#f0c090', g.l, 1); c.globalAlpha = 1; }
      }
      const sw = quiet ? 0 : Math.sin(t * .9) * .06, sw2 = quiet ? 0 : Math.sin(t * .7 + 1.7) * .06;
      const narrow = w < 190; F = Math.round(Math.min(46, Math.max(20, h * (narrow ? .1 : .14))));
      palm(narrow ? -6 : Math.round(w * .025), narrow ? 10 : 22, Math.round(h * (narrow ? .46 : .36)), sw, 1);
      palm(narrow ? w + 6 : Math.round(w * .975), narrow ? -10 : -24, Math.round(h * (narrow ? .5 : .42)), sw2, -1);
    }
    function loop(now) {
      raf = 0;
      if (!room.classList.contains('open') || document.hidden) return;
      if (now - last > 160) { last = now; t += .16; draw(); }
      raf = requestAnimationFrame(loop);
    }
    const go = () => { if (quiet || raf || !room.classList.contains('open')) return; raf = requestAnimationFrame(loop); };
    const wake = () => { if (room.classList.contains('open')) { size(); draw(); go(); } };
    new MutationObserver(wake).observe(room, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
    addEventListener('resize', () => { if (room.classList.contains('open') && size()) draw(); });
  }
  document.querySelectorAll('.room').forEach(duskBack);

  /* ---------- a pixel dissolve when you move between the beach and a room ---------- */
  let dz = null;
  function dissolve() {
    if (still) return;
    if (!dz) { dz = document.createElement('canvas'); dz.className = 'dissolve'; dz.setAttribute('aria-hidden', 'true'); document.body.appendChild(dz); }
    const cell = innerWidth < 600 ? 14 : 20, cols = Math.ceil(innerWidth / cell), rows = Math.ceil(innerHeight / cell), n = cols * rows;
    dz.width = cols; dz.height = rows;
    const c = dz.getContext('2d'), order = new Uint32Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, k = order[i]; order[i] = order[j]; order[j] = k; }
    const top = [43, 23, 18], mid = [42, 33, 72], bot = [27, 31, 61];
    const rowCol = (y) => { const f = y / Math.max(1, rows - 1), a = f < .6 ? top : mid, b = f < .6 ? mid : bot, g = f < .6 ? f / .6 : (f - .6) / .4;
      return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * g)).join(',')})`; };
    const cols_ = Array.from({ length: rows }, (_, y) => rowCol(y));
    const IN = 140, OUT = 240, t0 = performance.now(); let done = 0, gone = 0;
    dz.classList.add('on'); c.clearRect(0, 0, cols, rows);
    cancelAnimationFrame(dz.raf);
    const step = (now) => {
      const e = now - t0;
      if (e < IN) {
        const upto = Math.floor(n * (e / IN));
        for (; done < upto; done++) { const i = order[done]; c.fillStyle = cols_[(i / cols) | 0]; c.fillRect(i % cols, (i / cols) | 0, 1, 1); }
      } else {
        for (; done < n; done++) { const i = order[done]; c.fillStyle = cols_[(i / cols) | 0]; c.fillRect(i % cols, (i / cols) | 0, 1, 1); }
        const upto = Math.min(n, Math.floor(n * ((e - IN) / OUT)));
        for (; gone < upto; gone++) { const i = order[n - 1 - gone]; c.clearRect(i % cols, (i / cols) | 0, 1, 1); }
        if (upto >= n) { dz.classList.remove('on'); return; }
      }
      dz.raf = requestAnimationFrame(step);
    };
    dz.raf = requestAnimationFrame(step);
  }

  /* fx-04: the tide. A wave washes over the screen between the beach and a room: up the screen into a room,
     back down to the beach. Foam crest on the leading edge, a dithered lace of foam where it soaks away behind,
     drawn at 2 CSS px per art pixel in the scene's palette. The room swaps underneath while the water covers it
     (css: html.fx04-wash). About 370 ms, stepped in 24 ms ticks, and a click mid-wash simply keeps the water up
     until the newest room is underneath. Nothing runs with motion paused or reduced. */
  let tw = null, tideOn = false;
  setTimeout(() => { tideOn = true; }, 0);   // a room you arrive on by link just opens; the tide is for moving between them
  function tide(dir) {
    if (!tideOn) return true;
    if (still || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return true;
    if (!tw) {
      const cv = document.createElement('canvas'); cv.className = 'tide'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      const c = cv.getContext('2d');
      if (!c || !c.createImageData) { cv.remove(); return false; }
      // colours from the foam down into the deep: [r, g, b] packed little-endian for Uint32 writes
      const pack = (h) => (255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
      const C = ['#fff4e6', '#ffe9b0', '#e98a6a', '#b85a66', '#8c4060', '#6e3554', '#4b2a52', '#3a2147', '#2a1838'].map(pack);
      // depth below the crest, in art pixels -> place on that ramp (fractions are dithered)
      const V = new Float32Array(160);
      for (let d = 0; d < 160; d++) V[d] = d < 2 ? 0 : d < 4 ? 1 : d < 14 ? 1 + (d - 4) / 5 : d < 44 ? 3 + (d - 14) / 10 : d < 84 ? 6 + (d - 44) / 40 : 7 + (d - 84) / 76;
      const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
      tw = { cv, c, C, V, B, raf: 0, run: false };
    }
    const now = performance.now();
    if (!tw.run) {
      // a fresh wash: size to the window at 2 CSS px per art pixel
      const cols = Math.ceil(innerWidth / 2), rows = Math.ceil(innerHeight / 2);
      if (tw.cv.width !== cols || tw.cv.height !== rows || !tw.img) {
        tw.cv.width = cols; tw.cv.height = rows;
        tw.cv.style.width = cols * 2 + 'px'; tw.cv.style.height = rows * 2 + 'px';
        tw.img = null; const img = tw.c.createImageData(cols, rows);
        if (!img || !img.data || img.data.length !== cols * rows * 4) return false;   // no pixel access: the old dissolve stands in
        tw.img = img; tw.buf = new Uint32Array(img.data.buffer);
        tw.off = new Int16Array(cols);
      }
      tw.cols = cols; tw.rows = rows; tw.dir = dir; tw.t0 = now; tw.run = true;
      tw.A = Math.max(3, Math.min(9, Math.round(rows * .025)));
      tw.seed = Math.random() * 6.28;
      tw.cv.classList.add('on'); document.documentElement.classList.add('fx04-wash');
    }
    // the water drains away only once the newest room has had time to swap in underneath
    tw.tT = now + 190;
    cancelAnimationFrame(tw.raf);
    tw.raf = requestAnimationFrame(tideFrame);
    return true;
  }
  function tideFrame() {
    const now = performance.now(), w = tw, { cols, rows, A, buf, off, C, V, B } = w;
    const tick = (t) => Math.floor(t / 24) * 24;               // stepped, like frames of a sprite
    const tl = tick(now - w.t0), tt = tick(now - w.tT);
    const pL = Math.min(1, Math.max(0, tl / 170)), pT = Math.min(1, Math.max(0, tt / 170));
    const eo = (p) => 1 - (1 - p) * (1 - p) * (1 - p);          // rushes in, slows as it lands
    const io = (p) => p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
    const LACE = 9, SPRAY = 3, top = rows + A + SPRAY, span = rows + 2 * A + SPRAY + 6;
    // wave coordinates: s counts toward where the water arrives from, so the crest is always its low-s edge
    const L = top - eo(pL) * (span + 4), T = rows + A + LACE + 2 - io(pT) * (rows + 2 * A + LACE + 6);
    const ph = w.seed + tl * .006;
    for (let x = 0; x < cols; x++) off[x] = Math.round(A * (.7 * Math.sin(x * .09 + ph) + .3 * Math.sin(x * .27 - ph * 1.7)));
    buf.fill(0);
    const s0 = Math.max(0, Math.floor(L - A - SPRAY)), s1 = Math.min(rows, Math.ceil(T + A));
    for (let s = s0; s < s1; s++) {
      const y = w.dir > 0 ? s : rows - 1 - s, row = y * cols, by = (y & 3) << 2;
      for (let x = 0; x < cols; x++) {
        const o = off[x], d = s - (L + o), e = (T + o * .6) - s, b = B[by | (x & 3)];
        if (e <= 0) continue;
        if (d < 0) {                                           // spray thrown ahead of the crest
          if (pL < 1 && d >= -SPRAY && b < .16 * (SPRAY + 1 + d) / SPRAY) buf[row + x] = C[0];
          continue;
        }
        if (e < LACE && b >= e / LACE) continue;               // foam lace soaking away behind
        const di = d | 0;
        let k = di < 160 ? V[di] : 8;
        if (di >= 4) k = Math.min(8, (k + b) | 0);
        buf[row + x] = e < 2.5 && di > 3 ? C[1] : C[k];
      }
    }
    w.c.putImageData(w.img, 0, 0);
    if (pT >= 1) { w.run = false; w.cv.classList.remove('on'); document.documentElement.classList.remove('fx04-wash'); return; }
    w.raf = requestAnimationFrame(tideFrame);
  }

  /* fx-04: the header follows the room. The open room's name gets aria-current and a tiny rolling pixel wave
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
    let tided = false; try { tided = tide(room ? 1 : -1); } catch (e) {}
    if (!tided) dissolve();   /* fx-04: the tide replaces the dissolve */
    markNav(room, prev);   /* fx-04 */
    if (prev && prev.id === 'projects') playerClose();   // no video keeps playing in a closed room
    if (prev) { prev.classList.remove('open'); setTimeout(() => { if (prev !== current) prev.hidden = true; }, 360); }
    current = room;
    document.title = room ? ROOM_TITLE[room.id] + ' \u00b7 Alen George' : HOME_TITLE;
    document.body.classList.toggle('in-room', !!room);
    bar.classList.toggle('solid', !!room);
    hero.inert = !!room;
    Scene.sinkTo(room ? .16 : 0);
    if (room) {
      haptic(10);
      hidePoints();
      room.hidden = false;
      prep(room);
      if (room.id === 'hello') wakeContact();
      if (room.id === 'about') revealAbout();
      if (room.id === 'projects') playerOpen();   // the first video starts as the room opens (a tap or click opened it, so it may play)
      requestAnimationFrame(() => { room.classList.add('open'); reletter(room); room.scrollTop = 0; room.querySelector('.back').focus({ preventScroll: true }); });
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
  // the rooms nobody has opened yet get their sprites and lettering when the browser has a moment
  rooms.forEach((r) => idle(() => prep(r)));

  /* ---------- fx-09: the edges of the site ---------- */
  const fx09Calm = () => still || document.documentElement.classList.contains('still') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* fx-09: the language marks above the night shore each have their own small gesture, played now and then on
     their own beat (so the row never moves in step) and at once when pointed at. Each gesture is a list of
     [frame, ms] and always ends on frame 0, the plain mark. Steps only while the row is on screen and the tab is visible. */
  function fx09Idles() {
    if (fx09Calm() || !window.IntersectionObserver) return;
    const MOVES = {
      'lang-rust': [[1, 170], [2, 120], [0, 90], [1, 90], [2, 130], [0, 0]],                              // the cog turns two teeth
      'lang-python': [[1, 140], [0, 460], [2, 80], [3, 160], [2, 80], [0, 520], [4, 80], [5, 160], [4, 80], [0, 0]],   // blink, then one tongue, then the other
      'lang-ts': [[1, 300], [2, 220], [0, 0]],                                                              // retyped: caret, T, TS
      'lang-kotlin': [[1, 70], [2, 70], [3, 70], [4, 70], [0, 0]],                                          // a sheen slides across
      'lang-go': [[1, 90], [2, 300], [1, 90], [0, 0]],                                                      // a little dash forward
      'lang-sql': [[1, 140], [2, 140], [3, 160], [0, 240], [1, 140], [2, 140], [3, 160], [0, 0]]           // a light steps down the discs
    };
    const BEAT = [7300, 9100, 10700, 8300, 11900, 12700];
    const live = new Set();
    let raf = 0, last = 0;
    document.querySelectorAll('.builtwith').forEach((ul) => {
      const list = [...ul.querySelectorAll('canvas[data-sprite]')].filter((cv) => MOVES[cv.dataset.sprite] && has('fx09-' + cv.dataset.sprite));
      if (!list.length) return;
      ul.classList.add('fx09-idle');
      const group = list.map((cv, i) => {
        const it = { cv, name: 'fx09-' + cv.dataset.sprite, seq: MOVES[cv.dataset.sprite], beat: BEAT[i % BEAT.length], due: 0, at: -1, t: 0 };
        cv.closest('li').addEventListener('pointerenter', () => { if (it.at < 0) { it.at = 0; it.t = 0; paint(cv, it.name, it.seq[0][0]); kick(); } });
        return it;
      });
      new IntersectionObserver((es) => {
        const on = es[0].isIntersecting, now = performance.now();
        group.forEach((it, i) => { if (on) { it.due = now + 1400 + i * 1150; live.add(it); } else { live.delete(it); it.at = -1; } });
        kick();
      }).observe(ul);
    });
    function step(now) {
      raf = 0;
      if (!live.size || document.hidden) return;
      const dt = Math.min(100, now - last); last = now;
      for (const it of live) {
        if (it.at < 0) { if (now >= it.due) { it.at = 0; it.t = 0; paint(it.cv, it.name, it.seq[0][0]); } continue; }
        it.t += dt;
        const [, ms] = it.seq[it.at];
        if (it.t < ms) continue;
        it.t = 0; it.at++;
        if (it.at >= it.seq.length - 1) { paint(it.cv, it.name, 0); it.at = -1; it.due = now + it.beat; }
        else paint(it.cv, it.name, it.seq[it.at][0]);
      }
      raf = requestAnimationFrame(step);
    }
    function kick() { if (!raf && live.size && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  }
  fx09Idles();

  /* fx-09: when the visitor switches to another tab, the little sunset in the tab turns to night (a moon over
     the water), and the sun comes back when they return. The night picture is inline: no extra request. */
  (function fx09NightTab() {
    const link = document.querySelector('link[rel="icon"]');
    if (!link) return;
    const day = link.getAttribute('href');
    const night = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#0f1328" d="M1 0h14v1h-14zM0 1h14v1h-14zM15 1h1v1h-1z"/><path fill="#c9b7a6" d="M14 1h1v1h-1zM6 5h1v1h-1zM10 5h1v1h-1zM9 11h2v1h-2z"/><path fill="#1b1f3d" d="M0 2h1v1h-1zM2 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM12 2h1v1h-1zM14 2h1v1h-1zM0 3h8v1h-8zM12 3h4v1h-4zM0 4h7v1h-7zM13 4h3v1h-3z"/><path fill="#141833" d="M1 2h1v1h-1zM5 2h1v1h-1zM7 2h1v1h-1zM11 2h1v1h-1zM13 2h1v1h-1zM15 2h1v1h-1z"/><path fill="#fff4e6" d="M3 2h1v1h-1zM9 2h2v1h-2zM8 3h4v1h-4zM7 4h4v1h-4zM7 5h3v1h-3zM8 6h1v1h-1zM8 10h4v1h-4z"/><path fill="#e9e1d4" d="M11 4h2v1h-2zM11 5h2v1h-2zM9 6h3v1h-3zM9 7h2v1h-2zM7 12h2v1h-2zM10 12h2v1h-2z"/><path fill="#222146" d="M0 5h6v1h-6zM13 5h3v1h-3z"/><path fill="#2d234d" d="M0 6h1v1h-1zM2 6h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM0 7h2v1h-2zM3 7h6v1h-6zM11 7h5v1h-5z"/><path fill="#2a2148" d="M1 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM7 6h1v1h-1zM13 6h1v1h-1zM15 6h1v1h-1z"/><path fill="#8a7068" d="M2 7h1v1h-1zM9 13h2v1h-2z"/><path fill="#3d2650" d="M0 8h16v1h-16z"/><path fill="#472851" d="M0 9h16v1h-16z"/><path fill="#2c1d3a" d="M0 10h8v1h-8zM12 10h4v1h-4z"/><path fill="#22172f" d="M0 11h9v1h-9zM11 11h5v1h-5z"/><path fill="#1f152b" d="M0 12h7v1h-7zM9 12h1v1h-1zM12 12h4v1h-4z"/><path fill="#1c1327" d="M0 13h9v1h-9zM11 13h5v1h-5z"/><path fill="#171021" d="M0 14h8v1h-8zM11 14h5v1h-5z"/><path fill="#6d5a54" d="M8 14h3v1h-3z"/><path fill="#120c1b" d="M1 15h8v1h-8zM11 15h4v1h-4z"/><path fill="#3e2c30" d="M9 15h2v1h-2z"/></svg>');
    document.addEventListener('visibilitychange', () => link.setAttribute('href', document.hidden ? night : day));
  })();


  /* ---------- saved copy for repeat visits (sw.js); only on the real site, not inside previews ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && /(^|\.)alengeorge\.me$|\.pages\.dev$/.test(location.hostname)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }


  /* fx-03: arrival. The name gets a short glow and one glint of light across its letters while the beach
     lights up around it; on a first visit the chalk arrows draw on once and each door says hello as its
     arrow lands, then the arrows stop wiggling and rest. A repeat visit within a week skips the words and
     arrows: the doors just glint once, left to right. Nothing here runs in still mode, with reduced motion
     or on a deep link. */
  (() => {
    if (still || location.hash || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const root = document.documentElement, name = $('#sun h1'), KEY = 'beachHint', WEEK = 7 * 864e5;
    let seenAt = 0;
    try { seenAt = +localStorage.getItem(KEY) || 0; } catch (e) {}
    const repeat = seenAt > 0 && Date.now() - seenAt < WEEK;
    const hello = (d) => { if (!d) return; d.classList.remove('fx03-hi'); void d.offsetWidth; d.classList.add('fx03-hi'); setTimeout(() => d.classList.remove('fx03-hi'), 700); };
    if (!pointsGone) {
      if (repeat) { pointsGone = true; pointsT.forEach(clearTimeout); pointsEl.hidden = true; }
      else pointsEl.classList.add('fx03');
    }
    // each arrow, once drawn, wakes its door; a beat after the last one the arrows hold still
    const restArrows = () => arws.forEach((a) => { const an = anims.get(a); if (an) { live.delete(an); anims.delete(a); } paint(a, 'arrow', 0); });
    arws.forEach((a, i) => a.addEventListener('animationend', (e) => {
      if (e.animationName !== 'fx03draw') return;
      hello(document.getElementById(a.dataset.for));
      if (i === arws.length - 1) setTimeout(restArrows, 900);
    }));

    // the name: a 2-px glow ring (cream, then gold) around the letters that steps back in, and a glint
    // that runs once across the dark strokes. One canvas over the lettering, gone after 0.8 s.
    let glowWait = null;
    function glowName() {
      const hand = name && name.querySelector('canvas.hand');
      if (!hand || !hand.width) {
        if (!glowWait && name && window.MutationObserver) {
          glowWait = new MutationObserver(() => { if (name.querySelector('canvas.hand')) { glowWait.disconnect(); glowSafe(); } });
          glowWait.observe(name, { childList: true }); setTimeout(() => glowWait.disconnect(), 1500);
        }
        return;
      }
      const w = hand.width, h = hand.height, px = (parseFloat(hand.style.width) || w * 2) / w, M = 2, GW = w + M * 2, GH = h + M * 2;
      const src = hand.getContext('2d').getImageData(0, 0, w, h).data;
      const ink = new Uint8Array(GW * GH), dark = new Uint8Array(GW * GH);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const j = (y * w + x) * 4, i = (y + M) * GW + x + M;
        if (src[j + 3] > 0) { ink[i] = 1; if (src[j] < 128) dark[i] = 1; }
      }
      const ring = new Uint8Array(GW * GH);   // 1 next to the ink, 2 one step further out
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const i = y * GW + x; if (ink[i]) continue;
        let d = 0;
        for (let dy = -2; dy <= 2 && d !== 1; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= GW || yy >= GH || !ink[yy * GW + xx]) continue;
          const k = Math.max(Math.abs(dx), Math.abs(dy)) === 1 && dx * dy === 0 ? 1 : (dx * dx + dy * dy <= 5 ? 2 : 0);
          if (k && (!d || k < d)) d = k;
          if (d === 1) break;
        }
        ring[i] = d;
      }
      const g = document.createElement('canvas'); g.className = 'fx03-glow'; g.setAttribute('aria-hidden', 'true');
      g.width = GW; g.height = GH; g.style.width = GW * px + 'px'; g.style.height = GH * px + 'px';
      const hr = hand.getBoundingClientRect(), nr = name.getBoundingClientRect();
      g.style.left = Math.round(hr.left - nr.left - M * px) + 'px'; g.style.top = Math.round(hr.top - nr.top - M * px) + 'px';
      name.append(g);
      const c = g.getContext('2d'), img = c.createImageData(GW, GH), d8 = img && img.data;
      if (!d8) { g.remove(); return; }
      const set = (i, r, gg, b) => { const j = i * 4; d8[j] = r; d8[j + 1] = gg; d8[j + 2] = b; d8[j + 3] = 255; };
      const t0 = performance.now(), FR = 33, SH0 = 200, SHN = 18, END = SH0 + SHN * FR + 40;
      let lastKey = '', raf = 0;
      const stop = () => { cancelAnimationFrame(raf); g.remove(); removeEventListener('resize', stop); };
      addEventListener('resize', stop);
      const tick = (now) => {
        const ms = now - t0;
        if (ms >= END || !g.isConnected) { stop(); return; }
        const rings = ms < 420 ? 2 : ms < 560 ? 1 : 0;
        const sf = ms < SH0 ? -1 : Math.floor((ms - SH0) / FR), pos = sf < 0 ? -99 : sf / (SHN - 1) * (GW + GH * .6) - GH * .6;
        const key = rings + ':' + sf;
        if (key !== lastKey) {
          lastKey = key; d8.fill(0);
          for (let i = 0; i < ring.length; i++) {
            const r = ring[i];
            if (r && r <= rings) { if (r === 1) set(i, 255, 244, 230); else set(i, 255, 233, 176); }
            else if (dark[i] && sf >= 0) {
              const x = i % GW, y = (i / GW) | 0, k = x + y * .6 - pos - GH * .6;   // a slanted band running left to right
              if (k >= 0 && k < 3) set(i, 168, 90, 74); else if (k >= 3 && k < 5) set(i, 106, 51, 40);
            }
          }
          c.putImageData(img, 0, 0);
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    const glowSafe = () => { try { glowName(); } catch (e) { name.querySelectorAll('.fx03-glow').forEach((g) => g.remove()); } };
    glowSafe();

    const arrived = () => {
      if (!repeat && !pointsGone) { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }
      if (repeat) Object.values(spots).sort((a, b) => (parseFloat(a.style.left) || 0) - (parseFloat(b.style.left) || 0)).forEach((d, i) => setTimeout(() => hello(d), 140 + i * 180));
    };
    if (root.classList.contains('arrive')) addEventListener('fx03:arrived', arrived, { once: true }); else arrived();
  })();

  /* fx-05: the Projects room, made by hand. A pixel frame drawn in code (wood lit from the upper left, brass
     corner plates), a tide of light in its bottom rail that follows the video, a glint that runs along the top
     when the project changes, a dithered seam where one project slides over the next, the arrows' push, and the
     chosen project's icon bobbing in its little frame. All of it stops with motion paused, a hidden tab or a
     closed room; with motion paused the frame is drawn once and nothing else runs. */
  (() => {
    const room5 = document.getElementById('projects');
    if (!room5 || !deck || !screen) return;
    const W5 = ['#2b1514', '#4a241d', '#6a3328', '#8a4a2e', '#b8693a', '#d9a066', '#ffcf8a'];   // wood, shadow to light
    const B5 = ['#2b1514', '#4a2e1a', '#7a5224', '#b88a34', '#e8c060', '#ffe9b0'];              // brass
    const M5 = 6, P5 = 2;   // art px from the canvas edge to the picture; art px to CSS px
    // the frame, in art px: rails 4 px wide around the picture, 8x8 brass plates over the corners
    function frame5(c, W, H, rail) {
      let s = 7;
      const r = () => ((s = Math.imul(s ^ (s >>> 13), 1274126177) + 0x6d2b79f5 >>> 0) / 4294967296);
      const px = (x, y, f) => { c.fillStyle = f; c.fillRect(x, y, 1, 1); };
      c.clearRect(0, 0, W, H);
      // each rail: colour by depth b (0 outside .. 3 next to the picture); grain streaks one shade darker
      const side = (len, at, cols, grain, hi) => {
        let run = 0, gap = 4 + r() * 10, hgap = 10 + r() * 24;
        for (let i = 0; i < len; i++) {
          if (run <= 0 && --gap <= 0) { run = 3 + (r() * 9 | 0); gap = 6 + r() * 18; }
          for (let b = 0; b < 4; b++) {
            let f = cols[b];
            if (b === 2 && run > 0) f = grain;
            if (b === 1 && hi && --hgap <= 0) { f = cols[2]; if (hgap < -1) hgap = 12 + r() * 30; }   // the lit edge breaks now and then
            at(i, b, f);
          }
          run--;
        }
      };
      const L = W - 4, T = H - 4;
      side(L, (i, b, f) => px(2 + i, 2 + b, f), [W5[3], W5[6], W5[5], W5[0]], W5[4], true);                  // top, lit
      side(T, (i, b, f) => px(2 + b, 2 + i, f), [W5[3], W5[5], W5[4], W5[0]], W5[3], false);                 // left
      side(T, (i, b, f) => px(W - 3 - b, 2 + i, f), [W5[0], W5[4], W5[3], W5[0]], W5[2], false);             // right, in shadow
      if (rail) side(L, (i, b, f) => px(2 + i, H - 3 - b, f), [W5[0], W5[1], W5[0], W5[0]], W5[0], false);    // bottom: a dark rail the tide runs in
      else side(L, (i, b, f) => px(2 + i, H - 3 - b, f), [W5[0], W5[3], W5[2], W5[0]], W5[1], false);
      // a knot or two on the lit rails
      for (let k = 0; k < 3; k++) { const x = 14 + (r() * (W - 28) | 0); px(x, 4, W5[3]); px(x + 1, 4, W5[4]); px(x, 3, W5[5]); }
      // brass plates: notched, lit from the upper left, a rivet in the middle
      for (const [ox, oy] of [[0, 0], [W - 8, 0], [0, H - 8], [W - 8, H - 8]]) {
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          if ((x === 0 || x === 7) && (y === 0 || y === 7)) continue;
          let f = x + y < 5 ? B5[4] : x + y < 10 ? B5[3] : B5[2];
          if (y === 0 || x === 0) f = B5[3];
          if (y === 7 || x === 7) f = B5[1];
          px(ox + x, oy + y, f);
        }
        px(ox + 1, oy + 1, B5[5]); px(ox + 2, oy + 1, B5[4]); px(ox + 1, oy + 2, B5[4]);
        px(ox + 3, oy + 3, B5[5]); px(ox + 4, oy + 3, B5[2]); px(ox + 3, oy + 4, B5[2]); px(ox + 4, oy + 4, B5[0]);
      }
    }

    const cv5 = document.createElement('canvas');
    cv5.className = 'fx5frame'; cv5.setAttribute('aria-hidden', 'true');
    deck.append(cv5); deck.classList.add('fx5');
    const c5 = cv5.getContext('2d');
    const base5 = document.createElement('canvas'), b5 = base5.getContext('2d');
    let W = 0, H = 0, tide = -1, glint = null;
    function build5() {
      const w = deck.clientWidth, h = deck.clientHeight;
      if (!w || !h) return;
      const nw = Math.ceil(w / P5) + 2 * M5, nh = Math.ceil(h / P5) + 2 * M5;
      if (nw === W && nh === H) return;
      W = nw; H = nh;
      base5.width = cv5.width = W; base5.height = cv5.height = H;
      cv5.style.width = W * P5 + 'px'; cv5.style.height = H * P5 + 'px';
      frame5(b5, W, H, !still);
      c5.clearRect(0, 0, W, H); c5.drawImage(base5, 0, 0);
      tide = -1;
    }
    // the tide: the video's place in its loop, one art pixel at a time, in the bottom rail
    function tide5() {
      const v = screen.querySelector('.slide:not(.out) video');
      const len = W - 20, n = v && v.duration > 0 ? Math.round(Math.min(1, v.currentTime / v.duration) * len) : 0;
      if (n === tide) return;
      tide = n;
      const y = H - 5;
      c5.clearRect(10, y, len, 2); c5.drawImage(base5, 10, y, len, 2, 10, y, len, 2);
      if (!n) return;
      c5.fillStyle = '#ffab3f'; c5.fillRect(10, y, n, 1);
      c5.fillStyle = '#ffd36b'; c5.fillRect(10, y + 1, n, 1);
      c5.fillStyle = '#ffe9b0'; c5.fillRect(9 + n, y, 1, 2);
    }
    // the glint: a short bright run along the top rail, then a twinkle on the far plate
    function glint5(now) {
      const t = (now - glint) / 420;
      c5.clearRect(0, 0, W, 9); c5.drawImage(base5, 0, 0, W, 9, 0, 0, W, 9);
      if (t >= 1.6) { glint = null; return; }
      if (t < 1) {
        const e = 1 - Math.pow(1 - t, 3), x = Math.round(11 + e * (W - 25));
        c5.fillStyle = '#ffe9b0'; c5.fillRect(x - 3, 3, 8, 1); c5.fillRect(x - 1, 4, 4, 1);
        c5.fillStyle = '#fff4e6'; c5.fillRect(x, 3, 2, 1);
      } else {
        const k = t < 1.2 ? 1 : t < 1.4 ? 2 : 1, cx = W - 5, cy = 3;
        c5.fillStyle = '#fff4e6'; c5.fillRect(cx, cy, 1, 1);
        c5.fillStyle = '#ffe9b0';
        for (let d = 1; d <= k; d++) { c5.fillRect(cx - d, cy, 1, 1); c5.fillRect(cx + d, cy, 1, 1); c5.fillRect(cx, cy - d, 1, 1); c5.fillRect(cx, cy + d, 1, 1); }
      }
    }

    // the chosen project's icon: a small hop when it is picked, then a slow 1-px bob
    const bob5 = new Map();
    function bobFrames(i) {
      if (bob5.has(i)) return bob5.get(i);
      const p = projects[i], fr = [0, -1, -2].map((dy) => {
        const cv = tileFor({ name: p.name });
        if (has(p.icon)) { const ic = Sprites.make(p.icon); cv.getContext('2d').drawImage(ic, (TS - ic.width) >> 1, ((TS - ic.height) >> 1) + dy); }
        return cv;
      });
      bob5.set(i, fr); return fr;
    }
    let onAt = -1, onT = 0, onF = -1;
    function chipPaint(i, f) {
      const ch = chips[i], cv = ch && ch.querySelector('canvas');
      if (!cv) return;
      const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bobFrames(i)[f], 0, 0);
    }
    function chip5(now) {
      if (at !== onAt) { if (onAt >= 0 && onF > 0) chipPaint(onAt, 0); onAt = at; onT = now; onF = -1; }
      if (onAt < 0 || !chips[onAt]) return;
      const t = now - onT;
      // hop: up 1, up 2 (held at the top), up 1, down; then rest 1000 ms and up 1 for 450 ms, over and over
      const f = t < 70 ? 1 : t < 190 ? 2 : t < 260 ? 1 : ((t - 260) % 1450) < 1000 ? 0 : 1;
      if (f !== onF) { onF = f; chipPaint(onAt, f); }
    }

    // the arrows push their glyph one way when pressed (by click or by arrow key)
    const push5 = (b) => { if (!b || still) return; b.classList.remove('fx5go'); void b.offsetWidth; b.classList.add('fx5go'); };
    const nextB = document.getElementById('nextP'), prevB = document.getElementById('prevP');
    [nextB, prevB].forEach((b) => b && b.addEventListener('animationend', () => b.classList.remove('fx5go')));
    nextB && nextB.addEventListener('click', () => push5(nextB));
    prevB && prevB.addEventListener('click', () => push5(prevB));
    addEventListener('keydown', (e) => {
      if (current !== room5 || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') push5(nextB); else if (e.key === 'ArrowLeft') push5(prevB);
    });

    // the seam: while one project slides over the next, their meeting edges dissolve in a pixel dither
    const BY = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
      3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
    const ramp5 = (flip) => {
      let d = '';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 32; x++) if (BY[y * 8 + (x & 7)] / 64 < (x + .5) / 32) d += `M${flip ? 31 - x : x} ${y}h1v1h-1z`;
      return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='64' height='16' viewBox='0 0 32 8' shape-rendering='crispEdges'><path d='${d}'/></svg>`)}")`;
    };
    if (!still) { screen.style.setProperty('--fx5L', ramp5(false)); screen.style.setProperty('--fx5R', ramp5(true)); }
    new MutationObserver((ms) => {
      let swapped = false;
      for (const m of ms) for (const n of m.addedNodes) {
        if (!n.classList || !n.classList.contains('slide')) continue;
        const from = parseFloat(n.style.getPropertyValue('--from')) || 0;
        if (!from || still) continue;
        swapped = true;
        n.classList.add(from > 0 ? 'fx5L' : 'fx5R');
        setTimeout(() => n.classList.remove('fx5L', 'fx5R'), 380);
      }
      if (!swapped) return;
      screen.querySelectorAll('.slide.out:not(.fx5o)').forEach((o) => {
        const to = parseFloat(o.style.getPropertyValue('--to')) || 0;
        o.classList.add('fx5o', to < 0 ? 'fx5R' : 'fx5L');
      });
      glint = performance.now(); tide = -1;
      wake5();
    }).observe(screen, { childList: true });

    // one small loop for all of it, only while the room is open, the tab is showing and motion is on
    let raf5 = 0, last5 = 0;
    const live5 = () => !still && current === room5 && !document.hidden;
    function tick5(now) {
      raf5 = 0;
      if (!live5()) return;
      if (now - last5 >= 30) {
        last5 = now;
        if (W) { if (glint !== null) glint5(now); tide5(); }
        chip5(now);
      }
      raf5 = requestAnimationFrame(tick5);
    }
    function wake5() { if (!raf5 && live5()) raf5 = requestAnimationFrame(tick5); }
    new MutationObserver(() => { build5(); wake5(); }).observe(room5, { attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener('visibilitychange', wake5);
    if (window.ResizeObserver) new ResizeObserver(() => build5()).observe(deck);
    build5(); wake5();
  })();

  /* fx-06b: About, top right. A patch of wet sand under the dusk sea. An unseen finger writes "draw here" and a
     smiley; draw in it with a finger or the mouse. "draw here" stays about 3.5 seconds, a wave washes it smooth and leaves a
     small shell behind, and the sand stays blank until it's written again, every 10 seconds. One art pixel
     is 2 CSS px; rAF only while About is open and the tab is visible; still mode keeps the sand still and clears without a wave. */
  (() => {
    const room = document.getElementById('about'), cv = room && room.querySelector('canvas.sand');
    if (!cv || !cv.getContext) return;
    const x = cv.getContext('2d');
    const still = () => document.documentElement.classList.contains('still') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const PX = 2;
    const SEA = ['#4a2550', '#43234b', '#3c2146', '#351f41', '#2f1c3c'];
    let W = 0, H = 0, shore = 0, groove = null, grain = null, wet = null, shells = [], raf = 0, last = 0;
    const SHOW = 3500;   // how long "draw here" stays once written
    let nextCycle = 0;
    let wave = null, washAt = 0, drawing = false, lastP = null, user = false, auto = null, nextAuto = 0, shapeI = 0, dirty = true;
    const h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    function size() {
      const w = Math.max(40, Math.round(cv.clientWidth / PX)), h = Math.max(40, Math.round(cv.clientHeight / PX));
      if (w === W && h === H) return;
      W = w; H = h; cv.width = W; cv.height = H;
      shore = Math.max(8, Math.round(H * .2));
      groove = new Uint8Array(W * H); wet = new Float32Array(H); grain = new Uint8Array(W * H);
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const r = h2(xx, yy); grain[yy * W + xx] = r < .07 ? 1 : r > .94 ? 2 : 0; }
      shells = []; auto = null; nextAuto = performance.now() + 500; dirty = true;
    }
    const lerp = (a, b, t) => a + (b - a) * t;
    const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const SAND0 = hex('#a8684a'), SAND1 = hex('#c98b5f'), DARK = hex('#8e5439');
    const rgb = (a) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
    const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const px = (xx, yy, c, w = 1, h = 1) => { x.fillStyle = c; x.fillRect(xx, yy, w, h); };
    const inSand = (xx, yy) => xx >= 3 && xx < W - 3 && yy >= shore + 3 && yy < H - 3;
    function carve(xx, yy) { xx |= 0; yy |= 0; for (const d of [0, 1]) if (inSand(xx + d, yy)) { groove[yy * W + xx + d] = 1; dirty = true; } }   // a finger is two pixels wide
    function line(a, b) {
      let x0 = Math.round(a[0]), y0 = Math.round(a[1]); const x1 = Math.round(b[0]), y1 = Math.round(b[1]);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (let k = 0; k < 400; k++) { carve(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    }
    /* little things the unseen finger writes, in a unit box (strokes of points) */
    const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
    const SHAPES = [
      { w: .62, s: [[[0, 0], [0, 1]], [[0, .62], ...arc(.17, .66, .17, .16, Math.PI, Math.PI * 2, 6), [.34, 1]], [[.56, .42], [.56, 1]], [[.56, .18], [.57, .2]]] },
      { w: 1.1, s: [[[.55, .32], ...arc(.32, .3, .23, .22, 0, -Math.PI, 8), [.1, .45], [.55, 1]], [[.55, .32], ...arc(.78, .3, .23, .22, Math.PI, Math.PI * 2, 8), [1, .45], [.55, 1]]] },
      { w: 1, s: [arc(.5, .5, .5, .5, 0, Math.PI * 2, 18), [[.33, .35], [.34, .37]], [[.66, .35], [.67, .37]], arc(.5, .52, .27, .24, .3, Math.PI - .3, 7)] },
      { w: 1.5, s: [[[.05, .5], ...arc(.45, .5, .4, .34, Math.PI, Math.PI * 2, 7), ...arc(.45, .5, .4, .34, 0, Math.PI, 7)], [[.82, .3], [1, .18], [1, .82], [.82, .7]], [[.22, .42], [.23, .44]]] },
    ];
    /* "I'm Alen" in a plain hand: each glyph's strokes in units of the letter height, then laid out left to right */
    const P = Math.PI, GL = {
      I: { w: .3, s: [[[0, 0], [.3, 0]], [[.15, 0], [.15, 1]], [[0, 1], [.3, 1]]] },
      q: { w: .08, s: [[[.08, 0], [.02, .26]]] },
      m: { w: .54, s: [[[0, .42], [0, 1]], [[0, .64], ...arc(.135, .62, .135, .17, P, 2 * P, 5), [.27, 1]], [[.27, .64], ...arc(.405, .62, .135, .17, P, 2 * P, 5), [.54, 1]]] },
      A: { w: .62, s: [[[0, 1], [.31, 0], [.62, 1]], [[.13, .62], [.49, .62]]] },
      l: { w: .14, s: [[[.02, 0], [.02, .86], [.14, 1]]] },
      e: { w: .44, s: [[[.02, .72], [.43, .72], ...arc(.22, .72, .21, .26, 0, -2 * P + .75, 12)]] },
      n: { w: .36, s: [[[0, .42], [0, 1]], [[0, .64], ...arc(.18, .62, .18, .17, P, 2 * P, 6), [.36, 1]]] },
      a: { w: .4, s: [arc(.19, .72, .19, .28, 0, 2 * P, 12), [[.38, .44], [.38, 1]]] },
      d: { w: .4, s: [arc(.19, .72, .19, .28, 0, 2 * P, 12), [[.38, 0], [.38, 1]]] },
      r: { w: .3, s: [[[0, .42], [0, 1]], [[0, .68], ...arc(.2, .66, .2, .2, P, 1.65 * P, 4)]] },
      w: { w: .56, s: [[[0, .42], [.13, 1], [.28, .58], [.43, 1], [.56, .42]]] },
      h: { w: .36, s: [[[0, 0], [0, 1]], [[0, .64], ...arc(.18, .62, .18, .17, P, 2 * P, 6), [.36, 1]]] },
      S: { w: 1, s: [arc(.5, .5, .5, .5, -P / 2, 1.5 * P, 18), [[.33, .34], [.34, .37]], [[.66, .34], [.67, .37]], arc(.5, .52, .27, .24, .3, P - .3, 7)] },
    };
    /* "draw here" and a smiley, on one line for a wide strip or two lines for a squarer patch */
    function words(lines, hfrac) {
      const rows = lines.map((t) => { const s = []; let cx = 0; for (const ch of t) { if (ch === ' ') { cx += .3; continue; } const g = GL[ch]; for (const st of g.s) s.push(st.map((p) => [cx + p[0], p[1]])); cx += g.w + .14; } return { s, w: cx - .14 }; });
      const wMax = Math.max(...rows.map((r) => r.w)), hAll = rows.length + (rows.length - 1) * .35, out = [];
      rows.forEach((r, i) => { const dx = (wMax - r.w) / 2, dy = i * 1.35; for (const st of r.s) out.push(st.map((p) => [(p[0] + dx) / wMax, (p[1] + dy) / hAll])); });
      return { w: wMax / hAll, s: out, fast: 3, cycle: 10000, name: true, hfrac };
    }
    const PROMPT_1 = words(['draw here S'], .46), PROMPT_2 = words(['draw here', 'S'], .8);
    const prompt = () => (W / Math.max(1, H - shore) > 2.2 ? PROMPT_1 : PROMPT_2);
    const NAME = (() => {
      const s = []; let cx = 0;
      for (const ch of "Iqm Alen") {
        if (ch === ' ') { cx += .3; continue; }
        const g = GL[ch]; for (const st of g.s) s.push(st.map((p) => [cx + p[0], p[1]])); cx += g.w + .14;
      }
      cx -= .14;
      return { w: cx, s: s.map((st) => st.map((p) => [p[0] / cx, p[1]])), hold: 5000, fast: 2, name: true };
    })();
    function startAuto(now, shape) {
      const sh = shape || prompt();
      let sh_h = Math.min(H - shore - 8, Math.round((H - shore) * (sh.hfrac || (sh.name ? .42 : .5))));
      const room_w = W - (sh.name ? 26 : 14); if (sh.w * sh_h > room_w) sh_h = Math.floor(room_w / sh.w);
      const sh_w = sh.w * sh_h;
      const ox = sh.name ? Math.round((W - sh_w) / 2) : Math.round(3 + (W - 6 - sh_w) * (.3 + .4 * h2(shapeI, 3)));
      const oy = Math.round(shore + 3 + (H - shore - 6 - sh_h) * .5);
      const segs = []; let len = 0;
      for (const st of sh.s) for (let i = 0; i < st.length; i++) {
        const p = [ox + st[i][0] * sh_w, oy + st[i][1] * sh_h];
        if (i) { const q = segs[segs.length - 1].b; const l = Math.hypot(p[0] - q[0], p[1] - q[1]); segs.push({ a: q, b: p, l, from: len }); len += l; }
        else segs.push({ a: p, b: p, l: 0, from: len, jump: true });
      }
      auto = { segs, len, done: 0, t0: now, hold: sh.hold || 3000, fast: sh.fast || 1, cycle: sh.cycle || 0 };
    }
    function stepAuto(now) {
      const want = Math.min(auto.len, (now - auto.t0) * .06 * auto.fast * Math.max(1, H / 70));
      for (const s of auto.segs) {
        if (s.from > want) break;
        const t = s.l ? Math.min(1, (want - s.from) / s.l) : 1;
        line(s.a, [lerp(s.a[0], s.b[0], t), lerp(s.a[1], s.b[1], t)]);
      }
      if (want >= auto.len) { washAt = auto.cycle ? now + SHOW : now + auto.hold; nextCycle = auto.cycle ? auto.t0 + auto.cycle : 0; auto = null; }   // "draw here" stays 3.5 s, then blank sand until the next 10-second mark
    }
    function startWave(now) {
      if (still()) { groove.fill(0); dropShell(); startAuto(0); auto.t0 = -1e9; stepAuto(0); washAt = 0; dirty = true; return; }
      wave = { t0: now, reach: H - 3 };
    }
    function dropShell() {
      if (shells.length > 2) shells.shift();
      const k = shells.length + Math.floor(h2(performance.now() % 997, 7) * 9);
      shells.push({ x: Math.round(8 + (W - 18) * h2(k, 1)), y: Math.round(shore + 8 + (H - shore - 16) * h2(k, 2)), kind: k % 3 });
    }
    const SHELL = [
      ['.www.', 'wpwpw', 'wpwpw', '.ddd.'],
      ['..o..', '.ooo.', 'ooooo', '.o.o.'],
      ['.cc..', 'cwwc.', '.cwcc', '..dd.'],
    ];
    const SC = { w: '#f4dcc8', p: '#e8a39a', d: '#b8705a', o: '#f0a050', c: '#e9d2b8' };
    function render(now) {
      x.clearRect(0, 0, W, H);
      /* sea, with a soft lap at the shore line */
      const lap = still() ? 0 : Math.round(Math.sin(now / 900) * 1.2);
      const edge = shore + lap;
      for (let yy = 0; yy < edge; yy++) px(0, yy, SEA[Math.min(SEA.length - 1, Math.floor(yy / Math.max(1, edge / SEA.length)))], W, 1);
      if (!still()) for (let k = 0; k < W / 9; k++) { const gx = Math.floor(h2(k, 9) * W), gy = Math.floor(h2(k, 4) * (edge - 2)); if (((now / 260 + k * 3) | 0) % 5 === 0) px(gx, gy, '#c8708a'); }
      /* sand: darker and wetter near the water, a little grain */
      for (let yy = edge; yy < H; yy++) {
        const t = Math.min(1, (yy - edge) / Math.max(1, H - edge) * 1.4);
        let c = mix(SAND0, SAND1, t);
        if (wet[yy] > 0) c = mix(c, DARK, Math.min(1, wet[yy]));
        px(0, yy, rgb(c), W, 1);
        for (let xx = 0; xx < W; xx++) { const g = grain[yy * W + xx]; if (g) px(xx, yy, g === 1 ? rgb(mix(c, DARK, .45)) : rgb(mix(c, [240, 196, 150], .35))); }
      }
      /* foam where water meets sand */
      for (let xx = 0; xx < W; xx++) { const fy = edge + (h2(xx >> 1, 5) > .6 ? 1 : 0); px(xx, fy - 1, '#d9b8c0'); if ((xx + (now / 400 | 0)) % 3) px(xx, fy, '#f3e2d6'); }
      /* shells left by earlier waves */
      for (const s of shells) { px(s.x + 1, s.y + 4, '#8e5439', 4, 1); SHELL[s.kind].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') px(s.x + i, s.y + j, SC[r[i]]); }); }
      /* the writing: a groove with a dark floor, shadow above and a lit lip below */
      for (let yy = shore; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
        if (!groove[yy * W + xx]) continue;
        px(xx, yy, '#6a3a2a');
        if (!groove[(yy - 1) * W + xx]) px(xx, yy - 1, '#8a5238');
        if (yy + 1 < H && !groove[(yy + 1) * W + xx]) px(xx, yy + 1, '#e9b88e');
      }
      /* the wave: water runs up the sand, foam at its front, then slides back */
      if (wave) {
        const T = now - wave.t0, IN = 900, OUT = 1100;
        const f = T < IN ? 1 - Math.pow(1 - T / IN, 2) : Math.max(0, 1 - (T - IN) / OUT);
        const front = Math.round(shore + (wave.reach - shore) * f);
        for (let xx = 0; xx < W; xx++) {
          const fy = front + Math.round(Math.sin(xx * .35 + T / 120) * 1.5);
          if (fy > shore) {
            x.globalAlpha = .5; px(xx, shore, '#55346a', 1, Math.max(0, fy - shore - 2)); x.globalAlpha = 1;   // see-through water
            for (let yy = shore; yy < fy - 3; yy += 2) if (h2(xx, yy + (T / 90 | 0)) > .975) px(xx, yy, '#c89ab4');
            if (fy - 4 > shore) px(xx, fy - 4, '#9a6a90');
            px(xx, fy - 2, '#d9b8c0'); px(xx, fy - 1, '#f6e8dc');
            if (T < IN) for (let yy = shore; yy < Math.min(H, fy); yy++) groove[yy * W + xx] = 0;
          }
        }
        if (T < IN) for (let yy = shore; yy < Math.min(H, front); yy++) wet[yy] = 1;
        if (T >= IN + OUT) { wave = null; dropShell(); nextAuto = !user && nextCycle > now + 600 ? nextCycle : now + 600; nextCycle = 0; user = false; }
      }
      /* the frame: ink, gold rim, ink */
      x.fillStyle = '#1e0e14'; x.fillRect(0, 0, W, 1); x.fillRect(0, H - 1, W, 1); x.fillRect(0, 0, 1, H); x.fillRect(W - 1, 0, 1, H);
      x.fillStyle = '#d9a066'; x.fillRect(1, 1, W - 2, 1); x.fillRect(1, H - 2, W - 2, 1); x.fillRect(1, 1, 1, H - 2); x.fillRect(W - 2, 1, 1, H - 2);
      x.fillStyle = '#3a1c1f'; x.fillRect(2, 2, W - 4, 1); x.fillRect(2, 2, 1, H - 4);
      x.clearRect(0, 0, 1, 1); x.clearRect(W - 1, 0, 1, 1); x.clearRect(0, H - 1, 1, 1); x.clearRect(W - 1, H - 1, 1, 1);
      dirty = false;
    }
    function tick(now) {
      raf = 0;
      if (!room.classList.contains('open') || document.hidden) return;
      size();
      const dt = Math.min(100, now - last); last = now;
      for (let yy = 0; yy < H; yy++) if (wet[yy] > 0 && !(wave)) wet[yy] = Math.max(0, wet[yy] - dt / 2600);
      if (!still()) {
        if (auto) stepAuto(now);
        else if (!wave && !drawing && washAt && now >= washAt) { washAt = 0; startWave(now); }
        else if (!wave && !drawing && !washAt && nextAuto && now >= nextAuto && !groove.some((v) => v)) { nextAuto = 0; startAuto(now); }
      } else if (washAt && now >= washAt && !drawing) { washAt = 0; startWave(now); }
      if (still() && !drawing && !washAt && !dirty) return;   // still: draw only when something changed
      render(now);
      raf = requestAnimationFrame(tick);
    }
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const t = performance.now();   // someone draws: their drawing gets 10 seconds, then a wave takes it
      if (auto) { auto.t0 = -1e9; stepAuto(t); }   // finish "draw here" at once rather than leave it half written
      e.preventDefault(); drawing = true; nextCycle = 0; if (!user || !washAt) washAt = t + 10000; user = true; auto = null; nextAuto = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      lastP = at(e); carve(lastP[0], lastP[1]); run();
    });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = at(e); line(lastP, p); lastP = p; });
    const up = () => { if (!drawing) return; drawing = false; washAt = Math.max(washAt, performance.now() + 1500); run(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    new MutationObserver(() => {   // every time About opens: smooth sand, "draw here" and a smiley are written, and a wave clears the sand every 10 seconds
      if (!room.classList.contains('open')) return;
      size(); groove.fill(0); wave = null; drawing = false; user = false; washAt = 0; nextAuto = 0; shapeI = 1; dirty = true;
      startAuto(performance.now() + 450);
      if (still()) { auto.t0 = -1e9; stepAuto(0); washAt = 0; }
      run();
    })
      .observe(room, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && room.classList.contains('open')) run(); });
    window.addEventListener('resize', () => { if (room.classList.contains('open')) { size(); run(); } });
  })();

  /* fx-06: About, top half. A skill's frames run faster while it is hovered, focused or tapped,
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
    room.querySelectorAll('.skills li, .langs li').forEach((li) => {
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

/* fx-07: Off the clock comes alive. Each hobby picture answers a point or a tap with its own small act
   (a lift with sweat and dust, a moth rising out of the book, a paper plane over the map, characters typed
   up off the laptop, a pin dropped on the flags, a coin flipped off the stack), and a right flag gets a hop
   and a puff of paper confetti (a wrong one a small shake). Art pixels at 2 CSS px from the shared palette,
   stepped timing, rAF only while something moves, and nothing at all in still mode or with reduced motion. */
(() => {
  const H = document.documentElement;
  const calm = () => H.classList.contains('still') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const P = 2, STEP = 50;   // CSS px per art pixel; ms per drawn step, so motion reads as frames, not a smear
  // a little map: rows of characters, each character a colour (or '.' for nothing)
  const map = (c, x, y, rows, pal) => { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const k = pal[rows[j][i]]; if (k) { c.fillStyle = k; c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } } };
  const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const plus = (c, x, y, col, big) => { px(c, x, y, col); if (big) { px(c, x - 1, y, col); px(c, x + 1, y, col); px(c, x, y - 1, col); px(c, x, y + 1, col); } };
  const live = new Set(); let raf = 0;
  function loop(now) {
    raf = 0;
    for (const a of live) {
      const t = now - a.t0, s = Math.floor(t / STEP);
      if (calm() || t > a.len) { a.c.clearRect(0, 0, a.cv.width, a.cv.height); live.delete(a); if (a.end) a.end(); continue; }
      if (s === a.s) continue;
      a.s = s; a.c.clearRect(0, 0, a.cv.width, a.cv.height); a.draw(a.c, s * STEP, a);
    }
    if (live.size) raf = requestAnimationFrame(loop);
  }
  function play(a) { a.c = a.cv.getContext('2d'); a.t0 = performance.now(); a.s = -1; live.add(a); if (!raf) raf = requestAnimationFrame(loop); }
  addEventListener('visibilitychange', () => { if (document.hidden) for (const a of live) a.t0 = -1e9; });   // a hidden tab just ends them

  /* ---------- the six acts, drawn into an overlay that reaches 16 art px past the picture on every side ---------- */
  const O = 16;
  const DROP = ['.L.', 'LLB', 'LBB', '.B.'], DROPC = { L: '#eaf4f4', B: '#7d9ed1' };
  const MOTH = [['AA...AA', 'AaABAaA', '.AABAA.', '..aBa..'], ['..A.A..', '..A.A..', '..aBa..', '...B...']];
  const MOTHC = { A: '#f2b06b', a: '#d96a5e', B: '#3a1c1f' };
  const PLANE = ['W......', 'WWW....', '.WWWWWW', '..SSS..', '...S...'], PLANEC = { W: '#fff4e6', S: '#c9b7a6' };
  const GLYPH = { '{': ['.##', '.#.', '#..', '.#.', '.##'], '}': ['##.', '.#.', '..#', '.#.', '##.'], ';': ['...', '.#.', '...', '.#.', '#..'],
    '<': ['..#', '.#.', '#..', '.#.', '..#'], '/': ['..#', '..#', '.#.', '#..', '#..'], '>': ['#..', '.#.', '..#', '.#.', '#..'] };
  const TYPED = [['{', '#f58bbd'], ['<', '#7d9ed1'], ['/', '#a8c44e'], ['>', '#7d9ed1'], [';', '#ffd36b'], ['}', '#f58bbd']];
  const PIN = ['.RRR.', 'RhRRd', 'RRRRd', '.ddd.', '..N..', '..N..', '..N..'], PINC = { R: '#c44a3a', h: '#ff8a2a', d: '#8a2a22', N: '#3a1c1f' };
  const ease = (u) => 1 - (1 - u) * (1 - u);
  const ACTS = {
    // the gym: two drops of sweat flick off at the top of the lift, and dust puffs where the bar lands
    barbell: { len: 1100, cls: 'fx7-gym', draw(c, t, a) {
      const w = a.w;
      if (t >= 300 && t < 950) for (const s of [-1, 1]) {
        const u = t - 300, x = O + w / 2 + s * (8 + .035 * u), y = O + 22 - .1 * u + .0002 * u * u;
        map(c, s < 0 ? x - 3 : x, y, DROP, DROPC);
      }
      if (t >= 750 && t < 1050) { const k = Math.floor((t - 750) / 100) + 1, col = k < 3 ? '#c9b7a6' : '#8a7068', y = O + 58;
        for (const s of [-1, 1]) { px(c, O + w / 2 + s * (26 + k * 2), y - (k > 1 ? 1 : 0), col); px(c, O + w / 2 + s * (23 + k * 3), y + 1, col); if (k < 3) px(c, O + w / 2 + s * (29 + k), y - 2, '#8a7068'); } }
      if (t >= 450 && t < 650) plus(c, O + w / 2, O + 14, t < 550 ? '#ffd36b' : '#fff4e6', t < 550);
    } },
    // reading: a little moth climbs out of the open pages, flutters up and is gone
    book: { len: 1500, cls: 'fx7-read', draw(c, t, a) {
      if (t < 200) { plus(c, O + a.w / 2 - 6, O + 14, '#ffe9b0', t >= 100); px(c, O + a.w / 2 + 7, O + 12, '#fff4e6'); return; }
      const u = Math.min(1, (t - 200) / 1200), x = O + a.w / 2 - 3 + Math.sin(u * 9) * 7 * u, y = O + 14 - 28 * ease(u);
      if (u > .88 && Math.floor(t / STEP) % 2) return;   // blinks out at the end
      map(c, x, y, MOTH[Math.floor(t / 100) % 2], MOTHC);
    } },
    // travelling: a paper plane loops up over the map and away, a dotted trail fading behind it
    travel: { len: 1250, cls: 'fx7-trip', draw(c, t, a) {
      const B = (u) => { const v = 1 - u, P0 = [O - 8, O + 46], P1 = [O + 18, O + 66], P2 = [O + 40, O - 6], P3 = [O + a.w + 10, O + 4];
        return [0, 1].map((i) => v * v * v * P0[i] + 3 * v * v * u * P1[i] + 3 * v * u * u * P2[i] + u * u * u * P3[i]); };
      const u = Math.min(1, t / 1100);
      for (let k = 2; k <= 10; k += 2) { const q = u - k * .025; if (q <= 0) continue; const [tx, ty] = B(q); px(c, tx + 1, ty + 3, k <= 4 ? '#fff4e6' : '#c9b7a6'); }
      const [x, y] = B(u); map(c, x, y, PLANE, PLANEC);
    } },
    // coding: a few characters typed straight up off the screen, one after another
    coding: { len: 1300, cls: 'fx7-type', draw(c, t) {
      TYPED.forEach(([g, col], k) => {
        const u = (t - k * 110) / 650; if (u < 0 || u > 1) return;
        if (u > .85 && Math.floor(t / STEP) % 2) return;
        const x = O + 16 + k * 6, y = O + 30 - Math.round(22 * ease(u) / 2) * 2 - (k % 2) * 2;
        map(c, x + 1, y + 1, GLYPH[g], { '#': '#1e0e14' }); map(c, x, y, GLYPH[g], { '#': col });
      });
    } },
    // geography: a pin drops onto the top card, squashes, settles, and a ring spreads round its point
    flags: { len: 1250, cls: 'fx7-geo', draw(c, t) {
      const tipX = O + 24, tipY = O + 44;
      if (t > 1050 && Math.floor(t / STEP) % 2) return;
      let lift = 0;
      if (t < 350) { const u = t / 350; lift = Math.round((1 - u * u) * 46); }
      else if (t >= 450 && t < 600) lift = t < 525 ? 3 : 1;
      const squash = t >= 350 && t < 450;
      if (t >= 350 && t < 650) { const k = Math.floor((t - 350) / 100), rx = 4 + k * 4, ry = 1 + k, col = k ? '#ffd36b' : '#fff4e6';
        for (let i = 0; i < 24; i++) { const g = i / 24 * Math.PI * 2; px(c, tipX + Math.cos(g) * rx, tipY + Math.sin(g) * ry, col); } }
      if (squash) map(c, tipX - 2, tipY - 6, ['RRRRd', 'RhRRd', '.ddd.', '..N..', '..N..', '..N..'].map((r) => r), PINC);
      else map(c, tipX - 2, tipY - 7 - lift, PIN, PINC);
    } },
    // investing: a coin flips up off the stack, spinning, catches the light at the top, and drops back
    chart: { len: 900, cls: 'fx7-coin', draw(c, t) {
      const u = t, x = O + 53 + u * .009, y = O + 44 - .22 * u + .0005 * u * u;
      if (y > O + 46) return;
      const w = [7, 5, 3, 1, 3, 5][Math.floor(t / 70) % 6], rx = w / 2;
      for (let j = 0; j < 7; j++) { const dy = (j + .5 - 3.5) / 3.5, half = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy)));
        for (let i = -half; i < Math.max(1, half); i++) { const edge = w === 1 ? '#7a5224' : i === -half ? '#ffe9b0' : i === Math.max(1, half) - 1 ? '#b88a34' : '#e8c060'; px(c, x + i, y + j, edge); } }
      if (t >= 180 && t < 340) plus(c, x + 4, y - 1, '#fff4e6', t < 260);
    } }
  };

  function arm(li) {
    const cv = li.querySelector('canvas[data-sprite]'), act = cv && ACTS[cv.dataset.sprite];
    if (!act) return;
    let ov = null, busy = false;
    const go = () => {
      if (busy || calm() || !cv.width) return;
      busy = true;
      if (!ov) { ov = document.createElement('canvas'); ov.className = 'fx7-ov'; ov.setAttribute('aria-hidden', 'true'); cv.parentElement.append(ov); }
      const w = cv.width, h = cv.height;
      ov.width = w + 2 * O; ov.height = h + 2 * O;
      ov.style.width = ov.width * P + 'px'; ov.style.height = ov.height * P + 'px';
      ov.style.left = cv.offsetLeft - O * P + 'px'; ov.style.top = cv.offsetTop - O * P + 'px';
      cv.classList.add('fx7-r', act.cls);
      play({ cv: ov, w, h, len: act.len, draw: act.draw, end: () => { cv.classList.remove('fx7-r', act.cls); setTimeout(() => { busy = false; }, 250); } });
    };
    li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(); });
    li.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') go(); });
    const b = li.querySelector('button');
    if (b) b.addEventListener('focus', () => { try { if (b.matches(':focus-visible')) go(); } catch (_) {} });
  }
  const list = document.querySelector('#clock-h + ul.things') || document.querySelector('ul.things[aria-labelledby="clock-h"]');
  if (list) { list.classList.add('fx7'); list.querySelectorAll(':scope > li').forEach(arm); }

  /* ---------- a right flag: a hop and paper confetti; a wrong one: a small shake ---------- */
  const box = document.getElementById('flagGame'), flag = document.getElementById('flagCv');
  if (!box || !flag) return;
  const PAPER = ['#ff8a2a', '#ffd36b', '#f58bbd', '#7d9ed1', '#a8c44e', '#d96a5e', '#5fb8a0'];
  let ov = null;
  const nudge = (cls) => { flag.classList.remove('fx7-hop', 'fx7-shake'); void flag.offsetWidth; flag.classList.add(cls); setTimeout(() => flag.classList.remove(cls), 700); };
  box.addEventListener('fx7:answer', (e) => {
    if (calm()) return;
    const d = e.detail || {};
    if (!d.ok) { nudge('fx7-shake'); return; }
    nudge('fx7-hop');
    if (!ov) { ov = document.createElement('canvas'); ov.className = 'fx7-confetti'; ov.setAttribute('aria-hidden', 'true'); box.append(ov); }
    const W = Math.ceil(box.clientWidth / P) || 260, Ht = Math.ceil(box.clientHeight / P) || 200;
    ov.width = W; ov.height = Ht; ov.style.width = W * P + 'px'; ov.style.height = Ht * P + 'px';
    // the bits start along the top corners of the flag and fall with a little drag, turning as they go
    const fx = (flag.offsetLeft + flag.offsetWidth / 2) / P, fy = flag.offsetTop / P, fw = flag.offsetWidth / P;
    let st = (Date.now() % 9973) + 1; const r = () => ((st = (st * 16807) % 2147483647) / 2147483647);
    const n = d.perfect ? 64 : 26, bits = [];
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, a = -Math.PI / 2 + s * (.35 + r() * .9);
      bits.push({ x: fx + s * fw * (.3 + r() * .25), y: fy + r() * 4, vx: Math.cos(a) * (.05 + r() * .06), vy: Math.sin(a) * (.09 + r() * .07), col: PAPER[i % PAPER.length], ph: (r() * 4) | 0, life: 900 + r() * 500 });
    }
    const stars = d.perfect ? Array.from({ length: 7 }, () => [fx + (r() - .5) * (fw + 40), fy - 6 + r() * 40, (r() * 6) | 0]) : [];
    play({ cv: ov, len: d.perfect ? 1900 : 1450, draw(c, t) {
      for (const b of bits) {
        if (t > b.life) continue;
        const x = b.x + b.vx * t * (1 - t / 4000), y = b.y + b.vy * t + .00011 * t * t, k = (Math.floor(t / 100) + b.ph) % 4;
        if (t > b.life - 150 && Math.floor(t / STEP) % 2) continue;
        px(c, x, y, b.col, k === 1 ? 1 : 2, k === 1 ? 2 : k === 3 ? 2 : 1);
      }
      for (const [sx, sy, o] of stars) { const k = (Math.floor(t / 120) + o) % 6; if (k < 3) plus(c, sx, sy, k === 1 ? '#fff4e6' : '#ffd36b', k === 1); }
    } });
  });
})();

/* fx-08: the Say hi room. Copying the address thumps a postage stamp onto the note and throws a small
   handful of pixel confetti from the Copy button (one short rAF burst, then the canvas goes away).
   In still mode or with reduced motion the stamp just appears, and there is no confetti. */
(() => {
  const copy = document.getElementById('copy'), note = document.getElementById('note');
  if (!copy || !note) return;
  const calm = () => document.documentElement.classList.contains('still') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const COLS = ['#ffe9b0', '#ffcf8a', '#f2b06b', '#e98a6a', '#d96a5e', '#5fb8a0', '#7d9ed1', '#fff4e6'];
  const W = 180, H = 110;                 // art pixels; each is 2 CSS px, like every sprite
  let cv = null, ctx = null, raf = 0, bits = [], last = 0;
  function stamp() {
    note.classList.remove('stamped');
    void note.offsetWidth;                 // restart the thump on every copy
    note.classList.add('stamped');
  }
  function burst() {
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'fxconfetti'; cv.width = W; cv.height = H;
      cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); ctx = cv.getContext('2d');
    }
    const r = copy.getBoundingClientRect();
    cv.style.left = Math.round(r.left + r.width / 2 - W) + 'px';
    cv.style.top = Math.round(r.top + r.height / 2 - H * 1.4) + 'px';
    cv.hidden = false;
    bits = Array.from({ length: 22 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - .5) * 1.6, v = 1.4 + Math.random() * 1.3;
      return { x: W / 2 + (Math.random() - .5) * 10, y: H * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .4,
        s: i % 5 ? 1 : 2, c: COLS[i % COLS.length], life: 34 + (Math.random() * 18 | 0), spin: i % 3 === 0 };
    });
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    const k = Math.min(3, (now - last) / 16.7); last = now;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const b of bits) {
      if ((b.life -= k) <= 0) continue;
      alive++;
      b.vy += .09 * k; b.vx *= Math.pow(.985, k); b.x += b.vx * k; b.y += b.vy * k;
      const x = Math.round(b.x), y = Math.round(b.y), s = b.life < 8 ? 1 : b.s;
      ctx.fillStyle = b.c;
      if (b.spin && b.life >= 8) { if ((b.life | 0) % 6 < 3) ctx.fillRect(x, y, 2, 1); else ctx.fillRect(x, y, 1, 2); }   // a paper scrap turning over
      else ctx.fillRect(x, y, s, s);
    }
    if (alive && !document.hidden) raf = requestAnimationFrame(tick);
    else { raf = 0; ctx.clearRect(0, 0, W, H); cv.hidden = true; }
  }
  copy.addEventListener('fx-copied', (e) => {
    if (!e.detail) return;
    stamp();
    if (!calm()) burst();
  });
  // nothing keeps drawing behind a closed room or a hidden tab
  addEventListener('hashchange', () => { if (raf) { cancelAnimationFrame(raf); raf = 0; if (cv) cv.hidden = true; } });
})();
