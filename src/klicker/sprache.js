// Sprachen: Das Spiel ist auf Englisch geschrieben. Hier wird alles, was auf dem Bildschirm erscheint, in die gewählte Sprache übersetzt.
// Ein Beobachter schaut auf neue Texte in der Seite, große Schriftzüge fragen tr() selbst (schrift.js). Wörterbuch: sprache-texte.js
import { TEXTE } from './sprache-texte.js';

export const LANGS = { en: 'English', de: 'Deutsch', fr: 'Français' };
const KEY = 'sprache', web = typeof document !== 'undefined';
const pick = () => { try { const s = localStorage.getItem(KEY); if (LANGS[s]) return s; } catch {} const n = (web && navigator.language || 'en').slice(0, 2); return LANGS[n] ? n : 'en'; };
export const lang = pick();
/** Sprache wechseln. Die Seite lädt neu, der Spielstand bleibt */
export function setLang(l) { if (!LANGS[l] || l === lang) return; try { localStorage.setItem(KEY, l); } catch {} location.reload(); }

const exact = new Map(), rules = [], cache = new Map(), NUM = '[-+]?\\d[\\d.,]*(?:e\\d+)?[A-Za-z]{0,2}';
if (lang !== 'en') for (const row of TEXTE.trim().split('\n')) {
  const [en, de, fr] = row.split('|'), to = lang === 'de' ? de : fr; if (!/\{\d#?\}/.test(en)) { exact.set(en, to); continue; }
  const order = [], src = en.split(/(\{\d#?\})/).map((p) => { const m = p.match(/^\{(\d)(#?)\}$/); if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); order.push(m[1]); return m[2] ? `(${NUM})` : '(.+?)'; }).join('');
  rules.push({ re: new RegExp('^' + src + '$'), order, to, weight: en.replace(/\{\d#?\}/g, '').length });
}
rules.sort((a, b) => b.weight - a.weight);                        // die genauesten Muster zuerst
const plain = (s) => !/[A-Za-zÀ-ÿ]{2}/.test(s) || new RegExp('^' + NUM + '$').test(s);
export const fehlt = new Set(); if (web && import.meta.env?.DEV) window.__fehlt = fehlt;
const mine = new Set();                                            // unsere eigenen Übersetzungen, zum Beispiel in großen Schriftzügen
function find(s) {
  if (mine.has(s)) return s;
  if (exact.has(s)) return exact.get(s);
  for (const r of rules) { const m = s.match(r.re); if (m) return r.to.replace(/\{(\d)\}/g, (_, n) => tr(m[1 + r.order.indexOf(n)])); }
  if (s.includes(' · ')) return s.split(' · ').map(tr).join(' · ');
  fehlt.add(s); return s;
}
/** Übersetzt einen Text. Leerzeichen am Rand bleiben, Eigennamen und Zahlen auch */
export function tr(text) {
  if (lang === 'en' || !text) return text; const s = text.trim(); if (plain(s)) return text; let t = cache.get(s); if (t === undefined) { t = find(s); if (cache.size > 4000) cache.clear(); cache.set(s, t); if (t !== s && mine.size < 4000) mine.add(t); } return t === s ? text : text.replace(s, () => t);
}
const seen = new WeakMap();                                       // Textknoten -> unsere Übersetzung, damit sie nicht noch einmal übersetzt wird
function text(n) { if (seen.get(n) === n.data || n.parentElement?.closest('script,style,textarea,[data-lang]')) return; const t = tr(n.data); seen.set(n, t); if (t !== n.data) n.data = t; }
const told = new WeakMap();
function names(e) { for (const a of ['aria-label', 'title']) { const v = e.getAttribute(a); if (!v) continue; const old = told.get(e) || {}; if (old[a] === v) continue; const t = tr(v); told.set(e, { ...old, [a]: t }); if (t !== v) e.setAttribute(a, t); } }
function walk(n) { if (n.nodeType === 3) { text(n); return; } if (n.nodeType !== 1) return; names(n); const w = document.createTreeWalker(n, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let c; while ((c = w.nextNode())) if (c.nodeType === 3) text(c); else names(c); }
if (web) document.documentElement.lang = lang;
if (web && lang !== 'en') {
  walk(document.body);
  new MutationObserver((list) => { for (const m of list) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') text(m.target); else names(m.target); }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'title'] });
}
