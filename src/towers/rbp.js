/* Royal Bank Plaza: two pleated towers of glass with real gold in it, their roofs cut like the teeth of a saw. From the islands the south one shows as a gold sliver between the two Harbour Plaza towers; on a phone it stands free. */
SKY.group(K => { const { C, box, mul, hash, edge, lamp, mod } = K, GOLD = [236, 172, 66], DEEP = [96, 60, 18];
  const rbp = id => { const W = Math.max(4, Math.round(K.Z[id][1] * C.u)), p = W < 10 ? 2 : 3, B = box(id, { side: 0, top: u => (Math.floor(u * W) % p) * Math.max(1, Math.round((p > 2 ? .8 : 1.4) * C.v)), shade: q => {
      // pleats: each fold has a bright side and a dark one. Rooms are lit on the bright sides, fold by fold, so the gold glows from inside
      const a = q.i % p, g = q.i / p | 0, y = q.r - q.B.r0, f = y >> 1, z = 1 - .7 * K.smooth(.1, .8, q.k / q.H);
      if (q.k < 1) return edge(q, a ? '\\' : '/', [255, 206, 104], a ? .7 : 1.15);
      if (y > 5 && y % 2 && q.b > 3 && hash(g, f / 3 | 0, 31) < .5 && hash(q.i, f, 33) < .86) return lamp(q, a ? [150, 92, 26] : [196, 134, 48], (.62 + .3 * hash(g, f, 34)) * z, a ? '-' : '=');
      q.tile = 1; q.ch = a === 0 ? '|' : mod(y, 6) === 0 ? '-' : ' '; q.c = a === 0 ? mul(GOLD, .5 * z) : mul(DEEP, .95 * z); } }); return B; };
  return { rbp: (...a) => K.slim(rbp)(...a) }; });
