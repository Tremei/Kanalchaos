// Hauptmenü, neue Spiele, Kampagne, Laden/Speichern, Hilfe, Einstellungen
import { $, esc, showModal, closeModal, money } from './common.js';
import { STATION_COLORS, fmtMoney } from '../core/constants.js';
import { MISSIONS } from '../core/campaign.js';
import { SLOTS_SAVE, saveInfo, loadGame, saveGame, deleteSave, loadCampaign, loadPrefs, savePrefs } from '../core/save.js';
import { pixTextC, drawPerson, LOOKS, drawBust, NPCS } from '../gfx/pixel.js';
import { CITIES } from '../data/world.js';
import { sound, setMusic, sfx } from './audio.js';

export const HELP_HTML = `<h2>Anleitung</h2><div class="story" style="font-size:21px">
<p><b class="goldc">Ziel:</b> Mach deinen Sender zum erfolgreichsten im Kanalchaos-Turm. Zuschauer bringen Werbegeld, Werbegeld kauft bessere Filme, bessere Filme bringen mehr Zuschauer.</p>
<p><b class="goldc">Bewegen:</b> Klicke auf eine Tür, und deine Figur geht hin – über den Fahrstuhl, falls nötig. Die Zeit läuft weiter, auch während du in einem Raum bist (in den Einstellungen änderbar). <kbd>Esc</kbd> verlässt einen Raum, <kbd>Leertaste</kbd> pausiert, <kbd>1</kbd>–<kbd>3</kbd> ändern das Tempo.</p>
<p><b class="goldc">Der Tagesablauf:</b> Ab 6 Uhr morgens kannst du einkaufen und planen. Gesendet wird von 16 bis 1 Uhr. Am Ende jeder Stunde läuft ein Werbeblock. Nach 1 Uhr nachts kommt der Tagesbericht.</p>
<p><b class="goldc">Filmhändler (1. Etage):</b> Kauf Filme und Serien. Sie landen im <i>Koffer</i> – bring sie ins <i>Archiv</i> (deine Etage), erst dann kannst du sie senden. Wichtig: <i>Zuschauerreiz</i> (Quote), <i>Kritiken</i> (Image) und <i>Aktualität</i> (sinkt bei jeder Ausstrahlung, erholt sich langsam).</p>
<p><b class="goldc">Werbeagentur (1. Etage):</b> Verträge verlangen eine Mindestzahl an Zuschauern pro Spot. Nur erfolgreiche Spots werden bezahlt. Schaffst du nicht alle Spots bis zur Frist, wird eine Strafe fällig.</p>
<p><b class="goldc">Büro:</b> Plane dein Programm für heute und die nächsten Tage. Links Sendungen, rechts Werbung oder Trailer. Die Prognose hilft bei der Werbeplanung. Genres wirken zu verschiedenen Uhrzeiten unterschiedlich: Zeichentrick am Nachmittag, Krimis und Action zur Primetime, Horror und Erotik spät in der Nacht.</p>
<p><b class="goldc">Nachrichten:</b> Abonniere Agenturen und wähle drei Meldungen. Frische, wichtige Nachrichten steigern Quote und Image.</p>
<p><b class="goldc">Auktionshaus (2. Etage):</b> Hier gibt es Kassenschlager. Das höchste Gebot um Mitternacht gewinnt.</p>
<p><b class="goldc">Studio (2. Etage):</b> Eigene Shows produzieren. <b class="goldc">Sendetechnik (6. Etage):</b> Sendemasten bauen = mehr mögliche Zuschauer. <b class="goldc">Bank (Erdgeschoss):</b> Kredite.</p>
<p><b class="goldc">Der Chef:</b> Wenn er ruft, geh schnell hin. Erfülle seine Aufträge. Sinkt seine Laune auf null, wirst du gefeuert. Drei Nächte tief im Minus bedeuten die Pleite.</p>
<p><b class="goldc">Kantine & Marktforschung (7. Etage):</b> Tratsch über die Konkurrenz und alle Quoten im Überblick.</p></div>`;

export function drawTitle(cv, t) {
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);
  // Fernseher
  const x = 140, y = 6;
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 40, y, 80, 58); ctx.fillStyle = '#5a4030'; ctx.fillRect(x - 38, y + 2, 76, 54);
  const bars = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f'];
  for (let k = 0; k < 7; k++) { ctx.fillStyle = bars[(k + Math.floor(t * 2)) % 7]; ctx.fillRect(x - 32 + k * 8, y + 7, 8, 38); }
  ctx.fillStyle = '#222'; ctx.fillRect(x - 30, y + 58, 6, 8); ctx.fillRect(x + 24, y + 58, 6, 8);
  ctx.fillStyle = '#888'; ctx.fillRect(x - 20, y - 14, 2, 14); ctx.fillRect(x + 18, y - 16, 2, 16);
  const flick = Math.sin(t * 9) > -0.9;
  pixTextC(ctx, 'KANALCHAOS', 140, 84, '#000', 5); pixTextC(ctx, 'KANALCHAOS', 138, 82, flick ? '#ff5ab4' : '#8a2a5a', 5);
  pixTextC(ctx, 'DAS FERNSEHSENDER-SPIEL', 140, 116, '#ffd34a', 2);
  drawPerson(ctx, 30 + (t * 20 % 230), 160, LOOKS.manager0, t * 3, 1, true);
  drawPerson(ctx, 250 - (t * 14 % 230), 160, LOOKS.star, t * 3, -1, true);
}

export function mainMenuHTML(hasAuto) {
  return `<canvas class="title" id="titlecv" width="280" height="170" style="width:700px;height:425px"></canvas>
    <div class="menu-btns">
      <button class="btn primary" data-m="campaign">Kampagne</button>
      <button class="btn" data-m="free">Freies Spiel</button>
      <button class="btn" data-m="continue" ${hasAuto ? '' : 'disabled'}>Weiterspielen (Autosave)</button>
      <button class="btn" data-m="load">Spiel laden</button>
      <div class="row"><button class="btn grow" data-m="help">Anleitung</button><button class="btn grow" data-m="settings">Einstellungen</button><button class="btn grow" data-m="credits">Info</button></div>
    </div>
    <div class="menu-foot">Kanalchaos · ein Fan-Projekt im Geist der Fernsehsender-Spiele der frühen 90er · alle Figuren, Namen, Titel und Grafiken sind frei erfunden</div>`;
}

export async function newFreeGameDialog() {
  const prefs = loadPrefs();
  let color = prefs.colorIdx ?? 0;
  const html = `<h2>Freies Spiel</h2><div class="form">
    <label>Dein Name</label><input id="f-name" maxlength="18" value="${esc(prefs.playerName || 'Toni Taler')}">
    <label>Sendername</label><input id="f-station" maxlength="16" value="${esc(prefs.stationName || 'Kanal 7')}">
    <label>Kürzel (max. 3)</label><input id="f-short" maxlength="3" value="${esc(prefs.short || 'K7')}" style="width:90px">
    <label>Farbe</label><div id="f-colors">${STATION_COLORS.map((c, i) => `<span class="swatch ${i === color ? 'sel' : ''}" data-c="${i}" style="background:${c.main}" title="${c.name}"></span>`).join('')}</div>
    <label>Schwierigkeit</label><select id="f-diff"><option value="leicht">Leicht – die Konkurrenz ist zahm</option><option value="normal" selected>Normal</option><option value="schwer">Schwer – die Konkurrenz ist reich und gierig</option></select>
    <label>Spieldauer</label><select id="f-days"><option value="0">Endlos</option><option value="30">30 Tage</option><option value="60" selected>60 Tage</option><option value="100">100 Tage</option></select>
    <label>Startkapital</label><select id="f-money"><option value="800000">800.000 €</option><option value="1500000" selected>1.500.000 €</option><option value="3000000">3.000.000 €</option></select>
    <label>Startstadt</label><select id="f-city">${CITIES.slice(0, 6).map((c, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
    <label>Tipps anzeigen</label><select id="f-hints"><option value="1">Ja</option><option value="0">Nein</option></select>
  </div>`;
  const res = await showModal(html, [{ label: 'Zurück', value: false }, { label: 'Los geht’s!', value: true, cls: 'primary' }], {
    width: 760,
    onClick: (e) => { const sw = e.target.closest('[data-c]'); if (!sw) return; color = +sw.dataset.c; document.querySelectorAll('#f-colors .swatch').forEach(x => x.classList.toggle('sel', +x.dataset.c === color)); },
  });
  if (!res) return null;
  const v = (id) => document.getElementById(id).value;
  const opt = {
    mode: 'free', playerName: v('f-name').trim() || 'Toni', stationName: v('f-station').trim() || 'Kanal 7', short: (v('f-short').trim() || 'K7').toUpperCase().slice(0, 3),
    colorIdx: color, difficulty: v('f-diff'), dayLimit: +v('f-days'), startMoney: +v('f-money'), hints: v('f-hints') === '1',
  };
  const ci = +v('f-city');
  // Startstadt tauschen, damit KI nicht in derselben Stadt startet
  opt.startCity = CITIES[ci];
  savePrefs({ ...prefs, playerName: opt.playerName, stationName: opt.stationName, short: opt.short, colorIdx: color });
  return opt;
}

export async function campaignDialog() {
  const c = loadCampaign();
  const html = `<h2>Kampagne – Das Erbe von Tante Thea</h2><div class="list">${MISSIONS.map(m => {
    const locked = m.id > c.unlocked, done = c.done.includes(m.id);
    return `<div class="card ${locked ? '' : 'click'} mission" ${locked ? '' : `data-mission="${m.id}"`} style="${locked ? 'opacity:.45' : ''}"><span class="num">${m.id}</span><div class="grow"><div class="title">${esc(m.title)} ${done ? '<span class="goodc">✔</span>' : ''}</div><div class="meta">${locked ? 'Noch gesperrt' : m.goals.map(g => esc(g.text)).join(' · ') + ` · ${m.days} Tage`}</div></div></div>`;
  }).join('')}</div>`;
  let chosen = null;
  await showModal(html, [{ label: 'Zurück', value: false }], { width: 900, onClick: (e) => { const el = e.target.closest('[data-mission]'); if (el) { chosen = +el.dataset.mission; closeModal(true); } } });
  return chosen;
}

export async function missionIntro(m) {
  const goals = m.goals.map(g => `<div class="goal"><span class="ck">▸</span>${esc(g.text)}</div>`).join('');
  return showModal(`<h2>Mission ${m.id}: ${esc(m.title)}</h2><div class="row" style="align-items:flex-start;gap:18px"><canvas id="introcv" width="80" height="100" style="width:160px;height:200px;image-rendering:pixelated;border:2px solid #000;background:#6a4428"></canvas><div class="story">${m.intro.map(p => `<p>${esc(p)}</p>`).join('')}</div></div>
    <h3>Ziele (Frist: ${m.days} Tage)</h3>${goals}`, [{ label: 'Zurück', value: false }, { label: 'Mission starten', value: true, cls: 'primary' }], {
    width: 980, onOpen: (box) => { const cv = box.querySelector('#introcv'); const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; drawBust(ctx, 40, 20, { name: 'Dr. Hollerbusch', skin: '#f2c9a0', hair: '#9a9aa8', style: 'bob', shirt: '#4a2a5a', collar: '#fff', glasses: true, earring: '#d4af37' }, 2.5); },
  });
}

export async function loadDialog() {
  const rows = SLOTS_SAVE.map(sl => { const i = saveInfo(sl); return `<div class="card ${i ? 'click' : ''}" ${i ? `data-load="${sl}"` : ''}><b style="width:110px">${sl === 'auto' ? 'Autosave' : 'Platz ' + sl}</b><div class="grow">${i ? `${esc(i.name)} · Tag ${i.day} · ${fmtMoney(i.money)} · ${i.mode === 'campaign' ? 'Mission ' + i.missionId : 'Freies Spiel'}<div class="meta">${i.when}</div>` : '<span class="dim">leer</span>'}</div>${i && sl !== 'auto' ? `<button class="btn small bad" data-del="${sl}">Löschen</button>` : ''}</div>`; }).join('');
  let chosen = null;
  await showModal(`<h2>Spiel laden</h2><div class="list">${rows}</div>`, [{ label: 'Zurück', value: false }], { width: 760, onClick: (e) => {
    const d = e.target.closest('[data-del]'); if (d) { deleteSave(d.dataset.del); closeModal(false); chosen = 'reopen'; return; }
    const el = e.target.closest('[data-load]'); if (el) { chosen = el.dataset.load; closeModal(true); }
  } });
  if (chosen === 'reopen') return loadDialog();
  return chosen ? loadGame(chosen) : null;
}

export async function saveDialog(state) {
  const rows = SLOTS_SAVE.filter(s => s !== 'auto').map(sl => { const i = saveInfo(sl); return `<div class="card click" data-save="${sl}"><b style="width:110px">Platz ${sl}</b><div class="grow">${i ? `${esc(i.name)} · Tag ${i.day}<div class="meta">${i.when}</div>` : '<span class="dim">leer</span>'}</div></div>`; }).join('');
  let ok = null;
  await showModal(`<h2>Spiel speichern</h2><div class="list">${rows}</div><p class="dim">Gespeichert wird im Browser dieses Geräts.</p>`, [{ label: 'Abbrechen', value: false }], { width: 700, onClick: (e) => {
    const el = e.target.closest('[data-save]'); if (el) { ok = saveGame(state, el.dataset.save); closeModal(true); }
  } });
  return ok;
}

export async function settingsDialog(state) {
  const prefs = loadPrefs();
  const html = `<h2>Einstellungen</h2><div class="form">
    <label>Geräusche</label><select id="s-sound"><option value="1" ${sound.on ? 'selected' : ''}>An</option><option value="0" ${!sound.on ? 'selected' : ''}>Aus</option></select>
    <label>Musik</label><select id="s-music"><option value="1" ${sound.music ? 'selected' : ''}>An</option><option value="0" ${!sound.music ? 'selected' : ''}>Aus</option></select>
    ${state ? `<label>Zeit in Räumen</label><select id="s-pause"><option value="0" ${!state.settings.pauseInRooms ? 'selected' : ''}>läuft weiter (wie im Original-Spielgefühl)</option><option value="1" ${state.settings.pauseInRooms ? 'selected' : ''}>hält an (entspannter)</option></select>
    <label>Tipps</label><select id="s-hints"><option value="1" ${state.flags.hints ? 'selected' : ''}>An</option><option value="0" ${!state.flags.hints ? 'selected' : ''}>Aus</option></select>` : ''}
  </div>`;
  const r = await showModal(html, [{ label: 'Abbrechen', value: false }, { label: 'Übernehmen', value: true, cls: 'primary' }], { width: 700 });
  if (!r) return;
  sound.on = document.getElementById('s-sound').value === '1';
  setMusic(document.getElementById('s-music').value === '1');
  if (state) { state.settings.pauseInRooms = document.getElementById('s-pause').value === '1'; state.flags.hints = document.getElementById('s-hints').value === '1'; }
  savePrefs({ ...prefs, sound: sound.on, music: sound.music });
}

export const CREDITS_HTML = `<h2>Über Kanalchaos</h2><div class="story" style="font-size:21px">
<p>Kanalchaos ist ein eigenständiges, nicht-kommerzielles Fan-Projekt: ein Fernsehsender-Managementspiel im Stil der frühen 90er-Jahre.</p>
<p>Alle Grafiken werden im Programmcode gezeichnet. Alle Figuren, Sender, Firmen, Film- und Serientitel, Orte und Nachrichten sind frei erfunden. Ähnlichkeiten mit echten Personen oder Produkten sind zufällig.</p>
<p>Kanalchaos ist nicht mit den Rechteinhabern anderer Spiele verbunden und verwendet keine fremden Grafiken, Texte, Musik oder Markennamen.</p>
<p>Schriften: „VT323“ und „Press Start 2P“ (SIL Open Font License 1.1), lokal eingebunden.</p></div>`;
