/** Dream House save data and rules (no Three.js), kept in `profile.games.dream`. */
import type { Profile } from '../../core/types';
import { COLOURS, FLOORS, item, ITEMS, PAINTS, ROOMS, RX, RZ, WALL_H } from './catalog';

export interface Placed { k: string; x: number; z: number; y?: number; r: number; c: number }
export interface Room { wall: string; floor: string; items: Placed[] }
export interface DreamSave { v: 1; rooms: Room[]; paid: number; shown: number }

export const MAX_ITEMS = 30;
const snap = (v: number) => Math.round(v * 4) / 4;

export function newDream(): DreamSave {
  return { v: 1, rooms: ROOMS.map((r) => ({ wall: r.wall, floor: r.floor, items: [] })), paid: 0, shown: 0 };
}

export function loadDream(p: Profile): DreamSave {
  const raw = p.games.dream as Partial<DreamSave> | undefined;
  const d = newDream();
  if (!raw || raw.v !== 1 || !Array.isArray(raw.rooms)) return d;
  raw.rooms.slice(0, ROOMS.length).forEach((r, i) => {
    if (typeof r?.wall === 'string' && /^#[0-9a-f]{6}$/i.test(r.wall)) d.rooms[i].wall = r.wall;
    if (FLOORS.some((f) => f.id === r?.floor)) d.rooms[i].floor = r.floor;
    if (Array.isArray(r?.items)) d.rooms[i].items = r.items.filter((it) => item(it?.k)).slice(0, MAX_ITEMS).map((it) => clampItem({ k: it.k, x: +it.x || 0, z: +it.z || 0, y: it.y === undefined ? undefined : +it.y, r: ((+it.r || 0) % 4 + 4) % 4, c: Math.abs(+it.c || 0) % COLOURS.length }));
  });
  d.paid = raw.paid ?? 0;
  d.shown = raw.shown ?? 0;
  return d;
}

export function storeDream(p: Profile, d: DreamSave): void { p.games.dream = d; }

/** Footprint half sizes once turned. */
export function halfSize(it: Placed): [number, number] {
  const [w, d] = item(it.k)!.size;
  return it.r % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
}

/** Keep a piece inside the room (on the floor, or on the back wall). */
export function clampItem(it: Placed): Placed {
  const def = item(it.k);
  if (!def) return it;
  if (def.wall) {
    const hw = def.size[0] / 2;
    it.x = snap(Math.max(-RX + hw + 0.1, Math.min(RX - hw - 0.1, it.x)));
    it.y = snap(Math.max(1.2, Math.min(WALL_H - 0.6, it.y ?? 2.6)));
    it.z = -RZ;
    it.r = 0;
    return it;
  }
  const [hx, hz] = halfSize(it);
  it.x = snap(Math.max(-RX + hx, Math.min(RX - hx, it.x)));
  it.z = snap(Math.max(-RZ + hz, Math.min(RZ - hz, it.z)));
  return it;
}

/** Somewhere sensible to drop a piece that was tapped rather than dragged. */
export function freeSpot(room: Room, k: string): Placed {
  const def = item(k)!;
  const base: Placed = { k, x: 0, z: 0, r: 0, c: def.colour };
  if (def.wall) {
    const used = room.items.filter((i) => item(i.k)?.wall).map((i) => i.x);
    const xs = [0, -2.2, 2.2, -1.1, 1.1, -3, 3];
    base.x = xs.find((x) => !used.some((u) => Math.abs(u - x) < 0.9)) ?? 0;
    base.y = 2.7;
    return clampItem(base);
  }
  // Every spot on a half-unit grid, nearest the middle first; take the first one nothing stands on
  const spots: [number, number][] = [];
  for (let x = -RX; x <= RX; x += 0.5) for (let z = -RZ; z <= RZ; z += 0.5) spots.push([x, z]);
  spots.sort((a, b) => Math.hypot(a[0], a[1] - 0.4) - Math.hypot(b[0], b[1] - 0.4));
  const [bx, bz] = halfSize(base);
  const overlaps = (x: number, z: number) => {
    if (Math.abs(x) + bx > RX || Math.abs(z) + bz > RZ) return true;
    return room.items.some((o) => {
      const od = item(o.k)!;
      if (od.wall || od.flat || def.flat) return false;
      const [ax, az] = halfSize(o);
      return Math.abs(o.x - x) < ax + bx + 0.05 && Math.abs(o.z - z) < az + bz + 0.05;
    });
  };
  const free = spots.find(([x, z]) => !overlaps(x, z)) ?? [0, 0.5];
  base.x = free[0]; base.z = free[1];
  return clampItem(base);
}

export function addItem(room: Room, it: Placed): Placed | null {
  if (room.items.length >= MAX_ITEMS || !item(it.k)) return null;
  const p = clampItem({ ...it });
  room.items.push(p);
  return p;
}

export function removeItem(room: Room, it: Placed): boolean {
  const i = room.items.indexOf(it);
  if (i < 0) return false;
  room.items.splice(i, 1);
  return true;
}

export function rotateItem(it: Placed): void { if (!item(it.k)?.wall) { it.r = (it.r + 1) % 4; clampItem(it); } }

export const totalItems = (d: DreamSave) => d.rooms.reduce((n, r) => n + r.items.length, 0);

/** What "Show the town" earns: coins only for new pieces since last time, so it can't be farmed. */
export function showTown(d: DreamSave): { coins: number; stars: number; items: number; allRooms: boolean } {
  const items = totalItems(d);
  const fresh = Math.max(0, items - d.paid);
  d.paid = Math.max(d.paid, items);
  d.shown++;
  return {
    coins: Math.min(8, 1 + Math.floor(fresh / 2)),
    stars: items >= 15 ? 3 : items >= 8 ? 2 : 1,
    items,
    allRooms: d.rooms.every((r) => r.items.length >= 4),
  };
}

/** The colours the cottage windows show (bedroom, kitchen, living room). */
export function windowColours(p?: Profile): string[] {
  const raw = p?.games.dream as Partial<DreamSave> | undefined;
  const front = ROOMS.slice(0, 3); // the cottage has three windows
  if (!raw || !Array.isArray(raw.rooms)) return front.map((r) => r.wall);
  return front.map((r, i) => raw.rooms?.[i]?.wall ?? r.wall);
}

export { COLOURS, PAINTS, ITEMS };
