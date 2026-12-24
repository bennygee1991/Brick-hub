/**
 * The driver's cab: turns a child's button presses into lever and brake
 * moves on the sim, at each control stage.
 *
 *  1. Go and Stop: Go sets off and the train finds its own speed. Press Stop
 *     when the star sign comes into view and it glides to a stop near the
 *     star. Pressed too early, it creeps instead, so you can press again.
 *  2. The lever: notches 1 to 3 and a brake to hold. Speed signs matter now.
 *  3. The full cab: 4 notches, the horn, the doors and the points.
 *
 * Nothing can be failed: overshoot and you back up; a red signal stops the
 * train itself. Stops are judged at the leading end of the train (where the
 * driver looks), against the platform's star. Pure logic, no drawing, so the
 * tests can play it too.
 */
import type { Profile } from '../data/schema';
import { aim, apply } from './control';
import { findRoute } from './route';
import type { Sim } from './sim';
import { exitOf, legTurn, nextStep, pointOn, sOf, type Step, type Turn } from './track';
import { behindFront, type Train } from './train';

export type Stage = 1 | 2 | 3;

/** Things the cab wants said (Toot and the radio turn these into words). */
export type Cue =
  | 'press_go' | 'wait_green' | 'off_we_go' | 'press_stop' | 'nearly_there' | 'brake_now' | 'slow_down'
  | 'overshot' | 'little_further' | 'in_zone' | 'star_stop' | 'press_doors' | 'doors_open'
  | 'toot_horn' | 'points_ahead' | 'red_signal' | 'wrong_way' | 'other_way' | 'call_signaller' | 'route_set';

export type Control = 'go' | 'stop' | 'back' | 'brake' | 'lever' | 'doors' | 'horn' | 'points' | 'signaller';

export interface PointsChoice { node: number; set: 0 | 1; best: 0 | 1 | null; locked: boolean; dist: number; /** Which way they go as they are set now, and the way to the star. */ turns: Turn; bestTurns: Turn | null }

export interface StopResult { off: number; inZone: boolean; star: boolean }

/** How near the star a Stop press glides in; further off, the train creeps. */
export const GLIDE_WINDOW = 4;
/** The best moment to press Stop (cells before the star): lands right on it. */
export const GLIDE_SWEET = 2.6;
const CRAWL = 1;
/** A train standing the wrong way round this long (seconds) is offered the signaller's help. */
export const SIGNALLER_AFTER = 8;
/** Without a Stop press, the train runs this far past the star. */
const RUN_ON = 1.4;

export class Cab {
  stage: Stage;
  target: { edge: number; s: number } | null = null;
  mode: 'idle' | 'run' | 'crawl' | 'glide' | 'back' | 'lever' = 'idle';
  lever = 0;
  braking = false;
  doorsOpen = false;
  /** The careful-driver star: lost on speeding (and, for older drivers, at red signals). */
  careful = true;
  overspeeds = 0;
  reds = 0;
  /** How the last stop near the star went. */
  lastStop: StopResult | null = null;
  /** The control the child should press next (Toot points at it). */
  hint: Control | null = 'go';
  /** Waiting at a red signal or for the route to be set. */
  waiting = false;
  /** Stage 3: no way to the star ahead, however the points are set. Driving on won't help. */
  offRoute = false;
  /** The signaller can be called: stuck for a while with the train standing. */
  canCall = false;
  /** The signaller is setting the way for this part of the job (stage 3, after asking). */
  called = false;
  /** Turning round would help from where the train is. */
  private canTurn = false;
  private lost = 0;
  private moved = false;
  private glideErr = 0;
  private retry = 0;
  private waited = 0;
  /** Backing up to the star: the end that is judged is at the back. */
  private backing = false;
  private wasMoving = false;
  private seen = 0;
  private hornDue = false;
  private said = new Set<Cue>();

  constructor(readonly sim: Sim, readonly train: number, private profile: Profile, stage?: Stage, private say: (c: Cue) => void = () => {}) {
    this.stage = stage ?? (Math.min(3, Math.max(1, profile.controlStage)) as Stage);
    this.tr.autoSignal = this.stage === 3;
    this.seen = sim.events.length;
  }

  get tr(): Train { return this.sim.trains[this.train]; }
  get stopped() { return this.tr.v === 0; }
  get maxNotch() { return this.stage === 3 ? 4 : 3; }

  /** A new place to stop (a platform's star): the next part of a job. */
  setTarget(target: { edge: number; s: number } | null) {
    this.target = target;
    this.mode = 'idle';
    this.lever = 0;
    this.braking = false;
    this.doorsOpen = false;
    this.lastStop = null;
    this.backing = false;
    this.offRoute = this.canCall = this.called = this.canTurn = this.moved = false;
    this.lost = 0;
    this.said.clear();
    this.hint = this.stage === 1 ? 'go' : 'lever';
    this.tr.autoSignal = this.stage === 3;
  }

  /** Start the careful-driver star afresh (at the start of a job). */
  resetCareful() { this.careful = true; this.overspeeds = 0; this.reds = 0; this.seen = this.sim.events.length; }

  private cue(c: Cue, once = true) {
    if (once && this.said.has(c)) return;
    this.said.add(c);
    this.say(c);
  }

  // ---------------------------------------------------------------- where the star is
  /** How far the star is ahead of the leading end (negative once past it). */
  toStar(): number {
    if (!this.target) return Infinity;
    const t = this.sim.t, tr = this.tr;
    const f = tr.trail[tr.trail.length - 1];
    const fp = pointOn(t, f.edge, sOf(t, f, tr.head));
    const h = fp.heading + (f.dir > 0 ? 0 : Math.PI);
    const hx = Math.cos(h), hy = Math.sin(h);
    // Backing up, the driver's end is now at the back of the train.
    const b = this.backing ? behindFront(t, tr, tr.length) : null;
    const p = b ? pointOn(t, b.edge, b.s) : fp;
    const star = pointOn(t, this.target.edge, this.target.s);
    const dx = star.x - p.x, dy = star.y - p.y;
    const along = dx * hx + dy * hy;
    const across = Math.abs(-dx * hy + dy * hx);
    // Close to the platform a straight line is right; further off, follow the track.
    if (Math.hypot(dx, dy) < 3 && across < 0.4) return along;
    if (this.backing) return Math.hypot(dx, dy) * (along >= 0 ? 1 : -1);
    if (tr.leg && tr.leg.target.edge === this.target.edge && tr.leg.target.s === this.target.s) return tr.leg.remaining;
    const ahead = this.trackDistance(12);
    if (ahead !== null) return ahead;
    // Not on the way yet (the route is still to be set): far enough off not to stop for.
    return Math.max(Math.hypot(dx, dy), GLIDE_WINDOW + 8);
  }

  /** Distance to the star along the track as the points lie, if it is close ahead. */
  private trackDistance(limit: number): number | null {
    if (!this.target) return null;
    const t = this.sim.t, tr = this.tr, tg = this.target;
    let step: Step = tr.trail[tr.trail.length - 1];
    let start = tr.head;
    let dist = 0;
    for (let i = 0; i < 40 && dist < limit; i++) {
      if (step.edge === tg.edge) {
        const sAt = step.dir > 0 ? tg.s : t.edges[step.edge].len - tg.s;
        if (sAt >= start - 1e-6) return dist + sAt - start;
      }
      dist += t.edges[step.edge].len - start;
      start = 0;
      const n = nextStep(t, step);
      if (!n) return null;
      step = n;
    }
    return null;
  }

  inZone() { return Math.abs(this.toStar()) <= this.profile.stopZone; }

  // ---------------------------------------------------------------- the child's buttons
  go() {
    if (!this.stopped || this.doorsOpen || !this.target) return;
    const d = this.toStar();
    if (d < -this.profile.stopZone) { this.cue('overshot', false); this.hint = 'back'; return; }
    if (Math.abs(d) <= this.profile.stopZone) return;
    if (this.backing) { this.mode = 'back'; this.lastStop = null; this.hint = null; return; }
    // Started again just short of the star: creep up to it.
    this.mode = d < GLIDE_WINDOW ? 'crawl' : 'run';
    this.lastStop = null;
    this.hint = null;
  }

  stop() {
    if (this.mode === 'run') {
      const d = this.toStar();
      if (d <= GLIDE_WINDOW) {
        // Glide in. Pressed at the sweet spot it lands on the star; a bit early or late, a bit off.
        this.glideErr = Math.max(-0.35, Math.min(0.35, (d - GLIDE_SWEET) * 0.12));
        this.mode = 'glide';
      } else {
        this.mode = 'crawl';
        this.cue('nearly_there', false);
      }
      this.hint = null;
    } else if (this.mode === 'crawl' || this.mode === 'back') {
      this.glideErr = 0;
      this.mode = 'glide';
      this.hint = null;
    }
  }

  back() {
    if (!this.stopped || this.doorsOpen) return;
    this.sim.input({ train: this.train, kind: 'reverse' });
    if (this.offRoute) {
      // Going the wrong way: the train turns round and the child drives on from its other end.
      this.backing = false;
      this.offRoute = this.canCall = false;
      this.lost = 0;
      this.said.delete('wrong_way');
      this.mode = 'idle';
      this.lever = 0;
      this.hint = 'lever';
      return;
    }
    this.backing = !this.backing;
    this.tr.autoSignal = true;
    this.mode = 'back';
    this.hint = null;
  }

  /** "Call the signaller": the way to the star is set for this part of the job. It never costs a star. */
  callSignaller() {
    if (!this.canCall || !this.target) return false;
    this.called = true;
    this.offRoute = this.canCall = false;
    this.lost = 0;
    this.backing = false;
    this.tr.autoSignal = false;
    this.mode = 'idle';
    this.lever = 0;
    this.hint = 'lever';
    this.cue('route_set', false);
    return true;
  }

  /** Stage 3: is there any way to the star without turning round? If not, would turning round help? */
  private lookForWay() {
    if (this.stage !== 3 || this.called || !this.target || this.backing || this.doorsOpen || this.lastStop?.inZone) { this.offRoute = this.canTurn = this.canCall = false; this.lost = 0; return; }
    const sim = this.sim, tr = this.tr;
    if (sim.tick % 5 === 0 || this.stopped !== !this.wasMoving) {
      this.offRoute = !findRoute(sim.t, tr, this.target, false);
      this.canTurn = this.offRoute && !!findRoute(sim.t, tr, this.target, true);
    }
    if (!this.offRoute) { this.lost = 0; this.canCall = false; return; }
    if (this.stopped) {
      const overshot = this.lastStop !== null && !this.lastStop.inZone;
      if (!overshot) { this.hint = 'back'; this.cue(this.moved ? 'wrong_way' : 'other_way'); }
      if (++this.lost >= SIGNALLER_AFTER * sim.physics.tickHz && !this.canCall) { this.canCall = true; this.hint = 'signaller'; this.cue('call_signaller', false); }
    } else {
      this.lost = 0;
      if (this.canTurn) { this.hint = 'brake'; this.cue('wrong_way'); }
    }
  }

  setLever(n: number) {
    this.lever = Math.max(0, Math.min(this.maxNotch, Math.round(n)));
    if (this.lever > 0 && !this.doorsOpen) { this.mode = 'lever'; if (this.hint === 'lever') this.hint = null; }
  }

  setBrake(down: boolean) { this.braking = down; if (down && this.hint === 'brake') this.hint = null; }

  /** Plays the engine's whistle or horn (the game sets it; the tests leave it off). */
  onHorn: (() => void) | null = null;
  horn() {
    this.sim.input({ train: this.train, kind: 'horn' });
    this.onHorn?.();
    if (this.hint === 'horn') this.hint = null;
    this.hornDue = false;
  }

  /** Open the doors at the platform (stage 3; younger drivers' doors open by themselves). */
  doors(): boolean {
    if (!this.stopped || !this.inZone()) return false;
    this.doorsOpen = true;
    this.cue('doors_open', false);
    this.hint = null;
    return true;
  }

  /** The next facing points ahead (stage 3), which way they lie, and the way to the star. */
  pointsAhead(): PointsChoice | null {
    const t = this.sim.t, tr = this.tr;
    let step: Step = tr.trail[tr.trail.length - 1];
    let dist = t.edges[step.edge].len - tr.head;
    for (let i = 0; i < 40 && dist < 10; i++) {
      const { node, arrive } = exitOf(t, step);
      const pt = node.points;
      if (pt && pt.toe.edge === arrive.edge && pt.toe.end === arrive.end) {
        let best: 0 | 1 | null = null;
        if (this.target) best = findRoute(t, tr, this.target, false)?.points.find((p) => p.node === node.id)?.set ?? null;
        const locked = [pt.toe.edge, pt.legs[0].edge, pt.legs[1].edge].some((e) => this.sim.blocks.holder[t.edges[e].block] !== -1);
        return { node: node.id, set: pt.set, best, locked, dist, turns: legTurn(t, pt, pt.set), bestTurns: best === null ? null : legTurn(t, pt, best) };
      }
      const n = nextStep(t, step);
      if (!n) return null;
      step = n;
      dist += t.edges[n.edge].len;
    }
    return null;
  }

  flipPoints() {
    const p = this.pointsAhead();
    if (!p || p.locked) return false;
    this.sim.input({ train: this.train, kind: 'points', node: p.node, set: p.set ? 0 : 1 });
    if (this.hint === 'points') this.hint = null;
    return true;
  }

  // ---------------------------------------------------------------- every tick
  update() {
    const sim = this.sim, tr = this.tr;
    for (let i = Math.max(0, Math.min(this.seen, sim.events.length)); i < sim.events.length; i++) {
      const e = sim.events[i];
      if (e.train !== this.train) continue;
      if (e.kind === 'overspeed') { this.careful = false; this.overspeeds++; this.cue('slow_down', false); }
      if (e.kind === 'red_signal') {
        this.reds++;
        if (this.profile.signals !== 'auto-stop') this.careful = false;
        this.cue('red_signal', false);
      }
    }
    this.seen = sim.events.length;
    const d = this.toStar();

    // Stages 1 and 2: the signaller sets the whole route when you set off.
    const wantsToMove = this.mode === 'run' || this.mode === 'crawl' || this.mode === 'glide' || (this.mode === 'lever' && this.lever > 0 && !this.braking);
    // Well past the star, the old route is no use: the signaller sets another.
    const routed = !!(tr.leg && this.target && tr.leg.target.edge === this.target.edge && tr.leg.target.s === this.target.s && tr.leg.remaining > -4);
    const haveRoute = (this.stage === 3 && !this.called) || this.mode === 'back' || routed || (this.mode !== 'run' && this.trackDistance(GLIDE_WINDOW + RUN_ON) !== null);
    this.waiting = false;
    if (wantsToMove && !haveRoute && this.target) {
      if (this.stopped && --this.retry <= 0) {
        sim.input({ train: this.train, kind: 'route', target: this.target, allowReverse: true });
        this.retry = sim.physics.tickHz;
      }
      if (this.stopped) { this.waiting = true; if (++this.waited === sim.physics.tickHz * 1.5) this.cue('wait_green', false); }
    } else {
      this.waited = 0;
    }
    if (tr.autoStopping === 'signal') this.waiting = true;

    let c = { notch: 0, brake: true };
    switch (this.mode) {
      case 'run':
        if (haveRoute) {
          this.cue('off_we_go');
          c = aim(sim, tr, d + RUN_ON, 3);
          if (d < GLIDE_WINDOW + 2) { this.hint = 'stop'; this.cue('press_stop'); }
        }
        break;
      case 'crawl':
        if (haveRoute) c = aim(sim, tr, d + RUN_ON, CRAWL);
        this.hint = 'stop';
        break;
      case 'glide':
        c = aim(sim, tr, d - this.glideErr, 3);
        break;
      case 'back':
        // Backing up stops by itself at the star.
        c = aim(sim, tr, d, CRAWL);
        break;
      case 'lever':
      case 'idle':
        c = { notch: this.braking ? 0 : this.lever, brake: this.braking || this.lever === 0 };
        if (this.mode === 'lever' && this.target && d > 0 && tr.v > 0) {
          const stopDist = (tr.v * tr.v) / (2 * sim.physics.brake);
          if (d < stopDist + 1) { this.hint = 'brake'; this.cue('brake_now'); }
        }
        break;
    }
    // Stage 3: toot the horn for level crossings and tunnels (it only pulses; never needed to finish).
    if (this.stage === 3 && tr.v > 0) {
      this.moved = true;
      const f = this.featureAhead(3);
      if (f && !this.hornDue) { this.hornDue = true; this.hint = 'horn'; this.cue('toot_horn', false); }
      if (!f && this.hornDue) { this.hornDue = false; if (this.hint === 'horn') this.hint = null; }
      const p = this.called ? null : this.pointsAhead();
      if (p && p.best !== null && p.best !== p.set && !p.locked) { this.hint = 'points'; this.cue('points_ahead'); }
    }
    apply(sim, this.train, c);

    const moving = tr.v > 0;
    if (this.wasMoving && !moving) this.rested(d);
    this.lookForWay();
    this.wasMoving = moving;
  }

  private featureAhead(within: number) {
    const t = this.sim.t, tr = this.tr;
    let step = tr.trail[tr.trail.length - 1];
    const here = t.edges[step.edge].feature;
    if (here === 'level_crossing' || here === 'tunnel') return here;
    let ahead = t.edges[step.edge].len - tr.head;
    for (let i = 0; i < 10 && ahead < within; i++) {
      const n = nextStep(t, step);
      if (!n) break;
      const f = t.edges[n.edge].feature;
      if (f === 'level_crossing' || f === 'tunnel') return f;
      step = n;
      ahead += t.edges[n.edge].len;
    }
    return undefined;
  }

  /** The train has come to rest: judge it if it is anywhere near the star. */
  private rested(d: number, quiet = false) {
    if (!this.target || d > GLIDE_WINDOW + 2) return;
    if (d < -4) { if (!quiet && this.stage < 3) this.cue('overshot'); return; }
    if (this.mode === 'lever' && this.lever > 0 && !this.braking) return;
    const off = Math.abs(d);
    const inZone = off <= this.profile.stopZone;
    const star = off <= this.profile.starZone;
    this.lastStop = { off, inZone, star };
    this.mode = 'idle';
    this.lever = 0;
    if (inZone) {
      if (!quiet) this.cue(star ? 'star_stop' : 'in_zone', false);
      if (this.stage === 3) { this.hint = 'doors'; this.cue('press_doors'); }
      else { this.doorsOpen = true; this.hint = null; }
    } else if (d < 0) {
      this.hint = 'back';
      this.cue('overshot', false);
    } else {
      this.hint = this.stage === 1 ? 'go' : 'lever';
      this.cue('little_further', false);
    }
  }

  /** Judge the train where it stands (it may already be at the platform). */
  settle() { if (this.stopped) this.rested(this.toStar(), true); }

  /** When the doors close the train may set off for the next stop. */
  closeDoors() { this.doorsOpen = false; }
}
