/**
 * Floaty arcade flight on one plane: the stick turns, hold Go to fly forward
 * (let go and the ship glides to a stop), Brake stops quicker, hold A to boost. Rocks
 * bonk you away with a boing. Also: the chase camera, the guide trail, the
 * tow rope, and simple fliers for Zip, Zap and the Magpies.
 */
import * as THREE from 'three';
import type { ShipModel } from './ship';

export interface FlyControls { turn: number; throttle: number; boost: boolean }

/** How a ship handles. 1 is the Little Dipper as it always flew. */
export interface Handling { accel: number; turn: number; grip: number }
export const BASE_HANDLING: Handling = { accel: 1, turn: 1, grip: 1 };

export class Flyer {
  x = 0; z = 0; h = 0; // heading: forward = (sin h, cos h)
  speed = 0;
  turnRate = 0;
  bonked = 0;
  vx = 0; vz = 0; // knock-back
  /** Where the ship is really going (it can slide sideways in Pilot mode). */
  ux = 0; uz = 0;
  boosting = false;
  /** Pilot mode: no auto-cruise, the ship keeps drifting until you brake, and it slides in turns. */
  pilot = false;
  /** The player's ship only moves while Go or boost is held. Other fliers (rivals, Zip and Zap) cruise on their own. */
  holdToGo = false;
  handling: Handling = { ...BASE_HANDLING };
  constructor(public model: ShipModel | null, public cruise = 26, public boostSpeed = 46, public radius = 2) {}
  place(x: number, z: number, h: number) { this.x = x; this.z = z; this.h = h; this.speed = this.pilot || this.holdToGo ? 0 : this.cruise * 0.6; this.vx = this.vz = 0; this.ux = this.fx * this.speed; this.uz = this.fz * this.speed; }
  stop() { this.speed = 0; this.ux = this.uz = 0; this.vx = this.vz = 0; }
  get fx() { return Math.sin(this.h); }
  get fz() { return Math.cos(this.h); }
  /** How fast the ship is really moving, and how far it is sliding sideways (0..1). */
  get moving() { return Math.hypot(this.ux, this.uz); }
  get slide() { const m = this.moving; return m < 1 ? 0 : Math.abs(this.ux * this.fz - this.uz * this.fx) / m; }
  /** `drag` slows the ship (towing a bus). */
  step(c: FlyControls, dt: number, drag = 1) {
    const hd = this.handling;
    if (!this.pilot && this.holdToGo) {
      // Go flies forward (the stick pushed up counts too); let go and it glides to a stop; Brake stops quicker
      const go = c.boost ? 1 : Math.max(0, c.throttle);
      const target = (c.boost ? this.boostSpeed : go > 0.1 ? this.cruise * (0.65 + 0.7 * go) : 0) * drag;
      const rate = c.boost ? 3 : go > 0.1 ? 1.6 : c.throttle < -0.1 ? 3.5 : 2.2;
      this.speed += (target - this.speed) * Math.min(1, dt * rate * hd.accel);
      if (target === 0 && this.speed < 0.4) this.speed = 0;
    } else if (!this.pilot) {
      const target = (c.boost ? this.boostSpeed : this.cruise * (1 + c.throttle * 0.35)) * drag;
      this.speed += (target - this.speed) * Math.min(1, dt * (c.boost ? 3 : 1.6) * hd.accel);
    } else {
      // Thrust only while Go (or boost) is held; Brake slows; otherwise keep coasting
      const top = (c.boost ? this.boostSpeed : this.cruise * 1.35) * drag;
      if (c.boost) this.speed += (top - this.speed) * Math.min(1, dt * 3 * hd.accel);
      else if (c.throttle > 0.1) this.speed = Math.min(Math.max(this.speed, 0) + this.cruise * 0.9 * hd.accel * c.throttle * dt, Math.max(top, this.speed - 30 * dt));
      else if (c.throttle < -0.1) this.speed = Math.max(0, this.speed - this.cruise * 1.6 * -c.throttle * dt);
      if (this.speed > top) this.speed += (top - this.speed) * Math.min(1, dt * 1.2);
    }
    // Turning eases in and out, so the ship swoops
    const want = -c.turn * 1.9 * hd.turn;
    this.turnRate += (want - this.turnRate) * Math.min(1, dt * 6);
    this.h += this.turnRate * dt;
    // The real direction of travel catches up with the nose: almost at once with Flight Assist, slowly in Pilot mode
    const grip = (this.pilot ? 1.5 : 14) * hd.grip;
    const k = Math.min(1, dt * grip);
    this.ux += (this.fx * this.speed - this.ux) * k;
    this.uz += (this.fz * this.speed - this.uz) * k;
    this.x += (this.ux + this.vx) * dt;
    this.z += (this.uz + this.vz) * dt;
    this.vx *= Math.exp(-dt * 3); this.vz *= Math.exp(-dt * 3);
    this.bonked = Math.max(0, this.bonked - dt);
    this.boosting = c.boost;
  }
  bonk(nx: number, nz: number) {
    this.vx = nx * 22; this.vz = nz * 22;
    this.speed *= 0.4; this.ux *= 0.4; this.uz *= 0.4;
    this.bonked = 0.5;
  }
  sync(dt: number, t: number) {
    if (!this.model) return;
    this.model.group.position.set(this.x, 0, this.z);
    this.model.group.rotation.y = this.h;
    this.model.update(dt, t, this.turnRate / 1.9, this.boosting, Math.min(1, this.speed / this.boostSpeed));
  }
}

/** Steers a flyer towards a point: turn in -1..1. */
export function steerTo(f: Flyer, x: number, z: number): number {
  const want = Math.atan2(x - f.x, z - f.z);
  const d = Math.atan2(Math.sin(want - f.h), Math.cos(want - f.h));
  return THREE.MathUtils.clamp(-d * 2.2, -1, 1);
}

/** The nearest of these in front of the ship, within `half` radians either side of its nose. Little Courier's bubbles aim at it. */
export function nearestAhead<T extends { x: number; z: number }>(p: { x: number; z: number; h: number }, things: T[], half = Math.PI / 4, reach = Infinity): T | null {
  let best: T | null = null, near = reach;
  for (const t of things) {
    const d = Math.hypot(t.x - p.x, t.z - p.z), a = Math.atan2(t.x - p.x, t.z - p.z) - p.h;
    if (d > near || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > half) continue;
    best = t; near = d;
  }
  return best;
}

export class SpaceCam {
  pos = new THREE.Vector3();
  look = new THREE.Vector3();
  dist = 15;
  height = 7.5;
  constructor(public cam: THREE.PerspectiveCamera) {}
  snap(f: Flyer) { this.update(f, 1, true); }
  update(f: Flyer, dt: number, snap = false) {
    const back = this.dist + (f.boosting ? 3 : 0);
    const want = new THREE.Vector3(f.x - f.fx * back, this.height + (f.boosting ? 0.6 : 0), f.z - f.fz * back);
    const look = new THREE.Vector3(f.x + f.fx * 9, -1.5, f.z + f.fz * 9);
    this.pos.lerp(want, snap ? 1 : Math.min(1, dt * 3.5));
    this.look.lerp(look, snap ? 1 : Math.min(1, dt * 6));
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.look);
    const fov = 58 + (f.boosting ? 10 : 0);
    if (Math.abs(this.cam.fov - fov) > 0.1) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 4); this.cam.updateProjectionMatrix(); }
  }
}

/** A glowing dotted trail from the ship to the target, flowing forwards. */
export function makeTrail(scene: THREE.Scene, dotTex: THREE.Texture): { set(from: THREE.Vector2 | null, to: THREE.Vector2 | null, t: number): void; dispose(): void } {
  const N = 26;
  const dots: THREE.Sprite[] = [];
  for (let i = 0; i < N; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#FFF1A8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(2.2);
    scene.add(s);
    dots.push(s);
  }
  return {
    set(from, to, t) {
      if (!from || !to) { for (const d of dots) d.visible = false; return; }
      const len = from.distanceTo(to);
      const gap = 7;
      const shift = (t * 14) % gap;
      for (let i = 0; i < N; i++) {
        const d = 8 + i * gap + shift;
        const s = dots[i];
        if (d > len - 4) { s.visible = false; continue; }
        s.visible = true;
        const k = d / len;
        s.position.set(from.x + (to.x - from.x) * k, -0.5, from.y + (to.y - from.y) * k);
        (s.material as THREE.SpriteMaterial).opacity = Math.min(1, (i + 1) / 3) * (1 - i / N) * 0.95;
      }
    },
    dispose() { for (const d of dots) { scene.remove(d); d.material.dispose(); } },
  };
}

/** A towed thing on a springy rope behind the ship. */
export class Tow {
  x: number; z: number; h = 0;
  vx = 0; vz = 0;
  constructor(x: number, z: number, public len = 9) { this.x = x; this.z = z; }
  step(hx: number, hz: number, dt: number) {
    const dx = hx - this.x, dz = hz - this.z, d = Math.hypot(dx, dz);
    if (d > this.len) { const k = (d - this.len) * 6; this.vx += (dx / d) * k * dt; this.vz += (dz / d) * k * dt; }
    this.vx *= Math.exp(-dt * 1.8); this.vz *= Math.exp(-dt * 1.8);
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (Math.hypot(this.vx, this.vz) > 1) this.h = Math.atan2(this.vx, this.vz);
  }
}
