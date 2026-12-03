// Sendetechnik: Landkarte mit Sendemasten
import { getMap, MAP_W, MAP_H, coverage, transmitterQuote, TRANSMITTERS } from '../core/state.js';
import { STATION_COLORS, fmtMoney, fmtViewers } from '../core/constants.js';
import { CITIES } from '../data/world.js';
import * as A from '../core/actions.js';
import { esc, stationTag, showModal, money } from './common.js';
import { pixText } from '../gfx/pixel.js';

const CS = 8;
let hover = null;

function drawMap(cv, state, v) {
  const ctx = cv.getContext('2d');
  const m = getMap();
  ctx.fillStyle = '#1a3a6a'; ctx.fillRect(0, 0, cv.width, cv.height);
  let maxP = 0; for (let i = 0; i < m.pop.length; i++) maxP = Math.max(maxP, m.pop[i]);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const i = y * MAP_W + x;
    if (!m.land[i]) { if ((x + y) % 7 === 0) { ctx.fillStyle = '#204478'; ctx.fillRect(x * CS + 2, y * CS + 4, 3, 1); } continue; }
    const d = Math.pow(m.pop[i] / maxP, 0.45);
    const g = Math.round(150 - d * 90), r = Math.round(70 + d * 140), b = Math.round(60 + d * 30);
    ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(x * CS, y * CS, CS, CS);
  }
  // Abdeckung der Sender (Konturen + Schraffur)
  state.stations.forEach((s, si) => {
    const { cov } = coverage(s.transmitters);
    const c = STATION_COLORS[s.colorIdx];
    ctx.fillStyle = c.main;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x; if (!cov[i]) continue;
      if ((x + y + si) % 3 === 0) { ctx.globalAlpha = 0.45; ctx.fillRect(x * CS + 2, y * CS + 2, 4, 4); ctx.globalAlpha = 1; }
      const edge = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= MAP_W || yy >= MAP_H || !cov[yy * MAP_W + xx]; };
      if (edge(-1, 0)) ctx.fillRect(x * CS + si, y * CS, 1, CS);
      if (edge(1, 0)) ctx.fillRect(x * CS + CS - 1 - si, y * CS, 1, CS);
      if (edge(0, -1)) ctx.fillRect(x * CS, y * CS + si, CS, 1);
      if (edge(0, 1)) ctx.fillRect(x * CS, y * CS + CS - 1 - si, CS, 1);
    }
    for (const t of s.transmitters) {
      const px = t.x * CS + 4, py = t.y * CS + 4;
      ctx.fillStyle = '#111'; ctx.fillRect(px - 4, py - 9, 9, 13);
      ctx.fillStyle = c.main; ctx.fillRect(px - 3, py - 8, 7, 11);
      ctx.fillStyle = '#fff'; ctx.fillRect(px, py - 7, 1, 9); ctx.fillRect(px - 2, py - 5, 5, 1);
    }
  });
  for (const c of CITIES) {
    ctx.fillStyle = '#fff'; ctx.fillRect(c.x * CS + 2, c.y * CS + 2, 4, 4);
    ctx.fillStyle = '#000'; ctx.fillRect(c.x * CS + 3, c.y * CS + 3, 2, 2);
    pixText(ctx, c.name, c.x * CS + 9, c.y * CS + 1, '#000', 1); pixText(ctx, c.name, c.x * CS + 8, c.y * CS, '#fff', 1);
  }
  if (hover) {
    const r = TRANSMITTERS[v.type].r;
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hover.x * CS + 4, hover.y * CS + 4, (r + 0.5) * CS, 0, 7); ctx.stroke();
  }
}

export function renderTechnik(el, ctx, v, H) {
  const { state } = ctx, s = state.stations[0];
  v.type ||= 'gross';
  const m = getMap();
  el.innerHTML = `<div class="row" style="align-items:flex-start;gap:14px"><div><canvas id="mapcv" width="${MAP_W * CS}" height="${MAP_H * CS}" style="width:${MAP_W * CS}px;height:${MAP_H * CS}px"></canvas>
    <div id="mapinfo" class="box" style="margin-top:6px;min-height:58px">Fahre über die Karte, um einen Standort zu prüfen. Klick = bauen.</div></div>
    <div class="grow"><h3>Senderart</h3><div class="tabs">${Object.entries(TRANSMITTERS).map(([k, t]) => `<button class="btn ${v.type === k ? 'sel' : ''}" data-a="type" data-t="${k}">${t.name}</button>`).join('')}</div>
    <p class="dim" style="font-size:18px">Klein: Radius ${TRANSMITTERS.klein.r} · Groß: Radius ${TRANSMITTERS.gross.r}. Preis und Unterhalt steigen mit den neu erreichten Menschen.</p>
    <h3>Reichweite (Land: ${fmtViewers(m.total)})</h3><table class="t">${state.stations.map(x => `<tr><td>${stationTag(x)}</td><td class="r">${fmtViewers(x.reach)}</td><td class="r dim">${Math.round(x.reach / m.total * 100)} %</td></tr>`).join('')}</table>
    <h3>Deine Sender</h3><table class="t">${s.transmitters.map((t, i) => `<tr><td>${TRANSMITTERS[t.type].name}</td><td class="r dim">${fmtMoney(t.upkeep)}/Tag</td><td><button class="btn small bad" data-a="sell" data-i="${i}" ${s.transmitters.length <= 1 ? 'disabled' : ''}>Verkaufen</button></td></tr>`).join('')}</table>
    <p>Kontostand: ${money(s.money)}</p></div></div>`;
  const cv = el.querySelector('#mapcv');
  drawMap(cv, state, v);
  const info = el.querySelector('#mapinfo');
  const cell = (e) => { const r = cv.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / r.width * MAP_W), y: Math.floor((e.clientY - r.top) / r.height * MAP_H) }; };
  cv.onmousemove = (e) => {
    const c = cell(e);
    if (hover && hover.x === c.x && hover.y === c.y) return;
    hover = c;
    if (!m.land[c.y * MAP_W + c.x]) { info.innerHTML = 'Auf dem Wasser kann man keinen Sender bauen.'; drawMap(cv, state, v); return; }
    const q = transmitterQuote(s, v.type, c.x, c.y);
    info.innerHTML = `${TRANSMITTERS[v.type].name}: <b class="goodc">+${fmtViewers(q.gain)}</b> Menschen · Preis <b class="goldc">${fmtMoney(q.price)}</b> · Unterhalt ${fmtMoney(q.upkeep)}/Tag`;
    drawMap(cv, state, v);
  };
  cv.onmouseleave = () => { hover = null; drawMap(cv, state, v); };
  cv.onclick = async (e) => {
    const c = cell(e);
    if (!m.land[c.y * MAP_W + c.x]) return;
    const q = transmitterQuote(s, v.type, c.x, c.y);
    const ok = await showModal(`<h2>Sender bauen?</h2><p>${TRANSMITTERS[v.type].name} für <b class="goldc">${fmtMoney(q.price)}</b>.<br>Neue Reichweite: +${fmtViewers(q.gain)} (gesamt ${fmtViewers(q.after)})<br>Unterhalt: ${fmtMoney(q.upkeep)} pro Tag</p>`, [{ label: 'Abbrechen', value: false }, { label: 'Bauen', value: true, cls: 'good' }]);
    if (ok) { hover = null; H.act(A.buyTransmitter(state, 0, v.type, c.x, c.y)); }
  };
}
