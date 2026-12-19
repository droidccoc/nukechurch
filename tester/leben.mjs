// Ein Spielerleben im Zeitraffer, ohne Grafik. Benutzen simulation.mjs und zeitplan.mjs. Einkauf: src/klicker/strategie.js, Finger: mensch.mjs
// P.ohne schaltet einen Teil des Spiels ab (tippen, bosse, neustart, objekte, artefakte, faehigkeiten, offline, ziele, einkauf), um zu messen, was er bringt
import { begin, refill, take } from '../src/paeckchen.js';
import { HUMAN, buildHuman } from './mensch.mjs';
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
let clock = 1.8e12; Date.now = () => clock;
export const D = await import('../src/klicker/daten.js'); const T = await import('../src/klicker/strategie.js');
// sitz = Minuten je Sitzung am Tag, verteilt auf 16 Stunden. alle und kauf = alle so viele Sekunden so lange im Menü. bits, streu, sehen, wahl, patzer: siehe mensch.mjs
// typisch = Durchschnitt für Idle-Spiele: 5,3 Sitzungen zu 8 Minuten am Tag (GameAnalytics 2020, gameworldobserver.com). Die Werte der anderen Typen sind angenommen
export const TYPES = {
  gelegentlich: { sitz: [8, 8], alle: 60, kauf: 8, bits: 5.4, streu: 2.2, sehen: 0.37, wahl: 0.18, patzer: 0.02 },
  typisch: { sitz: [8, 8, 8, 8, 8], alle: 45, kauf: 6 },
  normal: { sitz: [40, 25, 25], alle: 45, kauf: 6 },
  viel: { sitz: [60, 60, 60, 45], alle: 30, kauf: 4, bits: 7.5, streu: 1.7, sehen: 0.28, wahl: 0.1, patzer: 0.005 },
};
let inst = 0; const TRIAL0 = { ...D.TRIAL };
export async function life(P, DAYS, stop = () => false) {
  Object.assign(D.TRIAL, TRIAL0, P.kampf);                   // P.kampf = Werte aus TRIAL zum Ausprobieren, ohne das Spiel zu ändern
  const no = (k) => P.ohne === k, human = buildHuman({ ...HUMAN, ...P });
  localStorage.d = {}; const G = await import('../src/klicker/spiel.js?n=' + inst++); G.load(); G.mergeCollection([]); G.enterRoom(2);
  let act = 0, shop = 5, menu = 0, wall = 0, pk = 30, gh = 50, buyT = 0, last = { t: 0, n: 'Start' }, owned = new Set(); const t0 = clock;
  const out = { marken: {}, tueren: {}, zuerst: {}, pausen: [], kaeufe: {}, tage: [], neustarts: [], wartezeit: 0 };
  const day = () => Math.floor(wall / 86400) + 1, fresh = (n) => { if (act - last.t > 600) out.pausen.push({ min: Math.round((act - last.t) / 60), nach: last.n, vor: n, tag: day() }); last = { t: act, n }; };
  out.pruef = { ja: 0, nein: 0 }; G.on('trial', (won, n) => { out.pruef[won ? 'ja' : 'nein']++; if (won) fresh('Prüfung ' + (n + 1)); });
  G.on('object', (r) => fresh('Objekt ' + r.name)); G.on('keeper', (l, jump) => { if (jump) fresh('Wächter ' + l); }); G.on('bought', (i, form) => { const n = D.MACHINES[i].n; if (!owned.has(i) || form > 1) fresh(n); owned.add(i); });
  const mark = (n) => { out.marken[n] ??= { akt: Math.round(act), tag: +(wall / 86400).toFixed(2) }; };
  const marks = () => { mark('Start'); G.S.owned.forEach((n, i) => { if (n) mark('Maschine ' + D.MACHINES[i].n); }); for (const n of [1, 5, 10, 20, 24, 30, 40, 60]) if (G.S.seals >= n) mark('Boss ' + n); const o = Object.keys(G.S.relics).length; for (const n of [1, 8, 16, 24, D.OBJECTS.length]) if (o >= n) mark('Objekte ' + n); if (G.S.reboots) mark('Neustart 1'); for (const n of [1, 10, D.ARTIFACTS.length]) if (Object.keys(G.S.art).length >= n) mark('Artefakte ' + n); for (const k of D.SKILLS) if (G.skillLevel(k)) mark('Fähigkeit ' + k.n); for (let n = 1; n <= Math.min(3, G.S.left || 0); n++) mark('Tor ' + n); for (let i = 3; i < G.S.rooms; i++) mark('Tür ' + D.ROOMS[i].n); };
  const play = (sec) => {
    human.reset();
    for (let t = 0; t < sec; t += 0.5) {
      act += 0.5; wall += 0.5; clock += 500; G.tick(0.5);
      if (menu > 0) menu -= 0.5; else if (!no('tippen') && (!P.anteil || G.fight || act % 60 < 60 * P.anteil)) for (let k = 0; k < 10; k++) human.step(0.05, G);        // im Menü gibt es keine Punkte
      const buyNow = (shop -= 0.5) <= 0 && !G.fight; if (buyNow) { shop = P.alle; menu = P.kauf; human.reset(); }
      if ((pk -= 0.5) < 0) { if (!no('objekte')) G.openPackage(); pk = (55 + Math.random() * 50) / G.packageRate(); }
      if ((gh -= 0.5) < 0) { if (Math.random() < 0.7) G.takeHand(); gh = (50 + Math.random() * 60) / G.eventRate(); }
      if (!no('bosse') && menu <= 0 && T.wantsTrial(G) && G.startTrial()) human.reset();
      if (!G.fight && G.canLeave()) { G.leaveChurch(); fresh('Pilgerfahrt ' + G.S.left); }      // Endspiel: durch das Tor und wieder hinein
      if (t % 2 === 0 && !no('faehigkeiten')) { const k = T.nextCast(G); if (k) G.cast(k.id); }
      if (buyNow) {
        for (let n = 0; n < 250; n++) { const b = no('einkauf') ? T.cheapBuy(G) : T.nextBuy(G); if (!b || !b.go()) break; buyT = act; out.kaeufe[b.kind] = (out.kaeufe[b.kind] || 0) + 1; out.zuerst[b.name] ??= { akt: Math.round(act), tag: day() }; if (b.kind === 'room') { out.tueren[b.name] = { akt: Math.round(act), tag: day() }; fresh('Tür ' + b.name); G.enterRoom(G.S.rooms - 1); } else if (b.kind !== 'machine' && b.kind !== 'keeper') fresh(b.name); }
        if (act - buyT > 60) out.wartezeit += P.alle;
        if (!no('ziele')) for (const v of G.vows()) G.keepVow(v.vow.id);
      }
      if (t % 10 === 0) { marks(); G.checkProgress(); if (!no('objekte')) T.tidyObjects(G); if (!no('artefakte')) T.spendRelics(G, (n) => { out.zuerst[n] ??= { akt: Math.round(act), tag: day() }; fresh('Artefakt ' + n); }); if (!no('neustart') && act >= (P.neustartAb || 0) && T.wantsReboot(G)) { out.neustarts.push({ akt: Math.round(act), tag: day(), freq: G.freq(), plus: G.relicGain() }); G.reboot(G.S.reboots % 2 ? 'ignite' : 'seal'); if (!no('artefakte')) T.spendRelics(G, (n) => { out.zuerst[n] ??= { akt: Math.round(act), tag: day() }; }); owned.clear(); fresh('Neustart'); G.enterRoom(G.S.rooms - 1); buyT = act; } }
    }
  };
  const packs = begin(0, false);                     // Päckchen nach Zeitplan, geöffnet wird am Anfang und am Ende jeder Sitzung
  const openPacks = () => { refill(packs, wall * 1000); while (packs.have && !no('objekte')) { take(packs, wall * 1000); const miss = D.OBJECTS.filter((r) => !G.S.relics[r.file]), pool = miss.length ? miss : D.OBJECTS; G.foundObject(pool[Math.floor(Math.random() * pool.length)].file); } };
  for (let d = 0; d < DAYS; d++) {
    P.sitz.forEach((m, n) => { const next = (d + (n / P.sitz.length) * (16 / 24)) * 86400; if (wall < next) { const away = next - wall; wall += away; clock += away * 1000; if (!no('offline')) G.gain(G.rawSps() * Math.min(away, 8 * 3600) * G.offlineRate()); } openPacks(); play(m * 60); openPacks(); });
    const tot = G.rawSps() || 1, share = D.MACHINES.map((m, i) => [m.n, (G.machineSps(i) * G.globalMult()) / tot]).sort((a, b) => b[1] - a[1])[0];
    out.tage.push({ siegel: G.S.seals, log: +Math.log10(G.S.allTime + 1).toFixed(2), freq: G.S.best, objekte: Object.keys(G.S.relics).length, artefakte: Object.keys(G.S.art).length, wischanteil: +((G.clickValue() * 12 * 2 * human.stats.hits) / (Math.max(1, human.stats.sec) * 5) / Math.max(1, G.sps())).toFixed(2), staerkste: share[0], anteil: +share[1].toFixed(2), keeper: G.S.keeper });
    marks(); if (stop(out.marken)) break;
  }
  out.nieGekauft = [...D.UPGRADES, ...D.SKILLS, ...D.ARTIFACTS, ...D.MACHINES].filter((q) => !out.zuerst[q.n]).map((q) => q.n); out.aktiv = act; out.tippen = { ...human.stats }; out.warteAnteil = +(out.wartezeit / act).toFixed(2); out.sek = (clock - t0) / 1000;
  return out;
}
