/**
 * Where to act next for Old Granite's goal: the chalk marks on the hill, and
 * what the autoplay helper paints. It only looks, it never paints (that's
 * `useSuggestion`). Null means there is nothing to do but wait and watch.
 */
import {
  boing, building, buildingAt, builtOf, canAfford, canPlace, canStamp, cosyRooms, feeling, goalNow, holdsUp, paintDig, paintFarm, paintStore, placeBuilding, readyStores, soilInReach, stamp, storeRoom, TEMPLATES,
  type BuildingKind, type Crop, type HollowState, type TemplateId,
} from './sim';
import { DIGGABLE, digSpots, distances, FLOORS, floorOf, H, idx, inside, pathFrom, PLACES, SOLID, standing, W } from './world';

export type Spot = [number, number];
export type Suggestion =
  | { tool: 'dig'; cells: Spot[] }
  | { tool: 'store'; cells: Spot[] }
  | { tool: 'farm'; cells: Spot[]; crop: Crop }
  | { tool: 'build'; cells: Spot[]; build: BuildingKind }
  /** Something to tap with the magnifying glass. */
  | { tool: 'look'; cells: Spot[] }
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
export function freeFloor(s: HollowState, kind: BuildingKind, n: number, floor?: number): Spot[] {
  const d = reach(s);
  const out: { c: Spot; k: number }[] = [];
  for (let y = 3; y < H; y++) for (let x = 0; x < W; x++) if ((floor === undefined || floorOf(y) === floor) && d[idx(x, y)] >= 0 && canPlace(s, kind, x, y) && !(floor === undefined && y > 12) && !(x === PLACES.door[0] && y === 3)) out.push({ c: [x, y], k: d[idx(x, y)] });
  return out.sort((a, b) => a.k - b.k).slice(0, n).map((q) => q.c);
}

/** Grass outside with nothing growing on it. */
const freeGrass = (s: HollowState, n: number, from = 12): Spot[] => [...range(from, W - 2), ...range(11, from - 1)]
  .filter((x) => s.grid[idx(x, 2)] === 'grass' && s.grid[idx(x, 1)] === 'air' && !s.farms.has(idx(x, 1)) && !s.marks.has(idx(x, 2))).slice(0, n).map((x) => [x, 1]);

/** A room beside dug-out space, on solid ground, so the Pebblings can walk in. */
export function roomSpot(s: HollowState, id: TemplateId): Spot[] | null {
  const t = TEMPLATES.find((q) => q.id === id)!, d = reach(s);
  let best: { x: number; y: number; k: number } | null = null;
  for (let y = 2 + t.h; y <= (s.flags.mushrooms ? FLOORS[3].bottom : 13); y++) for (let x = 1; x < W - t.w; x++) {
    if (floorOf(y) === 2 || !canStamp(s, id, x, y)) continue;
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
function needs(s: HollowState): 'wood' | 'stone' | 'food' | 'gem' | null {
  for (const b of s.buildings) if (!b.built && !b.paid && !canAfford(s, building(b.kind).cost)) return (['gem', 'wood', 'stone', 'food'] as const).find((k) => s.inv[k] < (building(b.kind).cost[k] ?? 0)) ?? null;
  return null;
}
function gather(s: HollowState, what: 'wood' | 'stone' | 'food' | 'gem'): Suggestion | null {
  // It may be on its way already
  if (waiting(s) || s.items.some((i) => i.kind === what)) return null;
  if (storeRoom(s) <= 0) return moreStores(s);
  if (what === 'food') return s.farms.size < 4 ? { tool: 'farm', crop: 'snacks', cells: freeGrass(s, 4) } : null;
  if (what === 'gem') {
    // The way to the nearest gems, and the ones touching them
    const gem = (x: number, y: number) => inside(x, y) && (s.grid[idx(x, y)] === 'vein' || s.grid[idx(x, y)] === 'crystal') && canDig(s, x, y);
    const way = tunnel(s, gem);
    for (let i = (way?.length ?? 0) - 1; way && i >= 0 && i < way.length && way.length < 12; i++) {
      const [x, y] = way[i];
      if (gem(x, y)) for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1]]) if (gem(nx, ny) && !s.marks.has(idx(nx, ny)) && !way.some(([a, b]) => a === nx && b === ny)) way.push([nx, ny]);
    }
    return dig(way);
  }
  const low = s.flags.mushrooms ? FLOORS[s.flags.warm ? 4 : 3].bottom : 13;
  if (what === 'wood' && !soilInReach(s)) {
    if ([...s.farms.values()].filter((f) => f.kind === 'tree').length >= 4) return null;
    return { tool: 'farm', crop: 'tree', cells: freeGrass(s, 2, 17) };
  }
  const near = what === 'stone' ? digMore(s, ['rock', 'warmrock'], 3, 3, low) : [];
  const cells = near.length ? near : digMore(s, ['soil'], 4, 3, low);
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

/** A tunnel down into one of the deep hollow places: any cell just above its roof. */
function downTo(s: HollowState, place: readonly [number, number, number, number]): Suggestion | null {
  const [a, b, top, floor] = place, d = reach(s);
  // Already on the way in, or there
  if (range(a, b).some((x) => d[idx(x, floor)] >= 0)) return null;
  return dig(tunnel(s, (x, y) => y === top - 1 && x >= a && x <= b, top - 1));
}
/** Things to build on one deep floor; dig along beside its rooms when there's no space left. */
function buildOn(s: HollowState, floor: number, place: readonly [number, number, number, number], kind: BuildingKind, n: number): Suggestion | null {
  if (n <= 0) return null;
  const way = downTo(s, place);
  if (way) return way;
  const cells = freeFloor(s, kind, n, floor);
  if (cells.length) return { tool: 'build', build: kind, cells };
  return waiting(s) ? null : dig(digMore(s, ['soil', 'cap', 'warmrock', 'rock'], 4, FLOORS[floor].top + 1, FLOORS[floor].bottom));
}
/** Three pipes from the pool, along the way a Pebbling would walk home. */
function pipesUp(s: HollowState): Spot[] {
  const pool = builtOf(s, 'pool')[0], d = reach(s);
  if (!pool) return [];
  const path = pathFrom(s.grid, s.walk, d, pool.x, pool.y) ?? [];
  const out = path.reverse().filter(([x, y]) => buildingAt(s, x, y) !== pool && s.grid[idx(x, y)] === 'open');
  return out.slice(0, 3).filter(([x, y]) => canPlace(s, 'pipe', x, y));
}
/** Three places side by side for crystal lamps, finishing a row already begun; or somewhere to dig for a new row. */
function lampRow(s: HollowState): Suggestion | null {
  const way = downTo(s, PLACES.chamber);
  if (way) return way;
  if (waiting(s) || s.buildings.some((b) => !b.built)) return null;
  const d = reach(s), y = PLACES.chamber[3];
  const lamp = (x: number, yy: number) => buildingAt(s, x, yy)?.kind === 'crystallamp';
  let best: Spot[] | null = null;
  for (let yy = FLOORS[5].top + 1; yy <= y; yy++) for (let x = 0, run = 0; x < W; x++) {
    // Lamps already in full rows of three don't count again
    run = lamp(x, yy) ? run + 1 : 0;
    if (run === 3) { run = 0; continue; }
    if (run && lamp(x + 1, yy)) continue;
    const from = x - run + (run ? 1 : 0), cells = [0, 1, 2].map((k) => [from + k, yy] as Spot).filter(([q]) => !lamp(q, yy));
    if (cells.every(([q]) => inside(q, yy) && canPlace(s, 'crystallamp', q, yy) && d[idx(q, yy)] >= 0) && (!best || cells.length < best.length)) best = cells;
  }
  if (best) return { tool: 'build', build: 'crystallamp', cells: best };
  // Longer along the bottom, away from Lumen
  for (const from of [PLACES.chamber[1] + 1, PLACES.chamber[0] - 1]) {
    const step = from > PLACES.lumen[1] ? 1 : -1;
    let x = from;
    while (inside(x, y) && !SOLID.has(s.grid[idx(x, y)])) x += step;
    const cells = [0, 1, 2].map((k) => [x + k * step, y] as Spot).filter(([q]) => inside(q, y) && canDig(s, q, y));
    if (cells.length) return { tool: 'dig', cells };
  }
  return null;
}
/** What would help whoever isn't happy just now. */
function cheerUp(s: HollowState): Suggestion | null {
  if (waiting(s) || s.buildings.some((b) => !b.built)) return null;
  const n = s.pebblings.length, sad = new Set(s.pebblings.map(feeling)), some = (k: BuildingKind, most: number) => {
    if (planned0(s, k) >= most) return null;
    const cells = freeFloor(s, k, 1);
    return cells.length ? { tool: 'build', build: k, cells } as Suggestion : null;
  };
  return (sad.has('hungry') && s.inv.food < n ? gather(s, 'food') : null)
    ?? (sad.has('sleepy') ? some('bed', n) : null)
    ?? (sad.has('bored') ? some('toybox', Math.ceil(n / 3)) : null)
    ?? (sad.has('cold') ? some('stove', 4) : null);
}
const planned0 = (s: HollowState, k: BuildingKind) => s.buildings.filter((b) => b.kind === k).length;

/** Something that would make a nearly cosy room cosy, or a whole new Warm room. */
function cosier(s: HollowState): Suggestion | null {
  if (s.buildings.some((b) => !b.built) || waiting(s)) return null;
  const d = reach(s);
  for (const r of cosyRooms(s).filter((q) => q.kinds.size < 3).sort((a, b) => b.kinds.size - a.kinds.size)) {
    const kind = (['rug', 'lamp', 'table'] as const).find((k) => !r.kinds.has(k))!;
    const x = [r.to + 1, r.to + 2, r.from - 1, r.from - 2].find((q) => inside(q, r.y) && d[idx(q, r.y)] >= 0 && canPlace(s, kind, q, r.y) && !(q === PLACES.door[0] && r.y === 3)
      && !SOLID.has(s.grid[idx(q > r.to ? q - 1 : q + 1, r.y)]));
    if (x !== undefined && r.kinds.size === 2) return { tool: 'build', build: kind, cells: [[x, r.y]] };
  }
  const cells = roomSpot(s, 'playroom');
  return cells ? { tool: 'room', room: 'playroom', cells } : dig(digMore(s, ['soil', 'rock'], 4));
}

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
    case 'friend': case 'six': case 'eight': {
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
    // The Mushroom Forest
    case 'forest': return s.flags.mushrooms ? null : downTo(s, PLACES.glade);
    case 'giants': {
      const n = goal.need - builtOf(s, 'cap').length - [...s.farms.values()].filter((f) => f.kind === 'giant').length;
      if (n <= 0) return null;
      const way = downTo(s, PLACES.glade);
      if (way) return way;
      const cells = freeFloor(s, 'rug', n, 3);
      return cells.length ? { tool: 'farm', crop: 'giant', cells } : waiting(s) ? null : dig(digMore(s, ['soil', 'cap'], 4, 22, 26));
    }
    case 'boing': {
      const cap = builtOf(s, 'cap')[0];
      if (cap) return { tool: 'look', cells: [[cap.x, cap.y]] };
      return [...s.farms.values()].some((f) => f.kind === 'giant') ? null : { tool: 'farm', crop: 'giant', cells: freeFloor(s, 'rug', 2, 3) };
    }
    case 'lamps': return buildOn(s, 3, PLACES.glade, 'shroomlamp', goal.need - planned('shroomlamp'));
    // The Warm Rocks
    case 'warm': return downTo(s, PLACES.pocket);
    case 'pool': {
      const g = buildOn(s, 4, PLACES.pocket, 'pool', 1 - planned('pool'));
      // It covers two squares
      return g?.tool === 'build' ? { ...g, cells: [g.cells[0], [g.cells[0][0] + 1, g.cells[0][1]]] } : g;
    }
    case 'pipes': {
      const cells = pipesUp(s);
      return cells.length ? { tool: 'build', build: 'pipe', cells } : null;
    }
    case 'cosy3': return cosier(s);
    // The Deep Glow
    case 'deep': return downTo(s, PLACES.chamber);
    case 'paths': return lampRow(s);
    case 'treasures5': return waiting(s) ? null : dig(tunnel(s, (x, y) => floorOf(y) >= 3 && s.treasureAt.has(idx(x, y))));
    case 'happyhill': return cheerUp(s);
    default: return null;
  }
}

/** Is this cell one of the chalk marks? */
export const onChalk = (g: Suggestion, x: number, y: number) => g.cells.some(([a, b]) => a === x && b === y);

/** Magic chalk: does the whole suggestion in one go. */
export function useSuggestion(s: HollowState, g: Suggestion): boolean {
  if (g.tool === 'room') return stamp(s, g.room, ...g.cells[0]);
  if (g.tool === 'look') return boing(s, ...g.cells[0]);
  let any = false;
  for (const [x, y] of g.tool === 'build' && g.build === 'pool' ? g.cells.slice(0, 1) : g.cells) {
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
    // (the right-hand half of a wide thing only has to be free)
    case 'build': return canPlace(s, g.build === 'pool' && g.cells[0][0] !== x ? 'rug' : g.build, x, y);
    case 'look': return buildingAt(s, x, y)?.kind === 'cap';
    case 'room': return canStamp(s, g.room, ...g.cells[0]);
  }
});
