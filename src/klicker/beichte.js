// Rechts vom Startplatz, in einer Tiefsee-Kammer (kammer.js): Dort schwebt Schwester Hesper, ein gläserner Tintenfisch (nach einem Bild des Nutzers),
// und hält mit zwei Armen das Quest-Buch. Durchsichtiger Mantel mit Flossen, innen ein weißer Strang und eine orange Drüse, große Augen,
// acht Arme mit Häuten dazwischen, orangen Punkten und Saugnäpfen. Mitte bei (0, 0, 0), man schaut aus +z darauf.
import * as THREE from '../raum/three-raum.js';
import { makeCanvas, mergeParts, toTex, v3 } from '../raum/formen.js';

const { lerp } = THREE.MathUtils;
const PAGE = { w: 1.19, h: 0.82 }, FOLD = 0.16;   // FOLD: so weit steigen die Seiten vom Falz an          // Doppelseite des Buchs; die Seiten legt main.js als HTML darauf

export function buildConfessor() {
  const g = new THREE.Group(), uTime = { value: 0 }, add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const lit = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: emissive ? color : 0x000000, emissiveIntensity: emissive });
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  /** Glas wie beim Tintenfisch im Bild: innen fast unsichtbar, an den Rändern hell, ein feiner Schimmer läuft hindurch */
  const glass = (inner, rim, a) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uIn: { value: new THREE.Color(inner) }, uRim: { value: new THREE.Color(rim) }, uA: { value: a } },
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; vN = normalMatrix * normal; vP = position; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uIn, uRim; uniform float uA, uTime; varying vec3 vN, vV, vP;
      void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(-vV))), 1.6), s = .5 + .5 * sin(vP.y * 14. - uTime * 1.5);
        gl_FragColor = vec4(mix(uIn, uRim, f) + uRim * s * .08, uA + f * .7);
        #include <colorspace_fragment>
      }`,
  });
  const squid = new THREE.Group(); squid.position.set(0, 0, -0.15); g.add(squid);
  // Mantel mit Flossen, innen Strang und Drüse
  const mantle = add(squid, new THREE.LatheGeometry([[0, 2.55], [0.12, 2.45], [0.3, 2.15], [0.42, 1.7], [0.44, 1.25], [0.38, 0.95], [0.3, 0.82]].map(([x, y]) => new THREE.Vector2(x, y)), 24).scale(1, 1, 0.8), glass(0x2a1a5a, 0xf0e4ff, 0.12));
  const fins = [-1, 1].map((s) => { const f = new THREE.Group(); f.position.set(s * 0.36, 2.0, -0.05); squid.add(f);
    add(f, new THREE.CircleGeometry(0.55, 24).scale(0.8, 1.05, 1).translate(s * 0.4, 0, 0), glass(0x060a30, 0x6a7ad0, 0.5));
    add(f, mergeParts([[0.62, -0.35], [0.7, 0.15], [0.5, 0.5], [0.3, -0.62]].map(([x, y]) => new THREE.SphereGeometry(0.045, 6, 4).scale(1.4, 1, 0.4).translate(s * x, y, 0.02))), glow(0xff6a2a));
    return f; });
  add(squid, new THREE.CylinderGeometry(0.05, 0.08, 1.35, 8).translate(0, 1.65, 0), glow(0xffffff, 0.55));
  add(squid, new THREE.SphereGeometry(0.1, 10, 8).scale(1, 2.2, 0.8).translate(0, 1.42, 0.06), glow(0xff8a2a, 0.9));
  add(squid, mergeParts([-1, 1].map((s) => new THREE.TorusGeometry(0.16, 0.025, 5, 16).scale(0.7, 1.6, 1).translate(s * 0.15, 1.75, 0))), glow(0xffffff, 0.3));
  // Kopf mit großen Augen
  add(squid, new THREE.SphereGeometry(0.3, 16, 12).scale(1.15, 0.8, 0.9).translate(0, 0.72, 0), glass(0x3a2a6a, 0xffffff, 0.2));
  // Augen wie im Bild: gläserne Kugeln mit silbrig-rosa Iris, außen ein oranger Rand, innen eine waagrechte Tintenfisch-Pupille in W-Form, die weit und eng wird
  const iris = (() => { const S = 128, [c, q] = makeCanvas(S, S), m = S / 2, gr = q.createRadialGradient(m, m, 4, m, m, m);
    gr.addColorStop(0, '#3a2440'); gr.addColorStop(0.35, '#b8a8d0'); gr.addColorStop(0.62, '#f2e8ff'); gr.addColorStop(0.82, '#ffb070'); gr.addColorStop(0.93, '#ff5a1a'); gr.addColorStop(1, '#5a1020'); q.fillStyle = gr; q.fillRect(0, 0, S, S);
    q.strokeStyle = 'rgba(255,255,255,.35)'; q.lineWidth = 1.5; for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2, r0 = m * (0.3 + (k % 3) * 0.04); q.beginPath(); q.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); q.lineTo(m + Math.cos(a) * m * 0.8, m + Math.sin(a) * m * 0.8); q.stroke(); }
    return toTex(c); })();
  const pupilShape = new THREE.Shape(); [[-1, 0.1], [-0.55, -0.45], [-0.2, -0.2], [0, -0.55], [0.2, -0.2], [0.55, -0.45], [1, 0.1], [0.5, 0.32], [0, 0.18], [-0.5, 0.32]].forEach(([x, y], k) => pupilShape[k ? 'lineTo' : 'moveTo'](x, y)); pupilShape.closePath();
  const ringMat = glow(0xff6a2a), pupils = [], eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.21, 0.73, 0.15); e.rotation.y = s * 0.28; squid.add(e);
    add(e, new THREE.SphereGeometry(0.115, 18, 14), glass(0x1a1028, 0xffffff, 0.35));                                       // Glaskugel
    add(e, new THREE.CircleGeometry(0.088, 28).translate(0, 0, 0.088), new THREE.MeshBasicMaterial({ map: iris }));       // Iris liegt flach vorn in der Kugel
    pupils.push(add(e, new THREE.ShapeGeometry(pupilShape).scale(0.05, 0.05, 1).translate(0, 0, 0.09), glow(0x0a0410)));
    add(e, new THREE.TorusGeometry(0.11, 0.008, 5, 28), ringMat);
    add(e, mergeParts([new THREE.CircleGeometry(0.018, 10).translate(-0.035, 0.04, 0.113), new THREE.CircleGeometry(0.008, 8).translate(0.03, -0.03, 0.113)]), glow(0xffffff));   // Lichtpunkte
    return e; });
  // Arme: sechs hängen herab, zwei halten das Buch. Dazwischen dünne Häute, darauf orange Punkte und Saugnäpfe
  const book = new THREE.Group(); book.position.set(0, 0.12, 0.55); book.rotation.x = -0.22; g.add(book); book.updateMatrixWorld();
  const armMat = glass(0x4a3a8a, 0xf0e0ff, 0.28), spots = [], dots = [];
  const tube = (pts, r0, r1) => { const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 40, 1, 7, false), p = geo.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
    const { tubularSegments: S, radialSegments: Q } = geo.parameters; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(lerp(r0, r1, u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
    geo.computeVertexNormals(); for (let k = 1; k < 30; k++) { const u = k / 30, pt = curve.getPointAt(u); dots.push(pt.x, pt.y, pt.z + lerp(r0, r1, u)); if (k < 12 && k % 3 === 1) spots.push(new THREE.SphereGeometry(0.035, 6, 4).translate(pt.x, pt.y, pt.z + 0.02)); } return geo; };
  const hang = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k, i) => { const x = k * 0.07, out = k * 0.42, len = 1.05 + (i % 3) * 0.18;      // weit gespreizt, damit sie neben dem Buch zu sehen sind
    return [v3(x, 0.55, -0.05), v3(x + out * 0.45, 0.3, -0.02), v3(x + out, -0.15, 0), v3(x + out * 1.15, -len + 0.35, 0.02), v3(x + out * 0.95 + (k > 0 ? -0.18 : 0.18), -len, 0.06)]; });
  const arms = hang.map((pts) => { const a = new THREE.Group(); a.position.copy(pts[0]); squid.add(a); add(a, tube(pts.map((p) => p.clone().sub(pts[0])), 0.06, 0.012), armMat); return a; });
  [-1, 1].forEach((s) => { const to = book.localToWorld(v3(s * (PAGE.w / 2 + 0.06), -0.12, -0.03)).sub(squid.position), from = v3(s * 0.14, 0.55, 0.08);
    add(squid, tube([from, v3(s * 0.4, 0.25, 0.35), to, to.clone().add(v3(-s * 0.08, 0.08, 0.07))], 0.065, 0.025), armMat); });
  // Häute zwischen den hängenden Armen, oben breit, nach unten auslaufend
  { const pos = [], idx = []; for (let i = 0; i < hang.length - 1; i++) { const a = new THREE.CatmullRomCurve3(hang[i]), b = new THREE.CatmullRomCurve3(hang[i + 1]), base = pos.length / 3;
      for (let k = 0; k <= 10; k++) { const u = (k / 10) * 0.75, p = a.getPointAt(u), q = b.getPointAt(u); pos.push(p.x, p.y, p.z - 0.01, q.x, q.y, q.z - 0.01); if (k) idx.push(base + (k - 1) * 2, base + k * 2, base + (k - 1) * 2 + 1, base + (k - 1) * 2 + 1, base + k * 2, base + k * 2 + 1); } }
    const web = new THREE.BufferGeometry(); web.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); web.setIndex(idx); web.computeVertexNormals(); add(squid, web, glass(0x3a0a2a, 0xff8ab0, 0.25)); }
  add(squid, mergeParts(spots), glow(0xff6a2a));
  { const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3)); squid.add(new THREE.Points(pts, new THREE.PointsMaterial({ color: 0xf0e8ff, size: 0.028, transparent: true, opacity: 0.8 }))); }
  // Das Buch: aufgeschlagen, beide Seiten steigen vom Falz leicht zum Betrachter an. Einband aus dunkelblauem Leder mit Goldecken und Schließe,
  // am Rand sieht man die Blätter, zwei Lesebänder hängen heraus. Die Seiten bleiben leer: Den Text legt main.js je Seite als HTML genau darauf
  const edges = (() => { const [c, q] = makeCanvas(8, 64); for (let y = 0; y < 64; y++) { q.fillStyle = y % 3 ? '#efe0bc' : '#bfa478'; q.fillRect(0, y, 8, 1); } const tx = toTex(c); tx.magFilter = THREE.NearestFilter; return tx; })();
  const leather = lit(0x14244a), goldMat = lit(0xe0b050, 0.3), paper = new THREE.MeshLambertMaterial({ color: 0xf4e6c4 }), side = new THREE.MeshLambertMaterial({ map: edges });
  const leaves = [-1, 1].map((sx) => { const L = new THREE.Group(); L.rotation.y = sx * -FOLD; book.add(L);
    add(L, new THREE.BoxGeometry(PAGE.w / 2 + 0.06, PAGE.h + 0.1, 0.04).translate(sx * (PAGE.w / 4 + 0.03), 0, -0.05), leather);
    add(L, mergeParts([-1, 1].map((sy) => new THREE.BoxGeometry(0.11, 0.11, 0.05).translate(sx * (PAGE.w / 2 + 0.02), sy * (PAGE.h / 2 + 0.02), -0.045))), goldMat);
    add(L, new THREE.BoxGeometry(PAGE.w / 2, PAGE.h, 0.05).translate(sx * PAGE.w / 4, 0, -0.012), [side, side, side, side, paper, paper]);      // Blätterblock: Schnitt gestreift, oben Papier
    return L; });
  add(book, new THREE.CylinderGeometry(0.035, 0.035, PAGE.h + 0.1, 8).translate(0, 0, -0.07), leather);                                     // Rücken
  add(book, mergeParts([new THREE.BoxGeometry(0.09, 0.16, 0.03).translate(PAGE.w / 2 + 0.07, 0, -0.03), new THREE.TorusGeometry(0.035, 0.012, 5, 12).translate(PAGE.w / 2 + 0.1, 0, -0.01)]), goldMat);   // Schließe
  [[0.1, 0xa0203a, 0.34], [-0.06, 0xff7a2a, 0.26]].forEach(([x, col, len]) => add(book, new THREE.BoxGeometry(0.03, len, 0.008).translate(x, -PAGE.h / 2 - len / 2 + 0.02, 0.02), glow(col)));
  const corners = [-1, 1].map((sx) => [[-1, 1], [0, 1], [0, -1], [-1, -1]].map(([x, y]) => v3(sx < 0 ? (x + 0) * PAGE.w / 2 : (x + 1) * PAGE.w / 2, y * PAGE.h / 2, 0.016)));
  return {
    g,
    /** Je Seite (links, rechts) die vier Ecken in Weltkoordinaten: oben links, oben rechts, unten rechts, unten links */
    corners: () => corners.map((list, i) => list.map((c) => leaves[i].localToWorld(c.clone()))),
    /** near = 1, wenn man vor ihr steht: Dann leuchten die Augen heller */
    update(t, near = 0) {
      uTime.value = t;
      squid.position.y = Math.sin(t * 0.9) * 0.04; mantle.scale.set(1 + Math.sin(t * 1.8) * 0.03, 1, 1 + Math.sin(t * 1.8) * 0.03);
      fins.forEach((f, i) => { f.rotation.y = (i ? -1 : 1) * (0.3 + Math.sin(t * 2.4) * 0.25); });
      arms.forEach((a, i) => { a.rotation.z = Math.sin(t * 1.1 + i * 0.8) * 0.07; a.rotation.x = Math.sin(t * 0.8 + i) * 0.05; });
      const wide = 1 + 0.35 * near + 0.15 * Math.sin(t * 0.7), look = Math.sin(t * 0.45) * 0.12; ringMat.color.setRGB(1, 0.35 + 0.2 * near + 0.1 * Math.sin(t * 2), 0.12);
      pupils.forEach((p, i) => { p.scale.set(1 + 0.15 * near, wide, 1); p.position.x = look * 0.12; }); eyes.forEach((e, i) => { e.rotation.y = (i ? 0.28 : -0.28) + look; e.rotation.x = Math.sin(t * 0.33) * 0.06; });
    },
  };
}
