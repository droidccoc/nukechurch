# Daily Package

Alle 24 Stunden ein Päckchen öffnen und 3D-Objekte sammeln. Das Päckchen schwebt in einer Cyber-Kirche, die Sammlung steht im Keller darunter, alles in PS2-Grafik.

**Online:** https://droidccoc.github.io/nukechurch/

## Starten

Benötigt [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Danach http://localhost:5173 öffnen.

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

Seltenheiten: `common`, `rare`, `epic`, `legendary`. Der Keller wächst automatisch mit. Vorhandene Dateien nicht umbenennen, sonst gelten sie in alten Spielständen als nicht gefunden.

## Was steht wo

| Datei | Inhalt |
|---|---|
| `src/objekte.js` | Objekte, Seltenheiten, Wartezeit |
| `src/zufall.js` | Zufall, Glücksbonus, Zahl der Tipps |
| `src/main.js` | Ablauf: Öffnen, Kamerafahrten, Bedienung |
| `src/style.css` | Buttons, Schilder, kleine Schriften |
| `src/raum/kirche.js` | Kirche, Farben oben in `CFG` |
| `src/raum/krypta.js` | Keller, Farben oben in `LOOK` |
| `src/raum/tuer.js`, `spiegel.js` | Portal und Wandspiegel |
| `src/raum/formen.js`, `three-raum.js` | Bausteine und Texturen für beide Räume |
| `src/schrift/` | große Schriftzüge, Stile oben in `schrift.js` |
| `src/grafik/ps2.js` | PS2-Look: Auflösung, Farbtiefe, Dreiecke |
| `src/grafik/rahmen.js` | Metallrahmen |
| `src/grafik/feld.js` | Rechenhilfen und Metallfarben |

Ein eigenes Logo als `public/wort.png` ersetzt den Schriftzug „Daily Package“.

Der Spielstand liegt nur im Browser des jeweiligen Geräts.
