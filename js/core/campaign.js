// Kampagne: 8 Missionen mit eigener Geschichte
import { fmtMoney, fmtViewers } from './constants.js';
import { getMap } from './state.js';

const share7 = (state) => {
  const h = state.history.slice(-7);
  return h.length ? h.reduce((a, x) => a + x.share[0], 0) / h.length : 0;
};
const p0 = (state) => state.stations[0];

export const MISSIONS = [
  {
    id: 1, title: 'Der erste Sendetag', days: 8, tutorial: true,
    intro: [
      'Ein Brief vom Notar: Deine Großtante Thea hat dir ihren kleinen Fernsehsender vermacht. Ein Studio im dritten Stock des Kanalchaos-Turms, ein Sendemast, ein paar verstaubte Filme – und eine Menge Schulden bei der Geduld des Aufsichtsrats.',
      'Frau Dr. Hedwig Hollerbusch, die Vorsitzende, mustert dich über ihre Lesebrille: „Zeigen Sie mir, dass Sie das Handwerk verstehen. Kaufen Sie Filme, bringen Sie Werbung unter und holen Sie Zuschauer vor die Geräte.“',
    ],
    outro: '„Nicht schlecht für den Anfang“, sagt Frau Dr. Hollerbusch. „Aber bilden Sie sich nichts ein. Die Konkurrenz schläft nicht.“',
    setup: { startMoney: 1500000 },
    goals: [
      { text: 'Kaufe mindestens 3 Filme oder Serien', check: s => p0(s).counters.filmsBought >= 3, prog: s => `${p0(s).counters.filmsBought}/3` },
      { text: 'Erfülle 3 Werbeverträge vollständig', check: s => p0(s).counters.contractsDone >= 3, prog: s => `${p0(s).counters.contractsDone}/3` },
      { text: 'Erreiche in einer Stunde 500.000 Zuschauer', check: s => p0(s).counters.bestHour >= 500000, prog: s => fmtViewers(p0(s).counters.bestHour) },
    ],
  },
  {
    id: 2, title: 'Kampf um die Primetime', days: 12,
    intro: [
      'Die Konkurrenz von TeleTotal lacht über dich. „Kanal wer?“, fragt Viktor Vielfraß im Aufzug und drückt demonstrativ auf „Chefetage“.',
      'Frau Dr. Hollerbusch will Ergebnisse: „Um 20 Uhr entscheidet sich alles. Gewinnen Sie diese Stunde – nicht einmal, sondern immer wieder!“',
    ],
    outro: 'Die Programmzeitschriften drucken deinen Sender plötzlich fett. „Primetime-König!“ titelt das Blatt „Bildschirm & Bratwurst“.',
    setup: { startMoney: 2000000, startFilms: 8 },
    goals: [
      { text: 'Gewinne 4-mal die 20-Uhr-Stunde', check: s => p0(s).counters.primeWins >= 4, prog: s => `${p0(s).counters.primeWins}/4` },
      { text: 'Kontostand am Ende mindestens 1.000.000 €', check: s => p0(s).money >= 1000000, prog: s => fmtMoney(p0(s).money) },
    ],
  },
  {
    id: 3, title: 'Funkstille ade', days: 15,
    intro: [
      'Ingrid Antenne von der Sendetechnik winkt dich zu sich: „Mit einem einzigen Mast erreichst du nur eine Handvoll Leute. Das Land ist groß!“',
      'Der Aufsichtsrat hat ein Budget freigegeben. Baue dein Sendernetz aus – aber pass auf, dass dir das Geld für Filme nicht ausgeht.',
    ],
    outro: 'Von Nordmund bis Sonnhausen flimmert jetzt dein Logo über die Bildschirme. Ingrid Antenne schenkt dir zur Feier einen Schraubenschlüssel.',
    setup: { startMoney: 3500000 },
    goals: [
      { text: 'Erreiche eine technische Reichweite von 14 Mio. Menschen', check: s => p0(s).reach >= 14e6, prog: s => (p0(s).reach / 1e6).toFixed(1).replace('.', ',') + ' Mio' },
      { text: 'Erreiche an einem Tag 35 % Marktanteil', check: s => s.history.some(h => h.share[0] >= 0.35), prog: s => Math.round(Math.max(0, ...s.history.map(h => h.share[0])) * 100) + ' %' },
    ],
  },
  {
    id: 4, title: 'Die Stimme der Nation', days: 14,
    intro: [
      'Ein Skandal erschüttert das Land – und dein Sender hat ihn verschlafen. Die Zeitungen spotten: „Kanal 7 bringt Gartenzwerg-Krimis, während die Regierung wackelt.“',
      'Nina Nachricht, deine Sprecherin, ist empört. „Wir brauchen gute Nachrichten. Frische Meldungen, wichtige Themen. Dann vertrauen uns die Leute.“',
    ],
    outro: 'Die Leute sagen jetzt: „Wenn’s auf Kanal 7 kommt, dann stimmt’s.“ Nina Nachricht bekommt eine Fanpost-Lawine.',
    setup: { startMoney: 1800000 },
    goals: [
      { text: 'Image von mindestens 70 erreichen', check: s => p0(s).image >= 70, prog: s => Math.round(p0(s).image) + '/70' },
      { text: 'An 5 Tagen eine starke Nachrichtensendung (Qualität ≥ 50)', check: s => p0(s).counters.fullNewsDays >= 5, prog: s => `${p0(s).counters.fullNewsDays}/5` },
    ],
  },
  {
    id: 5, title: 'Rote Zahlen', days: 20,
    intro: [
      'Katastrophe! Der Buchhalter ist mit der Portokasse nach Übersee verschwunden. Die Bank hat dir einen Notkredit über 2,5 Millionen gegeben – und Herr Zinsmeyer reibt sich die Hände.',
      'Frau Dr. Hollerbusch: „Bringen Sie den Laden wieder in Ordnung. Ohne Kredit und mit ordentlich Geld auf dem Konto. Sonst sind wir alle arbeitslos!“',
    ],
    outro: 'Schuldenfrei! Herr Zinsmeyer schaut traurig. Du kaufst dir vom Ersparten einen neuen Bürostuhl. Mit Rollen.',
    setup: { startMoney: 700000, loan: 2500000 },
    goals: [
      { text: 'Kredit komplett zurückzahlen', check: s => p0(s).loan <= 0, prog: s => 'Rest: ' + fmtMoney(p0(s).loan) },
      { text: 'Danach mindestens 1.500.000 € auf dem Konto', check: s => p0(s).loan <= 0 && p0(s).money >= 1500000, prog: s => fmtMoney(p0(s).money) },
    ],
  },
  {
    id: 6, title: 'Der große Coup', days: 15,
    intro: [
      'Im Auktionshaus schwingt Bodo Bieter den Hammer. Die großen Kassenschlager der Saison kommen unter den Hammer – und alle Sender wollen sie haben.',
      '„Mit Straßenfegern holt man das ganze Land vor den Fernseher“, sagt der Chef. „Ersteigern Sie die besten Filme und machen Sie einen Rekord!“',
    ],
    outro: 'Rekordquote! Am nächsten Morgen sind die Straßen leer gefegt – alle reden über deinen Film.',
    setup: { startMoney: 5000000 },
    goals: [
      { text: 'Gewinne 2 Auktionen', check: s => p0(s).counters.auctionsWon >= 2, prog: s => `${p0(s).counters.auctionsWon}/2` },
      { text: 'Erreiche in einer Stunde 1,5 Mio. Zuschauer', check: s => p0(s).counters.bestHour >= 1500000, prog: s => fmtViewers(p0(s).counters.bestHour) },
    ],
  },
  {
    id: 7, title: 'Eigene Wege', days: 15,
    intro: [
      'Die Filmpreise explodieren. Fredo Filmriss verlangt für jede alte Schnulze ein Vermögen.',
      'Regisseurin Ruth Rolle hat eine Idee: „Warum kaufen? Wir machen unsere eigenen Shows! Mit Stars, Glitzer und einem Studiopublikum, das klatscht, wenn das Schild leuchtet.“',
    ],
    outro: 'Deine Show ist Stadtgespräch. Im Studio stapeln sich die Bewerbungen fürs Publikum.',
    setup: { startMoney: 3000000 },
    goals: [
      { text: 'Produziere 2 eigene Sendungen', check: s => p0(s).counters.productions >= 2, prog: s => `${p0(s).counters.productions}/2` },
      { text: 'Eine Eigenproduktion erreicht 800.000 Zuschauer', check: s => (p0(s).counters.showBest || 0) >= 800000, prog: s => fmtViewers(p0(s).counters.showBest || 0) },
    ],
  },
  {
    id: 8, title: 'Die Goldene Antenne', days: 30,
    intro: [
      'Der höchste Preis der Fernsehwelt wird vergeben: die Goldene Antenne. Sie geht an den Sender, der das Land wirklich erobert hat.',
      'Alle drei Sender im Turm wollen sie. TeleTotal hat aufgerüstet, Flimmer 24 spart eisern. Jetzt zählt alles, was du gelernt hast.',
    ],
    outro: 'Frau Dr. Hollerbusch überreicht dir die Goldene Antenne. „Tante Thea wäre stolz auf Sie.“ Im Turm knallen die Sektkorken – sogar Herr Schattenmann klatscht leise im Dunkeln.',
    setup: { startMoney: 2500000, difficulty: 'schwer' },
    goals: [
      { text: 'Durchschnittlicher Marktanteil der letzten 7 Tage ≥ 40 %', check: s => s.history.length >= 7 && share7(s) >= 0.4, prog: s => Math.round(share7(s) * 100) + ' %' },
      { text: 'Reichweite mindestens 16 Mio.', check: s => p0(s).reach >= 16e6, prog: s => (p0(s).reach / 1e6).toFixed(1).replace('.', ',') + ' Mio' },
      { text: 'Kontostand mindestens 6.000.000 €', check: s => p0(s).money >= 6e6, prog: s => fmtMoney(p0(s).money) },
    ],
  },
];

export const missionById = (id) => MISSIONS.find(m => m.id === id);

// Prüft den Stand. Rückgabe: 'won' | 'lost' | null
export function checkMission(state, endOfDay = false) {
  if (state.mode !== 'campaign' || state.gameOver) return null;
  const m = missionById(state.missionId);
  const allDone = m.goals.every(g => g.check(state));
  if (allDone) { state.gameOver = { win: true, mission: m.id, reason: m.outro }; return 'won'; }
  if (endOfDay && state.day > m.days) {
    state.gameOver = { win: false, mission: m.id, reason: `Die Frist von ${m.days} Tagen ist abgelaufen. Frau Dr. Hollerbusch schüttelt den Kopf: „Das war wohl nichts.“` };
    return 'lost';
  }
  return null;
}

// Tutorial-Hinweise (Mission 1 und auf Wunsch im freien Spiel)
export const HINTS = [
  { t: 'Willkommen!', text: 'Du stehst in deinem Büro im 3. Stock. Klicke auf eine Tür, um hinzugehen. Der Fahrstuhl in der Mitte bringt dich in andere Etagen. Geh zuerst zum FILMHÄNDLER (1. Etage).', done: s => s.stations[0].counters.filmsBought > 0 },
  { t: 'Ab ins Archiv', text: 'Gekaufte Filme liegen in deinem Koffer. Bring sie ins ARCHIV (3. Etage), erst dann kannst du sie senden.', done: s => s.stations[0].koffer.length === 0 && s.stations[0].counters.filmsBought > 0 },
  { t: 'Werbung = Geld', text: 'Geh zur WERBEAGENTUR (1. Etage) und unterschreibe 2–3 Verträge. Achte auf die Mindestzuschauerzahl!', done: s => s.stations[0].contracts.length > 0 || s.stations[0].counters.contractsDone > 0 },
  { t: 'Programm planen', text: 'Im BÜRO planst du das Programm von 16 bis 0 Uhr. Wähle rechts einen Film und klicke links auf eine Uhrzeit. Werbung kommt in die Spalte daneben.', done: s => (s.stations[0].schedule[s.day]?.ads.some(Boolean) || s.stations[0].schedule[s.day + 1]?.ads.some(Boolean)) },
  { t: 'Nachrichten', text: 'Im NACHRICHTEN-Raum wählst du drei Meldungen für deine Sendung. Frische, wichtige Nachrichten machen dein Programm attraktiver.', done: s => s.stations[0].news.show.some(Boolean) },
  { t: 'Der Chef', text: 'Wenn der Chef ruft, geh schnell in sein Büro (CHEF, 3. Etage)! Ansonsten: Um 16 Uhr beginnt die Sendezeit. Viel Erfolg!', done: s => s.day >= 3 },
];
