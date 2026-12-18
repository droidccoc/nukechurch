// Schriftzüge aus echten Schriften (Cinzel und IM Fell) auf einer dunklen Wulst wie beim Logo.
// Jeder Stil hat eine eigene Textur in den Buchstaben, siehe TEXTURES. Die Stile der Räume stehen in schrift.js.
import { clamp01, distance, mix, noise, ramp, rgb, smooth, soften, stops } from '../grafik/feld.js';

const TAU = Math.PI * 2, WHITE = [255, 255, 255], BLACK = [6, 5, 12];
/* Textur eines Buchstabenpixels. u, v = Lage im Wort (0 bis 1), x, y = Lage in Zeilenhöhen, e = Abstand zum Rand (0 = Rand, 1 = Mitte), st = Farbverlauf */
const TEXTURES = {
  // gebürsteter Stahl: feine Striche quer über die Buchstaben, darüber breite schräge Lichter
  brushed: (u, v, x, y, e, st) => { const s = Math.sin(Math.round((y * 30 + x * 4)) * 91.7) * 43758.5, fine = s - Math.floor(s), w = 0.5 + 0.5 * Math.sin((x * 0.55 + y * 1.1) * 4.2 + 0.6); return mix(mix(ramp(st, clamp01(v * 0.55 + (1 - w) * 0.45)), BLACK, 0.2 * fine), WHITE, 0.5 * w ** 5); },
  // Buntglas: farbige Scherben, dazwischen dunkles Blei
  stained: (u, v, x, y, e, st) => {
    const X = x * 1.9, Y = y * 1.9 + 0.2, cx = Math.floor(X), cy = Math.floor(Y); let a = 9, b = 9, id = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const px = cx + i, py = cy + j, h = Math.sin(px * 127.1 + py * 311.7) * 43758.5, k = h - Math.floor(h), h2 = Math.sin(px * 269.5 + py * 183.3) * 43758.5, l = h2 - Math.floor(h2), d = Math.hypot(px + 0.15 + 0.7 * k - X, py + 0.15 + 0.7 * l - Y); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; }
    return mix(mix(ramp(st, id), WHITE, 0.38 * (1 - v) + 0.25 * (1 - smooth(0, 0.6, a))), BLACK, smooth(0.1, 0.03, b - a) * 0.8);
  },
  // polierter Marmor mit Adern
  marble: (u, v, x, y, e, st) => { const n = noise(x * 3 + 5, y * 3 + noise(x * 5, y * 4) * 2.2), vein = smooth(0.06, 0, Math.abs(n - 0.5)); return mix(ramp(st, clamp01(v * 0.8 + n * 0.3)), [30, 40, 90], vein * 0.65); },
  // Knochen mit Rissen
  bone: (u, v, x, y, e, st) => { const n = noise(x * 4, y * 6), crack = smooth(0.035, 0, Math.abs(noise(x * 2.2 + 9, y * 2.6 + noise(x * 7, y * 7) * 0.7) - 0.5)); return mix(mix(ramp(st, clamp01(v * 0.7 + n * 0.4)), [70, 40, 40], (1 - e) * 0.35), [40, 22, 28], crack * 0.85); },
  // Lämpchen und Bildzeilen
  leds: (u, v, x, y, e, st) => { const cx = Math.floor(x * 11), cy = Math.floor(y * 11), on = noise(cx * 3.7 + 1, cy * 5.3) > 0.42, gap = (x * 11) % 1 < 0.24 || (y * 11) % 1 < 0.26; return gap ? mix(ramp(st, v), BLACK, 0.6) : on ? ramp(st, v) : mix(ramp(st, v), BLACK, 0.35); },
  // senkrechte Pfeifen mit Glanz
  pipes: (u, v, x, y, e, st) => { const q = ((x * 6.5) % 1 + 1) % 1, l = Math.sin(q * Math.PI); return mix(mix(ramp(st, clamp01(v)), [70, 20, 20], (1 - l) * 0.75), WHITE, smooth(0.14, 0, Math.abs(q - 0.36)) * 0.55); },
  // schillernde Flüssigkeit
  iris: (u, v, x, y, e) => { const h = noise(x * 1.6, y * 2 + noise(x * 2, y * 3) * 1.4) * 1.9 + e * 0.4 + x * 0.12; return [0.02, 0.36, 0.62].map((o, i) => 255 * clamp01(0.58 + 0.42 * Math.cos(TAU * (h + o))) * (i === 1 ? 0.92 : 1)); },
  // Glut unter Kruste
  ember: (u, v, x, y, e, st) => { const n = noise(x * 5, y * 5 + noise(x * 9, y * 9) * 0.8); return mix(ramp(st, clamp01(v * 0.75 + (n - 0.5) * 0.9 + 0.1)), [26, 6, 8], smooth(0.58, 0.74, n) * 0.85); },
  // Kaleidoskop aus Rauten in Regenbogenfolie
  foil: (u, v, x, y, e) => { const a = Math.abs((x * 4) % 1 - 0.5), b = Math.abs((y * 4) % 1 - 0.5), h = u * 1.6 + v * 0.5 + (a > b ? 0.12 : 0) + noise(x * 3, y * 3) * 0.3; return mix([0, 0.33, 0.67].map((o) => 255 * (0.66 + 0.34 * Math.cos(TAU * (h + o)))), WHITE, smooth(0.05, 0, Math.abs(a - b)) * 0.7); },
  // gravierte Wellenlinien auf Türkis
  waves: (u, v, x, y, e, st) => { const l = Math.sin(y * 34 + Math.sin(x * 4 + 1) * 3 + noise(x * 2, y * 2) * 5); return mix(ramp(st, clamp01(v * 0.8 + 0.1)), [8, 40, 60], smooth(0.2, 0.8, l) * 0.6); },
  // Blattadern
  leaf: (u, v, x, y, e, st) => { const k = (x * 2.2) % 1, side = Math.abs(k - 0.5), vein = smooth(0.1, 0.02, Math.abs(((y * 5 + side * 5) % 1 + 1) % 1 - 0.5)) * 0.6 + smooth(0.03, 0.005, side); return mix(ramp(st, clamp01(v * 0.8 + noise(x * 5, y * 5) * 0.25)), [20, 50, 16], Math.min(0.8, vein * 0.75)); },
  // Nachthimmel mit Sternen und Milchstraße
  stars: (u, v, x, y, e, st) => { const cx = Math.floor(x * 13), cy = Math.floor(y * 13), h = Math.sin(cx * 91.7 + cy * 47.3) * 43758.5, k = h - Math.floor(h), d = Math.hypot((x * 13) % 1 - 0.5, (y * 13) % 1 - 0.5); return mix(mix(ramp(st, clamp01(v * 0.7 + noise(x * 2.4, y * 3) * 0.5)), WHITE, 0.15), WHITE, k > 0.72 ? smooth(0.42, 0.08, d) : 0); },
  // stumpfer Stein für verschlossene Türen
  stone: (u, v, x, y, e, st) => { const n = noise(x * 12, y * 12) * 0.6 + noise(x * 30, y * 30) * 0.4; return mix(ramp(st, clamp01(v)), BLACK, n * 0.4); },
};

/** lines = Zeilen, LOOK = Stil aus schrift.js: font, texture, colors (Verlauf von oben nach unten), line (Kontur), lit/base/dark (Wulst), halo, wide, track */
export function drawType(lines, LOOK, { width, height }) {
  const F = 100, m = document.createElement('canvas').getContext('2d'), font = (px) => `${LOOK.font.replace('%', px.toFixed(1) + 'px')}`, track = LOOK.track || 0, sx = LOOK.wide || 1, cap = LOOK.cap || 0.7, LEAD = 1.22;
  m.font = font(F); const chars = (l) => [...l].reduce((s, c) => s + m.measureText(c).width + track * F, -track * F) * sx / (F * cap), longest = Math.max(...lines.map(chars));   // in Versalhöhen
  const edge = LOOK.halo + (LOOK.rim || 0.045) + 0.05, tall = 1 + (lines.length - 1) * LEAD + edge * 2, lh = Math.min(height / tall, width / (longest + edge * 2)), pad = lh * edge, dpr = Math.min(2.5, Math.max(1.25, 44 / lh));
  const W = longest * lh + 2 * pad, H = lh * tall, w = Math.ceil(W * dpr), h = Math.ceil(H * dpr), L = lh * dpr;
  const layer = (grow) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineWidth = grow * 2; g.font = font(L / cap); g.textBaseline = 'alphabetic';
    lines.forEach((l, i) => { let x = (longest - chars(l)) / 2 * L + pad * dpr; const y = pad * dpr + (i * LEAD + 1) * L; for (const ch of l) { g.save(); g.translate(x, y); g.scale(sx, 1); g.fillText(ch, 0, 0); if (grow) g.strokeText(ch, 0, 0); g.restore(); x += (g.measureText(ch).width + track * L / cap) * sx; } });
    return [c, g.getImageData(0, 0, w, h).data];
  };
  const [, inner] = layer(0), [c, outer] = layer(Math.max(1.6, L * (LOOK.rim || 0.045)));
  const mask = new Uint8Array(w * h), hole = new Uint8Array(w * h); for (let i = 0; i < mask.length; i++) { mask[i] = outer[i * 4 + 3] > 127 ? 1 : 0; hole[i] = inner[i * 4 + 3] > 127 ? 0 : 1; }
  const dist = distance(mask, w, h), deep = distance(hole, w, h), R = L * LOOK.halo, bent = soften(dist, w, h, Math.max(1, Math.round(R * 0.07))), bev = soften(deep, w, h, 1);
  const st = stops(LOOK.colors), line = rgb(LOOK.line), lit = rgb(LOOK.lit), base = rgb(LOOK.base), dark = rgb(LOOK.dark), tex = TEXTURES[LOOK.texture], g = c.getContext('2d'), im = g.createImageData(w, h), px = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4, d = dist[i]; if (d > R + 1) continue;
    const slope = (f, k) => { const gx = (f[i + 1] || 0) - (f[i - 1] || 0), gy = (f[i + w] || 0) - (f[i - w] || 0), l = Math.hypot(gx, gy) || 1; return ((gx * 0.5 + gy * 0.85) / l) * k; };
    const t = clamp01(d / R), face = -slope(bent, smooth(0.04, 0.4, t)); let col = face > 0 ? mix(base, lit, face * (1 - 0.4 * smooth(0.6, 1, t))) : mix(base, dark, Math.min(1, -face * 1.5)); if (t > 0.84) col = mix(col, face > 0 ? mix(lit, WHITE, 0.2) : BLACK, smooth(0.84, 1, t) * 0.6);
    const A = outer[o + 3] / 255, B = inner[o + 3] / 255;
    if (A > 0) {
      const X = (x - pad * dpr) / L, Y = (y - pad * dpr) / L, row = Math.max(0, Math.min(lines.length - 1, Math.round((Y - 0.5) / LEAD))), v = clamp01(Y - row * LEAD), e = clamp01(deep[i] / (L * 0.09));
      let f = tex(clamp01(x / w), v, X, Y, e, st); const s = slope(bev, 1 - e); f = s > 0 ? mix(f, WHITE, s * 0.6) : mix(f, BLACK, -s * 0.5);      // geschliffene Kante
      col = mix(mix(col, line, A), f, B);
    }
    px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255 * clamp01(R + 0.5 - d);
  }
  g.putImageData(im, 0, 0); c.style.cssText = `display:block;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px`; return c;
}
