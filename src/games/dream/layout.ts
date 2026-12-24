/**
 * The whole house as numbers (no Three.js): where each space is, its archways and stairs, and the way
 * from one to another. Every room keeps its own coordinates, so nothing saved has to change.
 */
import { ROOMS, RX, RZ, WALL_H } from './catalog';
import { NOTHING, type Area, type Box, type Spot } from './walk';

export type SpaceId = 'kitchen' | 'hall' | 'lounge' | 'garden' | 'bedroom' | 'landing1' | 'bathroom' | 'playroom' | 'landing2' | 'attic';
/** An archway in a side wall: -1 is the left wall, 1 the right. */
export interface Arch { to: SpaceId; side: -1 | 1 }
/** Steps up or down. `foot` is where you stand to start. */
export interface Stair { to: SpaceId; up: boolean; foot: Spot }
export interface Space { id: SpaceId; x: number; floor: number; hx: number; arches: Arch[]; stairs: Stair[]; blocked: Box[]; locked?: boolean }

/** From one floor to the next, and how far out the side rooms are from the middle of the house. */
export const STOREY = WALL_H + 0.3, HALL = 1.5, OUT = RX + 0.2 + HALL;
/** Archways are all the same: this far forward, and this wide and tall. */
export const ARCH = { z: 1.2, w: 1.6, h: 2.8 };
/** The two flights run along the back of the hall, one behind the other, so that both can be seen. */
export const FLIGHT = { deep: 1.05, back: -2.42, near: -1.2, from: 1.05, to: -1.0 };

const wall = (z: number): Box => ({ x: 0, z: (z - RZ) / 2, hx: HALL, hz: (z + RZ) / 2, it: NOTHING });
const room = (id: SpaceId, side: -1 | 1, floor: number, mid: SpaceId, more: Partial<Space> = {}): Space =>
  ({ id, x: side * OUT, floor, hx: RX, arches: [{ to: mid, side: -side as -1 | 1 }], stairs: [], blocked: [], ...more });
const middle = (id: SpaceId, floor: number, l: SpaceId, r: SpaceId, stairs: Stair[], back: number): Space =>
  ({ id, x: 0, floor, hx: HALL, arches: [{ to: l, side: -1 }, { to: r, side: 1 }], stairs, blocked: [wall(back)] });

const lounge = room('lounge', 1, 0, 'hall');
lounge.arches.push({ to: 'garden', side: 1 });
export const SPACES: Record<SpaceId, Space> = {
  kitchen: room('kitchen', -1, 0, 'hall'), lounge,
  hall: middle('hall', 0, 'kitchen', 'lounge', [{ to: 'landing1', up: true, foot: { x: 0.95, z: -1.35 } }], FLIGHT.back + FLIGHT.deep / 2),
  // Through the living room wall, where the whole house can be seen from the front
  garden: { id: 'garden', x: OUT + RX * 2 + 0.2, floor: 0, hx: RX, arches: [{ to: 'lounge', side: -1 }], stairs: [], blocked: [] },
  bedroom: room('bedroom', -1, 1, 'landing1'), bathroom: room('bathroom', 1, 1, 'landing1'),
  landing1: middle('landing1', 1, 'bedroom', 'bathroom', [{ to: 'hall', up: false, foot: { x: -1.05, z: -0.12 } }, { to: 'landing2', up: true, foot: { x: 0.95, z: -0.12 } }], FLIGHT.near + FLIGHT.deep / 2),
  playroom: room('playroom', -1, 2, 'landing2'),
  landing2: middle('landing2', 2, 'playroom', 'attic', [{ to: 'landing1', up: false, foot: { x: -1.05, z: -0.12 } }], FLIGHT.near + FLIGHT.deep / 2),
  attic: room('attic', 1, 2, 'landing2', { locked: true }),
};
export const ALL = Object.values(SPACES);
export const spaceY = (s: Space): number => s.floor * STOREY;
/** Which saved room a space is, or -1 for the hall and landings. */
export const roomIndex = (id: SpaceId): number => ROOMS.findIndex((r) => r.id === id);
/** The room you would step into from here: this one, or the one next to the hall or landing. */
export const roomNear = (id: SpaceId): number => { const i = roomIndex(id); return i >= 0 ? i : roomIndex(id === 'hall' ? 'lounge' : id === 'landing1' ? 'bedroom' : 'playroom'); };

/** Where the animal can stand in a space. A locked room's archway is a wall. */
export const areaOf = (s: Space): Area => ({ hx: s.hx, back: -RZ, front: RZ - 0.1, gates: s.arches.filter((a) => !SPACES[a.to].locked).map((a) => ({ side: a.side, z: ARCH.z })) });

export type Step = { to: SpaceId; at: Spot; by: 'arch' | 'stairs' };
/** The way from one space to another: each step is where to go in the space you are in, and what it leads to. */
export function route(from: SpaceId, to: SpaceId): Step[] | null {
  if (SPACES[to].locked) return null;
  const back = new Map<SpaceId, { from: SpaceId; step: Step } | null>([[from, null]]), todo: SpaceId[] = [from];
  while (todo.length && !back.has(to)) {
    const s = SPACES[todo.shift()!];
    const steps: Step[] = [
      ...s.arches.map((a): Step => ({ to: a.to, at: { x: a.side * (s.hx + 0.3), z: ARCH.z }, by: 'arch' })),
      ...s.stairs.map((a): Step => ({ to: a.to, at: a.foot, by: 'stairs' })),
    ];
    for (const step of steps) if (!back.has(step.to) && !SPACES[step.to].locked) { back.set(step.to, { from: s.id, step }); todo.push(step.to); }
  }
  if (!back.has(to)) return null;
  const out: Step[] = [];
  for (let b = back.get(to); b; b = back.get(b.from)) out.unshift(b.step);
  return out;
}

/**
 * A helping hand for the stick: pushing at a wall near an archway, or at the back near the stairs, slides along to it.
 * Returns how far to move, for a step of `go`.
 */
export function drawnIn(id: SpaceId, p: Spot, push: { x: number; y: number }, go: number): Spot {
  const s = SPACES[id], toward = (d: number) => Math.max(-go, Math.min(go, d));
  if (Math.abs(push.x) > 0.5) {
    const a = s.arches.find((q) => q.side === Math.sign(push.x) && !SPACES[q.to].locked);
    if (a && a.side * p.x > s.hx - 0.75 && Math.abs(p.z - ARCH.z) < 2) return { x: 0, z: toward(ARCH.z - p.z) };
  }
  if (push.y > 0.5) {
    const t = [...s.stairs].sort((a, b) => Math.abs(a.foot.x - p.x) - Math.abs(b.foot.x - p.x))[0];
    if (t && p.z < t.foot.z + 0.7) return { x: toward(t.foot.x - p.x), z: 0 };
  }
  return { x: 0, z: 0 };
}

/** The space someone has walked into, once they are through an archway. */
export function through(id: SpaceId, x: number): SpaceId | null {
  const s = SPACES[id];
  if (Math.abs(x) <= s.hx + 0.12) return null;
  return s.arches.find((a) => a.side === Math.sign(x) && !SPACES[a.to].locked)?.to ?? null;
}

/** The hops up (or down) a flight, in house coordinates, ending beside the next flight the same way, so that pushing on keeps going. */
export function climbWay(from: SpaceId, to: SpaceId): { x: number; y: number; z: number }[] {
  const a = SPACES[from], b = SPACES[to], up = b.floor > a.floor, low = up ? a : b, y = spaceY(low), z = low.id === 'hall' ? FLIGHT.back : FLIGHT.near;
  const foot = a.stairs.find((s) => s.to === to)!.foot, land = (b.stairs.find((s) => s.to !== from && s.up === up) ?? b.stairs.find((s) => s.to === from)!).foot;
  const flight = [{ x: FLIGHT.from, y, z }, { x: FLIGHT.to - 0.2, y: y + STOREY, z }];
  if (!up) flight.reverse();
  return [{ x: foot.x, y: spaceY(a), z: foot.z }, ...flight, { x: land.x, y: spaceY(b), z: land.z + 0.25 }];
}
