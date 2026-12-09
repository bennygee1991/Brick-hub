/**
 * A train on the track: an engine and its cars, kept as a "trail" of steps
 * from the back of the train to the front. Every car sits at its own
 * distance behind the front, so trains go round bends and through points
 * properly without any physics engine.
 */
import type { CarSpec, TrainSpec } from '../data/schema';
import { flip, nextStep, exitOf, pointOn, sOf, type Step, type Track } from './track';

export interface Leg {
  id: number;
  /** Where the front of the train should stop: an edge and a distance from its end 0. */
  target: { edge: number; s: number };
  /** Distance still to go to the target along the route. */
  remaining: number;
}

export interface Train {
  id: number;
  spec: TrainSpec;
  cars: CarSpec[];
  /** Whole length, buffer to buffer. */
  length: number;
  /** Steps from the back of the train to the front. */
  trail: Step[];
  /** How far the front is along the last step. */
  head: number;
  /** Speed in cells a second. */
  v: number;
  notch: number;
  brake: boolean;
  /** False after reversing: the engine is at the back, pushing. */
  engineFront: boolean;
  /** Blocks this train may be in, and the ones it has actually entered. */
  held: number[];
  entered: number[];
  /** A grown-up or child drives it: it asks for the next block itself as it nears a signal. */
  autoSignal: boolean;
  /** The train is stopping itself at a red signal or a buffer. */
  autoStopping: 'signal' | 'buffer' | null;
  leg: Leg | null;
  legCount: number;
  odometer: number;
  /** For the overspeed marker: the edge we last warned about. */
  overspeedEdge: number;
  /** Moved last tick (to spot the moment it comes to rest). */
  moving: boolean;
  /** A route asked for and refused: the blocks it needs and since when (so the signaller can take turns). */
  wanted?: { blocks: number[]; since: number } | null;
  /** The child's own train: the signaller lets it go first. */
  priority?: boolean;
}

export function consistLength(spec: TrainSpec, cars: CarSpec[], gap: number) {
  return spec.length + cars.reduce((a, c) => a + c.length + gap, 0);
}

/** The same edge one step behind, or null at a buffer. */
export function prevStep(t: Track, s: Step): Step | null {
  const back = nextStep(t, flip(s));
  return back ? flip(back) : null;
}

/** Lay a train down with its front at a place, stretching back along the track. */
export function layTrail(t: Track, front: Step, head: number, length: number): Step[] | null {
  const trail = [front];
  let covered = head;
  while (covered < length) {
    const p = prevStep(t, trail[0]);
    if (!p) return null;
    trail.unshift(p);
    covered += t.edges[p.edge].len;
  }
  return trail;
}

const len = (t: Track, s: Step) => t.edges[s.edge].len;

/** Distance from the front of the train back to the start of trail[0]. */
function backToStart(t: Track, tr: Train) {
  let d = tr.head;
  for (let i = 0; i < tr.trail.length - 1; i++) d += len(t, tr.trail[i]);
  return d;
}

/** How far the back of the train is along trail[0]. */
export function tailProgress(t: Track, tr: Train) {
  return backToStart(t, tr) - tr.length;
}

/** Move the front of the train forward. Trailing points spring over to let it through. */
export function advance(t: Track, tr: Train, dist: number) {
  tr.head += dist;
  tr.odometer += dist;
  for (;;) {
    const last = tr.trail[tr.trail.length - 1];
    const l = len(t, last);
    if (tr.head <= l) break;
    const { node, arrive } = exitOf(t, last);
    if (node.points && !(arrive.edge === node.points.toe.edge && arrive.end === node.points.toe.end)) {
      const leg = node.points.legs[1].edge === arrive.edge && node.points.legs[1].end === arrive.end ? 1 : 0;
      node.points.set = leg;
    }
    const n = nextStep(t, last);
    if (!n) { tr.head = l; break; }
    tr.head -= l;
    tr.trail.push(n);
  }
  // Let go of track the back of the train has left.
  while (tr.trail.length > 1 && backToStart(t, tr) - len(t, tr.trail[0]) >= tr.length) tr.trail.shift();
}

/** Turn the train round where it stands: the back becomes the front. */
export function reverseTrain(t: Track, tr: Train) {
  const tail = tailProgress(t, tr);
  tr.trail = tr.trail.map(flip).reverse();
  tr.head = len(t, tr.trail[tr.trail.length - 1]) - tail;
  tr.engineFront = !tr.engineFront;
}

/** The place a distance behind the front of the train. */
export function behindFront(t: Track, tr: Train, back: number): { edge: number; s: number } {
  let i = tr.trail.length - 1;
  let p = tr.head - back;
  while (p < 0 && i > 0) { i--; p += len(t, tr.trail[i]); }
  const step = tr.trail[i];
  return { edge: step.edge, s: sOf(t, step, Math.max(0, p)) };
}

export interface Vehicle { kind: 'engine' | 'car'; id: string; x: number; y: number; z: number; heading: number; length: number; colour?: string }

/** Where each engine and car is, front first, for drawing. */
export function vehicles(t: Track, tr: Train, gap: number): Vehicle[] {
  const parts: { kind: 'engine' | 'car'; id: string; length: number; colour?: string }[] = [
    { kind: 'engine', id: tr.spec.id, length: tr.spec.length, colour: tr.spec.colour },
    ...tr.cars.map((c) => ({ kind: 'car' as const, id: c.id, length: c.length })),
  ];
  if (!tr.engineFront) parts.reverse();
  const out: Vehicle[] = [];
  let back = 0;
  for (const p of parts) {
    const a = behindFront(t, tr, back);
    const b = behindFront(t, tr, back + p.length);
    const pa = pointOn(t, a.edge, a.s), pb = pointOn(t, b.edge, b.s);
    out.push({ ...p, x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, z: (pa.z + pb.z) / 2, heading: Math.atan2(pa.y - pb.y, pa.x - pb.x) });
    back += p.length + gap;
  }
  return out;
}
