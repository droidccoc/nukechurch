// Kleine Kammer im Stil der Räume hinter den Türen (raeume.js): Spitzbogen-Querschnitt, Wände mit Farbverlauf und Relief, Rippen aus Ölrohr,
// Perlensäulen, hinten ein drehendes Kaleidoskop mit Perlenkranz, vorn ein offenes Portal aus Knochen wie an den Türen der Kirche.
// Die Kammer ist vorn offen, man schaut aus +z hinein. Benutzt vom Platz des Päckchens (links) und von Schwester Hesper (rechts).
import * as THREE from '../raum/three-raum.js';
import { graded, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { kaleidoscope } from '../raum/muster.js';

/** look = { walls: [[Höhe über dem Boden, Farbe]], floor: Farbe, veil: Farbverlauf des Kaleidoskops, glow: Farbe der Bodenringe }
    y = Boden, w = halbe Breite, h = Wandhöhe bis zum Bogen, front/back = z der Öffnung und der Stirnwand, disc = [y, Radius] des Kaleidoskops */
export function buildChamber(shared, look, { y, w, h, front, back, disc }) {
  const g = new THREE.Group(), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; }, metal = {}, put = (n, ...q) => (metal[n] ||= []).push(...q);
  const peak = h + w * 0.75, profile = [[-w, 0], [-w, h], [-w * 0.62, h + w * 0.45], [0, peak], [w * 0.62, h + w * 0.45], [w, h], [w, 0]], len = front - back, mid = (front + back) / 2;
  const shell = profile.slice(1).map(([x1, y1], i) => { const [x0, y0] = profile[i], l = Math.hypot(x1 - x0, y1 - y0); return new THREE.PlaneGeometry(l, len).rotateX(Math.PI / 2).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, y + (y0 + y1) / 2, mid); });
  const wall = new THREE.Shape(); profile.forEach(([x, q], i) => wall[i ? 'lineTo' : 'moveTo'](x, q)); wall.closePath(); shell.push(new THREE.ShapeGeometry(wall).translate(0, y, back));
  add(mergeParts(shell, 3.4), graded(new THREE.MeshStandardMaterial({ ...shared.wallTex, side: THREE.DoubleSide }), 'y', look.walls.map(([q, c]) => [y + q, c])));
  add(mergeParts([new THREE.PlaneGeometry(2 * w, len).rotateX(-Math.PI / 2).translate(0, y, mid)], 3.6), new THREE.MeshStandardMaterial({ ...shared.floorTex, color: look.floor }));
  // Rippen aus Rohr entlang des Querschnitts, vorn das Portal aus Knochen mit Perlen
  [0.25, 0.5, 0.75].forEach((k) => { const z = front - len * k; put('oil', pipe(profile.map(([x, q]) => v3(x * 0.98, y + q, z)), 0.1, 40)); });
  put('pearl', pipe(profile.map(([x, q]) => v3(x * 0.96, y + q, front)), 0.16, 60));
  for (const s of [-1, 1]) for (let k = 0; k < Math.ceil(h / 0.5); k++) put(k % 4 === 2 ? 'orb' : 'pearl', new THREE.SphereGeometry(k % 4 === 2 ? 0.2 : 0.14, 10, 7).translate(s * (w - 0.3), y + 0.35 + k * 0.5, front - 0.5));
  // Stirnwand: Kaleidoskop mit Perlenkranz und Chromring
  const tex = kaleidoscope(200, look.veil, look.seed || 2.3), disk = add(new THREE.CircleGeometry(disc[1], 48), new THREE.MeshBasicMaterial({ map: tex, color: 0xb0a8c0 })); disk.position.set(0, disc[0], back + 0.12);
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; put(i % 2 ? 'pearl' : 'orb', new THREE.SphereGeometry(0.11 + (i % 2) * 0.05, 10, 7).translate(Math.cos(a) * (disc[1] + 0.1), disc[0] + Math.sin(a) * (disc[1] + 0.1), back + 0.2)); }
  put('chrome', new THREE.TorusGeometry(disc[1] + 0.28, 0.06, 8, 60).translate(0, disc[0], back + 0.18));
  // Leuchtende Ringe im Boden, wie unter den Klickzielen der Räume
  const rings = add(mergeParts([1.3, 2, 2.7].map((r) => new THREE.TorusGeometry(r, 0.018, 4, 54).rotateX(Math.PI / 2).translate(0, y + 0.02, mid + len * 0.12))), new THREE.MeshBasicMaterial({ color: look.glow }));
  Object.entries(metal).forEach(([n, list]) => add(mergeParts(list), shine(n)));
  return {
    g,
    update(t) { disk.rotation.z = -t * 0.05; rings.material.color.set(look.glow).multiplyScalar(0.6 + 0.3 * Math.sin(t * 1.4)); },
  };
}
