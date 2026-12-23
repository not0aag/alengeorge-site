/* The page's drawing surface: a grid of text characters, nothing else.
   Every cell holds one printable character, the colour of its ink and the colour of the paper behind it.
   Drawing code decides all three. Nothing here ever reads a picture and turns it into text.

   Two ways to draw:
   - put() and stamp() set characters by hand, for things that were lettered as text (js/letters.js).
   - ink() ... done() takes strokes and shapes in page coordinates. A cell is thought of as 4 x 8 squares;
     a stroke fills some of them, and the character whose own shape covers the same squares is used, so a
     rope that leans gets / or \, a sagging one _ or ', and a cell that is covered completely becomes a
     letter of the material it is made of. When a shape covers more than half a cell the character is
     cut out of it instead, which keeps outlines clean from both sides.
   Matching a character by its shape follows Alex Harri's writing on ASCII rendering; the code is our own.

   show() hands two small tables (one texel per cell) to one shader, which looks every character up in a
   sheet drawn once with the page's own font. Without WebGL2 it falls back to drawing changed cells only. */
window.Glyph = (() => {
  const FIRST = 32, COUNT = 95, FACE = '600 100px "Plex Art", ui-monospace, Menlo, Consolas, monospace';
  const face = (px) => FACE.replace('100px', px + 'px');
  const hexes = new Map();
  const rgb = (h) => { if (typeof h !== 'string') return h; let c = hexes.get(h); if (!c) { c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; hexes.set(h, c); } return c; };
  const code = (s) => s.charCodeAt(0) - FIRST;

  /* ---------- what each character covers, on the 4 x 8 squares of a cell ---------- */
  const SHAPES = " .,'`\"-_=~^|!/\\()<>[]{}LJ7rYTvVoOcxX+*%#&8MWH:;il";
  const STROKES = " .,'`\"-_=~|/\\()[]:^v<>";   // for ropes, leaves and strings: only characters that are strokes themselves
  let cover = null, ink = null, cache = new Map(), listeners = [];
  function measure() {
    const S = 6, w = 4 * S, h = 8 * S, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true }); cover = []; ink = new Float32Array(COUNT); cache = new Map();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = face(w / .6); c.fillStyle = '#000';
    for (let g = 0; g < COUNT; g++) {
      c.clearRect(0, 0, w, h); c.fillText(String.fromCharCode(FIRST + g), w / 2, h * .765);
      const d = c.getImageData(0, 0, w, h).data, m = new Float32Array(32); let sum = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = d[(y * w + x) * 4 + 3] / 255; m[(y / S | 0) * 4 + (x / S | 0)] += a / (S * S); sum += a; }
      ink[g] = sum / (w * h); cover[g] = m;
    }
    const known = (set) => [...set].map((s) => { const g = code(s), v = blur(cover[g]); return [g, v, Math.hypot(...v) || 1, ink[g]]; }); soft = known(SHAPES); lines = known(STROKES); lineCache = new Map();
  }
  let soft = [], lines = [], lineCache = new Map();
  // a little blur, so a stroke one square off still counts as nearly right
  function blur(m) {
    const o = new Float32Array(32);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { let s = m[y * 4 + x] * 4, n = 4; for (const [dx, dy, k] of [[1, 0, 1.4], [-1, 0, 1.4], [0, 1, 1.6], [0, -1, 1.6], [1, 1, .6], [-1, 1, .6], [1, -1, .6], [-1, -1, .6]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X > 3 || Y > 7) { n += k * .5; continue; } s += m[Y * 4 + X] * k; n += k; } o[y * 4 + x] = s / n; }
    return o;
  }
  const bits = (m) => { m -= (m >>> 1) & 0x55555555; m = (m & 0x33333333) + ((m >>> 2) & 0x33333333); return (((m + (m >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
  function match(mask, stroke) {
    const store = stroke ? lineCache : cache; let g = store.get(mask); if (g !== undefined) return g;
    const m = new Float32Array(32); for (let i = 0; i < 32; i++) m[i] = (mask >>> i) & 1;
    const v = blur(m), L = Math.hypot(...v) || 1, n = bits(mask) / 32; let best = -9; g = 0;
    for (const [k, s, l, d] of stroke ? lines : soft) { let q = 0; for (let i = 0; i < 32; i++) q += v[i] * s[i]; q = q / (L * l) - Math.abs(Math.min(n, .5) * .8 - d) * .55; if (q > best) { best = q; g = k; } }
    store.set(mask, g); return g;
  }

  /* ---------- a grid ---------- */
  function make(cv, opt = {}) {
    const G = { cv, cols: 0, rows: 0, cw: 6, ch: 10, W: 0, H: 0 };
    let n = 0, fg, bg, mask, tag, touched, tn = 0, stamp = 1, gl = null, paper = null;
    const F = () => fg, B = () => bg; G.fg = F; G.bg = B;

    G.size = (W, H, cw) => {
      const d = window.devicePixelRatio || 1, X = Math.max(3, Math.round(cw * d)), Y = Math.round(X * (opt.ratio || 1.667));
      G.dw = X; G.dh = Y; G.cw = X / d; G.ch = Y / d; G.W = W; G.H = H;
      G.cols = Math.ceil(W / G.cw); G.rows = Math.ceil(H / G.ch); n = G.cols * G.rows;
      fg = new Uint8Array(n * 4); bg = new Uint8Array(n * 4).fill(255); mask = new Uint32Array(n); tag = new Uint16Array(n); touched = new Int32Array(n);
      cv.width = G.cols * X; cv.height = G.rows * Y; cv.style.width = G.cols * G.cw + 'px'; cv.style.height = G.rows * G.ch + 'px';
      if (!cover) measure(); paper = null; sheet();
    };

    /* ---------- by hand ---------- */
    // f, b: [r, g, b]; leave b out to keep what is behind; a: how much of the ink colour shows
    const put = G.put = (c, r, g, f, b, a = 1) => {
      if (c < 0 || r < 0 || c >= G.cols || r >= G.rows) return; const i = (r * G.cols + c) * 4;
      if (b) { if (a >= 1) { bg[i] = b[0]; bg[i + 1] = b[1]; bg[i + 2] = b[2]; } else for (let k = 0; k < 3; k++) bg[i + k] += (b[k] - bg[i + k]) * a; }
      if (g < 0) return;
      if (a >= 1) { fg[i] = f[0]; fg[i + 1] = f[1]; fg[i + 2] = f[2]; } else for (let k = 0; k < 3; k++) fg[i + k] = bg[i + k] + (f[k] - bg[i + k]) * a;
      fg[i + 3] = g; mask[i >> 2] = 0;
    };
    // rows of text; `tone` has the same shape, one key per character: colours[key] = [ink, paper or null]. A space with no key shows what is behind.
    G.stamp = (c0, r0, art, colours, a = 1, dim = 0, to) => {
      const { rows, tone } = art;
      for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
        const s = rows[y][x], k = tone && tone[y] ? tone[y][x] : '.', q = colours[k === undefined || k === ' ' ? '.' : k]; if (s === ' ' && (!k || k === '.' || k === ' ')) continue; if (!q) continue;
        let f = rgb(q[0]), b = q[1] ? rgb(q[1]) : null; if (dim) { f = mix(f, to, dim); if (b) b = mix(b, to, dim); }
        put(c0 + x, r0 + y, code(s), f, b, a);
      }
    };

    /* ---------- strokes and shapes, in page pixels ---------- */
    let sx, sy, cur = null;
    G.ink = (colour, o = {}) => { cur = { f: rgb(colour), o }; stamp = (stamp + 1) & 65535 || 1; tn = 0; sx = 4 / G.cw; sy = 8 / G.ch; return G; };
    const dot = (X, Y) => {   // one square, in fine coordinates
      if (X < 0 || Y < 0) return; const c = X >> 2, r = Y >> 3; if (c >= G.cols || r >= G.rows) return; const i = r * G.cols + c;
      if (cur.o.clip && !cur.o.clip(X / sx, Y / sy)) return;
      if (tag[i] !== stamp) { tag[i] = stamp; mask[i] = 0; touched[tn++] = i; } mask[i] |= 1 << ((Y & 7) * 4 + (X & 3));
    };
    G.line = (x0, y0, x1, y1, w = 1) => {
      x0 *= sx; x1 *= sx; y0 *= sy; y1 *= sy; const dx = x1 - x0, dy = y1 - y0, m = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      if (m > 9000 || !(m === m)) return; const hx = w * sx / 2, hy = w * sy / 2, fat = hx > .6 || hy > .8;
      for (let k = 0; k <= m; k++) { const x = x0 + dx * k / m, y = y0 + dy * k / m; if (!fat) { dot(Math.floor(x), Math.floor(y)); continue; }
        for (let Y = Math.floor(y - hy + .5); Y < y + hy + .001; Y++) for (let X = Math.floor(x - hx + .5); X < x + hx + .001; X++) if (((X + .5 - x) / hx) ** 2 + ((Y + .5 - y) / hy) ** 2 <= 1.3) dot(X, Y); }
      return G;
    };
    G.curve = (x0, y0, cx, cy, x1, y1, w = 1, seg = 14) => { let px = x0, py = y0; for (let i = 1; i <= seg; i++) { const t = i / seg, a = (1 - t) ** 2, b = 2 * (1 - t) * t, c = t * t, x = a * x0 + b * cx + c * x1, y = a * y0 + b * cy + c * y1; G.line(px, py, x, y, w); px = x; py = y; } return G; };
    G.poly = (p) => {   // [x, y, x, y, ...]
      let lo = 1e9, hi = -1e9; const m = p.length; for (let i = 1; i < m; i += 2) { const y = p[i] * sy; if (y < lo) lo = y; if (y > hi) hi = y; }
      for (let Y = Math.max(0, Math.floor(lo)); Y <= Math.min(G.rows * 8 - 1, hi); Y++) { const v = Y + .5, xs = [];
        for (let i = 0, j = m - 2; i < m; j = i, i += 2) { const ay = p[i + 1] * sy, by = p[j + 1] * sy; if ((ay > v) !== (by > v)) xs.push((p[i] + (v - ay) / (by - ay) * (p[j] - p[i])) * sx); }
        xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let X = Math.max(0, Math.round(xs[q])); X < Math.min(G.cols * 4, Math.round(xs[q + 1])); X++) dot(X, Y); }
      return G;
    };
    G.oval = (x, y, rx, ry = rx) => { for (let Y = Math.floor((y - ry) * sy); Y <= (y + ry) * sy; Y++) for (let X = Math.floor((x - rx) * sx); X <= (x + rx) * sx; X++) if ((((X + .5) / sx - x) / rx) ** 2 + (((Y + .5) / sy - y) / ry) ** 2 <= 1) dot(X, Y); return G; };
    // turn the squares into characters. o.fill(c, r) picks the letter where a shape covers a whole cell,
    // o.lit is the ink of those letters, o.a how strongly the shape stands before what is behind it
    G.done = () => {
      const { f, o } = cur, a = o.a === undefined ? 1 : o.a, lit = o.lit ? rgb(o.lit) : f, thin = o.thin || 0;
      for (let q = 0; q < tn; q++) {
        const i = touched[q], m = mask[i], k = bits(m), j = i * 4; if (k <= thin) continue;
        let r = f[0], g = f[1], b = f[2]; if (a < 1) { r = bg[j] + (r - bg[j]) * a; g = bg[j + 1] + (g - bg[j + 1]) * a; b = bg[j + 2] + (b - bg[j + 2]) * a; }
        const c = i % G.cols, y = i / G.cols | 0, cov = k / 32, full = o.open ? 33 : 27;
        if (k >= full) { const s = o.fill ? o.fill(c, y) : 35; let l = lit; if (o.light) l = o.light(c, y) || lit; bg[j] = r; bg[j + 1] = g; bg[j + 2] = b; fg[j] = r + (l[0] - r) * a; fg[j + 1] = g + (l[1] - g) * a; fg[j + 2] = b + (l[2] - b) * a; fg[j + 3] = typeof s === 'number' ? s - FIRST : code(s); }
        else if (k > 16 && !o.open) { const h = match(~m >>> 0, 1); fg[j] = bg[j]; fg[j + 1] = bg[j + 1]; fg[j + 2] = bg[j + 2]; fg[j + 3] = h; bg[j] = r; bg[j + 1] = g; bg[j + 2] = b; }
        else {   // a stroke: its character in the ink colour, the paper leaning toward the ink by how much is covered
          const p = o.pad === undefined ? cov * .9 : o.pad * cov * 2, R = bg[j] + (r - bg[j]) * p, Q = bg[j + 1] + (g - bg[j + 1]) * p, S = bg[j + 2] + (b - bg[j + 2]) * p; let s = k > 20 && o.fill ? o.fill(c, y) : match(m, o.loose ? 0 : 1); if (typeof s !== 'number') s = code(s);
          bg[j] = R; bg[j + 1] = Q; bg[j + 2] = S; if (k > 20) { const l = o.light ? o.light(c, y) || lit : lit; r = l[0]; g = l[1]; b = l[2]; } fg[j] = r; fg[j + 1] = g; fg[j + 2] = b; fg[j + 3] = s; }
      }
      return G;
    };

    /* ---------- onto the screen ---------- */
    let atlas = null, atlasKey = '';
    function sheet() {
      const X = G.dw, Y = G.dh, key = X + 'x' + Y + (ready ? 1 : 0); if (key === atlasKey) return; atlasKey = key;
      atlas = document.createElement('canvas'); atlas.width = X * 16; atlas.height = Y * 6; const c = atlas.getContext('2d', { willReadFrequently: true });
      c.font = face(X / .6); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      for (let g = 0; g < COUNT; g++) { c.save(); c.beginPath(); c.rect((g % 16) * X, (g / 16 | 0) * Y, X, Y); c.clip(); c.fillText(String.fromCharCode(FIRST + g), (g % 16 + .5) * X, ((g / 16 | 0) + .765) * Y); c.restore(); }
      if (gl) gl.sheet();
    }
    function start() {
      if (opt.flat || !Glyph.webgl()) return null; let c = null; try { c = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); } catch (e) {}
      if (!c) return null;
      const sh = (t, s) => { const x = c.createShader(t); c.shaderSource(x, s); c.compileShader(x); return x; }, p = c.createProgram();
      c.attachShader(p, sh(c.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));
      c.attachShader(p, sh(c.FRAGMENT_SHADER, `#version 300 es
precision highp float;precision highp int;uniform sampler2D F,B,A;uniform ivec2 S;uniform int H;out vec4 o;
void main(){ivec2 p=ivec2(int(gl_FragCoord.x),H-1-int(gl_FragCoord.y));ivec2 c=p/S;vec4 f=texelFetch(F,c,0),b=texelFetch(B,c,0);int g=int(f.a*255.+.5);
float a=texelFetch(A,ivec2(g%16,g/16)*S+p-c*S,0).r;o=vec4(mix(b.rgb,f.rgb,a),1);}`));
      c.linkProgram(p); if (!c.getProgramParameter(p, c.LINK_STATUS)) return { c, lost: true, sheet() {}, show() {} };
      const tex = (u) => { const t = c.createTexture(); c.activeTexture(c.TEXTURE0 + u); c.bindTexture(c.TEXTURE_2D, t); for (const [k, v] of [[c.TEXTURE_MIN_FILTER, c.NEAREST], [c.TEXTURE_MAG_FILTER, c.NEAREST], [c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE], [c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE]]) c.texParameteri(c.TEXTURE_2D, k, v); return t; };
      c.useProgram(p); tex(0); tex(1); tex(2); ['F', 'B', 'A'].forEach((s, i) => c.uniform1i(c.getUniformLocation(p, s), i)); c.pixelStorei(c.UNPACK_ALIGNMENT, 1);
      const uS = c.getUniformLocation(p, 'S'), uH = c.getUniformLocation(p, 'H'); let size = '';
      return { c, sheet() { const d = atlas.getContext('2d').getImageData(0, 0, atlas.width, atlas.height).data, a = new Uint8Array(atlas.width * atlas.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; c.activeTexture(c.TEXTURE2); c.texImage2D(c.TEXTURE_2D, 0, c.R8, atlas.width, atlas.height, 0, c.RED, c.UNSIGNED_BYTE, a); },
        show() { const k = G.cols + 'x' + G.rows + '@' + G.dw, fresh = k !== size; size = k;
          if (fresh) { c.viewport(0, 0, cv.width, cv.height); c.uniform2i(uS, G.dw, G.dh); c.uniform1i(uH, cv.height); }
          [fg, bg].forEach((t, i) => { c.activeTexture(c.TEXTURE0 + i); if (fresh) c.texImage2D(c.TEXTURE_2D, 0, c.RGBA8, G.cols, G.rows, 0, c.RGBA, c.UNSIGNED_BYTE, t); else c.texSubImage2D(c.TEXTURE_2D, 0, 0, 0, G.cols, G.rows, c.RGBA, c.UNSIGNED_BYTE, t); });
          c.drawArrays(c.TRIANGLES, 0, 3); } };
    }
    G.flatten = null;
    G.show = () => {
      if (gl === null && !paper) { gl = start() || false; if (gl) gl.sheet(); }
      if (gl) { gl.show(); return; }
      // no graphics chip: paint only the cells that changed
      const c = G.flatten || (G.flatten = cv.getContext('2d')), X = G.dw, Y = G.dh;
      if (!paper) { paper = { f: new Uint32Array(n).fill(0xffffffff), b: new Uint32Array(n) }; c.font = face(X / .6); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; }
      const f32 = new Uint32Array(fg.buffer), b32 = new Uint32Array(bg.buffer);
      for (let i = 0; i < n; i++) { if (f32[i] === paper.f[i] && b32[i] === paper.b[i]) continue; paper.f[i] = f32[i]; paper.b[i] = b32[i]; const x = i % G.cols * X, y = (i / G.cols | 0) * Y, j = i * 4;
        c.fillStyle = `rgb(${bg[j]},${bg[j + 1]},${bg[j + 2]})`; c.fillRect(x, y, X, Y); if (fg[j + 3]) { c.fillStyle = `rgb(${fg[j]},${fg[j + 1]},${fg[j + 2]})`; c.fillText(String.fromCharCode(FIRST + fg[j + 3]), x + X / 2, y + Y * .765); } }
    };
    G.redress = () => { atlasKey = ''; paper = null; if (G.cols) { measure(); sheet(); if (gl && gl.c && gl.c.isContextLost && gl.c.isContextLost()) gl = null; } };
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { gl = null; paper = null; atlasKey = ''; sheet(); G.show(); });
    const heard = () => { G.redress(); if (opt.again) opt.again(); }; listeners.push(heard);
    G.free = () => { listeners = listeners.filter((f) => f !== heard); };
    return G;
  }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // the sheet is drawn with the page's own font as soon as it is there
  let ready = false;
  if (document.fonts && document.fonts.load) document.fonts.load(face(20)).then(() => { ready = true; cover = null; listeners.forEach((f) => f()); }, () => {});
  // try the graphics chip once, on a canvas of its own, so the page's canvas can still be painted the plain way
  let chip; const webgl = () => { if (chip === undefined) { try { const c = document.createElement('canvas').getContext('webgl2'); chip = !!c && !c.isContextLost(); const x = c && c.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { chip = false; } } return chip; };
  return { make, webgl, rgb, mix, code, ink: (g) => (cover || measure(), ink[g]), face, match, FIRST };
})();
