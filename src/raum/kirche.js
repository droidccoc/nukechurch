import * as THREE from './three-raum.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01, mix, noise } from '../grafik/feld.js';
import { WINDOWS, at, aurora, bboxUV, chain, clouds, coil, coral, dimShine, faders, glassMaterial, glowPoints, graded, growthTexture, hairlines, jewel, lancetPath, loopTextures, makeCanvas, mergeParts, panelTextures, pipe, pointed, resetSeed, ribbon, rnd, roundPath, rr, shine, skin, toTex, v3 } from './formen.js';
import { buildDoor } from './tuer.js';

/* ============ HIER STELLST DU DIE KIRCHE EIN ============ */
export const CFG = {
  brightness: 1.0,        // Helligkeit des Raums
  rays: 1.0,              // Stärke der Lichtbahnen
  fog: 0.017,             // Dunst
  fogColor: 0x12101f,
  // Farbverlauf der Wände von unten nach oben: [Höhe in Metern, Farbe]
  walls: [[-1.7, '#f0683a'], [1.6, '#94436f'], [5.2, '#5f55a0'], [9, '#2f6478'], [13.5, '#122a33']],
  // Farbverlauf des Bodens von hinten (Altar) nach vorn
  floor: [[-28, '#124238'], [-16, '#221f48'], [-6, '#55449a'], [2, '#9583c4'], [9, '#cfc8de']],
  skin: [[0, '#b4e2f7'], [1, '#86c6ec']],       // Membran im Mittelschiff
  clouds: { low: '#a03a1c', high: '#5f8f7c', rim: '#b8f5da' },
  figures: true,          // Gestalten an den Fenstern
};
/* ======================================================== */

export const FLOOR_Y = -1.7;
export const HATCH = { w: 1.9, z0: 2, z1: -4.2 };   // Luke zur Krypta: halbe Breite, vorderer und hinterer Rand
const R = 6, SPRING = 6.3, BAY = 6;                 // halbe Breite, Kämpferhöhe, Jochlänge
const BAY_Z = [6, 0, -6, -12, -18, -24, -30];       // Mitten der Joche
const Z_BACK = 9, Z_FRONT = -33, LEN = Z_BACK - Z_FRONT, ZMID = (Z_BACK + Z_FRONT) / 2, WALL_D = 0.8;
const APEX = SPRING + R * pointed(0);
const UP = v3(0, 1, 0);

export function buildChurch() {
  resetSeed(1337);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(CFG.fogColor, CFG.fog);
  const uTime = { value: 0 }, uLevel = { value: 1 }, fx = { uTime, uLevel };
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };

  /* ---------- Oberflächen ---------- */
  const wallTex = panelTextures({ tones: ['#a2a4ba', '#74768e', '#c9ccd9', '#54546a', '#33313f'] });
  const floorTex = loopTextures();
  const panel = graded(new THREE.MeshStandardMaterial({ ...wallTex, bumpScale: 3, roughness: 0.55, metalness: 0.25 }), 'y', CFG.walls);
  const slab = graded(new THREE.MeshStandardMaterial({ ...floorTex, bumpScale: 2, roughness: 0.38, metalness: 0.2 }), 'z', CFG.floor);
  const panels = [], oils = [], steels = [], chromes = [];

  /* ---------- Mauern mit Fensteröffnungen ---------- */
  const wallH = APEX - FLOOR_Y + 0.4, SIDE = { w: 2.7, h: 8.4, y: 0.1 }, HERO = { w: 5.8, h: 11.6, y: 0.9 }, Y = (y) => y - FLOOR_Y;
  function place(geo, side, z) {                          // Vorderseite liegt lokal bei z = 0
    if (side === 'L') return at(geo.rotateY(Math.PI / 2), -R, FLOOR_Y, z);
    if (side === 'R') return at(geo.rotateY(-Math.PI / 2), R, FLOOR_Y, z);
    if (side === 'B') return at(geo.rotateY(Math.PI), 0, FLOOR_Y, Z_BACK);
    return at(geo, 0, FLOOR_Y, Z_FRONT);
  }
  function wall(width, side, z, win) {
    const s = new THREE.Shape([[-width / 2, 0], [width / 2, 0], [width / 2, wallH], [-width / 2, wallH]].map((p) => new THREE.Vector2(...p)));
    const path = (grow, Cls) => {
      if (win.r) return roundPath(win.r + grow, Y(win.y), Cls);
      const moved = new Cls();
      lancetPath(win.w + grow * 2, win.h + grow * 2).getPoints().forEach((p, i) => moved[i ? 'lineTo' : 'moveTo'](p.x, p.y + Y(win.y) - grow));
      return moved;
    };
    s.holes.push(path(0, THREE.Path));
    panels.push(place(at(new THREE.ExtrudeGeometry(s, { depth: WALL_D, bevelEnabled: false }), 0, 0, -WALL_D), side, z));
    const f = path(0.2, THREE.Shape); f.holes.push(path(-0.05, THREE.Path));
    steels.push(place(new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 }), side, z));
  }
  BAY_Z.forEach((z) => { wall(BAY, 'L', z, SIDE); wall(BAY, 'R', z, SIDE); });
  wall(2 * R, 'F', 0, HERO);
  wall(2 * R, 'B', 0, { r: 2.6, y: 7.4 });

  /* ---------- Gewölbe mit Rippen aus dunklem Ölglanz ---------- */
  const vaultY = (x, dz) => SPRING + R * Math.max(pointed(x / R), pointed(dz / (BAY / 2)));
  BAY_Z.forEach((z0) => {
    const g = new THREE.PlaneGeometry(2 * R, BAY, 28, 18).rotateX(Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, vaultY(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); panels.push(at(g, 0, 0, z0));
    const rib = (fn, r) => oils.push(pipe(Array.from({ length: 33 }, (_, i) => fn(i / 16 - 1)), r, 48, false, 10));
    [-1, 1].forEach((s) => rib((t) => v3(t * R, SPRING + R * pointed(t) - 0.05, z0 + s * t * BAY / 2), 0.13));
    rib((t) => v3(t * R, SPRING + R * pointed(t) - 0.1, z0 + BAY / 2), 0.27);
    chromes.push(at(new THREE.SphereGeometry(0.42, 18, 12), 0, APEX - 0.1, z0));
  });
  const colZ = [...BAY_Z.map((z) => z + BAY / 2), Z_FRONT], h0 = SPRING - FLOOR_Y, slots = [];
  colZ.forEach((z) => [-1, 1].forEach((s) => {
    const x = s * (R - 0.08), rod = (list, r, dx, dz) => list.push(at(new THREE.CylinderGeometry(r, r, h0, 14), x - s * dx, FLOOR_Y + h0 / 2, z + dz));
    panels.push(at(new THREE.CylinderGeometry(0.42, 0.42, h0, 20, 6), x - s * 0.1, FLOOR_Y + h0 / 2, z));
    rod(oils, 0.17, 0.32, 0.44); rod(oils, 0.17, 0.32, -0.44);
    steels.push(at(new THREE.SphereGeometry(0.72, 20, 14).scale(1, 0.55, 1), x, SPRING - 0.05, z), at(new THREE.CylinderGeometry(0.62, 0.8, 0.5, 20), x, FLOOR_Y + 0.25, z));
    if (Math.abs(z - 9) > 0.1 && z > Z_FRONT) slots.push([v3(s * 5.36, 2.5, z), v3(0, 2.3, 0), v3(-s, 0, 0)]);
  }));

  /* ---------- Altarraum und Boden ---------- */
  panels.push(at(new THREE.BoxGeometry(2 * R, 0.3, 7), 0, FLOOR_Y + 0.15, -29.5), at(new THREE.BoxGeometry(8, 0.3, 4.5), 0, FLOOR_Y + 0.45, -30.7));
  steels.push(at(new THREE.CapsuleGeometry(0.5, 2.6, 8, 20).rotateZ(Math.PI / 2).scale(1, 1, 0.8), 0, FLOOR_Y + 1.3, -30.8));
  [-1, 0, 1].forEach((i) => slots.push([v3(i * 0.95, FLOOR_Y + 1.3, -30.36), v3(0.42, 0, 0), v3(0, 0, 1)]));
  const tile = (x0, x1, z0, z1) => at(new THREE.PlaneGeometry(x1 - x0, z0 - z1).rotateX(-Math.PI / 2), (x0 + x1) / 2, FLOOR_Y, (z0 + z1) / 2), H = HATCH;
  add(mergeParts([tile(-R, R, Z_BACK, H.z0), tile(-R, R, H.z1, Z_FRONT), tile(-R, -H.w, H.z0, H.z1), tile(H.w, R, H.z0, H.z1)], 5.5), slab);
  // Luke: zwei Platten mit einem Achteck aus verwischter Farbe, das sich beim Öffnen teilt
  const HL = H.z0 - H.z1, [hc, hg] = makeCanvas(380, 620);
  { const im = hg.createImageData(380, 620), sky = aurora(380, 620, WINDOWS.main.bg, 250, 240, 11);
    for (let y = 0; y < 620; y++) for (let x = 0; x < 380; x++) {
      const ax = Math.abs(x - 190), ay = Math.abs(y - 310), e = Math.min(182 - ax, 302 - ay, (400 - ax - ay) * 0.707), o = (y * 380 + x) * 4, k = (noise(x * 0.9, y * 0.9) - 0.5) * 22;
      let c = e > 0 ? sky(x, y) : [40, 38, 54];
      if (e > 5 && e < 6.6) c = mix(c, [255, 255, 255], 0.7);
      if (Math.abs(e) < 2) c = [8, 8, 16];
      const px = Math.abs((x + 10) % 20 - 10), py = Math.abs((y + 10) % 20 - 10); if (Math.min(px, py) < 0.8 && Math.max(px, py) < 3.5) c = mix(c, [255, 255, 255], 0.28);
      im.data[o] = c[0] + k; im.data[o + 1] = c[1] + k; im.data[o + 2] = c[2] + k; im.data[o + 3] = 255;
    }
    hg.putImageData(im, 0, 0); }
  const hatchTex = toTex(hc), doorMat = new THREE.MeshStandardMaterial({ map: hatchTex, emissiveMap: hatchTex, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.35, metalness: 0.1 });
  const doors = [-1, 1].map((s) => {
    const g = at(new THREE.BoxGeometry(H.w, 0.28, HL), s * H.w / 2, FLOOR_Y - 0.14, (H.z0 + H.z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + H.w) / (2 * H.w), (H.z0 - p.getZ(i)) / HL);
    return add(g, doorMat);
  });
  const corner = [[-H.w, H.z0], [H.w, H.z0], [H.w, H.z1], [-H.w, H.z1]];
  corner.forEach(([x, z], i) => { const [a, b] = corner[(i + 1) % 4]; chromes.push(pipe([v3(x, FLOOR_Y, z), v3((x + a) / 2, FLOOR_Y, (z + b) / 2), v3(a, FLOOR_Y, b)], 0.06, 8)); });
  // haarfeine Linien: rote Diagonalen am Boden, weißes Raster an der Stirnwand
  const red = [], free = (x, z) => Math.abs(x) > H.w + 0.05 || z > H.z0 || z < H.z1, yL = FLOOR_Y + 0.02;
  for (let z0 = Z_FRONT - 12; z0 < Z_BACK + 12; z0 += 3) [-1, 1].forEach((s) => { for (let x = -R; x < R; x += 0.25) { const z = z0 + s * x, q = z + s * 0.25; if (z > -26 && q > -26 && z < Z_BACK && q < Z_BACK && free(x, z) && free(x + 0.25, q)) red.push(v3(x, yL, z), v3(x + 0.25, yL, q)); } });
  hairlines(scene, red, 0xff3a24, 0.75);
  const grid = [], inWin = (x, y) => { const u = Math.abs(x) / (HERO.w / 2 + 0.3); return u < 1 && y < HERO.y + HERO.h + 0.3 - (HERO.w / 2 + 0.3) * (pointed(0) - pointed(u)); }, zg = Z_FRONT + 0.03;
  for (let i = -6; i <= 6; i++) for (let y = FLOOR_Y; y < APEX; y += 0.25) { if (!inWin(i, y) && !inWin(i, y + 0.25)) grid.push(v3(i, y, zg), v3(i, y + 0.25, zg)); }
  for (let y = FLOOR_Y + 1; y < APEX; y += 1) for (let x = -R; x < R; x += 0.25) if (!inWin(x, y) && !inWin(x + 0.25, y)) grid.push(v3(x, y, zg), v3(x + 0.25, y, zg));
  hairlines(scene, grid, 0xffffff, 0.4);

  /* ---------- Fenster ---------- */
  const glassTex = {
    main: growthTexture(512, 1024, WINDOWS.main, { cy: 0.526, arms: [[-1.45, 3.4, 13], [-0.75, 2.8, 6], [0.7, 2.8, 6], [1.45, 3.6, 12]] }),
    red: growthTexture(256, 796, WINDOWS.red, { cy: 0.5, k: 2, arms: [[-1.35, 4.6, 12], [1.35, 4.6, 12]] }),
    teal: growthTexture(256, 796, WINDOWS.teal, { cy: 0.34, k: 5, arms: [[-1.1, 4, 6], [1.5, 4.8, 16]] }),
  };
  const sideTex = (i) => (i % 2 ? glassTex.red : glassTex.teal);
  BAY_Z.forEach((z, i) => ['L', 'R'].forEach((side, k) => add(place(at(bboxUV(new THREE.ShapeGeometry(lancetPath(SIDE.w, SIDE.h))), 0, Y(SIDE.y), -0.35), side, z), glassMaterial(fx, sideTex(i + k), side === 'L' ? 1.1 : 0.62, i * 1.3 + k))));
  add(place(at(bboxUV(new THREE.ShapeGeometry(lancetPath(HERO.w, HERO.h))), 0, Y(HERO.y), -0.35), 'F'), glassMaterial(fx, glassTex.main, 1.15, 0));
  { const g = bboxUV(new THREE.ShapeGeometry(roundPath(2.6, 0))), uv = g.attributes.uv;          // Rosette hinten
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 0.224 + uv.getY(i) * 0.5);
    add(place(at(g, 0, Y(7.4), -0.35), 'B'), glassMaterial(fx, glassTex.main, 0.95, 2)); }
  const gate = buildDoor({ fx, glassTex }); gate.group.position.set(0, FLOOR_Y, Z_BACK); gate.group.rotation.y = Math.PI; scene.add(gate.group);   // Portal darunter: src/raum/tuer.js

  /* ---------- Lichtbahnen und Farbflecken auf dem Boden ---------- */
  const rayMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uLevel, uGain: { value: CFG.rays } },
    vertexShader: `attribute vec3 tint; attribute float phase; varying vec2 vUv; varying vec3 vT; varying float vP, vD;
      void main(){ vUv = uv; vT = tint; vP = phase; vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uLevel, uGain; varying vec2 vUv; varying vec3 vT; varying float vP, vD;
      void main(){
        float v = vUv.y * 9. + vP * 5., streak = .5 + .28 * sin(v * 2.1 + uTime * .12) + .22 * sin(v * 5.3 - uTime * .17 + vP);
        float a = streak * smoothstep(0., .18, vUv.y) * smoothstep(1., .82, vUv.y) * pow(1. - vUv.x, 1.15) * smoothstep(0., .04, vUv.x);
        a *= smoothstep(1.5, 6., vD) * (.85 + .15 * sin(uTime * .5 + vP * 3.)) * exp(-vD * .012);
        gl_FragColor = vec4(vT * a * uGain * mix(.3, 1., uLevel), 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const sheets = [];
  function sheet(w0, w1, f0, f1, color, k) {              // Fensterkante w0-w1, Bodenkante f0-f1
    const g = new THREE.PlaneGeometry(1, 1, 6, 6), p = g.attributes.position, uv = g.attributes.uv, a = v3(0, 0, 0), b = v3(0, 0, 0), c = new THREE.Color(color).multiplyScalar(k);
    const tint = new Float32Array(p.count * 3), phase = new Float32Array(p.count).fill(rnd() * 6);
    for (let i = 0; i < p.count; i++) { a.lerpVectors(w0, w1, uv.getY(i)); b.lerpVectors(f0, f1, uv.getY(i)); a.lerp(b, uv.getX(i)); p.setXYZ(i, a.x, a.y, a.z); tint.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); g.setAttribute('phase', new THREE.BufferAttribute(phase, 1)); sheets.push(g);
  }
  const patchMat = (tex, k) => new THREE.ShaderMaterial({
    uniforms: { map: { value: tex.map }, uLevel, uK: { value: k } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uLevel, uK; varying vec2 vUv;
      void main(){
        float e = smoothstep(0., .2, vUv.x) * smoothstep(1., .8, vUv.x) * smoothstep(0., .1, vUv.y) * smoothstep(1., .65, vUv.y);
        gl_FragColor = vec4(texture2D(map, vUv, 2.).rgb * e * uK * mix(.3, 1., uLevel), 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide,
  });
  const land = (y, z) => { const t = (y - FLOOR_Y) / 1.3; return v3(-R + t, FLOOR_Y + 0.025, z - t * 0.22); }, COLS = [0xa8dcf5, 0xd98ac4, 0xffa04a], PATCH = 0.3;
  let hatchPatch = null;
  BAY_Z.forEach((z, i) => {
    const y0 = SIDE.y + 0.2, y1 = SIDE.y + SIDE.h - 0.4;
    for (let s = -2; s <= 2; s++) { const q = z + s * 0.5, yt = y1 - Math.abs(s) * 0.7; sheet(v3(-R + 0.1, y0, q), v3(-R + 0.1, yt, q), land(y0, q), land(yt, q), COLS[(i + s + 3) % 3], 0.013); }
    const g = new THREE.PlaneGeometry(1, 1, 1, 8), p = g.attributes.position, uv = g.attributes.uv;
    for (let q = 0; q < p.count; q++) { const l = land(SIDE.y + uv.getY(q) * SIDE.h, z + (0.5 - uv.getX(q)) * SIDE.w); p.setXYZ(q, l.x, l.y, l.z); }
    const m = add(g, patchMat(sideTex(i), PATCH)); if (z === 0) hatchPatch = m;     // liegt auf der Luke und verschwindet beim Öffnen
  });
  for (let s = 0; s < 6; s++) { const y = 3 + s * 1.5, zf = -27 + s * 2.6, w = Math.min(2.6, (12.6 - y) * 0.75); sheet(v3(-w, y, Z_FRONT + 0.1), v3(w, y, Z_FRONT + 0.1), v3(-w * 1.7, FLOOR_Y, zf), v3(w * 1.7, FLOOR_Y, zf), [0xffb45a, 0xd98ac4, 0xa8dcf5][s % 3], 0.015); }
  const rays = add(mergeGeometries(sheets), rayMat); rays.frustumCulled = false; rays.renderOrder = 5;

  /* ---------- Membranen, Schmuckstück, Heizschlangen, Bänder ---------- */
  const spoke = (g, x, y, a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
  const HH = APEX - FLOOR_Y + 0.2;
  skin(scene, { w: 2 * R, h: HH, y: FLOOR_Y, z: -20.6, close: 0.62, fill: CFG.skin, draw: (g) => {          // Ring mit Speichen quer durchs Schiff
    const cy = Y(6.4), r = 4.05; g.lineWidth = 0.3; g.beginPath(); g.arc(0, cy, r, 0, 7); g.stroke();
    [0.12, 0.5, 0.86, 1.22, 1.75, 2.1, 2.62, 3.0, 3.42, 3.95, 5.5, 5.95].forEach((a, i) => spoke(g, Math.cos(a) * r, cy + Math.sin(a) * r, a + (i % 2 ? 0.16 : -0.12), 9, 0.1));
    g.lineWidth = 0.26; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(s * 4.3, 0); g.lineTo(s * 4.3, cy - 0.4); g.stroke(); });
  } });
  skin(scene, { w: 2 * R, h: HH, y: FLOOR_Y, z: -8.6, close: 0.8, gloss: 1.1, fill: [[0, '#6f8fe0'], [0.5, '#3b3da6'], [1, '#241c66']], draw: (g) => {   // glänzende Fäden aus den Ecken
    [-1, 1].forEach((s) => { g.lineWidth = 0.3; g.beginPath(); g.moveTo(s * 5.75, Y(2)); g.lineTo(s * 5.4, Y(8.6)); g.lineTo(s * 3.2, Y(11.4)); g.stroke();
      for (let i = 0; i < 6; i++) { g.lineWidth = 0.07; g.beginPath(); g.moveTo(s * 5.6, Y(3 + i * 1.05)); g.quadraticCurveTo(s * (3.9 - i * 0.1), Y(6.4 + i * 0.35), s * (3.2 + (i % 3) * 0.5), Y(11.4 - (i % 3) * 0.6)); g.stroke(); } });
  } });
  const gem = jewel(0.98); gem.position.set(0, 6.4, Z_FRONT + 1.7); scene.add(gem);
  [[-0.8, 8.1, -1.8, 13.2], [0.8, 8.1, 1.8, 13.2], [-2.8, 6.4, -5, 10.2], [2.8, 6.4, 5, 10.2]].forEach(([a, b, c, d]) => chromes.push(chain(v3(a, b, Z_FRONT + 1.6), v3(c, d, Z_FRONT + 1.2), 0.1)));
  BAY_Z.forEach((z) => [-1, 1].forEach((s) => chromes.push(coil((u, v) => v3(s * (R - 0.09), FLOOR_Y + 0.82 + v, z + u), 4.1, 1.15, 4, 0.045))));
  const blue = [[[-4.6, 9.6, -12], [-3.2, 7.4, -12.4], [-4.3, 5.6, -11.8], [-3.3, 4.2, -12.6], [-4.4, 2.4, -12]], [[4.7, 10.2, -15], [3.4, 8.4, -15.5], [4.5, 6.2, -14.8], [3.5, 4.8, -15.4], [4.2, 3.2, -15]]].map((p, i) => ribbon(p, 0.34, i ? -2.5 : 2));
  add(mergeParts(blue), shine('blue'));
  coral(scene, [[-5.1, FLOOR_Y, -4.6], [5.1, FLOOR_Y, -10.4], [-5.1, FLOOR_Y, -16.4], [5.1, FLOOR_Y, -22.2], [-3.9, FLOOR_Y + 0.6, -29.4], [3.9, FLOOR_Y + 0.6, -29.4]].map(([x, y, z], i) => {
    const s = -Math.sign(x); return [x, y, z, [[s * 0.15, 1, 0.1], [s * 0.5, 0.9, -0.5], [s * 0.7, 0.45, 0.45], [s * 0.2, 0.7, 0.9], [-s * 0.1, 1, -0.6]], i > 3 ? 1.5 : 2.3, 0.2];
  }), 1.15);
  clouds(scene, fx, [
    [[[-5.5, 2.6, -12.5], [-4.1, 4.6, -15], [-5, 7, -18], [-3.4, 9, -21.5], [-1.2, 10.9, -24], [1.6, 11.2, -25], [3.6, 9.8, -24], [4.9, 7.2, -22]], 0.5],
    [[[5.3, 0.6, -7.5], [4.5, 2.4, -10], [5.3, 4.8, -13], [4.5, 7, -16]], 0.46],
    [[[4.9, 2.2, 7.6], [3.7, 4.2, 8.1], [4.7, 6.4, 7.9], [3.3, 9.2, 8.2]], 0.44],
  ], { ...CFG.clouds, y0: 0, y1: 8.5, fog: CFG.fogColor });
  const moveFaders = faders(scene, slots);

  /* ---------- Gestalten: Satinhüllen mit schwarzen Kugeln als Kopf ---------- */
  const crowd = [];
  if (CFG.figures) {
    const body = new THREE.LatheGeometry(Array.from({ length: 27 }, (_, i) => { const y = (i / 26) * 1.6, t = i / 26; return new THREE.Vector2((0.17 + 0.3 * Math.pow(1 - t, 1.6) + 0.07 * Math.sin(t * 3.1)) * Math.min(1, (1 - t) * 9), y); }), 48), p = body.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 + 0.3 * Math.sin(a * 3 + y * 4.2) * (1 - 0.35 * y); p.setXYZ(i, x * f, y, z * f); }   // in sich verdrehter Stoff
    body.computeVertexNormals();
    const head = at(new THREE.SphereGeometry(0.2, 22, 16), 0, 1.82, 0), collar = [new THREE.TorusGeometry(0.22, 0.03, 8, 30).rotateX(Math.PI / 2).translate(0, 1.66, 0)];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; collar.push(new THREE.SphereGeometry(0.045, 8, 6).translate(Math.cos(a) * 0.24, 1.66, Math.sin(a) * 0.24)); }
    const list = [], far = (l) => Math.hypot(l[0], l[1]) > 6;       // die vordersten stehen am Ende der Liste
    BAY_Z.slice(1).forEach((z, i) => { list.push([-4.1, z + 1.2, 1.25]); if (i % 2 === 0) list.push([4.3, z - 0.8, -1.3]); });
    list.sort((a, b) => far(b) - far(a));
    [[[body], 'satin'], [[head], 'orb'], [collar, 'clay']].forEach(([parts, mat]) => {
      const im = new THREE.InstancedMesh(mergeParts(parts.map((q) => q.clone())), shine(mat), list.length), o = new THREE.Object3D();
      list.forEach(([x, z, ry], i) => { o.position.set(x, FLOOR_Y, z); o.rotation.y = ry; o.scale.setScalar(1.16 + (i % 3) * 0.06); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.frustumCulled = false; scene.add(im); crowd.push({ im, all: list.length, far: list.filter(far).length });
    });
  }

  add(mergeParts(panels, 5), panel); add(mergeParts(oils), shine('oil')); add(mergeParts(steels), shine('steel')); add(mergeParts(chromes), shine('chrome'));

  /* ---------- Licht ---------- */
  const lights = [], light = (l) => { l.intensity *= CFG.brightness; l.userData.base = l.intensity; scene.add(l); lights.push(l); return l; };
  const point = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); return light(l); };
  light(new THREE.HemisphereLight(0xcfd8ff, 0x5a3a50, 0.95));
  const moon = new THREE.DirectionalLight(0xbfe4ff, 0.75); moon.position.set(-6, 7, 3); light(moon);
  point(0xff9a4a, 46, 24, 0, 7.5, -28); point(0x7fa8ff, 26, 18, 0, 5, 3.5); point(0xff7ac0, 24, 16, -2.5, 4, -9); point(0x4ad0c0, 22, 16, 2, 4, -19);
  const spill = new THREE.PointLight(0xffffff, 0, 16, 1.6); spill.position.set(0, 0.5, 1.2); scene.add(spill);   // Schein des Päckchens
  const N = 220, dust = Array.from({ length: N }, () => v3(rr(-5, 5), FLOOR_Y + rnd() * 9, rr(-30, 3)));
  const dp = glowPoints(scene, dust, 0xffffff, 0.05, 0.45).geometry.attributes.position;

  return {
    scene,
    shared: { glassTex, wallTex, floorTex },               // wird von der Krypta mitbenutzt
    // Gestalten direkt neben dem Päckchen: beim Drehen des Objekts würde die Kamera sonst durch sie hindurchfahren
    setNearMonks(v) { crowd.forEach((c) => { c.im.count = v ? c.all : c.far; }); },
    // Luke zur Krypta: 0 = zu, 1 = offen
    setHatch(k) {
      const drop = Math.min(k / 0.2, 1) * 0.3, slide = Math.max(0, (k - 0.2) / 0.8) * H.w;
      [-1, 1].forEach((s, i) => { doors[i].position.set(s * slide, -drop, 0); doors[i].visible = k < 1; });
      hatchPatch.material.uniforms.uK.value = PATCH * (1 - clamp01(k * 4));
    },
    get level() { return uLevel.value; },
    setLevel(k) { uLevel.value = Math.min(1, k); dimShine(0.3 + 0.7 * uLevel.value); },
    // glow = Licht des Päckchens; es färbt auch den Kirchenraum
    update(t, dt, glow) {
      uTime.value = t;
      const lv = 0.25 + 0.75 * uLevel.value;
      lights.forEach((l) => { l.intensity = l.userData.base * lv; });
      if (glow) { spill.color.copy(glow.color); spill.intensity = glow.intensity * 0.45; }
      gem.rotation.y = Math.sin(t * 0.4) * 0.22; gem.userData.lace.rotation.z = t * 0.06; gem.userData.ring.rotation.z = -t * 0.1;
      moveFaders(t); gate.update(t);
      for (let i = 0; i < N; i++) { let y = dp.getY(i) - dt * (0.04 + 0.03 * Math.sin(i)); if (y < FLOOR_Y) y = FLOOR_Y + 9; dp.setXYZ(i, dp.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.08, y, dp.getZ(i)); }
      dp.needsUpdate = true;
    },
  };
}
