// Kernsimulation: Zeit, Quoten, Werbung, Nachrichten, Tagesabschluss
import { R } from './rng.js';
import { SLOTS, FIRST_HOUR, DAY_START, DAY_END, WATCH, GENRE_FIT, WEEKDAY_FACTOR, OTHER_CHANNELS, fmtMoney, fmtViewers, clamp } from './constants.js';
import { makeFilm, makeSeries, makeAd, newAuctionItems, priceOf, nextId, getMap } from './state.js';
import { getDay, dayStats, addStat, removeContract, absTime, slotStart, creditLimit } from './actions.js';
import { NEWS_TEMPLATES, NEWS_CATS, TREND_NEWS, CITIES, PEOPLE, TEAMS, COMPANIES, WEEKDAYS } from '../data/world.js';
import { GENRES } from '../data/programmes.js';
import { msg, bus } from './events.js';
import { bossDaily, bossHourCheck, bossTick } from './boss.js';

export const weekday = (day) => (day - 1) % 7;
export const weekdayName = (day) => WEEKDAYS[weekday(day)];

export function trendMult(state, genre) {
  let m = 1;
  for (const t of state.trends) if (t.genre === genre) m *= t.mult;
  return m;
}

// ---------------- Nachrichten ----------------
function fill(t) {
  const c = R.pick(CITIES).name; let c2 = R.pick(CITIES).name; if (c2 === c) c2 = CITIES[0].name === c ? CITIES[1].name : CITIES[0].name;
  const team = R.pick(TEAMS); let team2 = R.pick(TEAMS); if (team2 === team) team2 = TEAMS.find(x => x !== team);
  return t.replace('{stadt}', c).replace('{stadt2}', c2).replace('{person}', R.pick(PEOPLE)).replace('{team}', team)
    .replace('{team2}', team2).replace('{firma}', R.pick(COMPANIES)[0]).replace('{zahl}', R.int(2, 9))
    .replace('{tore}', `${R.int(1, 5)}:${R.int(0, 3)}`);
}

export function generateNews(state) {
  const t = absTime(state);
  let ev;
  if (R.chance(0.07)) {
    const [text, genre, mult, days] = R.pick(TREND_NEWS);
    if (!state.trends.some(x => x.genre === genre)) {
      state.trends.push({ genre, mult, until: state.day + days, text });
      msg(state, `Trend: ${text} (${GENRES[genre].name} ${mult > 1 ? 'gefragt' : 'unbeliebt'})`, 'trend');
    }
    ev = { cat: 'kultur', text, imp: R.int(45, 75) };
  } else {
    const [cat, text, a, b] = R.pick(NEWS_TEMPLATES);
    ev = { cat, text: fill(text), imp: R.int(a, b) };
  }
  ev.id = nextId(state); ev.t = t; ev.price = Math.round(ev.imp * 40 / 100) * 100;
  state.newsEvents.push(ev);
  for (const s of state.stations) {
    const lvl = s.news.subs[ev.cat] || 0;
    if (!lvl) continue;
    const p = [0, 0.6, 0.85, 1][lvl];
    if (!R.chance(p)) continue;
    state.newsPending.push({ sid: s.id, id: ev.id, at: t + [0, 180, 60, 0][lvl] + R.int(0, 15) });
  }
}

// Zum Spielstart liegen schon ein paar Meldungen vor
export function primeNews(state) {
  const save = state.minute;
  for (let k = 0; k < 6; k++) {
    state.minute = save - R.int(10, 300);
    generateNews(state);
  }
  state.minute = save;
  for (const d of state.newsPending) d.at = Math.min(d.at, absTime(state));
  deliverNews(state);
}

export function newsQuality(state, evId, t) {
  const ev = state.newsEvents.find(e => e.id === evId);
  if (!ev) return 0;
  const age = (t - ev.t) / 60;
  const fresh = clamp(1 - age / 20, 0, 1);
  return ev.imp * Math.pow(fresh, 0.8);
}

export function newsShowQuality(state, s, t) {
  let sum = 0; const cats = new Set();
  for (const id of s.news.show) {
    if (id === null) continue;
    sum += newsQuality(state, id, t);
    const ev = state.newsEvents.find(e => e.id === id); if (ev) cats.add(ev.cat);
  }
  const variety = cats.size >= 3 ? 1.1 : 1;
  return clamp(sum / 3 * variety, 0, 100);
}

function deliverNews(state) {
  const t = absTime(state);
  const rest = [];
  for (const d of state.newsPending) {
    if (d.at <= t) {
      const s = state.stations[d.sid];
      s.news.inbox.push({ id: d.id, arrived: t });
      if (s.isPlayer) bus.emit('news', d.id);
    } else rest.push(d);
  }
  state.newsPending = rest;
}

// ---------------- Quoten ----------------
export function attractiveness(state, s, day, slot, entry, opts = {}) {
  if (!entry) return { A: 0.02, testbild: true };
  if (!opts.forecast && s.sabotage?.some(x => x.day === day && x.slot === slot && x.kind === 'stoer')) return { A: 0.02, testbild: true, sabotage: true };
  const p = state.programmes[entry.pid];
  if (!p) return { A: 0.02, testbild: true };
  const base = 0.12 + 0.88 * (p.appeal / 100);
  const top = 0.3 + 0.7 * clamp(p.topical, 0, 1);
  const fit = GENRE_FIT[p.genre][slot] * trendMult(state, p.genre);
  const img = 0.7 + s.image / 100 * 0.6;
  let A = base * top * fit * img;
  if (entry.part > 0) A *= 1.04;                      // Zuschauer bleiben dran
  if (p.trailer && entry.part === 0) A *= 1 + p.trailer;
  if (p.kind === 'series') {
    const y = s.schedule[day - 1]?.prog[slot];
    if (y && y.pid === p.id) A *= 1.1;                 // Stammpublikum
  }
  if (p.kind === 'show') A *= 1.05;
  return { A, p };
}

export function computeHour(state, day, slot, forecastFor = null) {
  const wd = WEEKDAY_FACTOR[weekday(day)] * (weekday(day) >= 5 && slot < 3 ? 1.25 : 1);
  const t = day * 1440 + slotStart(slot);
  const res = state.stations.map(s => {
    const sch = s.schedule[day];
    const entry = sch?.prog[slot] || null;
    const a = attractiveness(state, s, day, slot, entry, { forecast: !!forecastFor });
    const nq = newsShowQuality(state, s, t);
    const nf = 0.85 + 0.3 * nq / 100;
    return { s, entry, A: a.A * nf, testbild: a.testbild, sabotage: a.sabotage, p: a.p, nq };
  });
  const sumA = res.reduce((x, r) => x + r.A, 0) + OTHER_CHANNELS;
  for (const r of res) {
    const noise = forecastFor ? 1 : 1 + R.gauss() * 0.06;
    r.viewers = Math.round(r.s.reach * WATCH[slot] * wd * (r.A / sumA) * noise);
  }
  return res;
}

// Prognose für den Planer (ohne Zufall, ohne Wissen über Konkurrenz: mittlere Annahme)
export function forecast(state, s, day, slot, pid) {
  const p = state.programmes[pid];
  const entry = { pid, part: 0 };
  const a = attractiveness(state, s, day, slot, entry, { forecast: true });
  const wd = WEEKDAY_FACTOR[weekday(day)] * (weekday(day) >= 5 && slot < 3 ? 1.25 : 1);
  const nf = 0.85 + 0.3 * newsShowQuality(state, s, absTime(state)) / 100;
  const A = a.A * nf;
  const sumA = A + 0.55 * 2 * 0.95 + OTHER_CHANNELS;
  return Math.round(s.reach * WATCH[slot] * wd * A / sumA);
}

function startHour(state, slot) {
  const day = state.day;
  const res = computeHour(state, day, slot);
  const total = res.reduce((a, r) => a + r.viewers, 0) || 1;
  state.live = { day, slot, entries: [] };
  for (const r of res) {
    const s = r.s, st = dayStats(s, day);
    st.viewers[slot] = r.viewers;
    st.share[slot] = r.viewers / total;
    st.newsQ.push(r.nq);
    let title = 'Testbild';
    if (r.sabotage) { title = 'Sendestörung!'; if (s.isPlayer) msg(state, 'Sabotage! Ein Störsender legt unser Programm lahm!', 'bad'); }
    else if (r.p) {
      const p = r.p;
      title = p.title;
      if (p.kind === 'series') title += ` (Folge ${p.epNext + 1})`;
      st.q ||= []; st.q.push(p.quality);
      if (p.kind === 'show' && r.viewers > (s.counters.showBest || 0)) s.counters.showBest = r.viewers;
      if (p.adult && slot < 6) { s.image = clamp(s.image - 0.8, 0, 100); }
      if (r.entry.part === p.len - 1) afterAiring(state, p, day);
    } else {
      s.counters.testbild++;
      if (s.isPlayer && slot >= 0) msg(state, `${String(FIRST_HOUR + slot).padStart(2, '0')}:00 – Wir senden nur ein Testbild!`, 'bad');
    }
    st.titles[slot] = title;
    if (r.viewers > s.counters.bestHour) s.counters.bestHour = r.viewers;
    state.live.entries.push({ sid: s.id, title, viewers: r.viewers, genre: r.p?.genre });
  }
  // Primetime-Sieg (20 Uhr)
  if (slot === 4) {
    const best = res.slice().sort((a, b) => b.viewers - a.viewers)[0];
    best.s.counters.primeWins++;
  }
  bossHourCheck(state, slot);
  bus.emit('hour', state.live);
}

function afterAiring(state, p, day) {
  p.aired++; p.lastAired = day; p.trailer = 0;
  if (p.kind === 'series') {
    p.epNext++;
    p.topical *= 0.94;
    if (p.epNext >= p.episodes) { p.epNext = 0; p.topical *= 0.55; }
  } else p.topical *= 0.5;
}

function adBreak(state, slot) {
  const day = state.day;
  for (const s of state.stations) {
    const sch = s.schedule[day]; if (!sch) continue;
    const e = sch.ads[slot]; if (!e) continue;
    const st = dayStats(s, day);
    const v = st.viewers[slot];
    if (e.type === 'trailer') {
      const p = state.programmes[e.pid];
      if (p && p.owner === s.id) p.trailer = Math.min(0.3, (p.trailer || 0) + 0.1);
      st.ads[slot] = { kind: 'trailer', ok: true };
      continue;
    }
    const c = state.contracts[e.cid];
    if (!c || c.owner !== s.id) continue;
    const primeOk = !c.prime || slot === 4 || slot === 5;
    if (v >= c.minViewers && primeOk) {
      c.done++;
      s.money += c.pay; addStat(state, s, 'inc', 'Werbung', c.pay);
      st.ads[slot] = { kind: 'ad', ok: true, name: c.company };
      if (c.done >= c.spots) {
        s.counters.contractsDone++;
        msg(state, `Vertrag mit ${c.company} komplett erfüllt!`, 'good', s.id);
        removeContract(state, s, c.id);
      }
    } else {
      c.failed++;
      st.ads[slot] = { kind: 'ad', ok: false, name: c.company };
      msg(state, `Werbespot für ${c.company} gescheitert: ${!primeOk ? 'nur zur Primetime erlaubt' : `nur ${fmtViewers(v)} statt ${fmtViewers(c.minViewers)} Zuschauer`}.`, 'bad', s.id);
      s.image = clamp(s.image - 0.3, 0, 100);
    }
  }
}

// ---------------- Zeit ----------------
export function advance(state, dMin) {
  if (state.gameOver) return;
  const target = state.minute + dMin;
  while (state.minute < target && !state.gameOver) {
    const nextWhole = Math.floor(state.minute) + 1;
    if (nextWhole > target) { state.minute = target; break; }
    state.minute = nextWhole;
    const m = state.minute;
    if (m >= state.nextNewsAt) { generateNews(state); state.nextNewsAt = m + R.int(25, 70); }
    if (state.newsPending.length) deliverNews(state);
    const h = Math.floor(m / 60), mm = m % 60;
    const slot = h - FIRST_HOUR;
    if (slot >= 0 && slot < SLOTS) {
      if (mm === 0) startHour(state, slot);
      if (mm === 55) adBreak(state, slot);
    }
    if (mm === 0) bossTick(state);
    if (mm === 30 && h % 3 === 0 && state.adOffers.length < 14) { state.adOffers.push(makeAd(state)); if (state.adOffers.length < 10) state.adOffers.push(makeAd(state)); }
    if (m >= DAY_END) { endDay(state); return 'dayEnd'; }
  }
}

// ---------------- Tagesabschluss ----------------
export function endDay(state) {
  const day = state.day;
  const report = { day, stations: [] };
  for (const s of state.stations) {
    const st = dayStats(s, day);
    // Kosten
    const staff = Math.round((22000 + s.reach * 0.0012) / 100) * 100;
    const subs = Object.entries(s.news.subs).reduce((a, [c, l]) => a + NEWS_CATS[c].cost[l], 0);
    const interest = Math.round(s.loan * 0.004);
    const overdraft = s.money < 0 ? Math.round(-s.money * 0.012) : 0;
    const costs = { 'Personal': staff, 'Senderunterhalt': s.upkeep, 'Nachrichtenagenturen': subs, 'Kreditzinsen': interest, 'Dispozinsen': overdraft };
    for (const [k, v] of Object.entries(costs)) if (v) { s.money -= v; addStat(state, s, 'exp', k, v); }
    // Image
    const q = st.q?.length ? st.q.reduce((a, b) => a + b, 0) / st.q.length : 30;
    const nq = st.newsQ.length ? st.newsQ.reduce((a, b) => a + b, 0) / st.newsQ.length : 0;
    const testbilder = st.titles.filter(t => t === 'Testbild').length;
    let dImg = (q - 48) / 20 + (nq - 30) / 25 - testbilder * 1.0 + (50 - s.image) * 0.04;
    s.image = clamp(s.image + clamp(dImg, -6, 6), 0, 100);
    if (nq >= 50) s.counters.fullNewsDays++;
    // Verträge: Fristen
    for (const cid of s.contracts.slice()) {
      const c = state.contracts[cid];
      if (c && day >= c.deadline && c.done < c.spots) {
        s.money -= c.penalty; addStat(state, s, 'exp', 'Vertragsstrafen', c.penalty);
        s.image = clamp(s.image - 3, 0, 100);
        msg(state, `Vertrag mit ${c.company} geplatzt! Strafe: ${fmtMoney(c.penalty)}.`, 'bad', s.id);
        removeContract(state, s, cid);
      }
    }
    // Produktionen fertig?
    for (const pr of s.productions.slice()) {
      if (pr.ready <= day + 1) {
        const p = { id: nextId(state), kind: 'show', title: pr.title, genre: pr.genre, year: state.year, len: 1,
          appeal: pr.appeal, quality: clamp(pr.appeal + R.int(-10, 10), 5, 99), maxTopical: 1, topical: 1, aired: 0,
          lastAired: -99, owner: s.id, adult: false, trailer: 0, star: pr.star };
        p.price = priceOf(p);
        state.programmes[p.id] = p; s.archive.push(p.id);
        s.productions = s.productions.filter(x => x !== pr);
        s.counters.productions++;
        msg(state, `Studio: „${p.title}“ ist fertig und liegt im Archiv!`, 'good', s.id);
      }
    }
    // Sabotage-Einträge aufräumen
    s.sabotage = (s.sabotage || []).filter(x => x.day > day);
    // Pleite?
    if (s.money < -Math.max(1500000, creditLimit(s) * 0.5)) s.negDays++; else s.negDays = 0;
    // alte Daten aufräumen
    for (const d of Object.keys(s.schedule)) if (+d < day - 1) delete s.schedule[d];
    for (const d of Object.keys(s.stats)) if (+d < day - 14) delete s.stats[d];
    s.news.inbox = s.news.inbox.filter(n => n.arrived > absTime(state) - 1440 * 2);
    report.stations.push({ sid: s.id, viewers: st.viewers.reduce((a, b) => a + b, 0), inc: { ...st.inc }, exp: { ...st.exp }, money: s.money, image: s.image });
  }
  // Tagessieger
  const sorted = report.stations.slice().sort((a, b) => b.viewers - a.viewers);
  report.winner = sorted[0].sid;
  const totalV = report.stations.reduce((a, b) => a + b.viewers, 0) || 1;
  state.history.push({ day, viewers: report.stations.map(r => r.viewers), share: report.stations.map(r => r.viewers / totalV),
    money: state.stations.map(s => s.money), image: state.stations.map(s => Math.round(s.image)), reach: state.stations.map(s => s.reach) });
  if (state.history.length > 120) state.history.shift();

  bossDaily(state, report);
  resolveAuctions(state);
  refreshMarket(state);

  // Aktualität erholt sich
  for (const p of Object.values(state.programmes)) {
    if (p.kind === 'series' || p.kind === 'film' || p.kind === 'show') p.topical = Math.min(p.maxTopical, p.topical + 0.07 * p.maxTopical);
    if (state.day % 20 === 0) p.maxTopical = Math.max(0.3, p.maxTopical - 0.01);
  }
  state.trends = state.trends.filter(t => t.until > day);
  state.newsEvents = state.newsEvents.filter(e => e.t > absTime(state) - 1440 * 2 || state.stations.some(s => s.news.show.includes(e.id)));
  if (day % 60 === 0) state.year++;
  // Spieler pleite?
  const p0 = state.stations[0];
  if (p0.negDays >= 3 && !state.gameOver) state.gameOver = { win: false, reason: 'Bankrott! Drei Tage tief in den roten Zahlen – die Bank hat den Sender übernommen.' };
  if (state.dayLimit && day >= state.dayLimit && !state.gameOver && state.mode === 'free') {
    const winner = state.stations.slice().sort((a, b) => score(state, b) - score(state, a))[0];
    state.gameOver = { win: winner.id === 0, reason: winner.id === 0 ? 'Die Spielzeit ist um – und dein Sender liegt vorn!' : `Die Spielzeit ist um. ${winner.name} hat am Ende die Nase vorn.`, final: true };
  }
  state.lastReport = report;
  state.day++;
  state.minute = DAY_START;
  state.nextNewsAt = DAY_START + R.int(10, 40);
  bus.emit('dayEnd', report);
  return report;
}

export function score(state, s) {
  const last7 = state.history.slice(-7);
  const share = last7.length ? last7.reduce((a, h) => a + h.share[s.id], 0) / last7.length : 0;
  return s.money - s.loan + s.reach * 0.05 + share * 5e6 + s.image * 20000;
}

function resolveAuctions(state) {
  const rest = [];
  for (const a of state.auction) {
    if (a.ends > state.day) { rest.push(a); continue; }
    const p = state.programmes[a.pid];
    if (a.bidder === null) { p.premium = false; p.price = priceOf(p); state.market.films.push(p.id); continue; }
    const s = state.stations[a.bidder];
    if (s.money < a.bid) {
      s.image = clamp(s.image - 4, 0, 100);
      msg(state, `Auktion „${p.title}“: Du konntest nicht bezahlen – peinlich!`, 'bad', s.id);
      p.price = priceOf(p); state.market.films.push(p.id); continue;
    }
    s.money -= a.bid; addStat(state, s, 'exp', 'Auktionen', a.bid);
    p.owner = s.id; s.archive.push(p.id); s.counters.auctionsWon++;
    msg(state, `Auktion gewonnen: „${p.title}“ für ${fmtMoney(a.bid)}! Der Film liegt im Archiv.`, 'good', s.id);
    if (s.id !== 0) msg(state, `${s.name} hat „${p.title}“ ersteigert (${fmtMoney(a.bid)}).`, 'info');
  }
  state.auction = rest;
  if (state.auction.length < 2 || R.chance(0.35)) newAuctionItems(state);
}

function refreshMarket(state) {
  const m = state.market;
  // fremde Käufer
  for (let k = 0; k < 3 && m.films.length > 8; k++) {
    const id = R.pick(m.films); m.films = m.films.filter(x => x !== id); delete state.programmes[id];
  }
  const want = R.int(13, 16);
  while (m.films.length < want) m.films.push(makeFilm(state, { newRelease: R.chance(0.3) }).id);
  if (R.chance(0.4) && m.series.length > 2) { const id = R.pick(m.series); m.series = m.series.filter(x => x !== id); delete state.programmes[id]; }
  while (m.series.length < 4) m.series.push(makeSeries(state).id);
  // Werbeangebote
  state.adOffers = state.adOffers.filter(() => R.chance(0.65));
  while (state.adOffers.length < 13) state.adOffers.push(makeAd(state));
  for (const id of m.films.concat(m.series)) { const p = state.programmes[id]; p.price = priceOf(p); }
}
