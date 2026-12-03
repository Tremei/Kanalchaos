// Einfache synthetische Geräusche (WebAudio), keine fremden Sounddateien
let ac = null;
export const sound = { on: true, music: false };
function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } } return ac; }

function tone(freq, dur, type = 'square', vol = 0.05, delay = 0, slide = 0) {
  if (!sound.on) return;
  const a = ctx(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  click: () => tone(660, 0.05, 'square', 0.03),
  ding: () => { tone(1046, 0.25, 'sine', 0.06); tone(1318, 0.35, 'sine', 0.05, 0.12); },
  cash: () => { tone(988, 0.08, 'square', 0.04); tone(1318, 0.18, 'square', 0.04, 0.08); },
  bad: () => { tone(220, 0.2, 'sawtooth', 0.04); tone(165, 0.3, 'sawtooth', 0.04, 0.15); },
  door: () => tone(140, 0.12, 'triangle', 0.08, 0, -60),
  boss: () => { tone(392, 0.12, 'square', 0.05); tone(392, 0.12, 'square', 0.05, 0.16); tone(523, 0.3, 'square', 0.05, 0.32); },
  news: () => { tone(880, 0.05, 'square', 0.025); tone(1175, 0.05, 'square', 0.025, 0.07); },
  fanfare: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'square', 0.05, i * 0.13)); },
};

// Kleine prozedurale Hintergrundmelodie (eigene Komposition aus Zufallsmustern)
let musicTimer = null;
export function setMusic(on) {
  sound.music = on;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!on) return;
  const scale = [262, 294, 330, 392, 440, 523, 587, 659];
  const bass = [131, 131, 175, 196];
  let step = 0;
  const pattern = Array.from({ length: 32 }, (_, i) => (i % 4 === 0 || Math.random() < 0.35) ? scale[Math.floor(Math.random() * scale.length)] : 0);
  musicTimer = setInterval(() => {
    if (!sound.on) return;
    const n = pattern[step % 32];
    if (n) tone(n, 0.16, 'square', 0.018);
    if (step % 8 === 0) tone(bass[Math.floor(step / 8) % 4], 0.5, 'triangle', 0.03);
    step++;
  }, 190);
}
