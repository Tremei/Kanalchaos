// Kleiner Ereignis-Bus zwischen Simulation und Oberfläche
const listeners = {};
export const bus = {
  on(ev, fn) { (listeners[ev] ||= []).push(fn); return () => this.off(ev, fn); },
  off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); },
  emit(ev, data) { for (const fn of (listeners[ev] || []).slice()) fn(data); },
};

// Nachricht an den Spieler (nur wenn sie den Spieler-Sender betrifft)
export function msg(state, text, type = 'info', sid = 0) {
  if (sid !== 0 && sid !== null) return;
  const m = { day: state.day, minute: Math.floor(state.minute), text, type };
  state.messages.push(m);
  if (state.messages.length > 120) state.messages.splice(0, state.messages.length - 120);
  bus.emit('message', m);
}
