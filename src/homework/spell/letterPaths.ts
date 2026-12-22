/**
 * How each letter is written: strokes in order, each a line of points in a box 100 wide and 140 tall. Plain
 * print letters: tall letters start at 10, small ones at 50, they sit on 100, and tails go down to 135.
 */
export type Pt = [number, number];
const TAU = Math.PI / 180;
/** Part of a circle or oval, from one angle to another (0 is right, 90 is down). Smaller to = the way "a" goes. */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Pt[] => {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 9));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * TAU; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
};
const round = (from = -40, to = -360) => arc(50, 75, 25, 25, from, to);
const S = (...parts: (Pt | Pt[])[]): Pt[] => parts.flatMap((p) => (Array.isArray(p[0]) ? (p as Pt[]) : [p as Pt]));
const dot = (x: number): Pt[] => [[x, 27], [x, 30]];

const SHAPES: Record<string, Pt[][]> = {
  a: [S(round(), [75, 50], [75, 100])],
  b: [S([28, 10], [28, 100], [28, 75], arc(53, 75, 25, 25, 180, 540))],
  c: [round(-40, -320)],
  d: [S(round(), [75, 10], [75, 100])],
  e: [S([25, 75], [75, 75], round(0, -315))],
  f: [S(arc(56, 28, 17, 17, -30, -180), [39, 100]), [[24, 52], [62, 52]]],
  g: [S(round(), [75, 50], [75, 113], arc(51, 113, 24, 21, 0, 150))],
  h: [S([28, 10], [28, 100], [28, 73], arc(50, 73, 22, 22, 180, 360), [72, 100])],
  i: [[[50, 50], [50, 100]], dot(50)],
  j: [S([58, 50], [58, 116], arc(39, 116, 19, 18, 0, 130)), dot(58)],
  k: [[[30, 10], [30, 100]], [[68, 50], [31, 78], [70, 100]]],
  l: [[[50, 10], [50, 100]]],
  m: [S([16, 50], [16, 100], [16, 67], arc(33, 67, 17, 17, 180, 360), [50, 100], [50, 67], arc(67, 67, 17, 17, 180, 360), [84, 100])],
  n: [S([28, 50], [28, 100], [28, 73], arc(50, 73, 22, 22, 180, 360), [72, 100])],
  o: [round(-60, -420)],
  p: [S([28, 50], [28, 135], [28, 75], arc(53, 75, 25, 25, 180, 540))],
  q: [S(round(), [75, 50], [75, 135])],
  r: [S([36, 50], [36, 100], [36, 74], arc(58, 74, 22, 22, 180, 305))],
  s: [S(arc(50, 62, 20, 12, -25, -270), arc(50, 87, 22, 13, -90, 155))],
  t: [S([46, 22], [46, 86], arc(60, 86, 14, 14, 180, 60)), [[27, 50], [67, 50]]],
  u: [S([28, 50], [28, 78], arc(50, 78, 22, 22, 180, 0), [72, 50], [72, 100])],
  v: [[[26, 50], [50, 100], [74, 50]]],
  w: [[[14, 50], [32, 100], [50, 54], [68, 100], [86, 50]]],
  x: [[[28, 50], [72, 100]], [[72, 50], [28, 100]]],
  y: [[[27, 50], [52, 98]], [[77, 50], [37, 135]]],
  z: [[[28, 50], [72, 50], [28, 100], [72, 100]]],
};

/** Points every 3 or so along a line, so how far a finger has got can be counted. */
export function samples(line: Pt[], step = 3): Pt[] {
  const out: Pt[] = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1], [x1, y1] = line[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
}
export interface LetterPath { start: Pt; strokes: Pt[][] }
export const LETTER_PATHS: Record<string, LetterPath> = Object.fromEntries(Object.entries(SHAPES).map(([k, strokes]) => [k, { start: strokes[0][0], strokes }]));

/** One stroke being followed: how far along it the ink has got. */
export class Tracer {
  at = 0;
  private from: Pt | null = null;
  readonly pts: Pt[];
  constructor(line: Pt[], private tol: number) { this.pts = samples(line); }
  /** Down near where the ink stops (or the start). False if it is somewhere else. */
  down(p: Pt): boolean { const q = this.pts[this.at]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > this.tol * 1.6) return false; this.from = p; this.step(p); return true; }
  move(p: Pt): void {
    if (!this.from) return;
    // A quick finger skips a long way between two readings, so walk along between them
    const [x0, y0] = this.from, n = Math.max(1, Math.ceil(Math.hypot(p[0] - x0, p[1] - y0) / 3));
    for (let i = 1; i <= n; i++) this.step([x0 + ((p[0] - x0) * i) / n, y0 + ((p[1] - y0) * i) / n]);
    this.from = p;
  }
  up(): void { this.from = null; }
  /** The ink goes on only from where it is: off the path it waits, and backwards does nothing. */
  private step(p: Pt): void {
    for (let j = Math.min(this.pts.length - 1, this.at + 5); j > this.at; j--) if (Math.hypot(this.pts[j][0] - p[0], this.pts[j][1] - p[1]) <= this.tol) { this.at = this.nearer(j, p); return; }
  }
  /** Not ahead of the finger: stop at the nearest point on the way. */
  private nearer(j: number, p: Pt): number {
    let best = this.at, d = Infinity;
    for (let k = this.at; k <= j; k++) { const e = Math.hypot(this.pts[k][0] - p[0], this.pts[k][1] - p[1]); if (e < d) { d = e; best = k; } }
    return best;
  }
  get part(): number { return this.pts.length < 2 ? 1 : this.at / (this.pts.length - 1); }
}
