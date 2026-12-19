# Daily Package

Klickerspiel in einer Cyber-Kirche, alles in PS2-Grafik. Von der Kirche führen Türen in die Räume. Dort sendet jeder Klick Signale, dafür kauft man Maschinen und bricht weitere Türen auf. Einmal am Tag geht das Päckchen auf und gibt eines von 32 Objekten, das dauerhaft einen Bonus bringt.

**Online:** https://droidccoc.github.io/nukechurch/

## Starten

Benötigt [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Danach http://localhost:5173 öffnen.

**Am Handy testen:** Handy ins selbe WLAN, dann die Adresse öffnen, die `npm run dev` unter „Network“ anzeigt. Der Mac darf dabei nicht schlafen.

## So spielt man

- **Church** ist der Hauptraum: Vom Päckchen aus geht man wie in der Sammlung den Gang entlang (wischen, scrollen, Pfeile). Man geht einen Schritt vor und steht zwischen zwei Türen, links und rechts, vor jeder ihr Wächter. Fünf solche Paare führen in die zehn Räume. Die Bögen an den Seiten sind Spiegel. Dreht man sich beim Päckchen um, steht man vor dem großen Tor nach draußen. Gibt man ihnen genug Signale, schließen sie auf. Hier öffnet man auch das tägliche Päckchen. **Crypt** („Collection“) zeigt die Sammlung. In beiden wird nicht geklickt.
- **Punkte antippen:** In den übrigen Räumen tauchen an zufälligen Stellen Punkte auf, in jedem Raum mit eigenem Aussehen. Antippen, bevor ihr Ring abläuft, nur das sendet Signale. Jeder fünfte ist groß und löst die Besonderheit des Raums aus. Ohne Fehlgriff dazwischen zählt er 1,5-fach, goldene Punkte 5-fach. Das Ossuary ist von Anfang an offen.
- **Kombo:** Treffer in Folge zählen bis zu 3-fach, dazu kommen mehr Punkte in kürzerer Zeit. Danebentippen kostet einen Teil davon.
- **Musik:** Jeder Raum ist ein eigenes Stück, auch Church und Crypt. Jeder Treffer spielt den nächsten Ton der Melodie des Raums (`TUNES` in `ton.js`), große Punkte beenden eine Zeile, ein Fehlgriff beginnt sie von vorn, die Kombo bringt Schlagzeug und Bass dazu, Danebentippen klingt wie ein Bandstopp. Jede Berührung klingt weich und tief (`ui`, `touch`, `tap` in `ton.js`, gebaut aus `deep`, `dream` und `mist`), ohne Trommelwirbel. An und aus unter „Options“.
- **Wächter und Fähigkeiten** (unter „Upgrades“): Die eigene Stärke beim Tippen steigt Stufe um Stufe und verdoppelt sich alle 25. Ab Stufe 10, 25, 45 und 70 gibt es Thunder, Ghost Choir, Golden Hour und Overdrive. Sie kosten Energie, die sich beim Tippen und mit der Zeit füllt.
- **Frequenz:** zeigt, wie weit ein Durchlauf gekommen ist (fünf Stufen je Zehnfaches an Signalen). Alle fünf Stufen gibt es Weihrauch, und beim Reboot bestimmt sie die Reliquien.
- **Prüfungen** (Knopf „Trial“ im Raum, ab Frequenz 25): In 90 Sekunden einem Wächter genug Signale abnehmen, nur Tippen und Fähigkeiten zählen. Der Wächter heilt sich dabei, bei Fehlgriffen und verpassten Punkten noch mehr, und wird unter der halben Kraft wütend (`TRIAL`). Jeder Fehler (daneben tippen oder Punkt verpassen) kann den Kampf sofort beenden: beim ersten mit 10 %, beim zweiten mit 30 %, der dritte beendet ihn immer (`fall`). Nach zwei Niederlagen ist er müde und heilt nur noch halb so schnell. Die Chancen-Anzeige misst das eigene Tempo (`S.pace`). Siegel stärken die Maschinen mehr als das Tippen (`mach`). Ein Sieg bringt Reliquien und ein Siegel, das für immer alles verstärkt. Das geht endlos weiter und trägt das Spiel, wenn alle Räume offen sind.
- **Altar:** Bis zu drei Objekte der Sammlung kreisen um das Klickziel. Ihr Bonus zählt 3-fach, und große Punkte laden sie auf, bis sie alles auf einmal abgeben. Plätze gibt es bei 1, 8 und 16 gefundenen Objekten.
- **Maschinen** rechts (am Handy unter „Machines“) senden von selbst. Jede steht einmal im Raum und entwickelt sich durch acht Formen weiter (bei 1, 10, 25, 50, 100, 150, 200 und 300 Stück). Bei jedem Sprung verdoppelt sie ihre Leistung, ab 25 stärkt sie zusätzlich etwas anderes. Am Handy stehen nur die vier teuersten im Bild. Nachbarn sind verbunden, verstärken sich und geben Schübe weiter, die bei Treffern aus der Mitte kommen.
- **Räume:** Server Room, Organ Chamber, Culture Vault, Reactor Nave, Thorn Garden, Bell Foundry, Drowned Baptistry, Halo Chapel und Star Vault gehen nach Spielzeit auf (in dieser Reihenfolge, festgelegt in `LOOKS` in daten.js): der Server Room nach 25 Minuten, der nächste 40 Minuten später, der letzte nach 120 Stunden, also nach sechs Monaten mit 40 Minuten am Tag (`DOOR`). Es zählt nur Zeit, in der man spielt. Dann wacht der Wächter auf und will einen Preis, der zu den eigenen Einnahmen passt. Auch die Maschinen des neuen Raums richten sich danach. Jeder Raum hat drei Bosse (`BOSS_PLAN`): erst den Wächter, dann seine zweite und dritte Gestalt. Jeder hat eigene Maschinen, eigene Upgrades und ein eigenes Klickziel. Testknöpfe in der Kirche beim Päckchen: alle Räume ansehen (`peek`), Bosskampf ansehen, Prestige ansehen oder auslösen, neues tägliches Päckchen (`testOnly`).
- **Open package:** gibt ein Objekt. Nach dem Start kommt das erste Päckchen nach 5 Minuten, die nächsten nach weiteren 10 min, 30 min, 1 h, 3 h und 6 h, danach alle 24 h. Zwei können bereitliegen, dann steht die Uhr, bis man eins öffnet. Einstellen: `PACKAGES` in `src/objekte.js`. Jedes Objekt gibt dauerhaft einen Bonus. Weihrauch hebt seine Stufe, je Stern sind zehn Stufen möglich. Acht Sets aus je vier Objekten geben Extra-Boni ab zwei und ab vier.
- **Doppelte Objekte:** Verschmelzen gibt dem Objekt einen Stern, oder man behält es als Zwilling. 3 Zwillinge (Epic und Legendary 2) holen ein fehlendes Objekt derselben Seltenheit nach Wahl oder werden zu einem der nächsten Seltenheit. Einzelne lassen sich zu Weihrauch (Incense) einschmelzen, für Stufen oder eine Kerze mit x2 für 10 Minuten.
- **Kleine Päckchen** fallen ab und zu herunter: Signale, Weihrauch oder selten ein Objekt.
- **Die Hand** steigt ab und zu aus dem Boden und hält ein Geschenk hin, antippen nimmt es an. Dazu kommen ein Auge, das man schließt, Tränen zum Auffangen und eine Glocke.
- **Gelübde** („Vows“): jeden Tag drei kleine Aufgaben (`VOW_LIST`). Jede bringt Reliquien und Weihrauch, alle drei zusammen für immer 3 % auf alles.
- **Baba** steht ganz hinten in der Kirche auf dem Altar (`src/klicker/heiliger.js`): weißer, schillernder Körper, vier Arme, ein Kranz aus elf Gesichtern. Je weiter man im Spiel ist, desto öfter öffnet er sich. Für jeden offenen Raum brennt eine Kerze. Antippen führt zum Reboot.
- **Das Ziel:** Das große Tor, ein Orchideenwesen (`src/raum/orchidee.js`), öffnet sich, wenn alle zehn Räume offen, 24 Prüfungen gewonnen und alle Objekte gefunden (zurzeit 32) sind (`GOAL`). Dann kann man die Kirche verlassen. Danach beginnt das Endspiel: Das Tor schließt sich wieder und verlangt je Pilgerfahrt 16 Prüfungen und 5 fehlerfreie Siege mehr, dafür zählt jedes Mal alles doppelt.
- **Gehen mit Wischen:** In Kirche und Krypta gibt es keine Pfeile. Nach unten wischen geht in Blickrichtung, nach oben rückwärts, zur Seite dreht man sich um (`WALK` in `src/main.js`). Auch die Treppe aus der Krypta geht man so selbst hinauf. Am Computer: scrollen, seitlich ziehen oder Pfeiltasten.
- **Rückseiten der Portale** (`src/klicker/rueckseiten.js`): Umgedreht sieht man hinter jeder Tür eine Schauwand mit Fenster in den Raumfarben und einem Wahrzeichen des Raums (`SIGN`).
- **Neustart bei Baba:** Seal und Ignite spielen am Altar in der Kirche (`src/klicker/ritus.js`), solange sind alle Knöpfe weg. Bei Baba verwaltet man auch die Reliquien und Artefakte.
- **Aufgeräumt:** Beim Päckchen führt „Play“ vor die Tür des zuletzt besuchten Raums. Bei den Türen sieht man nur Raumnamen, Wächter und den Zähler. Die Objekte verwaltet man im Buch am Pult ganz hinten im Keller (`src/klicker/buch.js`), die Bosse stehen in der Leiste neben „Trophies“.
- **Hände am Tor:** Zwei große Hände halten die Torflügel zu und lassen erst los, wenn alle Bedingungen erfüllt sind.
- **Mitwachsende Bosse:** Ab Prüfung 24 richtet sich die Kraft des Bosses nach der eigenen Stärke (`blend`, `aim` in `TRIAL`), nach einem Sieg sind 20 Minuten Pause (`rest`).
- **Tutorial** (`src/klicker/tutorial.js`): Eine Sprechblase führt neue Spieler in sechs Schritten durch die ersten Minuten, dazu kommt je ein Hinweis beim ersten Boss und bei Baba. Unter „Options“ startet „Show tutorial“ es noch einmal.
- **Bosses** (Reiter neben „Trophies“) zeigt alle 30 Bosse: besiegte in Farbe, alle anderen als Umriss. Neue **Trophäen** erscheinen als goldene Plakette oben rechts.
- **Autopilot** unter „Options“: spielt sichtbar von selbst, tippt, kauft, nutzt Fähigkeiten und öffnet Türen. Er gibt nur Signale aus. Neustarts und Reliquien übernimmt er erst, wenn man das dort einschaltet. Berührt man den Raum, wartet er kurz.
- **Reboot** bei Baba auf dem Altar (antippen): ab 1 Milliarde Signalen in einem Durchlauf neu anfangen und Reliquien bekommen. Sie holen ein zufälliges von 20 Artefakten oder stärken vorhandene. Artefakte bleiben für immer, und jede Stufe gibt zusätzlich 4 % auf alles. Das Wertesystem folgt dem Vorbild von Tap Titans 2.

Der Ordner `klicker/` enthält die ältere, eigenständige Fassung (KELLERSIGNAL). Ihr Spielstand wird beim ersten Start einmal übernommen.

## Veröffentlichen

```bash
npm run build
git add -A
git commit -m "Beschreibung der Änderung"
git push
```

`npm run build` legt die fertige Seite in `docs/` ab. GitHub Pages muss auf den Branch `main` und den Ordner `/docs` eingestellt sein (Settings → Pages). Dateien in `docs/` nie von Hand ändern, sie werden bei jedem Build ersetzt.

## Neues Objekt hinzufügen

1. Modell als `.glb` in `public/models/` legen.
2. In `src/objekte.js` eine Zeile ergänzen:

```js
{ name: 'Mein Objekt', file: 'mein-objekt.glb', rarity: 'rare' },
```

Seltenheiten: `common`, `rare`, `epic`, `legendary`. Den Bonus trägt man unter `BONUS` in `src/klicker/daten.js` ein, sonst gibt es +2 % auf alle Maschinen. Der Keller wächst automatisch mit. Vorhandene Dateien nicht umbenennen, sonst gelten sie in alten Spielständen als nicht gefunden.

## Was steht wo

| Datei | Inhalt |
|---|---|
| `src/objekte.js` | Objekte, Seltenheiten, Wartezeit |
| `src/zufall.js` | Zufall, Glücksbonus, Zahl der Tipps |
| `src/main.js` | Ablauf: Öffnen, Kamerafahrten, Raumwechsel, Bedienung |
| `src/klicker/daten.js` | alle Spielwerte: Räume, Maschinen (`MILE`, `GIFTS`), Wächter (`KEEPER`), Fähigkeiten (`SKILLS`), Objekte (`OBJ`, `SETS`), Artefakte (`ARTIFACTS`), Prüfungen (`TRIAL`), Texte |
| `src/klicker/spiel.js` | Spielregeln und Speichern |
| `src/klicker/raeume.js` | alle Räume hinter der Krypta. Farben oben in `LOOK` |
| `src/klicker/maschinen.js` | Aussehen, Plätze und Entwicklung der Maschinen, Verbindungen zwischen Nachbarn. Stufen: `EVOLVE` in `daten.js` |
| `src/klicker/buehne.js` | Partikel, Wackeln, Geistersignal. Stärke oben in `FEEL` |
| `src/klicker/ui.js`, `klicker.css` | Oberfläche, Ereignisse |
| `src/klicker/punkte.js` | die Punkte: Aussehen und Bewegung je Raum in `STYLE`, Tempo, Größe und Trefferfläche in `FEEL` |
| `src/klicker/laden.js` | Ladebildschirm beim Betreten und Verlassen eines Raums, dazu die Animation beim Reboot und das Ende (`performRite`): Wächter, Tür, Dauer oben in `TIME`. Der Startbildschirm ist ein einziges festes Bild im PS2-Stil: HTML in `index.html` (`#boot`), Bilder in `public/start/` |
| `src/klicker/draussen.js` | die Nachtlandschaft vor der Kirche: Himmel, Kraftwerk, Weg mit Laternen |
| `src/klicker/fassade.js` | die Kirche von außen für den Reboot und das Ende, mit dem Schriftzug zwischen den Türmen |
| `src/klicker/autopilot.js`, `strategie.js` | Autopilot und seine Einkaufsregeln |
| `tester/simulation.mjs` | spielt das Spiel im Zeitraffer mit vier Spielertypen: `node tester/simulation.mjs 14 3` |
| `tester/zeitplan.mjs` | misst, wie lange man für alles braucht und was am meisten Zeit spart: `node tester/zeitplan.mjs 10 60` (rund zehn Minuten) |
| `tester/leben.mjs`, `mensch.mjs` | ein Spielerleben mit den Spielertypen, und wie schnell und genau ein Mensch tippt (Studien mit Quellen) |
| `tester/bericht.md` | letzter Bericht des Test-Agenten. Der Agent selbst steht in `.claude/agents/spieltester.md` |
| `src/klicker/hand.js` | die Hand mit dem Geschenk |
| `src/klicker/altar.js` | Altar mit Baba, Lage, Größe und Takt oben in `ALTAR` |
| `src/klicker/tueren.js` | Türrahmen (`PORTAL`), Türflügel mit Bemalung und Schnitzwerk je Raum (`LEAF`) und Wächter (`KEEPER`) je Raum, Aufschließen |
| `src/klicker/ton.js` | Musik je Raum (`MUSIC`), Instrumente und alle Geräusche. Lautstärke oben in `MIX` |
| `src/grafik/tempo.js` | hält das Bild am Handy flüssig. `LITE` = schmaler Bildschirm, dort haben die Räume weniger Formen |
| `src/style.css` | Buttons, Schilder und die Schriften der Oberfläche: Cinzel und IM Fell wie bei den Raumnamen. Menüschriftzüge mit Textur: Stile `tab_…` in `src/schrift/schrift.js` |
| `src/raum/kirche.js` | Kirche, Farben oben in `CFG` |
| `src/raum/krypta.js` | Keller, Farben oben in `LOOK` |
| `src/raum/tuer.js`, `spiegel.js` | Portal und Wandspiegel |
| `src/raum/muster.js` | Kaleidoskop, Farbschleier und schillernde Haut für alle Räume |
| `src/schrift/typen.js` | Raumnamen aus Cinzel und IM Fell mit Texturen. Stile `room0` bis `room9` in `schrift.js` |
| `src/raum/formen.js`, `three-raum.js` | Bausteine und Texturen für beide Räume |
| `src/schrift/` | große Schriftzüge, Stile oben in `schrift.js` |
| `src/grafik/ps2.js` | PS2-Look: Auflösung, Farbtiefe, Dreiecke |
| `src/grafik/rahmen.js` | Metallrahmen, Dicke und Leuchten oben in `LOOK` |
| `src/grafik/feld.js` | Rechenhilfen und Metallfarben |

Ein eigenes Logo als `public/wort.png` ersetzt den Schriftzug „Daily Package“.

Der Spielstand liegt nur im Browser des jeweiligen Geräts, und zwar getrennt für jede Adresse. Objekte lassen sich mit `?objects=kimboe,tyson` (Dateinamen ohne `.glb`) hinter der Adresse auf ein anderes Gerät übernehmen.

Das Icon (`public/favicon.png`, `apple-touch-icon.png`, `icon-512.png`) ist ein Bild der Kirche von außen aus `src/klicker/fassade.js`, klein gerechnet und mit wenigen Farben wie auf der PS2.
