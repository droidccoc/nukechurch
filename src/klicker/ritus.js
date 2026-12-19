// Seal und Ignite: Der Neustart spielt bei Baba am Altar, mitten in der Kirche. altar.js hängt die Gruppe an Baba und lässt ihn mitmachen,
// main.js blendet solange alle Knöpfe aus, bewegt die Kamera und zeigt den Text.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, shine, v3 } from '../raum/formen.js';
import { boneBar, ringBand, textRing } from '../raum/tuer.js';

/* ============ HIER STELLST DU DEN ABLAUF EIN ============ */
export const RITE = { pop: 3.0, end: 6.4, hurry: 3 };         // Sekunden bis zum Höhepunkt, bis zum Schluss, Tempo nach einem Tipp
/* ======================================================== */
const { lerp, smoothstep, clamp } = THREE.MathUtils, RELICS = 24, COLORS = { seal: '#7ab8ff', ignite: '#ff8a4a' };
export function buildRite(uTime) {
  const group = new THREE.Group(), o = new THREE.Object3D(), beamU = { uA: { value: 0 }, uT: uTime, uCol: { value: new THREE.Color() } };
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7).translate(0, 2.2, 0), new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uA, uT; uniform vec3 uCol; varying vec2 vUv; void main(){ float d = abs(vUv.x - .5) * 2., s = .75 + .25 * sin(vUv.y * 40. - uT * 14. + sin(vUv.x * 20.) * 2.), a = (exp(-d * d * 14.) * 1.2 + exp(-d * 5.) * .35) * s * smoothstep(0., .06, vUv.y) * smoothstep(1., .55, vUv.y); gl_FragColor = vec4(mix(uCol, vec3(1.), exp(-d * d * 60.)) * a * uA, 1.); }' }));
  /* Seal: flüssiges Chrom wie Lötzinn steigt auf, ein Ring aus Schrift und Chrom-Knochen kreist, dann fließt alles zu einem Siegel zusammen.
     Ignite: ein gelb-chromer Schwung (wie flüssiges Metall auf einem Plakat) schlingt sich um die Hand, Flammen steigen auf und ein Schriftring brennt. */
  const tinted = (name, c) => { const m = shine(name); m.color.set(c); return m; }, sealFx = new THREE.Group(), ignFx = new THREE.Group();
  const blobs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 14, 10), tinted('chrome', '#d8ecff'), RELICS), swooshMat = new THREE.MeshMatcapMaterial({ matcap: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffd81a'; g.fillRect(0, 0, 128, 128); [[44, 40, 34, '#ffffff'], [90, 84, 34, '#7a8ab8'], [24, 100, 26, '#9aaad8'], [100, 30, 20, '#fff6a0'], [64, 110, 22, '#3a4a7a']].forEach(([x, y, r, col]) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8).scale(1, 2.2, 1).translate(0, 0.08, 0), swooshMat, RELICS);
  const sealRing = ringBand(1.05, 0.16, textRing('SEALED * SEALED * ')), bones = new THREE.Mesh(mergeParts(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2; return boneBar(v3(Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0), v3(Math.cos(b) * 1.42, Math.sin(b) * 1.42, 0), 2, 0.03); })), shine('chrome'));
  const sealDisc = new THREE.Mesh(mergeParts([new THREE.SphereGeometry(0.46, 32, 16).scale(1, 1, 0.26), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return new THREE.SphereGeometry(0.09 + (i % 3) * 0.03, 10, 8).scale(1.2, 1, 0.4).translate(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0); })]), tinted('chrome', '#a8d4ff')), stamp = ringBand(0.22, 0.1, textRing('SEAL * ', '#0a1430', '#d8ecff')); stamp.position.z = 0.13; sealDisc.add(stamp);
  sealFx.add(sealRing, bones, sealDisc); sealDisc.position.z = 0.35; bones.position.z = -0.1;
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const u = i / 39, a = u * Math.PI * 3.4 + 0.6, r = 1.45 - u * 1.15; return v3(Math.cos(a) * r, -1.25 + u * 2.3, Math.sin(a) * r * 0.55); })), tube = new THREE.TubeGeometry(curve, 220, 0.055, 10, false);
  { const p = tube.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0); const { tubularSegments: S2, radialSegments: Q2 } = tube.parameters; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q2 + 1)) / S2, k = 0.25 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.1; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(k).add(c); p.setXYZ(i, q.x, q.y, q.z); } tube.computeVertexNormals(); }
  const swoosh = new THREE.Mesh(tube, swooshMat), ignRing = ringBand(1.1, 0.16, textRing('IGNITE * IGNITE * ', '#2a0a00', '#ffd84a')); ignFx.add(swoosh, ignRing); ignRing.position.z = -0.3;
  [beam, blobs, flames, sealFx, ignFx].forEach((m) => { m.frustumCulled = false; group.add(m); }); beam.position.set(0, -1.9, -0.42); [sealRing, ignRing, bones].forEach((m) => { m.position.z = -0.3; }); bones.position.z = -0.34; sealDisc.position.z = 0.52; group.visible = false;
  let kind = null, n = 1, T = 0, speed = 1, done = null;
  const api = {
    group, get on() { return !!kind; }, get t() { return T; }, get kind() { return kind; },
    /** Wie weit Baba die Arme öffnet, wie sehr er glüht, wie dunkel die Kerzen sind, wie nah die Kamera kommt, wie stark es bebt */
    open: 1, flare: 0, dark: 0, push: 0, shake: 0,
    /** k = 'seal' oder 'ignite', count = Zahl der Reliquien. Ergebnis: Promise, erfüllt am Ende */
    play(k, count) { kind = k; n = clamp(Math.round(count) || 1, 1, RELICS); T = 0; speed = 1; beamU.uCol.value.set(COLORS[k]); group.visible = true; return new Promise((f) => { done = f; }); },
    hurry() { if (kind) speed = RITE.hurry; },
    update(t, dt, wide) {
      if (!kind) return; T += dt * speed; const seal = kind === 'seal', P = RITE.pop, w = wide ? 1.5 : 1.22, gone = smoothstep(T, P + 1.7, P + 2.7), pop = smoothstep(T, P - 0.05, P + 0.4), home = smoothstep(T, P - 0.7, P + 0.05), show = smoothstep(T, 0.5, 1.5);
      sealFx.visible = blobs.visible = seal; ignFx.visible = flames.visible = !seal;
      api.dark = smoothstep(T, 0.1, 1.2) * (1 - smoothstep(T, P + 0.5, P + 2.2)); api.push = smoothstep(T, 0.3, P) * (1 - smoothstep(T, P + 1.6, RITE.end)); api.shake = smoothstep(T, P - 0.9, P) * (1 - smoothstep(T, P + 0.1, P + 0.8));
      api.open = seal ? (T < P - 0.1 ? 1 : T < RITE.end - 1 ? 0 : 0.5) : 1; api.flare = seal ? home * (1 - pop) * 1.2 : pop * (1 - gone) * 2.2 + home * 0.6;
      beamU.uA.value = smoothstep(T, 0.7, 1.8) * (1 - smoothstep(T, P + 0.9, P + 2)) * (0.55 + home * 0.6); beam.scale.x = 0.6 + home * 0.9;
      // Reliquien: steigen nacheinander auf, kreisen, stürzen in Baba hinein. Bei Ignite schießen sie danach als Flammen nach oben
      const relic = seal ? blobs : flames, up = seal ? 0 : smoothstep(T, P + 0.05, P + 1.5);
      for (let i = 0; i < RELICS; i++) {
        const k = smoothstep(T, 0.5 + (i / n) * 1.1, 1.2 + (i / n) * 1.1), a = (i / n) * Math.PI * 2 + t * 1.1, rad = w * 0.92 * k * (1 - home * 0.9) * (1 + up * 1.6), sz = i < n && k > 0.01 ? (0.6 + k) * (seal ? 1 - home * 0.9 : 1 - up) : 0.0001, drip = 1 + Math.sin(k * Math.PI) * 1.4 + home * 1.4;
        o.position.set(Math.cos(a) * rad, lerp(-1.5, Math.sin(a) * rad, k) + up * (1.2 + (i % 5) * 0.4), 0.45);
        if (seal) { o.rotation.set(0, 0, a + Math.PI / 2); o.scale.set(sz * (1 + 0.15 * Math.sin(t * 9 + i)), sz * drip, sz); } else { o.rotation.set(0, t * 4 + i, Math.sin(t * 7 + i) * 0.3); o.scale.set(sz, sz * (1 + 0.35 * Math.sin(t * 15 + i * 2) + up * 2), sz); }
        o.updateMatrix(); relic.setMatrixAt(i, o.matrix);
      } relic.instanceMatrix.needsUpdate = true;
      const ring = Math.max(0.001, w * (0.4 + 0.6 * show) * (1 + gone * 0.5) * (gone > 0.98 ? 0 : 1));
      if (seal) {
        sealRing.scale.setScalar(ring); sealRing.rotation.z = t * 0.7; bones.scale.setScalar(Math.max(0.001, w * 0.86 * show * (1 - gone))); bones.rotation.z = -t * 0.3;
        sealDisc.scale.setScalar(Math.max(0.001, 0.62 * pop * (1 + 0.5 * Math.sin(clamp((T - P) / 0.5, 0, 1) * Math.PI)) * (1 - gone))); sealDisc.rotation.set(Math.sin(t * 1.7) * 0.2, Math.sin(t * 1.3) * 0.25, t * 0.4); stamp.rotation.z = -t;
      } else {
        tube.setDrawRange(0, Math.floor((tube.index.count * smoothstep(T, 0.4, P - 0.6)) / 3) * 3); swoosh.rotation.y = t * 0.8 + home * T * 3; swoosh.scale.setScalar(Math.max(0.001, w * 0.95 * (1 - home * 0.9))); swoosh.visible = home < 0.99;
        ignRing.scale.setScalar(ring * (1 + 0.04 * Math.sin(t * 11))); ignRing.rotation.z = -t * 0.9;
      }
      [sealRing, ignRing].forEach((m) => { m.material.transparent = true; m.material.opacity = 1 - gone; });
      if (T >= RITE.end) { kind = null; group.visible = false; api.open = 1; api.flare = api.dark = api.push = api.shake = 0; const f = done; done = null; f?.(); }
    },
  };
  return api;
}
