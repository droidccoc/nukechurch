// Haut der Knöpfe: Knochen und Metall mit Rippenschläuchen und violetter Anzeige, gemalt in grober Pixelgrafik (Vorbild: ein altes Winamp-Design). Alles wird hier gerechnet, es gibt keine Bilddateien.
// Das Ergebnis sind Bilder als CSS-Variablen für knoepfe.css: --platte (Rahmen zum Strecken, SLICE), dazu --platteAn (gewählt), --platteRot und --rahmen (für große Fenster), --niete und --nieteAn (Lämpchen links), --wirbel (Verbinder rechts)
import { clamp01, mix, rgb, smooth } from '../grafik/feld.js';

const ZOOM = 4;                                                  // jedes gemalte Pixel wird so groß gespeichert, damit nichts verschwimmt
export const SLICE = { x: 20, y: 11, w: 64, h: 40 };             // Rand links und rechts, oben und unten, ganze Größe in gemalten Pixeln
// Farben von Schatten bis Glanzlicht
const RAMP = ['#0d0616', '#22123a', '#3b2456', '#5d4068', '#80607a', '#a58490', '#c6a8a8', '#e4cdc6', '#fff4ec'].map(rgb);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const tone = (l, x, y) => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.floor(l * RAMP.length + (((x + y) & 1) - 0.5) * 0.55)))];      // leichtes Schachbrett zwischen zwei Stufen, wie bei 256 Farben

/** height(x, y) -> Höhe oder null (durchsichtig), flat(x, y) -> Farbe statt Licht und Schatten oder null */
function paint(w, h, height, flat = () => null) {
  const c = document.createElement('canvas'); c.width = w * ZOOM; c.height = h * ZOOM; const g = c.getContext('2d'), at = (x, y) => height(x + 0.5, y + 0.5) ?? 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = height(x + 0.5, y + 0.5); if (v === null) continue; let col = flat(x + 0.5, y + 0.5);
    if (!col) { const nx = at(x - 1, y) - at(x + 1, y), ny = at(x, y - 1) - at(x, y + 1), len = Math.hypot(nx, ny, 0.9), lit = (nx * -0.5 + ny * -0.72 + 0.9 * 0.48) / len; col = tone(clamp01(0.02 + lit * 0.72 + v * 0.3 + Math.max(0, lit - 0.72) * 0.9 - (v < 0.14 ? 0.3 : 0)), x, y); }
    g.fillStyle = `rgb(${col.map((q) => Math.round(q)).join()})`; g.fillRect(x * ZOOM, y * ZOOM, ZOOM, ZOOM);
  }
  return `url(${c.toDataURL()})`;
}
/** Abstand zum Rand eines abgerundeten Rechtecks, innen positiv */
const inside = (x, y, x0, y0, x1, y1, r) => { const qx = Math.max(x0 + r - x, x - x1 + r), qy = Math.max(y0 + r - y, y - y1 + r); return r - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0); };
/** Knochenrahmen: außen ein dicker Wulst, der oben und unten zum Rippenschlauch wird, innen eine Sehne, in der Mitte die Anzeige. screen = [oben, unten, Lichtlinie] */
function plate(screen) {
  const { x: sx, w, h } = SLICE, [top, low, line] = screen.map(rgb), outer = (x, y) => inside(x, y, 0, 0, w, h, 9), inner = (x, y) => -inside(x, y, 16, 9, w - 16, h - 9, 3);
  return paint(w, h, (x, y) => {
    const e = outer(x, y), d = inner(x, y); if (e <= 0) return null; if (d <= 0) return 0;
    const t = e / (e + d), side = Math.min(x, w - x), rib = smooth(sx - 2, sx, side), ring = side > sx - 5 && side < sx - 1;       // rib = 1 im gerippten Teil, ring = Muffe am Ende des Schlauchs
    const bone = t < 0.62 ? Math.sin((t / 0.62) * Math.PI) : 0.62 * Math.sin(((t - 0.62) / 0.38) * Math.PI), corner = Math.min(y, h - y) < 10;
    let v = bone * (1 - rib * (0.12 + 0.5 * Math.abs(Math.sin(((x - sx) / 4) * Math.PI)) ** 3)); if (ring && t < 0.9) v = 0.35 + 0.65 * Math.sin(t * Math.PI);
    if (corner && !rib && !ring) v += 0.22 * Math.sin(x * 0.75 + (y < h / 2 ? y : h - y) * 0.55) * bone - (Math.abs(((x * 1.3 + y * 0.9 + 3 * hash(Math.floor(y / 2), 3)) % 13) - 6) < 0.6 ? 0.45 : 0);      // Sehnen und feine Risse
    return Math.max(0, v);
  }, (x, y) => { const d = -inner(x, y); if (d <= 0) return null; if (d < 1.2) return RAMP[0]; return y > h - 11 && y < h - 10 ? line : mix(top, low, clamp01((y - 9) / (h - 18))); });
}
/** Runde Niete in einer Fassung mit zwei Nasen. an = das Lämpchen in der Mitte leuchtet */
const stud = (on) => paint(14, 18, (x, y) => { const r = Math.hypot(x - 7, y - 9), nose = Math.abs(x - 7) < 2.6 && (y < 5 || y > 13); if (r > 6.6 && !nose) return null; return nose && r > 5.8 ? 0.55 + 0.3 * (Math.floor(y) % 2) : r > 4.6 ? Math.sin(((6.6 - r) / 2) * Math.PI) : r > 3.4 ? 0 : 0.8 * Math.cos((r / 3.4) * 1.4); },
  (x, y) => { const r = Math.hypot(x - 7, y - 9); if (r > 3.4) return null; return on ? (r < 1.6 ? [255, 252, 246] : r < 2.6 ? [255, 214, 238] : [214, 120, 210]) : r < 1.3 ? [150, 118, 176] : [44, 22, 78]; });
/** Wirbel: drei Glieder übereinander, wie die Regler im Vorbild */
const spine = () => paint(12, 24, (x, y) => { const k = (y - 0.5) % 8, w = k < 1 ? 2.5 : k > 6.6 ? 3.2 : 5.4, q = Math.abs(x - 6); if (q > w) return null; const r = Math.hypot(x - 6, k - 4); return r < 1.4 ? 0.9 : r < 2.6 ? 0.05 : 0.4 + 0.5 * Math.cos((q / w) * 1.4) * Math.sin((k / 8) * Math.PI); });

const root = document.documentElement.style;
for (const [k, v] of Object.entries({ platte: plate(['#3d2566', '#210f42', '#a88cb4']), platteAn: plate(['#8a4a9c', '#4a1f70', '#ffe6f4']), rahmen: plate(['#1c0d38', '#1c0d38', '#1c0d38']), platteRot: plate(['#7a2444', '#3c0c26', '#ffb0b4']), niete: stud(false), nieteAn: stud(true), wirbel: spine() })) root.setProperty('--' + k, v);
