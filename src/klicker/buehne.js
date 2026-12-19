// Die Bühne des Spiels in 3D: Räume, Maschinen, Partikel, kleine Päckchen, die Hand (hand.js), Bildschirmwackeln.
// Die Regeln stehen in spiel.js, die Kamera führt src/main.js.
import * as THREE from '../raum/three-raum.js';
import { CanvasTexture as LiveTexture } from 'three';
import { glowPoints, shine, v3 } from '../raum/formen.js';
import { BUILD, CY, TZ, YC } from './raeume.js';
import { buildPoints } from './punkte.js';
import { buildMachines } from './maschinen.js';
import { buildHand } from './hand.js';
import { CHAPTERS } from './daten.js';
import { makeKeeper, moveParts } from './tueren.js';

/* ============ HIER STELLST DU DAS KLICKGEFÜHL EIN ============ */
const FEEL = {
  bits: 9,             // Pixel je Klick
  shards: 2,           // Chromsplitter je Klick
  shake: 0.05,         // Stärke des Wackelns in Metern
  drop: 12,            // so viele Sekunden bleibt ein kleines Päckchen
};
/* ============================================================= */
const { clamp, lerp } = THREE.MathUtils;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HOME = { pos: v3(0, YC + 2.3, -6.3), look: v3(0, YC + 1.55, -12.4), fov: 56 };    // Blick in die Räume hinter der Krypta

/* ---------- Partikel: eckige Pixel und kantige Chromsplitter wie auf der PS2 ---------- */
function makeBits() {
  const N = 420, pos = new Float32Array(N * 3).fill(-999), vel = new Float32Array(N * 3), col = new Float32Array(N * 3), life = new Float32Array(N), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); points.frustumCulled = false; points.renderOrder = 8;
  const M = 40, shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.085, 0), shine('chrome'), M), list = Array.from({ length: M }, () => ({ p: v3(0, -999, 0), v: v3(0, 0, 0), r: v3(0, 0, 0), life: 0 })), o = new THREE.Object3D(); shards.frustumCulled = false;
  const group = new THREE.Group(); group.add(points, shards);
  let next = 0, nextS = 0; const c = new THREE.Color(), white = new THREE.Color(0xffffff);
  return {
    group,
    burst(from, color, n, speed = 1, splinters = 0, radius = 0.5) {
      for (let k = 0; k < n; k++) {
        const i = next++ % N, a = Math.random() * 6.283, b = Math.random() * 2 - 1, q = Math.sqrt(1 - b * b), x = Math.cos(a) * q, y = b, z = Math.sin(a) * q, s = (0.6 + Math.random() * 2.2) * speed;
        pos.set([from.x + x * radius, from.y + y * radius, from.z + Math.abs(z) * radius], i * 3); vel.set([x * s, y * s + 0.8, z * s * 0.6 + 0.4], i * 3); life[i] = 0.6 + Math.random() * 0.5;
        c.set(color).lerp(white, Math.random() * 0.6); col.set([c.r, c.g, c.b], i * 3);
      }
      geo.attributes.color.needsUpdate = true;
      for (let k = 0; k < splinters; k++) { const s = list[nextS++ % M], a = Math.random() * 6.283; s.p.set(from.x + Math.cos(a) * radius, from.y + Math.sin(a) * radius, from.z + 0.3); s.v.set(Math.cos(a) * 1.8 * speed, (Math.sin(a) * 1.8 + 1.4) * speed, 0.5 + Math.random()); s.r.set(Math.random() * 9, Math.random() * 9, 0); s.life = 1; }
    },
    clear() { pos.fill(-999); life.fill(0); list.forEach((s) => { s.life = 0; }); },
    update(dt, t) {
      for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; vel[i * 3 + 1] -= dt * 3; for (let k = 0; k < 3; k++) pos[i * 3 + k] += vel[i * 3 + k] * dt; if (life[i] <= 0) pos[i * 3 + 1] = -999; }
      geo.attributes.position.needsUpdate = true;
      list.forEach((s, i) => { s.life = Math.max(0, s.life - dt * 0.9); s.v.y -= dt * 4.5; s.p.addScaledVector(s.v, dt); o.position.copy(s.p); o.rotation.set(s.r.x + t * 7, s.r.y + t * 5, 0); o.scale.setScalar(Math.max(0.0001, Math.min(1, s.life * 2))); o.updateMatrix(); shards.setMatrixAt(i, o.matrix); });
      shards.instanceMatrix.needsUpdate = true;
    },
  };
}

/** church, crypt = Szenen der Räume, front = Szene des Päckchens, shared = Texturen der Kirche, small = Promise mit dem Modell des Päckchens */
export function buildStage({ church, crypt, front, shared, small }) {
  const bits = makeBits();
  // at = Mitte des Klickziels, drop = Boden für kleine Päckchen, wide = halbe Breite, in der etwas auftaucht
  const rooms = [{ scene: front, at: v3(0, 0, 0), floor: -1.15, z: 0.6, wide: 1.25, color: CHAPTERS[0].color, radius: 0.95 }, null];
  const machines = [];
  let cur = 0, pulse = 0, power = 0, shake = 0, sirenT = 0, lastSet = null, portrait = false;

  /* kleines Päckchen */
  const pkg = new THREE.Group(), pkgHit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial()); pkg.visible = pkgHit.visible = false; pkg.add(pkgHit);
  small.then((m) => { const c = m.clone(true); c.scale.setScalar(0.3); pkg.add(c); }); glowPoints(pkg, [v3(0, 0, 0)], 0xffcf24, 1.7, 0.7);
  let pkgT = 0, pkgX = 0;

  const hand = buildHand();                           // hält ab und zu ein Geschenk hin, siehe hand.js
  const points = buildPoints();                       // auftauchende Punkte über dem Klickziel, siehe punkte.js
  const sparks = (list) => { list.forEach((e) => { if (e.type === 'node') { machines[cur]?.wave(0.2 + e.step * 0.15, e.pos); bits.burst(e.pos, e.gold ? 0xffd84a : rooms[cur].color, portrait ? 7 : 12, 1, 0, 0.1); } else if (e.type === 'finish') bits.burst(e.pos, e.gold ? 0xffd84a : 0xffffff, e.perfect ? 50 : 26, 1.4, e.perfect ? 5 : 2, 0.12); }); return list; };

  /* Altar: bis zu drei Objekte der Sammlung kreisen um das Klickziel */
  const altar = new THREE.Group(); let saints = [], altarKey = '';

  /* Wächter in einer Prüfung: steigt groß vor dem Klickziel auf, zuckt bei Treffern, zerfällt bei einer Niederlage */
  // Ablauf: Auftritt mit Drehung und Bodenwelle, Ausholen und Zustoßen alle paar Sekunden (in Wut schneller), Rückstoß bei Treffern,
  // bei Sieg dreht er sich hoch und zerspringt, bei Niederlage lacht er und versinkt.
  const foes = new Map(), foeTime = { value: 0 }; let foe = null, foeT = 0, foeGone = 0, foeHurt = 0, foeP = 0, foeWon = false, foeAtk = 0, atkT = 0;
  const ATTACK = { every: [2.6, 4.6], wind: 0.6, strike: 0.35, rage: 1.8 };         // Sekunden zwischen Angriffen, Ausholen, Zustoßen, Tempo in Wut
  const waves = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 56), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.userData.t = 9; return m; });
  const wave = (color, size = 1) => { const w = waves.find((q) => q.userData.t > 1) || waves[0]; w.userData.t = 0; w.userData.size = size; w.material.color.set(color); };
  const siren = new THREE.PointLight(0xffa040, 0, 14, 1.2);
  const bare = (on) => { const q = rooms[cur]?.scene.userData.body; if (q) q.visible = !on; };      // in der Prüfung macht das Klickziel dem Wächter Platz
  const reset = () => { if (foe) foe.man.visible = false; bare(false); foe = null; foeGone = 0; pkg.visible = false; hand.hide(); points.reset(); bits.clear(); };
  function moveIn() { const r = rooms[cur]; if (!r) return; r.scene.add(bits.group, pkg, hand.root, siren, altar, points.group); siren.position.copy(r.at).add(v3(0, 1.6, 1.5)); reset(); }
  moveIn();

  return {
    HOME,
    get room() { return cur; },
    get scene() { return rooms[cur]?.scene; },
    get pulse() { return pulse; },
    get dropOut() { return pkg.visible; }, get handOut() { return hand.out; },
    reset,
    /** Raum wechseln. Räume ab Nummer 2 werden beim ersten Betreten gebaut */
    enter(i) {
      this.prepare(i);
      cur = i; pulse = power = shake = 0; moveIn();
    },
    /** Baut einen Raum, ohne ihn zu betreten */
    prepare(i) {
      if (i > 1 && !rooms[i]) {
        const r = rooms[i] = BUILD[i](shared); Object.assign(r, { at: v3(0, YC + CY, TZ), floor: YC + 0.4, z: TZ + 2, wide: 1.5, radius: 0.8 });
        machines[i] = buildMachines(i, r.scene, r.at, r.color); if (lastSet) machines[i].set(...lastSet, true);
      }
    },
    /** Bild des Raums für sein Portal in der Kirche */
    photo(renderer, i) {
      this.prepare(i); const r = rooms[i], target = new THREE.WebGLRenderTarget(256, 384), cam = new THREE.PerspectiveCamera(62, 256 / 384, 0.1, 60), auto = renderer.autoClear; cam.position.copy(HOME.pos); cam.lookAt(HOME.look);
      r.update(3, 0.016, 0, 0.3); machines[i].update(3, 0.016, 0.3, true); renderer.setRenderTarget(target); renderer.autoClear = true; renderer.clear(); renderer.render(r.scene, cam); renderer.autoClear = auto; renderer.setRenderTarget(null); return target.texture;
    },
    setMachines(owned, stage, quiet) { lastSet = [owned, stage]; machines.forEach((m) => m?.set(owned, stage, quiet)); },
    setPower(p) { power = p; },
    setChapter(i) { rooms[0].color = CHAPTERS[i].color; },
    /** Objekte auf den Altar stellen: files = Dateinamen, load(file) -> Promise mit dem Modell */
    setAltar(files, load) {
      const key = files.join(); if (key === altarKey) return; altarKey = key;
      const old = saints; saints = files.map((file) => old.find((s) => s.file === file) || { file, obj: null, flare: 0, a: null });
      old.filter((s) => !saints.includes(s)).forEach((s) => { if (s.obj) altar.remove(s.obj); });
      saints.forEach((s) => { if (s.asked) return; s.asked = true; load(s.file).then((m) => { if (!saints.includes(s)) return; const c = m.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); c.traverse((o) => { if (!o.isMesh) return; const own = (q) => { const e = q.clone(); if (e.emissive) { e.emissive.set(0x8a8a8a); e.emissiveMap = e.map; e.emissiveIntensity = 1; } return e; }; o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); }); s.obj = new THREE.Group(); s.obj.add(c); s.glow = glowPoints(s.obj, [v3(0, 0, 0)], 0xffe08a, 3.4, 0.16); altar.add(s.obj); }); });
    },
    showAltar(on) { altar.visible = on; },
    /** Objekt leuchtet auf, wenn es seine Ladung abgibt. Ergebnis: Ort in der Welt */
    flare(file) { const s = saints.find((q) => q.file === file); if (!s?.obj || !rooms[cur]) return null; s.flare = 1; bits.burst(s.obj.position, 0xffe08a, 50, 1.2, 4, 0.15); return s.obj.position; },
    /** Punkte: Ergebnis ist jeweils, was dabei passiert ist (siehe punkte.js). rules = null blendet sie aus */
    showPoints(rules, t, dt, free) { return points.update(t, dt, rules, rooms[cur], cur, portrait, free); },
    tap(x, y, mouse, camera, w, h) { return rooms[cur] ? sparks(points.tap(x, y, mouse, camera, w, h, rooms[cur])) : []; },
    wherePoints: points.where,
    /** Was liegt unter dem Zeiger? 'drop' | 'hand' | null. Punkte: tap */
    pick(ray) {
      if (hand.out && ray.intersectObject(hand.hit).length) return 'hand';
      return pkg.visible && pkgT > 0.4 && ray.intersectObject(pkgHit).length ? 'drop' : null;
    },
    /** Klick auf das Ziel. strong: 0 = unsichtbare Hand, 1 = Klick, 2 = Volltreffer, 3 = Besonderheit des Raums */
    hit(strong = 1) {
      const r = rooms[cur]; if (!r) return;
      pulse = Math.max(pulse, strong ? 1 : 0.35); r.hit?.();
      bits.burst(r.at, r.color, (portrait ? [0, 4, 16, 50] : [4, FEEL.bits, 45, 130])[strong], [0.7, 1, 1.4, 1.9][strong], (portrait ? [0, 0, 3, 8] : [0, FEEL.shards, 8, 22])[strong], r.radius);
      if (strong === 3) r.special?.(); if (strong) machines[cur]?.wave([0, 0.55, 0.9, 1.6][strong]);
      if (strong) shake = Math.max(shake, [0, 0.25, 0.8, 1.6][strong]);
    },
    /** Maschine gefüttert oder weiterentwickelt: Funken an ihrem Platz */
    fed(id, form) { const p = machines[cur]?.fed(id, form); if (p && rooms[cur]) { bits.burst(p, rooms[cur].color, form ? 90 : 22, form ? 1.5 : 0.9, form ? 8 : 1, 0.25); if (form) shake = Math.max(shake, 0.9); } },
    /** r = Raum des Wächters oder 0, wenn die Prüfung vorbei ist. won = besiegt */
    foe(r, won, v = 0) {
      if (!r) { if (foe) { foeGone = 1; foeWon = won; atkT = 0; const c = rooms[cur]?.color ?? 0xffffff; if (won) { const p = foe.man.position.clone().add(v3(0, 1.3, 0.3)); bits.burst(p, c, 170, 2.4, 26, 0.7); wave(c, 2.2); } else wave(0xff3a2a, 1.4); } return; }
      const key = r + ':' + v; if (!foes.has(key)) { const k = makeKeeper(r, foeTime, v); k.r = r; foes.set(key, k); } foe = foes.get(key); foeT = foeGone = foeHurt = foeP = atkT = 0; foeAtk = 2.4; foe.man.visible = true; bare(true); rooms[cur].scene.add(foe.man, ...waves); wave(rooms[cur].color, 1.6);
    },
    /** p = wie viel Kraft schon weg ist, 0 bis 1 */
    foeHit(p) { foeHurt = 1; foeP = p; if (foe && Math.random() < 0.35) bits.burst(foe.man.position.clone().add(v3((Math.random() - 0.5) * 0.8, 1 + Math.random(), 0.4)), rooms[cur]?.color ?? 0xffffff, 10, 0.8, 2, 0.2); },
    shake(k = 1) { shake = Math.max(shake, k); },
    siren(sec) { sirenT = sec; },
    drop() { const r = rooms[cur]; if (!r) return; pkgX = (Math.random() < 0.5 ? -1 : 1) * r.wide * (portrait ? 0.62 : 0.9 + Math.random() * 0.4); pkgT = 0; pkg.visible = true; pkg.scale.setScalar(1); pkg.position.set(pkgX, r.floor + 4, r.z); },
    takeDrop() { bits.burst(pkg.position, 0xffcf24, 70, 1.4, 8, 0.2); pkg.visible = false; },
    showHand() { const r = rooms[cur]; if (r) hand.show((Math.random() < 0.5 ? -1 : 1) * r.wide * (portrait ? 0.4 : 1.05), r.floor - 0.3, r.at.z + (portrait ? 1.3 : 1.9), r.color); },
    takeHand() { bits.burst(hand.place, 0xffe0a0, 90, 1.5, 6, 0.12); hand.take(); shake = Math.max(shake, 0.8); },
    update(t, dt, aspect) {
      portrait = aspect < 0.8; pulse = Math.max(0, pulse - dt * 4); bits.update(dt, t);
      const r = rooms[cur]; machines[cur]?.update(t, dt, power, portrait);
      if (cur > 1) r.update(t, dt, pulse, power);
      if (r && altar.visible) {
        const n = saints.length, R = portrait ? 0.95 : 1.55, ease = 1 - Math.exp(-dt * 4);
        saints.forEach((s, i) => { if (!s.obj) return; const want = t * 0.45 + (i / n) * Math.PI * 2; s.flare = Math.max(0, s.flare - dt * 1.4); if (s.a === null) s.a = want; s.a += (want - s.a) * ease;
          s.obj.position.set(Math.cos(s.a) * R, r.at.y - 0.62 + Math.sin(t * 1.3 + i * 2) * 0.07 + Math.sin(s.a) * 0.12, r.at.z + 0.35 + Math.sin(s.a) * (R * 0.75)); s.obj.rotation.y = t * 0.9 + s.flare * 6; s.obj.scale.setScalar((portrait ? 0.22 : 0.3) * (1 + pulse * 0.08 + s.flare * 0.6)); s.glow.material.opacity = 0.14 + s.flare * 0.7; });
      }
      if (foe && r) {
        foeTime.value = t; foeT += dt; foeHurt = Math.max(0, foeHurt - dt * 5); if (foeGone) foeGone += dt * 1.6; const k = Math.min(1, foeT / 0.8), up = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, out = foeGone ? Math.max(0, 2 - foeGone) : 1, big = (portrait ? 2.5 : 2.9) * (foeP > 0.5 ? 1.16 + Math.sin(t * 13) * 0.015 : 1) * (0.4 + 0.6 * up) * (foeWon && foeGone ? 0.3 + 0.7 * out : 1);
        const angry = foeP > 0.5 ? 1 : 0;
        if (!foeGone && foeT > 1) { foeAtk -= dt * (angry ? ATTACK.rage : 1); if (foeAtk < 0 && !atkT) atkT = 1e-4; }
        let wind = 0, strike = 0; if (atkT) { const was = atkT; atkT += dt * (angry ? 1.3 : 1); wind = Math.min(1, atkT / ATTACK.wind); if (atkT > ATTACK.wind) { wind = 0; strike = Math.sin(Math.min(1, (atkT - ATTACK.wind) / ATTACK.strike) * Math.PI); } if (was < ATTACK.wind && atkT >= ATTACK.wind) { shake = Math.max(shake, 0.7 + angry * 0.6); wave(angry ? 0xff3a2a : rooms[cur].color, 1.2); } if (atkT > ATTACK.wind + ATTACK.strike) { atkT = 0; foeAtk = ATTACK.every[0] + Math.random() * (ATTACK.every[1] - ATTACK.every[0]); } }
        const spinIn = (1 - k) ** 2 * Math.PI * 4, rise = foeGone && foeWon ? foeGone * 0.9 : 0, laugh = foeGone && !foeWon ? Math.abs(Math.sin(foeGone * 11)) * 0.16 * Math.max(0, 1.2 - foeGone) : 0, s = big * foe.size * (1 + wind * 0.1 - strike * 0.04);
        foe.man.position.set(Math.sin(t * 0.9) * 0.18 + (Math.random() - 0.5) * (0.09 * foeHurt + 0.03 * angry), r.floor - 0.1 + (foe.K.float || 0) * 2 - (foeWon ? 0 : Math.max(0, 1.2 - out * 1.2)) * 2.5 + Math.sin(t * 2) * 0.04 + rise + laugh, r.at.z + 0.75 + strike * 0.9 - wind * 0.3 - foeHurt * 0.12);
        foe.man.rotation.set(-wind * 0.22 + strike * 0.3 - foeHurt * 0.12, Math.sin(t * 0.7) * 0.3 + spinIn + (foeGone && foeWon ? foeGone * foeGone * 4 : 0), Math.sin(t * 1.1) * 0.04 + angry * Math.sin(t * 17) * 0.025);
        foe.man.scale.set(s * (1 + foeHurt * 0.06), s * (1 - foeHurt * 0.05), s);
        foe.extras.forEach((e) => e.fn(e.m, t, { rage: angry, wind, strike, hit: foeHurt }));
        moveParts(foe.body, t, 1.5 + foeP * 3, foe.r, 0.4 + foeP * 0.6, null); foe.eyes.color.set(foeP > 0.5 ? 0xff2a1a : rooms[cur].color).multiplyScalar(1 + foeHurt + wind * 1.6 + strike); foe.aura.material.opacity = 0.1 + foeHurt * 0.25 + (foeP > 0.5 ? 0.22 + 0.1 * Math.sin(t * 9) : 0) + wind * 0.3; foe.aura.material.color.set(foeP > 0.5 ? 0xff3a2a : rooms[cur].color);
        foe.hands.forEach((m, n) => { const q = n ? 1 : -1, a = t * (2 + foeP * 3) + n * 2; m.position.set(q * (0.24 + Math.sin(a) * 0.04 + wind * 0.12 - strike * 0.14), 0.5 + Math.cos(a) * 0.12 + wind * 0.22 - strike * 0.1, 0.18 + strike * 0.3); });
        waves.forEach((w) => { w.userData.t += dt * 1.4; const q = w.userData.t; w.visible = q < 1; if (q < 1) { w.position.set(r.at.x, r.floor + 0.03, r.at.z + 0.8); w.scale.setScalar(0.3 + q * 3.2 * (w.userData.size || 1)); w.material.opacity = (1 - q) ** 1.5 * 0.85; } });
        if (foeGone && foeGone > 2) { foe.man.visible = false; bare(false); foe.man.removeFromParent(); foe = null; foeGone = 0; }
      }
      if (pkg.visible) {
        pkgT += dt; const k = clamp(pkgT / 0.9, 0, 1), bounce = k < 1 ? 0 : Math.abs(Math.sin((pkgT - 0.9) * 9)) * Math.exp(-(pkgT - 0.9) * 5) * 0.25;
        pkg.position.y = lerp(r.floor + 4, r.floor, k * k) + bounce; pkg.rotation.y = t; pkg.rotation.z = Math.sin(t * 5) * 0.08;
        if (pkgT > FEEL.drop - 1) pkg.scale.setScalar(Math.max(0.001, FEEL.drop - pkgT)); if (pkgT > FEEL.drop) pkg.visible = false;
      }
      hand.update(t, dt);
      sirenT = Math.max(0, sirenT - dt); siren.intensity = sirenT > 0 ? 3 + 13 * Math.max(0, Math.sin(t * 2.1)) ** 6 : 0;
    },
    /** Versatz der Kamera fürs Wackeln, wird nur fürs Zeichnen aufgeschlagen */
    shakeBy(out, dt) { if (calm.matches) shake = 0; out.set((Math.random() - 0.5) * shake * FEEL.shake, (Math.random() - 0.5) * shake * FEEL.shake, 0); shake = Math.max(0, shake - dt * 3.5); return out; },
    reflect(renderer, camera) { rooms[cur]?.reflect?.(renderer, camera); },
  };
}
