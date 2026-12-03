// Pixel-Grafik-Werkzeuge: Mini-Schrift, Figuren, Porträts – alles prozedural gezeichnet
export function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

// ---- 3x5 Pixelschrift für Schilder ----
const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 'Ä': '101010101111101', 'Ö': '101010101101010', 'Ü': '101000101101111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '?': '110001010000010', '!': '010010010000010', ':': '000010000010000', '-': '000000111000000', '.': '000000000000010',
  '/': '001001010100100', ' ': '000000000000000', '+': '000010111010000', '&': '010101010101011', '%': '101001010100101',
};
export function textWidth(s, sc = 1) { return s.length * 4 * sc - sc; }
export function pixText(ctx, s, x, y, c, sc = 1) {
  ctx.fillStyle = c;
  s = s.toUpperCase();
  for (let i = 0; i < s.length; i++) {
    const g = G[s[i]] || G['?'];
    for (let k = 0; k < 15; k++) if (g[k] === '1') ctx.fillRect(Math.round(x + (i * 4 + (k % 3)) * sc), Math.round(y + Math.floor(k / 3) * sc), sc, sc);
  }
}
export function pixTextC(ctx, s, cx, y, c, sc = 1) { pixText(ctx, s, cx - textWidth(s, sc) / 2, y, c, sc); }

// ---- Figuren (ca. 10x22 Pixel) ----
export const LOOKS = {
  manager0: { skin: '#f1c27d', hair: '#5a3a1e', style: 'short', shirt: '#d8343c', pants: '#2b2b3a', shoes: '#111', tie: '#f2e14c' },
  manager1: { skin: '#e0ac69', hair: '#1c1c1c', style: 'slick', shirt: '#2f7ad8', pants: '#222', shoes: '#111', tie: '#ddd' },
  manager2: { skin: '#f6d0a8', hair: '#c9a14a', style: 'long', shirt: '#36a852', pants: '#3a2b2b', shoes: '#4a2a10' },
  manager3: { skin: '#c68642', hair: '#2a1a0a', style: 'afro', shirt: '#e0a020', pants: '#333', shoes: '#111' },
  hausmeister: { skin: '#e8b98a', hair: '#888', style: 'cap', cap: '#3d5a80', shirt: '#4a6f8a', pants: '#4a6f8a', shoes: '#222', extra: 'broom', beard: '#777' },
  bote: { skin: '#d9a066', hair: '#222', style: 'cap', cap: '#e0a020', shirt: '#e0a020', pants: '#5a4a2a', shoes: '#222', extra: 'package' },
  putz: { skin: '#f3d1b5', hair: '#b04a2a', style: 'bun', shirt: '#7ab3a8', pants: '#7ab3a8', shoes: '#eee', extra: 'bucket' },
  star: { skin: '#f1c27d', hair: '#f7e26b', style: 'long', shirt: '#c43bd0', pants: '#111', shoes: '#c43bd0', extra: 'shades' },
};

export function managerLook(colorIdx, colors) {
  const base = { ...LOOKS['manager' + colorIdx] };
  base.shirt = colors[colorIdx].main;
  return base;
}

export function drawPerson(ctx, x, y, look, t = 0, dir = 1, walking = false) {
  // x = Mitte, y = Füße
  const ox = Math.round(x - 5), oy = Math.round(y - 22);
  const P = (px, py, w, h, c) => {
    const rx = dir >= 0 ? px : 10 - px - w;
    ctx.fillStyle = c; ctx.fillRect(ox + rx, oy + py, w, h);
  };
  const step = walking ? Math.floor(t * 2.2) % 4 : 0;
  // Beine
  const legA = step === 1 ? -1 : step === 3 ? 1 : 0;
  P(2, 15, 3, 5 + (legA < 0 ? -1 : 0), look.pants);
  P(5, 15, 3, 5 + (legA > 0 ? -1 : 0), look.pants);
  P(1 + (legA < 0 ? 1 : 0), 20 + (legA < 0 ? -1 : 0), 4, 2, look.shoes);
  P(5 + (legA > 0 ? 0 : 0), 20 + (legA > 0 ? -1 : 0), 4, 2, look.shoes);
  // Oberkörper
  P(1, 8, 8, 7, look.shirt);
  P(4, 8, 2, 1, look.skin);
  if (look.tie) P(4, 9, 2, 5, look.tie);
  // Arme (schwingen beim Gehen)
  const sw = walking ? (step === 1 ? 1 : step === 3 ? -1 : 0) : 0;
  P(0, 8 + Math.max(0, sw), 1, 6, shade(look.shirt, -30));
  P(9, 8 + Math.max(0, -sw), 1, 6, shade(look.shirt, -30));
  P(0, 14 + Math.max(0, sw), 1, 1, look.skin);
  P(9, 14 + Math.max(0, -sw), 1, 1, look.skin);
  // Kopf
  P(2, 1, 6, 6, look.skin);
  P(4, 7, 2, 1, look.skin);
  P(6, 3, 1, 1, '#222');           // Auge (Blickrichtung)
  P(3, 3, 1, 1, '#222');
  P(4, 5, 3, 1, shade(look.skin, -45));
  if (look.beard) { P(2, 5, 6, 2, look.beard); P(4, 5, 3, 1, shade(look.beard, -40)); }
  if (look.extra === 'shades') P(2, 3, 6, 1, '#111');
  // Haare
  switch (look.style) {
    case 'short': P(2, 0, 6, 2, look.hair); P(2, 2, 1, 2, look.hair); break;
    case 'slick': P(1, 0, 8, 2, look.hair); P(1, 2, 1, 3, look.hair); break;
    case 'long': P(1, 0, 8, 2, look.hair); P(1, 2, 2, 7, look.hair); P(7, 2, 1, 3, look.hair); break;
    case 'afro': P(1, -1, 8, 3, look.hair); P(1, 2, 1, 3, look.hair); P(8, 2, 1, 3, look.hair); break;
    case 'bun': P(2, 0, 6, 2, look.hair); P(1, -2, 3, 3, look.hair); break;
    case 'cap': P(2, 0, 6, 2, look.cap); P(6, 1, 3, 1, look.cap); P(2, 2, 1, 2, look.hair); break;
  }
  // Extras
  if (look.extra === 'broom') { P(10, 4, 1, 17, '#8b5a2b'); P(9, 19, 3, 3, '#d8b45a'); }
  if (look.extra === 'package') { P(-1, 10, 6, 5, '#b5835a'); P(1, 10, 1, 5, '#e8d6a0'); }
  if (look.extra === 'bucket') { P(9, 15, 4, 4, '#888'); P(9, 15, 4, 1, '#bbb'); }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

// ---- Porträts für die Räume (Brustbild, u = Pixelgröße) ----
export const NPCS = {
  filmhandel: { name: 'Fredo Filmriss', skin: '#f0c08a', hair: '#3b2a1a', style: 'curly', shirt: '#7a4a2a', collar: '#e8d8b0', mustache: '#3b2a1a', glasses: true },
  werbung: { name: 'Gloria Glanz', skin: '#f7d4b0', hair: '#e8b84a', style: 'big', shirt: '#e0457b', collar: '#ffffff', earring: '#f2e14c', lips: '#c2185b' },
  auktion: { name: 'Bodo Bieter', skin: '#f2c9a0', hair: '#cfcfcf', style: 'side', shirt: '#222', collar: '#fff', bow: '#a01818', monocle: true },
  studio: { name: 'Regisseurin Ruth Rolle', skin: '#d9a066', hair: '#222', style: 'beret', beret: '#a01818', shirt: '#333', collar: '#555', glasses: true },
  bank: { name: 'Herr Zinsmeyer', skin: '#f4cfa8', hair: '#666', style: 'bald', shirt: '#2a3a5a', collar: '#fff', tie: '#5a1a1a', glasses: true },
  technik: { name: 'Ingrid Antenne', skin: '#f1c27d', hair: '#a0522d', style: 'pony', shirt: '#e07020', collar: '#f0f0f0', headset: true },
  agentur: { name: 'Herr Schattenmann', skin: '#3a3a3a', hair: '#111', style: 'hat', hat: '#1a1a1a', shirt: '#4a4232', collar: '#4a4232', shadow: true },
  kantine: { name: 'Erna Eintopf', skin: '#f3c9a5', hair: '#eee', style: 'chef', shirt: '#fafafa', collar: '#ddd', cheeks: true },
  statistik: { name: 'Dr. Quentin Quote', skin: '#e8b98a', hair: '#333', style: 'side', shirt: '#f0f0f0', collar: '#fff', tie: '#2f7ad8', glasses: true },
  chef: { name: 'Direktor Hagen Wolkenbruch', skin: '#f2b899', hair: '#888', style: 'bald', shirt: '#30303a', collar: '#fff', tie: '#7a1010', mustache: '#888', brows: true, cheeks: true },
  kiosk: { name: 'Kalle Kladde', skin: '#e0ac69', hair: '#555', style: 'cap', cap: '#22344a', shirt: '#22344a', collar: '#c0a040', mustache: '#444' },
  archiv: { name: 'Archivar Arno', skin: '#f1d1b0', hair: '#aaa', style: 'curly', shirt: '#6a6a4a', collar: '#ddd', glasses: true, beard: '#bbb' },
  news: { name: 'Nina Nachricht', skin: '#c68642', hair: '#1a1a1a', style: 'bob', shirt: '#2f7ad8', collar: '#fff', earring: '#ddd' },
  buero: { name: 'Sekretärin Susi', skin: '#f6d0a8', hair: '#8a3a1a', style: 'big', shirt: '#9a7ad8', collar: '#fff', glasses: true },
};

export function drawBust(ctx, cx, by, n, u = 4, talk = 0) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * u), Math.round(by + y * u), Math.round(w * u), Math.round(h * u)); };
  // Schultern / Körper (y=0 ist oberer Kopfrand, Körper endet ~y=30)
  R(-11, 20, 22, 12, n.shirt);
  R(-12, 22, 1, 10, shade(n.shirt, -25)); R(11, 22, 1, 10, shade(n.shirt, -25));
  R(-3, 19, 6, 3, n.collar);
  R(-2, 20, 4, 2, n.skin);
  if (n.tie) { R(-1, 21, 2, 2, n.tie); R(-1.5, 23, 3, 7, n.tie); }
  if (n.bow) { R(-3, 20, 2, 2, n.bow); R(1, 20, 2, 2, n.bow); R(-1, 20.5, 2, 1, shade(n.bow, -30)); }
  // Hals & Kopf
  R(-2, 16, 4, 4, shade(n.skin, -20));
  R(-6, 2, 12, 15, n.skin);
  R(-7, 5, 1, 9, n.skin); R(6, 5, 1, 9, n.skin);
  R(-8, 8, 1, 3, shade(n.skin, -15)); R(7, 8, 1, 3, shade(n.skin, -15));   // Ohren
  if (n.earring) { R(-8, 11, 1, 1, n.earring); R(7, 11, 1, 1, n.earring); }
  // Gesicht
  const eye = n.shadow ? '#d0d040' : '#1a1a1a';
  if (n.brows) { R(-5, 6, 4, 1, n.hair); R(1, 6, 4, 1, n.hair); }
  R(-4, 8, 2, 2, n.shadow ? eye : '#fff'); R(2, 8, 2, 2, n.shadow ? eye : '#fff');
  if (!n.shadow) { R(-3, 8.5, 1, 1.5, eye); R(3, 8.5, 1, 1.5, eye); }
  R(-0.5, 9, 1.5, 4, shade(n.skin, -25));      // Nase
  if (n.cheeks) { R(-5, 11, 2, 1.5, '#e88a8a'); R(3, 11, 2, 1.5, '#e88a8a'); }
  const mouthOpen = talk ? 1.5 : 0.8;
  R(-2, 14, 4, mouthOpen, n.lips || shade(n.skin, -70));
  if (n.mustache) R(-3.5, 13, 7, 1.5, n.mustache);
  if (n.beard) { R(-6, 13, 12, 4, n.beard); R(-2, 14, 4, mouthOpen, shade(n.beard, -60)); }
  if (n.glasses) { ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1, u * 0.5);
    ctx.strokeRect(cx - 5 * u, by + 7 * u, 4 * u, 4 * u); ctx.strokeRect(cx + 1 * u, by + 7 * u, 4 * u, 4 * u); R(-1, 8, 2, 0.5, '#222'); }
  if (n.monocle) { ctx.strokeStyle = '#d4af37'; ctx.lineWidth = u * 0.6; ctx.beginPath(); ctx.arc(cx + 3 * u, by + 9 * u, 2.6 * u, 0, 7); ctx.stroke(); R(5, 11, 0.5, 8, '#d4af37'); }
  if (n.headset) { R(-8, 4, 1, 8, '#333'); R(-7, 1, 14, 1, '#333'); R(-9, 7, 2, 4, '#444'); R(-7, 13, 4, 0.8, '#333'); R(-3.5, 13, 1.5, 1.5, '#111'); }
  // Haare
  const h = n.hair;
  switch (n.style) {
    case 'curly': for (let i = -7; i < 7; i += 2) R(i, 0 + (i % 4 === 0 ? 0 : 1), 2.5, 3, h); R(-7, 2, 2, 6, h); R(5, 2, 2, 6, h); break;
    case 'big': R(-9, -1, 18, 5, h); R(-10, 2, 4, 15, h); R(6, 2, 4, 15, h); R(-8, -2, 16, 2, shade(h, 20)); break;
    case 'side': R(-6, 0, 12, 3, h); R(-7, 1, 2, 7, h); R(5, 1, 2, 5, h); R(-2, 0, 1, 2, shade(h, -40)); break;
    case 'bald': R(-7, 6, 2, 5, h); R(5, 6, 2, 5, h); R(-3, 2.5, 3, 1, shade(n.skin, 30)); break;
    case 'pony': R(-7, 0, 14, 5, h); R(-7, 5, 2, 10, h); R(5, 5, 2, 10, h); R(6, 9, 3, 9, h); break;
    case 'beret': R(-6, 0, 12, 3, h); R(-8, -2, 15, 3, n.beret); R(4, -3, 2, 1, n.beret); break;
    case 'hat': R(-10, 1, 20, 2, n.hat); R(-6, -4, 12, 6, n.hat); R(-6, 0, 12, 1, '#5a4a2a'); break;
    case 'chef': R(-6, -6, 12, 8, '#fff'); R(-7, -7, 5, 4, '#fff'); R(2, -8, 5, 5, '#fff'); R(-6, 1, 12, 1, '#ddd'); R(-7, 3, 1, 4, h); R(6, 3, 1, 4, h); break;
    case 'cap': R(-7, -1, 14, 4, n.cap); R(-8, 2, 16, 1.5, shade(n.cap, -20)); R(-1.5, 0, 3, 2, '#c0a040'); R(-7, 3, 1, 4, h); R(6, 3, 1, 4, h); break;
    case 'bob': R(-7, 0, 14, 4, h); R(-8, 2, 3, 13, h); R(5, 2, 3, 13, h); break;
  }
}
