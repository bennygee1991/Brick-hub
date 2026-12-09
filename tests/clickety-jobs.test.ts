import { describe, expect, it } from 'vitest';
import { Sim } from '../src/games/clickety-junction/core/sim';
import { Cab, GLIDE_SWEET } from '../src/games/clickety-junction/core/cab';
import { JobRunner, type Job, type JobResult } from '../src/games/clickety-junction/core/jobs';
import { ECONOMY, capacity, fare, frames, goals, nextJob, pay, settle, wagonsFor } from '../src/games/clickety-junction/core/economy';
import { freshProgress } from '../src/games/clickety-junction/core/progress';
import { reachability } from '../src/games/clickety-junction/core/reach';
import { BotDriver } from '../src/games/clickety-junction/bot/driver';
import { CARS, MEADOWMERE, PROFILES } from '../src/games/clickety-junction/data/schema';
import { checkScenery } from '../src/games/clickety-junction/validate/layout';

const CONSIST = ['coach', 'open', 'open'];

/** Ezra plays N jobs in a row: Go, then Stop at the right moment; the goods bot runs too. */
function playJobs(count: number, seed = 1) {
  const sim = new Sim(MEADOWMERE, { seed: 3, trains: [
    { spec: 'tank', cars: CONSIST, at: { stop: 'junction', platform: 1, dir: 1 }, priority: true },
    { spec: 'shunter', cars: ['open', 'open', 'guard'], at: { stop: 'village', platform: 1, dir: 1 } },
  ] });
  const canGo = reachability(MEADOWMERE, 'tank', CONSIST);
  const bot = new BotDriver(sim, 1, PROFILES.junior, 32, { platforms: sim.world.platforms.filter((p) => p.stop !== 'junction') });
  const prog = freshProgress(PROFILES.junior);
  const cab = new Cab(sim, 0, PROFILES.junior, 1);
  const cap = capacity(sim.trains[0].cars);
  let here = { stop: 'junction', platform: 1 };
  const out: { job: Job; r: JobResult; paid: ReturnType<typeof settle>; coppersBefore: number; waited: number }[] = [];
  for (let n = 0; n < count; n++) {
    const job = nextJob(MEADOWMERE, prog, here, cap, n, seed, canGo);
    let res: JobResult | null = null;
    const runner = new JobRunner(sim, cab, job, { onDone: (r) => { res = r; } });
    let pressed = false, waited = 0;
    for (let t = 0; t < 20 * 600 && !res; t++) {
      if (cab.mode === 'idle' && cab.stopped && !cab.doorsOpen && runner.phase === 'drive' && cab.hint === 'go') { cab.go(); pressed = false; }
      if (!pressed && cab.mode === 'run' && cab.toStar() <= GLIDE_SWEET) { cab.stop(); pressed = true; }
      if (cab.hint === 'back' && cab.stopped) cab.back();
      cab.update(); runner.update(); bot.update(); sim.step();
      if (cab.waiting) waited++;
      expect(sim.checkSafety()).toBeNull();
    }
    if (!res) throw new Error(`job ${n} (${job.id}) never finished`);
    const before = prog.coppers;
    const paid = settle(prog, res);
    out.push({ job, r: res, paid, coppersBefore: before, waited: waited / 20 });
    here = job.stops[job.stops.length - 1];
  }
  return { out, prog, sim };
}

describe('Clickety C4: jobs and Coppers', () => {
  it('10 jobs in a row each pay the right Coppers and the first village goal builds its cottages', () => {
    const { out, prog } = playJobs(10);
    let total = 0;
    for (const { job, r, paid, coppersBefore } of out) {
      const want = pay(job, r.stars);
      expect(paid.total).toBe(want.total);
      expect(paid.total).toBe(fare(job) + (r.stars - 1) * ECONOMY.starBonus);
      expect(paid.total).toBeGreaterThanOrEqual(6);
      expect(paid.total).toBeLessThanOrEqual(15);
      expect(prog.coppers - coppersBefore).toBeGreaterThanOrEqual(0);
      total += paid.total;
    }
    expect(prog.coppers).toBe(total);
    expect(prog.built).toContain('cottages');
    expect(goals(prog).find((g) => g.id === 'cottages')!.built).toBe(true);
  });

  it('nobody waits at a red light for long: the signaller lets the child go first', () => {
    const { out } = playJobs(10);
    for (const o of out) expect(o.waited, o.job.id).toBeLessThan(45);
  });

  it('pay is always 6 to 15 Coppers, shown as fare + bonus = total', () => {
    const cap = capacity(CONSIST.map((id) => CARS.find((c) => c.id === id)!));
    const prog = freshProgress(PROFILES.junior);
    const canGo = reachability(MEADOWMERE, 'tank', CONSIST);
    for (let n = 0; n < 200; n++) {
      const job = nextJob(MEADOWMERE, prog, { stop: 'junction', platform: 1 }, cap, n, 9, canGo);
      for (const stars of [1, 2, 3]) {
        const p = pay(job, stars);
        expect(p.fare + p.bonus).toBe(p.total);
        expect(p.total).toBeGreaterThanOrEqual(6);
        expect(p.total).toBeLessThanOrEqual(15);
      }
      expect(job.count).toBeGreaterThan(0);
      if (job.kind === 'passengers') expect(job.count).toBeLessThanOrEqual(cap.seats);
      else expect(job.count).toBeLessThanOrEqual(cap.loads);
      // Every trip in a job can be routed.
      expect(canGo({ stop: 'junction', platform: 1 }, job.stops[0])).toBe(true);
      for (let i = 1; i < job.stops.length; i++) expect(canGo(job.stops[i - 1], job.stops[i])).toBe(true);
    }
  });

  it('ten frames and five frames: 8 loads is 2 wagons; 12 riders is a full ten and 2', () => {
    expect(wagonsFor(8)).toBe(2);
    expect(wagonsFor(5)).toBe(1);
    expect(frames(8, 5)).toEqual([5, 3]);
    expect(frames(12, 10)).toEqual([10, 2]);
    const cap = capacity(CONSIST.map((id) => CARS.find((c) => c.id === id)!));
    expect(cap).toMatchObject({ seats: 10, loads: 10, coaches: 1, wagons: 2 });
  });

  it('goals fill up with deliveries and build once', () => {
    const prog = freshProgress(PROFILES.junior);
    const job: Job = { id: 'b', kind: 'freight', count: 10, cargo: 'bricks', goal: 'cottages', stops: [{ stop: 'bricktown', platform: 1 }, { stop: 'village', platform: 1 }] };
    const r = { job, stars: 3, careful: true, starStop: true, inZone: true, stops: [], seconds: 60 } as JobResult;
    expect(settle(prog, r).built).toEqual([]);
    expect(settle(prog, r).built).toEqual(['cottages']);
    expect(settle(prog, r).built).toEqual([]);
    expect(prog.built).toEqual(['cottages']);
    expect(goals(prog).find((g) => g.id === 'cottages')!.got).toBe(20);
  });

  it('the things goals build have room on the table', () => {
    const goalProps = MEADOWMERE.scenery!.props.filter((p) => p.goal);
    expect(new Set(goalProps.map((p) => p.goal))).toEqual(new Set(ECONOMY.goals.map((g) => g.id)));
    expect(checkScenery(MEADOWMERE)).toEqual([]);
  });

  it('a bot stuck in the child\'s way is lifted clear by the yard crane', () => {
    const { sim } = playJobs(3);
    for (const e of sim.events.filter((x) => x.kind === 'lift')) expect(e.train).toBe(1);
  });
});
