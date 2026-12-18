// Ladebildschirm beim Betreten eines Raums: Der Wächter schwebt vor seinem Portal, hebt die Hände, und das Portal geht mit dem Fortschritt auf.
// Raum 0 ist der Startbildschirm: statt des Wächters steht dort die Kirche von außen (fassade.js).
// Bei 100 Prozent tritt er zur Seite, und die Kamera fliegt hindurch. Text und Prozentzahl liegen als HTML darüber (#laden).
import * as THREE from '../raum/three-raum.js';
import { glowPoints, mergeParts, shine, v3 } from '../raum/formen.js';
import { ROOMS } from './daten.js';
import { makeEyeHand } from './hand.js';
import { makeKeeper, makePortal, moveParts } from './tueren.js';
import { GATE, buildFacade } from './fassade.js';
import { buildOutside } from './draussen.js';
import { setLetters } from '../schrift/schrift.js';
import { irisMaterial } from '../raum/muster.js';
import { boneBar, ringBand, textRing } from '../raum/tuer.js';

/* ============ HIER STELLST DU DEN LADEBILDSCHIRM EIN ============ */
const TIME = { first: 2.4, again: 1.15, fly: 0.55, start: 1.3, back: 1.7 };     // Mindestdauer beim ersten und bei späteren Besuchen, Dauer des Durchflugs, des Flugs in die Kirche und des Rückwegs in Sekunden
/* ================================================================ */
const { clamp, lerp, smoothstep } = THREE.MathUtils;
export function buildLoader() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.05, 60), uTime = { value: 0 }, col = new THREE.Color(), seen = new Set(), sets = new Map();
  // Hintergrund: Tunnel aus weichen Ringen und Strahlen in der Raumfarbe, wird mit dem Fortschritt heller
  const back = { uTime, uP: { value: 0 }, uAspect: { value: 1 }, uFly: { value: 0 }, uCol: { value: col } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: back, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform float uTime, uP, uAspect, uFly; uniform vec3 uCol; varying vec2 vUv;
      void main(){
        vec2 c = (vUv - vec2(.5, .54)) * vec2(uAspect, 1.); float r = length(c) + 1e-3, a = atan(c.y, c.x), d = .22 / r + uTime * (.12 + uFly * 2.), fold = abs(fract(a * 6. / 6.283) - .5) * 2.;
        float wave = sin(d * 9. + sin(a * 6.) * .9 + sin(uTime * .3) * 1.5), ring = smoothstep(.2, 1., wave), ray = pow(1. - fold, 3.) * smoothstep(.1, .7, r);
        vec3 deep = mix(vec3(.012, .01, .035), uCol * .16, smoothstep(.9, .1, r)), o = deep + uCol * ring * (.05 + .16 * uP) * smoothstep(1.1, .25, r) + uCol * ray * (.04 + .1 * uP) + uCol * exp(-r * 6.) * uP * .22 + vec3(1.) * uFly * uFly * .9;
        gl_FragColor = vec4(o, 1.);
        #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  // Boden aus Ringen, schwebende Signale, die zum Wächter ziehen
  const floorMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8 }), floor = new THREE.Mesh(mergeParts([0.8, 1.15, 1.6, 2.2].map((r) => new THREE.TorusGeometry(r, 0.01, 4, 60).rotateX(Math.PI / 2))), floorMat); floor.position.y = -1.28; scene.add(floor);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.07, 30), shine('steel')); disc.position.set(0, -1.3, 0.35); scene.add(disc);
  const N = 46, bits = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.022, 0), new THREE.MeshBasicMaterial(), N), o = new THREE.Object3D(), halo = glowPoints(scene, [v3(0, 0, -0.2)], 0xffffff, 5.5, 0.2); bits.frustumCulled = false; scene.add(bits);
  const set = (r) => { if (!sets.has(r) && r === 0) { const root = new THREE.Group(), box = document.createElement('div'); setLetters(box, 'Nukechurch', 'logo', { max: 640, maxH: 90, tall: 0.5, margin: 0 }); const facade = buildFacade(uTime, box.querySelector('canvas')); root.add(facade.g); facade.g.position.set(0, -1.24, -0.3); const outside = buildOutside(uTime); root.add(outside.g); scene.add(root); sets.set(0, { root, facade, outside }); } if (!sets.has(r)) { const root = new THREE.Group(), portal = makePortal(r, uTime), keeper = makeKeeper(r, uTime); portal.g.scale.setScalar(2.5); portal.g.position.set(0, 0.05, -0.35); keeper.man.scale.setScalar(1.75); root.add(portal.g, keeper.man); scene.add(root); sets.set(r, { root, portal, keeper }); } return sets.get(r); };
  let cur = null, room = 2, t0 = 0, shown = 0, fly = 0, min = 1, bye = false, rite = null;
  // Ritus beim Neustart: Reliquien steigen aus der versunkenen Kirche, dazu eine Lichtsäule. Beim Verlassen der Kirche werden Himmel und Boden warm
  const RELICS = 24, shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), shine('gold'), RELICS), crown = new THREE.Mesh(mergeParts([new THREE.TorusGeometry(1.05, 0.02, 7, 70), ...Array.from({ length: 12 }, (_, i) => new THREE.ConeGeometry(0.03, 0.22, 6).translate(0, 1.16, 0).rotateZ((i / 12) * Math.PI * 2))]), shine('chrome')), beamU = { uA: { value: 0 }, uT: uTime, uCol: { value: new THREE.Color() } };
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7).translate(0, 2.2, 0), new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uA, uT; uniform vec3 uCol; varying vec2 vUv; void main(){ float d = abs(vUv.x - .5) * 2., s = .75 + .25 * sin(vUv.y * 40. - uT * 14. + sin(vUv.x * 20.) * 2.), a = (exp(-d * d * 14.) * 1.2 + exp(-d * 5.) * .35) * s * smoothstep(0., .06, vUv.y) * smoothstep(1., .55, vUv.y); gl_FragColor = vec4(mix(uCol, vec3(1.), exp(-d * d * 60.)) * a * uA, 1.); }' }));
  const eyeHand = makeEyeHand(irisMaterial(uTime, { value: 0.003 }, { value: 0.3 }, 7)); eyeHand.arm.visible = false; scene.add(eyeHand.arm);
  /* Seal: flüssiges Chrom wie Lötzinn steigt auf, ein Ring aus Schrift und Chrom-Knochen kreist, dann fließt alles zu einem Siegel zusammen.
     Ignite: ein gelb-chromer Schwung (wie flüssiges Metall auf einem Plakat) schlingt sich um die Hand, Flammen steigen auf und ein Schriftring brennt. */
  const tinted = (name, c) => { const m = shine(name); m.color.set(c); return m; }, sealFx = new THREE.Group(), ignFx = new THREE.Group();
  const blobs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 14, 10), tinted('chrome', '#d8ecff'), RELICS), swooshMat = new THREE.MeshMatcapMaterial({ matcap: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffd81a'; g.fillRect(0, 0, 128, 128); [[44, 40, 34, '#ffffff'], [90, 84, 34, '#7a8ab8'], [24, 100, 26, '#9aaad8'], [100, 30, 20, '#fff6a0'], [64, 110, 22, '#3a4a7a']].forEach(([x, y, r, col]) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8).scale(1, 2.2, 1).translate(0, 0.08, 0), swooshMat, RELICS);
  const sealRing = ringBand(1.05, 0.16, textRing('SEALED * SEALED * ')), bones = new THREE.Mesh(mergeParts(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2; return boneBar(v3(Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0), v3(Math.cos(b) * 1.42, Math.sin(b) * 1.42, 0), 2, 0.03); })), shine('chrome'));
  const sealDisc = new THREE.Mesh(mergeParts([new THREE.SphereGeometry(0.46, 32, 16).scale(1, 1, 0.26), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return new THREE.SphereGeometry(0.09 + (i % 3) * 0.03, 10, 8).scale(1.2, 1, 0.4).translate(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0); })]), tinted('chrome', '#a8d4ff')), stamp = ringBand(0.22, 0.1, textRing('SEAL * ', '#0a1430', '#d8ecff')); stamp.position.z = 0.13; sealDisc.add(stamp);
  sealFx.add(sealRing, bones, sealDisc); sealDisc.position.z = 0.35; bones.position.z = -0.1;
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const u = i / 39, a = u * Math.PI * 3.4 + 0.6, r = 1.45 - u * 1.15; return v3(Math.cos(a) * r, -1.25 + u * 2.3, Math.sin(a) * r * 0.55); })), tube = new THREE.TubeGeometry(curve, 220, 0.11, 10, false);
  { const p = tube.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0); const { tubularSegments: S2, radialSegments: Q2 } = tube.parameters; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q2 + 1)) / S2, k = 0.25 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.1; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(k).add(c); p.setXYZ(i, q.x, q.y, q.z); } tube.computeVertexNormals(); }
  const swoosh = new THREE.Mesh(tube, swooshMat), ignRing = ringBand(1.1, 0.16, textRing('IGNITE * IGNITE * ', '#2a0a00', '#ffd84a')); ignFx.add(swoosh, ignRing); ignRing.position.z = -0.3;
  [blobs, flames, sealFx, ignFx].forEach((m) => { m.visible = false; m.frustumCulled = false; scene.add(m); }); sealFx.position.set(0, 0.35, 0.4); ignFx.position.set(0, 0.35, 0.4);
  shards.frustumCulled = false; [shards, crown, beam].forEach((m) => { m.visible = false; scene.add(m); }); beam.position.set(0, -1.3, 0.1); crown.position.set(0, 0.35, 0.4);
  const COLORS = { seal: '#7ab8ff', ignite: '#ff8a4a', leave: '#ffb38a' }, night = new THREE.Color('#8f7cf0'), tone = new THREE.Color();
  return {
    scene, camera, goal: 0,
    forced: null,                                                                   // Startbildschirm: Fortschritt 0 bis 1 kommt von außen
    get percent() { return Math.round(shown * 100); },
    /** back = Rückweg in die Kirche: Der Wächter verabschiedet sich, hinter der Tür liegt die Kirche */
    start(r, back = false) { rite = null; shards.visible = crown.visible = beam.visible = eyeHand.arm.visible = blobs.visible = flames.visible = sealFx.visible = ignFx.visible = false; room = r; bye = back; min = back ? TIME.back : seen.has(r) ? TIME.again : TIME.first; seen.add(r); sets.forEach((s) => { s.root.visible = false; }); cur = set(r); cur.root.visible = true; col.set(r ? ROOMS[r].color : '#8f7cf0'); this.goal = 0; shown = t0 = fly = 0; if (cur.portal) { cur.portal.leaves.open(0); cur.portal.pane.uniforms.uHas.value = 0; } disc.visible = floor.visible = sky.visible = r > 0; floorMat.color.copy(col); halo.material.color.copy(col); },
    /** kind = 'seal' | 'ignite' (Neustart mit n Reliquien) oder 'leave' (hinaus ins Freie) */
    perform(kind, n = 0) { this.start(0); rite = { kind, n: Math.min(RELICS, Math.max(1, n)), t: 0, speed: 1, end: kind !== 'leave' }; tone.set(COLORS[kind]); beamU.uCol.value.copy(tone); cur.root.scale.setScalar(1); },
    get rite() { return rite && { kind: rite.kind, t: rite.t, p: rite.p || 0, count: rite.count || 0 }; },
    hurry() { if (rite && rite.kind !== 'leave') rite.speed = 4; }, finish() { if (rite) rite.end = true; },
    /** Bild des fertigen Raums, erscheint im Portal */
    photo(tex) { const u = (cur.facade?.door || cur.portal.pane).uniforms; u.uMap.value = tex; u.uHas.value = tex ? 1 : 0; },
    /** Ergebnis: true, sobald die Kamera durch das Portal ist */
    update(t, dt, aspect) {
      if (rite) return performRite(t, dt, aspect);
      uTime.value = t; t0 += dt; shown = this.forced ?? Math.min(this.goal, t0 / min, shown + dt * 1.6); if (shown > 0.995) { shown = 1; fly = Math.min(1, fly + dt / (room ? TIME.fly : TIME.start)); } const p = shown, f = fly * fly, { portal, keeper, facade } = cur, joy = 0.25 + p * 0.75, wide = aspect > 1;
      back.uP.value = p; back.uAspect.value = aspect; back.uFly.value = f;
      if (facade) {
        const s = wide ? 0.43 : aspect > 0.6 ? 0.5 : Math.min(0.5, 0.28 + aspect * 0.42), y = -1.24 + GATE.h * s * 0.45; facade.g.scale.setScalar(s); facade.update(t, smoothstep(p, 0.05, 0.98)); camera.fov = wide ? 42 : 42 + (1 - aspect) * 26; camera.aspect = aspect;
        camera.position.set(Math.sin(t * 0.35) * 0.5 * (1 - f), lerp(0.1, y, smoothstep(fly, 0, 0.6)), lerp(wide ? 5 : 5.4, -0.25, f)); camera.lookAt(0, lerp(wide ? 0.02 : -0.12, y, smoothstep(fly, 0, 0.5)), -1); camera.updateProjectionMatrix(); cur.outside.update(t, p, 0, f, night); drift(t, p); return fly >= 1;
      }
      const K = keeper.K; portal.leaves.open(smoothstep(p, 0.12, 0.98));
      const aside = smoothstep(fly, 0, 0.7); camera.fov = wide ? 42 : 42 + (1 - aspect) * 26; camera.aspect = aspect; camera.position.set(Math.sin(t * 0.4) * 0.12 * (1 - f), lerp(0.02 + Math.sin(t * 0.5) * 0.03, 0.1, f), lerp(wide ? 4.9 : 5.3, 0.15, f)); camera.lookAt(0, lerp(-0.02, 0.1, f), -1); camera.updateProjectionMatrix();
      keeper.man.position.set(-1.5 * aside, -1.26 + (K.float || 0) * 1.6 + Math.abs(Math.sin(t * (1.2 + joy))) * 0.03 + Math.sin(t * 1.3) * 0.02, 0.45); keeper.man.rotation.y = Math.sin(t * 0.6) * 0.16 + aside * 0.7; keeper.eyes.color.copy(col).multiplyScalar(Math.sin(t * 0.9 + room) > 0.985 ? 0.05 : 1 + p * 0.4); keeper.aura.material.opacity = 0.05 + p * 0.07;
      moveParts(keeper.body, t, 1 + joy * 1.6, room, joy * 0.7, null); moveParts(portal.frame, t, 0.7, room, joy, { open: p, ready: false });
      keeper.hands.forEach((m, n) => { const s = n ? 1 : -1, up = smoothstep(p, 0, 0.9), a = t * 1.1 + n * Math.PI; m.position.set(s * lerp(0.15, 0.3, up) + Math.cos(a) * 0.012, lerp(0.4, 0.74, up) + Math.sin(a) * 0.02, lerp(0.17, 0.1, up)); if (bye && n) m.position.set(0.3 + Math.sin(t * 9) * 0.05, 0.72 + Math.abs(Math.cos(t * 9)) * 0.03, 0.14); });
      drift(t, p);
      return fly >= 1;
    },
  };
  /* Ablauf beim Neustart in Sekunden: Lichter aus, Kirche versinkt, Reliquien steigen, Kirche wächst neu, Flug hinein */
  function performRite(t, dt, aspect) {
    const R = rite, wide = aspect > 1, s = wide ? 0.43 : aspect > 0.6 ? 0.5 : Math.min(0.5, 0.28 + aspect * 0.42), { facade } = cur, y = -1.24 + GATE.h * s * 0.45; uTime.value = t; R.t += dt * R.speed; const T = R.t;
    camera.fov = wide ? 42 : 42 + (1 - aspect) * 26; camera.aspect = aspect; back.uAspect.value = aspect;
    if (R.kind === 'leave') {
      // rückwärts durch das Tor hinaus, dann langsam zurück und hinauf, während es hell wird
      const out = smoothstep(T, 0, 3.2), far = smoothstep(T, 2.4, 24), dawn = smoothstep(T, 1, 16); R.p = Math.min(1, T / 22); facade.g.scale.setScalar(s); facade.update(t, 1); col.copy(night).lerp(tone, dawn); back.uP.value = 0.4 + dawn * 0.9; back.uFly.value = Math.max(0, 1 - T * 0.9) ** 2;
      camera.position.set(Math.sin(far * 2.4) * 1.1, lerp(y, 0.1, out) + far * 0.9, lerp(0.2, wide ? 5 : 5.4, out) + far * 2.6); camera.lookAt(0, lerp(y, wide ? 0.02 : -0.12, out) + far * 0.25, -1); camera.updateProjectionMatrix(); cur.outside.update(t, 1, dawn, back.uFly.value, tone); drift(t, 1); return R.end && T > 3;
    }
    const dark = smoothstep(T, 0.2, 1.7), sink = smoothstep(T, 1.6, 2.7), grow = THREE.MathUtils.clamp((T - 4.7) / 1.1, 0, 1), pop = grow ? 1 + 2.7 * (grow - 1) ** 3 + 1.7 * (grow - 1) ** 2 : 0, light = smoothstep(T, 5.3, 6.8), f = THREE.MathUtils.clamp((T - 7) / 1.1, 0, 1) ** 2; R.p = Math.min(1, T / 7);
    const h = Math.max(0.012, (1 - sink) + pop), quake = (smoothstep(T, 1.3, 1.9) * (1 - smoothstep(T, 2.6, 3)) + smoothstep(T, 4.6, 4.8) * (1 - grow)) * 0.05; facade.g.scale.set(s * (1 + sink * (1 - grow) * 0.25), s * h, s * (1 + sink * (1 - grow) * 0.1)); facade.update(t, T < 3 ? 1 - dark : light); facade.g.visible = h > 0.02;
    col.copy(night).lerp(tone, smoothstep(T, 1.8, 3)); floorMat.color.copy(col); halo.material.color.copy(col); back.uP.value = 0.2 + smoothstep(T, 2, 3) * 0.9; back.uFly.value = f;
    beam.visible = true; beamU.uA.value = smoothstep(T, 2, 2.8) * (1 - smoothstep(T, 5.2, 6.4)) * 1.1; beam.scale.x = 0.5 + smoothstep(T, 2, 3) * 0.7;
    // Reliquien: steigen nacheinander auf, kreisen im Reif und stürzen in die neue Kirche
    const seal = R.kind === 'seal', relic = seal ? blobs : flames; shards.visible = crown.visible = false; blobs.visible = seal && T > 2.3 && T < 5.4; flames.visible = !seal && T > 2.3 && T < 5.4; sealFx.visible = seal && T > 2.4 && T < 6.6; ignFx.visible = !seal && T > 2.1 && T < 6.6; R.count = 0; const home = smoothstep(T, 4.5, 5.3), wheel = wide ? 1.05 : 0.85;
    for (let i = 0; i < RELICS; i++) { const k = smoothstep(T, 2.4 + (i / R.n) * 1.4, 3.1 + (i / R.n) * 1.4), a = (i / R.n) * Math.PI * 2 + t * 1.1, on = i < R.n && k > 0.01; if (on && k > 0.6) R.count++; const rad = wheel * k * (1 - home); o.position.set(Math.cos(a) * rad, lerp(-1.2, 0.35 + Math.sin(a) * rad, k) - home * 0.5, 0.45); const sz = on ? (0.5 + k * 0.9) * (1 - home * 0.8) : 0.0001, drip = 1 + Math.sin(k * Math.PI) * 1.4 + home * 1.5; if (seal) { o.rotation.set(0, 0, a + Math.PI / 2); o.scale.set(sz * (1 + 0.15 * Math.sin(t * 9 + i)), sz * drip, sz); } else { o.rotation.set(0, t * 4 + i, Math.sin(t * 7 + i) * 0.3); o.scale.set(sz, sz * (1 + 0.35 * Math.sin(t * 15 + i * 2)), sz); } o.updateMatrix(); relic.setMatrixAt(i, o.matrix); } relic.instanceMatrix.needsUpdate = true;
    // Die Hand vom Altar: steigt als Faust aus der versunkenen Kirche, öffnet sich, sieht einen an, greift zu und nimmt alles mit
    { const rise = smoothstep(T, 1.9, 2.9), gone = smoothstep(T, 4.9, 5.5), open = smoothstep(T, 2.6, 3.2) * (1 - smoothstep(T, 4.5, 4.75)), size = wide ? 1.75 : 1.5; eyeHand.arm.visible = rise > 0 && gone < 1; eyeHand.arm.scale.setScalar(size); eyeHand.arm.position.set((Math.random() - 0.5) * (T > 4.6 ? 0.04 : 0), lerp(-2.9, 0.35 - 0.135 * size, rise) - gone * 2.9, 0.15); eyeHand.arm.rotation.set(0, Math.sin(t * 0.8) * 0.12, Math.sin(t * 0.6) * 0.04); eyeHand.curl(1 - open, (i) => Math.sin(t * 2 + i) * 0.04 * open); eyeHand.look(t, 1 - smoothstep(open, 0.3, 0.8)); }
    crown.scale.setScalar(Math.max(0.001, wheel * 1.2 * smoothstep(T, 2.6, 3.6) * (1 - home))); crown.rotation.z = -t * 0.5;
    { const show = smoothstep(T, 2.5, 3.4) * (1 - smoothstep(T, 5.4, 6.4)), pop = smoothstep(T, 4.55, 5.05), gone = smoothstep(T, 5.6, 6.4), w = wheel;
      if (seal) { sealRing.scale.setScalar(Math.max(0.001, w * (0.55 + 0.5 * show) * (1 - pop * 0.3))); sealRing.rotation.z = t * 0.7; bones.scale.setScalar(Math.max(0.001, w * show * (1 + 0.05 * Math.sin(t * 6)))); bones.rotation.z = -t * 0.3;
        sealDisc.scale.setScalar(Math.max(0.001, w * pop * (1 + 0.3 * Math.sin(Math.min(1, Math.max(0, T - 4.55) / 0.7) * Math.PI)) * (1 - gone))); sealDisc.rotation.set(Math.sin(t * 1.7) * 0.25, Math.sin(t * 1.3) * 0.3, t * 0.4); stamp.rotation.z = -t; }
      else { const grow = smoothstep(T, 2.15, 3.7); tube.setDrawRange(0, Math.floor((tube.index.count * grow) / 3) * 3); swoosh.rotation.y = t * 0.8 + pop * (T - 4.55) * 6; swoosh.scale.setScalar(Math.max(0.001, w * (1 - pop * 0.85) * (1 - gone))); ignRing.scale.setScalar(Math.max(0.001, w * (0.5 + 0.55 * show) * (1 + 0.04 * Math.sin(t * 11)))); ignRing.rotation.z = -t * 0.9; } }
    camera.position.set((Math.random() - 0.5) * quake, lerp(0.1 + (Math.random() - 0.5) * quake, y, Math.sqrt(f)), lerp((wide ? 5 : 5.4) - dark * 0.5 + smoothstep(T, 4.5, 6) * 0.5, -0.25, f)); camera.lookAt(0, lerp(wide ? 0.02 : -0.12, y, Math.sqrt(f)), -1); camera.updateProjectionMatrix(); cur.outside.update(t, T < 3 ? 1 - dark : light, 0, f, col); drift(t, 0.3 + sink * 0.7); return f >= 1;
  }
  /** Schwebende Signale und Bodenringe */
  function drift(t, p) {
      for (let i = 0; i < N; i++) { const k = (i / N + t * (0.1 + 0.16 * p)) % 1, a = i * 2.4 + k * 5, R = lerp(1.9, 0.18, k ** 0.8); o.position.set(Math.cos(a) * R, -0.1 + Math.sin(a * 0.7 + i) * 0.9 * (1 - k) + k * 0.1, 0.3 + Math.sin(a) * R * 0.5); o.rotation.set(t * 2 + i, t * 3, 0); o.scale.setScalar(Math.sin(k * Math.PI) * (0.6 + p) * (i / N < 0.3 + p ? 1 : 0.001)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); } bits.instanceMatrix.needsUpdate = true; bits.material.color.copy(col).lerp(new THREE.Color(0xffffff), 0.5);
      floor.rotation.y = t * 0.1; floor.scale.setScalar(1 + Math.sin(t * 1.4) * 0.02); floorMat.opacity = 0.35 + p * 0.5; halo.material.opacity = 0.03 + p * 0.05;
  }
}
