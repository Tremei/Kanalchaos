import { R, RNG, seedRNG } from './rng.js';
import { FILM_TITLES, SERIES, GENRES } from '../data/programmes.js';
import { COMPANIES, CITIES, NEWS_CATS } from '../data/world.js';
import { START_YEAR, STATION_COLORS, SLOTS, DAY_START, clamp } from './constants.js';

// ---------- Landkarte (fest, unabhängig vom Spielseed) ----------
export const MAP_W = 64, MAP_H = 40;
let _map = null;
export function getMap() {
  if (_map) return _map;
  const rng = new RNG(424242);
  const land = new Uint8Array(MAP_W * MAP_H);
  const pop = new Float32Array(MAP_W * MAP_H);
  // Landform: verrauschte Ellipse
  const noise = [];
  for (let k = 0; k < 9; k++) noise.push([rng.range(0, 6.28), rng.range(1, 4), rng.range(0.04, 0.12)]);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const dx = (x - 32) / 29, dy = (y - 20) / 18.5;
    const ang = Math.atan2(dy, dx);
    let r = 1;
    for (const [ph, fr, am] of noise) r += Math.sin(ang * fr + ph) * am;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < r * 0.93) land[y * MAP_W + x] = 1;
  }
  // Bevölkerung: Grundrauschen + Städte (Einheiten: Tausend)
  for (let i = 0; i < MAP_W * MAP_H; i++) if (land[i]) pop[i] = 3 + rng.next() * 9;
  for (const c of CITIES) {
    const spread = 1.2 + c.pop / 1400;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x; if (!land[i]) continue;
      const d2 = (x - c.x) ** 2 + (y - c.y) ** 2;
      pop[i] += c.pop * 1.5 / (2 * Math.PI * spread * spread) * Math.exp(-d2 / (2 * spread * spread));
    }
  }
  let total = 0; for (let i = 0; i < pop.length; i++) total += pop[i];
  _map = { land, pop, total: total * 1000 };
  return _map;
}

export const TRANSMITTERS = {
  klein: { name: 'Kleiner Sender', r: 4, base: 180000, upkeep: 2500 },
  gross: { name: 'Großer Sendemast', r: 7, base: 480000, upkeep: 6000 },
};

export function coverage(transmitters) {
  const m = getMap();
  const cov = new Uint8Array(MAP_W * MAP_H);
  for (const t of transmitters) {
    const r = TRANSMITTERS[t.type].r;
    for (let y = Math.max(0, t.y - r); y <= Math.min(MAP_H - 1, t.y + r); y++)
      for (let x = Math.max(0, t.x - r); x <= Math.min(MAP_W - 1, t.x + r); x++)
        if ((x - t.x) ** 2 + (y - t.y) ** 2 <= r * r + 0.5) cov[y * MAP_W + x] = 1;
  }
  let reach = 0;
  for (let i = 0; i < cov.length; i++) if (cov[i] && m.land[i]) reach += m.pop[i];
  return { cov, reach: Math.round(reach * 1000) };
}

export function transmitterQuote(station, type, x, y) {
  const before = coverage(station.transmitters).reach;
  const after = coverage([...station.transmitters, { type, x, y }]).reach;
  const gain = after - before;
  const price = Math.round((TRANSMITTERS[type].base + gain * 0.09) / 1000) * 1000;
  const upkeep = Math.round((TRANSMITTERS[type].upkeep + gain * 0.0015) / 100) * 100;
  return { gain, price, upkeep, after };
}

// ---------- Programme ----------
export function nextId(state) { return state.nextId++; }

export function priceOf(p) {
  if (p.kind === 'series') {
    const per = 9000 + p.appeal * p.appeal * 9 + p.quality * 200;
    return Math.round(per * p.episodes * (0.45 + 0.55 * p.maxTopical) / 1000) * 1000;
  }
  const base = 20000 + p.appeal * p.appeal * 36 + p.quality * 600;
  return Math.round(base * Math.pow(p.len, 0.7) * (0.4 + 0.6 * p.maxTopical) / 1000) * 1000;
}

function usedTitles(state) {
  return new Set(Object.values(state.programmes).map(p => p.title));
}

export function makeFilm(state, opts = {}) {
  const used = usedTitles(state);
  const genres = Object.keys(FILM_TITLES);
  let genre = opts.genre || R.pick(genres);
  let pool = FILM_TITLES[genre].filter(t => !used.has(t));
  let title;
  if (pool.length) title = R.pick(pool);
  else {
    // Fortsetzungen, wenn alle Titel vergeben sind
    const baseT = R.pick(FILM_TITLES[genre]);
    let n = 2; while (used.has(`${baseT} ${n}`)) n++;
    title = `${baseT} ${n}`;
  }
  const curYear = state.year;
  const age = opts.newRelease ? R.int(0, 1) : Math.floor(Math.abs(R.gauss()) * 30);
  const year = curYear - age;
  const maxTopical = clamp(1 - age * 0.018 - R.range(0, 0.1), 0.35, 1);
  const appeal = clamp(Math.round(opts.appeal ?? (R.gauss() * 34 + 52)), 8, 99);
  const quality = clamp(Math.round(appeal + R.gauss() * 30), 5, 99);
  const len = genre === 'trick' || genre === 'doku' ? R.pick([1, 1, 2]) : R.pick([1, 2, 2, 2, 3]);
  const p = {
    id: nextId(state), kind: 'film', title, genre, year, len, appeal, quality,
    maxTopical, topical: maxTopical, aired: 0, lastAired: -99, owner: null,
    adult: genre === 'erotik' || (genre === 'horror' && appeal > 40), trailer: 0, premium: !!opts.premium,
  };
  p.price = priceOf(p);
  state.programmes[p.id] = p;
  return p;
}

export function makeSeries(state) {
  const used = usedTitles(state);
  const pool = SERIES.filter(s => !used.has(s[0]));
  let t, g, eps;
  if (pool.length) [t, g, eps] = R.pick(pool);
  else { const s = R.pick(SERIES); let n = 2; while (used.has(`${s[0]} – Staffel ${n}`)) n++; t = `${s[0]} – Staffel ${n}`; g = s[1]; eps = s[2]; }
  const age = Math.floor(Math.abs(R.gauss()) * 14);
  const appeal = clamp(Math.round(R.gauss() * 26 + 52), 15, 95);
  const p = {
    id: nextId(state), kind: 'series', title: t, genre: g, year: state.year - age, len: 1,
    appeal, quality: clamp(Math.round(appeal + R.gauss() * 25), 5, 99), episodes: eps, epNext: 0,
    maxTopical: clamp(1 - age * 0.02, 0.4, 1), topical: 0, aired: 0, lastAired: -99, owner: null,
    adult: g === 'horror', trailer: 0,
  };
  p.topical = p.maxTopical;
  p.price = priceOf(p);
  state.programmes[p.id] = p;
  return p;
}

// ---------- Werbeverträge ----------
export function refReach(state) {
  const r = state.stations.map(s => s.reach).sort((a, b) => a - b);
  return r[Math.floor(r.length / 2)];
}

export function makeAd(state, scale = 1) {
  const [company, product] = R.pick(COMPANIES);
  const ref = refReach(state);
  const lvl = Math.pow(R.next(), 2.0);                // eher kleine Verträge
  let minV = ref * (0.005 + lvl * 0.11) * scale;
  minV = Math.max(20000, Math.round(minV / 10000) * 10000);
  const spots = R.int(1, 6);
  const rate = R.range(0.32, 0.48) * (1 + lvl * 0.25);
  const pay = Math.round(minV * rate / 500) * 500;
  const c = {
    id: nextId(state), company, product, minViewers: minV, spots, done: 0, failed: 0,
    pay, penalty: Math.round(pay * spots * 0.5 / 1000) * 1000,
    days: spots + R.int(1, 4), deadline: null, owner: null,
    prime: R.chance(0.15) && minV > ref * 0.05,     // nur 20–22 Uhr
  };
  return c;
}

// ---------- Neues Spiel ----------
export function newStation(id, opts) {
  return {
    id, name: opts.name, short: opts.short, colorIdx: opts.colorIdx, isPlayer: !!opts.isPlayer,
    manager: opts.manager, money: opts.money, loan: 0, image: 50,
    transmitters: [], reach: 0, upkeep: 0,
    archive: [], koffer: [], contracts: [], schedule: {},
    news: { subs: { politik: 1, wirtschaft: 1, kultur: 0, sport: 1, technik: 0, klatsch: 1 }, inbox: [], show: [null, null, null] },
    boss: { mood: 60, task: null, summon: null, lastTalk: 0 },
    productions: [], negDays: 0, sabotage: [], stats: {},
    ai: opts.ai || null,
    counters: { filmsBought: 0, showBest: 0, auctionsWon: 0, productions: 0, contractsDone: 0, bestHour: 0, primeWins: 0, fullNewsDays: 0, testbild: 0 },
  };
}

export function emptyDay() {
  return { prog: Array(SLOTS).fill(null), ads: Array(SLOTS).fill(null) };
}

export function createGame(opt) {
  const seed = opt.seed ?? (Date.now() & 0x7fffffff);
  seedRNG(seed);
  const state = {
    version: 2, mode: opt.mode || 'free', missionId: opt.missionId || null,
    day: 1, minute: DAY_START, year: START_YEAR,
    difficulty: opt.difficulty || 'normal', dayLimit: opt.dayLimit || 0,
    nextId: 1, programmes: {}, contracts: {},
    market: { films: [], series: [] }, adOffers: [], auction: [],
    newsEvents: [], newsPending: [], nextNewsAt: DAY_START + 30,
    trends: [], messages: [], history: [], live: null, lastReport: null,
    settings: { pauseInRooms: !!opt.pauseInRooms },
    stations: [], rngS: 0, gameOver: null, campaign: null, flags: {},
    log: [],
  };
  const diff = { leicht: 0.8, normal: 1, schwer: 1.25 }[state.difficulty];
  const startMoney = opt.startMoney ?? 1500000;
  const aiNames = [
    { name: 'TeleTotal', short: 'TT', manager: 'Viktor Vielfraß', style: 'quote' },
    { name: 'Flimmer 24', short: 'F24', manager: 'Sabine Säge', style: 'sparsam' },
    { name: 'Kanal Krawall', short: 'KK', manager: 'Bernd Blender', style: 'risiko' },
  ];
  const usedColors = [opt.colorIdx ?? 0];
  const aiCols = [0, 1, 2, 3].filter(c => !usedColors.includes(c));
  state.stations.push(newStation(0, { name: opt.stationName || 'Kanal 7', short: opt.short || 'K7', colorIdx: opt.colorIdx ?? 0,
    isPlayer: true, manager: opt.playerName || 'Toni', money: startMoney }));
  for (let i = 0; i < 2; i++) {
    const a = aiNames[(i + (opt.aiShift || 0)) % aiNames.length];
    state.stations.push(newStation(i + 1, { name: a.name, short: a.short, colorIdx: aiCols[i], manager: a.manager,
      money: Math.round(startMoney * diff),
      ai: { style: a.style, skill: diff, task: null, plan: [], waitUntil: 0, needArchive: false } }));
  }
  // Start-Sender in verschiedenen Großstädten
  const pc = opt.startCity || CITIES[1];
  const big = CITIES.slice(0, 6).filter(c => c !== pc && c.name !== pc.name);
  const starts = [pc, big[0], big.find(c => c.name === 'Sonnhausen') || big[1]];
  if (starts[2] === starts[1]) starts[2] = big[1];
  state.stations.forEach((s, i) => {
    const c = starts[i];
    s.transmitters.push({ type: 'gross', x: c.x, y: c.y, upkeep: 9000 });
    updateReach(s);
  });
  if (opt.loan) { state.stations[0].loan = opt.loan; }
  if (opt.playerReachBonus) {
    const s = state.stations[0];
    s.transmitters.push({ type: 'klein', x: CITIES[9].x, y: CITIES[9].y, upkeep: 4000 });
    updateReach(s);
  }

  // Startarchiv: ein paar mäßige Filme für jeden Sender
  for (const s of state.stations) {
    const n = opt.startFilms ?? 6;
    for (let k = 0; k < n; k++) {
      const p = makeFilm(state, { appeal: R.range(25, 55) });
      p.owner = s.id; s.archive.push(p.id);
    }
    const ser = makeSeries(state); ser.appeal = Math.min(ser.appeal, 50); ser.price = priceOf(ser); ser.owner = s.id; s.archive.push(ser.id);
  }
  // Markt
  for (let k = 0; k < 14; k++) state.market.films.push(makeFilm(state).id);
  for (let k = 0; k < 4; k++) state.market.series.push(makeSeries(state).id);
  for (let k = 0; k < 10; k++) state.adOffers.push(makeAd(state));
  // Auktion
  newAuctionItems(state);
  state.rngS = R.s;
  return state;
}

export function updateReach(s) {
  s.reach = coverage(s.transmitters).reach;
  s.upkeep = s.transmitters.reduce((a, t) => a + (t.upkeep || 0), 0);
}

export function newAuctionItems(state) {
  const n = R.int(1, 3);
  for (let k = 0; k < n; k++) {
    const p = makeFilm(state, { appeal: R.range(74, 98), newRelease: R.chance(0.7), premium: true });
    const start = Math.round(p.price * 0.55 / 10000) * 10000;
    state.auction.push({ pid: p.id, bid: start, bidder: null, ends: state.day + R.int(1, 2), step: Math.max(10000, Math.round(start * 0.08 / 10000) * 10000) });
  }
}

export function stationColor(s) { return STATION_COLORS[s.colorIdx]; }
export const genreName = (g) => GENRES[g]?.name || g;
