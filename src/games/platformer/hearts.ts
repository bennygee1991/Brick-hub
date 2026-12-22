/**
 * Bolt's hearts, in one place, so that a bump and a fall at nearly the same moment can't both
 * use up the last one. There is no game over: out of hearts, he pops back with full ones.
 */
import type { SceneTimers } from '../../core/timers';

export interface Hearts {
  readonly now: number;
  /** How many have gone this run (the boss's stars count these). */
  readonly lost: number;
  /** Out of hearts, and about to pop back. Nothing more can be lost until then. */
  readonly recovering: boolean;
  /** Loses one. True if that was the last. After a bump, Bolt tumbles for a moment before popping back. */
  lose(why: 'bump' | 'fall'): boolean;
  refill(): void;
}

export function createHearts(o: { max: number; timers: Pick<SceneTimers, 'after'>; onChange(n: number): void; onOut(): void }): Hearts {
  let now = o.max, lost = 0, recovering = false;
  const back = () => { recovering = false; now = o.max; o.onChange(now); o.onOut(); };
  return {
    get now() { return now; },
    get lost() { return lost; },
    get recovering() { return recovering; },
    lose(why) {
      if (recovering) return true;
      now--; lost++;
      o.onChange(now);
      if (now > 0) return false;
      recovering = true;
      if (why === 'bump') o.timers.after(0.5, back); else back();
      return true;
    },
    refill() { if (recovering) return; now = o.max; o.onChange(now); },
  };
}
