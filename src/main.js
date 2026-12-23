import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildChurch } from './raum/kirche.js';
import { buildCrypt } from './raum/krypta.js';
import './klicker/knochen.js';
import { setLetters } from './schrift/schrift.js';
import { stretchFrame } from './grafik/rahmen.js';
import { downgrade, makeScreen, screenSize } from './grafik/ps2.js';
import { TOUCH, pace, quality } from './grafik/tempo.js';
import { ITEMS, PACKAGES, RARITIES } from './objekte.js';
import { begin, isFull, leftOf, refill, take, waitOf } from './paeckchen.js';
import { draw, tapPlan } from './zufall.js';
import { buildStage } from './klicker/buehne.js';
import { bonusText, startGame, toast } from './klicker/ui.js';
import * as G from './klicker/spiel.js';
import { snd } from './klicker/ton.js';
import { buildDoors } from './klicker/tueren.js';
import { buildLoader } from './klicker/laden.js';
import { buildAltar } from './klicker/altar.js';
import { RITE } from './klicker/ritus.js';
import { buildAutopilot } from './klicker/autopilot.js';
import { buildConfessor } from './klicker/beichte.js';
import { quadMatrix } from './klicker/buch.js';
import { buildMandala } from './klicker/mandala.js';
import { buildChamber } from './klicker/kammer.js';
import { buildAbyss } from './klicker/abgrund.js';
import { buildHall } from './klicker/vorhalle.js';
import { bboxUV, lancetPath, shine } from './raum/formen.js';
import { mirrorPlane } from './raum/spiegel.js';
import { BYE, OBJECTS, OUTSIDE, ROOMS } from './klicker/daten.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const $ = (id) => document.getElementById(id);
/** Startbildschirm (index.html): p = Prozent, danach kurz Luft, damit der Browser ihn zeichnet */
// Zwischen zwei Ladeschritten eine kurze Pause, damit der Balken auf dem Startbild weiterläuft
let booting = true, warm = 0, churchShot = null;      // churchShot = Bild der Kirche, das man hinter offenen Türen sieht
async function bootStep(p, text) { window.__boot?.(p, text); await new Promise((f) => setTimeout(f, 60)); }
let tagFloor = 0;                           // Schilder der Sammlung bleiben oberhalb der Buttons
await bootStep(34, 'Lighting the candles');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let owned = new Set(store.get('owned', []));
let luck = store.get('luck', {});                // Glücksbonus und zuletzt gezogene Objekte, siehe src/zufall.js
let pendingFile = store.get('pending', null);   // angefangenes, noch nicht geöffnetes Päckchen
const known = store.get('owned', null) !== null;                // hier wurde schon vor dem Zeitplan gespielt
const packs = store.get('packs', null) || begin(Date.now(), known && { lastOpen: store.get('lastOpen', 0), pending: pendingFile });   // Päckchen im Vorrat, siehe src/paeckchen.js
store.set('packs', packs);

// Logo: liegt wort.png in public/, ersetzt es den Schriftzug
const logoImg = new Image();
logoImg.alt = 'Nukechurch';
logoImg.style.cssText = 'display:block;height:64px;max-width:80vw;object-fit:contain';
logoImg.onload = () => $('logo').replaceChildren(logoImg);
{ const big = innerWidth > 900;             // Logo: Nukechurch
  setLetters($('logoText'), 'Nukechurch', 'logo', big ? { max: 430, maxH: 64, tall: 0.1 } : { max: 290, maxH: 40, tall: 0.1 }); }
setLetters($('title'), 'New in your\ncollection', 'fund', { max: 560, maxH: 124, tall: 0.14 });
setLetters($('collTitle'), 'Collection', 'head', { max: 510, maxH: 80, tall: 0.09 });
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
const SKIN = { church: ['#b4e2f7', '#86c6ec'], crypt: ['#9ae8dc', '#5fb8b0'] };
const skinOf = (r) => { const c = new THREE.Color(r.color); return ['#' + c.clone().lerp(new THREE.Color(0xffffff), 0.35).getHexString(), '#' + c.getHexString()]; };
logoImg.src = import.meta.env.BASE_URL + 'wort.png';

/* ---------- three.js Grundaufbau ---------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
renderer.setPixelRatio(1);
const ps2Screen = makeScreen(renderer);      // PS2-Bildausgabe: src/grafik/ps2.js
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
  renderer.setSize(...screenSize(w, h, quality()), false);
  camera.aspect = w / h;
  shiftView();
}
// rechts liegt am Rechner die Maschinenliste: Bildmitte um die halbe Breite nach links schieben
let side = 0;
function shiftView() {
  const w = innerWidth, h = innerHeight;
  if (side > 0.5) camera.setViewOffset(w, h, side / 2, 0, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); tagFloor = 0; });
resize();

/* ---------- Startbildschirm: ein einziges festes Bild (public/start/), siehe index.html ---------- */
const loader3d = buildLoader();
stretchFrame(SKIN.church);
/** Fertig geladen: Startbild weg, Kirche an */
function bootEnd() {
  booting = false; $('blende').classList.add('flash', 'on'); $('boot')?.remove(); document.body.classList.remove('booting');
  setTimeout(() => { $('blende').classList.remove('on'); setTimeout(() => $('blende').classList.remove('flash'), 300); }, 60);
}

// Handys nehmen der Seite im Hintergrund manchmal die Grafik weg: Spielstand ist gespeichert, also einfach neu laden
canvas.addEventListener('webglcontextlost', () => { const again = () => { if (!document.hidden && performance.now() > 10000) location.reload(); }; again(); document.addEventListener('visibilitychange', again); });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());   // langes Drücken öffnet kein Menü

/* ---------- Kirche (3D-Raum) ---------- */
// Das Modell selbst steht in src/raum/kirche.js (dort oben lassen sich Farbe, Helligkeit usw. einstellen).
// Es hat eine eigene Szene mit eigenem Licht und wird vor dem Päckchen gezeichnet.
const USE_CHURCH = true;      // false = kein 3D-Raum, dann sieht man nur die Hintergrundbilder
await bootStep(42, 'Raising the church');
const church = buildChurch();
await bootStep(58, 'Digging the crypt');
// Die Sammlung ist ein eigener Raum unter der Kirche (src/raum/krypta.js). Beide Räume teilen sich Texturen.
const crypt = buildCrypt(church.shared, ITEMS, RARITIES, scene.environment);
renderer.autoClear = false;   // erst Räume, dann Päckchen ins selbe Bild
await bootStep(68, 'Fetching the package');

/* ---------- Päckchen ---------- */
const pack = new THREE.Group();
const boxMat = new THREE.MeshStandardMaterial({ color: 0x2a1f45, roughness: 0.35, metalness: 0.4 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c451, roughness: 0.25, metalness: 0.9 });
pack.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), boxMat));
const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.64, 0.28), goldMat);
const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.64, 1.64), goldMat);
const r3 = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.28, 1.64), goldMat);
pack.add(r1, r2, r3);
const holder = new THREE.Group();            // macht das Päckchen im Hauptraum kleiner, damit die Türen Platz haben
holder.add(pack); scene.add(holder);
/* Seitlich wischen am Startplatz: links wartet das tägliche Päckchen, rechts der Beichtstuhl mit den täglichen Quests. lane: -1 Päckchen, 0 Start, 1 Quests.
   Gedreht wird um den Standplatz die Kirche und das vordere Bild, nicht die Kamera. So bleibt das Öffnen des Päckchens, wie es war: Dort steht alles ungedreht */
const LANE = { turn: Math.PI / 2, pivot: new THREE.Vector3(0, 0, 5.2) };          // Winkel zwischen Start und Päckchen, Drehpunkt = Platz der Kamera
let lane = 0, laneTo = 0, laneHold = null, sideNear = 0, nearK = 0;     // sideNear: bei Quests und Päckchen herangetreten (Wischen nach unten), sonst steht man weiter weg wie am Tor                                   // laneHold = wohin der Finger gerade zieht
const spin = (o, a) => { o.rotation.y = a; o.position.copy(LANE.pivot).sub(LANE.pivot.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a)); };
const confessor = buildConfessor(), questSide = new THREE.Group(); questSide.add(confessor.g); confessor.g.position.set(0, -0.79, -1.33); scene.add(questSide); spin(questSide, 2 * LANE.turn); confessor.g.scale.setScalar(1.6);
const mandala = buildMandala(); scene.add(mandala.g);            // Mandala-Raum um das Päckchen (Bild des Nutzers), dreht sich mit der Kirche
// Rechts eine Kammer wie die Räume bei Schwester Hesper, dem gläsernen Tintenfisch
const questRoom = buildChamber(church.shared, { walls: [[0, '#02040c'], [2.5, '#081030'], [5, '#141a50'], [7.5, '#03050f']], floor: '#0a0e22', glow: '#ff7a3a', seed: 6.2, veil: [[0, '#000008'], [0.35, '#0a1a4a'], [0.6, '#4a2a8a'], [0.82, '#ff7a3a'], [1, '#ffe0c0']] }, { y: -1.7, w: 4.6, h: 4.6, front: 3.6, back: -6.6, disc: [0.9, 2.7] });      // Tiefsee: fast schwarz, Kaleidoskop in Blau und Orange
questSide.add(questRoom.g);
const abyss = buildAbyss({ y: -1.7, w: 4.6, h: 4.6, front: 3.6, back: -6.6 }); questSide.add(abyss.g);      // Tiefsee: Lichtstrahlen, Quallen, Knochenrippen, Lichtnetz am Boden
{ const path = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.6).rotateX(-Math.PI / 2).translate(0, -1.67, 0.3), new THREE.MeshBasicMaterial({ color: 0xffb0e0, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); questSide.add(path); }      // Lichtbahn aus der Vorhalle läuft bis zu ihr
// Tiefsee: Schwebeteilchen treiben langsam nach oben. Fenster an beiden Seiten sind echte Spiegel (wie in der Kirche), je Bild wird eine Seite neu gezeichnet
const plankton = (() => { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 8.6, -1.7 + Math.random() * 6.5, -6.4 + Math.random() * 7.6], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbfd8ff, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false })); questSide.add(m); return m; })();
const seaMirrors = [-1, 1].map((s) => { const plane = mirrorPlane(s * 4.57, -s, 'x', 0.5), mat = plane.material({ value: 0 }, s < 0 ? '#ff7a3a' : '#6a8aff', { value: 0.9 }, 0);
  [-1.9, -4.7].forEach((z) => { const geo = bboxUV(new THREE.ShapeGeometry(lancetPath(1.5, 3.1), 8)); geo.rotateY(-s * Math.PI / 2).translate(s * 4.57, -1.25, z); const m = new THREE.Mesh(geo, mat); questSide.add(m); plane.own.push(m); }); return plane; });
let seaTurn = 0;
// Runde Vorhalle um den Startplatz, in den Maßen der Kirche: Bögen zum Gang, zu den Quests, zum Tor und zum Päckchen
const hall = buildHall(church.shared), hallPivot = new THREE.Group(); hall.g.position.set(0, -1.7, 5.2); hallPivot.add(hall.g); scene.add(hallPivot); spin(hallPivot, LANE.turn);
const questFov = (aspect) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(3.2, 2.16 / aspect) / 2 / 5.65));     // Buch füllt am Handy fast die Breite, quer bleibt ihr Gesicht im Bild

/* ---------- Objekte laden ---------- */
const draco = new DRACOLoader();
draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);
const cache = new Map();

/* ---------- Päckchen-Modell (eigene Datei) ---------- */
const PACK_FILE = 'paeckchen.glb';   // Datei in public/models/
const PACK_SIZE = 2.2;               // Größe im Bild, bei Bedarf anpassen
let flashMats = [boxMat], packDone; const packReady = new Promise((f) => { packDone = f; });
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
  packDone();
}, (e) => { if (e.total) window.__boot?.(68 + 18 * Math.min(1, e.loaded / e.total)); }, () => { console.warn('Päckchen-Modell nicht gefunden, nutze den Würfel.'); packDone(); });

/* Kleine Bilder der Objekte für das Buch, einmal gezeichnet und gemerkt. Eins nach dem anderen, damit das Blättern flüssig bleibt */
const shots = new Map(); let shotLine = Promise.resolve();
function picture(file) {
  if (shots.has(file)) return shots.get(file);
  const p = shotLine = shotLine.then(() => loadModel(ITEMS.find((i) => i.file === file))).then((model) => {
    if (model.userData.missing) { shots.delete(file); return ''; }
    const N = 144, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 20), rt = new THREE.WebGLRenderTarget(N, N, { colorSpace: THREE.SRGBColorSpace }), clear = new THREE.Color(), px = new Uint8Array(N * N * 4), obj = model.clone(true);
    obj.rotation.y = -0.5; obj.scale.setScalar(1); obj.position.set(0, 0, 0); cam.position.set(0, 0.35, 4.1); cam.lookAt(0, 0, 0); sc.add(obj, new THREE.HemisphereLight(0xffffff, 0x8a7090, 3)); const sun = new THREE.DirectionalLight(0xfff0dd, 2.6); sun.position.set(2, 3, 4); sc.add(sun);
    const old = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(); renderer.getClearColor(clear); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); renderer.setRenderTarget(old); renderer.setClearColor(clear, alpha); rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g.putImageData(im, 0, 0); return c.toDataURL();
  });
  shots.set(file, p); return p;
}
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
      if (item.tilt) wrap.rotation.set(item.tilt, 0, item.tilt * 0.5);
      const outer = new THREE.Group(); outer.add(wrap);
      resolve(outer);
    }, undefined, (err) => {
      console.warn('Konnte nicht laden:', item.file, err);
      cache.delete(item.file); const p = placeholder(item); p.userData.missing = true; resolve(p);          // nicht merken, beim nächsten Mal wird es neu versucht
    });
  });
  cache.set(item.file, p);
  return p;
}

await Promise.race([packReady, new Promise((f) => setTimeout(f, 9000))]);             // nie länger als neun Sekunden auf das Modell warten
await bootStep(88, 'Waking the keepers');
/* ---------- Spiel: Bühne in 3D (src/klicker/) ---------- */
const buehne = buildStage({ church: church.scene, crypt: crypt.scene, front: scene, shared: church.shared });
const target = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8)); target.visible = false; holder.add(target);   // Trefferfläche des Päckchens
const doors = buildDoors(church.scene, (r) => ({ open: r < G.openRooms(), known: r <= G.S.rooms || G.peek, ready: r === G.S.rooms && G.S.signals >= G.doorPrice() }), church.shared);   // Türen in alle Räume
const altar = buildAltar(church.scene);     // Hand mit Auge ganz hinten
let nave = 0, naveTo = 0;                   // Station im Gang der Kirche: 0 = Päckchen, umgedreht das große Tor, dann die Türpaare, zuletzt Maria
/* Gehen und Umdrehen nur mit Wischen, in der Kirche und in der Krypta gleich: nach unten ziehen geht in Blickrichtung, nach oben rückwärts,
   Umdrehen kann man sich nur beim Päckchen, dort steht hinter einem das große Tor. yaw = Blickwinkel, 0 = nach vorn, PI = umgedreht */
const WALK = { px: 0.008, flick: 22, turn: 0.2, touch: 0.016, fling: 1.8, far: 5 };              // Stationen je Bildpunkt, kürzester Wisch für eine Station, Anteil der Drehung, ab dem sie zu Ende läuft. In der Krypta mit dem Finger: Stationen je Bildpunkt, Schwung beim Loslassen (Stationen je Bildpunkt und Millisekunde), höchstens so viele
let yaw = 0, yawTo = 0, settle = null, reading = false, lastWalk = -99;      // settle = weicher Übergang nach der Treppe, reading = über das Buch gebeugt
const facing = () => (Math.abs(Math.round(yawTo / Math.PI)) % 2 ? -1 : 1), turned = () => (1 - Math.cos(yaw)) / 2;
const faceFront = () => { yawTo = Math.round(yawTo / (2 * Math.PI)) * 2 * Math.PI; }, canTurn = () => mode === 'idle' && Math.round(naveTo) <= 0 && laneTo === 0, turnRound = (d = 1) => { if (!canTurn()) return; yawTo = (Math.round(yawTo / Math.PI) + d) * Math.PI; lastWalk = clock.elapsedTime; };
const span = () => (mode === 'crypt' ? [-crypt.STAIRS, LAST] : [0, doors.LAST]);
/** Geht um d Stationen weiter, gemessen in Gangrichtung. raw = frei, sonst auf die nächste Station. Auf der Treppe bleibt man stehen, wo man ist */
function walk(d, raw = false) {
  if (facing() < 0 || laneTo !== 0) return;  // vor dem Tor, beim Päckchen und bei den Quests geht es nicht weiter, erst wieder umdrehen
  const [lo, hi] = span(), down = mode === 'crypt', from = down ? aisleTo : naveTo, over = raw ? 0.15 : 0; let to = THREE.MathUtils.clamp(from + d, lo - (down ? 0 : over), hi + over);
  if (!raw && !(down && to < -0.3)) to = THREE.MathUtils.clamp(Math.round(to), lo, hi); if (down) aisleTo = to; else naveTo = to; lastWalk = clock.elapsedTime;
}
let atHome = null;                          // was passieren soll, sobald man wieder beim Päckchen steht
/** Läuft erst zum Päckchen zurück, wenn man weiter hinten steht oder sich umgedreht hat. true = wird gleich nachgeholt */
function walkHome(then, to = 0) { if (Math.abs(nave) < 0.06 && facing() > 0 && Math.abs(yaw - yawTo) < 0.1 && laneTo === to && Math.abs(lane - to) < 0.03 && (!to || nearK > 0.97)) return false; naveTo = 0; faceFront(); laneTo = to; sideNear = to ? 1 : 0; atHome = then; return true; }
let dive = null;                            // Kamera fliegt beim Anklicken auf eine Tür zu: { r, k }
const homeQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(buehne.HOME.pos, buehne.HOME.look, new THREE.Vector3(0, 1, 0)));
const PLAY = ['idle', 'crypt', 'room'];     // in diesen Zuständen sieht man die Spiel-Oberfläche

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
let mode = 'idle';      // idle (Kirche, hier wird geklickt) | tapping | opening | reveal | travel | crypt | closeup | room (Räume hinter der Krypta)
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
  snd('reveal', Object.keys(RARITIES).indexOf(item.rarity));
  const col = new THREE.Color(RARITIES[item.rarity].color);
  ring.material.color.copy(col);
  ring.visible = true; ringT = clock.elapsedTime;
  rayMat.color.copy(col).lerp(new THREE.Color(0xffffff), 0.35);
  rays.visible = true; raysT = clock.elapsedTime;
  flashLevel = 1.4;   // über 1 = kurz voll weiß halten
  setLightLevel(0.12);   // Objekt startet im Halbdunkel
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
  controls.enabled = true;               // Kamera kreist um das Objekt, mit dem Finger auch von Hand (wie früher)
  controls.target.set(0, 0, 0);
  camera.position.set(0, 0.3, 5.2);
  controls.update();
}
function clearObject() {
  setLightLevel(1);
  if (shown) { scene.remove(shown); shown = null; }
  glow.intensity = 0;
  controls.enabled = false;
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
  flashLevel = 0.3 + 0.12 * stage; snd('stage', stage);
  startBurst(r.color, 220 + 160 * stage, 0.035, 1.1 + 0.25 * stage, 1.3);
  if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
}

async function startTapping() {
  if (mode !== 'idle' || moving || walkHome(startTapping, -1)) return;
  nave = naveTo = 0; yaw = yawTo = 0; buehne.reset(); game.closeMenu();
  let item = pendingFile && ITEMS.find((i) => i.file === pendingFile);
  if (!item) {                              // neues Päckchen auswürfeln
    ({ item, luck } = draw(ITEMS, RARITIES, owned, luck));
    store.set('luck', luck);
    pendingFile = item.file;
    store.set('pending', pendingFile);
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

let gift = null;                            // was das tägliche Päckchen im Spiel bewirkt
function beginOpening() {                   // letzter Tipp: jetzt geht es auf
  gift = G.foundObject(pendingItem.file);
  owned.add(pendingItem.file);
  store.set('owned', [...owned]);
  pendingFile = null;
  store.set('pending', null);
  if (isFull(packs) || !G.useBox()) { take(packs, Date.now()); store.set('packs', packs); }       // erst den vollen Stapel, damit die Uhr läuft, dann Päckchen von Bossen
  camera.position.x = 0; camera.position.y = 0.3;
  mode = 'opening';
  t0 = clock.elapsedTime;
  setButton('Opening …', 'tipp', 1); snd('rise');
}

canvas.addEventListener('pointerdown', () => {
  if (mode !== 'tapping') return;
  if (performance.now() < holdUntil) return;   // neue Stufe kurz wirken lassen, auch wenn jemand sehr schnell tippt
  tapCount++; stageTaps++;
  punch = 1; snd('tap', Math.min(1, tapCount / 24), { stage, n: stageTaps });
  tapTilt = (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.15);
  if (navigator.vibrate) navigator.vibrate(25);
  if (stageTaps >= plan[stage].taps) {      // Stufe geschafft: hochspringen oder öffnen
    if (stage === plan.length - 1) { beginOpening(); return; }
    stage++; stageTaps = 0; punch = 1.5; holdUntil = performance.now() + 380;
    showStage(true);
    setButton(RARITIES[stageRarity()].label + '!', 'tipp', 0);
    return;
  }
  setButton('Tap the package!', 'tipp', 1 - Math.pow(0.8, stageTaps));   // verrät nicht, wie viele Tipps noch fehlen
  startBurst(RARITIES[stageRarity()].color, 40 + tapCount * 7, 0.03, 0.8, 0.9);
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
  $('subtitle').textContent = gift?.isNew === false ? 'A double. Use it in the book in the crypt.' : 'Bonus: ' + bonusText(OBJECTS.find((o) => o.file === item.file));
  $('subtitle').classList.remove('hidden');
  stretchFrame(skinOf(RARITIES[item.rarity]));
}

function backToIdle() {
  clearObject();
  pack.visible = true; pack.scale.setScalar(1);
  $('result').style.display = 'none';
  $('logo').classList.remove('hidden');
  $('title').classList.add('hidden');
  $('subtitle').textContent = 'Up to two packages wait for you here';
  $('subtitle').classList.remove('hidden');
  mode = 'idle';
  target.visible = false;
  game.renderAll();
  updateButton();
  stretchFrame(SKIN.church);
}

const clockText = (ms) => { const s = Math.ceil(ms / 1000); return [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };
function updateButton() {
  if (refill(packs, Date.now())) { store.set('packs', packs); if (!booting && !G.fight && ['idle', 'room', 'crypt'].includes(mode)) { snd('drop'); toast(isFull(packs) ? `${packs.have} packages wait at the entrance.` : 'A package waits at the entrance.'); } }
  if (mode !== 'idle') return;
  const left = leftOf(packs, Date.now()), all = packs.have + G.S.boxes;
  const b = $('openBtn');
  if (all) { b.disabled = false; setButton(`Open package<small>${G.S.boxes ? `${all} waiting` : `${packs.have} / ${PACKAGES.stack}`} · ${isFull(packs) ? 'full' : `next ${clockText(left)}`}</small>`); }
  else {
    b.disabled = true;
    setButton(`Next in <time>${clockText(left)}</time>`, 'wait', 1 - left / waitOf(packs));
  }
}
setInterval(updateButton, 1000);

$('openBtn').addEventListener('click', () => {
  if (mode === 'reveal') { backToIdle(); game.tellDouble(); }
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
const LAST = crypt.pairs - 1, DESK = LAST + 1;               // hinter dem letzten Objektpaar steht das Pult, an dem man die Objekte verwaltet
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
let line = Promise.resolve();
const asked = new Map();                    // Podest -> Zustand (gefunden?), für den schon geladen wird
function loadNear() {
  const at = Math.round(aisleTo);
  crypt.slots.forEach((slot) => {
    const has = owned.has(slot.item.file), d = slot.pair - at;
    if (d < -2 || d > (TOUCH ? 2 : 4) || asked.get(slot) === has) return;
    asked.set(slot, has);
    const go = () => loadModel(slot.item).then((model) => { if (asked.get(slot) !== has) return; crypt.fill(slot, has, model); if (model.userData.missing) setTimeout(() => { asked.delete(slot); if (mode === 'crypt') loadNear(); }, 4000); });      // Server kurz weg: gleich noch einmal laden
    if (TOUCH) line = line.then(go); else go();          // am Handy eins nach dem anderen, sonst stockt die Fahrt
  });
}

function startTravel(dir) {
  travel = { dir, t: 0, dur: calm.matches ? 0.01 : dir > 0 ? DOWN + aisleTo * 0.2 : UP + Math.min(aisle, 8) * 0.35, pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov,
    path: crypt.path(crypt.pose(dir > 0 ? aisleTo : aisle, camera.aspect).pos) };
  mode = 'travel';
}
function goCrypt() {
  if ((mode !== 'idle' && mode !== 'reveal') || moving || (mode === 'idle' && walkHome(goCrypt))) return;
  nave = naveTo = 0; yaw = yawTo = 0; laneTo = 0;
  // nach einem Fund geht es direkt zu dessen Podest
  const fresh = mode === 'reveal' && current ? crypt.slots.find((o) => o.item === current.item) : null;
  aisle = aisleTo = fresh ? fresh.pair : 0; if (mode === 'reveal') after = () => game.tellDouble();
  controls.enabled = false;
  flashLevel = 0;
  hatchTo = 1;
  G.enterRoom(1); buehne.reset(); game.renderAll();
  refreshCrypt();
  show('top', false); show('bottom', false);
  stretchFrame(SKIN.church);
  startTravel(1);
}
function enterCrypt() {                     // unten angekommen
  travel = null; mode = 'crypt';
  buehne.enter(1);
  if (shown) { scene.remove(shown); shown = null; }
  glow.intensity = 0;
  pack.visible = false;
  show('crypt', true); show('tags', true);
  stretchFrame(SKIN.crypt);
  animateProgress(progressPct());
  arrived();
}
/** Zu Fuß oben angekommen: ohne Schnitt weiter in der Kirche, der Blick bleibt, wie er ist */
function climbedOut() {
  aisle = aisleTo = 0; nave = naveTo = 0; settle = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov, t: 0 };
  G.enterRoom(0); show('crypt', false); show('tags', false); document.body.classList.remove('atDesk'); arriveAbove();
}
/** Von selbst hinauf, nur noch für den Autopiloten und die Escape-Taste */
function leaveCrypt() {
  if (mode !== 'crypt') return;
  closeBook(); yaw = yawTo = 0; aisle = aisleTo = Math.max(0, aisle);
  G.enterRoom(0); game.renderAll();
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
  buehne.enter(0);
  arrived();
}

/* ---------- Raumwechsel ---------- */
let moving = false, after = null;           // after = was nach der Ankunft passieren soll
function arrived() { const f = after; after = null; f?.(); }
/** Zwischen Kirche und Krypta fährt die Kamera über die Treppe, zu allen anderen Räumen wird übergeblendet */
function goRoom(r, then) {
  if (booting || moving || !PLAY.includes(mode) || r >= G.openRooms()) return;
  if (mode === 'crypt') closeBook();
  const from = G.room;
  if (r === from) { then?.(); return; }
  after = then;
  if (from + r === 1) { if (r) goCrypt(); else leaveCrypt(); return; }
  moving = true; game.door(); G.enterRoom(r); if (mode === 'idle') { dive = { r, k: 0 }; document.body.classList.add('entering'); } if (r > 1) store.set('lastRoom', r);
  if (r > 1) { loadRoom(r); return; }
  if (r === 0 && from > 1) { loadHome(from); return; }
  setLetters($('blendeText'), ROOMS[r].n.replace(' ', '\n'), 'room' + ROOMS[r].look, { max: Math.min(620, innerWidth * 0.82), maxH: ROOMS[r].n.includes(' ') ? 210 : 110, tall: 0.24 });
  $('blende').classList.add('on');
  setTimeout(() => {
    ['top', 'bottom', 'crypt', 'tags'].forEach((id) => show(id, false));
    travel = null; dive = null; pack.visible = false;
    hatch = hatchTo = r === 1 ? 1 : 0;
    if (r === 1) {
      aisle = aisleTo = 0; refreshCrypt(); enterCrypt();
      const p = crypt.pose(0, camera.aspect); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); setFov(p.fov);
    }
    game.renderAll();
    setTimeout(() => { $('blende').classList.remove('on'); moving = false; }, 420);
  }, 270);
}

/** Ladebildschirm mit dem Wächter (src/klicker/laden.js): baut den Raum in Schritten, die Prozentzahl folgt ihnen */
let entered = null;
async function loadRoom(r) {
  const breathe = () => new Promise((f) => setTimeout(f, 45)), R = ROOMS[r];
  setLetters($('ladeName'), R.n, 'room' + ROOMS[r].look, innerWidth > 900 ? { max: 520, maxH: 92, tall: 0.12 } : { max: 330, maxH: 58, tall: 0.1 }); $('ladeText').textContent = R.ask ? `“${R.ask}”` : '“Come in. The first room is free.”'; $('ladeRegel').textContent = R.rule || '';
  $('laden').style.setProperty('--r', R.color); $('blende').classList.add('on'); $('blendeText').replaceChildren(); await new Promise((f) => setTimeout(f, 250));
  ['top', 'bottom', 'crypt', 'tags'].forEach((id) => show(id, false)); travel = null; dive = null; pack.visible = false; hatch = hatchTo = 0; glow.intensity = 0;
  loader3d.start(r); mode = 'loading'; $('laden').classList.add('on'); $('blende').classList.remove('on'); stretchFrame(skinOf(R));
  const arrive = new Promise((f) => { entered = f; });
  loader3d.goal = 0.16; await breathe(); buehne.prepare(r);                                  // Raum und Maschinen bauen
  loader3d.goal = 0.55; await breathe(); loader3d.photo(buehne.photo(renderer, r));           // einmal zeichnen: danach ruckelt nichts mehr
  loader3d.goal = 0.88; await breathe(); game.renderAll(true); loader3d.goal = 1;
  await arrive; $('laden').classList.remove('on'); $('blende').classList.add('flash', 'on');
  document.body.classList.remove('entering'); buehne.enter(r); mode = 'room'; arrived(); game.renderAll(); setTimeout(() => { $('blende').classList.remove('on'); moving = false; setTimeout(() => $('blende').classList.remove('flash'), 300); }, 60);
}

/** Rückweg: derselbe Bildschirm von innen. Der Wächter winkt, die Tür geht auf, dahinter liegt die Kirche */
async function loadHome(from) {
  const wait = (ms) => new Promise((f) => setTimeout(f, ms)), R = ROOMS[from];
  setLetters($('ladeName'), 'Church', 'room0', innerWidth > 900 ? { max: 520, maxH: 92, tall: 0.12 } : { max: 330, maxH: 58, tall: 0.1 }); $('ladeText').textContent = `“${BYE[from]}”`;
  $('ladeRegel').textContent = G.roomSps(from) > 0 ? `The machines in here keep sending ${G.fmt(G.roomSps(from), 1)} signals per second.` : ''; $('laden').style.setProperty('--r', R.color);
  $('blende').classList.add('on'); $('blendeText').replaceChildren(); await wait(250);
  travel = null; dive = null; pack.visible = false; hatch = hatchTo = 0; glow.intensity = 0; loader3d.start(from, true); loader3d.photo(churchShot); mode = 'loading'; loader3d.goal = 1;
  $('laden').classList.add('on'); $('blende').classList.remove('on'); stretchFrame(skinOf(R));
  await new Promise((f) => { entered = f; });
  $('laden').classList.remove('on'); $('blende').classList.add('flash', 'on'); nave = naveTo = doors.pairOf(from) + 1; yaw = yawTo = 0; show('top', true); show('bottom', true); backToIdle(); packT = clock.elapsedTime; buehne.enter(0); arrived(); game.renderAll();
  setTimeout(() => { $('blende').classList.remove('on'); moving = false; setTimeout(() => $('blende').classList.remove('flash'), 300); }, 60);
}

/* ---------- Neustart bei Maria, und das Ende auf dem Ladebildschirm (performRite in laden.js) ---------- */
const pauseFor = (ms) => new Promise((f) => setTimeout(f, ms));
/** Blendet aus der laufenden Ansicht in den Ladebildschirm über */
async function stageRite(title, style) {
  moving = true; buehne.reset(); $('blende').classList.add('on'); $('blendeText').replaceChildren(); await pauseFor(260);
  if (closeup) { closeup = null; game.view(null); show('viewer', false); }
  ['top', 'bottom', 'crypt', 'tags'].forEach((id) => show(id, false)); travel = null; dive = null; pack.visible = false; hatch = hatchTo = 0; glow.intensity = 0; G.enterRoom(0);
  setLetters($('ladeName'), title, style, innerWidth > 900 ? { max: 520, maxH: 92, tall: 0.12 } : { max: 330, maxH: 58, tall: 0.1 }); $('ladeRegel').textContent = ''; $('ladeText').textContent = '';
  loader3d.perform(); loader3d.photo(churchShot); mode = 'loading'; document.body.classList.add('outside'); $('laden').style.setProperty('--r', '#ffb38a'); $('laden').style.setProperty('--p', '0%'); $('ladeZahl').textContent = ''; $('laden').classList.add('on'); $('blende').classList.remove('on'); stretchFrame(SKIN.church);
}
/** Zurück in die Kirche, vor das Päckchen */
function endRite(then) {
  $('laden').classList.remove('on'); document.body.classList.remove('outside'); $('blende').classList.add('flash', 'on'); nave = naveTo = 0; yaw = yawTo = 0; show('top', true); show('bottom', true); backToIdle(); packT = clock.elapsedTime; buehne.enter(0); game.renderAll(true);
  setTimeout(() => { $('blende').classList.remove('on'); moving = false; then?.(); setTimeout(() => $('blende').classList.remove('flash'), 300); }, 60);
}
/* Wiederbelebung: Sie spielt beim Seher am Altar (src/klicker/ritus.js). Solange sind alle Knöpfe weg */
const RITE_TEXT = ['The church sinks into the deep.', 'The Seer gathers every signal.', 'From the deep, everything is born again.'];
async function rebootRite(g, then, prize = '') {
  const until = async (ok, tries = 400) => { while (!ok() && tries-- > 0) await pauseFor(50); };
  if (mode === 'room' || mode === 'crypt') { goRoom(0); await until(() => mode === 'idle' && !moving); }               // der Autopilot startet auch aus einem Raum
  await until(() => mode === 'idle' && !moving); moving = true; faceFront(); document.body.classList.add('rite'); naveTo = doors.LAST; await until(() => Math.abs(naveTo - nave) < 0.05, 160);
  setLetters($('riteName'), 'Rebirth', 'rebirth', innerWidth > 900 ? { max: 520, maxH: 92, tall: 0.12 } : { max: 310, maxH: 58, tall: 0.1 });
  const cue = [[0, 0, 'rise'], [2.2, 1, 'stage'], [RITE.pop - 0.03, -1, 'drop'], [RITE.pop + 0.1, 2, 'reboot'], [RITE.pop + 2.2, 3, 'reveal']]; let n = 0;
  const watch = setInterval(() => { const T = altar.rite.t; $('ritus').dataset.phase = T < 2.2 ? 'sink' : T < RITE.pop ? 'gather' : 'burst'; $('riteName').style.setProperty('--glow', Math.min(1.5, altar.rite.flare).toFixed(2)); /* die Schrift atmet mit dem Herzschlag des Käfigs */ while (altar.rite.on && n < cue.length && T >= cue[n][0]) { const [, line, sound] = cue[n++]; if (line >= 0) { $('riteText').textContent = RITE_TEXT[line] || prize; $('riteText').classList.toggle('big', line === 3); $('ritus').classList.add('on'); } else flashLevel = calm.matches ? 0 : 0.75; snd(sound, 2); } }, 40);
  altar.rite.high = camera.aspect > 1 ? 0.08 : 0.42; snd('hand'); await altar.rite.play(g); clearInterval(watch); $('ritus').classList.remove('on'); delete $('ritus').dataset.phase; document.body.classList.remove('rite'); moving = false; then?.();
}
/** Das große Tor geht auf: hinaus ins Freie, dann die letzte Seite */
async function leaveRite() {
  snd('unlock'); await stageRite('Outside', 'head'); snd('reveal', 3);
  for (const line of OUTSIDE) { $('ladeText').textContent = line; $('ladeText').style.animation = 'none'; void $('ladeText').offsetWidth; $('ladeText').style.animation = ''; await pauseFor(calm.matches ? 2200 : 3600); snd('touch', 0, { high: Math.random(), side: 0 }); }
  game.theEnd(() => { snd('door'); loader3d.finish(); }); await new Promise((f) => { entered = f; }); endRite();
}
addEventListener('pointerdown', () => altar.rite.hurry());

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
  game.view(slot.item);
  show('crypt', false); show('tags', false); show('viewer', true);
  stretchFrame(skinOf(RARITIES[slot.item.rarity]));
  if (byKey) $('vBack').focus({ preventScroll: true });
}
function leaveCloseup(byKey = false) {
  if (mode !== 'closeup') return;
  const el = tags[closeup.index];
  closeup = null; game.view(null);
  mode = 'crypt';
  show('viewer', false); show('crypt', true); show('tags', true);
  stretchFrame(SKIN.crypt);
  if (byKey) el.focus({ preventScroll: true });
}

$('collBtn').addEventListener('click', goCrypt);
// Play geht nur vor die Tür des zuletzt besuchten Raums, hinein geht man selbst
$('playBtn').addEventListener('click', () => { if (mode !== 'idle' || moving) return; faceFront(); naveTo = doors.pairOf(THREE.MathUtils.clamp(store.get('lastRoom', 2) | 0, 2, G.S.rooms - 1)) + 1; });
$('relicBtn').addEventListener('click', () => game.openMenu('relics')); $('objBtn').addEventListener('click', openBook);
// Beim letzten Objektpaar führt der nächste Wisch nach vorn direkt ins Buch, das Pult ist keine eigene Station
const atLast = (from) => mode === 'crypt' && !reading && facing() > 0 && Math.round(from) >= LAST;
// Das Buch: Die Seiten liegen schon beim Hingehen auf dem Buch auf dem Pult (placeBook). Zum Lesen beugt sich die Kamera darüber und behält es dabei im Blick, leanU = 0 am Pult, 1 über den Seiten
let leanU = 0;
function openBook() { if (mode !== 'crypt' || reading) return; reading = true; drag = null; aisleTo = DESK; faceFront(); document.body.classList.add('reading'); }
function closeBook() { if (!reading) return; reading = false; aisleTo = LAST; document.body.classList.remove('reading'); game.book.close(); }
const bookSpread = () => innerWidth > 720, bookFill = () => (innerHeight < 560 ? 0.76 : 1 - 150 / innerHeight), bookZoom = () => (innerHeight < 560 ? 1.5 : 1);      // Handy quer: Seiten größer gesetzt und verkleinert gezeigt, sonst passt keine Karte darauf
function placeBook() {
  if (mode !== 'crypt' || aisle < DESK - 3 || turned() > 0.4) { game.book.hide(); return; }
  const quad = crypt.pageQuad().map((p) => p.project(camera)).map((p) => [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]), [w, h] = crypt.pageSize(camera.aspect, bookSpread(), bookFill()).map((x) => x * innerHeight * bookZoom());
  $('book').style.opacity = Math.min(1, aisle - DESK + 3).toFixed(2); game.book.place(w, h, quad, bookSpread());
}
$('vBack').addEventListener('click', (ev) => leaveCloseup(ev.detail === 0));
$('resetTimer').addEventListener('click', () => {
  if (!isFull(packs)) { packs.from = Date.now() - waitOf(packs); updateButton(); }        // das nächste kommt sofort
});
addEventListener('keydown', (ev) => {
  if (((mode === 'idle' && !moving) || (mode === 'crypt' && !reading)) && !game.modalOpen() && !/TEXTAREA/.test(ev.target.tagName)) {
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); if (mode === 'idle' && laneTo && facing() > 0) sideNear = ev.key === 'ArrowUp' ? 1 : 0; else if (ev.key === 'ArrowUp' && atLast(aisleTo)) openBook(); else walk((ev.key === 'ArrowUp' ? 1 : -1) * facing()); } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { const d = ev.key === 'ArrowRight' ? 1 : -1; if (sideways()) ringStep(d); }
    else if (ev.key === 'Escape' && mode === 'crypt') leaveCrypt();
  } else if (mode === 'closeup' && ev.key === 'Escape') leaveCloseup(true);
});

// Wischen und Scrollen bewegen durch den Gang, in der Nahaufnahme dreht Ziehen das Objekt
let drag = null, wheelTimer = null, wheelTurn = -9, wheelAt = -999, wheelFrom = 0, wheelSum = 0;
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
/* Rundgang am Startplatz. Mit dem Finger nach rechts: Start, Quests, Tor, Päckchen und wieder Start, nach links andersherum.
   Zwischen Start, Quests und Päckchen dreht sich die Kirche (lane), zum Tor dreht man sich selbst um (yaw), beides zusammen ergibt eine Drehung */
const sideways = () => mode === 'idle' && Math.round(naveTo) <= 0;
/** Wohin ein Wisch führt: from = { lane, yaw } beim Aufsetzen, p = Weg des Fingers von -1 bis 1 */
function ringPose(from, p) {
  if (Math.abs(Math.round(from.yaw / Math.PI)) % 2) return { lane: -p, yaw: from.yaw + p * Math.PI };                       // am Tor: rechts zum Päckchen, links zu den Quests
  if (from.lane * p > 0) return { lane: from.lane * (1 - Math.abs(p)), yaw: from.yaw + p * Math.PI };                       // von den Quests weiter nach rechts oder vom Päckchen nach links: zum Tor
  return { lane: THREE.MathUtils.clamp(from.lane + p, -1, 1), yaw: from.yaw };
}
function ringStep(d) { sideNear = 0; const to = ringPose({ lane: laneTo, yaw: yawTo }, d); laneTo = Math.round(to.lane); yawTo = Math.round(to.yaw / Math.PI) * Math.PI; lastWalk = clock.elapsedTime; }
function aimAt(ev) { mouse.set((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2); ray.setFromCamera(mouse, camera); return ray; }
canvas.addEventListener('pointerdown', (ev) => {
  if ((mode !== 'crypt' && mode !== 'closeup' && mode !== 'idle') || moving || reading || drag) return;
  drag = { x: ev.clientX, y: ev.clientY, moved: 0, x0: ev.clientX, y0: ev.clientY, axis: '', from: mode === 'crypt' ? aisleTo : naveTo, yaw: yawTo, t: ev.timeStamp, v: 0, side: sideways(), lane: laneTo };
  canvas.setPointerCapture(ev.pointerId);
});
// Berührung irgendwo im Bild klingt, außer beim Wischen und beim Öffnen des Päckchens, die haben eigene Klänge
canvas.addEventListener('pointerup', (ev) => { if (!moving && ['idle', 'crypt', 'closeup', 'reveal'].includes(mode) && !(drag?.moved > 12)) snd('touch', 0, { high: 1 - ev.clientY / innerHeight, side: (ev.clientX / innerWidth) * 2 - 1 }); });
/** Ein schneller Wisch zurück endet beim ersten Objektpaar. Die Treppe hinauf geht es erst mit dem nächsten */
const stayDown = (from) => { if (Math.round(from) >= 1) aisleTo = Math.max(0, aisleTo); };
canvas.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  const ms = Math.max(1, ev.timeStamp - drag.t); drag.v += (dy / ms - drag.v) * Math.min(1, ms / 60); drag.t = ev.timeStamp;      // Tempo des Fingers, geglättet
  drag.x = ev.clientX; drag.y = ev.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (mode === 'crypt' || mode === 'idle') {
    if (moving) return; const ax = ev.clientX - drag.x0, ay = ev.clientY - drag.y0; if (!drag.axis && Math.hypot(ax, ay) > 9) drag.axis = Math.abs(ax) > Math.abs(ay) * 1.15 ? 'turn' : 'walk';
    if (drag.axis === 'walk' && ay > WALK.flick * 1.5 && atLast(drag.from)) { openBook(); return; }
    if (drag.axis === 'walk') walk(dy * (mode === 'crypt' && ev.pointerType === 'touch' ? WALK.touch : WALK.px) * facing(), true); if (mode === 'crypt' && ev.pointerType === 'touch') stayDown(drag.from); else if (drag.axis === 'turn' && drag.side) { const to = ringPose({ lane: drag.lane, yaw: drag.yaw }, THREE.MathUtils.clamp(ax / Math.min(innerWidth * 0.75, 620), -1, 1)); laneHold = to.lane; yawTo = to.yaw; lastWalk = clock.elapsedTime; }
    else if (drag.axis === 'turn' && canTurn()) { yawTo = drag.yaw + THREE.MathUtils.clamp(ax / Math.min(innerWidth * 0.75, 620), -1, 1) * Math.PI; lastWalk = clock.elapsedTime; }
  }
  else if (closeup) {
    closeup.pivot.rotation.y += dx * 0.011;
    closeup.pivot.rotation.x = THREE.MathUtils.clamp(closeup.pivot.rotation.x + dy * 0.008, -0.7, 0.7);
  }
});
const endDrag = (ev) => {
  if (!drag) return;
  const tap = drag.moved < 8 && ev.type === 'pointerup', was = drag;
  drag = null;
  if (mode === 'idle' || mode === 'crypt') {
    // Loslassen: Drehung zu Ende führen oder zurück, beim Gehen zur nächsten Station. Ein kurzer Wisch reicht für eine
    if (was.axis === 'turn' && was.side) { const p = THREE.MathUtils.clamp((ev.clientX - was.x0) / Math.min(innerWidth * 0.75, 620), -1, 1); laneHold = null; laneTo = was.lane; yawTo = was.yaw; if (Math.abs(p) > WALK.turn && ev.type === 'pointerup') ringStep(Math.sign(p)); }
    else if (was.axis === 'turn') { const k = (yawTo - was.yaw) / Math.PI; yawTo = was.yaw; if (Math.abs(k) > WALK.turn) turnRound(Math.sign(k)); }
    else if (was.axis === 'walk' && mode === 'idle' && laneTo && facing() > 0) { const dy = ev.clientY - was.y0; if (Math.abs(dy) > WALK.flick) sideNear = dy > 0 ? 1 : 0; }      // bei Quests und Päckchen: nach unten heran, nach oben zurück
    else if (was.axis === 'walk' && !moving) { if (mode === 'crypt' && ev.pointerType === 'touch' && ev.type === 'pointerup' && ev.timeStamp - was.t < 80 && aisleTo > -0.3) walk(THREE.MathUtils.clamp(was.v * WALK.fling, -WALK.far, WALK.far), true); if (mode === 'crypt' && ev.pointerType === 'touch') stayDown(was.from); const far = (ev.clientY - was.y0) * facing(), now = mode === 'crypt' ? aisleTo : naveTo; if (Math.abs(far) > WALK.flick && Math.round(now) === Math.round(was.from) && !(mode === 'crypt' && now < -0.3)) { if (mode === 'crypt') aisleTo = Math.round(was.from); else naveTo = Math.round(was.from); walk(Math.sign(far)); } else walk(0); }
  }
  if (mode === 'idle') {
    if (!tap || moving) return;
    aimAt(ev);
    if (facing() < 0) { game.askLeave(); return; }            // umgedreht beim Päckchen: vor dem großen Tor
    if (nave > doors.LAST - 0.4) { if (ray.intersectObject(altar.hit).length) game.askHand(); return; }
    if (nave < 0.3) { if (laneTo === -1 && !$('openBtn').disabled && ray.intersectObject(target).length) startTapping(); return; }      // Päckchen antippen öffnet es, wenn es bereit ist
    const hit = ray.intersectObjects(doors.hits)[0]; if (!hit) return;
    const r = doors.roomOf(hit.object), pair = doors.pairOf(r) + 1;
    if (Math.round(naveTo) !== pair) naveTo = pair; else document.querySelector(`.door[data-room="${r}"]`).click();   // weiter hinten: erst hingehen
    return;
  }
  if (mode !== 'crypt' || !tap) return;
  if (document.body.classList.contains('atDesk') && aimAt(ev).intersectObject(crypt.desk).length) { openBook(); return; }
  const hit = aimAt(ev).intersectObjects(crypt.slots.map((o) => o.hit))[0];
  if (hit) pickSlot(crypt.slots[hit.object.userData.index]);
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (ev) => {
  if ((mode !== 'idle' && mode !== 'crypt') || moving || reading) return;
  ev.preventDefault();
  if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) * 1.5) { if (sideways() && Math.abs(ev.deltaX) > 14 && clock.elapsedTime - wheelTurn > 0.7) { wheelTurn = clock.elapsedTime; ringStep(ev.deltaX < 0 ? 1 : -1); } else if (canTurn() && Math.abs(ev.deltaX) > 14 && clock.elapsedTime - wheelTurn > 1) { wheelTurn = clock.elapsedTime; turnRound(ev.deltaX > 0 ? -1 : 1); } return; }
  // Beim letzten Paar öffnet erst eine neue Scrollbewegung das Buch, nicht der Schwung, mit dem man dort angekommen ist
  if (ev.timeStamp - wheelAt > 160) { wheelFrom = mode === 'crypt' ? aisleTo : naveTo; wheelSum = 0; } wheelAt = ev.timeStamp; wheelSum -= ev.deltaY;
  if (mode === 'idle' && laneTo && facing() > 0) { if (Math.abs(wheelSum) > 40) sideNear = wheelSum > 0 ? 1 : 0; return; }
  if (wheelSum > 40 && atLast(wheelFrom)) { clearTimeout(wheelTimer); openBook(); return; }
  walk(-ev.deltaY * 0.0046 * facing(), true);                                                              // nach oben scrollen geht in Blickrichtung
  clearTimeout(wheelTimer); wheelTimer = setTimeout(() => walk(0), 160);
}, { passive: false });

const tagPos = new THREE.Vector3(), look = new THREE.Quaternion(), tilt = new THREE.Euler();
function placeTags() {
  if (!tagFloor) tagFloor = innerHeight - 112 - Math.max(...tags.map((e) => e.offsetHeight)) - 14;
  crypt.slots.forEach((slot, i) => {
    const el = tags[i], a = Math.max(0, 1 - Math.abs(aisle - slot.pair) * 2.2) * (reading ? 0 : 1);          // nur das Paar direkt vor der Kamera
    el.style.opacity = a.toFixed(2);
    el.style.visibility = a > 0.05 ? 'visible' : 'hidden';
    if (a <= 0.05) return;
    tagPos.copy(slot.tag).project(camera);
    const w = el.offsetWidth / 2 + 24;
    const x = THREE.MathUtils.clamp((tagPos.x + 1) / 2 * innerWidth, w, innerWidth - side - w);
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

/* ---------- Spiel: Klicken auf das Päckchen und die Ziele der Räume ---------- */
let blitz = false;                          // Strahlen beim Reboot
const spotOf = new THREE.Vector3(), shakeOff = new THREE.Vector3();
owned = new Set(owned);
const game = startGame({
  stage: buehne, goRoom, rite: rebootRite, leave: leaveRite,
  unlock(r, then) { moving = true; $('openBtn').style.pointerEvents = $('collBtn').style.pointerEvents = 'none'; doors.unlock(r, () => { moving = false; $('openBtn').style.pointerEvents = $('collBtn').style.pointerEvents = ''; then(); }); },
  playing: () => mode === 'room' && !moving,
  screen(p) { spotOf.copy(p).project(camera); return { x: (spotOf.x + 1) / 2 * innerWidth, y: (1 - spotOf.y) / 2 * innerHeight }; },
  altar: (files) => buehne.setAltar(files, (file) => loadModel(ITEMS.find((i) => i.file === file))),
  center() { if (mode === 'room') spotOf.set(0, -6.75, -11); else spotOf.set(0, 0, 0); spotOf.project(camera); return { x: (spotOf.x + 1) / 2 * innerWidth, y: (1 - spotOf.y) / 2 * innerHeight }; },
  knock(k) {                                 // Päckchen bekommt einen Stoß
    if (mode !== 'idle') return;
    punch = Math.max(punch, [0.3, 1, 1.5, 2.2][k]); tapTilt = (Math.random() < 0.5 ? -1 : 1) * (0.1 + Math.random() * 0.15);
    if (k === 3) { ring.material.color.set(0xffcf24); ring.visible = true; ringT = clock.elapsedTime; }
  },
  flash(k, color, big) { flashLevel = Math.max(flashLevel, calm.matches ? 0 : k); if (big && mode === 'idle') { rayMat.color.set(color); rays.visible = true; raysT = clock.elapsedTime; } },
  openObject(file) { closeBook(); const slot = crypt.slots.find((o) => o.item.file === file); goRoom(1, () => { aisleTo = slot.pair; refreshCrypt(); setTimeout(() => pickSlot(slot), 900); }); },
  collection: shareCollection,
  closeBook, picture,
  reset() { if (G.S.rooms <= buehne.room) location.reload(); else G.enterRoom(buehne.room); },
});
// Sammlung und Spiel teilen sich die gefundenen Objekte
function shareCollection() { owned = new Set(G.mergeCollection([...owned])); store.set('owned', [...owned]); }
// Objekte von einem anderen Gerät übernehmen: Adresse mit ?objects=kimboe,tyson öffnen. Es kommt nur dazu, was hier noch fehlt, alles andere bleibt
{ const list = (new URLSearchParams(location.search).get('objects') || '').split(',').map((f) => f + '.glb').filter((f) => ITEMS.some((i) => i.file === f));
  if (list.length) { list.forEach((f) => owned.add(f)); history.replaceState(null, '', location.pathname); } }
shareCollection(); G.save(); game.renderAll(true);
/* ---------- Autopilot: siehe src/klicker/autopilot.js, an und aus unter „Options“ ---------- */
const pilot = buildAutopilot({
  ready: () => mode === 'room' && !moving, idle: () => !booting && !moving && ['idle', 'crypt'].includes(mode), goRoom: (r) => goRoom(r),
  points: () => buehne.wherePoints(camera, innerWidth, innerHeight),
  tap: (x, y) => game.tapped(buehne.tap(x, y, false, camera, innerWidth, innerHeight), x, y),
  drop: () => buehne.atomOut, hand: () => buehne.crossOut, take: () => { const x = innerWidth / 2, y = innerHeight * 0.45; if (buehne.crossOut) game.takeCross(x, y); else game.takeAtom(x, y); },
  trial: () => $('trialBtn').click(), render: () => game.renderAll(), closeMenu: () => game.closeMenu(), say: (text) => game.say(text),
});
game.pilot = pilot;
G.on('object', (r) => { owned.add(r.file); store.set('owned', [...owned]); if (mode === 'crypt') refreshCrypt(); });
canvas.addEventListener('pointerdown', (ev) => {
  pilot.touched();
  if (mode !== 'room' || moving || game.modalOpen()) return;
  const hit = whatIs(ev);
  if (hit === 'cross') game.takeCross(ev.clientX, ev.clientY);
  else if (hit === 'atom') game.takeAtom(ev.clientX, ev.clientY);
  else game.tapped(buehne.tap(ev.clientX, ev.clientY, ev.pointerType === 'mouse', camera, innerWidth, innerHeight), ev.clientX, ev.clientY);      // Punkte antippen, nur das bringt Signale. Auch mit mehreren Fingern
});
/* Was im Raum über dem Bild liegt: Dahinter sollen keine Punkte auftauchen. true = bleibt länger stehen, dann weichen auch schon sichtbare Punkte aus */
const COVER = { '#counter, #homeBtn, #peekBtn, #trialBtn, #pilotStop, #meter, #trialBar, #buffs > *, #abilities > *, #combo, #tabs, #tabbody, #shopPanel, #coach, #roomTitle': true, '#toast, #cup': false };
const free = { camera, w: 0, h: 0, rects: [], at: -9 };
function freeView(t) {
  if (mode !== 'room') return null; if (t - free.at < 0.25 && free.w === innerWidth && free.h === innerHeight) return free;
  free.at = t; free.w = innerWidth; free.h = innerHeight; free.rects = [];
  for (const [list, stays] of Object.entries(COVER)) document.querySelectorAll(list).forEach((e) => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; const s = getComputedStyle(e); if (s.visibility !== 'hidden' && +s.opacity > 0.1) free.rects.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4, stays]); });
  free.rects.push(...buehne.signRects(camera, innerWidth, innerHeight)); return free;
}
const whatIs = (ev) => buehne.pick(aimAt(ev));
canvas.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') canvas.style.cursor = mode === 'room' || (mode === 'idle' && (nave < -0.6 || (nave < 0.3 ? !$('openBtn').disabled && aimAt(ev).intersectObject(target).length : aimAt(ev).intersectObjects(doors.hits).length))) ? 'pointer' : ''; });

/* ---------- Animationsschleife ---------- */
// Bilder für alle offenen Türen gleich beim Laden, damit hinter keiner Tür erst noch etwas auftaucht
while (doors.reveal(0, (r) => buehne.photo(renderer, r))) await bootStep(92, 'Opening the doors');
await bootStep(95, 'Tuning the room');
let mirrorAt = -9, cryptSeen = false;      // wo die Spiegel zuletzt gezeichnet wurden: nach einem Sprung kommen alle auf einmal dran
let lastNow = 0; const frameMs = (now) => { const d = lastNow ? now - lastNow : 16; lastNow = now; return d; };
let mirrorTurn = false;                     // am Handy Spiegel nur in jedem zweiten Bild
/** Sagt, wie man geht, wenn man eine Weile nichts tut. Nach den ersten Schritten erst später */
let hinted = '';
/** Quest-Buch: HTML-Seiten liegen perspektivisch genau auf dem Buch in Schwester Hespers Händen (wie das Buch in der Krypta) */
const QB = { w: 640, h: 441 }, qBook = $('questBook'), qPaper = qBook.querySelector('.paper'), qLeaves = qBook.querySelectorAll('.leaf'); let qbAt = -9;
qLeaves.forEach((l) => { l.style.width = QB.w / 2 + 'px'; l.style.height = QB.h + 'px'; });
function placeQuestBook(t) {
  const k = questSide.visible ? THREE.MathUtils.smoothstep(lane, 0.55, 0.95) : 0; qBook.classList.toggle('on', k > 0); qBook.classList.toggle('live', k > 0.98 && nearK > 0.9 && mode === 'idle'); if (!k) return;
  qBook.style.opacity = k.toFixed(2); camera.updateMatrixWorld(); questSide.updateMatrixWorld(true);
  confessor.corners().forEach((list, i) => { const quad = list.map((p) => { p.project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }); qLeaves[i].style.transform = `matrix3d(${quadMatrix(QB.w / 2, QB.h, quad).map((x) => +x.toFixed(8)).join()})`; });      // jede Seite einzeln, sie liegen schräg zueinander
  if (t - qbAt > 0.5) { qbAt = t; const p = game.questPages(); [p.l, p.r].forEach((html, i) => { if (qLeaves[i].dataset.html !== html) { qLeaves[i].dataset.html = html; qLeaves[i].innerHTML = html; } }); }
}
function walkHint(t) {
  const place = mode === 'crypt' ? 'crypt-' + document.body.dataset.crypt : mode === 'idle' ? document.body.dataset.place : '', free = place && !moving && !reading && !drag && !game.modalOpen() && !document.body.classList.contains('drawer') && !$('coach').classList.contains('on');
  const walkIt = TOUCH ? 'Swipe down to walk' : 'Scroll up to walk', back = TOUCH ? 'Swipe up to go back' : 'Scroll down to go back', turn = TOUCH ? 'Swipe left for the quests, right for the package' : 'Drag left for the quests, right for the package';
  const closer = TOUCH ? 'Swipe down to come closer' : 'Scroll up to come closer', away = TOUCH ? 'Swipe up to step back' : 'Scroll down to step back';
  const lanes = { home: walkIt + ' · ' + (TOUCH ? 'Swipe sideways for package and quests' : 'Drag sideways for package and quests'), pack: (sideNear ? away : closer) + ' · ' + (TOUCH ? 'Swipe right to go back, left to the gate' : 'Drag right to go back, left to the gate'), quests: (sideNear ? away : closer) + ' · ' + (TOUCH ? 'Swipe left to go back, right to the gate' : 'Drag left to go back, right to the gate') };
  const text = { package: lanes[document.body.dataset.lane] || walkIt, doors: walkIt, baba: back, gate: turn, 'crypt-entry': walkIt + ' · ' + back, 'crypt-aisle': walkIt, 'crypt-stairs': back, 'crypt-desk': (TOUCH ? 'Swipe down to open the book' : 'Scroll up to open the book') + ' · ' + back }[place] || '';
  const on = !!(free && text && t - lastWalk > (['crypt-entry', 'crypt-desk', 'gate'].includes(place) ? 1.6 : 5)), key = on ? text : ''; if (key === hinted) return; hinted = key; if (on) $('walkHint').textContent = text; $('walkHint').classList.toggle('on', on);
}
let topY = 0, topFor = '';
const naveTop = () => { const key = innerWidth + 'x' + innerHeight + document.body.dataset.nave; if (topFor !== key) { topFor = key; topY = innerHeight - (innerHeight > 560 ? 118 : 34); } return topY; };
let warmUp = 1, nearPair = -1, shownMode = '';
const TINTS = [0x7fc6f0, 0xa4cf2f, 0xff7a2a, 0xe571c4, 0x6a5ae0].map((c) => new THREE.Color(c));
const ease = (x) => 1 - Math.pow(1 - x, 3);
const back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };  // schwingt kurz über
renderer.setAnimationLoop((now) => {
  if (!pace(now, resize)) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (mode !== shownMode) { shownMode = mode; document.body.dataset.mode = mode; document.body.classList.toggle('play', PLAY.includes(mode)); }
  { const home = ['idle', 'tapping', 'opening', 'reveal'].includes(mode), aim = laneHold ?? laneTo; if (!home) laneTo = 0; if (!laneTo) sideNear = 0; nearK += ((laneTo && sideNear ? 1 : 0) - nearK) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4)); if (Math.abs(nearK - (laneTo && sideNear ? 1 : 0)) < 0.002) nearK = laneTo && sideNear ? 1 : 0; if (nave < 0.3 || !home) lane += (aim - lane) * (calm.matches ? 1 : 1 - Math.exp(-dt * (laneHold !== null ? 16 : 5))); if (Math.abs(aim - lane) < 0.001) lane = aim;
    spin(church.scene, -lane * LANE.turn); spin(scene, -(lane + 1) * LANE.turn); const gateView = turned() > 0.02;      // beim Tor stehen beide Seitenräume daneben, sonst verschwinden sie mitten im Drehen
    questSide.visible = mode === 'idle' && nave < 0.6 && (lane > 0.05 || gateView); mandala.g.visible = home && nave < 0.6 && (lane < -0.05 || (mode === 'idle' && gateView)); if (mandala.g.visible) mandala.update(t, mode !== 'idle'); if (questSide.visible) { questRoom.update(t); abyss.update(t); } hallPivot.visible = mode === 'idle' && nave < 2.5; if (hallPivot.visible) hall.update(t); if (questSide.visible) confessor.update(t, Math.max(0, lane));
    const ln = facing() < 0 ? 'gate' : ['pack', 'home', 'quests'][laneTo + 1]; if (document.body.dataset.lane !== ln) document.body.dataset.lane = ln; }
  { const want = mode === 'room' && innerWidth > 900 ? 356 : 0; if (side !== want) { side += (want - side) * (calm.matches ? 1 : Math.min(1, dt * 7)); if (Math.abs(side - want) < 0.5) side = want; shiftView(); } }
  game.frame(dt, mode === 'room' && !moving);
  buehne.showAltar(mode === 'room');
  { const gone = mode === 'idle' ? THREE.MathUtils.smoothstep(Math.max(Math.abs(nave), turned() * 1.6), 0.05, 0.6) : 0; holder.scale.setScalar(Math.max(0.001, 1 - gone)); holder.position.y = gone * 2.4; }   // geht man los, steigt das Päckchen auf und macht Platz
  pilot.update(dt, frameMs(now));
  walkHint(t);
  buehne.update(t, dt, camera.aspect);
  game.tapped(buehne.showPoints(mode === 'room' && !moving ? game.pointRules() : null, t, dt, freeView(t)));
  hatch = THREE.MathUtils.clamp(hatch + Math.sign(hatchTo - hatch) * Math.min(dt / 1.2, Math.abs(hatchTo - hatch)), 0, 1);
  church.setHatch(hatch * hatch * (3 - 2 * hatch));

  if (mode === 'idle' || mode === 'crypt') { yaw += (yawTo - yaw) * (calm.matches ? 1 : 1 - Math.exp(-dt * (drag ? 16 : 5))); if (Math.abs(yawTo - yaw) < 0.001) { yaw = yawTo; if (!drag && Math.abs(yaw) > 6.28) { const full = Math.trunc(yaw / (2 * Math.PI) + Math.sign(yaw) * 0.01) * 2 * Math.PI; yaw -= full; yawTo -= full; } } }
  if (mode === 'idle') {
    const pk = Math.min((t - packT) / 0.8, 1);
    punch = Math.max(0, punch - dt * 4.5);
    const sq = Math.sin(Math.min(punch, 1) * Math.PI) * 0.12 * Math.max(1, punch);             // beim Klicken kurz zusammendrücken und zurückfedern
    pack.scale.setScalar(pk < 1 ? Math.max(0.001, back(pk)) : 1);
    if (pk >= 1) pack.scale.set(1 + sq, 1 - sq * 0.7, 1 + sq);
    pack.rotation.y += dt * (0.6 + punch * 6);
    pack.rotation.z = tapTilt * Math.min(punch, 1);
    pack.position.set(0, Math.sin(t * 1.6) * 0.12, 0);
    const go = calm.matches ? 1 : 1 - Math.exp(-dt * 3.6); nave += (naveTo - nave) * go; if (Math.abs(naveTo - nave) < 0.002) nave = naveTo;
    const at = doors.pose(nave, camera.aspect), k = turned(); let pitch = 2 * Math.atan2(at.quat.x, at.quat.w);
    if (k > 0.0005) { const { lerp } = THREE.MathUtils, g = doors.pose(-1, camera.aspect); at.pos.lerp(g.pos, k); at.fov = lerp(at.fov, g.fov, k); pitch = lerp(pitch, -0.06, k); }      // umgedreht steht man beim Päckchen weiter hinten, damit das Tor ins Bild passt
    if (lane > 0) at.fov = THREE.MathUtils.lerp(at.fov, questFov(camera.aspect), THREE.MathUtils.smoothstep(lane, 0, 1));
    { const far = THREE.MathUtils.smoothstep(Math.abs(lane), 0, 1) * (1 - nearK); if (far > 0) { at.pos.z += far * (camera.aspect < 1 ? 3 : 2.4); at.fov = THREE.MathUtils.lerp(at.fov, camera.aspect < 1 ? 60 : 50, far); } }      // weiter weg wie am Tor
    camera.position.copy(at.pos); camera.position.x += Math.sin(t * 0.25) * 0.1; camera.position.y += Math.sin(t * 0.2) * 0.05; camera.quaternion.setFromEuler(tilt.set(pitch, yaw, 0, 'YXZ'));
    if (settle) { settle.t += dt / 1.1; const q = THREE.MathUtils.smoothstep(settle.t, 0, 1), p = settle; camera.position.lerpVectors(p.pos, camera.position.clone(), q); camera.quaternion.slerpQuaternions(p.quat, camera.quaternion.clone(), q); at.fov = THREE.MathUtils.lerp(p.fov, at.fov, q); if (settle.t >= 1) settle = null; }
    if (altar.rite.on) { const r = altar.rite, q = calm.matches ? 0 : r.shake * 0.06; camera.position.x += (Math.random() - 0.5) * q; camera.position.y += (Math.random() - 0.5) * q; camera.position.z -= r.push * 0.55; } setFov(at.fov);
    if (dive) { dive.k = Math.min(1, dive.k + dt * 3.6); const d = doors.place(dive.r); if (d && !calm.matches) { const k = dive.k * dive.k; camera.position.lerp(d.pos, k); camera.quaternion.slerp(d.quat, k); } }
    { const n = Math.round(naveTo), back = facing() < 0, place = back ? 'gate' : n <= 0 ? 'package' : n >= doors.LAST ? 'baba' : 'doors', key = place === 'gate' ? '-1' : String(Math.max(0, n)); if (document.body.dataset.nave !== key || document.body.dataset.place !== place) { document.body.dataset.nave = key; document.body.dataset.place = place; } }
    if (atHome && Math.abs(nave) < 0.06 && Math.abs(yaw - yawTo) < 0.1 && Math.abs(lane - laneTo) < 0.03 && (!laneTo || nearK > 0.97)) { const f = atHome; atHome = null; if (naveTo === 0 && facing() > 0) { yaw = yawTo; f(); } }
    { const k = (t * 0.16) % TINTS.length, i = Math.floor(k); glow.color.lerpColors(TINTS[i], TINTS[(i + 1) % TINTS.length], k - i); }   // Päckchen schimmert durch die Plakatfarben
    glow.intensity += (16 + punch * 45 - glow.intensity) * Math.min(1, dt * (punch > 0 ? 14 : 3));
    flashMats.forEach((m) => { m.emissive.copy(glow.color); m.emissiveIntensity = 0.36 + 0.1 * Math.sin(t * 2.4) + punch * 0.7; });
  } else if (mode === 'tapping') {
    const prog = Math.min(1, tapCount / 12);
    tapCol.set(RARITIES[stageRarity()].color);
    punch = Math.max(0, punch - dt * 3);
    pack.rotation.y += dt * (0.6 + punch * 8);
    pack.rotation.z = Math.sin(t * 30) * 0.06 * punch + tapTilt * punch;
    pack.scale.setScalar(1 + 0.006 * tapCount + 0.05 * stage + 0.22 * punch);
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
  else if (mode === 'room') {
    camera.position.copy(buehne.HOME.pos); camera.position.x += Math.sin(t * 0.3) * 0.12; camera.position.y += Math.sin(t * 0.43) * 0.05;
    camera.quaternion.copy(homeQuat);
    setFov(buehne.HOME.fov + (camera.aspect < 1 ? (1 - camera.aspect) * 30 : 0));
  }
  if (mode === 'crypt' || mode === 'closeup') {
    const f = calm.matches ? 1 : 1 - Math.exp(-dt * 4.2);
    aisle += (aisleTo - aisle) * (calm.matches ? 1 : 1 - Math.exp(-dt * (TOUCH ? 7 : 4.2)));
    if (Math.round(aisleTo) !== nearPair) { nearPair = Math.round(aisleTo); loadNear(); }
    if (closeup) leanU = 0; else if (reading ? aisle > DESK - 0.6 : leanU > 0) leanU = calm.matches ? +reading : THREE.MathUtils.clamp(leanU + (reading ? dt : -dt) / 1.1, 0, 1);
    const walkPose = closeup ? null : crypt.walk(aisle, camera.aspect, turned(), yaw, t), goal = closeup ? crypt.closeup(closeup, camera.aspect) : leanU ? crypt.lean(leanU, walkPose, camera.aspect, bookSpread(), bookFill()) : walkPose, near = !closeup && camera.position.distanceTo(goal.pos) < 0.9;
    if (leanU) { camera.position.copy(goal.pos); camera.quaternion.copy(goal.quat); setFov(goal.fov); }
    else { camera.position.lerp(goal.pos, near ? Math.min(1, f * 4) : f); camera.quaternion.slerp(goal.quat, near ? Math.min(1, f * 6) : f); }
    setFov(camera.fov + (goal.fov - camera.fov) * f);
    if (closeup && !drag) closeup.pivot.rotation.y += dt * 0.35;
    camera.updateMatrixWorld(); placeBook(); if (reading && leanU === 1 && !game.book.open) game.book.show();
    if (mode === 'crypt') {
      camera.updateMatrixWorld();
      placeTags();
      hatchTo = 1; const last = Math.round(aisleTo) >= LAST && facing() > 0; if (document.body.classList.contains('atDesk') !== last) document.body.classList.toggle('atDesk', last);
      { const at = last ? 'desk' : aisleTo < -0.3 ? 'stairs' : Math.round(aisleTo) <= 0 ? 'entry' : 'aisle'; if (document.body.dataset.crypt !== at) document.body.dataset.crypt = at; }
      if (aisle < -crypt.STAIRS + 0.12 && !drag) climbedOut();
    }
  } else game.book.hide();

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
  if (booting && warm >= 2) { if ((window.__boot?.value() ?? 1) > 0.995) bootEnd(); return; }
  doors.update(t, dt, mode === 'idle' && !dive && turned() < 0.12, camera, nave, mode === 'idle' ? naveTop() : 0);
  if (mode === 'loading') {
    const done = loader3d.update(t, dt, camera.aspect), rite = loader3d.rite, n = rite ? Math.round(rite.p * 100) + '%' : loader3d.percent + '%'; if ($('ladeZahl').textContent !== n) { $('ladeZahl').textContent = n; $('laden').style.setProperty('--p', n); }
    renderer.setClearColor(0x020405, 1); renderer.clear(); renderer.render(loader3d.scene, loader3d.camera); ps2Screen(); if (done && entered) { const f = entered; entered = null; f(); }
    return;
  }
  buehne.shakeBy(shakeOff, dt); camera.position.add(shakeOff);            // Wackeln nur fürs Zeichnen, danach wieder abziehen
  if (mode === 'room') {
    renderer.setClearColor(0x020405, 1);
    if (!TOUCH || (mirrorTurn = !mirrorTurn)) buehne.reflect(renderer, camera);
    renderer.clear(); renderer.render(buehne.scene, camera); ps2Screen();
    camera.position.sub(shakeOff);
    return;
  }
  if (mode === 'idle' && !dive) doors.reveal(nave, (r) => buehne.photo(renderer, r));   // Portale zeigen den Raum dahinter
  // Räume zeichnen: unten nur die Krypta, auf der Treppe beide, oben nur die Kirche
  const below = mode === 'closeup' || (mode === 'crypt' && !(aisle < -0.02 && camera.position.y > -2.1)) || (mode === 'travel' && camera.position.y < -2.1);
  const climbing = ((mode === 'travel' && travel.dir < 0) || (mode === 'crypt' && aisle < -0.02)) && camera.position.z > -12;       // durch die Luke sieht man die Kirche von unten
  const drawChurch = USE_CHURCH && (!below || climbing), drawCrypt = below || hatch > 0 || warmUp > 0;
  if (drawChurch) { if (turned() > 0.02 || climbing) church.setGoals(G.goals().map(([, a, b]) => a / b)); church.update(t, dt, glow); if (altar.update(t, dt, G.progress(), G.S.rooms - 2, Math.max(0, nave - doors.LAST + 1), G.riseLevels() > 0) && mode === 'idle' && nave > doors.LAST - 0.3 && facing() > 0) snd('ghost'); }
  if (drawCrypt) crypt.update(t, dt, aisle, closeup);
  renderer.setClearColor(0x020405, drawChurch || below || mode === 'travel' ? 1 : 0);
  { const inCrypt = drawCrypt && mode !== 'idle', first = inCrypt && !cryptSeen; cryptSeen = inCrypt; if (drawCrypt && (warmUp > 0 || first || (inCrypt && (!TOUCH || (mirrorTurn = !mirrorTurn))))) crypt.reflect(renderer, camera, closeup, warmUp > 0 || first); }
  if (drawChurch && ['idle', 'reveal'].includes(mode)) { const jump = Math.abs(nave - mirrorAt) > 0.5; mirrorAt = nave; if (jump || !TOUCH || (mirrorTurn = !mirrorTurn)) church.reflect(renderer, camera, turned() > 0.5 && nave < 0.5 ? -1 : nave, jump); } else mirrorAt = -9;      // Spiegel in den Bögen der Kirche
  placeQuestBook(t);
  if (questSide.visible && Math.abs(lane - 1) < 0.02) { plankton.position.y = (t * 0.05) % 0.5; const m = seaMirrors[seaTurn++ % 2]; (m.stale(renderer) ? seaMirrors : [m]).forEach((q) => q.render(renderer, scene, camera)); }
  renderer.clear();
  if (drawCrypt) renderer.render(crypt.scene, camera);
  if (warmUp > 0) { warmUp--; renderer.clear(); }             // Krypta einmal vorab zeichnen, damit die erste Fahrt nicht ruckelt
  if (drawChurch) renderer.render(church.scene, camera);
  if (!below) { renderer.clearDepth(); renderer.render(scene, camera); }
  if (booting) {                                              // die ersten Bilder der Kirche nur vorbereiten, gezeigt wird noch der Startbildschirm
    if (++warm === 2) { const shot = new THREE.WebGLRenderTarget(256, 384), eye = new THREE.PerspectiveCamera(64, 256 / 384, 0.1, 80); eye.position.set(0, 1.2, 6); eye.lookAt(0, 3, -20); renderer.setRenderTarget(shot); renderer.clear(); renderer.render(church.scene, eye); renderer.setRenderTarget(null); churchShot = shot.texture; doors.shine360(renderer); window.__boot?.(100, 'Come in'); }
  } else ps2Screen();
  camera.position.sub(shakeOff);
});

updateButton();
if (import.meta.env.DEV) window.__test = { buehne, camera, loader3d, renderer, church, doors, altar, crypt, get walk() { return { nave, naveTo, aisle, aisleTo, yaw, yawTo, reading, hatch }; } };   // nur beim Entwickeln: damit sich das Wischen automatisch prüfen lässt
