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

/** Dream House's first eight furniture colours, as places in the ten there are now. */
export const V1_COLOUR_MAP = [0, 2, 3, 4, 6, 7, 8, 9];
/** The wall paints when version 2 was made. */
export const DREAM_PAINTS_V2 = ['#F8B5C4', '#FFDDC6', '#FFF4CA', '#CEEFDA', '#BEE6F4', '#E4D0F6', '#FFF8EC', '#BDE09C', '#96DED1', '#FACE88', '#9EE6C9', '#C9A7FF'];
/** Hue as a turn (0 to 6), how strong the colour is, and how light. */
const look = (hex: string): [number, number, number] => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), c = hi - lo;
  return [c === 0 ? 0 : hi === r ? ((g - b) / c + 6) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4, c, (hi + lo) / 2];
};
/** The paint that looks most like this colour: the same family first (yellow stays yellow), then how strong and light it is. */
export function nearestPaint(hex: string, paints = DREAM_PAINTS_V2): string {
  const up = hex.toUpperCase();
  if (paints.includes(up)) return up;
  const [h, c, l] = look(up);
  const far = (p: string) => {
    const [H, C, L] = look(p), turn = Math.min(Math.abs(H - h), 6 - Math.abs(H - h));
    return 3 * turn * Math.min(1, Math.min(c, C) * 6) + Math.abs(C - c) / 2 + Math.abs(L - l);
  };
  return paints.reduce((best, p) => (far(p) < far(best) ? p : best));
}

/** Dream House 2: the ten furniture colours and twelve paints, and somewhere to keep visitors, hearts, sets and a pet. What's in the rooms stays as it is. */
export const dreamV2 = (old: any) => ({
  ...old,
  v: 2,
  rooms: (Array.isArray(old.rooms) ? old.rooms : []).map((r: any) => (r && typeof r === 'object' ? {
    ...r,
    wall: /^#[0-9a-f]{6}$/i.test(r.wall) ? nearestPaint(r.wall) : r.wall,
    items: Array.isArray(r.items) ? r.items.map((it: any) => (it && typeof it === 'object' ? { ...it, c: V1_COLOUR_MAP[Math.abs(Math.floor(+it.c || 0)) % 8] } : it)) : r.items,
  } : r)),
  unlockedRooms: ['bedroom', 'kitchen', 'lounge', 'bathroom', 'playroom', 'garden'],
  hearts: 0, level: 0,
});

/**
 * Tumbledown Tower 2: somewhere to keep floor stars, Lantern Stars, rescued friends, stickers, lifts,
 * Wick's flame and stripes, camp rooms, and how often each boss has been tried.
 * Floors already climbed get their first star (reached the end) straight away.
 */
export const towerV2 = (old: any) => {
  const floors = ['cellar', 'library', 'greenhouse', 'loft'];
  const ended = floors.filter((_, i) => old.lanternLit || i + 1 < (old.bestFloor ?? 0));
  return {
    ...old,
    stars: { ...Object.fromEntries(ended.map((id) => [id, [true, false, false]])), ...old.stars },
    lanternStars: old.lanternStars ?? {},
    friends: old.friends ?? [],
    stickers: old.stickers ?? [...(old.bosses ?? [])],
    lifts: old.lifts ?? [],
    flame: { colour: 'orange', size: 0, ...old.flame },
    stripes: old.stripes ?? 'plain',
    campRooms: old.campRooms ?? [],
    campDecor: old.campDecor ?? [],
    bossTries: old.bossTries ?? {},
  };
};

/**
 * Clickety Junction 2: the train each child owns and what is hooked on (everyone starts with the Little
 * Tank Engine, a coach and two open wagons, as before), its paint and parts, station bits, and the view last used.
 */
export const clicketyV2 = (old: any) => ({
  ...old,
  owned: old.owned?.length ? old.owned : ['tank'],
  fleet: old.fleet ?? { coach: 1, open: 2 },
  engine: old.engine ?? 'tank',
  consist: old.consist?.length ? old.consist : ['coach', 'open', 'open'],
  looks: old.looks ?? {},
  parts: old.parts ?? {},
  painted: old.painted ?? {},
  station: old.station ?? [],
  camera: old.camera ?? 'chase',
  // No cap ceremony for a stage they already drive at
  capSeen: old.capSeen ?? old.stage ?? 1,
  tootJobs: old.tootJobs ?? 0,
});

/**
 * Block Builder 2: three worlds on a shelf (the one there was is the first), and somewhere to keep blueprint stars,
 * bugs, treasure, packs, orders and Digby's tips. Gems already found were already paid for in coins.
 */
export const blocksV2 = (old: any) => {
  const { seed, cells, placed, px, py, time, paid, ...rest } = old ?? {};
  const gems = typeof rest.gems === 'number' ? rest.gems : 0;
  const has = typeof seed === 'number' && typeof cells === 'string';
  return {
    ...rest, v: 2, slot: 0,
    worlds: [has ? { seed, biome: 'meadow', cells, placed: placed ?? '', px, py, time: time ?? 20, paid: paid ?? 0, made: '', upd: '' } : null, null, null],
    cleared: ['', '', ''], gems, gemsFound: gems, gemsPaid: gems, snaps: rest.snaps ?? 0, booms: rest.booms ?? 0, challenges: rest.challenges ?? [],
    snap: rest.snap ?? null, gallery: rest.snap ? [rest.snap] : [], blueprints: {}, bugs: [], treasure: [], packs: [], orders: {}, rank: 0, tips: [],
  };
};

export const STEPS: Record<string, Step[] | undefined> = {
  bolt: [{ to: 2, run: boltV2 }, { to: 3, run: boltV3 }],
  dragon: [{ to: 2, run: dragonV2 }],
  dream: [{ to: 2, run: dreamV2 }],
  tower: [{ to: 2, run: towerV2 }],
  clickety: [{ to: 2, run: clicketyV2 }],
  blocks: [{ to: 2, run: blocksV2 }],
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
