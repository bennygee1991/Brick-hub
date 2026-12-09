/**
 * Which platform-to-platform trips the signaller can route in one go
 * (reversing only at the start). Jobs only ask for trips on this list.
 */
import type { Region } from '../data/schema';
import { findRoute } from './route';
import { Sim } from './sim';

export type CanGo = (from: { stop: string; platform: number }, to: { stop: string; platform: number }) => boolean;

export function reachability(region: Region, spec: string, cars: string[]): CanGo {
  const cache = new Map<string, boolean>();
  return (a, b) => {
    if (a.stop === b.stop && a.platform === b.platform) return true;
    const key = `${a.stop}${a.platform}>${b.stop}${b.platform}`;
    let ok = cache.get(key);
    if (ok === undefined) {
      ok = false;
      for (const dir of [1, -1] as const) {
        try {
          const sim = new Sim(region, { seed: 1, trains: [{ spec, cars, at: { stop: a.stop, platform: a.platform, dir } }] });
          if (findRoute(sim.t, sim.trains[0], sim.platform(b.stop, b.platform), true)) { ok = true; break; }
        } catch { /* the train doesn't fit that way round */ }
      }
      cache.set(key, ok);
    }
    return ok;
  };
}
