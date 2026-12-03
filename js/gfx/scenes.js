// Raum-Illustrationen (210 x 260 Pixel, doppelt skaliert)
import { rect, drawBust, NPCS, shade, pixTextC, pixText } from './pixel.js';
import { RNG } from '../core/rng.js';

export const SW = 210, SH = 260;

function shelves(ctx, x, y, w, h, rows, rng, kind = 'tape') {
  rect(ctx, x, y, w, h, '#5a3a20');
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const yy = Math.round(y + r * rh);
    rect(ctx, x, yy + rh - 3, w, 3, '#3a2210');
    for (let xx = x + 2; xx < x + w - 4; ) {
      const bw = kind === 'tape' ? rng.int(4, 6) : rng.int(3, 7), bh = Math.round(rh - 5 - rng.int(0, 4));
      const c = rng.pick(['#d8343c', '#2f7ad8', '#36a852', '#e0a020', '#8d7bd6', '#222', '#eee', '#c27a3a', '#3fb6c9']);
      rect(ctx, xx, yy + rh - 3 - bh, bw, bh, c);
      rect(ctx, xx + 1, yy + rh - 3 - bh + 2, bw - 2, 2, shade(c, 60));
      xx += bw + 1;
    }
  }
}

function wall(ctx, c, stripe = true) {
  rect(ctx, 0, 0, SW, SH, c);
  if (stripe) for (let x = 0; x < SW; x += 10) rect(ctx, x, 0, 1, 190, shade(c, -10));
  rect(ctx, 0, 190, SW, 70, shade(c, -45));
  rect(ctx, 0, 190, SW, 2, shade(c, -70));
}

function counter(ctx, y, c, h = 70) {
  rect(ctx, 0, y, SW, h, c);
  rect(ctx, 0, y, SW, 5, shade(c, 35));
  rect(ctx, 0, y + 5, SW, 1, shade(c, -50));
  for (let x = 16; x < SW; x += 46) rect(ctx, x, y + 12, 34, h - 22, shade(c, -15));
}

export function drawScene(ctx, room, t = 0, talk = 0, extra = {}) {
  ctx.imageSmoothingEnabled = false;
  const rng = new RNG(room.length * 77 + 3);
  const kind = room.replace(/\d$/, '');
  const npc = NPCS[kind];
  const bustX = SW / 2, bustY = 60;
  let front = null;
  switch (kind) {
    case 'filmhandel':
      wall(ctx, '#6a4a32');
      shelves(ctx, 8, 14, 194, 150, 5, rng);
      front = () => { counter(ctx, 168, '#8a5a2c', 92); rect(ctx, 20, 156, 26, 14, '#333'); rect(ctx, 24, 159, 6, 6, '#999'); rect(ctx, 33, 159, 6, 6, '#999'); rect(ctx, 150, 150, 30, 20, '#e8d8a0'); pixTextC(ctx, 'NEU!', 165, 156, '#c01818'); };
      break;
    case 'werbung':
      wall(ctx, '#c88ab4');
      for (let i = 0; i < 3; i++) { const x = 12 + i * 66; const c = ['#f2c14e', '#3fb6c9', '#7ccf5b'][i]; rect(ctx, x, 20, 54, 70, '#fff'); rect(ctx, x + 3, 23, 48, 40, c); rect(ctx, x + 14, 32, 20, 20, shade(c, 50)); rect(ctx, x + 6, 70, 40, 3, '#333'); rect(ctx, x + 6, 77, 28, 3, '#999'); }
      front = () => { counter(ctx, 176, '#f0f0f0', 84); rect(ctx, 30, 160, 20, 16, '#4caf50'); rect(ctx, 160, 164, 26, 12, '#333'); };
      break;
    case 'auktion':
      wall(ctx, '#7a1a22', false);
      for (let x = 0; x < SW; x += 14) { rect(ctx, x, 0, 7, 190, '#901f28'); rect(ctx, x + 7, 0, 2, 190, '#5a1018'); }
      rect(ctx, 80, 0, 50, 8, '#d4af37'); for (let i = 0; i < 5; i++) rect(ctx, 84 + i * 10, 8, 2, 8 + (i % 2) * 4, '#f2e1a0');
      front = () => { rect(ctx, 40, 160, 130, 100, '#5a3010'); rect(ctx, 40, 160, 130, 6, '#8a5a2c'); rect(ctx, 85, 180, 40, 30, '#d4af37'); pixTextC(ctx, 'LOS', 105, 192, '#5a3010', 2);
        rect(ctx, 140, 150, 18, 7, '#6a3a1a'); rect(ctx, 147, 157, 3, 6, '#6a3a1a'); };
      break;
    case 'studio':
      rect(ctx, 0, 0, SW, SH, '#141418');
      for (let i = 0; i < 3; i++) { const x = 30 + i * 75; rect(ctx, x, 4, 14, 10, '#444'); ctx.fillStyle = 'rgba(255,240,180,0.10)'; ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x + 14, 14); ctx.lineTo(x + 50, 200); ctx.lineTo(x - 36, 200); ctx.fill(); }
      rect(ctx, 0, 200, SW, 60, '#2a2a30');
      front = () => { rect(ctx, 150, 140, 40, 26, '#333'); rect(ctx, 140, 148, 12, 10, '#555'); rect(ctx, 166, 166, 3, 60, '#555'); rect(ctx, 150, 220, 36, 3, '#555'); if (Math.floor(t * 2) % 2) rect(ctx, 184, 143, 3, 3, '#f00');
        rect(ctx, 10, 180, 60, 80, '#e0a020'); pixTextC(ctx, 'RUHE!', 40, 200, '#111', 2); };
      break;
    case 'bank':
      wall(ctx, '#d8d0c0');
      ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.arc(170, 70, 30, 0, 7); ctx.fill(); ctx.fillStyle = '#bbb'; ctx.beginPath(); ctx.arc(170, 70, 22, 0, 7); ctx.fill(); rect(ctx, 168, 50, 4, 40, '#777'); rect(ctx, 150, 68, 40, 4, '#777');
      front = () => { counter(ctx, 170, '#5a4030', 90); for (let x = 20; x < SW - 10; x += 12) rect(ctx, x, 100, 2, 70, '#c8a030'); rect(ctx, 10, 98, SW - 20, 3, '#c8a030'); rect(ctx, 60, 160, 30, 10, '#f2e14c'); rect(ctx, 62, 156, 26, 4, '#e0c020'); };
      break;
    case 'technik':
      wall(ctx, '#1f2f4a');
      for (let i = 0; i < 2; i++) { const x = 8 + i * 150; rect(ctx, x, 20, 44, 160, '#333a44'); for (let k = 0; k < 14; k++) rect(ctx, x + 6 + (k % 3) * 12, 28 + Math.floor(k / 3) * 14, 6, 4, ((k + Math.floor(t * 3)) % 5) ? '#36a852' : '#ff4040'); }
      front = () => { counter(ctx, 176, '#555d6a', 84); rect(ctx, 40, 150, 40, 26, '#111'); for (let x = 0; x < 36; x++) rect(ctx, 42 + x, 162 + Math.round(Math.sin(x / 3 + t * 5) * 6), 1, 1, '#3f3'); };
      break;
    case 'agentur':
      rect(ctx, 0, 0, SW, SH, '#0c0c10');
      ctx.fillStyle = 'rgba(255,230,150,0.12)'; ctx.beginPath(); ctx.moveTo(95, 10); ctx.lineTo(115, 10); ctx.lineTo(170, 200); ctx.lineTo(40, 200); ctx.fill();
      rect(ctx, 104, 0, 2, 10, '#444'); rect(ctx, 96, 10, 18, 5, '#3a3a2a');
      for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(200,200,200,0.06)'; ctx.beginPath(); ctx.arc(60 + i * 18 + Math.sin(t + i) * 6, 120 - i * 14 - (t * 8 % 20), 10, 0, 7); ctx.fill(); }
      front = () => { rect(ctx, 20, 180, 170, 80, '#1a140c'); rect(ctx, 20, 180, 170, 4, '#2a2014'); rect(ctx, 130, 168, 30, 12, '#e8e0c0'); rect(ctx, 133, 171, 24, 1, '#333'); };
      break;
    case 'kantine':
      rect(ctx, 0, 0, SW, SH, '#eae6dc'); for (let x = 0; x < SW; x += 12) for (let y = 0; y < 190; y += 12) rect(ctx, x, y, 11, 11, (x + y) % 24 ? '#f4f0e6' : '#dcd6c8');
      rect(ctx, 0, 190, SW, 70, '#9a8a7a');
      rect(ctx, 150, 40, 40, 60, '#888'); rect(ctx, 156, 50, 28, 18, '#333'); rect(ctx, 166, 74, 8, 14, '#222'); pixTextC(ctx, 'KAFFEE', 170, 92, '#fff');
      front = () => { counter(ctx, 172, '#b0b8c0', 88); rect(ctx, 20, 154, 30, 18, '#777'); rect(ctx, 18, 152, 34, 3, '#999'); for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(30 + i * 6, 146 - ((t * 10 + i * 5) % 20), 3, 0, 7); ctx.fill(); } };
      break;
    case 'statistik':
      wall(ctx, '#d8dce8');
      rect(ctx, 10, 20, 80, 70, '#fff'); for (let i = 0; i < 5; i++) rect(ctx, 18 + i * 14, 80 - (i * 11 + 10), 10, i * 11 + 10, ['#d8343c', '#2f7ad8', '#36a852', '#e0a020', '#8d7bd6'][i]);
      rect(ctx, 130, 20, 70, 70, '#fff'); ctx.fillStyle = '#2f7ad8'; ctx.beginPath(); ctx.moveTo(165, 55); ctx.arc(165, 55, 25, 0, 2.5); ctx.fill(); ctx.fillStyle = '#d8343c'; ctx.beginPath(); ctx.moveTo(165, 55); ctx.arc(165, 55, 25, 2.5, 4.4); ctx.fill(); ctx.fillStyle = '#36a852'; ctx.beginPath(); ctx.moveTo(165, 55); ctx.arc(165, 55, 25, 4.4, 6.29); ctx.fill();
      front = () => counter(ctx, 176, '#6a7a9a', 84);
      break;
    case 'chef':
      wall(ctx, '#6a4428', false);
      for (let x = 0; x < SW; x += 30) rect(ctx, x, 0, 2, 190, '#4a2c18');
      rect(ctx, 120, 20, 80, 70, '#2a2a30'); rect(ctx, 124, 24, 72, 62, '#7ab0e0'); for (let i = 0; i < 6; i++) rect(ctx, 126 + i * 12, 60 - (i % 3) * 10, 9, 26 + (i % 3) * 10, '#4a5a7a');
      rect(ctx, 14, 30, 30, 36, '#d4af37'); rect(ctx, 17, 33, 24, 30, '#5a7a5a');
      front = () => { rect(ctx, 0, 168, SW, 92, '#4a2810'); rect(ctx, 0, 168, SW, 6, '#7a4a20'); rect(ctx, 20, 150, 16, 18, '#d4af37'); rect(ctx, 24, 144, 8, 8, '#d4af37'); rect(ctx, 150, 156, 34, 12, '#f0f0f0'); rect(ctx, 156, 152, 22, 4, '#ddd'); };
      break;
    case 'kiosk':
      wall(ctx, '#c8b896');
      rect(ctx, 20, 20, 70, 60, '#7a5a3a'); for (let i = 0; i < 12; i++) { rect(ctx, 28 + (i % 4) * 16, 28 + Math.floor(i / 4) * 17, 2, 4, '#ccc'); rect(ctx, 26 + (i % 4) * 16, 32 + Math.floor(i / 4) * 17, 6, 6, '#d4af37'); }
      rect(ctx, 130, 20, 66, 80, '#5a6a7a'); for (let i = 0; i < 8; i++) rect(ctx, 134 + (i % 4) * 15, 26 + Math.floor(i / 4) * 34, 12, 28, '#3a4a5a');
      front = () => counter(ctx, 172, '#8a6a4a', 88);
      break;
    case 'buero':
      wall(ctx, extra.color ? shade(extra.color, -40) : '#7a6a5a');
      for (let i = 0; i < 3; i++) { const x = 16 + i * 64; rect(ctx, x, 20, 48, 38, '#222'); const bars = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f']; for (let k = 0; k < 7; k++) rect(ctx, x + 3 + k * 6, 23, 6, 32, bars[k]); }
      front = () => { rect(ctx, 0, 172, SW, 88, '#6a4a2a'); rect(ctx, 0, 172, SW, 5, '#8a6a3a'); rect(ctx, 30, 150, 34, 22, '#ddd'); rect(ctx, 33, 153, 28, 14, '#2a5a8a'); rect(ctx, 150, 160, 30, 12, '#222'); };
      break;
    case 'archiv':
      wall(ctx, '#5a5040');
      shelves(ctx, 4, 6, 60, 180, 6, rng); shelves(ctx, 146, 6, 60, 180, 6, rng);
      front = () => { counter(ctx, 178, '#6a5a40', 82); rect(ctx, 80, 160, 50, 18, '#a08050'); rect(ctx, 82, 162, 46, 3, '#c0a070'); };
      break;
    case 'news':
      wall(ctx, '#1a3a6a', false);
      ctx.fillStyle = '#2f6ab8'; ctx.beginPath(); ctx.arc(105, 70, 56, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5a9ae8'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(105, 70, Math.abs(i) * 14 + 2, 56, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(49, 70 + i * 20); ctx.lineTo(161, 70 + i * 20); ctx.stroke(); }
      front = () => { rect(ctx, 0, 174, SW, 86, '#0e2240'); rect(ctx, 0, 174, SW, 5, '#5a9ae8'); pixTextC(ctx, 'NACHRICHTEN', 105, 200, '#fff', 2); rect(ctx, 150, 156, 30, 18, '#ddd'); rect(ctx, 152, 150 - (t * 6 % 8), 26, 8, '#fff'); };
      break;
    default:
      wall(ctx, '#888');
  }
  if (npc) drawBust(ctx, bustX, bustY, npc, 4, talk);
  if (front) front();
}
