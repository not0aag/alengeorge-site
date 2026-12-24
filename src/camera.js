/* One camera for the whole picture: about 65 m above the gardens of Centre Island, looking north-northwest.
   Every building stands at its real place with its real height; one perspective gives all sizes. Nothing is enlarged or squeezed.
   WORLD: [latitude, longitude, width in metres as seen from the islands, roof in metres above its street, street above the lake, tip of mast]
   Heights are published figures; where none exist they are measured on a photograph from Olympic Island (see SIZES.md for each source). */
(function (R) {
  const SKY = R.SKY, KX = 80600, KY = 111120, rad = Math.PI / 180;
  const EYE = SKY.EYE = { lat: 43.6160, lon: -79.3740, up: 65, az: -12 };
  const WORLD = SKY.WORLD = {
    far1: [43.64002, -79.39353, 42.0, 172.4, 2.6],
    hve1: [43.63951, -79.39241, 43.4, 176.0, 2.4],
    well: [43.64270, -79.39540, 28.1, 174.1, 5.0],
    canada1: [43.64093, -79.39312, 37.9, 231.3, 3.0],
    grid1: [43.63809, -79.39026, 42.3, 68.4, 2.0],
    hve2: [43.63948, -79.39143, 39.8, 153.2, 2.4],
    canada2: [43.64122, -79.39257, 54.0, 202.2, 3.3],
    grid2: [43.63814, -79.38952, 36.0, 72.1, 2.0],
    city1: [43.64019, -79.39111, 34.8, 135.2, 2.7],
    grid3: [43.63814, -79.38885, 35.0, 66.3, 2.0],
    green: [43.63927, -79.38965, 55.0, 98.6, 2.3],
    king1: [43.64577, -79.39388, 51.0, 169, 9.3],
    king2: [43.64477, -79.39265, 50.4, 160, 7.9],
    dome: [43.64132, -79.38959, 221.1, 97, 3.4],
    king3: [43.64567, -79.39252, 42.5, 164.6, 9.2],
    nobu: [43.64545, -79.39139, 50.0, 156, 8.9],
    qq1: [43.63890, -79.38630, 27.1, 97.5, 2.2],
    front300: [43.64405, -79.38976, 23.2, 157.9, 6.8],
    qq2: [43.63873, -79.38536, 24.6, 95.0, 2.1],
    cn: [43.64250, -79.38722, 45.9, 553.3, 4.8],
    qq3: [43.63893, -79.38476, 23.3, 65.6, 2.2],
    ritz: [43.64514, -79.38743, 47.1, 209.5, 8.5],
    wing1: [43.63878, -79.38364, 34.4, 79, 2.1],
    grey: [43.64728, -79.38807, 30.4, 164.8, 11.1],
    simcoe: [43.64487, -79.38633, 75.6, 156.7, 8.0],
    wing2: [43.63878, -79.38288, 34.5, 79, 2.1],
    rbc: [43.64549, -79.38610, 42.7, 184.9, 9.0],
    gap: [43.64890, -79.38726, 24.9, 180.9, 12.9],
    delta: [43.64329, -79.38409, 28.7, 156.8, 5.7],
    td: [43.64518, -79.38491, 65.8, 236.5, 8.5],
    club1: [43.63899, -79.38199, 45.3, 92, 2.2],
    york18: [43.64296, -79.38318, 41.4, 141.2, 5.4],
    ice: [43.64165, -79.38205, 26.4, 202.3, 3.8],
    club2: [43.63909, -79.38105, 42.4, 118, 2.2],
    york16: [43.64248, -79.38206, 13.0, 157, 4.8],
    tenyork: [43.64109, -79.38122, 50.0, 224, 3.1],
    club3: [43.63919, -79.38048, 39.9, 118, 2.3],
    quay: [43.63865, -79.38031, 75.8, 43, 2.1],
    tdc1: [43.64651, -79.38221, 33.8, 182.1, 10.2],
    maple: [43.64272, -79.38097, 18.8, 181.3, 5.1],
    fcp: [43.64883, -79.38212, 65.1, 298.1, 12.8, 355],
    oneyork: [43.64168, -79.38017, 69.9, 156.8, 3.8],
    tdc2: [43.64746, -79.38147, 61.4, 222.8, 11.3],
    plazaW: [43.64223, -79.37966, 31.8, 224, 4.5],
    stregis: [43.64966, -79.38084, 26.0, 236.5, 13.7, 276.9],
    rbcwp: [43.64087, -79.37884, 59.3, 140, 2.9],
    plazaE: [43.64221, -79.37901, 33.7, 233, 4.5],
    commerce: [43.64831, -79.37965, 27.2, 239, 12.3],
    scotia: [43.64941, -79.37984, 31.2, 275, 13.4],
    trust: [43.64639, -79.37894, 39.8, 230.6, 10.1, 260.9],
    hsqC: [43.63987, -79.37789, 101.7, 118, 2.5],
    hsqA: [43.63973, -79.37925, 28.9, 101.8, 2.5],
    hsqB: [43.63978, -79.37889, 35.9, 120, 2.5],
    scott: [43.64832, -79.37679, 22.4, 198.2, 12.3],
    cibcL: [43.64532, -79.37830, 42.5, 243.1, 8.7],
    cibcR: [43.64418, -79.37760, 49.1, 241.3, 7.0],
    qq10: [43.64056, -79.37690, 44.6, 114.2, 2.8],
    pinnacle: [43.64279, -79.37695, 52.4, 173.3, 5.1],
    ltower: [43.64611, -79.37637, 38.5, 205, 9.7],
    westinN: [43.64104, -79.37597, 43.4, 111, 3.0],
    teal: [43.64221, -79.37545, 49.3, 113.5, 4.5],
    sky: [43.64333, -79.37483, 35.3, 351.8, 5.8],
    westinS: [43.64049, -79.37488, 45.3, 127, 2.8],
    star: [43.64146, -79.37424, 55.1, 101.1, 3.6],
    prestige: [43.64361, -79.37404, 46.1, 216.2, 6.2],
    east1: [43.64142, -79.37337, 38.3, 119.1, 3.5],
    east2: [43.64229, -79.37281, 35.2, 114.9, 4.5],
    sugar1: [43.64473, -79.37173, 48.4, 218.4, 7.8],
    low: [43.64131, -79.37198, 201.1, 56.5, 3.4],
    sugar2: [43.64443, -79.37101, 49.0, 230.2, 7.4],
    sugar3: [43.64319, -79.37088, 88.7, 117.3, 5.6],
    nobuW: [43.64545, -79.39098, 26, 156, 9],
    nobuE: [43.64561, -79.39040, 26, 156, 9],
    riu: [43.64732, -79.39183, 22, 156.1, 11],
    festival: [43.64698, -79.39018, 26, 156.7, 10.5],
    rbpS: [43.64636, -79.38003, 38, 180, 10],
    rbpN: [43.64680, -79.37950, 38, 112, 10] };
  const ca = Math.cos(EYE.az * rad), sa = Math.sin(EYE.az * rad);
  const flat = (lat, lon) => { const n = (lat - EYE.lat) * KY, e = (lon - EYE.lon) * KX; return [e * ca - n * sa, n * ca + e * sa]; }; // metres right of the view, metres ahead
  const cn = flat(WORLD.cn[0], WORLD.cn[1]), U = WORLD.cn[3] / cn[1] / 100, X0 = cn[0] / cn[1], Y0 = (WORLD.cn[4] - EYE.up) / cn[1];
  // a point on the ground (or up metres above the lake) -> [x, y, metres ahead]. 1 = 1% of the CN Tower's height; 0,0 = its foot
  SKY.see = (lat, lon, up = 0) => { const [e, n] = flat(lat, lon); return [(e / n - X0) / U, ((up - EYE.up) / n - Y0) / U, n]; };
  SKY.size = (m, ahead) => m / ahead / U; // metres -> units at that distance
  SKY.ground = (x, y) => { const n = -EYE.up / (y * U + Y0), e = (x * U + X0) * n; return [EYE.lat + (n * ca - e * sa) / KY, EYE.lon + (e * ca + n * sa) / KX, n]; }; // the lake-level point under a cell
  // id: [centre x, width, roof, foot, metres ahead, tip]
  SKY.SIZE = {}; for (const id in WORLD) { const w = WORLD[id], p = SKY.see(w[0], w[1], w[3] + w[4]), f = SKY.see(w[0], w[1], w[4]); SKY.SIZE[id] = [p[0], SKY.size(w[2], p[2]), p[1], f[1], p[2], w[5] ? SKY.see(w[0], w[1], w[5] + w[4])[1] : p[1]]; }
  // A tall narrow screen cannot hold the whole shore. There the centre of the city is drawn closer together: same order from left to right, same heights, new [centre x, width]. What is not named here stays out. spread: a tablet is a little wider than a phone for its height, so everything moves apart by that much
  const WIDE = {}; for (const id in SKY.SIZE) WIDE[id] = SKY.SIZE[id].slice();
  const TALL = { king1: [-23.5, 5], king2: [-18, 4.6], nobu: [-12, 4.6], festival: [-6.6, 3.2], dome: [-16.6, 32], front300: [6.4, 3], grey: [15.4, 3.4], gap: [24, 2.6],
    rbc: [10.8, 5.2], td: [19.8, 8.4], ice: [27, 4], tdc1: [30.9, 4.2], fcp: [35.8, 6.6], tdc2: [41, 4.1], stregis: [45, 3.2], rbpS: [48.2, 4], rbpN: [51.3, 3], commerce: [51.4, 3.6], scotia: [54.4, 3.6], trust: [57.8, 3.8], cibcL: [61.5, 4], cibcR: [65.1, 4], ltower: [69.1, 5], sky: [73, 3.3],
    qq3: [6.6, 4.4], wing1: [15, 5.2], quay: [29, 11], low: [58, 12] };
  SKY.frameCity = (tall, spread = 1) => { for (const id in WIDE) { const z = SKY.SIZE[id], w = WIDE[id], p = tall ? spread > 1 && id === 'king1' ? null : TALL[id] : w; z[0] = p ? tall ? p[0] * spread : p[0] : -999; z[1] = p ? tall ? p[1] * spread : p[1] : 4; } SKY.MAP[0].x = SKY.SIZE.td[0]; SKY.MAP[0].w = SKY.SIZE.td[1]; };
  SKY.SHORE = -SKY.see(43.6386, -79.3805, 1)[1]; // how far below the tower's foot the city's edge lies
})(typeof globalThis !== 'undefined' ? globalThis : window);
