/**
 * The grown-ups' daily time limit, per player, counted from the play log in
 * the family's own time zone. A grown-up can add extra minutes for today.
 */
import { localDay, secondsPlayedOn } from './rewards';
import { commit, getSave } from './state';
import type { Profile } from './types';

export const LIMIT_CHOICES = [0, 20, 30, 45, 60, 90, 120];

export function limitMinutes(): number {
  return getSave().settings.dailyLimitMinutes || 0;
}

export function extraToday(p: Profile, now = new Date()): number {
  const x = p.extraMinutes;
  return x && x.day === localDay(now) ? x.minutes : 0;
}

export function addExtra(p: Profile, minutes: number, now = new Date()): void {
  p.extraMinutes = { day: localDay(now), minutes: extraToday(p, now) + minutes };
  commit();
}

/** Seconds left today; Infinity when there's no limit. `liveSeconds` is time in the game being played now. */
export function secondsLeft(p: Profile, now = new Date(), liveSeconds = 0): number {
  const lim = limitMinutes();
  if (!lim) return Infinity;
  return (lim + extraToday(p, now)) * 60 - secondsPlayedOn(now, p) - liveSeconds;
}

export const timeUp = (p: Profile, now = new Date(), live = 0) => secondsLeft(p, now, live) <= 0;
