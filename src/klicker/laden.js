// Ladebildschirm beim Betreten eines Raums: Der Wächter schwebt vor seinem Portal, hebt die Hände, und das Portal geht mit dem Fortschritt auf.
// Raum 0 ist der Startbildschirm: statt des Wächters steht dort die Kirche von außen (fassade.js).
// Bei 100 Prozent tritt er zur Seite, und die Kamera fliegt hindurch. Text und Prozentzahl liegen als HTML darüber (#laden).
import * as THREE from '../raum/three-raum.js';
import { glowPoints, mergeParts, shine, v3 } from '../raum/formen.js';
import { ROOMS } from './daten.js';
import { makeKeeper, makePortal, moveParts } from './tueren.js';
import { GATE, buildFacade } from './fassade.js';
import { buildOutside } from './draussen.js';
import { setLetters } from '../schrift/schrift.js';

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
  // Beim Verlassen der Kirche werden Himmel und Boden warm. Die Wiederbelebung spielt bei Maria in der Kirche, siehe ritus.js
  const tone = new THREE.Color('#ffb38a'), night = new THREE.Color('#8f7cf0');
  return {
    scene, camera, goal: 0,
    forced: null,                                                                   // Startbildschirm: Fortschritt 0 bis 1 kommt von außen
    get percent() { return Math.round(shown * 100); },
    /** back = Rückweg in die Kirche: Der Wächter verabschiedet sich, hinter der Tür liegt die Kirche */
    start(r, back = false) { rite = null; room = r; bye = back; min = back ? TIME.back : seen.has(r) ? TIME.again : TIME.first; seen.add(r); sets.forEach((s) => { s.root.visible = false; }); cur = set(r); cur.root.visible = true; col.set(r ? ROOMS[r].color : '#8f7cf0'); this.goal = 0; shown = t0 = fly = 0; if (cur.portal) { cur.portal.leaves.open(0); cur.portal.pane.uniforms.uHas.value = 0; } disc.visible = floor.visible = sky.visible = r > 0; floorMat.color.copy(col); halo.material.color.copy(col); },
    /** hinaus ins Freie, läuft bis finish() */
    perform() { this.start(0); rite = { t: 0, end: false }; cur.root.scale.setScalar(1); },
    get rite() { return rite && { t: rite.t, p: rite.p || 0 }; },
    finish() { if (rite) rite.end = true; },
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
  /* Verlassen der Kirche: rückwärts durch das Tor hinaus, dann langsam hinauf, während es hell wird */
  function performRite(t, dt, aspect) {
    const R = rite, wide = aspect > 1, s = wide ? 0.43 : aspect > 0.6 ? 0.5 : Math.min(0.5, 0.28 + aspect * 0.42), { facade } = cur, y = -1.24 + GATE.h * s * 0.45; uTime.value = t; R.t += dt; const T = R.t;
    camera.fov = wide ? 42 : 42 + (1 - aspect) * 26; camera.aspect = aspect; back.uAspect.value = aspect;
    // rückwärts durch das Tor hinaus, dann langsam zurück und hinauf, während es hell wird
    const out = smoothstep(T, 0, 3.2), far = smoothstep(T, 2.4, 24), dawn = smoothstep(T, 1, 16); R.p = Math.min(1, T / 22); facade.g.scale.setScalar(s); facade.update(t, 1); col.copy(night).lerp(tone, dawn); back.uP.value = 0.4 + dawn * 0.9; back.uFly.value = Math.max(0, 1 - T * 0.9) ** 2;
    camera.position.set(Math.sin(far * 2.4) * 1.1, lerp(y, 0.1, out) + far * 0.9, lerp(0.2, wide ? 5 : 5.4, out) + far * 2.6); camera.lookAt(0, lerp(y, wide ? 0.02 : -0.12, out) + far * 0.25, -1); camera.updateProjectionMatrix(); cur.outside.update(t, 1, dawn, back.uFly.value, tone); drift(t, 1); return R.end && T > 3;
  }
  /** Schwebende Signale und Bodenringe */
  function drift(t, p) {
      for (let i = 0; i < N; i++) { const k = (i / N + t * (0.1 + 0.16 * p)) % 1, a = i * 2.4 + k * 5, R = lerp(1.9, 0.18, k ** 0.8); o.position.set(Math.cos(a) * R, -0.1 + Math.sin(a * 0.7 + i) * 0.9 * (1 - k) + k * 0.1, 0.3 + Math.sin(a) * R * 0.5); o.rotation.set(t * 2 + i, t * 3, 0); o.scale.setScalar(Math.sin(k * Math.PI) * (0.6 + p) * (i / N < 0.3 + p ? 1 : 0.001)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); } bits.instanceMatrix.needsUpdate = true; bits.material.color.copy(col).lerp(new THREE.Color(0xffffff), 0.5);
      floor.rotation.y = t * 0.1; floor.scale.setScalar(1 + Math.sin(t * 1.4) * 0.02); floorMat.opacity = 0.35 + p * 0.5; halo.material.opacity = 0.03 + p * 0.05;
  }
}
