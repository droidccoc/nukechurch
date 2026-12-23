// Spielt das echte Spiel im Browser wie ein Mensch: tippen, wischen, Knöpfe drücken, nachsehen, ob wirklich etwas passiert.
// Aufruf: node tester/rundgang.mjs [Stationen mit Komma, sonst alle] [--sprache de|en|fr] [--bild 390x844] [--maus]
// Ergebnis: tester/protokolle/rundgang/<Station>-*.jpg und <Station>-….json, dazu eine Übersicht im Terminal.
// Jede Station beginnt mit einem eigenen, vorbereiteten Spielstand in einem leeren Browser. Die Stationen stehen unten in STATIONS.
import fs from 'node:fs';
import { startBrowser, startServer, wait } from './browser.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const LANG = opt('sprache', 'de'), SIZE = opt('bild', '390x844').split('x').map(Number), MOUSE = args.includes('--maus');
const only = args.find((a) => !a.startsWith('--'))?.split(','), OUT = new URL('./protokolle/rundgang/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

/* ============ VORBEREITETE SPIELSTÄNDE ============ */
// Änderungen am leeren Spielstand. found = so viele Objekte sind gefunden, machines = Stück je Maschine in offenen Räumen
const MID = { tut: 99, tips: ['trial', 'baba'], keeper: 60, signals: 1e9, run: 1e9, allTime: 1e12, rooms: 5, top: 5, opened: 2, best: 45, freq: 45, bytes: 200, clicks: 500, found: 10, machines: 30 };
const LATE = { ...MID, keeper: 300, signals: 1e60, run: 1e60, allTime: 1e70, rooms: 12, top: 12, opened: 40, best: 300, freq: 300, seals: 960, reboots: 20, found: 99, machines: 60 };

/** Startet das Spiel mit einem Spielstand. save = null: neuer Spieler */
async function begin(T, save) {
  const { p, url } = T; await p.go(url + 'favicon.png');
  await p.run(async (save, lang) => {
    localStorage.clear(); localStorage.setItem('sprache', lang); if (!save) return;
    const G = await import('/src/klicker/spiel.js'), D = await import('/src/klicker/daten.js'), { found = 0, machines = 0, ...rest } = save, files = D.OBJECTS.slice(0, found).map((o) => o.file);
    const S = { ...G.fresh(), ...rest, relics: Object.fromEntries(files.map((f) => [f, 1])), owned: D.MACHINES.map((m) => (m.room < rest.rooms ? machines : 0)), last: Date.now() };
    localStorage.setItem('nukechurch_klicker', JSON.stringify(S)); localStorage.setItem('owned', JSON.stringify(files)); localStorage.setItem('packs', JSON.stringify({ have: 0, step: 6, from: Date.now() }));
  }, save, LANG);
  const t = Date.now(); await p.go(url);
  if (!(await p.until(() => document.body.dataset.mode === 'idle' && !document.body.classList.contains('booting') && !document.getElementById('boot')?.offsetParent && getComputedStyle(document.getElementById('blende')).pointerEvents === 'none', 90000))) throw new Error('Das Spiel startet nicht');
  await p.run(async () => { window.G = await import('/src/klicker/spiel.js'); window.__wo = []; addEventListener('error', () => { if (__wo.length < 500) __wo.push([document.body.dataset.mode, G.room, document.getElementById('tabbody').classList.contains('hidden') ? 'kein Menü' : 'Menü ' + document.getElementById('tabbody').dataset.t, Math.round(performance.now()), JSON.stringify(__test.camera.position.toArray().map((x) => +x.toFixed(1))), G.fight ? 'Kampf' : '']); }); }); T.note('ladezeit', `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
const state = (T) => T.p.run(() => ({ mode: document.body.dataset.mode, place: document.body.dataset.place, lane: document.body.dataset.lane, nave: document.body.dataset.nave, room: G.room, signals: G.S.signals, modal: !document.getElementById('modal').classList.contains('hidden') }));

/** Tippt auf einen Knopf wie mit dem Finger und meldet, wenn er fehlt, außerhalb liegt oder verdeckt ist */
async function press(T, sel, { ms = 8000, need = true } = {}) {
  const at = await T.p.until((sel) => {
    for (const e of document.querySelectorAll(sel)) {
      const s = getComputedStyle(e); let r = e.getBoundingClientRect(); if (!r.width || s.visibility === 'hidden' || e.disabled) continue;
      if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); }
      let hid = false; if (r.left + r.width / 2 > innerWidth || r.left + r.width / 2 < 0) { e.scrollIntoView({ block: 'nearest', inline: 'center' }); r = e.getBoundingClientRect(); hid = true; }      // wie jemand, der die Leiste zur Seite schiebt
      let x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      let top = document.elementFromPoint(x, y); if (!hid && !(top && (e === top || e.contains(top))) && e.parentElement.scrollWidth > e.parentElement.clientWidth + 4) { e.scrollIntoView({ block: 'nearest', inline: 'center' }); r = e.getBoundingClientRect(); hid = true; x = r.left + r.width / 2; y = r.top + r.height / 2; top = document.elementFromPoint(x, y); }
      return { x, y, hid, free: !!top && (e === top || e.contains(top)), by: top ? top.id || top.className || top.tagName : '' };
    } return null;
  }, ms, sel);
  if (!at) { if (need) T.bug(`Knopf ${sel} ist nicht erreichbar`); return false; }
  if (!at.free) T.bug(`Knopf ${sel} ist verdeckt von „${at.by}“`);
  if (at.hid) T.hint(`Knopf ${sel} sieht man erst, wenn man die Leiste zur Seite schiebt`);
  await T.p.tap(at.x, at.y); await wait(250); return true;
}
/** Fenster: drückt den Knopf mit der Nummer i, sonst den goldenen */
const answer = (T, i) => press(T, i === undefined ? '#modal:not(.hidden) button.gold[data-i]' : `#modal:not(.hidden) button[data-i="${i}"]`);
/** Tippt sek Sekunden lang Punkte an. until = Funktion in der Seite, die das Tippen vorher beendet. Ergebnis: Zahl der Tipps */
async function play(T, sek, until) {
  const end = Date.now() + sek * 1000; let taps = 0;
  while (Date.now() < end) {
    if (until && await T.p.run(until)) break;
    const q = await T.p.run(() => { const { buehne, camera } = __test, l = buehne.wherePoints(camera, innerWidth, innerHeight).filter(([x, y]) => document.elementFromPoint(x, y)?.id === 'scene'); return l[0] || null; });
    if (q) { await T.p.tap(q[0], q[1]); taps++; await wait(200); } else await wait(80);
  } return taps;
}
/** Wischt am Startplatz zur Seite: 1 = nach rechts, -1 = nach links. Sucht dafür eine Stelle ohne Knöpfe */
async function side(T, d) {
  const x = T.p.size[0] * (d > 0 ? 0.36 : 0.86), y = await T.p.run((x) => { for (const k of [0.6, 0.55, 0.65, 0.7, 0.75, 0.8, 0.85, 0.5, 0.4]) if (document.elementFromPoint(x, innerHeight * k)?.id === 'scene') return innerHeight * k; return innerHeight * 0.7; }, x);
  await T.p.swipe(d * T.p.size[0] * 0.5, 0, x, y);
}
/** Tritt an Buch oder Päckchen heran. Beginnt mit Abstand zu den Testknöpfen, sonst trifft der Finger sie */
async function closer(T) { const x = T.p.size[0] * 0.8, y = await T.p.run((x) => { for (const k of [0.55, 0.5, 0.6, 0.45, 0.4]) if (document.elementFromPoint(x, innerHeight * k)?.id === 'scene') return innerHeight * k; return innerHeight * 0.45; }, x); await T.p.swipe(0, Math.min(200, T.p.size[1] * 0.4), x, y); }
/** Geht in der Kirche weiter, bis man am Ort steht */
async function walkTo(T, place, dy = 170) { for (let i = 0; i < 12; i++) { if ((await state(T)).place === place) { await wait(1200); return true; } await T.p.swipe(0, dy); await wait(900); } T.bug(`Mit Wischen kommt man nicht nach „${place}“`); return false; }
async function enter(T, r) { await T.p.run((r) => document.querySelector(`.door[data-room="${r}"]`).click(), r); return !!(await T.p.until((r) => document.body.dataset.mode === 'room' && G.room === r && !document.body.classList.contains('entering') && !document.getElementById('laden').classList.contains('on'), 60000, r)); }
/** Sucht Texte, die abgeschnitten sind, und Knöpfe, die außerhalb liegen oder für den Finger zu klein sind */
async function look(T, where) {
  const list = await T.p.run((touch) => {
    const out = [], name = (e) => (e.getAttribute('aria-label') || e.textContent || e.id).trim().replace(/\s+/g, ' ').slice(0, 40), test = '#peekBtn, .testOnly';
    for (const e of document.querySelectorAll('button, #toast, #coach, .card, .item, .vow, h3, h4')) {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden' || +s.opacity < 0.1 || !e.offsetParent || e.matches(test) || e.closest('.hidden')) continue;
      if (r.bottom < 0 || r.top > innerHeight) continue;
      if (r.left < -2 || r.right > innerWidth + 2) out.push(`ragt seitlich aus dem Bild: „${name(e)}“`);
      if (e.scrollWidth > e.clientWidth + 3 && s.overflowX !== 'visible' && s.overflowX !== 'auto') out.push(`Text abgeschnitten: „${name(e)}“`);
      if (touch && e.tagName === 'BUTTON' && !e.disabled && Math.min(r.width, r.height) < 32) out.push(`für den Finger klein (${Math.round(r.width)}x${Math.round(r.height)}): „${name(e)}“`);
    } return [...new Set(out)];
  }, T.p.touch); for (const l of list) T.hint(`${where}: ${l}`);
}

/* ============ STATIONEN ============ */
const STATIONS = {
  /** Neuer Spieler: kennt nichts und folgt nur der Sprechblase */
  async neuling(T) {
    await begin(T, null); await T.shot('start'); const t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 1000); let step = -1, since = t0, taps = 0, stuck = false;
    while (sec() < 240) {
      const q = await T.p.run(() => { const e = document.querySelector('[data-coach]'), r = e?.getBoundingClientRect(); return { tut: G.S.tut, text: document.getElementById('coach').classList.contains('on') ? document.getElementById('coachText').textContent : '', lit: r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null, mode: document.body.dataset.mode, drawer: document.body.classList.contains('drawer'), modal: !document.getElementById('modal').classList.contains('hidden'), nave: +document.body.dataset.nave, sig: G.S.signals }; });
      if (q.tut !== step) { if (step >= 0) T.note(`schritt ${step + 1}`, `${Math.round((Date.now() - since) / 1000)} s, danach ${Math.round(q.sig)} Signale`); step = q.tut; since = Date.now(); stuck = false; if (step < 90) await T.shot('schritt' + (step + 1)); }
      if (step >= 90) break;
      if (!stuck && Date.now() - since > 60000) { stuck = true; T.bug(`Neuling hängt seit 1 Minute an Schritt ${step + 1}: „${q.text}“`); await T.shot('haengt'); }
      if (q.modal) { await T.p.run(() => document.querySelector('#modal button.gold, #modal button[data-i]')?.click()); await wait(400); }
      else if (step === 5) { await press(T, '#coachNext'); await wait(400); }
      else if (q.lit) { await T.p.tap(...q.lit); await wait(q.mode === 'idle' ? 2500 : 700); }
      else if (q.mode === 'room' && q.drawer) { await T.p.run(() => document.querySelector('#tabs .sel')?.click()); await wait(400); }
      else if (q.mode === 'room') taps += await play(T, 3); else if (q.mode === 'idle') { await T.p.swipe(0, q.nave > 1 ? -170 : 170); await wait(1500); } else await wait(300);
    }
    T.note('tutorial fertig', step >= 90 ? `nach ${sec()} s mit ${taps} Tipps` : 'nein'); if (step < 90) T.bug('Das Tutorial ist nach 4 Minuten nicht fertig');
    const before = await T.p.run(() => { G.save(); return [G.S.keeper, G.S.owned.reduce((a, b) => a + b, 0), G.S.tut]; }); await T.p.go(T.url); await T.p.until(() => document.body.dataset.mode === 'idle', 90000);
    const after = await T.p.run(async () => { window.G = await import('/src/klicker/spiel.js'); return [G.S.keeper, G.S.owned.reduce((a, b) => a + b, 0), G.S.tut]; }); if (String(before) !== String(after)) T.bug(`Nach dem Neuladen fehlt etwas: vorher ${before}, nachher ${after}`); else T.note('speichern', 'nach dem Neuladen ist alles da');
  },
  /** Fertige Quest im Buch bei Schwester Hesper abholen */
  async quest(T) {
    await begin(T, MID); await T.p.run(() => { G.vows(); for (const q of G.vows()) G.S.vows.base[q.vow.key] = (q.vow.room ? G.S.roomHits[q.room] || 0 : G.S[q.vow.key] || 0) - q.vow.n; });
    await side(T, 1); await wait(1800); if ((await state(T)).lane !== 'quests') T.bug('Ein Wisch nach rechts führt nicht zu den Quests'); await T.shot('weit'); await closer(T); await wait(2200); await T.shot('buch'); await look(T, 'Quest-Buch');
    const n = await T.p.run(() => document.querySelectorAll('#questBook [data-vow]').length); if (n !== 3) T.bug(`Im Buch stehen ${n} statt 3 Knöpfe zum Abholen`);
    for (let i = 1; i <= 3; i++) { const v = await T.p.run(() => [G.S.vows.done.length, G.S.bytes]); if (!(await press(T, '#questBook [data-vow]'))) break; await wait(900); const w = await T.p.run(() => [G.S.vows.done.length, G.S.bytes]); if (w[0] !== v[0] + 1 || w[1] <= v[1]) { T.bug(`Quest ${i} lässt sich nicht abholen`); break; } }
    await wait(800); await T.shot('abgeholt'); const d = await T.p.run(() => [G.S.vows.done.length, G.S.vowDays]); T.note('abgeholt', `${d[0]} von 3, Tagesbonus ${d[1] ? 'ja' : 'nein'}`);
  },
  /** Wiederbelebung beim Seher */
  async wiederbelebung(T) {
    await begin(T, { ...MID, signals: 1e14, run: 1e14 }); if (!(await walkTo(T, 'baba'))) return; await T.shot('seher');
    await T.p.tap(T.p.size[0] / 2, T.p.size[1] * 0.62); await wait(900); if (!(await state(T)).modal) return T.bug('Antippen des Sehers öffnet kein Fenster'); await T.shot('frage'); await answer(T);
    if (!(await T.p.until(() => document.body.classList.contains('rite'), 8000))) return T.bug('Die Wiederbelebung beginnt nicht');
    const t = Date.now(); for (const [i, s] of [2, 4, 4, 3].entries()) { await wait(s * 1000); if (await T.p.run(() => document.body.classList.contains('rite'))) await T.shot('ablauf' + (i + 1)); }
    if (!(await T.p.until(() => !document.body.classList.contains('rite'), 60000))) return T.bug('Die Wiederbelebung endet nicht'); T.note('dauer', `${Math.round((Date.now() - t) / 1000)} s`); await wait(1200); await T.shot('artefakt');
    const s = await T.p.run(() => ({ n: G.S.reboots, art: G.artLevels(), rooms: G.S.rooms, keeper: G.S.keeper })); T.note('danach', JSON.stringify(s)); if (s.n !== 1 || s.art < 1 || s.rooms !== 3 || s.keeper !== 1) T.bug('Der Spielstand nach der Wiederbelebung stimmt nicht: ' + JSON.stringify(s));
    await answer(T); if (!(await enter(T, 2))) T.bug('Nach der Wiederbelebung kommt man nicht ins Ossuary'); else { await play(T, 5); T.note('weiterspielen', `${Math.round((await state(T)).signals)} Signale nach 5 s`); }
  },
  /** Bosskampf: annehmen, tippen, Ausgang prüfen */
  async boss(T) {
    await begin(T, { ...MID, keeper: 120 }); if (!(await enter(T, 3))) return T.bug('Der Server Room öffnet sich nicht'); await wait(800); await T.shot('raum'); if (!(await press(T, '#trialBtn'))) return; await wait(700); await T.shot('frage'); await answer(T); await wait(1200);
    if (!(await T.p.run(() => !!G.fight))) return T.bug('Der Kampf beginnt nicht'); await T.shot('kampf'); const taps = await play(T, 95, () => !G.fight); await wait(900); await T.shot('ende');
    const s = await T.p.run(() => ({ laeuft: !!G.fight, siege: G.S.seals, verloren: G.S.lost })); T.note('ausgang', `${s.siege ? 'gewonnen' : 'verloren'} nach ${taps} Tipps`); if (s.laeuft) T.bug('Der Kampf endet nicht');
  },
  /** Tägliches Päckchen öffnen */
  async paeckchen(T) {
    await begin(T, MID); await T.p.run(() => document.getElementById('resetTimer').click()); await side(T, -1); await wait(1800); if ((await state(T)).lane !== 'pack') T.bug('Ein Wisch nach links führt nicht zum Päckchen'); await closer(T); await wait(1500); await T.shot('bereit'); const n = await T.p.run(() => Object.keys(G.S.relics).length + Object.values(G.S.dup).reduce((a, b) => a + b, 0));
    if (!(await press(T, '#openBtn'))) return; let taps = 0; for (; taps < 80 && (await T.p.until(() => document.body.dataset.mode === 'tapping', taps ? 100 : 6000)); taps++) { await T.p.tap(T.p.size[0] / 2, T.p.size[1] * 0.42); await wait(120); } T.note('tipps', taps);
    if (!(await T.p.until(() => document.body.dataset.mode === 'reveal', 25000))) return T.bug('Nach dem Antippen erscheint kein Objekt'); await wait(1500); await T.shot('objekt'); await look(T, 'Objekt');
    if ((await T.p.run(() => Object.keys(G.S.relics).length + Object.values(G.S.dup).reduce((a, b) => a + b, 0))) !== n + 1) T.bug('Das Objekt fehlt danach in der Sammlung'); await press(T, '#openBtn'); if (!(await T.p.until(() => document.body.dataset.mode === 'idle', 8000))) T.bug('„Weiter“ führt nicht zurück in die Kirche');
  },
  /** Krypta: Objekt ansehen, Buch lesen, wieder hinaus */
  async sammlung(T) {
    await begin(T, MID); await press(T, '#collBtn'); if (!(await T.p.until(() => document.body.dataset.mode === 'crypt', 25000))) return T.bug('Der Knopf „Sammlung“ führt nicht in die Krypta'); await wait(1500); await T.shot('gang'); await look(T, 'Krypta');
    if (await press(T, '#tags .tag')) { if (await T.p.until(() => document.body.dataset.mode === 'closeup', 4000)) { await wait(1500); await T.shot('objekt'); await press(T, '#vBack'); } else T.bug('Ein gefundenes Objekt lässt sich nicht ansehen'); }
    await wait(800); const reads = () => T.p.run(() => document.body.classList.contains('reading')); for (let i = 0; i < 40 && !(await reads()); i++) { await T.p.swipe(0, 250, undefined, 250); await wait(350); } if (!(await reads())) return T.bug('Mit Wischen kommt man nicht bis zum Buch'); await wait(2800); await T.shot('buch'); for (let i = 1; i <= 3; i++) { await press(T, '#bookNext'); await wait(1100); } await T.shot('buch-weiter'); await press(T, '#bookClose'); await wait(1200);
    if (await T.p.run(() => document.body.classList.contains('reading'))) T.bug('Das Buch schließt sich nicht');
    for (let i = 0; i < 30 && (await state(T)).mode === 'crypt'; i++) { await T.p.swipe(0, -250, undefined, 600); await wait(350); } if (!(await T.p.until(() => document.body.dataset.mode === 'idle', 15000))) T.bug('Aus der Krypta kommt man mit Wischen nicht hinaus');
  },
  /** Alle zehn Räume betreten, kurz spielen, Bildrate messen, zurück */
  async raeume(T) {
    await begin(T, LATE);
    for (let r = 2; r < 12; r++) {
      const t = Date.now(); if (!(await enter(T, r))) { T.bug(`Raum ${r} öffnet sich nicht`); return; } const load = (Date.now() - t) / 1000; await wait(1500); await T.shot('raum' + r);
      const a = (await state(T)).signals, hits = await T.p.run(() => G.comboState().p), taps = await play(T, 5), b = await state(T), k = await T.p.run(() => G.comboState().p); if (!taps) T.bug(`Raum ${r}: In 5 Sekunden taucht kein erreichbarer Punkt auf`); else if (b.signals <= a && k <= hits) T.bug(`Raum ${r}: Antippen bringt nichts`);
      const fps = await T.p.run(() => new Promise((f) => { let n = 0; const t = performance.now(), go = () => { n++; performance.now() - t > 2000 ? f(Math.round(n / 2)) : requestAnimationFrame(go); }; requestAnimationFrame(go); })); T.note(await T.p.run((r) => import('/src/klicker/daten.js').then((D) => D.ROOMS[r].n), r), `Laden ${load.toFixed(1)} s, ${fps} Bilder/s, ${taps} Tipps`);
      if (r === 2) await look(T, 'Raum'); await press(T, '#homeBtn'); if (!(await T.p.until(() => document.body.dataset.mode === 'idle', 40000))) return T.bug(`Aus Raum ${r} kommt man nicht zurück`); await wait(700);
    }
  },
  /** Alle Menüs öffnen, auf Platz und fehlende Übersetzungen prüfen */
  async menues(T) {
    await begin(T, MID); const tabs = async (list, where) => { for (const t of list) { if (!(await press(T, `#tabs [data-t="${t}"]`))) continue; await wait(600); await T.shot(where + '-' + t); await look(T, `${where}, ${t}`); if (t === 'boss') await answer(T); else await press(T, `#tabs [data-t="${t}"]`); await wait(300); } };
    await look(T, 'Kirche'); await tabs(['ach', 'boss', 'opt'], 'kirche'); if (await enter(T, 3)) { await wait(800); await tabs(T.p.size[0] <= 900 ? ['shop', 'up', 'vows'] : ['up', 'vows'], 'raum'); }
    const buy = await T.p.run(() => { const n = G.S.keeper; return G.keeperUp(1) && G.S.keeper === n + 1; }); if (!buy) T.bug('Wächterstufe lässt sich nicht kaufen');
  },
  /** Das große Tor: verschlossen und, mit allem erfüllt, das Ende */
  async tor(T) {
    await begin(T, LATE); await side(T, 1); await wait(1500); await side(T, 1); await wait(2000); if ((await state(T)).place !== 'gate') return T.bug('Zweimal nach rechts wischen führt nicht zum Tor'); await T.shot('tor'); await press(T, '#gateSign'); await wait(700); await T.shot('frage'); if (!(await T.p.run(() => G.canLeave()))) return T.bug('Alles erfüllt, aber das Tor bleibt zu: ' + JSON.stringify(await T.p.run(() => G.goals())));
    await answer(T); await wait(6000); await T.shot('draussen'); if (!(await T.p.until(() => !document.getElementById('modal').classList.contains('hidden'), 60000))) return T.bug('Die letzte Seite erscheint nicht'); await wait(500); await T.shot('ende'); await answer(T); if (!(await T.p.until(() => document.body.dataset.mode === 'idle', 40000))) T.bug('Nach dem Ende kommt man nicht zurück in die Kirche'); T.note('pilgerfahrten', await T.p.run(() => G.S.left));
  },
};

/* ============ ABLAUF ============ */
const wrong = (only || []).filter((k) => !STATIONS[k]); if (wrong.length) { console.error(`Unbekannt: ${wrong.join(', ')}. Es gibt: ${Object.keys(STATIONS).join(', ')}`); process.exit(2); }
const server = await startServer(+process.env.PORT || 5199), browser = await startBrowser(), all = {};
try {
  for (const name of only || Object.keys(STATIONS)) {
    const R = { fehler: [], hinweise: [], werte: {}, bilder: [] }, p = await browser.page({ size: SIZE, touch: !MOUSE }), t = Date.now(), base = `${name}-${LANG}-${SIZE.join('x')}`; all[name] = R; for (const f of fs.readdirSync(OUT)) if (f.startsWith(base + '-') || f === base + '.json') fs.rmSync(OUT + f, { force: true });
    const T = { p, url: server.url, bug: (x) => { if (!R.fehler.includes(x)) R.fehler.push(x); }, hint: (x) => { if (!R.hinweise.includes(x)) R.hinweise.push(x); }, note: (k, v) => { R.werte[k] = v; }, shot: async (k) => { const f = `${base}-${k}.jpg`; await p.shot(OUT + f); R.bilder.push(f); } };
    try { await STATIONS[name](T); } catch (e) { T.bug('Abgebrochen: ' + e.message); await T.shot('abbruch').catch(() => {}); }
    p.errors.forEach((e) => T.bug('Fehler im Spiel: ' + e)); const wo = await p.run(() => window.__wo || []).catch(() => []); if (wo.length) { T.note('programmfehler', `${wo.length} Bilder abgebrochen, zuerst: ${wo[0].join(', ')}; zuletzt: ${wo.at(-1).join(', ')}`); } const miss = await p.run(() => [...(window.__fehlt || [])]).catch(() => []); const names = await p.run(async () => { const D = await import('/src/klicker/daten.js'); return [...D.ROOMS, ...D.MACHINES, ...D.ARTIFACTS, ...D.ACH, ...D.UPGRADES].map((x) => x.n).concat(D.OBJECTS.map((o) => o.name), 'Nukechurch'); }).catch(() => []); if (LANG !== 'en') miss.filter((m) => !names.includes(m) && !/^[IVX]+$/.test(m) && !/^[\d.,]+[A-Za-z]* ?\/ ?s$/.test(m) && !names.some((n) => m.startsWith(n + ' +'))).forEach((m) => T.hint(`Nicht übersetzt: „${m.slice(0, 120)}“`));
    R.sekunden = Math.round((Date.now() - t) / 1000); fs.writeFileSync(`${OUT}${base}.json`, JSON.stringify({ zeit: new Date().toISOString(), sprache: LANG, bild: SIZE, finger: !MOUSE, ...R }, null, 1)); await p.close();
    console.log(`\n== ${name}: ${R.fehler.length ? R.fehler.length + ' Fehler' : 'in Ordnung'} (${R.sekunden} s)`); for (const [k, v] of Object.entries(R.werte)) console.log(`   ${k}: ${v}`); R.fehler.forEach((x) => console.log('   FEHLER  ' + x)); R.hinweise.forEach((x) => console.log('   Hinweis ' + x));
  }
} finally { await browser.stop(); await server.stop(); }
console.log(`\nBilder und Einzelheiten: ${OUT}`); process.exit(Object.values(all).some((r) => r.fehler.length) ? 1 : 0);
