// Kleine 3D-Bilder in den Fenstern der Hand und des Tors, wie die drehenden Symbole auf einer PS2-Speicherkarte:
// grob aufgelöst, hart vergrößert, wiegen sich langsam hin und her. Ein eigener kleiner Renderer, der nur läuft, solange das Fenster offen ist.
import * as THREE from '../raum/three-raum.js';
import { glowPoints, lancetPath, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { makeEyeHand } from './hand.js';
import { makeKeeper, moveParts } from './tueren.js';
import { ROOMS } from './daten.js';
import { irisMaterial, kaleidoscope } from '../raum/muster.js';
import { buildOrchid } from '../raum/orchidee.js';

/* ============ HIER STELLST DU DIE BILDER EIN ============ */
const LOOK = { px: 132, sway: 0.55, speed: 0.6 };          // Auflösung in Bildpunkten, wie weit und wie schnell es sich dreht
/* ======================================================== */
let renderer = null, running = null;
const { lerp, smoothstep } = THREE.MathUtils;
function backdrop(scene, color) {
  // PS2-Hintergrund: Kugel mit Farbverlauf und feinen Bändern, davor ein Strahlenkranz
  const sky = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; uniform vec3 uCol; varying vec3 vP; void main(){ vec3 n = normalize(vP); float b = .5 + .5 * sin(n.y * 40. - uT * 1.5), v = smoothstep(-.6, .9, n.y); vec3 c = mix(vec3(.01, .01, .05), uCol * .55, v) + uCol * b * .06 * v; gl_FragColor = vec4(c, 1.);\n #include <colorspace_fragment>\n }' }));
  scene.add(sky);
  // wie in den Räumen: Kaleidoskop dreht sich hinter dem Bild, davor ein Kranz aus Spitzbögen
  const kal = new THREE.Mesh(new THREE.CircleGeometry(2.3, 48), new THREE.MeshBasicMaterial({ map: kaleidoscope(160, [[0, '#0a0620'], [0.3, '#' + new THREE.Color(color).multiplyScalar(0.35).getHexString()], [0.6, color], [0.85, '#ffffff'], [1, '#ffffff']], color.length * 1.3), color: 0xa0a0b4 })); kal.position.z = -1.8; scene.add(kal);
  const petals = new THREE.Mesh(mergeParts(Array.from({ length: 14 }, (_, i) => pipe(lancetPath(0.36, 0.6).getPoints().slice(0, -1).map((p) => v3(p.x, p.y + 1.25, 0)), 0.02, 36, true, 5).rotateZ((i / 14) * Math.PI * 2))), shine('chrome')); petals.position.z = -1.5; scene.add(petals);
  const rays = new THREE.Mesh(mergeParts(Array.from({ length: 16 }, (_, i) => new THREE.PlaneGeometry(0.05, 3.2).translate(0, 1.6, 0).rotateZ((i / 16) * Math.PI * 2))), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
  rays.position.z = -1.6; scene.add(rays);
  scene.add(new THREE.HemisphereLight(0xe8ecff, 0x2a1a40, 1.4)); const key = new THREE.PointLight(color, 18, 12, 1.4); key.position.set(1.6, 2.2, 3); scene.add(key);
  return { sky, rays, kal, petals };
}
/** Hand mit Auge, open = 0 Faust bis 1 offen */
function handScene(open) {
  const scene = new THREE.Scene(), b = backdrop(scene, '#ffcf5a'), uT = { value: 0 }, hand = makeEyeHand(irisMaterial(uT, { value: 0.003 }, { value: 0.3 }, 7)), root = new THREE.Group(); root.add(hand.arm); scene.add(root);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 6, 40), shine('gold')); ring.position.set(0, 0.05, -0.6); scene.add(ring);
  hand.arm.scale.setScalar(1.6); hand.arm.position.y = 0.15;
  return { scene, cam: [0, 0.2, 4.2], update(t) { uT.value = t; b.sky.material.uniforms.uT.value = t; b.rays.rotation.z = t * 0.12; b.kal.rotation.z = -t * 0.1; b.petals.rotation.z = t * 0.15; root.rotation.y = Math.sin(t * LOOK.speed) * LOOK.sway; root.position.y = Math.sin(t * 1.3) * 0.04; const o = open < 0.25 ? 0.1 + 0.12 * Math.max(0, Math.sin(t * 0.9)) : open; hand.curl(1 - o, (i) => Math.sin(t * 1.6 + i) * 0.05 * o); hand.look(t, 1 - smoothstep(o, 0.2, 0.5)); ring.rotation.z = t * 0.3; } };
}
/** Tor mit drei Siegeln. goals = Anteile 0 bis 1 der drei Bedingungen */
function gateScene(goals) {
  const scene = new THREE.Scene(), b = backdrop(scene, '#ff8ac8'), gate = buildOrchid({ frame: false }); scene.add(gate.group); gate.setGoals(goals);
  gate.group.scale.setScalar(0.4); gate.group.position.y = -1.25;
  return { scene, cam: [0, 0.15, 3.9], update(t) { b.sky.material.uniforms.uT.value = t; b.rays.rotation.z = -t * 0.1; b.kal.rotation.z = t * 0.1; b.petals.rotation.z = -t * 0.15; gate.group.rotation.y = Math.sin(t * LOOK.speed) * LOOK.sway * 0.6; gate.update(t); } };
}
/** Ein Boss: Raum r, Gestalt v. known = schon besiegt, sonst nur ein schwarzer Umriss */
function bossScene([r, v, known], still = false) {
  const color = ROOMS[r].color, scene = new THREE.Scene(), b = known && !still ? backdrop(scene, color) : null, uT = { value: 2 }, k = makeKeeper(r, uT, v), man = k.man; scene.add(man);
  if (!b) { scene.background = new THREE.Color(color).multiplyScalar(known ? 0.3 : 0.22); scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a60, 2)); }
  if (!known) { scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#05030c', side: THREE.DoubleSide }); k.aura.visible = false; }
  const calm = { rage: 0, wind: 0, strike: 0, hit: 0 }, s = [3, 2.7, 2.3][v]; man.scale.setScalar(s); man.position.y = -0.46 * s - (k.K.float || 0);
  return { scene, cam: [0, 0.1, 4.2], update(t) { uT.value = t; if (b) { b.sky.material.uniforms.uT.value = t; b.rays.rotation.z = t * 0.1; b.kal.rotation.z = -t * 0.1; b.petals.rotation.z = t * 0.15; } man.rotation.y = still ? 0.25 : Math.sin(t * LOOK.speed) * 0.7; moveParts(k.body, t, 1.2, r, 0.5, null); k.extras.forEach((e) => e.fn(e.m, t, calm)); k.hands.forEach((m, n) => m.position.set((n ? 1 : -1) * 0.25, 0.5 + Math.sin(t * 2 + n * 2) * 0.05, 0.16)); } };
}
const thumbs = new Map();
/** Kleines Standbild eines Bosses für die Galerie, wird einmal gezeichnet und gemerkt */
export function bossThumb(r, v, known) {
  const key = [r, v, known].join(); if (thumbs.has(key)) return thumbs.get(key); if (!ready()) return null;
  const S = bossScene([r, v, known], true), cam = new THREE.PerspectiveCamera(38, 1, 0.1, 40), c = document.createElement('canvas'); cam.position.set(...S.cam); cam.lookAt(0, 0, 0); c.width = c.height = LOOK.px;
  S.update(2); renderer.render(S.scene, cam); c.getContext('2d').drawImage(renderer.domElement, 0, 0); S.scene.traverse((m) => m.geometry?.dispose()); thumbs.set(key, c); return c;
}
function ready() {
  try { renderer ||= new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' }); } catch { return false; }
  renderer.setPixelRatio(1); renderer.setSize(LOOK.px, LOOK.px, false); renderer.outputColorSpace = THREE.SRGBColorSpace; return true;
}
/** Setzt das Bild in el. kind = 'hand' | 'gate' | 'boss', value = Öffnung der Hand oder Liste der Bedingungen. Ergebnis: false, wenn kein WebGL */
export function mountEmblem(el, kind, value) {
  if (!ready()) return false;
  const S = kind === 'hand' ? handScene(value) : kind === 'boss' ? bossScene(value) : gateScene(value), cam = new THREE.PerspectiveCamera(38, 1, 0.1, 40); cam.position.set(...S.cam); cam.lookAt(0, 0, 0);
  const view = document.createElement('canvas'); view.width = view.height = LOOK.px; view.className = 'emblem3d'; el.replaceChildren(view); const g2 = view.getContext('2d');
  const id = Symbol(); running = id; const t0 = performance.now();
  const frame = () => { if (running !== id || !view.isConnected) { if (running === id) running = null; return; } S.update((performance.now() - t0) / 1000 + 2); renderer.render(S.scene, cam); g2.drawImage(renderer.domElement, 0, 0); requestAnimationFrame(frame); };
  frame(); return true;
}
