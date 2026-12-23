// Alle Spielwerte an einem Ort: Räume, Maschinen, Wächter, Fähigkeiten, Objekte, Artefakte, Notizen, Erfolge.
// Aufbau nach dem Vorbild von Tap Titans 2: Der eigene Wächter und die Maschinen steigen endlos auf und machen an festen Stufen Sprünge,
// die Frequenz misst, wie weit ein Durchlauf gekommen ist, ein Neustart bringt dafür Reliquien, und Reliquien holen und stärken Artefakte, die für immer bleiben.
// Zahlen hier ändern, um das Spiel leichter oder schwerer zu machen. Texte im Spiel sind englisch wie der Rest der App.
import { ITEMS, RARITIES } from '../objekte.js';

/* ============ RÄUME ============ */
// Reihenfolge = Reihenfolge beim Freischalten. cost = Signale, die der Wächter für die Tür will, ask = was er sagt. Aussehen: raeume.js
// Besonderheit des Klickziels: burst = jeder n-te Klick zählt mult-fach | heat = schnelles Klicken heizt bis max-fach auf | chord = jeder n-te Klick bringt sec Sekunden Ertrag
// grow = jedes fehlerfreie Muster öffnet ein Blatt, jedes Blatt zählt per Muster extra | align = jedes n-te Muster zählt mult-fach und gibt Energie
// melt = nach n Klicks zählt sec Sekunden lang jeder Klick mult-fach | wheel = jeder n-te Klick dreht das Rad, odds = [Faktor, Gewicht]
export const ROOMS = [
  { n: 'Church', cost: 0, color: '#a8dcf5' },                                       // Hauptraum: hier sind die Türen und das tägliche Päckchen
  { n: 'Crypt', cost: 0, color: '#8ff0e0' },                                        // Sammlungsraum
  { n: 'Ossuary', cost: 0, color: '#9fd8ea', target: 'The Ribcage', d: 'The whole room breathes. Something warm is glowing between the ribs.',
    burst: { every: 3, mult: 4 }, word: 'EXHALE', meter: 'Exhale', rule: 'Every 3rd big point opens the ribs and counts 4 times.' },
  { n: 'Server Room', ask: 'The cables in there are still warm. Feed me, and I will let you feel them.', cost: 3e9, color: '#6f8fe0', target: 'The Gyre', d: 'The racks were set into the old window frames. At their centre the arches never stopped turning.',
    heat: { max: 4, perClick: 0.035, cool: 0.11 }, meter: 'Heat', rule: 'Fast taps heat the arches. At full heat everything counts 4 times.' },
  { n: 'Organ Chamber', ask: 'Father Albin gave me this key. He said: only for those who are loud enough.', cost: 3e10, color: '#ffcf6a', target: 'The Helix', d: 'Father Albin wired the organ to the reactor. It plays by itself at night.',
    chord: { every: 3, sec: 2.5 }, word: 'CHORD', meter: 'Chord', rule: 'Every 3rd big point is a chord and brings 2.5 seconds of all machines.' },
  { n: 'Culture Vault', ask: 'It is still raining behind me. Pay for the umbrella.', cost: 1e13, color: '#b49cf0', target: 'The Drop', d: 'Rain from the first night still hangs in here. It never dried.',
    burst: { every: 4, mult: 15 }, word: 'DIVISION', meter: 'Division', rule: 'With every 4th big point the drop divides and counts 15 times.' },
  { n: 'Reactor Nave', ask: 'You should not go in there. But everyone has a price, and this is mine.', cost: 1e16, color: '#ff7a4a', target: 'The Core', d: 'Nineteen rods stand in a ring and keep something asleep. It turns over when you knock.',
    melt: { every: 7, sec: 8, mult: 6 }, word: 'MELTDOWN', meter: 'Meltdown', rule: 'After 7 big points the core melts down: for 8 seconds everything counts 6 times.' },
  { n: 'Halo Chapel', ask: 'I have been standing here for twelve years. Make it worth it.', cost: 2e19, color: '#ff8ad6', target: 'The Wheel', d: 'A window with no glass left, only the light. It kept turning after the last mass.',
    wheel: { every: 4, odds: [[4, 50], [10, 30], [25, 15], [100, 5]] }, word: 'SPIN', meter: 'Spin', rule: 'Every 4th big point spins the wheel: 4, 10, 25 or 100 times the point.' },
  { n: 'Thorn Garden', ask: 'It grew out of the last wreath. It drinks signals now. Bring it something.', cost: 1e25, color: '#b6f05a', target: 'The Rose', d: 'Somebody forgot to water the altar flowers for twelve years. They did not mind.',
    grow: { max: 10, per: 1 }, word: 'FULL BLOOM', meter: 'Petals', rule: 'Every clean big point opens a petal, up to 10. Each petal adds the point once more. Missing closes half of them.' },
  { n: 'Star Vault', ask: 'The last door. Above the roof there is another roof, and I have the only ladder.', cost: 1e33, color: '#e6ecff', target: 'The Orrery', d: 'The dome was painted over so often that the stars became real.',
    align: { every: 6, mult: 25, energy: 20 }, word: 'ALIGNMENT', meter: 'Planets', rule: 'Every 6th big point aligns the planets: it counts 25 times and gives you 20 energy.' },
  { n: 'Bell Foundry', ask: 'They melted every bell in the zone and cast one. It has not rung yet. Make it ring.', cost: 1e42, color: '#f0a878', target: 'The Great Bell', d: 'The furnace never went out. Bronze still drips from the ceiling like warm rain.',
    melt: { every: 5, sec: 10, mult: 8 }, word: 'THE BELL TOLLS', meter: 'Toll', rule: 'After 5 big points the great bell tolls: for 10 seconds everything counts 8 times.' },
  { n: 'Drowned Baptistry', ask: 'Below the font the water goes on and on. Nobody came back up. Pay, and I will hold your hand.', cost: 3e45, color: '#4ae0c0', target: 'The Font', d: 'The font overflowed the night the plant burned. Now the chapel lies under clear, glowing water.',
    burst: { every: 5, mult: 40 }, word: 'OVERFLOW', meter: 'Overflow', rule: 'Every 5th big point the font overflows and counts 40 times.' },
];
// Reihenfolge der Räume: LOOKS[Stelle] = Bauplan (alter Platz). Halo Chapel und Star Vault kommen zuletzt.
// Preise bleiben an der Stelle, Aussehen, Musik, Wächter und Besonderheit wandern mit dem Raum. Andere Dateien schreiben ihre Tabellen nach Bauplan und holen sie mit byRoom.
export const LOOKS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 11, 7, 9];
const PLACE = []; LOOKS.forEach((d, p) => { PLACE[d] = p; });
{ const cost = ROOMS.map((r) => r.cost), plan = ROOMS.slice(); ROOMS.length = 0; LOOKS.forEach((d, p) => ROOMS.push({ ...plan[d], cost: cost[p], look: d })); }
/** Tabelle nach Bauplan in Tabelle nach Stelle umschreiben */
export function byRoom(t) { const o = Array.isArray(t) ? [] : {}; for (const k of Object.keys(t)) { const p = PLACE[k]; o[p ?? k] = t[k]; } return o; }
export const CRYPT = 1;

/* ============ PREISE DER TÜREN ============ */
// cost = Signale für den zweiten bis letzten Raum. Nach einer Wiederbelebung geht man zurück in den ersten Raum und kauft die Türen neu.
// Ausgemessen mit tester/anteile.mjs (21.12.2026, acht Leben, 40 Minuten am Tag): erstes Öffnen ungefähr nach 20 min, 1,4 h, 4 h, 9 h, 19 h, 40 h, 66 h, 96 h und 121 h Spielzeit,
// also an Tag 0, 2, 6, 14, 28, 60, 99, 144 und 182 (sechs Monate). Schon kleine Änderungen verschieben alles stark, danach immer neu messen.
// Die Preise oben in ROOMS gelten nicht mehr.
// first und payback passen die Maschinen des neuen Raums an die eigene Stärke an: Die erste kostet first Sekunden Einnahmen und bezahlt sich in payback Sekunden ab.
// gift: Jede geöffnete Tür macht alles für immer um gift stärker, auch wenn man sie nach einer Wiederbelebung noch einmal öffnet. Es multipliziert sich
export const DOOR = { gift: 0.1, cost: [1.2e7, 2.5e14, 1e25, 2e35, 1e46, 1e60, 1e78, 1e100, 1e120], first: 60, payback: 800 };
ROOMS.forEach((R, r) => { if (r > 2) R.cost = DOOR.cost[r - 3]; });

/* ============ MASCHINEN ============ */
// c = Grundkosten, p = Signale pro Sekunde je Stück. Reihenfolge nicht ändern und neue nur hinten anhängen, sonst passen alte Spielstände nicht.
export const COST_STEP = 1.15;
export const MACHINES = [
  { room: 2, n: 'Candle Diode', c: 15, p: 0.1, d: 'Flickers without any power.' },
  { room: 2, n: 'Geiger Rosary', c: 100, p: 1, d: 'Clicks with every prayer.' },
  { room: 2, n: 'Altar Bot', c: 1100, p: 8, d: 'Satin outside, cables inside.' },
  { room: 2, n: 'Tube Confessional', c: 12000, p: 47, d: 'It confesses back.' },
  { room: 2, n: 'Fader Organ', c: 130000, p: 260, d: 'Mixes the Sunday mass on its own.' },
  { room: 3, n: 'Glowing Rosette', c: 1.4e6, p: 1400, d: 'A window that shines at night.' },
  { room: 3, n: 'Dosimeter Choir', c: 2e7, p: 7800, d: 'Hundreds of pearls beep in harmony.' },
  { room: 3, n: 'Cooling Font', c: 3.3e8, p: 44000, d: 'Baptism in blue light.' },
  { room: 3, n: 'Bell Tower Antenna', c: 5.1e9, p: 260000, d: 'Broadcasts across the exclusion zone.' },
  { room: 3, n: 'Sarcophagus Cathedral', c: 7.5e10, p: 1.6e6, d: 'A church inside a church inside a church.' },
  { room: 2, n: 'Grave Light', c: 5000, p: 22, d: 'The same light for twelve years.' },
  { room: 2, n: 'Bone Relay', c: 60000, p: 160, d: 'Old ribs conduct surprisingly well.' },
  { room: 2, n: 'Death Bell', c: 7e5, p: 1000, d: 'Rings when nobody pulls.' },
  { room: 2, n: 'Crypt Warden', c: 9e6, p: 5500, d: 'Counts along, very quietly.' },
  { room: 3, n: 'Coil Tower', c: 8e6, p: 4500, d: 'Blows warm air towards Morningstar-4.' },
  { room: 3, n: 'Tape Drive', c: 1e8, p: 22000, d: 'Winds through every sermon since 1986.' },
  { room: 3, n: 'Coolant Knot', c: 1.5e9, p: 1.2e5, d: 'Pumps holy water in circles.' },
  { room: 3, n: 'Quantum Lattice', c: 2e10, p: 7e5, d: 'On and off at the same time.' },
  { room: 4, n: 'Bellows', c: 4e9, p: 2.2e5, d: 'Breathes by itself.' },
  { room: 4, n: 'Pipe Register', c: 4e10, p: 1.1e6, d: 'Plays notes only dosimeters hear.' },
  { room: 4, n: 'Choir Machine', c: 4e11, p: 6e6, d: 'Three voices, one wire.' },
  { room: 4, n: 'Carillon Reactor', c: 5e12, p: 4e7, d: 'Every chime a tiny fission.' },
  { room: 5, n: 'Dew Lamp', c: 3e13, p: 1.4e8, d: 'Leans towards whoever looks at it.' },
  { room: 5, n: 'Drip Line', c: 3e14, p: 8e8, d: 'One more drop every night.' },
  { room: 5, n: 'Ripple Dish', c: 3e15, p: 5e9, d: 'Its waves never reach the edge.' },
  { room: 5, n: 'Mother Drop', c: 4e16, p: 3e10, d: 'Remembers the first signal.' },
  { room: 6, n: 'Pilot Light', c: 4e16, p: 5e10, d: 'Must never go out. Nobody knows why.' },
  { room: 6, n: 'Rod Cluster', c: 5e17, p: 3.5e11, d: 'Seven candles that cannot be lit.' },
  { room: 6, n: 'Pressure Bell', c: 6e18, p: 2.5e12, d: 'Holds its breath since 01:23.' },
  { room: 6, n: 'Containment Ring', c: 7e19, p: 1.8e13, d: 'Keeps the inside in. Mostly.' },
  { room: 7, n: 'Petal Lamp', c: 8e19, p: 3e13, d: 'Opens when the bass drops.' },
  { room: 7, n: 'Mirror Saint', c: 9e20, p: 2e14, d: 'Dances as soon as you look away.' },
  { room: 7, n: 'Strobe Rosary', c: 1e22, p: 1.4e15, d: 'One prayer per beat.' },
  { room: 7, n: 'Last Halo', c: 1.2e23, p: 1e16, d: 'It fits everyone.' },
  { room: 8, n: 'Moss Pump', c: 5e25, p: 1.5e18, d: 'Drinks from below.' },
  { room: 8, n: 'Briar Coil', c: 8e26, p: 1.2e19, d: 'Do not shake its hand.' },
  { room: 8, n: 'Glass Bud', c: 1.2e28, p: 9e19, d: 'Opens only for an audience.' },
  { room: 8, n: 'Green Cathedral', c: 2e29, p: 7e20, d: 'Grown, not built.' },
  { room: 9, n: 'Pocket Comet', c: 5e33, p: 1.5e24, d: 'Comes back every eleven seconds.' },
  { room: 9, n: 'Moon Dial', c: 1e35, p: 1.4e25, d: 'Tells the time on the other side.' },
  { room: 9, n: 'Sextant Saint', c: 2e36, p: 1.4e26, d: 'Knows where you left your keys.' },
  { room: 9, n: 'Last Constellation', c: 5e37, p: 1.6e27, d: 'Looks a little like you.' },
  { room: 10, n: 'Clapper Heart', c: 2e42, p: 6e32, d: 'Beats once a year, very loudly.' },
  { room: 10, n: 'Crucible Choir', c: 5e43, p: 6e33, d: 'Sings while it pours.' },
  { room: 10, n: 'Bronze Rain', c: 1e45, p: 6e34, d: 'Never lands. Always warm.' },
  { room: 10, n: 'Thousand-Bell Tower', c: 3e46, p: 7e35, d: 'Each bell remembers a name.' },
  { room: 11, n: 'Drowned Candle', c: 6e45, p: 1.8e35, d: 'Burns better underwater.' },
  { room: 11, n: 'Holy Siphon', c: 1.8e47, p: 2.1e36, d: 'Drinks the light, gives it back blessed.' },
  { room: 11, n: 'Pearl Diver', c: 6e48, p: 2.4e37, d: 'Has not taken a breath in twelve years.' },
  { room: 11, n: 'Font of Fonts', c: 1.8e50, p: 2.7e38, d: 'Every drop is a smaller font.' },
];
{ const tier = {}, seen = {}; MACHINES.forEach((m) => (tier[m.room] ??= []).push([m.c, m.p]));      // Preise bleiben an der Stelle
  MACHINES.forEach((m) => { const k = (seen[m.room] = (seen[m.room] || 0) + 1) - 1, p = PLACE[m.room]; if (p !== m.room) [m.c, m.p] = tier[p][k]; m.room = p; }); }
// Reihenfolge in der Liste eines Raums: nach Preis
export const inRoom = (r) => MACHINES.map((m, i) => i).filter((i) => MACHINES[i].room === r).sort((a, b) => MACHINES[a].c - MACHINES[b].c);
// Maschinen entwickeln sich: ab so vielen Stück erreichen sie die nächste Form (Aussehen: maschinen.js). RESONANCE = Bonus je Form der beiden Nachbarn in der Liste
export const EVOLVE = [1, 10, 25, 50, 100, 150, 200, 300], FORMS = ['Seed', 'Orbit', 'Root', 'Twin', 'Crown', 'Shell', 'Cord', 'Ascended'], RESONANCE = 0.03;
MACHINES.forEach((m) => { if (m.room === 2) m.p *= 0.1; });       // die ersten Maschinen helfen nur mit, am Anfang soll man durch die eigenen Wächterstufen vorankommen
export const formOf = (n) => EVOLVE.filter((e) => n >= e).length;
// Sprünge: an jeder Stufe aus at wird die Maschine mult-mal so stark, danach alle every Stück weiter, ohne Ende
export const MILE = { at: [10, 25], every: 25, mult: 2 };
export const milesOf = (n) => MILE.at.filter((a) => n >= a).length + Math.max(0, Math.floor((n - MILE.at.at(-1)) / MILE.every));
export const nextMile = (n) => MILE.at.find((a) => a > n) ?? MILE.at.at(-1) + (Math.floor((n - MILE.at.at(-1)) / MILE.every) + 1) * MILE.every;
/** Letzter Sprung davor, für den Fortschrittsbalken */
export const lastMile = (n) => (n < MILE.at.at(-1) ? MILE.at.filter((a) => a <= n).at(-1) || 0 : MILE.at.at(-1) + Math.floor((n - MILE.at.at(-1)) / MILE.every) * MILE.every);
/* Gaben: Ab dem zweiten Sprung (25 Stück) stärkt eine Maschine mit jedem weiteren Sprung auch alles andere. [Wert, Prozent je Sprung]
   Werte: all = alles | swipe = Wischer | gold = goldene Muster | crit = Chance auf 10-fach | mach = alle Maschinen */
const GIFTS = [['swipe', 15], ['mach', 6], ['gold', 12], ['all', 4], ['crit', 0.4]];
export const giftOf = (i) => GIFTS[i % GIFTS.length];
export const giftSteps = (n) => Math.max(0, milesOf(n) - 1);
export const STAT = { all: (v) => `everything +${v} %`, swipe: (v) => `taps +${v} %`, mach: (v) => `all machines +${v} %`, gold: (v) => `golden points +${v} %`, crit: (v) => `critical chance +${v} %`, energy: (v) => `energy +${v} % faster` };

/* ============ WÄCHTER (DU) ============ */
// Der Spieler selbst. Stufe = Wischstärke, alle jump Stufen wird sie mult-mal so groß, und Wischer bekommen pct Prozent der Signale pro Sekunde dazu (höchstens pctMax).
// Ab Stufe drive + jump treibt er auch die Maschinen an. damp: wie stark Kombo, Gold und Treffer auf diesen Anteil wirken (0 bis 1), tap: ebenso für Tipp-Boni aus Objekten, ghost: Wert eines unsichtbaren Tipps.
// Ab dem offenen Raum late sinkt der Anteil je Raum auf das fade-Fache, damit am Ende die Maschinen mehr tragen.
// Gemessen am 21.12.2026: Tippen bringt mit fade 0.25 und late 8 in der Mitte etwa 41 % und am Ende etwa 34 % der Signale, vorher (0.58 und 9) etwa 43 % und 43 %
export const KEEPER = { base: 80, step: 1.4, jump: 10, mult: 2, pct: 0.65, pctMax: 32, fade: 0.25, late: 8, damp: 0.2, drive: 30, tap: 0.4, ghost: 0.6 };
// Wer weg ist, bekommt rate der Einnahmen, und ab dem offenen Raum from je Raum per mehr. So tragen die Maschinen das späte Spiel
export const AWAY = { rate: 0.5, from: 8, per: 1.5 };
// Obergrenzen, damit hoch verbesserte Objekte nichts sprengen: Energie und Dauer der Fähigkeiten höchstens so viel mal, kritische Treffer höchstens so viel Prozent
export const LIMIT = { energy: 2, skill: 1.5, crit: 30 };
/* Fähigkeiten: at = Stufe des Wächters, ab der man sie kaufen kann, energy = Energie je Einsatz, cost = Signale für Stufe 1, step = Preis je weiterer Stufe, sec = Dauer.
   power(l) = Wirkung auf Stufe l */
export const ENERGY = { max: 100, perSec: 0.25, perSwipe: 0.6 };
export const SKILLS = [
  { id: 'thunder', n: 'Thunder', icon: 'M13 2L5 13h5l-2 9 9-12h-5z', at: 8, energy: 25, cost: 3e3, step: 40, sec: 0, color: '#8fd0ff', power: (l) => 40 + 5 * (l - 1), d: (p) => `Strikes at once for ${p} taps.` },
  { id: 'choir', n: 'Choir of Hands', icon: 'M7 21v-5L4 11l2-1 2 3V5h2v6V3h2v8V4h2v8V6h2v9l-2 6z', at: 16, energy: 35, cost: 1e5, step: 60, sec: 20, color: '#c9b4ff', power: (l) => 3 + 0.3 * (l - 1), d: (p) => `Unseen hands send ${p} light taps per second for 20 s.` },
  { id: 'gold', n: 'Golden Hour', icon: 'M12 3l2.6 5.6 6 .7-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.400 9.300l6-.7z', at: 26, energy: 40, cost: 1e7, step: 80, sec: 20, color: '#ffd84a', power: (l) => 1.5 + 0.08 * (l - 1), d: (p) => `Every point is golden for 20 s, worth x${p}.` },
  { id: 'drive', n: 'Overdrive', icon: 'M3 14a9 9 0 0118 0M12 14l5-6M4 19h16', at: 38, energy: 50, cost: 2e9, step: 100, sec: 25, color: '#ff8a6a', power: (l) => 3 + 0.12 * (l - 1), d: (p) => `All machines run x${p} for 25 s.` },
];

/* ============ FREQUENZ ============ */
// Wie weit ein Durchlauf gekommen ist, gemessen an seinen Signalen: eine Stufe je Faktor 10^(1/FREQ.per). Alle FREQ.gift Stufen fällt ein Päckchen mit Weihrauch
export const FREQ = { per: 5, gift: 5, incense: 4 };

/* ============ OBJEKTE ============ */
// Jedes Objekt aus Daily Package gibt dauerhaft einen Bonus. Zuordnung über den Dateinamen, v = Prozent je Stufe.
// fx: sps | click | room (m = Nummer des Raums, alle Maschinen darin) | clickSps | event | pkg | offline | crit | skill (Fähigkeiten wirken länger) | energy (Energie lädt schneller)
const BONUS = {
  'objekt01.glb': { fx: 'sps', v: 5 }, 'objekt02.glb': { fx: 'click', v: 10 }, 'objekt03.glb': { fx: 'sps', v: 5 }, 'objekt04.glb': { fx: 'sps', v: 8 },
  'headphones.glb': { fx: 'room', m: 4, v: 15 }, 'kimboe.glb': { fx: 'click', v: 10 }, 'drivebyer.glb': { fx: 'sps', v: 5 }, 'waster.glb': { fx: 'room', m: 2, v: 15 },
  'heinzer.glb': { fx: 'sps', v: 5 }, 'skydisc.glb': { fx: 'room', m: 3, v: 15 }, 'objekt05.glb': { fx: 'room', m: 2, v: 30 }, 'objekt06.glb': { fx: 'room', m: 5, v: 30 },
  'objekt07.glb': { fx: 'room', m: 6, v: 30 }, 'heart.glb': { fx: 'clickSps', v: 0.1 }, 'tyson.glb': { fx: 'click', v: 25 }, 'doxxer.glb': { fx: 'room', m: 3, v: 30 },
  'spiral-of-death.glb': { fx: 'event', v: 15 }, 'neogeo.glb': { fx: 'room', m: 7, v: 30 }, 'objekt08.glb': { fx: 'pkg', v: 20 }, 'objekt09.glb': { fx: 'offline', v: 15 },
  'datasworld.glb': { fx: 'clickSps', v: 0.2 }, 'swag-dogger.glb': { fx: 'crit', v: 3 }, 'objekt10.glb': { fx: 'skill', v: 25 }, 'zyrious.glb': { fx: 'energy', v: 25 },
  'lotto.glb': { fx: 'pkg', v: 8 }, 'orb-of-fes.glb': { fx: 'click', v: 10 }, 'saturn.glb': { fx: 'sps', v: 8 }, 'skyorb.glb': { fx: 'room', m: 5, v: 15 },
  'fastcar.glb': { fx: 'energy', v: 15 }, 'mooher.glb': { fx: 'offline', v: 15 }, 'ifly.glb': { fx: 'sps', v: 15 }, 'horseplay.glb': { fx: 'click', v: 20 },
  'brine.glb': { fx: 'sps', v: 8 }, 'elaste.glb': { fx: 'click', v: 10 }, 'red-carillon.glb': { fx: 'crit', v: 2 }, 'five-towers.glb': { fx: 'skill', v: 10 },
};
const DUP = { common: 8, rare: 20, epic: 45, legendary: 90 };                       // Weihrauch für einen eingeschmolzenen Zwilling. Preis der Stufen: OBJ
export const RARITY = Object.fromEntries(Object.entries(RARITIES).map(([k, r]) => [k, { ...r, dup: DUP[k] }]));
export const OBJECTS = ITEMS.map((item) => ({ ...item, r: item.rarity, ...(BONUS[item.file] || { fx: 'sps', v: 2 }) }));
/* Objekte wie die Ausrüstung in Tap Titans: Weihrauch hebt die Stufe, ein Doppelter gibt einen Stern. Je Stern sind perStar Stufen mehr erlaubt.
   level = Bonus je Stufe, star = Bonus je weiterem Stern, cost = Weihrauch für die zweite Stufe, grow = Anstieg */
export const MAX_LEVEL = 10;                                                     // höchste Stufe eines Objekts
// Objekte steigen nur mit Doppelten: need = so viele Doppelte kostet Stufe 2, 3, … 10. grow = so viel mal stärker je Stufe. swap = Weihrauch für ein Doppeltes nach Wahl
export const OBJ = { grow: 1.4, need: [1, 1, 2, 2, 3, 3, 4, 5, 6], swap: { common: 12, rare: 20, epic: 35, legendary: 60 } };
// Sets aus vier Objekten: two und four = Bonus ab zwei und ab vier gefundenen. Werte wie bei STAT
export const SETS = [
  { n: 'Night Shift', files: ['objekt02.glb', 'drivebyer.glb', 'waster.glb', 'headphones.glb'], two: ['swipe', 20], four: ['swipe', 80] },
  { n: 'Old Signals', files: ['objekt01.glb', 'heinzer.glb', 'skydisc.glb', 'neogeo.glb'], two: ['mach', 15], four: ['mach', 60] },
  { n: 'Meltdown Crew', files: ['objekt04.glb', 'kimboe.glb', 'tyson.glb', 'objekt06.glb'], two: ['gold', 40], four: ['gold', 150] },
  { n: 'Third Eye', files: ['objekt03.glb', 'objekt07.glb', 'objekt05.glb', 'spiral-of-death.glb'], two: ['crit', 3], four: ['crit', 7] },
  { n: 'Wired Faith', files: ['objekt08.glb', 'objekt09.glb', 'heart.glb', 'doxxer.glb'], two: ['all', 10], four: ['all', 40] },
  { n: 'Lucky Stars', files: ['lotto.glb', 'orb-of-fes.glb', 'saturn.glb', 'skyorb.glb'], two: ['gold', 30], four: ['gold', 100] },
  { n: 'Wild Herd', files: ['fastcar.glb', 'mooher.glb', 'ifly.glb', 'horseplay.glb'], two: ['mach', 20], four: ['mach', 80] },
  { n: 'Radiant Order', files: ['datasworld.glb', 'swag-dogger.glb', 'objekt10.glb', 'zyrious.glb'], two: ['all', 50], four: ['all', 200] },
  { n: 'Salt City', files: ['brine.glb', 'elaste.glb', 'red-carillon.glb', 'five-towers.glb'], two: ['swipe', 15], four: ['swipe', 60] },
];
export const CANDLE = { cost: 25, sec: 600, mult: 2 };   // Kerze aus Weihrauch: mult-fach auf alles, sec Sekunden lang
export const DROP = { object: 0.05, signals: 0.65 };     // Inhalt kleiner Päckchen: Anteil Objekt, Anteil Signale, der Rest ist Weihrauch

/* ============ KLICKEN ============ */
// Signale gibt es nur fürs Antippen der Punkte (Aussehen: punkte.js). node = Wert eines kleinen Punkts, finish = Wert eines großen (jeder fünfte), perfect = Faktor, wenn dazwischen nichts danebenging.
// life = Sekunden, bis ein Punkt verschwindet, gold = Anteil goldener Runden, sweet = deren Faktor, slack = wie weit man danebenliegen darf (1 = normal).
// Kombo: full füllt sie, jedes Muster zählt combo (goldene und fehlerfreie mehr), dann ist alles max-fach. keep = Sekunden Pause, bevor sie abfällt. miss = Anteil, der nach einem Fehler bleibt.
export const TAP = { node: 1, finish: 2.5, perfect: 1.5, life: 3, gold: 0.12, sweet: 5, slack: 1, combo: 3, full: 30, max: 3, keep: 2.8, miss: 0.7 };

/* ============ ALTAR ============ */
// Objekte auf dem Altar kreisen um das Klickziel. Ihr Bonus zählt boost-fach, und nach charge Mustern geben sie power Treffer auf einmal.
export const ALTAR = { boost: 3, slots: [0, 8, 16], charge: { common: 6, rare: 7, epic: 9, legendary: 11 }, power: { common: 6, rare: 10, epic: 16, legendary: 25 } };   // slots = so viele Objekte braucht man für Platz 1, 2, 3

/* ============ NEUSTART, RELIQUIEN, ARTEFAKTE ============ */
/* Wiederbelebung bei Maria: ab REBOOT_AT Signalen in einem Durchlauf. Jede bringt genau ein zufälliges Artefakt, ein neues oder ein schon gefundenes, das dann stärker wird.
   Es steigt um eine Stufe je RISE.per Frequenzen (also je Zehnfaches an Signalen) über der Marke der letzten Wiederbelebung, am Anfang ab RISE.from. Wer weiter kommt, bekommt mehr Stufen auf einmal.
   fresh = Wahrscheinlichkeit für ein neues, solange welche fehlen
   steady: Wer wieder so weit kommt wie beim letzten Mal, bekommt immer mindestens eine Stufe je steady Zehnerpotenzen. Die Marke steigt dabei um push solcher Schritte je Stufe.
   push klein halten: Bei 0,8 kam man nach dem Zurücksetzen der Räume in einem Probelauf von Tag 61 bis 144 nicht zur nächsten Wiederbelebung (gemessen 20.12.2026) */
export const REBOOT_AT = 1e8;
export const RISE = { from: 35, per: 5, fresh: 0.65, steady: 20, push: 0.3 };
/* Jede Stufe jedes Artefakts macht zusätzlich alles ART.grow-mal so stark. v = Wirkung je Stufe, max = höchste Stufe (ohne max endlos), first = kann schon das erste sein */
// Dazu macht jede Stufe alles grow-mal so stark, und das multipliziert sich: So wird jede Wiederbelebung spürbar, ab der Mitte trägt sie das Spiel
export const ART = { grow: 1.4 };
const p100 = (x) => Math.round(x * 100);
export const ARTIFACTS = [
  { id: 'finger', n: 'Holy Finger', v: 0.5, first: true, d: (x) => `Taps +${p100(x)} %` },
  { id: 'flame', n: 'Eternal Flame', v: 0.8, first: true, d: (x) => `All machines +${p100(x)} %` },
  { id: 'coin', n: 'Last Offering', v: 0.4, first: true, d: (x) => `Everything +${p100(x)} %` },
  { id: 'book', n: 'Book of Static', v: 0.04, max: 5, d: (x) => `Bosses leave an object ${p100(x)} % more often` },
  { id: 'honey', n: 'Amber Drop', v: 0.3, d: (x) => `Golden points +${p100(x)} %` },
  { id: 'hand', n: 'Third Hand', v: 0.5, max: 6, d: (x) => `An unseen hand sends ${x} taps per second` },
  { id: 'luck', n: 'Splinter of Luck', v: 3, max: 6, d: (x) => `Critical chance +${x} %` },
  { id: 'nail', n: 'Glass Nail', v: 1, d: (x) => `Critical points count ${10 + x} times` },
  { id: 'radio', n: 'Open Frequency', v: 0.3, max: 5, d: (x) => `The cross appears ${p100(x)} % more often` },
  { id: 'grave', n: 'Buried Savings', v: 1, max: 8, d: (x) => `Every revival starts with ${['0', '10K', '100K', '1M', '10M', '100M', '1B', '10B', '100B'][x]} signals` },
  { id: 'sleep', n: 'Long Sleep', v: 0.3, max: 5, d: (x) => `Earnings while away +${p100(x)} %` },
  { id: 'cell', n: 'Holy Battery', v: 0.3, max: 5, d: (x) => `Energy fills ${p100(x)} % faster` },
  { id: 'glass', n: 'Slow Hourglass', v: 0.2, max: 5, d: (x) => `Abilities last ${p100(x)} % longer` },
  { id: 'storm', n: 'Storm Jar', v: 0.5, d: (x) => `Thunder +${p100(x)} %` },
  { id: 'bead', n: 'Endless Rosary', v: 0.5, max: 6, d: (x) => `A full combo counts ${x} times more` },
  { id: 'smoke', n: 'Silver Censer', v: 0.4, max: 5, d: (x) => `Incense +${p100(x)} %` },
  { id: 'post', n: 'Zone Stamp', v: 0.25, max: 5, d: (x) => `Atoms appear ${p100(x)} % more often` },
  { id: 'saw', n: 'Discount Saint', v: 0.06, max: 7, d: (x) => `Machines cost ${p100(x)} % less` },
  { id: 'shrine', n: 'Third Candle', v: 0.5, max: 6, d: (x) => `The altar counts ${x} times more` },
  { id: 'crown', n: 'Crown of Wires', v: 0.3, d: (x) => `Your keeper's taps and abilities +${p100(x)} %` },
];

/* ============ PRÜFUNGEN: KAMPF GEGEN EINEN WÄCHTER ============ */
// Endloses Ziel wie die Bosse in Tap Titans: In sec Sekunden so viele Signale erwischen, wie der Wächter Kraft hat. Die Kraft wächst je Sieg um grow, ab der Prüfung deep nur noch um growDeep.
// heal = Anteil der Kraft je Sekunde, den sich der Wächter zurückholt, slip = Anteil, den er bekommt, wenn man abrutscht. Unter der halben Kraft wird er wütend:
// dann kommt nur noch rage-fach durch, und die Muster sind die schwersten. Mit jeder Runde durch alle Wächter wachsen heal und slip um round.
// cap = so viel seiner Kraft nimmt ihm ein einzelner Treffer höchstens, graze = dasselbe für jeden Knoten unterwegs. So dauert jeder Kampf mehrere Muster.
// pace = so viele einfache Treffer je Sekunde nimmt die Chancen-Anzeige am Anfang an, danach zählt das eigene Tempo (S.pace). even = Tempo, ab dem cap und graze genau gelten, darunter dürfen Treffer mehr abziehen.
// fall = Wahrscheinlichkeit, dass der Kampf beim ersten, zweiten und dritten Fehler (danebentippen oder Punkt verpassen) sofort verloren ist.
// after Niederlagen am selben Wächter: er ist müde, heal und slip wirken nur noch mercy-fach, bis er besiegt ist.
// Ab der Prüfung soft wächst die Kraft nur noch um growSoft, damit der Übergang zu deep keine Wand ist.
// Ab soft wächst der Boss mit deiner Stärke mit: blend = Anteil, der sich nach dir richtet (0 fest, 1 ganz nach dir), aim = Siegchance, auf die er sich einstellt.
// Der feste Anteil folgt ab soft einer ruhigen Kurve (refGrow je Prüfung, ab calm nur noch refCalm, damit die Pilgerfahrten endlos weitergehen) statt der steilen Kurve oben.
// rest = Sekunden Pause nach einem Sieg ab soft, damit ein starker Moment nicht zu vielen Siegen auf einmal führt. Die Uhr läuft auch, wenn man nicht spielt. Bei 1200 schaffte man mit einer
// Sitzung von 40 Minuten am Tag nur rund zwei Siege und erreichte das Tor in 420 Tagen nicht, darum 480 (gemessen 21.12.2026).
// Ab der Prüfung late wächst die Kraft um growLate je Sieg, sonst laufen die Siege nach dem letzten Raum davon.
// Ein Sieg bringt mit der Wahrscheinlichkeit box ein Päckchen mit einem Objekt, das oben in der Kirche wartet, sonst loot Sekunden Einnahmen.
// from = Frequenz, ab der die erste Prüfung wartet, wait = Pause in Sekunden nach einer Niederlage
export const TRIAL = { sec: 90, pace: 6, even: 11, fall: [0.1, 0.3, 1], heal: 0.002, slip: 0.012, rage: 0.85, round: 0.1, life: 3.4, cap: 0.035, graze: 0.009, hp: 4e3, grow: 8, after: 2, mercy: 0.5, soft: 24, growSoft: 5, blend: 0.9, aim: 2.6, rest: 480, refGrow: 2.5, calm: 90, refCalm: 1.3, deep: 32, growDeep: 2.2, late: 50, growLate: 5, from: 25, wait: 45, box: 0.2, loot: 600 };
export const trialPower = (n) => TRIAL.hp * TRIAL.grow ** Math.min(n, TRIAL.soft) * TRIAL.growSoft ** Math.max(0, Math.min(n, TRIAL.deep) - TRIAL.soft) * TRIAL.growDeep ** Math.max(0, Math.min(n, TRIAL.late) - TRIAL.deep) * TRIAL.growLate ** Math.max(0, n - TRIAL.late);
export const trialRoom = (n) => 2 + (n % (ROOMS.length - 2));                                     // welcher Wächter zur wievielten Prüfung kommt
export const TAUNT = byRoom({ 2: 'Breathe with me, if you can keep up.', 3: 'My arches turn faster than your finger.', 4: 'Play louder than me. Nobody has.', 5: 'I will simply divide.', 6: 'Careful. I am still hot.', 7: 'Dance until the light gives in.', 8: 'Hold still. It only hurts for twelve years.', 9: 'I have watched you since before you were born.', 10: 'Ring me, little bell. Ring me harder.', 11: 'Hold your breath. I can hold mine forever.' });
// Drei Bosse je Raum, nach Bauplan. Die erste Runde kommt der Wächter selbst, dann seine zweite und dritte Gestalt (form 1 und 2 sehen anders aus).
const BOSS_PLAN = {
  2: [['The Ribkeeper'], ['Marrow Twin', 'Two of us breathe. Only one of us needs to.'], ['Ossuary Saint', 'Every bone in here once held a prayer. Now they hold me.']],
  3: [['The Rack Warden'], ['Fan Choir', 'Listen. Ten thousand fans, one hymn.'], ['Kernel Abbot', 'I am the last process they never killed.']],
  4: [['The Organist'], ['Bellows Twin', 'Breathe in. I will breathe out for you.'], ['Echo of Father Albin', 'He played until the keys glowed. So will you.']],
  5: [['The Rainkeeper'], ['Umbrella Widow', 'I folded the sky. It was not enough.'], ['First Night', 'I am the rain that never dried.']],
  6: [['The Rodkeeper'], ['Core Sister', 'I am warm all the way through.'], ['Nineteenth Rod', 'Eighteen of us sleep. I do not.']],
  7: [['The Halokeeper'], ['Wheel Bride', 'Round and round. Your luck belongs to me.'], ['Last Mass', 'The light kept turning. So do I.']],
  8: [['The Gardener'], ['Briar Mother', 'Every thorn is one of my daughters.'], ['Wreath King', 'I grew out of a funeral and I liked it.']],
  9: [['The Ladderkeeper'], ['Comet Twin', 'I come back every eleven seconds.'], ['Painted Sky', 'They painted over me so often that I became real.']],
  10: [['The Founder'], ['Clapper', 'Hit me. I love the sound.'], ['The Great Bell', 'When I ring, the whole zone wakes up.']],
  11: [['The Ferryman'], ['Pearl Widow', 'Hold your breath with me.'], ['The Deep Font', 'Nobody came back up. Stay.']],
};
export const BOSSES = byRoom(BOSS_PLAN);
/** Boss der Prüfung n: Raum r, Gestalt v (0 bis 2), Name und Spruch */
export const trialBoss = (n) => { const r = trialRoom(n), v = Math.floor(n / (ROOMS.length - 2)) % 3, [name, say] = BOSSES[r][v]; return { r, v, name, say: say || TAUNT[r] }; };
export const BYE = byRoom({ 2: 'The ribs will hold your place.', 3: 'I will keep the cables warm.', 4: 'The last note stays in the air for you.', 5: 'Take the umbrella. It rains in there too.', 6: 'I will watch the core. Go.', 7: 'The light stays on. It always does.', 8: 'I will grow over your footprints.', 9: 'Look up now and then.', 10: 'I will keep the furnace burning for you.', 11: 'Dry your hands before you touch anything.' });

/* ============ GELÜBDE: DREI AUFGABEN AM TAG ============ */
// key = Zähler im Spielstand, n = wie oft, from = ab so vielen gewonnenen Prüfungen möglich. Jede gibt Weihrauch und Reliquien, alle drei zusammen für immer perDay Prozent auf alles
// Ab dem dritten offenen Raum ist jeden Tag eine Quest in einem anderen Raum dabei als dem hintersten (room: true)
export const VOWS = { count: 3, incense: 20, sec: 300, perDay: 3 };      // Belohnung je Quest: Weihrauch und sec Sekunden Einnahmen, perDay = Prozent für immer, wenn alle drei geschafft sind
export const VOW_LIST = [
  { id: 'lines', key: 'clicks', n: 90, t: 'Hit 90 big points' }, { id: 'gold', key: 'sweets', n: 10, t: 'Hit 10 big golden points' }, { id: 'hand', key: 'ghosts', n: 3, t: 'Touch 3 crosses' },
  { id: 'cast', key: 'casts', n: 12, t: 'Use 12 abilities' }, { id: 'buy', key: 'bought', n: 200, t: 'Buy 200 machines' }, { id: 'trance', key: 'trances', n: 8, t: 'Reach a full combo 8 times' },
  { id: 'pack', key: 'packages', n: 6, t: 'Catch 6 atoms' }, { id: 'room', key: 'roomHits', n: 60, room: true, t: 'Hit 60 big points in another room' }, { id: 'trial', key: 'seals', n: 1, from: 1, t: 'Win a trial' }, { id: 'reboot', key: 'reboots', n: 1, from: 2, t: 'Revive once' },
];

/* ============ DAS ENDE ============ */
// Was das große Tor verlangt: alle Räume offen, so viele gewonnene Prüfungen, alle Objekte gefunden. gift = Faktor auf alles, wenn man einmal draußen war
// Endspiel: Nach jedem Verlassen der Kirche (Pilgerfahrt) schließt sich das Tor wieder mit höheren Zielen.
// trials = Prüfungen fürs erste Mal, more = so viele mehr je Pilgerfahrt, clean = fehlerfreie Siege je Pilgerfahrt, gift = alles zählt so oft mehr je Pilgerfahrt
// trials: Ab etwa 90 Tagen gewinnt man mit 40 Minuten 4 bis 5 Prüfungen am Tag (Pause rest nach jedem Sieg). 960 ergibt ungefähr Tag 270, also rund drei Monate nach dem letzten Raum (gemessen 21.12.2026)
export const GOAL = { trials: 960, more: 16, clean: 5, gift: 2, giftMax: 12 };
export const OUTSIDE = [
  'The gate was never locked. It was only heavy.', 'Outside it smells of rain and cold metal.', 'Behind you every letter is still burning.',
  'Ten keepers stand in the doorway. They do not follow. They wave.', 'For the first time in twelve years you hear nothing hum.', 'The light stays on. Somebody has to open the package tomorrow.',
];

/* ============ KAPITEL ============ */
export const CHAPTERS = [
  { at: 0, n: 'I', s: 'Afterglow', color: '#a8dcf5' }, { at: 1e6, n: 'II', s: 'Half-Life of the Saints', color: '#c3e648' },
  { at: 1e9, n: 'III', s: 'The Radiant Parish', color: '#e58ad0' }, { at: 1e11, n: 'IV', s: 'Meltdown', color: '#ff9a4a' },
];

/* ============ UPGRADES ============ */
// room = in welchem Raum das Upgrade angeboten wird; ohne room überall
// Maschinen und Wischstärke steigen über Stufen (MILE, KEEPER), hier stehen nur einmalige Verbesserungen
export const UPGRADES = [];
// eigene Upgrades je Raum. feat = ändert die Besonderheit des Raums. Die Kennungen r1 bis r3 stammen aus alten Spielständen.
[
  ['r0', 2, 1e5, 'Warm Hands', 'Taps x2', { click: 2 }], ['r0', 2, 1e7, 'Second Pulse', 'Taps x2', { click: 2 }], ['r0', 2, 5e7, 'High Mass', 'All machines in the ossuary send twice as much.', { room: 2, mult: 2 }],
  ['r1', 2, 5e5, 'Wet Season', 'An exhale counts 8 times.', { feat: { mult: 8 } }], ['r1', 2, 4e6, 'Deep Roots', 'All machines in the ossuary send twice as much.', { room: 2, mult: 2 }], ['r1', 2, 2e7, 'Restless Sleep', 'The ribs open at every 2nd big point.', { feat: { every: 2 } }],
  ['r2', 3, 5e7, 'Overclocking', 'At full heat everything counts 8 times.', { feat: { max: 8 } }], ['r2', 3, 2.5e8, 'Second Spin', 'All machines in the server room send twice as much.', { room: 3, mult: 2 }], ['r2', 3, 1.25e9, 'Heat Trap', 'The arches cool down much slower.', { feat: { cool: 0.05 } }],
  ['r3', 4, 2e10, 'Full Organ', 'A chord brings 5 seconds of all machines.', { feat: { sec: 5 } }], ['r3', 4, 1e11, 'Pure Tuning', 'All machines in the organ chamber send twice as much.', { room: 4, mult: 2 }], ['r3', 4, 5e11, 'Second Manual', 'Every 2nd big point is a chord.', { feat: { every: 2 } }],
  ['r4', 5, 2e13, 'Fresh Rain', 'A division counts 30 times.', { feat: { mult: 30 } }], ['r4', 5, 1e14, 'Warm Night', 'All machines in the culture vault send twice as much.', { room: 5, mult: 2 }], ['r4', 5, 5e14, 'Short Cycle', 'The drop divides at every 3rd big point.', { feat: { every: 3 } }],
  ['r5', 6, 2e16, 'Cracked Shield', 'A meltdown lasts 14 seconds.', { feat: { sec: 14 } }], ['r5', 6, 1e17, 'Second Shift', 'All machines in the reactor nave send twice as much.', { room: 6, mult: 2 }], ['r5', 6, 5e17, 'Short Fuse', 'The core melts down after 4 big points.', { feat: { every: 4 } }],
  ['r6', 7, 4e19, 'Loaded Wheel', 'The wheel lands on 25 and 100 much more often.', { feat: { odds: [[4, 25], [10, 35], [25, 28], [100, 12]] } }], ['r6', 7, 2e20, 'Afterparty', 'All machines in the halo chapel send twice as much.', { room: 7, mult: 2 }], ['r6', 7, 1e21, 'Oiled Axle', 'The wheel spins at every 3rd big point.', { feat: { every: 3 } }],
  ['r7', 8, 3e25, 'Deep Water', 'The rose opens up to 16 petals.', { feat: { max: 16 } }], ['r7', 8, 2e27, 'Second Spring', 'All machines in the thorn garden send twice as much.', { room: 8, mult: 2 }], ['r7', 8, 6e28, 'Thick Skin', 'Missing closes only one petal in five.', { feat: { keep: 0.8 } }],
  ['r8', 9, 3e33, 'Polished Lens', 'An alignment counts 60 times.', { feat: { mult: 60 } }], ['r8', 9, 3e35, 'Night Shift', 'All machines in the star vault send twice as much.', { room: 9, mult: 2 }], ['r8', 9, 1e37, 'Short Year', 'The planets align at every 4th big point.', { feat: { every: 4 } }],
  ['r9', 10, 3e42, 'Deep Tone', 'The bell tolls for 16 seconds.', { feat: { sec: 16 } }], ['r9', 10, 3e44, 'Fire Shift', 'All machines in the bell foundry send twice as much.', { room: 10, mult: 2 }], ['r9', 10, 1e46, 'Quick Bronze', 'The bell tolls after 3 big points.', { feat: { every: 3 } }],
  ['r10', 11, 9e45, 'Undertow', 'An overflow counts 80 times.', { feat: { mult: 80 } }], ['r10', 11, 9e47, 'Night Tide', 'All machines in the drowned baptistry send twice as much.', { room: 11, mult: 2 }], ['r10', 11, 3e49, 'High Tide', 'The font overflows at every 4th big point.', { feat: { every: 4 } }],
].forEach(([id, room, cost, n, d, fx], k) => UPGRADES.push({ id: `${id}_${k % 3}`, room, n, d, cost, req: (s) => s.rooms > room && s.clicks >= 7, fx }));
{ const tier = {}, seen = {}; UPGRADES.forEach((u) => (tier[u.room] ??= []).push(u.cost));      // wie bei den Maschinen
  UPGRADES.forEach((u) => { const k = (seen[u.room] = (seen[u.room] || 0) + 1) - 1, p = PLACE[u.room]; if (p !== u.room) u.cost = tier[p][k]; u.room = p; if (u.fx.room !== undefined) u.fx = { ...u.fx, room: PLACE[u.fx.room] }; const at = p; u.req = (s) => s.rooms > at && s.clicks >= 7; }); }

// Upgrades fürs Klicken, überall zu haben. tap = ändert einen Wert aus TAP
[[500, 7, 'Steady Hands', 'The combo waits 4.5 seconds before it drops.', { keep: 4.5 }], [25000, 30, 'Holy Eye', 'Golden points count 10 times.', { sweet: 10 }], [4e5, 80, 'Loose Wrist', 'Points are easier to hit.', { slack: 1.4 }], [2e7, 270, 'Trance', 'A full combo counts 5 times.', { max: 5 }],
].forEach(([cost, clicks, n, d, tap], k) => UPGRADES.push({ id: `t${k}`, n, d, cost, req: (s) => s.clicks >= clicks, fx: { tap } }));

/* ============ ERFOLGE ============ */
// t(s, g): s = Spielstand, g = Rechenhilfen aus spiel.js. Jeder Erfolg gibt +1 % auf alles.
// e = kleines Bild vor dem Namen
const mine = (s) => OBJECTS.filter((r) => s.relics[r.file]), sets = (s) => SETS.filter((q) => q.files.every((f) => s.relics[f])).length, most = (s) => Math.max(...s.owned);
export const ACH = [
  // Wischen
  { id: 'click1', e: '✨', n: 'First Signal', d: 'Hit a big point', t: (s) => s.clicks >= 1 },
  { id: 'click1k', e: '📿', n: 'Rosary', d: '300 big points', t: (s) => s.clicks >= 300 },
  { id: 'click2k', e: '🩹', n: 'Blisters', d: '2,000 big points', t: (s) => s.clicks >= 2000 },
  { id: 'click24k', e: '⏳', n: 'Half-Life', d: '8,000 big points', t: (s) => s.clicks >= 8000 },
  { id: 'click25k', e: '🦴', n: 'Worn to the Bone', d: '25,000 big points', t: (s) => s.clicks >= 25000 },
  { id: 'sweet1', e: '🟡', n: 'Glint', d: 'Hit a big golden point', t: (s) => s.sweets >= 1 },
  { id: 'sweet100', e: '👁️', n: 'Good Eye', d: 'Hit 40 big golden points', t: (s) => s.sweets >= 40 },
  { id: 'sweet400', e: '🏅', n: 'Midas Finger', d: 'Hit 400 big golden points', t: (s) => s.sweets >= 400 },
  { id: 'trance', e: '🌀', n: 'Trance', d: 'Reach a full combo', t: (s) => s.trances >= 1 },
  { id: 'trance50', e: '🫨', n: 'Deep Trance', d: 'Reach a full combo 50 times', t: (s) => s.trances >= 50 },
  { id: 'cast1', e: '⚡', n: 'Spark', d: 'Use an ability', t: (s) => s.casts >= 1 },
  { id: 'cast200', e: '🌩️', n: 'Weather Maker', d: 'Use 200 abilities', t: (s) => s.casts >= 200 },
  // Maschinen und Räume
  { id: 'mini50', e: '🤖', n: 'Altar Service', d: '50 Altar Bots', t: (s) => s.owned[2] >= 50 },
  { id: 'all10', e: '🪑', n: 'Fully Furnished', d: 'Every machine in the ossuary 10 times', t: (s) => MACHINES.every((m, i) => m.room !== 2 || s.owned[i] >= 10) },
  { id: 'own100', e: '🔩', n: 'Assembly Line', d: '100 of one machine', t: (s) => most(s) >= 100 },
  { id: 'own300', e: '🦾', n: 'Final Form', d: '300 of one machine', t: (s) => most(s) >= 300 },
  { id: 'buy1k', e: '🧾', n: 'Regular Customer', d: 'Buy 1,000 machines', t: (s) => s.bought >= 1000 },
  { id: 'buy20k', e: '🏭', n: 'Heavy Industry', d: 'Buy 20,000 machines', t: (s) => s.bought >= 20000 },
  { id: 'raum2', e: '🚪', n: 'Behind the Wall', d: 'Open the server room', t: (s) => s.top >= 4 },
  { id: 'raum3', e: '🗝️', n: 'Key Ring', d: 'Open four rooms', t: (s) => s.top >= 6 },
  { id: 'raum4', e: '🧹', n: 'Caretaker', d: 'Open every room', t: (s) => s.top >= ROOMS.length },
  { id: 'doors50', e: '🚪', n: 'Revolving Door', d: 'Open 50 doors', t: (s) => s.opened >= 50 },
  // Signale
  { id: 'sps1k', e: '💡', n: 'Faint Glow', d: '1,000 signals per second', t: (s, g) => g.sps() >= 1000 },
  { id: 'sps1m', e: '☢️', n: 'Cherenkov', d: '1 million signals per second', t: (s, g) => g.sps() >= 1e6 },
  { id: 'sps1t', e: '🌞', n: 'Second Sun', d: '1 trillion signals per second', t: (s, g) => g.sps() >= 1e12 },
  { id: 'tot1b', e: '💥', n: 'Criticality', d: '1 billion signals in total', t: (s) => s.allTime >= 1e9 },
  { id: 'tot1e20', e: '🌊', n: 'Flood', d: 'A number with 20 zeros in total', t: (s) => s.allTime >= 1e20 },
  { id: 'tot1e45', e: '🌌', n: 'Heat Death', d: 'A number with 45 zeros in total', t: (s) => s.allTime >= 1e45 },
  { id: 'freq50', e: '📻', n: 'Tuned In', d: 'Reach frequency 50', t: (s) => s.best >= 50 },
  { id: 'freq100', e: '📡', n: 'Upper Band', d: 'Reach frequency 100', t: (s) => s.best >= 100 },
  { id: 'freq200', e: '🛰️', n: 'Out of Range', d: 'Reach frequency 200', t: (s) => s.best >= 200 },
  { id: 'freq300', e: '👽', n: 'Somebody Answers', d: 'Reach frequency 300', t: (s) => s.best >= 300 },
  { id: 'keep100', e: '🧥', n: 'Ordained', d: 'Reach keeper level 100', t: (s) => s.keeper >= 100 },
  { id: 'keep300', e: '👑', n: 'High Keeper', d: 'Reach keeper level 300', t: (s) => s.keeper >= 300 },
  // Wächter
  { id: 'trial1', e: '🥊', n: 'Tested', d: 'Win a trial against a keeper', t: (s) => s.seals >= 1 },
  { id: 'trial8', e: '🎱', n: 'Once Around', d: 'Beat the keeper of every room', t: (s) => s.seals >= 10 },
  { id: 'trial25', e: '🛡️', n: 'Keeper of Keepers', d: 'Win 25 trials', t: (s) => s.seals >= 25 },
  { id: 'trial60', e: '🐉', n: 'Nothing Left to Fear', d: 'Win 60 trials', t: (s) => s.seals >= 60 },
  { id: 'clean', e: '🧊', n: 'Cold Hands', d: 'Win a trial without a miss', t: (s) => s.clean >= 1 },
  { id: 'close', e: '⏱️', n: 'Last Breath', d: 'Win a trial with less than 5 seconds left', t: (s) => s.close >= 1 },
  { id: 'again', e: '🐈‍⬛', n: 'Third Life', d: 'Beat a keeper who beat you twice', t: (s) => s.again >= 1 },
  // Sammlung
  { id: 'obj12', e: '🧺', n: 'Half the Parish', d: 'Find 12 objects', t: (s) => mine(s).length >= 12 },
  { id: 'rel24', e: '🏛️', n: 'Full Parish', d: `Find all ${OBJECTS.length} objects`, t: (s) => mine(s).length >= OBJECTS.length },
  { id: 'leg', e: '🪙', n: 'Golden Dust', d: 'Find a legendary object', t: (s) => mine(s).some((r) => r.r === 'legendary') },
  { id: 'star', e: '🌟', n: 'Polished', d: `Bring an object to level ${MAX_LEVEL}`, t: (s) => mine(s).some((r) => s.relics[r.file] >= MAX_LEVEL) },
  { id: 'set1', e: '🧩', n: 'Matching Set', d: 'Complete a set of objects', t: (s) => sets(s) >= 1 },
  { id: 'set6', e: '🧵', n: 'Nothing Missing', d: 'Complete every set', t: (s) => sets(s) >= SETS.length },
  { id: 'altar3', e: '🔺', n: 'Trinity', d: 'Three objects on the altar', t: (s) => s.altar?.length >= 3 },
  { id: 'candle', e: '🕯️', n: 'For Somebody', d: 'Light a candle', t: (s) => s.candle > 0 },
  { id: 'art1', e: '🏺', n: 'Something Old', d: 'Find an artifact', t: (s) => Object.keys(s.art).length >= 1 },
  { id: 'art10', e: '⚱️', n: 'Reliquary', d: 'Find 10 artifacts', t: (s) => Object.keys(s.art).length >= 10 },
  { id: 'art20', e: '🗿', n: 'Museum', d: 'Find all 20 artifacts', t: (s) => Object.keys(s.art).length >= ARTIFACTS.length },
  // Besuch
  { id: 'pk1', e: '📦', n: 'Mail from the Zone', d: 'Catch an atom', t: (s) => s.packages >= 1 },
  { id: 'pk50', e: '📬', n: 'Package Parish', d: 'Catch 50 atoms', t: (s) => s.packages >= 50 },
  { id: 'gh1', e: '🤲', n: 'Who Is There?', d: 'Touch a cross', t: (s) => s.ghosts >= 1 },
  { id: 'gh50', e: '🤝', n: 'Firm Handshake', d: 'Touch 50 crosses', t: (s) => s.ghosts >= 50 },
  { id: 'gl1', e: '😑', n: 'Eye Contact', d: 'Close the eye', t: (s) => s.glitches >= 1 },
  { id: 'gl100', e: '🫣', n: 'Staring Contest', d: 'Close the eye 100 times', t: (s) => s.glitches >= 100 },
  { id: 'vow1', e: '🙏', n: 'Kept My Word', d: 'Finish all quests of a day', t: (s) => s.vowDays >= 1 },
  { id: 'vow7', e: '📅', n: 'Seven Days', d: 'Finish all quests on 7 days', t: (s) => s.vowDays >= 7 },
  { id: 'vow30', e: '🌙', n: 'A Month of Nights', d: 'Finish all quests on 30 days', t: (s) => s.vowDays >= 30 },
  // Neustart und Ende
  { id: 'reboot1', e: '💧', n: 'Baptised', d: 'First revival', t: (s) => s.reboots >= 1 },
  { id: 'pilgrim2', e: '🥾', n: 'Pilgrim', d: 'Leave the church twice', t: (s) => s.left >= 2 },
  { id: 'pilgrim5', e: '🕊️', n: 'Long Road', d: 'Leave the church five times', t: (s) => s.left >= 5 },
  { id: 'reboot10', e: '🔁', n: 'Old Acquaintance', d: 'Revive 10 times', t: (s) => s.reboots >= 10 },
  { id: 'reboot25', e: '🖐️', n: 'Hand in Hand', d: 'Revive 25 times', t: (s) => s.reboots >= 25 },
  { id: 'seal', e: '🌱', n: 'Evergreen', d: 'Revive 50 times', t: (s) => s.reboots >= 50 },
  { id: 'ignite', e: '🔥', n: 'Once More', d: 'Revive 5 times', t: (s) => s.reboots >= 5 },
  { id: 'free', e: '🌅', n: 'Outside', d: 'Leave the church', t: (s) => s.left >= 1 },
];
