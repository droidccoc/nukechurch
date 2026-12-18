// Zufall beim Öffnen. Reine Funktionen ohne Oberfläche, damit man sie leicht prüfen kann.

/* ============ HIER STELLST DU DAS GLÜCK EIN ============ */
export const LUCK = {
  bonus: 0.15,         // je Päckchen ohne Episch oder Legendär steigt deren Chance um diesen Anteil (0 = aus)
  maxBonus: 2,         // höchstens so viel Aufschlag (2 = dreifache Chance)
  memory: 6,           // ist alles gefunden, wiederholen sich die letzten 6 Objekte nicht
};
/* ======================================================= */
export const LADDER = ['common', 'rare', 'epic', 'legendary'];
const HIGH = new Set(['epic', 'legendary']);

const secure = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
function weighted(list, weight, random) {
  let x = random() * list.reduce((s, e) => s + weight(e), 0);
  for (const e of list) if ((x -= weight(e)) < 0) return e;
  return list[list.length - 1];
}

/** Zieht ein Objekt: erst die Seltenheit nach Gewicht, dann gleichmäßig ein Objekt daraus.
    Solange etwas fehlt, kommen nur neue Objekte. luck = { dry, recent } wird mitgeführt und zurückgegeben. */
export function draw(items, rarities, owned, luck = {}, random = secure) {
  const dry = luck.dry || 0, recent = luck.recent || [];
  let pool = items.filter((i) => !owned.has(i.file));
  if (!pool.length) pool = items.filter((i) => !recent.includes(i.file));
  if (!pool.length) pool = items;
  const boost = 1 + Math.min(LUCK.maxBonus, dry * LUCK.bonus);
  const rarity = weighted(LADDER.filter((r) => pool.some((i) => i.rarity === r)), (r) => rarities[r].weight * (HIGH.has(r) ? boost : 1), random);
  const choice = pool.filter((i) => i.rarity === rarity), item = choice[Math.floor(random() * choice.length)];
  return { item, luck: { dry: HIGH.has(rarity) ? 0 : dry + 1, recent: [...recent, item.file].slice(-LUCK.memory) } };
}

/** Plan fürs Antippen: beginnt immer bei Common und springt Stufe für Stufe bis zur echten Seltenheit.
    Gedacht fürs schnelle Tippen: 5 bis 8 je Stufe. Die Zahl schwankt, damit man das Ende nicht abzählen kann. */
export function tapPlan(rarity, random = secure) {
  return LADDER.slice(0, LADDER.indexOf(rarity) + 1).map((r) => ({ rarity: r, taps: 5 + Math.floor(random() * 4) }));
}
