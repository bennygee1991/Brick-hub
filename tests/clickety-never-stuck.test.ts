import { describe, expect, it } from 'vitest';
import { Sim, type TrainSetup } from '../src/games/clickety-junction/core/sim';
import { Cab, type Cue } from '../src/games/clickety-junction/core/cab';
import { JobRunner, type Job, type JobResult } from '../src/games/clickety-junction/core/jobs';
import { legTurn } from '../src/games/clickety-junction/core/track';
import { MEADOWMERE, PROFILES } from '../src/games/clickety-junction/data/schema';

const HOME: TrainSetup[] = [{ spec: 'tank', cars: ['coach', 'open'], at: { stop: 'junction', platform: 1, dir: 1 } }];
const REACH: [string, number][] = [['farm', 1], ['village', 1], ['village', 2], ['mill', 1], ['quarry', 1], ['bluebell', 1], ['bricktown', 1]];

/** A stage-3 driver who presses only what the screen offers; `wrong` sets the first few points the wrong way on purpose. */
function drive(stop: string, platform: number, o: { wrong?: number; dir?: 1 | -1; signaller?: boolean } = {}) {
  const job: Job = { id: 't', kind: 'run', stops: [{ stop, platform }] };
  const sim = new Sim(MEADOWMERE, { seed: 3, trains: [{ ...HOME[0], at: { stop: 'junction', platform: 1, dir: o.dir ?? 1 } }] });
  const cues: Cue[] = [];
  const cab = new Cab(sim, 0, PROFILES.driver, 3, (c) => cues.push(c));
  const log = { result: null as JobResult | null, backs: 0, calls: 0, cues, cab, sim, seconds: 0 };
  const runner = new JobRunner(sim, cab, job, { onDone: (r) => { log.result = r; } });
  let wrong = o.wrong ?? 0;
  const spoilt = new Set<number>();
  for (let i = 0; i < 20 * 600 && !log.result; i++) {
    const d = cab.toStar(), v = cab.tr.v, p = cab.pointsAhead();
    if (p && p.best !== null && !p.locked) {
      const flipTo = wrong > 0 && !spoilt.has(p.node) ? (p.best ? 0 : 1) : p.best;
      if (spoilt.has(p.node) && p.set !== p.best) { /* leave it wrong: that is the mistake */ }
      else if (p.set !== flipTo) cab.flipPoints();
      if (wrong > 0 && !spoilt.has(p.node)) { spoilt.add(p.node); wrong--; }
    }
    if (cab.offRoute) spoilt.clear();
    const braking = cab.hint === 'brake' || (d < (v * v) / (2 * sim.physics.brake) + 0.05 && d < 6);
    if (cab.hint === 'horn') cab.horn();
    if (cab.canCall && o.signaller) { cab.callSignaller(); log.calls++; }
    else if (cab.hint === 'doors') cab.doors();
    else if (cab.stopped && !cab.doorsOpen && (cab.hint === 'back') && !o.signaller) { cab.back(); log.backs++; }
    else if (cab.stopped && cab.hint === 'lever') { cab.setBrake(false); cab.setLever(cab.lastStop ? 1 : 2); }
    else if (braking && !cab.stopped) { cab.setLever(0); cab.setBrake(true); }
    else if (cab.stopped && cab.braking) cab.setBrake(false);
    else if (!cab.braking && !cab.doorsOpen && !cab.stopped && cab.mode === 'lever') cab.setLever(2);
    cab.update(); runner.update(); sim.step();
    log.seconds = i / 20;
  }
  return log;
}

describe('Clickety: never stuck with the full cab', () => {
  for (const [stop, n] of REACH) for (const dir of [1, -1] as const) {
    it(`gets to ${stop} ${n} setting off ${dir > 0 ? 'forwards' : 'facing the other way'}`, () => {
      const g = drive(stop, n, { dir });
      expect(g.result, `backs ${g.backs}, hint ${g.cab.hint}, cues ${g.cues.slice(-6)}`).not.toBeNull();
      expect(g.result!.inZone).toBe(true);
    });
  }

  it('sets the points the wrong way, and Back still brings the train to the farm', () => {
    const g = drive('farm', 1, { wrong: 1 });
    expect(g.result, `hint ${g.cab.hint}, cues ${g.cues.slice(-6)}`).not.toBeNull();
    expect(g.backs).toBeGreaterThan(0);
    expect(g.cues).toContain('wrong_way');
  });

  it('after 8 seconds the signaller can be called, and sets the way without costing a star', () => {
    const g = drive('farm', 1, { wrong: 1, signaller: true });
    expect(g.calls).toBe(1);
    expect(g.cues).toContain('call_signaller');
    expect(g.result, `hint ${g.cab.hint}, cues ${g.cues.slice(-6)}`).not.toBeNull();
    expect(g.result!.careful).toBe(true);
  });
});

describe('Clickety: which way the points go', () => {
  it('says left, straight or right for every set of points on the line', () => {
    const { t } = new Sim(MEADOWMERE, { seed: 1, trains: HOME });
    const kinds = new Set<string>();
    for (const n of t.nodes) if (n.points) {
      const kind = MEADOWMERE.layout.pieces[t.edges[n.points.legs[1].edge].piece].piece;
      kinds.add(kind);
      expect(legTurn(t, n.points, 0)).toBe('straight');
      expect(legTurn(t, n.points, 1)).toBe(kind === 'points_l' ? 'left' : 'right');
    }
    expect([...kinds].sort()).toEqual(['points_l', 'points_r']);
  });
});
