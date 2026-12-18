// Hält das Bild am Handy flüssig: höchstens rund 60 Bilder pro Sekunde, und wenn das Gerät nicht mitkommt, wird das Bild gröber gerechnet.
export const TOUCH = matchMedia('(pointer: coarse)').matches;     // Handy oder Tablet
const STEPS = [1, 0.82, 0.66];      // Anteil der Bildzeilen je Stufe
const SLOW = 24;                    // ab so vielen Millisekunden je Bild gilt es als ruckelig
let step = 0, last = 0, sum = 0, n = 0, before = 0, done = !TOUCH;

export const quality = () => STEPS[step];
/** Am Anfang jedes Bildes aufrufen. false = dieses Bild auslassen. change() wird gerufen, wenn sich die Auflösung ändert */
export function pace(now, change) {
  const d = now - last;
  if (TOUCH && d < 10) return false;                              // 120-Hz-Displays: jedes zweite Bild reicht und schont den Akku
  last = now;
  if (done || d > 200) return true;                               // Aussetzer beim Laden zählen nicht
  sum += d;
  if (++n < 120) return true;
  const avg = sum / n; sum = n = 0;
  if (before && avg > before * 0.92) { step--; done = true; change(); }       // hat nichts gebracht (z. B. Stromsparmodus mit 30 Bildern): zurück
  else if (avg > SLOW && step < STEPS.length - 1) { before = avg; step++; change(); }
  else before = 0;
  return true;
}

/** Schmale Bildschirme (Handys): Räume mit weniger Formen und weniger Maschinen im Bild */
export const LITE = Math.min(innerWidth, innerHeight) < 600;
