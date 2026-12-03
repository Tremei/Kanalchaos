// Speichern & Laden im Browser (localStorage)
import { R, seedRNG } from './rng.js';
const KEY = 'kanalchaos_save_';
export const SLOTS_SAVE = ['auto', '1', '2', '3'];

export function saveGame(state, slot) {
  state.rngS = R.s;
  const data = { savedAt: Date.now(), state };
  try {
    localStorage.setItem(KEY + slot, JSON.stringify(data));
    return true;
  } catch (e) { console.warn(e); return false; }
}
export function loadGame(slot) {
  const raw = localStorage.getItem(KEY + slot);
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    seedRNG(d.state.rngS);
    return d.state;
  } catch { return null; }
}
export function saveInfo(slot) {
  const raw = localStorage.getItem(KEY + slot);
  if (!raw) return null;
  try {
    const d = JSON.parse(raw); const s = d.state;
    return { when: new Date(d.savedAt).toLocaleString('de-DE'), day: s.day, name: s.stations[0].name, money: s.stations[0].money, mode: s.mode, missionId: s.missionId };
  } catch { return null; }
}
export function deleteSave(slot) { localStorage.removeItem(KEY + slot); }

export function loadPrefs() { try { return JSON.parse(localStorage.getItem('kanalchaos_prefs')) || {}; } catch { return {}; } }
export function savePrefs(p) { try { localStorage.setItem('kanalchaos_prefs', JSON.stringify(p)); } catch {} }
export function loadCampaign() { try { return JSON.parse(localStorage.getItem('kanalchaos_campaign')) || { unlocked: 1, done: [] }; } catch { return { unlocked: 1, done: [] }; } }
export function saveCampaign(c) { try { localStorage.setItem('kanalchaos_campaign', JSON.stringify(c)); } catch {} }
