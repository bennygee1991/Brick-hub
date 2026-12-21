/** One calm switch for each child, whichever side of the app it is changed on. */
import { applyCalm } from '../core/calm';
import { commit, getSave } from '../core/state';
import type { Profile } from '../core/types';
import { child, settingsFor, touchFamily } from './family';

/** The Homework Hub's switch (undefined: never chosen). */
export const homeworkCalm = (key: string): boolean | undefined => (child(key) ? settingsFor(key).access?.calm : undefined);

/** From the Homework Hub's settings: the child's Brick Town player follows. */
export function setChildCalm(key: string, on: boolean): void {
  const s = settingsFor(key);
  s.access = { ...(s.access ?? {}), calm: on };
  touchFamily();
  const p = getSave().players.find((x) => x.child === key);
  if (p) { p.calm = on; commit(); }
  applyCalm();
}

/** From Brick Town's grown-ups area: the linked child's Homework Hub follows. */
export function setPlayerCalm(p: Profile, on: boolean): void {
  if (p.child && child(p.child)) { setChildCalm(p.child, on); }
  p.calm = on;
  commit();
  applyCalm();
}
