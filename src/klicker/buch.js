// Das Buch auf dem Pult ganz hinten in der Krypta. Es gibt nur dieses eine: Die Seiten sind HTML, liegen aber in jedem Bild perspektivisch genau auf dem 3D-Buch (place, aufgerufen aus main.js).
// Beide Seiten sind immer da. Am Computer liest man links und rechts, am Handy schaut die Kamera nur auf die rechte, links landen die umgeblätterten Blätter.
// Geblättert wird mit dem Finger (das Blatt folgt ihm), mit den Seitenecken, den Lesezeichen oder den Pfeiltasten. Den Inhalt der Seiten liefert ui.js.
const $ = (id) => document.getElementById(id);
/** Rechnet ein Rechteck w x h auf vier Bildpunkte um (oben links, oben rechts, unten rechts, unten links), als CSS-matrix3d */
export function quadMatrix(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det;
  return [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
}
/** pages(rows) -> Liste von Seiten { mark, html }, rows = so viele Objekte passen auf eine Seite. marks = Lesezeichen [Kennung, Name, Farbe]. picture(datei) -> Bild eines Objekts. onClose = Buch ist zu */
export function buildBook({ pages, marks, picture, onClose, sound }) {
  const root = $('book'), paper = root.querySelector('.paper'), left = root.querySelector('.leaf.l'), right = root.querySelector('.leaf.r'), flip = root.querySelector('.flip'), front = flip.querySelector('.front'), back = flip.querySelector('.back');
  let open = false, live = false, two = false, at = 0, rows = 3, list = [], down = null, sheet = null, size = '';
  const step = () => (two ? 2 : 1);
  const fill = (e, n) => { const html = !list[n] ? '' : `<div class="inhalt">${list[n].html}</div><small>${n + 1} / ${list.length}</small>`; if (e.dataset.html !== html) { e.dataset.html = html; e.innerHTML = html; paint(e); } };
  // Bilder der Objekte: schon gezeichnete sofort, die anderen, sobald ihr Modell da ist
  const done = new Map(), put = (e, url) => { if (url) e.style.backgroundImage = `url(${url}), radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--r) 55%, #fff), color-mix(in srgb, var(--r) 45%, #2a2048) 78%)`; };
  const paint = (e) => e.querySelectorAll('[data-pic]').forEach((i) => { const f = i.dataset.pic; if (done.has(f)) put(i, done.get(f)); else picture(f).then((url) => { if (url) done.set(f, url); root.querySelectorAll(`[data-pic="${f}"]`).forEach((x) => put(x, url)); }); });
  const bar = document.createElement('nav'); bar.className = 'marks'; bar.innerHTML = marks.map(([k, n, col, sign]) => `<button data-mark="${k}" style="--r:${col}" aria-label="${n}"><b aria-hidden="true">${sign}</b><span>${n}</span></button>`).join(''); paper.append(bar);
  bar.onclick = (ev) => { const k = ev.target.closest('button')?.dataset.mark, to = list.findIndex((p) => p.mark === k); if (to >= 0) turnTo(to - (to % step())); };
  /** Größte Zahl von Karten je Seite, bei der nichts übersteht. Gemessen auf einem unsichtbaren Blatt */
  function measure() {
    const probe = right.cloneNode(false); probe.style.cssText = `position:absolute;visibility:hidden;left:50%;width:50%;height:100%`; paper.append(probe);
    for (rows = 6; rows > 1; rows--) if (pages(rows).filter((p) => p.html.includes('class="card')).every((p) => { probe.innerHTML = `<div class="inhalt">${p.html}</div>`; const i = probe.firstChild; return i.scrollHeight <= i.clientHeight + 1; })) break;
    probe.remove();
  }
  function draw() {
    if (sheet) return; list = pages(rows); at = Math.max(0, Math.min(at, list.length - 1)); at -= at % step();
    fill(right, two ? at + 1 : at); fill(left, two ? at : -1);
    $('bookPrev').disabled = at <= 0; $('bookNext').disabled = at + step() >= list.length;
    bar.querySelectorAll('button').forEach((e) => e.classList.toggle('on', e.dataset.mark === list[at]?.mark || (two && e.dataset.mark === list[at + 1]?.mark)));
  }
  // Ein Blatt hebt sich ab: vorn steht die alte Seite, auf der Rückseite die nächste, darunter liegt schon die übernächste. p = 0 liegt rechts, 1 liegt links
  const pose = (p) => { sheet.p = p; flip.style.transform = `rotateY(${(-180 * p).toFixed(2)}deg)`; flip.style.setProperty('--s', Math.sin(p * Math.PI).toFixed(3)); };
  function lift(to) {
    if (!open || sheet || to === at || to < 0 || to >= list.length) return false; const d = to > at ? 1 : -1; sheet = { d, to, p: 0 };
    if (two) { fill(front, d > 0 ? at + 1 : to + 1); fill(back, d > 0 ? to : at); if (d > 0) fill(right, to + 1); else fill(left, to); } else { fill(front, d > 0 ? at : to); fill(back, -1); if (d > 0) fill(right, to); }
    flip.style.transition = 'none'; flip.classList.add('on'); pose(d > 0 ? 0 : 1); return true;
  }
  /** Blatt fallen lassen: over = umgeblättert, sonst fällt es zurück */
  function drop(over) {
    const s = sheet, end = (s.d > 0) === over ? 1 : 0, ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160 + 440 * Math.abs(end - s.p); s.falling = true; if (over) sound();
    flip.getBoundingClientRect(); flip.style.transition = `transform ${ms}ms cubic-bezier(.35,.1,.3,1)`; pose(end);
    setTimeout(() => { if (over) at = s.to; sheet = null; draw(); flip.classList.remove('on'); }, ms + 20);
  }
  const turnTo = (to) => { if (lift(to)) drop(true); }, turn = (d) => turnTo(at + d * step());
  $('bookNext').onclick = () => turn(1); $('bookPrev').onclick = () => turn(-1);
  paper.addEventListener('pointerdown', (ev) => { if (open && !sheet && ev.isPrimary) down = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp, id: ev.pointerId }; });
  paper.addEventListener('pointermove', (ev) => {
    if (!down || ev.pointerId !== down.id) return; const dx = ev.clientX - down.x, w = right.getBoundingClientRect().width;
    if (!down.drag) { if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(ev.clientY - down.y) * 1.2) return; if (!lift(at + (dx < 0 ? 1 : -1) * step())) { down = null; return; } down.drag = true; paper.setPointerCapture(down.id); }
    const q = Math.max(0, Math.min(1, (-dx * sheet.d) / (w * 0.9))); pose(sheet.d > 0 ? q : 1 - q);
  });
  const release = (ev) => { if (!down || ev.pointerId !== down.id) return; const d = down, dx = ev.clientX - d.x; down = null; if (!d.drag) return; const q = sheet.d > 0 ? sheet.p : 1 - sheet.p; drop(ev.type === 'pointerup' && (q > 0.35 || (-dx * sheet.d > 30 && ev.timeStamp - d.t < 350))); paper.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => paper.removeEventListener('click', stop, true), 50); };
  const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };      // nach dem Ziehen keinen Knopf unter dem Finger auslösen
  paper.addEventListener('pointerup', release); paper.addEventListener('pointercancel', release);
  addEventListener('keydown', (ev) => { if (!open || !$('modal').classList.contains('hidden')) return; if (ev.key === 'ArrowRight') turn(1); else if (ev.key === 'ArrowLeft') turn(-1); else if (ev.key === 'Escape') api.close(); });
  const api = {
    get open() { return open; }, refresh() { if (live) draw(); },
    /** Legt die Seiten auf das 3D-Buch. w, h = Größe beider Seiten beim Lesen, quad = ihre vier Ecken im Bild, spread = man liest beide Seiten */
    place(w, h, quad, spread) {
      const key = [w | 0, h | 0, spread].join(); if (key !== size) { size = key; two = spread; root.classList.toggle('spread', two); paper.style.width = (w | 0) + 'px'; paper.style.height = (h | 0) + 'px'; measure(); draw(); }
      const flat = [[0, 0], [w, 0], [w, h], [0, h]].every(([x, y], i) => Math.hypot(quad[i][0] - quad[0][0] - x, quad[i][1] - quad[0][1] - y) < 1.5);      // steht die Kamera still darüber, reicht Verschieben, dann ist die Schrift schärfer
      paper.style.transform = flat ? `translate(${Math.round(quad[0][0])}px,${Math.round(quad[0][1])}px)` : `matrix3d(${quadMatrix(w | 0, h | 0, quad).map((x) => +x.toFixed(8)).join()})`;
      if (!live) { live = true; root.classList.add('live'); draw(); }
    },
    hide() { if (live) { live = false; root.classList.remove('live'); } },
    show() { open = true; root.classList.add('on'); draw(); },
    close() { if (!open) return; open = false; root.classList.remove('on'); onClose(); },
  };
  $('bookClose').onclick = () => api.close(); return api;
}
