/* The page. The city stays behind everything; scrolling moves the camera through it.
   GSAP moves the camera, the lights and the letters. ScrollTrigger says where on the page we are. Flip opens a screen large. */
(async () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, calm = root.classList.contains('calm'), M = SKY.mood, P = window.PROJECTS;
  gsap.registerPlugin(ScrollTrigger, Flip, ScrambleTextPlugin); ScrollTrigger.config({ ignoreMobileResize: true });
  try { await Promise.race([document.fonts.load('600 116px "IBM Plex Mono"'), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  $('#motion').textContent = calm ? 'Play' : 'Pause'; $('#motion').setAttribute('aria-pressed', calm); $('#motion').setAttribute('aria-label', calm ? 'Turn motion on' : 'Pause motion');
  $('#motion').onclick = () => { try { localStorage.setItem('motion', root.classList.contains('calm') ? 'on' : 'off'); } catch (e) {} location.reload(); };
  if (calm && matchMedia('(prefers-reduced-motion: reduce)').matches) $('#motion').hidden = true;

  // a border drawn with + - |
  { const c = document.createElement('canvas'); c.width = c.height = 90; const g = c.getContext('2d'); g.font = '600 34px "IBM Plex Mono"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5d6fa6'; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { if (x === 1 && y === 1) continue; const s = x === 1 ? '-' : y === 1 ? '|' : '+'; if (s === '-') g.fillStyle = '#4a5a8c'; else g.fillStyle = s === '+' ? '#a9b9ec' : '#4a5a8c'; g.fillText(s, x * 30 + 15, y * 30 + 16); } root.style.setProperty('--frame', `url(${c.toDataURL()})`); }

  // ---- the city behind the page
  let cv = $('#sky'), cv2 = null, near2 = null, S, G, L, vw, vh, dpr; const cam = { x: 0, y: 0, s: 1, drift: 0, d: 1 };
  const lvh = () => { const b = $('#stage').getBoundingClientRect(); return Math.max(innerHeight, Math.round(b.height)); };
  // while the camera moves the whole city is one stretched picture; once it stands still, the part in view is drawn again with letters of that size
  const blur = () => { if (cv2) { cv2.remove(); cv2 = null; } near2 = null; };
  const sharpen = () => { blur(); if (cam.s < 1.05) return; place(); const c0 = Math.max(0, Math.floor(-cam.px / cam.s / L.cw) - 3), r0 = Math.max(0, Math.floor(-cam.py / cam.s / L.ch) - 3), cols = Math.min(L.cols - c0, Math.ceil(vw / cam.s / L.cw) + 7), rows = Math.min(L.rows - r0, Math.ceil(vh / cam.s / L.ch) + 7), w = cols * L.cw * cam.s, h = rows * L.ch * cam.s, k = Math.min(dpr, 2);
    cv2 = document.createElement('canvas'); cv2.id = 'near'; cv2.setAttribute('aria-hidden', 'true'); cv.after(cv2); near2 = SKY.screen(cv2, S, { c0, r0, cols, rows, dw: Math.round(L.cw * cam.s * k), dh: Math.round(L.ch * cam.s * k), w, h }); cv2.style.transform = `translate3d(${cam.px + c0 * L.cw * cam.s}px,${cam.py + r0 * L.ch * cam.s}px,0)`; near2.draw(1); gsap.fromTo(cv2, { opacity: 0 }, { opacity: 1, duration: .3, ease: 'none' }); };
  const build = () => { vw = root.clientWidth; vh = lvh(); const n = cv.cloneNode(false); cv.replaceWith(n); cv = n; dpr = Math.min(devicePixelRatio || 1, 3); S = SKY.build(vw, vh, dpr); L = S.L; blur(); SKY.frame(S, 0); G = SKY.screen(cv, S); };
  const place = () => { const W = L.cols * L.cw, H = L.rows * L.ch, x = Math.min(0, Math.max(vw - W * cam.s, cam.x)), y = Math.max(vh - H * cam.s, cam.y + cam.drift * cam.d); cv.style.transform = `translate3d(${x}px,${y}px,0) scale(${cam.s})`; cam.px = x; cam.py = y; };
  // a view: the map point (x, y) of the city stands at (ax, ay) of the window, s times larger
  const view = (x, y, s0, ax, ay, s = Math.round(s0 * L.dw) / L.dw) => ({ x: ax * vw - (L.col(x) + .5) * L.cw * s, y: ay * vh - L.row(y) * L.ch * s, s });
  const small = () => vw <= 760, tall = () => vh > vw;
  const TOWERS = () => tall() ? [['qq1', '#ffc56e'], ['festival', '#74e6c8'], ['qq3', '#ffc56e'], ['ritz', '#a9c8ff'], ['simcoe', '#ffcf5c'], ['wing1', '#74e6c8'], ['wing2', '#74e6c8'], ['delta', '#79aaff'], ['york18', '#ffc56e']] : [['dome', '#7da2ff'], ['ritz', '#a9c8ff'], ['simcoe', '#ffcf5c'], ['ice', '#ffd35e'], ['tenyork', '#ffe2ac'], ['fcp', '#ff7d86'], ['stregis', '#b795ff'], ['pinnacle', '#74e6c8'], ['sky', '#a3b8ff']];
  const box = (x0, x1, y1, y0) => [Math.round(L.col(x0)), Math.round(L.col(x1)), Math.round(L.row(y1)), Math.round(L.row(y0))];
  const STOP = { home: () => [{ x: 0, y: 0, s: 1 }, 0, null],
    fire: () => [view(10, -51, small() ? 2 : 2.7, small() ? .5 : .76, small() ? .2 : .5), .45, box(-6, 26, -44, -66)],
    park: () => [view(small() ? 44 : 47, -42, small() ? 1.9 : 2.5, small() ? .5 : .24, small() ? .2 : .5), .45, box(32, 66, -30, -50)],
    fair: () => tall() ? [view(26, -57, 1.9, .5, .22), .45, box(12, 40, -48, -68)] : [view(121, -52, 2.6, .74, .52), .45, box(104, 142, -36, -66)],
    edge: () => [view(0, small() ? 66 : 62, small() ? 2.4 : 3, small() ? .5 : .22, small() ? .24 : .5), .72, box(-7, 7, 110, -3)] };
  // the towers in the east stand on the right of the window, with the screen on the left
  const east = i => !tall() && L.col(SKY.SIZE[TOWERS()[i % 9][0]][0]) / L.cols > .62;
  const tower = i => { const [id] = TOWERS()[i % 9], z = SKY.SIZE[id], w = z[1] / 2 + .6, s = tall() ? (small() ? 1.9 : 1.7) : id === 'dome' ? 1.75 : 2.3; return [tall() ? view(z[0], z[2], s, .5, small() ? .17 : .2) : view(z[0], id === 'sky' ? 44 : Math.max(9, z[2] * .52), s, east(i) ? .81 : .2, .52), .8, [Math.round(L.col(z[0] - w)), Math.round(L.col(z[0] + w)), Math.round(L.row(Math.max(z[2], z[5]) + 4)), L.wl + 16]]; };
  let at = 'home', moving = false; const look = k => typeof k === 'number' ? tower(k) : STOP[k]();
  const go = (k, d = 1.5) => { if (k === at && d) return; const far = typeof k !== typeof at; at = k; const [v, dim, b] = look(k); gsap.killTweensOf(cam, 'x,y,s,d'); gsap.killTweensOf(M, 'dim,sign'); const sign = k === 'home' ? 1 : 0; if (!d) { Object.assign(cam, v, { d: sign }); Object.assign(M, { dim, box: b, sign }); sharpen(); return; }
    if (cv2) { const old = cv2; cv2 = near2 = null; gsap.to(old, { opacity: 0, duration: .12, onComplete: () => old.remove() }); } moving = true; gsap.to(M, { sign, duration: sign ? 1.2 : .5, delay: sign ? .7 : 0, ease: 'none' });
    gsap.to(cam, { x: v.x, y: v.y, s: v.s, d: sign, duration: far ? d * 1.15 : d, ease: 'power3.inOut', onComplete: () => { moving = false; sharpen(); } }); gsap.timeline().to(M, { dim: Math.min(.5, dim), duration: d * .35, ease: 'power1.in', onComplete: () => { M.box = b; } }).to(M, { dim, duration: d * .6, ease: 'power2.out' }); };

  build();
  // ---- calm: one still picture, every project in a plain list
  const code = p => 'https://github.com/not0aag/' + p.name, fill = p => `<h3>${p.title || p.name}</h3><p class="intro">${p.intro}</p><p class="num"><b>${p.num[0]}</b><span>${p.num[1]}</span></p><p class="tags">${p.tags.join(', ')}</p><p class="acts">${p.demoUrl ? `<a class="go" href="${p.demoUrl}" target="_blank" rel="noopener">Try it<span class="sr"> (${p.title || p.name}, opens in new tab)</span></a>` : ''}<a class="go dimmer" href="${code(p)}" target="_blank" rel="noopener">Code<span class="sr"> (${p.title || p.name}, opens in new tab)</span></a></p>`;
  let copyWait; $('#copy').onclick = async () => { const t = 'contact@alengeorge.com'; try { await navigator.clipboard.writeText(t); $('#copied').textContent = 'Address copied'; if (calm) $('#copy').textContent = 'Copied'; else gsap.to('#copy', { duration: .5, scrambleText: { text: 'Copied', chars: '+=*#', speed: .6 } }); } catch (e) { $('#copy').textContent = 'Select it'; } clearTimeout(copyWait); copyWait = setTimeout(() => { $('#copy').textContent = 'Copy'; }, 2200); };
  let wait; const onSize = f => addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { const dw = Math.abs(root.clientWidth - vw), dh = Math.abs(lvh() - vh); if (dw < 2 && dh < 2) return; build(); f(); }, 180); });
  if (calm) {
    $('#deck').classList.remove('box'); $('#deck').innerHTML = P.map(p => `<article class="card box" id="p-${p.name}"><div class="tube"><video src="vid/${p.demo}.mp4" poster="vid/${p.demo}.png" preload="none" controls muted playsinline loop aria-label="${p.title || p.name}: ${p.line}"></video></div><div class="note">${fill(p)}</div></article>`).join(''); $$('[data-proj]').forEach(a => a.href = '#p-' + a.dataset.proj);
    G.draw(1); onSize(() => G.draw(1)); return; }

  // ---- projects: one screen, nine towers
  root.style.setProperty('--n', P.length); const deck = $('#deck'); deck.classList.add('box'); deck.innerHTML = '<div class="tube" id="tube" role="button" tabindex="0" aria-label="Open the video large"><video id="vid" muted playsinline loop preload="none"></video></div><div class="note" id="note" aria-live="polite"></div>';
  $('#floors').innerHTML = P.map((p, i) => `<li><button type="button" data-i="${i}" aria-label="${p.title || p.name}">${i + 1}</button></li>`).join('');
  const vid = $('#vid'), tubeEl = $('#tube'), note = $('#note'), tube = new Tube(tubeEl, vid), pics = P.map(() => null), pic = i => pics[i] || (pics[i] = Object.assign(new Image(), { src: `vid/${P[i].demo}.png` })); let cur = -1, near = false, turn;
  const swap = i => { vid.poster = `vid/${P[i].demo}.png`; vid.src = `vid/${P[i].demo}.mp4`; vid.style.opacity = 1; if (near && !document.hidden) vid.play().catch(() => {}); };
  const words = (i, quick) => { const p = P[i]; note.innerHTML = fill(p); deck.style.setProperty('--c', TOWERS()[i % 9][1]); if (quick) return; const h = note.querySelector('h3'), b = note.querySelector('.num b'), name = h.textContent, num = b.textContent; h.style.minHeight = h.offsetHeight + 'px';
    gsap.from(h, { duration: .8, scrambleText: { text: '', chars: '#%=+*xo-', speed: .5 }, ease: 'none', onComplete: () => { h.textContent = name; } }); h.setAttribute('aria-label', name); gsap.from(note.querySelectorAll('.intro, .num span, .tags, .acts'), { opacity: 0, x: 14, duration: .5, stagger: .06, delay: .15, ease: 'power2.out' });
    const n = num.match(/[\d.,]+/g), last = n[n.length - 1], v = parseFloat(last.replace(/,/g, '')), dec = (last.split('.')[1] || '').length, o = { v: 0 }, j = num.lastIndexOf(last); b.setAttribute('aria-label', num); gsap.to(o, { v, duration: 1, delay: .15, ease: 'power2.out', onUpdate: () => { b.textContent = num.slice(0, j) + o.v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + num.slice(j + last.length); }, onComplete: () => { b.textContent = num; } }); };
  const show = async (i, quick) => { if (i === cur) return; const first = cur < 0; cur = i; if (deck.classList.contains('west') !== east(i)) { const st = Flip.getState(deck); deck.classList.toggle('west', east(i)); if (!quick && !first) Flip.from(st, { duration: 1.2, ease: 'power3.inOut', simple: true }); } $$('#floors button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); words(i, quick || first); const im = pic(i); if (i + 1 < P.length) pic(i + 1); turn && turn.kill(); if (first) { swap(i); }
    try { await im.decode(); } catch (e) {} if (cur !== i) return; tube.a = tube.m > .5 && tube.b ? (tube.k > .5 ? tube.b : tube.a) : tube.sample(vid.readyState > 1 ? vid : pic(first ? i : i)) || tube.b; tube.b = tube.sample(im); tube.k = 0;
    turn = gsap.timeline().to(tube, { m: 1, duration: first ? .01 : .28, ease: 'power1.in' }).call(() => { if (!first) swap(i); }).to(tube, { k: 1, duration: .55, ease: 'none' }).to(tube, { m: 0, duration: .5, ease: 'power1.out' }, '+=.12'); };
  const jump = i => { const w = $('#projects'), travel = w.offsetHeight - innerHeight; scrollTo({ top: w.offsetTop + travel * ((i + .5) / P.length), behavior: 'smooth' }); };
  $('#floors').onclick = e => { const b = e.target.closest('button'); if (b) jump(+b.dataset.i); };
  $$('[data-proj]').forEach(a => a.onclick = e => { e.preventDefault(); jump(P.findIndex(p => p.name === a.dataset.proj)); });

  // ---- the screen opens large, and goes back where it came from
  const big = document.createElement('dialog'); big.className = 'big'; big.setAttribute('aria-label', 'Project video'); big.innerHTML = '<button class="x" type="button">[Close]</button>'; document.body.appendChild(big);
  const pulse = () => { tube.size(); tube.a = tube.b = tube.sample(vid.readyState > 1 ? vid : pic(cur)); tube.k = 1; turn && turn.kill(); turn = gsap.timeline().set(tube, { m: 1 }).to(tube, { m: 0, duration: .7, delay: .25, ease: 'power1.inOut' }); };
  const open = () => { if (big.open) return shut(); const st = Flip.getState(tubeEl); big.showModal(); big.appendChild(tubeEl); pulse(); vid.play().catch(() => {}); Flip.from(st, { duration: .75, ease: 'power3.inOut', scale: false }); };
  const shut = () => { if (!big.open) return; const st = Flip.getState(tubeEl); deck.prepend(tubeEl); big.close(); pulse(); vid.play().catch(() => {}); tubeEl.style.zIndex = 5; deck.style.overflow = 'visible'; Flip.from(st, { duration: .6, ease: 'power3.inOut', onComplete: () => { gsap.set(tubeEl, { clearProps: 'all' }); } }); tubeEl.focus({ preventScroll: true }); };
  tubeEl.onclick = open; tubeEl.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; big.addEventListener('cancel', e => { e.preventDefault(); shut(); }); big.addEventListener('click', e => { if (e.target === big || e.target.className === 'x') shut(); });

  // ---- where we are on the page
  words(0, true);
  const wire = () => {
    ScrollTrigger.create({ trigger: '#projects', start: 'top 62%', end: 'bottom 45%', onToggle: s => { near = s.isActive; if (near) { if (cur < 0) show(0); vid.play().catch(() => {}); } else vid.pause(); } });
    ScrollTrigger.create({ trigger: '#projects', start: 'top 62%', onLeaveBack: () => go('home') });
    ScrollTrigger.create({ trigger: '#projects', start: 'top 62%', end: 'bottom bottom', onEnter: () => go(Math.max(0, cur)), onEnterBack: () => { go(P.length - 1); show(P.length - 1); } });
    ScrollTrigger.create({ trigger: '#projects', start: 'top top', end: 'bottom bottom', onUpdate: s => { const i = Math.min(P.length - 1, Math.floor(s.progress * P.length)); if (i !== cur) { show(i); go(i); } } });
    $$('.about .box, .hello .box').forEach(b => { ScrollTrigger.create({ trigger: b, start: 'top 85%', end: 'bottom 15%', onToggle: s => { if (s.isActive) go(b.dataset.cam); } });
      gsap.from(b, { opacity: 0, y: 70, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 84%', toggleActions: 'play none none reverse' } });
      b.querySelectorAll('[data-type]').forEach(h => { const t = h.textContent; h.setAttribute('aria-label', t); gsap.from(h, { duration: 1, ease: 'none', scrambleText: { text: '', chars: '#%=+*xo-', speed: .5 }, onComplete: () => { h.textContent = t; }, scrollTrigger: { trigger: h, start: 'top 82%', toggleActions: 'play none none reset' } }); h.style.minHeight = '1.15em'; });
      const li = b.querySelectorAll('li, .links a'); if (li.length) gsap.from(li, { opacity: 0, x: -18, duration: .5, stagger: .07, ease: 'back.out(1.6)', scrollTrigger: { trigger: li[0], start: 'top 86%', toggleActions: 'play none none reverse' } }); });
    // small scroll-tied moves: the picture drifts a little against the page, the first words leave with the sign
    gsap.fromTo(cam, { drift: 0 }, { drift: () => -vh * .16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 40%', scrub: true, invalidateOnRefresh: true } });
    gsap.to('#role, #down', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top -4%', end: 'top -38%', scrub: true } });
    ScrollTrigger.create({ trigger: '.hero', start: 'top -30%', onEnter: () => gsap.to('#home', { opacity: 1, duration: .7, scrambleText: { text: 'Alen George', chars: '#%=+*xo-', speed: .5 }, overwrite: true }), onLeaveBack: () => gsap.to('#home', { opacity: 0, duration: .3, overwrite: true }) });
    $$('.bar nav a').forEach(a => ScrollTrigger.create({ trigger: a.getAttribute('href'), start: 'top 50%', end: 'bottom 50%', onToggle: s => s.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') })); };
  const role = () => { const z = S.sign, r = $('#role'); r.style.left = z.x0 * L.cw + 2 + 'px'; r.style.top = (z.y1 + (tall() ? 2 : 1.6)) * L.ch + 'px'; };
  role(); wire(); onSize(() => { role(); if (cur >= 0) { deck.classList.toggle('west', east(cur)); deck.style.setProperty('--c', TOWERS()[cur % 9][1]); } tube.size(); const k = at; at = null; go(k, 0); ScrollTrigger.refresh(); });

  // ---- the pointer carries a lamp; a touch on the water leaves rings
  const cell = e => [(e.clientX - cam.px) / cam.s / L.cw, (e.clientY - cam.py) / cam.s / L.ch];
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; [M.px, M.py] = cell(e); const on = e.target.closest('.box, .bar, dialog') ? 0 : 1; if (on !== M.want) { M.want = on; gsap.to(M, { lamp: on, duration: .5, overwrite: 'auto' }); } }, { passive: true });
  document.addEventListener('pointerleave', () => { M.want = 0; gsap.to(M, { lamp: 0, duration: .6, overwrite: 'auto' }); });
  addEventListener('pointerdown', e => { if (e.target.closest('a, button, .box, dialog')) return; const [c, r] = cell(e); if (r >= L.wl && M.rings.length < 6) M.rings.push({ c, r, t: now }); if (e.pointerType === 'touch') { M.px = c; M.py = r; gsap.fromTo(M, { lamp: 1 }, { lamp: 0, duration: 1.4, overwrite: 'auto' }); } }, { passive: true });

  // ---- time. About 30 pictures a second is plenty for letters; nothing runs while the tab is hidden
  let now = 0, last = 0, raf = 0, base = 0; const tick = t => { raf = requestAnimationFrame(tick); place(); if (tube.m > .002 || tube.cv.style.display !== 'none') tube.draw(t / 1000); if (t - last < 31) return; if (last && t - last < 400) base += t - last; last = t; now = base / 1000; SKY.frame(S, now); (near2 && !(cv2.style.opacity < 1) ? near2 : G).draw(1); if (near2 && cv2.style.opacity < 1) near2.draw(1); };
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (document.hidden) vid.pause(); else { last = 0; raf = requestAnimationFrame(tick); if (near) vid.play().catch(() => {}); } });
  if (scrollY < 40 && !location.hash) { M.power = 0; gsap.set('#role, #down, .bar nav, #motion', { opacity: 0 }); const text = $('#role').textContent; gsap.timeline().to(M, { power: 1, duration: 2.6, ease: 'power1.inOut' }).to('#role', { opacity: 1, duration: .8, scrambleText: { text, chars: '#%=+*xo-', speed: .5 } }, 1.9).to('.bar nav, #motion, #down', { opacity: 1, duration: .5, stagger: .08 }, 2.2); }
  gsap.to('#down span', { opacity: .2, duration: .7, stagger: { each: .18, repeat: -1, yoyo: true } });
  raf = requestAnimationFrame(tick); window.__site = { go, cam, M, show, tube, get at() { return at; } };
})();
