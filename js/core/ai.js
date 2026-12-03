// KI-Konkurrenten: laufen durchs Haus und handeln in den Räumen
import { R } from './rng.js';
import { MAX_KOFFER, SLOTS } from './constants.js';
import { buyProgramme, kofferToArchive, takeContract, placeBid, setNewsSub, setNewsSlot, buyTransmitter, takeLoan, repayLoan, absTime, startProduction, creditLimit } from './actions.js';
import { planDay, scheduleFilled } from './planner.js';
import { newsQuality } from './sim.js';
import { transmitterQuote, MAP_W, MAP_H, getMap } from './state.js';
import { goToRoom, leaveRoom } from './world.js';
import { doSabotage } from './extras.js';
import { NEWS_CATS } from '../data/world.js';

function typicalViewers(s) {
  const days = Object.values(s.stats).slice(-2);
  if (!days.length) return s.reach * 0.06;
  const all = days.flatMap(d => d.viewers).filter(v => v > 0).sort((a, b) => a - b);
  return all.length ? all[Math.floor(all.length * 0.6)] : s.reach * 0.06;
}

function usableFilms(state, s) {
  return s.archive.filter(id => state.programmes[id].topical > 0.35).length;
}

function chooseNext(state, s) {
  const ai = s.ai, t = absTime(state);
  const h = state.minute / 60;
  const c = [];
  if (s.koffer.length) c.push(['archiv', 100]);
  const fToday = scheduleFilled(state, s, state.day), fTom = scheduleFilled(state, s, state.day + 1);
  if (h >= 14 ? fTom < 0.9 : fToday < 0.9) c.push(['buero', 80]);
  if (s.contracts.length < 5) c.push(['werbung', 60 + (5 - s.contracts.length) * 5]);
  if (usableFilms(state, s) < 14 && s.money > 400000) c.push(['filmhandel', 55]);
  if (state.auction.length && s.money > 1500000) c.push(['auktion', 30 * ai.skill]);
  if (t - (ai.lastNews || 0) > 240) c.push(['news', 45]);
  if (s.money > 2000000 && R.chance(0.6)) c.push(['technik', 35]);
  if (s.money < -200000 || (s.loan > 0 && s.money > 2500000)) c.push(['bank', 50]);
  if (s.money > 2000000 && s.productions.length === 0 && R.chance(0.3)) c.push(['studio', 15]);
  if (ai.style === 'risiko' && R.chance(0.08) && s.money > 1500000) c.push(['agentur', 20]);
  c.push(['kantine', 6], ['statistik', 4], ['chef', 5]);
  // kürzlich besuchte Räume abwerten, damit die KI nicht im Kreis läuft
  ai.lastVisit ||= {};
  for (const x of c) { const lv = ai.lastVisit[x[0]]; if (lv !== undefined && t - lv < 150) x[1] *= 0.15; }
  c.sort((a, b) => b[1] - a[1]);
  if (R.chance(0.75)) return c[0][0];
  const tot = c.reduce((a, x) => a + x[1], 0); let r = R.next() * tot;
  for (const x of c) { r -= x[1]; if (r <= 0) return x[0]; }
  return c[0][0];
}

const roomFor = (s, kind) => ['buero', 'archiv', 'news', 'chef'].includes(kind) ? `${kind}${s.id}` : kind;

export function aiUpdate(state, world) {
  for (const s of state.stations) {
    if (s.isPlayer) continue;
    const a = world.byId['p' + s.id];
    const t = absTime(state);
    if (a.state === 'inRoom') {
      if (t >= (a.stayUntil || 0)) { leaveRoom(world, a); a.state = 'idle'; }
      else continue;
    }
    if (a.state === 'idle') {
      if (state.minute > 24.5 * 60) continue;      // Feierabend
      const next = chooseNext(state, s);
      goToRoom(world, a, roomFor(s, next));
    }
  }
}

export function aiEnter(state, s, roomId, agent) {
  const kind = roomId.replace(/\d$/, '');
  (s.ai.lastVisit ||= {})[kind] = absTime(state);
  agent.stayUntil = absTime(state) + R.int(15, 40);
  const ai = s.ai;
  switch (kind) {
    case 'archiv': for (const id of s.koffer.slice()) kofferToArchive(state, s.id, id); break;
    case 'filmhandel': aiBuyFilms(state, s); break;
    case 'werbung': aiContracts(state, s); break;
    case 'buero':
      for (const d of [state.day, state.day + 1, state.day + 2]) planDay(state, s.id, d);
      break;
    case 'news': aiNews(state, s); ai.lastNews = absTime(state); break;
    case 'auktion': aiAuction(state, s); break;
    case 'technik': aiTransmitter(state, s); break;
    case 'bank':
      if (s.money < -200000) takeLoan(state, s.id, Math.min(creditLimit(s) - s.loan, Math.round(-s.money / 100000 + 5) * 100000));
      else if (s.loan > 0 && s.money > 2500000) repayLoan(state, s.id, Math.min(s.loan, s.money - 1500000));
      break;
    case 'studio':
      if (s.money > 2000000) startProduction(state, s.id, R.pick(['quiz', 'spiel', 'comedy', 'krimi']), R.int(1, 2), R.int(0, 7));
      break;
    case 'agentur': {
      const leader = state.stations.filter(x => x.id !== s.id).sort((a, b) => b.image - a.image)[0];
      doSabotage(state, s.id, leader.id, R.pick(['geruecht', 'archiv', 'stoer']));
      break;
    }
  }
}

function aiBuyFilms(state, s) {
  const reserve = 600000 * (s.ai.style === 'sparsam' ? 1.6 : 1);
  const offers = state.market.films.concat(state.market.series).map(id => state.programmes[id])
    .filter(p => p.owner === null)
    .map(p => ({ p, v: (p.appeal * (0.3 + 0.7 * p.topical) * (p.kind === 'series' ? p.episodes * 0.5 : p.len)) / (p.price / 100000 + 0.5) }))
    .sort((a, b) => b.v - a.v);
  let bought = 0;
  for (const { p } of offers) {
    if (s.koffer.length >= MAX_KOFFER || bought >= 4) break;
    if (s.money - p.price < reserve) continue;
    if (p.adult && s.ai.style === 'sparsam') continue;
    if (buyProgramme(state, s.id, p.id).ok) bought++;
  }
}

function aiContracts(state, s) {
  const tv = typicalViewers(s);
  const offers = state.adOffers.slice().filter(c => c.minViewers < tv * (s.ai.style === 'risiko' ? 1.3 : 1.05))
    .sort((a, b) => (b.pay * b.spots) - (a.pay * a.spots));
  let taken = 0;
  for (const c of offers) {
    if (s.contracts.length >= 6 || taken >= 2) break;
    const load = s.contracts.reduce((a, id) => a + (state.contracts[id].spots - state.contracts[id].done), 0);
    if (load + c.spots > 14) continue;
    if (takeContract(state, s.id, c.id).ok) taken++;
  }
}

function aiNews(state, s) {
  const rich = s.money > 2000000;
  for (const cat of Object.keys(NEWS_CATS)) setNewsSub(state, s.id, cat, rich ? 2 : (['politik', 'sport', 'wirtschaft'].includes(cat) ? 1 : 0) + (s.money > 800000 ? 1 : 0));
  const t = absTime(state);
  const cand = s.news.inbox.map(n => ({ id: n.id, q: newsQuality(state, n.id, t + 120) })).sort((a, b) => b.q - a.q).slice(0, 3);
  cand.forEach((c, i) => setNewsSlot(state, s.id, i, c.id));
}

function aiAuction(state, s) {
  state.auction.forEach((a, i) => {
    const p = state.programmes[a.pid];
    const value = p.price * (s.ai.style === 'risiko' ? 1.35 : s.ai.style === 'sparsam' ? 0.95 : 1.15) * s.ai.skill;
    const next = a.bidder === null ? a.bid : a.bid + a.step;
    if (a.bidder !== s.id && next < value && s.money - next > 500000) placeBid(state, s.id, i);
  });
}

function aiTransmitter(state, s) {
  const m = getMap();
  let best = null;
  for (let k = 0; k < 80; k++) {
    const x = R.int(2, MAP_W - 3), y = R.int(2, MAP_H - 3);
    if (!m.land[y * MAP_W + x]) continue;
    const type = R.chance(0.5) ? 'gross' : 'klein';
    const q = transmitterQuote(s, type, x, y);
    const ratio = q.gain / q.price;
    if (q.price < s.money - 1200000 && (!best || ratio > best.ratio)) best = { x, y, type, ratio, q };
  }
  if (best && best.ratio > 3.2) buyTransmitter(state, s.id, best.type, best.x, best.y);
}

// Nachts: KI plant notfalls auf den letzten Drücker
export function aiNightly(state) {
  for (const s of state.stations) {
    if (s.isPlayer) continue;
    for (const id of s.koffer.slice()) kofferToArchive(state, s.id, id);
    planDay(state, s.id, state.day);
    if (s.money < -500000) takeLoan(state, s.id, Math.max(0, Math.min(creditLimit(s) - s.loan, 1500000)));
    // Notfall: keine Pleite der KI – stattdessen Rettung durch den Konzern
    if (s.negDays >= 2) { s.money += 2000000; s.negDays = 0; s.image = Math.max(0, s.image - 10); }
  }
}
