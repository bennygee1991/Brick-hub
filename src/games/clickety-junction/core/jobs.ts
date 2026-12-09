/**
 * Jobs: a list of stops to drive to, one after another. At each stop the
 * train must come to rest in the stopping zone and open its doors; then the
 * job moves on. The cab does the driving; this keeps the order, and judges
 * the stars at the end:
 *   1. job done (always);
 *   2. careful driver (no speeding; older drivers also no red lights);
 *   3. a star stop at the last platform.
 */
import type { Cab, StopResult } from './cab';
import type { Sim } from './sim';

export interface JobStop { stop: string; platform: number }

export interface Job {
  id: string;
  kind: 'run' | 'passengers' | 'freight';
  /** Where to go, in order: the first is the pick-up, the last the drop-off. */
  stops: JobStop[];
  /** How many passengers or loads. */
  count?: number;
  /** What is carried: people, bricks, flour, stone... */
  cargo?: string;
  /** The village goal this counts toward. */
  goal?: string;
  /** Who the passengers are (rabbits, hedgehogs...). */
  rider?: string;
}

export interface JobResult { job: Job; stars: 1 | 2 | 3; careful: boolean; starStop: boolean; inZone: boolean; stops: StopResult[]; seconds: number }

export type JobPhase = 'drive' | 'doors' | 'done';

/** How long the doors stay open at each stop (seconds), before the train may go on. */
export const DWELL = 2.5;

export class JobRunner {
  phase: JobPhase = 'drive';
  leg = 0;
  result: JobResult | null = null;
  private stops: StopResult[] = [];
  private dwell = 0;
  private startTick: number;

  constructor(private sim: Sim, private cab: Cab, readonly job: Job, private hooks: {
    /** Arrived at a stop with the doors open (load and unload here). */
    onDoors?: (stop: JobStop, leg: number) => void;
    /** Off to the next stop. */
    onLeg?: (stop: JobStop, leg: number) => void;
    onDone?: (r: JobResult) => void;
  } = {}) {
    this.startTick = sim.tick;
    cab.resetCareful();
    this.aimAt(0);
  }

  get current(): JobStop { return this.job.stops[Math.min(this.leg, this.job.stops.length - 1)]; }

  private aimAt(i: number) {
    this.leg = i;
    const s = this.job.stops[i];
    const p = this.sim.platform(s.stop, s.platform);
    this.cab.setTarget({ edge: p.edge, s: p.s });
    this.phase = 'drive';
    this.hooks.onLeg?.(s, i);
    // Already standing at this platform (a pick-up where the train is): open up straight away.
    if (this.cab.stopped && this.cab.inZone()) this.cab.settle();
  }

  /** Call every tick after the cab's update. */
  update() {
    if (this.phase === 'drive' && this.cab.doorsOpen) {
      this.stops.push(this.cab.lastStop ?? { off: 0, inZone: true, star: false });
      this.phase = 'doors';
      this.dwell = DWELL * this.sim.physics.tickHz;
      this.hooks.onDoors?.(this.current, this.leg);
      return;
    }
    if (this.phase === 'doors' && --this.dwell <= 0) {
      this.cab.closeDoors();
      if (this.leg + 1 < this.job.stops.length) this.aimAt(this.leg + 1);
      else this.finish();
    }
  }

  /** Hold the doors open longer (while passengers or crates are still moving). */
  hold(seconds: number) { this.dwell = Math.max(this.dwell, seconds * this.sim.physics.tickHz); }

  private finish() {
    const last = this.stops[this.stops.length - 1];
    const careful = this.cab.careful;
    const starStop = !!last?.star;
    const stars = (1 + (careful ? 1 : 0) + (starStop ? 1 : 0)) as 1 | 2 | 3;
    this.result = {
      job: this.job, stars, careful, starStop, inZone: !!last?.inZone, stops: this.stops,
      seconds: ((this.sim.tick) - this.startTick) / this.sim.physics.tickHz,
    };
    this.phase = 'done';
    this.cab.setTarget(null);
    this.cab.hint = null;
    this.hooks.onDone?.(this.result);
  }
}
