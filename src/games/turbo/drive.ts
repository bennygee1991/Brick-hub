/**
 * Arcade car handling: auto-accelerate, drift round corners, nitro, ramps and
 * jumps, soft bumps that bounce with a boing, and a Rewind that undoes the
 * last 3 seconds. The same code drives the rivals, steered by a simple
 * racing-line follower.
 */
import * as THREE from 'three';
import { carStats, type CarConfig, type CarStats, type Surface } from './car';
import type { Island, Track } from './island';
import type { CarModel } from './models';

export const MAX_SPEED = 27;
const ACCEL = 15;
const BRAKE = 34;
const REVERSE = 9;
const GRAVITY = 26;
const SURFACE_GRIP: Record<Surface, number> = { tarmac: 1, dirt: 0.74, mud: 0.58, snow: 0.42, grass: 0.8 };

export interface Controls { steer: number; throttle: number; drift: boolean; nitro: boolean }

interface Snap { x: number; z: number; y: number; h: number; vx: number; vz: number; vy: number; air: boolean; dt: number }

export class Car {
  x = 0; z = 0; y = 0; h = 0;
  vx = 0; vz = 0; vy = 0;
  air = false;
  airTime = 0;
  steerShown = 0;
  /** Smoothed steering, so keys and the stick ease in rather than snapping to full lock. */
  steerIn = 0;
  /** Nitro bars, 0 to 3. */
  nitro = 1;
  nitroT = 0;
  drifting = false;
  surface: Surface = 'tarmac';
  radius = 1.15;
  stats: CarStats;
  /** Recent bumps, for sounds. */
  bumped = 0;
  landed = 0;
  rewinding = 0;
  private hist: Snap[] = [];
  private histT = 0;
  constructor(public cfg: CarConfig, public model: CarModel, public isPlayer = false) {
    this.stats = carStats(cfg);
  }

  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return Math.sin(this.h) * this.vx + Math.cos(this.h) * this.vz; }

  place(x: number, z: number, h: number) {
    this.x = x; this.z = z; this.h = h; this.vx = this.vz = this.vy = 0; this.y = 0; this.air = false;
    this.hist = []; this.histT = 0;
    this.sync(0, 0);
  }

  setConfig(cfg: CarConfig, model: CarModel) { this.cfg = cfg; this.model = model; this.stats = carStats(cfg); }

  step(c: Controls, island: Island, dt: number, assist: boolean) {
    this.bumped = Math.max(0, this.bumped - dt);
    this.landed = Math.max(0, this.landed - dt);
    if (this.rewinding > 0) { this.stepRewind(dt); return; }
    this.surface = island.surfaceAt(this.x, this.z);
    const st = carStats(this.cfg, this.surface);
    const wheelOn = st.grip / Math.max(0.01, this.stats.grip);
    const base = SURFACE_GRIP[this.surface];
    const grip = (base + (1 - base) * Math.max(0, Math.min(1, (wheelOn - 0.84) / 0.16))) * this.stats.grip;
    const top = MAX_SPEED * st.speed * (this.nitroT > 0 ? 1.4 : 1) * (this.surface === 'grass' ? 0.92 : 1);
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    let vf = sh * this.vx + ch * this.vz;
    let vl = ch * this.vx - sh * this.vz;

    if (!this.air) {
      // Engine and brakes
      if (this.nitroT > 0) vf += ACCEL * 1.6 * dt;
      else if (c.throttle > 0) vf += (vf < top ? ACCEL * st.accel * c.throttle : 0) * dt;
      else if (c.throttle < 0) vf += (vf > 0 ? -BRAKE : -ACCEL * 0.6) * -c.throttle * dt;
      if (vf > top) vf = Math.max(top, vf - ACCEL * 1.5 * dt);
      if (vf < -REVERSE) vf = -REVERSE;
      vf *= 1 - (c.throttle === 0 ? 0.9 : 0.05) * dt;
      // Steering eases in (fast to centre again), so tapping a key gives a gentle turn
      const ease = Math.abs(c.steer) > Math.abs(this.steerIn) && Math.sign(c.steer) === Math.sign(this.steerIn || c.steer) ? 5 : 12;
      this.steerIn += (c.steer - this.steerIn) * Math.min(1, dt * ease);
      // Drift only when the drift button is held
      const fast = vf > top * 0.45;
      this.drifting = fast && c.drift && Math.abs(this.steerIn) > 0.3;
      const latGrip = (this.drifting ? 2.6 : 12) * grip;
      vl *= Math.exp(-latGrip * dt);
      // Steering: calmer at top speed, stronger when drifting, reversed when backing up
      const speed01 = Math.min(1, Math.abs(vf) / Math.max(1, top));
      const turn = 2.3 * (this.drifting ? 1.35 : 1 - 0.38 * speed01) * (0.8 + 0.2 * grip) * Math.min(1, Math.abs(vf) / 6) * Math.sign(vf || 1);
      // Stick right turns right on screen (towards the car's -x side)
      this.h -= this.steerIn * turn * dt;
      // Nitro bars fill slowly, faster while drifting
      this.nitro = Math.min(3, this.nitro + dt * (assist ? 0.12 : 0.08) + (this.drifting ? dt * 0.45 : 0));
    } else {
      this.steerIn += (c.steer - this.steerIn) * Math.min(1, dt * 6);
      this.h -= this.steerIn * 0.7 * dt;
      this.airTime += dt;
    }
    if (c.nitro && this.nitroT <= 0 && this.nitro >= 1) { this.nitro -= 1; this.nitroT = 1.3; }
    this.nitroT = Math.max(0, this.nitroT - dt);

    const sh2 = Math.sin(this.h), ch2 = Math.cos(this.h);
    this.vx = sh2 * vf + ch2 * vl;
    this.vz = ch2 * vf - sh2 * vl;
    this.x += this.vx * dt;
    this.z += this.vz * dt;

    // Ground, ramps and jumps
    const ground = island.heightAt(this.x, this.z);
    if (this.air) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= ground) { this.y = ground; this.air = false; if (this.airTime > 0.25) this.landed = 0.3; this.airTime = 0; this.vy = 0; }
    } else if (ground < this.y - 0.12) {
      this.air = true; this.airTime = 0;
    } else {
      this.vy = (ground - this.y) / Math.max(dt, 1e-3);
      this.y = ground;
    }

    // Bumps: bounce off with a boing, never a crash
    const pos = { x: this.x, z: this.z };
    const hit = island.collide(pos, this.radius, this.speed);
    if (hit.hit) {
      this.x = pos.x; this.z = pos.z;
      const vn = this.vx * hit.nx + this.vz * hit.nz;
      if (vn < 0) {
        this.vx -= 1.45 * vn * hit.nx; this.vz -= 1.45 * vn * hit.nz;
        this.vx *= 0.75; this.vz *= 0.75;
        if (-vn > 5 && !hit.soft) this.bumped = 0.4;
      }
    }

    if (this.isPlayer) this.record(dt);
    this.steerShown = THREE.MathUtils.lerp(this.steerShown, this.steerIn, Math.min(1, dt * 10));
  }

  /** Two cars bumping: push apart, share the knock by weight. Returns true on a real knock. */
  static bump(a: Car, b: Car): boolean {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.radius + b.radius;
    if (d >= min || d < 1e-4) return false;
    const nx = dx / d, nz = dz / d;
    const wa = a.stats.weight, wb = b.stats.weight, tot = wa + wb;
    const push = min - d;
    a.x -= nx * push * (wb / tot); a.z -= nz * push * (wb / tot);
    b.x += nx * push * (wa / tot); b.z += nz * push * (wa / tot);
    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel < 0) {
      const j = -1.5 * rel / tot;
      a.vx -= j * wb * nx; a.vz -= j * wb * nz;
      b.vx += j * wa * nx; b.vz += j * wa * nz;
    }
    return -rel > 4;
  }

  // ---- rewind
  private record(dt: number) {
    this.hist.push({ x: this.x, z: this.z, y: this.y, h: this.h, vx: this.vx, vz: this.vz, vy: this.vy, air: this.air, dt });
    this.histT += dt;
    while (this.histT > 3 && this.hist.length) this.histT -= this.hist.shift()!.dt;
  }
  canRewind() { return this.histT > 0.5 && this.rewinding <= 0; }
  startRewind() { if (this.canRewind()) this.rewinding = 3; }
  private stepRewind(dt: number) {
    // Play the last 3 seconds backwards at 4x speed
    let budget = dt * 4;
    while (budget > 0 && this.hist.length) {
      const s = this.hist.pop()!;
      budget -= s.dt; this.histT -= s.dt;
      this.x = s.x; this.z = s.z; this.y = s.y; this.h = s.h; this.vx = s.vx * 0.6; this.vz = s.vz * 0.6; this.vy = s.vy; this.air = s.air;
    }
    if (!this.hist.length) { this.rewinding = 0; this.histT = 0; this.nitroT = 0; }
  }

  sync(dt: number, t: number) {
    const m = this.model;
    m.group.position.set(this.x, this.y, this.z);
    m.group.rotation.y = this.h;
    const pitch = this.air ? THREE.MathUtils.clamp(-this.vy * 0.03, -0.35, 0.35) : THREE.MathUtils.clamp(-this.vy * 0.04, -0.3, 0.3);
    m.group.rotation.x = THREE.MathUtils.lerp(m.group.rotation.x, pitch, Math.min(1, dt * 8));
    const lean = this.drifting ? -this.steerShown * 1.6 : -this.steerShown * 0.6;
    m.update(dt, this.fwd, this.steerShown, this.nitroT > 0, t, lean);
    if (this.landed > 0.25) m.body.scale.set(1.06, 0.9, 1.06); else m.body.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10));
  }
}

// ---------------------------------------------------------------- following a track

/** Where a car is along a track: nearest point index, searched near the last one. */
export function trackIndex(tr: Track, x: number, z: number, last: number, window = 20): number {
  const n = tr.pts.length;
  let best = last, bd = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = (last + k + n) % n;
    const p = tr.pts[i];
    const d = (p.x - x) ** 2 + (p.y - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

export function nearestIndex(tr: Track, x: number, z: number): number {
  let best = 0, bd = Infinity;
  tr.pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - z) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
}

export function trackDir(tr: Track, i: number): number {
  const n = tr.pts.length;
  const a = tr.pts[(i - 1 + n) % n], b = tr.pts[(i + 1) % n];
  return Math.atan2(b.x - a.x, b.y - a.y);
}

const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** A computer driver: aims a little ahead on the racing line and slows for bends. */
export function aiControls(car: Car, tr: Track, idx: number, lane: number, skill: number): Controls {
  const n = tr.pts.length;
  const look = 3 + Math.round(car.speed * 0.22);
  const tp = tr.pts[(idx + look) % n];
  const d = trackDir(tr, (idx + look) % n);
  const tx = tp.x + Math.cos(d) * lane, tz = tp.y - Math.sin(d) * lane;
  const want = Math.atan2(tx - car.x, tz - car.z);
  const steer = THREE.MathUtils.clamp(-angDiff(car.h, want) * 2.4, -1, 1);
  // How sharp is the bend ahead?
  const bend = Math.abs(angDiff(trackDir(tr, (idx + 4) % n), trackDir(tr, (idx + 16) % n)));
  const target = MAX_SPEED * car.stats.speed * skill * (1 - Math.min(0.55, bend * 0.75));
  const throttle = car.fwd < target ? 1 : car.fwd > target + 3 ? -0.5 : 0.2;
  return { steer, throttle, drift: bend > 0.5, nitro: bend < 0.12 && Math.random() < 0.004 };
}

// ---------------------------------------------------------------- chase camera

export class ChaseCam {
  pos = new THREE.Vector3();
  look = new THREE.Vector3();
  dist = 9.5;
  height = 4.8;
  /** The heading the camera sits behind: follows the car smoothly, never flips round. */
  private camH = 0;
  constructor(public cam: THREE.PerspectiveCamera) {}
  snap(car: Car) { this.camH = car.h; this.update(car, 1, true); }
  update(car: Car, dt: number, snap = false) {
    // Swing round behind the car; quicker when it is going fast so corners stay in view
    let dh = car.h - this.camH;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.camH += snap ? dh : dh * Math.min(1, dt * (2.2 + Math.min(2.5, car.speed * 0.1)));
    const back = this.dist + Math.min(2.5, car.speed * 0.07) + (car.nitroT > 0 ? 1.5 : 0);
    const want = new THREE.Vector3(car.x - Math.sin(this.camH) * back, car.y + this.height + car.speed * 0.025, car.z - Math.cos(this.camH) * back);
    const look = new THREE.Vector3(car.x + Math.sin(this.camH) * 5, car.y + 1.1, car.z + Math.cos(this.camH) * 5);
    const k = snap ? 1 : Math.min(1, dt * 7);
    this.pos.lerp(want, k);
    this.look.lerp(look, snap ? 1 : Math.min(1, dt * 10));
    if (this.pos.y < 1.5) this.pos.y = 1.5;
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.look);
    const fov = 56 + (car.nitroT > 0 ? 8 : 0) + Math.min(5, car.speed * 0.12);
    if (Math.abs(this.cam.fov - fov) > 0.1) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 4); this.cam.updateProjectionMatrix(); }
  }
}
