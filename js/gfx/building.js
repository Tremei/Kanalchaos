// Darstellung des Sender-Hochhauses (Querschnitt) – eigene Pixel-Art
import { ROOMS, FLOORS, STATION_COLORS } from '../core/constants.js';
import { W, H, FLOOR_H, GROUND, ELEV_X, floorY } from '../core/world.js';
import { rect, pixText, pixTextC, textWidth, drawPerson, LOOKS, managerLook, shade } from './pixel.js';
import { RNG } from '../core/rng.js';

const BX0 = 16, BX1 = 624, SHAFT0 = 302, SHAFT1 = 338;
let staticLayer = null, staticKey = '';

function floorWall(f, state) {
  if (f >= 3 && f <= 5) {
    const s = state.stations[f - 3];
    return mix('#b8b0a0', STATION_COLORS[s.colorIdx].main, 0.28);
  }
  return ['#c8b896', '#8fa6b4', '#a493b6', '', '', '', '#86977f', '#c0a27a'][f];
}
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0');
}

function buildStatic(state) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const rng = new RNG(99);
  for (let f = 0; f < FLOORS; f++) {
    const y1 = floorY(f), y0 = y1 - FLOOR_H;
    const wall = floorWall(f, state);
    rect(ctx, BX0, y0, BX1 - BX0, FLOOR_H, wall);
    // Tapetenmuster
    for (let x = BX0; x < BX1; x += 8) rect(ctx, x, y0 + 4, 1, FLOOR_H - 8, shade(wall, -8));
    if (f === 0) { for (let x = BX0; x < BX1; x += 8) for (let k = 0; k < 2; k++) rect(ctx, x + (k * 4), y1 - 4 + (k ? 0 : 0), 4, 4, (x / 8 + k) % 2 ? '#e8e0d0' : '#3a3a3a'); }
    // Sockelleiste & Decke
    rect(ctx, BX0, y1 - 3, BX1 - BX0, 3, shade(wall, -60));
    rect(ctx, BX0, y0, BX1 - BX0, 4, '#4a4a52');
    rect(ctx, BX0, y0 + 4, BX1 - BX0, 1, '#2a2a30');
    // Deko auf freien Plätzen
    const doors = ROOMS.filter(r => r.floor === f).map(r => r.x);
    const free = (x, w) => x - w / 2 > BX0 + 4 && x + w / 2 < BX1 - 4 && !(x + w / 2 > SHAFT0 - 6 && x - w / 2 < SHAFT1 + 6) && doors.every(d => Math.abs(d - x) > 18 + w / 2);
    const items = ['plant', 'window', 'poster', 'cooler', 'bench', 'window', 'lamp', 'clock', 'window', 'plant'];
    let tries = 0, placed = 0;
    const used = [];
    while (placed < 5 && tries++ < 60) {
      const x = Math.round(rng.range(BX0 + 16, BX1 - 16));
      const it = rng.pick(items);
      const w = it === 'window' ? 26 : it === 'bench' ? 22 : 12;
      if (!free(x, w) || used.some(u => Math.abs(u - x) < 30)) continue;
      used.push(x); placed++;
      drawDeco(ctx, it, x, y1, rng, f);
    }
    // Etagennummer an der Wand neben dem Schacht
    rect(ctx, SHAFT0 - 14, y0 + 10, 10, 9, '#2a2a30');
    pixText(ctx, String(f), SHAFT0 - 11, y0 + 12, '#ffd34a');
  }
  // Außenwände
  rect(ctx, BX0 - 4, floorY(FLOORS - 1) - FLOOR_H, 4, FLOORS * FLOOR_H, '#5a5560');
  rect(ctx, BX1, floorY(FLOORS - 1) - FLOOR_H, 4, FLOORS * FLOOR_H, '#5a5560');
  // Türen
  for (const r of ROOMS) drawDoor(ctx, r, state, false);
  return cv;
}

function drawDeco(ctx, it, x, y1, rng, f) {
  switch (it) {
    case 'plant':
      rect(ctx, x - 4, y1 - 11, 8, 8, '#a0522d'); rect(ctx, x - 4, y1 - 11, 8, 2, '#c06a3a');
      for (let i = 0; i < 6; i++) rect(ctx, x - 6 + rng.int(0, 10), y1 - 22 + rng.int(0, 10), 3, 4, i % 2 ? '#2e8b3a' : '#4caf50');
      break;
    case 'window':
      rect(ctx, x - 13, y1 - 34, 26, 22, '#3a3a44'); rect(ctx, x - 11, y1 - 32, 22, 18, '#7ec8e3');
      rect(ctx, x - 1, y1 - 32, 2, 18, '#3a3a44'); rect(ctx, x - 11, y1 - 24, 22, 2, '#3a3a44');
      rect(ctx, x - 9, y1 - 30, 3, 3, '#c7ecf7');
      break;
    case 'poster': {
      const c = rng.pick(['#e0533c', '#3fb6c9', '#f2c14e', '#7ccf5b', '#e57fa8']);
      rect(ctx, x - 6, y1 - 34, 12, 16, '#f0ead6'); rect(ctx, x - 5, y1 - 33, 10, 9, c);
      rect(ctx, x - 3, y1 - 31, 6, 5, shade(c, 40)); rect(ctx, x - 4, y1 - 22, 8, 1, '#555'); rect(ctx, x - 4, y1 - 20, 5, 1, '#555');
      break; }
    case 'cooler':
      rect(ctx, x - 4, y1 - 16, 8, 13, '#e8e8f0'); rect(ctx, x - 3, y1 - 26, 6, 10, '#8fd3f4'); rect(ctx, x - 2, y1 - 27, 4, 1, '#5a9ab8');
      rect(ctx, x - 1, y1 - 12, 2, 2, '#3a7ad8');
      break;
    case 'bench':
      rect(ctx, x - 11, y1 - 10, 22, 3, '#8b5a2b'); rect(ctx, x - 10, y1 - 7, 2, 4, '#444'); rect(ctx, x + 8, y1 - 7, 2, 4, '#444');
      rect(ctx, x - 11, y1 - 16, 22, 2, '#8b5a2b');
      break;
    case 'lamp':
      rect(ctx, x - 1, y1 - 24, 2, 21, '#555'); rect(ctx, x - 5, y1 - 30, 10, 6, '#f2e1a0'); rect(ctx, x - 4, y1 - 5, 8, 2, '#555');
      break;
    case 'clock':
      rect(ctx, x - 5, y1 - 34, 10, 10, '#333'); rect(ctx, x - 4, y1 - 33, 8, 8, '#fff'); rect(ctx, x, y1 - 32, 1, 4, '#000'); rect(ctx, x, y1 - 29, 3, 1, '#000');
      break;
  }
}

function drawDoor(ctx, r, state, hover) {
  const y1 = floorY(r.floor);
  const x0 = r.x - 12, y0 = y1 - 34;
  const owner = r.owner !== undefined ? state.stations[r.owner] : null;
  const frame = owner ? STATION_COLORS[owner.colorIdx].dark : '#4a3018';
  rect(ctx, x0 - 2, y0 - 2, 28, 35, frame);
  rect(ctx, x0, y0, 24, 31, r.id === 'agentur' ? '#2a2a2a' : '#8a5a2c');
  rect(ctx, x0 + 2, y0 + 2, 9, 12, shade(r.id === 'agentur' ? '#2a2a2a' : '#8a5a2c', 15));
  rect(ctx, x0 + 13, y0 + 2, 9, 12, shade(r.id === 'agentur' ? '#2a2a2a' : '#8a5a2c', 15));
  rect(ctx, x0 + 2, y0 + 16, 9, 13, shade(r.id === 'agentur' ? '#2a2a2a' : '#8a5a2c', 15));
  rect(ctx, x0 + 13, y0 + 16, 9, 13, shade(r.id === 'agentur' ? '#2a2a2a' : '#8a5a2c', 15));
  rect(ctx, x0 + 19, y0 + 15, 2, 2, '#e8c34a');
  // Schild
  const t = r.sign, tw = textWidth(t);
  const sc = owner ? STATION_COLORS[owner.colorIdx].main : r.id === 'agentur' ? '#222' : '#1f2a44';
  rect(ctx, r.x - tw / 2 - 3, y0 - 10, tw + 6, 8, '#111');
  rect(ctx, r.x - tw / 2 - 2, y0 - 9, tw + 4, 6, sc);
  pixText(ctx, t, r.x - tw / 2, y0 - 9 + 0.5, '#fff');
  if (hover) { ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 1; ctx.strokeRect(x0 - 2.5, y0 - 2.5, 29, 36); }
}

export function invalidateBuilding() { staticLayer = null; }

function skyColors(minute) {
  const h = minute / 60;
  if (h < 7) return ['#2a2050', '#e08a5a'];
  if (h < 9) return ['#3f7fc8', '#f2c48a'];
  if (h < 17.5) return ['#3f8fe0', '#a8d8f0'];
  if (h < 20) return ['#3a4a9a', '#f08a4a'];
  if (h < 21.5) return ['#1f2050', '#7a3a6a'];
  return ['#0a0a20', '#1a1a3a'];
}

export function renderBuilding(ctx, state, world, hoverRoom, time) {
  const key = state.stations.map(s => s.colorIdx).join();
  if (!staticLayer || staticKey !== key) { staticLayer = buildStatic(state); staticKey = key; }
  // Himmel
  const [top, bot] = skyColors(state.minute);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const night = state.minute / 60 >= 21 || state.minute / 60 < 6.5;
  if (night) { const r = new RNG(5); for (let i = 0; i < 60; i++) { const tw = (Math.sin(time * 2 + i) + 1) / 2; rect(ctx, r.int(0, W), r.int(0, 200), 1, 1, tw > 0.3 ? '#fff' : '#889'); } }
  // Skyline hinten
  const r2 = new RNG(11);
  for (let x = -10; x < W; x += r2.int(18, 34)) {
    const h = r2.int(60, 220), w = r2.int(16, 30);
    rect(ctx, x, H - h, w, h, night ? '#141428' : '#5a6a88');
    if (night) for (let wy = H - h + 6; wy < H - 10; wy += 8) for (let wx = x + 3; wx < x + w - 3; wx += 6) if (r2.chance(0.35)) rect(ctx, wx, wy, 2, 3, '#f2d06a');
  }
  // Dach
  const roofY = floorY(FLOORS - 1) - FLOOR_H;
  rect(ctx, BX0 - 8, roofY - 6, BX1 - BX0 + 16, 6, '#4a4550');
  rect(ctx, BX0 - 8, roofY - 7, BX1 - BX0 + 16, 1, '#77707a');
  // Antennen der Sender
  state.stations.forEach((s, i) => {
    const ax = [130, 320, 510][i];
    const c = STATION_COLORS[s.colorIdx];
    rect(ctx, ax - 1, roofY - 34, 2, 28, '#888');
    for (let k = 0; k < 4; k++) rect(ctx, ax - 6 + k, roofY - 30 + k * 6, 12 - k * 2, 1, '#999');
    if (Math.floor(time * 2 + i) % 2) rect(ctx, ax - 1, roofY - 36, 3, 3, '#ff3030');
    rect(ctx, ax + 2, roofY - 32, 10, 6, c.main); pixText(ctx, s.short.slice(0, 2), ax + 3, roofY - 32, '#fff');
  });
  // Leuchtschrift
  const flick = Math.sin(time * 13) > -0.95;
  pixTextC(ctx, 'KANALCHAOS', 225, roofY - 19, flick ? '#ff5ab4' : '#6a2a4a', 2);
  // Gebäude
  ctx.drawImage(staticLayer, 0, 0);
  // Licht abends
  if (night) { ctx.fillStyle = 'rgba(20,20,60,0.18)'; ctx.fillRect(BX0, roofY, BX1 - BX0, GROUND - roofY); }
  // Hover-Tür
  if (hoverRoom) drawDoor(ctx, hoverRoom, state, true);
  // Bürgersteig
  rect(ctx, 0, GROUND, W, H - GROUND, '#6a6a70'); rect(ctx, 0, GROUND, W, 1, '#9a9aa0');
  for (let x = 0; x < W; x += 24) rect(ctx, x, GROUND + 1, 1, 7, '#5a5a60');
  // Fahrstuhlschacht
  renderElevator(ctx, state, world, time);
  // Figuren (außer Fahrgäste)
  for (const a of world.agents) {
    if (!a.visible || a.state === 'ride') continue;
    drawAgent(ctx, state, a, time);
  }
}

function drawAgent(ctx, state, a, time) {
  const fy = floorY(Math.round(a.floor * 100) / 100) - 3;
  const look = a.sid !== null ? managerLook(state.stations[a.sid].colorIdx, STATION_COLORS) : LOOKS[a.kind];
  const walking = a.state === 'walk';
  drawPerson(ctx, a.x, fy, look, a.anim, a.dir, walking);
  if (a.sid === 0) {
    const bob = Math.sin(time * 6) * 1.5;
    ctx.fillStyle = '#ffe14a';
    ctx.beginPath(); ctx.moveTo(a.x - 3, fy - 29 + bob); ctx.lineTo(a.x + 3, fy - 29 + bob); ctx.lineTo(a.x, fy - 25 + bob); ctx.fill();
  }
  if (a.state === 'wait' && Math.floor(time * 2) % 2) pixText(ctx, '...', a.x - 5, fy - 30, '#fff');
}

function renderElevator(ctx, state, world, time) {
  const e = world.elev;
  const top = floorY(FLOORS - 1) - FLOOR_H + 5;
  rect(ctx, SHAFT0, top, SHAFT1 - SHAFT0, GROUND - top, '#1c1c22');
  for (let y = top; y < GROUND; y += 6) rect(ctx, SHAFT0 + 2, y, SHAFT1 - SHAFT0 - 4, 1, '#25252c');
  // Kabel
  const cabY = floorY(e.pos);
  rect(ctx, ELEV_X - 6, top, 1, cabY - 38 - top, '#777'); rect(ctx, ELEV_X + 5, top, 1, cabY - 38 - top, '#777');
  // Kabine
  rect(ctx, SHAFT0 + 2, cabY - 38, SHAFT1 - SHAFT0 - 4, 37, '#9a8a6a');
  rect(ctx, SHAFT0 + 4, cabY - 35, SHAFT1 - SHAFT0 - 8, 32, '#c8b48a');
  rect(ctx, SHAFT0 + 4, cabY - 35, SHAFT1 - SHAFT0 - 8, 3, '#fff3c0');
  for (const a of e.riders) drawAgent(ctx, state, { ...a, floor: e.pos, state: 'ride' }, time);
  // Türen auf jeder Etage
  for (let f = 0; f < FLOORS; f++) {
    const y1 = floorY(f), y0 = y1 - 36;
    const open = Math.abs(e.pos - f) < 0.02 && (e.state === 'open' || e.state === 'closing') ? e.door : 0;
    const gap = Math.round(open * 15);
    const half = 16;
    rect(ctx, SHAFT0 - 2, y0 - 2, SHAFT1 - SHAFT0 + 4, 2, '#5a5a62');
    rect(ctx, SHAFT0 + 2, y0, half - gap, 33, '#8a96a8');
    rect(ctx, SHAFT1 - 2 - half + gap, y0, half - gap, 33, '#8a96a8');
    if (half - gap > 2) { rect(ctx, SHAFT0 + 2 + half - gap - 1, y0, 1, 33, '#5a6478'); rect(ctx, SHAFT1 - 2 - half + gap, y0, 1, 33, '#5a6478'); }
    // Anzeige
    rect(ctx, ELEV_X - 6, y0 - 8, 12, 6, '#111');
    pixText(ctx, String(Math.round(e.pos)), ELEV_X - 1, y0 - 8 + 0.5, '#ff6a3a');
    const waiting = world.agents.some(a => a.state === 'wait' && a.floor === f);
    if (waiting) rect(ctx, SHAFT1 + 2, y0 + 12, 2, 2, Math.floor(time * 3) % 2 ? '#ffde3a' : '#7a6a1a');
  }
}
