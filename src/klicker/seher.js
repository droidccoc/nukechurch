// Der Seher am Altar (nach einem Bild des Nutzers): ein grüner, durchscheinender Kopf mit drei Gesichtern, eines schaut nach vorn, zwei zur Seite.
// Über ihm steigt ein spitzes Blatt auf, darin eine schwarze Sonne mit Regenbogenkranz, dahinter Lotusbögen in Regenbogenfarben.
// Haut und Blatt tragen ein Muster aus Winkeln in Regenbogenfarben, das langsam nach oben wandert. Harte PS2-Flächen.
// Gleiche Griffe wie zuvor Maria (arm, red, flare, curl, look), darum benutzen ihn Altar, Fenster und Wiederbelebung ohne weitere Änderungen.
import * as THREE from '../raum/three-raum.js';
import { lancetPath, mergeParts, pipe, v3 } from '../raum/formen.js';

const { lerp, smoothstep: smooth } = THREE.MathUtils;
const RAINBOW = ['#ff3a3a', '#ff8a2a', '#ffe23a', '#4ae04a', '#2ac8e0', '#3a6aff', '#c84aff'];

/** Haut mit Winkelmuster: Grundfarbe, darüber dünne Linien in Regenbogenfarben, am Rand heller */
function psy(uTime, uHot, base, rim, freq) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uHot, uBase: { value: new THREE.Color(base) }, uRim: { value: new THREE.Color(rim) }, uFreq: { value: freq } },
    vertexShader: 'varying vec3 vP, vN, vV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uHot, uFreq; uniform vec3 uBase, uRim; varying vec3 vP, vN, vV;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v));
        float k = vP.y * uFreq + abs(vP.x) * uFreq * 1.3 - uTime * .25, id = floor(k), l = smoothstep(.0, .035, abs(fract(k) - .5) - .42);      // nur an den Kanten der Winkel eine dünne Linie
        vec3 rain = .5 + .5 * cos(6.283 * (id * .17 + vec3(0., .33, .67)));
        vec3 c = mix(uBase * (.8 + .2 * sin(id * 1.7)), rain, l * .9) + uRim * pow(f, 3.) * .45;
        float light = .55 + .45 * smoothstep(-.6, .9, dot(n, normalize(vec3(-.3, .7, .6))));
        gl_FragColor = vec4(c * light * (1. + uHot * .45), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function makeSeer() {
  const uTime = { value: 0 }, uHot = { value: 0 }, arm = new THREE.Group(), body = new THREE.Group(); arm.add(body);
  const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; }, basic = (c) => new THREE.MeshBasicMaterial({ color: c });
  const skin = psy(uTime, uHot, '#3cc040', '#d8ffb0', 34), leafSkin = psy(uTime, uHot, '#3ac87a', '#b8f0ff', 22), ink = basic('#2a0a4a');
  // Büste: Hals und Schultern
  add(body, new THREE.LatheGeometry([[0, -0.62], [0.23, -0.62], [0.24, -0.36], [0.21, -0.16], [0.14, -0.03], [0.085, 0.05], [0.075, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 22).scale(1, 1, 0.62), skin);
  // Drei Köpfe: vorn einer, links und rechts je einer im Profil. Jeder hat sein Gesicht
  const headGeo = (() => { const g = new THREE.SphereGeometry(1, 26, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), chin = smooth(-y, 0.1, 1); p.setXYZ(i, x * 0.105 * (1 - 0.35 * chin * chin), y * 0.142, z * 0.115 * (1 - 0.1 * chin) + (z > 0 ? chin * 0.012 : 0)); } g.computeVertexNormals(); return g; })();
  const lids = [];
  const face = (h) => {
    [-1, 1].forEach((s) => { const e = new THREE.Group(); e.position.set(s * 0.042, 0.004, 0.104); e.rotation.y = s * 0.32; h.add(e);
      add(e, new THREE.SphereGeometry(1, 12, 8).scale(0.025, 0.0125, 0.008), basic('#f2f0e8')); add(e, new THREE.CircleGeometry(0.0105, 14).translate(0, 0, 0.0082), basic('#3a5aaa')); add(e, new THREE.CircleGeometry(0.005, 10).translate(0, 0, 0.0085), basic('#05030a'));
      add(e, new THREE.CircleGeometry(0.0018, 6).translate(-0.003, 0.003, 0.0088), basic('#ffffff'));
      const lid = add(e, new THREE.SphereGeometry(1, 12, 8).scale(0.0266, 0.0137, 0.0098), skin); lids.push(lid); });
    add(h, mergeParts([-1, 1].map((s) => pipe([v3(s * 0.008, 0.03, 0.112), v3(s * 0.03, 0.035, 0.106), v3(s * 0.058, 0.03, 0.094), v3(s * 0.076, 0.012, 0.078)], 0.0028, 12))), ink);       // Brauen, die sich in der Mitte treffen
    add(h, new THREE.CapsuleGeometry(0.011, 0.038, 4, 8).rotateX(0.32).translate(0, -0.03, 0.114), skin);                                                                                   // Nase
    add(h, mergeParts([new THREE.SphereGeometry(1, 12, 6).scale(0.026, 0.0065, 0.008).translate(0, -0.071, 0.104), new THREE.SphereGeometry(1, 12, 6).scale(0.022, 0.0085, 0.009).translate(0, -0.082, 0.101)]), basic('#b8e04a'));   // Lippen
  };
  const faces = new THREE.Group(); faces.position.set(0, 0.29, 0.02); faces.scale.setScalar(2); body.add(faces);           // die drei Köpfe sind groß, wie im Bild
  const heads = [[0, 0, 0.02], [-1.3, -0.1, -0.035], [1.3, 0.1, -0.035]].map(([turn, x, z]) => { const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = turn; faces.add(h); add(h, headGeo, skin); face(h); return h; });
  add(heads[0], mergeParts([new THREE.ConeGeometry(0.008, 0.03, 6).translate(0, 0.072, 0.118), new THREE.SphereGeometry(0.0085, 8, 6).translate(0, 0.052, 0.118)]), basic('#f4f8ff'));     // Tropfen auf der Stirn
  // Spitzes Blatt über dem Kopf, darin die schwarze Sonne mit Regenbogenkranz
  const leaf = new THREE.Group(); leaf.position.set(0, 0.46, -0.1); body.add(leaf);
  add(leaf, new THREE.ExtrudeGeometry(lancetPath(0.66, 1.1), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -0.02), leafSkin);
  const sun = new THREE.Group(); sun.position.set(0, 0.52, 0.04); sun.scale.setScalar(1.35); leaf.add(sun);
  add(sun, new THREE.CircleGeometry(0.155, 40), basic('#000000'));
  const red = add(sun, new THREE.TorusGeometry(0.158, 0.006, 6, 48), basic('#ff3a1a'));
  ['#ffd23a', '#7ae04a', '#2ac8e0', '#c84aff'].forEach((c, i) => add(sun, new THREE.TorusGeometry(0.166 + i * 0.009, 0.0045, 6, 48), basic(c)));
  // Lotusbögen in Regenbogenfarben hinter dem Blatt, sie öffnen sich mit dem Seher
  const lotus = new THREE.Group(); lotus.position.set(0, 0.42, -0.16); body.add(lotus);
  const bows = RAINBOW.map((c, i) => { const k = 1 + i * 0.16, b = new THREE.Group(); lotus.add(b); const mat = basic(c);
    [0, -0.55, 0.55].forEach((rz) => { const m = add(b, pipe(lancetPath(0.72 * k, 1.25 * k).getPoints().map((q) => v3(q.x, q.y - 0.05, -i * 0.012)), 0.007, 60), mat); m.rotation.z = rz; m.position.y = rz ? -0.08 : 0; }); return b; });
  let tNow = 0, wake = 0, open = 0, up = 0;
  return {
    arm, skins: [], face: leaf, red, flare: 0,                    // flare = zusätzliches Glühen bei der Wiederbelebung
    /** fist = 1 in sich gekehrt, 0 offen: dann drehen sich die Seitengesichter weiter heraus, Lotusbögen und schwarze Sonne gehen auf */
    curl(fist) { open = smooth(1 - fist, 0.05, 0.9); up += (Math.min(1, this.flare) - up) * 0.12;
      heads[1].rotation.y = -lerp(1.0, 1.45, open); heads[2].rotation.y = lerp(1.0, 1.45, open); heads[1].position.x = -lerp(0.085, 0.11, open); heads[2].position.x = lerp(0.085, 0.11, open);
      bows.forEach((b, i) => { b.scale.setScalar(lerp(0.72, 1, open) * (1 + up * 0.12)); b.children.forEach((m, j) => { if (j) m.rotation.z = (j === 1 ? -1 : 1) * lerp(0.25, 0.6, open); }); });
      sun.scale.setScalar((lerp(0.75, 1, open) + up * 0.15) * 1.35); leaf.scale.set(1, lerp(0.85, 1, open) + up * 0.1, 1); },
    /** shut = 1 Augen zu. Das Muster wandert, der Kranz der Sonne pulsiert */
    look(t, shutK = 0) {
      tNow = t; uTime.value = t; uHot.value = 0.2 * (1 - shutK) + this.flare;
      const blink = Math.sin(t * 0.8) > 0.988; wake += ((blink ? 1 : shutK) - wake) * 0.3; lids.forEach((l) => { l.scale.y = lerp(0.18, 1, wake); l.position.y = (1 - wake) * 0.0095; });      // offen: nur ein schmaler Lidrand oben
      heads[0].rotation.set(Math.sin(t * 0.7) * 0.02 - up * 0.15, Math.sin(t * 0.37) * 0.05, 0);
      sun.rotation.z = t * 0.2; lotus.rotation.z = Math.sin(t * 0.3) * 0.03; bows.forEach((b, i) => { b.children.forEach((m) => { m.material.color.set(RAINBOW[(i + Math.floor(t * 0.8)) % RAINBOW.length]); }); });
    },
  };
}
