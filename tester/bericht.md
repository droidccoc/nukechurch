# Bericht des Spieltesters, 18. Dezember 2026, achter Durchlauf

**Geprüft:** 28 Tage im Zeitraffer (zehn Durchläufe für 16 Minuten am Tag, je sechs für 90 und 225 Minuten), dazu zweieinhalb Minuten Autopilot im Browser in 390x844 und 1280x800. Die Trefferquoten der drei Spielertypen sind Annahmen der Simulation, keine Messungen an Menschen.

## So läuft es jetzt
| | 16 Minuten am Tag | 90 Minuten am Tag | 225 Minuten am Tag |
|---|---|---|---|
| verlorene Bosskämpfe | 59 % (je Durchlauf 44 bis 70 %) | 18 % (13 bis 24 %) | 6 % (5 bis 8 %) |
| Star Vault, letzter Raum | nur in 2 von 10 Durchläufen, Tag 25 und 28 | Tag 3 bis 10 | Tag 2 bis 4 |
| gewonnene Prüfungen nach 28 Tagen | 23 bis 48 | 151 bis 168 | 325 bis 339 |
| erste Pilgerfahrt | nur in 2 von 6 Durchläufen, Tag 25 und 28 | Tag 9 | Tag 3 bis 4 |

Die Zeile zur ersten Pilgerfahrt stammt aus den Durchläufen mit genauem Protokoll: sechs, zwei und zwei.

- **Gut:** Die wochenlange Wand bei 35 Prüfungen ist weg. Ab Boss 25 sinkt die Verlustquote auf 40, 11 und 3 %.
- **Verluste kommen aus Fehlern:** 85 % der Niederlagen bei 16 Minuten am Tag beendet die Fehlerregel, nicht die Zeit. Die Regel ist gewollt und bleibt.

## Drei Vorschläge
1. **Kürzere Pause nach einem Sieg ab Boss 24.** `TRIAL.rest` in `src/klicker/daten.js` von 1200 auf 600. Heute gibt die Pause das Tempo vor: genau 6 Siege am Tag bei 90 Minuten, 12 bei 225 Minuten. Durststrecken über 15 Minuten in 28 Tagen: vorher 45 bis 55, nachher 2 bis 6 (90 Minuten am Tag), vorher 196 bis 200, nachher 1 bis 8 (225 Minuten am Tag). Nebenwirkung: rund 1,5- bis 1,8-mal so viele Siege.
2. **Die zweite Pilgerfahrt nicht verschenken.** `GOAL.more` in `daten.js` von 16 auf 24. Die zweite verlangt heute 40 Siege und 5 fehlerfreie. Wer durch das Tor geht, hat das oft schon: In 4 von 6 Durchläufen mit Pilgerfahrt kamen Nummer 1 und 2 am selben Tag mit demselben Stand. Zusammen mit Vorschlag 1 und 3 war es noch 1 von 6, und dort lagen 8 Siege dazwischen. Danach dauert eine Pilgerfahrt bei 90 Minuten am Tag weiter zwei bis drei Tage.
3. **Kürzere Kämpfe für langsame Spieler.** In `strike` in `src/klicker/spiel.js` die Obergrenze 2.4 auf 3.4 und `TRIAL.even` mal 1,4. Weniger nötige Treffer heißt weniger Gelegenheiten für Fehler, die Fehlerregel bleibt gleich. Bei 16 Minuten am Tag: Verlust 59 %, nachher 48 % (zwölf Durchläufe, sechs davon mit Vorschlag 1 und 2 zusammen), Sieg nach 46, nachher 36 Sekunden. Bei 90 und 225 Minuten änderte sich die Verlustquote kaum. Das macht Kämpfe leichter, deshalb bitte bewusst entscheiden.

**Ausprobiert und verworfen:** Halo Chapel und Star Vault hundert- und dreihundertmal billiger. Bei 16 Minuten am Tag öffnete Star Vault trotzdem in keinem von zwei Durchläufen.

## Gefundene Fehler
- **Das Tor nennt den falschen Faktor.** Nach zwei Pilgerfahrten steht dort x2, gerechnet wird x4. Der Text in `askLeave` in `ui.js` nimmt `GOAL.gift` statt `pilgrimGift()`.
- **Alte Zahl acht:** „Eight keepers stand in the doorway“ und die Trophäe „Beat all eight keepers“ (schon bei 8 Siegen). Es sind zehn Räume.
- **Trophäen-Meldung verdeckt Wichtiges:** am Handy Signale und Reliquien, bei 1280x800 die Kaufmengen x10, x100 und Max. Rund vier Sekunden je Trophäe.
- **Hinweise am Handy** liegen über „Bosses“ und „Autopilot stop“, Segensschilder über der Kombo-Anzeige. Bei 1280x800 stößt die Energiezahl an die Leiste „Exhale“.
- **Die Pause steht in Sekunden da** („Trial 32 · 1200 s“). Minuten wären klarer.
- **Das Protokoll zählt Testkämpfe als echte Prüfungen** („11 gewonnen“ nach einem Testkampf).

Keine Fehlermeldungen in der Konsole.

## Nicht geprüft
- Ein echtes Handy, Klang und echte Bilder je Sekunde (der Tab war verdeckt).
- Kämpfe ab Boss 24 im Browser nur einmal und mit künstlich starkem Spielstand: gewonnen.
- Pilgerfahrt im Browser nur mit gesetztem Spielstand, nicht erspielt.
- Ossuary und die fünf letzten Räume wurden angesehen. Server Room, Organ Chamber, Culture Vault, Reactor Nave und Thorn Garden nicht.
- Die Gelübde rechnet die Simulation nicht mit.
