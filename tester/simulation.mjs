// Spielt das Spiel im Zeitraffer, ohne Grafik, mit vier Spielertypen. Aufruf: node tester/simulation.mjs [Tage] [Durchläufe]
// Ausgabe: lesbare Zusammenfassung, dazu tester/protokolle/simulation.json für den Test-Agenten. Spielertypen: leben.mjs
import fs from 'node:fs';
import { D, TYPES, life } from './leben.mjs';
const DAYS = +process.argv[2] || 14, RUNS = +process.argv[3] || 3;
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], min = (s) => (s < 6000 ? (s / 60).toFixed(0) + ' min' : (s / 3600).toFixed(1) + ' h');
const all = {};
for (const [name, P] of Object.entries(TYPES)) {
  const runs = []; for (let i = 0; i < RUNS; i++) runs.push(await life(P, DAYS)); all[name] = runs;
  console.log(`\n== ${name} (${P.sitz.join('+')} min am Tag, ${DAYS} Tage, Mitte aus ${RUNS} Durchläufen)`);
  for (const R of D.ROOMS.slice(3)) { const ok = runs.filter((r) => r.tueren[R.n]); console.log(`  ${R.n.padEnd(14)} ${ok.length === RUNS ? `Tag ${mid(ok.map((r) => r.tueren[R.n].tag))}, nach ${min(mid(ok.map((r) => r.tueren[R.n].akt)))} Spielzeit` : `nur in ${ok.length} von ${RUNS} erreicht`}`); }
  const tp = runs.map((r) => r.tippen); console.log(`  Tippen: ${mid(tp.map((q) => +(q.hits / q.sec).toFixed(2)))} Treffer je Sekunde, ${mid(tp.map((q) => +(100 * q.off / q.taps).toFixed(1)))} % daneben, ${mid(tp.map((q) => +(100 * q.late / (q.hits + q.late)).toFixed(1)))} % verpasst. Bosskämpfe: ${mid(runs.map((r) => Math.round(100 * r.pruef.nein / Math.max(1, r.pruef.ja + r.pruef.nein))))} % verloren`);
  const p = runs.flatMap((r) => r.pausen).sort((a, b) => b.min - a.min); console.log(`  Durststrecken über 10 min ohne Neues: ${(p.length / RUNS).toFixed(1)} je Durchlauf. Längste: ${p.slice(0, 3).map((q) => `${q.min} min an Tag ${q.tag} (nach ${q.nach}, bis ${q.vor})`).join('; ') || 'keine'}`);
  console.log(`  Wartezeit ohne möglichen Kauf: ${Math.round(mid(runs.map((r) => r.warteAnteil)) * 100)} %. Neustarts: ${mid(runs.map((r) => r.neustarts.length))}, erster nach ${min(mid(runs.map((r) => r.neustarts[0]?.akt ?? 0)))}, letzter an Tag ${mid(runs.map((r) => r.neustarts.at(-1)?.tag ?? 0))}`);
  for (const d of [0, 2, 6, DAYS - 1].filter((x, i, a) => x < DAYS && a.indexOf(x) === i)) { const q = runs.map((r) => r.tage[d]); console.log(`  Ende Tag ${d + 1}: 10^${mid(q.map((x) => x.log))}, Frequenz ${mid(q.map((x) => x.freq))}, Objekte ${mid(q.map((x) => x.objekte))}, Artefakte ${mid(q.map((x) => x.artefakte))}, Prüfungen ${mid(q.map((x) => x.siegel))}, Wischen bringt ${mid(q.map((x) => x.wischanteil))}x der Maschinen, stärkste: ${q[0].staerkste} ${Math.round(q[0].anteil * 100)} %`); }
  const never = runs[0].nieGekauft.filter((n) => runs.every((r) => r.nieGekauft.includes(n))); console.log(`  Nie erreicht oder gekauft (${never.length}): ${never.slice(0, 14).join(', ')}${never.length > 14 ? ' …' : ''}`);
}
const dir = new URL('./protokolle/', import.meta.url); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(new URL('simulation.json', dir), JSON.stringify(all));
