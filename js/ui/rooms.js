// Raum-Bildschirme
import { $, esc, genreChip, bar, progCard, progInfo, progStats, toast, showModal, money, stationTag } from './common.js';
import { drawScene } from '../gfx/scenes.js';
import { NPCS } from '../gfx/pixel.js';
import { roomById, fmtMoney, fmtViewers, fmtTime, MAX_KOFFER, MAX_CONTRACTS, STATION_COLORS, SLOTS, clamp } from '../core/constants.js';
import * as A from '../core/actions.js';
import { R } from '../core/rng.js';
import { visitBoss, moodText, BOSS_NAME } from '../core/boss.js';
import { newsQuality, newsShowQuality, weekdayName } from '../core/sim.js';
import { NEWS_CATS } from '../data/world.js';
import { SHOW_TYPES, STARS } from '../data/programmes.js';
import { SABOTAGE, doSabotage, gossip } from '../core/extras.js';
import { sfx } from './audio.js';
import { renderPlanner, plannerActions } from './planner.js';
import { renderTechnik } from './mapview.js';
import { renderStatistik } from './stats.js';
import { GENRES } from '../data/programmes.js';

let cur = null;          // { id, kind, view, ctx }
let sceneT = 0, talkUntil = 0;

const GREET = {
  filmhandel: ['Herein, herein! Frische Ware, kaum gesendet!', 'Ich hab da was ganz Besonderes für Sie …', 'Filme, Serien, Kassenschlager – alles da!'],
  werbung: ['Darling! Die Firmen stehen Schlange!', 'Werbung ist Kunst. Und Kunst kostet. Die anderen.', 'Na, wie viele Zuschauer bringen Sie mir heute?'],
  auktion: ['Meine Damen und Herren, die Gebote, bitte!', 'Wer bietet mehr? Niemand? Doch? Herrlich!', 'Zum Ersten, zum Zweiten …'],
  studio: ['Licht! Kamera! Budget!', 'Ich habe Visionen. Teure Visionen.', 'Ruhe am Set! Oh, Sie sind es.'],
  bank: ['Zinsen sind die schönste Musik.', 'Kredit? Aber gerne doch. Zu unseren Konditionen.', 'Ihr Konto, Ihre Verantwortung.'],
  technik: ['Mehr Masten, mehr Zuschauer. So einfach ist Physik.', 'Ich hab gerade den Wellensalat entwirrt.', 'Wo soll der nächste Sender hin?'],
  agentur: ['Psst. Tür zu.', 'Sie waren nie hier. Ich auch nicht.', 'Ein kleines Problem mit der Konkurrenz?'],
  kantine: ['Eintopf oder Eintopf?', 'Kaffee gibt’s, Klatsch auch. Beides frisch.', 'Setz dich, Kind, du siehst blass aus.'],
  statistik: ['Zahlen lügen nicht. Zuschauer manchmal.', 'Ich habe die Quoten von gestern frisch ausgedruckt.', 'Statistisch gesehen sind Sie hier.'],
  kiosk: ['Moin! Was kann ich für Sie tun?', 'Post ist keine da. Aber Tipps hab ich.', 'Der Turm hat acht Etagen. Ich kenne jede Ecke.'],
  archiv: ['Alles ordentlich beschriftet. Meistens.', 'Vorsicht, die Regale sind älter als ich.', 'Rein damit, raus damit.'],
  news: ['Die Welt dreht sich – wir berichten.', 'Frische Meldungen sind die besten Meldungen.', 'Drei Meldungen, keine mehr, keine weniger.'],
  buero: ['Ihr Programmplan liegt auf dem Tisch, Chef.', 'Kaffee steht bereit. Planen Sie los!', 'Die Konkurrenz plant auch schon …'],
};

export function say(text, who = null) {
  if (!cur) return;
  const n = NPCS[cur.kind];
  $('#bubble').innerHTML = `<span class="who">${esc(who || n?.name || '')}</span>${text}`;
  talkUntil = performance.now() + 1600;
}

export function act(res, okSound = 'cash') {
  if (!res) return;
  if (res.msg) say(esc(res.msg));
  if (res.ok) okSound && sfx[okSound](); else sfx.bad();
  refreshRoom();
}

export function isRoomOpen() { return !!cur; }
export function currentRoom() { return cur; }

export function openRoom(id, ctx) {
  const r = roomById[id];
  const kind = r.kind || r.id;
  cur = { id, kind, ctx, view: {} };
  $('#room-title').textContent = r.name + (r.owner !== undefined ? ' – ' + ctx.state.stations[r.owner].name : '');
  $('#room').classList.remove('hidden');
  say(esc(R.pick(GREET[kind] || ['…'])));
  if (kind === 'chef') say(visitBoss(ctx.state, ctx.state.stations[0]).map(esc).join('<br><br>'), BOSS_NAME);
  if (kind === 'werbung') {
    const s = ctx.state.stations[0];
    if (s.contracts.length >= MAX_CONTRACTS) say('Sie haben schon ' + MAX_CONTRACTS + ' Verträge. Erst erfüllen, dann neue!');
  }
  const content = $('#room-content');
  content.scrollTop = 0;
  content.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const h = ROOMS_UI[cur.kind]?.actions?.[b.dataset.a];
    if (h) { sfx.click(); h(b.dataset, e, b); }
  };
  content.onchange = (e) => { const h = ROOMS_UI[cur.kind]?.change; h && h(e); };
  refreshRoom();
}

export function closeRoom() {
  cur = null;
  $('#room').classList.add('hidden');
  $('#room-content').innerHTML = '';
}

export function refreshRoom() {
  if (!cur) return;
  const el = $('#room-content');
  const keep = [...el.querySelectorAll('.scroll, .list')].map(x => x.scrollTop);
  const top = el.scrollTop;
  const ui = ROOMS_UI[cur.kind];
  if (ui) ui.render(el, cur.ctx, cur.view);
  el.scrollTop = top;
  [...el.querySelectorAll('.scroll, .list')].forEach((x, i) => { if (keep[i]) x.scrollTop = keep[i]; });
}

export function drawRoomScene(t) {
  if (!cur) return;
  const cv = $('#scene'), ctx = cv.getContext('2d');
  const extra = {};
  const r = roomById[cur.id];
  if (r.owner !== undefined) extra.color = STATION_COLORS[cur.ctx.state.stations[r.owner].colorIdx].main;
  const talking = performance.now() < talkUntil && Math.floor(t * 8) % 2;
  drawScene(ctx, cur.id, t, talking ? 1 : 0, extra);
}

// ===================================================================
const S0 = (ctx) => ctx.state.stations[0];

function typicalLine(state, s) {
  const y = s.stats[state.day - 1] || s.stats[state.day];
  if (!y) return 'Noch keine Quoten bekannt.';
  const best = Math.max(...y.viewers), prime = y.viewers[4];
  const avg = y.viewers.reduce((a, b) => a + b, 0) / SLOTS;
  return `Deine Quoten (${y === s.stats[state.day] ? 'heute' : 'gestern'}): beste Stunde <b class="goldc">${fmtViewers(best)}</b> · 20 Uhr <b>${fmtViewers(prime)}</b> · Schnitt ${fmtViewers(avg)}`;
}

export const ROOMS_UI = {
  // ---------------- Filmhändler ----------------
  filmhandel: {
    render(el, ctx, v) {
      const { state } = ctx, s = S0(ctx);
      v.tab ||= 'filme';
      const tabs = [['filme', 'Filme'], ['serien', 'Serien'], ['koffer', `Koffer verkaufen (${s.koffer.length}/${MAX_KOFFER})`]];
      let html = `<div class="tabs">${tabs.map(([k, l]) => `<button class="btn ${v.tab === k ? 'sel' : ''}" data-a="tab" data-t="${k}">${l}</button>`).join('')}<span class="grow"></span><span class="dim">Kontostand: ${money(s.money)}</span></div>`;
      if (v.tab === 'koffer') {
        if (!s.koffer.length) html += `<p class="dim">Dein Koffer ist leer. Willst du Filme verkaufen, pack sie im Archiv in den Koffer.</p>`;
        html += `<div class="list">${s.koffer.map(id => { const p = state.programmes[id]; const sv = p.kind === 'show' ? 0 : A.sellValue(p);
          return progCard(p, `<div class="price">${p.kind === 'show' ? '–' : fmtMoney(sv)}</div><button class="btn" data-a="sell" data-id="${id}" ${p.kind === 'show' ? 'disabled' : ''}>Verkaufen</button>`); }).join('')}</div>`;
      } else {
        const ids = v.tab === 'filme' ? state.market.films : state.market.series;
        const items = ids.map(id => state.programmes[id]).filter(Boolean).sort((a, b) => b.price - a.price);
        html += `<div class="list">${items.map(p => progCard(p, `<div class="price">${fmtMoney(p.price)}</div><button class="btn good" data-a="buy" data-id="${p.id}" ${s.money < p.price || s.koffer.length >= MAX_KOFFER ? 'disabled' : ''}>Kaufen</button>`)).join('')}</div>`;
        html += `<p class="dim">Gekaufte Programme landen im Koffer (${s.koffer.length}/${MAX_KOFFER}) – bring sie danach ins Archiv. Jeden Morgen gibt es neue Ware.</p>`;
      }
      el.innerHTML = html;
    },
    actions: {
      tab: (d) => { cur.view.tab = d.t; refreshRoom(); },
      buy: (d, e, ctx) => act(A.buyProgramme(cur.ctx.state, 0, +d.id)),
      sell: (d) => act(A.sellProgramme(cur.ctx.state, 0, +d.id)),
    },
  },

  // ---------------- Werbeagentur ----------------
  werbung: {
    render(el, ctx) {
      const { state } = ctx, s = S0(ctx);
      let html = `<p>${typicalLine(state, s)}</p><h3>Angebote</h3><table class="t"><tr><th>Firma / Produkt</th><th class="r">Mindest-Zuschauer</th><th class="r">Spots</th><th class="r">pro Spot</th><th class="r">Gesamt</th><th class="r">Frist</th><th class="r">Strafe</th><th></th></tr>`;
      for (const c of state.adOffers.slice().sort((a, b) => a.minViewers - b.minViewers)) {
        html += `<tr><td>${esc(c.company)}<br><span class="dim">${esc(c.product)}${c.prime ? ' · <span class="goldc">nur 20–22 Uhr</span>' : ''}</span></td><td class="r">${fmtViewers(c.minViewers)}</td><td class="r">${c.spots}</td><td class="r goldc" style="white-space:nowrap">${fmtMoney(c.pay)}</td><td class="r" style="white-space:nowrap">${fmtMoney(c.pay * c.spots)}</td><td class="r" style="white-space:nowrap">${c.days} Tage</td><td class="r badc" style="white-space:nowrap">${fmtMoney(c.penalty)}</td>
          <td><button class="btn good small" data-a="take" data-id="${c.id}" ${s.contracts.length >= MAX_CONTRACTS ? 'disabled' : ''}>Unterschreiben</button></td></tr>`;
      }
      html += `</table><h3>Deine Verträge (${s.contracts.length}/${MAX_CONTRACTS})</h3>`;
      if (!s.contracts.length) html += `<p class="dim">Noch keine Verträge.</p>`;
      else {
        html += `<table class="t"><tr><th>Firma</th><th class="r">Mindest</th><th class="r">Erfüllt</th><th class="r">Geplant</th><th class="r">Frist bis</th><th class="r">Strafe</th><th></th></tr>`;
        for (const cid of s.contracts) {
          const c = state.contracts[cid]; const planned = A.plannedSpots(state, s, cid);
          const left = c.deadline - state.day;
          html += `<tr><td>${esc(c.company)}${c.prime ? ' <span class="goldc">★</span>' : ''}</td><td class="r">${fmtViewers(c.minViewers)}</td><td class="r">${c.done}/${c.spots}</td><td class="r ${c.done + planned < c.spots ? 'badc' : 'goodc'}">${planned}</td><td class="r ${left <= 0 ? 'badc' : ''}">${left <= 0 ? 'heute!' : `Tag ${c.deadline} (${left} T.)`}</td><td class="r">${fmtMoney(c.penalty)}</td><td><button class="btn bad small" data-a="cancel" data-id="${cid}">Kündigen</button></td></tr>`;
        }
        html += `</table>`;
      }
      html += `<p class="dim">Ein Spot wird nur bezahlt, wenn in dieser Stunde mindestens so viele Leute zuschauen. Nicht erfüllte Verträge kosten nach Fristende die Strafe.</p>`;
      el.innerHTML = html;
    },
    actions: {
      take: (d) => act(A.takeContract(cur.ctx.state, 0, +d.id), 'click'),
      cancel: async (d) => {
        const c = cur.ctx.state.contracts[+d.id];
        if (await showModal(`<h2>Vertrag kündigen?</h2><p>${esc(c.company)} verlangt ${fmtMoney(c.penalty)} Strafe.</p>`, [{ label: 'Abbrechen', value: false }, { label: 'Kündigen', value: true, cls: 'bad' }]))
          act(A.cancelContract(cur.ctx.state, 0, +d.id), 'bad');
      },
    },
  },

  // ---------------- Auktion ----------------
  auktion: {
    render(el, ctx) {
      const { state } = ctx, s = S0(ctx);
      let html = `<p>Hier kommen Kassenschlager unter den Hammer. Die Auktion endet um Mitternacht des angegebenen Tages – wer dann vorne liegt, zahlt und bekommt den Film direkt ins Archiv.</p><p class="dim">Kontostand: ${money(s.money)}</p>`;
      if (!state.auction.length) html += '<p>Heute keine Versteigerungen.</p>';
      html += `<div class="list">`;
      state.auction.forEach((a, i) => {
        const p = state.programmes[a.pid];
        const bidder = a.bidder === null ? '<span class="dim">noch kein Gebot</span>' : stationTag(state.stations[a.bidder]);
        const next = a.bidder === null ? a.bid : a.bid + a.step;
        html += `<div class="card"><div class="grow"><div class="title">${esc(p.title)}</div><div>${progInfo(p)}</div><div>${progStats(p)}</div></div>
          <div style="text-align:right;min-width:230px"><div class="dim">Höchstgebot</div><div class="price">${fmtMoney(a.bid)}</div><div>${bidder}</div><div class="dim">endet ${a.ends === state.day ? 'heute Nacht' : `Tag ${a.ends}`}</div></div>
          <button class="btn primary" data-a="bid" data-i="${i}" ${a.bidder === 0 || s.money < next ? 'disabled' : ''}>Bieten<br>${fmtMoney(next)}</button></div>`;
      });
      el.innerHTML = html + '</div>';
    },
    actions: { bid: (d) => { const r = A.placeBid(cur.ctx.state, 0, +d.i); if (r.ok) r.msg = R.pick(['Ein Gebot von Kanal ' + cur.ctx.state.stations[0].short + '! Wer bietet mehr?', 'Sehr schön! ' + r.msg]); act(r, 'click'); } },
  },

  // ---------------- Studio ----------------
  studio: {
    render(el, ctx, v) {
      const s = S0(ctx);
      v.type ??= 'quiz'; v.budget ??= 1; v.star ??= 0;
      const cost = A.productionCost(v.budget, v.star);
      let html = `<p>Produziere eigene Sendungen. Sie gehören dir für immer und können beliebig oft gesendet werden (die Aktualität sinkt aber auch hier).</p>
        <h3>1. Format</h3><div class="tabs">${SHOW_TYPES.map(t => `<button class="btn ${v.type === t.id ? 'sel' : ''}" data-a="type" data-t="${t.id}">${t.name}</button>`).join('')}</div>
        <h3>2. Budget</h3><div class="tabs">${A.BUDGETS.map((b, i) => `<button class="btn ${v.budget === i ? 'sel' : ''}" data-a="budget" data-i="${i}">${b.name} (${fmtMoney(b.cost)}, ${b.days} Tag${b.days > 1 ? 'e' : ''})</button>`).join('')}</div>
        <h3>3. Star / Moderation</h3><div class="tabs">${STARS.map((st, i) => `<button class="btn ${v.star === i ? 'sel' : ''}" data-a="star" data-i="${i}">${esc(st.name)} <span class="dim">★${st.fame} · ${fmtMoney(st.fee)}</span></button>`).join('')}</div>
        <div class="row" style="margin-top:12px"><span>Gesamtkosten: <b class="goldc">${fmtMoney(cost)}</b></span><span class="grow"></span><button class="btn primary" data-a="go" ${s.money < cost || s.productions.length >= 2 ? 'disabled' : ''}>Produktion starten</button></div>
        <h3>Laufende Produktionen</h3>${s.productions.length ? s.productions.map(p => `<div class="card"><div class="grow">„${esc(p.title)}“ mit ${esc(p.star)}</div><div class="dim">fertig ab Tag ${p.ready + 1}</div></div>`).join('') : '<p class="dim">Keine.</p>'}`;
      el.innerHTML = html;
    },
    actions: {
      type: (d) => { cur.view.type = d.t; refreshRoom(); },
      budget: (d) => { cur.view.budget = +d.i; refreshRoom(); },
      star: (d) => { cur.view.star = +d.i; refreshRoom(); },
      go: () => { const v = cur.view; act(A.startProduction(cur.ctx.state, 0, v.type, v.budget, v.star)); },
    },
  },

  // ---------------- Bank ----------------
  bank: {
    render(el, ctx) {
      const s = S0(ctx), lim = A.creditLimit(s);
      el.innerHTML = `<div class="box"><table class="t">
        <tr><td>Kontostand</td><td class="r">${money(s.money)}</td></tr>
        <tr><td>Kredit</td><td class="r">${fmtMoney(s.loan)}</td></tr>
        <tr><td>Kreditrahmen</td><td class="r">${fmtMoney(lim)}</td></tr>
        <tr><td>Kreditzinsen</td><td class="r">0,4 % pro Tag (${fmtMoney(s.loan * 0.004)})</td></tr>
        <tr><td>Dispozinsen bei Minus</td><td class="r">1,2 % pro Tag</td></tr></table></div>
        <h3>Kredit aufnehmen</h3><div class="tabs">${[250000, 500000, 1000000].map(v => `<button class="btn" data-a="loan" data-v="${v}" ${s.loan + v > lim ? 'disabled' : ''}>+ ${fmtMoney(v)}</button>`).join('')}<button class="btn" data-a="loan" data-v="${lim - s.loan}" ${lim - s.loan <= 0 ? 'disabled' : ''}>Maximum</button></div>
        <h3>Zurückzahlen</h3><div class="tabs">${[250000, 500000, 1000000].map(v => `<button class="btn" data-a="repay" data-v="${v}" ${s.loan <= 0 || s.money < Math.min(v, s.loan) ? 'disabled' : ''}>− ${fmtMoney(v)}</button>`).join('')}<button class="btn good" data-a="repay" data-v="${s.loan}" ${s.loan <= 0 || s.money < s.loan ? 'disabled' : ''}>Alles</button></div>
        <p class="dim">Achtung: Wer drei Nächte hintereinander tief im Minus steckt (unter −${fmtMoney(Math.max(1500000, lim * 0.5))}), ist pleite.</p>`;
    },
    actions: {
      loan: (d) => act(A.takeLoan(cur.ctx.state, 0, +d.v)),
      repay: (d) => act(A.repayLoan(cur.ctx.state, 0, +d.v)),
    },
  },

  // ---------------- Pförtner ----------------
  kiosk: {
    render(el, ctx) {
      const { state } = ctx, s = S0(ctx);
      const urgent = s.contracts.map(id => state.contracts[id]).filter(c => c.deadline - state.day <= 1 && c.done < c.spots);
      let html = `<div class="cols"><div><h3>Schwarzes Brett</h3><div class="box">`;
      html += s.boss.summon ? `<p class="goldc">Der Chef will dich sprechen! Bis ${fmtTime(s.boss.summon.until % 1440)} Uhr.</p>` : '';
      html += s.boss.task ? `<p><b>Auftrag vom Chef:</b> ${esc(s.boss.task.text)}</p>` : '<p class="dim">Kein Auftrag vom Chef.</p>';
      html += urgent.length ? `<p class="badc">Fristen laufen ab: ${urgent.map(c => esc(c.company)).join(', ')}</p>` : '';
      html += s.koffer.length ? `<p>Im Koffer: ${s.koffer.length} Programm(e) – ab ins Archiv!</p>` : '';
      const tm = s.schedule[state.day + 1];
      html += `<p>Programm morgen: ${tm ? tm.prog.filter(Boolean).length : 0}/${SLOTS} Stunden geplant, ${tm ? tm.ads.filter(Boolean).length : 0} Werbeblöcke.</p>`;
      if (state.trends.length) html += `<p>Trends: ${state.trends.map(t => `${GENRES[t.genre].name} ${t.mult > 1 ? '▲' : '▼'}`).join(', ')}</p>`;
      html += `</div><h3>Wegweiser</h3><table class="t">
        <tr><td>7</td><td>Kantine · Marktforschung</td></tr><tr><td>6</td><td>Sendetechnik · Agentur Schattenmann</td></tr>
        ${[2, 1, 0].map(i => `<tr><td>${5 - i}</td><td>${stationTag(state.stations[2 - i])}: Büro, Archiv, Nachrichten, Chef</td></tr>`).join('')}
        <tr><td>2</td><td>Auktionshaus · Produktionsstudio</td></tr><tr><td>1</td><td>Filmhändler · Werbeagentur</td></tr><tr><td>0</td><td>Bank · Pförtner</td></tr></table></div>
        <div><h3>Mitteilungen</h3><div class="box scroll" style="max-height:560px">${state.messages.slice(-40).reverse().map(m => `<div><span class="dim">Tag ${m.day} ${fmtTime(m.minute)}</span> ${esc(m.text)}</div>`).join('') || '<span class="dim">Keine.</span>'}</div></div></div>`;
      el.innerHTML = html;
    },
  },

  // ---------------- Archiv ----------------
  archiv: {
    render(el, ctx, v) {
      const { state } = ctx, s = S0(ctx);
      v.sort ||= 'title';
      const sorter = { title: (a, b) => a.title.localeCompare(b.title), genre: (a, b) => a.genre.localeCompare(b.genre), appeal: (a, b) => b.appeal - a.appeal, topical: (a, b) => b.topical - a.topical };
      const arch = s.archive.map(id => state.programmes[id]).sort(sorter[v.sort]);
      el.innerHTML = `<div class="row" style="margin-bottom:8px"><span>Koffer: ${s.koffer.length}/${MAX_KOFFER}</span><button class="btn good" data-a="allin" ${s.koffer.length ? '' : 'disabled'}>Alles ins Archiv</button><span class="grow"></span>
        <span class="dim">Sortieren:</span>${[['title', 'Titel'], ['genre', 'Genre'], ['appeal', 'Reiz'], ['topical', 'Aktualität']].map(([k, l]) => `<button class="btn small ${v.sort === k ? 'sel' : ''}" data-a="sort" data-k="${k}">${l}</button>`).join('')}</div>
        <h3>Koffer</h3><div class="list">${s.koffer.map(id => progCard(state.programmes[id], `<button class="btn good" data-a="in" data-id="${id}">→ Archiv</button>`)).join('') || '<p class="dim">Leer.</p>'}</div>
        <h3>Archiv (${arch.length})</h3><div class="list">${arch.map(p => progCard(p, `<button class="btn" data-a="out" data-id="${p.id}">→ Koffer</button>`)).join('')}</div>`;
    },
    actions: {
      in: (d) => act(A.kofferToArchive(cur.ctx.state, 0, +d.id), 'click'),
      out: (d) => act(A.archiveToKoffer(cur.ctx.state, 0, +d.id), 'click'),
      allin: () => { const s = cur.ctx.state.stations[0]; for (const id of s.koffer.slice()) A.kofferToArchive(cur.ctx.state, 0, id); act({ ok: true, msg: 'Alles ordentlich eingeräumt.' }, 'click'); },
      sort: (d) => { cur.view.sort = d.k; refreshRoom(); },
    },
  },

  // ---------------- Nachrichten ----------------
  news: {
    render(el, ctx, v) {
      const { state } = ctx, s = S0(ctx);
      const t = A.absTime(state);
      v.slot ??= s.news.show.findIndex(x => x === null); if (v.slot < 0) v.slot = 0;
      const q = newsShowQuality(state, s, t);
      let html = `<h3>Deine Nachrichtensendung · Qualität ${bar(q, q > 50 ? '#5ad27a' : '#ffd34a', 120)} ${Math.round(q)}</h3><div class="list">`;
      s.news.show.forEach((id, i) => {
        const ev = state.newsEvents.find(e => e.id === id);
        html += `<div class="card click ${v.slot === i ? 'sel' : ''}" data-a="slot" data-i="${i}"><b class="goldc">${i + 1}.</b><div class="grow">${ev ? `<span class="genre" style="background:#ddd">${NEWS_CATS[ev.cat].name}</span>${esc(ev.text)}` : '<span class="dim">– leer – (klicken, dann unten eine Meldung wählen)</span>'}</div>${ev ? `<span class="stat">Wert${bar(newsQuality(state, id, t))}</span><button class="btn small" data-a="clear" data-i="${i}">✕</button>` : ''}</div>`;
      });
      html += `</div><p class="dim">Die Nachrichten laufen jede Stunde zwischen den Sendungen. Gute Nachrichten steigern Zuschauerzahlen und Image. Meldungen veralten innerhalb eines Tages.</p>`;
      html += `<div class="cols"><div style="flex:2"><h3>Eingang (${s.news.inbox.length})</h3><div class="list scroll" style="max-height:330px">`;
      const inbox = s.news.inbox.slice().sort((a, b) => b.arrived - a.arrived);
      for (const n of inbox) {
        const ev = state.newsEvents.find(e => e.id === n.id); if (!ev) continue;
        const paid = s.news.paid?.includes(ev.id);
        html += `<div class="card click" data-a="pick" data-id="${ev.id}"><div class="grow"><span class="genre" style="background:#ddd">${NEWS_CATS[ev.cat].name}</span>${esc(ev.text)}<div class="meta">${fmtTime(ev.t % 1440)} Uhr · ${paid ? 'bezahlt' : fmtMoney(ev.price)}</div></div><span class="stat">Wert${bar(newsQuality(state, ev.id, t))}</span></div>`;
      }
      html += `</div></div><div><h3>Agenturen (Kosten/Tag)</h3><table class="t">`;
      for (const [cat, info] of Object.entries(NEWS_CATS)) {
        const lvl = s.news.subs[cat] || 0;
        html += `<tr><td>${info.name}</td><td><span style="white-space:nowrap">${[0, 1, 2, 3].map(l => `<button class="btn tiny ${lvl === l ? 'sel' : ''}" data-a="sub" data-c="${cat}" data-l="${l}">${l}</button>`).join('')}</span></td><td class="r dim" style="white-space:nowrap">${fmtMoney(info.cost[lvl])}</td></tr>`;
      }
      html += `</table><p class="dim" style="font-size:18px">Stufe 0 = kein Abo · 1 = wenige Meldungen, 3 Std. verspätet · 2 = mehr, 1 Std. verspätet · 3 = alle, sofort.</p></div></div>`;
      el.innerHTML = html;
    },
    actions: {
      slot: (d, e) => { if (e.target.closest('[data-a="clear"]')) return; cur.view.slot = +d.i; refreshRoom(); },
      clear: (d) => { A.setNewsSlot(cur.ctx.state, 0, +d.i, null); cur.view.slot = +d.i; refreshRoom(); },
      pick: (d) => {
        const v = cur.view, s = cur.ctx.state.stations[0];
        const r = A.setNewsSlot(cur.ctx.state, 0, v.slot, +d.id);
        if (r.ok) { const nx = s.news.show.findIndex(x => x === null); v.slot = nx >= 0 ? nx : v.slot; sfx.news(); refreshRoom(); } else act(r);
      },
      sub: (d) => act(A.setNewsSub(cur.ctx.state, 0, d.c, +d.l), 'click'),
    },
  },

  // ---------------- Chef ----------------
  chef: {
    render(el, ctx) {
      const { state } = ctx, s = S0(ctx), m = s.boss.mood;
      const col = m > 60 ? '#5ad27a' : m > 30 ? '#ffd34a' : '#ff5a5a';
      el.innerHTML = `<h3>Laune des Chefs</h3><div class="meter"><i style="width:${m}%;background:${col}"></i></div><p>${esc(BOSS_NAME)} ${moodText(m)}.</p>
        <h3>Aktueller Auftrag</h3><div class="box">${s.boss.task ? esc(s.boss.task.text) : '<span class="dim">Keiner. Genießen Sie die Ruhe.</span>'}</div>
        <h3>Was den Chef freut</h3><ul><li>Tagessieg bei den Zuschauern</li><li>Erfüllte Aufträge (dafür gibt’s auch eine Prämie)</li><li>Ein gutes Image</li><li>Pünktliches Erscheinen, wenn er ruft</li></ul>
        <h3>Was ihn ärgert</h3><ul><li>Rote Zahlen und schlechte Quoten</li><li>Versäumte Termine</li><li>Skandale</li></ul><p class="dim">Fällt die Laune auf null, bist du gefeuert.</p>`;
    },
  },

  // ---------------- Agentur ----------------
  agentur: {
    render(el, ctx, v) {
      const { state } = ctx, s = S0(ctx);
      v.target ??= 1;
      el.innerHTML = `<p>Herr Schattenmann erledigt „Sonderaufträge“. Diskret. Meistens. Werden Sie erwischt, wird es teuer und peinlich.</p>
        <h3>Ziel</h3><div class="tabs">${state.stations.filter(x => !x.isPlayer).map(x => `<button class="btn ${v.target === x.id ? 'sel' : ''}" data-a="target" data-i="${x.id}">${stationTag(x)}</button>`).join('')}</div>
        <h3>Auftrag</h3><div class="list">${Object.entries(SABOTAGE).map(([k, sb]) => `<div class="card"><div class="grow"><div class="title">${sb.name}</div><div class="meta">${sb.desc}</div></div><div class="price">${fmtMoney(sb.cost)}</div><button class="btn bad" data-a="do" data-k="${k}" ${s.money < sb.cost ? 'disabled' : ''}>Beauftragen</button></div>`).join('')}</div>
        <p class="dim">Risiko, erwischt zu werden: etwa jedes vierte Mal.</p>`;
    },
    actions: {
      target: (d) => { cur.view.target = +d.i; refreshRoom(); },
      do: async (d) => {
        const st = cur.ctx.state; const t = st.stations[cur.view.target];
        if (!await showModal(`<h2>Wirklich?</h2><p>${SABOTAGE[d.k].name} gegen ${esc(t.name)} für ${fmtMoney(SABOTAGE[d.k].cost)}?</p>`, [{ label: 'Lieber nicht', value: false }, { label: 'Machen Sie es', value: true, cls: 'bad' }])) return;
        const r = doSabotage(st, 0, t.id, d.k); act(r, r.caught ? 'bad' : 'click');
      },
    },
  },

  // ---------------- Kantine ----------------
  kantine: {
    render(el, ctx) {
      const s = S0(ctx);
      el.innerHTML = `<p>In der Kantine trifft sich der ganze Turm. Bei einem Kaffee erfährt man so einiges …</p>
        <div class="tabs"><button class="btn primary" data-a="coffee">Kaffee bestellen (3 €) und zuhören</button><button class="btn" data-a="soup">Erbsensuppe (5 €)</button></div>
        <h3>Heute auf der Karte</h3><table class="t"><tr><td>Erbsensuppe mit Würstchen</td><td class="r">5 €</td></tr><tr><td>Kaffee, schwarz wie die Nacht</td><td class="r">3 €</td></tr><tr><td>Tratsch</td><td class="r">gratis</td></tr></table>`;
    },
    actions: {
      coffee: () => { const st = cur.ctx.state; st.stations[0].money -= 3; say(esc(gossip(st))); sfx.click(); },
      soup: () => { const st = cur.ctx.state; st.stations[0].money -= 5; say(R.pick(['Lass es dir schmecken!', 'Mit extra Würstchen, weil du so dünn bist.', 'Suppe macht klug. Sagt meine Oma.'])); },
    },
  },

  statistik: { render: (el, ctx, v) => renderStatistik(el, ctx, v), actions: { tab: (d) => { cur.view.tab = d.t; refreshRoom(); } } },
  technik: { render: (el, ctx, v) => renderTechnik(el, ctx, v, { say, act, refresh: refreshRoom }), actions: {
    type: (d) => { cur.view.type = d.t; refreshRoom(); },
    sell: async (d) => { if (await showModal('<h2>Sender verkaufen?</h2><p>Du bekommst 40 % des Kaufpreises zurück.</p>', [{ label: 'Nein', value: false }, { label: 'Verkaufen', value: true, cls: 'bad' }])) act(A.sellTransmitter(cur.ctx.state, 0, +d.i)); },
  } },
  buero: { render: (el, ctx, v) => renderPlanner(el, ctx, v, { say, act, refresh: refreshRoom }), actions: plannerActions },
};
export function roomView() { return cur?.view; }
