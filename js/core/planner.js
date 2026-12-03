// Automatische Programmplanung (für KI und den „Autoplan“-Knopf)
import { SLOTS, clamp } from './constants.js';
import { getDay, isLocked, setProg, setAd, plannedSpots } from './actions.js';
import { forecast } from './sim.js';

const PRIORITY = [4, 5, 3, 6, 2, 7, 1, 0, 8];

export function planDay(state, sid, day, opts = {}) {
  const s = state.stations[sid];
  const sch = getDay(s, day);
  const used = new Set(sch.prog.filter(Boolean).map(e => e.pid));
  const near = new Set();
  for (const d of [day - 1, day + 1]) s.schedule[d]?.prog.forEach(e => e && near.add(e.pid));
  if (!opts.adsOnly) {
    for (const slot of PRIORITY) {
      if (sch.prog[slot] || isLocked(state, day, slot)) continue;
      let best = null, bestScore = -1;
      for (const pid of s.archive) {
        const p = state.programmes[pid];
        if (used.has(pid) && p.kind !== 'series') continue;
        if (p.kind === 'series' && used.has(pid)) continue;
        // passt die Länge?
        let fits = slot + p.len <= SLOTS;
        for (let k = 0; fits && k < p.len; k++) if (sch.prog[slot + k] || isLocked(state, day, slot + k)) fits = false;
        if (!fits) continue;
        let sc = forecast(state, s, day, slot, pid) / p.len * (p.len > 1 ? 1.05 : 1);
        if (near.has(pid) && p.kind !== 'series') sc *= 0.55;
        if (p.adult && slot < 6) sc *= 0.3;
        if (p.topical < 0.25) sc *= 0.7;
        if (sc > bestScore) { bestScore = sc; best = p; }
      }
      if (best) { setProg(state, sid, day, slot, best.id); used.add(best.id); }
    }
    // Lücken notfalls mit Wiederholungen füllen (lieber Wiederholung als Testbild)
    for (let slot = 0; slot < SLOTS; slot++) {
      if (sch.prog[slot] || isLocked(state, day, slot)) continue;
      let best = null, bestScore = -1;
      for (const pid of s.archive) {
        const p = state.programmes[pid];
        if (p.len !== 1 && !(slot + p.len <= SLOTS && [...Array(p.len).keys()].every(k => !sch.prog[slot + k] && !isLocked(state, day, slot + k)))) continue;
        if (p.kind !== 'series' && sch.prog.some(e => e && e.pid === pid)) continue;
        const sc = forecast(state, s, day, slot, pid) / p.len;
        if (sc > bestScore) { bestScore = sc; best = p; }
      }
      if (best) setProg(state, sid, day, slot, best.id);
    }
  }
  planAds(state, sid, day, opts.margin ?? 0.85);
}

export function expectedViewers(state, s, day, slot) {
  const e = s.schedule[day]?.prog[slot];
  if (!e) return 0;
  return forecast(state, s, day, slot - e.part, e.pid);
}

export function planAds(state, sid, day, margin = 0.85) {
  let placed = 0;
  const s = state.stations[sid];
  const sch = getDay(s, day);
  const order = [...Array(SLOTS).keys()].sort((a, b) => expectedViewers(state, s, day, b) - expectedViewers(state, s, day, a));
  for (const slot of order) {
    if (sch.ads[slot] || isLocked(state, day, slot, true)) continue;
    const v = expectedViewers(state, s, day, slot);
    if (!v) continue;
    let best = null, bestSc = -1;
    for (const cid of s.contracts) {
      const c = state.contracts[cid];
      if (!c || c.deadline < day) continue;
      if (c.prime && slot !== 4 && slot !== 5) continue;
      const need = c.spots - c.done - plannedSpots(state, s, cid);
      if (need <= 0) continue;
      if (c.minViewers > v * margin) continue;
      const urgency = 1 + 1 / (1 + c.deadline - day);
      const sc = c.pay * urgency * (c.minViewers / v + 0.3);
      if (sc > bestSc) { bestSc = sc; best = c; }
    }
    if (best && setAd(state, sid, day, slot, { type: 'ad', cid: best.id }).ok) placed++;
  }
  return placed;
}

export function scheduleFilled(state, s, day) {
  const sch = s.schedule[day];
  if (!sch) return 0;
  return sch.prog.filter(Boolean).length / SLOTS;
}
