// Wiederbelebung: Sie spielt bei Baba am Altar, mitten in der Kirche. altar.js hängt die Gruppe an Baba und lässt ihn mitmachen,
// main.js blendet solange alle Knöpfe aus, bewegt die Kamera und zeigt den Text.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, shine, v3 } from '../raum/formen.js';
import { ringBand, textRing } from '../raum/tuer.js';

/* ============ HIER STELLST DU DEN ABLAUF EIN ============ */
export const RITE = { pop: 3.0, end: 6.4, hurry: 3 };         // Sekunden bis zum Höhepunkt, bis zum Schluss, Tempo nach einem Tipp
/* ======================================================== */
const { lerp, smoothstep, clamp } = THREE.MathUtils, RELICS = 24, COLOR = '#ff8a4a';
export function buildRite(uTime) {
  const group = new THREE.Group(), o = new THREE.Object3D(), beamU = { uA: { value: 0 }, uT: uTime, uCol: { value: new THREE.Color() } };
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7).translate(0, 2.2, 0), new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uA, uT; uniform vec3 uCol; varying vec2 vUv; void main(){ float d = abs(vUv.x - .5) * 2., s = .75 + .25 * sin(vUv.y * 40. - uT * 14. + sin(vUv.x * 20.) * 2.), a = (exp(-d * d * 14.) * 1.2 + exp(-d * 5.) * .35) * s * smoothstep(0., .06, vUv.y) * smoothstep(1., .55, vUv.y); gl_FragColor = vec4(mix(uCol, vec3(1.), exp(-d * d * 60.)) * a * uA, 1.); }' }));
  // Ein gelb-chromer Schwung (wie flüssiges Metall auf einem Plakat) schlingt sich um Baba, Flammen steigen auf und ein Schriftring brennt
  const ignFx = new THREE.Group();
  const swooshMat = new THREE.MeshMatcapMaterial({ matcap: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffd81a'; g.fillRect(0, 0, 128, 128); [[44, 40, 34, '#ffffff'], [90, 84, 34, '#7a8ab8'], [24, 100, 26, '#9aaad8'], [100, 30, 20, '#fff6a0'], [64, 110, 22, '#3a4a7a']].forEach(([x, y, r, col]) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8).scale(1, 2.2, 1).translate(0, 0.08, 0), swooshMat, RELICS);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const u = i / 39, a = u * Math.PI * 3.4 + 0.6, r = 1.45 - u * 1.15; return v3(Math.cos(a) * r, -1.25 + u * 2.3, Math.sin(a) * r * 0.55); })), tube = new THREE.TubeGeometry(curve, 220, 0.055, 10, false);
  { const p = tube.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0); const { tubularSegments: S2, radialSegments: Q2 } = tube.parameters; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q2 + 1)) / S2, k = 0.25 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.1; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(k).add(c); p.setXYZ(i, q.x, q.y, q.z); } tube.computeVertexNormals(); }
  const swoosh = new THREE.Mesh(tube, swooshMat), ignRing = ringBand(1.1, 0.16, textRing('REVIVED * REVIVED * ', '#2a0a00', '#ffd84a')); ignFx.add(swoosh, ignRing); ignRing.position.z = -0.3;
  [beam, flames, ignFx].forEach((m) => { m.frustumCulled = false; group.add(m); }); beam.position.set(0, -1.9, -0.42); group.visible = false;
  let on = false, n = 1, T = 0, speed = 1, done = null;
  const api = {
    group, get on() { return on; }, get t() { return T; },
    /** Wie weit Baba die Arme öffnet, wie sehr er glüht, wie dunkel die Kerzen sind, wie nah die Kamera kommt, wie stark es bebt */
    open: 1, flare: 0, dark: 0, push: 0, shake: 0,
    /** count = Zahl der Flammen. Ergebnis: Promise, erfüllt am Ende */
    play(count) { on = true; n = clamp(Math.round(count) || 1, 1, RELICS); T = 0; speed = 1; beamU.uCol.value.set(COLOR); group.visible = true; return new Promise((f) => { done = f; }); },
    hurry() { if (on) speed = RITE.hurry; },
    update(t, dt, wide) {
      if (!on) return; T += dt * speed; const P = RITE.pop, w = wide ? 1.5 : 1.22, gone = smoothstep(T, P + 1.7, P + 2.7), pop = smoothstep(T, P - 0.05, P + 0.4), home = smoothstep(T, P - 0.7, P + 0.05), show = smoothstep(T, 0.5, 1.5);
      api.dark = smoothstep(T, 0.1, 1.2) * (1 - smoothstep(T, P + 0.5, P + 2.2)); api.push = smoothstep(T, 0.3, P) * (1 - smoothstep(T, P + 1.6, RITE.end)); api.shake = smoothstep(T, P - 0.9, P) * (1 - smoothstep(T, P + 0.1, P + 0.8));
      api.open = 1; api.flare = pop * (1 - gone) * 2.2 + home * 0.6;
      beamU.uA.value = smoothstep(T, 0.7, 1.8) * (1 - smoothstep(T, P + 0.9, P + 2)) * (0.55 + home * 0.6); beam.scale.x = 0.6 + home * 0.9;
      // Flammen: steigen nacheinander auf, kreisen, stürzen in Baba hinein und schießen danach nach oben
      const up = smoothstep(T, P + 0.05, P + 1.5);
      for (let i = 0; i < RELICS; i++) {
        const k = smoothstep(T, 0.5 + (i / n) * 1.1, 1.2 + (i / n) * 1.1), a = (i / n) * Math.PI * 2 + t * 1.1, rad = w * 0.92 * k * (1 - home * 0.9) * (1 + up * 1.6), sz = i < n && k > 0.01 ? (0.6 + k) * (1 - up) : 0.0001;
        o.position.set(Math.cos(a) * rad, lerp(-1.5, Math.sin(a) * rad, k) + up * (1.2 + (i % 5) * 0.4), 0.45);
        o.rotation.set(0, t * 4 + i, Math.sin(t * 7 + i) * 0.3); o.scale.set(sz, sz * (1 + 0.35 * Math.sin(t * 15 + i * 2) + up * 2), sz);
        o.updateMatrix(); flames.setMatrixAt(i, o.matrix);
      } flames.instanceMatrix.needsUpdate = true;
      const ring = Math.max(0.001, w * (0.4 + 0.6 * show) * (1 + gone * 0.5) * (gone > 0.98 ? 0 : 1));
      tube.setDrawRange(0, Math.floor((tube.index.count * smoothstep(T, 0.4, P - 0.6)) / 3) * 3); swoosh.rotation.y = t * 0.8 + home * T * 3; swoosh.scale.setScalar(Math.max(0.001, w * 0.95 * (1 - home * 0.9))); swoosh.visible = home < 0.99;
      ignRing.scale.setScalar(ring * (1 + 0.04 * Math.sin(t * 11))); ignRing.rotation.z = -t * 0.9;
      ignRing.material.transparent = true; ignRing.material.opacity = 1 - gone;
      if (T >= RITE.end) { on = false; group.visible = false; api.open = 1; api.flare = api.dark = api.push = api.shake = 0; const f = done; done = null; f?.(); }
    },
  };
  return api;
}
