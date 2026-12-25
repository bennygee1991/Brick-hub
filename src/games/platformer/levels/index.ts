/** Every world and level of Bolt's Big Rescue, in order. Ids never change: saves, ghosts and boards use them. */
import type { LevelDef, Theme, WorldDef } from './types';
import { makeHub } from './hub';
import { WORLD_1 } from './w1';
import { WORLD_2 } from './w2';
import { WORLD_3 } from './w3';

export * from './types';
export { ISLAND, SOON } from './hub';
export const WORLDS: WorldDef[] = [WORLD_1, WORLD_2, WORLD_3];

export const HUB = makeHub(WORLDS);

/** The levels to finish in a world, its boss last. */
export const worldLevels = (w: WorldDef): LevelDef[] => [...w.levels, ...(w.boss ? [w.boss] : [])];
export const LEVELS: LevelDef[] = WORLDS.flatMap(worldLevels);
/** The bonus levels too, behind their Gear Doors. */
export const ALL_LEVELS: LevelDef[] = WORLDS.flatMap((w) => [...worldLevels(w), ...(w.bonus ? [w.bonus] : [])]);
export const isBonus = (l: LevelDef): boolean => WORLDS.some((w) => w.bonus === l);
export const levelById = (id: string): LevelDef | undefined => ALL_LEVELS.find((l) => l.id === id);
export const worldOf = (id: string): WorldDef | undefined => WORLDS.find((w) => id.startsWith(`${w.id}-`));
/** The hub looks like World 1. */
export const themeOf = (l: LevelDef): Theme => (worldOf(l.id) ?? WORLD_1).theme;
/** Door number inside its world (1, 2, 3). */
export const doorNumber = (l: LevelDef): number => (worldOf(l.id)?.levels.indexOf(l) ?? -1) + 1;
/** What has to be finished before this one opens: the one before it, or the end of the world before. */
export const levelBefore = (id: string): LevelDef | undefined => {
  const w = worldOf(id);
  if (!w || w.bonus?.id === id) return undefined;
  const all = worldLevels(w), i = all.findIndex((l) => l.id === id);
  if (i > 0) return all[i - 1];
  const before = WORLDS[WORLDS.indexOf(w) - 1];
  return before && worldLevels(before).at(-1);
};
