// Der Senderchef: Laune, Aufträge, Vorladungen
import { R } from './rng.js';
import { GENRES } from '../data/programmes.js';
import { clamp, fmtMoney, fmtViewers, SLOTS } from './constants.js';
import { msg } from './events.js';
import { absTime, dayStats } from './actions.js';

export const BOSS_NAME = 'Direktor Hagen Wolkenbruch';

export function moodText(m) {
  if (m >= 85) return 'strahlt wie ein Honigkuchenpferd';
  if (m >= 65) return 'ist bester Laune';
  if (m >= 45) return 'ist zufrieden';
  if (m >= 30) return 'grummelt vor sich hin';
  if (m >= 15) return 'ist stinksauer';
  return 'hat die Kündigung schon im Drucker';
}

function changeMood(state, s, d, why) {
  s.boss.mood = clamp(s.boss.mood + d, 0, 100);
  if (s.isPlayer && why) msg(state, `Chef: ${why} (Laune ${d > 0 ? '+' : ''}${d})`, d > 0 ? 'good' : 'bad');
  if (s.isPlayer && s.boss.mood <= 0 && !state.gameOver) {
    state.gameOver = { win: false, reason: `${BOSS_NAME} hat dich gefeuert! „Räumen Sie Ihren Schreibtisch – sofort!“` };
  }
}

export function newTask(state, s) {
  const d = state.day;
  const recentBest = Math.max(...(Object.values(s.stats).flatMap(st => st.viewers)), 100000);
  const genres = Object.keys(GENRES).filter(g => !['erotik', 'show', 'horror'].includes(g));
  const types = ['genre', 'viewers', 'rank', 'noAdult', 'money', 'news'];
  const type = R.pick(types);
  let t;
  switch (type) {
    case 'genre': { const g = R.pick(genres); const slot = R.pick([3, 4, 5]);
      t = { type, genre: g, day: d + 1, slot, text: `Morgen um ${16 + slot}:00 Uhr will ich einen Film aus dem Genre ${GENRES[g].name} sehen!` }; break; }
    case 'viewers': { const amt = Math.round(recentBest * R.range(1.0, 1.25) / 10000) * 10000;
      t = { type, amount: amt, day: d + 1, text: `Morgen will ich in irgendeiner Stunde mindestens ${fmtViewers(amt)} Zuschauer sehen!` }; break; }
    case 'rank': t = { type, day: d + 1, text: 'Morgen müssen wir den ganzen Tag über mehr Zuschauer haben als die Konkurrenz!' }; break;
    case 'noAdult': t = { type, day: d + 3, text: 'Bis einschließlich übermorgen keine Erotik- und keine harten Horrorfilme! Der Aufsichtsrat schaut zu.' }; break;
    case 'money': { const amt = Math.max(500000, Math.round((s.money + 600000) / 100000) * 100000);
      t = { type, amount: amt, day: d + 4, text: `In vier Tagen will ich mindestens ${fmtMoney(amt)} auf dem Konto sehen!` }; break; }
    case 'news': t = { type, day: d + 1, text: 'Morgen will ich eine ordentliche Nachrichtensendung! Alle drei Meldungen, frisch und wichtig.' }; break;
  }
  t.from = d; t.failed = false;
  s.boss.task = t;
  return t;
}

// stündliche Prüfungen (z.B. Genre-Auftrag, Erotik-Verbot)
export function bossHourCheck(state, slot) {
  for (const s of state.stations) {
    const t = s.boss.task; if (!t) continue;
    const e = s.schedule[state.day]?.prog[slot];
    const p = e ? state.programmes[e.pid] : null;
    if (t.type === 'genre' && t.day === state.day && t.slot === slot) {
      if (p && p.genre === t.genre) taskDone(state, s); else taskFailed(state, s);
    }
    if (t.type === 'noAdult' && state.day <= t.day && p && p.adult) taskFailed(state, s);
    if (t.type === 'viewers' && t.day === state.day) {
      const v = dayStats(s, state.day).viewers[slot];
      if (v >= t.amount) taskDone(state, s);
    }
  }
}

function taskDone(state, s) {
  changeMood(state, s, 15, 'Auftrag erfüllt – „Na also, geht doch!“');
  s.money += 50000;
  if (s.isPlayer) msg(state, 'Prämie vom Chef: 50.000 €', 'good');
  s.boss.task = null;
}
function taskFailed(state, s) {
  changeMood(state, s, -15, 'Auftrag nicht erfüllt – „Sie enttäuschen mich!“');
  s.boss.task = null;
}

export function bossDaily(state, report) {
  const order = report.stations.slice().sort((a, b) => b.viewers - a.viewers).map(r => r.sid);
  for (const s of state.stations) {
    const rank = order.indexOf(s.id);
    let d = rank === 0 ? 3 : rank === 2 ? -3 : 0;
    if (s.money < 0) d -= 2;
    if (s.image > 70) d += 1;
    if (s.image < 25) d -= 2;
    if (d) changeMood(state, s, d, null);
    const t = s.boss.task;
    if (t && t.day <= state.day) {
      if (t.type === 'rank') (rank === 0 ? taskDone : taskFailed)(state, s);
      else if (t.type === 'noAdult') taskDone(state, s);
      else if (t.type === 'money') (s.money >= t.amount ? taskDone : (t.day === state.day ? taskFailed : () => {}))(state, s);
      else if (t.type === 'viewers') taskFailed(state, s);
      else if (t.type === 'news') {
        const st = s.stats[state.day];
        const nq = st?.newsQ.length ? st.newsQ.reduce((a, b) => a + b, 0) / st.newsQ.length : 0;
        (nq >= 45 ? taskDone : taskFailed)(state, s);
      }
    } else if (t && t.type === 'money' && s.money >= t.amount) taskDone(state, s);
    if (s.isPlayer && s.boss.mood < 20 && s.boss.mood > 0) msg(state, 'Achtung: Der Chef ist kurz davor, dich zu feuern!', 'bad');
    if (!s.isPlayer && s.boss.mood < 10) s.boss.mood = 40; // KI-Chefs beruhigen sich
  }
}

// Vorladung zum Chef
export function bossTick(state) {
  const s = state.stations[0];
  const t = absTime(state);
  const h = Math.floor(state.minute / 60);
  if (s.boss.summon && t > s.boss.summon.until) {
    s.boss.summon = null;
    changeMood(state, s, -10, 'Du bist nicht zum Termin erschienen!');
  }
  if (!s.boss.summon && h >= 8 && h <= 19 && state.day > 1 && R.chance(0.045) && t - (s.boss.lastTalk || 0) > 1440 * 1.5) {
    s.boss.summon = { until: t + 150 };
    msg(state, `${BOSS_NAME} will dich sprechen – sofort! (innerhalb von 2½ Stunden)`, 'boss');
  }
}

// Spieler betritt das Chefbüro
export function visitBoss(state, s) {
  const lines = [];
  s.boss.lastTalk = absTime(state);
  if (s.boss.summon) {
    s.boss.summon = null;
    changeMood(state, s, 2, null);
    lines.push('Na endlich! Ich warte schon seit Stunden!');
    if (!s.boss.task) { const t = newTask(state, s); lines.push(t.text); }
    else lines.push('Und vergessen Sie Ihren Auftrag nicht: ' + s.boss.task.text);
  } else if (s.boss.task) {
    lines.push('Was stehen Sie hier herum? ' + s.boss.task.text);
  } else {
    lines.push(R.pick([
      'Die Quoten, mein Lieber, die Quoten! Nur die zählen!',
      'Haben Sie schon gesehen, was die Konkurrenz heute Abend bringt?',
      'Ich habe gehört, im Auktionshaus gibt es wieder Kassenschlager.',
      'Kaffee? Nein? Dann an die Arbeit!',
      'Werbung bringt Geld. Geld bringt Filme. Filme bringen Quote. So einfach ist das.',
      'Vergessen Sie die Nachrichten nicht – das Publikum will informiert werden!',
    ]));
  }
  return lines;
}
