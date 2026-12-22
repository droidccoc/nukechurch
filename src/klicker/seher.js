// Der Seher am Altar, abstrakt nach vier Bildern des Nutzers: ein schwebendes Tiefseewesen aus Knochen, Glas und Licht.
// Aus dem Urkrebs (goldener Kopfschild, lange Fühler, zwei große gebogene Hörner), aus dem Knochen-Blütenwesen (Wirbelsäule mit Rippen,
// Fächer aus feinen Strahlen mit Perlenrand), aus dem Rochen im Röntgenlicht (türkise Scheibe, magenta Skelettbögen, leuchtender Kern)
// und aus dem Blauen Drachen (Büschel aus blauen Fingern). Der leuchtende Kern ist sein Auge, ein Lid schließt es, wenn er schläft.
// Gleiche Griffe wie die Figuren davor (arm, red, flare, curl, look), darum benutzen ihn Altar, Fenster und Wiederbelebung ohne weitere Änderungen.
import * as THREE from '../raum/three-raum.js';
import { bboxUV, makeCanvas, mergeParts, pipe, toTex, v3 } from '../raum/formen.js';

const { lerp, smoothstep: smooth } = THREE.MathUtils;

/** Flache Farbe in zwei Stufen mit leuchtendem Rand */
function toon(uHot, hi, lo, rim) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uHot, hi: { value: new THREE.Vector3(...hi) }, lo: { value: new THREE.Vector3(...lo) }, rim: { value: new THREE.Vector3(...rim) } },
    vertexShader: 'varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uHot; uniform vec3 hi, lo, rim; varying vec3 vV;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v)), l = smoothstep(-.3, .6, dot(n, normalize(vec3(-.3, .75, .6))));
        vec3 c = mix(lo, hi, step(.35, l) * .6 + l * .4);
        c = mix(c, rim, smoothstep(.6, .95, f) * .8) + hi * uHot * .25;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
}
/** Röhre mit abnehmender Dicke von r0 nach r1 */
function tube(pts, r0, r1, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, seg, 1, 7, false), p = geo.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
  const { tubularSegments: S, radialSegments: Q } = geo.parameters;      // three-raum.js kann die Unterteilung am Handy verringern
  for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(lerp(r0, r1, u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals(); return geo;
}
const dir = (a, l) => v3(Math.cos(a) * l, Math.sin(a) * l, 0);

export function makeSeer() {
  const uHot = { value: 0 }, arm = new THREE.Group(), body = new THREE.Group(); arm.add(body); body.position.y = -0.08;
  const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const bone = toon(uHot, [1, 0.84, 0.55], [0.32, 0.2, 0.07], [1, 0.75, 0.35]), blue = toon(uHot, [0.12, 0.28, 1], [0.02, 0.03, 0.28], [0.6, 0.8, 1]);
  const magenta = new THREE.MeshBasicMaterial({ color: '#ff1a7a' }), white = glow('#fff4e0', 0.55), pearl = toon(uHot, [1, 0.9, 0.78], [0.5, 0.3, 0.25], [1, 0.5, 0.5]);

  // Rochenscheibe hinter allem: türkises Glas mit feinen Strahlen und magenta Punkten
  const disc = new THREE.Shape(); disc.moveTo(0, -0.05);
  disc.bezierCurveTo(-0.25, -0.02, -0.56, 0.15, -0.5, 0.36); disc.bezierCurveTo(-0.45, 0.56, -0.15, 0.64, 0, 0.56);
  disc.bezierCurveTo(0.15, 0.64, 0.45, 0.56, 0.5, 0.36); disc.bezierCurveTo(0.56, 0.15, 0.25, -0.02, 0, -0.05);
  const discTex = (() => { const S = 256, [c, q] = makeCanvas(S, S), gr = q.createRadialGradient(S / 2, S * 0.4, 4, S / 2, S * 0.4, S * 0.6); gr.addColorStop(0, '#3ad0f0'); gr.addColorStop(0.5, '#0a6a7a'); gr.addColorStop(1, '#04203a'); q.fillStyle = gr; q.fillRect(0, 0, S, S);
    q.strokeStyle = 'rgba(180,255,255,.35)'; q.lineWidth = 1; for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; q.beginPath(); q.moveTo(S / 2, S * 0.4); q.lineTo(S / 2 + Math.cos(a) * S, S * 0.4 + Math.sin(a) * S); q.stroke(); }
    q.fillStyle = 'rgba(255,60,150,.8)'; for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 100; q.beginPath(); q.arc(S / 2 + Math.cos(a) * d, S * 0.4 + Math.sin(a) * d, 1.6, 0, Math.PI * 2); q.fill(); }
    return toTex(c); })();
  const discMesh = add(body, bboxUV(new THREE.ShapeGeometry(disc, 24)).translate(0, 0, -0.06), new THREE.MeshBasicMaterial({ map: discTex, transparent: true, opacity: 0.82, depthWrite: false, side: THREE.DoubleSide }));
  // magenta Skelett im Rochen: zwei Bögen wie ein Herz, ein Querbalken, Schulterbogen
  add(body, mergeParts([-1, 1].flatMap((sx) => [pipe([v3(0, 0.5, -0.02), v3(sx * 0.13, 0.52, -0.02), v3(sx * 0.17, 0.38, -0.02), v3(sx * 0.1, 0.26, -0.02), v3(0, 0.24, -0.02)], 0.012, 24),
    pipe([v3(0, 0.24, -0.03), v3(sx * 0.2, 0.2, -0.03), v3(sx * 0.24, 0.05, -0.03), v3(sx * 0.12, -0.02, -0.03)], 0.011, 20)]).concat([pipe([v3(-0.26, 0.24, -0.02), v3(0, 0.25, -0.01), v3(0.26, 0.24, -0.02)], 0.009, 16), pipe([v3(-0.2, 0.0, -0.02), v3(0, 0.01, -0.01), v3(0.2, 0.0, -0.02)], 0.008, 16)])), magenta);

  // Wirbelsäule mit Rippen; der Schwanz hängt an einem Gelenk und schwingt
  const spineTop = new THREE.CatmullRomCurve3([v3(0, 0.5, 0.02), v3(0, 0.3, 0.03), v3(0, 0.1, 0.03), v3(0, -0.12, 0.02)]);
  const vert = (curve, n, r0, r1, rib0, rib1) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), p = curve.getPointAt(u), r = lerp(r0, r1, u), rib = lerp(rib0, rib1, u);
    return [new THREE.CylinderGeometry(r, r * 0.9, r * 1.3, 8).translate(p.x, p.y, p.z), new THREE.SphereGeometry(r * 0.75, 6, 4).translate(p.x, p.y - r * 0.8, p.z),
      ...[-1, 1].map((sx) => tube([p, p.clone().add(v3(sx * rib * 0.5, rib * 0.1, 0.01)), p.clone().add(v3(sx * rib, -rib * 0.35, 0.03)), p.clone().add(v3(sx * rib * 0.85, -rib * 0.75, 0.05))], r * 0.45, r * 0.08, 10))]; }).flat();
  add(body, mergeParts(vert(spineTop, 11, 0.03, 0.026, 0.13, 0.2)), bone);
  const tail = new THREE.Group(); tail.position.set(0, -0.12, 0.02); body.add(tail);
  add(tail, mergeParts(vert(new THREE.CatmullRomCurve3([v3(0, -0.03, 0), v3(0.04, -0.2, 0.04), v3(0.15, -0.36, 0.1), v3(0.12, -0.48, 0.2), v3(0, -0.46, 0.26), v3(-0.04, -0.4, 0.27)]), 14, 0.024, 0.007, 0.12, 0.02)), bone);

  // Kopfschild mit zwei Fühlern und zwei großen Hörnern, die bis neben den Körper schwingen
  const head = new THREE.Group(); head.position.set(0, 0.54, 0.03); body.add(head);
  add(head, mergeParts([new THREE.BoxGeometry(0.2, 0.07, 0.07).translate(0, 0.02, 0), new THREE.CylinderGeometry(0.045, 0.035, 0.08, 8).translate(0, -0.04, 0), ...[-1, 1].map((sx) => new THREE.SphereGeometry(0.04, 8, 6).scale(1, 0.8, 0.9).translate(sx * 0.1, 0.02, 0))]), bone);
  add(head, mergeParts([-1, 1].map((sx) => tube([v3(sx * 0.1, 0.01, 0), v3(sx * 0.3, 0.02, 0.03), v3(sx * 0.48, -0.15, 0.05), v3(sx * 0.53, -0.45, 0.04), v3(sx * 0.48, -0.66, 0.02)], 0.032, 0.004, 28))), bone);
  const feelers = [-1, 1].map((sx) => { const f = new THREE.Group(); f.position.set(sx * 0.06, 0.05, 0); head.add(f);
    add(f, tube([v3(0, 0, 0), v3(sx * 0.05, 0.12, 0), v3(sx * 0.12, 0.3, -0.02), v3(sx * 0.2, 0.5, -0.04)], 0.008, 0.0015, 20), bone); return f; });

  // Fächer aus feinen Strahlen mit gewelltem Perlenrand, wie Blütenblätter aus Knochen
  const fan = (x, y, a, L, spread) => { const g = new THREE.Group(); g.position.set(x, y, 0.0); g.rotation.z = a; g.userData.a = a; body.add(g);
    const N = 22, tips = [], lines = [];
    for (let i = 0; i < N; i++) { const t = i / (N - 1), th = (t - 0.5) * spread, R = L * (0.82 + 0.18 * Math.abs(Math.cos(t * Math.PI * 2.5))), tip = dir(th, R); tips.push(tip); lines.push(pipe([v3(0, 0, 0), dir(th * 0.7, R * 0.5).add(v3(0, 0, 0.02)), tip], 0.0025, 8, false, 3)); }
    add(g, mergeParts(lines), white); add(g, new THREE.CircleGeometry(L * 0.92, 20, -spread / 2, spread), glow('#ffe8f4', 0.1));
    add(g, mergeParts(tips.flatMap((p, i) => [new THREE.SphereGeometry(0.011, 6, 4).translate(p.x, p.y, p.z), ...(i ? [new THREE.SphereGeometry(0.008, 5, 3).translate(...p.clone().lerp(tips[i - 1], 0.5).toArray())] : [])])), pearl);
    add(g, mergeParts(Array.from({ length: 7 }, (_, i) => { const th = (i / 6 - 0.5) * spread * 0.6; return new THREE.SphereGeometry(0.008, 5, 3).translate(...dir(th, L * 0.12).toArray()); })), magenta); return g; };
  const fans = [fan(-0.06, 0.4, Math.PI * 0.72, 0.36, 1.3), fan(0.06, 0.4, Math.PI * 0.28, 0.36, 1.3), fan(-0.07, 0.24, Math.PI * 0.98, 0.34, 1.1), fan(0.07, 0.24, Math.PI * 0.02, 0.34, 1.1)];

  // Büschel aus blauen Fingern wie beim Blauen Drachen, zwei Paare
  const bush = (x, y, a, L) => { const g = new THREE.Group(); g.position.set(x, y, 0.06); g.rotation.z = a; g.userData.a = a; body.add(g);
    add(g, mergeParts(Array.from({ length: 11 }, (_, i) => { const th = (i / 10 - 0.5) * 1.5, l = L * (0.6 + 0.4 * Math.sin((i / 10) * Math.PI)), b = 0.25 * Math.sign(th || 1);
      return tube([v3(0, 0, 0), dir(th, l * 0.4).add(v3(0, 0, (i % 3) * 0.01)), dir(th + b * 0.3, l * 0.75), dir(th + b * 0.6, l)], 0.014, 0.002, 10); }).concat([new THREE.SphereGeometry(0.028, 8, 6)])), blue); return g; };
  const bushes = [bush(-0.12, 0.08, Math.PI * 0.9, 0.3), bush(0.12, 0.08, Math.PI * 0.1, 0.3), bush(-0.08, -0.12, Math.PI * 1.15, 0.24), bush(0.08, -0.12, -Math.PI * 0.15, 0.24)];

  // Der leuchtende Kern ist das Auge, darüber ein Lid aus Glas
  const eye = new THREE.Group(); eye.position.set(0, 0.36, 0.06); body.add(eye);
  add(eye, new THREE.SphereGeometry(0.05, 18, 14), new THREE.MeshBasicMaterial({ color: '#e8ffff' })); add(eye, new THREE.CircleGeometry(0.032, 22).translate(0, 0, 0.0502), new THREE.MeshBasicMaterial({ color: '#2ae0ff', side: THREE.DoubleSide }));
  add(eye, new THREE.CircleGeometry(0.013, 14).translate(0, 0, 0.0506), new THREE.MeshBasicMaterial({ color: '#050310', side: THREE.DoubleSide }));
  const halo = add(eye, new THREE.CircleGeometry(0.13, 24).translate(0, 0, -0.01), glow('#6af0ff', 0.35));
  const lid = new THREE.Group(); eye.add(lid); add(lid, new THREE.SphereGeometry(0.053, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), blue);
  // Herz: pocht rot unter dem Auge (der Altar färbt es)
  const red = add(body, new THREE.SphereGeometry(0.02, 10, 8).translate(0, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: '#ff3a3a' }));

  let wake = 0, open = 0, up = 0;
  return {
    arm, skins: [], face: eye, red, flare: 0,                    // flare = zusätzliches Glühen bei der Wiederbelebung
    /** fist = 1 in sich gekehrt: Fächer und Finger legen sich an die Wirbelsäule, 0 offen: alles spreizt sich weit */
    curl(fist) { open = smooth(1 - fist, 0.05, 0.9); up += (Math.min(1, this.flare) - up) * 0.12;
      const fold = (g, k) => { const a = g.userData.a, side = Math.cos(a) < 0 ? -1 : 1; g.rotation.z = lerp(a - side * 0.6, a, open) + side * up * 0.1; g.scale.setScalar(lerp(k, 1, open) + up * 0.12); };
      fans.forEach((g) => fold(g, 0.45)); bushes.forEach((g) => fold(g, 0.55)); discMesh.scale.setScalar(lerp(0.7, 1, open) + up * 0.1); },
    /** shut = 1 Auge zu. Der Schwanz schwingt, die Fühler tasten, die Finger wiegen sich */
    look(t, shutK = 0) {
      uHot.value = 0.3 * (1 - shutK) + this.flare;
      const blink = Math.sin(t * 0.8) > 0.988; wake += ((blink ? 1 : shutK) - wake) * 0.25; lid.rotation.x = lerp(-0.5, 1.6, wake);      // zu: das Lid klappt nach vorn über das Auge
      tail.rotation.z = Math.sin(t * 0.7) * 0.18; tail.rotation.y = Math.sin(t * 0.5) * 0.2;
      feelers.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.15; f.rotation.x = Math.sin(t * 0.8 + i) * 0.2; });
      bushes.forEach((g, i) => { g.rotation.x = Math.sin(t * 1.3 + i * 1.4) * 0.25; });
      halo.material.opacity = (0.2 + 0.15 * Math.sin(t * 2) + this.flare * 0.3) * (1 - wake * 0.8);
      head.rotation.set(0, Math.sin(t * 0.37) * 0.08, 0); body.position.y = -0.08 + Math.sin(t * 0.9) * 0.02 + up * 0.04;
    },
  };
}
