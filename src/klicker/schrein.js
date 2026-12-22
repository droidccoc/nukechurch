// Schrein links vom Startplatz: Dort schwebt das tägliche Päckchen über einem Sockel, dahinter leuchtet eine Fensterrose in den Plakatfarben,
// Licht fällt schräg herab, zu beiden Seiten Säulen mit Perlen und Kerzen. Mitte wie beim Päckchen bei (0, 0, 0), man schaut aus +z darauf.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, v3 } from '../raum/formen.js';

const COLORS = [0x7fc6f0, 0xa4cf2f, 0xff7a2a, 0xe571c4, 0x6a5ae0];     // dieselben Farben, durch die das Päckchen schimmert

export function buildShrine() {
  const g = new THREE.Group(), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const lit = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: emissive ? color : 0x000000, emissiveIntensity: emissive });
  const bone = lit(0x8a7c90), gold = lit(0xe0b050, 0.3), stone = lit(0x3a2a58), floor = -2.05;

  // Rückwand mit spitzem Bogen und Fensterrose
  const wall = new THREE.Shape(); wall.moveTo(-4.2, floor); wall.lineTo(4.2, floor); wall.lineTo(4.2, 3.2); wall.quadraticCurveTo(4.2, 6.2, 0, 7.4); wall.quadraticCurveTo(-4.2, 6.2, -4.2, 3.2); wall.closePath();
  add(new THREE.ShapeGeometry(wall, 8).translate(0, 0, -4.2), lit(0x1c1030));
  const ROSE = { y: 2.9, r: 1.75, z: -4.1 }, panes = [];
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8 * (ring + 1); i++) {
    const n = 8 * (ring + 1), a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, r0 = ring * ROSE.r / 3, r1 = (ring + 1) * ROSE.r / 3;
    const geo = new THREE.RingGeometry(Math.max(0.02, r0), r1, 3, 1, a0, a1 - a0).translate(0, ROSE.y, ROSE.z);
    panes.push(add(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS[(i + ring * 2) % COLORS.length]).multiplyScalar(0.55), transparent: true, opacity: 0.85 })));
  }
  const lead = [new THREE.TorusGeometry(ROSE.r, 0.09, 6, 48), new THREE.TorusGeometry(ROSE.r * 2 / 3, 0.05, 6, 40), new THREE.TorusGeometry(ROSE.r / 3, 0.05, 6, 32)].map((q) => q.translate(0, ROSE.y, ROSE.z + 0.03));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, from = i % 3 ? ROSE.r / 3 : 0.1; lead.push(new THREE.BoxGeometry(0.04, ROSE.r - from, 0.04).translate(0, from + (ROSE.r - from) / 2, 0).rotateZ(a).translate(0, ROSE.y, ROSE.z + 0.03)); }
  add(mergeParts(lead), gold);

  // Licht fällt von der Rose auf das Päckchen
  const rays = [-0.5, 0, 0.5].map((x, i) => { const m = add(new THREE.CylinderGeometry(0.35, 1.1, 5.2, 10, 1, true).rotateX(0.55).translate(x * 0.8, 0.7, -1.9), new THREE.MeshBasicMaterial({ color: COLORS[i * 2 % COLORS.length], transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); return m; });

  // Sockel unter dem Päckchen: drei Stufen, Goldrand, oben eine leuchtende Scheibe
  add(mergeParts([new THREE.CylinderGeometry(1.55, 1.7, 0.3, 10).translate(0, floor + 0.15, 0), new THREE.CylinderGeometry(1.2, 1.3, 0.3, 10).translate(0, floor + 0.45, 0), new THREE.CylinderGeometry(0.85, 0.95, 0.35, 10).translate(0, floor + 0.78, 0)]), stone);
  add(mergeParts([0.3, 0.6, 0.95].map((y, i) => new THREE.TorusGeometry([1.66, 1.27, 0.92][i], 0.04, 5, 30).rotateX(Math.PI / 2).translate(0, floor + y, 0))), gold);
  const disc = add(new THREE.CircleGeometry(0.8, 24).rotateX(-Math.PI / 2).translate(0, floor + 0.97, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));

  // Säulen mit Perlen, wie an den Türen in der Kirche
  const beads = [];
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.22, 0.3, 7, 10).translate(s * 4, floor + 3.5, -3.2), bone);
    for (let k = 0; k < 12; k++) beads.push(new THREE.SphereGeometry(k % 4 === 2 ? 0.2 : 0.15, 9, 7).translate(s * 4, floor + 0.5 + k * 0.55, -2.9));
  }
  add(mergeParts(beads), lit(0x8fa8c8, 0.15));

  // Kerzen links und rechts vom Sockel, verschieden hoch
  const flames = [];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = s * (2.3 + (k % 2) * 0.4), z = -1.2 - Math.floor(k / 2) * 0.5, tall = 0.25 + ((k * 7 + (s > 0 ? 3 : 0)) % 5) * 0.1;
    add(new THREE.CylinderGeometry(0.08, 0.09, tall, 8).translate(x, floor + tall / 2, z), lit(0xcfc0b4));
    const f = add(new THREE.ConeGeometry(0.06, 0.2, 6).translate(0, 0.1, 0), new THREE.MeshBasicMaterial({ color: 0xffb040 })); f.position.set(x, floor + tall, z); flames.push(f);
  }

  return {
    g,
    update(t) {
      panes.forEach((m, i) => { m.material.opacity = 0.55 + 0.25 * Math.sin(t * 1.1 + i * 0.7); });
      rays.forEach((m, i) => { m.material.opacity = 0.05 + 0.04 * Math.sin(t * 0.8 + i * 2); });
      disc.material.opacity = 0.4 + 0.2 * Math.sin(t * 2);
      flames.forEach((f, i) => { f.scale.set(1, 1 + 0.25 * Math.sin(t * 13 + i * 2) + 0.1 * Math.sin(t * 31 + i), 1); });
    },
  };
}
