// Spielt das Spiel im Zeitraffer, ohne Grafik, mit drei Spielertypen. Aufruf: node tester/simulation.mjs [Tage] [Durchläufe]
// Ausgabe: lesbare Zusammenfassung, dazu tester/protokolle/simulation.json für den Test-Agenten. Einkauf: src/klicker/strategie.js
import fs from 'node:fs';
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
let clock = 1.8e12; Date.now = () => clock;
const D = await import('../src/klicker/daten.js'), T = await import('../src/klicker/strategie.js'), DAYS = +process.argv[2] || 14, RUNS = +process.argv[3] || 3;
// sitz = Minuten je Sitzung am Tag, takt = Sekunden je Punkt, trifft = Anteil getroffener Punkte, kampf = dasselbe im Bosskampf, wo man aufpasst. Jeder fünfte Punkt ist groß
const TYPES = { gelegentlich: { sitz: [8, 8], takt: 0.75, trifft: 0.9, kampf: 0.97 }, normal: { sitz: [40, 25, 25], takt: 0.5, trifft: 0.95, kampf: 0.985 }, viel: { sitz: [60, 60, 60, 45], takt: 0.42, trifft: 0.97, kampf: 0.993 } };
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], min = (s) => (s < 6000 ? (s / 60).toFixed(0) + ' min' : (s / 3600).toFixed(1) + ' h');
let inst = 0;
async function life(P) {
  localStorage.d = {}; const G = await import('../src/klicker/spiel.js?n=' + inst++); G.load(); G.mergeCollection([]); G.enterRoom(2);
  let tap = 0, nr = 0, gold = false, rein = true, act = 0, wall = 0, pk = 30, gh = 50, buyT = 0, last = { t: 0, n: 'Start' }, owned = new Set(); const t0 = clock;
  const out = { tueren: {}, zuerst: {}, pausen: [], kaeufe: {}, tage: [], neustarts: [], wartezeit: 0 };
  const day = () => Math.floor(wall / 86400) + 1, fresh = (n) => { if (act - last.t > 600) out.pausen.push({ min: Math.round((act - last.t) / 60), nach: last.n, vor: n, tag: day() }); last = { t: act, n }; };
  out.pruef = { ja: 0, nein: 0 }; G.on('trial', (won, n) => { out.pruef[won ? 'ja' : 'nein']++; if (won) fresh('Prüfung ' + (n + 1)); });
  G.on('object', (r) => fresh('Objekt ' + r.name)); G.on('keeper', (l, jump) => { if (jump) fresh('Wächter ' + l); }); G.on('bought', (i, form) => { const n = D.MACHINES[i].n; if (!owned.has(i) || form > 1) fresh(n); owned.add(i); });
  const play = (sec) => {
    for (let t = 0; t < sec; t += 0.5) {
      act += 0.5; wall += 0.5; clock += 500; G.tick(0.5);
      for (tap += 0.5 / P.takt; tap >= 1; tap--) { nr++; if (nr % 5 === 1) { gold = Math.random() < G.pointRules().gold; } if (Math.random() > (G.fight ? P.kampf : P.trifft)) { G.miss(); rein = false; } else if (nr % 5) G.swipeNode({ gold }); else { G.swipeFinish({ gold, perfect: rein, size: 8 }); rein = true; } }
      if ((pk -= 0.5) < 0) { G.openPackage(); pk = (55 + Math.random() * 50) / G.packageRate(); }
      if ((gh -= 0.5) < 0) { if (Math.random() < 0.7) G.takeHand(); gh = (50 + Math.random() * 60) / G.eventRate(); }
      if (T.wantsTrial(G)) G.startTrial();
      if (!G.fight && G.canLeave()) { G.leaveChurch(); fresh('Pilgerfahrt ' + G.S.left); }      // Endspiel: durch das Tor und wieder hinein
      if (t % 2 === 0) {
        const k = T.nextCast(G); if (k) G.cast(k.id);
        for (let n = 0; n < 40; n++) { const b = T.nextBuy(G); if (!b || !b.go()) break; buyT = act; out.kaeufe[b.kind] = (out.kaeufe[b.kind] || 0) + 1; out.zuerst[b.name] ??= { akt: Math.round(act), tag: day() }; if (b.kind === 'room') { out.tueren[b.name] = { akt: Math.round(act), tag: day() }; fresh('Tür ' + b.name); G.enterRoom(G.S.rooms - 1); } else if (b.kind !== 'machine' && b.kind !== 'keeper') fresh(b.name); }
        if (act - buyT > 20) out.wartezeit += 2;
      }
      if (t % 10 === 0) { G.checkProgress(); T.tidyObjects(G); T.spendRelics(G, (n) => { out.zuerst[n] ??= { akt: Math.round(act), tag: day() }; fresh('Artefakt ' + n); }); if (T.wantsReboot(G)) { out.neustarts.push({ akt: Math.round(act), tag: day(), freq: G.freq(), plus: G.relicGain() }); G.reboot(G.S.reboots % 2 ? 'ignite' : 'seal'); T.spendRelics(G, (n) => { out.zuerst[n] ??= { akt: Math.round(act), tag: day() }; }); owned.clear(); fresh('Neustart'); G.enterRoom(G.S.rooms - 1); buyT = act; } }
    }
  };
  for (let d = 0; d < DAYS; d++) {
    const miss = D.OBJECTS.filter((r) => !G.S.relics[r.file]), pool = Math.random() < 0.75 && miss.length ? miss : D.OBJECTS; G.foundObject(pool[Math.floor(Math.random() * pool.length)].file);
    P.sitz.forEach((m, n) => { const stop = (d + n / P.sitz.length) * 86400; if (wall < stop) { const away = stop - wall; wall += away; clock += away * 1000; G.gain(G.rawSps() * Math.min(away, 8 * 3600) * G.offlineRate()); } play(m * 60); });
    const tot = G.rawSps() || 1, share = D.MACHINES.map((m, i) => [m.n, (G.machineSps(i) * G.globalMult()) / tot]).sort((a, b) => b[1] - a[1])[0];
    out.tage.push({ siegel: G.S.seals, log: +Math.log10(G.S.allTime + 1).toFixed(2), freq: G.S.best, objekte: Object.keys(G.S.relics).length, artefakte: Object.keys(G.S.art).length, wischanteil: +((G.clickValue() * 12 * 2) / (P.takt * 5) / Math.max(1, G.sps())).toFixed(2), staerkste: share[0], anteil: +share[1].toFixed(2), keeper: G.S.keeper });
  }
  out.nieGekauft = [...D.UPGRADES, ...D.SKILLS, ...D.ARTIFACTS, ...D.MACHINES].filter((q) => !out.zuerst[q.n]).map((q) => q.n); out.aktiv = act; out.warteAnteil = +(out.wartezeit / act).toFixed(2); out.sek = (clock - t0) / 1000;
  return out;
}
const all = {};
for (const [name, P] of Object.entries(TYPES)) {
  const runs = []; for (let i = 0; i < RUNS; i++) runs.push(await life(P)); all[name] = runs;
  console.log(`\n== ${name} (${P.sitz.join('+')} min am Tag, ${DAYS} Tage, Mitte aus ${RUNS} Durchläufen)`);
  for (const R of D.ROOMS.slice(3)) { const ok = runs.filter((r) => r.tueren[R.n]); console.log(`  ${R.n.padEnd(14)} ${ok.length === RUNS ? `Tag ${mid(ok.map((r) => r.tueren[R.n].tag))}, nach ${min(mid(ok.map((r) => r.tueren[R.n].akt)))} Spielzeit` : `nur in ${ok.length} von ${RUNS} erreicht`}`); }
  const p = runs.flatMap((r) => r.pausen).sort((a, b) => b.min - a.min); console.log(`  Durststrecken über 10 min ohne Neues: ${(p.length / RUNS).toFixed(1)} je Durchlauf. Längste: ${p.slice(0, 3).map((q) => `${q.min} min an Tag ${q.tag} (nach ${q.nach}, bis ${q.vor})`).join('; ') || 'keine'}`);
  console.log(`  Wartezeit ohne möglichen Kauf: ${Math.round(mid(runs.map((r) => r.warteAnteil)) * 100)} %. Neustarts: ${mid(runs.map((r) => r.neustarts.length))}, erster nach ${min(mid(runs.map((r) => r.neustarts[0]?.akt ?? 0)))}, letzter an Tag ${mid(runs.map((r) => r.neustarts.at(-1)?.tag ?? 0))}`);
  for (const d of [0, 2, 6, DAYS - 1].filter((x, i, a) => x < DAYS && a.indexOf(x) === i)) { const q = runs.map((r) => r.tage[d]); console.log(`  Ende Tag ${d + 1}: 10^${mid(q.map((x) => x.log))}, Frequenz ${mid(q.map((x) => x.freq))}, Objekte ${mid(q.map((x) => x.objekte))}, Artefakte ${mid(q.map((x) => x.artefakte))}, Prüfungen ${mid(q.map((x) => x.siegel))}, Wischen bringt ${mid(q.map((x) => x.wischanteil))}x der Maschinen, stärkste: ${q[0].staerkste} ${Math.round(q[0].anteil * 100)} %`); }
  const never = runs[0].nieGekauft.filter((n) => runs.every((r) => r.nieGekauft.includes(n))); console.log(`  Nie erreicht oder gekauft (${never.length}): ${never.slice(0, 14).join(', ')}${never.length > 14 ? ' …' : ''}`);
}
const dir = new URL('./protokolle/', import.meta.url); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(new URL('simulation.json', dir), JSON.stringify(all));
