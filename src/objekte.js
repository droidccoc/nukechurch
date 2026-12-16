// Alle Objekte, ihre Seltenheit und die Wartezeit. Die Modelle liegen in public/models/.
// Achtung: file nicht nachträglich umbenennen, daran erkennt der Spielstand gefundene Objekte.

/* ============ HIER PFLEGST DU DEINE OBJEKTE ============ */
// rarity: 'common' | 'rare' | 'epic' | 'legendary'
// Reihenfolge = Reihenfolge im Keller, immer zwei stehen sich gegenüber
export const ITEMS = [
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
export const RARITIES = {
  common:    { label: 'Common',    color: '#cfd8e6', dark: '#4a5163', weight: 60 },
  rare:      { label: 'Rare',      color: '#4aa8ff', dark: '#1f4aa8', weight: 25 },
  epic:      { label: 'Epic',      color: '#e571c4', dark: '#5b2a9e', weight: 10 },
  legendary: { label: 'Legendary', color: '#ffcf24', dark: '#a87412', weight: 5 },
};
export const COOLDOWN_MS = 24 * 60 * 60 * 1000;
/* ======================================================== */
