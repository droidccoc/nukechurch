// Die Kirche von außen für den Startbildschirm: Giebel mit Fensterrad und Auge, zwei Türme, Strebebögen und ein Tor, das mit dem Fortschritt aufgeht.
// Der Schriftzug hängt als eiserner Bogen zwischen den Türmen, seine Buchstaben gehen nacheinander an. Auch die Fenster werden von unten nach oben hell.
// Maße in Metern, der Boden liegt bei 0, die Vorderseite zeigt nach +z.
import * as THREE from '../raum/three-raum.js';
import { at, bboxUV, glowPoints, graded, jewel, lancetPath, mergeParts, panelTextures, pipe, roundPath, shine, v3 } from '../raum/formen.js';
import { CanvasTexture as LiveTexture } from 'three';
import { kaleidoscope, veil } from '../raum/muster.js';
import { makeLeaves, paneMaterial } from './tueren.js';

export const GATE = { w: 1.15, h: 1.75 };            // lichte Breite und Höhe des Portals
const WALLS = [[-1.3, '#16123e'], [-0.85, '#332c86'], [-0.2, '#4a5ab8'], [0.35, '#7a62c8'], [1, '#e8a0b0']];      // Höhe im Bild: Boden bei -1,24, Giebelspitze am Handy bei etwa 1
/** sign = Canvas mit dem Schriftzug */
export function buildFacade(uTime, sign) {
  const g = new THREE.Group(), walls = [], steel = [], chrome = [], oil = [], pearl = [], gold = [], panes = [];
  const arch = (w, h, r, x, y, z, seg = 40) => pipe(lancetPath(w, h).getPoints().slice(0, -1).map((q) => v3(q.x + x, q.y + y, z)), r, seg, false, 8);
  const shape = (pts, ...holes) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(...holes); return s; };
  // Giebelwand mit Öffnungen für Portal und Fensterrad
  const eye = v3(0, 2.72, 0), front = shape([[-1.25, 0], [1.25, 0], [1.25, 2.7], [0, 4.35], [-1.25, 2.7]], lancetPath(GATE.w, GATE.h, THREE.Path), roundPath(0.62, eye.y, THREE.Path));
  walls.push(new THREE.ExtrudeGeometry(front, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.3)); chrome.push(pipe([v3(-1.36, 2.6, 0.04), v3(-0.6, 3.6, 0.06), v3(0, 4.45, 0.08)], 0.06, 24), pipe([v3(1.36, 2.6, 0.04), v3(0.6, 3.6, 0.06), v3(0, 4.45, 0.08)], 0.06, 24));
  // Portal: vier Bögen ineinander, jeder weiter vorn
  [['oil', 0.1, 0.075], ['chrome', 0.3, 0.05], ['gold', 0.46, 0.035], ['steel', 0.62, 0.075]].forEach(([m, d, r], i) => ({ oil, chrome, gold, steel })[m].push(arch(GATE.w + d, GATE.h + d * 0.8, r, 0, 0, 0.02 + i * 0.09)));
  steel.push(...[0, 1, 2].map((i) => at(new THREE.BoxGeometry(1.9 + i * 0.45, 0.09, 0.4), 0, -0.05 - i * 0.09, 0.35 + i * 0.28)));
  const door = paneMaterial('#ffb0a0', 2.2, uTime, 4), leaves = makeLeaves(GATE.w, GATE.h, 'gate', '#ffd08a', 0.05); door.uniforms.uDoor.value = 1; leaves.g.position.z = -0.07; g.add(leaves.g);
  const leaf = new THREE.Mesh(bboxUV(new THREE.ShapeGeometry(lancetPath(GATE.w, GATE.h))), door); leaf.position.z = -0.12; g.add(leaf);
  // Schriftzug als Bogen: biegt sich nach oben und nach vorn, oben und unten eine Eisenstange, Ketten zu Giebel und Türmen
  const SW = 4.3, SH = (SW * sign.height) / sign.width, SY = 4.72, bend = (x) => { const k = 1 - (x / (SW / 2)) ** 2; return [k * 0.34, 0.42 + k * 0.22]; }, plate = new THREE.PlaneGeometry(SW, SH, 48, 1), pp = plate.attributes.position; for (let i = 0; i < pp.count; i++) { const [y, z] = bend(pp.getX(i)); pp.setXYZ(i, pp.getX(i), pp.getY(i) + SY + y, z); }
  const signTex = new LiveTexture(sign); signTex.colorSpace = THREE.SRGBColorSpace; const lampen = { uMap: { value: signTex }, uP: { value: 0 }, uT: uTime };
  g.add(new THREE.Mesh(plate, new THREE.ShaderMaterial({ uniforms: lampen, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uMap; uniform float uP, uT; varying vec2 vUv; void main(){ vec4 c = texture2D(uMap, vUv); if (c.a < .4) discard; float n = floor(vUv.x * 10.), on = smoothstep(n / 10., n / 10. + .06, uP * 1.02), start = 1. - smoothstep(0., .07, uP * 1.02 - n / 10. - .02), flick = 1. - start * on * step(.5, fract(sin(floor(uT * 24.) + n) * 43.7)) * .7;
      float face = smoothstep(.12, .42, max(c.b, c.g)); vec3 warm = mix(vec3(1., .5, .75), vec3(1., .95, .75), vUv.y); gl_FragColor = vec4(c.rgb * (.5 + .5 * on) + warm * face * on * flick * .85, 1.);
      #include <colorspace_fragment>
    }` })));
  [-0.56, 0.56].forEach((k) => steel.push(pipe(Array.from({ length: 13 }, (_, i) => { const x = (i / 12 - 0.5) * (SW + 0.12), [y, z] = bend(x); return v3(x, SY + y + SH * k, z - 0.03); }), 0.032, 50)));
  [-1, 1].forEach((s) => { steel.push(pipe([v3(s * 1.72, SY + 0.2, 0.2), v3(s * 1.95, SY + 0.02, 0.36), v3(s * 2.1, SY - 0.02, 0.42)], 0.035, 12)); for (let i = 0; i < 5; i++) chrome.push(new THREE.TorusGeometry(0.035, 0.01, 5, 10).rotateY(i % 2 ? 1.57 : 0).translate(s * 0.62, SY + 0.02 - SH * 0.5 - i * 0.055 + 0.28, 0.5 - i * 0.08)); });
  // Strahlenkranz hinter der Kirche und Lichtweg vom Tor nach vorn
  const aura = new THREE.Mesh(new THREE.CircleGeometry(3.5, 48), new THREE.MeshBasicMaterial({ map: kaleidoscope(200, [[0, '#ffd08a'], [0.25, '#ff6ab0'], [0.5, '#5a3ad0'], [0.75, '#1a1250'], [1, '#05040e']], 6.4), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); aura.position.set(0, 3.1, -1.4); g.add(aura);
  const way = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 4.4).rotateX(-Math.PI / 2).translate(0, -0.26, 3), new THREE.ShaderMaterial({ uniforms: lampen, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.x *= 1. + (1. - uv.y) * 1.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform float uP; varying vec2 vUv; void main(){ float a = smoothstep(0., .35, vUv.x) * smoothstep(1., .65, vUv.x) * vUv.y * uP; gl_FragColor = vec4(vec3(1., .7, .55) * a * .75, 1.); }' })); g.add(way);
  // Fensterrad mit Auge
  const wheel = new THREE.Mesh(mergeParts(Array.from({ length: 12 }, (_, i) => pipe(lancetPath(0.27, 0.44).getPoints().slice(0, -1).map((q) => v3(q.x, q.y + 0.3, 0)), 0.02, 18, true, 6).rotateZ((i / 12) * Math.PI * 2))), shine('chrome')); wheel.position.copy(eye).setZ(0.06); g.add(wheel);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.64, 36), new THREE.MeshBasicMaterial({ map: veil(120, 120, [[0, '#1a1050'], [0.3, '#5a3ad0'], [0.55, '#ff6ab0'], [0.8, '#ffd08a'], [1, '#ffffff']], 5.1) })); glass.position.copy(eye).setZ(-0.1); g.add(glass);
  steel.push(new THREE.TorusGeometry(0.7, 0.06, 8, 44).translate(0, eye.y, 0.04)); pearl.push(...Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return at(new THREE.SphereGeometry(0.045 + (i % 2) * 0.02, 10, 7), Math.cos(a) * 0.8, eye.y + Math.sin(a) * 0.8, 0.06); }));
  const gem = jewel(0.21); gem.position.copy(eye).setZ(0.22); g.add(gem);
  // Türme: achteckiger Schaft, Fenster, Spitze mit Dornen und Heiligenschein
  const halos = [-1, 1].map((s) => {
    const x = s * 1.72, shaft = (r0, r1, h, y) => new THREE.CylinderGeometry(r1, r0, h, 8).rotateY(Math.PI / 8).translate(x, y + h / 2, -0.1);
    walls.push(shaft(0.5, 0.46, 3.3, 0), shaft(0.42, 0.38, 0.9, 3.3)); steel.push(...[0.06, 1.55, 3.3, 4.2].map((y, i) => new THREE.TorusGeometry([0.52, 0.5, 0.48, 0.41][i], 0.05, 7, 24).rotateX(Math.PI / 2).translate(x, y, -0.1)));
    chrome.push(new THREE.ConeGeometry(0.4, 1.9, 8).rotateY(Math.PI / 8).translate(x, 5.15, -0.1), at(new THREE.SphereGeometry(0.07, 12, 8), x, 6.12, -0.1)); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; chrome.push(new THREE.ConeGeometry(0.05, 0.55, 8).translate(x + Math.cos(a) * 0.38, 4.45, -0.1 + Math.sin(a) * 0.38)); }
    [[0.34, 1.0, 0.35], [0.34, 1.0, 1.85], [0.24, 0.6, 3.45]].forEach(([w, h, y], i) => { const z = 0.36 - i * 0.02; (panes[i] ||= []).push(bboxUV(new THREE.ShapeGeometry(lancetPath(w, h))).translate(x, y, z)); oil.push(arch(w + 0.05, h + 0.05, 0.03, x, y - 0.02, z + 0.01, 24)); });
    for (let i = 0; i < 9; i++) pearl.push(at(new THREE.SphereGeometry(i % 4 === 2 ? 0.1 : 0.075, 10, 7), s * 1.18, 0.2 + i * 0.27, 0.12));
    // Strebebögen wie Rippen nach außen
    for (let i = 0; i < 3; i++) (i % 2 ? steel : pearl).push(pipe([v3(x + s * 0.4, 3 - i * 0.62, -0.2), v3(x + s * 0.95, 2.95 - i * 0.62, -0.1), v3(x + s * (1.3 + i * 0.08), 2 - i * 0.5, 0), v3(x + s * (1.22 + i * 0.16), 0, 0.1)], 0.06 - i * 0.008, 28));
    const h = new THREE.Mesh(mergeParts([new THREE.TorusGeometry(0.3, 0.025, 7, 32), ...Array.from({ length: 10 }, (_, i) => new THREE.ConeGeometry(0.022, 0.16, 6).translate(0, 0.39, 0).rotateZ((i / 10) * Math.PI * 2))]), shine('gold')); h.position.set(x, 6.12, -0.1); g.add(h); return h;
  });
  // Dachreiter in der Mitte
  chrome.push(new THREE.ConeGeometry(0.1, 1.7, 8).translate(0, 5.25, 0)); const crown = new THREE.Mesh(mergeParts([new THREE.TorusGeometry(0.34, 0.03, 7, 36), new THREE.TorusGeometry(0.24, 0.016, 6, 30)]), shine('gold')); crown.position.set(0, 5.62, 0); g.add(crown);
  const winTex = veil(60, 120, [[0, '#7a3a20'], [0.4, '#ff9a5a'], [0.7, '#ffd08a'], [1, '#fff6d0']], 8.4), lit = panes.map((list) => { const m = new THREE.MeshBasicMaterial({ map: winTex }); g.add(new THREE.Mesh(mergeParts(list), m)); return m; });
  g.add(new THREE.Mesh(mergeParts(walls, 1.5), graded(new THREE.MeshStandardMaterial({ ...panelTextures({ tones: ['#b8bace', '#8e90aa', '#dcdfea', '#70708a', '#4a4860'] }), bumpScale: 2, roughness: 0.55, metalness: 0.2, flatShading: true }), 'y', WALLS)));
  Object.entries({ steel, chrome, oil, pearl, gold }).forEach(([n, list]) => g.add(new THREE.Mesh(mergeParts(list), shine(n))));
  const beam = glowPoints(g, [v3(0, 0.9, 0.25)], '#d8c0ff', 3.4, 0);
  g.add(new THREE.HemisphereLight(0xd8dcff, 0x4a2a6a, 1.5)); const lamp = new THREE.PointLight(0xffc0e0, 6, 7, 1.5); lamp.position.set(0, 1, 1.6); g.add(lamp); const moon = new THREE.DirectionalLight(0xbfe0ff, 1.6); moon.position.set(-3, 6, 5); g.add(moon);
  return {
    g, door,
    update(t, p) { leaves.open(THREE.MathUtils.smoothstep(p, 0.35, 1)); lampen.uP.value = p; lit.forEach((m, i) => m.color.setScalar(0.12 + 1.1 * THREE.MathUtils.smoothstep(p, i * 0.25, i * 0.25 + 0.2))); aura.rotation.z = -t * 0.04; aura.material.opacity = 0.08 + p * 0.3; glass.material.color.setScalar(0.45 + p * 0.6); glass.rotation.z = t * 0.05; wheel.rotation.z = t * 0.12; gem.rotation.y = Math.sin(t * 0.6) * 0.3; gem.userData.look?.(t); halos.forEach((h, i) => { h.rotation.z = t * (i ? -0.5 : 0.5); h.position.y = 6.12 + Math.sin(t * 1.3 + i * 2) * 0.04; }); crown.rotation.y = t * 0.7; lamp.intensity = 4 + p * 16; beam.material.opacity = 0.05 + p * 0.2; },
  };
}
