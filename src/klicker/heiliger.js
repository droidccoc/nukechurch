// Der Heilige am Altar: weicher, weißer Körper, der an den Rändern in allen Farben schillert (wie ein Wärmebild),
// vier Arme mit langen Fingern, statt eines Kopfes ein Kranz aus vielen kleinen 3D-Gesichtern, darüber eine Fontäne
// aus weißem Schaum und schillernden Geweihästen. Er hat dieselben Griffe wie früher die Hand (curl, look, red, arm),
// darum benutzen ihn Altar, Fenster und Neustart ohne weitere Änderungen.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, v3 } from '../raum/formen.js';

/* ============ HIER STELLST DU DEN HEILIGEN EIN ============ */
const SAINT = { faces: 11, crown: 0.3, spin: 0.25 };           // Zahl der Gesichter, Radius des Kranzes, Drehtempo
/* ========================================================== */
const { lerp } = THREE.MathUtils;
/** Wärmebild-Haut: innen fast weiß, zum Rand hin Regenbogen, dazu langsam wandernde Bänder */
export function thermalMaterial(uTime, uHot = { value: 0 }, shift = 0.1, core = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uHot, uShift: { value: shift }, uCore: { value: core } },
    vertexShader: 'varying vec3 vV, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mv = viewMatrix * w; vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uHot, uShift, uCore; varying vec3 vV, vW;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v));
        float band = sin(vW.y * 3.5 + vW.x * 2. - uTime * .8) * .2 + sin(vW.x * 5. + vW.z * 3. + uTime * .5) * .12, h = f * 1.6 + band + vW.y * .35 + uShift;
        vec3 rain = .5 + .5 * cos(6.283 * (h + vec3(0., .33, .67))), white = vec3(.74, .78, .88);
        vec3 c = mix(mix(rain, white, uCore), rain * 1.15, smoothstep(.05, .6, f + band * .9)) * (.85 + uHot * .3);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
}
/** Röhre mit wechselnder Dicke: r(u) gibt den Radius an der Stelle u (0 bis 1) */
function limb(points, r, seg = 40, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points), tube = new THREE.TubeGeometry(curve, seg, 1, radial, false), p = tube.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
  const { tubularSegments: S, radialSegments: Q } = tube.parameters; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S;      // three-raum.js kann die Unterteilung auf dem Handy verringern
    curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(r(u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  tube.computeVertexNormals(); return tube;
}
export function makeSaint() {
  const uTime = { value: 0 }, uHot = { value: 0 }, skin = thermalMaterial(uTime, uHot), arm = new THREE.Group(), body = new THREE.Group(), add = (to, geo, mat = skin) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  arm.add(body); body.position.y = 0.12; body.scale.setScalar(0.88);      // höher, damit der Körper über dem Altartisch steht
  // Körper: schmale Taille, breite Brust, runde Schultern
  add(body, new THREE.LatheGeometry([[0.001, -0.98], [0.1, -0.96], [0.13, -0.72], [0.105, -0.5], [0.15, -0.32], [0.2, -0.15], [0.19, -0.03], [0.12, 0.05], [0.06, 0.09], [0.001, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 28).scale(1, 1, 0.62));
  add(body, mergeParts([-1, 1].flatMap((s) => [new THREE.SphereGeometry(0.1, 18, 12).translate(s * 0.15, -0.04, 0), new THREE.SphereGeometry(0.085, 16, 10).scale(1, 0.85, 0.8).translate(s * 0.085, -0.16, 0.06)])));
  // vier Arme: die oberen gehen nach außen und hoch, die unteren beugen sich und halten die Hände seitlich hoch
  const UP = [[0.17, -0.02, 0], [0.42, -0.16, 0.05], [0.62, 0.02, 0.08], [0.66, 0.3, 0.05]], DOWN = [[0.14, -0.3, 0], [0.36, -0.6, 0.1], [0.58, -0.5, 0.14], [0.7, -0.2, 0.12]], PLAN = [[1, UP, 0.072], [1, DOWN, 0.062], [-1, UP, 0.072], [-1, DOWN, 0.062]];
  const limbs = PLAN.map(([s, pts, R], n) => {
    const g = new THREE.Group(), base = v3(s * pts[0][0], pts[0][1], pts[0][2]); g.position.copy(base); body.add(g);
    const local = pts.map(([x, y, z]) => v3(s * x, y, z).sub(base)); add(g, limb(local, (u) => R * (1.25 - u * 0.55) * (1 + 0.25 * Math.sin(u * Math.PI)), 40, 10));
    const tip = local[local.length - 1], hand = new THREE.Group(); hand.position.copy(tip); g.add(hand); add(hand, new THREE.SphereGeometry(R * 1.15, 14, 10).scale(1, 1.2, 0.6));
    const fingers = [-2, -1, 0, 1, 2].map((k) => { const f = new THREE.Group(); f.position.set(k * R * 0.42, R * 0.8, 0); f.rotation.z = -k * 0.16 - s * 0.12; hand.add(f); add(f, limb([v3(0, 0, 0), v3(0.005 * k, 0.07, 0.01), v3(0.012 * k, 0.15 + (2 - Math.abs(k)) * 0.025, 0)], (u) => R * 0.32 * (1 - u * 0.65), 14, 6)); return f; });
    return { g, hand, fingers, s, low: n % 2 };
  });
  // Kranz aus Gesichtern statt eines Kopfes
  const crown = new THREE.Group(); crown.position.y = 0.2; body.add(crown); const faces = [], faceSkin = thermalMaterial(uTime, uHot, 0.62, 0), white = new THREE.MeshBasicMaterial({ color: '#ffffff' }), ink = new THREE.MeshBasicMaterial({ color: '#0a0a12' });
  for (let i = 0; i < SAINT.faces; i++) { const a = (i / SAINT.faces) * Math.PI * 2, pod = new THREE.Group(); pod.position.set(Math.sin(a) * SAINT.crown, 0, Math.cos(a) * SAINT.crown); pod.rotation.y = a; crown.add(pod);
    add(pod, new THREE.SphereGeometry(0.095, 16, 12).scale(0.95, 1.2, 0.8)); add(pod, new THREE.ConeGeometry(0.035, 0.11, 8).translate(0, 0.14, -0.01));
    const k = i % 6, f = new THREE.Group(); f.position.set(0, 0, 0.05); pod.add(f); add(f, new THREE.SphereGeometry(0.072, 18, 14).scale(0.92, 1, 0.55), faceSkin);
    add(f, new THREE.SphereGeometry(0.012, 8, 6).scale(1, 1.3, 1).translate(0, -0.006, 0.04), faceSkin);                     // Nase
    const eyes = [-1, 1].map((q) => { const e = new THREE.Group(); e.position.set(q * 0.027, 0.016, 0.033); f.add(e); add(e, new THREE.SphereGeometry(0.017, 12, 10), white); const p = add(e, new THREE.SphereGeometry(0.0085, 10, 8), ink); p.position.set([0, 0.005, -0.005, 0.003][k % 4], 0.002, 0.012); return e; });
    [-1, 1].forEach((q) => { const tilt = [0.5, -0.4, 0.8, 0.1, -0.7, 0.3][k] * q, b = add(f, new THREE.CapsuleGeometry(0.004, 0.026, 3, 6).rotateZ(Math.PI / 2 + tilt), ink); b.position.set(q * 0.028, 0.043, 0.036); });
    add(f, k % 3 === 2 ? new THREE.TorusGeometry(0.01, 0.0038, 6, 16).translate(0, -0.03, 0.036) : new THREE.TorusGeometry(0.02, 0.0038, 6, 18, Math.PI * 0.8).rotateZ(Math.PI * 1.1).translate(0, -0.018, 0.036), ink);      // Mund
    faces.push({ eyes, k }); }
  add(crown, new THREE.TorusGeometry(SAINT.crown, 0.05, 10, 40).rotateX(Math.PI / 2).translate(0, -0.06, 0));
  const red = add(crown, new THREE.TorusGeometry(SAINT.crown * 0.8, 0.012, 6, 40).rotateX(Math.PI / 2).translate(0, 0.02, 0), new THREE.MeshBasicMaterial({ color: '#e0202c' }));
  // Fontäne: weiße Schaumballen steigen aus dem Kranz, schillernde Geweihäste greifen nach außen
  const foam = new THREE.Group(); foam.position.y = 0.24; body.add(foam);
  const puffs = Array.from({ length: 9 }, (_, i) => { const m = add(foam, new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.018, 2)); m.userData = { a: i * 2.4, h: (i / 9) * 0.34, r: 0.03 + (i % 4) * 0.02 }; return m; });
  const antlers = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, s = Math.cos(a) > 0 ? 1 : -1, dir = v3(Math.cos(a), 0, Math.sin(a) * 0.5), pts = [v3(0, 0, 0), dir.clone().multiplyScalar(0.08).add(v3(0, 0.12, 0)), dir.clone().multiplyScalar(0.2).add(v3(0, 0.2, 0)), dir.clone().multiplyScalar(0.3).add(v3(0, 0.33, 0))];
    const g = new THREE.Group(); g.position.y = 0.06; foam.add(g); add(g, limb(pts, (u) => 0.02 * (1 - u * 0.75), 20, 6)); add(g, limb([pts[2], pts[2].clone().add(v3(s * 0.06, 0.1, 0)), pts[2].clone().add(v3(s * 0.04, 0.17, 0))], (u) => 0.012 * (1 - u * 0.8), 10, 5)); antlers.push(g); }
  let tNow = 0;
  return {
    arm, skins: [], face: crown, red,
    /** fist = 0 Arme oben und Finger offen, 1 Arme gesenkt und Finger eingerollt */
    curl(fist, extra = () => 0) {
      limbs.forEach((l, n) => { l.g.rotation.z = l.s * lerp(0.05, -0.55, fist) * (l.low ? 0.7 : 1) + l.s * Math.sin(tNow * 1.2 + n) * 0.04; l.g.rotation.x = fist * 0.35; l.fingers.forEach((f, i) => { f.rotation.x = lerp(0.05, 1.6, fist) + extra(i) * 0.6; }); l.hand.rotation.z = -l.s * Math.sin(tNow * 2 + n) * 0.08; });
      foam.scale.setScalar(lerp(1, 0.35, fist)); antlers.forEach((g) => { g.scale.setScalar(lerp(1, 0.4, fist)); });
    },
    /** Augen der Gesichter: shut = 1 alle zu. Dazu dreht sich der Kranz und die Fontäne bewegt sich */
    look(t, shutK = 0) {
      tNow = t; uTime.value = t; uHot.value = 0.3 * (1 - shutK); crown.rotation.y = t * SAINT.spin;
      faces.forEach(({ eyes }, i) => { const blink = Math.sin(t * 1.3 + i * 2.1) > 0.97, lid = blink ? 0.12 : lerp(1, 0.12, shutK); eyes.forEach((e) => { e.scale.y = lid; }); });
      puffs.forEach((m) => { const { a, h, r } = m.userData, q = (h + t * 0.08) % 0.34; m.position.set(Math.cos(a + t * 0.7) * r, q * (1 - shutK * 0.6), Math.sin(a + t * 0.7) * r); m.scale.setScalar(0.7 + Math.sin((q / 0.34) * Math.PI) * 0.6); });
      antlers.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i) * 0.12; g.rotation.x = Math.sin(t * 0.7 + i * 1.3) * 0.1; });
    },
  };
}
