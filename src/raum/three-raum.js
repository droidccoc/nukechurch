// three.js für die beiden Räume. Für die PS2-Grafik liefern dieselben Bausteine weniger Ecken, kleine Texturen und einfaches Licht.
import * as THREE from 'three';
import { LOOK2, shrink } from '../grafik/ps2.js';
export * from 'three';

const d = LOOK2.detail, few = (n, min) => Math.min(n, Math.max(min, Math.round(n * d)));
export class SphereGeometry extends THREE.SphereGeometry { constructor(r = 1, w = 32, h = 16, ...a) { super(r, few(w, 5), few(h, 4), ...a); } }
export class CylinderGeometry extends THREE.CylinderGeometry { constructor(a = 1, b = 1, h = 1, n = 32, ...r) { super(a, b, h, few(n, 6), ...r); } }
export class ConeGeometry extends THREE.ConeGeometry { constructor(r = 1, h = 1, n = 32, ...a) { super(r, h, few(n, 4), ...a); } }
export class CapsuleGeometry extends THREE.CapsuleGeometry { constructor(r = 1, l = 1, c = 4, n = 8, ...a) { super(r, l, few(c, 2), few(n, 6), ...a); } }
export class TorusGeometry extends THREE.TorusGeometry { constructor(r = 1, t = 0.4, a = 12, b = 48, ...c) { super(r, t, few(a, 4), few(b, 7), ...c); } }
export class TubeGeometry extends THREE.TubeGeometry { constructor(p, seg = 64, r = 1, n = 8, c = false) { super(p, few(seg, 6), r, few(n, 4), c); } }
export class ExtrudeGeometry extends THREE.ExtrudeGeometry { constructor(s, o = {}) { super(s, { ...o, curveSegments: 5, bevelSegments: 1 }); } }

export class CanvasTexture extends THREE.CanvasTexture {
  constructor(c, ...a) {
    super(shrink(c, c.maxSize), ...a);
    this.generateMipmaps = false; this.minFilter = THREE.LinearFilter;
  }
}
export class MeshStandardMaterial extends THREE.MeshLambertMaterial {    // kein Relief, keine Spiegelung
  constructor({ bumpMap, bumpScale, roughness, metalness, ...p } = {}) { super(p); }
}
