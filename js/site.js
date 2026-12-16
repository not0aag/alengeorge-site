/* Everything over and below the scene: the pointers at the doors, project icons
   that open into a short note with a live sketch, the flag game, and the little details. */
(() => {
  // motion stops only when the visitor presses the pause button in the header (html.still)
  const still = document.documentElement.classList.contains('still');
  const reduced = still;
  const $ = (s) => document.querySelector(s);
  try { console.log('%cHi there, curious one.%c\nYou found the back room. Every pixel here was drawn for this beach. Say hi: hello@alengeorge.me', 'font: 16px Galmuri7, monospace; color: #ff8a2a', 'font: 13px monospace; color: inherit'); } catch (_) {}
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
  const BADGE = '<span class="btn code soon" aria-disabled="true"><canvas data-sprite="codeicon" aria-hidden="true"></canvas>Code coming soon</span>';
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
    const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'video'; l.href = `vid/${p.demo}.mp4`; document.head.append(l);
  }
  function slideFor(i) {
    const p = projects[i], el = document.createElement('div');
    el.className = 'slide';
    if (p.demo) {
      el.innerHTML = `<video muted loop playsinline ${still ? 'preload="metadata"' : 'autoplay preload="auto"'} poster="vid/${p.demo}.png" aria-label="${esc('A short video of ' + (p.title || p.name))}"><source src="vid/${p.demo}.mp4" type="video/mp4"></video>`;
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
    const code = p.code === false ? BADGE
      : `<a class="btn code" href="${GH}${p.name}" target="_blank" rel="noopener"><canvas data-sprite="codeicon" aria-hidden="true"></canvas>Open the code${NEWTAB}</a>`;
    const tryIt = p.demoUrl ? `<a class="btn" href="${p.demoUrl}" target="_blank" rel="noopener">Try it${NEWTAB}</a>` : '';
    return `<div class="card">
        <p class="count" aria-hidden="true">${i + 1} / ${projects.length}</p>
        <h3>${nameHtml(p)}</h3>
        <p class="lang">${tagsOf(p).map(esc).join(' · ')}</p>
        <p class="intro">${p.intro}</p>
        <p class="num">${p.num}</p>
        <div class="meta">${code}${tryIt}</div>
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
        c.font = '400 80px "Galmuri7", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AG', 80, 64);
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
      cvSheet.innerHTML = '<div class="cvsoon"><canvas data-sprite="scroll" data-anim="0" aria-hidden="true"></canvas><p class="t">Fresh copy on the way</p><p>I\'m polishing my resume right now. Send me a note and I\'ll mail it to you the same day.</p><p><a class="btn main" href="mailto:hello@alengeorge.me?subject=Resume">Ask for my resume</a></p></div>';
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
    };
    try { navigator.clipboard.writeText('hello@alengeorge.me').then(() => done(true), () => done(false)); } catch (e) { done(false); }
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
  function shoreFoot(el) {
    const cv = el.querySelector('canvas.sf'), c = cv.getContext('2d');
    const ART = 3;                                  // CSS px per art pixel
    let w = 0, h = 46, stars = [], t = 0, timer = 0, seen = false;
    const rng = (n) => { let x = n; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
    const SKY = ['#1b1f3d', '#1e2042', '#222146', '#27224a', '#2d234d', '#34244f', '#3d2650', '#472851', '#512a52'];
    function size() {
      const cw = Math.round(el.getBoundingClientRect().width);
      const nw = Math.max(60, Math.ceil(cw / ART));
      if (nw === w) return false;
      w = nw; cv.width = w; cv.height = h; cv.style.width = w * ART + 'px'; cv.style.height = h * ART + 'px';
      const r = rng(17 + w); stars = Array.from({ length: Math.round(w / 9) }, () => ({ x: Math.floor(r() * w), y: Math.floor(r() * 22), p: r() * 6.3, b: r() < .25 }));
      return true;
    }
    const px = (x, y, col, ww = 1, hh = 1) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
    function palm(x0, dir) {     // a leaning trunk and six fronds, all one dark ink
      const ink = '#140a10';
      for (let i = 0; i < 22; i++) { const x = Math.round(x0 + dir * (i * i) / 60), y = h - 1 - i; px(x, y, ink, 2, 1); }
      const tx = Math.round(x0 + dir * 22 * 22 / 60), ty = h - 23;
      const fr = [[-9, 3], [-7, -2], [-3, -4], [3, -4], [7, -2], [9, 3]];
      for (const [fx, fy] of fr) for (let k = 0; k <= 10; k++) {
        const f = k / 10, x = Math.round(tx + fx * f), y = Math.round(ty + fy * f + (f * f) * 4);
        px(x, y, ink, 1, 1); if (k > 2 && k < 9) px(x, y + 1, ink, 1, 1);
      }
      px(tx - 1, ty, '#2b1514', 3, 2);
    }
    function boat(x, y) {
      const ink = '#140a10';
      px(x, y, ink, 14, 1); px(x + 1, y + 1, ink, 12, 1); px(x + 3, y + 2, ink, 8, 1);
      px(x + 9, y - 7, ink, 1, 7); px(x + 4, y - 5, ink, 5, 1);
    }
    function draw() {
      const SEA = 30, SAND = 37, moonX = Math.round(w * .78), moonY = 9;
      for (let y = 0; y < SEA; y++) px(0, y, SKY[Math.min(SKY.length - 1, Math.floor(y / SEA * SKY.length))], w, 1);
      for (const s of stars) {
        const a = still ? 1 : .5 + .5 * Math.sin(t * (s.b ? 2.2 : 1.1) + s.p);
        if (a < .3) continue;
        px(s.x, s.y, a > .8 ? '#fff4e6' : '#c9b7a6');
        if (s.b && a > .85) { px(s.x - 1, s.y, '#8a7068'); px(s.x + 1, s.y, '#8a7068'); }
      }
      // the moon, with a darker side
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const d = x * x + y * y; if (d > 27) continue;
        px(moonX + x, moonY + y, d > 18 ? '#e9e1d4' : (x + y > 3 ? '#e9e1d4' : '#fff4e6'));
      }
      px(moonX - 2, moonY - 1, '#e9e1d4', 2, 1); px(moonX + 1, moonY + 2, '#e9e1d4', 1, 1);
      // the sea and the moon's path on it
      const SEAC = ['#3a2147', '#33203f', '#2c1d3a', '#261a34', '#22172f', '#1f152b', '#1c1327'];
      for (let y = SEA; y < SAND; y++) px(0, y, SEAC[y - SEA], w, 1);
      for (let y = SEA; y < SAND; y++) {
        const spread = 2 + (y - SEA) * 1.6;
        for (let i = 0; i < 3; i++) {
          const ph = still ? i * 2.1 : t * (1.3 + i * .4) + y * 1.7 + i * 2.1, on = Math.sin(ph) > .2;
          if (!on) continue;
          const xx = Math.round(moonX + Math.sin(ph * .7 + i) * spread), ln = 1 + ((y + i) % 3);
          px(xx, y, y - SEA < 3 ? '#fff4e6' : '#ffe9b0', ln, 1);
        }
      }
      // a boat out on the water with its lamp
      const bx = Math.round(w * .3), lamp = still ? 1 : .6 + .4 * Math.sin(t * 2.4);
      boat(bx, SEA + 2);
      px(bx + 2, SEA - 3, lamp > .7 ? '#ffd36b' : '#c4566a', 1, 1);
      if (lamp > .85) { px(bx + 1, SEA - 3, '#6e3554'); px(bx + 3, SEA - 3, '#6e3554'); }
      // foam where the water meets the sand, running in and out
      const run = still ? 0 : Math.sin(t * .8) * 2;
      for (let x = 0; x < w; x++) {
        const yy = SAND + Math.round(Math.sin(x * .19 + t * 1.4) * .6 + run * .5);
        px(x, yy, (x + Math.floor(t * 6)) % 7 < 5 ? '#c9b7a6' : '#8a7068');
      }
      // sand
      const SANDC = ['#5e2d26', '#4a241d', '#3a1c1f', '#2b1514', '#2b1514', '#1e0e0d', '#1e0e0d', '#1e0e0d'];
      for (let y = SAND + 1; y < h; y++) px(0, y, SANDC[Math.min(SANDC.length - 1, y - SAND - 1)], w, 1);
      const r = rng(5 + w);
      for (let i = 0; i < w / 14; i++) px(Math.floor(r() * w), SAND + 3 + Math.floor(r() * (h - SAND - 4)), r() < .5 ? '#a85a4a' : '#6d5a54');
      palm(Math.round(w * .04), 1);
      if (w > 150) palm(Math.round(w * .955), -1);
    }
    function frame() { t += .12; draw(); }
    const go = () => { if (still || timer) return; timer = setInterval(frame, 120); };
    const halt = () => { clearInterval(timer); timer = 0; };
    size(); draw();
    if (window.IntersectionObserver) new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) { if (size()) draw(); go(); } else halt(); }, { root: el.closest('.room') }).observe(el);
    addEventListener('resize', () => { if (size()) draw(); });
  }
  document.querySelectorAll('.shorefoot').forEach(shoreFoot);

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

  /* ---------- rooms: each door opens a page over the beach ---------- */
  const rooms = [...document.querySelectorAll('.room')];
  const isRoom = (id) => rooms.some((r) => r.id === id);
  let current = null, opener = null, closing = false;
  function show(id) {
    const room = rooms.find((r) => r.id === id) || null;
    if (room === current) return;
    const prev = current;
    dissolve();
    if (prev && prev.id === 'projects') playerClose();   // no video keeps playing in a closed room
    if (prev) { prev.classList.remove('open'); setTimeout(() => { if (prev !== current) prev.hidden = true; }, 360); }
    current = room;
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
    if (closing) { closing = false; if (isRoom(location.hash.slice(1))) { toBeach(); return; } }
    show(location.hash.slice(1));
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

  /* ---------- saved copy for repeat visits (sw.js); only on the real site, not inside previews ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && /(^|\.)alengeorge\.me$|\.pages\.dev$/.test(location.hostname)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

})();
