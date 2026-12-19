// Die Kirche als Hauptraum: In drei Jochen schließen Wände das Seitenschiff ab, in jeder sitzt links und rechts eine Tür, vor jeder steht ihr Wächter.
// Rahmen und Türflügel sind aus dem Material des Raums gebaut. Ist die Tür offen, sieht man hinein. Jeder Wächter ist ein eigenes Wesen aus derselben Welt.
// Man geht wie in der Sammlung einen Schritt nach vorn, steht zwischen zwei Türen und wählt links oder rechts. Dahinter in Station -1 liegt das große Tor nach draußen. Gibt man einem Wächter genug Signale, fängt er sie auf, schließt auf und tritt zur Seite.
import * as THREE from '../raum/three-raum.js';
import { at, bboxUV, glowPoints, graded, lancetPath, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { irisMaterial, veil } from '../raum/muster.js';
import { FLOOR_Y, PAIR_Z } from '../raum/kirche.js';
import { ROOMS, byRoom } from './daten.js';
import { buildBack, moveBacks } from './rueckseiten.js';

const W = 0.56, H = 1, SIZE = 2.5, DOOR_X = 2.05, TURN = 0.8;    // Maße einer Tür, ihre Größe im Raum, Abstand von der Mitte und wie weit ihre Wand zum Gang gedreht ist
const ALTAR_FRONT = -32.3;                          // weiter hinten stünde man in Babas Altar
export const STOPS = PAIR_Z.length;                 // so viele Türpaare; Station 0 ist das Päckchen
// Portal: verschlossen dunkle Höhenlinien mit Siegel, offen der Blick in den Raum, dessen Rand wie Wasser zieht
export const paneMaterial = (color, seed, uTime, shape) => new THREE.ShaderMaterial({
  uniforms: { uTime, uSeed: { value: seed }, uOpen: { value: 0 }, uReady: { value: 0 }, uHas: { value: 0 }, uMap: { value: null }, uCol: { value: new THREE.Color(color) }, uShape: { value: shape }, uDoor: { value: 0 } }, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; varying vec3 vE; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vE = normalize(inverse(mat3(modelMatrix)) * (cameraPosition - w.xyz)); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uDoor, uTime, uSeed, uOpen, uReady, uHas, uShape; uniform vec3 uCol; uniform sampler2D uMap; varying vec2 vUv; varying vec3 vE;
    float n2(vec2 p){ return sin(p.x * 3.1 + sin(p.y * 2.3 + uTime * .5)) * .5 + sin(p.y * 4.7 - uTime * .4 + sin(p.x * 1.9)) * .5; }
    void main(){
      vec2 c = vUv - vec2(.5, .46), p = c * vec2(1., 1.75); float r = length(p), a = atan(p.y, p.x), t = uTime * .5 + uSeed, far = length(c * vec2(1.08, .92)), rim = smoothstep(.24, .54, far);
      // offen: Bild des Raums mit etwas Tiefe, zum Rand hin verwirbelt
      float tw = rim * rim * .7 * sin(uTime * .35 + uSeed); vec2 q = mat2(cos(tw), -sin(tw), sin(tw), cos(tw)) * c; q += vec2(n2(vUv * 5. + uSeed), n2(vUv.yx * 5. - uSeed)) * .035 * rim;
      vec2 m = q * (.8 - .1 * rim) + .5 - vE.xy * .06; vec3 room = texture2D(uMap, clamp(m, .01, .99)).rgb;
      float w = sin(a * 3. + r * 14. - t * 3.) * .5 + sin(a * 2. - r * 9. + t * 2.) * .5; vec3 swirl = mix(uCol * .2, uCol, smoothstep(-.5, .9, w));
      vec3 open = mix(swirl * .8, room * 1.05, uHas * (1. - rim * .75)); open += uCol * rim * rim * (.22 + .16 * sin(a * 5. - uTime * 2.)) + mix(uCol, vec3(1.), .5) * pow(rim, 5.) * .35;
      // hinter Türflügeln: ruhiger Blick in den Raum, nur zum Rahmen hin dunkler
      if (uDoor > .5) { vec2 e = (vUv - .5) * .84 + .5 - vE.xy * .1; vec3 in_ = mix(uCol * (.22 + .5 * vUv.y), texture2D(uMap, clamp(e, .01, .99)).rgb * 1.15, uHas); gl_FragColor = vec4(in_ * (1. - .55 * smoothstep(.3, .56, far)) + uCol * .06, 1.);
      #include <colorspace_fragment>
      return; }
      // zu: ruhige Höhenlinien, zur Mitte hin etwas heller, wenn die Tür bezahlt werden kann
      float h = vUv.y * 10. + n2(vUv * 3. + uSeed) * .8, line = smoothstep(.14, .03, abs(fract(h) - .5));
      vec3 shut = vec3(.02, .018, .045) + uCol * line * .26 + uCol * smoothstep(.45, 0., r) * (.05 + uReady * (.2 + .14 * sin(uTime * 5.)));
      float tear = smoothstep(0., .25, uOpen * 1.3 - r * 1.1 + n2(vUv * 7.) * .05), edge = tear * (1. - smoothstep(.0, .5, uOpen * 1.3 - r * 1.1)) * step(uOpen, .98);
      gl_FragColor = vec4(mix(shut, open, tear) + mix(uCol, vec3(1., .9, .7), .5) * edge * .55, 1.);
      #include <colorspace_fragment>
    }`,
});
/* ---------- Bausteine ---------- alle Maße beziehen sich auf eine Tür der Höhe 1 */
const sph = (r, x = 0, y = 0, z = 0, w = 18, h = 12) => at(new THREE.SphereGeometry(r, w, h), x, y, z), cyl = (a, b, h, x = 0, y = 0, z = 0, n = 10) => at(new THREE.CylinderGeometry(a, b, h, n), x, y, z);
const hoop = (R, r, y = 0, n = 28) => new THREE.TorusGeometry(R, r, 7, n).rotateX(Math.PI / 2).translate(0, y, 0), each = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n, (i / n) * Math.PI * 2));
const tear = (r) => { const g = new THREE.SphereGeometry(r, 24, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i) / r; if (q > 0) p.setXYZ(i, p.getX(i) * (1 - q * 0.75), p.getY(i) * (1 + q * 0.9), p.getZ(i) * (1 - q * 0.75)); } g.computeVertexNormals(); return g; };
const arc = (grow) => { const q = lancetPath(W + grow * 2, H + grow * 1.6).getPoints().slice(0, -1); return q.map((e) => v3(e.x, e.y - H / 2, 0)); }, along = (grow) => new THREE.CatmullRomCurve3(arc(grow), false, 'centripetal');
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

/* ---------- Portalrahmen je Raum: Liste aus [Form, Material, Bewegung] ---------- */
const PORTAL = byRoom({
  // Ossuary: zwei Reihen Rippen, die sich über dem Scheitel treffen, Wirbel als Schlussstein
  2: () => [[mergeParts([-1, 1].flatMap((s) => each(6, (i) => { const y = -0.42 + i * 0.15; return pipe([v3(s * 0.3, y, -0.03), v3(s * (0.47 - i * 0.012), y + 0.1, 0.05), v3(s * (0.42 - i * 0.03), y + 0.26, 0.1), v3(s * (0.3 - i * 0.035), y + 0.34, 0.07)], 0.028 - i * 0.002, 18, false, 7); }))), 'pearl', 'breathe'], [pipe(arc(0.015), 0.03, 50, true, 7), 'steel'], [mergeParts(each(5, (i) => sph(0.05 - i * 0.006, 0, 0.56 + i * 0.065, 0.02).scale(1.2, 0.8, 1))), 'clay']],
  // Server Room: drei gegeneinander verdrehte Bögen, Kabelbündel, Lämpchen
  3: (c) => [[mergeParts([pipe(arc(0.02), 0.028, 54, true, 7), pipe(arc(0.09), 0.018, 54, true, 6)]), 'chrome'], [pipe(arc(0.15), 0.013, 54, true, 5), 'oil', 'sway'], [mergeParts(each(7, (i) => { const s = i % 2 ? 1 : -1, o = i * 0.02; return pipe([v3(s * 0.34, -0.5, 0.06 + o * 0.5), v3(s * (0.45 + o), -0.2, 0.08), v3(s * (0.4 + o), 0.2, 0.04), v3(s * (0.2 + o), 0.62 + o, 0), v3(s * 0.08, 0.85, -0.05)], 0.013, 30, false, 5); })), 'blue'], [mergeParts(each(16, (i, q) => { const p = along(0.055).getPointAt(0.04 + q * 0.92); return new THREE.BoxGeometry(0.03, 0.03, 0.03).translate(p.x, p.y, 0.05); })), c, 'blink']],
  // Organ Chamber: Pfeifen, die als Welle um den Bogen wachsen
  4: (c) => [[mergeParts(each(19, (i) => { const p = along(0.05).getPointAt(0.03 + (i / 18) * 0.94), a = Math.atan2(p.x, Math.max(0.02, p.y + 0.35)), L = 0.16 + 0.13 * Math.sin((i / 18) * Math.PI) + (i % 2) * 0.04; return cyl(0.026, 0.018, L, 0, L / 2, 0).rotateZ(-a).translate(p.x, p.y, 0); })), 'gold', 'breathe'], [pipe(arc(0.015), 0.032, 54, true, 8), 'oil'], [mergeParts(each(9, (i) => { const p = along(0.03).getPointAt(0.1 + i * 0.1); return sph(0.022, p.x, p.y, 0.06); })), c, 'blink']],
  // Culture Vault: flüssiger Rand, an dem Tropfen hängen
  5: () => [[pipe(arc(0.03).map((p, i) => v3(p.x * (1 + 0.06 * Math.sin(i * 1.9)), p.y * (1 + 0.03 * Math.sin(i * 2.7)), 0.02 * Math.sin(i))), 0.05, 70, true, 9), 'iris', 'sway'], [mergeParts(each(11, (i) => { const p = along(0.1).getPointAt(0.06 + i * 0.088); return tear(0.03 + (i % 3) * 0.012).translate(p.x, p.y, 0.02); })), 'chrome', 'float'], [mergeParts([hoop(0.46, 0.012, -0.5), hoop(0.56, 0.009, -0.5)]), 'steel']],
  // Reactor Nave: Brennstäbe im Halbkreis, Wabenring mit Ventilen
  6: (c) => [[mergeParts(each(13, (i) => { const p = along(0.06).getPointAt(0.03 + (i / 12) * 0.94), a = Math.atan2(p.x, Math.max(0.02, p.y + 0.3)); return mergeParts([cyl(0.024, 0.024, 0.26), hoop(0.03, 0.008, 0.07, 10), hoop(0.03, 0.008, -0.07, 10)]).rotateZ(-a).translate(p.x, p.y, 0); })), 'chrome', 'piston'], [pipe(arc(0.01), 0.026, 50, true, 6), 'steel'], [mergeParts(each(13, (i) => { const p = along(0.06).getPointAt(0.03 + (i / 12) * 0.94), a = Math.atan2(p.x, Math.max(0.02, p.y + 0.3)); return sph(0.034, p.x + Math.sin(a) * 0.15, p.y + Math.cos(a) * 0.15, 0); })), c, 'blink']],
  // Halo Chapel: zwei Blütenkränze, die gegeneinander drehen
  7: (c) => [[mergeParts(each(14, (i, q, a) => pipe(lancetPath(0.15, 0.24).getPoints().slice(0, -1).map((e) => v3(e.x, e.y + 0.46, 0)), 0.012, 18, true, 5).rotateZ(a))).translate(0, 0.02, -0.03), 'pearl', 'turn'], [mergeParts(each(14, (i, q, a) => pipe(lancetPath(0.12, 0.17).getPoints().slice(0, -1).map((e) => v3(e.x, e.y + 0.42, 0)), 0.01, 16, true, 5).rotateZ(a + 0.22))).translate(0, 0.02, 0.01), 'gold', 'back'], [pipe(arc(0.01), 0.026, 50, true, 7), 'chrome'], [mergeParts(each(14, (i, q, a) => new THREE.OctahedronGeometry(0.022, 0).translate(Math.sin(a) * 0.72, Math.cos(a) * 0.72 + 0.02, 0))), c, 'blink']],
  // Thorn Garden: zwei Ranken mit Dornen wachsen über den Bogen, oben eine Knospe
  8: (c) => [[mergeParts([0, 1].map((k) => pipe(each(34, (i, q) => { const p = along(0.05 + k * 0.03).getPointAt(0.02 + q * 0.96); return v3(p.x + Math.sin(q * 34 + k * 3) * 0.035, p.y + Math.cos(q * 34 + k * 3) * 0.03, Math.cos(q * 22 + k * 3.1) * 0.05); }), 0.02, 120, false, 6))), 'oil', 'sway'], [mergeParts(each(26, (i, q) => { const p = along(0.1).getPointAt(0.03 + q * 0.94), a = Math.atan2(p.x, Math.max(0.02, p.y + 0.3)) + (i % 2 ? 0.5 : -0.5); return new THREE.ConeGeometry(0.012, 0.09, 6).translate(0, 0.05, 0).rotateZ(-a).translate(p.x, p.y, 0.03); })), 'chrome'], [mergeParts(each(7, (i, q, a) => tear(0.05).scale(0.7, 1.2, 0.4).translate(0, 0.07, 0).rotateZ(a).translate(0, 0.6, 0.06))), 'satin', 'float'], [mergeParts([sph(0.035, 0, 0.6, 0.1), ...each(9, (i, q) => { const p = along(0.07).getPointAt(0.08 + q * 0.94); return sph(0.02, p.x, p.y, 0.08); })]), c, 'blink']],
  // Star Vault: Bahnen mit Planeten, die den Bogen umkreisen, Sterne am Rand
  9: (c) => [[mergeParts([pipe(arc(0.02), 0.026, 54, true, 7), ...[0.62, 0.74].map((R, i) => new THREE.TorusGeometry(R, 0.008, 5, 60).scale(1, 1.05, 1).rotateX(0.18 * (i ? -1 : 1)))]), 'chrome'], [mergeParts(each(9, (i, q, a) => sph(0.025 + (i % 3) * 0.018, Math.cos(a) * (i % 2 ? 0.62 : 0.74), Math.sin(a) * (i % 2 ? 0.65 : 0.78), 0.02))), 'gold', 'float'], [mergeParts(each(3, (i) => sph(0.05, Math.cos(i * 2.1 + 0.6) * 0.74, Math.sin(i * 2.1 + 0.6) * 0.78, 0.03))), 'orb'], [mergeParts(each(18, (i, q) => { const p = along(0.07).getPointAt(0.03 + q * 0.94); return new THREE.OctahedronGeometry(0.016 + (i % 3) * 0.008, 0).translate(p.x, p.y, 0.05); })), c, 'blink']],
  // Bell Foundry: Glocken hängen am Bogen, dazwischen glühende Tropfen aus Bronze
  10: (c) => [[pipe(arc(0.02), 0.032, 54, true, 8), 'steel'], [mergeParts(each(9, (i, q) => { const p = along(0.07).getPointAt(0.06 + q * 0.88), s = 0.22 + (i % 3) * 0.05; return new THREE.LatheGeometry([[0, 0.3], [0.08, 0.28], [0.13, 0.12], [0.2, 0]].map((p) => new THREE.Vector2(...p)), 14).scale(s, s, s).translate(p.x, p.y - 0.07, 0.03); })), 'gold', 'sway'], [mergeParts(each(14, (i, q) => { const p = along(0.13).getPointAt(0.03 + q * 0.94); return tear(0.016).translate(p.x, p.y, 0.05); })), c, 'blink']],
  // Drowned Baptistry: Wellenbogen, Perlen fallen wie Tropfen
  11: (c) => [[pipe(arc(0.03).map((p, i) => v3(p.x, p.y, 0.025 * Math.sin(i * 1.3))), 0.04, 70, true, 9), 'pearl', 'sway'], [mergeParts([0.09, 0.15].map((g) => pipe(arc(g).map((p, i) => v3(p.x + 0.012 * Math.sin(i * 2.2), p.y, 0)), 0.008, 60, true, 5))), 'chrome'], [mergeParts(each(12, (i, q) => { const p = along(0.05).getPointAt(0.06 + q * 0.88); return tear(0.022 + (i % 3) * 0.006).rotateX(Math.PI).translate(p.x, p.y - 0.05, 0.04); })), c, 'float']],
});
/* ---------- Wächter je Raum ---------- Liste aus [Form, Material, Bewegung], Augen = [Abstand, Höhe, Tiefe, Größe]. Füße bei 0, Höhe rund 0,85 */
const KEEPER = byRoom({
  // Wirbelsäule mit Rippenmantel, im Brustkorb glimmt ein Herz
  2: (c) => ({ eyes: [0.03, 0.73, 0.085, 0.016], parts: [[mergeParts(each(9, (i) => sph(0.05 - i * 0.002, 0, 0.05 + i * 0.066, 0).scale(1.15, 0.75, 1))), 'clay'], [mergeParts([-1, 1].flatMap((s) => each(7, (i) => { const y = 0.6 - i * 0.075, R = 0.1 + i * 0.018; return pipe([v3(0, y, -0.05), v3(s * R, y + 0.01, -0.03), v3(s * R * 1.1, y - 0.05, 0.06), v3(s * R * 0.45, y - 0.09, 0.12)], 0.015, 16, false, 6); }))), 'pearl', 'breathe'], [mergeParts([sph(0.088, 0, 0.73, 0), at(new THREE.ConeGeometry(0.05, 0.09, 8).rotateX(Math.PI), 0, 0.64, 0.03)]), 'pearl', 'head'], [mergeParts(each(5, (i) => new THREE.ConeGeometry(0.014, 0.12 - Math.abs(i - 2) * 0.025, 7).translate(0, 0.14, 0).rotateZ((i - 2) * 0.42).translate(0, 0.73, 0))), 'steel', 'head'], [new THREE.IcosahedronGeometry(0.05, 1).translate(0, 0.42, 0.02), '#ff9a6a', 'heart']] }),
  // gestapelte Bögen, die sich einzeln drehen, Kabel als Mantel, Kopf aus Kristall
  3: (c) => ({ eyes: [0.032, 0.74, 0.062, 0.014], parts: [[mergeParts(each(3, (i) => pipe(lancetPath(0.34 - i * 0.07, 0.62 - i * 0.1).getPoints().slice(0, -1).map((e) => v3(e.x, e.y, 0)), 0.016, 34, true, 6).rotateY(i * 1.05))), 'chrome', 'spin'], [mergeParts(each(12, (i, q, a) => pipe([v3(Math.cos(a) * 0.05, 0.64, Math.sin(a) * 0.05), v3(Math.cos(a + 0.3) * 0.13, 0.42, Math.sin(a + 0.3) * 0.13), v3(Math.cos(a + 0.5) * 0.17, 0.16, Math.sin(a + 0.5) * 0.17), v3(Math.cos(a + 0.6) * (0.2 + (i % 3) * 0.02), 0.01, Math.sin(a + 0.6) * 0.2)], 0.011, 18, false, 5))), 'blue', 'sway'], [new THREE.OctahedronGeometry(0.1, 0).scale(1, 1.15, 0.8).translate(0, 0.74, 0), 'oil', 'head'], [mergeParts(each(14, (i, q, a) => new THREE.BoxGeometry(0.018, 0.018, 0.018).translate(Math.cos(a * 2) * (0.1 + q * 0.08), 0.6 - q * 0.5, Math.sin(a * 2) * (0.1 + q * 0.08)))), c, 'blink']] }),
  // Gewand aus Orgelpfeifen, Trompetenkragen, Pfeifenkranz als Krone
  4: (c) => ({ eyes: [0.03, 0.71, 0.08, 0.015], parts: [[mergeParts(each(16, (i, q, a) => { const L = 0.5 + 0.08 * Math.sin(a * 3), R = 0.15; return cyl(0.022, 0.034, L, Math.cos(a) * R, L / 2 + 0.02, Math.sin(a) * R).rotateY(0); })), 'gold', 'breathe'], [mergeParts(each(8, (i, q, a) => cyl(0.02, 0.02, 0.62, Math.cos(a) * 0.08, 0.33, Math.sin(a) * 0.08))), 'steel'], [mergeParts(each(6, (i, q, a) => new THREE.CylinderGeometry(0.06, 0.012, 0.13, 12, 1, true).rotateZ(-1.15).translate(0.14, 0.6, 0).rotateY(a))), 'chrome', 'spin'], [sph(0.08, 0, 0.71, 0), 'oil', 'head'], [mergeParts(each(9, (i) => { const L = 0.09 + 0.07 * Math.sin((i / 8) * Math.PI); return cyl(0.011, 0.008, L, 0, 0.09 + L / 2, 0).rotateZ((i - 4) * 0.28).translate(0, 0.71, -0.01); })), 'gold', 'head']] }),
  // schwebender, schillernder Tropfen mit kleinen Begleitern
  5: (c) => ({ float: 0.07, eyes: [0.036, 0.62, 0.13, 0.017], parts: [[tear(0.2).scale(1, 1.25, 1).translate(0, 0.3, 0), 'iris', 'breathe'], [tear(0.1).translate(0, 0.62, 0.02), 'iris', 'head'], [mergeParts([hoop(0.24, 0.01, 0.2), hoop(0.19, 0.008, 0.42)]), 'chrome', 'spin'], [mergeParts(each(6, (i, q, a) => tear(0.026 + (i % 2) * 0.012).translate(Math.cos(a) * 0.28, 0.16 + (i % 3) * 0.14, Math.sin(a) * 0.28))), 'chrome', 'spin']] }),
  // Bündel aus Brennstäben, der Kopf ist ein Kern im Käfig
  6: (c) => ({ eyes: [0.03, 0.74, 0.1, 0.015], parts: [[mergeParts([...each(7, (i, q, a) => cyl(0.034, 0.034, 0.52 + (i % 2) * 0.06, i ? Math.cos(a) * 0.1 : 0, 0.3, i ? Math.sin(a) * 0.1 : 0)), ...each(6, (i, q, a) => cyl(0.026, 0.034, 0.34, Math.cos(a + 0.5) * 0.17, 0.18, Math.sin(a + 0.5) * 0.17))]), 'chrome', 'piston'], [mergeParts([hoop(0.17, 0.02, 0.44), hoop(0.21, 0.02, 0.26), hoop(0.23, 0.024, 0.05)]), 'steel'], [mergeParts([new THREE.TorusGeometry(0.105, 0.011, 6, 26).translate(0, 0.74, 0), new THREE.TorusGeometry(0.105, 0.011, 6, 26).rotateY(1.05).translate(0, 0.74, 0), new THREE.TorusGeometry(0.105, 0.011, 6, 26).rotateY(2.1).translate(0, 0.74, 0)]), 'oil', 'head'], [new THREE.IcosahedronGeometry(0.066, 1).translate(0, 0.74, 0), c, 'heart'], [mergeParts(each(6, (i, q, a) => sph(0.036, Math.cos(a + 0.5) * 0.17, 0.36, Math.sin(a + 0.5) * 0.17))), c, 'blink']] }),
  // Tänzerin aus Blütenröcken, hinter dem Kopf ein Heiligenschein
  7: (c) => ({ eyes: [0.028, 0.72, 0.078, 0.014], parts: [[mergeParts(each(3, (k) => mergeParts(each(10, (i, q, a) => pipe(lancetPath(0.12, 0.26 - k * 0.04).getPoints().slice(0, -1).map((e) => v3(e.x, -e.y, 0)), 0.011, 16, true, 5).rotateX(-0.62 + k * 0.1).translate(0, 0.28 + k * 0.15, 0.04).rotateY(a + k * 0.3))))), 'pearl', 'spin'], [mergeParts([cyl(0.02, 0.05, 0.6, 0, 0.33, 0), hoop(0.06, 0.014, 0.6)]), 'gold'], [sph(0.078, 0, 0.72, 0), 'orb', 'head'], [mergeParts(each(12, (i, q, a) => pipe(lancetPath(0.07, 0.11).getPoints().slice(0, -1).map((e) => v3(e.x, e.y + 0.11, 0)), 0.007, 14, true, 5).rotateZ(a))).translate(0, 0.72, -0.05), 'gold', 'halo'], [hoop(0.21, 0.008, 0, 34).rotateX(Math.PI / 2).translate(0, 0.72, -0.05), c, 'blink']] }),
  // Gärtnerin aus Ranken: Dornenkleid, Blütenkopf, kleine Knospen
  8: (c) => ({ eyes: [0.03, 0.72, 0.085, 0.015], parts: [[mergeParts(each(11, (i, q, a) => pipe([v3(Math.cos(a) * 0.04, 0.62, Math.sin(a) * 0.04), v3(Math.cos(a + 0.6) * 0.12, 0.44, Math.sin(a + 0.6) * 0.12), v3(Math.cos(a + 1.1) * 0.16, 0.22, Math.sin(a + 1.1) * 0.16), v3(Math.cos(a + 1.4) * (0.22 + (i % 2) * 0.04), 0.01, Math.sin(a + 1.4) * 0.22)], 0.015, 20, false, 6))), 'oil', 'sway'], [mergeParts(each(26, (i, q) => { const a = i * 2.4, R = 0.08 + q * 0.13; return new THREE.ConeGeometry(0.009, 0.07, 6).rotateZ(-1.57).translate(R + 0.03, 0.6 - q * 0.52, 0).rotateY(a); })), 'chrome', 'sway'], [mergeParts([...each(8, (i, q, a) => tear(0.062).scale(0.75, 1.25, 0.35).translate(0, 0.11, -0.02).rotateZ(a)), ...each(6, (i, q, a) => tear(0.045).scale(0.75, 1.2, 0.35).translate(0, 0.075, 0.02).rotateZ(a + 0.4))]).translate(0, 0.72, 0), 'satin', 'head'], [sph(0.07, 0, 0.72, 0.02), 'orb', 'head'], [mergeParts(each(7, (i, q) => sph(0.02, Math.cos(i * 2.4) * 0.17, 0.12 + q * 0.4, Math.sin(i * 2.4) * 0.17))), c, 'blink']] }),
  // Sternwarte auf Beinen: Mantel aus Ringen, Kopf ein Planet mit Ring, Monde
  9: (c) => ({ float: 0.05, eyes: [0.032, 0.72, 0.085, 0.015], parts: [[mergeParts(each(6, (i, q) => hoop(0.07 + i * 0.03, 0.014, 0.56 - i * 0.09, 30))), 'chrome', 'breathe'], [mergeParts([cyl(0.018, 0.05, 0.6, 0, 0.32, 0), ...each(3, (i, q, a) => pipe([v3(0, 0.2, 0), v3(Math.cos(a) * 0.12, 0.12, Math.sin(a) * 0.12), v3(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2)], 0.014, 12, false, 6))]), 'steel'], [sph(0.088, 0, 0.72, 0), 'blue', 'head'], [mergeParts([new THREE.TorusGeometry(0.145, 0.012, 5, 40), new THREE.TorusGeometry(0.175, 0.006, 5, 40)]).rotateX(1.25).rotateZ(0.3).translate(0, 0.72, 0), 'gold', 'halo'], [mergeParts(each(5, (i, q, a) => sph(0.018 + (i % 2) * 0.012, Math.cos(a) * 0.25, 0.3 + (i % 3) * 0.12, Math.sin(a) * 0.25))), 'orb', 'spin'], [mergeParts(each(14, (i, q) => new THREE.OctahedronGeometry(0.013, 0).translate(Math.cos(i * 2.4) * (0.09 + q * 0.13), 0.56 - q * 0.46, Math.sin(i * 2.4) * (0.09 + q * 0.13)))), c, 'blink']] }),
  // Glockengießer: Glocke als Rock, Tiegel als Kopf, glühende Hände
  10: (c) => ({ eyes: [0.03, 0.7, 0.1, 0.016], parts: [[new THREE.LatheGeometry([[0, 0.3], [0.08, 0.28], [0.13, 0.12], [0.2, 0]].map((p) => new THREE.Vector2(...p)), 14).scale(1.6, 1.7, 1.6), 'gold', 'breathe'], [mergeParts([new THREE.CylinderGeometry(0.09, 0.07, 0.12, 12, 1, true).translate(0, 0.7, 0), hoop(0.095, 0.012, 0.76)]), 'steel', 'head'], [new THREE.CircleGeometry(0.085, 14).rotateX(-Math.PI / 2).translate(0, 0.76, 0), c, 'heart'], [mergeParts(each(6, (i, q, a) => tear(0.02).translate(Math.cos(a) * 0.24, 0.2 + (i % 3) * 0.12, Math.sin(a) * 0.24))), c, 'blink']] }),
  // Taucherin: Mantel aus Wellenringen, Kopf eine Wasserkugel, Blasen steigen
  11: (c) => ({ float: 0.06, eyes: [0.03, 0.7, 0.09, 0.015], parts: [[mergeParts(each(6, (i) => hoop(0.2 - i * 0.022, 0.014, 0.08 + i * 0.1, 30))), 'chrome', 'breathe'], [tear(0.17).scale(0.9, 1.6, 0.9).translate(0, 0.2, 0), 'iris', 'breathe'], [sph(0.09, 0, 0.7, 0), 'orb', 'head'], [mergeParts(each(8, (i, q, a) => sph(0.016 + (i % 3) * 0.006, Math.cos(a) * 0.2, 0.3 + q * 0.6, Math.sin(a) * 0.2))), c, 'blink']] }),
});
const T = { pay: 0.95, turn: 1.1, open: 1.4, end: 2.5 };                      // Ablauf beim Aufschließen in Sekunden

/* ---------- Figur und Rahmen bauen und bewegen: benutzen die Kirche und der Ladebildschirm (laden.js) ---------- */
const STILL = { value: 0.012 }, WARM = { value: 0.2 };
/** Teile zusammensetzen: Namen bekommen Glanz, Farben leuchten. Ergebnis: Liste aus { mesh, move, mat, base } */
const assemble = (to, parts, uTime) => parts.map(([geo, look, move]) => { const lit = look[0] === '#', mat = look === 'iris' ? irisMaterial(uTime, STILL, WARM, to.id) : lit ? glow(look) : shine(look), mesh = new THREE.Mesh(geo, mat); to.add(mesh); return { mesh, move, mat, base: lit ? new THREE.Color(look) : null }; });
/* Zwei Türflügel. w, h = Öffnung, look = Eintrag aus LEAF, color = Licht. open(k): 0 = zu, 1 = weit offen.
   LEAF je Raum: wood = Farben der bemalten Fläche von unten nach oben, trim = Rahmen und Beschläge, relief(o) = Schnitzwerk auf der rechten Türhälfte als Liste aus [Form, Material | 'light'].
   Das Schnitzwerk liegt auf beiden Seiten, denn bei offener Tür sieht man die Rückseite. o.b = halbe Breite, o.top(x) = Höhe der Tür an der Stelle x, z = Tiefe über der Fläche */
const shut = (g, sx, sz) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.scale(sx, 1, sz); if (sx * sz < 0) Object.values(q.attributes).forEach((at) => { const n = at.itemSize, v = at.array; for (let i = 0; i < v.length; i += 3 * n) for (let k = 0; k < n; k++) { const s = v[i + n + k]; v[i + n + k] = v[i + 2 * n + k]; v[i + 2 * n + k] = s; } }); return q; };
const line = (pts, r, n = 20) => pipe(pts.map(([x, y, z = 0.008]) => v3(x, y, z)), r, n, false, 6), gemAt = (r, x, y, z = 0.012) => new THREE.OctahedronGeometry(r, 0).scale(1, 1.3, 0.6).translate(x, y, z), halfArch = (b, y0, h, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return [b * Math.cos(q * Math.PI / 2) ** 0.8, y0 + h * (q < 0.02 ? 0 : Math.sin(q * Math.PI / 2)), 0.008]; });
const LEAF = byRoom({
  // Ossuary: Wirbelsäule am Spalt, Rippen bis zur Angel, in der Mitte ein Herz
  2: { wood: ['#2a0c14', '#7a2a30', '#c8664a', '#ffb88a'], trim: 'pearl', relief: ({ b, top }) => [[each(8, (i) => { const y = 0.1 + i * 0.095, x = Math.min(b * 0.86, b * (0.9 - Math.max(0, i - 4) * 0.13)); return line([[0.02, y + 0.03], [x * 0.55, y + 0.05, 0.03], [x, y - 0.01, 0.018], [x * 0.9, y - 0.05, 0.006]], 0.0115); }), 'pearl'], [each(9, (i) => sph(0.024 - i * 0.001, 0.018, 0.08 + i * 0.095, 0.006, 10, 7).scale(1, 0.8, 1)), 'clay'], [[gemAt(0.04, b * 0.42, 0.44, 0.03)], 'light']] },
  // Server Room: Bögen ineinander, Leiterbahnen, Reihen von Lämpchen
  3: { wood: ['#040a24', '#14307a', '#2a6ac8', '#7fe8d0'], trim: 'chrome', relief: ({ b, top }) => [[[0.92, 0.7, 0.48].map((q) => line(halfArch(b * q, 0.42, (top(0) - 0.46) * q), 0.009, 30)).concat([0.92, 0.7, 0.48].map((q) => line([[b * q, 0.42], [b * q, 0.07]], 0.009, 4))), 'chrome'], [each(4, (i) => line([[0.03, 0.1 + i * 0.07], [b * 0.2, 0.1 + i * 0.07], [b * 0.3, 0.135 + i * 0.07], [b * 0.42, 0.135 + i * 0.07]], 0.005, 12)), 'blue'], [each(12, (i) => new THREE.BoxGeometry(0.022, 0.014, 0.012).translate(b * (0.13 + (i % 3) * 0.1), 0.46 + (i >> 2) * 0.05 + (i % 3) * 0.012, 0.008)), 'light']] },
  // Organ Chamber: Orgelprospekt, Pfeifen so hoch wie der Bogen, kleine Labien leuchten
  4: { wood: ['#1c0408', '#5a0f24', '#a82a3a', '#ffb04a'], trim: 'gold', relief: ({ b, top }) => [[each(6, (i) => { const x = b * (0.13 + i * 0.145), L = top(x) - 0.28 - (i % 2) * 0.05; return mergeParts([cyl(0.0165, 0.0165, L, x, 0.2 + L / 2, 0.012, 12), cyl(0.0165, 0.005, 0.07, x, 0.165, 0.012, 12), hoop(0.018, 0.004, 0).translate(x, 0.2 + L, 0.012)]); }), 'gold'], [[line([[0.02, 0.1], [b * 0.9, 0.1]], 0.016, 4), line([[0.02, 0.52, 0.03], [b * 0.5, 0.48, 0.034], [b * 0.92, 0.52, 0.03]], 0.01)], 'oil'], [each(6, (i) => new THREE.BoxGeometry(0.016, 0.022, 0.01).translate(b * (0.13 + i * 0.145), 0.26, 0.026)), 'light']] },
  // Culture Vault: Blasen und Wellen wie unter dem Mikroskop
  5: { wood: ['#04141c', '#0c4a5a', '#2aa8a0', '#ff9ad8'], trim: 'pearl', relief: ({ b }) => { const C = [[0.45, 0.2, 0.06], [0.72, 0.36, 0.045], [0.3, 0.42, 0.075], [0.62, 0.56, 0.055], [0.28, 0.66, 0.045], [0.5, 0.76, 0.034], [0.8, 0.14, 0.03], [0.2, 0.1, 0.032]]; return [[C.map(([x, y, r]) => new THREE.TorusGeometry(r, 0.008, 6, 22).translate(b * x, y, 0.008)), 'chrome'], [C.map(([x, y, r]) => sph(r * 0.72, 0, 0, 0, 14, 8).scale(1, 1, 0.3).translate(b * x, y, 0.006)), 'orb'], [C.map(([x, y, r], i) => sph(r * 0.28, b * x + r * 0.2, y - r * 0.15, r * 0.2 + 0.006, 8, 6)), 'light']]; } },
  // Reactor Nave: Schutztür mit Waben, Streben und großem Rad
  6: { wood: ['#100a08', '#3a2a2c', '#8a3a1c', '#ffb02a'], trim: 'steel', relief: ({ b, top }) => [[[[0.3, 0.2], [0.72, 0.2], [0.51, 0.315], [0.3, 0.64], [0.6, 0.64], [0.3, 0.8]].map(([x, y]) => new THREE.CylinderGeometry(0.052, 0.06, 0.018, 6).rotateX(Math.PI / 2).translate(b * x, y, 0.008)), 'steel'], [[line([[0.02, 0.1], [b * 0.92, 0.1]], 0.014, 4), line([[0.02, 0.56], [b * 0.92, 0.56]], 0.014, 4), new THREE.TorusGeometry(0.1, 0.013, 7, 20, Math.PI).rotateZ(-Math.PI / 2).translate(0, 0.43, 0.03), ...[-0.9, 0, 0.9].map((q) => line([[0, 0.43, 0.03], [Math.cos(q) * 0.1, 0.43 + Math.sin(q) * 0.1, 0.03]], 0.008, 3))], 'chrome'], [[[0.3, 0.2], [0.72, 0.2], [0.51, 0.315], [0.3, 0.64], [0.6, 0.64], [0.3, 0.8]].map(([x, y]) => new THREE.CylinderGeometry(0.022, 0.022, 0.01, 6).rotateX(Math.PI / 2).translate(b * x, y, 0.02)), 'light']] },
  // Halo Chapel: zusammen ergeben beide Flügel eine Rosette, darunter Spitzbögen
  7: { wood: ['#1a0832', '#5a2a9a', '#c85ab8', '#ffe0f4'], trim: 'gold', relief: ({ b }) => [[[...each(6, (i) => pipe(lancetPath(0.07, 0.15).getPoints().slice(0, -1).map((e) => v3(e.x, e.y + 0.065, 0.01)), 0.007, 14, true, 5).rotateZ(-(i + 0.5) * Math.PI / 6).translate(0, 0.6, 0)), new THREE.TorusGeometry(0.235, 0.011, 7, 26, Math.PI).rotateZ(-Math.PI / 2).translate(0, 0.6, 0.008), new THREE.TorusGeometry(0.06, 0.011, 7, 16, Math.PI).rotateZ(-Math.PI / 2).translate(0, 0.6, 0.01)], 'gold'], [[0.28, 0.7].map((x) => pipe(lancetPath(0.095, 0.24).getPoints().slice(0, -1).map((e) => v3(e.x + b * x, e.y + 0.07, 0.008)), 0.009, 24, true, 6)), 'pearl'], [[...each(6, (i) => gemAt(0.017, Math.sin((i + 0.5) * Math.PI / 6) * 0.135, 0.6 + Math.cos((i + 0.5) * Math.PI / 6) * 0.135)), gemAt(0.026, b * 0.28, 0.17), gemAt(0.026, b * 0.7, 0.17)], 'light']] },
  // Thorn Garden: Ranke mit Blättern und Dornen, drei Blüten
  8: { wood: ['#04120a', '#0f4a2a', '#4a9a3a', '#ffb0c8'], trim: 'gold', relief: ({ b }) => { const V = (q) => [b * (0.46 + 0.3 * Math.sin(q * 8.5)), 0.06 + q * 0.78, 0.014 + 0.01 * Math.cos(q * 14)]; return [[[line(each(26, (i) => V(i / 25)), 0.012, 60), ...each(9, (i, q) => { const [x, y] = V(0.06 + q * 0.95); return new THREE.ConeGeometry(0.008, 0.05, 5).translate(0, 0.025, 0).rotateZ(i % 2 ? 1 : -1.2).translate(x, y, 0.016); })], 'gold'], [each(9, (i, q) => { const [x, y] = V(0.02 + q * 0.95); return tear(0.032).scale(0.75, 1.3, 0.3).translate(0, 0.035, 0).rotateZ(i % 2 ? -1.1 : 1.1).translate(x, y, 0.012); }), 'satin'], [[0.2, 0.55, 0.88].flatMap((q) => { const [x, y] = V(q); return each(5, (i, k, a) => sph(0.018, x + Math.cos(a) * 0.022, y + Math.sin(a) * 0.022, 0.03, 8, 6)); }), 'light']]; } },
  // Star Vault: Sternbild, Mondsichel und Bahnen um den Spalt
  9: { wood: ['#04061c', '#141a5a', '#4a3ab0', '#ffcf6a'], trim: 'chrome', relief: ({ b }) => { const S = [[0.25, 0.1], [0.66, 0.2], [0.4, 0.33], [0.8, 0.42], [0.5, 0.7], [0.22, 0.83]]; return [[[...[0.13, 0.19, 0.25].map((r) => new THREE.TorusGeometry(r, 0.0065, 6, 24, Math.PI).rotateZ(-Math.PI / 2).scale(0.95, 1, 1).translate(0, 0.54, 0.008)), ...S.slice(1).map((p, i) => line([[b * S[i][0], S[i][1]], [b * p[0], p[1]]], 0.0035, 2))], 'chrome'], [[sph(0.07, 0, 0, 0, 16, 10).scale(1, 1, 0.45).translate(0.002, 0.54, 0.004), sph(0.026, 0.175, 0.6, 0.014, 10, 8), sph(0.018, 0.11, 0.46, 0.014, 10, 8), sph(0.032, 0.14, 0.75, 0.01, 10, 8)], 'gold'], [S.map(([x, y], i) => gemAt(0.015 + (i % 3) * 0.006, b * x, y, 0.012)), 'light']]; } },
  // Bell Foundry: Kupfer, drei Glocken und Hammerschläge
  10: { wood: ['#1c0806', '#5a1a0c', '#b0582a', '#ffc070'], trim: 'gold', relief: ({ b }) => [[[0.22, 0.5, 0.78].map((y, i) => new THREE.LatheGeometry([[0, 0.3], [0.08, 0.28], [0.13, 0.12], [0.2, 0]].map((p) => new THREE.Vector2(...p)), 14).scale(0.7, 0.7, 0.35).translate(b * (i % 2 ? 0.62 : 0.36), y, 0.01)), 'gold'], [[line([[0.02, 0.1], [b * 0.92, 0.1]], 0.014, 4), line([[0.02, 0.62], [b * 0.92, 0.62]], 0.01, 4), ...each(7, (i, q) => sph(0.016, b * (0.15 + q * 0.75), 0.36, 0.01, 8, 6))], 'steel'], [[0.22, 0.5, 0.78].map((y, i) => sph(0.022, b * (i % 2 ? 0.62 : 0.36), y - 0.02, 0.03, 8, 6)), 'light']] },
  // Drowned Baptistry: Wellen und eine halbe Muschel
  11: { wood: ['#021014', '#063a44', '#1a9a90', '#c0fff0'], trim: 'pearl', relief: ({ b }) => [[[...each(5, (i) => line(each(10, (k, q) => [b * (0.06 + q * 0.86), 0.14 + i * 0.09 + 0.02 * Math.sin(q * 9 + i)]), 0.006, 30)), ...each(7, (i) => new THREE.TorusGeometry(0.16, 0.008, 5, 20, Math.PI / 2).rotateZ(-Math.PI / 2 + i * 0.22 - 0.4).translate(0, 0.66, 0.008))], 'chrome'], [[sph(0.06, 0, 0, 0, 14, 10).scale(1, 1, 0.4).translate(0.004, 0.66, 0.004)], 'pearl'], [each(5, (i) => tear(0.018).translate(b * (0.25 + (i % 3) * 0.2), 0.1 + i * 0.1, 0.012)), 'light']] },
  // Kirche von außen (fassade.js)
  gate: { wood: ['#14081c', '#4a1a3a', '#a8485a', '#ffd08a'], trim: 'gold', relief: ({ b }) => [[[0.28, 0.7].flatMap((x) => [0.1, 0.46].map((y) => pipe(lancetPath(0.1, 0.28).getPoints().slice(0, -1).map((e) => v3(e.x + b * x, e.y + y, 0.008)), 0.009, 24, true, 6))), 'gold'], [[0.28, 0.7].flatMap((x) => [0.22, 0.58].map((y) => gemAt(0.026, b * x, y))), 'light']] },
});
const painted = new Map();
export function makeLeaves(w, h, key, color, thick = 0.035) {
  // gebaut für eine Tür der Höhe 1, dann auf w und h gestreckt
  const look = LEAF[key], k = h, g = new THREE.Group(), ww = w / k, th = thick / k, pts = lancetPath(ww, 1).getPoints(), light = glow(color), half = pts.filter((p) => p.x >= -1e-4).sort((a, b) => a.y - b.y || b.x - a.x), peak = Math.max(...pts.map((p) => p.y)), edge = [new THREE.Vector2(0, 0), ...half.filter((p) => p.x > 1e-3), new THREE.Vector2(0, peak)], b = ww / 2;
  const top = (x) => { let y = peak; for (let i = 1; i < edge.length; i++) { const p = edge[i - 1], q = edge[i]; if (p.x !== q.x && (p.x - x) * (q.x - x) <= 0 && p.y > 0.2) y = p.y + (q.y - p.y) * ((x - p.x) / (q.x - p.x)); } return y; };
  if (!painted.has(key)) painted.set(key, veil(96, 160, look.wood.map((c, i) => [i / (look.wood.length - 1), c]), String(key).length * 3.7 + (+key || 4) * 1.9));
  const face = shine('pearl'); face.map = painted.get(key);
  // Rahmen: breite Leiste am Rand, schmale am Spalt, Nieten, zwei Scharnierbänder, Ring zum Ziehen
  const rail = edge.slice(1, -1).map((p) => v3(p.x * 0.955, p.y * 0.982 + 0.006, 0.004)), frame = [pipe(rail, 0.0135, 46, false, 7), line([[0.008, 0.012], [0.008, peak * 0.5], [0.008, peak * 0.965]], 0.0085, 8), line([[0.008, 0.016], [b * 0.955, 0.016]], 0.0135, 4), ...each(11, (i, q) => { const p = rail[Math.floor(q * (rail.length - 1))]; return sph(0.0105, p.x * 0.995, p.y, 0.014, 8, 6); }), new THREE.TorusGeometry(0.03, 0.0065, 6, 18).translate(b * 0.16, 0.37, 0.034), sph(0.0125, b * 0.16, 0.402, 0.024, 8, 6)];
  const groups = [[frame, look.trim], ...look.relief({ b, top })], merged = groups.map(([list, m]) => [mergeParts(list.map((q) => q)), m]), slab = bboxUV(new THREE.ExtrudeGeometry(new THREE.Shape(edge.map((p) => new THREE.Vector2(p.x, p.y))), { depth: th, bevelEnabled: false })), mats = new Map(), mat = (m) => (m === 'light' ? light : mats.get(m) || mats.set(m, shine(m)).get(m));
  const wings = [-1, 1].map((s) => {
    const wing = new THREE.Group(); wing.position.set((s * w) / 2, 0, 0.012); g.add(wing); const put = (geo, m) => { const q = new THREE.Mesh(geo, m); q.position.x = (-s * w) / 2; q.scale.setScalar(k); wing.add(q); };
    put(shut(slab, s, 1), face); merged.forEach(([geo, m]) => put(mergeParts([shut(geo, s, 1).translate(0, 0, th), shut(geo, s, -1)]), mat(m))); return wing;
  });
  return { g, light, open(k) { wings.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * k * 1.8; }); } };
}
export function makePortal(r, uTime) {
  const g = new THREE.Group(), pane = paneMaterial(ROOMS[r].color, r * 1.7, uTime, r); pane.uniforms.uDoor.value = 1; pane.uniforms.uOpen.value = 1; const leaves = makeLeaves(W, H, r, ROOMS[r].color); leaves.g.position.y = -H / 2; g.add(leaves.g); g.add(new THREE.Mesh(bboxUV(new THREE.ShapeGeometry(lancetPath(W, H))).translate(0, -H / 2, 0), pane));
  return { g, pane, leaves, frame: assemble(g, PORTAL[r](ROOMS[r].color), uTime) };
}
/** Wächter des Raums r. v = Gestalt: 0 wie an der Tür, 1 mit Krone und Trabanten, 2 groß mit Flügeln, drittem Auge und Splitterkranz */
export function makeKeeper(r, uTime, v = 0) {
  const color = ROOMS[r].color, man = new THREE.Group(), K = KEEPER[r](color), eyes = glow(color), body = assemble(man, K.parts, uTime), [ex, ey, ez, er] = K.eyes, look = new THREE.Group(); look.add(new THREE.Mesh(mergeParts([sph(er, -ex, ey, ez, 12, 8), sph(er, ex, ey, ez, 12, 8)]), eyes)); man.add(look);
  const handGeo = sph(0.03), handMat = shine('gold'), hands = [-1, 1].map(() => { const q = new THREE.Mesh(handGeo, handMat); man.add(q); return q; }), aura = glowPoints(man, [v3(0, 0.5, 0)], color, 1.5, 0.1);
  const extras = [], [, ey2, ez2] = K.eyes, top = ey2 + 0.13, part = (geo, mat, fn) => { const m = new THREE.Mesh(geo, mat); man.add(m); extras.push({ m, fn }); return m; };
  if (v >= 1) {
    part(mergeParts(each(v > 1 ? 11 : 8, (i, q, a) => new THREE.ConeGeometry(0.018, v > 1 ? 0.13 : 0.09, 5).translate(0, 0.17, 0).rotateZ(a))), shine(v > 1 ? 'chrome' : 'gold'), (m, t, k) => { m.position.set(0, top, -0.06); m.rotation.z = t * (0.6 + k.rage * 2.4); });
    const sat = new THREE.OctahedronGeometry(0.035, 0); [0, 1, 2].slice(0, v > 1 ? 3 : 2).forEach((n) => part(sat, eyes, (m, t, k) => { const a = t * (1.4 + k.rage) + n * 2.1, R = 0.34 + k.wind * 0.12; m.position.set(Math.cos(a) * R, 0.42 + Math.sin(a * 1.7) * 0.08, Math.sin(a) * R * 0.6); m.rotation.set(t * 3, t * 2, 0); }));
  }
  if (v >= 2) {
    [-1, 1].forEach((s) => part(mergeParts(each(5, (i) => new THREE.ConeGeometry(0.016, 0.34 + i * 0.05, 5).translate(0, 0.17 + i * 0.025, 0).rotateZ(-s * (0.35 + i * 0.28)))), shine('oil'), (m, t, k) => { m.position.set(s * 0.1, 0.5, -0.08); m.rotation.z = -s * (Math.sin(t * (2.2 + k.rage * 4)) * 0.18 + k.wind * 0.35 - k.hit * 0.3); }));
    part(sph(K.eyes[3] * 1.25, 0, 0, 0, 12, 8), eyes, (m, t, k) => { m.position.set(0, ey2 + 0.075, ez2 + 0.005); m.scale.setScalar(1 + k.wind * 0.8); });
    part(new THREE.TorusGeometry(0.24, 0.008, 5, 40), shine('gold'), (m, t, k) => { m.position.set(0, top - 0.02, -0.1); m.rotation.y = Math.sin(t * 0.8) * 0.4; m.scale.setScalar(1 + 0.05 * Math.sin(t * 3) + k.wind * 0.25); });
    part(mergeParts(each(9, (i, q, a) => new THREE.OctahedronGeometry(0.03, 0).scale(1, 2.2, 1).translate(Math.cos(a) * 0.5, Math.sin(i * 1.7) * 0.05, Math.sin(a) * 0.5))), shine('chrome'), (m, t, k) => { m.position.set(0, 0.28, 0); m.rotation.y = t * (0.5 + k.rage * 2); m.scale.setScalar(1 - k.wind * 0.35 + k.strike * 0.5); });
  }
  return { man, K, eyes, body, look, hands, aura, extras, size: [1, 1.12, 1.3][v] || 1 };
}
/** Bewegt alle Teile. w = Tempo, seed = Versatz, joy = Freude 0 bis 1, frame = { open, ready } beim Portalrahmen, sonst null */
export function moveParts(parts, t, w, seed, joy, frame) {
  const open = frame?.open ?? 0; parts.forEach(({ mesh, move, mat, base }, n) => {
    const q = t * w + seed;
    if (move === 'spin') mesh.rotation.y = t * (0.35 + joy * 1.6) * (n % 2 ? -1 : 1); else if (move === 'turn' || move === 'back') mesh.rotation.z = 0;
    else if (move === 'breathe') mesh.scale.set(1 + 0.03 * Math.sin(q * 1.6), 1, 1 + 0.05 * Math.sin(q * 1.6)); else if (move === 'sway') mesh.rotation.y = Math.sin(q * 0.8) * 0.08; else if (move === 'float') mesh.position.y = Math.sin(q) * 0.012; else if (move === 'piston') mesh.position.y = Math.sin(q * 1.4) * 0.014;
    else if (move === 'heart') mat.color.copy(base).multiplyScalar(0.8 + 0.35 * Math.max(0, Math.sin(q * 2.4)) ** 3 + joy * 0.4); else if (move === 'blink') mat.color.copy(base).multiplyScalar(frame ? 0.25 + open * 0.75 + (frame.ready ? 0.5 * Math.max(0, Math.sin(t * 5)) : 0) : 0.6 + 0.4 * Math.sin(q * 3 + n));
  });
}

/** Baut Türen und Wächter in die Kirche. state(r) -> { open, known, ready } */
export function buildDoors(scene, state, { wallTex, front: mirrors, gleam }) {
  const uTime = { value: 0 }, tmp = v3(0, 0, 0), from = v3(0, 0, 0), { smoothstep, lerp, clamp, degToRad } = THREE.MathUtils;
  const gold = shine('gold'), steel = shine('steel'), slabGeo = mergeParts([at(new THREE.CylinderGeometry(0.46, 0.5, 0.045, 26).scale(1, 1, 0.75), 0, -H / 2 - 0.02, 0.1), at(new THREE.CylinderGeometry(0.37, 0.4, 0.03, 26).scale(1, 1, 0.75), 0, -H / 2 + 0.012, 0.1)]);
  const hitGeo = new THREE.BoxGeometry(1, 1.15, 0.7), none = new THREE.MeshBasicMaterial();
  // Signale, die beim Bezahlen zum Wächter fliegen
  const N = 18, coins = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffe27a, fog: false }), N), o = new THREE.Object3D(); coins.frustumCulled = false; coins.visible = false; scene.add(coins);
  /* Wand um eine Tür in den Farben ihres Raums: Verlauf vom Boden zum Giebel, Mosaikband, Leuchtbögen um die Tür, Glasrauten, daneben ein Spiegel im Spitzbogen */
  const ACCENT = byRoom({ 2: '#e88a6a', 3: '#7fe8d0', 4: '#d8486a', 5: '#ff8ac8', 6: '#ffd06a', 7: '#5ad8ff', 8: '#ff6a9a', 9: '#ffcf6a', 10: '#ffd08a', 11: '#2a6aff' }), neon = new Map(), tint = (c, k, to = '#05040e') => '#' + new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString();
  const addMesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); scene.add(m); return m; };
  const cube = new THREE.WebGLCubeRenderTarget(160), disc = new THREE.MeshBasicMaterial({ envMap: cube.texture, color: 0xe8eeff, side: THREE.DoubleSide, fog: false });
  function buildWall({ r, side, turned, far, wide }) {
    const color = ROOMS[r].color, other = ACCENT[r], TOP = 4.7, cx = side * (6 - wide / 2), zf = far.z + 0.06, gable = (w, h, peak) => { const s = new THREE.Shape(); [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + peak], [-w / 2, h]].forEach(([x, y], n) => s[n ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); };
    const look = graded(new THREE.MeshStandardMaterial({ ...wallTex, bumpScale: 3, roughness: 0.5, metalness: 0.2 }), 'y', [[FLOOR_Y, tint(color, 0.7, '#1a1040')], [FLOOR_Y + 1.1, tint(color, 0.3, '#3a1a6a')], [FLOOR_Y + 2.7, tint(color, 0.02)], [FLOOR_Y + 3.9, tint(other, 0.02)], [FLOOR_Y + 5.5, tint(other, 0.35, '#5a2a8a')]]);
    addMesh(mergeParts([turned(gable(2.4, TOP, 0.75).translate(0, 0, -0.37)), gable(wide, TOP - 0.5, 0.55).translate(cx, FLOOR_Y, far.z - 0.25)], 3.2), look);
    // Leuchtbögen um die Tür, Rauten in den Giebeln, Streifen an den Kanten
    const arcs = (w, h, d) => pipe(lancetPath(w, h).getPoints().slice(0, -1).map((p) => v3(p.x, p.y + 0.1, d)), 0.022, 44, false, 5), gem = (x, y, s) => new THREE.OctahedronGeometry(s, 0).scale(0.7, 1.2, 0.3).translate(x, y, 0);
    const bright = [turned(arcs(1.98, 3.25, -0.05)),  gem(cx, FLOOR_Y + 4.2, 0.15).translate(0, 0, zf)], second = [turned(arcs(2.2, 3.6, -0.05)), ...[-0.5, 0.5].map((x) => turned(gem(x, 4.35, 0.1).translate(0, 0, -0.05))), ...[-0.55, 0.55].map((x) => gem(cx + x, FLOOR_Y + 3.8, 0.09).translate(0, 0, zf))];
    // Mosaikband: kleine Platten in zwei Farben, unten und über dem Spiegel
    const tiles = (list, n, w, y, put) => { for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2 === 0) list.push(put(new THREE.BoxGeometry((w / n) * 0.82, 0.13, 0.03).translate((i + 0.5 - n / 2) * (w / n), y + k * 0.16, 0))); }, flat = (g) => g.translate(cx, FLOOR_Y, zf - 0.02), bent = (g) => turned(g.translate(0, 0, -0.06));
    tiles(bright, 12, wide * 0.92, 0.22, flat); tiles(second, 11, wide * 0.84, 0.22, flat); tiles(second, 10, wide * 0.8, 3.18, flat); tiles(bright, 4, 0.5, 0.3, (g) => bent(g.translate(side * 0.94, 0, 0))); tiles(second, 4, 0.5, 0.75, (g) => bent(g.translate(side * 0.94, 0, 0)));
    addMesh(mergeParts(bright), glow(tint(color, 0.12))); addMesh(mergeParts(second), glow(tint(other, 0.2)));
    // Spiegel im Spitzbogen mit Rahmen und Perlen
    const mirror = mirrors[(r - 2) >> 1], mw = Math.min(1.5, wide * 0.52), glass = addMesh(bboxUV(new THREE.ShapeGeometry(lancetPath(mw, 2.35))).translate(cx, FLOOR_Y + 0.68, zf), mirror.material({ value: 0 }, color, gleam)); mirror.own.push(glass); mirror.move(zf);
    rails.gold.push(pipe(lancetPath(mw + 0.12, 2.47).getPoints().slice(0, -1).map((p) => v3(p.x + cx, p.y + FLOOR_Y + 0.62, zf + 0.02)), 0.055, 50, true, 8)); for (let n = 0; n < 9; n++) { const p = lancetPath(mw + 0.34, 2.7).getPoints()[2 + n * 3]; if (p) rails.pearl.push(new THREE.SphereGeometry(0.06, 10, 7).translate(p.x + cx, p.y + FLOOR_Y + 0.55, zf)); }
    // gewölbter Spiegel im Giebel über der Tür, zeigt die ganze Kirche (ein Rundumbild, siehe shine360)
    addMesh(turned(new THREE.SphereGeometry(0.8, 28, 10, 0, Math.PI * 2, 0, 0.62).rotateX(Math.PI / 2).translate(0, 4.5, -0.7)), disc); rails.gold.push(turned(new THREE.TorusGeometry(0.5, 0.05, 8, 34).translate(0, 4.5, -0.04))); rails.pearl.push(...Array.from({ length: 14 }, (_, n) => turned(new THREE.SphereGeometry(n % 2 ? 0.045 : 0.065, 8, 6).translate(Math.cos((n / 14) * Math.PI * 2) * 0.62, 4.5 + Math.sin((n / 14) * Math.PI * 2) * 0.62, -0.04))));
    // Dach: Grat auf beiden Giebeln
    rails.chrome.push(turned(pipe([v3(-1.26, TOP, -0.1), v3(-0.6, TOP + 0.38, -0.1), v3(0, TOP + 0.8, -0.1)], 0.06, 10)), turned(pipe([v3(1.26, TOP, -0.1), v3(0.6, TOP + 0.38, -0.1), v3(0, TOP + 0.8, -0.1)], 0.06, 10)), pipe([v3(cx - wide / 2, FLOOR_Y + TOP - 0.5, zf), v3(cx, FLOOR_Y + TOP + 0.07, zf), v3(cx + wide / 2, FLOOR_Y + TOP - 0.5, zf)], 0.05, 16));
  }
  // Rückseite: Schauwand, gespiegelt zur Vorderseite, damit sie in den Gang schaut, wenn man sich umdreht (rueckseiten.js)
  const backs = []; addMesh.group = (g) => scene.add(g);
  function buildRear({ r, side, home, z, ry, wide }) {
    const color = ROOMS[r].color, other = ACCENT[r], DEPTH = 1.78, put = (o, a, x, y, zz) => (o.isObject3D ? (o.rotation.y = a, o.position.set(x, y, zz), o) : o.rotateY(a).translate(x, y, zz)), gable = (w, h, peak) => { const s = new THREE.Shape(); [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + peak], [-w / 2, h]].forEach(([x, y], n) => s[n ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); };
    const wall = graded(new THREE.MeshStandardMaterial({ ...wallTex, bumpScale: 3, roughness: 0.5, metalness: 0.2 }), 'y', [[FLOOR_Y, tint(other, 0.72, '#1a1040')], [FLOOR_Y + 1.4, tint(other, 0.35, '#3a1a6a')], [FLOOR_Y + 3.2, tint(color, 0.15, '#2a1a5a')], [FLOOR_Y + 5.5, tint(color, 0.02)]]);
    backs.push(...buildBack({ look: ROOMS[r].look, color: tint(color, 0.06), other: tint(other, 0.1), side, wide, gable, wall, rails, addMesh, uTime, back: (o) => put(o, Math.PI - ry, home.x, FLOOR_Y, z - DEPTH), flat: (o) => put(o, Math.PI, side * (6 - wide / 2), FLOOR_Y, z - DEPTH * 1.5) }));
  }
  const rails = { steel: [], oil: [], pearl: [], chrome: [], gold: [] };
  const list = ROOMS.map((R, r) => r).slice(2).map((r, i) => {
    const side = i % 2 ? 1 : -1, pair = i >> 1, z = PAIR_Z[pair], ry = -side * TURN, { g, pane, frame, leaves } = makePortal(r, uTime), { man, K, eyes, body, look, hands, aura } = makeKeeper(r, uTime), home = v3(side * DOOR_X, FLOOR_Y + 0.14 + (H / 2) * SIZE, z), front = home.clone().add(v3(Math.sin(ry) * 1.5, -0.1, Math.cos(ry) * 1.5)), hit = new THREE.Mesh(hitGeo, none); hit.visible = false; hit.position.z = 0.2;
    man.scale.setScalar(0.78);
    g.add(new THREE.Mesh(slabGeo, steel), man, hit);
    g.position.copy(home); g.rotation.y = ry; g.scale.setScalar(SIZE); scene.add(g);
    // Schrägwand hinter der Tür und gerades Stück bis zur Außenwand, dazu Gesims, Pfosten und Perlen am Durchgang
    const turned = (geo) => geo.rotateY(ry).translate(home.x, FLOOR_Y, z), c = Math.cos(ry), s = Math.sin(ry), point = (x, y, d) => v3(home.x + x * c + d * s, FLOOR_Y + y, z - x * s + d * c), far = point(side * 1.2, 0, -0.2), wide = 6 - Math.abs(far.x);
    buildWall({ r, side, turned, far, wide }); buildRear({ r, side, home, z, ry, wide });
    rails.steel.push(turned(new THREE.CylinderGeometry(0.2, 0.28, 0.4, 14).translate(-side * 1.24, 0.2, -0.2)));
    rails.oil.push(turned(new THREE.CylinderGeometry(0.11, 0.11, 4.7, 12).translate(-side * 1.24, 2.35, -0.2)), pipe([far.clone().setY(FLOOR_Y), far.clone().setY(FLOOR_Y + 2), far.clone().setY(FLOOR_Y + 4.1)], 0.1, 8));
    for (let k = 0; k < 9; k++) rails.pearl.push(turned(new THREE.SphereGeometry(k % 4 === 2 ? 0.17 : 0.13, 10, 7).translate(-side * 1.24, 0.55 + k * 0.42, 0)));
    rails.chrome.push(turned(new THREE.ConeGeometry(0.1, 0.9, 8).translate(-side * 1.24, 5.1, -0.2)));
    return { r, i, side, pair, z, front, ajar: -1, leaves, g, pane, man, K, frame, body, look, hands, aura, eyes, hit, home, joy: 0, seen: false, yaw: ry, tag: v3(side * (DOOR_X - 0.25), FLOOR_Y + 0.05, z + 1.1), aside: -1, anim: null, done: null, el: null };
  });
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), homeQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(v3(0, 0.3, 5.2), v3(0, 0, 0), v3(0, 1, 0)));
  Object.entries(rails).forEach(([n, l]) => scene.add(new THREE.Mesh(mergeParts(l), shine(n))));
  // Kamera vor Paar n (1 bis STOPS): mitten im Gang, beide Türen im Bild
  const stopAt = (n, aspect) => {
    if (n > STOPS) return { z: PAIR_Z[STOPS - 1] + 0.6, fov: aspect < 1 ? 46 + (1 - aspect) * 44 : 48 };      // hinter dem letzten Türpaar: vor dem Altar
    const fov = aspect < 1 ? 50 + (1 - aspect) * 50 : 50, half = Math.tan(degToRad(fov / 2)) * aspect; return { z: PAIR_Z[clamp(n, 1, STOPS) - 1] + clamp(2.95 / half, 5.2, 8.2), fov };
  };
  let lastH = 0, floor = 0;
  return {
    STOPS, LAST: STOPS + 1,                       // LAST = Station vor dem Altar
    /** Rundumbild für die runden Spiegel, einmal beim Start */
    shine360(renderer) { const eye = new THREE.CubeCamera(0.1, 60, cube); eye.position.set(0, 1.6, -1); scene.add(eye); const auto = renderer.autoClear; renderer.autoClear = true; eye.update(renderer, scene); renderer.autoClear = auto; scene.remove(eye); },
    pairOf: (r) => list.find((d) => d.r === r)?.pair ?? 0,
    /** Platz der Kamera direkt vor einer Tür */
    place: (r) => { const d = list.find((x) => x.r === r); return d && { pos: d.front, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, d.yaw, 0)) }; },
    /** Offene Portale zeigen ihren Raum. snap(r) -> Textur oder null, wird je Raum einmal gefragt: beim Start für alle offenen Türen (main.js), später gleich beim Aufschließen, die nächste Tür zuerst */
    reveal(s, snap) { const d = list.filter((q) => !q.seen && state(q.r).open).sort((a, b) => Math.abs(s - a.pair - 1) - Math.abs(s - b.pair - 1))[0]; if (!d) return false; d.seen = true; const tex = snap(d.r); if (tex) { d.pane.uniforms.uMap.value = tex; d.pane.uniforms.uHas.value = 1; } return true; },
    hits: list.map((d) => d.hit), roomOf: (mesh) => list.find((d) => d.hit === mesh).r,
    /** Blick in den Gang. s = 0: Päckchen, 1 bis STOPS: Wächterpaare */
    pose(s, aspect) {
      if (s < 0) { const k = smoothstep(-s, 0, 1); return { pos: v3(0, lerp(0.3, 0.5, k), lerp(5.2, aspect < 1 ? -0.4 : 2.4, k)), quat: q.copy(homeQuat).slerp(new THREE.Quaternion().setFromEuler(e.set(0.06, Math.PI - 0.001, 0)), k).clone(), fov: lerp(45, aspect < 1 ? 60 : 50, k) }; }      // Station -1: umdrehen zum großen Tor
      const n = Math.max(1, s), a = stopAt(Math.floor(n), aspect), b = stopAt(Math.ceil(n), aspect), f = n % 1, k = smoothstep(s, 0, 1);
      const up = smoothstep(s, STOPS, STOPS + 1);
      return { pos: v3(0, lerp(lerp(0.3, 0.05, k), 0.75, up), lerp(5.2, lerp(a.z, b.z, f), k)), quat: q.copy(homeQuat).slerp(new THREE.Quaternion().setFromEuler(e.set(lerp(-0.03, 0.2, up), 0, 0)), k).clone(), fov: lerp(45, lerp(a.fov, b.fov, f), k) };
    },
    /** Umgedreht: Station s zeigt die Rückseiten des Paars s - 2, so weit weg, dass beide ganz im Bild sind. Vor Station 3 steht man frei vor dem Tor */
    poseBack(s, aspect) {
      const { fov } = stopAt(1, aspect), half = Math.tan(degToRad(fov / 2)) * aspect, d = clamp(2.95 / half, 4.9, 6.7) + 2.6, at = (n) => (n >= 3 ? Math.max(PAIR_Z[Math.min(n, STOPS + 1) - 3] - d, ALTAR_FRONT) : n === 2 ? PAIR_Z[0] - 3.4 : stopAt(1, aspect).z), n = clamp(s, 1, STOPS + 1), f = n % 1;
      return { pos: v3(0, 0.12, lerp(at(Math.floor(n)), at(Math.ceil(n)), f)), fov: fov + (aspect < 1 ? 3 : 0) };
    },
    /** Bezahlt: Signale fliegen, Wächter schließt auf, danach done() */
    unlock(r, done) { const d = list.find((x) => x.r === r); d.anim = 0; d.done = done; },
    /** on = Beschriftung zeigen, s = Station, limit = Oberkante der Knöpfe in Bildpunkten */
    update(t, dt, on, camera, s, limit) {
      moveBacks(backs, t);
      const busy = list.find((d) => d.anim !== null), w = innerWidth, h = innerHeight; uTime.value = t;
      if (busy && (busy.anim += dt) > T.end) { const f = busy.done; busy.anim = busy.done = null; coins.visible = false; f?.(); }
      if (on) camera.updateMatrixWorld();
      list.forEach((d) => {
        d.g.visible = s < d.pair + 1.5;      // was schon hinter einem liegt, steht sonst groß im Bild
        const now = state(d.r), a = d.anim, out = d.side; if (a !== null && a < T.open) now.open = false;
        if (d.ajar < 0) d.ajar = now.open ? 1 : 0;                  // beim Start stehen offene Türen schon offen
        d.ajar += ((now.open ? 1 : 0) - d.ajar) * Math.min(1, dt * 3); d.leaves.open(d.ajar); d.leaves.light.color.set(ROOMS[d.r].color).multiplyScalar(now.ready ? 0.9 + 0.5 * Math.sin(t * 5) : now.known ? 0.75 : 0.18);
        // offen: Wächter steht innen neben der Tür, am Gang. zu: er steht davor. versiegelt: er dreht sich weg
        const want = now.open && (a === null || a > T.open + 0.25) ? 1 : 0; d.aside = d.aside < 0 ? want : d.aside + (want - d.aside) * Math.min(1, dt * 5);
        const back = a !== null ? smoothstep(a, T.pay, T.turn + 0.1) * (1 - smoothstep(a, T.open + 0.1, T.open + 0.6)) : now.known ? 0 : 0.8;
        const near = Math.max(0, 1 - Math.abs(s - d.pair - 1)), paying = a !== null && a < T.pay, lift = d.K.float || 0; d.joy += ((paying || (a !== null && a > T.open) ? 1 : now.ready ? 0.45 : 0.12) - d.joy) * Math.min(1, dt * 5);
        d.man.position.set(lerp(-0.1 * out, -0.4 * out, d.aside), -H / 2 + 0.03 + lift * (1 + 0.5 * Math.sin(t * 1.1 + d.i)) + Math.abs(Math.sin(t * (1.3 + d.joy * 2) + d.i)) * (0.01 + d.joy * 0.018) + (a !== null && a < T.pay ? Math.abs(Math.sin(a * 16)) * 0.03 : 0), lerp(0.32, 0.46, d.aside));
        d.man.rotation.y = back * Math.PI + Math.sin(t * 0.7 + d.i * 2) * 0.18 + d.aside * out * 0.3; d.eyes.color.set(ROOMS[d.r].color).multiplyScalar(Math.sin(t * 0.9 + d.i * 1.7) > 0.985 ? 0.05 : now.ready ? 1.3 : 1);
        // Körper: jeder Teil hat seine eigene Bewegung, schneller wenn der Wächter sich freut
        moveParts(d.body, t, 1 + d.joy * 2.2, d.i * 1.7, d.joy, null); moveParts(d.frame, t, 0.5 + d.ajar * 0.8, d.i * 1.7, d.joy, { open: d.ajar, ready: now.ready });
        d.look.position.set(Math.sin(t * 0.8 + d.i * 2.1) * 0.008, Math.sin(t * 0.63 + d.i) * 0.006, 0);
        // Hände: ruhen vor der Brust, winken wenn es reicht, fangen die Signale auf, weisen dann ins Portal
        d.hands.forEach((m, n) => { const sd = n ? 1 : -1, wave = now.ready && a === null && n === (out > 0 ? 0 : 1) ? 1 : 0, give = d.aside * (n === (out > 0 ? 1 : 0) ? 1 : 0); m.position.set(sd * (0.15 + 0.02 * Math.sin(t * 1.2 + n)) + (paying ? sd * -0.05 : 0) + give * out * 0.14 + wave * sd * 0.05, lerp(0.42 + 0.02 * Math.sin(t * 1.5 + n * 2 + d.i), 0.6, paying ? 1 : wave) + wave * Math.sin(t * 8) * 0.05 + give * 0.1, 0.17 + (paying ? 0.09 : 0)); });
        d.aura.material.opacity = 0.05 + near * 0.06 + d.joy * 0.16;
        if (a !== null) {
          coins.visible = a < T.pay + 0.15; from.set(0, 1.2, -1.6).applyMatrix4(camera.matrixWorld);
          for (let n = 0; n < N; n++) { const c = smoothstep(a, n * 0.03, n * 0.03 + 0.45); o.position.set(lerp(from.x + Math.sin(n * 2.4) * 0.5, d.front.x, c), lerp(from.y + Math.cos(n * 1.7) * 0.2, d.home.y + 0.25, c) + Math.sin(c * Math.PI) * 0.4, lerp(from.z, d.home.z, c)); o.rotation.set(t * 5 + n, t * 4, 0); o.scale.setScalar(c >= 1 || c <= 0 ? 0.001 : 1); o.updateMatrix(); coins.setMatrixAt(n, o.matrix); } coins.instanceMatrix.needsUpdate = true;
        }
        // Schild: nur beim nächsten Paar sichtbar, bleibt im Bild und über den Knöpfen
        d.el ||= document.querySelector(`.door[data-room="${d.r}"]`); if (!d.el) return;
        const show = on ? Math.max(0, 1 - Math.abs(s - d.pair - 1) * 2.4) : 0; d.el.style.opacity = show.toFixed(2); d.el.style.visibility = show > 0.05 ? 'visible' : 'hidden'; if (show <= 0.05) return;
        if (d.text !== d.el.textContent || lastH !== w + h) { d.text = d.el.textContent; d.wide = d.el.offsetWidth; d.tall = d.el.offsetHeight; }
        tmp.copy(d.tag).project(camera); const room = d.wide / 2 + 28;
        d.el.style.transform = `translate(${clamp((tmp.x + 1) / 2 * w, room, w - room).toFixed(1)}px,${Math.min((1 - tmp.y) / 2 * h, limit - d.tall - 8).toFixed(1)}px) translateX(-50%)`;
      });
      lastH = w + h;
    },
  };
}
