// Kanalchaos – Hauptprogramm: Spielschleife, Eingabe, Bildschirme
import { createGame } from './core/state.js';
import { advance, weekdayName, primeNews } from './core/sim.js';
import { createWorld, updateWorld, goToRoom, goToSpot, leaveRoom, roomAt, floorAt, W, H, floorY } from './core/world.js';
import { aiUpdate, aiEnter, aiNightly } from './core/ai.js';
import { roomById, fmtMoney, fmtTime, fmtViewers, STATION_COLORS, MAX_KOFFER, FIRST_HOUR } from './core/constants.js';
import { bus } from './core/events.js';
import { MISSIONS, missionById, checkMission, HINTS } from './core/campaign.js';
import { saveGame, loadGame, saveInfo, loadCampaign, saveCampaign, loadPrefs } from './core/save.js';
import { renderBuilding } from './gfx/building.js';
import { $, esc, toast, showModal, closeModal, modalOpen, stationTag } from './ui/common.js';
import { openRoom, closeRoom, isRoomOpen, refreshRoom, drawRoomScene, currentRoom } from './ui/rooms.js';
import { reportHTML, hourChart } from './ui/stats.js';
import * as M from './ui/menus.js';
import { sfx, sound, setMusic } from './ui/audio.js';

const MIN_PER_SEC = 60 / 7;          // 1 Spielstunde ≈ 7 Sekunden bei Tempo 1
const SPEEDS = [0, 1, 2, 4];
const G = { state: null, world: null, speed: 1, running: false, busy: false, hover: null, t: 0 };

// ---------------- Skalierung ----------------
function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  $('#stage').style.transform = `scale(${s})`;
}
window.addEventListener('resize', fit); fit();

const prefs = loadPrefs();
if (prefs.sound === false) sound.on = false;

// ---------------- Hauptmenü ----------------
let titleAnim = null;
function showMainMenu() {
  G.running = false;
  closeRoom();
  ['#hud', '#live', '#hint'].forEach(s => $(s).classList.add('hidden'));
  const m = $('#menu'); m.classList.remove('hidden');
  m.innerHTML = M.mainMenuHTML(!!saveInfo('auto'));
  const cv = $('#titlecv'); const t0 = performance.now();
  cancelAnimationFrame(titleAnim);
  const anim = () => { if (m.classList.contains('hidden')) return; M.drawTitle(cv, (performance.now() - t0) / 1000); titleAnim = requestAnimationFrame(anim); };
  anim();
  m.onclick = async (e) => {
    const b = e.target.closest('[data-m]'); if (!b || b.disabled) return;
    sfx.click();
    const k = b.dataset.m;
    if (k === 'free') { const opt = await M.newFreeGameDialog(); if (opt) startNew(opt); }
    if (k === 'campaign') {
      const id = await M.campaignDialog(); if (!id) return;
      const mi = missionById(id);
      if (await M.missionIntro(mi)) startMission(mi);
    }
    if (k === 'continue') { const st = loadGame('auto'); if (st) startLoaded(st); }
    if (k === 'load') { const st = await M.loadDialog(); if (st) startLoaded(st); }
    if (k === 'help') showModal(M.HELP_HTML, [{ label: 'Schließen', value: true }], { width: 1000 });
    if (k === 'settings') M.settingsDialog(null);
    if (k === 'credits') showModal(M.CREDITS_HTML, [{ label: 'Schließen', value: true }], { width: 860 });
  };
}

function startMission(mi) {
  const p = loadPrefs();
  startNew({ mode: 'campaign', missionId: mi.id, playerName: p.playerName || 'Toni Taler', stationName: 'Kanal 7', short: 'K7', colorIdx: 0, ...mi.setup, hints: !!mi.tutorial, pauseInRooms: !!mi.tutorial });
}

function startNew(opt) {
  const state = createGame(opt);
  state.flags.hints = !!opt.hints;
  primeNews(state);
  startLoaded(state, true);
  if (state.mode === 'free') {
    showModal(`<h2>Willkommen bei ${esc(state.stations[0].name)}!</h2><div class="story"><p>Du bist ${esc(state.stations[0].manager)}, frisch gebackene Leitung von ${esc(state.stations[0].name)}. Dein Sender sitzt im 3. Stock des Kanalchaos-Turms. Über dir: ${stationTag(state.stations[1])} und ${stationTag(state.stations[2])}.</p>
      <p>Ab 16 Uhr wird gesendet. Bis dahin: Filme kaufen, ins Archiv bringen, Werbung holen, Programm planen. ${state.dayLimit ? `Nach ${state.dayLimit} Tagen wird abgerechnet.` : 'Gespielt wird, solange du willst.'}</p></div>`, [{ label: 'An die Arbeit!', value: true, cls: 'primary' }], { width: 820 });
  }
}

function startLoaded(state, fresh = false) {
  G.state = state;
  G.world = createWorld(state);
  G.world.onEnter = onEnter;
  G.speed = 1;
  // Spieler startet im eigenen Büro-Flur
  const p0 = G.world.byId.p0;
  p0.state = 'idle'; p0.visible = true; p0.room = null; p0.floor = 3; p0.x = 120;
  $('#menu').classList.add('hidden');
  ['#hud', '#live'].forEach(s => $(s).classList.remove('hidden'));
  buildHUD();
  G.running = true;
  G.lastHint = -1;
  if (sound.music !== !!prefs.music) setMusic(!!prefs.music);
}

// ---------------- Räume betreten ----------------
function onEnter(a, roomId) {
  const st = G.state;
  if (a.sid === 0) { sfx.door(); openRoom(roomId, { state: st, world: G.world }); }
  else if (a.sid !== null) aiEnter(st, st.stations[a.sid], roomId, a);
}

function leave() {
  if (!isRoomOpen()) return;
  leaveRoom(G.world, G.world.byId.p0);
  closeRoom(); sfx.door();
}
$('#room-leave').onclick = leave;

// ---------------- Eingabe Gebäude ----------------
const cv = $('#game'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
function vpos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
cv.addEventListener('mousemove', (e) => {
  if (!G.running) return;
  const p = vpos(e);
  const r = roomAt(p.x, p.y);
  G.hover = r;
  const tip = $('#tooltip');
  let text = null;
  if (r) text = r.name + (r.owner !== undefined ? ' – ' + G.state.stations[r.owner].name : '');
  else {
    const ag = G.world.agents.find(a => a.visible && a.sid !== null && Math.abs(a.x - p.x) < 6 && Math.abs(floorY(a.floor) - 12 - p.y) < 12);
    if (ag) text = `${G.state.stations[ag.sid].manager} (${G.state.stations[ag.sid].name})`;
  }
  if (text) { tip.textContent = text; tip.classList.remove('hidden'); const st = $('#stage').getBoundingClientRect(), sc = st.width / 1280; tip.style.left = ((e.clientX - st.left) / sc + 14) + 'px'; tip.style.top = ((e.clientY - st.top) / sc + 10) + 'px'; }
  else tip.classList.add('hidden');
});
cv.addEventListener('mouseleave', () => $('#tooltip').classList.add('hidden'));
cv.addEventListener('click', (e) => {
  if (!G.running || isRoomOpen()) return;
  const p = vpos(e), me = G.world.byId.p0;
  const r = roomAt(p.x, p.y);
  if (r) {
    if (r.owner !== undefined && r.owner !== 0) { toast(`Kein Zutritt: Das ist ${r.name.toLowerCase() === 'chef' ? 'das Chefbüro' : 'ein Raum'} von ${G.state.stations[r.owner].name}.`, 'warn'); sfx.bad(); return; }
    goToRoom(G.world, me, r.id); sfx.click(); return;
  }
  const f = floorAt(p.y);
  if (f !== null && p.x > 20 && p.x < 620) goToSpot(G.world, me, f, Math.max(24, Math.min(616, p.x)));
});

window.addEventListener('keydown', (e) => {
  if (!G.running) return;
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') { if (modalOpen()) return; if (isRoomOpen()) leave(); else gameMenu(); }
  if (e.key === ' ') { e.preventDefault(); setSpeed(G.speed ? 0 : 1); }
  if (['1', '2', '3'].includes(e.key)) setSpeed(+e.key);
});

// ---------------- HUD ----------------
function buildHUD() {
  const s = G.state.stations[0], c = STATION_COLORS[s.colorIdx];
  $('#hud').innerHTML = `<span class="chip"><span class="logo" style="background:${c.main}">${esc(s.short)}</span><span>${esc(s.name)}</span></span>
    <span class="chip"><span class="lbl">Tag</span><b id="h-day"></b></span><span class="clock" id="h-clock"></span>
    <span class="chip money" id="h-money"></span>
    <span class="chip"><span class="lbl">Image</span><b id="h-img"></b></span>
    <span class="chip"><span class="lbl">Koffer</span><b id="h-koffer"></b></span>
    <span class="chip"><span class="lbl">Reichweite</span><b id="h-reach"></b></span>
    <button class="btn small hidden" id="h-boss" style="background:#a07010">CHEF RUFT!</button>
    <span class="spacer"></span>
    <span class="chip speed">${['⏸', '▶', '▶▶', '▶▶▶'].map((l, i) => `<button class="btn small" data-sp="${i}">${l}</button>`).join('')}</span>
    <button class="btn small" id="h-goals">Ziele</button><button class="btn small" id="h-log">Meldungen</button><button class="btn small" id="h-menu">Menü</button>`;
  $('#hud').onclick = (e) => {
    const sp = e.target.closest('[data-sp]'); if (sp) { setSpeed(+sp.dataset.sp); return; }
    if (e.target.id === 'h-menu') gameMenu();
    if (e.target.id === 'h-log') showLog();
    if (e.target.id === 'h-goals') showGoals();
    if (e.target.id === 'h-boss') { if (isRoomOpen()) leave(); goToRoom(G.world, G.world.byId.p0, 'chef0'); }
  };
  updateHUD();
}
function setSpeed(i) { G.speed = SPEEDS[i] ?? 1; updateHUD(); }

function updateHUD() {
  const st = G.state, s = st.stations[0];
  $('#h-day').textContent = `${st.day} · ${weekdayName(st.day).slice(0, 2)}`;
  $('#h-clock').textContent = fmtTime(st.minute);
  $('#h-money').innerHTML = `<span class="${s.money < 0 ? 'neg' : ''}">${fmtMoney(s.money)}</span>`;
  $('#h-img').textContent = Math.round(s.image);
  $('#h-koffer').textContent = `${s.koffer.length}/${MAX_KOFFER}`;
  $('#h-reach').textContent = fmtViewers(s.reach);
  $('#h-boss').classList.toggle('hidden', !s.boss.summon);
  document.querySelectorAll('#hud [data-sp]').forEach(b => b.classList.toggle('sel', SPEEDS[+b.dataset.sp] === G.speed));
  // Live-Leiste
  const live = st.live && st.live.day === st.day && st.minute < (FIRST_HOUR + st.live.slot + 1) * 60 ? st.live : null;
  $('#live').innerHTML = st.stations.map((x, i) => {
    const c = STATION_COLORS[x.colorIdx];
    const e = live?.entries[i];
    const txt = e ? `${esc(e.title)} <span class="dim">· ${fmtViewers(e.viewers)}</span>` : `<span class="dim">${st.minute < FIRST_HOUR * 60 ? 'Sendebeginn um 16:00' : 'Sendeschluss'}</span>`;
    return `<div class="ent" style="border-left:6px solid ${c.main}"><b style="color:${c.light}">${esc(x.short)}</b> ${txt}</div>`;
  }).join('');
  // Tipps
  const hint = $('#hint');
  if (st.flags.hints && !modalOpen() && !isRoomOpen()) {
    const idx = HINTS.findIndex(h => !h.done(st));
    if (idx >= 0) { if (G.lastHint !== idx) { G.lastHint = idx; hint.innerHTML = `<button class="btn small" id="hint-off" title="Tipps ausblenden">✕</button><span class="t">TIPP: ${esc(HINTS[idx].t)}</span>${esc(HINTS[idx].text)}`; $('#hint-off').onclick = () => { st.flags.hints = false; updateHUD(); }; } hint.classList.remove('hidden'); }
    else hint.classList.add('hidden');
  } else hint.classList.add('hidden');
}

async function showLog() {
  const st = G.state;
  await showModal(`<h2>Meldungen</h2><div class="scroll" style="max-height:560px">${st.messages.slice(-80).reverse().map(m => `<div><span class="dim">Tag ${m.day} ${fmtTime(m.minute)}</span> ${esc(m.text)}</div>`).join('') || 'Keine Meldungen.'}</div>`, [{ label: 'Schließen', value: true }], { width: 900 });
}

async function showGoals() {
  const st = G.state, s = st.stations[0];
  let html = '';
  if (st.mode === 'campaign') {
    const m = missionById(st.missionId);
    html = `<h2>Mission ${m.id}: ${esc(m.title)}</h2><p>Tag ${st.day} von ${m.days}</p>${m.goals.map(g => `<div class="goal"><span class="ck">${g.check(st) ? '✔' : '▸'}</span><span class="grow">${esc(g.text)}</span><span class="dim">${g.prog(st)}</span></div>`).join('')}`;
  } else html = `<h2>Freies Spiel</h2><p>${st.dayLimit ? `Abrechnung nach Tag ${st.dayLimit} (noch ${st.dayLimit - st.day + 1} Tage).` : 'Endlos-Modus.'} Gewinner ist der Sender mit der besten Gesamtwertung aus Vermögen, Reichweite, Marktanteil und Image.</p>`;
  html += s.boss.task ? `<h3>Auftrag vom Chef</h3><p>${esc(s.boss.task.text)}</p>` : '';
  await showModal(html, [{ label: 'Schließen', value: true }], { width: 760 });
}

async function gameMenu() {
  const prevSpeed = G.speed; G.speed = 0;
  const r = await showModal('<h2>Menü</h2>', [
    { label: 'Weiterspielen', value: 'back', cls: 'primary' }, { label: 'Speichern', value: 'save' }, { label: 'Laden', value: 'load' },
    { label: 'Anleitung', value: 'help' }, { label: 'Einstellungen', value: 'settings' }, { label: 'Hauptmenü', value: 'quit', cls: 'bad' }]);
  G.speed = prevSpeed;
  if (r === 'save') { if (await M.saveDialog(G.state)) toast('Spiel gespeichert.', 'good'); }
  if (r === 'load') { const st = await M.loadDialog(); if (st) { closeRoom(); startLoaded(st); } }
  if (r === 'help') await showModal(M.HELP_HTML, [{ label: 'Schließen', value: true }], { width: 1000 });
  if (r === 'settings') await M.settingsDialog(G.state);
  if (r === 'quit') { if (await showModal('<h2>Zum Hauptmenü?</h2><p>Nicht gespeicherter Fortschritt geht verloren (der Autosave von heute Nacht bleibt).</p>', [{ label: 'Nein', value: false }, { label: 'Ja', value: true, cls: 'bad' }])) showMainMenu(); }
  updateHUD();
}

// ---------------- Ereignisse aus der Simulation ----------------
bus.on('message', (m) => {
  if (!G.running) return;
  toast(m.text, m.type);
  if (m.type === 'bad') sfx.bad(); else if (m.type === 'good') sfx.cash(); else if (m.type === 'boss') sfx.boss();
});
bus.on('hour', () => {
  if (!G.running) return;
  if (isRoomOpen() && ['buero', 'statistik', 'werbung', 'news', 'auktion'].includes(currentRoom().kind)) refreshRoom();
  if (checkMission(G.state)) handleGameOver();
});
bus.on('news', () => { if (isRoomOpen() && currentRoom().kind === 'news') refreshRoom(); });

async function onDayEnd() {
  const st = G.state;
  G.busy = true;
  aiNightly(st);
  // alle zurück auf Anfang
  if (isRoomOpen()) closeRoom();
  for (const a of G.world.agents) {
    a.state = 'idle'; a.visible = true; a.room = null; a.target = null;
    if (a.sid !== null) { a.floor = 3 + a.sid; a.x = 120; }
  }
  G.world.elev.riders = []; G.world.elev.state = 'idle'; G.world.elev.door = 0;
  const rep = st.lastReport;
  sfx.ding();
  await showModal(reportHTML(st, rep), [{ label: `Weiter zu Tag ${st.day}`, value: true, cls: 'primary' }], {
    width: 900, onOpen: (box) => hourChart(box.querySelector('#repchart'), st, rep.day),
  });
  checkMission(st, true);
  if (!st.gameOver) saveGame(st, 'auto');
  G.busy = false;
  if (st.gameOver) return handleGameOver();
  toast(`Tag ${st.day} (${weekdayName(st.day)}) beginnt. Es ist 6 Uhr morgens.`, 'info');
}

async function handleGameOver() {
  const st = G.state, go = st.gameOver;
  if (G.busy === 'over') return;
  G.busy = 'over';
  if (isRoomOpen()) closeRoom();
  let buttons = [{ label: 'Hauptmenü', value: 'menu' }];
  let title = go.win ? 'Geschafft!' : 'Spiel vorbei';
  if (st.mode === 'campaign') {
    if (go.win) {
      const c = loadCampaign();
      if (!c.done.includes(st.missionId)) c.done.push(st.missionId);
      c.unlocked = Math.max(c.unlocked, st.missionId + 1);
      saveCampaign(c);
      if (missionById(st.missionId + 1)) buttons.push({ label: 'Nächste Mission', value: 'next', cls: 'primary' });
      else title = 'Kampagne gewonnen!';
      sfx.fanfare();
    } else buttons.push({ label: 'Mission wiederholen', value: 'retry', cls: 'primary' });
  } else {
    if (!go.final) buttons.push({ label: 'Neues Spiel', value: 'new', cls: 'primary' });
    go.win ? sfx.fanfare() : sfx.bad();
  }
  const r = await showModal(`<h2>${title}</h2><div class="story"><p>${esc(go.reason)}</p></div>`, buttons, { width: 820 });
  G.busy = false;
  if (r === 'next') { const m = missionById(st.missionId + 1); if (await M.missionIntro(m)) return startMission(m); }
  if (r === 'retry') { const m = missionById(st.missionId); if (await M.missionIntro(m)) return startMission(m); }
  if (r === 'new') { const opt = await M.newFreeGameDialog(); if (opt) return startNew(opt); }
  showMainMenu();
}

// ---------------- Spielschleife ----------------
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  G.t += dt;
  if (G.running && G.state) {
    const st = G.state;
    const pausedForRoom = st.settings.pauseInRooms && isRoomOpen();
    if (G.speed && !modalOpen() && !G.busy && !pausedForRoom && !st.gameOver) {
      let d = dt * MIN_PER_SEC * G.speed;
      while (d > 0) {
        const step = Math.min(d, 0.5); d -= step;
        updateWorld(G.world, step);
        aiUpdate(st, G.world);
        const r = advance(st, step);
        if (st.gameOver) { handleGameOver(); break; }
        if (r === 'dayEnd') { onDayEnd(); break; }
      }
    }
    if (isRoomOpen()) drawRoomScene(G.t);
    else renderBuilding(ctx, st, G.world, G.hover, G.t);
    hudT += dt;
    if (hudT > 0.2) { hudT = 0; updateHUD(); if (isRoomOpen() && currentRoom().kind === 'auktion' && Math.floor(G.t) % 3 === 0) refreshRoom(); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
showMainMenu();

// Für Tests/Debugging
G.debugEnter = (id) => { const a = G.world.byId.p0; if (isRoomOpen()) closeRoom(); a.state = 'inRoom'; a.room = id; a.visible = false; openRoom(id, { state: G.state, world: G.world }); };
G.debugLeave = leave;
window.__kanalchaos = G;
