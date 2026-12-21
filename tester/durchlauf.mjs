// Ganze Durchläufe mit den echten Türpreisen: wann geht welche Tür zum ersten Mal auf, wann das Tor. Aufruf: node tester/durchlauf.mjs typisch:280,typisch:280,... ['<JSON-Variante>']
// Je Eintrag ein Spielerleben, höchstens 8 gleichzeitig. Die Variante überschreibt Werte aus daten.js wie bei anteile.mjs, z. B. '{"GOAL":{"trials":40}}'. Am Ende Mittel und Spanne je Marke
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { D, TYPES, life, apply } from './leben.mjs';
if (!isMainThread) { apply(workerData.v); const o = await life(TYPES[workerData.t], workerData.d); parentPort.postMessage({ marken: o.marken, pruef: o.pruef, neustarts: o.neustarts, tage: o.tage }); }
else {
  const v = JSON.parse(process.argv[3] || '{}'), jobs = process.argv[2].split(',').map((x) => { const [t, d] = x.split(':'); return { t, d: +d, v }; }), q = [...jobs.keys()], res = [];
  await new Promise((ok, no) => { let left = jobs.length; const go = () => { const i = q.shift(); if (i === undefined) return; const w = new Worker(new URL(import.meta.url), { workerData: jobs[i] }); w.on('message', (m) => { res[i] = m; w.terminate(); if (!--left) ok(); go(); }); w.on('error', no); }; for (let k = 0; k < 8; k++) go(); });
  const keys = [...D.ROOMS.slice(3).map((R) => 'Tür ' + R.n), 'Neustart 1', 'Boss 24', 'Objekte ' + D.OBJECTS.length, 'Tor 1', 'Tor 2'];
  res.forEach((o, i) => { console.log('\n==', jobs[i].t, jobs[i].d, 'Tage, Verlust', Math.round(100 * o.pruef.nein / (o.pruef.ja + o.pruef.nein)) + '%', 'Neustarts', o.neustarts.length);
    console.log(keys.map((k) => { const m = o.marken[k]; return m ? `${k.replace('Tür ', '')} T${m.tag.toFixed(0)}` : k.replace('Tür ', '') + ' -'; }).join(' | '));
    console.log(o.tage.filter((_, k) => [0, 6, 29, 59, 89, 119, 149, 179, 209, 239, 269].includes(k) || k === o.tage.length - 1).map((t) => `10^${t.log.toFixed(0)} B${t.siegel}`).join(' | ')); });
  console.log('\n## Mittel (Spanne) aus', res.length, 'Leben: Tag / Spielzeit in Stunden');
  for (const k of keys) { const m = res.map((o) => o.marken[k]).filter(Boolean); if (!m.length) { console.log(k.padEnd(22), 'nie'); continue; } const d = m.map((x) => x.tag), h = m.map((x) => x.akt / 3600), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    console.log(k.padEnd(22), `Tag ${avg(d).toFixed(0)} (${Math.min(...d).toFixed(0)}-${Math.max(...d).toFixed(0)})`, `| ${avg(h).toFixed(1)} h (${Math.min(...h).toFixed(1)}-${Math.max(...h).toFixed(1)})`, m.length < res.length ? `nur ${m.length}/${res.length}` : ''); }
  const nb = res.map((o) => o.neustarts.length); console.log('Neustarts', nb.join(','), '| Prüfungen am Ende', res.map((o) => o.tage.at(-1).siegel).join(','));
}
