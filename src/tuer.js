// Portal im Rücken der Kamera: zweiflügelige Stahltür, sichtbar beim Umdrehen und beim Hinausgehen.
import * as THREE from './three-raum.js';
import { at, bboxUV, glassMaterial, jewel, lancetPath, makeCanvas, mergeParts, pipe, pointed, shine, toTex, v3 } from './formen.js';

const W = 3.3, H = 5.3, R = W / 2, SP = H - R * pointed(0), GAP = 0.035;
const archY = (x) => SP + R * pointed(x / R);

function leafPoints(s, inset) {                   // Umriss eines Flügels, s = -1 links, 1 rechts
  const a = GAP + inset, b = R - inset, p = [[s * a, inset], [s * b, inset], [s * b, SP]];
  for (let i = 1; i <= 12; i++) { const x = b + (a - b) * (i / 12); p.push([s * x, archY(Math.min(R, x + inset * 0.6)) - inset * 0.8]); }
  return p;
}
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
  add(mergeParts(sheet), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.4, metalness: 0.5 }));

  // Stufe und Schloss
  steels.push(at(new THREE.BoxGeometry(W + 1.9, 0.12, 0.95), 0, 0.06, 0.4));
  add(mergeParts(oils), shine('oil')); add(mergeParts(steels), shine('steel')); add(mergeParts(chromes), shine('chrome'));
  const lock = jewel(0.2); lock.position.set(0, 2.32, 0.42); g.add(lock);
  return { group: g, update(t) { lock.userData.lace.rotation.z = t * 0.25; lock.userData.ring.rotation.z = -t * 0.3; uK.value = 0.85 + 0.15 * Math.sin(t * 1.3); } };
}
