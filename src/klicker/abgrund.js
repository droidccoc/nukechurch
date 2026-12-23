// Tiefsee im Quest-Raum bei Schwester Hesper, passend zum Seher und zur Wiederbelebung: Lichtstrahlen fallen von oben durchs Wasser,
// auf dem Boden tanzen Lichtnetze, Quallen treiben langsam vorbei, an den Wänden wiegen sich leuchtende Stängel, Knochenrippen
// spannen sich wie ein Brustkorb über den Raum, hinten steigen Blasen auf. Maße wie die Kammer in main.js: Boden y, halbe Breite w, z von front bis back.
import * as THREE from '../raum/three-raum.js';
import { mergeParts, v3 } from '../raum/formen.js';

const { lerp } = THREE.MathUtils;
const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
/** Röhre mit abnehmender Dicke */
export function taper(pts, r0, r1, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, seg, 1, 7, false), p = geo.attributes.position, c = v3(0, 0, 0), q = v3(0, 0, 0);
  const { tubularSegments: S, radialSegments: Q } = geo.parameters;      // three-raum.js kann die Unterteilung am Handy verringern
  for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (Q + 1)) / S; curve.getPointAt(u, c); q.fromBufferAttribute(p, i).sub(c).multiplyScalar(lerp(r0, r1, u)).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals(); return geo;
}
/** Knochen wie beim Seher: hell und warm, kalter Rand */
export function boneLook() {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vV = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec3 vV; void main(){ vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(-vV); float l = .5 + .5 * dot(n, normalize(vec3(-.3, .75, .6))), f = 1. - abs(dot(n, v));
      vec3 c = mix(vec3(.16, .11, .06), vec3(.78, .66, .44), l) + vec3(.3, .7, 1.) * smoothstep(.55, .95, f) * .5; gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` });
}

export function buildAbyss({ y, w, h, front, back }) {
  const g = new THREE.Group(), uT = { value: 0 }, add = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; to.add(m); return m; }, len = front - back;
  // Lichtstrahlen von oben: schräge Bahnen, unten weich auslaufend
  const rayMat = new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vQ; void main(){ float d = abs(vQ.x - .5) * 2., a = (1. - d * d) * smoothstep(0., .9, vQ.y) * (.55 + .45 * sin(uT * .7 + vQ.x * 3.)); gl_FragColor = vec4(vec3(.35, .75, 1.) * a * .4, 1.); }' });
  const rays = [[-2.6, -5.2, 0.25], [-0.9, -4.4, 0.15], [1.4, -5.6, -0.2], [3, -3.4, -0.3], [-3.4, -2.6, 0.35], [0.4, -2.2, -0.1], [3.6, front - 1.2, -0.25], [-3.6, front - 1, 0.25]].map(([x, z, tilt], i) => { const m = add(new THREE.PlaneGeometry(0.7 + (i % 3) * 0.3, h + 3).translate(0, (h + 3) / 2, 0), rayMat); m.position.set(x, y, z); m.rotation.set(0, i * 0.7, tilt); m.userData.tilt = tilt; return m; });
  // Lichtnetz auf dem Boden, wie Sonnenlicht durch Wellen
  const caustic = add(new THREE.PlaneGeometry(2 * w, len).rotateX(-Math.PI / 2).translate(0, y + 0.015, (front + back) / 2), new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; varying vec2 vP;
      float cell(vec2 p){ p += vec2(sin(p.y * 1.3 + uT * .6), cos(p.x * 1.1 - uT * .5)) * .5; vec2 f = fract(p) - .5; return smoothstep(.36, .5, max(abs(f.x), abs(f.y)) + .08 * sin(uT + p.x)); }
      void main(){ vec2 p = vP * 1.4; float c = cell(p) * .6 + cell(p * 1.7 + 3.) * .4; gl_FragColor = vec4(vec3(.2, .6, 1.) * c * .35, 1.); }` }));
  // Knochenrippen wie ein Brustkorb, zwischen den Spiegelfenstern
  const bone = boneLook(), peak = h + w * 0.75;
  add(mergeParts([0.4, -3.3, -6.1].flatMap((z) => [-1, 1].flatMap((s) => [taper([v3(s * (w - 0.15), y, z), v3(s * (w - 0.2), y + h * 0.5, z + 0.1), v3(s * (w - 0.35), y + h, z + 0.15), v3(s * w * 0.55, y + h + w * 0.45, z + 0.1), v3(s * 0.25, y + peak - 0.15, z)], 0.16, 0.05, 30),
    ...[0.3, 0.55, 0.8].map((k) => taper([v3(s * (w - 0.2), y + h * k, z + 0.1), v3(s * (w - 0.7), y + h * k - 0.1, z + 0.25), v3(s * (w - 0.95), y + h * k - 0.45, z + 0.3)], 0.06, 0.01, 10))]))), bone);
  // Leuchtende Stängel an den Wänden, die Spitzen glühen
  const stalks = [], tips = glow('#6af0ff', 0.9);
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, z = lerp(front - 0.4, back + 0.6, Math.floor(i / 2) / 10) + (i % 3) * 0.2, L = 1.2 + ((i * 7) % 5) * 0.45, st = new THREE.Group(); st.position.set(s * (w - 0.6 - (i % 3) * 0.25), y, z); g.add(st);
    add(taper([v3(0, 0, 0), v3(-s * 0.1, L * 0.4, 0.05), v3(s * 0.08, L * 0.75, 0), v3(-s * 0.05, L, 0)], 0.05, 0.012, 14), bone, st); add(new THREE.SphereGeometry(0.05, 8, 6).translate(-s * 0.05, L, 0), i % 3 ? tips : glow('#ff5ab4', 0.9), st); stalks.push(st); }
  // Quallen treiben an den Seiten und hinten, weit weg vom Buch
  const jellies = [[-3.2, 2.2, -4.6, '#6af0ff'], [3.3, 1.4, -5.4, '#ff7ad8'], [-2.4, 3.6, -6, '#b48aff'], [2.6, 3.2, -3, '#6af0ff'], [0.6, 4.2, -6.1, '#ff7ad8'], [3.7, 2.4, front - 1.4, '#b48aff'], [-3.7, 2.8, front - 1.2, '#6af0ff']].map(([x, yy, z, c], i) => {
    const j = new THREE.Group(); j.userData = { x, y: y + yy + 1.7, z, i }; g.add(j); const s = 0.8 + (i % 2) * 0.4;
    add(new THREE.SphereGeometry(0.32 * s, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), glow(c, 0.45), j); add(new THREE.TorusGeometry(0.3 * s, 0.015, 4, 24).rotateX(Math.PI / 2), glow('#ffffff', 0.5), j);
    add(mergeParts(Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2; return taper([v3(Math.cos(a) * 0.22 * s, 0, Math.sin(a) * 0.22 * s), v3(Math.cos(a) * 0.18 * s, -0.4 * s, Math.sin(a) * 0.18 * s + 0.04), v3(Math.cos(a) * 0.25 * s, -0.9 * s, Math.sin(a) * 0.25 * s)], 0.012, 0.002, 12); })), glow(c, 0.5), j);
    return j; });
  // Blasen steigen hinten in zwei Säulen auf
  const B = 40, bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#bff4ff', 0.6), B), o = new THREE.Object3D(); bubbles.frustumCulled = false; g.add(bubbles);
  return {
    g,
    update(t) {
      uT.value = t;
      rays.forEach((m, i) => { m.rotation.z = m.userData.tilt + Math.sin(t * 0.2 + i) * 0.04; });
      stalks.forEach((s, i) => { s.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.08; s.rotation.x = Math.sin(t * 0.7 + i) * 0.06; });
      jellies.forEach((j) => { const { x, y: yy, z, i } = j.userData, beat = Math.sin(t * 1.6 + i * 1.3); j.position.set(x + Math.sin(t * 0.13 + i) * 0.6, yy + Math.sin(t * 0.3 + i * 2) * 0.5 + beat * 0.05, z + Math.cos(t * 0.11 + i) * 0.4); j.scale.set(1 + beat * 0.08, 1 - beat * 0.1, 1 + beat * 0.08); j.rotation.z = Math.sin(t * 0.4 + i) * 0.15; });
      for (let i = 0; i < B; i++) { const s = i % 2 ? 1 : -1, k = (t * 0.18 + i * 0.05) % 1; o.position.set(s * 2.8 + Math.sin(t * 2 + i) * 0.12, y + k * (h + 2), back + 1 + (i % 3) * 0.3); o.scale.setScalar(0.5 + (i % 4) * 0.25); o.updateMatrix(); bubbles.setMatrixAt(i, o.matrix); }
      bubbles.instanceMatrix.needsUpdate = true;
    },
  };
}
/** Staatsqualle (nach einem Bild des Nutzers): ein leuchtend oranger Stamm mit goldener Schwimmblase oben, daran gläserne Glocken
    abwechselnd links und rechts, unten ein flauschiger oranger Schweif. Steht senkrecht, Fuß bei y = 0, Höhe h. */
export function siphonophore(h = 3.6, seed = 0) {
  const g = new THREE.Group(), add = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const stem = add(taper([v3(0, h, 0), v3(0.03, h * 0.7, 0.02), v3(-0.02, h * 0.4, 0), v3(0.02, h * 0.22, 0.01)], 0.022, 0.014, 20), glow('#ff7a0a', 1));
  add(new THREE.SphereGeometry(0.07, 12, 8).scale(1, 1.2, 1).translate(0, h + 0.05, 0), glow('#ffb030', 0.95));
  add(new THREE.ConeGeometry(0.02, 0.1, 6).translate(0, h + 0.17, 0), glow('#fff4e0', 0.8));
  const cup = new THREE.LatheGeometry(Array.from({ length: 10 }, (_, i) => { const k = i / 9; return new THREE.Vector2(0.06 + Math.sin(k * Math.PI * 0.85) * 0.22, 0.4 * k); }), 16);
  const shell = glow('#7ab0ff', 0.12), rimMat = glow('#ff9a3a', 0.85), veins = glow('#ff7a1a', 0.5), bells = [], N = 9;
  for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, y = h - 0.25 - i * ((h * 0.72) / N), b = new THREE.Group(); b.position.set(s * 0.17, y, 0.02 * s); b.rotation.z = s * 1.25; b.userData = { s, i }; g.add(b);
    add(cup, shell, b); add(new THREE.TorusGeometry(0.07, 0.014, 5, 16).rotateX(Math.PI / 2), rimMat, b);
    add(taper([v3(0.04, 0.02, 0.1), v3(0.12, 0.16, 0.08), v3(0.06, 0.3, 0.04)], 0.006, 0.003, 8), veins, b); bells.push(b); }
  const tail = new THREE.Group(); g.add(tail);
  for (let i = 0; i < 26; i++) { const k = i / 25, a = i * 2.4 + seed; add(new THREE.SphereGeometry(0.045 * (1 - k * 0.5), 6, 4).scale(1.6, 0.7, 1).rotateZ(a).translate(Math.cos(a) * 0.06 * (1 - k), h * 0.22 - k * h * 0.2, Math.sin(a) * 0.06), glow(i % 3 ? '#ff6a1a' : '#ffb040', 0.75), tail); }
  return {
    g,
    update(t) {
      g.rotation.z = Math.sin(t * 0.5 + seed) * 0.03; tail.rotation.y = t * 0.4 + seed; stem.material.opacity = 0.75 + 0.2 * Math.sin(t * 1.7 + seed);
      bells.forEach((b) => { const p = Math.sin(t * 2.2 - b.userData.i * 0.5 + seed); b.scale.set(1 + p * 0.07, 1 - p * 0.09, 1 + p * 0.07); });
    },
  };
}
