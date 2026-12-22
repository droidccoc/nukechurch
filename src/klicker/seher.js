// Der Seher am Altar (nach einem Bild des Nutzers): eine orange Gestalt im Lotussitz mit vier Armen, die Hände in Mudras.
// Der Kopf ist lang, die Augen im Gesicht sind geschlossen, oben auf dem Scheitel sitzt ein großes blaues Auge.
// Hinter ihm ein Energiefeld: eine Säule aus Ringen in Gelb, Orange, Rot und Violett läuft durch ihn hindurch, links und rechts
// zwei blaue Blasen mit Gitter, davor ein Hexagramm. Harte PS2-Flächen.
// Gleiche Griffe wie zuvor Maria (arm, red, flare, curl, look), darum benutzen ihn Altar, Fenster und Wiederbelebung ohne weitere Änderungen.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, pipe, v3 } from '../raum/formen.js';
import { softHand } from './heiliger.js';

const { lerp, smoothstep: smooth } = THREE.MathUtils;
const FIELD = ['#fff2a0', '#ffd23a', '#ff9a2a', '#ff4a3a', '#ff2a8a', '#c84aff', '#6a4aff'];

/** Orange Haut: im Licht gelb, im Schatten rot, am Rand ein magenta Schimmer */
function warmSkin(uTime, uHot) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime, uHot },
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uHot; varying vec3 vN, vV, vP;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v)), l = smoothstep(-.5, .9, dot(n, normalize(vec3(-.3, .75, .6))));
        vec3 c = mix(vec3(.4, .02, .04), vec3(1., .5, .06), l);                       // Werte linear, nach sRGB kräftig orange, Schatten tiefrot
        c = mix(c, vec3(.55, .01, .3), smoothstep(.55, .95, f) * .6) + vec3(1., .75, .3) * pow(max(0., dot(reflect(-normalize(vec3(-.3, .75, .6)), n), v)), 12.) * .35 + vec3(.6, .3, .05) * uHot * .2;      // magenta Rand, Glanz auf den Muskeln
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
  const uTime = { value: 0 }, uHot = { value: 0 }, arm = new THREE.Group(), body = new THREE.Group(); arm.add(body); body.position.y = -0.08;
  const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; }, basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide });
  const skin = warmSkin(uTime, uHot), line = basic('#7a1a3a');
  // Körper aus ovalen Ringen: Becken, schmale Taille, breiter Brustkorb, Schultern. Darauf Brust-, Bauch- und Schultermuskeln
  const loft = (rings, seg = 22) => { const rows = (rings.length - 1) * 4, pos = [], idx = [], cw = new THREE.CatmullRomCurve3(rings.map(([y, a, b]) => v3(a, y, b))), cz = new THREE.CatmullRomCurve3(rings.map(([y, , , z = 0]) => v3(z, y, 0)));
    for (let r = 0; r <= rows; r++) { const q = cw.getPoint(r / rows), w = cz.getPoint(r / rows); for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; pos.push(Math.sin(a) * q.x, q.y, Math.cos(a) * q.z + w.x); } }
    for (let r = 0; r < rows; r++) for (let k = 0; k < seg; k++) { const a = r * (seg + 1) + k, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const blob = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 12, 9).scale(a, b, c).translate(x, y, z);
  add(body, loft([[-0.45, 0.01, 0.01], [-0.44, 0.13, 0.09], [-0.37, 0.14, 0.095], [-0.27, 0.105, 0.075], [-0.17, 0.088, 0.068], [-0.08, 0.12, 0.078], [0, 0.175, 0.092, 0.008], [0.07, 0.22, 0.086], [0.11, 0.215, 0.075], [0.14, 0.12, 0.062], [0.16, 0.045, 0.045], [0.17, 0.01, 0.01]]), skin);
  add(body, mergeParts([...[-1, 1].flatMap((sx) => [blob(sx * 0.066, 0.025, 0.072, 0.078, 0.05, 0.042), blob(sx * 0.2, 0.085, 0.0, 0.062, 0.058, 0.058), ...[-0.06, -0.115, -0.17].map((y) => blob(sx * 0.034, y, 0.066, 0.032, 0.026, 0.022))]), blob(0, -0.24, 0.066, 0.05, 0.035, 0.014)]), skin);
  add(body, mergeParts([...[-1, 1].map((sx) => pipe([v3(sx * 0.12, -0.01, 0.083), v3(sx * 0.06, -0.022, 0.098), v3(0, -0.01, 0.097)], 0.0035, 10)), pipe([v3(0, -0.03, 0.08), v3(0, -0.13, 0.083), v3(0, -0.22, 0.078)], 0.003, 10)]), line);
  add(body, tube([v3(0, 0.12, 0), v3(0, 0.2, 0.005), v3(0, 0.28, 0.012)], 0.038, 0.032, 8), skin);                                           // langer Hals
  // Langer Kopf wie eine Zwiebel: unten ein kleines, ruhiges Gesicht mit geschlossenen Augen, oben ein großes Auge auf dem Scheitel
  const head = new THREE.Group(); body.add(head);
  add(head, loft([[0.245, 0.005, 0.005, 0.02], [0.255, 0.028, 0.03, 0.024], [0.285, 0.05, 0.056, 0.018], [0.33, 0.066, 0.07, 0.008], [0.39, 0.088, 0.085], [0.45, 0.104, 0.095], [0.51, 0.1, 0.092], [0.56, 0.075, 0.072], [0.595, 0.04, 0.04], [0.61, 0.004, 0.004]], 20), skin);
  add(head, mergeParts([-1, 1].map((sx) => pipe([v3(sx * 0.008, 0.333, 0.073), v3(sx * 0.022, 0.326, 0.071), v3(sx * 0.036, 0.331, 0.062)], 0.0026, 8))), line);              // geschlossene Augen
  add(head, mergeParts([-1, 1].map((sx) => pipe([v3(sx * 0.006, 0.35, 0.073), v3(sx * 0.024, 0.356, 0.07), v3(sx * 0.042, 0.349, 0.058)], 0.0022, 8))), line);             // Brauen
  add(head, new THREE.CapsuleGeometry(0.006, 0.022, 3, 6).rotateX(0.35).translate(0, 0.307, 0.078), skin);                                                                 // Nase
  add(head, mergeParts([pipe([v3(-0.013, 0.282, 0.066), v3(0, 0.279, 0.069), v3(0.013, 0.282, 0.066)], 0.003, 8)]), line);                                               // ruhiger Mund
  const crown = new THREE.Group(); crown.position.set(0, 0.575, 0.035); crown.rotation.x = -0.35; head.add(crown);
  add(crown, new THREE.SphereGeometry(0.045, 18, 14), basic('#f4f0ff')); add(crown, new THREE.CircleGeometry(0.027, 22).translate(0, 0, 0.0452), basic('#2a8aff')); add(crown, new THREE.CircleGeometry(0.012, 14).translate(0, 0, 0.0456), basic('#050310'));
  add(crown, new THREE.CircleGeometry(0.004, 8).translate(-0.008, 0.008, 0.046), basic('#ffffff'));
  const lid = new THREE.Group(); crown.add(lid); add(lid, new THREE.SphereGeometry(0.048, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin); add(lid, new THREE.TorusGeometry(0.047, 0.004, 5, 30, Math.PI).rotateX(Math.PI / 2), line);
  // Vier Arme mit Ober- und Unterarm und Ellbogen: die oberen Unterarme stehen senkrecht, die unteren Hände ruhen bei den Knien. Hände in einer Mudra
  const hands = [];
  const limb = (sx, [p0, p1, p2], r, low) => { const s = new THREE.Group(); s.position.set(...p0); body.add(s); const a = v3(0, 0, 0), b = v3(...p1).sub(v3(...p0)), c = v3(...p2).sub(v3(...p0));
    add(s, tube([a, a.clone().lerp(b, 0.5).add(v3(0, 0.012, 0.01)), b], r, r * 0.82, 12), skin); add(s, new THREE.SphereGeometry(r * 0.84, 10, 8).translate(b.x, b.y, b.z), skin); add(s, tube([b, b.clone().lerp(c, 0.4).add(v3(sx * 0.008, 0, 0.008)), c], r * 0.85, r * 0.6, 12), skin);
    const h = softHand(skin, sx > 0 ? -1 : 1); h.g.scale.setScalar(0.07); h.g.position.copy(c); if (low) h.g.rotation.set(-1.3, 0, sx * -0.5); else h.g.rotation.set(0.1, 0, sx * -0.15); h.bend(0.12, (i) => (i === 0 ? 0.95 : 0.1)); s.add(h.g); hands.push(h); return s; };
  const upper = [-1, 1].map((sx) => limb(sx, [[sx * 0.2, 0.085, 0], [sx * 0.42, -0.03, 0.02], [sx * 0.43, 0.45, 0.05]], 0.042, false));
  const lower = [-1, 1].map((sx) => limb(sx, [[sx * 0.18, 0.05, -0.02], [sx * 0.33, -0.12, 0.0], [sx * 0.63, -0.2, 0.06]], 0.04, true));
  // Beine im vollen Lotussitz (nach dem Mönch-Bild): Knie weit und tief, die Unterschenkel kreuzen vorn, jeder Fuß liegt mit der Sohle nach oben auf dem anderen Oberschenkel
  [-1, 1].forEach((sx) => { const hip = v3(sx * 0.09, -0.41, 0.02), knee = v3(sx * 0.43, -0.5, 0.08), ankle = v3(-sx * 0.15, -0.41, sx > 0 ? 0.17 : 0.15);
    add(body, tube([hip, hip.clone().lerp(knee, 0.5).add(v3(0, 0.01, 0.02)), knee], 0.072, 0.055, 14), skin); add(body, new THREE.SphereGeometry(0.055, 10, 8).translate(knee.x, knee.y, knee.z), skin);
    add(body, tube([knee, knee.clone().lerp(ankle, 0.5).add(v3(0, -0.07, sx > 0 ? 0.11 : 0.08)), ankle], 0.05, 0.03, 14), skin);
    add(body, blob(0, 0, 0, 0.075, 0.026, 0.04).rotateX(-0.5).rotateZ(sx * 0.25).translate(ankle.x - sx * 0.08, ankle.y + 0.035, ankle.z - 0.01), skin); });
  add(body, blob(0, -0.46, 0.08, 0.17, 0.05, 0.13), skin);   // Schoß füllt die Lücke zwischen den Oberschenkeln
  // Herz-Chakra: pocht rot (der Altar färbt es)
  const red = add(body, new THREE.SphereGeometry(0.016, 10, 8).translate(0, 0.04, 0.1), basic('#ff3a3a'));
  // Energiefeld: Ringsäule durch ihn hindurch, zwei blaue Blasen, Hexagramm
  const field = new THREE.Group(); field.position.z = -0.12; arm.add(field);
  const rings = []; for (let i = 0; i < 9; i++) { const k = i / 8, y = 0.66 + k * 0.62, r = 0.05 + k * k * 0.42; rings.push(add(field, new THREE.TorusGeometry(r, 0.012 + k * 0.012, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), basic(FIELD[i % FIELD.length]))); }
  for (let i = 0; i < 4; i++) { const k = i / 3, y = -0.55 - k * 0.12, r = 0.06 + k * 0.2; rings.push(add(field, new THREE.TorusGeometry(r, 0.012, 6, 36).rotateX(Math.PI / 2).translate(0, y, 0), basic(FIELD[(i + 2) % FIELD.length]))); }
  const lobes = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.52, 0.02, -0.05); field.add(g);
    add(g, new THREE.SphereGeometry(0.5, 24, 16).scale(1, 0.92, 0.55), basic('#3a8aff', 0.28));
    add(g, mergeParts([...Array.from({ length: 7 }, (_, i) => new THREE.TorusGeometry(0.5, 0.004, 4, 40).rotateY((i / 7) * Math.PI).scale(1, 0.92, 0.55)), new THREE.TorusGeometry(0.5, 0.005, 4, 40).rotateX(Math.PI / 2).scale(1, 1, 0.55)]), basic('#e870ff', 0.55));
    add(g, new THREE.TorusGeometry(0.505, 0.012, 6, 48).scale(1, 0.92, 1), basic('#fff0c0', 0.6)); return g; });
  const star = new THREE.Group(); star.position.set(0, 0.0, 0.02); field.add(star);
  [0, Math.PI].forEach((rot, j) => { const pts = [0, 1, 2, 3].map((k) => { const a = rot + (k / 3) * Math.PI * 2 + Math.PI / 2; return v3(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0); }); add(star, pipe(pts, 0.012, 60, false, 6), basic(j ? '#ff9a2a' : '#c84aff', 0.85)); });
  let wake = 0, open = 0, up = 0;
  return {
    arm, skins: [], face: crown, red, flare: 0,                    // flare = zusätzliches Glühen bei der Wiederbelebung
    /** fist = 1 in sich gekehrt: Arme sinken, 0 offen: die oberen Hände steigen, das Feld geht auf */
    curl(fist) { open = smooth(1 - fist, 0.05, 0.9); up += (Math.min(1, this.flare) - up) * 0.12;
      upper.forEach((s, i) => { s.rotation.z = (i ? 1 : -1) * lerp(-0.45, up * 0.2, open); }); lower.forEach((s, i) => { s.rotation.z = (i ? 1 : -1) * lerp(0.1, 0, open); });
      lobes.forEach((g, i) => { g.scale.setScalar(lerp(0.7, 1, open) + up * 0.1); g.position.x = (i ? 1 : -1) * lerp(0.4, 0.52, open); }); star.scale.setScalar(lerp(0.75, 1, open) + up * 0.15); },
    /** shut = 1 Scheitelauge zu. Die Ringe laufen an der Säule entlang, die Blasen drehen sich */
    look(t, shutK = 0) {
      uTime.value = t; uHot.value = 0.3 * (1 - shutK) + this.flare;
      const blink = Math.sin(t * 0.8) > 0.988; wake += ((blink ? 1 : shutK) - wake) * 0.25; lid.rotation.x = lerp(-0.3, 1.5, wake);      // zu: das Lid klappt nach vorn über das Auge
      rings.forEach((m, i) => { m.material.color.set(FIELD[(i + Math.floor(t * 1.5)) % FIELD.length]); });
      lobes.forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * t * 0.25; }); star.rotation.z = Math.sin(t * 0.3) * 0.08;
      head.rotation.set(0.12, Math.sin(t * 0.37) * 0.05, 0); body.position.y = -0.08 + Math.sin(t * 0.9) * 0.012 + up * 0.04;
    },
  };
}
