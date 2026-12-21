// Wann kommt das nächste Päckchen? Reine Rechnung ohne Oberfläche, damit man sie leicht prüfen kann.
// p = { have: liegen bereit, step: wie viele schon angekommen sind, from: seit wann die Uhr für das nächste läuft }
import { PACKAGES } from './objekte.js';

/** Nächster Zeitpunkt daily Uhr nach t, in Ortszeit */
export const nextDaily = (t) => { const d = new Date(t); d.setHours(PACKAGES.daily, 0, 0, 0); if (d.getTime() <= t) d.setDate(d.getDate() + 1); return d.getTime(); };
/** Wartezeit bis zum nächsten Päckchen in Millisekunden. Nach dem Anfang kommt jeden Tag um PACKAGES.daily Uhr eins */
export const waitOf = (p) => (p.step < PACKAGES.minutes.length ? PACKAGES.minutes[p.step] * 60000 : nextDaily(p.from) - p.from);
export const isFull = (p) => p.have >= PACKAGES.stack;
export const leftOf = (p, now) => Math.max(0, p.from + waitOf(p) - now);

/** Legt alle inzwischen angekommenen Päckchen dazu, auch die aus der Zeit, in der das Spiel zu war. Ist der Stapel voll, steht die Uhr */
export function refill(p, now) {
  let came = 0;
  if (p.from > now) p.from = now;                     // Uhr des Geräts wurde zurückgestellt
  while (!isFull(p) && now - p.from >= waitOf(p)) { p.from += waitOf(p); p.have++; p.step++; came++; }
  return came;
}
/** Nimmt ein Päckchen weg. War der Stapel voll, läuft die Uhr ab jetzt weiter */
export function take(p, now) { if (isFull(p)) p.from = now; p.have = Math.max(0, p.have - 1); }

/** Start: neue Spieler warten auf das erste Päckchen. Wer schon vorher gespielt hat, behält ein bereitliegendes und beginnt den Zeitplan von vorn */
export const begin = (now, old) => ({ have: old && (old.pending || old.lastOpen + 864e5 <= now) ? 1 : 0, step: 0, from: now });
