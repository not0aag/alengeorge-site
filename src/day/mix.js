/* Daylight and lamplight in one picture. Both are light, so they simply add up in every letter; as the day fades the lamps are what is left.
   The night picture arrives finished (S.ink, S.code). This file works out what the sun and the sky do to the same shapes, and decides which letter shows. */
(() => {
  const { clamp, lerp, smooth, hash } = SKY; let S, L, W;
  // letters from thin to full, per kind of surface, put in order by the ink they really carry. Letters written together share a step and take turns from cell to cell
  const FAM = SKY.DAY_LETTERS = { sky: [' ', '.', "'`", ':-', '~=', '+*i', '*xv', 'xoz', 'XZ%', '#%8'], glass: [...' .:;=+xX%#'], stone: [...' .:;+o0O8@'], metal: [...' .:!|lIH#@'], slab: [...' .-_~=z%#@'], grass: [...' .,\'";*%&8'], leaf: [...' .:;*&%8@#'] }, KIND = Object.keys(FAM);
  const init = S_ => { S = S_; L = S.L; const { cols, rows, wl } = L, n = cols * rows, cv = SKY.font().cover, still = S.still, names = Object.keys(SKY.SIZE), cov = k => k === 32 ? 0 : cv[k];
    const fam = KIND.map(k => FAM[k].map(s => Array.from(s, c => c.charCodeAt(0)))), ink = fam.map(f => f.map(g => g.reduce((a, c) => a + cov(c), 0) / g.length)); fam.forEach((f, i) => { const o = ink[i].map((v, j) => j).sort((a, b) => ink[i][a] - ink[i][b]); fam[i] = o.map(j => f[j]); ink[i] = o.map(j => ink[i][j]); });
    const kind = new Uint8Array(n), alb = new Float32Array(n * 3), glass = new Float32Array(n), haze = new Float32Array(n), open = new Float32Array(n), type = new Uint8Array(n), level = new Uint8Array(n), th = new Float32Array(n), pick = new Uint8Array(n), seam = new Uint8Array(n), SEAM = [64, 72, 94], cx = Math.round(L.cx / 6 - .5), box = {};
    for (let i = 0; i < wl * cols; i++) if (!S.sky[i]) { const c = i % cols, f = S.floor[i], b = box[S.own[i]] = box[S.own[i]] || [c, c, 0]; b[0] = Math.min(b[0], c); b[1] = Math.max(b[1], c); b[2] = Math.max(b[2], f); }
    SKY.dayLand.init(S); const p = {}; S.daysky = S.sky.slice();
    // roof things (lift houses, tanks, railings) that only daylight shows: SKY.SKIN[id].roof = { w, h } => [[x from the left edge, rows above the roof, brightness, colour or null], ..]
    const extra = new Map(); for (const id of names) { const m = SKY.SKIN[id], o = SKY.SIZE[id] && names.indexOf(id) + 1, b = box[o]; if (!m || !m.roof || !b) continue; const up = {}; for (let c = b[0]; c <= b[1]; c++) for (let r = 0; r < wl; r++) if (S.own[r * cols + c] === o && !S.sky[r * cols + c]) { up[c] = r; break; } for (const [x, y, v, col] of m.roof({ w: b[1] - b[0] + 1, h: b[2] + 1 })) { const c = b[0] + x, i = (up[c] - y) * cols + c; if (up[c] == null || i < 0 || !S.sky[i]) continue; extra.set(i, [o, v, col, m]); S.daysky[i] = 0; } }
    for (let i = 0; i < n; i++) { const c = i % cols, r = i / cols | 0, q = i * 3, code = still.code[i], R = still.ink[q], G = still.ink[q + 1], B = still.ink[q + 2]; th[i] = .75 + .5 * hash(c, r, 6); pick[i] = hash(c, r, 21) * 12; let x, a, k;
      if (extra.has(i)) { const [o, v, col, m] = extra.get(i); type[i] = 2; S.own[i] = o; kind[i] = KIND.indexOf('metal'); for (let j = 0; j < 3; j++) alb[q + j] = (col || m.a)[j] * v; continue; }
      if (S.sky[i] && r < wl) { type[i] = 1; continue; }
      if (r >= wl) { if (!S.land[i]) continue; type[i] = 3; [a, k, x] = SKY.dayLand.skin(S, i, c, r, code, R, G, B); }
      else { type[i] = 2; const o = S.own[i], id = o > 0 && o <= names.length ? names[o - 1] : o === SKY.ID.road ? 'road' : 'shore', dist = SKY.SIZE[id] ? SKY.SIZE[id][4] : 2600, m = SKY.SKIN[id] || (dist > 2950 ? SKY.SKIN._far : SKY.SKIN._near), f = S.floor[i]; k = m.k; a = m.a; haze[i] = .2 * smooth(2650, 3900, dist);
        if (id === 'cn') { const d = c - cx; S.way[i] = d < -1 ? 2 : d > 1 ? 1 : 0; } if (id === 'dome' && r < L.row(8.4)) S.way[i] = 3;
        glass[i] = m.g != null ? m.g : k === 'glass' ? .34 : k === 'slab' && f % 2 ? .2 : .04; let own = null;
        if (m.draw) { const b = box[o]; p.x = c - b[0]; p.w = b[1] - b[0] + 1; p.f = f; p.h = b[2] + 1; p.way = S.way[i]; if (id === 'cn') { p.d = Math.abs(c - cx); p.y = (wl - r - .5) * 9 / L.V - SKY.SHORE; if (p.at !== r) { p.at = r; p.line = ''; for (let x = b[0]; x <= b[1]; x++) if (S.own[r * cols + x] === o) p.line += String.fromCharCode(still.code[r * cols + x]); } } p.night = code; p.lamp = S.lamp[i]; own = m.draw(p); }
        if (own) { x = own[0]; if (own[1]) a = own[1]; if (own[2] != null) glass[i] = own[2]; }
        else x = (k === 'stone' ? (c % 3 === 1 && f % 2 ? .5 : 1) : k === 'slab' ? (f % 2 ? .58 + .16 * hash(c >> 1, f, o) : 1.08) : k === 'metal' ? (c % 2 ? .84 : 1.04) : .8 + .22 * hash(c >> 1, f >> 1, o) + (f % 3 === 0 ? .14 : 0)) * (code !== 32 && !S.lamp[i] ? 1.16 : .94);
        // the shade beside a nearer building: deep at dusk, but by day it opens (open: how much lighter it gets then), the farther the tower the more, so no black hole is left
        const s = Math.max(.02, S.shade[i]), deep = Math.pow(s, 1.7), day = lerp(lerp(.44, .56, smooth(2700, 3500, dist)), 1, Math.pow(s, 1.5)); x *= deep; open[i] = day / deep - 1;
        if (S.seam[i] && !S.lamp[i] && !(seam[i - 1] && S.own[i - 1] !== S.own[i]) && !(seam[i - cols] && S.own[i - cols] !== S.own[i])) { seam[i] = S.seam[i]; a = SEAM; x = seam[i] === 124 || seam[i] === 95 ? .36 : .28; k = 'metal'; glass[i] = .03; haze[i] = 0; open[i] = seam[i] === 124 || seam[i] === 95 ? .75 : 1.1; } }
      const e = L.phone ? 3 : 6, d = Math.min(c, cols - 1 - c); if (d < e) x *= smooth(-.5, e, d); // the outermost letters fade, as they do at night
      kind[i] = KIND.indexOf(k); glass[i] *= x; for (let j = 0; j < 3; j++) alb[q + j] = a[j] * x; if (haze[i]) haze[i] *= x; }
    SKY.daySky.init(S); SKY.dayStars.init(S); SKY.dayMist.init(S); SKY.dayLamps.init(S); S.haloK = new Float32Array(n).fill(1); const from = nearest(); SKY.dayGlint.init(S); SKY.dayShade.init(S, glass); W = { fam, fcov: ink, kind, alb, glass, haze, open, type, level, th, pick, cv, D: new Float32Array(n * 3), turn: 0, was: -9, from, seam }; };
  // the glow in the air belongs to the nearest strong light, and comes and goes with it
  const nearest = () => { const { cols, rows } = L, n = cols * rows, from = new Int32Array(n).fill(-1), q = [], cv = SKY.font().cover, k = S.still; for (let i = 0; i < n; i++) if (S.lamp[i] && k.code[i] !== 32 && Math.max(k.ink[i * 3], k.ink[i * 3 + 1], k.ink[i * 3 + 2]) * cv[k.code[i]] > 60) { from[i] = i; q.push(i); }
    for (let a = 0; a < q.length; a++) { const i = q[a], c = i % cols; for (const j of [c ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, i - cols, i + cols]) if (j >= 0 && j < n && from[j] < 0) { from[j] = from[i]; q.push(j); } } return from; };

  // daylight on everything solid
  const solid = (l, D) => { const { alb, glass, haze, open, type } = W, n = type.length, day = smooth(7, 24, l.alt), noon = smooth(25, 60, l.alt), mean = (l.amb[0] + l.amb[1] + l.amb[2]) / 3, soft = l.amb.map(v => (v * .5 + mean * .5) / 255 * (.95 + .5 * noon)), face = l.hit.map(k => [0, 1, 2].map(j => l.sun[j] / 255 * k * .98)), air = [0, 1, 2].map(j => l.low[j] * .8 + l.high[j] * .2), low = l.low, way = S.way; SKY.dayShade.frame(S, l); const lit = S.sunlit;
    for (let i = 0; i < n; i++) { const ty = type[i]; if (ty < 2) continue; const q = i * 3, f = ty === 3 ? face[3] : face[way[i]], g = glass[i], z = haze[i], v = lit[i]; let R = alb[q] * (soft[0] + f[0] * v) + g * low[0], G = alb[q + 1] * (soft[1] + f[1] * v) + g * low[1], B = alb[q + 2] * (soft[2] + f[2] * v) + g * low[2]; if (open[i]) { const k = 1 + open[i] * day; R *= k; G *= k; B *= k; } if (z) { R += (air[0] - R) * z; G += (air[1] - G) * z; B += (air[2] - B) * z; } D[q] = R; D[q + 1] = G; D[q + 2] = B; }
    SKY.dayShade.mirror(S, l, D); SKY.dayGlint.frame(S, l, D); SKY.dayLand.frame(S, l, D); SKY.dayShade.land(S, l, D); };

  const mix = SKY.mix = (S_, t) => { if (S !== S_ || !W) init(S_); const l = S.day = SKY.light(S.hour == null ? 23.9 : S.hour), n = L.cols * L.rows, { fam, fcov, kind, type, level, th, pick, seam, cv, D } = W, ink = S.ink, code = S.code, grain = S.grain, lamp = S.lamp, lampAt = SKY.dayLamps.level, h = l.h;
    l.water = [0, 1, 2].map(j => [16, 62, 78][j] * (l.cool[j] / 110 + l.sun[j] / 255 * l.hit[3]) * .8); S.bloom = lerp(1, .16, l.k); if (h > 19 && h < 22.6 || h > 4 && h < 7.5) { const a = S.haloK, f = W.from; for (let i = 0; i < n; i++) { const w = (f[i] < 0 ? 1 : lampAt(f[i], h)) * l.dark; a[i] += (w - a[i]) * (Math.abs(h - W.was) > .3 ? 1 : .12); } } else S.haloK.fill(l.dark > .5 ? 1 : 0);
    if (l.k < .002 && l.alt < -19.5) { l.k = 0; W.was = -9; for (let i = 0; i < n; i++) if (lamp[i]) { const k = lampAt(i, h); if (k < 1) { const q = i * 3; ink[q] *= k; ink[q + 1] *= k; ink[q + 2] *= k; } } SKY.dayStars.frame(S, l, t); return; }
    // the sky and the solid things take turns, one each frame: daylight never changes faster than that
    const jump = Math.abs(h - W.was) > .3; W.was = h; W.turn ^= 1; if (jump || W.turn) SKY.daySky.paint(l, D, jump ? 1 : .5); if (jump || !W.turn) solid(l, D);
    const lift = lerp(.42, 1, smooth(8, -5, l.alt));
    for (let i = 0; i < n; i++) { if (!type[i]) continue; const q = i * 3, nc = code[i], F = fcov[kind[i]]; let R = D[q], G = D[q + 1], B = D[q + 2], nr = 0, ng = 0, nb = 0;
      if (nc !== 32) { const k = (lamp[i] ? lampAt(i, h) * lift : l.dark) * cv[nc]; nr = ink[q] * k; ng = ink[q + 1] * k; nb = ink[q + 2] * k; } // what the night picture gives here
      const d = R > G ? R > B ? R : B : G > B ? G : B, m = nr > ng ? nr > nb ? nr : nb : ng > nb ? ng : nb; let k, e; R += nr; G += ng; B += nb;
      if (m > d * th[i] && m > 1) { k = nc; e = cv[nc]; }
      else if (seam[i]) { k = seam[i]; e = cv[k]; }
      else { const want = (d + m) / (70 + .78 * (d + m)) * (1 + .22 * grain[i]); let v = level[i]; while (v < F.length - 1 && want > (F[v] + F[v + 1]) / 2 + .012) v++; while (v > 0 && want < (F[v] + F[v - 1]) / 2 - .012) v--; level[i] = v; const g = fam[kind[i]][v]; k = g[pick[i] % g.length]; e = k === 32 ? 0 : cv[k]; }
      code[i] = k; if (k === 32) { ink[q] = ink[q + 1] = ink[q + 2] = 0; continue; } e = 1 / (e > .12 ? e : .12); R *= e; G *= e; B *= e; const p = R > G ? R > B ? R : B : G > B ? G : B; if (p > 255) { const s = 255 / p, w = Math.min(.5, (p / 255 - 1) * .2); R = R * s + (255 - R * s) * w; G = G * s + (255 - G * s) * w; B = B * s + (255 - B * s) * w; }
      ink[q] = R; ink[q + 1] = G; ink[q + 2] = B; } SKY.dayStars.frame(S, l, t); };
  mix.init = init;
})();
