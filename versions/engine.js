/* Letters as paint. A picture is a grid of small letters, each with its own colour; any letter can leave the grid and fly.
   GlyphField draws them with WebGL2 (or plain canvas where that is missing): a soft wash of colour under the letters,
   the letters, then light spilling from the bright ones. No library. */
(function (root) {
'use strict';
// ---- small maths everyone uses
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y, s = 0) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = hash(X, Y, s), q = hash(X + 1, Y, s), r = hash(X, Y + 1, s), w = hash(X + 1, Y + 1, s); return p + (q - p) * u + (r - p) * v + (p - q - r + w) * u * v; };
const fbm = (x, y, s = 0, o = 4) => { let a = .5, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * vn(x, y, s + i * 17); n += a; a *= .5; x *= 2.03; y *= 2.03; } return t / n; };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/* a colour ramp baked to 256 steps, mixed in OKLab so gold to violet never goes muddy. ramp(['#..', ...]) -> Float32Array(768) */
const lin = (c) => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }, gam = (c) => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055);
const toLab = ([r, g, b]) => { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const fromLab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((v) => clamp(gam(Math.max(0, v)), 0, 255)); };
function ramp(list) { const o = new Float32Array(768), L = list.map((c) => toLab(typeof c === 'string' ? hex(c) : c)); for (let i = 0; i < 256; i++) { const p = i / 255 * (L.length - 1), k = Math.min(L.length - 2, Math.floor(p)), f = p - k, c = fromLab(L[k].map((v, j) => v + (L[k + 1][j] - v) * f)); o[i * 3] = c[0]; o[i * 3 + 1] = c[1]; o[i * 3 + 2] = c[2]; } return o; }
/* mix two baked ramps (the evening moving on) */
const mixRamp = (a, b, t, out = new Float32Array(768)) => { for (let i = 0; i < 768; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };

/* ---- the letters. 32..126 are the keyboard; after that, marks of our own:
   DOT a round dot, DAB a brush stroke lying flat, PETAL a small petal, SOFT a soft round glow, RING, LEAF */
const DOT = 1, DAB = 2, PETAL = 3, SOFT = 4, RING = 5, LEAF = 6, code = (c) => c.charCodeAt(0);
const chars = (s) => Uint8Array.from([...s].map(code));
const DIRS = chars('-\\|/'), dir = (a) => { a = ((a % Math.PI) + Math.PI) % Math.PI; return a < .39 || a > 2.75 ? DIRS[0] : a < 1.18 ? DIRS[1] : a < 1.96 ? DIRS[2] : DIRS[3]; };   // a: angle on screen, y down
const EM = 64, TW = 48, TH = 72, ACOLS = 16;   // one letter's tile in the sheet of letters: EM px type in a TW x TH box
function drawTile(g, i, x, y, font) {
  g.save(); g.translate(x + TW / 2, y + TH / 2); g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  if (i >= 32) { g.font = '600 ' + EM + 'px ' + font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const s = String.fromCharCode(i), drop = /[-~=+*.:,'"`^_<>]/.test(s) && i !== 95 && i !== 44 && i !== 46 ? 0 : 0; g.lineWidth = 2.2; g.lineJoin = 'round'; g.strokeText(s, 0, EM * .33 + drop); g.fillText(s, 0, EM * .33 + drop); }
  else if (i === DOT) { g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fill(); }
  else if (i === DAB) { g.lineCap = 'round'; for (let k = 0; k < 9; k++) { const u = (k - 4) / 4; g.lineWidth = 2.6 + 1.6 * hash(k, 3); g.globalAlpha = .72 + .28 * hash(k, 5); g.beginPath(); g.moveTo(-19 + 5 * hash(k, 1), u * 9); g.quadraticCurveTo(0, u * 11 - 2, 19 - 6 * hash(k, 2), u * 7.5); g.stroke(); } }
  else if (i === PETAL) { g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-26, 8, -20, -26, 0, -20); g.bezierCurveTo(20, -26, 26, 8, 0, 26); g.fill(); }
  else if (i === LEAF) { g.beginPath(); g.moveTo(0, 28); g.quadraticCurveTo(-17, 0, 0, -28); g.quadraticCurveTo(17, 0, 0, 28); g.fill(); }
  else if (i === SOFT) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 23); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-TW / 2, -TH / 2, TW, TH); }
  else if (i === RING) { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.stroke(); }
  g.restore();
}
function atlas(make, font) { const c = make(TW * ACOLS, TH * 8), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); for (let i = 1; i < 127; i++) { if (i > LEAF && i < 33) continue; g.save(); g.beginPath(); g.rect((i % ACOLS) * TW, (i / ACOLS | 0) * TH, TW, TH); g.clip(); drawTile(g, i, (i % ACOLS) * TW, (i / ACOLS | 0) * TH, font); g.restore(); } return c; }

/* ---- the field.  opt: { cell: [w, h] css px, max: flying letters, wash 0..1, bloom 0..2, back: '#hex', font }
   Fill per cell: f.ch (letter), f.rgb (3 per cell, 0..255), f.lit (0..255, how much light spills), f.size (1 = normal), f.rot (0), f.ox / f.oy (nudge in css px).
   f.wrgb: the wash under the letters (defaults to f.rgb; set f.ownWash = true to paint it yourself).
   f.fly(x, y, ch, r, g, b, a, sizePx, rot, lit): one free letter this frame, css px. */
class GlyphField {
  constructor(cv, opt = {}) {
    this.cv = cv; this.opt = Object.assign({ cell: [6, 10], max: 9000, wash: .45, bloom: .8, back: '#0a0612', font: '"IBM Plex Mono"', dpr: 3 }, opt); this.make = opt.make || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
    this.gl = opt.soft ? null : cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (this.gl) this.glInit(); else this.g2 = cv.getContext('2d');
  }
  resize(W, H, dpr = 1) {
    this.W = W; this.H = H; this.dpr = Math.min(dpr, this.opt.dpr); this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr); if (this.cv.style) { this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; }
    const [w, h] = this.opt.cell; this.cols = Math.ceil(W / w); this.rows = Math.ceil(H / h); this.cw = W / this.cols; this.chh = H / this.rows; const n = this.n = this.cols * this.rows;
    this.ch = new Uint8Array(n); this.rgb = new Uint8ClampedArray(n * 3); this.wrgb = new Uint8ClampedArray(n * 3); this.lit = new Uint8ClampedArray(n); this.size = new Float32Array(n).fill(1); this.rot = new Float32Array(n); this.ox = new Float32Array(n); this.oy = new Float32Array(n);
    this.cap = n + this.opt.max; this.pos = new Float32Array(this.cap * 4); this.col = new Uint8Array(this.cap * 4); this.kind = new Uint8Array(this.cap * 4); this.free = 0; this.wash = new Uint8Array(n * 4); this.glow = new Uint8ClampedArray(n * 4); this.gacc = new Float32Array(n * 3); this.count = 0;
    if (this.gl) this.glSize(); this.em = Math.min(this.cw / .60, this.chh / .92) * (this.opt.em || 1.12);
  }
  begin() { this.free = 0; this.gacc.fill(0); }
  fly(x, y, ch, r, g, b, a = 1, sizePx = this.em, rot = 0, lit = 0) { const i = this.free; if (i >= this.opt.max || a <= .004 || !ch) return; this.free++; const p = i * 4, P = this.pos, C = this.col; P[p] = x; P[p + 1] = y; P[p + 2] = sizePx; P[p + 3] = rot; C[p] = r < 0 ? 0 : r > 255 ? 255 : r; C[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g; C[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b; C[p + 3] = a >= 1 ? 255 : a * 255; this.kind[p] = ch; if (lit > 0) { const cx = x / this.cw | 0, cy = y / this.chh | 0; if (cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows) { const q = (cy * this.cols + cx) * 3, k = lit * a / 255; this.gacc[q] += r * k; this.gacc[q + 1] += g * k; this.gacc[q + 2] += b * k; } } }
  /* flying letters are drawn over the grid; they sit first in the arrays, so the grid goes behind them (drawn in two calls) */
  end() {
    const { cols, rows, ch, rgb, lit, size, rot, ox, oy, pos, col, kind, wash, glow, gacc, cw, chh, em } = this, W = this.ownWash ? this.wrgb : rgb; let k = this.opt.max; const start = k;
    for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
      const a = i * 3, w = i * 4, l = lit[i]; wash[w] = W[a]; wash[w + 1] = W[a + 1]; wash[w + 2] = W[a + 2]; wash[w + 3] = 255; const q = l / 255; glow[w] = rgb[a] * q + gacc[a]; glow[w + 1] = rgb[a + 1] * q + gacc[a + 1]; glow[w + 2] = rgb[a + 2] * q + gacc[a + 2]; glow[w + 3] = 255;
      const c = ch[i]; if (c < 33 && (c === 0 || c > LEAF)) continue; const p = k * 4; pos[p] = (x + .5) * cw + ox[i]; pos[p + 1] = (y + .5) * chh + oy[i]; pos[p + 2] = em * size[i]; pos[p + 3] = rot[i]; col[p] = rgb[a]; col[p + 1] = rgb[a + 1]; col[p + 2] = rgb[a + 2]; col[p + 3] = 255; kind[p] = c; k++;
    }
    this.count = k - start; if (this.gl) this.glDraw(start); else this.softDraw(start);
  }
  // ---------------- WebGL2
  glInit() {
    const gl = this.gl, prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.pg = prog(`layout(location=0) in vec4 a;layout(location=1) in vec4 c;layout(location=2) in vec4 k;uniform vec2 R;out vec2 uv;out vec4 col;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;vec2 s=vec2(${(TW / EM).toFixed(5)},${(TH / EM).toFixed(5)})*a.z;vec2 o=q*s;float C=cos(a.w),S=sin(a.w);o=vec2(o.x*C-o.y*S,o.x*S+o.y*C);vec2 P=(a.xy+o)/R*2.-1.;gl_Position=vec4(P.x,-P.y,0,1);float g=floor(k.x*255.+.5);uv=(vec2(mod(g,${ACOLS}.),floor(g/${ACOLS}.))+q+.5)/vec2(${ACOLS}.,8.);col=c;}`, `uniform sampler2D T;in vec2 uv;in vec4 col;out vec4 o;void main(){float a=texture(T,uv).a*col.a;o=vec4(col.rgb*a,a);}`);
    const full = `out vec2 v;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);v=q;gl_Position=vec4(q*2.-1.,0,1);}`;
    this.pw = prog(full, `uniform sampler2D T;uniform vec2 S;uniform vec3 B;uniform float K;in vec2 v;out vec4 o;void main(){vec2 p=vec2(v.x,1.-v.y)*S-.5;vec2 f=fract(p),i=floor(p)+.5;f=f*f*(3.-2.*f);o=vec4(mix(B,texture(T,(i+f)/S).rgb,K),1);}`);
    this.pb = prog(full, `uniform sampler2D T;uniform vec2 D;in vec2 v;out vec4 o;void main(){vec3 s=texture(T,v).rgb*.1964;float w[4]=float[4](.1747,.1210,.0650,.0410);for(int i=1;i<5;i++){vec2 d=D*float(i);s+=(texture(T,v+d).rgb+texture(T,v-d).rgb)*w[i-1];}o=vec4(s,1);}`);
    this.pa = prog(full, `uniform sampler2D A,Z;uniform vec2 K;in vec2 v;out vec4 o;void main(){vec2 p=vec2(v.x,1.-v.y);vec3 c=texture(A,p).rgb*K.x+texture(Z,p).rgb*K.y;o=vec4(c,0);}`);
    this.vao = gl.createVertexArray(); this.vb = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()]; this.none = gl.createVertexArray(); const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    this.tA = tex(gl.LINEAR_MIPMAP_LINEAR); this.tW = tex(); this.tG = tex(); this.fb = [0, 1, 2, 3].map(() => ({ t: tex(), f: gl.createFramebuffer() })); this.font();
  }
  font() { if (!this.gl) { this.sheet = null; return; } const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(this.make, this.opt.font)); gl.generateMipmap(gl.TEXTURE_2D); }
  glSize() { const gl = this.gl; gl.bindVertexArray(this.vao); [[this.pos, 4, gl.FLOAT, false], [this.col, 4, gl.UNSIGNED_BYTE, true], [this.kind, 4, gl.UNSIGNED_BYTE, true]].forEach(([d], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.vb[i]); gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); }); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); for (const o of this.fb) { gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); } }
  glDraw(start) {
    const gl = this.gl, { cols, rows, opt } = this, full = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), up = (t, d) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); };
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); up(this.tW, this.wash); up(this.tG, new Uint8Array(this.glow.buffer)); gl.bindVertexArray(this.none);
    if (opt.bloom > 0) { gl.useProgram(this.pb.p); gl.viewport(0, 0, cols, rows); const asp = this.cw / this.chh, pass = (src, dst, x, y) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform2f(this.pb.u.D, x / cols, y / rows); full(); }; const [a, b, c, d] = this.fb; pass(this.tG, b, 1.0, 0); pass(b.t, a, 0, 1.0 * asp); pass(a.t, d, 3.4, 0); pass(d.t, c, 0, 3.4 * asp); pass(c.t, d, 2.2, 0); pass(d.t, c, 0, 2.2 * asp); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(this.pw.p); gl.bindTexture(gl.TEXTURE_2D, this.tW); gl.uniform2f(this.pw.u.S, cols, rows); const B = hex(opt.back); gl.uniform3f(this.pw.u.B, B[0] / 255, B[1] / 255, B[2] / 255); gl.uniform1f(this.pw.u.K, opt.wash); full();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.pg.p); gl.uniform2f(this.pg.u.R, this.W, this.H); gl.bindTexture(gl.TEXTURE_2D, this.tA); gl.bindVertexArray(this.vao);
    const run = (from, n) => { if (!n) return; [[this.pos, 16, gl.FLOAT, false], [this.col, 4, gl.UNSIGNED_BYTE, true], [this.kind, 4, gl.UNSIGNED_BYTE, true]].forEach(([d, st, ty, no], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.vb[i]); gl.bufferSubData(gl.ARRAY_BUFFER, from * st, d, from * 4, n * 4); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, ty, no, st, from * st); gl.vertexAttribDivisor(i, 1); }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    run(start, this.count); run(0, this.free);
    if (opt.bloom > 0) { gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.none); gl.useProgram(this.pa.p); gl.uniform1i(this.pa.u.A, 0); gl.uniform1i(this.pa.u.Z, 1); gl.bindTexture(gl.TEXTURE_2D, this.fb[0].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.fb[2].t); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(this.pa.u.K, opt.bloom * .5, opt.bloom * .85); this.flipY = true; gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  // ---------------- plain canvas (old browsers, and test pictures)
  softDraw(start) {
    const g = this.g2, { cols, rows, opt, dpr } = this, W = this.cv.width, H = this.cv.height; if (!this.sheet) { this.sheet = atlas(this.make, opt.font); this.tiny = this.make(cols, rows); this.tg = this.tiny.getContext('2d'); this.tint = {}; this.tiles = 0; } if (this.tiny.width !== cols || this.tiny.height !== rows) { this.tiny.width = cols; this.tiny.height = rows; }
    const put = (d) => { const im = this.tg.createImageData(cols, rows); im.data.set(d); this.tg.putImageData(im, 0, 0); }; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = opt.back; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; put(this.wash); g.globalAlpha = opt.wash; g.drawImage(this.tiny, 0, 0, W, H); g.globalAlpha = 1;
    const draw = (from, n) => { for (let i = from; i < from + n; i++) { const p = i * 4, c = this.kind[p], z = this.pos[p + 2] * dpr, a = this.col[p + 3] / 255; const key = (this.col[p] >> 4) << 8 | (this.col[p + 1] >> 4) << 4 | this.col[p + 2] >> 4; let T = this.tint[key]; if (!T) T = this.tint[key] = {}; let t = T[c]; if (!t) { if (++this.tiles > 9000) { this.tint = {}; this.tiles = 0; T = this.tint[key] = {}; } t = T[c] = this.make(24, 36); const q = t.getContext('2d'); q.drawImage(this.sheet, (c % ACOLS) * TW, (c / ACOLS | 0) * TH, TW, TH, 0, 0, 24, 36); q.globalCompositeOperation = 'source-in'; q.fillStyle = `rgb(${(this.col[p] >> 4) * 17},${(this.col[p + 1] >> 4) * 17},${(this.col[p + 2] >> 4) * 17})`; q.fillRect(0, 0, 24, 36); }
      const w = z * TW / EM, h = z * TH / EM, r = this.pos[p + 3]; g.globalAlpha = a; if (r) { const C = Math.cos(r), S = Math.sin(r); g.setTransform(C, S, -S, C, this.pos[p] * dpr, this.pos[p + 1] * dpr); g.drawImage(t, -w / 2, -h / 2, w, h); g.setTransform(1, 0, 0, 1, 0, 0); } else g.drawImage(t, this.pos[p] * dpr - w / 2, this.pos[p + 1] * dpr - h / 2, w, h); } g.globalAlpha = 1; };
    draw(start, this.count); draw(0, this.free);
    if (opt.bloom > 0) { put(this.glow); g.globalCompositeOperation = 'lighter'; const s2 = this.make(Math.max(2, cols >> 2), Math.max(2, rows >> 2)), q = s2.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(this.tiny, 0, 0, s2.width, s2.height); g.globalAlpha = Math.min(1, opt.bloom * .45); g.drawImage(this.tiny, 0, 0, W, H); g.globalAlpha = Math.min(1, opt.bloom * .8); g.drawImage(s2, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
}
/* ---- letters that travel. from / to: lists of {x, y, ch, r, g, b, a, size, rot, lit}. Neighbours stay neighbours, so they move like cloth. */
const morton = (x, y) => { let r = 0; for (let i = 0; i < 9; i++) r |= ((x >> i & 1) << (2 * i)) | ((y >> i & 1) << (2 * i + 1)); return r; };
function order(L) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of L) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } const sx = 511 / Math.max(1, x1 - x0), sy = 511 / Math.max(1, y1 - y0); for (const p of L) p._k = morton((p.x - x0) * sx | 0, (p.y - y0) * sy | 0); return L.sort((a, b) => a._k - b._k); }
class Flight {
  /* opt: tap {x, y}, bow (sideways curve, share of the way), spread (how much later the far ones leave, 0..0.6), swirl, via(p, t) optional extra move, keep: true pairs in the given order */
  constructor(from, to, opt = {}) { this.o = Object.assign({ bow: .14, spread: .34, swirl: 0, lit: 90, streak: true }, opt); if (!opt.keep) { order(from); order(to); } const n = Math.max(from.length, to.length), tap = opt.tap || { x: 0, y: 0 }; let far = 1; this.L = []; for (let i = 0; i < n; i++) { const a = from.length ? from[Math.floor(i * from.length / n)] : to[i], b = to.length ? to[Math.floor(i * to.length / n)] : from[i], d = Math.hypot(a.x - tap.x, a.y - tap.y); far = Math.max(far, d); this.L.push({ a, b, d, h: hash(i, 7), dupA: from.length < n && i && Math.floor((i - 1) * from.length / n) === Math.floor(i * from.length / n), dupB: to.length < n && i && Math.floor((i - 1) * to.length / n) === Math.floor(i * to.length / n) }); } for (const q of this.L) q.d /= far; }
  draw(f, k, m = 1) { const { bow, spread, swirl, lit, streak, via } = this.o, span = 1 - spread; for (const q of this.L) { const t = clamp((k - q.d * spread * (.75 + .25 * q.h)) / span), e = t * t * t * (t * (6 * t - 15) + 10), { a, b } = q, dx = b.x - a.x, dy = b.y - a.y, s = Math.sin(Math.PI * e), w = bow * (q.h - .3) * 1.6 + swirl; let x = a.x + dx * e - dy * w * s, y = a.y + dy * e + dx * w * s; const P = { x, y }; if (via) via(P, t, q); const fast = s > .22 && t < .86 && streak, z = lerp(a.size, b.size, e) * (1 + .25 * s); let al = lerp(a.a ?? 1, b.a ?? 1, e); if (q.dupA) al *= ss(0, .25, t); if (q.dupB) al *= 1 - ss(.78, 1, t); al *= m;
      f.fly(P.x, P.y, t > .5 ? b.ch : a.ch, lerp(a.r, b.r, e) + 40 * s, lerp(a.g, b.g, e) + 24 * s, lerp(a.b, b.b, e) + 16 * s, al, z, fast ? Math.sin(t * 9 + q.h * 6) * .5 * s : lerp(a.rot || 0, b.rot || 0, e), lerp(a.lit || 0, b.lit || 0, e) + lit * s); } }
}
root.Glyph = { GlyphField, Flight, order, ramp, mixRamp, hex, clamp, lerp, ss, hash, vn, fbm, dir, chars, code, TAU, DOT, DAB, PETAL, SOFT, RING, LEAF };
if (typeof module !== 'undefined') module.exports = root.Glyph;
})(typeof window !== 'undefined' ? window : globalThis);
