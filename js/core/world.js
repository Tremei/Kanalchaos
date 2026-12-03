// Gebäude-Welt: Figuren, Laufwege, Fahrstuhl (unabhängig von der Darstellung)
import { ROOMS, roomById, FLOORS } from './constants.js';
import { R } from './rng.js';

export const W = 640, H = 400, FLOOR_H = 44, GROUND = 392, ELEV_X = 320;
export const floorY = (f) => GROUND - f * FLOOR_H;      // Fußboden-Linie
const WALK = 26;            // Pixel pro Spielminute
const ELEV_SPEED = 0.28;    // Etagen pro Spielminute
const DOOR_TIME = 3.5;      // Spielminuten Türen offen
const CAP = 6;              // Fahrgäste

export function createWorld(state) {
  const agents = [];
  const add = (a) => { agents.push(Object.assign({ state: 'idle', dir: 1, anim: 0, visible: true, floor: 0, x: 300, target: null, room: null }, a)); };
  add({ id: 'p0', sid: 0, kind: 'manager', floor: 3, x: 90, state: 'inRoom', room: 'buero0', visible: false });
  add({ id: 'p1', sid: 1, kind: 'manager', floor: 4, x: 90 });
  add({ id: 'p2', sid: 2, kind: 'manager', floor: 5, x: 90 });
  add({ id: 'npc_haus', sid: null, kind: 'hausmeister', floor: 0, x: 200 });
  add({ id: 'npc_bote', sid: null, kind: 'bote', floor: 2, x: 400 });
  add({ id: 'npc_putz', sid: null, kind: 'putz', floor: 6, x: 260 });
  add({ id: 'npc_star', sid: null, kind: 'star', floor: 1, x: 450 });
  const world = {
    agents, byId: Object.fromEntries(agents.map(a => [a.id, a])),
    elev: { pos: 0, dir: 0, state: 'idle', doorT: 0, door: 0, riders: [] },
    onEnter: null,
  };
  return world;
}

export function goToRoom(world, a, roomId) {
  const r = roomById[roomId];
  setTarget(world, a, r.floor, r.x, roomId);
}

export function goToSpot(world, a, floor, x) { setTarget(world, a, floor, x, null); }

function setTarget(world, a, floor, x, roomId) {
  a.target = { floor, x, roomId };
  if (a.state === 'inRoom') { a.state = 'idle'; a.visible = true; a.room = null; }
  if (a.state === 'ride') { a.destFloor = floor; return; }
  if (a.state === 'wait') {
    if (a.floor === floor) { a.state = 'walk'; }
    return;
  }
  a.state = 'walk';
}

export function leaveRoom(world, a) {
  if (a.state !== 'inRoom') return;
  const r = roomById[a.room];
  a.state = 'idle'; a.visible = true; a.room = null; a.floor = r.floor; a.x = r.x; a.target = null;
}

function enter(world, a, roomId) {
  a.state = 'inRoom'; a.visible = false; a.room = roomId; a.target = null;
  world.onEnter && world.onEnter(a, roomId);
}

export function updateWorld(world, dt) {
  const e = world.elev;
  // ---- Fahrstuhl ----
  const stops = new Set();
  const full = e.riders.length >= CAP;
  for (const a of world.agents) {
    if (a.state === 'wait' && !full) stops.add(a.floor);
    if (a.state === 'ride') stops.add(a.destFloor);
  }
  if (e.state === 'open') {
    e.door = Math.min(1, e.door + dt * 0.8);
    const fl = Math.round(e.pos);
    // aussteigen
    for (const a of world.agents) if (a.state === 'ride' && a.destFloor === fl) {
      a.state = 'walk'; a.floor = fl; a.x = ELEV_X + (R.next() - 0.5) * 6; e.riders = e.riders.filter(x => x !== a);
      if (!a.target) a.target = { floor: fl, x: a.x + (R.chance(0.5) ? 60 : -60), roomId: null };
    }
    // einsteigen
    for (const a of world.agents) if (a.state === 'wait' && a.floor === fl && e.riders.length < CAP) {
      a.state = 'ride'; a.destFloor = a.target.floor; e.riders.push(a); a.rideOff = ((e.riders.length - 1) % 6 - 2.5) * 4;
      e.doorT = Math.max(e.doorT, 1.5);
    }
    e.doorT -= dt;
    if (e.doorT <= 0) { e.state = 'closing'; }
  } else if (e.state === 'closing') {
    e.door = Math.max(0, e.door - dt * 0.8);
    if (e.door <= 0) e.state = 'idle';
  } else {
    if (stops.size) {
      const fl = Math.round(e.pos);
      if (stops.has(fl) && Math.abs(e.pos - fl) < 0.01) { e.state = 'open'; e.doorT = DOOR_TIME; e.pos = fl; }
      else {
        const arr = [...stops];
        const above = arr.filter(f => f > e.pos + 0.001), below = arr.filter(f => f < e.pos - 0.001);
        let tgt;
        if (e.dir >= 0 && above.length) tgt = Math.min(...above);
        else if (below.length) tgt = Math.max(...below);
        else if (above.length) tgt = Math.min(...above);
        if (tgt !== undefined) {
          e.dir = Math.sign(tgt - e.pos);
          const step = ELEV_SPEED * dt;
          if (Math.abs(tgt - e.pos) <= step) { e.pos = tgt; e.state = 'open'; e.doorT = DOOR_TIME; }
          else e.pos += e.dir * step;
          e.state = e.state === 'open' ? 'open' : 'moving';
        }
      }
    } else { e.state = 'idle'; e.dir = 0; }
  }
  // ---- Figuren ----
  for (const a of world.agents) {
    if (a.state === 'ride') { a.floor = e.pos; a.x = ELEV_X + (a.rideOff || 0); continue; }
    if (a.state === 'walk' && a.target) {
      const t = a.target;
      const tx = t.floor === a.floor ? t.x : ELEV_X;
      const d = tx - a.x;
      const step = WALK * dt * (a.kind === 'manager' ? 1 : 0.6);
      if (Math.abs(d) <= step) {
        a.x = tx;
        if (t.floor === a.floor) {
          if (t.roomId) enter(world, a, t.roomId);
          else { a.state = 'idle'; a.target = null; }
        } else { a.state = 'wait'; }
      } else { a.x += Math.sign(d) * step; a.dir = Math.sign(d); a.anim += dt * 0.9; }
    }
    // Statisten laufen zufällig herum
    if (a.sid === null && a.state === 'idle') {
      a.idleT = (a.idleT || 0) - dt;
      if (a.idleT <= 0) {
        a.idleT = R.range(20, 90);
        if (R.chance(0.2)) goToSpot(world, a, R.int(0, FLOORS - 1), R.range(40, 600));
        else goToSpot(world, a, a.floor, R.range(40, 600));
      }
    }
  }
}

export function roomAt(x, y) {
  for (const r of ROOMS) {
    const fy = floorY(r.floor);
    if (x >= r.x - 14 && x <= r.x + 14 && y >= fy - 36 && y <= fy) return r;
  }
  return null;
}
export function floorAt(y) {
  const f = Math.floor((GROUND - y) / FLOOR_H);
  return f >= 0 && f < FLOORS ? f : null;
}
