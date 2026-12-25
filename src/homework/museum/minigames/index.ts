/** How each mini game plays, by the id it has in src/discovery/minigames.ts. */
import type { MiniGame } from '../../../discovery/minigames';
import type { StageCtx } from '../stages';
import { planetHop } from './planetHop';

export interface MiniCtx extends StageCtx {
  game: MiniGame;
  /** The end: how many were right first time, out of how many. Play stars come from this, never from speed. */
  finish(right: number, total: number): void;
}
export const PLAY: Record<string, (x: MiniCtx) => void> = { 'planet-hop': planetHop };

/** One of the game's own lines, for this child. */
export const line = (x: MiniCtx, k: string) => (x.young ? x.game.lines[k].young : x.game.lines[k].older);
