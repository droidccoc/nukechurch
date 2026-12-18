// Die Landschaft vor der Kirche: Nacht über der Sperrzone. Himmel mit Mond, Sternen und Polarlicht, am Horizont das Kraftwerk Morningstar-4,
// Strommasten, kahle Bäume, ein gepflasterter Weg mit acht Laternen, die beim Laden nacheinander angehen. Für Startbildschirm, Reboot und Ende.
import * as THREE from '../raum/three-raum.js';
import { glowPoints, hairlines, mergeParts, pipe, v3 } from '../raum/formen.js';
import { LITE } from '../grafik/tempo.js';

const FLOOR = -1.24, { lerp, smoothstep } = THREE.MathUtils;
export function buildOutside(uTime) {
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; }, S = (i) => { const h = Math.sin(i * 127.1 + 11.7) * 43758.5; return h - Math.floor(h); };
  // Himmel: Verlauf, Sterne, Mond mit Hof, Vorhänge aus Polarlicht. uDawn = Morgenrot, uP = Fortschritt
  const u = { uTime, uP: { value: 0 }, uDawn: { value: 0 }, uFly: { value: 0 }, uTint: { value: new THREE.Color('#8f7cf0') } };
  add(new THREE.PlaneGeometry(64, 34), new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, fog: false, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uP, uDawn, uFly; uniform vec3 uTint; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){
        float y = (vP.y + 7.) / 18.; vec3 night = mix(vec3(.16, .07, .3), vec3(.012, .016, .07), smoothstep(0., .75, y)), dawn = mix(vec3(1., .52, .36), vec3(.3, .22, .55), smoothstep(0., .8, y)); vec3 o = mix(night, dawn, uDawn);
        vec2 c = floor(vP * 3.2); float s = h(c), tw = .6 + .4 * sin(uTime * (1. + s * 3.) + s * 40.); o += step(.965, s) * smoothstep(.34, .0, length(fract(vP * 3.2) - .5)) * tw * (1. - uDawn) * smoothstep(.1, .4, y);
        // Polarlicht in drei Bahnen, kräftiger mit dem Fortschritt
        for (int k = 0; k < 3; k++) { float f = float(k), w = vP.y - 3.2 - f * 1.5 - 1.6 * n(vec2(vP.x * .16 + f * 7., uTime * .07 + f)) - .5 * sin(vP.x * .4 + uTime * .2 + f * 2.); float a = exp(-max(w, 0.) * .75) * smoothstep(-.25, .12, w) * (.55 + .45 * n(vec2(vP.x * 2.6 + f * 9., uTime * .5))); vec3 col = mix(vec3(.25, 1., .62), mix(uTint, vec3(1., .42, .78), f * .5), smoothstep(0., 2.6, w)); o += col * a * (.16 + .34 * uP) * (1. - uDawn * .8); }
        // Mond
        vec2 m = vP - vec2(-5.7, 4.3 - uDawn * 5.); float r = length(m), crater = n(m * 2.4) * .5 + n(m * 5.) * .3; o = mix(o, mix(vec3(1., .95, .82), vec3(1., .75, .6), uDawn) * (.72 + .4 * crater), smoothstep(1.28, 1.2, r)); o += vec3(.75, .72, 1.) * exp(-max(r - 1.2, 0.) * 1.15) * .4;
        // Dunst am Horizont
        o += mix(vec3(.42, .2, .5), vec3(1., .62, .4), uDawn) * exp(-abs(vP.y + 2.6) * .62) * (.5 + .3 * n(vec2(vP.x * .3 - uTime * .06, 2.))); o = mix(o, vec3(1.), uFly * uFly);
        gl_FragColor = vec4(o, 1.);
        #include <colorspace_fragment>
      }` }), 0, 3.4, -17).renderOrder = -9;
  const far = new THREE.MeshBasicMaterial({ color: '#1c1440' }), mid = new THREE.MeshBasicMaterial({ color: '#120e30' }), near = new THREE.MeshBasicMaterial({ color: '#0a0820' });
  // Kraftwerk: drei Kühltürme, Reaktorblock, Schornstein mit Warnlichtern
  const tower = (R, H) => new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector2(R * (0.62 + 0.38 * Math.abs(t - 0.68) ** 1.25 * 2.1), t * H); }), 26), T = [[4.6, 1.15, 2.9, -13], [6.9, 1.35, 3.4, -14.5], [-7.4, 1.2, 3, -14]];
  add(mergeParts([...T.map(([x, R, H, z]) => tower(R, H).translate(x, FLOOR - 0.2, z)), new THREE.BoxGeometry(2.6, 1.1, 1.4).translate(9.4, FLOOR + 0.4, -13.6), new THREE.CylinderGeometry(0.13, 0.2, 4.4, 10).translate(9, FLOOR + 2.4, -13.4), new THREE.BoxGeometry(1.8, 0.7, 1).translate(-4.9, FLOOR + 0.2, -13.2)]), far);
  const red = new THREE.MeshBasicMaterial({ color: '#ff4a3a' }); add(mergeParts([...T.flatMap(([x, R, H, z]) => [-1, 0, 1].map((k) => new THREE.SphereGeometry(0.07, 8, 6).translate(x + k * R * 0.62, FLOOR + H - 0.25, z + R * 0.75 * (k ? 0.5 : 1)))), new THREE.SphereGeometry(0.09, 8, 6).translate(9, FLOOR + 4.6, -13.3)]), red);
  const lit = new THREE.MeshBasicMaterial({ color: '#ffcf7a' }); add(mergeParts(Array.from({ length: 14 }, (_, i) => new THREE.BoxGeometry(0.1, 0.07, 0.02).translate(8.4 + (i % 5) * 0.46, FLOOR + 0.3 + Math.floor(i / 5) * 0.26, -12.88))), lit);
  const steam = T.map(([x, R, H, z], i) => Array.from({ length: LITE ? 3 : 5 }, (_, k) => ({ p: glowPoints(g, [v3(0, 0, 0)], '#cfc4ff', 3.2 + k * 0.7, 0.13), x, y: FLOOR + H, z, k, i }))).flat();
  // Hügel, Strommasten mit Leitungen, kahle Bäume
  const hill = (z, hgt, w, seed) => { const s = new THREE.Shape(); s.moveTo(-26, -3); for (let i = 0; i <= 40; i++) { const x = -26 + i * 1.3; s.lineTo(x, FLOOR + hgt * (0.35 + 0.65 * Math.abs(Math.sin(i * w + seed))) * smoothstep(Math.abs(x), 1, 6)); } s.lineTo(26, -3); s.closePath(); return new THREE.ShapeGeometry(s).translate(0, 0, z); };
  add(hill(-10.5, 1, 0.37, 1.2), mid); add(hill(-6, 0.55, 0.61, 4), near);
  const mast = (x, z, H) => mergeParts([pipe([v3(-0.16, 0, 0), v3(-0.06, H * 0.6, 0), v3(0, H, 0)], 0.022, 6, false, 4), pipe([v3(0.16, 0, 0), v3(0.06, H * 0.6, 0), v3(0, H, 0)], 0.022, 6, false, 4), ...[0.68, 0.82].map((k) => new THREE.BoxGeometry(H * 0.36, 0.03, 0.03).translate(0, H * k, 0)), ...[0.2, 0.4].map((k) => new THREE.BoxGeometry(0.3 - k * 0.4, 0.02, 0.02).translate(0, H * k, 0))]).translate(x, FLOOR, z), M = [[-9.5, -10, 3], [-5.9, -8.4, 2.9], [-3.9, -6.6, 2.7]]; add(mergeParts(M.map((m) => mast(...m))), mid);
  const wires = []; for (let i = 1; i < M.length; i++) [-0.17, 0.17].forEach((d) => [0.68, 0.82].forEach((k) => { const [a, b] = [M[i - 1], M[i]], p = (m) => v3(m[0] + d * m[2], FLOOR + m[2] * k, m[1]); let last = p(a); for (let n = 1; n <= 8; n++) { const q = p(a).lerp(p(b), n / 8); q.y -= Math.sin((n / 8) * Math.PI) * 0.35; wires.push(last, q); last = q; } })); hairlines(g, wires, 0x3a2f6a, 0.9);
  const tree = (x, z, H, seed) => { const out = [], grow = (from, a, len, r, d) => { const to = v3(from.x + Math.sin(a) * len, from.y + Math.cos(a) * len, from.z + (S(seed + d * 7) - 0.5) * 0.2); out.push(pipe([from, from.clone().lerp(to, 0.5).add(v3((S(seed + d) - 0.5) * len * 0.25, 0, 0)), to], r, 6, false, 5)); if (d < (LITE ? 3 : 4)) [-1, 1].forEach((s, i) => grow(to, a + s * (0.35 + S(seed + d * 3 + i) * 0.5), len * (0.62 + S(seed + i + d * 5) * 0.16), r * 0.62, d + 1)); }; grow(v3(x, FLOOR - 0.1, z), (S(seed) - 0.5) * 0.3, H, H * 0.07, 0); return out; };
  add(mergeParts([...tree(-3.1, -1.6, 0.95, 3), ...tree(3.3, -2, 1.05, 8), ...tree(-4.9, -4, 1.2, 14), ...tree(5.2, -4.4, 1.2, 21)]), near);
  // Boden mit Gras, gepflasterter Weg zum Tor, Pfützen
  add(new THREE.PlaneGeometry(40, 18).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, uP, uDawn; uniform vec3 uTint; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){
        float bend = sin(vW.z * .7) * .12, w = .52 + max(vW.z, 0.) * .06, x = vW.x - bend; vec3 grass = mix(vec3(.03, .035, .1), vec3(.07, .12, .16), n(vW.xz * 3.) * n(vW.xz * 9. + 4.)); grass = mix(grass, vec3(.34, .24, .22), uDawn * .7);
        vec2 q = vec2(x * 3.4, vW.z * 3.4); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5; float id = h(floor(q)), stone = smoothstep(.48, .38, max(abs(f.x), abs(f.y))); vec3 path = mix(vec3(.02, .018, .05), mix(vec3(.2, .17, .34), vec3(.34, .28, .46), id), stone);
        float on = smoothstep(w + .05, w - .03, abs(x) + (n(vW.xz * 5.) - .5) * .12); vec3 o = mix(grass, path, on);
        float door = exp(-abs(x) * 1.6) * smoothstep(4.6, -.2, vW.z) * uP; o += vec3(1., .62, .36) * door * (.12 + on * stone * .55);
        // Pfützen spiegeln Polarlicht und Mond
        float pud = smoothstep(.62, .7, n(vW.xz * 1.3 + 8.)); o = mix(o, mix(vec3(.12, .34, .36) * (.6 + uP), vec3(.9, .55, .45), uDawn) * (.7 + .3 * sin(vW.z * 20. + uTime)), pud * .75);
        float d = length(vW.xz - vec2(0., 3.)); o = mix(o, mix(vec3(.2, .1, .34), vec3(.85, .45, .38), uDawn), smoothstep(4., 11., d));
        gl_FragColor = vec4(o, 1.);
        #include <colorspace_fragment>
      }` }), 0, FLOOR - 0.005, -3);
  // Laternen am Weg, für jeden Raum eine, gehen von vorn nach hinten an. Zaun dazwischen
  const L = Array.from({ length: 8 }, (_, i) => { const s = i % 2 ? 1 : -1, z = 3.1 - (i >> 1) * 0.82; return [s * (0.86 + Math.max(0, z) * 0.06), z]; }), iron = new THREE.MeshBasicMaterial({ color: '#231d48' });
  add(mergeParts([...L.flatMap(([x, z]) => [new THREE.CylinderGeometry(0.014, 0.024, 0.62, 7).translate(x, FLOOR + 0.31, z), new THREE.ConeGeometry(0.07, 0.08, 6).translate(x, FLOOR + 0.8, z), new THREE.CylinderGeometry(0.05, 0.035, 0.02, 6).translate(x, FLOOR + 0.63, z)]), ...[-1, 1].flatMap((s) => Array.from({ length: LITE ? 12 : 22 }, (_, i) => new THREE.ConeGeometry(0.018, 0.34 + (i % 3) * 0.04, 5).translate(s * (1.3 + i * 0.17), FLOOR + 0.16, 0.9 - i * 0.05)))]), iron);
  const bulbs = L.map(([x, z], i) => { const m = new THREE.MeshBasicMaterial({ color: '#2a2244' }); add(new THREE.CylinderGeometry(0.045, 0.034, 0.12, 6), m, x, FLOOR + 0.7, z); return { m, glow: glowPoints(g, [v3(x, FLOOR + 0.7, z)], ['#9fd8ea', '#6f8fe0', '#ffcf6a', '#b49cf0', '#ff7a4a', '#ff8ad6', '#b6f05a', '#e6ecff'][i], 1.1, 0), c: new THREE.Color(['#9fd8ea', '#8fa8ff', '#ffcf6a', '#c8b0ff', '#ff8a5a', '#ff9ade', '#c8ff6a', '#ffffff'][i]) }; });
  const off = new THREE.Color('#2a2244'), fog = [0, 1, 2].map((i) => glowPoints(g, Array.from({ length: 7 }, (_, k) => v3(-6 + k * 2 + S(i * 9 + k), FLOOR + 0.15 + S(k + i) * 0.2, -2.6 + i * 1.1)), '#7a6ac8', 3, 0.1));
  return {
    g,
    /** p = Fortschritt, dawn = Morgenrot, fly = weiß beim Flug durchs Tor, tint = Farbe des Polarlichts */
    update(t, p, dawn = 0, fly = 0, tint = null) {
      u.uP.value = p; u.uDawn.value = dawn; u.uFly.value = fly; if (tint) u.uTint.value.copy(tint); far.color.set('#1c1440').lerp(new THREE.Color('#a8607a'), dawn * 0.8); mid.color.set('#120e30').lerp(new THREE.Color('#6a3a5a'), dawn * 0.8); near.color.set('#0a0820').lerp(new THREE.Color('#3a2040'), dawn * 0.7);
      red.color.set('#ff4a3a').multiplyScalar(0.35 + 0.75 * Math.max(0, Math.sin(t * 1.8)) ** 2); lit.color.setRGB(1, 0.8, 0.48).multiplyScalar(0.7 + 0.3 * Math.sin(t * 0.7));
      steam.forEach((s) => { const k = (s.k / 5 + t * 0.045 + s.i * 0.13) % 1; s.p.position.set(s.x + k * 1.9 + Math.sin(t * 0.4 + s.k) * 0.15, s.y + k * 2.6, s.z); s.p.material.opacity = Math.sin(k * Math.PI) * 0.17; });
      bulbs.forEach((b, i) => { const on = smoothstep(p * 8.6, i, i + 0.5), f = on * (0.9 + 0.1 * Math.sin(t * 9 + i * 3)); b.m.color.copy(off).lerp(b.c, f); b.glow.material.opacity = f * 0.5 * (1 - dawn * 0.5); }); fog.forEach((f, i) => { f.position.x = Math.sin(t * 0.12 + i * 2) * 1.2; f.material.opacity = 0.07 + 0.03 * Math.sin(t * 0.5 + i); });
    },
  };
}
