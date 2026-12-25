/** The small things every part of the game needs: the current world's save, storing it, and the day clock. */
import { addScore } from '../../core/rewards';
import { commit } from '../../core/state';
import { LINES } from './digby';
import { capNews } from './rewards';
import { storeBlocks, type WorldSave } from './save';
import type { Session } from './session';

export const DAY_LEN = 240;
export const NOON = DAY_LEN * 0.25, MIDNIGHT = DAY_LEN * 0.75;

/** 1 at noon, 0 at midnight. A quarter of the day is night. */
export function daylightAt(time: number): number {
  const p = (time % DAY_LEN) / DAY_LEN;
  return Math.max(0, Math.min(1, 0.816 + 0.8 * Math.sin(p * Math.PI * 2)));
}
export const isNight = (d: number): boolean => d < 0.25;

export const cur = (s: Session): WorldSave => s.save.worlds[s.save.slot]!;
/** Always sunny: chosen on the pause card, and on to begin with for a player on Easy. */
export const alwaysDay = (s: Session): boolean => s.save.alwaysDay ?? s.ctx.difficulty === 'easy';
/** How light the clock says it is. */
export const lightNow = (s: Session): number => daylightAt(alwaysDay(s) ? (s.nightFor > 0 ? MIDNIGHT : NOON) : cur(s).time);

export function persist(s: Session): void {
  const w = cur(s);
  w.px = s.p.x; w.py = s.p.y;
  if (s.job && !s.job.spot) w.job = { id: s.job.b.id, x: s.job.x, y: s.job.y, ghost: s.job.ghost, helped: s.job.helped }; else delete w.job;
  storeBlocks(s.profile, s.save, s.world);
  commit();
}
/** After anything that pays: Digby says so, once, on a day that has reached its limit. */
export function afterPay(s: Session): void {
  if (capNews(s.profile, s.save)) s.digby.say(LINES.capped);
}
export function gemScore(s: Session): void {
  if (s.save.gemsFound > 0) addScore({ game: 'blocks', board: 'gems', value: s.save.gemsFound, lowerIsBetter: false, assist: s.ctx.assist }, s.profile);
}
