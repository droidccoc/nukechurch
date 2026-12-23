// Punkte, die an zufälligen Stellen über dem Klickziel auftauchen. Antippen, bevor ihr Ring abgelaufen ist.
// Jeder Raum hat eigene Punkte: Rippenknospen im Ossuary, Pfeifenkränze in der Orgelkammer, Blüten im Garten … (STYLE).
// Jeder fünfte ist groß und löst die Besonderheit des Raums aus. Was ein Punkt einbringt, steht in daten.js (TAP).
import * as THREE from '../raum/three-raum.js';
import { lancetPath, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { byRoom } from './daten.js';

/* ============ HIER STELLST DU DIE PUNKTE EIN ============ */
const FEEL = {
  small: 0.185, big: 0.285,      // Radius in Metern
  round: 5,                      // jeder wievielte Punkt ist groß
  gap: [0.6, 0.34],              // Sekunden zwischen zwei Punkten, ohne und mit voller Kombo
  most: [3, 5],                  // so viele sind höchstens gleichzeitig da, ohne und mit voller Kombo
  touch: 40, mouse: 28,          // so viele Bildpunkte darf man mindestens danebenliegen
  space: 0.62,                   // Mindestabstand zwischen zwei Punkten in Metern
  burst: 0.62, fade: 0.35,       // Dauer des Aufplatzens und des Verblassens in Sekunden
};
const TAU = Math.PI * 2, { sin, cos, random, PI } = Math, { smoothstep, lerp, clamp } = THREE.MathUtils, MAX = 12, MANY = 12;
const step = (t) => Math.floor(t) + smoothstep(t % 1, 0.55, 1);                                              // ruckt weich von Raste zu Raste
/* Aussehen je Raum. Radius eines Punkts = 1.  core = Kern, leaf = ein Blatt des Kranzes, n = so viele Blätter, come = [x, y, Drehung], woher er kommt
   pose(o, q): stellt Blatt q.i auf. q.a = Winkel, q.open = 0 zu bis 1 offen, q.b = Aufplatzen 0 bis 1, q.t = Zeit.   beat(o, q) bewegt den Kern
   ring = Form des Zeitrings: [Zahl der Wellen, Höhe, Schärfe] */
const STYLE = byRoom({
  // Ossuary: Rippen klappen auf wie eine Knospe, darin glimmt ein Herz
  2: { n: 8, leaf: () => pipe([v3(0.2, 0, -0.05), v3(0.62, 0, 0.3), v3(1.02, 0, 0.12), v3(1.12, 0, -0.1)], 0.085, 14, false, 6), mat: 'pearl', core: () => new THREE.IcosahedronGeometry(0.4, 1), glow: '#ff9a6a', come: [0, -0.5, 0.6], ring: [8, 0.05, 1],
    pose(o, q) { o.rotation.set(0, lerp(-1.35, -0.08 - 0.12 * sin(q.t * 2.2), q.open) + q.b * 0.5, q.a, 'ZYX'); o.position.set(cos(q.a) * q.b * 1.1, sin(q.a) * q.b * 1.1, q.b * 0.4); } , beat(o, q) { o.scale.setScalar(1 + 0.12 * Math.max(0, sin(q.t * 4.4)) ** 3); } },
  // Server Room: Würfel auf einem Quadrat, das in Rasten dreht
  3: { n: 8, leaf: () => new THREE.BoxGeometry(0.3, 0.3, 0.16), mat: 'chrome', core: () => new THREE.OctahedronGeometry(0.46, 0), glow: '#7fe8d0', come: [0.9, 0, 0], ring: [4, 0.16, 2.4],
    pose(o, q) { const a = q.a + step(q.t * 0.9) * (PI / 4), k = 0.92 / Math.max(Math.abs(cos(a)), Math.abs(sin(a))), r = lerp(0.1, k, q.open) * (1 + q.b * 1.5); o.position.set(cos(a) * r, sin(a) * r, 0); o.rotation.set(0, q.b * 3, step(q.t * 0.9 + q.i * 0.1) * PI / 2); }, beat(o, q) { o.rotation.set(q.t, q.t * 1.3, 0); } },
  // Organ Chamber: ein Kranz aus Pfeifen, die wie Pegel auf und ab gehen
  4: { n: 12, leaf: () => mergeParts([new THREE.CylinderGeometry(0.1, 0.07, 1, 9).translate(0, 0.5, 0), new THREE.TorusGeometry(0.1, 0.025, 5, 12).rotateX(PI / 2).translate(0, 1, 0)]), mat: 'gold', core: () => new THREE.SphereGeometry(0.36, 16, 10), glow: '#ffcf6a', come: [0, 0.7, 0], ring: [12, 0.07, 1],
    pose(o, q) { const L = (0.42 + 0.22 * sin(q.t * 5 + q.i * 1.7) * q.open) * lerp(0.2, 1, q.open) * (1 + q.b * 1.4); o.rotation.set(0, 0, q.a - PI / 2); o.position.set(cos(q.a) * (0.46 + q.b * 1.1), sin(q.a) * (0.46 + q.b * 1.1), 0); o.scale.set(1, L, 1); } },
  // Culture Vault: eine wabbelnde Blase mit kleinen Tropfen, platzt durch Teilung
  5: { n: 6, leaf: () => new THREE.SphereGeometry(0.2, 12, 9), mat: 'pearl', tint: '#9ff0ff', core: () => new THREE.SphereGeometry(0.62, 22, 16), skin: 'pearl', glow: '#d9a0ff', come: [0.15, -0.6, 0], ring: [3, 0.07, 1],
    pose(o, q) { const a = q.a + q.t * 0.8 + sin(q.t + q.i) * 0.3, r = lerp(0.2, 0.98, q.open) + 0.08 * sin(q.t * 3 + q.i * 2) + q.b * 1.2; o.position.set(cos(a) * r, sin(a) * r, 0.15); o.scale.setScalar((0.7 + 0.5 * ((q.i * 0.37) % 1)) * (1 + q.b)); }, beat(o, q) { const w = 0.1 * sin(q.t * 4.2); o.scale.set(1 + w, 1 - w, 1); } },
  // Reactor Nave: Brennstäbe, die sich um einen Kern drehen
  6: { n: 6, leaf: () => mergeParts([new THREE.CylinderGeometry(0.13, 0.13, 0.62, 10), new THREE.TorusGeometry(0.15, 0.035, 5, 12).rotateX(PI / 2).translate(0, 0.2, 0), new THREE.TorusGeometry(0.15, 0.035, 5, 12).rotateX(PI / 2).translate(0, -0.2, 0)]), mat: 'chrome', core: () => new THREE.IcosahedronGeometry(0.44, 0), glow: '#ff7a3a', come: [0, 0, 2.4], ring: [6, 0.1, 1.6],
    pose(o, q) { const a = q.a + q.t * 1.1, r = lerp(0.1, 0.86, q.open) + q.b * 1.3; o.position.set(cos(a) * r, sin(a) * r, 0); o.rotation.set(0, 0, a - PI / 2 + q.b * 4); }, beat(o, q) { o.rotation.set(q.t * 1.5, q.t, 0); o.scale.setScalar(1 + 0.08 * sin(q.t * 9)); } },
  // Halo Chapel: Rosette aus Spitzbögen, innen und außen gegeneinander
  7: { n: 12, leaf: () => pipe(lancetPath(0.46, 0.78).getPoints().slice(0, -1).map((p) => v3(p.y + 0.3, p.x, 0)), 0.05, 20, true, 5), mat: 'gold', core: () => new THREE.SphereGeometry(0.3, 16, 12), glow: '#ff9ade', come: [0, 0, -3], ring: [12, 0.06, 1],
    pose(o, q) { const inner = q.i % 2, a = q.a + q.t * (inner ? -0.7 : 0.5); o.rotation.set(0, lerp(-1.2, 0, q.open), a, 'ZYX'); o.scale.setScalar((inner ? 0.72 : 1) * (1 + q.b * 1.2)); o.position.z = inner ? 0.1 : 0; } },
  // Thorn Garden: eine Knospe, die aufblüht. Getroffen fliegen die Blätter davon
  8: { n: 9, leaf: () => { const g = new THREE.SphereGeometry(0.5, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, y + 0.52, p.getX(i) * (0.35 + 0.45 * (y + 0.5)), p.getZ(i) * 0.22 + 0.22 * (y + 0.5) ** 2); } g.computeVertexNormals(); return g; }, mat: 'pearl', tint: '#ff8ab8', core: () => new THREE.SphereGeometry(0.3, 14, 10), glow: '#d8ff7a', come: [0, -0.35, 1.2], ring: [9, 0.08, 1],
    pose(o, q) { o.rotation.set(0, lerp(-1.5, -0.12 - (q.i % 3) * 0.18, q.open), q.a + q.b * 1.6, 'ZYX'); o.position.set(cos(q.a + q.b) * q.b * 1.5, sin(q.a + q.b) * q.b * 1.5 - q.b * q.b * 0.5, (q.i % 3) * 0.05); } },
  // Star Vault: ein Stern, fällt schräg herein und funkelt
  9: { n: 10, leaf: () => new THREE.ConeGeometry(0.13, 0.95, 4).rotateZ(-PI / 2).translate(0.62, 0, 0), mat: 'chrome', core: () => new THREE.SphereGeometry(0.36, 16, 12), glow: '#fff0b8', come: [1.1, 0.9, 1], ring: [24, 0.035, 1],
    pose(o, q) { const long = q.i % 2 ? 0.62 : 1; o.rotation.set(q.t * 0.6, 0, q.a + q.t * 0.25, 'ZYX'); o.scale.set(long * lerp(0.2, 1 + 0.14 * sin(q.t * 6 + q.i * 2), q.open) * (1 + q.b * 1.3), 1 - q.b * 0.6, 1 - q.b * 0.6); } },
  // Bell Foundry: Glöckchen im Kranz, schwingen, fliegen beim Treffer auseinander
  10: { n: 7, leaf: () => new THREE.LatheGeometry([[0, 0.3], [0.08, 0.28], [0.13, 0.12], [0.2, 0]].map((p) => new THREE.Vector2(...p)), 14).translate(0.62, 0, 0), mat: 'gold', core: () => new THREE.SphereGeometry(0.32, 14, 10), glow: '#ff8a3a', come: [0, 0.9, 0], ring: [7, 0.07, 1.2],
    pose(o, q) { const a = q.a + Math.sin(q.t * 2) * 0.1, r = lerp(0.2, 1, q.open) * (1 + q.b * 1.4); o.position.set(cos(a) * r - 0.62, sin(a) * r, 0); o.rotation.set(0, 0, Math.sin(q.t * 6 + q.i) * 0.4 * q.open + q.b * 3); o.scale.setScalar(lerp(0.4, 1.05, q.open)); }, beat(o, q) { o.scale.setScalar(1 + 0.15 * Math.max(0, sin(q.t * 3)) ** 4); } },
  // Drowned Baptistry: Wasserring aus Tropfen, der sich wie eine Welle hebt
  11: { n: 9, leaf: () => { const g = new THREE.SphereGeometry(0.17, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.17; if (y > 0) p.setXYZ(i, p.getX(i) * (1 - y * 0.7), p.getY(i) * (1 + y), p.getZ(i) * (1 - y * 0.7)); } g.computeVertexNormals(); return g; }, mat: 'pearl', tint: '#8af0ff', core: () => new THREE.SphereGeometry(0.42, 20, 14), skin: 'pearl', glow: '#6af0d8', come: [0, -0.8, 0], ring: [9, 0.05, 1],
    pose(o, q) { const r = lerp(0.3, 0.95, q.open) + q.b * 1.2; o.position.set(cos(q.a) * r, sin(q.a) * r + 0.08 * sin(q.t * 3 + q.i * 0.7), 0); o.rotation.set(0, 0, q.a - PI / 2); o.scale.setScalar(0.8 + 0.3 * sin(q.t * 3 + q.i * 0.7)); }, beat(o, q) { const w = 0.08 * sin(q.t * 3.6); o.scale.set(1 + w, 1 - w, 1); } },
});
/* ======================================================== */
const spring = (k) => (k >= 1 ? 1 : 1 - Math.exp(-6.5 * k) * cos(k * 9.5));
export function buildPoints() {
  const group = new THREE.Group(); group.visible = false;
  // Ringe: dunkler Grund, Zeitring, Lockwelle und Stoßwelle beim Treffer. data = [Restzeit, Aufplatzen, golden, Deckkraft], seed
  const quad = new THREE.PlaneGeometry(6, 6), data = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), seeds = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); data.setUsage(THREE.DynamicDrawUsage); quad.setAttribute('aData', data); quad.setAttribute('aSeed', seeds);
  const u = { uT: { value: 0 }, uCol: { value: new THREE.Color() }, uRing: { value: new THREE.Vector3(8, 0.05, 1) }, uRage: { value: 0 } };
  const rings = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'attribute vec4 aData; attribute float aSeed; varying vec4 vD; varying float vS; varying vec2 vP; void main(){ vD = aData; vS = aSeed; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uRage; uniform vec3 uCol, uRing; varying vec4 vD; varying float vS; varying vec2 vP;
      void main(){
        float a = atan(vP.x, vP.y), w = cos(a * uRing.x), f = 1. + uRing.y * sign(w) * pow(abs(w), 1. / uRing.z), r = length(vP) / f, life = vD.x, b = vD.y;
        vec3 col = mix(uCol, vec3(1., .8, .25), vD.z); col = mix(col, vec3(1., .2, .12), uRage * .5); float alive = 1. - smoothstep(0., .12, b);
        float disc = smoothstep(1.5, 1.05, r) * .62 * alive;
        float turn = fract(a / 6.28318 + 1.), left = smoothstep(life + .006, life - .006, turn), band = smoothstep(.09, .05, abs(r - 1.4)), groove = smoothstep(.13, .1, abs(r - 1.4));
        vec3 hurry = mix(vec3(1., .25, .2), mix(col, vec3(1.), .55), smoothstep(.12, .4, life));
        float lure = fract(uT * .75 + vS), wave = smoothstep(.05, 0., abs(r - 1.45 - lure * .8)) * (1. - lure) * (1. - lure) * .7 * alive;
        float shock = smoothstep(.16 + b * .2, 0., abs(r - 1. - b * 1.75)) * (1. - b) * (1. - b) * step(.001, b), flash = exp(-r * r * 1.6) * pow(1. - b, 4.) * step(.001, b);
        vec3 o = vec3(.02, .012, .045); float al = max(disc, groove * .8 * alive);
        o = mix(o, hurry, band * left * alive); al = max(al, band * left * alive);
        float add = max(wave, max(shock, flash)); o = mix(o, mix(col, vec3(1.), .35 + .6 * flash), add / max(.001, max(add, al))); al = max(al, add);
        gl_FragColor = vec4(o, al * vD.w);
        #include <colorspace_fragment>
      }` }), MAX); rings.frustumCulled = false; rings.renderOrder = 10; group.add(rings);
  const sets = new Map(), o = new THREE.Object3D(), base = new THREE.Object3D(), m = new THREE.Matrix4(), hue = new THREE.Color(), goldTone = new THREE.Color('#ffd84a'), white = new THREE.Color('#ffffff'), tmp = v3(0, 0, 0);
  const set = (r) => { if (!sets.has(r)) { const s = STYLE[r], leafs = new THREE.InstancedMesh(s.leaf(), shine(s.mat), MAX * MANY), cores = new THREE.InstancedMesh(s.core(), s.skin ? shine(s.skin) : new THREE.MeshBasicMaterial({ fog: false }), MAX); [leafs, cores].forEach((q) => { q.frustumCulled = false; q.renderOrder = 11; q.material.transparent = true;      // sonst läge der dunkle Grund darüber
    q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.setColorAt(0, white); group.add(q); }); sets.set(r, { s, leafs, cores, glow: new THREE.Color(s.glow), tint: new THREE.Color(s.tint || '#ffffff') }); } return sets.get(r); };
  let list = [], made = 0, gold = false, clean = true, wait = 0.3, kind = 2, done = 0, lastHit = -9, now = 0, spot = v3(0, 0, 0);

  /* Freie Plätze: view = { camera, w, h, rects }. rects sind Buttons und Anzeigen in Bildpunkten, [links, oben, rechts, unten, bleibt], keine Punkte dahinter */
  let view = null, look = 0;
  const covered = (x, y, big, room, wander = 0, all = true) => {
    if (!view?.rects.length) return 0; const { camera, w, h } = view, size = (big ? FEEL.big : FEEL.small) * 1.5 + wander; camera.updateMatrixWorld(); tmp.set(x, room.at.y + y, room.at.z + 1.3).project(camera); const a = (tmp.x + 1) / 2 * w, b = (1 - tmp.y) / 2 * h; tmp.set(x + size, room.at.y + y, room.at.z + 1.3).project(camera); const r = Math.abs((tmp.x + 1) / 2 * w - a);
    let hid = Math.max(0, r - a, a + r - w, r - b, b + r - h); for (const q of view.rects) { if (!all && !q[4]) continue; const over = r - Math.hypot(Math.max(q[0] - a, 0, a - q[2]), Math.max(q[1] - b, 0, b - q[3])); if (over > 0) hid = Math.max(hid, over); } return hid;
  };
  function spawn(room, rules, tall) {
    made++; if (made % FEEL.round === 1) gold = random() < rules.gold;
    const big = made % FEEL.round === 0, W = tall ? 0.8 : innerWidth > innerHeight * 2 ? 0.95 : 1.28, live = list.filter((p) => !p.b && !p.gone); let best = null, far = -Infinity;
    for (let i = 0; i < 24; i++) { const x = lerp(-W, W, random()), y = lerp(-0.92, 1.0, random()), d = Math.min(9, ...live.map((p) => Math.hypot(p.x - x, p.y - y))), q = Math.min(d, FEEL.space * 1.5) + random() * 0.25 - (Math.hypot(spot.x - x, spot.y - y) < 0.35 ? 0.5 : 0) - covered(x, y, big, room, rules.rage ? 0.16 : 0) * 0.5; if (q > far) { far = q; best = [x, y]; } }
    list.push({ x: best[0], y: best[1], age: 0, life: rules.life * (big ? 1.25 : 1) * lerp(1, 0.82, rules.level), big, gold, b: 0, gone: 0, seed: random(), slack: rules.slack, wander: rules.rage ? 0.16 : 0, pos: v3(0, 0, 0) });
  }
  const place = (p, room) => { const w = p.wander; p.pos.set(p.x + sin(now * 1.7 + p.seed * 20) * w, room.at.y + p.y + cos(now * 1.3 + p.seed * 20) * w, room.at.z + 1.3); return p.pos; };
  const px = (p, camera, w, h) => { tmp.copy(p.pos).project(camera); const x = (tmp.x + 1) / 2 * w, y = (1 - tmp.y) / 2 * h; tmp.copy(p.pos); tmp.x += p.big ? FEEL.big : FEEL.small; tmp.project(camera); return [x, y, Math.abs((tmp.x + 1) / 2 * w - x)]; };
  const ready = (p) => !p.b && !p.gone && p.age > 0.1;
  return {
    group,
    reset() { list = []; made = 0; clean = true; done = 0; wait = 0.35; group.visible = false; },
    /** Getippt. Ergebnis: Liste aus { type: 'node' | 'finish' | 'miss', … }. node = kleiner Punkt, finish = großer */
    tap(x, y, mouse, camera, w, h, room) {
      const live = list.filter(ready); camera.updateMatrixWorld(); let hit = null, near = 1e9;
      for (const p of live) { const [a, b, r] = px(p, camera, w, h), d = Math.hypot(a - x, b - y); if (d < Math.max(r * 1.45, mouse ? FEEL.mouse : FEEL.touch) * p.slack && d < near) { near = d; hit = p; } }
      if (!hit) { if (!live.length || now - lastHit < 0.14) return []; clean = false; return [{ type: 'miss' }]; }      // ein Doppeltipp auf denselben Punkt zählt nicht als Fehler
      hit.b = 0.001; lastHit = now; spot.set(hit.x, hit.y, 0); const how = { gold: hit.gold, high: clamp((hit.y + 1) / 2.1, 0, 1), side: clamp(hit.x, -1, 1), pos: hit.pos.clone() };
      if (!hit.big) { done = Math.min(FEEL.round - 1, done + 1); return [{ type: 'node', step: done / FEEL.round, ...how }]; }
      const perfect = clean; clean = true; done = 0; return [{ type: 'finish', perfect, size: 8, ...how }];
    },
    /** Läuft in jedem Bild. rules = { life, gold, slack, level, rage } oder null: keine Punkte. Ergebnis: verpasste Punkte als { type: 'late' } */
    update(t, dt, rules, room, r, tall, free) {
      const out = []; now = t; view = free; if (!rules || !room || !STYLE[r]) { if (list.length || group.visible) { list = []; group.visible = false; wait = 0.3; } return out; }
      const S = set(r), s = S.s; if (kind !== r) { kind = r; list = []; } sets.forEach((q, k) => { q.leafs.visible = q.cores.visible = k === r; }); group.visible = true;
      u.uT.value = t; u.uCol.value.set(room.color); u.uRing.value.set(...s.ring); u.uRage.value += ((rules.rage ? 1 : 0) - u.uRage.value) * Math.min(1, dt * 4);
      const live = list.filter((p) => !p.b && !p.gone).length; wait -= dt * (live < 2 ? 3.2 : 1);
      if (wait <= 0 && live < Math.round(lerp(...FEEL.most, rules.level)) && list.length < MAX) { spawn(room, rules, tall); wait = lerp(...FEEL.gap, rules.level) * (0.8 + random() * 0.4); }
      for (const p of list) { p.age += dt; if (p.b) p.b = Math.min(1, p.b + dt / FEEL.burst); else if (p.gone) p.gone += dt; else if (p.age > p.life + 0.3) { p.gone = 0.001; clean = false; out.push({ type: 'late', pos: place(p, room).clone() }); } }
      list = list.filter((p) => p.b < 1 && p.gone < FEEL.fade);
      // taucht ein Button über einem Punkt auf, gleitet der Punkt an einen freien Platz
      if ((look -= dt) < 0 && view) { look = 0.25; for (const p of list) { if (p.b || p.gone || p.to || !covered(p.x, p.y, p.big, room, p.wander, false)) continue; let best = null, far = 1e9; for (let i = 0; i < 40; i++) { const W = tall ? 0.8 : 1.28, x = lerp(-W, W, random()), y = lerp(-0.92, 1, random()), near = list.some((q) => q !== p && Math.hypot(q.x - x, q.y - y) < FEEL.space) ? 1 : 0, d = Math.hypot(p.x - x, p.y - y) + near + covered(x, y, p.big, room, p.wander) * 9; if (d < far) { far = d; best = [x, y]; } } p.to = best; } }
      for (const p of list) if (p.to && !p.b) { const k = Math.min(1, dt * 12); p.x += (p.to[0] - p.x) * k; p.y += (p.to[1] - p.y) * k; if (Math.hypot(p.to[0] - p.x, p.to[1] - p.y) < 0.01) p.to = null; }
      let c = 0; list.forEach((p, k) => {
        place(p, room); const e = spring(p.age / 0.7), inn = 1 - smoothstep(p.age, 0, 0.5), open = smoothstep(p.age, 0.08, 0.6) * (p.gone ? 1 - p.gone / FEEL.fade : 1), b = p.b ? 1 - (1 - p.b) ** 2.6 : 0, out1 = p.gone ? 1 - smoothstep(p.gone, 0, FEEL.fade) : 1, size = (p.big ? FEEL.big : FEEL.small) * Math.max(0.001, e) * out1, time = t + p.seed * 10;
        base.position.set(p.pos.x + s.come[0] * inn * inn * 0.8, p.pos.y + s.come[1] * inn * inn * 0.8 + sin(time * 1.6) * 0.012, p.pos.z); base.rotation.set(0, 0, s.come[2] * inn); base.scale.setScalar(size); base.updateMatrix(); rings.setMatrixAt(k, base.matrix);
        data.setXYZW(k, clamp(1 - (p.age - 0.3) / p.life, 0, 1), p.b, p.gold ? 1 : 0, Math.min(1, p.age / 0.2) * out1); seeds.setX(k, p.seed);
        const shrink = 1 - smoothstep(p.b, 0.35, 1);
        for (let i = 0; i < s.n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0, 'XYZ'); o.scale.setScalar(1); s.pose(o, { i, a: (i / s.n) * TAU, open, b, t: time }); o.scale.multiplyScalar(Math.max(0.0001, shrink)); o.updateMatrix(); m.multiplyMatrices(base.matrix, o.matrix); S.leafs.setMatrixAt(c, m); S.leafs.setColorAt(c, p.gold ? goldTone : S.tint); c++; }
        o.position.set(0, 0, 0.05); o.rotation.set(0, 0, 0, 'XYZ'); o.scale.setScalar(1); s.beat?.(o, { t: time }); o.scale.multiplyScalar(Math.max(0.0001, (0.55 + 0.45 * open) * (p.b ? (1 + b * 0.9) * (1 - smoothstep(p.b, 0.1, 0.7)) : 1))); o.updateMatrix(); m.multiplyMatrices(base.matrix, o.matrix); S.cores.setMatrixAt(k, m); S.cores.setColorAt(k, hue.copy(p.gold ? goldTone : S.glow).lerp(white, p.b ? 0.6 : 0.12 + 0.12 * sin(time * 5)));
      });
      rings.count = S.cores.count = list.length; S.leafs.count = c; [rings, S.leafs, S.cores].forEach((q) => { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }); data.needsUpdate = seeds.needsUpdate = true;
      return out;
    },
    /** Punkte, die man gerade treffen kann, in Bildpunkten, der älteste zuerst. Für den Autopiloten */
    where(camera, w, h) { camera.updateMatrixWorld(); return list.filter((p) => ready(p) && p.age > 0.33).sort((a, b) => a.age - b.age).reverse().map((p) => px(p, camera, w, h)); },
  };
}
