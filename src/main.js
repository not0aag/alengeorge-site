/* Builds the scene for this window and plays one summer day in it, round and round. */
(async () => {
  const cv = document.getElementById('sky'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  try { await Promise.race([document.fonts.load('600 116px "IBM Plex Mono"'), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  const FROM = SKY.secondOf(5); // the film opens at five in the morning, the city lights still on, just before sunrise
  let S, G, c = cv, size = [0, 0], at = 0, last = 0, raf = 0, warm = 0, easy = 0;
  const build = () => {
    const w = innerWidth, h = Math.max(innerHeight, document.documentElement.clientHeight), dpr = Math.min(devicePixelRatio || 1, 3); size = [w, h];
    const n = c.cloneNode(false); c.replaceWith(n); c = n; S = SKY.build(w, h, dpr); S.hour = SKY.hourAt(FROM + at); SKY.frame(S, at);
    G = SKY.screen(c, S); warm = 24; easy = 0;
  };
  const hour = /[?&]h=/.test(location.search) ? +new URLSearchParams(location.search).get('h') : null; // ?h=18 shows six in the evening, standing still
  // The first pictures are drawn while the screen is still dark and time stands still (warm), until they come easily: so the film fades in without a stutter.
  // about 30 pictures a second. The clock counts only time that was really shown, so a hidden tab or a slow moment never makes anything jump
  const tick = now => { raf = requestAnimationFrame(tick); const d = now - last; if (!G || d < 31) return; last = now;
    if (warm > 0) { const a = performance.now(); SKY.frame(S, at); G.draw(at ? Math.min(1, at / 1.1) : 0); easy = performance.now() - a < 24 ? easy + 1 : 0; warm = easy > 7 ? 0 : warm - 1; return; }
    at += Math.min(d, 100) / 1000; S.hour = SKY.hourAt(FROM + at); SKY.frame(S, at); G.draw(Math.min(1, at / 1.1)); };
  const go = () => { cancelAnimationFrame(raf); if (!G) return; if (hour != null || calm.matches) { S.hour = hour == null ? 20.9 : hour % 24; SKY.frame(S, 12); G.draw(1); } else if (!document.hidden) raf = requestAnimationFrame(tick); };
  build(); go(); calm.addEventListener('change', go); document.addEventListener('visibilitychange', go);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { const dw = Math.abs(innerWidth - size[0]), dh = innerHeight - size[1]; if (dw < 2 && dh <= 0 && dh > -140 && matchMedia('(pointer: coarse)').matches) return; build(); go(); }, 160); });
})();
