/**
 * Changing the shape of a game's save without losing anything.
 *
 * Each game's save has a version, kept beside it in `profile.saveV` (none means 1, how every
 * game was when this was written). To change a shape, add a numbered step to STEPS:
 *
 *   bolt: [{ to: 2, run: (old) => ({ ...old, hats: [] }) }],
 *
 * with a test that loads tests/fixtures/saves/ and finds nothing lost. Steps live here, not in
 * the game's own folder, because every save is brought up to date when the app opens.
 *
 * - The save as it was is kept once, under its own key, before the first step runs.
 * - A step that fails leaves the save exactly as it was.
 * - A save from a later version than this app knows is left alone.
 */

/* Used by the home server too when it joins two copies, so this file imports nothing. */

export interface Step { to: number; run: (old: any) => unknown }

/** Bolt 2: somewhere to keep gadgets, paint and hats, stickers and what Pip has already explained. */
export const boltV2 = (old: any) => ({
  ...old,
  levels: old.levels ?? {},
  gadgets: { built: [], on: [], ...old.gadgets },
  looks: { paint: 'blue', hat: null, owned: [], ...old.looks },
  stickers: old.stickers ?? [],
  seen: { worldIntro: [], bonkPractice: false, ...old.seen },
});

/** Bolt 3: Cloudberry Hills has new levels, so the replays of the old ones go. Everything won there stays. */
export const boltV3 = (old: any) => ({
  ...old,
  levels: Object.fromEntries(Object.entries(old.levels ?? {}).map(([id, l]) => {
    if (!['w2-1', 'w2-2', 'w2-3'].includes(id)) return [id, l];
    const { ghost: _, ...kept } = l as any;
    return [id, kept];
  })),
});

/**
 * Dragon's Secret 2: somewhere to keep Ember's Lair, stamps, lanterns, stickers and Wren's clothes, and whether Flicker helps.
 * The old lives stay in the save, unused: nothing counts them any more.
 */
export const dragonV2 = (old: any) => ({
  ...old,
  hints: old.hints ?? true,
  lair: { owned: [], placed: {}, seenKeepers: [], ...old.lair },
  stamps: old.stamps ?? {},
  lanterns: old.lanterns ?? {},
  stickers: old.stickers ?? [],
  wardrobe: { hat: 'explorer', scarf: 'red', coat: 'teal', ...old.wardrobe },
});

export const STEPS: Record<string, Step[] | undefined> = {
  bolt: [{ to: 2, run: boltV2 }, { to: 3, run: boltV3 }],
  dragon: [{ to: 2, run: dragonV2 }],
};
/** The version a brand-new save of this game starts at. */
export const latestVersion = (id: string): number => Math.max(1, ...(STEPS[id] ?? []).map((s) => s.to));

/** Brings one game's save up to date. Pure: the save passed in is never changed. */
export function migrate(id: string, saved: unknown, version = 1, steps: Step[] = STEPS[id] ?? []): { saved: unknown; version: number } {
  const todo = steps.filter((s) => s.to > version).sort((a, b) => a.to - b.to);
  if (!todo.length || saved === undefined || saved === null) return { saved, version };
  let next: unknown = structuredClone(saved);
  try { for (const s of todo) next = s.run(next); } catch (e) {
    console.warn(`The ${id} save could not be brought up to date, so it was left as it was`, e);
    return { saved, version };
  }
  if (next === undefined || next === null) return { saved, version };
  return { saved: next, version: todo[todo.length - 1].to };
}
