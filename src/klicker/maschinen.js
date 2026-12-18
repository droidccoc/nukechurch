// Die Maschinen als kleine abstrakte Skulpturen: schwarze Kugeln, Perlenringe, Spitzbögen, Fader, Chromdornen, Satin, Tropfen.
// Jede steht einmal im Raum und entwickelt sich weiter, je mehr Stück man davon hat. Nachbarn sind verbunden und geben sich Schübe weiter.
import * as THREE from '../raum/three-raum.js';
import { at, coil, lancetPath, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { kaleidoscope } from '../raum/muster.js';
import { byRoom, inRoom } from './daten.js';
import { YC } from './raeume.js';

const { clamp } = THREE.MathUtils;
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const orb = (r, x = 0, y = 0, z = 0) => at(new THREE.SphereGeometry(r, 18, 12), x, y, z);
const beads = (R, n, r, y = 0, flat = false) => mergeParts(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return orb(r, Math.cos(a) * R, flat ? y : y + Math.sin(a) * R, flat ? Math.sin(a) * R : 0); }));
const thorn = (r, h, y = 0) => at(new THREE.ConeGeometry(r, h, 12), 0, y + h / 2, 0);
const star = (n, r0, L, r, y) => mergeParts(Array.from({ length: n }, (_, i) => new THREE.ConeGeometry(r, L, 10).translate(0, r0 + L / 2, 0).rotateZ((i / n) * Math.PI * 2).translate(0, y, 0)));
const robe = (r, h) => new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector2((0.35 + 0.65 * (1 - t) ** 1.7) * r * Math.min(1, (1 - t) * 8 + 0.05), t * h); }), 10);
const arch = (w, h, t, z = 0) => { const p = lancetPath(w, h).getPoints().map((q) => v3(q.x, q.y, z)); return pipe(p.slice(0, -1), t, 40, false, 6); };
const ring = (R, r, y, flat) => { const g = new THREE.TorusGeometry(R, r, 8, 28); if (flat) g.rotateX(Math.PI / 2); return g.translate(0, y, 0); };

const tear = (r, y, x = 0) => { const g = new THREE.SphereGeometry(r, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i) / r; if (q > 0) p.setXYZ(i, p.getX(i) * (1 - q * 0.75), p.getY(i) * (1 + q * 0.9), p.getZ(i) * (1 - q * 0.75)); } g.computeVertexNormals(); return g.translate(x, y, 0); };   // Tropfen

// size = Größe, parts = [Form, Material, Effekt]. Reihenfolge wie MACHINES in daten.js
const SPEC = [
  // Kirche
  { size: 1.2, parts: () => [[thorn(0.05, 0.34), shine('chrome')], [beads(0.06, 7, 0.02, 0.04, true), shine('clay')], [orb(0.05, 0, 0.38), glow(0xffd27a), 'flicker']] },
  { size: 1.3, parts: () => [[beads(0.16, 13, 0.034, 0.22), shine('clay')], [mergeParts([new THREE.BoxGeometry(0.03, 0.2, 0.03).translate(0, 0.21, 0), new THREE.BoxGeometry(0.12, 0.03, 0.03).translate(0, 0.25, 0)]), shine('chrome')], [orb(0.028, 0, 0.25, 0.03), glow(0xa4ff4a), 'blink']] },
  { size: 1.3, parts: () => [[robe(0.2, 0.5), shine('satin')], [orb(0.1, 0, 0.58), shine('orb')], [beads(0.11, 9, 0.025, 0.49, true), shine('clay')], [orb(0.026, 0.03, 0.6, 0.09), glow(0x4ad8ff), 'blink']] },
  { size: 1.5, parts: () => [[mergeParts([arch(0.46, 0.85, 0.035), arch(0.32, 0.66, 0.02, 0.06)]), shine('oil')], [new THREE.ShapeGeometry(lancetPath(0.4, 0.78)).translate(0, 0.02, -0.02), glow(0x5f9ac4), 'pulse'], [orb(0.06, 0, 0.36, 0.04), shine('orb')]] },
  { size: 1.5, parts: () => [[mergeParts([-2, -1, 0, 1, 2].map((i) => at(new THREE.CapsuleGeometry(0.036, 0.62 - Math.abs(i) * 0.12, 4, 10), i * 0.1, 0.46 - Math.abs(i) * 0.05, 0))), glow(0xa4cf2f), 'pulse'], [mergeParts([-2, -1, 0, 1, 2].map((i) => orb(0.052, i * 0.1, 0.3 + ((i * i * 3) % 5) * 0.07, 0.03))), shine('pearl')], [new THREE.BoxGeometry(0.56, 0.08, 0.2).translate(0, 0.05, 0), shine('steel')]] },
  // Krypta
  { size: 1.5, parts: () => [[mergeParts([ring(0.22, 0.03, 0.5), star(8, 0.24, 0.13, 0.03, 0.5)]), shine('steel')], [at(new THREE.CircleGeometry(0.2, 16), 0, 0.5, 0), glow(0xff8a3a), 'pulse'], [thorn(0.07, 0.28), shine('oil')]] },
  { size: 1.5, parts: () => [[mergeParts(Array.from({ length: 16 }, (_, i) => orb(0.035 + (i % 4) * 0.014, Math.cos(i * 2.4) * 0.011 * (18 - i), 0.04 + i * 0.03, Math.sin(i * 2.4) * 0.011 * (18 - i)))), shine('pearl')], [mergeParts([orb(0.03, 0.06, 0.5), orb(0.025, -0.07, 0.38, 0.06), orb(0.025, 0.02, 0.24, 0.14)]), glow(0xd8ff5a), 'blink']] },
  { size: 1.5, parts: () => [[mergeParts([beads(0.27, 18, 0.045, 0.3, true), beads(0.18, 12, 0.04, 0.05, true)]), shine('clay')], [new THREE.CircleGeometry(0.25, 16).rotateX(-Math.PI / 2).translate(0, 0.3, 0), glow(0x3aa8ff), 'pulse'], [orb(0.1, 0, 0.46), shine('orb')]] },
  { size: 1.5, parts: () => [[mergeParts([thorn(0.05, 0.95), star(8, 0.05, 0.24, 0.026, 0.72), star(4, 0.05, 0.4, 0.03, 0.72)]), shine('chrome')], [orb(0.06, 0, 0.72, 0.03), glow(0xff4a3a), 'blink']] },
  { size: 1.6, parts: () => [[mergeParts([arch(0.7, 1.05, 0.045), arch(0.5, 0.78, 0.035, 0.12), arch(0.3, 0.5, 0.028, 0.22)]), shine('steel')], [orb(0.1, 0, 0.22, 0.12), shine('orb')], [new THREE.ShapeGeometry(lancetPath(0.62, 0.96)).translate(0, 0, -0.04), glow(0xb04a8a), 'pulse']] },
  // Ossuary
  { size: 1.1, parts: () => [[mergeParts([0.05, 0.13, 0.2, 0.26].map((y, i) => orb(0.065 - i * 0.01, 0, y))), shine('pearl')], [orb(0.045, 0, 0.35), glow(0xffa04a), 'flicker']] },
  { size: 1.5, parts: () => [[mergeParts(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return orb(0.03 + 0.022 * Math.sin(a), Math.cos(a) * 0.22, 0.04 + Math.sin(a) * 0.46, 0); })), shine('pearl')], [mergeParts([0.14, 0.26, 0.38].map((y) => orb(0.032, 0, y))), glow(0xffe04a), 'blink']] },
  { size: 1.5, parts: () => [[ring(0.27, 0.025, 0.36), shine('oil')], [at(new THREE.LatheGeometry([[0, 0.3], [0.05, 0.28], [0.08, 0.14], [0.17, 0]].map((p) => new THREE.Vector2(...p)), 14), 0, 0.24, 0), shine('chrome')], [orb(0.045, 0, 0.2), glow(0x9fd8ea), 'pulse']] },
  { size: 1.5, parts: () => [[robe(0.2, 0.62), shine('satin')], [orb(0.11, 0, 0.68), shine('orb')], [star(7, 0.12, 0.13, 0.022, 0.68), shine('chrome')], [mergeParts([orb(0.022, -0.04, 0.7, 0.1), orb(0.022, 0.04, 0.7, 0.1)]), glow(0xffe04a), 'blink']] },
  // Server Room
  { size: 1.5, parts: () => [[coil((u, v) => v3(u, 0.36 + v, 0), 0.34, 0.6, 5, 0.03), shine('chrome')], [new THREE.BoxGeometry(0.42, 0.06, 0.16).translate(0, 0.03, 0), shine('blue')], [orb(0.05, 0, 0.74), glow(0x4ad8ff), 'pulse']] },
  { size: 1.5, parts: () => [[at(new THREE.CapsuleGeometry(0.17, 0.26, 5, 14).rotateZ(Math.PI / 2), 0, 0.26, -0.04), shine('satin')], [mergeParts([-0.14, 0.14].map((x) => beads(0.1, 11, 0.024, 0.28).translate(x, 0, 0.13))), shine('clay')], [mergeParts([orb(0.06, -0.14, 0.28, 0.13), orb(0.06, 0.14, 0.28, 0.13)]), glow(0xff8ad6), 'blink']] },
  { size: 1.5, parts: () => [[pipe(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return v3((Math.sin(t) + 2 * Math.sin(2 * t)) * 0.09, 0.36 + (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.1, -Math.sin(3 * t) * 0.09); }), 0.045, 110, true, 10), shine('blue')], [orb(0.06, 0, 0.36), glow(0x7fe0ff), 'pulse'], [thorn(0.09, 0.14), shine('steel')]] },
  { size: 1.5, parts: () => [[mergeParts((() => { const p = [v3(0, 0.75, 0), v3(0.28, 0.4, 0.12), v3(-0.28, 0.4, 0.12), v3(0, 0.4, -0.28), v3(0, 0.04, 0)]; return [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1], [4, 1], [4, 2], [4, 3], [0, 4]].map(([a, b]) => pipe([p[a], p[a].clone().lerp(p[b], 0.5), p[b]], 0.016, 6, false, 4)); })()), shine('chrome')], [at(new THREE.OctahedronGeometry(0.12, 0), 0, 0.4, 0), glow(0xe58ad0), 'pulse']] },
  // Organ Chamber
  { size: 1.4, parts: () => [[mergeParts([0.06, 0.16, 0.26, 0.36].map((y, i) => ring(0.2 - i * 0.03, 0.055, y, true))), shine('satin')], [orb(0.07, 0, 0.46), glow(0xffcf6a), 'pulse']] },
  { size: 1.5, parts: () => [[mergeParts([-2, -1, 0, 1, 2].map((i) => new THREE.CylinderGeometry(0.036, 0.022, 0.75 - Math.abs(i) * 0.14, 10).translate(0, 0.42 - Math.abs(i) * 0.05, 0).rotateZ(-i * 0.2))), shine('gold')], [beads(0.14, 10, 0.034, 0.05, true), shine('clay')], [orb(0.05, 0, 0.12, 0.08), glow(0xffe9a0), 'blink']] },
  { size: 1.5, parts: () => [[mergeParts([-1, 0, 1].map((i) => new THREE.CylinderGeometry(0.14, 0.025, 0.4, 14, 1, true).rotateX(0.9).translate(i * 0.2, 0.42 + (i ? 0 : 0.14), 0.08))), shine('gold')], [mergeParts([-1, 0, 1].map((i) => pipe([v3(i * 0.2, 0.3 + (i ? 0 : 0.14), -0.08), v3(i * 0.16, 0.16, -0.14), v3(i * 0.06, 0.02, 0)], 0.028, 12, false, 6))), shine('oil')], [mergeParts([-1, 0, 1].map((i) => orb(0.045, i * 0.2, 0.47 + (i ? 0 : 0.14), 0.16))), glow(0xff8ad6), 'blink']] },
  { size: 1.5, parts: () => [[mergeParts(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, L = 0.28 + i * 0.035; return new THREE.CylinderGeometry(0.022, 0.022, L, 8).translate(Math.cos(a) * 0.2, 0.72 - L / 2, Math.sin(a) * 0.2); }).concat(ring(0.2, 0.022, 0.74, true))), shine('gold')], [at(new THREE.CapsuleGeometry(0.06, 0.5, 4, 10), 0, 0.36, 0), glow(0x7dffb0), 'pulse'], [thorn(0.03, 0.2, 0.76), shine('chrome')]] },
  // Culture Vault: Tropfen und Wellen
  { size: 1.3, parts: () => [[mergeParts([thorn(0.12, 0.1), pipe([v3(0, 0.05, 0), v3(0.06, 0.25, 0), v3(0, 0.42, 0)], 0.02, 12, false, 6)]), shine('steel')], [tear(0.11, 0.38), glow(0x7af0e0), 'pulse'], [ring(0.17, 0.015, 0.34, true), shine('chrome')]] },
  { size: 1.5, parts: () => [[mergeParts([0.08, 0.2, 0.34, 0.5, 0.68].map((y, i) => tear(0.1 - i * 0.014, y, Math.sin(i * 2) * 0.05))), shine('chrome')], [tear(0.03, 0.84), glow(0xff9ad0), 'blink']] },
  { size: 1.5, parts: () => [[mergeParts([0.1, 0.18, 0.26].map((R, i) => ring(R, 0.026, 0.14 + i * 0.03, true))), shine('blue')], [new THREE.CylinderGeometry(0.31, 0.2, 0.1, 18).translate(0, 0.07, 0), shine('steel')], [tear(0.06, 0.34), glow(0x7af0e0), 'pulse']] },
  { size: 1.5, parts: () => [[mergeParts([orb(0.22, 0, 0.36), orb(0.13, 0.2, 0.52), orb(0.11, -0.2, 0.5, 0.06), orb(0.09, 0.14, 0.2, 0.14)]), shine('oil')], [mergeParts([tear(0.05, 0.68), tear(0.035, 0.66, 0.24)]), glow(0xff9ad0), 'pulse'], [ring(0.3, 0.018, 0.08, true), shine('chrome')]] },
  // Reactor Nave: Stäbe, Kuppeln, Ringe
  { size: 1.3, parts: () => [[mergeParts([new THREE.CylinderGeometry(0.09, 0.13, 0.12, 8).translate(0, 0.06, 0), beads(0.13, 8, 0.03, 0.13, true)]), shine('steel')], [tear(0.08, 0.24), glow(0xff7a3a), 'flicker']] },
  { size: 1.5, parts: () => [[mergeParts(Array.from({ length: 7 }, (_, i) => { const a = i * 1.047, R = i ? 0.13 : 0, L = 0.4 + (i % 3) * 0.12; return new THREE.CylinderGeometry(0.045, 0.045, L, 8).translate(Math.cos(a) * R, L / 2, Math.sin(a) * R); })), shine('chrome')], [mergeParts(Array.from({ length: 7 }, (_, i) => { const a = i * 1.047, R = i ? 0.13 : 0; return orb(0.04, Math.cos(a) * R, 0.43 + (i % 3) * 0.12, Math.sin(a) * R); })), glow(0xffa04a), 'blink']] },
  { size: 1.5, parts: () => [[at(new THREE.LatheGeometry([[0.26, 0], [0.25, 0.16], [0.18, 0.34], [0, 0.42]].map((p) => new THREE.Vector2(...p)), 14), 0, 0.06, 0), shine('satin')], [mergeParts([ring(0.27, 0.03, 0.08, true), ring(0.22, 0.02, 0.28, true), thorn(0.04, 0.22, 0.48)]), shine('oil')], [orb(0.05, 0, 0.5), glow(0xff4a2a), 'pulse']] },
  { size: 1.6, parts: () => [[mergeParts([ring(0.3, 0.035, 0.4), ring(0.24, 0.028, 0.4).translate(0, -0.4, 0).rotateY(1.05).translate(0, 0.4, 0), ring(0.18, 0.022, 0.4).translate(0, -0.4, 0).rotateY(2.1).translate(0, 0.4, 0)]), shine('steel')], [orb(0.1, 0, 0.4), glow(0xff8a4a), 'pulse'], [thorn(0.08, 0.12), shine('chrome')]] },
  // Halo Chapel: Blüten, Spiegel, Lichtperlen
  { size: 1.1, parts: () => [[mergeParts(Array.from({ length: 5 }, (_, i) => arch(0.12, 0.18, 0.016).translate(0, 0.05, 0).rotateZ((i / 5) * Math.PI * 2).translate(0, 0.45, 0))), shine('pearl')], [orb(0.07, 0, 0.45), glow(0xff8ad6), 'pulse'], [thorn(0.04, 0.3), shine('chrome')]] },
  { size: 1.5, parts: () => [[robe(0.19, 0.56), shine('chrome')], [orb(0.12, 0, 0.64), shine('orb')], [ring(0.2, 0.018, 0.66), glow(0xffd0f0), 'pulse']] },
  { size: 1.5, parts: () => [[beads(0.24, 16, 0.036, 0.34), shine('pearl')], [mergeParts([0, 1, 2, 3].map((i) => orb(0.045, Math.cos(i * 1.571) * 0.12, 0.34 + Math.sin(i * 1.571) * 0.12))), glow(0x7ae0ff), 'blink'], [orb(0.055, 0, 0.34), glow(0xffffff), 'flicker']] },
  { size: 1.6, parts: () => [[mergeParts([ring(0.3, 0.03, 0.46), star(12, 0.31, 0.14, 0.022, 0.46)]), shine('gold')], [ring(0.22, 0.02, 0.46), glow(0xff8ad6), 'pulse'], [mergeParts([thorn(0.06, 0.2), ring(0.14, 0.02, 0.46)]), shine('oil')]] },
  // Thorn Garden: Ranken, Knospen, Dornen
  { size: 1.3, parts: () => [[mergeParts([new THREE.SphereGeometry(0.22, 14, 8).scale(1, 0.5, 1).translate(0, 0.06, 0), orb(0.1, 0.14, 0.12, 0.08), orb(0.08, -0.14, 0.1, 0.06)]), shine('oil')], [pipe([v3(0, 0.1, 0), v3(0.05, 0.3, 0.02), v3(-0.03, 0.48, 0)], 0.028, 14, false, 7), shine('steel')], [tear(0.07, 0.52), glow(0xb6f05a), 'pulse']] },
  { size: 1.5, parts: () => [[pipe(Array.from({ length: 30 }, (_, i) => v3(Math.cos(i * 0.62) * (0.22 - i * 0.004), 0.04 + i * 0.024, Math.sin(i * 0.62) * (0.22 - i * 0.004))), 0.024, 90, false, 6), shine('oil')], [mergeParts(Array.from({ length: 15 }, (_, i) => new THREE.ConeGeometry(0.014, 0.1, 6).rotateZ(-1.57).translate(0.26 - i * 0.008, 0.08 + i * 0.046, 0).rotateY(-i * 1.24))), shine('chrome')], [orb(0.06, 0, 0.8), glow(0xff6a9a), 'blink']] },
  { size: 1.5, parts: () => [[mergeParts(Array.from({ length: 6 }, (_, i) => tear(0.13, 0).scale(0.55, 1.3, 0.3).rotateX(0.32).translate(0, 0.42, 0.09).rotateY((i / 6) * Math.PI * 2))), shine('pearl')], [orb(0.08, 0, 0.44), glow(0xe9ff9a), 'pulse'], [mergeParts([thorn(0.035, 0.34), ring(0.16, 0.02, 0.04, true)]), shine('gold')]] },
  { size: 1.6, parts: () => [[mergeParts([-1, 0, 1].flatMap((i) => [arch(0.26, 0.7 + (i ? 0 : 0.3), 0.03).translate(i * 0.24, 0, i ? 0 : 0.04)])), shine('oil')], [mergeParts(Array.from({ length: 9 }, (_, i) => tear(0.045, 0).translate(Math.cos(i * 0.7 + 0.2) * 0.34, 0.1 + i * 0.09, 0.07))), shine('satin')], [mergeParts([-1, 0, 1].map((i) => new THREE.ShapeGeometry(lancetPath(0.2, 0.6 + (i ? 0 : 0.28))).translate(i * 0.24, 0.02, i ? -0.01 : 0.03))), glow(0x7ac03a), 'pulse'], [mergeParts([-1, 0, 1].map((i) => thorn(0.03, 0.2, 0.72 + (i ? 0 : 0.3)).translate(i * 0.24, 0, 0))), shine('gold')]] },
  // Star Vault: Planeten, Ringe, Sterne
  { size: 1.2, parts: () => [[orb(0.11, 0.06, 0.5), shine('orb')], [mergeParts([0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry(0.035 - i * 0.004, 0.34, 7).rotateZ(2.1 + (i - 2) * 0.12).translate(-0.13, 0.42 + (i - 2) * 0.03, 0))), glow(0xcfe0ff), 'flicker'], [thorn(0.04, 0.34), shine('chrome')]] },
  { size: 1.5, parts: () => [[mergeParts([new THREE.CylinderGeometry(0.3, 0.32, 0.06, 26).translate(0, 0.06, 0), ring(0.25, 0.016, 0.1, true)]), shine('steel')], [mergeParts(Array.from({ length: 12 }, (_, i) => orb(0.018, Math.cos(i * 0.5236) * 0.25, 0.12, Math.sin(i * 0.5236) * 0.25))), shine('gold')], [new THREE.TorusGeometry(0.17, 0.05, 8, 26, Math.PI * 1.25).rotateZ(0.9).translate(0, 0.4, 0), glow(0xfff0c0), 'pulse']] },
  { size: 1.5, parts: () => [[robe(0.19, 0.58), shine('satin')], [orb(0.1, 0, 0.66), shine('orb')], [mergeParts([new THREE.TorusGeometry(0.22, 0.016, 6, 30, Math.PI).translate(0, 0.62, 0.02), pipe([v3(0, 0.62, 0.02), v3(0.1, 0.74, 0.02), v3(0.2, 0.86, 0.02)], 0.014, 8, false, 5)]), shine('gold')], [mergeParts([-2, -1, 0, 1, 2].map((i) => orb(0.022, Math.sin(i * 0.6) * 0.22, 0.62 + Math.cos(i * 0.6) * 0.22, 0.03))), glow(0xcfe0ff), 'blink']] },
  { size: 1.6, parts: () => { const p = [[-0.26, 0.2], [-0.1, 0.42], [0.06, 0.36], [0.12, 0.62], [0.3, 0.74], [0.02, 0.86], [-0.2, 0.7]]; return [[mergeParts(p.slice(1).map((q, i) => pipe([v3(...p[i], 0), v3((p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2, 0.01), v3(...q, 0)], 0.01, 4, false, 4))), shine('chrome')], [mergeParts(p.map(([x, y], i) => new THREE.OctahedronGeometry(0.045 + (i % 3) * 0.015, 0).translate(x, y, 0))), glow(0xffffff), 'blink'], [mergeParts([ring(0.4, 0.02, 0.5), thorn(0.07, 0.12)]), shine('blue')]]; } },
  // Bell Foundry: Glocken, Tiegel, Ketten
  { size: 1.2, parts: () => [[at(new THREE.LatheGeometry([[0, 0.3], [0.08, 0.28], [0.12, 0.14], [0.2, 0]].map((p) => new THREE.Vector2(...p)), 16), 0, 0.12, 0), shine('gold')], [orb(0.05, 0, 0.1), glow(0xff7a2a), 'flicker']] },
  { size: 1.5, parts: () => [[at(new THREE.CylinderGeometry(0.24, 0.16, 0.3, 16, 1, true), 0, 0.2, 0), shine('steel')], [at(new THREE.CircleGeometry(0.23, 16).rotateX(-Math.PI / 2), 0, 0.34, 0), glow(0xff8a2a), 'pulse'], [mergeParts([0.4, 0.55].map((y) => ring(0.1, 0.02, y))), shine('gold')]] },
  { size: 1.5, parts: () => [[mergeParts(Array.from({ length: 9 }, (_, i) => tear(0.04, 0.1 + i * 0.08, Math.sin(i * 1.7) * 0.12))), shine('gold')], [ring(0.22, 0.02, 0.82, true), shine('steel')], [orb(0.05, 0, 0.9), glow(0xffb04a), 'blink']] },
  { size: 1.6, parts: () => [[mergeParts([at(new THREE.CylinderGeometry(0.06, 0.1, 0.9, 8), 0, 0.45, 0), ...[0.3, 0.55, 0.8].flatMap((y, k) => [-1, 1].map((s) => at(new THREE.LatheGeometry([[0, 0.14], [0.05, 0.12], [0.08, 0]].map((p) => new THREE.Vector2(...p)), 12), s * (0.16 + k * 0.03), y, 0)))]), shine('gold')], [orb(0.06, 0, 0.96), glow(0xff7a2a), 'pulse']] },
  // Drowned Baptistry: Tropfen, Becken, Perlen
  { size: 1.2, parts: () => [[at(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 10), 0, 0.15, 0), shine('pearl')], [tear(0.05, 0.36), glow(0x4ae0c0), 'flicker'], [ring(0.12, 0.015, 0.05, true), shine('chrome')]] },
  { size: 1.5, parts: () => [[pipe([v3(-0.2, 0.02, 0), v3(-0.2, 0.5, 0), v3(0, 0.7, 0), v3(0.2, 0.5, 0), v3(0.2, 0.2, 0)], 0.04, 30, false, 8), shine('chrome')], [tear(0.07, 0.08, 0.2), glow(0x8af0ff), 'pulse']] },
  { size: 1.5, parts: () => [[robe(0.18, 0.5), shine('pearl')], [orb(0.1, 0, 0.58), shine('orb')], [beads(0.16, 10, 0.03, 0.3, true), glow(0xc8fff4), 'blink']] },
  { size: 1.6, parts: () => [[mergeParts([at(new THREE.CylinderGeometry(0.34, 0.24, 0.18, 8), 0, 0.5, 0), at(new THREE.CylinderGeometry(0.06, 0.12, 0.42, 8), 0, 0.21, 0), at(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 8), 0, 0.72, 0)]), shine('pearl')], [mergeParts([at(new THREE.CircleGeometry(0.3, 8).rotateX(-Math.PI / 2), 0, 0.6, 0), at(new THREE.CircleGeometry(0.13, 8).rotateX(-Math.PI / 2), 0, 0.78, 0)]), glow(0x4ae0c0), 'pulse']] },
];

/* ---------- Schmuck im Stil des Raums: ein Kranz mit Radius R ---------- */
const round = (n, make) => mergeParts(Array.from({ length: n }, (_, i) => { const g = make(i); return g.rotateY(-(i / n) * Math.PI * 2); }));
const wreath = byRoom({
  2: (R) => [round(9, (i) => pipe([v3(R, 0, 0), v3(R * 1.22, 0.16, 0), v3(R * 1.05, 0.36, 0), v3(R * 0.72, 0.44, 0)], 0.026, 14, false, 6)), 'pearl'],                               // Rippen
  3: (R) => [round(8, () => arch(0.24, 0.4, 0.016).rotateY(Math.PI / 2).translate(R, 0, 0)), 'chrome'],                                                                            // Bögen
  4: (R) => [round(14, (i) => { const h = 0.24 + 0.14 * Math.sin(i * 0.9); return new THREE.CylinderGeometry(0.026, 0.018, h, 8).translate(R, h / 2, 0); }), 'gold'],               // Pfeifen
  5: (R) => [round(10, (i) => tear(0.05 + (i % 2) * 0.02, 0.14, 0).translate(R, 0, 0)), 'chrome'],                                                                                // Tropfen
  6: (R) => [round(6, () => mergeParts([new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8).translate(R, 0.21, 0), new THREE.TorusGeometry(0.06, 0.014, 5, 10).rotateX(Math.PI / 2).translate(R, 0.3, 0)])), 'steel'],   // Stäbe
  7: (R) => [round(10, () => arch(0.2, 0.34, 0.016).rotateZ(-1.1).rotateX(Math.PI / 2).translate(R * 0.82, 0.06, 0)), 'pearl'],
  8: (R) => [round(9, (i) => mergeParts([pipe([v3(R, 0, 0), v3(R * 1.12, 0.14, 0.08), v3(R * 0.98, 0.3, -0.04)], 0.02, 12, false, 6), new THREE.ConeGeometry(0.014, 0.1, 6).rotateZ(-1.2).translate(R * 1.16, 0.2, 0)])), 'oil'],
  9: (R) => [round(8, (i) => mergeParts([new THREE.SphereGeometry(0.035 + (i % 3) * 0.018, 12, 8).translate(R, 0.12 + (i % 2) * 0.16, 0), new THREE.TorusGeometry(0.075, 0.007, 4, 16).rotateX(1.2).translate(R, 0.12 + (i % 2) * 0.16, 0)])), 'gold'],                                                     // Blüten
  10: (R) => [round(8, () => at(new THREE.LatheGeometry([[0, 0.12], [0.04, 0.1], [0.07, 0]].map((p) => new THREE.Vector2(...p)), 10), R, 0.04, 0)), 'gold'],
  11: (R) => [round(10, (i) => tear(0.04 + (i % 2) * 0.015, 0.08, 0).translate(R, 0, 0)), 'pearl'],
});
/* ---------- Plätze ---------- [x, Höhe, z, Größe, x im Hochformat]. Jede Maschine steht genau einmal im Raum und entwickelt sich dort */
const SPOTS = {
  4: [[-2.0, 0, -10.9, 0.95, -1.25], [2.0, 0, -10.9, 0.95, 1.25], [-2.3, 0.1, -13.6, 1.35, -1.75], [2.3, 0.1, -13.6, 1.35, 1.75]],
  9: [[-1.75, 0, -10.4, 0.66, -1.12], [1.75, 0, -10.4, 0.66, 1.12], [-2.35, 0, -11.9, 0.8, -1.55], [2.35, 0, -11.9, 0.8, 1.55], [-2.55, 0, -13.7, 1.05, -1.95], [2.55, 0, -13.7, 1.05, 1.95], [-1.2, 0.5, -14.8, 1.05, -0.95], [1.2, 0.5, -14.8, 1.05, 0.95], [0, 2.6, -14.8, 0.95, 0]],
};
const flowMaterial = (color) => new THREE.ShaderMaterial({       // Energieleitung: ruhiger Strom, dazu Schübe, die hindurchlaufen
  uniforms: { uT: { value: 0 }, uBase: { value: 0 }, uHit: { value: -1 }, uDir: { value: 1 }, uPow: { value: 0 }, uCol: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT, uBase, uHit, uDir, uPow; uniform vec3 uCol; varying vec2 vUv;
    void main(){ float x = uDir > 0. ? vUv.x : 1. - vUv.x, flow = pow(.5 + .5 * sin(vUv.x * 34. - uT * 3.), 6.), hit = exp(-pow((x - uHit) * 9., 2.)) * uPow;
      float a = uBase * (.16 + .5 * flow) + hit * 1.6; gl_FragColor = vec4(mix(uCol, vec3(1.), min(1., hit)) * a, 1.);
      #include <colorspace_fragment>
    }`,
});

/** Baut alle Maschinen eines Raums. target = Mitte des Klickziels, color = Raumfarbe, shake = wie das Ziel gerade steht.
    Eine Maschine wächst durch acht Formen (EVOLVE in daten.js): Keim, Trabanten, Kranz, Zwilling, Krone, Hülle, Leitung zum Ziel, Aufstieg */
/* Hochformat: Es stehen nur die vier teuersten Maschinen im Bild, die man hat, jede an einem festen Platz: [x, Höhe, Tiefe, Größe]. Die anderen arbeiten unsichtbar weiter */
const TALL = [[-1.02, 0, -10.5, 0.6], [1.02, 0, -10.5, 0.6], [-1.6, 0, -13.2, 0.85], [1.6, 0, -13.2, 0.85]];
export function buildMachines(room, scene, target, color = '#fff') {
  const ids = inRoom(room), spots = SPOTS[ids.length]; if (!spots) return { set() {}, update() {}, wave() {}, fed() {} };
  const tint = new THREE.Color(color), white = new THREE.Color(0xffffff), tmp = v3(0, 0, 0), top = v3(0, 0, 0);
  const list = ids.map((id, k) => {
    const [x, y, z, size, px] = spots[k], root = new THREE.Group(), core = new THREE.Group(), spec = SPEC[id]; root.position.set(x, YC + y, z); root.rotation.y = -Math.sign(x) * 0.35; root.add(core); root.visible = false; core.scale.setScalar(1.45); scene.add(root);
    const glows = [], build = (to, dim = 1) => spec.parts().forEach(([geo, mat, fx]) => { const q = new THREE.Mesh(geo, mat); to.add(q); if (fx) glows.push({ mat, c: mat.color.clone().multiplyScalar(dim), fx }); }); build(core);
    const height = new THREE.Box3().setFromObject(core).max.y - new THREE.Box3().setFromObject(core).min.y || 0.7;
    return { id, k, x, px, y, z, size, root, core, build, glows, height: Math.min(1.45, height), level: 0, shown: 0, pop: 1, flare: 0, spin: 0, speed: 0, layers: {}, queue: [], dist: tmp.set(x, YC + y + 0.5, z).distanceTo(target), phase: k * 1.7 };
  });
  // Formen kommen erst dazu, wenn sie gebraucht werden
  const GROW = {
    2: (m, g) => { const mat = glow(tint.clone().lerp(white, 0.35)); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(i % 2 ? new THREE.OctahedronGeometry(0.05, 0) : orb(0.045), mat); g.add(q); } m.glows.push({ mat, c: mat.color.clone(), fx: 'pulse' }); },
    3: (m, g) => { const [geo, name] = wreath[room](0.5); const q = new THREE.Mesh(geo, shine(name)); q.scale.y = 0.62; g.add(q); },
    4: (m, g) => { const t = new THREE.Group(); m.build(t, 0.9); t.rotation.x = Math.PI; t.position.y = m.height * 1.75; t.scale.setScalar(0.8); g.add(t); },
    5: (m, g) => { const [geo] = wreath[room](0.4); const q = new THREE.Mesh(geo, shine('gold')); q.scale.set(0.62, 0.45, 0.62); q.position.y = m.height * 0.98; g.add(q, new THREE.Mesh(ring(0.3, 0.018, m.height * 0.97, true), shine('chrome'))); },
    6: (m, g) => { const mat = new THREE.MeshBasicMaterial({ color: tint.clone().lerp(white, 0.4), wireframe: true, transparent: true, opacity: 0.2 }), q = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), mat); q.position.y = m.height * 0.62; g.add(q); m.glows.push({ mat, c: mat.color.clone(), fx: 'pulse' }); },
    7: (m, g) => { g.add(new THREE.Mesh(star(10, 0.66, 0.16, 0.022, m.height * 0.85), shine('chrome'))); },
    8: (m, g) => { const mat = new THREE.MeshBasicMaterial({ map: disc(), transparent: true, color: 0x8c8c9c, side: THREE.DoubleSide, depthWrite: false, fog: false }), q = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), mat); q.position.set(0, m.height * 0.85, -0.3); g.add(q); },
  };
  let discTex = null; const disc = () => (discTex ||= kaleidoscope(150, [[0, '#0a0620'], [0.3, '#' + tint.clone().multiplyScalar(0.5).getHexString()], [0.6, color], [0.85, '#ffe9a0'], [1, '#ffffff']], room * 2.3));
  // Leitungen: zwischen Nachbarn und, ab der siebten Form, zum Klickziel
  const cable = (from, to, lift) => { const mat = flowMaterial(color), q = new THREE.Mesh(new THREE.BufferGeometry(), mat); q.frustumCulled = false; q.renderOrder = 5; q.visible = false; scene.add(q); return { q, mat, from, to, lift, t: -1, dir: 1, pow: 0, then: null }; };
  const links = list.slice(1).map((m, k) => cable(list[k], m, 0.35)), cords = list.map((m) => cable(m, null, 0.5));
  let tall = null, clockT = 0;
  const spot = (m) => (tall && m.slot ? m.slot : [m.x, m.y, m.z, m.size]), head = (m, out) => { const [x, y, z, s] = spot(m); return out.set(x, YC + y + m.height * s * 0.62, z); };
  /** Verteilt die Plätze und blendet aus, was im Hochformat nicht zu sehen sein soll */
  function arrange() {
    const on = list.filter((m) => m.level), best = tall ? on.slice(-TALL.length).reverse() : on; list.forEach((m) => { m.slot = null; m.seen = best.includes(m); m.root.visible = m.seen; }); if (tall) best.forEach((m, i) => { m.slot = TALL[i]; });
    list.forEach((m) => { m.root.rotation.y = -Math.sign(spot(m)[0]) * 0.35; m.root.position.z = spot(m)[2]; for (let q = 2; q <= 8; q++) if (m.layers[q]) m.layers[q].visible = q <= m.level && !(tall && q > 5); });
    links.forEach((c) => { c.q.visible = !tall && c.from.level > 1 && c.to.level > 1; }); cords.forEach((c) => { c.q.visible = !tall && c.from.level > 6; }); if (!tall) [...links, ...cords].forEach(route);
  }
  function route(c) { const a = head(c.from, v3(0, 0, 0)), b = c.to ? head(c.to, v3(0, 0, 0)) : target.clone(), mid = a.clone().lerp(b, 0.5); mid.y += c.lift + a.distanceTo(b) * 0.12; mid.z -= c.to ? 0.3 : 0; c.q.geometry.dispose(); c.q.geometry = pipe([a, a.clone().lerp(mid, 0.55).add(v3(0, 0.1, 0)), mid, b.clone().lerp(mid, 0.55).add(v3(0, 0.1, 0)), b], c.to ? 0.022 : 0.03, 30, false, 5); }
  const send = (c, dir, pow, then) => { if (!c.q.visible || (c.t >= 0 && c.pow > pow)) return; c.t = 0; c.dir = dir; c.pow = pow; c.then = then; };
  /** Maschine leuchtet auf und gibt den Schub an ihre Nachbarn weiter, jedes Mal schwächer */
  function fire(m, pow, from = 0) {
    if (!m.level) return; m.flare = Math.max(m.flare, pow); m.speed += pow * 2.5; if (pow < 0.22) return;
    if (from <= 0 && links[m.k]) send(links[m.k], 1, pow * 0.7, () => fire(list[m.k + 1], pow * 0.6, -1)); if (from >= 0 && links[m.k - 1]) send(links[m.k - 1], -1, pow * 0.7, () => fire(list[m.k - 1], pow * 0.6, 1));
  }
  const layer = (m, n) => { const g = m.layers[n] = new THREE.Group(); GROW[n](m, g); g.userData.pop = 0; m.core.parent.add(g); };
  return {
    set(owned, stage, quiet) {
      let moved = false; list.forEach((m) => { const n = stage(owned[m.id]); if (n === m.level) return; moved = true; const was = m.level; m.level = n; if (!was && n) m.pop = quiet ? 1 : 0;
        for (let q = 2; q <= 8; q++) { if (q <= n && !m.layers[q]) layer(m, q); if (m.layers[q]) { if (quiet) m.layers[q].userData.pop = 1; else if (q > was) m.layers[q].userData.pop = 0; } } });
      if (moved && tall !== null) arrange();
    },
    /** Schub aus der Mitte: trifft erst die nahen, dann die fernen Maschinen. pow = Stärke, pos = wo er beginnt */
    wave(pow, pos = target) { list.forEach((m) => { if (m.level) m.queue.push([clockT + tmp.copy(head(m, top)).distanceTo(pos) * 0.07, pow]); }); cords.forEach((c) => send(c, -1, pow, null)); },
    /** Eine Maschine wurde gefüttert. form = neue Form oder 0 */
    fed(id, form) { const m = list.find((q) => q.id === id); if (!m) return; m.flare = form ? 1.6 : 0.8; fire(m, form ? 1.5 : 0.7); if (form) list.forEach((q) => { if (q !== m && q.level) q.bow = 1; }); return head(m, v3(0, 0, 0)); },
    /** power = Füllstand der Raum-Besonderheit, portrait = Hochformat */
    update(t, dt, power = 0, portrait = false) {
      clockT = t; if (tall !== portrait) { tall = portrait; arrange(); }
      list.forEach((m) => {
        if (!m.level) return; const L = m.level; m.pop = Math.min(1, m.pop + dt * 2.2); m.flare = Math.max(0, m.flare - dt * 2.2); m.bow = Math.max(0, (m.bow || 0) - dt * 1.1); m.speed = Math.max(0, m.speed - m.speed * dt * 1.6); m.spin += dt * (0.12 + L * 0.05 + power * 0.9 + m.speed);
        while (m.queue.length && m.queue[0][0] <= t) fire(m, m.queue.shift()[1]);
        const k = m.pop, ease = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, [sx, sy, , ss] = spot(m), size = ss * (0.85 + L * 0.05) * Math.max(0.01, ease) * (1 + m.flare * 0.13 + Math.sin(t * 1.4 + m.phase) * 0.012);
        m.root.position.x = sx; m.root.position.y = YC + sy + (L > 7 ? 0.22 + Math.sin(t * 0.9 + m.phase) * 0.08 : 0) + m.flare * 0.05; m.root.scale.set(size, size * (1 - m.flare * 0.05 - Math.sin((1 - m.bow) * Math.PI) * (m.bow > 0 ? 0.16 : 0)), size);
        m.core.rotation.y = L > 1 ? m.spin * 0.5 : Math.sin(t * 0.5 + m.phase) * 0.2; m.core.rotation.z = Math.sin(t * 9) * 0.05 * Math.min(1, m.flare);
        for (let q = 2; q <= L; q++) { const g = m.layers[q]; g.userData.pop = Math.min(1, g.userData.pop + dt * 1.5); const p = g.userData.pop, e = Math.max(0.01, 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2); g.scale.setScalar(e); }
        const sat = m.layers[2]; if (sat) sat.children.forEach((s, i) => { const a = m.spin * 1.8 + (i / 3) * 6.283, R = 0.58 + m.flare * 0.2 + power * 0.06; s.position.set(Math.cos(a) * R, m.height * (0.45 + 0.22 * Math.sin(a * 2 + i)), Math.sin(a) * R); });
        if (m.layers[3]) m.layers[3].rotation.y = -m.spin * 0.35; if (m.layers[4]) { m.layers[4].rotation.y = -m.spin * 0.8; m.layers[4].position.y = Math.sin(t * 1.2 + m.phase) * 0.04 + m.flare * 0.08; } if (m.layers[5]) m.layers[5].rotation.y = m.spin * 0.9;
        if (m.layers[6]) { const s = m.layers[6].children[0]; s.rotation.set(m.spin * 0.3, m.spin * 0.6, 0); s.scale.setScalar(1 + m.flare * 0.25 + Math.sin(t * 1.7 + m.phase) * 0.04); } if (m.layers[7]) { const s = m.layers[7].children[0]; s.position.y = 0; s.rotation.z = 0; m.layers[7].rotation.z = 0; m.layers[7].rotation.y = Math.sin(t * 0.4 + m.phase) * 0.5; } if (m.layers[8]) m.layers[8].children[0].rotation.z = m.spin * 0.4;
        m.glows.forEach(({ mat, c, fx }, j) => { const b = 0.7 + L * 0.035 + power * 0.25 + m.flare * 1.1; mat.color.copy(c).multiplyScalar(clamp(fx === 'flicker' ? b + Math.sin(t * 17 + j) * 0.12 + Math.sin(t * 7.3) * 0.08 : fx === 'blink' ? (Math.sin(t * (2 + m.k * 0.3 + power * 4)) > -0.2 ? b + 0.2 : 0.25 + m.flare) : b + Math.sin(t * 1.6 + m.phase) * 0.2, 0, 2.4)); if (m.flare > 0.1) mat.color.lerp(white, Math.min(0.5, m.flare * 0.3)); });
      });
      [...links, ...cords].forEach((c) => { if (!c.q.visible) return; const u = c.mat.uniforms; u.uT.value = t; u.uBase.value = 0.25 + (c.from.level + (c.to?.level || 8)) * 0.035 + power * 0.3; if (c.t >= 0) { c.t += dt * 2.6; u.uHit.value = c.t * 1.2 - 0.1; u.uDir.value = c.dir; u.uPow.value = c.pow; if (c.t >= 1) { const f = c.then; c.t = -1; u.uPow.value = 0; f?.(); } } });
    },
  };
}
