/** Block Builder's saved world, kept in `profile.games.blocks`. */
import type { Profile } from '../../core/types';
import { decode, encode, groundAt, H, makeWorld, START_X, W, type Snapshot, type World } from './world';

export interface BlocksSave {
  v: 1;
  seed: number;
  cells: string;
  placed: string;
  /** Gems found, all time. */
  gems: number;
  /** Blocks already paid for in coins, so snapping again only pays for new ones. */
  paid: number;
  px: number;
  py: number;
  /** Seconds on the day clock. */
  time: number;
  /** The latest build, shown in the quarry. */
  snap: Snapshot | null;
  snaps: number;
  /** TNT booms, all time (for the challenges). */
  booms?: number;
  /** Build challenges done, by id. They stay done in a new world. */
  challenges?: string[];
}

export function freshSave(seed = 1 + Math.floor(Math.random() * 9999)): { save: BlocksSave; world: World } {
  const world = makeWorld(seed);
  const save: BlocksSave = { v: 1, seed, cells: '', placed: '', gems: 0, paid: 0, px: START_X + 0.5, py: groundAt(world, START_X), time: 20, snap: null, snaps: 0 };
  return { save, world };
}

export function loadBlocks(p: Profile): { save: BlocksSave; world: World } {
  const raw = p.games.blocks as Partial<BlocksSave> | undefined;
  if (raw && raw.v === 1 && typeof raw.seed === 'number' && typeof raw.cells === 'string') {
    const cells = decode(raw.cells, W * H);
    const placed = decode(raw.placed ?? '', W * H) ?? new Uint8Array(W * H);
    if (cells) {
      const save: BlocksSave = { v: 1, seed: raw.seed, cells: raw.cells, placed: raw.placed ?? '', gems: raw.gems ?? 0, paid: raw.paid ?? 0, px: raw.px ?? START_X + 0.5, py: raw.py ?? 20, time: raw.time ?? 20, snap: raw.snap ?? null, snaps: raw.snaps ?? 0,
        booms: typeof raw.booms === 'number' ? raw.booms : 0, challenges: Array.isArray(raw.challenges) ? raw.challenges.filter((c) => typeof c === 'string') : [] };
      return { save, world: { seed: raw.seed, cells, placed } };
    }
  }
  const f = freshSave();
  // A new world keeps the last build in the quarry
  if (raw?.snap) f.save.snap = raw.snap;
  if (raw?.gems) f.save.gems = raw.gems;
  if (raw?.snaps) f.save.snaps = raw.snaps;
  if (raw?.booms) f.save.booms = raw.booms;
  if (Array.isArray(raw?.challenges)) f.save.challenges = raw.challenges;
  return f;
}

export function storeBlocks(p: Profile, save: BlocksSave, world: World): void {
  save.cells = encode(world.cells);
  save.placed = encode(world.placed);
  save.seed = world.seed;
  p.games.blocks = save;
}

/** The latest build for the village's quarry copy. */
export function latestBuild(p?: Profile): Snapshot | null {
  const raw = p?.games.blocks as Partial<BlocksSave> | undefined;
  return raw?.snap ?? null;
}
