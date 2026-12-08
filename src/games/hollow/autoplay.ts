/**
 * A helper that plays Pebble Hollow's goals the way a child might, one paint
 * at a time. Used by the tests (to prove every goal can be reached) and by the
 * screenshot script. Never used during normal play.
 */
import { buyIdea, canAfford, GOALS, hazelHere, paintDig, paintFarm, paintStore, placeBuilding, shooAt, stamp, trade, TRADES, type HollowState } from './sim';
import { digSpots, H, idx, PLACES, W } from './world';

function digLine(s: HollowState, cells: [number, number][]) {
  for (const [x, y] of cells) paintDig(s, x, y, true);
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Marks a Pebbling can actually get to (unreachable ones don't hold things up). */
const pending = (s: HollowState) => [...s.marks].filter((i) => digSpots(s.grid, s.walk, i % W, (i / W) | 0).length > 0).length;

export function autoStep(s: HollowState) {
  const goal = GOALS[s.goal]?.id;
  // Shoo any Gobblegrub straight away
  for (const g of s.grubs) if (g.state !== 'out') shooAt(s, g.x, g.y);
  // Swap with Hazel when wood runs low
  if (hazelHere(s) && s.inv.wood < 6) {
    for (let i = 0; i < TRADES.length; i++) if (TRADES[i].get.wood && canAfford(s, TRADES[i].give) && (TRADES[i].give.food ? s.inv.food > 10 : true)) trade(s, i);
  }
  if (s.inv.gem >= 3) buyIdea(s, 'shovels') || buyIdea(s, 'barrows');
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
    default: break;
  }
}
