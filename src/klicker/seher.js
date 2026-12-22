// Der Seher am Altar (nach dem Mönch-Bild des Nutzers): ein Mönch ohne Kopf im vollen Lotussitz, rosa Haut, orange Robe mit roten Faltenlinien.
// Sein Kopf schwebt mit geschlossenen Augen über dem Hals, mitten in drei sich kreuzenden Flächen aus Orange, Grün und Violett. Flache Farben wie gedruckt.
// Gleiche Griffe wie zuvor Maria (arm, red, flare, curl, look), darum benutzen ihn Altar, Fenster und Wiederbelebung ohne weitere Änderungen.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, pipe, v3 } from '../raum/formen.js';
import { softHand } from './heiliger.js';

const { lerp, smoothstep: smooth } = THREE.MathUtils;

/** Flache Farbe wie im Bild: helle Seite, Schattenseite, ein roter Rand als Umriss */
function toon(uHot, hi, lo) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uHot, hi: { value: new THREE.Vector3(...hi) }, lo: { value: new THREE.Vector3(...lo) } },
    vertexShader: 'varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uHot; uniform vec3 hi, lo; varying vec3 vV;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v)), l = smoothstep(-.3, .6, dot(n, normalize(vec3(-.3, .75, .6))));
        vec3 c = mix(lo, hi, step(.35, l) * .6 + l * .4);                                   // zwei harte Stufen wie gedruckt
        c = mix(c, vec3(.55, .0, .03), smoothstep(.8, .95, f)) + hi * uHot * .25;           // roter Umriss am Rand
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
}
/** Röhre mit abnehmender Dicke von r0 nach r1 */
function tube(pts, r0, r1, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, seg, 1, 9, false), p = geo.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
  const { tubularSegments: S, radialSegments: Q } = geo.parameters;      // three-raum.js kann die Unterteilung am Handy verringern
  for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(lerp(r0, r1, u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals(); return geo;
}

export function makeSeer() {
  const uHot = { value: 0 }, arm = new THREE.Group(), body = new THREE.Group(); arm.add(body); body.position.y = -0.08;
  const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; }, basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide });
  const skin = toon(uHot, [1, 0.12, 0.38], [0.42, 0.02, 0.2]), robe = toon(uHot, [1, 0.36, 0.03], [0.62, 0.09, 0.02]), line = basic('#c8102a'), bluish = basic('#6a5aff', 0.7);
  // Körper aus ovalen Ringen
  const loft = (rings, seg = 22) => { const rows = (rings.length - 1) * 4, pos = [], idx = [], cw = new THREE.CatmullRomCurve3(rings.map(([y, a, b]) => v3(a, y, b))), cz = new THREE.CatmullRomCurve3(rings.map(([y, , , z = 0]) => v3(z, y, 0)));
    for (let r = 0; r <= rows; r++) { const q = cw.getPoint(r / rows), w = cz.getPoint(r / rows); for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; pos.push(Math.sin(a) * q.x, q.y, Math.cos(a) * q.z + w.x); } }
    for (let r = 0; r < rows; r++) for (let k = 0; k < seg; k++) { const a = r * (seg + 1) + k, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const blob = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 12, 9).scale(a, b, c).translate(x, y, z);
  // Rumpf in der orangen Robe, die rechte Schulter (vom Betrachter links) bleibt frei und rosa
  add(body, loft([[-0.47, 0.01, 0.01], [-0.46, 0.2, 0.13], [-0.38, 0.19, 0.12], [-0.25, 0.165, 0.1], [-0.12, 0.16, 0.098], [0, 0.18, 0.1], [0.08, 0.19, 0.095], [0.13, 0.15, 0.08], [0.16, 0.07, 0.06], [0.17, 0.01, 0.01]]), robe);
  add(body, mergeParts([blob(-0.15, 0.08, 0.0, 0.075, 0.07, 0.07), blob(-0.09, 0.1, 0.03, 0.06, 0.035, 0.05)]), skin);                                   // nackte Schulter
  // Faltenlinien der Robe: schräg von der linken Schulter über die Brust nach unten
  const onRobe = (x, y) => v3(x, y, 0.1 * Math.sqrt(Math.max(0, 1 - (x / 0.175) ** 2)) + 0.005);      // Punkt vorn auf dem Stoff
  add(body, mergeParts([...[0, 1, 2, 3, 4, 5, 6].map((i) => pipe(Array.from({ length: 9 }, (_, j) => { const t = j / 8; return onRobe(0.15 - t * 0.29, 0.1 - i * 0.065 - t * 0.16); }), 0.0022, 16)),
    ...[-1, 1].flatMap((sx) => [0, 1, 2].map((i) => pipe([v3(sx * (0.12 + i * 0.06), -0.44, 0.12 + i * 0.01), v3(sx * (0.2 + i * 0.07), -0.5, 0.16), v3(sx * (0.3 + i * 0.05), -0.53, 0.14)], 0.003, 10)))]), line);
  // Kein Kopf auf dem Hals: ein Stumpf mit einer Spirale oben, als wäre er abgeschnitten
  add(body, tube([v3(0, 0.13, 0), v3(0, 0.18, 0.004), v3(0, 0.225, 0.008)], 0.045, 0.042, 6), skin);
  add(body, new THREE.CircleGeometry(0.042, 20).rotateX(-Math.PI / 2 + 0.15).translate(0, 0.226, 0.008), skin);
  add(body, pipe(Array.from({ length: 40 }, (_, i) => { const a = i * 0.45, r = 0.004 + i * 0.00085; return v3(Math.cos(a) * r, 0.228 + Math.sin(0.15) * Math.sin(a) * r, 0.008 - Math.sin(a) * r); }), 0.0022, 80), line);
  // Der Kopf schwebt darüber, ruhig mit geschlossenen Augen, mitten in drei Flächen aus Orange, Grün und Violett
  const float = new THREE.Group(); float.position.y = 0.62; body.add(float);
  const head = new THREE.Group(); float.add(head);
  add(head, mergeParts([blob(0, 0.01, 0, 0.1, 0.115, 0.105), blob(0, -0.06, 0.03, 0.07, 0.05, 0.07), ...[-1, 1].map((sx) => blob(sx * 0.098, -0.01, -0.005, 0.014, 0.032, 0.02))]), skin);
  add(head, mergeParts([...[-1, 1].flatMap((sx) => [pipe([v3(sx * 0.012, -0.012, 0.096), v3(sx * 0.03, -0.018, 0.094), v3(sx * 0.05, -0.012, 0.084)], 0.0028, 8), pipe([v3(sx * 0.01, 0.012, 0.098), v3(sx * 0.032, 0.018, 0.095), v3(sx * 0.055, 0.01, 0.082)], 0.0024, 8)]),
    pipe([v3(-0.018, -0.075, 0.084), v3(0, -0.078, 0.088), v3(0.018, -0.075, 0.084)], 0.003, 8), pipe([v3(0, 0.0, 0.1), v3(0.006, -0.03, 0.108), v3(-0.006, -0.045, 0.104)], 0.0025, 8)]), line);
  add(head, mergeParts(Array.from({ length: 26 }, (_, i) => blob(Math.sin(i * 2.4) * 0.08, Math.cos(i * 1.7) * 0.08, 0.07 + Math.abs(Math.sin(i * 3.1)) * 0.025, 0.006, 0.006, 0.003))), bluish);   // blaue Druckpunkte
  const planes = new THREE.Group(); float.add(planes);
  const plane = (c, w, h) => { const g = new THREE.Group(); add(g, new THREE.PlaneGeometry(w, h), basic(c, 0.88)); add(g, mergeParts([[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([a, b, c2, d]) => pipe([v3(a * w / 2, b * h / 2, 0), v3(c2 * w / 2, d * h / 2, 0)], 0.004, 2))), line); planes.add(g); return g; };
  plane('#ff8a1a', 0.44, 0.34).position.z = -0.01;
  plane('#9af08a', 0.4, 0.42).rotation.set(0, Math.PI / 2 - 0.25, 0.1);
  plane('#c88aff', 0.6, 0.3).rotation.set(-Math.PI / 2 + 0.35, 0, -0.25);
  // Zwei Arme: der rechte nackt, die Hand erhoben vor der Brust; der linke im Ärmel, die Hand darunter. Die Finger zeigen eine Mudra
  const hands = [];
  const limb = (sx, [p0, p1, p2], r, mat, rot) => { const s = new THREE.Group(); s.position.set(...p0); body.add(s); const a = v3(0, 0, 0), b = v3(...p1).sub(v3(...p0)), c = v3(...p2).sub(v3(...p0));
    add(s, tube([a, a.clone().lerp(b, 0.5).add(v3(0, 0, 0.01)), b], r, r * 0.85, 12), mat); add(s, new THREE.SphereGeometry(r * 0.86, 10, 8).translate(b.x, b.y, b.z), mat); add(s, tube([b, b.clone().lerp(c, 0.5).add(v3(0, -0.01, 0.01)), c], r * 0.85, r * 0.62, 12), mat);
    const h = softHand(skin, sx > 0 ? -1 : 1); h.g.scale.setScalar(0.075); h.g.position.copy(c); h.g.rotation.set(...rot); h.bend(0.14, (i) => (i === 0 ? 0.9 : i === 1 ? 0.8 : 0.1)); s.add(h.g); hands.push(h); return s; };
  const arms = [limb(-1, [[-0.19, 0.07, 0], [-0.24, -0.16, 0.04], [-0.04, -0.02, 0.17]], 0.04, skin, [0.2, 0.3, 0.5]),
    limb(1, [[0.19, 0.07, 0], [0.25, -0.18, 0.05], [0.04, -0.12, 0.16]], 0.05, robe, [-0.9, 0, 1.1])];
  // Beine im vollen Lotussitz unter der Robe: Knie weit und tief, die nackten Füße liegen mit der Sohle nach oben auf den Oberschenkeln
  [-1, 1].forEach((sx) => { const hip = v3(sx * 0.1, -0.41, 0.02), knee = v3(sx * 0.45, -0.5, 0.08), ankle = v3(-sx * 0.15, -0.4, sx > 0 ? 0.18 : 0.16);
    add(body, tube([hip, hip.clone().lerp(knee, 0.5).add(v3(0, 0.01, 0.02)), knee], 0.085, 0.065, 14), robe); add(body, new THREE.SphereGeometry(0.065, 10, 8).translate(knee.x, knee.y, knee.z), robe);
    add(body, tube([knee, knee.clone().lerp(ankle, 0.5).add(v3(0, -0.07, sx > 0 ? 0.12 : 0.09)), ankle], 0.06, 0.04, 14), robe);
    add(body, blob(0, 0, 0, 0.075, 0.028, 0.042).rotateX(-0.5).rotateZ(sx * 0.25).translate(ankle.x - sx * 0.08, ankle.y + 0.045, ankle.z), skin); });
  add(body, blob(0, -0.48, 0.06, 0.4, 0.06, 0.18), robe);   // der Stoff fällt breit über den Sitz
  // Herz-Chakra: pocht rot (der Altar färbt es)
  const red = add(body, new THREE.SphereGeometry(0.014, 10, 8).translate(0, 0.03, 0.105), basic('#ff3a3a'));
  let open = 0, up = 0, sink = 0;
  return {
    arm, skins: [], face: head, red, flare: 0,                    // flare = zusätzliches Glühen bei der Wiederbelebung
    /** fist = 1 in sich gekehrt: Hände sinken, 0 offen: die Hände heben sich ein wenig */
    curl(fist) { open = smooth(1 - fist, 0.05, 0.9); up += (Math.min(1, this.flare) - up) * 0.12; arms.forEach((s, i) => { s.rotation.x = lerp(0.25, -up * 0.15, open); s.rotation.z = (i ? 1 : -1) * lerp(0.1, 0, open); }); },
    /** shut = 1 schläft: der Kopf sinkt tiefer, die Flächen klappen zusammen. Wach drehen sie sich langsam um den Kopf */
    look(t, shutK = 0) {
      uHot.value = 0.3 * (1 - shutK) + this.flare; sink += (shutK - sink) * 0.1;
      float.position.y = lerp(0.62, 0.4, sink) + Math.sin(t * 0.8) * 0.02 + up * 0.06; head.rotation.set(0.1, Math.sin(t * 0.37) * 0.12, 0);
      planes.rotation.y = t * (0.2 + up); planes.scale.setScalar(lerp(1, 0.45, sink) + up * 0.15);
      body.position.y = -0.08 + Math.sin(t * 0.9) * 0.008;
    },
  };
}
