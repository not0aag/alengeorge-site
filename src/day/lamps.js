/* When each light of the city goes on in the evening and out in the morning.
   Evening: street level and first flats 19:30, the island in small groups from 20:15, the tower's pod 20:20, the dome 20:36 from the ring upward, street lamps 20:45 from left to right,
   CN Tower 21:00 from the ground to the mast and last its red light, RBC 21:27, TD Terrace 21:36, St. Regis 21:50, Canada Trust 21:58, Sky tower 22:05. All burn by 22:20.
   Morning: the famous lights leave first, windows thin out, street lamps go in a run, then early workers for an hour. */
SKY.dayLamps = (() => {
  const { hash, smooth, interp } = SKY; let on, off, on2, off2, rate;
  // share of the windows that burn -> the hour. A third at 20:45, two thirds at 21:15
  const Q = [0, .1, .33, .66, .92, 1], H = [19.45, 19.9, 20.56, 21.03, 21.65, 22.05];
  const OFFICE = 'ritz simcoe rbc gap delta york16 york18 tdc1 tdc2 fcp scotia commerce cibcL cibcR trust oneyork rbcwp td grey plazaW plazaE king1 front300 west'.split(' ');
  const init = S => { const { cols, rows, wl } = S.L, n = cols * rows, ID = SKY.ID, { own, lamp, still, floor, mat, fix } = S, cv = SKY.font().cover, ink = still.ink, office = new Set(OFFICE.map(k => ID[k])), hero = new Set([ID.cn, ID.td, ID.rbc, ID.dome]);
    on = new Float32Array(n).fill(20.8); off = new Float32Array(n).fill(5.2); on2 = new Float32Array(n).fill(99); off2 = new Float32Array(n); rate = new Float32Array(n).fill(9);
    const ch = i => String.fromCharCode(still.code[i]), lum = i => still.code[i] === 32 ? 0 : Math.max(ink[i * 3], ink[i * 3 + 1], ink[i * 3 + 2]) * cv[still.code[i]], red = i => ink[i * 3] > 2.2 * ink[i * 3 + 1] && ink[i * 3] > 1.5 * ink[i * 3 + 2];
    const set = (i, a, b, v = 9) => { on[i] = a; off[i] = b; rate[i] = v; }, end = r => r >= wl - 5, city = wl * cols, box = {};
    // what belongs to a light goes with it: the glow on the walls of the famous four, lit panes, the pool under a street lamp
    for (let i = 0; i < city; i++) { const o = own[i]; if (S.sky[i] || still.code[i] === 32) continue; if (hero.has(o) || mat[i] === 'pane' && !fix[i] || o === ID.sky && lum(i) > 40 || o === ID.shore && i >= city - cols && lum(i) > 26) lamp[i] = 1; }
    for (let i = 0; i < city; i++) if (lamp[i]) { const c = i % cols, r = i / cols | 0, b = box[own[i]] = box[own[i]] || [c, c, r, r]; b[0] = Math.min(b[0], c); b[1] = Math.max(b[1], c); b[2] = Math.min(b[2], r); b[3] = Math.max(b[3], r); }
    const at = o => box[o] || [0, 1, 0, 1], wide = (o, f) => { let best = 0, y = 0; const b = at(o); for (let r = b[2]; r <= b[3]; r++) { let k = 0; for (let c = b[0]; c <= b[1]; c++) { const i = r * cols + c; if (own[i] === o && lamp[i] && f(i)) k++; } if (k > best) { best = k; y = r; } } return y; };
    const ring = wide(ID.dome, i => ch(i) === '='), cn = at(ID.cn), td = at(ID.td), rb = at(ID.rbc), dm = at(ID.dome), tr = at(ID.trust), sk = at(ID.sky), pod = new Set(), belts = new Set();
    for (let r = cn[2]; r < S.L.row(55); r++) { let k = 0; for (let c = cn[0]; c <= cn[1]; c++) if (own[r * cols + c] === ID.cn && lamp[r * cols + c]) k++; if (k > 5) pod.add(r); }
    for (let r = sk[2]; r <= sk[3]; r++) { let k = 0; for (let c = sk[0]; c <= sk[1]; c++) if (own[r * cols + c] === ID.sky && '=#'.includes(ch(r * cols + c))) k++; if (k > (sk[1] - sk[0]) * .55) belts.add(r); }
    // St. Regis shows as one column of light between the two plaza towers: the longest lit column on their left edge
    let ax = -9, best = 4, top = 0, foot = 1; { const b = at(ID.plazaE); for (let c = b[0]; c <= b[0] + 3; c++) { let k = 0, a = 0, z = 0; for (let r = b[2]; r <= b[3]; r++) { const i = r * cols + c, q = i * 3; if (own[i] === ID.plazaE && lamp[i] && ink[q + 2] >= ink[q]) { k++; a = a || r; z = r; } } if (k > best) { best = k; ax = c; top = a; foot = z; } } }
    const violet = i => ink[i * 3 + 2] > ink[i * 3 + 1] * 1.15, groups = {}, put = (o, key, i, d = 0) => { const g = groups[o] = groups[o] || new Map(); if (!g.has(key)) g.set(key, []); g.get(key).push([i, d]); };
    for (let i = 0; i < city; i++) { if (!lamp[i]) continue; const o = own[i], c = i % cols, r = i / cols | 0, j = .02 * hash(c, r, 2), k = ch(i);
      if (o === ID.road || o === ID.shore) { const u = c / cols; set(i, 20.75 + .42 * u, 5.3 + .3 * u); continue; }
      if (o === ID.cn) { const u = (cn[3] - r) / (cn[3] - cn[2]); if (r === cn[2]) set(i, 21.42, 5.62, 7); else if (pod.has(r) && !red(i)) { if ('*.'.includes(k)) set(i, 20.56 + .1 * (c - cn[0]) / (cn[1] - cn[0]), 5.4, 12); else set(i, 20.33 + .18 * hash(c >> 1, r, 5), 5.45 + .2 * hash(c >> 1, r, 6)); } else set(i, 20.98 + .36 * u, 5.0 + .18 * (1 - u), 16); continue; }
      if (o === ID.dome) { const m = Math.abs(c - (dm[0] + dm[1]) / 2) / (dm[1] - dm[0]) * 2; if (r === ring) set(i, 20.6 + .08 * m, 5.22, 14); else if (r < ring) set(i, 20.68 + .22 * (ring - r) / (ring - dm[2]) + j, 5.12 + .1 * (r - dm[2]) / (ring - dm[2]), 14); else if (end(r)) set(i, 19.9 + .3 * hash(c >> 2, r, 3), 5.6 + .2 * hash(c >> 2, r, 4)); else set(i, 20.92 + .1 * m + j, 5.05 + j); continue; }
      if (o === ID.rbc && !red(i)) { const u = (rb[3] - r) / (rb[3] - rb[2]); set(i, 21.44 + .1 * u + .007 * (rb[1] - c), 4.92 + .08 * (1 - u), 13); continue; }
      if (o === ID.td && (ink[i * 3 + 1] > ink[i * 3] && ink[i * 3 + 1] > ink[i * 3 + 2])) { const low = td[2] + (td[3] - td[2]) * .48, u = Math.max(0, (low - r) / (low - td[2])), p = .72 * u + .28 * (1 - (c - td[0]) / (td[1] - td[0])) * Math.min(1, u * 3); set(i, 21.59 + .2 * p + j * .5, 4.74 + .12 * (1 - u), 14); continue; }
      if (Math.abs(c - ax) < 2 && r >= top && r <= foot + 2 && (c === ax || violet(i))) { set(i, 21.83 + .12 * (r - top) / (foot - top), 4.62 + .1 * (r - top) / (foot - top), 14); continue; }
      if (o === ID.trust && floor[i] === 0) { set(i, 21.97 + .1 * (tr[3] - r) / (tr[3] - tr[2]), 4.58, 14); continue; }
      if (o === ID.sky && (belts.has(r) || floor[i] === 0 || '|/\\()-_'.includes(k))) { set(i, 22.05 + .13 * (sk[3] - r) / (sk[3] - sk[2]), 4.5 + .1 * (r - sk[2]) / (sk[3] - sk[2]), 14); continue; }
      if (red(i)) { const b = at(o); set(i, 20.95 + .35 * hash(o, 1, 3) + .12 * (b[3] - r) / (b[3] - b[2] || 1), 5.35 + .2 * hash(o, 2, 3)); continue; } // roof lights, each roof at its own moment
      if (floor[i] === 0) { const b = at(o); set(i, 20.6 + .8 * hash(o, 3, 3) + .08 * (c - b[0]) / (b[1] - b[0] + 1), 4.6 + .4 * hash(o, 4, 3)); continue; } // the lit edge of a roof runs along
      if (end(r)) { set(i, 19.5 + .55 * hash(o * 7 + (c >> 2), 1, 5) + j, 5.7 + .6 * hash(o * 7 + (c >> 2), 2, 5)); continue; } // lobbies and shops
      const same = y => { const p = i + y * cols; return p >= 0 && p < city && lamp[p] && own[p] === o && still.code[p] === still.code[i] && !lamp[p - 1] && !lamp[p + 1]; }; // a stairwell: one light above the other
      if (same(0)) { let a = 0, z = 0; while (same(a - 1)) a--; while (same(z + 1)) z++; if (z - a > 2) { set(i, 20 + .6 * hash(o, c, 6), 5.5 + .3 * hash(o, c, 7)); continue; } }
      if (office.has(o)) { put(o, 'f' + r, i, .035 * hash(c >> 1, r, 8)); continue; }
      let a = c; while (a > 0 && lamp[i - c + a - 1] && own[i - c + a - 1] === o && c - a < 24) a--; put(o, r + ':' + (a + ((c - a) / 3 | 0) * 3), i); } // a flat is up to three letters wide
    // windows: every building shares its own evening out, so none is ever all dark or all lit before its time
    for (const o in groups) { const w = office.has(+o), list = [...groups[o]].map(([key, cells]) => { const i = cells[0][0]; return [hash(i % cols + o * 13, i / cols | 0, 7), hash(i % cols + o * 5, i / cols | 0, 11), hash(i % cols, o * 3 + (i / cols | 0), 13), cells]; }).sort((a, b) => a[0] - b[0]), m = list.length, s = hash(+o, 5, 5);
      list.forEach(([, b, d, cells], k) => { const t = interp((k + s) / m, Q, H), early = d < (w ? .62 : .36), z = w ? 4.55 + .75 * b : 4.6 + 1.1 * b, a2 = Math.max(z + .25, w ? 5.5 + .4 * hash(k, +o, 15) : 5.45 + .7 * hash(k, +o, 15)), z2 = 6.75 + .5 * b; for (const [i, e] of cells) { set(i, t + e, z + e, 11); if (early) { on2[i] = a2 + e; off2[i] = z2 + e; } } }); }
    // the island: lamps that hang together form a group with its own moment, and inside a group the light runs along
    const seen = new Uint8Array(n), W = S.wheel, K = S.carousel; let q = 0;
    for (let i = city; i < n; i++) { if (!lamp[i] || seen[i]) continue; const g = [i]; seen[i] = 1; let a = cols, z = 0; for (let k = 0; k < g.length; k++) { const p = g[k], c = p % cols, r = p / cols | 0; a = Math.min(a, c); z = Math.max(z, c); for (let y = -1; y < 3; y++) for (let x = -3; x < 4; x++) { const e = p + y * cols + x; if (e >= city && e < n && c + x >= 0 && c + x < cols && lamp[e] && !seen[e]) { seen[e] = 1; g.push(e); } } }
      q++; const t = 20.25 + .85 * hash(q, a, 9), v = 5 + .45 * hash(q, a, 10), run = Math.min(.35, (z - a) * .008); for (const p of g) { const u = z > a ? (p % cols - a) / (z - a) : 0; set(p, t + run * u, v + run * .6 * u); } }
    for (let i = city; i < n; i++) { if (!lamp[i]) continue; const c = i % cols, r = i / cols | 0; if (K && Math.abs(c - K.c) <= K.w + 1 && r > K.r0 - K.w && r < K.r1 + 5) set(i, 20.62 + .14 * Math.abs(c - K.c) / K.w, 5.1 + .1 * Math.abs(c - K.c) / K.w); if (W && Math.hypot((c - W.c) / W.k, r - W.r) < W.R + 1.2) set(i, 20.85 + .2 * (Math.atan2(c - W.c, (r - W.r) * W.k) / 6.2832 + .5), 5.05); } };
  // 0 dark .. 1 burning. A lamp warms up over a moment; in the morning some windows come back for a while
  const level = (i, h) => { let x; if (h > 12) { if (h > 22.35) return 1; x = (h - on[i]) * rate[i]; } else { if (h < 4.3) return 1; x = (off[i] - h) * rate[i]; if (h > on2[i]) { const a = (h - on2[i]) * 9, b = (off2[i] - h) * 3.5, y = a < b ? a : b; if (y > x) x = y; } } return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); };
  return { init, level, get on() { return on; } };
})();
