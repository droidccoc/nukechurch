// PS2-Grafik: kleine Texturen, wenige Dreiecke und die Bildausgabe mit 448 Zeilen.
import * as THREE from 'three';
import { MeshoptSimplifier as tool } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

/* ============ HIER STELLST DU DEN PS2-LOOK EIN ============ */
export const LOOK2 = {
  lines: 448,        // Bildzeilen (PS2: 448). Kleiner = gröber
  detail: 0.42,      // Rundungen der Räume: 1 = volle Zahl an Ecken
  texture: 128,      // größte Texturkante in Pixeln
  model: 1800,       // Dreiecke je Objekt (Original rund 20.000). Kleiner = kantiger
  colors: 31,        // Farbstufen je Kanal (16 Bit = 31)
  bloom: 0.42,       // Überstrahlen heller Stellen
  trail: 0.3,        // Nachziehen bei Bewegung
};
/* ========================================================== */

/** Verkleinert ein Bild auf PS2-Größe */
export function shrink(img, max = LOOK2.texture) {
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const plain = (t) => { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.anisotropy = 1; t.needsUpdate = true; return t; };
export const smallTexture = (c) => plain(new THREE.CanvasTexture(shrink(c)));

/* ---------- Objekte: wenig Dreiecke, kleine Texturen, einfaches Licht ---------- */
await tool.ready;
function coarse(geo) {
  const src = geo.attributes.position, n = src.count, pos = new Float32Array(n * 3), seen = new Map(), same = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const p = [src.getX(i), src.getY(i), src.getZ(i)], key = p.join(); pos.set(p, i * 3);
    if (!seen.has(key)) seen.set(key, i); same[i] = seen.get(key);
  }
  const ix = geo.index, all = Uint32Array.from({ length: ix ? ix.count : n }, (_, i) => (ix ? ix.getX(i) : i));
  if (all.length <= LOOK2.model * 3) return geo;
  const [idx] = tool.simplify(all, pos, 3, LOOK2.model * 3, 1);
  const out = new THREE.BufferGeometry();
  for (const name of ['uv', 'uv1', 'color']) if (geo.attributes[name]) out.setAttribute(name, geo.attributes[name]);
  // weiche Schattierung über die Nähte der Textur hinweg
  const N = new Float32Array(n * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    A.fromArray(pos, idx[i] * 3); B.fromArray(pos, idx[i + 1] * 3).sub(A); C.fromArray(pos, idx[i + 2] * 3).sub(A); B.cross(C);
    for (let k = 0; k < 3; k++) { const o = same[idx[i + k]] * 3; N[o] += B.x; N[o + 1] += B.y; N[o + 2] += B.z; }
  }
  for (let i = 0; i < n; i++) { const o = same[i] * 3; A.set(N[o], N[o + 1], N[o + 2]); if (same[i] === i) A.normalize(); A.toArray(N, i * 3); }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  return out;
}
const mats = new Map(), maps = new Map();
function oldMap(t) {
  if (!t?.image) return null;
  if (!maps.has(t)) {
    const n = smallTexture(t.image);
    n.flipY = t.flipY; n.colorSpace = t.colorSpace; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.channel = t.channel;
    n.offset.copy(t.offset); n.repeat.copy(t.repeat); n.rotation = t.rotation; n.center.copy(t.center);
    maps.set(t, n);
  }
  return maps.get(t);
}
function oldMaterial(m) {
  if (!m.isMeshStandardMaterial) return m;
  if (!mats.has(m)) mats.set(m, new THREE.MeshPhongMaterial({
    name: m.name, color: m.color.clone().multiplyScalar(0.6), map: oldMap(m.map), emissive: m.emissive, emissiveMap: oldMap(m.emissiveMap), emissiveIntensity: m.emissiveIntensity,
    vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, specular: 0x2c2c36, shininess: 18,
  }));
  return mats.get(m);
}
export function downgrade(obj) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.isSkinnedMesh && !o.morphTargetInfluences) o.geometry = coarse(o.geometry);
    o.material = Array.isArray(o.material) ? o.material.map(oldMaterial) : oldMaterial(o.material);
  });
  return obj;
}

/* ---------- Bildausgabe: 448 Zeilen, 16 Bit mit Punktraster, Überstrahlen, Nachziehen ---------- */
/** q = Anteil der Bildzeilen, siehe tempo.js */
export function screenSize(w, h, q = 1) {
  const L = LOOK2.lines * q, k = w >= h ? L / h : Math.max(L / h, (L * 0.75) / w);     // im Hochformat zählt die Breite
  return [Math.round(w * k), Math.round(h * k)];
}
export function makeScreen(renderer) {
  const size = new THREE.Vector2(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
  let now = null, old = null, fresh = true;
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tNow: { value: null }, tOld: { value: null }, uPx: { value: new THREE.Vector2() }, uTrail: { value: 0 }, uBloom: { value: LOOK2.bloom }, uSteps: { value: LOOK2.colors } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tNow, tOld; uniform vec2 uPx; uniform float uTrail, uBloom, uSteps; varying vec2 vUv;
      float bayer(vec2 p){ p = mod(floor(p), 4.); vec2 a = mod(p, 2.), b = floor(p / 2.);
        return (4. * (2. * abs(a.x - a.y) + a.y) + 2. * abs(b.x - b.y) + b.y) / 16. + .03125; }
      void main(){
        vec3 c = texture2D(tNow, vUv).rgb, g = vec3(0.);
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec3 s = texture2D(tNow, vUv + vec2(x, y) * uPx * 4.5).rgb; g += max(s - .5, 0.) * (3. - abs(float(x))) * (3. - abs(float(y))); }
        c = c + g / 81. * 2. * uBloom * (1. - c * .6);
        c = mix(c, texture2D(tOld, vUv).rgb, uTrail);
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .9) * .95 + vec3(.014, .016, .028);               // matter Fernsehton
        gl_FragColor = vec4(floor(c * uSteps + bayer(gl_FragCoord.xy)) / uSteps, 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; sc.add(quad);
  return () => {
    renderer.getDrawingBufferSize(size);
    if (!now || now.image.width !== size.x || now.image.height !== size.y) {
      now?.dispose(); old?.dispose();
      now = new THREE.FramebufferTexture(size.x, size.y); old = new THREE.FramebufferTexture(size.x, size.y);
      now.minFilter = now.magFilter = THREE.LinearFilter; mat.uniforms.tNow.value = now; mat.uniforms.tOld.value = old; mat.uniforms.uPx.value.set(1 / size.x, 1 / size.y); fresh = true;
    }
    renderer.copyFramebufferToTexture(now);
    mat.uniforms.uTrail.value = fresh ? 0 : LOOK2.trail; fresh = false;
    renderer.render(sc, cam);
    renderer.copyFramebufferToTexture(old);
  };
}
