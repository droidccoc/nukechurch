// Bausteine für Kirche und Krypta: Gewölbeprofile, Oberflächen, Wachstumsfenster, Membranen, Korallen, Wolken, Fader.
import * as THREE from './three-raum.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { METAL, alphaMask, clamp01, distance, invert, membrane, mix, noise, ramp, rgb, smooth, stops } from '../grafik/feld.js';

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

// verwischter Farbverlauf, der strahlenförmig um (cx, cy) zieht
export function aurora(W, H, list, cx, cy, k) {
  const st = stops(list);
  return (x, y) => {
    const dx = (x - cx) / W, dy = (y - cy) / W, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), ca = Math.cos(a), sa = Math.sin(a);
    const n = noise(ca * 2.1 + k, sa * 2.1 + r * 0.8 + k) * 0.66 + noise((x / W) * 2.3 + k * 3, (y / W) * 2.3) * 0.34;
    const l = 0.42 + 0.95 * noise(ca * 3.2 + 9 + k, sa * 3.2 + r * 1.3);
    const c = ramp(st, clamp01((n - 0.2) * 1.7));
    return [c[0] * l, c[1] * l, c[2] * l];
  };
}

/* Fenster: ein spiegelbildlich gewachsener Organismus mit Höhenlinien über einem verwischten Verlauf.
   cyber = Abstand zum Kern, damit im Shader Wellen nach außen laufen können. */
export const WINDOWS = {
  main: { bg: [[0, '#0b1030'], [0.2, '#0d5f74'], [0.42, '#8fb6c4'], [0.58, '#5a2a78'], [0.76, '#d3452a'], [0.9, '#f7a51e'], [1, '#ffe04a']], core: '#d8c81e', line: '#e2da6a', ink: '#232b6e', rim: [[0, '#4a3f9c'], [0.5, '#9a7fd0'], [0.8, '#d9b4d2'], [1, '#e6e4ea']] },
  red: { bg: [[0, '#14081e'], [0.3, '#8c1c3c'], [0.5, '#e8482a'], [0.7, '#5b3a9a'], [1, '#a8dcf5']], core: '#bfe23a', line: '#d7f08a', ink: '#0d3f4a', rim: [[0, '#0f6a6e'], [0.55, '#7fc6cf'], [1, '#e3f2f5']] },
  teal: { bg: [[0, '#06141c'], [0.3, '#0a4d52'], [0.55, '#3f7fd0'], [0.75, '#c45ab0'], [1, '#ffe04a']], core: '#ff8a2a', line: '#ffc27a', ink: '#4a0f3a', rim: [[0, '#8a2f86'], [0.55, '#d98ac4'], [1, '#f6e0ee']] },
};
export function growthTexture(W, H, pal, { cy = 0.43, arms, k = 0 }) {
  const [c, g] = makeCanvas(W, H), U = W / 100, cx = W / 2;
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round';
  const disc = (x, y, r) => [x, W - x].forEach((X) => { g.beginPath(); g.arc(X, y, r, 0, 7); g.fill(); });
  const link = (a, b, p, q, w) => { g.lineWidth = w; [(X) => X, (X) => W - X].forEach((m) => { g.beginPath(); g.moveTo(m(a), b); g.lineTo(m(p), q); g.stroke(); }); };
  const grow = (x, y, a, r, n, fork) => {
    for (let i = 0; i < n && r > U * 0.8; i++) {
      disc(x, y, r);
      const p = x + Math.cos(a) * r * 2.25, q = y + Math.sin(a) * r * 2.25;
      if (i < n - 1 && rnd() < 0.8) link(x, y, p, q, r * rr(0.2, 0.7));
      x = p; y = q; a += rr(-0.26, 0.26); r *= rr(0.92, 1);
      if (fork > 0 && i > 1 && rnd() < 0.15) grow(x, y, a + (rnd() < 0.5 ? -1 : 1) * rr(0.6, 1.1), r * 0.85, Math.ceil((n - i) * 0.7), fork - 1);
    }
  };
  arms.forEach(([a, r, n]) => grow(cx + U * 1.5, H * cy, a, r * U, n, 2));
  disc(cx, H * cy, U * 7);
  const m = alphaMask(g, W, H), out = distance(m, W, H), ins = distance(invert(m), W, H);
  const sky = aurora(W, H, pal.bg, cx, H * cy, 3.7 + k), core = rgb(pal.core), line = rgb(pal.line), ink = rgb(pal.ink), rim = stops(pal.rim);
  const im = g.createImageData(W, H), px = im.data, [kc, kg] = makeCanvas(W, H), ki = kg.createImageData(W, H), kp = ki.data, R1 = U * 5.5, R2 = U * 9, per = U * 1.2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4, wob = (noise(x / (U * 7), y / (U * 7)) - 0.5) * U * 5 + (noise(x / (U * 2), y / (U * 2)) - 0.5) * U * 1.2, d = out[i] + wob * smooth(0, U * 5, out[i]);
    const gx = (out[i + 1] || 0) - (out[i - 1] || 0), gy = (out[i + W] || 0) - (out[i - W] || 0), grain = (noise(x * 0.9, y * 0.9) - 0.5);
    let col;
    if (m[i]) { const e = smooth(U * 1.1, 0, ins[i]); col = mix(core, ink, e * 0.55); col = mix(col, [255, 255, 240], smooth(0.2, 1, noise(x / (U * 1.5), y / (U * 1.5))) * 0.14); }
    else if (d < R2) {
      const ph = (d / per) * 6.283, v = 0.5 + 0.5 * Math.sin(ph), fade = smooth(R1 * 0.45, R1, d), em = -(gx * 0.5 + gy * 0.8) * Math.cos(ph) * (1 - fade) * 46;
      col = mix(mix(ink, line, v), ramp(rim, clamp01((d - R1 * 0.5) / (R2 - R1 * 0.5))), fade);
      const s = em + grain * 46 * fade; col = [col[0] + s, col[1] + s, col[2] + s];
      if (d > R2 - U * 0.55) col = [232, 240, 242];
    } else {
      col = sky(x, y);
      const sh = smooth(R2 + U * 2.6, R2, d) * 0.85; col = mix(col, [4, 4, 14], d < R2 + U * 0.5 ? 1 : sh);
      const gr = U * 4.4, a = Math.abs((x + gr / 2) % gr - gr / 2), b = Math.abs((y + gr / 2) % gr - gr / 2);          // kleine Kreuze
      if (Math.min(a, b) < U * 0.14 && Math.max(a, b) < U * 0.8) col = mix(col, [255, 255, 255], 0.3);
      col = [col[0] + grain * 18, col[1] + grain * 18, col[2] + grain * 18];
    }
    const ex = Math.min(x, W - x) / U;                                         // feine Linien am Rand
    if (ex < 1.6) col = [8, 8, 18]; else if (ex > 3 && ex < 3.45) col = mix(col, [255, 255, 255], 0.7);
    px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255;
    kp[o] = kp[o + 1] = kp[o + 2] = m[i] ? 0 : 255 * clamp01(1 - d / R2); kp[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); kg.putImageData(ki, 0, 0);
  return { map: toTex(c), cyber: toTex(kc, { srgb: false }) };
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

/* ---------- Membran als flache, gespannte Haut im Raum ----------
   draw(g) zeichnet in Metern (x nach rechts, y nach oben, Ursprung = Mitte unten) */
export function skin(scene, { w, h, x = 0, y, z, draw, close, fill, gloss = 0, res = 44, back = true }) {
  const W = Math.round(w * res), H = Math.round(h * res);
  const c = membrane({ w: W, h: H, close: close * res, fill, gloss, edgeW: res * 0.025, draw: (g) => { g.setTransform(res, 0, 0, -res, W / 2, H); draw(g); g.setTransform(1, 0, 0, 1, 0, 0); } });
  const geo = new THREE.PlaneGeometry(w, h), map = toTex(c), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide }));
  m.position.set(x, y + h / 2, z); scene.add(m); shiny.push(m.material);
  if (back) { const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color: 0x10101c, alphaTest: 0.5, side: THREE.DoubleSide })); s.position.set(x, y + h / 2, z - 0.14); scene.add(s); }   // dunkle Rückseite gibt Dicke
  return m;
}

/* ---------- Koralle aus Perlen mit dunkler Kontur ---------- */
export function coral(scene, roots, size = 1) {
  const list = [], o = new THREE.Object3D(), STEP = TOUCH ? 0.19 : 0.145;
  roots.forEach(([x, y, z, arms, reach, thick]) => {
    const p0 = v3(x, y, z);
    arms.forEach(([dx, dy, dz]) => {
      const p = p0.clone(), d = v3(dx, dy, dz).normalize(), L = reach * rr(0.7, 1.15);
      for (let s = 0; s < L; s += STEP) {
        const t = s / L, R = thick * (1 - t * 0.75);
        for (let q = 0; q < 2 + (t < 0.35 ? 1 : 0); q++) list.push([p.x + rr(-R, R), p.y + rr(-R, R), p.z + rr(-R, R), rr(0.4, 1) * 0.105 * size * (1 - 0.45 * t)]);
        if (rnd() < 0.12) list.push([p.x + rr(-3, 3) * R, p.y + rr(-2, 3) * R, p.z + rr(-3, 3) * R, rr(0.3, 0.6) * 0.1 * size]);       // losgelöste Perlen
        d.x += rr(-0.12, 0.12); d.y += rr(-0.1, 0.13); d.z += rr(-0.12, 0.12); d.normalize(); p.addScaledVector(d, STEP);
      }
    });
  });
  const geo = new THREE.SphereGeometry(1, 8, 6), bead = new THREE.InstancedMesh(geo, shine('pearl'), list.length);
  const line = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x1f1440, side: THREE.BackSide }), list.length);
  list.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.scale.setScalar(r); o.updateMatrix(); bead.setMatrixAt(i, o.matrix); o.scale.setScalar(r + 0.035 * size); o.updateMatrix(); line.setMatrixAt(i, o.matrix); });
  [bead, line].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  return list.length;
}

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
export function ribbon(pts, width, turns, n = 90) {      // Satinband, das sich auf seinem Weg turns-mal dreht
  const c = new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), pos = [], idx = [], side = v3(0, 0, 0), up = v3(0, 0, 0), T = v3(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPointAt(t); c.getTangentAt(t, T); side.crossVectors(T, v3(0.2, 0.1, 1)).normalize(); up.crossVectors(T, side);
    const a = t * turns * Math.PI * 2, x = Math.cos(a) * width / 2, y = Math.sin(a) * width / 2;
    [-1, 1].forEach((s) => pos.push(p.x + s * (side.x * x + up.x * y), p.y + s * (side.y * x + up.y * y), p.z + s * (side.z * x + up.z * y)));
    if (i < n) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}
export function chain(a, b, r = 0.07) {
  const d = b.clone().sub(a), n = Math.max(2, Math.round(d.length() / (r * 2.5))), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()), L = a.distanceTo(b);
  return mergeParts(Array.from({ length: n }, (_, i) => { const p = a.clone().addScaledVector(d, ((i + 0.5) / n) * L); return new THREE.TorusGeometry(r, r * 0.3, 6, 12).scale(0.75, 1.35, 1).rotateY(i % 2 ? Math.PI / 2 : 0).applyQuaternion(q).translate(p.x, p.y, p.z); }));
}

/* ---------- Schmuckstück: schwarze Kugel im Tonperlenring, umgeben von Flechtwerk ---------- */
export function jewel(scale, { spikes = true } = {}) {
  const g = new THREE.Group(), parts = [], clay = [new THREE.TorusGeometry(1.0, 0.09, 10, 64), new THREE.TorusGeometry(1.0, 0.075, 10, 64).translate(0, 0, -0.16)];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; clay.push(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1, 0.8).translate(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0.1)); }
  const knot = (R, A, lobes, ph, r) => { const pts = []; for (let i = 0; i < 190; i++) { const t = (i / 190) * Math.PI * 4, q = (lobes / 2) * t + ph; pts.push(v3(Math.cos(t) * (R + A * Math.cos(q)), Math.sin(t) * (R + A * Math.cos(q)), 0.1 * Math.sin(q * 2 + 0.6) - 0.1)); } parts.push(pipe(pts, r, 230, true, 5)); };
  knot(1.48, 0.3, 11, 0, 0.085); knot(1.48, 0.3, 11, Math.PI, 0.06); knot(1.72, 0.24, 17, 0.6, 0.05);
  if (spikes) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2, big = i % 2 === 0, L = big ? 0.95 : 0.5, d = big ? 1.95 : 1.9;
    parts.push(new THREE.ConeGeometry(big ? 0.13 : 0.09, L, 10).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * (d + L / 2), Math.sin(a) * (d + L / 2), -0.08), new THREE.SphereGeometry(big ? 0.16 : 0.11, 12, 10).translate(Math.cos(a) * d, Math.sin(a) * d, -0.06));
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.92, 40, 28), shine('orb')), ring = new THREE.Mesh(mergeParts(clay), shine('clay')), lace = new THREE.Mesh(mergeParts(parts), shine('chrome'));
  g.add(orb, ring, lace); g.scale.setScalar(scale); g.userData = { ring, lace };
  return g;
}

/* ---------- Fader: grüne Bahn mit weißem Knopf, der langsam wandert ---------- */
export function faders(scene, list) {                    // list: [Mitte, Richtung (Länge = Weg), Normale]
  const tracks = [], rims = [], o = new THREE.Object3D(), q = new THREE.Quaternion();
  list.forEach(([p, d, n]) => {
    const L = d.length(); q.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize());
    tracks.push(new THREE.CapsuleGeometry(0.1, L, 5, 12).applyQuaternion(q).translate(p.x, p.y, p.z));
    rims.push(new THREE.CapsuleGeometry(0.135, L, 5, 12).applyQuaternion(q).translate(p.x - n.x * 0.06, p.y - n.y * 0.06, p.z - n.z * 0.06));
  });
  scene.add(new THREE.Mesh(mergeParts(tracks), new THREE.MeshBasicMaterial({ color: 0xa4cf2f })), new THREE.Mesh(mergeParts(rims), new THREE.MeshBasicMaterial({ color: 0x0c0c16 })));
  const part = (g, c) => { const k = g.toNonIndexed(); k.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k.attributes.position.count * 3).map((_, i) => c[i % 3]), 3)); return k; };
  const knob = mergeGeometries([part(new THREE.CylinderGeometry(0.215, 0.215, 0.1, 22), [0.02, 0.02, 0.04]), part(new THREE.CylinderGeometry(0.195, 0.195, 0.12, 22), [0.25, 0.3, 0.36]), part(new THREE.CylinderGeometry(0.15, 0.15, 0.15, 22), [1, 1, 1])]);
  const im = new THREE.InstancedMesh(knob, new THREE.MeshBasicMaterial({ vertexColors: true }), list.length);
  im.frustumCulled = false; scene.add(im);
  return (t) => {
    list.forEach(([p, d, n], i) => { const s = Math.sin(t * (0.22 + 0.05 * (i % 5)) + i * 1.9) * 0.5; o.position.copy(p).addScaledVector(d, s).addScaledVector(n, 0.07); o.quaternion.setFromUnitVectors(v3(0, 1, 0), n); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  };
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
