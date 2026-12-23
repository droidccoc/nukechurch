// Alle Objekte, ihre Seltenheit und die Wartezeit. Die Modelle liegen in public/models/.
// Achtung: file nicht nachträglich umbenennen, daran erkennt der Spielstand gefundene Objekte.

/* ============ HIER PFLEGST DU DEINE OBJEKTE ============ */
// rarity: 'common' | 'rare' | 'epic' | 'legendary'
// tilt (freiwillig) = Neigung nach vorn im Bogenmaß, damit man zum Beispiel den Ring von SATURN sieht
// Reihenfolge = Reihenfolge im Keller, immer zwei stehen sich gegenüber
export const ITEMS = [
  { name: 'DOMEHEAD', file: 'objekt01.glb', rarity: 'common' },
  { name: 'NIGHTKAT', file: 'objekt02.glb', rarity: 'common' },
  { name: 'SPHINXER', file: 'objekt03.glb', rarity: 'common' },
  { name: 'MELTDOWN', file: 'objekt04.glb', rarity: 'common' },
  { name: 'HEADPHONES', file: 'headphones.glb', rarity: 'common' },
  { name: 'KIMBOE', file: 'kimboe.glb', rarity: 'common' },
  { name: 'DRIVEBYER', file: 'drivebyer.glb', rarity: 'common' },
  { name: 'WASTER', file: 'waster.glb', rarity: 'common' },
  { name: 'HEINZER', file: 'heinzer.glb', rarity: 'common' },
  { name: 'SKYDISC', file: 'skydisc.glb', rarity: 'common' },
  { name: 'LOTTO', file: 'lotto.glb', rarity: 'common' },
  { name: 'ORB OF FES', file: 'orb-of-fes.glb', rarity: 'common' },
  { name: 'SATURN', file: 'saturn.glb', rarity: 'common', tilt: 0.42 },
  { name: 'SKYORB', file: 'skyorb.glb', rarity: 'common' },
  { name: 'BRINE', file: 'brine.glb', rarity: 'common' },
  { name: 'ELASTE', file: 'elaste.glb', rarity: 'common' },
  { name: 'SHROOMWITCH', file: 'objekt05.glb', rarity: 'rare' },
  { name: 'STICKERBOMB', file: 'objekt06.glb', rarity: 'rare' },
  { name: 'PRISM EYE', file: 'objekt07.glb', rarity: 'rare' },
  { name: 'HEART', file: 'heart.glb', rarity: 'rare' },
  { name: 'TYSON', file: 'tyson.glb', rarity: 'rare' },
  { name: 'DOXXER', file: 'doxxer.glb', rarity: 'rare' },
  { name: 'SPIRAL OF DEATH', file: 'spiral-of-death.glb', rarity: 'rare' },
  { name: 'NEOGEO', file: 'neogeo.glb', rarity: 'rare' },
  { name: 'IFLY', file: 'ifly.glb', rarity: 'rare' },
  { name: 'HORSEPLAY', file: 'horseplay.glb', rarity: 'rare' },
  { name: 'RED CARILLON', file: 'red-carillon.glb', rarity: 'rare' },
  { name: 'FIVE TOWERS', file: 'five-towers.glb', rarity: 'rare' },
  { name: 'PORK PYRAMID', file: 'objekt08.glb', rarity: 'epic' },
  { name: 'WIRED SAINT', file: 'objekt09.glb', rarity: 'epic' },
  { name: 'DATASWORLD', file: 'datasworld.glb', rarity: 'epic' },
  { name: 'SWAG DOGGER', file: 'swag-dogger.glb', rarity: 'epic' },
  { name: 'FASTCAR', file: 'fastcar.glb', rarity: 'epic' },
  { name: 'MOOHER', file: 'mooher.glb', rarity: 'epic' },
  { name: 'HALO ENGINE', file: 'objekt10.glb', rarity: 'legendary' },
  { name: 'ZYRIOUS', file: 'zyrious.glb', rarity: 'legendary' },
];
export const RARITIES = {
  common:    { label: 'Common',    color: '#cfd8e6', dark: '#4a5163', weight: 60 },
  rare:      { label: 'Rare',      color: '#4aa8ff', dark: '#1f4aa8', weight: 25 },
  epic:      { label: 'Epic',      color: '#e571c4', dark: '#5b2a9e', weight: 10 },
  legendary: { label: 'Legendary', color: '#ffcf24', dark: '#a87412', weight: 5 },
};
// Wartezeit vor jedem Päckchen in Minuten: das erste 5 min nach dem Start, das nächste 10 min später und so weiter.
// Danach kommt jeden Tag um daily Uhr (Ortszeit des Geräts) ein neues
// stack = so viele können bereitliegen, dann steht die Uhr, bis man eins öffnet
export const PACKAGES = { minutes: [5, 10, 30, 60, 3 * 60, 6 * 60], daily: 9, stack: 2 };
/* ======================================================== */
