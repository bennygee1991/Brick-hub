/** Where things can stand in a Dream House room (no Three.js). The save itself is in progress.ts. */
import { item, RX, RZ, WALL_H } from './catalog';
import { MAX_ITEMS, type Placed, type Room } from './progress';

export { COLOURS, ITEMS, PAINTS } from './catalog';
export * from './progress';

const snap = (v: number) => Math.round(v * 4) / 4;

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
