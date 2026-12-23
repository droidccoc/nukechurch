// Links vom Startplatz, beim täglichen Päckchen (nach zwei Bildern des Nutzers): hinten eine große Tafel wie „Mind-Body Alpha“ mit goldenen
// Strahlen, Farbringen, weißer Scheibe und Speichenrad, ringsum eine Apsis aus hellblauen Strahlentafeln. Das Päckchen schwebt wie eine Sonne in einem
// Kranz aus Zacken und Perlen, umschlungen von gelben und blauen Sichelbändern, unter ihm eine dunkle Spitze aus drei Schalen mit rosa-gelben Flammen.
// Planeten schweben im Raum, der Boden ist ein violetter Planet mit leuchtendem Rand.
// Beim Öffnen umgibt ein Sternenhimmel alles, damit die Kamera rundherum fahren kann. Mitte = Platz des Päckchens, man schaut aus +z darauf.
import * as THREE from '../raum/three-raum.js';
import { makeCanvas, mergeParts, shine, toTex } from '../raum/formen.js';
import { alpha, planetTex, rayPanel } from './tafel.js';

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
  // Apsis: runde Wand aus hellblauen Tafeln mit goldenen Strahlen, darüber eine dunkelblaue Kuppel, dazwischen blaue Leisten
  const apse = new THREE.Group(); apse.position.set(0, FLOOR, -1); g.add(apse); const R = 4.5, H = 4.4, open = Math.PI * 0.6, N = 9, step = (Math.PI * 2 - 2 * open) / N;
  for (let i = 0; i < N; i++) { const a0 = open + i * step; add(new THREE.CylinderGeometry(R, R, H, 6, 1, true, a0 + 0.015, step - 0.03).translate(0, H / 2, 0), new THREE.MeshBasicMaterial({ map: rayPanel(i), side: THREE.DoubleSide }), apse); }
  add(mergeParts(Array.from({ length: N + 1 }, (_, i) => { const a = open + i * step; return new THREE.CylinderGeometry(0.05, 0.05, H, 6).translate(Math.sin(a) * (R - 0.04), H / 2, Math.cos(a) * (R - 0.04)); })
    .concat([0.04, H].map((y) => new THREE.TorusGeometry(R - 0.04, 0.05, 5, 64, Math.PI * 2 - 2 * open).rotateX(Math.PI / 2).rotateY(Math.PI * 1.5 - open).translate(0, y, 0)))), flat('#1a3aa0'), apse);
  add(new THREE.SphereGeometry(R, 48, 16, Math.PI / 2 + open, Math.PI * 2 - 2 * open, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, H, 0), flat('#1a2a6a'), apse);
  // Große Tafel hinten (erstes Bild): goldene Strahlen, dunkler Kreis mit Farbringen, weiße Scheibe, Speichenrad mit Auge
  const board = add(new THREE.PlaneGeometry(6.6, 6.6).translate(0, 1.5, -4.2), new THREE.MeshBasicMaterial({ map: alpha() }));
  // Zwei Sichelbänder in Gelb und Blau schlingen sich um das Päckchen wie eine liegende Acht
  const bands = new THREE.Group(); bands.position.set(0, 0.1, -1.2); g.add(bands);
  [['#c8e040', 0, 1.45], ['#3a6af0', 0.2, 1.6], ['#2a4ad8', -0.2, 1.6]].forEach(([col, dx, r]) => { const m = add(new THREE.TorusGeometry(r, 0.09, 6, 60, Math.PI * 1.5).scale(1, 1.1, 0.2).rotateZ(-Math.PI * 1.25), flat(col), bands); m.position.x = dx; });
  // Heiligenschein um das Päckchen (zweites Bild): ein Kranz aus Zacken mit Perlen, innen ein weiches Leuchten
  const halo = new THREE.Group(); halo.position.set(0, 0.1, -1.4); g.add(halo);
  const spikes = new THREE.Shape(); for (let k = 0; k <= 240; k++) { const a = (k / 240) * Math.PI * 2, f = (k % 6) / 6, r = 1.55 + (f < 0.5 ? f : 1 - f) * 0.5 * (k % 12 < 6 ? 1 : 0.55); spikes[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  spikes.holes.push(new THREE.Path().absarc(0, 0, 1.35, 0, Math.PI * 2, true));
  add(new THREE.ShapeGeometry(spikes, 2), glow('#f4c8e8', 0.32), halo); add(new THREE.RingGeometry(1.0, 1.35, 64), glow('#6a8aff', 0.22), halo);
  add(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ opacity: 0.55, map: (() => { const S = 256, [c, q] = makeCanvas(S, S), gr = q.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.15, '#fff4c0'); gr.addColorStop(0.5, 'rgba(255,200,200,.6)'); gr.addColorStop(1, 'rgba(255,200,220,0)'); q.fillStyle = gr; q.fillRect(0, 0, S, S); return toTex(c); })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), halo);
  add(mergeParts(Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * Math.PI * 2 + 0.07, r = 1.45 + (k % 3) * 0.08; return new THREE.CircleGeometry(0.03, 6).translate(Math.cos(a) * r, Math.sin(a) * r, 0.01); })), flat('#fffbe8'), halo);
  // Dunkle Spitze unter dem Päckchen wie ein Zelt aus drei Schalen, darunter strömen rosa und gelbe Flammen in den Boden
  const spire = new THREE.Group(); spire.position.set(0, -0.42, -0.1); g.add(spire);
  const tent = new THREE.LatheGeometry(Array.from({ length: 14 }, (_, i) => { const k = i / 13; return new THREE.Vector2(0.02 + Math.pow(k, 2.2) * 0.95, -k * 0.85); }), 48), tp = tent.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), a = Math.atan2(z, x), s = 0.72 + 0.28 * Math.cos(3 * a); tp.setXYZ(i, x * s, tp.getY(i), z * s); } tent.computeVertexNormals();
  add(tent, shine('blue'), spire); add(tent.clone().scale(0.6, 0.7, 0.6).translate(0, -0.18, 0), flat('#0a0e1a'), spire);
  const flameMat = new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vQ; void main(){ float s = .5 + .5 * sin(vQ.x * 18.85 + vQ.y * 6. - uT * 3.); vec3 c = mix(vec3(1., .3, .45), vec3(1., .85, .3), smoothstep(.2, .9, vQ.y) * .6 + s * .4); gl_FragColor = vec4(c, .9);\n #include <colorspace_fragment>\n }' });
  const flames = [-0.28, 0, 0.28].map((x, i) => { const vase = new THREE.LatheGeometry(Array.from({ length: 12 }, (_, k) => { const t = k / 11; return new THREE.Vector2(0.1 + Math.sin(t * Math.PI * 0.9) * 0.1 + t * 0.06, -t); }), 20); const m = add(vase.scale(1, i === 1 ? 0.72 : 0.62, 1).translate(x, -0.85, i === 1 ? 0.05 : 0), flameMat, spire); return m; });
  // Planeten schweben langsam um den Raum
  const planets = [[-2.8, 1.9, -2.4, 0.38, '#8a8a6a', '#5a5a4a'], [2.9, 1.5, -2.2, 0.42, '#7a8a7a', '#4a5a4a'], [-3.2, -0.1, -1.6, 0.2, '#5a5a6a', '#3a3a4a'], [3.3, 0.1, -1.4, 0.26, '#6a6a7a', '#4a4a5a'], [-1.8, 2.9, -3, 0.14, '#6a6a5a', '#3a3a3a'], [1.9, 3.1, -3.1, 0.18, '#7a6a8a', '#4a3a5a']]
    .map(([x, y, z, r, a, b], i) => { const m = add(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ map: planetTex(a, b) })); m.userData = { x, y, z, i }; return m; });
  // Boden: ein violetter Planet, über dessen Rand ein Regenbogen-Schein liegt (zweites Bild)
  add(new THREE.SphereGeometry(9, 64, 24, 0, Math.PI * 2, 0, 0.55).translate(0, FLOOR - 9, -0.8), new THREE.MeshBasicMaterial({ map: planetTex('#6a5aa8', '#4a3a88') }));
  const rim = add(new THREE.TorusGeometry(4.6, 0.08, 6, 96).rotateX(Math.PI / 2).translate(0, FLOOR - 1.35, -0.8), glow('#ffb0e0', 0.7));
  add(new THREE.TorusGeometry(4.75, 0.06, 6, 96).rotateX(Math.PI / 2).translate(0, FLOOR - 1.45, -0.8), glow('#ffe08a', 0.5));
  // Lichtbahn aus der Vorhalle bis unter die Spitze
  const path = add(new THREE.PlaneGeometry(0.22, 2.4).rotateX(-Math.PI / 2).translate(0, FLOOR + 0.03, 1.3), glow('#ffd08a', 0.5));
  // Sterne vorn im Raum
  { const n = 140, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 8, FLOOR + 0.5 + Math.random() * 5, -4 + Math.random() * 4.5], i * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0.8 }))); }
  const around = add(new THREE.SphereGeometry(11, 40, 20), new THREE.MeshBasicMaterial({ map: sky(), side: THREE.BackSide }));      // nur beim Öffnen
  return {
    g,
    /** opening = beim Öffnen und danach: Sternenhimmel rundum */
    update(t, opening = false) {
      uT.value = t; around.visible = opening; apse.visible = board.visible = !opening;
      halo.rotation.z = t * 0.05; halo.scale.setScalar(1 + Math.sin(t * 1.2) * 0.025); bands.rotation.z = Math.sin(t * 0.3) * 0.05;
      flames.forEach((f, i) => { f.scale.x = f.scale.z = 1 + Math.sin(t * 5 + i * 2) * 0.06; }); spire.position.y = -0.42 + Math.sin(t * 0.9) * 0.02;
      planets.forEach((m) => { const { x, y, z, i } = m.userData; m.position.set(x + Math.sin(t * 0.1 + i) * 0.2, y + Math.sin(t * 0.4 + i * 1.7) * 0.12, z); m.rotation.y = t * 0.2; });
      rim.material.opacity = 0.5 + 0.2 * Math.sin(t * 1.3); path.material.opacity = 0.32 + 0.18 * Math.sin(t * 1.6);
    },
  };
}
