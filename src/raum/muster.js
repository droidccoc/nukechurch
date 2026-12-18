// Muster und Materialien, die alle Räume teilen: Farbschleier, Kaleidoskop, schillernde Haut, Fenster für Kirche und Krypta.
import * as THREE from './three-raum.js';
import { makeCanvas, toTex } from './formen.js';
import { clamp01, mix, noise, ramp, stops } from '../grafik/feld.js';

// Farbschleier: weicher Verlauf, der wie Rauch aufsteigt, mit feinen Wellenlinien darin
export function veil(w, h, list, k) {
  const [c, g] = makeCanvas(w, h), im = g.createImageData(w, h), st = stops(list);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = 1 - y / h, n = noise(u * 2.4 + k, v * 3 + noise(u * 3, v * 2 + k) * 1.6), q = Math.max(0, Math.min(1, v * 0.55 + n * 0.75 - Math.abs(u - 0.5) * 0.5));
    const line = Math.abs(Math.sin((v * 26 + n * 14))) < 0.1 ? 0.22 : 0;
    im.data.set([...mix(ramp(st, q), [255, 255, 255], line), 255], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0); c.maxSize = Math.max(w, h); return toTex(c);
}

// Kaleidoskop: Rauschen, zwölfmal um die Mitte gespiegelt
export function kaleidoscope(size, list, k) {
  const [c, g] = makeCanvas(size, size), im = g.createImageData(size, size), st = stops(list), seg = Math.PI / 6;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x / size) * 2 - 1, v = (y / size) * 2 - 1, r = Math.hypot(u, v); let a = Math.abs(Math.atan2(v, u)) % seg; a = Math.min(a, seg - a);
    const px = Math.cos(a) * r * 3.4, py = Math.sin(a) * r * 3.4, n = noise(px * 1.7 + k, py * 2.6 + noise(px + k, py * 2) * 1.8), line = Math.abs(Math.sin(n * 15 - r * 8)) < 0.13 ? 0.45 : 0, q = Math.max(0, Math.min(1, n * 1.15 - r * 0.22 + 0.1));
    im.data.set([...mix(mix(ramp(st, q), [255, 255, 255], line), [10, 6, 24], Math.max(0, Math.min(1, (r - 0.8) * 4))), 255], (y * size + x) * 4);
  }
  g.putImageData(im, 0, 0); c.maxSize = size; return toTex(c);
}

// Schillernde Haut: Farbe hängt vom Blickwinkel ab, die Oberfläche wabert. uAmp = Stärke der Wellen
export const irisMaterial = (uTime, uAmp, uHot, seed = 0) => new THREE.ShaderMaterial({
  uniforms: { uTime, uAmp, uHot, uSeed: { value: seed } },
  vertexShader: `uniform float uTime, uAmp, uSeed; varying vec3 vV; varying float vH;
    void main(){ vec3 p = position; float t = uTime + uSeed; vH = sin(p.x * 4. + t * 1.1) + sin(p.y * 5. - t * 1.4 + p.z * 2.) + sin(p.z * 4.5 + t * .9 + p.x * 3.); p += normalize(p + 1e-4) * vH * uAmp;
      vec4 mv = modelViewMatrix * vec4(p, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uTime, uHot; varying vec3 vV; varying float vH;
    void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float f = 1. - abs(dot(n, v)), h = f * 1.35 + vH * .07 + uTime * .03;
      vec3 c = .5 + .5 * cos(6.283 * (h + vec3(.02, .36, .62))); float s = pow(max(0., dot(reflect(-v, n), normalize(vec3(-.4, .8, .5)))), 18.), g = pow(max(0., dot(reflect(-v, n), normalize(vec3(.7, -.2, .5)))), 10.);
      c = mix(vec3(.03, .05, .12), c, .25 + f * .75) * (1. + uHot * .7) + s * 1.1 + g * vec3(.5, .2, .6);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});

/* Fensterbild fürs Glas: map = Farbe, cyber = Abstand zur Mitte, damit im Shader Wellen nach außen laufen. cy = Mitte von oben (0 bis 1) */
export function wheelWindow(w, h, list, k, cy = 0.5) {
  const [c, g] = makeCanvas(w, h), [d, e] = makeCanvas(w, h), im = g.createImageData(w, h), di = e.createImageData(w, h), st = stops(list), seg = Math.PI / 6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x / w) * 2 - 1, q = ((y - h * cy) / w) * 2, r = Math.hypot(u, q); let a = Math.abs(Math.atan2(q, u)) % seg; a = Math.min(a, seg - a);
    const px = Math.cos(a) * r * 2.6, py = Math.sin(a) * r * 2.6, n = noise(px * 1.7 + k, py * 2.6 + noise(px + k, py * 2) * 1.8), line = Math.abs(Math.sin(n * 13 - r * 7)) < 0.12 ? 0.4 : 0, o = (y * w + x) * 4;
    im.data.set([...mix(ramp(st, clamp01(n * 1.2 - r * 0.1 + 0.02)), [255, 255, 255], line), 255], o); const f = 255 * clamp01(1 - r / 2.2); di.data.set([f, f, f, 255], o);
  }
  g.putImageData(im, 0, 0); e.putImageData(di, 0, 0); c.maxSize = 220;
  return { map: toTex(c), cyber: toTex(d, { srgb: false }) };
}
/** Fenster mit Farbschleier in der Farbe eines Raums */
export function veilWindow(color, k) {
  const c = new THREE.Color(color), hex = (q) => '#' + q.getHexString(), dark = c.clone().multiplyScalar(0.12), mid = c.clone().multiplyScalar(0.55).lerp(new THREE.Color(0x4a2a9a), 0.3), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.6);
  const [d, e] = makeCanvas(32, 96), g = e.createLinearGradient(0, 96, 0, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, '#222'); e.fillStyle = g; e.fillRect(0, 0, 32, 96);
  return { map: veil(90, 220, [[0, hex(dark)], [0.35, hex(mid)], [0.65, hex(c)], [0.9, hex(hi)], [1, '#ffffff']], k), cyber: toTex(d, { srgb: false }) };
}
