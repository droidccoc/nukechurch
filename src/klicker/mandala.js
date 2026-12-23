// Links vom Startplatz, beim täglichen Päckchen (nach Bildern des Nutzers, esoterische Diagramme): hinten eine große Tafel mit Sonne,
// goldenen Strahlen, Auge und Spirale, ringsum eine Apsis aus schmalen Tafeln mit Feldern und Schrift. Das Päckchen schwebt in einem blauen
// Achtstern mit türkiser Rosette, darüber ein schwarzes Trapez mit roter Scheibe, darunter ein Regenbogenbogen mit Goldscheibe. Goldene Ringe
// schneiden sich dahinter, links und rechts Hände in schwarzen Scheiben, am Boden ein goldener Siebenstern in einem Ring aus Feuer.
// Beim Öffnen umgibt ein Sternenhimmel alles, damit die Kamera rundherum fahren kann. Mitte = Platz des Päckchens, man schaut aus +z darauf.
import * as THREE from '../raum/three-raum.js';
import { makeCanvas, mergeParts, toTex } from '../raum/formen.js';
import { diagram, handDisc, sigilFloor, strip } from './tafel.js';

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
/** Sternenhimmel rundum für das Öffnen, mit einem Regenbogenband am Horizont */
function sky() {
  const W = 1024, H = 512, [c, g] = makeCanvas(W, H); g.fillStyle = '#04030c'; g.fillRect(0, 0, W, H); stars(g, W, H, 700);
  AURA.forEach((col, i) => { g.fillStyle = col; g.globalAlpha = 0.25; g.fillRect(0, H * 0.56 + i * 5, W, 4); }); g.globalAlpha = 1;
  return toTex(c);
}

export function buildMandala() {
  const g = new THREE.Group(), uT = { value: 0 }, add = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const flat = (color, extra) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...extra }), glow = (color, opacity) => flat(color, { transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const gold = flat('#e8c050'), ink = flat('#0a0a14');
  // Apsis: runde Wand aus schmalen Tafeln, darüber eine dunkle Kuppel, dazwischen Goldleisten
  const apse = new THREE.Group(); apse.position.set(0, FLOOR, -1); g.add(apse); const R = 4.5, H = 4.4, open = Math.PI * 0.6, N = 9, step = (Math.PI * 2 - 2 * open) / N;
  for (let i = 0; i < N; i++) { const a0 = open + i * step; add(new THREE.CylinderGeometry(R, R, H, 6, 1, true, a0 + 0.015, step - 0.03).translate(0, H / 2, 0), new THREE.MeshBasicMaterial({ map: strip(i + 3), side: THREE.DoubleSide }), apse); }
  add(mergeParts(Array.from({ length: N + 1 }, (_, i) => { const a = open + i * step; return new THREE.CylinderGeometry(0.05, 0.05, H, 6).translate(Math.sin(a) * (R - 0.04), H / 2, Math.cos(a) * (R - 0.04)); })
    .concat([0.04, H].map((y) => new THREE.TorusGeometry(R - 0.04, 0.05, 5, 64, Math.PI * 2 - 2 * open).rotateX(Math.PI / 2).rotateY(Math.PI * 1.5 - open).translate(0, y, 0)))), gold, apse);
  add(new THREE.SphereGeometry(R, 48, 16, Math.PI / 2 + open, Math.PI * 2 - 2 * open, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, H, 0), flat('#0e1a3a'), apse);
  // Große Tafel hinten: Sonne mit goldenen Strahlen, Auge, Spirale (drittes Bild)
  const board = add(new THREE.PlaneGeometry(6.6, 6.6).translate(0, 1.5, -4.2), new THREE.MeshBasicMaterial({ map: diagram() }));
  // Strahlen aus Licht vor der Tafel, sie schimmern
  const rays = add(mergeParts(Array.from({ length: 28 }, (_, i) => { const a = Math.PI * 0.08 + (i / 27) * Math.PI * 0.84; return new THREE.PlaneGeometry(0.02, 6).translate(0, -3, 0).rotateZ(Math.PI / 2 - a + Math.PI / 2).translate(0, 3.1, -3.9); })), glow('#ffd88a', 0.35));
  // Oben das schwarze Trapez mit roter Scheibe (erstes Bild)
  const trap = new THREE.Shape(); trap.moveTo(-0.62, 0.38); trap.lineTo(0.62, 0.38); trap.lineTo(0.42, -0.38); trap.lineTo(-0.42, -0.38); trap.closePath();
  const top = new THREE.Group(); top.position.set(0, 2.75, -1.8); g.add(top); add(new THREE.ShapeGeometry(trap), ink, top); const sunDisc = add(new THREE.CircleGeometry(0.22, 32).translate(0, 0.02, 0.01), flat('#e8402a'), top);
  // Der blaue Achtstern mit der türkisen Rosette, das Päckchen schwebt in seiner Mitte (erstes Bild)
  const star = new THREE.Group(); star.position.set(0, 0.05, -1.5); star.scale.setScalar(1.3); g.add(star);
  const rosette = new THREE.Shape(); for (let k = 0; k <= 96; k++) { const a = (k / 96) * Math.PI * 2, r = 0.82 + 0.1 * Math.abs(Math.sin(a * 4)); rosette[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const ros = new THREE.Group(); star.add(ros); add(new THREE.ShapeGeometry(rosette, 4), flat('#2a6a6a'), ros);
  add(mergeParts([0.84, 0.7, 0.58].map((s) => new THREE.RingGeometry(0.97, 1, 96).scale(s, s, 1).translate(0, 0, 0.005))), ink, ros);
  add(mergeParts(Array.from({ length: 8 }, (_, k) => new THREE.CircleGeometry(0.11, 12).scale(1, 1.8, 1).translate(0, 0.45, 0.008).rotateZ((k / 8) * Math.PI * 2 + Math.PI / 8))), flat('#a83a8a'), ros);
  const ray8 = new THREE.Shape(); ray8.moveTo(0, 0); ray8.lineTo(0.07, 0.25); ray8.lineTo(0, 1.95); ray8.lineTo(-0.07, 0.25); ray8.closePath();
  const points8 = add(mergeParts(Array.from({ length: 8 }, (_, k) => new THREE.ShapeGeometry(ray8).scale(1, k % 2 ? 0.72 : 1, 1).translate(0, 0, 0.02).rotateZ((k / 8) * Math.PI * 2))), flat('#5a6ae8'), star);
  add(new THREE.CircleGeometry(0.16, 20).translate(0, 0, 0.03), flat('#2a2a8a'), star);
  // Unten der Regenbogenbogen mit Goldscheibe (erstes Bild), auf ihm ruht die Spitze des Sterns
  const arch = new THREE.Group(); arch.position.set(0, FLOOR, -1.15); g.add(arch);
  ['#c8302a', '#e04a2a', '#e8702a', '#f0a03a', '#f4e0b0', '#d8402a'].forEach((col, i) => { const r1 = 1.25 - i * 0.12; add(new THREE.RingGeometry(r1 - 0.12, r1, 40, 1, 0, Math.PI), flat(col), arch).position.z = i * 0.004; });
  add(new THREE.CircleGeometry(0.42, 32).translate(0, 0.42, 0.03), flat('#b8902a'), arch);
  // Goldene Ringe, die sich schneiden (zweites Bild)
  const rings = add(mergeParts([[-1.5, 1.0, 2.2], [1.5, 1.0, 2.2], [0, 2.1, 1.7], [0, -0.2, 2.9]].map(([x, y, r]) => new THREE.TorusGeometry(r, 0.025, 4, 90).translate(x, y, -2.6)).concat([new THREE.BoxGeometry(6.4, 0.04, 0.04).translate(0, 1.0, -2.6)])), gold);
  // Hände in schwarzen Scheiben links und rechts (drittes Bild)
  const hands = [-1, 1].map((s) => { const m = add(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({ map: handDisc(s > 0), transparent: true, side: THREE.DoubleSide })); m.position.set(s * 2.55, 1.0, -1.9); m.rotation.y = -s * 0.35; return m; });
  // Boden: goldener Siebenstern, außen ein Ring aus Feuer (zweites Bild)
  add(new THREE.CircleGeometry(3.6, 64).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.01, -0.8), new THREE.MeshBasicMaterial({ map: sigilFloor() }));
  const fire = add(new THREE.CylinderGeometry(3.45, 3.45, 0.85, 96, 1, true).translate(0, FLOOR + 0.42, -0.8), new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vQ; void main(){ float x = vQ.x * 120., f = .5 + .5 * sin(x + uT * 3.) * sin(x * .37 - uT * 2.1), h = vQ.y / (.35 + .65 * f); float a = smoothstep(1., .2, h) * smoothstep(.0, .08, vQ.y); gl_FragColor = vec4(mix(vec3(1., .35, .05), vec3(1., .9, .4), 1. - h) * a * 1.5, 1.); }' }));
  // Lichtbahn aus der Vorhalle bis an den Stern
  const path = add(new THREE.PlaneGeometry(0.22, 2.4).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.03, 1.3), glow('#ffd08a', 0.5));
  const around = add(new THREE.SphereGeometry(11, 40, 20), new THREE.MeshBasicMaterial({ map: sky(), side: THREE.BackSide }));      // nur beim Öffnen
  return {
    g,
    /** open = beim Öffnen und danach: Sternenhimmel rundum */
    update(t, opening = false) {
      uT.value = t; around.visible = opening; apse.visible = board.visible = !opening;
      star.rotation.z = t * 0.08; ros.rotation.z = -t * 0.14; points8.scale.setScalar(1 + Math.sin(t * 1.3) * 0.03); fire.rotation.y = t * 0.05;
      rays.material.opacity = 0.22 + 0.13 * Math.sin(t * 0.9); sunDisc.scale.setScalar(1 + Math.sin(t * 2) * 0.06); top.position.y = 2.75 + Math.sin(t * 0.6) * 0.05;
      rings.rotation.z = Math.sin(t * 0.15) * 0.04; hands.forEach((h, i) => { h.position.y = 1.0 + Math.sin(t * 0.8 + i * Math.PI) * 0.06; });
      path.material.opacity = 0.32 + 0.18 * Math.sin(t * 1.6); arch.scale.setScalar(1 + Math.sin(t * 1.1) * 0.01);
    },
  };
}
