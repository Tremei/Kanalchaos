// Alle Handlungen, die Spieler und KI ausführen können
import { MAX_KOFFER, MAX_CONTRACTS, SLOTS, FIRST_HOUR, fmtMoney, clamp } from './constants.js';
import { emptyDay, priceOf, transmitterQuote, updateReach, TRANSMITTERS, genreName } from './state.js';
import { NEWS_CATS } from '../data/world.js';
import { SHOW_TYPES, SHOW_TITLES, STARS } from '../data/programmes.js';
import { R } from './rng.js';
import { msg } from './events.js';

const ok = (m) => ({ ok: true, msg: m });
const fail = (m) => ({ ok: false, msg: m });

export const absTime = (state) => state.day * 1440 + state.minute;
export const slotStart = (i) => (FIRST_HOUR + i) * 60;

export function getDay(s, day) {
  return (s.schedule[day] ||= emptyDay());
}

// ---- Film-/Serienhandel ----
export function buyProgramme(state, sid, pid) {
  const s = state.stations[sid], p = state.programmes[pid];
  if (!p || p.owner !== null) return fail('Nicht mehr verfügbar.');
  if (s.koffer.length >= MAX_KOFFER) return fail('Dein Koffer ist voll! Bring erst Filme ins Archiv.');
  if (s.money < p.price) return fail('Dafür reicht das Geld nicht.');
  s.money -= p.price;
  addStat(state, s, 'exp', 'Programmkauf', p.price);
  p.owner = sid;
  state.market.films = state.market.films.filter(x => x !== pid);
  state.market.series = state.market.series.filter(x => x !== pid);
  s.koffer.push(pid); s.counters.filmsBought++;
  return ok(`„${p.title}“ gekauft (${fmtMoney(p.price)}). Er liegt jetzt in deinem Koffer.`);
}

export function sellValue(p) { return Math.round(priceOf(p) * 0.5 * (0.5 + 0.5 * p.topical / Math.max(0.01, p.maxTopical)) / 1000) * 1000; }

export function sellProgramme(state, sid, pid) {
  const s = state.stations[sid], p = state.programmes[pid];
  if (!s.koffer.includes(pid)) return fail('Der Film muss im Koffer sein.');
  if (p.kind === 'show') return fail('Eigenproduktionen kann man nicht verkaufen.');
  const v = sellValue(p);
  s.money += v; addStat(state, s, 'inc', 'Programmverkauf', v);
  s.koffer = s.koffer.filter(x => x !== pid);
  p.owner = null; p.price = priceOf(p);
  (p.kind === 'series' ? state.market.series : state.market.films).push(pid);
  return ok(`„${p.title}“ für ${fmtMoney(v)} verkauft.`);
}

export function kofferToArchive(state, sid, pid) {
  const s = state.stations[sid];
  if (!s.koffer.includes(pid)) return fail('Nicht im Koffer.');
  s.koffer = s.koffer.filter(x => x !== pid); s.archive.push(pid);
  return ok('Ins Archiv gelegt.');
}

export function archiveToKoffer(state, sid, pid) {
  const s = state.stations[sid];
  if (!s.archive.includes(pid)) return fail('Nicht im Archiv.');
  if (s.koffer.length >= MAX_KOFFER) return fail('Der Koffer ist voll.');
  const removed = removeFromFutureSchedule(state, s, pid);
  s.archive = s.archive.filter(x => x !== pid); s.koffer.push(pid);
  return ok(removed ? `In den Koffer gepackt – ${removed} geplante Ausstrahlung(en) wurden gestrichen.` : 'In den Koffer gepackt.');
}

function removeFromFutureSchedule(state, s, pid) {
  let n = 0;
  for (const d of Object.keys(s.schedule)) {
    const day = +d, sch = s.schedule[d];
    for (let i = 0; i < SLOTS; i++) {
      if (isLocked(state, day, i)) continue;
      if (sch.prog[i]?.pid === pid) { if (sch.prog[i].part === 0) n++; sch.prog[i] = null; }
      if (sch.ads[i]?.type === 'trailer' && sch.ads[i].pid === pid) sch.ads[i] = null;
    }
  }
  return n;
}

// ---- Werbung ----
export function takeContract(state, sid, cid) {
  const s = state.stations[sid];
  const idx = state.adOffers.findIndex(c => c.id === cid);
  if (idx < 0) return fail('Dieser Vertrag ist weg.');
  if (s.contracts.length >= MAX_CONTRACTS) return fail(`Mehr als ${MAX_CONTRACTS} Verträge gleichzeitig gehen nicht.`);
  const c = state.adOffers[idx];
  state.adOffers.splice(idx, 1);
  c.owner = sid; c.deadline = state.day + c.days - 1; c.taken = state.day;
  state.contracts[c.id] = c; s.contracts.push(c.id);
  return ok(`Vertrag mit ${c.company} unterschrieben.`);
}

export function cancelContract(state, sid, cid) {
  const s = state.stations[sid], c = state.contracts[cid];
  if (!c || c.owner !== sid) return fail('Kein eigener Vertrag.');
  s.money -= c.penalty; addStat(state, s, 'exp', 'Vertragsstrafen', c.penalty);
  s.image = clamp(s.image - 2, 0, 100);
  removeContract(state, s, cid);
  return ok(`Vertrag gekündigt. Strafe: ${fmtMoney(c.penalty)}.`);
}

export function removeContract(state, s, cid) {
  s.contracts = s.contracts.filter(x => x !== cid);
  for (const d of Object.keys(s.schedule)) {
    const sch = s.schedule[d];
    for (let i = 0; i < SLOTS; i++) if (sch.ads[i]?.type === 'ad' && sch.ads[i].cid === cid && !isLocked(state, +d, i, true)) sch.ads[i] = null;
  }
  delete state.contracts[cid];
}

// ---- Programmplanung ----
export function isLocked(state, day, slot, isAd = false) {
  if (day < state.day) return true;
  if (day > state.day) return false;
  return state.minute >= slotStart(slot) + (isAd ? 55 : 0);
}

export function blockStart(sch, slot) {
  const e = sch.prog[slot]; if (!e) return -1;
  return slot - e.part;
}

export function clearProg(state, sid, day, slot) {
  const s = state.stations[sid], sch = getDay(s, day);
  const e = sch.prog[slot]; if (!e) return ok('');
  const st = slot - e.part, p = state.programmes[e.pid];
  for (let k = 0; k < p.len; k++) if (isLocked(state, day, st + k)) return fail('Läuft schon – nicht mehr änderbar.');
  for (let k = 0; k < p.len; k++) if (st + k < SLOTS) sch.prog[st + k] = null;
  return ok('');
}

export function setProg(state, sid, day, slot, pid) {
  const s = state.stations[sid], p = state.programmes[pid];
  if (!s.archive.includes(pid)) return fail('Nur Programme aus dem Archiv können gesendet werden.');
  if (slot + p.len > SLOTS) return fail(`Zu lang: ${p.len} Std. passen hier nicht mehr hin.`);
  const sch = getDay(s, day);
  for (let k = 0; k < p.len; k++) if (isLocked(state, day, slot + k)) return fail('Dieser Sendeplatz ist schon vorbei.');
  // Filme dürfen nicht doppelt am selben Tag laufen (Serien schon)
  if (p.kind !== 'series' && sch.prog.some((e, i) => e && e.pid === pid && (i < slot || i >= slot + p.len)))
    return fail('Dieser Film läuft an diesem Tag schon.');
  for (let k = 0; k < p.len; k++) {
    const e = sch.prog[slot + k];
    if (e) { const r = clearProg(state, sid, day, slot + k); if (!r.ok) return r; }
  }
  for (let k = 0; k < p.len; k++) sch.prog[slot + k] = { pid, part: k };
  return ok('');
}

export function setAd(state, sid, day, slot, entry) {
  const s = state.stations[sid];
  if (isLocked(state, day, slot, true)) return fail('Dieser Werbeblock ist schon gelaufen.');
  const sch = getDay(s, day);
  if (entry?.type === 'ad') {
    const c = state.contracts[entry.cid];
    if (!c || c.owner !== sid) return fail('Kein gültiger Vertrag.');
    if (day > c.deadline) return fail('Da ist der Vertrag schon abgelaufen.');
  }
  if (entry?.type === 'trailer' && !s.archive.includes(entry.pid)) return fail('Trailer nur für Filme aus dem Archiv.');
  sch.ads[slot] = entry;
  return ok('');
}

// Geplante Spots eines Vertrags, die noch ausstehen
export function plannedSpots(state, s, cid) {
  let n = 0;
  for (const d of Object.keys(s.schedule)) {
    const sch = s.schedule[d];
    for (let i = 0; i < SLOTS; i++) if (sch.ads[i]?.type === 'ad' && sch.ads[i].cid === cid && !isLocked(state, +d, i, true)) n++;
  }
  return n;
}

// ---- Nachrichten ----
export function setNewsSub(state, sid, cat, lvl) {
  const s = state.stations[sid];
  s.news.subs[cat] = clamp(lvl, 0, 3);
  return ok(`${NEWS_CATS[cat].name}: Stufe ${lvl}`);
}

export function setNewsSlot(state, sid, idx, evId) {
  const s = state.stations[sid];
  if (evId === null) { s.news.show[idx] = null; return ok(''); }
  const ev = state.newsEvents.find(e => e.id === evId);
  if (!ev) return fail('Meldung nicht mehr verfügbar.');
  if (s.news.show.includes(evId)) return fail('Läuft schon in der Sendung.');
  s.news.paid ||= [];
  if (!s.news.paid.includes(evId)) {
    if (s.money < ev.price) return fail('Zu wenig Geld für die Meldung.');
    s.money -= ev.price; addStat(state, s, 'exp', 'Nachrichten', ev.price);
    s.news.paid.push(evId);
    if (s.news.paid.length > 60) s.news.paid.splice(0, 20);
  }
  s.news.show[idx] = evId;
  return ok('');
}

// ---- Senderkarte ----
export function buyTransmitter(state, sid, type, x, y) {
  const s = state.stations[sid];
  const q = transmitterQuote(s, type, x, y);
  if (q.gain < 50000) return fail('Hier gibt es kaum neue Zuschauer.');
  if (s.money < q.price) return fail('Nicht genug Geld für den Sender.');
  s.money -= q.price; addStat(state, s, 'exp', 'Sendetechnik', q.price);
  s.transmitters.push({ type, x, y, upkeep: q.upkeep, price: q.price });
  updateReach(s);
  return ok(`${TRANSMITTERS[type].name} gebaut! +${Math.round(q.gain / 1000).toLocaleString('de-DE')} Tsd. mögliche Zuschauer.`);
}

export function sellTransmitter(state, sid, idx) {
  const s = state.stations[sid];
  if (s.transmitters.length <= 1) return fail('Den letzten Sender kann man nicht verkaufen.');
  const t = s.transmitters[idx];
  const v = Math.round((t.price || 300000) * 0.4 / 1000) * 1000;
  s.money += v; addStat(state, s, 'inc', 'Senderverkauf', v);
  s.transmitters.splice(idx, 1); updateReach(s);
  return ok(`Sender verkauft für ${fmtMoney(v)}.`);
}

// ---- Bank ----
export const creditLimit = (s) => Math.round((800000 + s.reach * 0.12 + s.transmitters.length * 150000) / 50000) * 50000;
export function takeLoan(state, sid, amount) {
  const s = state.stations[sid];
  if (s.loan + amount > creditLimit(s)) return fail('So viel Kredit gibt Ihnen die Bank nicht.');
  s.loan += amount; s.money += amount;
  return ok(`Kredit über ${fmtMoney(amount)} aufgenommen.`);
}
export function repayLoan(state, sid, amount) {
  const s = state.stations[sid];
  amount = Math.min(amount, s.loan);
  if (s.money < amount) return fail('Dafür fehlt das Geld.');
  s.loan -= amount; s.money -= amount;
  return ok(`${fmtMoney(amount)} zurückgezahlt.`);
}

// ---- Auktion ----
export function placeBid(state, sid, idx) {
  const s = state.stations[sid], a = state.auction[idx];
  if (!a) return fail('Auktion beendet.');
  if (a.bidder === sid) return fail('Du bist schon Höchstbietender.');
  const nb = a.bidder === null ? a.bid : a.bid + a.step;
  if (s.money < nb) return fail('Dein Kontostand reicht für dieses Gebot nicht.');
  const prev = a.bidder;
  a.bid = nb; a.bidder = sid;
  if (prev === 0 && sid !== 0) msg(state, `Du wurdest bei „${state.programmes[a.pid].title}“ überboten!`, 'warn');
  return ok(`Gebot: ${fmtMoney(nb)}`);
}

// ---- Studio ----
export const BUDGETS = [
  { name: 'Sparflamme', cost: 60000, q: 0, days: 1 },
  { name: 'Solide', cost: 220000, q: 12, days: 2 },
  { name: 'Hochglanz', cost: 600000, q: 24, days: 3 },
];
export function productionCost(budgetIdx, starIdx) { return BUDGETS[budgetIdx].cost + STARS[starIdx].fee; }
export function startProduction(state, sid, typeId, budgetIdx, starIdx) {
  const s = state.stations[sid];
  if (s.productions.length >= 2) return fail('Das Studio ist ausgebucht (max. 2 Produktionen).');
  const cost = productionCost(budgetIdx, starIdx);
  if (s.money < cost) return fail('Zu wenig Geld für diese Produktion.');
  const t = SHOW_TYPES.find(x => x.id === typeId), b = BUDGETS[budgetIdx], st = STARS[starIdx];
  s.money -= cost; addStat(state, s, 'exp', 'Produktion', cost);
  const used = new Set(Object.values(state.programmes).map(p => p.title).concat(s.productions.map(p => p.title)));
  let title = R.pick(SHOW_TITLES[typeId]); let n = 2;
  const base = title; while (used.has(title)) title = `${base} ${n++}`;
  const appeal = clamp(Math.round(t.base + b.q + st.fame * 0.28 + R.gauss() * 12), 10, 99);
  s.productions.push({ typeId, title, ready: state.day + b.days, appeal, star: st.name, genre: t.genre });
  return ok(`Produktion „${title}“ mit ${st.name} gestartet. Fertig in ${b.days} Tag(en).`);
}

// ---- Statistik-Helfer ----
export function dayStats(s, day) {
  return (s.stats[day] ||= { viewers: Array(SLOTS).fill(0), share: Array(SLOTS).fill(0), titles: Array(SLOTS).fill(''), ads: Array(SLOTS).fill(null), inc: {}, exp: {}, newsQ: [] });
}
export function addStat(state, s, kind, key, v) {
  const st = dayStats(s, state.day);
  st[kind][key] = (st[kind][key] || 0) + v;
}
export function categoryLabel(g) { return genreName(g); }
