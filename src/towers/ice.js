SKY.group(K => {
  const { C, Z, PAL, clamp, lerp, smooth, hash, noise, mul, mix, beacon, T, edge, lamp, office, homes, box, put, art, lobby } = K;
  const tile = (q, ch, c) => { q.ch = ch; q.tile = 1; q.c = c; };
  // 16 York: a dark teal office box, a louvred plant floor under a thin roof line, a fin down every other bay
  const york16 = () => { const B = box('york16', { side: 0, shade: q => { const l = 1.1 - .5 * q.u; if (q.k === 0) return tile(q, '_', [130, 236, 255]); if (q.k < 3) return tile(q, q.k === 1 ? '"' : '=', mul([64, 160, 190], l));
      if (office(q, { lit: .62, c: [PAL.ice, PAL.cream, PAL.gold], k: 1, gap: .3, from: 4 })) return; T(q, ['-+-+', ' | |'], [56, 164, 204], { glass: [20, 70, 100] }); } }); art(B.c0 + B.W * .5, B.r0 - 1, ['.n'], [70, 110, 130]); };
  // ICE: a disc on struts, lit from below; a smooth drum of bronze glass; then a round shaft of balconies with a glass seam down the front
  const ice = () => { const B = box('ice', { side: 0, h: Z.ice[2] - 1.2, shade: q => { const z = Math.sin(Math.PI * clamp(q.u * .84 + .12)), l = .22 + 1 * z * z, d = 1 - .35 * smooth(.1, .8, q.k / q.H), L = q.i === 0, R = q.i === q.n - 1, s = Math.floor(q.n * .5), w = q.n > 9 ? 2 : 1;
      if (q.k < 6) { if (q.k === 0) return tile(q, L || R ? '.' : '=', mul([224, 172, 88], l)); if (q.k === 5) return tile(q, L ? '(' : R ? ')' : '=', mul([206, 190, 176], .3 + .8 * l)); // the drum: tall panes, one catching the sky
        const gl = q.i > s ? [120, 116, 132] : [176, 156, 128]; return tile(q, L || R ? '|' : q.k === 3 ? '-' : q.i % 2 ? 'I' : ':', mul(gl, .85 * l)); }
      const odd = q.f % 2, seam = q.i >= s && q.i < s + w;
      if (!odd && !seam && !L && homes(q, { lit: .42, wide: 2, from: 7, up: 0 })) return;
      if (seam) return tile(q, odd ? 'H' : '|', mul([92, 156, 240], .8 * d));
      if (L || R) return tile(q, odd ? (L ? '(' : ')') : L ? '|' : ' ', mul([84, 140, 236], (L ? .75 : .4) * d));
      if (odd) return tile(q, q.i < s ? '=' : '-', mul(q.i < s ? [84, 142, 246] : [56, 92, 196], l * d)); // the slabs: full on the lit side, thin on the far one
      tile(q, q.i % 3 === 1 && hash(q.i, q.f) < .5 ? '.' : ' ', mul([60, 100, 200], .5 * l)); } });
    const a = B.c0 - 2, z = B.c1 + 1, r = B.r0 - 1, m = (a + z) / 2; for (let c = a; c <= z; c++) { const u = Math.abs(c - m) / (z - m), e = c === a ? '<' : c === z ? '>' : null; put(c, r - 1, e || (u < .8 ? '#' : '='), mix([255, 208, 94], [206, 156, 72], u), 1.15, t => .92 + .1 * Math.sin(t * .7)); if (!e) { const rib = Math.abs(c - m) < 1 ? '|' : c < m ? '\\' : '/'; put(c, r, c === a + 1 || c === z - 1 ? (c < m ? '`' : "'") : rib, mul([236, 172, 70], 1.05 - .45 * u), .45); } }
    beacon(C, a + 2, r - 2); beacon(C, z - 2, r - 2); };
  // Ten York: a blade of glass. Leaning white ribs in the wedge at the top, a pale sheet of glass at the left, a fine grid on the main face, balconies round the corner
  const tenyork = () => { const B = box('tenyork', { side: 1, sw: .18, fall: 1.5, seed: 33, shade: q => { const n = q.n, d = 1 - .42 * smooth(.1, .9, q.k / q.H), pane = Math.max(1, Math.round(n * .2)), cut = lerp(4.3, 2.6, q.i / n);
      if (q.face) { if (q.k === 0) return tile(q, '-', [70, 104, 190]); if (homes(q, { lit: .3, wide: 2, from: 6, k: 1.5 })) return; return tile(q, q.f % 2 ? '=' : q.i ? ' ' : '|', mul([30, 58, 150], (.95 - .3 * q.u) * d)); }
      if (q.k < cut) { if (q.i % 2 === 0) { const end = cut - q.k; q.ch = q.k < 1 ? 'n' : '#'; q.c = mul([255, 232, 184], .66 * (1 - .3 * q.u)); q.glow = .85; } else tile(q, q.k < 1 ? '-' : ' ', [170, 150, 120]); return; }
      if (q.i === 0) return edge(q, 'I', [170, 210, 250]);
      if (q.k < cut + 1) return tile(q, q.i % 2 ? '-' : '=', mul([150, 190, 246], .9 - .3 * q.u)); // the sill under the wedge climbs to the right
      if (q.i === n - 1) return edge(q, q.f % 4 === 2 ? '+' : '|', [92, 148, 236], .95);
      if (q.i <= pane) return q.f % 2 ? tile(q, '=', mul(mix([120, 176, 244], [60, 120, 220], noise(q.f * .21, 4)), .86 * d)) : tile(q, ' ', [0, 0, 0]);
      const j = q.i - pane - 1; if (homes(q, { lit: .3, wide: 3, from: 7 })) return;
      const sky = smooth(.5, .72, noise(q.u * 1.6 + q.f * .11, q.f * .05 + 9)); // a cloud's light lying across the glass
      if (j % 3 === 0) return tile(q, q.f % 4 === 2 ? '+' : '|', mul([48, 104, 222], (.8 + .5 * sky) * d)); if (q.f % 4 === 2) return tile(q, '-', mul([48, 104, 222], (.75 + .5 * sky) * d));
      tile(q, sky > .55 && q.f % 2 ? ':' : ' ', mul([60, 116, 224], .7 * sky * d)); } });
    art(B.c0 + B.W * .46, B.r0 - 1, ['_n_'], [128, 140, 176]); beacon(C, B.c0, B.r0 - 1); };
  // Harbourpoint: three round drums of white balcony slabs. Each has its own seam of blue glass, its own shoulder and its own plant room
  const DRUM = {
    club1: { s: .36, seam: '=|', slab: [128, 124, 196], glass: [74, 104, 206], lit: [255, 190, 110], top: u => u < .1 || u > .9 ? 2 : 0, at: .58, roof: [' .___n_.', ' |0|:|:|'] },
    club2: { s: .5, seam: 'H|', slab: [136, 154, 206], glass: [70, 128, 226], lit: [255, 206, 140], top: u => u < .14 ? 2 : u > .94 ? 1 : 0, at: .56, roof: ['   .____.', '.__|=|=|=', '|0||:|:|:'] },
    club3: { s: .74, seam: 'I:', slab: [140, 136, 168], glass: [60, 134, 190], lit: [255, 180, 96], top: u => u < .24 ? 3 : 0, at: .62, roof: ['.--. _n__', '|00|H:H:H'] } };
  const club = id => { const o = DRUM[id], B = box(id, { side: 0, home: 1, top: o.top, shade: q => { const n = q.n, z = Math.sin(Math.PI * clamp(q.u)), l = (.26 + .95 * Math.pow(clamp(1 - Math.abs(q.u - .32) * 1.5), 1.4)) * (1 - .28 * q.k / q.H), s = Math.round(n * o.s), w = n > 11 ? 2 : 1, L = q.i === 0, R = q.i === n - 1, seam = q.i >= s && q.i < s + w, slab = q.f % 2 === 0, left = q.i < s;
      if (q.k === 0) return tile(q, '=', mul(mix(o.slab, [220, 226, 240], .5), .4 + .7 * l));
      if (q.f < 3) { if (q.f === 1) { if (q.i % 4 && noise(q.i * .4, B0(id)) > .56) return lamp(q, hash(q.i >> 2, 3, q.B.seed) < .5 ? PAL.gold : PAL.amber, .5); return tile(q, q.i % 2 ? '|' : ':', mul(o.glass, .8 * l)); } return tile(q, '-', mul(o.slab, l)); } // the set-back top floor behind its terrace
      if (seam) { const cap = q.f === 3; return tile(q, cap ? '#' : o.seam[slab ? 0 : 1], mul(cap ? [104, 172, 220] : o.glass, cap ? .8 : .5 + .5 * l)); }
      if (!slab && homes(q, { lit: .36, wide: 2, up: 1, k: .95 * (.45 + .55 * z) })) return;
      if (L || R) return tile(q, slab ? (L ? '(' : ')') : L ? '|' : ' ', mul(o.slab, .3 + .7 * l));
      if (id === 'club2' && left || id === 'club3' && q.u < .26) return tile(q, slab ? '-' : q.i % 2 ? '|' : ' ', mul(mix(o.slab, o.glass, .6), l * (slab ? .95 : .7))); // a flank of plain glass
      if (slab) return tile(q, id === 'club1' && (q.f >> 1) % 2 && q.i % 5 === 1 ? '-' : '=', mul(o.slab, l)); // the slabs, white where they face the light
      tile(q, q.i % 4 === (q.f >> 1) % 2 * 2 ? '|' : hash(q.i, q.f, 5) < .16 ? '.' : ' ', mul(o.slab, .55 * l)); } });
    const w = o.roof[0].length, c = clamp(Math.round(lerp(B.c0, B.c1, o.at) - w / 2), B.c0, B.c1 - w); art(c, B.r0 - 1, o.roof, mix(o.slab, [190, 180, 170], .4)); if (id === 'club3') beacon(C, c, B.r0 - 1 - o.roof.length, .7); lobby(B, o.lit, .2, .8); };
  const B0 = id => id.charCodeAt(4) * 3.7;
  // Queens Quay Terminal: a sand warehouse in deep bays, its far flank in shade, a blind stair tower at the right, two green glass terraces on top with a gap between them
  const quay = () => { const s = Z.quay, bt = lerp(s[3], s[2], .69), sand = [214, 156, 92];
    const B = C.box({ x: s[0], w: s[1], h: bt, side: -1, sw: .17, fall: 1, seed: 3, shade: q => { const e = q.face ? .42 : 1, n = q.n, y = q.r - q.B.r0, m = 1.1 - .5 * Math.abs(q.u - .4), pier = !q.face && q.i >= n - 3;
      if (q.k === 0) { tile(q, '=', mul([240, 190, 124], e)); return; }
      if (pier) return tile(q, q.i === n - 2 && y % 2 ? ':' : q.i === n - 2 ? ' ' : 'I', mul(sand, q.i === n - 3 ? .8 : .6)); 
      const st = q.face ? 2 : 4, bay = q.i % st === 0 || q.face && q.i === n - 1; if (bay) return tile(q, y % 2 ? 'I' : '+', mul(sand, .72 * e)); if (y % 2 === 0) return tile(q, '-', mul(sand, .74 * e));
      const g = q.i / st | 0, h = hash(g, y, 2); if (h > .9) return tile(q, q.i % 2 ? ':' : '.', [60, 140, 140]); lamp(q, h < .5 ? PAL.gold : h < .78 ? PAL.cream : PAL.amber, m * (.72 + .45 * hash(g, y, 4)), h < .3 && q.i % st === 2 ? 'H' : null); } });
    const up = Math.max(2, Math.round((s[2] - bt) * C.v)), W = B.W, c0 = B.c0, r0 = B.r0, g0 = c0 + Math.round(W * .56), g1 = c0 + Math.round(W * .7), mint = [96, 206, 182];
    for (let y = 1; y <= up; y++) { const a = c0 + 1 + y * 2, z = c0 + W - 1 - y; for (let c = a; c < z; c++) { const r = r0 - y, gap = c > g0 && c < g1, L = c === a || c === g1, R = c === z - 1 || c === g0, k = c < g0 ? 1.05 - .35 * (c - a) / (g0 - a) : .72;
        if (gap && y > up - 1) continue; if (gap) { C.tile(c, r, y === up - 1 ? '_' : c % 2 ? '=' : ' ', [44, 104, 104]); continue; }
        if (!L && !R && y < up && hash(c >> 1, y, 9) < .24) { C.wall(c, r, mul(PAL.amber, .75), 'pane'); continue; }
        C.tile(c, r, L ? (c === a ? '/' : '|') : R ? (c === g0 ? '|' : '\\') : y === up ? '=' : y % 2 ? ((c - a + y * 2) % 3 ? '-' : '+') : (c - a + y * 2) % 3 ? ' ' : '|', mul(y === up || L || R ? mint : [62, 150, 140], (L || R ? .95 : .85) * k)); } }
    art(c0 + W * .3, r0 - up - 1, ['[n]'], [176, 120, 128]); art(c0 + W * .76, r0 - up - 1, ['[=]'], [150, 104, 116]);
    // the glass hall on the quay side, lit green from within
    const h0 = c0 + Math.round(W * .1), h1 = c0 + Math.round(W * .42); for (let y = 2; y <= 4; y++) for (let c = h0 + (y - 2); c < h1; c++) { const r = C.rows - y, i = c - h0; if (c === h0 + y - 2) put(c, r, '/', [120, 220, 190], .2); else if (y === 4) put(c, r, '_', [90, 200, 176], .15); else put(c, r, i % 3 ? (y === 2 ? '#' : '=') : '|', i % 3 ? (y === 2 ? [150, 230, 190] : [64, 170, 150]) : [50, 110, 104], i % 3 && y === 2 ? .3 : .05); } };
  return { york16, ice, tenyork, club, quay };
});
