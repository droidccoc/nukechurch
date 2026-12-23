// Kleines Tutorial: eine Sprechblase führt durch die ersten Minuten und umrandet, was man antippen soll. Sie hält nichts auf,
// jeder Schritt geht von selbst weiter, sobald er getan ist, oder mit „Next“. Zwei Hinweise kommen später genau einmal: zum ersten Boss und zu Maria.
// Stand im Spielstand: S.tut = Schritt (DONE = fertig), S.tips = schon gezeigte Hinweise.
import * as G from './spiel.js';
import { TRIAL, inRoom } from './daten.js';

export const DONE = 99;
const $ = (id) => document.getElementById(id), mode = () => document.body.dataset.mode;
const owned = () => G.S.owned.reduce((a, n) => a + n, 0), pct = (k) => Math.round(TRIAL.fall[k] * 100) + ' %';
// Weg zum Spielen: beim Päckchen der Knopf Play, bei den ersten Türen das Ossuary. Sonst geht man mit Wischen
const place = () => document.body.dataset.place, first = () => place() === 'doors' && document.body.dataset.nave === '1', way = () => (place() === 'package' ? ['#playBtn'] : first() ? ['.door[data-room="2"]'] : []);
const touch = matchMedia('(hover: none)').matches, go = touch ? 'down to walk into the church, up to step back.' : 'up to walk into the church, down to step back.';
const machine = () => Math.min(...inRoom(G.room).map((i) => G.cost(i, 1)));
// Deckt ein offenes Menü die Punkte zu, sagt die Sprechblase zuerst, dass man es schließen soll, und umrandet seinen Knopf
const menu = () => document.body.classList.contains('drawer'), closer = () => (menu() ? ['#tabs button.sel'] : []);
const saving = (what, c) => `${menu() ? 'Close the menu and keep tapping.' : 'Keep tapping.'} ${what} costs ${G.fmt(c)} signals, you have ${G.fmt(G.S.signals)}.`;

/* ============ HIER STEHEN DIE SCHRITTE ============ */
// text und at (Ziele, das erste sichtbare wird umrandet) dürfen Funktionen sein. done(b) = erledigt, b = Werte zu Beginn des Schritts. room = nur im Raum
const STEPS = [
  { text: () => (place() === 'package' ? 'Press Play. It walks you to the first doors.' : first() ? 'This door is open for you. Step into the Ossuary.' : `${touch ? 'Swipe' : 'Scroll'} ${go} The Ossuary is behind the first door on the left.`), at: way, done: () => mode() === 'room' },
  { room: true, text: 'Points appear here. Tap one before its ring runs out, that sends signals.', done: (b) => G.comboState().p > b.combo },
  { room: true, text: 'Every fifth point is a big one. Hits in a row build a combo, a tap beside a point breaks it.', done: (b) => G.S.clicks > b.clicks },
  { room: true, text: () => (G.S.signals < machine() ? saving('The first machine', machine()) : 'You can afford a machine. Machines send signals on their own, even while you are away.'), at: () => (G.S.signals < machine() ? closer() : ['#tabbody [data-buy]:not(.no)', '#tabs [data-t="shop"]', '#shop [data-buy]:not(.no)']), done: (b) => owned() > b.owned },
  { room: true, text: () => (G.S.signals < G.keeperCost(1) ? saving('Your next level', G.keeperCost(1)) : 'Now raise yourself, the keeper. Every level makes your taps stronger.'), at: () => (G.S.signals < G.keeperCost(1) ? closer() : ['#tabbody [data-keeper]:not(.no)', '#tabs [data-t="up"]']), done: (b) => G.S.keeper > b.keeper },
  { text: `That is all you need. In the church: ${touch ? 'swipe' : 'scroll'} ${go.replace(' into the church', '')} Further in, more doors open for signals.`, last: true, done: () => false },
];
const TIPS = [
  { id: 'trial', when: () => mode() === 'room' && G.S.seals === 0 && G.trialReady(), text: () => `Your first boss is waiting. Careful with mistakes: the first one ends the fight with ${pct(0)}, the second with ${pct(1)}, the third always.`, at: ['#trialBtn'] },
  { id: 'baba', when: () => ['room', 'idle'].includes(mode()) && G.S.reboots === 0 && G.riseLevels() >= 2, text: 'The Seer can revive you. He stands at the far end of the church. You start over there, but you get a random artifact that makes every new run stronger.', at: ['#relicBtn', '#homeBtn'] },
];
/* ================================================== */

/** busy() = ein Fenster ist offen */
export function startTutorial({ busy }) {
  const box = $('coach'), text = $('coachText'), next = $('coachNext'), skip = $('coachSkip'), num = $('coachNum'); let from = -1, base = null, lit = null, tip = null, shown = '', again = false;
  const light = (e) => { if (lit === e) return; lit?.removeAttribute('data-coach'); lit = e; lit?.setAttribute('data-coach', '');  };
  const hide = () => { light(null); box.classList.remove('on'); shown = ''; };
  const value = (v) => (typeof v === 'function' ? v() : v);
  const inView = (e) => { if (!e?.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return r.width && x > 0 && x < innerWidth && y > 0 && y < innerHeight && getComputedStyle(e).visibility !== 'hidden' ? r : null; };
  function show(t, at, label, count) {
    let e = null, r = null; for (const q of at) { for (const c of document.querySelectorAll(q)) if ((r = inView(c))) { e = c; break; } if (e) break; }
    light(e); const key = t + label + count; if (shown !== key) { shown = key; text.textContent = t; next.textContent = label; num.textContent = count; skip.hidden = !count || label === 'Done'; } box.classList.add('on');
    // über oder unter das Ziel, ohne Ziel unten in die Mitte, bei offenem Menü nach oben
    const w = box.offsetWidth, h = box.offsetHeight, side = mode() === 'room' && innerWidth > 900 ? $('shopPanel').offsetWidth : 0, mid = r ? r.left + r.width / 2 : (innerWidth - side) / 2, x = Math.max(14, Math.min(innerWidth - w - 14, mid - w / 2)), up = r && r.top > h + 30 && r.top > innerHeight * 0.4;
    const y = r ? (up ? r.top - h - 16 : Math.min(innerHeight - h - 14, r.bottom + 16)) : $('tabbody').offsetParent ? Math.min(160, innerHeight * 0.2) : innerHeight - h - Math.min($('abilities').childElementCount && mode() === 'room' ? 160 : 96, innerHeight * 0.2);
    box.dataset.side = r ? (up ? 'up' : 'down') : ''; box.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; box.style.setProperty('--x', Math.max(18, Math.min(w - 18, mid - x)) + 'px');
  }
  const step = (n) => { G.S.tut = n >= STEPS.length ? DONE : n; from = -1; G.save(); };
  next.onclick = () => { if (tip) { G.S.tips.push(tip.id); tip = null; G.save(); hide(); } else step(G.S.tut + 1); api.update(); };
  skip.onclick = () => { step(DONE); hide(); };
  const api = {
    update() {
      if (busy() || G.fight || !['room', 'idle'].includes(mode()) || G.visiting()) return hide();
      if (again) { if (mode() !== 'idle') return hide(); again = false; G.S.tips = []; step(0); }
      if (G.S.tut === DONE) { tip = TIPS.find((q) => !G.S.tips.includes(q.id) && q.when()) || null; return tip ? show(value(tip.text), tip.at, 'Got it', '') : hide(); }
      tip = null; const n = G.S.tut, s = STEPS[n]; if (!s) { step(DONE); return hide(); }
      if (s.room && mode() !== 'room') return show('Go back into a room to continue.', way(), 'Next', `${n + 1} / ${STEPS.length}`);
      if (from !== n) { from = n; base = { combo: G.comboState().p, clicks: G.S.clicks, owned: owned(), keeper: G.S.keeper }; }
      if (s.done(base)) { step(n + 1); return api.update(); }
      show(value(s.text), value(s.at) || [], s.last ? 'Done' : 'Next', `${n + 1} / ${STEPS.length}`);
    },
    /** von vorn, sobald man wieder in der Kirche steht */
    restart() { again = true; },
  };
  return api;
}
