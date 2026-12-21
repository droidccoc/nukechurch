// Der Altar ganz hinten in der Kirche mit Baba darauf (heiliger.js, im Code heißt er noch hand).
// Je weiter man im Spiel ist, desto öfter öffnet er die Augen und Hände. Reicht es für eine Wiederbelebung, bleibt er wach und leuchtet. Die Animation dazu steht in ritus.js.
// Für jeden offenen Raum brennt eine Kerze und kommt ein Reif dazu.
import * as THREE from '../raum/three-raum.js';
import { glowPoints, lancetPath, mergeParts, pipe, shine, v3 } from '../raum/formen.js';
import { FLOOR_Y } from '../raum/kirche.js';
import { ROOMS } from './daten.js';
import { makeEyeHand } from './hand.js';
import { irisMaterial, kaleidoscope } from '../raum/muster.js';
import { buildRite } from './ritus.js';

/* ============ HIER STELLST DU DEN ALTAR EIN ============ */
const ALTAR = { z: -35.6, size: 2.55, cycle: 13 };            // Lage im Gang, Größe der Hand, Sekunden von einem Öffnen zum nächsten
/* ======================================================= */
const { lerp, smoothstep, clamp } = THREE.MathUtils, TOP = FLOOR_Y + 2.05;
/** Wie offen die Hand gerade ist, 0 bis 1. p = Fortschritt im Spiel: am Anfang blinzelt sie nur kurz, am Ende ist sie fast immer offen */
export const openness = (t, p) => { const c = (t % ALTAR.cycle) / ALTAR.cycle, share = 0.16 + 0.68 * p; return c < share ? smoothstep(c, 0, 0.07) * (1 - smoothstep(c, share - 0.06, share)) * (0.45 + 0.55 * p) : 0; };
export function buildAltar(scene) {
  const root = new THREE.Group(); root.position.set(0, 0, ALTAR.z); scene.add(root); const add = (geo, mat, to = root) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  // Altartisch: Stufen, Block mit Bögen, Decke aus Spitzen, Rückwand aus Strahlen
  const steel = [], gold = [], oil = [], pearl = [], y = (v) => FLOOR_Y + v; steel.push(new THREE.CylinderGeometry(2.5, 2.75, 0.2, 8).translate(0, y(0.4), 0), new THREE.CylinderGeometry(2, 2.2, 0.2, 8).translate(0, y(0.6), 0), new THREE.CylinderGeometry(1.35, 1.5, 0.16, 8).translate(0, y(1.97), 0));
  oil.push(new THREE.CylinderGeometry(1.05, 1.25, 1.2, 8).translate(0, y(1.3), 0)); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; gold.push(pipe(lancetPath(0.6, 0.95).getPoints().slice(0, -1).map((q) => v3(q.x, q.y, 0)), 0.035, 34, true, 6).translate(0, y(0.8), 1.16).rotateY(a)); pearl.push(new THREE.SphereGeometry(0.09, 10, 8).translate(0, y(1.86), 1.42).rotateY(a), new THREE.SphereGeometry(0.06, 10, 8).translate(0, y(1.86), 1.45).rotateY(a + 0.39)); }
  for (let i = 0; i < 24; i++) gold.push(new THREE.ConeGeometry(0.06, 0.26, 4).rotateX(Math.PI).translate(0, y(1.76), 1.36).rotateY((i / 24) * Math.PI * 2));
  add(mergeParts(steel), shine('steel')); add(mergeParts(gold), shine('gold')); add(mergeParts(oil), shine('oil')); add(mergeParts(pearl), shine('pearl'));
  const aura = new THREE.Group(); aura.position.set(0, TOP + 2.5, -0.75); root.add(aura); const rays = add(mergeParts(Array.from({ length: 24 }, (_, i) => new THREE.ConeGeometry(0.055, i % 2 ? 1 : 1.5, 5).translate(0, 2.0 + (i % 2 ? 0 : 0.25), 0).rotateZ((i / 24) * Math.PI * 2))), shine('gold'), aura), rim = add(mergeParts([new THREE.TorusGeometry(1.55, 0.05, 8, 60), new THREE.TorusGeometry(1.68, 0.02, 6, 60)]), shine('chrome'), aura);
  // Kerzen, für jeden Raum eine in seiner Farbe
  const candles = ROOMS.slice(2).map((R, i) => { const a = -1.25 + (i / 7) * 2.5 + (i > 3 ? 0.12 : -0.12), x = Math.sin(a) * 1.9, z = Math.cos(a) * 1.5, h = 0.55 + (i % 3) * 0.16; add(mergeParts([new THREE.CylinderGeometry(0.07, 0.085, h, 9).translate(x, y(0.7) + h / 2, z), new THREE.CylinderGeometry(0.13, 0.1, 0.06, 10).translate(x, y(0.73), z)]), shine('clay')); const m = new THREE.MeshBasicMaterial({ color: '#1a1430' }), flame = add(new THREE.SphereGeometry(0.06, 8, 8).scale(0.8, 1.8, 0.8), m); flame.position.set(x, y(0.7) + h + 0.1, z); return { m, flame, c: new THREE.Color(R.color), glow: glowPoints(root, [v3(x, y(0.7) + h + 0.12, z)], R.color, 1, 0) }; });
  // Die Hand: erst grauer Stein, wird mit dem Fortschritt zu Porzellan mit Gold
  const stone = new THREE.MeshStandardMaterial({ color: '#6a6880', roughness: 0.85, metalness: 0.05, flatShading: true }), hand = makeEyeHand(stone), arm = hand.arm; root.add(arm); arm.scale.setScalar(ALTAR.size); const skins = hand.skins, uTime = { value: 0 }, uHot = { value: 0 }, pearlSkin = irisMaterial(uTime, { value: 0.003 }, uHot, 7);      // schillernde Haut wie in den Räumen
  const bands = ROOMS.slice(2).map((R, i) => { const m = add(new THREE.TorusGeometry(0.138 + i * 0.003, 0.01, 7, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: R.color }), arm); m.position.y = -0.5 - i * 0.021; const [a, b, z0] = hand.girth(m.position.y), R0 = 0.138 + i * 0.003; m.scale.set((a + 0.005) / R0, 1, (b + 0.005) / R0); m.position.z = z0; return m; });
  // Hinter der Hand wie in den Räumen: zwei Kaleidoskope drehen gegeneinander, ein Perlenkranz, drei Blütenkränze aus Spitzbögen, Lichtkegel
  const VEIL = [[0, '#0c0620'], [0.28, '#3a1a7a'], [0.55, '#c85ab8'], [0.8, '#ffcf6a'], [1, '#fff8e0']], cy = TOP + 2.5;
  const back = add(new THREE.CircleGeometry(1.5, 56), new THREE.MeshBasicMaterial({ map: kaleidoscope(220, VEIL, 5.3), color: 0x9a98b0, fog: false })), inner = add(new THREE.CircleGeometry(0.82, 44), new THREE.MeshBasicMaterial({ map: kaleidoscope(160, VEIL, 9.1), color: 0xb8b0c8, fog: false }));
  back.position.set(0, cy, -0.66); inner.position.set(0, cy, -0.64);
  const edge = add(mergeParts([...Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return new THREE.SphereGeometry(0.075 + (i % 2) * 0.035, 12, 8).translate(Math.cos(a) * 1.56, Math.sin(a) * 1.56, 0); }), new THREE.TorusGeometry(1.48, 0.022, 6, 70)]), shine('pearl')); edge.position.set(0, cy, -0.58);
  const petals = [[14, 1.22, 0.3, 0.5, 'chrome'], [11, 0.96, 0.26, 0.42, 'gold']].map(([n, r, w, h, m], j) => { const q = add(mergeParts(Array.from({ length: n }, (_, i) => pipe(lancetPath(w, h).getPoints().slice(0, -1).map((p) => v3(p.x, p.y + r - h * 0.2, 0)), 0.016, 40, true, 5).rotateZ((i / n) * Math.PI * 2))), shine(m)); q.position.set(0, cy, -0.6 + j * 0.02); return q; });
  const orbs = add(mergeParts([[-2.1, 1.4, 0.24], [2.2, 1.0, 0.2], [-1.6, -0.6, 0.15], [1.8, -0.9, 0.17]].map(([x, yy, r]) => new THREE.SphereGeometry(r, 18, 12).translate(x, cy + yy, -0.3))), shine('orb'));
  const beams = add(mergeParts([0, 1, 2, 3].map((i) => new THREE.ConeGeometry(0.6, 5, 14, 1, true).translate(0, -2.5, 0).rotateZ((i - 1.5) * 0.4))), new THREE.MeshBasicMaterial({ color: '#ffd8f0', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beams.position.set(0, cy + 3.2, 0.4);
  const light = new THREE.PointLight(0xd8ff8a, 0, 9, 1.5); light.position.set(0, TOP + 1.6, 2.2); scene.add(light); light.position.z += ALTAR.z; const halo = glowPoints(root, [v3(0, TOP + 1.8, -0.4)], '#e8ffb0', 7, 0), hit = add(new THREE.BoxGeometry(3.4, 6, 2.4), new THREE.MeshBasicMaterial()); hit.position.set(0, TOP + 1, 0.3); hit.visible = false;
  const rite = buildRite(uTime); rite.group.scale.setScalar(1.35); rite.group.position.set(0, TOP + 0.66 * ALTAR.size - 0.15, 0.25); root.add(rite.group);
  let open = 0, alive = -1, was = 0;
  return {
    hit,
    /** Neustart: rite.play(Stufen), siehe ritus.js. Baba macht mit */
    rite,
    get open() { return open; }, z: ALTAR.z,
    /** p = Fortschritt 0 bis 1, rooms = offene Räume (0 bis 8), near = wie nah man davorsteht (0 bis 1), ready = Neustart möglich */
    update(t, dt, p, rooms, near, ready) {
      // Steht man direkt davor, öffnet sie sich eher
      let want = openness(t * (near > 0.6 ? 1.3 : 1), Math.min(1, p + (near > 0.6 ? 0.15 : 0))); if (ready) want = Math.max(want, 0.86 + Math.sin(t * 2.2) * 0.1);
      rite.update(t, dt); if (rite.on) want = rite.open; hand.flare = rite.flare;
      open += (want - open) * Math.min(1, dt * (rite.on ? 8 : 3.2));
      hand.curl(1 - open, (i) => Math.sin(t * 1.1 + i * 0.9) * 0.05 * open); const shake = rite.shake * 0.05; arm.position.set((Math.random() - 0.5) * shake, TOP + 0.66 * ALTAR.size + Math.sin(t * 0.7) * 0.05 + (Math.random() - 0.5) * shake + rite.lift - rite.tuck * 0.66 * ALTAR.size, 0.1); { const k = ALTAR.size * (1 - rite.tuck); arm.scale.set(k * (1 + rite.jelly), k * (1 - rite.jelly), k * (1 + rite.jelly)); } arm.rotation.set(0.04 + open * 0.06, Math.sin(t * 0.33) * 0.14, Math.sin(t * 0.47) * 0.04);
      const shut = 1 - smoothstep(open, 0.12, 0.42); hand.look(t, shut); hand.red.material.color.setRGB(0.88, 0.1, 0.14).multiplyScalar(0.55 + 0.45 * Math.sin(t * (ready ? 5 : 1.6)) * open);
      const stage = 1; if (stage !== alive) { alive = stage; skins.forEach((m) => { m.material = stage ? pearlSkin : stone; }); } stone.color.setRGB(lerp(0.34, 0.75, p * 2), lerp(0.33, 0.68, p * 2), lerp(0.44, 0.72, p * 2));
      bands.forEach((m, i) => { m.visible = i < rooms; }); candles.forEach((c, i) => { const on = i < rooms ? (0.85 + 0.15 * Math.sin(t * 11 + i * 2)) * (1 - THREE.MathUtils.clamp(rite.dark * 3 - i * 0.2, 0, 1)) : 0; c.m.color.set('#1a1430').lerp(c.c, on); c.flame.scale.y = 1 + (on ? Math.sin(t * 9 + i) * 0.15 : -0.5); c.glow.material.opacity = on * 0.4; });
      uTime.value = t; uHot.value = open * (ready ? 0.6 : 0.25); back.rotation.z = -t * 0.04 - open * 0.3; inner.rotation.z = t * 0.07; petals.forEach((q, i) => { q.rotation.z = t * (i ? -0.16 : 0.1) * (1 + open); q.scale.setScalar(1 + Math.sin(t * 1.4 + i) * 0.02 + open * 0.05); }); edge.rotation.z = t * 0.02; orbs.rotation.z = Math.sin(t * 0.3) * 0.04; beams.rotation.z = Math.sin(t * 0.5) * 0.2; beams.material.opacity = 0.03 + open * 0.07;
      aura.rotation.z = -t * 0.05; aura.scale.setScalar(clamp(0.35 + p * 0.75, 0.35, 1.1)); rays.visible = p > 0.2; rim.visible = p > 0.05; const glow = ready || rite.on ? 0.8 : p; light.intensity = open * (4 + glow * 16) + rite.flare * 14; halo.material.opacity = Math.min(0.6, open * (0.05 + glow * 0.22) + rite.flare * 0.16);
      const opened = open > 0.4 && was <= 0.4; was = open; return opened && !rite.on;
    },
  };
}
