/**
 * The Sticky Paws chase: a purple van trundles round the town's roads and you
 * bump it until the raccoons stop and give the doughnuts back. The rules and the
 * van's driving only (no Three.js), so tests can play it. You can't lose: there
 * is no time limit, and a van that gets too far ahead slows down for you.
 */
import type { Kart } from '../race/kart';

type P = [number, number];
interface At { x: number; z: number; tx: number; tz: number }

/** The ring road, and the ring with a trip round the Practice Lot's car park and out again. */
const RING: P[] = [[82, 82], [82, -82], [-82, -82], [-82, 82]];
const CAR_PARK: P[] = [[82, 82], [82, -82], [-82, -82], [-82, -34], [-128, -34], [-137, -45], [-163, -45], [-163, -23], [-137, -23], [-127, -34], [-82, -34], [-82, 82]];

export interface ChaseSpec { n: 1 | 2 | 3; /** The van's speed, as a share of your car's top speed. */ pace: number; bumps: number; vans: { road: P[]; from: P; back?: boolean }[] }
export const CHASE: ChaseSpec[] = [
  { n: 1, pace: 0.7, bumps: 3, vans: [{ road: RING, from: [82, 14] }] },
  { n: 2, pace: 0.8, bumps: 3, vans: [{ road: CAR_PARK, from: [82, 14] }] },
  { n: 3, pace: 0.9, bumps: 2, vans: [{ road: RING, from: [82, 10] }, { road: RING, from: [-82, 40], back: true }] },
];
/** For a Little Driver every chase is one slow van. */
export const LITTLE_PACE = 0.6;
/** Where you start: on the ring road outside the Police Station, facing the way the van goes. */
export const CHASE_START = { x: 79, z: 44, h: Math.PI };

/** How far the van's middle may go from the middle of the road (the narrowest road is 12 wide). */
export const LANE = 4.4;
const KEEP_LEFT = 2.4, WIGGLE = 1.3;
/** After a bump: seconds before another counts, and of hurrying off. */
const GRACE = 1.8, HURRY = 2.4;

/** A closed road with its corners rounded, a point every metre or so. */
export function loopRoad(pts: P[], R = 13): At[] {
  const out: At[] = [], n = pts.length;
  const add = (x: number, z: number) => { const l = out[out.length - 1]; if (!l || Math.hypot(l.x - x, l.z - z) > 0.4) out.push({ x, z, tx: 0, tz: 0 }); };
  const dir = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const len = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const cut = (i: number) => Math.min(R, len(pts[(i + n - 1) % n], pts[i]) * 0.45, len(pts[i], pts[(i + 1) % n]) * 0.45);
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d0 = dir(a, b), d1 = dir(b, c), k = cut(i);
    const p0: P = [b[0] - d0[0] * k, b[1] - d0[1] * k], p1: P = [b[0] + d1[0] * k, b[1] + d1[1] * k];
    const steps = Math.max(3, Math.ceil(k * 1.6));
    for (let s = 0; s <= steps; s++) { const t = s / steps, u = 1 - t; add(u * u * p0[0] + 2 * u * t * b[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p1[1]); }
    const kn = cut((i + 1) % n), L = len(b, c);
    for (let d = k + 1; d < L - kn; d++) add(b[0] + d1[0] * d, b[1] + d1[1] * d);
  }
  out.forEach((p, i) => { const q = out[(i + 1) % out.length], o = out[(i + out.length - 1) % out.length], l = Math.hypot(q.x - o.x, q.z - o.z); p.tx = (q.x - o.x) / l; p.tz = (q.z - o.z) / l; });
  return out;
}
const nearest = (road: At[], x: number, z: number) => { let b = 0, d = Infinity; road.forEach((p, i) => { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; b = i; } }); return b; };

export class Van {
  x = 0; z = 0; h = 0; v = 0;
  left: number;
  /** Counts up from a bump, for the wobble. */
  since = 9;
  stopped = false;
  private i: number;
  private side = KEEP_LEFT;
  private gone = 0;
  constructor(readonly road: At[], from: P, bumps: number) { this.left = bumps; this.i = nearest(road, from[0], from[1]); this.sit(0); }

  private at(ahead: number): At {
    const n = this.road.length, f = this.i + ahead, a = this.road[Math.floor(f) % n], b = this.road[(Math.floor(f) + 1) % n], t = f % 1;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: a.tx + (b.tx - a.tx) * t, tz: a.tz + (b.tz - a.tz) * t };
  }
  private sit(dt: number) {
    const p = this.at(0), side = Math.max(-LANE, Math.min(LANE, this.side + Math.sin(this.gone / 11) * WIGGLE));
    const x = p.x + p.tz * side, z = p.z - p.tx * side;
    // It points the way it is really going, wiggles and all
    const dx = x - this.x, dz = z - this.z, go = Math.hypot(dx, dz);
    const want = dt && go > 0.02 ? Math.atan2(dx, dz) : Math.atan2(p.tx, p.tz);
    if (!dt) this.h = want; else if (go > 0.02) this.h += Math.atan2(Math.sin(want - this.h), Math.cos(want - this.h)) * Math.min(1, dt * 9);
    this.x = x; this.z = z;
  }
  drive(k: Kart, top: number, little: boolean, dt: number) {
    this.since += dt;
    const far = Math.hypot(k.x - this.x, k.z - this.z);
    // Slower for a bend; hurrying after a bump; waiting when you are a long way behind
    const p = this.at(0), q = this.at(14), bend = Math.acos(Math.max(-1, Math.min(1, p.tx * q.tx + p.tz * q.tz)));
    let want = top * (1 - Math.min(0.45, bend * 0.4));
    if (little) want *= far > 60 ? 0 : far > 34 ? 0.35 : 1;
    else want *= this.since < HURRY ? 1.35 : far > 200 ? 0.4 : far > 110 ? 0.7 : 1;
    if (this.stopped) want = 0;
    this.v += Math.max(-26 * dt, Math.min(14 * dt, want - this.v));
    // Someone parked in the road ahead: go round them
    const dx = k.x - this.x, dz = k.z - this.z, ahead = dx * p.tx + dz * p.tz, across = dx * p.tz - dz * p.tx + this.side;
    const round = ahead > 0 && ahead < 22 && k.vf < this.v;
    const to = round ? (across > 0 ? across - 4.2 : across + 4.2) : KEEP_LEFT;
    this.side += Math.max(-6 * dt, Math.min(6 * dt, Math.max(-LANE, Math.min(LANE, to)) - this.side));
    this.i = (this.i + this.v * dt / this.spacing()) % this.road.length;
    this.gone += this.v * dt;
    if (this.v > 0.05) this.sit(dt);
  }
  private spacing() { const a = this.road[Math.floor(this.i)], b = this.road[(Math.floor(this.i) + 1) % this.road.length]; return Math.max(0.2, Math.hypot(b.x - a.x, b.z - a.z)); }
  /** Pushes the car out of the van. Returns how hard they met (0: they didn't). */
  touch(k: Kart): number {
    let hit = 0;
    for (const o of [-1.15, 1.15]) {
      const vx = this.x + Math.sin(this.h) * o, vz = this.z + Math.cos(this.h) * o, dx = k.x - vx, dz = k.z - vz, d = Math.hypot(dx, dz) || 0.01, over = k.radius + 1.3 - d;
      if (over <= 0) continue;
      const nx = dx / d, nz = dz / d, into = -((Math.sin(k.h) * k.vf - Math.sin(this.h) * this.v) * nx + (Math.cos(k.h) * k.vf - Math.cos(this.h) * this.v) * nz);
      k.x += nx * over; k.z += nz * over;
      if (into > 0) { hit = Math.max(hit, into); k.vf *= Math.max(0.35, 1 - into * 0.05); }
    }
    return hit;
  }
}

export type ChaseEvent = { kind: 'bump' | 'stop' | 'won'; van: number };

export class Chase {
  readonly spec: ChaseSpec;
  readonly vans: Van[];
  /** Seconds so far. */
  time = 0;
  won = false;
  readonly total: number;
  private readonly speed: number;
  private free = 0;

  constructor(n: number, top: number, readonly little = false) {
    this.spec = CHASE.find((c) => c.n === n) ?? CHASE[0];
    const vans = little ? this.spec.vans.slice(0, 1) : this.spec.vans, bumps = little ? 3 : this.spec.bumps;
    this.vans = vans.map((v) => new Van(loopRoad(v.back ? [...v.road].reverse() : v.road), v.from, bumps));
    this.total = bumps * vans.length;
    this.speed = top * (little ? LITTLE_PACE : this.spec.pace);
  }
  get bumps(): number { return this.total - this.vans.reduce((n, v) => n + v.left, 0); }
  /** The van to go after: the nearest one still running. */
  target(k: Kart): Van | null {
    const on = this.vans.filter((v) => !v.stopped);
    return on.sort((a, b) => Math.hypot(a.x - k.x, a.z - k.z) - Math.hypot(b.x - k.x, b.z - k.z))[0] ?? null;
  }
  update(k: Kart, dt: number): ChaseEvent[] {
    const out: ChaseEvent[] = [];
    if (!this.won) this.time += dt;
    this.vans.forEach((v, i) => {
      v.drive(k, this.speed, this.little, dt);
      if (v.touch(k) < 0.5 || v.stopped || v.since < GRACE) return;
      v.since = 0; v.left--;
      out.push({ kind: 'bump', van: i });
      if (v.left > 0) return;
      v.stopped = true; out.push({ kind: 'stop', van: i });
      if (this.vans.every((o) => o.stopped)) { this.won = true; out.push({ kind: 'won', van: i }); }
    });
    return out;
  }
  /** Steering that keeps to the road and heads for the van: how a Little Driver is helped. */
  steerTo(k: Kart): number {
    const v = this.target(k);
    if (!v) return 0;
    let x = v.x, z = v.z;
    if (Math.hypot(v.x - k.x, v.z - k.z) > 20) {
      const i = nearest(v.road, k.x, k.z), n = v.road.length, to = nearest(v.road, v.x, v.z);
      // Whichever way round is shorter, looking further ahead when quicker
      const way = (to - i + n) % n <= n / 2 ? 1 : -1, p = v.road[(i + way * Math.round(9 + k.speed * 0.3) + n) % n];
      x = p.x + p.tz * KEEP_LEFT; z = p.z - p.tx * KEEP_LEFT;
    }
    const want = Math.atan2(x - k.x, z - k.z) - k.h;
    return Math.max(-1, Math.min(1, -Math.atan2(Math.sin(want), Math.cos(want)) * 2.4));
  }
  /** A Little Driver's own steering wins, for a second after each press. */
  help(k: Kart, child: number, dt: number): number {
    this.free = Math.abs(child) > 0.3 ? 0.8 : Math.max(0, this.free - dt);
    return this.free > 0 ? child : this.steerTo(k);
  }
}
