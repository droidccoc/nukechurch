// Maria am Altar: Sie steht auf der Mondsichel zwischen Rosen, in weißem Kleid und blauem Sternenmantel, mit Schleier, leuchtendem Herz und einem Kranz aus zwölf Sternen.
// Schläft sie, sind die Hände gefaltet und die Augen zu. Ist sie wach, breitet sie die Arme aus. Haut wie ein Wärmebild, Stoff in harten PS2-Flächen, die an den Rändern schillern.
// Griffe wie früher bei der Hand (curl, look, red, arm), darum benutzen sie Altar, Fenster und Wiederbelebung ohne weitere Änderungen. Arme und Haut benutzt auch das Tor (orchidee.js).
import * as THREE from '../raum/three-raum.js';
import { mergeParts, shine, v3 } from '../raum/formen.js';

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
    bend(k, extra) krümmt die Finger: k > 0 nach vorn, k < 0 nach hinten. Maria und die Hände am Tor benutzen sie */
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
/** Stoffbahn um eine senkrechte Achse. rings = [Höhe, halbe Breite, halbe Tiefe, Versatz nach vorn, Öffnung vorn im Bogenmaß], folds = wie tief die Falten unten sind */
function drape(rings, seg, folds, count) {
  const n = rings.length - 1, rows = n * 4, pos = [], idx = [], at = (r) => { const q = (r / rows) * n, i = Math.min(n - 1, Math.floor(q)), k = smooth(q - i, 0, 1) * 0.5 + (q - i) * 0.5; return [0, 1, 2, 3, 4].map((c) => lerp(rings[i][c] || 0, rings[i + 1][c] || 0, k)); };
  for (let r = 0; r <= rows; r++) { const [y, w, d, z, gap] = at(r), deep = folds * smooth(-y, -0.25, 0.6); for (let i = 0; i <= seg; i++) { const a = gap + (i / seg) * (Math.PI * 2 - gap * 2), f = 1 + deep * Math.sin(a * count) + deep * 0.5 * Math.sin(a * count * 2.3 + y * 9); pos.push(Math.sin(a) * w * f, y, Math.cos(a) * d * f + z); if (r < rows && i < seg) { const A = r * (seg + 1) + i, B = A + seg + 1; idx.push(A, B, A + 1, A + 1, B, B + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, edge: (side) => Array.from({ length: rows + 1 }, (_, r) => { const k = (r * (seg + 1) + (side > 0 ? 0 : seg)) * 3; return v3(pos[k], pos[k + 1], pos[k + 2]); }), point: (r, i) => { const k = (Math.round(r * rows) * (seg + 1) + Math.round(i * seg)) * 3; return v3(pos[k], pos[k + 1], pos[k + 2]); } };
}
/** Stoff in harten PS2-Flächen, der an den Rändern schillert. low und high = Farbe im Schatten und im Licht, inner = Futter */
const cloth = (uTime, uHot, low, high, inner = low) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime, uHot, uLow: { value: new THREE.Color(low) }, uHigh: { value: new THREE.Color(high) }, uIn: { value: new THREE.Color(inner) } },
  vertexShader: 'varying vec3 vV, vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform float uTime, uHot; uniform vec3 uLow, uHigh, uIn; varying vec3 vV, vP;
    void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); if (dot(n, v) < 0.) n = -n; float f = 1. - dot(n, v), l = smoothstep(-.35, .95, dot(n, normalize(vec3(-.35, .7, .6))));
      vec3 c = mix(uLow, uHigh, l); if (!gl_FrontFacing) c = mix(uIn * .55, uIn, l);
      vec3 rain = .5 + .5 * cos(6.283 * (f * 1.3 + vP.y * .5 - uTime * .05 + vec3(0., .33, .67))); c = mix(c, rain, smoothstep(.45, 1., f) * .38);
      gl_FragColor = vec4(c * (.95 + uHot * .22), 1.);
      #include <colorspace_fragment>
    }` });
const starShape = (r, inner = 0.42) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? r * inner : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return s; };
/** Maria steht auf der Mondsichel in einem Kreis aus Rosen */
export function makeMary() {
  const uTime = { value: 0 }, uHot = { value: 0 }, skin = thermalMaterial(uTime, uHot), soft = thermalMaterial(uTime, uHot), lidSkin = thermalMaterial(uTime, uHot, 0.1, 1), arm = new THREE.Group(), body = new THREE.Group(), add = (to, geo, mat = skin) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; }; arm.add(body);
  const dress = cloth(uTime, uHot, '#8a62a4', '#f2dfe2', '#7fb0f0'), blue = cloth(uTime, uHot, '#14246e', '#5f9cf0', '#3f63cf'), linen = cloth(uTime, uHot, '#c4b4d0', '#ffffff'), gold = shine('gold'), white = new THREE.MeshBasicMaterial({ color: '#fffaf4' }), ink = new THREE.MeshBasicMaterial({ color: '#2a1424' }), lips = new THREE.MeshBasicMaterial({ color: '#b8405e' }), lipLow = new THREE.MeshBasicMaterial({ color: '#dc6a82' }), iris = new THREE.MeshBasicMaterial({ color: '#3f86e8' }), amber = new THREE.MeshBasicMaterial({ color: '#f0a020' }), shade = new THREE.MeshBasicMaterial({ color: '#7a3a5a' }), brow = new THREE.MeshBasicMaterial({ color: '#5a3228' });
  // Kleid, Gürtel, Mantel mit Goldsaum und Sternen. Der Mantel ist zugleich der Schleier über dem Kopf
  const MANTLE = [[0.668, 0.004, 0.004, -0.015, 0], [0.655, 0.075, 0.07, -0.015, 0], [0.63, 0.13, 0.12, -0.014, 0], [0.585, 0.16, 0.148, -0.012, 0.6], [0.49, 0.176, 0.16, -0.012, 0.86], [0.41, 0.172, 0.158, -0.014, 0.88], [0.335, 0.172, 0.15, -0.01, 0.78], [0.285, 0.23, 0.15, 0, 0.8], [0.21, 0.275, 0.16, -0.01, 1.3], [0.1, 0.295, 0.165, -0.03, 1.62], [-0.06, 0.315, 0.185, -0.03, 1.55], [-0.2, 0.34, 0.215, -0.01, 1.2], [-0.42, 0.385, 0.255, 0, 0.82], [-0.635, 0.45, 0.31, 0, 0.66]];
  add(body, drape([[0.335, 0.05, 0.05], [0.285, 0.085, 0.075], [0.23, 0.165, 0.11], [0.13, 0.158, 0.122], [0.03, 0.128, 0.105], [-0.12, 0.158, 0.13], [-0.36, 0.215, 0.175], [-0.64, 0.29, 0.235]], 66, 0.13, 11).g, dress);
  add(body, mergeParts([new THREE.TorusGeometry(0.13, 0.014, 6, 30).rotateX(Math.PI / 2).scale(1, 1, 0.83).translate(0, 0.03, 0), ...[-1, 1].map((s) => new THREE.CapsuleGeometry(0.012, 0.26, 3, 6).rotateZ(s * 0.09).translate(s * 0.022, -0.12, 0.135))]), new THREE.MeshBasicMaterial({ color: '#8fc0ff' }));
  const mantle = drape(MANTLE, 66, 0.075, 13); add(body, mantle.g, blue); [1, -1].forEach((s) => { const e = mantle.edge(s).filter((_, i) => i > 9); add(body, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e), 70, 0.0075, 5, false), gold); });
  { const stars = []; for (let r = 0; r < 8; r++) for (let i = 0; i < 14; i++) { if ((i + r) % 2) continue; const e = (i + 0.7) / 14.4, p = mantle.point(0.47 + r * 0.066, e < 0.5 ? e * e * 2 : 1 - (1 - e) ** 2 * 2), out = v3(p.x, 0, p.z).normalize(); stars.push(new THREE.ExtrudeGeometry(starShape(0.02), { depth: 0.003, bevelEnabled: false }).rotateY(Math.atan2(out.x, out.z)).translate(p.x + out.x * 0.012, p.y, p.z + out.z * 0.012)); } add(body, mergeParts(stars), gold); }
  // weißes Tuch unter dem Mantel
  add(body, drape([[0.632, 0.06, 0.06, 0, 0], [0.617, 0.108, 0.104, -0.004, 0], [0.58, 0.138, 0.131, 0, 0.5], [0.545, 0.148, 0.141, 0, 0.7], [0.48, 0.152, 0.146, 0, 0.74], [0.4, 0.146, 0.142, 0, 0.7], [0.335, 0.12, 0.12, 0.006, 0.36], [0.295, 0.118, 0.115, 0.012, 0.02], [0.262, 0.128, 0.118, 0.014, 0]], 40, 0.02, 9).g, linen);
  // Kopf: junges, schmales Gesicht mit großen Augen, leicht geneigt, sanftes Lächeln. Das dritte Auge steht aufrecht auf der Stirn
  const head = new THREE.Group(), K = [0.115, 0.148, 0.12]; head.position.set(0, 0.458, 0.02); head.scale.setScalar(1.08); body.add(head);
  { const g = new THREE.SphereGeometry(1, 28, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), chin = smooth(-y, 0.05, 1), cheek = Math.max(0, 1 - Math.hypot(Math.abs(x) - 0.52, y + 0.2, z - 0.8) / 0.5), socket = z > 0 ? Math.max(0, 1 - Math.hypot((Math.abs(x) - 0.42) / 1.4, y - 0.1) / 0.24) : 0; p.setXYZ(i, x * K[0] * (1 - 0.34 * chin * chin - 0.06 * chin) + Math.sign(x) * cheek * 0.005, y * K[1] * (y < 0 ? 1.02 : 1), z * K[2] * (1 - 0.06 * chin) + cheek * 0.006 - socket * 0.008); }
    g.computeVertexNormals(); add(head, warm(g, (x, y, z) => spot(Math.abs(x), y, z, 0.07, -0.032, 0.09, 0.04) * 0.24 + 0.045), soft); }
  add(body, warm(new THREE.CylinderGeometry(0.04, 0.052, 0.13, 12).translate(0, 0.31, 0.012), () => 0.05), soft);
  const line = (pts, r, mat, to = head) => add(to, limb(pts.map((q) => v3(...q)), (u) => r * (0.3 + Math.sin(u * Math.PI) * 0.8), 14, 6), mat);
  add(head, warm(limb([v3(0, 0.034, 0.112), v3(0, 0.004, 0.121), v3(0, -0.024, 0.13), v3(0, -0.034, 0.1285)], (u) => 0.0055 + 0.0058 * u, 12, 8), () => 0.06), soft); add(head, warm(mergeParts([new THREE.SphereGeometry(0.0118, 9, 7).translate(0, -0.032, 0.127), ...[-1, 1].map((q) => new THREE.SphereGeometry(0.0072, 7, 5).translate(q * 0.0115, -0.035, 0.1195))]), () => 0.08), soft);
  [-1, 1].forEach((q) => add(head, new THREE.SphereGeometry(0.0026, 5, 4).translate(q * 0.007, -0.0425, 0.1235), shade));
  // Mund: geschwungene Oberlippe, volle Unterlippe, feine Linie dazwischen
  line([[-0.031, -0.0685, 0.1015], [-0.017, -0.0655, 0.1125], [-0.006, -0.0628, 0.1185], [0, -0.0645, 0.119], [0.006, -0.0628, 0.1185], [0.017, -0.0655, 0.1125], [0.031, -0.0685, 0.1015]], 0.0058, lips); line([[-0.024, -0.0735, 0.105], [-0.01, -0.0785, 0.1145], [0, -0.0795, 0.1165], [0.01, -0.0785, 0.1145], [0.024, -0.0735, 0.105]], 0.0078, lipLow); line([[-0.033, -0.0675, 0.101], [-0.014, -0.0705, 0.1165], [0, -0.0708, 0.1225], [0.014, -0.0705, 0.1165], [0.033, -0.0675, 0.101]], 0.0017, shade);
  /** Ein Auge der Größe r. lids = Lider mit Drehrichtung: 1 von oben, -1 von unten */
  const eye = (x, y, z, turn, tilt, r, col, both) => { const e = new THREE.Group(); e.position.set(x, y, z); e.rotation.set(both ? -0.4 : 0.04, turn, tilt); e.scale.set(1.42, 0.86, 0.58); head.add(e);
    add(e, new THREE.SphereGeometry(r, 16, 12), white); add(e, new THREE.SphereGeometry(r * 0.6, 14, 8).scale(1, 1.25, 0.42).translate(0, 0, r * 0.74), shade); add(e, new THREE.SphereGeometry(r * 0.53, 14, 8).scale(1, 1.25, 0.42).translate(0, 0, r * 0.8), col); add(e, new THREE.SphereGeometry(r * 0.27, 9, 6).scale(1, 1.25, 0.42).translate(0, 0, r * 0.94), ink); add(e, mergeParts([new THREE.SphereGeometry(r * 0.12, 6, 5).translate(r * 0.18, r * 0.2, r * 0.99), new THREE.SphereGeometry(r * 0.07, 5, 4).translate(-r * 0.2, -r * 0.2, r * 0.99)]), white);
    return (both ? [1, -1] : [1]).map((dir) => { const lid = new THREE.Group(), g = new THREE.SphereGeometry(r * 1.2, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2); if (dir < 0) g.rotateX(Math.PI); add(lid, warm(g, () => 0.1), lidSkin); add(lid, new THREE.TorusGeometry(r * 1.2, r * 0.085, 5, 22, Math.PI).rotateX(Math.PI / 2), ink); e.add(lid); return { lid, dir }; }); };
  const lids = [-1, 1].flatMap((q) => { line([[q * 0.066, 0.004, 0.098], [q * 0.081, 0.013, 0.088], [q * 0.091, 0.021, 0.077]], 0.0028, ink); line([[q * 0.024, 0.041, 0.1135], [q * 0.045, 0.0525, 0.1075], [q * 0.069, 0.0495, 0.092], [q * 0.088, 0.035, 0.073]], 0.0034, brow); return eye(q * 0.0465, 0.004, 0.0925, q * 0.36, q * 0.06, 0.0245, iris); });
  const third = eye(0, 0.078, 0.0955, 0, Math.PI / 2, 0.0265, amber, true);
  [-1, 1].forEach((q) => line([[q * 0.002, 0.139, 0.052], [q * 0.05, 0.121, 0.052], [q * 0.092, 0.06, 0.05], [q * 0.104, -0.02, 0.03]], 0.013, new THREE.MeshBasicMaterial({ color: '#5a3220' })));      // Haaransatz unter dem Tuch
  // Herz auf der Brust mit Strahlen und Flamme. Es pocht (red)
  const heart = new THREE.Group(); heart.position.set(0, 0.145, 0.15); body.add(heart);
  const hs = new THREE.Shape(); hs.moveTo(0, -0.05); hs.bezierCurveTo(-0.075, 0.0, -0.05, 0.055, 0, 0.022); hs.bezierCurveTo(0.05, 0.055, 0.075, 0.0, 0, -0.05);
  add(heart, mergeParts(Array.from({ length: 16 }, (_, i) => new THREE.ConeGeometry(0.0055, i % 2 ? 0.045 : 0.075, 4).translate(0, i % 2 ? 0.07 : 0.085, -0.008).rotateZ((i / 16) * Math.PI * 2))), gold); add(heart, new THREE.ConeGeometry(0.014, 0.05, 5).translate(0, 0.05, 0.004), new THREE.MeshBasicMaterial({ color: '#ffb030' }));
  const red = add(heart, new THREE.ExtrudeGeometry(hs, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.006, bevelSegments: 2, curveSegments: 7 }), new THREE.MeshBasicMaterial({ color: '#e0202c' }));
  // Arme: Oberarm und weiter Ärmel, die Hände finden ihr Ziel selbst (reach)
  const UP = 0.215, LOW = 0.24, X = v3(0, 1, 0), arms = [1, -1].map((s) => {
    const upper = add(body, new THREE.CylinderGeometry(0.05, 0.056, UP, 9).translate(0, UP / 2, 0), dress), low = add(body, new THREE.CylinderGeometry(0.07, 0.044, LOW * 0.84, 11, 1, true).translate(0, LOW * 0.42, 0), dress), cuff = add(low, new THREE.TorusGeometry(0.07, 0.007, 5, 20).rotateX(Math.PI / 2).translate(0, LOW * 0.84, 0), gold), joint = add(body, new THREE.SphereGeometry(0.056, 9, 7), dress), hand = softHand(skin, -s); hand.g.scale.setScalar(0.088); body.add(hand.g);
    const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -s * Math.PI / 2, 0)), wide = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, -s * 2.05)), a = v3(s * 0.165, 0.205, 0.01), b = v3(0, 0, 0), h = v3(0, 0, 0), d = v3(0, 0, 0), side = v3(0, 0, 0);
    return { hand, cuff, reach(k, up, t) { h.set(s * lerp(0.031, 0.43, k), lerp(0.03, 0.0 + up * 0.3, k) + Math.sin(t * 1.1 + s) * 0.006, lerp(0.225, 0.2, k)); d.copy(h).sub(a); const L = Math.min(UP + LOW - 0.004, d.length()); d.normalize(); const x = (UP * UP - LOW * LOW + L * L) / (2 * L), q = Math.sqrt(Math.max(0, UP * UP - x * x)); side.set(s * 0.5, -1, 0.3); side.addScaledVector(d, -side.dot(d)).normalize(); b.copy(a).addScaledVector(d, x).addScaledVector(side, q);
      upper.position.copy(a); upper.quaternion.setFromUnitVectors(X, d.copy(b).sub(a).normalize()); joint.position.copy(b); low.position.copy(b); low.quaternion.setFromUnitVectors(X, d.copy(h).sub(b).normalize()); hand.g.quaternion.slerpQuaternions(flat, wide, k); if (up) hand.g.rotateZ(s * up * 1.3 * k); hand.g.position.copy(h).addScaledVector(d, 0.03); } };
  });
  // Heiligenschein: Strahlen, Goldreif und zwölf Sterne
  const crown = new THREE.Group(); crown.position.set(0, 0.48, -0.15); body.add(crown); const stars = [];
  add(crown, mergeParts(Array.from({ length: 36 }, (_, i) => new THREE.ConeGeometry(0.009, i % 3 ? 0.13 : 0.2, 4).translate(0, i % 3 ? 0.27 : 0.305, -0.012).rotateZ((i / 36) * Math.PI * 2))), gold); add(crown, mergeParts([0.205, 0.335].map((R) => new THREE.TorusGeometry(R, 0.009, 6, 52))), gold);
  const starMat = new THREE.MeshBasicMaterial({ color: '#fff6c8' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, m = add(crown, new THREE.ExtrudeGeometry(starShape(0.042), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }), starMat); m.position.set(Math.sin(a) * 0.335, Math.cos(a) * 0.335, 0.012); stars.push(m); }
  // Mondsichel und Rosen zu ihren Füßen
  add(body, limb(Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (1.06 + (i / 14) * 0.88); return v3(Math.cos(a) * 0.5, -0.34 + Math.sin(a) * 0.27, 0.26); }), (u) => 0.052 * Math.sin(u * Math.PI) ** 0.8 + 0.003, 40, 8), gold);
  const PINK = ['#e8305a', '#ff8ab0', '#fff0e8'].map((c) => cloth(uTime, uHot, new THREE.Color(c).multiplyScalar(0.42), c)); PINK.forEach((m, j) => { const parts = []; for (let i = j; i < 15; i += 3) { const a = (i / 15) * Math.PI * 2 + 0.2, x = Math.sin(a) * 0.49, z = Math.cos(a) * 0.4, R = 0.066 + (i % 4) * 0.008; for (let k = 0; k < 7; k++) { const b = k * 2.4, q = k * 0.0065; parts.push(new THREE.SphereGeometry(R * (0.62 - k * 0.035), 6, 4).scale(1, 0.75, 0.55).rotateY(-b).translate(x + Math.sin(b) * (R * 0.75 - q), -0.625 + k * 0.008, z + Math.cos(b) * (R * 0.75 - q))); } } add(body, mergeParts(parts), m); });
  let tNow = 0, wake = 0, inner = 0.02, up = 0; const pose = { k: 0 };
  return {
    arm, skins: [], face: crown, red, flare: 0,                    // flare = zusätzliches Glühen bei der Wiederbelebung, dabei hebt sie die Arme
    /** fist = 1 Hände gefaltet zum Gebet, 0 Arme offen */
    curl(fist, extra = () => 0) { pose.k = smooth(1 - fist, 0.05, 0.9); up += (Math.min(1, this.flare) - up) * 0.12; arms.forEach((l) => { l.reach(pose.k, up, tNow); l.hand.bend(lerp(0.02, 0.16, pose.k), (i) => extra(i) * 0.5 * pose.k); }); },
    /** shut = 1 Augen zu. Dazu dreht sich der Sternenkranz, und das Herz pocht */
    look(t, shutK = 0) {
      tNow = t; uTime.value = t; uHot.value = 0.25 * (1 - shutK) + this.flare; crown.rotation.z = t * 0.1; stars.forEach((m, i) => { m.rotation.z = -crown.rotation.z; m.scale.setScalar(0.85 + 0.25 * Math.sin(t * 2.2 + i * 1.7) + this.flare * 0.25); });
      head.rotation.set(0.1 + shutK * 0.16 - up * 0.3 + Math.sin(t * 0.7) * 0.015, Math.sin(t * 0.37) * 0.07, 0.07 + Math.sin(t * 0.5) * 0.02); const blink = Math.sin(t * 0.8) > 0.988; wake += ((blink ? 0.95 : lerp(-0.34, 0.5, shutK)) - wake) * 0.3; lids.forEach(({ lid }) => { lid.rotation.x = wake; });
      // Das dritte Auge geht nach den anderen auf und blinzelt für sich, bei der Wiederbelebung steht es weit offen
      const gaze = Math.sin(t * 0.53 + 2) > 0.985 ? 0.02 : lerp(-0.72, 0.02, smooth(shutK, 0, 0.35)) - this.flare * 0.15; inner += (gaze - inner) * 0.16; third.forEach(({ lid, dir }) => { lid.rotation.x = inner * dir; }); amber.color.setRGB(0.94 + this.flare * 0.3, 0.63 + 0.08 * Math.sin(t * 2.6) + this.flare * 0.3, 0.13 + this.flare * 0.3);
      heart.scale.setScalar(1 + Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) * 0.14 + this.flare * 0.2);
    },
  };
}
