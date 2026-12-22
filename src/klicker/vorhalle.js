// Runde Vorhalle um den Startplatz: vier Bögen führen in den Gang (vorn), zu den Quests (links), zum Tor (hinten) und zum Päckchen (rechts).
// Dazwischen gebogene Wandstücke mit leuchtenden Nischen, Perlensäulen wie an den Türen, oben ein Ring mit Rippen zu einem Lichtauge,
// am Boden ein Kaleidoskop mit Lichtbahnen zu den Bögen. Gebaut in den Maßen der Kirche: Mitte ist der Startplatz, -z ist der Gang.
import * as THREE from '../raum/three-raum.js';
import { graded, lancetPath, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { veil } from '../raum/muster.js';
import { makeCanvas, toTex } from '../raum/formen.js';
import { AURA, flowerOfLife } from './mandala.js';

export const HALL = { r: 3.5, open: [Math.PI / 6, 0.72, Math.PI / 6, 0.72],     // halbe Breite der Bögen als Winkel: Gang, Päckchen, Tor, Quests. Seitlich ohne Bogen, dafür weiter
  spring: 3.3, apex: 4.6, ring: 4.9, top: 7.6 };    // Halbmesser, halbe Breite eines Bogens als Winkel, Höhen über dem Boden
const at = (a, r, y) => v3(Math.sin(a) * r, y, -Math.cos(a) * r);                                     // a = 0 zeigt in den Gang, PI / 2 zum Päckchen

export function buildHall(shared) {
  const g = new THREE.Group(), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; }, metal = {}, put = (n, ...q) => (metal[n] ||= []).push(...q);
  const { r, open, spring, apex, ring, top } = HALL, bone = new THREE.MeshLambertMaterial({ color: 0x6e6280, flatShading: true });
  const walls = [], niches = [];
  for (let k = 0; k < 4; k++) {
    const a0 = k * Math.PI / 2 + open[k], a1 = (k + 1) * Math.PI / 2 - open[(k + 1) % 4], mid = (a0 + a1) / 2;
    // gebogenes Wandstück vom Boden bis zum Ring, innen eine Spitzbogennische mit Farbschleier
    walls.push(new THREE.CylinderGeometry(r + 0.05, r + 0.05, ring, 10, 1, true, Math.PI - a1, a1 - a0).translate(0, ring / 2, 0));
    const n = new THREE.ShapeGeometry(lancetPath(0.78, 2.4), 6); n.translate(0, 0.7, 0); n.rotateY(-mid); n.translate(...at(mid, r - 0.02, 0).toArray()); if (k === 0 || k === 3) niches.push(n);      // neben dem Tor bleibt die Wand frei
    if (k === 1 || k === 2) continue;
    put('gold', pipe(lancetPath(0.9, 2.55).getPoints().map((q) => v3(q.x, q.y + 0.62, 0)), 0.05, 40).rotateY(-mid).translate(...at(mid, r - 0.06, 0).toArray()));
    put('steel', new THREE.CylinderGeometry(0.1, 0.16, 0.35, 8).translate(...at(mid, r - 0.25, 0.45).toArray()));
  }
  add(mergeParts(walls, 3.4), graded(new THREE.MeshStandardMaterial({ ...shared.wallTex, side: THREE.DoubleSide }), 'y', [[-1.7, '#1a1238'], [0.2, '#3a2f8a'], [2.2, '#7a4ab0'], [3.2, '#c8627a']]));
  const glowTex = veil(64, 128, [[0, '#120a2a'], [0.25, '#3a6aff'], [0.45, '#2ac8e0'], [0.62, '#4ad04a'], [0.78, '#ffd23a'], [0.9, '#ff8a2a'], [1, '#fff6e0']], 2.2), nicheMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xb0a0c8, side: THREE.DoubleSide });
  niches.forEach((n) => { const uv = n.attributes.uv, p = n.attributes.position; n.computeBoundingBox(); const b = n.boundingBox; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); });
  add(mergeParts(niches), nicheMat);
  // Säulen an jedem Bogen, Perlen davor, Bögen darüber, Ring und Rippen zum Lichtauge
  for (const k of [0, 2]) for (const s of [-1, 1]) {
    const a = k * Math.PI / 2 + s * open[k];
    add(new THREE.CylinderGeometry(0.15, 0.2, spring, 10).translate(...at(a, r, spring / 2).toArray()), bone);
    for (let i = 0; i < 7; i++) put('pearl', new THREE.SphereGeometry(i % 3 === 1 ? 0.11 : 0.08, 10, 7).translate(...at(a, r - 0.2, 0.4 + i * 0.45).toArray()));
    put('gold', new THREE.TorusGeometry(0.28, 0.06, 6, 16).rotateX(Math.PI / 2).translate(...at(a, r, spring).toArray()));
  }
  for (const k of [0, 2]) { const c = k * Math.PI / 2; put('pearl', pipe([-1, -0.5, 0, 0.5, 1].map((u) => at(c + u * open[k], r, spring + (apex - spring) * Math.sqrt(1 - u * u))), 0.13, 30)); }
  put('chrome', new THREE.TorusGeometry(r, 0.11, 8, 64).rotateX(Math.PI / 2).translate(0, ring, 0));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; put('oil', pipe([at(a, r, ring), at(a, r * 0.75, ring + 1.5), at(a, r * 0.32, top - 0.25), at(a, 0.62, top)], 0.09, 24)); }
  put('gold', new THREE.TorusGeometry(0.62, 0.08, 8, 30).rotateX(Math.PI / 2).translate(0, top, 0));
  const eye = add(new THREE.CircleGeometry(0.56, 24).rotateX(Math.PI / 2).translate(0, top + 0.02, 0), new THREE.MeshBasicMaterial({ color: 0xffd8a0 }));
  // Boden: Kaleidoskop mit Goldringen, Lichtbahnen zu den vier Bögen
  // Boden wie die beiden Räume daneben: Blume des Lebens in der Mitte, Regenbogenringe am Rand, Sterne im dunklen Violett
  const floorTex = (() => { const S = 512, [c, q] = makeCanvas(S, S), m = S / 2, gr = q.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, '#3a2a7a'); gr.addColorStop(0.7, '#160c36'); gr.addColorStop(1, '#0a0620'); q.fillStyle = gr; q.fillRect(0, 0, S, S);
    for (let i = 0; i < 120; i++) { q.fillStyle = `rgba(255,255,255,${Math.random() * 0.6})`; q.fillRect(Math.random() * S, Math.random() * S, 1.5, 1.5); }
    AURA.forEach((col, i) => { q.strokeStyle = col; q.lineWidth = 5; q.beginPath(); q.arc(m, m, m - 8 - i * 6, 0, Math.PI * 2); q.stroke(); });
    flowerOfLife(q, m, m, 46, 'rgba(220,240,120,.75)', 2.5); return toTex(c); })();
  const disc = add(new THREE.CircleGeometry(r - 0.2, 56).rotateX(-Math.PI / 2).translate(0, 0.012, 0), new THREE.MeshBasicMaterial({ map: floorTex, color: 0x8a80b0 }));
  put('gold', ...[1.1, 2.1, r - 0.22].map((q) => new THREE.TorusGeometry(q, 0.035, 5, 64).rotateX(Math.PI / 2).translate(0, 0.03, 0)));
  const paths = add(mergeParts([0, 1, 2, 3].map((k) => new THREE.PlaneGeometry(0.22, r - 1.2).rotateX(-Math.PI / 2).translate(0, 0.025, -(r + 1.2) / 2).rotateY(-k * Math.PI / 2))), new THREE.MeshBasicMaterial({ color: 0xffb0e0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  Object.entries(metal).forEach(([n, list]) => add(mergeParts(list), shine(n)));
  return {
    g,
    update(t) {
      disc.rotation.y = t * 0.03; paths.material.opacity = 0.32 + 0.18 * Math.sin(t * 1.6);
      eye.material.color.setHSL(0.08 + 0.04 * Math.sin(t * 0.3), 0.9, 0.75 + 0.1 * Math.sin(t * 1.2)); nicheMat.color.setScalar(0.65 + 0.15 * Math.sin(t * 0.9));
    },
  };
}
