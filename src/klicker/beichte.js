// Beichtstuhl links vom Startplatz: Dort sitzt Schwester Hesper und sagt die täglichen Quests an. Er steht im vorderen Bild wie das Päckchen,
// seine Mitte liegt bei (0, 0, 0), man schaut aus +z darauf. Harte PS2-Flächen, Rahmen aus Knochen und Gold wie die Türen in der Kirche.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, v3 } from '../raum/formen.js';
import { thermalMaterial } from './heiliger.js';

const NUN = 0.95;     // Größe der Schwester: etwas kleiner als der Beichtstuhl, das Buch vor ihr wirkt dadurch groß
const BOOTH = { w: 3.3, h: 4.7, back: -1.15, front: 0.95, floor: -2.1 };     // Breite, Höhe, Rückwand, Vorderkante, Boden
const { lerp } = THREE.MathUtils;

export function buildConfessor() {
  const g = new THREE.Group(), uTime = { value: 0 }, uHot = { value: 0.15 }, { w, h, back, front, floor } = BOOTH, top = floor + h;
  const lit = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: emissive ? color : 0x000000, emissiveIntensity: emissive });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const bone = lit(0xd9c8bd), gold = lit(0xe0b050, 0.25), wood = lit(0x2a1838), dark = glow(0x0b0612);

  // Gehäuse: Rückwand, Seiten, Boden und Giebel
  add(g, new THREE.BoxGeometry(w, h, 0.12).translate(0, floor + h / 2, back), wood);
  [-1, 1].forEach((s) => add(g, new THREE.BoxGeometry(0.14, h, front - back).translate(s * w / 2, floor + h / 2, (front + back) / 2), wood));
  add(g, new THREE.BoxGeometry(w, 0.12, front - back).translate(0, floor + 0.06, (front + back) / 2), lit(0x1a0f26));
  const roof = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.25, 0), new THREE.Vector2(0, 0.95), new THREE.Vector2(w / 2 + 0.25, 0)]);
  add(g, new THREE.ExtrudeGeometry(roof, { depth: front - back + 0.2, bevelEnabled: false }).translate(0, top, back - 0.1), wood);
  add(g, mergeParts([new THREE.BoxGeometry(0.07, 0.62, 0.07).translate(0, top + 1.25, front + 0.1), new THREE.BoxGeometry(0.36, 0.07, 0.07).translate(0, top + 1.36, front + 0.1)]), gold);   // Kreuz auf dem Giebel

  // Gitterfenster hinter dem Kopf, dahinter glimmt es violett
  const pane = add(g, new THREE.PlaneGeometry(1.9, 2.1).translate(0, 0.45, back + 0.08), glow(0x6a2a8a));
  const bars = [];
  for (let i = -4; i <= 4; i++) bars.push(new THREE.BoxGeometry(0.035, 2.1, 0.04).translate(i * 0.22, 0.45, back + 0.12), new THREE.BoxGeometry(1.9, 0.035, 0.04).translate(0, 0.45 + i * 0.24, back + 0.12));
  bars.push(new THREE.TorusGeometry(0.98, 0.05, 6, 24, Math.PI).translate(0, 1.5, back + 0.13));
  add(g, mergeParts(bars), gold);

  // Vorderer Bogen aus Knochen mit Perlen an den Pfosten, wie an den Türen
  const arch = new THREE.CatmullRomCurve3([v3(-w / 2 + 0.1, floor, front), v3(-w / 2 + 0.1, top - 1.2, front), v3(-w / 2 + 0.6, top - 0.35, front), v3(0, top - 0.05, front), v3(w / 2 - 0.6, top - 0.35, front), v3(w / 2 - 0.1, top - 1.2, front), v3(w / 2 - 0.1, floor, front)]);
  add(g, new THREE.TubeGeometry(arch, 60, 0.11, 7, false), bone);
  const pearls = []; for (const s of [-1, 1]) for (let k = 0; k < 9; k++) pearls.push(new THREE.SphereGeometry(k % 4 === 2 ? 0.12 : 0.085, 8, 6).translate(s * (w / 2 - 0.1), floor + 0.35 + k * 0.38, front + 0.1));
  add(g, mergeParts(pearls), lit(0xbfd8f0, 0.2));

  // Vorhang links und rechts, zur Seite gerafft
  const curtain = (s) => { const geo = new THREE.PlaneGeometry(0.62, h - 0.5, 12, 10), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = (y / (h - 0.5)) + 0.5, pull = (1 - Math.abs(u - 0.38) * 1.4) * 0.35; p.setXYZ(i, s * (w / 2 - 0.42) + x * (1 - Math.max(0, pull)) + s * Math.max(0, pull) * 0.3, y + floor + (h - 0.5) / 2 + 0.05, front - 0.12 + Math.sin(x * 14) * 0.07); }
    geo.computeVertexNormals(); return geo; };
  [-1, 1].forEach((s) => add(g, curtain(s), new THREE.MeshLambertMaterial({ color: 0x7a1838, flatShading: true, side: THREE.DoubleSide })));

  // Kerzen vorne auf der Brüstung
  const flames = [-1, 1].map((s) => { const c = new THREE.Group(); c.position.set(s * 1.15, floor + 0.12, front - 0.25); g.add(c);
    add(c, new THREE.CylinderGeometry(0.08, 0.09, 0.85, 8).translate(0, 0.42, 0), lit(0xf0e6da)); return add(c, new THREE.ConeGeometry(0.06, 0.2, 6).translate(0, 0.1, 0), glow(0xffb040)); });
  flames.forEach((f) => { f.position.y = 0.88; });

  // Schwester Hesper: Kutte, Kapuze ohne Gesicht, zwei glühende Augen, in den Händen die Rolle mit den Quests
  const nun = new THREE.Group(); nun.position.set(0, -1.98 * (1 - NUN), -0.15); nun.scale.setScalar(NUN); g.add(nun);
  const robe = new THREE.LatheGeometry([[0, floor + 0.12], [0.82, floor + 0.12], [0.74, -1.4], [0.58, -0.6], [0.5, -0.05], [0.4, 0.3], [0.16, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  add(nun, robe, lit(0x4a3480));
  add(nun, mergeParts([new THREE.TorusGeometry(0.54, 0.035, 5, 20).rotateX(Math.PI / 2).translate(0, -0.25, 0), new THREE.TorusGeometry(0.8, 0.04, 5, 24).rotateX(Math.PI / 2).translate(0, floor + 0.2, 0), ...[0, 1, 2, 3, 4, 5].map((k) => new THREE.SphereGeometry(0.035, 6, 4).translate(0.22 + Math.sin(k * 0.5) * 0.04, -0.35 - k * 0.12, 0.6 - k * 0.012)), new THREE.BoxGeometry(0.03, 0.14, 0.02).translate(0.24, -1.1, 0.59), new THREE.BoxGeometry(0.09, 0.03, 0.02).translate(0.24, -1.08, 0.59)]), gold);       // Gürtel, Saum und Rosenkranz
  add(nun, new THREE.CylinderGeometry(0.2, 0.44, 1.9, 8, 1, true).translate(0, -0.95, 0.3).scale(1, 1, 0.6), lit(0xe8e0ee));          // weißes Skapulier vorne
  const head = new THREE.Group(); head.position.set(0, 0.78, 0.05); nun.add(head);
  add(head, new THREE.SphereGeometry(0.44, 12, 9, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0, Math.PI * 0.68).scale(1, 1.2, 1), new THREE.MeshLambertMaterial({ color: 0x3a2668, flatShading: true, side: THREE.DoubleSide }));
  add(head, new THREE.SphereGeometry(0.3, 10, 8).scale(0.9, 1.15, 0.7).translate(0, -0.06, 0.05), dark);
  add(head, new THREE.TorusGeometry(0.33, 0.05, 6, 16, Math.PI * 1.1).rotateZ(-Math.PI * 0.05).translate(0, -0.02, 0.2), lit(0xe8e0ee));         // weißer Rand der Haube
  const eyeMat = glow(0xffcf6a), eyes = [-1, 1].map((s) => add(head, new THREE.SphereGeometry(0.045, 8, 6).scale(1.5, 1, 0.6).translate(s * 0.1, 0.02, 0.27), eyeMat));
  // Sie hält das Quest-Buch offen vor sich, die Seiten liegen leer da: Den Text legt main.js als HTML genau darauf (wie beim Buch in der Krypta)
  const skin = thermalMaterial(uTime, uHot, 0.3), book = new THREE.Group(); book.position.set(0, 0.12, 0.55); book.rotation.x = -0.22; g.add(book); book.updateMatrixWorld();
  const PAGE = { w: 1.19, h: 0.82 };
  add(book, new THREE.BoxGeometry(PAGE.w + 0.1, PAGE.h + 0.09, 0.05).translate(0, 0, -0.035), lit(0x5a1428));
  add(book, mergeParts([-1, 1].flatMap((sx) => [-1, 1].map((sy) => new THREE.BoxGeometry(0.1, 0.1, 0.06).translate(sx * (PAGE.w / 2 + 0.01), sy * (PAGE.h / 2 + 0.01), -0.03)))), gold);
  add(book, mergeParts([-1, 1].map((sx) => new THREE.BoxGeometry(PAGE.w / 2, PAGE.h, 0.03).translate(sx * PAGE.w / 4, 0, 0))), lit(0xf2e2bc));
  add(book, new THREE.BoxGeometry(0.035, 0.3, 0.01).translate(0.12, -PAGE.h / 2 - 0.13, 0.01), glow(0xa0203a));              // Lesezeichen hängt unten heraus
  [-1, 1].forEach((sx) => {
    add(book, new THREE.SphereGeometry(0.1, 9, 7).scale(1.05, 1.25, 0.8).translate(sx * (PAGE.w / 2 + 0.08), -0.16, 0.03), skin);
    const from = v3(sx * 0.42 * NUN, -1.98 * (1 - NUN) + 0.3 * NUN, -0.15 + 0.05 * NUN), to = book.localToWorld(v3(sx * (PAGE.w / 2 + 0.1), -0.13, -0.02)), d = to.clone().sub(from);       // Ärmel von der Schulter zur Hand
    const sleeve = add(g, new THREE.CylinderGeometry(0.14, 0.09, d.length(), 9, 1, true), lit(0x4a3480)); sleeve.position.copy(from).addScaledVector(d, 0.5); sleeve.quaternion.setFromUnitVectors(v3(0, -1, 0), d.normalize()); sleeve.material.side = THREE.DoubleSide;
  });
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => v3(x * PAGE.w / 2, y * PAGE.h / 2, 0.016));

  return {
    g,
    /** Die vier Ecken der offenen Doppelseite in Weltkoordinaten: oben links, oben rechts, unten rechts, unten links */
    corners: () => corners.map((c) => book.localToWorld(c.clone())),
    /** near = 1, wenn man vor ihr steht: Dann nickt sie und die Augen leuchten heller */
    update(t, near = 0) {
      uTime.value = t;
      nun.rotation.z = Math.sin(t * 0.6) * 0.02; head.rotation.x = 0.12 + Math.sin(t * 2.6) * 0.05 * near; head.rotation.y = Math.sin(t * 0.4) * 0.12;
      const shut = Math.sin(t * 0.9) > 0.985; eyes.forEach((e) => { e.scale.y = shut ? 0.15 : 1; }); eyeMat.color.setRGB(1, lerp(0.62, 0.86, near), lerp(0.25, 0.5, near));
      pane.material.color.setRGB(0.36 + 0.08 * Math.sin(t * 1.3), 0.14, 0.5 + 0.08 * Math.sin(t * 1.3));
      flames.forEach((f, i) => { f.scale.set(1, 1 + 0.25 * Math.sin(t * 13 + i * 2) + 0.1 * Math.sin(t * 31 + i), 1); });
    },
  };
}
