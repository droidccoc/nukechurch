// Portal im Rücken der Kamera: zweiflügelige Stahltür, sichtbar beim Umdrehen und beim Hinausgehen.
// Drei Ketten liegen quer darüber, eine für jede Bedingung (Räume, Prüfungen, Objekte). Ist eine erfüllt, fällt ihre Kette und ihr Siegel leuchtet (setGoals).
import * as THREE from './three-raum.js';
import { at, bboxUV, glassMaterial, glowPoints, jewel, lancetPath, makeCanvas, mergeParts, pipe, pointed, shine, toTex, v3 } from './formen.js';
import { irisMaterial, kaleidoscope } from './muster.js';

const W = 3.3, H = 5.3, R = W / 2, SP = H - R * pointed(0), GAP = 0.035;
const archY = (x) => SP + R * pointed(x / R);

function leafPoints(s, inset) {                   // Umriss eines Flügels, s = -1 links, 1 rechts
  const a = GAP + inset, b = R - inset, p = [[s * a, inset], [s * b, inset], [s * b, SP]];
  for (let i = 1; i <= 12; i++) { const x = b + (a - b) * (i / 12); p.push([s * x, archY(Math.min(R, x + inset * 0.6)) - inset * 0.8]); }
  return p;
}
/** Ring aus Schrift, die im Kreis läuft (wie auf den Plakaten) */
export function textRing(text, color = '#0a0a12', paper = '#f4f4f0') {
  const [c, g] = makeCanvas(1024, 64); g.fillStyle = paper; g.fillRect(0, 0, 1024, 64); g.fillStyle = color; g.font = '700 40px "Courier New", monospace'; g.textBaseline = 'middle';
  let x = 8; while (x < 1024) { g.fillText(text, x, 34); x += g.measureText(text).width; } g.fillStyle = color; g.fillRect(0, 0, 1024, 3); g.fillRect(0, 61, 1024, 3);
  const t = toTex(c, { repeat: true }); t.wrapS = THREE.RepeatWrapping; return t;
}
/** Band als Ring: Innenradius r, Breite w. Die Schrift läuft außen herum */
export function ringBand(r, w, tex) { const geo = new THREE.RingGeometry(r, r + w, 96, 1), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), d = Math.hypot(x, y); uv.setXY(i, (1 - (a / (Math.PI * 2) + 0.5)) * 3, (d - r) / w); } return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); }
/** Knochen aus Chrom: Stange von a nach b mit dicken Gelenken (Plakat-Look) */
export function boneBar(a, b, knots, r = 0.035) { const d = b.clone().sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()), parts = [new THREE.CylinderGeometry(r, r, len, 10).translate(0, len / 2, 0)];
  for (let i = 0; i < knots; i++) { const y = len * (knots > 1 ? i / (knots - 1) : 0.5); parts.push(new THREE.SphereGeometry(r * 2.6, 14, 10).scale(1, 0.75, 1).translate(0, y, 0), new THREE.CylinderGeometry(r * 1.5, r * 2.4, r * 1.6, 12).translate(0, y + r * 1.6, 0), new THREE.CylinderGeometry(r * 2.4, r * 1.5, r * 1.6, 12).translate(0, y - r * 1.6, 0)); }
  return mergeParts(parts).applyQuaternion(q).translate(a.x, a.y, a.z); }
function steelTexture() {                         // dunkles, gebürstetes Blech mit Laufspuren
  const [c, g] = makeCanvas(256, 512), l = g.createLinearGradient(0, 0, 0, 512);
  l.addColorStop(0, '#8b97c4'); l.addColorStop(0.45, '#4a5486'); l.addColorStop(1, '#33274e'); g.fillStyle = l; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) { const x = (i * 97.3) % 256, y = (i * 53.7) % 512; g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,12,.09)'; g.fillRect(x, y, 1 + (i % 2), 20 + (i % 70)); }
  return toTex(c);
}

export function buildDoor({ fx, glassTex }) {
  const g = new THREE.Group(), oils = [], steels = [], chromes = [], add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const shape = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));

  // Türsturz: drei nach innen gestufte Bögen, seitlich Säulen mit Kugeln
  [[0.62, 0.16, 0.14], [0.36, 0.3, 0.12], [0.12, 0.2, 0.09]].forEach(([grow, z, r], n) => {
    const pts = []; for (let i = -16; i <= 16; i++) { const t = i / 16; pts.push(v3(t * (R + grow), SP + (R + grow) * pointed(t), z)); }
    pts.unshift(v3(-R - grow, 0, z), v3(-R - grow, SP * 0.5, z)); pts.push(v3(R + grow, SP * 0.5, z), v3(R + grow, 0, z));
    (n === 1 ? steels : oils).push(pipe(pts, r, 90, false, 10));
  });
  [-1, 1].forEach((s) => {
    steels.push(at(new THREE.CylinderGeometry(0.4, 0.5, 0.34, 18), s * (R + 0.42), 0.17, 0.22), at(new THREE.SphereGeometry(0.3, 18, 12).scale(1, 0.5, 1), s * (R + 0.42), SP, 0.24));
    chromes.push(at(new THREE.SphereGeometry(0.17, 16, 12), s * (R + 0.42), SP + 0.2, 0.34));
  });
  chromes.push(at(new THREE.ConeGeometry(0.13, 0.95, 10), 0, H + 1.25, 0.2), at(new THREE.SphereGeometry(0.2, 16, 12), 0, H + 0.78, 0.24));

  // Licht, das durch den Türspalt dringt
  const uK = { value: 1 };
  const slit = add(at(new THREE.PlaneGeometry(0.9, H - 0.1), 0, H / 2, 0.235), new THREE.ShaderMaterial({
    uniforms: { uK, uTime: fx.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uK, uTime; varying vec2 vUv;
      void main(){ float d = abs(vUv.x - .5) * .9, e = smoothstep(0., .04, vUv.y) * smoothstep(1., .9, vUv.y);
        float a = smoothstep(.03, .015, d) * 1.3 + exp(-d * 13.) * .34 * (.8 + .2 * sin(vUv.y * 9. - uTime * 1.2));
        gl_FragColor = vec4(mix(vec3(.45, .85, .12), vec3(.95, 1., .8), smoothstep(.06, 0., d)) * a * e * uK, 1.);
        #include <colorspace_fragment>
      }`,
  })); slit.renderOrder = 5;

  // Flügel: Blech, Rahmenrohr, je zwei Spitzbogenfenster, Beschläge mit Nieten
  const sheet = [], tex = steelTexture();
  [-1, 1].forEach((s) => {
    const body = bboxUV(new THREE.ExtrudeGeometry(shape(leafPoints(s, 0)), { depth: 0.13, bevelEnabled: false })); sheet.push(body);
    const line = leafPoints(s, 0.12), long = [];  // Ecken verdichten, damit das Rohr ihnen folgt
    line.forEach((p, i) => { const q = line[(i + 1) % line.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.3)); for (let k = 0; k < n; k++) long.push(v3(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, 0.15)); });
    chromes.push(pipe(long, 0.05, 150, true, 8));
    const cx = s * 0.86;
    [[0.42, 0.9, 1.5, glassTex.teal], [2.72, 0.9, 1.5, glassTex.red]].forEach(([y, w, h, t], n) => {
      add(at(bboxUV(new THREE.ShapeGeometry(lancetPath(w, h))), cx, y, 0.14), glassMaterial(fx, t, 0.8, n * 2 + s));
      const f = lancetPath(w + 0.2, h + 0.2), hole = new THREE.Path(); lancetPath(w, h).getPoints().forEach((p, i) => hole[i ? 'lineTo' : 'moveTo'](p.x, p.y + 0.09)); f.holes.push(hole);
      steels.push(at(new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2 }), cx, y - 0.09, 0.13));
      [-1, 0, 1].forEach((q) => chromes.push(at(new THREE.CylinderGeometry(0.018, 0.018, h * (q ? 0.8 : 0.97), 6), cx + q * w * 0.26, y + h * (q ? 0.4 : 0.485), 0.17)));
    });
    [0.27, 2.32].forEach((y) => {                 // Bänder laufen zur Mitte spitz zu
      oils.push(at(new THREE.ConeGeometry(0.11, 1.32, 10).rotateZ(s * Math.PI / 2), s * 0.95, y, 0.2));
      [0.5, 0.8, 1.1, 1.4].forEach((x) => chromes.push(at(new THREE.SphereGeometry(0.045, 10, 8), s * x, y, 0.2 + 0.1 * x / 1.6)));
      steels.push(at(new THREE.CylinderGeometry(0.1, 0.1, 0.44, 12), s * (R - 0.05), y, 0.2));
    });
    chromes.push(at(new THREE.TorusGeometry(0.17, 0.032, 8, 26), s * 0.5, 1.98, 0.27));    // Ringgriffe
  });
  const uHot = { value: 0 }; add(mergeParts(sheet), irisMaterial(fx.uTime, { value: 0 }, uHot, 11)); void tex;      // Flügel mit schillernder Haut wie in den Räumen

  // Stufe und Schloss
  steels.push(at(new THREE.BoxGeometry(W + 1.9, 0.12, 0.95), 0, 0.06, 0.4));
  add(mergeParts(oils), shine('oil')); add(mergeParts(steels), shine('steel')); add(mergeParts(chromes), shine('chrome'));
  const lock = jewel(0.2); lock.position.set(0, 2.32, 0.42); g.add(lock);
  // Ketten und Siegel
  const sealMats = [], chains = [0.95, 2.32, 3.7].map((y, i) => {
    const pts = Array.from({ length: 26 }, (_, n) => { const q = n / 25, x = -R + q * W; return v3(x, y + 0.55 * (i === 1 ? -1 : 1) * (q - 0.5) - 0.18 * Math.sin(q * Math.PI), 0.42); });
    const m = add(mergeParts(pts.map((p, n) => new THREE.SphereGeometry(n % 4 === 2 ? 0.1 : 0.065, 12, 8).translate(p.x, p.y, p.z))), shine('pearl'));      // Perlenschnur
    const sm = new THREE.MeshBasicMaterial({ color: '#2a2050' }); sealMats.push(sm); const s = new THREE.Group(); s.position.set(-R - 0.42, y, 0.46); g.add(s); s.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 7, 24), shine('gold')), new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), sm)); s.userData.i = i; return { m, s, fall: 0 };
  });
  // Wie in den Räumen: Kaleidoskop-Rosette um das Schloss mit zwei Blütenkränzen, Spiegelkugeln an Fäden, Lichtkegel
  const VEIL = [[0, '#060a1c'], [0.3, '#1c3a8a'], [0.58, '#5ac8ff'], [0.82, '#c8a8ff'], [1, '#ffffff']];
  const rose = new THREE.Mesh(new THREE.CircleGeometry(0.62, 44), new THREE.MeshBasicMaterial({ map: kaleidoscope(180, VEIL, 4.2), fog: false })); rose.position.set(0, 2.32, 0.3); g.add(rose);
  const wreaths = [[12, 0.66, 0.2, 0.34, 'chrome'], [9, 0.5, 0.16, 0.26, 'gold']].map(([n, r, w, h, m], j) => { const q = add(mergeParts(Array.from({ length: n }, (_, i) => pipe(lancetPath(w, h).getPoints().slice(0, -1).map((p) => v3(p.x, p.y + r - h * 0.25, 0)), 0.014, 36, true, 5).rotateZ((i / n) * Math.PI * 2))), shine(m)); q.position.set(0, 2.32, 0.33 + j * 0.02); return q; });
  add(mergeParts(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return new THREE.SphereGeometry(0.05 + (i % 2) * 0.025, 10, 8).translate(Math.cos(a) * 0.98, 2.32 + Math.sin(a) * 0.98, 0.32); })), shine('pearl'));
  const bowls = [[-R - 1.2, 3.4, 0.34, 2.2], [R + 1.25, 2.6, 0.28, 3], [-R - 0.7, 1.3, 0.2, 4.3], [R + 0.9, 0.9, 0.22, 4.6]].map(([x, y, r, L]) => { const b = new THREE.Group(); b.position.set(x, y + L, 0.7); g.add(b); b.add(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14).translate(0, -L, 0), shine('orb')), new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 4).translate(0, -L / 2, 0), shine('chrome'))); return b; });
  const beams = add(mergeParts([0, 1, 2].map((i) => new THREE.ConeGeometry(0.7, 6, 14, 1, true).translate(0, -3, 0).rotateZ((i - 1) * 0.35))), new THREE.MeshBasicMaterial({ color: '#c8e0ff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beams.position.set(0, H + 2.4, 0.9);
  let goals = [0, 0, 0];
  return { group: g, setGoals(list) { goals = list.map((q) => Math.min(1, q)); }, update(t) {
    chains.forEach((c, i) => { const done = goals[i] >= 1; c.fall += ((done ? 1 : 0) - c.fall) * 0.05; c.m.visible = c.fall < 0.98; c.m.position.y = -c.fall * c.fall * 4; c.m.rotation.z = c.fall * 0.3 * (i % 2 ? 1 : -1); c.s.rotation.z = t * (done ? 0.8 : 0.15); sealMats[i].color.set(done ? '#ffe08a' : '#2a2050').lerp(new THREE.Color('#9fc4ff'), done ? 0 : goals[i] * 0.6).multiplyScalar(done ? 0.9 + 0.2 * Math.sin(t * 3 + i) : 1); });
    const k = (goals[0] + goals[1] + goals[2]) / 3; uHot.value = 0.15 + k * 0.6; rose.rotation.z = -t * 0.08; wreaths.forEach((q, i) => { q.rotation.z = t * (i ? -0.25 : 0.15); }); bowls.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.6 + i * 1.7) * 0.05; b.children[0].rotation.y = t * 0.5; }); beams.rotation.z = Math.sin(t * 0.4) * 0.15; beams.material.opacity = 0.03 + k * 0.08; lock.userData.look(t); lock.userData.lace.rotation.z = t * 0.25; lock.userData.ring.rotation.z = -t * 0.3; uK.value = (0.35 + 0.65 * (goals[0] + goals[1] + goals[2]) / 3) * (0.85 + 0.15 * Math.sin(t * 1.3)); } };
}
