// Links vom Startplatz, beim täglichen Päckchen (nach einem Bild des Nutzers): hinten ein rundes Bild wie ein Mandala, eine Lichtgestalt mit
// Regenbogen-Aura im Sternenhimmel. Davor schweben die Blume des Lebens, Aura-Bögen und Lichtfäden, aus zwei Händen wachsen gelbe Sternblumen,
// unten liegt Wasser mit Regenbogen-Spiegelung und eine blaue Lotusblüte. Das Päckchen schwebt dort, wo im Bild das Herz ist.
// Beim Öffnen umgibt ein Sternenhimmel alles, damit die Kamera rundherum fahren kann. Mitte = Platz des Päckchens, man schaut aus +z darauf.
import * as THREE from '../raum/three-raum.js';
import { makeCanvas, mergeParts, pipe, toTex, v3 } from '../raum/formen.js';
import { softHand, thermalMaterial } from './heiliger.js';
import { boneLook, taper } from './abgrund.js';

export const AURA = ['#ff3a3a', '#ff8a2a', '#ffd23a', '#4ad04a', '#2ac8e0', '#3a6aff', '#8a4aff'];       // auch für die Vorhalle (vorhalle.js)
const FLOOR = -1.7;

/** Sterne auf Schwarz, dazu ein paar Funkelkreuze */
function stars(g, w, h, n) { for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, r = Math.random() < 0.05 ? 1.8 : 0.8; g.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.6})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); if (r > 1) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.moveTo(x, y - 8); g.lineTo(x, y + 8); g.stroke(); } } }
/** Blume des Lebens: neunzehn Kreise im Sechseck */
export function flowerOfLife(g, cx, cy, r, color, width) {
  g.strokeStyle = color; g.lineWidth = width; const pts = [[0, 0]];
  for (let ring = 1; ring <= 2; ring++) for (let k = 0; k < 6; k++) for (let j = 0; j < ring; j++) { const a = (k / 6) * Math.PI * 2, b = ((k + 2) / 6) * Math.PI * 2; pts.push([Math.cos(a) * r * ring + Math.cos(b) * r * j, Math.sin(a) * r * ring + Math.sin(b) * r * j]); }
  pts.forEach(([x, y]) => { g.beginPath(); g.arc(cx + x, cy + y, r, 0, Math.PI * 2); g.stroke(); });
  g.beginPath(); g.arc(cx, cy, r * 3, 0, Math.PI * 2); g.stroke();
}
/** Das runde Bild hinten: Sternenhimmel, Gestalt mit Regenbogen-Aura, Blume des Lebens auf der Brust, Lichtfäden aus dem Kopf, Wasser unten */
function painting() {
  const S = 1024, [c, g] = makeCanvas(S, S), m = S / 2;
  g.fillStyle = '#05040e'; g.fillRect(0, 0, S, S); stars(g, S, S, 420);
  const body = (k) => { g.beginPath(); g.moveTo(m - 360 * k, S * 0.86); g.bezierCurveTo(m - 360 * k, S * 0.52, m - 250 * k, S * 0.44, m - 150 * k, S * 0.42); g.bezierCurveTo(m - 120 * k, S * 0.4, m - 120 * k, S * 0.2, m, S * (0.5 - 0.32 * k)); g.bezierCurveTo(m + 120 * k, S * 0.2, m + 120 * k, S * 0.4, m + 150 * k, S * 0.42); g.bezierCurveTo(m + 250 * k, S * 0.44, m + 360 * k, S * 0.52, m + 360 * k, S * 0.86); };
  AURA.slice().reverse().forEach((col, i) => { g.strokeStyle = col; g.lineWidth = 16; g.shadowColor = col; g.shadowBlur = 14; body(1.28 - i * 0.04); g.stroke(); });
  g.shadowBlur = 0; const fill = g.createLinearGradient(0, S * 0.2, 0, S * 0.85); fill.addColorStop(0, '#6a5aa0'); fill.addColorStop(0.5, '#4a2a8a'); fill.addColorStop(1, '#2a0a5a'); g.fillStyle = fill; body(1); g.fill();
  flowerOfLife(g, m, S * 0.5, 52, 'rgba(220,240,120,.85)', 3);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.shadowColor = '#fff'; g.shadowBlur = 10;
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / 7; g.lineWidth = 2 + (i % 3) * 2; g.beginPath(); g.moveTo(m, S * 0.25); g.bezierCurveTo(m + s * 40, S * (0.12 - k * 0.05), m + s * (180 + k * 220), S * (0.22 - k * 0.1), m + s * (420 + k * 120), S * (0.08 + k * 0.16)); g.stroke(); }
  g.shadowBlur = 0; const water = g.createLinearGradient(0, S * 0.78, 0, S); water.addColorStop(0, '#0a1a5a'); water.addColorStop(1, '#2a3aaa'); g.fillStyle = water; g.fillRect(0, S * 0.8, S, S * 0.2);
  for (let i = 0; i < 40; i++) { g.fillStyle = AURA[i % AURA.length]; g.globalAlpha = 0.5; g.fillRect(Math.random() * S, S * (0.8 + Math.random() * 0.2), 30 + Math.random() * 120, 3); } g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(m, m, m - 2, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over';
  return toTex(c);
}
/** Sternenhimmel rundum für das Öffnen, mit einem Regenbogenband am Horizont */
function sky() {
  const W = 1024, H = 512, [c, g] = makeCanvas(W, H); g.fillStyle = '#04030c'; g.fillRect(0, 0, W, H); stars(g, W, H, 700);
  AURA.forEach((col, i) => { g.fillStyle = col; g.globalAlpha = 0.25; g.fillRect(0, H * 0.56 + i * 5, W, 4); }); g.globalAlpha = 1;
  return toTex(c);
}
/** Wand der Apsis: Sternenhimmel, unten Regenbogenbänder wie ein Horizont, darüber blasse Blumen des Lebens */
function apseWall() {
  const W = 1024, H = 512, [c, g] = makeCanvas(W, H), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#02010a'); gr.addColorStop(0.6, '#140a3a'); gr.addColorStop(1, '#2a0a4a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); stars(g, W, H, 600);
  for (let i = 0; i < 6; i++) flowerOfLife(g, 90 + i * 170, H * 0.42, 22, 'rgba(220,240,120,.16)', 1.5);
  AURA.forEach((col, i) => { g.fillStyle = col; g.globalAlpha = 0.5; g.fillRect(0, H * 0.8 + i * 6, W, 4); }); g.globalAlpha = 1;
  return toTex(c);
}
/** Wasser: dunkelblau, Regenbogenstreifen gespiegelt, Wellenringe */
function water() {
  const S = 512, [c, g] = makeCanvas(S, S), m = S / 2, gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, '#2a4ac0'); gr.addColorStop(1, '#060a2a'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { g.fillStyle = AURA[i % AURA.length]; g.globalAlpha = 0.35; const y = Math.random() * S; g.fillRect(Math.random() * S, y, 20 + Math.random() * 90, 2 + Math.random() * 2); }
  g.globalAlpha = 0.25; g.strokeStyle = '#bfe0ff'; g.lineWidth = 2; for (let r = 40; r < m; r += 36) { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1;
  return toTex(c);
}

export function buildMandala() {
  const g = new THREE.Group(), uTime = { value: 0 }, add = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide });
  const back = add(new THREE.CircleGeometry(4.4, 72).translate(0, 0.9, -4), new THREE.MeshBasicMaterial({ map: painting() }));
  add(new THREE.TorusGeometry(4.42, 0.06, 6, 80).translate(0, 0.9, -3.98), glow(0x8a7ad0));
  // Apsis um den Raum: ein runder Sternenraum statt der Kirchenwände, dazu Rippen aus Knochen mit Perlen in den Aura-Farben, die sich über ihm wölben
  const apse = new THREE.Group(); apse.position.set(0, FLOOR, -1); g.add(apse); const R = 4.5, H = 4.2, open = Math.PI * 0.6;
  add(new THREE.CylinderGeometry(R, R, H, 48, 1, true, open, Math.PI * 2 - 2 * open).translate(0, H / 2, 0), new THREE.MeshBasicMaterial({ map: apseWall(), side: THREE.DoubleSide }), apse);
  add(new THREE.SphereGeometry(R, 48, 16, Math.PI / 2 + open, Math.PI * 2 - 2 * open, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, H, 0), new THREE.MeshBasicMaterial({ color: '#05031a', side: THREE.DoubleSide }), apse);
  const bone = boneLook(), ribAngles = Array.from({ length: 9 }, (_, i) => open + 0.12 + (i / 8) * (Math.PI * 2 - 2 * open - 0.24));
  add(mergeParts(ribAngles.map((a) => { const d = (r) => v3(Math.sin(a) * r, 0, Math.cos(a) * r); return taper([d(R - 0.1), d(R - 0.2).setY(H * 0.6), d(R - 0.35).setY(H), d(R * 0.6).setY(H + R * 0.42), d(R * 0.15).setY(H + R * 0.55)], 0.12, 0.03, 28); })), bone, apse);
  const beadMats = ribAngles.map((a, j) => { const m = add(mergeParts(Array.from({ length: 6 }, (_, k) => new THREE.SphereGeometry(0.1, 8, 6).translate(Math.sin(a) * (R - 0.28), 0.4 + k * 0.62, Math.cos(a) * (R - 0.28)))), glow(AURA[j % AURA.length], 0.9), apse); return m.material; });
  const around = add(new THREE.SphereGeometry(11, 40, 20), new THREE.MeshBasicMaterial({ map: sky(), side: THREE.BackSide }));      // nur beim Öffnen
  const pool = add(new THREE.CircleGeometry(4.3, 64).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.01, -0.6), new THREE.MeshBasicMaterial({ map: water() }));
  // Blume des Lebens hinter dem Päckchen, aus leuchtenden Ringen
  const life = new THREE.Group(); life.position.set(0, 0.15, -1.6); g.add(life);
  { const rings = [], r = 0.46, pts = [[0, 0]]; for (let ring = 1; ring <= 2; ring++) for (let k = 0; k < 6; k++) for (let j = 0; j < ring; j++) { const a = (k / 6) * Math.PI * 2, b = ((k + 2) / 6) * Math.PI * 2; pts.push([Math.cos(a) * r * ring + Math.cos(b) * r * j, Math.sin(a) * r * ring + Math.sin(b) * r * j]); }
    pts.forEach(([x, y]) => rings.push(new THREE.TorusGeometry(r, 0.014, 4, 40).translate(x, y, 0))); rings.push(new THREE.TorusGeometry(r * 3, 0.02, 4, 80));
    add(mergeParts(rings), glow(0xd8f07a, 0.85), life); }
  // Regenbogen-Aura: Bögen wie Kopf und Schultern um das Päckchen
  const aura = new THREE.Group(); aura.position.set(0, 0, -1.1); g.add(aura);
  AURA.forEach((col, i) => { const k = 1 + i * 0.09; add(pipe([v3(-2.6 * k, FLOOR + 0.2, 0), v3(-2.4 * k, 0.4, 0), v3(-1.2 * k, 0.95, 0), v3(-0.75 * k, 1.9 * k - 0.2, 0), v3(0, 2.6 * k - 0.3, 0), v3(0.75 * k, 1.9 * k - 0.2, 0), v3(1.2 * k, 0.95, 0), v3(2.4 * k, 0.4, 0), v3(2.6 * k, FLOOR + 0.2, 0)], 0.035, 90), glow(col, 0.8), aura); });
  // Lichtfäden steigen aus dem Scheitel und fächern sich auf
  const threads = new THREE.Group(); threads.position.set(0, 1.9, -1.2); g.add(threads);
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / 5; add(pipe([v3(0, 0, 0), v3(s * 0.25, 0.7 + k * 0.3, 0), v3(s * (1 + k * 1.4), 1.3 + k * 0.2, -0.2), v3(s * (2.4 + k * 1.2), 0.9 + k * 0.9, -0.4)], 0.018 + (i % 3) * 0.008, 50), glow(0xffffff, 0.5), threads); }
  // Hände mit Sternblumen links und rechts, Wurzeln laufen ins Wasser
  const skin = thermalMaterial(uTime, { value: 0.1 }, 0.55), hands = [-1, 1].map((s) => { const h = softHand(skin, -s); h.g.scale.setScalar(0.5); h.g.position.set(s * 2.15, -1.0, 0.1); h.g.rotation.set(-1.1, s * 0.4, s * 0.3); h.bend(0.55); g.add(h.g); return h; });
  const petal = new THREE.SphereGeometry(1, 8, 5).scale(0.07, 0.26, 0.025).translate(0, 0.24, 0), blooms = [], stems = [];
  [-1, 1].forEach((s) => [[0.3, 1.2, 0.2], [0.75, 0.6, 0.05], [-0.15, 0.85, -0.25]].forEach(([dx, up, dz]) => {
    const base = v3(s * 2.15, -0.85, 0.15), top = v3(s * (2.15 + dx), -0.85 + up + 0.6, dz); stems.push(pipe([base, v3(s * 2.2, base.y + up * 0.5, 0.15), top], 0.022, 20));
    const f = new THREE.Group(); f.position.copy(top); f.rotation.x = 0.35; g.add(f); for (let k = 0; k < 6; k++) { const p = add(petal, glow(0xfff2b0), f); p.rotation.z = (k / 6) * Math.PI * 2; } add(new THREE.SphereGeometry(0.06, 8, 6), glow(0x5a2a10), f); blooms.push(f); }));
  add(mergeParts(stems), glow(0x3aa04a));
  add(mergeParts([-1, 1].map((s) => pipe([v3(s * 2.0, -1.1, 0.1), v3(s * 1.6, -1.45, 0.4), v3(s * 0.8, FLOOR + 0.05, 0.6), v3(0, FLOOR + 0.04, 0.3)], 0.02, 30))), glow(0x6a3a1a));
  // Blaue Lotusblüte im Kreis unter dem Päckchen
  const lotus = new THREE.Group(); lotus.position.set(0, FLOOR + 0.08, 0); g.add(lotus);
  [[10, 0.42, 0.9, 0.5], [8, 0.3, 0.75, 0.9]].forEach(([n, r, h, tilt]) => { for (let k = 0; k < n; k++) { const p = add(new THREE.SphereGeometry(1, 8, 6).scale(0.12, 0.3 * h, 0.05).translate(0, 0.22 * h, 0), glow(k % 2 ? 0x8ad8ff : 0xbfe8ff), lotus); p.position.set(Math.cos((k / n) * Math.PI * 2) * r * 0.5, 0, Math.sin((k / n) * Math.PI * 2) * r * 0.5); p.rotation.set(0, -(k / n) * Math.PI * 2 + Math.PI / 2, 0); p.rotateX(-tilt); } });
  add(new THREE.SphereGeometry(0.09, 8, 6).translate(0, 0.12, 0), glow(0xffe27a), lotus);
  add(new THREE.TorusGeometry(0.62, 0.02, 5, 48).translate(0, 0.45, -0.1), glow(0x5ad0d0, 0.8), lotus);
  // Lichtbahn vom Boden der Vorhalle bis unter die Lotusblüte, wie die Bahnen in der Vorhalle
  const path = add(new THREE.PlaneGeometry(0.22, 2.4).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.03, 1.3), new THREE.MeshBasicMaterial({ color: 0xffb0e0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  // Sterne vorn im Raum
  { const n = 160, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 8, FLOOR + Math.random() * 6, -4 + Math.random() * 5], i * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.04, transparent: true, opacity: 0.8, depthWrite: false }))); }
  return {
    g,
    /** open = beim Öffnen und danach: Sternenhimmel rundum */
    update(t, open = false) {
      uTime.value = t; around.visible = open; apse.visible = !open;
      beadMats.forEach((m, i) => { m.opacity = 0.6 + 0.4 * Math.sin(t * 1.5 - i * 0.6); });
      life.rotation.z = t * 0.06; aura.children.forEach((m, i) => { m.material.opacity = 0.55 + 0.35 * Math.sin(t * 1.4 - i * 0.5); });
      threads.children.forEach((m, i) => { m.rotation.z = Math.sin(t * 0.7 + i) * 0.06; });
      blooms.forEach((f, i) => { f.rotation.z = t * (i % 2 ? 0.4 : -0.4); f.position.y += Math.sin(t * 1.2 + i) * 0.0008; });
      path.material.opacity = 0.32 + 0.18 * Math.sin(t * 1.6); lotus.rotation.y = t * 0.15; pool.rotation.y = -t * 0.02; back.rotation.z = Math.sin(t * 0.1) * 0.03;
    },
  };
}
