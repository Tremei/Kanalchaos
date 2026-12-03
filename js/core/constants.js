// Spielkonstanten
export const SLOTS = 9;                 // Sendeplätze 16:00 – 00:00
export const FIRST_HOUR = 16;
export const DAY_START = 6 * 60;        // 06:00
export const DAY_END = 25 * 60;         // 01:00 des Folgetags
export const START_YEAR = 1992;
export const OTHER_CHANNELS = 0.9;      // Konkurrenz durch Fremdsender
export const MAX_KOFFER = 12;
export const MAX_CONTRACTS = 10;

export const slotHour = (i) => (FIRST_HOUR + i) % 24;
export const slotLabel = (i) => String(slotHour(i)).padStart(2, '0') + ':00';

// Anteil der Bevölkerung vor dem Fernseher je Sendeplatz
export const WATCH = [0.10, 0.12, 0.16, 0.24, 0.36, 0.40, 0.31, 0.20, 0.11];

// Wie gut passt ein Genre zur Uhrzeit (16..24 Uhr)
export const GENRE_FIT = {
  action:    [0.70, 0.75, 0.85, 0.95, 1.10, 1.15, 1.10, 1.00, 0.90],
  komoedie:  [0.90, 0.95, 1.00, 1.05, 1.10, 1.05, 0.95, 0.90, 0.80],
  drama:     [0.70, 0.75, 0.80, 0.90, 1.05, 1.10, 1.05, 0.95, 0.85],
  krimi:     [0.70, 0.75, 0.85, 0.95, 1.15, 1.15, 1.05, 0.95, 0.85],
  horror:    [0.40, 0.45, 0.50, 0.60, 0.80, 0.95, 1.15, 1.25, 1.25],
  scifi:     [0.80, 0.85, 0.90, 0.95, 1.05, 1.10, 1.05, 1.00, 0.95],
  western:   [0.95, 1.00, 1.00, 0.95, 0.95, 0.90, 0.85, 0.80, 0.75],
  liebe:     [0.85, 0.90, 0.95, 1.00, 1.10, 1.05, 0.95, 0.85, 0.75],
  trick:     [1.30, 1.25, 1.10, 0.95, 0.70, 0.50, 0.40, 0.35, 0.30],
  doku:      [0.90, 0.90, 0.85, 0.85, 0.80, 0.80, 0.85, 0.90, 0.95],
  abenteuer: [1.05, 1.05, 1.00, 1.00, 1.05, 1.00, 0.95, 0.85, 0.80],
  erotik:    [0.20, 0.25, 0.30, 0.40, 0.60, 0.80, 1.10, 1.35, 1.45],
  show:      [1.10, 1.10, 1.05, 1.05, 1.00, 0.95, 0.90, 0.85, 0.80],
};

export const WEEKDAY_FACTOR = [0.96, 0.95, 0.97, 0.98, 1.04, 1.10, 1.08];

export const STATION_COLORS = [
  { main: '#d8343c', dark: '#8c1c22', light: '#ff8a8a', name: 'Rot' },
  { main: '#2f7ad8', dark: '#1a4687', light: '#8cc0ff', name: 'Blau' },
  { main: '#36a852', dark: '#1d6430', light: '#9be3a9', name: 'Grün' },
  { main: '#e0a020', dark: '#8c5f0c', light: '#ffd98a', name: 'Gelb' },
];

// Gebäude: 8 Etagen, Türen an festen Positionen
export const FLOORS = 8;
export const ROOMS = [
  { id: 'bank',        floor: 0, x: 92,  name: 'Bank',              sign: 'BANK' },
  { id: 'kiosk',       floor: 0, x: 548, name: 'Pförtner',          sign: 'INFO' },
  { id: 'filmhandel',  floor: 1, x: 110, name: 'Filmhändler',       sign: 'FILME' },
  { id: 'werbung',     floor: 1, x: 530, name: 'Werbeagentur',      sign: 'WERBUNG' },
  { id: 'auktion',     floor: 2, x: 110, name: 'Auktionshaus',      sign: 'AUKTION' },
  { id: 'studio',      floor: 2, x: 530, name: 'Produktionsstudio', sign: 'STUDIO' },
  // Sender-Etagen 3..5 (je Sender: Büro, Archiv, Nachrichten, Chef)
  ...[0, 1, 2].flatMap(s => [
    { id: `buero${s}`,  floor: 3 + s, x: 70,  name: 'Büro',          sign: 'BÜRO',  owner: s, kind: 'buero' },
    { id: `archiv${s}`, floor: 3 + s, x: 200, name: 'Archiv',        sign: 'ARCHIV', owner: s, kind: 'archiv' },
    { id: `news${s}`,   floor: 3 + s, x: 440, name: 'Nachrichten',   sign: 'NEWS',  owner: s, kind: 'news' },
    { id: `chef${s}`,   floor: 3 + s, x: 570, name: 'Chef',          sign: 'CHEF',  owner: s, kind: 'chef' },
  ]),
  { id: 'technik',     floor: 6, x: 110, name: 'Sendetechnik',      sign: 'TECHNIK' },
  { id: 'agentur',     floor: 6, x: 530, name: 'Agentur Schattenmann', sign: '???' },
  { id: 'kantine',     floor: 7, x: 110, name: 'Kantine',           sign: 'KANTINE' },
  { id: 'statistik',   floor: 7, x: 530, name: 'Marktforschung',    sign: 'QUOTEN' },
];
export const roomById = Object.fromEntries(ROOMS.map(r => [r.id, r]));
export const roomKind = (r) => r.kind || r.id;

export const fmtMoney = (v) => (v < 0 ? '-' : '') + Math.abs(Math.round(v)).toLocaleString('de-DE') + ' €';
export const fmtNum = (v) => Math.round(v).toLocaleString('de-DE');
export const fmtViewers = (v) => v >= 1e6 ? (v / 1e6).toFixed(2).replace('.', ',') + ' Mio' : Math.round(v / 1000).toLocaleString('de-DE') + ' Tsd';
export const fmtTime = (m) => { const h = Math.floor(m / 60) % 24, mi = Math.floor(m % 60); return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0'); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
