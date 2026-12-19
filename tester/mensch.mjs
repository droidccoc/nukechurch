// So tippt ein Mensch: Punkte tauchen im selben Takt auf wie im Spiel, der Mensch muss sie sehen, auswählen, hinfahren und treffen.
// GEMESSEN (Studien, Stand Dezember 2026):
//   bits   Tempo des Fingers, MacKenzie 2015: 16 Personen am Smartphone, 6,39 Bit je Sekunde in der Fläche, im Mittel 377 ms je Ziel. https://www.yorku.ca/mack/hcii2015a.html
//   streu  Streuung des Fingers in mm, aus derselben Studie zurückgerechnet: 12,2 % Fehler bei 6,2 mm breiten Zielen, 2,7 % bei 10,3 mm
//   sehen  einfache Reaktion 200 bis 300 ms, dazu 35 bis 140 ms Verzögerung des Handys. Nicosia 2022: https://pmc.ncbi.nlm.nih.gov/articles/PMC9918597
// ANGENOMMEN, nicht gemessen: wahl (nächsten Punkt aussuchen), patzer (Unachtsamkeit, unabhängig von der Größe: die Punkte hier sind 13 mm und größer, dafür gibt die Studie keinen Wert her), Unterschiede zwischen den Spielertypen, Schwankung von Tipp zu Tipp
import fs from 'node:fs';
export const MM = 64.6 / 390;                                        // Millimeter je Bildpunkt auf einem 390 Punkte breiten Handy
const WORLD = 149;                                                   // Bildpunkte je Meter im Raum, gemessen im Browser bei 390x844
const src = fs.readFileSync(new URL('../src/klicker/punkte.js', import.meta.url), 'utf8');
const num = (k) => { const m = src.match(new RegExp(`\\b${k}: (\\[[^\\]]+\\]|[\\d.]+)`)); if (!m) throw new Error('punkte.js: FEEL.' + k + ' nicht gefunden'); return JSON.parse(m[1]); };
const FEEL = Object.fromEntries(['small', 'big', 'round', 'gap', 'most', 'touch', 'space'].map((k) => [k, num(k)]));   // direkt aus dem Spiel, damit beides zusammenpasst
const lerp = (a, b, t) => a + (b - a) * t, rnd = Math.random;
export const HUMAN = { bits: 6.39, streu: 1.9, sehen: 0.33, wahl: 0.15, patzer: 0.01 };

/** P = { bits, streu, sehen, wahl }. step(dt, G) lässt Zeit vergehen und meldet Treffer und Fehler an das Spiel */
export function buildHuman(P) {
  let list = [], made = 0, gold = false, clean = true, wait = 0.3, now = 0, x = 0, y = 0, aim = null, land = 0, free = 0;
  const stats = { taps: 0, hits: 0, off: 0, late: 0, sec: 0 };
  const reset = () => { list = []; made = 0; clean = true; wait = 0.35; aim = null; };
  function spawn(r) {
    made++; if (made % FEEL.round === 1) gold = rnd() < r.gold; const big = made % FEEL.round === 0; let best, far = -1;
    for (let i = 0; i < 14; i++) { const a = lerp(-0.8, 0.8, rnd()), b = lerp(-0.92, 1, rnd()), q = Math.min(FEEL.space * 1.5, ...list.map((p) => Math.hypot(p.x - a, p.y - b))) + rnd() * 0.25 - (Math.hypot(x - a, y - b) < 0.35 ? 0.5 : 0); if (q > far) { far = q; best = [a, b]; } }
    list.push({ x: best[0], y: best[1], age: 0, big, gold, life: r.life * (big ? 1.25 : 1) * lerp(1, 0.82, r.level), r: Math.max((big ? FEEL.big : FEEL.small) * WORLD * 1.45, FEEL.touch) * r.slack });
  }
  return {
    reset, stats,
    step(dt, G) {
      const r = G.pointRules(); now += dt; stats.sec += dt; wait -= dt * (list.length < 2 ? 3.2 : 1);
      if (wait <= 0 && list.length < Math.round(lerp(...FEEL.most, r.level))) { spawn(r); wait = lerp(...FEEL.gap, r.level) * (0.8 + rnd() * 0.4); }
      for (const p of list) p.age += dt;
      const gone = list.filter((p) => p.age > p.life + 0.3); if (gone.length) { list = list.filter((p) => !gone.includes(p)); clean = false; stats.late += gone.length; if (gone.includes(aim)) aim = null; if (G.fight) for (const _ of gone) if (G.fight) G.miss(); }
      if (!aim && now >= free) {                                     // der älteste Punkt, den man schon gesehen hat
        const seen = list.filter((p) => p.age >= P.sehen); if (!seen.length) return; aim = seen[0];
        const d = Math.hypot(aim.x - x, aim.y - y) * WORLD; land = now + (P.wahl + Math.log2(d / (2 * aim.r) + 1) / P.bits) * (0.8 + rnd() * 0.4);
      }
      if (!aim || now < land) return;
      stats.taps++; free = now; const p = aim; aim = null;
      if (rnd() < P.patzer + Math.exp(-((p.r * MM) ** 2) / (2 * P.streu ** 2))) { stats.off++; clean = false; G.miss(); return; }        // daneben, der Punkt bleibt da
      stats.hits++; list = list.filter((q) => q !== p); x = p.x; y = p.y;
      if (p.big) { G.swipeFinish({ gold: p.gold, perfect: clean, size: 8 }); clean = true; } else G.swipeNode({ gold: p.gold });
    },
  };
}
