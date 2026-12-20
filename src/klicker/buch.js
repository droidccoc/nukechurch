// Das Buch am Pult ganz hinten in der Krypta: Die Kamera beugt sich darüber (main.js), dann liegen die Seiten hier als HTML auf dem Papier.
// Geblättert wird mit Wischen, mit den Seitenecken oder den Pfeiltasten. Den Inhalt der Seiten liefert ui.js.
const $ = (id) => document.getElementById(id);
/** pages(rows) -> Liste von Seiten { mark, html }, rows = so viele Objekte passen auf eine Seite. marks = Lesezeichen [Kennung, Name, Farbe]. picture(datei) -> Bild eines Objekts. onClose = Buch ist zu */
export function buildBook({ pages, marks, picture, onClose, sound }) {
  const root = $('book'), left = root.querySelector('.leaf.l'), right = root.querySelector('.leaf.r'), flip = root.querySelector('.flip'); let open = false, at = 0, list = [], down = null, turning = 0;
  const spread = () => innerWidth > 720, size = () => (spread() ? 2 : 1), rows = () => Math.max(2, Math.floor((root.querySelector('.paper').clientHeight - 96) / 148));
  const fill = (e, n) => { const html = list[n] === undefined ? '' : `<div class="inhalt">${list[n].html}</div><small>${n + 1}</small>`; if (e.dataset.html !== html) { e.dataset.html = html; e.innerHTML = html; paint(e); } };
  // Bilder der Objekte: schon gezeichnete sofort, die anderen, sobald ihr Modell da ist
  const done = new Map(), put = (e, url) => { if (url) e.style.backgroundImage = `url(${url}), radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--r) 55%, #fff), color-mix(in srgb, var(--r) 45%, #2a2048) 78%)`; };
  const paint = (e) => e.querySelectorAll('[data-pic]').forEach((i) => { const f = i.dataset.pic; if (done.has(f)) put(i, done.get(f)); else picture(f).then((url) => { if (url) done.set(f, url); root.querySelectorAll(`[data-pic="${f}"]`).forEach((x) => put(x, url)); }); });
  const bar = document.createElement('nav'); bar.className = 'marks'; bar.innerHTML = marks.map(([k, n, col, sign]) => `<button data-mark="${k}" style="--r:${col}" aria-label="${n}"><b aria-hidden="true">${sign}</b><span>${n}</span></button>`).join(''); root.querySelector('.paper').append(bar);
  bar.onclick = (ev) => { const k = ev.target.closest('button')?.dataset.mark, to = list.findIndex((p) => p.mark === k); if (to < 0 || turning) return; const page = to - (to % size()); if (page !== at) turn(Math.sign(page - at), page); };
  function draw() {
    list = pages(rows()); at = Math.max(0, Math.min(at, list.length - 1)); at -= at % size(); root.classList.toggle('spread', spread());
    if (spread()) { fill(left, at); fill(right, at + 1); } else { fill(right, at); fill(left, -1); }
    $('bookPrev').disabled = at <= 0; $('bookNext').disabled = at + size() >= list.length; bar.querySelectorAll('button').forEach((e) => e.classList.toggle('on', e.dataset.mark === list[at]?.mark || (spread() && e.dataset.mark === list[at + 1]?.mark)));
  }
  function turn(d, page) {
    const to = page ?? at + d * size(); if (!open || turning || to < 0 || to >= list.length) return; sound();
    // Das alte Blatt liegt als Kopie obenauf und klappt um den Falz, darunter steht schon die neue Seite. Zurück läuft es umgekehrt
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, old = (d > 0 ? right : spread() ? left : right).innerHTML; at = to; draw(); if (still) return;
    const fresh = right.innerHTML; flip.className = 'flip ' + (d > 0 ? 'vor' : spread() ? 'links' : 'zurueck'); flip.innerHTML = d < 0 && !spread() ? fresh : old; paint(flip); turning = setTimeout(() => { turning = 0; flip.className = 'flip'; flip.innerHTML = ''; }, 520);
  }
  $('bookNext').onclick = () => turn(1); $('bookPrev').onclick = () => turn(-1);
  root.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY }; });
  root.addEventListener('pointerup', (ev) => { if (!down) return; const dx = ev.clientX - down.x, dy = ev.clientY - down.y; down = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx < 0 ? 1 : -1); });
  addEventListener('keydown', (ev) => { if (!open || !$('modal').classList.contains('hidden')) return; if (ev.key === 'ArrowRight') turn(1); else if (ev.key === 'ArrowLeft') turn(-1); else if (ev.key === 'Escape') api.close(); });
  addEventListener('resize', () => { if (open) draw(); });
  const api = {
    get open() { return open; }, refresh() { if (open) draw(); },
    show() { open = true; at = 0; root.classList.add('on'); draw(); },
    close() { if (!open) return; open = false; root.classList.remove('on'); onClose(); },
  };
  $('bookClose').onclick = () => api.close(); return api;
}
