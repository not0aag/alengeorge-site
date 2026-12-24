/* Builds the scene for this window and keeps it alive, gently. */
(async () => {
  const cv = document.getElementById('sky'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  try { await Promise.race([document.fonts.load('600 116px "IBM Plex Mono"'), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  let S, G, c = cv, size = [0, 0], t0 = 0, last = 0, raf = 0;
  const build = () => {
    const w = innerWidth, h = Math.max(innerHeight, document.documentElement.clientHeight), dpr = Math.min(devicePixelRatio || 1, 3); size = [w, h];
    const n = c.cloneNode(false); c.replaceWith(n); c = n; S = SKY.build(w, h, dpr); SKY.frame(S, 0);
    G = SKY.screen(c, S); if (!G) { const k = 2, im = SKY.toRGBA(S, k), n2 = c.cloneNode(false); c.replaceWith(n2); c = n2; c.width = im.W; c.height = im.H; c.style.width = S.L.cols * S.L.cw + 'px'; c.style.height = S.L.rows * S.L.ch + 'px'; c.getContext('2d').putImageData(new ImageData(im.data, im.W, im.H), 0, 0); }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(build, 300); });
  };
  const still = /[?&]t=/.test(location.search) ? +new URLSearchParams(location.search).get('t') : null;
  const tick = now => { raf = requestAnimationFrame(tick); if (!G || now - last < 32) return; last = now; if (!t0) t0 = now; const s = (now - t0) / 1000; SKY.frame(S, s); G.draw(Math.min(1, s / 1.1)); };
  const go = () => { cancelAnimationFrame(raf); if (!G) return; if (still != null || calm.matches) { SKY.frame(S, still || 0); G.draw(1); } else if (!document.hidden) raf = requestAnimationFrame(tick); };
  build(); go(); calm.addEventListener('change', go); document.addEventListener('visibilitychange', go);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { const dw = Math.abs(innerWidth - size[0]), dh = innerHeight - size[1]; if (dw < 2 && dh <= 0 && dh > -140 && matchMedia('(pointer: coarse)').matches) return; build(); go(); }, 160); });
})();
