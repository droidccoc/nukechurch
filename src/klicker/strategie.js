// Wie eine vernünftige Person einkauft. Benutzen der Autopilot im Spiel (autopilot.js) und die Simulation (tester/simulation.mjs).
// G = spiel.js, wird übergeben, damit die Simulation mehrere Spielstände nebeneinander rechnen kann.
import { ARTIFACTS, MACHINES, MAX_LEVEL, OBJECTS, ROOMS, SKILLS, TRIAL, TWINS, UPGRADES } from './daten.js';

/* ============ ANTEIL DER SIGNALE, DEN EIN KAUF HÖCHSTENS KOSTEN DARF ============ */
const SHARE = { keeper: 0.12, skill: 0.3, upgrade: 0.6, machine: 1 };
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
/** Lohnt sich ein Neustart? */
const prizes = (n) => { let t = 0; for (let i = 0; i < n; i++) t += TRIAL.relics(i); return t; };          // Reliquien aus Prüfungen zählen beim Vergleich nicht mit
export const wantsReboot = (G) => G.relicGain() >= Math.max(4, Math.max(0, G.S.firmware - prizes(G.S.seals)) * (G.S.reboots > 6 ? 0.3 : 0.6)) && G.S.run / Math.max(1, G.sps()) > 900;
/** Reliquien ausgeben: erst entdecken, sonst die billigste Stufe. found(name) wird je neuem Artefakt gerufen */
export function spendRelics(G, found) {
  for (let n = 0; n < 400; n++) {
    const free = G.relicsFree(), c = G.discoverCost(); if (c !== undefined && free >= c) { const a = G.discover(); found?.(a.n); continue; }
    if (c !== undefined && c < free * 3) return;
    const a = ARTIFACTS.filter((q) => G.art(q.id) && !G.artFull(q) && G.artCost(q) <= free).sort((x, y) => G.artCost(x) - G.artCost(y))[0]; if (!a) return; G.artUp(a.id);
  }
}
/** Doppelte, Zwillinge und Weihrauch. Nur für die Simulation, im echten Spiel entscheidet das der Mensch */
export function tidyObjects(G) {
  for (const f of [...G.S.doubles]) { const r = OBJECTS.find((o) => o.file === f); if (G.missing(r.r).length || G.S.relics[f] >= MAX_LEVEL) G.keepDouble(f); else G.mergeDouble(f); }
  for (const k of Object.keys(TWINS.need)) { while (G.S.twins[k] >= TWINS.need[k] && G.missing(k).length) G.summon(G.missing(k)[0].file); while (G.S.twins[k] >= TWINS.need[k] && TWINS.next[k]) G.fuseTwins(k); }
  for (const r of OBJECTS) G.levelUp(r);
}
