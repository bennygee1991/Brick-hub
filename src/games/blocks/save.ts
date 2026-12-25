/** Block Builder's saved worlds, kept in `profile.games.blocks`. The steps between versions are in core/saveSteps.ts. */
import { blocksV2 } from '../../core/saveSteps';
import type { Profile } from '../../core/types';
import { type Biome, decode, encode, groundAt, H, makeWorld, openWorld, START_X, W, type Snapshot, type World } from './world';

export interface WorldSave {
  seed: number; biome: Biome; cells: string; placed: string;
  px: number; py: number;
  /** Seconds on the day clock. */
  time: number;
  /** Blocks already paid for in coins, so snapping again only pays for new ones. */
  paid: number;
  /** When it was made and last changed, so that the newer copy of each world wins. */
  made: string; upd: string;
  /** The blueprint being built here, and where its bottom left corner is. */
  job?: { id: string; x: number; y: number; ghost: boolean; helped?: boolean };
}

export interface BlocksSave {
  v: 2;
  /** The world being played. */
  slot: 0 | 1 | 2;
  worlds: (WorldSave | null)[];
  /** When each place was last cleared: an older copy of what was there stays gone. */
  cleared: string[];
  /** Gems to spend, and every gem ever found (which never goes down). */
  gems: number; gemsFound: number;
  /** Gems already turned into town coins. */
  gemsPaid: number;
  snaps: number; booms: number;
  /** Build challenges done, by id. */
  challenges: string[];
  /** The latest build, shown in the quarry, and the last three. */
  snap: Snapshot | null; gallery: Snapshot[];
  /** Stars for each blueprint. */
  blueprints: Record<string, 1 | 2 | 3>;
  bugs: string[]; treasure: string[]; packs: string[]; orders: Record<string, number>; rank: number;
  /** Not chosen: on for a player on Easy. */
  alwaysDay?: boolean;
  /** Digby's tips already given. */
  tips: string[];
  /** Blocks on the belt, the latest first. */
  recent?: number[];
  /** Once-only coins held back by the day's limit. */
  owed?: Record<string, number>;
}

const newSeed = () => 1 + Math.floor(Math.random() * 9999);

export function newWorldSave(seed = newSeed(), biome: Biome = 'meadow'): { save: WorldSave; world: World } {
  const world = makeWorld(seed, biome), now = new Date().toISOString();
  return { world, save: { seed, biome, cells: encode(world.cells), placed: encode(world.placed), px: START_X + 0.5, py: groundAt(world, START_X), time: 20, paid: 0, made: now, upd: now } };
}

/** The world in a place on the shelf, or null if it is empty or can't be read. */
export function openSlot(w: WorldSave | null | undefined): World | null {
  if (!w || typeof w.seed !== 'number' || typeof w.cells !== 'string') return null;
  const cells = decode(w.cells, W * H);
  return cells ? openWorld(w.seed, cells, decode(w.placed ?? '', W * H) ?? new Uint8Array(W * H), w.biome ?? 'meadow') : null;
}

const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, or = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : or);
const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

export function loadBlocks(p: Profile): { save: BlocksSave; world: World } {
  let r: any = isObj(p.games.blocks) ? p.games.blocks : {};
  if (r.v !== 2) r = blocksV2(r);
  const worlds = [0, 1, 2].map((i) => (openSlot(r.worlds?.[i]) ? { ...r.worlds[i], biome: r.worlds[i].biome ?? 'meadow', px: num(r.worlds[i].px, START_X + 0.5), py: num(r.worlds[i].py, 20), time: num(r.worlds[i].time, 20), paid: num(r.worlds[i].paid) } : null));
  const save: BlocksSave = {
    ...r, v: 2, slot: 0, worlds, cleared: [0, 1, 2].map((i) => (typeof r.cleared?.[i] === 'string' ? r.cleared[i] : '')),
    gems: num(r.gems), gemsFound: Math.max(num(r.gemsFound), num(r.gems)), gemsPaid: num(r.gemsPaid), snaps: num(r.snaps), booms: num(r.booms),
    challenges: words(r.challenges), snap: isObj(r.snap) ? (r.snap as Snapshot) : null, gallery: Array.isArray(r.gallery) ? r.gallery : [],
    blueprints: isObj(r.blueprints) ? r.blueprints : {}, bugs: words(r.bugs), treasure: words(r.treasure), packs: words(r.packs), orders: isObj(r.orders) ? r.orders : {}, rank: num(r.rank), tips: words(r.tips),
  };
  const want = worlds[num(r.slot)] ? num(r.slot) : worlds.findIndex(Boolean);
  save.slot = Math.max(0, want) as 0 | 1 | 2;
  let world = openSlot(worlds[save.slot]);
  if (!world) { const f = newWorldSave(); save.worlds[save.slot] = f.save; world = f.world; }
  return { save, world };
}

/** Puts the world being played back into its place, and the save into the player. */
export function storeBlocks(p: Profile, save: BlocksSave, world: World): void {
  const w = save.worlds[save.slot]!, cells = encode(world.cells), placed = encode(world.placed);
  if (cells !== w.cells || placed !== w.placed) w.upd = new Date().toISOString();
  Object.assign(w, { cells, placed, seed: world.seed, biome: world.biome });
  p.games.blocks = save;
}

/** Puts a brand-new world in a place on the shelf. Everything won stays; only what was in that place goes. */
export function clearSlot(save: BlocksSave, slot: 0 | 1 | 2, biome: Biome = 'meadow'): World {
  const f = newWorldSave(undefined, biome);
  if (save.worlds[slot]) save.cleared[slot] = f.save.made;
  save.worlds[slot] = f.save;
  save.slot = slot;
  return f.world;
}

/** The latest build for the village's quarry copy. */
export function latestBuild(p?: Profile): Snapshot | null {
  const raw = p?.games.blocks as Partial<BlocksSave> | undefined;
  return raw?.snap ?? null;
}
