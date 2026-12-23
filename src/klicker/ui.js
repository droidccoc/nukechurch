// Oberfläche des Spiels: Zähler, Räume, Maschinen, Menüs, Ereignisse, Ton. Regeln: spiel.js, Werte: daten.js, 3D: buehne.js
import * as G from './spiel.js';
import { ACH, ART, ARTIFACTS, CANDLE, CHAPTERS, CRYPT, ENERGY, EVOLVE, FORMS, FREQ, GOAL, KEEPER, MACHINES, MAX_LEVEL, OBJECTS, RARITY, REBOOT_AT, ROOMS, SETS, SKILLS, STAT, TAUNT, TRIAL, UPGRADES, VOWS, trialBoss, trialRoom, formOf, giftOf, giftSteps, inRoom, lastMile, nextMile } from './daten.js';
import { LITE } from '../grafik/tempo.js';
import { setLetters } from '../schrift/schrift.js';
import { bossThumb, mountEmblem } from './emblem.js';
import { startTutorial } from './tutorial.js';
import { buildBook } from './buch.js';
import { LANGS, lang, setLang } from './sprache.js';
import { refresh as refreshSound, setEnergy, setRoom, snd } from './ton.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const show = (id, on) => $(id).classList.toggle('hidden', !on);
const bind = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
// nur neu zeichnen, wenn sich etwas geändert hat, sonst gehen Klicks auf Buttons verloren
const drawn = new WeakMap();
function setHtml(el, html) { if (drawn.get(el) === html) return false; drawn.set(el, html); const y = el.scrollTop; el.innerHTML = html; el.scrollTop = y; return true; }

const pct = (x) => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x));
/** Was ein Objekt bringt. k = Stärke seiner Stufe (G.objPower) */
export function bonusText(r, k = 1) {
  const v = pct(r.v * k);
  switch (r.fx) {
    case 'sps': return `+${v} % signals per second`;
    case 'click': return `+${v} % tap strength`;
    case 'room': return `All machines in the ${ROOMS[r.m].n} +${v} %`;
    case 'clickSps': return `Taps add +${v} % of your signals per second`;
    case 'event': return `The cross appears ${v} % more often`;
    case 'pkg': return `Atoms appear ${v} % more often`;
    case 'offline': return `+${v} % earnings while away`;
    case 'crit': return `+${v} % chance for a 10x point`;
    case 'skill': return `Abilities last ${v} % longer`;
    case 'energy': return `Energy fills ${v} % faster`;
    default: return '';
  }
}

const shownBonus = (r) => bonusText(r, G.objPower(G.level(r)) * (G.onAltar(r.file) ? G.altarBoost() : 1));      // auf dem Altar zählt ein Bonus mehrfach

/* ---------- Meldungen ---------- */
let toastT;
export function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3600); }
const queue = [];                                                       // Fenster nacheinander zeigen
/** kind = Klasse für ein Fenster mit eigenem Aussehen */
function modal(html, buttons, kind = '') { queue.push([html, buttons, kind]); if (queue.length === 1) nextModal(); }
function nextModal() {
  if (!queue.length) return;
  const [html, buttons, kind] = queue[0]; $('modalBox').className = 'box box3 ' + kind;
  $('modalBox').innerHTML = html + '<div class="row">' + buttons.map(([label, , cls], i) => `<button class="pill ${cls || ''}" data-i="${i}" data-name="${esc(label)}">${label}</button>`).join('') + '</div>';
  $('modalBox').querySelectorAll('button[data-i]').forEach((b) => (b.onclick = () => { closeModal(); buttons[+b.dataset.i][1]?.(); }));
  $('modalBox').querySelectorAll('[data-emblem]').forEach((e) => mountEmblem(e, e.dataset.emblem, JSON.parse(e.dataset.v)));      // drehendes 3D-Bild, ohne WebGL bleibt die Zeichnung
  { const h = $('modalBox').querySelector('h3'); if (h) setLetters(h, h.textContent, 'head', { max: 340, maxH: 54, tall: 0.1, margin: 110 }); }      // Überschrift
  show('modal', true); $('modalBox').querySelector('button')?.focus({ preventScroll: true });
}
function closeModal() { if (!queue.length) return; queue.shift(); show('modal', false); nextModal(); }
function float(text, x, y, cls = '') {
  if ($('floats').childElementCount > 24) $('floats').firstChild.remove();
  const f = document.createElement('div'); f.className = 'float ' + cls; f.textContent = text; f.style.left = x + 'px'; f.style.top = y + 'px'; $('floats').append(f); setTimeout(() => f.remove(), 1000);
}

/* ---------- Bilder für die Fenster der Hand und des Tors ---------- */
const RAYS = Array.from({ length: 24 }, (_, i) => `<path d="M100 2l${i % 2 ? 2.5 : 3.5} ${i % 2 ? -9 : -16}l${i % 2 ? 2.5 : 3.5} ${i % 2 ? 9 : 16}z" transform="rotate(${i * 15} 100 100) translate(${i % 2 ? -2.5 : -3.5} 0)"/>`).join('');
/** Die Hand: open = 0 Faust bis 1 offen */
function handSvg(open) {
  const L = (v) => (v * (0.34 + 0.66 * open)).toFixed(1), finger = (x, y, w, len, turn) => { const l = +L(len); return `<g transform="translate(${x} ${y}) rotate(${turn * (0.3 + 0.7 * open)})"><rect x="${-w / 2}" y="${-l}" width="${w}" height="${l + 14}" rx="${w / 2}"/><path class="gold" d="M${-w / 2} ${-l * 0.52}h${w}v4h${-w}zM${-w * 0.36} ${-l + 6}L0 ${-l - 13}L${w * 0.36} ${-l + 6}z"/></g>`; };
  return `<svg class="emblem" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="hs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9cdf0"/><stop offset="1" stop-color="#8a6cc0"/></linearGradient><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#e0a83a"/><stop offset="1" stop-color="#8a4a18"/></linearGradient><style>.gold{fill:url(#hg);stroke:#3a1c08;stroke-width:.8}</style></defs>
    <g class="dreh" fill="url(#hg)">${RAYS}</g><circle cx="100" cy="100" r="92" fill="#08040f" stroke="url(#hg)" stroke-width="5"/><circle cx="100" cy="100" r="83" fill="none" stroke="#e0a83a" stroke-width="1.200"/>
    <g fill="url(#hs)" stroke="#1a1030" stroke-width="1.600" stroke-linejoin="round"><path d="M84 138h32l8 46a92 92 0 01-48 0z"/>${finger(68, 92, 17, 44, -15)}${finger(88, 85, 18, 56, -4)}${finger(109, 85, 18, 52, 5)}${finger(129, 93, 16, 40, 17)}${finger(136, 124, 18, 36, 56)}<path d="M60 92c14-12 66-13 78 1 5 14 2 34-12 48H76C60 128 56 108 60 92z"/></g>
    <path class="gold" d="M74 148l6-9 5 8 6-11 5 10 4-12 4 12 5-10 6 11 5-8 6 9 4 12H70z"/>
    <path d="M66 112Q100 84 134 112Q100 140 66 112z" fill="#16040c" stroke="url(#hg)" stroke-width="3.500"/><g class="lid" opacity="${open > 0.25 ? 1 : 0}"><path d="M72 112Q100 91 128 112Q100 133 72 112z" fill="#f6f1e4"/><g class="blick"><circle cx="100" cy="112" r="10.500" fill="#9fd02f" stroke="#1a2a08" stroke-width="1.500"/><circle cx="100" cy="112" r="5" fill="#0a0612"/><circle cx="97" cy="108.500" r="2" fill="#fff"/></g></g></svg>`;
}
/** Das Tor: open = Fortschritt 0 bis 1, so weit stehen die Flügel auf */
function gateSvg(open) {
  const k = (1 - open * 0.78).toFixed(3), leaf = (s) => `<g transform="translate(${s < 0 ? 48 : 152} 0) scale(${s * -k} 1)"><path d="M0 184V96C0 62 26 34 52 18V184z" fill="url(#tb)" stroke="#0a0618" stroke-width="2"/><path d="M8 176V98C8 74 26 52 44 38V176z" fill="none" stroke="url(#ts)" stroke-width="2.500"/><path d="M15 168V128a11 15 0 0122 0v40zM15 116V100a11 15 0 0122 0v16z" fill="#120c2c" stroke="url(#ts)" stroke-width="2"/><path d="M0 122h50M0 174h50" stroke="url(#ts)" stroke-width="4"/><circle cx="45" cy="134" r="4.500" fill="none" stroke="#ffcf5a" stroke-width="2.500"/></g>`;
  return `<svg class="emblem" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="ts" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#9db4d8"/><stop offset="1" stop-color="#4a5a80"/></linearGradient><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8485a"/><stop offset=".5" stop-color="#4a1a5a"/><stop offset="1" stop-color="#1a0c30"/></linearGradient><linearGradient id="tl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffd8a0"/><stop offset="1" stop-color="#ff9a6a"/></linearGradient></defs>
    <path d="M36 190V96C36 54 68 22 100 4C132 22 164 54 164 96V190z" fill="#0c0820" stroke="url(#ts)" stroke-width="7" stroke-linejoin="round"/><path class="schein" d="M48 184V96C48 62 74 34 100 18C126 34 152 62 152 96V184z" fill="url(#tl)"/>${leaf(-1)}${leaf(1)}
    <path d="M28 190h144v8H28zM22 198h156v6H22z" fill="url(#ts)"/><g fill="#e8eefc" stroke="#4a5a80">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.04 + i * 0.115); return `<circle cx="${(100 - Math.cos(a) * 76).toFixed(1)}" cy="${(98 - Math.sin(a) * 92).toFixed(1)}" r="${i % 4 === 0 ? 5.5 : 4}"/>`; }).join('')}</g></svg>`;
}
const MEDAL = ['M5 21V10a7 8 0 0114 0v11zM12 21V4M15 13v2', 'M12 3l7 3v6c0 5-3 7-7 9-4-2-7-4-7-9V6zM9 12l2 2 4-4', 'M12 3l8 5v8l-8 5-8-5V8zM4 8l8 5 8-5M12 13v8'];
const medals = () => `<div class="medals">${G.goals().map(([n, a, b], i) => `<div class="medal ${a >= b ? 'ok' : ''}" style="--p:${(a / b).toFixed(3)}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MEDAL[i]}"/></svg></i><b>${a} / ${b}</b><span>${n}</span></div>`).join('')}</div>`;

/** H = Verbindung zu main.js: stage, goRoom(r, then), openObject(file), center() -> Bildschirmpunkt des Ziels, knock(stärke), flash(k, farbe) */
export function startGame(H) {
  const api = { pilot: null }, { stage } = H, stageOf = formOf;                  // api = was main.js zurückbekommt. pilot = Autopilot, kommt später dazu
  const sync = (quiet) => stage.setMachines(G.peek ? G.S.owned.map((n, i) => (MACHINES[i].room < G.S.rooms ? n : [320, 60, 160, 30, 210][i % 5])) : G.S.owned, stageOf, quiet);
  let buyN = 1, tab = null, viewing = null, chapter = -1;

  /* ---------- Klicken ---------- */
  let tier = 0;                                                          // Kombo-Stufe, bei jeder neuen gibt es einen Ton
  /** list = was mit den Punkten passiert ist (punkte.js): kleiner, großer, daneben oder verpasst. x, y = Finger */
  function tapped(list, x, y) {
    list.forEach((e) => {
      const p = H.screen(e.pos || stageCenter); if (e.type === 'miss') { api.pilot?.missed(); miss(x ?? p.x, y ?? p.y); return; }
      if (e.type === 'late') { if (G.fight) { api.pilot?.missed(); miss(p.x, p.y, 'TOO LATE'); } return; }          // im Kampf kostet auch ein verpasster Punkt
      if (e.type === 'node') { const v = G.swipeNode(e); stage.hit(0); snd('node', G.comboState().p, e); if (navigator.vibrate) navigator.vibrate(5); float('+' + G.fmt(v, 1), p.x, p.y - 22, 'ghosty'); return; }
      api.pilot?.finished(); const { v, crit, special, sweet, jackpot } = G.swipeFinish({ gold: e.gold, perfect: e.perfect, size: e.size }), strong = special ? 3 : crit || sweet || e.perfect ? 2 : 1, c = G.comboState();
      stage.hit(strong); H.knock(strong); snd('finish', c.p, e); if (jackpot) snd('jackpot'); if (special) snd('special'); else if (crit) snd('crit'); if (sweet) snd('sweet'); if (c.tier > tier) snd('combo', c.tier); tier = c.tier;
      if (special) { if (navigator.vibrate) navigator.vibrate([20, 30, 50]); H.flash(0.3, ROOMS[G.room].color); } else if (navigator.vibrate) navigator.vibrate(e.perfect ? 22 : 12);
      const label = special ? special + '! ' : crit ? 'CRIT! ' : sweet ? 'GOLD! ' : e.perfect ? 'PERFECT ' : '+';
      float(label + G.fmt(v, 1), Math.min(innerWidth - 100, Math.max(100, p.x)), p.y - 34, special ? 'gold' : crit ? 'crit' : sweet || e.perfect ? 'sweet' : '');
      const s = $('sig'); s.classList.remove('kick'); void s.offsetWidth; s.classList.add('kick');
    });
    if (list.length) { renderTop(); renderMeter(); renderCombo(); renderFight(); }
  }
  const stageCenter = { x: 0, y: -6.75, z: -11 };
  /** Daneben oder abgerutscht: kein Signal, und die Kombo bricht ein */
  function miss(x, y, word = 'MISSED') {
    const had = G.miss(); snd('miss'); tier = G.comboState().tier; float(had > 0.1 ? word + ', combo drops' : word, Math.min(innerWidth - 100, Math.max(100, x)), y - 14, 'missed'); renderCombo();
  }
  function renderCombo() { const c = G.comboState(), e = $('combo'); e.classList.toggle('on', c.p > 0.06 && (H.playing() || false)); e.classList.toggle('full', c.p >= 1); e.style.setProperty('--p', c.p.toFixed(3)); $('comboText').textContent = 'Combo x' + c.mult.toFixed(1); if (c.tier < tier) tier = c.tier; setEnergy(H.playing() ? c.p : 0); }
  G.on('resonate', (r, v) => { const p = document.hidden ? null : stage.flare(r.file); if (!p || !H.playing()) return; const q = H.screen(p); snd('resonate'); float(r.name + ' +' + G.fmt(v, 1), Math.min(innerWidth - 110, Math.max(110, q.x)), q.y - 20, 'holy'); });
  G.on('hand', (v) => { if (document.hidden || !H.playing() || G.room === CRYPT) return; stage.hit(0); H.knock(0); const p = H.center(); if (!LITE || Math.random() < 0.3) float('+' + G.fmt(v, 1), p.x + (Math.random() - 0.5) * 120, p.y, 'ghosty'); });
  G.on('freq', (f, incense) => { if (!incense || document.hidden) return; snd('trophy'); toast(`Frequency ${f}: +${incense} incense`); });
  G.on('keeper', (l, jump) => { if (!jump) return; snd('evolve', 4); toast(`Keeper level ${l}: taps x${KEEPER.mult}`); });

  /* ---------- Ereignisse ---------- */
  let nextPkg = 25, nextGhost = 45, nextEvt = 100;                       // Sekunden bis zum nächsten Mal, laufen nur beim Spielen
  function takeAtom(x, y) {
    stage.takeAtom(); snd('open'); const res = G.openPackage();
    if (res.kind === 'signals') { toast(`Atom: ${G.fmt(res.g)} signals`); float('+' + G.fmt(res.g), x, y, 'gold'); }
    else if (res.kind === 'bytes') toast(`Atom: ${res.b} incense`);
    else if (!res.isNew) tellDouble();
    else { const col = RARITY[res.r.r].color; modal(`<h3>New object!</h3><p><span class="rar" style="--r:${col}">${RARITY[res.r.r].label}</span></p><p class="big" style="color:${col}">${esc(res.r.name)}</p><p>Permanent bonus: ${bonusText(res.r)}</p>`, [['View in crypt', () => H.openObject(res.r.file), 'gold'], ['Keep tapping']]); }
    renderAll();
  }
  /* ---------- Doppelte Objekte ---------- */
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), tag = (rar) => `<span class="rar" style="--r:${RARITY[rar].color}">${RARITY[rar].label}</span>`;
  /** Doppeltes gefunden: kurze Meldung, verbessert wird im Buch */
  let fresh2 = null; G.on('double', (r) => { fresh2 = r; });
  function tellDouble() { const r = fresh2; if (!r) return; fresh2 = null; const need = G.dupNeed(r); snd('bless'); toast(!need ? `${r.name} is at the top level. The double became ${RARITY[r.r].dup} incense.` : G.canLevel(r) ? `Double: ${r.name} can go to level ${G.level(r) + 1}. Open the book in the crypt.` : `Double: ${r.name}, ${G.dups(r)} of ${need} for level ${G.level(r) + 1}.`); renderAll(); }
  /** Objekt verbessern oder ein Doppeltes eintauschen, im Buch und in der Nahaufnahme */
  let glowing = '';
  function raise(file) { const r = OBJECTS.find((o) => o.file === file); if (!G.levelUp(r)) { snd('no'); return; } glowing = file; snd('evolve', 4); H.flash(0.3, RARITY[r.r].color); toast(`${r.name} is now level ${G.level(r)}: ${shownBonus(r)}`); renderAll(); glowing = ''; }
  function swap(file) { const r = OBJECTS.find((o) => o.file === file); if (!G.swapDouble(r)) { snd('no'); return; } snd('buy'); renderAll(); }
  function candle() { if (!G.lightCandle()) return; snd('bless'); H.flash(0.4, '#ffcf24'); toast(`The candle burns. x${CANDLE.mult} on everything.`); renderAll(); }
  function takeCross(x, y) { stage.takeCross(); snd('bless'); H.flash(0.3, '#ffe0a0'); toast(G.takeHand()); float('BLESSED', x, y, 'gold'); renderAll(); }
  function chaos() {
    const r = Math.random(), fx = $('fx');
    if (r < 0.55) {                                                     // Ein Auge geht auf und schaut sich um, antippen schließt es
      snd('ghost');
      const e = document.createElement('button'); e.className = 'event watcher'; e.setAttribute('aria-label', 'Close the eye'); e.innerHTML = '<svg viewBox="0 0 120 84" aria-hidden="true"><g class="strahl">' + Array.from({ length: 12 }, (_, i) => `<path d="M60 42l0-40" transform="rotate(${i * 30} 60 42)"/>`).join('') + '</g><path class="weiss" d="M8 42Q60-6 112 42Q60 90 8 42Z"/><g class="iris"><circle cx="60" cy="42" r="19"/><circle cx="60" cy="42" r="8" class="pupille"/><circle cx="54" cy="35" r="4" class="glanz"/></g><path class="lid" d="M8 42Q60-6 112 42Q60 90 8 42Z"/><path class="rand" d="M8 42Q60-6 112 42Q60 90 8 42Z"/></svg>'; e.style.left = 15 + Math.random() * 60 + '%'; e.style.top = 30 + Math.random() * 35 + '%';
      e.onclick = () => { G.S.glitches++; G.addBuff('glitch', 'Stare x5', 20, { click: 5 }); toast('The eye closes. Taps count 5 times for 20 s.'); snd('open'); e.classList.add('zu'); setTimeout(() => e.remove(), 450); }; fx.append(e); setTimeout(() => e.remove(), 6e3);
    } else if (G.S.allTime > 500) {
      G.addBuff('siren', 'Bell: taps x3, machines stop', 12, { click: 3, stop: true }); stage.siren(12); stage.shake(1.5); snd('siren');
      document.body.classList.add('siren'); setTimeout(() => document.body.classList.remove('siren'), 12e3); toast('The bell tolls. The machines listen, taps count 3 times.');
    }
  }

  /* ---------- Prüfungen ---------- */
  function askTrial() {
    if (!G.trialReady()) return; const n = G.S.seals, B = trialBoss(n), r = B.r, R = ROOMS[r], hp = G.trialHp(), odds = G.trialOdds();
    modal(`<h3>Trial ${n + 1}</h3><div id="askName"></div><p class="bossOf">${['Keeper', 'Second form', 'Third form'][B.v]} of the ${R.n}</p><p class="speech">“${B.say}”</p><p>Take ${G.fmt(hp)} signals from the keeper in ${TRIAL.sec} seconds. Only taps and abilities count. The keeper heals all the time. Below half it gets angry. Careful: after one miss the trial is lost with a chance of ${Math.round(TRIAL.fall[0] * 100)} %, after two ${Math.round(TRIAL.fall[1] * 100)} %, the third miss ends it.</p>${G.tired() ? '<p><b>You wore it out. It heals only half as fast until you beat it.</b></p>' : ''}<p>Your chances: <b>${odds > 2.2 ? 'very good' : odds > 1.35 ? 'good' : odds > 0.75 ? 'close, save your energy for it' : 'slim, grow a little first'}</b></p><p>Reward: signals or, with a chance of ${Math.round(G.boxChance() * 100)} %, a package with an object.</p>`,
      [['Fight', () => { if (!G.startTrial()) return; snd('door'); setTimeout(() => snd('evolve', 5), 350); H.flash(0.5, R.color); stage.foe(r, false, B.v); stage.shake(1.6); show('trialBar', true); renderFight(); }, 'gold'], ['Later']]);
    if ($('askName')) setLetters($('askName'), B.name, 'room' + ROOMS[r].look, { max: 290, maxH: 52, tall: 0.1, margin: 110 });
  }
  function renderFight() {
    const f = G.fight; document.body.classList.toggle('fight', !!f); if (!f?.angry) document.body.classList.remove('rage'); if (!f) { show('trialBar', false); return; }
    const e = $('trialBar'); e.style.setProperty('--hp', Math.max(0, f.hp / f.max).toFixed(3)); e.style.setProperty('--t', (f.left / TRIAL.sec).toFixed(3)); e.style.setProperty('--r', ROOMS[trialRoom(f.n)].color); $('trialText').textContent = G.fmt(Math.max(0, f.hp)); $('trialTime').textContent = Math.ceil(f.left); { const k = f.slips || 0, h = TRIAL.fall.map((q, i) => `<i class="${i < k ? 'hit' : ''}" title="${Math.round(q * 100)} %"></i>`).join(''); if ($('trialMiss').dataset.k !== String(k)) { $('trialMiss').dataset.k = k; $('trialMiss').innerHTML = h; } }
  }
  const renderTrial = () => { const n = G.S.seals, on = !G.fight && H.playing() && !G.visiting() && (n > 0 || G.S.best >= TRIAL.from), w = Math.ceil(G.trialWait()); show('trialBtn', on); if (!on) return; const b = $('trialBtn'); b.disabled = w > 0; b.textContent = w > 0 ? `Trial ${n + 1} · ${w > 90 ? Math.ceil(w / 60) + " min" : w + " s"}` : `Trial ${n + 1}`; b.classList.toggle('gold', !w && G.trialOdds() >= 1.35); };
  /* Galerie aller Bosse: besiegte in Farbe, der nächste markiert, alle anderen nur als Umriss. Antippen zeigt ihn groß */
  const FORM = ['Keeper', 'Second form', 'Third form'], perRound = ROOMS.length - 2, bossAll = perRound * 3;
  const bossWins = (n) => Math.floor((G.S.seals - 1 - n) / bossAll) + 1;                 // wie oft Boss n (0 bis 29) schon besiegt ist
  function askBosses() {
    const next = G.S.seals % bossAll, beaten = Math.min(G.S.seals, bossAll);
    const card = (n) => { const B = trialBoss(n), w = bossWins(n), known = w > 0; return `<button class="boss ${known ? 'won' : ''} ${n === next ? 'next' : ''}" data-boss="${n}" style="--r:${ROOMS[B.r].color}" aria-label="${known ? B.name + ', beaten ' + w + ' times' : 'Not beaten yet'}"><i></i><b>${known ? B.name : '???'}</b><small>${n === next ? 'Next' : known ? 'x' + w : 'Not yet'}</small></button>`; };
    modal(`<h3>Bosses</h3><p class="bossOf">${beaten} / ${bossAll} beaten</p><div class="frame3d" id="bossView"></div><p class="speech" id="bossSay"></p><div class="bosses">${Array.from({ length: perRound }, (_, i) => `<h5 style="--r:${ROOMS[trialBoss(i).r].color}">${ROOMS[trialBoss(i).r].n}</h5>` + [0, 1, 2].map((v) => card(i + v * perRound)).join('')).join('')}</div>`, [['Close', null, 'gold']], 'bossbox');
    const box = $('modalBox'), list = [...box.querySelectorAll('[data-boss]')]; if (!list.length) return;
    const pick = (n) => { const B = trialBoss(n), known = bossWins(n) > 0; list.forEach((b) => b.classList.toggle('on', +b.dataset.boss === n)); mountEmblem($('bossView'), 'boss', [B.r, B.v, known]); $('bossSay').textContent = known ? `${B.name}: “${B.say}”` : `${n === next ? 'Your next boss' : 'Not beaten yet'}: ${FORM[B.v]} of the ${ROOMS[B.r].n}`; };
    list.forEach((b) => { b.onclick = () => { snd('ui', 1); pick(+b.dataset.boss); }; }); pick(G.S.seals ? (G.S.seals - 1) % bossAll : next);
    let i = 0; const draw = () => { const b = list[i++]; if (!b?.isConnected) return; const n = +b.dataset.boss, B = trialBoss(n); const c = bossThumb(B.r, B.v, bossWins(n) > 0); if (c) b.querySelector('i').append(c); requestAnimationFrame(draw); }; draw();
  }
  bind('trialBtn', askTrial); bind('gateSign', askLeave); bind('handSign', askHand); setLetters($('handName'), 'The Seer', 'head', { max: 260, maxH: 50, tall: 0.1 }); setLetters($('gateName'), 'The Gate', 'head', { max: 260, maxH: 50, tall: 0.1 });
  G.on('rage', (f) => { snd('siren'); setTimeout(() => snd('evolve', 3), 200); H.flash(0.6, '#ff3a2a'); stage.shake(2.4); const p = H.center(); float('ANGRY', p.x, p.y - 70, 'crit'); document.body.classList.add('rage'); });
  G.on('strike', (f) => { stage.foeHit(1 - f.hp / f.max); });
  G.on('trial', (won, n, g, fell) => {
    if (fell) { snd('miss'); H.flash(0.5, '#ff2a1a'); stage.shake(2); }
    stage.foe(0, won); renderFight(); renderTrial(); if (g < 0) { snd(won ? 'reveal' : 'no', 2); toast(fell ? 'The keeper caught your mistake. Test over, nothing lost.' : `Test over, ${won ? 'you won' : 'the keeper stands'}. No reward.`); return; } if (!won) { snd('no'); toast(fell ? 'The keeper caught your mistake. Every miss can end the trial.' : G.tired() ? 'The keeper stands, but it is tired. Next time it heals only half as fast.' : 'The keeper stands. Grow a little and try again.'); return; }
    snd('reveal', 2); H.flash(0.9, ROOMS[trialRoom(n)].color); stage.shake(2.5); const p = H.center(); float('VICTORY', p.x, p.y - 70, 'gold'); toast(g.box ? `${trialBoss(n).name} falls and leaves a package. Open it at the entrance of the church.` : `${trialBoss(n).name} falls: +${G.fmt(g.v)} signals`); if (g.box) setTimeout(() => snd('drop'), 500); renderAll();
  });

  /* ---------- Räume ---------- */
  function askRoom(r) {
    const R = ROOMS[r], price = G.doorPrice(), left = price - G.S.signals;
    modal(`<h3>The keeper</h3><div id="askName"></div><p class="speech">“${R.ask}”</p><p>${R.d}</p><p><b>${R.target}:</b> ${R.rule}</p><p>${MACHINES.filter((m) => m.room === r).length} new machines and 3 room upgrades.</p><p class="big">Wants ${G.fmt(price)} signals</p>${left > 0 ? `<p>${G.fmt(left)} missing.</p>` : ''}`,
      left > 0 ? [['Later']] : [[`Give ${G.fmt(price)} signals`, () => { if (!G.buyRoom()) return; snd('unlock'); renderTop(); float('-' + G.fmt(price), innerWidth / 2, innerHeight * 0.3, 'gold'); H.unlock(r, () => { toast(`The keeper unlocked the ${R.n}. Go in!`); renderAll(); }); }, 'gold'], ['Later']]);
    if ($('askName')) setLetters($('askName'), R.n, 'room' + ROOMS[r].look, { max: 290, maxH: 52, tall: 0.1, margin: 110 });
  }
  // Türen in der Kirche: die Buttons bleiben bestehen, nur Text und Zustand ändern sich. Plätze: tueren.js
  $('doors').innerHTML = ROOMS.map((R, r) => (r < 2 ? '' : `<button class="door" data-room="${r}" style="--r:${R.color}"><b></b><span></span></button>`)).join('');
  function renderRooms() {
    $('doors').querySelectorAll('.door').forEach((b) => {
      const r = +b.dataset.room, R = ROOMS[r], open = r < G.openRooms(), known = open || r <= G.S.rooms, ready = !open && known && G.S.signals >= G.doorPrice();
      b.className = 'door ' + (open ? '' : ready ? 'ready' : 'locked'); b.disabled = !known;
      const name = R.n, sub = open ? (r >= G.S.rooms ? 'preview' : G.fmt(G.roomSps(r), 1) + ' / s') : known ? 'Wants ' + G.fmt(G.doorPrice()) : `Opens after the ${ROOMS[r - 1].n}`;
      b.classList.toggle('unknown', !known); const look = 'room' + ROOMS[r].look; if (b.dataset.look !== look) { b.dataset.look = look; setLetters(b.firstChild, name.replace(' ', '\n'), look, { max: innerWidth < 600 ? 158 : 300, maxH: (name.includes(' ') ? 66 : 38) * (innerWidth > 900 ? 1.7 : 1), tall: 0.15, label: name }); }
      const pointed = !known ? sub : r % 2 ? sub + ' ›' : '‹ ' + sub; if (b.lastChild.textContent !== pointed) b.lastChild.textContent = pointed;
    });
  }
  /** Schild am großen Tor: wie viele Bedingungen erfüllt sind */
  function renderGate() { const l = G.goals(), n = l.filter(([, a, b]) => a >= b).length, text = G.canLeave() ? 'open' : `${n} of ${l.length} done`; if ($('gateState').textContent !== text) $('gateState').textContent = text; $('gateSign').classList.toggle('ready', G.canLeave()); const g = G.riseLevels(), seen = g > 0 ? `Revive: +${plural(g, 'level')}` : `${Math.floor(G.progress() * 100)} % awake`; $('handSign').classList.toggle('ready', g > 0); if (g > 0 && !G.S.called && H.playing() && !G.fight) { G.S.called = true; snd('hand'); toast('The Seer, at the end of the church, can revive you.'); } if ($('handState').textContent !== seen) $('handState').textContent = seen; }
  function renderMeter() { const m = G.meter(); show('meter', !!m); stage.setPower(m ? m.p : 0); if (m) { $('meterText').textContent = m.text; $('meter').style.setProperty('--p', m.p.toFixed(3)); } }

  /* ---------- Maschinen ---------- */
  const amounts = () => '<div class="buyAmt" role="group" aria-label="How many to buy">' + [1, 10, 100, 0].map((n) => `<button data-n="${n}" class="${n === buyN ? 'sel' : ''}">${n ? 'x' + n : 'Max'}</button>`).join('') + '</div>';
  const shopHtml = () => (G.visiting() ? '<p class="dim">Preview only. Open the door to buy these machines, taps bring nothing yet.</p>' : '') + inRoom(G.room).map((i) => {
    const m = MACHINES[i];
    const n = buyN || G.buyMost(i), c = G.cost(i, n), own = G.S.owned[i];
    if (!G.unlocked(i)) return `<div class="item locked"><b class="n">???</b><span class="c">${G.fmt(c)}</span></div>`;
    const per = G.baseSps(i) * G.machineMult(i) * G.globalMult(), form = formOf(own), next = own ? nextMile(own) : 1, last = lastMile(own), [gk, gv] = giftOf(i), gs = giftSteps(own);
    return `<button class="item ${G.S.signals < c ? 'no' : ''}" data-buy="${i}"><b class="n">${m.n}</b><span class="cnt">${own}</span><span class="c">${G.fmt(c)}${n > 1 ? ` <small>+${n}</small>` : ''}</span><span class="d">${own ? `${G.fmt(per * own, 1)}/s · ${FORMS[form - 1]}` : m.d + '<br>' + G.fmt(per, 1) + '/s each'}</span>${own ? `<span class="mile" style="--p:${((own - last) / (next - last)).toFixed(2)}"><i></i><em>x2 at ${next}</em></span><span class="gift ${gs ? 'on' : ''}">${gs ? STAT[gk](pct(gv * gs)) : `From 25: ${STAT[gk](gv)}`}</span>` : ''}</button>`;
  }).join('');
  function renderShop() { setHtml($('shop'), amounts() + shopHtml()); if (tab === 'shop') renderTab(); }

  /* ---------- Menüs ---------- */
  const offered = (u) => !G.has(u.id) && (u.room === undefined || u.room === G.room) && u.req(G.S);
  const ico = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${k.icon}"/></svg>`, num1 = (x) => (x < 100 ? Math.round(x * 10) / 10 : G.fmt(x));
  const keeperHtml = () => { const S = G.S, n = buyN || G.keeperMost(), c = G.keeperCost(n), next = (Math.floor(S.keeper / KEEPER.jump) + 1) * KEEPER.jump;
    return `<button class="card keeper ${S.signals < c ? 'no' : ''}" data-keeper="1"><b>Keeper · level ${S.keeper}</b>One tap: ${G.fmt(G.clickValue(), 1)} signals<span class="mile" style="--p:${((S.keeper % KEEPER.jump) / KEEPER.jump).toFixed(2)}"><i></i><em>x${KEEPER.mult} at ${next}</em></span><span class="drive">${S.keeper >= KEEPER.drive + KEEPER.jump ? `Drives all machines: x${G.fmt(G.keeperDrive())}` : `From level ${KEEPER.drive + KEEPER.jump} you drive all machines too.`}</span><span class="c">${G.fmt(c)} <small>+${n}</small></span></button>`; };
  const skillsHtml = () => '<div class="grid">' + SKILLS.map((k) => { const l = G.skillLevel(k), c = G.skillCost(k), shut = G.S.keeper < k.at;
    return `<button class="card skill ${shut ? 'none' : G.S.signals < c ? 'no' : ''}" style="--r:${k.color}" data-skill="${k.id}" ${shut ? 'disabled' : ''}><b>${ico(k)}${k.n}${l ? ' · ' + l : ''}</b>${k.d(num1(G.skillPower(k)))}<span class="c">${shut ? `Keeper level ${k.at}` : `${G.fmt(c)} <small>${l ? 'next: ' + num1(G.skillPower(k, l + 1)) : 'unlock'}</small>`}</span></button>`; }).join('') + '</div>';
  const setsHtml = (some = SETS) => '<div class="sets">' + some.map((q) => { const n = G.setCount(q), [k, v] = n >= 4 || n < 2 ? q[n >= 4 ? 'four' : 'two'] : q.four; return `<span class="${n === 4 ? 'done' : n > 1 ? 'half' : ''}"><b>${q.n} ${n}/4</b>${n === 4 ? STAT[k](v) : n > 1 ? `${STAT[q.two[0]](q.two[1])}, with 4: +${v} %` : `with 2: ${STAT[k](v)}`}</span>`; }).join('') + '</div>';
  /* Seiten im Buch der Krypta: vorn der Überblick, dann je Seltenheit ein Kapitel, hinten die Sets. rows = Objekte je Seite. Jede Seite ist { mark, html }, mark = Lesezeichen */
  const pips = (r) => '<span class="pips" aria-hidden="true">' + Array.from({ length: MAX_LEVEL }, (_, i) => `<i class="${i < G.level(r) ? 'on' : ''}"></i>`).join('') + '</span>';
  /** Knöpfe zum Verbessern: erst Doppelte sammeln, fehlende gibt es gegen Weihrauch */
  const raiseHtml = (r) => { const need = G.dupNeed(r), have = G.dups(r); if (!need) return '<span class="dups full">Top level</span>';
    return `<span class="dups" style="--p:${Math.min(1, have / need).toFixed(2)}"><i></i><em>Doubles ${have} / ${need}</em></span>` + (have >= need ? `<button class="pill gold" data-raise="${r.file}">Upgrade to level ${G.level(r) + 1}</button>` : `<button class="pill" data-swap="${r.file}" ${G.S.bytes < G.swapCost(r) ? 'disabled' : ''}>Get a double · ${G.swapCost(r)} incense</button>`); };
  const objCard = (r) => { const l = G.level(r), col = RARITY[r.r].color; if (!l) return `<div class="card none" style="--r:${col}"><span class="pic">?</span><div><b>???</b><span>${bonusText(r)}</span><small>Not found yet</small></div></div>`;
    return `<div class="card obj ${G.canLevel(r) ? 'ready' : ''} ${glowing === r.file ? 'glow' : ''}" style="--r:${col}"><button class="pic" data-obj="${r.file}" data-pic="${r.file}" aria-label="View ${esc(r.name)}"></button><div><b>${esc(r.name)}</b>${G.onAltar(r.file) ? '<span class="onAltar">on the altar</span>' : ''}<span class="lv">Level ${l}${pips(r)}</span><span>${shownBonus(r)}</span>${raiseHtml(r)}</div></div>`; };
  const bookMark = { intro: 'Start', common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', sets: 'Sets' };
  function bookPages(rows) {
    const S = G.S, ready = OBJECTS.filter(G.canLevel), got = OBJECTS.filter(G.level).length, out = [{ mark: 'intro', html: `<h5>Book of objects</h5><div class="facts"><p><b>${got} / ${OBJECTS.length}</b><span>found</span></p><p><b>${OBJECTS.reduce((t, r) => t + G.dups(r), 0)}</b><span>doubles</span></p><p><b>${S.bytes}</b><span>incense</span></p><p><b>${S.altar.length} / ${G.altarSlots()}</b><span>on the altar</span></p></div>${ready.length ? `<h6>Ready to upgrade</h6><div class="readyList">${ready.slice(0, 4).map((r) => `<button class="pill gold" data-raise="${r.file}">${esc(r.name)} · level ${G.level(r) + 1}</button>`).join('')}</div>` : ''}<p>Find an object again and you keep the double. Doubles upgrade the object, up to level ${MAX_LEVEL}.</p><p class="dim">Incense brings you a double of your choice. On the altar a bonus counts ${num1(G.altarBoost())} times.${G.nextSlotAt() ? ` The next place opens at ${G.nextSlotAt()} objects.` : ''}</p><button class="pill" data-candle="1" ${S.bytes < CANDLE.cost ? 'disabled' : ''}>Light a candle: x${CANDLE.mult} for ${CANDLE.sec / 60} min · ${CANDLE.cost} incense</button>` }];
    for (const k of Object.keys(RARITY)) { const list = OBJECTS.filter((r) => r.r === k).sort((a, b) => (G.level(b) > 0) - (G.level(a) > 0)); for (let i = 0; i < list.length; i += rows) out.push({ mark: k, html: `<h5 style="--r:${RARITY[k].color}">${RARITY[k].label}</h5>` + list.slice(i, i + rows).map(objCard).join('') }); }
    for (let i = 0; i < SETS.length; i += rows + 1) out.push({ mark: 'sets', html: '<h5>Sets</h5>' + setsHtml(SETS.slice(i, i + rows + 1)) }); return out;
  }
  const book = buildBook({ pages: bookPages, marks: Object.entries(bookMark).map(([k, n]) => [k, n, RARITY[k]?.color || (k === 'sets' ? '#4a9a86' : '#8a1c34'), { intro: '⌂', common: 'I', rare: 'II', epic: 'III', legendary: 'IV', sets: '✦' }[k]]), picture: H.picture, onClose: () => H.closeBook(), sound: () => snd('ui', 1) });
  function tabHtml() {
    const S = G.S;
    if (tab === 'shop') return amounts() + '<div class="shoplist">' + shopHtml() + '</div>';
    if (tab === 'up') {
      const av = UPGRADES.filter(offered).sort((a, b) => G.upCost(a) - G.upCost(b));
      return amounts() + keeperHtml() + '<h4>Abilities</h4>' + skillsHtml() + `<h4>${G.room < 2 ? 'Anywhere' : ROOMS[G.room].n}</h4>` + (av.length ? '<div class="grid">' + av.map((u) => `<button class="card up ${S.signals < G.upCost(u) ? 'no' : ''}" data-up="${u.id}"><b>${u.n}</b>${u.d}<span class="c">${G.fmt(G.upCost(u))}</span></button>`).join('') + '</div>' : '<p class="dim">Nothing right now. Every room has its own.</p>');
    }
    if (tab === 'relics') {
      const g = G.riseLevels(), mine = ARTIFACTS.filter((a) => G.art(a.id));
      return `<div class="reboot"><div><b>${g ? `Revive now: +${plural(g, 'level')}` : 'Revive at the Seer'}</b><br>Every revival brings one random artifact. It is new or makes one you have stronger. The more signals you send before, the more levels it gets at once. If you get as far as last time, there is always something for you.<br>Signals, keeper level, machines, upgrades and rooms start again. Objects and artifacts stay. Every door you open makes everything 10 % stronger forever, even if you opened it before.<br>${g ? 'One more level' : 'First level'} at ${G.fmt(G.nextRiseAt())} signals in one run, now ${G.fmt(S.run)}.</div><button class="pill ${g < 1 ? '' : 'gold'}" id="toHandBtn">Talk to the Seer</button></div>
        <h4>Artifacts ${mine.length} / ${ARTIFACTS.length}</h4><p>Every level of any artifact also makes everything ${ART.grow} times stronger, now x${num1(ART.grow ** G.artLevels())}.</p>
        <div class="grid">` + mine.map((a) => { const l = G.art(a.id), full = G.artFull(a); return `<div class="card perk ${full ? 'full' : ''}"><b>${a.n} · ${l}${a.max ? '/' + a.max : ''}</b>${a.d(G.artFx(a.id))}${full ? '<span class="c">complete</span>' : `<em>next: ${a.d(G.artFx(a.id, l + 1))}</em>`}</div>`; }).join('') + '</div>' + (mine.length ? '' : '<p class="dim">No artifact yet.</p>');
    }
    if (tab === 'vows') {
      const [i, v] = G.vowPrize(), list = G.vows();
      return `<p class="lead">Three quests for today</p><p>Each brings ${G.fmt(v)} signals and ${i} incense. Finish all three and everything gets ${VOWS.perDay} % stronger forever${S.vowDays ? `, now +${S.vowDays * VOWS.perDay} %` : ''}. New ones come at midnight.</p>` + list.map(({ vow, room: vr, have, done }) => `<div class="vow ${done ? 'done' : ''}" style="--p:${(have / vow.n).toFixed(3)}"><b>${vow.room ? `Hit ${vow.n} big points in the ${ROOMS[vr].n}` : vow.t}</b><i></i><span>${done ? 'done' : G.fmt(have) + ' / ' + vow.n}</span>${done ? '' : `<button class="pill ${have >= vow.n ? 'gold' : ''}" data-vow="${vow.id}" ${have >= vow.n ? '' : 'disabled'}>Collect</button>`}</div>`).join('');
    }
    if (tab === 'ach') { cupNew = 0; cupDot(); }
    if (tab === 'ach') return `<p>${S.ach.length} / ${ACH.length} trophies, each gives +1 % on everything.</p><div class="grid">` + [...ACH].sort((a, b) => S.ach.includes(b.id) - S.ach.includes(a.id)).map((a) => `<div class="card cup ${S.ach.includes(a.id) ? '' : 'none'}"><i>${a.e}</i><b>${a.n}</b>${a.d}</div>`).join('') + '</div>';
    const P = api.pilot;
    return `<h4>Language</h4><div class="row left" data-lang>${Object.entries(LANGS).map(([k, n]) => `<button class="pill ${k === lang ? 'gold' : ''}" data-sprache="${k}" lang="${k}">${n}</button>`).join('')}</div><h4>Autopilot</h4><p>Plays for you while the game is open: taps, buys, uses abilities and opens doors. It only spends signals. Touch the room and it waits.</p><div class="row left"><button class="pill ${P?.on ? 'gold' : ''}" id="oPilot">Autopilot: ${P?.on ? 'on' : 'off'}</button><button class="pill ${P?.reboots ? 'gold' : ''}" id="oPilotR">Revivals too: ${P?.reboots ? 'on' : 'off'}</button></div><h4>Sound and saves</h4><div class="row left"><button class="pill" id="oSound">Sound: ${S.sound ? 'on' : 'off'}</button><button class="pill" id="oMusic">Ambient: ${S.music ? 'on' : 'off'}</button><button class="pill" id="oTut">Show tutorial</button><button class="pill" id="oSave">Save now</button><button class="pill warn" id="oWipe">Reset game</button></div><p>Back up your game as text or load it:</p><textarea id="saveTxt" spellcheck="false" aria-label="Save game as text"></textarea><div class="row left"><button class="pill" id="oExp">Export</button><button class="pill" id="oImp">Import</button></div><p class="dim">Big points: ${S.clicks} · Crosses: ${S.ghosts} · Atoms: ${S.packages} · Revivals: ${S.reboots} · Trials won: ${S.seals}</p>`;
  }
  const TITLE = { shop: 'Machines', up: 'Upgrades', relics: 'Artifacts', vows: 'Daily quests', ach: 'Trophies', opt: 'Options' };
  // Artifacts (bei Maria) hat keinen Reiter, deshalb ein eigener Knopf zum Schließen
  const menuHtml = () => (tab === 'relics' ? '<button class="pill" id="tabClose">Close</button>' : '') + `<h4>${TITLE[tab]}</h4>` + tabHtml();
  function renderTab() {
    // Handy: alle Knöpfe der Leiste müssen nebeneinander ins Bild passen, in der Kirche vier, im Raum drei. cap = Platz für einen Schriftzug
    const slim = innerWidth <= 560 || innerHeight <= 560, inside = G.room > 1, wide = innerWidth <= 560 ? innerWidth - 52 : inside ? innerWidth - 60 : innerWidth * 0.46 - 34, cap = slim ? Math.min(112, Math.floor((wide - 12) / (inside ? 3 : 4) / 0.8 - 20)) : 0;
    document.querySelectorAll('#tabs button').forEach((b) => { const look = b.dataset.t === tab ? 'knochenAn' : 'knochen', small = innerWidth <= 900 ? 23 : G.room > 1 && innerWidth < 1560 ? 25 : 31; if (b.dataset.look !== look + small + '-' + cap) { b.dataset.look = look + small + '-' + cap; b.dataset.name ||= b.firstChild.textContent; setLetters(b.firstChild, slim && b.dataset.t === 'vows' ? 'Quests' : b.dataset.name, look, { max: cap || (small < 26 ? 112 : 150), maxH: small, tall: 0.2, margin: 0 }); }
      b.classList.toggle('sel', b.dataset.t === tab); b.setAttribute('aria-expanded', b.dataset.t === tab); });
    document.body.classList.toggle('drawer', !!tab); show('tabbody', !!tab);
    if (!tab) { drawn.delete($('tabbody')); return; }
    const body = $('tabbody'), y = body.scrollTop; body.dataset.t = tab; if (!setHtml(body, menuHtml())) return;
    body.querySelectorAll('h4').forEach((h, i) => setLetters(h, h.textContent, 'head', { max: 290, maxH: i ? 32 : 42, tall: 0.2, margin: 90 }));
    body.scrollTop = y;                          // erst jetzt, die Überschriften sind als Bild höher als als Text. Sonst springt die Liste nach oben
    bind('toHandBtn', () => { setTab(null); askHand(); }); bind('tabClose', () => setTab(null));
    bind('oPilot', () => { api.pilot.set(!api.pilot.on); if (api.pilot.on) setTab(null); else renderTab(); });
    bind('oPilotR', () => { api.pilot.setReboots(!api.pilot.reboots); renderTab(); });
    bind('oSound', () => { G.S.sound = !G.S.sound; G.save(); renderTab(); refreshSound(); snd('buy'); });
    bind('oMusic', () => { G.S.music = !G.S.music; G.save(); renderTab(); refreshSound(); });
    body.querySelectorAll('[data-sprache]').forEach((b) => { b.onclick = () => { G.save(); setLang(b.dataset.sprache); }; });
    bind('oTut', () => { coach.restart(); setTab(null); if (document.body.dataset.mode === 'room') H.goRoom(0); });
    bind('oSave', () => { G.save(); toast('Saved'); });
    bind('oWipe', () => modal('<h3>Reset the game?</h3><p>Signals, machines, rooms and artifacts are gone afterwards. Your objects stay.</p>', [['Cancel'], ['Reset', () => { G.wipe(); H.goRoom(0); tab = null; renderAll(true); }, 'warn']]));
    bind('oExp', () => { $('saveTxt').value = G.exportSave(); $('saveTxt').select(); });
    bind('oImp', () => { if (G.importSave($('saveTxt').value)) { H.collection(); H.reset(); tab = null; renderAll(true); toast('Game loaded'); } else toast('This does not look like a saved game.'); });
  }
  /** Upgrades gibt es nur in den Räumen. Trophies, Bosses und Options nur in Kirche und Krypta */
  const fits = (t) => (document.body.dataset.mode === 'room' ? !['ach', 'opt'].includes(t) : !['up', 'shop'].includes(t));
  const setTab = (t) => { tab = t; renderTab(); $('tabbody').scrollTop = 0; };
  /** Beim Beichtstuhl am Startplatz liegen die Quests offen, geht man weg, schließen sie wieder */
  /** Seiten des Quest-Buchs in Schwester Hespers Händen: links ihre Worte und der Lohn, rechts die drei Quests */
  api.questPages = () => {
    const S = G.S, [i, v] = G.vowPrize(), list = G.vows(), n = list.filter((q) => q.done).length;
    return { l: `<div class="orn" aria-hidden="true"></div><h5>Sister Hesper</h5><p class="speech">“Three tasks for today, child. Bring them to me before midnight.”</p>`
        + `<div class="prize"><span><b>${G.fmt(v)}</b><small>signals</small></span><span><b>${i}</b><small>incense</small></span></div>`
        + `<p class="note">${S.vowDays ? `Finish all three: everything +${VOWS.perDay} % forever, now +${S.vowDays * VOWS.perDay} %.` : `Finish all three: everything +${VOWS.perDay} % forever.`}</p>`
        + `<div class="seals" aria-label="${n} of 3 done today">${[0, 1, 2].map((k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div><p class="dim">${n} of 3 done today · New ones come at midnight.</p>`,
      r: '<div class="orn" aria-hidden="true"></div><h6>Three quests for today</h6>' + list.map(({ vow, room: vr, have, done }) => `<div class="q ${done ? 'done' : have >= vow.n ? 'ready' : ''}" style="--p:${Math.min(1, have / vow.n).toFixed(3)}"><b>${vow.room ? `Hit ${vow.n} big points in the ${ROOMS[vr].n}` : vow.t}</b><i></i><span>${done ? 'done' : G.fmt(have) + ' / ' + vow.n}</span>${done || have < vow.n ? '' : `<button class="pill gold" data-vow="${vow.id}">Collect</button>`}</div>`).join('') };
  };

  G.on('reboot', (n, got) => {
    tab = null; renderTab(); H.rite(n, () => { if (!api.pilot?.on) showArtifacts(got); }, got[0].a.n);
  });
  /** Nach der Wiederbelebung: welches Artefakt es war und was es jetzt bringt */
  function showArtifacts(got) {
    snd('reveal', 2); renderAll();
    modal(`<h3>${got[0].from ? 'Artifact stronger!' : 'New artifact!'}</h3>` + got.map(({ a, from, to }) => `<p class="big">${a.n}</p><p><b>${from ? `Level ${from} → ${to}` : `Level ${to}`}</b><br>${from ? `${a.d(G.artFx(a.id, from))} → ` : ''}<em>${a.d(G.artFx(a.id, to))}</em></p>`).join('') + '<p>It stays with you through every revival.</p>', [['Great', null, 'gold'], ['All artifacts', () => setTab('relics')]]);
  }
  /* ---------- Das große Tor: Ziel des Spiels ---------- */
  function askLeave() {
    const ok = G.canLeave(); snd('door');
    modal(`<div class="frame3d" data-emblem="gate" data-v="${JSON.stringify(G.goals().map(([, a, b]) => a / b))}">${gateSvg(ok ? 1 : G.progress() * 0.75)}</div><h3>The gate</h3><p class="speech">${ok ? '“You are completely through. You may go.”' : '“I only open when you are completely through.”'}</p>`,
      ok ? [['Leave the church', () => { if (G.leaveChurch()) H.leave(); }, 'gold'], ['Stay']] : [['Back', null, 'gold']], 'gatebox');
  }
  /** Die Hand auf dem Altar: sagt, wie weit man ist */
  const HAND = [[0.05, 'The Seer sleeps', 'His eyes are closed. His lips move, as if he were counting.'], [0.25, 'The Seer dreams', '“I felt a door open. Was that you?”'], [0.5, 'The Seer listens', '“You are late. Everybody is. Sit down.”'], [0.75, 'The Seer wakes', '“I can see your face now. You look like the last one.”'], [0.999, 'The Seer watches', '“Almost. Do not look away from me.”'], [2, 'The Seer is open', '“The gate behind you is not locked. It never was.”']];
  function askHand() {
    const p = G.progress(), [, name, line] = HAND.find(([x]) => p < x), g = G.riseLevels(); snd('hand');
    if (g < 1) { modal(`<div class="frame3d" data-emblem="hand" data-v="${p.toFixed(2)}">${handSvg(p)}</div><h3>${name}</h3><p class="speech">${line}</p><p>He is <b>${Math.floor(p * 100)} %</b> awake. Gather <b>${G.fmt(G.nextRiseAt())} signals</b> in one run, then the Seer can revive you and give you a random artifact.</p>${medals()}`, [['Artifacts', () => setTab('relics')], ['Close', null, 'gold']], 'handbox'); return; }
    modal(`<div class="frame3d" data-emblem="hand" data-v="1">${handSvg(1)}</div><h3>Revive</h3><p class="speech">“Give me everything. I will give it back, only stronger.”</p><p class="gabe"><b>1 random artifact</b></p><p>It gets ${plural(g, 'level')} at once, and everything gets ${num1(ART.grow ** g)} times stronger forever. Next level at ${G.fmt(G.nextRiseAt())} signals.</p><div class="tausch"><p style="--q:#ff9a8a"><b>It takes</b>Signals, keeper level, machines, upgrades, rooms</p><p style="--q:#b8f08a"><b>You keep</b>Objects, artifacts, door bonus</p></div>`,
      [['Revive', () => G.reboot(), 'gold'], ['Artifacts', () => setTab('relics')], ['Not yet']], 'handbox');
  }
  /** Draußen: letzte Seite mit dem, was man geschafft hat. done = zurück in die Kirche */
  function theEnd(done) {
    const S = G.S; modal(`<h3>Outside</h3><p class="big">You left the church</p><p>${S.clicks.toLocaleString('en')} big points, ${S.seals} trials, ${plural(S.reboots, 'revival')}, ${G.fmt(S.allTime)} signals. All ${OBJECTS.length} objects stay in the crypt, where they belong.</p><p>${S.left > 1 ? `Pilgrimage ${S.left} is done.` : 'The story ends here. The game does not.'} From now on everything counts x${G.fmt(G.pilgrimGift())}. The gate closes behind you and waits for the next pilgrimage: ${GOAL.trials + GOAL.more * S.left} trials and ${GOAL.clean * S.left} clean wins, each one counting double again.</p>`, [['Go back inside', done, 'gold']]);
  }
  G.on('bought', (i, form) => { stage.fed(i, form); if (form > 1) { snd('evolve', form); toast(`${MACHINES[i].n} evolves: ${FORMS[form - 1]}`); } });
  // Trophäen erscheinen nacheinander als goldene Plakette oben rechts. Kommen viele auf einmal, geht es schneller
  const cups = []; let cupOn = false;
  function nextCup() {
    if (cups.length && document.body.classList.contains('rite')) { cupOn = true; setTimeout(nextCup, 300); return; }      // nicht über den Neustart bei Maria legen
    const a = cups.shift(), e = $('cup'); if (!a) { cupOn = false; return; }
    cupOn = true; e.querySelector('i').textContent = a.e; e.querySelector('b').textContent = a.n; e.querySelector('span').textContent = a.d + ' · +1 % on everything';
    e.setAttribute('aria-hidden', 'false'); e.classList.add('on'); snd('trophy'); setTimeout(() => { e.classList.remove('on'); e.setAttribute('aria-hidden', 'true'); setTimeout(nextCup, 420); }, cups.length > 1 ? 1700 : 4200);
  }
  // Am Anfang kommen viele Trophäen auf einmal. Gezeigt wird höchstens eine alle CUP_GAP Sekunden und keine während des Tutorials, die übrigen landen still bei „Trophies“
  const CUP_GAP = 180; let cupLast = -1e9, cupNew = 0;
  const cupDot = () => { const d = document.querySelector('#tabs [data-t="ach"]'); if (!d) return; let i = d.querySelector('i'); if (!i) { i = document.createElement('i'); d.append(i); } i.textContent = cupNew ? String(cupNew) : ''; };
  G.on('achievement', (a) => { const now = performance.now() / 1000; if (G.S.tut < 99 || now - cupLast < CUP_GAP || cups.length || cupOn) { cupNew++; cupDot(); return; } cupLast = now; cups.push(a); nextCup(); });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (!d.buy && !d.up && !d.cast && !d.keeper && !d.skill && !d.raise && !d.swap && !d.candle) snd('ui', d.room || b.classList.contains('gold') || b.classList.contains('fader') ? 2 : d.t ? 1 : 0);      // jeder Knopf klingt, Käufe haben eigene Klänge
    if (e.detail && (d.buy || d.up || d.room || d.cast || d.keeper || d.skill || d.raise || d.swap || d.n || d.t)) b.blur();           // Leertaste soll danach wieder das Ziel treffen
    if (d.buy && G.buy(+d.buy, buyN || G.buyMost(+d.buy))) { snd('buy'); sync(); renderShop(); renderTop(); renderRooms(); }
    else if (d.buy) snd('no');
    if (d.up && G.buyUpgrade(d.up)) { snd('buy'); renderTab(); renderShop(); renderTop(); }
    if (d.keeper) { if (G.keeperUp(buyN || G.keeperMost())) { snd('buy'); renderTab(); renderTop(); renderAbilities(); } else snd('no'); }
    if (d.skill) { if (G.skillUp(d.skill)) { snd('bless'); renderTab(); renderTop(); renderAbilities(); } else snd('no'); }
    if (d.vow) { const r = G.keepVow(d.vow); if (r) { snd(r.all ? 'reveal' : 'bless', 1); toast(r.all ? `All quests done. Everything +${VOWS.perDay} % forever.` : 'Quest done.'); renderAll(); } }
    if (d.raise) raise(d.raise); if (d.swap) swap(d.swap); if (d.candle) candle();
    if (d.n) { buyN = +d.n; renderShop(); renderTab(); }
    if (d.room) { const r = +d.room; if (r < G.openRooms()) { if (tab) setTab(null); H.goRoom(r); } else if (r <= G.S.rooms) askRoom(r); }
    if (d.t === 'boss') { setTab(null); askBosses(); } else if (d.t) setTab(tab === d.t ? null : d.t);
    if (d.obj) { setTab(null); H.openObject(d.obj); }
    if (d.cast) { const r = G.cast(d.cast); if (r) { snd(r.v ? 'special' : 'bless'); H.flash(0.35, r.k.color); stage.hit(3); H.knock(2); if (r.v) { const p = H.center(); float('THUNDER! ' + G.fmt(r.v), p.x, p.y - 60, 'gold'); } else { const p = H.center(); float(r.k.n.toUpperCase(), p.x, p.y - 60, 'gold'); } renderAbilities(); renderTop(); } else snd('no'); }
  });
  bind('pilotStop', () => { api.pilot.set(false); toast('Autopilot off'); if (tab) renderTab(); });
  // TEST: Knopf zum Ansehen aller Räume
  bind('peekBtn', () => {
    G.setPeek(!G.peek); $('peekBtn').textContent = G.peek ? 'Test: stop viewing' : 'Test: view all rooms'; $('peekBtn').classList.toggle('gold', G.peek);
    if (!G.peek && G.visiting()) H.goRoom(0);
    renderAll(true); if (G.peek) toast('All doors are open to look through.');
  });
  // TEST: Kampf ansehen, jedes Mal ein anderer Wächter. Prestige ansehen oder wirklich auslösen
  let testN = 0;
  bind('testBoss', () => { const k = testN++, rooms = ROOMS.length - 2, n = (k % 3) * rooms + (Math.floor(k / 3) % rooms); H.goRoom(2, () => setTimeout(() => { if (!G.testTrial(n)) return; const B = trialBoss(n), r = B.r; snd('door'); setTimeout(() => snd('evolve', 5), 350); H.flash(0.5, ROOMS[r].color); stage.foe(r, false, B.v); stage.shake(1.6); show('trialBar', true); renderFight(); toast(`Test: ${B.name}, ${['keeper', 'second form', 'third form'][B.v]} of the ${ROOMS[r].n}. A win brings nothing here.`); }, 900)); });      // zeigt jeden Raum in allen drei Gestalten
  bind('testPrestige', () => { const back = () => toast('That was only a look. Nothing changed.'); modal(`<h3>Test</h3><p>Watch the animations without losing anything, or really revive, even without enough signals.</p>`, [['Watch the revival', () => H.rite(14, back, 'Holy Finger')], ['Watch the ending', () => H.leave()], ['Really revive', () => G.reboot(true), 'warn'], ['Cancel']]); });
  $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (queue.length) closeModal(); else if (tab) setTab(null); else return; e.stopImmediatePropagation(); return; }
  }, true);

  /* ---------- Anzeige ---------- */
  function renderAbilities() {
    // kleine runde Knöpfe, erst sichtbar, wenn man sie hat. Der Ring zeigt die Energie oder die Restzeit
    const now = Date.now(), have = SKILLS.filter((k) => G.skillLevel(k));
    setHtml($('abilities'), have.map((k) => `<button class="cast" data-cast="${k.id}" style="--r:${k.color}" aria-label="${k.n}, ${k.energy} energy">${ico(k)}</button>`).join('') + (have.length ? '<span class="energy" aria-label="Energy"><i></i><b></b></span>' : ''));
    $('abilities').querySelectorAll('.cast').forEach((b, i) => { const k = have[i], on = G.buffs.find((q) => q.id === 'skill-' + k.id), p = on ? (on.until - now) / 1000 / G.skillSec(k) : Math.min(1, G.S.energy / k.energy); b.style.setProperty('--p', p.toFixed(2)); b.classList.toggle('on', !!on); b.classList.toggle('low', !on && p < 1); });
    const e = $('abilities').querySelector('.energy'); if (e) { e.style.setProperty('--p', (G.S.energy / ENERGY.max).toFixed(2)); e.lastChild.textContent = Math.floor(G.S.energy); }
  }
  function renderTop() {
    $('sig').textContent = G.fmt(G.S.signals); $('sps').textContent = G.fmt(G.sps(), 1);
    $('freq').textContent = G.freq(); $('dial').style.setProperty('--p', G.freqStep().toFixed(2));
    setHtml($('minor'), `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 5 6 7 6 13a6 6 0 01-12 0c0-4 4-6 6-13z" fill="#c88aff"/><path d="M12 11c.6 2.600 2.600 3.500 2.600 6a2.600 2.600 0 01-5.200 0c0-2 1.900-3 2.600-6z" fill="#fff"/></svg>Incense <b>${G.fmt(G.S.bytes)}</b></span>`);
    const now = Date.now(); setHtml($('buffs'), G.buffs.filter((b) => !b.id.startsWith('skill-')).map((b) => `<div class="buff">${b.n} · ${Math.max(1, Math.ceil((b.until - now) / 1000))} s</div>`).join(''));
    const ch = G.chapter();
    if (ch !== chapter) {
      if (chapter >= 0 && ch > chapter) modal(`<h3>Chapter ${CHAPTERS[ch].n}</h3><p class="big">${CHAPTERS[ch].s}</p><p>The signal changes its colour.</p>`, [['Continue']]);
      chapter = ch; stage.setChapter(ch); document.body.style.setProperty('--glow', CHAPTERS[ch].color);
    }
    const n = UPGRADES.filter((u) => offered(u) && G.S.signals >= G.upCost(u)).length + SKILLS.filter((k) => !G.skillLevel(k) && G.S.keeper >= k.at && G.S.signals >= G.skillCost(k)).length; $('upBadge').textContent = n || ''; $('objBadge').textContent = OBJECTS.filter(G.canLevel).length || '';
    $('vowBadge').textContent = G.vows().filter((v) => !v.done && v.have >= v.vow.n).length || '';
    $('relBadge').textContent = G.riseLevels() >= Math.max(2, Math.min(G.riseBase(), Math.ceil(G.artLevels() * 0.08))) ? '!' : '';
  }
  // Raumname als Schriftzug: über der Maschinenliste und oben in der Mitte
  let named = -1;
  function renderName() { if (named === G.room) return; named = G.room; document.body.dataset.ort = ROOMS[named].look; const n = ROOMS[named].n; setLetters($('shopTitle'), n, 'room' + named, { max: 270, maxH: 46, tall: 0.1 }); setLetters($('roomTitle'), n, 'room' + named, innerWidth > 900 ? { max: 430, maxH: 70, tall: 0.1 } : { max: 310, maxH: 50, tall: 0.1 }); }
  function renderAll(quiet) { renderName(); sync(quiet); setRoom(G.room); H.altar(G.S.altar || []); document.body.style.setProperty('--room', ROOMS[G.room].color); renderTop(); renderRooms(); renderMeter(); renderShop(); renderTab(); renderAbilities(); renderViewer(); book.refresh(); }
  // Nahaufnahme in der Krypta: Bonus und Aufwerten
  function renderViewer() {
    if (!viewing) return;
    const r = OBJECTS.find((o) => o.file === viewing.file), l = G.level(r);
    const on = G.onAltar(r.file), q = SETS.find((s) => s.files.includes(r.file));
    if (setHtml($('vBonus'), `<b>Level ${l} / ${MAX_LEVEL}</b>${pips(r)}<span>${shownBonus(r)}</span><br>${q ? `<small>Set: ${q.n} ${G.setCount(q)}/4</small><br>` : ""}<button class="pill ${on ? '' : 'gold'}" id="vAltar">${on ? 'Take off the altar' : 'Put on the altar'}</button>${raiseHtml(r)}`)) { bind('vAltar', () => { G.toggleAltar(r.file); snd(G.onAltar(r.file) ? 'bless' : 'drop'); renderAll(); }); }
  }

  /* ---------- Start ---------- */
  const away = G.load(); G.checkProgress(); H.collection(); renderAll(true);
  if (G.S.clicks === 0) modal('<h3>The package hums</h3><p>Twelve years after the accident at Morningstar-4 you return to the old church as its last keeper. Behind its doors something still sends signals.</p><p>Tap them awake, build machines and open every door. I will show you how.</p>', [['Start', null, 'gold']]);
  else if (away) modal(`<h3>While you were away</h3><p>The machines kept sending for ${Math.floor(away.away / 60)} minutes.</p><p class="big">+${G.fmt(away.g)} signals</p>`, [['Continue']]);
  if (G.converted && G.S.clicks) modal(`<h3>New rules</h3><p>The values work differently now. Your rooms, machines and objects are still here, objects kept their strength.</p><p>New under Upgrades: your own keeper level and four abilities.</p>`, [['Continue', null, 'gold']]);
  if (G.calmed && G.S.clicks && !G.changed) modal('<h3>New balance</h3><p>Your signals and artifacts were converted, you are as far from the next door as before.</p><p>Every artifact level now makes everything stronger. Seals are gone.</p>', [['Continue', null, 'gold']]);
  if (G.changed && G.S.clicks) modal(`<h3>New rules</h3><p>There are no relics any more. Every revival at the Seer now brings one random artifact, new or stronger than before.</p><p>Your artifacts keep their levels, and each level is worth more.${G.changed.incense ? ` Your unused relics became ${G.changed.incense} incense.` : ''}</p><p>Bosses give signals or leave a package with an object.</p>`, [['Continue', null, 'gold']]);
  addEventListener('pagehide', G.save); document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); }); setInterval(G.save, 15e3);

  const coach = startTutorial({ busy: () => queue.length > 0 }); let uiT = 0, slow = 0, last = Date.now();
  return Object.assign(api, {
    askLeave, askHand, theEnd,
    say: (text) => { const p = H.center(); float(text, p.x, p.y - 60, 'gold'); },
    tapped, pointRules: () => (queue.length || tab ? null : G.pointRules()), tellDouble, takeAtom, takeCross, renderAll, modalOpen: () => queue.length > 0,
    door: () => snd('door'),
    view(item) { viewing = item; if (item) { drawn.delete($('vBonus')); renderViewer(); } },
    book, closeMenu() { if (tab) setTab(null); }, openMenu: (t) => { snd('ui', 1); setTab(t); },
    /** läuft in jedem Bild; playing = man kann gerade klicken */
    frame(dt, playing) {
      const now = Date.now(), real = Math.max(0, (now - last) / 1000); last = now;                     // echte Zeit, denn im Hintergrund stehen die Bilder still
      if (real > 60) { G.tick(0); G.gain(G.rawSps() * Math.min(real, 8 * 3600) * Math.min(1, G.offlineRate())); } else G.tick(real);
      if (playing && G.room !== CRYPT && !queue.length && !G.visiting() && !G.fight) {
        if ((nextPkg -= dt) < 0) { if (!stage.atomOut) { stage.showAtom(); snd('drop'); } nextPkg = (55 + Math.random() * 50) / G.packageRate(); }
        if ((nextGhost -= dt) < 0) { stage.showCross(); snd('hand'); toast('A cross appears. Touch it.'); nextGhost = (50 + Math.random() * 60) / G.eventRate(); }
        if ((nextEvt -= dt) < 0) { chaos(); nextEvt = 110 + Math.random() * 90; }
      }
      if ((uiT += dt) < 0.1) return;
      { const b = document.body, away = b.dataset.mode === 'idle' && ['doors', 'aisle'].includes(b.dataset.place) ? tab : tab === 'relics' ? !(b.dataset.mode === 'idle' && b.dataset.place === 'baba') : !!tab && ['room', 'idle', 'crypt'].includes(b.dataset.mode) && !fits(tab); if (away) setTab(null); }      // Menüs, die zu einem Ort gehören, schließen beim Weggehen
      uiT = 0; renderTop(); renderMeter(); renderCombo(); renderAbilities(); renderFight(); renderTrial(); coach.update();
      if (++slow % 5 === 0) { G.checkProgress(); renderRooms(); renderGate(); renderShop(); if (tab === 'up' || tab === 'relics' || tab === 'vows') renderTab(); }
    },
  });
}
