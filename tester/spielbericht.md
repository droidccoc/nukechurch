# Spielbericht, 22. Dezember 2026

**Gespielt:** der Stand vom 22. Dezember mit dem Mönch als Seher, alle neun Stationen in Handygröße (390x844) auf Deutsch. Menüs und Quests zusätzlich auf einem kleinen Handy (360x640), quer (844x390) und am Computer (1280x800), die Menüs auch auf Englisch und Französisch. Alles in einem unsichtbaren Browser, nicht auf einem echten Handy und nicht von Menschen. 
**Nachtrag, 22. Dezember abends: Alle fünf Punkte sind behoben und nachgespielt.** Gespielt wurde in einer Kopie, noch nicht auf dem Mac oder einem echten Handy.
- Punkt 1: `far = -Infinity` in `punkte.js`. In allen Läufen danach kein Abbruch mehr.
- Punkt 2: überall der Seher, auf Deutsch, Englisch und Französisch.
- Punkt 3: Bei fertigen Quests ersetzt der Knopf den Balken, ist breiter, und die ganze Zeile lässt sich antippen.
- Punkt 4: Die Knöpfe unten teilen sich am Handy die Breite, „Tägliche Quests“ heißt dort „Quests“.
- Punkt 5: Ist das Menü offen, sagt die Sprechblase „Schließ das Menü und tipp weiter“ und umrandet den Knopf dafür.

**Nachtrag, 23. Dezember: auf dem Mac gespielt.** Alle neun Stationen liefen im Handyformat bis zum Ende durch, Menüs und Quests auch im Computerformat. Räume laden in 3 bis 4 Sekunden und laufen mit 121 Bildern pro Sekunde. Zwei gemeldete Fehler waren Fehlalarme: Der Tester tippte in den Lichtblitz nach dem Laden, jetzt wartet er ihn ab.

Danach behoben und in einer Kopie nachgespielt:
- Trophäen stehen am Handy untereinander, alle 69 Titel passen in ihre Karte.
- Der Hinweis am Quest-Buch steht am Computer oben und verdeckt keinen Knopf mehr.
- „Abholen“ und „Prüfung“ sind im Hochformat mindestens 32 Pixel hoch.

Offen: Im Handy-Querformat ist „Abholen“ nur 17 Pixel hoch (die ganze Zeile lässt sich antippen). Am Tablet im Hochformat verdeckt der Rahmen den linken Rand von „Tägliche Quests“. Ein echtes Handy fehlt noch.

Darunter steht der Bericht, wie er vor den Korrekturen war.

## Fehler

### 1. Im Raum brechen kurz Bilder ab
- **Erlebt:** Kurz nach dem Schließen eines Menüs stockt das Bild für einige Bilder. In einem Lauf waren es 14. Das Spiel fängt sich danach von selbst.
- **Nachstellen:** `node tester/rundgang.mjs menues --bild 844x390`, kommt nicht jedes Mal. Auch bei `neuling`.
- **Ursache:** `spawn` in `src/klicker/punkte.js` sucht 24 zufällige Plätze für einen neuen Punkt. Gelten alle als verdeckt, bleibt `best` leer, und die nächste Zeile stürzt ab. Im aufgezeichneten Fall war das Menü schon zu, seine Fläche galt aber noch als belegt. Wahrscheinlich, weil `freeView` in `main.js` sich die Flächen eine Viertelsekunde lang merkt.
- **Vorschlag:** `far = -1` durch `far = -Infinity` ersetzen, dann nimmt er den am wenigsten verdeckten Platz. In einer Kopie ausprobiert: in vier Läufen der Menüs quer und auf dem kleinen Handy kein Abbruch mehr, vorher in fast jedem.

### 2. „Mary“ ist noch da, auf Englisch
- **Erlebt:** Kann man wiederbelebt werden, erscheint auch auf Deutsch und Französisch „Mary, at the end of the church, can revive you.“ Dort sitzt aber der Seher.
- **Ursache:** drei Stellen in `src/klicker/ui.js`: diese Meldung (`renderGate`), der Knopf „Talk to Mary“ bei den Artefakten und der Satz „then Mary can revive you“ in `askHand`.
- **Vorschlag:** überall „the Seer“ schreiben und in `sprache-texte.js` eintragen. Noch nicht ausprobiert.

### 3. Der dritte Knopf „Abholen“ im Quest-Buch ist halb abgeschnitten
- **Erlebt:** Sind alle drei Quests fertig, ragt der unterste Knopf aus der Seite. Nur 56 % davon sind antippbar. Alle drei Knöpfe sind mit rund 60x20 Bildpunkten klein für einen Finger.
- **Vorschlag:** Abstände auf der rechten Seite verringern oder den Knopf neben den Balken setzen und größer machen. Noch nicht ausprobiert.

## Unklarheiten

### 4. „Optionen“ sieht man am Handy nicht
- **Erlebt:** Die Leiste unten in der Kirche ist breiter als das Bild. „Optionen“ (Sprache, Ton, Autopilot) liegt ganz außerhalb, und nichts zeigt, dass man die Leiste schieben kann. Im Raum ist „Tägliche Quests“ angeschnitten.
- **Vorschlag:** „Optionen“ als kleines Zahnrad oben rechts, oder die Knöpfe schmaler.

### 5. Das Tutorial sagt „Tipp weiter“, während das Menü die Punkte verdeckt
- **Erlebt:** Nach der ersten Maschine (Schritt 5) bleibt das Menü offen. Die Sprechblase sagt, man soll weitertippen, aber nicht, dass man das Menü dafür schließen muss.
- **Vorschlag:** in diesem Moment den Knopf „Maschinen“ umranden und „Schließ das Menü und tipp weiter“ schreiben.

## Stationen
| Station | Ergebnis |
|---|---|
| Neuling | Tutorial in rund 32 Sekunden geschafft, Spielstand nach dem Neuladen da, dabei Fehler 1 |
| Quests abholen | geht, alle drei samt Tagesbonus, siehe Punkt 3 |
| Bosskampf | geht, gewonnen nach 37 Tipps mit starkem Spielstand |
| Wiederbelebung mit dem Mönch | geht, 17 Sekunden, Artefakt erscheint, man kann weiterspielen |
| Päckchen | geht, das Objekt landet in der Sammlung |
| Sammlung und Buch | geht, auch der Weg hinaus |
| Alle zehn Räume | alle öffnen sich, Antippen wirkt überall |
| Menüs | gehen, dabei Fehler 1 und 2 |
| Tor und Ende | geht, danach beginnt die Pilgerfahrt |

## Nicht geprüft
- Ein echtes Handy: Bildrate, Ton, Vibration und wie gut man mit dem Daumen trifft.
- Ob das Testprogramm auf dem Mac läuft. Gespielt wurde mit einer Kopie des Projekts auf einem anderen Rechner.
- Langes Spielen über Stunden und der Autopilot. Zahlen und Spieldauer stehen in `bericht.md`.
