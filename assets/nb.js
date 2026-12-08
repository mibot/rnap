/* nb.js — utilidades compartidas de los cuadernos interactivos (sin dependencias). */
window.NB = (() => {
  const root = document.documentElement;

  /* ---------- colores del tema, resueltos desde las variables CSS ---------- */
  let probe = null;
  function rgb(v) {
    if (!probe) { probe = document.createElement('span'); probe.style.display = 'none'; document.body.appendChild(probe); }
    probe.style.color = `var(${v})`;
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0];
    return m.slice(0, 3).map(Number);
  }
  const col = (v, a = 1) => { const c = rgb(v); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const themeFns = [];
  const onTheme = f => themeFns.push(f);
  const fireTheme = () => themeFns.forEach(f => f());
  new MutationObserver(fireTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fireTheme); } catch (e) {}

  /* Redibuja cuando cambia el tamaño del escenario o el tema. */
  function live(el, draw) {
    let raf = 0;
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(go); ro.observe(el); onTheme(go);
    return go;
  }

  /* ---------- lienzo con densidad de píxeles correcta ---------- */
  function ctx(c) {
    const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    const W = Math.max(1, r.width), H = Math.max(1, r.height);
    c.width = Math.round(W * d); c.height = Math.round(H * d);
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g, W, H };
  }

  /* ---------- controles ---------- */
  function range(id, fmt = v => v, cb) {
    const el = document.getElementById(id);
    const out = document.querySelector(`output[for="${id}"]`);
    const upd = () => { if (out) out.textContent = fmt(+el.value); };
    el.addEventListener('input', () => { upd(); cb && cb(+el.value); });
    upd();
    return () => +el.value;
  }
  const $ = s => document.querySelector(s);
  const on = (ids, ev, fn) => ids.forEach(i => document.getElementById(i).addEventListener(ev, fn));
  const fx = (v, n = 2) => (Math.abs(v) < 1e-12 ? 0 : v).toFixed(n).replace('-', '−');

  /* ---------- números aleatorios reproducibles ---------- */
  function rng(seed = 1) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function randn(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
  const Phi = x => 0.5 * (1 + erf(x / Math.SQRT2));

  /* ---------- conjuntos de datos 2D (clases 0/1) ---------- */
  function dataset(kind, n = 200, noise = 0.1, seed = 7) {
    const r = rng(seed), P = [];
    for (let i = 0; i < n; i++) {
      let x, y, c;
      if (kind === 'xor') { x = r() * 2 - 1; y = r() * 2 - 1; c = (x * y > 0) ? 1 : 0; x += randn(r) * noise * .5; y += randn(r) * noise * .5; }
      else if (kind === 'circulos') { c = i % 2; const a = r() * 2 * Math.PI, rad = c ? 0.35 + randn(r) * noise * .5 : 0.85 + randn(r) * noise * .5; x = rad * Math.cos(a); y = rad * Math.sin(a); }
      else if (kind === 'lunas') { c = i % 2; const a = r() * Math.PI; if (c) { x = 1 - Math.cos(a); y = 0.5 - Math.sin(a); } else { x = Math.cos(a); y = Math.sin(a); } x = (x - 0.5) * 0.85 + randn(r) * noise; y = (y - 0.25) * 0.85 + randn(r) * noise; }
      else { c = i % 2; const cx = c ? 0.45 : -0.45; x = cx + randn(r) * 0.25; y = (c ? 0.3 : -0.3) + randn(r) * 0.25; } // separable
      P.push({ x, y, c });
    }
    return P;
  }

  /* ---------- red neuronal multicapa mínima (entrenada en el navegador) ---------- */
  const ACT = {
    tanh: [Math.tanh, (z, a) => 1 - a * a],
    relu: [z => z > 0 ? z : 0, z => z > 0 ? 1 : 0],
    sigmoid: [z => 1 / (1 + Math.exp(-z)), (z, a) => a * (1 - a)],
    linear: [z => z, () => 1]
  };
  class MLP {
    constructor(sizes, act = 'tanh', out = 'sigmoid', seed = 1) {
      this.s = sizes; this.act = act; this.out = out; const r = rng(seed);
      this.W = []; this.b = []; this.t = 0;
      for (let l = 0; l < sizes.length - 1; l++) {
        const n = sizes[l], m = sizes[l + 1], sc = act === 'relu' ? Math.sqrt(2 / n) : Math.sqrt(1 / n);
        this.W.push(Float64Array.from({ length: n * m }, () => randn(r) * sc));
        this.b.push(Float64Array.from({ length: m }, () => act === 'relu' ? 0.01 : 0));
      }
      this.mW = this.W.map(w => new Float64Array(w.length)); this.vW = this.W.map(w => new Float64Array(w.length));
      this.mb = this.b.map(w => new Float64Array(w.length)); this.vb = this.b.map(w => new Float64Array(w.length));
    }
    fwd(x) {
      const A = [Float64Array.from(x)], Z = [];
      for (let l = 0; l < this.W.length; l++) {
        const n = this.s[l], m = this.s[l + 1], a = A[l], W = this.W[l], b = this.b[l];
        const z = new Float64Array(m), o = new Float64Array(m), last = l === this.W.length - 1;
        const f = ACT[last ? this.out : this.act][0];
        for (let j = 0; j < m; j++) { let s = b[j]; for (let i = 0; i < n; i++) s += W[j * n + i] * a[i]; z[j] = s; o[j] = f(s); }
        Z.push(z); A.push(o);
      }
      return { A, Z };
    }
    predict(x) { const { A } = this.fwd(x); return A[A.length - 1][0]; }
    /* gradiente promedio sobre el lote; pérdida BCE (salida sigmoide) o MSE (salida lineal) */
    grad(X, Y) {
      const L = this.W.length, gW = this.W.map(w => new Float64Array(w.length)), gb = this.b.map(w => new Float64Array(w.length));
      let loss = 0;
      for (let k = 0; k < X.length; k++) {
        const { A, Z } = this.fwd(X[k]), y = Y[k], p = A[L][0];
        let d;
        if (this.out === 'sigmoid') { const q = Math.min(Math.max(p, 1e-7), 1 - 1e-7); loss += -(y * Math.log(q) + (1 - y) * Math.log(1 - q)); d = Float64Array.of(p - y); }
        else { loss += (p - y) ** 2; d = Float64Array.of(2 * (p - y)); }
        for (let l = L - 1; l >= 0; l--) {
          const n = this.s[l], m = this.s[l + 1], a = A[l];
          for (let j = 0; j < m; j++) { gb[l][j] += d[j]; for (let i = 0; i < n; i++) gW[l][j * n + i] += d[j] * a[i]; }
          if (l > 0) {
            const nd = new Float64Array(n), df = ACT[this.act][1];
            for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < m; j++) s += this.W[l][j * n + i] * d[j]; nd[i] = s * df(Z[l - 1][i], A[l][i]); }
            d = nd;
          }
        }
      }
      const N = X.length; gW.forEach(g => g.forEach((v, i) => g[i] = v / N)); gb.forEach(g => g.forEach((v, i) => g[i] = v / N));
      return { gW, gb, loss: loss / N };
    }
    step(X, Y, lr = 0.1, method = 'gd') {
      const { gW, gb, loss } = this.grad(X, Y);
      if (method === 'adam') {
        this.t++; const b1 = 0.9, b2 = 0.999, c1 = 1 - b1 ** this.t, c2 = 1 - b2 ** this.t;
        const up = (P, G, M, V) => P.forEach((p, l) => { for (let i = 0; i < p.length; i++) { M[l][i] = b1 * M[l][i] + (1 - b1) * G[l][i]; V[l][i] = b2 * V[l][i] + (1 - b2) * G[l][i] ** 2; p[i] -= lr * (M[l][i] / c1) / (Math.sqrt(V[l][i] / c2) + 1e-8); } });
        up(this.W, gW, this.mW, this.vW); up(this.b, gb, this.mb, this.vb);
      } else {
        this.W.forEach((w, l) => w.forEach((v, i) => w[i] = v - lr * gW[l][i]));
        this.b.forEach((w, l) => w.forEach((v, i) => w[i] = v - lr * gb[l][i]));
      }
      return loss;
    }
  }

  /* ---------- campo de decisión en un lienzo: f(x,y) -> probabilidad de la clase 1 ---------- */
  function field(g, W, H, dom, f, res = 70) {
    const off = document.createElement('canvas'); off.width = res; off.height = res;
    const og = off.getContext('2d'), img = og.createImageData(res, res);
    const c0 = rgb('--pru'), c1 = rgb('--car'), bg = rgb('--bg');
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const x = dom[0] + (i + .5) / res * (dom[1] - dom[0]), y = dom[3] - (j + .5) / res * (dom[3] - dom[2]);
      const p = f(x, y), c = p >= .5 ? c1 : c0, a = Math.min(1, Math.abs(p - .5) * 2) * 0.42 + 0.06, k = (j * res + i) * 4;
      img.data[k] = bg[0] + (c[0] - bg[0]) * a; img.data[k + 1] = bg[1] + (c[1] - bg[1]) * a; img.data[k + 2] = bg[2] + (c[2] - bg[2]) * a; img.data[k + 3] = 255;
    }
    og.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, W, H);
  }
  /* mapeo de dominio a píxeles para un lienzo cuadrado o no */
  function mapper(W, H, dom) {
    return { X: x => (x - dom[0]) / (dom[1] - dom[0]) * W, Y: y => (dom[3] - y) / (dom[3] - dom[2]) * H, ix: px => dom[0] + px / W * (dom[1] - dom[0]), iy: py => dom[3] - py / H * (dom[3] - dom[2]) };
  }
  function points(g, P, m, r = 4) {
    const c0 = col('--pru'), c1 = col('--car'), bg = col('--bg');
    for (const p of P) { g.beginPath(); g.arc(m.X(p.x), m.Y(p.y), r, 0, 7); g.fillStyle = p.c ? c1 : c0; g.fill(); g.lineWidth = 1.2; g.strokeStyle = bg; g.stroke(); }
  }

  /* ---------- gráficos de líneas en SVG ---------- */
  function ticks(a, b, n = 5) {
    const span = b - a; if (!(span > 0)) return [a];
    const step0 = span / n, mag = 10 ** Math.floor(Math.log10(step0)), r = step0 / mag;
    const step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = [];
    for (let v = Math.ceil(a / step) * step; v <= b + step * 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }
  const fmtT = v => { const a = Math.abs(v); if (Number.isInteger(v) && a < 1e6) return String(v).replace('-', '−'); return (a >= 1e5 || (a > 0 && a < 0.01)) ? v.toExponential(0).replace('-', '−') : String(+v.toFixed(3)).replace('-', '−'); };
  /* o: {x:[a,b], y:[a,b], xl, yl, logy, series:[{pts,color,w,dash,area}], dots:[{x,y,color,r}], vlines:[{x,color,dash,label}], hlines} */
  function plot(svg, o) {
    const W = svg.clientWidth || 400, H = svg.clientHeight || 300, narrow = W < 520;
    const m = { l: narrow ? 40 : 52, r: 14, t: 14, b: o.xl ? 44 : 30 };
    const ly = v => o.logy ? Math.log10(Math.max(v, 1e-12)) : v;
    const [x0, x1] = o.x, y0 = ly(o.y[0]), y1 = ly(o.y[1]);
    const sx = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r);
    const sy = v => H - m.b - (ly(v) - y0) / (y1 - y0) * (H - m.t - m.b);
    const ink = col('--ink'), mute = col('--mute'), rule = col('--rule');
    let s = '';
    const xt = ticks(x0, x1, narrow ? 4 : 6);
    const yt = o.logy ? ticks(y0, y1, 4).filter(v => Number.isInteger(v)).map(v => 10 ** v) : ticks(y0, y1, narrow ? 4 : 5);
    for (const v of yt) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${sy(v)}" y2="${sy(v)}" stroke="${rule}"/><text x="${m.l - 6}" y="${sy(v) + 4}" text-anchor="end" font-size="12" fill="${mute}">${o.logy ? '10' + '<tspan dy="-5" font-size="9">' + fmtT(Math.log10(v)) + '</tspan>' : fmtT(v)}</text>`;
    for (const v of xt) s += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${H - m.b}" y2="${H - m.b + 4}" stroke="${mute}"/><text x="${sx(v)}" y="${H - m.b + 17}" text-anchor="middle" font-size="12" fill="${mute}">${fmtT(v)}</text>`;
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="${ink}"/>`;
    if (o.xl) s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 8}" text-anchor="middle" font-size="13" fill="${mute}">${o.xl}</text>`;
    if (o.yl) s += `<text x="${m.l + 4}" y="${m.t + 12}" font-size="13" fill="${mute}">${o.yl}</text>`;
    s += `<defs><clipPath id="${svg.id}c"><rect x="${m.l}" y="${m.t - 2}" width="${W - m.l - m.r}" height="${H - m.t - m.b + 2}"/></clipPath></defs><g clip-path="url(#${svg.id}c)">`;
    for (const v of (o.vlines || [])) s += `<line x1="${sx(v.x)}" x2="${sx(v.x)}" y1="${m.t}" y2="${H - m.b}" stroke="${v.color || mute}" stroke-dasharray="${v.dash || '4 4'}" stroke-width="1.5"/>`;
    for (const v of (o.hlines || [])) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${sy(v.y)}" y2="${sy(v.y)}" stroke="${v.color || mute}" stroke-dasharray="${v.dash || '4 4'}" stroke-width="1.5"/>`;
    for (const se of (o.series || [])) {
      const pts = se.pts.filter(p => isFinite(p[1]) && (!o.logy || p[1] > 0));
      if (!pts.length) continue;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + Math.max(-1e4, Math.min(1e4, sy(p[1]))).toFixed(1)).join('');
      if (se.area) s += `<path d="${d}L${sx(pts[pts.length - 1][0])} ${sy(o.y[0])}L${sx(pts[0][0])} ${sy(o.y[0])}Z" fill="${se.color}" opacity=".14"/>`;
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.w || 2.2}" stroke-dasharray="${se.dash || ''}" stroke-linejoin="round"/>`;
    }
    for (const p of (o.dots || [])) s += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${p.r || 5}" fill="${p.color || ink}" stroke="${col('--bg')}" stroke-width="1.5"/>`;
    s += '</g>';
    for (const v of (o.vlines || [])) if (v.label) s += `<text x="${sx(v.x) + 5}" y="${m.t + 12 + (v.dy || 0)}" font-size="12" fill="${v.color || mute}">${v.label}</text>`;
    svg.innerHTML = s;
    return { sx, sy, m, W, H };
  }

  /* ---------- mínimos cuadrados con regularización L2 (QR de Householder) ---------- */
  function ridge(X, y, lam) {
    const n = X.length, p = X[0].length, s = Math.sqrt(lam);
    const A = X.map(r => r.slice()).concat(Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => i === j ? s : 0)));
    const b = y.slice().concat(Array(p).fill(0)), m = n + p;
    for (let k = 0; k < p; k++) {
      let nr = 0; for (let i = k; i < m; i++) nr += A[i][k] ** 2; nr = Math.sqrt(nr); if (nr === 0) continue;
      const a = A[k][k] > 0 ? -nr : nr, v = []; for (let i = k; i < m; i++) v.push(A[i][k]); v[0] -= a;
      const vv = v.reduce((t, q) => t + q * q, 0); if (vv === 0) continue;
      for (let j = k; j < p; j++) { let d = 0; for (let i = k; i < m; i++) d += v[i - k] * A[i][j]; d = 2 * d / vv; for (let i = k; i < m; i++) A[i][j] -= d * v[i - k]; }
      let d = 0; for (let i = k; i < m; i++) d += v[i - k] * b[i]; d = 2 * d / vv; for (let i = k; i < m; i++) b[i] -= d * v[i - k];
    }
    const w = Array(p).fill(0);
    for (let i = p - 1; i >= 0; i--) { let t = b[i]; for (let j = i + 1; j < p; j++) t -= A[i][j] * w[j]; w[i] = Math.abs(A[i][i]) < 1e-14 ? 0 : t / A[i][i]; }
    return w;
  }
  const poly = (x, d) => Array.from({ length: d + 1 }, (_, k) => x ** k);

  /* ---------- descarga del notebook (.ipynb dentro de un .zip) ---------- */
  function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  /* Versión autónoma: en GitHub Pages se muestra «Abrir en Colab» (rama main, carpeta raíz del repositorio). */
  function setupColab() {
    const a = document.getElementById('colab'); if (!a) return;
    const h = location.hostname; if (!h.endsWith('.github.io')) return;
    const user = h.split('.')[0], parts = location.pathname.split('/').filter(Boolean);
    parts.pop(); // nombre del archivo .html
    const repo = parts.length ? parts.shift() : h, sub = parts.length ? parts.join('/') + '/' : '';
    a.href = `https://colab.research.google.com/github/${user}/${repo}/blob/main/${sub}${a.dataset.nbfile}`;
    a.hidden = false;
  }
  async function setupDownload() {
    const btn = document.querySelector('[data-nb]'); if (!btn) return;
    const msg = document.getElementById('dlmsg');
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
    if (!dl) { btn.disabled = true; if (msg) msg.textContent = 'La descarga funciona al abrir este cuaderno en claude.ai.'; return; }
    btn.disabled = false;
    btn.addEventListener('click', async () => {
      const id = btn.dataset.nb, name = btn.dataset.name;
      try {
        msg.textContent = 'Preparando el archivo…';
        const txt = await (await fetch(`ipynb/${id}.json`)).text();
        if (!window.JSZip) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
        const z = new JSZip(); z.file(`${name}.ipynb`, txt);
        const blob = await z.generateAsync({ type: 'blob' });
        await dl.save({ filename: `${name}.zip`, data: blob });
        msg.textContent = 'Listo: descomprime el .zip y abre el .ipynb en Colab o Jupyter.';
      } catch (e) {
        msg.textContent = e && e.code === 'declined' ? 'Descarga cancelada.' : 'No se pudo descargar en esta vista. Ábrelo en claude.ai desde un navegador.';
      }
    });
  }

  /* ---------- bloques de código con pestañas y botón Copiar ---------- */
  function setupCode() {
    document.querySelectorAll('.code').forEach(box => {
      const pres = [...box.querySelectorAll('pre')], head = box.querySelector('.code-h'), tabs = head.querySelector('.tabs');
      if (pres.length > 1) {
        pres.forEach((p, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = p.dataset.tab; b.setAttribute('role', 'tab');
          b.setAttribute('aria-selected', i === 0); if (i) p.hidden = true;
          b.addEventListener('click', () => { pres.forEach(q => q.hidden = q !== p); tabs.querySelectorAll('button').forEach(q => q.setAttribute('aria-selected', q === b)); });
          tabs.appendChild(b);
        });
      } else tabs.textContent = pres[0].dataset.tab || 'Python';
      const cp = head.querySelector('.cp');
      cp.addEventListener('click', async () => {
        const vis = pres.find(p => !p.hidden);
        try { await navigator.clipboard.writeText(vis.innerText); cp.textContent = 'Copiado'; }
        catch (e) { const r = document.createRange(); r.selectNodeContents(vis); const s = getSelection(); s.removeAllRanges(); s.addRange(r); cp.textContent = 'Seleccionado: Ctrl+C'; }
        setTimeout(() => cp.textContent = 'Copiar', 1800);
      });
    });
  }

  /* Subtítulos: el visor de Claude no sirve .vtt, así que se cargan desde JSON y se pasan como blob */
  function setupSubs() {
    document.querySelectorAll('track[data-subs]').forEach(async t => {
      try {
        const d = await (await fetch(t.dataset.subs)).json();
        t.src = URL.createObjectURL(new Blob([d.vtt], { type: 'text/vtt' }));
        if (t.default && t.track) t.track.mode = 'showing';
      } catch (e) {}
    });
  }

  /* Safari: al pasar un video a pantalla completa o al visor, quitar el índice fijo y el recorte del body */
  function setupVideoModes() {
    const root = document.documentElement;
    const sync = () => {
      const fs = document.fullscreenElement || document.webkitFullscreenElement;
      const pm = [...document.querySelectorAll('.vid video')].some(v => v.webkitPresentationMode && v.webkitPresentationMode !== 'inline');
      root.classList.toggle('vid-full', !!fs || pm);
    };
    document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
    document.querySelectorAll('.vid video').forEach(v => { v.addEventListener('webkitpresentationmodechanged', sync); v.addEventListener('webkitendfullscreen', sync); });
  }

  function boot() {
    setupSubs();
    setupVideoModes();
    setupCode();
    try { if (window.hljs) document.querySelectorAll('pre code').forEach(c => hljs.highlightElement(c)); } catch (e) {}
    try { if (window.renderMathInElement) renderMathInElement(document.body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false }); } catch (e) {}
    setupDownload();
    setupColab();
  }
  /* KaTeX y highlight.js se cargan con defer: ya se ejecutaron cuando llega DOMContentLoaded */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  return { rgb, col, onTheme, live, ctx, range, $, on, fx, rng, randn, erf, Phi, dataset, MLP, ACT, field, mapper, points, plot, ticks, ridge, poly };
})();
