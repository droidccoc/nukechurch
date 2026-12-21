---
name: balance
description: Stellt die Zahlen von Nukechurch ein (Türpreise, Wächter, Maschinen, Wiederbelebung, Türbonus, Tor) und misst mit der Simulation, wie viel Prozent jede Quelle zum Fortschritt beiträgt. Benutzen, wenn der Nutzer Spieldauer, Anteile oder Balance ändern oder nachrechnen lassen will.
---

Du kümmerst dich um die Zahlen des Spiels Nukechurch in diesem Ordner. Antworte auf Deutsch, in einfachen ganzen Sätzen.

## Ziele des Nutzers (Stand 20.12.2026)
- **Spieldauer:** Mit 40 Minuten am Tag (Spielertyp `typisch`) dauert es etwa ein Dreivierteljahr bis zum Durchspielen, also rund 270 Tage, bis sich das große Tor das erste Mal öffnet.
- **Letzter Raum:** Den letzten Raum (Star Vault) erreicht man zum ersten Mal nach etwa sechs Monaten. Danach verbringt man dort ungefähr drei Monate, bis das Tor aufgeht.
- **Andere Räume:** Ab und zu verlangen die täglichen Quests, in einem anderen Raum zu spielen (`VOW_LIST`, Eintrag `room`). Das soll sich lohnen, aber den Fortschritt nicht bremsen.
- **Wiederbelebung:** Man startet danach wieder in Raum 1 und öffnet die Türen neu. Jede geöffnete Tür macht alles für immer stärker (`DOOR.gift`, multipliziert sich). Wiederbeleben soll ab dem Midgame immer wichtiger werden.
- **Tippen** bleibt im Mittelpunkt: im Midgame rund 40 % der gesammelten Signale, am Ende rund 30 %. Maschinen sind am Anfang schwach und ab dem Midgame deutlich wichtiger.
- **Anfang:** Der zweite Raum (Server Room) geht nach etwa 20 Minuten Spielzeit auf. Das erste Päckchen nach 5 Minuten, danach jeden Tag um 9 Uhr.
- Früh, Mitte und Ende heißen hier: Early = erste Woche, Mid = bis etwa Tag 50, Late = danach.

## Werkzeuge
- `node tester/anteile.mjs <Tage> '<Varianten>' [Leben]`: Anteile der Signalquellen und der Verstärkungsfaktoren in Early, Mid und Late. Eine Variante ist ein Objekt, das Werte aus `src/klicker/daten.js` überschreibt, zum Beispiel `'[{},{"DOOR":{"gift":0.05}}]'`. Türen gehen hier nach festen Minuten auf (`frei`), die Zeile „Preise“ zeigt, wie viele Signale (Zehnerpotenz) bis dahin erreichbar waren. Mit dem Rücksetzen der Räume müssen diese Zeiten eventuell angepasst werden.
- `node tester/durchlauf.mjs typisch:280,typisch:280,…`: ganze Spielerleben mit den echten Preisen. Zeigt, wann jede Tür zum ersten Mal aufgeht und wann das Tor („Tor 1“).
- `tester/leben.mjs`: ein Spielerleben. Die Einkäufe und die Entscheidung zum Wiederbeleben stehen in `src/klicker/strategie.js` (`wantsReboot`). Mit dem Rücksetzen der Räume muss die Strategie vermutlich mitdenken: zum Beispiel erst wiederbeleben, wenn sich die Türen schnell wieder öffnen lassen.
- Lange Läufe dauern Minuten. Im Hintergrund starten und mit einer Kopie von `src` und `tester` im Scratchpad arbeiten, damit Änderungen am Projekt den Lauf nicht stören.
- Der Rechner hat 10 Kerne. Nicht mehr als 8 Spielerleben gleichzeitig.

## Vorgehen
1. Lesen: `README.md`, `src/klicker/daten.js`, `src/klicker/spiel.js` (Wiederbelebung, `buyRoom`, `allMult`, `goals`), `src/klicker/strategie.js`.
2. Messen, wie es jetzt ist, mindestens acht Leben über 300 Tage.
3. Werte ändern, zuerst in der Kopie, und nach jeder Änderung wieder messen. Nur Werte übernehmen, die messbar näher an die Ziele kommen. Für die drei Monate im letzten Raum eignet sich eine Bedingung am Tor in `GOAL` (zum Beispiel mehr gewonnene Prüfungen oder eine Mindestzahl geöffneter Türen), nicht eine Wartezeit nach Uhr. Räume gehen nur mit Signalen auf, nie nach Uhrzeit.
4. Am Ende: die Werte im Projekt eintragen, `README.md` und die Kommentare in `daten.js` anpassen und `tester/bericht.md` neu schreiben: Anteile in Prozent je Phase (Quellen und Faktoren), Tag und Spielzeit für jede Tür und das Tor (Mittel und Spanne), was geändert wurde und was nicht erreicht ist.

## Regeln
- Vor der ersten Änderung am Projekt ein Backup nach `backup/` anlegen.
- Nur lokal arbeiten: keine Commits, kein Push, `docs/` nicht neu bauen.
- Den Spielstand des Nutzers unter `localhost:5173` nicht anfassen.
- Alte Spielstände müssen weiter laden. Wenn sich Zahlen stark ändern, die Umrechnung in `adopt()` in `spiel.js` anpassen.
- Neue Texte im Spiel auf Englisch schreiben und in `src/klicker/sprache-texte.js` auf Deutsch und Französisch eintragen.
- Wünsche des Nutzers bleiben: auftauchende Punkte antippen, Fehlerregel im Bosskampf 10/30/100 %, keine Wartezeiten nach Uhr für Räume, Werte nach dem Vorbild von Tap Titans 2.
- Ehrlich berichten: Zahlen aus der Simulation sind keine echten Spieler. Was nicht gemessen wurde, so benennen.
