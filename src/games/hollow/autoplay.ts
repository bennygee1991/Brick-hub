/**
 * A helper that plays Pebble Hollow's goals the way a child might, one paint
 * at a time. Used by the tests (to prove every goal can be reached) and by the
 * screenshot script. Never used during normal play.
 */
import { buyIdea, canAfford, storeRoom, canPlace, canStamp, TEMPLATES, type BuildingKind, type TemplateId, GOALS, hazelHere, paintDig, paintFarm, paintStore, placeBuilding, shooAt, stamp, trade, TRADES, type HollowState } from './sim';
import { digSpots, H, idx, PLACES, W } from './world';

function digLine(s: HollowState, cells: [number, number][]) {
  for (const [x, y] of cells) paintDig(s, x, y, true);
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Marks a Pebbling can actually get to (unreachable ones don't hold things up). */
const pending = (s: HollowState) => [...s.marks].filter((i) => digSpots(s.grid, s.walk, i % W, (i / W) | 0).length > 0).length;

/** Digs from the shaft at x = 8 to the nearest crystal left in the caves. */
const tried = new WeakMap<HollowState, Set<number>>();
function digToCrystal(s: HollowState) {
  const sx = 8;
  const skip = tried.get(s) ?? new Set<number>(); tried.set(s, skip);
  let best: [number, number] | null = null;
  for (let y = 8; y <= 13; y++) for (let x = 0; x < W; x++) if (s.grid[idx(x, y)] === 'crystal' && !s.marks.has(idx(x, y)) && !skip.has(idx(x, y)) && (!best || Math.abs(x - sx) + y * 0.5 < Math.abs(best[0] - sx) + best[1] * 0.5)) best = [x, y];
  if (!best) return;
  const [cx, cy] = best;
  // Each crystal gets one try; one we can't get to is left for later
  skip.add(idx(cx, cy));
  const floor = Math.max(9, cy);
  digLine(s, range(4, floor).map((y) => [sx, y]));
  const step = cx > sx ? 1 : -1;
  for (let x = sx + step; x !== cx + step; x += step) paintDig(s, x, floor, true);
  if (cy < floor) digLine(s, range(cy, floor - 1).map((y) => [cx, y]));
}
/** Stamps a room next to dug-out space, so the Pebblings can walk in. */
function stampNear(s: HollowState, id: TemplateId): boolean {
  for (let y = 4; y <= 13; y++) for (let x = 1; x < W - 4; x++) {
    if (!canStamp(s, id, x, y)) continue;
    const t = TEMPLATES.find((q) => q.id === id)!;
    let open = false;
    for (let dx = -1; dx <= t.w; dx++) if (s.grid[idx(x + dx, y)] === 'open' && s.walk[idx(x + dx, y)]) open = true;
    if (open && stamp(s, id, x, y)) return true;
  }
  return false;
}
/** Places a building on any free, flat floor spot. */
function placeNear(s: HollowState, kind: BuildingKind): boolean {
  for (let y = 3; y < H; y++) for (let x = 1; x < W - 1; x++) if (canPlace(s, kind, x, y) && placeBuilding(s, kind, x, y)) return true;
  return false;
}

export function autoStep(s: HollowState) {
  const goal = GOALS[s.goal]?.id;
  // Shoo any Gobblegrub straight away
  for (const g of s.grubs) if (g.state !== 'out') shooAt(s, g.x, g.y);
  // Swap with Hazel when wood runs low
  if (hazelHere(s) && s.inv.wood < 6) {
    for (let i = 0; i < TRADES.length; i++) if (TRADES[i].get.wood && canAfford(s, TRADES[i].give) && (TRADES[i].give.food ? s.inv.food > 10 : true) && !(TRADES[i].give.gem && goal === 'gems')) trade(s, i);
  }
  if (s.inv.gem >= 3) buyIdea(s, 'shovels') || buyIdea(s, 'barrows');
  // A full store: paint more store spots on free floor, as Old Granite asks
  if (s.goal >= 10 && storeRoom(s) <= 2) {
    let n = 0;
    for (let y = 3; y < H && n < 3; y++) for (let x = 1; x < W - 1 && n < 3; x++) if (!s.stores.has(idx(x, y)) && paintStore(s, x, y, true)) n++;
  }
  switch (goal) {
    case 'dig':
      if (!pending(s)) digLine(s, range(12, 17).map((x) => [x, 3]));
      break;
    case 'store':
      for (const x of [12, 13]) paintStore(s, x, 3, true);
      if (!pending(s)) {
        const want: [number, number][] = [...range(18, 22).map((x) => [x, 3] as [number, number]), ...range(4, 7).map((y) => [22, y] as [number, number]), ...range(23, 26).map((x) => [x, 7] as [number, number])];
        const next = want.filter(([x, y]) => s.grid[idx(x, y)] !== 'open').slice(0, 4);
        digLine(s, next);
      }
      break;
    case 'farm':
      for (const x of [12, 13, 14]) paintFarm(s, x, 1, true);
      break;
    case 'harvest':
      if (s.farms.size < 5) for (const x of [15, 16]) paintFarm(s, x, 1, true);
      break;
    case 'beds':
      if (!s.buildings.some((b) => b.kind === 'bed')) for (const x of [14, 15, 16]) placeBuilding(s, 'bed', x, 3);
      if (s.inv.wood < 2 && !pending(s)) digLine(s, range(7, 12).map((y) => [24, y]).concat(range(23, 26).map((x) => [x, 3])) as [number, number][]);
      break;
    case 'room':
      stamp(s, 'bedroom', 18, 4) || stamp(s, 'bedroom', 19, 4);
      break;
    case 'friend':
      if (!pending(s) && s.inv.wood < 3) digLine(s, range(4, 7).map((x) => [x, 3]));
      break;
    case 'caves': {
      // Dig down from the first room, then sideways to the nearest crystal
      if (pending(s)) break;
      const sx = 8;
      digLine(s, range(4, 9).map((y) => [sx, y]));
      let best: [number, number] | null = null;
      for (let y = 8; y <= 13; y++) for (let x = 0; x < W; x++) if (s.grid[idx(x, y)] === 'crystal' && (!best || Math.abs(x - sx) + y * 0.5 < Math.abs(best[0] - sx) + best[1] * 0.5)) best = [x, y];
      if (best && s.stats.gems === 0) {
        const [cx, cy] = best;
        const floor = Math.max(9, cy);
        digLine(s, range(10, floor).map((y) => [sx, y]));
        const step = cx > sx ? 1 : -1;
        for (let x = sx + step; x !== cx + step; x += step) paintDig(s, x, floor, true);
        if (cy < floor) digLine(s, range(cy, floor - 1).map((y) => [cx, y]));
      }
      break;
    }
    case 'grubs':
      if (!s.buildings.some((b) => b.kind === 'door') && s.stats.shooed >= 2) placeBuilding(s, 'door', PLACES.door[0], 3);
      break;
    case 'lake': {
      if (!s.flags.lake) { if (!pending(s)) digLine(s, range(4, 14).map((y) => [8, y])); break; }
      for (let x = PLACES.lake[0]; x <= PLACES.lake[1]; x++) placeBuilding(s, 'bridge', x, PLACES.lakeRow);
      if (s.inv.wood < 2 && !pending(s)) {
        // More roots from the soil on the left
        digLine(s, range(4, 7).flatMap((y) => [[3, y], [4, y], [5, y]] as [number, number][]).filter(([x, y]) => x < W && y < H));
      }
      break;
    }
    case 'kitchen':
      if (!s.buildings.some((b) => b.kind === 'kitchen')) stampNear(s, 'kitchen');
      if (s.inv.stone < 3 && !pending(s)) digLine(s, range(4, 7).flatMap((y) => [[12, y], [13, y]] as [number, number][]));
      break;
    case 'stove':
      if (!s.buildings.some((b) => b.kind === 'stove')) placeNear(s, 'stove');
      if (s.inv.stone < 3 && !pending(s)) digLine(s, range(14, 17).flatMap((x) => [[x, 4], [x, 5]] as [number, number][]));
      break;
    case 'gems':
      // One stubborn mark (too awkward to reach) doesn't hold the next tunnel up
      if (pending(s) <= 1) digToCrystal(s);
      break;
    case 'play':
      if (!s.buildings.some((b) => b.kind === 'toybox')) stampNear(s, 'playroom');
      if (s.inv.wood < 3 && !pending(s)) digLine(s, range(3, 7).flatMap((y) => [[3, y], [4, y], [5, y], [6, y]] as [number, number][]));
      break;
    case 'six': {
      const beds = s.buildings.filter((b) => b.kind === 'bed').length;
      if (beds < 7) placeNear(s, 'bed');
      // Acorns on the grass: trees give wood however much soil is left
      for (let x = 17, n = [...s.farms.values()].filter((f) => f.kind === 'tree').length; x < W - 2 && n < 4; x++) if (paintFarm(s, x, 1, true, 'tree')) n++;
      break;
    }
    default: break;
  }
}
