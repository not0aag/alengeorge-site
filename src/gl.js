/* Puts the letters on the screen: one quad, a letter atlas, two small glow passes. */
(function (R) {
  const SKY = R.SKY;
  SKY.screen = (cv, S) => {
    const { L } = S, { cols, rows, dw, dh } = L; cv.width = cols * dw; cv.height = rows * dh; cv.style.width = cv.width * L.cw / dw + 'px'; cv.style.height = cv.height * L.ch / dh + 'px';
    const g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!g) return null;
    const cover = new Uint8Array(128 * 4), m9 = SKY.masks(6, 9); for (let k = 0; k < 128; k++) { let s = 0; for (let i = 0; i < 54; i++) s += m9[k * 54 + i]; cover[k * 4] = s / 54; cover[k * 4 + 3] = 255; }
    const M = SKY.masks(dw, dh), at = new Uint8Array(16 * dw * 8 * dh); for (let k = 0; k < 128; k++) for (let y = 0; y < dh; y++) at.set(M.subarray((k * dh + y) * dw, (k * dh + y + 1) * dw), (((k >> 4) * dh + y) * 16 + (k & 15)) * dw);
    const vs = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', head = '#version 300 es\nprecision highp float;precision highp int;out vec4 o;';
    const prog = fs => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, head + fs]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(P, x); } g.linkProgram(P); return P; };
    // pass 1: how much light each cell gives. rgb near (plain), second target far (squared)
    const energy = prog(`uniform sampler2D cells,cover;layout(location=1) out vec4 q;void main(){vec4 c=texelFetch(cells,ivec2(gl_FragCoord.xy),0);float k=texelFetch(cover,ivec2(int(c.a*255.+.5),0),0).r;vec3 e=c.rgb*k;o=vec4(e,1.);q=vec4(sqrt(e*e),1.);}`);
    const blur = prog(`uniform sampler2D a;uniform vec2 d;uniform float s;uniform bool sq;uniform bool rt;void main(){ivec2 z=textureSize(a,0);vec3 v=vec3(0.);float t=0.;int r=int(ceil(s*3.));for(int i=-r;i<=r;i++){float w=exp(-float(i*i)/2./s/s);vec3 c=texelFetch(a,clamp(ivec2(gl_FragCoord.xy)+i*ivec2(d),ivec2(0),z-1),0).rgb;v+=w*(sq?c*c:c);t+=w;}o=vec4(v/t,1.);}`);
    const last = prog(`uniform sampler2D cells,atlas,near,far,air;uniform ivec2 cell;uniform float H,lift;void main(){ivec2 p=ivec2(gl_FragCoord.x,H-gl_FragCoord.y);ivec2 c=p/cell,f=p-c*cell;vec4 k=texelFetch(cells,c,0);int n=int(k.a*255.+.5);float m=texelFetch(atlas,ivec2((n&15)*cell.x+f.x,(n>>4)*cell.y+f.y),0).r;vec2 u=(vec2(p)+.5)/vec2(cell)/vec2(textureSize(cells,0));vec3 s=min(texture(near,u).rgb*.56+texture(far,u).rgb*.4392+texture(air,u).rgb,1.);vec3 l=k.rgb*m;o=vec4((1.-(1.-l)*(1.-s))*lift,1.);}`);
    const tex = (w, h, inf, f, data, lin) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, inf, w, h, 0, f, g.UNSIGNED_BYTE, data); for (const q of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, q, lin ? g.LINEAR : g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
    const buf = new Uint8Array(cols * rows * 4), tc = tex(cols, rows, g.RGBA, g.RGBA, buf), ta = tex(16 * dw, 8 * dh, g.R8, g.RED, at), tk = tex(128, 1, g.RGBA, g.RGBA, cover), ab = new Uint8Array(cols * rows * 4); for (let i = 0; i < cols * rows; i++) { for (let c = 0; c < 3; c++) ab[i * 4 + c] = Math.min(255, S.air[i * 3 + c]); ab[i * 4 + 3] = 255; }
    const tr = tex(cols, rows, g.RGBA, g.RGBA, ab, true), T = [0, 1, 2, 3, 4, 5].map(() => tex(cols, rows, g.RGBA, g.RGBA, null, true)), fb = ts => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); ts.forEach((t, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0)); g.drawBuffers(ts.map((_, i) => g.COLOR_ATTACHMENT0 + i)); return f; };
    const f0 = fb([T[0], T[1]]), F = [2, 3, 4, 5].map(i => fb([T[i]])), vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const run = (P, f, w, h, tx, set) => { g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, w, h); g.useProgram(P); const a = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); let i = 0; for (const n in tx) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tx[n]); g.uniform1i(g.getUniformLocation(P, n), i++); } set && set(n => g.getUniformLocation(P, n)); g.drawArrays(g.TRIANGLES, 0, 3); };
    return { draw(lift = 1) { // cells are stored top row first everywhere; only the last pass turns the picture up
      const n = cols * rows; for (let i = 0; i < n; i++) { buf[i * 4] = S.ink[i * 3]; buf[i * 4 + 1] = S.ink[i * 3 + 1]; buf[i * 4 + 2] = S.ink[i * 3 + 2]; buf[i * 4 + 3] = S.code[i]; }
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tc); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, cols, rows, g.RGBA, g.UNSIGNED_BYTE, buf);
      run(energy, f0, cols, rows, { cells: tc, cover: tk });
      const b = (src, f, x, s, sq) => run(blur, f, cols, rows, { a: src }, u => { g.uniform2f(u('d'), x ? 1 : 0, x ? 0 : 1); g.uniform1f(u('s'), s); g.uniform1i(u('sq'), sq ? 1 : 0); });
      b(T[0], F[0], 1, .87); b(T[2], F[1], 0, .61); b(T[1], F[2], 1, 3.5, 1); b(T[4], F[3], 0, 2.2);
      run(last, null, cv.width, cv.height, { cells: tc, atlas: ta, near: T[3], far: T[5], air: tr }, u => { g.uniform2i(u('cell'), dw, dh); g.uniform1f(u('H'), cv.height); g.uniform1f(u('lift'), lift); }); } };
  };
})(window);
