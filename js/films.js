/* The project films. Each one is drawn live on a stage of 90 x 45 characters (js/films/*.js) while its page is open:
   window.Films.name = { dur: seconds in one loop, still: the moment shown when motion is off, draw(K, t) }.
   draw() sets every cell of the stage for the moment t (0 to dur) and must land back where it began, so the loop has no seam.
   K speaks in cells: x is a column, y is a row, both may be fractions for lines and shapes. */
window.Films = window.Films || {};
window.FilmStage = (cv) => {
  const C = 90, R = 45, G = Glyph.make(cv, { flat: true, again: () => last && show(...last) }); let last = null;
  const K = {
    C, R, G, rgb: Glyph.rgb, mix: Glyph.mix,
    // the whole stage, or a block of it: character by function or string, ink, paper
    fill(c, r, w, h, s, ink, paper, a = 1) { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) G.put(x, y, Glyph.code(typeof s === 'function' ? s(x, y) : s[(x + y * 3) % s.length]), Glyph.rgb(ink), paper ? Glyph.rgb(paper) : null, a); },
    put(c, r, s, ink, paper, a = 1) { G.put(Math.round(c), Math.round(r), Glyph.code(s), Glyph.rgb(ink), paper ? Glyph.rgb(paper) : null, a); },
    text(c, r, s, ink, paper, a = 1) { c = Math.round(c); r = Math.round(r); for (let i = 0; i < s.length; i++) if (s[i] !== ' ' || paper) G.put(c + i, r, Glyph.code(s[i]), Glyph.rgb(ink), paper ? Glyph.rgb(paper) : null, a); },
    // a hand-set piece: { rows, tone, ink: { key: [character, paper] } }
    stamp(art, c, r, a = 1) { G.stamp(Math.round(c), Math.round(r), art, art.ink, a); },
    // strokes and shapes; o as in js/glyph.js ink(): fill(c, r) picks the letter of a full cell, lit its colour, pad how far the paper leans
    ink(colour, o) { G.ink(colour, o); return K; }, done() { G.done(); return K; },
    line(x0, y0, x1, y1, w = .16) { G.line(x0 * G.cw, y0 * G.ch, x1 * G.cw, y1 * G.ch, w * G.cw); return K; },
    curve(x0, y0, cx, cy, x1, y1, w = .16, n = 14) { G.curve(x0 * G.cw, y0 * G.ch, cx * G.cw, cy * G.ch, x1 * G.cw, y1 * G.ch, w * G.cw, n); return K; },
    // a thin rope or edge, one character thick: every cell takes the character of the line's own slope
    rope(x0, y0, x1, y1, ink, a = 1) { const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), sl = dy / (Math.abs(dx) + 1e-6) * Math.sign(dx || 1); let k = -1; for (let i = 0; i <= n; i++) { const x = x0 + dx * i / n, y = y0 + dy * i / n, c = Math.floor(x), r = Math.floor(y), f = y - r; if (c + r * C === k) continue; k = c + r * C; G.put(c, r, Glyph.code(Math.abs(sl) < .42 ? (f < .3 ? "'" : f < .72 ? '-' : '_') : Math.abs(sl) > 2.4 ? '|' : sl > 0 ? '\\' : '/'), Glyph.rgb(ink), null, a); } return K; },
    oval(x, y, rx, ry) { G.oval(x * G.cw, y * G.ch, rx * G.cw, ry * G.ch); return K; },   // rx in columns, ry in rows: a round thing has ry = rx * .6
    poly(p) { G.poly(p.map((v, i) => v * (i & 1 ? G.ch : G.cw))); return K; }
  };
  // always exactly 90 x 45 cells, set a touch larger than shown, so the page scales them down cleanly
  function size(w) { const d = window.devicePixelRatio || 1, X = Math.ceil(w / C * d), Y = Math.round(X * 1.667); G.size(C * X / d - .01, R * Y / d - .01, X / d); cv.style.width = cv.style.height = ''; }
  function show(film, t) { last = [film, t]; if (!G.cols) return; film.draw(K, t); G.show(); }
  return { size, show, K, free: () => G.free() };
};
