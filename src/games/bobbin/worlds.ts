/**
 * Bobbin's worlds: which levels each has, in path order, where they stand on the storybook map,
 * how many Dragon Coins open its bridge, and what there is to find. Everything that needs to know
 * the order of the levels reads it here. (Plain data: no drawing, nothing to load.)
 */
import type { MoodId } from '../../core/music';

export interface WorldDef {
  n: number;
  name: string;
  /** What the results card says when it is completed. */
  cheer: string;
  music: MoodId;
  /** In path order, hidden ones where they join the path. */
  levels: string[];
  /** Opened only by a secret exit. */
  hidden: string[];
  /** The level that completes the world. */
  finale: string;
  /** Dragon Coins needed to cross the bridge into this world. */
  gate: number;
  /** Which spread of the storybook map it is on: 0 has Worlds 1 and 2, 1 has Worlds 3 and 4. */
  spread: 0 | 1;
  /** Where each level sits on the map (x across, z towards you). */
  spots: Record<string, [number, number]>;
}

export const WORLDS: WorldDef[] = [
  {
    n: 1, name: 'Buttercup Meadows', cheer: 'Goose Gate!', music: 'bobbin', levels: ['1-1', '1-2', '1-g', '1-3', '1-4', '1-f'], hidden: ['1-g'], finale: '1-f', gate: 0, spread: 0,
    spots: { '1-1': [-9.3, 1.9], '1-2': [-7.4, -1.5], '1-g': [-5.3, -2.9], '1-3': [-5.0, 1.3], '1-4': [-3.0, -1.0], '1-f': [-1.5, 2.2] },
  },
  {
    n: 2, name: 'Whistlewood', cheer: 'Whistlewood!', music: 'bobbin', levels: ['2-1', '2-2', '2-3'], hidden: [], finale: '2-3', gate: 6, spread: 0,
    spots: { '2-1': [4.0, 2.3], '2-2': [5.4, -0.8], '2-3': [7.9, -2.3] },
  },
  {
    n: 3, name: 'Puddlewick Rooftops', cheer: 'The Lantern Parade!', music: 'rooftops', levels: ['3-1', '3-2', '3-3', '3-g', '3-4', '3-f'], hidden: ['3-g'], finale: '3-f', gate: 14, spread: 1,
    spots: { '3-1': [-9.2, 0.8], '3-2': [-7.2, -0.8], '3-3': [-5.4, 2.4], '3-g': [-7.4, 3.0], '3-4': [-3.7, -0.4], '3-f': [-2.7, 1.3] },
  },
  {
    n: 4, name: 'Cloudpeak', cheer: 'The Moonscale Door!', music: 'cloudpeak', levels: ['4-1', '4-2', '4-3', '4-f'], hidden: [], finale: '4-f', gate: 26, spread: 1,
    spots: { '4-1': [2.6, 2.6], '4-2': [5.2, 1.7], '4-3': [7.8, 0.5], '4-f': [5.4, -0.7] },
  },
];

/** Worlds with a page in the storybook but no levels yet: drawn as question marks until they join WORLDS. */
export const COMING: { n: number; name: string; gate: number; spread: 0 | 1; spots: [number, number][] }[] = [
  { n: 3, name: 'Puddlewick', gate: 14, spread: 1, spots: [[-9.2, 0.8], [-7.2, -0.6], [-5.2, 2.4], [-3.9, -0.3], [-2.0, 1.4]] },
  { n: 4, name: 'Cloudpeak', gate: 26, spread: 1, spots: [[2.6, 2.6], [5.2, 1.7], [7.8, 0.5]] },
].filter((c) => !WORLDS.some((w) => w.n === c.n)) as never;

/** Told as a scene, with no map to play. */
export const SCENES = ['4-f'];
export const worldNo = (id: string): number => Number(id[0]) || 1;
export const worldOfLevel = (id: string): WorldDef | undefined => WORLDS.find((w) => w.levels.includes(id));

/** What each level holds, so the map can show it without opening the level (a test checks it against the maps). */
export interface Finds { coins: number; page: boolean; secrets: number }
const f = (coins: number, page: boolean, secrets: number): Finds => ({ coins, page, secrets });
export const FINDS: Record<string, Finds> = {
  '1-1': f(3, true, 2), '1-2': f(3, true, 2), '1-3': f(3, true, 2), '1-4': f(3, true, 2), '1-g': f(1, true, 2), '1-f': f(2, true, 0),
  '2-1': f(3, true, 2), '2-2': f(3, true, 2), '2-3': f(3, true, 2),
  '3-1': f(3, true, 2), '3-2': f(3, true, 2), '3-3': f(3, true, 2), '3-g': f(1, true, 2), '3-4': f(3, true, 2), '3-f': f(2, true, 0),
  '4-1': f(3, true, 2), '4-2': f(3, true, 2), '4-3': f(3, true, 2), '4-f': f(0, false, 0),
};
/** Lanterns to light in each level that has them. */
export const LANTERNS_IN: Record<string, number> = { '3-1': 5, '3-2': 5, '3-3': 5, '3-4': 5, '3-f': 8 };
/** How many Dragon Coins each level holds. */
export const COINS_IN: Record<string, number> = Object.fromEntries(Object.entries(FINDS).map(([id, x]) => [id, x.coins]));
/** Every Dragon Coin so far: a slot for each on the Moonscale Door. */
export const ALL_COINS = Object.values(COINS_IN).reduce((a, n) => a + n, 0);
/** Dragon Coins the Moonscale Door needs before it opens. */
export const DOOR_NEEDS = 34;
