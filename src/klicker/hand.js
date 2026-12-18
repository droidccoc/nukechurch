// Eine Hand aus Porzellan und Chrom steigt aus dem Boden, winkt mit den Fingern und hält ein Licht hin.
// Nimmt man es an, schließt sie sich darum. Lässt man sie warten, ballt sie sich zur Faust und sinkt zurück.
import * as THREE from '../raum/three-raum.js';
import { eyeball, glowPoints, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { makeSaint } from './heiliger.js';

/* ============ HIER STELLST DU DIE HAND EIN ============ */
const HAND = { stay: 6.5, size: 1.3, rise: 0.9 };          // Sekunden, die sie wartet, Größe in Metern, Sekunden zum Aufsteigen
/* ====================================================== */
const { clamp, lerp, smoothstep } = THREE.MathUtils;
/** Die Hand selbst: breite, flache Handfläche, schlanke Finger mit goldenen Gelenken und spitzen Krallen, dunkler Panzerhandschuh am Arm.
    arm = Gruppe, skins = Teile aus Haut, curl(fist, extra) beugt die Finger (0 = offen, 1 = Faust). Benutzen auch der Altar (altar.js) und der Neustart (laden.js) */
export function handShape(skin, gold, dark) {
  const arm = new THREE.Group(), skins = [], add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); if (mat === skin) skins.push(m); return m; };
  // Handfläche als Umriss mit abgeschrägter Kante, Daumenballen, Handgelenk
  const s = new THREE.Shape(); s.moveTo(-0.115, -0.08); s.quadraticCurveTo(-0.135, 0.03, -0.205, 0.09); s.lineTo(-0.205, 0.25); s.quadraticCurveTo(-0.07, 0.33, 0.06, 0.315); s.quadraticCurveTo(0.165, 0.295, 0.2, 0.23); s.lineTo(0.198, 0.06); s.quadraticCurveTo(0.135, 0.0, 0.115, -0.08); s.closePath();
  add(arm, mergeParts([new THREE.ExtrudeGeometry(s, { depth: 0.085, bevelEnabled: true, bevelThickness: 0.034, bevelSize: 0.022, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.065), new THREE.SphereGeometry(0.1, 14, 10).scale(1, 1.2, 0.72).translate(0.135, 0.045, 0.015), new THREE.CylinderGeometry(0.108, 0.118, 0.36, 14).translate(0, -0.2, 0)]), skin);
  // Panzerhandschuh: dunkler Kelch, goldene Ränder, Krone aus Dornen nach oben
  add(arm, mergeParts([new THREE.CylinderGeometry(0.168, 0.13, 0.16, 12).translate(0, -0.3, 0), new THREE.CylinderGeometry(0.13, 0.195, 0.5, 12).translate(0, -0.63, 0)]), dark);
  add(arm, mergeParts([[0.17, -0.22], [0.136, -0.38], [0.166, -0.6], [0.198, -0.87]].map(([r, y]) => new THREE.TorusGeometry(r, 0.014, 7, 26).rotateX(Math.PI / 2).translate(0, y, 0)).concat(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.17; return new THREE.ConeGeometry(0.022, 0.13, 5).translate(0, 0.065, 0).rotateX(0.35).translate(0, -0.22, 0.17).rotateY(a); }))), gold);
  // Finger: je drei kantige Glieder, dazwischen goldene Kugeln, am Ende eine Kralle. [x, y, Länge, Dicke, Spreizung]
  const fingers = [[-0.168, 0.25, 0.142, 0.056, 0.26], [-0.06, 0.302, 0.168, 0.06, 0.075], [0.054, 0.3, 0.16, 0.059, -0.075], [0.158, 0.248, 0.128, 0.052, -0.26], [0.196, 0.075, 0.132, 0.064, -0.88]].map(([x, y, L, r, lean], n) => {
    const joints = []; let to = arm; const thumb = n === 4, last = thumb ? 1 : 2;
    for (let k = 0; k <= last; k++) {
      const j = new THREE.Group(), len = L * (1 - k * 0.17), q = r * (1 - k * 0.15); j.position.set(k ? 0 : x, k ? L * (1 - (k - 1) * 0.17) : y, 0); if (!k) j.rotation.z = lean; to.add(j); joints.push(j); to = j;
      add(j, mergeParts([new THREE.CylinderGeometry(q * 0.84, q * 1.06, len * 0.42, 10).translate(0, len * 0.71, 0), new THREE.CylinderGeometry(q * 1.06, q * 0.86, len * 0.42, 10).translate(0, len * 0.29, 0)]), skin);
      add(j, mergeParts([new THREE.SphereGeometry(q * 0.9, 12, 8), new THREE.TorusGeometry(q * 0.92, q * 0.15, 6, 18).rotateX(Math.PI / 2).translate(0, len * 0.09, 0)]), gold);
      if (k === last) add(j, new THREE.ConeGeometry(q * 0.86, 0.1, 8).scale(1, 1, 0.8), gold, 0, len * 0.92 + 0.045, 0);
    }
    return joints;
  });
  // Faust: die Finger klappen nach vorn und legen sich über das Auge, der Daumen schiebt sich quer davor
  const FIST = [[1.2, 1.6, 0.5], [0.75, 0.35]], OPEN = [0.04, 0.07, 0.07];
  return { arm, skins, curl(fist, extra = () => 0) { fingers.forEach((joints, n) => { const thumb = n === 4; joints.forEach((j, k) => { j.rotation.x = lerp(OPEN[k], FIST[thumb ? 1 : 0][k], fist) + extra(n) * (k ? 0.95 : 0.55); }); if (thumb) { joints[0].rotation.z = lerp(-0.92, 0.85, fist); joints[0].position.z = 0.1 * fist; } }); } };
}
/** Früher die Hand mit Auge, jetzt der Heilige (heiliger.js). Der Name bleibt, damit Altar, Fenster und Neustart ihn weiter finden */
export const makeEyeHand = () => makeSaint();
/** Hand mit Auge: ein großes Auge in einer dunklen Mandel, goldene Lider und Wimpern. look(t, shut) bewegt es, shut = 1 hält es zu */
export function makeEyeHandOld(skin) {
  const gold = shine('gold'), hand = handShape(skin, gold, shine('oil')), face = new THREE.Group(), eye = eyeball(); face.position.set(0, 0.135, 0.05); hand.arm.add(face);
  const almond = (w, hh) => { const p = new THREE.Shape(); p.moveTo(-w, 0); p.quadraticCurveTo(0, hh * 2, w, 0); p.quadraticCurveTo(0, -hh * 2, -w, 0); return p; }, rim = (w, hh, r) => pipe(almond(w, hh).getPoints(14).slice(0, -1).map((q) => v3(q.x, q.y, 0)), r, 60, true, 6);
  face.add(new THREE.Mesh(new THREE.ShapeGeometry(almond(0.172, 0.118), 14), new THREE.MeshBasicMaterial({ color: '#16040c', side: THREE.DoubleSide })));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.094, 36, 24).scale(1, 1, 0.62), eye.material), red = new THREE.Mesh(rim(0.148, 0.104, 0.008), new THREE.MeshBasicMaterial({ color: '#e0202c' })); ball.position.z = 0.004; red.position.z = 0.012;
  const lash = new THREE.Mesh(mergeParts([rim(0.172, 0.118, 0.012), ...[-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => { const k = (i + 1) / 8, x = lerp(-0.172, 0.172, k), y = s * 0.236 * 2 * k * (1 - k); return new THREE.ConeGeometry(0.009, s > 0 ? 0.06 : 0.036, 5).translate(0, s > 0 ? 0.03 : 0.018, 0).rotateZ(s > 0 ? (0.5 - k) * 1.5 : Math.PI - (0.5 - k) * 1.5).translate(x, y, 0.004); }))]), gold); lash.position.z = 0.016;
  face.add(ball, red, lash);
  return { ...hand, face, red, look: (t, shut = 0) => eye.update(t, shut) };
}
export function buildHand() {
  const root = new THREE.Group(); root.visible = false;
  const gold = shine('gold'), add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const { arm, curl } = handShape(shine('pearl'), gold, shine('oil')); root.add(arm);
  // Das Licht über der Handfläche: ein Stein mit zwei Reifen
  const gift = new THREE.Group(), gem = add(gift, new THREE.OctahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })), hoop = add(gift, mergeParts([new THREE.TorusGeometry(0.15, 0.008, 5, 30), new THREE.TorusGeometry(0.15, 0.008, 5, 30).rotateX(1.3)]), gold); arm.add(gift); gift.position.set(0, 0.36, 0.2);
  const shine1 = glowPoints(gift, [v3(0, 0, 0)], '#ffe0a0', 0.75, 0.25), ring = new THREE.Mesh(mergeParts([0.3, 0.42].map((r) => new THREE.TorusGeometry(r, 0.012, 4, 40).rotateX(Math.PI / 2))), new THREE.MeshBasicMaterial({ color: '#ffd08a', transparent: true })); root.add(ring);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial()); hit.visible = false; hit.position.y = 0.95; root.add(hit);
  let T = 0, took = 0, side = 1;
  return {
    root, hit, get out() { return root.visible && !took && T < HAND.stay; },
    get place() { return gift.getWorldPosition(v3(0, 0, 0)); },
    show(x, floor, z, color) { root.position.set(x, floor, z); side = Math.sign(x) || 1; root.visible = true; T = took = 0; gift.visible = true; gem.material.color.set(color).lerp(new THREE.Color(0xffffff), 0.5); ring.material.color.set(color); root.updateMatrixWorld(true); },
    take() { took = 0.001; }, hide() { root.visible = false; },
    update(t, dt) {
      if (!root.visible) return; T += dt; if (took) took += dt;
      const up = smoothstep(T, 0, HAND.rise), away = took ? smoothstep(took, 0.55, 1.2) : smoothstep(T, HAND.stay, HAND.stay + 0.9), lift = up * (1 - away), fist = took ? smoothstep(took, 0, 0.3) : smoothstep(T, HAND.stay - 0.3, HAND.stay + 0.2); if (away >= 1) { root.visible = false; return; }
      arm.scale.setScalar(HAND.size); arm.position.set(Math.sin(t * 0.9) * 0.03, lerp(-0.75, 0.62, lift) + Math.sin(t * 1.4) * 0.025, 0); arm.rotation.set(0.28 + Math.sin(t * 1.1) * 0.06, -side * 0.45 + Math.sin(t * 0.7) * 0.15 + (took ? took * 2 : 0), -side * 0.12 + Math.sin(t * 0.8) * 0.05);
      // Finger winken nacheinander, der Zeigefinger am deutlichsten
      curl(fist, (n) => (0.06 + Math.max(0, Math.sin(t * 3.4 - n * 0.55)) * (n === 0 ? 0.55 : 0.28) * up) * (1 - fist));
      gift.rotation.y = t * 1.6; hoop.rotation.x = t; gift.position.y = 0.3 + Math.sin(t * 2.2) * 0.025; gift.scale.setScalar(Math.max(0.001, up * (1 - fist))); shine1.material.opacity = (0.16 + 0.08 * Math.sin(t * 5)) * up * (1 - fist);
      ring.scale.setScalar(0.6 + up * 0.5 + Math.sin(t * 2) * 0.04); ring.position.y = 0.03; ring.material.opacity = lift;
    },
  };
}
