// Rechnen mit Abstandsfeldern und Farben. Grundlage für Schrift, Membranen, Fenster und Metallglanz.

/* ---------- Farben ---------- */
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const stops = (list) => list.map(([t, c]) => [t, typeof c === 'string' ? rgb(c) : c]);
export function ramp(st, t) {
  if (t <= st[0][0]) return st[0][1];
  for (let i = 1; i < st.length; i++) if (t <= st[i][0]) return mix(st[i - 1][1], st[i][1], (t - st[i - 1][0]) / (st[i][0] - st[i - 1][0]));
  return st[st.length - 1][1];
}

/* ---------- weiches Rauschen ---------- */
const LAT = new Float32Array(65536);
{ let s = 7; for (let i = 0; i < LAT.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; LAT[i] = (s >> 8 & 0xffff) / 65535; } }
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = (yi & 255) << 8, b = ((yi + 1) & 255) << 8, c = xi & 255, d = (xi + 1) & 255;
  const t = LAT[a | c] + (LAT[a | d] - LAT[a | c]) * fx, u = LAT[b | c] + (LAT[b | d] - LAT[b | c]) * fx;
  return t + (u - t) * fy;
}

/* ---------- Abstand jedes Pixels zum nächsten gesetzten Pixel (Felzenszwalb) ---------- */
const INF = 1e12;
export function distance(mask, w, h) {
  const f = new Float64Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
  for (let i = 0; i < f.length; i++) f[i] = mask[i] ? 0 : INF;
  const pass = (start, stride, len) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let i = 0; i < len; i++) g[i] = f[start + i * stride];
    for (let q = 1; q < len; q++) {
      let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[start + q * stride] = (q - v[k]) * (q - v[k]) + g[v[k]]; }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(f[i]);
  return out;
}
export function soften(a, w, h, r) {                     // weichzeichnen (zweimal Mittelwert), nimmt Pixelstufen aus dem Feld
  let s = a, t = new Float32Array(a.length);
  const n = 2 * r + 1, run = (src, dst, start, stride, len) => {
    let sum = 0; for (let i = -r; i <= r; i++) sum += src[start + Math.min(len - 1, Math.max(0, i)) * stride];
    for (let i = 0; i < len; i++) { dst[start + i * stride] = sum / n; sum += src[start + Math.min(len - 1, i + r + 1) * stride] - src[start + Math.max(0, i - r) * stride]; }
  };
  for (let p = 0; p < 2; p++) { const b = new Float32Array(a.length); for (let y = 0; y < h; y++) run(s, t, y * w, 1, w); for (let x = 0; x < w; x++) run(t, b, x, w, h); s = b; }
  return s;
}
export function alphaMask(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  return m;
}
export const invert = (m) => { const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] ? 0 : 1; return o; };

/* ---------- Membran ----------
   draw zeichnet gerade Streben. Wo sie sich treffen, zieht sich das Material wie gespannte Haut zu weichen Kehlen zusammen
   (morphologisches Schließen: um "close" aufblasen, dann wieder schrumpfen). */
export function membrane({ w, h, draw, close, fill, edge = '#0a0c14', edgeW = 1.6, gloss = 0 }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  draw(g);
  const out = distance(alphaMask(g, w, h), w, h), comp = new Uint8Array(w * h);
  for (let i = 0; i < comp.length; i++) comp[i] = out[i] > close ? 1 : 0;
  const d = distance(comp, w, h), im = g.createImageData(w, h), px = im.data, st = stops(fill), e = rgb(edge), white = [255, 255, 255], dark = [10, 10, 40];
  for (let y = 0; y < h; y++) {
    const base = ramp(st, y / h);
    for (let x = 0; x < w; x++) {
      const i = y * w + x, f = d[i] - close;                                // > 0: innerhalb der Membran
      if (f <= -0.5) continue;
      let col = base;
      if (gloss && x > 0 && x < w - 1 && y > 0 && y < h - 1) {               // glänzender Wulst am Rand
        const gx = d[i + 1] - d[i - 1], gy = d[i + w] - d[i - w], k = Math.max(0, 1 - f / (edgeW * 7)), l = (-gx * 0.5 - gy * 0.85) * k * gloss;
        col = l > 0 ? mix(col, white, Math.min(0.85, l)) : mix(col, dark, Math.min(0.7, -l));
      }
      col = mix(e, col, clamp01(f - edgeW + 0.5));
      px[i * 4] = col[0]; px[i * 4 + 1] = col[1]; px[i * 4 + 2] = col[2]; px[i * 4 + 3] = 255 * clamp01(f + 0.5);
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}

/* ---------- Metalle ----------
   Farbe eines Punkts aus seiner Normalen (nx rechts, ny oben). Gilt für die Schrift und für die 3D-Oberflächen. */
const CHROME = stops([[-1, '#16222e'], [-0.66, '#4d6b80'], [-0.4, '#c4d9e6'], [-0.16, '#f4fafd'], [-0.02, '#b9cfdd'], [0.06, '#1b2a38'], [0.2, '#3f5c72'], [0.42, '#9fbccd'], [0.64, '#f7fcff'], [0.82, '#a9c4d6'], [1, '#e9f4fa']]);
const OIL = stops([[-1, '#0b050c'], [-0.7, '#3a0d28'], [-0.42, '#7d2144'], [-0.2, '#2a1440'], [0, '#131028'], [0.16, '#2d3690'], [0.34, '#126058'], [0.56, '#0a2b26'], [0.74, '#141a30'], [0.88, '#8a7fe0'], [1, '#e8e2ff']]);
const STEEL = stops([[-1, '#1c2628'], [-0.5, '#566a6e'], [-0.1, '#7d9297'], [0.2, '#60757a'], [0.5, '#8fa5aa'], [0.7, '#eef5f6'], [0.8, '#a9bcc0'], [1, '#cfdcde']]);
export const METAL = {
  chrome: (nx, ny) => { const c = ramp(CHROME, ny * 0.94 + 0.1 * Math.sin(nx * 3.6) + 0.05 * nx); return nx > 0.55 ? mix(c, [126, 140, 255], (nx - 0.55) * 0.9) : c; },
  oil: (nx, ny) => ramp(OIL, ny * 0.86 + 0.22 * Math.sin(nx * 2.6 + 0.6)),
  steel: (nx, ny) => ramp(STEEL, ny * 0.9 + 0.12 * nx),
  satin: (nx, ny) => mix(mix([26, 24, 38], [138, 138, 156], smooth(-0.9, 0.5, ny * 0.6 + 0.6 * Math.sin(nx * 2.6 + ny))), [236, 238, 244], smooth(0.35, 1, ny * 0.5 + 0.7 * Math.sin(nx * 3.4 + 0.5)) * 0.85),
  blue: (nx, ny) => mix([6, 16, 62], [58, 108, 220], smooth(-0.5, 1, ny * 0.6 + 0.5 * Math.sin(nx * 3 + ny * 1.4))),
  gold: (nx, ny) => ramp(GOLD, ny * 0.9 + 0.2 * Math.sin(nx * 4)),
  clay: (nx, ny, nz) => mix([74, 62, 72], [218, 196, 176], smooth(-0.9, 0.9, ny * 0.7 - nx * 0.4 + nz * 0.25)),
  pearl: (nx, ny, nz) => { let c = mix([112, 168, 198], [206, 236, 246], smooth(-0.3, 1, ny * 0.6 - nx * 0.2 + nz * 0.4)); c = mix(c, [255, 120, 176], smooth(0.35, 1, -nx * 0.8 - ny * 0.5)); c = mix(c, [255, 206, 90], smooth(0.7, 1, nx * 0.4 - ny * 0.95) * 0.8); return mix(c, [70, 58, 140], smooth(0.62, 0, nz) * 0.55); },
  orb: (nx, ny, nz) => { const win = (x, y, a, b, r) => smooth(r, r * 0.6, Math.hypot((nx - x) / a, (ny - y) / b)); let c = mix([4, 4, 8], [34, 38, 52], smooth(0.5, 0, nz)); c = mix(c, [250, 250, 255], Math.min(1, win(-0.72, 0.2, 0.5, 1.5, 0.22) + win(0.7, 0.05, 0.45, 1.3, 0.2) + win(0.35, 0.62, 1, 0.8, 0.1) + win(-0.18, -0.75, 1.5, 0.7, 0.1))); return mix(c, [240, 150, 24], win(0.2, -0.12, 1, 1, 0.1)); },
};
const GOLD = stops([[-1, '#3a2808'], [-0.4, '#8d6a1c'], [0, '#c9a13a'], [0.3, '#7a5a16'], [0.55, '#f6e6a0'], [0.8, '#c8a444'], [1, '#fff6d0']]);
