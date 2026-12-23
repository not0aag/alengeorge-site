/* The page over the beach: which part is open, and the letters that carry one part into the next.
   The words themselves are ordinary text in index.html; the picture is js/beach.js. */
(() => {
  'use strict';
  const { GlyphField, Flight, clamp, lerp, ss, hash } = window.Glyph, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement, body = document.body, P = window.PROJECTS;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'); let held = store.get('motion') === 'off'; const calm = () => held || calmQ.matches;

  // ---- the parts: '' home, 'projects', 'project' (with a number), 'about', 'hello'
  const ROOM = { '': 0, projects: 1, project: 1, about: 2, hello: 3 }, EL = { projects: $('#projects'), project: $('#project'), about: $('#about'), hello: $('#hello') };
  const parse = (h) => { const [a, b] = decodeURIComponent(h.replace(/^#/, '')).split('/'); if (a === 'projects' && b) { const i = P.findIndex((p) => p.name.toLowerCase() === b.toLowerCase()); if (i >= 0) return { v: 'project', i }; } return { v: a in ROOM && a !== 'project' ? a : '', i: -1 }; };
  const hashOf = (s) => (s.v === 'project' ? '#projects/' + P[s.i].name : s.v ? '#' + s.v : location.pathname + location.search), same = (a, b) => a.v === b.v && a.i === b.i;

  $('#rows').append(...P.map((p, i) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = '#projects/' + p.name; a.dataset.i = i; b.textContent = p.title || p.name; s.textContent = p.line; a.append(b, s); li.append(a); return li; }));
  const vid = $('#p-vid'), posters = P.map(() => null);
  const poster = (i) => { if (!posters[i]) { const m = posters[i] = new Image(); m.src = 'vid/' + P[i].icon + '.png'; } return posters[i]; };
  function fill(i) { const p = P[i]; $('#p-h').textContent = p.title || p.name; $('#p-tags').textContent = p.tags.join(', '); $('#p-intro').textContent = p.intro; $('#p-num').textContent = p.num[0]; $('#p-mean').textContent = p.num[1]; const t = $('#p-try'); t.hidden = !p.demoUrl; t.style.display = p.demoUrl ? '' : 'none'; if (p.demoUrl) t.href = p.demoUrl; const c = $('#p-code'); c.href = 'https://github.com/not0aag/' + p.name; c.style.display = p.code === false ? 'none' : ''; vid.poster = poster(i).src; vid.src = 'vid/' + p.icon + '.mp4'; vid.setAttribute('aria-label', 'A short film of ' + (p.title || p.name)); }
  const film = () => { if (now.v === 'project' && !tr && !document.hidden) { if (!calm()) { const q = vid.play(); if (q) q.catch(() => { vid.controls = true; }); } else vid.controls = true; } else vid.pause(); };

  // ---- the picture
  let field, scene, W, H, plain = false, quality = 1, slow = 0, t = 12, pace = 30; const PQ = +(/[?&]q=([\d.]+)/.exec(location.search) || [0, 1.45])[1];   // PQ: how coarse the letters are where there is no graphics chip
  function build() {
    W = innerWidth; H = innerHeight; const fresh = () => { const old = $('#c'), c = old.cloneNode(false); old.replaceWith(c); return c; }, make = (soft) => new GlyphField($('#c'), Object.assign(Beach.opt(W, H, quality), { soft }));
    if (field && field.gl) { const x = field.gl.getExtension('WEBGL_lose_context'); fresh(); field = null; if (x) x.loseContext(); }
    try { field = make(plain); } catch (e) { plain = true; fresh(); field = make(true); }
    if (!field.gl) plain = true; if (plain && quality < PQ) { quality = PQ; field = make(true); }
    if (field.gl) { const c = field.cv; c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (field && field.cv === c) setTimeout(() => { build(); replan(); kick(); }, 300); }); }
    field.resize(W, H, plain ? 1 : Math.max(1, Math.min(3, devicePixelRatio || 1) / quality)); scene = Beach.make(field, W, H); place();
  }

  // ---- the name and the three words move too: from where the scene has them to the top and the bottom of a page
  const nameEl = $('#name'), tabs = $('#tabs'); let nA, nB, tA, tB;
  function place() { const n = scene.name; nameEl.style.transform = 'none'; nameEl.style.setProperty('--ns', n.size + 'px'); const b = nameEl.getBoundingClientRect(); nA = { x: n.x - b.width / 2, y: n.y - b.height / 2, s: 1 }; nB = { x: W > 700 ? 40 : 20, y: W > 700 ? 20 : 12, s: Math.min(1, 34 / n.size) }; tA = scene.word - 30; tB = H - tabs.offsetHeight - 4 - (parseFloat(getComputedStyle(root).getPropertyValue('--safe')) || 0); pose(); }
  function pose() { const e = ss(.12, .9, deep()); nameEl.style.transform = `translate(${lerp(nA.x, nB.x, e)}px,${lerp(nA.y, nB.y, e)}px) scale(${lerp(nA.s, nB.s, e)})`; tabs.style.transform = `translateY(${lerp(tA, tB, e)}px)`; }

  // ---- every letter of the open page, where it stands on the screen
  function letters(el) {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), R = document.createRange(), box = el.getBoundingClientRect(); let n;
    while ((n = w.nextNode())) { const s = n.data; if (!s.trim()) continue; const pe = n.parentElement, pb = pe.getBoundingClientRect(); if (!pb.width || pb.bottom < box.top || pb.top > box.bottom || pe.closest('dialog,.sr')) continue; const cs = getComputedStyle(pe), z = parseFloat(cs.fontSize), c = cs.color.match(/[\d.]+/g).map(Number), btn = pe.closest('.btn'); const col = btn ? [255, 207, 107] : c;
      for (let i = 0; i < s.length; i++) { const q = s.charCodeAt(i); if (q < 33 || q > 126) continue; R.setStart(n, i); R.setEnd(n, i + 1); const b = R.getBoundingClientRect(); if (b.bottom < box.top + 40 || b.top > box.bottom || !b.width) continue; out.push({ x: b.left + b.width / 2, y: b.top + b.height / 2 + z * .045, ch: q, r: col[0], g: col[1], b: col[2], a: 1, size: z, title: pe.id === 'p-h' || (pe.tagName === 'B' && pe.parentElement.dataset.i !== undefined) ? +(pe.id === 'p-h' ? -1 : pe.parentElement.dataset.i) : -9 }); } }
    if (el === EL.project) out.push(...film36());
    return out;
  }
  // the film's first picture as letters, so it can fly in with the words
  const tiny = document.createElement('canvas'), INK = [...'.:-=+*oxO%#8@'].map((c) => c.charCodeAt(0));
  function film36() { const m = poster(shown), b = $('#p-pic').getBoundingClientRect(), nx = 36, ny = 26, o = []; if (!m.complete || !m.naturalWidth) return o; tiny.width = nx; tiny.height = ny; const g = tiny.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0, nx, ny); const d = g.getImageData(0, 0, nx, ny).data, z = b.width / nx / .6 * 1.05; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = (y * nx + x) * 4, l = (d[i] * .4 + d[i + 1] * .5 + d[i + 2] * .1) / 255, k = 1.25, Y = b.top + (y + .5) * b.height / ny; if (Y > H + 10 || Y < 0) continue; o.push({ x: b.left + (x + .5) * b.width / nx, y: Y, ch: INK[clamp(l * 15 | 0, 0, 12)], r: Math.min(255, d[i] * k + 24), g: Math.min(255, d[i + 1] * k + 8), b: Math.min(255, d[i + 2] * k + 30), a: 1, size: z, title: -9 }); } return o; }

  // ---- one move at a time. a: what we leave, b: what comes, m: 0..1
  let now = { v: '', i: -1 }, tr = null, next = null, shown = -1, tap = null; const deep = () => (!tr ? (now.v ? 1 : 0) : !tr.a.v ? tr.m : !tr.b.v ? 1 - tr.m : 1);
  const opacity = (el, o) => { el.firstElementChild.style.opacity = o; };
  function show() {
    for (const k in EL) { const on = now.v === k && !tr, seen = on || (tr && (tr.a.v === k || tr.b.v === k)); EL[k].inert = !on; EL[k].style.visibility = seen ? 'visible' : ''; if (!tr) opacity(EL[k], on ? 1 : 0); }
    const to = tr ? tr.b : now; body.classList.toggle('deep', !!to.v); body.classList.toggle('moving', !!tr); $$('#tabs a').forEach((a, i) => { if (ROOM[to.v] === i + 1) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = (to.v === 'project' ? (P[to.i].title || P[to.i].name) + ' · ' : to.v ? { projects: 'Projects', about: 'About', hello: 'Say hi' }[to.v] + ' · ' : '') + 'Alen George' + (to.v ? '' : ', software engineer');
  }
  function plan() {
    const { a, b } = tr, ra = ROOM[a.v], rb = ROOM[b.v]; tr.fl = [];
    if (!a.v || !b.v) { const el = EL[(a.v || b.v)], to = letters(el), rm = ra || rb; tr.fl = [new Flight(scene.source(to.length, tap, rm), to, Object.assign({ tap }, scene.flight(rm)))]; return; }
    const A = tr.from || letters(EL[a.v]); if (!tr.from) tr.from = A; if (b.v === 'project' && shown !== b.i) { shown = b.i; fill(b.i); EL.project.scrollTop = 0; } else if (b.v !== a.v && b.v !== 'projects') EL[b.v].scrollTop = 0;
    const B = letters(EL[b.v]), pick = a.v === 'projects' && b.v === 'project' ? [b.i, -1] : a.v === 'project' && b.v === 'projects' ? [-1, a.i] : a.v === 'project' && b.v === 'project' ? [-1, -1] : null; if (ra !== rb) { scene.hop(tap); }
    if (pick) { const f = (L, q) => L.filter((p) => p.title === q), g = (L, q) => L.filter((p) => p.title !== q), a1 = f(A, pick[0]), b1 = f(B, pick[1]); if (a1.length && b1.length) { tr.fl = [new Flight(g(A, pick[0]), g(B, pick[1]), { tap, spread: .4, bow: .1, lit: 50 }), new Flight(a1, b1, { tap, keep: true, spread: .12, bow: .05, lit: 150, streak: false })]; return; } }
    tr.fl = [new Flight(A, B, { tap, spread: .42, bow: .16, swirl: .06, lit: 60 })];
  }
  const replan = () => { if (tr) { tr.from = null; plan(); } };
  function move(to) {
    if (tr) { next = to; return; } if (same(to, now)) return; const a = now; if (!tap) tap = { x: W / 2, y: H - 80 };
    if (to.v === 'project' && a.v !== 'project' && shown !== to.i && !a.v) { shown = to.i; fill(to.i); EL.project.scrollTop = 0; }
    if (!a.v && to.v && to.v !== 'project') EL[to.v].scrollTop = 0;
    tr = { a, b: to, m: 0, T: !a.v || !to.v ? 1300 : ROOM[a.v] !== ROOM[to.v] ? 1150 : 850, fl: [], from: null }; film(); show(); if (calm()) { if (to.v === 'project' && shown !== to.i) { shown = to.i; fill(to.i); EL.project.scrollTop = 0; } arrive(); return; }
    plan(); show(); hush(1); kick();
  }
  function arrive() { const a = tr.a; now = tr.b; if (a.v && now.v && ROOM[a.v] !== ROOM[now.v]) scene.settle(); tr = null; show(); pose(); film(); focusIn(a); tap = null; kick(); if (now.v === 'projects') P.forEach((_, i) => poster(i)); if (now.v === 'project') { poster((now.i + 1) % P.length); poster((now.i + P.length - 1) % P.length); } if (next) { const n = next; next = null; move(n); } }
  let byKey = false; function focusIn(a) { if (!byKey) return; const el = !now.v ? $$('#tabs a')[Math.max(0, ROOM[a.v] - 1)] : now.v === 'projects' && a.v === 'project' ? $$('#rows a')[a.i] : EL[now.v].querySelector('h2'); if (el) { if (el.tagName === 'H2') el.tabIndex = -1; el.focus({ preventScroll: true }); } }

  // ---- addresses: every part has its own, and the browser's back button plays the move in reverse
  const at = (e) => (e && e.clientX ? { x: e.clientX, y: e.clientY } : null), depth = () => (history.state && history.state.n) || 0;
  function open(to, e, swap) { tap = at(e) || tap; if (same(to, next || (tr ? tr.b : now))) return; try { history[swap ? 'replaceState' : 'pushState']({ n: depth() + (swap ? 0 : 1) }, '', hashOf(to)); } catch (err) {} move(to); }
  const up = (e) => { tap = at(e); const cur = tr ? tr.b : now, to = cur.v === 'project' ? { v: 'projects', i: -1 } : { v: '', i: -1 }; if (!cur.v) return; if (depth() > 0 && !turned) history.back(); else { turned = false; open(to, e, true); } };
  let turned = false; addEventListener('popstate', () => { turned = false; move(parse(location.hash)); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const to = parse(a.getAttribute('href')); byKey = !e.clientX; open(to, e); });
  $('#back').onclick = up; addEventListener('keydown', (e) => { byKey = true; if ($('#cv').open) return; if (e.key === 'Escape') up(); if (now.v === 'project' && !tr && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) turn(e.key === 'ArrowRight' ? 1 : -1); }); addEventListener('pointerdown', () => { byKey = false; }, true);
  const turn = (s, e) => { turned = turned || depth() === 0; open({ v: 'project', i: (now.i + s + P.length) % P.length }, e, true); }; $('#p-prev').onclick = (e) => turn(-1, e); $('#p-next').onclick = (e) => turn(1, e);

  // ---- fingers: the picture answers, and the net, the people and the sun are doors too
  const ptr = { x: -999, y: -999, vx: 0, vy: 0, on: 0, down: false }; let d0 = null;
  addEventListener('pointermove', (e) => { ptr.vx = e.clientX - ptr.x; ptr.vy = e.clientY - ptr.y; if (Math.abs(ptr.vx) > 200) ptr.vx = ptr.vy = 0; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; if (d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 9) { d0.far = true; ptr.down = true; } if (e.pointerType === 'mouse' && !now.v && !tr && e.target.id === 'c') e.target.style.cursor = scene.hit(e.clientX, e.clientY) ? 'pointer' : ''; }, { passive: true });
  addEventListener('pointerdown', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; if (e.target.id === 'c') d0 = { x: e.clientX, y: e.clientY, far: false }; }, { passive: true });
  const lift = (e) => { ptr.down = false; if (e.pointerType !== 'mouse') ptr.on = .99; const d = d0; d0 = null; if (d && !d.far && e.type === 'pointerup' && !now.v && !tr) { const r = scene.hit(e.clientX, e.clientY); if (r) open({ v: ['', 'projects', 'about', 'hello'][r], i: -1 }, e); } };
  addEventListener('pointerup', lift, { passive: true }); addEventListener('pointercancel', lift, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = Math.min(ptr.on, .99); });

  // ---- the loop
  let last = 0, raf = 0;
  function draw(dt) {
    let k = deep(), rm = ROOM[(tr ? tr.b.v || tr.a.v : now.v)] || 0, from = 0; if (tr && tr.a.v && tr.b.v && ROOM[tr.a.v] !== ROOM[tr.b.v]) { from = ROOM[tr.a.v]; k = tr.m; }
    field.begin(); scene.frame(field, t, dt, k, rm, ptr, from); if (tr) { const m = !tr.b.v ? 1 - tr.m : tr.m; if (m > 0 && m < 1) for (const q of tr.fl) q.draw(field, m); } field.end(); pose();
    if (tr) { if (tr.a.v && tr.a.v !== tr.b.v) opacity(EL[tr.a.v], 0); if (tr.b.v) opacity(EL[tr.b.v], ss(.93, 1, tr.m)); }
  }
  function frame(time) {
    raf = 0; const gap = time - last; if (!tr && gap < pace) { raf = requestAnimationFrame(frame); return; } const dt = Math.min(.05, gap / 1000 || .016); last = time; if (!calm()) t += dt; if (ptr.on < 1) ptr.on = Math.max(0, ptr.on - dt * 1.4); ptr.vx *= .9; ptr.vy *= .9;
    if (tr) { tr.m = Math.min(1, tr.m + dt * 1000 / tr.T * (next ? 1.8 : 1)); } draw(dt); if (tr && tr.m >= 1) arrive();
    // too slow for this machine: first larger letters, then fewer pictures a second
    if (!tr) { const g = gap - (pace > 30 ? pace : 0); slow = g > 48 ? slow + 1 : Math.max(0, slow - .3); if (slow > (plain ? 8 : 25)) { slow = 0; if (quality < (plain ? 1.7 : 1.5)) { quality *= 1.2; build(); } else if (pace < 200) pace = pace < 60 ? 80 : 240; } }
    if (!document.hidden && (tr || !calm())) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { film(); wave(); kick(); }); if (calmQ.addEventListener) calmQ.addEventListener('change', kick);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth === W && Math.abs(innerHeight - H) < 90) { if (innerHeight !== H) { tB += innerHeight - H; pose(); } return; } build(); replan(); kick(); }, 160); });

  // ---- pause, and the waves: they start with the first tap or key, and remember being switched off
  const mb = $('#motion'), sb = $('#sound'); const mShow = () => { mb.setAttribute('aria-pressed', held); mb.textContent = held ? 'Play' : 'Pause'; }; mb.onclick = () => { held = !held; store.set('motion', held ? 'off' : 'on'); mShow(); film(); kick(); }; mShow();
  let au = null, want = store.get('waves') !== 'off', loud = 0, begun = false; const sShow = () => { sb.setAttribute('aria-pressed', want); sb.textContent = want ? 'Sound on' : 'Sound off'; }; sShow();
  const LEVEL = .6; function fade(to, ms) { clearInterval(fade.id); const a = au.volume, t0 = performance.now(); fade.id = setInterval(() => { const q = Math.min(1, (performance.now() - t0) / ms); try { au.volume = clamp(a + (to - a) * q); } catch (e) {} if (q >= 1) { clearInterval(fade.id); if (!to) au.pause(); } }, 40); }
  function wave() { if (!begun) return; if (!au) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} au = new Audio(); au.src = au.canPlayType('audio/webm; codecs="opus"') === 'probably' ? 'audio/shore.webm' : 'audio/shore.m4a'; au.loop = true; au.volume = 0; } if (want && !document.hidden) { const q = au.play(); if (q) q.then(() => fade(LEVEL, 900)).catch(() => { begun = false; }); } else fade(0, 300); }
  const hush = () => { if (au && want && !au.paused) { fade(.95, 350); setTimeout(() => { if (want && !document.hidden) fade(LEVEL, 1600); }, 500); } };
  for (const n of ['pointerup', 'keydown']) addEventListener(n, (e) => { if (begun || (e.target.closest && e.target.closest('#sound'))) return; begun = true; if (want) wave(); }, true);
  sb.onclick = () => { if (!begun) { begun = true; want = !want ? true : false; } else want = !want; store.set('waves', want ? 'on' : 'off'); sShow(); wave(); };

  // ---- small things
  $('#copy').onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText('contact@alengeorge.com'); b.textContent = 'Copied'; $('#said').textContent = 'Address copied'; } catch (err) { b.textContent = 'Press and hold to copy'; } setTimeout(() => { b.textContent = 'Copy'; }, 2200); };
  const cv = $('#cv'); $('#resume').onclick = (e) => { if (!cv.showModal || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (!$('#cvSheet').firstChild) { const m = new Image(); m.src = 'files/Alen-George-Resume.webp'; m.width = 1400; m.height = 1812; m.alt = 'Alen George, resume. The PDF above has the same text.'; $('#cvSheet').append(m); } cv.showModal(); }; $('#cvClose').onclick = () => cv.close(); cv.onclick = (e) => { if (e.target === cv) cv.close(); };
  // guess the flag
  const fg = $('#flagGame'), gb = $('#geoBtn'); let F = null, sheet = null, ask = null;
  const load = () => F ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/flags.js?v=1'; s.onload = () => { F = window.FLAGS; sheet = new Image(); sheet.onload = ok; sheet.onerror = no; sheet.src = F.url; }; s.onerror = no; document.head.append(s); });
  function flag() { const n = F.list.length, i = Math.random() * n | 0, set = new Set([i]); while (set.size < 4) set.add(Math.random() * n | 0); ask = i; const g = $('#flagCv').getContext('2d'), q = F.w + F.gutter; g.clearRect(0, 0, 40, 30); g.drawImage(sheet, (i % F.cols) * q, Math.floor(i / F.cols) * (F.h + F.gutter), F.w, F.h, 0, 0, 40, 30); $('#flagRes').textContent = ''; $('#flagOpts').replaceChildren(...[...set].sort((a, b) => hash(a, i) - hash(b, i)).map((j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = F.list[j][1]; b.onclick = () => { if (ask === null) return; ask = null; b.className = j === i ? 'yes' : 'no'; $('#flagRes').textContent = j === i ? 'Yes, ' + F.list[i][1] + '.' : 'No, this is ' + F.list[i][1] + '.'; }; return b; })); }
  gb.onclick = () => { const on = fg.hidden; fg.hidden = !on; gb.setAttribute('aria-expanded', on); if (on) load().then(() => { flag(); fg.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }).catch(() => { fg.hidden = true; F = null; }); }; $('#flagNext').onclick = flag;

  // ---- begin, straight in the right part when the address names one
  const start = () => { now = parse(location.hash); if (now.v === 'project') { shown = now.i; fill(now.i); } try { history.replaceState({ n: 0 }, ''); } catch (e) {} build(); show(); draw(0); pose(); body.classList.remove('wait'); body.classList.add('ready'); film(); kick(); if (now.v === 'projects') P.forEach((_, i) => poster(i)); };
  const f = document.fonts, wait = f ? Promise.race([Promise.all([f.load('600 40px "IBM Plex Mono"'), f.load('500 16px "IBM Plex Mono"'), f.load('40px "Patrick Hand"')]), new Promise((ok) => setTimeout(ok, 2500))]) : Promise.resolve(); wait.then(start, start);
  if (/[?&]stat/.test(location.search)) { const s = $('#said'); s.className = ''; s.style.cssText = 'position:fixed;left:4px;top:40%;z-index:9;font-size:11px;max-width:60vw'; addEventListener('error', (e) => { s.textContent += ' ERR ' + e.message + ' ' + e.lineno; }); addEventListener('unhandledrejection', (e) => { s.textContent += ' REJ ' + e.reason; }); }
})();
