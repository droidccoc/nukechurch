import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildChurch } from './church.js';
import { buildCrypt } from './crypt.js';
import { setLetters } from './lettering.js';
import { stretchFrame } from './rahmen.js';
import { downgrade, makeScreen, screenSize } from './ps2.js';
import { draw, tapPlan } from './zufall.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ============ HIER PFLEGST DU DEINE OBJEKTE ============ */
// rarity: 'common' | 'rare' | 'epic' | 'legendary'
// Reihenfolge = Reihenfolge im Keller, immer zwei stehen sich gegenüber
const ITEMS = [
  { name: 'Object 1', file: 'objekt01.glb', rarity: 'common' },
  { name: 'Object 2', file: 'objekt02.glb', rarity: 'common' },
  { name: 'Object 3', file: 'objekt03.glb', rarity: 'common' },
  { name: 'Object 4', file: 'objekt04.glb', rarity: 'common' },
  { name: 'Headphones', file: 'headphones.glb', rarity: 'common' },
  { name: 'Kimboe', file: 'kimboe.glb', rarity: 'common' },
  { name: 'Drivebyer', file: 'drivebyer.glb', rarity: 'common' },
  { name: 'Waster', file: 'waster.glb', rarity: 'common' },
  { name: 'Heinzer', file: 'heinzer.glb', rarity: 'common' },
  { name: 'Skydisc', file: 'skydisc.glb', rarity: 'common' },
  { name: 'Object 5', file: 'objekt05.glb', rarity: 'rare' },
  { name: 'Object 6', file: 'objekt06.glb', rarity: 'rare' },
  { name: 'Object 7', file: 'objekt07.glb', rarity: 'rare' },
  { name: 'Heart', file: 'heart.glb', rarity: 'rare' },
  { name: 'Tyson', file: 'tyson.glb', rarity: 'rare' },
  { name: 'Doxxer', file: 'doxxer.glb', rarity: 'rare' },
  { name: 'Spiral of Death', file: 'spiral-of-death.glb', rarity: 'rare' },
  { name: 'Neogeo', file: 'neogeo.glb', rarity: 'rare' },
  { name: 'Object 8', file: 'objekt08.glb', rarity: 'epic' },
  { name: 'Object 9', file: 'objekt09.glb', rarity: 'epic' },
  { name: 'Datasworld', file: 'datasworld.glb', rarity: 'epic' },
  { name: 'Swag Dogger', file: 'swag-dogger.glb', rarity: 'epic' },
  { name: 'Object 10', file: 'objekt10.glb', rarity: 'legendary' },
  { name: 'Zyrious', file: 'zyrious.glb', rarity: 'legendary' },
];
const RARITIES = {
  common:    { label: 'Common',    color: '#cfd8e6', dark: '#4a5163', weight: 60 },
  rare:      { label: 'Rare',      color: '#4aa8ff', dark: '#1f4aa8', weight: 25 },
  epic:      { label: 'Epic',      color: '#e571c4', dark: '#5b2a9e', weight: 10 },
  legendary: { label: 'Legendary', color: '#ffcf24', dark: '#a87412', weight: 5 },
};
const COOLDOWN_MS = 24 * 60 * 60 * 1000;
/* ======================================================== */

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let lastOpen = store.get('lastOpen', 0);
let owned = new Set(store.get('owned', []));
let luck = store.get('luck', {});                // Glücksbonus und zuletzt gezogene Objekte, siehe src/zufall.js
let pendingFile = store.get('pending', null);   // angefangenes, noch nicht geöffnetes Päckchen

// Logo: liegt wort.png in public/, ersetzt es den Schriftzug
const logoImg = new Image();
logoImg.alt = 'Daily Package';
logoImg.style.cssText = 'display:block;height:64px;max-width:80vw;object-fit:contain';
logoImg.onload = () => $('logo').replaceChildren(logoImg);
setLetters($('logoText'), 'Daily\nPackage', 'logo', { max: 600, maxH: 150, tall: 0.16 });
setLetters($('title'), 'New in your\ncollection', 'fund', { max: 560, maxH: 124, tall: 0.14 });
setLetters($('collTitle'), 'Collection', 'keller', { max: 510, maxH: 80, tall: 0.09 });
const setName = (id, text, rarity) => {
  const i = text.length > 12 ? text.lastIndexOf(' ') : -1;                                  // lange Namen in zwei Zeilen
  setLetters($(id), i > 0 ? text.slice(0, i) + '\n' + text.slice(i + 1) : text, rarity, { max: 540, maxH: i > 0 ? 112 : 80, tall: i > 0 ? 0.13 : 0.09 });
};   // jede Seltenheit hat ihre eigene Schrift
const setRarity = (id, r) => { $(id).textContent = r.label; $(id).style.setProperty('--r', r.color); };
// Hauptbutton ist ein Fader: look = '' (Schalter) | 'tipp' (Fortschritt beim Antippen) | 'wait' (Wartezeit), p = Stellung des Knopfs
function setButton(html, look = '', p = 0) {
  const b = $('openBtn'), changed = b.dataset.look !== look;
  b.firstElementChild.innerHTML = html; b.dataset.look = look;
  b.classList.toggle('tipp', look === 'tipp'); b.classList.toggle('wait', look === 'wait');
  look ? b.style.setProperty('--p', p.toFixed(3)) : b.style.removeProperty('--p');
  if (changed) stretchFrame();
}
// Farben des Membranrahmens [oben, unten]
const SKIN = { church: ['#b4e2f7', '#86c6ec'], crypt: ['#c3e648', '#93c222'] };
const skinOf = (r) => { const c = new THREE.Color(r.color); return ['#' + c.clone().lerp(new THREE.Color(0xffffff), 0.35).getHexString(), '#' + c.getHexString()]; };
logoImg.src = import.meta.env.BASE_URL + 'wort.png';

/* ---------- three.js Grundaufbau ---------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
renderer.setPixelRatio(1);
const ps2Screen = makeScreen(renderer);      // PS2-Bildausgabe: src/ps2.js
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0.3, 5.2);
// Licht von allen Seiten: sechs Lichter rundherum + Umgebungslicht (Raum-Reflexionen für glänzende Materialien)
function addAllRoundLights(s, k = 1) {
  const dirs = [[4, 5, 6], [-5, 3, 4], [0, -5, 3], [5, 2, -5], [-5, 4, -4], [0, 6, 0]];
  dirs.forEach(([x, y, z], i) => {
    const l = new THREE.DirectionalLight(0xffffff, (i === 0 ? 1.4 : 0.6) * k);
    l.position.set(x, y, z);
    s.add(l);
  });
  s.add(new THREE.AmbientLight(0xffffff, 0.35 * k));
}
addAllRoundLights(scene);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.8;
// Helligkeit aller Lichter in einem Regler (1 = normal). Wird nach dem Öffnen langsam hochgefahren.
const rigLights = scene.children.filter((c) => c.isLight).map((l) => ({ l, base: l.intensity }));
const ENV_BASE = 0.8;
function setLightLevel(k) {
  rigLights.forEach(({ l, base }) => { l.intensity = base * k; });
  scene.environmentIntensity = ENV_BASE * k;
  church.setLevel(k);
}
const glow = new THREE.PointLight(0xffffff, 0, 12);
glow.position.set(0, 0.5, 2.5);
scene.add(glow);

const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableZoom = false;
controls.enableDamping = true;
controls.autoRotate = true;
controls.autoRotateSpeed = 2.5;
controls.enabled = false;
// Die Kamera kreist im Abstand 5,2 um das Objekt, der Boden liegt bei -1,7: so bleibt sie immer ein Stück darüber
controls.maxPolarAngle = Math.acos(-1.2 / 5.2);
controls.minPolarAngle = 0.45;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(...screenSize(w, h), false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); tagFloor = 0; });
resize();

/* ---------- Kirche (3D-Raum) ---------- */
// Das Modell selbst steht in src/church.js (dort oben lassen sich Farbe, Helligkeit usw. einstellen).
// Es hat eine eigene Szene mit eigenem Licht und wird vor dem Päckchen gezeichnet.
const USE_CHURCH = true;      // false = kein 3D-Raum, dann sieht man nur die Hintergrundbilder
const church = buildChurch();
// Die Sammlung ist ein eigener Raum unter der Kirche (src/crypt.js). Beide Räume teilen sich Texturen.
const crypt = buildCrypt(church.shared, ITEMS, RARITIES, scene.environment);
renderer.autoClear = false;   // erst Räume, dann Päckchen ins selbe Bild

/* ---------- Päckchen ---------- */
const pack = new THREE.Group();
const boxMat = new THREE.MeshStandardMaterial({ color: 0x2a1f45, roughness: 0.35, metalness: 0.4 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.25, metalness: 0.9 });
pack.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), boxMat));
const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.64, 0.28), goldMat);
const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.64, 1.64), goldMat);
const r3 = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.28, 1.64), goldMat);
pack.add(r1, r2, r3);
scene.add(pack);

/* ---------- Objekte laden ---------- */
const draco = new DRACOLoader();
draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);
const cache = new Map();

/* ---------- Päckchen-Modell (eigene Datei) ---------- */
const PACK_FILE = 'paeckchen.glb';   // Datei in public/models/
const PACK_SIZE = 2.2;               // Größe im Bild, bei Bedarf anpassen
let flashMats = [boxMat];
loader.load(`${import.meta.env.BASE_URL}models/${PACK_FILE}`, (gltf) => {
  const obj = downgrade(gltf.scene);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  obj.position.sub(box.getCenter(new THREE.Vector3()));
  const wrap = new THREE.Group();
  wrap.add(obj);
  wrap.scale.setScalar(PACK_SIZE / Math.max(size.x, size.y, size.z));
  pack.clear();
  pack.add(wrap);
  flashMats = [];
  obj.traverse((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.emissive) flashMats.push(m); });
  });
}, undefined, () => console.warn('Päckchen-Modell nicht gefunden, nutze den Würfel.'));

function placeholder(item) {
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.8, 0),
    new THREE.MeshStandardMaterial({ color: RARITIES[item.rarity].color, roughness: 0.3, metalness: 0.5, flatShading: true })
  );
  const g = new THREE.Group(); g.add(m); return g;
}
function loadModel(item) {
  if (cache.has(item.file)) return cache.get(item.file);
  const p = new Promise((resolve) => {
    loader.load(`${import.meta.env.BASE_URL}models/${item.file}`, (gltf) => {
      const obj = downgrade(gltf.scene);
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      obj.position.sub(center);
      const wrap = new THREE.Group();
      wrap.add(obj);
      wrap.scale.setScalar(1.8 / Math.max(size.x, size.y, size.z));
      const outer = new THREE.Group(); outer.add(wrap);
      resolve(outer);
    }, undefined, (err) => {
      console.warn('Konnte nicht laden:', item.file, err);
      resolve(placeholder(item));
    });
  });
  cache.set(item.file, p);
  return p;
}

/* ---------- Partikel ---------- */
const bursts = [];
function startBurst(color, n = 90, size = 0.09, speed = 1, life = 1.4) {
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar((1 + Math.random() * 3.5) * speed);
    vel.push(d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const col = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35);
  const m = new THREE.PointsMaterial({ color: col, size, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  scene.add(points);
  bursts.push({ points, vel, t: 0, life });
}

/* ---------- Zustände ---------- */
let mode = 'idle';      // idle | tapping | opening | reveal | travel | crypt | closeup
let t0 = 0;
let current = null;     // { item, obj }
let shown = null;       // aktuell angezeigtes 3D-Objekt
const clock = new THREE.Clock();
let preBurstDone = false;
let pendingItem = null; // Objekt, das gerade gezogen wird (Seltenheit steht schon fest)
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.9, 1.0, 64),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
);
ring.visible = false;
scene.add(ring);
let ringT = 0;

// Bildschirmblitz
const flashEl = $('flash');
let flashLevel = 0;

// Lichtstrahlen
function makeRayTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const x = c.getContext('2d');
  const gv = x.createLinearGradient(0, 0, 0, 256);
  gv.addColorStop(0, 'rgba(255,255,255,0)'); gv.addColorStop(0.5, 'rgba(255,255,255,1)'); gv.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gv; x.fillRect(0, 0, 64, 256);
  x.globalCompositeOperation = 'destination-in';
  const gh = x.createLinearGradient(0, 0, 64, 0);
  gh.addColorStop(0, 'rgba(255,255,255,0)'); gh.addColorStop(0.5, 'rgba(255,255,255,1)'); gh.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gh; x.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const rayMat = new THREE.MeshBasicMaterial({ map: makeRayTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const rays = new THREE.Group();
for (let i = 0; i < 12; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 11), rayMat);
  m.rotation.z = (i / 12) * Math.PI;
  rays.add(m);
}
rays.position.z = -1;
rays.visible = false;
scene.add(rays);
let raysT = 0;


// alles, was beim Aufgehen des Päckchens gleichzeitig passiert
function triggerReveal(item) {
  const col = new THREE.Color(RARITIES[item.rarity].color);
  ring.material.color.copy(col);
  ring.visible = true; ringT = clock.elapsedTime;
  rayMat.color.copy(col).lerp(new THREE.Color(0xffffff), 0.35);
  rays.visible = true; raysT = clock.elapsedTime;
  flashLevel = 1.4;   // über 1 = kurz voll weiß halten
  setLightLevel(0.12);   // Objekt startet im Halbdunkel
  church.setNearMonks(false);
}

function showObject(obj, item) {
  if (shown) scene.remove(shown);
  shown = obj;
  shown.scale.setScalar(0.001);
  shown.rotation.set(0, 0, 0);
  scene.add(shown);
  const c = new THREE.Color(RARITIES[item.rarity].color);
  glow.color.copy(c);
  glow.intensity = 60;
  const n = { common: 600, rare: 900, epic: 1300, legendary: 2000 }[item.rarity];   // Anzahl kleiner Partikel
  startBurst(c, n, 0.035, 1.3, 2.2);
  startBurst(0xffffff, Math.round(n / 3), 0.025, 2.0, 1.6);   // helle, schnellere Funken
  controls.enabled = true;
  controls.target.set(0, 0, 0);
  camera.position.set(0, 0.3, 5.2);
  controls.update();
}
function clearObject() {
  setLightLevel(1);
  if (shown) { scene.remove(shown); shown = null; }
  glow.intensity = 0;
  controls.enabled = false;
  church.setNearMonks(true);
  camera.fov = 45; camera.updateProjectionMatrix();
  camera.position.set(0, 0.3, 5.2);
  camera.lookAt(0, 0, 0);
}

/* ---------- Tippen, dann Öffnen ---------- */
// Es beginnt immer bei Common und springt dann Stufe für Stufe bis zur echten Seltenheit (Plan: src/zufall.js)
let plan = [], stage = 0, stageTaps = 0, tapCount = 0, punch = 0, tapTilt = 0, holdUntil = 0;
const stageRarity = () => plan[stage].rarity;
const tapCol = new THREE.Color();

function showStage(jump = false) {          // zeigt die erreichte Stufe, aber noch nicht den Namen
  const key = stageRarity(), r = RARITIES[key], res = $('result');
  setRarity('rRarity', r);
  setName('rName', '???', key);
  res.style.display = 'flex';
  res.classList.remove('pop'); void res.offsetWidth; res.classList.add('pop');
  stretchFrame(skinOf(r));
  if (!jump) return;
  ring.material.color.set(r.color); ring.visible = true; ringT = clock.elapsedTime;
  flashLevel = 0.3 + 0.12 * stage;
  startBurst(r.color, 220 + 160 * stage, 0.035, 1.1 + 0.25 * stage, 1.3);
  if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
}

async function startTapping() {
  if (mode !== 'idle') return;
  let item = pendingFile && ITEMS.find((i) => i.file === pendingFile);
  if (!item) {                              // neues Päckchen auswürfeln
    ({ item, luck } = draw(ITEMS, RARITIES, owned, luck));
    store.set('luck', luck);
    pendingFile = item.file;
    store.set('pending', pendingFile);
    lastOpen = Date.now();
    store.set('lastOpen', lastOpen);
  }
  pendingItem = item;
  preBurstDone = false;
  current = null;
  plan = tapPlan(item.rarity); stage = 0; stageTaps = 0; tapCount = 0; punch = 0;
  mode = 'tapping';
  $('openBtn').disabled = true;
  setButton('Tap the package!', 'tipp', 0);
  $('subtitle').classList.add('hidden');
  $('collBtn').classList.add('hidden');
  showStage();
  loadModel(item).then((obj) => { current = { item, obj }; });
}

function beginOpening() {                   // letzter Tipp: jetzt geht es auf
  owned.add(pendingItem.file);
  store.set('owned', [...owned]);
  pendingFile = null;
  store.set('pending', null);
  camera.position.x = 0; camera.position.y = 0.3;
  mode = 'opening';
  t0 = clock.elapsedTime;
  setButton('Opening …', 'tipp', 1);
}

canvas.addEventListener('pointerdown', () => {
  if (mode !== 'tapping') return;
  if (performance.now() < holdUntil) return;   // neue Stufe kurz wirken lassen, auch wenn jemand sehr schnell tippt
  tapCount++; stageTaps++;
  punch = 1;
  tapTilt = (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.15);
  if (navigator.vibrate) navigator.vibrate(25);
  if (stageTaps >= plan[stage].taps) {      // Stufe geschafft: hochspringen oder öffnen
    if (stage === plan.length - 1) { beginOpening(); return; }
    stage++; stageTaps = 0; punch = 1.5; holdUntil = performance.now() + 550;
    showStage(true);
    setButton(RARITIES[stageRarity()].label + '!', 'tipp', 0);
    return;
  }
  setButton('Tap the package!', 'tipp', 1 - Math.pow(0.62, stageTaps));   // verrät nicht, wie viele Tipps noch fehlen
  startBurst(RARITIES[stageRarity()].color, 60 + tapCount * 15, 0.03, 0.8, 0.9);
});

function afterReveal() {
  const { item } = current;
  setRarity('rRarity', RARITIES[item.rarity]);
  setName('rName', item.name, item.rarity);
  $('result').style.display = 'flex';
  $('openBtn').disabled = false;
  setButton('Continue');
  $('collBtn').classList.remove('hidden');
  $('logo').classList.add('hidden');
  $('title').classList.remove('hidden');
  $('subtitle').textContent = 'Drag to rotate';
  $('subtitle').classList.remove('hidden');
  stretchFrame(skinOf(RARITIES[item.rarity]));
}

function backToIdle() {
  clearObject();
  pack.visible = true; pack.scale.setScalar(1);
  $('result').style.display = 'none';
  $('logo').classList.remove('hidden');
  $('title').classList.add('hidden');
  $('subtitle').textContent = 'A new object every 24 hours';
  $('subtitle').classList.remove('hidden');
  mode = 'idle';
  updateButton();
  stretchFrame(SKIN.church);
}

function updateButton() {
  if (mode !== 'idle') return;
  const left = lastOpen + COOLDOWN_MS - Date.now();
  const b = $('openBtn');
  if (left <= 0 || pendingFile) { b.disabled = false; setButton('Open package'); }
  else {
    const h = Math.floor(left / 3600000), m = Math.floor(left / 60000) % 60, s = Math.floor(left / 1000) % 60;
    b.disabled = true;
    setButton(`Next in <time>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}</time>`, 'wait', 1 - left / COOLDOWN_MS);
  }
}
setInterval(updateButton, 1000);

$('openBtn').addEventListener('click', () => {
  if (mode === 'reveal') backToIdle();
  else if (mode === 'idle') startTapping();
});

/* ---------- Fortschritt in Prozent ---------- */
function progressPct() {
  return Math.round((ITEMS.filter((i) => owned.has(i.file)).length / ITEMS.length) * 100);
}
let pctTimer = null;
function animateProgress(pct) {             // Balken füllt sich, Zahl zählt hoch
  clearInterval(pctTimer);
  const start = performance.now() + 400;
  const tick = () => {
    const k = THREE.MathUtils.clamp((performance.now() - start) / 1000, 0, 1), v = pct * (1 - Math.pow(1 - k, 3));
    $('pct').textContent = Math.round(v) + '%';
    $('bar').style.setProperty('--v', v.toFixed(1) + '%');
    if (k >= 1) clearInterval(pctTimer);
  };
  tick(); pctTimer = setInterval(tick, 30);
}

/* ---------- Sammlung: die Krypta unter der Kirche ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const DOWN = 5.2, UP = 6.4;                 // Dauer der Kamerafahrt in Sekunden
let travel = null;                          // laufende Fahrt
let hatch = 0, hatchTo = 0;                 // Luke im Boden: 0 zu, 1 offen
let aisle = 0, aisleTo = 0;                 // Position im Gang (0 = erstes Objektpaar)
let closeup = null;                         // Objekt in Nahaufnahme
let packT = -9;                             // Zeitpunkt, zu dem das Päckchen wieder auftaucht
const LAST = crypt.pairs - 1;
const show = (id, on) => $(id).classList.toggle('hidden', !on);

// Schilder unter den Objekten (echte Buttons, damit auch Tastatur und Screenreader funktionieren)
const tags = crypt.slots.map((slot) => {
  const el = document.createElement('button');
  el.className = 'tag';
  el.style.setProperty('--r', RARITIES[slot.item.rarity].color);
  el.innerHTML = '<b></b><i></i>';
  el.lastChild.textContent = RARITIES[slot.item.rarity].label;
  el.addEventListener('click', (ev) => pickSlot(slot, ev.detail === 0));   // detail 0 = per Tastatur ausgelöst
  $('tags').appendChild(el);
  return el;
});
function refreshCrypt() {
  crypt.slots.forEach((slot, i) => {
    const has = owned.has(slot.item.file);
    tags[i].firstChild.textContent = has ? slot.item.name : '???';
    tags[i].classList.toggle('locked', !has);
    tags[i].setAttribute('aria-label', has ? 'View ' + slot.item.name : 'Not found yet, ' + RARITIES[slot.item.rarity].label);
  });
  tagFloor = 0;
  loadNear();
  $('count').textContent = `${crypt.slots.filter((o) => owned.has(o.item.file)).length} of ${ITEMS.length} found`;
}

// Modelle erst laden, wenn man in ihre Nähe kommt
const asked = new Map();                    // Podest -> Zustand (gefunden?), für den schon geladen wird
function loadNear() {
  const at = Math.round(aisleTo);
  crypt.slots.forEach((slot) => {
    const has = owned.has(slot.item.file), d = slot.pair - at;
    if (d < -2 || d > 4 || asked.get(slot) === has) return;
    asked.set(slot, has);
    loadModel(slot.item).then((model) => { if (asked.get(slot) === has) crypt.fill(slot, has, model); });
  });
}

function startTravel(dir) {
  travel = { dir, t: 0, dur: calm.matches ? 0.01 : dir > 0 ? DOWN + aisleTo * 0.2 : UP + Math.min(aisle, 8) * 0.35, pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov,
    path: crypt.path(crypt.pose(dir > 0 ? aisleTo : aisle, camera.aspect).pos) };
  mode = 'travel';
}
function goCrypt() {
  if (mode !== 'idle' && mode !== 'reveal') return;
  // nach einem Fund geht es direkt zu dessen Podest
  const fresh = mode === 'reveal' && current ? crypt.slots.find((o) => o.item === current.item) : null;
  aisle = aisleTo = fresh ? fresh.pair : 0;
  controls.enabled = false;
  flashLevel = 0;
  hatchTo = 1;
  refreshCrypt();
  show('top', false); show('bottom', false);
  stretchFrame(SKIN.church);
  startTravel(1);
}
function enterCrypt() {                     // unten angekommen
  travel = null; mode = 'crypt';
  if (shown) { scene.remove(shown); shown = null; }
  glow.intensity = 0;
  pack.visible = false;
  show('crypt', true); show('tags', true);
  stretchFrame(SKIN.crypt);
  animateProgress(progressPct());
}
function leaveCrypt() {
  if (mode !== 'crypt') return;
  show('crypt', false); show('tags', false);
  stretchFrame();
  startTravel(-1);
}
function arriveAbove() {
  travel = null;
  hatchTo = 0;
  show('top', true); show('bottom', true);
  backToIdle();
  packT = clock.elapsedTime;                // Päckchen wächst wieder auf volle Größe
  pack.scale.setScalar(0.001);
}

function pickSlot(slot, byKey = false) {
  if (mode !== 'crypt') return;
  aisleTo = slot.pair;
  if (!slot.has || !slot.obj) {             // noch verschlossen: Schild wackelt kurz
    const el = tags[slot.index];
    el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny');
    return;
  }
  closeup = slot;
  mode = 'closeup';
  setRarity('vRarity', RARITIES[slot.item.rarity]);
  setName('vName', slot.item.name, slot.item.rarity);
  show('crypt', false); show('tags', false); show('viewer', true);
  stretchFrame(skinOf(RARITIES[slot.item.rarity]));
  if (byKey) $('vBack').focus({ preventScroll: true });
}
function leaveCloseup(byKey = false) {
  if (mode !== 'closeup') return;
  const el = tags[closeup.index];
  closeup = null;
  mode = 'crypt';
  show('viewer', false); show('crypt', true); show('tags', true);
  stretchFrame(SKIN.crypt);
  if (byKey) el.focus({ preventScroll: true });
}

const step = (d) => { aisleTo = THREE.MathUtils.clamp(Math.round(aisleTo) + d, 0, LAST); };
$('collBtn').addEventListener('click', goCrypt);
$('closeColl').addEventListener('click', leaveCrypt);
$('vBack').addEventListener('click', (ev) => leaveCloseup(ev.detail === 0));
$('deeper').addEventListener('click', () => step(1));
$('nearer').addEventListener('click', () => step(-1));
$('resetTimer').addEventListener('click', () => {
  lastOpen = 0; store.set('lastOpen', 0);
  pendingFile = null; store.set('pending', null);
  leaveCrypt();
});
addEventListener('keydown', (ev) => {
  if (mode === 'crypt') {
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') step(1);
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') step(-1);
    else if (ev.key === 'Escape') leaveCrypt();
  } else if (mode === 'closeup' && ev.key === 'Escape') leaveCloseup(true);
});

// Wischen und Scrollen bewegen durch den Gang, in der Nahaufnahme dreht Ziehen das Objekt
let drag = null, wheelTimer = null;
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
canvas.addEventListener('pointerdown', (ev) => {
  if (mode !== 'crypt' && mode !== 'closeup') return;
  drag = { x: ev.clientX, y: ev.clientY, moved: 0 };
  canvas.setPointerCapture(ev.pointerId);
});
canvas.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  drag.x = ev.clientX; drag.y = ev.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (mode === 'crypt') aisleTo = THREE.MathUtils.clamp(aisleTo + dy * 0.008, -0.25, LAST + 0.25);   // nach unten ziehen = weiter hinein
  else if (closeup) {
    closeup.pivot.rotation.y += dx * 0.011;
    closeup.pivot.rotation.x = THREE.MathUtils.clamp(closeup.pivot.rotation.x + dy * 0.008, -0.7, 0.7);
  }
});
const endDrag = (ev) => {
  if (!drag) return;
  const tap = drag.moved < 8 && ev.type === 'pointerup';
  drag = null;
  if (mode !== 'crypt') return;
  step(0);
  if (!tap) return;
  mouse.set((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(crypt.slots.map((o) => o.hit))[0];
  if (hit) pickSlot(crypt.slots[hit.object.userData.index]);
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (ev) => {
  if (mode !== 'crypt') return;
  ev.preventDefault();
  aisleTo = THREE.MathUtils.clamp(aisleTo - ev.deltaY * 0.003, -0.25, LAST + 0.25);     // nach oben scrollen = weiter hinein
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => step(0), 160);
}, { passive: false });

const tagPos = new THREE.Vector3(), look = new THREE.Quaternion(), tilt = new THREE.Euler();
let tagFloor = 0;                           // Schilder bleiben oberhalb der Buttons
function placeTags() {
  if (!tagFloor) tagFloor = $('closeColl').getBoundingClientRect().top - Math.max(...tags.map((e) => e.offsetHeight)) - 14;
  crypt.slots.forEach((slot, i) => {
    const el = tags[i], a = Math.max(0, 1 - Math.abs(aisle - slot.pair) * 2.2);          // nur das Paar direkt vor der Kamera
    el.style.opacity = a.toFixed(2);
    el.style.visibility = a > 0.05 ? 'visible' : 'hidden';
    if (a <= 0.05) return;
    tagPos.copy(slot.tag).project(camera);
    const w = el.offsetWidth / 2 + 24;
    const x = THREE.MathUtils.clamp((tagPos.x + 1) / 2 * innerWidth, w, innerWidth - w);
    el.style.transform = `translate(-50%,0) translate(${x.toFixed(1)}px,${Math.min((1 - tagPos.y) / 2 * innerHeight, tagFloor).toFixed(1)}px)`;
  });
}
function setFov(f) { if (Math.abs(f - camera.fov) > 0.001) { camera.fov = f; camera.updateProjectionMatrix(); } }

function updateTravel(t, dt) {
  const v = travel, { smoothstep, lerp } = THREE.MathUtils;
  v.t = Math.min(v.t + dt / v.dur, 1);
  const sec = v.t * v.dur, up = v.dir < 0;
  // hinab: erst geht die Luke auf. Hinauf: erst umdrehen, oben angekommen wieder zum Altar drehen
  const k = v.t >= 1 ? 1 : up ? smoothstep(sec, 0.7, v.dur - 0.8) : smoothstep(v.t, 0.13, 1), u = up ? 1 - k : k;
  const yaw = up ? Math.PI * (smoothstep(sec, 0.1, 1.6) + smoothstep(sec, v.dur - 1.9, v.dur)) : 0;
  const pos = v.path.getPointAt(u);
  pos.x += Math.sin(t * 0.25) * 0.15 * smoothstep(pos.z, 3, 5.2);                        // Schweben wie im Ruhezustand
  pos.y += Math.sin(u * 46) * 0.035 * smoothstep(u, 0.15, 0.3) * (1 - smoothstep(u, 0.75, 0.95));   // Schritte auf der Treppe
  const home = up ? smoothstep(sec, v.dur - 1.9, v.dur) : 0;
  look.setFromEuler(tilt.set(up ? lerp(crypt.climbAt(pos.z), crypt.pitchAt(5.2), home) : crypt.pitchAt(pos.z), yaw, 0, 'YXZ'));
  const b = smoothstep(sec, 0, up ? 0.4 : 1.1);                                            // weicher Übergang aus der bisherigen Ansicht
  camera.position.lerpVectors(v.pos, pos, b);
  camera.quaternion.slerpQuaternions(v.quat, look, b);
  setFov(lerp(v.fov, crypt.fovAt(pos.z, camera.aspect), b));
  if (v.dir > 0) {                                                                      // Päckchen oder Fund löst sich auf
    const out = Math.max(0.001, 1 - smoothstep(v.t * v.dur, 0, 0.6)), obj = shown || pack;
    obj.scale.setScalar(out); obj.rotation.y += dt * 9 * (1 - out); obj.visible = out > 0.01;
    if (shown) pack.visible = false;
    glow.intensity *= 0.9;
    setLightLevel(Math.min(1, church.level + dt));
    if (v.t >= 1) enterCrypt();
  } else {
    if (sec > v.dur - 1.25) hatchTo = 0;                                                // Luke schließt sich, während man sich umdreht
    if (v.t >= 1) arriveAbove();
  }
}

/* ---------- Animationsschleife ---------- */
let warmUp = 1, nearPair = -1;
const TINTS = [0x7fc6f0, 0xa4cf2f, 0xff7a2a, 0xe571c4, 0x6a5ae0].map((c) => new THREE.Color(c));
const ease = (x) => 1 - Math.pow(1 - x, 3);
const back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };  // schwingt kurz über
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  hatch = THREE.MathUtils.clamp(hatch + Math.sign(hatchTo - hatch) * Math.min(dt / 1.2, Math.abs(hatchTo - hatch)), 0, 1);
  church.setHatch(hatch * hatch * (3 - 2 * hatch));

  if (mode === 'idle') {
    const pk = Math.min((t - packT) / 0.8, 1);
    pack.scale.setScalar(pk < 1 ? Math.max(0.001, back(pk)) : 1);
    pack.rotation.y += dt * 0.6;
    pack.position.y = Math.sin(t * 1.6) * 0.12;
    camera.position.x = Math.sin(t * 0.25) * 0.15;
    camera.position.y = 0.3 + Math.sin(t * 0.2) * 0.06;
    { const k = (t * 0.16) % TINTS.length, i = Math.floor(k); glow.color.lerpColors(TINTS[i], TINTS[(i + 1) % TINTS.length], k - i); }   // Päckchen schimmert durch die Plakatfarben
    glow.intensity += (16 - glow.intensity) * Math.min(1, dt * 2);
    flashMats.forEach((m) => { m.emissive.copy(glow.color); m.emissiveIntensity = 0.36 + 0.1 * Math.sin(t * 2.4); });
  } else if (mode === 'tapping') {
    const prog = Math.min(1, tapCount / 12);
    tapCol.set(RARITIES[stageRarity()].color);
    punch = Math.max(0, punch - dt * 3);
    pack.rotation.y += dt * (0.6 + punch * 8);
    pack.rotation.z = Math.sin(t * 30) * 0.06 * punch + tapTilt * punch;
    pack.scale.setScalar(1 + 0.012 * tapCount + 0.05 * stage + 0.22 * punch);
    pack.position.y = Math.sin(t * 1.6) * 0.12 + 0.1 * punch;
    glow.color.copy(tapCol);
    glow.intensity = 4 + 10 * prog + 25 * punch;
    flashMats.forEach((m) => { m.emissive.copy(tapCol); m.emissiveIntensity = 0.1 + 0.4 * prog + 0.8 * punch; });
    camera.position.x = Math.sin(t * 0.25) * 0.15 + (Math.random() - 0.5) * 0.08 * punch;
    camera.position.y = 0.3 + Math.sin(t * 0.2) * 0.06 + (Math.random() - 0.5) * 0.08 * punch;
  } else if (mode === 'opening') {
    const e = t - t0;
    const col = new THREE.Color(RARITIES[pendingItem.rarity].color);
    camera.position.z = 5.2 - 0.9 * ease(Math.min(e / 2.2, 1));        // Kamera fährt langsam heran
    if (e < 0.35) {                                 // Ausholen: Päckchen duckt sich
      const k = ease(e / 0.35);
      pack.scale.set(1 + 0.08 * k, 1 - 0.14 * k, 1 + 0.08 * k);
      pack.position.y = -0.1 * k;
    } else if (e < 2.0) {                           // Schweben und Schütteln, immer wilder
      const k = (e - 0.35) / 1.65;
      const sq = 1 - Math.min(k * 4, 1);            // Duck-Pose löst sich weich auf
      const sc = 1 + 0.1 * k;
      pack.scale.set(sc + 0.08 * sq, sc - 0.14 * sq, sc + 0.08 * sq);
      pack.position.y = -0.1 * (1 - k) + 0.3 * k * k + Math.sin(e * 50) * 0.05 * k;
      pack.position.x = Math.sin(e * 63) * 0.05 * k;
      pack.rotation.z = Math.sin(e * 45) * 0.14 * (0.2 + k);
      pack.rotation.y += dt * (1 + 14 * k * k);
      glow.color.copy(col);
      glow.intensity = 14 + 25 * k * k;
      flashMats.forEach((m) => { m.emissive.copy(col); m.emissiveIntensity = 0.3 + 0.7 * k * k; });
    } else if (e < 2.4) {                           // Aufblähen, Blitz, Kamera wackelt
      const k = (e - 2.0) / 0.4;
      if (!preBurstDone) { preBurstDone = true; startBurst(col, 500, 0.03, 0.9, 1.3); }   // Funken beim Aufplatzen
      pack.scale.setScalar(1.1 + 1.5 * ease(k));
      glow.intensity = 25 + 70 * k;
      flashMats.forEach((m) => { m.emissive.copy(col); m.emissiveIntensity = 0.7 + 1.5 * k; });
      camera.position.x = (Math.random() - 0.5) * 0.2 * k;
      camera.position.y = 0.3 + (Math.random() - 0.5) * 0.2 * k;
      flashLevel = k;
    } else if (current) {                           // Päckchen birst, Objekt erscheint
      pack.visible = false;
      pack.rotation.z = 0; pack.position.set(0, 0, 0);
      flashMats.forEach((m) => { m.emissiveIntensity = 0; });
      showObject(current.obj, current.item);
      triggerReveal(current.item);
      mode = 'reveal';
      t0 = t;
      afterReveal();
    }
  } else if (mode === 'reveal' && shown) {
    const k = Math.min((t - t0) / 0.9, 1);
    shown.scale.setScalar(Math.max(0.001, back(k)));
    shown.rotation.y = (1 - ease(k)) * Math.PI * 2;
    glow.intensity = Math.max(0, glow.intensity - dt * 25);
    camera.position.setLength(4.0 + 1.2 * ease(Math.min((t - t0) / 1.2, 1)));   // Kamera-Ruck nach hinten
    const kl = Math.min((t - t0) / 6.0, 1);                    // Licht wird langsam heller
    setLightLevel(0.12 + 0.88 * kl * kl * (3 - 2 * kl));
    controls.update();
  } else if (mode === 'travel') updateTravel(t, dt);
  if (mode === 'crypt' || mode === 'closeup') {
    const f = calm.matches ? 1 : 1 - Math.exp(-dt * 4.2);
    aisle += (aisleTo - aisle) * f;
    if (Math.round(aisleTo) !== nearPair) { nearPair = Math.round(aisleTo); loadNear(); }
    const goal = closeup ? crypt.closeup(closeup, camera.aspect) : crypt.pose(aisle, camera.aspect);
    camera.position.lerp(goal.pos, closeup || camera.position.distanceTo(goal.pos) > 0.6 ? f : Math.min(1, f * 3));
    camera.quaternion.slerp(goal.quat, f);
    setFov(camera.fov + (goal.fov - camera.fov) * f);
    if (closeup && !drag) closeup.pivot.rotation.y += dt * 0.35;
    if (mode === 'crypt') {
      camera.updateMatrixWorld();
      placeTags();
      $('deeper').disabled = Math.round(aisleTo) >= LAST; $('nearer').disabled = Math.round(aisleTo) <= 0;
    }
  }

  if (mode !== 'opening') flashLevel = Math.max(0, flashLevel - dt * 1.8);
  flashEl.style.opacity = flashLevel.toFixed(3);

  if (rays.visible) {
    const k = (t - raysT) / 1.5;
    if (k >= 1) { rays.visible = false; rayMat.opacity = 0; }
    else { rays.rotation.z = k * 0.9; rays.scale.setScalar(0.4 + ease(k) * 1.2); rayMat.opacity = Math.pow(1 - k, 1.5) * 0.9; }
  }


  if (ring.visible) {
    const k = (t - ringT) / 0.8;
    if (k >= 1) ring.visible = false;
    else { ring.scale.setScalar(0.5 + ease(k) * 7); ring.material.opacity = (1 - k) * 0.9; }
  }

  for (let b = bursts.length - 1; b >= 0; b--) {
    const bu = bursts[b];
    bu.t += dt;
    const p = bu.points.geometry.attributes.position;
    const drag = Math.max(0, 1 - dt * 1.2);
    for (let i = 0; i < bu.vel.length; i++) {
      const v = bu.vel[i];
      v.multiplyScalar(drag);
      v.y -= 0.8 * dt;
      p.setXYZ(i, p.getX(i) + v.x * dt, p.getY(i) + v.y * dt, p.getZ(i) + v.z * dt);
    }
    p.needsUpdate = true;
    bu.points.material.opacity = Math.pow(Math.max(0, 1 - bu.t / bu.life), 0.8);
    if (bu.t > bu.life) {
      scene.remove(bu.points);
      bu.points.geometry.dispose();
      bu.points.material.dispose();
      bursts.splice(b, 1);
    }
  }
  // Räume zeichnen: unten nur die Krypta, auf der Treppe beide, oben nur die Kirche
  const below = mode === 'crypt' || mode === 'closeup' || (mode === 'travel' && camera.position.y < -2.1);
  const climbing = mode === 'travel' && travel.dir < 0 && camera.position.z > -12;       // durch die Luke sieht man die Kirche von unten
  const drawChurch = USE_CHURCH && (!below || climbing), drawCrypt = below || hatch > 0 || warmUp > 0;
  if (drawChurch) church.update(t, dt, glow);
  if (drawCrypt) crypt.update(t, dt, aisle, closeup);
  renderer.setClearColor(0x020405, drawChurch || below || mode === 'travel' ? 1 : 0);
  if (drawCrypt && (warmUp > 0 || mode !== 'idle')) crypt.reflect(renderer, camera, closeup, warmUp > 0);
  renderer.clear();
  if (drawCrypt) renderer.render(crypt.scene, camera);
  if (warmUp > 0) { warmUp--; renderer.clear(); }             // Krypta einmal vorab zeichnen, damit die erste Fahrt nicht ruckelt
  if (drawChurch) renderer.render(church.scene, camera);
  if (!below) { renderer.clearDepth(); renderer.render(scene, camera); }
  ps2Screen();
});

updateButton();
