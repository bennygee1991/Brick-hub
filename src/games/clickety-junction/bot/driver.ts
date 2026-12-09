/**
 * A simple driver bot. It picks a platform, asks the signaller for a route,
 * then drives with the lever and brake like a child would: obeys the speed
 * signs and stops near the star (how near depends on the profile). The tests
 * and Night Shift use it to check that every job can be finished.
 */
import type { Profile } from '../data/schema';
import { rng, type Rng } from '../core/rng';
import type { Platform, Sim } from '../core/sim';
import { nextStep } from '../core/track';

export interface BotStats { trips: number; refused: number; starStops: number; zoneStops: number; maxWait: number }

export class BotDriver {
  readonly stats: BotStats = { trips: 0, refused: 0, starStops: 0, zoneStops: 0, maxWait: 0 };
  private state: 'dwell' | 'asking' | 'driving' = 'dwell';
  private timer: number;
  private waited = 0;
  private aim: Platform | null = null;
  private aimOffset = 0;
  private lastLeg = 0;
  private readonly r: Rng;
  private at: Platform | null = null;

  constructor(private sim: Sim, readonly train: number, private profile: Profile, seed: number, private opts: { dwell?: [number, number]; platforms?: Platform[] } = {}) {
    this.r = rng(seed);
    this.timer = this.dwellTicks();
  }

  private dwellTicks() {
    const [a, b] = this.opts.dwell ?? [3, 8];
    return Math.round((a + this.r.next() * (b - a)) * this.sim.physics.tickHz);
  }

  update() {
    const tr = this.sim.trains[this.train];
    if (this.state === 'dwell') {
      if (--this.timer > 0) return;
      const choices = (this.opts.platforms ?? this.sim.world.platforms).filter((p) => p !== this.at);
      this.aim = this.r.pick(choices);
      // A real driver isn't perfect: aim a little off the star.
      this.aimOffset = (this.r.next() * 2 - 1) * this.profile.starZone * 1.6;
      const s = Math.max(0.05, Math.min(this.sim.t.edges[this.aim.edge].len - 0.05, this.aim.s));
      this.sim.input({ train: this.train, kind: 'route', target: { edge: this.aim.edge, s }, allowReverse: true });
      this.state = 'asking';
      return;
    }
    if (this.state === 'asking') {
      if (tr.legCount !== this.lastLeg) {
        this.lastLeg = tr.legCount;
        this.state = 'driving';
        this.stats.maxWait = Math.max(this.stats.maxWait, this.waited);
        this.waited = 0;
      } else {
        // Refused: the way is busy. Wait a moment and try somewhere else.
        this.stats.refused++;
        this.waited++;
        this.state = 'dwell';
        this.timer = Math.round(this.sim.physics.tickHz * (1 + this.r.next() * 2));
      }
      return;
    }
    // Driving.
    const leg = tr.leg!;
    const rem = leg.remaining + this.aimOffset;
    const unit = this.sim.unit;
    const plan = this.sim.physics.brake * 0.8;
    let want = Math.min(tr.spec.speed * unit, Math.sqrt(2 * plan * Math.max(0, rem)));
    // Look ahead for speed signs.
    const t = this.sim.t;
    let step = tr.trail[tr.trail.length - 1];
    // Aim a little under each sign: the brake takes a moment to bite.
    const sign = (lim: number) => lim * unit - 0.06;
    const here = t.edges[step.edge].limit;
    if (here !== undefined) want = Math.min(want, sign(here));
    let ahead = t.edges[step.edge].len - tr.head;
    while (ahead < 8) {
      const n = nextStep(t, step);
      if (!n) break;
      const lim = t.edges[n.edge].limit;
      if (lim !== undefined) want = Math.min(want, Math.sqrt(sign(lim) ** 2 + 2 * plan * ahead));
      step = n;
      ahead += t.edges[n.edge].len;
    }
    if (rem <= 0.01 || (rem < 0.06 && tr.v < 0.05)) {
      this.set(0, true);
      if (tr.v === 0) this.arrive(leg.remaining);
      return;
    }
    if (tr.v > want + 0.01) this.set(0, true);
    else this.set(Math.max(1, Math.ceil(want / unit - 0.15)), false);
  }

  private set(notch: number, brake: boolean) {
    const tr = this.sim.trains[this.train];
    if (tr.notch !== notch) this.sim.input({ train: this.train, kind: 'notch', value: notch });
    if (tr.brake !== brake) this.sim.input({ train: this.train, kind: 'brake', value: brake });
  }

  private arrive(remaining: number) {
    const off = Math.abs(remaining);
    if (off <= this.profile.starZone) this.stats.starStops++;
    if (off <= this.profile.stopZone) this.stats.zoneStops++;
    this.stats.trips++;
    this.at = this.aim;
    this.state = 'dwell';
    this.timer = this.dwellTicks();
  }
}
