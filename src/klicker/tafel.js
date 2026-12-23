// Gemalte Tafeln im Stil der Bilder des Nutzers (esoterische Diagramme): goldene Strahlen aus einer Sonne, ein großes Auge, blasse Kreise,
// Rahmen aus bunten Feldern mit winziger Schrift, hellblaue Tafeln mit goldenen Strahlen und Farbringen. Benutzt vom Päckchen-Raum (mandala.js).
import { makeCanvas, toTex } from '../raum/formen.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
/** Auge in Mandelform */
export function eye(g, x, y, w) { g.fillStyle = '#f4ecd8'; g.strokeStyle = '#1a1020'; g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.62, x + w, y); g.quadraticCurveTo(x, y + w * 0.62, x - w, y); g.fill(); g.stroke();
  g.fillStyle = '#2a7ad8'; g.beginPath(); g.arc(x, y, w * 0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0a0a18'; g.beginPath(); g.arc(x, y, w * 0.13, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - w * 0.08, y - w * 0.08, w * 0.05, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d8302a'; g.lineWidth = w * 0.025; g.beginPath(); g.moveTo(x - w * 1.05, y + w * 0.02); g.quadraticCurveTo(x, y - w * 0.75, x + w * 1.05, y + w * 0.02); g.stroke(); }
/** Tafel nach „Mind-Body Alpha“: hellblauer Grund mit dichten goldenen Strahlen, großer dunkler Kreis mit Farbringen,
    oben eine weiße Scheibe aus Nebelringen, unten ein blaues Speichenrad mit Auge, dazwischen zwei Sichelbänder, Rahmen mit Schrift */
export function alpha() {
  const S = 1024, [c, g] = makeCanvas(S, S), m = S / 2, F = 40;
  g.fillStyle = '#0a1a2a'; g.fillRect(0, 0, S, S); g.fillStyle = '#4aa8d8'; g.fillRect(F, F, S - 2 * F, S - 2 * F);
  g.save(); g.beginPath(); g.rect(F, F, S - 2 * F, S - 2 * F); g.clip();
  for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, d = Math.PI / 96 * 0.55; g.fillStyle = i % 2 ? '#f08a1a' : '#d86a10'; g.beginPath(); g.moveTo(m + Math.cos(a) * 330, m + Math.sin(a) * 330); g.lineTo(m + Math.cos(a - d) * 760, m + Math.sin(a - d) * 760); g.lineTo(m + Math.cos(a + d) * 760, m + Math.sin(a + d) * 760); g.closePath(); g.fill(); }
  g.restore();
  // dunkler Kreis mit Farbringen von außen nach innen
  ['#1a3aa0', '#0a1020', '#14202a', '#1a2a1a', '#3a1a10', '#6a2010', '#8a3a10', '#5a3a14', '#2a1a10', '#0a0a14'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(m, m + i * 6, 400 - i * 26, 0, Math.PI * 2); g.fill(); });
  // Sichelbänder in Gelb und Blau
  const band = (col, dx) => { g.strokeStyle = col; g.lineWidth = 34; g.beginPath(); g.ellipse(m + dx, m - 40, 300, 330, 0, Math.PI * 0.05, Math.PI * 0.95, true); g.stroke(); };
  band('#2a4ad8', -26); band('#c8e040', 0); band('#3a6af0', 26);
  // weiße Scheibe oben aus Nebelringen
  const w = g.createRadialGradient(m, 330, 10, m, 330, 210); w.addColorStop(0, '#ffffff'); w.addColorStop(0.4, '#e4ecf4'); w.addColorStop(0.42, '#b8c8dc'); w.addColorStop(0.6, '#f4f8ff'); w.addColorStop(0.62, '#c0d0e0'); w.addColorStop(1, '#f0f4fa');
  g.fillStyle = w; g.beginPath(); g.arc(m, 330, 205, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#e8e040'; g.lineWidth = 3; g.stroke();
  // blaues Speichenrad unten mit Auge in der Mitte
  g.fillStyle = '#4ab8e8'; g.beginPath(); g.arc(m, 680, 170, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#0a1a3a'; g.lineWidth = 5; g.stroke();
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; g.strokeStyle = i % 2 ? '#e8b040' : '#1a5a9a'; g.lineWidth = 2; g.beginPath(); g.moveTo(m + Math.cos(a) * 70, 680 + Math.sin(a) * 70); g.lineTo(m + Math.cos(a) * 168, 680 + Math.sin(a) * 168); g.stroke(); }
  [['#c8202a', 78], ['#f4f4f8', 70], ['#1a3a8a', 48], ['#2a8a5a', 40], ['#0a0a14', 14], ['#e8c040', 7]].forEach(([col, r]) => { g.fillStyle = col; g.beginPath(); g.arc(m, 690, r, 0, Math.PI * 2); g.fill(); });
  eye(g, m, 650, 30);
  // Rahmen mit Schrift
  g.strokeStyle = '#1a3aa0'; g.lineWidth = 6; g.strokeRect(F + 8, F + 8, S - 2 * F - 16, S - 2 * F - 16);
  g.fillStyle = '#e8f4ff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('THE SEER: THE CENTROID OF THE CHURCH', m, 30); g.font = 'bold 14px sans-serif';
  g.fillStyle = '#0a1a3a'; g.fillText('THE OPEN CHANNEL', m, F + 28); g.fillText('THE REVELATION OF THE WORD', m, S - F - 18); g.fillText('PURE BEING', m - 300, 860); g.fillText('PURE BECOMING', m + 300, 860);
  return toTex(c);
}
/** Schmale Tafel für die Apsis im selben Stil: hellblau mit goldenen Strahlen von unten, dunkler Rand mit Schrift */
export function rayPanel(seed = 1, W = 256, H = 1024) {
  const [c, g] = makeCanvas(W, H), r = rng(seed * 31 + 7); g.fillStyle = '#4aa8d8'; g.fillRect(0, 0, W, H);
  const ox = W / 2 + (r() - 0.5) * 200, oy = H + 200; for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.15 + (i / 25) * 0.7), d = 0.012; g.fillStyle = i % 2 ? '#f08a1a' : '#d86a10'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a - d) * 1600, oy + Math.sin(a - d) * 1600); g.lineTo(ox + Math.cos(a + d) * 1600, oy + Math.sin(a + d) * 1600); g.closePath(); g.fill(); }
  const gl = g.createRadialGradient(W / 2, H * 0.3, 10, W / 2, H * 0.3, 110); gl.addColorStop(0, 'rgba(255,255,255,.5)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(W / 2, H * 0.3, 110, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, 22, H); g.fillRect(W - 22, 0, 22, H); g.strokeStyle = '#c8202a'; g.lineWidth = 2; g.strokeRect(24, 2, W - 48, H - 4);
  g.save(); g.fillStyle = '#e8f4ff'; g.font = 'bold 14px sans-serif'; g.translate(16, H - 20); g.rotate(-Math.PI / 2); g.fillText(['THE INVARIANCE OF OSCILLATION', 'THE STABILITY OF SPIN', 'THE SUBJECTIVE LUX', 'THE OBJECTIVE SUN-DARK'][seed % 4], 0, 0); g.restore();
  return toTex(c);
}
/** Oberfläche eines Planeten: Grundfarbe mit Wellen und Flecken */
export function planetTex(base = '#6a5aa8', line = '#4a3a88') {
  const W = 512, H = 256, [c, g] = makeCanvas(W, H), r = rng(base.length * 97 + line.charCodeAt(2)); g.fillStyle = base; g.fillRect(0, 0, W, H);
  g.strokeStyle = line; g.lineWidth = 3; for (let y = 6; y < H; y += 12) { g.beginPath(); for (let x = 0; x <= W; x += 8) g[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x * 0.08 + y) * 4); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.15})`; g.beginPath(); g.arc(r() * W, r() * H, 3 + r() * 14, 0, Math.PI * 2); g.fill(); }
  return toTex(c);
}
