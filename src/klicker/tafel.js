// Gemalte Tafeln im Stil der Bilder des Nutzers (esoterische Diagramme): goldene Strahlen aus einer Sonne, ein großes Auge, blasse Kreise,
// Hände in schwarzen Scheiben, Zahlen des Goldenen Schnitts, Rahmen aus bunten Feldern mit winziger Schrift. Benutzt vom Päckchen-Raum
// (mandala.js) und von den Wandstücken der Vorhalle (vorhalle.js).
import { makeCanvas, toTex } from '../raum/formen.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
/** winzige „Schrift“: Reihen aus kurzen Strichen */
function script(g, x, y, w, h, color, rows, r) { g.fillStyle = color; for (let i = 0; i < rows; i++) { let cx = x; const yy = y + (i + 0.5) * (h / rows); while (cx < x + w - 4) { const l = 3 + r() * 14; g.fillRect(cx, yy, Math.min(l, x + w - cx), Math.max(1, h / rows * 0.35)); cx += l + 3; } } }
/** Sechsstern im Kreis wie in den Ecken der Tafel */
function hexagram(g, x, y, r, color) { g.strokeStyle = color; g.lineWidth = Math.max(1.5, r * 0.08); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); [0, Math.PI].forEach((o) => { g.beginPath(); for (let k = 0; k < 3; k++) { const a = o + (k / 3) * Math.PI * 2 - Math.PI / 2; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); } g.closePath(); g.stroke(); }); }
/** Auge in Mandelform */
export function eye(g, x, y, w) { g.fillStyle = '#f4ecd8'; g.strokeStyle = '#1a1020'; g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.62, x + w, y); g.quadraticCurveTo(x, y + w * 0.62, x - w, y); g.fill(); g.stroke();
  g.fillStyle = '#2a7ad8'; g.beginPath(); g.arc(x, y, w * 0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0a0a18'; g.beginPath(); g.arc(x, y, w * 0.13, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - w * 0.08, y - w * 0.08, w * 0.05, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d8302a'; g.lineWidth = w * 0.025; g.beginPath(); g.moveTo(x - w * 1.05, y + w * 0.02); g.quadraticCurveTo(x, y - w * 0.75, x + w * 1.05, y + w * 0.02); g.stroke(); }
/** Hand in einer schwarzen Scheibe mit rotem Rand */
export function handDisc(mirror = false) {
  const S = 256, [c, g] = makeCanvas(S, S), m = S / 2; g.fillStyle = '#c8302a'; g.beginPath(); g.arc(m, m, m - 2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0a0808'; g.beginPath(); g.arc(m, m, m - 12, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(m, m + 20); if (mirror) g.scale(-1, 1); g.fillStyle = '#f4f0e8'; g.strokeStyle = '#c8b8a8'; g.lineWidth = 3;
  const finger = (x, y, w, h, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-w / 2, -h, w, h, w / 2); g.fill(); g.stroke(); g.restore(); };
  g.beginPath(); g.roundRect(-38, -30, 76, 80, 22); g.fill(); [[-27, -24, 18, 58, -0.08], [-9, -28, 19, 70, -0.02], [10, -28, 19, 66, 0.03], [28, -22, 17, 52, 0.1]].forEach((f) => finger(...f)); finger(-36, 18, 20, 52, -1.0);
  g.strokeStyle = '#a89888'; g.lineWidth = 2; [[-30, 5, 25, -5], [-30, 18, 28, 12], [-12, 40, -20, 0]].forEach(([a, b, d, e]) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + d) / 2, b + 8, d, e); g.stroke(); }); g.restore();
  return toTex(c);
}
/** Große Tafel hinter dem Päckchen: Rahmen aus Feldern, blauer Grund, blasse Kreise, Sonne mit goldenen Strahlen, Auge, Spirale, Zahlen */
export function diagram() {
  const S = 1024, [c, g] = makeCanvas(S, S), r = rng(7), F = 46;
  g.fillStyle = '#0e3a40'; g.fillRect(0, 0, S, S);
  const field = g.createLinearGradient(0, F, 0, S - F); field.addColorStop(0, '#5a8ae0'); field.addColorStop(0.6, '#3a62c8'); field.addColorStop(1, '#22409a'); g.fillStyle = field; g.fillRect(F, F + 30, S - 2 * F, S - 2 * F - 30);
  // blasse Kreise wie Linsen
  [[300, 420, 210, 'rgba(230,240,255,.55)'], [724, 420, 210, 'rgba(230,240,255,.55)'], [512, 470, 170, 'rgba(150,180,240,.5)'], [F + 30, 560, 120, 'rgba(255,190,210,.8)'], [S - F - 30, 300, 150, 'rgba(255,190,210,.8)'], [S - F - 20, 620, 110, 'rgba(255,190,210,.8)']].forEach(([x, y, rr, col]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); });
  // dunkle Pyramide unten mit Spirale
  g.fillStyle = '#0a0a14'; g.beginPath(); g.moveTo(140, 760); g.lineTo(512, 560); g.lineTo(884, 760); g.closePath(); g.fill();
  for (let i = 0; i < 14; i++) { g.strokeStyle = i % 2 ? '#0a0a14' : '#f4f0e8'; g.lineWidth = 7; g.beginPath(); g.arc(512, 690, 112 - i * 8, 0.2 * i, 0.2 * i + Math.PI * 1.75); g.stroke(); }
  // goldene Strahlen aus der Sonne
  g.save(); g.beginPath(); g.rect(F, F + 30, S - 2 * F, S - 2 * F - 30); g.clip(); g.strokeStyle = 'rgba(232,192,90,.95)'; g.lineWidth = 2.5;
  for (let i = 0; i < 64; i++) { const a = Math.PI * 0.03 + (i / 63) * Math.PI * 0.94; g.beginPath(); g.moveTo(512, 190); g.lineTo(512 - Math.cos(a) * 1400, 190 + Math.sin(a) * 1400); g.stroke(); }
  for (let i = 0; i < 24; i++) { const a = -Math.PI + (i / 24) * Math.PI; g.beginPath(); g.moveTo(512, 190); g.lineTo(512 + Math.cos(a) * 160, 190 + Math.sin(a) * 160); g.stroke(); } g.restore();
  const sun = g.createRadialGradient(512, 190, 10, 512, 190, 70); sun.addColorStop(0, '#fff8d0'); sun.addColorStop(1, '#e8a83a'); g.fillStyle = sun; g.beginPath(); g.arc(512, 190, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f4f0e8'; g.beginPath(); g.arc(512, 190, 40, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(488, 214); g.lineTo(512, 172); g.lineTo(536, 214); g.closePath(); g.fill();
  eye(g, 512, 400, 92);
  // Zahlen des Goldenen Schnitts
  g.fillStyle = '#0a0a14'; g.font = 'bold 44px serif'; g.save(); g.translate(S - F - 40, 330); g.rotate(-Math.PI / 2); g.fillText('.618', 0, 0); g.restore(); g.save(); g.translate(S - F - 30, 690); g.rotate(-Math.PI / 2); g.font = 'bold 30px serif'; g.fillText('.382', 0, 0); g.restore();
  g.font = 'bold 26px serif'; g.fillText('25°·56′', 700, 740); g.fillText('51°·52′', 760, 790);
  g.strokeStyle = '#d8302a'; g.lineWidth = 1.5; [500, 760].forEach((y) => { g.beginPath(); g.moveTo(F, y); g.lineTo(S - F, y); g.stroke(); });
  // unteres Band aus Feldern
  [['#f0d0d8', 210], ['#1a1a1a', 160], ['#e8c050', 130], ['#d8302a', 150], ['#1a1a1a', 120], ['#5a8ae0', 162]].reduce((x, [col, w]) => { g.fillStyle = col; g.fillRect(x, 800, w - 6, S - F - 806); script(g, x + 8, 812, w - 22, 60, col === '#1a1a1a' ? '#e8c050' : '#1a1a1a', 6, r); return x + w; }, F);
  // Rahmen: Leiste oben mit roten Feldern, Sterne in den Ecken, Seitenleisten mit Perlenkette
  g.fillStyle = '#c8302a'; g.fillRect(F + 10, 8, 300, F + 14); g.fillRect(S - F - 310, 8, 300, F + 14); script(g, F + 18, 14, 284, F, '#f4e0a0', 4, r); script(g, S - F - 302, 14, 284, F, '#f4e0a0', 4, r);
  g.fillStyle = '#f4f0e8'; g.font = 'bold 28px serif'; g.textAlign = 'center'; g.fillText('THE SEER · ELSEWHEN', 512, 36); g.textAlign = 'start';
  [[F / 2 + 2, F / 2 + 2], [S - F / 2 - 2, F / 2 + 2], [F / 2 + 2, S - F / 2 - 2], [S - F / 2 - 2, S - F / 2 - 2]].forEach(([x, y]) => hexagram(g, x, y, 18, '#e8c050'));
  for (let i = 0; i < 18; i++) { g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(F / 2, 120 + i * 44, 10 - i * 0.35, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 9; i++) { g.fillStyle = ['#c8302a', '#e8c050', '#f4f0e8'][i % 3]; g.fillRect(S - F + 8, 110 + i * 86, F - 16, 70); script(g, S - F + 10, 116 + i * 86, F - 20, 58, '#1a1a1a', 7, r); }
  g.strokeStyle = '#e8c050'; g.lineWidth = 3; g.strokeRect(F - 3, F + 27, S - 2 * F + 6, S - 2 * F - 24);
  return toTex(c);
}
/** Schmale Tafel für Wandstücke: gerahmte Felder mit Schrift, Sechsstern, Auge, Perlenkette, Dreiecke. seed macht jede anders */
export function strip(seed = 1, W = 256, H = 1024) {
  const [c, g] = makeCanvas(W, H), r = rng(seed * 977 + 13), cols = ['#c8302a', '#e8c050', '#f4f0e8', '#5a8ae0', '#f0c0d0', '#1a1a1a'];
  g.fillStyle = '#0e3a40'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8c050'; g.lineWidth = 4; g.strokeRect(6, 6, W - 12, H - 12);
  hexagram(g, W / 2, 60, 38, '#e8c050');
  let y = 120; const box = (h, col) => { g.fillStyle = col; g.fillRect(18, y, W - 36, h); script(g, 28, y + 8, W - 56, h - 16, col === '#1a1a1a' || col === '#c8302a' ? '#f4e0a0' : '#1a1a1a', Math.max(3, Math.floor(h / 14)), r); y += h + 10; };
  box(90, cols[Math.floor(r() * 2)]);
  g.fillStyle = '#5a8ae0'; g.fillRect(18, y, W - 36, 150); eye(g, W / 2, y + 75, 70); y += 160;
  box(70, '#f4f0e8');
  g.fillStyle = '#1a1a1a'; g.fillRect(18, y, W - 36, 120); g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(W / 2, y + 14); g.lineTo(W / 2 + 46, y + 104); g.lineTo(W / 2 - 46, y + 104); g.closePath(); g.fill(); g.fillStyle = '#e8c050'; g.beginPath(); g.arc(W / 2, y + 72, 16, 0, Math.PI * 2); g.fill(); y += 130;
  for (let i = 0; i < 7; i++) { g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(W / 2, y + 16 + i * 30, 12 - i, 0, Math.PI * 2); g.fill(); } y += 220;
  while (y < H - 120) box(50 + Math.floor(r() * 50), cols[Math.floor(r() * cols.length)]);
  hexagram(g, W / 2, H - 60, 38, '#e8c050');
  return toTex(c);
}
/** Boden: dunkel, goldener Siebenstern im Kreis wie im zweiten Bild */
export function sigilFloor() {
  const S = 1024, [c, g] = makeCanvas(S, S), m = S / 2, gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, '#2a2018'); gr.addColorStop(1, '#06040a'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#e8c050'; g.lineWidth = 8; g.beginPath(); for (let k = 0; k <= 7; k++) { const a = (k * 3 / 7) * Math.PI * 2 - Math.PI / 2; g[k ? 'lineTo' : 'moveTo'](m + Math.cos(a) * 420, m + Math.sin(a) * 420); } g.stroke();
  [430, 470].forEach((rr) => { g.lineWidth = 5; g.beginPath(); g.arc(m, m, rr, 0, Math.PI * 2); g.stroke(); });
  g.fillStyle = '#e8c050'; g.font = 'bold 30px serif'; g.textAlign = 'center'; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; g.save(); g.translate(m + Math.cos(a) * 450, m + Math.sin(a) * 450); g.rotate(a + Math.PI / 2); g.fillText('☉☽♁♃♄☿♀'[k % 7], 0, 10); g.restore(); }
  return toTex(c);
}
