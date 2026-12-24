/* TD Terrace, 160 Front Street West: a glass sail, highest at its left corner. Beads of light run up both edges and
   along the crown curve; broken green bars burn floor by floor inside the crown. The only green in the picture. */
SKY.parts.td = (() => {
  const { K, PAL, hash, ramp, clamp, lerp, smooth, noise } = SKY, { col } = K, PX = 6, PY = 9;
  // lit floors of the crown, top down: [strength, from,to, from,to ...] as shares of the glass between the edges
  const BARS = [
    [1, 0, 1], [.62, 0, .5, .62, 1], [.92, 0, .3, .42, 1], [.5, .12, .74], [1, 0, .64, .74, 1], [.66, .3, 1], [1, 0, .22, .32, .86],
    [.56, 0, .56, .68, 1], [.86, .16, 1], [.46, 0, .4, .54, .8], [.34, .3, .9], [.4, 0, .3, .5, .72], [.24, .1, .5, .62, 1], [.2, .4, .8]];
  const paint = (g, S) => {
    const { L } = S, b = SKY.MAP.find(b => b.id === 'td_terrace'), h = Math.round(b.h * L.U / PY) * PY, n = Math.max(13, Math.round(b.w * L.U / PX) + (L.phone ? 1 : 0)), c0 = Math.round((L.X(b.x) - n * PX / 2) / PX), c1 = c0 + n - 1;
    const x = c0 * PX + 3, w = (n - 1) * PX, top = L.base - h, r0 = top / PY, pr = b.profile, pts = pr.map(([a, k]) => [x + a * w, L.base - k * h]), G = PAL.green, I = PAL.ice, B = PAL.blue, W = PAL.warm;
    const cut = pr.findIndex(p => p[1] === 1); // left of this the wall climbs, right of it the sail falls
    const edge = (y, right) => { const q = right ? pts.slice(cut + 1) : pts.slice(0, cut + 1); for (let i = 1; i < q.length; i++) { const [xa, ya] = q[i - 1], [xb, yb] = q[i]; if ((y - ya) * (y - yb) <= 0 && ya !== yb) return xa + (xb - xa) * (y - ya) / (yb - ya); } return right ? q[0][0] : q[q.length - 1][0]; };
    const clear = (c, r) => r < L.wl - 1;
    const put = (c, r, ch, k) => { if (clear(c, r)) { S.put(c, r, ch, k); return true; } return false; };
    const crown = Math.max(8, Math.round(h / PY * .31)), rows = Math.round(h / PY);

    // where the line of beads runs, cell by cell: [col,row,letter]. Curve first, then the two walls.
    const line = trace(edge, pts, cut, { c0, c1, r0, end: L.wl }), first = {}, inside = r => { const e = first[r]; return e ? e : [c0, c1]; };
    for (const [c, r] of line) { const e = first[r] || (first[r] = [1e9, -1]); if (c < c0 + 3) e[0] = Math.min(e[0] === 1e9 ? -1 : e[0], c) < 0 ? c : Math.max(e[0], c); else e[1] = e[1] < 0 ? c : Math.min(e[1], c); }

    // green air around the crown: a tint on whatever stands behind, loose letters on the open sky
    const gx = x + w * .44, gy = top + crown * PY * .6, rx = w * 1.5, ry = crown * PY * 1.7;
    const X0 = Math.max(0, Math.floor((gx - rx) / PX)), X1 = Math.min(L.cols, Math.ceil((gx + rx) / PX)), Y0 = Math.max(0, Math.floor((gy - ry) / PY)), Y1 = Math.min(L.wl, Math.ceil((gy + ry) / PY)), iw = (X1 - X0) * PX, back = g.getImageData(X0 * PX, Y0 * PY, iw, (Y1 - Y0) * PY).data;
    g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(gx, gy); g.scale(1, ry / rx); g.fillStyle = (() => { const q = g.createRadialGradient(0, 0, w * .4, 0, 0, rx); q.addColorStop(0, col(G[2], .34)); q.addColorStop(.5, col(G[1], .2)); q.addColorStop(1, col(G[1], 0)); return q; })(); g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
    for (let r = Y0; r < Y1; r++) for (let c = X0; c < X1; c++) {
      const e = inside(r); if (r >= r0 && c >= e[0] && c <= e[1]) continue;
      if (back[(((r - Y0) * PY + 4) * iw + (c - X0) * PX + 3) * 4 + 3] > 8) continue;
      const yy = r * PY + 4, xx = c * PX + 3, sil = r < r0 ? 0 : 1, dx = Math.max(x - xx, 0, xx - (sil ? edge(Math.max(top + 1, yy), 1) : x + w * .3)) / (w * .9), dy = Math.max(top - yy, 0, yy - top - crown * PY) / (crown * PY * .9), d = Math.hypot(dx, dy);
      const n1 = noise(c * .23 + 5, r * .37), v = Math.pow(clamp(1 - d), 2.2) * (.5 + 1 * n1);
      if (hash(c >> 1, r, 21) > v * 4.2 + .02 || v < .014) continue; const run = hash((c + r * 3) / 5 | 0, r, 22), ch = v < .07 ? '.' : run < .45 ? '-' : run < .75 ? '~' : '_';
      if (put(c, r, ch, ramp(G, .1 + .22 * v))) S.light(c, r, wave(c - c0, (r - r0) * .6, n));
    }

    // dark glass: deep green under the bars, navy below, a little brighter to the left where the tower's light falls
    for (let r = Math.floor(r0); r < L.wl; r++) { const i = r - r0, [a, z] = inside(r), y = r * PY;
      for (let c = a; c <= z; c++) { const u = (c - a) / Math.max(1, z - a), t = noise(c * .33 + 9, r * .7 + 3), gr = 1 - smooth(crown - 1.5, crown + 1.5, i), k = (.62 + .7 * t) * (1.15 - .5 * u) * (1 - .55 * smooth(crown, rows, i));
        K.rect(g, c * PX, y, PX, PY, c === a + 1 || c === z - 1 ? '#03060d' : [(8 * (1 - gr) + 1) * k + 3, (74 * gr + 30 * (1 - gr)) * k, (40 * gr + 92 * (1 - gr)) * k]); } }

    // the crown lights the air
    K.halo(g, x + w * .5, top + crown * PY * .55, w * 1.5, crown * PY * 1.25, G[3], .62);
    // green bars
    for (let i = 0; i < BARS.length && i <= crown; i++) {
      const r = r0 + 1 + i, y = r * PY, [v, ...seg] = BARS[i], [ea, ez] = inside(r), a = ea + 1, z = ez, m = z - a;
      if (m < 1) continue;
      for (let c = a; c < z; c++) put(c, r, '-', ramp(G, .3 + .1 * hash(c, i, 12)));
      for (let s = 0; s < seg.length; s += 2) {
        const p = a + Math.round(seg[s] * m), q = a + Math.round(seg[s + 1] * m) - 1;
        if (q < p) continue;
        const mid = (p + q) / 2, half = (q - p + 1) / 2;
        g.fillStyle = col(ramp(G, .5 + .35 * v), .9); g.fillRect(p * PX, y + 3, (q - p + 1) * PX, 1.5 + 2 * v);
        for (let c = p; c <= q; c++) {
          const u = 1 - Math.abs(c - mid) / half, hot = Math.min(1.15, (.22 + .9 * v) * (.78 + .5 * Math.min(1, u * half / 3))), q5 = ramp(G, hot > .9 ? .62 + 1.05 * (hot - .9) : hot > .6 ? .52 + .1 * (hot - .6) / .3 : .3 + .2 * hot / .6);
          const ch = hot > .46 ? '=' : '-';
          if (put(c, r, ch, q5)) S.light(c, r, wave(c - c0, i, n));
        }
      }
    }

    // one plain pale panel at the top left of the crown
    for (let q = 0; q < 2; q++) { const a = inside(r0 + 3)[0] + 2; if (0) put(a + q, r0 + 3, '#', ramp(G, .97)); }

    // floors below the crown
    for (let r = r0 + crown + 2; r < L.wl; r++) {
      const i = r - r0, y = r * PY, a = inside(r)[0] + 1, z = inside(r)[1], f = 1 - .6 * smooth(.3, 1, i / rows);
      for (let c = a; c < z; c++) {
        const k = hash(c, r, 7), on = hash((c - a) / 3 | 0, r, 8) < (i % 4 ? .42 : .8);
        if (i % 2 === 0 && on && i < crown + 7) { const wm = hash((c - a) / 3 | 0, r, 9) < .16, x = .5 + .26 * k, cool = ramp(I, x), deep = ramp(B, x + .06), q = (wm ? ramp(W, .5 + .2 * k) : cool.map((v, j) => lerp(v, deep[j], .4))).map(v => v * f); K.rect(g, c * PX, y + 2, PX - .6, 5, q); if (put(c, r, k < .6 ? '#' : ':', q) && i % 4 === 0) { const ph = hash((c - a) / 3 | 0, r, 11); S.light(c, r, t => .74 + .36 * smooth(-.35, .35, Math.cos((t / 46 + ph) * 6.2832))); } }
        else { const q = i % 2 ? ramp(I, .43 + .1 * k).map(v => v * f) : ramp(B, .2 + .1 * k).map(v => v * f); K.rect(g, c * PX, y + 4, PX, 1.4, q); put(c, r, '-', q); }
      }
    }

    // the beads
    for (const [c, r, ch] of line) {
      const f = 1 - .82 * smooth(.3, .62, (r * PY - top) / h), ink = [232 * f, 255 * f, 232 * f]; if (c < c0 + 3 && r > r0 + crown + 5) continue;
      K.rect(g, c * PX - 1, r * PY, PX + 2, PY, '#03050c'); K.rect(g, c * PX + 1.5, r * PY + 1, 3, 7, ink);
      if (put(c, r, ch, ink)) { const ph = hash(c, r, 3), sp = 5 + 4 * hash(c, r, 4); S.light(c, r, t => .93 + .09 * Math.sin((t / sp + ph) * 6.2832)); }
    }
  };

  // one slow swell of light, rolling left to right and a little downwards
  const wave = (u, i, n) => { const ph = u / n * .8 + i * .055; return t => .7 + .5 * Math.pow(.5 + .5 * Math.cos((t / 7.5 - ph) * 6.2832), 2); };

  // the outline as letters. Shallow parts step one column at a time through ' - _ (three heights in a cell),
  // steeper ones take \\, walls take |
  const trace = (edge, pts, cut, { c0, c1, r0, end }) => {
    const out = [], q = pts.slice(cut), T = q[0][1], Y = X => { for (let i = 1; i < q.length; i++) if (X <= q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * (X - q[i - 1][0]) / (q[i][0] - q[i - 1][0] || 1); return 1e9; };
    const s0 = Math.round((q[0][0] - 3) / PX); let c, last, best = 1e9;
    // the curve may slide a third of a cell up or down: keep the height at which its letters join most smoothly
    for (let o = .3; o < .68; o += .02) {
      const run = [], at = c => (Y(c * PX + 3) - T) / PY + o; let k = s0, bad = Math.abs(o - .45) * 2, lr = 0;
      for (; k < c1; k++) { const v = at(k), dn = at(k + 1) - v, r = Math.floor(v), f = v - r, falls = Math.floor(at(k + 1)) > r; if (dn > 1.6) break;
        const ch = falls && (f < .42 || dn > .72) ? '\\' : f < .24 ? "'" : f < .64 ? '-' : '_', p = run[run.length - 1];
        if (r - lr > 1 || r > lr && p[2] === '-') bad += 1.2; if (ch === "'") bad += 1.5; if (ch === '\\' && dn < .5) bad++; lr = r; run.push([k, r0 + r, ch]); }
      if (bad < best) { best = bad; out.length = 0; out.push([s0 - 1, r0, '.'], ...run); c = k; last = lr; }
    }
    for (let r = r0 + last + 1; r < end; r++) out.push([Math.max(c, Math.min(c1, Math.floor(edge(r * PY + 5, 1) / PX))), r, '|']);
    let pc = Math.round((q[0][0] - 3) / PX) - 1; for (let r = r0 + 1; r < end; r++) { const k = pc; out.push([k, r, k < pc ? '/' : '|']); pc = k; }
    return out;
  };
  return { paint };
})();
