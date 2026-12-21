// Spiel-Logik ohne Grafik: Spielstand, Rechnen, Kaufen, Päckchen, Reboot, Speichern.
// Die Oberfläche (ui.js) hört über on(...) mit, was passiert.
import { LOOKS, ACH, ALTAR, ART, ARTIFACTS, CHAPTERS, COST_STEP, CRYPT, DOOR, DROP, ENERGY, FREQ, AWAY, GOAL, KEEPER, LIMIT, MACHINES, MAX_LEVEL, MILE, OBJ, OBJECTS, RARITY, REBOOT_AT, RISE, ROOMS, SETS, SKILLS, TRIAL, VOWS, VOW_LIST, trialPower, milesOf, giftOf, giftSteps, TAP, CANDLE, EVOLVE, RESONANCE, formOf, UPGRADES, inRoom } from './daten.js';

const KEY = 'nukechurch_klicker', OLD_KEY = 'kellersignal_v2';         // OLD_KEY: Spielstand von KELLERSIGNAL, wird einmal übernommen und nie verändert
export const fresh = () => ({
  signals: 0, run: 0, allTime: 0, clicks: 0, owned: MACHINES.map(() => 0), ups: [], bytes: 0,
  v: 2,                                             // Fassung des Wertesystems, ältere Spielstände werden in adopt() umgerechnet
  relics: {},                                       // gefundene Objekte: Datei -> Stufe
  keeper: 1, skills: {}, energy: ENERGY.max,        // Wächter, gekaufte Fähigkeiten, Energie
  art: {},                                          // Artefakte: Kennung -> Stufe
  casts: 0, bought: 0, vowDays: 0, vows: null,      // Zähler für die Gelübde, Tage mit allen dreien, Aufgaben von heute
  left: 0,                                          // wie oft man die Kirche durch das große Tor verlassen hat
  seals: 0, trialAt: 0, lost: 0, pace: 0, clean: 0, close: 0, again: 0,                             // gewonnene Prüfungen, Zeitpunkt der nächsten möglichen
  freq: 0, best: 0,                                 // Frequenz dieses Durchlaufs und die höchste je erreichte
  candle: 0,                                        // bis wann die Weihrauchkerze brennt
  dup: {},                                          // Doppelte: Datei -> Anzahl, die noch nicht verbraucht sind
  eco: 3,                                           // Fassung der Zahlen, siehe calmer()
  mark: RISE.from, boxes: 0,                        // Frequenz, ab der die nächste Wiederbelebung Stufen bringt, Päckchen von Bossen, die oben warten
  reboots: 0, ach: [], packages: 0, glitches: 0, ghosts: 0,
  peak: 0, peakMult: 1, scale: {},                  // beste Einnahmen und ihr Faktor, Anpassung der Räume an die eigene Stärke
  rooms: 3,                                         // Zahl der offenen Räume in diesem Durchlauf. Kirche, Krypta und Ossuary sind immer offen
  top: 3, opened: 0, roomHits: {},                  // meiste je offene Räume, wie oft insgesamt eine Tür geöffnet wurde, große Treffer je Raum
  last: Date.now(), sound: true, music: true,
  tut: 0, tips: [],                                 // Schritt im Tutorial (99 = fertig) und schon gezeigte Hinweise, siehe tutorial.js
  altar: null,                                      // Objekte auf dem Altar (Dateinamen). null = noch nie belegt
  sweets: 0, trances: 0,
});
export let S = fresh();
export let room = 0;                                // wo man gerade steht
export let buffs = [];                              // { id, n, until, mult, click, stop }

const listeners = {};
export const on = (ev, fn) => ((listeners[ev] ||= []).push(fn));
const emit = (ev, ...a) => (listeners[ev] || []).forEach((fn) => fn(...a));

/* ---------- Rechnen ---------- */
let upSet = new Set(), upFrom = null;                // schnelle Suche, denn gerechnet wird in jedem Bild
export const has = (id) => { if (upFrom !== S.ups || upSet.size !== S.ups.length) { upFrom = S.ups; upSet = new Set(S.ups); } return upSet.has(id); };
export const art = (id) => S.art[id] || 0;
const ART_BY = Object.fromEntries(ARTIFACTS.map((a) => [a.id, a]));
/** Wirkung eines Artefakts auf seiner Stufe */
export const artFx = (id, l = art(id)) => Math.round(ART_BY[id].v * l * 1e6) / 1e6;
export const artLevels = () => Object.values(S.art).reduce((a, b) => a + b, 0);
export const level = (r) => S.relics[r.file] || 0;                    // Stufe eines Objekts, 0 = nicht gefunden
/** Stärke eines Objekts auf einer Stufe. 1 = frisch gefunden */
export const objPower = (l) => OBJ.grow ** (Math.max(1, l) - 1);
export const dups = (r) => S.dup[r.file] || 0;
/** So viele Doppelte kostet die nächste Stufe. 0 = höchste Stufe */
export const dupNeed = (r) => (level(r) >= MAX_LEVEL ? 0 : OBJ.need[Math.max(1, level(r)) - 1]);
export const canLevel = (r) => level(r) > 0 && dupNeed(r) > 0 && dups(r) >= dupNeed(r);
export const altarBoost = () => ALTAR.boost + artFx('shrine');
function bonus(fx, filter) { let t = 0; for (const r of OBJECTS) { const l = level(r); if (l && r.fx === fx && (!filter || filter(r))) t += r.v * objPower(l) * (onAltar(r.file) ? altarBoost() : 1); } return t; }
export const onAltar = (file) => !!S.altar?.includes(file);
export const setCount = (q) => q.files.filter((f) => S.relics[f]).length;
/** Summe eines Werts aus den Gaben der Maschinen und den Sets, in Prozent */
export function stat(k) {
  let t = 0; for (let i = 0; i < MACHINES.length; i++) { const g = giftOf(i); if (g[0] === k && S.owned[i] >= 25) t += g[1] * giftSteps(S.owned[i]); }
  for (const q of SETS) { if (q.two[0] !== k) continue; const n = setCount(q); if (n >= 4) t += q.four[1]; else if (n >= 2) t += q.two[1]; }
  return t;
}
const buffMult = () => buffs.reduce((m, b) => m * (b.mult || 1), 1);
/** Faktor auf wirklich alles */
const allMult = () => (1 + DOOR.gift) ** S.opened * (1 + stat('all') / 100) * (1 + artFx('coin')) * ART.grow ** artLevels() * (1 + 0.01 * S.ach.length) * pilgrimGift() * (1 + (VOWS.perDay * S.vowDays) / 100);
export const globalMult = () => keeperDrive() * allMult() * (1 + bonus('sps') / 100) * (1 + stat('mach') / 100) * (1 + artFx('flame')) * buffMult() * buffs.reduce((m, b) => m * (b.mach || 1), 1);
const UPS_OF = MACHINES.map((m, i) => UPGRADES.filter((u) => u.fx.room === m.room));
const NEXT_TO = MACHINES.map((m, i) => { const l = inRoom(m.room), k = l.indexOf(i); return [l[k - 1], l[k + 1]].filter((q) => q !== undefined); });
/** Nachbarn verstärken sich: je weiter sie entwickelt sind, desto mehr */
export const resonance = (i) => 1 + RESONANCE * NEXT_TO[i].reduce((t, q) => t + formOf(S.owned[q]), 0);
export function machineMult(i) {
  let m = resonance(i);
  m *= MILE.mult ** milesOf(S.owned[i]);
  for (const u of UPS_OF[i]) {
    if (!has(u.id)) continue;
    m *= u.fx.mult;
  }
  return m * (1 + bonus('room', (r) => r.m === MACHINES[i].room) / 100);
}
/** Grundpreis und Grundertrag einer Maschine, angepasst an die Stärke beim Öffnen des Raums (DOOR in daten.js) */
export const baseCost = (i) => MACHINES[i].c * (S.scale[MACHINES[i].room]?.c || 1);
export const baseSps = (i) => MACHINES[i].p * (S.scale[MACHINES[i].room]?.p || 1);
export const upCost = (u) => u.cost * (S.scale[u.room]?.c || 1);
export const machineSps = (i) => (S.owned[i] ? baseSps(i) * S.owned[i] * machineMult(i) : 0);
export const rawSps = () => MACHINES.reduce((t, _, i) => t + machineSps(i), 0) * globalMult();
export const stopped = () => buffs.some((b) => b.stop);
export const sps = () => (stopped() ? 0 : rawSps());
export const roomSps = (r) => (stopped() ? 0 : MACHINES.reduce((t, m, i) => t + (m.room === r ? machineSps(i) : 0), 0) * globalMult());
/* ---------- Wächter: die eigene Wischstärke ---------- */
export const keeperPower = (l = S.keeper) => l * KEEPER.mult ** Math.floor(l / KEEPER.jump);
/** Ab Stufe KEEPER.drive treibt der Wächter auch die Maschinen an: alle jump Stufen mult-mal so stark */
export const keeperDrive = (l = S.keeper) => KEEPER.mult ** Math.max(0, Math.floor((l - KEEPER.drive) / KEEPER.jump));
export const keeperPct = (l = S.keeper) => Math.min(KEEPER.pctMax, KEEPER.pct * Math.floor(l / KEEPER.jump)) * KEEPER.fade ** Math.max(0, S.rooms - KEEPER.late);      // in den späten Räumen übernehmen die Maschinen
const series = (c, step, from, n) => Math.ceil((c * step ** from * (step ** n - 1)) / (step - 1));                  // Preis für n Stufen auf einmal
const most = (c, step, from) => Math.max(1, Math.floor(Math.log((S.signals * (step - 1)) / (c * step ** from) + 1) / Math.log(step) + 1e-9));
export const keeperCost = (n = 1) => series(KEEPER.base, KEEPER.step, S.keeper - 1, n);
export const keeperMost = () => most(KEEPER.base, KEEPER.step, S.keeper - 1);
export function keeperUp(n = 1) { const c = keeperCost(n); if (S.signals < c) return false; const before = Math.floor(S.keeper / KEEPER.jump); S.signals -= c; S.keeper += n; emit('keeper', S.keeper, Math.floor(S.keeper / KEEPER.jump) > before); return true; }
const swipeMult = () => (1 + (bonus('click') + stat('swipe')) / 100) * (1 + artFx('finger')) * (1 + artFx('crown'));
/** Eigene Kraft eines Wischers, ohne den Anteil der Maschinen */
const ownSwipe = () => { let v = keeperPower() * allMult(); for (const u of UPGRADES) if (u.fx.click && has(u.id)) v *= u.fx.click; return v * swipeMult() ** (S.keeper > KEEPER.drive ? KEEPER.tap : 1) * buffMult(); };
/** Anteil der Maschinen, den ein einfacher Treffer mitnimmt. Er wächst mit der Wächterstufe, so bleibt Tippen auch später wichtig */
const shareSwipe = () => ((rawSps() * (bonus('clickSps') + keeperPct())) / 100) * swipeMult() ** 0.15;
const clickBuff = () => buffs.reduce((m, b) => m * (b.click || 1), 1);
/** Wert eines einfachen Treffers. m = Faktor aus Gold, Volltreffern und der Besonderheit des Raums. Auf den Anteil der Maschinen wirkt er gedämpft (KEEPER.damp), sonst hinge später alles an einzelnen Punkten */
export const clickValue = (m = 1) => (ownSwipe() * m + shareSwipe() * m ** KEEPER.damp) * clickBuff();
export const critChance = () => Math.min(LIMIT.crit, 2 + bonus('crit') + stat('crit') + artFx('luck'));
export const critPower = () => 10 + artFx('nail');
const goldPower = () => tapRules().sweet * (1 + stat('gold') / 100) * (1 + artFx('honey')) * buffs.reduce((m, b) => m * (b.gold || 1), 1);

/* ---------- Fähigkeiten: kosten Energie, die sich beim Wischen und mit der Zeit füllt ---------- */
export const skillLevel = (k) => S.skills[k.id] || 0;
export const skillCost = (k) => k.cost * k.step ** skillLevel(k);
export const skillPower = (k, l = Math.max(1, skillLevel(k))) => k.power(l) * (k.id === 'thunder' ? 1 + artFx('storm') : 1);
export const skillSec = (k) => k.sec * Math.min(LIMIT.skill, 1 + (bonus('skill') / 100 + artFx('glass')));
export const energyRate = () => Math.min(LIMIT.energy, (1 + artFx('cell')) * (1 + bonus('energy') / 100));
export function skillUp(id) { const k = SKILLS.find((q) => q.id === id), c = skillCost(k); if (S.keeper < k.at || S.signals < c) return false; S.signals -= c; S.skills[id] = skillLevel(k) + 1; return true; }
/** Fähigkeit einsetzen. Ergebnis: null (geht gerade nicht) oder { k, v } mit v = Signale bei Thunder */
export function cast(id) {
  const k = SKILLS.find((q) => q.id === id); if (!skillLevel(k) || S.energy < k.energy || visiting() || buffs.some((b) => b.id === 'skill-' + id)) return null;
  S.energy -= k.energy; S.casts++; const p = skillPower(k);
  if (id === 'thunder') { const v = clickValue() * p; gain(v); strike(v); return { k, v }; }
  addBuff('skill-' + id, k.n, skillSec(k), { choir: { auto: p }, gold: { gold: p, golden: true }, drive: { mach: p } }[id]);
  return { k };
}

const price = (i) => baseCost(i) * (1 - artFx('saw'));
export const cost = (i, n) => series(price(i), COST_STEP, S.owned[i], n);
export const buyMost = (i) => most(price(i), COST_STEP, S.owned[i]);
const BEFORE = MACHINES.map((m, i) => { const l = inRoom(m.room); return l[l.indexOf(i) - 1]; });   // nächstbilligere Maschine im selben Raum
export const unlocked = (i) => MACHINES[i].room < S.rooms && (BEFORE[i] === undefined || S.owned[BEFORE[i]] > 0 || S.allTime >= baseCost(i) * 0.5);
export const chapter = () => CHAPTERS.filter((c) => S.allTime >= c.at).length - 1;
/* ---------- Frequenz, Wiederbelebung, Artefakte ---------- */
const freqAt = (v) => (v < 10 ? 0 : Math.log10(v) * FREQ.per);
export const freq = () => Math.floor(freqAt(S.run) + 1e-9);
/** Weg zur nächsten Frequenz, 0 bis 1 */
export const freqStep = () => { const f = freqAt(S.run); return S.run < 10 ? S.run / 10 : f - Math.floor(f + 1e-9); };
/** So viele Stufen bringt eine Wiederbelebung jetzt. 0 = noch nicht genug Signale */
const riseNew = () => Math.max(0, Math.floor((freqAt(S.run) - S.mark) / RISE.per + 1e-9));
/** So viele Stufen gibt es mindestens, wenn man wieder so weit kommt wie beim letzten Mal. So bleibt man nie stecken */
export const riseBase = () => Math.max(1, Math.floor(S.mark / FREQ.per / RISE.steady));
export const riseLevels = () => (S.run < REBOOT_AT || freqAt(S.run) < S.mark - 1e-9 ? 0 : Math.max(riseBase(), riseNew()));
/** So viele Signale braucht dieser Durchlauf für die nächste Stufe */
export const nextRiseAt = () => Math.max(REBOOT_AT, 10 ** ((S.mark + (riseLevels() ? (riseLevels() + 1) * RISE.per : 0)) / FREQ.per));
export const artFull = (a) => art(a.id) >= (a.max || Infinity);
/** Ein zufälliges Artefakt steigt um n Stufen. Das allererste ist immer eines der starken. Ist es dabei voll, gehen die übrigen Stufen an ein weiteres. Ergebnis: [{ a, from, to }] */
function grant(n) {
  const got = [];
  while (n > 0) {
    const open = ARTIFACTS.filter((a) => !artFull(a) && !got.some((q) => q.a === a)), fresh = open.filter((a) => !art(a.id)), own = open.filter((a) => art(a.id));
    const pool = !own.length && !got.length && fresh.length === ARTIFACTS.length ? fresh.filter((a) => a.first) : fresh.length && (!own.length || Math.random() < RISE.fresh) ? fresh : own.length ? own : open; if (!pool.length) break;
    const a = pool[Math.floor(Math.random() * pool.length)], from = art(a.id), to = Math.min(a.max || Infinity, from + n); S.art[a.id] = to; n -= to - from; got.push({ a, from, to });
  }
  return got;
}
export const eventRate = () => (1 + bonus('event') / 100) * (1 + artFx('radio'));
export const packageRate = () => (1 + bonus('pkg') / 100) * (1 + artFx('post'));
const incense = (n) => { const b = Math.round(n * (1 + artFx('smoke'))); S.bytes += b; return b; };
export const offlineRate = () => AWAY.rate + AWAY.per * Math.max(0, S.rooms - AWAY.from) + bonus('offline') / 100 + artFx('sleep');

/* ---------- Zahlen ---------- */
// bis T wie gewohnt, danach aa, ab, ac … wie in Tap Titans
const UNITS = ['', 'K', 'M', 'B', 'T'], unit = (e) => UNITS[e] ?? String.fromCharCode(97 + Math.floor((e - 5) / 26), 97 + ((e - 5) % 26));
export function fmt(n, dec) {
  if (n < 1000) return dec && n < 100 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
  const e = Math.floor(Math.log10(n) / 3 + 1e-9), v = n / 1000 ** e;
  return (v < 100 ? (Math.floor(v * 100) / 100).toFixed(2) : Math.floor(v * 10) / 10) + unit(e);
}

/* ---------- Räume ---------- */
let petals = 0;                                     // offene Blätter der Rose
let streak = 0, heat = 0, melt = 0;                 // Klicks bis zum Ausbruch oder Akkord, Hitze der Fäden (0 bis 1), Restzeit der Kernschmelze
/** Werte der Besonderheit eines Raums, gekaufte Raum-Upgrades eingerechnet */
function feature(r) {
  const f = { ...(ROOMS[r].burst || ROOMS[r].heat || ROOMS[r].chord || ROOMS[r].melt || ROOMS[r].wheel || ROOMS[r].grow || ROOMS[r].align) };
  for (const u of UPGRADES) if (u.fx.feat && u.room === r && has(u.id)) Object.assign(f, u.fx.feat);
  return f;
}
/** Anzeige unter dem Klickziel: p = Füllstand von 0 bis 1, text = Beschriftung. null = Raum ohne Klickziel */
export function meter() {
  const R = ROOMS[room], f = feature(room);
  if (R.burst) return { p: streak / f.every, text: `${R.meter} x${f.mult} in ${f.every - streak}` };
  if (R.heat) return { p: heat, text: `${R.meter}: x${(1 + heat * (f.max - 1)).toFixed(1)}` };
  if (R.melt && melt > 0) return { p: melt / f.sec, text: `${R.meter}: x${f.mult}` };
  if (R.grow) return { p: petals / f.max, text: `${R.meter} ${petals} / ${f.max}: x${1 + petals * f.per}` };
  if (R.chord || R.melt || R.wheel || R.align) return { p: streak / f.every, text: `${R.meter} in ${f.every - streak}` };
  return null;
}
/* TEST: alle Räume ansehen, ohne sie zu kaufen. In fremden Räumen bringt Klicken nichts. Zum Entfernen nach „peek“ suchen */
export let peek = false;
export function setPeek(on) { peek = on; }
export const openRooms = () => (peek ? ROOMS.length : S.rooms);
export const visiting = () => room >= S.rooms;
export function enterRoom(r) { if (r < 0 || r >= openRooms()) return false; if (fight) endTrial(false); room = r; streak = heat = melt = petals = 0; return true; }
/** Öffnet die Tür zum nächsten Raum. Räume bleiben auch nach einem Reboot offen. */
/** Preis der nächsten Tür */
export const doorPrice = () => ROOMS[S.rooms]?.cost ?? Infinity;
/** Merkt sich die besten Einnahmen, danach richten sich die Maschinen im nächsten Raum */
function clock() { const calm = buffMult() * buffs.reduce((m, b) => m * (b.mach || 1), 1), now = rawSps() / calm; if (now > S.peak) { S.peak = now; S.peakMult = globalMult() / calm; } }
export function buyRoom() {
  const R = ROOMS[S.rooms];
  if (!R || S.signals < doorPrice()) return false;
  const l = inRoom(S.rooms), first = MACHINES[l[0]], rate = Math.max(1, S.peak);
  S.scale[S.rooms] = { c: (rate * DOOR.first) / first.c, p: (rate * DOOR.first) / DOOR.payback / (first.p * Math.max(1, S.peakMult)) };
  S.signals -= doorPrice(); S.rooms++; S.opened++; S.top = Math.max(S.top, S.rooms); save();
  return true;
}
// wendet die Besonderheit des Raums auf einen Klick an
function roomClick(v, perfect) {
  const R = ROOMS[room], f = feature(room);
  if (R.grow) { const was = petals; if (perfect) petals = Math.min(f.max, petals + 1); return { v: v * (1 + petals * f.per), special: petals === f.max && was < f.max ? R.word : undefined }; }
  if (R.heat) return { v: v * (1 + heat * (f.max - 1)) };
  if (melt > 0) return { v: v * f.mult };
  if (++streak < f.every) return { v };
  streak = 0;
  if (R.melt) { melt = f.sec; return { v, special: R.word }; }
  if (R.wheel) { let x = Math.random() * f.odds.reduce((a, o) => a + o[1], 0), m = f.odds[0][0]; for (const [q, w] of f.odds) { m = q; if ((x -= w) < 0) break; } return { v: v * m, special: `${R.word} x${m}`, jackpot: m >= 200 }; }
  if (R.align) { S.energy = Math.min(ENERGY.max, S.energy + f.energy); return { v: v * f.mult, special: R.word }; }
  return R.burst ? { v: v * f.mult, special: R.word } : { v, plus: sps() * f.sec, special: R.word };
}

/* ---------- Aktionen ---------- */
/* ---------- Prüfungen: Kampf gegen einen Wächter auf Zeit ---------- */
export let fight = null;                            // { n, hp, max, left }
/** Kraft des Bosses. Ab TRIAL.soft mischt sie die feste Kurve mit deiner Stärke, so gibt es weder wochenlange Wände noch plötzliche Sprünge */
export const trialHp = (n = S.seals) => { if (n < TRIAL.soft) return trialPower(n); const h = trialPower(TRIAL.soft) * TRIAL.refGrow ** (Math.min(n, TRIAL.calm) - TRIAL.soft) * TRIAL.refCalm ** Math.max(0, n - TRIAL.calm); const own = (clickValue() * (S.pace || TRIAL.pace) * TRIAL.sec) / (needFactor(n) * TRIAL.aim); return h ** (1 - TRIAL.blend) * Math.max(1, own) ** TRIAL.blend; };
export const trialWait = () => Math.max(0, (S.trialAt - Date.now()) / 1000);
export const trialReady = () => !fight && (S.seals > 0 || S.best >= TRIAL.from) && trialWait() <= 0;
export function startTrial() { if (!trialReady() || room < 2 || visiting()) return false; fight = { n: S.seals, hp: trialHp(), max: trialHp(), left: TRIAL.sec }; return true; }
/* TEST: Kampf zum Ansehen. Er zählt nicht, die Kraft passt sich der eigenen Stärke an */
export function testTrial(n) { if (fight || room < 2) return false; const hp = clickValue() * 380; fight = { n, hp, max: hp, left: TRIAL.sec, test: true }; return true; }
/** Nach mehreren Niederlagen am selben Wächter ist er müde */
export const tired = () => S.lost >= TRIAL.after && !fight?.test;
const tough = (n) => (1 + TRIAL.round * Math.floor(n / (ROOMS.length - 2))) * (tired() ? TRIAL.mercy : 1);
/** So viel muss man insgesamt schaffen: Kraft, Wut, Heilung und ein paar Fehlgriffe zusammen */
function needFactor(n) { return 0.5 + 0.5 / TRIAL.rage + (TRIAL.heal * TRIAL.sec + TRIAL.slip * 8) * tough(n); }
export const trialNeed = (n = S.seals) => trialHp(n) * needFactor(n);
/** Chancen: über 1 reicht die eigene Kraft ungefähr */
export const trialOdds = () => (clickValue() * (S.pace || TRIAL.pace) * TRIAL.sec) / trialNeed();
/* Eigenes Tempo: wie viele einfache Treffer je Sekunde man wirklich schafft, gemessen in Abschnitten von 20 Sekunden, in denen getippt wurde */
let units = 0, unitT = 0;
function measure(dt) { if (!units) return; if ((unitT += dt) < 20) return; const p = Math.min(16, Math.max(1.5, units / unitT)); S.pace = S.pace ? S.pace + (p - S.pace) * 0.25 : p; units = unitT = 0; }
/** Alles, was der Spieler selbst schafft, trifft auch den Wächter. Maschinen zählen nicht */
function strike(v, graze = false) {
  if (!fight) return; v = Math.min(v, fight.max * (graze ? TRIAL.graze : TRIAL.cap) * Math.min(2.4, Math.max(1, TRIAL.even / (S.pace || TRIAL.pace))));      // wer langsamer tippt, darf mit einem Treffer mehr abziehen, so dauern Kämpfe für alle ähnlich lang
  fight.hp -= fight.angry ? v * TRIAL.rage : v; if (!fight.angry && fight.hp > 0 && fight.hp < fight.max / 2) { fight.angry = true; emit('rage', fight); }
  emit('strike', fight); if (fight.hp <= 0) endTrial(true); }
/** Wahrscheinlichkeit, dass ein besiegter Boss ein Päckchen mit einem Objekt dalässt */
export const boxChance = () => TRIAL.box + artFx('book');
/** Päckchen eines Bosses oben in der Kirche geöffnet */
export function useBox() { if (!S.boxes) return false; S.boxes--; save(); return true; }
function endTrial(won) {
  const { n, test, left, slips, fell } = fight; fight = null; if (test) { emit('trial', won, n, -1, fell); return; } if (!won) { S.trialAt = Date.now() + TRIAL.wait * 1000; S.lost++; emit('trial', false, n, 0, fell); return; }
  const box = Math.random() < boxChance(), v = box ? 0 : Math.max(rawSps() * TRIAL.loot, clickValue() * 200); S.seals = n + 1; if (box) S.boxes++; else gain(v); if (!slips) S.clean++; if (left < 5) S.close++; if (S.lost >= 2) S.again++; S.lost = 0; if (n + 1 >= TRIAL.soft) S.trialAt = Date.now() + TRIAL.rest * 1000; save(); emit('trial', true, n, { box, v });
}

export function gain(v) { S.signals += v; S.run += v; S.allTime += v; }
/* Kombo: wer viele Punkte in Folge trifft, dessen Treffer zählen immer mehr. Werte: TAP in daten.js */
let combo = 0, comboT = 0, full = false;
const tapRules = () => { const f = { ...TAP }; for (const u of UPGRADES) if (u.fx.tap && has(u.id)) Object.assign(f, u.fx.tap); f.max += artFx('bead'); return f; };
export const comboMult = () => 1 + (combo / TAP.full) * (tapRules().max - 1);
/** p = Füllstand 0 bis 1, mult = Faktor, tier = Stufe 0 bis 4 */
export const comboState = () => ({ p: combo / TAP.full, mult: comboMult(), tier: Math.floor((combo / TAP.full) * 4 + 1e-9) });
/** Regeln für die Punkte. level = Kombo: je höher, desto mehr und schneller. rage = wütender Wächter: sie wandern */
export const pointRules = () => { const f = tapRules(); return { life: fight ? TRIAL.life : f.life, gold: buffs.some((b) => b.golden) ? 1 : f.gold, slack: f.slack, level: fight?.angry ? 1 : combo / TAP.full, rage: !!fight?.angry }; };
/** Daneben getippt: bringt nichts und kostet einen Teil der Kombo. Ergebnis: Kombo vorher (0 bis 1) */
export function miss() { const p = combo / TAP.full; if (ROOMS[room].grow) petals = Math.floor(petals * (feature(room).keep || 0.5)); combo *= TAP.miss; full = false; if (fight) { fight.slips = (fight.slips || 0) + 1; fight.hp = Math.min(fight.max, fight.hp + fight.max * TRIAL.slip * tough(fight.n)); emit('strike', fight); if (Math.random() < TRIAL.fall[Math.min(fight.slips, TRIAL.fall.length) - 1]) { fight.fell = true; endTrial(false); } } return p; }
function addCombo(n) { combo = Math.min(TAP.full, combo + n); comboT = tapRules().keep; if (combo >= TAP.full && !full) { full = true; S.trances++; } }
/** Ein kleiner Punkt getroffen. Ergebnis: Signale */
export function swipeNode({ gold } = {}) {
  comboT = tapRules().keep; const R = ROOMS[room], f = feature(room); let m = gold ? goldPower() : 1;
  if (R.heat) { m *= 1 + heat * (f.max - 1); heat = Math.min(1, heat + f.perClick); } else if (melt > 0) m *= f.mult;
  const v = clickValue(m) * TAP.node * comboMult(); units += TAP.node * comboMult();
  if (!visiting()) { gain(v); strike(v, true); }
  return v;
}
/** Ein großer Punkt getroffen, er schließt die Runde ab. gold = goldene Runde, perfect = seit dem letzten großen nichts verfehlt oder verpasst, size = Gewicht */
export function swipeFinish({ gold, perfect, size = 8 } = {}) {
  addCombo(TAP.combo + (gold ? 2 : 0) + (perfect ? 1 : 0));
  let { v: m, plus = 0, special, jackpot } = roomClick(1, perfect); const base = TAP.finish * (size / 8) * (perfect ? TAP.perfect : 1) * comboMult(); units += base;
  const crit = Math.random() * 100 < critChance(); if (crit) m *= critPower();
  if (gold) { m *= goldPower(); if (!visiting()) S.sweets++; }
  const v = clickValue(m) * base + plus;
  if (!visiting()) { gain(v); strike(v); S.clicks++; S.roomHits[room] = (S.roomHits[room] || 0) + 1; S.energy = Math.min(ENERGY.max, S.energy + ENERGY.perSwipe * energyRate()); chargeAltar(gold ? 2 : 1); }
  return { v, crit, special, sweet: gold, jackpot };
}

/* ---------- Tägliche Quests: drei Aufgaben, jeden Tag neue. Im Code heißen sie noch vow, der Name stammt aus alten Spielständen ---------- */
const today = () => { const d = new Date(Date.now()); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
/** Aufgaben von heute: [{ vow, have, done }]. Der Tag bestimmt, welche es sind */
/** Raum der Raum-Quest von heute: zufällig aus den je geöffneten, aber nie der hinterste */
const pickRoom = (day) => { const from = CRYPT + 1, to = S.top - 2; return to < from ? -1 : from + (day * 7 + 3) % (to - from + 1); };
const countOf = (v, r) => (v.room ? S.roomHits[r] || 0 : S[v.key] || 0);
export function vows() {
  const day = today();
  if (S.vows?.day !== day) {
    const r = pickRoom(day), pool = VOW_LIST.filter((v) => S.seals >= (v.from || 0) && !v.room), list = r < 0 ? [] : [VOW_LIST.find((v) => v.room).id]; let x = day;
    while (list.length < VOWS.count) { x = (x * 1103515245 + 12345) % 2147483648; list.push(pool.splice(Math.floor((x / 2147483648) * pool.length), 1)[0].id); }
    S.vows = { day, list, room: r, base: Object.fromEntries(VOW_LIST.map((v) => [v.key, countOf(v, r)])), done: [] };
  }
  return S.vows.list.map((id) => { const vow = VOW_LIST.find((v) => v.id === id); return { vow, room: vow.room ? S.vows.room : -1, have: Math.min(vow.n, Math.max(0, countOf(vow, S.vows.room) - (S.vows.base[vow.key] || 0))), done: S.vows.done.includes(id) }; });
}
/** Raum, in dem heute noch eine Quest wartet, sonst -1 */
export const questRoom = () => { const q = vows().find((v) => v.room >= 0 && !v.done && v.have < v.vow.n); return q ? q.room : -1; };
export const vowPrize = () => [VOWS.incense, Math.max(rawSps() * VOWS.sec, clickValue() * 100)];
/** Belohnung abholen. Ergebnis: null oder { all } */
export function keepVow(id) {
  const q = vows().find((v) => v.vow.id === id); if (!q || q.done || q.have < q.vow.n) return null;
  const [i, v] = vowPrize(); incense(i); gain(v); S.vows.done.push(id); const all = S.vows.done.length >= VOWS.count; if (all) S.vowDays++; save(); return { all };
}

/* ---------- Das große Tor ---------- */
/** Bedingungen fürs Verlassen der Kirche: [Text, erreicht, nötig] */
export const goals = () => { const L = S.left; if (!L) return [['Rooms open', S.top - 2, ROOMS.length - 2], ['Trials won', Math.min(S.seals, GOAL.trials), GOAL.trials], ['Objects found', OBJECTS.filter((r) => level(r)).length, OBJECTS.length]];
  const t = GOAL.trials + GOAL.more * L, c = GOAL.clean * L; return [['Rooms open', S.top - 2, ROOMS.length - 2], ['Trials won', Math.min(S.seals, t), t], ['Clean wins', Math.min(S.clean, c), c]]; };      // ab der ersten Pilgerfahrt: mehr Prüfungen und fehlerfreie Siege
/** Faktor auf alles durch Pilgerfahrten */
export const pilgrimGift = () => GOAL.gift ** Math.min(S.left, GOAL.giftMax);
/** Fortschritt im ganzen Spiel, 0 bis 1: Mittel aus den Bedingungen fürs große Tor. Danach richtet sich die Hand auf dem Altar */
export const progress = () => { const g = goals(); return g.reduce((a, [, x, y]) => a + x / y, 0) / g.length; };
export const canLeave = () => goals().every(([, a, b]) => a >= b);
export function leaveChurch() { if (!canLeave()) return false; S.left++; save(); return true; }

/* ---------- Altar: Objekte der Sammlung helfen beim Klicken ---------- */
const charge = {};
const found = () => OBJECTS.filter((r) => level(r));
export const altarSlots = () => Math.max(1, ALTAR.slots.filter((n) => found().length >= n).length);
export const nextSlotAt = () => ALTAR.slots.find((n) => n > found().length);
function chargeAltar(n) {
  for (const file of S.altar || []) {
    const r = OBJECTS.find((o) => o.file === file); if (!r) continue;
    charge[file] = (charge[file] || 0) + n;
    if (charge[file] < ALTAR.charge[r.r]) continue;
    charge[file] = 0;
    const v = clickValue() * ALTAR.power[r.r]; gain(v); strike(v); emit('resonate', r, v);
  }
}
export const altarCharge = (file) => { const r = OBJECTS.find((o) => o.file === file); return (charge[file] || 0) / ALTAR.charge[r.r]; };
/** Objekt auf den Altar stellen oder herunternehmen. Ist kein Platz frei, weicht das älteste */
export function toggleAltar(file) {
  if (!S.relics[file]) return;
  const list = S.altar || [];
  S.altar = list.includes(file) ? list.filter((f) => f !== file) : [...list, file].slice(-altarSlots());
  charge[file] = 0; save();
}
export function buy(i, n) {
  const c = cost(i, n);
  if (S.signals < c || !unlocked(i)) return false;
  const before = S.owned[i];
  S.signals -= c; S.owned[i] += n; S.bought += n;
  emit('bought', i, formOf(S.owned[i]) > formOf(before) ? formOf(S.owned[i]) : 0);
  return true;
}
export function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || has(id) || !u.req(S) || S.signals < upCost(u)) return false;
  S.signals -= upCost(u); S.ups.push(id);
  return true;
}
/** Objekt mit Doppelten verbessern */
export function levelUp(r) { if (!canLevel(r)) return false; S.dup[r.file] -= dupNeed(r); S.relics[r.file]++; save(); return true; }
/** Weihrauch gegen ein Doppeltes eines Objekts tauschen, das man schon hat */
export const swapCost = (r) => OBJ.swap[r.r];
export function swapDouble(r) { if (!level(r) || !dupNeed(r) || S.bytes < swapCost(r)) return false; S.bytes -= swapCost(r); S.dup[r.file] = dups(r) + 1; save(); return true; }
export function addBuff(id, n, sec, o) { buffs = buffs.filter((b) => b.id !== id); buffs.push({ id, n, until: Date.now() + sec * 1000, ...o }); }

/* ---------- Objekte ---------- */
/** Ein Objekt wurde gefunden (tägliches Päckchen oder kleines Päckchen). Doppelte sammeln sich in S.dup, auf der höchsten Stufe gibt es Weihrauch. Ergebnis: { r, isNew } */
export function foundObject(file) {
  const r = OBJECTS.find((o) => o.file === file);
  if (!r) return null;
  if (!level(r)) { S.relics[file] = 1; if ((S.altar ||= []).length < altarSlots()) S.altar.push(file); save(); emit('object', r); return { r, isNew: true }; }
  if (dupNeed(r)) S.dup[file] = dups(r) + 1; else incense(RARITY[r.r].dup); save(); emit('double', r);
  return { r, isNew: false };
}
export const missing = (rar) => OBJECTS.filter((r) => r.r === rar && !level(r));
/** Kerze anzünden. Noch einmal zünden verlängert sie */
export function lightCandle() { if (S.bytes < CANDLE.cost) return false; S.bytes -= CANDLE.cost; const b = buffs.find((q) => q.id === 'candle'), left = b ? (b.until - Date.now()) / 1000 : 0; addBuff('candle', `Candle x${CANDLE.mult}`, left + CANDLE.sec, { mult: CANDLE.mult }); S.candle = Date.now() + (left + CANDLE.sec) * 1000; save(); return true; }
/** Eine brennende Kerze übersteht das Neuladen */
function relight() { const left = (S.candle - Date.now()) / 1000; if (left > 1 && left < 1e5) addBuff('candle', `Candle x${CANDLE.mult}`, left, { mult: CANDLE.mult }); }
/** Gleicht Sammlung und Spielstand ab: alles, was in einem der beiden steht, gilt als gefunden. Gibt die vollständige Liste zurück */
export function mergeCollection(files) {
  files.forEach((f) => { if (!S.relics[f]) S.relics[f] = 1; });
  if (!S.altar) { const rank = Object.keys(RARITY); S.altar = found().sort((a, b) => rank.indexOf(b.r) - rank.indexOf(a.r)).slice(0, altarSlots()).map((r) => r.file); }   // beim ersten Mal die seltensten
  return Object.keys(S.relics).filter((f) => OBJECTS.some((o) => o.file === f));
}
// Seltenheit nach Gewicht, dann ein Objekt daraus. Noch fehlende Objekte werden bevorzugt.
function rollObject() {
  let x = Math.random() * Object.values(RARITY).reduce((a, b) => a + b.weight, 0), rar = 'common';
  for (const [k, v] of Object.entries(RARITY)) { if (x < v.weight) { rar = k; break; } x -= v.weight; }
  const pool = OBJECTS.filter((r) => r.r === rar), missing = pool.filter((r) => !level(r)), from = missing.length && Math.random() < 0.7 ? missing : pool;
  return from[Math.floor(Math.random() * from.length)];
}
/** Kleines Päckchen öffnen. Ergebnis: { kind: 'object' | 'signals' | 'bytes', ... } */
export function openPackage() {
  S.packages++;
  const x = Math.random();
  if (x < DROP.object) return { kind: 'object', ...foundObject(rollObject().file) };
  if (x < DROP.object + DROP.signals) { const g = Math.max(rawSps() * 60, clickValue() * 30, 25); gain(g); return { kind: 'signals', g }; }
  const b = incense(3 + Math.floor(Math.random() * 5));
  return { kind: 'bytes', b };
}
/** Kreuz berührt: einer von drei Segen (S.ghosts zählt sie, der Name stammt aus alten Spielständen) */
export function takeHand() {
  S.ghosts++;
  const x = Math.random();
  if (x < 0.4) { addBuff('frenzy', 'Frenzy x5', 20, { click: 5 }); return 'Frenzy! Taps count 5 times for 20 s.'; }
  if (x < 0.75) { addBuff('bless', 'Blessing x3', 30, { mult: 3 }); return 'The cross blesses you: everything x3 for 30 s.'; }
  const g = Math.max(rawSps() * 120, clickValue() * 40); gain(g);
  return `The cross gives you ${fmt(g)} signals.`;
}
/** Wiederbelebung: alles im Durchlauf beginnt neu, dafür gibt es ein zufälliges Artefakt. test = auch ohne genug Signale, dann mit einer Stufe. Ergebnis wie grant() */
export function reboot(test = false) {
  const n = Math.max(riseLevels(), test ? 1 : 0); if (n < 1) return null;
  if (riseLevels()) S.mark += Math.max(riseNew(), riseBase() * RISE.push) * RISE.per; S.reboots++; const got = grant(n);
  S.signals = art('grave') ? 10 ** (3 + art('grave')) : 0;
  S.run = 0; S.freq = 0; S.keeper = 1; S.skills = {}; S.energy = ENERGY.max; S.owned = MACHINES.map(() => 0); S.ups = []; S.rooms = CRYPT + 2; S.scale = {}; S.peak = 0; S.peakMult = 1; room = Math.min(room, CRYPT + 1); buffs = buffs.filter((b) => b.id === 'candle'); streak = heat = melt = combo = 0; full = false; S.called = false;
  save(); emit('reboot', n, got);
  return got;
}

/* ---------- Fortschritt ---------- */
let hand = 0;
export function tick(dt) {
  gain(sps() * dt); measure(dt); clock();
  if (fight) { fight.hp = Math.min(fight.max, fight.hp + fight.max * TRIAL.heal * tough(fight.n) * dt); if ((fight.left -= dt) <= 0) endTrial(false); }
  if (heat > 0) heat = Math.max(0, heat - feature(room).cool * dt);
  if (melt > 0) melt = Math.max(0, melt - dt);
  if (comboT > 0) comboT -= dt; else if (combo > 0) { combo = Math.max(0, combo - dt * 10); full = false; }
  S.energy = Math.min(ENERGY.max, S.energy + dt * ENERGY.perSec * energyRate());
  const rate = artFx('hand') + buffs.reduce((n, b) => n + (b.auto || 0), 0); if (rate) { hand += dt * rate; const n = Math.floor(hand); if (n) { hand -= n; const v = clickValue() * n * KEEPER.ghost; gain(v); strike(v, true); emit('hand', v); } }
  const t = Date.now();
  if (buffs.some((b) => b.until <= t)) buffs = buffs.filter((b) => b.until > t);
}
export function checkProgress() {
  { const f = freq(); if (f > S.freq) { const n = Math.floor(f / FREQ.gift) - Math.floor(S.freq / FREQ.gift); S.freq = f; S.best = Math.max(S.best, f); emit('freq', f, n > 0 ? incense(n * FREQ.incense) : 0); } }
  for (const a of ACH) if (!S.ach.includes(a.id) && a.t(S, { sps })) { S.ach.push(a.id); emit('achievement', a); }
}

/* ---------- Speichern ---------- */
export function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
const num = (x, d = 0) => (Number.isFinite(x) && x >= 0 ? x : d);
/** Spielstand aus dem alten Wertesystem: Alle Reliquien kommen zurück, Objekte behalten ihre Stärke, der Wächter startet passend zum Durchlauf */
export let converted = null;
function convert(d) {
  S.v = 2; S.energy = ENERGY.max; S.freq = freq(); S.best = S.freq; converted = true;
  Object.entries(S.relics).forEach(([f, l]) => { S.relics[f] = Math.min(5, Math.max(1, num(l, 1))); if (l > 1) S.lv[f] = 1 + 4 * (S.relics[f] - 1); });
  S.keeper = Math.max(1, Math.floor(Math.log(Math.max(1, num(d.run)) / 100 + 1) / Math.log(KEEPER.step)));
}
/** Bis zum 19.12.2026 hatten Objekte Sterne und eine Weihrauchstufe. Sie bekommen die Stufe, die ihrer Stärke am nächsten kommt, Doppelte und Zwillinge werden zu Doppelten */
function upgrade(d) {
  const known = (f) => S.relics[f] && OBJECTS.some((o) => o.file === f);
  if (d.dup) { S.dup = Object.fromEntries(Object.entries(d.dup).filter(([f, n]) => known(f) && num(n) > 0).map(([f, n]) => [f, Math.floor(n)])); for (const f of Object.keys(S.relics)) S.relics[f] = Math.min(MAX_LEVEL, Math.max(1, Math.floor(num(S.relics[f], 1)))); return; }
  S.dup = {}; for (const f of Object.keys(S.relics)) { const stars = Math.min(5, Math.max(1, num(S.relics[f], 1))), lv = Math.max(1, num(S.lv?.[f], 1)); S.relics[f] = Math.min(MAX_LEVEL, 1 + Math.round(Math.log((1 + 0.15 * (lv - 1)) * (1 + 0.5 * (stars - 1))) / Math.log(OBJ.grow))); }
  (Array.isArray(d.doubles) ? d.doubles : []).filter(known).forEach((f) => { S.dup[f] = (S.dup[f] || 0) + 1; });
  for (const k of Object.keys(RARITY)) { const own = OBJECTS.filter((o) => o.r === k && level(o)).sort((a, b) => level(a) - level(b)); for (let i = 0; own.length && i < num(d.twins?.[k]); i++) { const o = own[i % own.length]; S.dup[o.file] = dups(o) + 1; } }
}
/** Seit dem 19.12.2026 gibt es keine Reliquien mehr. Artefakte behalten ihre Stufe, übrige Reliquien werden zu Weihrauch, und die Marke liegt knapp unter dem bisherigen Rekord */
export let changed = null;
function relicsGone(d) {
  const left = Math.max(0, num(d.firmware) - num(d.spent)), had = num(d.firmware) > 0; S.mark = S.reboots ? Math.max(RISE.from, Math.floor(S.best / RISE.per) * RISE.per - 2 * RISE.per) : RISE.from;
  const b = Math.min(150, Math.round(left)); S.bytes += b; if (had || S.reboots) changed = { incense: b };
}
/** Am 19.12.2026 wurden die Zahlen am Anfang viel kleiner. Alte Stände werden umgerechnet, damit man gleich weit von der nächsten Tür entfernt bleibt: gleiche Stelle zwischen den alten und den neuen Türpreisen */
const WAS = { 1: [4e10, 6e16, 1e24, 4e32, 8e41, 9e56, 7e78, 8e111, 1.5e168], 2: [2.5e7, 1.5e11, 8e17, 6e25, 3e35, 4e50, 4e71, 2e105, 6e161] };
function calmer(from) {
  const a = [0, ...WAS[from].map(Math.log10)], b = [0, ...DOOR.cost.map(Math.log10)], f = (v) => { if (!(v > 1)) return v; const x = Math.log10(v); let i = 1; while (i < a.length - 1 && x > a[i]) i++; return 10 ** (b[i - 1] + ((x - a[i - 1]) / (a[i] - a[i - 1])) * (b[i] - b[i - 1])); };
  const k = S.peak > 1 ? f(S.peak) / S.peak : 1; for (const q of ['signals', 'run', 'allTime', 'peak']) S[q] = f(S[q]);
  for (const q of Object.values(S.scale)) { q.c *= k; q.p *= k; }
  S.best = Math.floor(freqAt(f(10 ** Math.min(300, S.best / FREQ.per)))); S.mark = Math.max(RISE.from, Math.floor(freqAt(f(10 ** Math.min(300, S.mark / FREQ.per))) / RISE.per) * RISE.per); S.freq = freq();
  // Jede Artefaktstufe multipliziert jetzt alles. Darum passen die Stufen zusammen nur noch zur neuen Marke, jedes Artefakt behält mindestens eine
  const have = artLevels(), want = Math.max(1, (S.mark - RISE.from) / RISE.per); if (have > want) for (const id in S.art) S.art[id] = Math.max(1, Math.round((S.art[id] * want) / have));
  S.keeper = Math.min(S.keeper, 1 + Math.max(0, Math.floor(Math.log(Math.max(1, S.run * 0.1) / KEEPER.base + 1) / Math.log(KEEPER.step)))); calmed = true;
}
export let calmed = false;
function adopt(d, old = false) {
  S = Object.assign(fresh(), d); const before = d.v !== 2;
  for (const k of ['signals', 'run', 'allTime', 'clicks', 'bytes', 'reboots', 'boxes', 'packages', 'glitches', 'ghosts', 'sweets', 'trances', 'candle', 'keeper', 'energy', 'freq', 'best', 'seals', 'trialAt', 'lost', 'pace', 'clean', 'close', 'again', 'left', 'casts', 'bought', 'vowDays', 'peak']) S[k] = num(S[k]);
  S.peakMult = Math.max(1, num(d.peakMult)); S.scale = Object.fromEntries(Object.entries(d.scale || {}).filter(([k, q]) => ROOMS[k] && num(q?.c) > 0 && num(q?.p) > 0));
  S.owned = MACHINES.map((_, i) => num(d.owned?.[i]));
  S.vows = d.vows && Array.isArray(d.vows.list) && Array.isArray(d.vows.done) && d.vows.list.every((id) => VOW_LIST.some((v) => v.id === id)) ? d.vows : null; S.relics = { ...d.relics }; S.lv = { ...d.lv }; S.art = Object.fromEntries(Object.entries(d.art || {}).filter(([k, l]) => ART_BY[k] && num(l) > 0)); S.skills = { ...d.skills }; S.keeper = Math.max(1, S.keeper); S.ups = (Array.isArray(d.ups) ? d.ups : []).filter((id) => UPGRADES.some((u) => u.id === id));
  if (before) convert(d); delete S.perks; delete S.cd; delete S.notes; S.ach = (Array.isArray(d.ach) ? d.ach : []).filter((id) => ACH.some((a) => a.id === id));
  upgrade(d); for (const a of ARTIFACTS) if (a.max && S.art[a.id] > a.max) S.art[a.id] = a.max;
  if (d.mark === undefined) relicsGone(d); else S.mark = Math.max(RISE.from, num(d.mark));
  if (d.eco !== 3) { if (num(d.allTime) > 0) calmer(d.eco === 2 ? 2 : 1); S.eco = 3; }
  for (const k of ['lv', 'doubles', 'twins', 'played', 'doorAt', 'ask', 'firmware', 'spent', 'seal', 'ignite']) delete S[k];
  S.altar = Array.isArray(d.altar) ? d.altar.filter((f) => S.relics[f] && OBJECTS.some((o) => o.file === f)) : null; if (S.altar) S.altar = S.altar.slice(0, altarSlots());
  if (old) S.rooms = (d.rooms || 1) + 1;                                 // in KELLERSIGNAL gab es die Kirche noch nicht
  if (d.order !== 2 && !old) reorder(d); S.order = 2;
  S.tut = d.tut === undefined ? (S.clicks ? 99 : 0) : num(d.tut); S.tips = Array.isArray(d.tips) ? d.tips : [];      // wer schon spielt, bekommt kein Tutorial
  S.rooms = Math.min(Math.max(CRYPT + 2, S.rooms | 0), ROOMS.length);
  S.top = Math.max(S.rooms, num(d.top)); S.opened = d.opened === undefined ? S.top - CRYPT - 2 : num(d.opened); S.roomHits = { ...d.roomHits };      // vor dem 20.12.2026 gab es top und opened nicht
  fight = null; delete S.room; delete S.scan; room = 0; streak = heat = melt = combo = 0;
}
/* Am 18.12.2026 kamen Halo Chapel und Star Vault ans Ende (LOOKS in daten.js). Ältere Spielstände mit mehr als 7 offenen Räumen
   behalten die Zahl ihrer offenen Räume. Gekaufte Maschinen und Upgrades bleiben an ihrer Stelle in der Reihe und gehen auf den Raum über, der jetzt dort steht. */
const REORDERED = Date.UTC(2026, 11, 18, 10, 30);
function reorder(d) {
  if ((S.rooms | 0) <= 7 || !(num(d.last) < REORDERED)) return;
  const list = (rows) => { const m = {}; rows.forEach((r, i) => (m[r.room] ??= []).push(i)); return m; }, mm = list(MACHINES), um = list(UPGRADES), owned = S.owned.slice(), ups = new Set(S.ups);
  MACHINES.forEach((m, i) => { const was = LOOKS[m.room]; if (was === m.room || !mm[was]) return; owned[mm[was][mm[m.room].indexOf(i)]] = num(d.owned?.[i]); }); S.owned = owned;
  const next = new Set([...ups].filter((id) => { const u = UPGRADES.find((q) => q.id === id); return !u || LOOKS[u.room] === u.room; }));
  UPGRADES.forEach((u, i) => { const was = LOOKS[u.room]; if (was === u.room || !um[was] || !ups.has(u.id)) return; next.add(UPGRADES[um[was][um[u.room].indexOf(i)]].id); }); S.ups = [...next];
}
/** Lädt den Spielstand und gibt den Ertrag zurück, der während der Abwesenheit angefallen ist */
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)), old = d ? null : JSON.parse(localStorage.getItem(OLD_KEY));
    if (d) adopt(d); else if (old) adopt(old, true);
  } catch {}
  const away = Math.min((Date.now() - S.last) / 1000, 8 * 3600);
  const g = away < 60 ? 0 : rawSps() * away * offlineRate(); relight();          // ohne Kerze gerechnet, sie zählt nur beim Spielen
  if (g <= 0) return null;
  gain(g);
  return { away, g };
}
export const exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function importSave(txt) {
  try { const d = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); if (!Array.isArray(d.owned)) return false; adopt(d, d.perks === undefined && d.v !== 2); buffs = []; relight(); save(); return true; } catch { return false; }
}
/** Setzt das Spiel zurück. Gefundene Objekte bleiben, sie gehören zur Sammlung. */
export function wipe() { const { relics, dup } = S; S = fresh(); S.relics = { ...relics }; S.dup = { ...dup }; S.altar = found().slice(0, altarSlots()).map((r) => r.file); buffs = []; streak = heat = melt = combo = 0; save(); }
