/**
 * A simple driver bot. It picks a platform, asks the signaller for a route,
 * then drives with the lever and brake like a child would: obeys the speed
 * signs and stops near the star (how near depends on the profile). The tests
 * and Night Shift use it to check that every job can be finished.
 */
import type { Profile } from '../data/schema';
import { rng, type Rng } from '../core/rng';
import type { Platform, Sim } from '../core/sim';
import { aim, apply } from '../core/control';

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
        if (this.unjam()) { this.state = 'dwell'; this.timer = this.dwellTicks(); return; }
        this.state = 'dwell';
        this.timer = Math.round(this.sim.physics.tickHz * (1 + this.r.next() * 2));
      }
      return;
    }
    // Driving.
    const leg = tr.leg!;
    const c = aim(this.sim, tr, leg.remaining + this.aimOffset);
    apply(this.sim, this.train, c);
    if (c.stopped) this.arrive(leg.remaining);
  }

  /**
   * Stuck in another train's way for a while (it waits for blocks this bot
   * holds, and this bot can't get out): the yard crane lifts it to a free
   * platform out of the way. Only bots are ever lifted.
   */
  private unjam(): boolean {
    const sim = this.sim, me = sim.trains[this.train];
    const hz = sim.physics.tickHz;
    const blocked = sim.trains.find((o) => o !== me && o.wanted && sim.tick - o.wanted.since > hz * 6
      && o.wanted.blocks.some((k) => sim.blocks.holder[k] === me.id));
    if (!blocked || this.waited < 2) return false;
    const avoid = new Set(blocked.wanted!.blocks);
    for (const p of this.opts.platforms ?? sim.world.platforms) {
      if (avoid.has(sim.t.edges[p.edge].block)) continue;
      for (const dir of [1, -1] as const) {
        if (!sim.canLift(this.train, p.stop, p.number, dir, avoid)) continue;
        sim.input({ train: this.train, kind: 'lift', stop: p.stop, platform: p.number, dir });
        this.at = p;
        this.waited = 0;
        return true;
      }
    }
    return false;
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
