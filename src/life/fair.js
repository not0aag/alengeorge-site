/* Centreville: the carousel and the wheel turn. */
(SKY.life = SKY.life || {}).fair = K => {
  const { clamp, smooth } = SKY, { S, cell, set } = K, TAU = Math.PI * 2;
  // one round in 20 s. Six horses, those on our side are seen, each on its brass pole and gently up and down; they pass behind the posts
  const HORSE = ["    /^=", "~###/  ", " />  \\>"], COAT = [[206, 196, 180], [198, 132, 84], [140, 168, 206]], SADDLE = [[226, 66, 90], [80, 176, 212], [226, 172, 70]];
  const carousel = t => { const o = S.carousel; if (!o) return; const n = 6, R = o.w - 3.2, bot = o.r1;
    for (let j = 0; j < n; j++) { const a = j / n * TAU + t * TAU / 20 + .12, z = Math.cos(a); if (z < .12) continue; const k = .22 + .65 * smooth(.12, .6, z), x = Math.round(o.c + Math.sin(a) * R) - 3, up = o.r1 - o.r0 > 3 && Math.sin(t * 1.15 + j * 2.1) > 0 ? 1 : 0, q = COAT[j % 3], put = (c, r, ch, q, k) => { if (Math.abs(c - o.c) < o.w - 1 && r >= o.r0 && !o.posts.includes(c)) { const i = cell(c, r); if (i >= 0) set(i, ch, q, k); } };
      for (let y = 0; y < 3; y++) for (let i = 0; i < 7; i++) { const ch = HORSE[y][i], sad = y === 1 && ch === '#'; put(x + i, bot - 2 - up + y, ch, sad && i === 3 ? SADDLE[j % 3] : q, k * (y === 2 ? .7 : 1)); }
      for (let r = o.r0; r < bot - 1 - up; r++) put(x + 2, r, '|', [226, 176, 92], k * .6); } };
  /* One round in 75 s. Nothing here steps from cell to cell on its own: a spoke is brightest where it runs through the middle of a letter and fades as it leaves;
     whoever passes behind the wheel is out of sight,
     and the rim takes the colour of a cabin while it comes near */
  const CAB = [[255, 92, 120], [255, 208, 110], [110, 214, 255], [140, 246, 170]], N = 12, M = 6;
  const rim = o => { const A = o.R * o.k, B = o.R, seen = new Map(), add = (c, r, ch) => { const i = cell(c, r); if (i >= 0 && !seen.has(i)) seen.set(i, [ch, Math.atan2((r - o.r) / B, (c - o.c) / A)]); };
    for (const s of [-1, 1]) { for (let d = 0; d <= A * .74; d++) { const y = o.r + s * B * Math.sqrt(1 - d * d / A / A) + .5, r = Math.floor(y), f = y - r, sl = d / A > .52; for (const e of d ? [-1, 1] : [1]) add(o.c + e * d, r, sl ? (e * s > 0 ? '/' : '\\') : f < .34 ? '"' : f < .7 ? '-' : '_'); }
      for (let y = 0; y <= B * .67; y++) { const d = Math.round(A * Math.sqrt(1 - y * y / B / B)); for (const e of [-1, 1]) add(o.c + e * d, o.r + s * y, y / B < .42 ? '|' : e * s > 0 ? '/' : '\\'); } } return [...seen]; };
  const wheel = t => { const o = S.wheel; if (!o) return; const A = o.R * o.k, turn = t * TAU / 75, h = Math.ceil(o.R), w = Math.ceil(A); o.rim = o.rim || rim(o);
    for (let y = -h; y <= h; y++) for (let x = -w; x <= w; x++) { const X = x / o.k, d = Math.hypot(X, y); if (d > o.R - .75 || d < 1) continue; const i = cell(o.c + x, o.r + y); if (i < 0 || o.legs.has(i)) continue; const a = Math.atan2(y, X), g = ((a - turn) / TAU * M % 1 + 1.5) % 1 - .5, off = Math.abs(Math.sin(g * TAU / M)) * d, b = a - g * TAU / M, v = 1 - off / (.8 * Math.cos(b) ** 2 + .38 * Math.abs(Math.sin(b))); if (v < .12) { S.code[i] = 32; continue; } const cs = Math.abs(Math.cos(b)) * o.k, sn = Math.abs(Math.sin(b)); set(i, cs > sn * 2.6 ? '-' : sn > cs * 2.2 ? '|' : Math.cos(b) * Math.sin(b) > 0 ? '\\' : '/', [86, 78, 138], smooth(.1, .75, v)); }
    for (const [i, [ch, a]] of o.rim) { const p = (a - turn) / TAU * N, j = Math.round(p), near = Math.exp(-((p - j) ** 2) * 26), q = CAB[(j % 4 + 4) % 4], glow = near * .55; set(i, ch, [138 * (1 - glow) + q[0] * glow, 116 * (1 - glow) + q[1] * glow, 206 * (1 - glow) + q[2] * glow]); }
    for (let j = 0; j < N; j++) { const a = j / N * TAU + turn, i = cell(Math.round(o.c + Math.cos(a) * A), Math.round(o.r + Math.sin(a) * o.R)); if (i >= 0) set(i, 'o', CAB[j % 4], .78 + .22 * Math.sin(a * 2 - t * .5)); }
    const i = cell(o.c, o.r); if (i >= 0) set(i, '@', [255, 224, 160]); };
  return { after: t => { carousel(t); wheel(t); } };
};
