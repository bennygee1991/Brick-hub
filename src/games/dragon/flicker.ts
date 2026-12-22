/**
 * Flicker the firefly, who helps find things. Follows Wren, and:
 *  - flies to a Dragon Scale close by when nothing has been found for a while;
 *  - knocks on a pretend wall that has something behind it;
 *  - says when a castle Keeper can be jumped on, the first time.
 * Flicker never picks anything up and can't be hurt. No drawing here, so it can be tested.
 */
export const NEAR = 12, WAIT = 15, REST = 20, KNOCK_AT = 4;

export interface Spot { x: number; y: number }
/** Something hidden behind a pretend wall, and the wall's tiles. */
export interface Hidden { id: string; wall: Spot[] }
export interface FlickerView {
  hero: Spot & { facing: number };
  /** Scales never found: not before, and not in this go. */
  scales: (Spot & { i: number })[];
  hidden: Hidden[];
  /** The Keeper, only while they can be jumped on. */
  keeper: Spot | null;
}
export type FlickerEvent = { t: 'say'; text: string } | { t: 'knock' };

const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = <T extends Spot>(from: Spot, list: readonly T[], within: number): T | null =>
  list.filter((s) => dist(from, s) <= within).sort((a, b) => dist(from, a) - dist(from, b))[0] ?? null;

/** The scale to show: the closest one in reach that is still to find. */
export const pickScale = (hero: Spot, scales: FlickerView['scales']) => nearest(hero, scales, NEAR);
/** The wall to knock on, and where. */
export function pickWall(hero: Spot, hidden: readonly Hidden[]): { id: string; at: Spot } | null {
  const near = hidden.map((h) => ({ id: h.id, at: nearest(hero, h.wall, KNOCK_AT) })).filter((h): h is { id: string; at: Spot } => !!h.at);
  return near.sort((a, b) => dist(hero, a.at) - dist(hero, b.at))[0] ?? null;
}

type Job = { t: 'show' | 'knock' | 'now'; at: Spot; age: number; there: number; taps: number };

export class Flicker {
  x: number; y: number;
  /** What Flicker is doing. Null: following. */
  job: Job | null = null;
  /** Seconds since anything was found. */
  private idle = 0;
  private rest = 0;
  private knocked = new Set<string>();
  private toldNow = false;

  constructor(at: Spot) { this.x = at.x - 1.5; this.y = at.y - 1.5; }

  /** Something was found: no help needed for a while. */
  found(): void { this.idle = 0; if (this.job?.t === 'show') this.job = null; }

  private begin(t: Job['t'], at: Spot) { this.job = { t, at: { ...at }, age: 0, there: 0, taps: 0 }; }

  step(dt: number, v: FlickerView): FlickerEvent[] {
    const out: FlickerEvent[] = [];
    this.idle += dt; this.rest = Math.max(0, this.rest - dt);
    if (v.keeper && !this.toldNow) { this.toldNow = true; this.begin('now', v.keeper); out.push({ t: 'say', text: 'Now! Jump on them!' }); }
    if (!this.job) {
      const wall = pickWall(v.hero, v.hidden.filter((h) => !this.knocked.has(h.id)));
      const scale = this.idle >= WAIT && this.rest <= 0 ? pickScale(v.hero, v.scales) : null;
      if (wall) { this.knocked.add(wall.id); this.begin('knock', wall.at); }
      else if (scale) { this.rest = REST; this.begin('show', scale); out.push({ t: 'say', text: 'This way! This way!' }); }
    }
    const j = this.job;
    let to: Spot = { x: v.hero.x - v.hero.facing * 1.5, y: v.hero.y - 1.5 }, speed = 4;
    if (j) {
      j.age += dt; speed = 7;
      if (j.t === 'now' && v.keeper) j.at = { ...v.keeper };
      const a = j.there * Math.PI * 2;
      to = j.t === 'show' ? { x: j.at.x + Math.cos(a) * 0.8, y: j.at.y + Math.sin(a) * 0.8 } : j.t === 'now' ? { x: j.at.x, y: j.at.y - 1 } : { x: j.at.x + Math.sin(a * 2) * 0.35 * Math.sign(v.hero.x - j.at.x || 1), y: j.at.y };
      if (j.there > 0 || dist(this, to) < 0.7) j.there += dt;
      if (j.t === 'knock') for (const at of [0.1, 0.5]) if (j.there > at && j.taps < (at > 0.3 ? 2 : 1)) { j.taps++; out.push({ t: 'knock' }); }
      if (j.there > (j.t === 'show' ? 2 : 1.2) || j.age > 6) { this.job = null; if (j.t === 'show') this.idle = 0; }
    }
    const k = 1 - Math.exp(-dt * speed);
    this.x += (to.x - this.x) * k; this.y += (to.y - this.y) * k;
    return out;
  }
}

/** Joins pretend-wall tiles that touch into walls, and keeps the ones with a scale or shard behind. */
export function hiddenWalls(fake: readonly Spot[], things: readonly (Spot & { id: string })[]): Hidden[] {
  const left = new Map(fake.map((f) => [`${f.x},${f.y}`, f]));
  return things.flatMap((th) => {
    const wall: Spot[] = [], todo = [`${th.x},${th.y}`];
    while (todo.length) {
      const k = todo.pop()!, f = left.get(k);
      if (!f) continue;
      left.delete(k); wall.push(f);
      todo.push(`${f.x + 1},${f.y}`, `${f.x - 1},${f.y}`, `${f.x},${f.y + 1}`, `${f.x},${f.y - 1}`);
    }
    return wall.length ? [{ id: th.id, wall }] : [];
  });
}
