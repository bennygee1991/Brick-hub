/**
 * My Garden in the Discovery Museum: plant a seed, water it, and watch it grow
 * over about four and a half minutes of real time, roots and all. Growing
 * only happens while the soil is wet; a dry plant just waits (it never dies).
 * Each child has their own garden in the family save, so they can come back
 * later and see how it has grown.
 */

export type SeedId = 'sunflower' | 'daisy' | 'poppy' | 'cornflower' | 'marigold' | 'apple' | 'oak';
export interface SeedInfo { id: SeedId; name: string; tree?: boolean; petal: string; mid: string }
export const SEEDS: SeedInfo[] = [
  { id: 'sunflower', name: 'Sunflower', petal: '#FFC928', mid: '#7A4E2D' },
  { id: 'daisy', name: 'Daisy', petal: '#FFFFFF', mid: '#FFD84D' },
  { id: 'poppy', name: 'Poppy', petal: '#E5484D', mid: '#2F3B52' },
  { id: 'cornflower', name: 'Cornflower', petal: '#4A7BE0', mid: '#2B3A67' },
  { id: 'marigold', name: 'Marigold', petal: '#F5A524', mid: '#E0761A' },
  { id: 'apple', name: 'Apple tree', tree: true, petal: '#E5484D', mid: '#5DB040' },
  { id: 'oak', name: 'Oak tree', tree: true, petal: '#A0703C', mid: '#4E9A2C' },
];
export const seedInfo = (id: SeedId) => SEEDS.find((s) => s.id === id)!;
/** Trees unlock once this many flowers have bloomed. */
export const TREES_AFTER = 3;
export const SMALL_GARDEN = 6, BIG_GARDEN = 12;

export interface GrowSpot {
  seed: SeedId;
  /** Times are epoch milliseconds. */
  planted: number;
  /** Growing time banked so far. */
  grownMs: number;
  /** When `grownMs` was last brought up to date. */
  tick: number;
  /** The soil is wet (and the plant grows) until this time. */
  wetUntil: number;
  /** Counted in `bloomed` once it is fully grown. */
  counted?: boolean;
}
export interface MyGarden { size: number; spots: (GrowSpot | null)[]; bloomed: number }

/** Growing time to reach each stage: seed, roots, shoot, leaves, bud (sapling), flower (tree). 4.5 minutes in all. */
export const STAGE_AT = [0, 30_000, 75_000, 135_000, 200_000, 270_000];
export const LAST = STAGE_AT.length - 1;
/** One watering keeps the soil wet this long, so a plant needs two waterings to bloom. */
export const WET_MS = 150_000;

export const FLOWER_STAGES = ['A seed', 'Roots', 'A shoot', 'Leaves', 'A bud', 'In flower'];
export const TREE_STAGES = ['A seed', 'Roots', 'A shoot', 'A sapling', 'A young tree', 'A tree'];
export const stageNames = (s: GrowSpot) => (seedInfo(s.seed).tree ? TREE_STAGES : FLOWER_STAGES);

export const emptyGarden = (): MyGarden => ({ size: SMALL_GARDEN, spots: Array(SMALL_GARDEN).fill(null), bloomed: 0 });

/** How much growing time a plant has had by `now`. */
export function grown(s: GrowSpot, now: number): number {
  return Math.min(STAGE_AT[LAST], s.grownMs + Math.max(0, Math.min(now, s.wetUntil) - s.tick));
}
export function stage(s: GrowSpot, now: number): number {
  const g = grown(s, now);
  let k = 0;
  while (k < LAST && g >= STAGE_AT[k + 1]) k++;
  return k;
}
export const done = (s: GrowSpot, now: number) => stage(s, now) === LAST;
/** Thirsty: still growing, but the soil has dried out. */
export const isDry = (s: GrowSpot, now: number) => !done(s, now) && now >= s.wetUntil;

/** Bank the growing so far. */
function settle(s: GrowSpot, now: number) { s.grownMs = grown(s, now); s.tick = now; }

export function plant(seed: SeedId, now: number): GrowSpot {
  return { seed, planted: now, grownMs: 0, tick: now, wetUntil: now };
}
export function water(s: GrowSpot, now: number): void {
  settle(s, now);
  s.wetUntil = now + WET_MS;
}
/** Real time until the next stage, if it keeps growing; null when finished or thirsty. */
export function msToNext(s: GrowSpot, now: number): number | null {
  if (done(s, now) || isDry(s, now)) return null;
  return STAGE_AT[stage(s, now) + 1] - grown(s, now);
}
/** How far through this stage (0 to 1), for the growing bar. */
export function stageProgress(s: GrowSpot, now: number): number {
  const k = stage(s, now);
  if (k === LAST) return 1;
  return (grown(s, now) - STAGE_AT[k]) / (STAGE_AT[k + 1] - STAGE_AT[k]);
}
/** "about 40 seconds", "about 2 minutes". */
export function aboutTime(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  if (sec < 60) return `about ${sec < 10 ? sec : Math.round(sec / 5) * 5} seconds`;
  const min = Math.round(sec / 60);
  return `about ${min} minute${min === 1 ? '' : 's'}`;
}
export const treesOpen = (g: MyGarden) => g.bloomed >= TREES_AFTER;
/** The garden doubles once every spot of the small garden is in flower. */
export const canGrowGarden = (g: MyGarden, now: number) => g.size < BIG_GARDEN && g.spots.every((s) => s && done(s, now));
export function growGarden(g: MyGarden): void {
  g.spots = [...g.spots, ...Array(BIG_GARDEN - g.size).fill(null)];
  g.size = BIG_GARDEN;
}
/** Count plants that have just finished growing; returns their spots. */
export function tallyBlooms(g: MyGarden, now: number): number[] {
  const fresh: number[] = [];
  g.spots.forEach((s, i) => { if (s && !s.counted && done(s, now)) { s.counted = true; g.bloomed++; fresh.push(i); } });
  return fresh;
}

/** What's happening at each stage, from the Plants exhibit's cards. */
export function stageFact(s: GrowSpot, k: number, young: boolean): string {
  const tree = !!seedInfo(s.seed).tree;
  const f = [
    ['The seed is drinking water.', 'The seed takes in water: this is the start of germination.'],
    ['Look! The root grows down.', 'The root grows down first, to take in water and hold the plant in the soil.'],
    ['A shoot! It grows up to the light.', 'The shoot grows up towards the light.'],
    tree ? ['A little tree! Its stem is getting woody.', 'A sapling: its stem is becoming a woody trunk.'] : ['Leaves! They make food from sunlight.', 'The leaves make food from sunlight, air and water.'],
    tree ? ['It is getting bigger and stronger.', 'A young tree: the trunk is a big, woody stem.'] : ['A bud! The flower is getting ready.', 'A bud: the flower is nearly ready to open.'],
    tree ? [seedInfo(s.seed).id === 'apple' ? 'A tree with apples! The seeds are inside.' : 'A big oak tree with acorns!', seedInfo(s.seed).id === 'apple' ? 'A fully grown tree. Its apples hold the seeds for new trees.' : 'A fully grown oak. Each acorn is a seed for a new oak tree.']
      : ['It is in flower! Bees will come.', 'In flower! Insects will visit to carry its pollen.'],
  ];
  return f[k][young ? 0 : 1];
}
