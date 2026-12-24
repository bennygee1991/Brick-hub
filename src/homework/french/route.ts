/**
 * The way to the station: the routes, and which way the walker faces at each
 * junction. No screen here, so the rule that matters ("à gauche" is always the
 * left-hand road on the map) can be tested by itself.
 */
export type Turn = 'gauche' | 'droite' | 'droit';
type P = [number, number];

/** Ezra: three turns, left or right (never three the same way, which would walk in a ring). */
export const YOUNG_ROUTES: Turn[][] = [
  ['gauche', 'droite', 'gauche'], ['droite', 'gauche', 'droite'], ['gauche', 'gauche', 'droite'],
  ['droite', 'droite', 'gauche'], ['gauche', 'droite', 'droite'], ['droite', 'gauche', 'gauche'],
];
/** Ebony-Rose: five, with straight on as well. */
export const OLDER_ROUTES: Turn[][] = [
  ['droit', 'gauche', 'droite', 'droit', 'droite'], ['gauche', 'droit', 'droite', 'droite', 'gauche'], ['droite', 'gauche', 'droit', 'gauche', 'droit'],
  ['droit', 'droite', 'gauche', 'droite', 'droit'], ['gauche', 'droite', 'droit', 'gauche', 'droit'], ['droite', 'droit', 'gauche', 'droit', 'gauche'],
];

/** Quarter turns clockwise for each direction. */
const QUARTER: Record<Turn, number> = { gauche: -1, droit: 0, droite: 1 };
const AHEAD: P[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** The road ahead for someone facing `heading` (in quarter turns clockwise from up; may go past 4 so the map never spins the long way round). */
export const ahead = (heading: number): P => AHEAD[((heading % 4) + 4) % 4];
export const turned = (heading: number, t: Turn) => heading + QUARTER[t];

export interface Walk {
  /** Every point on the walk: the start, each junction, then the station. */
  pts: P[];
  /** Facing when standing at junction k, before that turn. */
  heading: number[];
}
export function walkOf(route: Turn[]): Walk {
  const pts: P[] = [[0, 0], [0, -1]];
  const heading = [0];
  for (const t of route) {
    const now = turned(heading[heading.length - 1], t);
    const [dx, dz] = ahead(now), [x, y] = pts[pts.length - 1];
    pts.push([x + dx, y + dz]);
    heading.push(now);
  }
  return { pts, heading };
}

/** Where a map point is on the screen once the map has been turned so `heading` is up. */
export function onScreen([x, y]: P, from: P, heading: number): P {
  const a = -heading * Math.PI / 2, dx = x - from[0], dy = y - from[1];
  return [Math.round(dx * Math.cos(a) - dy * Math.sin(a)), Math.round(dx * Math.sin(a) + dy * Math.cos(a))];
}
