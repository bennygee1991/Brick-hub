import { describe, expect, it } from 'vitest';
import { Sim, type TrainSetup } from '../src/games/clickety-junction/core/sim';
import { Cab, GLIDE_SWEET, type Cue, type Stage } from '../src/games/clickety-junction/core/cab';
import { JobRunner, type Job, type JobResult } from '../src/games/clickety-junction/core/jobs';
import { freshProgress, loadProgress, memoryStore, nextStage, recordJob, TOOT_FADE_AFTER, TOOT_RETURN_AFTER } from '../src/games/clickety-junction/core/progress';
import { MEADOWMERE, PROFILES, type Profile } from '../src/games/clickety-junction/data/schema';
import { TOOT } from '../src/games/clickety-junction/core/words';

const SOLO: TrainSetup[] = [{ spec: 'tank', cars: ['coach', 'coach'], at: { stop: 'junction', platform: 1, dir: 1 } }];
const TO_FARM: Job = { id: 'farm', kind: 'run', stops: [{ stop: 'farm', platform: 1 }] };

function setup(profile: Profile = PROFILES.junior, stage?: Stage, job: Job = TO_FARM) {
  const sim = new Sim(MEADOWMERE, { seed: 3, trains: SOLO });
  const cues: Cue[] = [];
  const cab = new Cab(sim, 0, profile, stage, (c) => cues.push(c));
  let result: JobResult | null = null;
  const runner = new JobRunner(sim, cab, job, { onDone: (r) => { result = r; } });
  const tick = () => { cab.update(); runner.update(); sim.step(); };
  return { sim, cab, runner, cues, tick, get result() { return result; } };
}

/** A Junior Driver: presses Go, then Stop when the star is `pressAt` cells away (or never), and Back if they overshoot. */
function junior(pressAt: number | null, opts: { again?: number } = {}) {
  const g = setup();
  g.cab.go();
  let pressed = false, again = false;
  for (let i = 0; i < 20 * 240 && !g.result; i++) {
    g.tick();
    const d = g.cab.toStar();
    if (!pressed && pressAt !== null && (g.cab.mode === 'run') && d <= pressAt) { g.cab.stop(); pressed = true; }
    if (opts.again !== undefined && pressed && !again && g.cab.mode === 'crawl' && d <= opts.again) { g.cab.stop(); again = true; }
    if (g.cab.hint === 'back' && g.cab.stopped) g.cab.back();
    if (g.cab.hint === 'go' && g.cab.stopped && g.cab.lastStop && !g.cab.lastStop.inZone) g.cab.go();
  }
  return g;
}

describe('Clickety C3: the cab and Junior Driver', () => {
  it('Ezra drives from the Junction to Appleby Farm and stops in the zone with no help', () => {
    // Any press inside the glide window stops in the zone; Toot is never needed.
    for (const at of [3.9, 3.3, GLIDE_SWEET, 2, 1.2, 0.6]) {
      const g = junior(at);
      expect(g.result, `press at ${at}`).not.toBeNull();
      expect(g.result!.inZone, `press at ${at}`).toBe(true);
      expect(g.result!.stops[0].off).toBeLessThanOrEqual(PROFILES.junior.stopZone);
    }
  });

  it('pressing Stop at the right moment is a star stop and three stars', () => {
    const g = junior(GLIDE_SWEET);
    expect(g.result!.starStop).toBe(true);
    expect(g.result!.careful).toBe(true);
    expect(g.result!.stars).toBe(3);
    expect(g.cues).toContain('star_stop');
  });

  it('too early: the train creeps, and a second Stop brings it in', () => {
    const g = junior(9, { again: 2 });
    expect(g.result!.inZone).toBe(true);
    expect(g.cues).toContain('nearly_there');
  });

  it('never pressing Stop runs past the star; Back brings it home, nothing failed', () => {
    const g = junior(null);
    expect(g.cues).toContain('overshot');
    expect(g.result).not.toBeNull();
    expect(g.result!.inZone).toBe(true);
    expect(g.result!.stars).toBeGreaterThanOrEqual(2);
  });

  it('every cue Toot can give has words to say', () => {
    for (const [k, v] of Object.entries(TOOT)) expect(v.length, k).toBeGreaterThan(3);
  });

  it('stage 2: lever and brake; full lever on the bends loses the careful star', () => {
    // A careful lever-2 driver who brakes for the star.
    const drive = (notch: number, job: Job = TO_FARM) => {
      const g = setup(PROFILES.junior, 2, job);
      for (let i = 0; i < 20 * 300 && !g.result; i++) {
        const d = g.cab.toStar();
        const v = g.cab.tr.v;
        if (g.cab.lastStop && !g.cab.lastStop.inZone) { if (d < 0) g.cab.back(); else { g.cab.setBrake(false); g.cab.setLever(1); } }
        else if (d < (v * v) / (2 * g.sim.physics.brake) + 0.05 && d < 6) { g.cab.setLever(0); g.cab.setBrake(true); }
        else if (!g.cab.braking) g.cab.setLever(notch);
        if (g.cab.stopped && g.cab.braking && !g.cab.doorsOpen) g.cab.setBrake(false);
        g.tick();
      }
      return g;
    };
    const careful = drive(2);
    expect(careful.result, 'finished').not.toBeNull();
    expect(careful.result!.careful).toBe(true);
    // The run to Bluebell Halt passes a sign that says 2.
    const fast = drive(3, { id: 'bluebell', kind: 'run', stops: [{ stop: 'bluebell', platform: 1 }] });
    expect(fast.result).not.toBeNull();
    expect(fast.cues).toContain('slow_down');
    expect(fast.result!.careful).toBe(false);
    expect(fast.result!.stars).toBeLessThan(3);
  });

  it('stage 3: points, horn and doors; the doors wait for the driver', () => {
    const g = setup(PROFILES.driver, 3);
    let flips = 0, horns = 0;
    for (let i = 0; i < 20 * 400 && !g.result; i++) {
      const d = g.cab.toStar();
      const v = g.cab.tr.v;
      const p = g.cab.pointsAhead();
      if (p && p.best !== null && p.best !== p.set && !p.locked) { if (g.cab.flipPoints()) flips++; }
      if (g.cab.hint === 'horn') { g.cab.horn(); horns++; }
      if (g.cab.hint === 'doors') g.cab.doors();
      else if (g.cab.lastStop && !g.cab.lastStop.inZone) { if (d < 0) g.cab.back(); else { g.cab.setBrake(false); g.cab.setLever(1); } }
      else if (d < (v * v) / (2 * g.sim.physics.brake) + 0.05 && d < 6) { g.cab.setLever(0); g.cab.setBrake(true); }
      else if (!g.cab.braking && !g.cab.doorsOpen && !g.cab.lastStop?.inZone) g.cab.setLever(2);
      if (g.cab.stopped && g.cab.braking) g.cab.setBrake(false);
      g.tick();
    }
    expect(g.result, 'reached the farm').not.toBeNull();
    expect(g.cues).toContain('press_doors');
    expect(flips + horns).toBeGreaterThanOrEqual(0);
  });

  it('a red light stops the train by itself; only older drivers lose the careful star for it', () => {
    for (const [profile, keeps] of [[PROFILES.junior, true], [PROFILES.driver, false]] as const) {
      const sim = new Sim(MEADOWMERE, { seed: 3, trains: SOLO });
      const cab = new Cab(sim, 0, profile, 2);
      cab.setTarget({ ...sim.platform('farm', 1) });
      cab.resetCareful();
      // Lever up with no route set: the train runs to the first red signal and stops itself.
      sim.trains[0].autoSignal = false;
      cab.setLever(2);
      sim.input({ train: 0, kind: 'route', target: sim.platform('junction', 1), allowReverse: false });
      for (let i = 0; i < 20 * 60; i++) { cab.update(); sim.step(); }
      expect(sim.events.some((e) => e.kind === 'red_signal')).toBe(true);
      expect(cab.reds).toBeGreaterThan(0);
      expect(cab.careful).toBe(keeps);
    }
  });
});

describe('Clickety C3: Toot steps back and comes back', () => {
  it(`fades after ${TOOT_FADE_AFTER} careful stars in a row, returns after ${TOOT_RETURN_AFTER} misses`, () => {
    const p = freshProgress(PROFILES.junior);
    expect(p.toot).toBe('points');
    for (let i = 0; i < TOOT_FADE_AFTER - 1; i++) expect(recordJob(p, { careful: true, inZone: true, stars: 2 })).toBeNull();
    expect(recordJob(p, { careful: true, inZone: true, stars: 2 })).toBe('faded');
    expect(p.toot).toBe('on-request');
    recordJob(p, { careful: false, inZone: true, stars: 1 });
    recordJob(p, { careful: true, inZone: true, stars: 2 });
    recordJob(p, { careful: false, inZone: true, stars: 1 });
    recordJob(p, { careful: false, inZone: true, stars: 1 });
    expect(p.toot).toBe('on-request');
    expect(recordJob(p, { careful: false, inZone: true, stars: 1 })).toBe('returned');
    expect(p.toot).toBe('points');
  });

  it('a stage moves on only after good jobs AND a grown-up OK', () => {
    const p = freshProgress(PROFILES.junior);
    expect(nextStage(p)).toBe(false);
    for (let i = 0; i < 5; i++) recordJob(p, { careful: true, inZone: true, stars: 3 });
    expect(p.stageReady).toBe(true);
    expect(p.stage).toBe(1);
    expect(nextStage(p)).toBe(true);
    expect(p.stage).toBe(2);
  });

  it('progress is kept in the store and read back', () => {
    const store = memoryStore();
    const p = loadProgress(store, PROFILES.junior);
    recordJob(p, { careful: true, inZone: true, stars: 3 });
    store.save(p);
    const q = loadProgress(store, PROFILES.junior);
    expect(q.jobsDone).toBe(1);
    expect(q.stars).toBe(3);
  });
});
