/* One summer day (21 June, 43.65 N) as a film that never stops: which hour the film shows, where the sun stands, what colour the light is. */
(() => {
  const { clamp, lerp, smooth, interp } = SKY, RAD = Math.PI / 180;
  // seconds of film -> hour of the day. Dawn and dusk get more time than noon; after midnight the night runs quickly on to the next dawn
  // It opens at dusk, sinks into the darkest hours and turns slowly to dawn; from there through the day back to dusk
  const SEC = [0, 9, 16.5, 23, 38, 45, 60, 66, 74.5], HRS = [20.7, 22, 24, 28, 30.2, 32, 40, 42, 44.7], LEN = SKY.DAY_LENGTH = 74.5;
  const slope = SEC.map((s, i) => i && i < SEC.length - 1 ? (() => { const a = (HRS[i] - HRS[i - 1]) / (s - SEC[i - 1]), b = (HRS[i + 1] - HRS[i]) / (SEC[i + 1] - s); return 2 * a * b / (a + b); })() : (() => { const a = (HRS[1] - HRS[0]) / SEC[1], b = (HRS[8] - HRS[7]) / (SEC[8] - SEC[7]); return 2 * a * b / (a + b); })());
  SKY.hourAt = t => { const s = (t % LEN + LEN) % LEN; let i = 0; while (i < SEC.length - 2 && s >= SEC[i + 1]) i++; const d = SEC[i + 1] - SEC[i], u = (s - SEC[i]) / d, u2 = u * u, u3 = u2 * u; // smooth through every knot, so time itself never jerks
    return ((2 * u3 - 3 * u2 + 1) * HRS[i] + (u3 - 2 * u2 + u) * d * slope[i] + (3 * u2 - 2 * u3) * HRS[i + 1] + (u3 - u2) * d * slope[i + 1]) % 24; };
  SKY.secondOf = h => { let a = 0, b = LEN, H = h < HRS[0] ? h + 24 : h; const f = s => { const x = SKY.hourAt(s); return s > LEN / 2 && x > HRS[0] - .01 ? HRS[8] : x < HRS[0] - 1e-6 ? x + 24 : x; }; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; f(m) < H ? a = m : b = m; } return a; };

  // the sun over Toronto on daylight time: [height above the horizon, compass bearing] in degrees
  SKY.sun = h => { const H = (h - 13.32) * 15 * RAD, la = 43.65 * RAD, de = 23.44 * RAD, s = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), alt = Math.asin(s), az = Math.atan2(-Math.cos(de) * Math.sin(H), Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.sin(la) * Math.cos(H)); return [alt / RAD, (az / RAD + 360) % 360]; };

  // height of the sun -> the light the city stands in. HIGH and LOW are the sky's own colours at the top and near the horizon, SOFT is the light without a shadow: cool and low when the sun is low, so the skyline stands dark against a warm sky
  const ALT = [-17.5, -15.5, -12, -8, -4, 0, 4, 10, 20, 45], K3 = (T, a) => [0, 1, 2].map(j => interp(a, ALT, T.map(v => v[j])));
  const HIGH = [[0, 0, 0], [0, 0, 1], [0, 1, 6], [2, 4, 18], [5, 10, 40], [8, 20, 68], [8, 31, 86], [7, 36, 96], [7, 46, 126], [7, 56, 146]];
  const LOW = [[0, 0, 0], [1, 1, 2], [10, 6, 20], [34, 18, 42], [66, 36, 64], [92, 44, 66], [108, 62, 64], [92, 80, 90], [76, 96, 134], [62, 92, 146]];
  const GLOW = [[0, 0, 0], [3, 1, 1], [30, 9, 8], [92, 28, 12], [140, 48, 14], [150, 66, 20], [124, 76, 30], [70, 54, 30], [14, 14, 10], [0, 0, 0]];
  const SOFT = [[0, 0, 0], [0, 0, 1], [3, 4, 12], [10, 12, 32], [20, 21, 64], [20, 30, 84], [22, 42, 98], [32, 58, 120], [42, 80, 138], [40, 88, 148]];
  // the golden hour, from about 17:30 to the sunset: GOLD is the soft light then, HONEY what stands low in the west and in the glass
  const GOLD = [[0, 0, 0], [0, 0, 1], [3, 4, 12], [10, 12, 32], [20, 21, 64], [44, 34, 74], [82, 52, 66], [112, 76, 58], [122, 94, 68], [112, 104, 98]], HONEY = [[0, 0, 0], [1, 1, 2], [10, 6, 20], [34, 18, 42], [66, 36, 64], [112, 50, 58], [150, 84, 50], [156, 106, 56], [132, 110, 80], [84, 104, 118]];
  // everything the other files need to know about this moment
  SKY.light = h => { const [alt, az] = SKY.sun(h), am = h < 13.32, up = smooth(-1.6, 6, alt), gold = am ? 0 : smooth(41, 16, alt) * smooth(-5, 3, alt), hot = smooth(0, am ? 22 : 34, alt), k = smooth(-7, 6, alt);
    const sun = [255 * up, lerp(118, 240, hot) * up, lerp(48, 214, hot) * up], high = K3(HIGH, alt), glow = K3(GLOW, alt), cool = K3(SOFT, alt), warm = (a, T) => { const b = K3(T, alt); return a.map((v, j) => lerp(v, b[j], gold * (T === GOLD ? .68 : 1))); }, low = warm(K3(LOW, alt), HONEY), amb = warm(cool, GOLD);
    // how squarely the sun meets each face: 0 the front (south south east), 1 the east side, 2 the west side, 3 a roof or the ground
    const ca = Math.cos(alt * RAD), face = b => Math.max(0, ca * Math.cos((az - b) * RAD)), hit = [face(163), face(73), face(253), Math.max(0, Math.sin(alt * RAD))]; hit[0] += .2 * gold * up; // the glow of the west rakes over the fronts too
    return { h, alt, az, side: am ? 1 : -1, k, dark: smooth(3, -9, alt), sun, high, low, glow, hit, amb, cool, gold,
      wind: smooth(7, 12, h) * (1 - smooth(16.5, 19.5, h)) }; };
})();
