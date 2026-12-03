// Gemeinsame UI-Helfer
import { GENRES } from '../data/programmes.js';
import { fmtMoney, STATION_COLORS } from '../core/constants.js';

export const $ = (s, el = document) => el.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function genreChip(g) {
  const G = GENRES[g] || { name: g, color: '#888' };
  return `<span class="genre" style="background:${G.color}">${esc(G.name)}</span>`;
}
export function bar(v, color = '#5ad27a', w = 70) {
  return `<span class="bar" style="width:${w}px"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${color}"></i></span>`;
}
export function stationTag(s) {
  const c = STATION_COLORS[s.colorIdx];
  return `<span style="color:${c.light}">${esc(s.name)}</span>`;
}

export function progInfo(p) {
  const kind = p.kind === 'series' ? `Serie · ${p.episodes} Folgen${p.epNext ? ` (nächste: ${p.epNext + 1})` : ''}` : p.kind === 'show' ? `Eigenproduktion${p.star ? ' · ' + esc(p.star) : ''}` : `${p.len} Std.`;
  return `${genreChip(p.genre)}<span class="meta">${p.year} · ${kind}${p.adult ? ' · <span class="badc">ab 22 Uhr</span>' : ''}${p.aired ? ` · ${p.aired}× gesendet` : ''}</span>`;
}
export function progStats(p) {
  return `<span class="stat">Zuschauerreiz${bar(p.appeal, '#ff5ab4')}</span>` +
    `<span class="stat">Kritiken${bar(p.quality, '#5aa8ff')}</span>` +
    `<span class="stat">Aktualität${bar(p.topical * 100, p.topical > 0.6 ? '#5ad27a' : p.topical > 0.35 ? '#ffd34a' : '#ff5a5a')}</span>`;
}
export function progCard(p, right = '', cls = '', data = '') {
  return `<div class="card ${cls}" ${data}><div class="grow"><div class="title">${esc(p.title)}</div><div>${progInfo(p)}</div></div><div>${progStats(p)}</div>${right}</div>`;
}

// ---- Modal ----
let modalResolve = null;
export function showModal(html, buttons = [{ label: 'OK', value: true, cls: 'primary' }], opts = {}) {
  const m = $('#modal'), box = $('#modal-box');
  box.innerHTML = html + (buttons.length ? `<div class="actions">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-mb="${i}">${esc(b.label)}</button>`).join('')}</div>` : '');
  box.style.width = opts.width ? opts.width + 'px' : '';
  m.classList.remove('hidden');
  return new Promise(res => {
    modalResolve = res;
    box.onclick = (e) => {
      const b = e.target.closest('[data-mb]');
      if (!b) { opts.onClick && opts.onClick(e); return; }
      const v = buttons[+b.dataset.mb].value;
      if (opts.validate && opts.validate(v) === false) return;
      closeModal(v);
    };
    opts.onOpen && opts.onOpen(box);
  });
}
export function closeModal(v) {
  $('#modal').classList.add('hidden');
  const r = modalResolve; modalResolve = null; r && r(v);
}
export const modalOpen = () => !$('#modal').classList.contains('hidden');

// ---- Toasts ----
export function toast(text, type = 'info') {
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.textContent = text;
  const box = $('#toasts'); box.appendChild(el);
  while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => { el.style.transition = 'opacity .5s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 500); }, type === 'boss' ? 9000 : 5500);
}

export function money(v) { return `<span class="${v < 0 ? 'badc' : ''}">${fmtMoney(v)}</span>`; }
