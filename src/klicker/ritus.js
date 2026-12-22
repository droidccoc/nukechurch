// Wiederbelebung am Altar, passend zum Tiefsee-Seher. Fünf Akte:
// 1. Absinken: Die Kerzen gehen aus, alles wird dunkel wie in der Tiefsee, Meeresschnee steigt an der Kamera vorbei, als sänke die Kirche.
// 2. Käfig: Aus dem Boden wachsen lange Knochenrippen und schließen sich wie ein Brustkorb um den Seher, Licht läuft an ihnen hinauf.
// 3. Sammeln: Hinter ihm öffnet sich ein Tunnel aus Ringen, alle Signale strudeln als leuchtendes Plankton in den Käfig, der Kern pocht immer schneller.
// 4. Aufbruch: Die Rippen schlagen nach außen auf wie eine Blüte aus Knochen, Blitz, Lichtsäule, Druckwellen und ein riesiger Strahlenfächer.
// 5. Nachglühen: Der Seher schwebt hoch, Quallenringe pulsieren um ihn, Blasen steigen, die Rippen sinken zurück in den Boden.
// altar.js hängt die Gruppe an den Seher und lässt ihn mitmachen, main.js blendet solange alle Knöpfe aus, bewegt die Kamera und zeigt den Text.
import * as THREE from '../raum/three-raum.js';
import { mergeParts } from '../raum/formen.js';

/* ============ HIER STELLST DU DEN ABLAUF EIN ============ */
export const RITE = { pop: 5.4, end: 11.5, hurry: 3 };           // Sekunden bis der Käfig aufbricht, bis zum Schluss, Tempo nach einem Tipp
const CAGE = { ribs: 14, ring: 1.05, shut: 0.3, wide: -0.95, size: 1.2 };      // Rippen, Abstand von der Mitte, Neigung geschlossen und aufgeschlagen, Länge
/* ======================================================== */
const { lerp, smoothstep, clamp } = THREE.MathUtils, BITS = 90, BUBBLES = 80, SNOW = 150, TUNNEL = 12, BASE = -1.18;
const basic = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });
const glow = (color, extra) => basic(color, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...extra });
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Röhre mit abnehmender Dicke; uv.x läuft vom Fuß bis zur Spitze */
function taper(pts, r0, r1, seg = 30) {
  const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, seg, 1, 7, false), p = geo.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
  const { tubularSegments: S, radialSegments: Q } = geo.parameters;      // three-raum.js kann die Unterteilung am Handy verringern
  for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(lerp(r0, r1, u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals(); return geo;
}
/** Knochen mit Lichtpulsen, die vom Fuß zur Spitze laufen */
function boneMat(u) {
  return new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vQ; varying vec3 vV; void main(){ vQ = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uGlow, uT, uDark; varying vec2 vQ; varying vec3 vV;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float lit = .5 + .5 * dot(n, normalize(vec3(-.3, .75, .6))), f = 1. - abs(dot(n, v));
        vec3 c = mix(vec3(.3, .2, .08), vec3(1., .86, .58), lit) * (1. - .5 * uDark);
        c += vec3(.4, .9, 1.) * smoothstep(.55, .95, f) * .6;                                                           // kalter Rand wie Glas
        float run = fract(vQ.x * 1.6 - uT * 1.3), band = smoothstep(.0, .08, run) * (1. - smoothstep(.08, .3, run));
        c += vec3(.5, 1., 1.) * band * uGlow * 1.6 + vec3(1., .3, .7) * uGlow * .15 * vQ.x;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
}
export function buildRite(uTime) {
  const group = new THREE.Group(), o = new THREE.Object3D(), col = new THREE.Color(), u = { uGlow: { value: 0 }, uDark: { value: 0 }, uT: uTime }, beamU = { uA: { value: 0 }, uT: uTime, uCol: { value: new THREE.Color('#8af4ff') } };
  const put = (m) => { m.traverse((q) => { q.frustumCulled = false; }); group.add(m); return m; };
  // Dunkler Schleier: die Kirche versinkt in der Tiefsee
  const veil = put(new THREE.Mesh(new THREE.PlaneGeometry(26, 20), basic('#020814', { transparent: true, opacity: 0, depthWrite: false }))); veil.position.set(0, 1, -0.9); veil.renderOrder = -1;
  // Tunnel aus Ringen hinter dem Seher, er saugt nach vorn
  const TCOL = ['#2ae0ff', '#ff3a9a', '#4a6aff', '#8af4ff'];
  const tunnel = Array.from({ length: TUNNEL }, (_, i) => put(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), glow(TCOL[i % 4], { opacity: 0 }))));
  // Meeresschnee: kleine Flocken steigen auf, als sänke alles
  const snow = put(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.022), glow('#cff8ff', { opacity: 0.8 }), SNOW));
  // Käfig aus Knochenrippen: jede hat ein Gelenk am Boden und neigt sich nach innen oder außen
  const ribGeo = taper([v3(0, 0, 0), v3(0.32, 0.8, 0), v3(0.3, 1.7, 0), v3(0.02, 2.4, 0), v3(-0.18, 2.62, 0)], 0.075, 0.008).scale(CAGE.size, CAGE.size, CAGE.size);
  const spurGeo = mergeParts([0.25, 0.42, 0.58].map((k) => taper([v3(0.3 * (1 - k * 0.4), k * 2.4, 0), v3(0.48 - k * 0.2, k * 2.4 - 0.05, 0), v3(0.56 - k * 0.24, k * 2.4 - 0.22, 0)], 0.03, 0.004, 10))).scale(CAGE.size, CAGE.size, CAGE.size);
  const bone = boneMat(u), ribs = Array.from({ length: CAGE.ribs }, (_, i) => { const hold = new THREE.Group(), pivot = new THREE.Group(); hold.rotation.y = (i / CAGE.ribs) * Math.PI * 2 + 0.11; pivot.position.set(CAGE.ring, BASE, 0); hold.add(pivot);
    pivot.add(new THREE.Mesh(ribGeo, bone), new THREE.Mesh(spurGeo, bone)); pivot.userData.k = i % 2 ? 0.86 : 1; put(hold); return pivot; });
  const ribBase = put(new THREE.Mesh(new THREE.TorusGeometry(CAGE.ring, 0.06, 6, 40).rotateX(Math.PI / 2).translate(0, BASE, 0), bone));
  // Kern: Licht im Käfig, pocht mit dem Herzschlag
  const core = put(new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), glow('#6af0ff', { opacity: 0 }))); core.position.y = 0.25;
  // Signale als leuchtendes Plankton, das in den Käfig strudelt
  const bits = put(new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07).scale(0.7, 1.8, 0.7), basic('#ffffff'), BITS));
  const TINT = ['#6af0ff', '#ff5ab4', '#4a7aff', '#fff4e0', '#b48aff']; for (let i = 0; i < BITS; i++) bits.setColorAt(i, col.set(TINT[i % 5]));
  // Aufbruch: Lichtsäule, Druckwellen und ein riesiger Fächer aus Strahlen mit Perlen an den Spitzen
  const beam = put(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8).translate(0, 2.7, 0), new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uA, uT; uniform vec3 uCol; varying vec2 vUv; void main(){ float d = abs(vUv.x - .5) * 2., s = .75 + .25 * sin(vUv.y * 40. - uT * 14. + sin(vUv.x * 20.) * 2.), a = (exp(-d * d * 14.) * 1.2 + exp(-d * 5.) * .35) * s * smoothstep(0., .06, vUv.y) * smoothstep(1., .55, vUv.y); gl_FragColor = vec4(mix(uCol, vec3(1.), exp(-d * d * 60.)) * a * uA, 1.); }' }))); beam.position.set(0, BASE - 0.3, -0.6);
  const waves = [0, 1, 2].map((i) => { const m = put(new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), glow(['#e8ffff', '#ff5ab4', '#6af0ff'][i]))); m.position.set(0, 0.25, 0.5 - i * 0.3); return m; });
  const RAYS = 72, bloom = new THREE.Group(); bloom.position.set(0, 0.25, -0.5); put(bloom);
  const rayMat = glow('#bff8ff', { opacity: 0 }), beadMat = glow('#ffd0ec', { opacity: 0 });
  bloom.add(new THREE.Mesh(mergeParts(Array.from({ length: RAYS }, (_, i) => { const a = (i / RAYS) * Math.PI * 2, L = 0.75 + 0.25 * Math.abs(Math.cos(i * 0.62)); return new THREE.PlaneGeometry(0.012, L).translate(0, L / 2 + 0.12, 0).rotateZ(a); })), rayMat));
  bloom.add(new THREE.Mesh(mergeParts(Array.from({ length: RAYS }, (_, i) => { const a = (i / RAYS) * Math.PI * 2, L = 0.75 + 0.25 * Math.abs(Math.cos(i * 0.62)) + 0.12; return new THREE.CircleGeometry(0.022, 6).translate(-Math.sin(a) * L, Math.cos(a) * L, 0); })), beadMat));
  // Nachglühen: Quallenringe um den Seher und aufsteigende Blasen
  const halos = [1.3, 1.75, 2.2].map((r, i) => put(new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 64).rotateX(Math.PI / 2), glow(['#6af0ff', '#ff5ab4', '#8a7aff'][i], { opacity: 0 }))));
  const bubbles = put(new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#bff4ff', { opacity: 0.75 }), BUBBLES));
  group.visible = false;
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); };
  let on = false, n = 1, T = 0, speed = 1, done = null, warp = 0;
  const api = {
    group, get on() { return on; }, get t() { return T; },
    /** Wie weit der Seher sich öffnet, wie sehr er glüht, wie dunkel die Kerzen sind, wie nah die Kamera kommt, wie stark es bebt, wie hoch er schwebt, wie weit er sich im Käfig klein macht */
    open: 1, flare: 0, dark: 0, push: 0, shake: 0, lift: 0, tuck: 0, high: 0.42,      // high = größte Schwebehöhe, im Querformat kleiner, sonst verdeckt die Überschrift das Wesen
    /** count = Stufen des Artefakts, mehr Stufen = mehr Plankton. Ergebnis: Promise, erfüllt am Ende */
    play(count) { on = true; n = clamp(30 + Math.round(count || 1) * 6, 36, BITS); T = 0; speed = 1; warp = 0; group.visible = true; return new Promise((f) => { done = f; }); },
    hurry() { if (on) speed = RITE.hurry; },
    update(t, dt) {
      if (!on) return; T += dt * speed; const P = RITE.pop, E = RITE.end, after = T - P, pop = smoothstep(T, P, P + 0.5), end = smoothstep(T, E - 1.3, E - 0.1), load = smoothstep(T, 2, P);
      const beat = Math.pow(Math.max(0, Math.sin(load * load * 30)), 6) * load * (1 - pop), q = Math.max(0, after);
      // Akt 1: Dunkelheit und Meeresschnee
      api.dark = smoothstep(T, 0.1, 1.2) * (1 - smoothstep(T, P + 2, P + 4)); u.uDark.value = api.dark; veil.material.opacity = api.dark * 0.9;
      warp += dt * speed * (0.4 + load * load * 5 - pop * 2);
      for (let i = 0; i < SNOW; i++) {
        const y = ((rnd(i, 1) * 7 + T * (0.35 + rnd(i, 2) * 0.4) * (1 + load * 2.5)) % 7) - 3, s = api.dark * (0.6 + rnd(i, 3) * 0.8);
        o.position.set((rnd(i, 4) - 0.5) * 9 + Math.sin(t * 0.6 + i) * 0.1, y, lerp(-3, 1.6, rnd(i, 5))); o.rotation.set(t + i, t * 0.7, 0); o.scale.setScalar(Math.max(0.0001, s)); o.updateMatrix(); snow.setMatrixAt(i, o.matrix);
      } snow.instanceMatrix.needsUpdate = true; snow.visible = api.dark > 0.01;
      // Akt 3: der Tunnel zieht nach vorn, immer schneller
      tunnel.forEach((m, i) => { const k = ((i / TUNNEL + warp * 0.12) % 1), z = lerp(-14, -0.7, k); m.position.set(Math.sin(k * 6 + t) * 0.15, 0.25, z); m.scale.setScalar(2.6 + k * 0.6); m.rotation.z = t * (i % 2 ? 0.3 : -0.3);
        m.material.opacity = smoothstep(T, 1.6, 3) * (1 - smoothstep(T, P, P + 0.6)) * smoothstep(k, 0, 0.25) * (1 - smoothstep(k, 0.85, 1)) * 0.75; m.visible = m.material.opacity > 0.005; });
      // Akt 2: die Rippen wachsen, schließen sich, pochen mit; Akt 4: sie schlagen auf; Akt 5: sie sinken in den Boden
      const grow = smoothstep(T, 0.6, 2.4), shut = smoothstep(T, 1.2, 3.4), over = after > 0 ? Math.exp(-after * 3) * Math.sin(after * 10) * 0.25 : 0, sinkK = smoothstep(q, 2.6, 5.2);
      ribs.forEach((p, i) => { const k = p.userData.k, tilt = lerp(lerp(-0.7, CAGE.shut * (2 - k), shut) + beat * 0.06, CAGE.wide * k, pop) + over * k;
        p.rotation.z = tilt + Math.sin(t * 2 + i) * 0.02 * (1 - shut + pop); p.scale.setScalar(Math.max(0.001, grow * k * (1 - end) * (1 - sinkK * 0.7))); p.position.y = BASE - sinkK * 1.6; });
      ribBase.scale.setScalar(Math.max(0.001, grow)); ribBase.position.y = -sinkK * 1.6; ribBase.visible = grow > 0.01 && end < 0.99;
      u.uGlow.value = 0.15 + load * 0.6 + beat * 1.2 + (after > 0 ? Math.exp(-after * 1.5) * 1.5 : 0);
      core.scale.setScalar(0.6 + load * 0.5 + beat * 0.5); core.material.opacity = (load * 0.35 + beat * 0.5) * (1 - pop);
      // Plankton strudelt in den Käfig
      for (let i = 0; i < BITS; i++) {
        const from = 1.4 + (i / n) * (P - 2.5), k = clamp((T - from) / 1.1, 0, 1), a = rnd(i, 1) * 6.283 + k * k * 4.2, rad = lerp(3.6, 0.3, k * k), sz = i < n && k > 0 && k < 1 ? Math.min(1, k * 6) * (1.5 - k * 0.7) : 0;
        o.position.set(Math.cos(a) * rad, lerp(rnd(i, 2) * 4 - 1.6, 0.25, k * k), Math.sin(a) * rad * 0.7 + 0.3); o.rotation.set(t * 5 + i, t * 3, i); o.scale.setScalar(Math.max(0.0001, sz)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
      } bits.instanceMatrix.needsUpdate = true; bits.visible = T < P;
      // Akt 4: Aufbruch
      beamU.uA.value = smoothstep(T, P - 0.15, P + 0.1) * (1 - smoothstep(T, P + 0.8, P + 2.2)) * 0.9; beam.scale.x = 0.5 + pop * 1.3;
      waves.forEach((m, i) => { const w = clamp((after - i * 0.16) / 1.0, 0, 1); m.visible = w > 0 && w < 1; m.scale.setScalar(0.3 + (1 - (1 - w) ** 3) * 3.8); m.material.opacity = (1 - w) * 0.8; });
      const bl = clamp(after / 1.6, 0, 1); bloom.visible = after > 0 && T < E; bloom.scale.setScalar(0.2 + (1 - (1 - bl) ** 3) * 3.4); bloom.rotation.z = q * 0.12;
      rayMat.opacity = (after > 0 ? Math.min(1, after * 6) : 0) * (1 - smoothstep(q, 1.2, 3.4)) * 0.8; beadMat.opacity = rayMat.opacity;
      // Akt 5: Blasen und Quallenringe
      for (let i = 0; i < BUBBLES; i++) {
        const a = rnd(i, 3) * 6.283, v = 0.6 + rnd(i, 5) * 1.8, start = rnd(i, 7) * 1.2, b = Math.max(0, q - start), drag = (1 - Math.exp(-b * 2)) / 2, sz = (0.4 + rnd(i, 6) * 0.9) * Math.min(1, b * 8) * (1 - smoothstep(b, 2.6, 4.2));
        o.position.set(Math.cos(a) * v * drag * 2 + Math.sin(t * 2 + i) * 0.06 * b, 0.25 + Math.sin(a) * v * drag * 1.2 + b * b * 0.35 + b * 0.3, 0.3 + rnd(i, 8) * 0.8); o.rotation.set(0, 0, 0); o.scale.setScalar(Math.max(0.0001, sz)); o.updateMatrix(); bubbles.setMatrixAt(i, o.matrix);
      } bubbles.instanceMatrix.needsUpdate = true; bubbles.visible = after > 0;
      halos.forEach((m, i) => { const h = smoothstep(q, 0.6 + i * 0.25, 1.6 + i * 0.25) * (1 - end); m.material.opacity = h * (0.45 + 0.3 * Math.sin(t * 2.4 - i * 1.1)); m.visible = h > 0.01; m.position.y = 0.25 + api.lift + Math.sin(t * 1.2 + i) * 0.12 + i * 0.1; m.scale.setScalar(1 + Math.sin(t * 2.4 - i * 1.1) * 0.05); });
      // Werte für den Seher und die Kamera
      api.push = smoothstep(T, 0.6, P) * (1 - smoothstep(T, P, P + 1.1)); api.shake = load * load * 0.7 * (1 - pop) + (after > 0 ? Math.exp(-after * 4) * 1.3 : 0);
      api.open = T < P - 0.1 ? 1 - smoothstep(T, 0.2, 1) : 1; api.flare = beat * 0.6 + (after > 0 ? Math.exp(-after * 1.2) * 1.4 : 0);
      api.lift = after > 0 ? smoothstep(after, 0, 0.8) * (1 - smoothstep(T, E - 1.9, E - 0.7)) * (api.high + Math.sin(after * 2.4) * 0.04) : 0;
      api.tuck = smoothstep(T, 0.5, 1.6) * (1 - smoothstep(T, P - 0.05, P + 0.4)) * 0.08;
      if (T >= E) { on = false; group.visible = false; api.open = 1; api.flare = api.dark = api.push = api.shake = api.lift = api.tuck = 0; const f = done; done = null; f?.(); }
    },
  };
  return api;
}
