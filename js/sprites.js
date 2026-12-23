/* The small pictures on the pages, each one set by hand in text characters (js/art/*.js).
   A picture is { cell: [w, h], ink: { key: [character colour, paper colour] }, frames: [[rows, tone], ...] }.
   rows are the characters; tone has the same shape and names the colours, one key per character.
   A space in both leaves the cell open, so the page shows through. */
window.Sprites = (() => {
  const D = {}, on = new Map(), FACE = (px) => `600 ${px}px "Plex Art", ui-monospace, Menlo, Consolas, monospace`;
  const add = (more) => Object.assign(D, more);
  const has = (name) => !!D[name];
  const frames = (name) => (D[name] ? D[name].frames.length : 1);
  const wide = (a) => a.w || (a.w = Math.max(...a.frames.map((f) => Math.max(...f[0].map((r) => r.length)))));
  const tall = (a) => a.h || (a.h = Math.max(...a.frames.map((f) => f[0].length)));
  const size = (name) => { const a = D[name]; return a ? [wide(a) * a.cell[0], tall(a) * a.cell[1]] : [96, 96]; };   // CSS pixels
  function draw(c, a, f, X, Y, x0 = 0, y0 = 0) {
    const [rows, tone] = a.frames[f % a.frames.length]; c.font = FACE(X / .6); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
      const k = tone[y] ? tone[y][x] : ' ', q = a.ink[k]; if (!q) continue;
      if (q[1]) { c.fillStyle = q[1]; c.fillRect(x0 + x * X, y0 + y * Y, X, Y); }
      if (row[x] !== ' ') { c.fillStyle = q[0]; c.fillText(row[x], x0 + (x + .5) * X, y0 + (y + .765) * Y); }
    } });
  }
  function paint(cv, name, f = 0) {
    const a = D[name]; if (!a) return cv; const d = window.devicePixelRatio || 1, X = Math.max(3, Math.round(a.cell[0] * d)), Y = Math.max(5, Math.round(a.cell[1] * d)), w = wide(a) * X, h = tall(a) * Y;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = w / d + 'px'; cv.style.height = h / d + 'px'; }
    const c = cv.getContext('2d'); c.clearRect(0, 0, w, h); draw(c, a, f, X, Y); on.set(cv, [name, f]); return cv;
  }
  // set again once the page's own characters have arrived, and when the window moves to a sharper screen
  const again = () => on.forEach(([n, f], cv) => { if (cv.isConnected) paint(cv, n, f); else on.delete(cv); });
  if (document.fonts && document.fonts.load) document.fonts.load(FACE(20)).then(again, () => {});
  return { D, add, has, frames, size, paint, draw, again };
})();
