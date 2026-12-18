import * as THREE from './three-raum.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { at, bboxUV, dimShine, glassMaterial, glowPoints, graded, hairlines, jewel, lancetPath, loopTextures, mergeParts, panelTextures, pipe, pointed, resetSeed, rnd, roundPath, rr, shine, v3 } from './formen.js';
import { irisMaterial, kaleidoscope, veilWindow, wheelWindow } from './muster.js';
import { ROOMS } from '../klicker/daten.js';
import { buildOrchid } from './orchidee.js';
import { mirrorPlane } from './spiegel.js';

/* ============ HIER STELLST DU DIE KIRCHE EIN ============ */
export const CFG = {
  brightness: 1.0,        // Helligkeit des Raums
  fog: 0.017,             // Dunst
  fogColor: 0x12101f,
  // Farbverlauf der Wände von unten nach oben: [Höhe in Metern, Farbe]
  walls: [[-1.7, '#1a1238'], [1.2, '#3a2f8a'], [4.6, '#7a4ab0'], [8.4, '#c8627a'], [11, '#4a2a6a'], [13.5, '#120c26']],
  // Farbverlauf des Bodens von hinten (Altar) nach vorn
  floor: [[-28, '#2a1038'], [-16, '#101838'], [-6, '#2a3f8a'], [2, '#4a3a8a'], [9, '#6a5aa0']],
  wheel: [[0, '#0a0a2a'], [0.25, '#2a3a9a'], [0.45, '#8a4ad0'], [0.62, '#ff7ab0'], [0.8, '#ffd08a'], [1, '#f4fff8']],   // großes Fenster
};
/* ======================================================== */

export const FLOOR_Y = -1.7;
export const HATCH = { w: 1.9, z0: 2, z1: -4.2 };   // Luke zur Krypta: halbe Breite, vorderer und hinterer Rand
const R = 6, SPRING = 6.3, BAY = 6;                 // halbe Breite, Kämpferhöhe, Jochlänge
const BAY_Z = [6, 0, -6, -12, -18, -24, -30, -36];       // Mitten der Joche
const Z_BACK = 9, Z_FRONT = -39, LEN = Z_BACK - Z_FRONT, ZMID = (Z_BACK + Z_FRONT) / 2, WALL_D = 0.8;
export const PAIR_Z = [-6, -12, -18, -24, -30];              // hier stehen die Wächterpaare, siehe src/klicker/tueren.js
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
  const panels = [], oils = [], steels = [], chromes = [], pearls = [], golds = [], blues = [];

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
  const colZ = [...BAY_Z.map((z) => z + BAY / 2), Z_FRONT], h0 = SPRING - FLOOR_Y;
  colZ.forEach((z) => [-1, 1].forEach((s) => {
    const x = s * (R - 0.08), rod = (list, r, dx, dz) => list.push(at(new THREE.CylinderGeometry(r, r, h0, 14), x - s * dx, FLOOR_Y + h0 / 2, z + dz));
    panels.push(at(new THREE.CylinderGeometry(0.42, 0.42, h0, 20, 6), x - s * 0.1, FLOOR_Y + h0 / 2, z));
    rod(oils, 0.17, 0.32, 0.44); rod(oils, 0.17, 0.32, -0.44);
    steels.push(at(new THREE.SphereGeometry(0.72, 20, 14).scale(1, 0.55, 1), x, SPRING - 0.05, z), at(new THREE.CylinderGeometry(0.62, 0.8, 0.5, 20), x, FLOOR_Y + 0.25, z));
    for (let i = 0; i < 12; i++) pearls.push(at(new THREE.SphereGeometry(i % 4 === 2 ? 0.3 : 0.23, 12, 8), x - s * 0.62, FLOOR_Y + 0.7 + i * 0.58, z));   // Perlensäule wie in der Halo Chapel
  }));

  /* ---------- Altarraum und Boden ---------- */
  panels.push(at(new THREE.BoxGeometry(2 * R, 0.3, 7), 0, FLOOR_Y + 0.15, -35.5), at(new THREE.BoxGeometry(8, 0.3, 4.5), 0, FLOOR_Y + 0.45, -36.7));
  // der Altar mit der Hand steht in src/klicker/altar.js
  const tile = (x0, x1, z0, z1) => at(new THREE.PlaneGeometry(x1 - x0, z0 - z1).rotateX(-Math.PI / 2), (x0 + x1) / 2, FLOOR_Y, (z0 + z1) / 2), H = HATCH;
  add(mergeParts([tile(-R, R, Z_BACK, H.z0), tile(-R, R, H.z1, Z_FRONT), tile(-R, -H.w, H.z0, H.z1), tile(H.w, R, H.z0, H.z1)], 5.5), slab);
  // Luke: zwei Platten mit einem Kaleidoskop, das sich beim Öffnen teilt
  const HL = H.z0 - H.z1;
  const hatchTex = kaleidoscope(220, CFG.wheel, 9.2), doorMat = new THREE.MeshStandardMaterial({ map: hatchTex, emissiveMap: hatchTex, emissive: 0xffffff, emissiveIntensity: 0.14, roughness: 0.35, metalness: 0.1 });
  const doors = [-1, 1].map((s) => {
    const g = at(new THREE.BoxGeometry(H.w, 0.28, HL), s * H.w / 2, FLOOR_Y - 0.14, (H.z0 + H.z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + H.w) / (2 * H.w), (H.z0 - p.getZ(i)) / HL);
    return add(g, doorMat);
  });
  const corner = [[-H.w, H.z0], [H.w, H.z0], [H.w, H.z1], [-H.w, H.z1]];
  corner.forEach(([x, z], i) => { const [a, b] = corner[(i + 1) % 4]; chromes.push(pipe([v3(x, FLOOR_Y, z), v3((x + a) / 2, FLOOR_Y, (z + b) / 2), v3(a, FLOOR_Y, b)], 0.06, 8)); });
  // leuchtende Ringe im Boden: um die Luke und unter jedem Wächterpaar
  const lines = []; [2.9, 3.3].forEach((r) => lines.push(new THREE.TorusGeometry(r, 0.018, 4, 70).rotateX(Math.PI / 2).scale(1, 1, 1.25).translate(0, FLOOR_Y + 0.02, (H.z0 + H.z1) / 2)));
  const ringMats = PAIR_Z.map((z, i) => { const m = new THREE.MeshBasicMaterial({ color: ROOMS[2 + i * 2].color }); add(mergeParts([1.1, 1.7, 2.5].map((r) => new THREE.TorusGeometry(r, 0.02, 4, 60).rotateX(Math.PI / 2).translate(0, FLOOR_Y + 0.02, z))), m); return m; });
  add(mergeParts(lines), new THREE.MeshBasicMaterial({ color: 0x8a9aff }));

  /* ---------- Fenster ---------- */
  // Die Bögen an den Seiten sind Spiegel, am Rand schimmert die Farbe des Raums, dessen Tür davor steht. front = Spiegel in den Wänden neben den Türen (tueren.js)
  const sides = [-1, 1].map((s) => mirrorPlane(s * (R + 0.35), -s, 'x', 0.55)), front = PAIR_Z.map((z) => mirrorPlane(z, 1, 'z', 0.6)), gleam = { value: 0.9 };
  const glassTex = { main: wheelWindow(220, 440, CFG.wheel, 3.7, 0.526), red: veilWindow('#ff7ab0', 1.4), teal: veilWindow('#6fb0ff', 4.2) };
    const sideTex = (i, right) => { const p = PAIR_Z.indexOf(BAY_Z[i]); return p >= 0 ? ROOMS[2 + p * 2 + (right ? 1 : 0)].color : (i + (right ? 1 : 0)) % 2 ? '#ff7ab0' : '#6fb0ff'; };
  BAY_Z.forEach((z, i) => ['L', 'R'].forEach((side, q) => { const m = add(place(at(bboxUV(new THREE.ShapeGeometry(lancetPath(SIDE.w, SIDE.h))), 0, Y(SIDE.y), -0.35), side, z), sides[q].material(uTime, sideTex(i, q), gleam)); sides[q].own.push(m); }));
  add(place(at(bboxUV(new THREE.ShapeGeometry(lancetPath(HERO.w, HERO.h))), 0, Y(HERO.y), -0.35), 'F'), glassMaterial(fx, glassTex.main, 1.15, 0));
  { const g = bboxUV(new THREE.ShapeGeometry(roundPath(2.6, 0))), uv = g.attributes.uv;          // Rosette hinten
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 0.224 + uv.getY(i) * 0.5);
    add(place(at(g, 0, Y(7.4), -0.35), 'B'), glassMaterial(fx, glassTex.main, 0.95, 2)); }
  const gate = buildOrchid(); gate.group.position.set(0, FLOOR_Y, Z_BACK); gate.group.rotation.y = Math.PI; scene.add(gate.group);   // Portal darunter: src/raum/tuer.js

  /* ---------- Auge im Fensterrad ---------- */
  const gem = jewel(1.05); gem.position.set(0, 6.4, Z_FRONT + 1.9); scene.add(gem);
  const wheel = add(mergeParts(Array.from({ length: 14 }, (_, i) => pipe(lancetPath(1.25, 2.2).getPoints().slice(0, -1).map((q) => v3(q.x, q.y + 2.9, 0)), 0.1, 26, true, 6).rotateZ((i / 14) * Math.PI * 2))), shine('chrome'), 0, 6.4, Z_FRONT + 1.3);
  pearls.push(...Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return at(new THREE.SphereGeometry(0.2 + (i % 2) * 0.08, 12, 8), Math.cos(a) * 2.75, 6.4 + Math.sin(a) * 2.75, Z_FRONT + 1.3); }));
  steels.push(at(new THREE.TorusGeometry(5.25, 0.14, 8, 70), 0, 6.4, Z_FRONT + 1.2));

  /* ---------- Jeder Raum ragt mit seinen Formen in das Joch, in dem seine Tür steht ---------- */
  const tip = []; { const [z1, z2, z3, z4, z5] = PAIR_Z;
    // Bell Foundry links: Glocken an Ketten. Drowned Baptistry rechts: Wellenbögen und Tropfen
    for (let i = 0; i < 4; i++) { const z = z5 + 1.8 - i * 1.2, y = 4.2 + (i % 2) * 1.4; steels.push(pipe([v3(-5.2, 9.6, z), v3(-5.2, y + 0.9, z)], 0.04, 6)); golds.push(new THREE.LatheGeometry([[0, 0.62], [0.27, 0.5], [0.36, 0], [0.6, -0.46], [0.64, -0.52]].map(([x, q]) => new THREE.Vector2(x * 0.9, q * 0.9)), 18).translate(-5.2, y + 0.4, z)); }
    for (let i = 0; i < 4; i++) chromes.push(pipe(Array.from({ length: 12 }, (_, q) => v3(5.4 - 0.2 * Math.sin(q * 1.1 + i), 1 + i * 1.8 + 0.3 * Math.sin(q * 0.9 + i * 2), z5 + 2.6 - q * 0.47)), 0.08, 40));
    // Thorn Garden links: Ranken mit Dornen. Star Vault rechts: Bahnen mit Planeten
    for (let i = 0; i < 4; i++) { const z = z4 + 2 - i * 1.3, p = [v3(-5.9, 0, z), v3(-5.2, 2.6, z + 0.4), v3(-5.6, 5, z - 0.3), v3(-4.6, 7.6, z + 0.3), v3(-3, 9.4, z)]; oils.push(pipe(p, 0.13, 40, false, 8)); const c = new THREE.CatmullRomCurve3(p); for (let k = 1; k < 11; k++) { const q = c.getPoint(k / 11); chromes.push(new THREE.ConeGeometry(0.05, 0.4, 7).translate(0, 0.24, 0).rotateZ(Math.cos(k * 2.4) * 1.6).rotateX(Math.sin(k * 2.4) * 1.6).translate(q.x, q.y, q.z)); } }
    [1.5, 2.1, 2.7].forEach((r, i) => { golds.push(new THREE.TorusGeometry(r, 0.05, 6, 50).rotateY(Math.PI / 2 - 0.3 + i * 0.3).translate(4.9, 5.4, z4)); pearls.push(at(new THREE.SphereGeometry(0.22 + i * 0.07, 16, 12), 4.9 - (i % 2) * 0.5, 5.4 + r * Math.cos(i * 2), z4 + r * Math.sin(i * 2))); });
    // Ossuary links: Rippen. Server Room rechts: verschachtelte Bögen und Kabel
    for (let i = 0; i < 5; i++) { const z = z1 - 2 + i; (i % 2 ? steels : pearls).push(pipe([v3(-5.8, 0.2, z), v3(-4.7, 1.6, z + 0.15), v3(-4.15, 4.2, z + 0.3), v3(-4.5, 6.8, z + 0.2), v3(-5.7, 8.7, z)], 0.13 - Math.abs(i - 2) * 0.012, 34)); }
    [[2.9, 8.6, 'c'], [2.2, 7, 'o'], [1.5, 5.4, 's']].forEach(([w, h, m], i) => ({ c: chromes, o: oils, s: steels })[m].push(pipe(lancetPath(w, h).getPoints().slice(0, -1).map((q) => v3(q.x, q.y, 0)), 0.1, 50, true).rotateY(-Math.PI / 2 + (i - 1) * 0.22).translate(5 - i * 0.22, FLOOR_Y + 0.7 + i * 0.5, z1)));
    for (let i = 0; i < 9; i++) (i % 3 ? blues : oils).push(pipe([v3(5.8, 9.5 - (i % 4) * 0.5, z1 + 2.6 - i * 0.2), v3(4.4 - (i % 3) * 0.3, 8.2 - rnd(), z1 + 1 - i * 0.2), v3(4.7, 8.6 - rnd() * 1.2, z1 - 1 - i * 0.1), v3(5.8, 9.2 - (i % 3) * 0.5, z1 - 2.6)], 0.06 + (i % 3) * 0.02, 30));
    // Organ Chamber links: Pfeifen als Welle. Culture Vault rechts: Tropfen und Schläuche
    for (let i = 0; i < 15; i++) { const z = z2 + 2.5 - i * 0.36, h = 4.4 + 2 * Math.sin(i * 0.5), r = 0.13; (i % 5 === 0 ? golds : i % 2 ? chromes : steels).push(at(new THREE.CylinderGeometry(r, r, h, 12), -5.25, 1.1 + h / 2, z), at(new THREE.ConeGeometry(r, 0.5, 12).rotateX(Math.PI), -5.25, 0.85, z)); }
    [0.7, 1.7, 8.4].forEach((h, i) => (i % 2 ? oils : blues).push(pipe(Array.from({ length: 10 }, (_, q) => v3(5.3 - 0.16 * Math.sin(q * 1.3 + i), h + 0.3 * Math.sin(q * 0.9 + i * 2), z2 + 2.8 - q * 0.62)), 0.14 - i * 0.02, 50)));
    // Reactor Nave links: Stäbe und Waben. Halo Chapel rechts: Fensterräder
    for (let i = 0; i < 9; i++) { const z = z3 + 2.2 - i * 0.55, h = 2.6 + (i % 3) * 0.9, x = -4.9 - (i % 2) * 0.4, y = 0.2 + (i % 3) * 0.5; chromes.push(at(new THREE.CylinderGeometry(0.14, 0.14, h, 10), x, y + h / 2, z)); tip.push(at(new THREE.SphereGeometry(0.19, 12, 8), x, y + h, z), at(new THREE.SphereGeometry(0.19, 12, 8), x, y, z)); }
    for (let i = 0; i < 12; i++) steels.push(new THREE.TorusGeometry(0.42, 0.06, 5, 12).rotateY(Math.PI / 2).translate(-5.75, 6 + (i >> 2) * 0.8, z3 + 1.5 - (i % 4) * 0.94 - ((i >> 2) % 2) * 0.47));
  }
  add(mergeParts(tip), new THREE.MeshBasicMaterial({ color: ROOMS[6].color }));
  const still = { value: 0.02 }, calmHot = { value: 0.15 }, threads = [], drops = [[4.9, 6.2, 0.9, 0.42], [4.2, 7.4, 0.1, 0.32], [5.1, 4.6, -0.6, 0.34], [4.4, 5.6, -1.3, 0.46], [4.9, 7.6, -1.9, 0.28], [4.5, 3.8, 1.8, 0.3]].map(([x, y, dz, r]) => { threads.push(v3(x, 10.2, PAIR_Z[1] + dz), v3(x, y + r * 1.8, PAIR_Z[1] + dz)); const g = new THREE.SphereGeometry(r, 22, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i) / r; if (q > 0) p.setXYZ(i, p.getX(i) * (1 - q * 0.75), p.getY(i) * (1 + q * 0.9), p.getZ(i) * (1 - q * 0.75)); } return g.translate(x, y, PAIR_Z[1] + dz); });
  add(mergeParts(drops), irisMaterial(uTime, still, calmHot, 3)); hairlines(scene, threads, 0xd8e8ff, 0.7);
  const halos = [[4.9, 4.6, 1.15, 'chrome'], [4.6, 4.6, 0.7, 'gold'], [5.1, 8, 0.6, 'pearl']].map(([x, y, s, m], j) => add(mergeParts(Array.from({ length: 10 }, (_, i) => pipe(lancetPath(0.62, 1.1).getPoints().slice(0, -1).map((q) => v3(q.x * s, q.y * s + 0.55 * s, 0)), 0.055, 22, true, 6).rotateZ((i / 10) * Math.PI * 2))).rotateY(-Math.PI / 2), shine(m), x, y, PAIR_Z[2] + (j === 2 ? 0.9 : 0)));

  add(mergeParts(pearls), shine('pearl')); add(mergeParts(golds), shine('gold')); add(mergeParts(blues), shine('blue'));
  add(mergeParts(panels, 5), panel); add(mergeParts(oils), shine('oil')); add(mergeParts(steels), shine('steel')); add(mergeParts(chromes), shine('chrome'));

  /* ---------- Licht ---------- */
  const lights = [], light = (l) => { l.intensity *= CFG.brightness; l.userData.base = l.intensity; scene.add(l); lights.push(l); return l; };
  const point = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); return light(l); };
  light(new THREE.HemisphereLight(0xcfd8ff, 0x5a3a50, 0.95));
  const moon = new THREE.DirectionalLight(0xbfe4ff, 0.75); moon.position.set(-6, 7, 3); light(moon);
  point(0xff9a4a, 46, 24, 0, 7.5, -28); point(0x7fa8ff, 26, 18, 0, 5, 3.5); point(0xff7ac0, 24, 16, -2.5, 4, -9); point(0x4ad0c0, 22, 16, 2, 4, -19);
  const spill = new THREE.PointLight(0xffffff, 0, 16, 1.6); spill.position.set(0, 0.5, 1.2); scene.add(spill);   // Schein des Päckchens
  const N = 220, dust = Array.from({ length: N }, () => v3(rr(-5, 5), FLOOR_Y + rnd() * 9, rr(-36, 3)));
  const dp = glowPoints(scene, dust, 0xffffff, 0.05, 0.45).geometry.attributes.position;

  const ringA = PAIR_Z.map((_, i) => new THREE.Color(ROOMS[2 + i * 2].color)), ringB = PAIR_Z.map((_, i) => new THREE.Color(ROOMS[3 + i * 2].color));
  return {
    scene,
    shared: { glassTex, wallTex, floorTex, front, gleam },               // wird von der Krypta mitbenutzt
    /** Spiegelbilder zeichnen, immer nur eins je Bild: reihum die Seiten und die Wände, die man gerade sieht. nave = Station.
        all = sofort alle sichtbaren, beim Ankommen in der Kirche. Leere Spiegel kommen immer sofort dran */
    reflect(renderer, camera, nave, all) {
      const n = Math.min(front.length, Math.max(1, Math.round(nave))), k = (this.turn = (this.turn || 0) + 1), near = front[n - 1], next = front[n] || near, seen = [...new Set([...sides, near, next])], now = all ? seen : seen.filter((m) => m.stale(renderer));
      if (!now.length) now.push(nave < 0.5 ? [sides[0], sides[1], near][k % 3] : [near, sides[(k >> 2) % 2], near, next][k % 4]);
      now.forEach((m) => m.render(renderer, scene, camera));
    },
    /** Bedingungen fürs große Tor, je 0 bis 1 */
    setGoals(list) { gate.setGoals(list); },
    // Luke zur Krypta: 0 = zu, 1 = offen
    setHatch(k) {
      const drop = Math.min(k / 0.2, 1) * 0.3, slide = Math.max(0, (k - 0.2) / 0.8) * H.w;
      [-1, 1].forEach((s, i) => { doors[i].position.set(s * slide, -drop, 0); doors[i].visible = k < 1; });
    },
    get level() { return uLevel.value; },
    setLevel(k) { uLevel.value = Math.min(1, k); dimShine(0.3 + 0.7 * uLevel.value); },
    // glow = Licht des Päckchens; es färbt auch den Kirchenraum
    update(t, dt, glow) {
      uTime.value = t;
      const lv = 0.25 + 0.75 * uLevel.value;
      lights.forEach((l) => { l.intensity = l.userData.base * lv; });
      if (glow) { spill.color.copy(glow.color); spill.intensity = glow.intensity * 0.45; }
      gem.rotation.y = Math.sin(t * 0.4) * 0.22; gem.userData.look(t); gem.userData.lace.rotation.z = t * 0.06; gem.userData.ring.rotation.z = -t * 0.1; ringMats.forEach((m, i) => { const q = (t * 0.12 + i * 0.33) % 1; m.color.copy(ringA[i]).lerp(ringB[i], 0.5 - 0.5 * Math.cos(q * 6.283)); });
      wheel.rotation.z = t * 0.05; halos.forEach((m, i) => { m.rotation.x = t * [0.14, -0.22, 0.3][i]; }); gate.update(t);
      for (let i = 0; i < N; i++) { let y = dp.getY(i) - dt * (0.04 + 0.03 * Math.sin(i)); if (y < FLOOR_Y) y = FLOOR_Y + 9; dp.setXYZ(i, dp.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.08, y, dp.getZ(i)); }
      dp.needsUpdate = true;
    },
  };
}
