# Bericht des Spieltesters, 18. Dezember 2026, siebter Durchlauf

## Zwei neue Räume und strengere Bosskämpfe
**Geprüft:** 28 Tage im Zeitraffer (je 2 Durchläufe), dazu im Browser alle neuen Teile angesehen.
- **Kämpfe:** Siege dauern bei 90 Minuten am Tag rund 20 Sekunden, bei 16 Minuten am Tag rund 40. Verloren: bei 16 Minuten am Tag etwa 6 von 10, bei 90 Minuten am Tag etwa 1 von 4, bei Vielspielern etwa 1 von 5. Die Regel mit den Fehlern macht Kämpfe deutlich riskanter.
- **Räume bei 90 Minuten am Tag:** Star Vault Tag 5, Bell Foundry Tag 6, Drowned Baptistry Tag 20. Bei Vielspielern Tag 2, 2 und 4.
- **Größtes Problem:** Nach der Bell Foundry steckt man bei etwa 35 Prüfungen fest, bis man sich die Drowned Baptistry leisten kann, bei 90 Minuten am Tag 8 bis 16 Tage lang. Danach springt man auf etwa 90 Prüfungen und steckt wieder fest. Diese Stufe gab es in kleinerer Form schon vorher bei 32 Prüfungen. Vorschlag: die Kraft der Bosse ab Prüfung 24 an die eigene Stärke koppeln statt fest zu steigern.

## 18. Dezember, sechster Durchlauf

## Neuer Durchlauf am 18. Dezember
**Geprüft:** 21 Tage im Zeitraffer (je 2 Durchläufe) und zwei Minuten Autopilot im Browser in Handygröße mit einem Spielstand in der Mitte des Spiels.
- **Browser:** 4 Kämpfe gewonnen in 12 bis 24 Sekunden, keine Fehlermeldungen, 57 bis 58 Bilder pro Sekunde. Einmal dauerte ein Bild 86 ms, als sich eine Tür öffnete.
- **Kämpfe in der Simulation:** bei 16 Minuten am Tag 55 gewonnen und 30 verloren, Siege dauern rund 50 bis 60 Sekunden. Bei 90 Minuten am Tag geht etwa jeder neunte verloren, Siege dauern 23 bis 26 Sekunden.
- **Tempo:** wie zuletzt. Bei 90 Minuten am Tag ist der letzte Raum an Tag 5 offen, bei 16 Minuten am Tag erst nach drei Wochen.
- **Weiter offen:** Die späten Räume öffnen für Viel- und Normalspieler schnell, danach gibt es lange nichts Neues (Vielspieler bis zu 19 Stunden Spielzeit). Das ist jetzt die größte Baustelle.

# Bericht vom 17. Dezember, fünfter Durchlauf

**Geprüft:** 21 Tage im Zeitraffer (je 2 Durchläufe für drei Arten zu spielen), dazu knapp fünf Minuten Autopilot im Browser in Handygröße: zwei Minuten mit neuem Spielstand, zweieinhalb Minuten mit einem fortgeschrittenen. Die Zahlen schwanken zwischen den Durchläufen deutlich.

## Neu seit dem letzten Bericht
- **Punkte antippen statt Muster wischen.** Jeder fünfte Punkt ist groß und löst die Besonderheit des Raums aus. Die Simulation tippt jetzt auch.

## So läuft es jetzt
| | 16 Minuten am Tag | 90 Minuten am Tag | 225 Minuten am Tag |
|---|---|---|---|
| Halo Chapel | Tag 10 | Tag 3 | Tag 1 |
| Thorn Garden | Tag 13 | Tag 4 | Tag 2 |
| Star Vault | Tag 19 | Tag 4 | Tag 2 |
| gewonnene Prüfungen nach 21 Tagen | 22 bis 46 | 80 | 91 |
| verlorene Kämpfe | gut die Hälfte bis zwei Drittel | etwa 1 von 8 | etwa 1 von 17 |

**Im Browser:** 5 Kämpfe, alle gewonnen, in etwa 6 bis 10 von 30 Sekunden. Keine Fehlermeldungen, 56 bis 58 Bilder pro Sekunde. Der Autopilot trifft rund vier Punkte je Sekunde, das ist schneller als die meisten Menschen.

## Was sich verbessern lässt
1. **Die späten Räume öffnen zu schnell.** Bei 90 Minuten am Tag ist der letzte Raum an Tag 4 offen. Mit höheren Preisen ab der Culture Vault (`ROOMS` in `daten.js`: 1e14, 1e18, 1e23, 1e30, 1e38) war es in der Probe Tag 11, die ersten drei Räume blieben am ersten Tag.
2. **Nach dem letzten Raum fehlt Neues.** Bei 90 Minuten am Tag gab es bis zu 7 Stunden Spielzeit ohne etwas Neues, bei Vielspielern bis zu 16. Idee: nach 24 Prüfungen neue Fassungen der Wächter mit eigenen Punktmustern. Nicht nachgerechnet.
3. **Die Chancen-Anzeige vor einem Kampf passt nicht zu langsamen Spielern.** Sie rechnet mit schnellem Tippen. Bei 16 Minuten am Tag gehen in der Simulation deshalb gut die Hälfte bis zwei Drittel der Kämpfe verloren. Idee: die Anzeige misst das eigene Tempo. Die Strafe für Fehlgriffe zu halbieren hat in der Probe nichts gebracht (verloren vorher 66 %, nachher 66 %).
4. **Kämpfe sind für schnelle Spieler kurz.** Ein gut vorbereiteter Kampf ist nach 6 bis 10 Sekunden vorbei. Idee: jeder Wächter bekommt ein eigenes Verhalten für seine Punkte. Nicht nachgerechnet.

## Danach umgesetzt
- **Kämpfe dauern länger:** 90 statt 30 Sekunden Zeit, ein Treffer nimmt weniger. Siege dauern in der Simulation bei 90 Minuten am Tag meist 25 bis 28 Sekunden, bei 16 Minuten am Tag rund 70.
- **Das eigene Tempo zählt:** Die Chancen-Anzeige misst es, und wer langsamer tippt, zieht mit einem Treffer mehr ab. Heilung und Strafe für Fehlgriffe sind kleiner.
- **Verloren** (14 Tage, je 2 Durchläufe): bei 16 Minuten am Tag etwa die Hälfte statt zwei Drittel, bei 90 Minuten am Tag etwa jeder zehnte Kampf, fast wie vorher.

## Nicht geprüft
- Ein echtes Handy, auch nicht das Tippen mit zwei Daumen.
- Die Gelübde rechnet die Simulation noch nicht mit.
