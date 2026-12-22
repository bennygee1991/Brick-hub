/**
 * Where a car is on a circuit: the nearest point on the racing line (searched
 * near the last one, so figure-of-eight crossings never jump to the wrong
 * pass), how far it is from the middle, the ground height, and what it is
 * driving on. Also counts laps from distance travelled round the loop.
 * No Three.js, so it can be tested on its own.
 */
import type { DriveGround } from './kart';
import { RUN, atFraction, curveLength, layoutPoints, sampleCurve, type Layout, type Sample, type TrackDef } from '../world/tracks';

export type Surface = 'road' | 'kerb' | 'runoff' | 'pit';

export interface Spot {
  /** Index of the nearest sample. */
  i: number;
  /** Metres from the centre line; + is to the driver's right (the track normal). */
  lat: number;
  /** Metres round the loop from the start line, 0..total. */
  along: number;
  /** Ground height. */
  h: number;
  /** Uphill slope along the track (rise per metre). */
  slope: number;
  tx: number; tz: number;
  surface: Surface;
}

export class TrackSense implements DriveGround {
  readonly samples: Sample[];
  readonly total: number;
  readonly width: number;
  /** Distance from the centre to the fence. */
  readonly fence: number;
  /** Pit lane: which side (+1 or -1, the sign of lat), from and to (metres round the loop, may wrap). */
  readonly pit: { side: number; from: number; to: number; inner: number; outer: number };
  /** Boost pads: metres round the loop. */
  readonly boosts: number[];

  constructor(readonly def: TrackDef, layout: Layout = 'standard', samples?: Sample[]) {
    this.samples = samples ?? sampleCurve(layoutPoints(def, layout), true, 2);
    this.total = curveLength(this.samples, true);
    this.width = def.width;
    const space = def.theme === 'space';
    this.fence = def.width / 2 + (space ? 0.6 : RUN);
    // Same inside/outside rule as the 3D track (trackModel.ts)
    const sm = this.samples, n = sm.length;
    const cx = sm.reduce((a, p) => a + p.x, 0) / n, cz = sm.reduce((a, p) => a + p.z, 0) / n;
    const s0 = sm[0];
    const inside = Math.sign((cx - s0.x) * -s0.tz + (cz - s0.z) * s0.tx) || 1;
    const side = inside * (def.pitSide === 'out' ? -1 : 1);
    const half = def.pitHalf ?? 60;
    this.pit = { side, from: this.total - half, to: half, inner: def.width / 2 + 1.5, outer: def.width / 2 + 10.5 };
    this.boosts = def.boosts.map((f) => atFraction(this.samples, f, this.total).s);
  }

  /** Nearest sample over the whole loop (for placing a car). */
  nearest(x: number, z: number): number {
    let best = 0, bd = Infinity;
    this.samples.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  }

  /** Where (x, z) is, searching near sample `hint` (or everywhere if hint < 0). */
  locate(x: number, z: number, hint = -1, window = 24): Spot {
    const sm = this.samples, n = sm.length;
    let i = hint;
    if (hint < 0) i = this.nearest(x, z);
    else {
      let bd = Infinity;
      for (let k = -window; k <= window; k++) {
        const j = (((hint + k) % n) + n) % n;
        const d = (sm[j].x - x) ** 2 + (sm[j].z - z) ** 2;
        if (d < bd) { bd = d; i = j; }
      }
    }
    const p = sm[i];
    const dx = x - p.x, dz = z - p.z;
    // Project onto the tangent to land between samples
    const t = dx * p.tx + dz * p.tz;
    const lat = dx * -p.tz + dz * p.tx;
    const q = sm[(i + (t >= 0 ? 1 : -1) + n) % n];
    const segLen = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const f = Math.min(1, Math.abs(t) / segLen);
    const h = p.h + (q.h - p.h) * f;
    const slope = (t >= 0 ? q.h - p.h : p.h - q.h) / segLen;
    const along = (((p.s + t) % this.total) + this.total) % this.total;
    return { i, lat, along, h, slope, tx: p.tx, tz: p.tz, surface: this.surfaceAt(lat, along) };
  }

  surfaceAt(lat: number, along: number): Surface {
    const a = Math.abs(lat), w = this.width / 2;
    if (a <= w) return 'road';
    if (this.inPit(lat, along)) return 'pit';
    if (this.def.theme === 'space') return 'road';
    if (a <= w + 1.2) return 'kerb';
    return 'runoff';
  }

  inPit(lat: number, along: number): boolean {
    const p = this.pit;
    const inRange = p.from > p.to ? along >= p.from || along <= p.to : along >= p.from && along <= p.to;
    const l = lat * p.side;
    return inRange && l >= p.inner && l <= p.outer;
  }

  /** The farthest a car's centre may go from the line before it meets the fence. */
  limit(lat: number, along: number): number {
    // Let cars into the pit lane, which runs just past the fence line
    return Math.sign(lat) === this.pit.side && this.inPit(this.pit.side * this.pit.inner, along) ? Math.max(this.fence, this.pit.outer) : this.fence;
  }

  contact(_x: number, _z: number, r: number, spot: Spot): { nx: number; nz: number; over: number } | null {
    const lim = this.limit(spot.lat, spot.along) - r;
    const a = Math.abs(spot.lat);
    if (a <= lim) return null;
    const sgn = Math.sign(spot.lat);
    // Back towards the centre line: minus the track normal (-tz, tx) on this side
    return { nx: spot.tz * sgn, nz: -spot.tx * sgn, over: a - lim };
  }

  cushion(spot: Spot): { nx: number; nz: number; over: number } | null {
    if (spot.surface !== 'runoff') return null;
    const sgn = Math.sign(spot.lat);
    return { nx: spot.tz * sgn, nz: -spot.tx * sgn, over: Math.abs(spot.lat) - this.width / 2 };
  }

  boostHere(spot: Spot): boolean {
    if (Math.abs(spot.lat) >= this.width * 0.25 + 0.6) return false;
    return this.boosts.some((b) => Math.abs(this.delta(b, spot.along)) < 2.8);
  }

  rescueAt(spot: Spot): { x: number; z: number; h: number } {
    const p = this.samples[spot.i];
    return { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz) };
  }

  /** Signed shortest distance from a to b round the loop. */
  delta(a: number, b: number): number {
    let d = b - a;
    if (d > this.total / 2) d -= this.total;
    if (d < -this.total / 2) d += this.total;
    return d;
  }
}

/**
 * Lap counting from distance round the loop. Cars start on the grid just
 * behind the line, so the first crossing starts lap 1. Going backwards takes
 * progress away, so the line can't be crossed twice by reversing over it.
 */
export class LapCounter {
  /** Total metres driven forwards round the loop (can be a little below 0 on the grid). */
  progress: number;
  /** Highest progress reached, so wiggling over the line can't add laps. */
  best: number;
  last: number;
  lapTimes: number[] = [];
  private lapStart = 0;
  constructor(private sense: TrackSense, startAlong: number, public laps: number) {
    this.last = startAlong;
    this.progress = sense.delta(0, startAlong);
    this.best = this.progress;
  }
  /** Laps finished. */
  get done(): number { return Math.max(0, Math.floor(this.best / this.sense.total)); }
  /** The lap being driven, 1-based (0 before the first crossing). */
  get lap(): number { return this.best < 0 ? 0 : this.done + 1; }
  get finished(): boolean { return this.done >= this.laps; }
  /** Returns 'lap' when a lap was just completed, 'start' on the first crossing. */
  update(along: number, time: number): 'lap' | 'start' | null {
    const before = this.best;
    const step = this.sense.delta(this.last, along);
    // A jump further than any car can drive between two frames (a shortcut, or being put
    // back on the track somewhere else) doesn't count: the lap isn't done until it's driven
    this.progress += Math.abs(step) <= LapCounter.MAX_STEP ? step : 0;
    this.last = along;
    if (this.progress <= this.best) return null;
    this.best = this.progress;
    const T = this.sense.total;
    if (before < 0 && this.best >= 0) { this.lapStart = time; return 'start'; }
    if (Math.floor(this.best / T) > Math.floor(before / T) && before >= 0) {
      this.lapTimes.push(time - this.lapStart);
      this.lapStart = time;
      return 'lap';
    }
    return null;
  }
  /** Most a car can move along the track in one update, metres. */
  static MAX_STEP = 12;
  /** Checkpoints per lap: a quarter, half and three-quarters round, then the line. */
  static CHECKPOINTS = 4;
  /** Checkpoints passed in order since the start (counts on into later laps). */
  get checkpoints(): number { return this.best < 0 ? 0 : Math.floor(this.best / (this.sense.total / LapCounter.CHECKPOINTS)); }
  /** Seconds into the current lap. */
  lapTime(time: number): number { return this.best < 0 ? 0 : time - this.lapStart; }
}
