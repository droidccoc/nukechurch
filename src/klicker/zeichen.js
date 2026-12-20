// Zwei Zeichen, die in den Räumen auftauchen und die man antippen kann: ein Atom (Signale, Weihrauch, selten ein Objekt) und ein Kreuz (ein Segen).
// Beide wachsen mit einem Ruck aus dem Nichts, schweben eine Weile und verblassen. Angetippt zerspringen sie.
import * as THREE from '../raum/three-raum.js';
import { glowPoints, mergeParts, shine, v3 } from '../raum/formen.js';

/* ============ HIER STELLST DU DIE ZEICHEN EIN ============ */
const SIGN = { atom: 12, cross: 8, pop: 0.7, fade: 0.8, size: 0.92 };      // Sekunden, die sie bleiben, Sekunden zum Auftauchen und Verblassen, Größe in Metern
/* ========================================================= */
const { clamp, smoothstep } = THREE.MathUtils, TAU = Math.PI * 2;
const basic = (color) => new THREE.MeshBasicMaterial({ color, fog: false });
/** Kern aus Kugeln, drei Bahnen in Chrom und Gold, auf jeder läuft ein leuchtendes Elektron */
function buildAtom() {
  const g = new THREE.Group(), balls = [[0, 0, 0], [0.1, 0.05, 0.04], [-0.09, 0.06, -0.03], [0.02, -0.1, 0.05], [-0.04, 0.02, 0.1], [0.05, 0.02, -0.1], [-0.03, 0.11, 0.03], [0.01, -0.04, -0.06]].map(([x, y, z]) => new THREE.SphereGeometry(0.075, 14, 10).translate(x, y, z));
  const core = new THREE.Group(); core.add(new THREE.Mesh(mergeParts(balls.filter((_, i) => i % 2 === 0)), basic('#ff9a3a')), new THREE.Mesh(mergeParts(balls.filter((_, i) => i % 2)), shine('gold'))); g.add(core);
  const runs = [0, 1, 2].map((i) => { const orbit = new THREE.Group(), track = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.016, 8, 56).scale(1, 0.4, 1), shine(i === 1 ? 'gold' : 'chrome')), e = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 8), basic('#c8ff5a')); orbit.rotation.z = (i / 3) * Math.PI; orbit.add(track, e); g.add(orbit); return e; });
  const glow = glowPoints(g, [v3(0, 0, 0)], '#ffb04a', 1.8, 0.5);
  return { g, glow, move(t) { core.rotation.set(t * 0.9, t * 1.3, 0); g.rotation.set(Math.sin(t * 0.8) * 0.22, Math.sin(t * 0.6) * 0.5, t * 0.15); runs.forEach((e, i) => { const a = t * (3.1 + i * 0.4) + i * 2.1; e.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.16, 0); }); } };
}
/** Kreuz aus Perlmutt mit Goldrand, Kleeblatt-Enden, einem Stein in der Mitte und einem Strahlenkranz */
function buildCross() {
  const g = new THREE.Group(), body = new THREE.Group(), w = 0.065, up = 0.38, down = 0.52, arm = 0.29, s = new THREE.Shape();
  [[-w, -down], [w, -down], [w, -w], [arm, -w], [arm, w], [w, w], [w, up], [-w, up], [-w, w], [-arm, w], [-arm, -w], [-w, -w]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath();
  const bevel = { bevelEnabled: true, bevelSegments: 2, bevelThickness: 0.02, bevelSize: 0.016 };
  body.add(new THREE.Mesh(mergeParts([new THREE.ExtrudeGeometry(s, { depth: 0.06, ...bevel }).translate(0, 0, -0.03)]), shine('pearl')));
  const ends = [[0, up], [0, -down], [arm, 0], [-arm, 0]], gold = [new THREE.TorusGeometry(0.21, 0.02, 8, 40), new THREE.TorusGeometry(0.085, 0.016, 7, 26).translate(0, 0, 0.055)];
  ends.forEach(([x, y]) => { const a = Math.atan2(y, x); [-1, 0, 1].forEach((k) => gold.push(new THREE.SphereGeometry(0.05, 10, 8).translate(x + Math.cos(a + k * 1.35) * 0.055, y + Math.sin(a + k * 1.35) * 0.055, 0))); });
  body.add(new THREE.Mesh(mergeParts(gold), shine('gold')));
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), basic('#ff5a8a')); gem.position.z = 0.075; body.add(gem); g.add(body);
  const rays = new THREE.Mesh(mergeParts(Array.from({ length: 16 }, (_, i) => new THREE.ConeGeometry(0.013, i % 2 ? 0.16 : 0.26, 4).translate(0, i % 2 ? 0.37 : 0.42, 0).rotateZ((i / 16) * TAU))), basic('#ffe9a0')); rays.position.z = -0.06; g.add(rays);
  const glow = glowPoints(g, [v3(0, 0, -0.05)], '#ffe0a0', 2, 0.45);
  return { g, glow, move(t) { body.rotation.y = Math.sin(t * 0.9) * 0.7; gem.rotation.y = t * 2; rays.rotation.z = t * 0.25; rays.scale.setScalar(1 + Math.sin(t * 3) * 0.05); } };
}
function sign(make, stay) {
  const root = new THREE.Group(), { g, glow, move } = make(), hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), basic('#ffffff')), at = v3(0, 0, 0); hit.visible = false; root.visible = false; root.add(g, hit); let T = 0;
  return {
    root, hit, get out() { return root.visible && T > 0.25; }, get place() { return root.position; },
    show(x, y, z) { at.set(x, y, z); root.position.copy(at); T = 0; root.visible = true; root.scale.setScalar(0.001); root.updateMatrixWorld(true); },
    hide() { root.visible = false; },
    update(t, dt) {
      if (!root.visible) return; T += dt; if (T > stay) { root.visible = false; return; }
      const k = clamp(T / SIGN.pop, 0, 1), pop = k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 9), end = 1 - smoothstep(T, stay - SIGN.fade, stay);
      root.position.y = at.y + Math.sin(t * 1.7) * 0.05; root.scale.setScalar(Math.max(0.001, SIGN.size * pop * end)); move(t); glow.material.opacity = (0.3 + 0.12 * Math.sin(t * 4)) * end;
    },
  };
}
export const makeSigns = () => ({ atom: sign(buildAtom, SIGN.atom), cross: sign(buildCross, SIGN.cross) });
