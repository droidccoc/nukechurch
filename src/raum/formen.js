// Bausteine für alle Räume: Gewölbeprofile, Oberflächen, Glanz, Auge, Wolken, Röhren.
import * as THREE from './three-raum.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { METAL, noise } from '../grafik/feld.js';

const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;   // auf Handys mit weniger Perlen bauen
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const at = (geo, x, y, z) => geo.translate(x, y, z);

/* ---------- Spitzbogen: u = 0 (Scheitel) bis 1 (Kämpfer), in Vielfachen der halben Breite ---------- */
const RHO = 1.3;
export const pointed = (u) => Math.sqrt(Math.max(0, RHO * RHO - (Math.min(Math.abs(u), 1) + RHO - 1) ** 2));

/* ---------- fester Zufall, damit die Räume bei jedem Laden gleich aussehen ---------- */
let seed = 1;
export const resetSeed = (n) => { seed = n; };
export function rnd() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = (a) => a[Math.floor(rnd() * a.length)];

/* ---------- Geometrie ---------- */
export function lancetPath(w, h, Cls = THREE.Shape) {    // Spitzbogen, unten Mitte = (0, 0)
  const r = w / 2, sp = h - r * pointed(0), s = new Cls();
  s.moveTo(-r, 0); s.lineTo(-r, sp);
  for (let i = -15; i <= 16; i++) s.lineTo((i / 16) * r, sp + r * pointed(i / 16));
  s.lineTo(r, 0); s.closePath();
  return s;
}
export function roundPath(r, cy, Cls = THREE.Shape) {
  const s = new Cls();
  for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; i ? s.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r) : s.moveTo(r, cy); }
  return s;
}
export function bboxUV(geo) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y));
  return geo;
}
// alle Teile zu einem Mesh verschmelzen; mit uvSize läuft das Muster in Weltmaßen durch
export function mergeParts(parts, uvSize) {
  const geo = mergeGeometries(parts.map((p) => {
    const q = p.index ? p.toNonIndexed() : p;
    Object.keys(q.attributes).forEach((k) => { if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); });
    return q;
  }));
  if (!uvSize) return geo;
  const p = geo.attributes.position, uv = geo.attributes.uv, a = v3(0, 0, 0), b = v3(0, 0, 0), c = v3(0, 0, 0), e = v3(0, 0, 0), n = v3(0, 0, 0);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(e.subVectors(c, a));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    [a, b, c].forEach((v, k) => { const s = ay > ax && ay > az ? [v.x, v.z] : ax > az ? [v.z, v.y] : [v.x, v.y]; uv.setXY(i + k, s[0] / uvSize, s[1] / uvSize); });
  }
  return geo;
}

/* ---------- Texturen ---------- */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}
export function toTex(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Farbe läuft in Weltkoordinaten über die ganze Oberfläche (Druckverlauf), list = [[Position, Farbe], ...]
export function graded(mat, axis, list) {
  const c = new THREE.Color(), g = list.map(([p, hex]) => { c.set(hex); return [p, `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`]; });
  let code = `vec3 gr = ${g[0][1]};`;
  for (let i = 1; i < g.length; i++) code += ` gr = mix(gr, ${g[i][1]}, smoothstep(${g[i - 1][0].toFixed(3)}, ${g[i][0].toFixed(3)}, vWp.${axis}));`;
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <map_fragment>', `#include <map_fragment>\n${code}\ndiffuseColor.rgb *= gr * 1.9;`);
  };
  mat.customProgramCacheKey = () => code;
  return mat;
}

// Flächen aus abgerundeten Feldern mit Kreuzen, Punkten, Streifen und Noppen; dazu die Höhenkarte fürs Relief
export function panelTextures({ tones, cells = 4, patterns = ['', '', 'plus', 'dots', 'stripes', 'knobs'] }) {
  const S = 1024, [c, g] = makeCanvas(S, S), [b, h] = makeCanvas(S, S), u = S / cells, used = new Set();
  g.fillStyle = '#17151f'; g.fillRect(0, 0, S, S); h.fillStyle = '#303030'; h.fillRect(0, 0, S, S);
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    if (used.has(`${x},${y}`)) continue;
    let w = 1, n = 1;
    if (x < cells - 1 && !used.has(`${x + 1},${y}`) && rnd() < 0.42) w = 2;
    if (y < cells - 1 && rnd() < 0.42) n = 2;
    for (let i = 0; i < w; i++) for (let j = 0; j < n; j++) used.add(`${x + i},${y + j}`);
    const p = 4, X = x * u + p, Y = y * u + p, W = w * u - 2 * p, H = n * u - 2 * p, r = () => pick([6, 6, 40, u * 0.42]), rad = [r(), r(), r(), r()];
    const A = pick(tones), B = pick(tones), gr = rnd() < 0.5 ? g.createLinearGradient(X, Y, X, Y + H) : g.createLinearGradient(X, Y, X + W, Y);
    gr.addColorStop(0, A); gr.addColorStop(1, rnd() < 0.5 ? A : B);
    for (const k of [g, h]) { k.save(); k.beginPath(); k.roundRect(X, Y, W, H, rad); }
    g.fillStyle = gr; g.fill(); g.clip(); h.fillStyle = '#909090'; h.fill(); h.clip();
    const kind = pick(patterns), step = kind === 'knobs' ? 26 : kind === 'stripes' ? 18 : kind === 'dots' ? 11 : 42;
    for (let yy = Y + step / 2, row = 0; yy < Y + H; yy += step, row++) {
      if (kind === 'stripes') { g.fillStyle = 'rgba(8,10,30,.34)'; g.fillRect(X, yy, W, step / 2); continue; }
      for (let xx = X + step / 2 + (kind === 'knobs' && row % 2 ? step / 2 : 0); xx < X + W; xx += step) {
        if (kind === 'plus') { g.strokeStyle = 'rgba(150,220,235,.45)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(xx - 6, yy); g.lineTo(xx + 6, yy); g.moveTo(xx, yy - 6); g.lineTo(xx, yy + 6); g.stroke(); }
        if (kind === 'dots') { g.fillStyle = 'rgba(6,6,20,.5)'; g.beginPath(); g.arc(xx, yy, 2.3, 0, 7); g.fill(); }
        if (kind === 'knobs') {
          const q = g.createRadialGradient(xx - 3, yy - 4, 0, xx, yy, 9); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(0.5, 'rgba(60,60,80,.3)'); q.addColorStop(1, 'rgba(0,0,10,.6)');
          g.fillStyle = q; g.beginPath(); g.arc(xx, yy, 8.5, 0, 7); g.fill();
          const z = h.createRadialGradient(xx, yy, 0, xx, yy, 9); z.addColorStop(0, '#fff'); z.addColorStop(1, '#909090'); h.fillStyle = z; h.beginPath(); h.arc(xx, yy, 9, 0, 7); h.fill();
        }
      }
    }
    g.strokeStyle = '#08070e'; g.lineWidth = 7; g.beginPath(); g.roundRect(X, Y, W, H, rad); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(X + 5, Y + 5, W - 10, H - 10, rad.map((q) => Math.max(2, q - 4))); g.stroke();
    g.restore(); h.restore();
  }
  return { map: toTex(c, { repeat: true }), bumpMap: toTex(b, { srgb: false, repeat: true }) };
}

// Bodenmuster: Fliesen mit Viertelkreis-Streifen, zufällig gedreht. So entstehen endlose, verschlungene Bahnen
export function loopTextures(cells = 4) {
  const S = 1024, [c, g] = makeCanvas(S, S), u = S / cells;
  c.maxSize = 256;                                        // darf feiner sein als andere Texturen, sonst verschwimmen die Streifen
  const bands = [[0.35, '#12111a'], [0.28, '#b9bccb'], [0.19, '#1c1b27'], [0.12, '#8f92a8'], [0.045, '#16151f']];   // [halbe Breite, Farbe] von außen nach innen
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    g.save(); g.beginPath(); g.rect(x * u, y * u, u, u); g.clip();
    g.translate((x + 0.5) * u, (y + 0.5) * u); if (rnd() < 0.5) g.rotate(Math.PI / 2);
    g.fillStyle = '#4b4c60'; g.fillRect(-u / 2 - 1, -u / 2 - 1, u + 2, u + 2);
    [-1, 1].forEach((s) => bands.forEach(([w, col]) => { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.arc(s * u / 2, s * u / 2, u / 2, 0, 7); g.stroke(); }));
    g.restore();
  }
  const map = toTex(c, { repeat: true });
  map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;      // sonst flimmern die Streifen in der Ferne
  return { map };
}

export const glassMaterial = ({ uTime, uLevel }, tex, gain, phase) => new THREE.ShaderMaterial({
  uniforms: { map: { value: tex.map }, cyber: { value: tex.cyber }, uTime, uLevel, uGain: { value: gain }, uPhase: { value: phase } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D map, cyber; uniform float uTime, uLevel, uGain, uPhase; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(map, vUv).rgb; float d = texture2D(cyber, vUv).r;
      float wave = pow(.5 + .5 * sin(d * 24. + uTime * 1.1 + uPhase), 10.) * smoothstep(.02, .2, d);     // Wachstumswellen
      gl_FragColor = vec4((c * uGain + c * wave * .9) * mix(.35, 1., uLevel), 1.);
      #include <colorspace_fragment>
    }`,
});

/* ---------- Metalle und andere Glanzoberflächen (brauchen kein Licht) ---------- */
const matcaps = new Map(), shiny = [];
export function shine(name) {
  if (!matcaps.has(name)) {
    const S = 256, [c, g] = makeCanvas(S, S), im = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let nx = ((x + 0.5) / S) * 2 - 1, ny = 1 - ((y + 0.5) / S) * 2; const r = Math.hypot(nx, ny); if (r > 1) { nx /= r; ny /= r; }
      const col = METAL[name](nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))), o = (y * S + x) * 4;
      im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); matcaps.set(name, toTex(c));
  }
  const m = new THREE.MeshMatcapMaterial({ matcap: matcaps.get(name), side: THREE.DoubleSide });
  shiny.push(m); return m;
}
export const dimShine = (k) => shiny.forEach((m) => m.color.setScalar(k));

/* ---------- schwebende Wolkenschläuche ---------- */
export function clouds(scene, { uTime, uLevel }, paths, { low, high, rim, y0, y1, fog }) {
  const list = [], o = new THREE.Object3D();
  paths.forEach(([pts, R]) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), n = Math.round(c.getLength() / (R * (TOUCH ? 0.62 : 0.5)));
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n), r = R * (0.62 + 0.5 * noise(i * 0.35, R * 9)) * Math.min(1, 0.35 + 3 * Math.min(i / n, 1 - i / n));
      list.push([p.x, p.y, p.z, r]);
      for (let q = 0; q < 2; q++) list.push([p.x + rr(-0.8, 0.8) * r, p.y + rr(-0.75, 0.85) * r, p.z + rr(-0.6, 0.6) * r, r * rr(0.35, 0.65)]);
    }
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime, uLevel, cL: { value: new THREE.Color(low) }, cH: { value: new THREE.Color(high) }, cR: { value: new THREE.Color(rim) }, cF: { value: new THREE.Color(fog) }, uY: { value: new THREE.Vector2(y0, y1) } },
    vertexShader: `uniform float uTime; varying vec3 vN, vW;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vec3 c = instanceMatrix[3].xyz;
        w.xyz += vec3(sin(uTime * .21 + c.y * .8), sin(uTime * .27 + c.x * .6 + c.z * .3), cos(uTime * .19 + c.x * .5)) * vec3(.22, .2, .12);
        vN = normalize(mat3(instanceMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float uLevel; uniform vec3 cL, cH, cR, cF; uniform vec2 uY; varying vec3 vN, vW;
      void main(){
        vec3 q = vW * 5.5, n = normalize(vN + .34 * vec3(sin(q.y + sin(q.z * 1.3)), sin(q.z * 1.1 + sin(q.x)), sin(q.x * 1.2 + sin(q.y * .9)))), v = normalize(cameraPosition - vW);
        float rim = pow(1. - max(0., dot(normalize(vN), v)), 2.4), l = .3 + .7 * clamp(dot(n, normalize(vec3(-.5, .8, .35))) * .6 + .4, 0., 1.), d = distance(cameraPosition, vW);
        vec3 c = mix(cL, cH, smoothstep(uY.x, uY.y, vW.y + n.y * 1.1)) * l * 1.15 + cR * rim * .5;
        gl_FragColor = vec4(mix(c, cF, 1. - exp(-d * d * .00032)) * mix(.3, 1., uLevel), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mat, list.length);
  list.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.scale.setScalar(r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.frustumCulled = false; scene.add(im);
}

/* ---------- Röhren, Bänder, Ketten ---------- */
export const pipe = (pts, r, seg = 60, closed = false, sides = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), seg, r, sides, closed);
export function coil(map, w, h, rows, r) {               // Heizschlange in der Fläche w × h, map(u, v) -> Punkt im Raum
  const pts = [], R = h / rows / 2;
  for (let i = 0; i <= rows; i++) {
    const y = i * 2 * R - h / 2, dir = i % 2 ? -1 : 1;
    pts.push(map(-dir * (w / 2 - R), y), map(0, y), map(dir * (w / 2 - R), y));
    if (i < rows) for (let q = 1; q < 6; q++) { const a = -Math.PI / 2 + (q / 6) * Math.PI; pts.push(map(dir * (w / 2 - R + Math.cos(a) * R), y + R + Math.sin(a) * R)); }
  }
  return pipe(pts, r, pts.length * 4, false, 7);
}
/* ---------- Auge: schaut umher, springt von Punkt zu Punkt und blinzelt ---------- */
/** Auge, das sich umschaut und blinzelt. update(t, shut): shut = 0 bis 1 hält das Lid zu */
export function eyeball() {
  const dim = new THREE.Color(1, 1, 1), uDir = { value: v3(0, 0, 1) }, uLid = { value: 0 }, uWide = { value: 0 };
  const m = new THREE.ShaderMaterial({
    uniforms: { uDir, uLid, uWide, uDim: { value: dim } },
    vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uDir, uDim; uniform float uLid, uWide; varying vec3 vP, vN;
      void main(){
        vec3 n = normalize(vP), d = normalize(uDir), x = normalize(cross(vec3(0., 1., 0.), d)), y = cross(d, x);
        float r = acos(clamp(dot(n, d), -1., 1.)), a = atan(dot(n, y), dot(n, x)), pupil = .2 + uWide * .07;
        float vein = smoothstep(.07, 0., abs(sin(a * 6. + sin(r * 9. + a * 2.) * 1.2))) * smoothstep(.6, 1.3, r);
        vec3 c = mix(vec3(.93, .92, .86), vec3(.8, .25, .35), vein * .6);
        float streak = .5 + .5 * sin(a * 22. + sin(r * 30.) * 1.5);
        vec3 iris = mix(vec3(.35, .75, .12), vec3(.95, 1., .45), streak) * (.55 + smoothstep(.2, .5, r) * .7);
        c = mix(iris, c, smoothstep(.54, .57, r)); c *= 1. - .85 * smoothstep(.07, 0., abs(r - .55));
        c = mix(vec3(.01, .01, .03), c, smoothstep(pupil, pupil + .03, r));
        float light = .35 + .65 * clamp(dot(vN, normalize(vec3(-.35, .6, .8))), 0., 1.); c *= light;
        c += smoothstep(.17, .1, length(vN.xy - vec2(-.28, .38))) * .9 + smoothstep(.08, .04, length(vN.xy - vec2(.25, -.2))) * .4;
        float top = mix(.62 + uWide * .2, -.12, uLid) - n.x * n.x * .25, low = mix(-.66, -.14, uLid) + n.x * n.x * .2;
        float lid = max(smoothstep(top - .015, top + .015, n.y), smoothstep(low + .015, low - .015, n.y));
        float fold = .75 + .25 * sin((n.y - top) * 38.), edge = smoothstep(.09, 0., min(abs(n.y - top), abs(n.y - low)));
        c = mix(c, (vec3(.2, .1, .3) * fold + vec3(.75, .6, .85) * pow(max(vN.z, 0.), 6.) * .25) * (light + .35) + edge * vec3(.3, .22, .34), lid);
        gl_FragColor = vec4(c * uDim, 1.);
        #include <colorspace_fragment>
      }`,
  });
  m.color = dim; shiny.push(m);                                         // wird mit dem übrigen Metall abgedunkelt
  const from = v3(0, 0, 1), to = v3(0, 0, 1); let k = 1, next = 1, blink = 2 + Math.random() * 3, lidT = 9, last = 0;
  return { material: m, update(t, shut = 0) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t; next -= dt; blink -= dt; k = Math.min(1, k + dt * 9); lidT += dt;
    if (next < 0) { from.copy(uDir.value); const home = Math.random() < 0.35; to.set(home ? 0 : (Math.random() - 0.5) * 1.5, home ? -0.1 : (Math.random() - 0.55) * 0.9, 1).normalize(); k = 0; next = 0.5 + Math.random() * 2.2; if (Math.random() < 0.2) blink = 0; }
    if (blink < 0) { lidT = 0; blink = Math.random() < 0.2 ? 0.35 : 2.2 + Math.random() * 4; }
    uDir.value.lerpVectors(from, to, k * k * (3 - 2 * k)).normalize(); uWide.value = 0.5 + 0.5 * Math.sin(t * 0.7);
    uLid.value = Math.max(shut, lidT < 0.09 ? lidT / 0.09 : Math.max(0, 1 - (lidT - 0.13) / 0.16));
  } };
}

/* ---------- Auge im Perlenring, umgeben von zwei Blütenkränzen aus Spitzbögen ---------- */
export function jewel(scale) {
  const g = new THREE.Group(), pearls = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; return new THREE.SphereGeometry(i % 2 ? 0.11 : 0.085, 10, 8).translate(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.06); });
  const petals = (n, r, w, h, t, off) => mergeParts(Array.from({ length: n }, (_, i) => pipe(lancetPath(w, h).getPoints().slice(0, -1).map((q) => v3(q.x, q.y + r, -0.1)), t, 24, true, 6).rotateZ(((i + off) / n) * Math.PI * 2)));
  const eye = eyeball(), orb = new THREE.Mesh(new THREE.SphereGeometry(0.92, 60, 40), eye.material), ring = new THREE.Mesh(mergeParts(pearls), shine('pearl')), lace = new THREE.Group(), outer = new THREE.Mesh(petals(12, 1.5, 0.66, 1.15, 0.05, 0.5), shine('gold'));
  lace.add(new THREE.Mesh(petals(12, 1.12, 0.5, 0.8, 0.055, 0), shine('chrome')), outer);
  g.add(orb, ring, lace); g.scale.setScalar(scale); g.userData = { ring, lace, look: (t) => { eye.update(t); outer.rotation.z = -t * 0.12; } };
  return g;
}

export function hairlines(scene, segs, color, opacity) { // haarfeine Rasterlinien, segs = [Vector3, Vector3, ...]
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  scene.add(l); return l;
}
let dotTex = null;
export function glowPoints(scene, list, color, size, opacity) {
  if (!dotTex) { const [c, g] = makeCanvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); dotTex = toTex(c); }
  const p = new THREE.Points(new THREE.BufferGeometry().setFromPoints(list), new THREE.PointsMaterial({ map: dotTex, color, size, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
}
