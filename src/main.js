/* Builds the scene for this window and keeps it alive, gently. */
(async () => {
  const cv = document.getElementById('sky'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  try { await Promise.race([document.fonts.load('600 116px "IBM Plex Mono"'), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  let S, G, c = cv, size = [0, 0], at = 0, last = 0, raf = 0;
  const build = () => {
    const w = innerWidth, h = Math.max(innerHeight, document.documentElement.clientHeight), dpr = Math.min(devicePixelRatio || 1, 3); size = [w, h];
    const n = c.cloneNode(false); c.replaceWith(n); c = n; S = SKY.build(w, h, dpr); SKY.frame(S, 0);
    G = SKY.screen(c, S);
  };
  const still = /[?&]t=/.test(location.search) ? +new URLSearchParams(location.search).get('t') : null;
  // about 30 pictures a second. The clock counts only time that was really shown, so a hidden tab or a slow moment never makes anything jump
  const tick = now => { raf = requestAnimationFrame(tick); const d = now - last; if (!G || d < 31) return; last = now; at += Math.min(d, 100) / 1000; SKY.frame(S, at); G.draw(Math.min(1, at / 1.1)); };
  const go = () => { cancelAnimationFrame(raf); if (!G) return; if (still != null || calm.matches) { SKY.frame(S, still || 0); G.draw(1); } else if (!document.hidden) raf = requestAnimationFrame(tick); };
  build(); go(); calm.addEventListener('change', go); document.addEventListener('visibilitychange', go);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { const dw = Math.abs(innerWidth - size[0]), dh = innerHeight - size[1]; if (dw < 2 && dh <= 0 && dh > -140 && matchMedia('(pointer: coarse)').matches) return; build(); go(); }, 160); });
})();
