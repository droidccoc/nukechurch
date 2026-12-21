// Wiederbelebung: Baba in der Lotusblüte, mitten in der Kirche. Die Kerzen gehen aus, eine riesige Blüte wächst aus dem Altar und schließt sich um ihn.
// Alle Signale fliegen hinein, die Knospe pocht immer schneller, dann platzt sie auf: Lichtsäule, Druckwellen, Funken, und Baba schwebt mit wackelndem Bauch in der offenen Blüte.
// altar.js hängt die Gruppe an Baba und lässt ihn mitmachen, main.js blendet solange alle Knöpfe aus, bewegt die Kamera und zeigt den Text.
import * as THREE from '../raum/three-raum.js';
import { mergeParts } from '../raum/formen.js';

/* ============ HIER STELLST DU DEN ABLAUF EIN ============ */
export const RITE = { pop: 3.9, end: 8, hurry: 3 };           // Sekunden bis die Knospe platzt, bis zum Schluss, Tempo nach einem Tipp
const LOTUS = { inner: 9, outer: 11, long: 3.75, open: 2.05, seat: 0.95 };      // Blätter innen und außen, Länge geschlossen und offen, Abstand von der Mitte
/* ======================================================== */
const { lerp, smoothstep, clamp } = THREE.MathUtils, BITS = 90, SPARKS = 70, BASE = -1.18;
const basic = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });
/** Ein Blatt der Blüte. Der Shader biegt es: uOpen 0 = Knospe, 1 = weit offen, uGrow = wie weit es gewachsen ist, uGlow = Licht aus den Ritzen */
function petals(count, turn, size, u) {
  const g = mergeParts(Array.from({ length: count }, (_, i) => { const q = new THREE.PlaneGeometry(2, 1, 6, 9).translate(0, 0.5, 0), p = q.attributes.position, uv = q.attributes.uv; for (let k = 0; k < p.count; k++) { uv.setXY(k, p.getX(k), p.getY(k)); p.setXYZ(k, (i + turn) / count * Math.PI * 2, size, i); } return q; }));
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `uniform float uOpen, uGrow, uT; varying vec2 vQ; varying vec3 vV;
      void main(){ float ang = position.x, s = position.y, v = uv.y, wob = sin(uT * 1.7 + position.z * 2.1) * .04 * uOpen;
        float a = mix(.66, 1.12, uOpen) + wob, b = mix(-1.9, .95 + (1. - s) * .8, uOpen), L = mix(${LOTUS.long.toFixed(2)}, ${LOTUS.open.toFixed(2)}, uOpen) * s * uGrow;
        float r = ${LOTUS.seat.toFixed(2)} * mix(.55, 1., uGrow) + (1. - s) * .25 + L * (cos(a) - cos(a + b * v)) / b, y = L * (sin(a + b * v) - sin(a)) / b, th = a + b * v;
        float w = .66 * s * mix(.4, 1., uGrow) * pow(sin(3.1416 * pow(clamp(v, .0, 1.), .72) * .97 + .06), .8), x = uv.x * w, cup = uv.x * uv.x * w * .35;
        r -= cup * cos(th); y += cup * sin(th);
        vec3 p = vec3(sin(ang) * r + cos(ang) * x, y, cos(ang) * r - sin(ang) * x); vQ = uv; vec4 mv = modelViewMatrix * vec4(p, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uGlow, uDark, uT; varying vec2 vQ; varying vec3 vV;
      void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))); float e = abs(vQ.x), lit = .5 + .5 * dot(n, normalize(vec3(-.3, .75, .6)));
        vec3 c = mix(vec3(.16, .04, .34), vec3(.72, .22, .62), smoothstep(.0, .6, vQ.y)); c = mix(c, vec3(1., .74, .86), smoothstep(.62, 1., vQ.y));
        c *= (.4 + .8 * lit) * (1. - .4 * uDark); c *= 1. - .4 * smoothstep(.82, 1., abs(sin(vQ.x * 7. + vQ.y * 1.5)));                         // Adern
        c = mix(c, vec3(.93, .72, .28) * (.6 + .5 * lit), smoothstep(.8, .88, e));                                                // Goldrand
        c += vec3(1., .62, .55) * uGlow * (smoothstep(.45, 1., e) * 1.1 + .1 + .14 * sin(vQ.y * 24. - uT * 9.));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
}
export function buildRite(uTime) {
  const group = new THREE.Group(), o = new THREE.Object3D(), col = new THREE.Color(), u = { uOpen: { value: 0 }, uGrow: { value: 0 }, uGlow: { value: 0 }, uDark: { value: 0 }, uT: uTime }, beamU = { uA: { value: 0 }, uT: uTime, uCol: { value: new THREE.Color('#ff9ae0') } };
  const lotus = new THREE.Group(); lotus.position.y = BASE; lotus.add(petals(LOTUS.inner, 0, 1, u), petals(LOTUS.outer, 0.5, 0.86, u));
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8).translate(0, 2.7, 0), new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uA, uT; uniform vec3 uCol; varying vec2 vUv; void main(){ float d = abs(vUv.x - .5) * 2., s = .75 + .25 * sin(vUv.y * 40. - uT * 14. + sin(vUv.x * 20.) * 2.), a = (exp(-d * d * 14.) * 1.2 + exp(-d * 5.) * .35) * s * smoothstep(0., .06, vUv.y) * smoothstep(1., .55, vUv.y); gl_FragColor = vec4(mix(uCol, vec3(1.), exp(-d * d * 60.)) * a * uA, 1.); }' })); beam.position.set(0, BASE - 0.3, -0.5);
  // Signale als kleine Kristalle, die hineinfliegen, danach Funken, die herausplatzen und wie Blütenstaub sinken
  const bits = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.085).scale(0.7, 1.7, 0.7), basic('#ffffff'), BITS), sparks = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.06), basic('#ffffff'), SPARKS);
  const TINT = ['#c9f04a', '#8fd8ff', '#ff9ae0', '#ffcf5a', '#b48aff']; for (let i = 0; i < BITS; i++) bits.setColorAt(i, col.set(TINT[i % 5])); for (let i = 0; i < SPARKS; i++) sparks.setColorAt(i, col.set(['#ffd0f0', '#fff4d0', '#ff8ad0', '#ffcf5a'][i % 4]));
  const waves = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), basic(['#fff0fa', '#ff9ae0', '#ffcf5a'][i], { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.z = 0.5 - i * 0.3; return m; });
  [beam, lotus, bits, sparks, ...waves].forEach((m) => { m.traverse((q) => { q.frustumCulled = false; }); group.add(m); }); group.visible = false;
  // Dunkler Schleier hinter Baba, damit die Knospe und ihr Licht allein im Bild stehen
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), basic('#07020f', { transparent: true, opacity: 0, depthWrite: false })); veil.position.set(0, 1, -0.68); veil.renderOrder = -1; group.add(veil);
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); };
  let on = false, n = 1, T = 0, speed = 1, done = null;
  const api = {
    group, get on() { return on; }, get t() { return T; },
    /** Wie weit Baba Arme und Augen öffnet, wie sehr er glüht, wie dunkel die Kerzen sind, wie nah die Kamera kommt, wie stark es bebt, wie hoch er schwebt, wie sein Bauch wackelt, wie weit er sich in der Knospe zusammenzieht */
    open: 1, flare: 0, dark: 0, push: 0, shake: 0, lift: 0, jelly: 0, tuck: 0, high: 0.42,      // high = größte Schwebehöhe, im Querformat kleiner, sonst verdeckt die Überschrift das Gesicht
    /** count = Stufen des Artefakts, mehr Stufen = mehr Kristalle. Ergebnis: Promise, erfüllt am Ende */
    play(count) { on = true; n = clamp(30 + Math.round(count || 1) * 6, 36, BITS); T = 0; speed = 1; group.visible = true; return new Promise((f) => { done = f; }); },
    hurry() { if (on) speed = RITE.hurry; },
    update(t, dt) {
      if (!on) return; T += dt * speed; const P = RITE.pop, E = RITE.end, after = T - P, pop = smoothstep(T, P, P + 0.55), end = smoothstep(T, E - 1.3, E - 0.1), grow = smoothstep(T, 0.35, 1.7), load = smoothstep(T, 1.6, P);
      // Knospe pocht wie ein Herz, immer schneller und stärker. Beim Aufplatzen schwingt sie kurz über
      const beat = Math.pow(Math.max(0, Math.sin(load * load * 26)), 6) * load * (1 - pop), over = after > 0 ? Math.exp(-after * 3.2) * Math.sin(after * 11) * 0.16 : 0;
      u.uGrow.value = Math.max(0.001, grow * (1 - end)); u.uOpen.value = clamp(0.35 * (1 - smoothstep(T, 0.9, 1.9)) + pop + over, 0, 1.2); u.uGlow.value = (load * 0.5 + beat * 0.9) * (1 - pop) + Math.exp(-Math.max(0, after) * 2.2) * pop * 0.35; lotus.scale.setScalar(1 + beat * 0.055); lotus.rotation.y = t * 0.12 + load * load * 1.4 + (after > 0 ? after * 0.15 : 0); lotus.visible = grow > 0.01 && end < 0.99;
      api.dark = smoothstep(T, 0.1, 1.2) * (1 - smoothstep(T, P + 1.6, P + 3.2)); u.uDark.value = api.dark; veil.material.opacity = api.dark * 0.82; api.push = smoothstep(T, 0.6, P) * (1 - smoothstep(T, P, P + 1.1)); api.shake = load * load * 0.7 * (1 - pop) + (after > 0 ? Math.exp(-after * 4) * 1.3 : 0);
      api.open = T < P - 0.1 ? 1 - smoothstep(T, 0.2, 1) : 1; api.flare = beat * 0.6 + (after > 0 ? Math.exp(-after * 1.3) * 1.3 : 0); api.lift = after > 0 ? smoothstep(after, 0, 0.7) * (1 - smoothstep(T, E - 1.9, E - 0.7)) * (api.high + Math.sin(after * 2.4) * 0.04) : 0;
      api.tuck = smoothstep(T, 0.3, 1.2) * (1 - smoothstep(T, P - 0.05, P + 0.4)) * 0.22;
      const land = T - (E - 0.75); api.jelly = (after > 0 ? Math.exp(-after * 1.5) * Math.sin(after * 15) * 0.075 : 0) + (land > 0 ? Math.exp(-land * 5) * Math.sin(land * 24) * 0.05 : 0);
      beamU.uA.value = smoothstep(T, P - 0.15, P + 0.1) * (1 - smoothstep(T, P + 0.7, P + 2)) * 0.9; beam.scale.x = 0.5 + pop * 1.3;
      for (let i = 0; i < BITS; i++) {      // einwärts: jeder Kristall startet zu seiner Zeit weit draußen und dreht sich in die Knospe
        const from = 0.9 + (i / n) * (P - 1.95), k = clamp((T - from) / 1.05, 0, 1), a = rnd(i, 1) * 6.283 + k * k * 3.4, rad = lerp(3.4, 0.35, k * k), sz = i < n && k > 0 && k < 1 ? Math.min(1, k * 6) * (1.5 - k * 0.7) : 0;
        o.position.set(Math.cos(a) * rad, lerp(rnd(i, 2) * 4 - 1.6, 0.2, k * k), Math.sin(a) * rad * 0.7 + 0.4); o.rotation.set(t * 5 + i, t * 3, i); o.scale.setScalar(Math.max(0.0001, sz)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
      } bits.instanceMatrix.needsUpdate = true; bits.visible = T < P;
      for (let i = 0; i < SPARKS; i++) {
        const a = rnd(i, 3) * 6.283, up = 1.4 + rnd(i, 4) * 2.6, v = 0.7 + rnd(i, 5) * 1.9, q = Math.max(0, after), drag = (1 - Math.exp(-q * 1.7)) / 1.7, sz = (0.5 + rnd(i, 6)) * Math.min(1, q * 9) * (1 - smoothstep(q, 2.2, 3.7));
        o.position.set(Math.cos(a) * v * drag * 2.1 + Math.sin(t * 1.3 + i) * 0.08 * q, 0.2 + up * drag * 1.5 - 0.42 * q * q * 0.8, Math.sin(a) * v * drag * 1.5 + 0.4); o.rotation.set(t * 3 + i, t * 2 + i, 0); o.scale.setScalar(Math.max(0.0001, sz)); o.updateMatrix(); sparks.setMatrixAt(i, o.matrix);
      } sparks.instanceMatrix.needsUpdate = true; sparks.visible = after > 0;
      waves.forEach((m, i) => { const q = clamp((after - i * 0.16) / 0.95, 0, 1); m.visible = q > 0 && q < 1; m.scale.setScalar(0.3 + (1 - (1 - q) ** 3) * 3.6); m.material.opacity = (1 - q) * 0.8; });
      if (T >= E) { on = false; group.visible = false; api.open = 1; api.flare = api.dark = api.push = api.shake = api.lift = api.jelly = api.tuck = 0; const f = done; done = null; f?.(); }
    },
  };
  return api;
}
