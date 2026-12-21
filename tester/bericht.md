# Balance-Bericht, 21. Dezember 2026

**Gemessen:** acht simulierte Leben zu 300 Tagen, 40 Minuten am Tag in fünf Sitzungen (`node tester/anteile.mjs 300 '[{}]' 8`). Das sind Zahlen aus der Simulation, keine echten Spieler. Der vorige Bericht liegt in `backup/balance-2026-12-20/tester/`.

## Wann was zum ersten Mal aufgeht
| | Tag (Spanne) | Spielzeit (Spanne) |
|---|---|---|
| Server Room | 0,3 (0,3 bis 0,4) | 0,3 h (0,3 bis 0,4) |
| Organ Chamber | 2 (1 bis 2) | 1,4 h (1,1 bis 1,8) |
| Culture Vault | 6 (4 bis 7) | 4,1 h (2,7 bis 5,1) |
| Reactor Nave | 14 (10 bis 19) | 9,2 h (6,7 bis 12,7) |
| Thorn Garden | 28 (24 bis 35) | 18,9 h (16,0 bis 23,6) |
| Bell Foundry | 60 (55 bis 66) | 40,0 h (36,7 bis 44,1) |
| Drowned Baptistry | 99 (94 bis 107) | 66,3 h (62,7 bis 71,2) |
| Halo Chapel | 144 (137 bis 153) | 95,9 h (91,2 bis 101,9) |
| Star Vault | 182 (175 bis 191) | 121,3 h (116,7 bis 127,3) |
| Großes Tor | 269 (258 bis 280) | 179,1 h (172,0 bis 186,8) |

Zwischen Star Vault und Tor sind in rund 80 bis 85 % der Spielzeit alle Räume offen. Im Mittel gibt es 130 Wiederbelebungen in 300 Tagen.

## Anteile in Prozent
Early = erste Woche, Mid = bis etwa Tag 50, Late = danach.

| Woher die Signale kommen | Early | Mid | Late |
|---|---|---|---|
| Tippen | 34 | 41 | 34 |
| Maschinen, während man weg ist | 32 | 36 | 44 |
| Maschinen beim Spielen | 11 | 3 | 1 |
| Atome | 8 | 9 | 5 |
| unsichtbare Hände | 0 | 2 | 8 |
| Donner | 0 | 0 | 3 |
| Bosse | 7 | 1 | 0 |
| Quests | 3 | 1 | 0 |
| Kreuz und Altar | 4 | 8 | 5 |

| Was stärker macht | Early | Mid | Late |
|---|---|---|---|
| Wächterstufe | 36 | 28 | 21 |
| Artefakte | 30 | 35 | 46 |
| geöffnete Türen | 6 | 14 | 22 |
| Sprünge der Maschinen | 10 | 9 | 6 |
| Objekte | 9 | 10 | 4 |
| Upgrades | 5 | 2 | 1 |
| Trophäen | 2 | 1 | 0 |
| Quests | 1 | 1 | 1 |

Wiederbeleben (Artefakte und Türen) macht damit 36 % in Early, 49 % in Mid und 68 % in Late aus.

## Was geändert wurde
- `DOOR.cost`: ab der dritten Tür 1e25, 2e35, 1e46, 1e60, 1e78, 1e100, 1e120 (vorher 5e27, 3e40, 5e53, 5e71, 5e85, 2e100, 2e115).
- `RISE.push` 0,3 (vorher 0,8). Vorher blieb man stecken: In 300 Tagen öffnete kein Leben die Bell Foundry.
- `KEEPER.fade` 0,25 und `late` 8 (vorher 0,58 und 9), damit Tippen am Ende weniger trägt.
- `GOAL.trials` 960 (vorher 24).
- `TRIAL.rest` 480 Sekunden (vorher 1200).
- `wantsReboot` in `strategie.js` wartet, wenn die nächste Tür in höchstens 30 Minuten Einnahmen erreichbar ist.

## Andere Spielweisen
| | Star Vault | Tor |
|---|---|---|
| einmal 40 Minuten am Tag (6 Leben) | Tag 174 bis 207 | Tag 254 bis 300, Mittel 283 |
| 90 Minuten am Tag (2 Leben) | Tag 84 und 86 | Tag 123 und 125 |
| 16 Minuten am Tag (3 Leben, noch mit der Pause 1200) | in 420 Tagen nicht | in 420 Tagen nicht |

## Nicht erreicht oder nicht geprüft
- Tippen liegt am Ende bei 34 % statt 30 %.
- 225 Minuten am Tag und die Zeit nach dem ersten Tor wurden mit diesen Werten nicht ausgemessen.
- Nichts davon wurde im Browser oder von Menschen gespielt.
