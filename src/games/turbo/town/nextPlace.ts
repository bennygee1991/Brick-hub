/**
 * The way to the next good thing to do in town, for a Little Driver's arrow:
 * which place to suggest, and which way to turn at each corner to get there by
 * road. No Three.js.
 */
import { UPGRADE_COST, type Wallet } from '../economy/rules';
import { PARTS } from '../economy/rules';
import { TRACKS } from '../world/tracks';
import { WORLD, WorldSense, type Pad } from '../world/worldMap';

/** The pad to head for: a first race, then an upgrade once there are coins for one, then a circuit not raced yet, then a cup. */
export function nextPlace(w: Wallet, car: string): string {
  const raced = (id: string) => ['short', 'standard', 'long'].some((l) => (w.best[`${id}:${l}`] ?? 0) > 0);
  const byEase = [...TRACKS].sort((a, b) => a.difficulty - b.difficulty);
  const pad = (id: string) => (WORLD.pads.some((p) => p.id === id) ? id : 'launchpad');
  if (!byEase.some((t) => raced(t.id))) return pad(byEase[0].id);
  const tune = w.cars[car]?.tune;
  if (tune && PARTS.some((p) => (UPGRADE_COST[tune[p]] ?? Infinity) <= w.coins)) return 'garage';
  const fresh = byEase.find((t) => !raced(t.id));
  return fresh ? pad(fresh.id) : 'cups';
}

type P = readonly [number, number];
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export class TownWay {
  private nodes: P[] = [];
  private links: { to: number; d: number }[][] = [];
  private left: number[] = [];
  private pad: Pad | null = null;
  constructor(private sense: WorldSense) {
    // Every road's ends and crossings
    const add = (p: P) => { if (!this.nodes.some((q) => far(p, q) < 6)) this.nodes.push(p); };
    const rs = WORLD.roads;
    rs.forEach((r, i) => {
      add([r.a[0], r.a[1]]); add([r.b[0], r.b[1]]);
      for (const s of rs.slice(i + 1)) {
        const ax = r.b[0] - r.a[0], az = r.b[1] - r.a[1], bx = s.b[0] - s.a[0], bz = s.b[1] - s.a[1], den = ax * bz - az * bx;
        if (Math.abs(den) < 1e-6) continue;
        const t = ((s.a[0] - r.a[0]) * bz - (s.a[1] - r.a[1]) * bx) / den, u = ((s.a[0] - r.a[0]) * az - (s.a[1] - r.a[1]) * ax) / den;
        if (t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02) add([r.a[0] + ax * t, r.a[1] + az * t]);
      }
    });
    for (const p of WORLD.pads) add([p.x, p.z]);
    this.nodes = this.nodes.filter((p) => !sense.contact(p[0], p[1], 1.4));
    this.links = this.nodes.map(() => []);
    for (let i = 0; i < this.nodes.length; i++) for (let j = i + 1; j < this.nodes.length; j++) {
      if (!this.clear(this.nodes[i], this.nodes[j], true)) continue;
      const d = far(this.nodes[i], this.nodes[j]);
      this.links[i].push({ to: j, d }); this.links[j].push({ to: i, d });
    }
  }

  /** Can a car drive straight from a to b (all of it on the road, if asked)? */
  private clear(a: P, b: P, road = false): boolean {
    const n = Math.max(1, Math.ceil(far(a, b) / 2.5));
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n;
      if (this.sense.contact(x, z, 1.4) || (road && this.sense.locate(x, z).surface === 'runoff')) return false;
    }
    return true;
  }

  /** Head for this pad from now on. */
  aim(padId: string): void {
    if (this.pad?.id === padId) return;
    this.pad = WORLD.pads.find((p) => p.id === padId) ?? null;
    this.left = this.nodes.map(() => Infinity);
    if (!this.pad) return;
    const goal: P = [this.pad.x, this.pad.z], todo = new Set(this.nodes.keys());
    this.nodes.forEach((p, i) => { if (far(p, goal) < 1 || this.clear(p, goal, true)) this.left[i] = far(p, goal); });
    while (todo.size) {
      let i = -1;
      for (const k of todo) if (i < 0 || this.left[k] < this.left[i]) i = k;
      todo.delete(i);
      if (this.left[i] === Infinity) break;
      for (const l of this.links[i]) this.left[l.to] = Math.min(this.left[l.to], this.left[i] + l.d);
    }
  }

  /** The next spot to drive to from here, or null when already there. */
  from(x: number, z: number): { x: number; z: number } | null {
    if (!this.pad) return null;
    const me: P = [x, z], goal: P = [this.pad.x, this.pad.z];
    if (Math.abs(x - goal[0]) <= this.pad.w / 2 && Math.abs(z - goal[1]) <= this.pad.d / 2) return null;
    if (this.clear(me, goal, far(me, goal) > 40)) return { x: goal[0], z: goal[1] };
    const order = this.nodes.map((p, i) => ({ p, all: far(me, p) + this.left[i] })).filter((o) => o.all < Infinity && far(me, o.p) > 7).sort((a, b) => a.all - b.all);
    const hit = order.find((o) => this.clear(me, o.p, true)) ?? order.find((o) => this.clear(me, o.p));
    return hit ? { x: hit.p[0], z: hit.p[1] } : null;
  }
}
