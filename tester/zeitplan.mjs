// Wie lange braucht man für alles, und was spart am meisten Zeit? Aufruf: node tester/zeitplan.mjs [Durchläufe] [höchstens so viele Tage] [Namen mit Komma, sonst alle]
// Spielt mehrere Leben gleichzeitig, schaltet dabei je einen Teil des Spiels ab und schreibt tester/protokolle/zeitplan.json
import fs from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { D, TYPES, life } from './leben.mjs';
const LAST = 'Tür ' + D.ROOMS.at(-1).n, GATE = 'Tor 1', FIGHT = 'Boss 24';
if (!isMainThread) {
  parentPort.on('message', async ({ P, days, until, i }) => { const o = await life(P, days, (m) => until.every((k) => m[k])); parentPort.postMessage({ i, marken: o.marken, pruef: o.pruef, tippen: o.tippen, neustarts: o.neustarts, aktiv: o.aktiv, tage: o.tage.at(-1) }); });
} else {
  const RUNS = +process.argv[2] || 8, DAYS = +process.argv[3] || 60, t = TYPES.typisch, jobs = [], end = [LAST, FIGHT];
  const add = (name, P, until) => { for (let r = 0; r < RUNS; r++) jobs.push({ name, P, until, days: DAYS }); };
  for (const [n, P] of Object.entries(TYPES)) add('Typ ' + n, P, n === 'viel' ? ['Tor 1', 'Boss 60'] : [...end, GATE]);
  for (const k of ['bosse', 'neustart', 'objekte', 'artefakte', 'faehigkeiten', 'offline', 'ziele', 'einkauf']) add('ohne ' + k, { ...t, ohne: k }, k === 'bosse' ? [LAST] : end);
  add('halb getippt', { ...t, anteil: 0.5 }, end); add('einmal 40 min', { ...t, sitz: [40] }, end); add('ohne Patzer', { ...t, patzer: 0 }, end);
  add('kaum getippt', { ...t, anteil: 0.1 }, end); add('Neustart ab 1 h', { ...t, neustartAb: 3600 }, end);
  for (const [n, life] of [['3.4', 3.4], ['4', 4]]) { add('Punkte ' + n + ' s typisch', { ...t, kampf: { life } }, end); add('Punkte ' + n + ' s gelegentlich', { ...TYPES.gelegentlich, kampf: { life } }, end); add('Punkte ' + n + ' s langsam', { ...t, wahl: 0.25, kampf: { life } }, end); }
  for (const w of [0.05, 0.25, 0.35]) add('Auswahl ' + w + ' s', { ...t, wahl: w }, end);
  const only = process.argv[4]?.split(','); if (only) jobs.splice(0, jobs.length, ...jobs.filter((j) => only.includes(j.name)));
  jobs.forEach((j, i) => { j.i = i; }); const queue = [...jobs].sort((a, b) => b.P.sitz.reduce((x, y) => x + y) - a.P.sitz.reduce((x, y) => x + y)), res = []; let left = queue.length;
  await new Promise((ok, bad) => { for (let w = Math.max(1, availableParallelism() - 3); w--;) { const W = new Worker(new URL(import.meta.url), { workerData: 1 }), next = () => { const j = queue.shift(); if (j) W.postMessage(j); else W.terminate(); }; W.on('message', (m) => { res[m.i] = { name: jobs[m.i].name, ...m }; if (!--left) ok(); next(); }); W.on('error', bad); next(); } });
  fs.mkdirSync(new URL('./protokolle/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('./protokolle/zeitplan.json', import.meta.url), JSON.stringify(res));
  console.log(res.length + ' Leben gespielt');
}
