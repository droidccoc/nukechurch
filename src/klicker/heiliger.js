// Baba am Altar, ein dicker, lachender Buddha: Schneidersitz, riesiger Bauch, weiche weiße Haut, die an den Rändern in allen Farben schillert (wie ein Wärmebild),
// vier dicke Arme, ein rundes Gesicht mit Hängebacken, Doppelkinn, schweren Lidern und langen Ohrläppchen in PS2-Flächen. Dahinter dreht sich ein Kranz aus kleinen Gesichtern,
// oben eine Fontäne aus weißem Schaum und Geweihästen. Er hat dieselben Griffe wie früher die Hand (curl, look, red, arm), darum benutzen ihn Altar, Fenster und Wiederbelebung ohne weitere Änderungen.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, shine, v3 } from '../raum/formen.js';

/* ============ HIER STELLST DU DEN HEILIGEN EIN ============ */
const SAINT = { faces: 12, crown: 0.41, spin: 0.12 };          // Zahl der kleinen Gesichter, Radius des Kranzes, Drehtempo
/* ========================================================== */
const { lerp, smoothstep: smooth } = THREE.MathUtils;
/** Wärmebild-Haut: weich und fast weiß. Wo die Geometrie Wärme trägt (Attribut heat, siehe warm), leuchtet sie von innen nach außen
    blau, grün, gelb, rot. Der Rand schimmert leicht. shift und core färben die Gesichter (core = 0: überall bunt) */
export function thermalMaterial(uTime, uHot = { value: 0 }, shift = 0.1, core = 1, flat = false) {
  return new THREE.ShaderMaterial({ defines: flat ? { FLAT: 1 } : {},      // flat = harte Flächen wie auf der PS2
    uniforms: { uTime, uHot, uShift: { value: shift }, uCore: { value: core } },
    vertexShader: 'attribute float heat; varying vec3 vV, vN, vP; varying float vH; void main(){ vP = position; vH = heat; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime, uHot, uShift, uCore; varying vec3 vV, vN, vP; varying float vH;
      vec3 ramp(float h){ vec3 c = mix(vec3(.64, .65, .80), vec3(.95, .52, .78), smoothstep(.02, .2, h)); c = mix(c, vec3(.96, .22, .14), smoothstep(.16, .34, h)); c = mix(c, vec3(1., .80, .10), smoothstep(.32, .48, h)); c = mix(c, vec3(.16, .72, .30), smoothstep(.48, .64, h)); c = mix(c, vec3(.10, .62, .90), smoothstep(.64, .8, h)); return mix(c, vec3(.10, .14, .62), smoothstep(.8, 1., h)); }
      void main(){ vec3 n = normalize(vN), v = normalize(-vV);
        #ifdef FLAT
        n = normalize(cross(dFdx(vV), dFdy(vV)));
        #endif
        float f = 1. - abs(dot(n, v));
        float band = sin(vP.y * 9. + vP.x * 5. - uTime * .8) * .05 + sin(vP.x * 13. + vP.z * 7. + uTime * .5) * .03;
        vec3 rain = .5 + .5 * cos(6.283 * (f * 1.6 + band * 2. + vP.y * .35 + uShift + vec3(0., .33, .67)));
        vec3 c = mix(rain, ramp(clamp(vH + band * smoothstep(.0, .3, vH) + smoothstep(.62, 1., f) * .2, 0., 1.)), uCore);
        float light = .42 + .58 * smoothstep(-.6, .85, dot(n, normalize(vec3(-.35, .75, .55))));                 // weiches Licht von oben, sonst wirkt der Körper flach
        gl_FragColor = vec4(c * light * (.92 + uHot * .25), 1.);
        #include <colorspace_fragment>
      }`,
  });
}
/** Schreibt Wärme in eine Form: fn(x, y, z, u) von 0 (weiß) bis 1 (blauer Kern), u = Lage entlang einer Röhre */
function warm(geo, fn) { const p = geo.attributes.position, uv = geo.attributes.uv, h = new Float32Array(p.count); for (let i = 0; i < p.count; i++) h[i] = Math.max(0, Math.min(1, fn(p.getX(i), p.getY(i), p.getZ(i), uv ? uv.getX(i) : 0))); geo.setAttribute('heat', new THREE.BufferAttribute(h, 1)); return geo; }
const spot = (x, y, z, cx, cy, cz, r) => Math.max(0, 1 - Math.hypot(x - cx, y - cy, z - cz) / r);
/** Körper aus übereinanderliegenden Ellipsen. rings = [Höhe, halbe Breite, halbe Tiefe, Versatz nach vorn], dazwischen weich gerundet. bump(x, y) wölbt die Vorderseite */
function loft(rings, rows = 44, seg = 36, bump = () => 0) {
  const c = new THREE.CatmullRomCurve3(rings.map(([y, a, b]) => v3(a, y, b))), z0 = new THREE.CatmullRomCurve3(rings.map(([y, , , z = 0]) => v3(0, y, z))), pos = [], idx = [], q = v3(0, 0, 0), w = v3(0, 0, 0);
  for (let j = 0; j <= rows; j++) { c.getPoint(j / rows, q); z0.getPoint(j / rows, w); for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, x = Math.sin(a) * q.x, f = Math.cos(a); pos.push(x, q.y, f * q.z + w.z + (f > 0 ? bump(x, q.y) * f : 0)); if (j < rows) { const A = j * seg + i, B = j * seg + (i + 1) % seg; idx.push(A, B, A + seg, B, B + seg, A + seg); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Röhre mit wechselnder Dicke: r(u) gibt den Radius an der Stelle u (0 bis 1) */
function limb(points, r, seg = 40, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points), tube = new THREE.TubeGeometry(curve, seg, 1, radial, false), p = tube.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
  const { tubularSegments: S, radialSegments: Q } = tube.parameters; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S;      // three-raum.js kann die Unterteilung auf dem Handy verringern
    curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(r(u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  tube.computeVertexNormals(); return tube;
}
/** Eine weiche Hand, Breite der Handfläche etwa 1, Finger nach oben (+y), man sieht auf die Seite +z. thumb = Seite des Daumens (1 oder -1).
    bend(k, extra) krümmt die Finger: k > 0 nach vorn, k < 0 nach hinten. Baba und die Hände am Tor benutzen sie */
export function softHand(skin, thumb = 1) {
  const g = new THREE.Group(), add = (to, geo) => { const m = new THREE.Mesh(geo, skin); to.add(m); return m; };
  add(g, warm(loft([[-0.62, 0.2, 0.15], [-0.45, 0.25, 0.17], [-0.2, 0.4, 0.2], [0.1, 0.48, 0.19], [0.36, 0.47, 0.15], [0.52, 0.36, 0.1], [0.56, 0.02, 0.02]], 18, 22), (x, y, z) => spot(x, y, 0, 0, 0.05, 0, 0.5) * 0.5));
  add(g, warm(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1.5, 0.85).rotateZ(-thumb * 0.5).translate(thumb * 0.32, -0.12, 0.04), () => 0));
  const part = (len, r0, r1, from, to) => [limb([v3(0, 0, 0), v3(0, len * 0.5, 0.01), v3(0, len, 0)], (u) => (r0 + (r1 - r0) * u) * (1 + 0.1 * Math.cos(u * Math.PI * 2)), 10, 9), new THREE.SphereGeometry(r1 * 1.1, 10, 8).translate(0, len, 0)].map((q) => warm(q, (x, y) => from + (to - from) * Math.min(1, y / len)));
  const finger = (x, y, len, r, lean) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); a.rotation.z = lean; b.position.y = len * 0.48; g.add(a); a.add(b); part(len * 0.48, r, r * 0.86, 0, 0.38).forEach((q) => add(a, q)); part(len * 0.52, r * 0.86, r * 0.52, 0.38, 0.95).forEach((q) => add(b, q)); return [a, b]; };
  const list = [[0.35, 0.4, 0.92, 0.115, -0.16], [0.12, 0.47, 1.08, 0.122, -0.05], [-0.12, 0.46, 1.02, 0.118, 0.05], [-0.34, 0.38, 0.8, 0.1, 0.17]].map(([x, y, l, r, z]) => finger(thumb * x, y, l, r, thumb * z)), th = finger(thumb * 0.42, -0.08, 0.78, 0.135, -thumb * 0.85);
  return { g, bend(k, extra = () => 0) { list.forEach(([a, b], i) => { const q = k + extra(i); a.rotation.x = q * 0.9; b.rotation.x = q * 1.25; }); th[0].rotation.x = k * 0.35; th[1].rotation.x = k * 0.5; } };
}
/** Arm aus weichen Punkten [x, y, z, Dicke]. Innen läuft ein bunter Streifen entlang, der Ellbogen glüht. side = 1 rechts, -1 links */
export function softArm(points, side, elbow = 0.5) {
  const r = (u) => { const q = u * (points.length - 1), i = Math.min(points.length - 2, Math.floor(q)), f = q - i, k = f * f * (3 - 2 * f); return points[i][3] + (points[i + 1][3] - points[i][3]) * k; };
  const geo = limb(points.map(([x, y, z]) => v3(side * x, y, z)), r, 48, 14), n = geo.attributes.normal, uv = geo.attributes.uv, h = new Float32Array(n.count);
  for (let i = 0; i < n.count; i++) { const u = uv.getX(i), front = Math.max(0, n.getZ(i)), run = Math.sin(Math.min(1, Math.max(0, (u - 0.06) / 0.5)) * Math.PI); h[i] = Math.min(1, front ** 1.6 * run * 0.98 + Math.max(0, 1 - Math.abs(u - elbow) / 0.12) * 0.42 * (1 - front * 0.5)); }
  geo.setAttribute('heat', new THREE.BufferAttribute(h, 1)); return geo;
}
export function makeSaint() {
  const uTime = { value: 0 }, uHot = { value: 0 }, skin = thermalMaterial(uTime, uHot), arm = new THREE.Group(), body = new THREE.Group(), add = (to, geo, mat = skin) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  arm.add(body); body.position.y = 0.12; body.scale.setScalar(0.88);      // höher, damit der Körper über dem Altartisch steht
  // Körper in einem Stück: Der Bauch quillt über die Beine, darüber hängende Brust, schwere Schultern
  const RINGS = [[-0.92, 0.36, 0.28, 0.02], [-0.82, 0.46, 0.38, 0.05], [-0.68, 0.515, 0.46, 0.09], [-0.53, 0.52, 0.49, 0.11], [-0.38, 0.475, 0.44, 0.09], [-0.24, 0.41, 0.35, 0.05], [-0.1, 0.365, 0.275, 0.02], [0.01, 0.29, 0.21], [0.08, 0.2, 0.16], [0.15, 0.15, 0.13], [0.22, 0.12, 0.11]];
  const gauss = (d, r) => Math.exp(-((d / r) ** 2)), bump = (x, y) => 0.085 * gauss(Math.abs(x) - 0.175, 0.105) * gauss(y + 0.17, 0.085) - 0.03 * gauss(Math.abs(x) - 0.17, 0.12) * gauss(y + 0.275, 0.022) - 0.028 * gauss(x, 0.02) * gauss(y + 0.14, 0.1) - 0.085 * gauss(Math.hypot(x, y + 0.56), 0.036) - 0.022 * gauss(y + 0.735, 0.018);
  add(body, warm(loft(RINGS, 74, 52, bump), (x, y, z) => { if (z < -0.02) return Math.max(0, 0.5 - Math.abs(x) * 4) * smooth(y, -0.7, -0.2); const belly = spot(x, y, 0, 0, -0.56, 0, 0.27) * 1.05; return belly; }));
  /** Vorderseite des Körpers an der Stelle x, y */
  const front = (x, y) => { const i = Math.max(1, RINGS.findIndex((q) => q[0] > y)), a = RINGS[i - 1], b = RINGS[i], k = (y - a[0]) / (b[0] - a[0]), w = lerp(a[1], b[1], k), d = lerp(a[2], b[2], k); return lerp(a[3] || 0, b[3] || 0, k) + (d + bump(x, y)) * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); };
  // Schneidersitz: Oberschenkel nach außen, Schienbeine kreuzen sich vorn, dicke Füße
  [[1, 0], [-1, 0.085]].forEach(([s, up]) => { const p = [[0.24, -0.76, 0.12], [0.5, -0.77, 0.3], [0.53, -0.8 + up * 0.4, 0.44], [0.2, -0.82 + up, 0.58], [-0.14, -0.83 + up, 0.6]], th = [0.14, 0.15, 0.125, 0.082, 0.06];
    add(body, warm(limb(p.map(([x, y, z]) => v3(s * x, y, z)), (u) => { const q = u * 4, i = Math.min(3, Math.floor(q)); return lerp(th[i], th[i + 1], q - i); }, 34, 12), (x, y, z) => spot(x, y, z, s * 0.53, -0.76, 0.42, 0.2) * 0.75)); add(body, warm(new THREE.SphereGeometry(0.08, 14, 10).scale(1.75, 0.8, 0.7).rotateZ(s * 0.12).translate(-s * 0.24, -0.815 + up, 0.63), (x, y, z) => spot(x, y, z, -s * 0.24, -0.8 + up, 0.69, 0.12) * 0.62));
    add(body, mergeParts(Array.from({ length: 5 }, (_, i) => new THREE.SphereGeometry(0.036 - i * 0.004, 7, 5).translate(-s * (0.375 - i * 0.006), -0.795 + up + (2 - i) * 0.026, 0.665 - i * 0.012)))); });
  // Gebetskette aus Goldperlen auf Brust und Bauch
  add(body, mergeParts(Array.from({ length: 27 }, (_, i) => { const u = i / 26, a = u * Math.PI, x = -Math.cos(a) * 0.2, y = 0.05 - Math.sin(a) * 0.36; return new THREE.SphereGeometry(i === 13 ? 0.034 : 0.02, 8, 6).translate(x, y, front(x, y) + 0.012); })), shine('gold'));
  // vier Arme: Oberarm nach außen unten, Ellbogen, Unterarm wieder hinauf, die Hände offen auf beiden Seiten
  const UP = [[0.28, -0.05, 0, 0.135], [0.42, -0.12, 0.03, 0.135], [0.555, -0.27, 0.08, 0.115], [0.63, -0.08, 0.13, 0.095], [0.65, 0.14, 0.12, 0.055]], DOWN = [[0.35, -0.24, 0.02, 0.12], [0.51, -0.41, 0.08, 0.12], [0.655, -0.58, 0.16, 0.1], [0.735, -0.39, 0.2, 0.085], [0.755, -0.17, 0.18, 0.05]];
  const limbs = [[1, UP, 0.165], [1, DOWN, 0.15], [-1, UP, 0.165], [-1, DOWN, 0.15]].map(([s, pts, size], n) => {
    const g = new THREE.Group(), [bx, by, bz] = pts[0]; g.position.set(s * bx, by, bz); body.add(g); const local = pts.map(([x, y, z, r]) => [x - bx, y - by, z - bz, r]); add(g, softArm(local, s)); add(g, warm(new THREE.SphereGeometry(pts[0][3] * 1.02, 18, 12), () => 0));
    const [tx, ty, tz] = local.at(-1), hand = softHand(skin, -s); hand.g.position.set(s * (tx + 0.008), ty + size * 0.5, tz); hand.g.scale.setScalar(size); g.add(hand.g); return { g, hand, s, low: n % 2, tilt: -s * 0.22 };
  });
  const faceSkin = thermalMaterial(uTime, uHot, 0.62, 0, true), headSkin = thermalMaterial(uTime, uHot, 0.1, 1, true), white = new THREE.MeshBasicMaterial({ color: '#fff8ee' }), ink = new THREE.MeshBasicMaterial({ color: '#0a0a12' }), lips = new THREE.MeshBasicMaterial({ color: '#c23a62' }), iris = new THREE.MeshBasicMaterial({ color: '#7a3ad0' });
  // Kopf: rund und schwer, unten breiter als oben. Harte Flächen wie auf der PS2
  const head = new THREE.Group(), K = [0.2, 0.215, 0.19]; head.position.set(0, 0.385, 0.05); body.add(head);
  { const g = new THREE.SphereGeometry(1, 18, 13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), jowl = smooth(-y, -0.15, 0.75), cheek = Math.max(0, 1 - Math.hypot(Math.abs(x) - 0.55, y + 0.32, z - 0.76) / 0.55); p.setXYZ(i, (x * K[0] + Math.sign(x) * cheek * 0.03) * (1 + 0.24 * jowl), y * K[1], (z * K[2] + cheek * 0.035) * (1 + 0.08 * jowl)); }
    g.computeVertexNormals(); add(head, warm(g, (x, y, z) => Math.max(spot(Math.abs(x), y, z, 0.135, -0.06, 0.17, 0.085) * 0.5, 0)), headSkin); }
  add(head, warm(new THREE.SphereGeometry(0.1, 12, 7).scale(1.35, 0.62, 0.9).translate(0, -0.185, 0.085), () => 0), headSkin); add(head, warm(new THREE.TorusGeometry(0.15, 0.052, 7, 18).rotateX(Math.PI / 2).scale(1.12, 0.9, 0.95).translate(0, -0.225, 0.015), () => 0), headSkin);      // Kinn und Doppelkinn
  add(head, warm(mergeParts([new THREE.SphereGeometry(0.036, 9, 7).scale(1.1, 0.85, 1).translate(0, -0.035, 0.205), ...[-1, 1].map((q) => new THREE.SphereGeometry(0.023, 7, 5).translate(q * 0.035, -0.042, 0.19)), new THREE.ConeGeometry(0.024, 0.085, 5).translate(0, 0.018, 0.186)]), () => 0.06), headSkin);
  const smile = (y0, dip, w, r, mat, z = 0.196) => add(head, limb([v3(-w, y0, z - 0.022), v3(-w * 0.5, y0 - dip * 0.8, z), v3(0, y0 - dip, z + 0.008), v3(w * 0.5, y0 - dip * 0.8, z), v3(w, y0, z - 0.022)], (u) => r * (0.35 + Math.sin(u * Math.PI) * 0.75), 14, 6), mat);
  smile(-0.085, 0.032, 0.085, 0.013, lips, 0.206); smile(-0.108, 0.024, 0.045, 0.014, lips, 0.2); smile(-0.092, 0.029, 0.088, 0.005, ink, 0.217); [-1, 1].forEach((q) => add(head, new THREE.SphereGeometry(0.011, 5, 4).translate(q * 0.09, -0.08, 0.183), ink));
  // schwere Lider über halb offenen Augen. lid.rotation.x: -0.3 wach, 0.95 zu
  const lids = [-1, 1].map((q) => { const e = new THREE.Group(), lid = new THREE.Group(); e.position.set(q * 0.082, 0.026, 0.158); e.rotation.set(0, q * 0.3, -q * 0.1); e.scale.set(1.25, 0.78, 0.62); head.add(e); add(e, new THREE.SphereGeometry(0.043, 10, 8), white); add(e, new THREE.SphereGeometry(0.022, 8, 6).scale(1, 1, 0.5).translate(0, -0.006, 0.034), iris); add(e, new THREE.SphereGeometry(0.012, 7, 5).scale(1, 1, 0.5).translate(0, -0.006, 0.043), ink); add(e, new THREE.SphereGeometry(0.005, 4, 3).translate(0.008, 0.002, 0.05), white);
    add(lid, warm(new THREE.SphereGeometry(0.049, 11, 5, 0, Math.PI * 2, 0, Math.PI / 2), () => 0.12), headSkin); add(lid, new THREE.TorusGeometry(0.049, 0.005, 4, 16, Math.PI).rotateX(Math.PI / 2), ink); e.add(lid);
    add(head, limb([v3(q * 0.034, 0.1, 0.186), v3(q * 0.08, 0.121, 0.166), v3(q * 0.146, 0.092, 0.124)], (u) => 0.009 * (1.1 - u * 0.75), 10, 5), ink); return lid; });
  // lange Ohrläppchen mit Goldringen
  [-1, 1].forEach((q) => { add(head, warm(mergeParts([new THREE.SphereGeometry(0.05, 8, 7).scale(0.5, 1.25, 0.8).translate(q * 0.212, 0.01, 0), new THREE.SphereGeometry(0.036, 7, 7).scale(0.6, 2, 0.75).translate(q * 0.226, -0.09, 0.01)]), (x, y) => (y < -0.1 ? 0.18 : 0.05)), headSkin); add(head, new THREE.TorusGeometry(0.03, 0.008, 5, 12).translate(q * 0.232, -0.185, 0.012), shine('gold')); });
  // Schneckenlocken und Haarknoten, schillernd
  { const curls = [], N = 120; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) * (2 / N), a = i * 2.39996, q = Math.sqrt(1 - y * y), x = Math.cos(a) * q, z = Math.sin(a) * q; if (y > 0.62 - Math.max(0, -z) * 1.1 && y > -0.35) curls.push(new THREE.SphereGeometry(0.034, 5, 4).translate(x * K[0] * 1.02, y * K[1] * 1.02, z * K[2] * 1.02)); if (y > -0.1) curls.push(new THREE.SphereGeometry(0.024, 5, 4).translate(x * 0.082, 0.225 + y * 0.075, z * 0.082 - 0.01)); } add(head, mergeParts(curls), faceSkin); }
  const red = add(head, new THREE.SphereGeometry(0.017, 7, 5).translate(0, 0.075, 0.189), new THREE.MeshBasicMaterial({ color: '#e0202c' }));      // der rote Punkt auf der Stirn pulsiert
  // Kranz aus kleinen Gesichtern hinter dem Kopf. Er dreht sich, die Gesichter bleiben aufrecht
  const crown = new THREE.Group(); crown.position.set(0, 0.4, -0.13); body.add(crown); const faces = [], pods = [];
  for (let i = 0; i < SAINT.faces; i++) { const a = (i / SAINT.faces) * Math.PI * 2, pod = new THREE.Group(); pod.position.set(Math.sin(a) * SAINT.crown, Math.cos(a) * SAINT.crown, 0); crown.add(pod); pods.push(pod);
    add(pod, new THREE.SphereGeometry(0.095, 7, 5).scale(0.95, 1.2, 0.8)); add(pod, new THREE.ConeGeometry(0.035, 0.11, 4).translate(0, 0.14, -0.01));
    const k = i % 6, f = new THREE.Group(); f.position.set(0, 0, 0.05); pod.add(f); add(f, new THREE.SphereGeometry(0.072, 8, 6).scale(0.92, 1, 0.55), faceSkin);
    add(f, new THREE.TetrahedronGeometry(0.014).scale(1, 1.3, 1).translate(0, -0.006, 0.04), faceSkin);                     // Nase
    const eyes = [-1, 1].map((q) => { const e = new THREE.Group(); e.position.set(q * 0.027, 0.016, 0.033); f.add(e); add(e, new THREE.SphereGeometry(0.017, 6, 4), white); const p = add(e, new THREE.OctahedronGeometry(0.009), ink); p.position.set([0, 0.005, -0.005, 0.003][k % 4], 0.002, 0.012); return e; });
    [-1, 1].forEach((q) => { const tilt = [0.5, -0.4, 0.8, 0.1, -0.7, 0.3][k] * q, b = add(f, new THREE.BoxGeometry(0.03, 0.007, 0.005).rotateZ(tilt), ink); b.position.set(q * 0.028, 0.043, 0.036); });
    add(f, k % 3 === 2 ? new THREE.TorusGeometry(0.01, 0.004, 3, 5).translate(0, -0.03, 0.036) : new THREE.TorusGeometry(0.02, 0.004, 3, 5, Math.PI * 0.8).rotateZ(Math.PI * 1.1).translate(0, -0.018, 0.036), ink);      // Mund
    faces.push({ eyes, k }); }
  add(crown, new THREE.TorusGeometry(SAINT.crown, 0.034, 8, 44).translate(0, 0, -0.06)); add(crown, mergeParts([0.33, 0.49].map((R) => new THREE.TorusGeometry(R, 0.009, 5, 48).translate(0, 0, -0.06))), shine('gold'));
  // Fontäne: weiße Schaumballen steigen aus dem Kranz, schillernde Geweihäste greifen nach außen
  const foam = new THREE.Group(); foam.position.y = 0.68; body.add(foam);
  const puffs = Array.from({ length: 9 }, (_, i) => { const m = add(foam, new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.018, 2)); m.userData = { a: i * 2.4, h: (i / 9) * 0.34, r: 0.03 + (i % 4) * 0.02 }; return m; });
  const antlers = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, s = Math.cos(a) > 0 ? 1 : -1, dir = v3(Math.cos(a), 0, Math.sin(a) * 0.5), pts = [v3(0, 0, 0), dir.clone().multiplyScalar(0.08).add(v3(0, 0.12, 0)), dir.clone().multiplyScalar(0.2).add(v3(0, 0.2, 0)), dir.clone().multiplyScalar(0.3).add(v3(0, 0.33, 0))];
    const g = new THREE.Group(); g.position.y = 0.06; foam.add(g); add(g, limb(pts, (u) => 0.02 * (1 - u * 0.75), 20, 6)); add(g, limb([pts[2], pts[2].clone().add(v3(s * 0.06, 0.1, 0)), pts[2].clone().add(v3(s * 0.04, 0.17, 0))], (u) => 0.012 * (1 - u * 0.8), 10, 5)); antlers.push(g); }
  let tNow = 0;
  return {
    arm, skins: [], face: crown, red, flare: 0,                    // flare = zusätzliches Glühen beim Neustart
    /** halbe Breite, halbe Tiefe und Versatz nach vorn des Körpers in Höhe y, für die Reife der Räume (altar.js) */
    girth(y) { const q = (y - body.position.y) / body.scale.y, i = Math.max(1, RINGS.findIndex((r) => r[0] > q)), [a, b] = [RINGS[i - 1], RINGS[i]], k = (q - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((n) => lerp(a[n] || 0, b[n] || 0, k) * body.scale.x); },
    /** fist = 0 Arme oben und Finger offen, 1 Arme gesenkt und Finger eingerollt */
    curl(fist, extra = () => 0) {
      limbs.forEach((l, n) => { l.g.rotation.z = l.s * (lerp(0.02, l.low ? -0.12 : -0.34, fist) + Math.sin(tNow * 0.9 + n * 1.3) * 0.035); l.g.rotation.x = fist * 0.25; l.hand.bend(lerp(0.12, 1.25, fist), (i) => extra(i) + Math.sin(tNow * 1.3 + i * 0.7 + n) * 0.07 * (1 - fist)); l.hand.g.rotation.z = l.tilt - l.s * Math.sin(tNow * 1.1 + n) * 0.07; });
      foam.scale.setScalar(lerp(0.62, 0.25, fist)); antlers.forEach((g) => { g.scale.setScalar(lerp(1, 0.4, fist)); });
    },
    /** Augen der Gesichter: shut = 1 alle zu. Dazu dreht sich der Kranz und die Fontäne bewegt sich */
    look(t, shutK = 0) {
      tNow = t; uTime.value = t; uHot.value = 0.3 * (1 - shutK) + this.flare; crown.rotation.z = t * SAINT.spin; pods.forEach((q) => { q.rotation.z = -crown.rotation.z; });
      head.rotation.set(Math.sin(t * 0.8) * 0.03 + shutK * 0.12, Math.sin(t * 0.43) * 0.12, Math.sin(t * 0.6) * 0.035); { const wink = Math.sin(t * 0.9) > 0.985; lids.forEach((l) => { l.rotation.x += ((wink ? 0.95 : lerp(-0.12, 0.95, shutK)) - l.rotation.x) * 0.35; }); }
      faces.forEach(({ eyes }, i) => { const blink = Math.sin(t * 1.3 + i * 2.1) > 0.97, lid = blink ? 0.12 : lerp(1, 0.12, shutK); eyes.forEach((e) => { e.scale.y = lid; }); });
      puffs.forEach((m) => { const { a, h, r } = m.userData, q = (h + t * 0.08) % 0.34; m.position.set(Math.cos(a + t * 0.7) * r, q * (1 - shutK * 0.6), Math.sin(a + t * 0.7) * r); m.scale.setScalar(0.7 + Math.sin((q / 0.34) * Math.PI) * 0.6); });
      antlers.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i) * 0.12; g.rotation.x = Math.sin(t * 0.7 + i * 1.3) * 0.1; });
    },
  };
}
