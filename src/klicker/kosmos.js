// Kosmos links vom Startplatz, beim täglichen Päckchen (nach einem Bild des Nutzers): eine Blase aus Sternennebel, am Boden eine große
// Tierkreis-Scheibe mit Regenbogenringen, darüber eine schräge zweite Scheibe. Dazwischen eine Sanduhr aus Lichtkegeln, in deren Taille
// das Päckchen schwebt, Pfeile kreisen zwischen oben und unten. Spiegel: Spiegelscherben, Spiegeltafeln und ein Spiegelring.
// Mitte = Platz des Päckchens bei (0, 0, 0), man schaut aus +z darauf. Alles nur Darstellung, harte PS2-Flächen.
import * as THREE from '../raum/three-raum.js';
import { makeCanvas, mergeParts, pipe, shine, toTex, v3 } from '../raum/formen.js';
import { noise } from '../grafik/feld.js';

const FLOOR = -1.7, BUBBLE = 4.6;
const PASTEL = ['#f3e36a', '#8fd37a', '#8ec8f0', '#f08aa0', '#f3e36a', '#b09af0', '#8ec8f0', '#f08aa0', '#8fd37a', '#f3e36a', '#f0a86a', '#8ec8f0'];

/** Sternennebel rundum: links rot und orange, rechts blau und violett, dazu Sterne */
function nebula() {
  const W = 512, H = 256, [c, g] = makeCanvas(W, H), im = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, n = noise(u * 7, v * 5 + noise(u * 3, v * 3) * 2), m = noise(u * 13 + 5, v * 9), warm = Math.max(0, Math.sin(u * Math.PI * 2)) * n, cold = Math.max(0, -Math.sin(u * Math.PI * 2 + 0.6)) * m;
    const o = (y * W + x) * 4; im.data[o] = 12 + warm * 210 + cold * 40; im.data[o + 1] = 8 + warm * 90 + cold * 50; im.data[o + 2] = 30 + warm * 30 + cold * 190; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 520; i++) { const r = Math.random() < 0.06 ? 1.6 : 0.7; g.fillStyle = `rgba(255,${230 + Math.random() * 25 | 0},${210 + Math.random() * 45 | 0},${0.5 + Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, r, 0, Math.PI * 2); g.fill(); }
  return toTex(c);
}
/** Tierkreis-Scheibe: außen Regenbogenringe, dann helle Scheibe mit zwölf bunten Feldern, Linien und Strichen, innen ein bunter Kern */
function zodiac() {
  const S = 1024, [c, g] = makeCanvas(S, S), m = S / 2, ring = (r0, r1, col) => { g.beginPath(); g.arc(m, m, r1 * m, 0, Math.PI * 2); g.arc(m, m, r0 * m, 0, Math.PI * 2, true); g.fillStyle = col; g.fill(); };
  ['#ff3a6a', '#ff8a2a', '#ffd23a', '#5ad04a', '#3ab0ff', '#7a5aff', '#e24ad0'].forEach((col, i) => ring(0.86 + i * 0.02, 0.88 + i * 0.02, col));
  ring(0.55, 0.86, '#eef2fa');
  for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(m, m, 0.84 * m, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2); g.arc(m, m, 0.74 * m, ((i + 1) / 12) * Math.PI * 2, (i / 12) * Math.PI * 2, true); g.fillStyle = PASTEL[i]; g.fill(); }
  g.strokeStyle = '#3a4a7a'; g.lineWidth = 2; [0.55, 0.62, 0.74, 0.84, 0.86].forEach((r) => { g.beginPath(); g.arc(m, m, r * m, 0, Math.PI * 2); g.stroke(); });
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r0 = i % 6 ? 0.6 : 0.55; g.beginPath(); g.moveTo(m + Math.cos(a) * r0 * m, m + Math.sin(a) * r0 * m); g.lineTo(m + Math.cos(a) * 0.62 * m, m + Math.sin(a) * 0.62 * m); g.stroke(); }
  g.strokeStyle = '#c04ad0'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a) * 0.84 * m, m + Math.sin(a) * 0.84 * m); g.stroke(); }
  ['#1a0a3a', '#3a2a9a', '#3ab0ff', '#5ad04a', '#ffd23a', '#ff8a2a', '#ff3a6a', '#fff4d0'].forEach((col, i) => ring(0, 0.3 - i * 0.034, col));
  return toTex(c);
}
/** Obere Scheibe: violett mit gelben und hellblauen Feldern, feine Kreise */
function upper() {
  const S = 512, [c, g] = makeCanvas(S, S), m = S / 2; g.fillStyle = '#3a2a8a'; g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();
  [['#ffe24a', 0], ['#bfe6ff', Math.PI]].forEach(([col, a]) => { g.fillStyle = col; g.beginPath(); g.moveTo(m, m); g.arc(m, m, m, a - 0.35, a + 0.35); g.fill(); });
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; [0.35, 0.55, 0.72, 0.9].forEach((r) => { g.beginPath(); g.arc(m, m, r * m, 0, Math.PI * 2); g.stroke(); });
  const sun = g.createRadialGradient(m, m, 0, m, m, 0.16 * m); sun.addColorStop(0, '#fff6c0'); sun.addColorStop(0.5, '#ff9a2a'); sun.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = sun; g.beginPath(); g.arc(m, m, 0.16 * m, 0, Math.PI * 2); g.fill();
  return toTex(c);
}

export function buildCosmos() {
  const g = new THREE.Group(), add = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const veil = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
  const sky = add(new THREE.SphereGeometry(BUBBLE, 48, 24), new THREE.MeshBasicMaterial({ map: nebula(), side: THREE.BackSide }));
  const floor = add(new THREE.CircleGeometry(4.2, 72).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.01, 0), new THREE.MeshBasicMaterial({ map: zodiac(), color: 0xd8d0e8 }));
  const top = new THREE.Group(); top.position.set(0, 3.2, -0.6); top.rotation.set(0.42, 0, 0.12); g.add(top);
  const disc = add(new THREE.CircleGeometry(2.6, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: upper(), transparent: true, opacity: 0.92, side: THREE.DoubleSide }), top);
  add(new THREE.TorusGeometry(2.62, 0.04, 6, 64).rotateX(Math.PI / 2), shine('chrome'), top);
  // Sanduhr: drei blaue Kegel hängen von oben, drei rosa Kegel stehen unten, die Spitzen treffen sich am Päckchen
  const cones = [[2.1, 0.32], [1.5, 0.22], [0.9, 0.16]].flatMap(([r, o], i) => [
    add(new THREE.ConeGeometry(r, 3.1 - i * 0.3, 40, 1, true).rotateX(Math.PI).translate(0, 0.85 + (3.1 - i * 0.3) / 2, 0), veil(0x7ac8ff, o)),
    add(new THREE.ConeGeometry(r * 0.8, 2.5 - i * 0.25, 40, 1, true).translate(0, -0.85 - (2.5 - i * 0.25) / 2, 0), veil(0xff9ab8, o)),
  ]);
  add(mergeParts([[2.1, 3.95], [1.5, 3.65], [0.9, 3.35], [1.68, -3.35], [1.2, -3.1], [0.72, -2.85]].map(([r, y]) => new THREE.TorusGeometry(r, 0.018, 4, 48).rotateX(Math.PI / 2).translate(0, y, 0))), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  // Pfeile: kreisen in Bögen zwischen oben und unten, blau, gelb und rot
  const arrows = new THREE.Group(); g.add(arrows);
  [['#3ab0ff', 2.3, 3.4], ['#ffc22a', 2.7, 3.9], ['#ff4a3a', 2.1, 3.6], ['#3ab0ff', 2.9, 4.1]].forEach(([col, r, a0], i) => {
    const pts = Array.from({ length: 24 }, (_, k) => { const u = k / 23, a = a0 + u * 1.9, y = (i % 2 ? 1 : -1) * (1.8 - u * 3.4); return v3(Math.cos(a) * r * (1 + 0.15 * Math.sin(u * Math.PI)), y, Math.sin(a) * r * 0.7 - 0.6); });      // nur hinter dem Päckchen, damit nichts davor kreuzt
    const mat = new THREE.MeshBasicMaterial({ color: col }); add(pipe(pts, 0.025, 60), mat, arrows);
    const tip = add(new THREE.ConeGeometry(0.1, 0.26, 8), mat, arrows), d = pts[23].clone().sub(pts[22]).normalize(); tip.position.copy(pts[23]); tip.quaternion.setFromUnitVectors(v3(0, 1, 0), d);
  });
  // Spiegel: Spiegelring um die Taille, Spiegelscherben kreisen, Spiegeltafeln hinten auf dem Rand der Scheibe
  const mirror = shine('chrome'), halo = add(new THREE.TorusGeometry(1.7, 0.05, 8, 60).rotateX(Math.PI / 2).translate(0, -1.15, 0), mirror);
  const shards = Array.from({ length: 9 }, (_, i) => { const m = add(i % 3 ? new THREE.OctahedronGeometry(0.16 + (i % 4) * 0.05) : new THREE.TetrahedronGeometry(0.26), mirror); m.userData = { r: 2.4 + (i % 3) * 0.55, a: i * 0.7, y: -0.9 + (i % 5) * 0.75, s: 0.15 + (i % 4) * 0.06 }; return m; });
  const glass = shine('chrome'); glass.color.setRGB(0.42, 0.4, 0.62);         // Spiegeltafeln dunkler, sonst blenden sie
  const panels = Array.from({ length: 5 }, (_, i) => { const a = Math.PI * (0.62 + i * 0.19), m = add(new THREE.BoxGeometry(0.6, 1.9, 0.04), glass); m.position.set(Math.cos(a) * 3.7, FLOOR + 1.2, Math.sin(a) * 3.7 - 0.4); m.lookAt(0, FLOOR + 1.2, 0); m.rotation.z = (i - 2) * 0.05; return m; });
  // ein beringter Planet im Nebel
  const planet = new THREE.Group(); planet.position.set(2.7, 2.2, -3.2); planet.scale.setScalar(0.8); g.add(planet);
  add(new THREE.SphereGeometry(0.75, 20, 14), new THREE.MeshLambertMaterial({ color: 0x4a62b0, flatShading: true, emissive: 0x1a1240 }), planet);
  add(new THREE.RingGeometry(0.95, 1.35, 40).rotateX(-Math.PI / 2 + 0.35), veil(0xffd8a0, 0.55), planet);
  return {
    g,
    update(t) {
      sky.rotation.y = t * 0.01; floor.rotation.y = -t * 0.02; disc.rotation.y = t * 0.05; arrows.rotation.y = Math.sin(t * 0.3) * 0.35; halo.rotation.y = t * 0.3; planet.rotation.y = t * 0.15;
      cones.forEach((m, i) => { m.rotation.y = t * (i % 2 ? -0.2 : 0.2); m.material.opacity = (i < 2 ? 0.3 : i < 4 ? 0.22 : 0.16) * (0.8 + 0.2 * Math.sin(t * 1.3 + i)); });
      shards.forEach((m) => { const { r, a, y, s } = m.userData, q = a + t * s; m.position.set(Math.cos(q) * r, y + Math.sin(t * 0.8 + a) * 0.2, Math.min(0.2, Math.sin(q) * r * 0.8 - 0.4)); m.rotation.set(t * 0.7 + a, t * 0.9, 0); });
      panels.forEach((m, i) => { m.position.y = FLOOR + 1.2 + Math.sin(t * 0.6 + i) * 0.12; });
    },
  };
}
