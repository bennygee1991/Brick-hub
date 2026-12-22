/**
 * Where to act next for Old Granite's goal: the chalk marks on the hill, and
 * what the autoplay helper paints. It only looks, it never paints (that's
 * `useSuggestion`). Null means there is nothing to do but wait and watch.
 */
import {
  building, canAfford, canPlace, canStamp, goalNow, holdsUp, paintDig, paintFarm, paintStore, placeBuilding, readyStores, soilInReach, stamp, storeRoom, TEMPLATES,
  type BuildingKind, type HollowState, type TemplateId,
} from './sim';
import { DIGGABLE, digSpots, distances, H, idx, inside, PLACES, SOLID, standing, W } from './world';

export type Spot = [number, number];
export type Suggestion =
  | { tool: 'dig'; cells: Spot[] }
  | { tool: 'store'; cells: Spot[] }
  | { tool: 'farm'; cells: Spot[]; crop: 'snacks' | 'tree' }
  | { tool: 'build'; cells: Spot[]; build: BuildingKind }
  /** The first cell is the room's bottom left. */
  | { tool: 'room'; cells: Spot[]; room: TemplateId };

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const at = (i: number): Spot => [i % W, (i / W) | 0];

/** How far everything is from the front door. */
const reach = (s: HollowState) => distances(s.grid, s.walk, PLACES.door[0], PLACES.door[1]);
const canDig = (s: HollowState, x: number, y: number) => inside(x, y) && DIGGABLE.has(s.grid[idx(x, y)]) && (!holdsUp(s, x, y) || s.marks.has(idx(x, y - 1)));
/** Jobs already painted that someone can walk to. */
const waiting = (s: HollowState) => [...s.marks].filter((i) => digSpots(s.grid, s.walk, ...at(i)).length > 0).length;

/**
 * The shortest tunnel from the rooms to one of the wanted cells, in digging
 * order. Cells already painted are left out, so an empty list means it's all
 * on its way. Null when there is no way through.
 */
export function tunnel(s: HollowState, wanted: (x: number, y: number) => boolean, bottom = H - 1): Spot[] | null {
  const d = reach(s);
  const cost = new Int16Array(W * H).fill(-1), from = new Int16Array(W * H).fill(-1);
  let ring: number[] = [];
  // Start from every place a Pebbling can already stand, inside the hill
  for (let i = 0; i < W * H; i++) if (d[i] >= 0 && i >= 3 * W) { cost[i] = 0; ring.push(i); }
  for (let step = 0; ring.length && step < W * H; step++) {
    const next: number[] = [];
    for (const i of ring) {
      const [x, y] = at(i);
      if (cost[i] > 0 && wanted(x, y)) {
        const path: Spot[] = [];
        for (let k = i; k >= 0 && cost[k] > 0; k = from[k]) path.unshift(at(k));
        return path.filter(([a, b]) => !s.marks.has(idx(a, b)));
      }
      // Down first, then along, then up: shafts and floors are easiest to walk
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (ny < 3 || ny > bottom || !canDig(s, nx, ny) || cost[idx(nx, ny)] >= 0) continue;
        cost[idx(nx, ny)] = step + 1; from[idx(nx, ny)] = i; next.push(idx(nx, ny));
      }
    }
    ring = next;
  }
  return null;
}

/** A few easy cells to dig beside a room, nearest first: along the floor before down through it. */
function digMore(s: HollowState, kinds: string[], n: number, top = 3, bottom = 7): Spot[] {
  const d = reach(s);
  const spots: { c: Spot; score: number }[] = [];
  for (let y = top; y <= bottom; y++) for (let x = 0; x < W; x++) {
    if (!kinds.includes(s.grid[idx(x, y)]) || s.marks.has(idx(x, y)) || !canDig(s, x, y)) continue;
    let best = 1e9;
    for (const [sx, sy] of digSpots(s.grid, s.walk, x, y)) {
      const k = d[idx(sx, sy)];
      if (k >= 0 && s.grid[idx(sx, sy)] !== 'air') best = Math.min(best, k + (sy === y ? 0 : 7));
    }
    if (best < 1e9) spots.push({ c: [x, y], score: best });
  }
  return spots.sort((a, b) => a.score - b.score).slice(0, n).map((q) => q.c);
}

/** Dug-out floor with nothing on it, nearest the door first. The spot under the front door is kept for a door. */
export function freeFloor(s: HollowState, kind: BuildingKind, n: number): Spot[] {
  const d = reach(s);
  const out: { c: Spot; k: number }[] = [];
  for (let y = 3; y < H; y++) for (let x = 0; x < W; x++) if (d[idx(x, y)] >= 0 && canPlace(s, kind, x, y) && !(x === PLACES.door[0] && y === 3)) out.push({ c: [x, y], k: d[idx(x, y)] });
  return out.sort((a, b) => a.k - b.k).slice(0, n).map((q) => q.c);
}

/** Grass outside with nothing growing on it. */
const freeGrass = (s: HollowState, n: number, from = 12): Spot[] => [...range(from, W - 2), ...range(11, from - 1)]
  .filter((x) => s.grid[idx(x, 2)] === 'grass' && s.grid[idx(x, 1)] === 'air' && !s.farms.has(idx(x, 1)) && !s.marks.has(idx(x, 2))).slice(0, n).map((x) => [x, 1]);

/** A room beside dug-out space, on solid ground, so the Pebblings can walk in. */
export function roomSpot(s: HollowState, id: TemplateId): Spot[] | null {
  const t = TEMPLATES.find((q) => q.id === id)!, d = reach(s);
  let best: { x: number; y: number; k: number } | null = null;
  for (let y = 2 + t.h; y <= 13; y++) for (let x = 1; x < W - t.w; x++) {
    if (!canStamp(s, id, x, y)) continue;
    const cells = range(x, x + t.w - 1);
    if (cells.some((cx) => !SOLID.has(s.grid[idx(cx, y + 1)]) || s.marks.has(idx(cx, y + 1)))) continue;
    if (cells.some((cx) => range(y - t.h + 1, y).some((cy) => s.stores.has(idx(cx, cy)) || s.farms.has(idx(cx, cy)) || s.buildings.some((b) => b.x === cx && b.y === cy)))) continue;
    if (cells.some((cx) => cx === PLACES.door[0] && y - t.h + 1 <= 3)) continue;
    // Any side of it beside somewhere they can already stand
    const way = range(y - t.h + 1, y).flatMap((cy) => [[x - 1, cy], [x + t.w, cy], ...cells.map((cx) => [cx, cy])]).map(([cx, cy]) => (inside(cx, cy) ? d[idx(cx, cy)] : -1)).filter((k) => k >= 0);
    if (!way.length) continue;
    const k = Math.min(...way);
    if (!best || k < best.k) best = { x, y, k };
  }
  if (!best) return null;
  const { x, y } = best;
  return [[x, y], ...range(0, t.h - 1).flatMap((dy) => range(0, t.w - 1).map((dx) => [x + dx, y - dy] as Spot)).filter(([a, b]) => a !== x || b !== y)];
}

/** Plans that can't be built until there is more wood or stone. */
function needs(s: HollowState): 'wood' | 'stone' | null {
  for (const b of s.buildings) if (!b.built && !b.paid && !canAfford(s, building(b.kind).cost)) return building(b.kind).cost.wood ? 'wood' : 'stone';
  return null;
}
function gather(s: HollowState, what: 'wood' | 'stone'): Suggestion | null {
  // It may be on its way already
  if (waiting(s) || s.items.some((i) => i.kind === what)) return null;
  if (storeRoom(s) <= 0) return moreStores(s);
  if (what === 'wood' && !soilInReach(s)) {
    if ([...s.farms.values()].filter((f) => f.kind === 'tree').length >= 4) return null;
    return { tool: 'farm', crop: 'tree', cells: freeGrass(s, 2, 17) };
  }
  const near = what === 'stone' ? digMore(s, ['rock'], 3, 3, 13) : [];
  const cells = near.length ? near : digMore(s, ['soil'], 4, 3, 13);
  return cells.length ? { tool: 'dig', cells } : null;
}
const moreStores = (s: HollowState): Suggestion => {
  const cells = freeFloor(s, 'rug', 3);
  return cells.length ? { tool: 'store', cells } : { tool: 'dig', cells: digMore(s, ['soil', 'rock'], 3) };
};

/** Something to build on free floor; or dig some floor for it first. */
function build(s: HollowState, kind: BuildingKind, n: number): Suggestion | null {
  if (n <= 0) return null;
  const cells = freeFloor(s, kind, n);
  if (cells.length) return { tool: 'build', build: kind, cells };
  if (waiting(s)) return null;
  return { tool: 'dig', cells: digMore(s, ['soil', 'rock'], 4) };
}
function room(s: HollowState, id: TemplateId, kind: BuildingKind): Suggestion | null {
  if (kind !== 'bed' && s.buildings.some((b) => b.kind === kind)) return null;
  const cells = roomSpot(s, id);
  if (cells) return { tool: 'room', room: id, cells };
  // No space beside the rooms: open the hill up a little
  return waiting(s) ? null : dig(digMore(s, ['soil', 'rock'], 4));
}
function dig(cells: Spot[] | null): Suggestion | null { return cells?.length ? { tool: 'dig', cells } : null; }

const CRYSTAL = (s: HollowState) => (x: number, y: number) => s.grid[idx(x, y)] === 'crystal';

export function suggest(s: HollowState): Suggestion | null {
  const goal = goalNow(s);
  if (!goal) return null;
  const planned = (k: BuildingKind) => s.buildings.filter((b) => b.kind === k).length;
  // Whatever the goal, plans that are short of wood or stone come first
  const short = needs(s);
  if (short) return gather(s, short);
  if (s.mode === 'keeper' && s.goal > 1 && storeRoom(s) <= 2) return moreStores(s);
  switch (goal.id) {
    case 'dig': {
      const n = goal.need - goal.have(s) - s.marks.size;
      if (n <= 0) return null;
      const row = range(12, 17).filter((x) => s.grid[idx(x, 3)] !== 'open' && !s.marks.has(idx(x, 3)) && canDig(s, x, 3)).map((x) => [x, 3] as Spot);
      return dig(row.length >= n ? row.slice(0, n) : digMore(s, ['soil', 'rock'], n));
    }
    case 'store': {
      if (s.mode === 'little') return null;
      if (readyStores(s).length < 4) return moreStores(s);
      return waiting(s) || s.items.some((i) => i.kind === 'stone') ? null : gather(s, 'stone');
    }
    case 'farm': {
      const n = goal.need - s.farms.size;
      return n > 0 ? { tool: 'farm', crop: 'snacks', cells: freeGrass(s, n) } : null;
    }
    case 'harvest': {
      const n = 5 - [...s.farms.values()].filter((f) => f.kind !== 'tree').length;
      return n > 0 ? { tool: 'farm', crop: 'snacks', cells: freeGrass(s, n) } : null;
    }
    case 'beds': return build(s, 'bed', goal.need - planned('bed'));
    case 'room': return room(s, 'bedroom', 'bed');
    case 'friend': case 'six': {
      // One spare bed for each friend still to come
      const n = goal.need - planned('bed') + (s.pebblings.length >= goal.need ? 0 : planned('bed') > s.pebblings.length ? 0 : 1);
      return build(s, 'bed', Math.min(4, Math.max(n, planned('bed') > s.pebblings.length ? 0 : 1)));
    }
    case 'caves': case 'gems': return dig(tunnel(s, CRYSTAL(s), 13));
    case 'grubs': {
      if (planned('door')) return null;
      const [x] = PLACES.door;
      return canPlace(s, 'door', x, 3) ? { tool: 'build', build: 'door', cells: [[x, 3]] } : build(s, 'door', 1);
    }
    case 'lake': {
      // Down to the near bank first, then planks right across
      const bank = (x: number, y: number) => y === 14 && x >= 5 && x < PLACES.lake[0];
      const d = reach(s), [lx, ly] = [PLACES.lake[0] - 1, PLACES.lakeRow];
      if (d[idx(lx, ly)] < 0 && d[idx(lx, ly + 1)] < 0) return dig(tunnel(s, bank));
      const cells = range(PLACES.lake[0], PLACES.lake[1]).filter((x) => canPlace(s, 'bridge', x, PLACES.lakeRow)).map((x) => [x, PLACES.lakeRow] as Spot);
      return cells.length ? { tool: 'build', build: 'bridge', cells } : null;
    }
    case 'kitchen': return room(s, 'kitchen', 'kitchen');
    case 'stove': return planned('stove') ? null : build(s, 'stove', 1);
    case 'play': return room(s, 'playroom', 'toybox');
    default: return null;
  }
}

/** Is this cell one of the chalk marks? */
export const onChalk = (g: Suggestion, x: number, y: number) => g.cells.some(([a, b]) => a === x && b === y);

/** Magic chalk: does the whole suggestion in one go. */
export function useSuggestion(s: HollowState, g: Suggestion): boolean {
  if (g.tool === 'room') return stamp(s, g.room, ...g.cells[0]);
  let any = false;
  for (const [x, y] of g.cells) {
    const ok = g.tool === 'dig' ? paintDig(s, x, y, true) : g.tool === 'store' ? paintStore(s, x, y, true) : g.tool === 'farm' ? paintFarm(s, x, y, true, g.crop) : !!placeBuilding(s, g.build, x, y);
    any = ok || any;
  }
  return any;
}

/** Every cell is somewhere the tool really works. Used by the tests. */
export const sensible = (s: HollowState, g: Suggestion): boolean => g.cells.length > 0 && g.cells.every(([x, y]) => {
  if (!inside(x, y)) return false;
  switch (g.tool) {
    case 'dig': return DIGGABLE.has(s.grid[idx(x, y)]) && !s.marks.has(idx(x, y));
    case 'farm': return standing(s.grid, x, y) && !s.farms.has(idx(x, y));
    case 'store': return standing(s.grid, x, y) && s.grid[idx(x, y)] === 'open';
    case 'build': return canPlace(s, g.build, x, y);
    case 'room': return canStamp(s, g.room, ...g.cells[0]);
  }
});
