(function () {
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeNoise(seed) {
    const r = rng(seed), p = new Uint8Array(512), g = [];
    const base = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
    for (let i = 0; i < 512; i++) p[i] = base[i & 255];
    for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; g.push([Math.cos(a), Math.sin(a)]); }
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const dot = (h, x, y) => { const v = g[h]; return v[0] * x + v[1] * y; };
    return function (x, y) {
      const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255;
      const u = fade(xf), v = fade(yf);
      const aa = p[p[xi] + yi], ab = p[p[xi] + yi + 1], ba = p[p[xi + 1] + yi], bb = p[p[xi + 1] + yi + 1];
      const x1 = dot(aa, xf, yf) + u * (dot(ba, xf - 1, yf) - dot(aa, xf, yf));
      const x2 = dot(ab, xf, yf - 1) + u * (dot(bb, xf - 1, yf - 1) - dot(ab, xf, yf - 1));
      return (x1 + v * (x2 - x1)) * 1.4;
    };
  }
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  window.renderWaveBackground = function (ctx, W, H, o) {
    o = Object.assign({ spacing: 7, intensity: 1, seed: 7, amplitude: 170, color: '165,167,170' }, o || {});
    const s = o.spacing, A = o.amplitude, f = 0.0019;
    const n1 = makeNoise(o.seed), n2 = makeNoise(o.seed + 101), n3 = makeNoise(o.seed + 202);
    const fbm = (n, x, y) => n(x, y) + 0.5 * n(x * 2.03, y * 2.03) + 0.22 * n(x * 4.1, y * 4.1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const B = 40, buckets = Array.from({ length: B }, () => []);
    for (let gy = -A * 1.6; gy < H + A * 1.6; gy += s) {
      for (let gx = -80; gx < W + 80; gx += s) {
        const nx = gx * f, ny = gy * f;
        const h = fbm(n1, nx, ny);
        const h2 = fbm(n1, nx, ny + s * f);
        const px = gx + 46 * n2(nx * 1.2 + 9.1, ny * 1.2);
        const py = gy + A * h;
        if (py < -4 || py > H + 4 || px < -4 || px > W + 4) continue;
        const ratio = 1 + (A * (h2 - h)) / s;
        const fold = ss(0.15, 0.9, Math.abs(1 - ratio));
        const rb = fbm(n3, gx * 0.0011 + gy * 0.0006, gy * 0.0013 - gx * 0.0005);
        const band = ss(-0.25, 0.35, rb);
        const lum = (0.07 + band * (0.38 + fold * 0.6)) * o.intensity;
        if (lum < 0.025) continue;
        const bi = Math.min(B - 1, Math.floor(lum * B));
        buckets[bi].push(px, py, 0.7 + band * 0.55);
      }
    }
    for (let i = 0; i < B; i++) {
      const arr = buckets[i]; if (!arr.length) continue;
      ctx.fillStyle = 'rgba(' + o.color + ',' + ((i + 0.5) / B).toFixed(3) + ')';
      for (let k = 0; k < arr.length; k += 3) { const r = arr[k + 2]; ctx.fillRect(arr[k] - r / 2, arr[k + 1] - r / 2, r, r); }
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  // Vertically seamless tile: noise is periodic in y, so tile bottom continues into tile top.
  function makePNoise(seed) {
    const r = rng(seed), p = new Uint8Array(512), g = [];
    const base = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
    for (let i = 0; i < 512; i++) p[i] = base[i & 255];
    for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; g.push([Math.cos(a), Math.sin(a)]); }
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const dot = (h, x, y) => { const v = g[h]; return v[0] * x + v[1] * y; };
    const md = (a, b) => ((a % b) + b) % b;
    return function (x, y, P) {
      const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255;
      const y0 = md(Y, P) & 255, y1 = md(Y + 1, P) & 255;
      const u = fade(xf), v = fade(yf);
      const aa = p[p[xi] + y0], ab = p[p[xi] + y1], ba = p[p[xi + 1] + y0], bb = p[p[xi + 1] + y1];
      const x1 = dot(aa, xf, yf) + u * (dot(ba, xf - 1, yf) - dot(aa, xf, yf));
      const x2 = dot(ab, xf, yf - 1) + u * (dot(bb, xf - 1, yf - 1) - dot(ab, xf, yf - 1));
      return (x1 + v * (x2 - x1)) * 1.4;
    };
  }

  // Wie der Kunden-Login (renderWaveBackground): klassisches Perlin-Rauschen statt Simplex, ruhigere Wellen.
  // Die Zeit ist die dritte Achse, so bewegen sich die Wellen weiter.
  const VS = `
attribute vec2 aG;
uniform vec2 uRes; uniform float uDpr, uSnap, uFrac, uT, uA, uI, uS, uK, uZ, uF;
varying float vL; varying float vR; varying float vP;
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
vec3 fade(vec3 t){return t*t*t*(t*(t*6.0-15.0)+10.0);}
float cnoise(vec3 P){
 vec3 Pi0=floor(P); vec3 Pi1=Pi0+vec3(1.0); Pi0=mod289(Pi0); Pi1=mod289(Pi1);
 vec3 Pf0=fract(P); vec3 Pf1=Pf0-vec3(1.0);
 vec4 ix=vec4(Pi0.x,Pi1.x,Pi0.x,Pi1.x); vec4 iy=vec4(Pi0.yy,Pi1.yy);
 vec4 ixy=permute(permute(ix)+iy); vec4 ixy0=permute(ixy+Pi0.zzzz); vec4 ixy1=permute(ixy+Pi1.zzzz);
 vec4 gx0=ixy0*(1.0/7.0); vec4 gy0=fract(floor(gx0)*(1.0/7.0))-0.5; gx0=fract(gx0);
 vec4 gz0=vec4(0.5)-abs(gx0)-abs(gy0); vec4 sz0=step(gz0,vec4(0.0));
 gx0-=sz0*(step(0.0,gx0)-0.5); gy0-=sz0*(step(0.0,gy0)-0.5);
 vec4 gx1=ixy1*(1.0/7.0); vec4 gy1=fract(floor(gx1)*(1.0/7.0))-0.5; gx1=fract(gx1);
 vec4 gz1=vec4(0.5)-abs(gx1)-abs(gy1); vec4 sz1=step(gz1,vec4(0.0));
 gx1-=sz1*(step(0.0,gx1)-0.5); gy1-=sz1*(step(0.0,gy1)-0.5);
 vec3 g000=vec3(gx0.x,gy0.x,gz0.x); vec3 g100=vec3(gx0.y,gy0.y,gz0.y); vec3 g010=vec3(gx0.z,gy0.z,gz0.z); vec3 g110=vec3(gx0.w,gy0.w,gz0.w);
 vec3 g001=vec3(gx1.x,gy1.x,gz1.x); vec3 g101=vec3(gx1.y,gy1.y,gz1.y); vec3 g011=vec3(gx1.z,gy1.z,gz1.z); vec3 g111=vec3(gx1.w,gy1.w,gz1.w);
 vec4 n0=tis(vec4(dot(g000,g000),dot(g010,g010),dot(g100,g100),dot(g110,g110))); g000*=n0.x; g010*=n0.y; g100*=n0.z; g110*=n0.w;
 vec4 n1=tis(vec4(dot(g001,g001),dot(g011,g011),dot(g101,g101),dot(g111,g111))); g001*=n1.x; g011*=n1.y; g101*=n1.z; g111*=n1.w;
 float n000=dot(g000,Pf0); float n100=dot(g100,vec3(Pf1.x,Pf0.yz)); float n010=dot(g010,vec3(Pf0.x,Pf1.y,Pf0.z)); float n110=dot(g110,vec3(Pf1.xy,Pf0.z));
 float n001=dot(g001,vec3(Pf0.xy,Pf1.z)); float n101=dot(g101,vec3(Pf1.x,Pf0.y,Pf1.z)); float n011=dot(g011,vec3(Pf0.x,Pf1.yz)); float n111=dot(g111,Pf1);
 vec3 f=fade(Pf0); vec4 nz=mix(vec4(n000,n100,n010,n110),vec4(n001,n101,n011,n111),f.z); vec2 nyz=mix(nz.xy,nz.zw,f.y);
 return mix(nyz.x,nyz.y,f.x)*uK;
}
float fbm(vec3 p){ return cnoise(p)+0.5*cnoise(vec3(p.xy*2.03,p.z*1.7+3.1))+0.22*cnoise(vec3(p.xy*4.1,p.z*2.9+7.3)); }
void main(){
 float f=0.0019*uZ; float wy=aG.y+uSnap; vec2 n=vec2(aG.x,wy)*f;
 float h=fbm(vec3(n,uT)); float h2=fbm(vec3(n.x,n.y+uS*f,uT));
 float px=aG.x+46.0/uZ*cnoise(vec3(n*1.2+vec2(9.1,31.7),uT*0.8));
 float py=aG.y-uFrac+uA/uZ*h;
 float ratio=1.0+uA/uZ*(h2-h)/uS;
 float fold=smoothstep(0.15,0.9,abs(1.0-ratio));
 vec2 bq=vec2(aG.x*0.0011+wy*0.0006,wy*0.0013-aG.x*0.0005)*uZ;
 float band=uF+(1.0-uF)*smoothstep(-0.25,0.35,fbm(vec3(bq+vec2(57.0,13.0),uT*0.6)));
 float lum=(0.07+band*(0.38+fold*0.6))*uI;
 vL=lum<0.025?0.0:min(lum,1.0);
 // Punkt als weiches Quadrat wie fillRect im Login: halbe Kantenlänge vR, Sprite etwas größer für die Kantenpixel
 vR=(0.7+band*0.55)*uDpr*0.5; vP=ceil(2.0*vR)+2.0; gl_PointSize=vP;
 gl_Position=vL>0.0?vec4(px/uRes.x*2.0-1.0,1.0-py/uRes.y*2.0,0.0,1.0):vec4(2.0,2.0,2.0,1.0);
}`;
  const FS = `precision mediump float; varying float vL; varying float vR; varying float vP; uniform vec3 uC1;
void main(){ vec2 u=(gl_PointCoord-0.5)*vP; vec2 o=clamp(min(u+0.5,vec2(vR))-max(u-0.5,vec2(-vR)),0.0,1.0); gl_FragColor=vec4(uC1*vL*o.x*o.y,1.0); }`;

  // Live, slowly morphing waves on the GPU. Returns null if WebGL is unavailable.
  // gain 3.0: im Mittel so hell und ruhig wie der Kunden-Login (gemessen 06.12.2026). c1 ist die einzige Farbe, blue und c2 gibt es nicht mehr.
  // Schmale Bildschirme zeigen sonst nur einen kleinen Ausschnitt der großen Wellen und bleiben oft ganz dunkel.
  // Darum dort weiter herauszoomen: gleiche Punkte, aber mehr vom Wellenbild auf dem Handy.
  // Dazu leuchten die Wellen dort überall schwach mit (FLOOR), damit nie nur Schwarz zu sehen ist. Am Rechner bleibt es wie der Login.
  const narrow = W => Math.min(1, Math.max(0, (900 - W) / 520)); // 0 ab 900 px, 1 bei 380 px und schmaler
  const ZOOM = 0.5, FLOOR = 0.5;
  window.createWaveGL = function (canvas, opts) {
    const o = Object.assign({ spacing: 5.5, amplitude: 170, intensity: 0.8, drift: 10, morph: 1, show: true, gain: 3.0, c1: [63 / 255, 125 / 255, 1] }, opts || {});
    let gl;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { return null; }
    if (!gl) return null;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const U = {}; ['uRes', 'uDpr', 'uSnap', 'uFrac', 'uT', 'uA', 'uI', 'uS', 'uC1', 'uK', 'uZ', 'uF'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    const aG = gl.getAttribLocation(pr, 'aG'), buf = gl.createBuffer();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1, count = 0, gW = 0, gH = 0, gS = 0, drift = (o.drift || 0) * (o.start || 0), mt = (o.morph || 0) * (o.start || 0) * 0.04, last = performance.now(), lastDraw = 0, raf = 0, dirty = true;
    function build() {
      const s = o.spacing, A = o.amplitude, pts = [];
      for (let gy = -A * 1.6 - s; gy < H + A * 1.6 + s; gy += s) for (let gx = -80; gx < W + 80; gx += s) pts.push(gx, gy);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(aG); gl.vertexAttribPointer(aG, 2, gl.FLOAT, false, 0, 0);
      count = pts.length / 2; gW = W; gH = H; gS = s;
    }
    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      // Nur bei echter Größenänderung neu setzen (das leert die Leinwand), dann sofort zeichnen, damit kein schwarzes Bild durchrutscht
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      if (W !== gW || H > gH || o.spacing !== gS) build();
      render(); lastDraw = performance.now(); dirty = false;
    }
    function render() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!o.show || !count) return;
      const s = o.spacing, d = drift + (o.offset || 0), snap = Math.floor(d / s) * s;
      gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uDpr, dpr);
      gl.uniform1f(U.uSnap, snap); gl.uniform1f(U.uFrac, d - snap);
      gl.uniform1f(U.uT, mt); gl.uniform1f(U.uA, o.amplitude); gl.uniform1f(U.uI, o.intensity); gl.uniform1f(U.uS, s);
      gl.uniform3fv(U.uC1, o.c1); gl.uniform1f(U.uK, o.gain); const n = narrow(W); gl.uniform1f(U.uZ, o.zoom || 1 + n * ZOOM); gl.uniform1f(U.uF, o.floor != null ? o.floor : n * FLOOR);
      gl.drawArrays(gl.POINTS, 0, count);
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const moving = !reduced && o.show && (o.drift || o.morph);
      if (moving) { drift += o.drift * dt; mt += o.morph * dt * 0.04; }
      if (!moving && !dirty) return;
      if (moving && now - lastDraw < 32) return;
      lastDraw = now; dirty = false; render();
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    resize(); raf = requestAnimationFrame(frame);
    return {
      set(p) { Object.assign(o, p); if (o.spacing !== gS) build(); dirty = true; },
      destroy() { cancelAnimationFrame(raf); ro.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); }
    };
  };

  window.waveTileHeight = function (spacing) { return Math.round(2400 / (spacing || 7)) * (spacing || 7); };

  window.renderWaveTile = function (ctx, W, T, o) {
    o = Object.assign({ spacing: 7, intensity: 1, seed: 7, amplitude: 170, color: '165,167,170' }, o || {});
    const s = o.spacing, A = o.amplitude, fx = 0.0019;
    const n1 = makePNoise(o.seed), n2 = makePNoise(o.seed + 101), n3 = makePNoise(o.seed + 202);
    const fbm = (n, x, y, P) => n(x, y, P) + 0.5 * n(x * 2.03, y * 2, P * 2) + 0.22 * n(x * 4.1, y * 4, P * 4);
    const P1 = 5, P2 = 6, P3 = 3, fy1 = P1 / T, fy2 = P2 / T, fy3 = P3 / T, TAU = Math.PI * 2;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, T);
    ctx.globalCompositeOperation = 'lighter';
    const B = 40, buckets = Array.from({ length: B }, () => []);
    for (let gy = 0; gy < T; gy += s) {
      const sw = 0.6 * Math.sin(TAU * gy / T);
      for (let gx = -80; gx < W + 80; gx += s) {
        const nx = gx * fx, ny = gy * fy1;
        const h = fbm(n1, nx, ny, P1);
        const h2 = fbm(n1, nx, ny + s * fy1, P1);
        const px = gx + 46 * n2(nx * 1.2 + 9.1, gy * fy2, P2);
        if (px < -4 || px > W + 4) continue;
        let py = (gy + A * h) % T; if (py < 0) py += T;
        const ratio = 1 + (A * (h2 - h)) / s;
        const fold = ss(0.15, 0.9, Math.abs(1 - ratio));
        const rb = fbm(n3, gx * 0.0011 + sw, gy * fy3, P3);
        const band = ss(-0.25, 0.35, rb);
        const lum = (0.07 + band * (0.38 + fold * 0.6)) * o.intensity;
        if (lum < 0.025) continue;
        const bi = Math.min(B - 1, Math.floor(lum * B)), rr = 0.9 + band * 0.7;
        buckets[bi].push(px, py, rr);
        if (py < 3) buckets[bi].push(px, py + T, rr);
        else if (py > T - 3) buckets[bi].push(px, py - T, rr);
      }
    }
    for (let i = 0; i < B; i++) {
      const arr = buckets[i]; if (!arr.length) continue;
      ctx.fillStyle = 'rgba(' + o.color + ',' + ((i + 0.5) / B).toFixed(3) + ')';
      for (let k = 0; k < arr.length; k += 3) { const r = arr[k + 2]; ctx.fillRect(arr[k] - r / 2, arr[k + 1] - r / 2, r, r); }
    }
    ctx.globalCompositeOperation = 'source-over';
  };
})();
