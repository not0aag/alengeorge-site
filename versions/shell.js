/* The page around the art: real words, one canvas, one clock. Tapping Projects sends letters of the picture to where the
   words are going to stand; when they land, the real words take over. Going back plays the same thing the other way. */
(() => {
  const { GlyphField, Flight, clamp, lerp, ss, code } = Glyph, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const cv = $('#c'), nameEl = $('#name'), home = $('#home'), list = $('#list'), detail = $('#detail'), ol = $('#rows'), pick = $('#pick'), pause = $('#pause');
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)'); let held = false; const calm = () => calmQ.matches;
  // ---- the nine projects, as real text
  PROJECTS.forEach((p, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; const n = document.createElement('b'), s = document.createElement('span'); n.textContent = p.title || p.name; s.textContent = p.line; b.append(n, s); li.append(b); ol.append(li); });
  // ---- which version
  const V = window.VERSIONS; let ver = 0, scene = null, field = null, W = 0, H = 0;
  V.forEach((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.setAttribute('aria-label', 'Version ' + (i + 1) + ', ' + v.name); b.onclick = () => { if (i !== ver) swap(i); }; $('#nums').append(b); });
  function label() { $$('#nums button').forEach((b, i) => b.setAttribute('aria-current', i === ver)); $('#vname').textContent = V[ver].name; $('#vline').textContent = V[ver].line; }
  const hist = (f, ...a) => { try { history[f](...a); } catch (e) { /* some viewers do not allow it */ } };
  function build() {
    const v = V[ver]; W = innerWidth; H = innerHeight; const fresh = () => { const old = $('#c'), c = old.cloneNode(false); old.replaceWith(c); return c; };
    if (field && field.gl) { const x = field.gl.getExtension('WEBGL_lose_context'); const c = fresh(); field = null; if (x) x.loseContext(); }
    const make = (soft) => new GlyphField($('#c'), Object.assign(v.opt(W, H, quality), { soft }));
    try { field = make(plain); } catch (e) { plain = true; fresh(); field = make(true); }
    if (!field.gl && !plain) plain = true; if (plain && quality < 2) { quality = 2; field = make(true); }
    if (field.gl) { const c = field.cv; c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (field && field.cv === c) setTimeout(() => { build(); if (k > 0) plan(); kick(); }, 300); }); }
    field.resize(W, H, plain ? 1 : Math.max(1, (devicePixelRatio || 1) / quality)); const r = document.documentElement; r.dataset.v = v.id; for (const k in v.css || {}) r.style.setProperty('--' + k, v.css[k]);
    scene = v.make(field, W, H); placeName(); bindPtr($('#c'));
  }
  let fade = 0; function swap(i) { fade = 1; document.body.classList.add('swap'); setTimeout(() => { ver = i; k = kTo = d = dTo = 0; fl = f2 = null; show(); build(); label(); hist('replaceState', null, '', '#' + (i + 1)); document.body.classList.remove('swap'); kick(); }, calm() ? 0 : 260); }
  // ---- the name travels too: from where the version puts it, to the corner
  let nA, nB; function placeName() { const n = scene.name || {}; nameEl.style.transform = 'none'; nameEl.style.setProperty('--nc', n.color || '#fff1e4'); nameEl.style.setProperty('--ns', (n.size || W * .15) + 'px'); nameEl.classList.toggle('one', !!n.one); const b = nameEl.getBoundingClientRect(); nA = { x: (n.x ?? W / 2) - b.width / 2, y: (n.y ?? H * .2) - b.height / 2, s: 1 }; const s = Math.min(1, 26 / (n.size || 60)); nB = { x: W > 700 ? 40 : 18, y: 14, s: s * 1.15 }; }
  function moveName(e) { const s = lerp(nA.s, nB.s, e); nameEl.style.transform = `translate(${lerp(nA.x, nB.x, e)}px,${lerp(nA.y, nB.y, e)}px) scale(${s})`; const n = scene.name || {}; if (n.color2) nameEl.style.color = e > (n.flip || .5) ? n.color2 : n.color; }
  // ---- every letter of some real text, where it stands on the page
  function letters(root) { const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), R = document.createRange(); let t; while ((t = w.nextNode())) { const s = t.data; if (!s.trim()) continue; const cs = getComputedStyle(t.parentElement), z = parseFloat(cs.fontSize), c = cs.color.match(/[\d.]+/g).map(Number); for (let i = 0; i < s.length; i++) { const q = s.charCodeAt(i); if (q < 33 || q > 126) continue; R.setStart(t, i); R.setEnd(t, i + 1); const b = R.getBoundingClientRect(); if (b.bottom < -20 || b.top > H + 20 || !b.width) continue; out.push({ x: b.left + b.width / 2, y: b.top + b.height / 2 + z * .045, ch: q, r: c[0], g: c[1], b: c[2], a: 1, size: z, row: t.parentElement.closest('li') ? +t.parentElement.closest('button').dataset.i : -1, el: t.parentElement }); } } return out; }
  const rects = (sel) => $$(sel).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
  // ---- one clock per step: k home to list, d list to one project
  let k = 0, kTo = 0, d = 0, dTo = 0, fl = null, f2 = null, tap = { x: 0, y: 0 }, open = -1; const T1 = 1250, T2 = 850;
  function show() { const a = k > 0 || kTo > 0, b = d > 0 || dTo > 0; list.hidden = !a; document.body.classList.toggle('deep', a); detail.hidden = !b; home.inert = a; list.inert = !(kTo === 1 && dTo === 0); detail.inert = dTo !== 1; }
  function text(el, on) { el.style.opacity = on; }
  function plan() { const to = letters(list), extra = scene.decor ? scene.decor(rects('#rows button'), to.length) : [], from = scene.source(to.length + extra.length, tap); fl = new Flight(from, to.map((p) => ({ ...p, word: 1 })).concat(extra), Object.assign({ tap }, scene.flight || {})); }
  function go(e) { if (kTo === 1) return; tap = at(e, '#go'); kTo = 1; show(); list.scrollTop = 0; plan(); if (calm()) k = 1; sound('open'); hist('pushState', { s: 1 }, ''); kick(); setTimeout(() => $('#rows button').focus({ preventScroll: true }), 30); }
  function back(pop) { if (dTo === 1) { dTo = 0; two(); if (calm()) d = 0; show(); sound('back'); kick(); const b = $$('#rows button')[open]; if (b) setTimeout(() => b.focus({ preventScroll: true }), 30); } else if (kTo === 1) { kTo = 0; plan(); if (calm()) k = 0; show(); sound('back'); kick(); setTimeout(() => $('#go').focus({ preventScroll: true }), 30); } if (!pop && history.state && history.state.s) history.back(); }
  function two() { detail.hidden = false; const A = letters(list), B = letters(detail), t1 = $('#dt'); const a1 = A.filter((p) => p.row === open && p.el.tagName === 'B'), b1 = B.filter((p) => p.el === t1), a2 = A.filter((p) => !(p.row === open && p.el.tagName === 'B')), b2 = B.filter((p) => p.el !== t1); f2 = [new Flight(a1, b1, { tap, keep: true, spread: .12, bow: .05, lit: 160, streak: false }), new Flight(a2, b2, { tap, spread: .4, bow: .1, lit: 60 })]; }
  function openOne(i, e) { if (dTo === 1 || k < .98) return; const p = PROJECTS[i]; open = i; tap = at(e, null); $('#dt').textContent = p.title || p.name; $('#dl').textContent = p.tags.join(', '); $('#di').textContent = p.intro; $('#dn').textContent = p.num[0]; $('#dm').textContent = p.num[1]; const a = $('#try'); a.hidden = !p.demoUrl; if (p.demoUrl) a.href = p.demoUrl; $('#code').href = 'https://github.com/not0aag/' + p.name; dTo = 1; show(); two(); if (calm()) d = 1; sound('open'); hist('pushState', { s: 2 }, ''); kick(); setTimeout(() => $('#dback').focus({ preventScroll: true }), 30); }
  const at = (e, sel) => { if (e && e.clientX) return { x: e.clientX, y: e.clientY }; const b = (sel ? $(sel) : e && e.currentTarget || document.activeElement).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
  $('#go').onclick = go; $('#lback').onclick = () => back(); $('#dback').onclick = () => back(); ol.onclick = (e) => { const b = e.target.closest('button'); if (b) openOne(+b.dataset.i, e); };
  addEventListener('popstate', () => { const s = history.state && history.state.s || 0; if (s < (dTo === 1 ? 2 : kTo === 1 ? 1 : 0)) back(true); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });
  $$('.later').forEach((b) => b.onclick = () => { const n = $('#note'); n.textContent = 'Only Projects opens in these four versions.'; clearTimeout(n._t); n._t = setTimeout(() => n.textContent = '', 2600); });
  // ---- fingers: a soft push in the picture
  const ptr = { x: -999, y: -999, vx: 0, vy: 0, on: 0, down: false }; function bindPtr() { }
  addEventListener('pointermove', (e) => { ptr.vx = e.clientX - ptr.x; ptr.vy = e.clientY - ptr.y; if (Math.abs(ptr.vx) > 200) ptr.vx = ptr.vy = 0; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; }, { passive: true }); addEventListener('pointerdown', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; ptr.down = true; }, { passive: true }); addEventListener('pointerup', (e) => { ptr.down = false; if (e.pointerType !== 'mouse') ptr.on = .99; }, { passive: true }); document.addEventListener('pointerleave', () => ptr.on = .99);
  // ---- the loop
  let plain = false, t = 12, last = 0, raf = 0, quality = 1, slow = 0, stat = { n: 0, ms: 0, worst: 0 };
  function frame(now) {
    raf = 0; const moving = k !== kTo || d !== dTo, gap = now - last; if (!moving && gap < 30) { raf = requestAnimationFrame(frame); return; } const dt = Math.min(.05, gap / 1000 || .016); last = now; if (!held && !calm()) t += dt;
    if (k !== kTo) k = kTo > k ? Math.min(1, k + dt * 1000 / T1) : Math.max(0, k - dt * 1000 / T1); if (d !== dTo) d = dTo > d ? Math.min(1, d + dt * 1000 / T2) : Math.max(0, d - dt * 1000 / T2); if (ptr.on < 1) ptr.on = Math.max(0, ptr.on - dt * 1.4); ptr.vx *= .9; ptr.vy *= .9;
    const s0 = performance.now(); field.begin(); scene.frame(field, t, dt, k, d, ptr);
    if (fl && k > 0) { const o = fl.L; if (!fl.w) { fl.w = new Flight([], [], {}); fl.w.o = fl.o; fl.w.L = o.filter((q) => q.b.word); fl.x = new Flight([], [], {}); fl.x.o = Object.assign({}, fl.o); fl.x.L = o.filter((q) => !q.b.word); } if (d < 1) fl.x.draw(field, k, 1 - ss(0, .7, d)); if (k < 1) fl.w.draw(field, k); }
    if (f2 && d > 0 && d < 1) f2.forEach((q) => q.draw(field, d)); field.end();
    const ms = performance.now() - s0; stat.n++; stat.ms += ms; stat.worst = Math.max(stat.worst, ms); if (!moving) { slow = gap > 48 ? slow + 1 : Math.max(0, slow - .3); if (gap > 160) slow += 5; if (slow > 25 && quality < (plain ? 2.7 : 1.5)) { quality *= gap > 160 ? 1.4 : 1.22; slow = 0; build(); if (k > 0) plan(); } }
    const e = ss(.12, .9, k); moveName(e); nameEl.style.opacity = 1; home.style.opacity = 1 - ss(0, .25, k); text($('#lin'), k === 1 && d === 0 ? 1 : k < 1 ? ss(.93, 1, k) : 0); text($('#din'), d === 1 ? 1 : ss(.93, 1, d)); if (!moving) show();
    if (!document.hidden && (!(held || calm()) || k !== kTo || d !== dTo)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } }
  pause.onclick = () => { held = !held; pause.setAttribute('aria-pressed', held); pause.textContent = held ? 'Play' : 'Pause'; kick(); }; document.addEventListener('visibilitychange', kick); calmQ.addEventListener && calmQ.addEventListener('change', kick);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth === W && Math.abs(innerHeight - H) < 90) return; build(); if (k > 0) plan(); if (d > 0) two(); kick(); }, 160); }); list.addEventListener('scroll', () => { if (k === 1 && scene.decor) { clearTimeout(rz); rz = setTimeout(() => { plan(); kick(); }, 60); } }, { passive: true });
  const sound = (w) => { if (window.Tune) Tune.play(w); };
  window.__v = { stat: () => { const s = { ver: ver + 1, frames: stat.n, avg: +(stat.ms / Math.max(1, stat.n)).toFixed(2), worst: +stat.worst.toFixed(1), cells: field.n, gl: !!field.gl, k, d }; stat = { n: 0, ms: 0, worst: 0 }; return s; } };
  if (/[?&]stat/.test(location.search)) { addEventListener('error', (e) => { $('#say').textContent = 'ERR ' + e.message + ' ' + e.lineno; }); setInterval(() => { $('#say').textContent = JSON.stringify(__v.stat()); }, 1500); }
  ver = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1, 0, V.length - 1); show(); const start = () => { build(); label(); kick(); document.body.classList.remove('swap'); }; (document.fonts ? Promise.all([document.fonts.load('600 40px "IBM Plex Mono"'), document.fonts.load('500 16px "IBM Plex Mono"'), document.fonts.load('40px "Patrick Hand"')]) : Promise.resolve()).then(start, start);
})();
