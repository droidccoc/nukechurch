// Große Schriftzüge. Jeder Ort und jede Seltenheit hat einen eigenen Stil, siehe STYLES.
// art 'gravur': breite Versalien mit feinen Serifen auf einer dunklen Wulst (hier in dieser Datei).
// art 'tube': gebogene Röhren, als Chrom, Streifen oder weiche Farbform (src/schrift/roehren.js).
// Benutzung: setLetters(element, 'Text', 'stil', { max, maxH, tall })
import { clamp01, distance, mix, rgb, smooth, soften } from '../grafik/feld.js';
import { drawTubes } from './roehren.js';

/* ============ HIER STELLST DU DIE SCHRIFTEN EIN ============
   wide: Breite (1 = normal)
   gravur: from/to = Verlauf je Buchstabe, line = Kontur, lit/base/dark = Wulst oben links / innen / unten rechts, halo = Breite der Wulst
   tube: look = 'chrome' | 'stripes' | 'soft', weight = Strichstärke, rings = Konturen von innen nach außen [Dicke, Farbe | 'dots'] */
const STYLES = {
  logo: { art: 'gravur', wide: 1.3, from: '#3f8fdc', to: '#4a2a3c', line: '#9aa3ab', lit: '#7a1c20', base: '#2a0c10', dark: '#0f0f12', halo: 0.36 },
  // Überschriften
  fund: { art: 'tube', wide: 1.75, look: 'chrome', weight: 25, gap: 7, round: 0.95, cap: 'square', dots: ['#1c0a05', '#7a2f12'], rings: [[1.3, '#140805'], [8, 'dots'], [2, '#ffb03a']] },
  keller: { art: 'tube', wide: 1.9, look: 'stripes', stripes: ['#e9ffc0', '#14301c'], weight: 31, gap: 5, round: 1.25, cap: 'round', rings: [[3, '#0c1c12'], [2, '#b4dc3a'], [3, '#0c1c12']] },
  // Objektnamen je Seltenheit
  common: { art: 'gravur', wide: 1.35, from: '#f1f5fa', to: '#59677c', line: '#1a2130', lit: '#5d7488', base: '#1b2634', dark: '#0c1016', halo: 0.3 },
  rare: { art: 'tube', wide: 1.8, look: 'soft', color: '#4aa8ff', weight: 31, gap: 4, round: 1.1, cap: 'square', rings: [[1.8, '#0b0b16'], [4, '#d8efff'], [1.8, '#0f3f8a']] },
  epic: { art: 'tube', wide: 1.85, look: 'stripes', stripes: ['#ffd9f1', '#8a1f78'], weight: 31, gap: 5, round: 1.25, cap: 'round', rings: [[3, '#3a1058'], [1.8, '#ff8ad6'], [2.6, '#1c0830']] },
  legendary: { art: 'tube', wide: 1.8, look: 'chrome', metal: 'gold', weight: 27, gap: 7, round: 0.95, cap: 'square', dots: ['#1a0606', '#6e1a1c'], rings: [[1.4, '#140606'], [7, 'dots'], [2, '#ffcf24']] },
};
/* ========================================================= */

/* ---------- Alphabet ----------
   Feld: Höhe 100. [Breite, Mittellinien, Serifen oben/unten: "x:o" / "x:u", Serifen an Armen: "x:von-bis"] */
const O = 'M58 8.5C84 8.5 102 26 102 50C102 74 84 91.5 58 91.5C32 91.5 14 74 14 50C14 26 32 8.5 58 8.5Z';
const GLYPHS = {
  A: [112, 'M15 100L56 6L97 100M30 70H82', '15:u 97:u'],
  B: [98, 'M20 0V100M20 8.5H58C90 8.5 90 48 58 48H20M58 48C96 48 96 91.5 58 91.5H20', '14:o 14:u'],
  C: [106, 'M92 32C84 14 70 8.5 55 8.5C30 8.5 14 26 14 50C14 74 30 91.5 55 91.5C70 91.5 84 86 92 68', '93:2-34 93:66-98'],
  D: [112, 'M20 0V100M20 8.5H50C82 8.5 98 24 98 50C98 76 82 91.5 50 91.5H20', '14:o 14:u'],
  E: [94, 'M20 0V100M20 8.5H82M20 49H66M20 91.5H84', '14:o 14:u 83:0-28 66:36-62 85:72-100'],
  F: [90, 'M20 0V100M20 8.5H80M20 50H64', '14:o 20:u 81:0-28 64:37-63'],
  G: [114, 'M94 32C86 14 72 8.5 56 8.5C30 8.5 14 26 14 50C14 74 30 91.5 56 91.5C72 91.5 84 89 92 84V56', '95:2-34 92:m'],
  H: [116, 'M20 0V100M96 0V100M20 49H96', '20:o 20:u 96:o 96:u'],
  I: [40, 'M20 0V100', '20:o 20:u'],
  J: [78, 'M56 0V64C56 84 47 91.5 33 91.5C20 91.5 14 84 12 70', '56:o'],
  K: [110, 'M20 0V100M88 2L28 58M46 44L92 98', '20:o 20:u 88:o 92:u'],
  L: [90, 'M20 0V100M20 91.5H80', '20:o 14:u 81:66-100'],
  M: [130, 'M20 0V100M110 0V100M20 5L65 86L110 5', '16:o 20:u 114:o 110:u'],
  N: [118, 'M20 0V100M98 0V100M20 6L98 94', '16:o 20:u 98:o'],
  O: [116, O, ''],
  P: [96, 'M20 0V100M20 8.5H56C92 8.5 92 58 56 58H20', '14:o 20:u'],
  Q: [116, O + 'M64 62L102 102', ''],
  R: [106, 'M20 0V100M20 8.5H56C92 8.5 92 56 56 56H20M54 56L90 98', '14:o 20:u 91:u'],
  S: [90, 'M76 30C72 14 60 8.5 45 8.5C27 8.5 16 16 16 29C16 56 76 42 76 71C76 84 63 91.5 45 91.5C27 91.5 17 84 13 68', '77:2-32 12:67-98'],
  T: [104, 'M52 0V100M8 8.5H96', '52:u 8:0-28 96:0-28'],
  U: [114, 'M20 0V60C20 84 36 91.5 57 91.5C78 91.5 94 84 94 60V0', '20:o 94:o'],
  V: [112, 'M15 0L56 92L97 0', '15:o 97:o'],
  W: [158, 'M15 0L47 92L79 8L111 92L143 0', '15:o 143:o'],
  X: [110, 'M16 1L94 99M94 1L16 99', '16:o 94:o 16:u 94:u'],
  Y: [108, 'M15 1L54 54V100M93 1L54 54', '15:o 93:o 54:u'],
  Z: [96, 'M12 8.5H78L16 91.5H86', '11:0-28 87:72-100'],
  0: [100, 'M50 8.5C72 8.5 86 26 86 50C86 74 72 91.5 50 91.5C28 91.5 14 74 14 50C14 26 28 8.5 50 8.5Z', ''],
  1: [58, 'M32 0V100M34 7L12 26', '32:u'],
  2: [92, 'M15 32C17 14 29 8.5 45 8.5C63 8.5 75 17 75 30C75 54 28 62 17 91.5H82', '82:68-100'],
  3: [90, 'M15 28C19 14 29 8.5 44 8.5C63 8.5 73 16 73 28C73 40 63 47 38 47C65 47 76 56 76 70C76 84 63 91.5 44 91.5C27 91.5 17 86 12 70', ''],
  4: [98, 'M66 100V6L14 70H90', '66:u'],
  5: [90, 'M76 8.5H25L21 48C29 42 37 40 47 40C65 40 76 50 76 65C76 82 63 91.5 44 91.5C28 91.5 18 86 13 72', ''],
  6: [94, 'M76 22C68 11 60 8.5 49 8.5C27 8.5 14 26 14 56C14 80 28 91.5 47 91.5C67 91.5 80 81 80 66C80 50 67 41 49 41C31 41 14 50 14 62', ''],
  7: [88, 'M11 8.5H76L36 100', '11:0-28'],
  8: [94, 'M47 8.5C64 8.5 74 16 74 27.5C74 39 64 47 47 47C30 47 20 39 20 27.5C20 16 30 8.5 47 8.5ZM47 47C68 47 80 56 80 69C80 83 68 91.5 47 91.5C26 91.5 14 83 14 69C14 56 26 47 47 47Z', ''],
  9: [94, 'M18 78C26 89 34 91.5 45 91.5C67 91.5 80 74 80 44C80 20 66 8.5 47 8.5C27 8.5 14 19 14 34C14 50 27 59 45 59C63 59 80 50 80 38', ''],
  '?': [80, 'M13 30C15 14 25 8.5 40 8.5C57 8.5 67 17 67 29C67 48 40 46 40 70M40 81V100', ''],
  '!': [38, 'M19 0V68M19 81V100', ''], '.': [32, 'M16 81V100', ''], ',': [32, 'M18 81L12 112', ''], ':': [32, 'M16 24V43M16 76V95', ''],
  '-': [52, 'M8 52H44', ''], '+': [80, 'M8 52H72M40 20V84', ''], '/': [60, 'M50 0L10 100', ''], "'": [30, 'M15 0V30', ''],
  ' ': [38, '', ''],
};
const clean = (t) => [...t.replace(/ß/g, 'ss').replace(/…/g, '...').toUpperCase()].map((c) => (GLYPHS[c] ? c : c.normalize('NFD')[0])).filter((c) => GLYPHS[c]);
const STROKE = 18, THIN = 7, SPACE = 9, LEAD = 1.3;

/** Zeichnet Text (eine oder mehrere Zeilen) in ein Canvas. width/height: Platz in CSS-Pixeln. */
function drawGravur(lines, LOOK, { width, height }) {
  const rows = lines.map((l) => clean(l)).filter((r) => r.length);
  if (!rows.length) return null;
  const sum = (r) => r.reduce((s, c) => s + GLYPHS[c][0], 0) + (r.length - 1) * SPACE, longest = Math.max(...rows.map(sum));
  const sx = LOOK.wide, tallness = 1 + (rows.length - 1) * LEAD + LOOK.halo * 2.1;
  const lh = Math.min(height / tallness, width / ((longest / 100) * sx + LOOK.halo * 2.1)), pad = lh * LOOK.halo * 1.05;
  const dpr = Math.min(1.5, Math.max(1, 46 / lh)), W = (longest / 100) * lh * sx + 2 * pad, H = lh * tallness, w = Math.ceil(W * dpr), h = Math.ceil(H * dpr), u = (lh / 100) * dpr;

  // zweimal zeichnen: mit Kontur und ohne. left/right merkt sich je Pixelspalte und Zeile, wo der Buchstabe beginnt und endet
  const cells = [];
  const layer = (grow) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.lineWidth = STROKE + grow * 2; g.lineJoin = 'bevel'; g.strokeStyle = g.fillStyle = '#fff';
    rows.forEach((row, ri) => {
      let x = (longest - sum(row)) / 2;
      row.forEach((ch) => {
        const [gw, d, serifs] = GLYPHS[ch], X = pad * dpr + x * u * sx, Y = pad * dpr + ri * LEAD * lh * dpr;
        g.setTransform(u * sx, 0, 0, u, X, Y); g.stroke(new Path2D(d));
        serifs.split(' ').filter(Boolean).forEach((s) => {
          const [a, b] = s.split(':'), sx = +a, box = (l, t, ww, hh) => g.fillRect(l - grow, t - grow, ww + 2 * grow, hh + 2 * grow);
          if (b === 'o') box(sx - 18, 0, 36, THIN); else if (b === 'u') box(sx - 18, 100 - THIN, 36, THIN); else if (b === 'm') box(sx - 22, 51, 36, THIN);
          else { const [t, e] = b.split('-').map(Number); box(sx - THIN / 2, t, THIN, e - t); }
        });
        if (!grow) cells.push({ ri, a: X, b: X + gw * u * sx });
        x += gw + SPACE;
      });
    });
    return [c, g.getImageData(0, 0, w, h).data];
  };
  const [, inner] = layer(0), [c, outer] = layer(Math.max(3.4, 1.1 / u));

  const mask = new Uint8Array(w * h); for (let i = 0; i < mask.length; i++) mask[i] = outer[i * 4 + 3] > 127 ? 1 : 0;
  const dist = distance(mask, w, h), R = lh * LOOK.halo * dpr, bent = soften(dist, w, h, Math.max(1, Math.round(R * 0.07)));
  const left = rgb(LOOK.from), end = rgb(LOOK.to), line = rgb(LOOK.line), lit = rgb(LOOK.lit), base = rgb(LOOK.base), dark = rgb(LOOK.dark);
  const g = c.getContext('2d'), im = g.createImageData(w, h), px = im.data;
  for (let y = 0; y < h; y++) {
    const ri = Math.max(0, Math.min(rows.length - 1, Math.round((y / dpr - pad - lh / 2) / (lh * LEAD)))), own = cells.filter((q) => q.ri === ri);
    let n = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 4, d = dist[i];
      if (d > R + 1) continue;
      // Wulst: Licht von oben links, Neigung nimmt nach außen zu
      const gx = (bent[i + 1] || 0) - (bent[i - 1] || 0), gy = (bent[i + w] || 0) - (bent[i - w] || 0), l = Math.hypot(gx, gy) || 1, t = clamp01(d / R);
      const face = ((-gx * 0.5 - gy * 0.85) / l) * smooth(0.06, 0.4, t);
      let col = face > 0 ? mix(base, lit, face * (1 - 0.45 * smooth(0.6, 1, t))) : mix(base, dark, Math.min(1, -face * 1.5));
      if (t > 0.86) col = mix(col, face > 0 ? [20, 8, 10] : [44, 44, 50], smooth(0.86, 1, t) * 0.7);
      const A = outer[o + 3] / 255, B = inner[o + 3] / 255;
      if (A > 0) {
        while (n < own.length - 1 && x > own[n].b) n++;
        const q = own[n], s = clamp01((x - q.a) / (q.b - q.a));
        col = mix(col, line, A);
        col = mix(col, mix(left, end, smooth(0.08, 0.95, s)), B);
      }
      px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255 * clamp01(R + 0.5 - d);
    }
  }
  g.putImageData(im, 0, 0);
  c.style.cssText = `display:block;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px`;
  return c;
}

/* ---------- Einsetzen in die Seite ---------- */
const active = new Map();                        // Element -> Auftrag, damit bei neuer Fenstergröße neu gezeichnet wird
const cache = new Map();
function paint(el, job) {
  const width = Math.min(innerWidth - (job.margin || 56), job.max || 620), n = job.lines.length, height = Math.min(Math.max(innerHeight * (job.tall || 0.12), 30 + 26 * n), job.maxH || 120);
  const key = [job.lines.join('|'), job.style, width | 0, height | 0].join('~');
  let c = cache.get(key);
  if (!c) {
    const st = STYLES[job.style];
    c = st.art === 'gravur' ? drawGravur(job.lines, st, { width, height }) : drawTubes(job.lines, st, { width, height, color: st.color, stretch: st.wide });
    if (!c) { el.textContent = job.text; return; }                           // Schriftzeichen, die es hier nicht gibt: normaler Text
    if (cache.size > 40) cache.delete(cache.keys().next().value);
    cache.set(key, c);
  }
  c.setAttribute('aria-hidden', 'true');
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = job.text;
  el.replaceChildren(c, sr);
}
/** text darf "\n" enthalten; style = Name aus STYLES; opts: max (Breite), maxH (Höhe), tall (Anteil der Fensterhöhe), label */
export function setLetters(el, text, style, opts = {}) {
  const job = { ...opts, style, lines: text.split('\n'), text: opts.label || text.replace(/\n/g, ' ') };
  active.set(el, job); paint(el, job);
}
let timer = null;
addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => active.forEach((job, el) => paint(el, job)), 150); });
