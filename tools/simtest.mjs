import { createGame } from '../js/core/state.js';
import { advance } from '../js/core/sim.js';
import { createWorld, updateWorld } from '../js/core/world.js';
import { aiUpdate, aiEnter, aiNightly } from '../js/core/ai.js';
import { fmtMoney, fmtViewers } from '../js/core/constants.js';
const days = +process.argv[2] || 30;
const state = createGame({ seed: +process.argv[3] || 7 });
const p = state.stations[0];
p.isPlayer = false; p.ai = { style: 'quote', skill: 1, plan: [] };
const world = createWorld(state);
world.byId.p0.state = 'idle'; world.byId.p0.visible = true;
world.onEnter = (a, room) => { if (a.sid !== null) aiEnter(state, state.stations[a.sid], room, a); };
let guard = 0;
while (state.day <= days && guard++ < 1e7) {
  // aiUpdate skips isPlayer; p0 now AI
  aiUpdate(state, world);
  updateWorld(world, 0.5);
  const r = advance(state, 0.5);
  if (r === 'dayEnd') {
    aiNightly(state);
    const h = state.history.at(-1);
    if (h.day % 5 === 0 || h.day === 1) console.log(`Tag ${h.day}: ` + state.stations.map((s, i) => `${s.short} ${fmtViewers(h.viewers[i])} ${(h.share[i]*100).toFixed(0)}% ${fmtMoney(s.money)} img${Math.round(s.image)} reach${(s.reach/1e6).toFixed(1)}M arch${s.archive.length} con${s.contracts.length} done${s.counters.contractsDone}`).join(' | '));
  }
}
const st = state.stations[0].stats[days];
console.log('Day', days, 'viewers per slot', st?.viewers.map(v=>Math.round(v/1000)));
console.log('inc', st?.inc, 'exp', st?.exp);
console.log('msgs', state.messages.length, 'gameOver', state.gameOver);
for (const s of state.stations) {
  const st = s.stats[days];
  const q = st.q ? st.q.reduce((a,b)=>a+b,0)/st.q.length : 0;
  const nq = st.newsQ.reduce((a,b)=>a+b,0)/st.newsQ.length;
  console.log(s.short, 'q', q.toFixed(0), 'nq', nq.toFixed(0), st.titles.join(' / '), 'inbox', s.news.inbox.length, 'show', s.news.show);
}
for (const s of state.stations) { const st = s.stats[days]; console.log(s.short, 'inc', JSON.stringify(st.inc), 'exp', JSON.stringify(st.exp)); }
console.log('offers minV', state.adOffers.map(c=>Math.round(c.minViewers/1000)+'k/'+c.spots+'x'+Math.round(c.pay/1000)+'k').join(' '));
