// Programmplaner im eigenen Büro
import { esc, genreChip, bar } from './common.js';
import { SLOTS, slotLabel, fmtViewers, fmtMoney } from '../core/constants.js';
import * as A from '../core/actions.js';
import { forecast, weekdayName } from '../core/sim.js';
import { planDay, planAds, expectedViewers } from '../core/planner.js';
import { GENRES } from '../data/programmes.js';
import { sfx } from './audio.js';

let H = null, CTX = null, V = null;

export function renderPlanner(el, ctx, v, helpers) {
  H = helpers; CTX = ctx; V = v;
  const { state } = ctx, s = state.stations[0];
  v.day ??= state.minute >= 23 * 60 ? state.day + 1 : state.day;
  if (v.day < state.day) v.day = state.day;
  v.tab ||= 'prog';
  const day = v.day, sch = A.getDay(s, day);
  const live = state.live && state.live.day === state.day ? state.live.slot : -1;
  let grid = `<div class="row" style="margin-bottom:6px"><button class="btn small" data-a="day" data-d="-1" ${day <= state.day ? 'disabled' : ''}>◀</button>
    <b class="goldc" style="min-width:120px;text-align:center">${day === state.day ? 'Heute' : day === state.day + 1 ? 'Morgen' : 'Tag ' + day} · ${weekdayName(day).slice(0, 2)}</b>
    <button class="btn small" data-a="day" data-d="1" ${day >= state.day + 6 ? 'disabled' : ''}>▶</button><span class="grow"></span>
    <button class="btn tiny" data-a="auto" title="Freie Plätze automatisch füllen">Auto</button><button class="btn tiny" data-a="autoads" title="Werbung automatisch verteilen">Auto-Werbung</button><button class="btn tiny bad" data-a="clearday" title="Alle änderbaren Plätze leeren">Leeren</button></div>
    <div class="slot" style="height:auto;margin-bottom:2px"><span></span><span class="dim" style="font-size:17px">Programm</span><span class="dim" style="font-size:17px">Werbung</span></div>`;
  for (let i = 0; i < SLOTS; i++) {
    const e = sch.prog[i], p = e ? state.programmes[e.pid] : null;
    const locked = A.isLocked(state, day, i), adLocked = A.isLocked(state, day, i, true);
    const st = s.stats[day];
    const actual = locked && st ? st.viewers[i] : null;
    let pc = '';
    if (p) {
      const col = GENRES[p.genre].color;
      const fc = actual !== null ? `<span class="goodc">${fmtViewers(actual)}</span>` : (e.part === 0 ? '≈ ' + fmtViewers(forecast(state, s, day, i, p.id)) : '');
      const warn = p.adult && i < 6 ? ' <span class="badc" title="Vor 22 Uhr schadet das dem Image">⚠</span>' : '';
      pc = e.part === 0
        ? `<div style="border-left:5px solid ${col};padding-left:5px"><b>${esc(p.title)}</b>${warn}<br><span class="dim">${GENRES[p.genre].name} · ${p.len} Std.${p.kind === 'series' ? ' · Serie' : ''}</span></div><span class="fc">${fc}</span>`
        : `<div style="border-left:5px solid ${col};padding-left:5px" class="dim">↳ ${esc(p.title)} (Teil ${e.part + 1})</div><span class="fc">${actual !== null ? `<span class="goodc">${fmtViewers(actual)}</span>` : ''}</span>`;
    } else pc = locked ? `<span class="badc">${actual !== null ? 'Testbild · ' + fmtViewers(actual) : 'Testbild'}</span>` : '<span class="dim">– frei –</span>';
    const ad = sch.ads[i];
    let ac = '', acls = '';
    if (ad?.type === 'ad') {
      const c = state.contracts[ad.cid];
      const res = st?.ads?.[i];
      if (c) {
        const exp = expectedViewers(state, s, day, i);
        acls = !adLocked && exp && exp < c.minViewers ? 'warn' : '';
        ac = `${esc(c.company)}<br><span class="dim">min ${fmtViewers(c.minViewers)}</span>`;
      } else ac = res ? `${esc(res.name)}<br>${res.ok ? '<span class="goodc">✔ bezahlt</span>' : '<span class="badc">✘ gescheitert</span>'}` : '<span class="dim">erledigt</span>';
      if (res && c) ac = `${esc(c.company)}<br>${res.ok ? '<span class="goodc">✔ bezahlt</span>' : '<span class="badc">✘ gescheitert</span>'}`;
    } else if (ad?.type === 'trailer') {
      ac = `<span class="goldc">Trailer</span><br><span class="dim">${esc(state.programmes[ad.pid]?.title || '')}</span>`;
    } else ac = '<span class="dim">– frei –</span>';
    grid += `<div class="slot"><div class="time ${i === 4 || i === 5 ? 'prime' : ''}">${slotLabel(i)}</div>
      <div class="cell ${p ? 'filled' : ''} ${locked ? 'locked' : ''} ${e && e.part > 0 ? 'cont' : ''} ${i === live && day === state.day ? 'now' : ''}" data-a="cell" data-i="${i}">${pc}</div>
      <div class="cell ad ${ad ? 'filled' : ''} ${adLocked ? 'locked' : ''} ${acls}" data-a="adcell" data-i="${i}">${ac}</div></div>`;
  }
  // Palette
  const tabs = [['prog', 'Programme'], ['ads', `Werbung (${s.contracts.length})`], ['trailer', 'Trailer']];
  let pal = `<div class="tabs">${tabs.map(([k, l]) => `<button class="btn ${v.tab === k ? 'sel' : ''}" data-a="tab" data-t="${k}">${l}</button>`).join('')}</div>`;
  pal += `<div class="dim" style="font-size:18px;margin-bottom:4px">${v.sel ? '<span class="goldc">Ausgewählt – jetzt links auf einen Sendeplatz klicken.</span> <button class="btn small" data-a="unsel">Abwählen</button>' : 'Wähle ein Element und klicke dann links auf einen Platz. Klick auf einen belegten Platz ohne Auswahl entfernt ihn.'}</div><div class="list">`;
  if (v.tab === 'prog' || v.tab === 'trailer') {
    const items = s.archive.map(id => state.programmes[id]).sort((a, b) => b.appeal * (0.3 + b.topical) - a.appeal * (0.3 + a.topical));
    if (!items.length) pal += '<p class="dim">Das Archiv ist leer. Kauf Filme beim Filmhändler und bring sie ins Archiv!</p>';
    for (const p of items) {
      if (v.tab === 'trailer' && p.kind === 'series') continue;
      const isSel = v.sel && v.sel.id === p.id && v.sel.type === v.tab;
      const used = sch.prog.some(e => e && e.pid === p.id);
      pal += `<div class="card click ${isSel ? 'sel' : ''}" data-a="pick" data-id="${p.id}" style="padding:3px 8px"><div class="grow"><div class="title" style="font-size:20px">${esc(p.title)}${used ? ' <span class="dim">(eingeplant)</span>' : ''}</div><div>${genreChip(p.genre)}<span class="meta">${p.kind === 'series' ? `Serie F.${p.epNext + 1}/${p.episodes}` : p.len + ' Std.'}${p.adult ? ' · ab 22' : ''}${p.lastAired > 0 ? ` · zuletzt Tag ${p.lastAired}` : ''}</span></div></div>
        <span class="stat">Reiz${bar(p.appeal, '#ff5ab4', 54)}</span><span class="stat">Aktuell${bar(p.topical * 100, p.topical > 0.6 ? '#5ad27a' : p.topical > 0.35 ? '#ffd34a' : '#ff5a5a', 54)}</span></div>`;
    }
  } else {
    if (!s.contracts.length) pal += '<p class="dim">Keine Werbeverträge. Ab in die Werbeagentur (1. Etage)!</p>';
    for (const cid of s.contracts) {
      const c = state.contracts[cid];
      const planned = A.plannedSpots(state, s, cid), need = c.spots - c.done - planned;
      const isSel = v.sel && v.sel.type === 'ad' && v.sel.id === cid;
      pal += `<div class="card click ${isSel ? 'sel' : ''}" data-a="pickad" data-id="${cid}" style="padding:3px 8px"><div class="grow"><div class="title" style="font-size:20px">${esc(c.company)}${c.prime ? ' <span class="goldc">(nur 20–22 Uhr)</span>' : ''}</div>
        <div class="meta">min. ${fmtViewers(c.minViewers)} · ${fmtMoney(c.pay)}/Spot · bis Tag ${c.deadline}</div></div><div style="text-align:right"><b class="${need > 0 ? 'goldc' : 'goodc'}">${c.done}/${c.spots}</b><div class="meta">${need > 0 ? `noch ${need} einplanen` : 'alles geplant'}</div></div></div>`;
    }
  }
  pal += '</div>';
  el.innerHTML = `<div class="planner"><div class="plan-grid">${grid}</div><div class="palette">${pal}</div></div>`;
}

const msgRes = (r) => { if (!r.ok) H.act(r); else { sfx.click(); H.refresh(); } };

export const plannerActions = {
  day: (d) => { V.day += +d.d; H.refresh(); },
  tab: (d) => { V.tab = d.t; V.sel = null; H.refresh(); },
  unsel: () => { V.sel = null; H.refresh(); },
  pick: (d) => { const id = +d.id; V.sel = V.sel && V.sel.id === id && V.sel.type === V.tab ? null : { type: V.tab, id }; H.refresh(); },
  pickad: (d) => { const id = +d.id; V.sel = V.sel && V.sel.id === id && V.sel.type === 'ad' ? null : { type: 'ad', id }; H.refresh(); },
  cell: (d) => {
    const st = CTX.state, i = +d.i;
    if (A.isLocked(st, V.day, i)) return;
    if (V.sel && V.sel.type === 'prog') return msgRes(A.setProg(st, 0, V.day, i, V.sel.id));
    if (V.sel) { V.tab = 'prog'; V.sel = null; H.say('Programme gehören in die linke Spalte, Werbung und Trailer in die rechte.'); H.refresh(); return; }
    msgRes(A.clearProg(st, 0, V.day, i));
  },
  adcell: (d) => {
    const st = CTX.state, i = +d.i;
    if (A.isLocked(st, V.day, i, true)) return;
    if (V.sel?.type === 'ad') return msgRes(A.setAd(st, 0, V.day, i, { type: 'ad', cid: V.sel.id }));
    if (V.sel?.type === 'trailer') return msgRes(A.setAd(st, 0, V.day, i, { type: 'trailer', pid: V.sel.id }));
    if (V.sel?.type === 'prog') { H.say('Für Werbeblöcke wähle rechts den Reiter „Werbung“ oder „Trailer“.'); return; }
    msgRes(A.setAd(st, 0, V.day, i, null));
  },
  auto: () => { planDay(CTX.state, 0, V.day); H.say('Erledigt! Ich habe die freien Plätze nach bestem Wissen gefüllt.'); sfx.click(); H.refresh(); },
  autoads: () => {
    const n = planAds(CTX.state, 0, V.day);
    const s = CTX.state.stations[0];
    const open = s.contracts.map(id => CTX.state.contracts[id]).filter(c => c.spots - c.done - A.plannedSpots(CTX.state, s, c.id) > 0);
    H.say(n ? `${n} Werbespot(s) verteilt – dort, wo die Zuschauer voraussichtlich reichen.` : 'Ich habe keinen passenden Platz gefunden.' + (open.length ? ` Für ${open.map(c => c.company).join(', ')} reichen die erwarteten Zuschauer an diesem Tag nicht. Plane stärkere Filme oder nimm kleinere Verträge.` : ''));
    sfx.click(); H.refresh();
  },
  clearday: () => {
    const st = CTX.state, s = st.stations[0], sch = A.getDay(s, V.day);
    for (let i = 0; i < SLOTS; i++) { if (!A.isLocked(st, V.day, i)) A.clearProg(st, 0, V.day, i); if (!A.isLocked(st, V.day, i, true)) sch.ads[i] = null; }
    H.refresh();
  },
};
