import * as THREE from './three-raum.js';
import { at, bboxUV, glassMaterial, glowPoints, graded, hairlines, jewel, lancetPath, mergeParts, pipe, pointed, resetSeed, roundPath, shine, v3 } from './formen.js';
import { irisMaterial } from './muster.js';
import { mirrorPlane } from './spiegel.js';
import { CFG, FLOOR_Y, HATCH } from './kirche.js';

/* ============ HIER STELLST DU DIE KRYPTA EIN ============ */
const LOOK = {
  // Farbverlauf der Wände: [Höhe in Metern, Farbe]. -8,5 ist der Boden der Krypta, -1,7 der Boden der Kirche
  walls: [[-8.5, '#0e2430'], [-7, '#1c5a6a'], [-5.6, '#3a3f9a'], [-4.3, '#8a4aa0'], [-3.4, '#d0708a'], [-1.9, '#2a1a4a']],
  floor: [[-62, '#1c1440'], [-32, '#1c4450'], [-9, '#3a3a7a']],
  fog: 0x101a2a,
};
/* ======================================================== */

const YC = -8.5;                     // Boden der Krypta
const RC = 2.9;                      // halbe Breite des Gangs
const SPR = 2.5;                     // Höhe, in der das Gewölbe ansetzt
const FLAT = 0.62;                   // gedrückter Bogen, damit es wie ein Keller wirkt
const BAY = 4.4;                     // Abstand der Objektpaare
const Z0 = -8.4;                     // Eingang am Fuß der Treppe
const EYE = 1.75;                    // Augenhöhe
const SLOT_X = 1.55;                 // Abstand der Podeste von der Mitte
const OBJ_Y = YC + 1.85;             // Höhe der Objekte
const OBJ_SCALE = 1.2 / 1.8;
const SW = HATCH.w, STEPS = 34, RISE = (FLOOR_Y - YC) / STEPS, RUN = 0.285;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const pairZ = (s) => Z0 - BAY * 1.5 - s * BAY;
const UP = v3(0, 1, 0);

export function buildCrypt({ glassTex, wallTex, floorTex }, items, rarities, envMap) {
  resetSeed(4242);
  const pairs = Math.ceil(items.length / 2), bays = pairs + 1, Z1 = Z0 - BAY * bays, LEN = Z0 - Z1;   // Länge richtet sich nach der Anzahl der Objekte
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(LOOK.fog, 0.034);
  const uTime = { value: 0 }, uLevel = { value: 1 }, fx = { uTime, uLevel };
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  const panels = [], floors = [], oils = [], steels = [], chromes = [], clays = [], limes = [], pearls = [], golds = [];

  /* ---------- Treppe und Schacht ---------- */
  for (let i = 0; i < STEPS; i++) {
    const y = FLOOR_Y - (i + 1) * RISE, z = HATCH.z0 - (i + 0.5) * RUN;
    floors.push(at(new THREE.BoxGeometry(2 * SW, 0.5, RUN), 0, y - 0.25, z));
    if (i % 2) limes.push(at(new THREE.BoxGeometry(2 * SW - 0.5, 0.012, 0.035), 0, y + 0.006, z - RUN / 2 + 0.03));
  }
  const stairEnd = HATCH.z0 - STEPS * RUN, shaftL = HATCH.z0 - Z0, shaftH = FLOOR_Y - YC;
  floors.push(at(new THREE.PlaneGeometry(2 * SW, stairEnd - Z0).rotateX(-Math.PI / 2), 0, YC, (stairEnd + Z0) / 2));
  [-1, 1].forEach((s) => panels.push(at(new THREE.PlaneGeometry(shaftL, shaftH).rotateY(-s * Math.PI / 2), s * SW, (FLOOR_Y + YC) / 2, (HATCH.z0 + Z0) / 2)));
  const arch = (x) => SW * 0.6 * pointed(x / SW), spring = (z) => lerp(-3.2, YC + 2.2, clamp((HATCH.z1 - z) / (HATCH.z1 - Z0), 0, 1));
  { const g = new THREE.PlaneGeometry(2 * SW, HATCH.z1 - Z0, 20, 8).rotateX(Math.PI / 2).translate(0, 0, (HATCH.z1 + Z0) / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, spring(p.getZ(i)) + arch(p.getX(i)));
    g.computeVertexNormals(); panels.push(g);
    const front = new THREE.Shape(); front.moveTo(-SW, FLOOR_Y); front.lineTo(-SW, -3.2);
    for (let i = -16; i <= 16; i++) front.lineTo((i / 16) * SW, -3.2 + arch((i / 16) * SW));
    front.lineTo(SW, FLOOR_Y); front.closePath(); panels.push(at(new THREE.ShapeGeometry(front), 0, 0, HATCH.z1)); }
  // oberste Stufenkante und die Wand um den Eingang, sichtbar beim Hinausgehen
  panels.push(at(new THREE.PlaneGeometry(2 * SW, 0.3).rotateY(Math.PI), 0, FLOOR_Y - 0.15, HATCH.z0));
  { const w = SPR + RC * FLAT * pointed(0) + 0.3, f = new THREE.Shape(); f.moveTo(-RC, 0); f.lineTo(-SW, 0);
    for (let i = -16; i <= 16; i++) f.lineTo((i / 16) * SW, spring(Z0) - YC + arch((i / 16) * SW));
    f.lineTo(SW, 0); f.lineTo(RC, 0); f.lineTo(RC, w); f.lineTo(-RC, w); f.closePath();
    panels.push(at(new THREE.ShapeGeometry(f).rotateY(Math.PI), 0, YC, Z0)); }
  [HATCH.z1, HATCH.z1 - 1.4, HATCH.z1 - 2.8, Z0].forEach((z) => oils.push(pipe(Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * SW; return v3(x, spring(z) + arch(x) - 0.03, z); }), 0.12, 40)));
  /* ---------- Gang: Boden, Wände mit Nischen, Gewölbe ---------- */
  floors.push(at(new THREE.PlaneGeometry(2 * RC, LEN).rotateX(-Math.PI / 2), 0, YC, (Z0 + Z1) / 2));
  const bayZ = Array.from({ length: bays }, (_, i) => Z0 - BAY * (i + 0.5)), edgeZ = Array.from({ length: bays + 1 }, (_, i) => Z0 - BAY * i);
  const wallH = SPR + RC * FLAT * pointed(0) + 0.3, NICHE = { w: 2.1, h: 3.15, y: 0.15, d: 0.9 };
  const onWall = (geo, s, z) => at(geo.rotateY(-s * Math.PI / 2), s * RC, YC, z);      // Vorderseite lokal bei z = 0
  const niche = (grow, Cls) => { const p = new Cls(); lancetPath(NICHE.w + grow * 2, NICHE.h + grow * 2).getPoints().forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q.x, q.y + NICHE.y - Math.min(grow, 0.13))); return p; };
  const rect = (w, h) => new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map((p) => new THREE.Vector2(...p)));
  bayZ.forEach((z) => [-1, 1].forEach((s) => {
    const wall = rect(BAY, wallH); wall.holes.push(niche(0, THREE.Path));
    panels.push(onWall(at(new THREE.ExtrudeGeometry(wall, { depth: NICHE.d, bevelEnabled: false }), 0, 0, -NICHE.d), s, z));
    panels.push(onWall(at(new THREE.PlaneGeometry(NICHE.w + 0.2, NICHE.h + 0.3), 0, NICHE.y + NICHE.h / 2, -NICHE.d + 0.01), s, z));
    const frame = niche(0.13, THREE.Shape); frame.holes.push(niche(-0.03, THREE.Path));
    oils.push(onWall(new THREE.ExtrudeGeometry(frame, { depth: 0.07, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }), s, z));
  }));
  const top = (t) => YC + SPR + RC * FLAT * pointed(t), vaultY = (x, dz) => YC + SPR + RC * FLAT * Math.max(pointed(x / RC), pointed(dz / (BAY / 2)));
  bayZ.forEach((z0) => {
    const g = new THREE.PlaneGeometry(2 * RC, BAY, 24, 18).rotateX(Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, vaultY(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); panels.push(at(g, 0, 0, z0));
    const rib = (list, fn, r) => list.push(pipe(Array.from({ length: 33 }, (_, i) => fn(i / 16 - 1)), r, 40));
    [-1, 1].forEach((s) => rib(steels, (t) => v3(t * RC, top(t) - 0.03, z0 + s * t * BAY / 2), 0.075));
    rib(oils, (t) => v3(t * RC, top(t) - 0.06, z0 - BAY / 2), 0.17);
    chromes.push(at(new THREE.SphereGeometry(0.22, 16, 12), 0, top(0) - 0.08, z0));
  });
  edgeZ.slice(1).forEach((z) => [-1, 1].forEach((s) => {
    const x = s * (RC - 0.04);
    panels.push(at(new THREE.CylinderGeometry(0.28, 0.28, SPR, 16), x, YC + SPR / 2, z));
    steels.push(at(new THREE.SphereGeometry(0.44, 18, 12).scale(1, 0.5, 1), x, YC + SPR - 0.05, z), at(new THREE.CylinderGeometry(0.34, 0.46, 0.3, 18), x, YC + 0.15, z));
    for (let i = 0; i < 8; i++) (i === 3 ? golds : pearls).push(at(new THREE.SphereGeometry(i === 3 ? 0.16 : 0.12, 12, 8), x - s * 0.36, YC + 0.42 + i * 0.27, z));   // Perlensäulen
  }));

  /* ---------- Stirnwand mit Rosette und Schmuckstück ---------- */
  const ROSE = { r: 1.4, y: 2.85 }, end = rect(2 * RC, wallH); end.holes.push(roundPath(ROSE.r, ROSE.y, THREE.Path));
  panels.push(at(new THREE.ExtrudeGeometry(end, { depth: 0.6, bevelEnabled: false }), 0, YC, Z1 - 0.6));
  oils.push(at(new THREE.TorusGeometry(ROSE.r + 0.08, 0.13, 12, 60), 0, YC + ROSE.y, Z1 + 0.04));
  { const g = bboxUV(new THREE.ShapeGeometry(roundPath(ROSE.r, ROSE.y))), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.04 + uv.getX(i) * 0.92, 0.244 + uv.getY(i) * 0.46);
    add(at(g, 0, YC, Z1 - 0.25), glassMaterial(fx, glassTex.main, 1.2, 1)); }
  // Pult mit offenem Buch ganz hinten: hier verwaltet man die Objekte
  const DESK = Z1 + 1.35; steels.push(at(new THREE.CylinderGeometry(0.5, 0.62, 0.14, 8), 0, YC + 0.07, DESK), at(new THREE.CylinderGeometry(0.13, 0.22, 0.95, 8), 0, YC + 0.6, DESK), at(new THREE.SphereGeometry(0.19, 14, 10), 0, YC + 0.62, DESK)); oils.push(at(new THREE.BoxGeometry(1.2, 0.07, 0.98).rotateX(0.5), 0, YC + 1.14, DESK));
  const sheets = []; let leanK = 0; [-1, 1].forEach((s) => { const page = new THREE.BoxGeometry(0.5, 0.05, 0.8, 6, 1, 1), p = page.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.05 * Math.sin((0.5 - s * p.getX(i) / 0.5) * Math.PI * 0.8)); page.computeVertexNormals(); sheets.push(at(page.translate(s * 0.26, 0, 0).rotateX(0.5), 0, YC + 1.2, DESK + 0.02)); }); add(mergeParts(sheets), new THREE.MeshBasicMaterial({ color: '#d9c08c' }));      // Papier in der Farbe der Seiten aus buch.js
  // Lage der Seiten für die Lesekamera: Mitte, Normale und Richtung zum Leser. both / one = Bereich in x für beide Seiten oder nur die rechte
  var BOOK = { c: v3(0, YC + 1.2 + 0.06 * Math.cos(0.5), DESK + 0.02 + 0.06 * Math.sin(0.5)), n: v3(0, Math.cos(0.5), Math.sin(0.5)), v: v3(0, -Math.sin(0.5), Math.cos(0.5)), both: [-0.51, 0.51], one: [0.01, 0.51], d: 0.4 };
  const deskGlow = glowPoints(scene, [v3(0, YC + 1.5, DESK + 0.2)], '#ffe0a0', 2.6, 0.3), desk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 1.3), new THREE.MeshBasicMaterial()); desk.visible = false; desk.position.set(0, YC + 0.95, DESK); scene.add(desk);
  const gem = jewel(0.46); gem.position.set(0, YC + ROSE.y, Z1 + 0.5); scene.add(gem);
  steels.push(at(new THREE.CapsuleGeometry(0.36, 2.2, 8, 20).rotateZ(Math.PI / 2), 0, YC + 0.55, Z1 + 0.6));

  /* ---------- Podeste mit den Objekten ---------- */
  const profile = [[0, 0], [0.52, 0], [0.5, 0.07], [0.3, 0.2], [0.19, 0.42], [0.2, 0.6], [0.34, 0.8], [0.47, 0.9], [0.47, 0.96], [0, 0.96]].map((p) => new THREE.Vector2(...p));
  // Scheinwerfer im Podest: Strahlenfächer mit schwebendem Staub. Wird im Shader aus dem Abstand zur Mittelachse berechnet, daher ohne Kanten
  const BEAM = { y: YC + 0.99, h: 2.15 };
  const beamMat = (col, k, phase) => new THREE.ShaderMaterial({
    uniforms: { uTime, uCol: { value: new THREE.Color(col) }, uK: k, uP: { value: phase } },
    vertexShader: 'varying vec3 vW; varying vec2 vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vA = modelMatrix[3].xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, uK, uP; uniform vec3 uCol; varying vec3 vW; varying vec2 vA;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      void main(){
        vec3 d = vW - cameraPosition; vec2 q = vA - cameraPosition.xz; float L = length(d.xz), t = dot(q, d.xz) / (L * L);
        float h = (cameraPosition.y + d.y * t - (${BEAM.y.toFixed(3)})) / ${BEAM.h.toFixed(2)}, R = mix(.17, .86, clamp(h, 0., 1.)), u = (q.x * d.z - q.y * d.x) / L / R;
        float body = pow(max(0., 1. - u * u), 1.1), rise = smoothstep(-.05, .03, h) * pow(max(0., 1. - h), 1.1);
        float a = u * 7. + uP, rays = pow(.5 + .5 * sin(a + uTime * .35), 3.) + .8 * pow(.5 + .5 * sin(a * 1.9 - uTime * .5 + 2.), 4.) + .5 * pow(.5 + .5 * sin(a * 3.3 + uTime * .28), 6.);
        vec2 g = vec2(u * 5., h * 13. - uTime * .45 + uP), c = floor(g), o = vec2(hash(c), hash(c + 7.)) * .6 + .2;
        float mote = smoothstep(.13, .03, length((fract(g) - o) * vec2(1., .8))) * step(.62, hash(c + 3.)) * (.5 + .5 * sin(uTime * 2. + hash(c) * 40.));
        vec3 l = uCol * body * (.16 + .85 * rays) + mix(uCol, vec3(1.), .6) * (exp(-u * u * 9.) * exp(-max(h, 0.) * 9.) * .7 + mote * body * 1.3);
        gl_FragColor = vec4(l * rise * uK, 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide,
  });
  const lensMat = (col, k) => new THREE.ShaderMaterial({                               // geriffelte Linse, aus der das Licht kommt
    uniforms: { uTime, uCol: { value: new THREE.Color(col) }, uK: k },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uK; uniform vec3 uCol; varying vec2 vUv;
      void main(){
        float r = length(vUv), a = atan(vUv.y, vUv.x), groove = .55 + .45 * sin(r * 38.), fan = .75 + .25 * sin(a * 8. + uTime * .5);
        vec3 c = vec3(.012, .012, .025) + uCol * groove * fan * (1. - r * .75) * uK * 1.5 + mix(uCol, vec3(1.), .75) * exp(-r * r * 9.) * uK * 2.2;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });

  /* ---------- Spiegel in den Wandbögen ---------- */
  const MIRROR_D = NICHE.d * 0.4, mirrors = [-1, 1].map((s) => mirrorPlane(s * (RC + MIRROR_D), -s));
  const CUT = 0.1, inner = lancetPath(NICHE.w - CUT * 2, NICHE.h - CUT * 2.4), shifted = (Cls) => { const p = new Cls(); inner.getPoints().forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q.x, q.y + CUT)); return p; };
  bayZ.forEach((z, n) => [-1, 1].forEach((s, side) => {
    const i = (n - 1) * 2 + side, col = items[i] ? rarities[items[i].rarity].color : '#a8dcf5', k = { value: 0.5 }, m = mirrors[side];
    const rim = lancetPath(NICHE.w, NICHE.h); rim.holes.push(shifted(THREE.Path));
    const put = (geo, mat, d) => m.own.push(add(onWall(at(geo, 0, NICHE.y, -d), s, z), mat));
    put(bboxUV(new THREE.ShapeGeometry(shifted(THREE.Shape))), m.material(uTime, col, k), MIRROR_D);
    put(bboxUV(new THREE.ShapeGeometry(rim)), m.material(uTime, col, k, 0.035), MIRROR_D);         // geschliffener Rand
    const line = []; shifted(THREE.Shape).getPoints().forEach((q, j, all) => { const e = all[(j + 1) % all.length], c = Math.max(1, Math.round(q.distanceTo(e) / 0.25)); if (j < all.length - 1) for (let f = 0; f < c; f++) line.push(v3(lerp(q.x, e.x, f / c), lerp(q.y, e.y, f / c), 0)); });
    chromes.push(onWall(at(pipe(line, 0.022, 110, true, 6), 0, NICHE.y, -MIRROR_D + 0.015), s, z));
  }));
  const slots = items.map((item, i) => {
    const s = i % 2 ? 1 : -1, pair = i >> 1, z = pairZ(pair), x = s * SLOT_X, col = rarities[item.rarity].color, k = { value: 0.12 }, beamCol = item.rarity === 'common' ? '#8fc4ee' : col;   // Grau leuchtet nicht, daher eisblau
    steels.push(at(new THREE.LatheGeometry(profile, 40), x, YC, z));
    clays.push(at(new THREE.TorusGeometry(0.47, 0.045, 8, 44).rotateX(Math.PI / 2), x, YC + 0.95, z));
    for (let n = 0; n < 24; n++) { const a = (n / 24) * Math.PI * 2; clays.push(new THREE.SphereGeometry(0.05, 7, 6).translate(x + Math.cos(a) * 0.485, YC + 0.97, z + Math.sin(a) * 0.485)); }
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.31, 0.36, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, fog: false })); ring.position.y = YC + 1.0; g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32).rotateX(-Math.PI / 2), lensMat(beamCol, k)); lens.position.y = YC + 0.985; g.add(lens);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.5, BEAM.h * 1.5, 20, 1, true).translate(0, BEAM.y + BEAM.h * 0.75, 0), beamMat(beamCol, k, i * 1.7)); beam.renderOrder = 5; g.add(beam);
    const pivot = new THREE.Group(); pivot.position.set(x, OBJ_Y, z); pivot.rotation.y = -s * 0.5; scene.add(pivot);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 2.5, 8).translate(0, YC + 1.35, 0)); hit.visible = false; hit.userData.index = i; g.add(hit);
    return { item, index: i, side: s, pair, z, k, ring, pivot, hit, color: new THREE.Color(col), has: false, obj: null, born: 0, tag: v3(x, YC + 0.62, z + 0.3) };
  });

  /* ---------- Rippen, Tropfen und Bodenringe ---------- */
  // zwischen den Bögen laufen Rippen wie im Ossuary von der Decke herab und enden frei über dem Boden
  bayZ.forEach((z0, n) => [-1.1, 1.1].forEach((dz, j) => [-1, 1].forEach((s) => (((n + j) % 2) ? steels : pearls).push(pipe(Array.from({ length: 12 }, (_, i) => { const t = i / 11, x = Math.min(1, t * 1.5) * (RC - 0.12), e = Math.max(0, (t - 0.667) * 3); return v3(s * (x - e * e * 0.16), lerp(vaultY(x, dz) - 0.1, YC + 2.35, e), z0 + dz + t * 0.3); }), 0.06, 30)))));
  const threads = [], still = { value: 0.01 }, calmHot = { value: 0.1 }, drops = [];
  edgeZ.slice(1, -1).forEach((z, i) => { const x = i % 2 ? 0.75 : -0.75, r = 0.13 + (i % 3) * 0.03, y = top(x / RC) - 0.75 - (i % 3) * 0.14, g = new THREE.SphereGeometry(r, 22, 16), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const h = p.getY(q) / r; if (h > 0) p.setXYZ(q, p.getX(q) * (1 - h * 0.75), p.getY(q) * (1 + h * 0.9), p.getZ(q) * (1 - h * 0.75)); } drops.push(g.translate(x, y, z)); threads.push(v3(x, top(x / RC), z), v3(x, y + r * 1.8, z)); });
  add(mergeParts(drops), irisMaterial(uTime, still, calmHot, 2)); hairlines(scene, threads, 0xd8e8ff, 0.6);
  items.forEach((item, i) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(rarities[item.rarity].color).multiplyScalar(0.7) }); add(mergeParts([0.72, 0.9].map((r) => new THREE.TorusGeometry(r, 0.012, 4, 44).rotateX(Math.PI / 2).translate((i % 2 ? 1 : -1) * SLOT_X, YC + 0.015, pairZ(i >> 1)))), m); });
  add(mergeParts(pearls), shine('pearl')); add(mergeParts(golds), shine('gold'));
  const wallMat = graded(new THREE.MeshStandardMaterial({ ...wallTex, bumpScale: 2, roughness: 0.5, metalness: 0.25 }), 'y', LOOK.walls);
  const floorMat = graded(new THREE.MeshStandardMaterial({ ...floorTex, bumpScale: 1.5, roughness: 0.32, metalness: 0.2 }), 'z', LOOK.floor);
  add(mergeParts(panels, 3.6), wallMat); add(mergeParts(floors, 3.6), floorMat);
  add(mergeParts(oils), shine('oil')); add(mergeParts(steels), shine('steel')); add(mergeParts(chromes), shine('chrome')); add(mergeParts(clays), shine('clay'));
  add(mergeParts(limes), new THREE.MeshBasicMaterial({ color: 0x6fb0ff }));
  glowPoints(scene, [v3(0, YC + ROSE.y, Z1 + 0.9)], 0xff9a5a, 5, 0.16);

  /* ---------- Licht ---------- */
  const point = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i * CFG.brightness, d, 1.6); l.position.set(x, y, z); l.userData.base = l.intensity; scene.add(l); return l; };
  scene.add(new THREE.HemisphereLight(0xd5dcff, 0x6a4a70, 0.95 * CFG.brightness));
  const focus = [-1, 1].map((s) => point(0xffffff, 8, 7, s * 0.7, YC + 2.9, pairZ(0) + 1.4));      // wandern mit zum nächsten Objektpaar
  const under = [-1, 1].map((s) => point(0xffffff, 5, 2.4, s * SLOT_X, YC + 1.12, pairZ(0)));          // Licht von unten auf die Objekte
  const ahead = point(0xff8ac4, 9, 10, 0, YC + 2.6, pairZ(1));
  point(0xffc08a, 7, 8, 0, YC + 2, bayZ[0] + 0.5); point(0xffa05a, 9, 9, 0, -3.2, -2.2); point(0x8ab4ff, 9, 9, 0, YC + 2.4, Z1 + 2.2);
  const white = new THREE.Color(0xfff4e6);

  /* ---------- Objekte auf die Podeste stellen ---------- */
  const ghostMat = (col) => new THREE.ShaderMaterial({                                 // noch nicht gefunden: schwarzer Körper mit Höhenlinien
    uniforms: { uTime, uCol: { value: new THREE.Color(col) } },
    vertexShader: 'varying vec3 vV, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mv = viewMatrix * w; vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uTime; uniform vec3 uCol; varying vec3 vV, vW;
      void main(){
        float h = vW.y * 13. + sin(vW.x * 7.) * .35 + sin(vW.z * 8.) * .35 - uTime * .35, w = fwidth(h) * 1.1;
        float l = 1. - smoothstep(.04, .04 + w, abs(fract(h) - .5));
        float rim = pow(1. - abs(dot(normalize(cross(dFdx(vV), dFdy(vV))), normalize(vV))), 3.);
        gl_FragColor = vec4(vec3(.012, .01, .025) + uCol * (l * .5 * clamp(1.4 - w, 0., 1.) + rim * .08), 1.);
        #include <colorspace_fragment>
      }`,
  });
  let turn = 0, climb = null, climbKey = '';
  function fill(slot, has, model) {
    slot.has = has; slot.pivot.clear();
    const obj = model.clone(true), ghost = has ? null : ghostMat(rarities[slot.item.rarity].color);
    const own = (m) => { const c = m.clone(); if (c.isMeshStandardMaterial) { c.envMap = envMap; c.envMapIntensity = 0.6; } return c; };
    obj.traverse((o) => { if (o.isMesh) o.material = ghost || (Array.isArray(o.material) ? o.material.map(own) : own(o.material)); });
    obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.setScalar(OBJ_SCALE);
    slot.pivot.add(obj); slot.obj = obj; slot.born = uTime.value;
  }

  /* ---------- Kamerapositionen ---------- */
  const viewFov = (aspect) => (aspect < 1 ? 50 + (1 - aspect) * 46 : 50);
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4();
  return {
    scene, slots, pairs, fill, desk,
    // Spiegelbilder zeichnen, abwechselnd links und rechts; in der Nahaufnahme nur die Seite des Objekts
    reflect(renderer, camera, active, both) {
      turn = active ? (active.side > 0 ? 1 : 0) : 1 - turn;
      (both ? [0, 1] : [turn]).forEach((i) => mirrors[i].render(renderer, scene, camera));
    },
    // Blick in den Gang; s = Nummer des Objektpaars (0 = am Eingang)
    pose(s, aspect) {
      const fov = viewFov(aspect), half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
      return { pos: v3(0, YC + EYE, pairZ(s) + clamp(SLOT_X / (half * 0.6), 4.2, 8)), quat: q.setFromEuler(e.set(-0.03, 0, 0, 'YXZ')).clone(), fov };
    },
    /* Treppe als Teil des Ganges: s von 0 (Fuß der Treppe) bis -STAIRS (oben in der Kirche). turn = 0 Blick nach hinten in die Krypta, 1 umgedreht */
    STAIRS: 5,
    walk(s, aspect, turn, yaw, t) {
      leanK = 0;
      const base = this.pose(Math.max(0, s), aspect), pos = base.pos; if (s < 0) { const key = aspect.toFixed(3); if (key !== climbKey) { climbKey = key; climb = this.path(this.pose(0, aspect).pos); } const u = clamp(1 + s / this.STAIRS, 0, 1); climb.getPointAt(u, pos); pos.y += Math.sin(u * 46) * 0.035 * smoothstep(u, 0.12, 0.3) * (1 - smoothstep(u, 0.75, 0.95)); pos.x += Math.sin(t * 0.25) * 0.1 * smoothstep(pos.z, 3, 5.2); }
      return { pos, quat: q.setFromEuler(e.set(lerp(this.pitchAt(pos.z), this.climbAt(pos.z), turn), yaw, 0, 'YXZ')).clone(), fov: s < 0 ? this.fovAt(pos.z, aspect) : base.fov };
    },
    /** Beide Seiten des Buchs auf dem Pult als vier Punkte (oben links, oben rechts, unten rechts, unten links) */
    pageQuad() {
      const [a, b] = BOOK.both, d = BOOK.d;
      return [[a, -d], [b, -d], [b, d], [a, d]].map(([x, z]) => BOOK.c.clone().add(v3(x, 0, 0)).addScaledVector(BOOK.v, z));
    },
    /** Senkrecht über dem offenen Buch, so nah, dass die Seiten den Bildschirm füllen. fillH = Anteil der Höhe, den die Seiten haben dürfen */
    reading(aspect, spread, fillH = 0.8) {
      const fov = 45, half = Math.tan(THREE.MathUtils.degToRad(fov / 2)), [a, b] = spread ? BOOK.both : BOOK.one, w = b - a, h = BOOK.d * 2;
      const d = Math.max(w / (0.94 * 2 * half * aspect), h / (fillH * 2 * half)), c = BOOK.c.clone().add(v3((a + b) / 2, 0, 0)), pos = c.clone().addScaledVector(BOOK.n, d);
      m4.lookAt(pos, c, UP); return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(m4), fov, c, d };
    },
    /** Breite und Höhe beider Seiten beim Lesen, als Anteil der Bildhöhe */
    pageSize(aspect, spread, fillH) { const { d, fov } = this.reading(aspect, spread, fillH), k = 1 / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * d); return [(BOOK.both[1] - BOOK.both[0]) * k, BOOK.d * 2 * k]; },
    /** Vom Stand am Pult (from) bis über das Buch, u von 0 bis 1. Der Blick wandert zuerst auf das Buch und bleibt dort */
    lean(u, from, aspect, spread, fillH) {
      const to = this.reading(aspect, spread, fillH), k = smoothstep(u, 0, 1), pos = from.pos.clone().lerp(to.pos, k), look = v3(0, 0, -from.pos.distanceTo(to.c)).applyQuaternion(from.quat).add(from.pos).lerp(to.c, smoothstep(u, 0, 0.6));
      leanK = k; m4.lookAt(pos, look, UP); return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(m4), fov: lerp(from.fov, to.fov, k) };
    },
    // Nahaufnahme eines Objekts
    closeup(slot, aspect) {
      const fov = aspect < 1 ? 45 + (1 - aspect) * 28 : 45, t = Math.tan(THREE.MathUtils.degToRad(fov / 2)), d = clamp(0.85 / (t * Math.min(1, aspect)), 2.5, 3.4);
      const pos = v3(slot.side * SLOT_X - slot.side * d * 0.82, OBJ_Y + 0.1, slot.z + d * 0.57);
      m4.lookAt(pos, v3(slot.side * SLOT_X, OBJ_Y - d * t * 0.22, slot.z), UP);
      return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(m4), fov };
    },
    // Fahrt von der Kirche (Startpunkt der Kamera) die Treppe hinab bis zum Punkt end
    path: (stop) => new THREE.CatmullRomCurve3([v3(0, 0.3, 5.2), v3(0, 0.22, 3.6), v3(0, -0.75, 1.1), v3(0, -3.05, -2.3), v3(0, -5.6, -5.9), v3(0, YC + EYE, -8.6), v3(0, YC + EYE, Math.min(stop.z, -9.2) + 0.3), stop.clone().setZ(Math.min(stop.z, -9.5))], false, 'centripetal'),
    // Neigung und Brennweite hängen nur davon ab, wo auf der Treppe die Kamera gerade ist
    pitchAt: (z) => -0.058 * smoothstep(z, 3, 5.2) - 0.03 * smoothstep(-z, 6, 9) - 0.6 * (1 - smoothstep(z, 1.8, 4.9)) * (1 - smoothstep(-z, 4.2, 8.6)),
    // Blick beim Hinaufgehen: die Treppe hoch, durch die Luke auf die Rosette
    climbAt: (z) => -0.03 + 0.5 * smoothstep(z, -10, -6.5) * (1 - smoothstep(z, -1.2, 2.6)),
    fovAt: (z, aspect) => lerp(45, viewFov(aspect), smoothstep(-z, 1, 8)),
    update(t, dt, s, active) {                                                         // s = Position im Gang, active = Objekt in Nahaufnahme
      uTime.value = t;
      const near = clamp(Math.round(s), 0, pairs - 1), f = 1 - Math.exp(-dt * 5);
      focus.forEach((l, i) => {
        const slot = slots.find((o) => o.pair === near && o.side === (i ? 1 : -1));
        l.position.z = lerp(l.position.z, pairZ(s) + 1.4, f);
        if (slot) l.color.lerp(slot.color.clone().lerp(white, 0.75), f);
        l.intensity = lerp(l.intensity, l.userData.base * (!slot ? 0.3 : active && active !== slot ? 0.4 : active ? 1.5 : slot.has ? 1 : 0.45), f);
      });
      under.forEach((l, i) => { const slot = slots.find((o) => o.pair === near && o.side === (i ? 1 : -1)); if (!slot) { l.intensity = 0; return; } l.position.z = slot.z; l.color.copy(slot.color); l.intensity = lerp(l.intensity, slot.has ? l.userData.base : 0, f); });
      ahead.position.z = lerp(ahead.position.z, pairZ(s) - BAY * 1.2, f);
      deskGlow.material.opacity = (0.26 + 0.1 * Math.sin(t * 1.8)) * (1 - leanK); gem.rotation.y = Math.sin(t * 0.5) * 0.3; gem.userData.look(t); gem.userData.lace.rotation.z = t * 0.07;
      slots.forEach((o, i) => {
        o.k.value = lerp(o.k.value, o.has ? (active === o ? 0.6 : 0.5) : 0.1, f);
        o.ring.material.opacity = o.has ? 1 : 0.35;
        o.pivot.position.y = OBJ_Y + Math.sin(t * 1.3 + i * 1.7) * 0.035;
        if (o.obj) { const k = clamp((t - o.born) / 0.7, 0.001, 1); o.obj.scale.setScalar(OBJ_SCALE * (1 - Math.pow(1 - k, 3))); }
        if (active !== o) { o.pivot.rotation.x *= 1 - f; if (o.has) o.pivot.rotation.y += dt * 0.35; }
      });
    },
  };
}
