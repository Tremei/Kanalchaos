// Deterministischer Zufallsgenerator (mulberry32), Zustand speicherbar
export class RNG {
  constructor(seed = Date.now()) { this.s = (seed >>> 0) || 1; }
  next() {
    let t = (this.s = (this.s + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  gauss() { return (this.next() + this.next() + this.next() + this.next() - 2) / 2; }
}

// globale Instanz – wird beim Laden aus dem Spielstand gesetzt
export const R = new RNG(12345);
export function seedRNG(s) { R.s = (s >>> 0) || 1; }
