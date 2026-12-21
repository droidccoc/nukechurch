// Wie eine vernünftige Person einkauft. Benutzen der Autopilot im Spiel (autopilot.js) und die Simulation (tester/simulation.mjs).
// G = spiel.js, wird übergeben, damit die Simulation mehrere Spielstände nebeneinander rechnen kann.
import { MACHINES, OBJECTS, ROOMS, SKILLS, UPGRADES } from './daten.js';

/* ============ ANTEIL DER SIGNALE, DEN EIN KAUF HÖCHSTENS KOSTEN DARF ============ */
const SHARE = { keeper: 0.25, skill: 0.3, upgrade: 0.6, machine: 1 };
/* ================================================================================ */
/** Maschine, die sich am schnellsten bezahlt macht */
export function bestMachine(G) {
  let best = -1, q = 0; for (let i = 0; i < MACHINES.length; i++) { if (!G.unlocked(i)) continue; const v = G.baseSps(i) * G.machineMult(i) / G.cost(i, 1); if (v > q) { q = v; best = i; } }
  return best;
}
/** Nächster sinnvoller Kauf mit Signalen: { kind, name, go } oder null, wenn gerade nichts passt */
export function nextBuy(G) {
  const have = G.S.signals, R = ROOMS[G.S.rooms];
  if (R && have >= G.doorPrice()) return { kind: 'room', name: R.n, go: () => G.buyRoom() };
  if (R && R.cost <= have + G.sps() * 240) return null;                 // fast genug für die nächste Tür: sparen
  for (const k of SKILLS) if (G.S.keeper >= k.at && G.skillCost(k) <= have * SHARE.skill) return { kind: 'skill', name: k.n, go: () => G.skillUp(k.id) };
  if (G.keeperCost(1) <= have * SHARE.keeper) return { kind: 'keeper', name: 'Keeper', go: () => G.keeperUp(1) };
  for (const u of UPGRADES) if (!G.has(u.id) && u.req(G.S) && G.upCost(u) <= have * SHARE.upgrade && (u.room === undefined || u.room < G.S.rooms)) return { kind: 'upgrade', name: u.n, go: () => G.buyUpgrade(u.id) };
  const i = bestMachine(G); if (i >= 0 && G.cost(i, 1) <= have * SHARE.machine) return { kind: 'machine', name: MACHINES[i].n, go: () => G.buy(i, 1) };
  return null;
}
/** Zum Vergleich in der Simulation: kauft bei den Maschinen immer die billigste statt der, die sich am schnellsten bezahlt macht */
export function cheapBuy(G) {
  const b = nextBuy(G); if (b && b.kind !== 'machine') return b;
  let i = -1; for (let k = 0; k < MACHINES.length; k++) if (G.unlocked(k) && (i < 0 || G.cost(k, 1) < G.cost(i, 1))) i = k;
  return i >= 0 && G.cost(i, 1) <= G.S.signals ? { kind: 'machine', name: MACHINES[i].n, go: () => G.buy(i, 1) } : null;
}
/** Fähigkeit, die sich gerade lohnt, oder null */
export const nextCast = (G) => (G.S.energy < 60 ? null : SKILLS.filter((k) => G.skillLevel(k) && G.S.energy >= k.energy && !G.buffs.some((b) => b.id === 'skill-' + k.id)).pop() || null);
/** Prüfung nur, wenn die Kraft ungefähr reicht */
export const wantsTrial = (G) => G.trialReady() && G.trialOdds() >= 1.35;
/** Lohnt sich eine Wiederbelebung? Erst wenn der Durchlauf zäh wird und das Artefakt einen spürbaren Sprung macht.
 Nicht, wenn die nächste Tür in einer halben Stunde Einnahmen erreichbar ist: Die Räume gehen beim Wiederbeleben zurück auf Anfang, jede Tür schenkt vorher noch DOOR.gift */
export const wantsReboot = (G) => !(ROOMS[G.S.rooms] && ROOMS[G.S.rooms].cost <= G.S.signals + G.sps() * 1800) && G.riseLevels() >= Math.max(2, Math.min(G.riseBase(), Math.ceil(G.artLevels() * 0.08))) && G.S.run / Math.max(1, G.sps()) > 900;
/** Objekte verbessern. Nur für die Simulation, im echten Spiel entscheidet das der Mensch. Weihrauch geht in das Doppelte, das gerade zu einer Stufe fehlt */
export function tidyObjects(G) {
  for (const r of OBJECTS) while (G.levelUp(r));
  const r = OBJECTS.filter((o) => G.level(o) && G.dupNeed(o)).sort((a, b) => (G.dupNeed(a) - G.dups(a)) * G.swapCost(a) - (G.dupNeed(b) - G.dups(b)) * G.swapCost(b))[0]; if (r && G.swapDouble(r)) G.levelUp(r);
}
