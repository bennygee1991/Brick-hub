/**
 * Turbo Town itself: the drivable town in the middle of the world. Roads, the
 * places you visit between races, and the gates out to each circuit.
 * Metres from the town centre; x east, z south.
 */

export type PlaceId = 'showroom' | 'garage' | 'paint' | 'cups' | 'club' | 'launchpad' | 'practice' | 'square';

export interface Place {
  id: PlaceId; name: string; does: string; colour: string; roof: string;
  x: number; z: number; w: number; d: number; /** which way the door faces */ door: 'n' | 's' | 'e' | 'w';
}

export const PLACES: Place[] = [
  { id: 'showroom', name: 'Showroom', does: 'See every car. Buy new ones with your winnings.', colour: '#8E5CF6', roof: '#FFD23F', x: -42, z: -44, w: 56, d: 44, door: 's' },
  { id: 'garage', name: 'Garage', does: 'Upgrade engine, tyres, brakes and boost. Pick your car.', colour: '#3B8BFF', roof: '#F0473D', x: 42, z: -44, w: 56, d: 44, door: 's' },
  { id: 'paint', name: 'Paint & Style', does: 'Paint, stripes, stickers, wheels. Suits and helmets.', colour: '#FF6FAE', roof: '#22C7B8', x: -42, z: 44, w: 56, d: 44, door: 'n' },
  { id: 'cups', name: 'Cups Hall', does: 'Championships and tournaments. Trophies live here.', colour: '#FF8A2A', roof: '#9BE04A', x: 42, z: 44, w: 56, d: 44, door: 'n' },
  { id: 'club', name: 'Race Club', does: 'Race your family: lobbies, ready up, line up together.', colour: '#22C7B8', roof: '#3B8BFF', x: 0, z: -118, w: 46, d: 26, door: 's' },
  { id: 'launchpad', name: 'Launch Pad', does: 'Blast off to the Starlight Ribbon in space.', colour: '#1F2430', roof: '#FFD23F', x: 138, z: -38, w: 34, d: 34, door: 'w' },
  { id: 'practice', name: 'Practice Lot', does: 'Cones and ramps. Time trials and driving lessons.', colour: '#9BE04A', roof: '#FFFFFF', x: -146, z: -34, w: 50, d: 40, door: 'e' },
  { id: 'square', name: 'Town Square', does: 'The fountain roundabout. Everyone meets here.', colour: '#FFF6E2', roof: '#7FD3FF', x: 0, z: 0, w: 30, d: 30, door: 'n' },
];

/** Town roads: a ring, two avenues crossing at the square, and spurs to the club, pad and lot. */
export const ROADS: { a: [number, number]; b: [number, number]; w: number }[] = [
  { a: [-82, -82], b: [82, -82], w: 14 }, { a: [82, -82], b: [82, 82], w: 14 },
  { a: [82, 82], b: [-82, 82], w: 14 }, { a: [-82, 82], b: [-82, -82], w: 14 },
  { a: [0, -100], b: [0, 100], w: 14 }, { a: [-100, 0], b: [100, 0], w: 14 },
  { a: [0, -82], b: [0, -104], w: 12 }, { a: [82, -38], b: [121, -38], w: 12 }, { a: [-82, -34], b: [-121, -34], w: 12 },
];

/** How far the town reaches: track roads leave from the ring at this radius. */
export const TOWN_RADIUS = 95;
