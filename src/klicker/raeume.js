// Die Räume hinter der Krypta, jeder mit eigenen abstrakten Formen aus der Welt der Kirche:
//   Ossuary       der ganze Raum ist ein Brustkorb; in der Mitte ein Rippenkäfig, der aufgeht und sein Licht zeigt
//   Server Room   Serverschränke als Kirchenfenster, Spiegel in allen übrigen Bögen; in der Mitte drehen sich Spitzbögen ineinander und heizen sich auf
//   Organ Chamber Pfeifen als Doppelwendel um eine Lichtsäule, durch die beim Akkord eine Welle läuft
//   Culture Vault ein schillernder Tropfen, der sich teilt, über Wellenringen im Boden
//   Reactor Nave  neunzehn Brennstäbe um einen glühenden Kern, der bei der Kernschmelze aufgeht
//   Halo Chapel   ein Fensterrad aus drei gegenläufigen Blütenkränzen vor einem Kaleidoskop
//   Thorn Garden  ein Gewächshaus voller Ranken, in der Mitte eine Rose, die Blatt für Blatt aufgeht
//   Star Vault    eine Sternwarte mit Spiegeln, in der Mitte kreisen Planeten und stellen sich in eine Reihe
//   Bell Foundry  eine Glockengießerei: Ofen, glühende Rinnen, hängende Glöckchen, in der Mitte die große Glocke
//   Drowned Baptistry eine Taufkapelle unter leuchtendem Wasser, in der Mitte ein Taufbecken, aus dem Tropfen spiralig steigen
// Nur Darstellung, die Werte stehen in daten.js (ROOMS). Den PS2-Look legt src/grafik/ps2.js darüber.
import * as THREE from '../raum/three-raum.js';
import { CanvasTexture as LiveTexture } from 'three';
import { at, bboxUV, clouds, glowPoints, graded, hairlines, lancetPath, mergeParts, pipe, pointed, resetSeed, rr, shine, v3 } from '../raum/formen.js';
import { mirrorPlane } from '../raum/spiegel.js';
import { irisMaterial, kaleidoscope, veil } from '../raum/muster.js';
import { LITE } from '../grafik/tempo.js';      // Handy: weniger Formen an Wänden und Decke, dafür mehr Dunst
import { byRoom } from './daten.js';

/* ============ HIER STELLST DU DIE RÄUME EIN ============ */
// walls: [Höhe in Metern, Farbe], -8,5 ist der Boden. floor: [Tiefe, Farbe] von hinten nach vorn. veil: Farbschleier an der Stirnwand
const LOOK = {
  ossuary: { walls: [[-8.5, '#12343a'], [-7, '#2f5f74'], [-5.6, '#7a5a9a'], [-4.3, '#c86a7a']], floor: [[-16, '#14303a'], [-10, '#33506a'], [-6, '#5a5a8a']], fog: 0x0a121c, glow: '#9fd8ea', heart: '#ff9a6a', veil: [[0, '#0a1420'], [0.3, '#1c5a66'], [0.55, '#8a5a9a'], [0.8, '#e88a6a'], [1, '#ffe0b0']] },
  server: { walls: [[-8.5, '#141238'], [-7, '#2f3a8a'], [-5.6, '#4a5fc0'], [-4.4, '#8a6ad0']], floor: [[-16, '#101838'], [-10, '#2a3f8a'], [-6, '#44489a']], fog: 0x080a1e, glow: '#6f8fe0', hot: '#ff5a2a' },
  organ: { walls: [[-8.5, '#4a1c3a'], [-6.8, '#9a4a4a'], [-5, '#c88a4a'], [-2.8, '#4a3a7a']], floor: [[-16, '#3a1c34'], [-10, '#6a3a4a'], [-6, '#6a4a7a']], fog: 0x160c16, glow: '#ffcf6a', veil: [[0, '#2a1030'], [0.3, '#8a2a4a'], [0.6, '#e87a3a'], [0.85, '#ffd06a'], [1, '#fff2c0']] },
  culture: { walls: [[-8.5, '#0c2a30'], [-7, '#14505a'], [-5.6, '#3a2a6a'], [-4.3, '#180c2a']], floor: [[-16, '#0c1c24'], [-10, '#1c4450'], [-6, '#3a3a6a']], fog: 0x070c16, glow: '#b49cf0', veil: [[0, '#040a14'], [0.35, '#0f5a5a'], [0.6, '#3a2a8a'], [0.82, '#b04a9a'], [1, '#ffb0c8']] },
  reactor: { walls: [[-8.5, '#3a1014'], [-7, '#7a2a24'], [-5.6, '#4a3a5a'], [-4.3, '#1a2a44']], floor: [[-16, '#2a0c10'], [-10, '#5a2420'], [-6, '#3a2a44']], fog: 0x140808, glow: '#ff7a4a', hot: '#fff0b0' },
  halo: { walls: [[-8.5, '#2a1450'], [-7, '#7a3a9a'], [-5.6, '#d06aa8'], [-4.2, '#4ab0d0']], floor: [[-16, '#1c1040'], [-10, '#4a2a7a'], [-6, '#6a3a7a']], fog: 0x100818, glow: '#ff8ad6', veil: [[0, '#1a0a3a'], [0.25, '#6a2aa0'], [0.45, '#ff5ab0'], [0.62, '#ffd06a'], [0.8, '#5ad8e8'], [1, '#ffffff']] },
  garden: { walls: [[-8.5, '#12301c'], [-7, '#2f7a3a'], [-5.6, '#8ab03a'], [-4.3, '#c84a7a']], floor: [[-16, '#0e2a18'], [-10, '#2a5a34'], [-6, '#4a3a5a']], fog: 0x07140c, glow: '#b6f05a', petal: '#ff5a8a', veil: [[0, '#06180e'], [0.3, '#1f6a3a'], [0.55, '#8ac83a'], [0.78, '#ff8ab0'], [1, '#fff0c0']] },
  foundry: { walls: [[-8.5, '#2a0c0a'], [-7, '#6a2a1a'], [-5.6, '#b0603a'], [-4.3, '#2a1414']], floor: [[-16, '#200a08'], [-10, '#4a1c12'], [-6, '#3a2430']], fog: 0x120806, glow: '#f0a878', fire: '#ff7a2a', veil: [[0, '#120404'], [0.3, '#6a1a0a'], [0.55, '#e0501a'], [0.8, '#ffb04a'], [1, '#fff0c0']] },
  font: { walls: [[-8.5, '#04202a'], [-7, '#0c4a5a'], [-5.6, '#1a7a7a'], [-4.3, '#0a1a3a']], floor: [[-16, '#041a20'], [-10, '#0c3a44'], [-6, '#1a3a5a']], fog: 0x041014, glow: '#4ae0c0', deep: '#2a6aff', veil: [[0, '#020a14'], [0.3, '#0a3a5a'], [0.55, '#1a9aa0'], [0.8, '#8af0e0'], [1, '#f0fff8']] },
  stars: { walls: [[-8.5, '#0c1030'], [-7, '#24307a'], [-5.6, '#5a4ab0'], [-4.3, '#12103a']], floor: [[-16, '#0a0c28'], [-10, '#222c6a'], [-6, '#3a3470']], fog: 0x05061a, glow: '#e6ecff', sun: '#ffd88a', veil: [[0, '#04051a'], [0.35, '#141a5a'], [0.58, '#4a2a8a'], [0.8, '#c86ab0'], [1, '#ffe0c0']] },
};
/* ======================================================= */

export const YC = -8.5, TZ = -11.6, CY = 1.75;                          // Boden, Tiefe und Höhe des Klickziels
const W = 3.4, ZB = -15.6, ZF = -5.2, LEN = ZF - ZB, ZM = (ZF + ZB) / 2;  // halbe Breite, Stirnwand, Wand hinter der Kamera
const { lerp } = THREE.MathUtils;
const glow = (color) => new THREE.MeshBasicMaterial({ color });

// Grundgerüst: profile = Querschnitt als Liste [x, Höhe] von links unten nach rechts unten
function base(look, { wallTex, floorTex }, profile) {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(look.fog, LITE ? 0.085 : 0.04);
  const uTime = { value: 0 }, fx = { uTime, uLevel: { value: 1 } };
  const body = new THREE.Group(); body.position.set(0, YC + CY, TZ); scene.add(body); scene.userData.body = body;     // alles Anklickbare, pulsiert beim Klicken
  const add = (geo, mat, x = 0, y = 0, z = 0, to = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const light = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
  const metal = {}, put = (name, ...geos) => (metal[name] ||= []).push(...geos);
  // Hülle: je Kante des Querschnitts eine Fläche, dazu Vorder- und Rückwand
  const shell = [], wallShape = (z) => { const s = new THREE.Shape(); profile.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return at(new THREE.ShapeGeometry(s), 0, YC, z); };
  profile.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = profile[i], l = Math.hypot(x1 - x0, y1 - y0); shell.push(new THREE.PlaneGeometry(l, LEN).rotateX(Math.PI / 2).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, YC + (y0 + y1) / 2, ZM)); });
  shell.push(wallShape(ZB), wallShape(ZF));
  add(mergeParts(shell, 3.4), graded(new THREE.MeshStandardMaterial({ ...wallTex, side: THREE.DoubleSide }), 'y', look.walls));
  add(mergeParts([at(new THREE.PlaneGeometry(2 * W, LEN).rotateX(-Math.PI / 2), 0, YC, ZM)], 3.6), graded(new THREE.MeshStandardMaterial({ ...floorTex }), 'z', look.floor));
  [ZF - 2.2, ZF - 4.6, ZF - 7, ZB + 0.15].forEach((z) => profile.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = profile[i]; put('oil', pipe([v3(x0, YC + y0, z), v3((x0 + x1) / 2, YC + (y0 + y1) / 2, z), v3(x1, YC + y1, z)], 0.11, 8)); }));
  const finish = () => Object.entries(metal).forEach(([name, list]) => add(mergeParts(list), shine(name)));
  return { scene, body, add, light, put, finish, uTime, fx };
}

const gable = (profile) => { const s = new THREE.Shape(); profile.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
const lancetPts = (w, h, z = 0) => lancetPath(w, h).getPoints().slice(0, -1).map((q) => v3(q.x, q.y - h / 2, z));

/* ---------- Ossuary: im Inneren eines Brustkorbs ---------- */
function ossuary(shared) {
  const look = LOOK.ossuary; resetSeed(1306);
  const top = (x) => 2.1 + W * 0.52 * pointed(x / W), profile = [[-W, 0], ...Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * W; return [x, top(x)]; }), [W, 0]];
  const { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(gable(profile))), new THREE.MeshBasicMaterial({ map: veil(220, 170, look.veil, 2.3), fog: false, color: 0xb8b8c8 }), 0, YC, ZB + 0.06);
  // Rippen laufen von der Wirbelsäule im Scheitel an den Wänden hinab und enden frei über dem Boden
  for (let i = 0; i < 9; i += LITE ? 2 : 1) {
    const z = -6.6 - i * 1.05, w = 0.96;
    [-1, 1].forEach((s) => put(i % 2 ? 'pearl' : 'steel', pipe(Array.from({ length: 14 }, (_, q) => { const t = q / 13, x = Math.min(1, t * 1.35) * W * w; return v3(s * (x - (t > 0.74 ? (t - 0.74) * 2.2 : 0)), YC + (t < 0.74 ? top(x) - 0.14 : lerp(top(W) - 0.14, 0.75, (t - 0.74) / 0.26)), z + t * 0.55); }), 0.085, 34)));
    put('clay', new THREE.SphereGeometry(0.2, 14, 10).scale(1.25, 0.75, 0.9).translate(0, YC + top(0) - 0.16, z), new THREE.ConeGeometry(0.09, 0.42, 10).rotateX(Math.PI).translate(0, YC + top(0) - 0.48, z));
  }
  // Klickziel: Käfig aus sieben Rippenpaaren, Drehpunkt hinten an der Säule
  const halves = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.z = -0.55; body.add(g); const ribs = [];
    for (let i = 0; i < 7; i++) { const R = 0.62 + 0.52 * Math.sin(((i + 1.2) / 8.2) * Math.PI), y = 1.08 - i * 0.3; ribs.push(pipe(Array.from({ length: 12 }, (_, q) => { const a = -Math.PI / 2 + (q / 11) * Math.PI * 0.94; return v3(s * Math.cos(a) * R, y - (q / 11) * 0.26 + Math.sin((q / 11) * Math.PI) * 0.1, 0.55 + Math.sin(a) * R * 0.8); }), 0.058 - i * 0.003, 26)); }
    add(mergeParts(ribs), shine('pearl'), 0, 0, 0, g); return g; });
  add(mergeParts(Array.from({ length: 9 }, (_, i) => new THREE.SphereGeometry(0.12, 12, 8).scale(1, 0.8, 1).translate(0, 1.2 - i * 0.29, -0.75))), shine('chrome'), 0, 0, 0, body);
  const heart = add(new THREE.IcosahedronGeometry(0.36, 1), glow(look.heart), 0, -0.05, 0.05, body), shellMesh = add(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: 0xffd0b0, wireframe: true, transparent: true, opacity: 0.5 }), 0, -0.05, 0.05, body);
  put('steel', at(new THREE.CylinderGeometry(0.06, 0.28, 0.6, 14), 0, YC + 0.3, TZ - 0.5), at(new THREE.CylinderGeometry(0.75, 0.95, 0.12, 20), 0, YC + 0.06, TZ - 0.2));
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.3)], look.heart, 4.2, 0.2);
  finish();
  scene.add(new THREE.HemisphereLight(0xd5e6ff, 0x4a3a60, 1.15));
  const main = light(look.heart, 8, 8, 0, YC + 1.8, TZ + 1.4); light(0x8ab8ff, 10, 10, 0, YC + 2.8, -14); light(0x9fd8ea, 8, 9, 0, YC + 2.8, -7.4);
  let open = 0, want = 0;
  return {
    scene, size: [2.5, 2.7, 1.8], color: look.glow, ring: 1.45,
    special() { want = 1; },
    update(t, dt, pulse) {
      uTime.value = t; want = Math.max(0, want - dt * 0.8); open = lerp(open, want > 0.2 ? 1 : 0, 1 - Math.exp(-dt * 8));
      const breath = Math.sin(t * 1.3) * 0.05 + 0.05; halves.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * (breath + pulse * 0.12 + open * 0.95); }); body.scale.setScalar(1 + pulse * 0.03);
      heart.scale.setScalar(0.85 + pulse * 0.4 + open * 0.7 + Math.max(0, Math.sin(t * 2.6)) ** 8 * 0.12); heart.rotation.y = t * 0.6; shellMesh.scale.setScalar(1 + pulse * 0.3 + open * 1.3); shellMesh.rotation.y = -t * 0.4; shellMesh.material.opacity = 0.45 - open * 0.25;
      main.intensity = 7 + pulse * 8 + open * 26; halo.material.opacity = 0.14 + pulse * 0.2 + open * 0.55;
    },
  };
}

/* ---------- Server Room: ineinander drehende Spitzbögen ---------- */
function serverRoom(shared) {
  const look = LOOK.server, H = 3.95; resetSeed(404);
  const { scene, body, add, light, put, finish, uTime } = base(look, shared, [[-W, 0], [-W, H - 0.9], [-W + 0.9, H], [W - 0.9, H], [W, H - 0.9], [W, 0]]);
  // Serverschränke als Fenster: zwei Reihen an der Stirnwand, je drei an den Seiten, mit laufend gezeichneten Lämpchen
  const leds = document.createElement('canvas'); leds.width = 48; leds.height = 96; const lg = leds.getContext('2d'), tex = new LiveTexture(leds); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const panes = [], pane = (w, h, ry, x, y, z) => { panes.push(bboxUV(new THREE.ShapeGeometry(lancetPath(w, h))).rotateY(ry).translate(x, y, z)); put('steel', pipe(lancetPath(w + 0.08, h + 0.08).getPoints().slice(0, -1).map((q) => v3(q.x, q.y - 0.04, 0)), 0.045, 40).rotateY(ry).translate(x, y, z)); };
  for (let i = -3; i <= 3; i++) { pane(0.72, 1.55, 0, i * 0.94, YC + 0.15, ZB + 0.12); if (Math.abs(i) < 3 && !LITE) pane(0.72, 1.45, 0, i * 0.94, YC + 2.05, ZB + 0.12); }
  // Bögen an den Seiten sind Spiegel: je Seite teilen sich drei ein Spiegelbild
  const mirrors = [-1, 1].map((s) => mirrorPlane(s * (W - 0.06), -s)), shimmer = { value: 0.5 };
  [-1, 1].forEach((s, i) => [-9, -11.4, -13.8].forEach((z) => {
    const m = add(bboxUV(new THREE.ShapeGeometry(lancetPath(1.5, 2.8))).rotateY(-s * Math.PI / 2), mirrors[i].material(uTime, look.glow, shimmer), s * (W - 0.06), YC + 0.2, z); mirrors[i].own.push(m);
    put('steel', pipe(lancetPath(1.58, 2.88).getPoints().slice(0, -1).map((q) => v3(q.x, q.y - 0.04, 0)), 0.06, 44).rotateY(-s * Math.PI / 2).translate(s * (W - 0.08), YC + 0.2, z));
  }));
  add(mergeParts(panes), new THREE.MeshBasicMaterial({ map: tex }));
  const draw = (t, hot) => { lg.fillStyle = '#060818'; lg.fillRect(0, 0, 48, 96); for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) { const n = Math.sin(x * 12.9 + y * 78.2) * 43.7, v = Math.sin(t * (1 + (n - Math.floor(n)) * 4) + n); if (v > -0.1) { lg.fillStyle = v > 0.85 ? '#ffffff' : hot > 0.5 && v > 0.3 ? look.hot : (x + y) % 5 === 0 ? '#7fe8d0' : '#5f7fe8'; lg.fillRect(3 + x * 8, y * 6 + 2, v > 0.5 ? 6 : 3, 3); } } tex.needsUpdate = true; };
  // Kabel: Bündel sinken von der Decke zum Ziel und laufen über den Boden zu den Schränken
  for (let i = 0; i < 13; i += LITE ? 4 : 1) { const a = (i / 12 - 0.5) * 2, x = a * 3, m = ['oil', 'blue', 'steel'][i % 3]; put(m, pipe([v3(x, YC + H - 0.08, TZ - 1.6 + Math.abs(a)), v3(x * 0.75, YC + H - 0.7 - rr(0, 0.5), TZ - 1), v3(x * 0.25, YC + 3.1, TZ - 0.35), v3(x * 0.05, YC + 2.85, TZ)], 0.045 + (i % 3) * 0.014, 34)); put(m, pipe([v3(a * 0.3, YC + 0.16, TZ), v3(a * 1.2, YC + 0.05, TZ - 0.8 + rr(-0.2, 0.2)), v3(a * 2.4, YC + 0.05, TZ - 2), v3(a * 2.9, YC + 0.2, ZB + 0.3)], 0.045, 30)); }
  const glowMat = glow(look.glow), rings = (LITE ? [1.75] : [1.15, 1.75, 2.45, 3.2]).map((r) => new THREE.TorusGeometry(r, 0.014, 4, 60).rotateX(Math.PI / 2).translate(0, YC + 0.02, TZ)); add(mergeParts(rings), glowMat);
  // Klickziel: vier Spitzbögen, jeder dreht um eine andere Achse; dazwischen kreisen Datenwürfel
  const frames = [[2.5, 2.9, 0.075, 'chrome'], [1.95, 2.3, 0.065, 'oil'], [1.45, 1.75, 0.055, 'steel'], [1.0, 1.2, 0.045, 'chrome']].map(([w, h, r, m]) => add(mergeParts([pipe(lancetPts(w, h), r, 60, true, 8), pipe(lancetPts(w * 0.9, h * 0.9), r * 0.35, 50, true, 5)]), shine(m), 0, 0, 0, body));
  // in den drehenden Bögen sitzt Spiegelglas; es zeigt den Raum, den eine kleine Rundumkamera ab und zu aufnimmt
  const cube = new THREE.WebGLCubeRenderTarget(96), eye6 = new THREE.CubeCamera(0.1, 20, cube); eye6.position.set(0, YC + CY, TZ); scene.add(eye6);
  const glass = new THREE.MeshBasicMaterial({ envMap: cube.texture, color: 0xe6eeff, side: THREE.DoubleSide, fog: false });
  [[2.5, 2.9, 0.74], [1.95, 2.3, 0.7], [1.45, 1.75, 0.66], [1.0, 1.2, 0]].forEach(([w, h, hole], i) => { const s = new THREE.Shape(lancetPts(w, h).map((q) => new THREE.Vector2(q.x, q.y))); if (hole) s.holes.push(new THREE.Path(lancetPts(w * hole, h * hole).map((q) => new THREE.Vector2(q.x, q.y)))); frames[i].add(new THREE.Mesh(new THREE.ShapeGeometry(s), glass)); });
  let turn = 0, shots = 0;
  const core = add(new THREE.OctahedronGeometry(0.3, 0), glow(look.glow), 0, 0, 0, body);
  const bits = new THREE.Group(); body.add(bits); const bitMat = glow(0xbfe0ff); add(mergeParts(Array.from({ length: 30 }, (_, i) => { const a = i * 2.4, r = 0.55 + (i % 5) * 0.16, q = 0.035 + (i % 3) * 0.02; return new THREE.BoxGeometry(q, q, q).translate(Math.cos(a) * r, ((i % 7) - 3) * 0.2, Math.sin(a) * r); })), bitMat, 0, 0, 0, bits);
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.4)], look.glow, 4.4, 0.2);
  finish();
  scene.add(new THREE.HemisphereLight(0xe0e2ff, 0x3a3a6a, 1.1));
  const main = light(look.glow, 8, 8, 0, YC + 2.2, TZ + 1.6); light(0x9a7aff, 9, 9, 0, YC + 3, -14); light(0xbfd0ff, 6, 9, 0, YC + 3, -7.4);
  const cold = new THREE.Color(look.glow), hot = new THREE.Color(look.hot), white = new THREE.Color(0xffffff), warm = new THREE.Color(0xff9a7a), col = new THREE.Color(); let heat = 0, spin = 0, n = 0;
  return {
    scene, size: [2.6, 3.0, 1.6], color: look.glow, ring: 1.55,
    special() {},
    reflect(renderer, camera) {
      turn = 1 - turn; mirrors[turn].render(renderer, scene, camera);
      if (shots++ % 150) return;
      const auto = renderer.autoClear; body.visible = false; renderer.autoClear = true; eye6.update(renderer, scene); renderer.autoClear = auto; body.visible = true;
    },
    update(t, dt, pulse, power) {                                                   // power = Hitze von 0 bis 1
      uTime.value = t; heat = lerp(heat, power, 1 - Math.exp(-dt * 6)); col.copy(cold).lerp(hot, heat); spin += dt * (0.35 + heat * 3.2 + pulse * 1.2);
      frames.forEach((f, i) => { const s = i % 2 ? -1 : 1; f.rotation.set(i === 2 ? spin * 0.5 : 0, s * spin * (0.5 + i * 0.35), i === 1 ? Math.sin(spin * 0.4) * 0.5 : 0); f.material.color.copy(white).lerp(warm, heat); });
      core.material.color.copy(col).lerp(white, pulse * 0.5); core.rotation.set(spin, spin * 1.3, 0); core.scale.setScalar(0.9 + pulse * 0.5 + heat * 0.6); bits.rotation.y = -spin * 0.8; bits.scale.setScalar(1 + pulse * 0.12 + heat * 0.25); bitMat.color.copy(col).lerp(white, 0.5);
      body.position.x = heat > 0.7 ? (Math.random() - 0.5) * 0.03 * heat : 0; glowMat.color.copy(col).multiplyScalar(0.7 + pulse * 0.4);
      main.color.copy(col); main.intensity = 8 + pulse * 7 + heat * 14; halo.material.color.copy(col); halo.material.opacity = 0.12 + pulse * 0.18 + heat * 0.35; if (n++ % 4 === 0) draw(t, heat);
    },
  };
}

/* ---------- Organ Chamber: Doppelwendel aus Pfeifen ---------- */
function organChamber(shared) {
  const look = LOOK.organ; resetSeed(1685);
  const SP = 2.9, top = (x) => SP + W * 0.72 * pointed(x / W), profile = [[-W, 0], ...Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * W; return [x, top(x)]; }), [W, 0]];
  const { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(lancetPath(3.6, 4.7))), new THREE.MeshBasicMaterial({ map: veil(200, 260, look.veil, 7.1), fog: false }), 0, YC + 0.25, ZB + 0.08); put('gold', pipe(lancetPath(3.7, 4.8).getPoints().slice(0, -1).map((q) => v3(q.x, q.y + YC + 0.2, ZB + 0.1)), 0.09, 70));
  // Pfeifen wachsen als Wellenlinie an den Wänden entlang
  [-1, 1].forEach((s) => { for (let i = 0; i < 26; i += LITE ? 3 : 1) { const z = -7 - i * 0.32, h = 1.5 + 0.85 * Math.sin(i * 0.42 + (s > 0 ? 1.4 : 0)) + (i % 2) * 0.16, r = 0.085; if (z < -8.6 && z > -10.4) continue; put(i % 6 === 0 ? 'gold' : i % 2 ? 'chrome' : 'steel', at(new THREE.CylinderGeometry(r, r, h, 12), s * (W - 0.14), YC + 0.55 + h / 2, z), at(new THREE.ConeGeometry(r, 0.3, 12).rotateX(Math.PI), s * (W - 0.14), YC + 0.4, z)); } });
  const mirrors = [-1, 1].map((s) => mirrorPlane(s * (W - 0.03), -s)), k = { value: 0.5 };        // Wandspiegel in Spitzbogenform wie in der Krypta
  [-1, 1].forEach((s, i) => { const m = add(bboxUV(new THREE.ShapeGeometry(lancetPath(1.4, 2.5))).rotateY(-s * Math.PI / 2), mirrors[i].material(uTime, look.glow, k), s * (W - 0.03), YC + 0.3, -9.5); mirrors[i].own.push(m); put('gold', pipe(lancetPath(1.46, 2.56).getPoints().slice(0, -1).map((q) => v3(q.x, q.y, 0)), 0.05, 50).rotateY(-s * Math.PI / 2).translate(s * (W - 0.05), YC + 0.27, -9.5)); });

  // Klickziel: zwei Stränge aus je 22 Pfeifen um eine Lichtsäule
  const N = LITE ? 28 : 44, HALF = N / 2, mats = [shine('chrome'), shine('gold')], geo = mergeParts([new THREE.CylinderGeometry(0.06, 0.06, 1, 12), new THREE.ConeGeometry(0.06, 0.2, 12).rotateX(Math.PI).translate(0, -0.6, 0), new THREE.TorusGeometry(0.066, 0.014, 6, 16).rotateX(Math.PI / 2).translate(0, 0.46, 0)]);
  const helix = new THREE.Group(); body.add(helix); const strands = mats.map((m) => { const im = new THREE.InstancedMesh(geo, m, HALF); im.frustumCulled = false; helix.add(im); return im; }), o = new THREE.Object3D(), lit = new Float32Array(N);
  const tips = Array.from({ length: N }, () => glowPoints(helix, [v3(0, 0, 0)], look.glow, 0.95, 0));
  const beam = add(new THREE.CapsuleGeometry(0.13, 2.5, 5, 16), glow(0xfff0c8), 0, 0, 0, body);
  put('oil', at(new THREE.CylinderGeometry(0.28, 1.15, 0.24, 26), 0, YC + 0.12, TZ)); put('gold', at(new THREE.TorusGeometry(1.12, 0.05, 8, 44).rotateX(Math.PI / 2), 0, YC + 0.05, TZ));
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.4)], look.glow, 4.8, 0.2);
  finish();
  scene.add(new THREE.HemisphereLight(0xffeede, 0x5a2a5a, 1.1));
  const main = light(look.glow, 8, 8, 0, YC + 2.4, TZ + 1.7); light(0xff7a9a, 9, 10, 0, YC + 3.6, -13.8); light(0xffd8b0, 7, 9, 0, YC + 3, -7.6);
  let swell = 0, wave = 9, turn = 0, next = 0;
  return {
    scene, size: [2.7, 3.2, 1.8], color: look.glow, ring: 1.5,
    hit() { for (let q = 0; q < 2; q++) lit[next = (next + 1) % N] = 1; },           // die Töne laufen die Wendel hinauf
    special() { swell = 1; wave = 0; },
    reflect(renderer, camera) { turn = 1 - turn; mirrors[turn].render(renderer, scene, camera); },
    update(t, dt, pulse) {
      uTime.value = t; swell = Math.max(0, swell - dt * 0.7); wave += dt * 34; helix.rotation.y = t * 0.3 + swell * swell * 2.4;
      for (let i = 0; i < N; i++) {
        const strand = i % 2, q = (i >> 1) / (HALF - 1), a = q * Math.PI * 3.2 + strand * Math.PI, near = Math.exp(-(((i >> 1) - wave) ** 2) / 6); if (near > 0.6) lit[i] = 1; lit[i] = Math.max(0, lit[i] - dt * 1.5);
        const R = 0.98 + near * 0.35 + pulse * 0.04 + Math.sin(t * 1.1 + i) * 0.015, L = 0.55 + 0.35 * Math.sin(q * Math.PI) + lit[i] * 0.12, y = lerp(-1.15, 1.15, q) + Math.sin(t * 1.6 + q * 9) * 0.04;
        o.position.set(Math.cos(a) * R, y, Math.sin(a) * R); o.scale.set(1 + lit[i] * 0.3, L, 1 + lit[i] * 0.3); o.updateMatrix(); strands[strand].setMatrixAt(i >> 1, o.matrix);
        tips[i].position.set(Math.cos(a) * R, y + L * 0.5, Math.sin(a) * R); tips[i].material.opacity = lit[i] * 0.9;
      }
      strands.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); beam.scale.set(0.8 + pulse * 0.5 + swell, 1, 0.8 + pulse * 0.5 + swell);
      main.intensity = 8 + pulse * 7 + swell * 24; halo.material.opacity = 0.14 + pulse * 0.18 + swell * 0.45;
    },
  };
}

/* ---------- Culture Vault: ein Tropfen, der sich teilt ---------- */
function cultureVault(shared) {
  const look = LOOK.culture; resetSeed(909);
  const profile = Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (1 - i / 14); return [Math.cos(a) * W, i === 0 || i === 14 ? 0 : 0.9 + Math.sin(a) * 3.3]; });
  const { scene, body, add, light, put, finish, uTime, fx } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(gable(profile))), new THREE.MeshBasicMaterial({ map: veil(220, 190, look.veil, 4.4), fog: false, color: 0x9a9aa8 }), 0, YC, ZB + 0.06);
  // Wellenringe im Boden, als wäre er flüssig
  put('steel', ...(LITE ? [1.35, 2.2] : [1.35, 1.75, 2.2, 2.7, 3.2]).map((r, i) => new THREE.TorusGeometry(r, 0.05 - i * 0.006, 6, 60).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(0, YC + 0.01, TZ)));
  // Tropfen hängen an Fäden von der Decke, Schläuche ziehen an den Wänden entlang
  const still = { value: 0.012 }, calmHot = { value: 0 }, drop = (r) => { const g = new THREE.SphereGeometry(r, 22, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / r; if (y > 0) { const q = 1 - y * 0.75; p.setXYZ(i, p.getX(i) * q, p.getY(i) * (1 + y * 0.9), p.getZ(i) * q); } } return g; };
  const drops = [], lines = []; [[-2.2, -13.4, 1.5, 0.26], [-1.4, -14.6, 0.9, 0.2], [1.5, -14.5, 1.2, 0.24], [2.3, -13, 1.7, 0.3], [-2.6, -10.2, 1.0, 0.2], [2.6, -10, 0.9, 0.22], [0.6, -14.9, 0.7, 0.16]].filter((_, i) => !LITE || i % 3 === 0).forEach(([x, z, L, r]) => { const y = YC + 0.9 + 3.3 * Math.sqrt(1 - (x / W) ** 2); drops.push(drop(r).translate(x, y - L - r * 1.9, z)); lines.push(v3(x, y, z), v3(x, y - L, z)); });
  add(mergeParts(drops), irisMaterial(uTime, still, calmHot, 3)); hairlines(scene, lines, 0xd8e8ff, 0.7);
  [-1, 1].forEach((s) => (LITE ? [1.5] : [0.7, 1.5, 2.4]).forEach((h, i) => put(i === 1 ? 'oil' : 'blue', pipe(Array.from({ length: 14 }, (_, q) => v3(s * (W - 0.32 - (h > 2 ? 0.3 : 0) - 0.1 * Math.sin(q * 1.3 + i)), YC + h + 0.22 * Math.sin(q * 0.9 + i * 2), -5.6 - q * 0.75)), 0.1 - i * 0.015, 70))));
  clouds(scene, fx, [[[[-2.6, YC + 3, -13.6], [-1, YC + 3.6, -14.6], [1.2, YC + 3.5, -14.8], [2.6, YC + 2.9, -13.8]], 0.15]], { low: '#0f4a50', high: '#7a4a9a', rim: '#c0f0e0', y0: YC + 2.6, y1: YC + 4, fog: look.fog });
  // Klickziel: ein großer Tropfen und vier kleine, die beim Teilen herausspringen und wieder verschmelzen
  const uAmp = { value: 0.04 }, uHot = { value: 0 }, blob = (r, d, seed) => add(new THREE.IcosahedronGeometry(r, d), irisMaterial(uTime, uAmp, uHot, seed), 0, 0, 0, body);
  const big = blob(0.98, 6, 0), small = [0, 1, 2, 3].map((i) => blob(0.42, 4, i * 2 + 1));
  put('chrome', at(new THREE.CylinderGeometry(0.5, 0.8, 0.14, 26), 0, YC + 0.07, TZ));
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ - 0.6)], look.glow, 5.5, 0.25);
  finish();
  scene.add(new THREE.HemisphereLight(0xd0f0ff, 0x3a2450, 1.2));
  const main = light(look.glow, 8, 8, 0, YC + 2.3, TZ + 1.7); light(0xff7ac0, 8, 9, -1.5, YC + 2.6, -14); light(0x5ad8d0, 7, 9, 1, YC + 3, -7.6);
  let split = 0, want = 0;
  return {
    scene, size: [2.4, 2.4, 1.8], color: look.glow, ring: 1.6,
    special() { want = 1; },
    update(t, dt, pulse) {
      uTime.value = t; want = Math.max(0, want - dt * 0.8); split = lerp(split, want > 0.2 ? 1 : 0, 1 - Math.exp(-dt * 7)); uAmp.value = 0.035 + pulse * 0.05 + split * 0.03; uHot.value = pulse * 0.5 + split;
      big.scale.set(1 + pulse * 0.1 - split * 0.3, 1 - pulse * 0.08 - split * 0.3 + Math.sin(t * 1.2) * 0.03, 1 - split * 0.3); big.rotation.y = t * 0.25;
      small.forEach((m, i) => { const a = (i / 4) * Math.PI * 2 + t * 0.6, r = 0.5 + Math.sin(t * 0.8 + i * 1.7) * 0.12 + split * 0.95; m.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.9, Math.sin(a * 2 + t) * 0.3); m.scale.setScalar(1 + split * 0.35 + pulse * 0.1); });
      main.intensity = 8 + pulse * 7 + split * 22; halo.material.opacity = 0.16 + pulse * 0.2 + split * 0.4;
    },
  };
}

/* ---------- Reactor Nave: Brennstäbe um einen Kern ---------- */
function reactorNave(shared) {
  const look = LOOK.reactor; resetSeed(1986);
  const { scene, body, add, light, put, finish, uTime } = base(look, shared, [[-W, 0], [-W, 2.3], [-W * 0.58, 4.1], [W * 0.58, 4.1], [W, 2.3], [W, 0]]);
  // Stirnwand: Wabe aus Kanälen, in denen es glimmt; die Helligkeit wandert von innen nach außen
  const cells = []; for (let r = -6; r <= 6; r++) for (let q = -8; q <= 8; q++) { const x = (q + (r % 2 ? 0.5 : 0)) * 0.42, y = 2 + r * 0.364, d = Math.hypot(x, y - 2); if (d < 1.95 && Math.abs(x) < W - 0.3) cells.push([x, y, d]); }
  put('steel', ...cells.map(([x, y]) => new THREE.TorusGeometry(0.19, 0.03, 5, 14).translate(x, YC + y, ZB + 0.14)), new THREE.TorusGeometry(2.15, 0.11, 8, 60).translate(0, YC + 2, ZB + 0.16));
  const lamp = new THREE.InstancedMesh(new THREE.CircleGeometry(0.16, 6), new THREE.MeshBasicMaterial(), cells.length); lamp.frustumCulled = false; scene.add(lamp);
  const o = new THREE.Object3D(), col = new THREE.Color(), cold = new THREE.Color(0x3a0c10), warm = new THREE.Color(look.glow), hot = new THREE.Color(look.hot); cells.forEach(([x, y], i) => { o.position.set(x, YC + y, ZB + 0.12); o.updateMatrix(); lamp.setMatrixAt(i, o.matrix); lamp.setColorAt(i, cold); });
  // Wände: Rohre mit Ventilrädern, an der Decke Kugeln an Bögen
  [-1, 1].forEach((s) => { for (let i = 0; i < 12; i += LITE ? 3 : 1) { const z = -6.8 - i * 0.72, h = 1.5 + 0.35 * Math.sin(i * 1.3); put(i % 3 ? 'steel' : 'oil', pipe([v3(s * (W - 0.16), YC + 0.1, z), v3(s * (W - 0.16), YC + h, z), v3(s * (W - 0.5), YC + h + 0.5, z), v3(s * (W - 1.3), YC + 3.9, z)], 0.07 + (i % 3) * 0.02, 22)); }
    (LITE ? [-10.4] : [-8.2, -10.4, -12.6, -14.4]).forEach((z) => { put('clay', new THREE.TorusGeometry(0.27, 0.045, 6, 22).rotateY(Math.PI / 2).translate(s * (W - 0.3), YC + 1.15, z)); put('chrome', new THREE.ConeGeometry(0.1, 0.34, 10).rotateZ(s * Math.PI / 2).translate(s * (W - 0.42), YC + 1.15, z)); }); });
  put('orb', ...(LITE ? [-12.4] : [-8, -10.2, -12.4, -14.4]).map((z) => new THREE.SphereGeometry(0.22, 18, 12).translate(0, YC + 3.75, z)));
  // Boden: Abdeckplatte aus Ringen
  const floorGlow = glow(look.glow); add(mergeParts((LITE ? [1.9] : [1.3, 1.9, 2.6]).map((r) => new THREE.TorusGeometry(r, 0.016, 4, 54).rotateX(Math.PI / 2).translate(0, YC + 0.02, TZ))), floorGlow);
  put('steel', at(new THREE.CylinderGeometry(0.85, 1.1, 0.16, 18), 0, YC + 0.08, TZ)); put('oil', at(new THREE.TorusGeometry(1.0, 0.06, 8, 40).rotateX(Math.PI / 2), 0, YC + 0.17, TZ));
  // Klickziel: 18 Stäbe in zwei Ringen, jeder der neunzehnte ist der Kern
  const N = 18, spot = Array.from({ length: N }, (_, i) => { const inner = i < 6, a = inner ? (i / 6) * Math.PI * 2 : ((i - 6) / 12) * Math.PI * 2 + 0.26; return { a, r: inner ? 0.5 : 0.95, L: inner ? 1.9 : 1.45 }; });
  const rodGeo = mergeParts([new THREE.CylinderGeometry(0.075, 0.075, 1, 10), new THREE.TorusGeometry(0.085, 0.02, 5, 12).rotateX(Math.PI / 2).translate(0, 0.3, 0), new THREE.TorusGeometry(0.085, 0.02, 5, 12).rotateX(Math.PI / 2).translate(0, -0.3, 0)]);
  const rods = new THREE.InstancedMesh(rodGeo, shine('chrome'), N), tips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 12, 8), glow(look.glow), N * 2), cage = new THREE.Group(); [rods, tips].forEach((m) => { m.frustumCulled = false; cage.add(m); }); body.add(cage);
  const core = add(new THREE.IcosahedronGeometry(0.34, 1), glow(look.glow), 0, 0, 0, body), skin = add(new THREE.IcosahedronGeometry(0.46, 1), new THREE.MeshBasicMaterial({ color: 0xffd0a0, wireframe: true, transparent: true, opacity: 0.5 }), 0, 0, 0, body);
  const rings = [1.28, 1.4].map((r, i) => add(mergeParts([new THREE.TorusGeometry(r, 0.045, 7, 56), ...Array.from({ length: 8 }, (_, k) => new THREE.ConeGeometry(0.05, 0.2, 8).translate(0, r + 0.1, 0).rotateZ((k / 8) * Math.PI * 2))]), shine(i ? 'oil' : 'steel'), 0, 0, 0, body));
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.4)], look.glow, 4.6, 0.2);
  finish();
  scene.add(new THREE.HemisphereLight(0xffe4d8, 0x3a2a4a, 1.1));
  const main = light(look.glow, 8, 8, 0, YC + 2.2, TZ + 1.6); light(0xff5a3a, 9, 10, 0, YC + 2.8, -14); light(0x8ab0ff, 8, 9, 0, YC + 3, -7.4);
  let open = 0, left = 0, n = 0, last = 0;
  return {
    scene, size: [2.7, 3.0, 1.8], color: look.glow, ring: 1.6,
    special() { left = 0.6; },
    update(t, dt, pulse, power) {                                                   // power = Füllstand, fällt in der Kernschmelze
      uTime.value = t; left = Math.max(0, left - dt); if (power < last && power > 0.01 && (open > 0.5 || left > 0)) left = Math.max(left, 0.3); last = power;
      open = lerp(open, left > 0 ? 1 : 0, 1 - Math.exp(-dt * 6)); const k = Math.max(open, power * 0.6);
      cage.rotation.y = t * 0.25 + open * t * 0.4;
      spot.forEach((q, i) => { const lift = Math.sin(t * 1.4 + i * 2.1) * 0.1 + pulse * 0.16 * (i % 2 ? 1 : -1) + power * 0.25 * (i % 2 ? 1 : -1), r = q.r + open * 0.4 + pulse * 0.05; o.rotation.set(0, 0, 0); o.position.set(Math.cos(q.a) * r, lift, Math.sin(q.a) * r); o.scale.set(1, q.L, 1); o.updateMatrix(); rods.setMatrixAt(i, o.matrix); o.scale.setScalar(0.9 + k * 0.5); [-1, 1].forEach((s, j) => { o.position.y = lift + s * q.L * 0.5; o.updateMatrix(); tips.setMatrixAt(i * 2 + j, o.matrix); }); });
      rods.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
      col.copy(warm).lerp(hot, k * 0.8); tips.material.color.copy(col); core.material.color.copy(col).lerp(hot, pulse * 0.4); core.scale.setScalar(0.8 + pulse * 0.4 + power * 0.35 + open * 0.8 + Math.sin(t * 22) * 0.04 * k); core.rotation.y = t; skin.scale.setScalar(1 + pulse * 0.25 + open * 1.1); skin.rotation.y = -t * 0.5; skin.material.opacity = 0.5 - open * 0.2;
      rings.forEach((m, i) => { m.rotation.set(1.2 + Math.sin(t * 0.5 + i) * 0.35, t * (i ? -0.4 : 0.3) * (1 + open), 0); }); body.position.x = open > 0.5 ? (Math.random() - 0.5) * 0.035 : 0;
      if (n++ % 3 === 0) { cells.forEach(([, , d], i) => { const b = Math.max(0, Math.sin(d * 3.2 - t * (1.4 + open * 5))) * (0.35 + k * 0.65); col.copy(cold).lerp(warm, b).lerp(hot, Math.max(0, b - 0.6)); lamp.setColorAt(i, col); }); lamp.instanceColor.needsUpdate = true; }
      main.intensity = 7 + pulse * 7 + power * 6 + open * 20; halo.material.opacity = 0.12 + pulse * 0.18 + power * 0.12 + open * 0.4; floorGlow.color.copy(warm).multiplyScalar(0.5 + k * 0.7);
    },
  };
}

/* ---------- Halo Chapel: ein Fensterrad ohne Glas ---------- */
function haloChapel(shared) {
  const look = LOOK.halo; resetSeed(1999);
  const wave = (x) => 2.7 + 1.35 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)) + 0.22 * Math.abs(Math.cos((x / W) * Math.PI * 2)), profile = [[-W, 0], ...Array.from({ length: 21 }, (_, i) => { const x = (i / 10 - 1) * W; return [x, wave(x)]; }), [W, 0]];
  const { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  // Stirnwand: zwei Kaleidoskope übereinander drehen gegeneinander
  const tex = kaleidoscope(200, look.veil, 3.7), disc = add(new THREE.CircleGeometry(1.95, 48), new THREE.MeshBasicMaterial({ map: tex, fog: false, color: 0xa8a8b8 }), 0, YC + 2.05, ZB + 0.14), inner = add(new THREE.CircleGeometry(1.05, 36), new THREE.MeshBasicMaterial({ map: tex, fog: false, color: 0xd0d0e0 }), 0, YC + 2.05, ZB + 0.2);
  put('pearl', ...Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return new THREE.SphereGeometry(0.1 + (i % 2) * 0.04, 12, 8).translate(Math.cos(a) * 2.02, YC + 2.05 + Math.sin(a) * 2.02, ZB + 0.2); })); put('chrome', new THREE.TorusGeometry(1.08, 0.05, 7, 48).translate(0, YC + 2.05, ZB + 0.22));
  // Seiten: Säulen aus Perlen, dazwischen Spitzbögen; von der Decke hängen Spiegelkugeln
  [-1, 1].forEach((s) => (LITE ? [-9.4, -13.4] : [-7.4, -9.4, -11.4, -13.4, -15]).forEach((z, i) => { for (let k = 0; k < 9; k++) put(k % 4 === 2 ? 'orb' : 'pearl', new THREE.SphereGeometry(0.17 - Math.abs(k - 4) * 0.012, 12, 8).translate(s * (W - 0.28), YC + 0.18 + k * 0.3, z)); if (i < 4) put(i % 2 ? 'chrome' : 'gold', pipe(lancetPath(1.25, 2.3).getPoints().slice(0, -1).map((q) => v3(q.x, q.y, 0)), 0.045, 44).rotateY(-s * Math.PI / 2).translate(s * (W - 0.08), YC + 0.25, z - 1)); }));
  const balls = [], threads = []; [[-1.9, -13.6, 0.9, 0.26], [1.8, -14, 1.2, 0.3], [-2.3, -10.6, 0.8, 0.2], [2.4, -10.2, 1.0, 0.22], [0.5, -14.8, 0.6, 0.18]].filter((_, i) => !LITE || i < 2).forEach(([x, z, L, r]) => { const y = YC + wave(x); balls.push(new THREE.IcosahedronGeometry(r, 1).translate(x, y - L - r, z)); threads.push(v3(x, y, z), v3(x, y - L, z)); }); put('chrome', ...balls); hairlines(scene, threads, 0xffd8f0, 0.7);
  const beams = add(mergeParts([0, 1, 2, 3].map((i) => new THREE.ConeGeometry(0.55, 4.4, 14, 1, true).translate(0, -2.2, 0).rotateZ((i - 1.5) * 0.42))), new THREE.MeshBasicMaterial({ color: look.glow, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, YC + 4.1, -13.8);
  const floorMat = glow(look.glow); add(mergeParts((LITE ? [2] : [1.4, 2, 2.7]).flatMap((r, j) => [new THREE.TorusGeometry(r, 0.014, 4, 54).rotateX(Math.PI / 2).translate(0, YC + 0.02, TZ), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + j * 0.26; return new THREE.SphereGeometry(0.045, 8, 6).translate(Math.cos(a) * r, YC + 0.04, TZ + Math.sin(a) * r); })])), floorMat);
  put('steel', at(new THREE.CylinderGeometry(0.12, 0.6, 0.5, 18), 0, YC + 0.25, TZ - 0.1));
  // Klickziel: drei Blütenkränze aus Spitzbögen, die gegeneinander drehen
  const petals = [[12, 0.62, 0.36, 0.72, 'chrome', 0], [10, 0.36, 0.3, 0.6, 'gold', 0.16], [8, 0.16, 0.2, 0.42, 'pearl', 0.3]].map(([n, r, w, h, m, z]) => add(mergeParts(Array.from({ length: n }, (_, i) => pipe(lancetPath(w, h).getPoints().map((q) => v3(q.x, q.y + r, 0)).slice(0, -1), 0.032, 22, true, 6).rotateZ((i / n) * Math.PI * 2))), shine(m), 0, 0, z, body));
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial(), 12), o = new THREE.Object3D(), col = new THREE.Color(); gems.frustumCulled = false; body.add(gems);
  const eye = add(new THREE.SphereGeometry(0.2, 22, 16), shine('orb'), 0, 0, 0.4, body), iris = add(new THREE.TorusGeometry(0.25, 0.03, 7, 30), glow(look.glow), 0, 0, 0.4, body);
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ - 0.3)], look.glow, 5.2, 0.22);
  finish();
  scene.add(new THREE.HemisphereLight(0xfff0ff, 0x4a2a6a, 1.15));
  const main = light(look.glow, 8, 8, 0, YC + 2.3, TZ + 1.7); light(0x5ad8ff, 9, 10, -1.2, YC + 2.9, -13.8); light(0xffd08a, 7, 9, 1, YC + 3, -7.6);
  let speed = 0, spin = 0, flash = 0;
  return {
    scene, size: [2.7, 2.9, 1.6], color: look.glow, ring: 1.6,
    special() { speed = 16; flash = 1; },
    update(t, dt, pulse, power) {
      uTime.value = t; speed *= Math.exp(-dt * 1.5); flash = Math.max(0, flash - dt * 0.7); spin += dt * (0.25 + power * 0.7 + pulse * 1.4 + speed);
      petals.forEach((m, i) => { m.rotation.z = spin * [1, -1.5, 2.2][i]; m.rotation.x = Math.sin(t * 0.7 + i) * 0.1; m.scale.setScalar(1 + pulse * 0.07 * (i + 1) + Math.sin(t * 1.5 + i * 2) * 0.025 + flash * 0.12); });
      const hue = t * 0.06 + spin * 0.05; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + spin, r = 1.36 + pulse * 0.08; o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.05); o.rotation.set(0, t * 2, a); o.scale.setScalar(i / 12 < power ? 1.5 : 0.8 + flash); o.updateMatrix(); gems.setMatrixAt(i, o.matrix); gems.setColorAt(i, col.setHSL((hue + i / 12) % 1, 0.9, i / 12 < power || flash > 0.1 ? 0.75 : 0.42)); } gems.instanceMatrix.needsUpdate = gems.instanceColor.needsUpdate = true;
      col.setHSL((0.88 + Math.sin(t * 0.4) * 0.08) % 1, 0.9, 0.7); iris.material.color.copy(col); iris.scale.setScalar(1 + pulse * 0.3); eye.scale.setScalar(1 + pulse * 0.2 + flash * 0.3); floorMat.color.copy(col).multiplyScalar(0.6 + pulse * 0.3 + flash * 0.4); halo.material.color.copy(col); main.color.copy(col);
      disc.rotation.z = -t * 0.05 - spin * 0.04; inner.rotation.z = t * 0.08 + spin * 0.06; beams.rotation.z = Math.sin(t * 0.5) * 0.25; beams.material.opacity = 0.05 + flash * 0.12; main.intensity = 8 + pulse * 7 + flash * 18; halo.material.opacity = 0.14 + pulse * 0.18 + flash * 0.4;
    },
  };
}

/* ---------- Thorn Garden: eine Rose im verwilderten Gewächshaus ---------- */
function thornGarden(shared) {
  const look = LOOK.garden; resetSeed(1887);
  const profile = [[-W, 0], [-W, 2.3], [-W * 0.5, 3.6], [0, 4.3], [W * 0.5, 3.6], [W, 2.3], [W, 0]], { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(gable(profile))), new THREE.MeshBasicMaterial({ map: veil(220, 180, look.veil, 6.2), fog: false, color: 0xb0b0b0 }), 0, YC, ZB + 0.06);
  put('steel', ...[-1.7, 0, 1.7].map((x) => pipe([v3(x, YC, ZB + 0.12), v3(x, YC + 2, ZB + 0.12), v3(x, YC + 3.9 - Math.abs(x) * 0.5, ZB + 0.12)], 0.045, 10)), pipe([v3(-W, YC + 2.3, ZB + 0.12), v3(0, YC + 2.3, ZB + 0.12), v3(W, YC + 2.3, ZB + 0.12)], 0.045, 8));      // Sprossen des Glashauses
  // Ranken klettern an Wänden und Decke, mit Dornen und Knospen
  const buds = [], leaves = [];
  for (let i = 0; i < (LITE ? 4 : 10); i++) {
    const s = i % 2 ? 1 : -1, z0 = -6.8 - i * (LITE ? 2.1 : 0.85), path = [v3(s * (W - 0.2), YC, z0), v3(s * (W - 0.3 + rr(-0.1, 0.1)), YC + 1.2, z0 - 0.3), v3(s * (W - 0.35), YC + 2.3, z0 + 0.25), v3(s * W * 0.55, YC + 3.35, z0 - 0.2), v3(s * 0.7, YC + 3.75 + rr(-0.2, 0), z0 + 0.2)], curve = new THREE.CatmullRomCurve3(path);
    put(i % 3 ? 'oil' : 'steel', pipe(path, 0.075 - (i % 3) * 0.012, 40, false, 7));
    for (let k = 1; k < 13; k++) { const p = curve.getPoint(k / 13), a = k * 2.4; put('chrome', new THREE.ConeGeometry(0.022, 0.16, 6).translate(0, 0.1, 0).rotateZ(Math.cos(a) * 1.5).rotateX(Math.sin(a) * 1.5).translate(p.x, p.y, p.z)); if (k % 3 === 0) leaves.push(new THREE.SphereGeometry(0.13, 10, 6).scale(1, 0.2, 0.55).rotateY(a).rotateZ(s * 0.6).translate(p.x - s * 0.1, p.y, p.z)); if (k % 6 === 4) buds.push(new THREE.SphereGeometry(0.09, 12, 8).scale(1, 1.25, 1).translate(p.x - s * 0.06, p.y - 0.1, p.z)); }
  }
  add(mergeParts(leaves), new THREE.MeshBasicMaterial({ color: '#3f8f2f' })); const budMat = glow(look.petal); add(mergeParts(buds), budMat);
  // Klickziel: Rose aus vier Blattkränzen, jedes Blatt kippt einzeln auf
  const petal = new THREE.SphereGeometry(0.5, 14, 10), pp = petal.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / 0.5, x = pp.getX(i), z = pp.getZ(i); pp.setXYZ(i, x * (0.62 + 0.38 * y), pp.getY(i) * 1.15 + 0.5, z * 0.16 + x * x * 0.9 * 0.6 - 0.12 * Math.max(0, y) ** 2); } petal.computeVertexNormals();
  const LAYERS = [[4, 0.52, 0.1], [6, 0.72, 0.5], [8, 0.95, 0.95], [10, 1.15, 1.4]], mats = ['#ffd0dc', '#ff8ab0', '#f04a82', '#b0245e'].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.28, roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide, flatShading: true }));
  const rose = new THREE.Group(); rose.rotation.x = 0.95; rose.position.y = -0.1; body.add(rose); const rings = LAYERS.map(([n], i) => { const m = new THREE.InstancedMesh(petal, mats[i], n); m.frustumCulled = false; rose.add(m); return m; }), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const heart = add(new THREE.IcosahedronGeometry(0.2, 1), glow('#ffe9a0'), 0, 0.28, 0, rose);
  put('oil', pipe([v3(0, YC + 0.05, TZ - 0.4), v3(0.16, YC + 0.6, TZ - 0.3), v3(-0.08, YC + 1.1, TZ - 0.25), v3(0, YC + 1.6, TZ - 0.1)], 0.11, 26, false, 8), ...[0, 1, 2, 3, 4].map((i) => pipe([v3(0, YC + 0.1, TZ - 0.35), v3(Math.cos(i * 1.26) * 0.6, YC + 0.22, TZ - 0.2 + Math.sin(i * 1.26) * 0.5), v3(Math.cos(i * 1.26) * 1.3, YC + 0.04, TZ - 0.2 + Math.sin(i * 1.26) * 1)], 0.06, 16, false, 6)));
  const ringMat = glow(look.glow); add(mergeParts((LITE ? [1.9] : [1.4, 2, 2.8]).map((r) => new THREE.TorusGeometry(r, 0.016, 4, 54).rotateX(Math.PI / 2).translate(0, YC + 0.02, TZ))), ringMat);
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ - 0.4)], look.petal, 5, 0.18); finish();
  scene.add(new THREE.HemisphereLight(0xf0ffe0, 0x3a2a4a, 1.25)); const main = light(look.petal, 8, 8, 0, YC + 2.5, TZ + 1.7); light(0xc8ff8a, 10, 10, 0, YC + 3, -14); light(0xfff0b0, 8, 9, 0, YC + 3, -7.4);
  let open = 0.15, bloom = 0, want = 0;
  return {
    scene, size: [2.5, 2.5, 1.8], color: look.glow, ring: 1.6,
    special() { want = 1; },
    update(t, dt, pulse, power) {
      uTime.value = t; want = Math.max(0, want - dt * 0.5); bloom = lerp(bloom, want > 0.15 ? 1 : 0, 1 - Math.exp(-dt * 5)); open = lerp(open, 0.15 + power * 0.85, 1 - Math.exp(-dt * 4)); rose.rotation.y = Math.sin(t * 0.4) * 0.25; rose.rotation.z = t * 0.08; rose.scale.setScalar(0.92 + pulse * 0.05 + bloom * 0.1);
      LAYERS.forEach(([n, s, lean], k) => { const m = rings[k]; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.5; o.position.set(0, 0, 0); o.rotation.set((lean * (0.3 + 0.9 * open) + bloom * 0.25) + Math.sin(t * 1.3 + i + k * 2) * 0.03 + pulse * 0.06, a, 0); o.scale.setScalar(s * (0.8 + open * 0.25)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; mats[k].emissiveIntensity = 0.24 + pulse * 0.2 + bloom * 0.5 + (power * 4 > k ? 0.16 : 0); });
      heart.scale.setScalar(0.8 + pulse * 0.4 + open * 0.4 + bloom * 0.8); heart.rotation.y = t; budMat.color.set(look.petal).multiplyScalar(0.8 + 0.3 * Math.sin(t * 1.7) + bloom * 0.4); ringMat.color.set(look.glow).multiplyScalar(0.5 + power * 0.6 + pulse * 0.3); main.intensity = 8 + pulse * 7 + power * 6 + bloom * 20; halo.material.opacity = 0.1 + pulse * 0.16 + power * 0.1 + bloom * 0.4;
    },
  };
}

/* ---------- Star Vault: Planeten auf Ringen unter einer gemalten Kuppel ---------- */
function starVault(shared) {
  const look = LOOK.stars; resetSeed(1572);
  const profile = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (1 - i / 16); return [Math.cos(a) * W, i === 0 || i === 16 ? 0 : 1 + Math.sin(a) * 3.2]; }), { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(gable(profile))), new THREE.MeshBasicMaterial({ map: veil(220, 190, look.veil, 9.3), fog: false, color: 0xc0c0d0 }), 0, YC, ZB + 0.06);
  // Sterne und Sternbilder an Kuppel und Stirnwand
  const stars = [], lines = []; let prev = null; for (let i = 0; i < (LITE ? 46 : 110); i++) { const a = rr(0.25, 2.9), z = rr(-15.2, -6.5), p = v3(Math.cos(a) * (W - 0.12), YC + 1 + Math.sin(a) * 3.08, z); stars.push(new THREE.OctahedronGeometry(0.025 + (i % 5) * 0.012, 0).translate(p.x, p.y, p.z)); if (i % 3 && prev && prev.distanceTo(p) < 3) lines.push(prev, p); prev = p; }
  for (let i = 0; i < (LITE ? 16 : 34); i++) stars.push(new THREE.OctahedronGeometry(0.025 + (i % 4) * 0.014, 0).translate(rr(-2.8, 2.8), YC + rr(1.2, 3.7), ZB + 0.16));
  const starMat = glow(0xffffff); add(mergeParts(stars), starMat); hairlines(scene, lines, 0xbfcaff, 0.5);
  // große Bögen mit Spiegeln an den Seiten, dazwischen Monde in allen Phasen
  const mirrors = [-1, 1].map((s) => mirrorPlane(s * (W - 0.04), -s)), k = { value: 0.6 }; [-1, 1].forEach((s, i) => (LITE ? [-10.4] : [-8.4, -11, -13.6]).forEach((z) => { const m = add(bboxUV(new THREE.ShapeGeometry(lancetPath(1.6, 2.5))).rotateY(-s * Math.PI / 2), mirrors[i].material(uTime, look.glow, k), s * (W - 0.04), YC + 0.15, z); mirrors[i].own.push(m); put('gold', pipe(lancetPath(1.68, 2.58).getPoints().slice(0, -1).map((q) => v3(q.x, q.y - 0.03, 0)), 0.055, 46).rotateY(-s * Math.PI / 2).translate(s * (W - 0.07), YC + 0.15, z)); }));
  put('steel', ...[-1.9, -0.95, 0, 0.95, 1.9].map((x, i) => new THREE.TorusGeometry(0.2, 0.06, 7, 22, 2 + Math.abs(i - 2) * 1.6).rotateZ(i).translate(x, YC + 3.55 - Math.abs(x) * 0.28, ZB + 0.2)));
  // Boden: Himmelskarte aus Kreisen und Strahlen
  const mapMat = glow(look.glow); add(mergeParts([...(LITE ? [1.7] : [1.3, 1.9, 2.7]).map((r) => new THREE.TorusGeometry(r, 0.014, 4, 60).rotateX(Math.PI / 2).translate(0, YC + 0.02, TZ)), ...Array.from({ length: 12 }, (_, i) => new THREE.BoxGeometry(0.5, 0.012, 0.016).translate(1.55, 0, 0).rotateY((i / 12) * Math.PI * 2).translate(0, YC + 0.02, TZ))]), mapMat);
  put('gold', at(new THREE.CylinderGeometry(0.1, 0.5, 0.5, 18), 0, YC + 0.25, TZ), pipe([v3(0, YC + 0.4, TZ), v3(0, YC + 0.8, TZ), v3(0, YC + CY - 0.3, TZ)], 0.05, 10)); put('steel', at(new THREE.CylinderGeometry(0.85, 1, 0.1, 30), 0, YC + 0.05, TZ));
  // Klickziel: Sonne, sechs Bahnen in verschiedenen Neigungen, auf jeder ein Planet
  const sun = add(new THREE.IcosahedronGeometry(0.3, 2), glow(look.sun), 0, 0, 0, body), crown = add(mergeParts(Array.from({ length: 14 }, (_, i) => new THREE.ConeGeometry(0.03, 0.2 + (i % 2) * 0.1, 6).translate(0, 0.42, 0).rotateZ((i / 14) * Math.PI * 2))), shine('gold'), 0, 0, 0, body);
  const COLORS = ['#ff9a5a', '#8fd0ff', '#b6f05a', '#ff6a9a', '#c89aff', '#ffe08a'], orbits = COLORS.map((c, i) => { const g = new THREE.Group(), R = 0.52 + i * 0.16, size = [0.075, 0.1, 0.085, 0.13, 0.11, 0.09][i]; body.add(g); g.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 5, 64), shine(i % 2 ? 'chrome' : 'gold'))); const p = new THREE.Group(); g.add(p); p.add(new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.4 }))); if (i === 3 || i === 5) p.add(new THREE.Mesh(new THREE.TorusGeometry(size * 1.7, 0.012, 4, 30).rotateX(1.2), shine('pearl'))); return { g, p, R, a: i * 1.3, tilt: [0.5 + i * 0.22, i * 0.7] }; });
  const ray = add(new THREE.CylinderGeometry(0.025, 0.025, 3, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, body);
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.2)], look.sun, 4.6, 0.2); finish();
  scene.add(new THREE.HemisphereLight(0xe0e6ff, 0x3a2a5a, 1.2)); const main = light(look.sun, 9, 8, 0, YC + 2.2, TZ + 1.5); light(0x8a9aff, 10, 10, 0, YC + 3, -14); light(0xd0b0ff, 7, 9, 0, YC + 3, -7.4);
  let line = 0, want = 0, speed = 1, turn = 0;
  return {
    scene, size: [2.8, 2.8, 1.8], color: look.glow, ring: 1.6,
    special() { want = 1; },
    reflect(renderer, camera) { turn = 1 - turn; mirrors[turn].render(renderer, scene, camera); },
    update(t, dt, pulse, power) {
      uTime.value = t; want = Math.max(0, want - dt * 0.45); line = lerp(line, want > 0.2 ? 1 : 0, 1 - Math.exp(-dt * 6)); speed = 0.5 + power * 1.2 + pulse * 1.5;
      orbits.forEach((q, i) => { q.a += dt * speed * (1.1 - i * 0.13) * (1 - line); const near = Math.round(q.a / Math.PI) * Math.PI, a = lerp(q.a, near, line); q.g.rotation.set(lerp(q.tilt[0] + Math.sin(t * 0.3 + i) * 0.12, 0.15, line), lerp(Math.sin(t * 0.23 + i * 2) * 0.5, 0, line), lerp(q.tilt[1], 0, line)); q.p.position.set(Math.cos(a) * q.R, Math.sin(a) * q.R, 0); q.p.rotation.y = t; q.p.scale.setScalar(1 + pulse * 0.15 + line * 0.4 + (i / 6 < power ? 0.15 : 0)); });
      sun.scale.setScalar(0.9 + pulse * 0.25 + line * 0.6 + Math.sin(t * 3) * 0.02); sun.rotation.y = t * 0.4; crown.rotation.z = -t * 0.3; crown.scale.setScalar(1 + pulse * 0.15 + line * 0.5); ray.material.opacity = line * 0.9; ray.scale.set(1, 1 + line * 2, 1 + line * 2); starMat.color.setScalar(0.75 + 0.25 * Math.sin(t * 1.9) + line * 0.4); mapMat.color.set(look.glow).multiplyScalar(0.35 + power * 0.4 + line * 0.5);
      main.intensity = 8 + pulse * 7 + line * 24; halo.material.opacity = 0.14 + pulse * 0.16 + line * 0.5;
    },
  };
}

/* ---------- Bell Foundry: Ofen, glühende Rinnen, die große Glocke ---------- */
const bellShape = (s = 1) => new THREE.LatheGeometry([[0, 0.62], [0.16, 0.6], [0.27, 0.5], [0.32, 0.26], [0.36, 0], [0.44, -0.26], [0.6, -0.46], [0.64, -0.52], [0.58, -0.53]].map(([x, y]) => new THREE.Vector2(x * s, y * s)), 28);
function bellFoundry(shared) {
  const look = LOOK.foundry; resetSeed(1453);
  const profile = [[-W, 0], [-W, 2.6], [-W * 0.6, 3.7], [0, 4.3], [W * 0.6, 3.7], [W, 2.6], [W, 0]], { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(gable(profile))), new THREE.MeshBasicMaterial({ map: veil(220, 190, look.veil, 4.4), fog: false, color: 0xc0b0a0 }), 0, YC, ZB + 0.06);
  // Ofen an der Stirnwand: Spitzbogen voller Glut
  const furnaceMat = new THREE.MeshBasicMaterial({ color: look.fire, fog: false }); add(new THREE.ShapeGeometry(lancetPath(1.7, 2.4)), furnaceMat, 0, YC, ZB + 0.12); put('steel', pipe(lancetPts(1.86, 2.52, 0).map((q) => q.add(v3(0, YC + 1.26, ZB + 0.16))), 0.09, 50, true));
  // glühende Rinnen im Boden und hängende Glöckchen an Ketten
  const channel = glow(look.fire), rails = []; [-1.6, 1.6].forEach((x) => rails.push(at(new THREE.BoxGeometry(0.16, 0.02, 9.6), x, YC + 0.012, -10.4))); for (let i = 0; i < 5; i++) rails.push(at(new THREE.BoxGeometry(3.2, 0.02, 0.12), 0, YC + 0.012, -6.6 - i * 2.2)); add(mergeParts(rails), channel);
  const small = [], chains = []; for (let i = 0; i < (LITE ? 4 : 10); i++) { const s = i % 2 ? 1 : -1, x = s * rr(1.6, 2.9), z = -6.6 - i * (LITE ? 2.2 : 0.9), y = YC + rr(2.1, 3.2), top = YC + 3.9 - Math.abs(x) * 0.35; chains.push(pipe([v3(x, top, z), v3(x, (top + y) / 2, z), v3(x, y + 0.2, z)], 0.012, 6, false, 4)); small.push(bellShape(0.34 + (i % 3) * 0.08).translate(x, y, z)); }
  put('steel', ...chains); add(mergeParts(small), shine('gold'));
  // Klickziel: große Glocke am Joch, darin der Klöppel
  put('steel', at(new THREE.BoxGeometry(2.4, 0.16, 0.22), 0, YC + CY + 0.92, TZ), at(new THREE.BoxGeometry(0.16, 2.6, 0.2), -1.18, YC + 1.3, TZ), at(new THREE.BoxGeometry(0.16, 2.6, 0.2), 1.18, YC + 1.3, TZ));
  const pivot = new THREE.Group(); pivot.position.y = 0.86; body.add(pivot); const bell = new THREE.Group(); bell.position.y = -0.86; pivot.add(bell);
  add(bellShape(1.25), shine('gold'), 0, 0, 0, bell); add(bellShape(1.18), shine('oil'), 0, -0.02, 0, bell); add(mergeParts([new THREE.TorusGeometry(0.62, 0.035, 8, 40).rotateX(Math.PI / 2).translate(0, -0.3, 0), new THREE.TorusGeometry(0.47, 0.03, 8, 40).rotateX(Math.PI / 2).translate(0, 0.05, 0), new THREE.TorusGeometry(0.1, 0.04, 8, 20).translate(0, 0.82, 0)]), shine('chrome'), 0, 0, 0, bell);
  const clapper = new THREE.Group(); clapper.position.y = 0.6; bell.add(clapper); add(pipe([v3(0, 0, 0), v3(0, -0.5, 0), v3(0, -0.95, 0)], 0.03, 6), shine('steel'), 0, 0, 0, clapper); const ball = add(new THREE.SphereGeometry(0.13, 16, 12), glow(look.fire), 0, -1, 0, clapper);
  const waves = add(mergeParts([1, 1.4, 1.8].map((r) => new THREE.TorusGeometry(r, 0.02, 5, 60))), new THREE.MeshBasicMaterial({ color: look.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 0, -0.2, 0, body);
  const sparks = glowPoints(scene, Array.from({ length: LITE ? 20 : 50 }, () => v3(rr(-3, 3), YC + rr(0.2, 3.8), rr(-15, -6))), look.fire, 0.08, 0.7), sp = sparks.geometry.attributes.position;
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.3)], look.fire, 5, 0.16); finish();
  scene.add(new THREE.HemisphereLight(0xffd0b0, 0x2a0a10, 1.1)); const main = light(look.fire, 9, 8, 0, YC + 2.4, TZ + 1.7), oven = light(0xff6a1a, 14, 10, 0, YC + 1.5, ZB + 1);
  let swing = 0, kick = 0, want = 0;
  return {
    scene, size: [2.6, 2.6, 1.8], color: look.glow, ring: 1.6,
    special() { want = 1; kick = 1; },
    update(t, dt, pulse, power) {
      uTime.value = t; want = Math.max(0, want - dt * 0.35); kick = Math.max(0, kick - dt * 0.6); swing += dt * (1.4 + power * 1.5);
      pivot.rotation.z = Math.sin(swing) * (0.05 + power * 0.08 + pulse * 0.05 + kick * 0.35); clapper.rotation.z = Math.sin(swing - 0.7) * (0.12 + power * 0.1 + kick * 0.5); ball.material.color.set(look.fire).multiplyScalar(0.8 + pulse * 0.6 + want * 0.8);
      waves.scale.setScalar(1 + ((t * 0.6) % 1) * (0.4 + want)); waves.material.opacity = (want * 0.7 + pulse * 0.25) * (1 - ((t * 0.6) % 1));
      const glowk = 0.75 + 0.25 * Math.sin(t * 2.3) + want * 0.6; channel.color.set(look.fire).multiplyScalar(glowk * (0.6 + power * 0.5)); furnaceMat.color.set(look.fire).multiplyScalar(0.8 + 0.2 * Math.sin(t * 3.1) + want * 0.4);
      for (let i = 0; i < sp.count; i++) { let y = sp.getY(i) + dt * (0.3 + (i % 3) * 0.15 + want); if (y > YC + 4) y = YC + 0.2; sp.setY(i, y); } sp.needsUpdate = true;
      main.intensity = 8 + pulse * 6 + want * 22; oven.intensity = 12 + 4 * Math.sin(t * 2.7) + want * 10; halo.material.opacity = 0.12 + pulse * 0.15 + want * 0.45;
    },
  };
}

/* ---------- Drowned Baptistry: Taufbecken unter leuchtendem Wasser ---------- */
function drownedBaptistry(shared) {
  const look = LOOK.font; resetSeed(1776);
  const profile = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [Math.cos(a) * W, i === 0 || i === 12 ? 0 : 1.2 + Math.sin(a) * 3]; }), { scene, body, add, light, put, finish, uTime } = base(look, shared, profile);
  add(bboxUV(new THREE.ShapeGeometry(gable(profile))), new THREE.MeshBasicMaterial({ map: veil(220, 190, look.veil, 7.7), fog: false, color: 0xb0c0c0 }), 0, YC, ZB + 0.06);
  // Säulen, halb im Wasser, darüber Bögen
  for (const s of [-1, 1]) for (let i = 0; i < (LITE ? 2 : 4); i++) { const z = -7 - i * (LITE ? 4 : 2.2); put('pearl', at(new THREE.CylinderGeometry(0.2, 0.24, 3.4, 12), s * (W - 0.5), YC + 1.7, z)); put('gold', at(new THREE.TorusGeometry(0.26, 0.05, 6, 16).rotateX(Math.PI / 2), s * (W - 0.5), YC + 3.35, z)); }
  // Wasser: durchscheinende Fläche, deren Muster langsam zieht, darunter dunkle Tiefe
  const waterTex = veil(160, 160, [[0, '#04202a'], [0.4, '#0c6a7a'], [0.7, '#4ae0c0'], [1, '#e0fff8']], 3.3); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(3, 4);
  const water = add(new THREE.PlaneGeometry(2 * W, 10.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: waterTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false }), 0, YC + 0.42, ZM);
  // Blasen steigen auf
  const N = LITE ? 24 : 60, bubbles = glowPoints(scene, Array.from({ length: N }, () => v3(rr(-3, 3), YC + rr(0, 4), rr(-15, -6))), look.glow, 0.09, 0.8), bp = bubbles.geometry.attributes.position;
  // Klickziel: achteckiges Becken auf einem Fuß, darin leuchtendes Wasser, aus dem Tropfen spiralig steigen
  put('pearl', at(new THREE.CylinderGeometry(0.18, 0.4, 1.1, 8), 0, YC + 0.55, TZ));
  const basin = new THREE.Group(); basin.position.y = -0.55; body.add(basin);
  add(new THREE.CylinderGeometry(0.85, 0.55, 0.42, 8, 1, true), shine('pearl'), 0, 0, 0, basin); add(mergeParts([new THREE.TorusGeometry(0.86, 0.05, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8).translate(0, 0.21, 0), new THREE.CircleGeometry(0.56, 8).rotateX(-Math.PI / 2).translate(0, -0.2, 0)]), shine('gold'), 0, 0, 0, basin);
  const surface = add(new THREE.CircleGeometry(0.8, 32).rotateX(-Math.PI / 2), glow(look.glow), 0, 0.15, 0, basin), ripples = add(mergeParts([0.3, 0.5, 0.7].map((r) => new THREE.TorusGeometry(r, 0.012, 4, 40).rotateX(Math.PI / 2))), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.17, 0, basin);
  const D = 22, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8).scale(1, 1.4, 1), glow('#c8fff4'), D), o = new THREE.Object3D(); drops.frustumCulled = false; body.add(drops);
  const column = add(new THREE.CylinderGeometry(0.06, 0.16, 1, 12, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: look.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, -0.4, 0, body);
  const halo = glowPoints(scene, [v3(0, YC + CY, TZ + 0.2)], look.glow, 5, 0.18); finish();
  scene.add(new THREE.HemisphereLight(0xd0fff8, 0x0a2a3a, 1.2)); const main = light(look.glow, 9, 8, 0, YC + 2.2, TZ + 1.6); light(0x2a6aff, 10, 10, 0, YC + 3, -14); light(0x8af0e0, 7, 9, 0, YC + 3, -7.4);
  let want = 0, spin = 0;
  return {
    scene, size: [2.6, 2.6, 1.8], color: look.glow, ring: 1.6,
    special() { want = 1; },
    update(t, dt, pulse, power) {
      uTime.value = t; want = Math.max(0, want - dt * 0.4); spin += dt * (0.6 + power * 1.4 + pulse * 2 + want * 3); waterTex.offset.set(t * 0.012, t * 0.02);
      for (let i = 0; i < D; i++) { const k = ((i / D) + t * (0.12 + power * 0.18)) % 1, a = spin + i * 0.9, R = 0.15 + 0.45 * Math.sin(k * Math.PI) * (1 + want * 0.6); o.position.set(Math.cos(a) * R, -0.3 + k * (1.6 + want * 1.4), Math.sin(a) * R); o.scale.setScalar(Math.sin(k * Math.PI) * (0.7 + pulse * 0.4 + want * 0.5)); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true;
      ripples.scale.setScalar(1 + ((t * 0.5) % 1) * 0.25); ripples.material.opacity = 0.5 * (1 - ((t * 0.5) % 1)) + pulse * 0.3; surface.material.color.set(look.glow).multiplyScalar(0.7 + pulse * 0.5 + want * 0.7 + 0.1 * Math.sin(t * 2));
      column.scale.set(1 + want, 0.01 + want * 3.2, 1 + want); column.material.opacity = want * 0.7;
      for (let i = 0; i < bp.count; i++) { let y = bp.getY(i) + dt * (0.25 + (i % 4) * 0.1); if (y > YC + 4.2) y = YC + 0.3; bp.setY(i, y); } bp.needsUpdate = true; water.material.opacity = 0.5 + 0.06 * Math.sin(t * 0.8) + want * 0.15;
      main.intensity = 8 + pulse * 6 + want * 22; halo.material.opacity = 0.12 + pulse * 0.15 + want * 0.45;
    },
  };
}

/** Bauanleitung je Raum, Reihenfolge wie ROOMS in daten.js. Kirche und Krypta gibt es schon. */
export const BUILD = byRoom([null, null, ossuary, serverRoom, organChamber, cultureVault, reactorNave, haloChapel, thornGarden, starVault, bellFoundry, drownedBaptistry]);
