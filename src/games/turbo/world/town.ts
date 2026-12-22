/**
 * Turbo Town itself: the drivable town in the middle of the world. Roads, the
 * places you visit between races, and the gates out to each circuit.
 * Metres from the town centre; x east, z south.
 */

export type PlaceId = 'showroom' | 'garage' | 'paint' | 'cups' | 'club' | 'launchpad' | 'practice' | 'police' | 'dots' | 'square';

export interface Place {
  id: PlaceId; name: string; does: string; colour: string; roof: string;
  x: number; z: number; w: number; d: number; /** which way the door faces */ door: 'n' | 's' | 'e' | 'w';
}

export const PLACES: Place[] = [
  { id: 'showroom', name: 'Showroom', does: 'See every car. Buy new ones with your winnings.', colour: '#8B5CF6', roof: '#7DD3FC', x: -42, z: -44, w: 56, d: 44, door: 's' },
  { id: 'garage', name: 'Garage', does: 'Upgrade engine, tyres and steering. Pick your car.', colour: '#3BA7E8', roof: '#E5484D', x: 42, z: -44, w: 56, d: 44, door: 's' },
  { id: 'paint', name: 'Paint & Style', does: 'Paint your car and stripes.', colour: '#F2729B', roof: '#2EC4B6', x: -42, z: 44, w: 56, d: 44, door: 'n' },
  { id: 'cups', name: 'Cups Hall', does: 'Three races in a row. See your trophies and best laps.', colour: '#F5A524', roof: '#E5484D', x: 42, z: 44, w: 56, d: 44, door: 'n' },
  { id: 'club', name: 'Race Club', does: 'Race a cup with your family when they are here.', colour: '#2EC4B6', roof: '#3BA7E8', x: 0, z: -118, w: 46, d: 26, door: 's' },
  { id: 'launchpad', name: 'Launch Pad', does: 'Blast off to the Starlight Ribbon in space.', colour: '#2F3B52', roof: '#C9A7FF', x: 138, z: -38, w: 34, d: 34, door: 'w' },
  { id: 'practice', name: 'Practice Lot', does: 'Weave through the cones as fast as you can.', colour: '#7BC74D', roof: '#FFFFFF', x: -146, z: -34, w: 50, d: 40, door: 'e' },
  { id: 'police', name: 'Police Station', does: 'Help Chief Hattie catch the Sticky Paws.', colour: '#FFFFFF', roof: '#3BA7E8', x: 101, z: 40, w: 22, d: 22, door: 'w' },
  { id: 'dots', name: "Dot's Doughnuts", does: 'Dot bakes the best doughnuts in town.', colour: '#FFC2A1', roof: '#F2729B', x: -101, z: 40, w: 22, d: 22, door: 'e' },
  { id: 'square', name: 'Town Square', does: 'The fountain roundabout. Everyone meets here.', colour: '#FFF8EC', roof: '#7DD3FC', x: 0, z: 0, w: 30, d: 30, door: 'n' },
];

/** The places you can drive into: each has a pad outside, and a card in freeRoam.ts openPlace(). The square is just for driving round. */
export type DriveIn = Exclude<PlaceId, 'square'>;
export const DRIVE_IN: DriveIn[] = ['showroom', 'garage', 'paint', 'cups', 'club', 'launchpad', 'practice', 'police', 'dots'];

/** Town roads: a ring, two avenues crossing at the square, and spurs to the club, pad and lot. */
export const ROADS: { a: [number, number]; b: [number, number]; w: number }[] = [
  { a: [-82, -82], b: [82, -82], w: 14 }, { a: [82, -82], b: [82, 82], w: 14 },
  { a: [82, 82], b: [-82, 82], w: 14 }, { a: [-82, 82], b: [-82, -82], w: 14 },
  { a: [0, -100], b: [0, 100], w: 14 }, { a: [-100, 0], b: [100, 0], w: 14 },
  { a: [0, -82], b: [0, -104], w: 12 }, { a: [82, -38], b: [121, -38], w: 12 }, { a: [-82, -34], b: [-121, -34], w: 12 },
];

/** How far the town reaches: track roads leave from the ring at this radius. */
export const TOWN_RADIUS = 95;
