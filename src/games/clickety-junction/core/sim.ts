/**
 * The railway on a fixed tick (20 a second). Pure and deterministic: the
 * same seed and the same inputs always play the same, so the same code can
 * run in the browser for solo play and on the home server for together play.
 * Drawing code only reads this state.
 */
import { PHYSICS, carSpec, trainSpec, type CarSpec, type Physics, type Region, type TrainSpec } from '../data/schema';
import { rng, type Rng } from './rng';
import { findRoute } from './route';
import { authority, blocksUnder, canSwitch, newBlocks, releaseAhead, releaseBehind, reserve, type Blocks } from './signals';
import { buildTrack, sOf, type Track } from './track';
import { advance, consistLength, layTrail, reverseTrain, type Train } from './train';

export interface Platform { stop: string; number: number; piece: number; edge: number; s: number }

export interface World {
  region: Region;
  track: Track;
  platforms: Platform[];
}

export function buildWorld(region: Region): World {
  const track = buildTrack(region.layout.pieces, region.layout.signals);
  region.layout.limits.forEach((z) => z.pieces.forEach((p) => {
    for (const e of track.pieceEdges[p] ?? []) track.edges[e].limit = Math.min(track.edges[e].limit ?? 99, z.limit);
  }));
  const platforms: Platform[] = [];
  for (const st of region.stops.stops) {
    for (const p of st.platforms) {
      const edge = track.pieceEdges[p.piece]?.[0];
      if (edge === undefined) continue;
      platforms.push({ stop: st.id, number: p.number, piece: p.piece, edge, s: track.edges[edge].len / 2 });
    }
  }
  return { region, track, platforms };
}

export type Input =
  | { train: number; kind: 'notch'; value: number }
  | { train: number; kind: 'brake'; value: boolean }
  | { train: number; kind: 'reverse' }
  | { train: number; kind: 'horn' }
  | { train: number; kind: 'points'; node: number; set: 0 | 1 }
  | { train: number; kind: 'route'; target: { edge: number; s: number }; allowReverse: boolean }
  /** The yard crane lifts a standing train to another platform (bots only, to clear a jam). */
  | { train: number; kind: 'lift'; stop: string; platform: number; dir: 1 | -1 };

export type SimEvent =
  | { tick: number; train: number; kind: 'route'; granted: boolean; leg?: number }
  | { tick: number; train: number; kind: 'red_signal'; node: number }
  | { tick: number; train: number; kind: 'buffer' }
  | { tick: number; train: number; kind: 'overspeed'; edge: number; limit: number; speed: number }
  | { tick: number; train: number; kind: 'stopped'; edge: number; s: number }
  | { tick: number; train: number; kind: 'points'; node: number; ok: boolean }
  | { tick: number; train: number; kind: 'horn' }
  | { tick: number; train: number; kind: 'lift'; ok: boolean };

export interface TrainSetup {
  spec: string | TrainSpec;
  cars: (string | CarSpec)[];
  /** Front of the train at a platform's star, facing along the track (+1) or back (-1). */
  at: { stop: string; platform: number; dir: 1 | -1 };
  autoSignal?: boolean;
  /** The child's own train: the signaller serves it first. */
  priority?: boolean;
}

export class Sim {
  readonly world: World;
  readonly physics: Physics;
  readonly rng: Rng;
  readonly blocks: Blocks;
  readonly trains: Train[] = [];
  tick = 0;
  /** Every input applied, by tick: replaying it gives the same run. */
  readonly log: { tick: number; input: Input }[] = [];
  events: SimEvent[] = [];
  private pending: Input[] = [];

  /** Each sim builds its own copy of the track, because it changes the points. */
  constructor(region: Region, opts: { seed: number; trains: TrainSetup[]; physics?: Physics }) {
    this.world = buildWorld(region);
    this.physics = opts.physics ?? PHYSICS;
    this.rng = rng(opts.seed);
    this.blocks = newBlocks(this.world.track);
    opts.trains.forEach((s) => this.addTrain(s));
  }

  get dt() { return 1 / this.physics.tickHz; }
  get unit() { return this.physics.cellsPerSecondPerNumber; }
  get t() { return this.world.track; }

  platform(stop: string, number: number) {
    const p = this.world.platforms.find((x) => x.stop === stop && x.number === number);
    if (!p) throw new Error(`no platform ${number} at ${stop}`);
    return p;
  }

  addTrain(s: TrainSetup): Train {
    const spec = typeof s.spec === 'string' ? trainSpec(s.spec) : s.spec;
    const cars = s.cars.map((c) => (typeof c === 'string' ? carSpec(c) : c));
    const p = this.platform(s.at.stop, s.at.platform);
    const front = { edge: p.edge, dir: s.at.dir };
    const length = consistLength(spec, cars, this.physics.carGap);
    const head = s.at.dir > 0 ? p.s : this.t.edges[p.edge].len - p.s;
    const trail = layTrail(this.t, front, head, length);
    if (!trail) throw new Error(`no room for the train at ${s.at.stop}`);
    const tr: Train = {
      id: this.trains.length, spec, cars, length, trail, head, v: 0, notch: 0, brake: false, engineFront: true,
      held: [], entered: [], autoSignal: !!s.autoSignal, priority: !!s.priority, autoStopping: null, leg: null, legCount: 0, odometer: 0, overspeedEdge: -1, moving: false,
    };
    if (!reserve(this.blocks, tr, blocksUnder(this.t, tr))) throw new Error(`another train is already at ${s.at.stop}`);
    tr.entered = [...tr.held];
    this.trains.push(tr);
    return tr;
  }

  /** Queue an input for the next tick. */
  input(i: Input) { this.pending.push(i); }

  step() {
    const inputs = this.pending;
    this.pending = [];
    for (const i of inputs) { this.log.push({ tick: this.tick, input: i }); this.apply(i); }
    for (const tr of this.trains) this.move(tr);
    this.tick++;
  }

  private emit(e: SimEvent) {
    this.events.push(e);
    if (this.events.length > 2000) this.events.splice(0, this.events.length - 1000);
  }

  private apply(i: Input) {
    const tr = this.trains[i.train];
    if (!tr) return;
    switch (i.kind) {
      case 'notch': tr.notch = Math.max(0, Math.min(5, Math.round(i.value))); break;
      case 'brake': tr.brake = i.value; break;
      case 'horn': this.emit({ tick: this.tick, train: tr.id, kind: 'horn' }); break;
      case 'reverse':
        if (tr.v === 0) { reverseTrain(this.t, tr); if (tr.leg) tr.leg = null; }
        break;
      case 'points': {
        const ok = canSwitch(this.t, this.blocks, i.node);
        if (ok) this.t.nodes[i.node].points!.set = i.set;
        this.emit({ tick: this.tick, train: tr.id, kind: 'points', node: i.node, ok });
        break;
      }
      case 'route': this.route(tr, i.target, i.allowReverse); break;
      case 'lift': this.emit({ tick: this.tick, train: tr.id, kind: 'lift', ok: this.lift(tr, i.stop, i.platform, i.dir) }); break;
    }
  }

  /** Where a train would stand at a platform, if it fits and the blocks are free. */
  private placeAt(tr: Train, stop: string, platform: number, dir: 1 | -1) {
    const p = this.platform(stop, platform);
    const front = { edge: p.edge, dir };
    const head = dir > 0 ? p.s : this.t.edges[p.edge].len - p.s;
    const trail = layTrail(this.t, front, head, tr.length);
    if (!trail) return null;
    const blocks: number[] = [];
    for (const st of trail) { const b = this.t.edges[st.edge].block; if (!blocks.includes(b)) blocks.push(b); }
    if (blocks.some((k) => this.blocks.holder[k] !== -1 && this.blocks.holder[k] !== tr.id)) return null;
    return { trail, head, blocks };
  }

  /** Could the crane put this train down here now? */
  canLift(train: number, stop: string, platform: number, dir: 1 | -1, avoid?: Set<number>) {
    const tr = this.trains[train];
    const at = tr.v === 0 ? this.placeAt(tr, stop, platform, dir) : null;
    return !!at && !at.blocks.some((k) => avoid?.has(k));
  }

  private lift(tr: Train, stop: string, platform: number, dir: 1 | -1) {
    if (tr.v !== 0) return false;
    const at = this.placeAt(tr, stop, platform, dir);
    if (!at) return false;
    for (const k of tr.held) this.blocks.holder[k] = -1;
    tr.held = [];
    tr.trail = at.trail;
    tr.head = at.head;
    tr.engineFront = true;
    tr.leg = null;
    tr.wanted = null;
    tr.autoStopping = null;
    reserve(this.blocks, tr, at.blocks);
    tr.entered = [...tr.held];
    return true;
  }

  /** Set a whole route at once (points and every block), or nothing. */
  private route(tr: Train, target: { edge: number; s: number }, allowReverse: boolean) {
    // The shortest way, or failing that a way round the blocks other trains hold.
    let r = tr.v === 0 ? findRoute(this.t, tr, target, allowReverse) : null;
    if (r && r.blocks.some((k) => this.blocks.holder[k] !== -1 && this.blocks.holder[k] !== tr.id)) {
      const avoid = new Set(this.blocks.holder.flatMap((h, k) => (h !== -1 && h !== tr.id ? [k] : [])));
      r = findRoute(this.t, tr, target, allowReverse, avoid) ?? r;
    }
    const underTrain = new Set(this.trains.flatMap((x) => x.trail.map((s) => s.edge)));
    const ok = !!r
      && r.blocks.every((k) => this.blocks.holder[k] === -1 || this.blocks.holder[k] === tr.id)
      && r.points.every((p) => {
        const n = this.t.nodes[p.node].points!;
        if (n.set === p.set) return true;
        // Never switch points a train is standing on.
        return ![n.toe.edge, n.legs[0].edge, n.legs[1].edge].some((e) => underTrain.has(e));
      });
    // Take turns: a train that has waited a while goes before a newer request that would block it.
    const since = tr.wanted?.since ?? this.tick;
    const queued = !!r && this.trains.some((o) => o !== tr && o.wanted
      && ((o.priority && !tr.priority) || (this.tick - o.wanted.since > this.physics.tickHz * 3 && o.wanted.since < since))
      && o.wanted.blocks.some((k) => r!.blocks.includes(k))
      // ...unless this train is standing in the waiting one's way and can clear off without taking any more of it.
      && !(o.wanted.blocks.some((k) => this.blocks.holder[k] === tr.id)
        && r!.blocks.every((k) => !o.wanted!.blocks.includes(k) || this.blocks.holder[k] === tr.id)));
    if (!ok || !r || queued) {
      tr.wanted = { blocks: r?.blocks ?? [], since };
      this.emit({ tick: this.tick, train: tr.id, kind: 'route', granted: false });
      return;
    }
    tr.wanted = null;
    releaseAhead(this.t, this.blocks, tr, r.blocks);
    reserve(this.blocks, tr, r.blocks);
    for (const p of r.points) this.t.nodes[p.node].points!.set = p.set;
    if (r.reverse) reverseTrain(this.t, tr);
    tr.legCount++;
    tr.leg = { id: tr.legCount, target, remaining: r.dist };
    this.emit({ tick: this.tick, train: tr.id, kind: 'route', granted: true, leg: tr.leg.id });
  }

  private move(tr: Train) {
    const ph = this.physics;
    const dt = this.dt;
    // Drivers ask for the next block as they come up to a signal.
    let auth = authority(this.t, tr, ph.lookahead);
    if (tr.autoSignal && auth.until === 'signal' && auth.nextBlock !== undefined) {
      const need = (tr.v * tr.v) / (2 * ph.brake) + 3;
      if (auth.dist < need && this.blocks.holder[auth.nextBlock] === -1) {
        reserve(this.blocks, tr, [auth.nextBlock]);
        auth = authority(this.t, tr, ph.lookahead);
      }
    }
    // Throttle and brakes.
    const top = Math.min(tr.notch, tr.spec.speed) * this.unit;
    const load = tr.cars.reduce((a, c) => a + c.weight, 0);
    const accel = ph.accel * Math.min(1, (tr.spec.pull * 2) / Math.max(1, load + 1));
    if (tr.brake) tr.v = Math.max(0, tr.v - ph.brake * dt);
    else if (tr.v < top) tr.v = Math.min(top, tr.v + accel * dt);
    else tr.v = Math.max(top, tr.v - ph.coast * dt);
    // The train stops itself gently before a red signal or a buffer stop.
    const room = auth.until === 'clear' ? Infinity : auth.dist - (auth.until === 'signal' ? ph.signalMargin : 0.02);
    if (room !== Infinity && tr.v > 0 && (tr.v * tr.v) / (2 * ph.autoStop) >= room - 0.05) {
      if (!tr.autoStopping) {
        tr.autoStopping = auth.until as 'signal' | 'buffer';
        if (auth.until === 'signal') this.emit({ tick: this.tick, train: tr.id, kind: 'red_signal', node: auth.node! });
        else this.emit({ tick: this.tick, train: tr.id, kind: 'buffer' });
      }
      tr.v = Math.max(0, tr.v - ph.autoStop * dt);
    } else if (tr.v === 0 || room === Infinity) {
      tr.autoStopping = null;
    }
    let d = tr.v * dt;
    if (d > Math.max(0, room)) { d = Math.max(0, room); tr.v = 0; }
    if (d <= 0) {
      if (tr.v === 0 && tr.odometer > 0 && tr.moving) {
        const front = tr.trail[tr.trail.length - 1];
        this.emit({ tick: this.tick, train: tr.id, kind: 'stopped', edge: front.edge, s: sOf(this.t, front, tr.head) });
      }
      tr.moving = false;
      return;
    }
    tr.moving = true;
    advance(this.t, tr, d);
    if (tr.leg) tr.leg.remaining -= d;
    releaseBehind(this.t, this.blocks, tr);
    // Speed signs: warn once per stretch of track.
    const front = tr.trail[tr.trail.length - 1];
    const lim = this.t.edges[front.edge].limit;
    if (lim !== undefined && tr.v > lim * this.unit + 0.02) {
      if (tr.overspeedEdge !== front.edge) {
        tr.overspeedEdge = front.edge;
        this.emit({ tick: this.tick, train: tr.id, kind: 'overspeed', edge: front.edge, limit: lim, speed: tr.v / this.unit });
      }
    }
  }

  /** Something is wrong if this returns a message: the tests run it every tick. */
  checkSafety(): string | null {
    const seen = new Map<number, number>();
    for (const tr of this.trains) {
      for (const k of tr.held) {
        if (seen.has(k)) return `block ${k} held by trains ${seen.get(k)} and ${tr.id}`;
        if (this.blocks.holder[k] !== tr.id) return `block ${k} held by train ${tr.id} but marked ${this.blocks.holder[k]}`;
        seen.set(k, tr.id);
      }
      for (const k of blocksUnder(this.t, tr)) {
        if (this.blocks.holder[k] !== tr.id) return `train ${tr.id} is in block ${k} without holding it`;
      }
    }
    return null;
  }

  /** A fingerprint of the whole railway, to check that a replay matches. */
  hash(): string {
    let h = 2166136261;
    const mix = (s: string) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } };
    mix(`${this.tick}|${this.rng.state()}`);
    for (const tr of this.trains) mix(`${tr.trail.map((s) => s.edge * s.dir).join(',')}|${tr.head}|${tr.v}|${tr.notch}|${tr.brake}|${tr.held.join(',')}|${tr.leg?.remaining}`);
    for (const n of this.t.nodes) if (n.points) mix(String(n.points.set));
    return (h >>> 0).toString(16);
  }
}

/** Play a recorded run again from its log. */
export function replay(region: Region, setup: { seed: number; trains: TrainSetup[] }, log: { tick: number; input: Input }[], ticks: number, every = 0): string[] {
  const sim = new Sim(region, setup);
  const hashes: string[] = [];
  let i = 0;
  while (sim.tick < ticks) {
    while (i < log.length && log[i].tick === sim.tick) sim.input(log[i++].input);
    sim.step();
    if (every && sim.tick % every === 0) hashes.push(sim.hash());
  }
  hashes.push(sim.hash());
  return hashes;
}
