/* Five servers, one leader. The leader's cables are cut on purpose; the others time out, vote and pick a new one,
   and the old one comes back and follows. */
(() => {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, p) => a + (b - a) * p, seg = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // letters five rows high for the words that matter; every stroke is a character on its own paper
  const BIG = {
    ' ': ['  ', '  ', '  ', '  ', '  '], 4: ['H  H', 'H  H', "'==H", '   H', '   H'], '?': ['.==.', 'H  H', "  /'", '  | ', '  O '], A: ['.==.', 'H  H', 'H==H', 'H  H', 'H  H'],
    C: ['.==.', 'H  H', 'H   ', 'H  H', "'=='"], D: ['H==.', 'H  H', 'H  H', 'H  H', "H=='"], E: ['H==', 'H  ', 'H= ', 'H  ', 'H=='], F: ['H==', 'H  ', 'H= ', 'H  ', 'H  '],
    I: ['H', 'H', 'H', 'H', 'H'], K: ['H  /', 'H / ', 'H<  ', 'H \\ ', 'H  \\'], L: ['H  ', 'H  ', 'H  ', 'H  ', 'H=='], N: ['H  H', 'H\\ H', 'H\\\\H', 'H \\H', 'H  H'],
    O: ['.==.', 'H  H', 'H  H', 'H  H', "'=='"], R: ['H==.', 'H  H', "H=='", 'H \\ ', 'H  \\'], S: ['.==.', 'H   ', "'==.", '   H', "'=='"], T: ['=H=', ' H ', ' H ', ' H ', ' H '],
    U: ['H  H', 'H  H', 'H  H', 'H  H', "'=='"], V: ['H   H', 'H   H', 'H   H', ' \\ / ', '  V  ']
  };
  function big(K, c, r, s, ink, paper) {
    for (const l of s) { const g = BIG[l]; let w = 0; for (let y = 0; y < 5; y++) { w = Math.max(w, g[y].length); for (let x = 0; x < g[y].length; x++) if (g[y][x] !== ' ') K.put(c + x, r + y, g[y][x], ink, paper); } c += w + 1; }
    return c;
  }
  // the strip under the picture: small words, the big ones, small words; and where in the story we are
  function strip(K, [before, loud, after], step, steps) {
    K.fill(0, 37, 90, 8, ' ', '#1e0e0d', '#1e0e0d'); K.fill(0, 37, 90, 1, '-', '#6e3554', '#1e0e0d'); let c = 2;
    before.forEach((s, i) => K.text(c, 40 + i * 2, s, '#fff4e6')); if (before.length) c += Math.max(...before.map((s) => s.length)) + 2;
    c = big(K, c, 39, loud, '#b5835f', '#fff4e6') + 1; after.forEach((s, i) => K.text(c, 40 + i * 2, s, '#fff4e6'));
    for (let i = 0; i < steps; i++) K.text(88 - (steps - i) * 4, 37, i === step ? '(@)' : ' o ', i === step ? '#ffab3f' : i < step ? '#9a4a5e' : '#6e4a78', '#1e0e0d');
  }
  // the last moment crumbles, character by character, back into the first
  const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let f0 = null, b0 = null;
  function loop(K, t, dur, paint) {
    const p = (t - dur + .45) / .45; if (p <= 0) { paint(K, t); return; }
    const f = K.G.fg(), b = K.G.bg(); if (!f0 || f0.length !== f.length) { f0 = new Uint8Array(f.length); b0 = new Uint8Array(f.length); }
    paint(K, 0); f0.set(f); b0.set(b); paint(K, t);
    for (let r = 0; r < K.R; r++) for (let c = 0; c < K.C; c++) { if ((ORDER[(r & 3) * 4 + (c & 3)] + .5) / 16 >= p) continue; const i = (r * K.G.cols + c) * 4; for (let k = i; k < i + 4; k++) { f[k] = f0[k]; b[k] = b0[k]; } }
  }

  const CREAM = '#fff4e6', PALE = '#ffe9b0', GOLD = '#ffab3f', SUN = '#ffd36b', CORAL = '#e8705e', DARK = '#140808', LINK = '#8f5a8a', CUTC = '#c25a62';
  const CX = 45, CY = 19.2, RX = 31, RY = 13.2;

  /* ---------- the story: [from, to, when, kind] ---------- */
  const MSG = [];
  for (const s of [.2, 1, 1.8, 2.6]) for (const d of [1, 2, 3, 4]) MSG.push([0, d, s, 'beat']);
  for (const d of [0, 1, 3, 4]) MSG.push([2, d, 3.9, 'ask']);
  for (const d of [1, 3, 4]) MSG.push([d, 2, 4.5, 'yes']);
  for (let s = 5.5; s < 10.6; s += .8) for (const d of [0, 1, 3, 4]) MSG.push([2, d, s, 'beat']);
  const TRAVEL = .45, CUT = 2.4, FIX = 6.9, ELECT = 3.75, WIN = 5.3, STEPDOWN = 7.55, TIMEOUT = [9, 2.3, 1.5, 2, 2.6];
  const cutOff = (a, b, t) => (a === 0 || b === 0) && t >= CUT && t < FIX;
  function lastBeat(i, t) { let last = -1; for (const [f, d, s, k] of MSG) if (k === 'beat' && d === i && s + TRAVEL <= t && !cutOff(f, d, s + TRAVEL * .5)) last = Math.max(last, s + TRAVEL); return last; }
  const role = (i, t) => i === 0 ? t < CUT ? 'lead' : t < STEPDOWN ? 'lost' : 'follow' : i === 2 ? t < ELECT ? 'follow' : t < WIN ? 'ask' : 'lead' : 'follow';

  /* ---------- the pieces ---------- */
  // a server, nine characters wide: lit top, three slots with a lamp each
  const LOOK = {   // body, slots, lit top, edge
    lead: ['#ffab3f', '#a8552c', '#ffd36b', '#8a4218'], ask: ['#e8705e', '#8a3a44', '#ffa06a', '#6e2430'], lost: ['#5b4050', '#3a2535', '#75596a', '#9a7a8a'], follow: ['#6a3d68', '#b48ab4', '#94608e', '#d0a4cc']
  };
  function server(K, x, y, i, ro, t) {
    const [body, slot, lit, edge] = LOOK[ro];
    for (let r = 1; r < 6; r++) K.put(x + 9, y + r, ' ', DARK, DARK); for (let c = 1; c < 9; c++) K.put(x + c, y + 5, ' ', DARK, DARK);
    for (let c = 0; c < 9; c++) { K.put(x + c, y, c % 8 ? '=' : '.', edge, lit); K.put(x + c, y + 4, c % 8 ? '_' : '|', edge, body); }
    for (let r = 0; r < 3; r++) {
      K.put(x, y + 1 + r, '|', edge, body); K.put(x + 8, y + 1 + r, '|', edge, body); K.put(x + 6, y + 1 + r, ' ', edge, body);
      for (let c = 1; c < 6; c++) K.put(x + c, y + 1 + r, c === 1 ? '[' : c === 5 ? ']' : '=', slot, body);
      const on = ro !== 'lost' && Math.floor(t * 4 + i * 1.3 + r * .7) % 3 !== 0; K.put(x + 7, y + 1 + r, on ? '@' : '.', on ? ro === 'lead' ? CREAM : '#a5e8a0' : '#2a1626', on ? ro === 'lead' ? '#c8742a' : '#2e4a2e' : body);
    }
  }
  const CROWN = ['|\\/^\\/|', '|=o=o=|'];
  function crown(K, x, y, dull, a = 1) {
    for (let c = 0; c < 7; c++) { K.put(x + c, y, CROWN[0][c], dull ? '#9a7a60' : SUN, null, a); K.put(x + c, y + 1, CROWN[1][c], dull ? '#5e4636' : c === 2 || c === 4 ? '#c23c34' : '#a8641c', dull ? '#9a7a60' : SUN, a); }
  }
  // a circle of light: the character at each cell leans the way the circle runs there
  function ring(K, x, y, rx, ry, col) {
    let k = -1; for (let i = 0; i < 120; i++) { const a = i * Math.PI / 60, u = Math.cos(a), v = Math.sin(a), px = x + u * rx, py = y + v * ry, c = Math.floor(px), r = Math.floor(py); if (r < 0 || c + r * 90 === k) continue; k = c + r * 90;
      const sl = Math.abs(ry * u / (rx * v || 1e-6)); K.put(c, r, sl > 1.5 ? u < 0 ? '(' : ')' : sl < .3 ? v < 0 ? '-' : py - r < .5 ? '-' : '_' : u * v < 0 ? '\\' : '/', col); }
  }
  // a cable: one character for every step along its longer side; `keep` leaves some of them out
  function cable(K, x0, y0, x1, y1, col, keep) {
    const dx = x1 - x0, dy = y1 - y0, flat = Math.abs(dx) > Math.abs(dy) * 1.25, n = Math.max(1, Math.round(flat ? Math.abs(dx) : Math.abs(dy))), sl = Math.abs(dy / (dx || 1e-6)), s = dx * dy > 0 ? '\\' : '/';
    for (let i = 0; i <= n; i++) { if (keep && i % 5 > 2) continue; const x = x0 + dx * i / n, y = y0 + dy * i / n, f = y - Math.floor(y); K.put(Math.floor(x), Math.floor(y), flat ? sl < .04 ? '-' : f < .33 ? "'" : f < .67 ? '-' : '.' : sl > 5 ? '|' : s, col); }
  }
  const ORB = { beat: ['o', '#8a4a16', GOLD], ask: ['?', '#6e2430', '#ff8a70'], yes: ['+', '#8a5a1e', PALE] };
  const wall = []; for (let r = 0; r < 37; r++) { const p = Math.floor(r / 6.2) / 5; wall.push([[44, 20, 36], [30, 14, 13]].reduce((a, b) => a.map((v, i) => v + (b[i] - v) * p))); }
  const dots = []; for (let r = 0; r < 37; r++) for (let c = 0; c < 90; c++) { const h = hash(c, r + 60); dots.push(h < .04 ? '.' : h < .055 ? "'" : h < .06 ? '+' : ' '); }
  const BOLT = [[21, 7], [19, 7], [17, 7], [15, 11], [18, 7], [14, 6], [10, 5], [6, 5]];   // where each row of the lightning starts, and how wide it is
  const PX = [0, 0, 0, 0, 0], PY = [0, 0, 0, 0, 0];

  function paint(K, t) {
    for (let r = 0; r < 37; r++) for (let c = 0; c < 90; c++) K.put(c, r, dots[r * 90 + c], '#6e4460', wall[r]);
    const rot = -144 * seg(t, 8.4, 9.5);
    for (let i = 0; i < 5; i++) { const a = (-90 + 72 * i + rot) * Math.PI / 180; PX[i] = CX + Math.cos(a) * RX; PY[i] = CY + Math.sin(a) * RY; }

    // the cables; the ones that are cut hang on as dashes with a cross
    const flash = t >= FIX ? clamp(1 - (t - FIX) / .5) : 0;
    for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) {
      const x0 = PX[a], y0 = PY[a], x1 = PX[b], y1 = PY[b];
      if (!cutOff(a, b, t)) { cable(K, x0, y0, x1, y1, (a === 0 || b === 0) && flash > 0 ? K.mix(K.rgb(LINK), K.rgb(PALE), flash) : LINK); continue; }
      cable(K, x0, y0, x1, y1, CUTC, true);
      const mx = Math.floor((x0 + x1) / 2), my = Math.floor((y0 + y1) / 2); K.text(mx - 1, my, '><', '#ffd0c0', '#a83a3e');
    }
    // words on the way: a beat from the leader, a question, a vote
    for (const [f, d, s, k] of MSG) {
      const p = (t - s) / TRAVEL; if (p < 0 || p > 1.25) continue; const dies = cutOff(f, d, s + TRAVEL * .5); if (!dies && p > 1) continue;
      const q = dies ? Math.min(p, .42) : p, x = Math.floor(lerp(PX[f], PX[d], q)), y = Math.floor(lerp(PY[f], PY[d], q)), o = ORB[k];
      if (dies && p > .42) { if (p < .8) { K.put(x - 2, y, '-', CORAL); K.put(x + 2, y, '-', CORAL); K.put(x, y - 1, "'", CORAL); K.put(x, y + 1, '.', CORAL); } continue; }
      K.put(x - 1, y, '(', o[1], o[2]); K.put(x, y, o[0], o[1], o[2]); K.put(x + 1, y, ')', o[1], o[2]);
    }
    // the servers
    for (let i = 0; i < 5; i++) {
      const cx = PX[i], cy = PY[i], ro = role(i, t), x = Math.round(cx - 4.5), y = Math.round(cy - 2.5), mx = x + 4.5, my = y + 2.5;
      if (ro === 'lead') { const p = t * 1.5 % 1; ring(K, mx, my, 8.6, 5.1, '#c8742a'); if (p < .85) ring(K, mx, my, 8.6 + p * 4, 5.1 + p * 2.4, K.mix(K.rgb('#c8742a'), wall[Math.min(36, Math.max(0, y))], .25 + p * .75)); }
      server(K, x, y, i, ro, t);
      if (i === 0 && t < STEPDOWN + .6) { const p = clamp((t - STEPDOWN) / .6); crown(K, x + 1, y - 2 + p * p * 8, ro !== 'lead', 1 - p); }
      if (i === 2 && t >= WIN) { const p = clamp((t - WIN) / .3); crown(K, x + 1, y - 2 - Math.round((1 - p * p) * 5), false); }
      if (ro === 'lead') { K.fill(x, y + 5, 10, 1, ' ', DARK, wall[Math.min(36, y + 5)]); K.text(x + 1, y + 5, ' leader', SUN, wall[Math.min(36, y + 5)]); }
      else if (ro === 'lost') { if (t > CUT + .3) big(K, x + 12, y - 1 + Math.floor(t * 2) % 2, '?', '#7a2a2c', CORAL); }
      else {   // how long since the last word from a leader
        const w = ro === 'ask' ? 1 : clamp((t - Math.max(lastBeat(i, t), i === 0 ? STEPDOWN : -.5)) / TIMEOUT[i]), n = Math.round(w * 9), hot = w > .75;
        for (let c = 0; c < 9; c++) K.put(x + c, y + 6, c < n ? '=' : '.', c < n ? hot ? '#7a2a2c' : '#a8803e' : '#5a3a4a', c < n ? hot ? CORAL : PALE : DARK);
      }
      if (ro === 'ask') { if (t < 4.95) { K.text(x + 12, y + 2, 'vote for me?', '#ffa06a', wall[y + 2]); } else { big(K, x + 11, y, '4', '#b05a34', '#ffa06a'); K.text(x + 16, y + 1, 'votes,', '#ffa06a'); K.text(x + 16, y + 3, 'a majority', '#ffa06a'); } }
    }
    // the cut
    if (t > CUT - .25 && t < CUT + .3) {
      const k = (t - CUT + .25) / .55, x = Math.round(PX[0]), n = Math.ceil(clamp(k * 3) * 8), hot = k > .3 && k < .45 || k > .6 && k < .7;
      for (let r = 0; r < n; r++) { const [a, w] = BOLT[r]; for (let c = 0; c < w; c++) { const end = c === 0 || c === w - 1; K.put(x + a + c, r, r === 3 && c > 6 ? '-' : '/', end ? SUN : hot ? '#e0a040' : '#c8741e', end && r !== 3 ? null : hot ? CREAM : SUN); } }
      if (k > .45) { const r = (k - .45) * 16; for (let a = 0; a < 10; a++) { const an = a * Math.PI / 5; K.put(Math.floor(x + Math.cos(an) * (5 + r)), Math.floor(PY[0] + Math.sin(an) * (3 + r * .6)), a % 2 ? '*' : '+', a % 2 ? SUN : CREAM); } }
    }

    if (t < CUT - .2) strip(K, [[], 'ONE LEADER', ['keeps all five', 'servers in step.']], 0, 4);
    else if (t < ELECT) strip(K, [['Now'], 'CUT', ['the leader off,', 'on purpose.']], 1, 4);
    else if (t < WIN) strip(K, [['No word from it.', 'One server asks for'], 'VOTES', []], 2, 4);
    else if (t < FIX) strip(K, [['Most vote yes:', 'a new leader'], 'TAKES OVER', []], 2, 4);
    else strip(K, [['Back online, the old', 'leader follows.'], 'ALL FINE', []], 3, 4);
  }

  window.Films.raft = { dur: 10, still: 6.1, draw(K, t) { loop(K, t, 10, paint); } };
})();
