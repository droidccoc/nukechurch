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
    uniforms: { uTime, uHot },
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uHot; varying vec3 vN, vV, vP;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v)), l = smoothstep(-.5, .9, dot(n, normalize(vec3(-.3, .75, .6))));
        vec3 c = mix(vec3(.45, .03, .02), vec3(1., .32, .04), l) + vec3(.7, .02, .35) * pow(f, 2.) * .8 + vec3(.6, .3, .05) * uHot * .25;      // Werte linear, nach sRGB wird es kräftig orange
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
  // Rumpf mit Brust und Bauchmuskeln, Hals, langer Kopf mit geschlossenen Augen
  add(body, new THREE.LatheGeometry([[0, -0.42], [0.13, -0.42], [0.12, -0.3], [0.1, -0.18], [0.13, -0.04], [0.17, 0.06], [0.15, 0.11], [0.05, 0.14], [0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 18).scale(1, 1, 0.62), skin);
  add(body, mergeParts([...[-1, 1].map((s) => pipe([v3(s * 0.11, 0.06, 0.085), v3(s * 0.05, -0.01, 0.1), v3(0, 0.0, 0.1)], 0.004, 10)), ...[-0.08, -0.14, -0.2].map((y) => pipe([v3(-0.06, y, 0.075), v3(0, y - 0.008, 0.08), v3(0.06, y, 0.075)], 0.0035, 10)), pipe([v3(0, -0.03, 0.09), v3(0, -0.15, 0.085), v3(0, -0.26, 0.075)], 0.0035, 10)]), line);
  add(body, new THREE.CylinderGeometry(0.035, 0.045, 0.1, 10).translate(0, 0.17, 0), skin);
  const head = new THREE.Group(); head.position.set(0, 0.29, 0.005); body.add(head);
  { const g = new THREE.SphereGeometry(1, 22, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), chin = smooth(-y, 0.1, 1), top = smooth(y, 0.2, 1); p.setXYZ(i, x * 0.075 * (1 - 0.45 * chin) * (1 + 0.25 * top), y * 0.13, z * 0.085 * (1 - 0.3 * chin)); } g.computeVertexNormals(); add(head, g, skin); }
  add(head, mergeParts([-1, 1].map((s) => pipe([v3(s * 0.012, -0.012, 0.079), v3(s * 0.027, -0.02, 0.074), v3(s * 0.042, -0.014, 0.062)], 0.0028, 8))), line);           // geschlossene Augen
  add(head, mergeParts([pipe([v3(-0.016, -0.072, 0.064), v3(0, -0.076, 0.067), v3(0.016, -0.072, 0.064)], 0.0032, 8), new THREE.CapsuleGeometry(0.006, 0.025, 3, 6).rotateX(0.3).translate(0, -0.042, 0.079)]), line);
  // Großes Auge oben auf dem Scheitel, das Lid geht auf, wenn er wach ist
  const crown = new THREE.Group(); crown.position.set(0, 0.125, 0.012); head.add(crown);
  add(crown, new THREE.SphereGeometry(0.045, 18, 14), basic('#f4f0ff')); add(crown, new THREE.CircleGeometry(0.027, 22).translate(0, 0, 0.0452), basic('#2a8aff')); add(crown, new THREE.CircleGeometry(0.012, 14).translate(0, 0, 0.0456), basic('#050310'));
  add(crown, new THREE.CircleGeometry(0.004, 8).translate(-0.008, 0.008, 0.046), basic('#ffffff'));
  const lid = new THREE.Group(); crown.add(lid); add(lid, new THREE.SphereGeometry(0.048, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin); add(lid, new THREE.TorusGeometry(0.047, 0.004, 5, 30, Math.PI).rotateX(Math.PI / 2), line);
  // Vier Arme: die oberen gehen nach oben, die unteren ruhen auf den Knien, alle Hände in einer Mudra
  const hands = [];
  const limb = ([sx, sy], pts, low) => { const s = new THREE.Group(); s.position.set(sx, sy, 0); body.add(s); add(s, tube(pts.map(([x, y, z]) => v3(x, y, z)), 0.042, 0.028), skin);
    const h = softHand(skin, sx > 0 ? -1 : 1), end = pts[pts.length - 1]; h.g.scale.setScalar(0.075); h.g.position.set(...end); if (low) h.g.rotation.set(-1.25, 0, sx > 0 ? -0.5 : 0.5); else h.g.rotation.set(0, 0, sx > 0 ? -0.25 : 0.25); h.bend(0.5, (i) => (i === 0 ? 0.6 : 0)); s.add(h.g); hands.push(h); return s; };
  const upper = [-1, 1].map((s) => limb([s * 0.15, 0.08], [[0, 0, 0], [s * 0.12, -0.04, 0.01], [s * 0.2, 0.02, 0.02], [s * 0.21, 0.13, 0.03]], false));
  const lower = [-1, 1].map((s) => limb([s * 0.14, 0.03], [[0, 0, 0], [s * 0.1, -0.12, 0.02], [s * 0.2, -0.22, 0.05], [s * 0.29, -0.28, 0.09]], true));
  // Beine im Lotussitz
  add(body, mergeParts([-1, 1].map((s) => tube([v3(s * 0.06, -0.4, 0), v3(s * 0.22, -0.44, 0.06), v3(s * 0.3, -0.47, 0.1), v3(s * 0.12, -0.49, 0.16), v3(-s * 0.1, -0.46, 0.12)], 0.055, 0.03))), skin);
  // Herz-Chakra: pocht rot (der Altar färbt es)
  const red = add(body, new THREE.SphereGeometry(0.018, 10, 8).translate(0, 0.02, 0.1), basic('#ff3a3a'));
  // Energiefeld: Ringsäule durch ihn hindurch, zwei blaue Blasen, Hexagramm
  const field = new THREE.Group(); field.position.z = -0.12; arm.add(field);
  const rings = []; for (let i = 0; i < 9; i++) { const k = i / 8, y = 0.42 + k * 0.75, r = 0.05 + k * k * 0.42; rings.push(add(field, new THREE.TorusGeometry(r, 0.012 + k * 0.012, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0), basic(FIELD[i % FIELD.length]))); }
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
      upper.forEach((s, i) => { s.rotation.z = (i ? 1 : -1) * lerp(-0.7, 0.15 + up * 0.25, open); }); lower.forEach((s, i) => { s.rotation.z = (i ? 1 : -1) * lerp(0.15, 0, open); });
      lobes.forEach((g, i) => { g.scale.setScalar(lerp(0.7, 1, open) + up * 0.1); g.position.x = (i ? 1 : -1) * lerp(0.4, 0.52, open); }); star.scale.setScalar(lerp(0.75, 1, open) + up * 0.15); },
    /** shut = 1 Scheitelauge zu. Die Ringe laufen an der Säule entlang, die Blasen drehen sich */
    look(t, shutK = 0) {
      uTime.value = t; uHot.value = 0.3 * (1 - shutK) + this.flare;
      const blink = Math.sin(t * 0.8) > 0.988; wake += ((blink ? 1 : shutK) - wake) * 0.25; lid.rotation.x = lerp(-0.3, 1.5, wake);      // zu: das Lid klappt nach vorn über das Auge
      rings.forEach((m, i) => { m.material.color.set(FIELD[(i + Math.floor(t * 1.5)) % FIELD.length]); });
      lobes.forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * t * 0.25; }); star.rotation.z = Math.sin(t * 0.3) * 0.08;
      head.rotation.set(Math.sin(t * 0.6) * 0.03 - up * 0.2, Math.sin(t * 0.37) * 0.06, 0); body.position.y = -0.08 + Math.sin(t * 0.9) * 0.012 + up * 0.04;
    },
  };
}
