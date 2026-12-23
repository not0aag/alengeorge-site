/* The page over the beach: which part is open, and the letters that carry one part into the next.
   The words themselves are ordinary text in index.html; the picture is js/beach.js. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement, body = document.body;
  // when a piece is missing or nothing can be drawn: the plain page, the same one shown without JavaScript
  const flat = () => { body.className = ''; $$('noscript').forEach((n) => { n.outerHTML = n.textContent; }); };
  if (!window.Glyph || !window.Beach || !window.PROJECTS) { flat(); return; }
  const { GlyphField, Flight, clamp, lerp, ss, hash } = window.Glyph, P = window.PROJECTS;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'); let held = store.get('motion') === 'off'; const calm = () => held || calmQ.matches;

  // ---- the parts: '' home, 'projects', 'project' (with a number), 'about', 'hello'
  const ROOM = { '': 0, projects: 1, project: 1, about: 2, hello: 3 }, EL = { projects: $('#projects'), project: $('#project'), about: $('#about'), hello: $('#hello') };
  const parse = (h) => { let w = h.replace(/^#/, ''); try { w = decodeURIComponent(w); } catch (e) {} const [a, b] = w.split('/'); if (a === 'projects' && b) { const i = P.findIndex((p) => p.name.toLowerCase() === b.toLowerCase()); if (i >= 0) return { v: 'project', i }; } return { v: ROOM.hasOwnProperty(a) && a !== 'project' ? a : '', i: -1 }; };
  const hashOf = (s) => (s.v === 'project' ? '#projects/' + P[s.i].name : s.v ? '#' + s.v : location.pathname + location.search), same = (a, b) => a.v === b.v && a.i === b.i;

  $('#rows').append(...P.map((p, i) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = '#projects/' + p.name; a.dataset.i = i; b.textContent = p.title || p.name; s.textContent = p.line; a.append(b, s); li.append(a); return li; }));
  const vid = $('#p-vid'), posters = P.map(() => null);
  const poster = (i) => { if (!posters[i]) { const m = posters[i] = new Image(); m.src = 'vid/' + P[i].icon + '.png'; } return posters[i]; };
  function fill(i) { const p = P[i]; $('#p-h').textContent = p.title || p.name; $('#p-tags').textContent = p.tags.join(', '); $('#p-intro').textContent = p.intro; $('#p-num').textContent = p.num[0]; $('#p-mean').textContent = p.num[1]; const t = $('#p-try'); t.hidden = !p.demoUrl; t.style.display = p.demoUrl ? '' : 'none'; if (p.demoUrl) t.href = p.demoUrl; const c = $('#p-code'); c.href = 'https://github.com/not0aag/' + p.name; c.style.display = p.code === false ? 'none' : ''; vid.controls = false; vid.poster = poster(i).src; vid.src = 'vid/' + p.icon + '.mp4'; vid.setAttribute('aria-label', 'A short film of ' + (p.title || p.name)); }
  const film = () => { if (now.v !== 'project' || tr || document.hidden) { vid.pause(); return; } if (calm()) { vid.pause(); vid.controls = true; return; } vid.controls = false; const q = vid.play(); if (q) q.catch((e) => { if (e.name === 'NotAllowedError') vid.controls = true; }); };
  for (const n of ['pointerover', 'pointerdown', 'focusin']) $('#rows').addEventListener(n, (e) => { const a = e.target.closest('a'); if (a) poster(+a.dataset.i); }, { passive: true });

  // ---- the picture
  let field, scene, W, H, drawnH, off = false, lost = false, drops = 0, plain = false, quality = 1, slow = 0, t = 12, pace = 30; const PQ = +(/[?&]q=([\d.]+)/.exec(location.search) || [0, 1.45])[1];   // PQ: how coarse the letters are where there is no graphics chip
  function build() {
    W = innerWidth; H = drawnH = innerHeight; const fresh = () => { const old = $('#c'), c = old.cloneNode(false); old.replaceWith(c); return c; }, make = (soft) => new GlyphField($('#c'), Object.assign(Beach.opt(W, H, quality), { soft }));
    if (field && field.gl) { const x = field.gl.getExtension('WEBGL_lose_context'); fresh(); field = null; if (x) x.loseContext(); }
    try { field = make(plain); } catch (e) { plain = true; fresh(); field = make(true); }
    if (!field.gl) plain = true; if (plain && quality < PQ) { quality = PQ; field = make(true); }
    if (field.gl) { const c = field.cv; c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!field || field.cv !== c) return; lost = true; if (++drops > 2) plain = true; setTimeout(revive, 300); }); }
    field.cv.onclick = touched;
    field.resize(W, H, plain ? 1 : Math.max(1, Math.min(3, devicePixelRatio || 1) / quality)); scene = Beach.make(field, W, H); place();
  }
  // a new picture at any moment, a move included: stand the beach up first, then send the letters again from where things are now
  function rebuild() { build(); field.begin(); scene.frame(field, t, 0, 0, 0, ptr, 0); if (tr) { tr.from = null; try { plan(); } catch (e) { tr.fl = []; } } draw(0); kick(); }
  const revive = () => { if (lost && !document.hidden) { lost = false; rebuild(); } };

  // ---- the name and the three words move too: from where the scene has them to the top and the bottom of a page
  const nameEl = $('#name'), tabs = $('#tabs'); let nA, nB, tA, tB, posed = -1; const inset = (k) => parseFloat(getComputedStyle(root).getPropertyValue(k)) || 0;
  function place() { const n = scene.name; nameEl.style.transform = 'none'; nameEl.style.setProperty('--ns', n.size + 'px'); const b = nameEl.getBoundingClientRect(); nA = { x: n.x - b.width / 2, y: n.y - b.height / 2, s: 1 }; nB = { x: Math.max(W > 700 ? 40 : 20, inset('--sl') + 12), y: W > 700 ? 20 : 12, s: Math.min(1, 34 / n.size) }; tA = (scene.word - 30) * H / drawnH; tB = H - tabs.offsetHeight - 4 - inset('--safe'); posed = -1; pose(); }
  function pose() { const e = ss(.12, .9, deep()); if (e === posed) return; posed = e; nameEl.style.transform = `translate(${lerp(nA.x, nB.x, e)}px,${lerp(nA.y, nB.y, e)}px) scale(${lerp(nA.s, nB.s, e)})`; tabs.style.transform = `translateY(${lerp(tA, tB, e)}px)`; }

  // ---- every letter of the open page, where it stands on the screen
  function letters(el) {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), R = document.createRange(), box = el.getBoundingClientRect(); let n;
    while ((n = w.nextNode())) { const s = n.data; if (!s.trim()) continue; const pe = n.parentElement, pb = pe.getBoundingClientRect(); if (!pb.width || pb.bottom < box.top || pb.top > box.bottom || pe.closest('dialog,.sr,.fb-measure,.fb-leaf')) continue; const cs = getComputedStyle(pe), z = parseFloat(cs.fontSize), c = cs.color.match(/[\d.]+/g).map(Number), btn = pe.closest('.btn'); const col = btn ? [255, 207, 107] : c;
      for (let i = 0; i < s.length; i++) { const q = s.charCodeAt(i); if (q < 33 || q > 126) continue; R.setStart(n, i); R.setEnd(n, i + 1); const b = R.getBoundingClientRect(); if (b.bottom < box.top + (el === EL.project ? 4 : 40) || b.top > box.bottom || !b.width) continue; out.push({ x: b.left + b.width / 2, y: b.top + b.height / 2 + z * .045, ch: q, r: col[0], g: col[1], b: col[2], a: 1, size: z, title: pe.id === 'p-h' || (pe.tagName === 'B' && pe.parentElement.dataset.i !== undefined) ? +(pe.id === 'p-h' ? -1 : pe.parentElement.dataset.i) : -9 }); } }
    if (el === EL.project) out.push(...film36());
    return out;
  }
  // the film's first picture as letters, so it can fly in with the words
  const INK = [...'.:-=+*oxO%#8@'].map((c) => c.charCodeAt(0)), NX = 36, NY = 26;
  function film36() {
    const o = [], q = window.STILLS && P[shown] && STILLS[P[shown].icon]; if (!q) return o; const s = atob(q), b = $('#p-pic').getBoundingClientRect(), z = b.width / NX / .6 * 1.05;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = (y * NX + x) * 2, v = s.charCodeAt(i) | s.charCodeAt(i + 1) << 8, R = (v >> 11) * 8.2, G = (v >> 5 & 63) * 4.05, B = (v & 31) * 8.2, l = (R * .4 + G * .5 + B * .1) / 255, Y = b.top + (y + .5) * b.height / NY; if (Y > H + 10 || Y < 0) continue; o.push({ x: b.left + (x + .5) * b.width / NX, y: Y, ch: INK[clamp(l * 15 | 0, 0, 12)], r: Math.min(255, R * 1.25 + 24), g: Math.min(255, G * 1.25 + 8), b: Math.min(255, B * 1.25 + 30), a: 1, size: z, title: -9 }); }
    return o;
  }

  // ---- one move at a time. a: what we leave, b: what comes, m: 0..1
  let now = { v: '', i: -1 }, tr = null, next = null, shown = -1, tap = null; const goal = () => next || (tr ? tr.b : now), deep = () => (!tr ? (now.v ? 1 : 0) : !tr.a.v ? tr.m : !tr.b.v ? 1 - tr.m : 1);
  const opacity = (el, o) => { el.firstElementChild.style.opacity = o; };
  function show() {
    for (const k in EL) { const on = now.v === k && !tr, seen = on || (tr && (tr.a.v === k || tr.b.v === k)); EL[k].inert = !on; EL[k].style.visibility = seen ? 'visible' : ''; if (!tr) opacity(EL[k], on ? 1 : 0); }
    const to = tr ? tr.b : now; body.classList.toggle('deep', !!to.v); body.classList.toggle('moving', !!tr); $$('#tabs a').forEach((a, i) => { if (ROOM[to.v] === i + 1) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = (to.v === 'project' ? (P[to.i].title || P[to.i].name) + ' · ' : to.v ? { projects: 'Projects', about: 'About', hello: 'Say hi' }[to.v] + ' · ' : '') + 'Alen George' + (to.v ? '' : ', software engineer');
  }
  // the coming part, filled and scrolled to where it should open
  function ready(a, b) { if (b.v === 'project' && shown !== b.i) { shown = b.i; fill(b.i); EL.project.scrollTop = 0; } else if (b.v === 'projects') { if (!a.v) EL.projects.scrollTop = 0; else if (a.v === 'project') $$('#rows a')[a.i].scrollIntoView({ block: 'nearest' }); } else if (b.v && b.v !== a.v) EL[b.v].scrollTop = 0; }
  function plan() {
    const { a, b } = tr, ra = ROOM[a.v], rb = ROOM[b.v]; tr.fl = [];
    if (!a.v || !b.v) { ready(a, b); const el = EL[(a.v || b.v)], to = letters(el), rm = ra || rb; tr.fl = [new Flight(scene.source(to.length, tap, rm), to, Object.assign({ tap }, scene.flight(rm)))]; return; }
    const A = tr.from || letters(EL[a.v]); if (!tr.from) tr.from = A; ready(a, b);
    const B = letters(EL[b.v]), pick = a.v === 'projects' && b.v === 'project' ? [b.i, -1] : a.v === 'project' && b.v === 'projects' ? [-1, a.i] : a.v === 'project' && b.v === 'project' ? [-1, -1] : null; if (ra !== rb) { scene.hop(tap); }
    if (pick) { const f = (L, q) => L.filter((p) => p.title === q), g = (L, q) => L.filter((p) => p.title !== q), a1 = f(A, pick[0]), b1 = f(B, pick[1]); if (a1.length && b1.length) { tr.fl = [new Flight(g(A, pick[0]), g(B, pick[1]), { tap, spread: .4, bow: .1, lit: 50 }), new Flight(a1, b1, { tap, keep: true, spread: .12, bow: .05, lit: 150, streak: false })]; return; } }
    tr.fl = [new Flight(A, B, { tap, spread: .42, bow: .16, swirl: .06, lit: 60 })];
  }
  function move(to) {
    if (!scene) return; if (cv.open) cv.close();
    // changed your mind half way: between the beach and a part the same letters simply turn round; otherwise the new place waits its turn
    if (tr) { if (same(to, tr.a) && (!tr.a.v || !tr.b.v)) { tr = Object.assign({}, tr, { a: tr.b, b: tr.a, m: 1 - tr.m }); next = null; show(); kick(); } else next = same(to, tr.b) ? null : to; return; }
    if (same(to, now)) return; const a = now; if (!tap) tap = { x: W / 2, y: H - 80 };
    tr = { a, b: to, m: 0, T: !a.v || !to.v ? 1300 : ROOM[a.v] !== ROOM[to.v] ? 1150 : 850, fl: [], from: null }; field.cv.style.cursor = ''; film(); show(); if (calm()) { ready(a, to); arrive(); return; }
    try { plan(); } catch (e) { ready(a, to); arrive(); return; } hush(); kick(); last = performance.now();
  }
  function arrive() {
    const a = tr.a; now = tr.b; if (a.v && now.v && ROOM[a.v] !== ROOM[now.v]) scene.settle(); tr = null; show(); pose(); film(); focusIn(a); tap = null; if (now.v === 'project') { poster((now.i + 1) % P.length); poster((now.i + P.length - 1) % P.length); }
    if (!now.v && H !== drawnH) rebuild(); kick(); if (next) { const n = next; next = null; move(n); }
  }
  // reading and the keyboard go on in the new part: its heading, the row or button you came from, or the word at home
  let byKey = false, turner = null;
  function focusIn(a) { const again = a.v === 'project' && now.v === 'project', el = !now.v ? $$('#tabs a')[Math.max(0, ROOM[a.v] - 1)] : now.v === 'projects' && a.v === 'project' ? $$('#rows a')[a.i] : again && turner ? turner : EL[now.v].querySelector('h2'); $('#said').textContent = again && turner ? $('#p-h').textContent : ''; turner = null; if (el.tagName === 'H2') el.tabIndex = -1; el.focus({ preventScroll: true, focusVisible: byKey }); }

  // ---- addresses: every part has its own, and the browser's back button plays the move in reverse
  const at = (e) => (e && e.clientX ? { x: e.clientX, y: e.clientY } : null), depth = () => (history.state && history.state.n) || 0;
  function open(to, e, swap) { tap = at(e) || tap; if (same(to, goal())) return; try { history[swap ? 'replaceState' : 'pushState']({ n: depth() + (swap ? 0 : 1) }, '', hashOf(to)); } catch (err) {} move(to); }
  // Back: the way you came if you came from inside, otherwise one step out. One step at a time, so a quick double tap never leaves the site
  let going = 0; const up = (e) => { const cur = goal(); if (!cur.v || going) return; tap = at(e); if (depth() > 0) { going = setTimeout(() => { going = 0; }, 700); history.back(); } else open({ v: cur.v === 'project' ? 'projects' : '', i: -1 }, e, true); };
  addEventListener('popstate', () => { clearTimeout(going); going = 0; move(parse(location.hash)); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || off || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); open(parse(a.getAttribute('href')), e); });
  const turn = (s, e) => { const c = goal(); if (c.v !== 'project') return; turner = e ? e.currentTarget : null; open({ v: 'project', i: (c.i + s + P.length) % P.length }, e, true); }; $('#p-prev').onclick = (e) => turn(-1, e); $('#p-next').onclick = (e) => turn(1, e);
  $('#back').onclick = up; addEventListener('pointerdown', () => { byKey = false; }, true);
  addEventListener('keydown', (e) => { byKey = true; if (cv.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || e.defaultPrevented) return; if (e.key === 'Escape') up(); else if (e.key === 'ArrowRight' && e.target !== vid) turn(1); else if (e.key === 'ArrowLeft' && e.target !== vid) turn(-1); });

  // ---- fingers: the picture answers, and the net, the people and the sun are doors too
  const ptr = { x: -999, y: -999, vx: 0, vy: 0, on: 0, down: false }; let d0 = null, drew = false;
  addEventListener('pointermove', (e) => { ptr.vx = e.clientX - ptr.x; ptr.vy = e.clientY - ptr.y; if (Math.abs(ptr.vx) > 200) ptr.vx = ptr.vy = 0; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; if (d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 9) drew = ptr.down = true; if (scene && e.pointerType === 'mouse' && !now.v && !tr && e.target.id === 'c') e.target.style.cursor = scene.hit(e.clientX, e.clientY) ? 'pointer' : ''; }, { passive: true });
  addEventListener('pointerdown', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; drew = false; if (e.target.id === 'c' && e.isPrimary && !e.button) d0 = { x: e.clientX, y: e.clientY }; }, { passive: true });
  const lift = (e) => { ptr.down = false; if (e.pointerType !== 'mouse') ptr.on = .99; d0 = null; };
  // the click, not the lifted finger: a page that opens at once must not catch the same tap
  function touched(e) { if (drew || goal().v || tr) return; const r = scene.hit(e.clientX, e.clientY); if (r) open({ v: ['', 'projects', 'about', 'hello'][r], i: -1 }, e); }
  addEventListener('pointerup', lift, { passive: true }); addEventListener('pointercancel', lift, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = Math.min(ptr.on, .99); });

  // ---- the loop
  let last = 0, raf = 0;
  function draw(dt) {
    let k = deep(), rm = ROOM[(tr ? tr.b.v || tr.a.v : now.v)] || 0, from = 0; if (tr && tr.a.v && tr.b.v && ROOM[tr.a.v] !== ROOM[tr.b.v]) { from = ROOM[tr.a.v]; k = tr.m; }
    field.begin(); scene.frame(field, t, dt, k, rm, ptr, from); if (tr) { const m = !tr.b.v ? 1 - tr.m : tr.m; if (m > 0 && m < 1) for (const q of tr.fl) q.draw(field, m); } field.end(); pose();
    if (tr) { if (tr.a.v && tr.a.v !== tr.b.v) opacity(EL[tr.a.v], 0); if (tr.b.v) opacity(EL[tr.b.v], ss(.93, 1, tr.m)); }
  }
  function frame(time) {
    raf = 0; const gap = Math.max(0, time - last); if (!tr && gap < pace) { raf = requestAnimationFrame(frame); return; } const dt = Math.min(.05, gap / 1000 || .016); last = time; if (!calm()) t += dt; if (ptr.on < 1) ptr.on = Math.max(0, ptr.on - dt * 1.4); ptr.vx *= .9; ptr.vy *= .9;
    if (tr) { tr.m = calm() ? 1 : Math.min(1, tr.m + Math.min(100, gap) / tr.T * (next ? 1.8 : 1)); } draw(dt); if (tr && tr.m >= 1) arrive();
    // too slow for this machine: first larger letters, then fewer pictures a second
    if (!tr) { const g = gap - (pace > 30 ? pace : 0); slow = g > 48 ? slow + 1 : Math.max(0, slow - .3); if (slow > (plain ? 8 : 25)) { slow = 0; if (quality < (plain ? 1.7 : 1.5)) { quality *= 1.2; rebuild(); } else if (pace < 200) pace = pace < 60 ? 80 : 240; } }
    if (!raf && !document.hidden && (tr || !calm())) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && scene) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { revive(); film(); wave(); kick(); });
  // a new size. A browser bar sliding in or out under an open part only moves the words at the foot; the picture is redrawn back at the beach
  function fit() {
    if (!scene || lost) return; const v = window.visualViewport; if (v && v.scale > 1.02) return;   // zoomed in by hand: leave everything where it is
    if (innerWidth === W && (innerHeight === H || (goal().v && Math.abs(innerHeight - drawnH) < 130))) { H = innerHeight; field.cv.style.height = H + 'px'; place(); } else rebuild();
  }
  let rz; const later = () => { clearTimeout(rz); rz = setTimeout(fit, 160); }; addEventListener('resize', later); if (window.visualViewport) visualViewport.addEventListener('resize', later);

  // ---- pause, and the waves: they start with the first tap or key, and remember being switched off
  const mb = $('#motion'), sb = $('#sound'); const mShow = () => { root.classList.toggle('still', held); mb.textContent = held ? 'Play' : 'Pause'; mb.hidden = calmQ.matches; }; mb.onclick = () => { held = !held; store.set('motion', held ? 'off' : 'on'); mShow(); film(); kick(); }; mShow();
  if (calmQ.addEventListener) calmQ.addEventListener('change', () => { mShow(); film(); kick(); });
  let au = null, want = store.get('waves') !== 'off', begun = false; const sShow = () => { sb.textContent = want ? 'Sound on' : 'Sound off'; }; sShow();
  const LEVEL = .6; function fade(to, ms) { clearInterval(fade.id); const a = au.volume, t0 = performance.now(); fade.id = setInterval(() => { const q = Math.min(1, (performance.now() - t0) / ms); try { au.volume = clamp(a + (to - a) * q); } catch (e) {} if (q >= 1) { clearInterval(fade.id); if (!to) au.pause(); } }, 40); }
  function wave() {
    if (!begun || (!au && !want)) return; if (!au) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} au = new Audio(); au.src = au.canPlayType('audio/webm; codecs="opus"') === 'probably' ? 'audio/shore.webm' : 'audio/shore.m4a'; au.loop = true; au.volume = 0; }
    if (document.hidden) { clearInterval(fade.id); au.pause(); return; } if (!want) { fade(0, 300); return; }
    const q = au.play(); if (q) q.then(() => { if (want && !document.hidden) fade(LEVEL, 900); }).catch((e) => { if (e.name !== 'AbortError') begun = false; });
  }
  const hush = () => { if (au && want && !au.paused) { fade(.95, 350); setTimeout(() => { if (want && !document.hidden) fade(LEVEL, 1600); }, 500); } };
  for (const n of ['touchend', 'click', 'keydown']) addEventListener(n, (e) => { if (begun || !want || (e.target.closest && e.target.closest('#sound'))) return; begun = true; wave(); }, { capture: true, passive: true });
  sb.onclick = () => { begun = true; want = !want; store.set('waves', want ? 'on' : 'off'); sShow(); wave(); };

  // ---- small things
  $('#copy').onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText('contact@alengeorge.com'); b.textContent = 'Copied'; $('#said').textContent = 'Address copied'; } catch (err) { b.textContent = 'Press and hold to copy'; } setTimeout(() => { b.textContent = 'Copy'; $('#said').textContent = ''; }, 2200); };
  const cv = $('#cv'); $('#resume').onclick = (e) => { if (!cv.showModal || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (!$('#cvSheet').firstChild) { const m = new Image(); m.src = 'files/Alen-George-Resume.webp'; m.width = 1400; m.height = 1812; m.alt = 'Alen George, resume. The PDF above has the same text.'; $('#cvSheet').append(m); } cv.showModal(); }; $('#cvClose').onclick = () => cv.close(); cv.onclick = (e) => { if (e.target === cv) cv.close(); };
  // guess the flag
  const bring = (tag, set) => new Promise((ok, no) => { const el = Object.assign(document.createElement(tag), set); el.onload = ok; el.onerror = () => { el.remove(); no(); }; document.head.append(el); });
  const fg = $('#flagGame'), gb = $('#geoBtn'); let F = null, sheet = null, ask = null;
  const load = () => F ? Promise.resolve() : bring('script', { src: 'js/flags.js?v=1' }).then(() => new Promise((ok, no) => { sheet = new Image(); sheet.onload = () => { F = window.FLAGS; ok(); }; sheet.onerror = no; sheet.src = window.FLAGS.url; }));
  // the flag's own colours, with small letters woven through them
  function woven(g) { g.font = '600 11px "IBM Plex Mono",monospace'; g.textAlign = 'center'; for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) { const h = hash(x, y, 7); g.fillStyle = h < .5 ? 'rgba(255,255,255,.2)' : 'rgba(20,7,30,.2)'; g.fillText(String.fromCharCode(INK[2 + h * 97 % 10 | 0]), x * 10 + 5, y * 10 + 9); } }
  function flag() { const n = F.list.length, i = Math.random() * n | 0, set = new Set([i]); while (set.size < 4) set.add(Math.random() * n | 0); ask = i; const g = $('#flagCv').getContext('2d'), q = F.w + F.gutter; g.clearRect(0, 0, 400, 300); g.imageSmoothingEnabled = false; g.drawImage(sheet, (i % F.cols) * q, Math.floor(i / F.cols) * (F.h + F.gutter), F.w, F.h, 0, 0, 400, 300); woven(g); $('#flagRes').textContent = ''; $('#flagOpts').replaceChildren(...[...set].sort((a, b) => hash(a, i) - hash(b, i)).map((j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = F.list[j][1]; b.onclick = () => { if (ask === null) return; ask = null; b.className = j === i ? 'yes' : 'no'; $('#flagRes').textContent = j === i ? 'Yes, ' + F.list[i][1] + '.' : 'No, this is ' + F.list[i][1] + '.'; }; return b; })); }
  gb.onclick = () => { const on = fg.hidden; fg.hidden = !on; gb.setAttribute('aria-expanded', on); if (on) load().then(() => { flag(); fg.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }).catch(() => { fg.hidden = true; gb.setAttribute('aria-expanded', false); }); }; $('#flagNext').onclick = flag;

  // the book comes only when asked for
  let book = null; $('[data-book-open]').onclick = (e) => { const b = e.currentTarget; if (!book) book = Promise.all([bring('link', { rel: 'stylesheet', href: 'css/flipbook.css?v=2' }), bring('script', { src: 'js/flipbook.js?v=2' })]); book.then(() => window.FlipBook.toggle(b)).catch(() => { book = null; }); };

  // ---- begin, straight in the right part when the address names one
  const start = () => {
    now = parse(location.hash); try { history.replaceState({ n: depth() }, ''); } catch (e) {}
    try { build(); draw(0); } catch (e) { scene = null; off = true; flat(); return; }
    if (now.v === 'project') { shown = now.i; fill(now.i); } show(); body.classList.remove('wait'); body.classList.add('ready'); film(); kick();
  };
  const f = document.fonts, faces = f ? Promise.all([f.load('600 40px "IBM Plex Mono"'), f.load('500 16px "IBM Plex Mono"'), f.load('40px "Patrick Hand"')]) : Promise.resolve(); Promise.race([faces, new Promise((ok) => setTimeout(ok, 2500))]).then(start, start);
  let first = performance.now(); faces.then(() => { if (scene && performance.now() - first > 2400) { field.font(); place(); kick(); } }).catch(() => {});   // letters that came late: paint with them from now on
  if (/[?&]stat/.test(location.search)) { const s = $('#said'); s.className = ''; s.style.cssText = 'position:fixed;left:4px;top:40%;z-index:9;font-size:11px;max-width:60vw'; addEventListener('error', (e) => { s.textContent += ' ERR ' + e.message + ' ' + e.lineno; }); addEventListener('unhandledrejection', (e) => { s.textContent += ' REJ ' + e.reason; }); }
})();
