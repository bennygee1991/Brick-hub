/**
 * Smooth driving towards a stopping place: how fast to go so the train
 * obeys the speed signs ahead and glides to a stop on the spot. Used by
 * the bot drivers and by the Junior Driver's Go and Stop buttons.
 */
import type { Sim } from './sim';
import { nextStep } from './track';
import type { Train } from './train';

export interface Controls { notch: number; brake: boolean; stopped: boolean }

/**
 * The lever and brake to use this tick. `remaining` is how far the front
 * should still go (Infinity for "keep going"); `top` caps the speed (train numbers).
 */
export function aim(sim: Sim, tr: Train, remaining: number, top = Infinity): Controls {
  const unit = sim.unit;
  const plan = sim.physics.brake * 0.8;
  let want = Math.min(tr.spec.speed * unit, top * unit, Math.sqrt(2 * plan * Math.max(0, remaining)));
  // Look ahead for speed signs; aim a little under each, as the brake takes a moment to bite.
  const t = sim.t;
  let step = tr.trail[tr.trail.length - 1];
  const sign = (lim: number) => lim * unit - 0.06;
  const here = t.edges[step.edge].limit;
  if (here !== undefined) want = Math.min(want, sign(here));
  let ahead = t.edges[step.edge].len - tr.head;
  while (ahead < 8) {
    const n = nextStep(t, step);
    if (!n) break;
    const lim = t.edges[n.edge].limit;
    if (lim !== undefined) want = Math.min(want, Math.sqrt(sign(lim) ** 2 + 2 * plan * ahead));
    step = n;
    ahead += t.edges[n.edge].len;
  }
  if (remaining <= 0.01 || (remaining < 0.06 && tr.v < 0.05)) return { notch: 0, brake: true, stopped: tr.v === 0 };
  if (tr.v > want + 0.01) return { notch: 0, brake: true, stopped: false };
  return { notch: Math.max(1, Math.ceil(want / unit - 0.15)), brake: false, stopped: false };
}

/** Send the lever and brake to the sim (only when they change). */
export function apply(sim: Sim, train: number, c: { notch: number; brake: boolean }) {
  const tr = sim.trains[train];
  if (tr.notch !== c.notch) sim.input({ train, kind: 'notch', value: c.notch });
  if (tr.brake !== c.brake) sim.input({ train, kind: 'brake', value: c.brake });
}
