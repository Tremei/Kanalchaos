// Marktforschung: Diagramme und Tabellen; außerdem der Tagesbericht
import { STATION_COLORS, SLOTS, slotLabel, fmtViewers, fmtMoney } from '../core/constants.js';
import { esc, stationTag, money } from './common.js';
import { score } from '../core/sim.js';

function axes(ctx, w, h, pad, maxV, fmt) {
  ctx.fillStyle = '#0f0d16'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#3a3450'; ctx.fillStyle = '#a59fb8'; ctx.font = '16px VT323'; ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k++) {
    const y = h - pad.b - (h - pad.t - pad.b) * k / 4;
    ctx.beginPath(); ctx.moveTo(pad.l, y + .5); ctx.lineTo(w - pad.r, y + .5); ctx.stroke();
    ctx.fillText(fmt(maxV * k / 4), 4, y + 4);
  }
}

export function hourChart(cv, state, day) {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height, pad = { l: 70, r: 8, t: 10, b: 22 };
  const data = state.stations.map(s => s.stats[day]?.viewers || Array(SLOTS).fill(0));
  const maxV = Math.max(100000, ...data.flat()) * 1.1;
  axes(ctx, w, h, pad, maxV, v => fmtViewers(v));
  const gw = (w - pad.l - pad.r) / SLOTS;
  for (let i = 0; i < SLOTS; i++) {
    data.forEach((d, si) => {
      const bh = (h - pad.t - pad.b) * d[i] / maxV;
      ctx.fillStyle = STATION_COLORS[state.stations[si].colorIdx].main;
      ctx.fillRect(pad.l + i * gw + 6 + si * ((gw - 12) / 3), h - pad.b - bh, (gw - 12) / 3 - 2, bh);
    });
    ctx.fillStyle = i === 4 || i === 5 ? '#ffd34a' : '#a59fb8';
    ctx.fillText(slotLabel(i), pad.l + i * gw + gw / 2 - 16, h - 5);
  }
}

export function lineChart(cv, state, key, fmt, opts = {}) {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height, pad = { l: 80, r: 8, t: 10, b: 22 };
  const hist = state.history.slice(-(opts.days || 21));
  const vals = hist.map(x => x[key]);
  let maxV = Math.max(opts.min || 1, ...vals.flat()) * 1.1, minV = Math.min(0, ...vals.flat());
  if (opts.max) maxV = opts.max;
  axes(ctx, w, h, pad, maxV, fmt);
  if (hist.length < 2) { ctx.fillStyle = '#a59fb8'; ctx.fillText('Daten ab dem zweiten Tag', pad.l + 20, h / 2); return; }
  const X = (i) => pad.l + (w - pad.l - pad.r) * i / (hist.length - 1);
  const Y = (v) => h - pad.b - (h - pad.t - pad.b) * (v - minV) / (maxV - minV);
  state.stations.forEach((s, si) => {
    ctx.strokeStyle = STATION_COLORS[s.colorIdx].main; ctx.lineWidth = si === 0 ? 3 : 2;
    ctx.beginPath(); hist.forEach((x, i) => { const y = Y(x[key][si]); i ? ctx.lineTo(X(i), y) : ctx.moveTo(X(i), y); }); ctx.stroke();
  });
  ctx.fillStyle = '#a59fb8';
  hist.forEach((x, i) => { if (i % Math.ceil(hist.length / 10) === 0) ctx.fillText('T' + x.day, X(i) - 8, h - 5); });
}

export function renderStatistik(el, ctx, v) {
  const { state } = ctx;
  v.tab ||= 'heute';
  const tabs = [['heute', 'Heute'], ['gestern', 'Gestern'], ['anteil', 'Marktanteil'], ['geld', 'Finanzen'], ['rang', 'Rangliste']];
  let html = `<div class="tabs">${tabs.map(([k, l]) => `<button class="btn ${v.tab === k ? 'sel' : ''}" data-a="tab" data-t="${k}">${l}</button>`).join('')}</div>
    <div class="row" style="gap:16px;margin-bottom:6px">${state.stations.map(s => `<span><span class="swatch" style="background:${STATION_COLORS[s.colorIdx].main};width:16px;height:14px"></span>${esc(s.name)}</span>`).join('')}</div>
    <canvas id="chart" width="820" height="330" style="border:2px solid #000"></canvas><div id="chartinfo"></div>`;
  el.innerHTML = html;
  const cv = el.querySelector('#chart'), info = el.querySelector('#chartinfo');
  if (v.tab === 'heute' || v.tab === 'gestern') {
    const day = v.tab === 'heute' ? state.day : state.day - 1;
    hourChart(cv, state, day);
    info.innerHTML = `<table class="t"><tr><th>Zeit</th>${state.stations.map(s => `<th>${stationTag(s)}</th>`).join('')}</tr>${[...Array(SLOTS).keys()].map(i => `<tr><td>${slotLabel(i)}</td>${state.stations.map(s => { const st = s.stats[day]; return `<td>${st && st.titles[i] ? esc(st.titles[i]) + ` <span class="dim">${fmtViewers(st.viewers[i])}</span>` : '<span class="dim">–</span>'}</td>`; }).join('')}</tr>`).join('')}</table>`;
  } else if (v.tab === 'anteil') {
    lineChart(cv, state, 'share', x => Math.round(x * 100) + ' %', { max: 1 });
    info.innerHTML = '<p class="dim">Anteil an allen Zuschauern der drei Turm-Sender, pro Tag.</p>';
  } else if (v.tab === 'geld') {
    lineChart(cv, state, 'money', x => (x / 1e6).toFixed(1) + ' M', { min: 1e6 });
    info.innerHTML = `<table class="t"><tr><th></th>${state.stations.map(s => `<th class="r">${stationTag(s)}</th>`).join('')}</tr>
      <tr><td>Kontostand</td>${state.stations.map(s => `<td class="r">${s.isPlayer ? money(s.money) : (s.money > 3e6 ? 'reich' : s.money > 1e6 ? 'solide' : s.money > 0 ? 'knapp' : 'pleite')}</td>`).join('')}</tr>
      <tr><td>Image</td>${state.stations.map(s => `<td class="r">${Math.round(s.image)}</td>`).join('')}</tr>
      <tr><td>Reichweite</td>${state.stations.map(s => `<td class="r">${fmtViewers(s.reach)}</td>`).join('')}</tr></table>`;
  } else {
    lineChart(cv, state, 'viewers', x => fmtViewers(x), { min: 100000 });
    const ranked = state.stations.slice().sort((a, b) => score(state, b) - score(state, a));
    info.innerHTML = `<table class="t"><tr><th>Platz</th><th>Sender</th><th class="r">Gesamtwertung</th><th class="r">Tagessiege</th><th class="r">20-Uhr-Siege</th><th class="r">Image</th></tr>${ranked.map((s, i) => `<tr><td>${i + 1}.</td><td>${stationTag(s)}</td><td class="r">${Math.round(score(state, s) / 1000).toLocaleString('de-DE')}</td><td class="r">${state.history.filter(h => h.viewers.indexOf(Math.max(...h.viewers)) === s.id).length}</td><td class="r">${s.counters.primeWins}</td><td class="r">${Math.round(s.image)}</td></tr>`).join('')}</table><p class="dim">Gesamtwertung: Vermögen, Reichweite, Marktanteil und Image.</p>`;
  }
}

export function reportHTML(state, rep) {
  const s0 = state.stations[0];
  const me = rep.stations.find(r => r.sid === 0);
  const total = rep.stations.reduce((a, b) => a + b.viewers, 0) || 1;
  const winner = state.stations[rep.winner];
  const inc = Object.entries(me.inc), exp = Object.entries(me.exp);
  const sumI = inc.reduce((a, [, v]) => a + v, 0), sumE = exp.reduce((a, [, v]) => a + v, 0);
  return `<h2>Tagesbericht – Tag ${rep.day}</h2>
    <p>${rep.winner === 0 ? '<b class="goodc">Tagessieg! Dein Sender hatte die meisten Zuschauer.</b>' : `Tagessieger: ${stationTag(winner)}`}</p>
    <canvas id="repchart" width="760" height="230" style="border:2px solid #000"></canvas>
    <div class="cols" style="margin-top:8px"><div><table class="t"><tr><th>Sender</th><th class="r">Zuschauer gesamt</th><th class="r">Anteil</th></tr>${rep.stations.map(r => `<tr><td>${stationTag(state.stations[r.sid])}</td><td class="r">${fmtViewers(r.viewers)}</td><td class="r">${Math.round(r.viewers / total * 100)} %</td></tr>`).join('')}</table>
      <p>Image: ${Math.round(s0.image)} · Chef-Laune: ${Math.round(s0.boss.mood)}</p></div>
      <div><table class="t"><tr><th>Einnahmen</th><th class="r"></th></tr>${inc.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r goodc">${fmtMoney(v)}</td></tr>`).join('') || '<tr><td class="dim">keine</td><td></td></tr>'}
      <tr><th>Ausgaben</th><th></th></tr>${exp.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r badc">−${fmtMoney(v)}</td></tr>`).join('')}
      <tr><td><b>Saldo</b></td><td class="r"><b>${money(sumI - sumE)}</b></td></tr><tr><td>Kontostand</td><td class="r">${money(s0.money)}</td></tr></table></div></div>`;
}
