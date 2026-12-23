/* The colours of one evening, shared by everything on the beach. Two-way tables: across = how bright (0..255), down = how warm (0 far from the sun .. 15 in it).
   Read one: q = warm * 768 + (bright * 255 | 0) * 3; T[q], T[q + 1], T[q + 2] */
(function (root) {
  const { ramp } = root.Glyph;
  // ---- colour. Two-way tables: across = how bright, down = how warm (0 far from the sun .. 15 in it)
  const sheet = (cold, mid, hot, extra) => { const a = ramp(cold), b = ramp(mid), c = ramp(hot), o = new Float32Array(768 * 17); for (let w = 0; w < 16; w++) { const q = w / 7.5, p = q < 1 ? a : b, r = q < 1 ? b : c, m = q < 1 ? q : q - 1; for (let i = 0; i < 768; i++) o[w * 768 + i] = p[i] + (r[i] - p[i]) * m; } if (extra) o.set(ramp(extra), 768 * 16); return o; };
  const BLOOM = sheet(['#0e0418', '#230838', '#45105c', '#7a1a88', '#b52cb0', '#e45cd0', '#ffa6e6', '#ffe2f6'], ['#14030f', '#36062c', '#6a0c4e', '#ac1476', '#ee2a94', '#ff64b0', '#ffa8d0', '#ffe6ee'], ['#1a0410', '#4c0a26', '#96183c', '#e43a46', '#ff6c40', '#ff9f4c', '#ffd27a', '#fff4d2'], ['#1c0a22', '#4a2150', '#94508c', '#d897c6', '#f7cde2', '#ffeaf0', '#fff8f4', '#ffffff']);
  const SEA = sheet(['#05030d', '#0b0720', '#190e40', '#33196a', '#5b309c', '#9660c8', '#dcb0f0'], ['#08030d', '#1c0825', '#441048', '#8a1f66', '#d8487e', '#ff8f8e', '#ffd8c0'], ['#10040c', '#3c0e24', '#8c2830', '#e26a34', '#ffae40', '#ffdf86', '#fffbe8']);
  const SKY = ramp(['#060410', '#0b0619', '#170b30', '#30124e', '#5a1a62', '#942a66', '#d64c5a', '#ff8246', '#ffb650', '#ffe08c']), WOOD = ramp(['#07030c', '#1c0a18', '#3e1826', '#7c3428', '#d07a36', '#ffc46a', '#ffeec0']), SUN = ramp(['#ff6a38', '#ff9a38', '#ffc24e', '#ffdf84', '#fff0bc']);
  root.Tones = { sheet, BLOOM, SEA, SKY, WOOD, SUN };
})(typeof window !== 'undefined' ? window : globalThis);
