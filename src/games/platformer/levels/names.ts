/**
 * The names of every world, level and boss, on their own so that the Town Hall can list them
 * without loading the game. A test keeps this in step with WORLDS.
 */
export interface WorldNames {
  id: string;
  name: string;
  levels: [id: string, name: string][];
  boss: [id: string, name: string] | null;
}

export const WORLD_NAMES: WorldNames[] = [
  { id: 'w1', name: 'Sunny Meadows', levels: [['w1-1', 'Windmill Walk'], ['w1-2', 'Mushroom Hops'], ['w1-3', 'Rolling Ridge']], boss: ['w1-boss', 'Baron Gloop'] },
  { id: 'w2', name: 'Cloudberry Hills', levels: [['w2-1', 'Bubbly Bridges'], ['w2-2', 'Kite Cliffs'], ['w2-3', 'Cloud Hop']], boss: ['w2-boss', 'Bubble Blower'] },
  { id: 'w3', name: 'Buzzy Woods', levels: [['w3-1', 'Daisy Steps'], ['w3-2', 'Honeycomb Hollow'], ['w3-3', 'Buzzbee Parade']], boss: ['w3-boss', 'Big Buzz'] },
];
