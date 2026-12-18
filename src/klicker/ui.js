// Oberfläche des Spiels: Zähler, Räume, Maschinen, Menüs, Ereignisse, Ton. Regeln: spiel.js, Werte: daten.js, 3D: buehne.js
import * as G from './spiel.js';
import { ACH, ART, ARTIFACTS, CANDLE, CHAPTERS, CRYPT, ENERGY, EVOLVE, FORMS, FREQ, GOAL, KEEPER, MACHINES, MAX_LEVEL, OBJ, OBJECTS, RARITY, REBOOT_AT, ROOMS, SETS, SKILLS, STAT, TAUNT, TRIAL, TWINS, UPGRADES, VOWS, trialBoss, trialRoom, sealMult, sealMach, formOf, giftOf, giftSteps, inRoom, nextMile } from './daten.js';
import { LITE } from '../grafik/tempo.js';
import { setLetters } from '../schrift/schrift.js';
import { bossThumb, mountEmblem } from './emblem.js';
import { refresh as refreshSound, setEnergy, setRoom, snd } from './ton.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const show = (id, on) => $(id).classList.toggle('hidden', !on);
const bind = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
// nur neu zeichnen, wenn sich etwas geändert hat, sonst gehen Klicks auf Buttons verloren
const drawn = new WeakMap();
function setHtml(el, html) { if (drawn.get(el) === html) return false; drawn.set(el, html); const y = el.scrollTop; el.innerHTML = html; el.scrollTop = y; return true; }

const pct = (x) => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x));
/** Was ein Objekt bringt. k = Stärke aus Stufe und Sternen (G.objPower) */
export function bonusText(r, k = 1) {
  const v = pct(r.v * k);
  switch (r.fx) {
    case 'sps': return `+${v} % signals per second`;
    case 'click': return `+${v} % tap strength`;
    case 'room': return `All machines in the ${ROOMS[r.m].n} +${v} %`;
    case 'clickSps': return `Taps add +${v} % of your signals per second`;
    case 'event': return `The hand comes ${v} % more often`;
    case 'pkg': return `Small packages +${v} % more often`;
    case 'offline': return `+${v} % earnings while away`;
    case 'crit': return `+${v} % chance for a 10x point`;
    case 'skill': return `Abilities last ${v} % longer`;
    case 'energy': return `Energy fills ${v} % faster`;
    default: return '';
  }
}

const powerOf = (r, stars = G.level(r), lv = G.objLevel(r)) => G.objPower(stars, lv), stars = (n) => '★'.repeat(n) + '☆'.repeat(MAX_LEVEL - n);
const shownBonus = (r) => bonusText(r, powerOf(r) * (G.onAltar(r.file) ? G.altarBoost() : 1));      // auf dem Altar zählt ein Bonus mehrfach

/* ---------- Meldungen ---------- */
let toastT;
export function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3600); }
let closed = null;                                                      // räumt auf, wenn eine Frage offen bleibt
const queue = [];                                                       // Fenster nacheinander zeigen
/** kind = Klasse für ein Fenster mit eigenem Aussehen */
function modal(html, buttons, kind = '') { queue.push([html, buttons, kind]); if (queue.length === 1) nextModal(); }
function nextModal() {
  if (!queue.length) return;
  const [html, buttons, kind] = queue[0]; $('modalBox').className = 'box box3 ' + kind;
  $('modalBox').innerHTML = html + '<div class="row">' + buttons.map(([label, , cls], i) => `<button class="pill ${cls || ''}" data-i="${i}">${label}</button>`).join('') + '</div>';
  $('modalBox').querySelectorAll('button[data-i]').forEach((b) => (b.onclick = () => { closeModal(); buttons[+b.dataset.i][1]?.(); }));
  $('modalBox').querySelectorAll('[data-emblem]').forEach((e) => mountEmblem(e, e.dataset.emblem, JSON.parse(e.dataset.v)));      // drehendes 3D-Bild, ohne WebGL bleibt die Zeichnung
  { const h = $('modalBox').querySelector('h3'); if (h) setLetters(h, h.textContent, 'head', { max: 340, maxH: 54, tall: 0.1, margin: 110 }); }      // Überschrift
  show('modal', true); $('modalBox').querySelector('button')?.focus({ preventScroll: true });
}
function closeModal() { if (!queue.length) return; const [, b] = queue.shift(); if (b[b.length - 1][0] === 'Later') closed?.(); show('modal', false); nextModal(); }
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
  function openDrop(x, y) {
    stage.takeDrop(); snd('open'); const res = G.openPackage();
    if (res.kind === 'signals') { toast(`Small package: ${G.fmt(res.g)} signals`); float('+' + G.fmt(res.g), x, y, 'gold'); }
    else if (res.kind === 'bytes') toast(`Small package: ${res.b} incense`);
    else if (!res.isNew) askDouble();
    else { const col = RARITY[res.r.r].color; modal(`<h3>New object!</h3><p><span class="rar" style="--r:${col}">${RARITY[res.r.r].label}</span></p><p class="big" style="color:${col}">${esc(res.r.name)}</p><p>Permanent bonus: ${bonusText(res.r)}</p>`, [['View in crypt', () => H.openObject(res.r.file), 'gold'], ['Keep tapping']]); }
    renderAll();
  }
  /* ---------- Doppelte Objekte ---------- */
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), tag = (rar) => `<span class="rar" style="--r:${RARITY[rar].color}">${RARITY[rar].label}</span>`;
  let asking = false; closed = () => { asking = false; };
  /** Fragt für jedes doppelte Objekt: verschmelzen oder als Zwilling behalten. Später entscheiden geht auch, dann wartet es unter „Objects“ */
  function askDouble() {
    const file = G.S.doubles[0]; if (!file || asking) return; asking = true;
    const r = OBJECTS.find((o) => o.file === file), l = G.level(r), need = TWINS.need[r.r], have = G.S.twins[r.r], gone = G.missing(r.r).length, full = l >= MAX_LEVEL, done = (fn, text) => () => { asking = false; if (fn()) { snd('bless'); toast(text); } renderAll(); askDouble(); };
    const twin = gone ? `${need} ${RARITY[r.r].label} twins bring you a missing ${RARITY[r.r].label} object of your choice. You have ${have}.` : TWINS.next[r.r] ? `${need} ${RARITY[r.r].label} twins become one ${RARITY[TWINS.next[r.r]].label} twin. You have ${have}.` : `You have ${have}. Twins can be melted into incense.`;
    modal(`<h3>A twin!</h3><p>${tag(r.r)}</p><p class="big" style="color:${RARITY[r.r].color}">${esc(r.name)}</p><p>You already own it. What should happen to the second one?</p><div class="choice"><p><b>Merge</b>${full ? 'Already has all stars.' : `${stars(l)} → ${stars(l + 1)}<br>${bonusText(r, powerOf(r))} → <em>${bonusText(r, powerOf(r, l + 1))}</em><br>Highest level ${OBJ.perStar * l} → ${OBJ.perStar * (l + 1)}`}</p><p><b>Keep as twin</b>${twin}</p></div>`,
      [...(full ? [] : [['Merge', done(() => G.mergeDouble(file), `${r.name} now has ${l + 1} stars.`), gone ? '' : 'gold']]), ['Keep as twin', done(() => G.keepDouble(file), `${RARITY[r.r].label} twins: ${have + 1}`), gone || full ? 'gold' : ''], ['Later', () => { asking = false; renderAll(); }]]);
  }
  /** Fehlendes Objekt gegen Zwillinge aussuchen */
  function askSummon(rar) {
    modal(`<h3>Choose an object</h3><p>${TWINS.need[rar]} twins for one of these. You see its name once it is yours.</p>`, [...G.missing(rar).map((r) => [bonusText(r), () => { const res = G.summon(r.file); if (!res) return; snd('reveal', 1); renderAll(); modal(`<h3>New object!</h3><p>${tag(rar)}</p><p class="big" style="color:${RARITY[rar].color}">${esc(r.name)}</p><p>Permanent bonus: ${bonusText(r)}</p>`, [['View in crypt', () => H.openObject(r.file), 'gold'], ['Close']]); }, 'wide']), ['Cancel']]);
  }
  const twinsHtml = () => {
    const S = G.S, rows = Object.keys(TWINS.need).filter((k) => S.twins[k]).map((k) => { const n = TWINS.need[k], ok = S.twins[k] >= n, gone = G.missing(k).length; return `<div class="twin" style="--r:${RARITY[k].color}"><b>${plural(S.twins[k], RARITY[k].label + ' twin')}</b><div>${gone ? `<button class="pill ${ok ? 'gold' : ''}" data-tw="summon:${k}" ${ok ? '' : 'disabled'}>Get a missing one · ${n}</button>` : ''}${TWINS.next[k] ? `<button class="pill" data-tw="fuse:${k}" ${ok ? '' : 'disabled'}>${n} → 1 ${RARITY[TWINS.next[k]].label}</button>` : ''}<button class="pill" data-tw="melt:${k}">Melt: +${RARITY[k].dup} incense</button></div></div>`; }).join('');
    return `<div class="twins">${S.doubles.length ? `<button class="pill gold" data-tw="sort:">${plural(S.doubles.length, 'double')} waiting: decide now</button>` : ''}${rows || '<p class="dim">Draw an object twice and you can merge it for a star or keep it as a twin. Twins bring you objects you are still missing.</p>'}<button class="pill" data-tw="candle:" ${S.bytes < CANDLE.cost ? 'disabled' : ''}>Light a candle: x${CANDLE.mult} on everything for ${CANDLE.sec / 60} min · ${CANDLE.cost} incense</button></div>`;
  };
  function twinAction(what, k) {
    if (what === 'sort') { askDouble(); return; } if (what === 'summon') { askSummon(k); return; }
    if (what === 'fuse') { const to = G.fuseTwins(k); if (to) { snd('bless'); toast(`One ${RARITY[to].label} twin made.`); } }
    if (what === 'melt') { const b = G.meltTwin(k); if (b) { snd('buy'); toast(`+${b} incense`); } }
    if (what === 'candle' && G.lightCandle()) { snd('bless'); H.flash(0.4, '#ffcf24'); toast(`The candle burns. x${CANDLE.mult} on everything.`); }
    renderAll();
  }
  function takeHand(x, y) { stage.takeHand(); snd('bless'); H.flash(0.3, '#ffe0a0'); toast(G.takeHand()); float('TAKEN', x, y, 'gold'); renderAll(); }
  function chaos() {
    const r = Math.random(), fx = $('fx');
    if (r < 0.35) {                                                     // Ein Auge geht auf und schaut sich um, antippen schließt es
      snd('ghost');
      const e = document.createElement('button'); e.className = 'event watcher'; e.setAttribute('aria-label', 'Close the eye'); e.innerHTML = '<svg viewBox="0 0 120 84" aria-hidden="true"><g class="strahl">' + Array.from({ length: 12 }, (_, i) => `<path d="M60 42l0-40" transform="rotate(${i * 30} 60 42)"/>`).join('') + '</g><path class="weiss" d="M8 42Q60-6 112 42Q60 90 8 42Z"/><g class="iris"><circle cx="60" cy="42" r="19"/><circle cx="60" cy="42" r="8" class="pupille"/><circle cx="54" cy="35" r="4" class="glanz"/></g><path class="lid" d="M8 42Q60-6 112 42Q60 90 8 42Z"/><path class="rand" d="M8 42Q60-6 112 42Q60 90 8 42Z"/></svg>'; e.style.left = 15 + Math.random() * 60 + '%'; e.style.top = 30 + Math.random() * 35 + '%';
      e.onclick = () => { G.S.glitches++; G.addBuff('glitch', 'Stare x5', 20, { click: 5 }); toast('The eye closes. Taps count 5 times for 20 s.'); snd('open'); e.classList.add('zu'); setTimeout(() => e.remove(), 450); }; fx.append(e); setTimeout(() => e.remove(), 6e3);
    } else if (r < 0.75) {                                              // Das Fenster weint: schillernde Tränen fallen
      toast('The window is weeping. Catch the tears.');
      for (let i = 0; i < 14; i++) setTimeout(() => {
        const d = document.createElement('button'); d.className = 'event bead'; d.setAttribute('aria-label', 'Tear'); d.style.left = 8 + Math.random() * 80 + '%'; d.style.animationDuration = 3 + Math.random() * 2 + 's';
        d.onpointerdown = (ev) => { const g = Math.max(G.rawSps() * 8, G.clickValue() * 4); G.gain(g); float('+' + G.fmt(g), ev.clientX, ev.clientY, 'gold'); snd('buy'); d.remove(); }; fx.append(d); setTimeout(() => d.remove(), 5500);
      }, i * 420);
    } else if (G.S.allTime > 500) {
      G.addBuff('siren', 'Bell: taps x3, machines stop', 12, { click: 3, stop: true }); stage.siren(12); stage.shake(1.5); snd('siren');
      document.body.classList.add('siren'); setTimeout(() => document.body.classList.remove('siren'), 12e3); toast('The bell tolls. The machines listen, taps count 3 times.');
    }
  }

  /* ---------- Prüfungen ---------- */
  const nextSeal = (n) => Math.round((sealMult(n + 1) / sealMult(n) - 1) * 100), nextMach = (n) => Math.round(((sealMult(n + 1) * sealMach(n + 1)) / (sealMult(n) * sealMach(n)) - 1) * 100);
  function askTrial() {
    if (!G.trialReady()) return; const n = G.S.seals, B = trialBoss(n), r = B.r, R = ROOMS[r], hp = G.trialHp(), odds = G.trialOdds();
    modal(`<h3>Trial ${n + 1}</h3><div id="askName"></div><p class="bossOf">${['Keeper', 'Second form', 'Third form'][B.v]} of the ${R.n}</p><p class="speech">“${B.say}”</p><p>Take ${G.fmt(hp)} signals from the keeper in ${TRIAL.sec} seconds. Only taps and abilities count. The keeper heals all the time. Below half it gets angry. Careful: after one miss the trial is lost with a chance of ${Math.round(TRIAL.fall[0] * 100)} %, after two ${Math.round(TRIAL.fall[1] * 100)} %, the third miss ends it.</p>${G.tired() ? '<p><b>You wore it out. It heals only half as fast until you beat it.</b></p>' : ''}<p>Your chances: <b>${odds > 2.2 ? 'very good' : odds > 1.35 ? 'good' : odds > 0.75 ? 'close, save your energy for it' : 'slim, grow a little first'}</b></p><p>Reward: <b>${plural(TRIAL.relics(n), 'relic')}</b> and a seal, taps +${nextSeal(n)} %, machines +${nextMach(n)} % forever.</p>`,
      [['Fight', () => { if (!G.startTrial()) return; snd('door'); setTimeout(() => snd('evolve', 5), 350); H.flash(0.5, R.color); stage.foe(r, false, B.v); stage.shake(1.6); show('trialBar', true); renderFight(); }, 'gold'], ['Later']]);
    if ($('askName')) setLetters($('askName'), B.name, 'room' + ROOMS[r].look, { max: 290, maxH: 52, tall: 0.1, margin: 110 });
  }
  function renderFight() {
    const f = G.fight; document.body.classList.toggle('fight', !!f); if (!f?.angry) document.body.classList.remove('rage'); if (!f) { show('trialBar', false); return; }
    const e = $('trialBar'); e.style.setProperty('--hp', Math.max(0, f.hp / f.max).toFixed(3)); e.style.setProperty('--t', (f.left / TRIAL.sec).toFixed(3)); e.style.setProperty('--r', ROOMS[trialRoom(f.n)].color); $('trialText').textContent = G.fmt(Math.max(0, f.hp)); $('trialTime').textContent = Math.ceil(f.left); { const k = f.slips || 0, h = TRIAL.fall.map((q, i) => `<i class="${i < k ? 'hit' : ''}" title="${Math.round(q * 100)} %"></i>`).join(''); if ($('trialMiss').dataset.k !== String(k)) { $('trialMiss').dataset.k = k; $('trialMiss').innerHTML = h; } }
  }
  const renderTrial = () => { const n = G.S.seals, on = !G.fight && H.playing() && !G.visiting() && (n > 0 || G.S.best >= TRIAL.from), w = Math.ceil(G.trialWait()); show('trialBtn', on); show('bossBtn', !G.fight && ['idle', 'room'].includes(document.body.dataset.mode) && G.room !== CRYPT && (n > 0 || G.S.best >= TRIAL.from)); const total = (ROOMS.length - 2) * 3, label = `Bosses ${Math.min(n, total)} / ${total}`; if ($('bossBtn').textContent !== label) $('bossBtn').textContent = label; if (!on) return; const b = $('trialBtn'); b.disabled = w > 0; b.textContent = w > 0 ? `Trial ${n + 1} · ${w > 90 ? Math.ceil(w / 60) + " min" : w + " s"}` : `Trial ${n + 1}`; b.classList.toggle('gold', !w && G.trialOdds() >= 1.35); };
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
  bind('bossBtn', askBosses); bind('trialBtn', askTrial); bind('gateSign', askLeave); bind('handSign', askHand); setLetters($('handName'), 'Baba', 'head', { max: 260, maxH: 50, tall: 0.1 }); setLetters($('gateName'), 'The Gate', 'head', { max: 260, maxH: 50, tall: 0.1 });
  G.on('rage', (f) => { snd('siren'); setTimeout(() => snd('evolve', 3), 200); H.flash(0.6, '#ff3a2a'); stage.shake(2.4); const p = H.center(); float('ANGRY', p.x, p.y - 70, 'crit'); document.body.classList.add('rage'); });
  G.on('strike', (f) => { stage.foeHit(1 - f.hp / f.max); });
  G.on('trial', (won, n, g, fell) => {
    if (fell) { snd('miss'); H.flash(0.5, '#ff2a1a'); stage.shake(2); }
    stage.foe(0, won); renderFight(); renderTrial(); if (g < 0) { snd(won ? 'reveal' : 'no', 2); toast(fell ? 'The keeper caught your mistake. Test over, nothing lost.' : `Test over, ${won ? 'you won' : 'the keeper stands'}. No seal, no relics.`); return; } if (!won) { snd('no'); toast(fell ? 'The keeper caught your mistake. Every miss can end the trial.' : G.tired() ? 'The keeper stands, but it is tired. Next time it heals only half as fast.' : 'The keeper stands. Grow a little and try again.'); return; }
    snd('reveal', 2); H.flash(0.9, ROOMS[trialRoom(n)].color); stage.shake(2.5); const p = H.center(); float('SEAL ' + (n + 1), p.x, p.y - 70, 'gold'); toast(`${trialBoss(n).name} falls. Trial ${n + 1} won: +${plural(g, 'relic')}, taps +${nextSeal(n)} %, machines +${nextMach(n)} %`); renderAll();
  });

  /* ---------- Räume ---------- */
  function askRoom(r) {
    const R = ROOMS[r], left = R.cost - G.S.signals;
    modal(`<h3>The keeper</h3><div id="askName"></div><p class="speech">“${R.ask}”</p><p>${R.d}</p><p><b>${R.target}:</b> ${R.rule}</p><p>${MACHINES.filter((m) => m.room === r).length} new machines and 3 room upgrades.</p><p class="big">Wants ${G.fmt(R.cost)} signals</p>${left > 0 ? `<p>${G.fmt(left)} missing.</p>` : ''}`,
      left > 0 ? [['Later']] : [[`Give ${G.fmt(R.cost)} signals`, () => { if (!G.buyRoom()) return; snd('unlock'); renderTop(); float('-' + G.fmt(R.cost), innerWidth / 2, innerHeight * 0.3, 'gold'); H.unlock(r, () => { toast(`The keeper unlocked the ${R.n}. Go in!`); renderAll(); }); }, 'gold'], ['Later']]);
    if ($('askName')) setLetters($('askName'), R.n, 'room' + ROOMS[r].look, { max: 290, maxH: 52, tall: 0.1, margin: 110 });
  }
  /** Wachssiegel für eine Tür, die man noch nicht kennt: Raumfarbe, gedämpft, mit Schlüsselloch und Nummer des Raums */
  const sealSvg = (r) => { const R = ROOMS[r], n = ['', '', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][r], blob = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, q = 40 + (i % 2 ? 3.5 : -1) + Math.sin(i * 2.7) * 2; return `${(50 + Math.cos(a) * q).toFixed(1)},${(50 + Math.sin(a) * q).toFixed(1)}`; }).join(' ');
    return `<svg class="seal" viewBox="0 0 100 100" aria-label="Sealed room ${n}"><defs><radialGradient id="wax${r}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="color-mix(in srgb, ${R.color} 55%, #fff)"/><stop offset=".45" stop-color="color-mix(in srgb, ${R.color} 60%, #2a0c1a)"/><stop offset="1" stop-color="#14060e"/></radialGradient></defs><polygon points="${blob}" fill="url(#wax${r})" stroke="#0a0410" stroke-width="2"/><circle cx="50" cy="50" r="27" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2.500" stroke-dasharray="3 4"/><circle cx="50" cy="50" r="21" fill="rgba(10,4,16,.45)"/><path d="M50 37a7 7 0 00-4 12.700L43 63h14l-3-13.300A7 7 0 0050 37z" fill="#0a0410" stroke="rgba(255,255,255,.55)" stroke-width="1.500"/><text x="50" y="86" text-anchor="middle" font-family="Cinzel, serif" font-weight="900" font-size="13" fill="rgba(255,255,255,.75)">${n}</text></svg>`; };
  // Türen in der Kirche: die Buttons bleiben bestehen, nur Text und Zustand ändern sich. Plätze: tueren.js
  $('doors').innerHTML = ROOMS.map((R, r) => (r < 2 ? '' : `<button class="door" data-room="${r}" style="--r:${R.color}"><b></b><span></span></button>`)).join('');
  function renderRooms() {
    $('doors').querySelectorAll('.door').forEach((b) => {
      const r = +b.dataset.room, R = ROOMS[r], open = r < G.openRooms(), known = open || r <= G.S.rooms, ready = !open && known && G.S.signals >= R.cost;
      b.className = 'door ' + (open ? '' : ready ? 'ready' : 'locked'); b.disabled = !known;
      const name = known ? R.n : '???', sub = open ? (r >= G.S.rooms ? 'preview' : G.fmt(G.roomSps(r), 1) + ' / s') : known ? 'Wants ' + G.fmt(R.cost) : `Opens after the ${ROOMS[r - 1].n}`;
      b.classList.toggle('unknown', !known); const look = known ? 'room' + ROOMS[r].look : 'sealed'; if (b.dataset.look !== look && !known) { b.dataset.look = look; b.firstChild.innerHTML = sealSvg(r); } else if (b.dataset.look !== look) { b.dataset.look = look; setLetters(b.firstChild, name.replace(' ', '\n'), look, { max: innerWidth < 600 ? 158 : 300, maxH: (name.includes(' ') ? 66 : 38) * (innerWidth > 900 ? 1.7 : 1), tall: 0.15, label: name }); }
      const pointed = !known ? sub : r % 2 ? sub + ' ›' : '‹ ' + sub; if (b.lastChild.textContent !== pointed) b.lastChild.textContent = pointed;
    });
  }
  /** Schild am großen Tor: wie viele Bedingungen erfüllt sind */
  function renderGate() { const l = G.goals(), n = l.filter(([, a, b]) => a >= b).length, text = G.canLeave() ? 'open' : `${n} of ${l.length} done`; if ($('gateState').textContent !== text) $('gateState').textContent = text; $('gateSign').classList.toggle('ready', G.canLeave()); const g = G.relicGain(), seen = g > 0 ? `Reboot: +${plural(g, 'relic')}` : `${Math.floor(G.progress() * 100)} % awake`; $('handSign').classList.toggle('ready', g > 0); if (g > 0 && !G.S.called && H.playing() && !G.fight) { G.S.called = true; snd('hand'); toast('The hand at the end of the church has opened. It can reboot now.'); } if ($('handState').textContent !== seen) $('handState').textContent = seen; }
  function renderMeter() { const m = G.meter(); show('meter', !!m); stage.setPower(m ? m.p : 0); if (m) { $('meterText').textContent = m.text; $('meter').style.setProperty('--p', m.p.toFixed(3)); } }

  /* ---------- Maschinen ---------- */
  const amounts = () => '<div class="buyAmt" role="group" aria-label="How many to buy">' + [1, 10, 100, 0].map((n) => `<button data-n="${n}" class="${n === buyN ? 'sel' : ''}">${n ? 'x' + n : 'Max'}</button>`).join('') + '</div>';
  const shopHtml = () => (G.visiting() ? '<p class="dim">Preview only. Open the door to buy these machines, taps bring nothing yet.</p>' : '') + inRoom(G.room).map((i) => {
    const m = MACHINES[i];
    const n = buyN || G.buyMost(i), c = G.cost(i, n), own = G.S.owned[i];
    if (!G.unlocked(i)) return `<div class="item locked"><b class="n">???</b><span class="c">${G.fmt(c)}</span></div>`;
    const per = m.p * G.machineMult(i) * G.globalMult(), form = formOf(own), next = own ? nextMile(own) : 1, last = own < 10 ? 0 : own < 25 ? 10 : own < 50 ? 25 : own < 100 ? 50 : own < 200 ? Math.floor(own / 50) * 50 : Math.floor(own / 100) * 100, [gk, gv] = giftOf(i), gs = giftSteps(own);
    return `<button class="item ${G.S.signals < c ? 'no' : ''}" data-buy="${i}"><b class="n">${m.n}</b><span class="cnt">${own}</span><span class="c">${G.fmt(c)}${n > 1 ? ` <small>+${n}</small>` : ''}</span><span class="d">${own ? `${G.fmt(per * own, 1)}/s · ${FORMS[form - 1]}` : m.d + '<br>' + G.fmt(per, 1) + '/s each'}</span>${own ? `<span class="mile" style="--p:${((own - last) / (next - last)).toFixed(2)}"><i></i><em>x2 at ${next}</em></span><span class="gift ${gs ? 'on' : ''}">${gs ? STAT[gk](pct(gv * gs)) : `From 25: ${STAT[gk](gv)}`}</span>` : ''}</button>`;
  }).join('');
  function renderShop() { setHtml($('shop'), amounts() + shopHtml()); if (tab === 'shop') renderTab(); }

  /* ---------- Menüs ---------- */
  const offered = (u) => !G.has(u.id) && (u.room === undefined || u.room === G.room) && u.req(G.S);
  const ico = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${k.icon}"/></svg>`, num1 = (x) => (x < 100 ? Math.round(x * 10) / 10 : G.fmt(x));
  const keeperHtml = () => { const S = G.S, n = buyN || G.keeperMost(), c = G.keeperCost(n), next = (Math.floor(S.keeper / KEEPER.jump) + 1) * KEEPER.jump;
    return `<button class="card keeper ${S.signals < c ? 'no' : ''}" data-keeper="1"><b>Keeper · level ${S.keeper}</b>One tap: ${G.fmt(G.clickValue(), 1)} signals<span class="mile" style="--p:${((S.keeper % KEEPER.jump) / KEEPER.jump).toFixed(2)}"><i></i><em>x${KEEPER.mult} at ${next}</em></span><span class="c">${G.fmt(c)} <small>+${n}</small></span></button>`; };
  const skillsHtml = () => '<div class="grid">' + SKILLS.map((k) => { const l = G.skillLevel(k), c = G.skillCost(k), shut = G.S.keeper < k.at;
    return `<button class="card skill ${shut ? 'none' : G.S.signals < c ? 'no' : ''}" style="--r:${k.color}" data-skill="${k.id}" ${shut ? 'disabled' : ''}><b>${ico(k)}${k.n}${l ? ' · ' + l : ''}</b>${k.d(num1(G.skillPower(k)))}<span class="c">${shut ? `Keeper level ${k.at}` : `${G.fmt(c)} <small>${l ? 'next: ' + num1(G.skillPower(k, l + 1)) : 'unlock'}</small>`}</span></button>`; }).join('') + '</div>';
  const setsHtml = () => '<div class="sets">' + SETS.map((q) => { const n = G.setCount(q), [k, v] = n >= 4 || n < 2 ? q[n >= 4 ? 'four' : 'two'] : q.four; return `<span class="${n === 4 ? 'done' : n > 1 ? 'half' : ''}"><b>${q.n} ${n}/4</b>${n === 4 ? STAT[k](v) : n > 1 ? `${STAT[q.two[0]](q.two[1])}, with 4: +${v} %` : `with 2: ${STAT[k](v)}`}</span>`; }).join('') + '</div>';
  function tabHtml() {
    const S = G.S;
    if (tab === 'shop') return amounts() + '<div class="shoplist">' + shopHtml() + '</div>';
    if (tab === 'up') {
      const av = UPGRADES.filter(offered).sort((a, b) => a.cost - b.cost);
      return amounts() + keeperHtml() + '<h4>Abilities</h4>' + skillsHtml() + `<h4>${G.room < 2 ? 'Anywhere' : ROOMS[G.room].n}</h4>` + (av.length ? '<div class="grid">' + av.map((u) => `<button class="card up ${S.signals < u.cost ? 'no' : ''}" data-up="${u.id}"><b>${u.n}</b>${u.d}<span class="c">${G.fmt(u.cost)}</span></button>`).join('') + '</div>' : '<p class="dim">Nothing right now. Every room has its own.</p>');
    }
    if (tab === 'obj') return `<p>Found <b>${OBJECTS.filter((r) => G.level(r)).length} / ${OBJECTS.length}</b> · Incense <b>${S.bytes}</b> · Altar <b>${S.altar.length} / ${G.altarSlots()}</b>${G.nextSlotAt() ? ` (next place at ${G.nextSlotAt()} objects)` : ''}</p><p class="dim">Incense raises the level. A double gives a star: stronger, and ${OBJ.perStar} more levels. On the altar a bonus counts ${num1(G.altarBoost())} times.</p>${twinsHtml()}<h4>Sets</h4>${setsHtml()}<h4>Collection</h4><div class="grid">` +
      OBJECTS.map((r) => { const l = G.level(r), col = RARITY[r.r].color; if (!l) return `<div class="card none" style="--r:${col}"><b>???</b>${RARITY[r.r].label} · ${bonusText(r)}</div>`; const lv = G.objLevel(r), top = lv >= G.objCap(r), c = G.levelCost(r);
        return `<div class="card obj" style="--r:${col}"><button data-obj="${r.file}"><b>${esc(r.name)}</b><span class="stars">${stars(l)}</span>${G.onAltar(r.file) ? '<span class="onAltar">on the altar</span>' : ''}<span>${shownBonus(r)}</span></button><button class="pill ${!top && S.bytes >= c ? 'gold' : ''}" data-olv="${r.file}" ${top || S.bytes < c ? 'disabled' : ''}>Lv ${lv}${top ? (l < MAX_LEVEL ? ' · needs a star' : ' · max') : ` → ${lv + 1} · ${c} incense`}</button></div>`; }).join('') + '</div>';
    if (tab === 'relics') {
      const g = G.relicGain(), dc = G.discoverCost(), free = G.relicsFree(), mine = ARTIFACTS.filter((a) => G.art(a.id));
      return `<p class="lead">Relics: <b>${G.fmt(free)}</b></p>
        <div class="reboot"><div><b>Baba: +${G.fmt(g)} relics</b><br>Baba on the altar, at the far end of the church, reboots everything. The higher the frequency, the more relics. You are at <b>${G.freq()}</b>, your best is ${S.best}.<br>Signals, keeper level, machines and upgrades start again. Rooms, objects and artifacts stay.<br>Next relic at ${G.fmt(G.nextRelicAt())} signals.</div><button class="pill ${g < 1 ? '' : 'gold'}" id="toHandBtn">Go to Baba</button></div>
        <div class="reboot find"><div><b>Artifacts ${mine.length} / ${ARTIFACTS.length}</b><br>${dc === undefined ? 'You found them all.' : 'Relics bring you a random new one.'} Trials against the keepers bring relics too. Every level of any artifact also gives +${Math.round(ART.all * 100)} % on everything, now +${Math.round(ART.all * 100 * G.artLevels())} %.</div>${dc === undefined ? '' : `<button class="pill ${free >= dc ? 'gold' : ''}" id="discoverBtn" ${free < dc ? 'disabled' : ''}>Discover · ${dc} ${dc === 1 ? 'relic' : 'relics'}</button>`}</div>
        <div class="grid">` + mine.map((a) => { const l = G.art(a.id), full = G.artFull(a), c = G.artCost(a); return `<button class="card perk ${full ? 'full' : free < c ? 'no' : ''}" data-art="${a.id}" ${full ? 'disabled' : ''}><b>${a.n} · ${l}${a.max ? '/' + a.max : ''}</b>${a.d(G.artFx(a.id))}${full ? '' : `<em>next: ${a.d(G.artFx(a.id, l + 1))}</em>`}<span class="c">${full ? 'complete' : G.fmt(c) + (c === 1 ? ' relic' : ' relics')}</span></button>`; }).join('') + '</div>';
    }
    if (tab === 'vows') {
      const [i, r] = G.vowPrize(), list = G.vows();
      return `<p class="lead">Three vows for today</p><p>Each brings ${plural(r, 'relic')} and ${i} incense. Keep all three and everything gets ${VOWS.perDay} % stronger forever${S.vowDays ? `, now +${S.vowDays * VOWS.perDay} %` : ''}. New ones come at midnight.</p>` + list.map(({ vow, have, done }) => `<div class="vow ${done ? 'done' : ''}" style="--p:${(have / vow.n).toFixed(3)}"><b>${vow.t}</b><i></i><span>${done ? 'kept' : G.fmt(have) + ' / ' + vow.n}</span>${done ? '' : `<button class="pill ${have >= vow.n ? 'gold' : ''}" data-vow="${vow.id}" ${have >= vow.n ? '' : 'disabled'}>Collect</button>`}</div>`).join('');
    }
    if (tab === 'ach') return `<p>${S.ach.length} / ${ACH.length} trophies, each gives +1 % on everything.</p><div class="grid">` + [...ACH].sort((a, b) => S.ach.includes(b.id) - S.ach.includes(a.id)).map((a) => `<div class="card cup ${S.ach.includes(a.id) ? '' : 'none'}"><i>${a.e}</i><b>${a.n}</b>${a.d}</div>`).join('') + '</div>';
    const P = api.pilot;
    return `<h4>Autopilot</h4><p>Plays for you while the game is open: taps, buys, uses abilities and opens doors. It only spends signals. Touch the room and it waits.</p><div class="row left"><button class="pill ${P?.on ? 'gold' : ''}" id="oPilot">Autopilot: ${P?.on ? 'on' : 'off'}</button><button class="pill ${P?.reboots ? 'gold' : ''}" id="oPilotR">Reboots and relics too: ${P?.reboots ? 'on' : 'off'}</button></div><h4>Sound and saves</h4><div class="row left"><button class="pill" id="oSound">Sound: ${S.sound ? 'on' : 'off'}</button><button class="pill" id="oMusic">Ambient: ${S.music ? 'on' : 'off'}</button><button class="pill" id="oSave">Save now</button><button class="pill warn" id="oWipe">Reset game</button></div><p>Back up your game as text or load it:</p><textarea id="saveTxt" spellcheck="false" aria-label="Save game as text"></textarea><div class="row left"><button class="pill" id="oExp">Export</button><button class="pill" id="oImp">Import</button></div><p class="dim">Big points: ${S.clicks} · Gifts from the hand: ${S.ghosts} · Small packages: ${S.packages} · Reboots: ${S.reboots} · Trials won: ${S.seals}</p>`;
  }
  const TITLE = { shop: 'Machines', up: 'Upgrades', relics: 'Relics', obj: 'Objects', vows: 'Vows', ach: 'Trophies', opt: 'Options' };
  const menuHtml = () => `<h4>${TITLE[tab]}</h4>` + tabHtml();
  function renderTab() {
    document.querySelectorAll('#tabs button').forEach((b) => { const look = 'menu' + ROOMS[G.room].look, small = innerWidth <= 900 ? 27 : G.room > 1 && innerWidth < 1560 ? 25 : 31; if (b.dataset.look !== look) { b.dataset.look = look; b.dataset.name ||= b.firstChild.textContent; setLetters(b.firstChild, b.dataset.name, look, { max: small < 26 ? 112 : 150, maxH: small, tall: 0.2, margin: 0 }); }
      b.classList.toggle('sel', b.dataset.t === tab); b.setAttribute('aria-expanded', b.dataset.t === tab); });
    document.body.classList.toggle('drawer', !!tab); show('tabbody', !!tab);
    if (!tab) { drawn.delete($('tabbody')); return; }
    const body = $('tabbody'), y = body.scrollTop; body.dataset.t = tab; if (!setHtml(body, menuHtml())) return;
    body.querySelectorAll('h4').forEach((h, i) => setLetters(h, h.textContent, 'menu' + ROOMS[G.room].look, { max: 290, maxH: i ? 32 : 42, tall: 0.2, margin: 90 }));
    body.scrollTop = y;                          // erst jetzt, die Überschriften sind als Bild höher als als Text. Sonst springt die Liste nach oben
    bind('toHandBtn', () => { setTab(null); H.toHand(); }); bind('discoverBtn', () => { const a = G.discover(); if (!a) return; snd('reveal', 1); renderAll(); modal(`<h3>New artifact!</h3><p class="big">${a.n}</p><p>${a.d(G.artFx(a.id))}</p><p>It stays with you through every reboot. Relics make it stronger.</p>`, [['Great', null, 'gold']]); });
    bind('oPilot', () => { api.pilot.set(!api.pilot.on); if (api.pilot.on) setTab(null); else renderTab(); });
    bind('oPilotR', () => { api.pilot.setReboots(!api.pilot.reboots); renderTab(); });
    bind('oSound', () => { G.S.sound = !G.S.sound; G.save(); renderTab(); refreshSound(); snd('buy'); });
    bind('oMusic', () => { G.S.music = !G.S.music; G.save(); renderTab(); refreshSound(); });
    bind('oSave', () => { G.save(); toast('Saved'); });
    bind('oWipe', () => modal('<h3>Reset the game?</h3><p>Signals, machines, rooms and relics are gone afterwards. Your 24 objects stay.</p>', [['Cancel'], ['Reset', () => { G.wipe(); H.goRoom(0); tab = null; renderAll(true); }, 'warn']]));
    bind('oExp', () => { $('saveTxt').value = G.exportSave(); $('saveTxt').select(); });
    bind('oImp', () => { if (G.importSave($('saveTxt').value)) { H.collection(); H.reset(); tab = null; renderAll(true); toast('Game loaded'); } else toast('This does not look like a saved game.'); });
  }
  const setTab = (t) => { tab = t; renderTab(); $('tabbody').scrollTop = 0; };
  G.on('reboot', (path, g) => {
    tab = null; renderTab(); H.rite(path, g, () => { if (api.pilot?.on) return; tab = 'relics'; renderAll(); toast(`${path === 'seal' ? 'Sealed' : 'Ignited'}. You have ${plural(g, 'relic')} more. Discover an artifact.`); });
  });
  /* ---------- Das große Tor: Ziel des Spiels ---------- */
  function askLeave() {
    const ok = G.canLeave(), S = G.S; snd('door');
    modal(`<div class="frame3d" data-emblem="gate" data-v="${JSON.stringify(G.goals().map(([, a, b]) => a / b))}">${gateSvg(ok ? 1 : G.progress() * 0.75)}</div><h3>The gate</h3><p class="speech">${ok ? '“You may go. Nobody ever asked.”' : '“Not yet. The church still needs its keeper.”'}</p><p>${S.left ? `You have been outside ${S.left === 1 ? 'once' : S.left + ' times'}. Everything counts x${G.fmt(G.pilgrimGift())} since then.` : ok ? 'Everything is done. The way out is open.' : 'The way out. Three things still hold it shut:'}</p>${medals()}`,
      ok ? [['Leave the church', () => { if (G.leaveChurch()) H.leave(); }, 'gold'], ['Stay']] : [['Back to work', null, 'gold']], 'gatebox');
  }
  /** Die Hand auf dem Altar: sagt, wie weit man ist */
  const HAND = [[0.05, 'Baba sleeps', 'Eleven faces, all eyes closed. One of them is smiling.'], [0.25, 'Baba dreams', '“I felt a door open. Was that you?”'], [0.5, 'Baba listens', '“You are late. Everybody is. Sit down.”'], [0.75, 'Baba wakes', '“I can see your face now. You look like the last one.”'], [0.999, 'Baba watches', '“Almost. Do not look away from me.”'], [2, 'Baba is open', '“The gate behind you is not locked. It never was.”']];
  function askHand() {
    const p = G.progress(), [, name, line] = HAND.find(([x]) => p < x), g = G.relicGain(); snd('hand');
    if (g < 1) { modal(`<div class="frame3d" data-emblem="hand" data-v="${p.toFixed(2)}">${handSvg(p)}</div><h3>${name}</h3><p class="speech">${line}</p><p>It is <b>${Math.floor(p * 100)} %</b> awake. Gather <b>${G.fmt(G.nextRelicAt())} signals</b> in one run, then it can reboot the church and give you the first relic.</p>${medals()}`, [['Close', null, 'gold']], 'handbox'); return; }
    modal(`<div class="frame3d" data-emblem="hand" data-v="1">${handSvg(1)}</div><h3>Reboot</h3><p class="speech">“Give me everything. I will give it back, only stronger.”</p><p class="gabe"><b>+${plural(g, 'relic')}</b></p><div class="tausch"><p style="--q:#ff9a8a"><b>It takes</b>Signals, keeper level, machines, upgrades</p><p style="--q:#b8f08a"><b>You keep</b>Rooms, objects, artifacts, seals</p></div>`,
      [['<svg viewBox="0 0 24 24"><path d="M5 11h14v10H5zM8 11V7a4 4 0 018 0v4M12 15v3"/></svg>Seal<small>+5 % on everything, more while away</small>', () => G.reboot('seal'), 'wahl seal'], ['<svg viewBox="0 0 24 24"><path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 3-7 1 2 2 2 2 4 2-3 1-6 2-10z"/></svg>Ignite<small>+10 % tap strength, more gifts</small>', () => G.reboot('ignite'), 'wahl ignite'], ['Not yet']], 'handbox');
  }
  /** Draußen: letzte Seite mit dem, was man geschafft hat. done = zurück in die Kirche */
  function theEnd(done) {
    const S = G.S; modal(`<h3>Outside</h3><p class="big">You left the church</p><p>${S.clicks.toLocaleString('en')} big points, ${S.seals} trials, ${plural(S.reboots, 'reboot')}, ${G.fmt(S.allTime)} signals. All 24 objects stay in the crypt, where they belong.</p><p>${S.left > 1 ? `Pilgrimage ${S.left} is done.` : 'The story ends here. The game does not.'} From now on everything counts x${G.fmt(G.pilgrimGift())}. The gate closes behind you and waits for the next pilgrimage: ${GOAL.trials + GOAL.more * S.left} trials and ${GOAL.clean * S.left} clean wins, each one counting double again.</p>`, [['Go back inside', done, 'gold']]);
  }
  G.on('bought', (i, form) => { stage.fed(i, form); if (form > 1) { snd('evolve', form); toast(`${MACHINES[i].n} evolves: ${FORMS[form - 1]}`); } });
  // Trophäen erscheinen nacheinander als goldene Plakette oben rechts. Kommen viele auf einmal, geht es schneller
  const cups = []; let cupOn = false;
  function nextCup() {
    const a = cups.shift(), e = $('cup'); if (!a) { cupOn = false; return; }
    cupOn = true; e.querySelector('i').textContent = a.e; e.querySelector('b').textContent = a.n; e.querySelector('span').textContent = a.d + ' · +1 % on everything';
    e.setAttribute('aria-hidden', 'false'); e.classList.add('on'); snd('trophy'); setTimeout(() => { e.classList.remove('on'); e.setAttribute('aria-hidden', 'true'); setTimeout(nextCup, 420); }, cups.length > 1 ? 1700 : 4200);
  }
  G.on('achievement', (a) => { cups.push(a); if (!cupOn) nextCup(); });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (!d.buy && !d.up && !d.art && !d.cast && !d.keeper && !d.skill && !d.olv) snd('ui', d.room || b.classList.contains('gold') || b.classList.contains('fader') ? 2 : d.t || d.tw ? 1 : 0);      // jeder Knopf klingt, Käufe haben eigene Klänge
    if (e.detail && (d.buy || d.up || d.room || d.art || d.cast || d.keeper || d.skill || d.olv || d.n || d.t)) b.blur();           // Leertaste soll danach wieder das Ziel treffen
    if (d.buy && G.buy(+d.buy, buyN || G.buyMost(+d.buy))) { snd('buy'); sync(); renderShop(); renderTop(); renderRooms(); }
    else if (d.buy) snd('no');
    if (d.up && G.buyUpgrade(d.up)) { snd('buy'); renderTab(); renderShop(); renderTop(); }
    if (d.keeper) { if (G.keeperUp(buyN || G.keeperMost())) { snd('buy'); renderTab(); renderTop(); renderAbilities(); } else snd('no'); }
    if (d.skill) { if (G.skillUp(d.skill)) { snd('bless'); renderTab(); renderTop(); renderAbilities(); } else snd('no'); }
    if (d.art) { if (G.artUp(d.art)) { snd('bless'); renderTab(); renderShop(); renderTop(); } else snd('no'); }
    if (d.vow) { const r = G.keepVow(d.vow); if (r) { snd(r.all ? 'reveal' : 'bless', 1); toast(r.all ? `All vows kept. Everything +${VOWS.perDay} % forever.` : 'Vow kept.'); renderAll(); } }
    if (d.olv) { if (G.levelUp(OBJECTS.find((r) => r.file === d.olv))) { snd('buy'); renderTab(); renderTop(); } else snd('no'); }
    if (d.n) { buyN = +d.n; renderShop(); renderTab(); }
    if (d.room) { const r = +d.room; if (r < G.openRooms()) { if (tab) setTab(null); H.goRoom(r); } else if (r <= G.S.rooms) askRoom(r); }
    if (d.tw) twinAction(...d.tw.split(':'));
    if (d.t) setTab(tab === d.t ? null : d.t);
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
  bind('testPrestige', () => { const g = G.relicGain(), back = () => toast('That was only a look. Nothing changed.'); modal(`<h3>Test</h3><p>Watch the animations without losing anything, or really reboot, even without enough signals.</p>`, [['Watch Seal', () => H.rite('seal', 14, back)], ['Watch Ignite', () => H.rite('ignite', 14, back)], ['Watch the ending', () => H.leave()], [`Really reboot: +${plural(Math.max(1, g), 'relic')}`, () => G.reboot('seal', true), 'warn'], ['Cancel']]); });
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
    setHtml($('minor'), `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 8-7 12L5 10z" fill="#ffcf5a"/><path d="M12 2l7 8H5z" fill="#fff2b8"/></svg>Relics <b>${G.fmt(G.relicsFree())}</b></span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 5 6 7 6 13a6 6 0 01-12 0c0-4 4-6 6-13z" fill="#c88aff"/><path d="M12 11c.6 2.600 2.600 3.500 2.600 6a2.600 2.600 0 01-5.200 0c0-2 1.900-3 2.600-6z" fill="#fff"/></svg>Incense <b>${G.fmt(G.S.bytes)}</b></span>`);
    const now = Date.now(); setHtml($('buffs'), G.buffs.filter((b) => !b.id.startsWith('skill-')).map((b) => `<div class="buff">${b.n} · ${Math.max(1, Math.ceil((b.until - now) / 1000))} s</div>`).join(''));
    const ch = G.chapter();
    if (ch !== chapter) {
      if (chapter >= 0 && ch > chapter) modal(`<h3>Chapter ${CHAPTERS[ch].n}</h3><p class="big">${CHAPTERS[ch].s}</p><p>The signal changes its colour.</p>`, [['Continue']]);
      chapter = ch; stage.setChapter(ch); document.body.style.setProperty('--glow', CHAPTERS[ch].color);
    }
    const n = UPGRADES.filter((u) => offered(u) && G.S.signals >= u.cost).length + SKILLS.filter((k) => !G.skillLevel(k) && G.S.keeper >= k.at && G.S.signals >= G.skillCost(k)).length; $('upBadge').textContent = n || ''; $('objBadge').textContent = G.S.doubles.length || Object.keys(TWINS.need).some((k) => G.S.twins[k] >= TWINS.need[k] && G.missing(k).length) ? '!' : '';
    $('vowBadge').textContent = G.vows().filter((v) => !v.done && v.have >= v.vow.n).length || '';
    $('relBadge').textContent = G.relicGain() >= Math.max(3, G.S.firmware * 0.3) || G.relicsFree() >= (G.discoverCost() ?? Infinity) ? '!' : '';
  }
  // Raumname als Schriftzug: über der Maschinenliste und oben in der Mitte
  let named = -1;
  function renderName() { if (named === G.room) return; named = G.room; document.body.dataset.ort = ROOMS[named].look; const n = ROOMS[named].n; setLetters($('shopTitle'), n, 'room' + named, { max: 270, maxH: 46, tall: 0.1 }); setLetters($('roomTitle'), n, 'room' + named, innerWidth > 900 ? { max: 430, maxH: 70, tall: 0.1 } : { max: 310, maxH: 50, tall: 0.1 }); }
  function renderAll(quiet) { renderName(); sync(quiet); setRoom(G.room); H.altar(G.S.altar || []); document.body.style.setProperty('--room', ROOMS[G.room].color); renderTop(); renderRooms(); renderMeter(); renderShop(); renderTab(); renderAbilities(); renderViewer(); }
  // Nahaufnahme in der Krypta: Bonus und Aufwerten
  function renderViewer() {
    if (!viewing) return;
    const r = OBJECTS.find((o) => o.file === viewing.file), l = G.level(r), c = G.levelCost(r), lv = G.objLevel(r);
    const on = G.onAltar(r.file), q = SETS.find((s) => s.files.includes(r.file));
    if (setHtml($('vBonus'), `<b>${stars(l)} · Level ${lv} / ${G.objCap(r)}</b><br>${shownBonus(r)}<br><small>Set: ${q.n} ${G.setCount(q)}/4</small><br><button class="pill ${on ? '' : 'gold'}" id="vAltar">${on ? 'Take off the altar' : 'Put on the altar'}</button>${lv < G.objCap(r) ? ` <button class="pill" id="vUp" ${G.S.bytes < c ? 'disabled' : ''}>Level up · ${c} incense</button>` : ''}`)) { bind('vAltar', () => { G.toggleAltar(r.file); snd(G.onAltar(r.file) ? 'bless' : 'drop'); renderAll(); }); bind('vUp', () => { if (G.levelUp(r)) { snd('buy'); renderAll(); } }); }
  }

  /* ---------- Start ---------- */
  const away = G.load(); G.checkProgress(); H.collection(); renderAll(true);
  if (G.S.clicks === 0) modal('<h3>The package hums</h3><p>Twelve years after the accident at Morningstar-4 you return to the old church as its last keeper. Behind its doors something still sends signals.</p><p>The first keeper lets you into the Ossuary for free. Go in and tap the points that appear before their ring runs out, only that sends signals. Every fifth point is a big one. Hits in a row build a combo, tapping beside a point breaks it down, and golden points count 5 times. Spend them on machines and on yourself, the keeper, and unlock abilities. Bring enough signals to the keepers in the church and they unlock the other doors. And once a day the package in the church opens and gives you an object with a permanent bonus.</p>', [['Start', null, 'gold']]);
  else if (away) modal(`<h3>While you were away</h3><p>The machines kept sending for ${Math.floor(away.away / 60)} minutes.</p><p class="big">+${G.fmt(away.g)} signals</p>`, [['Continue']]);
  if (G.converted && G.S.clicks) modal(`<h3>New rules</h3><p>The values work differently now. Your rooms, machines and objects are still here, objects kept their strength.</p><p>All your <b>${G.fmt(G.converted.relics)} relics</b> are back in your hands. Use them to discover artifacts, they stay through every reboot.</p><p>New under Upgrades: your own keeper level and four abilities.</p>`, [['Continue', null, 'gold']]);
  if (G.S.clicks) askDouble();
  addEventListener('pagehide', G.save); document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); }); setInterval(G.save, 15e3);

  let uiT = 0, slow = 0, last = Date.now();
  return Object.assign(api, {
    askLeave, askHand, theEnd,
    say: (text) => { const p = H.center(); float(text, p.x, p.y - 60, 'gold'); },
    tapped, pointRules: () => (queue.length || tab ? null : G.pointRules()), askDouble, openDrop, takeHand, renderAll, modalOpen: () => queue.length > 0,
    door: () => snd('door'),
    view(item) { viewing = item; if (item) { drawn.delete($('vBonus')); renderViewer(); } },
    closeMenu() { if (tab) setTab(null); },
    /** läuft in jedem Bild; playing = man kann gerade klicken */
    frame(dt, playing) {
      const now = Date.now(), real = Math.max(0, (now - last) / 1000); last = now;                     // echte Zeit, denn im Hintergrund stehen die Bilder still
      if (real > 60) { G.tick(0); G.gain(G.rawSps() * Math.min(real, 8 * 3600) * Math.min(1, G.offlineRate())); } else G.tick(real);
      if (playing && G.room !== CRYPT && !queue.length && !G.visiting() && !G.fight) {
        if ((nextPkg -= dt) < 0) { if (!stage.dropOut) { stage.drop(); snd('drop'); } nextPkg = (55 + Math.random() * 50) / G.packageRate(); }
        if ((nextGhost -= dt) < 0) { stage.showHand(); snd('hand'); toast('A hand is offering you something.'); nextGhost = (50 + Math.random() * 60) / G.eventRate(); }
        if ((nextEvt -= dt) < 0) { chaos(); nextEvt = 110 + Math.random() * 90; }
      }
      if ((uiT += dt) < 0.1) return;
      uiT = 0; renderTop(); renderMeter(); renderCombo(); renderAbilities(); renderFight(); renderTrial();
      if (++slow % 5 === 0) { G.checkProgress(); renderRooms(); renderGate(); renderShop(); if (tab === 'up' || tab === 'relics' || tab === 'vows') renderTab(); }
    },
  });
}
