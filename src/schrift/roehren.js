// Eigene Schrift aus gebogenen Röhren. Jeder Buchstabe ist eine Mittellinie mit runden Ecken,
// die Oberfläche (Chrom, Streifen, weicher Schein) wird aus dem Abstand zum Rand gerechnet.
// Stile (Farben, Konturen) stehen in src/schrift/schrift.js.
import { METAL, alphaMask, clamp01, distance, invert, mix, rgb, soften } from '../grafik/feld.js';

/* ---------- Alphabet ----------
   Feld: Höhe 100, Breite je Zeichen. "x,y x,y" = Mittellinie (12 = Rand oben/links), "z" am Ende = geschlossen. */
const GLYPHS = {
  A: [74, '14,12 62,12 62,88', '62,48 12,48 12,88 62,88'],
  B: [74, '12,12 12,88 62,88 62,44 12,44'],
  C: [70, '58,12 12,12 12,88 58,88'],
  D: [74, '62,12 62,88 12,88 12,44 62,44'],
  E: [74, '12,50 62,50 62,12 12,12 12,88 60,88'],
  F: [66, '54,12 12,12 12,88', '12,50 46,50'],
  G: [74, '60,12 12,12 12,88 62,88 62,50 42,50'],
  H: [74, '12,12 12,88', '12,46 62,46 62,88'],
  I: [24, '12,12 12,88'],
  J: [64, '52,12 52,88 12,88 12,66'],
  K: [74, '12,12 12,88', '62,12 62,32 44,50 62,68 62,88', '12,50 44,50'],
  L: [62, '12,12 12,88 50,88'],
  M: [106, '12,88 12,12 94,12 94,88', '53,12 53,88'],
  N: [74, '12,88 12,12 62,12 62,88'],
  O: [74, '12,12 62,12 62,88 12,88 z'],
  P: [74, '12,88 12,12 62,12 62,56 12,56'],
  Q: [74, '12,12 62,12 62,88 12,88 z', '42,62 62,88'],
  R: [74, '12,88 12,12 62,12 62,48 12,48', '34,48 62,48 62,88'],
  S: [74, '60,12 12,12 12,50 62,50 62,88 14,88'],
  T: [74, '12,12 62,12', '37,12 37,88'],
  U: [74, '12,12 12,88 62,88 62,12'],
  V: [74, '12,12 12,56 37,88 62,56 62,12'],
  W: [106, '12,12 12,88 94,88 94,12', '53,30 53,88'],
  X: [74, '12,12 12,34 62,66 62,88', '62,12 62,34 12,66 12,88'],
  Y: [74, '12,12 12,50 62,50', '62,12 62,88 14,88'],
  Z: [74, '12,12 62,12 62,34 12,66 12,88 62,88'],
  0: [70, '12,12 58,12 58,88 12,88 z'],
  1: [40, '12,12 28,12 28,88'],
  2: [74, '14,12 62,12 62,50 12,50 12,88 62,88'],
  3: [74, '14,12 62,12 62,88 14,88', '26,50 62,50'],
  4: [74, '12,12 12,58 62,58', '62,12 62,88'],
  5: [74, '60,12 12,12 12,46 62,46 62,88 14,88'],
  6: [74, '58,12 12,12 12,88 62,88 62,50 12,50'],
  7: [70, '12,12 58,12 58,34 34,60 34,88'],
  8: [74, '15,12 59,12 59,49 15,49 z', '12,49 62,49 62,88 12,88 z'],
  9: [74, '62,50 12,50 12,12 62,12 62,88 16,88'],
  '?': [70, '12,30 12,12 58,12 58,50 35,50 35,60', '35,88 35,88'],
  '!': [24, '12,12 12,58', '12,88 12,88'], '.': [24, '12,88 12,88'], ',': [24, '12,84 12,96'], ':': [24, '12,36 12,36', '12,84 12,84'],
  '-': [50, '12,50 38,50'], '+': [66, '12,50 54,50', '33,30 33,70'], '/': [56, '44,12 12,88'], "'": [24, '12,12 12,28'], '&': [74, '62,88 12,40 12,12 46,12 46,40 12,60 12,88 46,88 62,62'],
  ' ': [34],
};
const UMLAUT = { Ä: 'A', Ö: 'O', Ü: 'U' };
const clean = (t) => [...t.replace(/ß/g, 'ss').replace(/…/g, '...').toUpperCase()].map((c) => (GLYPHS[c] || UMLAUT[c] ? c : c.normalize('NFD')[0])).filter((c) => GLYPHS[c] || UMLAUT[c]);

/* ---------- Zeichnen ---------- */
function tube(path, pts, closed, radius) {       // Linienzug mit runden Ecken
  const n = pts.length, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (n === 2 && len(pts[0], pts[1]) < 0.01) { path.moveTo(...pts[0]); path.lineTo(pts[0][0] + 0.01, pts[0][1]); return; }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const corner = (p, c, q) => path.arcTo(c[0], c[1], q[0], q[1], Math.min(radius, len(p, c) / 2, len(c, q) / 2) * 0.999);
  if (closed) {
    path.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) corner(pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n]);
    path.closePath();
  } else {
    path.moveTo(...pts[0]);
    for (let i = 1; i < n - 1; i++) corner(pts[i - 1], pts[i], pts[i + 1]);
    path.lineTo(...pts[n - 1]);
  }
}

/** Zeichnet Text (eine oder mehrere Zeilen) in ein Canvas. width/height: Platz in CSS-Pixeln. */
export function drawTubes(lines, st, { width, height, color = '#ffffff', stretch = 1 }) {
  const dpr = 1.1;
  const rows = lines.map((l) => clean(l).map((ch) => ({ def: GLYPHS[UMLAUT[ch] || ch], dots: !!UMLAUT[ch] }))).filter((r) => r.length);
  if (!rows.length) return null;
  const k = 0.5 + 0.5 * Math.min(1, width / 520, height / (rows.length * 74)), pad = st.rings.reduce((s, r) => s + r[0], 0) * k + 2;
  const sum = (r) => r.reduce((s, g) => s + g.def[0], 0) + (r.length - 1) * st.gap;
  const lead = 1.0 + (st.gap + 4) / 100, longest = Math.max(...rows.map(sum));
  let lh = (height - 2 * pad) / (1 + (rows.length - 1) * lead), bw = Math.min(width - 2 * pad, (longest * lh * stretch) / 100);
  lh = Math.min(lh, ((bw / longest) * 100) / 0.5);                           // nicht schmaler als halbe Normalbreite
  const W = bw + 2 * pad, H = lh * (1 + (rows.length - 1) * lead) + 2 * pad, w = Math.ceil(W * dpr), h = Math.ceil(H * dpr);
  // Strich so dick wie im Stil, aber nie dicker, als schmale Buchstaben es vertragen
  const thin = Math.min(...rows.map((r) => (bw / sum(r)) * 70)), S = Math.min((st.weight / 100) * lh, thin / 2.75, lh / 3.5);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
  g.strokeStyle = '#fff'; g.lineWidth = S; g.lineCap = st.cap; g.lineJoin = 'round';
  rows.forEach((row, ri) => {
    const fx = bw / sum(row); let x0 = 0;
    row.forEach(({ def, dots }) => {
      const gw = def[0] * fx, inner = Math.max(0.01, def[0] - 24), top = dots ? 0.2 : 0;
      const at = ([x, y]) => [x0 + (def[0] <= 24 ? gw / 2 : S / 2 + ((x - 12) / inner) * (gw - S)), ri * lead * lh + S / 2 + (top + ((y - 12) / 76) * (1 - top)) * (lh - S)];
      const path = new Path2D();
      def.slice(1).forEach((line) => { const closed = line.endsWith('z'); tube(path, line.replace(' z', '').split(' ').map((p) => at(p.split(',').map(Number))), closed, S * st.round); });
      g.stroke(path);
      if (dots) [0.27, 0.73].forEach((t) => { g.beginPath(); g.arc(x0 + gw * t, ri * lead * lh + S * 0.3, S * 0.4, 0, 7); g.fillStyle = '#fff'; g.fill(); });
      x0 += gw + st.gap * fx;
    });
  });

  const mask = alphaMask(g, w, h), dOut = distance(mask, w, h), dIn = distance(invert(mask), w, h), im = g.createImageData(w, h), px = im.data;
  const bent = st.look === 'chrome' ? soften(dIn, w, h, Math.max(1, Math.round(S * dpr * 0.07))) : null;
  const R = (S / 2) * dpr, kk = k * dpr, tint = rgb(color), pale = mix(tint, [255, 255, 255], 0.62), deep = mix(tint, [20, 10, 60], 0.38), navy = rgb(st.stripes?.[1] || '#0e1c48'), white = rgb(st.stripes?.[0] || '#ffffff');
  const rings = []; let acc = 0;
  st.rings.forEach(([d, col]) => { acc += d * kk; rings.push([acc, col === 'tint' ? tint : col === 'dots' ? 'dots' : rgb(col)]); });
  const lineStep = Math.max(2.1 * dpr, R / Math.round(R / (3.1 * dpr) || 1));
  const cell = 3.1 * dpr, dotted = (x, y) => (Math.hypot((x % cell) - cell / 2, (y % cell) - cell / 2) < cell * 0.27 ? rgb(st.dots?.[0] || '#060c18') : rgb(st.dots?.[1] || '#223e58'));
  const ringCol = (r, x, y) => (rings[r][1] === 'dots' ? dotted(x, y) : rings[r][1]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4, sd = mask[i] ? 0.5 - dIn[i] : dOut[i] - 0.5;
    let col, a = 1;
    if (sd < 1) {
      const t = clamp01(dIn[i] / R);
      if (st.look === 'chrome') {
        const gx = (bent[i + 1] || 0) - (bent[i - 1] || 0), gy = (bent[i + w] || 0) - (bent[i - w] || 0), l = Math.max(1.2, Math.hypot(gx, gy));
        col = METAL[st.metal || 'chrome']((-gx / l) * (1 - t), (gy / l) * (1 - t));
      } else if (st.look === 'stripes') {
        const s = Math.abs((((dIn[i] + lineStep * 0.1) / lineStep) % 1) - 0.5) * 2;
        col = mix(white, navy, clamp01((s - 0.42) * lineStep * 0.5 + 0.5));
      } else {
        col = mix(mix(deep, tint, clamp01(t * 2.2)), pale, t * t * 0.75);
        if (((x / dpr | 0) + (y / dpr | 0)) % 3 === 0) col = mix(col, white, 0.1);       // feines Druckraster
      }
      if (sd > 0) col = mix(col, ringCol(0, x, y), sd);
    } else {
      let r = 0; while (r < rings.length && sd > rings[r][0]) r++;
      if (r >= rings.length) { const last = rings.length - 1; col = ringCol(last, x, y); a = clamp01(1 - (sd - rings[last][0])); }
      else { const d = sd - (r ? rings[r - 1][0] : 0); col = r && d < 1 ? mix(ringCol(r - 1, x, y), ringCol(r, x, y), d) : ringCol(r, x, y); }
    }
    px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = a * 255;
  }
  g.putImageData(im, 0, 0);
  c.style.cssText = `display:block;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px`;
  return c;
}
