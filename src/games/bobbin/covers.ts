/** Which cells of a level are hidden behind a pretend wall, and what each wall is made of. No drawing. */
import type { LevelData, Secret } from './levels';
import { B, isPretend, isSolid, tileAt, type Grid } from './physics';

/** `crackhay` has the crack that gives it away; `lid` is a thin card over a hidden room. */
export type CoverKind = 'crackhay' | 'hay' | 'roots' | 'puddle' | 'lid' | 'lidDeep';
export interface CoverGroup { /** The secret it hides ('' for a pretend wall with nothing behind it). */ secret: string; kind: CoverKind; cells: [x: number, y: number][] }

export const underground = (g: Grid, x: number, y: number): boolean => {
  for (let yy = y - 1; yy >= 0; yy--) if (isSolid(tileAt(g, x, yy)) || isPretend(tileAt(g, x, yy))) return true;
  return false;
};
const secretOf = (d: LevelData, x: number, y: number): Secret | undefined => d.secrets.find((s) => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);

/** Covered until the secret is found: a pretend wall, or an empty cell with rock close above and below. */
function covered(g: Grid, x: number, y: number): boolean {
  const t = tileAt(g, x, y);
  if (isPretend(t)) return true;
  if (t !== B.Empty) return false;
  let above = false, below = false;
  for (let k = 1; k <= 3; k++) { if (isSolid(tileAt(g, x, y - k))) above = true; if (isSolid(tileAt(g, x, y + k))) below = true; }
  return above && below;
}

/** Every covered cell, gathered so each secret needs one drawing for each kind of wall. */
export function coverGroups(d: LevelData): CoverGroup[] {
  const g = d.grid, out = new Map<string, CoverGroup>();
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const t = tileAt(g, x, y), sec = secretOf(d, x, y);
    if (!isPretend(t) && !(sec && covered(g, x, y))) continue;
    const kind: CoverKind = t === B.CrackHay ? (tileAt(g, x - 1, y) === B.CrackHay ? 'hay' : 'crackhay') : t === B.Roots ? 'roots' : t === B.Puddle ? 'puddle' : underground(g, x, y) ? 'lidDeep' : 'lid';
    const k = `${sec?.id ?? ''}|${kind}`;
    let grp = out.get(k);
    if (!grp) out.set(k, (grp = { secret: sec?.id ?? '', kind, cells: [] }));
    grp.cells.push([x, y]);
  }
  return [...out.values()];
}
