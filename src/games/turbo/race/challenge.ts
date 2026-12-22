/**
 * Watches a race for its circuit's third-star challenge (the words are in
 * world/tracks.ts). No Three.js. Wins are checked again by the wallet's rules.
 */
import type { Weather } from '../world/tracks';
import type { Kart } from './kart';
import type { TrackSense } from './trackSense';

export const PUDDLES = 10, DRIFT_S = 3, BARS = 3, WIN_BY_S = 2;

export class ChallengeWatch {
  private pads = new Set<number>();
  private missedPad = false;
  private fence = false;
  private drift = 0;
  private longest = 0;
  private bars = 0;
  private meter = -1;
  private splashes = 0;
  constructor(private sense: TrackSense, private weather: Weather, private long: boolean) {}

  /** Seconds the next car is behind you as you finish, going by how fast it has driven so far. */
  static lead(mine: number, theirs: number[], time: number): number {
    return Math.min(60, ...theirs.map((d) => (d > 1 ? (mine - d) / (d / time) : 60)));
  }

  /** Once a step while racing, after the car has moved. */
  step(k: Kart, dt: number): void {
    if (k.events.bump > 0) this.fence = true;
    this.drift = k.drifting ? this.drift + dt : 0;
    this.longest = Math.max(this.longest, this.drift);
    // A bar counts each time it fills to the top
    if (this.meter >= 0 && Math.floor(k.meter) > Math.floor(this.meter)) this.bars++;
    this.meter = k.meter;
    const s = k.spot;
    if (s && Math.abs(s.lat) < this.sense.width * 0.25 + 0.6) this.sense.boosts.forEach((b, i) => { if (Math.abs(this.sense.delta(b, s.along)) < 2.8) this.pads.add(i); });
  }
  puddle(): void { this.splashes++; }
  /** At the end of every lap, the last one too. */
  lap(): void { if (this.pads.size < this.sense.boosts.length) this.missedPad = true; this.pads.clear(); }

  /** Already in the bag before the end of the race? (Only the ones that can't be lost again.) */
  get sure(): boolean { return ['pinewood', 'volcano', 'jungle'].includes(this.sense.def.id) && this.done({}); }

  /** Was it done? `place` when racing others, and how many seconds behind the next car is. */
  done(end: { place?: number; lead?: number }): boolean {
    const won = end.place === 1;
    switch (this.sense.def.id) {
      case 'sunny': return !this.missedPad;
      case 'harbour': return !this.fence;
      case 'pinewood': return this.longest >= DRIFT_S;
      case 'dunes': return won && (end.lead ?? 0) >= WIN_BY_S;
      case 'frosty': return this.weather === 'snow';
      case 'volcano': return this.bars >= BARS;
      case 'brickcity': return won && this.weather === 'night';
      case 'jungle': return this.splashes >= PUDDLES;
      case 'starlight': return won && this.long;
      default: return won;
    }
  }
}
