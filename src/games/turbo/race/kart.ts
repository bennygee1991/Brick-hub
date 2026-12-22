/**
 * Turbo Town driving physics: arcade handling that changes with each car's
 * stats. Go and brake, steering that eases in, drifting with a mini-boost
 * when the drift ends (blue, orange, purple sparks), a boost button with a
 * three-bar meter, boost pads, grass and sand that slow you down (less for
 * off-road cars), soft fences that bounce you back, and a wrong-way warning.
 * No Three.js: the 3D model is moved by kartView.ts.
 */
import { driftBoost, handlingFor, type Handling, type Tune } from './handling';
import type { Stats } from '../art/vehicles';
import type { Spot, Surface } from './trackSense';

/**
 * What a car drives on: a circuit (TrackSense) or the open town (WorldSense).
 * The physics only needs to know where it is, what it hits and where boosts are.
 */
export interface DriveGround {
  locate(x: number, z: number, hint?: number): Spot;
  /** If a car of radius r at (x, z) is into a wall: the way back out (unit normal) and how far. */
  contact(x: number, z: number, r: number, spot: Spot): { nx: number; nz: number; over: number } | null;
  /** Is this spot on a boost pad? */
  boostHere(spot: Spot): boolean;
  /** For a Little Driver: past the edge of the road, the way back to it (unit normal) and how far. */
  cushion?(spot: Spot): { nx: number; nz: number; over: number } | null;
  /** Where to put a lost car back, facing the right way. */
  rescueAt(spot: Spot): { x: number; z: number; h: number };
}

export interface DriveInput {
  /** -1 (left) .. 1 (right). */
  steer: number;
  /** 0..1 */
  go: number;
  /** 0..1 */
  brake: number;
  drift: boolean;
  boost: boolean;
}
export const NO_INPUT: DriveInput = { steer: 0, go: 0, brake: 0, drift: false, boost: false };

const BOOST_TOP = 1.3;
const BOOST_ACCEL = 28;
const PAD_TIME = 1.1;
const BUTTON_TIME = 1.3;

export class Kart {
  x = 0; z = 0; y = 0;
  /** Heading: the car faces (sin h, cos h). */
  h = 0;
  /** Speed along the car (forwards +). */
  vf = 0;
  /** Sideways slide (to the car's left +). */
  vl = 0;
  /** Steering after easing, -1..1. */
  steer = 0;
  drifting = false;
  driftDir = 0;
  driftCharge = 0;
  /** Seconds of boost left, and what started it (for the flame colour). */
  boostT = 0;
  /** Boost meter, 0..3 bars. */
  meter = 1;
  surface: Surface = 'road';
  spot: Spot | null = null;
  /** Seconds facing the wrong way (shows the turn-round sign after a moment). */
  wrongT = 0;
  /** Events this step, for sounds and effects. */
  events = { bump: 0, boostStart: false, driftLevel: 0 as 0 | 1 | 2 | 3, pad: false, cushion: false };
  /** A Little Driver's soft edges: the grass pushes the car back to the road and never slows it, and walls turn it along instead of stopping it. */
  bumpers = false;
  private onCushion = false;
  radius = 1.2;
  hd: Handling;
  /** Grip from the weather, 0..1. */
  weatherGrip = 1;
  /** How well the brakes bite in this weather, 0..1. */
  weatherBrake = 1;
  /** A sideways push from the wind, m/s². */
  wind = 0;
  private padCool = 0;
  private lastSpotI = -1;

  constructor(public stats: Stats, tune?: Tune) {
    this.hd = handlingFor(stats, tune);
  }

  setTune(tune: Tune) { this.hd = handlingFor(this.stats, tune); }

  get speed(): number { return Math.hypot(this.vf, this.vl); }
  get boosting(): boolean { return this.boostT > 0; }
  /** Drift spark level right now (0 none, 1 blue, 2 orange, 3 purple). */
  get sparkLevel(): 0 | 1 | 2 | 3 { return this.drifting ? driftBoost(this.driftCharge).level : 0; }

  place(x: number, z: number, h: number, sense?: DriveGround) {
    this.x = x; this.z = z; this.h = h;
    this.vf = this.vl = 0; this.steer = 0; this.boostT = 0;
    this.drifting = false; this.driftCharge = 0; this.wrongT = 0;
    if (sense) { this.spot = sense.locate(x, z, -1); this.lastSpotI = this.spot.i; this.y = this.spot.h; }
  }

  step(inp: DriveInput, dt: number, sense: DriveGround) {
    const ev = this.events; ev.bump = 0; ev.boostStart = false; ev.driftLevel = 0; ev.pad = false; ev.cushion = false;
    const hd = this.hd;
    const spot = this.spot ?? sense.locate(this.x, this.z, -1);
    this.surface = spot.surface;
    const off = spot.surface === 'runoff' && !this.bumpers;
    const grip = hd.grip * this.weatherGrip * (off ? hd.offroadGrip : spot.surface === 'kerb' ? 0.95 : 1);
    let top = hd.top * (off ? hd.offroadTop : spot.surface === 'kerb' ? 0.97 : 1);
    // Uphill slows, downhill speeds up a little (space ribbon)
    top *= 1 - Math.max(-0.12, Math.min(0.12, spot.slope * 0.8));

    // ---- boost: button (uses a bar), pads, and the end of a drift
    if (inp.boost && this.boostT <= 0.15 && this.meter >= 1) { this.meter -= 1; this.startBoost(BUTTON_TIME); }
    this.padCool = Math.max(0, this.padCool - dt);
    if (this.padCool <= 0 && sense.boostHere(spot)) { this.startBoost(PAD_TIME); this.padCool = 1; ev.pad = true; }

    // ---- engine and brakes
    const boosting = this.boostT > 0;
    if (boosting) {
      const bt = hd.top * BOOST_TOP * (off ? (1 + hd.offroadTop) / 2 : 1);
      if (this.vf < bt) this.vf = Math.min(bt, this.vf + BOOST_ACCEL * dt);
      top = Math.max(top, bt);
      this.boostT = Math.max(0, this.boostT - dt);
    } else if (inp.go > 0 && inp.brake <= 0) {
      if (this.vf < 0) this.vf += hd.brake * dt; // going backwards: stop first
      else if (this.vf < top) this.vf = Math.min(top, this.vf + hd.accel * inp.go * (1 - 0.65 * (this.vf / top) ** 2) * dt);
    }
    if (inp.brake > 0) {
      if (this.vf > 0.3) this.vf = Math.max(0, this.vf - hd.brake * this.weatherBrake * inp.brake * dt);
      else if (inp.go <= 0) this.vf = Math.max(-hd.reverse, this.vf - hd.accel * 0.6 * inp.brake * dt);
    }
    // Over the top speed (ran onto grass, a boost ended): ease back, not a wall
    if (this.vf > top) this.vf = Math.max(top, this.vf - (off ? 26 : 12) * dt);
    // Rolling resistance when nothing is pressed
    if (inp.go <= 0 && inp.brake <= 0 && !boosting) {
      const roll = (off ? 9 : 3) * dt;
      this.vf = Math.abs(this.vf) <= roll ? 0 : this.vf - Math.sign(this.vf) * roll;
    }

    // ---- steering eases in, and back to the middle faster
    const out = Math.abs(inp.steer) > Math.abs(this.steer) && Math.sign(inp.steer) === Math.sign(this.steer || inp.steer);
    this.steer += (inp.steer - this.steer) * Math.min(1, dt * (out ? 6 : 12));

    // ---- drifting: hold drift while turning at speed; the car slides and charges a boost
    if (!this.drifting && inp.drift && Math.abs(inp.steer) > 0.3 && this.vf > 9 && spot.surface !== 'runoff') {
      this.drifting = true; this.driftDir = Math.sign(inp.steer); this.driftCharge = 0;
    }
    if (this.drifting && (!inp.drift || this.vf < 6)) {
      const b = driftBoost(this.driftCharge);
      if (b.level > 0 && this.vf >= 6) { this.startBoost(b.time); ev.driftLevel = b.level; }
      this.meter = Math.min(3, this.meter + this.driftCharge * 0.08);
      this.drifting = false; this.driftCharge = 0;
    }
    let steerEff = this.steer;
    if (this.drifting) {
      // Always turning into the drift: push the stick in to tighten, out to widen
      const d = this.driftDir;
      steerEff = d * (0.55 + 0.45 * Math.max(-1, Math.min(1, this.steer * d)));
      this.driftCharge += dt * (0.8 + 0.6 * Math.max(0, this.steer * d));
    }

    const speed01 = Math.min(1, Math.abs(this.vf) / Math.max(1, hd.top));
    const turnAt = hd.turn * Math.min(1, Math.abs(this.vf) / 5) * (this.drifting ? 1.25 : 1 - 0.3 * speed01) * (0.75 + 0.25 * Math.min(1, grip / 12));
    // Stick right turns right on screen (the car's -x side): heading goes down
    this.h -= steerEff * turnAt * Math.sign(this.vf || 1) * dt;
    // Sideways slide dies away with grip (slowly while drifting)
    this.vl *= Math.exp(-(this.drifting ? hd.driftGrip : grip) * dt);
    if (this.drifting) this.vl += this.driftDir * this.vf * 0.5 * dt; // the tail swings out: the car slides to its left in a right-hand drift
    if (this.wind && Math.abs(this.vf) > 2) this.vl += this.wind * dt; // a gust pushes the car sideways

    // Boost meter: fills slowly while driving
    if (this.vf > 5) this.meter = Math.min(3, this.meter + dt * 0.03);

    // ---- move
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    // The car's left (+x side) is (cos h, -sin h)
    let wx = sh * this.vf + ch * this.vl;
    let wz = ch * this.vf - sh * this.vl;
    this.x += wx * dt; this.z += wz * dt;

    // ---- fences: soft bounce back onto the track
    let s2 = sense.locate(this.x, this.z, this.lastSpotI);
    const hit = sense.contact(this.x, this.z, this.radius, s2);
    if (hit) {
      const { nx, nz, over } = hit;
      this.x += nx * over; this.z += nz * over;
      const vn = -(wx * nx + wz * nz); // speed into the wall
      if (vn > 0) {
        const bounce = this.bumpers ? 1.1 : 1.35;
        wx += nx * vn * bounce; wz += nz * vn * bounce;
        const keep = this.bumpers ? 0.98 : Math.max(0.55, 1 - vn / (14 * Math.sqrt(hd.mass)));
        wx *= keep; wz *= keep;
        this.vf = sh * wx + ch * wz;
        this.vl = ch * wx - sh * wz;
        ev.bump = vn;
        this.drifting = false; this.driftCharge = 0;
      }
      if (this.bumpers) this.turnAlong(nx, nz, dt);
      s2 = sense.locate(this.x, this.z, s2.i);
    }
    if (this.bumpers) {
      const c = sense.cushion?.(s2);
      ev.cushion = !!c && !this.onCushion;
      this.onCushion = !!c;
      if (c) {
        // Deeper in, a firmer push
        const push = Math.min(c.over, (4 + c.over * 6) * dt);
        this.x += c.nx * push; this.z += c.nz * push;
        this.turnAlong(c.nx, c.nz, dt);
        s2 = sense.locate(this.x, this.z, s2.i);
      }
    }
    this.spot = s2; this.lastSpotI = s2.i;
    this.y = s2.h;

    // ---- wrong way
    const facing = sh * s2.tx + ch * s2.tz;
    this.wrongT = facing < -0.3 && this.vf > 2 ? this.wrongT + dt : Math.max(0, this.wrongT - dt * 2);
  }

  /** Ease the nose round until the car runs along an edge, and a little away from it. */
  private turnAlong(nx: number, nz: number, dt: number) {
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    if (sh * nx + ch * nz > 0.2) return; // already heading away
    const way = sh * -nz + ch * nx >= 0 ? 1 : -1;
    const want = Math.atan2(-nz * way + nx * 0.35, nx * way + nz * 0.35) - this.h;
    this.h += Math.atan2(Math.sin(want), Math.cos(want)) * Math.min(1, dt * 5);
  }

  private startBoost(t: number) {
    if (this.boostT <= 0) this.events.boostStart = true;
    this.boostT = Math.max(this.boostT, t);
  }

  /** Put the car back in the middle of the track, facing the right way (the "help" button). */
  rescue(sense: DriveGround) {
    const s = this.spot ?? sense.locate(this.x, this.z, -1);
    const p = sense.rescueAt(s);
    this.place(p.x, p.z, p.h, sense);
  }

  /** Two cars touching: push apart and share the knock by weight. Returns the knock speed. */
  static bump(a: Kart, b: Kart): number {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.radius + b.radius;
    if (d >= min || d < 1e-4) return 0;
    const nx = dx / d, nz = dz / d;
    const ma = a.hd.mass, mb = b.hd.mass, tot = ma + mb;
    const push = min - d;
    a.x -= nx * push * (mb / tot); a.z -= nz * push * (mb / tot);
    b.x += nx * push * (ma / tot); b.z += nz * push * (ma / tot);
    const [avx, avz] = a.world(), [bvx, bvz] = b.world();
    const rel = (bvx - avx) * nx + (bvz - avz) * nz;
    if (rel >= 0) return 0;
    const j = -1.4 * rel / tot;
    a.setWorld(avx - j * mb * nx, avz - j * mb * nz);
    b.setWorld(bvx + j * ma * nx, bvz + j * ma * nz);
    return -rel;
  }

  world(): [number, number] {
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    return [sh * this.vf + ch * this.vl, ch * this.vf - sh * this.vl];
  }
  setWorld(wx: number, wz: number) {
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    this.vf = sh * wx + ch * wz; this.vl = ch * wx - sh * wz;
  }
}
