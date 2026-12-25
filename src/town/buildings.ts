/**
 * Every building in the village, in one place. To add a new game later,
 * change a coming-soon slot's `kind` to 'game' and give it the game id.
 *
 * Coordinates: x across the village, z towards the camera. The high street
 * runs along z = 0 through the square; the river crosses at z ≈ 18.
 *
 * Ezra's games are on the west side (x < 0) and Ebony-Rose's on the east,
 * each with their own house nearest the square. The sides only group the
 * games: both children can play everything.
 */
import type { GameId } from '../core/types';

export type BuildingKind = 'game' | 'townhall' | 'shop' | 'outfits' | 'garden' | 'soon' | 'station' | 'house';

export interface BuildingDef {
  id: string;
  name: string;
  kind: BuildingKind;
  /** The game it opens (when built). */
  game?: GameId;
  /** Built games open; unbuilt ones show a "Coming soon" card. */
  built?: boolean;
  /** Which model to build. */
  model: string;
  x: number;
  z: number;
  /** Which way the door faces: 'south' = towards the camera. */
  facing: 'north' | 'south';
  colour: string;
  /** One friendly line for its card. */
  teaser: string;
  /** Notes for its little door tune (semitones above middle C). */
  tune: number[];
  /** Whose side of town it stands on (a child key). Everyone can still play it. */
  side?: string;
  /** A child's own house: theirs to decorate, the other child can look round. */
  owner?: string;
}

export const BUILDINGS: BuildingDef[] = [
  // Ezra's side (west): his games and his house nearest the square
  { id: 'garage', name: 'Turbo Garage', kind: 'game', game: 'turbo', built: true, model: 'garage', x: -27, z: -9, facing: 'south', colour: '#E5484D', teaser: 'Race round Turbo Town and catch the doughnut thieves!', tune: [0, 0, 7, 7, 12], side: 'ezra' },
  { id: 'workshop', name: 'Robot Workshop', kind: 'game', game: 'bolt', built: true, model: 'workshop', x: -18, z: -9, facing: 'south', colour: '#3BA7E8', teaser: 'Help Bolt rescue the Tinkerbots!', tune: [0, 4, 7, 12, 7, 12], side: 'ezra' },
  { id: 'house_ezra', name: "Ezra's House", kind: 'house', game: 'dream', built: true, model: 'cottage', x: -9, z: -9, facing: 'south', colour: '#3BA7E8', teaser: 'Ezra\'s own house, room by room!', tune: [12, 11, 9, 7, 4], side: 'ezra', owner: 'ezra' },
  { id: 'quarry', name: 'Quarry', kind: 'game', game: 'blocks', built: true, model: 'quarry', x: -27, z: 9, facing: 'north', colour: '#94A3B8', teaser: 'Dig, build and blow things up with TNT!', tune: [0, -1, 0, 3, 0], side: 'ezra' },
  { id: 'launchpad', name: 'Launch Pad', kind: 'game', game: 'comet', built: true, model: 'launchpad', x: -18, z: 9, facing: 'north', colour: '#8B5CF6', teaser: 'Fly parcels round the Sparkle System!', tune: [0, 7, 14, 19, 24], side: 'ezra' },
  { id: 'soon_music', name: 'Music Hall', kind: 'soon', model: 'soon', x: -9, z: 9, facing: 'north', colour: '#F2729B', teaser: 'Bang the drums and make a band!', tune: [0, 4, 7, 4, 0], side: 'ezra' },
  { id: 'engineshed', name: 'Engine Shed', kind: 'game', game: 'clickety', built: true, model: 'engineshed', x: -24, z: 28, facing: 'north', colour: '#B5523B', teaser: 'Drive the train round Clickety Junction!', tune: [7, 4, 7, 4, 0] },
  { id: 'station', name: 'Train Station', kind: 'station', model: 'station', x: -12, z: 28, facing: 'north', colour: '#E5484D', teaser: 'The train to Homework Hub. Toot toot!', tune: [7, 7, 7, 4] },
  // The middle: Town Hall and the shop are for everyone
  { id: 'townhall', name: 'Town Hall', kind: 'townhall', model: 'townhall', x: 0, z: -16, facing: 'south', colour: '#F5A524', teaser: 'Who is best at what? Trophies and scores!', tune: [0, 7, 12, 16, 12, 19] },
  { id: 'shop', name: 'Town Shop', kind: 'shop', model: 'shop', x: 9, z: 9, facing: 'north', colour: '#F2729B', teaser: 'Spend your coins on things for the town!', tune: [7, 9, 12, 9, 7] },
  { id: 'garden_ezra', name: "Ezra's Garden", kind: 'garden', model: 'garden', x: -13.25, z: -8.6, facing: 'south', colour: '#3BA7E8', teaser: 'Seeds that really grow!', tune: [0, 4, 7, 9, 7], side: 'ezra', owner: 'ezra' },
  { id: 'garden_ebony', name: "Ebony-Rose's Garden", kind: 'garden', model: 'garden', x: 13.75, z: -8.6, facing: 'south', colour: '#C9A7FF', teaser: 'Seeds that really grow!', tune: [12, 9, 7, 4, 7], side: 'ebony', owner: 'ebony' },
  { id: 'outfits', name: 'Outfit Shop', kind: 'outfits', model: 'boutique', x: 0, z: 29, facing: 'north', colour: '#2EC4B6', teaser: 'New hats, tops and more for your character!', tune: [12, 7, 9, 12, 16] },
  // Ebony-Rose's side (east): her house nearest the square, then her games
  { id: 'house_ebony', name: "Ebony-Rose's House", kind: 'house', game: 'dream', built: true, model: 'cottage', x: 9, z: -9, facing: 'south', colour: '#C9A7FF', teaser: 'Ebony-Rose\'s own house, room by room!', tune: [12, 11, 9, 7, 4], side: 'ebony', owner: 'ebony' },
  { id: 'tower', name: 'Crooked Tower', kind: 'game', game: 'tower', built: true, model: 'crooked_tower', x: 18, z: -9, facing: 'south', colour: '#8B5CF6', teaser: 'Climb the tower that rearranges itself every night!', tune: [0, 3, 7, 10, 7], side: 'ebony' },
  { id: 'burrow', name: 'Burrow Door', kind: 'game', game: 'hollow', built: true, model: 'burrow', x: 27, z: -10, facing: 'south', colour: '#7BC74D', teaser: 'Look after the Pebblings in their cosy burrow!', tune: [0, 2, 4, 2, 0, -5], side: 'ebony' },
  { id: 'soon_ice', name: 'Ice Rink', kind: 'soon', model: 'soon', x: 18, z: 9, facing: 'north', colour: '#7DD3FC', teaser: 'Whee! Slippy sliding fun.', tune: [12, 16, 19, 24], side: 'ebony' },
  { id: 'soon_dino', name: 'Dino Park', kind: 'soon', model: 'soon', x: 27, z: 9, facing: 'north', colour: '#7BC74D', teaser: 'Friendly dinosaurs need looking after!', tune: [-5, 0, -5, 0, 4], side: 'ebony' },
  { id: 'mountain', name: 'Dragon Mountain', kind: 'game', game: 'dragon', built: true, model: 'mountain', x: 12, z: 28, facing: 'north', colour: '#F5A524', teaser: 'A sleeping dragon and six Dragon Coins to find!', tune: [0, 4, 7, 12, 7, 12], side: 'ebony' },
  { id: 'dragongate', name: 'Dragon Gate', kind: 'game', game: 'bobbin', built: true, model: 'dragongate', x: 24, z: 28, facing: 'north', colour: '#2EC4B6', teaser: 'Help Bobbin the mouse find the Moonscale Door!', tune: [7, 4, 7, 9, 12, 9], side: 'ebony' },
];

export const building = (id: string) => BUILDINGS.find((b) => b.id === id);
export const buildingForGame = (g: GameId) => BUILDINGS.find((b) => b.game === g && b.kind === 'game');
/** A child's own garden. */
export const gardenOf = (child: string | undefined) => BUILDINGS.find((b) => b.kind === 'garden' && b.owner === child);
/** A child's own house. */
export const houseOf = (child: string | undefined) => BUILDINGS.find((b) => b.kind === 'house' && b.owner === child);

/** Door position (in front of the building). */
export function doorOf(b: BuildingDef): { x: number; z: number } {
  const depth = b.id === 'townhall' ? 4.6 : 3.6;
  return { x: b.x, z: b.z + (b.facing === 'south' ? depth : -depth) };
}

/** Named spots where town unlocks appear (used by town/unlocks.ts). */
export const SPOTS: Record<string, [number, number, number]> = {
  square_centre: [-5, 0, -5.8],
  square_corner: [5.6, 0, -4.2],
  square_edge: [-5.6, 0, -4.2],
  square_side: [-6.2, 0, 4.4],
  tower_side: [21.4, 0, -5.4],
  fences: [-22, 0, 3.6],
  flowerbeds: [5.2, 0, 5.2],
  high_street_1: [-13.5, 0, -4.2],
  high_street_2: [13.5, 0, -4.2],
  high_street: [0, 0, 0],
  hill_1: [-16, 3.2, -33],
  hill_2: [14, 3.6, -34],
  workshop_roof: [-18, 0, -9],
  park: [13, 0, -19],
  /** Kites on strings, pegged down on the grass on the way to the park. */
  park_sky: [5.6, 0.02, -11.6],
  /** Big Buzz's friends' hive, on the grass beside the Town Hall. */
  bee_corner: [-5.2, 0, -11.8],
  garage_front: [-24.4, 0, -4.9],
  launch_pad: [-18, 0, 9],
  townhall_roof: [-3, 4.45, -16.4],
  crooked_tower: [18, 0, -9],
  burrow_garden: [24.4, 0, -4.8],
  burrow_side: [30.2, 0, -4.4],
  burrow_mushroom: [22.2, 0, -8.4],
  burrow_pool: [31.8, 0, -8.6],
  burrow: [27, 0, -10],
  quarry: [-27, 0, 9],
  /** The player's own house (Dream House unlocks). */
  cottage: [-9, 0, -9],
  gate_side: [28.6, 0, 25.4],
  pond: [-12, 0, -20.5],
  fountain: [0, 0, 0],
  sky: [0, 8, -27],
  roads: [0, 0, 0],
  village_edge: [0, 0, 0],
};
