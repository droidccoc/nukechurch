// Das große Tor als Orchideenwesen: ein symmetrisches, rosa Blütentier mit Hörnern, Flügeln mit weißen Ringen, gesprenkelten
// Blütenblättern und langen roten Fäden bis zum Boden. In der Mitte ein Auge mit Perle. Jedes Blatt hat einen weißen Schein
// wie mit der Airbrush. Dahinter durch die Öffnung: blauer Himmel und verschneite Berge, also das Draußen.
// Über allem schweben drei rote Ovale, eins je Bedingung (Räume, Prüfungen, Objekte): dunkel, solange sie offen ist, leuchtend, wenn erfüllt.
import * as THREE from './three-raum.js';
import { bboxUV, glowPoints, lancetPath, makeCanvas, pipe, shine, toTex, v3 } from './formen.js';

/* ============ HIER STELLST DU DAS TOR EIN ============ */
const ORCHID = { cy: 2.7, sway: 0.05, glow: 0.6, z: 0.35 };          // Höhe der Mitte, wie stark die Blätter schwingen, Stärke des Scheins
/* ===================================================== */
const textures = new Map();
function petalTex(kind) {                       // Verlauf von tiefem Magenta am Ansatz zu Rosa und fast Weiß an der Spitze, dazu Ringe oder Sprenkel
  if (textures.has(kind)) return textures.get(kind);
  const [c, g] = makeCanvas(64, 160), l = g.createLinearGradient(0, 160, 0, 0);
  l.addColorStop(0, '#b8105a'); l.addColorStop(0.35, '#ff6ab0'); l.addColorStop(0.75, '#ffc8e4'); l.addColorStop(1, '#ff3a5a'); g.fillStyle = l; g.fillRect(0, 0, 64, 160);
  const e = g.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, 'rgba(230,20,60,.7)'); e.addColorStop(0.2, 'rgba(230,20,60,0)'); e.addColorStop(0.8, 'rgba(230,20,60,0)'); e.addColorStop(1, 'rgba(230,20,60,.7)'); g.fillStyle = e; g.fillRect(0, 0, 64, 160);
  if (kind === 'rings') { g.strokeStyle = '#ffffff'; g.fillStyle = '#ff2a5a'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(32, 40 + i * 22, 6, 0, 7); g.fill(); g.stroke(); } }
  if (kind === 'spots') { for (let i = 0; i < 70; i++) { const x = 8 + ((i * 37) % 48), y = 30 + ((i * 53) % 110); g.fillStyle = i % 3 ? '#ff2a3a' : '#ffd84a'; g.beginPath(); g.ellipse(x, y, 3, 1.6, 0.5, 0, 7); g.fill(); } const y = g.createLinearGradient(0, 0, 64, 0); y.addColorStop(0, 'rgba(255,220,80,.55)'); y.addColorStop(0.4, 'rgba(255,220,80,0)'); g.fillStyle = y; g.fillRect(0, 0, 64, 160); }
  if (kind === 'green') { const q = g.createLinearGradient(0, 160, 0, 0); q.addColorStop(0, 'rgba(160,230,180,.7)'); q.addColorStop(1, 'rgba(160,230,180,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 160); }
  const t = toTex(c); t.magFilter = THREE.NearestFilter; textures.set(kind, t); return t;
}
function skyTex() {                             // Himmel und Berge im Tor
  if (textures.has('sky')) return textures.get('sky');
  const [c, g] = makeCanvas(128, 200), l = g.createLinearGradient(0, 0, 0, 200); l.addColorStop(0, '#3a9ae8'); l.addColorStop(0.7, '#8ccaf8'); l.addColorStop(1, '#e8f4ff'); g.fillStyle = l; g.fillRect(0, 0, 128, 200);
  const ridge = (y0, amp, col, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 200); for (let x = 0; x <= 128; x += 4) g.lineTo(x, y0 - Math.abs(Math.sin(x * 0.05 + seed)) * amp - Math.sin(x * 0.21 + seed * 2) * amp * 0.2); g.lineTo(128, 200); g.fill(); };
  ridge(176, 18, '#9ab8e0', 1); ridge(186, 22, '#ffffff', 2.4); g.strokeStyle = '#5a8ad0'; g.lineWidth = 1; for (let i = 0; i < 24; i++) { const x = (i * 23) % 128; g.beginPath(); g.moveTo(x, 172 + (i % 5) * 4); g.lineTo(x + 6, 182 + (i % 4) * 3); g.stroke(); }
  const t = toTex(c); t.magFilter = THREE.NearestFilter; textures.set('sky', t); return t;
}
/** Sichelförmiges Blatt für die rechte Seite: Ansatz bei 0,0, Spitze nach oben. len Länge, w Breite, bend wie weit die Spitze zur Seite biegt, hook Haken an der Spitze */
function petal(len, w, bend, hook = 0) {
  const s = new THREE.Shape(); s.moveTo(-w * 0.2, 0);
  s.bezierCurveTo(-w * 0.9, len * 0.35, bend * len * 0.3 - w * 0.6, len * 0.8, bend * len + hook, len);
  s.bezierCurveTo(bend * len * 0.6 + w * 0.5, len * 0.75, w * 1.1, len * 0.3, w * 0.2, 0); s.closePath();
  return bboxUV(new THREE.ShapeGeometry(s, 24));
}
/** Baut das Orchideentor. Ergebnis: { group, setGoals(list), update(t) } */
export function buildOrchid({ frame = true } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), C = ORCHID.cy; body.position.set(0, C, ORCHID.z); g.add(body);
  const parts = [], add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: ORCHID.glow, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  // [Ansatz x, y, Drehung, Länge, Breite, Biegung, Haken, Muster, Tiefe]
  const PLAN = [[0.22, 0.45, -0.2, 2.0, 0.2, -0.62, -0.35, 'plain', 0.02], [0.3, 0.1, -1.0, 2.4, 0.4, -0.5, -0.2, 'rings', 0.04], [0.32, -0.05, -1.8, 1.4, 0.5, 0.5, 0.35, 'green', 0.06], [0.2, -0.35, -2.6, 2.4, 0.5, 0.38, 0.15, 'spots', 0.08]];
  PLAN.forEach(([x, y, rot, len, w, bend, hook, kind, z], n) => [1, -1].forEach((s) => {
    const geo = petal(len, w, bend, hook), p = new THREE.Group(); p.position.set(s * x, y, z); p.rotation.z = s * rot; p.scale.x = s; body.add(p);
    add(p, geo, new THREE.MeshBasicMaterial({ map: petalTex(kind), side: THREE.DoubleSide, fog: false })); const h = add(p, geo, glowMat); h.scale.setScalar(1.08); h.position.z = -0.03;
    parts.push({ p, rot: s * rot, n, s });
  }));
  // Rückenblatt nach oben, Lippe nach unten
  [[0, 0.35, 0, 1.5, 0.3, 0, 0, 'green', 0.03], [0, -0.3, Math.PI, 1.25, 0.42, 0, 0, 'plain', 0.1]].forEach(([x, y, rot, len, w, bend, hook, kind, z], n) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.z = rot; body.add(p); const geo = petal(len, w, bend, hook); add(p, geo, new THREE.MeshBasicMaterial({ map: petalTex(kind), side: THREE.DoubleSide, fog: false })); const h = add(p, geo, glowMat); h.scale.setScalar(1.08); h.position.z = -0.03; parts.push({ p, rot, n: 4 + n, s: 1 }); });
  // lange rote Fäden bis zum Boden
  const red = new THREE.MeshBasicMaterial({ color: '#ff2440', fog: false }), threads = [];
  [[0.35, 0.0, 1.9, 1], [0.5, 0.4, 2.3, 0.7]].forEach(([x, y, far, k]) => [1, -1].forEach((s) => { const pts = [v3(s * x, y, 0.12), v3(s * (x + far * 0.45), y - 0.4, 0.14), v3(s * far * 0.8, y - 1.4 * k, 0.12), v3(s * far * 0.95, -C + 0.1, 0.1)], m = add(body, pipe(pts, 0.022 * k + 0.01, 40, false, 5), red); threads.push({ m, s }); }));
  // Mitte: Auge mit Perle und Ring
  const eye = add(body, new THREE.SphereGeometry(0.32, 24, 16).scale(1, 1.1, 0.55), (() => { const m = shine('pearl'); m.color.set('#ff7ab8'); return m; })()); eye.position.z = 0.16;
  const pearl = add(body, new THREE.SphereGeometry(0.11, 16, 12), shine('pearl')); pearl.position.set(0, 0.02, 0.33);
  add(body, new THREE.TorusGeometry(0.22, 0.028, 8, 30), (() => { const m = shine('chrome'); m.color.set('#ff9ad0'); return m; })()).position.z = 0.27;
  glowPoints(body, [v3(0, 0, 0.3)], '#ffb8e0', 2.4, 0.3);
  // drei rote Ovale, eins je Bedingung
  const ovals = [-0.45, 0, 0.45].map((a) => { const m = new THREE.MeshBasicMaterial({ color: '#3a0810', fog: false }), o = add(g, new THREE.CircleGeometry(0.26, 28).scale(0.72, 1, 1), m); o.position.set(Math.sin(a) * 2.2, C + Math.cos(a) * 2.35 + 0.2, ORCHID.z + 0.05); return { o, m, glow: glowPoints(g, [o.position.clone().add(v3(0, 0, 0.02))], '#ff2a1a', 1.4, 0), y: o.position.y }; });
  // Durchblick nach draußen und schlichter Rahmen
  if (frame) {
    const W = 3.3, H = 5.6, sky = add(g, bboxUV(new THREE.ShapeGeometry(lancetPath(W, H), 20)), new THREE.MeshBasicMaterial({ map: skyTex(), fog: false })); sky.position.z = 0.01;
    add(g, pipe(lancetPath(W + 0.16, H + 0.1).getPoints().slice(0, -1).map((q) => v3(q.x, q.y, 0.06)), 0.07, 90, true, 8), shine('chrome'));
    add(g, pipe(lancetPath(W + 0.5, H + 0.34).getPoints().slice(0, -1).map((q) => v3(q.x, q.y - 0.05, 0.04)), 0.045, 90, true, 6), shine('pearl'));
  }
  let goals = [0, 0, 0];
  return { group: g,
    setGoals(list) { goals = list.map((q) => Math.min(1, q)); },
    update(t) {
      const k = (goals[0] + goals[1] + goals[2]) / 3;
      parts.forEach(({ p, rot, n, s }) => { p.rotation.z = rot + s * Math.sin(t * 0.9 + n * 0.7) * ORCHID.sway * (n === 3 ? 1.6 : 1) + s * k * 0.08; });
      threads.forEach(({ m, s }, i) => { m.rotation.z = s * Math.sin(t * 0.7 + i) * 0.02; });
      body.position.y = C + Math.sin(t * 0.8) * 0.05; eye.rotation.y = Math.sin(t * 0.6) * 0.25; pearl.position.x = Math.sin(t * 0.6) * 0.05; glowMat.opacity = ORCHID.glow * (0.8 + 0.2 * Math.sin(t * 1.7));
      ovals.forEach((q, i) => { const done = goals[i] >= 1; q.m.color.set(done ? '#ff1a10' : '#3a0810').lerp(new THREE.Color('#a01020'), done ? 0 : goals[i] * 0.7); q.glow.material.opacity = done ? 0.5 + 0.15 * Math.sin(t * 3 + i) : goals[i] * 0.12; q.o.position.y = q.y + Math.sin(t * 1.1 + i * 2) * 0.06; });
    } };
}
