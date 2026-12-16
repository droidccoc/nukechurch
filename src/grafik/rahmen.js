// Schlichter Metallrahmen: immer gleiche Form, liegt über allen Animationen. Farbe je nach Raum oder Seltenheit.
import { METAL, clamp01, mix, rgb } from './feld.js';

const box = document.getElementById('haut'), cache = new Map();
let color = ['#b4e2f7', '#86c6ec'], queued = false;

let shownKey = '';
function metalFrame(w, h, tint) {
  const k = 0.75, T = Math.max(17, Math.min(28, Math.min(w, h) * 0.036)), R = T * 1.25;       // T = Dicke, R = Rundung der Öffnung
  const c = document.createElement('canvas'), W = c.width = Math.round(w * k), H = c.height = Math.round(h * k), g = c.getContext('2d'), im = g.createImageData(W, H), px = im.data;
  const hx = w / 2 - T - R, hy = h / 2 - T - R, A = T * 0.3, B = T * 0.4, rim = T + 1, bolt = T * 0.36, at = T * 0.78, zone = T + R + 2;
  const metal = (x, y, z) => METAL.chrome(x, -y, z);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = (i + 0.5) / k, Y = (j + 0.5) / k;
    if (X > zone && X < w - zone && Y > zone && Y < h - zone) { i = Math.max(i, Math.floor((w - zone) * k) - 1); continue; }
    const x = X - w / 2, y = Y - h / 2, qx = Math.abs(x) - hx, qy = Math.abs(y) - hy, sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1;
    let nx, ny, s;                                                                  // s = Abstand von der Öffnung nach außen, n = Richtung
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = (qx / l) * sx; ny = (qy / l) * sy; s = l - R; }
    else if (qx > qy) { nx = sx; ny = 0; s = qx - R; } else { nx = 0; ny = sy; s = qy - R; }
    const o = (j * W + i) * 4;
    if (s < 0) { px[o + 2] = 10; px[o + 3] = 150 * clamp01(1 + s / 9) ** 2; continue; }   // Schatten auf das Bild
    let col;
    const bar = (a, b) => { const u = Math.max(-0.96, Math.min(0.96, ((s - a) / (b - a)) * 2 - 1)); return metal(nx * u, ny * u, Math.sqrt(1 - u * u)); };
    if (s < 1.3) col = [8, 9, 18];
    else if (s < A) col = bar(1.3, A);                                              // schmaler innerer Wulst
    else if (s < B) col = [12, 13, 24];                                             // Rille
    else if (s < rim) col = bar(B, rim);                                            // breites Rohr
    else col = metal(nx * 0.25, ny * 0.25 - 0.2, 0.94);                             // Eckplatte
    const bx = w / 2 - Math.abs(x) - at, by = h / 2 - Math.abs(y) - at, d = Math.hypot(bx, by);
    if (d < bolt + 1.5) { const u = d / bolt; col = u > 1 ? [10, 11, 20] : metal((-bx * sx / bolt) * 0.9, (-by * sy / bolt) * 0.9, Math.sqrt(1 - u * u * 0.81)); }   // Niete
    const sheen = 0.9 + 0.2 * Math.sin((X + Y) * 0.011 + 0.8) ** 2;
    for (let q = 0; q < 3; q++) px[o + q] = Math.min(255, col[q] * (0.3 + 0.85 * tint[q] / 255) * sheen);
    px[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}
function draw() {
  queued = false;
  const w = innerWidth, h = innerHeight, key = [w, h, color.join()].join('|');
  if (key === shownKey) return;
  shownKey = key;
  let c = cache.get(key);
  if (!c) {
    c = metalFrame(w, h, mix(rgb(color[0]), rgb(color[1]), 0.5));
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
