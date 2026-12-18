// Musik und Geräusche, live erzeugt mit WebAudio: keine Dateien. Richtung: melancholischer Ambient Trance im halben Tempo.
// Grundlage: rund 140 BPM, ein stehender Subbass, warme weiche Flächen, gezupfte Trance-Arpeggios mit viel Echo, wenig Höhen, langsame Steigerung.
// Lautstärken oben in MIX, Akkorde und Klang je Raum in MUSIC.
// Tippen spielt mit: Jeder getroffene Punkt ist der nächste Ton der Melodie des Raums (TUNES), der große Punkt schließt die Zeile mit einem aufblühenden Akkord.
// Die Kombo öffnet das Filter und bringt Gate, dichteres Arpeggio, Kick und eine gleitende Melodie aus den letzten Treffern. Danebentippen klingt wie ein Bandstopp.
import { S } from './spiel.js';
import { ROOMS } from './daten.js';

/* ============ HIER STELLST DU DEN TON EIN ============ */
const MIX = {
  effects: 0.85,     // Treffer und Geräusche
  music: 0.8,        // Ambient im Hintergrund
  hall: 0.5,         // Nachhall
  echo: 0.4,         // Echo im Takt der Musik
};
// Richtung: mehr Sounddesign als Clubmusik. Kein Kick auf jedem Schlag: tiefe Pulse kommen gebrochen und selten, dazwischen Texturen.
// grain = Körnchen aus Klang [Wahrscheinlichkeit je Schritt, tiefste und höchste Tonhöhe in Hertz], rise = Fläche saugt sich vor jedem Akkordwechsel an
// Jeder Raum ist ein eigenes Stück. root = Grundton (MIDI, 48 = C3), bpm = Tempo, bars = Schläge je Akkord, chords = Akkorde in Halbtönen über root
// pad = Fläche [Wellenform, Verstimmung, Anschlag 0 bis 1, Lautstärke], dark = Helligkeit in Hertz, open = wie weit die Kombo das Filter öffnet
// arp = gezupfte Stimme [Instrument, Muster aus 16 oder 12 Schritten, Lautstärke, Notenlänge], kick / snare / hat = Schlagzeugmuster, bass = Bassmuster. Großes X = immer, kleines x = erst mit der Kombo
// gate = Muster des Trance-Gates, wobble = Bandschwanken, lead = gleitende Melodie ab dieser Kombo, air = Textur [Lautstärke, Hertz, Schärfe], scene = Einzelklänge
const MUSIC = [
  // Church: ohne Schlagzeug, langsam wandernde Orgelluft, Chor und Echo
  { root: 45, bpm: 70, bars: 8, chords: [[0, 7, 14, 15], [-4, 3, 8, 15], [3, 10, 14, 19], [-2, 5, 10, 14]], pad: ['triangle', 5, 0.35, 0.085], dark: 900, open: 900, arp: ['glass', '....X.......X..x', 0.05, 1.8], wobble: 0, air: [0.05, 520, 1.2], scene: ['choir', 'whoosh', 'choir'], grain: [0.06, 600, 2400], rise: true },
  // Crypt: verstaubte Spieluhr auf leierndem Band, tiefe Pulse
  { root: 50, bpm: 84, bars: 8, chords: [[0, 7, 10, 15], [-4, 3, 8, 12], [-7, 0, 5, 8], [-5, 2, 7, 10]], pad: ['sine', 3, 0.3, 0.07], dark: 760, open: 700, arp: ['box', 'X..X.X..X..X.X..', 0.055, 1.1], kick: 'X.........X.....', kickVol: 0.12, wobble: 14, air: [0.075, 1900, 0.8], scene: ['glint', 'breath'], grain: [0.08, 1200, 4000] },
  // Ossuary: atmende Fläche, Herzschlag, hohle Zupftöne
  { root: 43, bpm: 92, bars: 8, chords: [[0, 7, 15, 19], [-4, 3, 8, 12], [-5, 2, 10, 14], [-2, 5, 9, 14]], pad: ['sawtooth', 8, 0.28, 0.05], breath: 0.23, dark: 620, open: 1500, arp: ['hollow', 'X..X..X...X.x.x.', 0.06, 0.6], kick: 'X.........x.....', kickVol: 0.3, bass: 'x.........x.....', wobble: 4, lead: 0.6, air: [0.07, 280, 2], scene: ['breath', 'whoosh'], grain: [0.12, 900, 3200], rise: true },
  // Server Room: schnelles Trance-Gate, digitale Sechzehntel, Störgeräusche
  { root: 46, bpm: 144, bars: 8, chords: [[0, 7, 12, 15], [3, 10, 14, 17], [-4, 3, 12, 15], [-2, 5, 14, 17]], pad: ['sawtooth', 10, 0.1, 0.05], gate: 'xx.x.xx..x.xx.x.', dark: 760, open: 2600, arp: ['bit', 'X.XxX.Xxx.X.XxX.', 0.034, 0.16], kick: 'X.....x...x.....', kickVol: 0.24, bass: '.x..x...x..x....', wobble: 0, lead: 0.75, air: [0.03, 1900, 4], scene: ['radio', 'zap', 'glint'], grain: [0.22, 1800, 6000], rise: true },
  // Organ Chamber: feierlich in Triolen, Register schichten sich übereinander
  { root: 48, bpm: 104, bars: 8, steps: 12, chords: [[0, 7, 11, 16], [-3, 4, 12, 16], [-7, 0, 9, 16], [-5, 2, 11, 14]], pad: ['square', 4, 0.16, 0.026], dark: 820, open: 2000, arp: ['reed', 'XxXXxXXxXXxX', 0.04, 0.36], kick: 'X...........', kickVol: 0.26, bass: 'X.......x...', wobble: 2, lead: 0.5, air: [0.035, 520, 3], scene: ['choir', 'whoosh'], grain: [0.1, 500, 2000], rise: true },
  // Culture Vault: verwaschen und tief im halben Tempo, gleitender Bass, fallende Tropfen
  { root: 44, bpm: 136, bars: 8, chords: [[0, 7, 14, 22], [-4, 8, 15, 19], [-7, 5, 8, 15], [3, 10, 17, 19]], pad: ['sawtooth', 12, 0.24, 0.046], dark: 700, open: 1500, arp: ['drop', 'X.....X...X..x..', 0.06, 0.7], kick: 'X.........x.....', kickVol: 0.36, bass: 'X.....x...x.....', glide: true, wobble: 9, lead: 0.65, air: [0.05, 1500, 2], scene: ['glint', 'breath'], grain: [0.16, 1200, 4800], rise: true },
  // Reactor Nave: schwer und dunkel, rollender Bass, Industrieschläge
  { root: 41, bpm: 128, bars: 8, chords: [[0, 7, 12, 13], [1, 8, 12, 15], [-4, 3, 8, 15], [-2, 5, 10, 13]], pad: ['sawtooth', 16, 0.14, 0.048], gate: 'x..x...xx..x..x.', dark: 460, open: 1700, arp: ['metal', 'X..x..X..x..X.x.', 0.045, 0.3], kick: 'X......x..x.....', kickVol: 0.42, snare: '............x...', bass: 'Xx.....x..x.....', wobble: 5, air: [0.08, 200, 4], scene: ['groan', 'radio', 'groan'], grain: [0.14, 200, 1400], rise: true },
  // Halo Chapel: euphorischer Trance, Bass auf dem Zwischenschlag, strahlende Zupftöne
  { root: 49, bpm: 140, bars: 8, chords: [[0, 7, 14, 16], [-3, 4, 11, 16], [-8, 4, 8, 15], [-5, 2, 7, 14]], pad: ['sawtooth', 9, 0.12, 0.056], gate: 'x.xx..xx.x..xx..', dark: 950, open: 3000, arp: ['saw', 'X.xXx.Xx.X.xX.Xx', 0.042, 0.34], kick: 'X.....x.......x.', kickVol: 0.3, bass: '..x.......x.....', wobble: 0, lead: 0.45, air: [0.03, 2200, 2.5], scene: ['choir', 'glint'], grain: [0.18, 1500, 5200], rise: true },
  // Thorn Garden: feuchtes Gewächshaus, hohle Zupftöne wie Tropfen auf Blättern, tiefer Puls
  { root: 47, bpm: 112, bars: 8, steps: 12, chords: [[0, 7, 14, 17], [-2, 5, 12, 17], [-5, 2, 10, 14], [-7, 5, 9, 14]], pad: ['triangle', 9, 0.3, 0.075], breath: 0.16, dark: 820, open: 1900, arp: ['hollow', 'X..X.xX.x..x', 0.055, 0.5], kick: 'X...........', kickVol: 0.26, bass: 'X..x..x..x..', glide: true, wobble: 7, lead: 0.55, air: [0.06, 1100, 1.4], scene: ['breath', 'glint', 'whoosh'], grain: [0.14, 700, 3000], rise: true },
  // Star Vault: weit und langsam, gläserne Sechzehntel, Chor aus der Ferne
  { root: 42, bpm: 126, bars: 16, chords: [[0, 7, 14, 21], [-4, 8, 15, 22], [-7, 5, 12, 19], [-2, 5, 14, 17]], pad: ['sawtooth', 14, 0.35, 0.044], gate: 'xx.xxx.xxx.xx.xx', dark: 700, open: 2400, arp: ['glass', 'X..X..X.X..x.X.x', 0.045, 0.9], kick: 'X...............', kickVol: 0.34, bass: 'X.........x.....', glide: true, wobble: 3, lead: 0.4, air: [0.045, 2400, 1.8], scene: ['choir', 'glint', 'choir'], grain: [0.12, 2000, 7000], rise: true },
  // Bell Foundry: tiefe Glockenschläge, die lange nachklingen, Funken, metallische Körnchen, kein durchgehender Takt
  { root: 45, bpm: 96, bars: 8, chords: [[0, 7, 12, 15], [-4, 3, 8, 15], [-2, 5, 10, 14], [-7, 0, 7, 12]], pad: ['triangle', 6, 0.3, 0.06], dark: 640, open: 1800, arp: ['metal', 'X.......x.....x.', 0.05, 1.1], kick: 'X...............', kickVol: 0.3, bass: 'X.........x.....', wobble: 3, lead: 0.55, air: [0.06, 320, 2.2], scene: ['groan', 'glint'], grain: [0.14, 300, 2400], rise: true },
  // Drowned Baptistry: Unterwasser, gedämpfte Glastöne, Blasen, langsames Atmen
  { root: 40, bpm: 80, bars: 16, chords: [[0, 7, 14, 19], [-3, 4, 11, 16], [-5, 2, 9, 14], [-8, -1, 7, 11]], pad: ['sine', 9, 0.4, 0.075], breath: 0.12, dark: 520, open: 1300, arp: ['drop', 'X.....x...X.....', 0.055, 1.4], kick: 'x...............', kickVol: 0.2, bass: 'X.......x.......', glide: true, wobble: 12, lead: 0.5, air: [0.08, 700, 1.2], scene: ['breath', 'glint'], grain: [0.12, 700, 3600], rise: true },
];
// Melodie je Raum: scale = Tonleiter in Halbtönen über root, tune = vier Zeilen aus fünf Tönen (Stufen der Leiter). Jeder getroffene Punkt spielt den nächsten Ton,
// der große Punkt den letzten einer Zeile. Wer danebentippt, beginnt die Zeile von vorn.
const MINOR = [0, 2, 3, 5, 7, 8, 10], TUNES = {
  2: { scale: [0, 2, 3, 5, 7, 10], tune: [4, 2, 1, 2, 0, 4, 5, 4, 2, 1, 6, 5, 4, 2, 4, 3, 2, 1, -1, 0] },
  3: { scale: MINOR, tune: [0, 4, 7, 6, 4, 5, 4, 2, 3, 1, 0, 4, 7, 8, 9, 7, 6, 4, 2, 0] },
  4: { scale: [0, 2, 4, 5, 7, 9, 11], tune: [4, 4, 5, 7, 6, 5, 4, 2, 3, 4, 2, 4, 7, 9, 8, 7, 5, 4, 1, 0] },
  5: { scale: MINOR, tune: [7, 4, 3, 4, 0, 6, 4, 2, 1, 2, 7, 8, 9, 7, 4, 5, 3, 2, 1, 0] },
  6: { scale: [0, 1, 3, 5, 7, 8, 10], tune: [0, 1, 0, 4, 3, 0, 1, 3, 1, 0, 4, 5, 4, 7, 6, 4, 3, 1, 2, 0] },
  7: { scale: [0, 2, 4, 7, 9, 11], tune: [3, 4, 6, 4, 7, 6, 4, 3, 2, 3, 3, 4, 6, 8, 7, 9, 7, 6, 4, 3] },
  8: { scale: [0, 2, 3, 5, 7, 9, 10], tune: [2, 4, 3, 1, 0, 2, 4, 6, 5, 4, 7, 6, 4, 5, 3, 2, 1, 3, 1, 0] },
  9: { scale: MINOR, tune: [0, 4, 8, 7, 4, 2, 5, 9, 8, 5, 4, 7, 11, 9, 7, 8, 7, 4, 1, 0] },
  10: { scale: [0, 2, 3, 7, 8], tune: [5, 3, 4, 2, 0, 5, 6, 5, 3, 4, 7, 6, 5, 3, 2, 4, 3, 1, -1, 0] },
  11: { scale: [0, 2, 4, 7, 9], tune: [2, 4, 3, 1, 0, 4, 5, 7, 6, 4, 2, 3, 4, 1, 2, 3, 1, 0, -1, 0] },
};
/* ===================================================== */
const hz = (n) => 440 * 2 ** ((n - 69) / 12), rnd = (a, b) => a + (b - a) * Math.random(), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let AC = null, fx, hall, echo, echoTime, bed, dim, duck, gate, wide, beat, noise, air, airTone, room = 0;
let sub = null, lead = null, leadAt = 0, tape = null, tapeDepth = null;
let chord = 0, step = 0, nextAt = 0, nextScene = 0, pads = [], energy = 0, goal = 0, bright = 0, wasFull = false;
const memory = [];                                  // die letzten Treffer als Tonhöhen (0 bis 1), die Plucks spielen sie nach

function setup() {
  AC = new (window.AudioContext || window.webkitAudioContext)();
  const gain = (v, to) => { const g = AC.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, filter = (type, f, q) => { const n = AC.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const limit = AC.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 8; limit.attack.value = 0.004; limit.release.value = 0.18; const out = gain(0.9, limit); limit.connect(AC.destination);
  noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = Math.round(AC.sampleRate * 3.8), ir = AC.createBuffer(2, n, AC.sampleRate);                                        // großer, dunkler Raum: die Höhen klingen schneller aus
  for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let last = 0; for (let i = 0; i < n; i++) { const k = i / n, a = 0.75 - k * 0.6; last += ((Math.random() * 2 - 1) - last) * a; q[i] = last * (1 - k) ** 2.8 * Math.min(1, i / 900); } }
  const space = AC.createConvolver(); space.buffer = ir; space.connect(out); hall = gain(MIX.hall, space);
  // Echo springt zwischen links und rechts
  echo = gain(MIX.echo); echoTime = [AC.createDelay(2), AC.createDelay(2)]; const tone1 = filter('bandpass', 1500, 0.5), back = gain(0.5), l = AC.createStereoPanner(), r = AC.createStereoPanner(); l.pan.value = -0.8; r.pan.value = 0.8;
  echo.connect(tone1).connect(echoTime[0]); echoTime[0].connect(l).connect(out); echoTime[0].connect(echoTime[1]); echoTime[1].connect(r).connect(out); echoTime[1].connect(back).connect(tone1); l.connect(hall); r.connect(hall);
  const soft = filter('highshelf', 3200, 0.7); soft.gain.value = -9; soft.connect(out);                                           // wenig Höhen, warm statt schrill
  fx = gain(MIX.effects, soft);
  // Musik: Fläche -> gate -> dim (Filter) -> Phaser -> duck (Sidechain) -> bed. Bass, Kick und Plucks gehen über beat
  bed = gain(0, soft); const bedHall = gain(0.8, hall); bed.connect(bedHall); duck = gain(1, bed); beat = gain(1, bed); gate = gain(1);
  dim = filter('lowpass', 400, 0.9); gate.connect(dim); wide = [300, 900, 2200].map((f) => filter('allpass', f, 0.6)); dim.connect(wide[0]).connect(wide[1]).connect(wide[2]).connect(duck); dim.connect(duck);
  wide.forEach((w, i) => { const lfo = AC.createOscillator(), depth = gain(w.frequency.value * 0.55, w.frequency); lfo.frequency.value = 0.05 + i * 0.023; lfo.connect(depth); lfo.start(); });
  const wind = AC.createBufferSource(); wind.buffer = noise; wind.loop = true; wind.playbackRate.value = 0.7; airTone = filter('bandpass', 600, 3); air = gain(0, duck); wind.connect(airTone).connect(air); wind.start();
  // Subbass und Melodie laufen durch und gleiten von Ton zu Ton
  const low = AC.createOscillator(), low2 = AC.createOscillator(), lg = gain(0, duck), lg2 = gain(0.2, lg); low.type = 'sine'; low2.type = 'triangle'; low.connect(lg); low2.connect(lg2); low.start(); low2.start(); sub = { low, low2, g: lg };
  const a = AC.createOscillator(), b = AC.createOscillator(), lf = filter('lowpass', 1300, 1.5), ag = gain(0, duck), vib = AC.createOscillator(), vd = gain(5, a.detune); a.type = 'sawtooth'; b.type = 'triangle'; b.detune.value = 7; vib.frequency.value = 5; vib.connect(vd); a.connect(gain(0.45, lf)); b.connect(lf); lf.connect(ag); ag.connect(echo); ag.connect(hall); [a, b, vib].forEach((o) => o.start()); lead = { a, b, g: ag };
  tape = AC.createOscillator(); tape.frequency.value = 0.37; tapeDepth = gain(0); tape.connect(tapeDepth); tape.start();                                                     // Bandschwanken, hängt an der Stimmung der Flächen
  setInterval(conduct, 90);
}
// Browser erlauben Ton erst nach einer Berührung. Beim Finger zählt erst das Loslassen
function wake() {
  if (!S.sound && !S.music) return;
  try { if (!AC) { setup(); tuneIn(); } } catch { return; }
  if (AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {});
}
['pointerup', 'touchend', 'click', 'keydown'].forEach((ev) => addEventListener(ev, wake, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume().catch(() => {}); });

/* ---------- Musik ---------- */
function tuneIn() {                                 // neuer Raum oder Musik an/aus
  const t = AC.currentTime, M = MUSIC[room]; chord = 0; step = 0; nextAt = t + 0.12; nextScene = t + 5; memory.length = 0; wasFull = false;
  pads.forEach((p) => { p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, 0.8); p.list.forEach((o) => o.stop(t + 4)); }); pads = [];
  bed.gain.setTargetAtTime(S.music ? MIX.music : 0, t, 0.8); const six = 15 / M.bpm; echoTime[0].delayTime.setTargetAtTime(six * 3, t, 0.1); echoTime[1].delayTime.setTargetAtTime(six * 2, t, 0.1);
  gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(1, t, 0.1); airTone.Q.value = M.air[2]; tapeDepth.gain.setTargetAtTime(M.wobble || 0, t, 0.3); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1, t, 0.2);
}
/** Fläche: je Ton drei leicht verstimmte Stimmen hinter einem warmen Filter */
function pad(t) {
  const M = MUSIC[room], len = (60 / M.bpm) * M.bars, g = AC.createGain(), list = [], [wave, cents, attack, vol] = M.pad;
  pads.forEach((p) => { p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, len * 0.2); p.list.forEach((o) => o.stop(t + len * 1.3)); });
  g.gain.value = 0; g.gain.setTargetAtTime(vol, t, len * attack * 0.6); g.connect(gate);
  M.chords[chord].forEach((s, i) => [-1, 0, 1].forEach((k) => { const o = AC.createOscillator(), p = AC.createStereoPanner(); o.type = k ? wave : 'triangle'; o.frequency.value = hz(M.root + 12 + s); o.detune.value = k * cents + rnd(-2, 2); tapeDepth.connect(o.detune); p.pan.value = k * 0.85 * (i % 2 ? -1 : 1); o.connect(p).connect(g); o.start(t); list.push(o); }));
  pads = [{ g, list }];
  let f = hz(M.root + M.chords[chord][0] - 12); while (f < 41) f *= 2; while (f > 78) f /= 2; sub.low.frequency.setTargetAtTime(f, t, 0.06); sub.low2.frequency.setTargetAtTime(f * 2, t, 0.06);
}
/** Plant die nächsten Schritte und folgt der Kombo. Großes X im Muster spielt immer, kleines x erst ab etwas Kombo */
const on = (pattern, n, from) => { const c = pattern?.[n % pattern.length]; return c === 'X' || (c === 'x' && energy > from); };
function conduct() {
  if (AC.state !== 'running') return;
  const M = MUSIC[room], t = AC.currentTime, steps = M.steps || 16, six = 240 / M.bpm / steps; energy += (goal - energy) * 0.1; bright *= 0.88;
  const breath = M.breath ? 0.55 + 0.45 * Math.sin(t * M.breath * 6.283) : 1;
  dim.frequency.setTargetAtTime((M.dark * 1.3 * (1 + 0.28 * Math.sin(t * 0.17) + 0.15 * Math.sin(t * 0.071)) + energy ** 1.3 * M.open + bright * 900) * (0.6 + 0.4 * breath), t, 0.12);
  sub.g.gain.setTargetAtTime(S.music ? (0.17 + energy * 0.07) * (0.7 + 0.3 * breath) : 0, t, 0.5); lead.g.gain.setTargetAtTime(S.music && M.lead && energy > M.lead && memory.length ? 0.05 * (energy - M.lead + 0.25) : 0, t, 0.5);
  air.gain.setTargetAtTime(M.air[0] * (1 + energy * 0.5) * breath, t, 0.5); airTone.frequency.setTargetAtTime(M.air[1] * 2 ** (Math.sin(t * 0.13) * 1.1 + Math.sin(t * 0.31) * 0.4), t, 0.4);
  if (!S.music) return;
  if (nextAt < t - 0.5) nextAt = t + 0.05;
  if (t > nextScene) { SCENES[M.scene[Math.floor(Math.random() * M.scene.length)]](rnd(-0.8, 0.8)); nextScene = t + rnd(7, 16); }
  if (energy > 0.93 && !wasFull) { wasFull = true; riser(); } else if (energy < 0.6) wasFull = false;
  while (nextAt < t + 0.26) {
    const at = nextAt, n = step % steps, length = (steps * M.bars) / 4;
    if (step % length === 0) { chord = Math.floor(step / length) % M.chords.length; pad(at); }
    if (M.rise && step % length === length - steps) sweep(at, six * steps, 0.05 + energy * 0.05, 200, 2400 + energy * 2400, { q: 3, swell: true, bus: duck, pan: Math.sin(step) * 0.6 });      // Fläche saugt sich an, bevor der Akkord wechselt
    if (M.grain && Math.random() < M.grain[0] * (0.6 + energy)) grain(at + Math.random() * six, M.grain);
    if (M.gate) { const depth = clamp((energy - 0.08) * 1.5, 0.25, 0.92); gate.gain.setTargetAtTime(M.gate[n] === 'x' ? 1 + depth * 0.35 : 1 - depth, at, 0.012); gate.gain.setTargetAtTime(1 - depth, at + six * 0.62, 0.03); }      // Trance-Gate zerhackt die Fläche
    if (on(M.kick, n, 0.3)) kick(at, (M.kickVol || 0.3) * (0.6 + energy * 0.5)); if (on(M.snare, n, 0.5)) clap(at, 0.1 + energy * 0.06);
    if (on(M.hat, n, 0.42)) hat(at, 0.02 + energy * 0.02, 0.04, Math.sin(step) * 0.4);
    if (on(M.bass, n, 0.35)) bass(at, six * (M.glide ? 3.4 : 0.9), 0.16 + energy * 0.08, M.glide);
    // gezupfte Stimme: nimmt die letzten Wischer als Vorlage, ohne Wischer ein festes Motiv
    if (on(M.arp[1], n, 0.22)) INSTRUMENTS[M.arp[0]](degree(memory.length && step % 3 ? memory[step % memory.length] : ARP[(step + room * 3) % ARP.length]), at, M.arp[2] * (0.75 + energy * 0.6) * (n % 4 ? 0.8 : 1), Math.sin(step * 0.6) * 0.7, M.arp[3], beat);
    if (n % 8 === 4 && memory.length) { const f = degree(memory[leadAt++ % memory.length] * 0.7 + 0.1); lead.a.frequency.setTargetAtTime(f, at, 0.07); lead.b.frequency.setTargetAtTime(f, at, 0.07); }
    step++; nextAt += six;
  }
}
/** Ein Körnchen: kurzer, ferner Glanzton oder ein Knistern mit viel Raum */
function grain(t, [, lo, hi]) { const f = rnd(lo, hi), p = rnd(-0.9, 0.9); if (Math.random() < 0.55) fm(f, rnd(1.4, 3.9), rnd(0.5, 3), t, rnd(0.05, 0.4), 0.012 + energy * 0.008, p, { bus: duck, soft: 0.004 }); else dust(t, rnd(0.02, 0.09), 0.03 + energy * 0.02, f, p); }
const ARP = [0, 0.3, 0.6, 0.45, 0.8, 0.6, 0.95, 0.45];
/** Ton des laufenden Akkords, h = 0 (tief) bis 1 (hoch) über gut zwei Oktaven */
function degree(h) { const M = MUSIC[room], all = [12, 24].flatMap((o) => M.chords[chord].map((s) => s + o)).sort((a, b) => a - b); return hz(M.root + all[Math.min(all.length - 1, Math.floor(h * all.length))]); }
export function setRoom(r) { r = ROOMS[r]?.look ?? r; if (r === room) return; room = r;      // Musik gehört zum Bauplan des Raums
  goal = 0; line = 0; if (AC) tuneIn(); }
export const refresh = () => { wake(); if (AC) tuneIn(); };
/** Kombo von 0 bis 1: macht die Musik heller und dichter */
export function setEnergy(p) { goal = p; }

/* ---------- Instrumente ---------- t = Zeitpunkt, v = Lautstärke */
const env = (g, t, v, len, soft = 0.004) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len); };
function send(node, pan, bus, wet = 1) { const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); node.connect(p); p.connect(bus); if (wet) { p.connect(hall); p.connect(echo); } }
function osc(type, f, t, len) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + len + 0.03); return o; }
/** FM: ratio = Verhältnis der Modulation, index = wie metallisch, to = Tonhöhe am Ende (Faktor) */
function fm(f, ratio, index, t, len, v, pan = 0, { to = 1, bus = fx, wet = 1, soft } = {}) {
  const c = osc('sine', f, t, len), m = osc('sine', f * ratio, t, len), mg = AC.createGain(), g = AC.createGain(); if (to !== 1) c.frequency.exponentialRampToValueAtTime(f * to, t + len * 0.6);
  mg.gain.setValueAtTime(f * ratio * index * 0.35, t);                                                            // weich statt metallisch
  mg.gain.exponentialRampToValueAtTime(1, t + len * 0.55); m.connect(mg).connect(c.frequency); env(g, t, v, len, soft); c.connect(g); send(g, pan, bus, wet);
}
function pluck(f, t, v, pan, { bus = beat, len = 0.42, open = 0 } = {}) {                 // gezupfter Trance-Ton: Sägezähne mit weich zufallendem Filter
  const q = AC.createBiquadFilter(), g = AC.createGain(); q.type = 'lowpass'; q.Q.value = 1.8; q.frequency.setValueAtTime(Math.min(5200, f * (2.6 + energy * 2.6 + open)), t); q.frequency.exponentialRampToValueAtTime(Math.max(120, f * 0.9), t + len * 0.6); env(g, t, v, len, 0.006);
  [['sawtooth', -6], ['sawtooth', 6], ['triangle', 0]].forEach(([w, c]) => { const o = osc(w, f, t, len); o.detune.value = c; o.connect(q); }); q.connect(g); send(g, pan, bus);
}
/** Akkord, der kurz aufblüht */
function bloom(t, v, len, notes = [0.1, 0.35, 0.6, 0.85]) { notes.forEach((h, i) => { const f = degree(h), q = AC.createBiquadFilter(), g = AC.createGain(); q.type = 'lowpass'; q.frequency.setValueAtTime(f * 1.2, t); q.frequency.linearRampToValueAtTime(f * 4, t + len * 0.25); q.frequency.exponentialRampToValueAtTime(f, t + len); env(g, t, v, len, len * 0.12); [-9, 9].forEach((c) => { const o = osc('sawtooth', f, t, len); o.detune.value = c; o.connect(q); }); q.connect(g); send(g, (i - 1.5) * 0.5, fx); }); }
function kick(t, v) { const o = osc('sine', 130, t, 0.32), g = AC.createGain(); o.frequency.exponentialRampToValueAtTime(44, t + 0.09); env(g, t, Math.max(0.001, v), 0.3); o.connect(g).connect(beat); pump(t, 0.4); }
/** Weiches Klatschen und Hats, beide mit viel Raum */
function clap(t, v, bus = beat) { [0, 0.011, 0.024].forEach((d, i) => sweep(t + d, i === 2 ? 0.24 : 0.03, v * (i === 2 ? 1 : 0.6), 1500, 1100, { q: 0.9, bus })); tone(190, t, 0.12, v * 0.7, bus); }
function tone(f, t, len, v, bus = fx) { const o = osc('triangle', f, t, len), g = AC.createGain(); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + len); env(g, t, v, len); o.connect(g).connect(bus); }
function hat(t, v, len = 0.04, pan = 0, bus = beat, f = 6200) { sweep(t, len, v * 4.5, f, f * 0.9, { q: 0.9, type: 'highpass', pan, bus }); }
function bass(t, len, v, glide) { const M = MUSIC[room]; let f = hz(M.root + M.chords[chord][0] - 12); while (f < 44) f *= 2; const o = osc(glide ? 'sine' : 'sawtooth', glide ? f * 1.5 : f, t, len), q = AC.createBiquadFilter(), g = AC.createGain(); if (glide) o.frequency.exponentialRampToValueAtTime(f, t + 0.07); q.type = 'lowpass'; q.Q.value = 3; q.frequency.setValueAtTime(220 + energy * 600, t); q.frequency.exponentialRampToValueAtTime(130, t + len); env(g, t, glide ? v * 1.5 : v, len); o.connect(q).connect(g).connect(beat); }
// Instrumente der gezupften Stimme, auch die Wischer spielen damit: (Tonhöhe, Zeitpunkt, Lautstärke, links/rechts, Länge, Ziel, Öffnung)
const INSTRUMENTS = {
  glass: (f, t, v, p, len, bus) => { fm(f, 2, 1.2, t, len, v, p, { bus, soft: 0.02 }); fm(f * 2, 1.003, 0.6, t + 0.01, len * 0.6, v * 0.35, -p, { bus }); },
  box: (f, t, v, p, len, bus) => { fm(f * 2 * (1 + rnd(-0.004, 0.004)), 3.98, 1.5, t, len, v * 0.8, p, { bus }); sweep(t, 0.02, v * 0.5, 2600, 2000, { pan: p, bus }); },
  hollow: (f, t, v, p, len, bus) => { const o = osc('square', f, t, len), q = AC.createBiquadFilter(), g = AC.createGain(); q.type = 'bandpass'; q.Q.value = 1.6; q.frequency.setValueAtTime(f * 3, t); q.frequency.exponentialRampToValueAtTime(f, t + len * 0.5); env(g, t, v * 1.3, len); o.connect(q).connect(g); send(g, p, bus); fm(f / 2, 1, 1, t, 0.1, v, p, { bus, wet: 0 }); },
  bit: (f, t, v, p, len, bus) => { const o = osc('square', f * 2, t, len), g = AC.createGain(), q = AC.createBiquadFilter(); o.frequency.setValueAtTime(f, t + len * 0.45); q.type = 'lowpass'; q.frequency.value = 2400 + energy * 1800; env(g, t, v, len); o.connect(q).connect(g); send(g, p, bus); },
  reed: (f, t, v, p, len, bus) => [1, 2, 3, 4].forEach((k) => { const o = osc(k > 2 ? 'sine' : 'triangle', f * k * (1 + k * 0.0008), t, len), g = AC.createGain(); env(g, t, (v * 1.1) / k, len, 0.03); o.connect(g); send(g, p * (k % 2 ? 1 : -1), bus, k === 1 ? 1 : 0.0); }),
  drop: (f, t, v, p, len, bus) => { fm(f * 2.6, 1, 0.8, t, 0.13, v * 0.9, p, { to: 0.75, bus }); fm(f * 2, 1.002, 0.9, t + 0.07, len, v * 0.7, -p, { to: 0.985, bus, soft: 0.015 }); },
  metal: (f, t, v, p, len, bus) => { fm(f, 1.414, 9, t, len, v, p, { bus, to: 0.97 }); sweep(t, 0.07, v * 1.4, 1700, 600, { q: 5, pan: p, bus }); },
  saw: (f, t, v, p, len, bus, open = 0) => pluck(f, t, v, p, { bus, len, open }),
};
/** Sidechain: drückt Fläche und Texturen kurz weg */
function pump(t, k) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1 - k, t, 0.008); duck.gain.setTargetAtTime(1, t + 0.05, 0.09); }
function sweep(t, len, v, f, to, { q = 1.2, type = 'bandpass', pan = 0, swell = false, bus = fx } = {}) {      // Rauschen, das durch ein Filter fährt
  const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  if (swell) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + len); } else env(g, t, v, len);
  s.connect(b).connect(g); send(g, pan, bus, 0); g.connect(hall); s.start(t, Math.random()); s.stop(t + len + 0.03);
}
const dust = (t, len, v, f, pan = 0) => sweep(t, len, v, f, f, { q: 2, pan, bus: beat });
function impact(t, v = 0.3) { const o = osc('sine', 110, t, 1.6), g = AC.createGain(); o.frequency.exponentialRampToValueAtTime(30, t + 0.9); env(g, t, v, 1.5); o.connect(g); send(g, 0, fx, 0); sweep(t, 1.3, v * 0.6, 5200, 140, { type: 'lowpass' }); pump(t, 0.75); }
function riser() { const t = AC.currentTime; sweep(t, 2.6, 0.08, 300, 3600, { q: 2, swell: true, bus: beat }); bloom(t + 2.6, 0.03, 4); impact(t + 2.6, 0.16); }
/** Bandstopp: alles fällt kurz in Tonhöhe und Helligkeit */
function tapeStop() { const t = AC.currentTime; pads.forEach((p) => p.list.forEach((o) => { const base = o.detune.value; o.detune.cancelScheduledValues(t); o.detune.setTargetAtTime(base - 700, t, 0.09); o.detune.setTargetAtTime(clamp(base, -16, 16), t + 0.34, 0.12); })); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(0.3, t, 0.05); duck.gain.setTargetAtTime(1, t + 0.36, 0.2); }

// Einzelklänge, die ab und zu durch den Raum ziehen
const SCENES = {
  whoosh: (p) => sweep(AC.currentTime, 3.6, 0.1, 260, 2600, { q: 2.5, pan: p, swell: true, bus: duck }),
  breath: (p) => { const t = AC.currentTime; sweep(t, 2.2, 0.16, 280, 900, { q: 2, pan: p, swell: true, bus: duck }); sweep(t + 2.3, 2.6, 0.11, 900, 220, { q: 2, pan: p, bus: duck }); },
  groan: (p) => { const t = AC.currentTime, f = hz(MUSIC[room].root - 12); fm(f * 1.5, 1.013, 5, t, 4.5, 0.06, p, { to: 0.84, bus: duck, soft: 1.4 }); fm(f * 2.98, 0.502, 3, t + 0.5, 3.6, 0.03, -p, { to: 1.12, bus: duck, soft: 1.2 }); },
  glint: (p) => { const t = AC.currentTime; for (let i = 0; i < 14; i++) fm(degree(Math.random()) * 2, 3.01, 1.6, t + rnd(0, 1.8), rnd(0.08, 0.5), 0.014, clamp(p + rnd(-0.6, 0.6), -1, 1), { bus: duck }); },
  radio: (p) => { const t = AC.currentTime; for (let i = 0; i < 9; i++) { const at = t + i * 0.11 + rnd(0, 0.06); sweep(at, rnd(0.03, 0.12), 0.07, rnd(900, 4200), rnd(900, 4200), { q: 14, pan: p, bus: duck }); } fm(rnd(700, 1400), 0.02, 30, t, 1.1, 0.012, p, { to: 1.6, bus: duck, soft: 0.2 }); },
  zap: (p) => { const t = AC.currentTime; for (let i = 0; i < 6; i++) fm(rnd(300, 2400), 1.41, 6, t + i * 0.125, 0.07, 0.02, p, { to: rnd(0.3, 2), bus: duck }); },
  choir: (p) => { const t = AC.currentTime; MUSIC[room].chords[chord].forEach((s, i) => fm(hz(MUSIC[room].root + 12 + s), 1.003, 1.2, t + i * 0.25, 5, 0.03, clamp(p + (i - 1) * 0.5, -1, 1), { bus: duck, soft: 1.8 })); },
};

/* ---------- Dreamy und subby: tiefe, weiche Bässe, verwaschene Töne, Luft. Alles schwillt an, nichts ist hart ---------- */
/** Tiefer Bass, der weich ankommt und in die Tonhöhe hineingleitet. Obertöne machen ihn auch auf dem Handylautsprecher hörbar */
function deep(t, f, len, v, slide = 1.5, duckBy = 0.45) {
  while (f > 92) f /= 2; while (f < 42) f *= 2;
  [['sine', 1, 1], ['triangle', 2, 0.26], ['sine', 3, 0.1]].forEach(([w, k, q]) => { const l = len * (k > 1 ? 0.7 : 1), o = osc(w, f * k * slide, t, l), g = AC.createGain(); o.frequency.exponentialRampToValueAtTime(f * k, t + Math.min(0.5, len * 0.45)); env(g, t, v * q, l, 0.03); o.connect(g).connect(fx); if (k > 1) g.connect(hall); });
  pump(t, duckBy);
}
/** Verträumter Ton: zwei verstimmte Stimmen hinter einem weichen Filter, mit Nachhall und Echo */
function dream(t, f, v, len = 1.8, pan = 0) {
  const q = AC.createBiquadFilter(), g = AC.createGain(); q.type = 'lowpass'; q.Q.value = 0.7; q.frequency.setValueAtTime(f * 1.4, t); q.frequency.linearRampToValueAtTime(Math.min(3600, f * 4), t + 0.12); q.frequency.exponentialRampToValueAtTime(f * 1.1, t + len); env(g, t, v, len, 0.045);
  [['triangle', -8], ['sawtooth', 7]].forEach(([w, c]) => { const o = osc(w, f, t, len), a = AC.createGain(); a.gain.value = w === 'sawtooth' ? 0.35 : 1; o.detune.setValueAtTime(c - 30, t); o.detune.linearRampToValueAtTime(c, t + 0.18); o.connect(a).connect(q); }); q.connect(g); send(g, pan, fx);
}
/** Lufthauch, der an- und wieder abschwillt */
function mist(t, len, v, from = 500, to = 2200, pan = 0) { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = 1; b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + len * 0.5); b.frequency.exponentialRampToValueAtTime(from, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g); send(g, pan, fx, 0); g.connect(hall); s.start(t, Math.random()); s.stop(t + len + 0.05); }
const rootOf = () => hz(MUSIC[room].root + MUSIC[room].chords[chord][0]);
let walk = 0, line = 0;                             // line = Stelle in der Melodie
const tuneOf = () => TUNES[room] || TUNES[2];
/** Ton einer Leiterstufe in Halbtönen über root, auch über und unter der Oktave */
const stepOf = (n) => { const { scale } = tuneOf(), L = scale.length; return scale[((n % L) + L) % L] + 12 * Math.floor(n / L); };
/** Ans Raster der Musik angelehnt: höchstens ein halber Schritt später, damit Tippen und Takt zusammenfinden */
const onBeat = () => { const t = AC.currentTime; if (!S.music) return t; const M = MUSIC[room], half = 120 / M.bpm / (M.steps || 16), k = (nextAt - t) % half; return t + (k < 0 ? k + half : k > 0.06 ? 0 : k); };
/** Nächster Ton der Melodie. big = großer Punkt: Ende der Zeile, sucht sich einen Ton des laufenden Akkords. k = Kombo: ab 0.35 eine zweite Stimme, ab 0.8 die Oktave */
function sing(big, k, how) {
  const { tune } = tuneOf(), row = line - (line % 5), at = big ? row + 4 : Math.min(line, row + 3), n = tune[at % tune.length], M = MUSIC[room], t = onBeat(), side = (how.side ?? 0) * 0.7; line = big ? (row + 5) % tune.length : Math.min(line + 1, row + 4);
  let s = stepOf(n); if (big) { const all = M.chords[chord].flatMap((c) => [-24, -12, 0, 12, 24].map((o) => c + o)); s = all.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a)); }
  const f = hz(M.root + 24 + s), play = INSTRUMENTS[M.arp[0]], len = big ? 1.9 : Math.max(0.55, M.arp[3]);
  play(f, t, big ? 0.13 : 0.115, side, len, fx, 1 + k * 2); dream(t, f, big ? 0.075 : 0.055, big ? 2.6 : 1.3, -side * 0.5);
  if (k > 0.35) dream(t + 0.02, hz(M.root + 24 + stepOf(n - 2)), 0.03 * k, 1.4, 0.5); if (k > 0.8 || how.gold) play(f * 2, t + 0.03, how.gold ? 0.05 : 0.028, -side, 0.6, fx, 2);
  memory.push(clamp((s + 6) / 26, 0, 1)); if (memory.length > 8) memory.shift(); return t;
}
/** Akkordwolke: verstimmt, verwaschen, schwillt an und zieht davon */
function cloud(t, len, v, notes, swell = false) { notes.forEach((f, i) => { const q = AC.createBiquadFilter(), g = AC.createGain(); q.type = 'lowpass'; q.Q.value = 0.8; q.frequency.setValueAtTime(500, t); q.frequency.linearRampToValueAtTime(swell ? 2600 : 1700, t + len * (swell ? 0.95 : 0.2)); q.frequency.exponentialRampToValueAtTime(350, t + len); if (swell) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * 0.9); g.gain.linearRampToValueAtTime(0.0001, t + len); } else env(g, t, v, len, Math.min(0.25, len * 0.1)); [-13, 11].forEach((c) => { const o = osc('sawtooth', f, t, len); o.detune.value = c; o.detune.linearRampToValueAtTime(c * 1.6, t + len); o.connect(q); }); q.connect(g); send(g, (i - notes.length / 2) * 0.35, fx); }); }

/* ---------- Geräusche ---------- */
const now = () => AC.currentTime;
const blips = (list, gap, len, v, ratio = 2, index = 2) => list.forEach((h, i) => fm(degree(h), ratio, index, now() + i * gap, len, v, (i % 2 ? 1 : -1) * 0.35));
const SOUNDS = {
  /** Kleiner Punkt getroffen: nächster Ton der Melodie. k = Kombo von 0 bis 1, how = { side, gold } */
  node(k = 0, how = {}) { pump(sing(false, k, how), 0.14); },
  /** Großer Punkt: die Zeile endet, darunter blüht der Akkord auf */
  finish(k = 0, how = {}) { const t = sing(true, k, how); bloom(t, how.perfect ? 0.05 : 0.036, how.perfect ? 2.2 : 1.4, how.perfect ? [0.1, 0.35, 0.6, 0.85, 0.99] : [0.1, 0.45, 0.8]); fm(hz(MUSIC[room].root), 1, 1, t, 0.5, 0.13, 0, { to: 0.6, wet: 0 }); pump(t, 0.5); },
  /** Jeder Knopf und jede Berührung: weicher Bass, darüber ein verwaschener Ton. n = wie wichtig (0 leise bis 2) */
  ui: (n = 1) => { const t = now(), h = [0.15, 0.4, 0.6, 0.3, 0.8, 0.5][walk++ % 6]; deep(t, rootOf(), 0.55 + n * 0.2, 0.12 + n * 0.05, 1.45, 0.25); dream(t + 0.02, degree(h), 0.035 + n * 0.012, 1.3 + n * 0.4, Math.sin(walk * 1.3) * 0.5); mist(t, 0.5 + n * 0.2, 0.03, 600, 1800); },
  /** Berührung irgendwo im Bild: side und high wie im Bild */
  touch: (n, how = {}) => { const t = now(); deep(t, rootOf(), 0.5, 0.1, 1.3, 0.18); dream(t, degree(how.high ?? 0.4), 0.032, 1.6, how.side ?? 0); },
  /** Antippen des Päckchens: jeder Tipp ein tiefer, weicher Puls und ein Ton höher. Schnelles Tippen lässt die Töne ineinanderfließen.
      k = Fortschritt 0 bis 1, how = { stage: Seltenheitsstufe, n: Tipps auf dieser Stufe } */
  tap(k = 0, how = {}) {
    const t = now(), st = how.stage || 0, n = how.n || 0, base = MUSIC[0].root + [0, 3, 5, 10][st], scale = [0, 3, 7, 10, 12, 15, 19, 22];
    deep(t, hz(base - 12 + (n % 2 ? 0 : 7)), 0.5, 0.2 + st * 0.02, 1.35, 0.35); dream(t + 0.01, hz(base + 12 + scale[Math.min(7, n)]), 0.06, 1.7 + st * 0.3, Math.sin(n * 1.7) * 0.6); if (n % 2 === 0) dream(t + 0.09, hz(base + 24 + scale[(n + 2) % 8]), 0.022, 2.2, -Math.sin(n) * 0.7); mist(t, 0.45, 0.035 + k * 0.03, 500 + k * 700, 1800 + k * 1500, Math.sin(n) * 0.4);
  },
  miss: () => { const t = now(); line -= line % 5; tapeStop(); fm(170, 0.5, 4, t, 0.42, 0.14, 0, { to: 0.22, wet: 0 }); sweep(t, 0.3, 0.1, 1400, 120, { type: 'lowpass' }); },
  sweet: () => { const t = now(); deep(t, rootOf(), 1.2, 0.18, 1.5, 0.3); mist(t, 1.2, 0.05, 900, 3400); [0.2, 0.45, 0.7, 0.95].forEach((h, i) => dream(t + i * 0.07, degree(h) * 2, 0.03, 2.2, (i - 1.5) * 0.5)); },
  combo: (k) => { const t = now(); sweep(t, 0.7, 0.05 + k * 0.012, 500, 2500 + k * 1600, { q: 5, swell: true }); blips([0.2 + k * 0.1, 0.5 + k * 0.1], 0.09, 0.5, 0.05); },
  drop: () => { const t = now(); deep(t, 70, 0.8, 0.16, 2.2, 0.2); dream(t + 0.05, degree(0.5), 0.035, 1.6); },
  crit: () => { const t = now(); deep(t, rootOf(), 1.4, 0.28, 2, 0.5); [0.6, 0.85].forEach((h, i) => dream(t + i * 0.05, degree(h) * 2, 0.04, 2, i - 0.5)); },
  buy: () => { const t = now(); deep(t, rootOf(), 0.8, 0.2, 1.6, 0.35); dream(t, degree(0.3), 0.045, 1.4, -0.3); dream(t + 0.09, degree(0.65), 0.045, 1.9, 0.3); mist(t, 0.6, 0.04); },
  no: () => { const t = now(); deep(t, rootOf() * 0.94, 0.45, 0.16, 1.15, 0.2); dream(t, degree(0.1) * 0.94, 0.03, 0.7); },
  open: () => { const t = now(); mist(t, 0.9, 0.07, 400, 2600); deep(t + 0.12, rootOf(), 1.5, 0.26, 2, 0.5); cloud(t + 0.1, 3, 0.034, [0.1, 0.4, 0.7, 0.95].map(degree)); },
  /** Hand steigt auf: tiefer Atemzug, drei lockende Töne */
  hand: () => { const t = now(); deep(t, rootOf(), 2, 0.26, 0.6, 0.4); mist(t, 2, 0.07, 240, 1500); [0.5, 0.8, 0.65].forEach((h, i) => dream(t + 0.5 + i * 0.3, degree(h), 0.04, 2, i - 1)); },
  /** Auge geht auf */
  ghost: () => { const t = now(); deep(t, rootOf() * 1.5, 1.4, 0.2, 0.7, 0.3); cloud(t, 2.4, 0.03, [0.2, 0.5, 0.75].map(degree)); dream(t + 0.25, degree(0.95), 0.03, 2); },
  glitch: () => { const t = now(); for (let i = 0; i < 12; i++) fm(rnd(90, 1900), 1.41, 9, t + i * 0.035, 0.04, 0.05, rnd(-1, 1), { wet: 0 }); },
/** Glocke: drei tiefe Schläge mit langem Nachhall */
  siren: () => { const t = now(); for (let i = 0; i < 4; i++) { const at = t + i * 3; deep(at, rootOf(), 2.8, 0.34, 1.15, 0.5); [1, 2.02, 2.76, 4.1].forEach((k, n) => fm(rootOf() * 2 * k, 1.41, 1.6, at, 3.4 - n * 0.5, 0.05 / (n + 1), (n - 1.5) * 0.3)); } },
  bless: () => { const t = now(); sweep(t, 1.6, 0.06, 900, 8000, { q: 2, swell: true }); MUSIC[room].chords[chord].forEach((s, i) => fm(hz(MUSIC[room].root + 24 + s), 1.003, 2, t + i * 0.05, 2.4, 0.045, i - 1, { soft: 0.15 })); },
  resonate: () => { const t = now(); sweep(t, 0.5, 0.08, 300, 5000, { q: 4, swell: true }); impact(t + 0.45, 0.14); blips([0.1, 0.35, 0.6, 0.85], 0.05, 1.1, 0.04); },
  door: () => { const t = now(); deep(t, rootOf(), 2.2, 0.32, 2.4, 0.6); mist(t, 1.9, 0.09, 260, 1500); cloud(t + 0.1, 3.2, 0.028, [0, 0.35, 0.7].map(degree)); },
  /** Signale schweben als aufsteigende Töne zum Wächter, dann gibt die Tür mit einem tiefen Atemzug nach */
  unlock: () => { const t = now(); for (let i = 0; i < 11; i++) dream(t + i * 0.085, degree(i / 11) * (i % 3 === 2 ? 2 : 1), 0.026, 1.5, Math.sin(i * 1.2) * 0.7); mist(t, 1.5, 0.07, 400, 2800); [1.12, 1.26].forEach((at, i) => deep(t + at, 88 - i * 12, 0.3, 0.16, 1.1, 0.1)); deep(t + 1.4, rootOf(), 2.8, 0.4, 2.2, 0.75); mist(t + 1.35, 2.4, 0.1, 220, 1600); cloud(t + 1.4, 4.6, 0.042, [0, 0.3, 0.6, 0.9].map(degree)); },
  reboot: () => { const t = now(); sweep(t, 2.4, 0.14, 120, 9000, { q: 3, swell: true }); fm(55, 1, 8, t, 2.4, 0.12, 0, { to: 4, soft: 0.6 }); impact(t + 2.4, 0.34); },
  trophy: () => { const t = now(); mist(t, 1.2, 0.04, 900, 3000); [0.4, 0.65, 0.9].forEach((h, i) => dream(t + i * 0.13, degree(h), 0.035, 2, i - 1)); },
  note: () => { SCENES.radio(0); fm(degree(0.5), 2, 2, now() + 0.2, 0.9, 0.04); },
  /** Nächste Seltenheit: der Bass rutscht hoch, dahinter geht eine Wolke auf */
  stage: (k = 0) => { const t = now(), f = hz(MUSIC[0].root + [0, 3, 5, 10][k]); deep(t, f, 1.9, 0.34, 0.6, 0.6); mist(t, 1.3, 0.08 + k * 0.015, 400, 2200 + k * 500); cloud(t + 0.05, 3.4, 0.04 + k * 0.006, [0, 7, 14, 15 + k * 2].map((s) => f * 2 * 2 ** (s / 12))); dream(t + 0.22, f * 8, 0.03, 2.6, 0.4); },
  /** Es geht auf: zwei Sekunden lang taucht alles auf. Der Bass steigt und bebt immer schneller, Töne sammeln sich, die Musik macht Platz */
  rise: () => {
    const t = now(), f = hz(MUSIC[0].root), o = osc('sine', f / 2, t, 2.35), o2 = osc('triangle', f, t, 2.35), g = AC.createGain(), trem = AC.createGain(), lfo = osc('sine', 2, t, 2.35), depth = AC.createGain();
    bed.gain.setTargetAtTime(S.music ? MIX.music * 0.25 : 0, t, 0.2);
    bed.gain.setTargetAtTime(S.music ? MIX.music : 0, t + 5, 1.4);
    [o, o2].forEach((q, i) => q.frequency.exponentialRampToValueAtTime((f / 2) * (i + 1) * 1.78, t + 2.25)); lfo.frequency.exponentialRampToValueAtTime(11, t + 2.2); depth.gain.value = 0.42; trem.gain.value = 0.58; lfo.connect(depth).connect(trem.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 1.9); g.gain.linearRampToValueAtTime(0.0001, t + 2.3); o.connect(trem); o2.connect(trem); trem.connect(g); g.connect(fx); g.connect(hall);
    cloud(t, 2.35, 0.036, [0, 3, 7, 10, 14].map((s) => f * 2 ** (1 + s / 12)), true); mist(t, 2.9, 0.12, 250, 3600);
    for (let i = 0; i < 16; i++) { const p = i / 16; dream(t + 0.2 + 1.9 * p ** 0.75, f * 2 ** (2 + [0, 3, 7, 10, 12, 15][i % 6] / 12 + (i > 9 ? 1 : 0)), 0.014 + p * 0.014, 1.2, Math.sin(i * 2.1) * 0.8); }
  },
  /** Aufgetaucht: langer, tiefer Fall im Bass, weite Wolke, dazu schwebende Töne je Seltenheit */
  reveal: (k = 0) => {
    const t = now(), f = hz(MUSIC[0].root + [0, 3, -4, -2][k]); deep(t, f, 4.5, 0.48, 2.6, 0.85); deep(t + 1.7, f * 0.75, 3.2, 0.22, 1.3, 0.3); mist(t, 4.5, 0.12, 200, 1900);
    cloud(t + 0.02, 7, 0.05 + k * 0.006, [0, 7, 14, 15, 19, 22].slice(0, 4 + Math.min(2, k)).map((s) => f * 2 * 2 ** (s / 12)));
    for (let i = 0; i < 7 + k * 4; i++) dream(t + 0.35 + i * 0.24, f * 8 * 2 ** ([0, 7, 3, 10, 14, 12][i % 6] / 12), 0.03 * (1 - i / 26), 2.6, Math.sin(i * 1.9) * 0.85);
  },
  /** Maschine erreicht eine neue Form */
  evolve: (n = 2) => { const t = now(); mist(t, 1.1, 0.07, 350, 2400); deep(t + 0.16, rootOf(), 1.9, 0.3, 0.6, 0.55); cloud(t + 0.14, 3, 0.034, [0, 0.3, 0.6, 0.9].map(degree)); for (let i = 0; i < n; i++) dream(t + 0.25 + i * 0.11, degree(i / 8) * 2, 0.026, 1.9, Math.sin(i * 1.4) * 0.7); },
  // Besonderheit je Raum, immer mit Einschlag
  special() {
    const t = now(); impact(t, 0.28); bright = 1;
    ({ 2: () => sweep(t, 1.8, 0.2, 260, 1500, { q: 2.5 }), 4: () => [0, 0.3, 0.55, 0.8].forEach((h, i) => fm(degree(h), 1, 3, t, 2.2, 0.06, (i - 1.5) * 0.5)), 5: () => [0.2, 0.4, 0.6, 0.8, 0.99].forEach((h, i) => fm(degree(h), 2.76, 2, t + i * 0.07, 1.1, 0.06, (i - 2) * 0.4, { to: 1.5 })),
      6: () => { fm(52, 0.71, 10, t, 2, 0.14, 0, { to: 2.2 }); sweep(t, 2, 0.14, 200, 5200, { q: 4 }); }, 7: () => { for (let i = 0; i < 14; i++) fm(degree((i % 6) / 6) * 2, 3, 3, t + 0.035 * i + i * i * 0.004, 0.1, 0.035, Math.sin(i) * 0.8); },
      8: () => { for (let i = 0; i < 9; i++) dream(t + i * 0.09, degree(0.1 + i * 0.1), 0.04, 2.4, Math.sin(i * 1.7) * 0.7); mist(t, 2, 0.08, 400, 2600); }, 10: () => { for (let i = 0; i < 4; i++) { deep(t + i * 0.7, rootOf(), 3, 0.3 - i * 0.05, 1.05, 0.5); fm(rootOf() * 4, 1.41, 2.6, t + i * 0.7, 2.8, 0.05, (i - 1.5) * 0.4); } }, 11: () => { sweep(t, 2.6, 0.16, 180, 2600, { q: 2, swell: true }); for (let i = 0; i < 10; i++) INSTRUMENTS.drop(degree(i / 10) * 2, t + 0.3 + i * 0.08, 0.04, Math.sin(i * 1.3) * 0.8, 0.9, fx); }, 9: () => { for (let i = 0; i < 6; i++) fm(degree(i / 6) * 2, 2, 1.2, t + i * 0.11, 2.6, 0.045, (i - 2.5) * 0.35, { soft: 0.03 }); deep(t + 0.66, rootOf(), 3, 0.34, 2, 0.6); } })[room]?.();
  },
  jackpot: () => { const t = now(); riser(); for (let i = 0; i < 24; i++) fm(degree((i % 8) / 8) * (i % 3 ? 1 : 2), 3.01, 2.5, t + i * 0.06, 0.6, 0.035, Math.sin(i * 1.3) * 0.8); },
};
/** Geräusch abspielen, Namen stehen in SOUNDS. Treffer und Fehlklicks bewegen auch die Musik */
export function snd(name, arg, how) {
  if (name === 'node') { bright = Math.min(1, bright + 0.12); } else if (name === 'finish') bright = Math.min(1, bright + 0.5);
  if (!AC) { if (!S.sound) return; try { setup(); tuneIn(); } catch { return; } }
  if (AC.state !== 'running') { AC.resume().catch(() => {}); if (AC.state !== 'running') return; }                 // sonst käme später alles auf einmal
  if (S.sound) SOUNDS[name]?.(arg, how); else if (name === 'finish') pump(AC.currentTime, 0.4); else if (name === 'miss') tapeStop();      // ohne Geräusche reagiert die Musik trotzdem
}
