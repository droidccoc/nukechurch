// Rahmen aus gebürstetem Metall mit geschliffenen Kanten: Klingen in den Ecken, oben ein Schlussstein mit Edelstein, an den Seiten Dornen,
// dazwischen eine leuchtende Rille in der Farbe des Raums. Liegt über allen Animationen. Form einmal je Fenstergröße, gefärbt wird danach.
import { alphaMask, clamp01, distance, invert, mix, rgb, smooth, soften } from './feld.js';

/* ============ HIER STELLST DU DEN RAHMEN EIN ============ */
const LOOK = { thick: 0.036, min: 16, max: 27, bevel: 0.3, glow: 1 };      // Dicke als Anteil der kürzeren Seite, Grenzen in Bildpunkten, Breite der Schliffkante, Leuchtkraft der Rille
/* ======================================================== */
const box = document.getElementById('haut'), shapes = new Map(), cache = new Map(), K = 0.75;
let color = ['#b4e2f7', '#86c6ec'], queued = false, shownKey = '';
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };

/** Form des Rahmens: Helligkeit, Anteil der Raumfarbe und Deckkraft je Bildpunkt */
function buildShape(w, h) {
  const T = Math.max(LOOK.min, Math.min(LOOK.max, Math.min(w, h) * LOOK.thick)), c = document.createElement('canvas'), W = c.width = Math.round(w * K), H = c.height = Math.round(h * K), g = c.getContext('2d', { willReadFrequently: true });
  const poly = (pts, op = 'source-over') => { g.globalCompositeOperation = op; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; };
  g.scale(K, K); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const cut = T * 1.5, e = T * 0.8; poly([[e + cut, e], [w - e - cut, e], [w - e, e + cut], [w - e, h - e - cut], [w - e - cut, h - e], [e + cut, h - e], [e, h - e - cut], [e, e + cut]], 'destination-out');      // achteckige Öffnung
  // Klingen: je Ecke eine lange waagerechte, eine senkrechte und ein Zahn nach innen
  const lx = Math.min(w * 0.3, T * 9), ly = Math.min(h * 0.22, T * 8);
  [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(([ox, oy, sx, sy]) => {
    const P = (list) => poly(list.map(([x, y]) => [ox + x * sx, oy + y * sy]));
    P([[0, 0], [lx, 0], [lx * 0.97, T * 0.8], [lx * 0.72, T * 0.86], [lx * 0.66, T * 1.12], [T * 2.9, T * 1.12], [T * 2.2, T * 1.7], [0, T * 1.7]]);
    P([[0, 0], [0, ly], [T * 0.8, ly * 0.97], [T * 0.86, ly * 0.72], [T * 1.12, ly * 0.66], [T * 1.12, T * 2.9], [T * 1.7, T * 2.2], [T * 1.7, 0]]);
    P([[T * 1.2, T * 1.2], [T * 2.1, T * 1.5], [T * 2.15, T * 2.15], [T * 1.5, T * 2.1]]);
  });
  // Schlussstein oben, Gegenstück unten, Dornen an den Seiten
  const mx = w / 2; poly([[mx - T * 4.6, 0], [mx + T * 4.6, 0], [mx + T * 3.5, T * 1.02], [mx + T * 1.7, T * 1.1], [mx + T * 0.9, T * 1.62], [mx, T * 1.95], [mx - T * 0.9, T * 1.62], [mx - T * 1.7, T * 1.1], [mx - T * 3.5, T * 1.02]]);
  poly([[mx - T * 4, h], [mx + T * 4, h], [mx + T * 3, h - T * 1.02], [mx + T * 0.8, h - T * 1.08], [mx, h - T * 1.4], [mx - T * 0.8, h - T * 1.08], [mx - T * 3, h - T * 1.02]]);
  for (const f of [0.36, 0.5, 0.64]) for (const s of [0, 1]) { const y = h * f, k = f === 0.5 ? 1.45 : 1.18, X = (v) => (s ? w - v : v); poly([[X(0), y - T * 1.5], [X(T * 0.85), y - T * 0.9], [X(T * k), y], [X(T * 0.85), y + T * 0.9], [X(0), y + T * 1.5]]); }
  const mask = alphaMask(g, W, H), inside = distance(invert(mask), W, H), outside = distance(mask, W, H), b = T * LOOK.bevel * K, bent = soften(inside, W, H, 1), lum = new Float32Array(W * H), tint = new Float32Array(W * H), glow = new Float32Array(W * H), alpha = new Float32Array(W * H);
  const bolts = [[T * 0.82, T * 0.82], [lx * 0.6, T * 0.5], [T * 0.5, ly * 0.6]], gemR = T * 0.52 * K, band = T * 3 * K;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (i > band && i < W - band && j > band && j < H - band) { i = Math.ceil(W - band) - 1; continue; }
    const o = j * W + i, d = inside[o];
    if (!mask[o]) { const s = outside[o] / K; alpha[o] = 0.62 * clamp01(1 - s / 11) ** 2; glow[o] = LOOK.glow * 0.5 * clamp01(1 - s / 7) ** 2; continue; }
    const x = i / K, y = j / K, ex = Math.min(x, w - x), ey = Math.min(y, h - y), side = ex < ey, gx = (bent[o + 1] || 0) - (bent[o - 1] || 0), gy = (bent[o + W] || 0) - (bent[o - W] || 0), l = Math.hypot(gx, gy) || 1;
    // Fläche: Streifen quer zum Bürstenstrich, darüber breite Lichter wie auf poliertem Stahl
    const along = side ? y : x, line = hash(Math.round((along + (side ? ex : ey) * 0.35) * 1.4)) * 0.6 + hash(Math.round(along * 0.32) + 40) * 0.4, wide = 0.5 + 0.5 * Math.sin(along * 0.021 + (side ? ex : ey) * 0.09 + (x > w / 2 ? 1.7 : 0)); let v = 0.16 + 0.5 * wide ** 3 + 0.13 * line;
    // geschliffene Kante: Licht von oben links, ganz außen ein heller Grat
    if (d < b) { const f = (gx * 0.55 + gy * 0.83) / l; v = f > 0 ? 0.6 + 0.4 * f : 0.26 + 0.2 * f; if (d < 1.1) v = 0.94; else if (d > b - 1) v *= 0.6; }
    let t = 0.62, gl = 0;
    // leuchtende Rille in der Mitte der Leiste
    const q = Math.min(ex, ey), groove = Math.abs(q - T * 0.36); if (d > b && groove < T * 0.15 && Math.max(ex, ey) > T * 2.6) { v = 0.08; gl = smooth(T * 0.15, T * 0.05, groove); } else if (d > b && groove < T * 0.22 && Math.max(ex, ey) > T * 2.6) v *= 0.45;
    // Sechskantschrauben in den Ecken
    for (const [bx, by] of bolts) { const u = ex - bx, z = ey - by, r = Math.max(Math.abs(u) * 0.866 + Math.abs(z) * 0.5, Math.abs(z)) / (T * 0.2); if (r < 1.25) { v = r > 1 ? 0.07 : 0.5 + 0.3 * Math.sign(-(x > w / 2 ? -u : u) - (y > h / 2 ? -z : z)) * smooth(0.5, 1, r); gl = 0; } if (r < 0.34) v = 0.1; }
    // Edelstein im Schlussstein
    { const u = (x - mx) * K, z = (y - T * 0.98) * K, r = (Math.abs(u) * 0.8 + Math.abs(z)) / gemR; if (r < 1.28) { if (r > 1) { v = 0.12; gl = 0; } else { v = 0.25 + 0.5 * clamp01(0.5 - z / gemR * 0.5) + (u * z > 0 ? 0.12 : 0); gl = 0.8 * (1 - r * 0.5); t = 1; } } }
    lum[o] = v; tint[o] = t; glow[o] = gl; alpha[o] = 1;
  }
  return { W, H, lum, tint, glow, alpha };
}
function paintFrame(w, h, hue) {
  const key = w + 'x' + h; let s = shapes.get(key); if (!s) { if (shapes.size > 2) shapes.delete(shapes.keys().next().value); shapes.set(key, (s = buildShape(w, h))); }
  const c = document.createElement('canvas'); c.width = s.W; c.height = s.H; const g = c.getContext('2d'), im = g.createImageData(s.W, s.H), px = im.data, steel = mix([188, 198, 200], hue, 0.4), dark = mix([10, 10, 16], hue, 0.06), hot = mix(hue, [255, 255, 255], 0.25);
  for (let o = 0; o < s.lum.length; o++) {
    const a = s.alpha[o]; if (!a) continue; const i = o * 4, v = s.lum[o], gl = s.glow[o];
    for (let q = 0; q < 3; q++) { const base = a < 1 ? 0 : v < 0.5 ? dark[q] + (steel[q] - dark[q]) * v * 1.5 : steel[q] * 0.75 + (255 - steel[q] * 0.75) * ((v - 0.5) * 2) ** 1.6; px[i + q] = Math.min(255, base * (1 - gl * 0.8) + (a < 1 ? hue[q] : hot[q]) * gl); }
    px[i + 3] = 255 * Math.min(1, a + (a < 1 ? gl * 0.45 : 0));
  }
  g.putImageData(im, 0, 0); return c;
}
function draw() {
  queued = false;
  const w = innerWidth, h = innerHeight, key = [w, h, color.join()].join('|');
  if (key === shownKey) return;
  shownKey = key;
  document.documentElement.style.setProperty('--rand', Math.max(LOOK.min, Math.min(LOOK.max, Math.min(w, h) * LOOK.thick)).toFixed(1) + 'px');      // daran richten sich die Menüknöpfe aus
  let c = cache.get(key);
  if (!c) {
    c = paintFrame(w, h, mix(rgb(color[0]), rgb(color[1]), 0.7));
    if (cache.size > 12) cache.delete(cache.keys().next().value);
    cache.set(key, c);
  }
  const before = [...box.children].filter((e) => e !== c);
  box.append(c);                                                                    // neue Farbe blendet über den alten Rahmen, er ist nie weg
  setTimeout(() => before.forEach((e) => { if (e !== box.lastChild) e.remove(); }), 400);
}

/** Rahmen neu zeichnen. colors = [oben, unten] */
export function stretchFrame(colors) {
  if (colors) color = colors;
  if (!queued) { queued = true; setTimeout(draw, 30); }
}
let timer = null;
addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => stretchFrame(), 200); });
stretchFrame();
