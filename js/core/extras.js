// Agentur Schattenmann (Sabotage) und Kantinen-Tratsch
import { R } from './rng.js';
import { clamp, fmtMoney, fmtViewers } from './constants.js';
import { msg } from './events.js';
import { addStat } from './actions.js';
import { GENRES } from '../data/programmes.js';

export const SABOTAGE = {
  geruecht: { name: 'Gerüchte streuen', cost: 150000, desc: 'Ein paar „Insider“ erzählen der Klatschpresse Unschönes. Image des Ziels sinkt deutlich.' },
  archiv:   { name: 'Archiv-Chaos', cost: 220000, desc: 'Ein „Praktikant“ vertauscht Etiketten im fremden Archiv. Drei Filme des Ziels verlieren an Wirkung.' },
  stoer:    { name: 'Störsender', cost: 350000, desc: 'Ein Kleinlaster mit seltsamer Antenne parkt vor dem Sendemast. Die nächste 20-Uhr-Sendung des Ziels fällt aus.' },
};

export function doSabotage(state, sid, targetSid, kind) {
  const s = state.stations[sid], t = state.stations[targetSid], k = SABOTAGE[kind];
  if (s.money < k.cost) return { ok: false, msg: 'Herr Schattenmann arbeitet nicht auf Pump.' };
  s.money -= k.cost; addStat(state, s, 'exp', 'Sonstiges', k.cost);
  if (kind === 'geruecht') t.image = clamp(t.image - 9, 0, 100);
  if (kind === 'archiv') {
    const films = R.shuffle(t.archive).slice(0, 3);
    for (const id of films) state.programmes[id].topical *= 0.5;
  }
  if (kind === 'stoer') {
    const day = state.minute < 20 * 60 ? state.day : state.day + 1;
    t.sabotage.push({ day, slot: 4, kind: 'stoer' });
  }
  if (t.isPlayer && kind !== 'stoer') msg(state, `Jemand hat uns sabotiert: ${k.name}!`, 'bad');
  const caught = R.chance(0.22);
  if (caught) {
    s.image = clamp(s.image - 12, 0, 100);
    s.boss.mood = clamp(s.boss.mood - 15, 0, 100);
    s.money -= 250000; addStat(state, s, 'exp', 'Sonstiges', 250000);
    msg(state, `Skandal! ${s.name} wurde bei einer Sabotage gegen ${t.name} erwischt (${k.name}).`, s.isPlayer ? 'bad' : 'info');
    if (s.isPlayer && s.boss.mood <= 0) state.gameOver = { win: false, reason: 'Der Sabotage-Skandal hat dich den Job gekostet.' };
    return { ok: true, msg: 'Das ging schief – Sie wurden erwischt! Image und Chef-Laune leiden, dazu 250.000 € Bußgeld.', caught };
  }
  return { ok: true, msg: 'Auftrag ausgeführt. Wir haben uns nie gesehen.' };
}

export function gossip(state) {
  const rivals = state.stations.filter(s => !s.isPlayer);
  const r = R.pick(rivals);
  const opts = [];
  const tm = state.minute < 20 * 60 ? state.day : state.day + 1;
  const e = r.schedule[tm]?.prog[4];
  if (e) opts.push(`Psst … ${r.name} zeigt ${tm === state.day ? 'heute' : 'morgen'} um 20 Uhr „${state.programmes[e.pid].title}“.`);
  else opts.push(`${r.name} hat für ${tm === state.day ? 'heute' : 'morgen'} Abend noch gar nichts geplant, sagt man.`);
  opts.push(r.money > 3e6 ? `${r.name} schwimmt im Geld. Die bieten bestimmt bei der Auktion mit.` : r.money < 0 ? `${r.name} ist pleite! Deren Buchhalter weint im Treppenhaus.` : `${r.name} muss gerade sparen, hab ich gehört.`);
  opts.push(r.boss.mood < 35 ? `Der Chef von ${r.name} tobt – ${r.manager} hat nichts zu lachen.` : `Bei ${r.name} herrscht gute Stimmung. Leider.`);
  if (state.trends.length) { const t = R.pick(state.trends); opts.push(`Alle reden über ${GENRES[t.genre].name}. ${t.mult > 1 ? 'Das wollen die Leute jetzt sehen!' : 'Davon haben die Leute die Nase voll.'}`); }
  else opts.push('Im Moment ist kein besonderer Trend in Sicht. Gute Filme laufen immer.');
  if (state.auction.length) { const a = R.pick(state.auction); opts.push(`Bei der Auktion gibt es „${state.programmes[a.pid].title}“. Das Ding ist ein Straßenfeger!`); }
  opts.push(`${r.name} hat zuletzt in der besten Stunde ${fmtViewers(r.counters.bestHour)} Zuschauer gehabt.`);
  return R.pick(opts);
}
