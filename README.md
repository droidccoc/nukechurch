# Daily Package

Klickerspiel in einer Cyber-Kirche, alles in PS2-Grafik. Von der Kirche führen Türen in die Räume. Dort sendet jeder Klick Signale, dafür kauft man Maschinen und bricht weitere Türen auf. Einmal am Tag geht das Päckchen auf und gibt eines von 36 Objekten, das dauerhaft einen Bonus bringt.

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
- **Wächter und Fähigkeiten** (unter „Upgrades“): Die eigene Stärke beim Tippen steigt Stufe um Stufe und verdoppelt sich alle zehn. Ab Stufe 40 treibt der Wächter auch alle Maschinen an, alle zehn Stufen doppelt so stark (`keeperDrive`). Ab Stufe 10, 25, 45 und 70 gibt es Thunder, Ghost Choir, Golden Hour und Overdrive. Sie kosten Energie, die sich beim Tippen und mit der Zeit füllt.
- **Anteile:** Ausgemessen mit der Simulation kommt rund 40 % der Signale in der Mitte des Spiels und rund ein Drittel am Ende vom eigenen Tippen. Den größten Rest tragen die Maschinen, vor allem während man weg ist (`KEEPER.pctMax`, `KEEPER.fade`, `AWAY`).
- **Anfang:** Die Zahlen sollen langsam steigen. Vorankommen soll man durch die eigene Wächterstufe: alle zehn Stufen zählt Tippen doppelt (`KEEPER`), die ersten Maschinen helfen nur mit. Alte Spielstände rechnet `calmer()` in `spiel.js` um.
- **Frequenz:** zeigt, wie weit ein Durchlauf gekommen ist (fünf Stufen je Zehnfaches an Signalen). Alle fünf Stufen gibt es Weihrauch, und sie bestimmt, wie viele Stufen das Artefakt bei der Wiederbelebung bekommt.
- **Prüfungen** (Knopf „Trial“ im Raum, ab Frequenz 25): In 90 Sekunden einem Wächter genug Signale abnehmen, nur Tippen und Fähigkeiten zählen. Der Wächter heilt sich dabei, bei Fehlgriffen und verpassten Punkten noch mehr, und wird unter der halben Kraft wütend (`TRIAL`). Jeder Fehler (daneben tippen oder Punkt verpassen) kann den Kampf sofort beenden: beim ersten mit 10 %, beim zweiten mit 30 %, der dritte beendet ihn immer (`fall`). Nach zwei Niederlagen ist er müde und heilt nur noch halb so schnell. Die Chancen-Anzeige misst das eigene Tempo (`S.pace`). Das geht endlos weiter.
- **Altar:** Bis zu drei Objekte der Sammlung kreisen um das Klickziel. Ihr Bonus zählt 3-fach, und große Punkte laden sie auf, bis sie alles auf einmal abgeben. Plätze gibt es bei 1, 8 und 16 gefundenen Objekten.
- **Maschinen** rechts (am Handy unter „Machines“) senden von selbst. Jede steht einmal im Raum und entwickelt sich durch acht Formen weiter (bei 1, 10, 25, 50, 100, 150, 200 und 300 Stück). Bei 10, bei 25 und danach alle 25 Stück verdoppelt sie ihre Leistung (`MILE`), ab 25 stärkt sie zusätzlich etwas anderes. Am Handy stehen nur die vier teuersten im Bild. Nachbarn sind verbunden, verstärken sich und geben Schübe weiter, die bei Treffern aus der Mitte kommen.
- **Räume:** Server Room, Organ Chamber, Culture Vault, Reactor Nave, Thorn Garden, Bell Foundry, Drowned Baptistry, Halo Chapel und Star Vault kosten Signale (in dieser Reihenfolge, festgelegt in `LOOKS` in daten.js). Die Preise stehen in `DOOR` und sind mit der Simulation ausgemessen: der Server Room nach rund 20 Minuten Spielzeit, der letzte Raum nach rund sechs Monaten mit 40 Minuten am Tag. Nach einer Wiederbelebung beginnt man wieder im ersten Raum und öffnet die Türen neu. Jede geöffnete Tür macht alles für immer 10 % stärker (`DOOR.gift`, multipliziert sich). `S.top` merkt sich die meisten je offenen Räume, `S.opened` alle Öffnungen. Das große Tor geht mit 40 Minuten am Tag nach rund neun Monaten auf. Die Maschinen eines neuen Raums passen sich der eigenen Stärke an. Jeder Raum hat drei Bosse (`BOSS_PLAN`): erst den Wächter, dann seine zweite und dritte Gestalt. Jeder hat eigene Maschinen, eigene Upgrades und ein eigenes Klickziel. Testknöpfe in der Kirche beim Päckchen: alle Räume ansehen (`peek`), Bosskampf ansehen, Prestige ansehen oder auslösen, neues tägliches Päckchen (`testOnly`).
- **Open package:** gibt ein Objekt. Nach dem Start kommt das erste Päckchen nach 5 Minuten, die nächsten nach weiteren 10 min, 30 min, 1 h, 3 h und 6 h, danach jeden Tag um 9 Uhr Ortszeit (`PACKAGES.daily`). Zwei können bereitliegen, dann steht die Uhr, bis man eins öffnet. Einstellen: `PACKAGES` in `src/objekte.js`. Jedes Objekt gibt dauerhaft einen Bonus. Findet man es noch einmal, sammelt man das Doppelte. Mit Doppelten steigt es bis Stufe 10 (`OBJ.need`), für Weihrauch bekommt man ein Doppeltes nach Wahl (`OBJ.swap`). Neun Sets aus je vier Objekten geben Extra-Boni ab zwei und ab vier.
- **Buch in der Krypta:** ein Kapitel je Seltenheit mit Lesezeichen, Bild, Stufe und Doppelten jedes Objekts, hinten die Sets. Auf der ersten Seite steht, was man gerade verbessern kann. Eine Kerze aus Weihrauch verdoppelt alles für zehn Minuten. Es gibt nur dieses eine Buch: Die Seiten liegen schon beim Hingehen perspektivisch auf dem Buch auf dem Pult (`place` in `buch.js`, `placeBook` in `main.js`), zum Lesen beugt sich die Kamera darüber (`lean` in `krypta.js`). Beim Blättern folgt das Blatt dem Finger.
- **Atom:** taucht ab und zu neben dem Klickziel auf (`src/klicker/zeichen.js`). Antippen bringt Signale, Weihrauch oder selten ein Objekt.
- **Kreuz:** taucht ab und zu auf, antippen bringt einen Segen: fünffaches Tippen, dreifach alles oder Signale. Dazu kommen ein Auge, das man schließt, und eine Glocke.
- **Tägliche Quests** („Daily quests“, im Code `vow`): jeden Tag drei kleine Aufgaben (`VOW_LIST`). Jede bringt Signale und Weihrauch, alle drei zusammen für immer 3 % auf alles. Ab dem dritten Raum führt eine davon in einen anderen Raum als den hintersten.
- **Belohnung der Bosse:** Signale oder mit 20 % Wahrscheinlichkeit ein Päckchen mit einem Objekt (`TRIAL.box`, `TRIAL.loot`). Es wartet oben beim Päckchen in der Kirche.
- **Der Seher** steht ganz hinten in der Kirche auf dem Altar (`src/klicker/seher.js`, nach einem Bild des Nutzers): ein abstraktes Tiefseewesen aus Knochen, Glas und Licht: goldener Kopfschild mit Fühlern und zwei großen Hörnern, eine Wirbelsäule mit Rippen und schwingendem Schwanz, Fächer aus feinen Strahlen mit Perlenrand, eine türkise Rochenscheibe mit magenta Skelett und vier Büschel aus blauen Fingern. Der leuchtende Kern ist sein Auge. Schläft er, legen sich Fächer und Finger an und ein Lid schließt das Auge, ist er wach, spreizt sich alles weit. Für jeden offenen Raum brennt eine Kerze. Antippen führt zur Wiederbelebung. Im Code heißt der Ort noch `baba`.
- **Das Ziel:** Das große Tor, ein Orchideenwesen (`src/raum/orchidee.js`), öffnet sich, wenn alle zehn Räume offen, 960 Prüfungen gewonnen und alle Objekte gefunden (zurzeit 36) sind (`GOAL`). Dann kann man die Kirche verlassen. Danach beginnt das Endspiel: Das Tor schließt sich wieder und verlangt je Pilgerfahrt 16 Prüfungen und 5 fehlerfreie Siege mehr, dafür zählt jedes Mal alles doppelt.
- **Gehen mit Wischen:** In Kirche und Krypta gibt es keine Pfeile. Nach unten wischen geht in Blickrichtung, nach oben rückwärts, zur Seite dreht man sich um (`WALK` in `src/main.js`). Auch die Treppe aus der Krypta geht man so selbst hinauf. In der Krypta läuft man mit dem Finger schneller und mit Schwung (`touch`, `fling`), und vom letzten Objektpaar führt der nächste Wisch direkt ins Buch. Am Computer: scrollen, seitlich ziehen oder Pfeiltasten.
- **Sprachen:** Englisch, Deutsch und Französisch, umschalten unter „Options“ in der Kirche. Beim ersten Start gilt die Sprache des Geräts. Das Spiel ist auf Englisch geschrieben, `src/klicker/sprache.js` übersetzt, was auf dem Bildschirm erscheint. Wörterbuch: `sprache-texte.js`. Eigennamen bleiben gleich. Neue Texte dort eintragen, beim Entwickeln zeigt `__fehlt` in der Konsole, was fehlt.
- **Startplatz und Rundgang** (`LANE`, `ringPose` in `src/main.js`): In der Mitte stehen „Play“ und „Collection“. Mit dem Finger nach rechts geht es zu den Quests, noch einmal nach rechts zum großen Tor, dann zum Päckchen und wieder zur Mitte, nach links andersherum. Bei Quests und Päckchen steht man erst weiter weg wie am Tor, mit Wischen nach unten tritt man heran. Die Quests stehen in einer Kammer im Stil der Räume (`src/klicker/kammer.js`). Bei den Quests (Tiefsee-Kammer mit Spiegelfenstern an beiden Seiten) hält Schwester Hesper, ein gläserner Tintenfisch, ein großes Buch (`src/klicker/beichte.js`), die Seiten sind HTML und liegen wie beim Buch in der Krypta genau auf dem 3D-Buch (`placeQuestBook`). Das Päckchen schwebt in einem Mandala-Raum (`src/klicker/mandala.js`): nach zwei Bildern des Nutzers (Tafeln in `src/klicker/tafel.js`): hinten eine große Tafel mit goldenen Strahlen, Farbringen, weißer Scheibe und Speichenrad, ringsum hellblaue Strahlentafeln. Das Päckchen schwebt wie eine Sonne in einem Zackenkranz, umschlungen von gelben und blauen Sichelbändern, darunter eine dunkle Spitze mit rosa-gelben Flammen, Planeten im Raum und ein violetter Planet als Boden. Beim Öffnen kreist die Kamera um das Objekt, rundherum Sternenhimmel. Die Vorhalle (`src/klicker/vorhalle.js`) hat vier Bögen, dunkle Tafeln mit leuchtenden Staatsquallen auf den Wandstücken, Perlensäulen, Rippen zu einem Lichtauge und einem Kaleidoskop im Boden. Gedreht wird dabei die Kirche um die Kamera, damit das Öffnen des Päckchens unverändert bleibt. Aus der Krypta geht man rückwärts die Treppe hinauf.
- **Ablauf beim Seher:** Die Wiederbelebung spielt am Altar in der Kirche (`src/klicker/ritus.js`): Die Kirche versinkt in Tiefsee-Dunkel mit Meeresschnee, Knochenrippen wachsen als Käfig um den Seher, ein Ringtunnel saugt alle Signale als Plankton hinein, dann schlagen die Rippen auf wie eine Blüte mit Blitz, Lichtsäule, Druckwellen und Strahlenfächer, danach Quallenringe und Blasen (Zeiten in `RITE`, Käfig in `CAGE`), solange sind alle Knöpfe weg. Bei dem Seher sieht man auch alle Artefakte.
- **Aufgeräumt:** Beim Päckchen führt „Play“ vor die Tür des zuletzt besuchten Raums. Bei den Türen sieht man nur Raumnamen, Wächter und den Zähler. Die Objekte verwaltet man im Buch am Pult ganz hinten im Keller (`src/klicker/buch.js`), die Bosse stehen in der Leiste neben „Trophies“.
- **Hände am Tor:** Zwei große Hände halten die Torflügel zu und lassen erst los, wenn alle Bedingungen erfüllt sind.
- **Mitwachsende Bosse:** Ab Prüfung 24 richtet sich die Kraft des Bosses nach der eigenen Stärke (`blend`, `aim` in `TRIAL`), nach einem Sieg sind 8 Minuten Pause (`rest`).
- **Tutorial** (`src/klicker/tutorial.js`): Eine Sprechblase führt neue Spieler in sechs Schritten durch die ersten Minuten, dazu kommt je ein Hinweis beim ersten Boss und beim Seher. Unter „Options“ startet „Show tutorial“ es noch einmal.
- **Bosses** (Reiter neben „Trophies“) zeigt alle 30 Bosse: besiegte in Farbe, alle anderen als Umriss. Neue **Trophäen** erscheinen als goldene Plakette oben rechts, höchstens eine alle drei Minuten und keine während des Tutorials (`CUP_GAP` in `ui.js`). Die übrigen zählt der Reiter „Trophies“.
- **Autopilot** unter „Options“: spielt sichtbar von selbst, tippt, kauft, nutzt Fähigkeiten und öffnet Türen. Er gibt nur Signale aus. Wiederbelebungen übernimmt er erst, wenn man das dort einschaltet. Berührt man den Raum, wartet er kurz.
- **Wiederbelebung** („Revive“, im Code `reboot`) beim Seher auf dem Altar: ab 100 Millionen Signalen in einem Durchlauf. Jede bringt genau ein zufälliges von 20 Artefakten, neu oder stärker als vorher (`RISE`). Es bekommt eine Stufe je Zehnfaches an Signalen über der letzten Wiederbelebung. Wer wieder so weit kommt wie beim letzten Mal, bekommt immer mindestens eine Stufe je 20 Zehnerpotenzen, so bleibt niemand stecken (`RISE.steady`, `RISE.push`). Artefakte bleiben für immer, und jede Stufe macht zusätzlich alles 1,4-mal so stark (`ART.grow`). Das multipliziert sich, darum wird die Wiederbelebung ab der Mitte des Spiels immer wichtiger. Reliquien gibt es nicht mehr.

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
| `src/klicker/schilder.css` | Fenster, Felder und kleine Schilder im selben Knochen-Stil wie die Knöpfe |
| `src/klicker/knoepfe.css`, `knochen.js` | Aussehen aller Knöpfe: Knochen und Metall mit Rippenschläuchen, violetter Anzeige, Lämpchen und Wirbel. `knochen.js` malt die Bilder dazu, Farben oben in `RAMP` |
| `src/klicker/punkte.js` | die Punkte: Aussehen und Bewegung je Raum in `STYLE`, Tempo, Größe und Trefferfläche in `FEEL` |
| `src/klicker/laden.js` | Ladebildschirm beim Betreten und Verlassen eines Raums, dazu die Animation beim Reboot und das Ende (`performRite`): Wächter, Tür, Dauer oben in `TIME`. Der Startbildschirm ist ein einziges festes Bild im PS2-Stil: HTML in `index.html` (`#boot`), Bilder in `public/start/` |
| `src/klicker/draussen.js` | die Nachtlandschaft vor der Kirche: Himmel, Kraftwerk, Weg mit Laternen |
| `src/klicker/fassade.js` | die Kirche von außen für den Reboot und das Ende, mit dem Schriftzug zwischen den Türmen |
| `src/klicker/autopilot.js`, `strategie.js` | Autopilot und seine Einkaufsregeln |
| `tester/simulation.mjs` | spielt das Spiel im Zeitraffer mit vier Spielertypen: `node tester/simulation.mjs 14 3` |
| `tester/zeitplan.mjs` | misst, wie lange man für alles braucht und was am meisten Zeit spart: `node tester/zeitplan.mjs 10 60` (rund zehn Minuten) |
| `tester/leben.mjs`, `mensch.mjs` | ein Spielerleben mit den Spielertypen, und wie schnell und genau ein Mensch tippt (Studien mit Quellen) |
| `tester/rundgang.mjs`, `browser.mjs` | spielt das echte Spiel in einem unsichtbaren Browser: tippt, wischt, holt Quests ab, kämpft, belebt wieder. Alles: `node tester/rundgang.mjs`, einzeln: `node tester/rundgang.mjs neuling,quest` |
| `tester/spielbericht.md` | letzter Bericht des Spieltesters. Der Agent selbst steht in `.claude/agents/spieltester.md` |
| `tester/bericht.md` | letzter Bericht des Balance-Agenten |
| `tester/anteile.mjs` | Anteile der Signalquellen und Verstärkungen, dazu Tag und Spielzeit je Tür: `node tester/anteile.mjs 300 '[{}]' 8` (rund 15 Minuten) |
| `tester/durchlauf.mjs` | ganze Spielerleben mit Mittel und Spanne: `node tester/durchlauf.mjs typisch:280,typisch:280` |
| `.claude/agents/balance.md` | der Balance-Agent: Ziele für Spieldauer und Anteile, Werkzeuge und Vorgehen |
| `src/klicker/zeichen.js` | Atom und Kreuz zum Antippen: Aussehen, Dauer und Größe oben in `SIGN` |
| `src/klicker/hand.js` | Form einer Hand, benutzt der Altar |
| `src/klicker/altar.js` | Altar mit dem Seher, Lage, Größe und Takt oben in `ALTAR` |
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
