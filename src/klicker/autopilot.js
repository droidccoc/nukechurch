// Autopilot: spielt das Spiel sichtbar von selbst. Er tippt die Punkte mit einem leuchtenden Finger an, kauft ein und öffnet Türen.
// Er gibt nur Signale aus. Neustart, Reliquien, Objekte und das tägliche Päckchen bleiben beim Menschen, es sei denn, „Reboots“ ist eingeschaltet.
// Nebenbei führt er Protokoll. Beim Entwickeln landet es auf dem Rechner in tester/protokolle/ und wird vom Test-Agenten ausgewertet.
import * as G from './spiel.js';
import { nextBuy, nextCast, spendRelics, wantsReboot, wantsTrial } from './strategie.js';

/* ============ HIER STELLST DU DEN AUTOPILOTEN EIN ============ */
const PILOT = { bits: 6.39, wobble: 8, pause: 0.15, slip: 0.01, shop: 0.9, look: 4, rest: 4, log: 30 };   // Tempo des Fingers in Bit je Sekunde (gemessen an Menschen, siehe tester/mensch.mjs), Zittern in Bildpunkten, Pause nach jedem Punkt, Anteil der Fehlgriffe, Sekunden zwischen Käufen, so lange bleiben Fenster offen, Ruhe nach einer Berührung, Abstand der Protokollzeilen
/* ============================================================= */
const SAFE = ['Fight', 'Later', 'Keep tapping', 'Continue', 'Great', 'Start', 'Close'];                  // nur diese Knöpfe drückt er in Fenstern

/** H: ready(), idle(), goRoom(r), points(), tap(x,y), drop(), hand(), take(), render(), closeMenu(), say(text) */
export function buildAutopilot(H) {
  const dot = document.createElement('div'); dot.id = 'pilot'; dot.setAttribute('aria-hidden', 'true'); document.body.append(dot);
  const aim = { x: -999, y: -999, v: 900 }; let on = false, reboots = false, hold = 0, pause = 1, shop = 1, look = 0, finger = null, catchT = 0;
  const id = Math.random().toString(36).slice(2, 8), log = { t: 0, since: 0, next: PILOT.log, frames: 0, slow: 0, worst: 0, pat: 0, miss: 0, buys: {}, broke: 0, events: [] };
  const note = (what, name) => { if (on && log.events.length < 60) log.events.push([Math.round(log.t), what, name]); };
  const send = () => {
    const S = G.S, row = { id, t: Math.round(log.t), zeit: new Date().toISOString(), bild: [innerWidth, innerHeight], touch: matchMedia('(pointer: coarse)').matches, raum: G.room, raeume: S.rooms, signale: S.signals, proSek: G.sps(), wisch: G.clickValue(), lauf: S.run, freq: G.freq(), keeper: S.keeper, reliquien: G.relicsFree(), neustart: G.relicGain(), muster: log.pat, fehler: log.miss, fps: Math.round(log.frames / Math.max(1, log.t - log.since)), ruckler: log.slow, laengstesBild: Math.round(log.worst), kaeufe: log.buys, ohneKauf: Math.round(log.broke), ereignisse: log.events };
    if (import.meta.env.DEV) fetch('/__protokoll', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(row) }).catch(() => {});
    Object.assign(log, { since: log.t, frames: 0, slow: 0, worst: 0, pat: 0, miss: 0, buys: {}, broke: 0, events: [] });
  };
  addEventListener('error', (e) => note('Fehler', String(e.message).slice(0, 160))); addEventListener('unhandledrejection', (e) => note('Fehler', String(e.reason).slice(0, 160)));
  G.on('achievement', (a) => note('Erfolg', a.n)); G.on('trial', (won, n) => note('Prüfung', `${n + 1} ${won ? 'gewonnen' : 'verloren'}`)); G.on('object', (r) => note('Objekt', r.name));
  const lift = () => { dot.classList.remove('on'); };
  /** Fährt zum ältesten Punkt und tippt ihn an. Ab und zu greift er daneben wie ein Mensch */
  function play(dt) {
    const list = H.points(); pause -= dt; if (!list.length) return; finger ||= { x: innerWidth / 2, y: innerHeight / 2 };
    const [x, y, r] = list[0], d = Math.hypot(x - finger.x, y - finger.y); if (aim.x !== x || aim.y !== y) { if (Math.hypot(aim.x - x, aim.y - y) > 25) aim.v = d / Math.max(0.05, Math.log2(d / (2 * Math.max(r * 1.45, 40)) + 1) / PILOT.bits); aim.x = x; aim.y = y; }      // neues Ziel: kurze Wege gehen schnell, weite dauern länger
    const go = pause > 0 ? 0 : aim.v * dt; if (d > go) { finger.x += ((x - finger.x) / d) * go; finger.y += ((y - finger.y) / d) * go; } else finger = { x, y };
    dot.style.transform = `translate(${finger.x}px,${finger.y}px)`; dot.classList.add('on'); if (d > go || pause > 0) return;
    const off = Math.random() < PILOT.slip ? 110 : PILOT.wobble, turn = Math.random() * 6.283; pause = PILOT.pause * (0.6 + Math.random() * 0.9); H.tap(x + Math.cos(turn) * off, y + Math.sin(turn) * off);
  }
  function trade() {
    // Nach dem Neustart öffnet sich das Menü, das würde ihn anhalten, deshalb closeMenu
    if (!G.fight && reboots && wantsReboot(G)) { note('Neustart', '+' + G.relicGain()); G.reboot(G.S.reboots % 2 ? 'ignite' : 'seal'); spendRelics(G, (n) => note('Artefakt', n)); H.closeMenu(); H.render(); return; }
    if (!G.fight && wantsTrial(G)) { H.trial(); return; }
    const k = nextCast(G); if (k && G.cast(k.id)) { log.buys.Faehigkeit = (log.buys.Faehigkeit || 0) + 1; H.say(k.n); H.render(); return; }
    if (G.fight) return;                          // im Kampf nicht einkaufen und vor allem keine Tür öffnen, sonst ist er verloren
    let b = null; for (let n = 0; n < 8; n++) { const q = nextBuy(G); if (!q || !q.go()) break; b = q; log.buys[b.kind] = (log.buys[b.kind] || 0) + 1; if (b.kind === 'room') break; }
    if (!b) return; broke = 0; H.render();
    if (b.kind === 'room') { note('Tür', b.name); H.say(`The ${b.name} is open`); lift(); H.goRoom(G.S.rooms - 1); }
  }
  let broke = 0;
  return {
    get on() { return on; }, get reboots() { return reboots; },
    set(v) { on = v; hold = 0; pause = 1; document.body.classList.toggle('pilot', v); if (!v) { lift(); send(); } else note('Start', ''); },
    setReboots(v) { reboots = v; },
    /** Der Mensch greift ein: kurz Pause */
    touched() { if (!on) return; lift(); hold = PILOT.rest; },
    missed() { if (on) log.miss++; }, finished() { if (on) log.pat++; },
    /** läuft in jedem Bild, ms = Dauer des letzten Bildes */
    update(dt, ms) {
      if (!on) return;
      log.t += dt; log.frames++; if (ms > 50) log.slow++; log.worst = Math.max(log.worst, ms); if ((broke += dt) > 5) log.broke += dt; if (log.t >= log.next) { log.next = log.t + PILOT.log; send(); }
      if ((hold -= dt) > 0) return;
      const box = document.getElementById('modal');
      if (!box.classList.contains('hidden')) { lift(); if ((look += dt) > PILOT.look) { look = 0; const b = [...box.querySelectorAll('button')].find((q) => SAFE.includes(q.textContent.trim())); b?.click(); } return; }
      look = 0;
      if (document.body.classList.contains('drawer')) { lift(); return; }                            // Menü offen: nicht dazwischenfunken
      if (!H.ready()) { lift(); if (H.idle() && (pause -= dt) < 0) { pause = 3; H.goRoom(G.S.rooms - 1); } return; }
      if (G.visiting()) { lift(); H.goRoom(G.S.rooms - 1); return; }
      if ((shop -= dt) < 0) { shop = PILOT.shop; trade(); }
      if (H.drop() || H.hand()) { if ((catchT += dt) > 1.2) { catchT = 0; H.take(); } } else catchT = 0;
      play(dt);
    },
  };
}
