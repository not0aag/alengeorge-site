/* All the ordinary buildings, about sixty real ones. row(g,S,f) paints every building of row f.
   Each is a solid first (lit face, shadow face, light coming up from the street), then floors, then windows
   laid on the letter grid, then its own crown. Tones are chosen by brightness (luma), so depth can be tuned. */
SKY.parts.towers = (() => {
  const { K, PAL, hash, noise, clamp, lerp, smooth, ramp, PX, PY } = SKY, { rect, poly, line, col, halo } = K;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  /* walls are woven, not filled: every building has a family of letters that belong together (floors, columns, lattice, rings),
     and the letter gets fuller as the wall gets brighter, like a hand-made ASCII drawing. */
  const COV = { '.': .1, '-': .13, '_': .17, ':': .2, ';': .23, '~': .24, '!': .25, '|': .26, '+': .29, '=': .34, '[': .35, v: .36, c: .37, x: .4, i: .42, z: .42, o: .43, u: .44, I: .44, n: .44, e: .45, a: .45, X: .49, w: .5, k: .51, Z: .51, E: .55, m: .55, H: .58, '#': .6, '%': .56, '0': .5, N: .62, '8': .65, '@': .68, B: .72, M: .72 };
  const WEAVE = { floors: '.-~=+x%#', columns: '.:!|iIHM', lattice: '.:+xX#@', rings: '.:~=+%#@', stone: '.:;+x%#' };
  const knit = (set, e) => { const want = e / (62 + e * .72); let b = set[0], d = 9; for (const ch of set) { const q = Math.abs(COV[ch] - want); if (q < d) { d = q; b = ch; } } return b; };
  // ---- colour by brightness: tone(hue, 0..240) walks up the ramp until it is that bright
  const luma = c => c[0] * .25 + c[1] * .64 + c[2] * .11, tables = new Map();
  const tone = (hue, l) => { let T = tables.get(hue); if (!T) { T = []; let k = 0; for (let i = 0; i < 256; i++) { while (k < 1 && luma(ramp(hue, k)) < i) k += .002; T.push(ramp(hue, k)); } T[0] = T[1] = T[2] = T[3] = [2, 2, 6]; for (let i = 4; i < 256 && luma(ramp(hue, 0)) > i; i++) T[i] = ramp(hue, 0).map(v => v * i / luma(ramp(hue, 0))); tables.set(hue, T); } return T[clamp(l | 0, 0, 255)]; };
  // deeper, more electric in-betweens than the shared ramps, for walls
  const BLUE = PAL.blue, RED = PAL.red, ICE = [[4, 7, 20], [16, 30, 72], [28, 72, 176], [70, 142, 255], [172, 216, 255], [240, 250, 255]], NAVY = [[4, 6, 20], [11, 22, 66], [20, 48, 158], [40, 98, 246], [130, 186, 255], [226, 242, 255]], WINE = [[14, 4, 14], [54, 10, 34], [122, 18, 50], [222, 38, 70], [255, 120, 110], [255, 226, 212]], PALE = [[6, 8, 18], [34, 44, 84], [92, 112, 176], [172, 194, 244], [226, 236, 255], [255, 255, 255]], PINK = PAL.pink, WARM = PAL.warm;

  let S, g, L, F, taken;
  const cells = (x, w) => { const a = Math.round((x - w / 2) / PX); return [a, Math.max(a + 3, a + Math.round(w / PX))]; };
  // letters of things behind must not shine through a building in front
  const clear = hit => { const n = L.cols, k = s => !hit(s[0] % n, s[0] / n | 0); S.stamps = S.stamps.filter(k); S.lights = S.lights.filter(k); };
  // ... and rows 0 and 1 must not shine through the two heroes painted later
  const heroes = () => { const o = {}, cn = SKY.MAP.find(b => b.id === 'cn_tower'), td = SKY.MAP.find(b => b.id === 'td_terrace');
    const cw = h => { const P = cn.profile; for (let i = 1; i < P.length; i++) if (h <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (h - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1)); return 0; };
    const tw = td.w * L.U, tx = L.X(td.x) - tw / 2, th = td.h * L.U;
    for (let r = 0; r < L.wl; r++) { const h = (L.base - (r + .5) * PY) / L.U, w = cw(h) * L.U / 2; for (let c = 0; c < L.cols; c++) { const x = (c + .5) * PX; if (Math.abs(x - L.cx) < w + 2) o[r * L.cols + c] = 1; const u = (x - tx) / tw; if (u > .09 && u < 1.01) { const P = td.profile; let y = 0; for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { y = lerp(P[i - 1][1], P[i][1], (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1)); break; } if ((L.base - (r + .5) * PY) < y * th) o[r * L.cols + c] = 1; } } }
    return o; };
  // light spilling on what is already painted, never into the empty sky
  const glow = (g, x, y, rx, ry, c, a) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, d] of [[0, 1], [.3, .5], [.65, .14], [1, 0]]) q.addColorStop(p, col(c, a * d)); g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(x, y); g.scale(rx, ry); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const put = (c, r, ch, k) => { if (r < 0 || r >= L.wl || c < 0 || c >= L.cols || F < 2 && taken[r * L.cols + c]) return false; S.put(c, r, ch, k); return true; };
  // a window's own slow clock: long on, a soft fade, sometimes off
  const live = (c, r) => { const p = 5 + 10 * hash(c, r, 31), ph = hash(c, r, 32), soft = hash(c, r, 33) < .5; S.light(c, r, t => { const w = .5 + .5 * Math.cos((t / p + ph) * 6.2832); return .22 + .9 * (soft ? smooth(.05, .95, w) : smooth(.42, .58, w)); }); };
  // one window: a letter in ink and the same light in the paint under it, so it glows
  const win = (c, r, ch, hue, l, o = {}) => { if (!put(c, r, ch, tone(hue, l))) return; rect(g, c * PX + .5, r * PY + 1.5, PX - 1, PY - 3, tone(hue, l * .62)); if (hash(c, r, 71) < (o.live == null ? .1 : o.live)) live(c, r); };
  const beacon = (c, r, o) => { if (F < 2 && taken[r * L.cols + c]) return; const p = 4 + 3 * hash(c, r, 5), ph = hash(c, r, 6); if (!put(c, r, '*', tone(RED, 150))) return; rect(g, c * PX + 1, r * PY + 2, 4, 5, tone(RED, 105)); S.light(c, r, t => .4 + .75 * Math.pow(.5 + .5 * Math.cos((t / p + ph) * 6.2832), 4)); };
  const mast = (c, r0, r1, hue, l, ch = '|') => { for (let r = r0; r < r1; r++) put(c, r, ch, tone(hue, l * (.7 + .3 * (r - r0) / Math.max(1, r1 - r0)))); };
  // a window-cleaning arm on a roof
  const arm = (c, r, w, hue = NAVY, l = 90) => { const d = Math.sign(w); put(c, r, d > 0 ? '/' : '\\', tone(hue, l)); for (let i = 1; i < Math.abs(w); i++) put(c + i * d, r - 1, '_', tone(hue, l * .85)); };

  /* the solid. o: { c0,c1,r0, hue, l (wall brightness), form: 'slab'|'round'|'flat', split (share of the shadow face), floors (how strong
     floor lines are), every (rows per floor), foot, wash, top(u 0..1) -> px the roof lies below r0 } */
  const solid = o => {
    const { c0, c1, r0 } = o, w = c1 - c0, r1 = L.wl, hue = o.hue, lr = o.lit || ((c0 + c1) / 2 * PX > L.cx ? 1 : -1), form = o.form || 'slab', split = o.split == null ? (w > 5 ? .3 : 0) : o.split, X = c0 * PX, W = w * PX, Y = r0 * PY, H = L.base - Y;
    const top = o.top, inside = (c, r) => c >= c0 && c < c1 && r >= r0 && (!top || (r + .62) * PY >= Y + top((c + .5 - c0) / w));
    clear(inside);
    g.save(); if (top) { g.beginPath(); g.moveTo(X, L.base); for (let i = 0; i <= 40; i++) g.lineTo(X + W * i / 40, Y + top(i / 40)); g.lineTo(X + W, L.base); g.closePath(); g.clip(); }
    const face = c => { let u = (c + .5 - c0) / w; if (lr < 0) u = 1 - u; if (form === 'round') { const d = (u - .3) / (u < .3 ? .42 : .78); return .28 + 1.15 * Math.exp(-d * d * 3.2) + .22 * smooth(.86, 1, u); } if (form === 'flat') return 1.12 - .3 * u; return u > 1 - split ? .42 : 1.28 - .62 * u / (1 - split); };
    const up = r => { const a = r - r0, b = r1 - r; return (o.wash == null ? .35 : o.wash) * Math.exp(-a / 3.5) + (o.foot == null ? .45 : o.foot) * Math.exp(-b / 5) + .74; };
    const fl = o.floors == null ? .32 : o.floors, ev = o.every || 2, kind = o.weave || 'floors', set = WEAVE[kind], lead = lr > 0 ? c0 : c1 - 1, tail = lr > 0 ? c1 - 1 : c0, dim = [.7, 1.12, 1.16, .84][F] * (o.tone || [.68, 1, 1.3][hash(o.s, 77) * 3 | 0]);
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
      let e = o.l * dim * face(c) * up(r) * (.86 + .28 * noise(c * .23 + o.s, r * .19)); if (o.tex) e *= o.tex(c - c0, r - r0, w);
      const beat = kind === 'columns' ? (c - c0) % 2 === 1 : kind === 'lattice' ? (r - r0) % 2 && (c - c0) % 2 : (r - r0) % ev === 0; e *= beat ? 1 + fl : 1 - fl;
      let ch; if (o.edge !== 0 && w > 4 && c === lead) { e = o.l * dim * up(r) * (o.edge || 1.7); ch = kind === 'columns' ? 'H' : kind === 'rings' ? knit(set, e) : 'I'; } else if (o.edge !== 0 && w > 3 && c === tail) e *= form === 'round' ? .5 : .1;
      ch = ch || knit(set, e); const q = tone(hue, clamp(e / COV[ch], 34, 200)); rect(g, c * PX, r * PY, PX + .3, PY + .3, tone(hue, e * 1.1 + 6)); if (inside(c, r)) put(c, r, ch, q); }
    if (o.rim !== 0) { const q = tone(hue, o.rim || Math.min(200, 60 + o.l * 1.7)); if (top) { const p = []; for (let i = 0; i <= 40; i++) p.push([X + W * i / 40, Y + top(i / 40) + 1.1]); line(g, p, q, 2.2); } else for (let c = c0; c < c1; c++) if (c >= 0 && c < L.cols && S.stamps.length) { put(c, r0 - 1, '_', q); } }
    g.restore(); return Object.assign(o, { w, r1, inside, lr, X, Y, W, H, face, up });
  };
  // a small block on a roof: mechanical room, lift head
  const box = (c, r, w, h, hue, l) => { clear((x, y) => x >= c && x < c + w && y >= r && y < r + h); rect(g, c * PX, r * PY, w * PX, h * PY, tone(hue, l)); rect(g, c * PX, r * PY, w * PX, 1.8, tone(hue, l * 2.1)); for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) put(x, y, x === c ? '[' : x === c + w - 1 ? ']' : '=', tone(hue, l * 1.9)); };

  /* window patterns. Each floor is decided as a floor, not cell by cell; people live and work in runs and clusters. */
  const lum = (o, k) => (k > .84 ? 236 : k > .5 ? 186 : k > .2 ? 136 : 96) * o.w0;
  const P = {
    // office floors: whole floors lit in long runs, dark floors between
    office: (o, p) => { const step = p.step || 2; for (let r = o.r0 + (p.from || 2); r < o.r1 - 1; r += step) { const k = hash(r, o.c0, o.s); if (k > p.lit) { if (hash(r, 5, o.s) < .4) { const c = o.c0 + 1 + (hash(r, 6, o.s) * (o.w - 2) | 0); cell(o, c, r, p.ch || '=', 96 * o.w0, p); } continue; } const full = k < p.lit * .45, a = full ? 0 : hash(r, 1, o.s) * .55, b = full ? 1 : a + .3 + hash(r, 2, o.s) * .5, v = lum(o, hash(r, 3, o.s)), wm = hash(r >> 1, 4, o.s) < (p.warm || 0); for (let c = o.c0 + (o.w > 5 ? 1 : 0); c < o.c1 - (o.w > 4 ? 1 : 0); c++) { const u = (c + .5 - o.c0) / o.w; if (u >= a && u <= b && hash(c, r, o.s) > .07) cell(o, c, r, p.ch || '=', v * (.72 + .28 * o.face(c)), p, wm); } } },
    // columns: tall strips of light broken by dark floors
    ribs: (o, p) => { const st = p.step || 2; for (let c = o.c0 + 1, i = 0; c < o.c1 - (o.w > 4 ? 1 : 0); c += st, i++) { let r = o.r0 + (p.from || 2) + (hash(c, 1, o.s) * 4 | 0); while (r < o.r1 - 1) { const n = 2 + (hash(c, r, o.s) * 6 | 0), on = hash(c, r, o.s + 1) < p.lit, v = lum(o, hash(c, r, o.s + 2)) * (.7 + .3 * o.face(c)), wm = hash(c, r, o.s + 3) < (p.warm || 0); if (on) for (let j = 0; j < n && r + j < o.r1 - 1; j++) cell(o, c, r + j, p.ch || '|', v, p, wm); r += n + 1; } } },
    // punched windows on a strict lattice, lit in clusters
    punch: (o, p) => { const sx = p.sx || 2, sy = p.sy || 2, z = p.z || .33; for (let r = o.r0 + (p.from || 2); r < o.r1 - 1; r += sy) for (let c = o.c0 + (p.off == null ? 1 : p.off); c < o.c1 - (o.w > 5 ? 1 : 0); c += sx) { const n = noise(c * z + o.s * 3.1, r * z * .8 + 7) * .72 + hash(c, r, o.s) * .28; if (n > 1 - p.lit) cell(o, c, r, p.ch || '#', lum(o, hash(c, r, o.s + 2)) * (.75 + .25 * o.face(c)), p, hash(c >> 1, r >> 1, o.s + 3) < (p.warm || 0)); else if (p.dim) cell(o, c, r, p.dimch || p.ch || '#', p.dim * (.6 + .5 * o.face(c)), { live: 0 }); } },
    // balcony bands: pale slab edges with breaks that wander from floor to floor; a few rooms lit behind them
    bands: (o, p) => { const st = p.step || 2; for (let r = o.r0 + (p.from || 2), i = 0; r < o.r1 - 1; r += st, i++) for (let c = o.c0; c < o.c1; c++) { const n = noise(c * (p.zx || .5) + o.s + i * (p.shift || 1.7), r * (p.zy || .9)); const l = p.l * (.42 + .72 * o.face(c)) * (.75 + .5 * noise(r * .21, o.s + c * .1)); if (n > p.gap) cell(o, c, r, n > .72 ? '=' : '-', l * (n > .72 ? 1.2 : 1), { live: 0 }); if (st > 1 && c > o.c0 && c < o.c1 - 1 && hash(c >> 1, r, o.s + 8) < p.lit && hash(c, r, o.s + 9) < .8) cell(o, c, r + 1, p.ch || '#', lum(o, hash(c >> 1, r, o.s + 2)), p, hash(c >> 1, r, o.s + 3) < (p.warm || 0)); } },
    // a very fine regular weave: black office towers
    mesh: (o, p) => { for (let r = o.r0 + (p.from || 1); r < o.r1 - 1; r++) for (let c = o.c0 + 1; c < o.c1 - 1; c++) { const k = hash(r, o.c0, o.s), n = noise(c * .4 + o.s, r * .5); if (k < .2) continue; const hot = n > 1 - p.lit; cell(o, c, r, hot ? p.ch || ':' : '.', (hot ? 165 : 78) * o.w0 * (.7 + .3 * hash(c, r, o.s)), p, p.warm > .5); } },
  };
  const cell = (o, c, r, ch, l, p = {}, warm) => { if (o.inside(c, r)) win(c, r, ch, warm ? WARM : p.hue || o.whue || o.hue, l, p); };
  const tower = (b, o) => { solid(o); for (const [k, p] of o.win || []) P[k](o, p); return o; };

  /* ---- the looks. Default by row, then one entry for each building that has a face of its own. */
  const dusk = [.66, 1.05, 1.05, .95];                       // how bright windows of each row are
  const LOOK = {
    // west
    west_end_dark: { weave: 'lattice', hue: NAVY, l: 30, win: [['punch', { lit: .4, ch: '-', sx: 1, dim: 0 }]] },
    hve_west: { weave: 'lattice', hue: ICE, l: 34, split: .35, win: [['punch', { lit: .42, ch: '#' }]], crown: 'cap' },
    hve_east: { weave: 'lattice', hue: ICE, l: 30, split: .35, win: [['punch', { lit: .4, ch: '#' }]], crown: 'cap' },
    the_well: { hue: BLUE, l: 30, win: [['office', { lit: .5 }]] },
    canada_house_tall: { hue: BLUE, l: 34, win: [['bands', { l: 78, gap: .42, lit: .1 }]], crown: 'glasscap' },
    canada_house_short: { hue: BLUE, l: 30, win: [['bands', { l: 70, gap: .42, lit: .12, shift: 1.1 }]], crown: 'glasscap' },
    cityplace_glass: { weave: 'lattice', hue: NAVY, l: 40, win: [['punch', { lit: .45, ch: ':' }]], crown: 'notch' },
    green_condos: { hue: BLUE, l: 38, win: [['bands', { l: 80, gap: .5, lit: .16 }]], crown: 'step' },
    waterfront_white_1: { weave: 'columns', hue: NAVY, l: 26, win: [['ribs', { lit: .4 }]] },
    waterfront_white_2: { weave: 'columns', hue: NAVY, l: 30, win: [['ribs', { lit: .45 }]] },
    waterfront_white_3: { weave: 'columns', hue: NAVY, l: 24, win: [['ribs', { lit: .4 }]] },
    king_west_1: { weave: 'columns', hue: NAVY, l: 30, win: [['ribs', { lit: .55 }]], crown: 'boxmast' },
    king_west_2: { weave: 'lattice', hue: BLUE, l: 48, form: 'flat', win: [['punch', { lit: .4, ch: ':' }]], crown: 'box' },
    king_west_3: { weave: 'columns', hue: ICE, l: 34, win: [['ribs', { lit: .6 }]], crown: 'box' },
    nobu: { weave: 'lattice', hue: BLUE, l: 30, win: [['punch', { lit: .55, ch: '#', sx: 3, off: 1, dim: 60, dimch: '#' }]], crown: 'box' },
    three_hundred: { weave: 'columns', hue: ICE, l: 44, form: 'flat', win: [['ribs', { lit: .4 }]] },
    qqw_beige_1: { weave: 'columns', hue: NAVY, l: 30, win: [['punch', { lit: .42, ch: '"', warm: .25 }]], crown: 'lift' },
    qqw_beige_2: { weave: 'columns', hue: NAVY, l: 22, win: [['punch', { lit: .3, ch: '"', warm: .2 }]], crown: 'lift' },
    qqw_beige_3: { weave: 'columns', hue: NAVY, l: 20, win: [['punch', { lit: .3, ch: '"', warm: .2 }]], crown: 'lift' },
    // between the heroes: quiet
    ritz: { hue: ICE, l: 42, split: .28, every: 2, win: [['office', { lit: .3, ch: '-', from: 3 }]], crown: 'ritz' },
    theatre_park: { hue: NAVY, l: 30 },
    simcoe_place: { crown: 'simcoe' },
    rbc_centre: { hue: BLUE, l: 46, split: .3, win: [['office', { lit: .45, from: 3 }]], crown: 'fin' },
    shangrila_gap: { hue: NAVY, l: 20 },
    riviera_1: { hue: NAVY, l: 28, win: [['bands', { l: 58, gap: .45, lit: 0.3, ch: '#', warm: .5 }]], crown: 'wing' },
    riviera_2: { hue: NAVY, l: 24, win: [['bands', { l: 52, gap: .45, lit: 0.26, ch: '#', warm: .5 }]], crown: 'wing' },
    delta: { hue: NAVY, l: 34, split: .5, floors: .15, win: [['punch', { lit: .2, ch: '-', sx: 1 }]] },
    waterclub_1: { weave: 'rings', hue: NAVY, l: 34, form: 'round', win: [['bands', { l: 58, gap: .3, lit: 0.3,  ch: '#', zx: .2, warm: .5 }]], crown: 'drum' },
    york18: { hue: BLUE, l: 34, win: [['office', { lit: .4 }]] },
    // the core
    ice_1: { weave: 'rings', hue: BLUE, l: 62, form: 'round', win: [['bands', { l: 118, gap: .34, lit: .2, zx: .2, from: 4 }]], crown: 'disc' },
    york16: { hue: NAVY, l: 26 },
    ten_york: { crown: 'tenyork' },
    waterclub_2: { weave: 'rings', hue: NAVY, l: 34, form: 'round', win: [['bands', { l: 66, gap: .28, lit: .16,  ch: '#', zx: .2 }]], crown: 'drum' },
    waterclub_3: { weave: 'rings', hue: WINE, l: 32, form: 'round', win: [['bands', { l: 54, gap: .28, lit: .16,  ch: '#', zx: .2 }]], crown: 'drum' },
    qqt: { crown: 'qqt' },
    td_centre_south: { weave: 'columns', hue: NAVY, l: 9, edge: 5, rim: 60, win: [['mesh', { lit: .5, warm: 1 }]] },
    td_bank_tower: { weave: 'columns', hue: NAVY, l: 9, edge: 5, rim: 60, win: [['mesh', { lit: .5, warm: 1 }]] },
    mls: { hue: NAVY, l: 40, win: [['bands', { l: 80, gap: .4, lit: .1 }]] },
    fcp: { tone: 1, hue: PALE, l: 104, split: .2, every: 2, floors: .6, win: [['office', { lit: .35, from: 5 }]], crown: 'fcp' },
    one_york: { tone: 1, edge: 1.1, hue: BLUE, l: 36, win: [['office', { lit: .72, from: 5, ch: '=' }]], crown: 'step' },
    harbour_plaza_w: { hue: ICE, l: 34, win: [['bands', { l: 128, gap: .36, lit: .16, from: 5 }]], crown: 'plaza' },
    harbour_plaza_e: { hue: ICE, l: 42, win: [['bands', { l: 150, gap: .34, lit: .18, from: 5 }]], crown: 'plaza' },
    york_quay_pair: { crown: 'pair' },
    bay_adelaide: { hue: BLUE, l: 44, form: 'flat', crown: 'spire' },
    waterpark: { hue: BLUE, l: 56, win: [['office', { lit: .6, from: 3 }]], crown: 'step' },
    commerce_court: { weave: 'stone', hue: WINE, l: 44, every: 2, form: 'flat', crown: 'boxmast' },
    scotia: { weave: 'columns', hue: RED, l: 66, crown: 'scotia', win: [['ribs', { lit: .6, from: 4 }]] },
    td_canada_trust: { crown: 'brookfield' },
    harbour_square: { crown: 'square' },
    cibc_2: { crown: 'cibc' }, cibc_1: { crown: 'cibc' },
    hsq_east: { weave: 'stone', hue: NAVY, l: 30, split: 0.55, win: [['punch', { lit: .42, ch: '#', warm: .5 }]], crown: 'lift' },
    quay_hotel: { weave: 'lattice', hue: NAVY, l: 26, split: .3, win: [['punch', { lit: .5, ch: ':', sx: 1, sy: 2, warm: .6 }]], crown: 'lift' },
    pinnacle_green: { hue: RED, l: 44, win: [['bands', { l: 92, gap: .42, lit: .3, warm: .4 }]], crown: 'step' },
    // east
    l_tower: { crown: 'blade' },
    westin_n: { weave: 'lattice', hue: NAVY, l: 30, split: .35, win: [['punch', { lit: .5, warm: .55, ch: ':', sx: 1, sy: 2, dim: 42, dimch: '.' }]], crown: 'lift' },
    teal_condos: { hue: PINK, l: 34, win: [['bands', { l: 74, gap: .5, lit: .2 }]], crown: 'step' },
    skytower: { crown: 'skytower' },
    westin_s: { weave: 'lattice', hue: NAVY, l: 30, split: .35, win: [['punch', { lit: .45, warm: .45, ch: ':', sx: 1, sy: 2, dim: 42, dimch: '.' }]], crown: 'westin' },
    star: { weave: 'lattice', hue: WINE, l: 30, split: .3, win: [['punch', { lit: .5, ch: '#', sx: 2, sy: 2, dim: 48, dimch: '#' }]] },
    prestige: { hue: ICE, l: 38, win: [['bands', { l: 104, gap: .3, lit: .14, from: 3, shift: .35, zx: .4 }]], crown: 'dome' },
    lakeside_condo: { hue: BLUE, l: 34, win: [['bands', { l: 78, gap: .4, lit: .16 }]], crown: 'lift' },
    brown_condo: { weave: 'lattice', hue: WINE, l: 26, win: [['punch', { lit: .4, ch: '"' }]] },
    sugar_g: { hue: BLUE, l: 36, win: [['bands', { l: 96, gap: .48, lit: .1, shift: .5, zx: .3 }]], crown: 'arm' },
    sugar_f: { hue: BLUE, l: 30, win: [['bands', { l: 84, gap: .48, lit: .1, shift: .5, zx: .3 }]], crown: 'arm' },
    eastquay_mid: { weave: 'lattice', hue: NAVY, l: 26, win: [['punch', { lit: .42, ch: '#', sx: 2, warm: .15 }]] },
    lcbo: { hue: BLUE, l: 40, win: [['office', { lit: .4 }]] },
  };

  /* ---- crowns. before(o,b): change the solid. after: things that stand on or in the roof. full: paints the whole building itself. */
  const C = {
    box: { after: o => box(o.c0 + 1, o.r0 - 1, Math.max(2, o.w >> 1), 1, o.hue, o.l * .8) },
    boxmast: { after: o => { box(o.c0 + 1, o.r0 - 1, Math.max(2, o.w >> 1), 1, o.hue, o.l * .8); mast(o.c0 + 2, o.r0 - 4, o.r0 - 1, RED, 90); beacon(o.c0 + 2, o.r0 - 5); } },
    lift: { after: o => { const w = Math.max(2, Math.round(o.w * .4)); box(o.c0 + (o.w - w >> 1), o.r0 - 1, w, 1, o.hue, o.l * .9); } },
    cap: { after: o => { const w = Math.max(3, Math.round(o.w * .6)), c = o.c0 + (o.w - w >> 1); box(c, o.r0 - 1, w, 1, ICE, 80); box(c + 1, o.r0 - 2, w - 2, 1, ICE, 60); } },
    glasscap: { after: o => { rect(g, o.X, o.Y, o.W, 3 * PY, tone(ICE, 95)); for (let c = o.c0; c < o.c1; c++) { put(c, o.r0, '=', tone(ICE, 190)); put(c, o.r0 + 2, '-', tone(BLUE, 130)); } arm(o.c0 + 2, o.r0 - 1, 4, ICE, 110); beacon(o.c1 - 1, o.r0 - 1); } },
    notch: { before: o => { o.top = u => u > .6 ? 2 * PY : 0; } },
    step: { before: o => { const s = o.b.id === 'green_condos' ? .5 : o.b.id === 'teal_condos' ? .4 : .62, d = o.b.id === 'one_york' ? 2 : 1; const n = Math.round((o.c1 - o.c0) * s) / (o.c1 - o.c0); o.top = o.b.id === 'waterpark' || o.b.id === 'teal_condos' ? u => u < n ? d * PY : 0 : u => u > n ? d * PY : 0; } },
    ritz: { after: o => { for (let c = o.c0; c < o.c1; c++) put(c, o.r0, '=', tone(ICE, 120)); beacon(o.c0 + 1, o.r0 - 1); } },
    fin: { after: o => { const c = o.c1 - 1; for (let r = o.r0 - 2; r < o.r0 + 5; r++) { rect(g, c * PX + 2, r * PY, 3, PY, tone(ICE, 120)); put(c, r, r === o.r0 - 2 ? '/' : '|', tone(ICE, 175 - 12 * (r - o.r0 + 2))); } beacon(o.c0, o.r0 - 1); } },
    wing: { after: o => { const m = o.c0 + (o.w >> 1); line(g, [[o.X - 2, o.Y - 7], [m * PX, o.Y - 1], [o.X + o.W + 2, o.Y - 9]], tone(ICE, 90), 1.6); for (let c = o.c0; c < o.c1; c++) put(c, o.r0 - 1, c < m - 1 ? '\\' : c > m ? '/' : '_', tone(ICE, c === m || c === m - 1 ? 110 : 82)); } },
    drum: { before: o => { o.top = u => { const d = Math.abs(u - .5) * 2; return 5 * Math.pow(d, 4); }; }, after: o => { const w = Math.round(o.w * .5) | 1; box(o.c0 + (o.w - w >> 1), o.r0 - 1, w, 1, o.hue, o.l * 1.2); } },
    disc: { after: o => {
      const a = o.c0 - 1, z = o.c1 + 1, r = o.r0;  // neck, lit ring, wide flat plate above it
      rect(g, a * PX, (r - 3) * PY, (z - a) * PX, 5 * PY, 'rgba(0,0,0,0)'); rect(g, o.X, o.Y, o.W, 2 * PY, tone(BLUE, 26));
      for (let c = o.c0; c < o.c1; c++) { win(c, r, '#', ICE, 215, { live: 0 }); put(c, r + 1, 'I', tone(BLUE, 70)); win(c, r + 2, '=', BLUE, 160, { live: 0 }); }
      for (let c = a; c < z; c++) { rect(g, c * PX, (r - 1) * PY + 3, PX, 5, tone(BLUE, 80)); put(c, r - 1, c === a ? '<' : c === z - 1 ? '>' : '=', tone(BLUE, 150)); }
      glow(g, (a + z) / 2 * PX, (r + .5) * PY, 34, 20, PAL.blue[3], .6); beacon(o.c0 + 1, r - 2);
    } },
    fcp: { after: o => { const a = o.c0 + Math.round(o.w * .42), up = Math.round(8.5 * L.U / PY); for (let r = 0; r < 3; r++) for (let c = o.c0; c < o.c1 - 1; c++) rect(g, c * PX, (o.r0 + r) * PY, PX, PY, tone(PALE, r ? 110 : 150)); mast(a, o.r0 - up, o.r0, RED, 150); mast(a + 2, o.r0 - up + 1, o.r0, RED, 120); beacon(a, o.r0 - up - 1); beacon(a + 2, o.r0 - up + 4, { size: 8 }); box(o.c0 + 1, o.r0 - 1, 2, 1, ICE, 50); } },
    plaza: { before: o => { o.rim = 40; }, after: o => {
      const r = o.r0, e = o.b.id.endsWith('_e'); rect(g, o.X, o.Y, o.W, 3 * PY, tone(NAVY, 13)); rect(g, o.X, o.Y, o.W, 1.8, tone(ICE, 95)); rect(g, o.X, o.Y, 1.6, 3 * PY, tone(ICE, 70));
      for (let q = 0; q < 3; q++) for (let c = o.c0; c < o.c1; c++) put(c, r + q, q ? (c === o.c0 ? '|' : ' ') : '_', tone(ICE, c === o.c0 ? 90 : 70)); for (let c = o.c0; c < o.c1; c++) win(c, r + 3, e ? '#' : '=', ICE, e ? 235 : 195, { live: 0 }); glow(g, o.X + o.W / 2, (r + 3.5) * PY, o.W * .9, 22, ICE[3], e ? .5 : .35);
      beacon(o.c0, r - 1); beacon(o.c1 - 1, r - 1); arm(o.c0 + 2, r - 1, 3, NAVY, 85);
    } },
    spire: { before: o => { o.top = u => u > .5 ? (u - .5) * 26 : 0; }, after: o => { mast(o.c0, o.r0 - 4, o.r0, BLUE, 110); beacon(o.c0, o.r0 - 5); } },
    scotia: { before: o => { o.top = u => u < .24 ? 3.2 * PY : u > .78 ? 1.6 * PY : 0; }, after: o => { for (let c = o.c0 + 1; c < o.c1 - 1; c++) win(c, o.r0 + 2, '#', RED, 170, { live: 0 }); beacon(o.c0 + 1, o.r0 - 1); beacon(o.c1 - 1, o.r0); glow(g, o.X + o.W / 2, o.Y + 20, 30, 30, PAL.red[3], .4); } },
    arm: { after: o => { arm(o.c0 + 2, o.r0 - 1, 5, ICE, 100); beacon(o.c0 + 1, o.r0 - 1); } },
    dome: { before: o => { o.top = u => 10 * Math.pow(Math.abs(u - .55) * 1.9, 3); }, after: o => { for (let r = 0; r < 2; r++) for (let c = o.c0; c < o.c1; c++) if (o.inside(c, o.r0 + r)) rect(g, c * PX, (o.r0 + r) * PY, PX, PY, tone(ICE, r ? 90 : 125)); glow(g, o.X + o.W / 2, o.Y + 6, 40, 20, BLUE[3], .5); beacon(o.c0 + 3, o.r0 - 1); } },
    westin: { after: o => { // the round restaurant on the roof
      const m = o.c0 + (o.w >> 1), h = Math.max(3, o.w >> 1) - 1, r = o.r0; box(m - 2, r - 1, 4, 1, NAVY, 26); clear((c, q) => c >= m - h && c < m + h && q <= r - 2 && q >= r - 4);
      rect(g, (m - h) * PX, (r - 4) * PY + 3, 2 * h * PX, 3 * PY - 3, tone(NAVY, 24)); rect(g, (m - h) * PX, (r - 4) * PY + 3, 2 * h * PX, 1.8, tone(ICE, 90));
      for (let c = m - h; c < m + h; c++) { win(c, r - 3, '=', ICE, 190, { live: 0 }); put(c, r - 2, c === m - h ? '(' : c === m + h - 1 ? ')' : '_', tone(NAVY, 100)); }
      glow(g, m * PX, (r - 2.5) * PY, 34, 16, ICE[3], .4);
    } },

    // ---- whole buildings of their own
    simcoe: { full: o => { tower(o.b, Object.assign(o, { hue: NAVY, l: 24, form: 'flat', floors: .3, rim: 70 })); const a = o.c0 + 2, z = o.c1 - 2; for (let r = o.r0 + 3; r < o.r1; r++) for (let c = a; c < z; c++) { const u = (c + .5 - a) / (z - a); rect(g, c * PX, r * PY, PX, PY, tone(BLUE, (26 + 44 * Math.sin(u * 3.14)) * (.8 + .4 * Math.exp((r - o.r1) / 6)))); } rect(g, a * PX, (o.r0 + 3) * PY, (z - a) * PX, 2, tone(ICE, 110)); const q = Object.assign({}, o, { c0: a, c1: z, w: z - a, hue: BLUE, face: () => 1 }); P.office(q, { lit: .4, from: 5 }); } },
    tenyork: { full: o => {
      const w = o.c1 - o.c0; o.top = u => u * 11; tower(o.b, Object.assign(o, { weave: 'lattice', hue: ICE, l: 46, split: .34, floors: .2, wash: .5, edge: 2.4, win: [['punch', { lit: .5, ch: ':', sx: 2, sy: 1, from: 7, z: .28 }], ['office', { lit: .16, step: 3, from: 9 }]] }));
      // the wedge: thick at the left, running out to the right, striped by the frame behind it
      const y = o.Y; for (let c = o.c0; c < o.c1; c++) { const u = (c + .5 - o.c0) / w, a = Math.round(u * 1.3), z = Math.round(lerp(4.6, 2, u)); for (let r = 0; r < z + 1; r++) { if (r < a) { put(c, o.r0 + r, ' ', [0, 0, 0]); continue; } if (r === z) { put(c, o.r0 + r, '_', tone(NAVY, 60)); continue; } win(c, o.r0 + r, r === a ? '=' : (c - o.c0) % 3 === 2 ? '|' : '#', WARM, lerp(232, 150, u) * ((c - o.c0) % 3 === 2 ? .6 : 1), { live: 0 }); } }
      glow(g, o.X + o.W * .3, y + 14, 52, 34, WARM[3], .5); halo(g, o.X + o.W * .35, y + 16, 46, 34, WARM[3], .5); line(g, [[o.X + o.W * .3, y - 1], [o.X + o.W * .62, y - 1]], tone(ICE, 90), 2);
    } },
    qqt: { full: o => {
      const deck = L.wl - Math.max(5, Math.round(8.5 * L.U / PY)); solid(Object.assign(o, { hue: NAVY, l: 40, form: 'flat', floors: .5, top: u => u < .1 || u > .93 ? 2 * PY : 0 })); for (let r = o.r0 + 1; r < deck; r++) for (let c = o.c0; c < o.c1; c++) if (o.inside(c, r)) cell(o, c, r, r % 2 ? '-' : '#', 80 + 60 * hash(c, r, 3), { hue: ICE });
      const q = Object.assign({}, o, { r0: deck, top: null, hue: WINE, l: 46, floors: 0, wash: .2, foot: .6, rim: 150, edge: 0 }); solid(q); for (let r = deck + 1, i = 0; r < o.r1 - 1; r++, i++) for (let c = o.c0 + 1; c < o.c1 - 1; c++) { if ((c - o.c0) % 3 === 0) continue; const k = hash((c - o.c0) / 3 | 0, r >> 1, 9); if (i % 2 === 0) cell(q, c, r, '#', 150 + 85 * k, { hue: k > .25 ? WARM : ICE, live: .05 }); else rect(g, c * PX, r * PY, PX, PY, tone(WARM, 40)); }
      glow(g, o.X + o.W / 2, (deck + 3) * PY, o.W * .7, 34, WARM[3], .22);
    } },
    pair: { full: o => { const m = o.c0 + Math.round((o.c1 - o.c0) * .46), a = Object.assign({}, o, { c1: m, r0: o.r0 + 1, hue: NAVY, l: 26, split: .2, win: [['punch', { lit: .4, ch: '#' }]] }), z = Object.assign({}, o, { c0: m, s: o.s + 5, hue: NAVY, l: 32, split: .3, win: [['punch', { lit: .42, ch: '#' }]] }); tower(o.b, a); C.lift.after(a); tower(o.b, z); for (let r = z.r0 + 1; r < z.r1 - 1; r++) for (let c = z.c1 - 2; c < z.c1; c++) cell(z, c, r, '=', c === z.c1 - 2 ? 120 : 88, { hue: BLUE, live: 0 }); C.lift.after(z); } },
    brookfield: { full: o => {
      const w = o.c1 - o.c0, st = u => { const d = Math.abs(u - .5) * 2; return d > .72 ? 4 * PY : d > .42 ? 2 * PY : 0; }; tower(o.b, Object.assign(o, { weave: 'stone', hue: ICE, l: 46, top: st, split: .3, win: [['punch', { lit: .55, ch: '"', sx: 1, sy: 2, from: 3 }]] }));
      const m = o.c0 + (w >> 1), t = Math.round(5 * L.U / PY); for (let r = o.r0 - t + 1; r < o.r0; r++) win(m, r, 'I', ICE, 200, { live: 0 }); for (let c = m - 1; c <= m + 1; c++) win(c, o.r0 - t, c === m ? '@' : c < m ? '[' : ']', c === m ? WARM : ICE, c === m ? 245 : 170, { live: 0 }); glow(g, (m + .5) * PX, (o.r0 - t + .5) * PY, 26, 26, WARM[3], .6); put(m, o.r0 - t - 1, '^', tone(ICE, 130));
    } },
    square: { full: o => { // the long wall by the ferry docks
      const w = o.c1 - o.c0, m = o.c1 - Math.round(w * .24); const a = Object.assign({}, o, { c1: m, r0: o.r0 + 1, hue: WINE, l: 30, split: 0, form: 'flat', win: [['punch', { lit: .46, ch: '=', sx: 1, sy: 2, dim: 44, dimch: '-', z: .22 }]] }), z = Object.assign({}, o, { c0: m, s: o.s + 3, hue: WINE, l: 44, split: .3, win: [['punch', { lit: .44, ch: '#', sx: 2, sy: 2 }]] }); tower(o.b, a); box(a.c0 + 3, a.r0 - 1, w * .4 | 0, 1, WINE, 30); tower(o.b, z); } },
    cibc: { full: o => { // stacked folded diamonds: each is a bright facet, a dark facet and a drawn edge
      const e = o.b.id === 'cibc_1', w = o.c1 - o.c0; solid(Object.assign(o, { hue: BLUE, l: 40, form: 'flat', floors: .1, edge: 0, rim: 190, wash: .3, top: e ? u => u < .28 ? 0 : 2 * PY : u => u > .75 ? 0 : 1 * PY }));
      const a = e ? o.c0 + 2 : o.c0, n = o.c1 - a & ~1, m = a + n / 2, h = n / 2;
      if (e) for (let r = o.r0; r < o.r1; r++) { cell(o, o.c0, r, 'H', 205, { hue: ICE, live: 0 }); cell(o, o.c0 + 1, r, '!', 90, { hue: BLUE, live: 0 }); }
      for (let r = o.r0 + 1; r < o.r1; r++) { const k = (r - o.r0 - 1) % (2 * h), open = k < h ? k : 2 * h - 1 - k, up = o.up(r); for (let c = a; c < a + n; c++) { const d = c < m ? m - 1 - c : c - m, left = c < m; if (d === open) cell(o, c, r, k < h === left ? '/' : '\\', (left ? 225 : 170) * Math.min(1, up), { hue: ICE, live: 0 }); else if (d < open) { const q = left ? 78 - 5 * d : 24; const ch = knit(WEAVE.lattice, q); cell(o, c, r, ch, q / COV[ch], { hue: BLUE, live: 0 }); } else { const q = left ? 20 : 44; const ch = knit(WEAVE.lattice, q); cell(o, c, r, ch, q / COV[ch], { hue: BLUE, live: 0 }); } } }
      beacon(e ? o.c0 : o.c1 - 1, o.r0 - 1);
    } },
    blade: { full: o => { o.top = u => 26 * Math.pow(u, 1.5); tower(o.b, Object.assign(o, { hue: BLUE, l: 66, form: 'round', floors: .35, wash: .7, rim: 210, edge: 2.4, weave: 'floors' })); P.punch(o, { lit: .3, ch: '=', sx: 1, from: 5 }); beacon(o.c0, o.r0 - 1); } },
    skytower: { full: o => {
      const w = o.c1 - o.c0, at = h => Math.round(L.Y(h) / PY); tower(o.b, Object.assign(o, { weave: 'columns', hue: NAVY, l: 46, tone: 1, split: .2, floors: .3, rim: 60, wash: .1 }));
      const a = o.c0 + 1, z = o.c1 - 2; for (let r = o.r0 + 3; r < o.r1; r++) for (const c of [a, z]) { rect(g, c * PX + 2, r * PY, 2, PY, tone(ICE, c === a ? 95 : 60)); put(c, r, '|', tone(NAVY, (c === a ? 130 : 85))); }
      P.punch(o, { lit: .5, ch: '#', sx: 1, sy: 3, from: 4, z: .5, hue: BLUE }); for (let r = o.r0; r < o.r1; r++) if (o.inside(o.c1 - 1, r)) put(o.c1 - 1, r, 'H', tone(BLUE, 74));
      for (const h of [38, 50, 62]) { const r = at(h); for (let c = o.c0; c < o.c1; c++) { win(c, r, '=', RED, 160, { live: 0 }); rect(g, c * PX, (r - 1) * PY, PX, PY, tone(NAVY, 12)); } glow(g, o.X + o.W / 2, (r + .5) * PY, o.W, 26, PAL.red[3], .5); }
      for (let c = o.c0; c < o.c1; c++) { rect(g, c * PX, o.r0 * PY, PX, 3 * PY, tone(NAVY, 9)); put(c, o.r0, '_', tone(RED, 130)); put(c, o.r0 + 1, (c - o.c0) % 2 ? ':' : '|', tone(NAVY, 120)); put(c, o.r0 + 2, '=', tone(RED, 110)); } beacon(o.c0, o.r0 - 1, { size: 18 }); beacon(o.c1 - 1, o.r0 - 1, { size: 18 });
    } },
    // the Rogers Centre
    stadium: { full: (o, b) => {
      const U = L.U, x0 = L.X(b.x + 1.2 - b.w / 2), x1 = L.X(b.x + 1.2 + b.w / 2), W = x1 - x0, foot = Math.round(L.Y(8.4) / PY) * PY, top = L.Y(b.h + .3), H = foot - top;
      const arc = (a, z, h, peak = .46) => { const p = []; for (let i = 0; i <= 48; i++) { const u = i / 48, d = u < peak ? (peak - u) / peak : (u - peak) / (1 - peak); p.push([lerp(a, z, u), foot - h * (1 - Math.pow(d, 1.95))]); } return p; };
      const out = arc(x0, x1, H), hAt = x => { for (let i = 1; i < out.length; i++) if (x <= out[i][0]) return lerp(out[i - 1][1], out[i][1], (x - out[i - 1][0]) / (out[i][0] - out[i - 1][0])); return foot; };
      clear((c, r) => { const x = (c + .5) * PX, y = (r + .6) * PY; return x > x0 && x < x1 && y > (y > foot ? foot : hAt(x)); });
      // base: dark concrete with a run of tall blue windows
      rect(g, x0, foot, W, L.base - foot, K.grad(g, 0, foot, 0, L.base, [tone(NAVY, 40), tone(NAVY, 24), tone(NAVY, 34)]));
      // shell: three nested surfaces, each darker, each with its own lit lip
      const shell = (p, a, b2, c2) => poly(g, [...p, [p[p.length - 1][0], foot + 1], [p[0][0], foot + 1]], K.grad(g, x0, 0, x1, 0, [a, b2, c2, b2, a]));
      glow(g, x0 + W * .46, top + 12, W * .62, H * 1.1, PAL.blue[3], .3);
      shell(out, tone(BLUE, 74), tone(BLUE, 112), tone(BLUE, 142));
      const mid = arc(x0 + W * .1, x1 - W * .045, H * .73, .45); shell(mid, tone(BLUE, 26), tone(BLUE, 34), tone(BLUE, 44));
      const inn = arc(x0 + W * .155, x1 - W * .1, H * .56, .45); shell(inn, tone(ICE, 40), tone(ICE, 62), tone(ICE, 86));
      line(g, out, tone(BLUE, 70), 7, .6); line(g, out, tone(BLUE, 215), 3.2); line(g, mid, '#03050f', 4); line(g, mid.map(p => [p[0], p[1] + 2.6]), tone(BLUE, 185), 2); line(g, inn, tone(ICE, 190), 1.7);
      // the shell in letters: a blazing outer band, a dark seam, then ribs fanning down inside the second arc
      const hOf = (p, x) => { for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return x < p[0][0] ? 1e9 : lerp(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return 1e9; };
      for (let c = Math.floor(x0 / PX); c <= x1 / PX; c++) { const x = c * PX + 3, o = hOf(out, x), m = hOf(mid, x), q = hOf(inn, x), sl = (hOf(out, x + PX) - hOf(out, x - PX)) / 2 / PY, sm = (hOf(mid, x + PX) - hOf(mid, x - PX)) / 2 / PY;
        for (let r = Math.floor(o / PY); r < foot / PY; r++) { const y = r * PY + 5; if (y < o - 3) continue; const u = (x - x0) / W, sun = .72 + .5 * Math.exp(-Math.pow((u - .4) / .3, 2));
          if (r === Math.floor((o + 1) / PY) || y < o + 6) put(c, r, Math.abs(sl) < .5 ? '"=_'[clamp((o - r * PY) / 3 | 0, 0, 2)] : sl < 0 ? '/' : '\\', tone(ICE, 190 * sun));
          else { const q = Math.floor((y - o - 6) / PY), lip = q % 2 === 1, e = [128, 58, 104, 40, 78, 30][Math.min(5, q)] * sun; put(c, r, Math.abs(sl) < .5 ? (lip ? '-' : '#=='[Math.min(2, q)]) : lip ? (sl < 0 ? '/' : '\\') : (sl < 0 ? '/' : '\\'), tone(lip ? BLUE : q ? ICE : BLUE, e)); } } }
      line(g, [[x0 - 4, foot + 1], [x1 + 4, foot + 1]], '#02040c', 3.4); line(g, [[x0, foot + 4], [x1, foot + 4]], tone(BLUE, 150), 2.2);
      const rr = Math.floor(foot / PY) + 1, ca = Math.round(x0 / PX), cz = Math.round(x1 / PX); for (const [a, n] of [[ca + 3, 5], [cz - 9, 5]]) for (let i = 0; i < n; i++) win(a + i, rr, '=', RED, 165 - 8 * i, { live: .1 });
      const A = Math.round(lerp(ca, cz, .36)), B = Math.round(lerp(ca, cz, .66)); for (let r = rr + 1; r < Math.min(rr + 3, L.wl - 1); r++) for (let c = A; c < B; c++) if ((c - A) % 4 !== 3) win(c, r, 'H', BLUE, r === rr + 1 ? 150 : 110); for (let c = ca + 1; c < cz; c++) if (c < A - 1 || c > B) { if (hash(c, 2, 8) < .3) put(c, rr + 2, hash(c, 3, 8) < .3 ? '"' : '.', tone(hash(c, 4, 8) < .2 ? WARM : NAVY, 120)); }
    } },
  };

  const one = (b, f) => {
    const w = b.w * L.U * (L.phone ? .8 : .93) * (b.x >= 60 && !L.phone ? .96 : 1), x = L.X(b.x); if (x - w / 2 > L.W + 12 || x + w / 2 < -12) return;
    if (b.id === 'dome') return C.stadium.full({}, b);
    const [c0, c1] = cells(x, w), look = LOOK[b.id] || { hue: NAVY, l: 30, win: [['punch', { lit: .4 }]] }, o = Object.assign({ b, c0, c1, w: c1 - c0, r0: Math.round(L.Y(b.h) / PY), s: Math.round(b.x * 3 + 400) % 97 + 3, w0: dusk[f] }, look), k = C[look.crown];
    if (k && k.full) return k.full(o, b); k && k.before && k.before(o); tower(b, o); k && k.after && k.after(o);
  };
  const row = (_g, _S, f) => { g = _g; S = _S; L = S.L; F = f; if (f === 0 || !taken) taken = heroes(); for (const b of SKY.MAP) if (b.f === f && b.id !== 'cn_tower' && b.id !== 'td_terrace') one(b, f); };
  return { row };
})();
